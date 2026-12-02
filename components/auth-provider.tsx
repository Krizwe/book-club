"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { authClient } from "@/lib/auth-client";

const Context = createContext<{ user: User | null; ready: boolean }>({ user: null, ready: false });
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!authClient) { queueMicrotask(() => setReady(true)); return; }
    const { data } = authClient.auth.onAuthStateChange((_event, session) => { setUser(session?.user ?? null); setReady(true); });
    void authClient.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  return <Context.Provider value={{ user, ready }}>{children}</Context.Provider>;
}
export const useAuth = () => useContext(Context);
