// His own record of the hours he worked, week by week. Time only, no pay.

import { num } from './calc.js';
import { addDays, decimal, hm, shiftMinutes, weekOf, weekTotals, weeks } from './hours.js';
import { S, countChange, save, today } from './state.js';
import { uid } from './store.js';
import { ask, btn, card, field, h, icon, live, msg, nav, note, numInput, pickList, picker, redraw, rows, tape, text, tick, toast, toggle } from './ui.js';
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

const add = (e) => { const x = { id: uid(), date: today(), start: '', end: '', lunch: '', jobId: '', site: '', public: false, note: '', ...e }; edited(x); S.hours.list.push(x); keepHours(); return x; };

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
  toast('Finished. Put in your break if you had one.');
}
// Starts or finishes a day right from the job.
export function clockButton(j) {
  const e = running();
  if (!e) return btn('Start work now', () => start(j), 'wide', 'clock');
  return e.jobId === j.id ? [h('p', {}, `Started ${e.date === today() ? '' : `${shortDate(e.date)} `}at ${clock(e.start)}.`), btn('Finish work now', () => finish(e), 'main wide', 'clock')]
    : note(`You are on the clock at ${siteOf(e)}. Finish that one first.`);
}

const span = (e) => (e.end ? `${clock(e.start)} to ${clock(e.end)}${num(e.lunch) ? `, ${Math.floor(num(e.lunch))} min break` : ''}` : `Started ${clock(e.start)}`);
const row = (e) => h('a', { class: 'tap', href: `#/hours/${e.id}` },
  h('span', { class: 'grow' }, h('b', {}, `${e.date ? shortDate(e.date) : 'No date'}, ${siteOf(e)}`), h('span', { class: 'sub' }, e.start ? span(e) : 'Needs times'), e.public && h('span', { class: 'tags' }, h('span', { class: 'tag' }, 'Public job'))),
  h('span', { class: 'big' }, e.end ? decimal(shiftMinutes(e)) : '...', h('small', {}, 'hours')));

const weekName = (w) => `${shortDate(w)} to ${shortDate(addDays(w, 6))}`;
const facts = (t) => rows([['Hours', decimal(t.total), true], t.over > 0 && ['Over 40', decimal(t.over)], t.longDays > 0 && ['Public work past 8 in a day', decimal(t.longDays)]]);
const rule = (t) => [t.over > 0 && msg('warn', `${hm(t.over)} past 40. New Jersey overtime is time and a half past 40 worked in the week.`),
  t.anyPublic && note('Public jobs go by the wage sheet posted at the site. Many pay overtime after 8 hours in a day, and on weekends. Read the sheet.')];

export function viewHours() {
  const week = weekOf(today(), first()), t = weekTotals(S.hours.list, week, first()), e = running();
  const undated = S.hours.list.filter((x) => !x.date);
  const before = weeks(S.hours.list, first()).filter((w) => w !== week);
  return {
    title: 'My hours',
    body: [
      e && card('On the clock', h('p', {}, `${siteOf(e)}, since ${e.date === today() ? '' : `${shortDate(e.date)} `}${clock(e.start)}.`),
        tooLong(e) && msg('warn', 'That is over 16 hours ago. Open it and type the time you finished.'), h('a', { class: 'btn quiet wide', href: `#/hours/${e.id}` }, 'Open it')),
      undated.length > 0 && [msg('warn', 'These need a day before they count.'), h('div', { class: 'stack' }, undated.map(row))],
      card('This week', h('p', { class: 'note' }, weekName(week)), facts(t), rule(t)),
      t.shifts.length ? h('div', { class: 'stack' }, t.shifts.map(row).reverse()) : h('div', { class: 'empty' }, icon('clock'), h('b', {}, 'Nothing this week yet'), 'Tap Start now when you get to the site, or add a day by hand.'),
      t.shifts.length > 0 && btn('Share this week', () => shareWeek(week), 'quiet wide', 'share'),
      before.length > 0 && [h('h2', { class: 'sect' }, 'Earlier weeks'), h('div', { class: 'stack' }, before.map((w) => {
        const x = weekTotals(S.hours.list, w, first());
        return h('a', { class: 'tap', href: `#/hours/week/${w}` }, h('span', { class: 'grow' }, h('b', {}, weekName(w)), h('span', { class: 'tags' }, x.over > 0 && h('span', { class: 'tag' }, `${decimal(x.over)} over 40`), S.hours.ok[w] ? h('span', { class: 'tag pass' }, 'Matches pay stub') : h('span', { class: 'tag' }, 'Not checked yet'))),
          h('span', { class: 'big' }, decimal(x.total), h('small', {}, 'hours')));
      }))],
      h('a', { class: 'btn quiet wide', href: '#/learn/new-jersey' }, icon('book'), 'New Jersey pay and hours'),
      note('This is your own record. Keep it and your pay stubs. New Jersey gives you six years to file a wage complaint.'),
    ],
    tape: tape(() => [[decimal(t.total), 'hours this week'], t.over > 0 && [decimal(t.over), 'over 40']].filter(Boolean)),
    action: [e ? btn('Finish now', () => finish(e), 'main', 'clock') : btn('Start now', () => start(null), 'main', 'clock'), btn('Add a day', () => nav.go(`#/hours/${add({}).id}`), '', 'plus')],
  };
}

export function viewWeek(week) {
  const t = weekTotals(S.hours.list, week, first());
  return {
    title: 'One week', back: '#/hours', nonav: true, sub: weekName(week),
    body: [card(null, facts(t), rule(t)), h('div', { class: 'stack' }, t.shifts.map(row)),
      tick(!!S.hours.ok[week], 'Matches my pay stub', 'Check the hours and the overtime on the stub against this.', () => { if (S.hours.ok[week]) delete S.hours.ok[week]; else S.hours.ok[week] = true; keepHours(); nav.render(); })],
    tape: tape(() => [[decimal(t.total), 'hours'], t.over > 0 && [decimal(t.over), 'over 40']].filter(Boolean)),
    action: [btn('Share this week', () => shareWeek(week), 'main', 'share')],
  };
}

function shareWeek(week) {
  const t = weekTotals(S.hours.list, week, first());
  shareSheet('Hours for the week', [`Hours, ${weekName(week)}`, '', ...t.shifts.map((e) => `${shortDate(e.date)}: ${e.end ? `${decimal(shiftMinutes(e))} hours, ${span(e)}` : span(e)}, ${siteOf(e)}${e.note ? ` (${e.note})` : ''}`), '',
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
      card('Where', jobs.length > 0 && pickList(e, 'jobId', 'Job', [['', 'Somewhere else'], ...jobs.map((j) => [j.id, j.name || 'Untitled job'])], place), !S.jobs.some((j) => j.id === e.jobId) && text(e, 'site', 'Site name', { caps: 'words' }),
        toggle(e, 'public', 'Public job', 'A school, town or state building.'), text(e, 'note', 'Note', { ph: 'Stayed late to finish the hall' })),
      btn('Delete this day', async () => { if (await ask('Delete these hours?', 'This cannot be undone.', 'Delete')) { S.hours.list = S.hours.list.filter((x) => x !== e); keepHours(); nav.go('#/hours'); } }, 'bad wide', 'trash'),
    ],
    tape: tape(() => { const m = shiftMinutes(e); return [[decimal(m), 'hours'], m % 60 > 0 && [hm(m), '']].filter(Boolean); }),
    action: [btn('Done', () => nav.go('#/hours'), 'main', 'check')],
  };
}
