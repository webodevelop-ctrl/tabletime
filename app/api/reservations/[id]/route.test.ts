import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { today } from "@/lib/dates";
import { createSessionToken } from "@/lib/session";
import { PATCH } from "./route";

const { query, mailer } = vi.hoisted(() => ({
  query: vi.fn(),
  mailer: { sendCancellation: vi.fn() },
}));
vi.mock("@/lib/mailer", () => mailer);
// Outside a real request, what comes after the answer runs at once.
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (run: () => unknown) => run(),
}));

vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

function patch(
  id: string,
  body: unknown,
  { signedIn = true, origin = "http://localhost:3000" } = {},
) {
  const headers = new Headers({ host: "localhost:3000", origin });
  if (signedIn) headers.set("cookie", `session=${createSessionToken(1)}`);
  const request = new NextRequest(
    `http://localhost:3000/api/reservations/${id}`,
    { method: "PATCH", headers, body: JSON.stringify(body) },
  );
  return PATCH(request, { params: Promise.resolve({ id }) });
}

beforeEach(() => {
  query.mockReset();
  mailer.sendCancellation.mockReset();
  vi.stubEnv("SESSION_SECRET", "a".repeat(32));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

// The table in SPEC.md: what each status can follow.
it.each([
  ["cancelled", ["booked"]],
  ["arrived", ["booked", "arrived", "no_show"]],
  ["no_show", ["booked", "arrived", "no_show"]],
  ["booked", ["arrived", "no_show"]],
])("changes the status to %s, only from %j", async (status, previous) => {
  query.mockResolvedValue({ rows: [{ id: 5, status }] });
  const response = await patch("5", { status });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ id: 5, status });
  // Arrived and No-show are limited to bookings up to today.
  const lastDay = ["arrived", "no_show"].includes(status) ? today() : null;
  expect(query.mock.calls[0][1]).toEqual([5, status, previous, lastDay]);
  expect(mailer.sendCancellation).toHaveBeenCalledTimes(
    status === "cancelled" ? 1 : 0,
  );
});

it("refuses a change that isn't allowed", async () => {
  query
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{ status: "cancelled" }] });
  const response = await patch("5", { status: "arrived" });

  expect(response.status).toBe(409);
  const { error } = await response.json();
  expect(error.code).toBe("STATUS_CHANGE_NOT_ALLOWED");
  expect(error.message).toContain("from cancelled to arrived");
});

it("refuses to mark a booking for tomorrow as arrived", async () => {
  // Still the 23rd in Paris, only just.
  vi.useFakeTimers({ now: new Date("2026-12-23T22:30:00Z") });
  const booking = { id: 5, date: "2026-12-24", status: "booked" };
  // Like the database: an update limited to today's bookings finds no row.
  query.mockImplementation(async (sql: string, values: unknown[]) => {
    if (!sql.startsWith("UPDATE")) return { rows: [booking] };
    if (values.includes("2026-12-23")) return { rows: [] };
    return { rows: [{ ...booking, status: values[1] }] };
  });
  const response = await patch("5", { status: "arrived" });

  expect(response.status).toBe(409);
  expect((await response.json()).error.code).toBe("STATUS_CHANGE_NOT_ALLOWED");
});

it("returns 404 when the reservation doesn't exist", async () => {
  query.mockResolvedValue({ rows: [] });
  const response = await patch("99", { status: "arrived" });

  expect(response.status).toBe(404);
  expect((await response.json()).error.code).toBe("RESERVATION_NOT_FOUND");
});

it.each([
  ["id", "abc", { status: "arrived" }],
  ["id", "0", { status: "arrived" }],
  ["id", "2147483648", { status: "arrived" }],
  ["status", "5", {}],
  ["status", "5", { status: "toString" }],
  ["name", "5", { status: "arrived", name: "Ada" }],
])("refuses an invalid %s", async (field, id, body) => {
  const response = await patch(id, body);

  expect(response.status).toBe(400);
  expect((await response.json()).error.message).toContain(field);
  expect(query).not.toHaveBeenCalled();
});

it.each([
  [401, { signedIn: false }],
  [403, { origin: "https://evil.example" }],
])("returns %i when the sender isn't allowed", async (status, options) => {
  const response = await patch("5", { status: "arrived" }, options);
  expect(response.status).toBe(status);
  expect(query).not.toHaveBeenCalled();
});
