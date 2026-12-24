/**
 * Compact network model generated from the TMG GTFS feed by scripts/import-gtfs.ts.
 * The app ships this JSON so schedules work offline.
 */

export type Stop = {
  id: string;
  name: string;
  lat: number;
  lon: number;
};

export type Route = {
  id: string;
  shortName: string;
  longName: string;
  /** Hex colour without '#', from GTFS route_color. */
  color: string;
  textColor: string;
};

/** One way a route runs: an ordered list of stops and the trips that follow it. */
export type Pattern = {
  id: string;
  routeId: string;
  headsign: string;
  stopIds: string[];
  /** Route geometry as [lat, lon] pairs. Empty when the feed has no shapes.txt. */
  shape: [number, number][];
  trips: Trip[];
};

export type Trip = {
  serviceId: string;
  /**
   * Departure time at each stop of the pattern, in seconds since the start of the
   * service day. Can exceed 86400 for trips after midnight (GTFS allows 25:10:00).
   */
  times: number[];
};

export type Service = {
  /** Monday..Sunday */
  days: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  /** YYYYMMDD inclusive */
  start: string;
  end: string;
  added: string[];
  removed: string[];
};

/** A gap in the service on one date: trips that start inside it do not run. Seconds of the service day. */
export type Interruption = {
  date: string;
  from: number;
  to: number;
  /** Route ids; all when empty or missing. */
  lines?: string[];
};

export type Network = {
  /** True for the bundled demo data; false once real GTFS has been imported. */
  isSample: boolean;
  generatedAt: string;
  /** Last date (YYYYMMDD) covered by any service, to warn when the data expires. */
  validUntil: string;
  stops: Stop[];
  routes: Route[];
  patterns: Pattern[];
  services: Record<string, Service>;
  /** Added by hand: the feed does not carry them. */
  interruptions?: Interruption[];
};

export type Departure = {
  routeId: string;
  patternId: string;
  headsign: string;
  /** Absolute departure time. */
  at: Date;
};
