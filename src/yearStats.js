import { calendarDaysBetween, dayKey, startOfDay } from './careStats.js';

// The arithmetic behind Year in review. Everything is scoped to one calendar
// year and counted in local days, like the rest of the cadence maths.

const inYear = (iso, year) => new Date(iso).getFullYear() === year;

function countBy(rows, keyOf) {
  const counts = new Map();
  for (const row of rows) {
    const key = keyOf(row);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
}

// The highest scorers, ties included, among plants that still exist.
function leaders(counts, plantById) {
  const known = [...counts].filter(([id]) => plantById[id]);
  if (known.length === 0) return null;
  const count = Math.max(...known.map(([, n]) => n));
  return { count, plants: known.filter(([, n]) => n === count).map(([id]) => plantById[id]) };
}

function longestStreak(dayKeys) {
  let best = null;
  let run = null;
  for (const key of [...dayKeys].sort()) {
    const day = startOfDay(`${key}T00:00`);
    run = run && calendarDaysBetween(run.end, day) === 1
      ? { ...run, end: day, days: run.days + 1 }
      : { start: day, end: day, days: 1 };
    if (!best || run.days > best.days) best = run;
  }
  return best;
}

// Whoever goes longest between waterings on average. Needs a few waterings, so
// a plant that arrived last week can't win.
const CAMEL_MIN_DAYS = 5;
function findCamel(waterings, plantById) {
  const daysByPlant = new Map();
  for (const w of waterings) {
    if (!daysByPlant.has(w.plantId)) daysByPlant.set(w.plantId, new Set());
    daysByPlant.get(w.plantId).add(dayKey(w.date));
  }
  let camel = null;
  for (const [id, keys] of daysByPlant) {
    if (!plantById[id] || keys.size < CAMEL_MIN_DAYS) continue;
    const days = [...keys].sort().map((k) => startOfDay(`${k}T00:00`));
    const gaps = days.slice(1).map((d, i) => calendarDaysBetween(days[i], d));
    const average = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    if (!camel || average > camel.average) camel = { plant: plantById[id], average, longest: Math.max(...gaps) };
  }
  return camel;
}

// How many plants were alive on each day something changed, first to last.
function population(plants, year, now) {
  const from = new Date(year, 0, 1);
  const until = Math.min(new Date(year + 1, 0, 1).getTime() - 1, now);
  const born = plants.map((p) => new Date(p.createdAt).getTime()).filter((t) => t <= until);
  if (born.length === 0) return null;

  const start = Math.max(startOfDay(from).getTime(), startOfDay(Math.min(...born)).getTime());
  const aliveAt = (t) => plants.filter((p) =>
    new Date(p.createdAt).getTime() <= t
    && !(p.status === 'dead' && p.diedAt && new Date(p.diedAt).getTime() <= t)).length;

  const points = [];
  for (const d = new Date(start); d.getTime() <= until; d.setDate(d.getDate() + 1)) {
    const endOfDay = Math.min(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - 1, until);
    points.push({ date: new Date(d), count: aliveAt(endOfDay) });
  }
  const lost = plants.filter((p) => p.status === 'dead' && p.diedAt && inYear(p.diedAt, year));
  const losses = [...countBy(lost, (p) => dayKey(p.diedAt))].map(([key]) => ({
    date: startOfDay(`${key}T00:00`),
    names: lost.filter((p) => dayKey(p.diedAt) === key).map((p) => p.name),
  }));
  return { points, losses };
}

// Cuttings are entered as "Puck prop", so they count together.
const HOME_GROWN = 'Home-grown';
function topSources(plants, year) {
  const names = new Map(); // lower-cased → as first typed
  const rows = plants
    .filter((p) => p.source?.trim() && inYear(p.createdAt, year))
    .map((p) => {
      const name = /\bprop\b/i.test(p.source) ? HOME_GROWN : p.source.trim();
      if (!names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
      return name.toLowerCase();
    });
  return [...countBy(rows, (k) => k)]
    .map(([key, count]) => ({ name: names.get(key), count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function yearsCovered({ plants, waterings, notes }, now) {
  const thisYear = new Date(now).getFullYear();
  const dates = [...plants.map((p) => p.createdAt), ...waterings.map((w) => w.date), ...notes.map((n) => n.date)];
  const first = dates.reduce((min, d) => Math.min(min, new Date(d).getFullYear() || min), thisYear);
  return { first, last: thisYear };
}

export function yearStats({ plants, waterings, notes, photos }, year, now) {
  const plantById = Object.fromEntries(plants.map((p) => [p.id, p]));
  const water = waterings.filter((w) => inYear(w.date, year));
  const perDay = [...countBy(water, (w) => dayKey(w.date))];
  const busiest = perDay.reduce((best, d) => (!best || d[1] > best[1] ? d : best), null);

  return {
    total: water.length,
    thirstiest: leaders(countBy(water, (w) => w.plantId), plantById),
    camel: findCamel(water, plantById),
    busiest: busiest && { date: startOfDay(`${busiest[0]}T00:00`), count: busiest[1] },
    streak: longestStreak(perDay.map(([key]) => key)),
    nightOwl: water.filter((w) => new Date(w.date).getHours() < 5).length,
    talkedAbout: leaders(countBy(notes.filter((n) => inYear(n.date, year)), (n) => n.plantId), plantById),
    photographed: leaders(countBy(photos.filter((p) => inYear(p.date, year)), (p) => p.plantId), plantById),
    population: population(plants, year, now),
    sources: topSources(plants, year),
  };
}
