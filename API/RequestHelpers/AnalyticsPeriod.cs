using System.ComponentModel.DataAnnotations;

namespace API.RequestHelpers;

/// <summary>The days that analytics are about, as the admin's calendar shows them.</summary>
public class AnalyticsPeriod : IValidatableObject
{
    // Three years, with a leap day
    private const int MaxDays = 1096;

    [Required]
    public DateOnly? From { get; set; }

    [Required]
    public DateOnly? To { get; set; }

    // When a day starts depends on where the admin is
    public string? TimeZone { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (To < From)
            yield return new("The first day must be before the last day", [nameof(From)]);
        else if (To?.DayNumber - From?.DayNumber >= MaxDays)
            yield return new("Choose a period of at most three years", [nameof(From)]);
        // Leaves room for the days before and after
        else if (From?.Year < 2000 || To?.Year > 2200)
            yield return new("Choose other dates", [nameof(From)]);
    }
}
