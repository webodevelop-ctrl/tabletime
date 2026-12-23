import type { NextRequest } from "next/server";
import { ApiError } from "./api";

type Uses = Map<string, number[]>;

// Kept on globalThis so hot reload in development doesn't forget the counts.
const store = globalThis as typeof globalThis & {
  tabletimeLimits?: Map<string, Uses>;
};

/**
 * Allows `max` uses per key in any period of `windowMs`. The counts live in
 * this process: a restart clears them, and several instances don't share them.
 */
export function createLimit(
  name: string,
  {
    max,
    windowMs,
    message,
  }: { max: number; windowMs: number; message: string },
) {
  const limits = (store.tabletimeLimits ??= new Map());
  const uses: Uses = limits.get(name) ?? new Map();
  limits.set(name, uses);
  let nextCleanup = 0;

  const recent = (key: string, now: number) =>
    (uses.get(key) ?? []).filter((time) => time > now - windowMs);

  return {
    /**
     * Counts one use, or throws a 429. Call it before any `await` on the work
     * it protects, so simultaneous requests can't all pass. Returns a function
     * that takes the use back.
     */
    use(key: string): () => void {
      const now = Date.now();
      if (now >= nextCleanup) {
        nextCleanup = now + windowMs;
        for (const old of uses.keys()) {
          if (recent(old, now).length === 0) uses.delete(old);
        }
      }

      const times = recent(key, now);
      if (times.length >= max) {
        throw new ApiError(429, "TOO_MANY_REQUESTS", message);
      }
      uses.set(key, [...times, now]);

      return () => {
        const left = uses.get(key) ?? [];
        const index = left.indexOf(now);
        if (index !== -1) uses.set(key, left.toSpliced(index, 1));
      };
    },
  };
}

/** The four groups of an IPv6 address that name its network. */
function ipv6Network(address: string): string {
  const [start, end] = address.split("::");
  const groups = start ? start.split(":") : [];
  if (end !== undefined) {
    const after = end ? end.split(":") : [];
    while (groups.length + after.length < 8) groups.push("0");
    groups.push(...after);
  }
  return groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, "").toLowerCase())
    .join(":");
}

/**
 * The address to count a visitor by. Only the last one in X-Forwarded-For is
 * used: our proxy adds it, while a visitor can write the others. Next.js fills
 * the header from the connection when it is missing. One IPv6 customer has a
 * whole /64 network, so it counts as one address.
 */
export function clientAddress(request: NextRequest): string {
  const last = request.headers.get("x-forwarded-for")?.split(",").at(-1);
  const address = last?.trim().replace(/^::ffff:(?=\d+\.)/i, "") || "unknown";
  return address.includes(":") ? ipv6Network(address) : address;
}
