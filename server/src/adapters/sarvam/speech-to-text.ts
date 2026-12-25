import type { SarvamAIClient } from "sarvamai";
import type { SpeechToText, Transcript, VoiceNote } from "../../ports/conversation.js";
import { toProviderError } from "./errors.js";

/** Saaras v4: turns the after-call voice note into text, in whatever language it was spoken. */
export class SarvamSpeechToText implements SpeechToText {
  constructor(private readonly client: SarvamAIClient) {}

  async transcribe(note: VoiceNote): Promise<Transcript> {
    console.log(`[sarvam] saaras:v4 transcribe (${Math.round(note.data.byteLength / 1024)} KB)`);
    try {
      const response = await this.client.speechToText.transcribe({
        file: { data: note.data, filename: note.fileName, contentType: note.contentType },
        model: "saaras:v4",
        // "codemix" keeps English words in English and Indian words in their own script,
        // which is how most of us actually talk about a call home.
        mode: "codemix",
        language_code: "unknown",
      });
      return { text: response.transcript.trim(), language: response.language_code ?? null };
    } catch (e) {
      throw toProviderError("Transcription", e);
    }
  }
}
