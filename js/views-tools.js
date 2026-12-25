// The Tools screen, and the first set of tools: tape math, timers, areas, corners, edge rows, leveler bags and his bag. The rest are in views-site.js.

import { dim, evenMarks, ftIn, inches, levelerBags, num, rowLayout, sixteenths, squareCheck, tapeSum, up } from './calc.js';
import { S, save } from './state.js';
import { KIT } from './learn.js';
import { uid } from './store.js';
import { app, btn, card, checklist, dims, dropBtn, every, h, icon, live, msg, n, nav, note, number, pickList, redraw, rows, s, sheet, stack, tape, text, toast } from './ui.js';
import { startJob } from './views-jobs.js';
import { letSleep, stayAwake } from './views-pickle.js';
import { air, angles, answer, bags, base, cartonTool, convert, doors, glue, layout, punch, roll, spacing, stairs, trips } from './views-site.js';

// Each one: its address, its picture and its name. A name with a # goes to a page outside Tools.
const TOOLS = [
  ['Measure', [['math', 'math', 'Tape math'], ['convert', 'convert', 'Convert'], ['area', 'area', 'Add up areas']]],
  ['Lay it out', [['layout', 'layout', 'Room layout'], ['rows', 'rows', 'First and last row'], ['square', 'square', 'Is it square?'], ['spacing', 'spacing', 'Even spacing'], ['angles', 'angle', 'Angle cuts'], ['#/learn/patterns', 'turn', 'Tile patterns']]],
  ['How much to bring', [['cartons', 'cartons', 'Cartons'], ['roll', 'roll', 'Off the roll'], ['glue', 'glue', 'Glue'], ['base', 'base', 'Cove base'], ['stairs', 'stairs', 'Stairs'], ['doors', 'door', 'Doorways'], ['level', 'level', 'Leveler bags'], ['bags', 'sack', 'Bags'], ['trips', 'cart', 'Cart trips']]],
  ['On the job', [['timers', 'timer', 'Timers'], ['punch', 'punch', 'Punch list'], ['air', 'air', 'Room air'], ['kit', 'bag', 'My bag'], ['#/hours', 'clock', 'My hours'], ['#/learn/words', 'book', 'Trade words']]],
];
const QUICKEST = ['math', 'layout', 'cartons', 'glue', 'timers', 'convert', 'punch'];
const toolBtn = ([id, ic, name]) => app(id.startsWith('#') ? id : `#/tools/${id}`, ic, name);

// The ones on the first screen, one tap away.
export const quickTools = () => h('div', { class: 'apps four' }, QUICKEST.map((id) => toolBtn(TOOLS.flatMap(([, l]) => l).find((t) => t[0] === id))), app('#/tools', 'tools', 'All tools'));

export const viewTools = () => ({
  title: 'Tools',
  body: TOOLS.map(([title, list]) => [h('h2', { class: 'sect' }, title), h('div', { class: 'apps' }, list.map(toolBtn))]),
});

export function viewTool(id) {
  const make = { math, timers, area, square, rows: rowTool, level, kit, layout, cartons: cartonTool, roll, bags, trips, glue, base, stairs, doors, convert, spacing, angles, air, punch }[id];
  return make ? { back: '#/tools', nonav: true, ...make() } : viewTools();
}

/* ---------- tape math ---------- */

function math() {
  const t = (S.tools.math ||= { list: [{ op: '+', d: dim() }, { op: '+', d: dim() }], split: '' });
  if (!t.list.some((x) => inches(x.d))) t.list.forEach((x) => { x.op = '+'; }); // nothing typed yet, so it starts on plus
  const total = () => tapeSum(t.list), show = (v) => `${v < 0 ? '-' : ''}${sixteenths(Math.abs(v))}`;
  return {
    title: 'Tape math',
    body: [
      h('section', { class: 'hero calc' }, h('div', { class: 'say' }, live(() => [h('b', { class: 'figure' }, show(total())), h('span', {}, total() < 0 ? 'Below zero. You took away more than you had.' : `${n(Math.abs(total()), 4)} inches`)], 'div', 'stack'))),
      card(null, t.list.map((x, i) => h('div', { class: 'part' }, i > 0 && h('div', { class: 'row' }, h('div', { class: 'seg grow', role: 'group', 'aria-label': 'Add or take away' }, [['+', '+ Add'], ['-', '\u2212 Take away']].map(([op, say]) => h('button', { type: 'button', 'aria-pressed': String(x.op === op), onclick: () => { x.op = op; redraw(); } }, say))), t.list.length > 2 && dropBtn(t, 'list', x, 'Size')), dims(x, 'd', i ? 'This much' : 'Start with', null, true))),
        h('div', { class: 'two' }, btn('Add another', () => { t.list.push({ op: '+', d: dim() }); redraw(); }, '', 'plus'), btn('Clear', () => { S.tools.math = undefined; save('meta', S.tools); nav.render(); scrollTo(0, 0); }, 'quiet'))),
      card('Split it evenly', number(t, 'split', 'How many spaces', { whole: true, ph: '2 finds the center' }), live(() => { const e = evenMarks(total(), t.split); return e && [rows([['Each space', sixteenths(e.each), true]]), h('p', {}, `Mark at ${e.marks.slice(0, 12).map((m) => sixteenths(m)).join(', ')}${e.marks.length > 12 ? ' and so on' : ''}.`), note('To the nearest sixteenth. Measure every mark from the same end so small errors do not pile up.')]; }, 'div', 'stack')),
    ],
    tape: tape(() => [[show(total()), 'total']], 'later'),
  };
}

/* ---------- timers ---------- */

let sound;
function beep() {
  navigator.vibrate?.([300, 150, 300]);
  if (sound?.state !== 'running') return;
  for (let i = 0; i < 6; i++) {
    const o = sound.createOscillator(), g = sound.createGain(), at = sound.currentTime + i * 0.35;
    o.type = 'square'; o.frequency.value = i % 2 ? 1175 : 880;
    g.gain.setValueAtTime(0.18, at); g.gain.setValueAtTime(0, at + 0.22);
    o.connect(g).connect(sound.destination); o.start(at); o.stop(at + 0.24);
  }
}
// Runs every second on any screen, so a timer still goes off while he is looking at something else.
export function checkTimers() {
  const due = S.timers.list.filter((t) => t.end && !t.rang && t.end <= Date.now());
  if (!due.length) return;
  due.forEach((t) => { t.rang = true; });
  save('meta', S.timers);
  beep();
  toast(`${due.map((t) => t.name).join(' and ')}: time is up`, 'Timers', () => nav.go('#/tools/timers'), true);
  if (location.hash === '#/tools/timers') nav.render();
}
export function startTimer(name, min) {
  try { sound ||= new AudioContext(); sound.resume(); } catch { /* no sound on this phone, so it only shows on the screen */ }
  let room = 11; // finished ones drop off the end. One that is still running never does
  S.timers.list = [{ id: uid(), name: name.trim() || 'Timer', min, end: Date.now() + min * 6e4, rang: false }, ...S.timers.list.filter((x) => room-- > 0 || !x.rang)];
  save('meta', S.timers);
}
const QUICK = [['Mix', 3], ['Glue check', 15], ['Glue check', 30], ['Break', 30], ['Primer', 180]];
const face = (ms) => { const x = Math.max(0, Math.ceil(ms / 1000)), hr = Math.floor(x / 3600); return `${hr ? `${hr}:` : ''}${String(Math.floor((x % 3600) / 60)).padStart(hr ? 2 : 1, '0')}:${String(x % 60).padStart(2, '0')}`; };

function timers() {
  const t = S.timers, own = (S.tools.timer ||= { name: '', min: '' });
  const start = (name, min) => {
    if (!min) { toast('Type how many minutes.'); return; }
    startTimer(name, min);
    nav.render(); scrollTo(0, 0);
  };
  const ownSheet = () => sheet('Your own timer', (close) => [text(own, 'name', 'What for', { ph: 'Second coat' }), number(own, 'min', 'Minutes', { unit: 'min', whole: true }), btn('Start it', () => { const m = Math.min(1440, num(own.min)); if (m) close(); start(own.name, m); }, 'main wide', 'timer')]);
  if (t.list.some((x) => !x.rang)) stayAwake(); else letSleep();
  return {
    title: 'Timers',
    body: [
      t.list.map((x) => {
        const big = h('div', { class: 'time' }), end = new Date(x.end).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
        const set = () => { big.textContent = x.rang || x.end <= Date.now() ? 'Time' : face(x.end - Date.now()); };
        set(); every(500, set);
        return h('section', { class: 'punch' }, h('p', {}, `${x.name}, ${x.min} min. ${x.rang ? 'It ended' : 'Up'} at ${end}.`), big, h('div', { class: 'two' }, btn('Again', () => { t.list = t.list.filter((y) => y !== x); start(x.name, x.min); }, '', 'undo'), btn(x.rang ? 'Clear' : 'Stop', () => { t.list = t.list.filter((y) => y !== x); save('meta', t); nav.render(); }, '', 'trash')));
      }),
      h('h2', { class: 'sect' }, 'Tap one to start it'),
      h('div', { class: 'quick' }, QUICK.map(([name, min]) => h('button', { type: 'button', onclick: () => start(name, min) }, h('b', {}, min >= 60 ? `${min / 60} hr` : `${min} min`), h('span', {}, name))), h('button', { type: 'button', onclick: ownSheet }, icon('plus'), h('span', {}, 'Your own'))),
      note('These are just handy lengths. The label on the pail or the bag has the real time.'),
      note('Keep the app open and the ringer on. A phone that is locked or in another app stays quiet, and the timer shows as done when you come back.'),
    ],
  };
}

/* ---------- areas ---------- */

function area() {
  const t = (S.tools.area ||= { list: [{ len: dim(), wid: dim() }], waste: '', box: '' });
  const each = (x) => (inches(x.len) * inches(x.wid)) / 144;
  const total = () => t.list.reduce((a, x) => a + each(x), 0);
  const order = () => total() * (1 + num(t.waste) / 100);
  const start = () => startJob({ rooms: t.list.filter(each).map((x, i) => ({ id: uid(), kind: 'room', name: `Room ${i + 1}`, areaId: '', matId: '', notes: '', photos: [], pieces: [], doors: [], shape: 'rect',
    len: { ...x.len }, wid: { ...x.wid }, notchLen: dim(), notchWid: dim(), baseOverride: '', run: 'auto', qty: '' })) });
  return {
    title: 'Add up areas',
    body: [
      t.list.map((x, i) => card(null, h('div', { class: 'row' }, h('h2', { class: 'h grow' }, `Area ${i + 1}`), live(() => `${n(each(x))} sq ft`, 'span', 'note'), t.list.length > 1 && dropBtn(t, 'list', x, `Area ${i + 1}`)), dims(x, 'len', 'Length'), dims(x, 'wid', 'Width'))),
      card('How much', h('div', { class: 'two' }, number(t, 'waste', 'Waste', { unit: '%' }), number(t, 'box', 'Square feet per box', { unit: 'sq ft', ph: 'Carton' })),
        live(() => rows([['Floor', `${n(total())} sq ft, ${n(total() / 9)} sq yd`], num(t.waste) > 0 && ['With waste', `${n(order())} sq ft`], num(t.box) > 0 && ['Boxes', String(up(order() / num(t.box))), true]]))),
      h('div', { class: 'two' }, btn('Clear', () => { S.tools.area = undefined; save('meta', S.tools); nav.render(); }, 'quiet'), btn('Make it a job', () => { if (total()) start(); else toast('Type a length and a width first.'); }, '', 'jobs')),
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
      answer(() => { const q = now(); return q ? [sixteenths(q.diagonal), 'corner to corner, if it is square'] : 'Type the two sides'; }),
      card('The two sides', note('Two walls or two chalk lines that meet in a corner.'), dims(t, 'a', 'First side'), dims(t, 'b', 'Second side'),
        live(() => { const q = now(); return q && [corner(inches(t.a), inches(t.b)), 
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
    tape: tape(() => { const q = now(); return [[q ? sixteenths(q.diagonal) : '0"', 'diagonal']]; }, 'later'),
  };
}

// The corner, its two sides and the diagonal, to scale.
function corner(a, b) {
  const k = 170 / Math.max(a, b), w = Math.max(30, a * k), t = Math.max(30, b * k);
  return s('svg', { class: 'sketch', viewBox: `-12 -12 ${w + 24} ${t + 24}`, 'aria-hidden': 'true' }, s('rect', { class: 'floor', x: 0, y: 0, width: w, height: t }), s('line', { class: 'seam', x1: 0, y1: t, x2: w, y2: 0 }), s('path', { class: 'arrow', d: 'M0 14H14V0' }));
}

/* ---------- first and last row ---------- */

// The rows across the room to scale, with the cut ones in yellow.
function rowPicture(q, wall) {
  const W = 340, H = Math.min(230, Math.max(90, wall * 0.9)), k = H / wall, list = [];
  if (q.one) list.push([0, H, 'edge']);
  else {
    const each = q.full ? (wall - 2 * q.first) / q.full : 0;
    list.push([0, q.first * k, 'edge']);
    for (let i = 0; i < Math.min(q.full, 60); i++) list.push([(q.first + i * each) * k, each * k, 'floor']);
    list.push([H - q.first * k, q.first * k, 'edge']);
  }
  const say = (y, t) => s('text', { x: W / 2, y: y + 6, 'font-size': 17, 'text-anchor': 'middle' }, t);
  return s('svg', { class: 'sketch', viewBox: `-2 -2 ${W + 4} ${H + 4}`, role: 'img', 'aria-label': q.one ? 'One cut row' : `${q.full} full rows with a cut row at each wall` }, list.map(([y, t, cls]) => s('rect', { class: cls, x: 0, y, width: W, height: Math.max(0.5, t) })), !q.one && q.first * k > 17 && [say((q.first * k) / 2, 'Cut'), say(H - (q.first * k) / 2, 'Cut')]);
}
const FR = [['0', 'None'], ['0.0625', '1/16"'], ['0.125', '1/8"'], ['0.1875', '3/16"'], ['0.25', '1/4"'], ['0.3125', '5/16"'], ['0.375', '3/8"'], ['0.5', '1/2"'], ['0.75', '3/4"']];

function rowTool() {
  const t = (S.tools.rows ||= { joint: '0', gap: '0' });
  const now = () => rowLayout(inches(t.wall), inches(t.piece), Number(t.joint), Number(t.gap));
  return {
    title: 'First and last row',
    body: [
      answer(() => { const q = now(); return !q ? 'Type both sizes' : q.one ? [sixteenths(q.edge, false), 'one row, cut to this'] : Math.abs(q.edge - inches(t.piece)) < 1 / 32 ? ['No cuts', `${q.rows} full rows`] : [sixteenths(q.edge, false), 'for the first row and the last row']; }),
      card(null, dims(t, 'wall', 'Wall to wall, across the rows'), dims(t, 'piece', 'Width of one plank or tile'),
        h('div', { class: 'two' }, pickList(t, 'joint', 'Grout joint', FR.slice(0, 8)), pickList(t, 'gap', 'Gap at each wall', FR))),
      card('Even on both sides', live(() => {
        const q = now();
        if (!q) return note('The rows show here.');
        if (q.one) return note('One row covers it.');
        const half = inches(t.piece) / 2, full = Math.abs(q.edge - inches(t.piece)) < 1 / 32;
        return [!full && q.full <= 60 && rowPicture(q, inches(t.wall)),
          full ? msg('ok', `It works out to ${q.rows} full rows with nothing to cut.`) : rows([['Full rows between them', String(q.full)], q.full > 0 && ['First full row starts', `${sixteenths(q.first)} from the wall`]].filter(Boolean)),
          !full && note(`If the first row goes down full width instead, the last one is ${sixteenths(q.last, false)}${q.last < half - 0.03 ? ', less than half a piece' : ''}.`)];
      }, 'div', 'stack')),
      note('For tile, ANSI A108.02 says to center and balance the room where you can, and usually not to cut smaller than half a tile. Plank makers set their own smallest row, so check the instructions. Measure both ends of the room first. Walls are rarely parallel.'),
    ],
    tape: tape(() => { const q = now(); return q ? [[sixteenths(q.edge, false), q.one ? 'one row' : 'edge rows'], !q.one && [String(q.full), 'full rows']].filter(Boolean) : [['0"', 'edge rows']]; }, 'later'),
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
      answer(() => { const q = now(); return q.bags ? [`${q.bags} ${q.bags === 1 ? 'bag' : 'bags'}`, `to fill ${n(q.cuft, 2)} cubic feet`] : q.cuft ? 'Now type what a bag covers' : 'Type the area'; }),
      card('The floor', number(t, 'sqft', 'Area to level', { unit: 'sq ft' }), pickList(t, 'depth', 'Average depth', DEEP), note('Average it from a few spots. A deep corner counts for more than it looks.')),
      card('The bag', h('div', { class: 'two' }, number(t, 'cover', 'One bag covers', { unit: 'sq ft', ph: 'Label' }), pickList(t, 'at', 'At this thickness', DEEP.slice(0, 9)))),
      note('Rounded up to full bags, with nothing added for spills.'),
    ],
    tape: tape(() => { const q = now(); return [[String(q.bags), q.bags === 1 ? 'bag' : 'bags'], [n(q.cuft, 2), 'cu ft']]; }, 'later'),
  };
}

/* ---------- his bag ---------- */

function kit() {
  const list = (S.kit.list ||= KIT.map((t) => ({ id: uid(), text: t, done: false }))), left = () => list.filter((x) => !x.done).length;
  return {
    title: 'My bag', sub: left() ? `${left()} left to pack` : 'All packed',
    body: [card(null, checklist(S.kit, 'list', { id: 'kit', label: 'Something to carry', ph: 'Something to carry', quiet: true, after: list.some((x) => x.done) && btn('Untick all', () => { list.forEach((x) => { x.done = false; }); redraw(); }, 'link') })),
      note('A starting list. Every crew is different, so ask your lead what to carry, then change this to match.')],
  };
}
