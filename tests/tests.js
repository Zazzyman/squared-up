// Worked examples. The "by hand" answers were worked out on paper first, then compared with the app.
// All prices here are made-up test numbers. The app itself never contains a price.

import * as C from '../js/calc.js';
import { play, newConfig } from '../js/pickle.js';
import { agreed, payState, quoteLines, quoteTotals } from '../js/quote.js';
import { gotState, orderItems, orderText } from '../js/order.js';
import { jobSheetPdf } from '../js/job-pdf.js';
import { Pdf, textWidth, wrap } from '../js/pdf.js';
import { quotePdf } from '../js/quote-pdf.js';
import { readBackup, tidyJob } from '../js/store.js';

const d = C.dim;
const results = [];
const near = (a, b, tol = 0.005) => typeof a === 'number' && Math.abs(a - b) <= tol;
function example(group, title, hand, checks) {
  results.push({ group, title, hand, checks: checks.map(([what, got, want, tol]) => ({
    what, got, want, ok: typeof want === 'number' ? near(got, want, tol) : got === want,
  })) });
}

const room = (o) => ({ id: 'r', kind: 'room', name: 'Room', shape: 'rect', pieces: [], doors: [], ...o });
const jobOf = (rooms, m = {}, type = 'residential') => tidyJob({
  id: 'j', type, rooms: rooms.map((r, i) => ({ ...r, id: `r${i}`, matId: 'm' })), materials: [{ id: 'm', trim: C.defaultTrim(type), ...m }],
});
const result = (rooms, m, type) => { const j = jobOf(rooms, m, type); return C.materialResult(j.materials[0], j); };

/* ---------- measuring ---------- */

let g = C.roomGeo(room({ len: d(12, 6), wid: d(10, 3) }));
example('Measuring', "Plain room, 12' 6\" x 10' 3\"", '12.5 x 10.25 = 128.125 sq ft. Divide by 9 = 14.24 sq yd. Walls: 2 x (12.5 + 10.25) = 45.5 ft.',
  [['Square feet', g.sqft, 128.125], ['Square yards', g.sqyd, 14.236], ['Wall length, ft', g.baseLF, 45.5]]);

g = C.roomGeo(room({ len: d(11, 7, 0.5), wid: d(9, 4, 0.25) }));
example('Measuring', "Fractions, 11' 7½\" x 9' 4¼\"", '139.5 in x 112.25 in = 15,658.875 sq in. Divide by 144 = 108.74 sq ft.', [['Square feet', g.sqft, 108.7422]]);

const Lroom = room({ shape: 'L', len: d(20), wid: d(15), notchLen: d(8), notchWid: d(6) });
g = C.roomGeo(Lroom);
example('Measuring', "L-shape, 20' x 15' with an 8' x 6' corner missing", '300 - 48 = 252 sq ft. Walls: 20 + 9 + 8 + 6 + 12 + 15 = 70 ft.',
  [['Square feet', g.sqft, 252], ['Wall length, ft', g.baseLF, 70]]);

const odd = room({
  shape: 'L', len: d(20), wid: d(15), notchLen: d(8), notchWid: d(6), doors: [{ width: d(3), count: '1' }],
  pieces: [{ type: 'closet', len: d(5), wid: d(2), open: d(2, 6) }, { type: 'cutout', place: 'middle', len: d(5), wid: d(3), base: false }],
});
g = C.roomGeo(odd);
example('Measuring', "Same L-shape plus a 5' x 2' closet (2' 6\" opening), a 5' x 3' island and one 3' doorway",
  'Area: 252 + 10 - 15 = 247 sq ft. Base: 70 + 14 closet walls - 2 x 2.5 opening - 3 doorway = 76 ft. No base on the island.',
  [['Square feet', g.sqft, 247], ['Base, ft', g.baseLF, 76]]);

g = C.roomGeo(room({ len: d(10), wid: d(10), pieces: [{ type: 'cutout', place: 'angle', len: d(3), wid: d(4) }] }));
example('Measuring', "Angled wall: 10' x 10' with a 3' x 4' corner clipped off", '100 - (3 x 4 / 2) = 94 sq ft. The 3-4-5 triangle swaps 7 ft of wall for 5 ft: 40 - 7 + 5 = 38 ft.',
  [['Square feet', g.sqft, 94], ['Wall length, ft', g.baseLF, 38]]);

g = C.roomGeo(room({ len: d(14), wid: d(12), pieces: [{ type: 'section', len: d(6), wid: d(3) }, { type: 'cutout', place: 'wall', len: d(5), wid: d(2), base: true }] }));
example('Measuring', "T-shape: 14' x 12' with a 6' x 3' bump-out and a 5' x 2' hearth on the wall", '168 + 18 - 10 = 176 sq ft. Walls: 52 + 2 x 3 for the bump-out + 2 x 2 around the hearth = 62 ft.',
  [['Square feet', g.sqft, 176], ['Wall length, ft', g.baseLF, 62]]);

const flight = { kind: 'stairs', name: 'Stairs', stairWid: d(3), treads: '13', risers: '14', tread: d('', 10), riser: d('', 7, 0.5), stepExtra: '1.5', sideExtra: '3' };
g = C.roomGeo(flight);
example('Measuring', "Stairs: 13 treads at 10\", 14 risers at 7½\", 36\" wide", '36 x (13 x 10 + 14 x 7.5) = 36 x 235 = 8,460 sq in = 58.75 sq ft. Stair nose: 13 x 3 = 39 ft.',
  [['Square feet', g.sqft, 58.75], ['Stair nose, ft', g.noseLF, 39]]);

g = C.roomGeo(room({ len: d(12), wid: d(10), doors: [{ width: d(3), count: '1' }], qty: '12' }));
example('Measuring', "Twelve hotel rooms exactly alike, 12' x 10' with one 3' doorway", 'One is 120 sq ft with 44 - 3 = 41 ft of base. Times 12 = 1,440 sq ft and 492 ft.',
  [['Square feet', g.sqft, 1440], ['Base, ft', g.baseLF, 492], ['One room, sq ft', g.oneSqft, 120]]);

g = C.roomGeo({ ...flight, qty: '2' });
example('Measuring', 'Two flights of those stairs', '2 x 58.75 = 117.5 sq ft and 2 x 14 = 28 steps.', [['Square feet', g.sqft, 117.5], ['Steps', g.steps, 28]]);

/* ---------- boxes ---------- */

let r = result([odd], { kind: 'lvp', waste: '10', box: '23.64' });
example('Boxes', 'LVP in the 247 sq ft odd-shaped room, 10% waste, 23.64 sq ft per box', '247 x 1.10 = 271.7. 271.7 / 23.64 = 11.49, so 12 boxes. 12 x 23.64 = 283.68 sq ft bought.',
  [['Needed, sq ft', r.wantSqft, 271.7], ['Boxes', r.boxes, 12], ['Bought, sq ft', r.orderSqft, 283.68]]);

r = result([room({ len: d(40), wid: d(30) })], { kind: 'vct', waste: '10', box: '45', attic: '2', adh: { on: true, rate: '285', size: '4' } }, 'commercial');
example('Boxes', "VCT, 40' x 30', 10% waste plus 2% attic stock, 45 sq ft cartons, adhesive at 285 sq ft per gallon in 4-gallon pails",
  '1,200 x 1.12 = 1,344. 1,344 / 45 = 29.87, so 30 cartons. Adhesive: 1,200 / 285 = 4.21 gal, so 2 pails.',
  [['Cartons', r.boxes, 30], ['Gallons', r.adh.amount, 4.2105], ['Pails', r.adh.packs, 2]]);

r = result([room({ len: d(10), wid: d(9) })], { kind: 'tile', waste: '0', box: '15' });
example('Boxes', 'Exactly full boxes do not round up', '90 / 15 = 6 boxes, not 7.', [['Boxes', r.boxes, 6]]);

r = result([room({ len: d(12), wid: d(10) })], { kind: 'laminate', waste: '10', box: '20', under: { on: true, cover: '100', waste: '10' }, stick: d('', 94),
  trans: [{ kind: 'T-mold', len: d(3), count: '3' }, { kind: 'Reducer', len: d(6), count: '1' }] });
example('Boxes', "Laminate, 12' x 10', underlayment in 100 sq ft rolls, three 36\" T-molds and one 72\" reducer from 94\" pieces",
  '132 / 20 = 6.6, so 7 boxes. Underlayment 132 / 100, so 2 rolls. Two 36" T-molds fit in one 94" piece, so 2 pieces. Reducer: 1 piece.',
  [['Boxes', r.boxes, 7], ['Underlayment rolls', r.under.rolls, 2], ['T-mold pieces', r.trans[0].sticks, 2], ['Reducer pieces', r.trans[1].sticks, 1]]);

/* ---------- rolls ---------- */

r = result([room({ len: d(15), wid: d(12) })], { kind: 'carpet' });
example('Rolls and seams', "Carpet, 15' x 12' room on a 12' roll", "One drop, 15' + 6\" to trim = 15' 6\". 12 x 15.5 = 186 sq ft = 20.67 sq yd. No seam. Warn: nothing left to trim on the sides.",
  [['Cut length, ft', r.plan.lengthIn / 12, 15.5], ['Square yards', r.plan.orderSqyd, 20.667], ['Seams, ft', r.plan.seamLF, 0], ['Tight-width warnings', r.plan.tight.length, 1]]);

r = result([room({ len: d(15), wid: d(15) })], { kind: 'carpet' });
let r2 = result([room({ len: d(15), wid: d(15) })], { kind: 'carpet', tseam: true });
example('Rolls and seams', "Carpet, 15' x 15' room on a 12' roll, with and without T-seams",
  "Full-length fill: two 15' 6\" cuts = 31' = 41.33 sq yd with one 15' seam. T-seamed fill: the 3' 6\" strip fits 3 across, each (15' + 6\" + two 3\" joins) / 3 = 5' 4\". Total 20' 10\" = 27.78 sq yd with two 3' cross seams.",
  [['No T-seams, ft', r.plan.lengthIn / 12, 31], ['Square yards', r.plan.orderSqyd, 41.333], ['Main seam, ft', r.plan.seamLF, 15],
    ['T-seamed, ft', r2.plan.lengthIn / 12, 20.8333], ['Square yards', r2.plan.orderSqyd, 27.778], ['Cross seams, ft', r2.plan.crossLF, 6]]);

r = result([room({ len: d(20), wid: d(16) })], { kind: 'carpet' });
r2 = result([room({ len: d(20), wid: d(17, 9) })], { kind: 'carpet', tseam: true });
example('Rolls and seams', "The fill strip leaves 3\" to trim at both walls: 20' x 16' and 20' x 17' 9\"",
  "20' x 16': 12' on the first drop, then 4' + 6\" to trim = 4' 6\" of fill. Two 20' 6\" cuts = 41' = 54.67 sq yd. At 17' 9\" the fill is 5' 9\" + 6\" = 6' 3\", which does not fit twice across 12', so it cannot be T-seamed.",
  [['Fill width, ft', r.plan.pieces.at(-1).w / 12, 4.5], ['Roll to cut, ft', r.plan.lengthIn / 12, 41], ['Square yards', r.plan.orderSqyd, 54.667], ['17\' 9\" floor, ft', r2.plan.lengthIn / 12, 41], ['Cross seams, ft', r2.plan.crossLF, 0]]);

r = result([Lroom], { kind: 'carpet' });
example('Rolls and seams', "Carpet in the L-shape, 20' x 15' with an 8' x 6' corner missing",
  "12' drop: 20' 6\". The 3' fill runs beside the missing corner, so it is only 12' + 6\" = 12' 6\". Total 33' x 12' = 396 sq ft = 44 sq yd. Seam 12'.",
  [['Cut length, ft', r.plan.lengthIn / 12, 33], ['Square yards', r.plan.orderSqyd, 44], ['Seam, ft', r.plan.seamLF, 12]]);

r = result([Lroom, flight], { kind: 'carpet' });
example('Rolls and seams', 'Same L-shape, plus the 13-tread stairs cut from the leftover',
  "Each step needs 10 + 7½ + 1½ = 19\" by 39\" wide. Beside the 12' 6\" fill there is room for two more 39\" lanes, 7 steps each. All 14 pieces fit, so the order stays 33'.",
  [['Cut length, ft', r.plan.lengthIn / 12, 33], ['Pieces on the cut list', r.plan.pieces.length, 16]]);

r = result([room({ len: d(20), wid: d(11) })], { kind: 'sheet', rollWid: d(6), loss: '0.5' }, 'commercial');
example('Rolls and seams', "Sheet vinyl, 20' x 11' on a 6' roll, 3\" extra per cut, ½\" seam overlap",
  "Two 20' 3\" drops = 40' 6\". 40.5 x 6 = 243 sq ft = 27 sq yd. One 20' seam.",
  [['Cut length, ft', r.plan.lengthIn / 12, 40.5], ['Square yards', r.plan.orderSqyd, 27], ['Seam, ft', r.plan.seamLF, 20]]);

r = result([room({ len: d(17), wid: d(14) })], { kind: 'carpet', repeat: '18', rollLen: d(30) });
example('Rolls and seams', "Patterned carpet, 17' x 14', 18\" repeat, 30' rolls",
  "17' + 6\" = 210\". 210 / 18 = 11.67, so 12 repeats = 18' per drop. Two drops = 36' = 48 sq yd. Only one 18' drop fits on a 30' roll, so 2 rolls.",
  [['Cut length, ft', r.plan.lengthIn / 12, 36], ['Square yards', r.plan.orderSqyd, 48], ['Rolls', r.plan.rolls, 2]]);

r = result([room({ len: d(13), wid: d(11), run: 'wid' })], { kind: 'carpet' });
example('Rolls and seams', "Running a 13' x 11' room the short way", "13' across needs a seam: two 11' 6\" cuts = 23'. The long way is one 13' 6\" cut. The app reports 9' 6\" of roll saved = 12.67 sq yd.",
  [['Short way, ft', r.plan.lengthIn / 12, 23], ['Saving shown, sq yd', r.plan.perRoom.r0.saveSqyd, 12.667]]);

r = result([room({ len: d(20), wid: d(12) })], { kind: 'sheet', rollWid: d(6), loss: '0.5' }, 'commercial');
example('Rolls and seams', "Sheet vinyl, 20' x 12' on a 6' roll, where the seam overlap forces a third width",
  "Two 6' widths lose ½\" at the seam, so they only cover 11' 11½\". A third cut is needed: 3 x 20' 3\" = 60' 9\" x 6' = 40.5 sq yd, with two 20' seams.",
  [['Roll to cut, ft', r.plan.lengthIn / 12, 60.75], ['Square yards', r.plan.orderSqyd, 40.5], ['Seams, ft', r.plan.seamLF, 40]]);

r = result([room({ len: d(15), wid: d(15), qty: '2' })], { kind: 'carpet' });
example('Rolls and seams', "Two bedrooms exactly alike, 15' x 15' on a 12' roll",
  "One room alone takes 31'. For two, the 3' 6\" fills come out side by side: two drops and one shared cut, 3 x 15' 6\" = 46' 6\" = 62 sq yd, not 62'. Two 15' seams.",
  [['Roll to cut, ft', r.plan.lengthIn / 12, 46.5], ['Square yards', r.plan.orderSqyd, 62], ['Seams, ft', r.plan.seamLF, 30], ['Pieces', r.plan.pieces.length, 4]]);

/* ---------- base, moisture ---------- */

const tj = jobOf([odd], { kind: 'vct' }, 'commercial');
const t = C.trimResult({ waste: '10', pack: '120', tube: '50' }, tj);
example('Base and moisture', 'Cove base for the 76 ft room, 10% waste, 120 ft cartons, 50 ft per tube', '76 x 1.10 = 83.6 ft, so 1 carton. 76 / 50 = 1.52, so 2 tubes.',
  [['Order, ft', t.want, 83.6], ['Cartons', t.packs, 1], ['Tubes', t.tubes, 2]]);
example('Base and moisture', 'How many moisture tests', '3 for the first 1,000 sq ft, then 1 for each additional 1,000 or part of it. 4,500 sq ft: 3 + 4 = 7.',
  [['1,000 sq ft', C.testsNeeded(1000), 3], ['1,001 sq ft', C.testsNeeded(1001), 4], ['4,500 sq ft', C.testsNeeded(4500), 7]]);
example('Base and moisture', 'Moisture pass or fail', 'At the limit passes, over the limit fails, no limit typed means no verdict.',
  [['80 against 80', C.moistureStatus({ value: '80', limit: '80' }), 'pass'], ['81 against 80', C.moistureStatus({ value: '81', limit: '80' }), 'fail'], ['81, no limit', C.moistureStatus({ value: '81', limit: '' }), 'open']]);

r = result([Lroom, flight], { kind: 'carpet', under: { on: true, waste: '10', cover: '270' } });
example('Boxes', 'Carpet pad for the 252 sq ft L-shape and the stairs, 270 sq ft rolls', '(252 + 58.75) x 1.10 = 341.8 sq ft, so 2 rolls.', [['Pad, sq ft', r.under.wantSqft, 341.825], ['Rolls', r.under.rolls, 2]]);

const twoRooms = jobOf([room({ len: d(12), wid: d(10) }), room({ len: d(14), wid: d(12) })], { kind: 'lvp' });
example('Base and moisture', "Quarter round in a 12' x 10' kitchen but not in the 14' x 12' bedroom next to it", 'Kitchen walls: 2 x (12 + 10) = 44 ft. With 10% waste = 48.4 ft. The bedroom adds 52 ft only when it is switched on.',
  [['Kitchen only, ft', C.trimResult({ waste: '10', skip: ['r1'] }, twoRooms).want, 48.4], ['Both rooms, ft', C.trimResult({ waste: '10', skip: [] }, twoRooms).want, 105.6]]);

/* ---------- tools ---------- */

let sq = C.squareCheck(144, 192, 240.25);
example('Tools', "Is it square? 12' and 16' sides, measured 20' ¼\" corner to corner", "12, 16, 20 is a 3-4-5 triangle, so the diagonal should be 20'. Out by (240.25 x 240.25 - 144 x 144 - 192 x 192) / (2 x 144) = 120.0625 / 288 = 0.417\".",
  [['Diagonal, ft', sq.diagonal / 12, 20], ['Out by, in', sq.off, 0.4169], ["Biggest 3-4-5 in a 14' x 10' corner", C.squareCheck(168, 120).triangle * 5, 15]]);
let rl = C.rowLayout(147, 7, 0, 0.25);
example('Tools', "First and last row: 7\" plank across 12' 3\" with a ¼\" gap at each wall", '147 - 0.5 = 146.5. Nineteen full rows = 133. (146.5 - 133) / 2 = 6 3/4\" at each wall.',
  [['Edge rows, in', rl.edge, 6.75], ['Full rows between', rl.full, 19], ['First full row starts, in', rl.first, 7], ['Last row if the first is full, in', rl.last, 6.5]]);
rl = C.rowLayout(121, 12);
const rl2 = C.rowLayout(120, 12, 0.125);
example('Tools', "First and last row: 12\" tile across 10' 1\", then across 10' with a 1/8\" joint", 'Starting with a full tile leaves a 1" sliver. Balanced: (121 - 9 x 12) / 2 = 6 1/2" at each wall. With joints: (120 - 8 x 12 - 9 x 0.125) / 2 = 11 7/16".',
  [['Sliver, in', rl.last, 1], ['Balanced cut, in', rl.edge, 6.5], ['With joints, in', rl2.edge, 11.4375], ['Shown as', C.sixteenths(rl2.edge, false), '11 7/16"']]);
const lv = C.levelerBags(200, 0.25, 42, 0.125);
example('Tools', 'Leveler, 200 sq ft at ¼" average, bag label says 42 sq ft at 1/8"', '200 x 0.25 / 12 = 4.17 cu ft. One bag makes 42 x 0.125 / 12 = 0.4375 cu ft. 4.17 / 0.4375 = 9.52, so 10 bags.', [['Cubic feet', lv.cuft, 4.1667], ['Bags', lv.bags, 10]]);

/* ---------- quote ---------- */

const qj = jobOf([odd], { kind: 'lvp', waste: '10', box: '23.64' });
let q0 = quoteTotals(qj);
example('Quote', 'A new quote has no prices in it', 'Every line is marked as missing a price and the total is zero.',
  [['Lines missing a price', q0.missing.length, 2], ['Total, cents', q0.total, 0]]);
qj.prices = { 'm:m': { price: '3.29', unit: 'sqft' }, 'l:m': { price: '2.75', unit: 'sqft' } };
qj.quote = { markup: '20', markupOn: 'mat', tax: '8.25', taxOn: 'mat', dep: '50', depMode: 'pct', date: '2026-12-23', valid: '30', number: '1', showRooms: true };
q0 = quoteTotals(qj);
example('Quote', 'Test prices $3.29 material and $2.75 labor, 20% markup and 8.25% tax on materials, 50% deposit',
  '283.68 x 3.29 = 933.31. With 20% = 1,119.97. Labor 247 x 2.75 = 679.25. Tax 1,119.97 x 0.0825 = 92.40. Total 1,891.62. Deposit 945.81.',
  [['Materials', q0.mat / 100, 1119.97, 0.0001], ['Labor', q0.lab / 100, 679.25, 0.0001], ['Tax', q0.tax / 100, 92.4, 0.0001], ['Total', q0.total / 100, 1891.62, 0.0001], ['Deposit', q0.deposit / 100, 945.81, 0.0001], ['Balance', q0.balance / 100, 945.81, 0.0001]]);
const sumLines = quoteLines(qj).reduce((a, l) => a + l.sell, 0);
const boxJob = (box) => { const j = jobOf([odd], { kind: 'lvp', waste: '10', box }); j.prices = { 'm:m': { price: '60', unit: 'box' } }; return quoteTotals(j); };
const haul = tidyJob({ id: 'h', type: 'residential', custom: [{ id: 'x', name: 'Door trim', cls: 'lab', unit: 'each', qty: '' }], prices: { 'c:x': { price: '15', unit: 'each' } } });
example('Quote', 'A price only counts for the unit it was typed for', '12 boxes x $60 = $720. If the box size is then erased, the app must ask again, not charge $60 a square foot. A blank count is asked about too, not quoted as $0.',
  [['12 boxes, $', boxJob('23.64').total / 100, 720], ['No box size, $', boxJob('').total / 100, 0], ['Lines to fix', boxJob('').missing.length, 2], ['Blank count, lines to fix', quoteTotals(haul).missing.length, 1]]);
const paidJob = { ...qj, payments: [{ amount: '945.81' }, { amount: '500' }, { amount: '' }] };
example('Quote', 'Payments on the $1,891.62 job', '945.81 + 500.00 = 1,445.81 paid. 1,891.62 - 1,445.81 = 445.81 still owed. Paying 2,000 leaves nothing owed and 108.38 too much.',
  [['Paid', payState(paidJob).paid / 100, 1445.81, 0.0001], ['Still owed', payState(paidJob).due / 100, 445.81, 0.0001], ['Owed after $2,000', payState({ ...qj, payments: [{ amount: '2,000' }] }).due, 0], ['Too much', payState({ ...qj, payments: [{ amount: '2,000' }] }).over / 100, 108.38, 0.0001]]);
const twoFlat = (a, b) => agreed({ ...qj, custom: [{ id: 'a', name: 'Haul trash', unit: 'flat' }, { id: 'b', name: 'Repair', unit: 'flat' }], prices: { ...qj.prices, 'c:a': { price: a, unit: 'flat' }, 'c:b': { price: b, unit: 'flat' } } });
const signedAs = agreed(qj), again = (change) => { const j = structuredClone(qj); change(j); return agreed(j) === signedAs ? 'still signed' : 'needs a new signature'; };
example('Quote', 'A signature only covers what was signed', 'Notes and photos can change. A price, a room size, the terms or an added charge cannot.',
  [['Add a note', again((j) => { j.notes = 'Gate code'; }), 'still signed'], ['Change a price', again((j) => { j.prices['l:m'].price = '3'; }), 'needs a new signature'], ['Change a room', again((j) => { j.rooms[0].len = d(21); }), 'needs a new signature'],
    ['Swap two prices, same total', twoFlat('100', '50') === twoFlat('50', '100') ? 'still signed' : 'needs a new signature', 'needs a new signature'],
    ['Change the terms', again((j) => { j.quote.terms = 'New'; }), 'needs a new signature'], ['Add a charge', again((j) => { j.custom.push({ id: 'n', name: 'Repair', unit: 'flat', change: true }); }), 'needs a new signature']]);
const oj = jobOf([odd], { kind: 'lvp', name: 'Oak', waste: '10', box: '23.64' });
oj.prices = { 'm:m': { price: '3.29', unit: 'sqft' } };
const [first] = orderItems(oj);
oj.got = { 'm:m': '12 boxes' };
const bigger = structuredClone(oj);
bigger.rooms[0].wid = d(18);
example('Quote', 'The order list', "12 boxes, as worked out above, and no prices. Ticked at 12 boxes, then the room grows to 20' x 18': 307 x 1.1 / 23.64 = 14.29, so 15 boxes. The tick must come off.",
  [['Order', first.qty, '12 boxes'], ['Ticked', gotState(oj, first).ticked, true], ['After the change', orderItems(bigger)[0].qty, '15 boxes'], ['Still ticked', gotState(bigger, orderItems(bigger)[0]).ticked, false], ['Dollar signs on it', orderText(oj).includes('$'), false]]);
example('Quote', 'Lines add up to the subtotal', 'To the cent.', [['Difference, cents', sumLines - q0.subtotal, 0]]);

/* ---------- pickleball ---------- */

const say = (cfg, seq) => play(cfg, [...seq].map((c) => ({ k: 'r', w: c === 'A' ? 0 : 1 })));
const names = [['A1', 'A2'], ['B1', 'B2']];
const who = (s) => `${s.call.join('-')} ${names[s.serving][s.server]} from the ${s.side} to ${names[1 - s.serving][s.receiver]}`;
const dbl = newConfig({ names });
const steps = [['', '0-0-2 A1 from the right to B1'], ['A', '1-0-2 A1 from the left to B2'], ['AB', '0-1-1 B1 from the right to A2'], ['ABB', '1-1-1 B1 from the left to A1'],
  ['ABBA', '1-1-2 B2 from the right to A2'], ['ABBAB', '2-1-2 B2 from the left to A1'], ['ABBABA', '1-2-1 A2 from the right to B1']];
example('Pickleball', 'Doubles, side-out scoring, rally by rally', 'Start at 0-0-2. Only the serving team scores. The starting server is on the right when their team is even, on the left when odd.',
  steps.map(([seq, want]) => [seq ? `After rallies won by ${[...seq].join(', ')}` : 'Start', who(say(dbl, seq)), want]));

const sgl = newConfig({ mode: 'singles' });
let s = say(sgl, 'AAAB');
example('Pickleball', 'Singles, side-out scoring', "Odd score serves from the left, even from the right. After A scores 3 and loses the serve, B serves at 0 from the right and the call is 0-3.",
  [['A at 3 serves from', say(sgl, 'AAA').side, 'left'], ['Call after side out', s.call.join('-'), '0-3'], ['B serves from', s.side, 'right']]);

const to1010 = `${'A'.repeat(10)}B${'B'.repeat(10)}`;
example('Pickleball', 'Win by 2', '11-9 ends the game. 11-10 does not. 12-10 does.',
  [['11-9', say(sgl, `${'A'.repeat(10)}B${'B'.repeat(9)}AA`).winner, 0], ['11-10', say(sgl, `${to1010}B`).winner, null], ['12-10', say(sgl, `${to1010}BB`).winner, 1]]);

const ral = newConfig({ scoring: 'rally', to: 11, names });
const nine = 'AB'.repeat(9); // 9-9
example('Pickleball', 'Rally scoring, doubles', 'Every rally scores, two numbers are called, one server per side, and the receiving side can win the last point (2027 rule 14.A.2).',
  [['Start', who(say(ral, '')), '0-0 A1 from the right to B1'], ['B wins the first rally', who(say(ral, 'B')), '1-0 B2 from the right to A1'], ['9-9, then A, then A', say(ral, `${nine}AA`).winner, 0],
    ['B at 10, A serving, B wins the rally', say(ral, `${'B'.repeat(10)}AB`).winner, 1], ['Same rallies in side-out scoring', say(dbl, `${'B'.repeat(10)}AB`).winner, null]]);

const bo3 = newConfig({ mode: 'singles', bestOf: 3 });
const win = (c) => c.repeat(11);
example('Pickleball', 'Best of 3', 'Teams change ends and first serve after each game. In the deciding game they change ends when someone reaches 6.',
  [['Game 2 first server', say(bo3, win('A')).serving, 1], ['Ends after game 1', say(bo3, win('A')).ends, 1], ['Games after 2', say(bo3, `${win('A')}${win('B')}`).wins.join('-'), '1-1'],
    ['Deciding game at 6 changes ends', say(bo3, `${win('A')}${win('B')}${'A'.repeat(6)}`).ends, 1], ['Match winner', say(bo3, `${win('A')}${win('B')}${win('A')}`).winner, 0]]);

/* ---------- independent checks on thousands of random rooms ---------- */

let seed = 20261223;
const rnd = (a, b) => { seed = (seed * 1103515245 + 12345) % 2147483648; return a + Math.floor((seed / 2147483648) * (b - a + 1)); };
const shoelace = (p) => Math.abs(p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0)) / 2;
const around = (p) => p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + Math.hypot(x - u, y - v); }, 0);

let badArea = 0, badBase = 0;
for (let i = 0; i < 5000; i++) {
  const Ln = rnd(60, 500), Wn = rnd(60, 500), nl = rnd(12, Ln - 24), nw = rnd(12, Wn - 24), b = rnd(6, Ln - nl), dep = rnd(6, 90), cx = rnd(3, Math.min(20, Ln - nl - b + 3)), cy = rnd(3, 20);
  // Outline: bump-out on the bottom wall, angled bottom-left corner only when there is space for it, missing corner top right.
  const clip = b + cx <= Ln;
  const poly = [...(clip ? [[0, cy], [cx, 0]] : [[0, 0]]), [Ln - b, 0], [Ln - b, -dep], [Ln, -dep], [Ln, Wn - nw], [Ln - nl, Wn - nw], [Ln - nl, Wn], [0, Wn]];
  const geo = C.roomGeo(room({ shape: 'L', len: d('', Ln), wid: d('', Wn), notchLen: d('', nl), notchWid: d('', nw),
    pieces: [{ type: 'section', len: d('', b), wid: d('', dep) }, ...(clip ? [{ type: 'cutout', place: 'angle', len: d('', cx), wid: d('', cy) }] : [])] }));
  if (Math.abs(geo.area - shoelace(poly)) > 0.01) badArea++;
  if (Math.abs(geo.baseLF * 12 - around(poly)) > 0.01) badBase++;
}
example('Random checks', '5,000 random odd-shaped rooms, checked against the surveyor\'s polygon formula', 'Each room is also traced corner by corner. Area and wall length must match.',
  [['Rooms with a different area', badArea, 0], ['Rooms with a different wall length', badBase, 0]]);

let over = 0, lost = 0, short = 0, less = 0, gap = 0;
for (let i = 0; i < 3000; i++) {
  const R = [72, 79, 108, 144, 162, 180][rnd(0, 5)], loss = [0, 0.5, 1][rnd(0, 2)], trim = [0, 3, 6][rnd(0, 2)];
  const rooms = Array.from({ length: rnd(1, 4) }, () => {
    const Ln = rnd(40, 480), Wn = rnd(40, 480), L = rnd(0, 1);
    return room({ shape: L ? 'L' : 'rect', len: d('', Ln), wid: d('', Wn), notchLen: d('', rnd(6, Ln - 6)), notchWid: d('', rnd(6, Wn - 6)), run: ['auto', 'len', 'wid'][rnd(0, 2)],
      pieces: rnd(0, 1) ? [{ type: 'closet', len: d('', rnd(24, 120)), wid: d('', rnd(20, 60)), wall: rnd(0, 1) ? 'len' : 'wid' }] : [] });
  });
  if (rnd(0, 1)) rooms.push(flight);
  const p = result(rooms, { kind: 'carpet', rollWid: d('', R), loss: String(loss), trim: String(trim), tseam: !!rnd(0, 1), repeat: String([0, 12, 18][rnd(0, 2)]) });
  const pl = p.plan;
  if (pl.shelves.some((x) => x.usedW > R + 0.01 || x.cols.some((c) => c.used > x.l + 0.01 || c.items.some((q) => q.w > c.w + 0.01)))) over++;
  if (pl.shelves.flatMap((x) => x.cols.flatMap((c) => c.items)).length + pl.tooWide.length !== pl.pieces.length) lost++;
  if (pl.pieces.reduce((a, q) => a + q.w * q.l, 0) > pl.orderSqft * 144 + 0.01) short++;
  if (pl.orderSqft + 0.01 < p.netSqft) less++;
  for (const x of p.rooms.filter((q) => q.kind !== 'stairs')) { // every point across the room must have carpet at least as long as the floor there
    const dir = C.runDir(x), L = C.inches(x.len), W = C.inches(x.wid), [run, across] = dir === 'len' ? [L, W] : [W, L];
    const [nr, na] = x.shape === 'L' ? (dir === 'len' ? [C.inches(x.notchLen), C.inches(x.notchWid)] : [C.inches(x.notchWid), C.inches(x.notchLen)]) : [0, 0];
    const { strips, fromNotch } = pl.perRoom[x.id].main;
    for (let k = 0; k < 12; k++) {
      const at = ((k + 0.5) / 12) * across, floor = na && (fromNotch ? at < na : at > across - na) ? run - nr : run;
      const st = strips.find((q) => at >= q.from - 1e-6 && at <= q.to + 1e-6);
      if (!st || st.len + 1e-6 < floor) gap++;
    }
  }
}
example('Random checks', '3,000 random carpet jobs', 'No cut may be wider than the roll, no piece may go missing, every spot on the floor must be covered, and the order can never be less than the floor.',
  [['Overfilled rolls', over, 0], ['Missing pieces', lost, 0], ['Pieces bigger than the order', short, 0], ['Orders smaller than the floor', less, 0], ['Uncovered spots', gap, 0]]);

let rowsOff = 0, sliver = 0, cornerOff = 0;
for (let i = 0; i < 5000; i++) {
  const wall = rnd(200, 6400) / 16, piece = rnd(32, 384) / 16, joint = rnd(0, 8) / 16, wallGap = rnd(0, 8) / 16, q = C.rowLayout(wall, piece, joint, wallGap);
  if (!q) continue;
  if (!q.one && Math.abs(2 * wallGap + 2 * q.edge + q.full * piece + (q.full + 1) * joint - wall) > 1e-6) rowsOff++;
  if (!q.one && (q.edge > piece + 1e-6 || q.edge < (piece - joint) / 2 - 1e-6)) sliver++;
  const a = rnd(24, 480), b = rnd(24, 480), angle = (rnd(80, 100) * Math.PI) / 180;
  const across = Math.hypot(a - b * Math.cos(angle), b * Math.sin(angle)); // the third side, from the corner points
  if (Math.abs(C.squareCheck(a, b, across).off + b * Math.cos(angle)) > 1e-6) cornerOff++;
}
example('Random checks', '5,000 random row layouts and corners', 'The rows, joints and gaps must add up to the wall. Edge cuts are never wider than a piece or smaller than about half of one. The amount a corner is out must match its angle.',
  [['Rows that do not add up', rowsOff, 0], ['Slivers', sliver, 0], ['Corners judged wrong', cornerOff, 0]]);

let broken = 0;
for (let i = 0; i < 2000; i++) {
  const cfg = newConfig({ mode: rnd(0, 1) ? 'doubles' : 'singles', scoring: rnd(0, 1) ? 'rally' : 'sideout', to: [7, 11, 15, 21][rnd(0, 3)], bestOf: [1, 3, 5][rnd(0, 2)], first: rnd(0, 1) });
  const ev = [];
  let st = play(cfg, ev), n = 0;
  while (st.winner === null && n++ < 1500) {
    const before = st;
    ev.push({ k: 'r', w: rnd(0, 1) });
    st = play(cfg, ev);
    const same = st.game === before.game && st.winner === null, w = ev[ev.length - 1].w;
    if (same) {
      const gained = st.score[0] + st.score[1] - before.score[0] - before.score[1];
      if (gained !== (cfg.scoring === 'rally' || w === before.serving ? 1 : 0)) broken++;
      if (gained && st.score[w] !== before.score[w] + 1) broken++;
    }
  }
  if (st.winner === null || st.games.some((x) => Math.max(...x.score) < cfg.to || Math.abs(x.score[0] - x.score[1]) < 2)) broken++;
  if (JSON.stringify(play(cfg, ev.slice(0, -1)).score) === JSON.stringify(st.score) && cfg.scoring === 'rally' && st.winner === null) broken++;
}
example('Random checks', '2,000 random pickleball matches played to the end', 'Points only go to the right side, and every finished game is won by 2 or more.', [['Rule breaks', broken, 0]]);

/* ---------- PDF and backup files ---------- */

const pdfBytes = new Uint8Array(await quotePdf(qj, { name: 'Test Floors (& Co.)', phone: '555-0100' }).arrayBuffer());
const raw = Array.from(pdfBytes, (b) => String.fromCharCode(b)).join('');
const xrefAt = Number(raw.match(/startxref\n(\d+)/)[1]);
const offs = [...raw.slice(xrefAt).matchAll(/^(\d{10}) 00000 n/gm)].map((m) => Number(m[1]));
const ctx = document.createElement('canvas').getContext('2d');
const sample = 'Install LVP, 247 sq ft: $1,891.62 (WAVE Typography)';
const widths = [false, true].map((b) => { ctx.font = `${b ? 'bold ' : ''}100px Arial`; return Math.abs(ctx.measureText(sample).width - textWidth(sample, 100, b)); });
ctx.fontKerning = 'none';
const widthsNoKern = [false, true].map((b) => { ctx.font = `${b ? 'bold ' : ''}100px Arial`; return Math.abs(ctx.measureText(sample).width - textWidth(sample, 100, b)); });
example('Files', 'The quote PDF is a valid file', 'Every entry in its index must point at the right place, and its letter widths must match the real font.',
  [['Index points at the index', raw.slice(xrefAt, xrefAt + 4), 'xref'], ['Wrong entries', offs.filter((o, i) => !raw.startsWith(`${i + 1} 0 obj`, o)).length, 0],
    ['Width error, regular (of 100)', Math.min(widths[0], widthsNoKern[0]), 0, 1], ['Width error, bold (of 100)', Math.min(widths[1], widthsNoKern[1]), 0, 1],
    ['Markup is not mentioned', /markup/i.test(raw), false], ['Long words wrap', wrap('W'.repeat(200), 10, false, 300).every((l) => textWidth(l, 10) <= 300), true]]);
const text = async (blob) => Array.from(new Uint8Array(await blob.arrayBuffer()), (b) => String.fromCharCode(b)).join('');
const crew = await text(jobSheetPdf(tidyJob({ ...structuredClone(qj), name: 'Crew test', custom: [{ id: 'c', name: 'Haul trash', unit: 'flat' }], materials: [...qj.materials, { id: 'k', kind: 'carpet', trim: '6' }], rooms: [...qj.rooms, { ...Lroom, id: 'z', matId: 'k' }] })));
const crewAt = Number(crew.match(/startxref\n(\d+)/)[1]);
const crewIndex = [...crew.slice(crewAt).matchAll(/^(\d{10}) 00000 n/gm)].map((m) => Number(m[1]));
example('Files', 'The job sheet for the crew', 'A valid file with the rooms and the cut list, and nothing about money.',
  [['Wrong entries', crewIndex.filter((o, i) => !crew.startsWith(`${i + 1} 0 obj`, o)).length, 0], ['Has the cut list', crew.includes('Cut list: Carpet'), true], ['Dollar signs on it', /\$|markup|deposit/i.test(crew), false]]);
const frozen = { lines: quoteLines(qj), totals: quoteTotals(qj), signed: { name: 'Pat Example', date: '2026-12-23', ink: { w: 1000, h: 500, lines: [[10, 10, 200, 300], [400, 400]] } } };
const later = structuredClone(qj);
later.prices['l:m'].price = '99';
const kept = await text(quotePdf(later, {}, null, frozen)), bill = await text(quotePdf({ ...qj, payments: paidJob.payments }, {}, null, { invoice: true }));
example('Files', 'The signed copy and the invoice', 'The signed copy still prints 1,891.62 after a price changes later. The invoice asks for 445.81 and has no signature line.',
  [['Signed total', kept.includes('($1,891.62)'), true], ['Signer named', kept.includes('Accepted by Pat Example'), true], ['Balance on the invoice', bill.includes('($445.81)'), true], ['Signature line on the invoice', bill.includes('Accepted by'), false]]);
const oldJob = tidyJob({ id: 'o', type: 'residential', name: 'From version 1.0.0', rooms: structuredClone(qj.rooms), materials: structuredClone(qj.materials), trims: [{ id: 't', name: 'Quarter round', waste: '10' }], prices: structuredClone(qj.prices), quote: structuredClone(qj.quote) });
example('Files', 'A job saved by the first version still opens', 'Its measurements and money stay the same, and the new parts start out empty.',
  [['Materials, $', quoteTotals(oldJob).mat / 100, 1119.97, 0.0001], ['Payments, tests, to-dos', oldJob.payments.length + oldJob.approvals.length + oldJob.todo.length, 0], ['Trim still in every room, ft', C.trimResult(oldJob.trims[0], oldJob).lf, 76]]);
const refuse = (text) => { try { readBackup(text); return 'accepted'; } catch { return 'refused'; } };
example('Files', 'Restore refuses files that are not backups', 'A wrong or damaged file must be refused before anything changes.',
  [['Not JSON', refuse('hello'), 'refused'], ['Some other app', refuse('{"app":"x","jobs":[]}'), 'refused'], ['Newer version', refuse('{"app":"squared-up","version":9,"jobs":[]}'), 'refused'], ['Real, empty backup', refuse('{"app":"squared-up","version":1,"jobs":[]}'), 'accepted']]);
void Pdf;

export default results;
