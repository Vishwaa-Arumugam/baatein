import { eq } from "drizzle-orm";
import type { User } from "../../../domain/models.js";
import type { UsersRepository } from "../../../ports/repositories.js";
import type { Db } from "./client.js";
import { users } from "./schema.js";

export class PostgresUsersRepository implements UsersRepository {
  constructor(private readonly db: Db) {}

  async create(data: Parameters<UsersRepository["create"]>[0]): Promise<User> {
    const [row] = await this.db.insert(users).values(data).returning();
    return row!;
  }

  async findByTokenHash(tokenHash: string): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.tokenHash, tokenHash)).limit(1);
    return row ?? null;
  }

  async setVoice(id: string, voiceId: string | null): Promise<User> {
    let consentAt: Date | null = null;
    if (voiceId) consentAt = new Date();
    const [row] = await this.db.update(users).set({ voiceId, voiceConsentAt: consentAt }).where(eq(users.id, id)).returning();
    return row!;
  }

  async update(id: string, patch: Parameters<UsersRepository["update"]>[1]): Promise<User | null> {
    const [row] = await this.db.update(users).set(patch).where(eq(users.id, id)).returning();
    return row ?? null;
  }
}
