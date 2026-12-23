import { addDays } from "../lib/dates.ts";
import type { Source, Status } from "../lib/reservations.ts";

export type DemoReservation = {
  reference: string;
  date: string;
  time: string;
  partySize: number;
  name: string;
  email: string | null;
  phone: string;
  status: Status;
  source: Source;
};

/** The next days from Tuesday to Saturday, starting with `day` itself. */
export function nextOpenDays(day: string, count: number): string[] {
  const days: string[] = [];
  for (let next = day; days.length < count; next = addDays(next, 1)) {
    const weekday = new Date(`${next}T00:00:00Z`).getUTCDay();
    if (weekday >= 2 && weekday <= 6) days.push(next);
  }
  return days;
}

/** Ten bookings covering every status and both sources. */
export function demoReservations(today: string): DemoReservation[] {
  const [first, second] = nextOpenDays(today, 2);
  const rows: [string, string, number, string, Status, Source][] = [
    // Full: 10 seats. A no-show still counts.
    [first, "12:30", 4, "Alice Martin", "arrived", "online"],
    [first, "12:30", 4, "Bruno Petit", "booked", "online"],
    [first, "12:30", 2, "Chloe Durand", "no_show", "phone"],
    // 6 seats booked, 4 left.
    [first, "20:00", 4, "David Moreau", "booked", "online"],
    [first, "20:00", 2, "Emma Laurent", "booked", "phone"],
    // Cancelled: takes no seats.
    [first, "19:30", 2, "Felix Simon", "cancelled", "online"],
    [second, "12:00", 2, "Grace Michel", "booked", "online"],
    [second, "19:30", 3, "Hugo Garcia", "booked", "phone"],
    [second, "20:00", 2, "Ines Roux", "booked", "online"],
    [second, "20:30", 6, "Jules Fournier", "booked", "online"],
  ];
  return rows.map(([date, time, partySize, name, status, source], index) => ({
    reference: `DEMA2${"23456789AB"[index]}`,
    date,
    time,
    partySize,
    name,
    email:
      source === "phone"
        ? null
        : `${name.toLowerCase().replace(" ", ".")}@example.com`,
    phone: `01 99 00 20 ${10 + index}`,
    status,
    source,
  }));
}

/**
 * True for this computer, or a Docker service name such as `db`: the seed
 * deletes every booking, so it must never reach a hosted database.
 */
export function isLocalDatabase(connectionString: string): boolean {
  if (!URL.canParse(connectionString)) return false;
  const { hostname, searchParams } = new URL(connectionString);
  // `?host=` replaces the host of the address.
  const host = searchParams.get("host") ?? hostname;
  return (
    host.startsWith("/") ||
    ["127.0.0.1", "[::1]"].includes(host) ||
    /^[a-z][\w-]*$/i.test(host)
  );
}
