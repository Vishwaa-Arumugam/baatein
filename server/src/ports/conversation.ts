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
};

export type StoryNotes = { story: string | null; followUp: string | null };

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
