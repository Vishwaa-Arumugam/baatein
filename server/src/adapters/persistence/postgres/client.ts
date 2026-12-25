import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.js";

export function createDatabase(url: string) {
  const client = postgres(url, { max: 10 });
  const db = drizzle({ client, schema });
  return {
    db,
    /** Cheapest possible query; proves the server can reach Postgres. */
    ping: async () => {
      await client`SELECT 1`;
    },
    close: () => client.end(),
  };
}

export type Db = ReturnType<typeof createDatabase>["db"];
