import { Image } from 'expo-image';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolate, makeMutable, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ROAD_SLOPE } from '@/constants/motion';
import { MAX_WIDTH, Spacing, useTheme } from '@/constants/theme';
import { useFavorites, useJourneys } from '@/lib/favorites';

import { TOP_HEIGHT, useTab } from './top-bar';

/** By scripts/bus-loop/scene.js, with the bus where the street expects it. */
const BUS = require('../../assets/images/bus-drive.webp');
const PICTURE = { width: 620, height: 400 };
/** The same bus turning to its front, a drawing after another in rows, each cut to this part of the picture. */
const TURN = require('../../assets/images/bus-turn.webp');
const CUT = { left: 132, top: 100, width: 312, height: 200 };
const DRAWINGS = 16;
const ROW = 4;
/** What the front takes of the last one, without the roof: it is as white as the circle behind. */
const FACE = { left: 233, top: 140, right: 327, bottom: 266 };
const FACE_HEIGHT = 32;
const CIRCLE = 46;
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
    // On the bar the loop is out of sight.
    if (!still && Platform.OS !== 'web') {
      if (place === 'bar') loop.current?.stopAnimating();
      else loop.current?.startAnimating();
    }
    // Nobody saw it leave: it is already there.
    progress.set(hidden.current ? target : withTiming(target, flight));
    hidden.current = false;
    opacity.set(withTiming(1, { duration: 180 }));
  }, [place, still, progress, opacity]);

  const pageLeft = Math.max(0, (window.width - MAX_WIDTH) / 2);
  const barLeft = left + Math.max(0, (window.width - left - right - MAX_WIDTH) / 2) + Spacing.lg;
  const style = useAnimatedStyle(() => {
    const { x, y, width: w, height: h } = on.get();
    const unit = w / PICTURE.width;
    const scale = FACE_HEIGHT / ((FACE.bottom - FACE.top) * unit);
    // The picture shrinks around its centre, which is not that of the bus.
    const barX = barLeft + CIRCLE / 2 - w / 2 + (PICTURE.width / 2 - (FACE.left + FACE.right) / 2) * unit * scale;
    const barY = top + TOP_HEIGHT / 2 - h / 2 + (PICTURE.height / 2 - (FACE.top + FACE.bottom) / 2) * unit * scale;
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
  const driving = useAnimatedStyle(() => ({ opacity: progress.get() < 0.01 ? 1 : 0 }));
  const cut = useAnimatedStyle(() => {
    const unit = on.get().width / PICTURE.width;
    return { opacity: progress.get() < 0.01 ? 0 : 1, left: CUT.left * unit, top: CUT.top * unit, width: CUT.width * unit, height: CUT.height * unit };
  });
  const drawing = useAnimatedStyle(() => {
    const unit = on.get().width / PICTURE.width;
    const at = Math.round(progress.get() * (DRAWINGS - 1));
    return {
      width: CUT.width * unit * ROW,
      height: CUT.height * unit * (DRAWINGS / ROW),
      transform: [{ translateX: -(at % ROW) * CUT.width * unit }, { translateY: -Math.floor(at / ROW) * CUT.height * unit }],
    };
  });
  const circle = useAnimatedStyle(() => {
    const p = interpolate(progress.get(), [0.55, 1], [0, 1], 'clamp');
    return { opacity: opacity.get() * p, transform: [{ scale: 0.6 + 0.4 * p }] };
  });
  if (!first) return null;
  return (
    <View style={styles.over} aria-hidden>
      <Animated.View style={[styles.circle, { left: barLeft, top: top + (TOP_HEIGHT - CIRCLE) / 2, borderColor: theme.border }, circle]} />
      <Animated.View style={[styles.bus, style]}>
        <Animated.View style={[styles.fill, driving]}>
          <Image ref={loop} source={BUS} autoplay={!still} contentFit="contain" style={styles.fill} accessible={false} />
        </Animated.View>
        <Animated.View style={[styles.cut, cut]}>
          <Animated.View style={drawing}>
            <Image source={TURN} contentFit="fill" style={styles.fill} accessible={false} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </View>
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
