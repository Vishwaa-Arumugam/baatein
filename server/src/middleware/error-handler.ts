import type { ApiErrorBody } from "@baatein/contracts";
import type { ErrorHandler, NotFoundHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import { AppError } from "../core/errors.js";
import { ProviderUnavailableError } from "../ports/language.js";

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof AppError) return c.json(err.toBody(), err.status);
  if (err instanceof ProviderUnavailableError) {
    console.warn(err.message);
    return c.json({ error: { code: "unavailable", message: err.message } } satisfies ApiErrorBody, 503);
  }
  // Hono throws this for things like a body that isn't valid JSON.
  if (err instanceof HTTPException && err.status === 400) {
    return c.json({ error: { code: "validation_failed", message: err.message } } satisfies ApiErrorBody, 400);
  }
  console.error(err);
  return c.json({ error: { code: "internal", message: "Something went wrong on the server" } } satisfies ApiErrorBody, 500);
};

export const notFoundHandler: NotFoundHandler = (c) =>
  c.json({ error: { code: "not_found", message: `No route for ${c.req.method} ${c.req.path}` } } satisfies ApiErrorBody, 404);
