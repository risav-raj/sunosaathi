import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Layout, AuthLayout, DashboardLayout } from '../components/layout/Layout';
import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../pages/LoginPage';
import { AdminPortalGateway } from '../pages/AdminPortalGateway';
import { LoadingSplash } from '../components/ui/LoadingSplash';
import { resolveAdminEntry } from '../services/aiService';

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

function withSuspense(element: ReactNode) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>;
}

/**
 * Renders the dedicated Admin Portal immediately when visited on an admin host
 * (`admin.*`, `*-admin.*`, or any custom domain set in Cloudflare D1 `portal_settings.admin_domain`),
 * otherwise serves the public citizen LandingPage.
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
      { path: 'voice', element: withSuspense(<VoiceAssistantPage />) },
      { path: 'track', element: withSuspense(<ComplaintTrackingPage />) },
      { path: 'track/:complaintId', element: withSuspense(<ComplaintTrackingPage />) },
      { path: 'report', element: withSuspense(<ComplaintFormPage />) },
      { path: 'complaint/track', element: withSuspense(<ComplaintTrackingPage />) },
      { path: 'complaint/track/:complaintId', element: withSuspense(<ComplaintTrackingPage />) },
      { path: 'complaint/new', element: <Navigate to="/voice" replace /> },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: withSuspense(<RegisterPage />) },
    ],
  },
  {
    path: '/dashboard',
    element: <DashboardLayout />,
    children: [
      { index: true, element: withSuspense(<CitizenDashboard />) },
      { path: 'complaint/new', element: withSuspense(<ComplaintFormPage />) },
      { path: 'voice', element: withSuspense(<VoiceAssistantPage />) },
      { path: 'profile', element: withSuspense(<ProfilePage />) },
    ],
  },
  {
    path: '/admin',
    element: <DashboardLayout />,
    children: [{ index: true, element: withSuspense(<AdminDashboard />) }],
  },
  {
    path: '/official',
    element: <DashboardLayout />,
    children: [{ index: true, element: withSuspense(<OfficialDepartmentPage />) }],
  },
  {
    path: '*',
    element: <AdminPortalGateway />,
  },
]);
