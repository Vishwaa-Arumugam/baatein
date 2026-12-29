import { createLanguageProviders } from "./adapters/language-providers.js";
import { createDatabase } from "./adapters/persistence/postgres/client.js";
import { PostgresCallsRepository } from "./adapters/persistence/postgres/calls-repository.js";
import { PostgresFamilyBooksRepository } from "./adapters/persistence/postgres/family-books-repository.js";
import { PostgresKahaaniRepository } from "./adapters/persistence/postgres/kahaani-repository.js";
import { PostgresStoriesRepository } from "./adapters/persistence/postgres/stories-repository.js";
import { PostgresParentsRepository } from "./adapters/persistence/postgres/parents-repository.js";
import { PostgresQuestionsRepository } from "./adapters/persistence/postgres/questions-repository.js";
import { PostgresTranslationsRepository } from "./adapters/persistence/postgres/translations-repository.js";
import { PostgresUsersRepository } from "./adapters/persistence/postgres/users-repository.js";
import type { Env } from "./config/env.js";
import { CallsService } from "./modules/calls/service.js";
import { KahaaniService } from "./modules/kahaani/service.js";
import { ParentsService } from "./modules/parents/service.js";
import { QuestionLocalizer } from "./modules/questions/localizer.js";
import { QuestionsService } from "./modules/questions/service.js";
import { QuestionThreader } from "./modules/questions/threading.js";
import { StoriesService } from "./modules/stories/service.js";
import { UsersService } from "./modules/users/service.js";

// The one place that decides which real implementations are used (the "composition root").
export function createContainer(env: Env) {
  refuseRealProvidersInTests(env);

  const database = createDatabase(env.DATABASE_URL);
  const providers = createLanguageProviders(env);

  const users = new UsersService(new PostgresUsersRepository(database.db), providers.voiceCloner);
  const parents = new ParentsService(new PostgresParentsRepository(database.db));

  const translations = new PostgresTranslationsRepository(database.db);
  const localizer = new QuestionLocalizer(
    translations,
    providers.translator,
    providers.speech,
    providers.storage,
    providers.voiceCloner,
  );
  const questionsRepo = new PostgresQuestionsRepository(database.db);
  const threader = new QuestionThreader(providers.embedder, questionsRepo);
  const questions = new QuestionsService(questionsRepo, parents, localizer, threader);

  const stories = new StoriesService(
    new PostgresStoriesRepository(database.db),
    new PostgresFamilyBooksRepository(database.db),
    parents,
    providers.storage,
    providers.storyDictator,
    providers.bookTranslator,
    providers.documentReader,
  );

  const callsRepo = new PostgresCallsRepository(database.db);
  const calls = new CallsService(
    callsRepo,
    parents,
    questions,
    providers.storage,
    providers.speechToText,
    providers.storyExtractor,
    providers.checkInJudge,
    stories,
  );

  const kahaani = new KahaaniService(
    new PostgresKahaaniRepository(database.db),
    callsRepo,
    parents,
    stories,
    providers.voiceAgent,
    providers.translator,
    providers.storyExtractor,
  );

  return { database, ...providers, users, parents, questions, calls, stories, kahaani };
}

export type Container = ReturnType<typeof createContainer>;

/** Tests must never spend Sarvam credits. */
function refuseRealProvidersInTests(env: Env) {
  const runningTests = Boolean(process.env.VITEST);
  if (runningTests && !env.USE_FAKES) {
    throw new Error("Tests must run with USE_FAKES=true so they never spend Sarvam credits");
  }
}
