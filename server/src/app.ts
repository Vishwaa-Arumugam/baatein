import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import type { Container } from "./container.js";
import { requireUser } from "./middleware/auth.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { mediaRoutes } from "./modules/media/routes.js";
import { parentsRoutes } from "./modules/parents/routes.js";
import { questionsRoutes } from "./modules/questions/routes.js";
import { usersRoutes } from "./modules/users/routes.js";

export function createApp(container: Container, options: { logRequests?: boolean } = {}) {
  const app = new Hono();
  if (options.logRequests) app.use(logger());
  // Lets the web version of the app (a different port) call the API during development.
  app.use(cors());

  app.get("/health", async (c) => {
    const db = await container.database.ping().then(
      () => true,
      () => false,
    );
    // voice: "sarvam" = real translation and speech, "fake" = test stand-ins, "off" = no API key.
    return c.json({ ok: db, db, voice: container.voice }, db ? 200 : 503);
  });

  const auth = requireUser(container.users);
  const api = new Hono()
    .route("/", usersRoutes(container.users, auth))
    .route("/parents", parentsRoutes(container.parents, auth))
    .route("/parents", questionsRoutes(container.questions, auth));
  app.route("/api/v1", api);
  app.route("/media", mediaRoutes(container.storage));

  app.onError(errorHandler);
  app.notFound(notFoundHandler);
  return app;
}
