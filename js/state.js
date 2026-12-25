// What is loaded in memory, and saving it as he types.

import { all, del, get, put, shrink, tidyHours, tidyJob, tidySite, uid } from './store.js';
import { CUT_EXTRA } from './calc.js';
import { floorsDown } from './record.js';

const fresh = () => ({
  settings: { id: 'settings', weekStart: 0 },
  hours: { id: 'hours', list: [], ok: {} },
  kit: { id: 'kit', list: null }, // what goes in his bag
  live: { id: 'live', cfg: null, events: [] },
  night: { id: 'night', names: [], courts: 1, rounds: [] }, // the pickleball round robin
  tools: { id: 'tools' }, // what was last typed on the Tools screens
  skills: { id: 'skills', quiz: {} }, // lessons passed
  record: { id: 'record', kept: {}, jobs: {} }, // floors from jobs he deleted
  timers: { id: 'timers', list: [] },
  site: { id: 'site', punch: [], air: [], limits: {} }, // the punch list and the air log
  backup: { id: 'backup', at: 0, changes: 0 },
});
export const S = { jobs: [], matches: [], ...fresh() };

let onError = () => {};
export const whenSaveFails = (fn) => { onError = fn; };

/* The app can be open in two windows. Each one leaves a mark when it saves, and the other reads everything again when it sees a new mark. */
export const MARK = 'squared-up-saved';
let seen = '';
const mark = () => { try { return localStorage.getItem(MARK) || ''; } catch { return ''; } };
export function tellOthers() { try { const m = uid(); localStorage.setItem(MARK, m); seen = m; } catch { /* no way to tell them, so each window keeps to itself */ } }
export async function catchUp() {
  if (mark() === seen) return false;
  if (waiting.size) await flush();
  await load();
  return true;
}

export async function load() {
  seen = mark();
  const [jobs, matches, meta] = await Promise.all([all('jobs'), all('matches'), all('meta')]);
  S.jobs = jobs.map(tidyJob);
  S.matches = matches;
  const start = fresh(); // so nothing from before a restore stays on the screen
  Object.assign(S, start);
  for (const m of meta) if (Object.hasOwn(start, m.id)) S[m.id] = { ...S[m.id], ...m };
  S.hours = tidyHours(S.hours);
  if (!S.skills.quiz || typeof S.skills.quiz !== 'object') S.skills.quiz = {};
  S.site = tidySite(S.site);
  if (!Array.isArray(S.night.names) || !Array.isArray(S.night.rounds)) S.night = fresh().night;
  S.timers.list = Array.isArray(S.timers.list) ? S.timers.list.filter((t) => t?.id && Number.isFinite(t.end)) : [];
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
    if (batch.length) tellOthers();
  } catch (e) {
    for (const [k, v] of batch) if (!waiting.has(k)) waiting.set(k, v);
    onError(e);
  }
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

export function countChange() { S.backup.changes++; save('meta', S.backup); }
export function touch(job) { if (!S.jobs.includes(job)) return; job.updated = Date.now(); save('jobs', job); countChange(); }
export const job = (id) => S.jobs.find((j) => j.id === id);
export const today = () => new Date().toLocaleDateString('en-CA');

// A job that is not on the list yet. The lead is usually the same person as last time, so it is filled in from the newest job that has one.
export function newJob(more = {}) {
  const now = Date.now(), last = S.jobs.filter((x) => x.lead || x.leadPhone).sort((a, b) => b.created - a.created)[0];
  return tidyJob({ id: uid(), type: 'commercial', created: now, updated: now, status: 'scheduled', date: today(), lead: last?.lead, leadPhone: last?.leadPhone, ...more });
}
export function addJob(j) {
  j.created = Date.now();
  S.jobs.push(j);
  touch(j);
  return j;
}

export function newMaterial(kind, info) {
  return {
    id: uid(), kind, name: '', pattern: 'straight', waste: String(info.waste ?? ''), box: info.box ? String(info.box) : '', attic: '',
    rollWid: { ft: String(info.rollFt || 12), in: '', fr: 0 }, rollLen: { ft: '', in: '', fr: 0 }, trim: String(CUT_EXTRA), loss: String(info.loss ?? 0), repeat: '', extra: '', tseam: false,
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
export const reuse = (m) => ({ ...structuredClone(m), id: uid(), trans: [], lot: '' }); // the next order comes from another lot

export function copyRoom(j, r) {
  const c = { ...structuredClone(r), id: uid(), photos: [], stage: '' };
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
  const down = floorsDown(j);
  if (Object.keys(down).length) { S.record.jobs = { ...S.record.jobs, [j.id]: down }; save('meta', S.record); }
  await del('jobs', j.id);
  for (const e of S.hours.list) if (e.jobId === j.id) { e.site = j.name || e.site; save('meta', S.hours); } // the hours worked there stay
  const fixes = S.site.punch.filter((x) => x.jobId === j.id);
  if (fixes.length) { S.site.punch = S.site.punch.filter((x) => x.jobId !== j.id); save('meta', S.site); }
  for (const id of [...j.photos, ...[...j.rooms, ...fixes].flatMap((r) => r.photos)]) await del('photos', id);
  countChange();
}

export async function copyJob(j) {
  const c = tidyJob(structuredClone(j));
  for (const k of ['quote', 'prices', 'payments', 'approvals', 'invoice', 'custom']) delete c[k]; // left over from version 1
  Object.assign(c, { id: uid(), name: `${j.name || 'Job'} (copy)`, status: 'scheduled', date: '', dateEnd: '', created: Date.now(), photos: [], moisture: [], asks: [], got: {}, safe: { old: '', ok: false, who: '' } });
  c.extras.tearOn = false;
  for (const x of [...c.todo, ...c.extras.prep]) x.done = false;
  c.rooms.forEach((r) => { r.photos = []; r.stage = ''; });
  c.materials.forEach((m) => { m.lot = ''; });
  S.jobs.push(c);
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
// kept() runs after each one, so the photos already in are safe if he leaves, the phone fills up or the app closes.
export async function addPhotos(files, list, kept) {
  let bad = 0;
  for (const file of files) {
    let p;
    try { p = await shrink(file); } catch { bad++; continue; }
    const id = uid();
    await put('photos', { id, created: Date.now(), ...p });
    list.push(id);
    kept();
  }
  return bad;
}
export async function removePhoto(id, list) {
  const i = list.indexOf(id);
  if (i >= 0) list.splice(i, 1);
  await del('photos', id);
}
