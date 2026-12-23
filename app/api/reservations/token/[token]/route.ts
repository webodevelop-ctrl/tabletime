import { apiRoute } from "@/lib/api";
import { findByToken, reservationNotFound } from "@/lib/guest-reservation";

type Context = { params: Promise<{ token: string }> };

export const GET = apiRoute(async (_request, { params }: Context) => {
  const reservation = await findByToken((await params).token);
  if (!reservation) throw reservationNotFound();
  return Response.json(reservation);
});
