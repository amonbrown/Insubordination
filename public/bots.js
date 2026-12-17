// Play the computer in any version: Base, Melee, or any mix of the four expansions, 2 to 4 players.
// Uses the same rules engine as class games (multi.js). You are seat 0; the computer players are the other seats. 5 to 8 players is a free-for-all.
import * as M from "./multi.js";

const P = new URLSearchParams(location.search);
const GAME = M.normGame(P.get("game")); // each edition stands alone: "ef" is Elite Forces only
const NP = [2, 3, 4, 5, 6, 7, 8].includes(+P.get("size")) ? +P.get("size") : 2;
const ARMY_OK = P.get("army") === "1"; // "View my army": always for special guests, the teacher's toggle for a class
let armyOpen = false;
const app = document.getElementById("app");
let g = null, view = null, timer = null, autoNext = null;

const rnd = a => a[Math.floor(Math.random() * a.length)];
const clone = o => structuredClone(o);
const VAL = c => typeof c === "number" ? c : ({ FLAG: 8, PHANTOM: 9, STEAM: 9, KINGSGUARD: 10, CROWN: 9, TITAN: 9, TRAP: 8, LANDSLIDE: 8, SUNBURST: 8, VETERAN: 8, FANFARE: 8, LIGHTNING: 8, BLITZ: 8 }[c] || 6);

function newGame() {
  clearTimeout(timer); clearTimeout(autoNext);
  const names = ["You", ...Array.from({ length: NP - 1 }, (_, i) => "Computer " + (i + 1))];
  g = M.createMulti("practice", names.map((_, i) => "p" + i), names, { game: GAME });
  render();
}

// ---------- the computer players ----------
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
function blindCopy(i) {
  const h = clone(g), early = (g.t.first && g.t.first[i]) || [];
  for (let j = 0; j < h.n; j++) {
    if (j === i || early.includes(j) || !h.t.plays[j]) continue;
    for (const c of h.t.plays[j]) { h.hands[j].push(c); const k = h.t.pot[j].indexOf(c); if (k >= 0) h.t.pot[j].splice(k, 1); }
    h.t.plays[j] = null;
  }
  h.t.first = {};
  return h;
}
function choose(i, K = 6) {
  const hand = g.hands[i], need = g.t.need[i] - (g.t.plays[i] || []).length;
  const cands = [...new Set(hand)];
  const combos = need >= 2 ? cands.flatMap((a, x) => cands.slice(x).filter(b => b !== a || hand.filter(y => y === a).length > 1).map(b => [a, b])) : cands.map(c => [c]);
  if (g.phase === "siege") return rnd(combos); // siege cards: any card will do
  const base = blindCopy(i);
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
function botCall(i) {
  const a = g.t.act[i]; let best = a.opts[0], bv = -1e9;
  for (const c of a.opts) { const h = clone(g); M.callIn(h, i, c, null); const v = value(h, i); if (v > bv) { bv = v; best = c; } }
  M.callIn(g, i, best, null);
}
// let the computer players do whatever they can right now
function botsAct() {
  let moved = true;
  while (moved) {
    moved = false;
    if (g.phase === "choose" || g.phase === "siege") {
      for (let i = 1; i < g.n; i++) if (M.canPick(g, i)) { for (const c of choose(i)) M.pickCard(g, i, c); while (M.canPick(g, i)) M.pickCard(g, i, rnd(g.hands[i])); moved = true; }
      if (M.allPicked(g)) { M.reveal(g, null); moved = true; }
    } else if (g.phase === "call") {
      const k = Object.keys(g.t.act || {}).map(Number).find(x => x !== 0);
      if (k !== undefined) { botCall(k); moved = true; }
    } else if (g.phase === "decide" || g.phase === "repair") {
      const k = Object.keys(g.t.act || {}).map(Number).find(x => x !== 0);
      if (k !== undefined) { if (!M.doAct(g, k, M.autoAct(g, k), null)) M.doAct(g, k, null, null); moved = true; }
    }
  }
}

// ---------- you ----------
function act(fn) { fn(); botsAct(); render(); }
let playAsk = null; // a Codebreak or Disguise waiting for its choice
function pick(c, opt) {
  if (!M.canPick(g, 0)) return;
  if ((c === "CODEBREAK" || c === "DISGUISE") && opt === undefined) { playAsk = c; render(); return; }
  playAsk = null; act(() => M.pickCard(g, 0, c, opt));
}
function claim(a) {
  if (M.claimArmy(g, 0, a)) return;
  const free = g.pool.filter(x => !g.armies.includes(x));
  for (let i = 1; i < g.n; i++) { const x = rnd(free.filter(y => !g.armies.includes(y))); M.claimArmy(g, i, x); }
  M.beginMulti(g); act(() => {});
}
function next() { clearTimeout(autoNext); if (g.phase === "result") act(() => M.nextRound(g)); }

// ---------- drawing ----------
function render() {
  clearTimeout(timer); clearTimeout(autoNext);
  view = M.viewMulti(g, 0, { army: true });
  useArmies(view.armies);
  const head = `<div class="bhead"><div class="kick2">PLAY THE COMPUTER</div><b>${esc(gameName(GAME, NP))} · ${NP} players</b><span style="flex:1"></span><button class="btn2" id="again">New game</button></div>`;
  if (g.phase === "army") {
    app.innerHTML = head + armyPickHTML(view, 0);
    app.querySelectorAll("[data-army]").forEach(b => b.onclick = () => claim(b.dataset.army));
    bindAgain(); return;
  }
  const me = 0, choosing = g.phase === "choose" || g.phase === "siege";
  const canPickNow = M.canPick(g, 0);
  let mid = "";
  if (choosing) {
    const wait = view.waitOn || [];
    mid = `<div class="prompt">${wait.length ? `Reveille! ${wait.map(j => esc(g.names[j])).join(", ")} must reveal first…`
      : canPickNow ? (g.phase === "siege" ? (g.t.level === 1 ? "SIEGE! " : "REINFORCEMENTS! ") + "Choose your attack card." : g.t.need[0] === 2 ? `Wingman! Choose ${g.t.need[0] - (g.t.plays[0] || []).length === 2 ? "two cards" : "one more card"}.` : "Choose a card from your hand.")
      : "Waiting for the computer…"}</div>${(view.revealTo || []).length ? `<div class="sub">Reveille: your card is shown to ${view.revealTo.map(j => esc(g.names[j])).join(", ")} before they choose.</div>` : ""}`;
  }
  if (g.phase === "siege-reveal") { mid = `<div class="banner">${g.t.level === 1 ? "SIEGE!" : "REINFORCEMENTS!"}</div><div class="sub">${(view.tie && view.tie.notes || []).map(x => "★ " + esc(x) + "<br>").join("")}${g.n > 2 ? "Every player played the same rank. 2 cards face down each, then play again." : "Same rank! 2 cards face down each, then play another card."}</div>`; timer = setTimeout(() => act(() => M.toSiege(g)), 2600); }
  if ((g.phase === "result" || g.phase === "over" || g.phase === "repair") && view.res) {
    mid = `<div class="banner">${multiBanner(view)}</div>${rolesLine(view, 0)}<div class="detail">${multiDetail(view)}</div>`;
    if (g.phase === "result") { mid += `<p><button class="go" id="nextBtn">Next round ▸</button></p>`; autoNext = setTimeout(next, 9000); }
  }
  if (g.phase === "over") { const [h, s2] = multiFinal(view, 0); mid += `<div class="final">GAME OVER · ${h}</div><div class="sub">${s2}</div><p><button class="go" id="again2">Play again</button></p>`; }
  let actHTML = actBoxHTML(view, 0);
  if (!actHTML && playAsk && canPickNow) actHTML = playChoiceHTML(playAsk, view);
  if (!actHTML && g.phase === "decide") actHTML = `<div class="prompt" style="margin-top:8px">Waiting for the computer to decide…</div>`;
  const intel = intelHTML(view);
  const sp = g.hands[0].filter(c => typeof c === "string");
  app.innerHTML = `${head}<div class="wrap"><section class="panel mboard">
    <div class="rnd" style="text-align:center">${esc(gameLabel(view)).toUpperCase()} · ROUND ${g.round} · FIRST TO ${g.target}</div>
    ${multiBoardHTML(view, { me })}
    <div class="mcenter">${mid}${actHTML}</div>
    <div class="myarea"><div class="lbl" style="margin-top:0">YOUR HAND</div><div class="hand">${g.hands[0].map(c => cardImg(cardSrc(0, c), canPickNow ? "pick" : "", canPickNow ? `data-c="${c}" title="Play the ${esc(rank(c))}"` : `title="${esc(rank(c))}"`)).join("") || '<i class="muted">empty</i>'}</div>
      ${sp.map(c => spHelp(c, view.ffa)).join("")}${intel}
      ${ARMY_OK ? `<button class="armybtn" id="armyBtn">View my army</button>` : ""}</div></section>
    <aside class="panel"><h2>BATTLE LOG</h2>${multiLogHTML(g.log, g.names) || '<div class="muted">Battle reports appear here.</div>'}</aside></div>`;
  app.querySelectorAll(".card.pick[data-c]").forEach(e => e.onclick = () => pick(/^\d+$/.test(e.dataset.c) ? +e.dataset.c : e.dataset.c));
  app.querySelectorAll("[data-act]").forEach(e => e.onclick = () => {
    const c = /^-?\d+$/.test(e.dataset.act) ? +e.dataset.act : e.dataset.act;
    act(() => M.doAct(g, 0, c, null));
  });
  app.querySelectorAll("[data-opt]").forEach(e => e.onclick = () => { const c = playAsk; playAsk = null; if (!e.dataset.opt) { render(); return; } pick(c, e.dataset.opt); });
  if (ARMY_OK && armyOpen) {
    app.insertAdjacentHTML("beforeend", armyHTML({ ...view, me: 0 }, g.hands[0]));
    const close = () => { armyOpen = false; render(); };
    document.getElementById("armyClose").onclick = close;
    document.getElementById("armyOv").onclick = e => { if (e.target.id === "armyOv") close(); };
  }
  const ab = document.getElementById("armyBtn"); if (ab) ab.onclick = () => { armyOpen = true; render(); };
  const nb = document.getElementById("nextBtn"); if (nb) nb.onclick = next;
  const a2 = document.getElementById("again2"); if (a2) a2.onclick = newGame;
  bindAgain();
}
function bindAgain() { const b = document.getElementById("again"); if (b) b.onclick = () => { if (g.phase === "over" || g.phase === "army" || confirm("Start a new game?")) newGame(); }; }

newGame();
