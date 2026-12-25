// Pickleball: set up a match, keep score, look back.

import { courtScene, matchWon } from './scenes.js';
import { newConfig, play, standings } from './pickle.js';
import { S, countChange, flush, save } from './state.js';
import { del, uid } from './store.js';
import { ask, btn, card, foldAs, h, hero, icon, live, nav, note, refresh, rows, seg, stack, toast } from './ui.js';

const teamName = (cfg, t) => {
  const p = cfg.names[t].map((x) => x.trim()).filter(Boolean).slice(0, cfg.mode === 'singles' ? 1 : 2);
  return p.join(' and ') || (cfg.mode === 'singles' ? `Player ${t + 1}` : `Team ${t + 1}`);
};
const player = (cfg, t, i) => cfg.names[t][i].trim() || `Player ${(cfg.mode === 'singles' ? t : i) + 1}`;
const plural = (cfg, t) => cfg.mode === 'doubles' && cfg.names[t].filter((x) => x.trim()).length !== 1; // Ana and Ben win, Ana wins
const score = (games) => games.map((g) => g.score.join('-')).join(', ');
const when = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const describe = (c) => `${c.mode === 'singles' ? 'Singles' : 'Doubles'}, ${c.scoring === 'rally' ? 'rally' : 'side-out'} to ${c.to}${c.bestOf > 1 ? `, best of ${c.bestOf}` : ''}`;
const shownGames = (r) => (r.winner === null && (r.score.some(Boolean) || !r.games.length) ? [...r.games, { score: r.score }] : r.games);

// Both teams, one line each, with a column for every game. The winner is in bold with a check.
const board = (cfg, r) => h('span', { class: 'sheetrows' }, [0, 1].map((t) => h('span', { class: r.winner === t ? 'won' : '' }, h('i', { class: `dot t${t}` }), h('b', {}, teamName(cfg, t), r.winner === t && icon('check')), h('span', { class: 'games' }, shownGames(r).map((g) => h('em', { class: g.score[t] > g.score[1 - t] ? 'top' : '' }, String(g.score[t])))))));

/* ---------- matches so far ---------- */

let draft, showAll = false;
export function viewPickle() {
  const done = S.matches.slice().sort((a, b) => b.date - a.date), { cfg, events } = S.live;
  const st = cfg && play(cfg, events), table = standings(S.matches), list = showAll ? done : done.slice(0, 6);
  return {
    title: 'Pickleball',
    body: [
      hero(cfg ? st.score.join('-') : done.length ? `${done.length} played` : 'Game on', cfg ? `${teamName(cfg, 0)} against ${teamName(cfg, 1)}` : done.length ? null : 'Tap who won each rally. The app keeps the score.', courtScene(), cfg ? 'figure' : ''),
      stack(h('a', { class: 'tap', href: '#/pickleball/night' }, icon('people'), h('span', { class: 'grow' }, h('b', {}, 'Round robin'), h('span', { class: 'sub' }, S.night.rounds.length ? `Round ${S.night.rounds.length} is on` : 'For a group, with new partners every game')), icon('next'))),
      done.length > 0 && [h('h2', { class: 'sect' }, 'Matches'),
        stack(list.map((m) => { const r = play(m.cfg, m.events); return h('a', { class: 'tap match', href: `#/pickleball/match/${m.id}` }, h('span', { class: 'grow' }, h('span', { class: 'sub' }, `${when(m.date)}${r.winner === null ? ', ended early' : ''}`), board(m.cfg, r))); }),
          done.length > list.length && h('button', { type: 'button', class: 'tap', onclick: () => { showAll = true; nav.render(); } }, h('span', { class: 'grow' }, h('b', {}, `Show all ${done.length}`)), icon('plus')))],
      !done.length && !cfg && h('div', { class: 'empty' }, h('b', {}, 'No matches yet'), 'Finished matches land here, with wins and losses for every name.'),
      table.length > 1 && [h('h2', { class: 'sect' }, 'Wins and losses'), card(null, h('table', { class: 'stand' }, h('tr', {}, h('th', {}, 'Player'), h('th', {}, 'Won'), h('th', {}, 'Lost')), table.slice(0, 12).map((p) => h('tr', {}, h('td', {}, p.name), h('td', {}, String(p.won)), h('td', {}, String(p.lost))))))],
    ],
    action: [btn(cfg ? (st.winner === null ? 'Back to the match' : 'Finish and save') : 'New match', () => nav.go(cfg ? '#/pickleball/play' : '#/pickleball/new'), 'main', cfg ? 'next' : 'plus')],
  };
}

export function viewMatch(id) {
  const m = S.matches.find((x) => x.id === id);
  if (!m) return viewPickle();
  const r = play(m.cfg, m.events);
  return {
    title: when(m.date), back: '#/pickleball', nonav: true,
    menu: ['This match', [['Delete match', 'trash', async () => { if (await ask('Delete this match?', 'This cannot be undone.', 'Delete match')) { S.matches = S.matches.filter((x) => x !== m); await del('matches', m.id); countChange(); nav.go('#/pickleball'); } }, 'danger']]],
    body: [
      h('section', { class: 'hero calc' }, h('div', { class: 'say' }, h('b', { class: 'mid' }, r.winner === null ? 'Ended early' : `${teamName(m.cfg, r.winner)} won`), h('span', {}, score(shownGames(r))))),
      card(null, board(m.cfg, r)),
      card(null, rows([['Rules', describe(m.cfg)], ['Rallies', String(m.events.filter((e) => e.k === 'r').length)]])),
    ],
    action: [btn('Play again', () => { draft = structuredClone(m.cfg); nav.go('#/pickleball/new'); }, 'main', 'undo')],
  };
}

/* ---------- a new match ---------- */

export function viewPickleNew() {
  const last = S.live.last || S.matches.slice().sort((a, b) => b.date - a.date)[0]?.cfg;
  draft ||= newConfig(last ? structuredClone(last) : {});
  const d = draft, set = (k) => (v) => { d[k] = v; nav.render(); }, dbl = d.mode === 'doubles';
  const box = (t, i, label) => h('input', { 'aria-label': `${dbl ? `Team ${t + 1}` : `Player ${t + 1}`}, ${label.toLowerCase()}`, placeholder: label, autocapitalize: 'words', autocomplete: 'off', maxlength: 30, enterkeyhint: 'done', value: d.names[t][i], oninput: (e) => { d.names[t][i] = e.target.value; refresh(); }, onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } });
  const slots = dbl ? [[0, 0], [0, 1], [1, 0], [1, 1]] : [[0, 0], [1, 0]], open = slots.find(([t, i]) => !d.names[t][i].trim()), used = slots.map(([t, i]) => d.names[t][i].trim().toLowerCase());
  const known = standings(S.matches).map((p) => p.name).filter((x) => !used.includes(x.toLowerCase())).slice(0, 12);
  return {
    title: 'New match', back: '#/pickleball', nonav: true,
    body: [
      seg('', [['singles', 'Singles'], ['doubles', 'Doubles']], d.mode, set('mode')),
      card(null, [0, 1].map((t) => h('div', { class: 'part' }, h('h2', { class: 'h team' }, h('i', { class: `dot t${t}` }), dbl ? `Team ${t + 1}` : `Player ${t + 1}`), h('div', { class: dbl ? 'two' : '' }, box(t, 0, dbl ? 'Starts serving' : 'Name'), dbl && box(t, 1, 'Partner')))),
        open && known.length > 0 && h('div', { class: 'chips scroll', role: 'group', 'aria-label': 'Fill in a name' }, known.map((x) => h('button', { type: 'button', class: 'chip', onclick: () => { d.names[open[0]][open[1]] = x; nav.render(); } }, `+ ${x}`))),
        slots.some(([t, i]) => d.names[t][i].trim()) && h('div', { class: 'row links' }, btn('Clear the names', () => { d.names = [['', ''], ['', '']]; nav.render(); }, 'link'))),
      card(null, live(() => seg('Who serves first?', [[0, teamName(d, 0)], [1, teamName(d, 1)]], d.first, set('first')))),
      stack(foldAs('rules', 'Rules', describe(d), false,
        seg('Scoring', [['sideout', 'Side-out'], ['rally', 'Rally']], d.scoring, set('scoring')),
        note(d.scoring === 'rally' ? 'Every rally scores a point for whoever wins it. One server per side.' : 'Only the serving side scores. This is the standard way.'),
        seg('Play to', [[7, '7'], [11, '11'], [15, '15'], [21, '21']], d.to, set('to')),
        seg('Match', [[1, 'One game'], [3, 'Best of 3'], [5, 'Best of 5']], d.bestOf, set('bestOf')))),
      dbl && note('Whoever starts serving begins on the right side, the one on your right hand as you face the net.'),
    ],
    action: [btn('Start match', async () => {
      if (S.live.cfg && !(await ask('Replace the match in progress?', 'Its score will be lost.', 'Start new match'))) return;
      Object.assign(S.live, { cfg: structuredClone(d), events: [], started: Date.now(), last: structuredClone(d) });
      draft = undefined;
      save('meta', S.live);
      nav.swap('#/pickleball/play');
    }, 'main', 'ball')],
  };
}

// The screen stays on while a match is being scored or a timer is running on the Timers screen.
let wake, asking = false;
export const needsScreen = () => location.hash === '#/pickleball/play' || (location.hash === '#/tools/timers' && S.timers.list.some((x) => !x.rang));
export async function stayAwake() {
  if (asking || (wake && !wake.released)) return;
  asking = true;
  try { wake = await navigator.wakeLock?.request('screen'); } catch { /* not allowed right now, so the screen dims as usual */ }
  asking = false;
  if (!needsScreen()) letSleep(); // he left while it was asking
}
export function letSleep() { wake?.release().catch(() => {}); wake = undefined; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && needsScreen()) stayAwake(); });

/* ---------- keeping score ---------- */

let bump = null; // the team whose number just went up, so it can hop once
export function viewPicklePlay() {
  const L = S.live;
  if (!L.cfg) return viewPickle();
  stayAwake();
  const { cfg } = L, st = play(cfg, L.events), over = st.winner !== null, dbl = cfg.mode === 'doubles', two = dbl && cfg.scoring === 'sideout', sides = L.flip ? [1, 0] : [0, 1];
  const hop = bump;
  bump = null;
  const add = (e) => {
    L.events.push(e);
    save('meta', L);
    flush(); // every point right away
    const now = play(cfg, L.events);
    if (e.k === 'r') bump = now.score[e.w] > st.score[e.w] ? e.w : null;
    navigator.vibrate?.(now.winner !== null ? [40, 60, 120] : 15);
    nav.render();
    if (now.winner !== null) { scrollTo(0, 0); matchWon(teamName(cfg, now.winner), score(now.games)).then(() => { if (location.hash === '#/pickleball/play') nav.render(); }); } // drawn again so the confetti falls after the film
  };
  const undo = () => { L.events.pop(); save('meta', L); nav.render(); };
  const finish = async (keep) => {
    if (L.cfg !== cfg) return; // a second tap on Save
    if (!keep && !(await ask('Throw this match away?', 'It will not be saved to your history.', 'Throw away'))) return;
    if (keep) { const m = { id: uid(), date: L.started || Date.now(), cfg, events: L.events }; S.matches.push(m); save('matches', m); countChange(); }
    Object.assign(L, { cfg: null, events: [] });
    save('meta', L);
    flush();
    nav.go('#/pickleball');
    if (keep) toast('Match saved');
  };
  const swaps = st.canSwap && dbl ? [0, 1].map((t) => [`Swap ${player(cfg, t, 0)} and ${player(cfg, t, 1)}`, 'swap', () => add({ k: 's', t })]) : [];
  const menu = ['This match', [...swaps, !over && ['Flip the screen, left and right', 'convert', () => { L.flip = !L.flip; save('meta', L); nav.render(); }],
    !over && ['End it now and save', 'check', async () => { if (!st.score.some(Boolean) && !st.games.length) toast('No points yet. Throw it away instead.'); else if (await ask('End the match now?', 'It is saved to your history with the score as it stands.', 'End and save', false)) finish(true); }],
    ['Throw it away', 'trash', () => finish(false), 'danger']]];
  const frame = { back: '#/pickleball', nonav: true, sec: 'play', menu };
  if (over) return { ...frame, title: 'Match over', body: finishBody(cfg, st, L, undo), action: [btn('Save match', () => finish(true), 'main', 'check')] };

  const newGame = st.games.length > 0 && st.canSwap, before = newGame && st.games.at(-1);
  const say = !L.events.some((e) => e.k === 'r') ? 'Tap the side that won the rally' : newGame ? `Game to ${teamName(cfg, before.winner)}, ${Math.max(...before.score)}-${Math.min(...before.score)}. Change ends.` : st.notice;
  const side = (t) => {
    const on = t === st.serving;
    return h('button', { type: 'button', class: `side t${t} ${on ? 'on' : ''}`, 'aria-label': `${teamName(cfg, t)}, ${st.score[t]}${on ? `, serving${two ? `, server ${st.no}` : ''}` : ''}. Tap when they win the rally.`, onclick: () => add({ k: 'r', w: t }) },
      h('span', { class: 'who' }, teamName(cfg, t), cfg.bestOf > 1 && h('span', { class: 'won' }, Array.from({ length: Math.floor(cfg.bestOf / 2) + 1 }, (_, i) => h('i', { class: i < st.wins[t] ? 'on' : '' })))),
      h('span', { class: `score ${hop === t ? 'hop' : ''}` }, String(st.score[t])),
      h('span', { class: 'serving' }, on ? [icon('ball'), h('span', {}, two ? `Server ${st.no}` : 'Serving')] : ''));
  };
  // The court from above. Facing the net, the left team's right-hand box is the lower one and the right team's is the upper one.
  const spot = (t, sd) => {
    const hit = sd === st.side, serves = hit && t === st.serving, takes = hit && t !== st.serving;
    const name = dbl ? player(cfg, t, sd === 'right' ? st.right[t] : 1 - st.right[t]) : hit ? player(cfg, t, 0) : '';
    return h('div', { class: `box ${serves ? 'serve' : takes ? 'take' : ''}` }, h('b', { class: name.length > 9 ? 'long' : '' }, name), (serves || takes) && h('small', {}, serves ? 'serves' : 'receives'));
  };
  const [a, b] = sides;
  return {
    ...frame, title: cfg.bestOf > 1 ? `Game ${st.game}` : 'Match', sub: describe(cfg),
    body: [
      h('div', { class: 'callout' }, h('p', { class: 'notice', role: 'status' }, say), h('p', { class: 'call', 'aria-label': `Score to call: ${st.call.join(', ')}` }, h('small', {}, 'Call'), st.call.join('-'))),
      h('div', { class: 'sides' }, sides.map(side)),
      h('div', { class: 'court', role: 'img', 'aria-label': `${player(cfg, st.serving, st.server)} serves from the ${st.side} side` },
        h('div', { class: `half t${a}` }, spot(a, 'left'), spot(a, 'right')), h('div', { class: `kitchen t${a}` }), h('div', { class: 'net' }), h('div', { class: `kitchen t${b}` }), h('div', { class: `half t${b}` }, spot(b, 'right'), spot(b, 'left'))),
    ],
    action: [h('button', { type: 'button', class: 'btn', disabled: !L.events.length, onclick: undo }, icon('undo'), 'Undo')],
  };
}

// The end of the match: who won, every game, and a little confetti.
function finishBody(cfg, st, L, undo) {
  const bits = Array.from({ length: 26 }, (_, i) => { const e = h('i'); e.style.left = `${(i * 37) % 100}%`; e.style.animationDelay = `${((i * 53) % 90) / 100}s`; e.style.animationDuration = `${2.1 + ((i * 29) % 14) / 10}s`; return e; });
  return [
    h('div', { class: 'bits', 'aria-hidden': 'true' }, bits),
    h('section', { class: `victory t${st.winner}` }, h('span', { class: 'cup' }, icon('star')), h('h2', {}, teamName(cfg, st.winner)), h('p', {}, plural(cfg, st.winner) ? 'win the match' : 'wins the match'), h('div', { class: 'final' }, score(st.games))),
    card(null, board(cfg, st), note(`${describe(cfg)}. ${L.events.filter((e) => e.k === 'r').length} rallies.`)),
    btn('Undo the last rally', undo, 'quiet wide', 'undo'),
  ];
}
