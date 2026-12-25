// To-scale sketches drawn from the typed numbers: the room, its seams, and the cuts on the roll.

import { cutGroups, ftIn, inches } from './calc.js';
import { swatch } from './scenes.js';
import { h, msg, s } from './ui.js';

const pts = (p) => p.map((q) => q.join(',')).join(' ');

// The room as plain points, so the screen and the printed job sheet draw the same thing.
export function roomShape(r, cuts) {
  const L = inches(r.len), W = inches(r.wid);
  if (!L || !W) return null;
  let nl = r.shape === 'L' ? inches(r.notchLen) : 0, nw = r.shape === 'L' ? inches(r.notchWid) : 0;
  if (!nl || !nw || nl >= L || nw >= W) nl = nw = 0;
  const outline = nl ? [[0, 0], [L - nl, 0], [L - nl, nw], [L, nw], [L, W], [0, W]] : [[0, 0], [L, 0], [L, W], [0, W]];
  const add = [], cut = [];
  let atBottom = L * 0.04, atLeft = W * 0.04, atMid = L * 0.2, atTop = (L - nl) * 0.12, minX = 0, maxY = W;
  for (const p of r.pieces) {
    const a = inches(p.len), b = inches(p.wid);
    if (!a || !b) continue;
    if (p.type !== 'cutout') {
      if (p.wall === 'wid') { add.push([-b, atLeft, b, a]); atLeft += a + W * 0.04; minX = Math.min(minX, -b); } else { add.push([atBottom, W, a, b]); atBottom += a + L * 0.04; maxY = Math.max(maxY, W + b); }
      maxY = Math.max(maxY, atLeft);
    } else if (p.place === 'angle') cut.push([[L, W], [L - a, W], [L, W - b]]);
    else {
      const [x, y] = p.place === 'corner' ? [0, 0] : p.place === 'wall' ? [atTop, 0] : [atMid, nl ? (W + nw) / 2 - b / 2 : W / 2 - b / 2];
      if (p.place === 'middle') atMid += a + L * 0.06;
      if (p.place === 'wall') atTop += a + L * 0.04;
      cut.push([[x, y], [x + a, y], [x + a, y + b], [x, y + b]]);
    }
  }
  const seams = (cuts?.main?.seams || []).map((m) => (cuts.dir === 'len' ? [[0, W - m.at], [m.len, W - m.at]] : [[m.at, W], [m.at, W - m.len]]));
  return { L, W, nl, nw, outline, add, cut, seams, minX, maxX: Math.max(L, atBottom), maxY };
}

export function roomSketch(r, cuts) {
  const g = roomShape(r, cuts);
  if (!g) return null;
  const { L, W, nl, nw, minX, maxX, maxY } = g;
  const size = Math.max(maxX - minX, maxY), f = size / 15, pad = f * 1.7;
  const lines = g.seams.map(([[x1, y1], [x2, y2]]) => s('line', { class: 'seam', x1, y1, x2, y2 }));
  if (cuts?.main) {
    const a = f * 1.6, cx = L * 0.1 + a, cy = W * 0.86; // arrow shows which way the pile runs
    lines.push(s('path', { class: 'arrow', d: cuts.dir === 'len' ? `M${cx - a} ${cy}h${a * 2}m${-f * 0.5} ${-f * 0.5}l${f * 0.5} ${f * 0.5}l${-f * 0.5} ${f * 0.5}` : `M${cx} ${cy}v${-a * 2}m${-f * 0.5} ${f * 0.5}l${f * 0.5} ${-f * 0.5}l${f * 0.5} ${f * 0.5}` }));
  }
  const label = (x, y, t, o = {}) => s('text', { x, y, 'font-size': f, 'text-anchor': 'middle', ...o }, t);
  return s('svg', { class: 'sketch', viewBox: `${minX - f * 0.4} ${-pad} ${maxX - minX + pad + f * 0.4} ${maxY + pad + f * 0.4}`, role: 'img', 'aria-label': `Sketch of ${r.name || 'the room'}, ${ftIn(L)} by ${ftIn(W)}` },
    s('polygon', { class: 'floor', points: pts(g.outline) }),
    g.add.map(([x, y, w, k]) => s('rect', { class: 'add', x, y, width: w, height: k })),
    g.cut.map((p) => s('polygon', { class: 'cut', points: pts(p) })), lines,
    label((L - nl) / 2, -f * 0.5, ftIn(L - nl)),
    label(L + f * 0.55, (W + nw) / 2, ftIn(W - nw), { transform: `rotate(90 ${L + f * 0.55} ${(W + nw) / 2})` }));
}

// A bit of the real floor cut to the shape of the room, small enough for a list.
const BOX = 58;
export function roomThumb(r, kind) {
  const g = r.kind === 'stairs' ? null : roomShape(r);
  if (!g && r.kind !== 'stairs') return s('svg', { class: 'art', viewBox: `0 0 ${BOX} ${BOX}`, 'aria-hidden': 'true' }, s('rect', { x: 7, y: 7, width: 44, height: 44, rx: 6, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-dasharray': '5 4', opacity: 0.45 }));
  let d = 'M5 53V41H17V29H29V17H41V5H53V53z';
  if (g) {
    const w = g.maxX - g.minX, k = (BOX - 4) / Math.max(w, g.maxY), x0 = (BOX - w * k) / 2 - g.minX * k, y0 = (BOX - g.maxY * k) / 2;
    const ring = (p) => `M${p.map(([x, y]) => `${(x0 + x * k).toFixed(1)} ${(y0 + y * k).toFixed(1)}`).join('L')}z`;
    d = [g.outline, ...g.add.map(([x, y, a, b]) => [[x, y], [x + a, y], [x + a, y + b], [x, y + b]]), ...g.cut].map(ring).join('');
  }
  const art = swatch(kind || 'slab');
  art.style.clipPath = `path(evenodd, "${d}")`;
  return h('span', { class: 'art thumb', 'aria-hidden': 'true' }, art);
}

function shelfSketch(shelf, R, longest) {
  let y = 0;
  const k = Math.min(320 / longest, 120 / R); // every cut on the page is drawn to the same scale
  return s('svg', { class: 'shelf', width: shelf.l * k, height: R * k, viewBox: `0 0 ${shelf.l * k} ${R * k}`, 'aria-hidden': 'true' }, shelf.cols.map((c) => {
    let x = 0;
    const top = y * k;
    y += c.w;
    return c.items.map((p) => {
      const w = p.l * k, t = p.w * k;
      const g = [s('rect', { class: 'p', x, y: top, width: w, height: t }), t > 18 && w > 84 && s('text', { x: x + w / 2, y: top + t / 2 + 4.5, 'font-size': 13, 'text-anchor': 'middle', fill: 'currentColor' }, `${ftIn(p.w)} x ${ftIn(p.l)}`)];
      x += w;
      return g;
    });
  }));
}

// What to cut off the roll, in order, each cut drawn.
export function cutList(p) {
  const longest = Math.max(...p.shelves.map((x) => x.l), 1);
  return h('ol', { class: 'cuts' }, cutGroups(p.shelves).map((g) => h('li', {}, h('b', {}, `${g.to > g.from ? `Cuts ${g.from} to ${g.to}, each` : `Cut ${g.from}:`} ${ftIn(p.R)} x ${ftIn(g.shelf.l)}`), shelfSketch(g.shelf, p.R, longest), h('span', { class: 'note' }, g.what))));
}
export const tightNotes = (p) => p.tight.map((t) => msg('warn', t.spare > 0 ? `${t.label}: the roll leaves only ${ftIn(t.spare)} of extra width to trim. Measure that width again before you cut.` : `${t.label}: the roll is exactly as wide as the floor, so there is nothing to trim. Measure that width again before you cut.`));
