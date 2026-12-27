import { type Progress, runSteps } from '../progress';

const collect = () => {
  const seen: Progress<'a' | 'b'>[] = [];
  return { seen, onChange: (p: Progress<'a' | 'b'>) => void seen.push(p) };
};

describe('runSteps', () => {
  it('adds up what each step reports and names the first one pending', async () => {
    const { seen, onChange } = collect();
    let finish = () => {};
    const all = runSteps(
      [
        { key: 'a', run: async (report) => report(0.5) },
        { key: 'b', run: () => new Promise<void>((resolve) => (finish = resolve)) },
      ],
      1000,
      onChange,
    );
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(seen).toEqual([
      { done: 0.25, step: 'a' },
      { done: 0.5, step: 'b' },
    ]);
    finish();
    await all;
    expect(seen.at(-1)).toEqual({ done: 1, step: null });
  });

  it('does not stop at a step that fails', async () => {
    const { seen, onChange } = collect();
    await runSteps([{ key: 'a', run: () => Promise.reject(new Error('no')) }], 1000, onChange);
    expect(seen).toEqual([{ done: 1, step: null }]);
  });

  it('does not wait for a step longer than the limit, nor goes back when it ends', async () => {
    const { seen, onChange } = collect();
    let late = (_: number) => {};
    await runSteps([{ key: 'a', run: (report) => new Promise(() => (late = report)) }], 10, onChange);
    late(0.3);
    expect(seen).toEqual([{ done: 1, step: null }]);
  });
});
