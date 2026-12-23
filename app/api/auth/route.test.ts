import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashPassword } from "@/lib/password";
import { createSessionToken, readSessionToken } from "@/lib/session";
import { DELETE, POST } from "./route";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const credentials = { email: "Lina@Example.com", password: "right-password" };

function request(
  method: string,
  { body, headers }: { body?: unknown; headers?: HeadersInit } = {},
) {
  return new NextRequest("http://localhost:3000/api/auth", {
    method,
    headers,
    body: JSON.stringify(body),
  });
}

async function accountExists() {
  query.mockResolvedValue({
    rows: [
      {
        id: 7,
        name: "Lina",
        email: "lina@example.com",
        createdAt: new Date("2026-12-23T10:00:00Z"),
        passwordHash: await hashPassword("right-password"),
      },
    ],
  });
}

beforeEach(() => {
  query.mockReset();
  vi.stubEnv("SESSION_SECRET", "a".repeat(32));
});

afterEach(() => vi.unstubAllEnvs());

describe("POST /api/auth", () => {
  it("signs in with a 12-hour HTTP-only cookie", async () => {
    await accountExists();
    const response = await POST(request("POST", { body: credentials }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      id: 7,
      name: "Lina",
      email: "lina@example.com",
      createdAt: "2026-12-23T10:00:00.000Z",
    });
    expect(query.mock.calls[0][1]).toEqual(["lina@example.com"]);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    expect(cookie).toMatch(/Max-Age=43200/i);
    expect(readSessionToken(/^session=([^;]+)/.exec(cookie)?.[1])).toBe(7);
  });

  it("marks the cookie Secure in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await accountExists();
    const response = await POST(request("POST", { body: credentials }));
    expect(response.headers.get("set-cookie")).toMatch(/; Secure/i);
  });

  it("answers the same for a wrong password and an unknown email", async () => {
    await accountExists();
    const wrong = await POST(
      request("POST", { body: { ...credentials, password: "wrong" } }),
    );
    query.mockResolvedValue({ rows: [] });
    const unknown = await POST(request("POST", { body: credentials }));

    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    const body = await wrong.json();
    expect(body.error.code).toBe("INVALID_CREDENTIALS");
    expect(await unknown.json()).toEqual(body);
    expect(wrong.headers.has("set-cookie")).toBe(false);
    expect(unknown.headers.has("set-cookie")).toBe(false);
  });

  it.each([
    ["email", { ...credentials, email: "lina" }],
    ["password", { ...credentials, password: "" }],
    ["password", { ...credentials, password: "a".repeat(129) }],
    ["role", { ...credentials, role: "admin" }],
  ])("refuses an invalid %s", async (field, body) => {
    const response = await POST(request("POST", { body }));
    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toContain(field);
    expect(query).not.toHaveBeenCalled();
  });

  it("refuses a request from another site", async () => {
    const headers = { host: "localhost:3000", origin: "https://evil.example" };
    const response = await POST(
      request("POST", { body: credentials, headers }),
    );
    expect(response.status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/auth", () => {
  it("clears the cookie", async () => {
    const headers = { cookie: `session=${createSessionToken(7)}` };
    const response = await DELETE(request("DELETE", { headers }));

    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toMatch(
      /^session=;.*Max-Age=0/i,
    );
  });

  it("refuses visitors who are not signed in", async () => {
    expect((await DELETE(request("DELETE"))).status).toBe(401);
  });
});
