// Shared screen pieces. All text goes in as text, never as HTML.

import { addPhotos, photoFile, photoUrl, removePhoto } from './state.js';
import { uid } from './store.js';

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
  ball: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9 8h.01M15 8h.01M12 12h.01M8 14h.01M16 14h.01M12 17h.01', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  layout: 'M4 4h16v16H4zM12 2v20M2 12h20', cartons: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9', glue: 'M6 8h12v12H6zM8 8V5h8v3M6 13h12', base: 'M6 4v11c0 3 2 5 5 5h9M10 4v9c0 2 1 3 3 3h7', stairs: 'M3 20v-5h5v-5h5V5h7M3 20h17V5', door: 'M6 21V3h12v18M3 21h18M15 12h.01',
  convert: 'M4 8h15l-4-4M20 16H5l4 4', spacing: 'M4 4v16M20 4v16M9.300 9v6M14.700 9v6M4 12h16', angle: 'M20 20H4L17 5M11 20a8 8 0 0 0-2.300-5.500', air: 'M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0M12 9v8', punch: 'M4 6l1.500 1.500L8.500 4.500M12 6h8M4 12l1.500 1.500 3-3M12 12h8M4 18l1.500 1.500 3-3M12 18h8',
  roll: 'M8 5a5 5 0 1 0 0 10h13M8 5a5 5 0 0 1 5 5v5M8 8.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3M21 15v3', sack: 'M8 3h8l-1.500 3.500C18 9 19 13 18.500 17c-.3 2.500-1.500 4-3.500 4H9c-2 0-3.200-1.500-3.500-4C5 13 6 9 9.500 6.500zM9.500 6.500h5M9 14h6', cart: 'M3 4h3v12h14M9 5h10v8H9zM9 9h10M8.500 18a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600M17.500 18a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600',
  area: 'M4 4h16v16H4zM4 12h16M12 4v16', square: 'M5 4v15h15zM5 14h5v5', rows: 'M4 4h16v16H4zM4 7.500h16M4 12h16M4 16.500h16', level: 'M3 9c3-4 5 3 9 0s6-3 9 0M3 15h18M3 20h18',
  more: 'M5 12h.01M12 12h.01M19 12h.01', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14', camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', share: 'M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1', undo: 'M4 9h10a6 6 0 0 1 0 12h-3M8 5 4 9l4 4',
  pin: 'M12 21c5-6 7-9 7-12a7 7 0 0 0-14 0c0 3 2 6 7 12M12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4', phone: 'M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2',
  check: 'M5 13l4 4L19 7', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', chat: 'M4 5h16v11H10l-5 4v-4H4z', swap: 'M7 4v13M3 13l4 4 4-4M17 20V7M13 11l4-4 4 4',
  today: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.500 13v7M13 16.500h7', timer: 'M9 2h6M12 2v3M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 9v4l2 2', math: 'M4 7h7M7.500 3.500v7M14 7h6M4 17l5-0M14 15h6M14 19h6', turn: 'M19 12a7 7 0 1 1-2-5M17 2v5h-5', star: 'M12 3l2.800 6 6.200.8-4.600 4.300 1.300 6.400L12 17.300 6.300 20.500l1.300-6.400L3 9.800 9.200 9z',
  people: 'M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M3 20c0-4 2.500-6 6-6s6 2 6 6M16 5.500a3 3 0 0 1 0 5.500M17.500 14.500c2.300.8 3.500 2.700 3.500 5.500', sound: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3.500 2', book: 'M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2v14', stop: 'M8.500 3h7L21 8.500v7L15.500 21h-7L3 15.500v-7zM12 8v5M12 16h.01', bag: 'M5 8h14l1 12H4zM9 8V6a3 3 0 0 1 6 0v2',
};
export const icon = (n) => s('svg', { class: 'i', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: ICONS[n] }));

/* ---------- keeping the screen in step with the numbers ---------- */

let lives = [], beats = [], onChange = () => {};
export const resetLive = (fn) => { lives = []; beats.forEach(clearInterval); beats = []; onChange = fn || (() => {}); };
export const every = (ms, fn) => { beats.push(setInterval(fn, ms)); }; // stops by itself when the screen changes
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
    oninput: (e) => { const v = e.target.value; o[k] = (e.inputType === 'insertFromPaste' ? v.match(/[\d.,]+/)?.[0] || '' : v).replace(/[^\d.,]/g, ''); if (o[k] !== e.target.value) e.target.value = o[k]; changed(); }, onchange: x.after,
    onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
  });
  if (!x.unit) return input;
  const n = x.unit.length;
  return h('span', { class: `suf ${x.pre ? 'pre' : n > 6 ? 'n8' : n > 3 ? 'n5' : n > 2 ? 'n3' : n === 1 ? 'n1' : ''}` }, input, h('span', { 'aria-hidden': 'true' }, x.unit));
}
export const number = (o, k, label, x = {}) => field(label, numInput(o, k, x), x.hint);

const FR16 = [[0, '+ 0'], ...Array.from({ length: 15 }, (_, i) => { let a = i + 1, b = 16; while (a % 2 === 0) { a /= 2; b /= 2; } return [(i + 1) / 16, `${a}/${b}`]; })];
const FR = FR16.filter((_, i) => i % 2 === 0);
export function dims(o, k, label, hint, fine) {
  o[k] ||= { ft: '', in: '', fr: 0 };
  const d = o[k];
  return h('div', { class: 'f', role: 'group', 'aria-label': label },
    h('span', { class: 'l' }, label),
    h('div', { class: 'dims' },
      numInput(d, 'ft', { unit: 'ft', whole: true, label: `${label}, feet` }),
      numInput(d, 'in', { unit: 'in', label: `${label}, inches` }),
      h('select', { 'aria-label': `${label}, fraction of an inch`, onchange: (e) => { d.fr = Number(e.target.value); changed(); } },
        (fine ? FR16 : FR).map(([v, t]) => h('option', { value: v, selected: v === (d.fr || 0) }, t)))),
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

// The phone's own date or time wheel. An empty one shows as a blank box on an iPhone, so it says what to do.
export function picker(o, k, label, type, x = {}) {
  const box = h('span', { class: `pick ${o[k] ? '' : 'blank'}` }, h('input', { type, value: o[k] ?? '', onchange: (e) => { o[k] = e.target.value; box.classList.toggle('blank', !o[k]); changed(); x.after?.(); } }), h('span', { class: 'hint', 'aria-hidden': 'true' }, type === 'time' ? 'Pick a time' : 'Pick a day'));
  return field(label, box, x.hint);
}

export const btn = (label, onclick, cls = '', ic) => h('button', { type: 'button', class: `btn ${cls}`, onclick }, ic && icon(ic), label);
export const iconBtn = (ic, label, onclick, cls = '') => h('button', { type: 'button', class: `icon ${cls}`, 'aria-label': label, onclick }, icon(ic));
export const card = (title, ...kids) => h('section', { class: 'card' }, title && h('h2', {}, title), ...kids);
// A card that opens and closes, so a long page starts out short.
const folds = new Map(); // which ones he opened, so a redraw does not close them
export const forgetFolds = () => folds.clear();
export const fold = (title, about, open, ...kids) => foldAs(title, title, about, open, ...kids);
// key tells apart two folds with the same title.
export const foldAs = (key, title, about, open, ...kids) => h('details', { class: 'card', open: folds.get(key) ?? open, ontoggle: (e) => folds.set(key, e.target.open) }, h('summary', {}, h('span', {}, h('h2', {}, title), about && h('small', {}, about)), icon('next')), h('div', { class: 'in' }, ...kids));
export const openFold = (key) => folds.set(key, true);
export const stack = (...kids) => h('div', { class: 'stack' }, ...kids); // rows and folds that share one card
export const hero = (big, small, art, cls = '') => h('section', { class: `hero ${art ? 'view' : ''}` }, (big || small) && h('div', { class: 'say' }, big && h('b', { class: cls || (String(big).length > 16 ? 'mid' : '') }, big), small && [].concat(small).filter(Boolean).map((t) => h('span', {}, t))), art);
// A sample-board tile: a bit of the floor with its label under it.
export const tile = (href, art, title, about, cls = '', mark) => h(typeof href === 'string' ? 'a' : 'button', { class: `tile ${cls}`, ...(typeof href === 'string' ? { href } : { type: 'button', onclick: href }) }, art, h('div', { class: 'label' }, h('b', {}, title), about && h('span', {}, about)), mark && h('span', { class: 'in-mark' }, icon('check'), h('span', { class: 'sr' }, 'Done')));
// A small square button: a picture with a name under it.
export const app = (href, ic, name) => h('a', { class: 'app', href }, h('span', { class: 'pic' }, icon(ic)), h('span', {}, name));
// A thin bar that fills from the left. share runs 0 to 1.
export const fill = (share, cls = '') => { const i = h('i'); i.style.width = `${Math.min(1, Math.max(0, share)) * 100}%`; return h('span', { class: `fill ${cls}`, 'aria-hidden': 'true' }, i); };
export const msg = (kind, ...t) => h('p', { class: `msg ${kind}` }, ...t);
export const note = (...t) => h('p', { class: 'note' }, ...t);
export const rows = (list) => h('dl', { class: 'res' }, list.filter(Boolean).map(([a, b, key]) => h('div', { class: key ? 'key' : '' }, h('dt', {}, a), h('dd', {}, b))));
export const n = (x, places = 1) => x.toLocaleString('en-US', { maximumFractionDigits: places });
export const link = (href, label) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label);
// The yellow strip of totals. It stays away until there is something to read on it.
export const tape = (list, cls = '') => live(() => { const l = list(); return l.some(([v]) => /[1-9]/.test(v)) && h('dl', {}, l.map(([v, u]) => h('div', {}, h('dt', {}, u), h('dd', {}, v)))); }, 'div', `tape ${cls}`);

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

// A list to add to and tick off: to-dos, questions, the bag, floor prep. The trash cans stay out of sight until Edit list.
let editing = '';
export const forgetEdits = () => { editing = ''; };
export function checklist(o, k, { id, label, ph, more = [], make = (text) => ({ text }), extra, open = [], quiet, after }) {
  const add = (item) => { o[k].push({ id: uid(), done: false, ...item }); redraw(); };
  const box = h('input', { id, 'aria-label': label, placeholder: ph, autocomplete: 'off', enterkeyhint: 'done', maxlength: 200, onkeydown: (e) => { if (e.key === 'Enter') typed(); } });
  const typed = () => { const t = box.value.trim(); if (t) { add(make(t)); document.getElementById(id)?.focus(); } };
  const name = (t) => t.text ?? t.name ?? '', left = more.filter((m) => !o[k].some((x) => name(x) === name(m))), any = o[k].length > 0, edit = any && editing === id;
  return [open,
    any && h('div', { class: 'stack' }, o[k].map((t) => { const one = tick(t.done, name(t), null, () => { t.done = !t.done; redraw(); }); return [edit ? h('div', { class: 'row' }, one, dropBtn(o, k, t, 'Item', `Remove ${name(t)}`)) : one, extra?.(t)]; })),
    (!quiet || edit || !any) && [h('div', { class: 'row' }, h('div', { class: 'grow' }, box), btn('Add', typed)),
      left.length > 0 && h('div', { class: 'chips scroll' }, left.map((m) => h('button', { type: 'button', class: 'chip', onclick: () => add(m) }, `+ ${name(m)}`)))],
    any && h('div', { class: 'row links' }, btn(edit ? 'Done editing' : 'Edit list', () => { editing = edit ? '' : id; redraw(); }, 'link'), !edit && after)];
}
export function forgetUndo() { if (undoShown) document.getElementById('toast')?.replaceChildren(); undoShown = false; } // it only makes sense on the screen it happened on

/* ---------- sheets and messages ---------- */

// Takes a sheet away. A message that is showing on it stays.
const shut = (box) => { const t = document.getElementById('toast'); if (t && box.contains(t)) document.body.append(t); box.close(); box.remove(); };
export function sheet(title, make) {
  const box = h('dialog', { tabindex: '-1', 'aria-label': title });
  const close = () => shut(box);
  box.append(h('div', { class: 'in' }, h('h2', {}, title), ...[make(close)].flat(Infinity).filter(Boolean), btn('Close', close, 'quiet wide')));
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  box.addEventListener('close', () => shut(box));
  document.body.append(box);
  box.showModal();
  box.focus(); // not its first button, which would light up as if it were picked
  return close;
}
// The things done once in a while to a job or a room, kept behind the three dots.
export const menu = (title, list) => sheet(title, (close) => h('div', { class: 'stack' }, list.filter(Boolean).map(([label, ic, run, cls = '']) => h('button', { type: 'button', class: `tap ${cls}`, onclick: () => { close(); run(); } }, icon(ic), h('span', { class: 'grow' }, h('b', {}, label))))));
export function ask(title, body, yes, danger = true) {
  return new Promise((ok) => {
    const done = (answer) => { shut(box); ok(answer); }; // act on the tap, not on the later close event
    const box = h('dialog', { tabindex: '-1', 'aria-label': title }, h('div', { class: 'in' }, h('h2', {}, title), h('p', {}, body),
      btn(yes, () => done(true), `wide ${danger ? 'bad' : 'main'}`), btn('Cancel', () => done(false), 'quiet wide')));
    box.addEventListener('close', () => { shut(box); ok(false); }); // the back gesture or Esc key
    document.body.append(box);
    box.showModal();
    box.focus();
  });
}
let toastTimer;
export function toast(message, action, run, keep) {
  let t = document.getElementById('toast');
  if (!t) t = h('div', { id: 'toast', role: 'status' });
  const on = [...document.querySelectorAll('dialog[open]:not(.cut)')].at(-1) || document.body; // an open sheet covers the page, so the message goes on the sheet
  if (t.parentNode !== on) on.append(t);
  undoShown = false;
  t.replaceChildren(h('div', {}, message, action && h('button', { type: 'button', onclick: () => { t.replaceChildren(); run(); } }, action)));
  clearTimeout(toastTimer);
  if (!keep) toastTimer = setTimeout(() => t.replaceChildren(), action ? 7000 : 3500);
}

/* ---------- photos ---------- */

const grids = new WeakMap(); // the newest grid for each list, so photos that finish after the screen was drawn again still show
export function photoGrid(list, label) {
  const box = h('div', { class: 'photos' }), keep = onChange; // saves what these photos belong to, whatever screen is open by then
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
      const bad = await addPhotos(files, list, keep);
      refresh();
      grids.get(list)();
      toast(bad ? `${bad} of ${files.length} could not be read. The rest were added.` : files.length === 1 ? 'Photo added' : 'Photos added');
    } catch { refresh(); grids.get(list)(); toast('No room to save that photo. Make a backup, then free up space on the phone.'); }
  };
  const view = (id, i) => sheet(`${label} photo ${i + 1}`, (close) => {
    const img = h('img', { alt: '' });
    photoUrl(id).then((u) => { if (u) img.src = u; });
    return [h('div', { class: 'full' }, img), btn('Share or save photo', () => handPhotos([id], label), 'wide', 'share'), btn('Delete photo', async () => {
      close();
      if (await ask('Delete this photo?', 'This cannot be undone.', 'Delete photo')) { await removePhoto(id, list); keep(); refresh(); draw(); }
    }, 'bad wide', 'trash')];
  });
  grids.set(list, draw);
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
