import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readSessionToken, SESSION_COOKIE } from "./session";

/** For server components: the signed-in member's id, or null. */
export async function getSessionUserId(): Promise<number | null> {
  return readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/**
 * Call it first in every `/dashboard` page: visitors who are not signed in go
 * to `/login`. A layout can't do it, as it doesn't re-render on navigation.
 */
export async function requireStaffPage(): Promise<number> {
  const userId = await getSessionUserId();
  if (userId === null) redirect("/login");
  return userId;
}
