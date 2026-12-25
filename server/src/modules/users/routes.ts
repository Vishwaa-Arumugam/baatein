import { createUserInput, updateMeInput, type CreateUserResponse } from "@baatein/contracts";
import { Hono } from "hono";
import { validateJson } from "../../core/validation.js";
import type { AppEnv, AuthMiddleware } from "../../middleware/auth.js";
import { toUserDto } from "./dto.js";
import type { UsersService } from "./service.js";

export function usersRoutes(users: UsersService, auth: AuthMiddleware) {
  return new Hono<AppEnv>()
    .post("/users", validateJson(createUserInput), async (c) => {
      const { user, token } = await users.register(c.req.valid("json"));
      return c.json({ user: toUserDto(user), token } satisfies CreateUserResponse, 201);
    })
    .get("/me", auth, (c) => c.json(toUserDto(c.get("user"))))
    .patch("/me", auth, validateJson(updateMeInput), async (c) => {
      const user = await users.updateProfile(c.get("user"), c.req.valid("json"));
      return c.json(toUserDto(user));
    });
}
