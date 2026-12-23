import { NextResponse } from "next/server";
import { ApiError, apiRoute, invalidInput, readBody } from "@/lib/api";
import { getPool } from "@/lib/db";
import { NO_ACCOUNT_HASH, verifyPassword } from "@/lib/password";
import {
  createSessionToken,
  requireUserId,
  SESSION_COOKIE,
  SESSION_SECONDS,
} from "@/lib/session";
import { parseEmail, USER_COLUMNS, type User } from "@/lib/users";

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
