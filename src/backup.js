import { db } from './db.js';

// Everything lives in this browser's storage, which the browser may clear
// unless it has granted persistence. This file covers both halves of that:
// asking for persistence, and knowing how long it has been since a backup.

const LAST_KEY = 'plants.lastBackup';   // ISO date of the last full backup
const CLOCK_KEY = 'plants.backupClock'; // where counting starts before the first one
const LATER_KEY = 'plants.backupLater'; // reminder hidden until this ISO date

const DAY = 86_400_000;
const REMIND_AFTER_DAYS = 14;
const LATER_DAYS = 3;

// Browsers may say no at first and yes later (Chrome decides from how much the
// app is used), so this runs on every launch.
export async function protectStorage() {
  try {
    if (!navigator.storage?.persist) return false;
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    return false;
  }
}

export async function isStorageProtected() {
  try {
    return (await navigator.storage?.persisted?.()) ?? false;
  } catch {
    return false;
  }
}

const read = (key) => {
  try {
    const t = Date.parse(localStorage.getItem(key));
    return Number.isNaN(t) ? null : t;
  } catch {
    return null;
  }
};
const write = (key, ms) => {
  try {
    localStorage.setItem(key, new Date(ms).toISOString());
  } catch { /* storage blocked: the reminder just won't remember */ }
};

export function startBackupClock() {
  if (read(CLOCK_KEY) == null) write(CLOCK_KEY, Date.now());
}

export const lastBackup = () => read(LAST_KEY);
export const markBackedUp = () => write(LAST_KEY, Date.now());
export const remindLater = () => write(LATER_KEY, Date.now() + LATER_DAYS * DAY);

export function backupDue(nowMs) {
  const since = lastBackup() ?? read(CLOCK_KEY);
  if (since == null || nowMs - since < REMIND_AFTER_DAYS * DAY) return false;
  return nowMs >= (read(LATER_KEY) ?? 0);
}

const blobToBase64 = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

// An export that leaves photos behind isn't a full backup, so it only resets
// the reminder when there were no photos to leave.
export async function exportBackup(includePhotos) {
  const [plants, waterings, notes, careGuides, yearbook, rawPhotos] = await Promise.all([
    db.plants.toArray(), db.waterings.toArray(), db.notes.toArray(), db.careGuides.toArray(), db.yearbook.toArray(), db.photos.toArray(),
  ]);
  const photos = includePhotos
    ? await Promise.all(rawPhotos.map(async (p) => ({
        ...p,
        blob: await blobToBase64(p.blob),
        thumbnail: await blobToBase64(p.thumbnail),
      })))
    : [];
  const data = JSON.stringify({ plants, waterings, notes, careGuides, yearbook, photos }, null, 2);
  downloadBlob(
    new Blob([data], { type: 'application/json' }),
    `plant-tracker-backup-${new Date().toLocaleDateString('en-CA')}.json`,
  );
  if (includePhotos || rawPhotos.length === 0) markBackedUp();
}
