import { expect, it } from "vitest";
import { openingLine } from "./opening";

it.each([
  ["2026-12-23", "09:00", "Open today, last table at 21:00"],
  ["2026-12-23", "21:00", "Open today, last table at 21:00"],
  ["2026-12-23", "21:01", "Closed for tonight, open again tomorrow"],
  ["2026-12-26", "22:30", "Closed for tonight, open again Tuesday"],
  ["2026-12-27", "12:00", "Closed today, open again Tuesday"],
  ["2026-12-28", "12:00", "Closed today, open again tomorrow"],
])("on %s at %s, says: %s", (day, time, line) => {
  expect(openingLine(day, time)).toBe(line);
});
