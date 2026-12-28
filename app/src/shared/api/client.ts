import type { ApiErrorBody } from "@baatein/contracts";
import { API_URL } from "./baseUrl";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** True when the server rejected specific form fields (they're in `error.fields`). */
export function isValidationError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 400;
}

/** A message that's safe to show the user for any error. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong";
}

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

/** Called by the session so every request carries the login token. */
export function setAuthToken(token: string | null) {
  authToken = token;
}

/** Called when the server says the token is no longer valid. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

type Options = { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown };

/** Calls the Baatein API and returns the JSON reply, or throws an ApiError. */
export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const response = await send(path, options);
  if (response.status === 204) return undefined as T;

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw toApiError(response.status, data);
  // Something answered, but not the Baatein server (e.g. a web page instead of JSON).
  if (data === null) {
    throw new ApiError(response.status, "unknown", `${API_URL} didn't answer like the Baatein server. Is it the right address?`);
  }
  return data as T;
}

async function send(path: string, { method = "GET", body }: Options): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  let requestBody: BodyInit | undefined;
  if (body instanceof FormData) {
    // Uploads: fetch sets the multipart Content-Type (with its boundary) itself.
    requestBody = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  try {
    return await fetch(`${API_URL}${path}`, { method, headers, body: requestBody });
  } catch (error) {
    // Keep the real reason: not every fetch failure is a Wi-Fi problem.
    console.warn(`Request to ${path} failed:`, error);
    const hint = "Is it running, and are you on the same Wi-Fi?";
    throw new ApiError(0, "network", `Can't reach the server at ${API_URL}. ${hint} (${errorMessage(error)})`);
  }
}

function toApiError(status: number, data: unknown): ApiError {
  if (status === 401 && authToken && onUnauthorized) onUnauthorized();

  const error = (data as ApiErrorBody | null)?.error;
  if (!error) return new ApiError(status, "unknown", `Request failed (${status})`);
  return new ApiError(status, error.code, error.message, error.fields);
}
