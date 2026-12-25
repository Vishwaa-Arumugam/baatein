import type { LanguageCode } from "@baatein/contracts";
import { SarvamAIError, type SarvamAI, type SarvamAIClient } from "sarvamai";
import type { SpeechAudio, SpeechInput, SpeechSynthesizer } from "../../ports/language.js";
import { toProviderError } from "./errors.js";

const MAIN_MODEL = "bulbul:v4-flash";

// One warm, conversational Bulbul v4 voice per language.
const VOICES: Record<LanguageCode, string> = {
  "en-IN": "simran_en_conversation",
  "hi-IN": "shalini_hi_companion",
  "ta-IN": "meenakshi_ta_narration",
  "te-IN": "kavitha_te_conversation",
  "kn-IN": "chaitra_kn_conversation",
  "ml-IN": "anagha_ml_companion",
  "bn-IN": "roopa_bn_conversational",
  "mr-IN": "ishita_mr_conversational",
  "gu-IN": "pooja_gu_conversational",
  "pa-IN": "harpreet_pa_narration",
  "od-IN": "rashmita_or_companion",
};

// bulbul:v3 voices speak every language, so they're the backup if a v4 voice is ever rejected.
const BACKUP = { model: "bulbul:v3", speaker: "priya" } as const;

export class SarvamSpeechSynthesizer implements SpeechSynthesizer {
  constructor(private readonly client: SarvamAIClient) {}

  async synthesize({ text, language }: SpeechInput): Promise<SpeechAudio> {
    try {
      return await this.convert(text, language, MAIN_MODEL, VOICES[language]);
    } catch (e) {
      if (!isVoiceRejected(e)) throw toProviderError("Speech", e);
    }

    console.warn(`[sarvam] voice ${VOICES[language]} was rejected; retrying with ${BACKUP.model}`);
    try {
      return await this.convert(text, language, BACKUP.model, BACKUP.speaker);
    } catch (e) {
      throw toProviderError("Speech", e);
    }
  }

  private async convert(text: string, language: LanguageCode, model: string, speaker: string): Promise<SpeechAudio> {
    console.log(`[sarvam] ${model} speak ${language} (${text.length} chars)`);
    const response = await this.client.textToSpeech.convert({
      text,
      language_code: language,
      model: model as SarvamAI.TextToSpeechModel,
      // Newer voices aren't in this SDK version's list yet, but the API accepts them.
      speaker: speaker as SarvamAI.TextToSpeechSpeaker,
      output_audio_codec: "mp3",
      pace: 0.95,
    });

    const audio = response.audios[0];
    if (!audio) throw new Error("Sarvam returned no audio");
    return { data: Buffer.from(audio, "base64"), contentType: "audio/mpeg", extension: "mp3" };
  }
}

/** Sarvam answers 400 when a voice name doesn't exist for the model. */
function isVoiceRejected(error: unknown): boolean {
  return error instanceof SarvamAIError && error.statusCode === 400;
}
