import { serve } from "@hono/node-server";
import { networkInterfaces } from "node:os";
import { createApp } from "./app.js";
import { loadEnv } from "./config/env.js";
import { createContainer } from "./container.js";

const env = loadEnv();
const container = createContainer(env);
const app = createApp(container, { logRequests: true });

// The phone reaches the laptop through its Wi-Fi address, not "localhost".
const lanIp = Object.values(networkInterfaces())
  .flat()
  .find((i) => i?.family === "IPv4" && !i.internal)?.address;

const server = serve({ fetch: app.fetch, port: env.PORT }, async (info) => {
  console.log(`Baatein server on http://localhost:${info.port}`);
  if (lanIp) console.log(`From your phone:  http://${lanIp}:${info.port}`);
  if (!container.sarvam) console.warn("SARVAM_API_KEY is not set; Sarvam features are off");
  await container.database.ping().then(
    () => console.log("Database connected"),
    (err: Error) => console.error(`Database NOT reachable: ${err.message}`),
  );
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close();
    void container.database.close().finally(() => process.exit(0));
  });
}
