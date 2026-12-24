import type { Network, Service } from './types';

export const DAY_SECONDS = 24 * 60 * 60;

/** Formats a local date as YYYYMMDD, the GTFS date format. */
export function toGtfsDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/** Local midnight of the given date. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * GTFS times count from noon minus 12 hours, which is midnight except on the two
 * days a year the clocks change.
 */
export function serviceDayStart(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTime() - (DAY_SECONDS / 2) * 1000;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function isServiceActive(service: Service, date: Date): boolean {
  const key = toGtfsDate(date);
  if (service.removed.includes(key)) return false;
  if (service.added.includes(key)) return true;
  if (key < service.start || key > service.end) return false;
  // JS: 0 = Sunday. GTFS order: Monday first.
  const weekday = (date.getDay() + 6) % 7;
  return service.days[weekday];
}

export function activeServiceIds(network: Network, date: Date): Set<string> {
  const ids = new Set<string>();
  for (const [id, service] of Object.entries(network.services)) {
    if (isServiceActive(service, date)) ids.add(id);
  }
  return ids;
}
