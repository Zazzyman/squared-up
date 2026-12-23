// Materials, extras for each job type, and the quote.

import { KINDS, KIND_ORDER, PATTERNS, cutGroups, dim, ftIn, inches, isBlank, jobTotals, materialResult, moistureStatus, patternWaste, roomGeo, roomQty, runDir, testsNeeded, trimResult, trimRooms } from './calc.js';
import { METHODS } from './job-pdf.js';
import { UNITS, UNIT_ONE, materialName, money, quoteLines, quoteTotals, tearSqft } from './quote.js';
import { qtyText, roomLabel } from './quote-pdf.js';
import { roomSketch, shelfSketch } from './sketch.js';
import { S, newMaterial, reuse, save, today, usedBefore } from './state.js';
import { uid } from './store.js';
import { ask, btn, card, changed, dims, dropBtn, field, h, icon, live, msg, n, nav, note, numInput, number, pickList, redraw, refresh, rows, seg, sheet, tape, text, toggle } from './ui.js';
import { jobTape } from './views-jobs.js';
import { sendMoisture, sendQuote, sendSheet } from './views-send.js';

const plural = (c, one, many = `${one}s`) => `${n(c, 2)} ${c === 1 ? one : many}`;

/* ---------- materials ---------- */

const boxes = (m, c) => (m.kind === 'vct' ? plural(c, 'carton') : plural(c, 'box', 'boxes'));

function headline(m, r) {
  if (!r.netSqft) return 'No measured rooms yet';
  if (r.kind.roll) return `${ftIn(r.plan.lengthIn)} off a ${ftIn(r.plan.R)} roll`;
  return r.boxes ? boxes(m, r.boxes) : `${n(r.orderSqft)} sq ft, needs box size`;
}

export function viewMaterials(j) {
  const loose = j.rooms.filter((r) => roomGeo(r).area && !j.materials.some((m) => m.id === r.matId));
  return {
    title: 'Materials',
    body: [
      !j.materials.length && h('div', { class: 'empty' }, icon('layers'), h('b', {}, 'No flooring picked yet'), 'Add a material, then tap the rooms it covers.'),
      j.materials.length > 0 && loose.length > 0 && msg('warn', `No flooring picked for: ${loose.map((r) => r.name || (r.kind === 'stairs' ? 'Stairs' : 'Room')).join(', ')}.`),
      h('div', { class: 'stack' }, j.materials.map((m) => {
        const r = materialResult(m, j);
        return h('a', { class: 'tap', href: `#/job/${j.id}/materials/${m.id}` }, h('span', { class: 'grow' }, h('b', {}, materialName(m)), h('span', { class: 'sub' }, headline(m, r))),
          h('span', { class: 'big' }, r.kind.roll ? n(r.plan.orderSqyd) : n(r.orderSqft), h('small', {}, r.kind.roll ? 'sq yd to order' : 'sq ft to order')));
      })),
      j.trims.map((t) => trimCard(j, t)),
      card(j.trims.length ? 'More trim' : 'Trim', h('div', { class: 'chips' }, (j.type === 'commercial' ? ['Cove base', 'Rubber base', 'Baseboard'] : ['Quarter round', 'Baseboard', 'Shoe molding'])
        .map((name) => btn(name, () => { j.trims.push(newTrim(j, name)); redraw(); }, '', 'plus')))),
      j.materials.length > 0 && card('For the supplier and the crew', note('What to order, and a job sheet with rooms, sketches and cuts. No prices on either.'),
        h('div', { class: 'two' }, h('a', { class: 'btn', href: `#/job/${j.id}/materials/order` }, icon('check'), 'Order list'), btn('Job sheet', () => sendSheet(j), '', 'share'))),
    ],
    tape: jobTape(j),
    action: [btn('Add material', () => pickMaterial(j), 'main', 'plus')],
  };
}

function pickMaterial(j) {
  const add = (m, close) => {
    const first = !j.materials.length;
    j.materials.push(m);
    j.rooms.forEach((r) => { if (first || !j.materials.some((x) => x.id === r.matId)) r.matId = m.id; });
    close();
    changed();
    nav.go(`#/job/${j.id}/materials/${m.id}`);
  };
  const before = usedBefore(j);
  sheet('What are you laying?', (close) => [
    h('div', { class: 'seg grid2' }, KIND_ORDER[j.type].map((k) => h('button', { type: 'button', onclick: () => add(newMaterial(k, KINDS[k], j.type), close) }, KINDS[k].name))),
    before.length > 0 && [h('h2', { class: 'sect' }, 'Used on other jobs'), h('div', { class: 'stack' }, before.map((m) => h('button', { type: 'button', class: 'tap', onclick: () => add(reuse(m), close) },
      h('span', { class: 'grow' }, h('b', {}, materialName(m)), h('span', { class: 'sub' }, KINDS[m.kind].roll ? `${ftIn(inches(m.rollWid))} roll` : m.box ? `${m.box} sq ft per box` : 'No box size')), icon('plus')))), note('Brings its box size, waste, pad and adhesive along. Check them against the new label.')]]);
}

export const newTrim = (j, name) => {
  const base = /cove|rubber/i.test(name), carpet = new Set(j.materials.filter((m) => m.kind === 'carpet').map((m) => m.id));
  // Quarter round and shoe hide the gap at a hard floor, so carpeted rooms start out left off.
  const skip = /quarter|shoe/i.test(name) ? j.rooms.filter((r) => carpet.has(r.matId)).map((r) => r.id) : [];
  return { id: uid(), name, waste: '10', pack: base ? '120' : '', tube: base ? '50' : '', manual: '', skip };
};

function trimRoomsButton(j, t) {
  const all = j.rooms.filter((r) => r.kind !== 'stairs');
  if (all.length < 2) return null;
  const on = trimRooms(t, j).length;
  return [btn(on === all.length ? `In all ${on} rooms` : `In ${on} of ${all.length} rooms`, () => sheet(`Where does the ${t.name.toLowerCase()} go?`, () => h('div', { class: 'chips' }, all.map((r) => {
    const chip = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(!t.skip.includes(r.id)), onclick: () => {
      t.skip = t.skip.includes(r.id) ? t.skip.filter((x) => x !== r.id) : [...t.skip, r.id];
      chip.setAttribute('aria-pressed', String(!t.skip.includes(r.id)));
      redraw();
    } }, roomLabel(r));
    return chip;
  }))), 'quiet wide'), !isBlank(t.manual) && note('A typed length is in use, so the rooms are not counted.')];
}

function trimCard(j, t) {
  return card(null, h('div', { class: 'row' }, h('h2', { class: 'h grow' }, t.name), dropBtn(j, 'trims', t, t.name, `Remove ${t.name}`)),
    live(() => { const r = trimResult(t, j); return rows([['Order', `${n(r.want)} ft`, true], r.packs > 0 && ['Cartons or pieces', String(r.packs)], r.tubes > 0 && ['Adhesive tubes', String(r.tubes)], ['Walls, minus openings', `${n(r.measured)} ft`]]); }),
    trimRoomsButton(j, t),
    h('div', { class: 'two' }, number(t, 'waste', 'Waste', { unit: '%' }), number(t, 'pack', 'Feet per carton or piece', { unit: 'ft' }), number(t, 'tube', 'Feet per tube', { unit: 'ft' }), number(t, 'manual', 'Or type the length', { unit: 'ft' })),
    /cove|rubber/i.test(t.name) && note('120 ft is a carton of thirty 4 ft pieces, or one coil. 50 ft per 30 oz tube is the low end for 4 in. base.'));
}

// Rates from data sheets. Each button fills in the low end, so he does not come up short.
const RATES = {
  vct: [['VCT adhesive, fine notch', 285, 'gallon', 'S-515: 285 to 335']],
  carpetTile: [['Carpet tile, 3/8 in. nap roller', 350, 'gallon', '350 to 400'], ['Carpet tile, U-notch trowel', 220, 'gallon', '220 to 260']],
  tile: [['Thinset, 1/4 x 1/4', 85, 'bag', '85 to 95'], ['Thinset, 1/4 x 3/8', 60, 'bag', '60 to 67'], ['Thinset, 1/2 x 1/2', 42, 'bag', '42 to 47']],
};
const TRANS = ['T-mold', 'Reducer', 'End cap', 'Threshold', 'Stair nose', 'Carpet bar'];

export function viewMaterial(j, m) {
  const kind = KINDS[m.kind], back = `#/job/${j.id}/materials`;
  const roomChip = (r) => {
    const other = j.materials.find((x) => x.id === r.matId && x !== m);
    return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(r.matId === m.id), onclick: () => { r.matId = r.matId === m.id ? '' : m.id; redraw(); } },
      roomLabel(r), other && h('small', {}, `now ${KINDS[other.kind].name}`));
  };
  return {
    title: kind.name, back,
    body: [
      card('Rooms it covers', j.rooms.length ? h('div', { class: 'chips' }, j.rooms.map(roomChip)) : note('Add rooms on the Measure tab first.')),
      card('To order', live(() => orderRows(m, materialResult(m, j)))),
      card(null, text(m, 'name', 'Style or color', { ph: 'Optional', caps: 'words' }), kind.roll ? rollFields(m) : boxFields(m)),
      kind.roll && live(() => seamCards(j, m), 'div', 'stack'),
      underCard(m), adhCard(m), transCard(m, kind),
      btn(`Remove ${kind.name.toLowerCase().replace(/^(lvp|lvt|vct)$/, (x) => x.toUpperCase())}`, async () => {
        if (await ask(`Remove ${materialName(m)}?`, 'The rooms stay. You will need to pick flooring for them again.', 'Remove')) { j.materials = j.materials.filter((x) => x !== m); j.rooms.forEach((r) => { if (r.matId === m.id) r.matId = ''; }); changed(); nav.go(back); }
      }, 'bad wide', 'trash'),
    ],
    tape: tape(() => { const r = materialResult(m, j); return kind.roll ? [[n(r.plan.orderSqyd), 'sq yd'], [ftIn(r.plan.lengthIn), 'of roll'], [n(r.netSqft), 'sq ft floor']] : [r.boxes ? [String(r.boxes), r.boxes === 1 ? 'box' : 'boxes'] : [n(r.orderSqft), 'sq ft'], [n(r.netSqft), 'sq ft floor']]; }),
    action: [btn('Done', () => nav.go(back), 'main', 'check')],
  };
}

function orderRows(m, r) {
  if (!r.netSqft) return note('Pick rooms that have measurements.');
  const p = r.plan;
  const list = [['Floor', `${n(r.netSqft)} sq ft, ${n(r.netSqyd)} sq yd`]];
  if (p) {
    list.unshift(['Order', `${n(p.orderSqyd, 2)} sq yd`, true]);
    list.push(['Roll to cut', `${ftIn(p.lengthIn)} x ${ftIn(p.R)}`], ['In square feet', `${n(p.orderSqft)} sq ft`]);
    if (p.rolls) list.push(['Full rolls', String(p.rolls)]);
    list.push(['Seams', p.seamLF + p.crossLF ? `${n(p.seamLF)} ft${p.crossLF ? ` + ${n(p.crossLF)} ft cross seams` : ''}` : 'None']);
  } else {
    list.unshift(r.boxes ? ['Order', boxes(m, r.boxes), true] : ['Order', `${n(r.orderSqft)} sq ft`, true]);
    if (r.boxes) list.push(['You will get', `${n(r.orderSqft)} sq ft, ${n(r.orderSqft / 9)} sq yd`]);
    list.push(['With waste', `${n(r.wantSqft)} sq ft`]);
  }
  list.push(['Real waste', `${n(r.realWaste, 0)}%`]);
  if (r.under) list.push([m.under.name || 'Underlayment', r.under.rolls ? plural(r.under.rolls, 'roll') : `${n(r.under.wantSqft)} sq ft`]);
  if (r.adh) list.push([m.adh.name || 'Adhesive', r.adh.packs ? `${n(r.adh.amount, 1)} ${m.adh.unit}s, buy ${plural(r.adh.packs, m.adh.unit === 'gallon' ? 'pail' : m.adh.unit)}` : 'Needs coverage']);
  for (const t of r.trans) list.push([t.name, `${n(t.lf)} ft${t.sticks ? `, ${plural(t.sticks, 'piece')}` : ''}`]);
  return [rows(list), !r.kind.roll && !r.boxes && msg('warn', 'Type the square feet per box, printed on the carton, to get a box count.'),
    p?.tight.map((t) => msg('warn', t.spare > 0 ? `${t.label}: the roll leaves only ${ftIn(t.spare)} of extra width to trim. Measure that width again before you cut.` : `${t.label}: the roll is exactly as wide as the floor, so there is nothing to trim. Measure that width again before you cut.`)),
    p?.tooWide.length > 0 && msg('bad', 'The stairs are wider than the roll. Pick a wider roll.'), p?.tooLong && msg('bad', 'One cut is longer than a full roll.')];
}

function boxFields(m) {
  return [
    number(m, 'box', 'Square feet per box', { unit: 'sq ft', ph: 'From the carton' }),
    m.kind !== 'carpetTile' && seg('Layout', Object.entries(PATTERNS).map(([k, p]) => [k, p.name]), m.pattern, (v) => { m.pattern = v; m.waste = String(patternWaste(m.kind, v)); redraw(); }),
    h('div', { class: 'two' }, number(m, 'waste', 'Waste', { unit: '%' }), number(m, 'attic', 'Spare stock to leave', { unit: '%' })),
    note(m.kind === 'carpetTile' ? '5% is a starting point for carpet tile. Go higher for small or chopped-up rooms.' : 'Starting points: 10% straight, 15% diagonal, 20% herringbone. Go higher for small or chopped-up rooms.'),
  ];
}

function rollFields(m) {
  const widths = m.kind === 'sheet' ? [[72, "6'"], [79, "6' 7\""], [108, "9'"], [144, "12'"]] : [[144, "12'"], [162, "13' 6\""], [180, "15'"]];
  const now = inches(m.rollWid);
  return [
    seg('Roll width', widths, now, (v) => { m.rollWid = dim(Math.floor(v / 12), v % 12 || '', 0); redraw(); }),
    !widths.some(([v]) => v === now) && dims(m, 'rollWid', 'Other roll width'),
    h('div', { class: 'two' }, number(m, 'trim', 'Extra per cut', { unit: 'in' }), number(m, 'loss', 'Lost at each seam', { unit: 'in' }), number(m, 'repeat', 'Pattern repeat', { unit: 'in', ph: 'None' }), number(m, 'extra', 'Extra on top', { unit: '%', ph: '0' })),
    note('Extra per cut is the total for both ends. The cut list already counts the waste, so extra on top can stay at 0.'),
    toggle(m, 'tseam', 'Allow T-seams in the fill', 'Cuts the narrow strip into shorter pieces. Less carpet, more seams.'),
    dims(m, 'rollLen', 'Full roll length', 'Only if you buy whole rolls.'),
  ];
}

function seamCards(j, m) {
  const res = materialResult(m, j), p = res.plan;
  if (!res.netSqft) return null;
  const longest = Math.max(...p.shelves.map((x) => x.l), 1);
  return [
    ...res.rooms.filter((r) => r.kind !== 'stairs' && p.perRoom[r.id]?.main).map((r) => {
      const c = p.perRoom[r.id], dir = runDir(r);
      const pick = (v) => { r.run = v; changed(); };
      return h('section', { class: 'card' }, h('h2', {}, r.name || 'Room'), roomSketch(r, c),
        h('p', {}, c.seamIn ? `Seams: ${n(c.seamIn / 12)} ft` : 'No seams', c.crossIn ? ` plus ${n(c.crossIn / 12)} ft cross seams` : '', c.seamIn && roomQty(r) > 1 ? ' in each room' : ''),
        seg('Run the roll', [['len', 'Along the length'], ['wid', 'Along the width']], dir, pick),
        c.saveSqyd > 0.05 && h('div', { class: 'msg ok' }, `Running it the other way saves ${n(c.saveSqyd)} sq yd, with ${c.otherSeamLF ? `${n(c.otherSeamLF)} ft of seam` : 'no seam'}.`));
    }),
    h('section', { class: 'card' }, h('h2', {}, 'Cut list'), h('ol', { class: 'cuts' }, cutGroups(p.shelves).map((g) => h('li', {}, h('b', {}, `${g.to > g.from ? `Cuts ${g.from} to ${g.to}, each` : `Cut ${g.from}:`} ${ftIn(p.R)} x ${ftIn(g.shelf.l)}`), shelfSketch(g.shelf, p.R, longest), h('span', { class: 'note' }, g.what)))), note('Pieces are never turned, so the pile runs one way. Rooms that meet in an opening should run the same direction. Seams should stay out of doorways, traffic turns and window light.')),
  ];
}

function underCard(m) {
  const pad = m.kind === 'carpet' ? 'Carpet pad' : 'Underlayment';
  return card(null, toggle(m.under, 'on', pad, null, () => { if (m.under.on && !m.under.name) m.under.name = pad; redraw(); }),
    m.under.on && [text(m.under, 'name', 'Name on the quote'), h('div', { class: 'two' }, number(m.under, 'cover', 'One roll covers', { unit: 'sq ft', ph: 'Label' }), number(m.under, 'waste', 'Waste', { unit: '%' })), note(m.kind === 'carpet' ? 'Counts any stairs this carpet covers.' : 'Stairs are not counted.')]);
}

function adhCard(m) {
  const a = m.adh;
  return card(null, toggle(a, 'on', m.kind === 'tile' ? 'Thinset' : 'Adhesive', null, () => { if (a.on && !a.name) a.name = m.kind === 'tile' ? 'Thinset' : 'Adhesive'; if (a.on && m.kind === 'tile') { a.unit = 'bag'; a.size ||= '1'; } redraw(); }),
    a.on && [
      RATES[m.kind] && h('div', { class: 'chips' }, RATES[m.kind].map(([name, rate, unit, range]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(a.name === name), onclick: () => { Object.assign(a, { name, rate: String(rate), unit, size: unit === 'bag' ? '1' : a.size || '4' }); redraw(); } }, name, h('small', {}, `${range} sq ft per ${unit === 'bag' ? '50 lb bag' : unit}`)))),
      text(a, 'name', 'Name on the quote'),
      seg('Sold by the', [['gallon', 'Gallon'], ['bag', 'Bag'], ['tube', 'Tube']], a.unit, (v) => { a.unit = v; if (v !== 'gallon') a.size = '1'; redraw(); }),
      h('div', { class: 'two' }, number(a, 'rate', `One ${a.unit} covers`, { unit: 'sq ft', ph: 'Label' }), a.unit === 'gallon' && number(a, 'size', 'Gallons per pail', { unit: 'gal' })),
      RATES[m.kind] && note('Buttons use the low end of the published range. Go by your label and trowel.'),
    ]);
}

function transCard(m, kind) {
  return card('Transitions',
    m.trans.map((t) => h('div', { class: 'stack' }, pickList(t, 'kind', 'Type', TRANS.map((x) => [x, x])), dims(t, 'len', 'Length of each'),
      h('div', { class: 'row' }, h('div', { class: 'grow' }, number(t, 'count', 'How many', { whole: true })), dropBtn(m, 'trans', t, 'Transition')), h('hr'))),
    btn('Add transition', () => { m.trans.push({ id: uid(), kind: 'T-mold', len: dim(), count: '1' }); redraw(); }, '', 'plus'),
    (m.trans.length > 0 || !kind.roll) && dims(m, 'stick', 'Length of one full piece', kind.roll ? null : 'Stair nose is added by itself when this covers stairs.'));
}

/* ---------- extras ---------- */

export function viewExtras(j) {
  return j.type === 'commercial' ? commercial(j) : residential(j);
}
const remove = (o, k, item, what) => dropBtn(o, k, item, what);

function residential(j) {
  const x = j.extras;
  const again = () => redraw();
  const stairs = j.rooms.filter((r) => r.kind === 'stairs'), qr = j.trims.find((t) => t.name === 'Quarter round');
  return {
    title: 'Extras',
    body: [
      card(null, toggle(x, 'furnOn', 'Furniture moving', null, again), x.furnOn && [number(x, 'furnRooms', 'Rooms to move', { whole: true }), text(x, 'furnNote', 'What needs moving', { ph: 'Piano, aquarium, bed frames' })]),
      card(null, toggle(x, 'tearOn', 'Tear out the old floor', null, again), x.tearOn && [
        pickList(x, 'tearWhat', 'What is there now', [['', 'Pick one'], ...['Carpet and pad', 'Glued-down carpet', 'Sheet vinyl', 'Vinyl tile', 'LVP or LVT', 'Laminate', 'Hardwood', 'Tile and thinset'].map((v) => [v, v])]),
        field('Area', numInput(x, 'tearSqft', { unit: 'sq ft', ph: `${n(tearSqft({ ...j, extras: {} }))}` }), 'Leave blank to use everything you measured.'),
        ['Sheet vinyl', 'Vinyl tile', 'Tile and thinset'].includes(x.tearWhat) && msg('warn', 'Older vinyl, tile and black glue can contain asbestos. If you are not sure, have it tested before you cut, sand or scrape.'),
        toggle(x, 'haulOn', 'Haul away and disposal', null, again), x.haulOn && number(x, 'haulLoads', 'Loads', { whole: true })]),
      card('Stairs', stairs.length ? h('div', { class: 'stack' }, stairs.map((r) => h('a', { class: 'btn quiet', href: `#/job/${j.id}/measure/${r.id}` }, `${r.name || 'Stairs'}: ${roomGeo(r).steps} steps`))) : note('Add stairs on the Measure tab. They get their own labor line on the quote.')),
      qr ? trimCard(j, qr) : card('Quarter round', live(() => note(`${n(jobTotals(j).baseLF)} ft of wall after door openings.`)), btn('Add quarter round', () => { j.trims.push(newTrim(j, 'Quarter round')); redraw(); }, '', 'plus')),
    ],
    action: [btn('Go to quote', () => nav.go(`#/job/${j.id}/quote`), 'main', 'dollar')],
  };
}

const PREP = [['Grind', 'lab', 'sqft'], ['Remove old adhesive', 'lab', 'sqft'], ['Skim coat', 'lab', 'sqft'], ['Self-leveler', 'mat', 'bag'], ['Patch and crack fill', 'lab', 'flat'], ['Primer', 'mat', 'each'], ['Moisture barrier', 'mat', 'sqft']];

function commercial(j) {
  const x = j.extras;
  const cove = j.trims.filter((t) => /cove|rubber/i.test(t.name));
  const slab = () => (isBlank(x.slab) ? jobTotals(j).sqft : Number(String(x.slab).replace(/,/g, '')) || 0);
  return {
    title: 'Extras',
    body: [
      cove.length ? cove.map((t) => [trimCard(j, t), j.areas.length > 0 && card(`${t.name} by area`, live(() => rows([...j.areas, { id: '', name: 'No area' }].map((a) => [a.name || 'Unnamed area', jobTotals(j, a.id).baseLF]).filter(([, v]) => v).map(([a, v]) => [a, `${n(v)} ft`]))))])
        : card('Cove base', btn('Add cove base', () => { j.trims.push(newTrim(j, 'Cove base')); redraw(); }, '', 'plus')),
      card('Moisture tests',
        field('Concrete to test', numInput(x, 'slab', { unit: 'sq ft', ph: n(jobTotals(j).sqft) }), 'Leave blank to use everything you measured.'),
        live(() => { const need = testsNeeded(slab()), have = j.moisture.length; return need > 0 && msg(have >= need ? 'ok' : 'warn', `${need} tests needed for ${n(slab(), 0)} sq ft. ${have} logged.`); }),
        note('Three for the first 1,000 sq ft, then one for each additional 1,000. The pass limit comes from the flooring or adhesive maker.'),
        toggle(x, 'moistOn', 'Charge for testing on the quote')),
      j.moisture.map((e, i) => {
        const [, unit] = METHODS[e.method] || METHODS.rh;
        return card(null,
          h('div', { class: 'row' }, h('h2', { class: 'h grow' }, `Test ${i + 1}`), live(() => { const st = moistureStatus(e); return h('span', { class: `tag ${st}` }, st === 'pass' ? 'Pass' : st === 'fail' ? 'Over the limit' : 'Not judged yet'); }), remove(j, 'moisture', e, `Test ${i + 1}`)),
          h('div', { class: 'two' }, field('Date', h('input', { type: 'date', value: e.date || '', onchange: (v) => { e.date = v.target.value; changed(); } })), text(e, 'place', 'Where', { ph: 'Room or grid' })),
          field('Test', h('select', { onchange: (v) => { e.method = v.target.value; redraw(); } }, Object.entries(METHODS).map(([k, [t]]) => h('option', { value: k, selected: k === e.method }, t)))),
          h('div', { class: 'two' }, number(e, 'value', 'Reading', { unit }), number(e, 'limit', 'Highest allowed', { unit }), number(e, 'temp', 'Air temp', { unit: '°F' }), number(e, 'humid', 'Room humidity', { unit: '%' })),
          text(e, 'note', 'Notes'));
      }),
      btn('Log a moisture test', () => { const last = j.moisture.at(-1); j.moisture.push({ id: uid(), date: today(), place: '', method: last?.method || 'rh', value: '', limit: last?.limit || '', temp: '', humid: '', note: '' }); redraw(); }, 'wide', 'plus'),
      j.moisture.length > 0 && btn('Share the moisture log', () => sendMoisture(j), 'quiet wide', 'share'),
      card('Floor prep',
        x.prep.map((p) => h('div', { class: 'stack' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, text(p, 'name', 'Work or product')), remove(x, 'prep', p, p.name || 'Prep')),
          h('div', { class: 'two' }, pickList(p, 'unit', 'Priced by', ['sqft', 'lf', 'bag', 'hour', 'each', 'flat'].map((u) => [u, UNITS[u]]), redraw), p.unit !== 'flat' && number(p, 'qty', 'How much')),
          seg('Counts as', [['lab', 'Labor'], ['mat', 'Material']], p.cls, (v) => { p.cls = v; redraw(); }), h('hr'))),
        h('div', { class: 'chips' }, PREP.map(([name, cls, unit]) => h('button', { type: 'button', class: 'chip', onclick: () => { x.prep.push({ id: uid(), name, cls, unit, qty: unit === 'sqft' ? String(Math.round(jobTotals(j).sqft) || '') : '' }); redraw(); } }, `+ ${name}`)))),
      card('After-hours labor',
        x.after.map((a) => h('div', { class: 'stack' }, h('div', { class: 'row' }, h('div', { class: 'grow' }, text(a, 'when', 'When', { ph: 'Nights, 6 pm to 2 am' })), remove(x, 'after', a, 'Shift')),
          h('div', { class: 'two' }, number(a, 'people', 'People', { whole: true }), number(a, 'hours', 'Hours each')), live(() => note(`${n((Number(a.people) || 0) * (Number(a.hours) || 0))} labor hours`)), h('hr'))),
        btn('Add after-hours work', () => { x.after.push({ id: uid(), name: 'After-hours labor', when: '', people: '', hours: '' }); redraw(); }, '', 'plus')),
    ],
    action: [btn('Go to quote', () => nav.go(`#/job/${j.id}/quote`), 'main', 'dollar')],
  };
}

/* ---------- quote ---------- */

function priceLine(j, l) {
  const p = (j.prices[l.key] ||= { price: '', unit: l.unit });
  if (p.unit !== l.unit) Object.assign(p, { unit: l.unit, price: '' }); // that way of pricing is gone, so ask again
  const last = S.book.prices[`${l.book}|${l.unit}`];
  const now = () => quoteLines(j).find((x) => x.key === l.key) || l;
  const remember = () => { // under the name it has now, and not at all while it has none
    const c = now();
    if (!isBlank(p.price) && c.book !== 'custom/') { S.book.prices[`${c.book}|${l.unit}`] = { price: p.price, label: `${c.label}, ${per(l.unit)}` }; save('meta', S.book); }
    refresh();
  };
  const mode = p.off ? '#off' : p.incl ? '#incl' : '';
  const how = (e) => {
    const v = e.target.value;
    p.off = v === '#off';
    p.incl = v === '#incl';
    if (v[0] !== '#' && v !== p.unit) Object.assign(p, { unit: v, price: '' });
    redraw();
  };
  return h('div', { class: `ql ${p.off ? 'off' : ''}` },
    h('div', { class: 'row' }, h('div', { class: 'grow' }, live(() => now().label, 'div', 'name'), live(() => qtyText(now()) || 'Flat price', 'div', 'note')),
      live(() => { const c = now(); return c.state === 'missing' ? h('span', { class: 'amt need' }, isBlank(p.price) ? 'Needs a price' : 'Needs a quantity') : h('span', { class: 'amt' }, c.state === 'off' ? 'Left off' : c.state === 'included' ? 'Included' : money(c.sell)); })),
    h('div', { class: mode ? '' : 'in3' },
      !mode && h('span', { class: 'suf pre' }, numInput(p, 'price', { label: `Your price for ${l.label}`, after: remember }), h('span', { 'aria-hidden': 'true' }, '$')),
      h('select', { 'aria-label': `How to price ${l.label}`, onchange: how }, [...(l.units.length ? l.units.map((u) => u.u) : [l.unit]).map((u) => [u, per(u)]), ['#incl', 'no charge'], ['#off', 'leave it off']]
        .map(([v, t]) => h('option', { value: v, selected: v === (mode || l.unit) }, t)))),
    !mode && isBlank(p.price) && last && h('button', { type: 'button', class: 'chip', onclick: () => { p.price = last.price; redraw(); } }, `Use your last price, $${last.price}`));
}
const per = (u) => (u === 'flat' ? 'flat price' : u === 'each' ? 'each' : `per ${UNIT_ONE[u]}`);

const OTHER = {
  residential: ['Subfloor repair', 'Leveling', 'Pull and reset toilet', 'Move appliances', 'Trim doors', 'Trip charge'],
  commercial: ['Trip charge', 'Delivery', 'Protect finished floor', 'Dumpster', 'Move furniture'],
};
// Once a quote is signed, anything added is most likely a change order.
function addCharge(j, name) { j.custom.push({ id: uid(), name, cls: 'lab', unit: 'flat', qty: '', change: j.approvals.length > 0 }); redraw(); }

export function viewQuote(j) {
  const q = j.quote, lines = quoteLines(j);
  const group = (cls, title) => { const l = lines.filter((x) => x.cls === cls && !x.key.startsWith('c:')); return l.length > 0 && card(title, h('div', {}, l.map((x) => priceLine(j, x)))); };
  const custom = lines.filter((x) => x.key.startsWith('c:'));
  return {
    title: 'Quote',
    body: [
      !lines.length && h('div', { class: 'empty' }, icon('dollar'), h('b', {}, 'Nothing to price yet'), 'Measure a room and pick its flooring, and the lines show up here.'),
      group('mat', 'Materials'), group('lab', 'Labor'),
      card('Other charges', j.custom.map((c) => { const l = custom.find((x) => x.key === `c:${c.id}`); return h('div', { class: 'stack' },
        h('div', { class: 'row' }, h('div', { class: 'grow' }, text(c, 'name', 'What for')), dropBtn(j, 'custom', c, 'Charge')),
        seg('Counts as', [['lab', 'Labor'], ['mat', 'Material']], c.cls, (v) => { c.cls = v; redraw(); }),
        h('div', { class: 'two' }, pickList(c, 'unit', 'Priced by', ['flat', 'each', 'hour', 'sqft', 'lf'].map((u) => [u, UNITS[u]]), redraw), c.unit !== 'flat' && number(c, 'qty', 'How many')),
        l && priceLine(j, l), toggle(c, 'change', 'Change after the first quote', 'Listed under its own heading', redraw), h('hr')); }),
        h('div', { class: 'chips scroll' }, OTHER[j.type].map((t) => h('button', { type: 'button', class: 'chip', onclick: () => addCharge(j, t) }, `+ ${t}`))),
        btn('Something else', () => addCharge(j, ''), '', 'plus')),
      card('Markup, tax and deposit',
        h('div', { class: 'two' }, number(q, 'markup', 'Markup', { unit: '%' }), pickList(q, 'markupOn', 'Applies to', [['mat', 'Materials'], ['all', 'Everything']])),
        h('div', { class: 'two' }, number(q, 'tax', 'Sales tax', { unit: '%' }), pickList(q, 'taxOn', 'Charged on', [['mat', 'Materials'], ['all', 'Everything'], ['none', 'Nothing']])),
        h('div', { class: 'two' }, field('Deposit', numInput(q, 'dep', { unit: q.depMode === 'amt' ? '$' : '%' })), field('Deposit is', h('select', { onchange: (e) => { q.depMode = e.target.value; q.dep = ''; redraw(); } }, h('option', { value: 'pct', selected: q.depMode !== 'amt' }, 'Percent'), h('option', { value: 'amt', selected: q.depMode === 'amt' }, 'Dollars')))),
        note('What gets taxed is different in every state. Check yours.')),
      card('Totals', live(() => { const t = quoteTotals(j); return [rows([['Materials', money(t.mat)], ['Labor', money(t.lab)], ['Sales tax', money(t.tax)], [t.missing.length ? 'Total so far' : 'Total', money(t.total), true], t.deposit > 0 && ['Deposit', money(t.deposit)], t.deposit > 0 && ['Balance', money(t.balance)]]),
        t.markup > 0 && note(`Only you see this: your cost is ${money(t.cost)} and markup adds ${money(t.markup)}.`), t.missing.length > 0 && msg('warn', `${plural(t.missing.length, 'line')} still need a price: ${t.missing.map((l) => l.label).join(', ')}.`)]; })),
      card('On the quote', h('div', { class: 'two' }, text(q, 'number', 'Quote number'), field('Date', h('input', { type: 'date', value: q.date || '', onchange: (e) => { q.date = e.target.value; changed(); } }))),
        number(q, 'valid', 'Good for', { unit: 'days', whole: true, ph: 'Leave blank to skip' }), text(q, 'scope', 'What you will do', { area: true, ph: 'Remove carpet, prep slab, install LVP in kitchen and hall' }), text(q, 'terms', 'Terms', { area: true, ph: 'Payment, warranty, what is not included' }),
        seg('Customer sees', [['lines', 'A price per line'], ['totals', 'Totals only']], q.detail || 'lines', (v) => { q.detail = v; redraw(); }),
        toggle(q, 'showRooms', 'Add room measurements'), !S.settings.biz.name && h('a', { class: 'btn', href: '#/settings' }, 'Add your business name and logo')),
    ],
    tape: tape(() => { const t = quoteTotals(j); return [[money(t.total), t.missing.length ? 'so far' : 'total'], t.missing.length ? [String(t.missing.length), 'need a price'] : t.deposit ? [money(t.deposit), 'deposit'] : ['', '']].filter(([a]) => a); }),
    action: [btn('Send quote', () => sendQuote(j), 'main', 'share'), btn(j.approvals.length || j.payments.length ? 'Payments' : 'Sign and pay', () => nav.go(`#/job/${j.id}/quote/paid`), '', 'pen')],
  };
}
