import { useEffect, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import MapView, { type MapMarkerProps, Marker, Polyline } from 'react-native-maps';

import { useStopNames } from '@/lib/stop-names';
import { routeKind } from '@/lib/route-kind';
import type { Stop } from '@/lib/types';

import { DOT, MANY, PIN } from './map-images';
import { type StopKind, StopMark } from './stop-mark';

/** Google Maps (Android): no shops, places or other operators' stops. Streets, quarters, water and parks stay. */
const GOOGLE_STYLE = [
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'labels.text', stylers: [{ visibility: 'on' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];
const GIRONA = { latitude: 41.9834, longitude: 2.8232, latitudeDelta: 0.03, longitudeDelta: 0.03 };
const PADDING = { top: 48, right: 40, bottom: 32, left: 40 };

export type BusMapProps = {
  stops: Stop[];
  label: string;
  style?: StyleProp<ViewStyle>;
  /** Route of a line, drawn in its colour. Its stops go in order: first, on the way and last. */
  line?: { path: [number, number][]; color: string };
  /** Start here instead of framing every stop. `span` in degrees. */
  center?: { lat: number; lon: number; span: number };
  /** Stops to mark as an end of the trip instead of with a pin. */
  kindOf?: (stop: Stop) => StopKind | undefined;
  showUser?: boolean;
  /** Tapping the name of a stop. */
  onOpenStop?: (id: string) => void;
  /** Tapping the stop itself, to choose it. */
  onPickStop?: (stop: Stop) => void;
};

const LAYER = { middle: 1, start: 2, end: 3 } as const;

/** Android turns the mark into a picture, and only while it is being tracked. */
function MarkedStop({ kind, ...marker }: MapMarkerProps & { kind: StopKind }) {
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setTracks(false), 1000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Marker {...marker} anchor={{ x: 0.5, y: 0.5 }} zIndex={LAYER[kind]} tracksViewChanges={tracks}>
      <StopMark kind={kind} />
    </Marker>
  );
}

/** The only map in the app: streets, quarters, water and parks, plus the bus stops we draw. */
export function BusMap({ stops, label, style, line, center, kindOf, showUser = false, onOpenStop, onPickStop }: BusMapProps) {
  const { nameOf, officialUnder } = useStopNames();
  const dots = stops.length > MANY;
  const map = useRef<MapView>(null);
  const ready = useRef(false);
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
  }, [key]);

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
        const shared = {
          coordinate: { latitude: s.lat, longitude: s.lon },
          title: nameOf(s.name),
          description: officialUnder(s.name),
          onCalloutPress: onOpenStop ? () => onOpenStop(s.id) : undefined,
        };
        return kind ? (
          // Drawn again from scratch when it changes: its picture is taken only once.
          <MarkedStop key={`${s.id}-${i}-${kind}`} {...shared} kind={kind} />
        ) : (
          <Marker
            {...shared}
            key={`${s.id}-${i}-${dots}`}
            onPress={onPickStop ? () => onPickStop(s) : undefined}
            image={dots ? DOT : PIN}
            // The tip of the pin is on the stop. Apple Maps counts from the middle instead.
            anchor={dots ? { x: 0.5, y: 0.5 } : { x: 0.5, y: 0.92 }}
            centerOffset={dots ? undefined : { x: 0, y: -19 }}
          />
        );
      })}
    </MapView>
  );
}
