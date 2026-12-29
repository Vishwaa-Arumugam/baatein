import { LANGUAGES } from "@baatein/contracts";
import type { SarvamAIClient } from "sarvamai";
import type { StoryExtractor, StoryInput, StoryNotes } from "../../ports/conversation.js";
import { toProviderError } from "./errors.js";

// The model must answer in exactly this shape.
const SCHEMA = {
  type: "object",
  properties: {
    story: { type: ["string", "null"] },
    followUp: { type: ["string", "null"] },
  },
  required: ["story", "followUp"],
  additionalProperties: false,
};

// With the appreciation echo: also how the parent said the user's last call felt.
const ECHO_SCHEMA = {
  ...SCHEMA,
  properties: { ...SCHEMA.properties, echo: { type: ["string", "null"] } },
  required: ["story", "followUp", "echo"],
};

/** Sarvam 105B reads the after-call voice note and pulls out the story and a follow-up question. */
export class SarvamStoryExtractor implements StoryExtractor {
  constructor(private readonly client: SarvamAIClient) {}

  async extract(input: StoryInput): Promise<StoryNotes> {
    console.log(`[sarvam] sarvam-105b extract story (${input.transcript.length} chars)`);
    try {
      const response = await this.client.chat.completionsV2({
        model: "sarvam-105b",
        reasoning_effort: "none",
        temperature: 0.3,
        max_tokens: 400,
        response_format: {
          type: "json_schema",
          json_schema: { name: "call_notes", schema: schemaFor(input), strict: true },
        },
        messages: [
          { role: "system", content: systemPrompt(input) },
          { role: "user", content: input.transcript },
        ],
      });
      return parseNotes(response.choices[0]?.message?.content);
    } catch (e) {
      throw toProviderError("Story notes", e);
    }
  }
}

function systemPrompt(input: StoryInput): string {
  const lines = [
    "You help people remember their phone calls with their parents and grandparents.",
  ];
  if (input.source === "kahaani") {
    lines.push(`${input.parentName} (the user's ${input.relation}) just told a story to Baatein's listening agent on a voice call. Here is the transcript.`);
  } else {
    lines.push(`The user just called ${input.parentName} (their ${input.relation}) and recorded a short voice note about how it went.`);
  }
  if (input.question) lines.push(`They planned to ask: "${input.question}"`);
  lines.push(
    "From it, write two things:",
    `- story: one or two warm sentences about what ${input.parentName} shared, a memory, a detail or a feeling. Use only what was said; never invent. Null if nothing was shared.`,
    `- followUp: one short, natural question the user could ask ${input.parentName} next time, building on what was said. Null if there's nothing to build on.`,
    `Write both in ${languageName(input.replyLanguage)}, simply and kindly, as if talking to the user. No advice, no judgement.`,
  );
  if (input.echoFor) {
    lines.push(
      `At the start, Baatein asked ${input.parentName} how ${input.echoFor}'s recent phone call felt to them.`,
      `- echo: one short line saying how ${input.parentName} said that call felt, as close to their own words as you can, in ${languageName(input.replyLanguage)}. Leave their own warm words (like "romba santhosham") in, with a translation. Null if they didn't really say.`,
    );
  }
  return lines.join("\n");
}

function schemaFor(input: StoryInput) {
  if (input.echoFor) return ECHO_SCHEMA;
  return SCHEMA;
}

function languageName(code: string): string {
  const language = LANGUAGES.find((l) => l.code === code);
  if (!language) return "English";
  return language.english;
}

/** Reads the model's JSON reply; anything unexpected becomes empty notes rather than an error. */
function parseNotes(reply: string | null | undefined): StoryNotes {
  if (!reply) return { story: null, followUp: null };
  try {
    const data = JSON.parse(reply) as { story?: unknown; followUp?: unknown; echo?: unknown };
    return { story: cleanText(data.story), followUp: cleanText(data.followUp), echo: cleanText(data.echo) };
  } catch {
    return { story: null, followUp: null };
  }
}

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (text === "") return null;
  return text;
}
