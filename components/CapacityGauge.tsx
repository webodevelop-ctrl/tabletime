import { cn } from "@/lib/utils";

/** Seats taken out of a slot's capacity, for staff pages. */
export function CapacityGauge({
  taken,
  capacity,
  className,
}: {
  taken: number;
  /** Can be 0 (closed slot) or below `taken` (seats lowered after bookings). */
  capacity: number;
  className?: string;
}) {
  const over = taken > capacity;
  // Only the bar is capped: the text always shows the real numbers.
  const filled = taken <= 0 ? 0 : Math.min(taken / capacity, 1) * 100;

  return (
    <div className={cn("grid gap-2", className)}>
      <p>
        {capacity === 0 && taken === 0 ? (
          <span className="text-muted-foreground">No seats: closed</span>
        ) : (
          <>
            <span className="text-muted-foreground">
              {taken} of {capacity} seats taken
            </span>
            {over && (
              <strong className="text-destructive">
                {" "}
                {taken - capacity} over
              </strong>
            )}
            {taken === capacity && <strong> Full</strong>}
          </>
        )}
      </p>
      {/* Decorative: the text above already says it to screen readers. */}
      <div aria-hidden="true" className="h-1.5 bg-border">
        <div
          data-slot="capacity-gauge-fill"
          className={cn("h-full", over ? "bg-destructive" : "bg-foreground")}
          style={{ width: `${filled}%` }}
        />
      </div>
    </div>
  );
}
