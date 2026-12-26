import { serve } from "@hono/node-server";
import { networkInterfaces } from "node:os";
import { createApp } from "./app.js";
import { loadEnv } from "./config/env.js";
import { createContainer, type Container } from "./container.js";

const env = loadEnv();
const container = createContainer(env);
const app = createApp(container, { logRequests: true, webDir: env.WEB_DIR, rateLimit: true });

const server = serve({ fetch: app.fetch, port: env.PORT }, async (info) => {
  printAddresses(info.port);
  printVoiceMode(container);
  await prepareDatabase(container);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close();
    void container.database.close().finally(() => process.exit(0));
  });
}

function printAddresses(port: number) {
  console.log(`Baatein server on http://localhost:${port}`);
  const lanAddress = findLanAddress();
  if (lanAddress) console.log(`From your phone:  http://${lanAddress}:${port}`);
}

function printVoiceMode({ voice }: Container) {
  if (voice === "off") console.warn("SARVAM_API_KEY is not set: questions stay in English and Listen is off");
  if (voice === "fake") console.warn("USE_FAKES=true: translation and voice are fake");
}

/** Checks the database and copies the question bank into it. */
async function prepareDatabase({ database, questions }: Container) {
  try {
    await database.ping();
    console.log("Database connected");
    await questions.syncBank();
    console.log("Question bank synced");
  } catch (err) {
    console.error(`Database problem: ${(err as Error).message}`);
  }
}

/** The laptop's Wi-Fi address. The phone reaches the server through it, not "localhost". */
function findLanAddress(): string | null {
  for (const addresses of Object.values(networkInterfaces())) {
    for (const address of addresses ?? []) {
      if (address.family === "IPv4" && !address.internal) return address.address;
    }
  }
  return null;
}
