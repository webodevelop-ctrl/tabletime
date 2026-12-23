import { Pool, types } from "pg";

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
