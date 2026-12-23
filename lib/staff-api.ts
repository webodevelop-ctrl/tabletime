/** A request that failed, with a message to show. Status 0: no answer. */
export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const TIMEOUT_MS = 10_000;
const UNKNOWN = "Something went wrong. Please try again.";

/** Calls the API from the browser. Throws a RequestError if it fails. */
export async function request<T>(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" = "GET",
  body?: unknown,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
    if (response.ok) return (await response.json()) as T;
  } catch {
    throw new RequestError(
      0,
      method === "GET"
        ? "The server can’t be reached. Check the connection and try again."
        : "No answer from the server, so this may or may not be saved. Check before you try again.",
    );
  }

  const answer = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  throw new RequestError(
    response.status,
    response.status === 401
      ? "Your session has ended. Sign in again."
      : (response.status < 500 && answer?.error?.message) || UNKNOWN,
  );
}

/** Why a change failed. Without an answer, we can't say it wasn't saved. */
export function failure(error: unknown, start = "Not saved."): string {
  if (!(error instanceof RequestError)) return `${start} ${UNKNOWN}`;
  return error.status === 0 ? error.message : `${start} ${error.message}`;
}

/**
 * Checks a form with the browser's own rules (`required`, `pattern`…), and
 * returns our message for each invalid field. Focuses the first one.
 */
export function checkFields(
  form: HTMLFormElement,
  messages: Record<string, string>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of form.querySelectorAll("input")) {
    const message = messages[field.name];
    if (!message || field.validity.valid || field.name in errors) continue;
    if (Object.keys(errors).length === 0) field.focus();
    errors[field.name] = message;
  }
  return errors;
}
