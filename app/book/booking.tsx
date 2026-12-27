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
import { BookingForm, type Wanted } from "./booking-form";

const FORM_ID = "booking";

/** The whole page: its main action is in the header and the bottom bar. */
export function Booking({
  today,
  wanted = {},
}: {
  today: string;
  wanted?: Wanted;
}) {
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
            wanted={wanted}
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
    <div className="md:grid md:grid-cols-12">
      <header
        className={cn(
          gutter,
          "absolute top-0 z-10 flex h-14 items-center md:h-18",
        )}
      >
        <HomeLink className="text-primary-foreground max-md:focus-visible:outline-primary-foreground md:text-primary" />
      </header>
      <div className="relative h-72.5 overflow-clip md:sticky md:top-0 md:order-last md:col-span-5 md:h-svh">
        {/* On a phone, a close view of the card: the photo is taller than its frame. */}
        <div className="absolute inset-x-0 -top-77 h-160 md:inset-0 md:h-auto">
          <Image
            src="/photos/reserved.jpg"
            alt="A card on a restaurant table that reads “Reserved, Chez Lina”"
            fill
            loading="eager"
            sizes="(max-width: 767px) 60rem, 150vh"
            className="object-cover object-[27%_50%]"
          />
        </div>
      </div>
      <main
        className={cn(
          gutter,
          "pt-6 pb-12 md:col-span-7 md:flex md:min-h-svh md:flex-col md:justify-center md:pt-26",
        )}
      >
        <h1
          ref={title}
          tabIndex={-1}
          className="display text-[min(10.8vw,3.5rem)] leading-[0.95] tracking-[-0.035em] focus-visible:outline-none md:text-[clamp(3rem,5.6vw,7rem)]"
        >
          Your table <br />
          is booked
        </h1>
        <BookingFacts booking={booking} compact className="mt-6 md:mt-12" />
        <p className="mt-6 max-w-[32rem] leading-[1.45] font-semibold text-pretty md:mt-12 md:text-lg">
          We’re sending the details to{" "}
          <span className="font-black wrap-anywhere">{booking.email}</span>,
          with a link to cancel. We’re at {restaurant.street}, {restaurant.city}
          . No email, or a question? Call us:
        </p>
        <a
          href={restaurant.phone.href}
          className="mt-2 inline-flex min-h-11 items-center self-start text-2xl font-bold underline decoration-2 underline-offset-[0.25em] hover:decoration-4"
        >
          {restaurant.phone.label}
        </a>
        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex h-13 items-center justify-center bg-primary px-6 text-lg font-bold text-primary-foreground transition-colors duration-200 hover:bg-foreground"
          >
            Back to the home page
          </Link>
        </div>
      </main>
    </div>
  );
}
