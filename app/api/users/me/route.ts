import { apiRoute, invalidInput, readBody } from "@/lib/api";
import { getPool } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { notSignedIn, requireUserId } from "@/lib/session";
import { parseNewPassword, USER_COLUMNS, type User } from "@/lib/users";

export const PATCH = apiRoute(async (request) => {
  const userId = requireUserId(request);
  const body = await readBody(request, ["currentPassword", "newPassword"]);
  const { currentPassword } = body;
  if (typeof currentPassword !== "string" || currentPassword.length > 128) {
    throw invalidInput("currentPassword must be your current password");
  }
  const newPassword = parseNewPassword(body.newPassword, "newPassword");

  const pool = getPool();
  const found = await pool.query<{ passwordHash: string }>(
    `SELECT password_hash AS "passwordHash" FROM users WHERE id = $1`,
    [userId],
  );
  if (!found.rows[0]) throw notSignedIn();
  if (!(await verifyPassword(currentPassword, found.rows[0].passwordHash))) {
    throw invalidInput("currentPassword is not correct");
  }

  const { rows } = await pool.query<User>(
    `UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING ${USER_COLUMNS}`,
    [await hashPassword(newPassword), userId],
  );
  if (!rows[0]) throw notSignedIn();
  return Response.json(rows[0]);
});
