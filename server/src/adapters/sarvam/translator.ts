import { LANGUAGES, type Addressee } from "@baatein/contracts";
import type { SarvamAIClient } from "sarvamai";
import type { TranslateInput, Translator } from "../../ports/language.js";
import { toProviderError } from "./errors.js";

const listener: Record<Addressee, string> = {
  female: "their mother or grandmother",
  male: "their father or grandfather",
  any: "an elder in their family",
};

function systemPrompt({ to, addressee }: TranslateInput): string {
  const language = LANGUAGES.find((l) => l.code === to)?.english ?? to;
  return [
    "You translate short conversation-starter questions for Baatein, an app that helps adult children call their parents more often.",
    `The speaker is an adult child talking on the phone to ${listener[addressee]}.`,
    `Translate the English question into natural, warm, spoken ${language}, the way a loving family member would actually say it on a call. Not literal, not bookish.`,
    `Use the respectful form of "you" that people use with parents and elders in ${language}.`,
    addressee === "any"
      ? "The listener's gender is unknown; prefer gender-neutral phrasing."
      : `Where the grammar depends on gender, address the listener as ${addressee === "female" ? "a woman" : "a man"}.`,
    "The speaker's own gender is unknown, so avoid gendered first-person verb forms where you can.",
    "Keep the meaning, keep it a question, keep it short. Everyday English loanwords people really use (TV, serial, film) may stay.",
    `Write in the native ${language} script.`,
    "Reply with only the translated question: no quotes, notes or explanations.",
  ].join("\n");
}

/** Context-aware translation with Sarvam 105B (reasoning off, so it's fast and cheap). */
export class SarvamTranslator implements Translator {
  constructor(private readonly client: SarvamAIClient) {}

  async translate(input: TranslateInput): Promise<string> {
    console.log(`[sarvam] sarvam-105b translate en-IN → ${input.to} (${input.text.length} chars)`);
    try {
      const res = await this.client.chat.completionsV2({
        model: "sarvam-105b",
        reasoning_effort: "none",
        temperature: 0.2,
        max_tokens: 300,
        messages: [
          { role: "system", content: systemPrompt(input) },
          { role: "user", content: input.text },
        ],
      });
      const text = res.choices[0]?.message?.content?.trim().replace(/^["'“”]+|["'“”]+$/g, "").trim();
      if (!text) throw new Error("Sarvam 105B returned an empty translation");
      return text;
    } catch (e) {
      throw toProviderError("Translation", e);
    }
  }
}
