# Product

<!-- impeccable:product-schema 1 -->

`SPEC.md` is the source of truth for features, rules, data and API. This file holds what design work needs from it, plus the decisions made with the owner on 2026-12-23. If the two disagree on behavior, `SPEC.md` wins.

## Platform

web

## Users

**Primary: locals on a phone.** Parisians and people who work nearby, who often know the place already. They want a table quickly, for today or later this week.

**Secondary: restaurant staff.** Each member signs in to a private area to follow the day's service, record phone bookings, cancel bookings, mark guests Arrived or No-show, set the seats per slot and add teammates. All members have the same rights.

Other guests, such as visitors to Paris, are welcome but don't set the priorities.

## Product Purpose

TableTime is the website of Chez Lina, a French bistro in Paris. Guests read the menu and book a table online; staff manage each day's service from the same system.

It succeeds when a guest on a phone can read the menu, book and receive the confirmation email without help, when a slot is never overbooked, and when staff see new bookings without reloading.

## Positioning

A bistro in Paris, with nothing further claimed. The owner confirmed that there is no distinguishing story, chef, specialty or history. Don't invent one.

## Operating Context

- **Opening:** Tuesday to Saturday. Lunch slots at 12:00, 12:30, 13:00 and 13:30; dinner slots at 19:30, 20:00, 20:30 and 21:00. Closed Sunday and Monday.
- **Guest journey:** home page, then `/book` (party size and date, slot, contact details, on-screen confirmation), then an email with a private cancel link to `/reservation/[token]`.
- **Staff journey:** `/login`, then the day view at `/dashboard`, opened on today and refreshed within 5 seconds. Seats per slot are at `/dashboard/slots`.
- **By phone:** parties of more than 8 are asked to call. Staff enter phone bookings themselves.

## Capabilities and Constraints

- Online bookings are for 1 to 8 guests, from today through today + 60 days. Name, email and phone are required.
- Slots without enough seats for the party stay visible but disabled.
- If a slot fills while the guest is typing, the page says so, refreshes the slots and keeps what they entered.
- Opening the cancel link never cancels; only the button does. To change a booking, guests cancel and book again.
- Booking statuses are Booked, Cancelled, Arrived and No-show. Cancelled is final.
- If the confirmation email fails, the booking stands and staff see a warning on it.
- If live updates stop, the day view says so.
- The menu is fixed content in the code, with prices in euros.
- The site, emails and staff area are in English only. Every date and time is in Paris time.
- No guest accounts, online payment, waiting list, reminders, floor plan, events or gift cards in the first version.
- No analytics or advertising trackers. The booking form explains how guest details are used.
- Existing stack: Next.js (App Router), TypeScript, Tailwind, shadcn/ui.

**Undecided** (see `SPEC.md`, section 11): closing individual dates such as holidays, and hiding today's slots once their time has passed.

## Brand Commitments

- **Name:** Chez Lina is the restaurant and the name guests see. TableTime is the project's name.
- **Logo:** none exists.
- **Voice:** not decided.

## Evidence on Hand

- Restaurant facts, all fictional: 12 rue de l'Exemple, 75000 Paris; 01 99 00 12 34.
- Demo bookings and a demo staff account, created by `npm run seed`.
- Eight licensed stock photos in `public/photos/`, listed in `public/photos/sources.md`. They do not show Chez Lina itself.
- An invented menu with prices, in `lib/menu.ts`.
- No reviews, awards or press exist in the repository.

What design work may add:

- **Menu:** plausible invented dishes, descriptions and prices are allowed.
- **Photos:** licensed stock photos are allowed.
- **Never invent** reviews, testimonials, ratings, awards or press.

## Product Principles

1. **A table, quickly.** A local on a phone comes first: hours, menu, phone number and booking are never far away.
2. **Tell the truth about seats.** Show what is available, what is full and what just changed, and never lose what the guest typed.
3. **Claim only what is true.** Invented dishes are fine; invented reputation is not.
4. **The phone stays a real option.** Large groups and guests who prefer to call can always reach the restaurant.
5. **Staff can trust the day view.** Problems such as stale data or a failed email are shown, never hidden.

## Accessibility & Inclusion

- Public pages meet WCAG 2.1 AA, and booking works by keyboard.
- The site works fully on phones from 360 px wide.
