using System.Net.Http.Json;
using API.Data;
using API.RequestHelpers;
using API.Services.Notifications;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace API.Services.Emails;

/// <summary>
/// Sends the saved emails through Brevo, and tries again later when that fails. Without an
/// API key it does nothing, and the emails stay readable in the admin area.
/// It sleeps until an email is saved or a retry is due, so it doesn't keep the database awake.
/// </summary>
public class EmailSender(
    IServiceScopeFactory scopeFactory,
    EmailSignal emailSaved,
    IHttpClientFactory httpClients,
    IOptions<EmailSettings> settings,
    ILogger<EmailSender> logger
) : BackgroundService
{
    public const int MaxAttempts = 6;
    private const int BatchSize = 20;

    // When the database or Brevo can't be reached at all
    private static readonly TimeSpan RetryAfter = TimeSpan.FromMinutes(5);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!settings.Value.CanSend)
        {
            logger.LogInformation("No Email:BrevoApiKey or Email:FromAddress, so emails aren't sent");
            return;
        }

        try
        {
            // Also once at the start, for emails that were saved while the app was stopped
            while (!stoppingToken.IsCancellationRequested)
            {
                TimeSpan? wait;
                try
                {
                    wait = await SendWaiting(stoppingToken);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogError(ex, "Failed to send emails");
                    wait = RetryAfter;
                }

                await emailSaved.Wait(wait, stoppingToken);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The app is shutting down
        }
    }

    /// <summary>
    /// Sends the emails that are due. Returns how long until the next one is, or null when
    /// none is waiting.
    /// </summary>
    private async Task<TimeSpan?> SendWaiting(CancellationToken cancellationToken)
    {
        using var scope = scopeFactory.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<StoreContext>();
        var notifications = scope.ServiceProvider.GetRequiredService<Notifier>();
        var now = DateTime.UtcNow;
        var waiting = await context
            .EmailMessages.Where(x => x.SentAt == null && x.Attempts < MaxAttempts && x.NextAttemptAt <= now)
            .OrderBy(x => x.Id)
            .Take(BatchSize)
            .ToListAsync(cancellationToken);

        foreach (var email in waiting)
        {
            email.Attempts++;
            var error = await Send(email.To, email.Subject, email.Html, email.Text, cancellationToken);

            if (error == null)
            {
                email.SentAt = DateTime.UtcNow;
                email.LastError = null;
            }
            else
            {
                // Waits longer after each failure: 1, 4, 9 minutes and so on
                email.NextAttemptAt = DateTime.UtcNow.AddMinutes(email.Attempts * email.Attempts);
                email.LastError = error.Length > 500 ? error[..500] : error;
                logger.LogWarning("Email {Id} wasn't sent: {Error}", email.Id, error);

                if (email.Attempts >= MaxAttempts)
                    notifications.EmailFailed(email);
            }

            // One at a time, so a crash can't send an email twice
            await context.SaveChangesAsync(cancellationToken);
        }

        if (waiting.Count == BatchSize)
            return TimeSpan.Zero;

        var next = await context
            .EmailMessages.Where(x => x.SentAt == null && x.Attempts < MaxAttempts)
            .OrderBy(x => x.NextAttemptAt)
            .Select(x => (DateTime?)x.NextAttemptAt)
            .FirstOrDefaultAsync(cancellationToken);

        return next - DateTime.UtcNow;
    }

    // Returns what went wrong, or null when it was sent
    private async Task<string?> Send(string to, string subject, string html, string text, CancellationToken cancellationToken)
    {
        var options = settings.Value;
        using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.brevo.com/v3/smtp/email")
        {
            Content = JsonContent.Create(
                new
                {
                    sender = new { name = options.FromName, email = options.FromAddress },
                    to = new[] { new { email = to } },
                    subject,
                    htmlContent = html,
                    textContent = text,
                }
            ),
        };
        request.Headers.Add("api-key", options.BrevoApiKey);

        try
        {
            using var response = await httpClients.CreateClient("brevo").SendAsync(request, cancellationToken);
            return response.IsSuccessStatusCode
                ? null
                : $"{(int)response.StatusCode}: {await response.Content.ReadAsStringAsync(cancellationToken)}";
        }
        catch (HttpRequestException ex)
        {
            return ex.Message;
        }
        catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            return "Brevo took too long to answer";
        }
    }
}
