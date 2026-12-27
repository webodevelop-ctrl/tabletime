"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import {
  bookableDays,
  formatDay,
  guests,
  PARTY_SIZES,
  weekdayOf,
  type Booking,
} from "@/lib/day";
import { restaurant } from "@/lib/restaurant";
import { checkFields, failure, request, RequestError } from "@/lib/staff-api";
import { cn } from "@/lib/utils";
import { useAvailability, type OpenSlot } from "./use-availability";

const DETAILS = {
  name: "Enter your name.",
  email: "Enter a full email address, such as name@example.com.",
  phone: "Enter a phone number, with 6 to 15 digits.",
};

type Errors = Partial<
  Record<"party" | "date" | "time" | keyof typeof DETAILS | "form", string>
>;

/** The open days that can be booked, one list per month. */
function openMonths(today: string): string[][] {
  const months = new Map<string, string[]>();
  for (const day of bookableDays(today)) {
    const month = day.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), day]);
  }
  return [...months.values()];
}

function focusGroup(group: HTMLFieldSetElement | null) {
  group?.focus({ preventScroll: true });
  group?.scrollIntoView({ block: "start" });
}

/** The choices made in the home page's bar: the address of `/book`, unchecked. */
export type Wanted = Record<string, string | string[] | undefined>;

export function BookingForm({
  id,
  today,
  wanted,
  sending,
  onSending,
  onBooked,
  children,
}: {
  id: string;
  today: string;
  wanted: Wanted;
  sending: boolean;
  onSending: (sending: boolean) => void;
  onBooked: (booking: Booking) => void;
  /** The submit button at the end of the form. */
  children?: React.ReactNode;
}) {
  const [party, setParty] = useState(
    PARTY_SIZES.find((size) => String(size) === wanted.guests) ?? 0,
  );
  const [date, setDate] = useState(
    bookableDays(today).find((day) => day === wanted.date) ?? "",
  );
  // Only counts once it matches one of the day's slots.
  const [time, setTime] = useState(String(wanted.time ?? ""));
  const [errors, setErrors] = useState<Errors>({});
  const { slots, reload } = useAvailability(date);

  const partyGroup = useRef<HTMLFieldSetElement>(null);
  const dateGroup = useRef<HTMLFieldSetElement>(null);
  const timeGroup = useRef<HTMLFieldSetElement>(null);
  const formError = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (errors.form) formError.current?.scrollIntoView({ block: "nearest" });
  }, [errors.form]);

  const needed = Math.max(party, 1);
  const chosen = slots?.find((slot) => slot.time === time);
  // The party or the day can change after the time was chosen.
  const tooFew = chosen !== undefined && chosen.remaining < needed;
  const timeError = tooFew
    ? `There aren’t enough seats at ${time} for ${guests(needed)}. Choose another time.`
    : errors.time;

  async function book(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = new FormData(event.currentTarget);
    const found: Errors = checkFields(event.currentTarget, DETAILS);
    if (!party) found.party = "Choose the number of guests.";
    if (!date) found.date = "Choose a day.";
    if (!chosen) found.time = "Choose a time.";
    setErrors(found);

    if (found.party) focusGroup(partyGroup.current);
    else if (found.date) focusGroup(dateGroup.current);
    else if (found.time || tooFew) focusGroup(timeGroup.current);
    if (Object.keys(found).length > 0 || tooFew) return;

    const text = (name: string) => String(form.get(name)).trim();
    onSending(true);
    try {
      onBooked(
        await request<Booking>("/api/reservations", "POST", {
          date,
          time,
          partySize: party,
          name: text("name"),
          email: text("email"),
          phone: text("phone"),
        }),
      );
    } catch (error) {
      const status = error instanceof RequestError ? error.status : undefined;
      if (status === 409) {
        setTime("");
        setErrors({
          time: `The table at ${time} has just been taken. Choose another time: your details are still here.`,
        });
        focusGroup(timeGroup.current);
        reload();
      } else {
        setErrors({
          form:
            status === 0
              ? `No answer from the server, so your table may already be booked. Call us on ${restaurant.phone.label} before you try again.`
              : failure(error, "Not booked."),
        });
      }
    } finally {
      onSending(false);
    }
  }

  return (
    <form
      id={id}
      noValidate
      onSubmit={book}
      onInput={({ target }) => {
        // A corrected field loses its error straight away.
        const { name, validity } = target as HTMLInputElement;
        if (name in DETAILS && validity.valid) {
          setErrors((shown) => ({ ...shown, [name]: undefined }));
        }
      }}
      className="mt-12 grid max-w-[40rem] gap-14 md:mt-16 md:gap-20"
    >
      <Group ref={partyGroup} title="Guests" error={errors.party}>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8 md:grid-cols-4 lg:grid-cols-8">
          {PARTY_SIZES.map((size) => (
            <Choice
              key={size}
              name="party"
              value={String(size)}
              label={guests(size)}
              checked={size === party}
              onChoose={() => {
                setParty(size);
                setErrors({ ...errors, party: undefined });
              }}
            >
              {size}
            </Choice>
          ))}
        </div>
        <p className="mt-3 text-lg">
          More than 8? Call us on{" "}
          <a
            href={restaurant.phone.href}
            className="inline-flex min-h-11 items-center font-semibold whitespace-nowrap underline underline-offset-[0.3em] hover:text-primary"
          >
            {restaurant.phone.label}
          </a>
        </p>
      </Group>

      <Group ref={dateGroup} title="Day" error={errors.date}>
        <DayChoice
          today={today}
          date={date}
          onChoose={(day) => {
            setDate(day);
            setErrors({ ...errors, date: undefined });
          }}
        />
      </Group>

      <Group ref={timeGroup} title="Time" error={timeError}>
        <div className={cn(date && "min-h-[15.5rem]")}>
          {date && <p className="mb-5 text-lg">{formatDay(date)}</p>}
          {!date ? (
            <p className="text-lg text-muted-foreground">
              Choose a day to see its times.
            </p>
          ) : slots === undefined ? (
            <p role="status" className="text-lg text-muted-foreground">
              Loading the times…
            </p>
          ) : slots === null ? (
            <>
              <p role="alert" className="font-semibold text-destructive">
                The times can’t be loaded. Check your connection and try again.
              </p>
              <Button variant="secondary" className="mt-4" onClick={reload}>
                Try again
              </Button>
            </>
          ) : slots.length === 0 ? (
            <p className="text-lg">
              There are no tables that day. Choose another day.
            </p>
          ) : (
            <div className="grid gap-5">
              {[
                {
                  title: "Lunch",
                  times: slots.filter((slot) => slot.time < "17:00"),
                },
                {
                  title: "Dinner",
                  times: slots.filter((slot) => slot.time >= "17:00"),
                },
              ].map(
                (service) =>
                  service.times.length > 0 && (
                    <div key={service.title}>
                      <p className="font-bold">{service.title}</p>
                      <div className="mt-2 grid grid-cols-4 gap-2">
                        {service.times.map((slot) => (
                          <TimeChoice
                            key={slot.time}
                            slot={slot}
                            needed={needed}
                            checked={slot.time === time}
                            onChoose={() => {
                              setTime(slot.time);
                              setErrors({ ...errors, time: undefined });
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  ),
              )}
            </div>
          )}
        </div>
      </Group>

      <fieldset>
        <legend className="display text-3xl md:text-4xl">Your details</legend>
        <div className="mt-6 grid gap-6">
          <TextField
            label="Name"
            name="name"
            autoComplete="name"
            maxLength={100}
            pattern=".*\S.*"
            required
            error={errors.name}
          />
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
            required
            error={errors.email}
          />
          <TextField
            label="Phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            maxLength={31}
            pattern="\s*\+?(?:[ \(\)\.\-]*\d){6,15}[ \(\)\.\-]*"
            required
            error={errors.phone}
          />
        </div>
        <p className="mt-6 max-w-[32rem] text-pretty text-muted-foreground">
          All fields are required. We use your details only to manage this
          booking and to contact you about it.
        </p>

        {party > 0 && date && chosen && !tooFew && (
          <p className="mt-8 text-xl font-bold text-balance md:text-2xl">
            {guests(party)}, {formatDay(date)} at {time}
          </p>
        )}
        {errors.form && (
          <p
            ref={formError}
            role="alert"
            className="mt-8 scroll-mb-28 font-semibold text-pretty text-destructive"
          >
            {errors.form}
          </p>
        )}
        {children}
      </fieldset>
    </form>
  );
}

/** A set of choices under a title. It takes the focus when it has an error. */
function Group({
  ref,
  title,
  error,
  children,
}: {
  ref: React.Ref<HTMLFieldSetElement>;
  title: string;
  error?: string;
  children: React.ReactNode;
}) {
  const errorId = `${title.toLowerCase()}-error`;
  return (
    <fieldset
      ref={ref}
      tabIndex={-1}
      aria-describedby={error ? errorId : undefined}
      className="min-w-0 scroll-mt-20 md:scroll-mt-28"
    >
      <legend className="display text-3xl md:text-4xl">{title}</legend>
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-3 font-semibold text-pretty text-destructive"
        >
          {error}
        </p>
      )}
      <div className="mt-6">{children}</div>
    </fieldset>
  );
}

function Choice({
  name,
  value,
  label,
  checked,
  disabled = false,
  onChoose,
  className,
  children,
}: {
  name: string;
  value: string;
  /** What screen readers say, when the visible text is too short. */
  label?: string;
  checked: boolean;
  disabled?: boolean;
  onChoose: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        "relative flex h-13 flex-col items-center justify-center border-2 text-lg leading-tight font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-primary has-focus-visible:outline-solid",
        disabled
          ? "border-transparent bg-muted text-muted-foreground"
          : "cursor-pointer border-foreground transition-colors duration-200 not-has-checked:hover:border-primary not-has-checked:hover:text-primary has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground",
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={onChoose}
        className="sr-only"
      />
      {children}
    </label>
  );
}

function TimeChoice({
  slot: { time, remaining },
  needed,
  checked,
  onChoose,
}: {
  slot: OpenSlot;
  needed: number;
  checked: boolean;
  onChoose: () => void;
}) {
  const enough = remaining >= needed;
  return (
    <Choice
      name="time"
      value={time}
      checked={checked && enough}
      disabled={!enough}
      onChoose={onChoose}
      className="h-16"
    >
      <span>{time}</span>
      {!enough && (
        <span className="text-base font-normal">
          {remaining === 0 ? "Full" : `${remaining} left`}
        </span>
      )}
    </Choice>
  );
}

/** Tuesday to Saturday, one month at a time: closed days aren't shown. */
function DayChoice({
  today,
  date,
  onChoose,
}: {
  today: string;
  date: string;
  onChoose: (day: string) => void;
}) {
  const months = openMonths(today);
  const [shown, setShown] = useState(
    Math.max(
      months.findIndex((days) => days.includes(date)),
      0,
    ),
  );
  const days = months[shown];

  return (
    <>
      <div className="flex items-center justify-between">
        <p aria-live="polite" className="text-lg font-bold">
          {formatDay(days[0], { month: "long", year: "numeric" })}
        </p>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="icon"
            aria-label="Previous month"
            disabled={shown === 0}
            onClick={() => setShown(shown - 1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Next month"
            disabled={shown === months.length - 1}
            onClick={() => setShown(shown + 1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-5 gap-2">
        {["Tue", "Wed", "Thu", "Fri", "Sat"].map((weekday) => (
          <span key={weekday} aria-hidden className="text-center font-semibold">
            {weekday}
          </span>
        ))}
        {days.map((day) => (
          <Choice
            key={day}
            name="date"
            value={day}
            label={formatDay(day)}
            checked={day === date}
            onChoose={() => onChoose(day)}
            className={
              [
                "",
                "",
                "col-start-1",
                "col-start-2",
                "col-start-3",
                "col-start-4",
                "col-start-5",
              ][weekdayOf(day)]
            }
          >
            {Number(day.slice(8))}
          </Choice>
        ))}
      </div>
      <p className="mt-3 text-muted-foreground">Closed Sunday and Monday.</p>
    </>
  );
}
