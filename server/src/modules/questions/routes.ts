import { questionAudioInput, type CurrentQuestionResponse, type QuestionAudioResponse } from "@baatein/contracts";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { notFound } from "../../core/errors.js";
import { validateIdParam, validateJson } from "../../core/validation.js";
import type { AppEnv, AuthMiddleware } from "../../middleware/auth.js";
import { toQuestionDto } from "./dto.js";
import type { CurrentQuestion, QuestionsService } from "./service.js";

const entryParams = zValidator("param", z.object({ id: z.uuid(), entryId: z.uuid() }), (result) => {
  if (!result.success) throw notFound("Question");
});

const toResponse = ({ question, progress }: CurrentQuestion): CurrentQuestionResponse => ({
  question: question ? toQuestionDto(question.entry, question.texts) : null,
  progress,
});

// Mounted under /parents, so paths look like /parents/:id/questions/current.
export function questionsRoutes(questions: QuestionsService, auth: AuthMiddleware) {
  return new Hono<AppEnv>()
    .use(auth)
    .get("/:id/questions/current", validateIdParam("Parent"), async (c) => {
      const result = await questions.current(c.get("user"), c.req.valid("param").id);
      return c.json(toResponse(result));
    })
    .get("/:id/questions/talked", validateIdParam("Parent"), async (c) => {
      const list = await questions.talked(c.get("user"), c.req.valid("param").id);
      return c.json(list.map((q) => toQuestionDto(q.entry, q.texts)));
    })
    .post("/:id/questions/:entryId/talked", entryParams, async (c) => {
      const { id, entryId } = c.req.valid("param");
      return c.json(toResponse(await questions.resolve(c.get("user"), id, entryId, "talked")));
    })
    .post("/:id/questions/:entryId/skip", entryParams, async (c) => {
      const { id, entryId } = c.req.valid("param");
      return c.json(toResponse(await questions.resolve(c.get("user"), id, entryId, "skipped")));
    })
    .post("/:id/questions/:entryId/audio", entryParams, validateJson(questionAudioInput), async (c) => {
      const { id, entryId } = c.req.valid("param");
      const key = await questions.audio(c.get("user"), id, entryId, c.req.valid("json").for);
      return c.json({ url: `/media/${key}` } satisfies QuestionAudioResponse);
    });
}
