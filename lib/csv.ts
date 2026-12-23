/**
 * Text typed by a guest, made safe for a spreadsheet: it would run a cell that
 * starts with one of these characters as a formula. Excel splits the file on
 * semicolons in some countries, France included, and quotes don't prevent it
 * in the middle of a cell: the text after a separator counts as a start too.
 */
export function plainText(value: string): string {
  return value.replace(/(^|[;,\t])(?=[\s"]*[=+\-@\t\r])/g, "$1'");
}

function cell(value: string | number | null): string {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** A CSV file. The mark at the start makes Excel read accents correctly. */
export function toCsv(
  rows: readonly (readonly (string | number | null)[])[],
): string {
  return `\uFEFF${rows.map((row) => `${row.map(cell).join(",")}\r\n`).join("")}`;
}
