// Checks before and during the job: the old floor, moisture tests and floor prep.

import { isBlank, jobTotals, moistureStatus, num, testsNeeded } from './calc.js';
import { METHODS } from './job-pdf.js';
import { today } from './state.js';
import { uid } from './store.js';
import { btn, card, checklist, dropBtn, field, foldAs, h, icon, live, msg, n, note, numInput, number, openFold, picker, redraw, seg, stack, text, toggle } from './ui.js';
import { sendMoisture } from './views-send.js';

const learn = (id, label) => h('a', { class: 'btn link', href: `#/learn/${id}` }, icon('book'), label);

function oldFloor(j) {
  const s = j.safe;
  return card('Is an old floor coming up?', seg('', [['no', 'No'], ['yes', 'Yes']], s.old, (v) => { s.old = v; redraw(); }),
    s.old === 'yes' && [
      s.ok ? msg('ok', 'Cleared to remove. Stop again if you hit a different layer or black glue, or if tiles start breaking a lot.')
        : msg('bad', 'Do not cut, sand, scrape, drill or sweep it yet. Old floors and black glue can hold asbestos, and only a lab can tell.'),
      toggle(s, 'ok', 'My lead says it was tested and I can remove it', 'In New Jersey, asbestos flooring only comes out with a state license or exemption, and trained people.', redraw),
      s.ok && text(s, 'who', 'Who said so, and when', { ph: 'Name and date' }),
      learn('old-floor', 'Old floors and black glue')],
    s.old !== 'yes' && note('Look for old tile or black glue under carpet too. If you find some, change this to Yes.'));
}

// Lab work is a tick. Material also takes a count, and shows up on the material check.
const PREP = [['Scrape and vacuum'], ['Remove old glue'], ['Grind high spots'], ['Patch cracks and holes'], ['Primer', 'mat', 'each'], ['Patch', 'mat', 'bag'], ['Leveler', 'mat', 'bag'], ['Last vacuum before glue']]
  .map(([name, cls = 'lab', unit = 'flat']) => ({ name, cls, unit, qty: '' }));

function prep(j) {
  const has = (re) => j.extras.prep.some((p) => !p.done && re.test(p.name || ''));
  return card('Floor prep',
    checklist(j.extras, 'prep', { id: 'prep', label: 'Something to do to the floor', ph: 'Something to do to the floor', more: PREP, make: (name) => ({ name, cls: 'lab', unit: 'flat', qty: '' }),
      extra: (p) => p.cls === 'mat' && !p.done && number(p, 'qty', `${p.name || 'Material'}, how much`, { unit: { bag: 'bags', sqft: 'sq ft', lf: 'ft' }[p.unit] || undefined }) }),
    has(/grind|sand|scarif|cut|saw|drill/i) && [msg('warn', 'New Jersey bans dry grinding and dry cutting of masonry unless water cannot be used on that job. Ask how this one is being done before anyone starts.'), learn('dust', 'Concrete and tile dust')],
    has(/glue|adhesive|scrape|cutback/i) && j.safe.old !== 'no' && !j.safe.ok && msg('warn', 'Old glue can hold asbestos. Answer the old floor question above first.'),
    learn('prep', 'Getting the floor ready'));
}

export function viewChecks(j) {
  const x = j.extras, slab = () => (isBlank(x.slab) ? jobTotals(j).sqft : num(x.slab));
  return {
    title: 'Checks',
    body: [
      oldFloor(j), prep(j),
      h('h2', { class: 'sect' }, 'Moisture tests', j.moisture.length > 0 && h('small', {}, `${j.moisture.length} logged`)),
      live(() => { const need = testsNeeded(slab()), have = j.moisture.length; return need > 0 && have < need && msg('warn', `${need} tests needed for ${n(slab(), 0)} sq ft. ${have} logged.`); }, 'div', 'group'),
      stack(j.moisture.map((e, i) => {
        const [, unit] = METHODS[e.method] || METHODS.rh;
        const how = () => { const st = moistureStatus(e); return [e.place, st === 'pass' ? 'Pass' : st === 'fail' ? 'Over the limit' : 'Needs a reading and a limit'].filter(Boolean).join(', '); };
        return foldAs(`moist-${e.id}`, `Test ${i + 1}`, live(how, 'span'), false,
          h('div', { class: 'two' }, picker(e, 'date', 'Date', 'date'), text(e, 'place', 'Where', { ph: 'Room or grid' })),
          field('Test', h('select', { onchange: (v) => { e.method = v.target.value; redraw(); } }, Object.entries(METHODS).map(([k, [t]]) => h('option', { value: k, selected: k === e.method }, t)))),
          h('div', { class: 'two' }, number(e, 'value', 'Reading', { unit }), number(e, 'limit', 'Highest allowed', { unit }), number(e, 'temp', 'Air temp', { unit: '\u00b0F' }), number(e, 'humid', 'Room humidity', { unit: '%' })),
          live(() => moistureStatus(e) === 'fail' && msg('bad', 'Over the limit. Tell your lead before any glue goes down.')),
          text(e, 'note', 'Notes'), h('div', { class: 'row links' }, dropBtn(j, 'moisture', e, `Test ${i + 1}`)));
      }),
      h('button', { type: 'button', class: 'tap', onclick: () => { const last = j.moisture.at(-1), id = uid(); j.moisture.push({ id, date: today(), place: '', method: last?.method || 'rh', value: '', limit: last?.limit || '', temp: '', humid: '', note: '' }); openFold(`moist-${id}`); redraw(); } }, h('span', { class: 'grow' }, h('b', {}, 'Log a moisture test')), icon('plus')),
      j.moisture.length > 0 && h('button', { type: 'button', class: 'tap', onclick: () => sendMoisture(j) }, h('span', { class: 'grow' }, h('b', {}, 'Share the moisture log')), icon('share')),
      foldAs('moist-how', 'How many tests?', 'And where the limit comes from', false,
        field('Concrete to test', numInput(x, 'slab', { unit: 'sq ft', ph: n(jobTotals(j).sqft) }), 'Leave blank to use everything you measured.'),
        live(() => { const need = testsNeeded(slab()); return need > 0 && h('p', {}, `${need} tests for ${n(slab(), 0)} sq ft.`); }),
        note('Three for the first 1,000 sq ft, then one for each additional 1,000. Write down what the tester reads. The limit comes from the flooring or glue maker, so ask your lead for it.'))),
    ],
  };
}
