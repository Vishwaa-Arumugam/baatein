import { useQuery } from "@tanstack/react-query";
import { API_URL } from "./baseUrl";

type Health = { ok: boolean; db: boolean };

async function fetchHealth(): Promise<Health> {
  const response = await fetch(`${API_URL}/health`);
  return response.json();
}

/** Whether the phone can reach the server, and the server can reach the database. */
export function useServerHealth() {
  return useQuery({ queryKey: ["health"], queryFn: fetchHealth, retry: false });
}
