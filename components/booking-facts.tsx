import { formatDay, guests, type Booking } from "@/lib/day";
import { cn } from "@/lib/utils";

const fact = "mt-1 text-2xl font-bold wrap-anywhere md:text-4xl";

/** When, who and the reference, in large type. */
export function BookingFacts({
  booking,
  className,
}: {
  booking: Pick<Booking, "date" | "time" | "name" | "partySize" | "reference">;
  className?: string;
}) {
  return (
    <dl className={cn("grid gap-x-12 gap-y-8 md:grid-cols-12", className)}>
      <div className="md:col-span-5">
        <dt className="text-lg font-bold">When</dt>
        <dd className={fact}>
          <span className="block">{formatDay(booking.date)}</span>
          <span className="block">{booking.time}</span>
        </dd>
      </div>
      <div className="md:col-span-4">
        <dt className="text-lg font-bold">Who</dt>
        <dd className={fact}>
          <span className="block">{booking.name}</span>
          <span className="block">{guests(booking.partySize)}</span>
        </dd>
      </div>
      <div className="md:col-span-3">
        <dt className="text-lg font-bold">Reference</dt>
        <dd className={fact}>{booking.reference}</dd>
      </div>
    </dl>
  );
}
