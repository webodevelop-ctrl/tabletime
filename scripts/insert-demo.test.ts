import { expect, it, vi } from "vitest";
import { seedIfEmpty } from "./insert-demo";

function database({
  empty,
  slotFound = true,
}: {
  empty: boolean;
  slotFound?: boolean;
}) {
  const query = vi.fn(async (sql: string) => ({
    rows: sql.includes("AS empty") ? [{ empty }] : [],
    rowCount: sql.includes("INTO reservations") && !slotFound ? 0 : 1,
  }));
  const client = { query } as unknown as Parameters<typeof seedIfEmpty>[0];
  const statements = () => query.mock.calls.map(([sql]) => sql.trim());
  return { client, statements };
}

it("adds the demo account and bookings to an empty database", async () => {
  const { client, statements } = database({ empty: true });

  expect(await seedIfEmpty(client)).toContain("10 bookings");

  const sql = statements();
  expect(sql.filter((s) => s.startsWith("INSERT INTO users"))).toHaveLength(1);
  expect(
    sql.filter((s) => s.startsWith("INSERT INTO reservations")),
  ).toHaveLength(10);
  expect(sql.at(-1)).toBe("COMMIT");
});

it("writes nothing when the database has data", async () => {
  const { client, statements } = database({ empty: false });

  expect(await seedIfEmpty(client)).toContain("no demo data added");

  expect(statements().join("\n")).not.toMatch(/INSERT|UPDATE|DELETE/);
});

it("undoes everything when a booking can't be added", async () => {
  const { client, statements } = database({ empty: true, slotFound: false });

  await expect(seedIfEmpty(client)).rejects.toThrow("No slot on");

  expect(statements().at(-1)).toBe("ROLLBACK");
});
