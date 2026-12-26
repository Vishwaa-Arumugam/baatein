import type { Embedder, EmbeddingKind } from "../../ports/conversation.js";
import { ProviderUnavailableError } from "../../ports/language.js";

// Token Factory's Embeddings API (OpenAI-compatible). This SDK version has no helper for it yet,
// so we call POST /v2/embeddings directly with the same API key.
const EMBEDDINGS_URL = "https://api.sarvam.ai/v2/embeddings";
const MODEL = "embeddinggemma-2";

// embeddinggemma-2 expects a task prefix on every text; results are worse without it.
const PREFIX: Record<EmbeddingKind, string> = {
  document: "title: none | text: ",
  query: "task: search result | query: ",
};

type EmbeddingsReply = { data?: { embedding: number[] }[] };

export class TokenFactoryEmbedder implements Embedder {
  constructor(private readonly apiKey: string) {}

  async embed(texts: readonly string[], kind: EmbeddingKind): Promise<number[][]> {
    if (texts.length === 0) return [];
    console.log(`[sarvam] token factory ${MODEL} embed ${texts.length} ${kind}(s)`);

    const response = await fetch(EMBEDDINGS_URL, {
      method: "POST",
      headers: { "api-subscription-key": this.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, input: texts.map((text) => PREFIX[kind] + text) }),
    });
    if (!response.ok) {
      throw new ProviderUnavailableError(`Embeddings failed: Sarvam returned ${response.status}`);
    }

    const reply = (await response.json()) as EmbeddingsReply;
    const vectors = (reply.data ?? []).map((item) => item.embedding);
    if (vectors.length !== texts.length) throw new ProviderUnavailableError("Embeddings failed: wrong number of vectors");
    return vectors;
  }
}
