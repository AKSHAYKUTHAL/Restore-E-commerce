namespace API.Services;

/// <summary>
/// Wakes a background job when there is work for it. Jobs don't check the database on a
/// timer, so the database can pause when the shop is quiet: the free Azure database
/// only counts the time it is awake.
/// </summary>
public class WorkSignal
{
    // Longer waits aren't possible, and a job then just checks once more
    private static readonly TimeSpan LongestWait = TimeSpan.FromDays(20);

    // Holds at most one wake up, so many changes at once wake the job once
    private readonly SemaphoreSlim signal = new(0, 1);

    public void Wake()
    {
        try
        {
            signal.Release();
        }
        catch (SemaphoreFullException)
        {
            // It will wake up already
        }
    }

    /// <summary>Until Wake is called, or the time is over. Without a time, only Wake.</summary>
    public async Task Wait(TimeSpan? time, CancellationToken cancellationToken)
    {
        if (time == null)
            await signal.WaitAsync(cancellationToken);
        else if (time > TimeSpan.Zero)
            await signal.WaitAsync(time.Value < LongestWait ? time.Value : LongestWait, cancellationToken);
    }
}

/// <summary>An email was saved, so EmailSender has something to send.</summary>
public class EmailSignal : WorkSignal;

/// <summary>An order was placed, so AbandonedOrdersService has one to watch.</summary>
public class OrderSignal : WorkSignal;
