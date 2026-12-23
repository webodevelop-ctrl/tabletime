import { apiRoute, invalidInput, readBody } from "@/lib/api";
import { getPool } from "@/lib/db";
import {
  createReference,
  parseDay,
  parseReservation,
  parseSource,
  RESERVATION_COLUMNS,
  RESERVATION_FIELDS,
  type Reservation,
} from "@/lib/reservations";
import { requireUserId } from "@/lib/session";

const REFERENCE_ATTEMPTS = 5;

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

// TODO: the seat rule. Until then, a slot can be booked beyond its seats.
export const POST = apiRoute(async (request) => {
  const body = await readBody(request, RESERVATION_FIELDS);
  const source = parseSource(body.source);
  if (source === "phone") requireUserId(request);
  const booking = parseReservation(body, source);

  const pool = getPool();
  const slot = await pool.query<{ id: number }>(
    `SELECT id FROM slots
     WHERE weekday = extract(isodow FROM $1::date) AND slot_time = $2::time`,
    [booking.date, booking.time],
  );
  if (!slot.rows[0]) {
    throw invalidInput("time must be one of the slots open on this date");
  }

  // A reference that is already used inserts nothing: try another one.
  for (let attempt = 0; attempt < REFERENCE_ATTEMPTS; attempt++) {
    const { rows } = await pool.query<Reservation>(
      `INSERT INTO reservations
         (reference, date, slot_id, party_size, name, email, phone, status, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'booked', $8)
       ON CONFLICT (reference) DO NOTHING
       RETURNING ${RESERVATION_COLUMNS}`,
      [
        createReference(),
        booking.date,
        slot.rows[0].id,
        booking.partySize,
        booking.name,
        booking.email,
        booking.phone,
        source,
      ],
    );
    if (rows[0]) return Response.json(rows[0], { status: 201 });
  }
  throw new Error("No free reservation reference found");
});
