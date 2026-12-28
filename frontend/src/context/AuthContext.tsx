// ============================================================================
// src/context/AuthContext.tsx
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
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      try {
        const data = await api.get<{ user: User }>("/auth/me");
        setUser(data.user);
      } catch {
        if (getToken()) clearToken();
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

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch {
      // Clear local session even if the network request fails
    }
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

export { ApiError };
