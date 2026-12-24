// Pickleball: set up a match, keep score, look back.

import { courtScene, matchWon } from './scenes.js';
import { newConfig, play, standings } from './pickle.js';
import { S, countChange, flush, save } from './state.js';
import { del, uid } from './store.js';
import { ask, btn, card, h, hero, icon, live, nav, note, refresh, seg, toast } from './ui.js';

const teamName = (cfg, t) => {
  const p = cfg.names[t].map((x) => x.trim()).filter(Boolean).slice(0, cfg.mode === 'singles' ? 1 : 2);
  return p.join(' and ') || (cfg.mode === 'singles' ? `Player ${t + 1}` : `Team ${t + 1}`);
};
const player = (cfg, t, i) => cfg.names[t][i].trim() || (cfg.mode === 'singles' ? `Player ${t + 1}` : `Team ${t + 1}, player ${i + 1}`);
const score = (games) => games.map((g) => g.score.join('-')).join(', ');
const when = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const describe = (c) => `${c.mode === 'singles' ? 'Singles' : 'Doubles'}, ${c.scoring === 'rally' ? 'rally' : 'side-out'} to ${c.to}${c.bestOf > 1 ? `, best of ${c.bestOf}` : ''}`;
let draft;

export function viewPickle() {
  const done = S.matches.slice().sort((a, b) => b.date - a.date);
  const { cfg, events } = S.live;
  const st = cfg && play(cfg, events), table = standings(S.matches);
  return {
    title: 'Pickleball',
    body: [
      hero(cfg ? st.score.join('-') : done.length ? `${done.length} played` : 'Game on', cfg ? `${teamName(cfg, 0)} against ${teamName(cfg, 1)}, still going` : 'Tap who won each rally. The app keeps the score, the server and the sides straight.', courtScene(), cfg ? 'figure' : ''),
      cfg && h('a', { class: 'tap', href: '#/pickleball/play' }, icon('ball'), h('span', { class: 'grow' }, h('b', {}, 'Match in progress'), h('span', { class: 'sub' }, `${teamName(cfg, 0)} against ${teamName(cfg, 1)}`)), h('span', { class: 'big' }, st.score.join('-'), h('small', {}, `game ${st.game}`))),
      !done.length && !cfg && h('div', { class: 'empty' }, h('b', {}, 'No matches yet'), 'Finished matches land here, with wins and losses for every name.'),
      table.length > 1 && [h('h2', { class: 'sect' }, 'Standings'), card(null, h('table', { class: 'stand' }, h('tr', {}, h('th', {}, 'Player'), h('th', {}, 'Won'), h('th', {}, 'Lost')), table.slice(0, 12).map((p) => h('tr', {}, h('td', {}, p.name), h('td', {}, String(p.won)), h('td', {}, String(p.lost))))))],
      done.length > 0 && h('h2', { class: 'sect' }, 'Match history', h('small', {}, `${done.length} played`)),
      h('div', { class: 'stack' }, done.map((m) => { const r = play(m.cfg, m.events); return h('a', { class: 'tap', href: `#/pickleball/match/${m.id}` },
        h('span', { class: 'grow' }, h('b', {}, r.winner === null ? `${teamName(m.cfg, 0)} against ${teamName(m.cfg, 1)}` : `${teamName(m.cfg, r.winner)} beat ${teamName(m.cfg, 1 - r.winner)}`), h('span', { class: 'sub' }, `${when(m.date)}. ${describe(m.cfg)}`)),
        h('span', { class: 'big' }, score(r.games.length ? r.games : [{ score: r.score }]))); })),
    ],
    action: [btn(cfg ? 'Resume match' : 'New match', () => nav.go(cfg ? '#/pickleball/play' : '#/pickleball/new'), 'main', cfg ? 'next' : 'plus')],
  };
}

export function viewPickleNew() {
  const last = S.live.last || S.matches.slice().sort((a, b) => b.date - a.date)[0]?.cfg;
  draft ||= newConfig(last ? structuredClone(last) : {});
  const d = draft, set = (k) => (v) => { d[k] = v; nav.render(); };
  const box = (t, i, label) => h('input', { 'aria-label': label, placeholder: label, autocapitalize: 'words', autocomplete: 'off', maxlength: 30, enterkeyhint: 'done', value: d.names[t][i], oninput: (e) => { d.names[t][i] = e.target.value; refresh(); }, onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } });
  const dbl = d.mode === 'doubles';
  return {
    title: 'New match', back: '#/pickleball',
    body: [
      card(null, seg('Players', [['singles', 'Singles'], ['doubles', 'Doubles']], d.mode, set('mode')),
        seg('Scoring', [['sideout', 'Side-out'], ['rally', 'Rally']], d.scoring, set('scoring')),
        note(d.scoring === 'rally' ? 'Every rally scores a point for whoever wins it. One server per side.' : 'Only the serving side scores. This is the standard way.'),
        seg('Play to', [[7, '7'], [11, '11'], [15, '15'], [21, '21']], d.to, set('to')),
        seg('Match', [[1, 'One game'], [3, 'Best of 3'], [5, 'Best of 5']], d.bestOf, set('bestOf'))),
      ...[0, 1].map((t) => card(dbl ? `Team ${t + 1}` : `Player ${t + 1}`, box(t, 0, dbl ? 'Starting server' : 'Name'), dbl && box(t, 1, 'Partner'))),
      dbl && note('The starting server begins on the right side, the one on your right hand as you face the net.'),
      card(null, live(() => seg('Who serves first?', [[0, teamName(d, 0)], [1, teamName(d, 1)]], d.first, set('first')))),
    ],
    action: [btn('Start match', async () => {
      if (S.live.cfg && !(await ask('Replace the match in progress?', 'Its score will be lost.', 'Start new match'))) return;
      Object.assign(S.live, { cfg: structuredClone(d), events: [], started: Date.now(), last: structuredClone(d) });
      draft = undefined;
      save('meta', S.live);
      nav.go('#/pickleball/play');
    }, 'main')],
  };
}

let wake;
export async function stayAwake() {
  try { wake = await navigator.wakeLock?.request('screen'); } catch { /* not allowed right now, so the screen dims as usual */ }
}
export function letSleep() { wake?.release().catch(() => {}); wake = undefined; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && location.hash === '#/pickleball/play') stayAwake(); });

export function viewPicklePlay() {
  const L = S.live;
  if (!L.cfg) return viewPickle();
  if (!wake || wake.released) stayAwake();
  const { cfg } = L, st = play(cfg, L.events), over = st.winner !== null, dbl = cfg.mode === 'doubles';
  const add = (e) => { L.events.push(e); save('meta', L); navigator.vibrate?.(15); nav.render(); };
  const undo = () => { L.events.pop(); save('meta', L); nav.render(); };

  // Ends are drawn as if he is standing behind the near one, so the far side is mirrored.
  const end = (t, far) => {
    const cells = ['left', 'right'].map((sd) => {
      const who = !dbl ? 0 : sd === 'right' ? st.right[t] : 1 - st.right[t];
      const serving = !over && t === st.serving && sd === st.side, receiving = !over && t !== st.serving && sd === st.side;
      return h('div', { class: `box ${serving ? 'serve' : ''}` }, (dbl || serving || receiving) && h('span', {}, player(cfg, t, who)), (serving || receiving) && h('small', {}, serving ? (st.call.length === 3 ? `Serving, server ${st.no}` : 'Serving') : 'Receiving'));
    });
    return h('div', { class: `end t${t}` }, far ? cells.reverse() : cells);
  };
  const near = st.ends;
  const finish = async (keep) => {
    if (L.cfg !== cfg) return; // a second tap on Save
    if (!keep && !(await ask('Throw this match away?', 'It will not be saved to your history.', 'Throw away'))) return;
    if (keep) { const m = { id: uid(), date: L.started || Date.now(), cfg, events: L.events }; S.matches.push(m); save('matches', m); countChange(); }
    Object.assign(L, { cfg: null, events: [] });
    save('meta', L);
    flush();
    if (keep && st.winner !== null) await matchWon(teamName(cfg, st.winner), score(st.games));
    nav.go('#/pickleball');
    if (keep) toast('Match saved');
  };
  return {
    title: cfg.bestOf > 1 ? `Game ${st.game}` : 'Match', sub: cfg.bestOf > 1 ? `Games won: ${st.wins.join('-')}` : '', back: '#/pickleball', nonav: true,
    body: [
      h('section', { class: 'hero' }, h('p', { class: 'notice', role: 'status' }, over ? `${teamName(cfg, st.winner)} won` : st.notice || (dbl && cfg.scoring === 'sideout' ? 'Call it: zero, zero, two' : 'Call it: zero, zero')),
      h('div', { class: 'call', 'aria-label': over ? 'Final score' : 'Score to call' }, over ? h('span', { class: st.games.length > 1 ? 'many' : '' }, score(st.games)) : st.call.join('-'))),
      !over && h('div', { class: 'court' }, end(1 - near, true), h('div', { class: 'net' }), end(near, false)),
      st.canSwap && dbl && h('div', { class: 'two' }, [0, 1].map((t) => btn(`Swap ${teamName(cfg, t)}`, () => add({ k: 's', t }), 'quiet', 'swap'))),
      st.games.length > 0 && !over && note(`Finished games: ${score(st.games)}`),
      note(`Blue is ${teamName(cfg, 0)}. ${over ? '' : 'The lime box is serving. '}${describe(cfg)}.`),
      over ? btn('Throw away', () => finish(false), 'quiet wide') : btn('End match early', async () => { if (st.score.some(Boolean) || st.games.length) { if (await ask('End the match now?', 'It is saved to your history with the score as it stands.', 'End and save', false)) finish(true); } else finish(false); }, 'quiet wide'),
    ],
    action: over ? [btn('Undo', undo, 'quiet', 'undo'), btn('Save match', () => finish(true), 'main', 'check')]
      : [h('div', { class: 'stack' }, h('div', { class: 'two' }, [0, 1].map((t) => h('button', { type: 'button', class: `win w${t}`, onclick: () => add({ k: 'r', w: t }) }, h('b', {}, String(st.score[t])), `${teamName(cfg, t)} won the rally`))),
        btn('Undo last rally', undo, 'quiet wide', 'undo'))],
  };
}

export function viewMatch(id) {
  const m = S.matches.find((x) => x.id === id);
  if (!m) return viewPickle();
  const r = play(m.cfg, m.events), games = r.winner === null && r.score.some(Boolean) ? [...r.games, { score: r.score }] : r.games;
  return {
    title: when(m.date), back: '#/pickleball',
    body: [
      card(r.winner === null ? 'Ended early' : `${teamName(m.cfg, r.winner)} won`, h('dl', { class: 'res' }, [0, 1].map((t) => h('div', { class: r.winner === t ? 'key' : '' }, h('dt', {}, teamName(m.cfg, t)), h('dd', {}, games.map((g) => g.score[t]).join('  ')))))),
      note(`${describe(m.cfg)}. ${m.events.filter((e) => e.k === 'r').length} rallies.`),
      btn('Delete match', async () => { if (await ask('Delete this match?', 'This cannot be undone.', 'Delete match')) { S.matches = S.matches.filter((x) => x !== m); await del('matches', m.id); countChange(); nav.go('#/pickleball'); } }, 'bad wide', 'trash'),
    ],
    action: [btn('Play again', () => { draft = structuredClone(m.cfg); nav.go('#/pickleball/new'); }, 'main')],
  };
}
