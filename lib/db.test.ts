import { afterEach, beforeEach, expect, it, vi } from "vitest";

const { Pool, setTypeParser } = vi.hoisted(() => ({
  Pool: vi.fn(
    class {
      on = vi.fn();
    },
  ),
  setTypeParser: vi.fn(),
}));

vi.mock("pg", () => ({
  Pool,
  types: { builtins: { DATE: 1082 }, setTypeParser },
}));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  delete (globalThis as { tabletimePool?: unknown }).tabletimePool;
});

afterEach(() => vi.unstubAllEnvs());

it("creates one pool from DATABASE_URL and reuses it", async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://test-double/db");
  const { getPool } = await import("./db");

  expect(Pool).not.toHaveBeenCalled();
  expect(getPool()).toBe(getPool());
  expect(Pool).toHaveBeenCalledOnce();
  expect(Pool).toHaveBeenCalledWith({
    connectionString: "postgresql://test-double/db",
  });
});

it("fails clearly without DATABASE_URL", async () => {
  vi.stubEnv("DATABASE_URL", "");
  const { getPool } = await import("./db");

  expect(() => getPool()).toThrow("DATABASE_URL is not set");
});

it("reads date columns as text", async () => {
  await import("./db");

  const [oid, parse] = setTypeParser.mock.calls[0];
  expect(oid).toBe(1082);
  expect(parse("2026-12-23")).toBe("2026-12-23");
});
