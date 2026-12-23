import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashPassword } from "@/lib/password";
import { createSessionToken, readSessionToken } from "@/lib/session";
import { DELETE, POST } from "./route";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const credentials = { email: "Lina@Example.com", password: "right-password" };

// Each request comes from its own address, unless the test gives one.
let addresses = 0;

function request(
  method: string,
  {
    body,
    headers,
    address = `test-${++addresses}`,
  }: { body?: unknown; headers?: HeadersInit; address?: string } = {},
) {
  return new NextRequest("http://localhost:3000/api/auth", {
    method,
    headers: { ...headers, "x-forwarded-for": address },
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

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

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

  it("refuses an address after 10 failures, even the right password", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    await accountExists();
    const signIn = async (password: string, address = "203.0.113.7") => {
      const body = { email: "address@example.com", password };
      return (await POST(request("POST", { body, address }))).status;
    };
    // Successes don't count.
    expect(await signIn("right-password")).toBe(200);

    // All at once: none may slip through while another is being checked.
    const statuses = await Promise.all(
      Array.from({ length: 12 }, () => signIn("wrong")),
    );
    expect(statuses.filter((status) => status === 401)).toHaveLength(10);
    expect(statuses.filter((status) => status === 429)).toHaveLength(2);
    expect(await signIn("right-password")).toBe(429);
    expect(await signIn("right-password", "203.0.113.8")).toBe(200);

    vi.setSystemTime(Date.now() + 15 * 60 * 1000);
    expect(await signIn("right-password")).toBe(200);
  });

  it.each([true, false])(
    "refuses an email after 20 failures from many addresses (account: %s)",
    async (exists) => {
      if (exists) await accountExists();
      else query.mockResolvedValue({ rows: [] });
      const body = { email: `many-${exists}@example.com`, password: "wrong" };

      const statuses = await Promise.all(
        Array.from({ length: 21 }, async () => {
          return (await POST(request("POST", { body }))).status;
        }),
      );
      expect(statuses.filter((status) => status === 401)).toHaveLength(20);
      expect(statuses.filter((status) => status === 429)).toHaveLength(1);
    },
    20_000,
  );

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
