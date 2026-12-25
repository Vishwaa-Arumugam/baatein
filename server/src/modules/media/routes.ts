import { Hono } from "hono";
import { notFound } from "../../core/errors.js";
import type { BlobStorage } from "../../ports/language.js";

// Only generated audio is served, and only names we create ourselves (no "..", no other folders).
const SAFE_KEY = /^audio\/[a-z0-9-]+(\/[a-zA-Z0-9-]+)*\.mp3$/;

export function mediaRoutes(storage: BlobStorage) {
  return new Hono().get("/*", async (c) => {
    const key = c.req.path.replace(/^\/media\//, "");
    if (!SAFE_KEY.test(key)) throw notFound("File");
    const file = await storage.get(key);
    if (!file) throw notFound("File");
    return c.body(new Uint8Array(file.data), 200, {
      "Content-Type": file.contentType,
      // File names include a fingerprint of the text, so a name never points to different audio.
      "Cache-Control": "public, max-age=31536000, immutable",
    });
  });
}
