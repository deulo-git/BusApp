import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Motion } from '@/constants/motion';
import { Spacing } from '@/constants/theme';
import { places } from '@/data';
import { useI18n } from '@/i18n';
import { useFavorites, useJourneys } from '@/lib/favorites';
import { useNow } from '@/lib/use-now';

import { Button } from './button';
import { HomeNotices } from './home-notices';
import { Page } from './screen';
import { TabSwipe } from './tab-swipe';
import { Txt } from './text';

/** Two layers of the same drawing, by scripts/bus-loop/scene.js. */
const STREET = require('../../assets/images/bus-street.webp');
const BUS = require('../../assets/images/bus-drive.webp');
const WIDTH = 420;

/** A bus drives in and then its street appears. */
function Scene() {
  const still = useReducedMotion();
  const width = Math.min(useWindowDimensions().width - Spacing.lg * 2, WIDTH);
  return (
    <View style={styles.scene} aria-hidden>
      <Animated.View entering={Motion.streetIn} style={StyleSheet.absoluteFill}>
        <Image source={STREET} autoplay={!still} contentFit="contain" style={styles.layer} accessible={false} />
      </Animated.View>
      <Animated.View entering={still ? undefined : Motion.driveIn(width)} style={StyleSheet.absoluteFill}>
        <Image source={BUS} autoplay={!still} contentFit="contain" style={styles.layer} accessible={false} />
      </Animated.View>
    </View>
  );
}

/**
 * Covers Favourites and Trips while they have nothing in them. It is one for both, over the
 * tabs: going from one to the other the bus stays, and only the words and the button change.
 */
export function EmptyTabs({ tab }: { tab: string }) {
  const { t } = useI18n();
  const now = useNow();
  const { buses, loaded: busesLoaded } = useFavorites();
  const { journeys, loaded: journeysLoaded } = useJourneys();
  const noBuses = busesLoaded && buses.length === 0;
  const noJourneys = journeysLoaded && !journeys.some((j) => places.has(j.from) && places.has(j.to));
  // Each time a list is left empty the bus drives in again.
  const [seen, setSeen] = useState({ noBuses, noJourneys, drives: 0 });
  if (seen.noBuses !== noBuses || seen.noJourneys !== noJourneys) {
    const emptied = (noBuses && !seen.noBuses) || (noJourneys && !seen.noJourneys);
    setSeen({ noBuses, noJourneys, drives: seen.drives + (emptied ? 1 : 0) });
  }
  const empty = {
    index: noBuses ? { title: t.favouritesEmpty, label: t.addStop, onPress: () => router.push({ pathname: '/cerca', params: { save: '1' } }) } : null,
    trajectes: noJourneys ? { title: t.journeysEmpty, label: t.newJourney, onPress: () => router.push('/trajecte/nou') } : null,
  };
  const shown = tab === 'index' || tab === 'trajectes' ? empty[tab] : null;
  // Out of sight in the other tabs, but there: coming back it does not start again.
  const [met, setMet] = useState(false);
  if (shown && !met) setMet(true);
  if (!noBuses && !noJourneys) return null;
  if (!met) return null;

  return (
    <View
      style={[StyleSheet.absoluteFill, shown ? null : styles.away]}
      aria-hidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}>
      <TabSwipe tab={tab === 'trajectes' ? '/trajectes' : '/'}>
        <Page>
          <HomeNotices now={now} />
          <Scene key={seen.drives} />
          {shown ? (
            <Animated.View key={tab} entering={Motion.captionIn} style={styles.caption}>
              <Txt size="title" weight="semibold" style={styles.title}>
                {shown.title}
              </Txt>
              <Button icon="add" label={shown.label} onPress={shown.onPress} />
            </Animated.View>
          ) : null}
          <Txt size="small" muted>
            {t.scheduled}
          </Txt>
        </Page>
      </TabSwipe>
    </View>
  );
}

const styles = StyleSheet.create({
  away: { opacity: 0, pointerEvents: 'none' },
  scene: { width: '100%', maxWidth: WIDTH, aspectRatio: 620 / 400, alignSelf: 'center' },
  layer: { width: '100%', height: '100%' },
  caption: { gap: Spacing.lg, marginTop: Spacing.sm },
  /** Tall enough for two lines, so what is under it does not move from one tab to the other. */
  title: { textAlign: 'center', minHeight: 62, verticalAlign: 'middle' },
});
