import { bodyLimit } from "hono/body-limit";
import type { VoiceNote } from "../ports/conversation.js";
import { validationFailed } from "./errors.js";

/** A 30-second voice note is well under 1 MB; this leaves plenty of room. */
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type Form = Record<string, string | File>;

export function uploadLimit() {
  return bodyLimit({
    maxSize: MAX_UPLOAD_BYTES,
    onError: (c) => c.json(validationFailed({ voiceNote: "That voice note is too long" }).toBody(), 400),
  });
}

/** The optional `voiceNote` file; null if it's missing or empty. */
export async function readVoiceNote(form: Form): Promise<VoiceNote | null> {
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
