import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';

import { useTheme } from '@/constants/theme';

import { routeKind } from '@/lib/route-kind';

import type { BusMapProps } from './bus-map';
import { DOT, MANY, PIN } from './map-images';
import { MARK_SIZE, StopMark } from './stop-mark';

/** react-native-maps has no web version. The web is only for previews: a plain sketch of stops and line. */
export function BusMap({ stops, label, style, line, center, kindOf, onOpenStop, onPickStop }: BusMapProps) {
  const theme = useTheme();
  const dots = stops.length > MANY;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const points: [number, number][] = center
    ? [
        [center.lat - center.span / 2, center.lon - center.span / 2],
        [center.lat + center.span / 2, center.lon + center.span / 2],
      ]
    : [...(line?.path ?? []), ...stops.map((s): [number, number] => [s.lat, s.lon])];
  const lats = points.map((p) => p[0]);
  const lons = points.map((p) => p[1]);
  const [south, west] = [Math.min(...lats), Math.min(...lons)];
  const squeeze = Math.cos((41.98 * Math.PI) / 180);
  const spanY = Math.max(Math.max(...lats) - south, 0.002);
  const spanX = Math.max((Math.max(...lons) - west) * squeeze, 0.002);
  const scale = Math.min((size.width - 48) / spanX, (size.height - 48) / spanY);
  const place = (lat: number, lon: number, r: number) =>
    ({
      position: 'absolute',
      left: (size.width - spanX * scale) / 2 + (lon - west) * squeeze * scale - r,
      bottom: (size.height - spanY * scale) / 2 + (lat - south) * scale - r,
      width: r * 2,
      height: r * 2,
      borderRadius: r,
    }) as const;
  const color = line ? `#${line.color}` : theme.accent;

  return (
    <View
      style={[{ backgroundColor: theme.tint, overflow: 'hidden' }, style]}
      accessibilityLabel={label}
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      {size.width > 0 && points.length > 0 ? (
        <>
          {line?.path.map(([lat, lon], i) => (
            <View key={i} style={[place(lat, lon, 2), { backgroundColor: color }]} />
          ))}
          {stops.map((s, i) => {
            const kind = line ? routeKind(i, stops.length) : kindOf?.(s);
            return (
              <Pressable
                key={`${s.id}-${i}`}
                accessibilityLabel={s.name}
                onPress={() => (kind || !onPickStop ? onOpenStop?.(s.id) : onPickStop(s))}
                style={
                  kind
                    ? [place(s.lat, s.lon, MARK_SIZE[kind] / 2), { zIndex: kind === 'middle' ? 1 : 2 }]
                    : dots
                      ? place(s.lat, s.lon, 9)
                      : [place(s.lat, s.lon, 23), { alignItems: 'center', transform: [{ translateY: -19 }] }]
                }>
                {kind ? <StopMark kind={kind} /> : <Image source={dots ? DOT : PIN} style={dots ? { width: 18, height: 18 } : { width: 38, height: 46 }} />}
              </Pressable>
            );
          })}
        </>
      ) : null}
    </View>
  );
}
