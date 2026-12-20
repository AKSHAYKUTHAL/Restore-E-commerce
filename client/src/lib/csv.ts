// Spreadsheet programs run text that starts like this as a formula
const formulaStart = /^[=+\-@\t]/;

const plainNumber = /^-?\d+(\.\d+)?$/;

const toCell = (value: string) => {
  const isFormula = formulaStart.test(value) && !plainNumber.test(value);
  const text = isFormula ? `'${value}` : value;
  return /[",;\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

const fromCell = (text: string) =>
  text.startsWith("'") && formulaStart.test(text.slice(1))
    ? text.slice(1)
    : text;

export const toCsv = (rows: string[][]) =>
  rows.map((row) => row.map(toCell).join(",")).join("\r\n");

/** Rows of cells, in the same places as in the spreadsheet. */
export function parseCsv(text: string): string[][] {
  // Excel uses semicolons in countries that write 19,99 instead of 19.99
  const firstLine = text.split(/\r?\n/, 1)[0];
  const separator =
    [",", ";", "\t"].find((x) => firstLine.includes(x)) ?? ",";

  const rows: string[][] = [[]];
  let cell = "";
  let inQuotes = false;

  const endCell = () => {
    rows[rows.length - 1].push(fromCell(cell));
    cell = "";
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i];
      else inQuotes = false;
    } else if (char === '"' && cell === "") {
      inQuotes = true;
    } else if (char === separator) {
      endCell();
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      endCell();
      rows.push([]);
    } else {
      cell += char;
    }
  }
  endCell();

  return rows;
}

export function decodeText(bytes: ArrayBuffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Excel's plain "CSV" choice
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function downloadCsv(fileName: string, rows: string[][]) {
  // Without the mark at the start, Excel shows é as Ã©
  const file = new Blob(["\uFEFF", toCsv(rows)], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
