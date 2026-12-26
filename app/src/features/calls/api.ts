import type {
  CallResponse,
  CallSummaryResponse,
  DebriefFields,
  PendingCallResponse,
  StartCallInput,
} from "@baatein/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../shared/api/client";
import { buildDebriefForm } from "./upload";

const callKey = (callId: string) => ["calls", callId] as const;
const pendingKey = (parentId: string) => ["parents", parentId, "pending-call"] as const;

export const useCall = (callId: string) =>
  useQuery({ queryKey: callKey(callId), queryFn: () => api<CallResponse>(`/api/v1/calls/${callId}`) });

/** A recent call to this parent that still needs its after-call check-in. */
export const usePendingCall = (parentId: string) =>
  useQuery({
    queryKey: pendingKey(parentId),
    queryFn: () => api<PendingCallResponse>(`/api/v1/parents/${parentId}/calls/pending`),
  });

/** How calls with this parent have gone so far, including whether guesses can be skipped. */
export const useCallSummary = (parentId: string) =>
  useQuery({
    queryKey: ["parents", parentId, "call-summary"],
    queryFn: () => api<CallSummaryResponse>(`/api/v1/parents/${parentId}/calls/summary`),
  });

/** Saves the guess made before calling. */
export function useStartCall() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: StartCallInput) => api<CallResponse>("/api/v1/calls", { method: "POST", body: input }),
    onSuccess: (result) => {
      queryClient.setQueryData(callKey(result.call.id), result);
      return queryClient.invalidateQueries({ queryKey: pendingKey(result.call.parentId) });
    },
  });
}

type Debrief = { fields: DebriefFields; voiceNoteUri: string | null };

/** Sends the after-call check-in. The server transcribes the voice note before replying. */
export function useDebrief(callId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ fields, voiceNoteUri }: Debrief) => {
      const form = await buildDebriefForm(fields, voiceNoteUri);
      return api<CallResponse>(`/api/v1/calls/${callId}/debrief`, { method: "POST", body: form });
    },
    onSuccess: (result) => {
      queryClient.setQueryData(callKey(callId), result);
      // The question may have moved on, and the pending check-in is done.
      return queryClient.invalidateQueries({ queryKey: ["parents", result.call.parentId] });
    },
  });
}
