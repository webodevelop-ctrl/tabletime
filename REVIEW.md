# Code review of TableTime

`SPEC.md` describes the intended behavior. Check a finding against it before you report it.

## Important

Report as Important a change that causes one of these:

- **A wrong seat count.** Remaining seats are the slot's seats minus the guests of every booking for that date and slot that isn't cancelled; no-shows count. Typical causes: a booking that affects another slot, or seats checked and saved without one transaction that locks the slot, which allows overbooking.
- **A route that skips the session check.** Staff API routes call `requireUserId` before they read or change anything, and every `/dashboard` page calls `requireStaffPage` first. In `POST /api/reservations`, the `phone` source needs it too. The API table in `SPEC.md` says which routes are public or use a private link.
- **Guest data where it shouldn't be.** Names, emails and phone numbers belong in the database, the staff area and the answer to the guest who books. The private link shows the name, but no email or phone. Look for them in logs, error messages, URLs, other public answers, and real data in tests or demo data. Emails never repeat the guest's name. One exception is intended: without SMTP settings, `lib/mailer.ts` writes emails to the server log.
- **A migration without a down step.** Each file in `migrations/` needs a `-- down` block that undoes its `-- up` block. An empty or partial one counts as missing.

Another bug is Important only if it is as serious: it breaks booking, cancelling or sign-in, loses data, or opens a security hole.

## Nit

Style and naming are Nit at most, never Important.

Report at most three Nits per review. If there are more, keep the three most useful and leave out the rest.

## Don't report

What CI already checks: lint, formatting, type errors and failing tests.
