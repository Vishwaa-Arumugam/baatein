import { ProviderUnavailableError } from "../../ports/language.js";
import type { LanguageCode } from "@baatein/contracts";
import type {
  AgentLine,
  BookTranslator,
  CheckInJudge,
  DictateContext,
  DictatedStory,
  DocumentReader,
  Embedder,
  CheckInJudgement,
  SpeechToText,
  StoryDictator,
  StoryExtractor,
  StoryInput,
  StoryNotes,
  Transcript,
  UploadedFile,
  VoiceAgent,
  VoiceAgentIds,
  VoiceNote,
} from "../../ports/conversation.js";

// Stand-ins used by tests (USE_FAKES=true) so they never spend Sarvam credits.

export class FakeSpeechToText implements SpeechToText {
  calls: VoiceNote[] = [];
  failing = false;

  async transcribe(note: VoiceNote): Promise<Transcript> {
    this.calls.push(note);
    if (this.failing) throw new ProviderUnavailableError("Transcription failed: out of Sarvam credits");
    return { text: "Amma told me about her first day at school in Madurai.", language: "en-IN" };
  }
}

export class FakeStoryExtractor implements StoryExtractor {
  calls: StoryInput[] = [];

  async extract(input: StoryInput): Promise<StoryNotes> {
    this.calls.push(input);
    let echo: string | null = null;
    if (input.echoFor) echo = `${input.parentName} loved that ${input.echoFor} called.`;
    return {
      story: `${input.parentName} shared: ${input.transcript}`,
      followUp: `Ask ${input.parentName} more about it next time.`,
      echo,
    };
  }
}

/** Used when there's no SARVAM_API_KEY: check-ins still save, just without a transcript or story. */
export class UnavailableSpeechToText implements SpeechToText {
  async transcribe(): Promise<never> {
    throw new ProviderUnavailableError("Transcription is off: SARVAM_API_KEY is not set");
  }
}

export class UnavailableStoryExtractor implements StoryExtractor {
  async extract(): Promise<never> {
    throw new ProviderUnavailableError("Story notes are off: SARVAM_API_KEY is not set");
  }
}

export class FakeCheckInJudge implements CheckInJudge {
  calls: string[] = [];
  /** Tests change this to try other outcomes. */
  next: CheckInJudgement = { keepStory: true, mood: "warm" };

  async judge({ transcript }: { transcript: string }): Promise<CheckInJudgement> {
    this.calls.push(transcript);
    return this.next;
  }
}

export class UnavailableCheckInJudge implements CheckInJudge {
  async judge(): Promise<never> {
    throw new ProviderUnavailableError("Check-in judgement is off: SARVAM_API_KEY is not set");
  }
}

/**
 * A tiny word-overlap "embedding" for tests: texts that share words point the same way.
 * Good enough to check that threading prefers related questions, and it's free.
 */
export class FakeEmbedder implements Embedder {
  calls = 0;

  async embed(texts: readonly string[]): Promise<number[][]> {
    this.calls += 1;
    return texts.map(wordVector);
  }
}

const DIMENSIONS = 64;

function wordVector(text: string): number[] {
  const vector = new Array<number>(DIMENSIONS).fill(0);
  const words = text.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  for (const word of words) {
    let hash = 0;
    for (const char of word) hash = (hash * 31 + char.charCodeAt(0)) % DIMENSIONS;
    vector[hash] = (vector[hash] ?? 0) + 1;
  }
  const length = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vector.map((v) => v / length);
}

export class UnavailableEmbedder implements Embedder {
  async embed(): Promise<never> {
    throw new ProviderUnavailableError("Embeddings are off: SARVAM_API_KEY is not set");
  }
}

export class FakeStoryDictator implements StoryDictator {
  calls = 0;

  async write(_note: VoiceNote, context: DictateContext): Promise<DictatedStory> {
    this.calls += 1;
    return {
      title: `${context.parentName}'s first train journey`,
      story: `${context.parentName} took her first train to Chennai when she was twelve.`,
      transcript: "amma first train chennai twelve",
    };
  }
}

/** Marks the HTML instead of translating it, so tests can see it went through. */
export class FakeBookTranslator implements BookTranslator {
  calls = 0;

  async translateHtml(html: string, _from: LanguageCode, to: LanguageCode): Promise<string> {
    this.calls += 1;
    return html.replace("<body>", `<body data-translated="${to}">`);
  }
}

export class UnavailableStoryDictator implements StoryDictator {
  async write(): Promise<never> {
    throw new ProviderUnavailableError("Dictation is off: SARVAM_API_KEY is not set");
  }
}

export class UnavailableBookTranslator implements BookTranslator {
  async translateHtml(): Promise<never> {
    throw new ProviderUnavailableError("Book translation is off: SARVAM_API_KEY is not set");
  }
}

export class FakeDocumentReader implements DocumentReader {
  calls: { language: string }[] = [];

  async read(_page: UploadedFile, language: LanguageCode): Promise<string> {
    this.calls.push({ language });
    return "Rasam\n\nTamarind, tomato, pepper, a pinch of hing. Boil gently. Never let it boil over.";
  }
}

export class UnavailableDocumentReader implements DocumentReader {
  async read(): Promise<never> {
    throw new ProviderUnavailableError("Reading photos is off: SARVAM_API_KEY is not set");
  }
}

export class FakeVoiceAgent implements VoiceAgent {
  signedUrlCalls: Record<string, string | undefined>[] = [];
  lines: AgentLine[] = [
    { speaker: "agent", text: "Vanakkam Amma! Tell me about a festival you loved as a child." },
    { speaker: "parent", text: "Pongal in Madurai. We made sweet pongal in a clay pot in the courtyard." },
  ];

  ids(): VoiceAgentIds {
    return { orgId: "org-test", workspaceId: "ws-test", appId: "app-test" };
  }

  async signedUrl(query: Record<string, string | undefined>): Promise<unknown> {
    this.signedUrlCalls.push(query);
    return { url: "wss://example.test/session", reference_id: "ref-test" };
  }

  async transcript(): Promise<AgentLine[]> {
    return this.lines;
  }
}

/** Used when the Samvaad agent isn't set up: everything else in Baatein still works. */
export class UnavailableVoiceAgent implements VoiceAgent {
  ids(): never {
    throw new ProviderUnavailableError("Kahaani Call is off: the Sarvam Voice Agents settings are not set");
  }

  async signedUrl(): Promise<never> {
    return this.ids();
  }

  async transcript(): Promise<never> {
    return this.ids();
  }
}
