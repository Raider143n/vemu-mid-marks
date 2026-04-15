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
// Demo credential definitions
// ---------------------------------------------------------------------------

import { UserRole as UserRoleEnum } from "./types";

interface DemoCredential {
  email: string;
  password: string;
  role: UserRole;
  name: string;
  username: string;
}

const DEMO_CREDENTIALS: DemoCredential[] = [
  {
    email: "hod@vemu.ac.in",
    password: "hod@1234",
    role: UserRoleEnum.HOD,
    name: "Dr. S. Ramesh Kumar",
    username: "hod",
  },
  {
    email: "classteacher@vemu.ac.in",
    password: "teacher@1234",
    role: UserRoleEnum.ClassTeacher,
    name: "Mrs. Padmavathi",
    username: "classteacher",
  },
  {
    email: "subjectteacher@vemu.ac.in",
    password: "subject@1234",
    role: UserRoleEnum.SubjectTeacher,
    name: "Mr. Ravi Kumar",
    username: "subjectteacher",
  },
  {
    email: "student@vemu.ac.in",
    password: "student@1234",
    role: UserRoleEnum.Student,
    name: "Priya Sharma",
    username: "student",
  },
];

// Create a deterministic fake Principal string for demo users
function makeDemoPrincipal(username: string): string {
  return `demo-${username}-0000000000000000`;
}

export function findDemoCredential(
  email: string,
  password: string,
): DemoCredential | null {
  const match = DEMO_CREDENTIALS.find(
    (c) =>
      c.email.toLowerCase() === email.toLowerCase().trim() &&
      c.password === password,
  );
  return match ?? null;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface AuthContextValue {
  user: UserProfile | null;
  role: UserRole | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isDemoSession: boolean;
  login: () => void;
  loginWithDemo: (email: string, password: string) => DemoCredential | null;
  logout: () => void;
  setUser: (user: UserProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const SESSION_KEY = "vemu_session_user";
const DEMO_SESSION_KEY = "vemu_demo_session";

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

  const [isDemoSession, setIsDemoSession] = useState<boolean>(() => {
    return localStorage.getItem(DEMO_SESSION_KEY) === "true";
  });

  const setUser = useCallback((u: UserProfile | null) => {
    setUserState(u);
    if (u) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(u));
    } else {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(DEMO_SESSION_KEY);
      setIsDemoSession(false);
    }
  }, []);

  // Clear user from state when Internet Identity logs out (only for II sessions)
  useEffect(() => {
    if (!iiAuthenticated && !isInitializing && !isDemoSession) {
      setUser(null);
    }
  }, [iiAuthenticated, isInitializing, isDemoSession, setUser]);

  const login = useCallback(() => {
    iiLogin();
  }, [iiLogin]);

  /** Log in with demo credentials. Returns matched credential or null if invalid. */
  const loginWithDemo = useCallback(
    (email: string, password: string): DemoCredential | null => {
      const cred = findDemoCredential(email, password);
      if (!cred) return null;

      // Build a fake UserProfile for demo session
      const profile: UserProfile = {
        principal: makeDemoPrincipal(
          cred.username,
        ) as unknown as UserProfile["principal"],
        username: cred.username,
        name: cred.name,
        role: cred.role,
      };

      setUserState(profile);
      localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
      localStorage.setItem(DEMO_SESSION_KEY, "true");
      setIsDemoSession(true);

      return cred;
    },
    [],
  );

  const logout = useCallback(() => {
    if (!isDemoSession) {
      clear();
    }
    setUser(null);
    queryClient.clear();
  }, [clear, isDemoSession, setUser, queryClient]);

  const isLoading = isInitializing;

  // isAuthenticated: either II session or demo session
  const isAuthenticated = (iiAuthenticated && !isInitializing) || isDemoSession;

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role ?? null,
        isLoading,
        isAuthenticated,
        isDemoSession,
        login,
        loginWithDemo,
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
