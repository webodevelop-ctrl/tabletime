import type { Metadata } from "next";
import Link from "next/link";
import { restaurant } from "@/lib/restaurant";

export const metadata: Metadata = { title: "Page not found | Chez Lina" };

export default function NotFound() {
  return (
    <div className="on-blue flex min-h-svh flex-col bg-primary px-5 pb-12 text-primary-foreground sm:px-8 md:pb-16 lg:px-12">
      <header className="flex h-14 items-center md:h-18">
        <Link
          href="/"
          className="inline-flex h-11 items-center text-xl font-extrabold tracking-tight font-stretch-expanded"
        >
          {restaurant.name}
        </Link>
      </header>
      <main className="mt-auto pt-16">
        <h1 className="display text-[clamp(2.5rem,7.4vw,8rem)]">
          Page not found
        </h1>
        <p className="mt-6 max-w-[34rem] text-lg text-pretty md:text-xl">
          This page isn’t here. To book a table, call us:
        </p>
        <a
          href={restaurant.phone.href}
          className="mt-2 inline-flex min-h-11 items-center text-2xl font-bold underline decoration-2 underline-offset-[0.25em] hover:decoration-4 md:text-4xl"
        >
          {restaurant.phone.label}
        </a>
        <div className="mt-10 md:mt-14">
          <Link
            href="/"
            className="inline-flex h-13 items-center justify-center bg-background px-6 text-lg font-bold text-primary transition-colors duration-200 hover:bg-foreground hover:text-background"
          >
            Back to the home page
          </Link>
        </div>
      </main>
    </div>
  );
}
