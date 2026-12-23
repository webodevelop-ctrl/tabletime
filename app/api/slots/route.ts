import { ApiError, apiRoute, readBody } from "@/lib/api";
import { getPool } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { parseSeatChanges, type Slot } from "@/lib/slots";

async function listSlots(): Promise<Slot[]> {
  const { rows } = await getPool().query<Slot>(
    `SELECT id, weekday, to_char(slot_time, 'HH24:MI') AS "time", seats
     FROM slots ORDER BY weekday, slot_time`,
  );
  return rows;
}

export const GET = apiRoute(async (request) => {
  requireUserId(request);
  return Response.json(await listSlots());
});

/** Saves the seats of the slots sent, and leaves the others as they are. */
export const PUT = apiRoute(async (request) => {
  requireUserId(request);
  const body = await readBody(request, ["slots"]);
  const changes = parseSeatChanges(body.slots);

  // One statement, so it saves every change or, if an id is unknown, none.
  const { rowCount } = await getPool().query(
    `UPDATE slots SET seats = input.seats
     FROM unnest($1::integer[], $2::integer[]) AS input (id, seats)
     WHERE slots.id = input.id
       AND (SELECT count(*) FROM slots WHERE id = ANY($1::integer[]))
         = cardinality($1::integer[])`,
    [changes.map(({ id }) => id), changes.map(({ seats }) => seats)],
  );
  if (rowCount === 0) {
    throw new ApiError(
      404,
      "SLOT_NOT_FOUND",
      "One of these slots doesn't exist, so nothing was saved",
    );
  }
  return Response.json(await listSlots());
});
