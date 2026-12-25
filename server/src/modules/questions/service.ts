import { addresseeFor, audienceFor, type LadderProgress, type LanguageCode } from "@baatein/contracts";
import { notFound } from "../../core/errors.js";
import type { Parent, QuestionEntry, User } from "../../domain/models.js";
import type { QuestionsRepository } from "../../ports/repositories.js";
import type { ParentsService } from "../parents/service.js";
import { QUESTION_BANK } from "./bank.js";
import type { QuestionTexts } from "./dto.js";
import { ladderProgress, pickNextQuestion } from "./ladder.js";
import type { QuestionLocalizer } from "./localizer.js";

export type LocalizedEntry = { entry: QuestionEntry; texts: QuestionTexts };
export type CurrentQuestion = { question: LocalizedEntry | null; progress: LadderProgress };

export class QuestionsService {
  constructor(
    private readonly repo: QuestionsRepository,
    private readonly parents: ParentsService,
    private readonly localizer: QuestionLocalizer,
  ) {}

  syncBank(): Promise<void> {
    return this.repo.syncBank(QUESTION_BANK);
  }

  /** This week's question for a parent, in the user's language (and the parent's, if different). */
  async current(user: User, parentId: string): Promise<CurrentQuestion> {
    // parents.get throws 404 if this isn't the user's parent.
    return this.localizedCurrent(user, await this.parents.get(user.id, parentId));
  }

  /** Marks the current question talked or skipped, then returns the next one. */
  async resolve(user: User, parentId: string, entryId: string, status: "talked" | "skipped"): Promise<CurrentQuestion> {
    const parent = await this.parents.get(user.id, parentId);
    // If entryId isn't current any more (e.g. a double tap), nothing changes and we just return the current one.
    await this.repo.resolve(parent.id, entryId, status);
    return this.localizedCurrent(user, parent);
  }

  /** Questions already talked about, newest first. Uses saved translations only, so it never costs credits. */
  async talked(user: User, parentId: string): Promise<LocalizedEntry[]> {
    const parent = await this.parents.get(user.id, parentId);
    const entries = (await this.repo.listEntries(parent.id))
      .filter((e) => e.status === "talked")
      .sort((a, b) => (b.resolvedAt?.getTime() ?? 0) - (a.resolvedAt?.getTime() ?? 0));
    return Promise.all(entries.map(async (entry) => ({ entry, texts: await this.texts(entry, user, parent, "saved") })));
  }

  /** Storage key of the spoken question: in the user's language ("me") or the parent's ("parent"). */
  async audio(user: User, parentId: string, entryId: string, target: "me" | "parent"): Promise<string> {
    const parent = await this.parents.get(user.id, parentId);
    const entry = (await this.repo.listEntries(parent.id)).find((e) => e.id === entryId);
    if (!entry) throw notFound("Question");
    const language = (target === "me" ? user.language : parent.language) as LanguageCode;
    return this.localizer.audioKey(entry.question, language, addresseeFor(parent.relation));
  }

  private async localizedCurrent(user: User, parent: Parent): Promise<CurrentQuestion> {
    const { entry, progress } = await this.ensureCurrent(parent);
    return {
      question: entry ? { entry, texts: await this.texts(entry, user, parent, "translate") } : null,
      progress,
    };
  }

  private async texts(entry: QuestionEntry, user: User, parent: Parent, mode: "translate" | "saved"): Promise<QuestionTexts> {
    const addressee = addresseeFor(parent.relation);
    const get = (language: string) =>
      mode === "translate"
        ? this.localizer.text(entry.question, language as LanguageCode, addressee)
        : this.localizer.savedText(entry.question, language as LanguageCode, addressee);
    const [forMe, forParent] = await Promise.all([
      get(user.language),
      parent.language === user.language ? null : get(parent.language),
    ]);
    return { forMe, forParent };
  }

  private async ensureCurrent(parent: Parent): Promise<{ entry: QuestionEntry | null; progress: LadderProgress }> {
    let entries = await this.repo.listEntries(parent.id);
    let entry = entries.find((e) => e.status === "current") ?? null;
    if (!entry) {
      const next = pickNextQuestion(await this.repo.listActive(), entries, audienceFor(parent.relation));
      if (next) {
        await this.repo.assign(parent.id, next.id);
        entries = await this.repo.listEntries(parent.id);
        entry = entries.find((e) => e.status === "current") ?? null;
      }
    }
    return { entry, progress: ladderProgress(entries) };
  }
}
