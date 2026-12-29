import { and, desc, eq } from "drizzle-orm";
import type { KahaaniCall } from "../../../domain/models.js";
import type { KahaaniRepository, KahaaniResult, KahaaniWithFamily } from "../../../ports/repositories.js";
import type { Db } from "./client.js";
import { kahaaniCalls, parents, users } from "./schema.js";

export class PostgresKahaaniRepository implements KahaaniRepository {
  constructor(private readonly db: Db) {}

  async create(parentId: string, tokenHash: string, echoCallId: string | null): Promise<KahaaniCall> {
    const [row] = await this.db.insert(kahaaniCalls).values({ parentId, tokenHash, echoCallId }).returning();
    return row!;
  }

  async findByTokenHash(tokenHash: string): Promise<KahaaniWithFamily | null> {
    const [row] = await this.db
      .select({ kahaani: kahaaniCalls, parent: parents, user: users })
      .from(kahaaniCalls)
      .innerJoin(parents, eq(parents.id, kahaaniCalls.parentId))
      .innerJoin(users, eq(users.id, parents.userId))
      .where(eq(kahaaniCalls.tokenHash, tokenHash));
    return row ?? null;
  }

  async latestForParent(parentId: string): Promise<KahaaniCall | null> {
    const [row] = await this.db
      .select()
      .from(kahaaniCalls)
      .where(eq(kahaaniCalls.parentId, parentId))
      .orderBy(desc(kahaaniCalls.createdAt))
      .limit(1);
    return row ?? null;
  }

  async finish(id: string, result: KahaaniResult): Promise<KahaaniCall | null> {
    const [row] = await this.db
      .update(kahaaniCalls)
      .set({ ...result, status: "done", finishedAt: new Date() })
      .where(and(eq(kahaaniCalls.id, id), eq(kahaaniCalls.status, "waiting")))
      .returning();
    return row ?? null;
  }
}
