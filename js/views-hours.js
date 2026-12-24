// His own record: the hours he worked, week by week, and what he worked on. Time only, no pay.

import { num } from './calc.js';
import { roomScene, swatch } from './scenes.js';
import { addDays, decimal, hm, shiftMinutes, weekOf, weekTotals, weeks } from './hours.js';
import { DID, record } from './record.js';
import { S, countChange, save, today } from './state.js';
import { uid } from './store.js';
import { ask, btn, card, changed, every, field, fill, h, hero, icon, live, msg, n, nav, note, numInput, pickList, picker, redraw, rows, tape, text, tick, toast, toggle } from './ui.js';
import { shareSheet } from './views-send.js';
import { clock, shortDate } from './words.js';

const first = () => Number(S.settings.weekStart) || 0;
const keepHours = () => { save('meta', S.hours); countChange(); };
const now = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const siteOf = (e) => S.jobs.find((j) => j.id === e.jobId)?.name || e.site || 'No site';
const running = () => S.hours.list.find((e) => e.start && !e.end);
const edited = (e) => { e.at = Date.now(); };
const tooLong = (e) => Date.now() - new Date(`${e.date}T${e.start}`) > 16 * 36e5;
export function hoursChanged(id) { const e = S.hours.list.find((x) => x.id === id); if (e) edited(e); keepHours(); }

const add = (e) => { const x = { id: uid(), date: today(), start: '', end: '', lunch: '', jobId: '', site: '', public: false, note: '', did: [], ...e }; edited(x); S.hours.list.push(x); keepHours(); return x; };

export function start(j) {
  add({ start: now(), jobId: j?.id || '', site: j?.name || '', public: !!j?.public });
  nav.render();
  toast(`Started at ${clock(now())}`);
}
export function finish(e) {
  if (tooLong(e)) { nav.go(`#/hours/${e.id}`); toast('That started a long time ago. Type the time you finished.'); return; }
  e.end = now();
  if (e.end === e.start && e.date === today()) { S.hours.list = S.hours.list.filter((x) => x !== e); keepHours(); nav.render(); toast('Under a minute, so nothing was saved'); return; }
  edited(e);
  keepHours();
  nav.go(`#/hours/${e.id}`);
  toast('Finished. Put in your break and what you worked on.');
}
// Starts or finishes a day right from the job.
export function clockButton(j) {
  const e = running();
  if (!e) return btn('Start work now', () => start(j), 'wide', 'clock');
  return e.jobId === j.id ? [h('p', {}, `Started ${e.date === today() ? '' : `${shortDate(e.date)} `}at ${clock(e.start)}.`), btn('Finish work now', () => finish(e), 'main wide', 'clock')]
    : note(`You are on the clock at ${siteOf(e)}. Finish that one first.`);
}

// The big clock on Today: how long he has been at it, or how the week stands.
export function punchClock() {
  const e = running(), t = weekTotals(S.hours.list, weekOf(today(), first()), first());
  if (!e) return h('section', { class: 'punch' }, h('p', {}, 'Off the clock'), h('div', { class: 'time' }, decimal(t.total), h('small', {}, 'hours this week')), t.over > 0 && h('p', {}, `${decimal(t.over)} of that is over 40.`), h('a', { class: 'btn', href: '#/hours' }, icon('clock'), 'My hours'));
  const face = h('span', {}), set = () => { const m = Math.max(0, Math.floor((Date.now() - new Date(`${e.date}T${e.start}`)) / 6e4)); face.textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  set();
  every(5000, set);
  return h('section', { class: 'punch' }, h('p', {}, siteOf(e) === 'No site' ? 'On the clock' : `On the clock at ${siteOf(e)}`), h('div', { class: 'time' }, face, h('small', {}, `since ${e.date === today() ? '' : `${shortDate(e.date)} `}${clock(e.start)}`)),
    tooLong(e) && h('p', {}, 'That is over 16 hours. Open it and type the time you finished.'), h('div', { class: 'two' }, h('a', { class: 'btn', href: `#/hours/${e.id}` }, 'Fix the time'), h('a', { class: 'btn', href: '#/hours' }, icon('clock'), 'My hours')));
}
export const clockAction = (j) => { const e = running(); return [e ? btn('Finish work', () => finish(e), 'main', 'clock') : btn('Start work', () => start(j), 'main', 'clock')]; };

const span = (e) => (e.end ? `${clock(e.start)} to ${clock(e.end)}${num(e.lunch) ? `, ${Math.floor(num(e.lunch))} min break` : ''}` : `Started ${clock(e.start)}`);
const didNames = (e) => DID.filter(([k]) => e.did.includes(k)).map(([, t]) => t).join(', ');
const row = (e) => h('a', { class: 'tap', href: `#/hours/${e.id}` },
  h('span', { class: 'grow' }, h('b', {}, `${e.date ? shortDate(e.date) : 'No date'}, ${siteOf(e)}`), h('span', { class: 'sub' }, e.start ? span(e) : 'Needs times'), e.did?.length > 0 && h('span', { class: 'sub' }, didNames(e)), e.public && h('span', { class: 'tags' }, h('span', { class: 'tag' }, 'Public job'))),
  h('span', { class: 'big' }, e.end ? decimal(shiftMinutes(e)) : '...', h('small', {}, 'hours')));

const weekName = (w) => `${shortDate(w)} to ${shortDate(addDays(w, 6))}`;
const facts = (t) => rows([['Hours', decimal(t.total), true], t.over > 0 && ['Over 40', decimal(t.over)], t.longDays > 0 && ['Public work past 8 in a day', decimal(t.longDays)]]);
const rule = (t) => [t.over > 0 && msg('warn', `${hm(t.over)} past 40. New Jersey overtime is time and a half past 40 worked in the week.`),
  t.anyPublic && note('Public jobs go by the wage sheet posted at the site. Many pay overtime after 8 hours in a day, and on weekends. Read the sheet.')];

// One bar a day. The list under it has the same numbers.
function weekBars(t, week) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i)), min = days.map((d) => t.shifts.filter((e) => e.date === d).reduce((a, e) => a + shiftMinutes(e), 0)), most = Math.max(600, ...min);
  const name = (d, w) => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { weekday: w });
  return h('ul', { class: 'week' }, days.map((d, i) => {
    const bar = h('i', { class: min[i] ? '' : 'none' });
    bar.style.height = `${min[i] ? Math.max(6, (min[i] / most) * 100) : 4}%`;
    return h('li', { class: d === today() ? 'now' : '' }, h('span', {}, min[i] ? n(min[i] / 60) : ''), h('div', { class: 'col', 'aria-hidden': 'true' }, bar), h('span', { 'aria-label': name(d, 'long') }, name(d, 'short').slice(0, 2)));
  }));
}

export function viewHours() {
  const week = weekOf(today(), first()), t = weekTotals(S.hours.list, week, first()), e = running();
  const undated = S.hours.list.filter((x) => !x.date);
  const before = weeks(S.hours.list, first()).filter((w) => w !== week);
  return {
    title: 'My hours', back: '#/today',
    body: [
      h('section', { class: 'hero' }, h('div', { class: 'say' }, h('span', {}, weekName(week))), weekBars(t, week)),
      e && card('On the clock', h('p', {}, `${siteOf(e) === 'No site' ? 'Since' : `${siteOf(e)}, since`} ${e.date === today() ? '' : `${shortDate(e.date)} `}${clock(e.start)}.`),
        tooLong(e) && msg('warn', 'That is over 16 hours ago. Open it and type the time you finished.'), h('a', { class: 'btn quiet wide', href: `#/hours/${e.id}` }, 'Open it')),
      undated.length > 0 && [msg('warn', 'These need a day before they count.'), h('div', { class: 'stack' }, undated.map(row))],
      card('This week', facts(t), rule(t)),
      t.shifts.length ? h('div', { class: 'stack' }, t.shifts.map(row).reverse()) : h('div', { class: 'empty' }, icon('clock'), h('b', {}, 'Nothing this week yet'), 'Tap Start work when you get to the site, or add a day by hand.'),
      t.shifts.length > 0 && btn('Share this week', () => shareWeek(week), 'quiet wide', 'share'),
      before.length > 0 && [h('h2', { class: 'sect' }, 'Earlier weeks'), h('div', { class: 'stack' }, before.map((w) => {
        const x = weekTotals(S.hours.list, w, first());
        return h('a', { class: 'tap', href: `#/hours/week/${w}` }, h('span', { class: 'grow' }, h('b', {}, weekName(w)), h('span', { class: 'tags' }, x.over > 0 && h('span', { class: 'tag' }, `${decimal(x.over)} over 40`), S.hours.ok[w] ? h('span', { class: 'tag pass' }, 'Matches pay stub') : h('span', { class: 'tag' }, 'Not checked yet'))),
          h('span', { class: 'big' }, decimal(x.total), h('small', {}, 'hours')));
      }))],
      h('div', { class: 'two' }, h('a', { class: 'btn', href: '#/hours/record' }, icon('star'), 'My record'), h('a', { class: 'btn', href: '#/learn/new-jersey' }, icon('book'), 'NJ pay rules')),
      note('This is your own record. Keep it and your pay stubs. New Jersey gives you six years to file a wage complaint.'),
    ],
    tape: tape(() => [[decimal(t.total), 'hours this week'], t.over > 0 && [decimal(t.over), 'over 40']].filter(Boolean)),
    action: [...clockAction(null), btn('Add a day', () => nav.go(`#/hours/${add({}).id}`), '', 'plus')],
  };
}

export function viewWeek(week) {
  const t = weekTotals(S.hours.list, week, first());
  return {
    title: 'One week', back: '#/hours', nonav: true, sub: weekName(week),
    body: [h('section', { class: 'hero' }, weekBars(t, week)), card(null, facts(t), rule(t)), h('div', { class: 'stack' }, t.shifts.map(row)),
      tick(!!S.hours.ok[week], 'Matches my pay stub', 'Check the hours and the overtime on the stub against this.', () => { if (S.hours.ok[week]) delete S.hours.ok[week]; else S.hours.ok[week] = true; keepHours(); nav.render(); })],
    tape: tape(() => [[decimal(t.total), 'hours'], t.over > 0 && [decimal(t.over), 'over 40']].filter(Boolean)),
    action: [btn('Share this week', () => shareWeek(week), 'main', 'share')],
  };
}

function shareWeek(week) {
  const t = weekTotals(S.hours.list, week, first());
  shareSheet('Hours for the week', [`Hours, ${weekName(week)}`, '', ...t.shifts.map((e) => `${shortDate(e.date)}: ${e.end ? `${decimal(shiftMinutes(e))} hours, ${span(e)}` : span(e)}, ${siteOf(e)}${e.did?.length ? `, ${didNames(e)}` : ''}${e.note ? ` (${e.note})` : ''}`), '',
    `Total: ${decimal(t.total)} hours`, t.over > 0 && `Over 40: ${decimal(t.over)} hours`].filter((x) => x !== false).join('\n'), 'Hours');
}

export function viewShift(e) {
  const jobs = S.jobs.slice().sort((a, b) => b.updated - a.updated), was = weekOf(e.date || today(), first());
  const place = () => { const j = S.jobs.find((x) => x.id === e.jobId); if (j) { e.site = j.name; e.public = j.public; } redraw(); };
  return {
    title: 'Hours', back: was === weekOf(today(), first()) ? '#/hours' : `#/hours/week/${was}`, nonav: true,
    body: [
      card(null, picker(e, 'date', 'Day', 'date'), h('div', { class: 'two' }, picker(e, 'start', 'Started', 'time'), picker(e, 'end', 'Finished', 'time')),
        field('Unpaid break', numInput(e, 'lunch', { unit: 'min', whole: true, ph: '0', label: 'Unpaid break, minutes' }), 'Leave it blank if you were paid straight through.'),
        live(() => {
          const m = shiftMinutes(e);
          if (!e.date) return msg('warn', 'Pick the day, or these hours will not count.');
          if (!e.start || !e.end) return null;
          if (!m) return msg('bad', 'That comes to nothing. Check the times and the break.');
          return [e.end < e.start && note('Finished the next morning. It all counts on the day you started.'), m > 16 * 60 && msg('warn', `That is ${hm(m)}. Check the times.`)];
        }, 'div', 'stack')),
      card('What did you work on?', h('div', { class: 'chips' }, DID.map(([k, name]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String((e.did || []).includes(k)), onclick: (x) => {
        e.did = (e.did || []).includes(k) ? e.did.filter((v) => v !== k) : [...(e.did || []), k];
        x.currentTarget.setAttribute('aria-pressed', String(e.did.includes(k)));
        changed();
      } }, name))), note('It adds up on My record.')),
      card('Where', jobs.length > 0 && pickList(e, 'jobId', 'Job', [['', 'Somewhere else'], ...jobs.map((j) => [j.id, j.name || 'Untitled job'])], place), !S.jobs.some((j) => j.id === e.jobId) && text(e, 'site', 'Site name', { caps: 'words' }),
        toggle(e, 'public', 'Public job', 'A school, town or state building.'), text(e, 'note', 'Note', { ph: 'Stayed late to finish the hall' })),
      btn('Delete this day', async () => { if (await ask('Delete these hours?', 'This cannot be undone.', 'Delete')) { S.hours.list = S.hours.list.filter((x) => x !== e); keepHours(); nav.go('#/hours'); } }, 'bad wide', 'trash'),
    ],
    tape: tape(() => { const m = shiftMinutes(e); return [[decimal(m), 'hours'], m % 60 > 0 && [hm(m), '']].filter(Boolean); }),
    action: [btn('Done', () => nav.go('#/hours'), 'main', 'check')],
  };
}

/* ---------- everything so far ---------- */

const FLOOR_NAMES = { carpetTile: 'Carpet tile', vct: 'VCT', lvt: 'LVT', lvp: 'LVP', sheet: 'Sheet vinyl', carpet: 'Broadloom carpet', tile: 'Ceramic tile', hardwood: 'Hardwood', laminate: 'Laminate', other: 'No flooring picked' };
export function viewRecord() {
  const r = record(S.jobs, S.hours.list, S.record.kept), floors = Object.entries(r.floors).sort((a, b) => b[1] - a[1]), did = DID.filter(([k]) => r.did[k]).sort((a, b) => r.did[b[0]] - r.did[a[0]]);
  const most = Math.max(...floors.map(([, v]) => v), 1), days = Math.max(...Object.values(r.did), 1);
  const line = (v, top) => fill(Math.max(0.02, v / top));
  const words = ['My flooring record', '', `${decimal(r.minutes)} hours over ${r.days} ${r.days === 1 ? 'day' : 'days'}, ${r.sites} ${r.sites === 1 ? 'site' : 'sites'}`, floors.length && `${n(r.sqft, 0)} sq ft of floor on jobs I helped with`, ...floors.map(([k, v]) => `- ${FLOOR_NAMES[k]}: ${n(v, 0)} sq ft`), did.length && '', did.length && 'Days on each kind of work', ...did.map(([k, t]) => `- ${t}: ${r.did[k]}`)].filter((x) => x !== 0 && x !== false).join('\n');
  return {
    title: 'My record', back: '#/today', nonav: true,
    body: [
      hero(`${n(r.sqft, 0)} sq ft`, 'of floor on jobs you helped with. It counts rooms marked Floor down or All done.', roomScene(floors.find(([k]) => k !== 'other')?.[0] || 'prep', r.sqft ? 1 : 0)),
      h('div', { class: 'tiles' }, h('div', { class: 'tile solid' }, h('div', { class: 'label' }, h('b', {}, n(r.minutes / 60, 0)), h('span', {}, 'hours'))), h('div', { class: 'tile solid' }, h('div', { class: 'label' }, h('b', {}, `${r.days}`), h('span', {}, `${r.days === 1 ? 'day' : 'days'}, ${r.sites} ${r.sites === 1 ? 'site' : 'sites'}`)))),
      floors.length ? card('Floors', h('ul', { class: 'bars' }, floors.map(([k, v]) => h('li', {}, swatch(k, 2, 2), h('b', {}, FLOOR_NAMES[k]), h('em', {}, n(v, 0)), line(v, most)))), note('Square feet.')) : card('Floors', note('Open a job, add its rooms, and mark each one as it goes down. The square feet add up here.')),
      did.length ? card('Days on each kind of work', h('ul', { class: 'bars' }, did.map(([k, t]) => h('li', {}, swatch({ rolls: 'carpet', wood: 'hardwood' }[k] || k, 2, 2), h('b', {}, t), h('em', {}, `${r.did[k]}`), line(r.did[k], days))))) : card('Kinds of work', note('When you finish a day, tick what you worked on. It shows how much you have done of each.')),
      note('Deleting an old job keeps its square feet here. Good to have when you ask for a raise or start with a new crew.'),
    ],
    action: r.days || r.sqft ? [btn('Share my record', () => shareSheet('My record', words, 'Record'), 'main', 'share')] : null,
  };
}
