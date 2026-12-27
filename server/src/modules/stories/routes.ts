import type { FamilyBookResponse } from "@baatein/contracts";
import { Hono } from "hono";
import { validationFailed } from "../../core/errors.js";
import { readFile, readVoiceNote, uploadLimit, type Form } from "../../core/uploads.js";
import { validateIdParam } from "../../core/validation.js";
import type { AppEnv, AuthMiddleware } from "../../middleware/auth.js";
import { toFamilyBookDto, toStoryDto } from "./dto.js";
import type { StoriesService } from "./service.js";

/** Mounted at /parents: the Family Book for one parent. */
export function storiesRoutes(stories: StoriesService, auth: AuthMiddleware) {
  return new Hono<AppEnv>()
    .use(auth)
    .get("/:id/stories", validateIdParam("Parent"), async (c) => {
      const list = await stories.list(c.get("user"), c.req.valid("param").id);
      return c.json(list.map(toStoryDto));
    })
    .post("/:id/stories/dictate", validateIdParam("Parent"), uploadLimit(), async (c) => {
      const note = await readVoiceNote((await c.req.parseBody()) as Form);
      if (!note) throw validationFailed({ voiceNote: "Record your story first" });
      const story = await stories.dictate(c.get("user"), c.req.valid("param").id, note);
      return c.json(toStoryDto(story), 201);
    })
    .post("/:id/stories/photo", validateIdParam("Parent"), uploadLimit(), async (c) => {
      const photo = await readFile((await c.req.parseBody()) as Form, "photo");
      if (!photo) throw validationFailed({ photo: "Choose a photo first" });
      const story = await stories.fromPhoto(c.get("user"), c.req.valid("param").id, photo);
      return c.json(toStoryDto(story), 201);
    })
    .get("/:id/book", validateIdParam("Parent"), async (c) => {
      const book = await stories.latestBook(c.get("user"), c.req.valid("param").id);
      let body: FamilyBookResponse = { book: null };
      if (book) body = { book: toFamilyBookDto(book) };
      return c.json(body);
    })
    .post("/:id/book", validateIdParam("Parent"), async (c) => {
      const book = await stories.makeBook(c.get("user"), c.req.valid("param").id);
      return c.json({ book: toFamilyBookDto(book) } satisfies FamilyBookResponse, 201);
    });
}
