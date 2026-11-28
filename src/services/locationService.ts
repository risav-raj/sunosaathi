export interface DeviceGpsResult {
  latitude: number;
  longitude: number;
  accuracy: number;
  locationText: string;
}

function getCoarseFallbackCoords(): Promise<GeolocationCoordinates | null> {
  return new Promise((resolve) => {
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(pos.coords),
        () => resolve(null),
        { enableHighAccuracy: false, maximumAge: 60000, timeout: 5000 }
      );
    } catch {
      resolve(null);
    }
  });
}

/**
 * Captures a fresh, high-accuracy device GPS fix (`maximumAge: 0`) using `watchPosition`,
 * automatically falling back to network/Wi-Fi geolocation if high-accuracy hardware times out.
 * Reverse-geocodes with a 3s timeout and always embeds exact coordinates into `locationText`.
 */
export async function getAccurateDeviceLocation(
  lang: string = 'en',
  maxWaitMs = 4500
): Promise<DeviceGpsResult | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return null;
  }

  let bestCoords = await new Promise<GeolocationCoordinates | null>((resolve) => {
    let settled = false;
    let best: GeolocationCoordinates | null = null;
    let watchId: number | null = null;
    let timerId: number | null = null;

    const finish = (coords: GeolocationCoordinates | null) => {
      if (settled) return;
      settled = true;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      if (timerId !== null) window.clearTimeout(timerId);
      resolve(coords);
    };

    timerId = window.setTimeout(() => {
      finish(best);
    }, maxWaitMs);

    try {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          if (!best || pos.coords.accuracy < best.accuracy) {
            best = pos.coords;
          }
          if (pos.coords.accuracy <= 35) {
            finish(pos.coords);
          }
        },
        () => {
          finish(best);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 8000,
        }
      );
    } catch {
      finish(null);
    }
  });

  if (!bestCoords) {
    bestCoords = await getCoarseFallbackCoords();
  }

  if (!bestCoords) return null;

  const lat = bestCoords.latitude;
  const lng = bestCoords.longitude;
  const coordStr = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  let locationText = `GPS: ${coordStr}`;

  try {
    const controller = new AbortController();
    const abortTimer = window.setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=${lang === 'hi' ? 'hi' : 'en'}`,
        { signal: controller.signal }
      );
      if (res.ok) {
        const json = (await res.json()) as { display_name?: string };
        if (json.display_name) {
          locationText = `${json.display_name} (${coordStr})`;
        }
      }
    } finally {
      window.clearTimeout(abortTimer);
    }
  } catch {
    // Keep coordinate string if offline or timed out
  }

  return {
    latitude: lat,
    longitude: lng,
    accuracy: bestCoords.accuracy,
    locationText,
  };
}
