import { createHash, randomBytes } from "node:crypto";
import type { ProfileFields, User } from "../../domain/models.js";
import type { LanguageCode } from "@baatein/contracts";
import type { VoiceNote } from "../../ports/conversation.js";
import type { VoiceCloner } from "../../ports/language.js";
import type { UsersRepository } from "../../ports/repositories.js";

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export class UsersService {
  constructor(
    private readonly repo: UsersRepository,
    private readonly cloner: VoiceCloner,
  ) {}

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

  /** Saves the user's own voice (only after they consented). Replaces any earlier one. */
  async saveOwnVoice(user: User, sample: VoiceNote): Promise<User> {
    const voiceId = await this.cloner.createVoice(sample, `baatein-${user.id}`, user.language as LanguageCode);
    if (user.voiceId) await this.forgetVoice(user.voiceId);
    return this.repo.setVoice(user.id, voiceId);
  }

  /** Deletes the cloned voice from Sarvam and from Baatein. */
  async deleteOwnVoice(user: User): Promise<User> {
    if (user.voiceId) await this.forgetVoice(user.voiceId);
    return this.repo.setVoice(user.id, null);
  }

  private async forgetVoice(voiceId: string) {
    try {
      await this.cloner.deleteVoice(voiceId);
    } catch (e) {
      console.warn(`Couldn't delete the old voice at Sarvam: ${(e as Error).message}`);
    }
  }
}
