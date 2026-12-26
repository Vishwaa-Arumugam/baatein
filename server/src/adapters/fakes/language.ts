import {
  ProviderUnavailableError,
  type SpeechAudio,
  type SpeechInput,
  type SpeechSynthesizer,
  type TranslateInput,
  type Translator,
  type VoiceCloner,
} from "../../ports/language.js";

// Stand-ins used by tests (USE_FAKES=true) so they never spend Sarvam credits.

export class FakeTranslator implements Translator {
  calls: TranslateInput[] = [];
  /** Set to make the next calls fail, like Sarvam being out of credits. */
  failing = false;
  async translate(input: TranslateInput): Promise<string> {
    this.calls.push(input);
    if (this.failing) throw new ProviderUnavailableError("Translation failed: out of Sarvam credits");
    return `[${input.to}/${input.addressee}] ${input.text}`;
  }
}

export class FakeSpeechSynthesizer implements SpeechSynthesizer {
  calls: SpeechInput[] = [];
  async synthesize(input: SpeechInput): Promise<SpeechAudio> {
    this.calls.push(input);
    return { data: new TextEncoder().encode(`fake audio: ${input.text}`), contentType: "audio/mpeg", extension: "mp3" };
  }
}

export class FakeVoiceCloner implements VoiceCloner {
  created = 0;
  spoken: SpeechInput[] = [];
  deleted: string[] = [];

  async createVoice(): Promise<string> {
    this.created += 1;
    return `svc-fake-${this.created}`;
  }

  async speak(voiceId: string, input: SpeechInput): Promise<SpeechAudio> {
    this.spoken.push(input);
    return { data: new TextEncoder().encode(`${voiceId}: ${input.text}`), contentType: "audio/mpeg", extension: "mp3" };
  }

  async deleteVoice(voiceId: string): Promise<void> {
    this.deleted.push(voiceId);
  }
}
