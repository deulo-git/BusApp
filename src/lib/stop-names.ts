import { normalize } from './search';
import { createStore } from './store';

/**
 * Names the user gives to stops, kept on the device. They go by official name, so both
 * sides of a street and the trips saved between them share one.
 */
const store = createStore<Record<string, string>>('stopNames:v1', {});

export function useStopNames() {
  const nicknames = store.use();
  const nicknameOf = (name: string): string | undefined => nicknames[normalize(name)];
  return {
    nicknames,
    nicknameOf,
    /** What to show: the user's name for the stop or, without one, the official name. */
    nameOf: (name: string) => nicknameOf(name) ?? name,
    /** An empty nickname brings the official name back. */
    rename: (name: string, nickname: string) => {
      const { [normalize(name)]: _, ...rest } = store.get();
      const clean = nickname.trim();
      store.set(clean ? { ...rest, [normalize(name)]: clean } : rest);
    },
  };
}
