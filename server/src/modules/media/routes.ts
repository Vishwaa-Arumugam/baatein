import { Hono } from "hono";
import { notFound } from "../../core/errors.js";
import type { BlobStorage } from "../../ports/language.js";

// Only files we generate are served, and only names we create ourselves (no "..", no other folders):
// spoken questions (mp3) and Family Books (html). Voice notes are never served.
const SAFE_AUDIO = /^audio\/[a-z0-9-]+(\/[a-zA-Z0-9-]+)*\.mp3$/;
const SAFE_BOOK = /^books\/[a-f0-9-]+\/[a-zA-Z]{2}-IN-[a-f0-9]+\.html$/;

function isServable(key: string): boolean {
  return SAFE_AUDIO.test(key) || SAFE_BOOK.test(key);
}

export function mediaRoutes(storage: BlobStorage) {
  return new Hono().get("/*", async (c) => {
    const key = c.req.path.replace(/^\/media\//, "");
    if (!isServable(key)) throw notFound("File");
    const file = await storage.get(key);
    if (!file) throw notFound("File");
    return c.body(new Uint8Array(file.data), 200, {
      "Content-Type": file.contentType,
      // File names include a fingerprint of the text, so a name never points to different audio.
      "Cache-Control": "public, max-age=31536000, immutable",
    });
  });
}
