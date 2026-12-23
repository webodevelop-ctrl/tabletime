import { expect, it } from "vitest";
import {
  ACTIONS,
  daySlots,
  formatDay,
  openDayFrom,
  openWeek,
  type Booking,
} from "./day";
import { PREVIOUS_STATUSES, type Status } from "./reservations";

it("offers exactly the status changes that the API allows", () => {
  for (const from of Object.keys(ACTIONS) as Status[]) {
    const allowed = (Object.keys(PREVIOUS_STATUSES) as Status[]).filter(
      (to) => to !== from && PREVIOUS_STATUSES[to].includes(from),
    );
    expect([...ACTIONS[from]].sort()).toEqual(allowed.sort());
  }
});

it.each([
  ["a Tuesday", "2026-12-22"],
  ["a Saturday", "2026-12-26"],
  ["the Sunday before", "2026-12-20"],
  ["the Monday before", "2026-12-21"],
])("shows the open days of the week for %s", (_name, day) => {
  expect(openWeek(day)).toEqual([
    "2026-12-22",
    "2026-12-23",
    "2026-12-24",
    "2026-12-25",
    "2026-12-26",
  ]);
});

it("moves closed days to the next Tuesday", () => {
  expect(openDayFrom("2026-12-27")).toBe("2026-12-29");
  expect(openDayFrom("2026-12-23")).toBe("2026-12-23");
});

it("writes a day in full", () => {
  expect(formatDay("2026-12-23")).toBe("Wednesday 23 December");
});

it("counts every booking but the cancelled ones, and lists those last", () => {
  const booking = (id: number, status: Status, partySize: number): Booking => ({
    id,
    reference: `REF00${id}`,
    date: "2026-12-23",
    time: "20:00",
    partySize,
    name: `Guest ${id}`,
    email: null,
    phone: "01 99 00 00 01",
    status,
    source: "phone",
    emailFailed: false,
  });
  const [slot, ...others] = daySlots(
    "2026-12-23",
    [
      { id: 1, weekday: 3, time: "20:00", seats: 10 },
      { id: 2, weekday: 4, time: "20:00", seats: 10 },
    ],
    [
      booking(1, "cancelled", 8),
      booking(2, "booked", 2),
      booking(3, "no_show", 3),
    ],
  );
  expect(others).toEqual([]);
  expect(slot.taken).toBe(5);
  expect(slot.bookings.map(({ id }) => id)).toEqual([2, 3, 1]);
});
