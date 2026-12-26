import { and, asc, eq, inArray, notInArray, sql } from "drizzle-orm";
import type { Question, QuestionEntry } from "../../../domain/models.js";
import type { BankQuestion } from "../../../modules/questions/bank.js";
import type { QuestionsRepository } from "../../../ports/repositories.js";
import type { Db } from "./client.js";
import { parentQuestions, questionTranslations, questions } from "./schema.js";

type QuestionRow = typeof questions.$inferSelect;
type EntryRow = typeof parentQuestions.$inferSelect;

/** Postgres error code for "a unique rule was broken". */
const UNIQUE_VIOLATION = "23505";

export class PostgresQuestionsRepository implements QuestionsRepository {
  constructor(private readonly db: Db) {}

  async syncBank(bank: readonly BankQuestion[]): Promise<void> {
    const rows = bank.map(toBankRow);
    const slugs = rows.map((r) => r.slug);

    await this.db.transaction(async (tx) => {
      // If a question's English wording changed, its saved translations and audio are out of date.
      const existing = await tx.select({ id: questions.id, slug: questions.slug, textEn: questions.textEn }).from(questions);
      const rewordedIds = findRewordedIds(existing, rows);
      if (rewordedIds.length > 0) {
        await tx.delete(questionTranslations).where(inArray(questionTranslations.questionId, rewordedIds));
        await tx.update(questions).set({ embedding: null }).where(inArray(questions.id, rewordedIds));
      }

      // Add new questions and update changed ones. "excluded" is Postgres's name for the row we tried to insert.
      await tx
        .insert(questions)
        .values(rows)
        .onConflictDoUpdate({
          target: questions.slug,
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

      // Questions removed from the bank are switched off, not deleted, so history keeps working.
      await tx.update(questions).set({ active: false }).where(notInArray(questions.slug, slugs));
    });
  }

  async listActive(): Promise<Question[]> {
    const rows = await this.db
      .select()
      .from(questions)
      .where(eq(questions.active, true))
      .orderBy(asc(questions.sortOrder));
    return rows.map(toQuestion);
  }

  async listEntries(parentId: string): Promise<QuestionEntry[]> {
    const rows = await this.db
      .select()
      .from(parentQuestions)
      .innerJoin(questions, eq(parentQuestions.questionId, questions.id))
      .where(eq(parentQuestions.parentId, parentId))
      .orderBy(asc(parentQuestions.assignedAt));
    return rows.map((row) => toEntry(row.parent_questions, row.questions));
  }

  async assign(parentId: string, questionId: string, because: string | null = null): Promise<void> {
    try {
      await this.db
        .insert(parentQuestions)
        .values({ parentId, questionId, status: "current", because })
        // A previously skipped question can come back: reuse its row.
        .onConflictDoUpdate({
          target: [parentQuestions.parentId, parentQuestions.questionId],
          set: { status: "current", assignedAt: new Date(), resolvedAt: null, because },
        });
    } catch (e) {
      // Another request gave this parent a current question at the same moment; that one wins.
      if (!isUniqueViolation(e)) throw e;
    }
  }

  async saveEmbeddings(vectors: Map<string, number[]>): Promise<void> {
    for (const [id, embedding] of vectors) {
      await this.db.update(questions).set({ embedding }).where(eq(questions.id, id));
    }
  }

  async resolve(parentId: string, entryId: string, status: "talked" | "skipped"): Promise<boolean> {
    const isTheCurrentEntry = and(
      eq(parentQuestions.id, entryId),
      eq(parentQuestions.parentId, parentId),
      eq(parentQuestions.status, "current"),
    );
    const updated = await this.db
      .update(parentQuestions)
      .set({ status, resolvedAt: new Date() })
      .where(isTheCurrentEntry)
      .returning({ id: parentQuestions.id });
    return updated.length > 0;
  }
}

function toBankRow(question: BankQuestion, index: number) {
  return {
    slug: question.slug,
    level: question.level,
    theme: question.theme,
    textEn: question.textEn,
    audience: question.audience ?? "any",
    sortOrder: index,
    active: true,
  };
}

/** Ids of questions whose English text in the bank differs from the database. */
function findRewordedIds(existing: { id: string; slug: string; textEn: string }[], rows: { slug: string; textEn: string }[]) {
  const newTextBySlug = new Map<string, string>();
  for (const row of rows) newTextBySlug.set(row.slug, row.textEn);

  const ids: string[] = [];
  for (const question of existing) {
    const newText = newTextBySlug.get(question.slug);
    if (newText !== undefined && newText !== question.textEn) ids.push(question.id);
  }
  return ids;
}

function toQuestion(row: QuestionRow): Question {
  return {
    id: row.id,
    slug: row.slug,
    level: row.level,
    theme: row.theme,
    textEn: row.textEn,
    audience: row.audience,
    sortOrder: row.sortOrder,
    active: row.active,
    embedding: row.embedding ?? null,
  };
}

function toEntry(entry: EntryRow, question: QuestionRow): QuestionEntry {
  return { ...entry, question: toQuestion(question) };
}

/** Drizzle may wrap the driver's error, so check the error and its cause. */
function isUniqueViolation(error: unknown): boolean {
  const err = error as { code?: string; cause?: { code?: string } };
  if (err.code === UNIQUE_VIOLATION) return true;
  return err.cause?.code === UNIQUE_VIOLATION;
}
