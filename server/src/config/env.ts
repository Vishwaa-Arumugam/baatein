import { z } from "zod";

const optionalText = z
  .string()
  .optional()
  .transform((v) => v || undefined);

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(8787),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is missing; copy .env.example to .env"),
  // Empty string means "not set", so the server still starts without a key.
  // "true" swaps Sarvam for free fakes: used by tests so they never spend credits.
  USE_FAKES: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  // Main translator; the other one is the backup. sarvam-105b understands who's talking to whom.
  TRANSLATOR: z.enum(["sarvam-105b", "mayura"]).default("sarvam-105b"),
  // A built web app (from `npm run build:web`) to serve at "/". Skipped if the folder doesn't exist.
  WEB_DIR: z.string().default("../app/dist"),
  // Where generated audio is saved.
  STORAGE_DIR: z.string().default("./storage"),
  SARVAM_API_KEY: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  // Kahaani Call: a Sarvam Voice Agents (Samvaad) agent. Its key and IDs come from the Samvaad dashboard.
  SARVAM_VOICE_AGENT_API_KEY: optionalText,
  SARVAM_VOICE_AGENT_ORG_ID: optionalText,
  SARVAM_VOICE_AGENT_WORKSPACE_ID: optionalText,
  SARVAM_VOICE_AGENT_APP_ID: optionalText,
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment variables:\n${problems.join("\n")}`);
  }
  return result.data;
}
