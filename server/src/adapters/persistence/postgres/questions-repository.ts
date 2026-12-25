import { and, asc, eq, inArray, notInArray, sql } from "drizzle-orm";
import type { Question, QuestionEntry } from "../../../domain/models.js";
import type { BankQuestion } from "../../../modules/questions/bank.js";
import type { QuestionsRepository } from "../../../ports/repositories.js";
import type { Db } from "./client.js";
import { parentQuestions, questionTranslations, questions } from "./schema.js";

const toQuestion = (row: typeof questions.$inferSelect): Question => ({
  id: row.id,
  slug: row.slug,
  level: row.level,
  theme: row.theme,
  textEn: row.textEn,
  audience: row.audience,
  sortOrder: row.sortOrder,
  active: row.active,
});

/** Postgres error 23505 = a unique rule was broken. Drizzle may wrap the driver's error in `cause`. */
const isUniqueViolation = (e: unknown) => {
  const err = e as { code?: string; cause?: { code?: string } };
  return err.code === "23505" || err.cause?.code === "23505";
};

export class PostgresQuestionsRepository implements QuestionsRepository {
  constructor(private readonly db: Db) {}

  async syncBank(bank: readonly BankQuestion[]): Promise<void> {
    const rows = bank.map((q, i) => ({
      slug: q.slug,
      level: q.level,
      theme: q.theme,
      textEn: q.textEn,
      audience: q.audience ?? "any",
      sortOrder: i,
      active: true,
    }));
    await this.db.transaction(async (tx) => {
      // If a question's English wording changed, its saved translations and audio are out of date.
      const existing = await tx.select({ id: questions.id, slug: questions.slug, textEn: questions.textEn }).from(questions);
      const newText = new Map(rows.map((r) => [r.slug, r.textEn]));
      const changed = existing.filter((q) => newText.has(q.slug) && newText.get(q.slug) !== q.textEn).map((q) => q.id);
      if (changed.length) await tx.delete(questionTranslations).where(inArray(questionTranslations.questionId, changed));

      await tx
        .insert(questions)
        .values(rows)
        .onConflictDoUpdate({
          target: questions.slug,
          // "excluded" is Postgres's name for the row we tried to insert.
          set: {
            level: sql`excluded.level`,
            theme: sql`excluded.theme`,
            textEn: sql`excluded.text_en`,
            audience: sql`excluded.audience`,
            sortOrder: sql`excluded.sort_order`,
            active: true,
            updatedAt: new Date(),
          },
        });
      await tx
        .update(questions)
        .set({ active: false })
        .where(notInArray(questions.slug, rows.map((r) => r.slug)));
    });
  }

  async listActive(): Promise<Question[]> {
    const rows = await this.db.select().from(questions).where(eq(questions.active, true)).orderBy(asc(questions.sortOrder));
    return rows.map(toQuestion);
  }

  async listEntries(parentId: string): Promise<QuestionEntry[]> {
    const rows = await this.db
      .select()
      .from(parentQuestions)
      .innerJoin(questions, eq(parentQuestions.questionId, questions.id))
      .where(eq(parentQuestions.parentId, parentId))
      .orderBy(asc(parentQuestions.assignedAt));
    return rows.map(({ parent_questions: e, questions: q }) => ({ ...e, question: toQuestion(q) }));
  }

  async assign(parentId: string, questionId: string): Promise<void> {
    try {
      await this.db
        .insert(parentQuestions)
        .values({ parentId, questionId, status: "current" })
        .onConflictDoUpdate({
          target: [parentQuestions.parentId, parentQuestions.questionId],
          set: { status: "current", assignedAt: new Date(), resolvedAt: null },
        });
    } catch (e) {
      // Another request gave this parent a current question at the same moment; that one wins.
      if (!isUniqueViolation(e)) throw e;
    }
  }

  async resolve(parentId: string, entryId: string, status: "talked" | "skipped"): Promise<boolean> {
    const updated = await this.db
      .update(parentQuestions)
      .set({ status, resolvedAt: new Date() })
      .where(
        and(
          eq(parentQuestions.id, entryId),
          eq(parentQuestions.parentId, parentId),
          eq(parentQuestions.status, "current"),
        ),
      )
      .returning({ id: parentQuestions.id });
    return updated.length > 0;
  }
}
