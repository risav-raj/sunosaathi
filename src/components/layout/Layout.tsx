import { Link, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Mic, FilePlus, Search, ShieldCheck, User, Building2 } from 'lucide-react';
import { clsx } from 'clsx';
import { Header } from './Header';
import { Footer } from './Footer';
import { ToastProvider } from '../ui/Toast';
import { SiteStatusGate } from '../auth/SiteStatusGate';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export function Layout() {
  const location = useLocation();
  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-slate-950 transition-colors">
        <Header />
        <main className="flex-1">
          <SiteStatusGate>
            <div key={location.pathname} className="animate-page-enter">
              <Outlet />
            </div>
          </SiteStatusGate>
        </main>
        <Footer />
      </div>
    </ToastProvider>
  );
}

export function AuthLayout() {
  const location = useLocation();
  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col bg-gradient-to-b from-primary-50/60 via-gray-50 to-white dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 transition-colors">
        <Header />
        <main className="flex-1 flex items-center justify-center py-8 sm:py-12 px-4">
          <SiteStatusGate>
            <div key={location.pathname} className="w-full max-w-5xl flex justify-center animate-page-enter">
              <Outlet />
            </div>
          </SiteStatusGate>
        </main>
        <Footer />
      </div>
    </ToastProvider>
  );
}

export function DashboardLayout() {
  const { userProfile } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const mobileNav = [
    { path: '/voice', label: 'Voice Home', icon: Mic, show: userProfile?.role === 'citizen' || userProfile?.role === 'admin' },
    { path: '/dashboard', label: t('dashboard'), icon: LayoutDashboard, show: userProfile?.role === 'citizen' || userProfile?.role === 'admin' },
    { path: '/report', label: 'Written Form', icon: FilePlus, show: userProfile?.role === 'citizen' || userProfile?.role === 'admin' },
    { path: '/official', label: 'Dept Desk', icon: Building2, show: userProfile?.role === 'official' || userProfile?.role === 'admin' },
    { path: '/admin', label: 'Admin', icon: ShieldCheck, show: userProfile?.role === 'admin' },
    { path: '/track', label: 'Track', icon: Search, show: true },
    { path: '/dashboard/profile', label: t('profile'), icon: User, show: true },
  ];

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-slate-950 transition-colors">
        <Header />
        <div className="lg:hidden bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
          {mobileNav
            .filter((item) => item.show)
            .map((item) => {
              const Icon = item.icon;
              const active =
                item.path === '/dashboard'
                  ? location.pathname === '/dashboard'
                  : location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={clsx(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors',
                    active
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
        </div>

        <div className="flex-1 flex">
          <aside className="hidden lg:block w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 shrink-0 transition-colors">
            <DashboardSidebar />
          </aside>
          <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
            <SiteStatusGate>
              <div key={location.pathname} className="animate-page-enter">
                <Outlet />
              </div>
            </SiteStatusGate>
          </main>
        </div>
        <Footer />
      </div>
    </ToastProvider>
  );
}

function DashboardSidebar() {
  const { userProfile } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const roleLabel = userProfile?.isSuperAdmin
    ? 'Super Administrator'
    : userProfile?.role === 'admin'
      ? 'Administrator'
      : userProfile?.role === 'official'
        ? `Official${userProfile.department ? ` • ${userProfile.department}` : ''}`
        : 'Citizen Account';

  const navItems = [
    { path: '/voice', label: 'Voice Home', icon: Mic, show: userProfile?.role === 'citizen' || userProfile?.role === 'admin' },
    { path: '/dashboard', label: t('dashboard'), icon: LayoutDashboard, show: userProfile?.role === 'citizen' || userProfile?.role === 'admin' },
    { path: '/report', label: 'Written Report', icon: FilePlus, show: userProfile?.role === 'citizen' || userProfile?.role === 'admin' },
    {
      path: '/official',
      label: 'Department Desk',
      icon: Building2,
      show: userProfile?.role === 'official' || userProfile?.role === 'admin',
    },
    {
      path: '/admin',
      label: t('adminDashboard'),
      icon: ShieldCheck,
      show: userProfile?.role === 'admin',
    },
    { path: '/track', label: t('trackComplaint'), icon: Search, show: true },
    { path: '/dashboard/profile', label: t('profile'), icon: User, show: true },
  ];

  return (
    <nav className="p-4 space-y-3 sticky top-20" aria-label="Dashboard navigation">
      {userProfile && (
        <div className="px-3.5 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
            {userProfile.name}
          </p>
          <p className="text-[11px] font-semibold text-primary-700 dark:text-primary-300 uppercase tracking-wider mt-0.5">
            {roleLabel}
          </p>
        </div>
      )}

      <div className="space-y-1">
        {navItems
          .filter((item) => item.show)
          .map((item) => {
            const Icon = item.icon;
            const active =
              item.path === '/dashboard'
                ? location.pathname === '/dashboard'
                : location.pathname.startsWith(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                className={clsx(
                  'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary-50 dark:bg-primary-950/70 text-primary-700 dark:text-primary-300 font-semibold'
                    : 'text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-white'
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
      </div>
    </nav>
  );
}
