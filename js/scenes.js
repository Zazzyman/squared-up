// The pictures in the app: floors, swatches, the Learn floor, the court and the tape, drawn by gl.js.
// Where 3D is not available each one falls back to the flat drawing with the same job.

import * as flat from './floors.js';
import { isReady, paint, pieces, supported, whenReady } from './gl.js';
import { h, nav, s as svg } from './ui.js';

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x) => Math.min(1, Math.max(0, x)), soft = (x) => 1 - (1 - clamp(x)) ** 3, ease = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/* ---------- putting a picture on the page ---------- */

const shots = new WeakMap(), moving = new Set();
const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((list) => list.forEach(({ target: c }) => {
  if (!c.isConnected || !c.clientWidth) { watch.unobserve(c); moving.delete(c); return; }
  fit(c);
}));
// Fewer dots while it moves, then full sharpness once it is still.
function size(c) {
  const d = moving.has(c) ? Math.min(1.6, devicePixelRatio || 1) : Math.min(3, Math.max(2, devicePixelRatio || 1)), w = Math.round(c.clientWidth * d), t = Math.round(c.clientHeight * d);
  if (!w || !t) return false;
  if (c.width !== w || c.height !== t) { c.width = w; c.height = t; }
  return true;
}
function fit(c) {
  const o = shots.get(c);
  if (!o || !isReady()) return;
  c.classList.remove('late');
  if (o.move && !o.start && !still() && (o.now || document.body.classList.contains('fresh'))) { o.start = performance.now(); moving.add(c); tick(); }
  if (size(c)) o.draw(c, moving.has(c) ? clamp((performance.now() - o.start) / o.move) : 1);
}
let going = false;
function tick() {
  if (going) return;
  going = true;
  const step = (now) => {
    for (const c of moving) {
      const o = shots.get(c), t = clamp((now - o.start) / o.move);
      if (!c.isConnected) { moving.delete(c); continue; }
      if (t >= 1) { moving.delete(c); size(c); }
      o.draw(c, t);
    }
    going = moving.size > 0;
    if (going) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// draw(canvas, t): t runs 0 to 1 while the picture settles, and stays at 1 after.
function shot(cls, draw, move = 0, label, now) {
  const c = h('canvas', { class: cls, ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }) });
  shots.set(c, { draw, move, now });
  if (!isReady()) { c.classList.add('late'); whenReady((ok) => { if (ok) { if (c.isConnected) fit(c); } else again(); }); }
  watch.observe(c);
  return c;
}
const can = () => !!watch && supported();
let told = false;
const again = () => { if (!told) { told = true; nav.render(); } }; // no 3D after all, so draw the screen once more with the flat pictures
// True once pictures can be drawn. Gives up waiting after a while.
export const picturesReady = (ms) => new Promise((ok) => { if (!can()) { ok(false); return; } whenReady(ok); setTimeout(() => ok(isReady()), ms); });

/* ---------- a floor in the sun ---------- */

const EYE = [0, -3.6, 2.7], TO = [0, 3.4, 0], CROSS = [0, 3];
const counts = new Map(), total = (kind) => { if (!counts.has(kind)) counts.set(kind, pieces(kind).length); return counts.get(kind); };
const isFloor = (kind) => flat.FLOORS.includes(kind);
// How many pieces make the floor you can see look this far along. Pieces off to the side go down on the way but do not count.
const marks = new Map();
function upTo(kind, share) {
  if (!marks.has(kind)) { let sum = 0; marks.set(kind, pieces(kind).map((p) => { const x = Math.abs(p.x + p.w / 2), y = p.y + p.h / 2, far = y + 3.6; return (sum += y > -1.6 && x < far * 0.46 ? (p.w * p.h) / (far * far) : 0); })); }
  const list = marks.get(kind), want = share * list.at(-1);
  return Math.max(1, Math.min(list.length - 1, list.findIndex((v) => v >= want) + 1));
}
// The floor of the day, for the opening and for days with no job.
export const dayFloor = (iso) => ['hardwood', 'tile', 'lvp', 'carpetTile', 'lvt', 'laminate', 'vct'][Math.floor(Date.parse(`${iso}T12:00:00Z`) / 864e5) % 7];

export function roomScene(kind, done = 1, o = {}) {
  if (!can()) return flat.roomScene(kind, done, o);
  const real = isFloor(kind), k = real ? kind : 'tile', all = total(k), n = !real || done <= 0 ? 0 : done >= 1 ? all : upTo(k, done);
  return shot('scene', (c, t) => {
    const e = soft(t), from = Math.max(0, n - 46);
    paint(c, { key: k, list: () => pieces(k), ground: kind === 'prep' ? 'prep' : 'slab', eye: mix([0.5, -4.3, 3.3], EYE, e), to: TO, fov: 0.86, shift: o.shift ?? -0.42, max: n, ...(t < 1 ? { down: from + (n - from + 9) * ease(t * 1.15), flight: 9 } : {}),
      sun: 0.25 + 0.75 * e, amb: 0.55 + 0.45 * e, chalk: n < all && kind !== 'prep' ? [...CROSS, ease(t * 2.4), ease(t * 2.4 - 0.7)] : undefined });
  }, 1500, o.label);
}

/* ---------- swatches ---------- */

const kept = new Map(); // small pictures are drawn once and reused
export function swatch(kind, w = 2, high = 2, seed = 7) {
  if (!can()) return flat.swatch(kind, w, high, seed);
  return shot('floor-art', (c) => {
    const key = `${kind}|${c.width}x${c.height}`;
    if (!kept.has(key)) {
      if (kept.size > 60) kept.clear();
      const one = document.createElement('canvas'), wide = c.width / c.height, real = isFloor(kind);
      one.width = c.width; one.height = c.height;
      const ok = paint(one, { key: `sw-${real ? kind : 'none'}-${kind === 'prep' ? 1 : 0}`, list: () => (real ? pieces(kind, -4, -3, 4, 6) : []), ground: kind === 'prep' ? 'prep' : 'slab', eye: [0.5, 0.62, wide > 1.6 ? 3.6 : 4.6], to: [0.5, 1.5, 0], fov: 0.5, flat: true, sun: 0.82, fade: 0.03, focus: [0.3, 1.9] });
      if (!ok) return;
      kept.set(key, one);
    }
    const x = c.getContext('2d');
    x.globalCompositeOperation = 'copy'; x.drawImage(kept.get(key), 0, 0);
  });
}

/* ---------- the Learn floor ---------- */

const COLS = 4, SIZE = 1.7, STEP = 1.84;
const cell = (i) => { const col = i % COLS, row = Math.floor(i / COLS); return [(col - COLS / 2) * STEP + (STEP - SIZE) / 2, (row - 0.2) * STEP - 0.4]; }; // the first lessons are nearest
function lessonPieces(kinds, isNew) {
  const out = [];
  let falling = 0;
  kinds.forEach(([kind, on], i) => {
    const [x, y] = cell(i);
    out.push({ x, y, w: SIZE, h: SIZE, z: 0.012, kind: 'base', seed: 0, o: -1e5 });
    if (on || i === isNew) pieces(kind === 'prep' ? 'lvt' : kind, x, y, x + SIZE, y + SIZE).forEach((p) => out.push({ ...p, z0: 0.012, z: 0.085, o: i === isNew ? falling++ : -1e4 }));
  });
  return { out, falling };
}
const learnSpec = (kinds, isNew = -1) => { const key = `learn-${kinds.map(([k, on]) => k + (on ? 1 : 0)).join()}-${isNew}`, { falling } = lessonPieces(kinds, isNew); return { key, list: () => lessonPieces(kinds, isNew).out, ground: 'slab', falling }; };
// Where to stand so all four columns fit, whatever the shape of the picture.
const stepBack = (c, fov, rise) => { const d = 1.7 + 4.1 / (Math.tan(fov / 2) * (c.width / c.height)); return [0, 1.5 - d * Math.cos(rise), d * Math.sin(rise)]; };
export function learnFloor(kinds, label) {
  if (!can()) return h('div', { class: 'board', role: 'img', 'aria-label': label }, kinds.map(([k, on]) => h('span', {}, on && flat.swatch(k, 2, 2))));
  const spec = learnSpec(kinds);
  return shot('scene', (c, t) => { const e = soft(t), stand = stepBack(c, 0.86, 0.62); paint(c, { ...spec, eye: mix([0.9, stand[1] - 1, stand[2] + 1], stand, e), to: [0, 1.5, 0], fov: 0.86, shift: -0.42, sun: 0.3 + 0.7 * e, amb: 0.6 + 0.5 * e, focus: [0, 1.6], fade: 0.012, win: 1.4 }); }, 1300, label);
}

/* ---------- cove base going up ---------- */

function covePieces() {
  const out = pieces('lvt', -6, -4, 2, 12).map((p) => ({ ...p, o: -1e5 }));
  out.push({ x: 2, y: -6, w: 0.5, h: 24, z: 5, kind: 'wall', seed: 0.2, o: -1e5 });
  for (let i = 0; i < 9; i++) out.push({ x: 1.93, y: -5 + i * 2, w: 0.07, h: 1.99, z0: 0, z: 0.42, kind: 'base', seed: i / 9, o: i }, { x: 1.86, y: -5 + i * 2, w: 0.08, h: 1.99, z0: 0, z: 0.05, kind: 'base', seed: i / 9, o: i });
  return out;
}
export function coveScene(cls = 'scene') {
  if (!can()) return null;
  return shot(cls, (c, t) => { const e = soft(t); paint(c, { key: 'cove', list: covePieces, ground: 'slab', eye: mix([-1.5, -4.2, 1.9], [-1.1, -3.6, 1.6], e), to: [1.5, 2.6, 0.45], fov: 0.86, shift: cls === 'scene' ? -0.3 : 0, max: 5, ...(t < 1 ? { down: 1 + 5 * ease(t), flight: 1, high: 1 } : {}), sun: 0.4 + 0.6 * e, focus: [1, 2], fade: 0.02, win: 2.2 }); }, cls === 'scene' ? 1300 : 0);
}

/* ---------- the court ---------- */

const FT = 0.25;
function netPieces() {
  const out = [], y = -0.006, wide = 11 * FT, tall = 3 * FT, add = (x, w, z0, z, kind = 'base', deep = 0.012) => out.push({ x, y, w, h: deep, z0, z, kind, seed: 0.5, o: -1e5 });
  for (let i = 0; i <= 64; i++) add(-wide + (i * 2 * wide) / 64 - 0.004, 0.008, 0.02, tall - 0.03);
  for (let i = 0; i < 9; i++) add(-wide, 2 * wide, 0.03 + i * 0.075, 0.037 + i * 0.075, 'base', 0.008);
  add(-wide, 2 * wide, tall - 0.05, tall, 'white', 0.02);
  add(-wide - 0.05, 0.05, 0, tall + 0.02, 'base', 0.05); add(wide, 0.05, 0, tall + 0.02, 'base', 0.05);
  return out;
}
const courtSpec = { key: 'court', list: netPieces, ground: 'court', to: [0, -0.4, 0], fov: 0.8, focus: [0, -1], fade: 0.008, win: 1.1 };
// A ball in play: across the net and back, bouncing on the way.
function ballAt(s) {
  const p = ((s % 2.4) + 2.4) % 2.4 / 2.4, side = p < 0.5 ? p * 2 : 2 - p * 2, x = -1.2 + 2.2 * side, y = 3.4 - 7.2 * side, hop = Math.abs(Math.sin(side * Math.PI * 1.5));
  return { at: [x, y, 0.16 + 1.5 * hop * (0.55 + 0.45 * Math.sin(side * Math.PI))], r: 0.16, spin: s * 7 };
}
export function courtScene() {
  if (!can()) return flat.courtScene();
  return shot('scene', (c, t) => { const e = soft(t); paint(c, { ...courtSpec, eye: mix([3.4, -9.6, 3.9], [2.2, -8.6, 3], e), shift: -0.46, sun: 0.35 + 0.65 * e, ball: { at: [1.15, -2.7, 0.17 + 2.2 * Math.abs(Math.cos(e * Math.PI * 2.5)) * (1 - e)], r: 0.17, spin: 6 * (1 - e) + 0.6 } }); }, 1700);
}

/* ---------- a tape on the floor ---------- */

const tapePieces = () => [...pieces('lvp', -7, -4, 7, 12).map((p) => ({ ...p, o: -1e5 })), { x: -7, y: 0.4, w: 14, h: 1.3125, z0: 0.036, z: 0.075, kind: 'tape', seed: 0.4, o: -1e5 }];
export function tapeScene(from = 3, cls = 'scene') {
  if (!can()) return null;
  return shot(cls, (c, t) => { const e = soft(t); paint(c, { key: 'tape', list: tapePieces, ground: 'slab', tape: from, eye: mix([-2.6, -3.4, 2.8], [-1.5, -3, 2.5], e), to: [0.1, 1.5, 0], fov: 0.8, shift: cls === 'scene' ? -0.52 : 0, sun: 0.4 + 0.6 * e, focus: [0.4, 0.8], fade: cls === 'scene' ? 0.055 : 0.02, win: 0.1 }); }, cls === 'scene' ? 1300 : 0);
}

/* ---------- tiles from straight above, to sit under drawn arrows ---------- */

// list holds { x, y, w, h, a } with y going down, the way drawings count it. pad is the bare edge around it.
export function tilesFromAbove(list, w, high, { pad = 0, falling = -1 } = {}) {
  if (!can()) return null;
  const key = `up-${high}-${falling}-${list.map((t) => `${t.x},${t.y},${t.a}`).join(';')}`, z = 60;
  return shot('under', (c, t) => {
    const tall = Math.max(high / 2 + pad, ((w / 2 + pad) * c.height) / c.width);
    paint(c, { key, list: () => list.map((p, i) => ({ x: p.x, y: high - p.y - p.h, w: p.w, h: p.h, z: 0.05, kind: 'carpetTile', turn: p.a % 2, seed: ((Math.abs(p.x) * 7 + Math.abs(p.y) * 13) % 11) / 11 + 0.03, o: i === falling ? 1 : 0 })), ground: 'slab', eye: [w / 2, high / 2, z], to: [w / 2, high / 2, 0], up: [0, 1, 0], fov: 2 * Math.atan(tall / z), flat: true, sun: 1, amb: 1.2, fade: 0, chalk: [0, 0, 1, 1],
      ...(falling >= 0 && t < 1 ? { down: 1 + ease(t), flight: 1, high: 3 } : { down: undefined }) });
  }, falling >= 0 ? 280 : 0, null, falling >= 0);
}
// Tile seen from above with the arrows drawn on top. more is anything else that belongs in the drawing.
export function litTiles(list, w, high, o = {}, attrs = {}, more = []) {
  const under = tilesFromAbove(list, w, high, o), k = o.pad || 0;
  return h('div', { class: `lit ${under ? 'on3d' : ''}` }, under, svg('svg', { viewBox: `${-k} ${-k} ${w + 2 * k} ${high + 2 * k}`, ...attrs },
    list.map((t, i) => svg('g', { class: i === o.falling ? 'pc new' : 'pc' }, svg('rect', { class: 'flat', x: t.x, y: t.y, width: t.w, height: t.h, fill: t.a % 2 ? '#27509e' : '#1c3b78', stroke: '#0b1220', 'stroke-width': 0.03 }),
      svg('path', { class: 'arrows', d: flat.arrow(t.x + t.w / 2, t.y + t.h / 2, t.a, 0.24), stroke: '#ffc21a', 'stroke-width': 0.075, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }))), more));
}
export function patternPicture(id) {
  const p = flat.PATTERNS.find((x) => x.id === id);
  return litTiles(flat.patternTiles(id, 6, 5), 6, 5, {}, { role: 'img', 'aria-label': `${p.name}. ${p.rule}` });
}

/* ---------- cutscenes ---------- */

// A full-screen moment. draw(canvas, seconds) paints each frame, lines come and go on their times, and a tap ends it.
// With Reduce Motion on it opens on the last frame, or with steps it shows each part as a still picture.
export function cutscene({ draw, dur, lines = [], end, label, tapEnds = true, endless, steps, skip = 'Skip' }) {
  return new Promise((resolve) => {
    const c = h('canvas', { 'aria-hidden': 'true' }), words = lines.map(({ at, until, node }) => ({ at, until: until ?? 1e9, el: h('div', { class: 'line' }, node) }));
    const quit = h('button', { type: 'button', class: 'skip', onclick: (e) => { e.stopPropagation(); close(); } }, skip);
    const calm = still() && !steps;
    const box = h('dialog', { class: 'cut', tabindex: '-1', 'aria-label': label, oncancel: (e) => { e.preventDefault(); close(); }, onclick: () => { if (tapEnds) close(); else if (at() < dur) jump(); } }, c, h('div', { class: 'lines' }, words.map((x) => x.el), end), quit);
    let t0 = performance.now(), shut = false, scale = Math.min(2, devicePixelRatio || 1), slow = 0, last = 0;
    const at = () => (performance.now() - t0) / 1000;
    const jump = () => { // go to the next line instead of waiting for it
      const s = at(), next = words.map((x) => x.at).filter((v) => v > s + 0.2)[0] ?? dur;
      t0 -= (next - s) * 1000;
    };
    function close() {
      if (shut) return;
      shut = true;
      box.classList.add('out');
      setTimeout(() => box.close(), still() ? 0 : 420);
    }
    const frame = (now) => {
      if (!box.isConnected) return;
      const s = Math.max(0, (now - t0) / 1000);
      if (last && now - last > 42 && scale > 0.8) { if (++slow > 5) { scale *= 0.75; slow = 0; size(); } } else slow = Math.max(0, slow - 0.5); // an older phone gets fewer dots, not a jerky picture
      last = now;
      draw(c, calm ? dur : s);
      words.forEach((x) => x.el.classList.toggle('on', s >= x.at && s < x.until));
      if (s >= dur) { if (end) box.classList.add('ended'); else { close(); } }
      if (s < dur + 0.5 || (endless && !still())) requestAnimationFrame(frame);
    };
    const size = () => { c.width = Math.round(innerWidth * scale); c.height = Math.round(innerHeight * scale); };
    if (calm) t0 -= dur * 1000;
    document.body.append(box);
    box.showModal();
    box.focus();
    size();
    addEventListener('resize', size);
    box.addEventListener('close', () => { shut = true; removeEventListener('resize', size); box.remove(); resolve(); }, { once: true }); // also when something else closes it
    draw(c, calm ? dur : 0);
    requestAnimationFrame(frame);
    if (end) quit.hidden = lines.length < 3;
  });
}

const MARK = () => h('span', { class: 'logo' }, 'Squared Up');
const radial = (kind) => pieces(kind).map((p) => ({ ...p, d: Math.hypot(p.x + p.w / 2, p.y + p.h / 2 - 3) + 0.25 * p.seed })).sort((a, b) => a.d - b.d).map((p, i) => ({ ...p, o: i }));

// One floor going down out from the crossed lines, with the camera pulling back. s is seconds since it began.
function laying(c, kind, s, o = {}) {
  const k = isFloor(kind) ? kind : 'hardwood', all = total(k), e = ease(s / (o.pull || 3)), snap = (x) => (x > 0 ? clamp(x / 0.09) : 0), jolt = [0.35, 0.75].reduce((t, a) => t + (s > a ? Math.exp(-(s - a) * 14) * Math.sin((s - a) * 90) : 0), 0) * 0.012;
  paint(c, { key: `radial-${k}`, list: () => radial(k), ground: 'slab', eye: mix([-0.55, -0.6, 0.62 + jolt], [0, -4.4, 3.3], e), to: mix([0.1, 3, 0], [0, 3.6, 0], e), fov: 0.95, shift: -0.1 - 0.26 * e,
    down: (all + 40) * clamp((s - 0.95) / 1.7) ** 1.7, flight: 26, high: 1.7, sun: 0.12 + 0.95 * ease((s - 0.7) / 1.9), amb: 0.25 + 0.75 * ease(s / 1.2), chalk: [...CROSS, snap(s - 0.35), snap(s - 0.75)], win: 0.6 + s * 0.05 });
}

export const opening = (kind) => cutscene({ label: 'Squared Up', dur: 3.3, draw: (c, s) => laying(c, kind, s), lines: [{ at: 1.55, node: MARK() }] });

// The first time the new app opens: what it does, one floor at a time.
export function tour(close = 'Let\'s go') {
  const acts = [['hardwood', null], ['carpetTile', ['Your day, laid out', 'Where to be, when to be there, and a clock for your hours.']], ['tile', ['The right number, every time', 'Measure a room and it works out the rest.']], ['lvp', ['Learn the trade, a tile at a time', 'Short lessons, quizzes and a floor that fills in as you go.']]];
  const each = 4.2, first = 3.6, court = first + each * 3, dur = court + 4.4;
  const text = ([a, b]) => [h('b', {}, a), h('span', {}, b)];
  let shut;
  const end = h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn main', onclick: (e) => { e.stopPropagation(); shut(e); } }, close));
  const run = cutscene({
    label: 'What Squared Up does', dur, end, tapEnds: false, endless: true, steps: true,
    draw: (c, s) => {
      if (s >= court) { const t = still() ? 5 : s - court, e = ease(t / 5); paint(c, { ...courtSpec, eye: mix([5.4, -6.4, 1.7], [2.2, -9.4, 3.6], e), shift: -0.16, sun: ease(t / 0.8), amb: ease(t / 0.6), ball: ballAt(t) }); return; }
      const i = s < first ? 0 : 1 + Math.min(2, Math.floor((s - first) / each));
      laying(c, acts[i][0], still() ? 4.4 : i ? s - first - (i - 1) * each + 0.55 : s, { pull: 4.4 });
    },
    lines: [{ at: 1.55, until: first - 0.1, node: MARK() }, ...acts.slice(1).map((a, i) => ({ at: first + i * each + 0.5, until: first + (i + 1) * each - 0.12, node: text(a[1]) })), { at: court + 0.5, node: text(['Then go play', 'It keeps the pickleball score too.']) }],
  });
  shut = (e) => e.target.closest('dialog').querySelector('.skip').click();
  return run;
}

const button = (label) => h('div', { class: 'end' }, h('button', { type: 'button', class: 'btn main' }, label));
// Counts a number up while the scene plays.
function counter(to, from, over, fmt) {
  const el = h('b', { class: 'count' }, fmt(still() ? to : 0));
  return { el, at: (s) => { const v = fmt(Math.round(to * soft((s - from) / over))); if (el.textContent !== v) el.textContent = v; } };
}

export function floorDown(kind, sqft, name) {
  const num = counter(sqft, 1.1, 1.6, (v) => v.toLocaleString('en-US'));
  return cutscene({ label: `Floor down at ${name}`, dur: 3.4, end: button('Nice'), draw: (c, s) => { laying(c, kind, s + 0.55, { pull: 3.8 }); num.at(s); }, lines: [{ at: 0.9, node: [num.el, h('span', {}, 'square feet down'), h('em', {}, name)] }] });
}

export function lessonDown(kinds, i, name, count) {
  const spec = learnSpec(kinds.map(([k, on], x) => [k, on && x !== i]), i), [x, y] = cell(i), mid = [x + SIZE / 2, y + SIZE / 2, 0];
  return cutscene({ label: `${name} passed`, dur: 2.8, end: button('Keep going'),
    draw: (c, s) => { const e = ease((s - 0.9) / 1.9); paint(c, { ...spec, eye: mix([mid[0] - 0.7, mid[1] - 4.1, 2.9], stepBack(c, 1, 0.8), e), to: mix(mid, [0, 1.5, 0], e), fov: 1, shift: -0.12, down: s < 1.6 ? (spec.falling + 4) * clamp((s - 0.35) / 0.8) : undefined, flight: 4, high: 2.2, sun: 0.35 + 0.75 * ease(s / 1.4), focus: [mid[0] * (1 - e), 1.6], fade: 0.01, win: 1.4 }); },
    lines: [{ at: 1, node: [h('b', {}, name), h('span', {}, `is down. ${count} of ${kinds.length}.`)] }] });
}

export function matchWon(who, score) {
  return cutscene({ label: `${who} won`, dur: 3, end: button('Good game'),
    draw: (c, s) => { const e = ease(s / 3), hop = Math.max(0, 1 - s / 2.6), at = [0.75, 2.6 - 5.9 * soft(s / 2.6), 0.18 + 1.9 * hop * Math.abs(Math.cos(s * 3.6))]; paint(c, { ...courtSpec, eye: mix([3.6, -6.2, 1.2], [1.4, -8.4, 2.5], e), shift: -0.2, sun: 0.2 + 0.9 * ease(s / 1.2), amb: ease(s / 0.7), ball: { at, r: 0.18, spin: 9 * (1 - hop) } }); },
    lines: [{ at: 0.7, node: [h('b', {}, who), h('span', {}, score)] }] });
}
