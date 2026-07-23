// ============================================================================
// src/app/components/RequireAuth.tsx
//
// Wrap any route element with this component to make it "protected" - if
// nobody is logged in, the visitor is redirected to /login instead of
// seeing the page.
// ============================================================================

import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useAuth } from "../../context/AuthContext";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  // While we're still checking if a saved login token is valid, show
  // nothing (briefly) rather than flashing the login page unnecessarily.
  if (isLoading) return null;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
