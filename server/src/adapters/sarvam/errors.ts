import { SarvamAIError } from "sarvamai";
import { ProviderUnavailableError } from "../../ports/language.js";

/** Turns Sarvam SDK errors into one readable error type the services understand. */
export function toProviderError(what: string, error: unknown): Error {
  if (error instanceof SarvamAIError) {
    const reason = describeSarvamError(error.statusCode, error.message);
    return new ProviderUnavailableError(`${what} failed: ${reason}`);
  }
  if (error instanceof Error) return error;
  return new Error(String(error));
}

function describeSarvamError(status: number | undefined, message: string): string {
  switch (status) {
    case 402:
      return "out of Sarvam credits";
    case 401:
    case 403:
      return "Sarvam rejected the API key";
    case 429:
      return "Sarvam rate limit hit";
    default:
      return `Sarvam returned ${status ?? "an error"}: ${message}`;
  }
}
