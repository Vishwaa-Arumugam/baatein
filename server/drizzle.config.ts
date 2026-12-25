import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env")) process.loadEnvFile(".env");

// DB_TARGET=test points drizzle-kit at the test database instead of the main one.
const target = process.env.DB_TARGET === "test" ? "TEST_DATABASE_URL" : "DATABASE_URL";
const url = process.env[target];
if (!url) throw new Error(`${target} is not set; copy .env.example to .env`);

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/adapters/persistence/postgres/schema.ts",
  out: "./drizzle",
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
