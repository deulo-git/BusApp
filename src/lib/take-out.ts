/** Takes one out and returns how to put it back where it was. */
export function takeOut<T>(store: { get: () => T[]; set: (next: T[]) => void }, matches: (item: T) => boolean): () => void {
  const index = store.get().findIndex(matches);
  if (index < 0) return () => {};
  const item = store.get()[index];
  store.set(store.get().filter((_, i) => i !== index));
  return () => {
    const now = store.get();
    if (!now.some(matches)) store.set([...now.slice(0, index), item, ...now.slice(index)]);
  };
}
