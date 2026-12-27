import type { CreateUserResponse, FamilyBookResponse, ParentDto, StoryDto } from "@baatein/contracts";
import { sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { FakeBookTranslator, FakeDocumentReader, FakeStoryDictator } from "../src/adapters/fakes/conversation.js";
import { createApp } from "../src/app.js";
import { loadEnv } from "../src/config/env.js";
import { createContainer } from "../src/container.js";

const container = createContainer(loadEnv());
const app = createApp(container);
const dictator = container.storyDictator as FakeStoryDictator;
const translator = container.bookTranslator as FakeBookTranslator;
const reader = container.documentReader as FakeDocumentReader;

beforeEach(async () => {
  await container.database.db.execute(sql`TRUNCATE users, parents CASCADE`);
  dictator.calls = 0;
  translator.calls = 0;
  reader.calls = [];
});

afterAll(async () => {
  await container.database.close();
});

async function json<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

function request(token: string, method: string, path: string, body?: BodyInit) {
  return app.request(path, { method, headers: { Authorization: `Bearer ${token}` }, body });
}

async function setUp(parentLanguage = "ta-IN", name = "Ravi") {
  const user = await json<CreateUserResponse>(
    await app.request("/api/v1/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, language: "en-IN" }),
    }),
  );
  const parent = await json<ParentDto>(
    await app.request("/api/v1/parents", {
      method: "POST",
      headers: { Authorization: `Bearer ${user.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Amma", relation: "Amma", phone: "9876543210", language: parentLanguage, ritualDay: 0, ritualTime: "10:00" }),
    }),
  );
  return { token: user.token, base: `/api/v1/parents/${parent.id}` };
}

function dictate(token: string, base: string) {
  const form = new FormData();
  form.append("voiceNote", new Blob([new Uint8Array([1, 2, 3])], { type: "audio/mp4" }), "story.m4a");
  return request(token, "POST", `${base}/stories/dictate`, form);
}

/** The book is translated in the background; poll like the app does. */
async function waitForBook(token: string, base: string) {
  for (let i = 0; i < 20; i++) {
    const { book } = await json<FamilyBookResponse>(await request(token, "GET", `${base}/book`));
    if (book && book.status !== "translating") return book;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("book never finished");
}

describe("Family Book", () => {
  it("turns a dictated memory into a story page", async () => {
    const { token, base } = await setUp();
    const response = await dictate(token, base);
    expect(response.status).toBe(201);
    expect(await json<StoryDto>(response)).toMatchObject({ source: "dictated", title: "Amma's first train journey" });

    const list = await json<StoryDto[]>(await request(token, "GET", `${base}/stories`));
    expect(list).toHaveLength(1);
  });

  it("needs a recording to dictate, and a story to make a book", async () => {
    const { token, base } = await setUp();
    expect((await request(token, "POST", `${base}/stories/dictate`, new FormData())).status).toBe(400);
    expect((await request(token, "POST", `${base}/book`)).status).toBe(400);
  });

  it("translates the book into the parent's language with Document AI, then serves both versions", async () => {
    const { token, base } = await setUp("ta-IN");
    await dictate(token, base);

    const made = await json<FamilyBookResponse>(await request(token, "POST", `${base}/book`));
    expect(made.book).toMatchObject({ status: "translating", translatingTo: "ta-IN", storyCount: 1 });

    const book = await waitForBook(token, base);
    expect(book.status).toBe("ready");
    expect(translator.calls).toBe(1);

    const original = await app.request(book.original.url);
    expect(original.headers.get("Content-Type")).toContain("text/html");
    expect(await original.text()).toContain("Amma&#39;s first train journey".replace("&#39;", "'"));

    const translated = await app.request(book.translated!.url);
    expect(await translated.text()).toContain('data-translated="ta-IN"');
  });

  it("skips translation when the parent reads the user's language", async () => {
    const { token, base } = await setUp("en-IN");
    await dictate(token, base);
    const made = await json<FamilyBookResponse>(await request(token, "POST", `${base}/book`));
    expect(made.book).toMatchObject({ status: "ready", translated: null });
    expect(translator.calls).toBe(0);
  });

  it("keeps other users out", async () => {
    const owner = await setUp();
    const stranger = await setUp("ta-IN", "Stranger");
    expect((await request(stranger.token, "GET", `${owner.base}/stories`)).status).toBe(404);
    expect((await dictate(stranger.token, owner.base)).status).toBe(404);
  });

  it("reads a photo of a handwritten page with Document AI, in the parent's language", async () => {
    const { token, base } = await setUp("ta-IN");
    const form = new FormData();
    form.append("photo", new Blob([new Uint8Array([255, 216, 255])], { type: "image/jpeg" }), "recipe.jpg");
    const response = await request(token, "POST", `${base}/stories/photo`, form);

    expect(response.status).toBe(201);
    expect(await json<StoryDto>(response)).toMatchObject({ source: "photo", language: "ta-IN", title: "In Amma's own words" });
    expect(reader.calls).toEqual([{ language: "ta-IN" }]);
    expect((await request(token, "POST", `${base}/stories/photo`, new FormData())).status).toBe(400);
  });
});
