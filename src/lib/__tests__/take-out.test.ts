import { takeOut } from '../take-out';

function box(list: string[]) {
  let value = list;
  return { get: () => value, set: (next: string[]) => void (value = next) };
}

describe('takeOut', () => {
  it('puts the item back where it was', () => {
    const store = box(['a', 'b', 'c']);
    const undo = takeOut(store, (x) => x === 'b');
    expect(store.get()).toEqual(['a', 'c']);
    undo();
    expect(store.get()).toEqual(['a', 'b', 'c']);
  });
  it('does not repeat an item added again in the meantime', () => {
    const store = box(['a', 'b']);
    const undo = takeOut(store, (x) => x === 'a');
    store.set([...store.get(), 'a']);
    undo();
    expect(store.get()).toEqual(['b', 'a']);
  });
  it('does nothing for an item that is not there', () => {
    const store = box(['a']);
    takeOut(store, (x) => x === 'z')();
    expect(store.get()).toEqual(['a']);
  });
});
