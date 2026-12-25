import type { CurrentQuestionResponse, QuestionAudioResponse, QuestionDto } from "@baatein/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../shared/api/client";

export const currentQuestionKey = (parentId: string) => ["parents", parentId, "question"] as const;
const talkedKey = (parentId: string) => ["parents", parentId, "talked"] as const;

export const useCurrentQuestion = (parentId: string) =>
  useQuery({
    queryKey: currentQuestionKey(parentId),
    queryFn: () => api<CurrentQuestionResponse>(`/api/v1/parents/${parentId}/questions/current`),
  });

export const useTalkedQuestions = (parentId: string) =>
  useQuery({
    queryKey: talkedKey(parentId),
    queryFn: () => api<QuestionDto[]>(`/api/v1/parents/${parentId}/questions/talked`),
  });

type Action = { entryId: string; action: "talked" | "skip" };

/** "We talked about it" or "Try another". The server replies with the next question. */
export function useAnswerQuestion(parentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, action }: Action) =>
      api<CurrentQuestionResponse>(`/api/v1/parents/${parentId}/questions/${entryId}/${action}`, { method: "POST" }),
    onSuccess: (next, { action }) => {
      queryClient.setQueryData(currentQuestionKey(parentId), next);
      if (action === "talked") return queryClient.invalidateQueries({ queryKey: talkedKey(parentId) });
    },
  });
}

/** Asks the server for the spoken question. The first time costs a little Sarvam credit; after that it's saved. */
export function useQuestionAudio(parentId: string) {
  return useMutation({
    mutationFn: ({ entryId, target }: { entryId: string; target: "me" | "parent" }) =>
      api<QuestionAudioResponse>(`/api/v1/parents/${parentId}/questions/${entryId}/audio`, {
        method: "POST",
        body: { for: target },
      }),
  });
}
