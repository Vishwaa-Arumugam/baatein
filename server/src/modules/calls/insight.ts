import { CALIBRATED_AFTER, CALIBRATION_MARGIN, type CallInsight } from "@baatein/contracts";
import type { Call } from "../../domain/models.js";

/**
 * How this parent's calls have gone compared with the guesses made before them.
 * `checkIns` must be oldest first.
 */
export function callInsight(checkIns: readonly Call[]): CallInsight {
  const guessed = checkIns.filter(hasGuessAndResult);

  let easierThanFeared = 0;
  let happierThanExpected = 0;
  for (const call of guessed) {
    if (call.actualAwkward! < call.forecastAwkward!) easierThanFeared += 1;
    if (call.actualJoy! > call.forecastJoy!) happierThanExpected += 1;
  }

  return {
    checkIns: checkIns.length,
    guessed: guessed.length,
    easierThanFeared,
    happierThanExpected,
    calibrated: isCalibrated(guessed),
  };
}

/**
 * The fading rule: once the last few guesses were all close to reality, the user has
 * learned how calls really go, and the forecast has nothing left to teach.
 */
function isCalibrated(guessed: readonly Call[]): boolean {
  if (guessed.length < CALIBRATED_AFTER) return false;
  const recent = guessed.slice(-CALIBRATED_AFTER);
  return recent.every(wasAccurate);
}

function wasAccurate(call: Call): boolean {
  const awkwardGap = Math.abs(call.actualAwkward! - call.forecastAwkward!);
  const joyGap = Math.abs(call.actualJoy! - call.forecastJoy!);
  return awkwardGap <= CALIBRATION_MARGIN && joyGap <= CALIBRATION_MARGIN;
}

function hasGuessAndResult(call: Call): boolean {
  if (call.forecastAwkward === null || call.forecastJoy === null) return false;
  return call.actualAwkward !== null && call.actualJoy !== null;
}
