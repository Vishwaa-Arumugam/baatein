import { MAX_LEVEL, TALKS_PER_LEVEL, type Audience, type LadderProgress } from "@baatein/contracts";
import type { Question, QuestionEntry } from "../../domain/models.js";

// Pure functions with no database, so they're easy to test and reason about.

/** Every TALKS_PER_LEVEL conversations unlock the next level. */
export function ladderProgress(entries: readonly QuestionEntry[]): LadderProgress {
  const talkedCount = entries.filter((e) => e.status === "talked").length;
  const levelsEarned = Math.floor(talkedCount / TALKS_PER_LEVEL);
  const unlockedLevel = Math.min(MAX_LEVEL, 1 + levelsEarned);

  let talksToNextLevel: number | null = null;
  if (unlockedLevel < MAX_LEVEL) {
    talksToNextLevel = unlockedLevel * TALKS_PER_LEVEL - talkedCount;
  }

  return { talkedCount, unlockedLevel, talksToNextLevel };
}

/**
 * Picks the parent's next question:
 * 1. one they haven't been asked, closest to their unlocked level (easier before harder);
 * 2. if every question has been asked, the one skipped longest ago comes back;
 * 3. null once they've talked about everything.
 */
export function pickNextQuestion(
  bank: readonly Question[],
  entries: readonly QuestionEntry[],
  audience: Audience,
): Question | null {
  const fresh = pickFreshQuestion(bank, entries, audience);
  if (fresh) return fresh;
  return pickOldestSkipped(entries, audience);
}

/** Sort helper: oldest resolved first. */
export function oldestResolvedFirst(a: QuestionEntry, b: QuestionEntry): number {
  return resolvedTime(a) - resolvedTime(b);
}

/** Sort helper: newest resolved first. */
export function newestResolvedFirst(a: QuestionEntry, b: QuestionEntry): number {
  return resolvedTime(b) - resolvedTime(a);
}

function pickFreshQuestion(bank: readonly Question[], entries: readonly QuestionEntry[], audience: Audience) {
  const candidates = closestLevelCandidates(bank, entries, audience);
  return candidates[0] ?? null;
}

/**
 * Every unasked question at the closest available level, in bank order.
 * The first one is what pickNextQuestion would choose; threading may choose another.
 */
export function closestLevelCandidates(
  bank: readonly Question[],
  entries: readonly QuestionEntry[],
  audience: Audience,
): Question[] {
  const { unlockedLevel } = ladderProgress(entries);
  const askedIds = new Set(entries.map((e) => e.questionId));

  const fresh = bank.filter((q) => suits(q, audience) && !askedIds.has(q.id));
  fresh.sort((a, b) => compareForLevel(a, b, unlockedLevel));

  const first = fresh[0];
  if (!first) return [];
  const bestDistance = levelDistance(first.level, unlockedLevel);
  return fresh.filter((q) => levelDistance(q.level, unlockedLevel) === bestDistance);
}

function pickOldestSkipped(entries: readonly QuestionEntry[], audience: Audience) {
  const skipped = entries.filter((e) => e.status === "skipped" && suits(e.question, audience));
  skipped.sort(oldestResolvedFirst);

  const oldest = skipped[0];
  if (!oldest) return null;
  return oldest.question;
}

function suits(question: Question, audience: Audience): boolean {
  if (!question.active) return false;
  if (question.audience === "any") return true;
  return question.audience === audience;
}

/** Closest level first; within a level, the bank's own order. */
function compareForLevel(a: Question, b: Question, unlockedLevel: number): number {
  const byDistance = levelDistance(a.level, unlockedLevel) - levelDistance(b.level, unlockedLevel);
  if (byDistance !== 0) return byDistance;
  return a.sortOrder - b.sortOrder;
}

/** 0 for the unlocked level, small numbers for easier levels, big numbers for harder ones. */
function levelDistance(level: number, unlockedLevel: number): number {
  if (level === unlockedLevel) return 0;
  if (level < unlockedLevel) return unlockedLevel - level;
  return MAX_LEVEL + level;
}

function resolvedTime(entry: QuestionEntry): number {
  if (!entry.resolvedAt) return 0;
  return entry.resolvedAt.getTime();
}
