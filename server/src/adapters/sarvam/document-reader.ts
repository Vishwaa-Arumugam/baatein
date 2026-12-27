import type { LanguageCode } from "@baatein/contracts";
import type { SarvamAIClient } from "sarvamai";
import type { DocumentReader, UploadedFile } from "../../ports/conversation.js";
import { ProviderUnavailableError } from "../../ports/language.js";
import { toProviderError } from "./errors.js";

const POLL_EVERY_MS = 2000;
const GIVE_UP_AFTER_MS = 3 * 60 * 1000;
const FINISHED = ["completed", "partially_completed"];
const FAILED = ["failed", "rejected"];

/**
 * Sarvam Document AI (Parse, running Sarvam Vision): reads a photo of a handwritten recipe,
 * an old letter or a diary page, in Indian languages, and returns its text in reading order.
 */
export class SarvamDocumentReader implements DocumentReader {
  constructor(private readonly client: SarvamAIClient) {}

  async read(page: UploadedFile, language: LanguageCode): Promise<string> {
    console.log(`[sarvam] document ai parse (${Math.round(page.data.byteLength / 1024)} KB, ${language})`);
    try {
      const job = await this.client.docAi.parse({
        file: [{ data: page.data, filename: page.fileName, contentType: page.contentType }],
        language,
        // Family pages are often a mix: printed headings, handwritten notes.
        content_type: "mixed",
        output_format: "md",
      });
      await this.waitForJob(job.job_id);
      return await this.readText(job.job_id);
    } catch (e) {
      throw toProviderError("Reading the photo", e);
    }
  }

  private async waitForJob(jobId: string): Promise<void> {
    const deadline = Date.now() + GIVE_UP_AFTER_MS;
    while (Date.now() < deadline) {
      const { status } = await this.client.docAi.getStatus(jobId);
      if (FINISHED.includes(status)) return;
      if (FAILED.includes(status)) throw new ProviderUnavailableError(`Reading the photo failed (${status})`);
      await sleep(POLL_EVERY_MS);
    }
    throw new ProviderUnavailableError("Reading the photo took too long");
  }

  /** All text blocks, page by page, in reading order. */
  private async readText(jobId: string): Promise<string> {
    const results = (await this.client.docAi.getResults(jobId)) as ParseResults;
    const paragraphs: string[] = [];

    for (const document of results.documents ?? []) {
      for (const page of document.pages ?? []) {
        const blocks = [...(page.blocks ?? [])];
        blocks.sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0));
        for (const block of blocks) {
          const text = block.text?.trim();
          if (text) paragraphs.push(text);
        }
      }
    }
    return paragraphs.join("\n\n");
  }
}

type ParseResults = {
  documents?: { pages?: { blocks?: { text?: string; reading_order?: number }[] }[] }[];
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
