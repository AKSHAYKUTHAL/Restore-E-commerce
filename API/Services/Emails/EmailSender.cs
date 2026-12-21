using System.Net.Http.Json;
using API.Data;
using API.RequestHelpers;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace API.Services.Emails;

/// <summary>
/// Sends the saved emails through Brevo, and tries again later when that fails. Without an
/// API key it does nothing, and the emails stay readable in the admin area.
/// </summary>
public class EmailSender(
    IServiceScopeFactory scopeFactory,
    IHttpClientFactory httpClients,
    IOptions<EmailSettings> settings,
    ILogger<EmailSender> logger
) : BackgroundService
{
    private const int MaxAttempts = 6;
    private const int BatchSize = 20;
    private static readonly TimeSpan CheckInterval = TimeSpan.FromSeconds(20);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!settings.Value.CanSend)
        {
            logger.LogInformation("No Email:BrevoApiKey or Email:FromAddress, so emails aren't sent");
            return;
        }

        using var timer = new PeriodicTimer(CheckInterval);

        try
        {
            do
            {
                try
                {
                    await SendWaiting(stoppingToken);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogError(ex, "Failed to send emails");
                }
            } while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The app is shutting down
        }
    }

    private async Task SendWaiting(CancellationToken cancellationToken)
    {
        using var scope = scopeFactory.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<StoreContext>();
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
            }

            // One at a time, so a crash can't send an email twice
            await context.SaveChangesAsync(cancellationToken);
        }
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
