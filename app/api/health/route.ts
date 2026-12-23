import { ApiError, apiRoute } from "@/lib/api";
import { getPool } from "@/lib/db";

const TIMEOUT_MS = 3000;

/** Rejects if the database fails to answer in time, even while connecting. */
async function pingDatabase(): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(new Error(`No answer from the database in ${TIMEOUT_MS} ms`)),
      TIMEOUT_MS,
    );
  });
  try {
    await Promise.race([getPool().query("SELECT 1"), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** For monitoring: says whether the app and its database respond. */
export const GET = apiRoute(async () => {
  try {
    await pingDatabase();
  } catch (error) {
    // The cause stays in the log: this route is public.
    console.error("Health check:", error);
    throw new ApiError(
      503,
      "DATABASE_UNAVAILABLE",
      "The database is not responding",
    );
  }
  return Response.json(
    { status: "ok" },
    { headers: { "Cache-Control": "no-store" } },
  );
});
