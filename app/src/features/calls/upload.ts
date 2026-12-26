import type { DebriefFields } from "@baatein/contracts";
import { appendVoiceNote } from "../../shared/api/voiceNoteUpload";

/** The check-in as multipart form data, with the voice note attached if there is one. */
export async function buildDebriefForm(fields: DebriefFields, voiceNoteUri: string | null): Promise<FormData> {
  const form = new FormData();
  form.append("actualAwkward", String(fields.actualAwkward));
  form.append("actualJoy", String(fields.actualJoy));
  form.append("askedQuestion", String(fields.askedQuestion));

  if (voiceNoteUri) await appendVoiceNote(form, voiceNoteUri);
  return form;
}
