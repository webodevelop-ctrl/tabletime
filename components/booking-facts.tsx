import { formatDay, guests, type Booking } from "@/lib/day";
import { cn } from "@/lib/utils";

/** When, who and the reference, in large type. `compact`: beside the photo. */
export function BookingFacts({
  booking,
  compact = false,
  className,
}: {
  booking: Pick<Booking, "date" | "time" | "name" | "partySize" | "reference">;
  compact?: boolean;
  className?: string;
}) {
  const label = cn(
    "font-bold",
    compact ? "leading-[1.4] text-muted-foreground" : "text-lg",
  );
  const fact = cn(
    "font-bold wrap-anywhere",
    compact
      ? "mt-0.5 text-[1.4375rem] leading-tight"
      : "mt-1 text-2xl md:text-4xl",
  );
  return (
    <dl
      className={cn(
        "grid",
        compact
          ? "gap-y-5 md:flex md:flex-wrap md:gap-x-14"
          : "gap-x-12 gap-y-8 md:grid-cols-12",
        className,
      )}
    >
      <div className="md:col-span-5">
        <dt className={label}>When</dt>
        <dd className={fact}>
          <span className="block">{formatDay(booking.date)}</span>
          <span className="block">{booking.time}</span>
        </dd>
      </div>
      <div className="md:col-span-4">
        <dt className={label}>Who</dt>
        <dd className={fact}>
          <span className="block">{booking.name}</span>
          <span className="block">{guests(booking.partySize)}</span>
        </dd>
      </div>
      <div className="md:col-span-3">
        <dt className={label}>Reference</dt>
        <dd className={fact}>{booking.reference}</dd>
      </div>
    </dl>
  );
}
