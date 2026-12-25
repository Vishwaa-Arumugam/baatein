import { SarvamAIClient } from "sarvamai";
import { FakeSpeechSynthesizer, FakeTranslator } from "./adapters/fakes/language.js";
import { FallbackTranslator } from "./adapters/composite/fallback-translator.js";
import { UnavailableSpeechSynthesizer, UnavailableTranslator } from "./adapters/fakes/unavailable.js";
import { createDatabase } from "./adapters/persistence/postgres/client.js";
import { PostgresParentsRepository } from "./adapters/persistence/postgres/parents-repository.js";
import { PostgresQuestionsRepository } from "./adapters/persistence/postgres/questions-repository.js";
import { PostgresTranslationsRepository } from "./adapters/persistence/postgres/translations-repository.js";
import { PostgresUsersRepository } from "./adapters/persistence/postgres/users-repository.js";
import { SarvamSpeechSynthesizer } from "./adapters/sarvam/speech.js";
import { SarvamMayuraTranslator } from "./adapters/sarvam/mayura-translator.js";
import { SarvamTranslator } from "./adapters/sarvam/translator.js";
import { LocalDiskStorage, MemoryStorage } from "./adapters/storage/local-disk.js";
import type { Env } from "./config/env.js";
import { ParentsService } from "./modules/parents/service.js";
import { QuestionLocalizer } from "./modules/questions/localizer.js";
import { QuestionsService } from "./modules/questions/service.js";
import { UsersService } from "./modules/users/service.js";

// The one place that decides which real implementations are used (the "composition root").
export function createContainer(env: Env) {
  if (process.env.VITEST && !env.USE_FAKES) {
    throw new Error("Tests must run with USE_FAKES=true so they never spend Sarvam credits");
  }

  const database = createDatabase(env.DATABASE_URL);
  // The key lives only on the server; the mobile app never sees it.
  const sarvam = !env.USE_FAKES && env.SARVAM_API_KEY ? new SarvamAIClient({ apiSubscriptionKey: env.SARVAM_API_KEY }) : null;
  const voice = env.USE_FAKES ? "fake" : sarvam ? "sarvam" : "off";

  const translator = env.USE_FAKES
    ? new FakeTranslator()
    : sarvam
      ? new FallbackTranslator(
          env.TRANSLATOR === "mayura"
            ? [new SarvamMayuraTranslator(sarvam), new SarvamTranslator(sarvam)]
            : [new SarvamTranslator(sarvam), new SarvamMayuraTranslator(sarvam)],
        )
      : new UnavailableTranslator();
  const speech = env.USE_FAKES
    ? new FakeSpeechSynthesizer()
    : sarvam
      ? new SarvamSpeechSynthesizer(sarvam)
      : new UnavailableSpeechSynthesizer();
  const storage = env.USE_FAKES ? new MemoryStorage() : new LocalDiskStorage(env.STORAGE_DIR);

  const parents = new ParentsService(new PostgresParentsRepository(database.db));
  const localizer = new QuestionLocalizer(new PostgresTranslationsRepository(database.db), translator, speech, storage);

  return {
    database,
    voice,
    translator,
    speech,
    storage,
    users: new UsersService(new PostgresUsersRepository(database.db)),
    parents,
    questions: new QuestionsService(new PostgresQuestionsRepository(database.db), parents, localizer),
  };
}

export type Container = ReturnType<typeof createContainer>;
