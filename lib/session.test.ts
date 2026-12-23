import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSessionToken, requireUserId, SESSION_SECONDS } from "./session";

function requestWith(token?: string) {
  return new NextRequest("http://localhost:3000/api/users", {
    headers: token ? { cookie: `session=${token}` } : {},
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("SESSION_SECRET", "a".repeat(32));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it("returns the member's id for a valid cookie", () => {
  expect(requireUserId(requestWith(createSessionToken(7)))).toBe(7);
});

it("refuses a cookie after 12 hours", () => {
  const token = createSessionToken(7);
  vi.advanceTimersByTime(SESSION_SECONDS * 1000 - 1);
  expect(requireUserId(requestWith(token))).toBe(7);
  vi.advanceTimersByTime(1);
  expect(() => requireUserId(requestWith(token))).toThrow("Sign in");
});

it("refuses a changed payload or another secret", () => {
  const token = createSessionToken(7);
  const forged = Buffer.from(
    JSON.stringify({ userId: 1, expiresAt: Date.now() + 1000 }),
  ).toString("base64url");
  expect(() =>
    requireUserId(requestWith(`${forged}.${token.split(".")[1]}`)),
  ).toThrow("Sign in");

  vi.stubEnv("SESSION_SECRET", "b".repeat(32));
  expect(() => requireUserId(requestWith(token))).toThrow("Sign in");
});

it.each([undefined, "x", "x.y", "x.y.z", "."])(
  "refuses the cookie %s",
  (token) => {
    expect(() => requireUserId(requestWith(token))).toThrow("Sign in");
  },
);

it("refuses to sign with a missing or short secret", () => {
  vi.stubEnv("SESSION_SECRET", "short");
  expect(() => createSessionToken(7)).toThrow("SESSION_SECRET");
});
