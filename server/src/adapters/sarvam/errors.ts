import { SarvamAIError } from "sarvamai";
import { ProviderUnavailableError } from "../../ports/language.js";

/** Turns Sarvam SDK errors into one readable error type the services understand. */
export function toProviderError(what: string, e: unknown): Error {
  if (e instanceof SarvamAIError) {
    const reason =
      e.statusCode === 402
        ? "out of Sarvam credits"
        : e.statusCode === 403 || e.statusCode === 401
          ? "Sarvam rejected the API key"
          : e.statusCode === 429
            ? "Sarvam rate limit hit"
            : `Sarvam returned ${e.statusCode ?? "an error"}: ${e.message}`;
    return new ProviderUnavailableError(`${what} failed: ${reason}`);
  }
  return e instanceof Error ? e : new Error(String(e));
}
