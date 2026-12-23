// What is loaded in memory, and saving it as he types.

import { all, del, get, put, shrink, tidyJob, uid } from './store.js';
import { defaultTrim } from './calc.js';

export const S = {
  jobs: [], matches: [],
  settings: { id: 'settings', biz: {}, next: 1 },
  book: { id: 'book', prices: {} },
  live: { id: 'live', cfg: null, events: [] },
  tools: { id: 'tools' }, // what was last typed on the Tools screens
  backup: { id: 'backup', at: 0, changes: 0 },
};

let onError = () => {};
export const whenSaveFails = (fn) => { onError = fn; };

export async function load() {
  const [jobs, matches, meta] = await Promise.all([all('jobs'), all('matches'), all('meta')]);
  S.jobs = jobs.map(tidyJob);
  S.matches = matches;
  for (const m of meta) if (['settings', 'book', 'live', 'backup', 'tools'].includes(m.id)) S[m.id] = { ...S[m.id], ...m };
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

// Flooring he has set up on earlier jobs, newest first, so box sizes and coverage are typed once.
export function usedBefore(j, limit = 6) {
  const seen = new Set(j.materials.map((m) => `${m.kind}/${m.name}/${m.box}`)), out = [];
  for (const other of S.jobs.filter((x) => x !== j).sort((a, b) => b.updated - a.updated)) {
    for (const m of other.materials) {
      const k = `${m.kind}/${m.name}/${m.box}`;
      if (!m.name || seen.has(k)) continue;
      seen.add(k);
      out.push(m);
      if (out.length >= limit) return out;
    }
  }
  return out;
}
export const reuse = (m) => ({ ...structuredClone(m), id: uid(), trans: [] });

export function copyRoom(j, r) {
  const c = { ...structuredClone(r), id: uid(), photos: [] };
  const [, base, no] = (r.name || (r.kind === 'stairs' ? 'Stairs' : 'Room')).match(/^(.*?)(?: (\d+))?$/s);
  const used = new Set(j.rooms.map((x) => x.name));
  let i = no ? Number(no) + 1 : 2; // Room 101 is followed by Room 102
  while (used.has(`${base} ${i}`)) i++;
  c.name = `${base} ${i}`;
  j.rooms.splice(j.rooms.indexOf(r) + 1, 0, c);
  for (const t of j.trims) if (t.skip.includes(r.id)) t.skip.push(c.id);
  return c;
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
  Object.assign(c, { id: uid(), name: `${j.name || 'Job'} (copy)`, status: 'quoted', date: '', dateEnd: '', created: Date.now(), photos: [], moisture: [], got: {}, payments: [], approvals: [], invoice: {} });
  c.todo.forEach((t) => { t.done = false; });
  c.custom = c.custom.filter((x) => !x.change); // changes belong to the job they were agreed on
  c.rooms.forEach((r) => { r.photos = []; });
  c.quote = { ...c.quote, number: String(st.next || 1), date: today(), sent: '' };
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
export async function photoFile(id, name) {
  const p = await get('photos', id);
  return p && new File([p.data], name, { type: 'image/jpeg' });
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
