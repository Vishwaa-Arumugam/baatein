import { createParentInput, updateParentInput } from "@baatein/contracts";
import { Hono } from "hono";
import { validateIdParam, validateJson } from "../../core/validation.js";
import type { AppEnv, AuthMiddleware } from "../../middleware/auth.js";
import { toParentDto } from "./dto.js";
import type { ParentsService } from "./service.js";

export function parentsRoutes(parents: ParentsService, auth: AuthMiddleware) {
  return new Hono<AppEnv>()
    .use(auth)
    .post("/", validateJson(createParentInput), async (c) => {
      const parent = await parents.add(c.get("user").id, c.req.valid("json"));
      return c.json(toParentDto(parent), 201);
    })
    .get("/", async (c) => {
      const list = await parents.list(c.get("user").id);
      return c.json(list.map(toParentDto));
    })
    .get("/:id", validateIdParam("Parent"), async (c) => {
      const parent = await parents.get(c.get("user").id, c.req.valid("param").id);
      return c.json(toParentDto(parent));
    })
    .patch("/:id", validateIdParam("Parent"), validateJson(updateParentInput), async (c) => {
      const parent = await parents.update(c.get("user").id, c.req.valid("param").id, c.req.valid("json"));
      return c.json(toParentDto(parent));
    })
    .delete("/:id", validateIdParam("Parent"), async (c) => {
      await parents.remove(c.get("user").id, c.req.valid("param").id);
      return c.body(null, 204);
    });
}
