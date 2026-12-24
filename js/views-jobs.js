// The job list, one job's details, and measuring.

import { dim, ftIn, inches, jobTotals, num, roomGeo } from './calc.js';
import { hm, shiftMinutes } from './hours.js';
import { floorDown, roomScene, swatch } from './scenes.js';
import { STAGES, jobProgress, nextStage, stageName, stageNo } from './record.js';
import { roomSketch, roomThumb } from './sketch.js';
import { S, copyJob, copyRoom, createJob, removeJob, removePhoto, today } from './state.js';
import { STATUSES, uid } from './store.js';
import { ask, btn, card, changed, checklist, dims, dropBtn, field, fill, fold, h, hero, handPhotos, icon, iconBtn, live, msg, n, nav, note, numInput, number, photoGrid, pickList, picker, redraw, s, seg, tape, text, toast, toggle } from './ui.js';
import { clockButton } from './views-hours.js';
import { sendAsks } from './views-send.js';
import { backupNudge, installCard } from './views-settings.js';
import { clock, roomLabel, roomSize, shortDate } from './words.js';

const statusName = (k) => STATUSES.find(([a]) => a === k)[1];
export const dayName = (iso) => {
  const t = new Date();
  if (iso === today()) return 'Today';
  t.setDate(t.getDate() + 1);
  return iso === t.toLocaleDateString('en-CA') ? 'Tomorrow' : shortDate(iso);
};
const lastDay = (j) => (j.dateEnd > j.date ? j.dateEnd : j.date);
const booked = (j) => j.date && j.status !== 'done';
export const blocked = (j) => j.safe.old === 'yes' && !j.safe.ok; // an old floor nobody has cleared yet

/* ---------- list ---------- */

const list = { filter: '', q: '' };

// What the floor in the pictures is made of: whatever covers the most area on this job.
export function floorOf(j) {
  const by = {};
  for (const r of j.rooms) { const k = j.materials.find((m) => m.id === r.matId)?.kind; if (k) by[k] = (by[k] || 0) + roomGeo(r).sqft; }
  return Object.entries(by).sort((x, y) => y[1] - x[1])[0]?.[0] || j.materials[0]?.kind || 'prep';
}
// Plays when the last bare room on a job goes down. was is how the job stood before the tap.
function lastRoom(j, was) {
  const p = jobProgress(j);
  if (p.area > 0 && p.laid >= 1 && was.laid < 1) floorDown(floorOf(j), Math.round(p.area), j.name || 'this job');
}
const percent = (x) => `${x > 0 && x < 0.01 ? 1 : x < 1 ? Math.min(99, Math.round(x * 100)) : 100}%`;

export function jobRow(j) {
  const t = jobTotals(j), left = j.todo.filter((x) => !x.done).length, asks = j.asks.filter((x) => !x.done).length, live = j.status !== 'done', p = jobProgress(j);
  const late = j.status === 'scheduled' && j.date && j.date < today();
  const when = booked(j) && (late ? `${shortDate(j.date)} has passed` : j.status === 'progress' && j.dateEnd ? `To ${shortDate(j.dateEnd)}` : `${dayName(j.date)}${j.time ? `, ${clock(j.time)}` : ''}${j.dateEnd > j.date ? ` to ${shortDate(j.dateEnd)}` : ''}`);
  return h('a', { class: 'tap', href: `#/job/${j.id}` }, swatch(floorOf(j), 2, 2),
    h('span', { class: 'grow' }, h('b', {}, j.name || 'Untitled job'), j.address && h('span', { class: 'sub' }, j.address),
      h('span', { class: 'tags' }, h('span', { class: `tag ${j.status}` }, statusName(j.status)), when && h('span', { class: `tag ${late ? 'fail' : ''}` }, when),
        live && blocked(j) && h('span', { class: 'tag fail' }, 'Old floor, do not touch'), live && left > 0 && h('span', { class: 'tag' }, `${left} to do`), live && asks > 0 && h('span', { class: 'tag' }, `${asks} to ask`)),
      p.started && [fill(p.share, p.share >= 1 ? 'full' : ''), h('span', { class: 'sr' }, `${percent(p.share)} done`)]),
    t.sqft > 0 && h('span', { class: 'big' }, n(t.sqft, 0), h('small', {}, 'sq ft')));
}
const digits = (p) => p.replace(/[^\d+*#,]/g, '');
const mapLink = (j) => j.address.trim() && h('a', { class: 'btn', href: `https://maps.apple.com/?q=${encodeURIComponent(j.address.trim())}`, target: '_blank', rel: 'noopener noreferrer' }, icon('pin'), 'Directions');
const callLinks = (j) => digits(j.leadPhone) && [h('a', { class: 'btn', href: `tel:${digits(j.leadPhone)}` }, icon('phone'), `Call ${j.lead.trim().split(/\s+/)[0] || 'lead'}`), h('a', { class: 'btn', href: `sms:${digits(j.leadPhone)}` }, icon('chat'), 'Text')];
// Directions, call and text, right where a thumb finds them.
export function reach(j) {
  const list = [mapLink(j), callLinks(j)].flat().filter(Boolean);
  if (!list.length) return j.park ? card(null, h('p', {}, j.park)) : null;
  if (list.length % 2) list[0].classList.add('span');
  return card(null, j.park && h('p', {}, j.park), h('div', { class: 'two' }, list));
}
const GROUPS = [['progress', 'Working on'], ['scheduled', 'Coming up'], ['done', 'Done']];
const newest = (a, b) => b.updated - a.updated;
const soonest = (a, b) => (a.date || '9').localeCompare(b.date || '9') || newest(a, b);

export function viewJobs() {
  const show = () => {
    const words = list.q.trim().toLowerCase();
    const found = S.jobs.filter((j) => (!list.filter || j.status === list.filter) && (!words || `${j.name} ${j.address} ${j.lead} ${j.park} ${j.notes}`.toLowerCase().includes(words)))
      .sort(list.filter === 'scheduled' ? soonest : newest);
    if (!S.jobs.length) return h('div', { class: 'empty' }, h('b', {}, 'No jobs yet'), 'Tap New job and type the site name. Add its rooms, and the floor up top fills in as they go down.');
    if (!found.length) return h('div', { class: 'empty' }, h('b', {}, 'Nothing matches'), 'Try another word or tap All.');
    if (list.filter || words) return h('div', { class: 'stack' }, found.map(jobRow));
    const parts = GROUPS.map(([k, title]) => [title, found.filter((j) => j.status === k).sort(k === 'scheduled' ? soonest : newest)]).filter(([, l]) => l.length);
    return parts.map(([title, l]) => [parts.length > 1 && h('h2', { class: 'sect' }, title), h('div', { class: 'stack' }, l.map(jobRow))]).flat().filter(Boolean);
  };
  const box = h('div', { class: 'group' }, show());
  const again = () => box.replaceChildren(...[show()].flat());
  const chips = h('div', { class: 'chips scroll', role: 'group', 'aria-label': 'Show jobs' }, [['', 'All'], ...STATUSES].map(([k, t]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(list.filter === k), onclick: (e) => {
    list.filter = k;
    chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
    again();
  } }, `${t} ${k ? S.jobs.filter((j) => j.status === k).length : S.jobs.length}`)));
  const going = S.jobs.filter((j) => j.status === 'progress').sort(newest), lead = going[0], coming = S.jobs.filter((j) => j.status === 'scheduled').length, p = lead && jobProgress(lead);
  return {
    title: 'Jobs',
    body: [
      hero(lead ? `${going.length} going` : coming ? `${coming} coming up` : S.jobs.length ? 'All caught up' : 'Nothing yet', lead && [`${lead.name || 'Untitled job'}${p.laid ? `, ${percent(p.laid)} of the floor is down.` : ', no floor down yet.'}`], roomScene(lead ? floorOf(lead) : 'carpetTile', lead ? p.laid : 0.4)),
      S.jobs.length > 4 && h('input', { type: 'search', placeholder: 'Find a job', 'aria-label': 'Find a job', value: list.q, oninput: (e) => { list.q = e.target.value; again(); } }),
      S.jobs.length > 1 && chips, box],
    action: [btn('New job', () => nav.go(`#/job/${createJob().id}`), 'main', 'plus')],
  };
}

/* ---------- one job ---------- */

// Tap the right side to move a room along. It goes round again after All done.
function stageRow(j, r, link) {
  const no = stageNo(r), g = roomGeo(r);
  return h('div', { class: 'stage' }, link,
    h('button', { type: 'button', 'aria-label': `${roomLabel(r)}: ${stageName(r)}. Tap to change it to ${STAGES.find(([k]) => k === nextStage(r))[1]}.`, onclick: () => {
      const was = r.stage || '', before = jobProgress(j);
      r.stage = nextStage(r);
      if (j.status === 'scheduled' && r.stage) j.status = 'progress';
      redraw();
      lastRoom(j, before);
      toast(`${roomLabel(r)}: ${stageName(r)}`, 'Undo', () => { r.stage = was; redraw(); });
    } }, h('span', { class: `steps ${no === 3 ? 'all' : ''}`, 'aria-hidden': 'true' }, [1, 2, 3].map((k) => h('i', { class: no >= k ? 'on' : '' }))), stageName(r), !g.area && h('span', { class: 'sr' }, 'No size yet')));
}

export function viewJob(j) {
  const mine = S.hours.list.filter((e) => e.jobId === j.id).reduce((t, e) => t + shiftMinutes(e), 0), p = jobProgress(j), asks = j.asks.filter((x) => !x.done).length, left = j.todo.filter((x) => !x.done).length, photos = j.photos.length;
  const when = j.date ? `${dayName(j.date)}${j.time ? `, ${clock(j.time)}` : ''}${j.dateEnd > j.date ? ` to ${shortDate(j.dateEnd)}` : ''}` : '';
  const big = p.area ? (p.laid >= 1 ? 'Floor is down' : p.laid ? `${percent(p.laid)} down` : p.started ? 'Getting ready' : 'Bare floor') : 'New job';
  return {
    title: j.name || 'New job',
    body: [
      hero(big, [[statusName(j.status), when].filter(Boolean).join('. ')], roomScene(floorOf(j), p.laid)),
      blocked(j) && h('a', { class: 'msg bad', href: `#/job/${j.id}/checks` }, 'Old floor here. Do not cut, sand, scrape or sweep it until your lead says it was tested.'),
      reach(j),
      j.rooms.length > 0 && [h('h2', { class: 'sect' }, 'Rooms', h('small', {}, `${p.finished} of ${p.rooms} finished`)), note('Tap the right side of a room each time it moves along.'),
        h('div', { class: 'stack' }, j.rooms.map((r) => stageRow(j, r, h('a', { class: 'tap', href: `#/job/${j.id}/measure/${r.id}` }, h('span', { class: 'grow' }, h('b', {}, roomLabel(r)), h('span', { class: 'sub' }, roomGeo(r).area ? `${n(roomGeo(r).sqft, 0)} sq ft` : 'Needs measurements'))))))],
      fold('The site', [j.address, j.public && 'Public job'].filter(Boolean).join('. ') || 'Name, address, parking', !j.name,
        text(j, 'name', 'Site name', { caps: 'words', ph: 'School, store or building' }),
        text(j, 'address', 'Address', { caps: 'words' }),
        text(j, 'park', 'Where to park and check in', { ph: 'Loading dock, ask for security' }),
        live(() => { const m = mapLink(j); if (m) m.classList.add('wide'); return m; }),
        toggle(j, 'public', 'Public job', 'A school, town or state building. Overtime can work differently.')),
      fold('Your lead', [j.lead, j.leadPhone].filter(Boolean).join(', ') || 'Name and phone', !j.name && !j.lead, h('div', { class: 'two' }, text(j, 'lead', 'Name', { caps: 'words' }), text(j, 'leadPhone', 'Phone', { type: 'tel' })), live(() => { const l = callLinks(j); return l && h('div', { class: 'two' }, l); })),
      fold('When', when || 'Days and start time', !j.date, seg('', STATUSES, j.status, (v) => { j.status = v; redraw(); }),
        h('div', { class: 'two' }, picker(j, 'date', 'First day', 'date'), picker(j, 'dateEnd', 'Last day', 'date'), picker(j, 'time', 'Be there at', 'time')),
        live(() => {
          if (!booked(j)) return null;
          if (j.dateEnd && j.dateEnd < j.date) return msg('warn', 'The last day is before the first day.');
          const same = S.jobs.filter((x) => x !== j && booked(x) && x.date <= lastDay(j) && lastDay(x) >= j.date);
          return same.length > 0 && msg('warn', `Also on those days: ${same.map((x) => x.name || 'Untitled job').join(', ')}.`);
        })),
      fold('Ask your lead', asks ? `${asks} to ask` : j.asks.length ? 'All answered' : 'Save up your questions', asks > 0, checklist(j, 'asks', { id: 'ask', label: 'A question', ph: 'Something to ask', open: [!j.asks.length && note('Write questions down as they come up and ask them together. Tick one off when you have the answer.')], more: ASKS.map((t) => ({ text: t })) }),
        j.asks.some((x) => !x.done) && btn('Send these questions', () => sendAsks(j), 'quiet wide', 'share')),
      fold('To do', left ? `${left} left` : j.todo.length ? 'All done' : 'Things to do or bring', left > 0, checklist(j, 'todo', { id: 'todo', label: 'Something to do', ph: 'Something to do or bring', more: TODO.map((t) => ({ text: t })) })),
      fold('Your hours here', mine > 0 ? `${hm(mine)} so far` : 'None yet', false, clockButton(j), h('a', { class: 'btn quiet wide', href: '#/hours' }, icon('clock'), 'All my hours')),
      fold('Notes', j.notes.split('\n')[0].slice(0, 90) || 'Door code, which floor', false, h('textarea', { 'aria-label': 'Notes', rows: 4, placeholder: 'Door code, which floor, what your lead said', value: j.notes, oninput: (e) => { j.notes = e.target.value; changed(); } })),
      card(photos ? `Photos (${photos})` : 'Photos', photoGrid(j.photos, 'Job'),
        live(() => { const all = [...j.photos, ...j.rooms.flatMap((r) => r.photos)]; return all.length > 1 && btn(`Share all ${all.length} photos`, () => handPhotos(all, j.name || 'job'), 'quiet wide', 'share'); }, 'div', 'stack')),
      h('div', { class: 'two' }, btn('Copy job', async () => { const c = await copyJob(j); nav.go(`#/job/${c.id}`); toast('Copied, without photos, tests, questions or dates'); }, 'quiet'),
        btn('Delete job', async () => {
          if (await ask(`Delete ${j.name || 'this job'}?`, 'Its measurements, notes and photos will be erased from this phone. Your hours and your record stay. This cannot be undone.', 'Delete job')) { await removeJob(j); nav.go('#/jobs'); toast('Job deleted'); }
        }, 'bad')),
    ],
    action: [btn(j.rooms.length ? 'Go to measurements' : 'Start measuring', () => nav.go(`#/job/${j.id}/measure`), 'main', 'ruler')],
  };
}

const ASKS = ['Has the old floor been tested?', 'Which way does the pattern run?', 'Where do the seams go?', 'Where does the trash go?', 'What time do we start tomorrow?', 'What should I bring?'];
const TODO = ['Count the cartons', 'Check the lot numbers match', 'Bring material in the day before', 'Vacuum before glue', 'Roll the floor', 'Pick up blades and scraps', 'Clean the tools'];

/* ---------- rooms ---------- */

export const jobTape = (j) => tape(() => { const t = jobTotals(j); return [[n(t.sqft), 'sq ft'], [n(t.sqyd), 'sq yd'], [n(t.baseLF), 'ft of base']]; });

function addRoom(j, kind, areaId) {
  const id = uid();
  const only = j.materials.length === 1 ? j.materials[0].id : '';
  const base = { id, kind, name: '', areaId: areaId || '', matId: only, notes: '', photos: [], pieces: [], doors: [] };
  j.rooms.push(kind === 'stairs'
    ? { ...base, stairWid: dim(), tread: dim(), riser: dim(), treads: '', risers: '', style: 'waterfall', stepExtra: '1.5', sideExtra: '3' }
    : { ...base, shape: 'rect', len: dim(), wid: dim(), notchLen: dim(), notchWid: dim(), baseOverride: '', run: 'auto' });
  changed();
  nav.go(`#/job/${j.id}/measure/${id}`);
}

export function viewMeasure(j) {
  const roomRow = (r) => {
    const g = roomGeo(r);
    return stageRow(j, r, h('a', { class: 'tap', href: `#/job/${j.id}/measure/${r.id}` }, roomThumb(r, j.materials.find((m) => m.id === r.matId)?.kind),
      h('span', { class: 'grow' }, h('b', {}, roomLabel(r)),
        h('span', { class: 'sub' }, g.area ? `${roomSize(r)}, ${n(g.sqft)} sq ft` : 'Needs measurements'),
        (r.photos.length > 0 || g.issues.length > 0) && h('span', { class: 'tags' }, r.photos.length > 0 && h('span', { class: 'tag' }, `${r.photos.length} ${r.photos.length === 1 ? 'photo' : 'photos'}`), g.issues.length > 0 && h('span', { class: 'tag fail' }, 'Check numbers')))));
  };
  const groups = [...j.areas, { id: '', name: j.areas.length ? 'No area yet' : '' }];
  return {
    title: 'Measure',
    body: [
      card('Phases and areas', !j.areas.length && note('Split a big job by floor, wing or phase. Each one gets its own totals.'),
        j.areas.map((a) => h('div', { class: 'row' }, h('div', { class: 'grow' }, h('input', { 'aria-label': 'Area name', placeholder: 'Phase 1, Floor 2, East wing', value: a.name || '', oninput: (e) => { a.name = e.target.value; changed(); } })),
          iconBtn('trash', `Remove ${a.name || 'area'}`, async () => {
            if (await ask('Remove this area?', 'Its rooms stay on the job.', 'Remove area')) { j.areas = j.areas.filter((x) => x !== a); j.rooms.forEach((r) => { if (r.areaId === a.id) r.areaId = ''; }); redraw(); }
          }, 'del'))),
        btn('Add area', () => { j.areas.push({ id: uid(), name: '' }); redraw(); }, '', 'plus')),
      !j.rooms.length && h('div', { class: 'empty' }, h('b', {}, 'No rooms yet'), 'Add a room and type its length and width in feet and inches.'),
      groups.map((a) => {
        const rooms = j.rooms.filter((r) => (j.areas.some((x) => x.id === r.areaId) ? r.areaId : '') === a.id);
        if (!rooms.length && !a.id) return null;
        const t = jobTotals({ rooms });
        return [a.name && h('h2', { class: 'sect' }, a.name, h('small', {}, `${n(t.sqft)} sq ft, ${n(t.baseLF)} ft base`)), h('div', { class: 'stack' }, rooms.map(roomRow))];
      }),
    ],
    tape: jobTape(j),
    action: [btn('Add room', () => addRoom(j, 'room'), 'main', 'plus'), btn('Add stairs', () => addRoom(j, 'stairs'), '', 'plus')],
  };
}

const NAMES = ['Office', 'Corridor', 'Lobby', 'Classroom', 'Restroom', 'Break room', 'Closet'];

export function viewRoom(j, r) {
  const stairs = r.kind === 'stairs';
  const back = `#/job/${j.id}/measure`;
  const nameBox = text(r, 'name', 'Name', { caps: 'words' });
  const quick = !r.name && !stairs && h('div', { class: 'chips scroll' }, NAMES.map((t) => h('button', { type: 'button', class: 'chip', onclick: () => {
    const same = j.rooms.filter((x) => (x.name || '').startsWith(t)).length;
    r.name = same ? `${t} ${same + 1}` : t;
    redraw();
  } }, t)));
  const drop = async () => {
    if (await ask(`Delete ${r.name || (stairs ? 'these stairs' : 'this room')}?`, 'Its measurements and photos will be erased. This cannot be undone.', 'Delete')) {
      j.rooms = j.rooms.filter((x) => x !== r);
      for (const id of [...r.photos]) await removePhoto(id, r.photos);
      changed();
      nav.go(back);
    }
  };
  return {
    title: r.name || (stairs ? 'Stairs' : 'Room'), back,
    body: [
      card(null, nameBox, quick, j.areas.length > 0 && pickList(r, 'areaId', 'Area', [['', 'No area'], ...j.areas.map((a) => [a.id, a.name || 'Unnamed area'])])),
      stairs ? stairFields(r) : roomFields(r),
      live(() => roomGeo(r).issues.map((t) => msg('bad', t))),
      card('How far along?', seg('', STAGES, r.stage || '', (v) => { const before = jobProgress(j); r.stage = v; if (j.status === 'scheduled' && v) j.status = 'progress'; redraw(); lastRoom(j, before); }, 'grid2')),
      card('More like this one', number(r, 'qty', stairs ? 'Flights exactly alike' : 'Rooms exactly alike', { whole: true, ph: '1', hint: stairs ? null : 'For hotel rooms, offices and classrooms. Counts everything on this page that many times.' }),
        live(() => { const g = roomGeo(r); return g.qty > 1 && g.area > 0 && note(`One is ${n(g.oneSqft)} sq ft. The totals count all ${g.qty}.${num(r.qty) > 500 ? ' 500 is the most it will count.' : ''}`); }),
        btn(stairs ? 'Copy these stairs' : 'Copy this room to change it', () => { const c = copyRoom(j, r); changed(); nav.go(`${back}/${c.id}`); toast(`Copied to ${c.name}`); }, 'quiet wide', 'copy')),
      card('Photos', photoGrid(r.photos, r.name || 'Room'), note('Before, during and after. The app never measures from them.')),
      card('Notes', h('textarea', { 'aria-label': 'Room notes', value: r.notes || '', placeholder: 'Subfloor, height changes, doors to trim', oninput: (e) => { r.notes = e.target.value; changed(); } })),
      btn(stairs ? 'Delete stairs' : 'Delete room', drop, 'bad wide', 'trash'),
    ],
    tape: tape(() => {
      const g = roomGeo(r);
      return stairs ? [[n(g.sqft), 'sq ft'], [String(g.steps), 'steps'], [n(g.noseLF), 'ft of nosing']] : [[n(g.sqft), 'sq ft'], [n(g.sqyd), 'sq yd'], [n(g.baseLF), 'ft of base']];
    }),
    action: [btn('Done', () => nav.go(back), 'main', 'check'), btn('Next room', () => addRoom(j, 'room', r.areaId), '', 'plus')],
  };
}

function roomFields(r) {
  const removeFrom = (key, item) => dropBtn(r, key, item, key === 'doors' ? 'Doorway' : TITLE[item.type]);
  const L = r.shape === 'L';
  const add = (type) => { r.pieces.push({ id: uid(), type, name: '', len: dim(), wid: dim(), open: dim(), wall: 'len', place: type === 'cutout' ? 'middle' : '', base: false }); redraw(); };
  const TITLE = { closet: 'Closet', section: 'Extra section', cutout: 'Cutout' };
  return [
    card('Size', seg('', [['rect', 'Rectangle'], ['L', 'L-shape']], r.shape, (v) => { r.shape = v; redraw(); }),
      dims(r, 'len', L ? 'Full length' : 'Length'), dims(r, 'wid', L ? 'Full width' : 'Width'),
      L && [dims(r, 'notchLen', 'Missing corner, along the length'), dims(r, 'notchWid', 'Missing corner, along the width', 'Measure the L as if it were a full rectangle, then the corner that is not there.')],
      live(() => { const k = roomSketch(r); return k && [k, r.pieces.length > 0 && note('Drawn to scale. Where closets and cutouts sit along the wall is a guess.')]; })),
    r.pieces.map((p) => card(null,
      h('div', { class: 'row' }, h('h2', { class: 'h grow' }, TITLE[p.type]), removeFrom('pieces', p)),
      p.type === 'cutout' && seg('Where is it?', [['middle', 'Middle, like an island'], ['wall', 'Against a wall'], ['corner', 'In a corner'], ['angle', 'Angled corner']], p.place, (v) => { p.place = v; redraw(); }, 'grid2'),
      p.type !== 'cutout' && seg('Which wall is it on?', [['len', 'A length wall'], ['wid', 'A width wall']], p.wall, (v) => { p.wall = v; redraw(); }),
      dims(p, 'len', p.type === 'cutout' ? (p.place === 'angle' ? 'Cut along one wall' : p.place === 'middle' ? 'Length' : 'Along the wall') : 'Along the wall'),
      dims(p, 'wid', p.type === 'cutout' ? (p.place === 'angle' ? 'Cut along the other wall' : p.place === 'middle' ? 'Width' : 'Out from the wall') : 'Depth'),
      p.type === 'closet' && dims(p, 'open', 'Door opening', 'Taken off the base on both sides. Leave blank to take nothing off.'),
      p.type === 'cutout' && p.place !== 'angle' && toggle(p, 'base', 'Base goes around it'))),
    card('Odd shapes', note('Build any shape by adding to the room or cutting out of it.'),
      h('div', { class: 'chips' }, btn('Closet', () => add('closet'), '', 'plus'), btn('Extra section', () => add('section'), '', 'plus'), btn('Cutout', () => add('cutout'), '', 'plus'))),
    card('Doorways and base', !r.doors.length && note('Door openings come off the base length.'),
      r.doors.map((d) => h('div', { class: 'stack' }, dims(d, 'width', 'Opening width'), h('div', { class: 'row' }, h('div', { class: 'grow' }, number(d, 'count', 'How many', { whole: true })), removeFrom('doors', d)))),
      btn('Add doorway', () => { r.doors.push({ id: uid(), width: dim(), count: '1' }); redraw(); }, '', 'plus'),
      field('Base length, if you measured it yourself', numInput(r, 'baseOverride', { unit: 'ft' }), 'Leave blank to use the walls minus the openings.')),
  ];
}

function stairFields(r) {
  return [
    card('Size', dims(r, 'stairWid', 'Stair width'),
      h('div', { class: 'two' }, number(r, 'treads', 'Treads', { whole: true }), number(r, 'risers', 'Risers', { whole: true })),
      note('There is usually one more riser than treads. Add a landing as its own room.'),
      dims(r, 'tread', 'Tread depth'), dims(r, 'riser', 'Riser height')),
    card('Carpet on these stairs', seg('', [['waterfall', 'Waterfall'], ['cap', 'Cap and band']], r.style, (v) => { r.style = v; r.stepExtra = v === 'cap' ? '3' : '1.5'; redraw(); }),
      h('div', { class: 'two' }, number(r, 'stepExtra', 'Extra per step', { unit: 'in' }), number(r, 'sideExtra', 'Extra width', { unit: 'in' })),
      live(() => { const len = inches(r.tread) + inches(r.riser) + Number(r.stepExtra || 0), w = inches(r.stairWid) + Number(r.sideExtra || 0); return roomGeo(r).area > 0 && note(`Each step is cut ${ftIn(w)} wide by ${ftIn(len)} long. Hard flooring ignores these.`); })),
  ];
}
