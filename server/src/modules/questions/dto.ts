import type { LocalizedText, QuestionDto } from "@baatein/contracts";
import type { QuestionEntry } from "../../domain/models.js";

export type QuestionTexts = { forMe: LocalizedText; forParent: LocalizedText | null };

export const toQuestionDto = (e: QuestionEntry, texts: QuestionTexts): QuestionDto => ({
  entryId: e.id,
  level: e.question.level,
  theme: e.question.theme,
  textEn: e.question.textEn,
  forMe: texts.forMe,
  forParent: texts.forParent,
  status: e.status,
  because: e.because,
  assignedAt: e.assignedAt.toISOString(),
  resolvedAt: e.resolvedAt?.toISOString() ?? null,
});
