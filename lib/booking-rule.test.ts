import { describe, expect, it } from "vitest";
import { remainingSeats } from "./booking-rule";
import type { Status } from "./reservations";

const booking = (partySize: number, status: Status = "booked") => ({
  partySize,
  status,
});

describe("remaining seats", () => {
  it.each([0, 10, 500])("are all %i seats without a booking", (capacity) => {
    expect(remainingSeats(capacity, [])).toBe(capacity);
  });

  it("are the capacity minus the guests, not the number of bookings", () => {
    expect(remainingSeats(10, [booking(4), booking(3)])).toBe(3);
  });

  it.each<Status>(["booked", "arrived", "no_show"])(
    "leave out the guests of a booking marked %s",
    (status) => {
      expect(remainingSeats(10, [booking(4, status)])).toBe(6);
    },
  );

  it("include those of a cancelled booking again", () => {
    expect(remainingSeats(10, [booking(4, "cancelled")])).toBe(10);
  });

  it("count every status together, leaving out only the cancelled ones", () => {
    const bookings = [
      booking(1, "booked"),
      booking(8, "cancelled"),
      booking(2, "arrived"),
      booking(3, "no_show"),
      booking(5, "cancelled"),
    ];
    expect(remainingSeats(10, bookings)).toBe(4);
  });

  // A party is refused when it is larger than what remains.
  it("are 2 when 8 of 10 are taken: room for a party of 2, not of 3", () => {
    expect(remainingSeats(10, [booking(5), booking(3)])).toBe(2);
  });

  it("are 1 when one seat is left", () => {
    expect(remainingSeats(10, [booking(8), booking(1)])).toBe(1);
  });

  it("are 0 when the slot is exactly full", () => {
    expect(remainingSeats(10, [booking(8), booking(2)])).toBe(0);
  });

  it("count a phone booking of more than 8 guests", () => {
    expect(remainingSeats(500, [booking(120)])).toBe(380);
  });

  it("are 0, never negative, when the capacity was lowered below the bookings", () => {
    expect(remainingSeats(6, [booking(8), booking(2)])).toBe(0);
  });

  it("stay 0 after a cancellation that leaves the slot over its capacity", () => {
    const bookings = [booking(6), booking(2, "cancelled")];
    expect(remainingSeats(4, bookings)).toBe(0);
  });

  it("come back after enough cancellations in an over-booked slot", () => {
    const bookings = [booking(6, "cancelled"), booking(2)];
    expect(remainingSeats(4, bookings)).toBe(2);
  });

  it("are 0 in a closed slot, even with bookings made before it closed", () => {
    expect(remainingSeats(0, [booking(2)])).toBe(0);
    expect(remainingSeats(0, [booking(2, "cancelled")])).toBe(0);
  });

  it("are computed without changing the bookings", () => {
    const bookings = Object.freeze([
      Object.freeze(booking(2)),
      Object.freeze(booking(3, "cancelled")),
    ]);
    expect(remainingSeats(10, bookings)).toBe(8);
    expect(bookings).toEqual([booking(2), booking(3, "cancelled")]);
  });
});
