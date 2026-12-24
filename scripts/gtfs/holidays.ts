import { isServiceActive } from '../../src/lib/schedule';
import type { Network } from '../../src/lib/types';

/**
 * Public holidays in Catalonia that the TMG feed (December 2026) leaves out: its
 * calendar_dates.txt stops at 26 December 2026. Review this list on every import.
 * Source: Ordre EMT/52/2026 (DOGC 9637), dates as published by beteve.cat.
 * Girona's own local holidays are not here until confirmed with an official source.
 */
export const MISSING_HOLIDAYS = [
  '20270101', // Cap d'Any
  '20270106', // Reis
  '20270326', // Divendres Sant
  '20270329', // Dilluns de Pasqua
  '20270501', // Festa del Treball
  '20270624', // Sant Joan
];

function parseGtfsDate(value: string): Date {
  return new Date(Number(value.slice(0, 4)), Number(value.slice(4, 6)) - 1, Number(value.slice(6, 8)));
}

/**
 * Runs the Sundays-and-holidays service, and nothing else, on the given dates.
 * Dates the feed already has exceptions for are left alone: the operator knows better.
 * Returns the dates that were changed.
 */
export function applyHolidays(network: Network, dates: string[]): string[] {
  const services = Object.values(network.services);
  const applied: string[] = [];

  for (const date of dates) {
    if (services.some((s) => s.added.includes(date) || s.removed.includes(date))) continue;
    const holiday = services.find((s) => s.days[6] && !s.days[0] && date >= s.start && date <= s.end);
    if (!holiday) continue;

    const day = parseGtfsDate(date);
    if (isServiceActive(holiday, day)) continue;
    for (const service of services) {
      if (isServiceActive(service, day)) service.removed.push(date);
    }
    holiday.added.push(date);
    applied.push(date);
  }
  return applied;
}
