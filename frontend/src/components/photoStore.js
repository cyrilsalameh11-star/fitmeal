// Progress photos, kept on this device only, in IndexedDB (never in the phone's gallery and
// never on the server: they are body photos).
//
// They used to be saved as text in localStorage, which holds only ~5 MB and is shared with the
// calorie log: a photo a day would have filled it within weeks and then blocked calorie saves
// too. IndexedDB stores the images as files and has room for years of daily photos.

const DB_NAME = 'fitmeal_progress';
const STORE = 'photos';
const LEGACY_KEY = 'fitmeal_progress_photos';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, action) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = action(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(req?.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

// Newest first: { id, date: 'YYYY-MM-DD', blob }
export async function listPhotos() {
  const all = (await run('readonly', (s) => s.getAll())) || [];
  return all.sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
}

export function addPhoto(photo) {
  return run('readwrite', (s) => s.put(photo));
}

export function removePhoto(id) {
  return run('readwrite', (s) => s.delete(id));
}

// Asks the browser not to clear these files when space runs low (granted silently or not).
export function keepPhotos() {
  try { navigator.storage?.persist?.(); } catch { /* not supported */ }
}

// One-time move of the photos saved by the old version. The old copy is only removed once every
// photo is safely stored, so an error leaves nothing lost.
export async function migrateLegacyPhotos() {
  let legacy;
  try { legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || '[]'); } catch { legacy = []; }
  if (!Array.isArray(legacy) || legacy.length === 0) return;
  for (const p of legacy) {
    if (!p?.dataUrl) continue;
    const blob = await (await fetch(p.dataUrl)).blob();
    await addPhoto({ id: String(p.id), date: p.date, blob });
  }
  localStorage.removeItem(LEGACY_KEY);
}
