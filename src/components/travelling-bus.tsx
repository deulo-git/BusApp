import { Image } from 'expo-image';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolate, makeMutable, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ROAD_SLOPE } from '@/constants/motion';
import { BUS, BUS_TURN } from '@/constants/pictures';
import { MAX_WIDTH, Spacing, useTheme } from '@/constants/theme';
import { useFavorites, useJourneys } from '@/lib/favorites';
import { endOpening, useOpened } from '@/lib/opening';
import { startUp, useStartup } from '@/lib/startup';

import { FILL_MS, LoadingCover } from './loading-cover';
import { TOP_HEIGHT, useTab } from './top-bar';

/** The drawing has the bus where the street expects it. */
const PICTURE = { width: 620, height: 400 };
/** Turning, a drawing after another in rows, each cut to this part of the picture. */
const CUT = { left: 132, top: 100, width: 312, height: 200 };
const DRAWINGS = 16;
const ROW = 4;
/** What the front takes of the last one, without the roof: it is as white as the circle behind. */
const FACE = { left: 233, top: 140, right: 327, bottom: 266 };
const FACE_HEIGHT = 32;
const CIRCLE = 46;
/** While the app opens, it drives in from the left to the middle of the screen, and from there goes to its place. */
const arrival = { duration: 1000, easing: Easing.out(Easing.cubic) };
/** Even with everything ready before, the bus finishes coming in. */
const ARRIVAL_MS = 1200;
const LOADING_WIDTH = 420;
const departure = { duration: 650, easing: Easing.bezier(0.4, 0, 0.1, 1) };
const flight = { duration: 520, easing: Easing.bezier(0.3, 0, 0.1, 1) };

type Box = { x: number; y: number; width: number; height: number };

/** Where the street of the empty list is, inside its page. Null while there is none. */
let street: Box | null = null;
const listeners = new Set<() => void>();
export const setStreet = (box: Box | null) => {
  street = box;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getStreet = () => street;
/** How far that page has been scrolled. */
export const streetScroll = makeMutable(0);

/**
 * The bus that stands for the name of the app: on its street while there are no favourites,
 * driving, and on the top bar the rest of the time, still and seen from the front. It turns
 * on the way. It is drawn over all the screens and never taken away.
 */
export function TravellingBus() {
  const still = useReducedMotion();
  const theme = useTheme();
  const window = useWindowDimensions();
  const loop = useRef<Image>(null);
  const { top, left, right } = useSafeAreaInsets();
  const { onTab, tab } = useTab();
  const { buses, loaded: busesLoaded } = useFavorites();
  const { journeys, loaded: journeysLoaded } = useJourneys();
  const box = useSyncExternalStore(subscribe, getStreet, () => null);

  const loaded = busesLoaded && journeysLoaded;
  const place = !onTab
    ? 'away'
    : tab !== '/'
      ? 'bar'
      : box
        ? 'street'
        : // Its street is on the way: it waits wherever it is.
          !loaded || (buses.length === 0 && journeys.length === 0)
          ? 'waiting'
          : 'bar';
  const opened = useOpened();
  const prepared = useStartup().step === null;
  const since = useRef(0);
  /** Everything is ready, or the rider did not want to wait. */
  const [waited, setWaited] = useState(false);
  const [covered, setCovered] = useState(true);
  /** Opened with its place still unknown, or on a screen without it: until then there is nothing to draw. */
  const [seen, setSeen] = useState(!opened);
  if (!seen && (place === 'bar' || place === 'street')) setSeen(true);

  /** 0 on the street, 1 on the bar. */
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);
  /** 0 in the middle of the loading screen, 1 in its place. */
  const settled = useSharedValue(opened ? 1 : 0);
  const arrived = useSharedValue(opened || still ? 1 : 0);
  const on = useSharedValue<Box>({ x: 0, y: 0, width: PICTURE.width, height: PICTURE.height });
  const hidden = useRef(true);
  useEffect(() => {
    if (box) on.set(box);
  }, [box, on]);
  useEffect(() => {
    if (opened) return;
    opacity.set(withTiming(1, { duration: 200 }));
    arrived.set(withDelay(100, withTiming(1, arrival)));
    since.current = Date.now();
    startUp();
  }, [opened, opacity, arrived]);
  useEffect(() => {
    if (!prepared) return;
    // The bar is seen full before it goes.
    const timer = setTimeout(() => setWaited(true), Math.max(FILL_MS + 100, ARRIVAL_MS - (Date.now() - since.current)));
    return () => clearTimeout(timer);
  }, [prepared]);
  // Opened from a link to another screen, there is nothing to wait for.
  const ready = place === 'away' || (waited && place !== 'waiting');
  useEffect(() => {
    if (!ready) return;
    endOpening();
    settled.set(withTiming(1, departure));
    const timer = setTimeout(() => setCovered(false), departure.duration);
    return () => clearTimeout(timer);
  }, [ready, settled]);
  useEffect(() => {
    if (place === 'waiting') return;
    if (place === 'away') {
      hidden.current = true;
      opacity.set(withTiming(0, { duration: 120 }));
      return;
    }
    const target = place === 'bar' ? 1 : 0;
    // On the bar the loop is out of sight.
    if (!still && Platform.OS !== 'web') {
      if (place === 'bar' && opened) loop.current?.stopAnimating();
      else loop.current?.startAnimating();
    }
    // Nobody saw it leave: it is already there.
    progress.set(hidden.current ? target : withTiming(target, flight));
    hidden.current = false;
    opacity.set(withTiming(1, { duration: 180 }));
  }, [place, opened, still, progress, opacity]);

  const pageLeft = Math.max(0, (window.width - MAX_WIDTH) / 2);
  const barLeft = left + Math.max(0, (window.width - left - right - MAX_WIDTH) / 2) + Spacing.lg;
  const loadingWidth = Math.min(window.width - Spacing.lg * 2, LOADING_WIDTH);
  const middle = window.height * 0.44;
  const style = useAnimatedStyle(() => {
    const { x, y, width: w, height: h } = on.get();
    const unit = w / PICTURE.width;
    const scale = FACE_HEIGHT / ((FACE.bottom - FACE.top) * unit);
    // The picture shrinks around its centre, which is not that of the bus.
    const barX = barLeft + CIRCLE / 2 - w / 2 + (PICTURE.width / 2 - (FACE.left + FACE.right) / 2) * unit * scale;
    const barY = top + TOP_HEIGHT / 2 - h / 2 + (PICTURE.height / 2 - (FACE.top + FACE.bottom) / 2) * unit * scale;
    const p = progress.get();
    const s = settled.get();
    const size = loadingWidth / w;
    const loadingX = window.width / 2 - w / 2 + (PICTURE.width / 2 - 287) * unit * size;
    const behind = -0.9 * loadingWidth * (1 - arrived.get()) * (1 - s);
    return {
      opacity: opacity.get(),
      width: w,
      height: h,
      transform: [
        { translateX: interpolate(s, [0, 1], [loadingX, interpolate(p, [0, 1], [pageLeft + x, barX])]) + behind },
        { translateY: interpolate(s, [0, 1], [middle - h / 2, interpolate(p, [0, 1], [top + TOP_HEIGHT + y - streetScroll.get(), barY])]) + behind * ROAD_SLOPE },
        { scale: interpolate(s, [0, 1], [size, interpolate(p, [0, 1], [1, scale])]) },
      ],
    };
  });
  /** How much it has turned: nothing on the street nor while loading. */
  const turned = useDerivedValue(() => progress.get() * settled.get());
  const driving = useAnimatedStyle(() => ({ opacity: turned.get() < 0.01 ? 1 : 0 }));
  const cut = useAnimatedStyle(() => {
    const unit = on.get().width / PICTURE.width;
    return { opacity: turned.get() < 0.01 ? 0 : 1, left: CUT.left * unit, top: CUT.top * unit, width: CUT.width * unit, height: CUT.height * unit };
  });
  const drawing = useAnimatedStyle(() => {
    const unit = on.get().width / PICTURE.width;
    const at = Math.round(turned.get() * (DRAWINGS - 1));
    return {
      width: CUT.width * unit * ROW,
      height: CUT.height * unit * (DRAWINGS / ROW),
      transform: [{ translateX: -(at % ROW) * CUT.width * unit }, { translateY: -Math.floor(at / ROW) * CUT.height * unit }],
    };
  });
  const circle = useAnimatedStyle(() => {
    const p = interpolate(turned.get(), [0.55, 1], [0, 1], 'clamp');
    return { opacity: opacity.get() * p, transform: [{ scale: 0.6 + 0.4 * p }] };
  });
  if (!seen) return null;
  return (
    <>
      {covered ? <LoadingCover gone={settled} textTop={middle + loadingWidth * 0.27} onSkip={() => setWaited(true)} /> : null}
      <View style={styles.over} aria-hidden>
        <Animated.View style={[styles.circle, { left: barLeft, top: top + (TOP_HEIGHT - CIRCLE) / 2, borderColor: theme.border }, circle]} />
        <Animated.View style={[styles.bus, style]}>
          <Animated.View style={[styles.fill, driving]}>
            <Image ref={loop} source={BUS} autoplay={!still} contentFit="contain" style={styles.fill} accessible={false} />
          </Animated.View>
          <Animated.View style={[styles.cut, cut]}>
            <Animated.View style={drawing}>
              <Image source={BUS_TURN} contentFit="fill" style={styles.fill} accessible={false} />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  over: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  bus: { position: 'absolute', left: 0, top: 0 },
  // White in every theme: the bus is drawn for it.
  circle: { position: 'absolute', width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, borderWidth: 1, backgroundColor: '#FFFFFF' },
  cut: { position: 'absolute', overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
});
