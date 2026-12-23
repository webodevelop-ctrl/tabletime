import Link from "next/link";
import { CallButton } from "@/components/call-button";
import { restaurant } from "@/lib/restaurant";
import { cn } from "@/lib/utils";

export const gutter = "px-5 sm:px-8 lg:px-12";

export function HomeLink({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex h-11 items-center text-xl font-extrabold tracking-tight font-stretch-expanded",
        className,
      )}
    >
      {restaurant.name}
    </Link>
  );
}

/** The header of the pages after the home page. `children`: the main action. */
export function SiteHeader({ children }: { children: React.ReactNode }) {
  return (
    <header
      className={cn(
        gutter,
        "sticky top-0 z-20 flex h-14 items-center justify-between bg-background md:h-18",
      )}
    >
      <HomeLink className="text-primary" />
      <div className="hidden items-center gap-2 md:flex lg:gap-8">
        <a
          href={restaurant.phone.href}
          className="hidden h-11 items-center font-semibold underline-offset-[0.3em] hover:text-primary hover:underline lg:inline-flex"
        >
          {restaurant.phone.label}
        </a>
        <CallButton className="size-12 lg:hidden" />
        {children}
      </div>
    </header>
  );
}

/** On a phone, the main action and the call button stay at the bottom. */
export function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
      {children}
      <CallButton className="size-13" />
    </div>
  );
}
