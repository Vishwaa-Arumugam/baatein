import {
  debriefInput,
  fieldErrors,
  startCallInput,
  type CallSummaryResponse,
  type DebriefFields,
  type PendingCallResponse,
} from "@baatein/contracts";
import { Hono } from "hono";
import { validationFailed } from "../../core/errors.js";
import { readVoiceNote, uploadLimit, type Form } from "../../core/uploads.js";
import { validateIdParam, validateJson } from "../../core/validation.js";
import type { AppEnv, AuthMiddleware } from "../../middleware/auth.js";
import { toCallDto, toCallResponse } from "./dto.js";
import type { CallsService } from "./service.js";



/** Mounted at /calls. */
export function callsRoutes(calls: CallsService, auth: AuthMiddleware) {
  return new Hono<AppEnv>()
    .use(auth)
    .post("/", validateJson(startCallInput), async (c) => {
      const view = await calls.start(c.get("user"), c.req.valid("json"));
      return c.json(toCallResponse(view), 201);
    })
    .get("/:id", validateIdParam("Call"), async (c) => {
      const view = await calls.get(c.get("user"), c.req.valid("param").id);
      return c.json(toCallResponse(view));
    })
    .post("/:id/debrief", validateIdParam("Call"), uploadLimit(), async (c) => {
      const form = (await c.req.parseBody()) as Form;
      const fields = readDebriefFields(form);
      const note = await readVoiceNote(form);
      const view = await calls.debrief(c.get("user"), c.req.valid("param").id, fields, note);
      return c.json(toCallResponse(view));
    });
}

/** Mounted at /parents, for GET /parents/:id/calls/pending. */
export function parentCallsRoutes(calls: CallsService, auth: AuthMiddleware) {
  return new Hono<AppEnv>()
    .use(auth)
    .get("/:id/calls/pending", validateIdParam("Parent"), async (c) => {
      const view = await calls.pending(c.get("user"), c.req.valid("param").id);

      let body: PendingCallResponse = { call: null };
      if (view) body = { call: toCallDto(view) };
      return c.json(body);
    })
    .get("/:id/calls/summary", validateIdParam("Parent"), async (c) => {
      const insight = await calls.summary(c.get("user"), c.req.valid("param").id);
      return c.json({ insight } satisfies CallSummaryResponse);
    });
}

function readDebriefFields(form: Form): DebriefFields {
  const parsed = debriefInput.safeParse({
    actualAwkward: form.actualAwkward,
    actualJoy: form.actualJoy,
    askedQuestion: form.askedQuestion,
  });
  if (!parsed.success) throw validationFailed(fieldErrors(parsed.error));
  return parsed.data;
}
