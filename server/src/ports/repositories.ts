import type { BankQuestion } from "../modules/questions/bank.js";
import type {
  Addressee,
  Call,
  CallDebrief,
  FamilyBook,
  KahaaniCall,
  NewFamilyBook,
  NewCall,
  NewStory,
  Parent,
  ParentFields,
  ProfileFields,
  Question,
  QuestionEntry,
  QuestionTranslation,
  Story,
  User,
} from "../domain/models.js";

// "Ports": what the services need from storage. Postgres is one implementation;
// tests or a hosted database could plug in another without touching the services.
export interface UsersRepository {
  create(data: ProfileFields & { tokenHash: string }): Promise<User>;
  findByTokenHash(tokenHash: string): Promise<User | null>;
  update(id: string, patch: Partial<ProfileFields>): Promise<User | null>;
  setVoice(id: string, voiceId: string | null): Promise<User>;
}

export interface ParentsRepository {
  create(userId: string, data: ParentFields): Promise<Parent>;
  listForUser(userId: string): Promise<Parent[]>;
  findForUser(userId: string, id: string): Promise<Parent | null>;
  updateForUser(userId: string, id: string, patch: Partial<ParentFields>): Promise<Parent | null>;
  deleteForUser(userId: string, id: string): Promise<boolean>;
}

export interface QuestionsRepository {
  /** Makes the questions table match the bank file: adds new ones, updates changed ones, retires removed ones. */
  syncBank(bank: readonly BankQuestion[]): Promise<void>;
  listActive(): Promise<Question[]>;
  /** Every question this parent has been given, whatever its status. */
  listEntries(parentId: string): Promise<QuestionEntry[]>;
  /** Makes this question the parent's current one (also brings back a previously skipped one). */
  assign(parentId: string, questionId: string, because?: string | null): Promise<void>;
  saveEmbeddings(vectors: Map<string, number[]>): Promise<void>;
  /** Closes the entry only if it's still the current one; returns false otherwise. */
  resolve(parentId: string, entryId: string, status: "talked" | "skipped"): Promise<boolean>;
}

export type TranslationKey = { questionId: string; language: string; addressee: Addressee };

export interface TranslationsRepository {
  find(key: TranslationKey): Promise<QuestionTranslation | null>;
  /** Saves a translation; if one already exists for the key, the existing one is kept. */
  save(row: TranslationKey & { text: string }): Promise<void>;
  setAudioKey(key: TranslationKey, audioKey: string): Promise<void>;
}

export interface CallsRepository {
  create(data: NewCall): Promise<Call>;
  /** The call, only if it belongs to one of this user's parents. */
  findForUser(userId: string, callId: string): Promise<Call | null>;
  saveDebrief(callId: string, debrief: CallDebrief): Promise<Call>;
  /** Finished check-ins for a parent, oldest first. */
  listDebriefed(parentId: string): Promise<Call[]>;
  /** The most recent call that still needs its check-in, if it was started after `since`. */
  findPlannedSince(parentId: string, since: Date): Promise<Call | null>;
}

export interface StoriesRepository {
  create(story: NewStory): Promise<Story>;
  findById(id: string): Promise<Story | null>;
  /** Newest first. */
  listForParent(parentId: string): Promise<Story[]>;
}

export interface FamilyBooksRepository {
  create(book: NewFamilyBook): Promise<FamilyBook>;
  latestForParent(parentId: string): Promise<FamilyBook | null>;
  markReady(id: string, translatedKey: string | null): Promise<void>;
  markFailed(id: string, error: string): Promise<void>;
}

export type KahaaniResult = { interactionId: string; storyId: string | null; followUp: string | null; echo: string | null };

/** A Kahaani link with the parent it's for and the user who made it. */
export type KahaaniWithFamily = { kahaani: KahaaniCall; parent: Parent; user: User };

export interface KahaaniRepository {
  create(parentId: string, tokenHash: string, echoCallId: string | null): Promise<KahaaniCall>;
  findByTokenHash(tokenHash: string): Promise<KahaaniWithFamily | null>;
  latestForParent(parentId: string): Promise<KahaaniCall | null>;
  /** Marks it done only if it's still waiting; returns null if it was already finished. */
  finish(id: string, result: KahaaniResult): Promise<KahaaniCall | null>;
}
