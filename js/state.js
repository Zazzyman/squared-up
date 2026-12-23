// What is loaded in memory, and saving it as he types.

import { all, del, get, put, shrink, tidyJob, uid } from './store.js';
import { defaultTrim } from './calc.js';

export const S = {
  jobs: [], matches: [],
  settings: { id: 'settings', biz: {}, next: 1 },
  book: { id: 'book', prices: {} },
  live: { id: 'live', cfg: null, events: [] },
  backup: { id: 'backup', at: 0, changes: 0 },
};

let onError = () => {};
export const whenSaveFails = (fn) => { onError = fn; };

export async function load() {
  const [jobs, matches, meta] = await Promise.all([all('jobs'), all('matches'), all('meta')]);
  S.jobs = jobs.map(tidyJob);
  S.matches = matches;
  for (const m of meta) if (['settings', 'book', 'live', 'backup'].includes(m.id)) S[m.id] = { ...S[m.id], ...m };
  S.settings.biz ||= {};
  S.book.prices ||= {};
}

const waiting = new Map();
let timer;
export function save(store, value) {
  waiting.set(`${store}/${value.id}`, [store, value]);
  clearTimeout(timer);
  timer = setTimeout(flush, 250);
}
export async function flush() {
  clearTimeout(timer);
  const batch = [...waiting];
  waiting.clear();
  try {
    await Promise.all(batch.map(([, [store, value]]) => put(store, value)));
  } catch (e) {
    for (const [k, v] of batch) if (!waiting.has(k)) waiting.set(k, v);
    onError(e);
  }
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

export function countChange() { S.backup.changes++; save('meta', S.backup); }
export function touch(job) { job.updated = Date.now(); save('jobs', job); countChange(); }
export const job = (id) => S.jobs.find((j) => j.id === id);
export const today = () => new Date().toLocaleDateString('en-CA');

export function createJob(type) {
  const st = S.settings, now = Date.now();
  const j = tidyJob({
    id: uid(), type, created: now, updated: now,
    trims: type === 'commercial' ? [{ id: uid(), name: 'Cove base', waste: '10', pack: '120', tube: '50', manual: '' }] : [],
    quote: {
      number: String(st.next || 1), date: today(), valid: st.valid || '', markup: st.markup || '', markupOn: st.markupOn || 'mat',
      tax: st.tax || '', taxOn: st.taxOn || 'mat', dep: st.dep || '', depMode: 'pct', scope: '', terms: st.terms || '', detail: 'lines', showRooms: false,
    },
  });
  st.next = (Number(st.next) || 1) + 1;
  S.jobs.push(j);
  save('meta', st);
  touch(j);
  return j;
}

export function newMaterial(kind, info, type) {
  return {
    id: uid(), kind, name: '', pattern: 'straight', waste: String(info.waste ?? ''), box: info.box ? String(info.box) : '', attic: '',
    rollWid: { ft: String(info.rollFt || 12), in: '', fr: 0 }, rollLen: { ft: '', in: '', fr: 0 }, trim: String(defaultTrim(type)), loss: String(info.loss ?? 0), repeat: '', extra: '', tseam: false,
    under: { on: false, name: '', cover: '', waste: '10' }, adh: { on: false, name: '', rate: '', unit: 'gallon', size: '' },
    trans: [], stick: { ft: '', in: '', fr: 0 },
  };
}

export async function removeJob(j) {
  S.jobs = S.jobs.filter((x) => x !== j);
  waiting.delete(`jobs/${j.id}`);
  await del('jobs', j.id);
  for (const id of [...j.photos, ...j.rooms.flatMap((r) => r.photos)]) await del('photos', id);
  countChange();
}

export async function copyJob(j) {
  const c = tidyJob(structuredClone(j));
  const st = S.settings;
  Object.assign(c, { id: uid(), name: `${j.name || 'Job'} (copy)`, status: 'quoted', date: '', created: Date.now(), photos: [], moisture: [] });
  c.rooms.forEach((r) => { r.photos = []; });
  c.quote = { ...c.quote, number: String(st.next || 1), date: today() };
  st.next = (Number(st.next) || 1) + 1;
  S.jobs.push(c);
  save('meta', st);
  touch(c);
  return c;
}

/* ---------- photos ---------- */

const urls = new Map();
export async function photoUrl(id) {
  if (!urls.has(id)) {
    const p = await get('photos', id);
    if (!p) return null;
    urls.set(id, URL.createObjectURL(new Blob([p.data], { type: 'image/jpeg' })));
  }
  return urls.get(id);
}
export function forgetPhotoUrls() { urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); }
export async function addPhotos(files, list) {
  let bad = 0;
  for (const file of files) {
    let p;
    try { p = await shrink(file); } catch { bad++; continue; }
    const id = uid();
    await put('photos', { id, created: Date.now(), ...p });
    list.push(id);
  }
  return bad;
}
export async function removePhoto(id, list) {
  const i = list.indexOf(id);
  if (i >= 0) list.splice(i, 1);
  await del('photos', id);
}
