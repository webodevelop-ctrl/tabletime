import { expect, it } from "vitest";
import { demoReservations, isLocalDatabase, nextOpenDays } from "./demo-data";

it.each([
  ["Wednesday", "2026-12-23", ["2026-12-23", "2026-12-24"]],
  ["Saturday", "2026-12-26", ["2026-12-26", "2026-12-29"]],
  ["Sunday", "2026-12-27", ["2026-12-29", "2026-12-30"]],
  ["Monday", "2026-12-28", ["2026-12-29", "2026-12-30"]],
])("finds the next open days from a %s", (_name, today, days) => {
  expect(nextOpenDays(today, 2)).toEqual(days);
});

it("fills 12:30 and books 6 seats at 20:00 on the first day", () => {
  const seats = (time: string) =>
    demoReservations("2026-12-23")
      .filter(
        (booking) =>
          booking.date === "2026-12-23" &&
          booking.time === time &&
          booking.status !== "cancelled",
      )
      .reduce((total, { partySize }) => total + partySize, 0);

  expect(seats("12:30")).toBe(10);
  expect(seats("20:00")).toBe(6);
});

it("covers both days, every status and both sources", () => {
  const bookings = demoReservations("2026-12-23");
  const values = (key: "date" | "status" | "source") =>
    [...new Set(bookings.map((booking) => booking[key]))].sort();

  expect(bookings).toHaveLength(10);
  expect(values("date")).toEqual(["2026-12-23", "2026-12-24"]);
  expect(values("status")).toEqual([
    "arrived",
    "booked",
    "cancelled",
    "no_show",
  ]);
  expect(values("source")).toEqual(["online", "phone"]);
});

it("follows the booking rules", () => {
  const bookings = demoReservations("2026-12-23");
  expect(new Set(bookings.map(({ reference }) => reference)).size).toBe(10);
  for (const { reference, source, email, partySize } of bookings) {
    expect(reference).toMatch(/^[2-9A-HJ-NP-Z]{6}$/);
    expect(partySize).toBeLessThanOrEqual(8);
    if (source === "online") expect(email).toMatch(/^[a-z.]+@example\.com$/);
  }
});

it.each([
  ["postgresql://u:p@localhost:5432/tabletime", true],
  ["postgresql://u:p@127.0.0.1/tabletime", true],
  ["postgresql://u:p@[::1]:5432/tabletime", true],
  ["postgresql://u:p@db:5432/tabletime", true],
  ["postgresql:///tabletime?host=/tmp", true],
  ["postgresql://u:p@tabletime.abc.eu-west-3.rds.amazonaws.com/db", false],
  ["postgresql://u:p@localhost/db?host=db.example.com", false],
  ["postgresql://u:p@10.0.0.5/db", false],
  ["not an address", false],
])("tells whether %s is local", (address, local) => {
  expect(isLocalDatabase(address)).toBe(local);
});
