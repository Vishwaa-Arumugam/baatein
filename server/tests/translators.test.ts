import { describe, expect, it } from "vitest";
import { FallbackTranslator } from "../src/adapters/composite/fallback-translator.js";
import { FakeTranslator } from "../src/adapters/fakes/language.js";

const input = { text: "What did you cook today?", to: "ta-IN", addressee: "female" } as const;

describe("FallbackTranslator", () => {
  it("uses the backup only when the main translator fails", async () => {
    const main = new FakeTranslator();
    const backup = new FakeTranslator();
    const chain = new FallbackTranslator([main, backup]);

    await chain.translate(input);
    expect(backup.calls).toHaveLength(0);

    main.failing = true;
    expect(await chain.translate(input)).toContain("What did you cook today?");
    expect(backup.calls).toHaveLength(1);
  });

  it("reports the last error when every translator fails", async () => {
    const main = Object.assign(new FakeTranslator(), { failing: true });
    const backup = Object.assign(new FakeTranslator(), { failing: true });
    await expect(new FallbackTranslator([main, backup]).translate(input)).rejects.toThrow(/out of Sarvam credits/);
  });
});
