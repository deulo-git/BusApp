import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';

import { network } from '@/data';

import { guessRide, type Fix, type RideGuess } from './ride';

const KEEP_MS = 60 * 60 * 1000;
const CHECK_MS = 30 * 1000;
const PAUSE_MS = 10 * 60 * 1000;

/**
 * With the app open, follows the position and guesses the bus the phone is on.
 * Positions stay in memory and are thrown away; only a confirmed delay is saved.
 */
export function useRideDetection(enabled: boolean) {
  const [guess, setGuess] = useState<RideGuess | null>(null);
  const fixes = useRef<Fix[]>([]);
  const pausedUntil = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    let subscription: Location.LocationSubscription | undefined;
    let stopped = false;
    (async () => {
      try {
        const { granted } = await Location.requestForegroundPermissionsAsync();
        if (!granted || stopped) return;
        const watching = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 15 },
          ({ coords, timestamp }) => {
            if ((coords.accuracy ?? 0) > 50) return;
            fixes.current = [
              ...fixes.current.filter((f) => timestamp - f.at < KEEP_MS),
              { lat: coords.latitude, lon: coords.longitude, at: timestamp },
            ];
          },
        );
        if (stopped) watching.remove();
        else subscription = watching;
      } catch {
        // Location switched off: nothing to detect.
      }
    })();
    const timer = setInterval(() => {
      if (Date.now() < pausedUntil.current) return;
      setGuess(guessRide(network, fixes.current));
    }, CHECK_MS);
    return () => {
      stopped = true;
      subscription?.remove();
      clearInterval(timer);
      fixes.current = [];
      setGuess(null);
    };
  }, [enabled]);

  const done = () => {
    fixes.current = [];
    pausedUntil.current = Date.now() + PAUSE_MS;
    setGuess(null);
  };

  return { guess, done };
}
