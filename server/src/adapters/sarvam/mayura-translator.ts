import type { SarvamAIClient } from "sarvamai";
import type { TranslateInput, Translator } from "../../ports/language.js";
import { toProviderError } from "./errors.js";

/**
 * Sarvam's dedicated translation model. Casual spoken style, but it can't be told who's
 * talking to whom, so it ignores `addressee` (Sarvam 105B uses it).
 */
export class SarvamMayuraTranslator implements Translator {
  constructor(private readonly client: SarvamAIClient) {}

  async translate({ text, to }: TranslateInput): Promise<string> {
    console.log(`[sarvam] mayura:v1 translate en-IN → ${to} (${text.length} chars)`);
    try {
      const res = await this.client.text.translate({
        input: text,
        source_language_code: "en-IN",
        target_language_code: to,
        model: "mayura:v1",
        mode: "modern-colloquial",
        numerals_format: "international",
      });
      const translated = res.translated_text?.trim();
      if (!translated) throw new Error("Mayura returned an empty translation");
      return translated;
    } catch (e) {
      throw toProviderError("Translation (Mayura)", e);
    }
  }
}
