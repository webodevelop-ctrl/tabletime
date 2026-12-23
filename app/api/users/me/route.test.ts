import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSessionToken } from "@/lib/session";
import { PATCH } from "./route";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const user = { id: 7, name: "Lina", email: "lina@example.com" };
const validBody = {
  currentPassword: "old-password",
  newPassword: "new-password",
};

function request(body: unknown, signedIn = true) {
  return new NextRequest("http://localhost:3000/api/users/me", {
    method: "PATCH",
    headers: signedIn ? { cookie: `session=${createSessionToken(7)}` } : {},
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  query.mockReset();
  vi.stubEnv("SESSION_SECRET", "a".repeat(32));
});

afterEach(() => vi.unstubAllEnvs());

it("changes the signed-in member's password", async () => {
  query
    .mockResolvedValueOnce({
      rows: [{ passwordHash: await hashPassword("old-password") }],
    })
    .mockResolvedValueOnce({ rows: [user] });
  const response = await PATCH(request(validBody));

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(user);
  const [hash, id] = query.mock.calls[1][1];
  expect(id).toBe(7);
  expect(await verifyPassword("new-password", hash)).toBe(true);
});

it("refuses a wrong current password", async () => {
  query.mockResolvedValueOnce({
    rows: [{ passwordHash: await hashPassword("another-password") }],
  });
  const response = await PATCH(request(validBody));

  expect(response.status).toBe(400);
  expect((await response.json()).error.message).toContain("currentPassword");
  expect(query).toHaveBeenCalledOnce();
});

it.each([
  ["currentPassword", { newPassword: "new-password" }],
  ["newPassword", { ...validBody, newPassword: "short" }],
  ["email", { ...validBody, email: "new@example.com" }],
])("refuses an invalid %s", async (field, body) => {
  const response = await PATCH(request(body));

  expect(response.status).toBe(400);
  expect((await response.json()).error.message).toContain(field);
  expect(query).not.toHaveBeenCalled();
});

it("refuses a session whose member no longer exists", async () => {
  query.mockResolvedValueOnce({ rows: [] });
  expect((await PATCH(request(validBody))).status).toBe(401);
});

it("refuses visitors who are not signed in", async () => {
  expect((await PATCH(request(validBody, false))).status).toBe(401);
  expect(query).not.toHaveBeenCalled();
});
