import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import type { BlobStorage } from "../../ports/language.js";

const CONTENT_TYPES: Record<string, string> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  webm: "audio/webm",
  html: "text/html; charset=utf-8",
};

/** Saves files under one folder on this laptop. A hosted version would swap in S3 or similar. */
export class LocalDiskStorage implements BlobStorage {
  private readonly root: string;
  constructor(root: string) {
    this.root = resolve(root);
  }

  async put(key: string, data: Uint8Array): Promise<void> {
    const path = this.pathFor(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  }

  async get(key: string) {
    try {
      const data = await readFile(this.pathFor(key));
      return { data, contentType: contentTypeFor(key) };
    } catch {
      return null;
    }
  }

  private pathFor(key: string): string {
    const path = resolve(join(this.root, key));
    // Refuse keys like "../../.env" that would escape the storage folder.
    if (!path.startsWith(this.root + "/")) throw new Error(`Bad storage key: ${key}`);
    return path;
  }
}

function contentTypeFor(key: string): string {
  const extension = key.split(".").pop();
  if (extension && CONTENT_TYPES[extension]) return CONTENT_TYPES[extension];
  return "application/octet-stream";
}

export class MemoryStorage implements BlobStorage {
  private readonly files = new Map<string, { data: Uint8Array; contentType: string }>();
  async put(key: string, data: Uint8Array, contentType: string) {
    this.files.set(key, { data, contentType });
  }
  async get(key: string) {
    const file = this.files.get(key);
    if (!file) return null;
    return file;
  }
}
