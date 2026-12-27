import { Image } from 'expo-image';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolate, makeMutable, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ROAD_SLOPE } from '@/constants/motion';
import { MAX_WIDTH, Spacing } from '@/constants/theme';
import { useFavorites, useJourneys } from '@/lib/favorites';

import { TOP_HEIGHT, useTab } from './top-bar';

/** By scripts/bus-loop/scene.js, with the bus where the street expects it. */
const BUS = require('../../assets/images/bus-drive.webp');
const PICTURE = { width: 620, height: 400 };
/** What the bus takes of its picture. */
const BODY = { left: 135, top: 102, right: 438, bottom: 293 };
const HEIGHT_ON_BAR = 42;
/** The first time, it comes along the road from the left, and then the street appears around it. */
const arrival = { duration: 1400, easing: Easing.out(Easing.cubic) };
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
 * and on the top bar the rest of the time. It is a single picture over all the screens,
 * never taken away, so that going from one place to the other does not start its loop again.
 */
export function TravellingBus() {
  const still = useReducedMotion();
  const window = useWindowDimensions();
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
  /** Where it was first seen. Until then there is nothing to draw. */
  const [first, setFirst] = useState<'bar' | 'street' | null>(null);
  if (!first && (place === 'bar' || place === 'street')) setFirst(place);

  /** 0 on the street, 1 on the bar. */
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);
  const arrived = useSharedValue(1);
  const on = useSharedValue<Box>({ x: 0, y: 0, width: PICTURE.width, height: PICTURE.height });
  const hidden = useRef(true);
  useEffect(() => {
    if (box) on.set(box);
  }, [box, on]);
  useEffect(() => {
    if (first !== 'street' || still) return;
    arrived.set(0);
    arrived.set(withDelay(150, withTiming(1, arrival)));
  }, [first, still, arrived]);
  useEffect(() => {
    if (place === 'waiting') return;
    if (place === 'away') {
      hidden.current = true;
      opacity.set(withTiming(0, { duration: 120 }));
      return;
    }
    const target = place === 'bar' ? 1 : 0;
    // Nobody saw it leave: it is already there.
    progress.set(hidden.current ? target : withTiming(target, flight));
    hidden.current = false;
    opacity.set(withTiming(1, { duration: 180 }));
  }, [place, progress, opacity]);

  const pageLeft = Math.max(0, (window.width - MAX_WIDTH) / 2);
  const barLeft = left + Math.max(0, (window.width - left - right - MAX_WIDTH) / 2) + Spacing.lg;
  const style = useAnimatedStyle(() => {
    const { x, y, width: w, height: h } = on.get();
    const unit = w / PICTURE.width;
    const scale = HEIGHT_ON_BAR / ((BODY.bottom - BODY.top) * unit);
    // The picture shrinks around its centre, which is not that of the bus.
    const barX = barLeft - w / 2 + (PICTURE.width / 2 - BODY.left) * unit * scale;
    const barY = top + TOP_HEIGHT / 2 - h / 2 + (PICTURE.height / 2 - (BODY.top + BODY.bottom) / 2) * unit * scale;
    const p = progress.get();
    const behind = -0.75 * w * (1 - arrived.get()) * (1 - p);
    return {
      opacity: opacity.get(),
      width: w,
      height: h,
      transform: [
        { translateX: interpolate(p, [0, 1], [pageLeft + x, barX]) + behind },
        { translateY: interpolate(p, [0, 1], [top + TOP_HEIGHT + y - streetScroll.get(), barY]) + behind * ROAD_SLOPE },
        { scale: interpolate(p, [0, 1], [1, scale]) },
      ],
    };
  });
  if (!first) return null;
  return (
    <Animated.View style={[styles.bus, style]} aria-hidden>
      <Image source={BUS} autoplay={!still} contentFit="contain" style={styles.fill} accessible={false} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bus: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
  fill: { width: '100%', height: '100%' },
});
