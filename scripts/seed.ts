// Resets the demo data: deletes every booking. Only the human runs it.
import pg from "pg";
import { today } from "../lib/dates.ts";
import { hashPassword } from "../lib/password.ts";
import { demoReservations, isLocalDatabase } from "./demo-data.ts";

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

const passwordHash = await hashPassword("demo1234");
const reservations = demoReservations(today());

const client = new pg.Client({ connectionString });
await client.connect();
try {
  // All or nothing: if a step fails, the previous data is still there.
  await client.query("BEGIN");
  await client.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING`,
    ["Demo", "demo@example.com", passwordHash],
  );
  await client.query("UPDATE slots SET seats = 10");
  await client.query("DELETE FROM reservations");
  for (const booking of reservations) {
    const { rowCount } = await client.query(
      `INSERT INTO reservations
         (reference, date, slot_id, party_size, name, email, phone, status, source)
       SELECT $1, $2::date, slots.id, $4, $5, $6, $7, $8, $9
       FROM slots
       WHERE weekday = extract(isodow FROM $2::date) AND slot_time = $3::time`,
      [
        booking.reference,
        booking.date,
        booking.time,
        booking.partySize,
        booking.name,
        booking.email,
        booking.phone,
        booking.status,
        booking.source,
      ],
    );
    if (rowCount !== 1) {
      throw new Error(`No slot on ${booking.date} at ${booking.time}`);
    }
  }
  await client.query("COMMIT");
  console.log(
    `Demo data ready: demo@example.com and ${reservations.length} bookings from ${reservations[0].date}`,
  );
} finally {
  // Closing the connection also cancels a transaction that didn't finish.
  await client.end();
}
