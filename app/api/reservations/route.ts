import { after } from "next/server";
import type { PoolClient } from "pg";
import { ApiError, apiRoute, invalidInput, readBody } from "@/lib/api";
import { remainingSeats } from "@/lib/booking-rule";
import { getPool, withTransaction } from "@/lib/db";
import { createCancelToken, hashCancelToken } from "@/lib/guest-reservation";
import { today } from "@/lib/dates";
import { sendConfirmation } from "@/lib/mailer";
import { clientAddress, createLimit } from "@/lib/rate-limit";
import {
  createReference,
  parseDay,
  parseReservation,
  parseSource,
  RESERVATION_COLUMNS,
  RESERVATION_FIELDS,
  type Reservation,
} from "@/lib/reservations";
import { restaurant } from "@/lib/restaurant";
import { requireUserId } from "@/lib/session";

const REFERENCE_ATTEMPTS = 5;
const MAX_UPCOMING_PER_EMAIL = 3;

const onlineBookings = createLimit("online-bookings", {
  max: 10,
  windowMs: 60 * 60 * 1000,
  message: `Too many bookings from your connection. Try again in an hour, or call us on ${restaurant.phone.label}.`,
});

/** Refuses an online booking when its email already has enough of them. */
async function checkUpcoming(client: PoolClient, email: string) {
  // Bookings with the same email wait for each other, even in different slots.
  // Always taken before the slot's lock, so the two can't block each other.
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
    email,
  ]);
  const { rows } = await client.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM reservations
     WHERE email = $1 AND status = 'booked' AND date >= $2::date`,
    [email, today()],
  );
  if (rows[0].count >= MAX_UPCOMING_PER_EMAIL) {
    throw new ApiError(
      429,
      "TOO_MANY_BOOKINGS",
      `This email address already has ${MAX_UPCOMING_PER_EMAIL} upcoming bookings. To book another table, call us on ${restaurant.phone.label}.`,
    );
  }
}

export const GET = apiRoute(async (request) => {
  requireUserId(request);
  const date = parseDay(request.nextUrl.searchParams.get("date"));
  const { rows } = await getPool().query<Reservation>(
    `SELECT ${RESERVATION_COLUMNS} FROM reservations
     WHERE reservations.date = $1::date ORDER BY "time", reservations.id`,
    [date],
  );
  return Response.json(rows);
});

export const POST = apiRoute(async (request) => {
  const body = await readBody(request, RESERVATION_FIELDS);
  const source = parseSource(body.source);
  if (source === "phone") requireUserId(request);
  const booking = parseReservation(body, source);
  // The link only travels by email: no address, no link.
  const token = booking.email ? createCancelToken() : null;

  // Counted now, and taken back if nothing is booked.
  const takeBack =
    source === "online" ? onlineBookings.use(clientAddress(request)) : null;

  const reservation = await withTransaction(async (client) => {
    if (source === "online" && booking.email) {
      await checkUpcoming(client, booking.email);
    }

    // The lock makes bookings for the same slot wait for each other, so two
    // requests can't both take the last seats.
    const slot = await client.query<{ id: number; seats: number }>(
      `SELECT id, seats FROM slots
       WHERE weekday = extract(isodow FROM $1::date) AND slot_time = $2::time
       FOR UPDATE`,
      [booking.date, booking.time],
    );
    if (!slot.rows[0]) {
      throw invalidInput("time must be one of the slots open on this date");
    }
    const { id: slotId, seats } = slot.rows[0];

    // A separate query, after the lock: it sees what others have just saved.
    const booked = await client.query<
      Pick<Reservation, "partySize" | "status">
    >(
      `SELECT party_size AS "partySize", status FROM reservations
       WHERE date = $1::date AND slot_id = $2`,
      [booking.date, slotId],
    );
    if (booking.partySize > remainingSeats(seats, booked.rows)) {
      throw new ApiError(
        409,
        "SLOT_FULL",
        `There aren't enough seats left at ${booking.time}`,
      );
    }

    // A reference that is already used inserts nothing: try another one.
    for (let attempt = 0; attempt < REFERENCE_ATTEMPTS; attempt++) {
      const { rows } = await client.query<Reservation>(
        `INSERT INTO reservations
           (reference, date, slot_id, party_size, name, email, phone, status, source,
            cancel_token_hash)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'booked', $8, $9)
         ON CONFLICT (reference) DO NOTHING
         RETURNING ${RESERVATION_COLUMNS}`,
        [
          createReference(),
          booking.date,
          slotId,
          booking.partySize,
          booking.name,
          booking.email,
          booking.phone,
          source,
          token && hashCancelToken(token),
        ],
      );
      if (rows[0]) return rows[0];
    }
    throw new Error("No free reservation reference found");
  }).catch((error: unknown) => {
    takeBack?.();
    throw error;
  });
  // Once the booking is saved and answered: a slow mail server can't hold it.
  if (token) after(() => sendConfirmation(reservation, token));
  return Response.json(reservation, { status: 201 });
});
