import { after } from "next/server";
import { ApiError, apiRoute } from "@/lib/api";
import { today } from "@/lib/dates";
import { getPool } from "@/lib/db";
import {
  findByToken,
  hashCancelToken,
  reservationNotFound,
  toGuestReservation,
} from "@/lib/guest-reservation";
import { sendCancellation } from "@/lib/mailer";
import { RESERVATION_COLUMNS, type Reservation } from "@/lib/reservations";

type Context = { params: Promise<{ token: string }> };

export const POST = apiRoute(async (_request, { params }: Context) => {
  const { token } = await params;

  // The update checks the rules itself: two clicks can't both cancel.
  const { rows } = await getPool().query<Reservation>(
    `UPDATE reservations SET status = 'cancelled', updated_at = now()
     WHERE cancel_token_hash = $1 AND status = 'booked' AND date >= $2::date
     RETURNING ${RESERVATION_COLUMNS}`,
    [hashCancelToken(token), today()],
  );
  const cancelled = rows[0];
  if (cancelled) {
    after(() => sendCancellation(cancelled));
    return Response.json(toGuestReservation(cancelled));
  }

  if (!(await findByToken(token))) throw reservationNotFound();
  throw new ApiError(
    409,
    "STATUS_CHANGE_NOT_ALLOWED",
    "This reservation can't be cancelled any more",
  );
});
