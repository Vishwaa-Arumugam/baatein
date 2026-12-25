import { and, eq } from "drizzle-orm";
import type { QuestionTranslation } from "../../../domain/models.js";
import type { TranslationKey, TranslationsRepository } from "../../../ports/repositories.js";
import type { Db } from "./client.js";
import { questionTranslations as t } from "./schema.js";

const byKey = (k: TranslationKey) =>
  and(eq(t.questionId, k.questionId), eq(t.language, k.language), eq(t.addressee, k.addressee));

export class PostgresTranslationsRepository implements TranslationsRepository {
  constructor(private readonly db: Db) {}

  async find(key: TranslationKey): Promise<QuestionTranslation | null> {
    const [row] = await this.db.select().from(t).where(byKey(key)).limit(1);
    return row ?? null;
  }

  async save(row: TranslationKey & { text: string }): Promise<void> {
    await this.db.insert(t).values(row).onConflictDoNothing();
  }

  async setAudioKey(key: TranslationKey, audioKey: string): Promise<void> {
    await this.db.update(t).set({ audioKey }).where(byKey(key));
  }
}
