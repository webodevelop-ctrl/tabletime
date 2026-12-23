// Type only: this module has no database access and no Node.js imports.
import type { Reservation } from "./reservations";

/**
 * The seats left in a slot on one day, never below 0. `bookings` are all those
 * of that day and slot: only cancelled ones give their seats back.
 */
export function remainingSeats(
  capacity: number,
  bookings: readonly Pick<Reservation, "partySize" | "status">[],
): number {
  const taken = bookings
    .filter(({ status }) => status !== "cancelled")
    .reduce((sum, { partySize }) => sum + partySize, 0);
  // Staff can lower the capacity below what is already booked.
  return Math.max(capacity - taken, 0);
}
