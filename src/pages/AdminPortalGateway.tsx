import { useEffect, useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { ShieldCheck, Lock, AlertCircle, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { resolveAdminEntry } from '../services/aiService';
import { AdminDashboard } from './AdminDashboard';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { toast } from '../components/ui/Toast';

/**
 * Resolves access to the isolated Admin Portal either via:
 * 1) Dedicated admin hostname stored in Cloudflare D1 (`portal_settings.admin_domain`), or
 * 2) Manually configured login URL path stored in Cloudflare D1 (`portal_settings.admin_login_path`).
 * Unmatched public routes redirect cleanly back to `/` so the admin URL stays hidden.
 */
export function AdminPortalGateway({ forceAdminHostCheck = false }: { forceAdminHostCheck?: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, userProfile, login, logout, loading: authLoading } = useAuth();

  const [checking, setChecking] = useState(true);
  const [allowedEntry, setAllowedEntry] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const checkAccess = async () => {
      try {
        const res = await resolveAdminEntry(location.pathname, window.location.hostname);
        if (!active) return;
        const canOpenPortal = forceAdminHostCheck
          ? res.isAdminDomain
          : res.isAdminDomain || res.isAdminLoginRoute;
        setAllowedEntry(canOpenPortal);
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

  // Already authenticated as Administrator -> render Admin Portal directly
  if (user && userProfile?.role === 'admin') {
    return <AdminDashboard />;
  }

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const profile = await login(email, password);
      if (profile?.role !== 'admin') {
        await logout();
        setError('Access denied. Administrator credentials are required.');
        return;
      }
      toast('Administrator session verified.', { variant: 'success' });
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid administrator credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <Card padding="lg" className="w-full max-w-md border-slate-200 dark:border-slate-800 shadow-lg">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-700 text-white shadow-sm">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Authorized Administration Portal
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Restricted access for designated municipal &amp; grievance officers only.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAdminSubmit} className="space-y-4">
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
              placeholder="Enter administrator password"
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
            Sign In to Administration Console
          </Button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <Lock className="h-3.5 w-3.5" />
          <span>All administrative actions are logged for audit compliance.</span>
        </div>
      </Card>
    </div>
  );
}
