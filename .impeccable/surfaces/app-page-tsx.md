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

- **THESIS:** The restaurant's name is the architecture: electric blue, as wide as the screen, set on white against one amber kitchen photo. It refuses the category default of white type over a darkened hero photo.
- **OWN-WORLD:** Pure white, near-black ink, one blue (#1230f5). Mona Sans, extra-bold and expanded for display, normal width for text. Square-cornered photos that run off the page edge, no borders, no cards, no shadows. The page closes on a solid blue field.
- **STORY:** This is a French bistro in Paris; this is what you eat and what it costs; this is when it opens and where. Book, or call.
- **FIRST VIEWPORT:** A row with navigation and a blue "Book a table"; "Chez Lina" across the full width (two lines on a phone); one line saying what and where; the kitchen pass photo filling the rest, edge to edge. On a phone, "Book a table" and a call button stay fixed at the bottom.
- **FORM:** seed: none (pinned) "a large opening photo, "Chez Lina" very large, a bold contemporary typeface, generous white space, one strong blue accent. "Book a table" always within reach (sticky on a phone), subtle reveals on scroll; no retro, no frames, no gradients, no glass." Signature interaction: the big name scrolls away and settles as the small name in the sticky bar; photos uncover as they enter.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions

- The dishes and prices are invented and must be confirmed by the owner.
- `/book` does not exist yet: "Book a table" leads to a 404 until it is built.
