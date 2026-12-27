import { useEffect, useRef } from 'react';
import { Image, Platform, type StyleProp, View, type ViewStyle } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { useI18n } from '@/i18n';
import { useStopNames } from '@/lib/stop-names';
import { routeKind } from '@/lib/route-kind';
import type { Stop } from '@/lib/types';

import { MANY, type StopKind, markOf } from './map-images';

/** Google Maps (Android): no shops, places or other operators' stops. Streets, quarters, water and parks stay. */
const GOOGLE_STYLE = [
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'labels.text', stylers: [{ visibility: 'on' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];
const GIRONA = { latitude: 41.9834, longitude: 2.8232, latitudeDelta: 0.03, longitudeDelta: 0.03 };
/** Room for the pins, which stand on their tip. */
const PADDING = { top: 88, right: 40, bottom: 32, left: 40 };

export type BusMapProps = {
  stops: Stop[];
  label: string;
  style?: StyleProp<ViewStyle>;
  /** Route of a line, drawn in its colour. Its stops go in order: first, on the way and last. */
  line?: { path: [number, number][]; color: string };
  /** Start here instead of framing every stop. `span` in degrees. */
  center?: { lat: number; lon: number; span: number };
  /** When it changes, the map goes back to where it started. */
  visit?: number;
  /** Stops to mark as an end of the trip instead of with a pin. */
  kindOf?: (stop: Stop) => StopKind | undefined;
  showUser?: boolean;
  /** Tapping the name of a stop, or again the stop itself once its name shows. */
  onOpenStop?: (id: string) => void;
  /** Tapping the stop itself, to choose it. */
  onPickStop?: (stop: Stop) => void;
};

const IOS = Platform.OS === 'ios';
const LAYER = { middle: 1, start: 2, end: 3 } as const;

/** The only map in the app: streets, quarters, water and parks, plus the bus stops we draw. */
export function BusMap({ stops, label, style, line, center, visit, kindOf, showUser = false, onOpenStop, onPickStop }: BusMapProps) {
  const { language } = useI18n();
  const { nameOf, officialUnder } = useStopNames();
  const map = useRef<MapView>(null);
  const ready = useRef(false);
  /** The marker with its name in sight. */
  const named = useRef<string | null>(null);
  const points = line?.path.length ? line.path.map(([lat, lon]) => ({ lat, lon })) : stops;
  const frame = center ? null : points.map((p) => ({ latitude: p.lat, longitude: p.lon }));
  const key = center ? `${center.lat},${center.lon},${center.span}` : points.map((p) => `${p.lat},${p.lon}`).join(';');

  const fit = () => {
    if (center) {
      if (!ready.current) return; // initialRegion already shows it
      map.current?.animateToRegion({ latitude: center.lat, longitude: center.lon, latitudeDelta: center.span, longitudeDelta: center.span });
      return;
    }
    if (!frame?.length) return;
    if (frame.length === 1) map.current?.animateToRegion({ ...frame[0], latitudeDelta: 0.008, longitudeDelta: 0.008 });
    else map.current?.fitToCoordinates(frame, { edgePadding: PADDING, animated: ready.current });
  };
  const latestFit = useRef(fit);
  useEffect(() => {
    latestFit.current = fit;
  });
  useEffect(() => {
    if (ready.current) latestFit.current();
  }, [key, visit]);

  return (
    <MapView
      ref={map}
      style={style}
      accessibilityLabel={label}
      initialRegion={center ? { latitude: center.lat, longitude: center.lon, latitudeDelta: center.span, longitudeDelta: center.span } : GIRONA}
      onMapReady={() => {
        fit();
        ready.current = true;
      }}
      showsUserLocation={showUser}
      showsPointsOfInterests={false} // Apple Maps (iOS)
      customMapStyle={GOOGLE_STYLE}
      showsBuildings={false}
      showsIndoors={false}
      showsTraffic={false}
      toolbarEnabled={false}>
      {line ? (
        <Polyline coordinates={line.path.map(([latitude, longitude]) => ({ latitude, longitude }))} strokeColor={`#${line.color}`} strokeWidth={5} />
      ) : null}
      {stops.map((s, i) => {
        const kind = line ? routeKind(i, stops.length) : kindOf?.(s);
        const { image, width, height, tip } = markOf(kind, stops.length > MANY, language);
        // Another picture is another marker.
        const marker = `${s.id}-${i}-${image}`;
        return (
          <Marker
            key={marker}
            coordinate={{ latitude: s.lat, longitude: s.lon }}
            title={nameOf(s.name)}
            description={officialUnder(s.name)}
            onCalloutPress={onOpenStop ? () => onOpenStop(s.id) : undefined}
            onPress={
              onPickStop && !kind
                ? () => onPickStop(s)
                : onOpenStop
                  ? () => {
                      if (named.current === marker) onOpenStop(s.id);
                      else named.current = marker;
                    }
                  : undefined
            }
            onDeselect={() => {
              if (named.current === marker) named.current = null;
            }}
            // On iOS react-native-maps never gets to load `image`: there the picture goes inside.
            image={IOS ? undefined : image}
            // The tip is on the stop. Apple Maps counts from the middle instead.
            anchor={{ x: 0.5, y: 0.5 + tip / height }}
            centerOffset={{ x: 0, y: -tip }}
            zIndex={kind ? LAYER[kind] : undefined}>
            {IOS ? (
              <View collapsable={false} style={{ width, height }}>
                <Image source={image} style={{ width, height }} fadeDuration={0} />
              </View>
            ) : null}
          </Marker>
        );
      })}
    </MapView>
  );
}
