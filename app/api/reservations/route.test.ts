import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashCancelToken } from "@/lib/guest-reservation";
import { createSessionToken } from "@/lib/session";
import { GET, POST } from "./route";

const { query, mailer } = vi.hoisted(() => ({
  query: vi.fn(),
  mailer: { sendConfirmation: vi.fn() },
}));
vi.mock("@/lib/mailer", () => mailer);
// Outside a real request, what comes after the answer runs at once.
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (run: () => unknown) => run(),
}));

vi.mock("@/lib/db", () => ({
  getPool: () => ({ query }),
  withTransaction: (run: (client: unknown) => unknown) => run({ query }),
}));

const reservation = { id: 1, reference: "ABC234", date: "2026-12-23" };
const online = {
  date: "2026-12-23",
  time: "20:00",
  partySize: 2,
  name: "Ada",
  email: "ada@example.com",
  phone: "01 99 00 12 34",
};

function request(
  method: string,
  {
    body,
    signedIn = false,
    search = "",
    origin = "http://localhost:3000",
  }: {
    body?: unknown;
    signedIn?: boolean;
    search?: string;
    origin?: string;
  } = {},
) {
  const headers = new Headers({ host: "localhost:3000", origin });
  if (signedIn) headers.set("cookie", `session=${createSessionToken(1)}`);
  return new NextRequest(`http://localhost:3000/api/reservations${search}`, {
    method,
    headers,
    body: JSON.stringify(body),
  });
}

function slotExists() {
  query
    .mockResolvedValueOnce({ rows: [{ id: 14, seats: 10 }] })
    .mockResolvedValueOnce({ rows: [] }) // no bookings yet
    .mockResolvedValue({ rows: [reservation] });
}

beforeEach(() => {
  query.mockReset();
  mailer.sendConfirmation.mockReset();
  vi.stubEnv("SESSION_SECRET", "a".repeat(32));
  // A Wednesday, late enough to be the 23rd in Paris only just.
  vi.useFakeTimers({ now: new Date("2026-12-23T22:30:00Z") });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("GET /api/reservations", () => {
  it.each([[[reservation]], [[]]])("lists the day's bookings", async (rows) => {
    query.mockResolvedValue({ rows });
    const response = await GET(
      request("GET", { signedIn: true, search: "?date=2025-01-02" }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(rows);
    expect(query.mock.calls[0][1]).toEqual(["2025-01-02"]);
  });

  it.each(["", "?date=", "?date=2026-02-30", "?date=today"])(
    "refuses the search %s",
    async (search) => {
      const response = await GET(request("GET", { signedIn: true, search }));
      expect(response.status).toBe(400);
      expect((await response.json()).error.message).toContain("date");
      expect(query).not.toHaveBeenCalled();
    },
  );

  it("refuses visitors who are not signed in", async () => {
    const response = await GET(request("GET", { search: "?date=2026-12-23" }));
    expect(response.status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });
});

describe("POST /api/reservations", () => {
  it("books online without signing in", async () => {
    slotExists();
    const response = await POST(request("POST", { body: online }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(reservation);
    expect(query.mock.calls[0][1]).toEqual(["2026-12-23", "20:00"]);
    expect(query.mock.calls[2][1]).toEqual([
      expect.stringMatching(/^[2-9A-HJ-NP-Z]{6}$/),
      "2026-12-23",
      14,
      2,
      "Ada",
      "ada@example.com",
      "01 99 00 12 34",
      "online",
      expect.stringMatching(/^[0-9a-f]{64}$/),
    ]);

    // The email has the token, the database only its hash.
    const [sent, token] = mailer.sendConfirmation.mock.lastCall!;
    expect(sent).toEqual(reservation);
    expect(hashCancelToken(token)).toBe(query.mock.calls[2][1][8]);
  });

  it("lets staff book by phone, for a large party without an email", async () => {
    slotExists();
    const body = {
      ...online,
      source: "phone",
      partySize: 9,
      email: undefined,
    };
    const response = await POST(request("POST", { body, signedIn: true }));

    expect(response.status).toBe(201);
    const values = query.mock.calls[2][1];
    expect([values[3], values[5], values[7], values[8]]).toEqual([
      9,
      null,
      "phone",
      null,
    ]);
    expect(mailer.sendConfirmation).not.toHaveBeenCalled();
  });

  it("refuses a phone booking from a visitor", async () => {
    const body = { ...online, source: "phone" };
    expect((await POST(request("POST", { body }))).status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });

  it.each(["2026-12-23", "2027-02-21"])("accepts the date %s", async (date) => {
    slotExists();
    const response = await POST(request("POST", { body: { ...online, date } }));
    expect(response.status).toBe(201);
  });

  it.each([
    ["date", { date: "2026-12-22" }],
    ["date", { date: "2027-02-22" }],
    ["date", { date: "2027-02-30" }],
    ["date", { date: undefined }],
    ["time", { time: "8pm" }],
    ["time", { time: "24:00" }],
    ["partySize", { partySize: 0 }],
    ["partySize", { partySize: 9 }],
    ["partySize", { partySize: 1.5 }],
    ["partySize", { partySize: "2" }],
    ["name", { name: "" }],
    ["email", { email: undefined }],
    ["email", { email: "ada" }],
    ["phone", { phone: undefined }],
    ["phone", { phone: "call me" }],
    ["phone", { phone: "12345" }],
    ["source", { source: "walk-in" }],
    ["status", { status: "arrived" }],
  ])("refuses an invalid %s: %o", async (field, change) => {
    const body = { ...online, ...change };
    const response = await POST(request("POST", { body }));

    expect(response.status).toBe(400);
    const { error } = await response.json();
    expect(error.code).toBe("INVALID_INPUT");
    expect(error.message).toContain(field);
    expect(query).not.toHaveBeenCalled();
  });

  it("refuses a time without a slot on that day", async () => {
    query.mockResolvedValue({ rows: [] });
    const response = await POST(request("POST", { body: online }));

    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toContain("time");
    expect(query).toHaveBeenCalledOnce();
  });

  it("tries another reference when one is already used", async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 14, seats: 10 }] })
      .mockResolvedValueOnce({ rows: [] }) // no bookings yet
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [reservation] });
    const response = await POST(request("POST", { body: online }));

    expect(response.status).toBe(201);
    expect(query.mock.calls[3][1][0]).not.toBe(query.mock.calls[2][1][0]);
  });

  it("refuses a request from another site", async () => {
    const response = await POST(
      request("POST", { body: online, origin: "https://evil.example" }),
    );
    expect(response.status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });
});
