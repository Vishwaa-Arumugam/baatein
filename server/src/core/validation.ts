import { fieldErrors } from "@baatein/contracts";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { notFound, validationFailed } from "./errors.js";

/** Checks the JSON body against a contracts schema; bad input becomes a 400 listing each field. */
export const validateJson = <T extends z.ZodType>(schema: T) =>
  zValidator("json", schema, (result) => {
    if (!result.success) throw validationFailed(fieldErrors(result.error));
  });

/** A malformed id can't match any row, so treat it as "not found" rather than a database error. */
export const validateIdParam = (what: string) =>
  zValidator("param", z.object({ id: z.uuid() }), (result) => {
    if (!result.success) throw notFound(what);
  });
