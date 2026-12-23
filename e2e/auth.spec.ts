import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill("demo@example.com");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("a visitor is sent from the dashboard to the sign-in page", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL("/login");
  await expect(
    page.getByRole("heading", { name: "Staff sign-in" }),
  ).toBeVisible();
});

test("a wrong password is refused", async ({ page }) => {
  await signIn(page, "wrong-password");
  await expect(
    page.getByText("The email or password is not correct"),
  ).toBeVisible();
  await expect(page).toHaveURL("/login");
});

// Needs the demo account, created by `npm run seed`.
test("a member signs in, stays signed in, then signs out", async ({ page }) => {
  await signIn(page, "demo1234");
  await expect(page).toHaveURL("/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  expect((await page.request.get("/api/users")).status()).toBe(200);

  await page.goto("/login");
  await expect(page).toHaveURL("/dashboard");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");
  expect((await page.request.get("/api/users")).status()).toBe(401);
  await page.goto("/dashboard");
  await expect(page).toHaveURL("/login");
});
