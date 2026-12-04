import { api } from './api';

export interface LocationSnapshot {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number | null;
  heading: number | null;
  speed: number | null;
  timestamp: number;
}

export type LocationErrorCode = 'UNSUPPORTED' | 'PERMISSION_DENIED' | 'POSITION_UNAVAILABLE' | 'TIMEOUT';

export function getCurrentLocation(options?: PositionOptions): Promise<LocationSnapshot> {
  if (!('geolocation' in navigator)) {
    return Promise.reject({ code: 'UNSUPPORTED' as LocationErrorCode });
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(toSnapshot(position)),
      (error) => reject({ code: mapErrorCode(error.code), message: error.message }),
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000, ...options },
    );
  });
}

export function watchLocation(
  onChange: (location: LocationSnapshot) => void,
  onError: (error: { code: LocationErrorCode; message?: string }) => void,
  options?: PositionOptions,
): number {
  if (!('geolocation' in navigator)) {
    onError({ code: 'UNSUPPORTED' });
    return -1;
  }

  return navigator.geolocation.watchPosition(
    (position) => onChange(toSnapshot(position)),
    (error) => onError({ code: mapErrorCode(error.code), message: error.message }),
    { enableHighAccuracy: true, maximumAge: 30000, timeout: 15000, ...options },
  );
}

export function stopWatchingLocation(watchId: number): void {
  if (watchId >= 0 && 'geolocation' in navigator) navigator.geolocation.clearWatch(watchId);
}

function toSnapshot(position: GeolocationPosition): LocationSnapshot {
  const { coords, timestamp } = position;
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy,
    altitude: coords.altitude,
    heading: coords.heading,
    speed: coords.speed,
    timestamp,
  };
}

function mapErrorCode(code: number): LocationErrorCode {
  if (code === 1) return 'PERMISSION_DENIED';
  if (code === 2) return 'POSITION_UNAVAILABLE';
  return 'TIMEOUT';
}

export async function saveLocation(location: LocationSnapshot): Promise<void> {
  await api.post('/location', location);
}