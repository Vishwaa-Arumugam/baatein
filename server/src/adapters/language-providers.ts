import { SarvamAIClient } from "sarvamai";
import type { Env } from "../config/env.js";
import type {
  BookTranslator,
  CheckInJudge,
  DocumentReader,
  Embedder,
  SpeechToText,
  StoryDictator,
  StoryExtractor,
  VoiceAgent,
} from "../ports/conversation.js";
import type { BlobStorage, SpeechSynthesizer, Translator, VoiceCloner } from "../ports/language.js";
import { FallbackTranslator } from "./composite/fallback-translator.js";
import {
  FakeBookTranslator,
  FakeCheckInJudge,
  FakeDocumentReader,
  FakeEmbedder,
  FakeSpeechToText,
  FakeStoryDictator,
  FakeStoryExtractor,
  FakeVoiceAgent,
  UnavailableBookTranslator,
  UnavailableCheckInJudge,
  UnavailableDocumentReader,
  UnavailableEmbedder,
  UnavailableSpeechToText,
  UnavailableStoryDictator,
  UnavailableStoryExtractor,
  UnavailableVoiceAgent,
} from "./fakes/conversation.js";
import { FakeSpeechSynthesizer, FakeTranslator, FakeVoiceCloner } from "./fakes/language.js";
import { UnavailableSpeechSynthesizer, UnavailableTranslator, UnavailableVoiceCloner } from "./fakes/unavailable.js";
import { SarvamCheckInJudge } from "./sarvam/check-in-judge.js";
import { SarvamDocumentReader } from "./sarvam/document-reader.js";
import { SarvamDocumentTranslator } from "./sarvam/document-translator.js";
import { SarvamMayuraTranslator } from "./sarvam/mayura-translator.js";
import { SarvamSpeechSynthesizer } from "./sarvam/speech.js";
import { SarvamSpeechToText } from "./sarvam/speech-to-text.js";
import { SarvamStoryDictator } from "./sarvam/story-dictator.js";
import { SarvamStoryExtractor } from "./sarvam/story-extractor.js";
import { TokenFactoryEmbedder } from "./sarvam/token-factory-embedder.js";
import { SarvamTranslator } from "./sarvam/translator.js";
import { SarvamVoiceAgent } from "./sarvam/voice-agent.js";
import { SarvamVoiceCloner } from "./sarvam/voice-cloner.js";
import { LocalDiskStorage, MemoryStorage } from "./storage/local-disk.js";

/** "sarvam" = real translation and speech, "fake" = free test stand-ins, "off" = no API key. */
export type VoiceMode = "sarvam" | "fake" | "off";

export type LanguageProviders = {
  voice: VoiceMode;
  translator: Translator;
  speech: SpeechSynthesizer;
  speechToText: SpeechToText;
  storyExtractor: StoryExtractor;
  checkInJudge: CheckInJudge;
  embedder: Embedder;
  storyDictator: StoryDictator;
  bookTranslator: BookTranslator;
  voiceCloner: VoiceCloner;
  documentReader: DocumentReader;
  voiceAgent: VoiceAgent;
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
      checkInJudge: new FakeCheckInJudge(),
      embedder: new FakeEmbedder(),
      storyDictator: new FakeStoryDictator(),
      bookTranslator: new FakeBookTranslator(),
      voiceCloner: new FakeVoiceCloner(),
      documentReader: new FakeDocumentReader(),
      voiceAgent: new FakeVoiceAgent(),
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
      checkInJudge: new UnavailableCheckInJudge(),
      embedder: new UnavailableEmbedder(),
      storyDictator: new UnavailableStoryDictator(),
      bookTranslator: new UnavailableBookTranslator(),
      voiceCloner: new UnavailableVoiceCloner(),
      documentReader: new UnavailableDocumentReader(),
      voiceAgent: createVoiceAgent(env),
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
    checkInJudge: new SarvamCheckInJudge(client),
    embedder: new TokenFactoryEmbedder(env.SARVAM_API_KEY),
    storyDictator: new SarvamStoryDictator(client),
    bookTranslator: new SarvamDocumentTranslator(client),
    voiceCloner: new SarvamVoiceCloner(client),
    documentReader: new SarvamDocumentReader(client),
    voiceAgent: createVoiceAgent(env),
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

/** The Kahaani Call agent has its own key from the Samvaad dashboard, separate from SARVAM_API_KEY. */
function createVoiceAgent(env: Env): VoiceAgent {
  const apiKey = env.SARVAM_VOICE_AGENT_API_KEY;
  const orgId = env.SARVAM_VOICE_AGENT_ORG_ID;
  const workspaceId = env.SARVAM_VOICE_AGENT_WORKSPACE_ID;
  const appId = env.SARVAM_VOICE_AGENT_APP_ID;
  if (!apiKey || !orgId || !workspaceId || !appId) return new UnavailableVoiceAgent();
  return new SarvamVoiceAgent(apiKey, { orgId, workspaceId, appId });
}
