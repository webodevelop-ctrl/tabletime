---
name: design
description: Chez Lina's visual rules - color tokens, typography, photos, layout on large screens and phones, components, states, and the screenshot check. Use whenever you create or change anything visible in TableTime, such as a page, a component, a style, a photo or a form, including /book, /reservation, /login and /dashboard.
---

# Chez Lina design rules

The home page opens on one full-screen photo, with a large white title. Everything after it is quieter: one electric blue on pure white, and the photos carry all the warmth.

These rules come from `DESIGN.md`, which explains the reasons and gives every exact value. The home page (`app/page.tsx`, `app/globals.css`) is the reference implementation. If a design decision changes, update `DESIGN.md` and this file together.

**Scope:** the rules apply to public pages (`/`, `/book`, `/reservation/[token]`). `/login` and `/dashboard` use the same style, more restrained: see [Staff pages](#staff-pages). The screenshot check applies to both.

## Tokens

Use the Tailwind classes backed by `app/globals.css`. Never write a raw color in a component.

| Color | Class | Use on public pages |
|---|---|---|
| Electric Blue `#1230f5` | `primary` | The restaurant's name, the main action, interaction states, the closing field |
| White | `background`, `primary-foreground` | The page, header, booking bar and bottom bar; all text on blue and on the opening photo |
| Ink | `foreground` | Headings, text, call button, hover ground of booking buttons |
| Quiet Ink | `muted-foreground` | Secondary text such as dish descriptions and small labels, on white only |
| Error Red | `destructive` | Errors only |

- Blue is the only accent. At rest on white it is never used for a heading, a price or decoration.
- On blue, all text is full white: no tint, no reduced opacity, no Ink.
- Corners are square. No borders, dividers, cards, shadows, gradients, blur or translucent layers. The hairlines between the fields of the booking bar are the one exception.
- There is no dark theme on the site.

## Typography

Mona Sans only, in two widths. Expanded (`.display`, or `font-stretch-expanded` for the name) is for the name and display headings. Everything else, including dish names, times and buttons, stays at normal width.

| Role | Classes |
|---|---|
| Title on the opening photo, home page only | `opening-title display text-[min(14.9vw,10svh)] md:text-[min(9.17vw,18svh)]` |
| One-word section title | `display text-[clamp(3.5rem,9vw,9rem)]` |
| Title on the blue field | `display max-w-[14ch] text-[clamp(2.5rem,7.4vw,8rem)]` |
| Full-sentence heading | `display text-[clamp(2.25rem,4.6vw,5rem)]` |
| Group heading | `display text-3xl md:text-4xl` |
| Large fact on blue (time, address, phone) | `text-2xl font-bold md:text-4xl` |
| Dish name and price | `text-xl font-bold md:text-2xl` |
| Introductory text | `max-w-[34rem] text-lg md:text-xl` |
| Supporting text | `max-w-[32rem] text-lg` |
| Navigation | `font-semibold` at 1rem |

- Never use `tabular-nums`: those digits have slashed zeros. Align prices with a right-hand column.
- Prices are bare numbers, with a screen-reader-only euro sign and "Prices in euros" written once.

## Photos

- Every photo touches at least one side of the page. In a text split, it runs through the outer gutter; the text keeps the gutter.
- Full color, square corners, no frame, caption, tint or overlay. Text and photos never overlap, except on the opening photo, 10% darker, and for the name at the top of the confirmation on a phone.
- Crop to 4:3, 4:5, 1:1, 3:2 or 2:3, and set `object-position` so the subject stays in view at both sizes.
- Use `next/image` with a `sizes` value that matches the displayed width. Preload only the opening photo.
- Alt text describes what is visible. Never present a stock photo as Chez Lina's own room, staff or dish.
- Photos live in `public/photos/`. Record the source and license of any new one in `public/photos/sources.md`.

## Layout

| | Phone (below 768px) | Large screen (from 768px) |
|---|---|---|
| Gutters | `px-5`, then `sm:px-8` from 640px | `px-8`, then `lg:px-12` from 1024px |
| Grid | One column; photo pairs stay side by side, 3+2 or 2+3 | 12 columns, `gap-x-12`, varied splits (6/6, 5/7, 7/4) |
| Between major sections | 7rem (`pt-28`) | 12rem (`md:pt-48`) |
| Between groups | 6rem (`mt-24`) | 10rem (`md:mt-40`) |
| Header | Sticky, 3.5rem; no menu button | Sticky, 4.5rem; name centered, booking button on the right |
| Booking | Fixed bottom bar: "Book a table" and call button | In the header, and in the booking bar on the opening photo |

- Separate sections with space, never with a line.
- Don't cap the page width. Cap only running text.
- **Always bookable:** "Book a table" is visible at every scroll position.
- The bottom bar respects the safe area. The end of the page has enough bottom padding (`pb-28` on the home page's footer) that the bar never covers content.
- Keep the page's content in `main` or `footer`: `app/globals.css` gives the links, fields and anchors there the scroll margins that clear the fixed bars. Don't put `scroll-padding` on `html`.
- Everything works from 360px wide, with no horizontal scrolling.
- Links and buttons are at least 44px high (`h-11`).

## Components

Reuse what exists. `BookingBar`, `Photo`, `DishList` and `Times` are local to `app/page.tsx`: move one to `components/` when a second page needs it, rather than copying it.

- **Booking button:** `BookLink`, always worded "Book a table". 3rem high in the header; `h-13 text-lg` and full width in the bottom bar; `inverted h-16 px-10 text-xl` on blue, from 768px only.
- **Call button:** Ink square, white phone icon, accessible name with the number. `size-13` in the bottom bar; `size-12` in the header from 768px to 1023px, where the number doesn't fit.
- **Booking bar:** home page, from 768px only. Guests, day and time in native selects on white, then the booking button, all `h-21`. It opens `/book` with these choices made.
- **Navigation link:** plain semibold Ink text, `h-11`.
- **Name:** blue, `text-xl`, expanded, always visible.
- **Header over the opening photo:** clear, with white text (`opening-header`). It turns white in one step when the title reaches it.
- **Dish list:** name left, price right, on one baseline; description below in Quiet Ink, at most 36rem wide. No dots, lines or currency sign.
- **Closing field:** `on-blue bg-primary text-primary-foreground`, full width: large title, then small bold headings above large bold facts.
- **Phone and address links on blue:** always underlined, at least 44px high.

## States

| State | Rule |
|---|---|
| Hover, booking button | Ink ground, white text, 200ms, in both versions |
| Hover, navigation link | Blue text with an underline offset by 0.3em; the text stays white over the opening photo |
| Hover, phone link on blue | Underline thickens from 2px to 4px |
| Focus | Solid 3px outline, offset 3px: blue on white, white on blue (`.on-blue`) and on the opening photo |
| Motion on scroll | `uncover` on photos, `rise` on dishes. CSS only; the opening screen has no entrance animation |
| Reduced motion or no support | Everything is visible in its final state. Reveals move content but never fade it |

`app/globals.css` applies this focus outline to links, buttons and fields.

### Forms on public pages (provisional)

`DESIGN.md` doesn't cover public forms yet. These rules extend its direction to `/book` and `/reservation/[token]`. Once they are built and approved, record the result in `DESIGN.md` and remove "provisional" here.

- **Fields:** square, at least 3rem high, text at least 1rem, with a visible label above. A 2px Ink outline is the one exception to "no borders": a field needs a visible edge.
- **Choices (party size, day, time):** square, at least 44px high. The selected one has a blue ground with white text, and is also exposed to screen readers.
- **Unavailable time:** still visible and disabled, on `bg-muted` with Quiet Ink text and the word "Full". Don't fade it with opacity.
- **Error:** Error Red text beside the field, saying how to fix it, linked with `aria-describedby`; the field gets `aria-invalid` and a red outline. Never rely on color alone, and keep what the guest typed.
- **Sending:** the button is disabled, keeps its size and says what is happening.
- **Main action:** on `/book`, the page's own action replaces "Book a table" in the header and bottom bar, so the page never links to itself.

## Staff pages

`/login`, `/dashboard` and `/dashboard/slots` use the site's style, more restrained. "Staff Components" in `DESIGN.md` describes each part.

- Same white, Ink, single blue, Mona Sans and square shapes. No cards, lines or shadows. No photo past the sign-in page, and no scroll reveals.
- Blue marks only the name, the main action, the current selection and an unsaved change. Seat bars are Ink.
- Headings use `display` at fixed sizes: `text-3xl md:text-4xl` for a page, `text-2xl md:text-3xl` for a group.
- Reuse `Button`, `Input` and `Field` from `components/ui/`, already adapted to this style, and `TextField`, `StaffHeader`, `SlotCard` and `CapacityGauge` from `components/`. Adapt any new shadcn component in the same way.
- Every action is at least 44px high. On a phone, the page's main action stays at the bottom of the screen.
- Say it when data is stale or a change isn't saved, next to where it happened.

## Last rule: check with screenshots

Every page you change is checked with a screenshot, on a large screen and on a phone, and gaps are fixed. The task isn't finished before that. A change to a shared component, `app/globals.css` or `app/layout.tsx` changes every page that uses it.

1. Use the site on `http://localhost:3000` if it is already running; otherwise start `npm run dev`, and afterwards stop only what you started.
2. With the Playwright browser tools, open each changed page at **1440 × 900** and at **390 × 844**. Save screenshots outside the repository.
3. Capture the top of the page, then scroll through to the end one screen at a time: reveals and fixed bars depend on scroll position, so a full-page image alone isn't enough. Also capture each state you changed, such as hover, focus, error, selected or disabled.
4. Look at every image and compare it with the sections above: colors, type, photo crops and edges, spacing, alignment, text cut off or covered, booking within reach.
5. At **360px** wide, check that `document.documentElement.scrollWidth` doesn't exceed `window.innerWidth`.
6. Fix every gap, then take the affected screenshots again at both sizes. Repeat until none is left.
7. Report which pages and sizes you checked, what you fixed, and anything you couldn't check. If a screenshot can't be taken, say so; never claim the check was done.
