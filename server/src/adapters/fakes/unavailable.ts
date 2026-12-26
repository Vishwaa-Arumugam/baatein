import {
  ProviderUnavailableError,
  type SpeechSynthesizer,
  type Translator,
  type VoiceCloner,
} from "../../ports/language.js";

/** Used when there's no SARVAM_API_KEY: translation falls back to English and Listen explains why it's off. */
export class UnavailableTranslator implements Translator {
  async translate(): Promise<string> {
    throw new ProviderUnavailableError("Translation is off: SARVAM_API_KEY is not set");
  }
}

export class UnavailableSpeechSynthesizer implements SpeechSynthesizer {
  async synthesize(): Promise<never> {
    throw new ProviderUnavailableError("Voice is off: SARVAM_API_KEY is not set");
  }
}

export class UnavailableVoiceCloner implements VoiceCloner {
  async createVoice(): Promise<never> {
    throw new ProviderUnavailableError("Your voice is off: SARVAM_API_KEY is not set");
  }
  async speak(): Promise<never> {
    throw new ProviderUnavailableError("Your voice is off: SARVAM_API_KEY is not set");
  }
  async deleteVoice(): Promise<void> {}
}
