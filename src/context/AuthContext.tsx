import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { registerAuthFailureHandler, tokenStorage } from "../api/client";
import { wmsApi } from "../api/wmsApi";
import type { User } from "../types/wms";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAdmin: boolean;
  canOperatePallets: boolean;
  login: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => tokenStorage.getUser<User>());
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(tokenStorage.getAccess()));

  const forceClearSession = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthFailureHandler(forceClearSession);
  }, [forceClearSession]);

  useEffect(() => {
    let active = true;
    const access = tokenStorage.getAccess();
    if (!access) {
      setIsLoading(false);
      return;
    }

    wmsApi
      .getMe()
      .then((freshUser) => {
        if (!active) return;
        tokenStorage.setUser(freshUser);
        setUser(freshUser);
      })
      .catch(() => {
        if (!active) return;
        forceClearSession();
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [forceClearSession]);

  const login = useCallback(async (username: string, password: string) => {
    const data = await wmsApi.login(username.trim(), password);
    tokenStorage.setSession(data.access, data.refresh, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    const refresh = tokenStorage.getRefresh();
    try {
      if (tokenStorage.getAccess()) {
        await wmsApi.logout(refresh);
      }
    } catch {
      // Ignore network/token errors during logout; always clear client session.
    } finally {
      forceClearSession();
    }
  }, [forceClearSession]);

  const value: AuthContextValue = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    isAdmin: user?.role === "ADMIN",
    canOperatePallets: user?.role === "ADMIN" || user?.role === "TECHNICIAN",
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
