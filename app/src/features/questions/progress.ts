import { LEVELS, type LadderProgress } from "@baatein/contracts";

/** 2 → "Memory" */
export function levelName(level: number): string {
  const found = LEVELS.find((l) => l.level === level);
  if (!found) return "";
  return found.name;
}

/** "1 more conversation to unlock Level 3" */
export function progressText(progress: LadderProgress): string {
  const remaining = progress.talksToNextLevel;
  if (remaining === null) return "Every level is unlocked";

  let noun = "conversations";
  if (remaining === 1) noun = "conversation";

  return `${remaining} more ${noun} to unlock Level ${progress.unlockedLevel + 1}`;
}
