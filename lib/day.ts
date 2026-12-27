// Helpers for the staff pages. They run in the browser: no Node.js imports.
import { addDays, today } from "./dates";
import type { Reservation, Status } from "./reservations";
import type { Slot } from "./slots";

/** A booking as the browser receives it. */
export type Booking = Omit<Reservation, "createdAt" | "updatedAt">;

/** The changes staff can make from each status, in the order of the buttons. */
export const ACTIONS: Record<Status, readonly Status[]> = {
  booked: ["arrived", "no_show", "cancelled"],
  arrived: ["no_show", "booked"],
  no_show: ["arrived", "booked"],
  cancelled: [],
};

/** Whether a guest came or not can't be known before the booking's day. */
export function needsDayReached(status: Status): boolean {
  return status === "arrived" || status === "no_show";
}

/** The changes staff can make to a booking today, in Paris. */
export function actionsFor({
  status,
  date,
}: Pick<Booking, "status" | "date">): Status[] {
  const reached = date <= today();
  return ACTIONS[status].filter((next) => reached || !needsDayReached(next));
}

/** From 1 (Monday) to 7 (Sunday). */
export function weekdayOf(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay() || 7;
}

export function isOpenDay(day: string): boolean {
  const weekday = weekdayOf(day);
  return weekday >= 2 && weekday <= 6;
}

/** The day itself if it is open, otherwise the Tuesday that follows. */
export function openDayFrom(day: string): string {
  let open = day;
  while (!isOpenDay(open)) open = addDays(open, 1);
  return open;
}

/** The open days a guest can book online, from today to 60 days ahead. */
export function bookableDays(today: string): string[] {
  return Array.from({ length: 61 }, (_, count) => addDays(today, count)).filter(
    isOpenDay,
  );
}

/** Tuesday to Saturday of the day's week. A Sunday looks ahead. */
export function openWeek(day: string): string[] {
  const open = openDayFrom(day);
  const tuesday = addDays(open, 2 - weekdayOf(open));
  return [0, 1, 2, 3, 4].map((count) => addDays(tuesday, count));
}

export function formatDay(
  day: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
  },
): string {
  return new Intl.DateTimeFormat("en-GB", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

export type DaySlot = Slot & { taken: number; bookings: Booking[] };

/** The day's slots with their bookings. Only cancelled bookings free seats. */
export function daySlots(
  day: string,
  slots: readonly Slot[],
  bookings: readonly Booking[],
): DaySlot[] {
  const weekday = weekdayOf(day);
  return slots
    .filter((slot) => slot.weekday === weekday)
    .map((slot) => {
      const own = bookings.filter(({ time }) => time === slot.time);
      const kept = own.filter(({ status }) => status !== "cancelled");
      const cancelled = own.filter(({ status }) => status === "cancelled");
      return {
        ...slot,
        taken: kept.reduce((sum, { partySize }) => sum + partySize, 0),
        bookings: [...kept, ...cancelled],
      };
    });
}

/** The parties a guest can book online. Larger ones call. */
export const PARTY_SIZES = [1, 2, 3, 4, 5, 6, 7, 8];

export function guests(count: number): string {
  return `${count} ${count === 1 ? "guest" : "guests"}`;
}
