// ============================================================================
// src/context/AuthContext.tsx
//
// A React "Context" lets us share data (here: "who is logged in?") with
// every component in the app, without manually passing props down through
// every level of the component tree. Any component can call
// `useAuth()` to read the current user or call login/register/logout.
// ============================================================================

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, setToken, clearToken, getToken, ApiError } from "../lib/api";
import type { User } from "../lib/types";

interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean; // true while we check if a saved token is still valid
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
}

// The context itself starts as "undefined" - our custom useAuth() hook
// below throws a helpful error if someone forgets to wrap their app in
// <AuthProvider>, instead of silently returning undefined.
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On first load, if we have a saved token (from a previous visit), ask
  // the backend "who am I?" to restore the logged-in session.
  useEffect(() => {
    async function restoreSession() {
      if (!getToken()) {
        setIsLoading(false);
        return;
      }
      try {
        const data = await api.get<{ user: User }>("/auth/me");
        setUser(data.user);
      } catch {
        // Saved token was invalid/expired - clear it silently
        clearToken();
      } finally {
        setIsLoading(false);
      }
    }
    restoreSession();
  }, []);

  async function login(email: string, password: string) {
    const data = await api.post<{ user: User; token: string }>("/auth/login", { email, password });
    setToken(data.token);
    setUser(data.user);
  }

  async function register(input: RegisterInput) {
    const data = await api.post<{ user: User; token: string }>("/auth/register", input);
    setToken(data.token);
    setUser(data.user);
  }

  function logout() {
    clearToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth() must be used inside an <AuthProvider>.");
  }
  return context;
}

// Re-export ApiError here too so pages can do:
//   import { useAuth, ApiError } from "../context/AuthContext"
export { ApiError };
