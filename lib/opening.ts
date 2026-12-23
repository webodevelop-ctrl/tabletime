import { addDays } from "./dates";
import { formatDay, isOpenDay, openDayFrom } from "./day";
import { restaurant } from "./restaurant";

const lastTable = restaurant.dinner[restaurant.dinner.length - 1];

/**
 * Whether guests can still come on that day, at that time (`20:00`), in Paris.
 * It follows the weekly opening days: single closed dates, such as holidays,
 * don't exist yet (SPEC.md, section 11).
 */
export function openingLine(day: string, time: string): string {
  const open = isOpenDay(day);
  if (open && time <= lastTable) {
    return `Open today, last table at ${lastTable}`;
  }

  const tomorrow = addDays(day, 1);
  const next = openDayFrom(tomorrow);
  const when =
    next === tomorrow ? "tomorrow" : formatDay(next, { weekday: "long" });
  return `Closed ${open ? "for tonight" : "today"}, open again ${when}`;
}
