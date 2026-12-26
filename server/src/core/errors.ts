import type { ApiErrorBody } from "@baatein/contracts";

type ErrorCode = ApiErrorBody["error"]["code"];

/** An error we expect and turn into a clean JSON response, e.g. 404 or 400. */
export class AppError extends Error {
  constructor(
    readonly status: 400 | 401 | 404 | 429 | 500 | 503,
    readonly code: ErrorCode,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }

  toBody(): ApiErrorBody {
    return { error: { code: this.code, message: this.message, ...(this.fields && { fields: this.fields }) } };
  }
}

export const notFound = (what: string) => new AppError(404, "not_found", `${what} not found`);
export const unauthorized = () => new AppError(401, "unauthorized", "Missing or invalid login token");
export const validationFailed = (fields: Record<string, string>) =>
  new AppError(400, "validation_failed", "Some fields need fixing", fields);
