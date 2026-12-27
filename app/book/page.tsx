import type { Metadata } from "next";
import { today } from "@/lib/dates";
import { restaurant } from "@/lib/restaurant";
import { Booking } from "./booking";

// The days on offer start from the day of the visit.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Book a table | ${restaurant.name}`,
  description: `Book a table online at ${restaurant.name}, French bistro in Paris. Lunch and dinner, Tuesday to Saturday, for up to 8 guests.`,
  alternates: { canonical: "/book" },
};

export default async function BookPage({ searchParams }: PageProps<"/book">) {
  return <Booking today={today()} wanted={await searchParams} />;
}
