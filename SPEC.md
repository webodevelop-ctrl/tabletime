# TableTime: website and online booking for Chez Lina

Status: draft for review, 2026-12-23

Items marked **(assumed)** were not covered in the interview. They are proposed defaults; change any that are wrong.

## 1. Purpose

TableTime is the website of Chez Lina, a fictional French bistro in Paris. Guests read the menu and book a table online. Staff follow and manage each day's service in a private area.

There is one restaurant, and the site, emails and staff area are in English only.

## 2. Scope

**In the first version**

- A home page with menu, hours, address and phone
- Online booking with instant confirmation, an email and a cancel link
- A staff area: day view, cancel, phone bookings, Arrived / No-show, seats per slot, teammates

**Not in the first version**

- Floor plan or table assignment
- Closing individual dates (see section 11)
- Online payment, takeaway, gift cards, events
- Editing the menu or opening hours from the staff area
- Guest accounts, waitlist (framed since, see section 13), reminder emails, changing a booking (guests cancel and book again)
- Removing a teammate or assigning roles

## 3. Restaurant facts

| | |
|---|---|
| Name | Chez Lina |
| Address | 12 rue de l'Exemple, 75000 Paris (fictional) |
| Phone | 01 99 00 12 34 (fictional) |
| Open | Tuesday to Saturday |
| Closed | Sunday and Monday |
| Lunch slots | 12:00, 12:30, 13:00, 13:30 |
| Dinner slots | 19:30, 20:00, 20:30, 21:00 |
| Time zone | Europe/Paris, for every date calculation |

## 4. Public site

### Pages

| Page | Access | Purpose |
|---|---|---|
| `/` | Public | Home page |
| `/book` | Public | Booking flow and on-screen confirmation |
| `/reservation/[token]` | Private link | View and cancel a reservation |
| `/login` | Public | Staff sign-in |
| `/dashboard` | Staff | Day view, phone bookings, teammates, own password |
| `/dashboard/slots` | Staff | Seats per slot |

### Home page

- Shows the restaurant name, a short introduction, the menu, hours, address, phone and a clear "Book a table" action that leads to `/book`.
- The menu is fixed content in the code: sections, dishes, descriptions and prices in euros. It lives in `lib/menu.ts`, with invented dishes for now.
- The hours list the bookable times above.
- The phone number is a tap-to-call link, and the address opens a map.
- From 768 px wide, the first screen has a booking bar: guests, day and time, set to 2 guests, today or the next open day, and 20:00. Its button opens `/book` with these choices made.
- On a phone, the first screen says whether the restaurant is open today, in Paris time, from the weekly opening days. It can't know about holidays until closed dates exist (section 11).
- The introduction names three dishes from the menu. The menu invites guests to ask about allergens and vegetarian dishes.
- The end of the page links to the staff sign-in.
- A page that doesn't exist shows the phone number and a link to the home page.
- It must look good and work fully on a phone, from 360 px wide **(assumed)**.
- Photos and visual direction are decided in the separate design step.

### Booking flow (`/book`)

1. The guest chooses a party size (1 to 8) and a date.
2. The page shows that day's slots. Slots without enough seats for the party are visible but disabled.
3. The guest chooses a slot and enters name, email and phone, all required **(assumed)**.
4. On success, the page shows the booking details and a reference, and an email is sent.

The address can carry the first choices, as in `/book?guests=2&date=2026-12-29&time=20:00`. Those that can be booked are already made when the page opens; the others are ignored.

For more than 8 guests, the page asks the guest to call and shows the phone number.

If the slot fills while the guest is typing, the page says so, refreshes the slots and keeps what they entered.

### Cancelling (`/reservation/[token]`)

- The email contains a private cancel link. It opens a page showing the booking and a "Cancel booking" button.
- Opening the link alone never cancels, because email scanners open links automatically.
- A guest can cancel through the end of the booking day, unless they are already marked Arrived or No-show **(assumed)**.
- Cancelling frees the seats immediately. Opening the link again shows that the booking is cancelled.

## 5. Booking rules

1. **Capacity:** each combination of weekday and slot has a number of seats, 10 by default.
2. **Arrival slot only:** a booking uses seats only in its own slot. A 19:30 booking does not affect 20:00.
3. **Remaining seats** = capacity minus the guests in all bookings for that date and slot that are not cancelled. No-shows still count **(assumed)**. The result is never shown below 0.
4. **Party size:** 1 to 8 online.
5. **Dates:** today through today + 60 days, inclusive. Past days are refused.
6. **The day counts, not the hour:** there is no hourly cutoff. A slot today stays bookable even after its time has passed.
7. **Closed days:** Sunday and Monday have no slots.
8. **No overbooking:** checking seats and saving the booking happen in one database transaction that locks that date and slot. Two simultaneous requests can never exceed capacity.
9. **Online limits:** an email address can have at most 3 upcoming bookings (status Booked, from today on, phone bookings included), and one IP address can make 10 bookings per hour. Refused bookings don't count. Staff phone bookings have no such limits.
10. The server enforces every rule, whatever the page shows.

### Statuses

| From | To | By |
|---|---|---|
| Booked | Cancelled | Guest or staff |
| Booked | Arrived or No-show, from the booking day on | Staff |
| Arrived or No-show | Booked, Arrived or No-show, to fix a mistake **(assumed)** | Staff |

Arrived and No-show are refused before the booking day, in Paris time, whatever the current status. Going back to Booked is allowed on any day.

Cancelled is final. In the data and the API, the statuses are `booked`, `cancelled`, `arrived` and `no_show`.

## 6. Staff area

Every staff page and staff API route requires sign-in. Visitors who are not signed in are sent from `/dashboard` pages to `/login`, and signed-in members from `/login` to `/dashboard`.

### Accounts

- Each member has their own email and password.
- From `/dashboard`, any signed-in member can add a teammate by entering a name, an email and an initial password **(assumed)**. All members have the same rights.
- After 10 failed sign-ins from one IP address, or 20 for one email, within 15 minutes, further attempts are refused until the oldest failures are more than 15 minutes old **(assumed)**.
- Members can change their own password **(assumed)**, by giving the current one. Passwords have 8 to 128 characters **(assumed)**.
- Locally, `npm run seed` creates a demo account. The hosted site gets the same demo account when its database is empty (section 8). Its password is public: before real use, replace it. No script creates another first account or resets a forgotten password yet.

### Day view (`/dashboard`)

- Opens on today, with navigation to other dates.
- Lists bookings by slot with name, party size, phone, email, status and source (online or phone), plus seats taken and capacity for each slot.
- Staff can cancel a booking, after a confirmation prompt, or mark it Arrived or No-show. Before the booking day, those two buttons are not shown.
- When staff cancel, the guest is emailed if an address is on file **(assumed)**.
- New bookings and changes appear without reloading, within 5 seconds **(assumed)**. The page polls the API, which needs no extra infrastructure.
- If updates stop arriving, the page says so rather than silently showing old data.

### Phone bookings (`/dashboard`)

- Staff enter date, slot, party size, name and phone. Email is optional; if given, the confirmation email is sent **(assumed)**.
- They count toward the slot's seats and cannot exceed them.
- Parties above 8 are allowed if the slot has enough seats **(assumed)**. The date rules are the same as online.

### Seats per slot (`/dashboard/slots`)

- A grid of Tuesday to Saturday by the eight slots, each with an editable number of seats, from 0 to 500 **(assumed)**.
- A change applies to every future date on that weekday. Setting 0 closes the slot.
- Lowering a number below what is already booked keeps those bookings and stops new ones.

## 7. Emails

Sent over SMTP with nodemailer (`lib/mailer.ts`); Mailpit captures them locally. Without `SMTP_HOST` and `SMTP_FROM`, emails are written to the server log instead, private link included.

| Email | Sent when | Subject | Contains |
|---|---|---|---|
| Confirmation | A booking is made with an email address | `[Chez Lina] Your table on <day> at <time>` | Date, time, party size, reference, address, phone, cancel link |
| Cancellation | A guest or staff member cancels | `[Chez Lina] Your reservation is canceled` | Date, time, party size, reference |

The private link is `SITE_URL/reservation/<token>`. Emails never repeat the guest's name, since anyone can enter someone else's address. Email is sent after the booking is saved, without holding up the answer. If sending fails, the booking stands, the error is logged and the day view flags the booking so staff can call the guest **(assumed)**.

## 8. Technical design

| Part | Choice |
|---|---|
| App | Next.js (App Router), TypeScript |
| UI | Tailwind, shadcn/ui |
| API | REST, using Next.js route handlers |
| Database | PostgreSQL with `pg` and plain SQL migrations, no ORM |
| Email | nodemailer over SMTP, Mailpit locally |
| Tests | Vitest (rules and API), Playwright (user journeys) |
| Local setup | Docker: app, PostgreSQL, Mailpit |
| CI | GitHub Actions: lint, unit tests and build (which checks types), with no database. End-to-end tests run locally |
| Hosting | AWS, `eu-north-1`: ECS Express Mode (one container) and Aurora PostgreSQL Serverless v2, paused when idle |

Configuration, including the database URL, SMTP settings and public site URL, comes from environment variables. Secrets are never committed.

### Data

There are three tables.

| Table | Main fields |
|---|---|
| `users` | id, name, email (unique), password hash, created time |
| `slots` | id, weekday, slot time, seats; unique on weekday + slot time |
| `reservations` | id, reference (unique), date, slot id, party size, name, email (nullable), phone, status, source, cancel token hash, email failed flag, created and updated times |

- `users` holds staff only; guests have no accounts.
- Dates and slot times are stored as local Paris values (`date` and `time`). A reservation's date must fall on its slot's weekday.
- A migration creates the 40 `slots` rows with 10 seats each.
- A weekday is a number from 1 (Monday) to 7 (Sunday).
- A reference is 6 random letters and digits, without the look-alikes 0, O, 1 and I **(assumed)**.
- There is no sessions table: sign-in uses a signed cookie that expires after 12 hours **(assumed)**. As a result, a password change does not sign out other devices before their cookie expires.

### Demo data

`npm run seed` resets the local database to the demo data. Each run:

- creates the demo staff account if it is missing, and otherwise leaves it as it is;
- puts every slot back to 10 seats;
- deletes every booking, then creates 10 over the next two open days, today included, covering every status and both sources.

On the first of those days, 12:30 is full and 20:00 has 6 seats booked. The seed refuses to run in production, or on a database that isn't on the same computer or Docker network **(assumed)**.

### Hosting

One CloudFormation stack, `infra/stack.yml`, managed by two GitHub Actions workflows started by hand: Deploy and Destroy. Destroy deletes the database and its backups for good.

- The address is HTTPS, provided by AWS. Emails go to the CloudWatch log, kept 7 days.
- When the container starts, it applies the pending migrations, then adds the demo data if there is no account and no booking. It never deletes data. If either step fails, the site doesn't start.
- The database pauses after 5 minutes without a connection; the next request that needs it waits 15 seconds or more. An open day view keeps it awake. So does regular monitoring of `/api/health`, so the load balancer checks `/` instead.
- There is only one container, because the request limits are kept in its memory.
- The GitHub user's permissions are in `infra/github-user-policy.json`. Repository secrets: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `DB_PASSWORD`, `SESSION_SECRET`.

### API

| Method and path | Access | Purpose |
|---|---|---|
| `POST /api/auth`, `DELETE /api/auth` | Public / staff | Sign in / sign out |
| `GET /api/users`, `POST /api/users` | Staff | List / add teammates |
| `PATCH /api/users/me` | Staff | Change own password |
| `GET /api/slots`, `PUT /api/slots` | Staff | Read / save seats per slot; saving changes only the slots sent, all or none |
| `GET /api/availability?date=` | Public | The day's slots, each with its `time` and `remaining` seats. Same dates as a booking; an empty list on closed days |
| `POST /api/reservations` | Public / staff | Create a reservation from a `date` and a `time` (`20:00`); the `phone` source and its rules require sign-in |
| `GET /api/reservations?date=` | Staff | Day view |
| `GET /api/reservations/export?date=` | Staff | The day's bookings as a CSV file, from "Export CSV" on the day view: time, party size, name, email, phone. Cancelled bookings are left out |
| `PATCH /api/reservations/:id` | Staff | Change status |
| `GET /api/reservations/token/:token` | Private link | Show the reservation |
| `POST /api/reservations/token/:token/cancel` | Private link | Cancel it |
| `GET /api/health` | Public | For monitoring: 200 if the app and the database respond, 503 if the database fails or takes more than 3 seconds |

Errors return JSON with a stable code and a readable message: 400 for invalid input, 401 when not signed in, 403 when a change comes from another site, 404 when not found, 409 when a slot is full, a status change is not allowed or a teammate's email is already used, 429 when a booking or sign-in limit is reached, and 503 when the health check can't reach the database. The shape is `{ "error": { "code", "message" } }`.

## 9. Quality, security and privacy

- Passwords are hashed with a slow, salted algorithm. Sessions use secure, HTTP-only cookies.
- Cancel tokens are long and random; only their hash is stored.
- Requests that change data are protected against cross-site forgery.
- Public pages meet WCAG 2.1 AA, and booking works by keyboard **(assumed)**.
- Only data needed for the booking is collected. The booking form explains its use, and there are no analytics or advertising trackers **(assumed)**.
- Guest details are deleted 12 months after the booking date **(assumed)**.

## 10. Done when

- [ ] A guest on a phone-sized screen can read the menu, book, and receive the email in Mailpit.
- [ ] With 2 seats left, a party of 3 is refused and a party of 2 is accepted.
- [ ] Simultaneous requests for the last seats never exceed capacity.
- [ ] A full 19:30 slot leaves 20:00 unaffected.
- [ ] Yesterday, today + 61 days, Sundays, Mondays and a party of 9 are refused online; today and today + 60 are accepted when they are open days.
- [ ] Opening the cancel link changes nothing; pressing the button cancels and frees the seats.
- [ ] A booking stands when the mail server is down, and staff see the warning.
- [ ] A new online booking appears in an open day view within 5 seconds, without a reload.
- [ ] Staff can add a phone booking, cancel, and mark Arrived or No-show.
- [ ] Changing Friday 20:00 to 6 seats affects Fridays at 20:00 only.
- [ ] A member can add a teammate, who can then sign in.
- [ ] Every staff page and API route refuses visitors who are not signed in.
- [ ] On a fresh database, migrations then `npm run seed` give a working demo, and running the seed twice creates no duplicates.
- [ ] Unit tests pass in GitHub Actions, and end-to-end tests pass locally.

## 11. Open points

1. **Holidays:** closing dates was not selected, so guests can book any Tuesday to Saturday, including 25 December. The only workaround, setting seats to 0, closes that weekday every week. Recommendation: add a simple list of closed dates.
2. **Past slots today:** under rule 6, a guest can book today's 12:00 slot at 15:00. Recommendation: hide slots whose time has passed, if this was not intended.
3. **Groups above a slot's capacity:** a group of 12 calls, but a slot has 10 seats. Staff must split the group across slots or raise that weekday's seats.
4. **Menu:** the dishes and prices in `lib/menu.ts` are invented. Confirm or replace them before the site goes public, and say which dishes are vegetarian and which allergens they contain.
5. **AWS:** a domain and a production email provider are still to be chosen.
6. **Request limits:** the counts per IP address and for failed sign-ins are kept in the app's memory, so a restart clears them and several instances don't share them. They use the last address in `X-Forwarded-For`, so on AWS the app must only be reachable through one proxy that adds the visitor's address: reached directly, a visitor can forge it; behind two proxies, all visitors may count as one. The load balancer is that one proxy, and there is one container.
7. **Legal notice and privacy page:** neither exists. They need the owner's details (publisher, host, contact) and approved text. Add their links beside "Staff sign-in" at the end of the home page.

## 12. Build order

1. Project setup, Docker, migrations, seed, CI
2. Booking rules and public API, with tests
3. Design step: visual direction and photos
4. Home page and booking flow, with emails and cancellation
5. Staff sign-in, day view, phone bookings, seats per slot, teammates
6. End-to-end tests, accessibility and security checks
7. AWS deployment

## 13. Waitlist

Status: framed, not built yet

The words Waitlist, Waitlist request and Full are defined in `GLOSSARY.md`.

- **Goal**: get seats freed by cancellations booked again. Today, a guest who finds too few seats in a slot has no way to learn that some became available.

- **In scope**:
  - **Joining**: on `/book`, a slot with too few seats for the party offers "Join the waitlist". This covers a Full slot, and "2 left" for a party of 3. The guest gives an email and a party size. A waitlist request is for one date and one slot; a guest can make separate requests for others.
  - **Not offered**: for a slot closed by staff (0 seats), for a party larger than the slot's total seats, or when `SMTP_HOST` and `SMTP_FROM` are not both set.
  - **Joining email**: `[Chez Lina] You're on the waitlist for <day> at <time>`, with a private link to leave.
  - **Seats email**: `[Chez Lina] Seats available on <day> at <time>`. It goes to every waiting guest of that date and slot whose party now fits, each time the seats go from too few to enough for that party. A guest cancellation, a staff cancellation and an increase of the slot's seats all trigger it. It says that nothing is reserved and that the first to book gets the table. It contains a link to book and the private link to leave.
  - **Booking**: the link opens `/book` with the date, time and party size filled in. The normal booking rules apply. If the seats are gone, the page shows its usual message and the request stays active.
  - **Leaving**: the private link opens a page with a "Leave the waitlist" button. Opening the link alone changes nothing.
  - **End of a request**: when the guest books that slot with the same email, when they leave, or when the slot's time has passed in Paris. No seats email is sent after that time, even though the slot can still be booked that day.
  - **Data**: a request is deleted as soon as the guest books or leaves. Those whose slot time has passed are deleted the next time anyone joins a waitlist.
  - **Limits**: 3 active requests per email address and 10 per hour per IP address, counted separately from bookings.
  - **Staff**: the day view shows the number of waitlist requests per slot, and nothing more.
  - **Edge cases and errors**:
    - Already on that slot's waitlist: refused with "You're already on this waitlist". To change party size, the guest leaves and joins again.
    - Enough seats became available just before joining: the guest is not added; the page says that seats are available and refreshes the slots.
    - Already 3 upcoming bookings: refused with the same message as for a booking.
    - An email fails: the error is logged and the request stays active. Staff see no warning.

- **Out of scope**: priority by order of joining, held seats, automatic booking, staff adding or managing requests, text messages, waiting for "any time that day", demand statistics, and the label of closed slots, which is a separate task.

- **Decisions**:
  - Email everyone whose party fits, first to book gets the table: no timer or held seats, and nobody gets a table they no longer want. Joining first gives no priority.
  - Offer the waitlist whenever the party doesn't fit, not only when the slot is Full: both guests are equally stuck.
  - Guests join online only: on the phone, staff can suggest another time.
  - Ask for an email and a party size only: name and phone are given when booking.
  - Send a joining email: it shows that the request worked, and lets someone whose address was entered by another person remove it.
  - Keep the request active after a seats email: a guest who misses out doesn't have to join again.
  - Refuse a second request for the same slot rather than update the first: nobody else can alter a guest's request.
  - Clean up old requests when someone joins: it needs no background job. No history of demand is kept.
  - Offer the waitlist only when SMTP is set: it stays off on the hosted site until an email provider is chosen (section 11, point 5), with no extra setting.
  - Leave with a button, like the cancel link: email scanners open links automatically.
  - Closed slots keep their "Full" label for guests for now, so the page differs from the glossary until the separate task is done.

- **Facts** (from the code, 2026-12-23):
  - `/book` shows "Full" only at 0 remaining seats; with fewer seats than the party, it shows "N left", disabled (`app/book/booking-form.tsx`).
  - `GET /api/availability` returns only `time` and `remaining`, so guests' pages can't tell a closed slot from a Full one, nor know a slot's total seats (`app/api/availability/route.ts`).
  - Seats become available in three places: guest cancellation (`app/api/reservations/token/[token]/cancel/route.ts`), staff cancellation (`app/api/reservations/[id]/route.ts`) and seats per slot (`app/api/slots/route.ts`). None of them notifies anyone. The two cancellations don't lock the slot; creating a booking does (`app/api/reservations/route.ts`).
  - A seat change applies to a weekday and time, so it can affect several dates at once.
  - Emails are sent after the response (`lib/mailer.ts`). A failure is recorded on a reservation, which a waitlist request doesn't have.
  - Only the hash of a private token is stored, so a link can't be rebuilt from the database for a later email (`lib/guest-reservation.ts`).
  - The app has no scheduled or background job. On AWS, no SMTP variable is set and emails only go to the log (`infra/stack.yml`).

- **Done when**:
  - [ ] A party of 3 facing "2 left" can join, and gets the joining email in Mailpit.
  - [ ] A closed slot offers no waitlist.
  - [ ] A guest cancellation, a staff cancellation and a seat increase each email every waiting guest whose party now fits, and nobody else.
  - [ ] The link opens `/book` filled in. The first guest books; the second is told that the seats are gone and stays on the waitlist.
  - [ ] Opening the leave link changes nothing; pressing the button removes the request.
  - [ ] The day view shows the number of requests per slot.
  - [ ] Without SMTP settings, no waitlist is offered.
