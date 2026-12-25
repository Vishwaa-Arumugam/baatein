import type { TranslateInput, Translator } from "../../ports/language.js";

/** Tries each translator in order and returns the first success. */
export class FallbackTranslator implements Translator {
  constructor(private readonly chain: readonly Translator[]) {}

  async translate(input: TranslateInput): Promise<string> {
    let lastError: unknown = new Error("No translators configured");
    for (const [i, translator] of this.chain.entries()) {
      try {
        return await translator.translate(input);
      } catch (e) {
        lastError = e;
        if (i < this.chain.length - 1) console.warn(`${(e as Error).message}; trying the backup translator`);
      }
    }
    throw lastError;
  }
}
