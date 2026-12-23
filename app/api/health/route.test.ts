import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("@/lib/db", () => ({ getPool: () => ({ query }) }));

const request = () => new NextRequest("http://localhost:3000/api/health");

const unavailable = {
  error: {
    code: "DATABASE_UNAVAILABLE",
    message: "The database is not responding",
  },
};

beforeEach(() => {
  query.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("GET /api/health", () => {
  it("answers 200 without an account when the database responds", async () => {
    query.mockResolvedValue({ rows: [{ "?column?": 1 }] });
    const response = await GET(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
    expect(query).toHaveBeenCalledOnce();
  });

  it("answers 503 when the database fails, without giving the cause", async () => {
    const cause = new Error("connect ECONNREFUSED 10.0.0.5:5432");
    query.mockRejectedValue(cause);
    const response = await GET(request());

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual(unavailable);
    expect(console.error).toHaveBeenCalledWith("Health check:", cause);
  });

  it("answers 503 when the database doesn't answer in time", async () => {
    vi.useFakeTimers();
    query.mockReturnValue(new Promise(() => {}));
    const pending = GET(request());
    await vi.advanceTimersByTimeAsync(3000);
    const response = await pending;

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual(unavailable);
  });
});
