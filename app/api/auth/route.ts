import { NextResponse } from "next/server";
import { ApiError, apiRoute, invalidInput, readBody } from "@/lib/api";
import { getPool } from "@/lib/db";
import { NO_ACCOUNT_HASH, verifyPassword } from "@/lib/password";
import { clientAddress, createLimit } from "@/lib/rate-limit";
import {
  createSessionToken,
  requireUserId,
  SESSION_COOKIE,
  SESSION_SECONDS,
} from "@/lib/session";
import { parseEmail, USER_COLUMNS, type User } from "@/lib/users";

const WINDOW = {
  windowMs: 15 * 60 * 1000,
  message: "Too many failed sign-ins. Try again in 15 minutes.",
};
const failuresByAddress = createLimit("sign-in-address", {
  max: 10,
  ...WINDOW,
});
// For guesses spread over many addresses. Higher, because anyone can use it up
// to keep a member from signing in.
const failuresByEmail = createLimit("sign-in-email", { max: 20, ...WINDOW });

function setSessionCookie(
  response: NextResponse,
  value: string,
  maxAge: number,
): void {
  response.cookies.set(SESSION_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}

export const POST = apiRoute(async (request) => {
  const body = await readBody(request, ["email", "password"]);
  const email = parseEmail(body.email);
  const { password } = body;
  if (typeof password !== "string" || !password || password.length > 128) {
    throw invalidInput("password must be 1 to 128 characters");
  }

  const { rows } = await getPool().query<User & { passwordHash: string }>(
    `SELECT ${USER_COLUMNS}, password_hash AS "passwordHash" FROM users WHERE email = $1`,
    [email],
  );
  const found = rows[0];
  // Every attempt counts before the slow check, so simultaneous guesses can't
  // all pass. An unknown email counts too: the answer doesn't reveal accounts.
  const takeBack = [
    failuresByAddress.use(clientAddress(request)),
    failuresByEmail.use(email),
  ];
  const matches = await verifyPassword(
    password,
    found?.passwordHash ?? NO_ACCOUNT_HASH,
  );
  if (!found || !matches) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "The email or password is not correct",
    );
  }

  // Only failures count.
  for (const undo of takeBack) undo();

  const { id, name, createdAt } = found;
  const response = NextResponse.json({ id, name, email, createdAt });
  setSessionCookie(response, createSessionToken(id), SESSION_SECONDS);
  return response;
});

export const DELETE = apiRoute(async (request) => {
  requireUserId(request);
  const response = new NextResponse(null, { status: 204 });
  setSessionCookie(response, "", 0);
  return response;
});
