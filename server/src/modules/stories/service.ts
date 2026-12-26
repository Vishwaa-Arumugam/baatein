import type { Parent, Story, User } from "../../domain/models.js";
import type { StoriesRepository } from "../../ports/repositories.js";
import type { ParentsService } from "../parents/service.js";

/** The Family Book: the stories each parent has shared. */
export class StoriesService {
  constructor(
    private readonly repo: StoriesRepository,
    private readonly parents: ParentsService,
  ) {}

  async list(user: User, parentId: string): Promise<Story[]> {
    const parent = await this.parents.get(user.id, parentId);
    return this.repo.listForParent(parent.id);
  }

  /** Called after a check-in when Sarvam Prism decides the story is worth keeping. */
  keepFromCheckIn(user: User, parent: Parent, callId: string, text: string): Promise<Story> {
    return this.repo.create({
      parentId: parent.id,
      source: "check-in",
      callId,
      title: null,
      text,
      language: user.language,
    });
  }
}
