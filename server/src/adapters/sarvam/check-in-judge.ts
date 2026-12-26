import type { SarvamAIClient } from "sarvamai";
import type { CheckInJudge, CheckInJudgement, Mood } from "../../ports/conversation.js";
import { toProviderError } from "./errors.js";

const MOODS: readonly Mood[] = ["warm", "okay", "low"];

/**
 * Sarvam Prism (Decisions API): two quick decisions about an after-call voice note,
 * each with a calibrated probability instead of generated text.
 */
export class SarvamCheckInJudge implements CheckInJudge {
  constructor(private readonly client: SarvamAIClient) {}

  async judge({ transcript, parentName }: { transcript: string; parentName: string }): Promise<CheckInJudgement> {
    console.log(`[sarvam] sarvam-prism judge check-in (${transcript.length} chars)`);
    try {
      const response = await this.client.decisions.create({
        model: "sarvam-prism",
        state: { parent: parentName, voiceNote: transcript },
        questions: {
          keep: {
            type: "noul",
            instructions: `Does this voice note, recorded after a phone call, contain a story, memory or personal detail that ${parentName} shared and that the family would want to keep?`,
            criteria: {
              true: `${parentName} shared a memory, a story, a family detail or something about their life.`,
              false: "Only small talk, logistics, or nothing about their life.",
            },
          },
          mood: {
            type: "choice",
            instructions: `Judging only from the voice note, how did ${parentName} seem on the call?`,
            criteria: {
              warm: "Happy, engaged, chatty, laughing or affectionate.",
              okay: "Fine or neutral; nothing stands out.",
              low: "Tired, sad, lonely, worried, unwell or withdrawn.",
            },
          },
        },
      });
      return toJudgement(response.answers);
    } catch (e) {
      throw toProviderError("Check-in judgement", e);
    }
  }
}

type Answers = Record<string, { type: string; noul?: number; choice?: string }>;

function toJudgement(answers: Answers): CheckInJudgement {
  const keepProbability = answers.keep?.noul ?? 0;
  return { keepStory: keepProbability >= 0.5, mood: toMood(answers.mood?.choice) };
}

function toMood(choice: string | undefined): Mood {
  const found = MOODS.find((mood) => mood === choice);
  if (!found) return "okay";
  return found;
}
