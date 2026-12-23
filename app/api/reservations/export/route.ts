import { apiRoute } from "@/lib/api";
import { plainText, toCsv } from "@/lib/csv";
import { getPool } from "@/lib/db";
import {
  parseDay,
  RESERVATION_COLUMNS,
  type Reservation,
} from "@/lib/reservations";
import { requireUserId } from "@/lib/session";

export const GET = apiRoute(async (request) => {
  requireUserId(request);
  const date = parseDay(request.nextUrl.searchParams.get("date"));
  // The file has no status column, so cancelled bookings are left out.
  const { rows } = await getPool().query<Reservation>(
    `SELECT ${RESERVATION_COLUMNS} FROM reservations
     WHERE reservations.date = $1::date AND reservations.status <> 'cancelled'
     ORDER BY "time", reservations.id`,
    [date],
  );
  const csv = toCsv([
    ["Time", "Party size", "Name", "Email", "Phone"],
    ...rows.map(({ time, partySize, name, email, phone }) => [
      time,
      partySize,
      plainText(name),
      email && plainText(email),
      // Only digits and punctuation, checked when booking: kept as it is.
      phone,
    ]),
  ]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bookings-${date}.csv"`,
    },
  });
});
