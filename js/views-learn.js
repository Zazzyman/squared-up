// Learn: a floor he fills in one lesson at a time. When to stop, how each job goes, practice, and New Jersey's rules.

import { coveScene, learnFloor, lessonDown, roomScene, swatch } from './scenes.js';
import { toolPicture } from './gear.js';
import { SPANISH } from './spanish.js';
import { CALLS, CHECKED, GEAR, GEAR_FROM, GUIDES, NEW_JERSEY, STOPS, TOOLS, WORDS } from './learn.js';
import { LESSONS, passed } from './record.js';
import { S, touch } from './state.js';
import { uid } from './store.js';
import { btn, card, foldAs, h, hero, icon, link, nav, note, s, stack, toast } from './ui.js';
import { patternsBody, points, viewLay, viewQuiz, viewTape } from './views-drills.js';

const from = (list) => foldAs('src', 'Where this comes from', null, false, h('ul', { class: 'src' }, list.map(([name, url]) => h('li', {}, link(url, name)))), note(`Read ${CHECKED}.`));

// What each lesson looks like on the Learn floor.
const LOOK = {
  'old-floor': 'vct', dust: 'tile', gym: 'sheet', lifting: 'hardwood', gear: 'laminate', prep: 'prep', 'carpet-tile': 'carpetTile', vct: 'vct', lvt: 'lvt', rolls: 'carpet', cove: 'tile',
  patterns: 'carpetTile', lay: 'laminate', tape: 'lvp', words: 'sheet', 'new-jersey': 'hardwood', spanish: 'tile',
};
const NAMES = { gear: 'Know the tools', patterns: 'Carpet tile patterns', lay: 'Lay the floor', tape: 'Read a tape', words: 'Words you will hear', 'new-jersey': 'Your pay and your rights', spanish: 'Spanish for the job' };
const nameOf = (id) => NAMES[id] || [...STOPS, ...GUIDES].find((x) => x.id === id).title;
const isIn = (id) => passed(S.skills, id);
const floorNow = () => LESSONS.map((id) => [LOOK[id], isIn(id)]);
const won = (id) => lessonDown(floorNow(), LESSONS.indexOf(id), nameOf(id), LESSONS.filter(isIn).length);
const art = (text) => h('div', { class: 'art type', 'aria-hidden': 'true' }, text);

export function viewLearn() {
  const done = LESSONS.filter(isIn).length, next = LESSONS.find((id) => !isIn(id)), all = done === LESSONS.length;
  const go = (id, picture, title, about) => h('a', { class: 'tap', href: `#/learn/${id}` }, picture, h('span', { class: 'grow' }, h('b', {}, title), h('span', { class: 'sub' }, about)), isIn(id) ? h('span', { class: 'in-mark' }, icon('check'), h('span', { class: 'sr' }, 'Done')) : icon('next'));
  return {
    title: 'Learn',
    body: [
      hero(all ? 'Floor\'s down' : `${done} of ${LESSONS.length} down`, all ? 'Every lesson is in. Come back and stay sharp.' : 'Pass a lesson and its tile goes down.', learnFloor(floorNow(), `Your Learn floor, ${done} of ${LESSONS.length} tiles down`)),
      h('h2', { class: 'sect' }, 'Stop and ask first'),
      stack(STOPS.map((x) => go(x.id, h('span', { class: 'art red' }, icon('stop')), x.title, x.about))),
      h('h2', { class: 'sect' }, 'How the job goes'),
      stack(go('gear', toolPicture('kicker', { class: 'art' }), 'Know the tools', `${TOOLS.length} your lead will ask for by name`), GUIDES.map((x) => go(x.id, swatch(LOOK[x.id], 2, 2), x.title, x.about))),
      h('h2', { class: 'sect' }, 'Practice'),
      stack(
        go('lay', swatch('laminate', 2, 2), 'Lay the floor', 'Get the order and the arrows right'),
        go('patterns', swatch('carpetTile', 2, 2, 3), 'Patterns', 'Quarter turn, ashlar, brick and more'),
        go('tape', h('span', { class: 'art type', 'aria-hidden': 'true' }, '3/16'), 'Read a tape', 'Down to sixteenths'),
        go('words', h('span', { class: 'art type', 'aria-hidden': 'true' }, 'Aa'), 'Words', `${WORDS.length} you will hear on the job`),
        go('spanish', h('span', { class: 'art type', 'aria-hidden': 'true' }, 'Ñ'), 'Spanish for the job', 'Tap one to hear it')),
      h('h2', { class: 'sect' }, 'Working in New Jersey'),
      stack(go('new-jersey', h('span', { class: 'art type', 'aria-hidden': 'true' }, 'NJ'), 'Your pay and your rights', 'Overtime, sick time, getting hurt, who to call')),
    ],
    action: next ? [btn(done ? 'Next lesson' : 'Start with the first one', () => nav.go(`#/learn/${next}`), 'main', 'next')] : null,
  };
}

const INTERFACE = [['Interface carpet tile installation instructions, 2021', 'https://www.interface.com/content/dam/interfaceinc/interface/technical/ams/installation-instructions/InstallationInstructions_GlasBac_2021.pdf']];
export function viewLesson(id, tab) {
  const stop = STOPS.find((x) => x.id === id), guide = GUIDES.find((x) => x.id === id);
  if (id === 'lay') return viewLay(won);
  if (id === 'tape') return viewTape(won);
  if (tab === 'quiz' && (LESSONS.includes(id) || id === 'spanish')) return viewQuiz(id, nameOf(id), LOOK[id], won);
  const v = id === 'gear' ? gearPage() : id === 'words' ? wordsPage() : id === 'spanish' ? spanishPage() : id === 'new-jersey' ? jerseyPage() : id === 'patterns' ? { title: 'Patterns', body: [...patternsBody(), from(INTERFACE)] } : stop ? stopPage(stop) : guide ? guidePage(guide) : null;
  if (!v) return viewLearn();
  return { back: '#/learn', nonav: true, ...v, action: [btn(isIn(id) ? 'Quiz me again' : 'Quiz me', () => nav.go(`#/learn/${id}/quiz`), 'main', 'check')] };
}

// The first part is open. The rest open with a tap, except what he must never do, which always shows.
const parts = (list, open = 0) => list.map(([t, l], i) => foldAs(t, t, null, i === open || t === 'Never', points(l, t === 'Never' ? 'never' : '')));
const stopPage = (x) => ({
  title: x.title, sec: 'stop',
  body: [h('section', { class: 'hero' }, h('div', { class: 'say' }, h('b', { class: 'mid' }, x.stop))), stack(parts(x.parts), from(x.from))],
});

const factTiles = (list) => h('ul', { class: 'facts' }, list.map(([big, about]) => h('li', {}, h('b', {}, big), h('span', {}, about))));

const guidePage = (x) => ({
  title: x.title,
  body: [
    hero(null, x.about, x.id === 'cove' ? coveScene() || coveArt('scene') : roomScene(LOOK[x.id], x.id === 'prep' ? 0 : 0.6)),
    factTiles(x.facts),
    note('One maker\'s numbers. The box, the job spec and your lead win over anything here.'),
    stack(foldAs('mine', 'Your part', null, true, points(x.mine)), x.lay && layCard(), parts(x.parts, -1), askCard(x), from(x.from))],
});

// The questions can go straight onto the job he is on.
function askCard(x) {
  const j = S.jobs.filter((y) => y.status !== 'done').sort((a, b) => (b.status === 'progress') - (a.status === 'progress') || b.updated - a.updated)[0];
  return foldAs('ask', 'Good questions to ask', null, false, points(x.ask), j && btn(`Put these on ${j.name || 'my job'}`, () => {
    const fresh = x.ask.filter((t) => !j.asks.some((a) => a.text === t));
    fresh.forEach((text) => j.asks.push({ id: uid(), text, done: false }));
    if (fresh.length) touch(j);
    toast(fresh.length ? `Added to ${j.name || 'the job'}` : 'They are already on it', 'Open it', () => nav.go(`#/job/${j.id}`));
  }, 'wide', 'plus'));
}

// A wall with cove base going up, corner first.
function coveArt(cls = 'art') {
  const piece = (x, w, up) => [s('rect', { x, y: 96 - up, width: w, height: 48, fill: '#14181c' }), s('path', { d: `M${x} ${144 - up}h${w}l5 9H${x - 5}z`, fill: '#2b3238' }), s('path', { d: `M${x} ${98 - up}h${w}`, stroke: '#6b767d', 'stroke-width': 3 })];
  return s('svg', { class: cls, viewBox: '0 0 390 190', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' },
    s('rect', { class: cls === 'scene' ? 'wall' : '', x: -800, y: -600, width: 2000, height: 744, fill: '#e8dfc8' }), s('rect', { x: -800, y: 144, width: 2000, height: 200, fill: '#8a5a36' }),
    s('path', { d: 'M-800 160H1200M-800 176H1200', stroke: '#4a2b16', 'stroke-width': 1.5 }), s('path', { d: 'M212 104H390M212 116H390M212 128H390', stroke: '#c9a24d', 'stroke-width': 4 }), piece(-400, 480, 0), piece(82, 126, 0), piece(262, 126, 34));
}

// The order tiles go down in, out from where the two chalk lines cross.
function layCard() {
  const order = [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [0, 2], [3, 0], [2, 1], [1, 2], [0, 3]], k = 44, x0 = 14, y0 = 190;
  return foldAs('order', 'The stair-step order', null, false, s('svg', { class: 'sketch lay', viewBox: '0 0 240 204', role: 'img', 'aria-label': 'Tiles numbered 1 to 10, stepping out from the corner where two chalk lines cross' },
    order.map(([x, y], i) => [s('rect', { class: i < 3 ? 'edge' : 'floor', x: x0 + x * k, y: y0 - (y + 1) * k, width: k, height: k }), s('text', { x: x0 + (x + 0.5) * k, y: y0 - (y + 0.5) * k + 7, 'font-size': 20, 'text-anchor': 'middle' }, String(i + 1))]),
    s('line', { class: 'seam', x1: 0, y1: y0, x2: 240, y2: y0 }), s('line', { class: 'seam', x1: x0, y1: 0, x2: x0, y2: 204 })),
  note('Blue dashes are the chalk lines. Each tile goes in where it can touch two others, so the rows stay straight.'), h('a', { class: 'btn wide', href: '#/learn/lay' }, icon('plus'), 'Practice it'));
}

/* ---------- the tools ---------- */

const gearPage = () => ({
  title: 'Know the tools',
  body: [
    GEAR.map(([title, list]) => [h('h2', { class: 'sect' }, title), stack(list.map(([id, name, use]) => h('div', { class: 'tap tool' }, toolPicture(id), h('span', { class: 'grow' }, h('b', {}, name), h('span', { class: 'sub' }, use)))))]),
    note('Crews have their own names for some of these. If you are not sure, ask before you walk to the truck.'),
    stack(from(GEAR_FROM)),
  ],
});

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

/* ---------- Spanish ---------- */

// The phone reads it out loud, a little slowly. It works with no signal when the phone has its own Spanish voice.
function sayIt(text) {
  const all = speechSynthesis.getVoices(), es = all.filter((v) => /^es/i.test(v.lang)), voice = es.find((v) => v.localService && /US|MX/i.test(v.lang)) || es.find((v) => v.localService) || es[0];
  if (all.length && !voice) { toast('This phone has no Spanish voice. Say it the way it is spelled out.'); return; }
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = voice?.lang || 'es-MX';
  u.rate = 0.85;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
const spanishPage = () => {
  const loud = 'speechSynthesis' in window, row = ([en, es, say]) => h(loud ? 'button' : 'div', loud ? { type: 'button', class: 'tap speak', onclick: () => sayIt(es) } : { class: 'tap speak' }, h('span', { class: 'grow' }, h('span', { class: 'sub' }, en), h('b', { lang: 'es' }, es), h('span', { class: 'sub' }, say)), loud && icon('sound'));
  return { title: 'Spanish for the job', body: [
    SPANISH.map(([title, list]) => [h('h2', { class: 'sect' }, title), stack(list.map(row))]),
    note('These are the polite forms. Words change from country to country, so ask your crew how they say it.')] };
};

/* ---------- New Jersey ---------- */

const NJ_FACTS = [['40 h', 'in a week, then it is time and a half'], ['1 h', 'of paid sick time for every 30 worked'], ['Right away', 'is when to tell your boss you got hurt'], ['6 years', 'to file a wage complaint, so keep your hours']];
const jerseyPage = () => ({
  title: 'Your pay and your rights',
  body: [
    factTiles(NJ_FACTS),
    note(`New Jersey rules, checked ${CHECKED}. Rules change, and a union contract can give you more. This is general information, not legal advice.`),
    stack(NEW_JERSEY.map(([title, list, sources]) => foldAs(title, title, null, false, points(list), h('ul', { class: 'src' }, sources.map(([name, url]) => h('li', {}, link(url, name))))))),
    h('h2', { class: 'sect' }, 'Who to call'),
    stack(CALLS.map(([why, who, tel]) => h('a', { class: 'tap', href: `tel:${tel.replace(/-/g, '')}` }, icon('phone'), h('span', { class: 'grow' }, h('b', {}, why), h('span', { class: 'sub' }, `${who}, ${tel}`))))),
  ],
});
