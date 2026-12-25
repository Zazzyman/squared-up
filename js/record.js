// How far along things are: rooms, whole jobs, lessons, and everything he has worked on so far. Pure functions.

import { roomGeo } from './calc.js';
import { shiftMinutes } from './hours.js';

/* ---------- rooms and jobs ---------- */

export const STAGES = [['', 'Not started'], ['prep', 'Floor ready'], ['down', 'Floor down'], ['done', 'All done']];
const LAST = STAGES.length - 1;
export const stageNo = (r) => Math.max(0, STAGES.findIndex(([k]) => k === (r.stage || '')));
export const stageName = (r) => STAGES[stageNo(r)][1];
export const nextStage = (r) => STAGES[(stageNo(r) + 1) % STAGES.length][0];
export const isDown = (r) => stageNo(r) >= 2;

// Bigger rooms count for more. Rooms with no size yet do not count until they have one.
export function jobProgress(j) {
  let area = 0, moved = 0, down = 0;
  const rooms = j.rooms.length, finished = j.rooms.filter((r) => stageNo(r) === LAST).length;
  for (const r of j.rooms) {
    const { sqft } = roomGeo(r);
    area += sqft;
    moved += (sqft * stageNo(r)) / LAST;
    if (isDown(r)) down += sqft;
  }
  return { rooms, finished, area, down, share: area ? moved / area : 0, laid: area ? down / area : 0, started: j.rooms.some((r) => stageNo(r) > 0) };
}

/* ---------- his own record ---------- */

// What he can tick when he finishes a day.
export const DID = [['carpetTile', 'Carpet tile'], ['vct', 'VCT'], ['lvt', 'LVT or LVP'], ['rolls', 'Carpet or sheet rolls'], ['tile', 'Ceramic tile'], ['wood', 'Hardwood or laminate'], ['cove', 'Cove base'], ['prep', 'Floor prep'], ['tear', 'Tear-out'], ['move', 'Moved material'], ['clean', 'Clean up']];

export function floorsDown(j) {
  const out = {};
  for (const r of j.rooms) if (isDown(r)) { const k = j.materials.find((m) => m.id === r.matId)?.kind || 'other', { sqft } = roomGeo(r); if (sqft) out[k] = (out[k] || 0) + sqft; }
  return out;
}
export const addUp = (a = {}, b = {}) => { const out = { ...a }; for (const [k, v] of Object.entries(b)) if (Number.isFinite(v)) out[k] = (out[k] || 0) + v; return out; };

// The floors from jobs he deleted, so clearing out old jobs does not shrink his record. They are kept by job, so one that comes back from a backup is not counted twice.
// rec.kept is a single total from before version 3.5.
export const keptFloors = (rec, jobs) => Object.entries(rec?.jobs || {}).reduce((t, [id, f]) => (jobs.some((j) => j.id === id) ? t : addUp(t, f)), addUp({}, rec?.kept));
export function mergeRecord(a, b) {
  const kept = { ...a?.kept };
  for (const [k, v] of Object.entries(b?.kept || {})) if (Number.isFinite(v)) kept[k] = Math.max(kept[k] || 0, v); // mostly the same floors, so they are not added together
  return { ...b, ...a, id: 'record', kept, jobs: { ...b?.jobs, ...a?.jobs } };
}

export function record(jobs, shifts, kept = {}) {
  const floors = jobs.reduce((t, j) => addUp(t, floorsDown(j)), addUp({}, kept));
  const done = shifts.filter((e) => e.date && shiftMinutes(e) > 0), did = {};
  for (const [k] of DID) { const days = new Set(done.filter((e) => Array.isArray(e.did) && e.did.includes(k)).map((e) => e.date)).size; if (days) did[k] = days; }
  const names = new Map(jobs.map((j) => [j.id, j.name])); // the name the job has now, so renaming it does not make a second site
  return {
    floors, sqft: Object.values(floors).reduce((a, b) => a + b, 0), did,
    minutes: done.reduce((t, e) => t + shiftMinutes(e), 0), days: new Set(done.map((e) => e.date)).size,
    sites: new Set(done.map((e) => (names.get(e.jobId) || e.site || '').trim().toLowerCase() || e.jobId).filter(Boolean)).size,
  };
}

/* ---------- lessons ---------- */

// The lessons that each earn a tile on the Learn floor.
export const LESSONS = ['old-floor', 'dust', 'gym', 'lifting', 'gear', 'prep', 'carpet-tile', 'vct', 'lvt', 'rolls', 'cove', 'patterns', 'lay', 'tape', 'words', 'new-jersey'];
export const passMark = (of) => Math.max(1, of - 1); // one miss is fine
export const passed = (skills, id) => { const q = skills.quiz?.[id]; return !!q && q.best >= passMark(q.of); };
export function keepScore(skills, id, right, of, at) {
  const was = skills.quiz[id], better = !was || right / of >= was.best / was.of;
  skills.quiz[id] = better ? { best: right, of, at } : was;
  return passed(skills, id);
}
export function mergeSkills(a, b) {
  const quiz = { ...a?.quiz };
  for (const [id, q] of Object.entries(b?.quiz || {})) if (q && Number(q.of) > 0 && (!quiz[id] || q.best / q.of > quiz[id].best / quiz[id].of)) quiz[id] = q;
  return { ...b, ...a, id: 'skills', quiz };
}

/* ---------- today ---------- */

const lastDay = (j) => (j.dateEnd > j.date ? j.dateEnd : j.date);
const open = (j) => j.status !== 'done';
// The job he is on today, and the next one coming up.
export function todaysJobs(jobs, iso) {
  const on = jobs.filter((j) => open(j) && j.date && j.date <= iso && lastDay(j) >= iso).sort((a, b) => (b.status === 'progress') - (a.status === 'progress') || (a.time || '99').localeCompare(b.time || '99') || b.updated - a.updated);
  const going = jobs.filter((j) => j.status === 'progress' && !on.includes(j) && !(j.date > iso)).sort((a, b) => b.updated - a.updated);
  const next = jobs.filter((j) => open(j) && j.date > iso).sort((a, b) => a.date.localeCompare(b.date) || (a.time || '99').localeCompare(b.time || '99'))[0] || null;
  return { now: on[0] || going[0] || null, more: [...on, ...going].slice(1), next };
}
