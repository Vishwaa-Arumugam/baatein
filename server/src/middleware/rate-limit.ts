import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { AppError } from "../core/errors.js";

/**
 * A simple per-visitor limit for routes that spend Sarvam credits, so a public live link
 * can't be used to drain them. Counts reset every `windowMs`. Kept in memory: fine for one server.
 */
export function limitPerVisitor(name: string, max: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return createMiddleware(async (c, next) => {
    const key = `${name}:${visitorId(c)}`;
    const now = Date.now();

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    if (entry.count > max) {
      const minutes = Math.ceil((entry.resetAt - now) / 60000);
      throw new AppError(429, "rate_limited", `That's a lot for one go. Try again in ${minutes} min.`);
    }
    await next();
  });
}

/** Behind a tunnel or host, the real visitor's address is in a header. */
function visitorId(c: Context): string {
  const forwarded = c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0];
  if (forwarded) return forwarded.trim();
  try {
    return getConnInfo(c).remote.address ?? "unknown";
  } catch {
    return "unknown";
  }
}
