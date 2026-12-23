---
name: verify
description: How to run TableTime and check a change in the real app - start it, sign in, book, cancel, clean up. Use when verifying a change at runtime.
---

# Verify TableTime

1. Check that port 3000 is free (`lsof -nP -iTCP:3000 -sTCP:LISTEN`) and that the `tabletime-db` container is up. Run `npm run dev` in the background. Don't run `migrate` or `seed`.
2. Find a slot: `curl "localhost:3000/api/availability?date=YYYY-MM-DD"` (today to 60 days ahead, Tuesday to Saturday).
3. Book online: `POST /api/reservations` with `date`, `time`, `partySize`, `name`, `email`, `phone`. Start test names with `Verify` to find them again.
4. Staff side, in a browser: `/login` with `demo@example.com` / `demo1234`, then `/dashboard?date=YYYY-MM-DD`. Each slot is a region named by its time.
5. Clean up: `PATCH /api/reservations/:id` with `{"status":"cancelled"}`, signed in. Then stop the app by its task id.

## Gotchas

- The first request to a route compiles it. Before a test of simultaneous requests, send that route an invalid one.
- Bookings can't be deleted: cancelled ones stay in the day view.
- Only `booked` can be cancelled: undo Arrived or No-show first.
- Playwright MCP only writes screenshots inside the project: use `.playwright-mcp/`.
