// Measuring and material math. Pure functions, no screen code.
// Lengths are inches and areas are square inches unless a name says otherwise.

export const EPS = 1e-6;

export function num(v) {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : 0;
  if (typeof v !== 'string') return 0;
  let s = v.trim();
  s = /^\d*,\d{1,2}$/.test(s) ? s.replace(',', '.') : s.replace(/,/g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
export const isBlank = (v) => v === undefined || v === null || String(v).trim() === '';
export const inches = (d) => (d ? num(d.ft) * 12 + num(d.in) + num(d.fr) : 0);
export const dim = (ft = '', inch = '', fr = 0) => ({ ft: String(ft), in: String(inch), fr });
export const up = (x) => (x > EPS ? Math.ceil(x - EPS) : 0);
const pct = (v) => num(v) / 100;

export function ftIn(totalInches) {
  const eighths = Math.round(totalInches * 8);
  const ft = Math.floor(eighths / 96);
  const rest = eighths - ft * 96;
  const whole = Math.floor(rest / 8);
  const fr = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'][rest % 8];
  const inch = `${whole || (fr ? '' : 0)}${fr}`;
  return ft ? (whole || fr ? `${ft}' ${inch}"` : `${ft}'`) : `${inch}"`;
}

// Layout cuts are read off a tape to the nearest sixteenth.
export function sixteenths(total, feet = true) {
  const all = Math.round(total * 16), ft = feet ? Math.floor(all / 192) : 0, rest = all - ft * 192, whole = Math.floor(rest / 16);
  let top = rest % 16, bottom = 16;
  while (top && top % 2 === 0) { top /= 2; bottom /= 2; }
  const inch = `${whole || (top ? '' : 0)}${top ? `${whole ? ' ' : ''}${top}/${bottom}` : ''}"`;
  return ft ? (rest ? `${ft}' ${inch}` : `${ft}'`) : inch;
}

/* ---------- product types ---------- */

export const KINDS = {
  carpet: { name: 'Carpet', roll: true, rollFt: 12, loss: 0 },
  sheet: { name: 'Sheet vinyl', roll: true, rollFt: 12, loss: 0.5 },
  carpetTile: { name: 'Carpet tile', waste: 5 },
  lvp: { name: 'LVP', waste: 10 },
  lvt: { name: 'LVT', waste: 10 },
  vct: { name: 'VCT', waste: 10, box: 45 },
  hardwood: { name: 'Hardwood', waste: 10 },
  laminate: { name: 'Laminate', waste: 10 },
  tile: { name: 'Tile', waste: 10 },
};
// The order they are offered in, most common on commercial jobs first.
export const KIND_ORDER = ['carpetTile', 'vct', 'lvt', 'sheet', 'carpet', 'lvp', 'tile', 'hardwood', 'laminate'];
export const PATTERNS = {
  straight: { name: 'Straight', waste: null },
  diagonal: { name: 'Diagonal', waste: 15 },
  herringbone: { name: 'Herringbone', waste: 20 },
};
export const patternWaste = (kind, pattern) => PATTERNS[pattern]?.waste ?? KINDS[kind].waste ?? 10;
export const CUT_EXTRA = 3; // CRI 104 5.1: cut the roll at least 3 in. longer than the measurement

/* ---------- rooms and stairs ---------- */

// Hotel rooms, offices, classrooms: measure one, then say how many are exactly alike.
export const roomQty = (r) => Math.min(500, Math.max(1, Math.floor(num(r.qty))));

// Everything here is for all of the rooms that are alike, except oneSqft.
export function roomGeo(r) {
  if (r.kind === 'stairs') return stairGeo(r);
  const L = inches(r.len), W = inches(r.wid);
  const issues = [];
  let area = L * W;
  let base = 2 * (L + W);
  if (r.shape === 'L') {
    const nl = inches(r.notchLen), nw = inches(r.notchWid);
    if (nl && nw && L && W) {
      if (nl >= L || nw >= W) issues.push('The missing corner is as big as the room. Check those numbers.');
      else area -= nl * nw; // the walls around a missing corner add up to the same perimeter
    }
  }
  let cut = 0;
  for (const p of r.pieces || []) {
    const l = inches(p.len), w = inches(p.wid);
    if (!l || !w) continue;
    if (p.type === 'closet') {
      area += l * w;
      base += 2 * (l + w) - 2 * Math.min(inches(p.open), l);
    } else if (p.type === 'section') {
      area += l * w;
      base += 2 * w;
    } else if (p.type === 'cutout') {
      if (p.place === 'angle') {
        cut += (l * w) / 2;
        base += Math.hypot(l, w) - (l + w);
      } else {
        cut += l * w;
        if (p.place === 'middle') base += p.base ? 2 * (l + w) : 0;
        else if (p.place === 'corner') base += p.base ? 0 : -(l + w);
        else base += p.base ? 2 * w : -l;
      }
    }
  }
  if (cut && cut >= area) issues.push('The cutouts are bigger than the room. Check those numbers.');
  area = Math.max(0, area - cut);
  let doors = 0;
  for (const d of r.doors || []) doors += inches(d.width) * (isBlank(d.count) ? 1 : num(d.count));
  if (doors > base && L && W) issues.push('The door openings are wider than the walls. Check those numbers.');
  base = Math.max(0, base - doors);
  if (!isBlank(r.baseOverride)) base = num(r.baseOverride) * 12;
  if (!L || !W) base = isBlank(r.baseOverride) ? 0 : base;
  const q = roomQty(r);
  return { area: area * q, sqft: (area * q) / 144, sqyd: (area * q) / 1296, baseLF: (base * q) / 12, doorsLF: (doors * q) / 12, issues, qty: q, oneSqft: area / 144 };
}

export function stairGeo(r) {
  const w = inches(r.stairWid), tread = inches(r.tread), riser = inches(r.riser);
  const q = roomQty(r);
  const treads = Math.floor(num(r.treads)) * q, risers = Math.floor(num(r.risers)) * q;
  const area = w * (treads * tread + risers * riser);
  return {
    area, sqft: area / 144, sqyd: area / 1296, baseLF: 0, doorsLF: 0, issues: [], qty: q, oneSqft: area / 144 / q,
    treads, risers, steps: Math.max(treads, risers), noseLF: (treads * w) / 12,
  };
}

/* ---------- roll goods: breadths, seams and a cut list ---------- */

export const runDir = (r) =>
  r.run === 'len' || r.run === 'wid' ? r.run : inches(r.len) >= inches(r.wid) ? 'len' : 'wid';

function regions(r, dir) {
  const L = inches(r.len), W = inches(r.wid);
  const out = [];
  if (L && W) {
    let nl = r.shape === 'L' ? inches(r.notchLen) : 0;
    let nw = r.shape === 'L' ? inches(r.notchWid) : 0;
    if (nl >= L || nw >= W || !nl || !nw) nl = nw = 0;
    out.push(dir === 'len'
      ? { main: true, label: r.name || 'Room', run: L, across: W, nr: nl, na: nw }
      : { main: true, label: r.name || 'Room', run: W, across: L, nr: nw, na: nl });
  }
  for (const p of r.pieces || []) {
    if (p.type === 'cutout') continue; // carpet is laid over and cut out, so it is not saved
    const along = inches(p.len), depth = inches(p.wid);
    if (!along || !depth) continue;
    const lenwise = p.wall === 'wid' ? depth : along;
    const widwise = p.wall === 'wid' ? along : depth;
    out.push({
      label: `${r.name || 'Room'}, ${p.name || (p.type === 'closet' ? 'closet' : 'section')}`,
      run: dir === 'len' ? lenwise : widwise, across: dir === 'len' ? widwise : lenwise, nr: 0, na: 0,
    });
  }
  return out;
}

// Lay strips side by side across a region. The missing corner of an L sits at the far side.
export function layStrips(reg, R, loss, fromNotch) {
  const { run, across, nr, na } = reg;
  const strips = [], seams = [];
  let pos = 0;
  while (pos < across - EPS && strips.length < 400) {
    const first = strips.length === 0;
    const end = Math.min(across, pos + (first ? R : R - loss));
    const inNotch = na > 0 && (fromNotch ? end <= na + EPS : pos >= across - na - EPS);
    strips.push({ from: pos, to: end, net: end - pos, len: inNotch ? run - nr : run });
    if (!first) {
      const at = fromNotch ? across - pos : pos; // measured from the full-length side
      seams.push({ at, len: na > 0 && at > across - na + EPS ? run - nr : run });
    }
    pos = end;
  }
  return { strips, seams };
}

function cutsFor(reg, o) {
  const { R, trim, loss, repeat, tseam, joins } = o;
  const options = [false, ...(reg.na ? [true] : [])].map((fromNotch) => {
    const { strips, seams } = layStrips(reg, R, loss, fromNotch);
    const pieces = [], tight = [];
    let cross = 0;
    strips.forEach((s, i) => {
      const only = strips.length === 1, fill = i === strips.length - 1 && !only;
      const want = only ? s.net + trim : fill ? s.net + trim + loss : R;
      if (want > R + EPS) {
        const spare = R - s.net - (only ? 0 : loss);
        tight.push({ label: reg.label, spare: Math.max(0, spare) });
      }
      const w = Math.min(R, want);
      let count = 1, len = s.len + trim;
      if (fill && tseam) {
        count = Math.max(1, Math.min(Math.floor(R / w + EPS), Math.floor(s.len / 36)));
        len = (s.len + trim + ((count - 1) * trim) / 2) / count;
        cross += (count - 1) * s.net;
      }
      if (repeat > 0 && (strips.length > 1 || joins || !reg.main)) len = up(len / repeat) * repeat;
      for (let k = 0; k < count; k++) {
        pieces.push({ w, l: len, label: reg.label + (fill ? ', fill' : only ? '' : `, drop ${i + 1}`) });
      }
    });
    return { pieces, tight, strips, seams, cross, fromNotch, size: pieces.reduce((t, p) => t + p.w * p.l, 0) };
  });
  return options.reduce((a, b) => (b.size < a.size - EPS ? b : a));
}

// Place pieces on the roll without turning them, so the pile always runs the same way.
export function packRoll(pieces, R) {
  const shelves = [], tooWide = [];
  let open = []; // cuts that still have a gap, so a job with hundreds of rooms stays quick
  const order = pieces.slice().sort((a, b) => b.l - a.l || b.w - a.w);
  for (const p of order) {
    if (p.w > R + EPS) { tooWide.push(p); continue; }
    let done = false;
    for (const s of open) {
      const col = s.cols.find((c) => p.w <= c.w + EPS && c.used + p.l <= s.l + EPS);
      if (col) { col.items.push(p); col.used += p.l; done = true; break; }
      if (s.usedW + p.w <= R + EPS) {
        s.cols.push({ w: p.w, used: p.l, items: [p] }); s.usedW += p.w; done = true; break;
      }
    }
    if (!done) {
      const s = { l: p.l, usedW: p.w, cols: [{ w: p.w, used: p.l, items: [p] }] };
      shelves.push(s);
      if (p.w < R - EPS) open.push(s);
    } else open = open.filter((s) => s.usedW < R - EPS || s.cols.some((c) => c.used < s.l - EPS));
  }
  return { shelves, tooWide, length: shelves.reduce((t, s) => t + s.l, 0) };
}

export function rollOpts(m) {
  const R = inches(m.rollWid) || KINDS[m.kind].rollFt * 12;
  const loss = Math.min(num(m.loss), R / 2);
  return { R, trim: num(m.trim), loss, repeat: num(m.repeat), tseam: !!m.tseam };
}

function roomCuts(r, o, dir) {
  const regs = regions(r, dir);
  const all = regs.map((g) => cutsFor(g, { ...o, joins: regs.length > 1 }));
  return {
    pieces: all.flatMap((a) => a.pieces), tight: all.flatMap((a) => a.tight),
    seamIn: all.reduce((t, a) => t + a.seams.reduce((x, s) => x + s.len, 0), 0),
    crossIn: all.reduce((t, a) => t + a.cross, 0),
    main: all[0], dir,
  };
}

export function stairPieces(r, R) {
  const g = stairGeo(r);
  const w = inches(r.stairWid) + num(r.sideExtra);
  const tread = inches(r.tread), riser = inches(r.riser), nose = num(r.stepExtra);
  if (!g.area) return [];
  const out = [];
  const both = Math.min(g.treads, g.risers);
  for (let i = 0; i < both; i++) out.push({ w, l: tread + riser + nose, label: `${r.name || 'Stairs'}, step` });
  for (let i = both; i < g.treads; i++) out.push({ w, l: tread + nose, label: `${r.name || 'Stairs'}, tread` });
  for (let i = both; i < g.risers; i++) out.push({ w, l: riser + nose, label: `${r.name || 'Stairs'}, riser` });
  return out;
}

export function rollPlan(rooms, m) {
  const o = rollOpts(m);
  const pieces = [], tight = [], perRoom = {};
  let seamIn = 0, crossIn = 0;
  for (const r of rooms) {
    if (r.kind === 'stairs') { pieces.push(...stairPieces(r, o.R)); continue; }
    const dir = runDir(r);
    const c = roomCuts(r, o, dir), q = roomQty(r);
    const times = (list) => Array.from({ length: q }, () => list).flat();
    pieces.push(...times(c.pieces)); tight.push(...c.tight);
    seamIn += c.seamIn * q; crossIn += c.crossIn * q;
    const other = roomCuts(r, o, dir === 'len' ? 'wid' : 'len');
    const mine = packRoll(times(c.pieces), o.R).length, theirs = packRoll(times(other.pieces), o.R).length;
    perRoom[r.id] = { ...c, saveSqyd: ((mine - theirs) * o.R) / 1296, otherSeamLF: other.seamIn / 12 };
  }
  const pack = packRoll(pieces, o.R);
  const cutIn = Math.ceil(pack.length - EPS);
  const lengthIn = up(cutIn * (1 + pct(m.extra)));
  const rollLen = inches(m.rollLen);
  let rolls = 0, tooLong = false;
  if (rollLen) {
    const bins = [];
    for (const s of pack.shelves) {
      if (s.l > rollLen + EPS) { tooLong = true; continue; }
      const i = bins.findIndex((b) => b + s.l <= rollLen + EPS);
      if (i < 0) bins.push(s.l); else bins[i] += s.l;
    }
    rolls = Math.max(bins.length, up(lengthIn / rollLen));
  }
  return {
    ...pack, R: o.R, pieces, tight, perRoom, cutIn, lengthIn, rolls, tooLong,
    seamLF: seamIn / 12, crossLF: crossIn / 12, orderSqft: (lengthIn * o.R) / 144, orderSqyd: (lengthIn * o.R) / 1296,
  };
}

// Cuts that are exactly alike are listed once.
export function cutGroups(shelves) {
  const out = [];
  shelves.forEach((shelf, i) => {
    const parts = {};
    for (const q of shelf.cols.flatMap((c) => c.items)) { const k = `${q.label}: ${ftIn(q.w)} x ${ftIn(q.l)}`; parts[k] = (parts[k] || 0) + 1; }
    const what = Object.entries(parts).map(([k, c]) => (c > 1 ? `${k} (${c})` : k)).join('; ');
    if (out.at(-1)?.what === what) out.at(-1).to = i + 1; else out.push({ shelf, what, from: i + 1, to: i + 1 });
  });
  return out;
}

/* ---------- strips of trim cut from fixed-length sticks ---------- */

export function sticks(lengths, stick) {
  if (!stick) return 0;
  let whole = 0;
  const bins = [];
  for (let len of lengths.slice().sort((a, b) => b - a)) {
    while (len > stick + EPS) { whole++; len -= stick; }
    if (len <= EPS) continue;
    const i = bins.findIndex((b) => b + len <= stick + EPS);
    if (i < 0) bins.push(len); else bins[i] += len;
  }
  return whole + bins.length;
}

/* ---------- one material line ---------- */

export function materialResult(m, job) {
  const kind = KINDS[m.kind];
  const rooms = (job.rooms || []).filter((r) => r.matId === m.id);
  let net = 0, floor = 0, steps = 0;
  const nose = [];
  for (const r of rooms) {
    const g = roomGeo(r);
    net += g.sqft;
    if (r.kind === 'stairs') {
      steps += g.steps;
      for (let i = 0; i < g.treads; i++) nose.push(inches(r.stairWid));
    } else floor += g.sqft;
  }
  const out = { kind, rooms, netSqft: net, netSqyd: net / 9, floorSqft: floor, steps };

  if (kind.roll) {
    out.plan = rollPlan(rooms, m);
    out.orderSqft = out.plan.orderSqft;
  } else {
    out.wantSqft = net * (1 + pct(m.waste)) + net * pct(m.attic);
    out.box = num(m.box);
    out.boxes = out.box ? up(out.wantSqft / out.box) : 0;
    out.orderSqft = out.box ? out.boxes * out.box : out.wantSqft;
  }
  out.realWaste = net ? ((out.orderSqft - net) / net) * 100 : 0;

  if (m.under?.on) {
    const under = m.kind === 'carpet' ? net : floor; // pad goes on carpeted stairs too, but not under hard stair treads
    const want = under * (1 + pct(m.under.waste)), cover = num(m.under.cover);
    out.under = { wantSqft: want, rolls: cover ? up(want / cover) : 0, cover };
  }
  if (m.adh?.on) {
    const rate = num(m.adh.rate), size = isBlank(m.adh.size) ? (['bag', 'tube'].includes(m.adh.unit) ? 1 : 0) : num(m.adh.size); // no pail size yet, so gallons only
    out.adh = { amount: rate ? net / rate : 0, packs: rate && size ? up(net / (rate * size)) : 0, rate, size };
  }
  const groups = {};
  for (const t of m.trans || []) {
    const len = inches(t.len), q = isBlank(t.count) ? 1 : Math.floor(num(t.count));
    if (len) (groups[t.kind] ||= []).push(...Array(Math.min(q, 500)).fill(len));
  }
  if (!kind.roll && nose.length && nose[0]) (groups['Stair nose'] ||= []).push(...nose);
  const stick = inches(m.stick);
  out.trans = Object.entries(groups).map(([name, lens]) => ({
    name, count: lens.length, lf: lens.reduce((a, b) => a + b, 0) / 12, sticks: sticks(lens, stick),
  }));
  return out;
}

/* ---------- cove base, baseboard, quarter round ---------- */

export const trimRooms = (t, job) => (job.rooms || []).filter((r) => r.kind !== 'stairs' && !(t.skip || []).includes(r.id));
export function trimResult(t, job) {
  const rooms = trimRooms(t, job);
  const measured = rooms.reduce((s, r) => s + roomGeo(r).baseLF, 0);
  const lf = isBlank(t.manual) ? measured : num(t.manual);
  const want = lf * (1 + pct(t.waste));
  const pack = num(t.pack), tube = num(t.tube);
  return { lf, measured, want, packs: pack ? up(want / pack) : 0, tubes: tube ? up(lf / tube) : 0 };
}

/* ---------- totals and concrete moisture tests ---------- */

export function jobTotals(job, areaId) {
  const rooms = (job.rooms || []).filter((r) => areaId === undefined || (r.areaId || '') === areaId);
  const t = { sqft: 0, sqyd: 0, baseLF: 0, rooms: 0, steps: 0 };
  for (const r of rooms) {
    const g = roomGeo(r);
    t.sqft += g.sqft; t.baseLF += g.baseLF;
    if (r.kind === 'stairs') t.steps += g.steps; else t.rooms += g.qty;
  }
  t.sqyd = t.sqft / 9;
  return t;
}

// 3 tests for the first 1,000 sq ft, then 1 for each additional 1,000 sq ft or part of it.
export const testsNeeded = (sqft) => (sqft > EPS ? 3 + up(Math.max(0, sqft - 1000) / 1000) : 0);

export function moistureStatus(entry) {
  if (isBlank(entry.value) || isBlank(entry.limit)) return 'open';
  return num(entry.value) <= num(entry.limit) + EPS ? 'pass' : 'fail';
}

/* ---------- layout helpers that need no job ---------- */

// Square corners: a x a + b x b = d x d. A wall that leans out by x makes the diagonal longer.
export function squareCheck(a, b, measured = 0) {
  if (!a || !b) return null;
  const diagonal = Math.hypot(a, b);
  const out = { diagonal, off: null };
  if (measured > 0) out.off = (measured ** 2 - a ** 2 - b ** 2) / (2 * a); // inches the b wall runs out over its length, along a
  const small = Math.min(a, b) / 12, big = Math.max(a, b) / 12;
  out.triangle = Math.floor(Math.min(small / 3, big / 4) + EPS); // biggest 3-4-5 triangle in whole feet that fits
  return out;
}

// Equal cuts at both walls. Uses as few full rows as it takes to keep each cut no wider than one piece,
// which is also what makes the cuts as wide as they can be.
export function rowLayout(wall, piece, joint = 0, gap = 0) {
  const across = wall - 2 * gap;
  if (!(across > 0) || !(piece > 0)) return null;
  if (across <= piece + EPS) return { rows: 1, full: 0, edge: across, first: gap, last: across, one: true };
  const full = Math.max(0, up((across - 2 * piece - joint) / (piece + joint)));
  const edge = (across - full * piece - (full + 1) * joint) / 2;
  // And what happens when the first row goes down full width instead.
  const n = Math.floor((across + joint) / (piece + joint) + EPS);
  const left = across - n * (piece + joint);
  return { rows: full + 2, full, edge, first: gap + edge + joint, last: left > EPS ? left : piece, one: false };
}

// The bag says how far it goes at one thickness. Volume does the rest.
export function levelerBags(sqft, depth, coverSqft, coverDepth) {
  const cuft = (sqft * depth) / 12, perBag = (coverSqft * coverDepth) / 12;
  return { cuft, perBag, bags: perBag ? up(cuft / perBag) : 0 };
}

/* ---------- adding and taking away on the tape ---------- */

// list holds { op: '+' or '-', d: feet, inches and a fraction }. The first one always counts as plus.
export const tapeSum = (list) => list.reduce((t, x, i) => t + (i && x.op === '-' ? -1 : 1) * inches(x.d), 0);
// Equal spaces along a length, with a mark at the end of each one: 8 ft in 4 spaces is marked at 2, 4 and 6 ft.
export function evenMarks(total, spaces) {
  const n = Math.floor(num(spaces));
  return total > EPS && n > 1 && n < 1000 ? { each: total / n, marks: Array.from({ length: n - 1 }, (_, i) => (total * (i + 1)) / n) } : null;
}

/* ---------- quick answers on site ---------- */

// Even cuts both ways, measured out from the middle of the room. An even number of rows puts an edge on the center line, an odd number puts the middle of a tile on it.
export function roomLayout(long, wide, pieceLong, pieceWide, joint = 0) {
  const way = (total, piece) => { const r = rowLayout(total, piece, joint); return r && { ...r, mid: total / 2, onEdge: !r.one && r.rows % 2 === 0, exact: Math.abs(r.edge - piece) < 1 / 32 }; };
  const a = way(long, pieceLong), b = way(wide, pieceWide);
  return a && b ? { long: a, wide: b, tiles: a.rows * b.rows } : null;
}
export function cartons(sqft, waste, box) {
  const want = sqft * (1 + num(waste) / 100), count = box ? up(want / box) : 0;
  return { want, count, covers: count * box };
}
export const glueFor = (sqft, perGallon, pail) => { const gallons = perGallon ? sqft / perGallon : 0; return { gallons, pails: pail ? up(gallons / pail) : 0 }; };
// Anything with a coverage number on the label.
export const bagsFor = (sqft, covers, coats = 1) => { const want = sqft * Math.max(1, num(coats) || 1); return { want, bags: covers ? up(want / covers) : 0 }; };
// Moving a stack: how many go on the cart at once, and how many trips.
export function cartTrips(count, each, limit) {
  const total = count * each, atOnce = each && limit ? Math.floor(limit / each + EPS) : 0;
  return { total, atOnce: Math.min(atOnce, count), trips: atOnce ? up(count / atOnce) : 0, tooHeavy: each > 0 && limit > 0 && each > limit };
}
// walls and doors are feet. Base is cut from whole pieces, so waste goes on before the count.
export function baseFor(walls, doors, waste, piece, tube) {
  const lf = Math.max(0, walls - doors), want = lf * (1 + num(waste) / 100);
  return { lf, want, pieces: piece ? up(want / piece) : 0, tubes: tube ? up(lf / tube) : 0 };
}
// One strip of nosing for each tread, cut from pieces of one length.
export function stairsFor({ treads, risers, wide, deep, high, stick }) {
  const g = stairGeo({ kind: 'stairs', stairWid: { in: wide }, tread: { in: deep }, riser: { in: high }, treads, risers });
  return { sqft: g.sqft, treads: g.treads, risers: g.risers, noseLF: g.noseLF, sticks: sticks(Array(g.treads).fill(wide), stick) };
}
// Doorways by the kind of strip they get: { kind, lengths, lf, pieces }
export function doorStrips(list, stick) {
  const by = new Map();
  for (const x of list) { const w = inches(x.w); if (w) by.set(x.kind, [...(by.get(x.kind) || []), w]); }
  return [...by].map(([kind, lengths]) => ({ kind, lengths, lf: lengths.reduce((a, b) => a + b, 0) / 12, pieces: sticks(lengths, stick) }));
}
// As few spaces as it takes to keep them all at or under the most allowed.
export const spacesUnder = (total, most) => { const spaces = most ? up(total / most) : 0; return spaces ? { spaces, each: total / spaces } : null; };
// The same gap before, between and after a row of things. starts is where the near edge of each one goes.
export function evenGaps(total, count, wide) {
  const c = Math.min(500, Math.floor(num(count))), gap = (total - c * wide) / (c + 1);
  return total > EPS && c > 0 ? { gap, fits: gap >= 0, starts: Array.from({ length: c }, (_, i) => gap * (i + 1) + wide * i) } : null;
}
// What to set the saw to when two pieces share a corner. A square corner is 90.
export const miter = (corner) => (corner > 0 && corner < 180 ? (180 - corner) / 2 : null);
// A wall that runs out of line: how much shorter one side of a piece gets, and the saw angle.
export const taper = (piece, out, over) => (piece && over ? { cut: (piece * out) / over, angle: (Math.atan2(out, over) * 180) / Math.PI } : null);
export const diagonalTile = (side) => ({ across: side * Math.SQRT2, half: (side * Math.SQRT2) / 2 });

// A reading against the limits on the label. Anything left blank is not judged.
const within = (v, low, high) => (isBlank(v) || (isBlank(low) && isBlank(high)) ? '' : !isBlank(low) && num(v) < num(low) ? 'low' : !isBlank(high) && num(v) > num(high) ? 'high' : 'ok');
export const airCheck = (r, lim = {}) => ({ temp: within(r.temp, lim.tempLow, lim.tempHigh), rh: within(r.rh, lim.rhLow, lim.rhHigh) });
