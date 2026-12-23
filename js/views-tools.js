// Quick answers that need no job: add up areas, check a corner, plan the edge cuts, count leveler bags. Also what goes in his bag.

import { dim, ftIn, inches, levelerBags, num, rowLayout, sixteenths, squareCheck, up } from './calc.js';
import { S, createJob, save, touch } from './state.js';
import { KIT } from './learn.js';
import { uid } from './store.js';
import { btn, card, checklist, dims, dropBtn, h, icon, live, msg, n, nav, note, number, pickList, redraw, rows, tape } from './ui.js';

const LIST = [
  ['area', 'Add up areas', 'Length times width, as many as you like', 'ruler'],
  ['square', 'Is it square?', 'What the diagonal should be, and how far off it is', 'swap'],
  ['rows', 'First and last row', 'Even cuts at both walls, no slivers', 'layers'],
  ['level', 'Leveler bags', 'From the area, the depth and the bag label', 'tools'],
  ['kit', 'My bag', 'Tick it off before you leave the house', 'bag'],
];

export function viewTools() {
  return {
    title: 'Tools',
    body: [note('Quick math that needs no job. What you type here stays until you change it.'),
      h('div', { class: 'stack' }, LIST.map(([id, name, about, ic]) => h('a', { class: 'tap', href: `#/tools/${id}` }, icon(ic), h('span', { class: 'grow' }, h('b', {}, name), h('span', { class: 'sub' }, about)), icon('next'))))],
  };
}

export function viewTool(id) {
  const make = { area, square, rows: rowTool, level, kit }[id];
  return make ? { back: '#/tools', nonav: true, ...make() } : viewTools();
}

/* ---------- areas ---------- */

function area() {
  const t = (S.tools.area ||= { list: [{ len: dim(), wid: dim() }], waste: '', box: '' });
  const each = (x) => (inches(x.len) * inches(x.wid)) / 144;
  const total = () => t.list.reduce((a, x) => a + each(x), 0);
  const order = () => total() * (1 + num(t.waste) / 100);
  const start = () => {
    const j = createJob();
    t.list.filter(each).forEach((x, i) => j.rooms.push({ id: uid(), kind: 'room', name: `Room ${i + 1}`, areaId: '', matId: '', notes: '', photos: [], pieces: [], doors: [], shape: 'rect',
      len: { ...x.len }, wid: { ...x.wid }, notchLen: dim(), notchWid: dim(), baseOverride: '', run: 'auto', qty: '' }));
    touch(j);
    nav.go(`#/job/${j.id}`);
  };
  return {
    title: 'Add up areas',
    body: [
      t.list.map((x, i) => card(null, h('div', { class: 'row' }, h('h2', { class: 'h grow' }, `Area ${i + 1}`), live(() => `${n(each(x))} sq ft`, 'span', 'note'), t.list.length > 1 && dropBtn(t, 'list', x, `Area ${i + 1}`)), dims(x, 'len', 'Length'), dims(x, 'wid', 'Width'))),
      card('How much', h('div', { class: 'two' }, number(t, 'waste', 'Waste', { unit: '%' }), number(t, 'box', 'Square feet per box', { unit: 'sq ft', ph: 'Carton' })),
        live(() => rows([['Floor', `${n(total())} sq ft, ${n(total() / 9)} sq yd`], num(t.waste) > 0 && ['With waste', `${n(order())} sq ft`], num(t.box) > 0 && ['Boxes', String(up(order() / num(t.box))), true]]))),
      h('div', { class: 'two' }, btn('Clear', () => { S.tools.area = undefined; save('meta', S.tools); nav.render(); }, 'quiet'), btn('Make it a job', () => { if (total()) start(); }, '', 'jobs')),
    ],
    tape: tape(() => [[n(total()), 'sq ft'], [n(total() / 9), 'sq yd'], num(t.box) > 0 && [String(up(order() / num(t.box))), 'boxes']].filter(Boolean)),
    action: [btn('Add another', () => { t.list.push({ len: dim(), wid: dim() }); redraw(); scrollTo(0, document.querySelectorAll('.card')[t.list.length - 1].offsetTop - 70); }, 'main', 'plus')],
  };
}

/* ---------- square ---------- */

function square() {
  const t = (S.tools.square ||= {});
  const now = () => squareCheck(inches(t.a), inches(t.b), inches(t.d));
  return {
    title: 'Is it square?',
    body: [
      card('The two sides', note('Two walls or two chalk lines that meet in a corner.'), dims(t, 'a', 'First side'), dims(t, 'b', 'Second side'),
        live(() => { const q = now(); return q && [rows([['Diagonal, if it is square', sixteenths(q.diagonal), true]]),
          q.triangle > 0 && note(`Or mark ${q.triangle * 3}' along the shorter side and ${q.triangle * 4}' along the longer one. In a square corner the marks are exactly ${q.triangle * 5}' apart.`)]; }, 'div', 'stack')),
      card('What you measured', dims(t, 'd', 'Diagonal, corner to corner'),
        live(() => {
          const q = now();
          if (!q || q.off === null) return null;
          const off = Math.abs(q.off);
          if (off < 1 / 32) return msg('ok', 'Square.');
          if (off > inches(t.a) || off > inches(t.b)) return msg('bad', 'That diagonal cannot fit those sides. Check the numbers.');
          return msg('warn', `Out by ${sixteenths(off)} over the ${ftIn(inches(t.b))} side. The corner is ${q.off > 0 ? 'open, wider than square' : 'closed, tighter than square'}.`);
        })),
    ],
    tape: tape(() => { const q = now(); return [[q ? sixteenths(q.diagonal) : '0"', 'diagonal']]; }),
    action: [btn('Done', () => nav.go('#/tools'), 'main', 'check')],
  };
}

/* ---------- first and last row ---------- */

const FR = [['0', 'None'], ['0.0625', '1/16"'], ['0.125', '1/8"'], ['0.1875', '3/16"'], ['0.25', '1/4"'], ['0.3125', '5/16"'], ['0.375', '3/8"'], ['0.5', '1/2"'], ['0.75', '3/4"']];

function rowTool() {
  const t = (S.tools.rows ||= { joint: '0', gap: '0' });
  const now = () => rowLayout(inches(t.wall), inches(t.piece), Number(t.joint), Number(t.gap));
  return {
    title: 'First and last row',
    body: [
      card(null, dims(t, 'wall', 'Wall to wall, across the rows'), dims(t, 'piece', 'Width of one plank or tile'),
        h('div', { class: 'two' }, pickList(t, 'joint', 'Grout joint', FR.slice(0, 8)), pickList(t, 'gap', 'Gap at each wall', FR))),
      card('Even on both sides', live(() => {
        const q = now();
        if (!q) return note('Type both sizes.');
        if (q.one) return rows([['One row, cut to', sixteenths(q.edge, false), true]]);
        const half = inches(t.piece) / 2, full = Math.abs(q.edge - inches(t.piece)) < 1 / 32;
        return [
          full ? msg('ok', `It works out to ${q.rows} full rows with nothing to cut.`) : rows([['Cut the first and last row to', sixteenths(q.edge, false), true], ['Full rows between them', String(q.full)], q.full > 0 && ['First full row starts', `${sixteenths(q.first)} from the wall`]].filter(Boolean)),
          !full && note(`If the first row goes down full width instead, the last one is ${sixteenths(q.last, false)}${q.last < half - 0.03 ? ', less than half a piece' : ''}.`)];
      }, 'div', 'stack')),
      note('For tile, ANSI A108.02 says to center and balance the room where you can, and usually not to cut smaller than half a tile. Plank makers set their own smallest row, so check the instructions. Measure both ends of the room first. Walls are rarely parallel.'),
    ],
    tape: tape(() => { const q = now(); return q ? [[sixteenths(q.edge, false), q.one ? 'one row' : 'edge rows'], !q.one && [String(q.full), 'full rows']].filter(Boolean) : [['0"', 'edge rows']]; }),
    action: [btn('Done', () => nav.go('#/tools'), 'main', 'check')],
  };
}

/* ---------- leveler ---------- */

const DEEP = [['0.0625', '1/16"'], ['0.125', '1/8"'], ['0.1875', '3/16"'], ['0.25', '1/4"'], ['0.375', '3/8"'], ['0.5', '1/2"'], ['0.625', '5/8"'], ['0.75', '3/4"'], ['1', '1"'], ['1.25', '1 1/4"'], ['1.5', '1 1/2"'], ['2', '2"'], ['3', '3"']];

function level() {
  const t = (S.tools.level ||= { sqft: '', depth: '0.25', cover: '', at: '0.125' });
  const now = () => levelerBags(num(t.sqft), Number(t.depth), num(t.cover), Number(t.at));
  return {
    title: 'Leveler bags',
    body: [
      card('The floor', number(t, 'sqft', 'Area to level', { unit: 'sq ft' }), pickList(t, 'depth', 'Average depth', DEEP), note('Average it from a few spots. A deep corner counts for more than it looks.')),
      card('The bag', h('div', { class: 'two' }, number(t, 'cover', 'One bag covers', { unit: 'sq ft', ph: 'Label' }), pickList(t, 'at', 'At this thickness', DEEP.slice(0, 9)))),
      card('How many', live(() => { const q = now(); return rows([['Bags', q.bags ? String(q.bags) : 'Needs the label', true], ['To fill', `${n(q.cuft, 2)} cu ft`], q.perBag > 0 && ['One bag makes', `${n(q.perBag, 2)} cu ft`]]); }), note('Rounded up to full bags, with nothing added for spills.')),
    ],
    tape: tape(() => { const q = now(); return [[String(q.bags), q.bags === 1 ? 'bag' : 'bags'], [n(q.cuft, 2), 'cu ft']]; }),
    action: [btn('Done', () => nav.go('#/tools'), 'main', 'check')],
  };
}

/* ---------- his bag ---------- */

function kit() {
  const list = (S.kit.list ||= KIT.map((t) => ({ id: uid(), text: t, done: false }))), left = () => list.filter((x) => !x.done).length;
  return {
    title: 'My bag',
    body: [note('A starting list. Every crew is different, so ask your lead what to carry, then change this to match.'),
      card(null, checklist(S.kit, 'list', { id: 'kit', label: 'Something to carry', ph: 'Something to carry' }))],
    tape: tape(() => [[String(left()), 'left to pack']]),
    action: [btn('Done', () => nav.go('#/tools'), 'main', 'check'), btn('Untick all', () => { list.forEach((x) => { x.done = false; }); redraw(); }, '', 'undo')],
  };
}
