import { describe, expect, it } from "vitest";
import type { Audience, Question, QuestionEntry, QuestionStatus } from "../src/domain/models.js";
import { FakeEmbedder } from "../src/adapters/fakes/conversation.js";
import { closestLevelCandidates, ladderProgress, pickNextQuestion } from "../src/modules/questions/ladder.js";
import { QuestionThreader } from "../src/modules/questions/threading.js";
import type { QuestionsRepository } from "../src/ports/repositories.js";

const q = (id: string, level: number, audience: Audience = "any", sortOrder = 0): Question => ({
  id,
  slug: id,
  level,
  theme: "t",
  textEn: id,
  audience,
  sortOrder,
  active: true,
  embedding: null,
});

const entry = (question: Question, status: QuestionStatus, resolvedAt?: number): QuestionEntry => ({
  id: `e-${question.id}`,
  parentId: "p",
  questionId: question.id,
  status,
  because: null,
  assignedAt: new Date(0),
  resolvedAt: resolvedAt === undefined ? null : new Date(resolvedAt),
  question,
});

describe("ladderProgress", () => {
  it("unlocks a level every two conversations and stops at level 4", () => {
    const talked = (n: number) => Array.from({ length: n }, (_, i) => entry(q(`q${i}`, 1), "talked"));
    expect(ladderProgress([])).toEqual({ talkedCount: 0, unlockedLevel: 1, talksToNextLevel: 2 });
    expect(ladderProgress(talked(3))).toEqual({ talkedCount: 3, unlockedLevel: 2, talksToNextLevel: 1 });
    expect(ladderProgress(talked(9))).toEqual({ talkedCount: 9, unlockedLevel: 4, talksToNextLevel: null });
  });

  it("doesn't count skipped questions", () => {
    expect(ladderProgress([entry(q("a", 1), "skipped")]).unlockedLevel).toBe(1);
  });
});

describe("pickNextQuestion", () => {
  const l1a = q("l1a", 1, "any", 0);
  const l1b = q("l1b", 1, "any", 1);
  const l2 = q("l2", 2);
  const bank = [l2, l1b, l1a];

  it("starts at level 1 in bank order", () => {
    expect(pickNextQuestion(bank, [], "parent")?.id).toBe("l1a");
  });

  it("moves up once the next level is unlocked", () => {
    const history = [entry(l1a, "talked"), entry(l1b, "talked")];
    expect(pickNextQuestion(bank, history, "parent")?.id).toBe("l2");
  });

  it("falls back to a harder level when the unlocked one is used up", () => {
    const history = [entry(l1a, "skipped"), entry(l1b, "skipped")];
    expect(pickNextQuestion(bank, history, "parent")?.id).toBe("l2");
  });

  it("only gives questions that suit the relation", () => {
    const forParents = q("mine", 1, "parent");
    const forGrandparents = q("grand", 1, "grandparent");
    expect(pickNextQuestion([forParents, forGrandparents], [], "grandparent")?.id).toBe("grand");
    expect(pickNextQuestion([forParents, forGrandparents], [], "any")).toBeNull();
  });

  it("brings back the oldest skipped question once everything has been asked", () => {
    const history = [entry(l1a, "skipped", 200), entry(l1b, "skipped", 100), entry(l2, "talked")];
    expect(pickNextQuestion(bank, history, "parent")?.id).toBe("l1b");
  });

  it("returns null when everything has been talked about", () => {
    const history = bank.map((x) => entry(x, "talked"));
    expect(pickNextQuestion(bank, history, "parent")).toBeNull();
  });
});

describe("threading", () => {
  const garden = { ...q("garden", 1, "any", 0), textEn: "Is anything growing in the garden right now?" };
  const school = { ...q("school", 1, "any", 1), textEn: "What was your school like? Who was your favourite teacher?" };
  const harder = q("harder", 2);
  const saved = new Map<string, number[]>();
  const repo = { saveEmbeddings: async (v: Map<string, number[]>) => v.forEach((x, k) => saved.set(k, x)) } as unknown as QuestionsRepository;

  it("only considers questions at the closest level", () => {
    expect(closestLevelCandidates([garden, school, harder], [], "parent").map((x) => x.id)).toEqual(["garden", "school"]);
  });

  it("picks the question closest to what the parent talked about, and saves the question vectors", async () => {
    const threader = new QuestionThreader(new FakeEmbedder(), repo);
    const picked = await threader.closest([garden, school], { text: "She told me about her first teacher at school in Madurai" });
    expect(picked?.id).toBe("school");
    expect([...saved.keys()].sort()).toEqual(["garden", "school"]);
  });
});
