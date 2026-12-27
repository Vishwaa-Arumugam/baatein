import type { CallResponse, CallSummaryResponse, StoryDto, CreateUserResponse, CurrentQuestionResponse, ParentDto, PendingCallResponse, QuestionDto } from "@baatein/contracts";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FakeCheckInJudge, FakeSpeechToText, FakeStoryExtractor } from "../src/adapters/fakes/conversation.js";
import { createApp } from "../src/app.js";
import { loadEnv } from "../src/config/env.js";
import { createContainer } from "../src/container.js";

const container = createContainer(loadEnv());
const app = createApp(container);
const speechToText = container.speechToText as FakeSpeechToText;
const storyExtractor = container.storyExtractor as FakeStoryExtractor;
const judge = container.checkInJudge as FakeCheckInJudge;

beforeAll(async () => {
  await container.questions.syncBank();
});

beforeEach(async () => {
  await container.database.db.execute(sql`TRUNCATE users, parents, question_translations CASCADE`);
  speechToText.calls = [];
  speechToText.failing = false;
  storyExtractor.calls = [];
  judge.calls = [];
  judge.next = { keepStory: true, mood: "warm" };
});

afterAll(async () => {
  await container.database.close();
});

async function json<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

function request(token: string, method: string, path: string, body?: unknown) {
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return app.request(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

function debrief(token: string, callId: string, fields: Record<string, string>, voiceNote?: Blob) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  if (voiceNote) form.append("voiceNote", voiceNote, "note.m4a");
  return app.request(`/api/v1/calls/${callId}/debrief`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
}

/** A user with Amma, and Amma's current question. */
async function setUp(name = "Ravi") {
  const user = await json<CreateUserResponse>(
    await app.request("/api/v1/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, language: "en-IN" }),
    }),
  );
  const token = user.token;
  const parent = await json<ParentDto>(
    await request(token, "POST", "/api/v1/parents", {
      name: "Amma",
      relation: "Amma",
      phone: "9876543210",
      language: "ta-IN",
      ritualDay: 0,
      ritualTime: "10:00",
    }),
  );
  const current = await json<CurrentQuestionResponse>(
    await request(token, "GET", `/api/v1/parents/${parent.id}/questions/current`),
  );
  return { token, parent, question: current.question! };
}

async function startCall(token: string, parentId: string, questionEntryId?: string) {
  const response = await request(token, "POST", "/api/v1/calls", {
    parentId,
    questionEntryId,
    forecastAwkward: 7,
    forecastJoy: 4,
  });
  expect(response.status).toBe(201);
  return json<CallResponse>(response);
}

const goodCall = { actualAwkward: "2", actualJoy: "9", askedQuestion: "true" };
const voiceNote = new Blob([new Uint8Array([1, 2, 3, 4])], { type: "audio/mp4" });

describe("calls", () => {
  it("saves the guess before the call and offers it for a check-in", async () => {
    const { token, parent, question } = await setUp();
    const { call } = await startCall(token, parent.id, question.entryId);

    expect(call).toMatchObject({ status: "planned", forecast: { awkward: 7, joy: 4 }, actual: null });
    expect(call.question?.text).toBe(question.forMe.text);

    const pending = await json<PendingCallResponse>(
      await request(token, "GET", `/api/v1/parents/${parent.id}/calls/pending`),
    );
    expect(pending.call?.id).toBe(call.id);
  });

  it("turns the check-in and voice note into a transcript, a story and a follow-up", async () => {
    const { token, parent, question } = await setUp();
    const { call } = await startCall(token, parent.id, question.entryId);

    const response = await debrief(token, call.id, goodCall, voiceNote);
    expect(response.status).toBe(200);
    const result = await json<CallResponse>(response);

    expect(result.call).toMatchObject({ status: "debriefed", actual: { awkward: 2, joy: 9 }, askedQuestion: true });
    expect(result.call.transcript).toContain("first day at school");
    expect(result.call.story).toContain("Amma shared");
    expect(result.call.followUp).not.toBeNull();
    expect(result.insight).toEqual({ checkIns: 1, guessed: 1, easierThanFeared: 1, happierThanExpected: 1, calibrated: false });

    // The story extractor was told who it was about and what was asked.
    expect(storyExtractor.calls[0]).toMatchObject({ parentName: "Amma", question: question.textEn, replyLanguage: "en-IN" });

    // Asking the question marks it talked about and moves to the next one.
    const talked = await json<QuestionDto[]>(await request(token, "GET", `/api/v1/parents/${parent.id}/questions/talked`));
    expect(talked.map((q) => q.entryId)).toEqual([question.entryId]);

    const pending = await json<PendingCallResponse>(
      await request(token, "GET", `/api/v1/parents/${parent.id}/calls/pending`),
    );
    expect(pending.call).toBeNull();
  });

  it("ignores a second submit of the same check-in", async () => {
    const { token, parent } = await setUp();
    const { call } = await startCall(token, parent.id);
    await debrief(token, call.id, goodCall, voiceNote);
    const again = await json<CallResponse>(await debrief(token, call.id, { ...goodCall, actualJoy: "1" }, voiceNote));

    expect(again.call.actual?.joy).toBe(9);
    expect(speechToText.calls).toHaveLength(1);
  });

  it("sends a browser voice note to Saaras without the codec part of its type", async () => {
    const { token, parent } = await setUp();
    const { call } = await startCall(token, parent.id);
    const webNote = new Blob([new Uint8Array([1, 2, 3, 4])], { type: "audio/webm;codecs=opus" });
    await debrief(token, call.id, goodCall, webNote);

    expect(speechToText.calls[0]?.contentType).toBe("audio/webm");
  });

  it("works without a voice note, and keeps the check-in when Saaras is unavailable", async () => {
    const { token, parent } = await setUp();

    const first = await startCall(token, parent.id);
    const quiet = await json<CallResponse>(await debrief(token, first.call.id, { ...goodCall, askedQuestion: "false" }));
    expect(quiet.call).toMatchObject({ status: "debriefed", transcript: null, story: null });
    expect(speechToText.calls).toHaveLength(0);

    speechToText.failing = true;
    const second = await startCall(token, parent.id);
    const offline = await json<CallResponse>(await debrief(token, second.call.id, goodCall, voiceNote));
    expect(offline.call).toMatchObject({ status: "debriefed", transcript: null, actual: { awkward: 2, joy: 9 } });
    expect(offline.insight.checkIns).toBe(2);
  });

  it("explains which check-in fields are wrong", async () => {
    const { token, parent } = await setUp();
    const { call } = await startCall(token, parent.id);
    const response = await debrief(token, call.id, { actualAwkward: "11", actualJoy: "x", askedQuestion: "maybe" });

    expect(response.status).toBe(400);
    const body = await json<{ error: { fields: Record<string, string> } }>(response);
    expect(Object.keys(body.error.fields).sort()).toEqual(["actualAwkward", "actualJoy", "askedQuestion"]);
  });

  it("keeps other users out", async () => {
    const owner = await setUp("Ravi");
    const stranger = await setUp("Stranger");
    const { call } = await startCall(owner.token, owner.parent.id);

    expect((await request(stranger.token, "GET", `/api/v1/calls/${call.id}`)).status).toBe(404);
    expect((await debrief(stranger.token, call.id, goodCall)).status).toBe(404);
    const startForSomeoneElse = await request(stranger.token, "POST", "/api/v1/calls", {
      parentId: owner.parent.id,
      forecastAwkward: 5,
      forecastJoy: 5,
    });
    expect(startForSomeoneElse.status).toBe(404);
  });

  it("stops asking for a guess once the last 3 guesses were accurate", async () => {
    const { token, parent } = await setUp();
    const withoutGuess = { parentId: parent.id };

    const tooEarly = await request(token, "POST", "/api/v1/calls", withoutGuess);
    expect(tooEarly.status).toBe(400);

    // Guess 7 awkward / 4 happy, and have it go 6 / 5: close enough, three times.
    for (let i = 0; i < 3; i++) {
      const { call } = await startCall(token, parent.id);
      await debrief(token, call.id, { actualAwkward: "6", actualJoy: "5", askedQuestion: "false" });
    }

    const summary = await json<CallSummaryResponse>(
      await request(token, "GET", `/api/v1/parents/${parent.id}/calls/summary`),
    );
    expect(summary.insight).toMatchObject({ checkIns: 3, guessed: 3, calibrated: true });

    const skipped = await request(token, "POST", "/api/v1/calls", withoutGuess);
    expect(skipped.status).toBe(201);
    expect((await json<CallResponse>(skipped)).call.forecast).toBeNull();
  });

  it("isn't calibrated while guesses are still far off", async () => {
    const { token, parent } = await setUp();
    for (let i = 0; i < 3; i++) {
      const { call } = await startCall(token, parent.id);
      await debrief(token, call.id, goodCall);
    }
    const summary = await json<CallSummaryResponse>(
      await request(token, "GET", `/api/v1/parents/${parent.id}/calls/summary`),
    );
    expect(summary.insight).toMatchObject({ calibrated: false, easierThanFeared: 3 });
  });

  it("lets Sarvam Prism decide what goes into the Family Book, and how the parent seemed", async () => {
    const { token, parent } = await setUp();

    const kept = await startCall(token, parent.id);
    const first = await json<CallResponse>(await debrief(token, kept.call.id, goodCall, voiceNote));
    expect(first.call).toMatchObject({ mood: "warm", keptInFamilyBook: true });

    judge.next = { keepStory: false, mood: "low" };
    const smallTalk = await startCall(token, parent.id);
    const second = await json<CallResponse>(await debrief(token, smallTalk.call.id, goodCall, voiceNote));
    expect(second.call).toMatchObject({ mood: "low", keptInFamilyBook: false });

    const book = await json<StoryDto[]>(await request(token, "GET", `/api/v1/parents/${parent.id}/stories`));
    expect(book).toHaveLength(1);
    expect(book[0]).toMatchObject({ source: "check-in", language: "en-IN" });
    expect(book[0]!.text).toContain("first day at school");
  });

  it("follows the parent's story into the next question", async () => {
    const { token, parent, question } = await setUp();
    const { call } = await startCall(token, parent.id, question.entryId);
    await debrief(token, call.id, goodCall, voiceNote);

    const next = await json<CurrentQuestionResponse>(
      await request(token, "GET", `/api/v1/parents/${parent.id}/questions/current`),
    );
    expect(next.question?.entryId).not.toBe(question.entryId);
    expect(next.question?.because).toContain("first day at school");
  });
});
