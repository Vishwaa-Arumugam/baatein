import type { CallInsight } from "@baatein/contracts";
import type { Call } from "../../domain/models.js";

/** Counts how often calls went better than the guess made before them. */
export function callInsight(checkIns: readonly Call[]): CallInsight {
  let easierThanFeared = 0;
  let happierThanExpected = 0;

  for (const call of checkIns) {
    if (call.actualAwkward !== null && call.actualAwkward < call.forecastAwkward) easierThanFeared += 1;
    if (call.actualJoy !== null && call.actualJoy > call.forecastJoy) happierThanExpected += 1;
  }

  return { checkIns: checkIns.length, easierThanFeared, happierThanExpected };
}
