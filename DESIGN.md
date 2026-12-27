---
name: Chez Lina
description: A French bistro that opens on one full-screen photo with a large white title, then electric blue on pure white, with full-color photos that run off the page.
colors:
  electric-blue: "#1230f5"
  white: "oklch(1 0 0)"
  on-blue: "#ffffff"
  ink: "oklch(0.145 0 0)"
  quiet-ink: "oklch(0.45 0 0)"
  pale-gray: "oklch(0.97 0 0)"
  hairline: "oklch(0.922 0 0)"
  error-red: "oklch(0.577 0.245 27.325)"
typography:
  opening:
    fontFamily: "Mona Sans, sans-serif"
    fontSize: "min(14.9vw, 10svh)"
    fontWeight: 800
    lineHeight: 0.93
    letterSpacing: "-0.035em"
    fontVariation: "'wdth' 125"
  display:
    fontFamily: "Mona Sans, sans-serif"
    fontSize: "clamp(3.5rem, 9vw, 9rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 125"
  display-closing:
    fontFamily: "Mona Sans, sans-serif"
    fontSize: "clamp(2.5rem, 7.4vw, 8rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 125"
  headline:
    fontFamily: "Mona Sans, sans-serif"
    fontSize: "clamp(2.25rem, 4.6vw, 5rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 125"
  subhead:
    fontFamily: "Mona Sans, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.111
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 125"
  figure:
    fontFamily: "Mona Sans, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.111
  title:
    fontFamily: "Mona Sans, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.333
  body-large:
    fontFamily: "Mona Sans, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.4
  body:
    fontFamily: "Mona Sans, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.556
  label:
    fontFamily: "Mona Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
rounded:
  none: "0px"
spacing:
  gutter: "1.25rem"
  gutter-sm: "2rem"
  gutter-lg: "3rem"
  column-gap: "3rem"
  dish-gap: "1.75rem"
  dish-gap-md: "2.25rem"
  group: "6rem"
  group-md: "10rem"
  section: "7rem"
  section-md: "12rem"
components:
  book-link:
    backgroundColor: "{colors.electric-blue}"
    textColor: "{colors.on-blue}"
    rounded: "{rounded.none}"
    padding: "0 1.5rem"
    height: "3rem"
  book-link-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-blue}"
  book-link-inverted:
    backgroundColor: "{colors.white}"
    textColor: "{colors.electric-blue}"
    rounded: "{rounded.none}"
    padding: "0 2.5rem"
    height: "4rem"
  book-link-inverted-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
  call-button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.none}"
    size: "3.25rem"
  nav-link:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    height: "2.75rem"
  nav-link-hover:
    textColor: "{colors.electric-blue}"
  closing-field:
    backgroundColor: "{colors.electric-blue}"
    textColor: "{colors.on-blue}"
    rounded: "{rounded.none}"
  staff-button:
    backgroundColor: "{colors.electric-blue}"
    textColor: "{colors.on-blue}"
    rounded: "{rounded.none}"
    padding: "0 1rem"
    height: "2.75rem"
  staff-button-secondary:
    backgroundColor: "{colors.hairline}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 1rem"
    height: "2.75rem"
  staff-input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 0.75rem"
    height: "3rem"
---

# Design System: Chez Lina

## Overview

**Creative North Star: "The Reserved Table"**

The page opens on a table that is ready. One photo fills the first screen, with "Book your table online" in large white letters and, on the table, a card that reads "Reserved, Chez Lina". Everything after it is quieter: near-black text and one electric blue on pure white, wide white space, and photographs that carry all the warmth. The page ends on a solid field of the same blue.

The system is flat, square and unframed. Photos run off the page edge, lists are separated by space, and the only solid shapes are the booking action, the call button and the closing blue field. It rejects retro styling, frames, gradients and glass. Type sits on a photo in two places only: the opening, and the name at the top of the confirmation on a phone. Everywhere else, type and photos never overlap.

This system describes the public site, built first on the home page. The staff pages (`/login`, `/dashboard`, `/dashboard/slots`) use the same style, more restrained: the same white, blue, typeface and square shapes, with smaller headings, no scroll reveals, and no photo past the sign-in page.

**Key Characteristics:**

- One typeface, Mona Sans, in two widths: expanded for display, normal for everything else.
- One accent, electric blue, for the name, the booking action and the closing field.
- Square corners, no borders beyond form fields, no cards and no shadows on public pages.
- Full-color photos that touch at least one edge of the page.
- Booking always within reach: in the sticky header from 768px, in a fixed bottom bar below.

## Colors

Pure white and near-black, with one saturated blue; the photos supply every warm tone.

### Primary

- **Electric Blue** (#1230f5): the restaurant's name on white, the main action, such as "Book a table", link hover, focus outlines on white, text selection, and the closing field. White on it reaches 7.6:1.

### Neutral

- **White** (oklch(1 0 0)): the page, the booking bar, the sticky header and the phone's bottom bar, all opaque; text and focus outlines on the opening photo.
- **On Blue** (#ffffff): all text, links and focus outlines on Electric Blue.
- **Ink** (oklch(0.145 0 0)): headings and text, the call button, and the hover ground of both booking buttons.
- **Quiet Ink** (oklch(0.45 0 0)): dish descriptions, the "Prices in euros" note and the labels of the booking bar and the confirmation, on white only (7.4:1).
- **Pale Gray** (oklch(0.97 0 0)): unavailable times, disabled buttons and closed slots on staff pages. Not used on the home page.
- **Hairline** (oklch(0.922 0 0)): the ground of secondary buttons and the track of seat bars on staff pages. On the home page, only the lines between the fields of the booking bar.
- **Error Red** (oklch(0.577 0.245 27.325)): errors, invalid fields, a slot over its seats, and the button that confirms a cancellation. Not used on the home page.

### Named Rules

**The One Blue Rule.** Electric Blue is the only accent on a public page. At rest on white it marks the restaurant's name or the page's main action, never a heading, a price or a decoration.

**The White on Blue Rule.** On the blue field, all text is full white, with no tint or reduced opacity. Ink on blue is only 2.6:1, so it is never used for text there.

## Typography

**Display Font:** Mona Sans, extra-bold (800) and expanded (125% width), with a sans-serif fallback
**Body Font:** Mona Sans at normal width, with a sans-serif fallback

**Character:** One variable family does both jobs. Expanded and tightly tracked, it is broad and architectural; at normal width it is plain and easy to read.

### Hierarchy

- **Opening title** (800, expanded, line-height 0.93, -0.035em): "Book your table online" only, in white on the photo. It takes three lines on a phone (`min(14.9vw, 10svh)`) and two from 768px (`min(9.17vw, 18svh)`): it grows with the screen, and shrinks in a low window.
- **Display** (800, expanded, clamp(3.5rem, 9vw, 9rem), line-height 1, -0.03em): a one-word section title, "Menu".
- **Display, closing** (800, expanded, clamp(2.5rem, 7.4vw, 8rem), line-height 1, -0.03em): the blue field's title, at most 14ch wide.
- **Headline** (800, expanded, clamp(2.25rem, 4.6vw, 5rem), line-height 1, -0.03em): a full-sentence heading.
- **Subhead** (800, expanded, 1.875rem, then 2.25rem from 768px, -0.03em): menu groups.
- **Figure** (700, 1.5rem, then 2.25rem from 768px): booking times, address and phone number on the blue field.
- **Title** (700, 1.25rem, then 1.5rem from 768px): dish names and their prices.
- **Body, large** (400, 1.125rem, then 1.25rem from 768px): introductory text, at most 34rem wide.
- **Body** (400, 1.125rem): supporting text, at most 32rem wide. Dish descriptions are 1rem on a phone.
- **Label** (600, 1rem): navigation and the two lines under the opening title on a phone. The labels of the booking bar are 0.875rem. Booking buttons and the small headings on the blue field use weight 700.

### Named Rules

**The Two Widths Rule.** Expanded width belongs to the name and to headings in the display style. Dish names, times, buttons and text stay at normal width.

**The Plain Digits Rule.** Prices and times use Mona Sans's default digits. Don't apply `tabular-nums`: the tabular digits have slashed zeros. Prices align through the right-hand column instead.

## Layout

Content sits between gutters of 1.25rem, 2rem from 640px and 3rem from 1024px. There is no maximum page width: the opening title and photos grow with the screen, and only running text is capped.

From 768px, content uses a 12-column grid with a 3rem column gap. Splits vary: 6/6 for the introduction, 5/7 for starters and mains, 7/4 with an empty column for desserts, and 3/3/6 on the blue field. Below 768px these become one column. Photo pairs keep a five-column split at every size, 3+2 for the first pair and 2+3 for the second, with a 1.25rem gap that becomes 3rem.

Vertical space separates sections, with no rules between them. Major sections are 7rem apart on a phone and 12rem from 768px, menu groups 6rem and 10rem, and dishes 1.75rem and 2.25rem. The introduction starts slightly closer to the opening photo (6rem and 11rem).

The header is sticky, 3.5rem high and 4.5rem from 768px. The first screen is one photo as tall as the viewport, header included, with the title at the top left; in a low window, it keeps a minimum height and runs past the fold. From 768px, a white booking bar sits at the bottom right: guests, day and time in native fields, then "Book a table", which opens `/book` with these choices made. On a phone, two lines under the title say what and where, and whether the restaurant is open today. Below 768px, a fixed bar at the bottom holds "Book a table" and the call button and respects the safe area. The end of the blue field adds 7rem of bottom padding there so the bar never covers its content. Scroll margins on the links, fields and anchors of `main` and `footer` keep them clear of both bars; scroll padding on `html` isn't used, because it moves the page when a header link takes the focus.

The breakpoints are 640px, 768px and 1024px. The site works from 360px.

### Named Rules

**The Off the Edge Rule.** Every photo touches at least one side of the page. In a text split, it runs through the gutter on its outer side; the text keeps the gutter.

**The Always Bookable Rule.** "Book a table" stays visible at every scroll position: in the sticky header from 768px, in the bottom bar below it.

## Elevation & Depth

Public pages are flat: no shadows, blur or translucent layers. The sticky header and the bottom bar are opaque white with no border or shadow; over the opening photo, the header has no ground and its text is white. Depth comes from the photographs and from the change of ground to solid blue.

Motion is tied to scrolling, in CSS only. Photos uncover from the top edge while the image settles from 1.1 to 1 scale, and dishes rise 1.75rem into place. When the opening title reaches the header, the header turns white in one step, never through a fade that would put gray text on gray. Reveals run only when the visitor has not asked for reduced motion; the header's change always runs. Browsers without scroll-driven animations show everything in its final state.

### Named Rules

**The Never Hidden Rule.** Reveals move content but never fade it in: text stays opaque throughout. The opening screen has no entrance animation.

## Shapes

Every shape on a public page is a plain rectangle with square corners (0px): photos, buttons, bars and the blue field. There are no borders or dividers, except the hairlines between the fields of the booking bar. The other lines are text underlines and focus outlines.

Photos are cropped to fill set proportions: 4:3, 4:5, 1:1, 3:2 or 2:3, chosen for the subject, with a position set so the subject stays in view.

Staff pages follow the same rule. Their form fields have a 2px Ink outline, and the seats grid a thinner 1px one, because a field needs a visible edge.

## Components

### Buttons

Solid, square and direct, with the same words everywhere: "Book a table".

- **Book a table:** Electric Blue with white bold text, 3rem high with 1.5rem side padding. In the phone's bottom bar it is 3.25rem high, fills the width and uses 1.125rem text. In the booking bar it is 5.25rem high, like the fields, with 2.5rem side padding and 1.25rem text.
- **Book a table, on blue:** white with Electric Blue text, 4rem high with 2.5rem side padding and 1.25rem text. Shown from 768px; below that, the bottom bar does the job.
- **Hover:** the ground turns Ink and the text is white, over 200ms, in both versions.
- **Focus:** a 3px solid outline, offset 3px, in Electric Blue on white and in white on the blue field and the opening photo.
- **Call button:** an Ink square, 3.25rem, with a white 1.25rem phone icon and an accessible name that includes the number. Beside the booking button: in the bottom bar on a phone, and at 3rem in the header from 768px to 1023px, where the number doesn't fit.

### Navigation

A white header, clear over the opening photo, with plain semibold text links on the left, the name, and the phone number (the call button below 1024px) and booking button on the right (from 768px). From 768px, the name is centered.

- **Links:** Ink, at least 2.75rem high. On hover they turn Electric Blue with an underline offset by 0.3em. Over the opening photo they are white, on hover too.
- **Name:** Electric Blue, or white over the opening photo, 1.25rem, extra-bold and expanded. It is always visible and leads back to the top.
- **On a phone:** "Hours and address" shortens to "Hours", and booking moves to the bottom bar. There is no menu button.

### Dish List

A menu line with no leader dots, rules or currency sign.

- **Structure:** the name on the left and the price on the right, on one baseline, both in Title; the description below in Quiet Ink. At most 36rem wide, so each price stays close to its dish.
- **Price:** a bare number. The euro sign is there for screen readers, and "Prices in euros" is written once under the menu title.
- **Motion:** each dish rises into place on scroll.

### Photo

An unframed rectangle, filled by the image.

- **Treatment:** full color, with no overlay, tint, caption or text on top. The opening photo is the exception: 10% darker, under its white title.
- **Confirmation:** the opening photo again, cropped on the card: a band at the top on a phone, with the name in white on it, and the right five columns from 768px. The booking's details stay on white.
- **Motion:** uncovers and settles as it enters. The opening photo is still.
- **Alt text:** describes what is visible and never says it is Chez Lina.

### Closing Field

A full-width Electric Blue section that ends the page with the practical facts.

- **Structure:** a large display title, then lunch times, dinner times and the address. Small bold headings sit above large bold facts.
- **Phone and address links:** underlined at rest (2px), with a thicker underline on hover (4px), and at least 2.75rem high. The address opens a map.
- **Footer:** "Staff sign-in" as a plain Label link, on the same blue.
- **Missing page:** the 404 page is this field at full height: the name in white, a display title, the phone number, and a white button back to the home page.

### Staff Components

The site's style for a working tool, used on `/login`, `/dashboard` and `/dashboard/slots`. Blue marks only the name, the main action, the current selection and an unsaved change. Headings use fixed sizes, 1.5rem to 2.25rem (up to 3rem on the sign-in page).

- **Button:** square, 2.75rem high, bold. The main action is Electric Blue, 3.25rem high with 1.125rem text. Secondary is Hairline with Ink text; the quietest is plain Ink text. All solid buttons turn Ink on hover. Disabled is Pale Gray with Quiet Ink text, never faded.
- **Input:** 3rem high with a 2px Ink outline, bold label above, 1rem text. An error turns the outline red and says how to fix it below the field.
- **Header:** the site's header, with Day, Seats and Team on the left. The current page is underlined. "Sign out" is on the right, and at the end of the Team section on a phone.
- **Week strip:** the week's five open days between two arrows, each 4rem high. The day shown is Electric Blue; today is underlined.
- **Slot:** the time in Figure, with "6 of 10 seats taken" and an Ink bar. "Full" is written out, and a slot over its seats turns red. No card and no line: space separates slots.
- **Booking:** built like a dish: name on the left, guests on the right. Then status with an icon, source and reference, phone and email links, and the actions. Arrived and No-show never change places, so a double tap can't hit the wrong one; the current status is the Ink one. Cancelled bookings come last, struck through, in Quiet Ink. Cancelling is confirmed in place, with the guest's name.
- **Phone booking:** a panel, full screen on a phone and 30rem wide on the right from 768px, over a dimmed page. Once saved, it shows the booking and its reference until staff press Done. The dimming is the one translucent layer on the site. On a phone, its button stays in a fixed bottom bar.
- **Time choice:** a square 4rem high, with the seats left. Chosen is Electric Blue with white text; unavailable is Pale Gray with Quiet Ink text.
- **Layout:** from 1024px, a sticky 22rem column holds the title and main controls, and the content fills the rest.

## Do's and Don'ts

### Do:

- **Do** keep Electric Blue (#1230f5) for the name, the main action, interaction states and the closing field.
- **Do** set the name and display headings in Mona Sans at weight 800 and 125% width.
- **Do** run every photo off at least one side of the page, with square corners.
- **Do** separate sections with white space: 7rem on a phone, 12rem from 768px.
- **Do** keep links and buttons on public pages at least 2.75rem (44px) high.
- **Do** keep "Book a table" visible at every scroll position.
- **Do** keep content visible without animation support, and stop reveals when reduced motion is requested.

### Don't:

- **Don't** add retro styling, frames, gradients or glass effects.
- **Don't** place text on a photo or darken a photo to carry text, outside the opening and the name on the phone's confirmation.
- **Don't** put borders, cards, shadows or rounded corners on public pages.
- **Don't** add a second accent color; warmth comes from the photos.
- **Don't** use `tabular-nums` for prices or times: its zeros are slashed.
- **Don't** present the stock photos as Chez Lina's own rooms, staff or dishes, in captions or alt text.
- **Don't** bring back shadcn's rounded, compact defaults: a component added from the registry is adapted to the square style first.
