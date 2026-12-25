// Practice: a quiz for every lesson, laying tile, patterns and reading a tape.

import { PATTERNS } from './floors.js';
import { litTiles, patternPicture, roomScene } from './scenes.js';
import { quizFor } from './quiz.js';
import { toolPicture } from './gear.js';
import { toolName } from './learn.js';
import { LESSONS, keepScore, passMark, passed } from './record.js';
import { S, countChange, save } from './state.js';
import { LEVELS, markName, markSize, tapeQuestion } from './tape.js';
import { btn, card, foldAs, h, hero, icon, msg, nav, note, s, seg, stack } from './ui.js';

const keep = () => { save('meta', S.skills); countChange(); };
export const points = (list, cls = '') => h('ul', { class: `pts ${cls}` }, list.map((t) => h('li', {}, t)));

export const answerList = (q, picked, pick) => h('div', { class: 'answers list' }, q.options.map((t) => h('button', { type: 'button', disabled: picked !== null && picked !== undefined, 'aria-pressed': String(t === picked),
  class: picked === null || picked === undefined ? '' : t === q.right ? 'right' : t === picked ? 'wrong' : '', onclick: () => pick(t) }, t)));

// Four tools to pick from. Their names show once he has picked.
const pictureAnswers = (q, picked, pick) => h('div', { class: 'answers pics' }, q.options.map((t, i) => h('button', { type: 'button', disabled: picked !== null, 'aria-pressed': String(t === picked), 'aria-label': picked === null ? `Tool ${i + 1}` : toolName(t),
  class: picked === null ? '' : t === q.right ? 'right' : t === picked ? 'wrong' : '', onclick: () => pick(t) }, toolPicture(t), h('span', {}, picked === null ? '' : toolName(t)))));

/* ---------- quiz ---------- */

let run = null;
export const forgetRun = () => { run = null; game = null; };

// won plays the moment a lesson's tile goes down for the first time.
const score = (id, right, of, won) => { const had = passed(S.skills, id); keepScore(S.skills, id, right, of, Date.now()); keep(); return !had && passed(S.skills, id) && LESSONS.includes(id) ? () => won(id) : null; };

export function viewQuiz(id, title, floor, won) {
  if (run?.id !== id) run = { id, list: quizFor(id), at: 0, picked: null, marks: [] };
  const again = () => { run = null; nav.render(); scrollTo(0, 0); }, of = run.list.length, right = run.marks.filter(Boolean).length;
  if (run.at >= of) {
    const got = right >= passMark(of), tile = LESSONS.includes(id);
    return {
      title, back: `#/learn/${id}`, nonav: true,
      body: [hero(`${right} of ${of}`, !tile ? (got ? 'Good. Now try one on your crew.' : 'Read it over and go again.') : got ? 'That tile is down. It is on your Learn floor.' : `${passMark(of)} right puts the tile down. Read it over and go again.`, roomScene(floor, right / of)),
        card(null, h('div', { class: 'stack tally' }, run.list.map((q, i) => h('div', { class: 'row' }, h('span', { class: `tag ${run.marks[i] ? 'pass' : 'fail'}` }, run.marks[i] ? 'Right' : 'Missed'), h('span', { class: 'grow' }, q.ask))))),
        got ? btn('Go again', again, 'quiet wide', 'undo') : btn('Read it over', () => nav.go(`#/learn/${id}`), 'quiet wide', 'book')],
      action: [got ? btn('Back to Learn', () => nav.go('#/learn'), 'main', 'check') : btn('Try again', again, 'main', 'undo')],
    };
  }
  const q = run.list[run.at];
  const pick = (t) => { run.picked = t; run.marks[run.at] = t === q.right; if (run.at === of - 1) run.film = score(id, run.marks.filter(Boolean).length, of, won); nav.render(); };
  return {
    title, back: `#/learn/${id}`, nonav: true, sub: `Question ${run.at + 1} of ${of}`,
    body: [
      h('section', { class: 'hero slim' }, h('div', { class: 'pips', 'aria-hidden': 'true' }, run.list.map((_, i) => h('i', { class: i < run.marks.length ? (run.marks[i] ? 'right' : 'wrong') : i === run.at ? 'now' : '' })))),
      card(null, h('p', { class: 'ask' }, q.ask), (q.pics ? pictureAnswers : answerList)(q, run.picked, pick)),
      run.picked !== null && h('div', { role: 'status' }, msg(run.picked === q.right ? 'ok' : 'bad', `${run.picked === q.right ? 'Right.' : q.pics ? `That is the ${toolName(run.picked).toLowerCase()}. The green one is right.` : `It is: ${q.right}.`} ${q.why}`)),
    ],
    action: run.picked === null ? null : [btn(run.at === of - 1 ? 'See how you did' : 'Next question', () => { const film = run.film; run.at++; run.picked = null; run.film = null; nav.render(); scrollTo(0, 0); film?.(); }, 'main', 'next')],
  };
}

/* ---------- laying tile ---------- */

const SIZE = 4, aim = (pattern, x, y) => (pattern === 'quarter' ? (x + y) % 2 : 0);
let game = null;
const freshGame = (pattern) => ({ pattern, down: new Set(['0,0']), dir: Math.floor(Math.random() * 2), misses: 0, say: 'The first tile is down where the chalk lines cross. Lay the next one.', ok: true });

export function viewLay(won) {
  game ||= freshGame(S.tools.lay?.pattern || 'quarter');
  const g = game, total = SIZE * SIZE - 1, laid = g.down.size - 1, over = laid === total;
  const has = (x, y) => g.down.has(`${x},${y}`);
  const turn = () => { g.dir = 1 - g.dir; nav.render(); };
  const lay = (x, y) => {
    if (over || has(x, y)) return;
    const side = x === 0 || has(x - 1, y), below = y === 0 || has(x, y - 1);
    if (!side || !below) { g.misses++; g.ok = false; g.say = 'Too soon. It should touch two tiles, or a tile and a chalk line. Step out from the corner.'; } else if (g.dir !== aim(g.pattern, x, y)) {
      g.misses++; g.ok = false; g.say = g.pattern === 'quarter' ? 'Wrong way. Next to an arrow that points up, this one points sideways. Turn it.' : 'Wrong way. Every arrow points up. Turn it.';
    } else {
      g.down.add(`${x},${y}`); g.fell = true; g.dir = Math.floor(Math.random() * 2); g.ok = true; g.say = 'Down.'; navigator.vibrate?.(12);
      if (g.down.size - 1 === total) { const film = score('lay', Math.max(0, total - g.misses), total, won); if (film) setTimeout(film, 700); }
    }
    nav.render();
  };
  const list = [...g.down].map((t) => { const [x, y] = t.split(',').map(Number); return { x, y: SIZE - 1 - y, w: 1, h: 1, a: aim(g.pattern, x, y) }; }), pad = 0.14, falling = g.fell ? list.length - 1 : -1, spots = [];
  g.fell = false;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    if (has(x, y)) continue;
    const c = s('rect', { class: 'spot', x: x + 0.05, y: SIZE - 1 - y + 0.05, width: 0.9, height: 0.9, rx: 0.06, role: 'button', tabindex: 0, 'aria-label': `Lay it in row ${y + 1}, spot ${x + 1}` });
    c.addEventListener('click', () => lay(x, y));
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lay(x, y); } });
    spots.push(c);
  }
  const board = litTiles(list, SIZE, SIZE, { pad, falling }, { class: 'game', role: 'group', 'aria-label': `Floor, ${laid} of ${total} tiles down` }, [s('path', { class: 'flat', d: `M${-pad} ${SIZE}H${SIZE + pad}M0 ${-pad}V${SIZE + pad}`, stroke: '#2f63ff', 'stroke-width': 0.05 }), spots]);
  const inHand = litTiles([{ x: 0, y: 0, w: 1, h: 1, a: g.dir }], 1, 1, {}, { 'aria-hidden': 'true' });
  const swap = (v) => { S.tools.lay = { pattern: v }; save('meta', S.tools); game = freshGame(v); nav.render(); };
  return {
    title: 'Lay the floor', back: '#/learn', nonav: true, sub: over ? '' : `${laid} of ${total} down${g.misses ? `, ${g.misses} ${g.misses === 1 ? 'miss' : 'misses'}` : ''}`,
    body: [
      seg('', PATTERNS.filter((p) => ['quarter', 'mono'].includes(p.id)).map((p) => [p.id, p.name]), g.pattern, swap),
      h('div', { class: 'bench' }, board, !over && h('div', { class: 'hand' }, h('span', { class: 'l' }, 'Your tile'), h('button', { type: 'button', class: 'piece', 'aria-label': `Tile in your hand, arrow ${g.dir ? 'sideways' : 'up'}. Tap to turn it.`, onclick: turn }, inHand), btn('Turn', turn, '', 'turn'))),
      h('div', { role: 'status', class: 'says' }, over ? msg(g.misses <= 1 ? 'ok' : 'warn', g.misses ? `Floor down with ${g.misses} ${g.misses === 1 ? 'miss' : 'misses'}. ${g.misses > 1 ? 'One or none earns the tile on your Learn floor.' : 'That earns the tile.'}` : 'Floor down with no misses.') : msg(g.ok ? 'ok' : 'bad', g.say)),
      !over && note('Tap an empty square to lay your tile. On a real tile the arrow is on the back, so look before you flip it.'),
    ],
    action: over ? [btn('Lay another', () => { game = freshGame(g.pattern); nav.render(); scrollTo(0, 0); }, 'main', 'undo')] : null,
  };
}

/* ---------- patterns ---------- */

let shown = 'quarter';
export function patternsBody() {
  const p = PATTERNS.find((x) => x.id === shown);
  return [
    h('div', { class: 'chips scroll', role: 'group', 'aria-label': 'Pattern' }, PATTERNS.map((x) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(x.id === shown), onclick: (e) => { const at = e.currentTarget.parentNode.scrollLeft; shown = x.id; nav.render(); document.querySelector('#view .chips').scrollLeft = at; } }, x.name))),
    patternPicture(shown),
    card(p.name, h('p', {}, p.rule)),
    stack(foldAs('before', 'Before the first tile', null, false, points(['The arrow is on the back of every tile. Look before you flip it.', 'The label on the carton says which patterns are allowed for that tile. Your lead or the job spec says which one it is.', 'Lay a row dry along each chalk line, wall to wall. If the last tile comes out under half, move the line.'])),
    foldAs('lines', 'Squaring the two lines', null, false, points(['Snap the first line and mark the center.', 'Measure 8 feet along the line, and 6 feet out from the center at a right angle.', 'The two marks should be exactly 10 feet apart. In a small room use 4, 3 and 5.']), h('a', { class: 'btn quiet wide', href: '#/tools/square' }, icon('ruler'), 'Is it square?'))),
  ];
}

/* ---------- tape practice ---------- */

let q = null, picked = null;
export function tapeDrawing({ six, from: inch }, wide = 48) {
  const k = 7, x = (v) => (v - inch * 16) * k + 14, tall = { 1: 16, 2: 24, 3: 33, 4: 44, 5: 58 }, marks = [];
  for (let v = inch * 16; v <= inch * 16 + wide; v++) {
    const size = markSize(v);
    marks.push(s('line', { x1: x(v), x2: x(v), y1: 30, y2: 30 + tall[size], 'stroke-width': size > 3 ? 2.6 : 1.6 }));
    if (size === 5 && v > 0) marks.push(s('text', { x: x(v), y: 114, 'font-size': 27, 'text-anchor': 'middle' }, String(v / 16)));
  }
  return s('svg', { class: 'tapepic', viewBox: `0 0 ${wide * k + 28} 124`, role: six ? 'img' : null, 'aria-label': six ? 'A piece of a tape measure with an arrow at one mark' : null, 'aria-hidden': six ? null : 'true' }, s('defs', {}, s('linearGradient', { id: 'blade', x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': '#f0ae00' }), s('stop', { offset: 0.5, 'stop-color': '#ffd24a' }), s('stop', { offset: 1, 'stop-color': '#eba900' }))), s('rect', { x: 0, y: 28, width: wide * k + 28, height: 96, rx: 3, fill: 'url(#blade)' }), marks, six && s('path', { class: 'at', d: `M${x(six)} 28l-9 -20h18z` }));
}
const GOAL = 10;
export function viewTape(won) {
  const t = (S.tools.tape ||= { step: '4', right: 0, asked: 0 }), row = Number(t.row) || 0;
  const next = () => { q = tapeQuestion(Number(t.step)); picked = null; };
  if (!q) next();
  const again = () => { save('meta', S.tools); nav.render(); };
  const answer = (v) => {
    if (picked !== null) return;
    picked = v; t.asked++;
    if (v === q.six) { t.right++; t.row = row + 1; if (t.row === GOAL) { const film = score('tape', GOAL, GOAL, won); if (film) setTimeout(film, 500); } } else t.row = 0;
    again();
  };
  const mine = passed(S.skills, 'tape');
  return {
    title: 'Read a tape', back: '#/learn', nonav: true,
    body: [
      h('section', { class: 'hero' }, h('div', { class: 'say' }, h('b', { class: 'mid' }, 'Where is the arrow?'), h('span', {}, row >= GOAL ? `${row} in a row.` : row ? `${row} in a row. ${mine ? 'Keep it going.' : `${GOAL} earns the tile.`}` : mine ? 'You have this tile. Stay sharp.' : `Get ${GOAL} in a row to earn the tile.`)), tapeDrawing(q)),
      card(null, h('div', { class: 'seg grid2 answers' }, q.options.map((v) => h('button', { type: 'button', 'aria-pressed': String(v === picked), class: picked === null ? '' : v === q.six ? 'right' : v === picked ? 'wrong' : '', onclick: () => answer(v) }, markName(v)))),
        picked !== null && h('div', { role: 'status' }, picked === q.six ? msg('ok', `Right, ${markName(q.six)}.`) : msg('bad', `It is ${markName(q.six)}. You picked ${markName(picked)}.`)), t.asked > 0 && note(`${t.right} right out of ${t.asked} so far.`)),
      seg('How fine?', LEVELS, t.step, (v) => { t.step = v; next(); again(); }),
      stack(foldAs('how', 'How to read it', null, false, points(['The longest lines are whole inches. The next longest is the half.', 'Then come quarters, then eighths. The shortest lines are sixteenths.', 'Find the inch before the mark, then count the sixteenths after it. Four sixteenths is a quarter. Eight is a half.', 'Read it twice before you cut. Say it out loud to whoever is cutting.']))),
    ],
    action: picked === null ? null : [btn('Next one', () => { next(); again(); }, 'main', 'next')],
  };
}
