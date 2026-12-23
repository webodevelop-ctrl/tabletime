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

// Each request comes from its own address, unless the test gives one.
let addresses = 0;

function request(
  method: string,
  {
    body,
    signedIn = false,
    search = "",
    origin = "http://localhost:3000",
    address = `test-${++addresses}`,
  }: {
    body?: unknown;
    signedIn?: boolean;
    search?: string;
    origin?: string;
    address?: string;
  } = {},
) {
  const headers = new Headers({
    host: "localhost:3000",
    origin,
    "x-forwarded-for": address,
  });
  if (signedIn) headers.set("cookie", `session=${createSessionToken(1)}`);
  return new NextRequest(`http://localhost:3000/api/reservations${search}`, {
    method,
    headers,
    body: JSON.stringify(body),
  });
}

/** The queries before the slot's, for an online booking. */
function emailHas(count: number) {
  query
    .mockResolvedValueOnce({ rows: [] }) // the lock on the email
    .mockResolvedValueOnce({ rows: [{ count }] });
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
    emailHas(2);
    slotExists();
    const response = await POST(request("POST", { body: online }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(reservation);
    expect(query.mock.calls[2][1]).toEqual(["2026-12-23", "20:00"]);
    expect(query.mock.calls[4][1]).toEqual([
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
    expect(hashCancelToken(token)).toBe(query.mock.calls[4][1][8]);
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
    emailHas(0);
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
    emailHas(0);
    query.mockResolvedValue({ rows: [] });
    const response = await POST(request("POST", { body: online }));

    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toContain("time");
    expect(query).toHaveBeenCalledTimes(3);
  });

  it("tries another reference when one is already used", async () => {
    emailHas(0);
    query
      .mockResolvedValueOnce({ rows: [{ id: 14, seats: 10 }] })
      .mockResolvedValueOnce({ rows: [] }) // no bookings yet
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [reservation] });
    const response = await POST(request("POST", { body: online }));

    expect(response.status).toBe(201);
    expect(query.mock.calls[5][1][0]).not.toBe(query.mock.calls[4][1][0]);
  });

  it("refuses a 4th upcoming booking for one email", async () => {
    emailHas(3);
    const body = { ...online, email: "Ada@Example.com" };
    const response = await POST(request("POST", { body }));

    expect(response.status).toBe(429);
    expect((await response.json()).error.code).toBe("TOO_MANY_BOOKINGS");
    // The lock comes first, then only the bookings from today on in Paris.
    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[0][0]).toContain("pg_advisory_xact_lock");
    expect(query.mock.calls[0][1]).toEqual(["ada@example.com"]);
    expect(query.mock.calls[1][0]).toContain("status = 'booked'");
    expect(query.mock.calls[1][1]).toEqual(["ada@example.com", "2026-12-23"]);
    expect(mailer.sendConfirmation).not.toHaveBeenCalled();
  });

  it("refuses an 11th online booking in an hour from one address", async () => {
    const address = "203.0.113.7";
    // An hour later, it is already the 24th in Paris.
    const later = { ...online, date: "2026-12-24" };
    const book = async (body: unknown = later, signedIn = false) => {
      query.mockReset();
      if (!signedIn) emailHas(0);
      slotExists();
      return (await POST(request("POST", { body, address, signedIn }))).status;
    };
    // A booking that is refused doesn't count.
    emailHas(3);
    await POST(request("POST", { body: online, address }));

    for (let count = 0; count < 10; count++) expect(await book()).toBe(201);
    expect(await book()).toBe(429);
    expect(query).not.toHaveBeenCalled();
    // Staff can still book for guests who call.
    expect(await book({ ...later, source: "phone" }, true)).toBe(201);

    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(await book()).toBe(201);
  });

  it("refuses a request from another site", async () => {
    const response = await POST(
      request("POST", { body: online, origin: "https://evil.example" }),
    );
    expect(response.status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });
});
