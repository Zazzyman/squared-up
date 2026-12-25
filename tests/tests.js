// Worked examples. The "by hand" answers were worked out on paper first, then compared with the app.

import * as C from '../js/calc.js';
import { newConfig, nextRound, nightTable, play, standings } from '../js/pickle.js';
import * as H from '../js/hours.js';
import * as Q from '../js/quiz.js';
import * as R from '../js/record.js';
import { GEAR_FROM, GUIDES, KIT, NEW_JERSEY, STOPS, TOOLS, WORDS, CALLS, guideFor } from '../js/learn.js';
import { drawn } from '../js/gear.js';
import { gotState, orderItems, orderText } from '../js/order.js';
import { jobSheetPdf, moisturePdf } from '../js/job-pdf.js';
import { textWidth, wrap } from '../js/pdf.js';
import { readBackup, tidyJob } from '../js/store.js';
import { LEVELS, markName, markSize, tapeQuestion } from '../js/tape.js';
import { clock } from '../js/words.js';

const d = C.dim;
const results = [];
const near = (a, b, tol = 0.005) => typeof a === 'number' && Math.abs(a - b) <= tol;
function example(group, title, hand, checks) {
  results.push({ group, title, hand, checks: checks.map(([what, got, want, tol]) => ({
    what, got, want, ok: typeof want === 'number' ? near(got, want, tol) : got === want,
  })) });
}

const room = (o) => ({ id: 'r', kind: 'room', name: 'Room', shape: 'rect', pieces: [], doors: [], ...o });
// Six inches extra per cut unless the example says otherwise. The app starts a new job at three.
const jobOf = (rooms, m = {}) => tidyJob({
  id: 'j', rooms: rooms.map((r, i) => ({ ...r, id: `r${i}`, matId: 'm' })), materials: [{ id: 'm', trim: '6', ...m }],
});
const result = (rooms, m) => { const j = jobOf(rooms, m); return C.materialResult(j.materials[0], j); };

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

r = result([room({ len: d(40), wid: d(30) })], { kind: 'vct', waste: '10', box: '45', attic: '2', adh: { on: true, rate: '285', size: '4' } });
example('Boxes', "VCT, 40' x 30', 10% waste plus 2% attic stock, 45 sq ft cartons, adhesive at 285 sq ft per gallon in 4-gallon pails",
  '1,200 x 1.12 = 1,344. 1,344 / 45 = 29.87, so 30 cartons. Adhesive: 1,200 / 285 = 4.21 gal, so 2 pails.',
  [['Cartons', r.boxes, 30], ['Gallons', r.adh.amount, 4.2105], ['Pails', r.adh.packs, 2]]);

const noPail = jobOf([room({ len: d(40), wid: d(25) })], { kind: 'vct', waste: '0', box: '45', adh: { on: true, rate: '200', unit: 'gallon', size: '' } });
const glueLine = orderItems(noPail).find((x) => x.key.endsWith(':a'));
example('Boxes', 'Adhesive with no pail size typed yet', '1,000 / 200 = 5 gallons. It does not guess how many pails that is.',
  [['Gallons', C.materialResult(noPail.materials[0], noPail).adh.amount, 5], ['Pails', C.materialResult(noPail.materials[0], noPail).adh.packs, 0], ['On the list', glueLine.qty, '5 gallons'], ['What it says', glueLine.detail, 'Pail size not typed yet']]);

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

r = result([room({ len: d(20), wid: d(11) })], { kind: 'sheet', rollWid: d(6), loss: '0.5', trim: '3' });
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

r = result([room({ len: d(20), wid: d(12) })], { kind: 'sheet', rollWid: d(6), loss: '0.5', trim: '3' });
example('Rolls and seams', "Sheet vinyl, 20' x 12' on a 6' roll, where the seam overlap forces a third width",
  "Two 6' widths lose ½\" at the seam, so they only cover 11' 11½\". A third cut is needed: 3 x 20' 3\" = 60' 9\" x 6' = 40.5 sq yd, with two 20' seams.",
  [['Roll to cut, ft', r.plan.lengthIn / 12, 60.75], ['Square yards', r.plan.orderSqyd, 40.5], ['Seams, ft', r.plan.seamLF, 40]]);

r = result([room({ len: d(15), wid: d(15), qty: '2' })], { kind: 'carpet' });
example('Rolls and seams', "Two offices exactly alike, 15' x 15' on a 12' roll",
  "One room alone takes 31'. For two, the 3' 6\" fills come out side by side: two drops and one shared cut, 3 x 15' 6\" = 46' 6\" = 62 sq yd, not 62'. Two 15' seams.",
  [['Roll to cut, ft', r.plan.lengthIn / 12, 46.5], ['Square yards', r.plan.orderSqyd, 62], ['Seams, ft', r.plan.seamLF, 30], ['Pieces', r.plan.pieces.length, 4]]);

/* ---------- base, moisture ---------- */

const tj = jobOf([odd], { kind: 'vct' });
const t = C.trimResult({ waste: '10', pack: '120', tube: '50' }, tj);
example('Base and moisture', 'Cove base for the 76 ft room, 10% waste, 120 ft cartons, 50 ft per tube', '76 x 1.10 = 83.6 ft, so 1 carton. 76 / 50 = 1.52, so 2 tubes.',
  [['Needed, ft', t.want, 83.6], ['Cartons', t.packs, 1], ['Tubes', t.tubes, 2]]);
example('Base and moisture', 'How many moisture tests', '3 for the first 1,000 sq ft, then 1 for each additional 1,000 or part of it. 4,500 sq ft: 3 + 4 = 7.',
  [['1,000 sq ft', C.testsNeeded(1000), 3], ['1,001 sq ft', C.testsNeeded(1001), 4], ['4,500 sq ft', C.testsNeeded(4500), 7]]);
example('Base and moisture', 'Moisture pass or fail', 'At the limit passes, over the limit fails, no limit typed means no verdict.',
  [['80 against 80', C.moistureStatus({ value: '80', limit: '80' }), 'pass'], ['81 against 80', C.moistureStatus({ value: '81', limit: '80' }), 'fail'], ['81, no limit', C.moistureStatus({ value: '81', limit: '' }), 'open']]);

r = result([Lroom, flight], { kind: 'carpet', under: { on: true, waste: '10', cover: '270' } });
example('Boxes', 'Carpet pad for the 252 sq ft L-shape and the stairs, 270 sq ft rolls', '(252 + 58.75) x 1.10 = 341.8 sq ft, so 2 rolls.', [['Pad, sq ft', r.under.wantSqft, 341.825], ['Rolls', r.under.rolls, 2]]);

const twoRooms = jobOf([room({ len: d(12), wid: d(10) }), room({ len: d(14), wid: d(12) })], { kind: 'lvp' });
example('Base and moisture', "Rubber base in a 12' x 10' office but not in the 14' x 12' storeroom next to it", 'Office walls: 2 x (12 + 10) = 44 ft. With 10% waste = 48.4 ft. The storeroom adds 52 ft only when it is switched on.',
  [['Office only, ft', C.trimResult({ waste: '10', skip: ['r1'] }, twoRooms).want, 48.4], ['Both rooms, ft', C.trimResult({ waste: '10', skip: [] }, twoRooms).want, 105.6]]);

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

/* ---------- material check ---------- */

const oj = jobOf([odd], { kind: 'lvp', name: 'Oak', lot: 'A12', waste: '10', box: '23.64' });
const [first] = orderItems(oj);
oj.got = { 'm:m': '12 boxes' };
const bigger = structuredClone(oj);
bigger.rooms[0].wid = d(18);
example('Material check', 'Counting what showed up', "12 boxes, as worked out above. Ticked at 12 boxes, then the room turns out to be 20' x 18': 307 x 1.1 / 23.64 = 14.29, so 15 boxes. The tick must come off.",
  [['Needed', first.qty, '12 boxes'], ['Ticked', gotState(oj, first).ticked, true], ['After the change', orderItems(bigger)[0].qty, '15 boxes'], ['Still ticked', gotState(bigger, orderItems(bigger)[0]).ticked, false],
    ['The text to send', orderText(oj), 'Material list\n\nLVP, Oak: 12 boxes (283.7 sq ft, at 23.64 sq ft each. Lot A12)']]);
const bags = tidyJob({ id: 'b', extras: { prep: [{ id: 'a', name: 'Leveler', cls: 'mat', unit: 'bag', qty: '10' }, { id: 'b', name: 'Primer', cls: 'mat', unit: 'each', qty: '' }, { id: 'c', name: 'Grind high spots', cls: 'lab', unit: 'flat' }] } });
example('Material check', 'Floor prep', 'Material to carry in is on the list. Work to do is not. A blank count says to ask instead of showing zero.',
  [['Lines', orderItems(bags).length, 2], ['Leveler', orderItems(bags)[0].qty, '10 bags'], ['Primer', orderItems(bags)[1].qty, 'Ask how much']]);

/* ---------- hours ---------- */

const shift = (date, start, end, lunch = '', o = {}) => ({ id: `${date}${start}`, date, start, end, lunch, ...o });
example('Hours', 'One day', '6:30 AM to 3:00 PM is 8 h 30 min. Less a 30 minute break = 8 hours. 6:00 PM to 2:30 AM the next morning is 8 h 30 min.',
  [['Day shift, hours', H.shiftMinutes(shift('2026-12-21', '06:30', '15:00', '30')) / 60, 8], ['Night shift, hours', H.shiftMinutes(shift('2026-12-21', '18:00', '02:30')) / 60, 8.5], ['New Year\'s Eve night, hours', H.shiftMinutes(shift('2026-12-31', '22:00', '06:00')) / 60, 8],
    ['Not finished yet', H.shiftMinutes(shift('2026-12-21', '06:30', '')), 0], ['Break longer than the day', H.shiftMinutes(shift('2026-12-21', '06:30', '07:00', '60')), 0], ['Shown as', H.hm(510), '8 h 30 min'], ['Just a quarter hour', H.hm(15), '15 min'], ['On the hour', H.hm(480), '8 h'], ['On a pay stub', H.decimal(495), '8.25'], ['Midnight', clock('00:15'), '12:15 AM'], ['Noon', clock('12:05'), '12:05 PM']]);
example('Hours', 'Which week a day falls in', 'December 20, 2026 is a Sunday. In a Sunday week the 26th is the last day. In a Monday week the 20th still belongs to the week of the 14th. January 1, 2027 is a Friday.',
  [['The 26th, Sunday week', H.weekOf('2026-12-26'), '2026-12-20'], ['The 20th, Sunday week', H.weekOf('2026-12-20'), '2026-12-20'], ['The 20th, Monday week', H.weekOf('2026-12-20', 1), '2026-12-14'], ['January 1, Sunday week', H.weekOf('2027-01-01'), '2026-12-27'], ['Last day of that week', H.addDays('2026-12-27', 6), '2027-01-02']]);
const work = [...['20', '21', '22', '23', '24'].map((x) => shift(`2026-12-${x}`, '06:00', '15:30', '30')), shift('2026-12-19', '06:00', '15:00'), shift('2026-12-27', '06:00', '10:00')];
const wk = H.weekTotals(work, '2026-12-20');
example('Hours', 'Overtime counts past 40 in the week', 'Five days of 9 h 30 min less a 30 minute break = 5 x 9 = 45 hours, so 5 are past 40. The Saturday before and the Sunday after belong to other weeks. In a Monday week the 20th drops out and the 27th comes in: 4 x 9 + 4 = 40, so none are over.',
  [['Hours', wk.total / 60, 45], ['Past 40', wk.over / 60, 5], ['Days in it', wk.shifts.length, 5], ['Exactly 40 is not over', H.weekTotals(work, '2026-12-21', 1).over, 0], ['Monday week, hours', H.weekTotals(work, '2026-12-21', 1).total / 60, 40], ['Weeks on file', H.weeks(work).join(' '), '2026-12-27 2026-12-20 2026-12-13']]);
const pub = H.weekTotals([shift('2026-12-21', '06:00', '12:00', '', { public: true }), shift('2026-12-21', '13:00', '18:00', '', { public: true }), shift('2026-12-22', '06:00', '16:00')], '2026-12-20');
example('Hours', 'Public jobs also show the time past 8 in a day', 'Monday on a school job: 6 + 5 = 11 hours, so 3 are past 8. Tuesday on a private job: 10 hours, which only counts toward the 40.',
  [['Public work past 8, hours', pub.longDays / 60, 3], ['Hours', pub.total / 60, 21], ['Past 40', pub.over, 0], ['Any public work', pub.anyPublic, true], ['Any in the week above', wk.anyPublic, false]]);
const mixed = H.mergeHours({ id: 'hours', list: [{ id: 'a', at: 5, end: '15:00' }, { id: 'b', at: 9, end: '14:00' }], ok: { x: true } }, { id: 'hours', list: [{ id: 'a', at: 8, end: '16:00' }, { id: 'b', at: 2, end: '12:00' }, { id: 'c', at: 1 }], ok: { y: true } });
example('Hours', 'Adding a backup keeps every day', 'Days in both copies keep the newer one: a from the backup, b from the phone. Day c comes along.',
  [['Days', mixed.list.length, 3], ['Day a ends', mixed.list.find((x) => x.id === 'a').end, '16:00'], ['Day b ends', mixed.list.find((x) => x.id === 'b').end, '14:00'], ['Pay stub ticks', Object.keys(mixed.ok).length, 2]]);

/* ---------- tape practice ---------- */

let tapeSeed = 7, tapeBad = 0, tapeOff = 0;
const tapeRnd = () => { tapeSeed = (tapeSeed * 1103515245 + 12345) % 2147483648; return tapeSeed / 2147483648; };
for (const [step] of LEVELS) for (let i = 0; i < 3000; i++) {
  const k = Number(step), t9 = tapeQuestion(k, tapeRnd);
  if (new Set(t9.options.map(markName)).size !== 4 || !t9.options.includes(t9.six) || t9.six % k || t9.six % 16 === 0) tapeBad++;
  if (t9.from < 0 || t9.options.some((v) => v < t9.from * 16 || v > t9.from * 16 + 48)) tapeOff++;
}
example('Tape practice', 'Names of the marks', '52 sixteenths is 3 whole inches (48) and 4 more, which is 3 1/4". 9,000 random questions must each have four different answers, one of them right, all of them on the piece of tape shown.',
  [['52 sixteenths', markName(52), '3 1/4"'], ['8 sixteenths', markName(8), '1/2"'], ['37 sixteenths', markName(37), '2 5/16"'], ['32 sixteenths', markName(32), '2"'], ['Longest mark', markSize(48), 5], ['Shortest mark', markSize(37), 1], ['Bad questions', tapeBad, 0], ['Answers off the picture', tapeOff, 0]]);

/* ---------- lessons ---------- */

const pages = [...STOPS, ...GUIDES], links = [...pages.flatMap((p) => p.from), ...NEW_JERSEY.flatMap((p) => p[2]), ...GEAR_FROM];
example('Lessons', 'Every page says where it came from', 'No page without a source, no broken link format, no two pages with one address, and a guide for each floor a helper lays on commercial jobs.',
  [['Pages with no source', pages.filter((p) => !p.from.length).length + NEW_JERSEY.filter((p) => !p[2].length).length, 0], ['Links that are not https', links.filter(([, u]) => !/^https:\/\/[\w.-]+\/\S*$/.test(u)).length, 0], ['Repeated addresses', pages.length - new Set(pages.map((p) => p.id)).size, 0],
    ['Floors without a guide', ['carpetTile', 'vct', 'lvt', 'lvp', 'sheet', 'carpet'].filter((k) => !guideFor(k)).length, 0], ['Repeated words', WORDS.length - new Set(WORDS.map(([w]) => w)).size, 0], ['Words in order', WORDS.every(([w], i) => !i || WORDS[i - 1][0].localeCompare(w, 'en', { sensitivity: 'base', ignorePunctuation: true }) <= 0), true],
    ['Phone numbers that are not ten digits', CALLS.filter(([, , t]) => t.replace(/\D/g, '').length !== 10).length, 0], ['Repeated things in the bag', KIT.length - new Set(KIT).size, 0]]);

/* ---------- quick answers on site ---------- */

let q = C.roomLayout(246, 150, 24, 24);
example('New tools', "Room layout: 20' 6\" x 12' 6\" with 24 in. tile", "Length 246 in: 9 full tiles are 216, 30 left over, 15 at each end. That is 11 rows, odd, so a tile sits on the center line. Width 150 in: 5 full tiles are 120, 30 left, 15 each side. 7 rows, odd. 11 x 7 = 77 tiles.",
  [['Cut at the ends', q.long.edge, 15], ['Full tiles along', q.long.full, 9], ['Edge on the center line', q.long.onEdge, false], ['Cut at the sides', q.wide.edge, 15], ['Center, in', q.long.mid, 123], ['Tiles', q.tiles, 77]]);
q = C.roomLayout(120, 100, 12, 12);
example('New tools', "Room layout: 10' x 8' 4\" with 12 in. tile", 'Length 120 in is exactly 10 tiles, nothing to cut, even, so an edge sits on the line. Width 100 in: 7 full are 84, 16 left, 8 each side, 9 rows.',
  [['Nothing to cut along', q.long.exact, true], ['Edge on the line', q.long.onEdge, true], ['Cut at the sides', q.wide.edge, 8], ['Tiles', q.tiles, 90]]);
q = C.roomLayout(121, 97, 12, 12, 0.25);
example('New tools', 'Room layout with a 1/4 in. joint', 'Length 121: 9 full tiles and 10 joints are 108 + 2.5 = 110.5, so 10.5 left, 5.25 each. That is under half a tile, so the app uses 8 full: 96 + 9 x 0.25 = 98.25, 22.75 left, 11.375 each.',
  [['Cut at the ends', q.long.edge, 11.375], ['Full tiles', q.long.full, 8], ['Both ways add up to the room', q.wide.edge * 2 + q.wide.full * 12 + (q.wide.full + 1) * 0.25, 97]]);
q = C.cartons(300, '10', 48);
example('New tools', 'Cartons: 300 sq ft, 10% waste, 48 sq ft a carton', '300 x 1.1 = 330. 330 / 48 = 6.875, so 7 cartons, which cover 336.', [['With waste', q.want, 330], ['Cartons', q.count, 7], ['They cover', q.covers, 336], ['No box size, no guess', C.cartons(300, '10', 0).count, 0], ['An exact fit is not rounded up', C.cartons(440, '10', 48.4).count, 10]]);
q = C.bagsFor(480, 95);
example('New tools', 'Bags: 480 sq ft at 95 sq ft a bag', '480 / 95 = 5.05, so 6 bags. Two coats is 960 / 95 = 10.1, so 11.', [['Bags', q.bags, 6], ['Two coats', C.bagsFor(480, 95, '2').bags, 11], ['Exactly 5 bags', C.bagsFor(475, 95).bags, 5], ['No label, no guess', C.bagsFor(480, 0).bags, 0]]);
q = C.cartTrips(33, 42, 500);
example('New tools', 'Cart trips: 33 cartons at 42 lb on a 500 lb cart', '500 / 42 = 11.9, so 11 at a time. 33 / 11 = 3 trips. 33 x 42 = 1,386 lb.', [['At a time', q.atOnce, 11], ['Trips', q.trips, 3], ['Pounds', q.total, 1386], ['34 cartons', C.cartTrips(34, 42, 500).trips, 4], ['One is too heavy', C.cartTrips(4, 55, 50).tooHeavy, true], ['Fits in one trip', C.cartTrips(4, 42, 500).trips, 1]]);
{
  const plan = (run) => C.rollPlan([{ id: 'r', kind: 'room', name: 'Room', shape: 'rect', len: C.dim(30), wid: C.dim(18), pieces: [], run }], { kind: 'carpet', rollWid: C.dim(12), trim: C.CUT_EXTRA, loss: 0 }), long = plan('len'), wide = plan('wid');
  example('New tools', "Off the roll: 30' x 18' room, 12' carpet", "Along the length: one full width and one 6' 3\" fill, both 30' 3\" long, 60' 6\" off the roll with one 30' seam. Along the width: 12' + 12' + 6', three cuts of 18' 3\", 54' 9\" with two 18' seams.",
    [['Along the length, inches', long.lengthIn, 726], ['Seam, feet', long.seamLF, 30], ['Square yards', long.orderSqyd, 80.6667], ['Along the width, inches', wide.lengthIn, 657], ['Seam, feet', wide.seamLF, 36]]);
}
q = C.glueFor(1500, 180, 4);
example('New tools', 'Glue: 1,500 sq ft at 180 sq ft a gallon, 4 gallon pails', '1,500 / 180 = 8.33 gallons. 8.33 / 4 = 2.08, so 3 pails.', [['Gallons', q.gallons, 8.3333], ['Pails', q.pails, 3], ['No label, no guess', C.glueFor(1500, 0, 4).pails, 0]]);
q = C.baseFor(64, 3, '10', 4, 50);
example('New tools', 'Cove base: 64 ft of wall, one 3 ft doorway, 4 ft pieces, 10% waste, 50 ft a tube', '61 ft of base. 61 x 1.1 = 67.1. 67.1 / 4 = 16.8, so 17 pieces. 61 / 50 = 1.22, so 2 tubes.', [['Base, ft', q.lf, 61], ['Pieces', q.pieces, 17], ['Tubes', q.tubes, 2], ['Doors wider than the walls', C.baseFor(2, 3, '10', 4, 50).lf, 0]]);
q = C.stairsFor({ treads: '12', risers: '13', wide: 42, deep: 11, high: 7, stick: 144 });
example('New tools', '12 treads and 13 risers, 42 in. wide, 11 in. deep, 7 in. high, 12 ft nosing', '12 x 42 x 11 = 5,544 and 13 x 42 x 7 = 3,822. 9,366 / 144 = 65.04 sq ft. Nosing 12 x 3.5 = 42 ft. Three 42 in. strips come out of 12 ft, so 4 pieces.', [['Square feet', q.sqft, 65.0417], ['Nosing, ft', q.noseLF, 42], ['Nosing pieces', q.sticks, 4]]);
q = C.doorStrips([{ kind: 'Reducer', w: d(3) }, { kind: 'Reducer', w: d(6) }, { kind: 'T-mold', w: d(3) }, { kind: 'Reducer', w: d(3, 6) }, { kind: 'T-mold', w: d() }], 96);
example('New tools', 'Doorways: reducers at 3 ft, 6 ft and 3 ft 6 in, a T-mold at 3 ft, from 8 ft pieces', 'Reducers: 6 ft from one, 3 ft 6 in + 3 ft from the next. 2 pieces, 12.5 ft. T-mold: 1 piece. The blank one is left out.', [['Kinds', q.length, 2], ['Reducer pieces', q[0].pieces, 2], ['Reducer, ft', q[0].lf, 12.5], ['T-mold pieces', q[1].pieces, 1]]);
q = C.spacesUnder(100, 12);
let gaps = C.evenGaps(120, '3', 12);
example('New tools', 'Even spacing', '100 in with marks no more than 12 in apart: 100 / 12 = 8.33, so 9 spaces of 11.11. Three 12 in. things on a 120 in wall: 84 left over 4 gaps = 21. They start at 21, 54 and 87.',
  [['Spaces', q.spaces, 9], ['Each', q.each, 11.1111], ['Gap', gaps.gap, 21], ['Second starts at', gaps.starts[1], 54], ['Third starts at', gaps.starts[2], 87], ['Too many to fit', C.evenGaps(20, '3', 12).fits, false]]);
q = C.taper(24, 1, 120);
example('New tools', 'Angle cuts', 'A 90 degree corner is 45 on the saw. A 135 degree corner is (180 - 135) / 2 = 22.5. A wall out 1 in over 10 ft takes 24 x 1 / 120 = 0.2 in off one side of a 24 in. tile. A 12 in. tile is 16.97 in corner to corner.',
  [['Square corner', C.miter(90), 45], ['Wide corner', C.miter(135), 22.5], ['Not a corner', C.miter(180), null], ['Taper, in', q.cut, 0.2], ['Taper, degrees', q.angle, 0.4774], ['Diagonal', C.diagonalTile(12).across, 16.9706], ['Half', C.diagonalTile(12).half, 8.4853]]);
const lim = { tempLow: '65', tempHigh: '85', rhLow: '', rhHigh: '65' };
example('New tools', 'Room air against a label of 65 to 85 degrees and 65% at most', '64 is low, 70 is fine, 70% is high. With no limits typed nothing is judged.', [['64 degrees', C.airCheck({ temp: '64', rh: '50' }, lim).temp, 'low'], ['70 degrees', C.airCheck({ temp: '70', rh: '50' }, lim).temp, 'ok'], ['70 percent', C.airCheck({ temp: '70', rh: '70' }, lim).rh, 'high'], ['No limits', C.airCheck({ temp: '20', rh: '99' }, {}).temp, '']]);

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

/* ---------- tape math ---------- */

example('Tape math', "7' 3 3/8\" plus 2' 10 1/2\", take away 1' 1 7/8\"", '87.375 + 34.5 = 121.875 in. Take away 13.875 = 108 in, which is 9 ft even.',
  [['Total, in', C.tapeSum([{ op: '+', d: d(7, 3, 0.375) }, { op: '+', d: d(2, 10, 0.5) }, { op: '-', d: d(1, 1, 0.875) }]), 108], ['A minus on the first line is ignored', C.tapeSum([{ op: '-', d: d(2) }, { op: '-', d: d(0, 6) }]), 18]]);
const thirds = C.evenMarks(120, '3'), quarters = C.evenMarks(96, 4);
example('Tape math', 'Even marks along a wall', "10 ft in 3 spaces: 120 / 3 = 40 in, so marks at 40 and 80. 8 ft in 4 spaces: marks at 2', 4' and 6'. One space needs no marks.",
  [['10 ft in 3, each space, in', thirds.each, 40], ['Marks', thirds.marks.join(), '40,80'], ['8 ft in 4, marks', quarters.marks.join(), '24,48,72'], ['64 ft in 64, each space, in', C.evenMarks(768, 64).each, 12], ['One space', C.evenMarks(96, 1), null]]);

/* ---------- how far along, and his record ---------- */

const crewJob = tidyJob({ id: 'a', rooms: [room({ id: '1', len: d(30), wid: d(20), matId: 'ct', stage: 'down' }), room({ id: '2', len: d(50), wid: d(8), matId: 'v', stage: 'done' }), room({ id: '3', len: d(10), wid: d(10), qty: '2', matId: 'v', stage: 'prep' })], materials: [{ id: 'ct', kind: 'carpetTile' }, { id: 'v', kind: 'vct' }] });
const along = R.jobProgress(crewJob), before3 = R.jobProgress(tidyJob({ id: 'b', rooms: [room({ len: d(10), wid: d(10) })] }));
example('Progress', 'A gym with the floor down, a hall all done, and two offices just prepped', '600 + 400 + 2 x 100 = 1,200 sq ft. Down: 600 + 400 = 1,000, or 83.3%. The bar gives a room a third for each step: (600 x 2 + 400 x 3 + 200 x 1) / 3 = 866.7, or 72.2%.',
  [['Square feet', along.area, 1200], ['Square feet down', along.down, 1000], ['Share down', along.laid, 0.8333], ['Share of the work', along.share, 0.7222], ['Rooms finished', along.finished, 1], ['A room from an older version', R.stageName({}), 'Not started'], ['And its job', before3.started || before3.share, 0]]);
const worked = [{ id: '1', date: '2026-12-21', start: '07:00', end: '15:30', lunch: '30', site: 'Oak School', did: ['carpetTile', 'prep'] }, { id: '2', date: '2026-12-21', start: '18:00', end: '20:00', lunch: '', site: 'oak school ', did: ['carpetTile'] },
  { id: '3', date: '2026-12-22', start: '07:00', end: '12:00', lunch: '', site: '', jobId: 'a', did: ['vct'] }, { id: '4', date: '2026-12-23', start: '07:00', end: '', site: 'Not finished', did: ['cove'] }, { id: '5', date: '2026-12-19', start: '07:00', end: '08:00', lunch: '', site: 'Oak School' }];
const mine = R.record([crewJob], worked, { vct: 250 });
example('Progress', 'My record', 'Floors: 600 carpet tile, 400 VCT, and 250 VCT kept from a job he deleted = 1,250. Hours: 8 + 2 + 5 + 1 = 16 on 3 days at 2 sites. Two shifts on one day are one day of carpet tile. A day with no finish time does not count yet.',
  [['Square feet', mine.sqft, 1250], ['VCT', mine.floors.vct, 650], ['Hours', mine.minutes / 60, 16], ['Days', mine.days, 3], ['Sites', mine.sites, 2], ['Days of carpet tile', mine.did.carpetTile, 1], ['Days of cove base', mine.did.cove ?? 0, 0]]);
const gone = { kept: { vct: 250 }, jobs: { a: { vct: 400, carpetTile: 600 }, z: { lvt: 90 } } };
const joined = R.mergeRecord({ kept: { vct: 250 }, jobs: { z: { lvt: 90 } } }, { kept: { vct: 200, wood: 50 }, jobs: { y: { cove: 5 } } });
example('Progress', 'A deleted job that comes back from a backup counts once', 'Deleted: job a with 1,000 sq ft and job z with 90, on top of 250 from before. All gone: 1,340. With job a back on the list it is counted there, so 340 stays.',
  [['All deleted', R.record([], [], R.keptFloors(gone, [])).sqft, 1340], ['Job a is back', R.record([], [], R.keptFloors(gone, [crewJob])).sqft, 340], ['With its own floors', R.record([crewJob], [], R.keptFloors(gone, [crewJob])).sqft, 1340],
    ['VCT after adding a backup', joined.kept.vct, 250], ['Wood only in the backup', joined.kept.wood, 50], ['Deleted jobs from both', Object.keys(joined.jobs).sort().join(), 'y,z'], ['A record from an older version', R.record([], [], R.keptFloors({ kept: { vct: 7 } }, [])).sqft, 7]]);
const renamed = R.record([tidyJob({ id: 'q', name: 'Oak School gym' })], [{ date: '2026-12-21', start: '07:00', end: '08:00', site: 'Oak School', jobId: 'q' }, { date: '2026-12-22', start: '07:00', end: '08:00', site: 'Oak School gym', jobId: 'q' }]);
example('Progress', 'Renaming a job does not make a second site', 'Two days on the same job, one saved under its old name, are one site.', [['Sites', renamed.sites, 1]]);
const dated = (id, date, more = {}) => tidyJob({ id, date, status: 'scheduled', ...more });
const now = R.todaysJobs([dated('later', '2026-12-30'), dated('soon', '2026-12-28', { time: '07:00' }), dated('early', '2026-12-23', { time: '06:00' }), dated('on', '2026-12-21', { dateEnd: '2026-12-28', status: 'progress' }), dated('over', '2026-12-23', { status: 'done' }), dated('gone', '2026-12-20'), dated('blank', '')], '2026-12-23');
example('Progress', "Today's job on December 23", 'The job in progress from December 21 to 28 comes first, then the one that starts at 6 today. Finished, past and undated jobs stay out. The next one is December 28.',
  [['Now', now.now.id, 'on'], ['Also today', now.more.map((j) => j.id).join(), 'early'], ['Next', now.next.id, 'soon']]);

/* ---------- quizzes ---------- */

const skills = { id: 'skills', quiz: {} };
const tries = [R.keepScore(skills, 'vct', 3, 5, 1), R.keepScore(skills, 'vct', 4, 5, 2), R.keepScore(skills, 'vct', 2, 5, 3)];
const both = R.mergeSkills({ quiz: { vct: { best: 4, of: 5 }, cove: { best: 5, of: 5 } } }, { quiz: { vct: { best: 5, of: 5 }, cove: { best: 2, of: 5 }, dust: { best: 5, of: 5 }, gym: { best: 1, of: 0 } } });
example('Quizzes', 'Passing a lesson', 'One miss is fine: 4 of 5 passes and 3 of 5 does not. The best try is kept. Adding a backup keeps the better score of the two.',
  [['3 of 5', tries[0], false], ['4 of 5', tries[1], true], ['Still passed after a bad try', tries[2], true], ['Best kept', skills.quiz.vct.best, 4], ['VCT after adding a backup', both.quiz.vct.best, 5], ['Cove base after adding a backup', both.quiz.cove.best, 5], ['Lesson only in the backup', both.quiz.dust?.best, 5], ['Damaged score', both.quiz.gym === undefined, true]]);
const asked = Object.values(Q.QUIZ).flat(), DRILLS = ['lay', 'tape', 'words', 'gear'], day = (n) => H.addDays('2026-12-23', n);
const runs = Object.keys(Q.QUIZ).concat('words').flatMap((id) => Q.quizFor(id));
example('Quizzes', 'The questions hold together', 'Every lesson has a quiz or a drill. Each question has three different answers and the right one is always on the screen. The question and the word of the day go through the whole list before one comes back.',
  [['Lessons with no quiz', R.LESSONS.filter((id) => !Q.QUIZ[id] && !DRILLS.includes(id)).length, 0], ['Quizzes with no lesson', Object.keys(Q.QUIZ).filter((id) => !R.LESSONS.includes(id)).length, 0], ['Quizzes under 4 questions', Object.values(Q.QUIZ).filter((l) => l.length < 4).length, 0],
    ['Questions without 3 different answers', asked.filter(([, a]) => a.length !== 3 || new Set(a).size !== 3).length, 0], ['Repeated questions', asked.length - new Set(asked.map(([a]) => a)).size, 0], ['Right answer missing', runs.filter((q) => !q.options.includes(q.right) || new Set(q.options).size !== 3).length, 0],
    ['Different questions in a full round', new Set(Array.from({ length: Q.QUESTION_COUNT }, (_, i) => Q.dayQuestion(day(i)).ask)).size, asked.length], ['Different words in a full round', new Set(Array.from({ length: WORDS.length }, (_, i) => Q.dayWord(day(i))[0])).size, WORDS.length],
    ['Same question all day', JSON.stringify(Q.dayQuestion('2026-12-25')) === JSON.stringify(Q.dayQuestion('2026-12-25')), true]]);

const hands = Array.from({ length: 200 }, () => Q.quizFor('gear')).flat(), ids = TOOLS.map(([id]) => id);
example('Quizzes', 'Hand me the right tool', 'Each question shows four different tools and one of them is the tool that was asked for. Every tool has a drawing, and over 200 rounds every tool gets asked for.',
  [['Tools', TOOLS.length, 18], ['Repeated tools', ids.length - new Set(ids).size, 0], ['Tools with no drawing', ids.filter((id) => !drawn().includes(id)).length, 0], ['Drawings with no tool', drawn().filter((id) => !ids.includes(id)).length, 0],
    ['Questions in a round', Q.quizFor('gear').length, 8], ['Questions without 4 different tools', hands.filter((q) => new Set(q.options).size !== 4).length, 0], ['Right answer missing', hands.filter((q) => !q.options.includes(q.right)).length, 0],
    ['Question and answer that do not match', hands.filter((q) => q.ask !== `Hand me the ${TOOLS.find(([id]) => id === q.right)[1].toLowerCase()}.`).length, 0], ['Different tools asked for', new Set(hands.map((q) => q.right)).size, 18]]);

const wins = (names, team, n = 11, mode = 'doubles') => ({ cfg: newConfig({ mode, scoring: 'rally', to: 11, bestOf: 1, names }), events: Array.from({ length: n }, () => ({ k: 'r', w: team })) });
example('Pickleball', 'Standings', 'Al and Bo beat Cy and Di. Bo and Di beat Al and Cy. Cy beats Di in singles. A match that was not finished does not count. "al " is the same person as Al.',
  [['In order', standings([wins([['Al', 'Bo'], ['Cy', 'Di']], 0), wins([['al ', 'Cy'], ['Bo', 'Di']], 1), wins([['Di', 'nobody'], ['Cy', 'nobody']], 1, 11, 'singles'), wins([['Al', 'Bo'], ['Cy', 'Di']], 1, 6)]).map((p) => `${p.name} ${p.won}-${p.lost}`).join(', '), 'Bo 2-0, Al 1-1, Cy 1-2, Di 1-2']]);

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

// Whole evenings of round robin, with one to three courts.
let twice = 0, unfair = 0, wrongSize = 0, stale = 0;
for (let n = 4; n <= 12; n++) for (let courts = 1; courts <= 3; courts++) for (let go = 0; go < 4; go++) {
  const who12 = Array.from({ length: n }, (_, i) => `P${i}`), rounds = [], count = new Map(who12.map((x) => [x, 0])), mates = new Map();
  for (let r = 0; r < n; r++) {
    const next = nextRound(who12, rounds, courts, () => Math.random()), on = next.games.flatMap((g) => g.t.flat());
    if (new Set([...on, ...next.sit]).size !== n || on.length + next.sit.length !== n) twice++;
    if (next.games.length !== Math.min(courts, Math.floor(n / 4))) wrongSize++;
    on.forEach((x) => count.set(x, count.get(x) + 1));
    next.games.forEach((g) => g.t.forEach((t) => { const k = t.slice().sort().join(); mates.set(k, (mates.get(k) || 0) + 1); }));
    rounds.push(next);
  }
  if (Math.max(...count.values()) - Math.min(...count.values()) > 2) unfair++;
  if (n >= 6 && Math.max(...mates.values()) > 2) stale++;
}
example('Random checks', '108 evenings of round robin, 4 to 12 people on 1 to 3 courts', 'Everyone is in each round once, playing or sitting. After as many rounds as there are people, nobody has played over 2 games more than anyone else, and with 6 or more nobody has had the same partner over twice.',
  [['Someone in twice or missing', twice, 0], ['Wrong number of games', wrongSize, 0], ['Unfair turns', unfair, 0], ['Same partner too often', stale, 0]]);
const night = nightTable(['Ana', 'Ben', 'Cal', 'Dee', 'Eve'], [{ sit: ['Eve'], games: [{ t: [['Ana', 'Ben'], ['Cal', 'Dee']], s: ['11', '4'] }] }, { sit: ['Ana'], games: [{ t: [['Ben', 'Cal'], ['Dee', 'Eve']], s: ['9', '11'] }] }, { sit: ['Ben'], games: [{ t: [['Ana', 'Cal'], ['Dee', 'Eve']], s: ['11', ''] }] }]);
example('Pickleball', 'Round robin standings', 'Ana and Ben win 11-4, then Dee and Eve win 11-9. The third game has only one score, so it does not count yet. Most wins first, then points up or down.',
  [['Order', night.map((p) => p.name).join(' '), 'Ana Ben Eve Dee Cal'], ['Ana', night[0].diff, 7], ['Ben', night[1].diff, 5], ['Dee', night[3].diff, -5], ['Cal lost', night[4].lost, 2]]);

/* ---------- PDF and backup files ---------- */

const text = async (blob) => Array.from(new Uint8Array(await blob.arrayBuffer()), (b) => String.fromCharCode(b)).join('');
const wrongEntries = (raw) => {
  const at = Number(raw.match(/startxref\n(\d+)/)[1]);
  const index = [...raw.slice(at).matchAll(/^(\d{10}) 00000 n/gm)].map((m) => Number(m[1]));
  return raw.startsWith('xref', at) && index.length ? index.filter((o, i) => !raw.startsWith(`${i + 1} 0 obj`, o)).length : 'no index';
};
const full = tidyJob({ id: 's', name: 'Crew (test) job', address: '1 Main St', lead: 'Pat Example', leadPhone: '555-0100', date: '2026-12-28', time: '06:30', notes: 'Use the back door', safe: { old: 'yes' },
  asks: [{ id: '1', text: 'Which way do the arrows go?' }, { id: '2', text: 'Already answered', done: true }], todo: [{ id: '1', text: 'Count the cartons' }], extras: { prep: [{ id: 'p', name: 'Leveler', cls: 'mat', unit: 'bag', qty: '10' }] },
  areas: [{ id: 'A', name: 'Phase 1' }], rooms: [{ ...odd, id: 'y', matId: 'm', areaId: 'A' }, { ...Lroom, id: 'z', matId: 'k', areaId: 'gone' }], materials: [{ id: 'm', kind: 'lvp', name: 'Oak', waste: '10', box: '23.64' }, { id: 'k', kind: 'carpet', trim: '3' }],
  moisture: [{ id: 'q', date: '2026-12-23', method: 'rh', value: '81', limit: '80', place: 'Hall' }],
  quote: { scope: 'Old quote words', terms: 'Net 30' }, prices: { 'm:m': { price: '3.29' } }, custom: [{ id: 'c', name: 'Trip charge' }], payments: [{ amount: '500' }] });
const ctx = document.createElement('canvas').getContext('2d');
const sample = 'Install LVP, 247 sq ft: 20\' 6" (WAVE Typography)';
const off = (kern) => [false, true].map((b) => { ctx.fontKerning = kern; ctx.font = `${b ? 'bold ' : ''}100px Arial`; return Math.abs(ctx.measureText(sample).width - textWidth(sample, 100, b)); });
const [kerned, plainly] = [off('auto'), off('none')];
const crew = await text(jobSheetPdf(full)), damp = await text(moisturePdf(full));
example('Files', 'The job sheet for the lead', 'A valid file with the rooms, the cuts and the questions still open. A room whose area was removed is still on it. Nothing left over from version 1 about money.',
  [['Wrong entries', wrongEntries(crew), 0], ['Cut list', crew.includes('Cut list: Carpet'), true], ['Open question', crew.includes('Which way do the arrows go?'), true], ['Answered question', crew.includes('Already answered'), false], ['Start time', crew.includes('December 28, 2026, 6:30 AM'), true],
    ['Old floor warning', crew.includes('Old floor: not cleared yet'), true], ['Leveler', crew.includes('(Leveler, 10 bags)'), true], ['Room with no area', crew.includes('Other areas'), true], ['Money on it', /\$|3\.29|quote|trip charge|net 30|deposit/i.test(crew), false],
    ['Width error, regular (of 100)', Math.min(kerned[0], plainly[0]), 0, 1], ['Width error, bold (of 100)', Math.min(kerned[1], plainly[1]), 0, 1], ['Long words wrap', wrap('W'.repeat(200), 10, false, 300).every((l) => textWidth(l, 10) <= 300), true]]);
example('Files', 'The moisture log', 'A valid file. 81 against a limit of 80 is over.', [['Wrong entries', wrongEntries(damp), 0], ['Reading', damp.includes('81 % RH'), true], ['Verdict', damp.includes('Over limit'), true]]);
const oldJob = tidyJob({ id: 'o', type: 'residential', status: 'quoted', name: 'From version 1', rooms: [{ ...odd, id: 'r0', matId: 'm' }], materials: [{ id: 'm', kind: 'lvp', trim: '6', waste: '10', box: '23.64' }], trims: [{ id: 't', name: 'Quarter round', waste: '10' }], extras: { tearOn: true }, prices: { x: { price: '3.29' } }, quote: { scope: 'Kept' } });
example('Files', 'A job saved by version 1 still opens', 'Its measurements and boxes stay the same. The quote is kept in the file but never shown. A tear-out job now starts with the old floor question set to yes.',
  [['Boxes', C.materialResult(oldJob.materials[0], oldJob).boxes, 12], ['Base in every room, ft', C.trimResult(oldJob.trims[0], oldJob).lf, 76], ['Status', oldJob.status, 'scheduled'], ['Quote still in the file', oldJob.quote.scope, 'Kept'], ['Old floor', oldJob.safe.old, 'yes'], ['Cleared', oldJob.safe.ok, false], ['Questions and to-dos', oldJob.asks.length + oldJob.todo.length, 0]]);
const refuse = (text) => { try { readBackup(text); return 'accepted'; } catch { return 'refused'; } };
example('Files', 'Restore refuses files that are not backups', 'A wrong or damaged file must be refused before anything changes.',
  [['Not JSON', refuse('hello'), 'refused'], ['Some other app', refuse('{"app":"x","jobs":[]}'), 'refused'], ['Newer version', refuse('{"app":"squared-up","version":9,"jobs":[]}'), 'refused'], ['Real, empty backup', refuse('{"app":"squared-up","version":1,"jobs":[]}'), 'accepted']]);

export default results;
