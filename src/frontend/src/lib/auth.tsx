import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useQueryClient } from "@tanstack/react-query";
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { UserProfile, UserRole } from "./types";

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface AuthContextValue {
  user: UserProfile | null;
  role: UserRole | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
  setUser: (user: UserProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const SESSION_KEY = "vemu_session_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const {
    login: iiLogin,
    clear,
    isAuthenticated: iiAuthenticated,
    isInitializing,
  } = useInternetIdentity();
  const queryClient = useQueryClient();

  const [user, setUserState] = useState<UserProfile | null>(() => {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      return stored ? (JSON.parse(stored) as UserProfile) : null;
    } catch {
      return null;
    }
  });

  const setUser = useCallback((u: UserProfile | null) => {
    setUserState(u);
    if (u) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(u));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, []);

  // Clear user from state when Internet Identity logs out
  useEffect(() => {
    if (!iiAuthenticated && !isInitializing) {
      setUser(null);
    }
  }, [iiAuthenticated, isInitializing, setUser]);

  const login = useCallback(() => {
    iiLogin();
  }, [iiLogin]);

  const logout = useCallback(() => {
    clear();
    setUser(null);
    queryClient.clear();
  }, [clear, setUser, queryClient]);

  const isLoading = isInitializing;
  const isAuthenticated = iiAuthenticated && !isInitializing;

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role ?? null,
        isLoading,
        isAuthenticated,
        login,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
