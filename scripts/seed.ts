// Resets the demo data: deletes every booking. Only the human runs it.
import pg from "pg";
import { isLocalDatabase } from "./demo-data.ts";
import { insertDemoData } from "./insert-demo.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
if (
  process.env.NODE_ENV === "production" ||
  !isLocalDatabase(connectionString)
) {
  throw new Error(
    "The seed only runs on a local database, never in production",
  );
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  // All or nothing: if a step fails, the previous data is still there.
  await client.query("BEGIN");
  await client.query("UPDATE slots SET seats = 10");
  await client.query("DELETE FROM reservations");
  const message = await insertDemoData(client);
  await client.query("COMMIT");
  console.log(message);
} finally {
  // Closing the connection also cancels a transaction that didn't finish.
  await client.end();
}
