import { existsSync } from "node:fs";
import { defineConfig } from "vitest/config";

if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  test: {
    // Tests always run against baatein_test, never the real database.
    // Fakes for Sarvam and no key: tests can never spend credits.
    env: { DATABASE_URL: process.env.TEST_DATABASE_URL ?? "", USE_FAKES: "true", SARVAM_API_KEY: "" },
    fileParallelism: false,
  },
});
