// ============================================================================
// src/app/components/RequireAdmin.tsx
//
// Like RequireAuth, but also checks that the logged-in user has the
// "admin" role. Non-admins (and logged-out visitors) get bounced away from
// the admin dashboard instead of ever seeing it render.
// ============================================================================

import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useAuth } from "../../context/AuthContext";

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  // While we're still checking if a saved login token is valid, show
  // nothing (briefly) rather than flashing the wrong page.
  if (isLoading) return null;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
