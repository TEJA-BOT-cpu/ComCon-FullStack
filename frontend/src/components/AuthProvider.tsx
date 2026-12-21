"use client";

import React, { createContext, useCallback, useEffect, useState } from "react";
import { fetchCurrentUser, logoutSession } from "@/services/authApi";
import { AuthUser } from "@/types/user";
import { useToast } from "./ToastProvider";

export interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  refreshUser: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    setLoading(true);
    setError(null);
    try {
      const current = await fetchCurrentUser();
      setUser(current);
      return current;
    } catch (err) {
      setUser(null);
      const message =
        err instanceof Error ? err.message : "Failed to verify authentication session.";
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((current) => {
        if (active) {
          setUser(current);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setUser(null);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to verify authentication session."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const authStatus = params.get("auth");
      if (authStatus === "success") {
        showToast("success", "Signed in with Google successfully.");
      } else if (authStatus === "error") {
        showToast(
          "error",
          "Google sign-in could not be completed. Ensure your Google email is verified and try again."
        );
      }
      if (authStatus) {
        params.delete("auth");
        const cleanQuery = params.toString();
        const nextUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${window.location.hash}`;
        window.history.replaceState({}, "", nextUrl);
      }
    }

    return () => {
      active = false;
    };
  }, [showToast]);

  const logout = useCallback(async () => {
    try {
      await logoutSession();
      setUser(null);
      showToast("info", "You have been signed out.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Logout failed.";
      showToast("error", msg);
    }
  }, [showToast]);

  return (
    <AuthContext.Provider value={{ user, loading, error, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
