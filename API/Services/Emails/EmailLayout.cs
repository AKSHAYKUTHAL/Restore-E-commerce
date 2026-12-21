using System.Text.Encodings.Web;

namespace API.Services.Emails;

/// <summary>
/// The look of every email. Email programs ignore most CSS, so the styles are inline and
/// the layout is made of tables.
/// </summary>
public static class EmailLayout
{
    private const string Night = "#071631";
    private const string Jacket = "#ffcf1a";
    private const string Muted = "#5b6b84";

    public static string E(string? text) => HtmlEncoder.Default.Encode(text ?? "");

    public static string Paragraph(string html) =>
        $"""<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:{Night}">{html}</p>""";

    public static string Small(string html) =>
        $"""<p style="margin:0 0 12px;font-size:14px;line-height:1.5;color:{Muted}">{html}</p>""";

    public static string Button(string label, string url) =>
        $"""
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr>
          <td style="border-radius:999px;background:{Jacket}">
            <a href="{E(url)}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:700;color:{Night};text-decoration:none">{E(label)}</a>
          </td>
        </tr></table>
        """;

    /// <summary>Lines of an order, with a photo, and its totals.</summary>
    public static string Items(IEnumerable<(string Name, string Photo, int Quantity, long Price)> items, IEnumerable<(string Label, long Amount)> totals)
    {
        var rows = string.Concat(
            items.Select(x =>
                $"""
                <tr>
                  <td style="padding:10px 12px 10px 0;width:64px"><img src="{E(x.Photo)}" width="64" height="64" alt="" style="display:block;border-radius:10px;object-fit:cover"></td>
                  <td style="padding:10px 0;font-size:15px;color:{Night}"><strong>{E(x.Name)}</strong><br><span style="color:{Muted}">Quantity {x.Quantity}</span></td>
                  <td style="padding:10px 0;font-size:15px;color:{Night};text-align:right;white-space:nowrap">{Money(x.Price * x.Quantity)}</td>
                </tr>
                """
            )
        );
        var sums = string.Concat(
            totals.Select(
                (x, i) =>
                    $"""
                    <tr><td colspan="2" style="padding:4px 0;font-size:15px;color:{(i == 0 ? Night : Muted)}">{E(x.Label)}</td>
                    <td style="padding:4px 0;font-size:15px;text-align:right;color:{Night};white-space:nowrap">{(x.Amount < 0 ? "-" : "")}{Money(Math.Abs(x.Amount))}</td></tr>
                    """
            )
        );

        return $"""
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;border-top:1px solid #dfe6ee">
              {rows}
              <tr><td colspan="3" style="border-top:1px solid #dfe6ee;padding-top:8px"></td></tr>
              {sums}
            </table>
            """;
    }

    public static string Money(long cents) => (cents / 100m).ToString("$#,##0.00");

    public static string Page(string title, string body, string siteUrl) =>
        $"""
        <!doctype html>
        <html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{E(title)}</title></head>
        <body style="margin:0;padding:0;background:#eef3f9;font-family:Arial,Helvetica,sans-serif">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f9"><tr><td align="center" style="padding:24px 12px">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
              <tr><td style="background:{Night};border-radius:18px 18px 0 0;padding:22px 28px">
                <a href="{E(siteUrl)}" style="font-size:22px;font-weight:900;letter-spacing:-0.5px;color:#ffffff;text-decoration:none">Re-Store</a>
              </td></tr>
              <tr><td style="background:#ffffff;border-radius:0 0 18px 18px;padding:28px">
                <h1 style="margin:0 0 18px;font-size:26px;line-height:1.2;color:{Night}">{E(title)}</h1>
                {body}
              </td></tr>
              <tr><td style="padding:18px 28px;font-size:13px;line-height:1.5;color:{Muted};text-align:center">
                You get this email because of your account or order at Re-Store.
              </td></tr>
            </table>
          </td></tr></table>
        </body></html>
        """;
}
