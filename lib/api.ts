import type { NextRequest } from "next/server";

/** An error the client may see: a stable code and a readable message. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function invalidInput(message: string): ApiError {
  return new ApiError(400, "INVALID_INPUT", message);
}

/** The largest PostgreSQL `integer`, the type of every id. */
export const MAX_ID = 2 ** 31 - 1;

/** Reads an id from the URL. */
export function parseId(value: string): number {
  if (!/^[1-9]\d{0,9}$/.test(value) || Number(value) > MAX_ID) {
    throw invalidInput("id must be a positive whole number");
  }
  return Number(value);
}

function errorResponse({ status, code, message }: ApiError): Response {
  return Response.json({ error: { code, message } }, { status });
}

// Browsers send Origin with every request that changes data. Requests without
// it don't come from another site's page.
function assertSameOrigin(request: NextRequest): void {
  if (request.method === "GET" || request.method === "HEAD") return;
  const origin = request.headers.get("origin");
  if (origin === null) return;
  const host = request.headers.get("host");
  if (!URL.canParse(origin) || new URL(origin).host !== host) {
    throw new ApiError(
      403,
      "FORBIDDEN_ORIGIN",
      "This request must come from the site itself",
    );
  }
}

/** Wraps a route: refuses cross-site changes and turns errors into JSON. */
export function apiRoute<Args extends unknown[]>(
  handler: (request: NextRequest, ...args: Args) => Promise<Response>,
): (request: NextRequest, ...args: Args) => Promise<Response> {
  return async (request, ...args) => {
    try {
      assertSameOrigin(request);
      return await handler(request, ...args);
    } catch (error) {
      if (error instanceof ApiError) return errorResponse(error);
      console.error(`${request.method} ${request.nextUrl.pathname}:`, error);
      return errorResponse(
        new ApiError(500, "INTERNAL_ERROR", "Something went wrong"),
      );
    }
  };
}

/** Reads a JSON object and refuses any field that isn't in `fields`. */
export async function readBody<Field extends string>(
  request: NextRequest,
  fields: readonly Field[],
): Promise<Partial<Record<Field, unknown>>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw invalidInput("The body must be valid JSON");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw invalidInput("The body must be a JSON object");
  }
  const unknownField = Object.keys(body).find(
    (key) => !(fields as readonly string[]).includes(key),
  );
  if (unknownField !== undefined) {
    throw invalidInput(`Unknown field: ${unknownField}`);
  }
  return body;
}
