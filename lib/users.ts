import { invalidInput } from "./api";

/** A staff member as the API returns it, without the password hash. */
export type User = {
  id: number;
  name: string;
  email: string;
  createdAt: Date;
};

export const USER_COLUMNS = `id, name, email, created_at AS "createdAt"`;

export function parseName(value: unknown): string {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name || name.length > 100 || /\p{Cc}/u.test(name)) {
    throw invalidInput("name must be 1 to 100 characters of text");
  }
  return name;
}

/** Emails are stored in lower case, so one address is one account. */
export function parseEmail(value: unknown): string {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (
    email.length > 254 ||
    /\p{Cc}/u.test(email) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw invalidInput("email must be a valid email address");
  }
  return email;
}

export function parseNewPassword(value: unknown, field: string): string {
  if (typeof value !== "string" || value.length < 8 || value.length > 128) {
    throw invalidInput(`${field} must be 8 to 128 characters`);
  }
  return value;
}
