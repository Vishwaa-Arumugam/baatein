import { addresseeFor, audienceFor, type Addressee, type LadderProgress, type LanguageCode, type LocalizedText } from "@baatein/contracts";
import { notFound } from "../../core/errors.js";
import type { Parent, Question, QuestionEntry, User } from "../../domain/models.js";
import type { QuestionsRepository } from "../../ports/repositories.js";
import type { ParentsService } from "../parents/service.js";
import { QUESTION_BANK } from "./bank.js";
import type { QuestionTexts } from "./dto.js";
import { closestLevelCandidates, ladderProgress, newestResolvedFirst, pickNextQuestion } from "./ladder.js";
import type { QuestionLocalizer } from "./localizer.js";
import type { QuestionThreader, StoryThread } from "./threading.js";

export type LocalizedEntry = { entry: QuestionEntry; texts: QuestionTexts };
export type CurrentQuestion = { question: LocalizedEntry | null; progress: LadderProgress };

/** A question chosen for a call: its English text and how the user sees it. */
export type PlannedQuestion = { entryId: string; textEn: string; forMe: LocalizedText };

/** "translate" may call Sarvam; "saved" only reads what's already been translated (free). */
type TextMode = "translate" | "saved";

export class QuestionsService {
  constructor(
    private readonly repo: QuestionsRepository,
    private readonly parents: ParentsService,
    private readonly localizer: QuestionLocalizer,
    private readonly threader: QuestionThreader,
  ) {}

  syncBank(): Promise<void> {
    return this.repo.syncBank(QUESTION_BANK);
  }

  /** This week's question for a parent, in the user's language (and the parent's, if different). */
  async current(user: User, parentId: string): Promise<CurrentQuestion> {
    // parents.get throws 404 if this isn't the user's parent.
    const parent = await this.parents.get(user.id, parentId);
    return this.localizedCurrent(user, parent);
  }

  /**
   * Marks the current question talked or skipped, then returns the next one.
   * With a `thread` (what the parent just shared), the next question follows on from it.
   */
  async resolve(
    user: User,
    parentId: string,
    entryId: string,
    status: "talked" | "skipped",
    thread: StoryThread | null = null,
  ): Promise<CurrentQuestion> {
    const parent = await this.parents.get(user.id, parentId);
    // If entryId isn't current any more (e.g. a double tap), nothing changes and we return the current one.
    await this.repo.resolve(parent.id, entryId, status);
    return this.localizedCurrent(user, parent, thread);
  }

  /** Questions already talked about, newest first. Uses saved translations only, so it never costs credits. */
  async talked(user: User, parentId: string): Promise<LocalizedEntry[]> {
    const parent = await this.parents.get(user.id, parentId);
    const entries = await this.repo.listEntries(parent.id);

    const talked = entries.filter((e) => e.status === "talked");
    talked.sort(newestResolvedFirst);

    const results: LocalizedEntry[] = [];
    for (const entry of talked) {
      const texts = await this.texts(entry.question, user, parent, "saved");
      results.push({ entry, texts });
    }
    return results;
  }

  /** Storage key of the spoken question: in the user's language ("me") or the parent's ("parent"). */
  async audio(user: User, parentId: string, entryId: string, target: "me" | "parent"): Promise<string> {
    const parent = await this.parents.get(user.id, parentId);
    const entries = await this.repo.listEntries(parent.id);
    const entry = entries.find((e) => e.id === entryId);
    if (!entry) throw notFound("Question");

    const addressee = addresseeFor(parent.relation);
    if (target === "parent" && user.voiceId) {
      // The parent's version, in the user's own voice: hear yourself say it, then say it.
      return this.localizer.ownVoiceAudioKey(entry.question, parent.language as LanguageCode, addressee, user.voiceId);
    }

    let language = user.language;
    if (target === "parent") language = parent.language;
    return this.localizer.audioKey(entry.question, language as LanguageCode, addressee);
  }

  /** One of the parent's questions, in the user's language. Only reads saved translations (free). */
  async plannedQuestion(user: User, parent: Parent, entryId: string): Promise<PlannedQuestion | null> {
    const entries = await this.repo.listEntries(parent.id);
    const entry = entries.find((e) => e.id === entryId);
    if (!entry) return null;

    const forMe = await this.textIn(entry.question, user.language, addresseeFor(parent.relation), "saved");
    return { entryId: entry.id, textEn: entry.question.textEn, forMe };
  }

  private async localizedCurrent(user: User, parent: Parent, thread: StoryThread | null = null): Promise<CurrentQuestion> {
    const { entry, progress } = await this.ensureCurrent(parent, thread);
    if (!entry) return { question: null, progress };

    const texts = await this.texts(entry.question, user, parent, "translate");
    return { question: { entry, texts }, progress };
  }

  /** The question for the user, plus the parent's version when they speak a different language. */
  private async texts(question: Question, user: User, parent: Parent, mode: TextMode): Promise<QuestionTexts> {
    const addressee = addresseeFor(parent.relation);
    const forMe = await this.textIn(question, user.language, addressee, mode);

    let forParent: LocalizedText | null = null;
    if (parent.language !== user.language) {
      forParent = await this.textIn(question, parent.language, addressee, mode);
    }

    return { forMe, forParent };
  }

  private textIn(question: Question, language: string, addressee: Addressee, mode: TextMode): Promise<LocalizedText> {
    const code = language as LanguageCode;
    if (mode === "saved") return this.localizer.savedText(question, code, addressee);
    return this.localizer.text(question, code, addressee);
  }

  /** Returns the parent's current question, giving them a new one if they don't have one. */
  private async ensureCurrent(parent: Parent, thread: StoryThread | null) {
    let entries = await this.repo.listEntries(parent.id);

    if (!findCurrent(entries)) {
      const assigned = await this.assignNextQuestion(parent, entries, thread);
      if (assigned) entries = await this.repo.listEntries(parent.id);
    }

    return { entry: findCurrent(entries), progress: ladderProgress(entries) };
  }

  /** Returns false when there's nothing left to ask. */
  private async assignNextQuestion(parent: Parent, entries: QuestionEntry[], thread: StoryThread | null): Promise<boolean> {
    const bank = await this.repo.listActive();
    const audience = audienceFor(parent.relation);

    if (thread) {
      const threaded = await this.pickThreaded(bank, entries, audience, thread);
      if (threaded) {
        await this.repo.assign(parent.id, threaded.id, thread.text);
        return true;
      }
    }

    const next = pickNextQuestion(bank, entries, audience);
    if (!next) return false;
    await this.repo.assign(parent.id, next.id);
    return true;
  }

  /** The question that best follows on from what the parent said; null to use the normal order. */
  private async pickThreaded(
    bank: Question[],
    entries: QuestionEntry[],
    audience: ReturnType<typeof audienceFor>,
    thread: StoryThread,
  ): Promise<Question | null> {
    const candidates = closestLevelCandidates(bank, entries, audience);
    // With one option or none, there's nothing to choose between.
    if (candidates.length < 2) return null;
    try {
      return await this.threader.closest(candidates, thread);
    } catch (e) {
      console.warn(`Picking the next question in the usual order: ${(e as Error).message}`);
      return null;
    }
  }
}

function findCurrent(entries: QuestionEntry[]): QuestionEntry | null {
  const current = entries.find((e) => e.status === "current");
  return current ?? null;
}
