// Applies the pending migrations, in file name order. Only the human runs it.
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";
import { parseMigration } from "./migration-file.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const directory = new URL("../migrations/", import.meta.url);
const files = (await readdir(directory))
  .filter((name) => name.endsWith(".sql"))
  .sort();

const client = new pg.Client({ connectionString });
await client.connect();
try {
  // One run at a time; the lock is released when the connection closes.
  await client.query("SELECT pg_advisory_lock(hashtext('tabletime-migrate'))");
  await client.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
  );
  const { rows } = await client.query<{ name: string }>(
    "SELECT name FROM schema_migrations",
  );
  const applied = new Set(rows.map((row) => row.name));
  const pending = files.filter((name) => !applied.has(name));

  for (const name of pending) {
    const { up } = parseMigration(
      await readFile(new URL(name, directory), "utf8"),
    );
    await client.query("BEGIN");
    try {
      await client.query(up);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [
        name,
      ]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw new Error(`Migration ${name} failed`, { cause: error });
    }
    console.log(`Applied ${name}`);
  }
  if (pending.length === 0) console.log("No pending migrations");
} finally {
  await client.end();
}
