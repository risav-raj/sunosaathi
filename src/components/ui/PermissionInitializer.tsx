import { useEffect, useState, useCallback } from 'react';
import { Mic, MapPin, Bell, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import { clsx } from 'clsx';
import {
  hasAutoRequestedThisSession,
  inspectAppPermissions,
  requestAllNecessaryPermissions,
  type AppPermissionsSnapshot,
  type BrowserPermissionState,
} from '../../services/permissionsService';
import { Button } from './Button';

function StatusChip({
  label,
  state,
  icon: Icon,
}: {
  label: string;
  state: BrowserPermissionState;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const styles =
    state === 'granted'
      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
      : state === 'denied'
        ? 'bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
        : 'bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-300';

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium',
        styles
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}:</span>
      <span className="font-semibold capitalize">
        {state === 'granted' ? 'Ready' : state === 'prompt' ? 'Pending' : state}
      </span>
    </span>
  );
}

/**
 * Mounted on the Landing Page so Suno Saathi automatically requests
 * Microphone, Geolocation, and Notification permissions upfront when the website opens.
 */
export function PermissionInitializer() {
  const [snapshot, setSnapshot] = useState<AppPermissionsSnapshot>({
    microphone: 'prompt',
    geolocation: 'prompt',
    notifications: 'prompt',
  });
  const [requesting, setRequesting] = useState(false);

  const runPermissionSync = useCallback(async (forcePrompt: boolean) => {
    setRequesting(true);
    try {
      const current = await inspectAppPermissions();
      const needsAnyPrompt =
        current.microphone === 'prompt' ||
        current.geolocation === 'prompt' ||
        current.notifications === 'prompt';

      if ((forcePrompt || !hasAutoRequestedThisSession()) && needsAnyPrompt) {
        const updated = await requestAllNecessaryPermissions();
        setSnapshot(updated);
      } else {
        setSnapshot(current);
      }
    } finally {
      setRequesting(false);
    }
  }, []);

  useEffect(() => {
    void runPermissionSync(false);
  }, [runPermissionSync]);

  const allGranted =
    snapshot.microphone === 'granted' &&
    snapshot.geolocation === 'granted' &&
    (snapshot.notifications === 'granted' || snapshot.notifications === 'unsupported');

  const hasPromptPending =
    snapshot.microphone === 'prompt' ||
    snapshot.geolocation === 'prompt' ||
    snapshot.notifications === 'prompt';

  return (
    <div className="bg-white/90 dark:bg-slate-900/90 border-b border-gray-200 dark:border-slate-800">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-800 dark:text-slate-200 mr-1">
            {allGranted ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : snapshot.microphone === 'denied' || snapshot.geolocation === 'denied' ? (
              <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            ) : (
              <Sparkles className="h-4 w-4 text-primary-600 dark:text-primary-400" />
            )}
            <span>{requesting ? 'Verifying Access...' : 'Device Access'}</span>
          </span>

          <StatusChip label="Mic" state={snapshot.microphone} icon={Mic} />
          <StatusChip label="Location" state={snapshot.geolocation} icon={MapPin} />
          <StatusChip label="Alerts" state={snapshot.notifications} icon={Bell} />
        </div>

        {hasPromptPending && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            loading={requesting}
            onClick={() => void runPermissionSync(true)}
            className="shrink-0 self-start sm:self-auto text-xs py-1 px-3"
          >
            Allow All Permissions
          </Button>
        )}
      </div>
    </div>
  );
}
