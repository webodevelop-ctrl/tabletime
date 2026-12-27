import { expect, test } from "@playwright/test";

test("the home page loads", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Book your table online" }),
  ).toBeVisible();
});

test("the navigation leads to the menu and the hours", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Menu" }).click();
  await expect(
    page.getByRole("heading", { level: 2, name: "Menu" }),
  ).toBeInViewport();
  await page.getByRole("link", { name: "Hours and address" }).click();
  await expect(
    page.getByRole("heading", { name: "Open Tuesday to Saturday" }),
  ).toBeInViewport();
});

test("the name stays in the header: white on the photo, then blue on white", async ({
  page,
}) => {
  await page.goto("/");
  const name = page
    .getByRole("banner")
    .getByRole("link", { name: "Chez Lina" });
  await expect(name).toBeInViewport();
  await expect(name).toHaveCSS("color", "rgb(255, 255, 255)");
  await page
    .getByRole("heading", { name: "Starters" })
    .scrollIntoViewIfNeeded();
  await expect(name).toBeInViewport();
  await expect(name).toHaveCSS("color", "rgb(18, 48, 245)");
});

test("focusing a header link doesn't move the page", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("heading", { name: "Desserts" })
    .scrollIntoViewIfNeeded();
  await page.evaluate(() =>
    window.scrollTo({ top: 2000, behavior: "instant" }),
  );
  await page.getByRole("link", { name: "Menu" }).focus();
  // Long enough for a smooth scroll to start.
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(2000);
});

test("a missing page offers the phone number and a way home", async ({
  page,
}) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("link", { name: "01 99 00 12 34" }),
  ).toHaveAttribute("href", "tel:+33199001234");
  await page.getByRole("link", { name: "Back to the home page" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Book your table online" }),
  ).toBeVisible();
});

for (const { device, width, height } of [
  { device: "a small phone", width: 360, height: 740 },
  { device: "a computer", width: 1280, height: 800 },
]) {
  test(`"Book a table" stays within reach on ${device}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const book = page
      .getByRole("link", { name: "Book a table" })
      .filter({ visible: true });
    // The top bar comes first on a computer; a phone has only the fixed bar.
    await expect(book.first()).toBeInViewport({ ratio: 1 });

    for (const name of ["Mains", "Desserts", "Open Tuesday to Saturday"]) {
      await page.getByRole("heading", { name }).scrollIntoViewIfNeeded();
      await expect(book.first()).toBeInViewport({ ratio: 1 });
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
