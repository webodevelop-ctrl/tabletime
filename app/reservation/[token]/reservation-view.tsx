"use client";

import { useRef, useState } from "react";
import { BookLink } from "@/components/book-link";
import { BookingFacts } from "@/components/booking-facts";
import { BottomBar, gutter, SiteHeader } from "@/components/site-bars";
import { Button } from "@/components/ui/button";
import type { GuestReservation } from "@/lib/guest-reservation";
import { restaurant } from "@/lib/restaurant";
import { request, RequestError } from "@/lib/staff-api";
import { cn } from "@/lib/utils";

export function ReservationView({
  token,
  initial,
}: {
  token: string;
  initial: GuestReservation;
}) {
  const [reservation, setReservation] = useState(initial);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const cancelled = reservation.status === "cancelled";
  const path = `/api/reservations/token/${token}`;

  async function cancel() {
    setCancelling(true);
    setError("");
    try {
      setReservation(await request<GuestReservation>(`${path}/cancel`, "POST"));
      title.current?.focus();
    } catch (failure) {
      const status = failure instanceof RequestError ? failure.status : null;
      // It may be cancelled all the same: by staff, or without an answer.
      const current = await request<GuestReservation>(path).catch(() => null);
      if (current) setReservation(current);
      if (current?.status === "cancelled") {
        title.current?.focus();
      } else {
        setError(
          status === 409
            ? `This reservation can’t be cancelled online any more. Call us on ${restaurant.phone.label}.`
            : `Not cancelled. Try again, or call us on ${restaurant.phone.label}.`,
        );
      }
    } finally {
      setCancelling(false);
    }
  }

  return (
    <>
      <SiteHeader>
        <BookLink />
      </SiteHeader>

      <main className={cn(gutter, "pt-8 pb-36 md:pt-14 md:pb-32")}>
        <h1
          ref={title}
          tabIndex={-1}
          className="display max-w-[18ch] text-[clamp(2.25rem,4.6vw,5rem)] focus-visible:outline-none"
        >
          {cancelled ? "Your reservation is cancelled" : "Your reservation"}
        </h1>
        <BookingFacts booking={reservation} className="mt-10 md:mt-16" />

        <div className="mt-12 max-w-[34rem] text-lg text-pretty md:mt-16">
          {cancelled ? (
            <p>Your seats are free again. We hope to see you another day.</p>
          ) : (
            <>
              <p>
                We’re at{" "}
                <a
                  href={restaurant.mapUrl}
                  className="inline-flex min-h-11 items-center font-semibold underline underline-offset-[0.3em] hover:text-primary"
                >
                  {restaurant.street}, {restaurant.city}
                  <span className="sr-only"> (map)</span>
                </a>
                .
              </p>
              <p className="mt-2">
                {reservation.cancellable
                  ? "To change your reservation, cancel it and book again. A cancellation can’t be undone."
                  : `This reservation can’t be cancelled online any more. For any question, call us on ${restaurant.phone.label}.`}
              </p>
            </>
          )}
          {error && (
            <p role="alert" className="mt-6 font-semibold text-destructive">
              {error}
            </p>
          )}
          {reservation.cancellable && (
            <Button
              variant="secondary"
              size="lg"
              className="mt-8 w-full sm:w-60"
              disabled={cancelling}
              onClick={cancel}
            >
              {cancelling ? "Cancelling…" : "Cancel booking"}
            </Button>
          )}
        </div>
      </main>

      <BottomBar>
        <BookLink className="h-13 flex-1 text-lg" />
      </BottomBar>
    </>
  );
}
