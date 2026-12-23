import { expect, test, type Page } from "@playwright/test";

// The API is replaced here, so these tests never change the demo data. Only
// the sign-in is real: it needs the demo account, created by `npm run seed`.
const DAY = "2030-01-09"; // a Wednesday
const FRIDAY_20_00 = 30;

type Booking = Record<string, unknown> & { id: number; status: string };

const booking = (id: number, values: Record<string, unknown>): Booking => ({
  id,
  reference: `REF00${id}`,
  date: DAY,
  time: "20:00",
  partySize: 4,
  name: `Guest ${id}`,
  email: `guest${id}@example.com`,
  phone: "01 99 00 00 01",
  status: "booked",
  source: "online",
  ...values,
});

const TIMES = "12:00 12:30 13:00 13:30 19:30 20:00 20:30 21:00".split(" ");

async function openStaffArea(page: Page, bookings: Booking[]) {
  const slots = [2, 3, 4, 5, 6].flatMap((weekday) =>
    TIMES.map((time, index) => ({
      id: (weekday - 2) * 8 + index + 1,
      weekday,
      time,
      seats: 10,
    })),
  );
  const sent: { method: string; path: string; body: unknown }[] = [];

  await page.route(/\/api\/(reservations|slots|users)/, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === "GET") {
      if (path === "/api/users") {
        return route.fulfill({
          json: [{ id: 1, name: "Demo", email: "demo@example.com" }],
        });
      }
      return route.fulfill({ json: path === "/api/slots" ? slots : bookings });
    }

    const body = request.postDataJSON();
    sent.push({ method: request.method(), path, body });
    if (request.method() === "PATCH") {
      const changed = bookings.find(({ id }) => path.endsWith(`/${id}`))!;
      changed.status = body.status;
      return route.fulfill({ json: changed });
    }
    if (request.method() === "PUT") {
      for (const { id, seats } of body.slots) {
        slots.find((slot) => slot.id === id)!.seats = seats;
      }
      return route.fulfill({ json: slots });
    }
    const created = booking(bookings.length + 1, body);
    bookings.push(created);
    return route.fulfill({ status: 201, json: created });
  });

  await page.goto("/login");
  await page.getByLabel("Email").fill("demo@example.com");
  await page.getByLabel("Password").fill("demo1234");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/dashboard");
  return sent;
}

test.use({ viewport: { width: 360, height: 740 } });

test("staff mark a guest, then cancel a booking after confirming", async ({
  page,
}) => {
  // Guests can be marked from the day of their booking.
  await page.clock.setFixedTime(new Date(`${DAY}T12:00:00Z`));
  const sent = await openStaffArea(page, [
    booking(1, { name: "Camille" }),
    booking(2, { name: "Sam", partySize: 2 }),
  ]);
  await page.goto(`/dashboard?date=${DAY}`);
  const slot = page.getByRole("region", { name: "20:00" });
  await expect(slot.getByText("6 of 10 seats taken")).toBeVisible();

  await slot.getByRole("button", { name: "Arrived: Camille" }).click();
  await expect(
    slot.getByRole("button", { name: "Undo: Camille" }),
  ).toBeVisible();

  await slot.getByRole("button", { name: "Cancel: Sam" }).click();
  expect(sent).toHaveLength(1);
  await slot.getByRole("button", { name: "Cancel booking" }).click();
  await expect(slot.getByText("4 of 10 seats taken")).toBeVisible();
  expect(sent.map(({ body }) => body)).toEqual([
    { status: "arrived" },
    { status: "cancelled" },
  ]);
});

test("a new booking appears without a reload, and stale data is announced", async ({
  page,
}) => {
  const bookings: Booking[] = [];
  await openStaffArea(page, bookings);
  await page.goto(`/dashboard?date=${DAY}`);
  await expect(page.getByText("No bookings yet.")).toBeVisible();

  bookings.push(booking(1, { name: "Camille" }));
  await expect(page.getByText("Camille")).toBeVisible({ timeout: 5000 });

  await page.route("**/api/reservations*", (route) => route.abort());
  await expect(page.getByText(/Updates have stopped/)).toBeVisible();
  await expect(page.getByText("Camille")).toBeVisible();
});

test("staff add a phone booking that fits the seats left", async ({ page }) => {
  const sent = await openStaffArea(page, [booking(1, { partySize: 7 })]);
  await page.getByRole("button", { name: "Add a phone booking" }).click();

  const form = page.getByRole("dialog", { name: "Phone booking" });
  await form.getByRole("button", { name: "Book this table" }).click();
  await expect(form.getByText("Enter the guest’s name.")).toBeVisible();
  expect(sent).toHaveLength(0);

  await form.getByLabel("Guests").fill("4");
  await expect(form.getByRole("radio", { name: /20:00/ })).toBeDisabled();
  await form.getByLabel("Name").fill("Alex");
  await form.getByLabel("Phone").fill("01 99 00 00 09");
  await form.getByRole("button", { name: "Book this table" }).click();
  await expect(form.getByText("Choose a time.")).toBeInViewport();
  await expect(form.getByRole("radio", { name: /12:00/ })).toBeFocused();
  await form.getByText("20:30").click();
  await form.getByRole("button", { name: "Book this table" }).click();

  const result = page.getByRole("dialog", { name: "Booked" });
  await expect(result.getByText("REF002")).toBeVisible();
  await result.getByRole("button", { name: "Done" }).click();
  await expect(result).toBeHidden();
  expect(sent[0].body).toMatchObject({
    source: "phone",
    time: "20:30",
    partySize: 4,
    name: "Alex",
    email: null,
  });
});

test("staff change the seats of one slot only", async ({ page }) => {
  const sent = await openStaffArea(page, []);
  await page.getByRole("link", { name: "Seats" }).click();
  const field = page.getByRole("textbox", { name: "Friday 20:00" });

  await field.fill("501");
  await expect(page.getByText("whole numbers from 0 to 500")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Save/ })).toBeDisabled();

  await field.fill("6");
  await page.getByRole("button", { name: "Save 1 change" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  expect(sent).toEqual([
    {
      method: "PUT",
      path: "/api/slots",
      body: { slots: [{ id: FRIDAY_20_00, seats: 6 }] },
    },
  ]);
});

test("nothing overflows on a small phone", async ({ page }) => {
  const name = "Maximiliana-Alexandrina Featherstonehaugh-Example";
  await openStaffArea(page, [
    booking(1, { name, email: `${"long".repeat(12)}@example.com` }),
  ]);
  for (const path of [`/dashboard?date=${DAY}`, "/dashboard/slots"]) {
    await page.goto(path);
    await expect(
      path.includes("slots")
        ? page.getByLabel("Friday 20:00")
        : page.getByText(name),
    ).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  }
});
