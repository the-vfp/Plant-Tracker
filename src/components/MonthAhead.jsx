import { useRemembered } from '../useScreenHistory.js';
import { CARE_TASKS, upcomingByDay } from '../careSchedule.js';
import { startOfDay, dayKey } from '../careStats.js';

// The week strip stretched to a whole month. The number under a date is how
// many plants are due for water; any other care due that day shows its icon.
// Days further out assume each task gets done on the day it comes due.

const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTHS_AHEAD = 12;

const waterItems = (items) => items.filter((x) => x.task.key === 'water');
const byTask = (items, key) => items.filter((x) => x.task.key === key);
const OTHER_TASKS = CARE_TASKS.filter((t) => t.key !== 'water');

function fill(count) {
  if (count === 0) return '';
  if (count <= 3) return 'few';
  return count <= 7 ? 'some' : 'many';
}

function summary(items) {
  const parts = [];
  const water = waterItems(items);
  const check = water.filter((x) => x.snooze).length;
  if (water.length - check) parts.push(`${water.length - check} to water`);
  if (check) parts.push(`${check} to check`);
  return parts.length ? ` · ${parts.join(' · ')}` : '';
}

export default function MonthAhead({ plants, careMaps, now, onSelect }) {
  const today = startOfDay(now);
  const todayKey = dayKey(today);
  const [offset, setOffset] = useRemembered('month.offset', 0);
  const [selected, setSelected] = useRemembered('month.day', todayKey);

  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  const byDay = upcomingByDay(plants, careMaps, now, last);

  const move = (step) => {
    const next = offset + step;
    setOffset(next);
    setSelected(next === 0 ? todayKey : dayKey(new Date(today.getFullYear(), today.getMonth() + next, 1)));
  };

  const [y, m, d] = selected.split('-').map(Number);
  const selectedDate = new Date(y, m - 1, d);
  const items = byDay[selected] || [];
  const formatDay = (date) => date.toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });

  const pill = ({ plant, task, snooze }) => (
    <button key={`${plant.id}-${task.key}`} className={`day-pill ${snooze ? 'snoozed' : ''}`} onClick={() => onSelect(plant.id)}>
      <span className="pill-emoji">{plant.icon || '🌱'}</span>
      {plant.name}
      {snooze && <span className="pill-zz" aria-label="checking back">💤</span>}
    </button>
  );

  return (
    <div className="month-ahead">
      <div className="month-nav">
        <button onClick={() => move(-1)} disabled={offset === 0} aria-label="Previous month">‹</button>
        <span>{first.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' })}</span>
        <button onClick={() => move(1)} disabled={offset === MONTHS_AHEAD} aria-label="Next month">›</button>
      </div>

      <div className="month-grid">
        {DOW.map((x, i) => <div key={i} className="cal-dow">{x}</div>)}
        {Array.from({ length: (first.getDay() + 6) % 7 }, (_, i) => <div key={`lead-${i}`} />)}
        {Array.from({ length: last.getDate() }, (_, i) => {
          const date = new Date(first.getFullYear(), first.getMonth(), i + 1);
          const key = dayKey(date);
          if (date < today) return <div key={key} className="month-day past">{i + 1}</div>;
          const due = byDay[key] || [];
          const water = waterItems(due).length;
          const others = OTHER_TASKS.filter((t) => byTask(due, t.key).length > 0);
          const cls = ['month-day', fill(water), key === todayKey ? 'today' : '', key === selected ? 'selected' : ''];
          const label = [
            formatDay(date),
            `${water} to water`,
            ...others.map((t) => `${byTask(due, t.key).length} ${t.label.toLowerCase()}`),
          ].join(', ');
          return (
            <button key={key} className={cls.filter(Boolean).join(' ')} onClick={() => setSelected(key)} aria-label={label} aria-pressed={key === selected}>
              <span>{i + 1}</span>
              <span className="month-due">
                {water > 0 && <b>{water}</b>}
                {others.map((t) => <i key={t.key}>{t.icon}</i>)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="week-drawer">
        <div className="drawer-head">{formatDay(selectedDate)}{summary(items)}</div>
        {items.length === 0 && <div className="drawer-empty">Nothing scheduled.</div>}
        <div className="drawer-pills">{waterItems(items).map(pill)}</div>
        {OTHER_TASKS.map((t) => {
          const list = byTask(items, t.key);
          return list.length > 0 && (
            <div key={t.key} className="month-other">
              <div className="drawer-head">{t.icon} {t.label}</div>
              <div className="drawer-pills">{list.map(pill)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
