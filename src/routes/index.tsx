import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, useParams } from 'react-router-dom';
import { Layout, AuthLayout, DashboardLayout } from '../components/layout/Layout';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../pages/LoginPage';
import { AdminPortalGateway } from '../pages/AdminPortalGateway';
import { LoadingSplash } from '../components/ui/LoadingSplash';
import { resolveAdminEntry } from '../services/aiService';
import type { UserProfile } from '../types';

type AllowedRole = UserProfile['role'];

const RegisterPage = lazy(() =>
  import('../pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const CitizenDashboard = lazy(() =>
  import('../pages/CitizenDashboard').then((m) => ({ default: m.CitizenDashboard }))
);
const ComplaintFormPage = lazy(() =>
  import('../pages/ComplaintFormPage').then((m) => ({ default: m.ComplaintFormPage }))
);
const ComplaintTrackingPage = lazy(() =>
  import('../pages/ComplaintTrackingPage').then((m) => ({ default: m.ComplaintTrackingPage }))
);
const VoiceAssistantPage = lazy(() =>
  import('../pages/VoiceAssistantPage').then((m) => ({ default: m.VoiceAssistantPage }))
);
const AdminDashboard = lazy(() =>
  import('../pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const OfficialDepartmentPage = lazy(() =>
  import('../pages/OfficialDepartmentPage').then((m) => ({ default: m.OfficialDepartmentPage }))
);
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);

function RouteFallback() {
  return <LoadingSplash fullScreen={false} />;
}

function withProtectedSuspense(element: ReactNode, allowedRoles?: AllowedRole[]) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <Suspense fallback={<RouteFallback />}>{element}</Suspense>
    </ProtectedRoute>
  );
}

function LegacyTrackRedirect() {
  const { complaintId } = useParams();
  return <Navigate to={complaintId ? `/track/${complaintId}` : '/track'} replace />;
}

/**
 * Renders the dedicated Admin Portal immediately when visited on an admin host
 * (`admin.*`, `*-admin.*`, or any custom domain set in Cloudflare D1 `portal_settings.admin_domain`),
 * otherwise serves the public citizen Intro / LandingPage.
 */
function RootEntrySwitch() {
  const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
  const looksLikeAdminHost = host.startsWith('admin.') || host.includes('-admin.');
  const [isAdminDomain, setIsAdminDomain] = useState(looksLikeAdminHost);

  useEffect(() => {
    let active = true;
    void resolveAdminEntry('/', host)
      .then((res) => {
        if (active && res.isAdminDomain) {
          setIsAdminDomain(true);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [host]);

  if (isAdminDomain) {
    return <AdminPortalGateway forceAdminHostCheck />;
  }
  return <LandingPage />;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <RootEntrySwitch /> },
      { path: 'voice', element: withProtectedSuspense(<VoiceAssistantPage />) },
      { path: 'report', element: withProtectedSuspense(<ComplaintFormPage />) },
      { path: 'track', element: withProtectedSuspense(<ComplaintTrackingPage />) },
      { path: 'track/:complaintId', element: withProtectedSuspense(<ComplaintTrackingPage />) },
      { path: 'complaint/track', element: <Navigate to="/track" replace /> },
      { path: 'complaint/track/:complaintId', element: <LegacyTrackRedirect /> },
      { path: 'complaint/new', element: <Navigate to="/voice" replace /> },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      {
        path: '/register',
        element: (
          <Suspense fallback={<RouteFallback />}>
            <RegisterPage />
          </Suspense>
        ),
      },
    ],
  },
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: withProtectedSuspense(<CitizenDashboard />) },
      { path: 'voice', element: <Navigate to="/voice" replace /> },
      { path: 'complaint/new', element: <Navigate to="/report" replace /> },
      { path: 'profile', element: withProtectedSuspense(<ProfilePage />) },
    ],
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [{ index: true, element: withProtectedSuspense(<AdminDashboard />, ['admin']) }],
  },
  {
    path: '/official',
    element: (
      <ProtectedRoute allowedRoles={['official', 'admin']}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: withProtectedSuspense(<OfficialDepartmentPage />, ['official', 'admin']),
      },
    ],
  },
  {
    path: '*',
    element: <AdminPortalGateway />,
  },
]);
