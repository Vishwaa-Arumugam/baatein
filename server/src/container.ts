import { createLanguageProviders } from "./adapters/language-providers.js";
import { createDatabase } from "./adapters/persistence/postgres/client.js";
import { PostgresParentsRepository } from "./adapters/persistence/postgres/parents-repository.js";
import { PostgresQuestionsRepository } from "./adapters/persistence/postgres/questions-repository.js";
import { PostgresTranslationsRepository } from "./adapters/persistence/postgres/translations-repository.js";
import { PostgresUsersRepository } from "./adapters/persistence/postgres/users-repository.js";
import type { Env } from "./config/env.js";
import { ParentsService } from "./modules/parents/service.js";
import { QuestionLocalizer } from "./modules/questions/localizer.js";
import { QuestionsService } from "./modules/questions/service.js";
import { UsersService } from "./modules/users/service.js";

// The one place that decides which real implementations are used (the "composition root").
export function createContainer(env: Env) {
  refuseRealProvidersInTests(env);

  const database = createDatabase(env.DATABASE_URL);
  const { voice, translator, speech, storage } = createLanguageProviders(env);

  const users = new UsersService(new PostgresUsersRepository(database.db));
  const parents = new ParentsService(new PostgresParentsRepository(database.db));

  const translations = new PostgresTranslationsRepository(database.db);
  const localizer = new QuestionLocalizer(translations, translator, speech, storage);
  const questions = new QuestionsService(new PostgresQuestionsRepository(database.db), parents, localizer);

  return { database, voice, translator, speech, storage, users, parents, questions };
}

export type Container = ReturnType<typeof createContainer>;

/** Tests must never spend Sarvam credits. */
function refuseRealProvidersInTests(env: Env) {
  const runningTests = Boolean(process.env.VITEST);
  if (runningTests && !env.USE_FAKES) {
    throw new Error("Tests must run with USE_FAKES=true so they never spend Sarvam credits");
  }
}
