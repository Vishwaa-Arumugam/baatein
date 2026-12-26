import { LANGUAGES } from "@baatein/contracts";
import type { SarvamAIClient } from "sarvamai";
import type { DictateContext, DictatedStory, StoryDictator, VoiceNote } from "../../ports/conversation.js";
import { toProviderError } from "./errors.js";

/** Sarvam Dictate: turns "let me tell you what Amma said…" into a clean Family Book page. */
export class SarvamStoryDictator implements StoryDictator {
  constructor(private readonly client: SarvamAIClient) {}

  async write(note: VoiceNote, context: DictateContext): Promise<DictatedStory> {
    console.log(`[sarvam] dictate story page (${Math.round(note.data.byteLength / 1024)} KB)`);
    try {
      const response = await this.client.dictate.transcribe({
        file: { data: note.data, filename: note.fileName, contentType: note.contentType },
        language_code: "auto",
        mode: "codemix",
        style: { preset: "clean" },
        context: {
          text: `Someone is retelling a story that ${context.parentName} (their ${context.relation}) shared with them.`,
        },
        output_rules: outputRules(context),
      });
      return toStory(response.output?.text, response.text, response.transcript);
    } catch (e) {
      throw toProviderError("Dictation", e);
    }
  }
}

function outputRules({ parentName, writeIn }: DictateContext): string {
  const language = LANGUAGES.find((l) => l.code === writeIn)?.english ?? "English";
  return [
    "Return JSON with exactly two keys:",
    `- "title": a short, warm title for this memory of ${parentName}, at most 8 words.`,
    `- "story": the memory written as one or two short paragraphs for a family book, in the third person about ${parentName}. Keep every detail the speaker said and add nothing new.`,
    `Write both values in ${language}.`,
  ].join("\n");
}

/** Uses Dictate's JSON output; if that's missing, falls back to the cleaned-up text. */
function toStory(output: string | null | undefined, cleanText: string, transcript: string): DictatedStory {
  const parsed = parseJson(output);
  const story = parsed?.story?.trim() || cleanText.trim();
  if (!story) throw new Error("Dictate returned no text");

  let title: string | null = null;
  if (parsed?.title && parsed.title.trim() !== "") title = parsed.title.trim();
  return { title, story, transcript };
}

function parseJson(output: string | null | undefined): { title?: string; story?: string } | null {
  if (!output) return null;
  try {
    return JSON.parse(output) as { title?: string; story?: string };
  } catch {
    return null;
  }
}
