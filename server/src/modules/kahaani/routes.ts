import { finishKahaaniInput, type KahaaniResponse, type NewKahaaniResponse } from "@baatein/contracts";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { notFound } from "../../core/errors.js";
import { validateIdParam, validateJson } from "../../core/validation.js";
import type { AppEnv, AuthMiddleware } from "../../middleware/auth.js";
import { toKahaaniDto } from "./dto.js";
import type { KahaaniService } from "./service.js";

/** Mounted at /parents: the user makes a Kahaani link and sees what came back. */
export function parentKahaaniRoutes(kahaani: KahaaniService, auth: AuthMiddleware) {
  return new Hono<AppEnv>()
    .use(auth)
    .post("/:id/kahaani", validateIdParam("Parent"), async (c) => {
      const made = await kahaani.create(c.get("user"), c.req.valid("param").id);
      const body: NewKahaaniResponse = { kahaani: toKahaaniDto(made.kahaani, null), link: made.link };
      return c.json(body, 201);
    })
    .get("/:id/kahaani", validateIdParam("Parent"), async (c) => {
      const latest = await kahaani.latest(c.get("user"), c.req.valid("param").id);
      let body: KahaaniResponse = { kahaani: null };
      if (latest) body = { kahaani: toKahaaniDto(latest.kahaani, latest.story) };
      return c.json(body);
    });
}

// The link's token is the parent's only "login", so these routes have no user auth.
const validateToken = zValidator("param", z.object({ token: z.string().regex(/^[\w-]{20,64}$/) }), (result) => {
  if (!result.success) throw notFound("Kahaani link");
});

/** Mounted at /kahaani: the parent's side, opened from the link. */
export function kahaaniRoutes(kahaani: KahaaniService) {
  return new Hono()
    .get("/:token", validateToken, async (c) => {
      return c.json(await kahaani.invite(c.req.valid("param").token));
    })
    // The Sarvam browser SDK adds "orgs/…/workspaces/…/apps/…/url" to the base URL we give it.
    // We ignore those IDs and always use our own agent, so the key can't be used for anything else.
    .get("/:token/agent/*", validateToken, async (c) => {
      if (!c.req.path.endsWith("/url")) throw notFound("Page");
      return c.json(await kahaani.signedUrl(c.req.valid("param").token, c.req.query()));
    })
    .post("/:token/finish", validateToken, validateJson(finishKahaaniInput), async (c) => {
      const finished = await kahaani.finish(c.req.valid("param").token, c.req.valid("json"));
      return c.json({ status: finished.status });
    });
}
