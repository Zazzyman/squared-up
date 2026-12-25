// Pickleball scoring, from the 2027 USA Pickleball Official Rulebook.
// The match is a list of events, and the current state is always worked out from that list,
// so Undo can never leave the score and the server out of step.
//   { k: 'r', w: 0|1 }  team w won the rally
//   { k: 's', t: 0|1 }  team t swaps its starting server before the first rally of a game

export const END_CHANGE = { 7: 4, 11: 6, 15: 8, 21: 11 }; // Rules 21.B.1 to 21.B.3, 15.C.2.d

export function newConfig(o = {}) {
  return { mode: 'doubles', scoring: 'sideout', to: 11, bestOf: 1, first: 0, names: [['', ''], ['', '']], ...o };
}

const other = (t) => 1 - t;
const need = (cfg) => Math.floor(cfg.bestOf / 2) + 1;

function startGame(cfg, index, wins) {
  const serving = index % 2 === 0 ? cfg.first : other(cfg.first); // 21.F.2: initial service changes each game
  return {
    index, score: [0, 0], serving,
    starter: [0, 0],
    server: 0,
    no: cfg.mode === 'doubles' && cfg.scoring === 'sideout' ? 2 : 1, // 5.B.2: the first server starts as second server
    rallies: 0, endsChanged: false,
    deciding: cfg.bestOf === 1 || (wins[0] === need(cfg) - 1 && wins[1] === need(cfg) - 1),
  };
}

// 5.B.3: the starting server is on the right when the team's score is even, on the left when odd.
const onRight = (g, t) => (g.score[t] % 2 === 0 ? g.starter[t] : other(g.starter[t]));

export function play(cfg, events) {
  const wins = [0, 0], games = [];
  let g = startGame(cfg, 0, wins);
  let ends = 0; // 0 = team A at the near end
  let notice = '', winner = null;

  for (const e of events) {
    if (winner !== null) break;
    if (e.k === 's') {
      if (g.rallies === 0) {
        g.starter[e.t] = other(g.starter[e.t]);
        if (g.serving === e.t) g.server = g.starter[e.t];
      }
      continue;
    }
    const w = e.w;
    notice = '';
    g.rallies++;
    const servingWon = w === g.serving;
    if (servingWon || cfg.scoring === 'rally') g.score[w]++; // 4.A, or 14.A.2 for rally scoring
    if (servingWon) {
      notice = 'Point';
    } else if (cfg.mode === 'doubles' && cfg.scoring === 'sideout' && g.no === 1) {
      g.no = 2; g.server = other(g.server); // 5.B.5
      notice = 'Second server';
    } else {
      g.serving = w; g.no = 1; // 5.A.3, 5.B.6, 14.A.5
      g.server = cfg.mode === 'doubles' ? onRight(g, w) : 0; // 5.B.2
      notice = 'Side out';
    }

    const lead = Math.max(...g.score), diff = Math.abs(g.score[0] - g.score[1]);
    if (lead >= cfg.to && diff >= 2) {
      const gw = g.score[0] > g.score[1] ? 0 : 1;
      wins[gw]++;
      games.push({ score: [...g.score], winner: gw });
      if (wins[gw] === need(cfg)) { winner = gw; notice = 'Match'; break; }
      ends = other(ends); // 21.F.2
      g = startGame(cfg, g.index + 1, wins);
      notice = 'New game. Change ends.';
    } else if (g.deciding && !g.endsChanged && lead >= (END_CHANGE[cfg.to] ?? Math.ceil(cfg.to / 2))) {
      g.endsChanged = true; ends = other(ends);
      notice = `${notice}. Change ends.`;
    }
  }

  const even = g.score[g.serving] % 2 === 0;
  let side, receiver = 0;
  const rt = other(g.serving);
  if (cfg.mode === 'singles') side = even ? 'right' : 'left'; // 5.A.1
  else {
    side = onRight(g, g.serving) === g.server ? 'right' : 'left';
    receiver = side === 'right' ? onRight(g, rt) : other(onRight(g, rt));
  }
  const call = [g.score[g.serving], g.score[rt]];
  if (cfg.mode === 'doubles' && cfg.scoring === 'sideout') call.push(g.no); // 6.B.2, 14.A.3
  return {
    wins, games, winner, notice, ends, side, receiver, call,
    score: g.score, serving: g.serving, server: g.server, no: g.no, game: g.index + 1,
    canSwap: g.rallies === 0 && winner === null,
    right: [onRight(g, 0), onRight(g, 1)], // which player stands on the right for each team
  };
}

// Wins and losses by name, from finished matches only. Names count as the same whatever their capitals.
export function standings(matches) {
  const all = new Map();
  for (const m of matches) {
    const { winner } = play(m.cfg, m.events);
    if (winner === null) continue;
    m.cfg.names.forEach((pair, t) => (m.cfg.mode === 'singles' ? pair.slice(0, 1) : pair).forEach((raw) => {
      const name = String(raw || '').trim(), k = name.toLowerCase();
      if (!name) return;
      const p = all.get(k) || { name, won: 0, lost: 0 };
      if (t === winner) p.won++; else p.lost++;
      all.set(k, p);
    }));
  }
  return [...all.values()].sort((a, b) => b.won / (b.won + b.lost) - a.won / (a.won + a.lost) || b.won - a.won || a.name.localeCompare(b.name));
}

/* ---------- round robin ----------
   A round is { sit: [names], games: [{ t: [[a, b], [c, d]], s: ['', ''] }] }. Each round is made when it is needed, so people can come and go. */
const pair = (a, b) => [a, b].sort().join('\n');

// Who sits: whoever has played the most rounds in a row. Who plays with whom: the mix with the fewest repeats.
export function nextRound(names, rounds, courts = 1, random = Math.random) {
  const shuffle = (l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  const use = Math.min(Math.max(1, courts), Math.floor(names.length / 4)) * 4;
  if (!use) return null;
  // How many rounds in a row someone has played, or below zero, how many in a row they have sat.
  const since = (x) => { let run = 0; for (const r of rounds.slice().reverse()) { const played = r.games.some((g) => g.t.flat().includes(x)); if (run && played !== run > 0) break; run += played ? 1 : -1; } return run; };
  const order = shuffle(names).map((x) => [x, since(x)]).sort((a, b) => b[1] - a[1]).map(([x]) => x), sit = order.slice(0, names.length - use), on = order.slice(names.length - use);
  const withs = new Map(), against = new Map(), add = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  for (const { t: [a, b] } of rounds.flatMap((r) => r.games)) { add(withs, pair(...a)); add(withs, pair(...b)); a.forEach((x) => b.forEach((y) => add(against, pair(x, y)))); }
  const cost = (l) => { let c = 0; for (let i = 0; i < l.length; i += 4) { const [a, b, x, y] = l.slice(i, i + 4); for (const k of [pair(a, b), pair(x, y)]) c += 20 * (withs.get(k) || 0) ** 2; for (const k of [pair(a, x), pair(a, y), pair(b, x), pair(b, y)]) c += (against.get(k) || 0) ** 2; } return c; };
  let best = null, low = Infinity;
  for (let i = 0; i < 1500 && low > 0; i++) { const l = shuffle(on), c = cost(l); if (c < low) { low = c; best = l; } }
  const games = [];
  for (let i = 0; i < use; i += 4) games.push({ t: [[best[i], best[i + 1]], [best[i + 2], best[i + 3]]], s: ['', ''] });
  return { sit, games };
}

// Wins, losses and points up or down for each name. A game without both scores does not count yet.
export function nightTable(names, rounds) {
  const all = new Map(names.map((name) => [name, { name, won: 0, lost: 0, diff: 0 }]));
  for (const g of rounds.flatMap((r) => r.games)) {
    if (g.s.some((x) => String(x).trim() === '')) continue;
    const [a, b] = g.s.map(Number);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) continue;
    g.t.forEach((team, t) => team.forEach((name) => {
      const p = all.get(name) || { name, won: 0, lost: 0, diff: 0 }, d = t ? b - a : a - b;
      if (d > 0) p.won++; else p.lost++;
      p.diff += d;
      all.set(name, p);
    }));
  }
  return [...all.values()].sort((a, b) => b.won - a.won || b.diff - a.diff || a.name.localeCompare(b.name));
}
