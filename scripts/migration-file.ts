/** Splits a migration into the SQL of its `-- up` and `-- down` blocks. */
export function parseMigration(sql: string): { up: string; down: string } {
  const match =
    /^-- up[ \t]*\r?\n([\s\S]*?)^-- down[ \t]*(?:\r?\n([\s\S]*))?$/m.exec(sql);
  const up = match?.[1].trim();
  const down = match?.[2]?.trim();
  if (!up || !down) {
    throw new Error("A migration needs an `-- up` block, then a `-- down` one");
  }
  return { up, down };
}
