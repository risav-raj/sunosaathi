import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Mic,
  User,
  LogOut,
  LayoutDashboard,
  Home,
  Search,
  FilePlus2,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { clsx } from 'clsx';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../ui/Button';
import { ThemeToggleSwitch } from '../ui/ThemeToggleSwitch';

export function Header() {
  const { user, userProfile, logout } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  // Strictly public citizen navigation; Administration Console appears ONLY after an Admin signs in
  const navLinks = [
    { path: '/', label: t('home'), icon: Home, show: true },
    { path: '/voice', label: 'Voice Grievance', icon: Mic, show: true },
    { path: '/report', label: 'File Written Report', icon: FilePlus2, show: true },
    { path: '/track', label: 'Track Status', icon: Search, show: true },
    { path: '/dashboard', label: t('dashboard'), icon: LayoutDashboard, show: !!user && userProfile?.role !== 'admin' },
    {
      path: '/admin',
      label: 'Admin Console',
      icon: ShieldCheck,
      show: userProfile?.role === 'admin',
    },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white dark:bg-[#0b1526] border-b border-slate-200 dark:border-slate-800 shadow-xs transition-colors">
      {/* Authoritative Tricolor Civic Top Accent Line */}
      <div className="h-1 w-full bg-gradient-to-r from-[#ea580c] via-slate-100 to-[#047857]" />

      {/* Official Civic Masthead Utility Bar */}
      <div className="bg-primary-800 text-white text-[11px] py-1 px-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <span className="font-medium tracking-wide">
            Public Civic Grievance Redressal &amp; Citizen Tracking Portal
          </span>
          <span className="hidden sm:inline text-primary-100">
            Voice-First Accessibility • Multilingual Public Service
          </span>
        </div>
      </div>

      {!isOnline && (
        <div className="bg-red-700 text-white px-4 py-1.5 text-center text-xs font-medium flex items-center justify-center gap-2">
          <WifiOff className="h-3.5 w-3.5" />
          <span>{t('noInternet')}</span>
        </div>
      )}

      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-3 shrink-0 group" aria-label="Suno Saathi Home">
              <img
                src="/icons/app-emblem.jpg"
                alt="Suno Saathi Logo"
                className="h-10 w-10 rounded-xl object-cover shadow-sm ring-1 ring-slate-200 dark:ring-slate-700 transition-transform duration-200 group-hover:scale-105"
              />
              <div className="hidden sm:block">
                <span className="font-bold text-lg text-slate-900 dark:text-slate-100 block leading-tight tracking-tight">
                  Suno Saathi
                </span>
                <span className="text-[11px] text-primary-700 dark:text-primary-300 font-semibold block leading-none uppercase tracking-wider">
                  Awaaz Se Sarkari Seva
                </span>
              </div>
            </Link>

            <div className="hidden md:flex md:items-center md:gap-1">
              {navLinks
                .filter((l) => l.show)
                .map((link) => {
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      className={clsx(
                        'inline-flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                        isActive(link.path)
                          ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200 font-semibold'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                      )}
                      aria-current={isActive(link.path) ? 'page' : undefined}
                    >
                      <Icon className="h-4 w-4 mr-1.5" aria-hidden="true" />
                      {link.label}
                    </Link>
                  );
                })}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <ThemeToggleSwitch />

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to={userProfile?.role === 'admin' ? '/admin' : '/dashboard'}
                  className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span className="max-w-[140px] truncate">{userProfile?.name || user.email}</span>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4 mr-1" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('logout')}</span>
                </Button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-sm font-semibold text-primary-700 dark:text-primary-200 bg-primary-50 dark:bg-slate-800 rounded-lg hover:bg-primary-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Citizen Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-2 text-sm font-semibold text-white bg-primary-700 rounded-lg hover:bg-primary-800 transition-colors"
                >
                  {t('register')}
                </Link>
              </div>
            )}

            <button
              type="button"
              className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div
            id="mobile-menu"
            className="md:hidden py-4 border-t border-slate-100 dark:border-slate-800 space-y-2"
          >
            {navLinks
              .filter((l) => l.show)
              .map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={clsx(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium transition-colors',
                      isActive(link.path)
                        ? 'bg-primary-50 dark:bg-primary-900/50 text-primary-700 dark:text-primary-200'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {link.label}
                  </Link>
                );
              })}

            {user ? (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                <span className="px-3 py-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                  {userProfile?.name || user.email}
                </span>
                <Button variant="secondary" className="w-full" onClick={handleLogout}>
                  <LogOut className="h-4 w-4 mr-2" aria-hidden="true" />
                  {t('logout')}
                </Button>
              </div>
            ) : (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 text-center text-sm font-medium text-primary-700 dark:text-primary-200 bg-primary-50 dark:bg-slate-800 rounded-lg"
                >
                  Citizen Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 text-center text-sm font-medium text-white bg-primary-700 rounded-lg"
                >
                  {t('register')}
                </Link>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
