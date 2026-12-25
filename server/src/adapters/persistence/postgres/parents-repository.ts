import { and, asc, eq } from "drizzle-orm";
import type { Parent, ParentFields } from "../../../domain/models.js";
import type { ParentsRepository } from "../../../ports/repositories.js";
import type { Db } from "./client.js";
import { parents } from "./schema.js";

// Every query filters by user_id too, so one user can never touch another user's parents.
const owned = (userId: string, id: string) => and(eq(parents.id, id), eq(parents.userId, userId));

export class PostgresParentsRepository implements ParentsRepository {
  constructor(private readonly db: Db) {}

  async create(userId: string, data: ParentFields): Promise<Parent> {
    const [row] = await this.db
      .insert(parents)
      .values({ ...data, userId })
      .returning();
    return row!;
  }

  listForUser(userId: string): Promise<Parent[]> {
    return this.db.select().from(parents).where(eq(parents.userId, userId)).orderBy(asc(parents.createdAt));
  }

  async findForUser(userId: string, id: string): Promise<Parent | null> {
    const [row] = await this.db.select().from(parents).where(owned(userId, id)).limit(1);
    return row ?? null;
  }

  async updateForUser(userId: string, id: string, patch: Partial<ParentFields>): Promise<Parent | null> {
    const [row] = await this.db.update(parents).set(patch).where(owned(userId, id)).returning();
    return row ?? null;
  }

  async deleteForUser(userId: string, id: string): Promise<boolean> {
    const deleted = await this.db.delete(parents).where(owned(userId, id)).returning({ id: parents.id });
    return deleted.length > 0;
  }
}
