import { createMiddleware } from "hono/factory";
import { unauthorized } from "../core/errors.js";
import type { User } from "../domain/models.js";
import type { UsersService } from "../modules/users/service.js";

export type AppEnv = { Variables: { user: User } };

/** Reads "Authorization: Bearer <token>" and puts the matching user on the request. */
export const requireUser = (users: UsersService) =>
  createMiddleware<AppEnv>(async (c, next) => {
    // Several route groups share the /parents prefix; only look the user up once per request.
    if (c.get("user")) return next();
    const token = c.req.header("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    const user = token ? await users.authenticate(token) : null;
    if (!user) throw unauthorized();
    c.set("user", user);
    await next();
  });

export type AuthMiddleware = ReturnType<typeof requireUser>;
