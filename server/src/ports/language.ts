import type { Addressee, LanguageCode } from "@baatein/contracts";

export type TranslateInput = {
  /** English source text. */
  text: string;
  to: LanguageCode;
  addressee: Addressee;
};

export interface Translator {
  translate(input: TranslateInput): Promise<string>;
}

export type SpeechInput = { text: string; language: LanguageCode };
export type SpeechAudio = { data: Uint8Array; contentType: string; extension: string };

export interface SpeechSynthesizer {
  synthesize(input: SpeechInput): Promise<SpeechAudio>;
}

export interface BlobStorage {
  put(key: string, data: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<{ data: Uint8Array; contentType: string } | null>;
}

/** Thrown by adapters when a paid service can't be used right now (no key, no credits, outage). */
export class ProviderUnavailableError extends Error {}
