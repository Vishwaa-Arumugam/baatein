import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import type { Container } from "./container.js";
import { requireUser } from "./middleware/auth.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { callsRoutes, parentCallsRoutes } from "./modules/calls/routes.js";
import { mediaRoutes } from "./modules/media/routes.js";
import { parentsRoutes } from "./modules/parents/routes.js";
import { questionsRoutes } from "./modules/questions/routes.js";
import { storiesRoutes } from "./modules/stories/routes.js";
import { usersRoutes } from "./modules/users/routes.js";

export function createApp(container: Container, options: { logRequests?: boolean } = {}) {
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

  const auth = requireUser(container.users);
  const api = new Hono()
    .route("/", usersRoutes(container.users, auth))
    .route("/parents", parentsRoutes(container.parents, auth))
    .route("/parents", questionsRoutes(container.questions, auth))
    .route("/parents", parentCallsRoutes(container.calls, auth))
    .route("/parents", storiesRoutes(container.stories, auth))
    .route("/calls", callsRoutes(container.calls, auth));
  app.route("/api/v1", api);
  app.route("/media", mediaRoutes(container.storage));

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
