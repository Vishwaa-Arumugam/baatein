import type { CallInsight, DebriefFields, LanguageCode, LocalizedText } from "@baatein/contracts";
import { notFound, validationFailed } from "../../core/errors.js";
import type { Call, Parent, User } from "../../domain/models.js";
import type {
  CheckInJudge,
  CheckInJudgement,
  SpeechToText,
  StoryExtractor,
  StoryNotes,
  VoiceNote,
} from "../../ports/conversation.js";
import type { BlobStorage } from "../../ports/language.js";
import type { CallsRepository } from "../../ports/repositories.js";
import type { ParentsService } from "../parents/service.js";
import type { PlannedQuestion, QuestionsService } from "../questions/service.js";
import type { StoriesService } from "../stories/service.js";
import { callInsight } from "./insight.js";

/** A call that was started but never checked in on is only offered again for this long. */
const PENDING_WINDOW_HOURS = 24;

export type StartCall = {
  parentId: string;
  questionEntryId?: string;
  forecastAwkward?: number;
  forecastJoy?: number;
};

export type CallView = { call: Call; question: LocalizedText | null; insight: CallInsight };

export class CallsService {
  constructor(
    private readonly repo: CallsRepository,
    private readonly parents: ParentsService,
    private readonly questions: QuestionsService,
    private readonly storage: BlobStorage,
    private readonly speechToText: SpeechToText,
    private readonly storyExtractor: StoryExtractor,
    private readonly checkInJudge: CheckInJudge,
    private readonly stories: StoriesService,
  ) {}

  /** Saves the guess made before calling. */
  async start(user: User, input: StartCall): Promise<CallView> {
    const parent = await this.parents.get(user.id, input.parentId);
    const forecast = await this.checkForecast(parent, input);
    const question = await this.findQuestion(user, parent, input.questionEntryId ?? null);

    let questionEntryId: string | null = null;
    if (question) questionEntryId = question.entryId;

    const call = await this.repo.create({
      parentId: parent.id,
      questionEntryId,
      forecastAwkward: forecast.awkward,
      forecastJoy: forecast.joy,
    });
    return this.view(user, parent, call);
  }

  /** How calls with this parent have gone so far. The app uses `calibrated` to skip the forecast. */
  async summary(user: User, parentId: string): Promise<CallInsight> {
    const parent = await this.parents.get(user.id, parentId);
    return callInsight(await this.repo.listDebriefed(parent.id));
  }

  async get(user: User, callId: string): Promise<CallView> {
    const call = await this.findCall(user, callId);
    const parent = await this.parents.get(user.id, call.parentId);
    return this.view(user, parent, call);
  }

  /** A recent call to this parent that still needs its check-in, if any. */
  async pending(user: User, parentId: string): Promise<CallView | null> {
    const parent = await this.parents.get(user.id, parentId);
    const since = new Date(Date.now() - PENDING_WINDOW_HOURS * 60 * 60 * 1000);
    const call = await this.repo.findPlannedSince(parent.id, since);
    if (!call) return null;
    return this.view(user, parent, call);
  }

  /**
   * Saves how the call went. If there's a voice note, Saaras transcribes it and Sarvam 105B
   * pulls out the story. If either fails, the check-in is still saved without them.
   */
  async debrief(user: User, callId: string, fields: DebriefFields, note: VoiceNote | null): Promise<CallView> {
    const call = await this.findCall(user, callId);
    const parent = await this.parents.get(user.id, call.parentId);

    // A second submit (e.g. a double tap) changes nothing.
    if (call.status === "debriefed") return this.view(user, parent, call);

    const question = await this.findQuestion(user, parent, call.questionEntryId);
    const voiceNoteKey = await this.saveVoiceNote(call.id, note);
    const transcript = await this.transcribe(note);
    const notes = await this.extractStory(transcript, user, parent, question);
    const judgement = await this.judge(transcript, parent);

    if (fields.askedQuestion && call.questionEntryId) {
      // If they shared a story, the next question follows on from it (Token Factory embeddings).
      let thread = null;
      if (notes.story) thread = { text: notes.story };
      await this.questions.resolve(user, parent.id, call.questionEntryId, "talked", thread);
    }

    const saved = await this.repo.saveDebrief(call.id, {
      actualAwkward: fields.actualAwkward,
      actualJoy: fields.actualJoy,
      askedQuestion: fields.askedQuestion,
      voiceNoteKey,
      transcript,
      story: notes.story,
      followUp: notes.followUp,
      mood: judgement?.mood ?? null,
      keepStory: judgement?.keepStory ?? null,
    });

    // Prism decides what's worth keeping; the Family Book only gets real stories.
    if (saved.keepStory && saved.story) {
      await this.stories.keepFromCheckIn(user, parent, saved.id, saved.story);
    }
    return this.view(user, parent, saved);
  }

  private async view(user: User, parent: Parent, call: Call): Promise<CallView> {
    const question = await this.findQuestion(user, parent, call.questionEntryId);
    const checkIns = await this.repo.listDebriefed(parent.id);

    let questionText: LocalizedText | null = null;
    if (question) questionText = question.forMe;

    return { call, question: questionText, insight: callInsight(checkIns) };
  }

  /** A guess is required until the user is calibrated; after that it's optional. */
  private async checkForecast(parent: Parent, input: StartCall) {
    const awkward = input.forecastAwkward ?? null;
    const joy = input.forecastJoy ?? null;
    const hasGuess = awkward !== null && joy !== null;
    if (hasGuess) return { awkward, joy };

    const insight = callInsight(await this.repo.listDebriefed(parent.id));
    if (insight.calibrated) return { awkward: null, joy: null };

    const missing: Record<string, string> = {};
    if (awkward === null) missing.forecastAwkward = "Pick a number";
    if (joy === null) missing.forecastJoy = "Pick a number";
    throw validationFailed(missing);
  }

  private async findCall(user: User, callId: string): Promise<Call> {
    const call = await this.repo.findForUser(user.id, callId);
    if (!call) throw notFound("Call");
    return call;
  }

  private async findQuestion(user: User, parent: Parent, entryId: string | null): Promise<PlannedQuestion | null> {
    if (!entryId) return null;
    return this.questions.plannedQuestion(user, parent, entryId);
  }

  private async saveVoiceNote(callId: string, note: VoiceNote | null): Promise<string | null> {
    if (!note) return null;
    const key = `voice-notes/${callId}.${extensionFor(note)}`;
    await this.storage.put(key, note.data, note.contentType);
    return key;
  }

  /** Null when there's no note, or Saaras couldn't be reached. */
  private async transcribe(note: VoiceNote | null): Promise<string | null> {
    if (!note) return null;
    try {
      const transcript = await this.speechToText.transcribe(note);
      if (transcript.text === "") return null;
      return transcript.text;
    } catch (e) {
      console.warn(`Saving the check-in without a transcript: ${(e as Error).message}`);
      return null;
    }
  }

  /** Sarvam Prism's view of the voice note. Null when there's no note or Prism can't be reached. */
  private async judge(transcript: string | null, parent: Parent): Promise<CheckInJudgement | null> {
    if (!transcript) return null;
    try {
      return await this.checkInJudge.judge({ transcript, parentName: parent.name });
    } catch (e) {
      console.warn(`Saving the check-in without Prism's judgement: ${(e as Error).message}`);
      return null;
    }
  }

  private async extractStory(
    transcript: string | null,
    user: User,
    parent: Parent,
    question: PlannedQuestion | null,
  ): Promise<StoryNotes> {
    const empty: StoryNotes = { story: null, followUp: null };
    if (!transcript) return empty;

    let questionText: string | null = null;
    if (question) questionText = question.textEn;

    try {
      return await this.storyExtractor.extract({
        transcript,
        parentName: parent.name,
        relation: parent.relation,
        question: questionText,
        replyLanguage: user.language as LanguageCode,
      });
    } catch (e) {
      console.warn(`Saving the check-in without story notes: ${(e as Error).message}`);
      return empty;
    }
  }
}

const EXTENSIONS: Record<string, string> = {
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
  "audio/webm": "webm",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
};

function extensionFor(note: VoiceNote): string {
  const type = note.contentType.split(";")[0] ?? "";
  const fromType = EXTENSIONS[type];
  if (fromType) return fromType;

  const fromName = note.fileName.split(".").pop();
  if (fromName && /^[a-z0-9]{2,5}$/i.test(fromName)) return fromName.toLowerCase();
  return "bin";
}
