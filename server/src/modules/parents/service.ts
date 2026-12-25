import { notFound } from "../../core/errors.js";
import type { Parent, ParentFields } from "../../domain/models.js";
import type { ParentsRepository } from "../../ports/repositories.js";

export class ParentsService {
  constructor(private readonly repo: ParentsRepository) {}

  add(userId: string, data: ParentFields): Promise<Parent> {
    return this.repo.create(userId, data);
  }

  list(userId: string): Promise<Parent[]> {
    return this.repo.listForUser(userId);
  }

  async get(userId: string, id: string): Promise<Parent> {
    return (await this.repo.findForUser(userId, id)) ?? throwNotFound();
  }

  async update(userId: string, id: string, patch: Partial<ParentFields>): Promise<Parent> {
    if (Object.keys(patch).length === 0) return this.get(userId, id);
    return (await this.repo.updateForUser(userId, id, patch)) ?? throwNotFound();
  }

  async remove(userId: string, id: string): Promise<void> {
    if (!(await this.repo.deleteForUser(userId, id))) throwNotFound();
  }
}

// Someone else's parent looks exactly like a missing one, so nothing leaks.
function throwNotFound(): never {
  throw notFound("Parent");
}
