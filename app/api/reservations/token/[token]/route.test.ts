import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { hashCancelToken } from "@/lib/guest-reservation";
import { POST } from "./cancel/route";
import { GET } from "./route";

const { query, mailer } = vi.hoisted(() => ({
  query: vi.fn(),
  mailer: { sendCancellation: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));
vi.mock("@/lib/mailer", () => mailer);
// Outside a real request, what comes after the answer runs at once.
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (run: () => unknown) => run(),
}));

const TOKEN = "a".repeat(43);
const shown = {
  reference: "ABC234",
  date: "2026-12-23",
  time: "20:00",
  partySize: 2,
  name: "Ada",
  status: "booked",
};
const row = { ...shown, id: 5, email: "ada@example.com", phone: "01 99" };

function call(
  method: "GET" | "POST",
  token = TOKEN,
  origin = "http://localhost:3000",
) {
  const request = new NextRequest(
    `http://localhost:3000/api/reservations/token/${token}`,
    { method, headers: { host: "localhost:3000", origin } },
  );
  const context = { params: Promise.resolve({ token }) };
  return method === "GET" ? GET(request, context) : POST(request, context);
}

beforeEach(() => {
  query.mockReset().mockResolvedValue({ rows: [] });
  mailer.sendCancellation.mockReset();
  // Still the 23rd in Paris, only just.
  vi.useFakeTimers({ now: new Date("2026-12-23T22:30:00Z") });
});

afterEach(() => vi.useRealTimers());

it.each([
  ["today", {}, true],
  ["after its day", { date: "2026-12-22" }, false],
  ["cancelled", { status: "cancelled" }, false],
  ["arrived", { status: "arrived" }, false],
])("shows a booking, %s, without contact details", async (_, change, can) => {
  query.mockResolvedValue({ rows: [{ ...row, ...change }] });
  const response = await call("GET");

  expect(await response.json()).toEqual({
    ...shown,
    ...change,
    cancellable: can,
  });
  // Looking never changes anything, and only the hash is searched.
  expect(query).toHaveBeenCalledOnce();
  expect(query.mock.calls[0][0]).toMatch(/^SELECT/);
  expect(query.mock.calls[0][1]).toEqual([hashCancelToken(TOKEN)]);
});

it("cancels a booking and emails the guest", async () => {
  const cancelled = { ...row, status: "cancelled" };
  query.mockResolvedValue({ rows: [cancelled] });
  const response = await call("POST");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    ...shown,
    status: "cancelled",
    cancellable: false,
  });
  expect(query.mock.calls[0][1]).toEqual([
    hashCancelToken(TOKEN),
    "2026-12-23",
  ]);
  expect(mailer.sendCancellation).toHaveBeenCalledExactlyOnceWith(cancelled);
});

it("refuses to cancel twice, or too late", async () => {
  query
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{ ...row, status: "cancelled" }] });
  const response = await call("POST");
  expect(response.status).toBe(409);
  expect(mailer.sendCancellation).not.toHaveBeenCalled();
});

it.each([
  ["GET", TOKEN],
  ["POST", TOKEN],
  ["GET", "short"],
  ["POST", "short"],
] as const)(
  "answers 404 to %s with an unknown token",
  async (method, token) => {
    const response = await call(method, token);
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("RESERVATION_NOT_FOUND");
  },
);

it("refuses to cancel from another site", async () => {
  const response = await call("POST", TOKEN, "https://evil.example");
  expect(response.status).toBe(403);
  expect(query).not.toHaveBeenCalled();
});
