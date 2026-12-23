// Hours worked. Pure functions. The app counts time and never pay, so there is no rate anywhere.

import { num } from './calc.js';

const parts = (iso) => String(iso || '').split('-').map(Number);
const at = (iso, time, days = 0) => {
  const [y, m, d] = parts(iso), t = /^(\d{1,2}):(\d{2})/.exec(time || '');
  return y && t ? new Date(y, m - 1, d + days, Number(t[1]), Number(t[2])).getTime() : null;
};

// Minutes from start to finish, less the unpaid break. A finish earlier than the start is the next morning.
// Real clock times are compared, so a night when the clocks change still counts what was worked.
export function shiftMinutes(e) {
  const from = at(e.date, e.start), same = at(e.date, e.end);
  if (from === null || same === null || from === same) return 0;
  const to = same > from ? same : at(e.date, e.end, 1);
  return Math.max(0, Math.round((to - from) / 6e4) - Math.floor(num(e.lunch)));
}

export const addDays = (iso, days) => { const [y, m, d] = parts(iso); return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10); };
// The first day of the work week a date falls in. first: 0 is Sunday, 1 is Monday, and so on.
export function weekOf(iso, first = 0) {
  const [y, m, d] = parts(iso);
  return addDays(iso, -((new Date(Date.UTC(y, m - 1, d)).getUTCDay() - first + 7) % 7));
}

const FULL_WEEK = 40 * 60, FULL_DAY = 8 * 60;
// A night shift counts on the day it started.
export function weekTotals(list, week, first = 0) {
  const shifts = list.filter((e) => e.date && weekOf(e.date, first) === week).sort((a, b) => a.date.localeCompare(b.date) || String(a.start).localeCompare(String(b.start)));
  const total = shifts.reduce((t, e) => t + shiftMinutes(e), 0), open = {};
  for (const e of shifts) if (e.public) open[e.date] = (open[e.date] || 0) + shiftMinutes(e);
  return {
    shifts, total, over: Math.max(0, total - FULL_WEEK), anyPublic: shifts.some((e) => e.public),
    longDays: Object.values(open).reduce((t, m) => t + Math.max(0, m - FULL_DAY), 0), // public work past 8 hours in a day
  };
}
export const weeks = (list, first = 0) => [...new Set(list.filter((e) => e.date).map((e) => weekOf(e.date, first)))].sort().reverse();

// 510 becomes 8 h 30 min, or 8.5 the way most pay stubs show it.
export const hm = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return [(h || !m) && `${h} h`, m && `${m} min`].filter(Boolean).join(' '); };
export const decimal = (min) => (min / 60).toLocaleString('en-US', { maximumFractionDigits: 2 });

// Two phones or a backup can hold different shifts. Keeps every one, and the newer copy when both have it.
export function mergeHours(a, b) {
  const all = new Map((a?.list || []).map((e) => [e.id, e]));
  for (const e of b?.list || []) if (!all.has(e.id) || (e.at || 0) > (all.get(e.id).at || 0)) all.set(e.id, e);
  return { ...b, ...a, id: 'hours', list: [...all.values()], ok: { ...b?.ok, ...a?.ok } };
}
