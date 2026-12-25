import { SarvamAIClient } from "sarvamai";
import { createDatabase } from "./adapters/persistence/postgres/client.js";
import { PostgresParentsRepository } from "./adapters/persistence/postgres/parents-repository.js";
import { PostgresUsersRepository } from "./adapters/persistence/postgres/users-repository.js";
import type { Env } from "./config/env.js";
import { ParentsService } from "./modules/parents/service.js";
import { UsersService } from "./modules/users/service.js";

// The one place that decides which real implementations are used (the "composition root").
export function createContainer(env: Env) {
  const database = createDatabase(env.DATABASE_URL);
  return {
    database,
    // The key lives only on the server; the mobile app never sees it.
    sarvam: env.SARVAM_API_KEY ? new SarvamAIClient({ apiSubscriptionKey: env.SARVAM_API_KEY }) : null,
    users: new UsersService(new PostgresUsersRepository(database.db)),
    parents: new ParentsService(new PostgresParentsRepository(database.db)),
  };
}

export type Container = ReturnType<typeof createContainer>;
