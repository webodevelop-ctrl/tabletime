"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Booking } from "@/lib/day";
import type { Slot } from "@/lib/slots";
import { request, RequestError } from "@/lib/staff-api";

const REFRESH_MS = 4000;

type Day = {
  date: string;
  slots: Slot[];
  bookings: Booking[];
  updatedAt: Date;
};

/** A day's slots and bookings, read again every few seconds. */
export function useDay(date: string) {
  const router = useRouter();
  const [day, setDay] = useState<Day | null>(null);
  const [failed, setFailed] = useState(false);
  const loadRef = useRef<() => void>(() => {});

  useEffect(() => {
    let latest = 0;
    let timer: ReturnType<typeof setTimeout>;

    async function load() {
      // A newer load replaces this one, so an old answer never wins.
      const id = ++latest;
      clearTimeout(timer);
      try {
        const [bookings, slots] = await Promise.all([
          request<Booking[]>(`/api/reservations?date=${date}`),
          request<Slot[]>("/api/slots"),
        ]);
        if (id !== latest) return;
        setDay({ date, slots, bookings, updatedAt: new Date() });
        setFailed(false);
      } catch (error) {
        if (id !== latest) return;
        if (error instanceof RequestError && error.status === 401) {
          router.replace("/login");
          return;
        }
        setFailed(true);
      }
      timer = setTimeout(load, REFRESH_MS);
    }

    // Browsers slow timers down in the background: catch up on return.
    function onVisible() {
      if (document.visibilityState === "visible") void load();
    }

    loadRef.current = () => void load();
    void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      latest = -1;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [date, router]);

  const refresh = useCallback(() => loadRef.current(), []);

  /** Shows a saved change at once, then reads the day again. */
  const replaceBooking = useCallback(
    (saved: Booking) => {
      setDay(
        (current) =>
          current && {
            ...current,
            bookings: current.bookings.map((booking) =>
              booking.id === saved.id ? saved : booking,
            ),
          },
      );
      refresh();
    },
    [refresh],
  );

  return {
    day: day?.date === date ? day : null,
    failed,
    refresh,
    replaceBooking,
  };
}
