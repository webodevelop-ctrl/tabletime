import { randomBytes } from "node:crypto";
import { invalidInput } from "./api";
import { addDays, isDay, today } from "./dates";
import { MAX_SEATS } from "./slots";
import { parseEmail, parseName } from "./users";

export type Source = "online" | "phone";
export type Status = "booked" | "cancelled" | "arrived" | "no_show";

export type Reservation = {
  id: number;
  reference: string;
  date: string;
  time: string;
  partySize: number;
  name: string;
  email: string | null;
  phone: string;
  status: Status;
  source: Source;
  /** An email to the guest could not be sent. */
  emailFailed: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export const RESERVATION_COLUMNS = `reservations.id, reservations.reference,
  reservations.date, (
    SELECT to_char(slots.slot_time, 'HH24:MI') FROM slots
    WHERE slots.id = reservations.slot_id
  ) AS "time", reservations.party_size AS "partySize", reservations.name,
  reservations.email, reservations.phone, reservations.status,
  reservations.source, reservations.email_failed AS "emailFailed",
  reservations.created_at AS "createdAt",
  reservations.updated_at AS "updatedAt"`;

export const RESERVATION_FIELDS = [
  "source",
  "date",
  "time",
  "partySize",
  "name",
  "email",
  "phone",
] as const;

const DAYS_AHEAD = 60;
const MAX_PARTY_ONLINE = 8;

/** For each new status, the statuses it can follow. Cancelled is final. */
export const PREVIOUS_STATUSES: Record<Status, readonly Status[]> = {
  booked: ["arrived", "no_show"],
  cancelled: ["booked"],
  arrived: ["booked", "arrived", "no_show"],
  no_show: ["booked", "arrived", "no_show"],
};

export function parseStatus(value: unknown): Status {
  if (typeof value !== "string" || !Object.hasOwn(PREVIOUS_STATUSES, value)) {
    throw invalidInput("status must be booked, cancelled, arrived or no_show");
  }
  return value as Status;
}

export function parseSource(value: unknown): Source {
  if (value === undefined) return "online";
  if (value !== "online" && value !== "phone") {
    throw invalidInput("source must be online or phone");
  }
  return value;
}

/** Any day that exists, for reading: staff can look at the past. */
export function parseDay(value: unknown): string {
  if (!isDay(value)) throw invalidInput("date must be a day, as YYYY-MM-DD");
  return value;
}

/** A day that can be booked: from today to 60 days ahead, both included. */
export function parseBookingDay(value: unknown): string {
  const day = parseDay(value);
  const first = today();
  const last = addDays(first, DAYS_AHEAD);
  if (day < first || day > last) {
    throw invalidInput(`date must be from ${first} to ${last}`);
  }
  return day;
}

function parseTime(value: unknown): string {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw invalidInput("time must be a time slot, such as 20:00");
  }
  return value;
}

function parsePartySize(value: unknown, source: Source): number {
  const max = source === "online" ? MAX_PARTY_ONLINE : MAX_SEATS;
  const size = Number(value);
  if (!Number.isInteger(value) || size < 1 || size > max) {
    throw invalidInput(`partySize must be a whole number from 1 to ${max}`);
  }
  return size;
}

function parsePhone(value: unknown): string {
  const phone = typeof value === "string" ? value.trim() : "";
  const digits = phone.replace(/\D/g, "").length;
  if (!/^\+?[\d ().-]{1,30}$/.test(phone) || digits < 6 || digits > 15) {
    throw invalidInput("phone must be a phone number with 6 to 15 digits");
  }
  return phone;
}

export function parseReservation(
  body: Partial<Record<(typeof RESERVATION_FIELDS)[number], unknown>>,
  source: Source,
) {
  const withoutEmail = body.email === undefined || body.email === null;
  return {
    source,
    date: parseBookingDay(body.date),
    time: parseTime(body.time),
    partySize: parsePartySize(body.partySize, source),
    name: parseName(body.name),
    // Optional by phone, required online.
    email: source === "phone" && withoutEmail ? null : parseEmail(body.email),
    phone: parsePhone(body.phone),
  };
}

const REFERENCE_LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** Six characters that are easy to read out over the phone. */
export function createReference(): string {
  // 32 letters divide 256 evenly, so each one is equally likely.
  return Array.from(
    randomBytes(6),
    (byte) => REFERENCE_LETTERS[byte % REFERENCE_LETTERS.length],
  ).join("");
}
