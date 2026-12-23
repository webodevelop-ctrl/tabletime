import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { ApiError } from "./api";

export const SESSION_COOKIE = "session";
export const SESSION_SECONDS = 12 * 60 * 60;

function sign(payload: string): Buffer {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must have at least 32 characters");
  }
  return createHmac("sha256", secret).update(payload).digest();
}

/** The value of the session cookie: a payload and its signature. */
export function createSessionToken(userId: number): string {
  const expiresAt = Date.now() + SESSION_SECONDS * 1000;
  const payload = Buffer.from(JSON.stringify({ userId, expiresAt })).toString(
    "base64url",
  );
  return `${payload}.${sign(payload).toString("base64url")}`;
}

/** Returns the member's id if the cookie is valid and still running. */
export function readSessionToken(token: string | undefined): number | null {
  const [payload, signature, ...rest] = token?.split(".") ?? [];
  if (!payload || !signature || rest.length > 0) return null;

  const expected = sign(payload);
  const received = Buffer.from(signature, "base64url");
  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  ) {
    return null;
  }
  // The signature proves that createSessionToken wrote this payload.
  const session = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
    userId: number;
    expiresAt: number;
  };
  return session.expiresAt > Date.now() ? session.userId : null;
}

/** For API routes: returns the signed-in member's id, or throws a 401. */
export function requireUserId(request: NextRequest): number {
  const userId = readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (userId === null) throw notSignedIn();
  return userId;
}

export function notSignedIn(): ApiError {
  return new ApiError(401, "NOT_SIGNED_IN", "Sign in to continue");
}
