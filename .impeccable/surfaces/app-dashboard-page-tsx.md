---
version: 1
slug: "app-dashboard-page-tsx"
primary_target: "app/dashboard/page.tsx"
related_targets: ["app/login/page.tsx","app/dashboard/slots/page.tsx"]
---

# Staff area

- **Scope:** `/login`, `/dashboard` (day view, phone bookings, team, own password), `/dashboard/slots`.
- **Mode:** Operate.
- **Audience and job:** a staff member during service, standing, phone in one hand. See who is coming, mark them, take a booking by phone.
- **Proof:** live data from the API. Nothing invented.
- **Constraints:** the API and the database don't change. Works from 360 px. No claim that an email was sent: the API sends none yet.

## Direction contract

- **THESIS:** The day reads like the menu: name on the left, guests on the right, grouped by time. It refuses the category default of stat tiles, sidebar and framed cards.
- **OWN-WORLD:** The site's white, Ink, one blue and Mona Sans, with square shapes and no cards. Blue marks only the name, the main action and the current selection. Seat bars are Ink. No photos past the sign-in page, no scroll reveals.
- **STORY:** This is the day; these slots are filling; this guest has arrived. Mark, cancel, or add a booking.
- **FIRST VIEWPORT:** The date as an expanded heading, a strip of the week's five open days, then the first slots. On a phone, "Add a phone booking" stays fixed at the bottom; on a large screen, the date, strip and action stay in a sticky left column.
- **FORM:** seed: none (pinned) "same style as the site, more restrained", "clear, clean, pleasant on a phone", with the structure given by SPEC.md section 6. Signature interaction: the week strip.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions

- The API doesn't return the failed-email flag, so the day view can't show that warning yet.
- The API doesn't enforce the seat rule yet; the phone booking form checks seats itself.
