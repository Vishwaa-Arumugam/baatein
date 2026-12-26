import type {
  CreateUserResponse,
  CurrentQuestionResponse,
  ParentDto,
  QuestionAudioResponse,
  QuestionDto,
} from "@baatein/contracts";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FakeSpeechSynthesizer, FakeTranslator, FakeVoiceCloner } from "../src/adapters/fakes/language.js";
import { createApp } from "../src/app.js";
import { loadEnv } from "../src/config/env.js";
import { createContainer } from "../src/container.js";

const container = createContainer(loadEnv());
const app = createApp(container);
const translator = container.translator as FakeTranslator;
const speech = container.speech as FakeSpeechSynthesizer;
const cloner = container.voiceCloner as FakeVoiceCloner;

const amma = {
  name: "Amma",
  relation: "Amma",
  phone: "98765 43210",
  language: "ta-IN",
  ritualDay: 0,
  ritualTime: "09:30",
};

function call(method: string, path: string, opts: { token?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = {};
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  return app.request(path, {
    method,
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
}

async function signUp(name = "Ravi", language = "hi-IN") {
  const res = await call("POST", "/api/v1/users", { body: { name, language } });
  expect(res.status).toBe(201);
  return ((await res.json()) as CreateUserResponse).token;
}

beforeAll(async () => {
  await container.questions.syncBank();
});

beforeEach(async () => {
  await container.database.db.execute(sql`TRUNCATE users, parents, question_translations CASCADE`);
  translator.calls = [];
  translator.failing = false;
  speech.calls = [];
  cloner.spoken = [];
  cloner.deleted = [];
});

afterAll(async () => {
  await container.database.close();
});

describe("health", () => {
  it("reports the database as reachable", async () => {
    const res = await call("GET", "/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, db: true });
  });
});

describe("users", () => {
  it("returns a token that unlocks /me, and never leaks the token hash", async () => {
    const token = await signUp();
    const me = await call("GET", "/api/v1/me", { token });
    expect(me.status).toBe(200);
    const body = await me.json();
    expect(body).toMatchObject({ name: "Ravi", language: "hi-IN" });
    expect(body).not.toHaveProperty("tokenHash");

    const renamed = await call("PATCH", "/api/v1/me", { token, body: { name: "Ravi K" } });
    expect(await renamed.json()).toMatchObject({ name: "Ravi K", language: "hi-IN" });
  });

  it("rejects missing or wrong tokens with 401", async () => {
    expect((await call("GET", "/api/v1/me")).status).toBe(401);
    expect((await call("GET", "/api/v1/parents", { token: "nope" })).status).toBe(401);
  });
});

describe("parents", () => {
  it("supports create, list, read, update and delete", async () => {
    const token = await signUp();

    const created = await call("POST", "/api/v1/parents", { token, body: amma });
    expect(created.status).toBe(201);
    const parent = (await created.json()) as ParentDto;
    expect(parent.phone).toBe("+919876543210");

    const list = (await (await call("GET", "/api/v1/parents", { token })).json()) as ParentDto[];
    expect(list.map((p) => p.id)).toEqual([parent.id]);

    const updated = await call("PATCH", `/api/v1/parents/${parent.id}`, { token, body: { ritualTime: "19:00" } });
    expect(await updated.json()).toMatchObject({ ritualTime: "19:00", name: "Amma" });

    expect((await call("DELETE", `/api/v1/parents/${parent.id}`, { token })).status).toBe(204);
    expect((await call("GET", `/api/v1/parents/${parent.id}`, { token })).status).toBe(404);
  });

  it("returns 400 with a message per bad field", async () => {
    const token = await signUp();
    const res = await call("POST", "/api/v1/parents", {
      token,
      body: { ...amma, phone: "12345", ritualDay: 9 },
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string; fields: Record<string, string> } };
    expect(body.error.code).toBe("validation_failed");
    expect(Object.keys(body.error.fields).sort()).toEqual(["phone", "ritualDay"]);
  });

  it("hides one user's parents from another user", async () => {
    const owner = await signUp("Ravi");
    const stranger = await signUp("Stranger");
    const parent = (await (await call("POST", "/api/v1/parents", { token: owner, body: amma })).json()) as ParentDto;

    const path = `/api/v1/parents/${parent.id}`;
    expect((await call("GET", path, { token: stranger })).status).toBe(404);
    expect((await call("PATCH", path, { token: stranger, body: { name: "X" } })).status).toBe(404);
    expect((await call("DELETE", path, { token: stranger })).status).toBe(404);
    expect(await (await call("GET", "/api/v1/parents", { token: stranger })).json()).toEqual([]);
    expect((await call("GET", path, { token: owner })).status).toBe(200);
  });

  it("treats a malformed id as not found", async () => {
    const token = await signUp();
    expect((await call("GET", "/api/v1/parents/not-a-uuid", { token })).status).toBe(404);
  });
});

describe("question ladder", () => {
  async function setUp(relation = "Amma") {
    const token = await signUp();
    const parent = (await (
      await call("POST", "/api/v1/parents", { token, body: { ...amma, relation } })
    ).json()) as ParentDto;
    const base = `/api/v1/parents/${parent.id}/questions`;
    const current = async () => (await (await call("GET", `${base}/current`, { token })).json()) as CurrentQuestionResponse;
    const act = async (entryId: string, action: "talked" | "skip") =>
      (await (await call("POST", `${base}/${entryId}/${action}`, { token })).json()) as CurrentQuestionResponse;
    return { token, base, current, act };
  }

  it("gives a stable level-1 question until you act on it", async () => {
    const { current } = await setUp();
    const first = await current();
    expect(first.question?.level).toBe(1);
    expect(first.progress).toEqual({ talkedCount: 0, unlockedLevel: 1, talksToNextLevel: 2 });
    expect((await current()).question?.entryId).toBe(first.question?.entryId);
  });

  it("unlocks level 2 after two conversations and lists them as talked about", async () => {
    const { token, base, current, act } = await setUp();
    const q1 = (await current()).question!;
    const q2 = (await act(q1.entryId, "talked")).question!;
    const after = await act(q2.entryId, "talked");
    expect(after.progress.unlockedLevel).toBe(2);
    expect(after.question?.level).toBe(2);

    const talked = (await (await call("GET", `${base}/talked`, { token })).json()) as QuestionDto[];
    expect(talked.map((t) => t.entryId)).toEqual([q2.entryId, q1.entryId]);
  });

  it("gives a different question on skip and ignores a repeated tap on an old one", async () => {
    const { current, act } = await setUp();
    const first = (await current()).question!;
    const second = (await act(first.entryId, "skip")).question!;
    expect(second.textEn).not.toBe(first.textEn);

    const again = await act(first.entryId, "talked");
    expect(again.question?.entryId).toBe(second.entryId);
    expect(again.progress.talkedCount).toBe(0);
  });

  it("keeps another user out", async () => {
    const { base } = await setUp();
    const stranger = await signUp("Stranger");
    expect((await call("GET", `${base}/current`, { token: stranger })).status).toBe(404);
  });
});

describe("question language and voice", () => {
  // An English-speaking user whose Amma speaks Tamil.
  async function setUp(userLanguage = "en-IN", parentLanguage = "ta-IN") {
    const token = await signUp("Ravi", userLanguage);
    const parent = (await (
      await call("POST", "/api/v1/parents", { token, body: { ...amma, language: parentLanguage } })
    ).json()) as ParentDto;
    const base = `/api/v1/parents/${parent.id}/questions`;
    const current = async () => (await (await call("GET", `${base}/current`, { token })).json()) as CurrentQuestionResponse;
    const audio = (entryId: string, target: "me" | "parent") =>
      call("POST", `${base}/${entryId}/audio`, { token, body: { for: target } });
    return { token, base, current, audio };
  }

  it("shows the question in the user's language and, with context, in the parent's", async () => {
    const { current } = await setUp();
    const { question } = await current();
    expect(question?.forMe).toEqual({ language: "en-IN", text: question?.textEn, translated: true });
    expect(question?.forParent).toEqual({
      language: "ta-IN",
      text: `[ta-IN/female] ${question?.textEn}`,
      translated: true,
    });
    // English needs no translation, so only Tamil was translated, and only once.
    await current();
    expect(translator.calls).toEqual([{ text: question?.textEn, to: "ta-IN", addressee: "female" }]);
  });

  it("skips the parent's version when you share a language", async () => {
    const { current } = await setUp("hi-IN", "hi-IN");
    const { question } = await current();
    expect(question?.forMe.language).toBe("hi-IN");
    expect(question?.forParent).toBeNull();
  });

  it("falls back to English when translation fails, and retries later", async () => {
    const { current } = await setUp();
    translator.failing = true;
    expect((await current()).question?.forParent).toMatchObject({ language: "en-IN", translated: false });
    translator.failing = false;
    expect((await current()).question?.forParent).toMatchObject({ language: "ta-IN", translated: true });
  });

  it("makes each voice clip once and serves it", async () => {
    const { current, audio } = await setUp();
    const entryId = (await current()).question!.entryId;

    const first = (await (await audio(entryId, "me")).json()) as QuestionAudioResponse;
    const again = (await (await audio(entryId, "me")).json()) as QuestionAudioResponse;
    expect(again.url).toBe(first.url);
    const forAmma = (await (await audio(entryId, "parent")).json()) as QuestionAudioResponse;
    expect(forAmma.url).not.toBe(first.url);
    expect(speech.calls.map((c) => c.language)).toEqual(["en-IN", "ta-IN"]);

    const file = await app.request(first.url);
    expect(file.status).toBe(200);
    expect(file.headers.get("Content-Type")).toBe("audio/mpeg");
  });

  it("lists talked-about questions without paying for new translations", async () => {
    const { token, base, current } = await setUp();
    const q = (await current()).question!;
    await call("POST", `${base}/${q.entryId}/talked`, { token });
    const callsBefore = translator.calls.length;
    const [talked] = (await (await call("GET", `${base}/talked`, { token })).json()) as QuestionDto[];
    expect(talked?.forParent?.text).toBe(q.forParent?.text);
    expect(translator.calls.length).toBe(callsBefore);
  });

  it("only serves generated audio files", async () => {
    expect((await app.request("/media/audio/questions/nope.mp3")).status).toBe(404);
    expect((await app.request("/media/audio/%2e%2e/%2e%2e/.env")).status).toBe(404);
  });

  it("plays the parent's version in the user's own voice once they've saved it, and forgets it on request", async () => {
    const { token, current, audio } = await setUp();
    const entryId = (await current()).question!.entryId;

    const sample = () => {
      const form = new FormData();
      form.append("voiceNote", new Blob([new Uint8Array([1, 2, 3])], { type: "audio/mp4" }), "me.m4a");
      return form;
    };
    const noConsent = await app.request("/api/v1/me/voice", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: sample() });
    expect(noConsent.status).toBe(400);

    const withConsent = sample();
    withConsent.append("consent", "true");
    const saved = await app.request("/api/v1/me/voice", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: withConsent });
    expect(await saved.json()).toMatchObject({ hasOwnVoice: true });

    await audio(entryId, "parent");
    await audio(entryId, "me");
    expect(cloner.spoken.map((c) => c.language)).toEqual(["ta-IN"]);
    expect(speech.calls.map((c) => c.language)).toEqual(["en-IN"]);

    const removed = await app.request("/api/v1/me/voice", { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
    expect(await removed.json()).toMatchObject({ hasOwnVoice: false });
    expect(cloner.deleted).toHaveLength(1);
  });

  it("limits how many profiles one visitor can create, when rate limiting is on", async () => {
    const limited = createApp(container, { rateLimit: true });
    const signUpOnce = () =>
      limited.request("/api/v1/users", {
        method: "POST",
        headers: { "Content-Type": "application/json", "cf-connecting-ip": "203.0.113.9" },
        body: JSON.stringify({ name: "Ravi", language: "en-IN" }),
      });
    for (let i = 0; i < 10; i++) expect((await signUpOnce()).status).toBe(201);
    const blocked = await signUpOnce();
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toMatchObject({ error: { code: "rate_limited" } });
  });
});
