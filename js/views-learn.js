// Learn: when to stop, how each job goes, tape practice, words, and New Jersey's rules.

import { CALLS, CHECKED, GUIDES, NEW_JERSEY, STOPS, WORDS } from './learn.js';
import { S, save } from './state.js';
import { LEVELS, markName, markSize, tapeQuestion } from './tape.js';
import { btn, card, h, icon, link, msg, nav, note, s, seg } from './ui.js';

const row = (id, title, about, ic) => h('a', { class: 'tap', href: `#/learn/${id}` }, ic && icon(ic), h('span', { class: 'grow' }, h('b', {}, title), h('span', { class: 'sub' }, about)), icon('next'));
const points = (list) => h('ul', { class: 'pts' }, list.map((t) => h('li', {}, t)));
const from = (list) => card('Where this comes from', h('ul', { class: 'src' }, list.map(([name, url]) => h('li', {}, link(url, name)))), note(`Read ${CHECKED}.`));
const done = [btn('Done', () => nav.go('#/learn'), 'main', 'check')];

export function viewLearn() {
  return {
    title: 'Learn',
    body: [
      h('h2', { class: 'sect' }, 'Stop and ask first'), h('div', { class: 'stack stops' }, STOPS.map((x) => row(x.id, x.title, x.about, 'stop'))),
      h('h2', { class: 'sect' }, 'How the job goes'), h('div', { class: 'stack' }, GUIDES.map((x) => row(x.id, x.title, x.about, 'layers'))),
      h('h2', { class: 'sect' }, 'Get good at it'), h('div', { class: 'stack' }, row('tape', 'Read a tape measure', 'Quick practice, down to sixteenths', 'ruler'), row('words', 'Words you will hear', `${WORDS.length} of them, in plain language`, 'chat')),
      h('h2', { class: 'sect' }, 'Working in New Jersey'), h('div', { class: 'stack' }, row('new-jersey', 'Your pay and your rights', 'Overtime, sick time, getting hurt, who to call', 'book')),
    ],
  };
}

export function viewLesson(id) {
  const page = { tape: tapePage, words: wordsPage, 'new-jersey': jerseyPage }[id];
  const stop = STOPS.find((x) => x.id === id), guide = GUIDES.find((x) => x.id === id);
  return page || stop || guide ? { back: '#/learn', nonav: true, action: done, ...(page ? page() : stop ? stopPage(stop) : guidePage(guide)) } : viewLearn();
}

const stopPage = (x) => ({ title: x.title, body: [msg('bad', x.stop), x.parts.map(([t, list]) => card(t, points(list))), from(x.from)] });

const guidePage = (x) => ({
  title: x.title,
  body: [note('The box, the job spec and your lead win over anything here. Makers differ.'), card('Your part', points(x.mine)), x.lay && layCard(), x.parts.map(([t, list]) => card(t, points(list))), card('Good questions to ask', points(x.ask)), from(x.from)],
});

// The order tiles go down in, out from where the two chalk lines cross.
function layCard() {
  const order = [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [0, 2], [3, 0], [2, 1], [1, 2], [0, 3]], k = 44, x0 = 14, y0 = 190;
  return card('The stair-step order', s('svg', { class: 'sketch lay', viewBox: '0 0 240 204', role: 'img', 'aria-label': 'Tiles numbered 1 to 10, stepping out from the corner where two chalk lines cross' },
    order.map(([x, y], i) => [s('rect', { class: i < 3 ? 'add' : 'floor', x: x0 + x * k, y: y0 - (y + 1) * k, width: k, height: k }), s('text', { x: x0 + (x + 0.5) * k, y: y0 - (y + 0.5) * k + 6, 'font-size': 17, 'text-anchor': 'middle' }, String(i + 1))]),
    s('line', { class: 'seam', x1: 0, y1: y0, x2: 240, y2: y0 }), s('line', { class: 'seam', x1: x0, y1: 0, x2: x0, y2: 204 })),
  note('Blue dashes are the chalk lines. Each tile goes in where it can touch two others, so the rows stay straight.'));
}

/* ---------- words ---------- */

let find = '';
function wordsPage() {
  const show = () => {
    const q = find.trim().toLowerCase(), hit = WORDS.filter(([w, t]) => !q || `${w} ${t}`.toLowerCase().includes(q));
    return hit.length ? h('dl', { class: 'words' }, hit.map(([w, t]) => h('div', {}, h('dt', {}, w), h('dd', {}, t)))) : note('Not in the list. Ask your lead what it means.');
  };
  const box = card(null, show());
  return { title: 'Words you will hear', body: [h('input', { type: 'search', placeholder: 'Find a word', 'aria-label': 'Find a word', value: find, oninput: (e) => { find = e.target.value; box.replaceChildren(show()); } }), box, note('Everyday trade words. Some crews use them a little differently.')] };
}

/* ---------- New Jersey ---------- */

const jerseyPage = () => ({
  title: 'Your pay and your rights',
  body: [
    note(`New Jersey rules, checked ${CHECKED}. Rules change, and a union contract can give you more. This is general information, not legal advice.`),
    NEW_JERSEY.map(([title, list, sources]) => card(title, points(list), h('ul', { class: 'src' }, sources.map(([name, url]) => h('li', {}, link(url, name)))))),
    card('Who to call', h('div', { class: 'stack' }, CALLS.map(([why, who, tel]) => h('a', { class: 'tap', href: `tel:${tel.replace(/-/g, '')}` }, icon('phone'), h('span', { class: 'grow' }, h('b', {}, why), h('span', { class: 'sub' }, `${who}, ${tel}`)))))),
  ],
});

/* ---------- tape practice ---------- */

let q = null, picked = null;

function tapeDrawing({ six, from: inch }) {
  const k = 7, x = (v) => (v - inch * 16) * k + 14, tall = { 1: 16, 2: 24, 3: 33, 4: 44, 5: 58 }, marks = [];
  for (let v = inch * 16; v <= inch * 16 + 48; v++) {
    const size = markSize(v);
    marks.push(s('line', { x1: x(v), x2: x(v), y1: 30, y2: 30 + tall[size], 'stroke-width': size > 3 ? 2.2 : 1.4 }));
    if (size === 5 && v > 0) marks.push(s('text', { x: x(v), y: 112, 'font-size': 24, 'text-anchor': 'middle' }, String(v / 16)));
  }
  return s('svg', { class: 'tapepic', viewBox: '0 0 364 124', role: 'img', 'aria-label': 'A piece of a tape measure with an arrow at one mark' }, s('rect', { x: 0, y: 28, width: 364, height: 96 }), marks, s('path', { class: 'at', d: `M${x(six)} 28l-9 -20h18z` }));
}

function tapePage() {
  const t = (S.tools.tape ||= { step: '4', right: 0, asked: 0 });
  const next = () => { q = tapeQuestion(Number(t.step)); picked = null; };
  if (!q) next();
  const again = () => { save('meta', S.tools); nav.render(); };
  const answer = (v) => { if (picked !== null) return; picked = v; t.asked++; if (v === q.six) t.right++; again(); };
  return {
    title: 'Read a tape measure',
    body: [
      seg('How fine?', LEVELS, t.step, (v) => { t.step = v; next(); again(); }),
      card('Where is the arrow?', tapeDrawing(q), h('div', { class: 'seg grid2 answers' }, q.options.map((v) => h('button', { type: 'button', 'aria-pressed': String(v === picked), class: picked === null ? '' : v === q.six ? 'right' : v === picked ? 'wrong' : '', onclick: () => answer(v) }, markName(v)))),
        picked !== null && (picked === q.six ? msg('ok', `Right, ${markName(q.six)}.`) : msg('bad', `It is ${markName(q.six)}. You picked ${markName(picked)}.`)), t.asked > 0 && note(`${t.right} right out of ${t.asked}.`)),
      card('How to read it', points(['The longest lines are whole inches. The next longest is the half.', 'Then come quarters, then eighths. The shortest lines are sixteenths.', 'Find the inch before the mark, then count the sixteenths after it. Four sixteenths is a quarter. Eight is a half.', 'Read it twice before you cut. Say it out loud to whoever is cutting.'])),
    ],
    action: [btn('Next one', () => { next(); again(); }, 'main'), btn('Done', () => nav.go('#/learn'))],
  };
}
