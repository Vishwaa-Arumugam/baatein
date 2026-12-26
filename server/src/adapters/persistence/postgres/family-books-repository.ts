import { desc, eq } from "drizzle-orm";
import type { FamilyBook, NewFamilyBook } from "../../../domain/models.js";
import type { FamilyBooksRepository } from "../../../ports/repositories.js";
import type { Db } from "./client.js";
import { familyBooks } from "./schema.js";

export class PostgresFamilyBooksRepository implements FamilyBooksRepository {
  constructor(private readonly db: Db) {}

  async create(book: NewFamilyBook): Promise<FamilyBook> {
    const [row] = await this.db.insert(familyBooks).values(book).returning();
    return row!;
  }

  async latestForParent(parentId: string): Promise<FamilyBook | null> {
    const [row] = await this.db
      .select()
      .from(familyBooks)
      .where(eq(familyBooks.parentId, parentId))
      .orderBy(desc(familyBooks.createdAt))
      .limit(1);
    return row ?? null;
  }

  async markReady(id: string, translatedKey: string | null): Promise<void> {
    await this.db.update(familyBooks).set({ status: "ready", translatedKey }).where(eq(familyBooks.id, id));
  }

  async markFailed(id: string, error: string): Promise<void> {
    await this.db.update(familyBooks).set({ status: "failed", error }).where(eq(familyBooks.id, id));
  }
}
