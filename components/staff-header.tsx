import Link from "next/link";
import { SignOutButton } from "@/app/dashboard/sign-out-button";
import { restaurant } from "@/lib/restaurant";
import { cn } from "@/lib/utils";

export const gutter = "px-5 sm:px-8 lg:px-12";

const navLink =
  "inline-flex h-11 items-center font-semibold decoration-2 underline-offset-[0.3em] hover:text-primary hover:underline aria-[current=page]:underline";

export function StaffHeader({ current }: { current: "day" | "seats" }) {
  return (
    <header
      className={cn(
        gutter,
        "sticky top-0 z-20 grid h-14 grid-cols-[1fr_auto] items-center bg-background md:h-18 md:grid-cols-[1fr_auto_1fr]",
      )}
    >
      <nav aria-label="Staff" className="flex gap-5 lg:gap-8">
        <Link
          href="/dashboard"
          aria-current={current === "day" ? "page" : undefined}
          className={navLink}
        >
          Day
        </Link>
        <Link
          href="/dashboard/slots"
          aria-current={current === "seats" ? "page" : undefined}
          className={navLink}
        >
          Seats
        </Link>
        <Link href="/dashboard#team" className={navLink}>
          Team
        </Link>
      </nav>
      <Link
        href="/"
        className="inline-flex h-11 items-center text-xl font-extrabold tracking-tight text-primary font-stretch-expanded"
      >
        {restaurant.name}
      </Link>
      <div className="hidden justify-self-end md:block">
        <SignOutButton />
      </div>
    </header>
  );
}
