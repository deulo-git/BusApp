import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

export type LocationState =
  | { status: 'loading' }
  | { status: 'denied' }
  | { status: 'unavailable' }
  | { status: 'ready'; lat: number; lon: number };

/** An older position could be from another part of the town, and distances would be wrong. */
const MAX_AGE_MS = 2 * 60000;

/** Asks for foreground location and returns an approximate position. Looks again when `visit` changes. */
export function useLocation(visit = 0): LocationState {
  const [state, setState] = useState<LocationState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          if (!cancelled) setState({ status: 'denied' });
          return;
        }
        const last = await Location.getLastKnownPositionAsync({ maxAge: MAX_AGE_MS });
        const position =
          last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
        if (!cancelled) {
          setState({ status: 'ready', lat: position.coords.latitude, lon: position.coords.longitude });
        }
      } catch {
        if (!cancelled) setState({ status: 'unavailable' });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visit]);

  return state;
}
