// The computer players' brain, shared by "play the computer" (bots.js, in the browser) and computer fill in class games (the server).
// Pure functions on a game from multi.js: nothing here touches the page.
import * as M from "./multi.js";

const rnd = a => a[Math.floor(Math.random() * a.length)];
const clone = o => structuredClone(o);
export const VAL = c => typeof c === "number" ? c : ({ FLAG: 8, PHANTOM: 9, STEAM: 9, KINGSGUARD: 10, CROWN: 9, TITAN: 9, TRAP: 8, LANDSLIDE: 8, SUNBURST: 8, VETERAN: 8, FANFARE: 8, LIGHTNING: 8, BLITZ: 8 }[c] || 6);

// how good a finished round was for player i (with small bonuses for powers that pay off later)
function value(h, i) {
  for (let guard = 0; (h.phase === "call" || h.phase === "decide") && guard < 12; guard++) { const k = Object.keys(h.t.act || {})[0]; if (k === undefined) break; const a = h.t.act[k]; M.doAct(h, +k, a.kind === "call" ? rnd(a.opts) : M.autoAct(h, +k), null); }
  if (!h.t.res) return 0.3; // a siege: about even
  const G = h.t.res.gains, others = G.filter((_, x) => x !== i);
  const fx = h.fx[i];
  return G[i] - Math.max(...others) + (fx.extra ? .4 : 0) + (fx.bonus ? .3 : 0) + (fx.wing ? .5 : 0) + (fx.repair ? .4 : 0) + ((fx.burst || []).length ? .4 : 0) + ((fx.rev || []).length ? .4 : 0);
}
// a copy of the game where player i can't see anything it shouldn't: other players' picks go back into their hands,
// except cards revealed early to i by Reveille
function blindCopy(g, i) {
  const h = clone(g), early = (g.t.first && g.t.first[i]) || [];
  for (let j = 0; j < h.n; j++) {
    if (j === i || early.includes(j) || !h.t.plays[j]) continue;
    for (const c of h.t.plays[j]) { h.hands[j].push(c); const k = h.t.pot[j].indexOf(c); if (k >= 0) h.t.pot[j].splice(k, 1); }
    h.t.plays[j] = null;
  }
  h.t.first = {};
  return h;
}
// the card (or two, for Wingman) player i plays: tries each against guesses of what the others hold
export function choose(g, i, K = 6) {
  const hand = g.hands[i], need = g.t.need[i] - (g.t.plays[i] || []).length;
  const cands = [...new Set(hand)];
  const combos = need >= 2 ? cands.flatMap((a, x) => cands.slice(x).filter(b => b !== a || hand.filter(y => y === a).length > 1).map(b => [a, b])) : cands.map(c => [c]);
  if (g.phase === "siege") return rnd(combos); // siege cards: any card will do
  const base = blindCopy(g, i);
  // what each opponent might hold: their known hand (Scout, Flare or Wiretap), otherwise anything left in their army
  const pools = base.hands.map((hh, j) => j === i ? null : (g.intel[i] && g.intel[i].from === j ? hh.slice() : hh.concat(base.decks[j])));
  let best = combos[0], bv = -1e9;
  for (const pick of combos) {
    let tot = 0;
    for (let s = 0; s < K; s++) {
      const h = clone(base);
      for (const c of pick) M.pickCard(h, i, c);
      for (let j = 0; j < h.n; j++) {
        if (j === i) continue;
        while ((h.t.plays[j] || []).length < h.t.need[j]) {
          const known = g.t.first && g.t.first[i] && g.t.first[i].includes(j) && g.t.plays[j];
          const c = known ? known[(h.t.plays[j] || []).length] : rnd(pools[j].length ? pools[j] : [1]);
          if (!h.hands[j].includes(c)) h.hands[j].push(c);
          if (!M.pickCard(h, j, c)) break;
        }
      }
      if (!M.allPicked(h)) continue;
      M.reveal(h, null);
      tot += value(h, i) - 0.05 * pick.reduce((a, c) => a + VAL(c), 0) / 11; // don't waste big cards
    }
    if (tot > bv) { bv = tot; best = pick; }
  }
  return best;
}
// a Spotter: call in the card that does best this round
function botCall(g, i, st) {
  const a = g.t.act[i]; let best = a.opts[0], bv = -1e9;
  for (const c of a.opts) { const h = clone(g); M.callIn(h, i, c, null); const v = value(h, i); if (v > bv) { bv = v; best = c; } }
  M.callIn(g, i, best, st);
}
// let every computer seat (isBot(i) true) do whatever it can right now: choose an army once the people have chosen theirs,
// play cards, and answer any choice a special card asks for. Returns true if anything changed.
export function botsAct(g, isBot, st = null) {
  let moved = true, any = false;
  while (moved) {
    moved = false;
    if (g.phase === "army") {
      const people = [...Array(g.n).keys()].filter(i => !isBot(i));
      if (people.every(i => g.armies[i])) {
        for (let i = 0; i < g.n; i++) if (isBot(i) && !g.armies[i]) M.claimArmy(g, i, rnd(g.pool.filter(x => !g.armies.includes(x))));
        if (M.allChosen(g)) { M.beginMulti(g); moved = true; }
      }
    } else if (g.phase === "choose" || g.phase === "siege") {
      for (let i = 0; i < g.n; i++) if (isBot(i) && M.canPick(g, i)) {
        for (const c of choose(g, i)) M.pickCard(g, i, c, c === "CODEBREAK" ? rnd(["high", "low"]) : undefined);
        while (M.canPick(g, i)) M.pickCard(g, i, rnd(g.hands[i]));
        moved = true;
      }
      if (M.allPicked(g)) { M.reveal(g, st); moved = true; }
    } else if (g.phase === "call" || g.phase === "decide" || g.phase === "repair") {
      const k = Object.keys(g.t.act || {}).map(Number).find(x => isBot(x));
      if (k !== undefined) {
        if (g.t.act[k].kind === "call") botCall(g, k, st);
        else if (!M.doAct(g, k, M.autoAct(g, k), st)) M.doAct(g, k, null, st);
        moved = true;
      }
    }
    any = any || moved;
  }
  return any;
}
