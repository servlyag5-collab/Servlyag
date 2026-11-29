import { antigua, MONTHS } from './bookings';

// "On vacation / away" (v42, owner 2026-11-29): one switch per listing. The listing stays in search in its normal
// place; customers see "Away". With a "back on" date, the listing counts as back from that day by itself.
export type AwayFields = { away?: boolean | null; away_back?: string | null; away_note?: string | null };
export const AWAY_NOTE_MAX = 140;

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = (n: number) => String(n).padStart(2, '0');

// Today in Antigua as "YYYY-MM-DD" (the same form the database keeps away_back in).
export function antiguaToday(now = new Date()) {
  const a = antigua(now);
  return `${a.y}-${pad(a.m + 1)}-${pad(a.d)}`;
}
export const dateText = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

// Away right now: switched on, and the back-on date (if any) hasn't come yet.
export function isAway(s: AwayFields, now = new Date()) {
  return !!s.away && (!s.away_back || s.away_back > antiguaToday(now));
}

// "Monday 5 January" (the year is added when it isn't this year).
export function backLabel(date: string, now = new Date()) {
  const [y, m, d] = date.split('-').map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${DAY_NAMES[wd]} ${d} ${MONTHS[m - 1]}${y !== antigua(now).y ? ` ${y}` : ''}`;
}

// The line customers see: "Away · back on Monday 5 January" or just "Away".
export function awayLine(s: AwayFields, now = new Date()) {
  return s.away_back ? `Away · back on ${backLabel(s.away_back, now)}` : 'Away';
}
