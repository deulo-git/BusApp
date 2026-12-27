import * as Network from 'expo-network';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

/** Until the phone says otherwise, there is a connection. */
let offline = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
/** A wifi without internet behind it counts as none. */
const read = ({ isConnected, isInternetReachable }: Network.NetworkState) => {
  const next = isConnected === false || isInternetReachable === false;
  if (next === offline) return;
  offline = next;
  listeners.forEach((listener) => listener());
};

export const isOffline = () => offline;

/** Asks the phone now. */
export async function checkConnection(): Promise<void> {
  try {
    read(await Network.getNetworkStateAsync());
  } catch {
    // Not known: what needs the connection will find out.
  }
}

/** Follows the connection while the app is open. Once, in the root layout. */
export function useConnectionWatch() {
  useEffect(() => {
    checkConnection();
    const changes = Network.addNetworkStateListener(read);
    const back = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkConnection();
    });
    return () => {
      changes.remove();
      back.remove();
    };
  }, []);
}

export const useOffline = () => useSyncExternalStore(subscribe, isOffline, () => false);
