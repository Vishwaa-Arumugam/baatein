import { createUserInput, updateMeInput, type CreateUserResponse } from "@baatein/contracts";
import { Hono } from "hono";
import { validationFailed } from "../../core/errors.js";
import { readVoiceNote, uploadLimit, type Form } from "../../core/uploads.js";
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
    })
    // Multipart: `consent` must be "true", plus a `voiceNote` of the user reading aloud.
    .post("/me/voice", auth, uploadLimit(), async (c) => {
      const form = (await c.req.parseBody()) as Form;
      if (form.consent !== "true") throw validationFailed({ consent: "Please confirm this is your own voice" });
      const sample = await readVoiceNote(form);
      if (!sample) throw validationFailed({ voiceNote: "Record a short sample first" });
      const user = await users.saveOwnVoice(c.get("user"), sample);
      return c.json(toUserDto(user));
    })
    .delete("/me/voice", auth, async (c) => {
      const user = await users.deleteOwnVoice(c.get("user"));
      return c.json(toUserDto(user));
    });
}
