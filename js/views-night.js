// Pickleball round robin: 4 to 12 people, a new partner each round, and who is winning.

import { nextRound, nightTable, standings } from './pickle.js';
import { S, countChange, save } from './state.js';
import { ask, btn, card, foldAs, h, iconBtn, live, nav, note, refresh, seg, stack, toast } from './ui.js';

const MOST = 12;
const keep = () => { save('meta', S.night); countChange(); };
const both = (team) => team.join(' and ');

export function viewNight(sub) {
  const N = S.night;
  return !N.rounds.length || sub === 'players' ? players(N) : round(N);
}

/* ---------- who is playing ---------- */

let typed = '';
function players(N) {
  const going = N.rounds.length > 0, on = (x) => N.names.some((y) => y.toLowerCase() === x.toLowerCase());
  const add = (raw) => {
    const x = raw.trim().slice(0, 30);
    if (!x) return;
    if (on(x)) { toast(`${x} is already in. Add a last initial.`); return; }
    if (N.names.length >= MOST) { toast(`${MOST} is the most it can do.`); return; }
    N.names.push(x); typed = ''; keep(); nav.render();
    document.getElementById('night-name')?.focus();
  };
  const known = standings(S.matches).map((p) => p.name).filter((x) => !on(x)).slice(0, 12), most = Math.floor(N.names.length / 4);
  return {
    title: going ? 'Players' : 'Round robin', back: going ? '#/pickleball/night' : '#/pickleball', nonav: true,
    body: [
      !going && h('section', { class: 'hero calc' }, h('div', { class: 'say' }, h('b', { class: 'mid' }, 'A new partner every game'), h('span', {}, 'For 4 to 12 people. It works out who plays, who sits and who is winning.'))),
      card('Who is playing?',
        h('div', { class: 'row' }, h('input', { id: 'night-name', class: 'grow', placeholder: 'Name', 'aria-label': 'Name', autocapitalize: 'words', autocomplete: 'off', maxlength: 30, enterkeyhint: 'enter', value: typed, oninput: (e) => { typed = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); add(e.target.value); } } }), btn('Add', () => add(typed), '', 'plus')),
        known.length > 0 && N.names.length < MOST && h('div', { class: 'chips scroll', role: 'group', 'aria-label': 'People you have played' }, known.map((x) => h('button', { type: 'button', class: 'chip', onclick: () => add(x) }, `+ ${x}`)))),
      N.names.length > 0 && stack(N.names.map((x, i) => h('div', { class: 'tap' }, h('b', { class: 'grow' }, x), iconBtn('trash', `Take ${x} off the list`, () => { N.names.splice(i, 1); keep(); nav.render(); }, 'del')))),
      most > 1 && card(null, seg('How many courts?', Array.from({ length: most }, (_, i) => [i + 1, String(i + 1)]), Math.min(N.courts, most), (v) => { N.courts = v; keep(); nav.render(); })),
      going && note('Someone who comes late plays in the next round. If you take someone off, their games still count.'),
    ],
    action: [btn(going ? 'Done' : N.names.length < 4 ? `Add ${4 - N.names.length} more` : 'Make round 1', () => {
      if (typed.trim()) { add(typed); return; }
      if (N.names.length < 4) { toast('It takes at least 4 people.'); document.getElementById('night-name')?.focus(); return; }
      if (!going) { dealt = Date.now(); N.rounds.push(nextRound(N.names, [], N.courts)); keep(); nav.render(); scrollTo(0, 0); } else nav.go('#/pickleball/night');
    }, 'main', going ? 'check' : 'ball')],
  };
}

/* ---------- a round ---------- */

let dealt = 0; // a double tap makes one round
const box = (g, t) => h('input', { class: 'pts-box', type: 'text', inputmode: 'numeric', maxlength: 2, 'aria-label': `Points for ${both(g.t[t])}`, placeholder: '\u2013', value: g.s[t], oninput: (e) => { g.s[t] = e.target.value.replace(/\D/g, ''); if (e.target.value !== g.s[t]) e.target.value = g.s[t]; keep(); refresh(); } });
const half = (g) => (g.s[0] === '') !== (g.s[1] === '');
const lines = (g) => [[0, 1].map((t) => h('label', { class: 'pts-row' }, h('i', { class: `dot t${t}` }), h('b', { class: 'grow' }, both(g.t[t])), box(g, t))), live(() => half(g) && note('Type both scores, even a 0.'))];

function round(N) {
  const now = N.rounds.at(-1), no = N.rounds.length, gone = N.rounds.slice(0, -1);
  const more = () => {
    if (N.names.length < 4) { toast('It takes at least 4 people.', 'Players', () => nav.go('#/pickleball/night/players')); return; }
    if (Date.now() - dealt < 800) return;
    dealt = Date.now();
    N.rounds.push(nextRound(N.names, N.rounds, N.courts)); keep(); nav.render(); scrollTo(0, 0);
  };
  return {
    title: 'Round robin', back: '#/pickleball', nonav: true,
    menu: ['Round robin', [['Add or take off players', 'people', () => nav.go('#/pickleball/night/players')],
      no > 1 && [`Undo round ${no}`, 'undo', async () => { if (await ask(`Undo round ${no}?`, 'Its scores are lost.', 'Undo it')) { N.rounds.pop(); keep(); nav.render(); } }],
      ['Start over', 'trash', async () => { if (await ask('Start over?', 'The rounds and scores are cleared. The names stay.', 'Start over')) { N.rounds = []; keep(); nav.render(); scrollTo(0, 0); } }, 'danger']]],
    body: [
      h('section', { class: 'hero calc' }, h('div', { class: 'say' }, h('b', { class: 'figure' }, `Round ${no}`), h('span', {}, now.sit.length ? `${both(now.sit)} ${now.sit.length > 1 ? 'sit' : 'sits'} this one out` : 'Everyone plays'))),
      now.games.map((g, i) => card(now.games.length > 1 ? `Court ${i + 1}` : 'The score', lines(g))),
      card('Who is winning', live(() => h('table', { class: 'stand four' }, h('tr', {}, h('th', {}, 'Player'), h('th', {}, 'Won'), h('th', {}, 'Lost'), h('th', {}, 'Points')), nightTable(N.names, N.rounds).map((p) => h('tr', {}, h('td', {}, p.name), h('td', {}, String(p.won)), h('td', {}, String(p.lost)), h('td', {}, p.diff > 0 ? `+${p.diff}` : String(p.diff).replace('-', '\u2212')))))), note('Points is how far ahead or behind you are, all games together.')),
      gone.length > 0 && stack(gone.map((r, i) => foldAs(`round${i + 1}`, `Round ${i + 1}`, live(() => r.games.map((g) => (g.s.every((x) => x !== '') ? g.s.join('-') : 'no score')).join(', '), 'span'), false, r.games.map((g) => h('div', { class: 'part' }, lines(g))))).reverse()),
    ],
    action: [btn('Next round', more, 'main', 'next')],
  };
}
