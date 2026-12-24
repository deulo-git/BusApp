import { currentStopKey } from './headsigns';
import { normalize } from './search';
import { createStore } from './store';

/**
 * Names the user gives to stops, kept on the device. They go by official name, so both
 * sides of a street and the trips saved between them share one.
 */
const store = createStore<Record<string, string>>('stopNames:v1', {}, (saved) =>
  Object.fromEntries(Object.entries(saved).map(([key, name]) => [currentStopKey(key), name])),
);

export function useStopNames() {
  const nicknames = store.use();
  const nicknameOf = (name: string): string | undefined => nicknames[normalize(name)];
  return {
    nicknames,
    nicknameOf,
    /** What to show: the user's name for the stop or, without one, the official name. */
    nameOf: (name: string) => nicknameOf(name) ?? name,
    /** What to add under `nameOf`: the official name when a nickname took its place. */
    officialUnder: (name: string) => (nicknameOf(name) ? name : undefined),
    /** An empty nickname brings the official name back. */
    rename: (name: string, nickname: string) => {
      const { [normalize(name)]: _, ...rest } = store.get();
      const clean = nickname.trim();
      store.set(clean ? { ...rest, [normalize(name)]: clean } : rest);
    },
  };
}
