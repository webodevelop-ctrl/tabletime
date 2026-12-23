import { Pool, types, type PoolClient } from "pg";

// Return `date` columns as "YYYY-MM-DD" text: a Date object would shift days.
types.setTypeParser(types.builtins.DATE, (value) => value);

// Kept on globalThis so hot reload in development doesn't open a new pool.
const store = globalThis as typeof globalThis & { tabletimePool?: Pool };

/** The app's only pool, created on first use so a build needs no database. */
export function getPool(): Pool {
  if (!store.tabletimePool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    const pool = new Pool({ connectionString });
    // Without a listener, an error on an idle connection ends the process.
    pool.on("error", (error) => console.error("Idle database client:", error));
    store.tabletimePool = pool;
  }
  return store.tabletimePool;
}

/** Runs `run` in one transaction: an error undoes everything it wrote. */
export async function withTransaction<T>(
  run: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  // The pool only listens to idle clients: without this, losing the connection
  // here would end the process.
  const onError = (error: Error) =>
    console.error("Database client in a transaction:", error);
  client.on("error", onError);
  let broken = false;
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    // A client that can't roll back must not return to the pool.
    await client.query("ROLLBACK").catch(() => (broken = true));
    throw error;
  } finally {
    client.off("error", onError);
    client.release(broken);
  }
}
