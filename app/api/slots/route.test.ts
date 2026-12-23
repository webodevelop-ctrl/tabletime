import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "@/lib/session";
import { GET, PUT } from "./route";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const grid = [
  { id: 1, weekday: 5, time: "19:30", seats: 10 },
  { id: 2, weekday: 5, time: "20:00", seats: 6 },
];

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
  return new NextRequest("http://localhost:3000/api/slots", {
    method,
    headers,
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  query.mockReset();
  vi.stubEnv("SESSION_SECRET", "a".repeat(32));
});

afterEach(() => vi.unstubAllEnvs());

describe("GET /api/slots", () => {
  it.each([[grid], [[]]])("lists the slots", async (rows) => {
    query.mockResolvedValue({ rows });
    const response = await GET(request("GET"));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(rows);
  });

  it("refuses visitors who are not signed in", async () => {
    expect((await GET(request("GET", { signedIn: false }))).status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });
});

describe("PUT /api/slots", () => {
  it("saves the seats, then returns every slot", async () => {
    query
      .mockResolvedValueOnce({ rowCount: 2 })
      .mockResolvedValueOnce({ rows: grid });
    const slots = [
      { id: 2, seats: 6 },
      { id: 1, seats: 0 },
    ];
    const response = await PUT(request("PUT", { body: { slots } }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(grid);
    expect(query.mock.calls[0][1]).toEqual([
      [2, 1],
      [6, 0],
    ]);
  });

  it("returns 404 when a slot doesn't exist", async () => {
    query.mockResolvedValue({ rowCount: 0 });
    const body = { slots: [{ id: 99, seats: 6 }] };
    const response = await PUT(request("PUT", { body }));

    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("SLOT_NOT_FOUND");
    expect(query).toHaveBeenCalledOnce();
  });

  it.each([
    ["slots", {}],
    ["slots", { slots: [] }],
    ["slots", { slots: Array(101).fill({ id: 1, seats: 1 }) }],
    ["slots[0]", { slots: [null] }],
    ["slots[0].id", { slots: [{ seats: 6 }] }],
    ["slots[0].id", { slots: [{ id: 0, seats: 6 }] }],
    ["slots[0].id", { slots: [{ id: 2 ** 31, seats: 6 }] }],
    ["slots[0].seats", { slots: [{ id: 1 }] }],
    ["slots[0].seats", { slots: [{ id: 1, seats: -1 }] }],
    ["slots[0].seats", { slots: [{ id: 1, seats: 1.5 }] }],
    ["slots[0].seats", { slots: [{ id: 1, seats: "6" }] }],
    ["slots[0].seats", { slots: [{ id: 1, seats: 501 }] }],
    ["slots[0].weekday", { slots: [{ id: 1, seats: 6, weekday: 2 }] }],
    [
      "slots[1].id",
      {
        slots: [
          { id: 1, seats: 6 },
          { id: 1, seats: 7 },
        ],
      },
    ],
    ["weekday", { slots: [{ id: 1, seats: 6 }], weekday: 5 }],
  ])("refuses an invalid %s", async (field, body) => {
    const response = await PUT(request("PUT", { body }));

    expect(response.status).toBe(400);
    const { error } = await response.json();
    expect(error.code).toBe("INVALID_INPUT");
    expect(error.message).toContain(field);
    expect(query).not.toHaveBeenCalled();
  });

  it.each([
    [401, { signedIn: false }],
    [403, { origin: "https://evil.example" }],
  ])("returns %i when the sender isn't allowed", async (status, options) => {
    const body = { slots: [{ id: 1, seats: 6 }] };
    const response = await PUT(request("PUT", { body, ...options }));

    expect(response.status).toBe(status);
    expect(query).not.toHaveBeenCalled();
  });
});
