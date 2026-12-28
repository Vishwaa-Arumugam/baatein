import type { FinishKahaaniInput, KahaaniInviteDto, KahaaniResponse, NewKahaaniResponse } from "@baatein/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../shared/api/client";

const kahaaniKey = (parentId: string) => ["parents", parentId, "kahaani"] as const;

/** The latest Kahaani Call. While the parent hasn't talked yet, check again every so often. */
export const useKahaani = (parentId: string) =>
  useQuery({
    queryKey: kahaaniKey(parentId),
    queryFn: () => api<KahaaniResponse>(`/api/v1/parents/${parentId}/kahaani`),
    refetchInterval: (query) => {
      const waiting = query.state.data?.kahaani?.status === "waiting";
      if (waiting) return 10_000;
      return false;
    },
  });

export function useMakeKahaaniLink(parentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<NewKahaaniResponse>(`/api/v1/parents/${parentId}/kahaani`, { method: "POST" }),
    onSuccess: (made) => queryClient.setQueryData(kahaaniKey(parentId), { kahaani: made.kahaani }),
  });
}

// ---------- The parent's side, opened from the link (no sign-in) ----------

export const useKahaaniInvite = (token: string) =>
  useQuery({
    queryKey: ["kahaani", token],
    queryFn: () => api<KahaaniInviteDto>(`/api/v1/kahaani/${token}`),
    staleTime: Infinity,
  });

export const useFinishKahaani = (token: string) =>
  useMutation({
    mutationFn: (input: FinishKahaaniInput) =>
      api<{ status: string }>(`/api/v1/kahaani/${token}/finish`, { method: "POST", body: input }),
  });
