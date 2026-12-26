import type { LanguageCode } from "@baatein/contracts";
import type { SarvamAI, SarvamAIClient } from "sarvamai";
import type { SpeechAudio, SpeechInput, VoiceCloner } from "../../ports/language.js";
import { toProviderError } from "./errors.js";

/**
 * Sarvam Content Studio's Instant Voice Cloning API. Baatein only ever clones the user's
 * own voice, with their explicit consent, so they can hear a question in their own voice.
 */
export class SarvamVoiceCloner implements VoiceCloner {
  constructor(private readonly client: SarvamAIClient) {}

  async createVoice(
    sample: { data: Uint8Array; fileName: string; contentType: string },
    name: string,
    language: LanguageCode,
  ): Promise<string> {
    console.log(`[sarvam] content studio: create voice (${Math.round(sample.data.byteLength / 1024)} KB)`);
    try {
      const response = await this.client.voiceCloning.createVoice({
        file: { data: sample.data, filename: sample.fileName, contentType: sample.contentType },
        name,
        language,
        remove_background_noise: true,
      });
      return response.data.voice_id;
    } catch (e) {
      throw toProviderError("Saving your voice", e);
    }
  }

  async speak(voiceId: string, { text, language }: SpeechInput): Promise<SpeechAudio> {
    console.log(`[sarvam] content studio: speak in own voice ${language} (${text.length} chars)`);
    try {
      const response = await this.client.voiceCloning.convert({
        voice_id: voiceId,
        text,
        language_code: language as SarvamAI.VoiceCloningLanguage,
        output_audio_codec: "mp3",
      });
      return { data: Buffer.from(response.audio_b64, "base64"), contentType: "audio/mpeg", extension: "mp3" };
    } catch (e) {
      throw toProviderError("Speaking in your voice", e);
    }
  }

  async deleteVoice(voiceId: string): Promise<void> {
    try {
      await this.client.voiceCloning.deleteVoice(voiceId);
    } catch (e) {
      throw toProviderError("Deleting your voice", e);
    }
  }
}
