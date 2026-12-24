import { toGtfsDate } from './service-day';

export type Notice = {
  id: string;
  /** YYYYMMDD inclusive: when it matters. */
  from: string;
  to: string;
  /** Line numbers affected; empty means all. */
  lines: string[];
  title: Record<'ca' | 'es' | 'en', string>;
  body: Record<'ca' | 'es' | 'en', string>;
};

/** Notices still in force or coming up in the next two weeks, soonest first. */
export function currentNotices(notices: Notice[], now: Date): Notice[] {
  const today = toGtfsDate(now);
  const soon = toGtfsDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14));
  return notices.filter((n) => n.to >= today && n.from <= soon).sort((a, b) => a.from.localeCompare(b.from));
}
