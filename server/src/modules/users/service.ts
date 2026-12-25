import { createHash, randomBytes } from "node:crypto";
import type { ProfileFields, User } from "../../domain/models.js";
import type { UsersRepository } from "../../ports/repositories.js";

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export class UsersService {
  constructor(private readonly repo: UsersRepository) {}

  /** Creates a profile and a random login token. Only the token's hash is saved. */
  async register(input: ProfileFields): Promise<{ user: User; token: string }> {
    const token = randomBytes(32).toString("base64url");
    const user = await this.repo.create({ ...input, tokenHash: hashToken(token) });
    return { user, token };
  }

  authenticate(token: string): Promise<User | null> {
    return this.repo.findByTokenHash(hashToken(token));
  }

  async updateProfile(user: User, patch: Partial<ProfileFields>): Promise<User> {
    const nothingToChange = Object.keys(patch).length === 0;
    if (nothingToChange) return user;

    const updated = await this.repo.update(user.id, patch);
    if (!updated) return user;
    return updated;
  }
}
