import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "@/lib/session";
import { GET } from "./route";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const HEADER = "Time,Party size,Name,Email,Phone\r\n";

const booking = {
  time: "20:00",
  partySize: 2,
  name: "Zoé",
  email: "zoe@example.com",
  phone: "+33 1 99 00 12 34",
};

function get(search: string, { signedIn = true } = {}) {
  const headers = new Headers();
  if (signedIn) headers.set("cookie", `session=${createSessionToken(1)}`);
  return GET(
    new NextRequest(`http://localhost:3000/api/reservations/export${search}`, {
      headers,
    }),
  );
}

beforeEach(() => {
  query.mockReset();
  vi.stubEnv("SESSION_SECRET", "a".repeat(32));
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GET /api/reservations/export", () => {
  it("returns the day's bookings as a CSV file, without cancelled ones", async () => {
    query.mockResolvedValue({
      rows: [booking, { ...booking, time: "20:30", email: null }],
    });
    const response = await get("?date=2026-12-23");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/csv; charset=utf-8",
    );
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="bookings-2026-12-23.csv"',
    );
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(bytes)).toBe(
      `${HEADER}20:00,2,Zoé,zoe@example.com,+33 1 99 00 12 34\r\n` +
        "20:30,2,Zoé,,+33 1 99 00 12 34\r\n",
    );
    expect(query.mock.calls[0][0]).toContain("status <> 'cancelled'");
    expect(query.mock.calls[0][1]).toEqual(["2026-12-23"]);
  });

  it("returns only the header on a day without bookings", async () => {
    query.mockResolvedValue({ rows: [] });
    expect(await (await get("?date=2026-12-23")).text()).toBe(HEADER);
  });

  it.each([
    ['Ada "Al", Jr', '"Ada ""Al"", Jr"'],
    ["Ada\nLovelace", '"Ada\nLovelace"'],
    ["=1+1", "'=1+1"],
    ['=HYPERLINK("x","y")', `"'=HYPERLINK(""x"",""y"")"`],
    ["@SUM(A1)", "'@SUM(A1)"],
    ["x;=A1;", "x;'=A1;"],
    ["x; =A1", "x;' =A1"],
    ['x;"=A1;', `"x;'""=A1;"`],
    ["x,=A1", `"x,'=A1"`],
    ["Al; Jean-Luc", "Al; Jean-Luc"],
  ])("writes the name %j safely", async (name, written) => {
    query.mockResolvedValue({ rows: [{ ...booking, name }] });
    expect(await (await get("?date=2026-12-23")).text()).toBe(
      `${HEADER}20:00,2,${written},zoe@example.com,+33 1 99 00 12 34\r\n`,
    );
  });

  it("refuses visitors who are not signed in", async () => {
    const response = await get("?date=2026-12-23", { signedIn: false });
    expect(response.status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });

  it.each(["", "?date=", "?date=2026-02-30", "?date=today"])(
    "refuses the search %j",
    async (search) => {
      const response = await get(search);
      expect(response.status).toBe(400);
      expect((await response.json()).error.message).toContain("date");
      expect(query).not.toHaveBeenCalled();
    },
  );
});
