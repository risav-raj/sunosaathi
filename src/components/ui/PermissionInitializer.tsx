import { useEffect, useState } from 'react';
import {
  hasAutoRequestedThisSession,
  inspectAppPermissions,
  requestAllNecessaryPermissions,
} from '../../services/permissionsService';

/**
 * Automatically requests necessary browser permissions upfront when the website opens
 * without rendering distracting status chips or red/green warning icons on the Landing Page.
 */
export function PermissionInitializer() {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (initialized) return;
    setInitialized(true);

    const run = async () => {
      try {
        if (hasAutoRequestedThisSession()) return;
        const current = await inspectAppPermissions();
        if (
          current.microphone === 'prompt' ||
          current.geolocation === 'prompt' ||
          current.notifications === 'prompt'
        ) {
          await requestAllNecessaryPermissions();
        }
      } catch {
        // Silent background permission priming
      }
    };
    void run();
  }, [initialized]);

  return null;
}
