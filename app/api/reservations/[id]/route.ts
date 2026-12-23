import { after } from "next/server";
import { ApiError, apiRoute, parseId, readBody } from "@/lib/api";
import { today } from "@/lib/dates";
import { needsDayReached } from "@/lib/day";
import { getPool } from "@/lib/db";
import { sendCancellation } from "@/lib/mailer";
import {
  parseStatus,
  PREVIOUS_STATUSES,
  RESERVATION_COLUMNS,
  type Reservation,
  type Status,
} from "@/lib/reservations";
import { requireUserId } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

export const PATCH = apiRoute(async (request, { params }: Context) => {
  requireUserId(request);
  const id = parseId((await params).id);
  const body = await readBody(request, ["status"]);
  const status = parseStatus(body.status);

  // The latest day a booking can have for this change, or null for any day.
  const lastDay = needsDayReached(status) ? today() : null;

  // The current status is checked by the update itself, so two members acting
  // at the same time can't both succeed on a change that is no longer allowed.
  const pool = getPool();
  const { rows } = await pool.query<Reservation>(
    `UPDATE reservations SET status = $2, updated_at = now()
     WHERE id = $1 AND status = ANY($3::text[])
       AND ($4::date IS NULL OR date <= $4::date)
     RETURNING ${RESERVATION_COLUMNS}`,
    [id, status, PREVIOUS_STATUSES[status], lastDay],
  );
  const changed = rows[0];
  if (changed) {
    if (status === "cancelled") after(() => sendCancellation(changed));
    return Response.json(changed);
  }

  const current = await pool.query<{ status: Status }>(
    "SELECT status FROM reservations WHERE id = $1",
    [id],
  );
  if (!current.rows[0]) {
    throw new ApiError(
      404,
      "RESERVATION_NOT_FOUND",
      "This reservation doesn't exist",
    );
  }
  const previous = current.rows[0].status;
  throw new ApiError(
    409,
    "STATUS_CHANGE_NOT_ALLOWED",
    lastDay && PREVIOUS_STATUSES[status].includes(previous)
      ? `A reservation can't be marked ${status} before its day`
      : `A reservation can't go from ${previous} to ${status}`,
  );
});
