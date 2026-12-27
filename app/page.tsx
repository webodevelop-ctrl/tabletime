import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BookLink } from "@/components/book-link";
import { CallButton } from "@/components/call-button";
import { Button } from "@/components/ui/button";
import { timeNow, today } from "@/lib/dates";
import { bookableDays, formatDay, guests, PARTY_SIZES } from "@/lib/day";
import { highlights, menu, type Dish } from "@/lib/menu";
import { openingLine } from "@/lib/opening";
import { restaurant } from "@/lib/restaurant";
import { cn } from "@/lib/utils";

// "Open today" depends on the moment of the visit.
export const dynamic = "force-dynamic";

const title = "Chez Lina, French bistro in Paris";
const description = `French bistro at ${restaurant.street}, Paris. Lunch and dinner, Tuesday to Saturday. Read the menu and book a table online.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    url: "/",
    siteName: restaurant.name,
    locale: "en_GB",
    type: "website",
    images: {
      url: "/share.jpg",
      width: 1200,
      height: 630,
      alt: "Book your table online, in large white letters over a restaurant table at night, with a card that reads Reserved, Chez Lina",
    },
  },
  twitter: { card: "summary_large_image" },
};

/** For search engines. No opening hours: the closing times aren't known. */
const structuredData = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: restaurant.name,
  servesCuisine: "French",
  telephone: restaurant.phone.href.replace("tel:", ""),
  address: {
    "@type": "PostalAddress",
    streetAddress: restaurant.street,
    postalCode: "75000",
    addressLocality: "Paris",
    addressCountry: "FR",
  },
};

const gutter = "px-5 sm:px-8 lg:px-12";
const navLink =
  "inline-flex h-11 items-center font-semibold underline-offset-[0.3em] hover:text-primary hover:underline";

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <header
        className={cn(
          gutter,
          "opening-header sticky top-0 z-20 grid h-14 grid-cols-[1fr_auto] items-center bg-background md:h-18 md:grid-cols-[1fr_auto_1fr]",
        )}
      >
        <nav aria-label="Main" className="flex gap-6 lg:gap-8">
          <a href="#menu" className={navLink}>
            Menu
          </a>
          <a href="#hours" className={navLink}>
            Hours<span className="hidden md:inline">&nbsp;and address</span>
          </a>
        </nav>
        <a
          href="#top"
          className="inline-flex h-11 items-center text-xl font-extrabold tracking-tight text-primary font-stretch-expanded"
        >
          {restaurant.name}
        </a>
        <div className="hidden items-center gap-2 justify-self-end md:flex lg:gap-8">
          <a
            href={restaurant.phone.href}
            className={cn(navLink, "hidden lg:inline-flex")}
          >
            {restaurant.phone.label}
          </a>
          <CallButton className="size-12 lg:hidden" />
          <BookLink />
        </div>
      </header>

      <main>
        {/* As tall as the window, and never too short for the photo. */}
        <section className="relative isolate -mt-14 min-h-[max(100svh,59.64vw+28.76rem)] overflow-clip bg-foreground text-background sm:min-h-[max(100svh,15.775vw+29.55rem)] md:-mt-18">
          <Image
            src="/photos/reserved.jpg"
            alt="A restaurant table set for two at night, with city lights behind it and a card that reads “Reserved, Chez Lina”"
            fill
            preload
            sizes="(max-aspect-ratio: 3/2) 156vh, 100vw"
            className="-z-10 origin-[31%_100%] scale-104 object-cover object-[31%_66%] brightness-90 md:scale-100"
          />
          <div
            className={cn(
              gutter,
              "flex min-h-svh flex-col pt-[max(5.125rem,34.3svh-41.6vw-3px)] pb-24 md:pt-27 md:pb-9",
            )}
          >
            <h1 className="opening-title display text-[min(14.9vw,10svh)] leading-[0.93] tracking-[-0.035em] whitespace-nowrap md:text-[min(9.17vw,18svh)]">
              Book <br className="md:hidden" />
              your <br className="hidden md:inline" />
              table <br className="md:hidden" />
              online
            </h1>
            <p className="mt-4 leading-[1.4] font-semibold md:hidden">
              <span className="block">French bistro in Paris</span>
              <span className="block">{openingLine(today(), timeNow())}</span>
            </p>
            <BookingBar />
          </div>
        </section>

        <section className="grid items-end gap-x-12 gap-y-14 pt-24 md:grid-cols-12 md:pt-44">
          <div className={cn(gutter, "md:col-span-6 md:pr-0")}>
            <h2 className="display text-[clamp(2.25rem,4.6vw,5rem)]">
              {highlights.join(", ")}.
            </h2>
            <p className="mt-8 max-w-[34rem] text-lg text-balance md:text-xl">
              Choose a day and a time online, and your table is confirmed
              straight away. You can cancel from the email we send you.
            </p>
          </div>
          <Photo
            src="/photos/dining-room-tables.jpg"
            alt="A row of round tables set for service, with candles, a dark red banquette and bentwood chairs"
            sizes="(max-width: 767px) 100vw, 50vw"
            className="ml-5 aspect-[4/3] sm:ml-8 md:col-span-6 md:ml-0"
            imageClassName="object-[70%_50%]"
          />
        </section>

        <section
          id="menu"
          aria-labelledby="menu-title"
          className="pt-28 md:pt-48"
        >
          <div className={gutter}>
            <h2
              id="menu-title"
              className="display text-[clamp(3.5rem,9vw,9rem)]"
            >
              Menu
            </h2>
            <p className="mt-4 text-lg text-balance text-muted-foreground">
              Prices in euros. Ask us about allergens and vegetarian dishes.
            </p>
          </div>

          <div
            className={cn(
              gutter,
              "mt-14 grid gap-x-12 gap-y-8 md:mt-24 md:grid-cols-12",
            )}
          >
            <h3 className="display text-3xl md:col-span-5 md:text-4xl">
              Starters
            </h3>
            <DishList dishes={menu.starters} className="md:col-span-7" />
          </div>

          <div
            className={cn(
              gutter,
              "mt-24 grid gap-x-12 gap-y-12 md:mt-40 md:grid-cols-12",
            )}
          >
            <Photo
              src="/photos/steak-frites.jpg"
              alt="Three plates of steak frites with sauce, ready on the kitchen counter"
              sizes="(max-width: 767px) 100vw, 42vw"
              className="-ml-5 aspect-[4/5] sm:-ml-8 md:col-span-5 lg:-ml-12"
              imageClassName="object-top"
            />
            <div className="self-center md:col-span-7">
              <h3 className="display text-3xl md:text-4xl">Mains</h3>
              <DishList dishes={menu.mains} className="mt-8 md:mt-12" />
            </div>
          </div>

          <div className="mt-16 grid grid-cols-5 gap-5 md:mt-12 md:gap-12">
            <Photo
              src="/photos/beef-stew.jpg"
              alt="Beef bourguignon with carrots in a white bowl on a wooden table"
              sizes="(max-width: 767px) 60vw, 60vw"
              className="col-span-3 aspect-square md:aspect-[3/2]"
            />
            <Photo
              src="/photos/roast-chicken.jpg"
              alt="Roast chicken with thyme, small potatoes, vegetables and gravy"
              sizes="(max-width: 767px) 40vw, 40vw"
              className="col-span-2"
              imageClassName="object-[50%_70%]"
            />
          </div>

          <div
            className={cn(
              gutter,
              "mt-24 grid items-center gap-x-12 gap-y-12 md:mt-40 md:grid-cols-12",
            )}
          >
            <div className="md:col-span-7">
              <h3 className="display text-3xl md:text-4xl">Desserts</h3>
              <DishList dishes={menu.desserts} className="mt-8 md:mt-12" />
            </div>
            <Photo
              src="/photos/creme-caramel.jpg"
              alt="Crème caramel with whipped cream, and a coffee, on a round marble table"
              sizes="(max-width: 767px) 100vw, 36vw"
              className="-mr-5 aspect-[4/3] sm:-mr-8 md:col-span-4 md:col-start-9 md:aspect-square lg:-mr-12"
              imageClassName="object-[20%_50%]"
            />
          </div>
        </section>

        <div className="mt-28 grid grid-cols-5 items-end gap-5 md:mt-48 md:gap-12">
          <Photo
            src="/photos/kitchen-stove.jpg"
            alt="A cook lifting a ladle over a pan on the stove"
            sizes="(max-width: 767px) 40vw, 40vw"
            className="col-span-2 aspect-[2/3] md:aspect-[4/5]"
          />
          <Photo
            src="/photos/dining-room-candle.jpg"
            alt="A candle on a round wooden table in the evening"
            sizes="(max-width: 767px) 60vw, 60vw"
            className="col-span-3 aspect-square md:aspect-[3/2]"
          />
        </div>

        <section
          id="hours"
          aria-labelledby="hours-title"
          className={cn(
            gutter,
            "on-blue mt-28 bg-primary pt-20 text-primary-foreground md:mt-48 md:pt-32",
          )}
        >
          <h2
            id="hours-title"
            className="display max-w-[14ch] text-[clamp(2.5rem,7.4vw,8rem)]"
          >
            Open Tuesday to Saturday
          </h2>
          <p className="mt-6 text-lg md:text-xl">Closed Sunday and Monday</p>

          <div className="mt-16 grid gap-x-12 gap-y-14 md:mt-28 md:grid-cols-12">
            <Times
              title="Tables for lunch"
              times={restaurant.lunch}
              className="md:col-span-3"
            />
            <Times
              title="Tables for dinner"
              times={restaurant.dinner}
              className="md:col-span-3"
            />
            <div className="md:col-span-6">
              <h3 className="text-lg font-bold">Address</h3>
              <address className="mt-3 text-2xl leading-[1.4] font-bold text-balance not-italic md:mt-[0.4375rem] md:text-4xl md:leading-[1.4]">
                <a
                  href={restaurant.mapUrl}
                  className="underline decoration-2 underline-offset-[0.25em] hover:decoration-4"
                >
                  {restaurant.street}
                  <br />
                  {restaurant.city}
                  <span className="sr-only"> (map)</span>
                </a>
              </address>
              <a
                href={restaurant.phone.href}
                className="mt-4 inline-flex min-h-11 items-center text-2xl font-bold underline decoration-2 underline-offset-[0.25em] hover:decoration-4 md:text-4xl"
              >
                {restaurant.phone.label}
              </a>
              <p className="mt-8 max-w-[32rem] text-lg">
                Online booking is for up to 8 guests. For a larger group, please
                call us.
              </p>
              <BookLink
                inverted
                className="mt-8 hidden h-16 px-10 text-xl md:inline-flex"
              />
            </div>
          </div>
        </section>
      </main>

      <footer
        className={cn(
          gutter,
          "on-blue bg-primary pt-16 pb-28 text-primary-foreground md:pt-24 md:pb-10",
        )}
      >
        <Link
          href="/login"
          className="inline-flex h-11 items-center font-semibold underline-offset-[0.3em] hover:underline"
        >
          Staff sign-in
        </Link>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <BookLink className="h-13 flex-1 text-lg" />
        <CallButton className="size-13" />
      </div>
    </>
  );
}

/** The first choices of a booking: `/book` opens with them made. */
function BookingBar() {
  const day = today();
  return (
    <form
      action="/book"
      className="mt-auto hidden h-21 self-end bg-background text-foreground md:flex"
    >
      <BarChoice label="Guests" name="guests" defaultValue="2">
        {PARTY_SIZES.map((size) => (
          <option key={size} value={size}>
            {guests(size)}
          </option>
        ))}
      </BarChoice>
      <BarChoice label="Day" name="date">
        {bookableDays(day).map((date) => (
          <option key={date} value={date}>
            {date === day
              ? "Today"
              : formatDay(date, {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
          </option>
        ))}
      </BarChoice>
      <BarChoice label="Time" name="time" defaultValue="20:00">
        {[...restaurant.lunch, ...restaurant.dinner].map((time) => (
          <option key={time}>{time}</option>
        ))}
      </BarChoice>
      <Button
        type="submit"
        className="h-full px-10 text-xl focus-visible:outline-primary-foreground"
      >
        Book a table
      </Button>
    </form>
  );
}

/** A native select that fills its part of the bar, under its label. */
function BarChoice({
  label,
  ...props
}: React.ComponentProps<"select"> & { label: string }) {
  return (
    <label className="relative border-r">
      <span className="pointer-events-none absolute top-4.75 left-7 text-sm font-semibold text-muted-foreground">
        {label}
      </span>
      <select
        className="field-sizing-content h-full cursor-pointer appearance-none px-7 pt-5 text-[1.1875rem] font-bold hover:text-primary focus-visible:-outline-offset-3"
        {...props}
      />
    </label>
  );
}

function Photo({
  src,
  alt,
  sizes,
  className,
  imageClassName,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  imageClassName?: string;
}) {
  return (
    <div className={cn("uncover relative overflow-hidden", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className={cn("object-cover", imageClassName)}
      />
    </div>
  );
}

function DishList({
  dishes,
  className,
}: {
  dishes: Dish[];
  className?: string;
}) {
  return (
    <ul
      role="list"
      className={cn("grid gap-y-7 md:max-w-[36rem] md:gap-y-9", className)}
    >
      {dishes.map((dish) => (
        <li
          key={dish.name}
          className="rise grid grid-cols-[1fr_auto] items-baseline gap-x-6"
        >
          <span className="text-xl font-bold md:text-2xl">{dish.name}</span>
          <span className="text-xl font-bold md:text-2xl">
            <span className="sr-only">€</span>
            {dish.price}
          </span>
          <span className="col-span-2 mt-1 text-pretty text-muted-foreground md:text-lg">
            {dish.description}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Times({
  title,
  times,
  className,
}: {
  title: string;
  times: readonly string[];
  className?: string;
}) {
  return (
    <div className={className}>
      <h3 className="text-lg font-bold">{title}</h3>
      <ul
        role="list"
        className="mt-3 grid grid-cols-2 gap-x-6 text-2xl font-bold sm:grid-cols-4 md:grid-cols-1 md:text-4xl"
      >
        {times.map((time) => (
          <li key={time}>{time}</li>
        ))}
      </ul>
    </div>
  );
}
