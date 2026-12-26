import { ProviderUnavailableError } from "../../ports/language.js";
import type {
  CheckInJudge,
  CheckInJudgement,
  SpeechToText,
  StoryExtractor,
  StoryInput,
  StoryNotes,
  Transcript,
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
    return {
      story: `${input.parentName} shared: ${input.transcript}`,
      followUp: `Ask ${input.parentName} more about it next time.`,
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
