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
