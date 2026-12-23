// Care-schedule logic — generalizes the watering reminder to any recurring care
// task (water, fertilize, rotate). Shared by the home Tend tab and the plant
// detail "Care schedule" block so the due math stays identical across both.
//
// Watering keeps its own log table; fertilizing, rotation, and pest control ride
// on notes, derived by emoji (🧪 = fertilized, 🔄 = rotated, 🐛 = pest control) —
// the same vocabulary the care log already uses (see careLog.js). No separate
// logging flow.

import { calendarDaysBetween, dayKey, startOfDay } from './careStats.js';

// Per-task config. `field` is the per-plant interval (in days). Water always
// has a schedule (default 7); fert/rotation are opt-in — untracked until the
// plant sets an interval. `tone` drives urgency color: water overdue is a real
// problem (urgent), fert/rotation overdue just means slower growth (soft).
export const CARE_TASKS = [
  { key: 'water',  field: 'wateringInterval', icon: '💧', label: 'Water',        tone: 'urgent', defaultInterval: 7 },
  { key: 'fert',   field: 'fertInterval',     icon: '🧪', label: 'Fertilize',    tone: 'soft', emoji: '🧪' },
  { key: 'rotate', field: 'rotateInterval',   icon: '🔄', label: 'Rotate',       tone: 'soft', emoji: '🔄' },
  { key: 'pest',   field: 'pestInterval',     icon: '🐛', label: 'Pest control', tone: 'soft', emoji: '🐛' },
];

// Build last-done lookups for every care task from the raw logs.
// Returns { water: {plantId -> Date}, fert: {...}, rotate: {...}, pest: {...} }.
export function buildLastDone(waterings, notes) {
  const maps = {};
  for (const t of CARE_TASKS) maps[t.key] = {};
  for (const w of waterings) {
    const d = new Date(w.date);
    if (!maps.water[w.plantId] || d > maps.water[w.plantId]) maps.water[w.plantId] = d;
  }
  // Note-derived tasks (fert/rotate/pest) are matched by their emoji.
  const emojiToKey = {};
  for (const t of CARE_TASKS) if (t.emoji) emojiToKey[t.emoji] = t.key;
  for (const n of notes) {
    const key = emojiToKey[n.emoji];
    if (!key) continue;
    const d = new Date(n.date);
    if (!maps[key][n.plantId] || d > maps[key][n.plantId]) maps[key][n.plantId] = d;
  }
  return maps;
}

// Snoozes ("not dry yet, check back in N days") live on the plant as
// `snoozes: { water: { until, at } }` — `until` is local midnight of the day it
// comes back, `at` is when it was snoozed. Doing the task after `at` cancels it,
// so no logging path has to clear it. `snoozeDays` remembers the last pick per task.
// Returns { until: Date, days } while the snooze is live, else null.
export function activeSnooze(plant, key, lastDone, nowMs = Date.now()) {
  const s = plant.snoozes?.[key];
  if (!s) return null;
  if (lastDone && lastDone >= new Date(s.at)) return null;
  const until = new Date(s.until);
  const days = calendarDaysBetween(nowMs, until);
  return days > 0 ? { until, days } : null;
}

// Local midnight `days` from now — the day a snooze comes back.
export function snoozeUntil(days, nowMs = Date.now()) {
  const d = new Date(nowMs);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// "tomorrow", "Tue", or "Nov 12" for anything a week or more out.
export function snoozeWhen(until, days) {
  if (days === 1) return 'tomorrow';
  if (days < 7) return WEEKDAY_SHORT[until.getDay()];
  return `${MONTH_SHORT[until.getMonth()]} ${until.getDate()}`;
}

// Schedule status for one plant's tracked tasks.
// Returns [{ key, icon, label, tone, emoji, interval, lastDone, dueIn, snooze }].
// dueIn = days until due (negative = overdue, NEGATIVE_INFINITY = never done).
// A snoozed task's dueIn is the days until it comes back, so it drops out of
// Tend and lands on its check-back day everywhere else; `snooze` is set then.
// Counted in local calendar days, so a plant watered last night at 11pm is
// "1 day ago" this morning — the count rolls at midnight, not at the tap time.
// Only tasks with an interval set on the plant are included.
export function scheduleForPlant(plant, maps, nowMs = Date.now()) {
  const out = [];
  for (const t of CARE_TASKS) {
    const raw = Number(plant[t.field]);
    const interval = Number.isFinite(raw) && raw > 0 ? raw : t.defaultInterval;
    if (!interval) continue;
    const last = maps[t.key][plant.id] || null;
    const snooze = activeSnooze(plant, t.key, last, nowMs);
    const dueIn = snooze
      ? snooze.days
      : last
        ? interval - calendarDaysBetween(last, nowMs)
        : Number.NEGATIVE_INFINITY;
    out.push({ key: t.key, icon: t.icon, label: t.label, tone: t.tone, emoji: t.emoji, interval, lastDone: last, dueIn, snooze });
  }
  return out;
}

// Every task coming due from today through `endMs`, keyed by local day:
// { 'YYYY-MM-DD': [{ plant, task, snooze }] }. Overdue and never-done tasks land
// on today; after that each repeats at its interval. `snooze` marks only the
// check-back itself, not the repeats that follow it.
export function upcomingByDay(plants, maps, nowMs, endMs) {
  const today = startOfDay(nowMs);
  const horizon = calendarDaysBetween(today, endMs);
  const out = {};
  for (const plant of plants) {
    for (const task of scheduleForPlant(plant, maps, nowMs)) {
      const start = Math.max(0, task.dueIn);
      for (let day = start; day <= horizon; day += Math.max(1, task.interval)) {
        const key = dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + day));
        (out[key] ||= []).push({ plant, task, snooze: day === start && !!task.snooze });
      }
    }
  }
  return out;
}

// Due label for a task, snooze-aware.
export function taskDueLabel(t) {
  return t.snooze ? `💤 back ${snoozeWhen(t.snooze.until, t.snooze.days)}` : dueLabelShort(t.dueIn);
}

// Short due label for task rows and schedule chips.
export function dueLabelShort(dueIn) {
  if (dueIn === Number.NEGATIVE_INFINITY) return 'due now';
  if (dueIn < 0) return `${-dueIn}d overdue`;
  if (dueIn === 0) return 'today';
  if (dueIn === 1) return 'in 1d';
  return `in ${dueIn}d`;
}
