// Draws floors. Each material is a list of pieces in floor units, so the same floor can be shown
// straight down (a swatch) or as a room with the pieces going down in the order they are laid.

import { s } from './ui.js';

// The same floor every time: a small repeatable random number maker.
const seeded = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const pick = (r, list) => list[Math.floor(r() * list.length)];

// A piece is { p: corners, f: fill, m: lines drawn on it, c: line color, chips: [corners, fill] }
function tiles(w, h, make) {
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.push(make(x, y));
  return out;
}
function planks(w, h, r, { wide, long, fills, line, grain, step }) {
  const out = [];
  for (let i = 0, y = 0; y < h - 0.01; i++, y += wide) {
    for (let x = -((i * step) % long); x < w; x += long) {
      const a = Math.max(0, x), b = Math.min(w, x + long), t = Math.min(wide, h - y);
      if (b - a < 0.05) continue;
      const m = [];
      for (let g = 0; g < grain; g++) { const at = y + t * (0.18 + 0.64 * r()), from = a + (b - a) * r() * 0.5; m.push([[from, at], [Math.min(b, from + (b - a) * (0.25 + 0.3 * r())), at]]); }
      out.push({ p: rect(a, y, b - a, t), f: pick(r, fills), m, c: line });
    }
  }
  return out;
}
// Roll goods go down one long strip at a time.
function strips(w, h, wide, make) {
  const out = [];
  for (let i = 0, x = 0; x < w; i++, x += wide) for (let y = h - 1; y >= 0; y--) out.push({ ...make(x, y, Math.min(wide, w - x)), o: i * 1000 + (h - y) });
  return out;
}

const YARN = [0.14, 0.32, 0.5, 0.68, 0.86];
const MAKE = {
  carpetTile: (w, h, r) => tiles(w, h, (x, y) => {
    const turn = (x + y) % 2;
    return { p: rect(x, y, 1, 1), f: turn ? '#27509e' : '#1c3b78', m: YARN.map((k) => (turn ? [[x + k, y + 0.06], [x + k, y + 0.94]] : [[x + 0.06, y + k], [x + 0.94, y + k]])), c: r() < 0.18 ? '#ffc21a' : '#6f95dc' };
  }),
  vct: (w, h, r) => tiles(w, h, (x, y) => {
    const f = (x + 2 * y) % 5 === 0 ? '#d5402b' : (x + y) % 2 ? '#2f6db5' : '#f3ecd9', dark = f === '#f3ecd9' ? '#c9bd9c' : '#ffffff55';
    const m = [];
    for (let i = 0; i < 4; i++) { const a = x + 0.12 + r() * 0.7, b = y + 0.12 + r() * 0.76; m.push([[a, b], [a + 0.09 + r() * 0.09, b + (r() - 0.5) * 0.1]]); }
    return { p: rect(x, y, 1, 1), f, m, c: dark };
  }),
  lvt: (w, h, r) => planks(w, h, r, { wide: 1, long: 2, step: 1, grain: 3, fills: ['#8d8577', '#a0978a', '#7b7468', '#b0a798'], line: '#d6cfc1' }),
  lvp: (w, h, r) => planks(w, h, r, { wide: 0.62, long: 3.4, step: 1.27, grain: 3, fills: ['#8a5a36', '#7a4c2b', '#9a6942', '#6c4226'], line: '#4a2b16' }),
  hardwood: (w, h, r) => planks(w, h, r, { wide: 0.4, long: 2.7, step: 1.03, grain: 1, fills: ['#c9812f', '#b86f22', '#d8943f', '#a9621b'], line: '#7d440e' }),
  laminate: (w, h, r) => planks(w, h, r, { wide: 0.7, long: 3.1, step: 1.13, grain: 2, fills: ['#cdb48c', '#bfa379', '#d9c4a0', '#b39568'], line: '#8b6f45' }),
  tile: (w, h, r) => tiles(w, h, (x, y) => ({ p: rect(x + 0.04, y + 0.04, 0.92, 0.92), f: pick(r, ['#3d8f86', '#46a196', '#34807a', '#e7e2d2']), m: [[[x + 0.14, y + 0.16], [x + 0.42, y + 0.16]]], c: '#ffffff66', under: rect(x, y, 1, 1) })),
  sheet: (w, h, r) => strips(w, h, 4, (x, y, t) => {
    const chips = [];
    for (let i = 0; i < 9; i++) { const a = x + r() * (t - 0.4), b = y + r() * 0.75, k = 0.09 + r() * 0.13; chips.push([[[a, b], [a + k, b + k * 0.3], [a + k * 0.7, b + k], [a - k * 0.2, b + k * 0.6]], pick(r, ['#f3ecd9', '#2c5a45', '#e8a33a', '#b9d8bd'])]); }
    return { p: rect(x, y, t, 1), f: '#6fa583', chips, flush: true, edge: [[x, y], [x, y + 1]] };
  }),
  carpet: (w, h) => strips(w, h, 4, (x, y, t) => {
    const m = [];
    for (let a = x + 0.25; a < x + t - 0.1; a += 0.5) for (const b of [0.25, 0.75]) { const k = 0.13, o = b === 0.25 ? 0 : 0.25; if (a + o + k < x + t) m.push([[a + o - k, y + b], [a + o, y + b - k], [a + o + k, y + b], [a + o, y + b + k], [a + o - k, y + b]]); }
    return { p: rect(x, y, t, 1), f: '#8e2437', m, c: '#e07a5f', flush: true, edge: [[x, y], [x, y + 1]] };
  }),
};
export const FLOORS = Object.keys(MAKE);
const SLAB = '#b9bdb9';

const path = (lines, at) => lines.map((l) => `M${l.map((q) => at(q).map((v) => v.toFixed(2)).join(' ')).join('L')}`).join('');
const poly = (p, at, fill, more = {}) => s('polygon', { points: p.map((q) => at(q).map((v) => v.toFixed(2)).join(',')).join(' '), fill, ...more });

function draw(piece, at, line, joint) {
  return s('g', { class: 'pc' },
    piece.under && poly(piece.under, at, '#2b3a3a'),
    poly(piece.p, at, piece.f, piece.flush ? { stroke: piece.f, 'stroke-width': joint } : { stroke: '#10151a', 'stroke-opacity': 0.55, 'stroke-width': joint, 'stroke-linejoin': 'round' }),
    piece.chips?.map(([p, f]) => poly(p, at, f)),
    piece.m?.length > 0 && s('path', { d: path(piece.m, at), fill: 'none', stroke: piece.c, 'stroke-width': line }),
    piece.edge && piece.edge[0][0] > 0 && s('path', { d: path([piece.edge], at), stroke: '#10151a', 'stroke-opacity': 0.6, 'stroke-width': joint * 1.5 }));
}

// Looking straight down at a bit of the floor. It fills whatever box it is put in.
export function swatch(kind, w = 4, h = 2, seed = 7) {
  const make = MAKE[kind];
  if (!make) return s('svg', { class: 'floor-art', viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, slab(w, h, seed));
  return s('svg', { class: 'floor-art', viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' },
    make(w, h, seeded(seed)).map((p) => draw(p, (q) => q, 0.035, 0.03)));
}
// Bare concrete with a crack and a feathered patch.
function slab(w, h, seed) {
  const r = seeded(seed), dots = [];
  for (let i = 0; i < w * h * 9; i++) { const x = r() * w, y = r() * h, k = 0.02 + r() * 0.04; dots.push(s('rect', { x: x.toFixed(2), y: y.toFixed(2), width: k.toFixed(3), height: k.toFixed(3), fill: r() < 0.5 ? '#8f948f' : '#dfe2dd' })); }
  return [s('rect', { width: w, height: h, fill: SLAB }), dots,
    s('path', { d: `M${w * 0.1} 0L${w * 0.2} ${h * 0.3}L${w * 0.16} ${h * 0.55}L${w * 0.3} ${h * 0.8}L${w * 0.27} ${h}`, fill: 'none', stroke: '#6d726e', 'stroke-width': 0.05 }),
    s('path', { d: `M${w * 0.52} ${h * 0.22}L${w * 0.8} ${h * 0.14}L${w * 0.92} ${h * 0.44}L${w * 0.84} ${h * 0.78}L${w * 0.58} ${h * 0.84}L${w * 0.46} ${h * 0.55}z`, fill: '#8a908c' }),
    s('path', { d: `M${w * 0.57} ${h * 0.34}L${w * 0.78} ${h * 0.27}L${w * 0.85} ${h * 0.47}L${w * 0.78} ${h * 0.68}L${w * 0.61} ${h * 0.71}L${w * 0.53} ${h * 0.53}z`, fill: '#747a76' })];
}

/* ---------- a room, seen from the doorway ---------- */

const W = 12, D = 8, NEAR = 4.9, EYE = 5, LENS = 283;

// done runs from 0 to 1. The pieces go down outward from where the two chalk lines cross.
export function roomScene(kind, done = 1, o = {}) {
  const high = o.high || 190, wide = 390, sky = -58;
  const at = ([x, y]) => { const k = LENS / (y + NEAR); return [wide / 2 + (x - W / 2) * k, sky + EYE * k + (high - 230)]; };
  const up = ([x, y], t) => { const [a, b] = at([x, y]), k = LENS / (y + NEAR); return [a, b - t * k]; };
  const quad = (list, fill, more) => s('polygon', { points: list.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' '), fill, ...more });
  const r = seeded(o.seed || 11);
  const pieces = (MAKE[kind] || MAKE.carpetTile)(W, D, r).map((p) => {
    const x = p.p.reduce((a, q) => a + q[0], 0) / p.p.length, y = p.p.reduce((a, q) => a + q[1], 0) / p.p.length;
    return { ...p, at: p.o ?? Math.abs(x - W / 2) + Math.abs(y - D / 2) + (x + y) / 1000, y };
  }).sort((a, b) => a.at - b.at);
  const count = done >= 1 ? pieces.length : done <= 0 ? 0 : Math.max(1, Math.min(pieces.length - 1, Math.round(done * pieces.length)));
  const specks = [];
  if (count < pieces.length) for (let i = 0; i < 60; i++) { const q = [r() * W, r() * D]; specks.push(quad([at(q), at([q[0] + 0.12, q[1]]), at([q[0] + 0.1, q[1] + 0.1])], r() < 0.5 ? '#8f948f' : '#e3e6e1')); }
  const chalk = (a, b) => s('path', { d: path([[a, b]], at), class: 'chalkline' });
  const back = [[0, D], [W, D]].map(at), wallTop = -600; // the wall goes on up behind the words
  return s('svg', { class: 'scene', viewBox: `0 0 ${wide} ${high}`, preserveAspectRatio: 'xMidYMax slice', role: o.label ? 'img' : null, 'aria-label': o.label, 'aria-hidden': o.label ? null : 'true' },
    s('defs', {}, s('linearGradient', { id: 'corner', gradientUnits: 'userSpaceOnUse', x1: 0, y1: -110, x2: 0, y2: 10 }, s('stop', { offset: 0, class: 'dim', 'stop-opacity': 0 }), s('stop', { offset: 1, class: 'dim' }))),
    s('rect', { class: 'wall', width: wide, height: high }),
    quad([[-400, wallTop], [back[0][0], wallTop], back[0], [at([0, 0])[0], at([0, 0])[1]], [-400, high]], 'url(#corner)', { class: 'side' }),
    quad([[wide + 400, wallTop], [back[1][0], wallTop], back[1], [at([W, 0])[0], at([W, 0])[1]], [wide + 400, high]], 'url(#corner)', { class: 'side' }),
    quad([[0, 0], [W, 0], [W, D], [0, D]].map(at), SLAB), specks,
    count < pieces.length && [chalk([W / 2, 0], [W / 2, D]), chalk([0, D / 2], [W, D / 2])],
    pieces.slice(0, count).map((p, i) => { const g = draw(p, at, 0.9, 0.8); g.dataset.i = i; return g; }),
    quad([at([0, D]), at([W, D]), up([W, D], 0.32), up([0, D], 0.32)], '#14181c'), quad([at([0, 0]), at([0, D]), up([0, D], 0.32), up([0, 0], 0.32)], '#14181c'), quad([at([W, 0]), at([W, D]), up([W, D], 0.32), up([W, 0], 0.32)], '#14181c'),
    count < pieces.length && !o.empty && cartons(at, up, quad));
}
// Two stacks of cartons waiting along the wall.
function cartons(at, up, quad) {
  const box = (x, y, w, d, from, tall, face, side, lid) => [
    quad([up([x, y], from), up([x + w, y], from), up([x + w, y], from + tall), up([x, y], from + tall)], face, { stroke: '#10151a', 'stroke-width': 0.8 }),
    quad([up([x + w, y], from), up([x + w, y + d], from), up([x + w, y + d], from + tall), up([x + w, y], from + tall)], side, { stroke: '#10151a', 'stroke-width': 0.8 }),
    quad([up([x, y], from + tall), up([x + w, y], from + tall), up([x + w, y + d], from + tall), up([x, y + d], from + tall)], lid, { stroke: '#10151a', 'stroke-width': 0.8 })];
  return s('g', { class: 'cartons' }, [[0.35, 6.2, 3], [1.9, 6.6, 2]].map(([x, y, n]) => Array.from({ length: n }, (_, i) => box(x, y, 1.35, 1, i * 0.42, 0.42, '#c99a5b', '#a3773f', '#dcb277'))));
}

// Lets the pieces drop in one after another. Only used when a screen first opens.
export function layDown(root) {
  root.querySelectorAll('.scene .pc').forEach((g) => { g.style.animationDelay = `${Math.min(900, Number(g.dataset.i) * 9)}ms`; });
}

/* ---------- which way the tiles go ---------- */

// Arrows: 0 up, 1 right, 2 down, 3 left. Names and rules from Interface's installation instructions.
export const PATTERNS = [
  { id: 'mono', name: 'Monolithic', rule: 'Every arrow points the same way.', say: 'All one way' },
  { id: 'quarter', name: 'Quarter turn', rule: 'Turn every other tile 90 degrees, so its arrow points sideways.', say: 'Turn every other one' },
  { id: 'ashlar', name: 'Ashlar', rule: 'All arrows one way. The front and back joints are staggered from one column to the next.', say: 'Columns stagger' },
  { id: 'brick', name: 'Brick', rule: 'All arrows one way. The side joints are staggered from one row to the next, like bricks in a wall.', say: 'Rows stagger' },
  { id: 'any', name: 'Non-directional', rule: 'Any way you like. The arrows do not matter.', say: 'Arrows do not matter' },
  { id: 'herring', name: 'Herringbone', rule: 'Planks only. Lay them in an L, over and over.', say: 'Planks in an L' },
];
export function patternTiles(id, w = 6, h = 5) {
  const r = seeded(5), out = [];
  if (id === 'herring') {
    for (let y = -4; y < h + 4; y++) for (let k = -3; k < w + 3; k++) { const x = k * 4 + y; out.push({ x, y, w: 2, h: 1, a: 1 }, { x: x + 2, y: y - 1, w: 1, h: 2, a: 0 }); }
    return out.filter((t) => t.x < w && t.y < h && t.x + t.w > 0 && t.y + t.h > 0);
  }
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    out.push({ x: x + (id === 'brick' && y % 2 ? 0.5 : 0), y: y + (id === 'ashlar' && x % 2 ? 0.5 : 0), w: 1, h: 1, a: id === 'quarter' ? Math.abs(x + y) % 2 : id === 'any' ? Math.floor(r() * 4) : 0 });
  }
  return out;
}
const HEAD = { 0: [0, -1], 1: [1, 0], 2: [0, 1], 3: [-1, 0] };
export function arrow(cx, cy, a, k = 0.3) {
  const [dx, dy] = HEAD[a], tip = [cx + dx * k, cy + dy * k], b = k * 0.62;
  return `M${cx - dx * k} ${cy - dy * k}L${tip[0]} ${tip[1]}M${tip[0] - dx * b - dy * b} ${tip[1] - dy * b - dx * b}L${tip[0]} ${tip[1]}L${tip[0] - dx * b + dy * b} ${tip[1] - dy * b + dx * b}`;
}
export function patternPicture(id, w = 6, h = 5) {
  const name = PATTERNS.find((p) => p.id === id);
  return s('svg', { class: 'pattern', viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': `${name.name}. ${name.rule}` },
    patternTiles(id, w, h).map((t) => {
      const cross = t.a % 2 === 1, m = YARN.map((k) => (cross ? [[t.x + 0.08, t.y + k * t.h], [t.x + t.w - 0.08, t.y + k * t.h]] : [[t.x + k * t.w, t.y + 0.08], [t.x + k * t.w, t.y + t.h - 0.08]]));
      return s('g', {}, s('rect', { x: t.x, y: t.y, width: t.w, height: t.h, fill: cross ? '#27509e' : '#1c3b78', stroke: '#0b1220', 'stroke-width': 0.04 }), s('path', { d: path(m, (q) => q), stroke: '#6f95dc', 'stroke-opacity': 0.6, 'stroke-width': 0.03, fill: 'none' }),
        s('path', { d: arrow(t.x + t.w / 2, t.y + t.h / 2, t.a), stroke: '#ffc21a', 'stroke-width': 0.1, fill: 'none', 'stroke-linejoin': 'miter' }));
    }));
}

// A court seen from behind the baseline, drawn to scale: 20 by 44 feet with a 7 foot kitchen.
export function courtScene() {
  const wide = 390, high = 190, k = 0.42, at = ([x, y]) => { const z = 300 / (y * k + 5.6); return [wide / 2 + (x - 10) * k * z, 4 + 3.5 * z]; };
  const area = (x0, y0, x1, y1, fill) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], at, fill, { stroke: '#ffffff', 'stroke-width': 2.2, 'stroke-linejoin': 'miter' });
  const net = (x, up) => { const [a, b] = at([x, 22]); return [a, b - up * (300 / (22 * k + 5.6)) * k]; }, [l, r, lt, rt] = [net(-1, 0), net(21, 0), net(-1, 3), net(21, 3)];
  const mesh = []; for (let i = 1; i < 22; i++) { const x = l[0] + ((r[0] - l[0]) * i) / 22; mesh.push(`M${x.toFixed(1)} ${lt[1].toFixed(1)}V${l[1].toFixed(1)}`); }
  return s('svg', { class: 'scene', viewBox: `0 0 ${wide} ${high}`, preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true' },
    poly([[-60, -8], [80, -8], [80, 80], [-60, 80]], at, '#2f7d5b'),
    area(0, 29, 10, 44, '#5b3bc9'), area(10, 29, 20, 44, '#5b3bc9'), area(0, 22, 20, 29, '#3d8fd6'), area(0, 15, 20, 22, '#3d8fd6'), area(0, 0, 10, 15, '#5b3bc9'), area(10, 0, 20, 15, '#5b3bc9'),
    s('path', { d: mesh.join(''), stroke: '#14181c', 'stroke-opacity': 0.55, 'stroke-width': 1 }), s('path', { d: `M${lt}L${rt}`, stroke: '#ffffff', 'stroke-width': 4 }), s('path', { d: `M${lt}V${l[1]}M${rt}V${r[1]}`, stroke: '#14181c', 'stroke-width': 4 }),
    s('circle', { cx: 292, cy: 40, r: 19, fill: '#d8f03c' }), [[284, 34], [297, 30], [303, 42], [291, 44], [282, 47], [297, 53]].map(([cx, cy]) => s('circle', { cx, cy, r: 2.6, fill: '#8fa312' })));
}
