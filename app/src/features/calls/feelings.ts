import type { CallInsight } from "@baatein/contracts";

/** "You guessed 7, it was 2" turned into a short, kind sentence. */
export function awkwardVerdict(guess: number, actual: number): string {
  if (actual < guess) return "Easier than you expected";
  if (actual > guess) return "A bit harder than you expected, and you still called";
  return "Just as you expected";
}

export function joyVerdict(guess: number, actual: number, parentName: string): string {
  if (actual > guess) return `${parentName} was happier than you thought`;
  if (actual < guess) return "Not every call lands, and that's okay";
  return "Just as you expected";
}

/** "Calls with Amma have gone easier than you feared 3 of 4 times." */
export function insightText(insight: CallInsight, parentName: string): string | null {
  if (insight.checkIns < 2) return null;
  return `Calls with ${parentName} have felt easier than you feared ${insight.easierThanFeared} of ${insight.checkIns} times.`;
}
