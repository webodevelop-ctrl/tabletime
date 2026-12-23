"use client";

import { Ban, Check, MailWarning, UserX } from "lucide-react";
import { useRef, useState } from "react";
import { CapacityGauge } from "@/components/CapacityGauge";
import { Button } from "@/components/ui/button";
import { guests, type Booking } from "@/lib/day";
// Types only: the module itself needs Node.js and can't run in the browser.
import type { Status } from "@/lib/reservations";
import { cn } from "@/lib/utils";

export type SlotCardBooking = Booking & {
  /** The changes to offer. The caller applies the status rules. */
  actions: readonly Status[];
  /** A change is being saved. */
  pending?: boolean;
  /** Why the last change failed. */
  error?: string;
};

const STATUSES = {
  booked: { label: "Booked", icon: null },
  arrived: { label: "Arrived", icon: Check },
  no_show: { label: "No-show", icon: UserX },
  cancelled: { label: "Cancelled", icon: Ban },
} as const;

const ACTION_LABELS: Record<Status, string> = {
  arrived: "Arrived",
  no_show: "No-show",
  cancelled: "Cancel",
  booked: "Undo",
};

/** One time slot of the staff day view, with its bookings. */
export function SlotCard({
  time,
  taken,
  capacity,
  bookings,
  onAction,
  className,
}: {
  time: string;
  taken: number;
  capacity: number;
  bookings: readonly SlotCardBooking[];
  /** Cancelling is already confirmed when this is called. */
  onAction: (id: number, action: Status) => void;
  className?: string;
}) {
  return (
    <section
      aria-label={time}
      className={cn(
        "grid gap-x-12 gap-y-6 md:grid-cols-[11rem_minmax(0,1fr)]",
        className,
      )}
    >
      <div className="grid grid-cols-[4.5rem_1fr] items-center gap-x-5 self-start md:grid-cols-1 md:gap-y-3">
        <h3 className="text-2xl font-bold md:text-4xl">{time}</h3>
        <CapacityGauge taken={taken} capacity={capacity} />
      </div>
      {bookings.length > 0 && (
        <ul role="list" className="grid gap-y-8">
          {bookings.map((booking) => (
            <BookingRow
              key={booking.id}
              booking={booking}
              onAction={(action) => onAction(booking.id, action)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function BookingRow({
  booking,
  onAction,
}: {
  booking: SlotCardBooking;
  onAction: (action: Status) => void;
}) {
  const row = useRef<HTMLLIElement>(null);
  const [confirming, setConfirming] = useState(false);
  const { label, icon: Icon } = STATUSES[booking.status];
  const cancelled = booking.status === "cancelled";
  // Arrived and No-show never move: a double tap can't hit the other one.
  const buttons = (
    ["arrived", "no_show", "cancelled", "booked"] as const
  ).filter(
    (action) =>
      booking.actions.includes(action) ||
      (action === booking.status && action !== "booked" && !cancelled),
  );
  const asking = confirming && booking.actions.includes("cancelled");

  function act(action: Status) {
    // The button is about to disappear: keep the keyboard on this booking.
    row.current?.focus();
    setConfirming(false);
    onAction(action);
  }

  return (
    <li
      ref={row}
      tabIndex={-1}
      className={cn(cancelled && "text-muted-foreground")}
    >
      <div className="flex items-baseline justify-between gap-6 text-xl font-bold">
        <p className={cn("min-w-0 wrap-anywhere", cancelled && "line-through")}>
          {booking.name}
        </p>
        <p className="shrink-0">{guests(booking.partySize)}</p>
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-4">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          {Icon && <Icon aria-hidden className="size-4.5" />}
          {label}
        </span>
        <span className="text-muted-foreground">
          {booking.source === "phone" ? "By phone" : "Online"},{" "}
          {booking.reference}
        </span>
      </p>
      <p className="flex flex-wrap gap-x-6">
        <a
          href={`tel:${booking.phone.replace(/[^\d+]/g, "")}`}
          className="inline-flex min-h-11 items-center underline underline-offset-[0.25em] hover:text-primary"
        >
          {booking.phone}
        </a>
        {booking.email && (
          <a
            href={`mailto:${booking.email}`}
            className="inline-flex min-h-11 min-w-0 items-center wrap-anywhere underline underline-offset-[0.25em] hover:text-primary"
          >
            {booking.email}
          </a>
        )}
      </p>
      {booking.emailFailed && (
        <p className="flex items-center gap-1.5 font-semibold text-destructive">
          <MailWarning aria-hidden className="size-4.5 shrink-0" />
          An email to this guest failed. Call them.
        </p>
      )}

      {asking ? (
        <div role="group" aria-label={`Cancel ${booking.name}’s booking?`}>
          <p className="mt-2 font-semibold">
            Cancel {booking.name}’s booking, {guests(booking.partySize)}? This
            can’t be undone.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="destructive" onClick={() => act("cancelled")}>
              Cancel booking
            </Button>
            <Button
              variant="secondary"
              autoFocus
              onClick={() => {
                row.current?.focus();
                setConfirming(false);
              }}
            >
              Keep booking
            </Button>
          </div>
        </div>
      ) : (
        booking.actions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {buttons.map((action) => (
              <Button
                key={action}
                variant={
                  action === "arrived" || action === "no_show"
                    ? "secondary"
                    : "ghost"
                }
                disabled={booking.pending || action === booking.status}
                aria-pressed={action === booking.status ? true : undefined}
                className={cn(
                  action === booking.status &&
                    "disabled:bg-foreground disabled:text-background",
                )}
                aria-label={`${ACTION_LABELS[action]}: ${booking.name}, ${booking.reference}`}
                onClick={() =>
                  action === "cancelled" ? setConfirming(true) : act(action)
                }
              >
                {ACTION_LABELS[action]}
              </Button>
            ))}
          </div>
        )
      )}
      {booking.error && (
        <p role="alert" className="mt-3 font-semibold text-destructive">
          {booking.error}
        </p>
      )}
    </li>
  );
}
