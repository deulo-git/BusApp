import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

export type LocationState =
  | { status: 'loading' }
  | { status: 'denied' }
  | { status: 'unavailable' }
  | { status: 'ready'; lat: number; lon: number };

/** Asks for foreground location once and returns an approximate position. */
export function useLocation(): LocationState {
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
        const last = await Location.getLastKnownPositionAsync();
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
  }, []);

  return state;
}
