import { useCallback, useEffect, useState } from "react";
import { request } from "@/lib/staff-api";

export type OpenSlot = { time: string; remaining: number };

type Answer = { date: string; slots: OpenSlot[] | null };

/** The day's slots: undefined while they load, null if they can't be loaded. */
export function useAvailability(date: string) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!date) return;
    // Only the answer for the last day chosen counts.
    let current = true;
    request<OpenSlot[]>(`/api/availability?date=${date}`)
      .catch(() => null)
      .then((slots) => {
        if (current) setAnswer({ date, slots });
      });
    return () => {
      current = false;
    };
  }, [date, attempt]);

  const reload = useCallback(() => {
    setAnswer(null);
    setAttempt((count) => count + 1);
  }, []);

  return { slots: answer?.date === date ? answer.slots : undefined, reload };
}
