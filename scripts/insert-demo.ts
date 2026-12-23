import type { ClientBase } from "pg";
import { today } from "../lib/dates.ts";
import { hashPassword } from "../lib/password.ts";
import { demoReservations } from "./demo-data.ts";

type Client = Pick<ClientBase, "query">;

/** Adds the demo account and bookings. Deletes nothing: run it in a transaction. */
export async function insertDemoData(client: Client): Promise<string> {
  const reservations = demoReservations(today());
  await client.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING`,
    ["Demo", "demo@example.com", await hashPassword("demo1234")],
  );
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
  return `Demo data ready: demo@example.com and ${reservations.length} bookings from ${reservations[0].date}`;
}

/** Adds the demo data only if there is no account and no booking at all. */
export async function seedIfEmpty(client: Client): Promise<string> {
  await client.query("BEGIN");
  try {
    // Two containers may start together: the second one waits, then sees data.
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext('tabletime-seed'))",
    );
    const { rows } = await client.query<{ empty: boolean }>(
      `SELECT NOT EXISTS (SELECT 1 FROM users)
          AND NOT EXISTS (SELECT 1 FROM reservations) AS empty`,
    );
    const message = rows[0].empty
      ? await insertDemoData(client)
      : "The database already has data: no demo data added";
    await client.query("COMMIT");
    return message;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  }
}
