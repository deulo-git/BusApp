/** Something to get ready. `report` tells how much of it is done, from 0 to 1. */
export type Step<K extends string> = { key: K; run: (report: (part: number) => void) => Promise<unknown> };
/** `step` is the first one still to finish; null once there is none. */
export type Progress<K extends string> = { done: number; step: K | null };

/**
 * Runs all the steps at once and tells how much is really done. One that fails, or that
 * takes longer than `limitMs`, counts as finished: it can go on by itself, but nobody waits.
 */
export async function runSteps<K extends string>(steps: Step<K>[], limitMs: number, onChange: (progress: Progress<K>) => void): Promise<void> {
  const parts = steps.map(() => 0);
  const set = (index: number, part: number) => {
    // Never backwards.
    if (part <= parts[index]) return;
    parts[index] = Math.min(part, 1);
    onChange({ done: parts.reduce((sum, p) => sum + p, 0) / parts.length, step: steps.find((_, i) => parts[i] < 1)?.key ?? null });
  };
  await Promise.all(
    steps.map(async ({ run }, index) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const limit = new Promise<void>((resolve) => {
        timer = setTimeout(resolve, limitMs);
      });
      try {
        // Only the end of the step makes it whole.
        await Promise.race([run((part) => set(index, Math.min(part, 0.99))), limit]);
      } catch {
        // The app works without it.
      }
      clearTimeout(timer);
      set(index, 1);
    }),
  );
}
