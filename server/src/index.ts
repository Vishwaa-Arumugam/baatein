import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { SarvamAIClient } from "sarvamai";

const apiKey = process.env.SARVAM_API_KEY;
const port = Number(process.env.PORT ?? 8787);

// The key lives only on the server; the mobile app never sees it.
export const sarvam = apiKey ? new SarvamAIClient({ apiSubscriptionKey: apiKey }) : null;

const app = new Hono();

app.get("/health", (c) => c.json({ ok: true, sarvamConfigured: sarvam !== null }));

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Baatein server on http://localhost:${info.port}`);
  if (!sarvam) console.warn("SARVAM_API_KEY is not set; copy .env.example to .env");
});
