import type { Addressee, LanguageCode, LocalizedText } from "@baatein/contracts";
import { createHash } from "node:crypto";
import type { Question } from "../../domain/models.js";
import type { BlobStorage, SpeechSynthesizer, Translator, VoiceCloner } from "../../ports/language.js";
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
  private readonly inFlight = new Map<string, Promise<string>>();

  constructor(
    private readonly translations: TranslationsRepository,
    private readonly translator: Translator,
    private readonly speech: SpeechSynthesizer,
    private readonly storage: BlobStorage,
    private readonly cloner: VoiceCloner,
  ) {}

  /** Translates if needed. If translation fails, falls back to English instead of breaking the screen. */
  async text(question: Question, language: LanguageCode, addressee: Addressee): Promise<LocalizedText> {
    if (language === ENGLISH) return englishText(question);

    const key = keyFor(question, language, addressee);
    const saved = await this.translations.find(key);
    if (saved) return translatedText(language, saved.text);

    try {
      const text = await this.once(`text:${keyId(key)}`, () => this.translateAndSave(question, key, addressee));
      return translatedText(language, text);
    } catch (e) {
      console.warn(`Showing English instead of ${language}: ${(e as Error).message}`);
      return englishFallback(question);
    }
  }

  /** Only what's already saved; never calls Sarvam. Used for lists. */
  async savedText(question: Question, language: LanguageCode, addressee: Addressee): Promise<LocalizedText> {
    if (language === ENGLISH) return englishText(question);

    const saved = await this.translations.find(keyFor(question, language, addressee));
    if (saved) return translatedText(language, saved.text);
    return englishFallback(question);
  }

  /** Returns the storage key of the spoken question, creating the audio on first use. */
  async audioKey(question: Question, language: LanguageCode, addressee: Addressee): Promise<string> {
    // Speak whatever text the user actually sees, so audio and screen always match.
    const shown = await this.text(question, language, addressee);
    const key = keyFor(question, shown.language, addressee);

    if (shown.language === ENGLISH) {
      // English is never translated, so save a row now to hang the audio on.
      await this.translations.save({ ...key, text: shown.text });
    }

    const existing = await this.findSavedAudio(key);
    if (existing) return existing;

    return this.once(`audio:${keyId(key)}`, () => this.createAudio(question, shown, key));
  }

  /**
   * The question in the user's own cloned voice (Content Studio). Kept only as a file: its name
   * includes the voice and the text, so a saved clip is reused and a new voice gets new clips.
   */
  async ownVoiceAudioKey(question: Question, language: LanguageCode, addressee: Addressee, voiceId: string): Promise<string> {
    const shown = await this.text(question, language, addressee);
    const fileName = `${shown.language}-${addressee}-v${fingerprint(voiceId)}-${fingerprint(shown.text)}.mp3`;
    const audioKey = `audio/questions/${question.id}/${fileName}`;

    const existing = await this.storage.get(audioKey);
    if (existing) return audioKey;

    return this.once(`own:${audioKey}`, async () => {
      const audio = await this.cloner.speak(voiceId, { text: shown.text, language: shown.language });
      await this.storage.put(audioKey, audio.data, audio.contentType);
      return audioKey;
    });
  }

  private async translateAndSave(question: Question, key: TranslationKey, addressee: Addressee): Promise<string> {
    const translated = await this.translator.translate({
      text: question.textEn,
      to: key.language as LanguageCode,
      addressee,
    });
    await this.translations.save({ ...key, text: translated });
    return translated;
  }

  /** The saved audio's key, if the row has one and the file is still on disk. */
  private async findSavedAudio(key: TranslationKey): Promise<string | null> {
    const saved = await this.translations.find(key);
    if (!saved || !saved.audioKey) return null;

    const file = await this.storage.get(saved.audioKey);
    if (!file) return null;
    return saved.audioKey;
  }

  private async createAudio(question: Question, shown: LocalizedText, key: TranslationKey): Promise<string> {
    const audio = await this.speech.synthesize({ text: shown.text, language: shown.language });

    // The text's fingerprint is in the name, so edited questions get a fresh file.
    const fileName = `${shown.language}-${key.addressee}-${fingerprint(shown.text)}.${audio.extension}`;
    const audioKey = `audio/questions/${question.id}/${fileName}`;

    await this.storage.put(audioKey, audio.data, audio.contentType);
    await this.translations.setAudioKey(key, audioKey);
    return audioKey;
  }

  /** Runs `work` once per name at a time; a second caller waits for the first one's result. */
  private once(name: string, work: () => Promise<string>): Promise<string> {
    const running = this.inFlight.get(name);
    if (running) return running;

    const promise = work().finally(() => this.inFlight.delete(name));
    this.inFlight.set(name, promise);
    return promise;
  }
}

function englishText(question: Question): LocalizedText {
  return { language: ENGLISH, text: question.textEn, translated: true };
}

function translatedText(language: LanguageCode, text: string): LocalizedText {
  return { language, text, translated: true };
}

/** We wanted another language but could only show English. */
function englishFallback(question: Question): LocalizedText {
  return { language: ENGLISH, text: question.textEn, translated: false };
}

function keyFor(question: Question, language: LanguageCode, addressee: Addressee): TranslationKey {
  // English reads the same whoever you're talking to, so it's stored once under "any".
  let who = addressee;
  if (language === ENGLISH) who = "any";
  return { questionId: question.id, language, addressee: who };
}

function keyId(key: TranslationKey): string {
  return `${key.questionId}:${key.language}:${key.addressee}`;
}

function fingerprint(text: string): string {
  return createHash("sha256").update(text).digest("hex").slice(0, 10);
}
