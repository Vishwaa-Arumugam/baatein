import type { LanguageCode } from "@baatein/contracts";
import type { SarvamAI, SarvamAIClient } from "sarvamai";
import type { BookTranslator } from "../../ports/conversation.js";
import { ProviderUnavailableError } from "../../ports/language.js";
import { toProviderError } from "./errors.js";

const POLL_EVERY_MS = 3000;
const GIVE_UP_AFTER_MS = 10 * 60 * 1000;

/**
 * Sarvam Document AI (Document Translation): translates the whole Family Book HTML file,
 * keeping its layout. It's a job: create → upload → start → wait → export → download.
 */
export class SarvamDocumentTranslator implements BookTranslator {
  constructor(private readonly client: SarvamAIClient) {}

  async translateHtml(html: string, from: LanguageCode, to: LanguageCode): Promise<string> {
    const target = documentLanguage(to);
    console.log(`[sarvam] document translation ${from} → ${target} (${html.length} chars)`);
    try {
      const jobId = await this.createAndUpload(html, from, target);
      console.log(`[sarvam] document translation job ${jobId}: uploaded, starting`);
      await this.client.documentTranslation.start(jobId);
      await this.waitForTranslation(jobId);
      console.log(`[sarvam] document translation job ${jobId}: translated, exporting`);
      return await this.exportAndDownload(jobId, target);
    } catch (e) {
      throw toProviderError("Book translation", e);
    }
  }

  private async createAndUpload(html: string, from: LanguageCode, target: SarvamAI.DocumentLanguage): Promise<string> {
    const job = await this.client.documentTranslation.create({
      job_name: "baatein-family-book",
      source_language_code: documentLanguage(from),
      target_language_codes: [target],
      original_filename: "family-book.html",
      genre: "NON_FICTION",
      style_guidelines:
        "A family book of stories a parent told their child. Keep it warm, simple and spoken, as a family member would say it. Keep names of people and places as they are.",
    });
    const upload = await fetch(job.upload_url, {
      method: "PUT",
      headers: { "Content-Type": "text/html" },
      body: html,
    });
    if (!upload.ok) throw new ProviderUnavailableError(`Book upload failed (${upload.status})`);
    return job.job_id;
  }

  private async waitForTranslation(jobId: string): Promise<void> {
    const deadline = Date.now() + GIVE_UP_AFTER_MS;
    while (Date.now() < deadline) {
      const status = await this.client.documentTranslation.getLiveStatus(jobId);
      if (status.job_state === "Completed" || status.job_state === "PartiallyCompleted") return;
      if (status.job_state === "Failed") throw new Error(status.error_message ?? "Translation failed");
      await sleep(POLL_EVERY_MS);
    }
    throw new Error("Translation took too long");
  }

  private async exportAndDownload(jobId: string, target: SarvamAI.DocumentLanguage): Promise<string> {
    await this.client.documentTranslation.triggerExport(jobId, { lang: target });
    const deadline = Date.now() + GIVE_UP_AFTER_MS;
    while (Date.now() < deadline) {
      const status = await this.client.documentTranslation.getExportStatus(jobId, { lang: target });
      if (status.export_state === "Completed" && status.download_url) {
        const file = await fetch(status.download_url);
        if (!file.ok) throw new Error(`Download failed (${file.status})`);
        return await file.text();
      }
      if (status.export_state === "Failed") throw new Error(status.error_message ?? "Export failed");
      await sleep(POLL_EVERY_MS);
    }
    throw new Error("Export took too long");
  }
}

/** Document Translation uses "or-IN" for Odia, where the rest of Baatein uses "od-IN". */
function documentLanguage(code: LanguageCode): SarvamAI.DocumentLanguage {
  if (code === "od-IN") return "or-IN";
  return code as SarvamAI.DocumentLanguage;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
