import { after } from "next/server";
import { ApiError, apiRoute, parseId, readBody } from "@/lib/api";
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

  // The current status is checked by the update itself, so two members acting
  // at the same time can't both succeed on a change that is no longer allowed.
  const pool = getPool();
  const { rows } = await pool.query<Reservation>(
    `UPDATE reservations SET status = $2, updated_at = now()
     WHERE id = $1 AND status = ANY($3::text[])
     RETURNING ${RESERVATION_COLUMNS}`,
    [id, status, PREVIOUS_STATUSES[status]],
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
  throw new ApiError(
    409,
    "STATUS_CHANGE_NOT_ALLOWED",
    `A reservation can't go from ${current.rows[0].status} to ${status}`,
  );
});
