import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSessionToken } from "./session";
import { requireStaffPage } from "./staff-page";

const { cookie } = vi.hoisted(() => ({
  cookie: { value: undefined as string | undefined },
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => cookie }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect ${path}`);
  },
}));

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", "a".repeat(32));
});

afterEach(() => vi.unstubAllEnvs());

it("returns the signed-in member's id", async () => {
  cookie.value = createSessionToken(7);
  expect(await requireStaffPage()).toBe(7);
});

it.each([undefined, "forged.token"])(
  "sends a visitor with the cookie %s to the sign-in page",
  async (value) => {
    cookie.value = value;
    await expect(requireStaffPage()).rejects.toThrow("redirect /login");
  },
);
