import { desc, eq } from "drizzle-orm";
import type { NewStory, Story } from "../../../domain/models.js";
import type { StoriesRepository } from "../../../ports/repositories.js";
import type { Db } from "./client.js";
import { stories } from "./schema.js";

export class PostgresStoriesRepository implements StoriesRepository {
  constructor(private readonly db: Db) {}

  async create(story: NewStory): Promise<Story> {
    const [row] = await this.db.insert(stories).values(story).returning();
    return row!;
  }

  async findById(id: string): Promise<Story | null> {
    const [row] = await this.db.select().from(stories).where(eq(stories.id, id));
    return row ?? null;
  }

  listForParent(parentId: string): Promise<Story[]> {
    return this.db.select().from(stories).where(eq(stories.parentId, parentId)).orderBy(desc(stories.createdAt));
  }
}
