import type { CreateParentInput, ParentDto, UpdateParentInput } from "@baatein/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../shared/api/client";

const listKey = ["parents"] as const;
const itemKey = (id: string) => ["parents", id] as const;

export const useParents = () =>
  useQuery({ queryKey: listKey, queryFn: () => api<ParentDto[]>("/api/v1/parents") });

/** Waits (stays pending) until `id` is known. */
export const useParent = (id: string) =>
  useQuery({
    queryKey: itemKey(id),
    queryFn: () => api<ParentDto>(`/api/v1/parents/${id}`),
    enabled: id !== "",
  });

export function useCreateParent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateParentInput) => api<ParentDto>("/api/v1/parents", { method: "POST", body: input }),
    onSuccess: (parent) => {
      queryClient.setQueryData(itemKey(parent.id), parent);
      return queryClient.invalidateQueries({ queryKey: listKey, exact: true });
    },
  });
}

export function useUpdateParent(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateParentInput) =>
      api<ParentDto>(`/api/v1/parents/${id}`, { method: "PATCH", body: input }),
    onSuccess: (parent) => {
      queryClient.setQueryData(itemKey(id), parent);
      // A new relation or language can change which question (and translation) they get.
      void queryClient.invalidateQueries({ queryKey: [...itemKey(id), "question"] });
      return queryClient.invalidateQueries({ queryKey: listKey, exact: true });
    },
  });
}

export function useDeleteParent(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>(`/api/v1/parents/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: itemKey(id) });
      return queryClient.invalidateQueries({ queryKey: listKey, exact: true });
    },
  });
}
