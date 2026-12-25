import { and, asc, desc, eq, gte } from "drizzle-orm";
import type { Call, CallDebrief, NewCall } from "../../../domain/models.js";
import type { CallsRepository } from "../../../ports/repositories.js";
import type { Db } from "./client.js";
import { callSessions, parents } from "./schema.js";

export class PostgresCallsRepository implements CallsRepository {
  constructor(private readonly db: Db) {}

  async create(data: NewCall): Promise<Call> {
    const [row] = await this.db.insert(callSessions).values(data).returning();
    return row!;
  }

  async findForUser(userId: string, callId: string): Promise<Call | null> {
    // Join to parents so another user's call looks exactly like a missing one.
    const rows = await this.db
      .select({ call: callSessions })
      .from(callSessions)
      .innerJoin(parents, eq(callSessions.parentId, parents.id))
      .where(and(eq(callSessions.id, callId), eq(parents.userId, userId)))
      .limit(1);

    const first = rows[0];
    if (!first) return null;
    return first.call;
  }

  async saveDebrief(callId: string, debrief: CallDebrief): Promise<Call> {
    const [row] = await this.db
      .update(callSessions)
      .set({ ...debrief, status: "debriefed", debriefedAt: new Date() })
      .where(eq(callSessions.id, callId))
      .returning();
    return row!;
  }

  listDebriefed(parentId: string): Promise<Call[]> {
    return this.db
      .select()
      .from(callSessions)
      .where(and(eq(callSessions.parentId, parentId), eq(callSessions.status, "debriefed")))
      .orderBy(asc(callSessions.debriefedAt));
  }

  async findPlannedSince(parentId: string, since: Date): Promise<Call | null> {
    const [row] = await this.db
      .select()
      .from(callSessions)
      .where(
        and(
          eq(callSessions.parentId, parentId),
          eq(callSessions.status, "planned"),
          gte(callSessions.createdAt, since),
        ),
      )
      .orderBy(desc(callSessions.createdAt))
      .limit(1);
    return row ?? null;
  }
}
