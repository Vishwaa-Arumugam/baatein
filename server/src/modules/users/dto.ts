import type { LanguageCode, UserDto } from "@baatein/contracts";
import type { User } from "../../domain/models.js";

// Never send token_hash to the app.
export const toUserDto = (u: User): UserDto => ({
  id: u.id,
  name: u.name,
  language: u.language as LanguageCode,
  hasOwnVoice: u.voiceId !== null,
  createdAt: u.createdAt.toISOString(),
  updatedAt: u.updatedAt.toISOString(),
});
