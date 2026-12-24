// Materials: what the job takes, worked out from the measured rooms.

import { KINDS, KIND_ORDER, PATTERNS, cutGroups, dim, ftIn, inches, isBlank, jobTotals, materialResult, patternWaste, roomGeo, roomQty, runDir, trimResult, trimRooms } from './calc.js';
import { swatch } from './scenes.js';
import { guideFor } from './learn.js';
import { roomSketch, shelfSketch } from './sketch.js';
import { newMaterial, reuse, usedBefore } from './state.js';
import { uid } from './store.js';
import { ask, btn, card, changed, dims, dropBtn, field, h, icon, live, msg, n, nav, note, numInput, number, pickList, redraw, rows, seg, sheet, tape, text, tile, toggle } from './ui.js';
import { jobTape } from './views-jobs.js';
import { sendSheet } from './views-send.js';
import { materialName, plural, roomLabel } from './words.js';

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
      !j.materials.length && h('div', { class: 'empty' }, h('b', {}, 'No flooring picked yet'), 'Add a material, then tap the rooms it covers.'),
      j.materials.length > 0 && loose.length > 0 && msg('warn', `No flooring picked for: ${loose.map((r) => r.name || (r.kind === 'stairs' ? 'Stairs' : 'Room')).join(', ')}.`),
      h('div', { class: 'stack' }, j.materials.map((m) => {
        const r = materialResult(m, j);
        return h('a', { class: 'tap', href: `#/job/${j.id}/materials/${m.id}` }, swatch(m.kind, 2, 2), h('span', { class: 'grow' }, h('b', {}, materialName(m)), h('span', { class: 'sub' }, headline(m, r))),
          h('span', { class: 'big' }, r.kind.roll ? n(r.plan.orderSqyd) : n(r.orderSqft), h('small', {}, r.kind.roll ? 'sq yd needed' : 'sq ft needed')));
      })),
      j.trims.map((t) => trimCard(j, t)),
      card(j.trims.length ? 'More trim' : 'Trim', h('div', { class: 'chips' }, ['Cove base', 'Rubber base', 'Baseboard'].map((name) => btn(name, () => { j.trims.push(newTrim(j, name)); redraw(); }, '', 'plus')))),
      j.materials.length > 0 && card('On site', note('Count what showed up against what the job needs, or send your lead a sheet with the rooms, sketches and cuts.'),
        h('div', { class: 'two' }, h('a', { class: 'btn', href: `#/job/${j.id}/materials/check` }, icon('check'), 'Material check'), btn('Job sheet', () => sendSheet(j), '', 'share'))),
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
    h('div', { class: 'tiles' }, KIND_ORDER.map((k) => tile(() => add(newMaterial(k, KINDS[k]), close), swatch(k, 5, 2.4), KINDS[k].name))),
    before.length > 0 && [h('h2', { class: 'sect' }, 'Used on other jobs'), h('div', { class: 'stack' }, before.map((m) => h('button', { type: 'button', class: 'tap', onclick: () => add(reuse(m), close) }, swatch(m.kind, 2, 2),
      h('span', { class: 'grow' }, h('b', {}, materialName(m)), h('span', { class: 'sub' }, KINDS[m.kind].roll ? `${ftIn(inches(m.rollWid))} roll` : m.box ? `${m.box} sq ft per box` : 'No box size')), icon('plus')))), note('Brings its box size, waste, pad and adhesive along. Check them against the new label.')]]);
}

const newTrim = (j, name) => {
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
    live(() => { const r = trimResult(t, j); return rows([['Needed', `${n(r.want)} ft`, true], r.packs > 0 && ['Cartons or pieces', String(r.packs)], r.tubes > 0 && ['Adhesive tubes', String(r.tubes)], ['Walls, minus openings', `${n(r.measured)} ft`]]); }),
    j.areas.length > 0 && isBlank(t.manual) && live(() => rows([...j.areas, { id: '', name: 'No area' }].map((a) => [a.name || 'Unnamed area', trimRooms(t, j).filter((x) => (j.areas.some((y) => y.id === x.areaId) ? x.areaId : '') === a.id).reduce((lf, x) => lf + roomGeo(x).baseLF, 0)]).filter(([, v]) => v).map(([a, v]) => [a, `${n(v)} ft`]))),
    trimRoomsButton(j, t),
    h('div', { class: 'two' }, number(t, 'waste', 'Waste', { unit: '%' }), number(t, 'pack', 'Feet per carton or piece', { unit: 'ft' }), number(t, 'tube', 'Feet per tube', { unit: 'ft' }), number(t, 'manual', 'Or type the length', { unit: 'ft' })),
    /cove|rubber/i.test(t.name) && note('120 ft is a carton of thirty 4 ft pieces, or one coil. 50 ft per 30 oz tube is the low end for 4 in. base.'));
}

// Rates from data sheets. Each button fills in the low end, so the job does not come up short.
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
      h('div', { class: 'strip' }, swatch(m.kind, 9, 2)),
      card('Rooms it covers', j.rooms.length ? h('div', { class: 'chips' }, j.rooms.map(roomChip)) : note('Add rooms on the Measure tab first.')),
      card('What it takes', live(() => orderRows(m, materialResult(m, j)))),
      card(null, text(m, 'name', 'Style or color', { ph: 'From the label', caps: 'words' }), text(m, 'lot', 'Lot number', { ph: 'From the label', hint: 'Every carton or roll in one area should match.' }), kind.roll ? rollFields(m) : boxFields(m)),
      kind.roll && live(() => seamCards(j, m), 'div', 'stack'),
      underCard(m), adhCard(m), transCard(m, kind),
      guideFor(m.kind) && h('a', { class: 'btn quiet wide', href: `#/learn/${guideFor(m.kind).id}` }, icon('book'), 'How this job goes'),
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
    list.unshift(['Needed', `${n(p.orderSqyd, 2)} sq yd`, true]);
    list.push(['Roll to cut', `${ftIn(p.lengthIn)} x ${ftIn(p.R)}`], ['In square feet', `${n(p.orderSqft)} sq ft`]);
    if (p.rolls) list.push(['Full rolls', String(p.rolls)]);
    list.push(['Seams', p.seamLF + p.crossLF ? `${n(p.seamLF)} ft${p.crossLF ? ` + ${n(p.crossLF)} ft cross seams` : ''}` : 'None']);
  } else {
    list.unshift(r.boxes ? ['Needed', boxes(m, r.boxes), true] : ['Needed', `${n(r.orderSqft)} sq ft`, true]);
    if (r.boxes) list.push(['That comes to', `${n(r.orderSqft)} sq ft, ${n(r.orderSqft / 9)} sq yd`]);
    list.push(['With waste', `${n(r.wantSqft)} sq ft`]);
  }
  list.push(['Left over and cut off', `${n(r.realWaste, 0)}%`]);
  if (r.under) list.push([m.under.name || 'Underlayment', r.under.rolls ? plural(r.under.rolls, 'roll') : `${n(r.under.wantSqft)} sq ft`]);
  if (r.adh) list.push([m.adh.name || 'Adhesive', r.adh.packs ? `${n(r.adh.amount, 1)} ${m.adh.unit}s, ${plural(r.adh.packs, m.adh.unit === 'gallon' ? 'pail' : m.adh.unit)}` : 'Needs coverage']);
  for (const t of r.trans) list.push([t.name, `${n(t.lf)} ft${t.sticks ? `, ${plural(t.sticks, 'piece')}` : ''}`]);
  return [rows(list), !r.kind.roll && !r.boxes && msg('warn', 'Type the square feet per box, printed on the carton, to get a box count.'),
    p?.tight.map((t) => msg('warn', t.spare > 0 ? `${t.label}: the roll leaves only ${ftIn(t.spare)} of extra width to trim. Measure that width again before you cut.` : `${t.label}: the roll is exactly as wide as the floor, so there is nothing to trim. Measure that width again before you cut.`)),
    p?.tooWide.length > 0 && msg('bad', 'The stairs are wider than the roll. Pick a wider roll.'), p?.tooLong && msg('bad', 'One cut is longer than a full roll.')];
}

function boxFields(m) {
  return [
    number(m, 'box', 'Square feet per box', { unit: 'sq ft', ph: 'From the carton' }),
    m.kind !== 'carpetTile' && seg('Layout', Object.entries(PATTERNS).map(([k, p]) => [k, p.name]), m.pattern, (v) => { m.pattern = v; m.waste = String(patternWaste(m.kind, v)); redraw(); }),
    h('div', { class: 'two' }, number(m, 'waste', 'Waste', { unit: '%' }), number(m, 'attic', 'Extra left at the building', { unit: '%' })),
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
    dims(m, 'rollLen', 'Full roll length', 'Only if it comes in whole rolls.'),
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
    m.under.on && [text(m.under, 'name', 'Name'), h('div', { class: 'two' }, number(m.under, 'cover', 'One roll covers', { unit: 'sq ft', ph: 'Label' }), number(m.under, 'waste', 'Waste', { unit: '%' })), note(m.kind === 'carpet' ? 'Counts any stairs this carpet covers.' : 'Stairs are not counted.')]);
}

function adhCard(m) {
  const a = m.adh;
  return card(null, toggle(a, 'on', m.kind === 'tile' ? 'Thinset' : 'Adhesive', null, () => { if (a.on && !a.name) a.name = m.kind === 'tile' ? 'Thinset' : 'Adhesive'; if (a.on && m.kind === 'tile') { a.unit = 'bag'; a.size ||= '1'; } redraw(); }),
    a.on && [
      RATES[m.kind] && h('div', { class: 'chips' }, RATES[m.kind].map(([name, rate, unit, range]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(a.name === name), onclick: () => { Object.assign(a, { name, rate: String(rate), unit, size: unit === 'bag' ? '1' : a.size || '4' }); redraw(); } }, name, h('small', {}, `${range} sq ft per ${unit === 'bag' ? '50 lb bag' : unit}`)))),
      text(a, 'name', 'Name on the label'),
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
