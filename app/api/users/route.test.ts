import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { verifyPassword } from "@/lib/password";
import { createSessionToken } from "@/lib/session";
import { GET, POST } from "./route";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const user = {
  id: 1,
  name: "Lina",
  email: "lina@example.com",
  createdAt: new Date("2026-12-23T10:00:00Z"),
};
const userJson = { ...user, createdAt: "2026-12-23T10:00:00.000Z" };
const validBody = {
  name: " Lina ",
  email: "Lina@Example.com",
  password: "first-password",
};

function request(
  method: string,
  {
    body,
    signedIn = true,
    origin = "http://localhost:3000",
  }: { body?: unknown; signedIn?: boolean; origin?: string } = {},
) {
  const headers = new Headers({ host: "localhost:3000", origin });
  if (signedIn) headers.set("cookie", `session=${createSessionToken(1)}`);
  return new NextRequest("http://localhost:3000/api/users", {
    method,
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  query.mockReset();
  vi.stubEnv("SESSION_SECRET", "a".repeat(32));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/users", () => {
  it("lists the members without their password hash", async () => {
    query.mockResolvedValue({ rows: [user] });
    const response = await GET(request("GET"));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([userJson]);
    expect(query.mock.calls[0][0]).not.toContain("password");
  });

  it("returns an empty array when there are none", async () => {
    query.mockResolvedValue({ rows: [] });
    expect(await (await GET(request("GET"))).json()).toEqual([]);
  });

  it("refuses visitors who are not signed in", async () => {
    const response = await GET(request("GET", { signedIn: false }));

    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("NOT_SIGNED_IN");
    expect(query).not.toHaveBeenCalled();
  });

  it("hides internal errors", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    query.mockRejectedValue(new Error("secret detail"));
    const response = await GET(request("GET"));

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret detail");
  });
});

describe("POST /api/users", () => {
  it("adds a member with a hashed password", async () => {
    query.mockResolvedValue({ rows: [user] });
    const response = await POST(request("POST", { body: validBody }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(userJson);
    const [name, email, hash] = query.mock.calls[0][1];
    expect([name, email]).toEqual(["Lina", "lina@example.com"]);
    expect(await verifyPassword("first-password", hash)).toBe(true);
  });

  it.each([
    ["name", { ...validBody, name: " " }],
    ["name", { ...validBody, name: "a\u0000b" }],
    ["email", { ...validBody, email: "lina" }],
    ["email", { ...validBody, email: undefined }],
    ["password", { ...validBody, password: "1234567" }],
    ["password", { ...validBody, password: 12345678 }],
    ["id", { ...validBody, id: 5 }],
    ["JSON", "{"],
    ["JSON object", []],
  ])("refuses an invalid %s", async (field, body) => {
    const response = await POST(request("POST", { body }));

    expect(response.status).toBe(400);
    const { error } = await response.json();
    expect(error.code).toBe("INVALID_INPUT");
    expect(error.message).toContain(field);
    expect(query).not.toHaveBeenCalled();
  });

  it("refuses an email that is already used", async () => {
    query.mockRejectedValue(Object.assign(new Error(), { code: "23505" }));
    const response = await POST(request("POST", { body: validBody }));

    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe("EMAIL_TAKEN");
  });

  it("refuses visitors who are not signed in", async () => {
    const response = await POST(
      request("POST", { body: validBody, signedIn: false }),
    );

    expect(response.status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });

  it.each(["https://evil.example", "null"])(
    "refuses a request from the origin %s",
    async (origin) => {
      const response = await POST(request("POST", { body: validBody, origin }));

      expect(response.status).toBe(403);
      expect(query).not.toHaveBeenCalled();
    },
  );
});
