export type BrowserPermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';

export interface AppPermissionsSnapshot {
  microphone: BrowserPermissionState;
  geolocation: BrowserPermissionState;
  notifications: BrowserPermissionState;
}

const SESSION_REQUESTED_KEY = 'sunosaathi-permissions-auto-requested';

async function queryPermissionApi(
  name: 'microphone' | 'geolocation' | 'notifications'
): Promise<BrowserPermissionState> {
  if (typeof navigator === 'undefined') return 'unsupported';

  if (name === 'notifications') {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    const perm = window.Notification.permission;
    if (perm === 'granted') return 'granted';
    if (perm === 'denied') return 'denied';
    return 'prompt';
  }

  if (name === 'microphone' && !navigator.mediaDevices?.getUserMedia) {
    return 'unsupported';
  }
  if (name === 'geolocation' && !navigator.geolocation) {
    return 'unsupported';
  }

  if (navigator.permissions?.query) {
    try {
      const status = await navigator.permissions.query({
        name: name as PermissionName,
      });
      if (status.state === 'granted' || status.state === 'denied' || status.state === 'prompt') {
        return status.state;
      }
    } catch {
      // Fall back to 'prompt' when browser doesn't expose Permissions API for a specific descriptor
    }
  }
  return 'prompt';
}

export async function inspectAppPermissions(): Promise<AppPermissionsSnapshot> {
  const [microphone, geolocation, notifications] = await Promise.all([
    queryPermissionApi('microphone'),
    queryPermissionApi('geolocation'),
    queryPermissionApi('notifications'),
  ]);
  return { microphone, geolocation, notifications };
}

export function hasAutoRequestedThisSession(): boolean {
  try {
    return sessionStorage.getItem(SESSION_REQUESTED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markAutoRequestedThisSession(): void {
  try {
    sessionStorage.setItem(SESSION_REQUESTED_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

/**
 * Requests all necessary browser permissions upfront (Microphone, Geolocation, Notifications)
 * and stops temporary audio streams immediately after verification.
 */
export async function requestAllNecessaryPermissions(): Promise<AppPermissionsSnapshot> {
  markAutoRequestedThisSession();

  // 1. Microphone permission
  if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      // Handled gracefully; status is checked below
    }
  }

  // 2. Geolocation permission (cached position allowed so response is instant)
  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    await new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => resolve(),
        () => resolve(),
        { enableHighAccuracy: false, timeout: 4500, maximumAge: 120000 }
      );
    });
  }

  // 3. Notifications permission (for status updates)
  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    window.Notification.permission === 'default'
  ) {
    try {
      await window.Notification.requestPermission();
    } catch {
      // Some browsers require a user gesture for Notification.requestPermission
    }
  }

  return inspectAppPermissions();
}
