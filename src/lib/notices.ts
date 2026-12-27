import { toGtfsDate } from './service-day';
import { type Incident, versionOf } from './tmg-incidents';
import type { Interruption } from './types';

type Text = Record<'ca' | 'es' | 'en', string>;

/** What changes on one day. */
export type Effect = {
  /** YYYYMMDD */
  date: string;
  text: Text;
  /** Buses before this are as usual: seconds of the service day. Without it, the whole day changes. */
  from?: number;
  /** The timetable is that of a public holiday. */
  holiday?: boolean;
  /** No bus of the lines affected leaves its first stop in this gap: seconds of the service day. */
  noDepartures?: { from: number; to: number };
};

export type Notice = {
  id: string;
  /** YYYYMMDD inclusive: when it matters. */
  from: string;
  to: string;
  /** When this text was last changed in the app, local time: YYYY-MM-DDTHH:MM. */
  updated: string;
  /** Line numbers affected, which are also their route ids; empty means all. */
  lines: string[];
  /** With `effects`, the reason: it is shown after "Possible disruption due to". */
  title: Text;
  body?: Text;
  effects: Effect[];
};

/** Notices still in force or coming up in the next two weeks, soonest first. */
export function currentNotices(notices: Notice[], now: Date): Notice[] {
  const today = toGtfsDate(now);
  const soon = toGtfsDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14));
  return notices.filter((n) => n.to >= today && n.from <= soon).sort((a, b) => a.from.localeCompare(b.from));
}

/** What tells each one apart, to know which have been seen. It changes when the text does. */
export const keyOfNotice = ({ id, updated }: Notice) => `${id}@${updated}`;
export const noticeKeys = (current: Notice[], fresh: Incident[]) => [...current.map(keyOfNotice), ...fresh.map(versionOf)];

/** Notices that are over, latest first. */
export function pastNotices(notices: Notice[], now: Date): Notice[] {
  const today = toGtfsDate(now);
  return notices.filter((n) => n.to < today).sort((a, b) => b.to.localeCompare(a.to));
}

/** What to warn about on a date, for some lines or for any. */
export function effectsOn(notices: Notice[], date: string, lines?: string[]): { notice: Notice; effect: Effect }[] {
  return notices
    .filter((n) => !lines || n.lines.length === 0 || n.lines.some((l) => lines.includes(l)))
    .flatMap((notice) => notice.effects.filter((e) => e.date === date).map((effect) => ({ notice, effect })));
}

/** True when a bus at this time is one to doubt about, not just any of a day with changes. */
export function isAffected(notices: Notice[], at: Date, line: string): boolean {
  const seconds = at.getHours() * 3600 + at.getMinutes() * 60;
  return effectsOn(notices, toGtfsDate(at), [line]).some(({ effect }) => seconds >= (effect.from ?? 0));
}

/** The gaps without buses, to take them out of the timetable. */
export function interruptionsOf(notices: Notice[]): Interruption[] {
  return notices.flatMap((n) => n.effects.flatMap((e) => (e.noDepartures ? [{ date: e.date, ...e.noDepartures, lines: n.lines }] : [])));
}
