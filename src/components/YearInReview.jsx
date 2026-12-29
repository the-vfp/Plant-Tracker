import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';
import { dayKey } from '../careStats.js';
import { yearStats, yearsCovered } from '../yearStats.js';
import { useNow } from '../useNow.js';
import { useRemembered } from '../useScreenHistory.js';

const short = (d) => new Date(d).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
const plural = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;

export default function YearInReview({ onSelect }) {
  const now = useNow();
  const plants = useLiveQuery(() => db.plants.toArray());
  const waterings = useLiveQuery(() => db.waterings.toArray());
  const notes = useLiveQuery(() => db.notes.toArray());
  const photos = useLiveQuery(() => db.photos.toArray());
  const yearbook = useLiveQuery(() => db.yearbook.toArray());
  const [picked, setYear] = useRemembered('year', null);

  if (!plants || !waterings || !notes || !photos || !yearbook) return <div className="loading">Loading…</div>;

  const { first, last } = yearsCovered({ plants, waterings, notes }, now);
  const year = picked ?? last;
  const stats = yearStats({ plants, waterings, notes, photos }, year, now);
  const entries = yearbook.filter((e) => e.year === year);

  return (
    <div className="year">
      <div className="year-nav">
        <h2>Your {year}</h2>
        <button onClick={() => setYear(year - 1)} disabled={year <= first} aria-label="Previous year">‹</button>
        <button onClick={() => setYear(year + 1)} disabled={year >= last} aria-label="Next year">›</button>
      </div>

      <section className="year-hero">
        <b>{stats.total.toLocaleString()}</b>
        <span>{stats.total === 1 ? 'watering' : 'waterings'}</span>
      </section>

      <Facts stats={stats} onSelect={onSelect} />
      {stats.population && <Population key={year} data={stats.population} />}
      <Awards key={`a${year}`} year={year} awards={entries.filter((e) => e.kind === 'award')} plants={plants} photos={photos} onSelect={onSelect} />
      <Moments key={`m${year}`} year={year} moments={entries.filter((e) => e.kind === 'moment')} />
      <Sources sources={stats.sources} />
    </div>
  );
}

function Facts({ stats, onSelect }) {
  const { thirstiest, camel, busiest, streak, nightOwl, talkedAbout, photographed } = stats;
  const plantFact = (label, found, sub) => found && {
    label,
    icon: found.plants[0].icon || '🌱',
    value: found.plants.length > 2 ? `${found.plants.length}-way tie` : found.plants.map((p) => p.name).join(' & '),
    sub,
    plantId: found.plants.length === 1 ? found.plants[0].id : null,
  };
  const facts = [
    plantFact('Thirstiest', thirstiest, thirstiest && plural(thirstiest.count, 'watering')),
    plantFact('The camel', camel && { plants: [camel.plant] }, camel && `Once went ${plural(camel.longest, 'day')}`),
    busiest && { label: 'Biggest day', icon: '💦', value: short(busiest.date), sub: plural(busiest.count, 'watering') },
    streak?.days > 1 && { label: 'Longest streak', icon: '🔥', value: plural(streak.days, 'day'), sub: `${short(streak.start)} to ${short(streak.end)}` },
    nightOwl > 0 && { label: 'Night owl', icon: '🌚', value: plural(nightOwl, 'watering'), sub: 'Midnight to 5 am' },
    plantFact('Most talked about', talkedAbout, talkedAbout && plural(talkedAbout.count, 'note')),
    plantFact('Most photographed', photographed, photographed && plural(photographed.count, 'photo')),
  ].filter(Boolean);
  if (facts.length === 0) return null;

  return (
    <div className="year-facts">
      {facts.map((f) => {
        const inner = (
          <>
            <span className="year-fact-icon">{f.icon}</span>
            <span className="year-label">{f.label}</span>
            <b>{f.value}</b>
            <small>{f.sub}</small>
          </>
        );
        return f.plantId
          ? <button key={f.label} className="year-fact" onClick={() => onSelect(f.plantId)}>{inner}</button>
          : <div key={f.label} className="year-fact">{inner}</div>;
      })}
    </div>
  );
}

// === Plants through the year ===
const W = 340;
const H = 170;
const STONE_GAP = 22;
const PAD = { left: 24, right: 12, top: 26, bottom: 22 };

function Population({ data }) {
  const { points, losses } = data;
  const [at, setAt] = useState(points.length - 1);

  const max = Math.max(...points.map((p) => p.count), 1);
  const step = [1, 2, 5, 10, 20, 50, 100].find((s) => max / s <= 5) ?? 200;
  const top = Math.ceil(max / step) * step;
  const x = (i) => PAD.left + (points.length === 1 ? 0 : (i / (points.length - 1)) * (W - PAD.left - PAD.right));
  const y = (n) => H - PAD.bottom - (n / top) * (H - PAD.top - PAD.bottom);

  const line = points.map((p, i) => (i === 0 ? `M${x(0)},${y(p.count)}` : `H${x(i)}V${y(p.count)}`)).join('');
  const area = `${line}V${y(0)}H${x(0)}Z`;
  const indexOf = (date) => points.findIndex((p) => dayKey(p.date) === dayKey(date));
  // Headstones too close to read apart share one, with a count.
  const stones = [];
  for (const l of [...losses].sort((a, b) => a.date - b.date)) {
    const i = indexOf(l.date);
    const prev = stones[stones.length - 1];
    if (prev && x(i) - x(prev.i) < STONE_GAP) prev.count += l.names.length;
    else if (i >= 0) stones.push({ i, count: l.names.length });
  }
  const months = points.flatMap((p, i) => (p.date.getDate() === 1 || (i === 0 && p.date.getDate() < 20) ? [{ i, name: p.date.toLocaleDateString('en-CA', { month: 'narrow' }) }] : []));

  const pick = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const share = (px - PAD.left) / (W - PAD.left - PAD.right);
    setAt(Math.max(0, Math.min(points.length - 1, Math.round(share * (points.length - 1)))));
  };

  const here = points[at];
  const lostHere = losses.find((l) => dayKey(l.date) === dayKey(here.date));
  const end = points[points.length - 1];
  return (
    <section className="year-card">
      <h3>The family</h3>
      <p className="year-caption" aria-live="polite">
        <b>{plural(here.count, 'plant')}</b> on {short(here.date)}
        {lostHere && <> · 🪦 {lostHere.names.join(', ')}</>}
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="year-chart"
        role="img"
        aria-label={`From ${plural(points[0].count, 'plant')} on ${short(points[0].date)} to ${end.count} on ${short(end.date)}`}
        onPointerDown={pick}
        onPointerMove={pick}
      >
        {Array.from({ length: top / step + 1 }, (_, i) => i * step).map((n) => (
          <g key={n}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(n)} y2={y(n)} className="year-grid" />
            <text x={PAD.left - 6} y={y(n) + 3.5} textAnchor="end">{n}</text>
          </g>
        ))}
        {months.map((m) => <text key={m.i} x={x(m.i)} y={H - 6} textAnchor="middle">{m.name}</text>)}
        <path d={area} className="year-area" />
        <path d={line} className="year-line" />
        {stones.map(({ i, count }) => (
          <text key={i} x={x(i)} y={y(points[i].count) - 9} textAnchor="middle" className="year-stone">
            🪦{count > 1 && <tspan className="year-stone-count"> {count}</tspan>}
          </text>
        ))}
        <line x1={x(at)} x2={x(at)} y1={PAD.top - 8} y2={y(0)} className="year-cursor" />
        <circle cx={x(at)} cy={y(here.count)} r="4.5" className="year-dot" />
      </svg>
    </section>
  );
}

// === Superlatives ===
function Portrait({ photo, icon }) {
  const img = useRef(null);
  useEffect(() => {
    if (!photo || !img.current) return;
    const url = URL.createObjectURL(photo.blob);
    img.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  return (
    <span className="year-portrait">
      {photo ? <img ref={img} alt="" /> : icon}
    </span>
  );
}

function Awards({ year, awards, plants, photos, onSelect }) {
  const [editing, setEditing] = useState(null); // an award's id, or 'new'
  // Newest photo from the year; a plant with a second award gets its next one.
  const portraitFor = (award) => {
    const own = photos
      .filter((p) => p.plantId === award.plantId && new Date(p.date).getFullYear() === year)
      .sort((a, b) => b.date.localeCompare(a.date));
    const turn = awards.filter((a) => a.plantId === award.plantId).indexOf(award);
    return own[turn] ?? own[0];
  };

  const save = async (fields) => {
    if (editing === 'new') await db.yearbook.add({ kind: 'award', year, ...fields });
    else await db.yearbook.update(editing, fields);
    setEditing(null);
  };

  return (
    <section className="year-card">
      <div className="year-card-head">
        <h3>Superlatives</h3>
        <button className="ahead-toggle" onClick={() => setEditing('new')}>Add</button>
      </div>
      {editing === 'new' && <AwardForm plants={plants} onSave={save} onCancel={() => setEditing(null)} />}
      <div className="year-awards">
        {awards.map((a) => {
          if (editing === a.id) {
            return <AwardForm key={a.id} award={a} plants={plants} onSave={save} onCancel={() => setEditing(null)} />;
          }
          const plant = plants.find((p) => p.id === a.plantId);
          return (
            <div key={a.id} className="year-award">
              <button className="year-award-plant" onClick={() => (plant ? onSelect(plant.id) : setEditing(a.id))}>
                <Portrait photo={plant && portraitFor(a)} icon={plant ? plant.icon || '🌱' : '?'} />
                <span className="year-award-title">{a.emoji} {a.title}</span>
                <b>{plant ? plant.name : 'Pick a plant'}</b>
              </button>
              <button className="edit-note-btn" onClick={() => setEditing(a.id)} aria-label={`Edit ${a.title}`}>✏️</button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function AwardForm({ award, plants, onSave, onCancel }) {
  const [emoji, setEmoji] = useState(award?.emoji ?? '🏆');
  const [title, setTitle] = useState(award?.title ?? '');
  const [plantId, setPlantId] = useState(award?.plantId ?? '');
  const submit = (e) => {
    e.preventDefault();
    if (title.trim()) onSave({ emoji: emoji.trim() || '🏆', title: title.trim(), plantId: plantId === '' ? null : plantId });
  };
  return (
    <form className="year-form" onSubmit={submit}>
      <div className="year-form-row">
        <input className="year-form-emoji" type="text" value={emoji} onChange={(e) => setEmoji(e.target.value)} aria-label="Emoji" />
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Drama Queen" aria-label="Superlative" autoFocus />
      </div>
      <select value={plantId} onChange={(e) => setPlantId(e.target.value === '' ? '' : Number(e.target.value))} aria-label="Plant">
        <option value="">Pick a plant</option>
        {[...plants].sort((a, b) => a.name.localeCompare(b.name)).map((p) => (
          <option key={p.id} value={p.id}>{p.icon} {p.name}</option>
        ))}
      </select>
      <FormButtons entry={award} onCancel={onCancel} />
    </form>
  );
}

// === Big moments ===
function Moments({ year, moments }) {
  const [editing, setEditing] = useState(null);
  const sorted = [...moments].sort((a, b) => a.date.localeCompare(b.date));
  const save = async (fields) => {
    if (editing === 'new') await db.yearbook.add({ kind: 'moment', ...fields });
    else await db.yearbook.update(editing, fields);
    setEditing(null);
  };
  const when = (m) => {
    const day = (key) => short(`${key}T00:00`);
    return m.endDate ? `${day(m.date)} to ${day(m.endDate)}` : day(m.date);
  };

  return (
    <section className="year-card">
      <div className="year-card-head">
        <h3>Big moments</h3>
        <button className="ahead-toggle" onClick={() => setEditing('new')}>Add</button>
      </div>
      {editing === 'new' && <MomentForm year={year} onSave={save} onCancel={() => setEditing(null)} />}
      <div className="year-moments">
        {sorted.map((m) => editing === m.id ? (
          <MomentForm key={m.id} moment={m} year={year} onSave={save} onCancel={() => setEditing(null)} />
        ) : (
          <div key={m.id} className="year-moment">
            <span className="year-moment-emoji">{m.emoji}</span>
            <div>
              <span className="year-label">{when(m)}</span>
              <p>{m.title}</p>
            </div>
            <button className="edit-note-btn" onClick={() => setEditing(m.id)} aria-label={`Edit ${m.title}`}>✏️</button>
          </div>
        ))}
      </div>
    </section>
  );
}

function MomentForm({ moment, year, onSave, onCancel }) {
  const [emoji, setEmoji] = useState(moment?.emoji ?? '✨');
  const [title, setTitle] = useState(moment?.title ?? '');
  const [date, setDate] = useState(moment?.date ?? '');
  const [endDate, setEndDate] = useState(moment?.endDate ?? '');
  const submit = (e) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    onSave({
      emoji: emoji.trim() || '✨', title: title.trim(), year: Number(date.slice(0, 4)),
      date, endDate: endDate > date ? endDate : null,
    });
  };
  return (
    <form className="year-form" onSubmit={submit}>
      <div className="year-form-row">
        <input className="year-form-emoji" type="text" value={emoji} onChange={(e) => setEmoji(e.target.value)} aria-label="Emoji" />
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="What happened" autoFocus />
      </div>
      <div className="year-form-row">
        <label>Date<input type="date" required value={date} min={`${year}-01-01`} max={`${year}-12-31`} onChange={(e) => setDate(e.target.value)} /></label>
        <label>Until<input type="date" value={endDate} min={date || undefined} onChange={(e) => setEndDate(e.target.value)} /></label>
      </div>
      <FormButtons entry={moment} onCancel={onCancel} />
    </form>
  );
}

function FormButtons({ entry, onCancel }) {
  const remove = async () => {
    if (!confirm(`Delete “${entry.title}”?`)) return;
    await db.yearbook.delete(entry.id);
    onCancel();
  };
  return (
    <div className="year-form-row">
      <button type="submit" className="btn-primary">Save</button>
      <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
      {entry && <button type="button" className="year-form-delete" onClick={remove}>Delete</button>}
    </div>
  );
}

// === Where they came from ===
const SHOPS_SHOWN = 6;

function Sources({ sources }) {
  if (sources.length === 0) return null;
  const max = sources[0].count;
  return (
    <section className="year-card">
      <h3>Where they came from</h3>
      <ul className="year-sources">
        {sources.slice(0, SHOPS_SHOWN).map((s) => (
          <li key={s.name}>
            <span>{s.name}</span>
            <b>{s.count}</b>
            <i style={{ width: `${(s.count / max) * 100}%` }} />
          </li>
        ))}
      </ul>
    </section>
  );
}
