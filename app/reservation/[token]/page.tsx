import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findByToken } from "@/lib/guest-reservation";
import { restaurant } from "@/lib/restaurant";
import { ReservationView } from "./reservation-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Your reservation | ${restaurant.name}`,
  // The address is a secret: keep it from search engines and other sites.
  robots: { index: false, follow: false },
  referrer: "same-origin",
};

export default async function ReservationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  // Reading never cancels: email scanners open links on their own.
  const reservation = await findByToken(token);
  if (!reservation) notFound();
  return <ReservationView token={token} initial={reservation} />;
}
