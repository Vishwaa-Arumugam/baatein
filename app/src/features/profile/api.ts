import type { CreateUserInput, CreateUserResponse, UpdateMeInput, UserDto } from "@baatein/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../shared/api/client";
import { appendVoiceNote } from "../../shared/api/voiceNoteUpload";

const meKey = ["me"] as const;

export const useMe = () => useQuery({ queryKey: meKey, queryFn: () => api<UserDto>("/api/v1/me") });

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => api<CreateUserResponse>("/api/v1/users", { method: "POST", body: input }),
    onSuccess: ({ user }) => queryClient.setQueryData(meKey, user),
  });
}

export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMeInput) => api<UserDto>("/api/v1/me", { method: "PATCH", body: input }),
    onSuccess: (user) => {
      queryClient.setQueryData(meKey, user);
      // Questions are shown in your language, so a new language means fetching them again.
      return queryClient.invalidateQueries({ queryKey: ["parents"] });
    },
  });
}

/** Saves the user's own voice (Content Studio voice cloning). Needs their consent. */
export function useSaveOwnVoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (sampleUri: string) => {
      const form = new FormData();
      form.append("consent", "true");
      await appendVoiceNote(form, sampleUri);
      return api<UserDto>("/api/v1/me/voice", { method: "POST", body: form });
    },
    onSuccess: (user) => queryClient.setQueryData(meKey, user),
  });
}

export function useDeleteOwnVoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<UserDto>("/api/v1/me/voice", { method: "DELETE" }),
    onSuccess: (user) => queryClient.setQueryData(meKey, user),
  });
}
