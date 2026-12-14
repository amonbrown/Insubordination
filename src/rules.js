// Insubordination rules engine. Pure functions on plain JSON objects (so games can be saved).
export const N = {1:"Saboteur",2:"Spy",3:"Sniper",4:"Corporal",5:"Sergeant",6:"Lieutenant",7:"Captain",8:"Colonel",9:"General",10:"Marshal",11:"Commander"};

export function beats(a, b) {
  if (a === b) return 0;
  if ((a === 1 || a === 2) && b >= 9) return 1;
  if ((b === 1 || b === 2) && a >= 9) return -1;
  if (a === 3 && (b === 7 || b === 8)) return 1;
  if (b === 3 && (a === 7 || a === 8)) return -1;
  return a > b ? 1 : -1;
}
function isUpset(w, l) { return ((w === 1 || w === 2) && l >= 9) || (w === 3 && (l === 7 || l === 8)); }
function battlePts(w, l) { if (isUpset(w, l)) return [2, "upset"]; if (w === 4) return [2, "underdog"]; return [1, "battle"]; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function army() { const d = []; for (let r = 1; r <= 11; r++) d.push(r, r); return shuffle(d); }

export function emptyStats() {
  const cards = {}; for (let r = 1; r <= 11; r++) cards[r] = { played: 0, won: 0 };
  return { games: 0, rounds: 0, battle: 0, upset: 0, underdog: 0, sieges: 0, reinforcements: 0, stalemates: 0, siegeWins: 0, cards };
}

export function createGame(id, sids, names, target = 10, opts = {}) {
  const g = { id, sids, names, target, decks: [army(), army()], hands: [[], []], discard: [0, 0], score: [0, 0],
    round: 0, phase: "choose", t: null, log: [], final: null, startedAt: Date.now(), endedAt: null,
    armies: opts.pool ? [null, null] : ["cobalt", "jade"], pool: opts.pool || null };
  if (opts.pool) { g.phase = "army"; g.t = freshTable(); } // players choose their armies first
  else startRound(g);
  return g;
}
function freshTable() { return { plays: [null, null], level: 0, pot: [0, 0], fd: [0, 0], hist: [], res: null, tie: null }; }

export function startRound(g) {
  if (g.phase === "over") return;
  if (g.phase === "army" && g.armies.some(a => !a)) return;
  for (const i of [0, 1]) while (g.hands[i].length < 3 && g.decks[i].length) g.hands[i].push(g.decks[i].pop());
  if (g.hands.some(h => h.length === 0)) { endGame(g, "out"); return; }
  g.round++; g.t = freshTable(); g.phase = "choose";
}

export function canPick(g, i) { return (g.phase === "choose" || g.phase === "siege") && g.t.plays[i] === null; }

// returns true if the card was accepted
export function pickCard(g, i, c) {
  if (!canPick(g, i)) return false;
  const k = g.hands[i].indexOf(c); if (k < 0) return false;
  g.hands[i].splice(k, 1); g.t.plays[i] = c;
  return true;
}
export function bothPicked(g) { return g.t.plays[0] !== null && g.t.plays[1] !== null; }

function discardPot(g) { for (const i of [0, 1]) { g.discard[i] += g.t.pot[i]; g.t.pot[i] = 0; } }
function addLog(g) {
  g.log.unshift({ r: g.round, h: g.t.hist.slice(), res: g.t.res, sc: g.score.slice() });
  if (g.log.length > 30) g.log.length = 30;
}

// both cards are in: resolve. `st` = class stats object to update.
export function reveal(g, st) {
  const t = g.t, [a, b] = t.plays;
  t.hist.push([a, b, t.level]); t.pot[0]++; t.pot[1]++;
  st.cards[a].played++; st.cards[b].played++;
  const res = beats(a, b);
  if (res === 0) {
    if (t.level === 0) st.sieges++; else if (t.level === 1) st.reinforcements++;
    if (t.level === 2) { discardPot(g); t.res = { k: "stalemate" }; st.stalemates++; st.rounds++; addLog(g); g.phase = "result"; return; }
    if ([0, 1].some(i => g.decks[i].length < 2 || g.hands[i].length < 1)) {
      discardPot(g); t.res = { k: "nosiege" }; st.rounds++; addLog(g); endGame(g, "siege"); return;
    }
    t.level++;
    for (const i of [0, 1]) { g.decks[i].pop(); g.decks[i].pop(); t.pot[i] += 2; t.fd[i] += 2; }
    t.tie = { rank: a, level: t.level };
    g.phase = "siege-reveal";
    return;
  }
  const w = res > 0 ? 0 : 1, wc = t.plays[w], lc = t.plays[1 - w];
  st.cards[wc].won++;
  let p, k;
  if (t.level === 0) [p, k] = battlePts(wc, lc);
  else { p = t.level === 1 ? 2 : 3; k = t.level === 1 ? "siege" : "reinforcements"; st.siegeWins++; }
  if (k === "battle" || k === "upset" || k === "underdog") st[k]++;
  g.score[w] += p;
  t.res = { k, w, p, wc, lc };
  st.rounds++;
  discardPot(g); addLog(g);
  g.phase = "result";
  if (g.score[w] >= (g.target || 10)) endGame(g, "ten");
}

export function toSiege(g) {
  if (g.phase !== "siege-reveal") return false;
  g.t.plays = [null, null]; g.phase = "siege"; return true;
}

export function endGame(g, why) {
  if (g.phase === "over") return;
  g.phase = "over"; g.final = { why }; g.endedAt = Date.now();
}
export function winnerOf(g) { return g.score[0] > g.score[1] ? 0 : g.score[1] > g.score[0] ? 1 : -1; }

// how many of each rank are still in a draw pile (counts only, never the order)
export function deckCounts(deck) { const c = {}; for (let r = 1; r <= 11; r++) c[r] = 0; for (const r of deck) c[r]++; return c; }
// what one player is allowed to see
export function viewFor(g, i, opts = {}) {
  const t = g.t || freshTable();
  const shown = g.phase === "result" || g.phase === "siege-reveal" || (g.phase === "over" && t.plays[0] !== null && t.plays[1] !== null);
  return {
    id: g.id, me: i, names: g.names, armies: g.armies || ["cobalt", "jade"], pool: g.pool || null, score: g.score, target: g.target || 10, round: g.round, phase: g.phase,
    deckN: g.decks.map(d => d.length), discardN: g.discard, hand: g.hands[i].slice(), handN: g.hands.map(h => h.length),
    level: t.level, picked: t.plays.map(x => x !== null), myPlay: t.plays[i], plays: shown ? t.plays.slice() : null,
    fd: t.fd, res: t.res, tie: t.tie, final: g.final, log: g.log.slice(0, 12),
    oppHand: g.phase === "over" ? g.hands[1 - i].slice() : null,
    army: opts.army ? deckCounts(g.decks[i]) : null,
  };
}
// the teacher sees everything
export function teacherView(g) {
  const t = g.t || freshTable();
  return { id: g.id, sids: g.sids, names: g.names, armies: g.armies || ["cobalt", "jade"], pool: g.pool || null, score: g.score, target: g.target || 10, round: g.round, phase: g.phase,
    deckN: g.decks.map(d => d.length), discardN: g.discard, hands: g.hands, level: t.level, plays: t.plays,
    fd: t.fd, res: t.res, tie: t.tie, final: g.final, log: g.log.slice(0, 8), startedAt: g.startedAt, endedAt: g.endedAt };
}
