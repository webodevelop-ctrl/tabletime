"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { MAX_SEATS, type Slot } from "@/lib/slots";
import { failure, request, RequestError } from "@/lib/staff-api";
import { cn } from "@/lib/utils";

const DAYS = [
  { weekday: 2, name: "Tuesday" },
  { weekday: 3, name: "Wednesday" },
  { weekday: 4, name: "Thursday" },
  { weekday: 5, name: "Friday" },
  { weekday: 6, name: "Saturday" },
];

const isValid = (value: string) =>
  /^\d{1,3}$/.test(value) && Number(value) <= MAX_SEATS;

export function SeatsForm() {
  const router = useRouter();
  const [slots, setSlots] = useState<Slot[] | null>(null);
  /** What was typed, by slot id. */
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const fail = useCallback(
    (cause: unknown, start: string) => {
      if (cause instanceof RequestError && cause.status === 401) {
        router.replace("/login");
      }
      setError(failure(cause, start));
    },
    [router],
  );

  const load = useCallback(async () => {
    try {
      setSlots(await request<Slot[]>("/api/slots"));
      setError("");
    } catch (cause) {
      fail(cause, "The seats can’t be loaded.");
    }
  }, [fail]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the state is only set once the server has answered
    void load();
  }, [load]);

  if (!slots) {
    return error ? (
      <div className="grid justify-items-start gap-3">
        <p role="alert" className="font-semibold text-destructive">
          {error}
        </p>
        <Button variant="secondary" onClick={load}>
          Try again
        </Button>
      </div>
    ) : (
      <p role="status" className="text-muted-foreground">
        Loading the seats…
      </p>
    );
  }

  const valueOf = (slot: Slot) => drafts[slot.id] ?? String(slot.seats);
  const isChanged = (slot: Slot) =>
    !isValid(valueOf(slot)) || Number(valueOf(slot)) !== slot.seats;
  const changed = slots.filter(isChanged);
  const invalid = changed.some((slot) => !isValid(valueOf(slot)));
  const times = [...new Set(slots.map(({ time }) => time))].sort();

  async function save(event: React.SubmitEvent) {
    event.preventDefault();
    if (changed.length === 0 || invalid || saving) return;
    setSaving(true);
    setError("");
    try {
      setSlots(
        await request<Slot[]>("/api/slots", "PUT", {
          slots: changed.map((slot) => ({
            id: slot.id,
            seats: Number(valueOf(slot)),
          })),
        }),
      );
      setDrafts({});
      setSaved(true);
    } catch (cause) {
      fail(cause, "Not saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate onSubmit={save} className="max-w-[48rem] min-w-0">
      <table className="-mx-1 w-[calc(100%+0.5rem)] table-fixed border-separate border-spacing-x-1 border-spacing-y-1.5 md:-mx-2 md:w-[calc(100%+1rem)] md:border-spacing-2">
        <caption className="sr-only">
          Seats for each weekday and time slot
        </caption>
        <thead>
          <tr>
            <td className="w-12 md:w-20" />
            {DAYS.map(({ weekday, name }) => (
              <th key={weekday} scope="col" className="h-11 font-bold">
                <span aria-hidden className="lg:hidden">
                  {name.slice(0, 3)}
                </span>
                <span className="sr-only lg:not-sr-only">{name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {times.map((time) => (
            <tr key={time}>
              <th
                scope="row"
                className={cn(
                  "text-left font-bold md:text-xl",
                  time === "19:30" && "pt-8",
                )}
              >
                {time}
              </th>
              {DAYS.map(({ weekday, name }) => {
                const slot = slots.find(
                  (item) => item.weekday === weekday && item.time === time,
                );
                if (!slot) return <td key={weekday} />;
                const value = valueOf(slot);
                return (
                  <td
                    key={weekday}
                    className={cn("p-0", time === "19:30" && "pt-8")}
                  >
                    <input
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={3}
                      aria-label={`${name} ${time}`}
                      aria-invalid={isValid(value) ? undefined : true}
                      aria-describedby={
                        isValid(value) ? undefined : "seats-invalid"
                      }
                      disabled={saving}
                      value={value}
                      onFocus={({ target }) => target.select()}
                      onChange={({ target }) => {
                        setSaved(false);
                        setDrafts((all) => ({
                          ...all,
                          [slot.id]: target.value.trim(),
                        }));
                      }}
                      className={cn(
                        "h-12 w-full min-w-0 border border-muted-foreground text-center text-lg",
                        value === "0" && "bg-muted text-muted-foreground",
                        isChanged(slot) &&
                          "border-2 border-primary font-bold text-primary",
                        !isValid(value) &&
                          "border-destructive text-destructive",
                      )}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="sticky bottom-0 mt-4 grid gap-2 bg-background pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-8">
        {invalid && (
          <p id="seats-invalid" className="font-semibold text-destructive">
            Enter whole numbers from 0 to {MAX_SEATS}.
          </p>
        )}
        {error && (
          <p role="alert" className="font-semibold text-destructive">
            {error}
          </p>
        )}
        <div className="flex items-center gap-4">
          <Button
            type="submit"
            size="lg"
            className="flex-1 md:flex-none"
            disabled={changed.length === 0 || invalid || saving}
          >
            {saving
              ? "Saving…"
              : changed.length === 0
                ? "Save changes"
                : `Save ${changed.length} ${changed.length === 1 ? "change" : "changes"}`}
          </Button>
          {changed.length > 0 && !saving && (
            <Button
              variant="ghost"
              size="lg"
              className="px-2"
              onClick={() => {
                setDrafts({});
                setError("");
              }}
            >
              Undo
            </Button>
          )}
          <p role="status" className="font-semibold empty:hidden">
            {saved && changed.length === 0 ? "Saved." : ""}
          </p>
        </div>
      </div>
    </form>
  );
}
