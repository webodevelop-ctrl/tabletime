# TableTime

The website of Chez Lina, a restaurant, with online booking. The product is described in `SPEC.md`: pages, data, seat rule, emails, API. Read it before you start a task. When a decision changes, update it.

## Stack

Next.js (App Router, TypeScript, Tailwind, shadcn/ui), PostgreSQL with `pg` (one pool, in `lib/db.ts`, read from `DATABASE_URL`), email over SMTP with `nodemailer`, Vitest, Playwright.

## Commands (created with the skeleton)

- `npm run dev`: the site, on port 3000
- `npm run test`: unit tests (Vitest)
- `npm run test:e2e`: end-to-end tests (Playwright)
- `npm run lint`, `npm run build`, `npm start`
- `npm run migrate`: applies the migrations. Only the human runs it; the hosted service also applies them when it starts.
- `npm run seed`: resets the demo data (demo account, time slots, demo bookings). Only the human runs it.

## Conventions

- English everywhere: code, interface, messages, emails.
- Unit tests next to the code, with no real database: PostgreSQL is replaced by a test double.
- End-to-end tests in `e2e/`, Chromium only, demo account `demo@example.com` / `demo1234`.
- SQL migrations in `migrations/`, with an `-- up` block and a `-- down` block.

## Gotchas

- AWS: Deploy and Destroy are GitHub Actions workflows started by hand (`infra/stack.yml`). Destroy is for the human only.
- The folder isn't empty: write the skeleton yourself, without `create-next-app`. Prettier is part of it.
- One time zone, Europe/Paris. A booking has a day (`YYYY-MM-DD`) and a time slot (`20:00`), never an instant: no time conversion. "Today" is computed in that zone. Read PostgreSQL `date` columns as text, never as a `Date` object.
- Secrets live in `.env`, written by hand: never read it, never write it. `.env.example`, with no secrets, is versioned.
