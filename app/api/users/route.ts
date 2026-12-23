import { ApiError, apiRoute, readBody } from "@/lib/api";
import { getPool } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { requireUserId } from "@/lib/session";
import {
  parseEmail,
  parseName,
  parseNewPassword,
  USER_COLUMNS,
  type User,
} from "@/lib/users";

const UNIQUE_VIOLATION = "23505";

export const GET = apiRoute(async (request) => {
  requireUserId(request);
  const { rows } = await getPool().query<User>(
    `SELECT ${USER_COLUMNS} FROM users ORDER BY name, id`,
  );
  return Response.json(rows);
});

export const POST = apiRoute(async (request) => {
  requireUserId(request);
  const body = await readBody(request, ["name", "email", "password"]);
  const name = parseName(body.name);
  const email = parseEmail(body.email);
  const passwordHash = await hashPassword(
    parseNewPassword(body.password, "password"),
  );

  try {
    const { rows } = await getPool().query<User>(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${USER_COLUMNS}`,
      [name, email, passwordHash],
    );
    return Response.json(rows[0], { status: 201 });
  } catch (error) {
    if ((error as { code?: unknown }).code === UNIQUE_VIOLATION) {
      throw new ApiError(
        409,
        "EMAIL_TAKEN",
        "A member already uses this email",
      );
    }
    throw error;
  }
});
