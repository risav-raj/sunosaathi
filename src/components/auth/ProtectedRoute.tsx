import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingSplash } from '../ui/LoadingSplash';

interface ProtectedRouteProps {
  children: ReactNode;
}

/**
 * Enforces authentication across all citizen, official, and admin feature routes.
 * Unauthenticated visitors are redirected to `/login` with their intended destination preserved.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSplash fullScreen={false} />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
