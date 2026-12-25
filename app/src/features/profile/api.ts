import type { CreateUserInput, CreateUserResponse, UpdateMeInput, UserDto } from "@baatein/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../shared/api/client";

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
