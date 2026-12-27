import { File } from "expo-file-system";
import { Platform } from "react-native";

/** Adds a recorded voice note to a form upload, on both web and phone. */
export async function appendVoiceNote(form: FormData, uri: string) {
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

/** Adds a picked photo to a form upload, on both web and phone. */
export async function appendPhoto(form: FormData, uri: string) {
  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    form.append("photo", blob, "page.jpg");
    return;
  }
  const file = new File(uri);
  form.append("photo", file, file.name);
}
