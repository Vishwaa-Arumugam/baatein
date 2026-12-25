import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setAuthToken, setUnauthorizedHandler } from "../api/client";
import { tokenStore } from "./tokenStore";

type Session = {
  /** False until the saved token has been read from storage. */
  ready: boolean;
  signedIn: boolean;
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  const apply = useCallback((next: string | null) => {
    setAuthToken(next);
    setToken(next);
  }, []);

  useEffect(() => {
    tokenStore
      .get()
      .then(apply)
      .catch(() => apply(null))
      .finally(() => setReady(true));
  }, [apply]);

  const signIn = useCallback(
    async (next: string) => {
      await tokenStore.set(next);
      apply(next);
    },
    [apply],
  );

  const signOut = useCallback(async () => {
    await tokenStore.clear();
    apply(null);
    queryClient.clear();
  }, [apply, queryClient]);

  // If the server forgets us (e.g. the database was reset), go back to onboarding.
  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const value = useMemo(() => ({ ready, signedIn: token !== null, signIn, signOut }), [ready, token, signIn, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession must be used inside <SessionProvider>");
  return session;
}
