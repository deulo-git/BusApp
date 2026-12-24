import { useEffect, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { useTheme } from '@/constants/theme';
import { useStopNames } from '@/lib/stop-names';
import type { Stop } from '@/lib/types';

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
  /** Route of a line, drawn in its colour. */
  line?: { path: [number, number][]; color: string };
  /** Start here instead of framing every stop. `span` in degrees. */
  center?: { lat: number; lon: number; span: number };
  showUser?: boolean;
  /** Tapping the name of a stop. */
  onOpenStop?: (id: string) => void;
  /** Tapping the stop itself, to choose it. */
  onPickStop?: (stop: Stop) => void;
};

/** The only map in the app: streets, quarters, water and parks, plus the bus stops we draw. */
export function BusMap({ stops, label, style, line, center, showUser = false, onOpenStop, onPickStop }: BusMapProps) {
  const theme = useTheme();
  const { nameOf, officialUnder } = useStopNames();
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
      initialRegion={
        center ? { latitude: center.lat, longitude: center.lon, latitudeDelta: center.span, longitudeDelta: center.span } : GIRONA
      }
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
        <Polyline
          coordinates={line.path.map(([latitude, longitude]) => ({ latitude, longitude }))}
          strokeColor={`#${line.color}`}
          strokeWidth={5}
        />
      ) : null}
      {stops.map((s, i) => (
        <Marker
          key={`${s.id}-${i}`}
          coordinate={{ latitude: s.lat, longitude: s.lon }}
          title={nameOf(s.name)}
          description={officialUnder(s.name)}
          onPress={onPickStop ? () => onPickStop(s) : undefined}
          pinColor={line ? `#${line.color}` : theme.accent}
          onCalloutPress={onOpenStop ? () => onOpenStop(s.id) : undefined}
        />
      ))}
    </MapView>
  );
}
