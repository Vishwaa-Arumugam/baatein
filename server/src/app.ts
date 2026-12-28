import { serveStatic } from "@hono/node-server/serve-static";
import { existsSync } from "node:fs";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import type { Container } from "./container.js";
import { requireUser } from "./middleware/auth.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { limitPerVisitor } from "./middleware/rate-limit.js";
import { callsRoutes, parentCallsRoutes } from "./modules/calls/routes.js";
import { kahaaniRoutes, parentKahaaniRoutes } from "./modules/kahaani/routes.js";
import { mediaRoutes } from "./modules/media/routes.js";
import { parentsRoutes } from "./modules/parents/routes.js";
import { questionsRoutes } from "./modules/questions/routes.js";
import { storiesRoutes } from "./modules/stories/routes.js";
import { usersRoutes } from "./modules/users/routes.js";

/** The real server turns all of these on; tests leave them off. */
type AppOptions = { logRequests?: boolean; webDir?: string; rateLimit?: boolean };

export function createApp(container: Container, options: AppOptions = {}) {
  const app = new Hono();
  if (options.logRequests) app.use(logger());
  // Lets the web version of the app (a different port) call the API during development.
  app.use(cors());

  app.get("/health", async (c) => {
    const db = await isDatabaseUp(container);
    const body = { ok: db, db, voice: container.voice };
    if (!db) return c.json(body, 503);
    return c.json(body);
  });

  if (options.rateLimit) limitPaidRoutes(app);

  const auth = requireUser(container.users);
  const api = new Hono()
    .route("/", usersRoutes(container.users, auth))
    .route("/parents", parentsRoutes(container.parents, auth))
    .route("/parents", questionsRoutes(container.questions, auth))
    .route("/parents", parentCallsRoutes(container.calls, auth))
    .route("/parents", storiesRoutes(container.stories, auth))
    .route("/parents", parentKahaaniRoutes(container.kahaani, auth))
    .route("/calls", callsRoutes(container.calls, auth))
    .route("/kahaani", kahaaniRoutes(container.kahaani));
  app.route("/api/v1", api);
  app.route("/media", mediaRoutes(container.storage));
  if (options.webDir) serveWebApp(app, options.webDir);

  app.onError(errorHandler);
  app.notFound(notFoundHandler);
  return app;
}

async function isDatabaseUp(container: Container): Promise<boolean> {
  try {
    await container.database.ping();
    return true;
  } catch {
    return false;
  }
}

const HOUR = 60 * 60 * 1000;

/** Per-visitor limits on everything that spends Sarvam credits, for a public live link. */
function limitPaidRoutes(app: Hono) {
  app.post("/api/v1/users", limitPerVisitor("signup", 10, HOUR));
  app.get("/api/v1/parents/:id/questions/current", limitPerVisitor("question", 120, HOUR));
  app.post("/api/v1/parents/:id/questions/:entryId/audio", limitPerVisitor("audio", 60, HOUR));
  app.post("/api/v1/calls/:id/debrief", limitPerVisitor("debrief", 20, HOUR));
  app.post("/api/v1/parents/:id/stories/dictate", limitPerVisitor("dictate", 20, HOUR));
  app.post("/api/v1/parents/:id/book", limitPerVisitor("book", 10, HOUR));
  app.post("/api/v1/parents/:id/stories/photo", limitPerVisitor("photo", 10, HOUR));
  app.post("/api/v1/me/voice", limitPerVisitor("voice", 5, HOUR));
  app.post("/api/v1/parents/:id/kahaani", limitPerVisitor("kahaani-link", 10, HOUR));
  app.get("/api/v1/kahaani/:token", limitPerVisitor("kahaani-invite", 60, HOUR));
  // Each voice session is billed per minute, so starting one is the tightest limit.
  app.get("/api/v1/kahaani/:token/agent/*", limitPerVisitor("kahaani-session", 6, HOUR));
  app.post("/api/v1/kahaani/:token/finish", limitPerVisitor("kahaani-finish", 10, HOUR));
}

/**
 * Serves the built web app. App pages like /parent/123 all load index.html (it's a one-page app);
 * API and media addresses never do, so a wrong API path still gets a JSON "not found".
 */
function serveWebApp(app: Hono, webDir: string) {
  if (!existsSync(webDir)) return;
  const files = serveStatic({ root: webDir });
  const appPage = serveStatic({ root: webDir, path: "index.html" });

  // First a real file (scripts, fonts, images); if there's none, the app page.
  app.get("/*", (c, next) => {
    if (isApiPath(c.req.path)) return next();
    return files(c, next);
  });
  app.get("/*", (c, next) => {
    if (isApiPath(c.req.path)) return next();
    return appPage(c, next);
  });
}

function isApiPath(path: string): boolean {
  return path.startsWith("/api/") || path.startsWith("/media/") || path === "/health";
}
