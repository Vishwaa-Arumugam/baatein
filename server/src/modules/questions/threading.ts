import type { Question } from "../../domain/models.js";
import type { Embedder } from "../../ports/conversation.js";
import type { QuestionsRepository } from "../../ports/repositories.js";

/** What the parent just talked about, used to pick a question that follows on from it. */
export type StoryThread = { text: string };

/**
 * Picks, among equally suitable questions, the one closest in meaning to the parent's story.
 * Question vectors are made once with Token Factory embeddings and saved; the story is embedded per call.
 */
export class QuestionThreader {
  constructor(
    private readonly embedder: Embedder,
    private readonly repo: QuestionsRepository,
  ) {}

  async closest(candidates: readonly Question[], thread: StoryThread): Promise<Question | null> {
    if (candidates.length === 0) return null;

    const vectors = await this.questionVectors(candidates);
    const [storyVector] = await this.embedder.embed([thread.text], "query");
    if (!storyVector) return null;

    let best: Question | null = null;
    let bestScore = -Infinity;
    for (const question of candidates) {
      const vector = vectors.get(question.id);
      if (!vector) continue;
      const score = similarity(storyVector, vector);
      if (score > bestScore) {
        best = question;
        bestScore = score;
      }
    }
    return best;
  }

  /** Saved vectors, embedding (and saving) any that are missing. */
  private async questionVectors(questions: readonly Question[]): Promise<Map<string, number[]>> {
    const vectors = new Map<string, number[]>();
    const missing: Question[] = [];
    for (const question of questions) {
      if (question.embedding) vectors.set(question.id, question.embedding);
      else missing.push(question);
    }
    if (missing.length === 0) return vectors;

    const made = await this.embedder.embed(
      missing.map((q) => q.textEn),
      "document",
    );
    const fresh = new Map<string, number[]>();
    missing.forEach((question, index) => {
      const vector = made[index];
      if (vector) fresh.set(question.id, vector);
    });
    await this.repo.saveEmbeddings(fresh);
    for (const [id, vector] of fresh) vectors.set(id, vector);
    return vectors;
  }
}

/** Dot product. Embedding vectors have length 1, so this is the cosine similarity. */
function similarity(a: readonly number[], b: readonly number[]): number {
  let sum = 0;
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i++) sum += (a[i] ?? 0) * (b[i] ?? 0);
  return sum;
}
