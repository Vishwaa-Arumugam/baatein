import { SarvamAIClient } from "sarvamai";
import type { Env } from "../config/env.js";
import type { SpeechToText, StoryExtractor } from "../ports/conversation.js";
import type { BlobStorage, SpeechSynthesizer, Translator } from "../ports/language.js";
import { FallbackTranslator } from "./composite/fallback-translator.js";
import {
  FakeSpeechToText,
  FakeStoryExtractor,
  UnavailableSpeechToText,
  UnavailableStoryExtractor,
} from "./fakes/conversation.js";
import { FakeSpeechSynthesizer, FakeTranslator } from "./fakes/language.js";
import { UnavailableSpeechSynthesizer, UnavailableTranslator } from "./fakes/unavailable.js";
import { SarvamMayuraTranslator } from "./sarvam/mayura-translator.js";
import { SarvamSpeechSynthesizer } from "./sarvam/speech.js";
import { SarvamSpeechToText } from "./sarvam/speech-to-text.js";
import { SarvamStoryExtractor } from "./sarvam/story-extractor.js";
import { SarvamTranslator } from "./sarvam/translator.js";
import { LocalDiskStorage, MemoryStorage } from "./storage/local-disk.js";

/** "sarvam" = real translation and speech, "fake" = free test stand-ins, "off" = no API key. */
export type VoiceMode = "sarvam" | "fake" | "off";

export type LanguageProviders = {
  voice: VoiceMode;
  translator: Translator;
  speech: SpeechSynthesizer;
  speechToText: SpeechToText;
  storyExtractor: StoryExtractor;
  storage: BlobStorage;
};

/** Picks the translation, speech and storage implementations for this environment. */
export function createLanguageProviders(env: Env): LanguageProviders {
  if (env.USE_FAKES) {
    return {
      voice: "fake",
      translator: new FakeTranslator(),
      speech: new FakeSpeechSynthesizer(),
      speechToText: new FakeSpeechToText(),
      storyExtractor: new FakeStoryExtractor(),
      storage: new MemoryStorage(),
    };
  }

  const storage = new LocalDiskStorage(env.STORAGE_DIR);

  if (!env.SARVAM_API_KEY) {
    return {
      voice: "off",
      translator: new UnavailableTranslator(),
      speech: new UnavailableSpeechSynthesizer(),
      speechToText: new UnavailableSpeechToText(),
      storyExtractor: new UnavailableStoryExtractor(),
      storage,
    };
  }

  // The key lives only on the server; the mobile app never sees it.
  const client = new SarvamAIClient({ apiSubscriptionKey: env.SARVAM_API_KEY });
  return {
    voice: "sarvam",
    translator: createSarvamTranslator(client, env.TRANSLATOR),
    speech: new SarvamSpeechSynthesizer(client),
    speechToText: new SarvamSpeechToText(client),
    storyExtractor: new SarvamStoryExtractor(client),
    storage,
  };
}

/** The main translator, with the other one as a backup. */
function createSarvamTranslator(client: SarvamAIClient, main: Env["TRANSLATOR"]): Translator {
  const sarvam105b = new SarvamTranslator(client);
  const mayura = new SarvamMayuraTranslator(client);

  if (main === "mayura") {
    return new FallbackTranslator([mayura, sarvam105b]);
  }
  return new FallbackTranslator([sarvam105b, mayura]);
}
