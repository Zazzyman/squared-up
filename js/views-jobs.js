// Jobs, job details, and measuring.

import { dim, ftIn, inches, jobTotals, num, roomGeo } from './calc.js';
import { payState, money, quoteTotals } from './quote.js';
import { roomLabel, roomSize } from './quote-pdf.js';
import { roomSketch } from './sketch.js';
import { S, copyJob, copyRoom, createJob, removeJob, removePhoto, today } from './state.js';
import { STATUSES, uid } from './store.js';
import { ask, btn, card, changed, dims, dropBtn, field, h, handPhotos, icon, iconBtn, live, msg, n, nav, note, numInput, number, photoGrid, pickList, redraw, seg, sheet, tape, text, tick, toast, toggle } from './ui.js';
import { installCard, backupNudge } from './views-settings.js';

const statusName = (k) => STATUSES.find(([a]) => a === k)[1];
export const typeName = (j) => (j.type === 'commercial' ? 'Commercial' : 'Residential');
const shortDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : ''; };

const dayName = (iso) => {
  const t = new Date();
  if (iso === today()) return 'Today';
  t.setDate(t.getDate() + 1);
  return iso === t.toLocaleDateString('en-CA') ? 'Tomorrow' : shortDate(iso);
};
const lastDay = (j) => (j.dateEnd > j.date ? j.dateEnd : j.date);
const booked = (j) => j.date && ['scheduled', 'progress'].includes(j.status);

/* ---------- list ---------- */

const list = { filter: '', q: '' };
const OWED = 'owed';
// Money is only chased once he has written down a payment or sent an invoice.
const owes = (j) => (j.payments.length || j.invoice.sent ? payState(j).due : 0);

function jobRow(j) {
  const t = jobTotals(j), due = owes(j), left = j.todo.filter((x) => !x.done).length;
  const late = j.status === 'scheduled' && j.date && j.date < today();
  const when = booked(j) && (late ? `${shortDate(j.date)} has passed` : j.status === 'progress' && j.dateEnd ? `To ${shortDate(j.dateEnd)}` : `${dayName(j.date)}${j.dateEnd > j.date ? ` to ${shortDate(j.dateEnd)}` : ''}`);
  return h('a', { class: 'tap', href: `#/job/${j.id}` },
    h('span', { class: 'grow' }, h('b', {}, j.name || 'Untitled job'), j.address && h('span', { class: 'sub' }, j.address),
      h('span', { class: 'tags' }, h('span', { class: `tag ${j.status}` }, statusName(j.status)), h('span', { class: 'tag' }, typeName(j)), when && h('span', { class: `tag ${late ? 'fail' : ''}` }, when),
        j.status === 'quoted' && j.quote.sent && h('span', { class: 'tag' }, `Sent ${shortDate(j.quote.sent)}`), left > 0 && j.status !== 'done' && h('span', { class: 'tag' }, `${left} to do`),
        due > 0 ? h('span', { class: `tag ${j.status === 'done' ? 'fail' : ''}` }, `Owes ${money(due)}`) : j.payments.length > 0 && h('span', { class: 'tag pass' }, 'Paid'))),
    t.sqft > 0 && h('span', { class: 'big' }, n(t.sqft, 0), h('small', {}, 'sq ft')));
}
const GROUPS = [['progress', 'Working on'], ['scheduled', 'Coming up'], ['quoted', 'Quotes'], ['done', 'Done']];
const newest = (a, b) => b.updated - a.updated;
const soonest = (a, b) => (a.date || '9').localeCompare(b.date || '9') || newest(a, b);

export function viewJobs() {
  const show = () => {
    const words = list.q.trim().toLowerCase();
    const found = S.jobs.filter((j) => (!list.filter || (list.filter === OWED ? owes(j) > 0 : j.status === list.filter)) && (!words || `${j.name} ${j.address} ${j.phone} ${j.notes}`.toLowerCase().includes(words)))
      .sort(list.filter === 'scheduled' ? soonest : newest);
    if (!S.jobs.length) return h('div', { class: 'empty' }, icon('jobs'), h('b', {}, 'No jobs yet'), 'Tap New job, choose Commercial or Residential, and start measuring.');
    if (!found.length) return h('div', { class: 'empty' }, h('b', {}, 'Nothing matches'), 'Try another word or tap All.');
    if (list.filter || words) return found.map(jobRow);
    const parts = GROUPS.map(([k, title]) => [title, found.filter((j) => j.status === k).sort(k === 'scheduled' ? soonest : newest)]).filter(([, l]) => l.length);
    return parts.map(([title, l]) => [parts.length > 1 && h('h2', { class: 'sect' }, title), l.map(jobRow)]).flat(2).filter(Boolean);
  };
  const box = h('div', { class: 'stack' }, show());
  const again = () => box.replaceChildren(...[show()].flat());
  const chips = h('div', { class: 'chips scroll', role: 'group', 'aria-label': 'Show jobs' }, [['', 'All'], ...STATUSES, ...(S.jobs.some((j) => owes(j) > 0) ? [[OWED, 'Owes you']] : [])].map(([k, t]) => {
    const c = k ? S.jobs.filter((j) => (k === OWED ? owes(j) > 0 : j.status === k)).length : S.jobs.length;
    return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(list.filter === k), onclick: (e) => {
      list.filter = k;
      chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      again();
    } }, `${t} ${c}`);
  }));
  return {
    title: 'Squared Up',
    body: [installCard(), backupNudge(),
      S.jobs.length > 4 && h('input', { type: 'search', placeholder: 'Find a job', 'aria-label': 'Find a job', value: list.q, oninput: (e) => { list.q = e.target.value; again(); } }),
      S.jobs.length > 1 && chips, box],
    action: [btn('New job', newJob, 'main', 'plus')],
  };
}

function newJob() {
  sheet('What kind of job?', (close) => [['commercial', 'Commercial', 'Phases and areas, cove base, moisture tests, floor prep, after-hours labor'], ['residential', 'Residential', 'Furniture, tear-out and disposal, stairs, quarter round']]
    .map(([type, name, about]) => h('button', { type: 'button', class: 'pick', onclick: () => { close(); nav.go(`#/job/${createJob(type).id}`); } }, h('b', {}, name), h('span', {}, about))));
}

/* ---------- one job ---------- */

export function viewJob(j) {
  const setType = async (t) => {
    if (t === j.type) return;
    const name = t === 'commercial' ? 'Commercial' : 'Residential';
    if (await ask(`Switch to ${name}?`, 'Measurements, materials and prices stay. The extras change to match. Switch back any time and nothing is lost.', `Switch to ${name}`, false)) { j.type = t; redraw(); }
  };
  return {
    title: j.name || 'New job',
    body: [
      seg('Type of job', [['commercial', 'Commercial'], ['residential', 'Residential']], j.type, setType),
      card(null,
        text(j, 'name', j.type === 'commercial' ? 'Site or company name' : 'Customer name', { caps: 'words' }),
        text(j, 'address', 'Address', { caps: 'words' }),
        text(j, 'phone', 'Phone', { type: 'tel' }),
        live(() => (j.address.trim() || j.phone.trim()) && h('div', { class: 'two' },
          j.address.trim() && h('a', { class: `btn ${j.phone.trim() ? 'span' : ''}`, href: `https://maps.apple.com/?q=${encodeURIComponent(j.address.trim())}`, target: '_blank', rel: 'noopener noreferrer' }, icon('pin'), 'Directions'),
          j.phone.trim() && h('a', { class: 'btn', href: `tel:${j.phone.replace(/[^\d+*#,]/g, '')}` }, icon('phone'), 'Call'),
          j.phone.trim() && h('a', { class: 'btn', href: `sms:${j.phone.replace(/[^\d+]/g, '')}` }, icon('chat'), 'Text')))),
      card('Status', seg('', STATUSES, j.status, (v) => { j.status = v; redraw(); }, 'grid2'),
        j.status !== 'quoted' && h('div', { class: 'two' }, day(j, 'date', 'Starts'), day(j, 'dateEnd', 'Finishes')),
        live(() => {
          if (!booked(j)) return null;
          if (j.dateEnd && j.dateEnd < j.date) return msg('warn', 'The finish date is before the start date.');
          const same = S.jobs.filter((x) => x !== j && booked(x) && x.date <= lastDay(j) && lastDay(x) >= j.date);
          return same.length > 0 && msg('warn', `Also booked then: ${same.map((x) => x.name || 'Untitled job').join(', ')}.`);
        })),
      todoCard(j),
      card('Notes', h('textarea', { 'aria-label': 'Notes', rows: 4, placeholder: 'Gate code, parking, what they asked for', value: j.notes, oninput: (e) => { j.notes = e.target.value; changed(); } })),
      card('Photos', photoGrid(j.photos, 'Job'),
        live(() => { const all = [...j.photos, ...j.rooms.flatMap((r) => r.photos)]; return all.length > 1 && btn(`Share all ${all.length} photos`, () => handPhotos(all, j.name || 'job'), 'quiet wide', 'share'); }, 'div', 'stack')),
      h('div', { class: 'two' }, btn('Copy job', async () => { const c = await copyJob(j); nav.go(`#/job/${c.id}`); toast('Copied, without photos, tests, dates or payments'); }, 'quiet'),
        btn('Delete job', async () => {
          if (await ask(`Delete ${j.name || 'this job'}?`, 'Its measurements, quote and photos will be erased from this phone. This cannot be undone.', 'Delete job')) { await removeJob(j); nav.go('#/jobs'); toast('Job deleted'); }
        }, 'bad')),
    ],
    action: [btn(j.rooms.length ? 'Go to measurements' : 'Start measuring', () => nav.go(`#/job/${j.id}/measure`), 'main', 'ruler')],
  };
}

const day = (j, k, label) => field(label, h('input', { type: 'date', value: j[k], onchange: (e) => { j[k] = e.target.value; changed(); } }));

const TODO = {
  residential: ['Order the flooring', 'Let it acclimate', 'Trim the doors', 'Move the appliances', 'Walk it with the customer', 'Get paid'],
  commercial: ['Order the flooring', 'Get building access', 'Run moisture tests', 'Let it acclimate', 'Finish the punch list', 'Send the invoice'],
};
function todoCard(j) {
  const add = (t) => { j.todo.push({ id: uid(), text: t, done: false }); redraw(); };
  const typed = () => { const t = box.value.trim(); if (t) { add(t); document.getElementById('todo')?.focus(); } };
  const box = h('input', { id: 'todo', 'aria-label': 'Something to do', placeholder: 'Something to do or bring', autocomplete: 'off', enterkeyhint: 'done', maxlength: 200, onkeydown: (e) => { if (e.key === 'Enter') typed(); } });
  const more = TODO[j.type].filter((t) => !j.todo.some((x) => x.text === t));
  return card('To do',
    j.todo.length > 0 && h('div', { class: 'stack' }, j.todo.map((t) => h('div', { class: 'row' }, tick(t.done, t.text, null, () => { t.done = !t.done; redraw(); }), dropBtn(j, 'todo', t, 'Item', `Remove ${t.text}`)))),
    h('div', { class: 'row' }, h('div', { class: 'grow' }, box), btn('Add', typed)),
    more.length > 0 && h('div', { class: 'chips scroll' }, more.map((t) => h('button', { type: 'button', class: 'chip', onclick: () => add(t) }, `+ ${t}`))));
}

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
    return h('a', { class: 'tap', href: `#/job/${j.id}/measure/${r.id}` },
      h('span', { class: 'grow' }, h('b', {}, roomLabel(r)),
        h('span', { class: 'sub' }, g.area ? roomSize(r) : 'Needs measurements'),
        (r.photos.length > 0 || g.issues.length > 0) && h('span', { class: 'tags' }, r.photos.length > 0 && h('span', { class: 'tag' }, `${r.photos.length} ${r.photos.length === 1 ? 'photo' : 'photos'}`), g.issues.length > 0 && h('span', { class: 'tag fail' }, 'Check numbers'))),
      h('span', { class: 'big' }, n(g.sqft), h('small', {}, 'sq ft')));
  };
  const byArea = j.type === 'commercial';
  const groups = byArea ? [...j.areas, { id: '', name: j.areas.length ? 'No area yet' : '' }] : [{ id: null }];
  return {
    title: 'Measure',
    body: [
      byArea && card('Phases and areas', !j.areas.length && note('Split a big job by floor, wing or phase. Each one gets its own totals.'),
        j.areas.map((a) => h('div', { class: 'row' }, h('div', { class: 'grow' }, h('input', { 'aria-label': 'Area name', placeholder: 'Phase 1, Floor 2, East wing', value: a.name || '', oninput: (e) => { a.name = e.target.value; changed(); } })),
          iconBtn('trash', `Remove ${a.name || 'area'}`, async () => {
            if (await ask('Remove this area?', 'Its rooms stay on the job.', 'Remove area')) { j.areas = j.areas.filter((x) => x !== a); j.rooms.forEach((r) => { if (r.areaId === a.id) r.areaId = ''; }); redraw(); }
          }, 'del'))),
        btn('Add area', () => { j.areas.push({ id: uid(), name: '' }); redraw(); }, '', 'plus')),
      !j.rooms.length && h('div', { class: 'empty' }, icon('ruler'), h('b', {}, 'No rooms yet'), 'Add a room and type its length and width in feet and inches.'),
      groups.map((a) => {
        const rooms = j.rooms.filter((r) => a.id === null || (byArea && !j.areas.some((x) => x.id === r.areaId) ? '' : r.areaId || '') === a.id);
        if (!rooms.length && !a.id) return null;
        const t = jobTotals({ rooms });
        return [a.name && h('h2', { class: 'sect' }, a.name, h('small', {}, `${n(t.sqft)} sq ft, ${n(t.baseLF)} ft base`)), h('div', { class: 'stack' }, rooms.map(roomRow))];
      }),
    ],
    tape: jobTape(j),
    action: [btn('Add room', () => addRoom(j, 'room'), 'main', 'plus'), btn('Add stairs', () => addRoom(j, 'stairs'), '', 'plus')],
  };
}

const NAMES = { residential: ['Living room', 'Bedroom', 'Kitchen', 'Hall', 'Bath', 'Dining room'], commercial: ['Office', 'Corridor', 'Lobby', 'Restroom', 'Break room', 'Classroom'] };

export function viewRoom(j, r) {
  const stairs = r.kind === 'stairs';
  const back = `#/job/${j.id}/measure`;
  const nameBox = text(r, 'name', 'Name', { caps: 'words' });
  const quick = !r.name && !stairs && h('div', { class: 'chips scroll' }, NAMES[j.type].map((t) => h('button', { type: 'button', class: 'chip', onclick: () => {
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
      card(null, nameBox, quick, j.type === 'commercial' && j.areas.length > 0 && pickList(r, 'areaId', 'Area', [['', 'No area'], ...j.areas.map((a) => [a.id, a.name || 'Unnamed area'])])),
      stairs ? stairFields(r) : roomFields(r),
      live(() => roomGeo(r).issues.map((t) => msg('bad', t))),
      card('More like this one', number(r, 'qty', stairs ? 'Flights exactly alike' : 'Rooms exactly alike', { whole: true, ph: '1', hint: stairs ? null : 'For hotel rooms, offices and apartments. Counts everything on this page that many times.' }),
        live(() => { const g = roomGeo(r); return g.qty > 1 && g.area > 0 && note(`One is ${n(g.oneSqft)} sq ft. The totals count all ${g.qty}.${num(r.qty) > 500 ? ' 500 is the most it will count.' : ''}`); }),
        btn(stairs ? 'Copy these stairs' : 'Copy this room to change it', () => { const c = copyRoom(j, r); changed(); nav.go(`${back}/${c.id}`); toast(`Copied to ${c.name}`); }, 'quiet wide', 'copy')),
      card('Photos', photoGrid(r.photos, r.name || 'Room'), note('Photos are for the record. The app never measures from them.')),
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
