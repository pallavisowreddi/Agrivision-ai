import { useCallback, useEffect, useRef, useState } from 'react';
import { getCurrentLocation, LocationErrorCode, LocationSnapshot, saveLocation, stopWatchingLocation, watchLocation } from '../services/locationService';
import { REAL_GPS_ENABLED } from '../services/api';

export function useGeolocation(track = false) {
  const [location, setLocation] = useState<LocationSnapshot | null>(null);
  const [error, setError] = useState<LocationErrorCode | null>(null);
  const [tracking, setTracking] = useState(false);
  const watchId = useRef(-1);

  const requestLocation = useCallback(async () => {
    if (!REAL_GPS_ENABLED) return null;
    try {
      const current = await getCurrentLocation();
      setLocation(current);
      void saveLocation(current).catch(() => undefined);
      setError(null);
      return current;
    } catch (reason) {
      setError((reason as { code?: LocationErrorCode }).code || 'POSITION_UNAVAILABLE');
      return null;
    }
  }, []);

  const startTracking = useCallback(() => {
    if (!REAL_GPS_ENABLED || tracking) return;
    watchId.current = watchLocation((nextLocation) => {
      setLocation(nextLocation);
      void saveLocation(nextLocation).catch(() => undefined);
    }, (reason) => setError(reason.code));
    setTracking(watchId.current >= 0);
  }, [tracking]);

  const stopTracking = useCallback(() => {
    stopWatchingLocation(watchId.current);
    watchId.current = -1;
    setTracking(false);
  }, []);

  useEffect(() => {
    if (track) startTracking();
    return stopTracking;
  }, [startTracking, stopTracking, track]);

  return { location, error, tracking, requestLocation, startTracking, stopTracking };
}