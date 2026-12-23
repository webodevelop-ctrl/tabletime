// Days are `YYYY-MM-DD` text. UTC is only used here for calendar arithmetic.

const parisDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today's day in Paris, whatever the server's time zone. */
export function today(): string {
  const parts = Object.fromEntries(
    parisDay.formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

const parisTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** The time in Paris, such as `20:00`. */
export function timeNow(): string {
  return parisTime.format(new Date());
}

export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

/** True for a day that exists: "2026-02-30" doesn't. */
export function isDay(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
    addDays(value, 0) === value
  );
}
