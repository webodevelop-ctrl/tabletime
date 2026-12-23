"use client";

import { ChevronLeft, ChevronRight, Download, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SlotCard } from "@/components/SlotCard";
import { gutter } from "@/components/staff-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDays, isDay } from "@/lib/dates";
import {
  actionsFor,
  daySlots,
  formatDay,
  guests,
  isOpenDay,
  openDayFrom,
  openWeek,
  type Booking,
  type DaySlot,
} from "@/lib/day";
import type { Status } from "@/lib/reservations";
import { failure, request, RequestError } from "@/lib/staff-api";
import { cn } from "@/lib/utils";
import { PhoneBooking } from "./phone-booking";
import { useDay } from "./use-day";

const DONE: Record<Status, string> = {
  booked: "is back to booked",
  arrived: "marked as arrived",
  no_show: "marked as a no-show",
  cancelled: "cancelled",
};

const parisTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const dayHref = (day: string) => `/dashboard?date=${day}`;

export function DayView({ date, today }: { date: string; today: string }) {
  const { day, failed, refresh, replaceBooking } = useDay(date);
  const [pending, setPending] = useState<ReadonlySet<number>>(new Set());
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [announcement, setAnnouncement] = useState("");
  const [adding, setAdding] = useState(false);

  const open = isOpenDay(date);
  const slots = day && daySlots(date, day.slots, day.bookings);

  async function changeStatus(id: number, status: Status) {
    const booking = day?.bookings.find((item) => item.id === id);
    setPending((ids) => new Set(ids).add(id));
    setErrors((all) => ({ ...all, [id]: "" }));
    try {
      replaceBooking(
        await request<Booking>(`/api/reservations/${id}`, "PATCH", { status }),
      );
      setAnnouncement(`${booking?.name} ${DONE[status]}`);
    } catch (error) {
      const conflict = error instanceof RequestError && error.status === 409;
      setErrors((all) => ({
        ...all,
        [id]: conflict
          ? "Someone else just changed this booking. It is now up to date."
          : failure(error),
      }));
      refresh();
    } finally {
      setPending((ids) => {
        const others = new Set(ids);
        others.delete(id);
        return others;
      });
    }
  }

  const group = (title: string, part: DaySlot[]) => (
    <section aria-label={title}>
      <h2 className="display text-2xl md:text-3xl">{title}</h2>
      <div className="mt-8 grid gap-y-10 md:mt-10 md:gap-y-14">
        {part.map((slot) => (
          <SlotCard
            key={slot.id}
            time={slot.time}
            taken={slot.taken}
            capacity={slot.seats}
            bookings={slot.bookings.map((booking) => ({
              ...booking,
              actions: actionsFor(booking),
              pending: pending.has(booking.id),
              error: errors[booking.id],
            }))}
            onAction={changeStatus}
          />
        ))}
      </div>
    </section>
  );

  return (
    <div
      className={cn(
        gutter,
        "grid items-start gap-x-16 gap-y-12 pt-6 md:pt-10 lg:grid-cols-[22rem_minmax(0,1fr)] xl:gap-x-24",
      )}
    >
      <div className="grid min-w-0 gap-6 lg:sticky lg:top-28">
        <div>
          <h1 className="display text-3xl md:text-4xl">{formatDay(date)}</h1>
          <p className="mt-3 text-lg">
            {date === today && "Today. "}
            {day && open && summary(day.bookings)}
          </p>
        </div>
        <WeekStrip date={date} today={today} />
        <DatePicker date={date} today={today} />
        <Button
          size="lg"
          className="hidden justify-self-start md:inline-flex"
          onClick={() => setAdding(true)}
        >
          <Plus aria-hidden />
          Add a phone booking
        </Button>
        {open && (
          <a
            href={`/api/reservations/export?date=${date}`}
            download
            className={buttonVariants({
              variant: "secondary",
              className: "justify-self-start",
            })}
          >
            <Download aria-hidden />
            Export CSV
          </a>
        )}
      </div>

      <div className="min-w-0">
        <p role="status" className="sr-only">
          {announcement}
        </p>
        {failed && (
          <p
            role="alert"
            className="sticky top-14 z-10 mb-6 bg-background py-3 font-semibold text-destructive md:top-18"
          >
            {day
              ? `Updates have stopped. This is the list as it was at ${parisTime.format(day.updatedAt)}. Trying again…`
              : "The bookings can’t be loaded. Trying again…"}
          </p>
        )}
        {!open ? (
          <div className="grid justify-items-start gap-2 text-lg">
            <p>Chez Lina is closed on Sunday and Monday.</p>
            <Link
              href={dayHref(openDayFrom(date))}
              className="inline-flex min-h-11 items-center font-semibold underline underline-offset-[0.3em] hover:text-primary"
            >
              Go to {formatDay(openDayFrom(date))}
            </Link>
          </div>
        ) : slots ? (
          <div className="grid gap-y-16 md:gap-y-24">
            {group(
              "Lunch",
              slots.filter(({ time }) => time < "17:00"),
            )}
            {group(
              "Dinner",
              slots.filter(({ time }) => time >= "17:00"),
            )}
          </div>
        ) : (
          !failed && <Loading />
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <Button size="lg" className="w-full" onClick={() => setAdding(true)}>
          <Plus aria-hidden />
          Add a phone booking
        </Button>
      </div>

      {adding && (
        <PhoneBooking
          initialDate={openDayFrom(date < today ? today : date)}
          today={today}
          onClose={() => setAdding(false)}
          shownDate={date}
          onSaved={refresh}
        />
      )}
    </div>
  );
}

function summary(bookings: readonly Booking[]): string {
  const kept = bookings.filter(({ status }) => status !== "cancelled");
  if (kept.length === 0) return "No bookings yet.";
  const total = kept.reduce((sum, { partySize }) => sum + partySize, 0);
  return `${kept.length} ${kept.length === 1 ? "booking" : "bookings"}, ${guests(total)}.`;
}

/** The week's five open days, with the weeks before and after. */
function WeekStrip({ date, today }: { date: string; today: string }) {
  const arrow =
    "inline-flex h-16 items-center justify-center hover:bg-foreground hover:text-background transition-colors duration-200";

  return (
    <nav
      aria-label="Days"
      className="grid max-w-[26rem] grid-cols-[2.75rem_repeat(5,1fr)_2.75rem]"
    >
      <Link
        href={dayHref(addDays(openDayFrom(date), -7))}
        aria-label="Week before"
        className={arrow}
      >
        <ChevronLeft aria-hidden className="size-5" />
      </Link>
      {openWeek(date).map((day) => (
        <Link
          key={day}
          href={dayHref(day)}
          aria-current={day === date ? "date" : undefined}
          aria-label={`${formatDay(day)}${day === today ? ", today" : ""}`}
          className="flex h-16 flex-col items-center justify-center transition-colors duration-200 hover:bg-foreground hover:text-background aria-[current=date]:bg-primary aria-[current=date]:text-primary-foreground"
        >
          <span>{formatDay(day, { weekday: "short" })}</span>
          <span
            className={cn(
              "text-xl font-bold",
              day === today && "underline decoration-2 underline-offset-4",
            )}
          >
            {formatDay(day, { day: "numeric" })}
          </span>
        </Link>
      ))}
      <Link
        href={dayHref(addDays(openDayFrom(date), 7))}
        aria-label="Week after"
        className={arrow}
      >
        <ChevronRight aria-hidden className="size-5" />
      </Link>
    </nav>
  );
}

function DatePicker({ date, today }: { date: string; today: string }) {
  const router = useRouter();
  const [shown, setShown] = useState({ date, value: date });
  // The day can also change from the week strip: follow it.
  if (shown.date !== date) setShown({ date, value: date });

  return (
    <div className="flex items-center gap-4">
      <Input
        type="date"
        aria-label="Go to a date"
        className="w-44"
        value={shown.value}
        onChange={({ target: { value } }) => {
          setShown({ date, value });
          // While a year is being typed, the field holds years such as 0002.
          if (isDay(value) && value >= "2000") router.push(dayHref(value));
        }}
      />
      {date !== today && (
        <Link
          href="/dashboard"
          className="inline-flex h-11 items-center font-semibold underline underline-offset-[0.3em] hover:text-primary"
        >
          Back to today
        </Link>
      )}
    </div>
  );
}

function Loading() {
  return (
    <div role="status">
      <span className="sr-only">Loading the bookings…</span>
      <div aria-hidden className="grid gap-y-12">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="grid grid-cols-[4.5rem_1fr] gap-x-5">
            <div className="h-8 bg-muted" />
            <div className="h-8 bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
