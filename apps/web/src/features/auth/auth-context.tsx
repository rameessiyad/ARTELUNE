"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi, type RegisterInput } from "@/lib/api/auth";
import { setSessionLostHandler } from "@/lib/api/client";
import type { User } from "@/types/api";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  login: (input: { email: string; password: string; remember_me: boolean }) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<User | null>(null);

  const setSession = useCallback((u: User | null) => {
    setUser(u);
    setStatus(u ? "authenticated" : "unauthenticated");
  }, []);

  // Restore the session on first load (the client transparently refreshes an expired access token).
  useEffect(() => {
    let cancelled = false;
    setSessionLostHandler(() => setSession(null));
    authApi
      .me()
      .then((s) => !cancelled && setSession(s.user))
      .catch(() => !cancelled && setSession(null));
    return () => {
      cancelled = true;
      setSessionLostHandler(null);
    };
  }, [setSession]);

  const login = useCallback(async (input: Parameters<AuthContextValue["login"]>[0]) => setSession((await authApi.login(input)).user), [setSession]);
  const register = useCallback(async (input: RegisterInput) => setSession((await authApi.register(input)).user), [setSession]);
  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setSession(null); // even if the request fails, drop the local session
    }
  }, [setSession]);

  const value = useMemo(() => ({ status, user, login, register, logout, updateUser: setUser as (u: User) => void }), [status, user, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
