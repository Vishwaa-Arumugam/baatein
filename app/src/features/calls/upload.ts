import type { DebriefFields } from "@baatein/contracts";
import { File } from "expo-file-system";
import { Platform } from "react-native";

/** The check-in as multipart form data, with the voice note attached if there is one. */
export async function buildDebriefForm(fields: DebriefFields, voiceNoteUri: string | null): Promise<FormData> {
  const form = new FormData();
  form.append("actualAwkward", String(fields.actualAwkward));
  form.append("actualJoy", String(fields.actualJoy));
  form.append("askedQuestion", String(fields.askedQuestion));

  if (voiceNoteUri) await appendVoiceNote(form, voiceNoteUri);
  return form;
}

async function appendVoiceNote(form: FormData, uri: string) {
  if (Platform.OS === "web") {
    // In the browser the recording is a blob: URL, so fetch the real file first.
    const blob = await (await fetch(uri)).blob();
    form.append("voiceNote", blob, `voice-note.${webExtension(blob.type)}`);
    return;
  }

  // On a phone, Expo's fetch only uploads real file objects (not React Native's old
  // { uri, name, type } shape), so wrap the recording in an expo-file-system File.
  const file = new File(uri);
  form.append("voiceNote", file, file.name);
}

function webExtension(mimeType: string): string {
  if (mimeType.includes("webm")) return "webm";
  if (mimeType.includes("ogg")) return "ogg";
  return "m4a";
}
