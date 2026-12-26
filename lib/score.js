// How an account gets ranked. Plain math, no AI, so you can see exactly why something made the list.
//
//   Fresh:        a trigger counts for 60 days and slowly fades.
//   Stacked:      signals from different families always beat one strong signal.
//   Fit:          it has to look like your good customers.
//   Not repeated: an account you've seen only comes back if something new happened.
import { FRESH_DAYS } from './config.js';

const DAY = 86_400_000;
export const MIN_SCORE = 2;
export const FIT = { 5: 1, 4: 0.9, 3: 0.75 };

export function ageInDays(eventDate, now = new Date()) {
  return Math.floor((now - new Date(`${eventDate}T00:00:00Z`)) / DAY);
}
export function isFresh(eventDate, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate || '')) return false;
  const t = Date.parse(`${eventDate}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== eventDate) return false;
  const age = ageInDays(eventDate, now);
  return age >= -1 && age <= FRESH_DAYS; // -1 allows for time zones
}

export function scoreAccount(account, findings, now = new Date()) {
  const fresh = findings.filter((f) => f.status !== 'rejected' && isFresh(f.event_date, now));
  const best = new Map();
  for (const f of fresh) {
    const age = Math.max(0, ageInDays(f.event_date, now));
    const points = f.weight * (1 - 0.5 * (age / FRESH_DAYS));
    best.set(f.family, Math.max(best.get(f.family) || 0, points));
  }
  const families = [...best.keys()];
  const fit = FIT[account.fit] || 0;
  if (!families.length || !fit) return { score: 0, families, fresh };
  const base = [...best.values()].reduce((a, b) => a + b, 0) + 4.5 * (families.length - 1);
  const extra = Math.min(0.4, 0.1 * (fresh.length - families.length));
  return { score: Math.round((base + extra) * fit * 100) / 100, families, fresh };
}

// lastPick: { created_at, finding_ids } from the last time anyone saw this account, or undefined.
export function hasSomethingNew(fresh, lastPick) {
  if (!lastPick) return true;
  const seen = new Set((lastPick.finding_ids || []).map(Number));
  return fresh.some((f) => !seen.has(Number(f.id)) && new Date(f.found_at) > new Date(lastPick.created_at));
}

// New accounts nobody owns get dealt out like cards, so two reps never chase the same one.
// The first card moves to a different rep each week.
export function dealOut(ranked, repId, repIds, week) {
  const turn = repIds.indexOf(repId);
  let card = 0;
  return ranked.filter((a) => {
    if (a.account.rep_id) return Number(a.account.rep_id) === Number(repId);
    return (card++ + week) % repIds.length === turn;
  });
}

// The next time it's `hour` o'clock where the rep is.
export function nextLocalTime(now, timeZone, hour) {
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', weekday: 'short' });
  const read = (d) => Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value]));
  // Walk forward in quarter hours: simple, and right on daylight-saving days and in half-hour time zones.
  const start = Math.ceil(now.getTime() / 900_000) * 900_000;
  for (let t = start; t < start + 26 * 3_600_000; t += 900_000) {
    const p = read(new Date(t));
    if (Number(p.hour) === hour) {
      return { at: new Date(t), weekday: p.weekday, date: `${p.year}-${p.month}-${p.day}` };
    }
  }
  throw new Error(`Could not work out the time in ${timeZone}`);
}
export function localHour(now, timeZone) {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', hour: '2-digit' }).format(now));
}
export function validTimeZone(tz) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
}
export const weekNumber = (date) => Math.floor(Date.parse(`${date}T00:00:00Z`) / (7 * DAY));
