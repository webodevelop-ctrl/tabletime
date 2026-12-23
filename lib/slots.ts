import { invalidInput, MAX_ID } from "./api";

/** A bookable time on a weekday, from 1 (Monday) to 7 (Sunday). */
export type Slot = {
  id: number;
  weekday: number;
  time: string;
  seats: number;
};

export type SeatChange = { id: number; seats: number };

export const MAX_SEATS = 500;
const MAX_CHANGES = 100;

function isWholeNumber(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    Number.isInteger(value) && Number(value) >= min && Number(value) <= max
  );
}

export function parseSeatChanges(value: unknown): SeatChange[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > MAX_CHANGES
  ) {
    throw invalidInput(`slots must be a list of 1 to ${MAX_CHANGES} slots`);
  }

  const seen = new Set<number>();
  return value.map((item: unknown, index) => {
    const at = `slots[${index}]`;
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      throw invalidInput(`${at} must be an object with id and seats`);
    }
    const { id, seats, ...others } = item as Record<string, unknown>;
    const [unknownField] = Object.keys(others);
    if (unknownField !== undefined) {
      throw invalidInput(`Unknown field: ${at}.${unknownField}`);
    }
    if (!isWholeNumber(id, 1, MAX_ID)) {
      throw invalidInput(`${at}.id must be the id of a slot`);
    }
    if (!isWholeNumber(seats, 0, MAX_SEATS)) {
      throw invalidInput(
        `${at}.seats must be a whole number from 0 to ${MAX_SEATS}`,
      );
    }
    if (seen.has(id)) throw invalidInput(`${at}.id appears more than once`);
    seen.add(id);
    return { id, seats };
  });
}
