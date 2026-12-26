import {
  debriefInput,
  fieldErrors,
  startCallInput,
  type CallSummaryResponse,
  type DebriefFields,
  type PendingCallResponse,
} from "@baatein/contracts";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { validationFailed } from "../../core/errors.js";
import { validateIdParam, validateJson } from "../../core/validation.js";
import type { AppEnv, AuthMiddleware } from "../../middleware/auth.js";
import type { VoiceNote } from "../../ports/conversation.js";
import { toCallDto, toCallResponse } from "./dto.js";
import type { CallsService } from "./service.js";

/** A 30-second voice note is well under 1 MB; this leaves plenty of room. */
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

type Form = Record<string, string | File>;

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

function uploadLimit() {
  return bodyLimit({
    maxSize: MAX_UPLOAD_BYTES,
    onError: (c) => c.json(validationFailed({ voiceNote: "That voice note is too long" }).toBody(), 400),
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

/** The optional `voiceNote` file; null if it's missing or empty. */
async function readVoiceNote(form: Form): Promise<VoiceNote | null> {
  const file = form.voiceNote;
  if (!(file instanceof File)) return null;
  if (file.size === 0) return null;

  const data = new Uint8Array(await file.arrayBuffer());
  return {
    data,
    fileName: file.name || "voice-note",
    contentType: file.type || "application/octet-stream",
  };
}
