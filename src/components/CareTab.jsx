import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';

// The Care half of a plant's page: where it lives, plus its care guide. A guide
// belongs to a type and is shared by every plant that points at it (guideId);
// careNote is this plant's own.

const TOPICS = [
  ['light', '☀️', 'Light'],
  ['water', '💧', 'Water'],
  ['soil', '🟤', 'Soil'],
];

// One source per line, optionally named: "light https://example.com/page".
function parseSources(text) {
  return (text || '').split('\n').flatMap((line) => {
    const url = line.match(/https?:\/\/\S+/)?.[0];
    if (!url) return [];
    try {
      const site = new URL(url).hostname.replace(/^www\./, '');
      return [{ url, label: line.replace(url, '').trim() || site, site }];
    } catch {
      return [];
    }
  });
}

export default function CareTab({ plant }) {
  const [editing, setEditing] = useState(false);
  const guides = useLiveQuery(() => db.careGuides.orderBy('name').toArray());
  const plants = useLiveQuery(() => db.plants.toArray());
  if (!guides || !plants) return null;

  const guide = guides.find((g) => g.id === plant.guideId);
  const setup = [
    ['📍', 'Location', plant.location],
    ['🪴', 'Pot size', plant.potSize],
    ['🟤', 'Soil', plant.soil],
  ].filter(([, , value]) => value);

  return (
    <>
      {setup.length > 0 && (
        <dl className="care-schedule plant-setup">
          {setup.map(([icon, label, value]) => (
            <div key={label} className="sched-row">
              <span className="sched-icon">{icon}</span>
              <dt className="sched-label">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {editing ? (
        <GuideForm plant={plant} plants={plants} guides={guides} onDone={() => setEditing(false)} />
      ) : guide || plant.careNote ? (
        <GuideCard plant={plant} guide={guide} onEdit={() => setEditing(true)} />
      ) : (
        <div className="care-schedule guide-empty">
          <p>No care guide yet.</p>
          <button className="btn-secondary" onClick={() => setEditing(true)}>Add guide</button>
        </div>
      )}
    </>
  );
}

function GuideCard({ plant, guide, onEdit }) {
  const sources = parseSources(guide?.sources);
  const sites = [...new Set(sources.map((s) => s.site))];
  return (
    <div className="care-schedule guide-card">
      <div className="guide-head">
        <h3>{guide ? guide.name : 'Care guide'}</h3>
        <button className="guide-edit" onClick={onEdit}>Edit</button>
      </div>
      {guide && TOPICS.filter(([key]) => guide[key]).map(([key, icon, label]) => (
        <section key={key} className="guide-topic">
          <h4>{icon} {label}</h4>
          <p>{guide[key]}</p>
        </section>
      ))}
      {plant.careNote && <p className="guide-note"><b>{plant.name}:</b> {plant.careNote}</p>}
      {sites.map((site) => (
        <p key={site} className="guide-sources">
          {site}:{' '}
          {sources.filter((s) => s.site === site).map((s, i) => (
            <span key={s.url}>
              {i > 0 && ', '}
              <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label === site ? 'page' : s.label}</a>
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}

const BLANK = { name: '', light: '', water: '', soil: '', sources: '' };
const pick = (g) => Object.fromEntries(Object.keys(BLANK).map((k) => [k, g?.[k] || '']));

function GuideForm({ plant, plants, guides, onDone }) {
  // An untyped or new plant starts from a guide whose name matches its type.
  const start = guides.find((g) => g.id === plant.guideId)
    || guides.find((g) => plant.type && g.name.toLowerCase() === plant.type.toLowerCase());
  const [guideId, setGuideId] = useState(start?.id ?? null);
  const [fields, setFields] = useState(() => (start ? pick(start) : { ...BLANK, name: plant.type || '' }));
  const [note, setNote] = useState(plant.careNote || '');

  const choose = (value) => {
    const next = guides.find((g) => String(g.id) === value);
    setGuideId(next?.id ?? null);
    setFields(next ? pick(next) : { ...BLANK, name: plant.type || '' });
  };
  const change = (key) => (e) => setFields({ ...fields, [key]: e.target.value });
  const sharedWith = guideId == null ? [] : plants.filter((p) => p.guideId === guideId && p.id !== plant.id);

  const save = async () => {
    const clean = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.trim()]));
    const hasGuide = clean.light || clean.water || clean.soil || clean.sources;
    await db.transaction('rw', db.careGuides, db.plants, async () => {
      let id = guideId;
      if (hasGuide) {
        const row = { ...clean, name: clean.name || plant.type || plant.name };
        if (id == null) id = await db.careGuides.add(row);
        else await db.careGuides.update(id, row);
      }
      await db.plants.update(plant.id, { guideId: hasGuide ? id : null, careNote: note.trim() });
    });
    onDone();
  };

  const area = (key, label, rows = 3) => (
    <div className="form-group">
      <label htmlFor={`guide-${key}`}>{label}</label>
      <textarea id={`guide-${key}`} rows={rows} value={fields[key]} onChange={change(key)} />
    </div>
  );

  return (
    <div className="guide-form">
      {guides.length > 0 && (
        <div className="form-group">
          <label htmlFor="guide-pick">Guide</label>
          <select id="guide-pick" value={guideId ?? ''} onChange={(e) => choose(e.target.value)}>
            <option value="">New guide</option>
            {guides.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          {sharedWith.length > 0 && (
            <p className="guide-shared">Shared with {sharedWith.map((p) => p.name).join(', ')}</p>
          )}
        </div>
      )}
      <div className="form-group">
        <label htmlFor="guide-name">Guide name</label>
        <input id="guide-name" type="text" value={fields.name} onChange={change('name')} />
      </div>
      {area('light', '☀️ Light')}
      {area('water', '💧 Water')}
      {area('soil', '🟤 Soil', 2)}
      {area('sources', 'Source links, one per line')}
      <div className="form-group">
        <label htmlFor="guide-note">Just for {plant.name}</label>
        <textarea id="guide-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="guide-actions">
        <button className="btn-primary" onClick={save}>Save</button>
        <button className="btn-secondary" onClick={onDone}>Cancel</button>
      </div>
    </div>
  );
}
