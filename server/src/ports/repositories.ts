import type { Parent, ParentFields, ProfileFields, User } from "../domain/models.js";

// "Ports": what the services need from storage. Postgres is one implementation;
// tests or a hosted database could plug in another without touching the services.
export interface UsersRepository {
  create(data: ProfileFields & { tokenHash: string }): Promise<User>;
  findByTokenHash(tokenHash: string): Promise<User | null>;
  update(id: string, patch: Partial<ProfileFields>): Promise<User | null>;
}

export interface ParentsRepository {
  create(userId: string, data: ParentFields): Promise<Parent>;
  listForUser(userId: string): Promise<Parent[]>;
  findForUser(userId: string, id: string): Promise<Parent | null>;
  updateForUser(userId: string, id: string, patch: Partial<ParentFields>): Promise<Parent | null>;
  deleteForUser(userId: string, id: string): Promise<boolean>;
}
