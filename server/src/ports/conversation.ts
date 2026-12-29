import type { LanguageCode } from "@baatein/contracts";

export type VoiceNote = { data: Uint8Array; fileName: string; contentType: string };
export type Transcript = { text: string; language: string | null };

export interface SpeechToText {
  transcribe(note: VoiceNote): Promise<Transcript>;
}

export type StoryInput = {
  transcript: string;
  parentName: string;
  relation: string;
  /** The question they planned to ask, if any (English). */
  question: string | null;
  /** The language the user reads in; the story and follow-up are written in it. */
  replyLanguage: LanguageCode;
  /** "kahaani": the transcript is the parent talking with Baatein's story agent, not the user's own note. */
  source?: "voice-note" | "kahaani";
  /** Set when the agent first asked the parent how this person's recent call felt (appreciation echo). */
  echoFor?: string;
};

export type StoryNotes = { story: string | null; followUp: string | null; echo?: string | null };

export interface StoryExtractor {
  extract(input: StoryInput): Promise<StoryNotes>;
}

export type Mood = "warm" | "okay" | "low";
export type CheckInJudgement = { keepStory: boolean; mood: Mood };

/** Sarvam Prism: small yes/no and multiple-choice decisions about a voice note. */
export interface CheckInJudge {
  judge(input: { transcript: string; parentName: string }): Promise<CheckInJudgement>;
}

/** "document" for things being searched (questions), "query" for what we search with (a story). */
export type EmbeddingKind = "document" | "query";

/** Token Factory embeddings: turns text into meaning vectors so we can compare by meaning. */
export interface Embedder {
  embed(texts: readonly string[], kind: EmbeddingKind): Promise<number[][]>;
}

export type DictatedStory = { title: string | null; story: string; transcript: string };
export type DictateContext = { parentName: string; relation: string; writeIn: LanguageCode };

/** Sarvam Dictate: a spoken memory becomes a finished, written story page. */
export interface StoryDictator {
  write(note: VoiceNote, context: DictateContext): Promise<DictatedStory>;
}

/** Sarvam Document AI (Document Translation): translates a whole HTML document, keeping its layout. */
export interface BookTranslator {
  translateHtml(html: string, from: LanguageCode, to: LanguageCode): Promise<string>;
}

export type UploadedFile = { data: Uint8Array; fileName: string; contentType: string };

/** Sarvam Document AI (Parse, Sarvam Vision): reads a photo of a page, printed or handwritten. */
export interface DocumentReader {
  read(page: UploadedFile, language: LanguageCode): Promise<string>;
}

/** Which Samvaad agent the browser talks to. These IDs aren't secret; the API key is. */
export type VoiceAgentIds = { orgId: string; workspaceId: string; appId: string };
export type AgentLine = { speaker: "agent" | "parent"; text: string };

/** Sarvam Voice Agents (Samvaad): a live voice conversation, run by an agent built in the Samvaad dashboard. */
export interface VoiceAgent {
  ids(): VoiceAgentIds;
  /** A single-use, signed WebSocket URL for one session. `query` is passed through from the SDK. */
  signedUrl(query: Record<string, string | undefined>): Promise<unknown>;
  /** Turn-by-turn transcript of a finished session; empty if it isn't ready yet. */
  transcript(interactionId: string): Promise<AgentLine[]>;
}
