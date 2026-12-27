import { bodyLimit } from "hono/body-limit";
import type { UploadedFile, VoiceNote } from "../ports/conversation.js";
import { validationFailed } from "./errors.js";

/** A 30-second voice note is well under 1 MB; a phone photo is a few MB. */
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export type Form = Record<string, string | File>;

export function uploadLimit() {
  return bodyLimit({
    maxSize: MAX_UPLOAD_BYTES,
    onError: (c) => c.json(validationFailed({ file: "That file is too big" }).toBody(), 400),
  });
}

/** The optional `voiceNote` file; null if it's missing or empty. */
export function readVoiceNote(form: Form): Promise<VoiceNote | null> {
  return readFile(form, "voiceNote");
}

/** An uploaded file from a multipart form; null if it's missing or empty. */
export async function readFile(form: Form, field: string): Promise<UploadedFile | null> {
  const file = form[field];
  if (!(file instanceof File)) return null;
  if (file.size === 0) return null;

  const data = new Uint8Array(await file.arrayBuffer());
  return {
    data,
    fileName: file.name || field,
    contentType: baseType(file.type),
  };
}

/** Browsers record "audio/webm;codecs=opus", but Sarvam only accepts the plain "audio/webm". */
function baseType(type: string): string {
  const base = type.split(";")[0]?.trim();
  if (!base) return "application/octet-stream";
  return base;
}
