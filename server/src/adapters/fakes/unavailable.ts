import { ProviderUnavailableError, type SpeechSynthesizer, type Translator } from "../../ports/language.js";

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
