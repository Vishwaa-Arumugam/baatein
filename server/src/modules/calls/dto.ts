import type { CallDto, CallResponse, Feelings } from "@baatein/contracts";
import type { Call } from "../../domain/models.js";
import type { CallView } from "./service.js";

export function toCallResponse(view: CallView): CallResponse {
  return { call: toCallDto(view), insight: view.insight };
}

export function toCallDto({ call, question }: CallView): CallDto {
  return {
    id: call.id,
    parentId: call.parentId,
    status: call.status,
    question,
    forecast: forecastFeelings(call),
    actual: actualFeelings(call),
    askedQuestion: call.askedQuestion,
    transcript: call.transcript,
    story: call.story,
    followUp: call.followUp,
    mood: call.mood,
    keptInFamilyBook: call.keepStory === true && call.story !== null,
    createdAt: call.createdAt.toISOString(),
    debriefedAt: toIso(call.debriefedAt),
  };
}

function forecastFeelings(call: Call): Feelings | null {
  if (call.forecastAwkward === null || call.forecastJoy === null) return null;
  return { awkward: call.forecastAwkward, joy: call.forecastJoy };
}

function actualFeelings(call: Call): Feelings | null {
  if (call.actualAwkward === null || call.actualJoy === null) return null;
  return { awkward: call.actualAwkward, joy: call.actualJoy };
}

function toIso(date: Date | null): string | null {
  if (!date) return null;
  return date.toISOString();
}
