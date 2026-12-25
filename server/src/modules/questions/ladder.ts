import { MAX_LEVEL, TALKS_PER_LEVEL, type Audience, type LadderProgress } from "@baatein/contracts";
import type { Question, QuestionEntry } from "../../domain/models.js";

// Pure functions with no database, so they're easy to test and reason about.

/** Every TALKS_PER_LEVEL conversations unlock the next level. */
export function ladderProgress(entries: readonly QuestionEntry[]): LadderProgress {
  const talkedCount = entries.filter((e) => e.status === "talked").length;
  const unlockedLevel = Math.min(MAX_LEVEL, 1 + Math.floor(talkedCount / TALKS_PER_LEVEL));
  const talksToNextLevel = unlockedLevel < MAX_LEVEL ? unlockedLevel * TALKS_PER_LEVEL - talkedCount : null;
  return { talkedCount, unlockedLevel, talksToNextLevel };
}

const suits = (q: Question, audience: Audience) => q.active && (q.audience === "any" || q.audience === audience);

/**
 * Picks the parent's next question:
 * 1. one they haven't been asked, at their unlocked level;
 * 2. otherwise the nearest easier level, then the nearest harder one;
 * 3. if every question has been asked, the one skipped longest ago comes back;
 * 4. null once they've talked about everything.
 */
export function pickNextQuestion(
  bank: readonly Question[],
  entries: readonly QuestionEntry[],
  audience: Audience,
): Question | null {
  const { unlockedLevel } = ladderProgress(entries);
  const asked = new Set(entries.map((e) => e.questionId));
  const distance = (level: number) =>
    level === unlockedLevel ? 0 : level < unlockedLevel ? unlockedLevel - level : MAX_LEVEL + level;

  const fresh = bank
    .filter((q) => suits(q, audience) && !asked.has(q.id))
    .sort((a, b) => distance(a.level) - distance(b.level) || a.sortOrder - b.sortOrder);
  if (fresh[0]) return fresh[0];

  const skipped = entries
    .filter((e) => e.status === "skipped" && suits(e.question, audience))
    .sort((a, b) => (a.resolvedAt?.getTime() ?? 0) - (b.resolvedAt?.getTime() ?? 0));
  return skipped[0]?.question ?? null;
}
