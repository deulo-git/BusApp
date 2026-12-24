import { StyleSheet, View } from 'react-native';

import type { Language } from '@/i18n/strings';

const [WIDTH, HEIGHT] = [36, 24];
const bar = (backgroundColor: string, height: number, key?: number) => <View key={key} style={{ backgroundColor, height }} />;

function Britain() {
  const length = 50;
  const cross = (color: string, thick: number, angle: string) => (
    <View style={{ position: 'absolute', width: length, height: thick, left: (WIDTH - length) / 2, top: (HEIGHT - thick) / 2, backgroundColor: color, transform: [{ rotate: angle }] }} />
  );
  return (
    <>
      {cross('#FFFFFF', 5, '33.7deg')}
      {cross('#FFFFFF', 5, '-33.7deg')}
      {cross('#C8102E', 2, '33.7deg')}
      {cross('#C8102E', 2, '-33.7deg')}
      {cross('#FFFFFF', 8, '0deg')}
      {cross('#FFFFFF', 8, '90deg')}
      {cross('#C8102E', 5, '0deg')}
      {cross('#C8102E', 5, '90deg')}
    </>
  );
}

/** Drawn here: there is no Catalan flag among the emoji, and Windows shows none at all. */
export function Flag({ language }: { language: Language }) {
  const background = { ca: '#FCDD09', es: '#F1BF00', en: '#012169' }[language];
  return (
    <View style={[styles.flag, { backgroundColor: background }]} aria-hidden>
      {language === 'ca' ? <View style={styles.bars}>{[0, 1, 2, 3].map((i) => bar('#DA121A', HEIGHT / 9, i))}</View> : null}
      {language === 'es' ? (
        <View style={styles.spain}>
          {bar('#AA151B', HEIGHT / 4)}
          {bar('#AA151B', HEIGHT / 4)}
        </View>
      ) : null}
      {language === 'en' ? <Britain /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flag: { width: WIDTH, height: HEIGHT, borderRadius: 4, overflow: 'hidden' },
  bars: { flex: 1, justifyContent: 'space-evenly' },
  spain: { flex: 1, justifyContent: 'space-between' },
});
