import { useEffect, useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  Building2,
  UserPlus,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '../context/AuthContext';
import { resolveAdminEntry } from '../services/aiService';
import { fetchAuthConfig } from '../services/voiceApiService';
import { AdminDashboard } from './AdminDashboard';
import { OfficialDepartmentPage } from './OfficialDepartmentPage';
import { GoogleSignInButton } from '../components/ui/GoogleSignInButton';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { toast } from '../components/ui/Toast';
import type { DepartmentCode } from '../types';

const DEPARTMENTS: Array<{ code: Exclude<DepartmentCode, 'all'>; label: string }> = [
  { code: 'roads', label: 'Road Maintenance & Highways' },
  { code: 'electrical', label: 'Streetlight & Electrical Dept' },
  { code: 'water', label: 'Water Supply & Pipelines' },
  { code: 'sanitation', label: 'Sanitation & Solid Waste' },
];

/**
 * Isolated Government Official & Administrator Gateway.
 * Reachable ONLY via:
 * 1) Dedicated admin hostname in Cloudflare D1 (`portal_settings.admin_domain`), or
 * 2) Hidden login path in Cloudflare D1 (`portal_settings.admin_login_path`).
 * Public registration (`/register`) only creates Citizen accounts; Department Official registration
 * lives exclusively inside this separate portal.
 */
export function AdminPortalGateway({ forceAdminHostCheck = false }: { forceAdminHostCheck?: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, userProfile, login, loginAsDemo, registerOfficial, logout, loading: authLoading } = useAuth();

  const [checking, setChecking] = useState(true);
  const [allowedEntry, setAllowedEntry] = useState(false);
  const [demoAdminEnabled, setDemoAdminEnabled] = useState(false);
  const [mode, setMode] = useState<'signin' | 'register_official'>('signin');

  // Sign-In state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Official Department Registration state
  const [offName, setOffName] = useState('');
  const [offEmail, setOffEmail] = useState('');
  const [offPassword, setOffPassword] = useState('');
  const [offDepartment, setOffDepartment] = useState<Exclude<DepartmentCode, 'all'>>('roads');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const checkAccess = async () => {
      try {
        const [res, authCfg] = await Promise.all([
          resolveAdminEntry(location.pathname, window.location.hostname),
          fetchAuthConfig().catch(() => null),
        ]);
        if (!active) return;
        const canOpenPortal = forceAdminHostCheck
          ? res.isAdminDomain
          : res.isAdminDomain || res.isAdminLoginRoute;
        setAllowedEntry(canOpenPortal);
        setDemoAdminEnabled(Boolean(authCfg?.demoAdminEnabled));
      } catch {
        if (active) setAllowedEntry(false);
      } finally {
        if (active) setChecking(false);
      }
    };
    void checkAccess();
    return () => {
      active = false;
    };
  }, [location.pathname, forceAdminHostCheck]);

  if (checking || authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-8">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-700" />
      </div>
    );
  }

  if (!allowedEntry) {
    return <Navigate to="/" replace />;
  }

  if (user && userProfile?.role === 'admin') {
    return <AdminDashboard />;
  }

  if (user && userProfile?.role === 'official') {
    return <OfficialDepartmentPage />;
  }

  const handlePortalSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const profile = await login(email, password);
      if (profile.role === 'admin') {
        toast('Administrator session verified.', { variant: 'success' });
        navigate('/admin');
        return;
      }
      if (profile.role === 'official') {
        toast('Department Official workspace ready.', { variant: 'success' });
        navigate('/official');
        return;
      }
      await logout();
      setError(
        'Access denied. Only designated Department Officials and Portal Administrators may enter here.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid official credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOfficialRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (offName.trim().length < 2) {
      setError('Official full name must be at least 2 characters.');
      return;
    }
    if (offPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await registerOfficial({
        name: offName.trim(),
        email: offEmail.trim().toLowerCase(),
        password: offPassword,
        department: offDepartment,
        portalPath: location.pathname,
        hostname: window.location.hostname,
      });
      toast('Department Official account registered.', { variant: 'success' });
      navigate('/official');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not register department official account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <Card padding="lg" className="w-full max-w-md border-slate-200 dark:border-slate-800 shadow-lg">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-700 text-white shadow-sm">
            {mode === 'signin' ? (
              <ShieldCheck className="h-6 w-6" />
            ) : (
              <Building2 className="h-6 w-6" />
            )}
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {mode === 'signin'
              ? 'Government & Admin Portal'
              : 'Register Department Official'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {mode === 'signin'
              ? 'Sign in with your Department Official or Portal Administrator credentials.'
              : 'Separated official onboarding by municipal department (unavailable on public signup).'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={clsx(
              'py-2 px-3 rounded-lg text-xs font-semibold transition-colors',
              mode === 'signin'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            )}
          >
            Official / Admin Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register_official');
              setError('');
            }}
            className={clsx(
              'py-2 px-3 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5',
              mode === 'register_official'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            )}
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Register Official</span>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'signin' ? (
          <>
            <form onSubmit={handlePortalSignIn} className="space-y-4">
              <Input
                label="Official Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer@department.gov.in"
                autoComplete="email"
              />

              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-[38px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={submitting}
                icon={<ArrowRight className="h-4 w-4" />}
                iconPosition="right"
              >
                Enter Official Workspace
              </Button>
            </form>

            <div className="mt-4 space-y-3">
              <GoogleSignInButton onSuccess={() => navigate('/official')} text="signin_with" />
              {demoAdminEnabled && (
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  onClick={() => {
                    void loginAsDemo('admin')
                      .then(() => {
                        toast('Demo Admin session active.', { variant: 'success' });
                        navigate('/admin');
                      })
                      .catch((err) =>
                        toast(err instanceof Error ? err.message : 'Demo admin disabled', {
                          variant: 'error',
                        })
                      );
                  }}
                >
                  Demo Admin Quick Sign-In
                </Button>
              )}
            </div>
          </>
        ) : (
          <form onSubmit={handleOfficialRegister} className="space-y-4">
            <Input
              label="Officer Full Name"
              type="text"
              required
              value={offName}
              onChange={(e) => setOffName(e.target.value)}
              placeholder="e.g. Rajesh Verma (Junior Engineer)"
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
                Assigned Department
              </label>
              <select
                value={offDepartment}
                onChange={(e) =>
                  setOffDepartment(e.target.value as Exclude<DepartmentCode, 'all'>)
                }
                className="w-full px-4 py-3 text-sm bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 border border-gray-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept.code} value={dept.code}>
                    {dept.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Official Department Email"
              type="email"
              required
              value={offEmail}
              onChange={(e) => setOffEmail(e.target.value)}
              placeholder="engineer@municipality.gov.in"
            />

            <Input
              label="Create Password"
              type="password"
              required
              value={offPassword}
              onChange={(e) => setOffPassword(e.target.value)}
              placeholder="Minimum 6 characters"
            />

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={submitting}
              icon={<UserPlus className="h-4 w-4" />}
            >
              Create Department Account
            </Button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <Lock className="h-3.5 w-3.5" />
          <span>Separated portal protected by Cloudflare D1 role isolation.</span>
        </div>
      </Card>
    </div>
  );
}
