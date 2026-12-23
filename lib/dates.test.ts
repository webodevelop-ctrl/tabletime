import { afterEach, expect, it, vi } from "vitest";
import { addDays, isDay, today } from "./dates";

afterEach(() => vi.useRealTimers());

it.each([
  ["2026-12-23T22:59:59Z", "2026-12-23"],
  ["2026-12-23T23:00:00Z", "2026-12-24"],
  ["2026-07-01T21:59:59Z", "2026-07-01"],
  ["2026-07-01T22:00:00Z", "2026-07-02"],
])("at %s, today in Paris is %s", (instant, day) => {
  vi.useFakeTimers({ now: new Date(instant) });
  expect(today()).toBe(day);
});

it("adds days across months, years and clock changes", () => {
  expect(addDays("2026-12-23", 60)).toBe("2027-02-21");
  expect(addDays("2027-03-27", 2)).toBe("2027-03-29");
  expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
});

it("accepts only days that exist", () => {
  expect(isDay("2028-02-29")).toBe(true);
  for (const value of [
    "2026-02-29",
    "2026-02-30",
    "2026-13-01",
    "0000-01-01",
    "2026-1-1",
    "2026-12-23T00:00",
    "",
    20261223,
    null,
  ]) {
    expect(isDay(value)).toBe(false);
  }
});
