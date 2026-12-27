import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Txt } from './text';

/** By then the bus is almost in its place. */
const WAIT = 700;
const PER_LETTER = 48;

/** A title written letter by letter. The rest is already there, unseen, so that nothing moves meanwhile. */
export function Typed({ children }: { children: string }) {
  const still = useReducedMotion();
  const [count, setCount] = useState(0);
  const letters = [...children];
  const total = letters.length;
  useEffect(() => {
    if (still) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let written = 0;
    const start = setTimeout(() => {
      timer = setInterval(() => {
        written += 1;
        setCount(written);
        if (written >= total) clearInterval(timer);
      }, PER_LETTER);
    }, WAIT);
    return () => {
      clearTimeout(start);
      clearInterval(timer);
    };
  }, [still, total]);
  const shown = still ? total : count;
  return (
    <Txt size="title" weight="semibold" style={styles.title} accessibilityRole="header" accessibilityLabel={children}>
      {letters.slice(0, shown).join('')}
      <Txt size="title" weight="semibold" color="transparent">
        {letters.slice(shown).join('')}
      </Txt>
    </Txt>
  );
}

const styles = StyleSheet.create({ title: { textAlign: 'center' } });
