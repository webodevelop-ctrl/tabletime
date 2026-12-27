import { expect, test } from "@playwright/test";
import { formatDay } from "../lib/day";

// The API is replaced here, so these tests never change the demo data.
test("a guest books on a small phone, after a slot fills", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  let remaining = 4;
  const sent: Record<string, unknown>[] = [];
  await page.route("**/api/availability?*", (route) =>
    route.fulfill({
      json: [
        { time: "12:00", remaining: 0 },
        { time: "20:00", remaining },
        { time: "20:30", remaining: 10 },
      ],
    }),
  );
  await page.route("**/api/reservations", (route) => {
    const body = route.request().postDataJSON();
    sent.push(body);
    if (body.time === "20:00") {
      remaining = 0;
      return route.fulfill({
        status: 409,
        json: { error: { code: "SLOT_FULL", message: "Full" } },
      });
    }
    return route.fulfill({
      status: 201,
      json: { ...body, reference: "ABC234" },
    });
  });

  await page.goto("/");
  await page
    .getByRole("link", { name: "Book a table" })
    .filter({ visible: true })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Book a table" }),
  ).toBeVisible();

  // By keyboard: the arrows move between the choices.
  await page.getByRole("radio", { name: "1 guest" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "2 guests" })).toBeChecked();

  await page.getByRole("button", { name: "Next month" }).click();
  const days = page.getByRole("group", { name: "Day" }).getByRole("radio");
  await days.first().focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("radio", { name: /12:00/ })).toBeDisabled();
  await page.getByRole("radio", { name: "20:00" }).focus();
  await page.keyboard.press("Space");

  await page.getByLabel("Name").fill("Camille");
  await page.getByLabel("Email").fill("camille@example.com");
  await page.getByLabel("Phone").fill("01 99 00 00 01");
  const book = page
    .getByRole("button", { name: "Book this table" })
    .filter({ visible: true });
  await expect(book).toBeInViewport({ ratio: 1 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
  await book.click();

  await expect(page.getByText("20:00 has just been taken")).toBeInViewport();
  await expect(page.getByRole("radio", { name: /20:00/ })).toBeDisabled();
  await expect(page.getByLabel("Name")).toHaveValue("Camille");
  await page.getByRole("radio", { name: "20:30" }).focus();
  await page.keyboard.press("Space");
  await book.click();

  await expect(
    page.getByRole("heading", { name: "Your table is booked" }),
  ).toBeInViewport();
  await expect(page.getByText("ABC234")).toBeVisible();
  expect(sent.map(({ time }) => time)).toEqual(["20:00", "20:30"]);
});

test("the bar on the home page starts the booking on a computer", async ({
  page,
}) => {
  await page.route("**/api/availability?*", (route) =>
    route.fulfill({ json: [{ time: "19:30", remaining: 4 }] }),
  );
  await page.goto("/");
  const bar = (name: string) =>
    page.getByRole("combobox", { name, exact: true });
  await bar("Guests").selectOption("4 guests");
  const second = bar("Day").locator("option").nth(1);
  const date = (await second.getAttribute("value"))!;
  await bar("Day").selectOption(date);
  await bar("Time").selectOption("19:30");
  await page.getByRole("button", { name: "Book a table" }).click();

  await expect(page).toHaveURL(`/book?guests=4&date=${date}&time=19%3A30`);
  await expect(page.getByRole("radio", { name: "4 guests" })).toBeChecked();
  await expect(
    page.getByRole("radio", { name: formatDay(date), exact: true }),
  ).toBeChecked();
  await expect(page.getByRole("radio", { name: "19:30" })).toBeChecked();
});
