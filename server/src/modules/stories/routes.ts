import { Hono } from "hono";
import { validateIdParam } from "../../core/validation.js";
import type { AppEnv, AuthMiddleware } from "../../middleware/auth.js";
import { toStoryDto } from "./dto.js";
import type { StoriesService } from "./service.js";

/** Mounted at /parents: GET /parents/:id/stories. */
export function storiesRoutes(stories: StoriesService, auth: AuthMiddleware) {
  return new Hono<AppEnv>()
    .use(auth)
    .get("/:id/stories", validateIdParam("Parent"), async (c) => {
      const list = await stories.list(c.get("user"), c.req.valid("param").id);
      return c.json(list.map(toStoryDto));
    });
}
