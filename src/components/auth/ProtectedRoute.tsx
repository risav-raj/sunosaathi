import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingSplash } from '../ui/LoadingSplash';
import type { UserProfile } from '../../types';

type AllowedRole = UserProfile['role'];

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: AllowedRole[];
}

/**
 * Enforces authentication (and optional role restrictions) across feature routes.
 * Unauthenticated visitors are redirected to `/login` with their intended destination preserved.
 */
export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, userProfile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSplash fullScreen={false} />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && userProfile && !allowedRoles.includes(userProfile.role)) {
    const fallback =
      userProfile.role === 'admin'
        ? '/admin'
        : userProfile.role === 'official'
          ? '/official'
          : '/voice';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
