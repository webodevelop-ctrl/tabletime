"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookingFacts } from "@/components/booking-facts";
import {
  BottomBar,
  gutter,
  HomeLink,
  SiteHeader,
} from "@/components/site-bars";
import { Button } from "@/components/ui/button";
import type { Booking as Booked } from "@/lib/day";
import { restaurant } from "@/lib/restaurant";
import { cn } from "@/lib/utils";
import { BookingForm } from "./booking-form";

const FORM_ID = "booking";

/** The whole page: its main action is in the header and the bottom bar. */
export function Booking({ today }: { today: string }) {
  const [sending, setSending] = useState(false);
  const [booked, setBooked] = useState<Booked | null>(null);

  if (booked) return <Confirmation booking={booked} />;

  const action = (className: string) => (
    <Button
      type="submit"
      form={FORM_ID}
      disabled={sending}
      className={className}
    >
      {sending ? "Booking…" : "Book this table"}
    </Button>
  );

  return (
    <>
      <SiteHeader>{action("h-12 w-44")}</SiteHeader>

      <main className="grid gap-x-12 md:grid-cols-12">
        <div
          className={cn(
            gutter,
            "pt-8 pb-36 md:col-span-7 md:pt-14 md:pr-0 md:pb-32 lg:pr-0",
          )}
        >
          <h1 className="display text-[clamp(2.25rem,4.6vw,5rem)]">
            Book a table
          </h1>
          <p className="mt-4 max-w-[34rem] text-lg text-pretty md:mt-6 md:text-xl">
            Lunch and dinner, Tuesday to Saturday. Your table is confirmed
            straight away.
          </p>
          <BookingForm
            id={FORM_ID}
            today={today}
            sending={sending}
            onSending={setSending}
            onBooked={setBooked}
          >
            {action("mt-8 hidden h-16 w-64 text-xl md:inline-flex")}
          </BookingForm>
        </div>
        <div className="hidden md:col-span-5 md:block">
          <div className="sticky top-18">
            <div className="relative h-[calc(100svh-4.5rem)]">
              <Image
                src="/photos/dining-room-candle.jpg"
                alt="A candle on a round wooden table in the evening"
                fill
                loading="eager"
                sizes="(max-width: 767px) 1px, 150vh"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </main>

      <BottomBar>{action("h-13 flex-1 text-lg")}</BottomBar>
    </>
  );
}

function Confirmation({ booking }: { booking: Booked }) {
  const title = useRef<HTMLHeadingElement>(null);

  // The form is gone: start again from the top, and have the title read out.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    title.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className={cn(
        gutter,
        "on-blue flex min-h-svh flex-col bg-primary pb-12 text-primary-foreground md:pb-16",
      )}
    >
      <header className="flex h-14 items-center md:h-18">
        <HomeLink />
      </header>
      <main className="mt-auto pt-12">
        <h1
          ref={title}
          tabIndex={-1}
          className="display max-w-[14ch] text-[clamp(2.5rem,7.4vw,8rem)] focus-visible:outline-none"
        >
          Your table is booked
        </h1>
        <BookingFacts booking={booking} className="mt-10 md:mt-16" />
        <p className="mt-10 max-w-[32rem] text-lg text-pretty md:mt-16">
          We’re sending the details to{" "}
          <span className="font-bold wrap-anywhere">{booking.email}</span>, with
          a link to cancel. We’re at {restaurant.street}, {restaurant.city}. No
          email, or a question? Call us:
        </p>
        <a
          href={restaurant.phone.href}
          className="mt-2 inline-flex min-h-11 items-center text-2xl font-bold underline decoration-2 underline-offset-[0.25em] hover:decoration-4 md:text-4xl"
        >
          {restaurant.phone.label}
        </a>
        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex h-13 items-center justify-center bg-background px-6 text-lg font-bold text-primary transition-colors duration-200 hover:bg-foreground hover:text-background"
          >
            Back to the home page
          </Link>
        </div>
      </main>
    </div>
  );
}
