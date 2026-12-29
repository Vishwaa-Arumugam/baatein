import type { CreateUserResponse, KahaaniInviteDto, KahaaniResponse, NewKahaaniResponse, ParentDto, StoryDto } from "@baatein/contracts";
import { sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { FakeStoryExtractor, FakeVoiceAgent } from "../src/adapters/fakes/conversation.js";
import { createApp } from "../src/app.js";
import { loadEnv } from "../src/config/env.js";
import { createContainer } from "../src/container.js";

const container = createContainer(loadEnv());
const app = createApp(container);
const agent = container.voiceAgent as FakeVoiceAgent;
const storyExtractor = container.storyExtractor as FakeStoryExtractor;
const fakeLines = [...agent.lines];

beforeEach(async () => {
  await container.database.db.execute(sql`TRUNCATE users, parents CASCADE`);
  agent.signedUrlCalls = [];
  agent.lines = [...fakeLines];
  storyExtractor.calls = [];
});

afterAll(async () => {
  await container.database.close();
});

async function json<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

function request(token: string, method: string, path: string) {
  return app.request(path, { method, headers: { Authorization: `Bearer ${token}` } });
}

function finish(link: string, body: unknown) {
  return app.request(`/api/v1${link}/finish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** Ravi, his Amma (Tamil), and a fresh Kahaani link for her. With `calledFirst`, Ravi called and checked in before. */
async function setUp({ calledFirst = false } = {}) {
  const user = await json<CreateUserResponse>(
    await app.request("/api/v1/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Ravi", language: "en-IN" }),
    }),
  );
  const parent = await json<ParentDto>(
    await app.request("/api/v1/parents", {
      method: "POST",
      headers: { Authorization: `Bearer ${user.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Amma", relation: "Amma", phone: "9876543210", language: "ta-IN", ritualDay: 0, ritualTime: "10:00" }),
    }),
  );
  const base = `/api/v1/parents/${parent.id}`;
  if (calledFirst) await callAndCheckIn(user.token, parent.id);
  const made = await request(user.token, "POST", `${base}/kahaani`);
  expect(made.status).toBe(201);
  const { link } = await json<NewKahaaniResponse>(made);
  return { token: user.token, base, link };
}

// The shape Samvaad really sends, colons and all.
async function callAndCheckIn(token: string, parentId: string) {
  const started = await app.request("/api/v1/calls", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ parentId, forecastAwkward: 7, forecastJoy: 4 }),
  });
  const { call } = await json<{ call: { id: string } }>(started);
  const form = new FormData();
  form.append("actualAwkward", "2");
  form.append("actualJoy", "9");
  form.append("askedQuestion", "false");
  const done = await app.request(`/api/v1/calls/${call.id}/debrief`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  expect(done.status).toBe(200);
}

const interactionId = "20261228/98831160-19:22:26-aw167e9e";

describe("Kahaani Call", () => {
  it("gives Amma a page in Tamil, and only ever starts sessions on our own agent", async () => {
    const { link } = await setUp();

    const invite = await json<KahaaniInviteDto>(await app.request(`/api/v1${link}`));
    expect(invite).toMatchObject({ status: "waiting", parentName: "Amma", childName: "Ravi", language: "ta-IN" });
    expect(invite.agent).toEqual({ orgId: "org-test", workspaceId: "ws-test", appId: "app-test", languageName: "Tamil" });

    // The SDK puts IDs in the path; someone else's app ID is ignored.
    const session = await app.request(
      `/api/v1${link}/agent/orgs/x/workspaces/y/apps/someone-else/url?interaction_type=call&user_identifier=amma`,
    );
    expect(session.status).toBe(200);
    expect(await session.json()).toEqual({ url: "wss://example.test/session", reference_id: "ref-test" });
    expect(agent.signedUrlCalls[0]).toMatchObject({ interaction_type: "call", user_identifier: "amma" });
  });

  it("puts what Amma told the agent in the Family Book and hands it back to Ravi", async () => {
    const { token, base, link } = await setUp();

    const done = await finish(link, { interactionId });
    expect(await json<{ status: string }>(done)).toEqual({ status: "done" });
    expect(storyExtractor.calls[0]).toMatchObject({ source: "kahaani", parentName: "Amma", replyLanguage: "en-IN" });
    expect(storyExtractor.calls[0]?.transcript).toContain("Amma: Pongal in Madurai");

    const { kahaani } = await json<KahaaniResponse>(await request(token, "GET", `${base}/kahaani`));
    expect(kahaani).toMatchObject({ status: "done", followUp: "Ask Amma more about it next time." });
    expect(kahaani?.story?.source).toBe("kahaani");

    const stories = await json<StoryDto[]>(await request(token, "GET", `${base}/stories`));
    expect(stories.map((s) => s.id)).toEqual([kahaani?.story?.id]);

    // A told story can't start another paid session, and finishing again changes nothing.
    expect((await app.request(`/api/v1${link}/agent/orgs/a/workspaces/b/apps/c/url`)).status).toBe(400);
    await finish(link, { interactionId });
    expect(storyExtractor.calls).toHaveLength(1);
  });

  it("uses the live transcript while Samvaad's copy is still missing Amma's words", async () => {
    const { link } = await setUp();
    agent.lines = [{ speaker: "agent", text: "Vanakkam Amma!" }];

    await finish(link, {
      interactionId,
      lines: [
        { speaker: "agent", text: "Vanakkam Amma!" },
        { speaker: "parent", text: "Thatha carried me across the river in the big flood." },
      ],
    });

    expect(storyExtractor.calls[0]?.transcript).toContain("Amma: Thatha carried me across the river");
  });

  it("falls back to the live transcript, and keeps nothing if Amma never spoke", async () => {
    const { token, base, link } = await setUp();
    agent.lines = [];

    await finish(link, { interactionId, lines: [{ speaker: "agent", text: "Hello? Amma?" }] });

    const { kahaani } = await json<KahaaniResponse>(await request(token, "GET", `${base}/kahaani`));
    expect(kahaani).toMatchObject({ status: "done", story: null, followUp: null });
    expect(storyExtractor.calls).toHaveLength(0);
  });

  it("asks Amma how Ravi's last call felt, once, and hands her answer back", async () => {
    const { token, base, link } = await setUp({ calledFirst: true });

    const invite = await json<KahaaniInviteDto>(await app.request(`/api/v1${link}`));
    expect(invite.greeting).toContain("How did that call feel for you?");

    await finish(link, { interactionId });
    expect(storyExtractor.calls[0]?.echoFor).toBe("Ravi");
    const { kahaani } = await json<KahaaniResponse>(await request(token, "GET", `${base}/kahaani`));
    expect(kahaani).toMatchObject({ askedAboutLastCall: true, echo: "Amma loved that Ravi called." });

    // The same call isn't asked about twice.
    const next = await json<NewKahaaniResponse>(await request(token, "POST", `${base}/kahaani`));
    expect(next.kahaani.askedAboutLastCall).toBe(false);
    const nextInvite = await json<KahaaniInviteDto>(await app.request(`/api/v1${next.link}`));
    expect(nextInvite.greeting).not.toContain("How did that call feel");
  });

  it("doesn't know made-up links", async () => {
    const response = await app.request("/api/v1/kahaani/not-a-real-link-token-at-all");
    expect(response.status).toBe(404);
  });
});
