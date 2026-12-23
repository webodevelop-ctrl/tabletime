"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { addDays, isDay } from "@/lib/dates";
import {
  daySlots,
  formatDay,
  guests,
  isOpenDay,
  type Booking,
} from "@/lib/day";
import { checkFields, failure, request, RequestError } from "@/lib/staff-api";
import { cn } from "@/lib/utils";
import { useDay } from "./use-day";

const DAYS_AHEAD = 60;

const MESSAGES = {
  date: `Choose a date from today to ${DAYS_AHEAD} days ahead.`,
  partySize: "Enter the number of guests.",
  time: "Choose a time.",
  name: "Enter the guest’s name.",
  phone: "Enter a phone number, with 6 to 15 digits.",
  email: "Enter a full email address, or leave it empty.",
};

type Props = {
  initialDate: string;
  today: string;
  onSaved: (booking: Booking) => void;
};

/** The form in a panel: full screen on a phone, on the right otherwise. */
export function PhoneBooking({
  shownDate,
  onClose,
  onSaved,
  ...props
}: Props & {
  /** The day behind the panel. */
  shownDate: string;
  onClose: () => void;
}) {
  const [saved, setSaved] = useState<Booking | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  // Closing the dialog itself gives the focus back to the button behind it.
  const close = () => dialog.current?.close();

  return (
    <dialog
      ref={dialog}
      aria-labelledby="phone-booking-title"
      onClose={onClose}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-none overscroll-contain bg-background text-foreground backdrop:bg-foreground/60 md:max-w-[30rem]"
    >
      <div className="px-5 pb-10 sm:px-8">
        <div className="sticky top-0 z-10 -mx-1 flex items-center justify-between gap-4 bg-background px-1 py-4">
          <h2 id="phone-booking-title" className="display text-2xl">
            {saved ? "Booked" : "Phone booking"}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close"
            className="-mr-3"
            onClick={close}
          >
            <X aria-hidden />
          </Button>
        </div>
        {saved ? (
          <div className="grid gap-8 pt-2">
            <div id="booked-details" className="grid gap-1 text-lg">
              <p className="text-xl font-bold wrap-anywhere">{saved.name}</p>
              <p>
                {guests(saved.partySize)}, {formatDay(saved.date)} at{" "}
                {saved.time}
              </p>
              <p className="mt-4">Reference</p>
              <p className="text-4xl font-bold">{saved.reference}</p>
            </div>
            <div className="grid gap-3">
              <Button
                size="lg"
                autoFocus
                aria-describedby="booked-details"
                onClick={close}
              >
                Done
              </Button>
              {saved.date !== shownDate && (
                <Link
                  href={`/dashboard?date=${saved.date}`}
                  onClick={close}
                  className="inline-flex min-h-11 items-center justify-center font-semibold underline underline-offset-[0.3em] hover:text-primary"
                >
                  See {formatDay(saved.date)}
                </Link>
              )}
            </div>
          </div>
        ) : (
          <PhoneBookingForm
            {...props}
            onSaved={(booking) => {
              setSaved(booking);
              onSaved(booking);
            }}
          />
        )}
      </div>
    </dialog>
  );
}

export function PhoneBookingForm({ initialDate, today, onSaved }: Props) {
  const [date, setDate] = useState(initialDate);
  const [party, setParty] = useState("");
  const [time, setTime] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const timeGroup = useRef<HTMLFieldSetElement>(null);

  const last = addDays(today, DAYS_AHEAD);
  const bookable = isDay(date) && date >= today && date <= last;
  const { day, failed, refresh } = useDay(bookable ? date : today);
  const slots = bookable && day ? daySlots(date, day.slots, day.bookings) : [];

  const size = /^\d{1,3}$/.test(party) ? Number(party) : 0;
  const chosen = slots.find((slot) => slot.time === time);
  const left = chosen ? Math.max(chosen.seats - chosen.taken, 0) : 0;
  // Seats can go while the form is being filled in.
  const tooMany = chosen !== undefined && left < Math.max(size, 1);
  const timeError = tooMany
    ? `${left === 0 ? "No seats" : left === 1 ? "Only 1 seat" : `Only ${left} seats`} left at ${time}. Choose another time.`
    : errors.time;

  async function save(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const found = checkFields(event.currentTarget, MESSAGES);
    if (!chosen) found.time = MESSAGES.time;
    setErrors(found);
    if ((!chosen || tooMany) && !found.date && !found.partySize) {
      timeGroup.current?.scrollIntoView({ block: "center" });
      timeGroup.current
        ?.querySelector<HTMLInputElement>("input:enabled")
        ?.focus({ preventScroll: true });
    }
    if (Object.keys(found).length > 0 || tooMany) return;

    setSaving(true);
    try {
      const email = String(form.get("email")).trim();
      onSaved(
        await request<Booking>("/api/reservations", "POST", {
          source: "phone",
          date,
          time,
          partySize: size,
          name: String(form.get("name")).trim(),
          phone: String(form.get("phone")).trim(),
          email: email || null,
        }),
      );
    } catch (error) {
      setErrors({
        form:
          error instanceof RequestError && error.status === 0
            ? "No answer from the server, so the table may already be booked. Check the day’s list before you try again."
            : failure(error, "Not booked."),
      });
      setSaving(false);
      refresh();
    }
  }

  return (
    <form noValidate onSubmit={save} className="grid gap-7 pt-2">
      <div className="grid grid-cols-[1fr_7rem] items-start gap-4">
        <TextField
          label="Date"
          name="date"
          type="date"
          min={today}
          max={last}
          required
          value={date}
          error={errors.date}
          onChange={({ target }) => setDate(target.value)}
        />
        <TextField
          label="Guests"
          name="partySize"
          inputMode="numeric"
          pattern="0*[1-9]\d{0,2}"
          maxLength={3}
          autoComplete="off"
          required
          autoFocus
          value={party}
          error={errors.partySize}
          onChange={({ target }) => setParty(target.value)}
        />
      </div>

      <fieldset
        ref={timeGroup}
        aria-describedby={timeError ? "time-error" : undefined}
      >
        <legend className="font-bold">Time</legend>
        {slots.length > 0 ? (
          <div className="mt-2 grid grid-cols-4 gap-2">
            {slots.map((slot) => {
              const seats = Math.max(slot.seats - slot.taken, 0);
              const enough = seats >= Math.max(size, 1);
              return (
                <label
                  key={slot.id}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center border-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-primary has-focus-visible:outline-solid",
                    enough
                      ? "cursor-pointer border-foreground has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground"
                      : "border-transparent bg-muted text-muted-foreground",
                    timeError && slot.time === time && "border-destructive",
                  )}
                >
                  <input
                    type="radio"
                    name="time"
                    value={slot.time}
                    checked={slot.time === time}
                    disabled={!enough}
                    onChange={() => setTime(slot.time)}
                    className="sr-only"
                  />
                  <span className="text-lg leading-tight font-bold">
                    {slot.time}
                  </span>
                  <span>
                    {slot.seats === 0
                      ? "Closed"
                      : seats === 0
                        ? "Full"
                        : `${seats} left`}
                  </span>
                </label>
              );
            })}
          </div>
        ) : (
          <p className="mt-2 text-muted-foreground">
            {!bookable
              ? MESSAGES.date
              : !isOpenDay(date)
                ? "Closed on Sunday and Monday. Choose another date."
                : failed
                  ? "The times can’t be loaded. Trying again…"
                  : "Loading the times…"}
          </p>
        )}
        {failed && slots.length > 0 && (
          <p role="alert" className="mt-2 font-semibold text-destructive">
            Updates have stopped, so these seats may be out of date. Trying
            again…
          </p>
        )}
        {timeError && (
          <p
            id="time-error"
            role="alert"
            className="mt-2 font-semibold text-destructive"
          >
            {timeError}
          </p>
        )}
      </fieldset>

      <TextField
        label="Name"
        name="name"
        autoComplete="off"
        maxLength={100}
        pattern=".*\S.*"
        required
        error={errors.name}
      />
      <TextField
        label="Phone"
        name="phone"
        type="tel"
        autoComplete="off"
        maxLength={31}
        pattern="\s*\+?(?:[ \(\)\.\-]*\d){6,15}[ \(\)\.\-]*"
        required
        error={errors.phone}
      />
      <TextField
        label="Email (optional)"
        name="email"
        type="email"
        autoComplete="off"
        maxLength={254}
        error={errors.email}
      />

      <div className="grid gap-3">
        {errors.form && (
          <p role="alert" className="font-semibold text-destructive">
            {errors.form}
          </p>
        )}
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? "Booking…" : "Book this table"}
        </Button>
      </div>
    </form>
  );
}
