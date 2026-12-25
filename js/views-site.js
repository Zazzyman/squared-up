// The tools for the floor itself: layout, cartons, glue, base, stairs, doorways, converting, spacing, angles, the air log and the punch list.
// Each one is a few boxes and one answer. Any number that depends on the product is typed in from its label.

import { CUT_EXTRA, KINDS, airCheck, bagsFor, baseFor, cartTrips, cartons, dim, diagonalTile, doorStrips, evenGaps, evenMarks, ftIn, glueFor, inches, isBlank, miter, num, rollPlan, roomLayout, runDir, sixteenths, spacesUnder, stairsFor, taper } from './calc.js';
import { todaysJobs } from './record.js';
import { S, removePhoto, save, today } from './state.js';
import { uid } from './store.js';
import { ask, btn, card, dims, dropBtn, field, foldAs, h, icon, live, n, nav, note, number, photoGrid, handPhotos, msg, pickList, redraw, rows, s, seg, sheet, stack, tape, text, toast } from './ui.js';
import { cutList, roomSketch, tightNotes } from './sketch.js';
import { shareSheet } from './views-send.js';
import { startTimer } from './views-tools.js';
import { clock, shortDate } from './words.js';

const tall = (v) => sixteenths(v), flat = (v) => sixteenths(v, false);
const many = (c, one, more = `${one}s`) => `${n(c)} ${c === 1 ? one : more}`;

// The answer, big, at the top. make gives [answer, what it is], or a few words on what to type.
export const answer = (make) => h('section', { class: 'hero calc' }, live(() => { const a = make(); return Array.isArray(a) ? [h('b', { class: String(a[0]).length > 13 ? 'figure long' : 'figure' }, a[0]), h('span', {}, a[1])] : [h('b', { class: 'mid' }, a)]; }, 'div', 'say'));
// A tool page. The answer also shows in the strip at the bottom once the top has scrolled away.
export function page(key, title, make, ...body) {
  return {
    title, body: [answer(make), ...body],
    tape: tape(() => { const a = make(); return Array.isArray(a) ? [[a[0], '']] : []; }, 'later'),
    menu: [title, [['Clear these numbers', 'undo', () => { S.tools[key] = undefined; save('meta', S.tools); nav.render(); scrollTo(0, 0); }]]],
  };
}

/* ---------- room layout ---------- */

const SIZES = [['12x12', '12 x 12 in.'], ['18x18', '18 x 18 in.'], ['24x24', '24 x 24 in.'], ['24x12', '12 x 24 in.'], ['36x18', '18 x 36 in.'], ['', 'Other size']];
const JOINTS = [['0', 'None'], ['0.0625', '1/16"'], ['0.125', '1/8"'], ['0.1875', '3/16"'], ['0.25', '1/4"'], ['0.375', '3/8"'], ['0.5', '1/2"']];

export function layout() {
  const t = (S.tools.layout ||= { len: dim(), wid: dim(), size: '24x24', turn: false, joint: '0' });
  const now = () => {
    const [a, b] = t.size ? t.size.split('x').map(Number) : [inches(t.pl), inches(t.pw)];
    return roomLayout(inches(t.len), inches(t.wid), t.turn ? b : a, t.turn ? a : b, Number(t.joint));
  };
  const [a, b] = t.size ? t.size.split('x') : ['a', 'b'];
  const cut = (r) => (r.exact ? 'Full tiles, no cut' : flat(r.edge));
  return page('layout', 'Room layout',
    () => { const q = now(); if (!q) return !t.size && inches(t.len) && inches(t.wid) ? 'Type the tile size' : 'Type the room size'; const L = q.long, W = q.wide; return L.exact && W.exact ? ['No cuts', 'full tiles from wall to wall'] : [L.exact ? flat(W.edge) : W.exact || flat(L.edge) === flat(W.edge) ? flat(L.edge) : `${flat(L.edge)} and ${flat(W.edge)}`, 'cut tiles at the walls, the same on both sides']; },
    card('The room', dims(t, 'len', 'Length'), dims(t, 'wid', 'Width')),
    card('The tile', pickList(t, 'size', 'Size', SIZES, redraw), !t.size && [dims(t, 'pl', 'Along the length'), dims(t, 'pw', 'Along the width')],
      a !== b && t.size && seg('Long side runs', [[false, 'Along the length'], [true, 'Along the width']], t.turn, (v) => { t.turn = v; redraw(); }), pickList(t, 'joint', 'Grout joint', JOINTS)),
    live(() => {
      const q = now();
      if (!q) return null;
      const { long: L, wide: W } = q, len = inches(t.len), wid = inches(t.wid);
      return card('How it lays out', layoutPicture(q, len, wid),
        rows([[`Cut along the ${tall(wid)} walls`, cut(L), true], [`Cut along the ${tall(len)} walls`, cut(W), true], ['Center of the length', tall(L.mid)], ['Center of the width', tall(W.mid)], ['Tiles to lay', n(q.tiles, 0)]]),
        !L.one && !W.one && h('p', {}, L.onEdge && W.onEdge ? 'Start with the corner of a tile where the two lines cross.' : !L.onEdge && !W.onEdge ? 'Center the first tile where the two lines cross.' : 'Center the first tile on one line, with its edge on the other. The picture shows which.'),
        note('Snap a line across each center. Check the walls at both ends first. They are rarely parallel. Cut tiles count as whole ones, and nothing is added for waste.'));
    }, 'div', 'group'));
}

// The room to scale: cut tiles in yellow, the two center lines dashed.
function layoutPicture(q, len, wid) {
  const W = 340, k = W / len, H = Math.min(300, Math.max(70, wid * k)), ky = H / wid;
  const lines = (r, total, scale) => { if (r.one || r.full > 60) return []; const each = r.full ? (total - 2 * r.edge) / r.full : 0; return Array.from({ length: r.full + 1 }, (_, i) => (r.edge + i * each) * scale); };
  const xs = lines(q.long, len, k), ys = lines(q.wide, wid, ky);
  const a = q.long.one || q.long.exact ? 0 : q.long.edge * k, b = q.wide.one || q.wide.exact ? 0 : q.wide.edge * ky;
  return s('svg', { class: 'sketch plan', viewBox: `-3 -3 ${W + 6} ${H + 6}`, role: 'img', 'aria-label': `The room with ${q.long.rows} tiles along and ${q.wide.rows} across, cut tiles at the walls` },
    s('rect', { class: 'rim', x: 0, y: 0, width: W, height: H }), s('rect', { class: 'mid', x: a, y: b, width: W - 2 * a, height: H - 2 * b }),
    s('path', { class: 'grid', d: `${xs.map((x) => `M${x} 0V${H}`).join('')}${ys.map((y) => `M0 ${y}H${W}`).join('')}M0 0H${W}V${H}H0z` }),
    s('path', { class: 'seam', d: `M${W / 2} -3V${H + 3}M-3 ${H / 2}H${W + 3}` }));
}

/* ---------- cartons ---------- */

// Length and width, or an area he already has.
const areaBoxes = (t) => [seg('', [['size', 'Length and width'], ['sqft', 'Square feet']], t.how, (v) => { t.how = v; redraw(); }),
  t.how === 'sqft' ? number(t, 'sqft', 'Area', { unit: 'sq ft' }) : [dims(t, 'len', 'Length'), dims(t, 'wid', 'Width')]];
const areaOf = (t) => (t.how === 'sqft' ? num(t.sqft) : (inches(t.len) * inches(t.wid)) / 144);

export function cartonTool() {
  const t = (S.tools.cartons ||= { how: 'size', len: dim(), wid: dim(), sqft: '', waste: '10', box: '' }), now = () => cartons(areaOf(t), t.waste, num(t.box));
  return page('cartons', 'Cartons',
    () => { const q = now(); return !q.want ? 'Type the room size' : q.count ? [many(q.count, 'carton'), `for ${n(q.want)} sq ft with waste`] : [`${n(q.want)} sq ft`, 'with waste. Now type what one carton covers']; },
    card(null, areaBoxes(t)),
    card('The carton', h('div', { class: 'two' }, number(t, 'box', 'One carton covers', { unit: 'sq ft', ph: 'Label' }), number(t, 'waste', 'Waste', { unit: '%' })), note('Ask your lead how much waste to add. Diagonal and patterns take more.')),
    live(() => { const q = now(); return q.count > 0 && card(null, rows([['Floor', `${n(areaOf(t))} sq ft`], ['With waste', `${n(q.want)} sq ft`], ['The cartons cover', `${n(q.covers)} sq ft`], ['Left over', `${n(q.covers - areaOf(t))} sq ft`]])); }, 'div', 'group'));
}

/* ---------- off the roll ---------- */

const ROLLS = [['144', '12 ft'], ['162', '13 ft 6 in'], ['180', '15 ft'], ['72', '6 ft'], ['', 'Other width']];
export function roll() {
  const t = (S.tools.roll ||= { kind: 'carpet', len: dim(), wid: dim(), wide: '144', own: dim(), run: 'auto' });
  const room = (run = t.run) => ({ id: 'r', kind: 'room', name: 'Room', shape: 'rect', len: t.len, wid: t.wid, pieces: [], run });
  const plan = (r) => rollPlan([r], { kind: t.kind, rollWid: t.wide ? dim(Number(t.wide) / 12) : t.own, trim: CUT_EXTRA, loss: KINDS[t.kind].loss });
  const ready = () => inches(t.len) > 0 && inches(t.wid) > 0 && (!!t.wide || inches(t.own) > 0), seam = (p) => (p.seamLF ? `${n(p.seamLF)} ft of seam` : 'no seam');
  return page('roll', 'Off the roll',
    () => { if (!ready()) return 'Type the room size'; const p = plan(room()); return [ftIn(p.lengthIn), `off a ${ftIn(p.R)} roll, ${n(p.orderSqyd)} sq yd`]; },
    card('The room', dims(t, 'len', 'Length'), dims(t, 'wid', 'Width')),
    card('The roll', seg('', [['carpet', 'Carpet'], ['sheet', 'Sheet vinyl']], t.kind, (v) => { t.kind = v; redraw(); }), pickList(t, 'wide', 'Roll width', ROLLS, redraw), !t.wide && dims(t, 'own', 'How wide')),
    live(() => {
      if (!ready()) return null;
      const r = room(), dir = runDir(r), p = plan(r), other = plan(room(dir === 'len' ? 'wid' : 'len'));
      return [card('How it runs', seg('', [['len', 'Along the length'], ['wid', 'Along the width']], dir, (v) => { t.run = v; redraw(); }), roomSketch(r, p.perRoom.r),
        rows([['Seams', p.seamLF ? `${n(p.seamLF)} ft` : 'None', true], ['Floor', `${n((inches(t.len) * inches(t.wid)) / 144)} sq ft`], ['The other way', `${ftIn(other.lengthIn)}, ${seam(other)}`]]), tightNotes(p)),
      card('The cuts', cutList(p), note(`Every cut has ${CUT_EXTRA} inches extra to trim. Matching a pattern takes more. Show your lead before anything gets cut.`))];
    }, 'div', 'group'));
}

/* ---------- bags ---------- */

export function bags() {
  const t = (S.tools.bags ||= { how: 'sqft', sqft: '', len: dim(), wid: dim(), covers: '', coats: '' }), now = () => bagsFor(areaOf(t), num(t.covers), t.coats);
  return page('bags', 'Bags',
    () => { const q = now(); return !areaOf(t) ? 'Type the area' : q.bags ? [many(q.bags, 'bag'), `for ${n(areaOf(t))} sq ft${num(t.coats) > 1 ? `, ${n(num(t.coats))} coats` : ''}`] : 'Now type what one bag covers'; },
    card(null, areaBoxes(t)),
    card('The bag', h('div', { class: 'two' }, number(t, 'covers', 'One bag covers', { unit: 'sq ft', ph: 'Label' }), number(t, 'coats', 'Coats', { whole: true, ph: '1' })),
      note('For thinset, grout, patch, primer or sealer. Coverage changes with the trowel, the tile size and how thick it goes on, so read the right line of the label.')));
}

/* ---------- cart trips ---------- */

export function trips() {
  const t = (S.tools.trips ||= { count: '', each: '', limit: '' }), now = () => cartTrips(num(t.count), num(t.each), num(t.limit));
  return page('trips', 'Cart trips',
    () => { const q = now(); return !q.total ? 'Type how many and what one weighs' : q.tooHeavy ? 'One of them is too heavy for that cart' : q.trips ? [many(q.trips, 'trip'), `${n(q.atOnce, 0)} at a time, ${n(q.total)} lb in all`] : [`${n(q.total)} lb`, 'in all. Now type what the cart can carry']; },
    card('The stack', h('div', { class: 'two' }, number(t, 'count', 'How many', { whole: true, ph: 'Cartons' }), number(t, 'each', 'One weighs', { unit: 'lb', ph: 'Label' })), live(() => num(t.each) > 50 && msg('warn', 'Over 50 pounds each. Get a second person to lift.'), 'div', 'stack')),
    card('The cart', number(t, 'limit', 'Most it can carry', { unit: 'lb', ph: 'On its plate' }), note('An elevator has a limit too. You and the cart count toward it.')));
}

/* ---------- glue ---------- */

export function glue() {
  const t = (S.tools.glue ||= { how: 'sqft', sqft: '', len: dim(), wid: dim(), per: '', pail: '', open: '', done: '' }), now = () => glueFor(areaOf(t), num(t.per), num(t.pail));
  const start = () => {
    const a = Math.min(1440, num(t.open)), b = Math.min(1440, num(t.done));
    if (!a && !b) { toast('Type the minutes from the label first.'); return; }
    if (b) startTimer('Glue: too late to lay', b);
    if (a) startTimer('Glue: check if it is ready', a);
    nav.go('#/tools/timers');
  };
  return page('glue', 'Glue',
    () => { const q = now(); return !areaOf(t) ? 'Type the area' : q.pails ? [many(q.pails, 'pail'), `${n(q.gallons)} gallons for ${n(areaOf(t))} sq ft`] : q.gallons ? [`${n(q.gallons)} gallons`, `for ${n(areaOf(t))} sq ft`] : 'Now type what a gallon covers'; },
    card(null, areaBoxes(t)),
    card('From the pail', h('div', { class: 'two' }, number(t, 'per', 'A gallon covers', { unit: 'sq ft', ph: 'Label' }), number(t, 'pail', 'Pail size', { unit: 'gal', ph: 'Label' })), note('Coverage goes with the trowel. Use the number for the notch the label calls for. Nothing is added for waste.')),
    card('Open time clock', h('div', { class: 'two' }, number(t, 'open', 'Ready after', { unit: 'min', ph: 'Label' }), number(t, 'done', 'Too late after', { unit: 'min', ph: 'Label' })),
      btn('Glue is down. Start the clock', start, 'main wide', 'timer'), note('This counts from when it was spread. Some labels count the second time from when the glue is ready, so check yours. Heat and dry air shorten both, so touch the glue too.')));
}

/* ---------- cove base ---------- */

export function base() {
  const t = (S.tools.base ||= { how: 'total', walls: '', len: dim(), wid: dim(), doors: '', piece: '4', tube: '', waste: '10', inside: '', outside: '' });
  const walls = () => (t.how === 'total' ? num(t.walls) : (inches(t.len) && inches(t.wid) ? (inches(t.len) + inches(t.wid)) / 6 : 0)), now = () => baseFor(walls(), num(t.doors), t.waste, num(t.piece), num(t.tube));
  return page('base', 'Cove base',
    () => { const q = now(); return !walls() ? 'Type the wall length' : q.pieces ? [many(q.pieces, 'piece'), `for ${n(q.lf)} ft of base${num(t.waste) ? ', with waste' : ''}`] : [`${n(q.want)} ft`, 'of base, with waste']; },
    card('The walls', seg('', [['total', 'Total length'], ['room', 'Room size']], t.how, (v) => { t.how = v; redraw(); }), t.how === 'total' ? number(t, 'walls', 'All the walls, added up', { unit: 'ft' }) : [dims(t, 'len', 'Length'), dims(t, 'wid', 'Width')],
      number(t, 'doors', 'Doorways, total width', { unit: 'ft', hint: 'Taken off the length.' }), h('div', { class: 'two' }, number(t, 'inside', 'Inside corners', { whole: true }), number(t, 'outside', 'Outside corners', { whole: true }))),
    card('The base', h('div', { class: 'two' }, number(t, 'piece', 'Feet per piece', { unit: 'ft' }), number(t, 'waste', 'Waste', { unit: '%' })), number(t, 'tube', 'One tube of glue does', { unit: 'ft', ph: 'From the label' })),
    live(() => { const q = now(); return walls() > 0 && card('What to bring', rows([['Pieces', q.pieces ? String(q.pieces) : 'Type the piece size', true], num(t.inside) > 0 && ['Inside corners', n(num(t.inside), 0)], num(t.outside) > 0 && ['Outside corners', n(num(t.outside), 0)], ['Tubes of glue', q.tubes ? String(q.tubes) : 'Needs the label']]), note('Corners are only counted. Skip them if you bend or cut your own.')); }, 'div', 'group'));
}

/* ---------- stairs ---------- */

export function stairs() {
  const t = (S.tools.stairs ||= { treads: '', risers: '', wide: dim(), deep: dim(), high: dim(), stick: dim() });
  const now = () => stairsFor({ treads: t.treads, risers: t.risers, wide: inches(t.wide), deep: inches(t.deep), high: inches(t.high), stick: inches(t.stick) });
  return page('stairs', 'Stairs',
    () => { const q = now(); return q.sqft ? [`${n(q.sqft)} sq ft`, [q.treads && many(q.treads, 'tread'), q.risers && many(q.risers, 'riser')].filter(Boolean).join(' and ')] : 'Count the steps'; },
    card(null, h('div', { class: 'two' }, number(t, 'treads', 'Treads', { whole: true }), number(t, 'risers', 'Risers', { whole: true })), note('A tread is what you step on. There is usually one more riser than treads.'),
      dims(t, 'wide', 'Stair width'), dims(t, 'deep', 'Tread, front to back'), dims(t, 'high', 'Riser height')),
    card('Nosing', dims(t, 'stick', 'Length of one piece'), live(() => { const q = now(); return q.noseLF > 0 && rows([['Nosing', `${n(q.noseLF)} ft`], q.sticks > 0 && ['Pieces to bring', String(q.sticks), true], ['One strip a tread, cut to', tall(inches(t.wide))]]); })),
    note('Exact sizes, with nothing added for waste or for wrapping the nose. Add a landing as its own area.'));
}

/* ---------- doorways ---------- */

const STRIPS = ['Reducer', 'T-mold', 'Threshold', 'Carpet bar', 'End cap'];
export function doors() {
  const t = (S.tools.doors ||= { list: [{ kind: 'Reducer', w: dim() }], stick: dim() });
  const now = () => doorStrips(t.list, inches(t.stick)), all = () => now().reduce((a, x) => a + x.pieces, 0), lf = () => now().reduce((a, x) => a + x.lf, 0);
  return page('doors', 'Doorways',
    () => (!lf() ? 'Type each doorway' : all() ? [many(all(), 'piece'), `for ${n(lf())} ft across the doorways`] : [`${n(lf())} ft`, 'across the doorways. Now type how long one piece is']),
    card(null, t.list.map((x, i) => h('div', { class: 'part' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, pickList(x, 'kind', `Doorway ${i + 1}`, STRIPS.map((k) => [k, k]))), t.list.length > 1 && dropBtn(t, 'list', x, `Doorway ${i + 1}`)), dims(x, 'w', 'Opening width'))),
      btn('Add a doorway', () => { t.list.push({ kind: t.list.at(-1)?.kind || 'Reducer', w: dim() }); redraw(); }, 'wide', 'plus')),
    card('The strip', dims(t, 'stick', 'Length of one piece')),
    live(() => { const l = now(); return l.length > 0 && card('Cut list', rows(l.map((x) => [h('span', {}, x.kind, h('small', { class: 'sub' }, `Cut ${x.lengths.map(tall).join(', ')}`)), x.pieces ? many(x.pieces, 'piece') : `${n(x.lf)} ft`, true])), note('Measure between the jambs right before you cut. Reducer is for floors at two heights, T-mold for the same height.')); }, 'div', 'group'));
}

/* ---------- converting ---------- */

const WAYS = [['ftin', 'Feet and inches'], ['dec', 'Decimal feet'], ['sqft', 'Square feet'], ['sqyd', 'Square yards']];
export function convert() {
  const t = (S.tools.convert ||= { how: 'ftin', len: dim(), dec: '', sqft: '', sqyd: '' }), v = () => num(t[t.how]);
  const total = () => (t.how === 'ftin' ? inches(t.len) : v() * 12);
  return page('convert', 'Convert',
    () => (t.how === 'ftin' ? (total() ? [`${n(total() / 12, 3)} ft`, `${n(total(), 4)} inches`] : 'Type a length') : !v() ? 'Type a number' : t.how === 'dec' ? [tall(total()), 'to the nearest sixteenth'] : t.how === 'sqft' ? [`${n(v() / 9, 2)} sq yd`, 'square feet divided by 9'] : [`${n(v() * 9, 2)} sq ft`, 'square yards times 9']),
    card(null, seg('I have', WAYS, t.how, (x) => { t.how = x; redraw(); }, 'grid2'), t.how === 'ftin' ? dims(t, 'len', 'Feet and inches', null, true) : number(t, t.how, WAYS.find(([k]) => k === t.how)[1], { unit: { dec: 'ft', sqft: 'sq ft', sqyd: 'sq yd' }[t.how] })),
    ['ftin', 'dec'].includes(t.how) && live(() => total() > 0 && card(null, rows([['Feet and inches', tall(total())], ['Decimal feet', n(total() / 12, 4)], ['Inches', n(total(), 4)], ['Millimeters', n(total() * 25.4, 0)]])), 'div', 'group'));
}

/* ---------- even spacing ---------- */

export function spacing() {
  const t = (S.tools.spacing ||= { how: 'parts', total: dim(), parts: '', most: dim(), count: '', wide: dim() }), all = () => inches(t.total);
  const now = () => {
    if (!all()) return null;
    if (t.how === 'parts') { const e = evenMarks(all(), t.parts); return e && { each: e.each, say: `in each of ${e.marks.length + 1} spaces`, marks: e.marks }; }
    if (t.how === 'most') { const e = spacesUnder(all(), inches(t.most)); return e && e.spaces < 1000 && { each: e.each, say: e.spaces === 1 ? 'one space, end to end' : `in each of ${e.spaces} spaces`, marks: Array.from({ length: e.spaces - 1 }, (_, i) => e.each * (i + 1)) }; }
    const e = evenGaps(all(), t.count, inches(t.wide)); return e && { each: e.gap, bad: !e.fits, say: 'gap at each end and between', marks: e.starts };
  };
  return page('spacing', 'Even spacing',
    () => { const q = now(); return !all() ? 'Type the length' : !q ? 'Now type the next box' : q.bad ? 'They do not fit' : [tall(q.each), q.say]; },
    card(null, dims(t, 'total', 'Wall or line, end to end'), seg('Split it by', [['parts', 'Equal parts'], ['most', 'Most apart'], ['gaps', 'Things']], t.how, (v) => { t.how = v; redraw(); }),
      t.how === 'parts' ? number(t, 'parts', 'How many parts', { whole: true, ph: '2 finds the center' }) : t.how === 'most' ? dims(t, 'most', 'No more than this far apart') : [number(t, 'count', 'How many things', { whole: true }), dims(t, 'wide', 'Width of each one')]),
    live(() => { const q = now(); return q && !q.bad && q.marks.length > 0 && card(t.how === 'gaps' ? 'Each one starts at' : 'Mark at', h('ol', { class: 'marks' }, q.marks.slice(0, 24).map((m) => h('li', {}, tall(m)))), q.marks.length > 24 && note(`And ${q.marks.length - 24} more.`), note('Pull every mark from the same end, so small errors do not pile up.')); }, 'div', 'group'));
}

/* ---------- angles ---------- */

export function angles() {
  const t = (S.tools.angles ||= { how: 'corner', corner: '', out: dim(), over: dim(), piece: dim(), side: dim() });
  const deg = (v) => `${n(v, 1)}\u00b0`, tap = () => taper(inches(t.piece), inches(t.out), inches(t.over));
  return page('angles', 'Angle cuts',
    () => {
      if (t.how === 'corner') { const m = miter(num(t.corner)); return m === null ? 'Type the corner angle' : [deg(m), 'on the saw, for both pieces']; }
      if (t.how === 'wall') { const q = tap(); return q && q.cut ? [flat(q.cut), 'shorter on one side'] : 'Measure how far out it runs'; }
      const x = inches(t.side); return x ? [tall(diagonalTile(x).across), 'corner to corner'] : 'Type the tile size';
    },
    card(null, seg('', [['corner', 'Corner'], ['wall', 'Wall'], ['tile', 'Diagonal']], t.how, (v) => { t.how = v; redraw(); }),
      t.how === 'corner' && [number(t, 'corner', 'Angle of the corner', { unit: '\u00b0', ph: '90 is square' }), h('div', { class: 'chips' }, ['90', '135', '45'].map((v) => h('button', { type: 'button', class: 'chip', onclick: () => { t.corner = v; redraw(); } }, `${v}\u00b0`))), note('For two strips that meet in a corner. A saw set to 0 cuts straight across. Cut one left and one right.')],
      t.how === 'wall' && [dims(t, 'out', 'The wall runs out by', null, true), dims(t, 'over', 'Over this length'), dims(t, 'piece', 'Width of one tile or plank'), live(() => { const q = tap(); return q && q.cut > 0 && rows([['Saw angle', deg(q.angle)]]); }), note('Measure from a straight chalk line to the wall at two spots. The difference is how far it runs out. Mark the long side, then the short side, and cut between them.')],
      t.how === 'tile' && [dims(t, 'side', 'One side of a square tile'), live(() => { const x = inches(t.side); return x > 0 && rows([['Corner to corner', tall(diagonalTile(x).across)], ['Half tile, long edge to the point', tall(diagonalTile(x).half)]]); }), note('A tile cut corner to corner leaves two halves for the walls of a diagonal floor.')]));
}

/* ---------- the air in the room ---------- */

const airSay = (e) => { const c = airCheck(e, S.site.limits), bad = [c.temp === 'low' && 'Too cold', c.temp === 'high' && 'Too hot', c.rh === 'low' && 'Too dry', c.rh === 'high' && 'Too damp'].filter(Boolean); return { bad: bad.length > 0, words: bad.join(', ') || (c.temp || c.rh ? 'In range' : '') }; };
const airNums = (e) => [!isBlank(e.temp) && `${n(num(e.temp))}\u00b0F`, !isBlank(e.rh) && `${n(num(e.rh))}%`].filter(Boolean).join(', ');
const nowTime = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function air() {
  const { air: list, limits: lim } = S.site, t = (S.site.next ||= { temp: '', rh: '', where: '' }), last = list[0];
  const add = () => {
    if (isBlank(t.temp) && isBlank(t.rh)) { toast('Type the temperature or the humidity.'); return; }
    const e = { id: uid(), date: today(), time: nowTime(), ...t }, say = airSay(e);
    list.unshift(e);
    S.site.next = { temp: '', rh: '', where: t.where };
    redraw();
    toast(say.bad ? `Saved. ${say.words}, so tell your lead.` : 'Saved');
  };
  const open = (e) => sheet(`${shortDate(e.date)}, ${clock(e.time)}`, (close) => [h('p', {}, [airNums(e), e.where].filter(Boolean).join('. ')), btn('Remove this reading', () => { close(); S.site.air = S.site.air.filter((x) => x !== e); redraw(); }, 'bad wide', 'trash')]);
  const share = () => shareSheet('Temperature and humidity', ['Temperature and humidity', '', ...list.map((e) => [`${shortDate(e.date)}, ${clock(e.time)}`, e.where, airNums(e), airSay(e).words].filter(Boolean).join(', '))].join('\n'));
  return {
    title: 'Room air',
    body: [
      answer(() => (last ? [airNums(last), [airSay(last).words, last.where, `${shortDate(last.date)}, ${clock(last.time)}`].filter(Boolean).join('. ')] : 'Log the first reading')),
      card(null, h('div', { class: 'two' }, number(t, 'temp', 'Temperature', { unit: '\u00b0F' }), number(t, 'rh', 'Humidity', { unit: '%' })), text(t, 'where', 'Where', { ph: 'Room or site', caps: 'words' }), btn('Save this reading', add, 'main wide', 'check')),
      stack(foldAs('air-limits', 'What the label allows', live(() => { const span = (a, b, u) => (isBlank(a) && isBlank(b) ? '' : isBlank(a) ? `up to ${b}${u}` : isBlank(b) ? `${a}${u} or more` : `${a} to ${b}${u}`); return [span(lim.tempLow, lim.tempHigh, '\u00b0F'), span(lim.rhLow, lim.rhHigh, '%')].filter(Boolean).join(', ') || 'Type it once to check every reading'; }, 'span'), false,
        h('div', { class: 'two' }, number(lim, 'tempLow', 'Lowest temp', { unit: '\u00b0F' }), number(lim, 'tempHigh', 'Highest temp', { unit: '\u00b0F' }), number(lim, 'rhLow', 'Lowest humidity', { unit: '%' }), number(lim, 'rhHigh', 'Highest humidity', { unit: '%' })), note('From the carton or the glue label. Leave a box blank if it has no limit.')),
      list.length > 0 && h('button', { type: 'button', class: 'tap', onclick: share }, h('span', { class: 'grow' }, h('b', {}, 'Send the log')), icon('share'))),
      list.length > 0 && [h('h2', { class: 'sect' }, 'Readings'), stack(list.slice(0, 60).map((e) => { const say = airSay(e); return h('button', { type: 'button', class: 'tap', onclick: () => open(e) }, h('span', { class: 'grow' }, h('b', {}, airNums(e)), h('span', { class: 'sub' }, [`${shortDate(e.date)}, ${clock(e.time)}`, e.where].filter(Boolean).join('. '))), say.words && h('span', { class: `tag ${say.bad ? 'fail' : 'pass'}` }, say.words)); }))],
    ],
  };
}

/* ---------- punch list ---------- */

export const punchOf = (jobId) => S.site.punch.filter((x) => (x.jobId || '') === jobId);
export const openPunch = (jobId) => { S.tools.punchJob = jobId; nav.go('#/tools/punch'); };

export function punch() {
  const jobs = S.jobs.filter((j) => j.status !== 'done' || j.id === S.tools.punchJob || punchOf(j.id).length), box = (S.tools.punch ||= { text: '', where: '' });
  if (S.tools.punchJob === undefined || (S.tools.punchJob && !jobs.some((j) => j.id === S.tools.punchJob))) S.tools.punchJob = todaysJobs(S.jobs, today()).now?.id || '';
  const at = S.tools.punchJob, list = punchOf(at), left = list.filter((x) => !x.done), name = jobs.find((j) => j.id === at)?.name || '';
  const add = () => {
    if (!box.text.trim()) { toast('Type what needs fixing.'); return; }
    S.site.punch.push({ id: uid(), jobId: at, text: box.text.trim(), where: box.where.trim(), done: false, photos: [] });
    box.text = '';
    redraw();
    document.querySelector('#punch-new')?.focus();
  };
  const enter = (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
  const open = (x) => sheet('Punch list item', (close) => [text(x, 'text', 'What needs fixing', { after: redraw }), text(x, 'where', 'Where', { caps: 'words', after: redraw }), photoGrid(x.photos, x.text || 'Punch list'),
    h('div', { class: 'two' }, btn('Remove', async () => { close(); if (!x.photos.length || await ask('Remove this item?', 'Its photos will be erased. This cannot be undone.', 'Remove')) { for (const id of [...x.photos]) await removePhoto(id, x.photos); S.site.punch = S.site.punch.filter((y) => y !== x); redraw(); } }, 'bad', 'trash'), btn('Done', () => { close(); redraw(); }, 'main', 'check'))]);
  const line = (x) => h('div', { class: 'punchrow' }, h('button', { type: 'button', class: 'tick', role: 'checkbox', 'aria-checked': String(!!x.done), 'aria-label': `${x.text} fixed`, onclick: () => { x.done = !x.done; redraw(); } }, h('span', { class: 'mark' }, icon('check'))),
    h('button', { type: 'button', class: 'tap', onclick: () => open(x) }, h('span', { class: 'grow' }, h('b', {}, x.text), x.where && h('span', { class: 'sub' }, x.where)), x.photos.length > 0 && h('span', { class: 'sub' }, String(x.photos.length)), icon('camera')));
  const say = () => [`Punch list${name ? ` for ${name}` : ''}`, '', ...left.map((x) => `- ${x.text}${x.where ? ` (${x.where})` : ''}`), ...(left.length < list.length ? ['', 'Fixed:', ...list.filter((x) => x.done).map((x) => `- ${x.text}${x.where ? ` (${x.where})` : ''}`)] : [])].join('\n');
  const photos = left.flatMap((x) => x.photos);
  return {
    title: 'Punch list', sub: list.length ? (left.length ? `${left.length} left to fix` : 'All fixed') : '',
    body: [
      jobs.length > 0 && card(null, pickList(S.tools, 'punchJob', 'Job', [...jobs.map((j) => [j.id, j.name || 'Untitled job']), ['', 'No job']], redraw)),
      card(null, field('What needs fixing', h('input', { id: 'punch-new', type: 'text', placeholder: 'Loose base, gap at the door', maxlength: 200, autocomplete: 'off', enterkeyhint: 'done', value: box.text, oninput: (e) => { box.text = e.target.value; save('meta', S.tools); }, onkeydown: enter })),
        h('div', { class: 'row end' }, h('div', { class: 'grow' }, text(box, 'where', 'Where', { ph: 'Room 104', caps: 'words' })), btn('Add', add, 'main', 'plus'))),
      list.length ? stack([...left, ...list.filter((x) => x.done)].map(line)) : h('div', { class: 'empty' }, h('b', {}, 'Nothing to fix'), 'Walk the floor and add what you see. Tap an item to put photos on it.'),
      photos.length > 0 && btn(`Send the ${many(photos.length, 'photo')}`, () => handPhotos(photos, name || 'punch list'), 'quiet wide', 'camera'),
    ],
    action: list.length ? [btn('Send the list', () => shareSheet('Punch list', say()), 'main', 'share')] : null,
  };
}
