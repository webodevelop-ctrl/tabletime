import { createHash, randomBytes } from "node:crypto";
import { ApiError } from "./api";
import { today } from "./dates";
import { getPool } from "./db";
import { RESERVATION_COLUMNS, type Reservation } from "./reservations";

/** What the private link shows: no contact details and no id. */
export type GuestReservation = Pick<
  Reservation,
  "reference" | "date" | "time" | "partySize" | "name" | "status"
> & { cancellable: boolean };

/** The secret in the private link. Only its hash is stored. */
export function createCancelToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashCancelToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function toGuestReservation(reservation: Reservation): GuestReservation {
  const { reference, date, time, partySize, name, status } = reservation;
  return {
    reference,
    date,
    time,
    partySize,
    name,
    status,
    // Through the end of the booking day, in Paris.
    cancellable: status === "booked" && date >= today(),
  };
}

export async function findByToken(
  token: string,
): Promise<GuestReservation | null> {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const { rows } = await getPool().query<Reservation>(
    `SELECT ${RESERVATION_COLUMNS} FROM reservations
     WHERE cancel_token_hash = $1`,
    [hashCancelToken(token)],
  );
  return rows[0] ? toGuestReservation(rows[0]) : null;
}

export function reservationNotFound(): ApiError {
  return new ApiError(
    404,
    "RESERVATION_NOT_FOUND",
    "This reservation doesn't exist",
  );
}
