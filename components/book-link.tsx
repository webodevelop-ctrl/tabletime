import Link from "next/link";
import { cn } from "@/lib/utils";

/** The "Book a table" action. `inverted` is for use on the blue ground. */
export function BookLink({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <Link
      href="/book"
      className={cn(
        "inline-flex h-12 items-center justify-center px-6 font-bold whitespace-nowrap transition-colors duration-200",
        inverted
          ? "bg-background text-primary hover:bg-foreground hover:text-background"
          : "bg-primary text-primary-foreground hover:bg-foreground",
        className,
      )}
    >
      Book a table
    </Link>
  );
}
