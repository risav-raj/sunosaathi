export interface DeviceGpsResult {
  latitude: number;
  longitude: number;
  accuracy: number;
  locationText: string;
}

/**
 * Captures a fresh, high-accuracy device GPS fix (`maximumAge: 0`) using `watchPosition`
 * to wait briefly for a tight satellite/Wi-Fi lock instead of accepting a stale coarse IP fix.
 * Always embeds exact coordinates into `locationText` for auditability.
 */
export async function getAccurateDeviceLocation(
  lang: string = 'en',
  maxWaitMs = 4500
): Promise<DeviceGpsResult | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return null;
  }

  const bestCoords = await new Promise<GeolocationCoordinates | null>((resolve) => {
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
          if (best) {
            finish(best);
          } else {
            navigator.geolocation.getCurrentPosition(
              (pos) => finish(pos.coords),
              () => finish(null),
              { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
            );
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 10000,
        }
      );
    } catch {
      finish(null);
    }
  });

  if (!bestCoords) return null;

  const lat = bestCoords.latitude;
  const lng = bestCoords.longitude;
  const coordStr = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  let locationText = `GPS: ${coordStr}`;

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=${lang === 'hi' ? 'hi' : 'en'}`
    );
    if (res.ok) {
      const json = (await res.json()) as { display_name?: string };
      if (json.display_name) {
        locationText = `${json.display_name} (${coordStr})`;
      }
    }
  } catch {
    // Keep coordinate string if offline
  }

  return {
    latitude: lat,
    longitude: lng,
    accuracy: bestCoords.accuracy,
    locationText,
  };
}
