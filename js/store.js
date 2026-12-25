// Everything is saved in this browser's IndexedDB. Nothing is sent anywhere.

import { KINDS } from './calc.js';
import { mergeHours } from './hours.js';
import { mergeRecord, mergeSkills } from './record.js';

const DB = 'squared-up', STORES = ['jobs', 'photos', 'matches', 'meta'];
let dbp;

function open() {
  dbp ||= new Promise((ok, no) => {
    const q = indexedDB.open(DB, 1);
    q.onupgradeneeded = () => STORES.forEach((s) => q.result.createObjectStore(s, { keyPath: 'id' }));
    q.onsuccess = () => {
      q.result.onversionchange = () => { q.result.close(); dbp = undefined; };
      q.result.onclose = () => { dbp = undefined; };
      ok(q.result);
    };
    q.onerror = () => { dbp = undefined; no(q.error); };
  });
  return dbp;
}

async function tx(stores, mode, work) {
  const names = [].concat(stores);
  let db = await open(), t;
  try { t = db.transaction(names, mode); } catch { // iPhones can drop the connection in the background
    dbp = undefined;
    db = await open();
    t = db.transaction(names, mode);
  }
  return new Promise((ok, no) => {
    let out;
    t.oncomplete = () => ok(out?.result);
    t.onabort = () => no(t.error || new Error('Could not save'));
    out = work(...names.map((s) => t.objectStore(s)));
  });
}

export const all = (s) => tx(s, 'readonly', (o) => o.getAll());
export const get = (s, id) => tx(s, 'readonly', (o) => o.get(id));
export const put = (s, v) => tx(s, 'readwrite', (o) => { o.put(v); });
export const del = (s, id) => tx(s, 'readwrite', (o) => { o.delete(id); });
export const eraseAll = () => tx(STORES, 'readwrite', (...o) => { o.forEach((s) => s.clear()); });

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/* ---------- photos ---------- */

// Redrawing the photo makes it smaller and also drops the location the camera stored in it.
export async function shrink(file, max = 1600, quality = 0.8) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => { c.toBlob(ok, 'image/jpeg', quality); });
    if (!blob) throw new Error('That photo could not be read.');
    return { data: await blob.arrayBuffer(), w: c.width, h: c.height, type: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ---------- backup ---------- */

export const toB64 = (buf) => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = () => no(r.error);
  r.readAsDataURL(new Blob([buf]));
});
export function fromB64(s) {
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

export async function makeBackup() {
  const [jobs, matches, meta] = await Promise.all([all('jobs'), all('matches'), all('meta')]);
  const parts = [
    `{"app":"squared-up","version":1,"created":${JSON.stringify(new Date().toISOString())},`,
    `"jobs":${JSON.stringify(jobs)},"matches":${JSON.stringify(matches)},"meta":${JSON.stringify(meta.filter((m) => m.id !== 'backup'))},"photos":[`,
  ];
  let photos = 0;
  for (const id of await tx('photos', 'readonly', (o) => o.getAllKeys())) {
    const p = await get('photos', id); // one at a time, to keep memory use low
    if (!p) continue;
    parts.push(`${photos ? ',' : ''}${JSON.stringify({ ...p, data: await toB64(p.data) })}`);
    photos++;
  }
  parts.push(']}');
  return { blob: new Blob(parts, { type: 'application/json' }), jobs: jobs.length, matches: matches.length, photos };
}

const isRec = (x) => x && typeof x === 'object' && !Array.isArray(x) && typeof x.id === 'string' && x.id.length < 200;

export function readBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch { throw new Error('That file is damaged or is not a Squared Up backup. Nothing was changed.'); }
  if (d?.app !== 'squared-up' || !Array.isArray(d.jobs)) throw new Error('That file is not a Squared Up backup. Nothing was changed.');
  if (d.version > 1) throw new Error('That backup came from a newer version of the app. Update the app, then try again.');
  const list = (k) => (Array.isArray(d[k]) ? d[k].filter(isRec) : []);
  const photos = list('photos').filter((p) => typeof p.data === 'string').map((p) => {
    try { return { ...p, type: 'image/jpeg', data: fromB64(p.data) }; } catch { throw new Error('A photo in that backup is damaged. Nothing was changed.'); }
  });
  return {
    created: String(d.created || ''), jobs: list('jobs').map(tidyJob), photos, meta: list('meta'),
    matches: list('matches').filter((m) => m.cfg && Array.isArray(m.events)),
  };
}

// One transaction, so a restore either finishes completely or changes nothing.
// mine is what the phone has now.
export function restore(b, replace, mine) {
  return tx(STORES, 'readwrite', (jobs, photos, matches, meta) => {
    if (replace) [jobs, photos, matches, meta].forEach((s) => s.clear());
    const have = new Map(replace ? [] : mine.jobs.map((j) => [j.id, j]));
    const wanted = new Set();
    for (const j of b.jobs) {
      if (have.has(j.id) && (j.updated || 0) < (have.get(j.id).updated || 0)) continue; // his copy is newer
      jobs.put(j);
      [...j.photos, ...j.rooms.flatMap((r) => r.photos)].forEach((id) => wanted.add(id));
    }
    const lists = tidySite(b.meta.find((m) => m.id === 'site'));
    lists.punch.forEach((x) => x.photos.forEach((id) => wanted.add(id)));
    b.photos.filter((p) => wanted.has(p.id)).forEach((p) => photos.put(p));
    b.matches.forEach((m) => matches.put(m));
    // Old timers are left out. They would all ring at once.
    if (replace) b.meta.filter((m) => m.id !== 'timers').forEach((m) => meta.put(m));
    else {
      const add = (id, put) => { const theirs = b.meta.find((m) => m.id === id); if (theirs) meta.put({ ...put(mine[id], theirs), id }); };
      add('hours', (a, o) => mergeHours(a, tidyHours(o)));
      add('skills', mergeSkills);
      add('site', (a) => mergeSite(tidySite(a), lists));
      add('record', mergeRecord);
      // These are one of a kind, so the backup's is used only where this phone has none yet.
      add('settings', (a, o) => ({ ...a, weekStart: mine.hours.list.length ? a.weekStart : o.weekStart ?? a.weekStart, opening: a.opening && a.opening !== 'day' ? a.opening : o.opening || 'day' }));
      add('kit', (a, o) => (Array.isArray(a.list) ? a : o));
      add('live', (a, o) => (a.cfg || (o.cfg && [...mine.matches, ...b.matches].some((m) => m.date === o.started)) ? a : o)); // that match was finished later
      add('night', (a, o) => (a.names.length || a.rounds.length ? a : o));
      add('tools', (a, o) => ({ ...o, ...a }));
    }
  });
}

/* ---------- job shape ---------- */

const arr = (x) => (Array.isArray(x) ? x.filter((v) => v && typeof v === 'object') : []);
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const ids = (x) => (Array.isArray(x) ? x.filter((p) => typeof p === 'string') : []);
export const STATUSES = [['scheduled', 'Coming up'], ['progress', 'In progress'], ['done', 'Done']];

// Fills in anything missing, so older or hand-edited backups still open.
// Version 1 also kept quotes, prices and payments on a job. Those are left as they are and never shown.
export function tidyJob(j) {
  const x = obj(j.extras), safe = obj(j.safe);
  const s = (k) => String(j[k] ?? '');
  return {
    ...j,
    name: s('name'), address: s('address'), phone: s('phone'), notes: s('notes'), date: s('date'), dateEnd: s('dateEnd'),
    time: s('time'), park: s('park'), lead: s('lead'), leadPhone: s('leadPhone'), public: !!j.public,
    status: STATUSES.some(([k]) => k === j.status) ? j.status : 'scheduled',
    created: Number(j.created) || Date.now(), updated: Number(j.updated) || 0,
    photos: ids(j.photos), areas: arr(j.areas),
    rooms: arr(j.rooms).map((r) => ({ ...r, pieces: arr(r.pieces), doors: arr(r.doors), photos: ids(r.photos) })),
    materials: arr(j.materials).filter((m) => Object.hasOwn(KINDS, m.kind)).map((m) => ({ ...m, under: obj(m.under), adh: obj(m.adh), trans: arr(m.trans) })),
    trims: arr(j.trims).map((t) => ({ ...t, skip: ids(t.skip) })), moisture: arr(j.moisture),
    todo: arr(j.todo), asks: arr(j.asks), got: obj(j.got),
    safe: { ...safe, old: ['yes', 'no'].includes(safe.old) ? safe.old : x.tearOn ? 'yes' : '', ok: !!safe.ok, who: String(safe.who ?? '') },
    extras: { ...x, prep: arr(x.prep) },
  };
}
export const tidySite = (x) => ({ ...obj(x), id: 'site', limits: obj(x?.limits), air: arr(x?.air).filter((e) => typeof e.id === 'string'),
  punch: arr(x?.punch).filter((e) => typeof e.id === 'string').map((e) => ({ ...e, text: String(e.text ?? ''), where: String(e.where ?? ''), jobId: String(e.jobId ?? ''), photos: ids(e.photos) })) });
// Two phones' lists put together. An item that is on both stays as it is here.
const mergeSite = (mine, theirs) => { const both = (k) => [...mine[k], ...theirs[k].filter((e) => !mine[k].some((x) => x.id === e.id))]; return { ...mine, limits: { ...theirs.limits, ...mine.limits }, punch: both('punch'), air: both('air').sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)) }; };
export const tidyHours = (h) => ({ ...obj(h), id: 'hours', list: arr(h?.list).filter((e) => typeof e.id === 'string'), ok: obj(h?.ok) });
