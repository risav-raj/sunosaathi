import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { PowerOff, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchAuthConfig } from '../../services/voiceApiService';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

/**
 * Enforces the Super Admin website availability switch (`site_enabled` in D1).
 * When taken down, public/citizen routes display an official maintenance notice,
 * while admin hosts, `/admin`, and `/official` remain accessible so the Super Admin can restart it.
 */
export function SiteStatusGate({ children }: { children: ReactNode }) {
  const { userProfile } = useAuth();
  const location = useLocation();
  const [siteEnabled, setSiteEnabled] = useState(true);
  const [offlineMessage, setOfflineMessage] = useState('');
  const [checking, setChecking] = useState(false);

  const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
  const isAdminHost = host.startsWith('admin.') || host.includes('-admin.');
  const isAdminRoute =
    location.pathname.startsWith('/admin') || location.pathname.startsWith('/official');
  const isAdminUser = userProfile?.role === 'admin';

  const checkStatus = useCallback(async () => {
    setChecking(true);
    try {
      const cfg = await fetchAuthConfig();
      setSiteEnabled(cfg.siteEnabled !== false);
      setOfflineMessage(cfg.siteOfflineMessage || '');
    } catch {
      // Fail open on transient network error
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus, location.pathname]);

  if (!siteEnabled && !isAdminHost && !isAdminRoute && !isAdminUser) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <Card padding="lg" className="max-w-lg w-full text-center rounded-3xl space-y-5 shadow-lg">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900">
            <PowerOff className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              <ShieldAlert className="h-3.5 w-3.5" />
              Portal Maintenance
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Website Temporarily Offline
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {offlineMessage ||
                'Suno Saathi is temporarily offline for scheduled maintenance by the Super Administrator. Please check back shortly.'}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            loading={checking}
            onClick={() => void checkStatus()}
            icon={<RefreshCw className="h-4 w-4" />}
          >
            Check Website Status
          </Button>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
