---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["app/globals.css","app/layout.tsx"]
---

# Home page

- **Scope:** route `/`: opening, introduction, menu, hours, address, phone.
- **Mode:** Persuade.
- **Audience and job:** a local on a phone who wants a table today or this week. Check the menu and the hours, then book or call.
- **Proof:** the menu with prices, the bookable times, the address, eight stock photos. No reviews, awards, history or chef.
- **Constraints:** WCAG 2.1 AA, full use from 360 px, English only, menu fixed in the code. No retro, frames, gradients or glass.

## Direction contract

- **THESIS:** The page opens on a table that is ready: one full-screen photo, "Book your table online" in large white letters, and a card that reads "Reserved, Chez Lina". Everything after it is quieter, on pure white.
- **OWN-WORLD:** Pure white, near-black ink, one blue (#1230f5). Mona Sans, extra-bold and expanded for display, normal width for text. Square-cornered photos that run off the page edge, no borders beyond form fields, no cards, no shadows. The page closes on a solid blue field.
- **STORY:** This is a French bistro in Paris; this is what you eat and what it costs; this is when it opens and where. Book, or call.
- **FIRST VIEWPORT:** One photo, edge to edge, under a clear row with navigation, "Chez Lina" and a blue "Book a table"; the title at the top left; at the bottom right, a white bar with guests, day and time that opens `/book`. On a phone, the title takes three lines, two lines under it say what and where, and whether the restaurant is open today, and "Book a table" and a call button stay fixed at the bottom.
- **FORM:** seed: none (pinned) "a full-screen opening photo, "Book your table online" very large, a bold contemporary typeface, generous white space, one strong blue accent. "Book a table" always within reach (sticky on a phone), subtle reveals on scroll; no retro, no frames, no gradients, no glass." Signature interaction: the header is clear over the opening photo and turns white when the title reaches it; photos uncover as they enter.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions

- The dishes and prices are invented and must be confirmed by the owner.
