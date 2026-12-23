import { randomUUID } from "node:crypto";
import {
  expect,
  test as base,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import { addDays, today } from "../lib/dates";
import { formatDay, isOpenDay } from "../lib/day";

// Nothing is replaced here: these tests book in the real database and read the
// real emails. They need the demo account (`npm run seed`) and Mailpit.
const MAILPIT = "http://localhost:8025";
const PHONE = "01 99 00 12 34";

type Guest = { name: string; email: string; days: Set<string> };
type Slot = { time: string; remaining: number };

/**
 * A guest of its own for each test. Whatever happens in the test, what was
 * booked with this email on the days in `guest.days` is cancelled afterwards.
 */
const test = base.extend<{ guest: Guest }>({
  guest: [
    async ({ page, playwright, baseURL }, use) => {
      const id = randomUUID().slice(0, 8);
      const guest: Guest = {
        name: `Verify Journey ${id}`,
        email: `verify-${id}@example.com`,
        days: new Set(),
      };
      // A test can fail while the form's booking is still on its way.
      const sending: Promise<unknown>[] = [];
      page.on("request", (request) => {
        if (
          request.method() === "POST" &&
          new URL(request.url()).pathname === "/api/reservations"
        ) {
          sending.push(request.response().catch(() => null));
        }
      });

      await use(guest);

      await Promise.all(sending);
      const staff = await playwright.request.newContext({ baseURL });
      try {
        await cancelBookings(staff, guest);
      } finally {
        await staff.dispose();
      }
    },
    // Its own time budget, so a test that timed out is still cleaned up.
    { timeout: 60_000 },
  ],
});

async function cancelBookings(staff: APIRequestContext, guest: Guest) {
  const signIn = await staff.post("/api/auth", {
    data: { email: "demo@example.com", password: "demo1234" },
  });
  expect(signIn.status(), "cleanup: staff sign-in").toBe(200);

  const stillBooked = async (day: string) => {
    const response = await staff.get(`/api/reservations?date=${day}`);
    expect(response.status(), `cleanup: day view of ${day}`).toBe(200);
    const bookings: { id: number; email: string; status: string }[] =
      await response.json();
    return bookings.filter(
      ({ email, status }) => email === guest.email && status === "booked",
    );
  };

  for (const day of guest.days) {
    for (const { id } of await stillBooked(day)) {
      const response = await staff.patch(`/api/reservations/${id}`, {
        data: { status: "cancelled" },
      });
      // Soft: one refusal must not leave the other bookings in place.
      expect
        .soft(response.status(), `cleanup: cancel booking ${id} on ${day}`)
        .toBe(200);
    }
    expect(
      await stillBooked(day),
      `cleanup: ${guest.email} still has bookings on ${day}`,
    ).toEqual([]);
  }
}

/**
 * Open days from 32 to 59 days ahead. Each test takes every other one, so the
 * two never share a slot, even when they run at the same time.
 */
function farDays(half: 0 | 1): string[] {
  const first = today();
  return Array.from({ length: 28 }, (_, index) => addDays(first, 32 + index))
    .filter(isOpenDay)
    .filter((_, index) => index % 2 === half);
}

async function availability(
  request: APIRequestContext,
  day: string,
): Promise<Slot[]> {
  const response = await request.get(`/api/availability?date=${day}`);
  expect(response.status()).toBe(200);
  return response.json();
}

async function seatsLeft(
  request: APIRequestContext,
  day: string,
  time: string,
): Promise<number> {
  const slots = await availability(request, day);
  return slots.find((slot) => slot.time === time)!.remaining;
}

/** The first of the days with enough slots that have `seats` seats left. */
async function findDay(
  request: APIRequestContext,
  days: string[],
  { seats, slots }: { seats: number; slots: number },
) {
  for (const day of days) {
    const open = (await availability(request, day)).filter(
      ({ remaining }) => remaining >= seats,
    );
    if (open.length >= slots) return { day, open };
  }
  throw new Error(
    `No day with ${slots} slots of ${seats} seats in ${days.join(", ")}`,
  );
}

async function chooseDay(page: Page, day: string) {
  const radio = page.getByRole("radio", { name: formatDay(day), exact: true });
  // The calendar shows one month at a time, and the day is at most two ahead.
  for (let month = 0; month < 2 && !(await radio.isVisible()); month++) {
    await page.getByRole("button", { name: "Next month" }).click();
  }
  await radio.press("Space");
  await expect(radio).toBeChecked();
}

/** Waits for the email with this subject: it is sent after the answer. */
async function receivedEmail(
  request: APIRequestContext,
  to: string,
  subject: string,
): Promise<{ Subject: string; Text: string; HTML: string }> {
  let id = "";
  await expect
    .poll(
      async () => {
        const response = await request.get(`${MAILPIT}/api/v1/search`, {
          params: { query: `to:"${to}"` },
        });
        const { messages } = (await response.json()) as {
          messages: { ID: string; Subject: string }[];
        };
        id = messages.find((message) => message.Subject === subject)?.ID ?? "";
        return messages.map((message) => message.Subject);
      },
      { message: `an email to ${to}`, timeout: 15_000 },
    )
    .toContain(subject);
  return (await request.get(`${MAILPIT}/api/v1/message/${id}`)).json();
}

test("a guest books on a phone, gets the email and cancels from its link", async ({
  page,
  request,
  guest,
}) => {
  const {
    day,
    open: [{ time, remaining: before }],
  } = await findDay(request, farDays(0), { seats: 2, slots: 1 });
  guest.days.add(day);

  let sent = 0;
  page.on("request", (sentRequest) => {
    if (
      sentRequest.method() === "POST" &&
      new URL(sentRequest.url()).pathname === "/api/reservations"
    ) {
      sent++;
    }
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page
    .getByRole("link", { name: "Book a table" })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL("/book");

  const book = page
    .getByRole("button", { name: "Book this table" })
    .filter({ visible: true });
  await book.click();
  for (const error of [
    "Choose the number of guests.",
    "Choose a day.",
    "Choose a time.",
    "Enter your name.",
    "Enter a full email address, such as name@example.com.",
    "Enter a phone number, with 6 to 15 digits.",
  ]) {
    await expect(page.getByText(error)).toBeVisible();
  }
  expect(sent).toBe(0);

  const party = page.getByRole("radio", { name: "2 guests" });
  await party.press("Space");
  await chooseDay(page, day);
  const slot = page.getByRole("radio", { name: time });
  await slot.press("Space");
  const name = page.getByLabel("Name");
  const email = page.getByLabel("Email");
  const phone = page.getByLabel("Phone");
  await name.fill(guest.name);
  await email.fill("x@example");
  await phone.fill(PHONE);
  await book.click();

  await expect(
    page.getByText("Enter a full email address, such as name@example.com."),
  ).toBeVisible();
  await expect(party).toBeChecked();
  await expect(
    page.getByRole("radio", { name: formatDay(day), exact: true }),
  ).toBeChecked();
  await expect(slot).toBeChecked();
  await expect(name).toHaveValue(guest.name);
  await expect(email).toHaveValue("x@example");
  await expect(phone).toHaveValue(PHONE);
  expect(sent).toBe(0);

  await email.fill(guest.email);
  await book.click();
  await expect(
    page.getByRole("heading", { name: "Your table is booked" }),
  ).toBeVisible();
  const reference = await page
    .getByRole("definition")
    .filter({ hasText: /^[2-9A-HJ-NP-Z]{6}$/ })
    .innerText();
  expect(sent).toBe(1);
  expect(await seatsLeft(request, day, time)).toBe(before - 2);

  const confirmation = await receivedEmail(
    request,
    guest.email,
    `[Chez Lina] Your table on ${formatDay(day)} at ${time}`,
  );
  for (const content of [confirmation.Text, confirmation.HTML]) {
    expect(content).toContain(reference);
    expect(content).toContain("2 guests");
    expect(content).not.toContain(guest.name);
  }
  // Only the path: the host comes from SITE_URL.
  const link = confirmation.Text.match(/\/reservation\/[\w-]+/)?.[0];
  expect(link, "the cancel link in the email").toBeTruthy();

  const cancel = page.getByRole("button", { name: "Cancel booking" });
  await page.goto(link!);
  await expect(
    page.getByRole("heading", { name: "Your reservation", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(reference)).toBeVisible();
  await expect(cancel).toBeEnabled();
  // A page that cancelled on opening would have had the time to do it.
  await page.waitForLoadState("networkidle");
  expect(await seatsLeft(request, day, time)).toBe(before - 2);

  await cancel.click();
  const cancelled = page.getByRole("heading", {
    name: "Your reservation is cancelled",
  });
  await expect(cancelled).toBeVisible();
  await expect.poll(() => seatsLeft(request, day, time)).toBe(before);

  await page.goto(link!);
  await expect(cancelled).toBeVisible();
  await expect(page.getByText(reference)).toBeVisible();
  await expect(cancel).toHaveCount(0);

  // "canceled" in the email, "cancelled" on the page: as the spec has it.
  const cancellation = await receivedEmail(
    request,
    guest.email,
    "[Chez Lina] Your reservation is canceled",
  );
  for (const content of [cancellation.Text, cancellation.HTML]) {
    expect(content).toContain(reference);
    expect(content).toContain("2 guests");
    expect(content).not.toContain(guest.name);
  }
});

test("a full slot shows Full", async ({ page, request, guest }) => {
  const {
    day,
    open: [full, other],
  } = await findDay(request, farDays(1), { seats: 1, slots: 2 });
  guest.days.add(day);

  // Online parties stop at 8, so the seats left can take several bookings.
  for (let left = full.remaining; left > 0; left -= 8) {
    const response = await request.post("/api/reservations", {
      data: {
        date: day,
        time: full.time,
        partySize: Math.min(left, 8),
        name: guest.name,
        email: guest.email,
        phone: PHONE,
      },
    });
    expect(response.status()).toBe(201);
  }
  expect(await seatsLeft(request, day, full.time)).toBe(0);

  await page.goto("/book");
  await chooseDay(page, day);
  const times = page.getByRole("group", { name: "Time" });
  const fullSlot = times.getByRole("radio", { name: full.time });
  await expect(fullSlot).toHaveAccessibleName(
    new RegExp(`^${full.time}\\s*Full$`),
  );
  await expect(fullSlot).toBeDisabled();
  const otherSlot = times.getByRole("radio", { name: other.time });
  await expect(otherSlot).toHaveAccessibleName(other.time);
  await expect(otherSlot).toBeEnabled();
});
