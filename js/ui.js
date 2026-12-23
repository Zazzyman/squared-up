// Shared screen pieces. All text goes in as text, never as HTML.

import { addPhotos, photoFile, photoUrl, removePhoto } from './state.js';

export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'selected') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false && x !== ''));
  return e;
}
export function s(tag, attrs = {}, ...kids) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
  e.append(...kids.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}

const ICONS = {
  jobs: 'M9 4h6v3H9zM9 5H6v15h12V5h-3M9 12h6M9 16h4', ruler: 'M3 16 16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2',
  layers: 'M12 3 3 8l9 5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5', tools: 'M14 6a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 2-2-2z',
  dollar: 'M12 3v18M16.5 7.5C15.5 6 14 5.5 12 5.5c-2.500 0-4.500 1.200-4.500 3.200C7.500 13 16.500 11 16.500 15.300c0 2-2 3.200-4.500 3.200-2.200 0-3.800-.7-4.800-2.300',
  ball: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9 8h.01M15 8h.01M12 12h.01M8 14h.01M16 14h.01M12 17h.01', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14', camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', share: 'M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1', undo: 'M4 9h10a6 6 0 0 1 0 12h-3M8 5 4 9l4 4',
  pin: 'M12 21c5-6 7-9 7-12a7 7 0 0 0-14 0c0 3 2 6 7 12M12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4', phone: 'M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2',
  check: 'M5 13l4 4L19 7', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', chat: 'M4 5h16v11H10l-5 4v-4H4z', pen: 'M4 20l1-4L16 5l3 3L8 19zM13 8l3 3', cal: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4', swap: 'M7 4v13M3 13l4 4 4-4M17 20V7M13 11l4-4 4 4',
};
export const icon = (n) => s('svg', { class: 'i', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: ICONS[n] }));

/* ---------- keeping the screen in step with the numbers ---------- */

let lives = [], onChange = () => {};
export const resetLive = (fn) => { lives = []; onChange = fn || (() => {}); };
export function live(make, tag = 'div', cls = '') {
  const box = h(tag, { class: cls });
  const draw = () => box.replaceChildren(...[make()].flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false && x !== ''));
  draw();
  lives.push(draw);
  return box;
}
export const refresh = () => lives.forEach((d) => d());
export const changed = () => { onChange(); refresh(); };
export const nav = { go() {}, render() {} };
export const redraw = () => { onChange(); nav.render(); };

/* ---------- fields ---------- */

export const field = (label, control, hint) => h('label', { class: 'f' }, h('span', { class: 'l' }, label), control, hint && h('span', { class: 'note' }, hint));

export function text(o, k, label, x = {}) {
  const control = h(x.area ? 'textarea' : 'input', {
    type: x.area ? null : x.type || 'text', placeholder: x.ph, autocomplete: 'off', autocapitalize: x.caps || (x.type ? 'none' : 'sentences'), enterkeyhint: x.area ? null : 'done', rows: x.area ? 3 : null, maxlength: x.max || 4000,
    value: o[k] ?? '', oninput: (e) => { o[k] = e.target.value; changed(); }, onchange: x.after,
    onkeydown: x.area ? null : (e) => { if (e.key === 'Enter') e.target.blur(); },
  });
  return field(label, control, x.hint);
}
export function numInput(o, k, x = {}) {
  const input = h('input', {
    inputmode: x.whole ? 'numeric' : 'decimal', autocomplete: 'off', enterkeyhint: 'done', placeholder: x.ph, maxlength: 12, 'aria-label': x.label, value: o[k] ?? '',
    oninput: (e) => { o[k] = e.target.value.replace(/[^\d.,]/g, ''); if (o[k] !== e.target.value) e.target.value = o[k]; changed(); }, onchange: x.after,
    onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
  });
  if (!x.unit) return input;
  const n = x.unit.length;
  return h('span', { class: `suf ${x.pre ? 'pre' : n > 6 ? 'n8' : n > 3 ? 'n5' : n > 2 ? 'n3' : n === 1 ? 'n1' : ''}` }, input, h('span', { 'aria-hidden': 'true' }, x.unit));
}
export const number = (o, k, label, x = {}) => field(label, numInput(o, k, x), x.hint);

const FR = [[0, '+ 0'], [0.125, '⅛'], [0.25, '¼'], [0.375, '⅜'], [0.5, '½'], [0.625, '⅝'], [0.75, '¾'], [0.875, '⅞']];
export function dims(o, k, label, hint) {
  o[k] ||= { ft: '', in: '', fr: 0 };
  const d = o[k];
  return h('div', { class: 'f', role: 'group', 'aria-label': label },
    h('span', { class: 'l' }, label),
    h('div', { class: 'dims' },
      numInput(d, 'ft', { unit: 'ft', whole: true, label: `${label}, feet` }),
      numInput(d, 'in', { unit: 'in', label: `${label}, inches` }),
      h('select', { 'aria-label': `${label}, fraction of an inch`, onchange: (e) => { d.fr = Number(e.target.value); changed(); } },
        FR.map(([v, t]) => h('option', { value: v, selected: v === (d.fr || 0) }, t)))),
    hint && h('span', { class: 'note' }, hint));
}
export function seg(label, options, value, pick, cls = '') {
  return h('div', { class: 'f', role: 'group', 'aria-label': label }, label && h('span', { class: 'l' }, label),
    h('div', { class: `seg ${cls}` }, options.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === value), onclick: () => pick(v) }, t))));
}
export function pickList(o, k, label, options, after) {
  return field(label, h('select', { onchange: (e) => { o[k] = e.target.value; changed(); after?.(); } }, options.map(([v, t]) => h('option', { value: v, selected: v === (o[k] ?? '') }, t))));
}
export const toggle = (o, k, label, note, after) => h('label', { class: 'sw' }, h('span', {}, label, note && h('small', {}, note)),
  h('input', { type: 'checkbox', role: 'switch', checked: !!o[k], onchange: (e) => { o[k] = e.target.checked; if (after) after(); else changed(); } }));

export const btn = (label, onclick, cls = '', ic) => h('button', { type: 'button', class: `btn ${cls}`, onclick }, ic && icon(ic), label);
export const iconBtn = (ic, label, onclick, cls = '') => h('button', { type: 'button', class: `icon ${cls}`, 'aria-label': label, onclick }, icon(ic));
export const card = (title, ...kids) => h('section', { class: 'card' }, title && h('h2', {}, title), ...kids);
export const msg = (kind, ...t) => h('p', { class: `msg ${kind}` }, ...t);
export const note = (...t) => h('p', { class: 'note' }, ...t);
export const rows = (list) => h('dl', { class: 'res' }, list.filter(Boolean).map(([a, b, key]) => h('div', { class: key ? 'key' : '' }, h('dt', {}, a), h('dd', {}, b))));
export const n = (x, places = 1) => x.toLocaleString('en-US', { maximumFractionDigits: places });
export const tape = (list) => live(() => h('dl', {}, list().map(([v, u]) => h('div', {}, h('dt', {}, u), h('dd', {}, v)))), 'div', 'tape');

// A big row to tick off. The whole row is the button.
export const tick = (done, title, sub, onclick) => h('button', { type: 'button', class: 'tap tick', role: 'checkbox', 'aria-checked': String(!!done), onclick },
  h('span', { class: 'mark' }, icon('check')), h('span', { class: 'grow' }, h('b', {}, title), sub && h('span', { class: 'sub' }, sub)));

// Takes one thing out of a list right away and offers to put it back.
let undoShown = false;
export function drop(o, k, item, what) {
  const at = o[k].indexOf(item);
  if (at < 0) return;
  o[k] = o[k].filter((x) => x !== item);
  redraw();
  toast(`${what} removed`, 'Undo', () => { o[k].splice(at, 0, item); redraw(); });
  undoShown = true;
}
export const dropBtn = (o, k, item, what, label = `Remove ${what.toLowerCase()}`) => iconBtn('trash', label, () => drop(o, k, item, what), 'del');
export function forgetUndo() { if (undoShown) document.getElementById('toast')?.replaceChildren(); undoShown = false; } // it only makes sense on the screen it happened on

/* ---------- signing with a finger ---------- */

export function signPad(onInk) {
  const lines = [], W = 1000, H = 500;
  let line = null, id = null;
  const pad = h('canvas', { class: 'pad', role: 'img', 'aria-label': 'Sign here with a finger' });
  const paint = () => {
    const k = pad.width / W, g = pad.getContext('2d');
    g.clearRect(0, 0, pad.width, pad.height);
    Object.assign(g, { lineWidth: 7 * k, lineCap: 'round', lineJoin: 'round', strokeStyle: '#10202b' });
    for (const l of lines) {
      g.beginPath();
      g.moveTo(l[0] * k, l[1] * k);
      if (l.length === 2) g.lineTo(l[0] * k + 0.1, l[1] * k);
      for (let i = 2; i < l.length; i += 2) g.lineTo(l[i] * k, l[i + 1] * k);
      g.stroke();
    }
  };
  const add = (e) => {
    const r = pad.getBoundingClientRect();
    const x = Math.round(Math.min(W, Math.max(0, ((e.clientX - r.left) / r.width) * W))), y = Math.round(Math.min(H, Math.max(0, ((e.clientY - r.top) / r.height) * H)));
    if (line.length && Math.hypot(x - line.at(-2), y - line.at(-1)) < 4) return;
    line.push(x, y);
  };
  const end = (e) => { if (e.pointerId === id) { line = null; id = null; onInk(lines); } };
  pad.addEventListener('pointerdown', (e) => {
    if (id !== null) return; // a palm or second finger
    id = e.pointerId;
    try { pad.setPointerCapture(id); } catch { /* still draws while the finger stays on the pad */ }
    line = [];
    lines.push(line);
    add(e);
    paint();
  });
  pad.addEventListener('pointermove', (e) => { if (line && e.pointerId === id) { (e.getCoalescedEvents?.() || []).concat(e).forEach(add); paint(); } });
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);
  new ResizeObserver(() => { const w = Math.round(pad.clientWidth * (devicePixelRatio || 1)); if (w && w !== pad.width) { pad.width = w; pad.height = Math.round((w * H) / W); paint(); } }).observe(pad);
  return { pad, clear() { lines.length = 0; paint(); onInk(lines); }, ink: () => ({ w: W, h: H, lines: structuredClone(lines) }), empty: () => !lines.some((l) => l.length > 4) };
}

/* ---------- sheets and messages ---------- */

export function sheet(title, make) {
  const box = h('dialog', { 'aria-label': title });
  const close = () => { box.close(); box.remove(); };
  box.append(h('div', { class: 'in' }, h('h2', {}, title), ...[make(close)].flat(Infinity).filter(Boolean), btn('Close', close, 'quiet wide')));
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  box.showModal();
  return close;
}
export function ask(title, body, yes, danger = true) {
  return new Promise((ok) => {
    const done = (answer) => { box.close(); box.remove(); ok(answer); }; // act on the tap, not on the later close event
    const box = h('dialog', { 'aria-label': title }, h('div', { class: 'in' }, h('h2', {}, title), h('p', {}, body),
      btn(yes, () => done(true), `wide ${danger ? 'bad' : 'main'}`), btn('Cancel', () => done(false), 'quiet wide')));
    box.addEventListener('close', () => { box.remove(); ok(false); }); // the back gesture or Esc key
    document.body.append(box);
    box.showModal();
  });
}
let toastTimer;
export function toast(message, action, run, keep) {
  let t = document.getElementById('toast');
  if (!t) { t = h('div', { id: 'toast', role: 'status' }); document.body.append(t); }
  undoShown = false;
  t.replaceChildren(h('div', {}, message, action && h('button', { type: 'button', onclick: () => { t.replaceChildren(); run(); } }, action)));
  clearTimeout(toastTimer);
  if (!keep) toastTimer = setTimeout(() => t.replaceChildren(), action ? 7000 : 3500);
}

/* ---------- photos ---------- */

export function photoGrid(list, label) {
  const box = h('div', { class: 'photos' });
  const draw = () => {
    box.replaceChildren(...list.map((id, i) => {
      const img = h('img', { alt: `${label} photo ${i + 1}` });
      photoUrl(id).then((u) => { if (u) img.src = u; });
      return h('button', { type: 'button', 'aria-label': `Open photo ${i + 1}`, onclick: () => view(id, i) }, img);
    }), h('label', {}, icon('camera'), 'Add photo', h('input', { class: 'sr', type: 'file', accept: 'image/*', multiple: true, onchange: add })));
  };
  const add = async (e) => {
    const files = [...e.target.files];
    if (!files.length) return;
    toast(files.length === 1 ? 'Adding photo…' : `Adding ${files.length} photos…`, null, null, true);
    try {
      const bad = await addPhotos(files, list);
      changed();
      draw();
      toast(bad ? `${bad} of ${files.length} could not be read. The rest were added.` : files.length === 1 ? 'Photo added' : 'Photos added');
    } catch { draw(); toast('No room to save that photo. Make a backup, then free up space on the phone.'); }
  };
  const view = (id, i) => sheet(`${label} photo ${i + 1}`, (close) => {
    const img = h('img', { alt: '' });
    photoUrl(id).then((u) => { if (u) img.src = u; });
    return [h('div', { class: 'full' }, img), btn('Share or save photo', () => handPhotos([id], label), 'wide', 'share'), btn('Delete photo', async () => {
      close();
      if (await ask('Delete this photo?', 'This cannot be undone.', 'Delete photo')) { await removePhoto(id, list); changed(); draw(); }
    }, 'bad wide', 'trash')];
  });
  draw();
  return box;
}
// Reads the pictures first, since the phone only opens its share screen right after a tap.
export function handPhotos(ids, label) {
  toast('Getting the photos ready…', null, null, true);
  Promise.all(ids.map((id, i) => photoFile(id, `${safeName(label)}-${i + 1}.jpg`))).then((list) => {
    const files = list.filter(Boolean);
    toast('');
    document.getElementById('toast').replaceChildren();
    if (!files.length) { toast('Those photos could not be read.'); return; }
    sheet(files.length === 1 ? 'Photo is ready' : `${files.length} photos are ready`, (close) => [
      note('Photos leave without the location the camera saved in them.'),
      btn(canShare(...files) ? 'Share or save' : 'Save to downloads', async () => { const r = canShare(...files) ? await hand(...files) : await files.reduce((p, f) => p.then(() => hand(f)), Promise.resolve()); if (r !== 'cancelled') close(); }, 'main wide', 'share')]);
  }).catch(() => toast('Those photos could not be read.'));
}

/* ---------- handing over a file ---------- */

export const safeName = (t) => String(t || '').replace(/[^\w -]+/g, '').trim().replace(/\s+/g, '-') || 'job';
export const canShare = (...files) => { try { return !!navigator.canShare?.({ files }); } catch { return false; } };
export async function hand(...files) {
  if (canShare(...files)) {
    try { await navigator.share({ files }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancelled'; }
  }
  const [file] = files;
  const url = URL.createObjectURL(file);
  const a = h('a', { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'downloaded';
}
