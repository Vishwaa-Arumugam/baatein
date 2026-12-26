import type { FamilyBookResponse, StoryDto } from "@baatein/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../shared/api/client";
import { appendVoiceNote } from "../../shared/api/voiceNoteUpload";

const storiesKey = (parentId: string) => ["parents", parentId, "stories"] as const;
const bookKey = (parentId: string) => ["parents", parentId, "book"] as const;

export const useStories = (parentId: string) =>
  useQuery({ queryKey: storiesKey(parentId), queryFn: () => api<StoryDto[]>(`/api/v1/parents/${parentId}/stories`) });

/** "Tell a story": Sarvam Dictate turns the recording into a written page. */
export function useDictateStory(parentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (voiceNoteUri: string) => {
      const form = new FormData();
      await appendVoiceNote(form, voiceNoteUri);
      return api<StoryDto>(`/api/v1/parents/${parentId}/stories/dictate`, { method: "POST", body: form });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: storiesKey(parentId) }),
  });
}

/** The latest Family Book. While Document AI is translating it, check again every few seconds. */
export const useFamilyBook = (parentId: string) =>
  useQuery({
    queryKey: bookKey(parentId),
    queryFn: () => api<FamilyBookResponse>(`/api/v1/parents/${parentId}/book`),
    refetchInterval: (query) => {
      const translating = query.state.data?.book?.status === "translating";
      if (translating) return 4000;
      return false;
    },
  });

export function useMakeBook(parentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<FamilyBookResponse>(`/api/v1/parents/${parentId}/book`, { method: "POST" }),
    onSuccess: (result) => queryClient.setQueryData(bookKey(parentId), result),
  });
}
