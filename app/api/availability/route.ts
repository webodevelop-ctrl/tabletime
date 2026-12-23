import { apiRoute } from "@/lib/api";
import { remainingSeats } from "@/lib/booking-rule";
import { getPool } from "@/lib/db";
import { parseBookingDay, type Reservation } from "@/lib/reservations";
import type { Slot } from "@/lib/slots";

type SlotBooking = Pick<Reservation, "partySize" | "status"> & {
  slotId: number;
};

/** The day's slots with their remaining seats: none on a closed day. */
export const GET = apiRoute(async (request) => {
  const date = parseBookingDay(request.nextUrl.searchParams.get("date"));

  const pool = getPool();
  const slots = await pool.query<Omit<Slot, "weekday">>(
    `SELECT id, to_char(slot_time, 'HH24:MI') AS "time", seats FROM slots
     WHERE weekday = extract(isodow FROM $1::date) ORDER BY slot_time`,
    [date],
  );
  const bookings = await pool.query<SlotBooking>(
    `SELECT slot_id AS "slotId", party_size AS "partySize", status
     FROM reservations WHERE date = $1::date`,
    [date],
  );

  return Response.json(
    slots.rows.map(({ id, time, seats }) => ({
      time,
      remaining: remainingSeats(
        seats,
        bookings.rows.filter(({ slotId }) => slotId === id),
      ),
    })),
  );
});
