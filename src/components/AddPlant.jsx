import { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db.js';

const PLANT_EMOJIS = [
  '🌱', '🌿', '🍀', '🪴', '🌵',
  '🌴', '🌸', '🌻', '🪻',
];

export default function AddPlant({ editId, onDone, onAdded }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [location, setLocation] = useState('');
  const [potSize, setPotSize] = useState('');
  const [soil, setSoil] = useState('');
  const [source, setSource] = useState('');
  const [icon, setIcon] = useState('🌱');
  const [customMode, setCustomMode] = useState(false);
  const [wateringInterval, setWateringInterval] = useState('7');
  const [fertInterval, setFertInterval] = useState('');
  const [rotateInterval, setRotateInterval] = useState('');
  const [pestInterval, setPestInterval] = useState('');

  // Places, mixes and shops already in use, offered as you type so they stay consistent.
  const plants = useLiveQuery(() => db.plants.toArray(), [], []);
  const used = (field) => [...new Set(plants.map((p) => p[field]).filter(Boolean))].sort();

  useEffect(() => {
    if (editId) {
      db.plants.get(editId).then((plant) => {
        if (plant) {
          setName(plant.name);
          setType(plant.type || '');
          setLocation(plant.location || '');
          setPotSize(plant.potSize || '');
          setSoil(plant.soil || '');
          setSource(plant.source || '');
          const loadedIcon = plant.icon || '🌱';
          setIcon(loadedIcon);
          setCustomMode(!PLANT_EMOJIS.includes(loadedIcon));
          setWateringInterval(String(plant.wateringInterval || 7));
          setFertInterval(plant.fertInterval ? String(plant.fertInterval) : '');
          setRotateInterval(plant.rotateInterval ? String(plant.rotateInterval) : '');
          setPestInterval(plant.pestInterval ? String(plant.pestInterval) : '');
        }
      });
    }
  }, [editId]);

  // Optional schedules: blank (or invalid) means "no reminder" → stored as null.
  const parseOptional = (v) => {
    const n = parseInt(v);
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const finalIcon = icon.trim() || '🌱';
    const interval = Math.max(1, parseInt(wateringInterval) || 7);
    const fields = {
      name: trimmed,
      type: type.trim(),
      location: location.trim(),
      potSize: potSize.trim(),
      soil: soil.trim(),
      source: source.trim(),
      icon: finalIcon,
      wateringInterval: interval,
      fertInterval: parseOptional(fertInterval),
      rotateInterval: parseOptional(rotateInterval),
      pestInterval: parseOptional(pestInterval),
    };

    if (editId) {
      await db.plants.update(editId, fields);
      onDone();
    } else {
      onAdded(await db.plants.add({ ...fields, createdAt: new Date().toISOString() }));
    }
  };

  return (
    <div className="add-plant">
      <div className="form-group">
        <label htmlFor="plant-name">Plant Name</label>
        <input
          id="plant-name"
          type="text"
          placeholder="e.g. Monstera, Pothos..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()}
          autoFocus
        />
      </div>

      <div className="form-group">
        <label htmlFor="plant-type">Plant Type</label>
        <input
          id="plant-type"
          type="text"
          placeholder="e.g. Golden Pothos, Snake Plant..."
          value={type}
          onChange={(e) => setType(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()}
        />
      </div>

      <div className="schedule-row">
        <div className="form-group">
          <label htmlFor="plant-location">📍 Location</label>
          <input id="plant-location" type="text" list="used-locations" value={location}
            onChange={(e) => setLocation(e.target.value)} />
        </div>
        <div className="form-group">
          <label htmlFor="plant-pot">🪴 Pot size</label>
          <input id="plant-pot" type="text" value={potSize}
            onChange={(e) => setPotSize(e.target.value)} />
        </div>
      </div>
      <div className="form-group">
        <label htmlFor="plant-soil">🟤 Soil</label>
        <input id="plant-soil" type="text" list="used-soils" value={soil}
          onChange={(e) => setSoil(e.target.value)} />
      </div>
      <div className="form-group">
        <label htmlFor="plant-source">🛍️ Where I got it</label>
        <input id="plant-source" type="text" list="used-sources" value={source}
          onChange={(e) => setSource(e.target.value)} />
      </div>
      <datalist id="used-locations">{used('location').map((v) => <option key={v} value={v} />)}</datalist>
      <datalist id="used-soils">{used('soil').map((v) => <option key={v} value={v} />)}</datalist>
      <datalist id="used-sources">{used('source').map((v) => <option key={v} value={v} />)}</datalist>

      <div className="form-section-label">Care schedule</div>

      <div className="schedule-row">
        <div className="form-group">
          <label htmlFor="watering-interval">💧 Water (days)</label>
          <input
            id="watering-interval"
            type="number"
            min="1"
            max="365"
            value={wateringInterval}
            onChange={(e) => setWateringInterval(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
          />
        </div>

        <div className="form-group">
          <label htmlFor="fert-interval">🧪 Fertilize (days)</label>
          <input
            id="fert-interval"
            type="number"
            min="1"
            max="365"
            placeholder="Off"
            value={fertInterval}
            onChange={(e) => setFertInterval(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
          />
        </div>

        <div className="form-group">
          <label htmlFor="rotate-interval">🔄 Rotate (days)</label>
          <input
            id="rotate-interval"
            type="number"
            min="1"
            max="365"
            placeholder="Off"
            value={rotateInterval}
            onChange={(e) => setRotateInterval(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
          />
        </div>

        <div className="form-group">
          <label htmlFor="pest-interval">🐛 Pest control (days)</label>
          <input
            id="pest-interval"
            type="number"
            min="1"
            max="365"
            placeholder="Off"
            value={pestInterval}
            onChange={(e) => setPestInterval(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
          />
        </div>
      </div>
      <p className="form-hint">Leave fertilize, rotate, or pest control blank for no reminder.</p>

      <div className="form-group">
        <label>Icon</label>
        <div className="emoji-picker">
          {PLANT_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              className={`emoji-btn ${icon === emoji && !customMode ? 'selected' : ''}`}
              onClick={() => { setIcon(emoji); setCustomMode(false); }}
            >
              {emoji}
            </button>
          ))}
          {customMode ? (
            <input
              type="text"
              className="custom-emoji-input"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="😀"
              aria-label="Custom emoji"
              autoFocus
            />
          ) : (
            <button
              type="button"
              className="emoji-btn custom-trigger"
              onClick={() => { setCustomMode(true); setIcon(''); }}
              title="Custom emoji"
              aria-label="Use a custom emoji"
            >
              ⌨️
            </button>
          )}
        </div>
      </div>

      <button className="btn-primary save-btn" onClick={save}>
        {editId ? 'Save Changes' : 'Add Plant'}
      </button>
    </div>
  );
}
