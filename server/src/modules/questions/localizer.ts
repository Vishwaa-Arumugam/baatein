import type { Addressee, LanguageCode, LocalizedText } from "@baatein/contracts";
import { createHash } from "node:crypto";
import type { Question } from "../../domain/models.js";
import type { BlobStorage, SpeechSynthesizer, Translator } from "../../ports/language.js";
import type { TranslationKey, TranslationsRepository } from "../../ports/repositories.js";

const ENGLISH: LanguageCode = "en-IN";

/**
 * Puts a question into a language (and voice) while spending as few Sarvam credits as possible:
 * - English never calls Sarvam (the bank is already English).
 * - Each (question, language, addressee) is translated once and saved in question_translations.
 * - Audio is made only when someone presses Listen, then saved and reused.
 * - Two taps at the same moment share one Sarvam call instead of paying twice.
 */
export class QuestionLocalizer {
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(
    private readonly translations: TranslationsRepository,
    private readonly translator: Translator,
    private readonly speech: SpeechSynthesizer,
    private readonly storage: BlobStorage,
  ) {}

  /** Translates if needed. If translation fails, falls back to English instead of breaking the screen. */
  async text(question: Question, language: LanguageCode, addressee: Addressee): Promise<LocalizedText> {
    if (language === ENGLISH) return { language, text: question.textEn, translated: true };
    const key = keyFor(question, language, addressee);
    const saved = await this.translations.find(key);
    if (saved) return { language, text: saved.text, translated: true };
    try {
      const text = await this.once(`text:${id(key)}`, async () => {
        const translated = await this.translator.translate({ text: question.textEn, to: language, addressee });
        await this.translations.save({ ...key, text: translated });
        return translated;
      });
      return { language, text, translated: true };
    } catch (e) {
      console.warn(`Showing English instead of ${language}: ${(e as Error).message}`);
      return { language: ENGLISH, text: question.textEn, translated: false };
    }
  }

  /** Only what's already saved; never calls Sarvam. Used for lists. */
  async savedText(question: Question, language: LanguageCode, addressee: Addressee): Promise<LocalizedText> {
    if (language === ENGLISH) return { language, text: question.textEn, translated: true };
    const saved = await this.translations.find(keyFor(question, language, addressee));
    return saved
      ? { language, text: saved.text, translated: true }
      : { language: ENGLISH, text: question.textEn, translated: false };
  }

  /** Returns the storage key of the spoken question, creating it on first use. */
  async audioKey(question: Question, language: LanguageCode, addressee: Addressee): Promise<string> {
    // Speak whatever text the user actually sees, so audio and screen always match.
    const shown = await this.text(question, language, addressee);
    const key = keyFor(question, shown.language, addressee);
    if (shown.language === ENGLISH) await this.translations.save({ ...key, text: shown.text });

    const saved = await this.translations.find(key);
    if (saved?.audioKey && (await this.storage.get(saved.audioKey))) return saved.audioKey;

    return this.once(`audio:${id(key)}`, async () => {
      const audio = await this.speech.synthesize({ text: shown.text, language: shown.language });
      // The text's fingerprint is in the name, so edited questions get a fresh file and old caches can't go stale.
      const audioKey = `audio/questions/${question.id}/${shown.language}-${key.addressee}-${fingerprint(shown.text)}.${audio.extension}`;
      await this.storage.put(audioKey, audio.data, audio.contentType);
      await this.translations.setAudioKey(key, audioKey);
      return audioKey;
    });
  }

  private once<T>(name: string, work: () => Promise<T>): Promise<T> {
    const running = this.inFlight.get(name) as Promise<T> | undefined;
    if (running) return running;
    const promise = work().finally(() => this.inFlight.delete(name));
    this.inFlight.set(name, promise);
    return promise;
  }
}

// English reads the same whoever you're talking to, so it's stored once under "any".
const keyFor = (q: Question, language: LanguageCode, addressee: Addressee): TranslationKey => ({
  questionId: q.id,
  language,
  addressee: language === ENGLISH ? "any" : addressee,
});
const id = (k: TranslationKey) => `${k.questionId}:${k.language}:${k.addressee}`;
const fingerprint = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 10);
