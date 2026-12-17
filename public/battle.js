// Battle Royale (special guests): you against 31 computer armies. No target: every card battles every other card.
// 12 rounds, most points wins. Uses the same rules engine as every other game (multi.js), with its Battle Royale switch on.
import * as M from "./multi.js";

const ROUNDS = 12, NP = 32, GAME = "sf+ef+af+cf";
const P = new URLSearchParams(location.search);
const app = document.getElementById("app");
let g = null, timer = null, busy = false, armyOpen = false, playAsk = null;

// how a special card plays in Battle Royale when its printed rule talks about the target, the leader or "who it beat".
// The cards themselves don't change: this note shows next to the card in your hand.
const LEADER = "In Battle Royale, \"the leader\" is the player in first place (not you). Tied for first? One is picked at random.";
const ONE_BEAT = "In Battle Royale, \"they\" means one player: the one with the highest-ranked card it beat.";
const ONE_WIN = "In Battle Royale, \"the winner\" means one player: the one with the highest-ranked card that beat it.";
const NOTE = {
  SAND: "In Battle Royale, only your own card's battles are called off. Nobody scores against it, and it scores nothing.",
  TRUCE: "In Battle Royale, your card sits the round out (no battles) and you score 2.",
  SCORCHED: "In Battle Royale, nobody scores in battles against this card. Then you shuffle your hand into your deck and draw 4.",
  HOLD: "In Battle Royale, every player who beats it scores 0, but you don't score points for its losses.",
  THORNS: "In Battle Royale, if it loses any battles, you score 1 (once, not once per battle).",
  MIRAGE: "In Battle Royale, it copies the highest card played. If it wins, +1 once. No siege.",
  LANDSLIDE: ONE_BEAT, SUNBURST: ONE_BEAT, REVEILLE: ONE_BEAT,
  UPLINK: "In Battle Royale, the player with the highest-ranked card it beat shows you their hand.",
  SHATTER: ONE_WIN, BACKDRAFT: ONE_WIN,
  COUNCIL: "In Battle Royale, there's no target, so it plays the 2-player way: it counts as a General against an Officer.",
  FLANK: "In Battle Royale, there's no target to go around, so it battles every player like any other card.",
  TRAP: "In Battle Royale, there's no target. It battles every player: it beats Officers and High Command for 2 and loses to the rest. A Corporal that beats it scores 1.",
  CODEBREAK: "In Battle Royale, there's no target. Your call counts in every battle, and each right call wins 1.",
  NIGHTWATCH: "In Battle Royale, there's no target. It battles every player, and each win scores 1.",
  SWITCH: "In Battle Royale, you may switch to any other player's rank. Cards that match it are a standoff.",
  SCOUT: LEADER, FLARE: LEADER, INTERCEPT: LEADER, OUTRIDER: LEADER, ORBITSCAN: LEADER, LIFELINE: LEADER, VETERAN: LEADER,
};
const RANKS = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

// ---------- the game ----------
function newGame() {
  clearTimeout(timer); busy = false; playAsk = null;
  const names = ["You", ...Array.from({ length: NP - 1 }, (_, i) => "Computer " + (i + 1))];
  g = M.createMulti("royale", names.map((_, i) => "p" + i), names, { game: GAME, ffa: true, rounds: ROUNDS });
  render();
}
function claim(a) {
  if (M.claimArmy(g, 0, a)) return;
  const free = g.pool.filter(x => !g.armies.includes(x)).sort(() => Math.random() - .5);
  for (let i = 1; i < g.n; i++) { M.claimArmy(g, i, free[i - 1]); g.names[i] = ARMYINFO[free[i - 1]].name; }
  M.beginMulti(g); run(() => {});
}

// ---------- the computer armies ----------
const rnd = a => a[Math.floor(Math.random() * a.length)];
const VAL = c => typeof c === "number" ? c : ({ FLAG: 8, PHANTOM: 9, STEAM: 9, KINGSGUARD: 10, CROWN: 9, TITAN: 9, TRAP: 8, LANDSLIDE: 8, SUNBURST: 8, VETERAN: 8, FANFARE: 8, LIGHTNING: 8, BLITZ: 8 }[c] || 6);
function value(h, i) {
  for (let guard = 0; (h.phase === "call" || h.phase === "decide") && guard < 12; guard++) { const k = Object.keys(h.t.act || {})[0]; if (k === undefined) break; const a = h.t.act[k]; M.doAct(h, +k, a.kind === "call" ? rnd(a.opts) : M.autoAct(h, +k), null); }
  if (!h.t.res) return 0;
  return h.t.res.gains[i];
}
// a copy of the game where player i can't see the other picks
function blindCopy(i) {
  const h = structuredClone(g), early = (g.t.first && g.t.first[i]) || [];
  for (let j = 0; j < h.n; j++) {
    if (j === i || early.includes(j) || !h.t.plays[j]) continue;
    for (const c of h.t.plays[j]) { h.hands[j].push(c); const k = h.t.pot[j].indexOf(c); if (k >= 0) h.t.pot[j].splice(k, 1); }
    h.t.plays[j] = null;
  }
  h.t.first = {};
  return h;
}
// try each card in hand against a few guesses of what the room will play, keep the one that scores best
function choose(i, K = 3) {
  const hand = g.hands[i], need = g.t.need[i] - (g.t.plays[i] || []).length;
  const cands = [...new Set(hand)];
  const combos = need >= 2 ? cands.flatMap((a, x) => cands.slice(x).filter(b => b !== a || hand.filter(y => y === a).length > 1).map(b => [a, b])) : cands.map(c => [c]);
  const base = blindCopy(i);
  const pools = base.hands.map((hh, j) => j === i ? null : hh.concat(base.decks[j]));
  let best = combos[0], bv = -1e9;
  for (const pick of combos) {
    let tot = 0;
    for (let s = 0; s < K; s++) {
      const h = structuredClone(base);
      for (const c of pick) M.pickCard(h, i, c, c === "CODEBREAK" ? "high" : undefined);
      for (let j = 0; j < h.n; j++) {
        if (j === i) continue;
        while ((h.t.plays[j] || []).length < h.t.need[j]) {
          const known = g.t.first && g.t.first[i] && g.t.first[i].includes(j) && g.t.plays[j];
          const c = known ? known[(h.t.plays[j] || []).length] : rnd(pools[j].length ? pools[j] : [1]);
          if (!h.hands[j].includes(c)) h.hands[j].push(c);
          h.t.first = {};
          if (!M.pickCard(h, j, c)) break;
        }
      }
      if (!M.allPicked(h)) continue;
      M.reveal(h, null);
      tot += value(h, i);
    }
    tot -= 0.4 * pick.reduce((a, c) => a + VAL(c), 0) / 11; // hold on to big cards when it's close
    if (tot > bv) { bv = tot; best = pick; }
  }
  return best;
}
function botsAct() {
  let moved = true;
  while (moved) {
    moved = false;
    if (g.phase === "choose") {
      for (let i = 1; i < g.n; i++) if (M.canPick(g, i)) {
        for (const c of choose(i)) M.pickCard(g, i, c, c === "CODEBREAK" ? rnd(["high", "low"]) : undefined);
        while (M.canPick(g, i)) M.pickCard(g, i, rnd(g.hands[i]));
        moved = true;
      }
      if (M.allPicked(g)) { M.reveal(g, null); moved = true; }
    } else if (g.phase === "call" || g.phase === "decide" || g.phase === "repair") {
      const k = Object.keys(g.t.act || {}).map(Number).find(x => x !== 0);
      if (k !== undefined) { const a = g.t.act[k]; if (!M.doAct(g, k, a.kind === "call" ? rnd(a.opts) : M.autoAct(g, k), null)) M.doAct(g, k, null, null); moved = true; }
    }
  }
}
// your move, then the computer armies (after a moment, so the page can show they're thinking)
function run(fn) {
  fn(); busy = true; render();
  setTimeout(() => { botsAct(); busy = false; render(); }, 30);
}
function pick(c, opt) {
  if (!M.canPick(g, 0)) return;
  if ((c === "CODEBREAK" || c === "DISGUISE") && opt === undefined) { playAsk = c; render(); return; }
  playAsk = null; run(() => M.pickCard(g, 0, c, opt));
}
function next() { if (g.phase === "result") run(() => M.nextRound(g)); }

// ---------- drawing ----------
const nm = i => i === 0 ? "You" : g.names[i];
const col = i => acol(i);
// the crowd report: how many of each rank the whole room played this round
function crowd() {
  const h = g.t && g.t.hist && g.t.hist[0]; if (!h) return "";
  const cnt = {}; let sp = 0, total = 0;
  h.plays.forEach(p => (p || []).forEach(c => { total++; if (typeof c === "string") sp++; else cnt[c] = (cnt[c] || 0) + 1; }));
  const mine = new Set((h.plays[0] || []).map(c => typeof c === "string" ? "S" : c));
  const max = Math.max(1, sp, ...Object.values(cnt));
  const row = (label, n, me) => `<div class="cr${me ? " mine" : ""}"><span class="cl">${label}</span><span class="cb"><i style="width:${n * 100 / max}%"></i></span><b>${n}</b></div>`;
  return `<div class="panel crowd"><h2>CROWD REPORT</h2><div class="muted small">What all ${NP} armies played in round ${g.round} (${total} cards). Your card is highlighted.</div>
    ${RANKS.map(r => row(rank(r), cnt[r] || 0, mine.has(r))).join("")}${row("★ Special cards", sp, mine.has("S"))}</div>`;
}
// how your card did against every other card this round, grouped by what it faced
function myRound() {
  const r = g.t.res; if (!r) return "";
  const rows = {}; let w = 0, l = 0, s = 0;
  for (const b of r.battles) {
    if (b.i !== 0 && b.j !== 0) continue;
    const mine = b.i === 0 ? b.ci : b.cj, theirs = b.i === 0 ? b.cj : b.ci;
    const out = b.w === null ? "s" : b.w === 0 ? "w" : "l";
    if (out === "w") w++; else if (out === "l") l++; else s++;
    const k = rank(mine) + "|" + rank(theirs) + "|" + out;
    const e = rows[k] = rows[k] || { mine, theirs, out, n: 0, pts: 0, kinds: new Set() };
    e.n++; e.pts += b.w === 0 ? b.p : 0; if (b.w !== null && b.k !== "battle") e.kinds.add(b.k);
  }
  const ord = { w: 0, s: 1, l: 2 };
  const list = Object.values(rows).sort((a, b) => ord[a.out] - ord[b.out] || VAL(b.theirs) - VAL(a.theirs));
  const gain = r.gains[0];
  const lines = list.map(e => `<tr class="${e.out}"><td>${(g.t.plays[0] || []).length > 1 ? esc(rank(e.mine)) + " vs " : "vs "}${esc(rank(e.theirs))}${e.n > 1 ? ` ×${e.n}` : ""}</td><td>${e.out === "w" ? `won${e.kinds.size ? " (" + [...e.kinds].join(", ") + ")" : ""}` : e.out === "l" ? "lost" : "standoff"}</td><td>${e.out === "w" ? "+" + e.pts : ""}</td></tr>`).join("");
  const notes = (r.notes || []).map(x => `<div class="note">★ ${esc(x)}</div>`).join("");
  return `<div class="you-round"><div class="big">${gain > 0 ? "+" : ""}${gain} for you</div>
    <div class="sub">Your ${esc((g.t.plays[0] || []).map(rank).join(" + "))} won <b>${w}</b>, lost <b>${l}</b>${s ? `, standoffs <b>${s}</b>` : ""}.</div>
    ${notes}${lines ? `<table class="mine">${lines}</table>` : ""}</div>`;
}
function board() {
  const ord = g.score.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const gains = g.t && g.t.res && ["result", "repair", "over"].includes(g.phase) ? g.t.res.gains : null;
  let place = 0, prev = null;
  return `<aside class="panel lb"><h2>LEADERBOARD</h2><ol>${ord.map(([s, i], k) => { if (s !== prev) { place = k + 1; prev = s; }
    return `<li class="${i === 0 ? "me" : ""}"><span class="pl">${place}</span><span class="dot" style="background:${col(i)}"></span><span class="pn">${esc(nm(i))}</span>${gains && gains[i] ? `<span class="pg">+${gains[i]}</span>` : ""}<b>${s}</b></li>`; }).join("")}</ol></aside>`;
}
// the Top 8: the 8 highest scores and the card each one played (this round once it's revealed, otherwise last round). You get a 9th spot if you're not in it.
function top8() {
  const now = g.t && g.t.res && ["result", "repair", "over", "decide", "call"].includes(g.phase);
  const last = now ? { plays: g.t.hist[0].plays, gains: g.t.res.gains, r: g.round } : g.log[0] ? { plays: g.log[0].h[0].plays, gains: g.log[0].res.gains, r: g.log[0].r } : null;
  const rankd = g.score.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const placeOf = i => 1 + g.score.filter(x => x > g.score[i]).length;
  const top = rankd.slice(0, 8).map(x => x[1]);
  const seats = top.includes(0) ? top : top.concat([0]);
  const tile = i => {
    const p = last && last.plays[i], gain = last ? last.gains[i] : 0;
    return `<div class="t8${i === 0 ? " me" : ""}${!top.includes(i) ? " extra" : ""}" style="--ac:${col(i)}"><div class="t8h"><span class="t8p">${ord(placeOf(i))}</span><span class="t8n">${esc(nm(i))}</span><b>${g.score[i]}</b></div>
      <div class="t8c">${p ? p.map(c => cardImg(cardSrc(i, c), "sm", `title="${esc(rank(c))}"`)).join("") : cardImg(backSrc(i), "sm")}</div>
      <div class="t8r">${p ? esc(p.map(rank).join(" + ")) : "—"}${p ? ` <span class="${gain > 0 ? "up" : ""}">${gain > 0 ? "+" : ""}${gain}</span>` : ""}</div></div>`;
  };
  const when = !last ? "Their cards show here after the first reveal." : now ? `What they played in round ${last.r}.` : `What they played last round (round ${last.r}). This round's cards stay secret until the reveal.`;
  return `<div class="panel top8"><div class="t8top"><h2>TOP 8</h2><span class="muted small">${when}</span></div><div class="t8row" style="--cols:${seats.length}">${seats.map(tile).join("")}</div></div>`;
}
function myPlace() { const me = g.score[0]; return 1 + g.score.filter(x => x > me).length; }
function render() {
  clearTimeout(timer);
  const view = M.viewMulti(g, 0, { army: true });
  useArmies(view.armies);
  const head = `<div class="bhead"><div class="kick2">SPECIAL GUESTS</div><b>BATTLE ROYALE · YOU VS ${NP - 1} COMPUTER ARMIES · ${ROUNDS} ROUNDS</b><span style="flex:1"></span><button class="btn2" id="again">New game</button></div>`;
  if (g.phase === "army") {
    app.innerHTML = head + `<div class="panel rules"><h2>HOW BATTLE ROYALE WORKS</h2><ul>
      <li>All ${NP} armies from the four Forces editions are in. You pick one; the computer takes the other ${NP - 1}.</li>
      <li>Every round, everyone plays a card at the same time. There's no target: <b>your card battles every other card on the table</b>.</li>
      <li>Every win scores 1 point, <b>including upsets and underdog wins</b> (they're worth 1 here, not 2). Ties are a standoff. No sieges.</li>
      <li>After ${ROUNDS} rounds, most points wins. Watch the <b>Crowd Report</b> to see what the room is playing.</li>
      <li>Some special cards work a little differently here. A note shows next to the card in your hand.</li></ul></div>` + armyPickHTML({ ...view, names: ["You", ...Array(NP - 1).fill("")].map((x, i) => i ? x : "You") }, 0).replace(/<p>Players:[\s\S]*?<\/p>/, `<p>You against ${NP - 1} computer armies. Pick yours, and the computer takes the rest. Hover over a special card to see what it does.</p>`);
    app.querySelectorAll("[data-army]").forEach(b => b.onclick = () => claim(b.dataset.army));
    bindAgain(); return;
  }
  const canPickNow = !busy && M.canPick(g, 0);
  let mid = "";
  if (busy) mid = `<div class="prompt">The computer armies are making their moves<span class="dots"></span></div>`;
  else if (g.phase === "choose") {
    const wait = view.waitOn || [];
    mid = `<div class="prompt">${wait.length ? `Reveille! ${wait.map(j => esc(nm(j))).join(", ")} must reveal first…` : canPickNow ? (g.t.need[0] === 2 ? `Wingman! Choose ${g.t.need[0] - (g.t.plays[0] || []).length === 2 ? "two cards" : "one more card"}.` : "Choose a card. It battles every other card on the table.") : "Waiting for the computer armies…"}</div>
      ${(view.early && Object.keys(view.early).length) ? `<div class="sub">Revealed to you first: ${Object.entries(view.early).map(([j, p]) => `${esc(nm(+j))}'s ${p.map(rank).join(" + ")}`).join(", ")}</div>` : ""}
      ${(view.revealTo || []).length ? `<div class="sub">Reveille: your card is shown to ${view.revealTo.map(j => esc(nm(j))).join(", ")} before they choose.</div>` : ""}`;
  } else if (["result", "repair", "over", "decide", "call"].includes(g.phase) && g.t.res) {
    mid = myRound();
    if (g.phase === "result") mid += `<p><button class="go" id="nextBtn">${g.round >= ROUNDS ? "See the final standings ▸" : `Round ${g.round + 1} ▸`}</button></p>`;
  }
  if (g.phase === "over") {
    const p = myPlace(), top = Math.max(...g.score), W = g.score.map((x, i) => x === top ? i : -1).filter(i => i >= 0);
    mid += `<div class="fin">GAME OVER · ${p === 1 ? (W.length > 1 ? "TIED FOR 1ST!" : "YOU WIN!") : `YOU FINISHED ${ord(p).toUpperCase()} OF ${NP}`}</div>
      <div class="sub">${W.map(i => esc(nm(i))).join(" & ")} ${W.length > 1 ? "tie" : W[0] === 0 ? "win" : "wins"} with ${top} points. You scored ${g.score[0]}.</div><p><button class="go" id="again2">Play again</button></p>`;
  }
  let actHTML = busy ? "" : actBoxHTML(view, 0);
  if (!actHTML && playAsk && canPickNow) actHTML = playChoiceHTML(playAsk, view);
  const sp = g.hands[0].filter(c => typeof c === "string");
  const shown = g.t && g.t.plays && g.t.plays[0] && g.t.plays[0].length ? g.t.plays[0] : null;
  app.innerHTML = `${head}${top8()}<div class="royale"><section class="panel main">
    <div class="rnd">ROUND ${g.round} OF ${ROUNDS} · YOU'RE IN ${ord(myPlace()).toUpperCase()} PLACE · ${g.score[0]} POINTS</div>
    ${shown ? `<div class="played">${shown.map(c => cardImg(cardSrc(0, c), "mid", `title="${esc(rank(c))}"`)).join("")}<span>YOUR CARD</span></div>` : ""}
    <div class="mcenter">${mid}${actHTML}</div>
    <div class="myarea"><div class="lbl">YOUR HAND · ${aname(0).toUpperCase()} ARMY · DECK ${g.decks[0].length}</div><div class="hand">${g.hands[0].map(c => cardImg(cardSrc(0, c), canPickNow ? "pick" : "", canPickNow ? `data-c="${c}" title="Play the ${esc(rank(c))}"` : `title="${esc(rank(c))}"`)).join("") || '<i class="muted">empty</i>'}</div>
      ${sp.map(c => `<div class="sphelp">★ <b>${esc(rank(c))}:</b> ${esc(STEXT[c])}${NOTE[c] ? `<div class="brnote">⚔ ${esc(NOTE[c])}</div>` : ""}</div>`).join("")}${intelHTML(view)}
      <button class="armybtn" id="armyBtn">View my army</button></div></section>
    <div class="side">${crowd()}${board()}</div></div>`;
  app.querySelectorAll(".card.pick[data-c]").forEach(e => e.onclick = () => pick(/^\d+$/.test(e.dataset.c) ? +e.dataset.c : e.dataset.c));
  app.querySelectorAll("[data-act]").forEach(e => e.onclick = () => { const c = /^-?\d+$/.test(e.dataset.act) ? +e.dataset.act : e.dataset.act; run(() => M.doAct(g, 0, c, null)); });
  app.querySelectorAll("[data-opt]").forEach(e => e.onclick = () => { const c = playAsk; playAsk = null; if (!e.dataset.opt) { render(); return; } pick(c, e.dataset.opt); });
  if (armyOpen) {
    app.insertAdjacentHTML("beforeend", armyHTML({ ...view, me: 0 }, g.hands[0]));
    const close = () => { armyOpen = false; render(); };
    document.getElementById("armyClose").onclick = close;
    document.getElementById("armyOv").onclick = e => { if (e.target.id === "armyOv") close(); };
  }
  const on = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = f; };
  on("armyBtn", () => { armyOpen = true; render(); }); on("nextBtn", next); on("again2", newGame);
  bindAgain();
}
function bindAgain() { const b = document.getElementById("again"); if (b) b.onclick = () => { if (g.phase === "over" || g.phase === "army" || confirm("Start a new game?")) newGame(); }; }

newGame();
