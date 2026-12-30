// Board view (alpha): a teacher-only test page. Play the computer on a board drawn like the printed one.
// Same rules engine (multi.js) and computer players (ai.js) as Play the computer; only the drawing is new.
// Opens only from the teacher page (it leaves a 12-hour pass in this browser). Nothing here touches class or guest games.
import * as M from "./multi.js";
import * as AI from "./ai.js";

const app = document.getElementById("app");
const PASS_MS = 12 * 3600 * 1000;
let GAME = "sf", NP = 2;
let g = null, view = null, timer = null, autoNext = null, playAsk = null, shown = {}, armyOpen = false;

function passOK() { try { return Date.now() - +(localStorage.getItem("insub-board-ok") || 0) < PASS_MS; } catch (e) { return false; } }

// ---------- setup ----------
function setup() {
  clearTimeout(timer); clearTimeout(autoNext); g = null;
  app.innerHTML = `<div class="panel setup"><div class="kick2">BOARD VIEW · ALPHA TEST</div><h2>PLAY ON THE BOARD</h2>
    <p class="muted">A test of the game drawn like the printed board. You play the computer. Students and guests can't see this page.</p>
    <label>Editions <span class="muted small" style="font-weight:400">· tick one, or several to mix them. None ticked = the Base game.</span></label>
    <div class="expset">${EXPS.map(([k, t, d]) => `<label title="${esc(d)}"><input type="checkbox" data-exp="${k}" ${GAME.split("+").includes(k) ? "checked" : ""}> ${t}</label>`).join("")}</div>
    <div class="muted small" id="mixName"></div>
    <label>Players</label><select id="np">${[2, 3, 4].map(k => `<option value="${k}" ${k === NP ? "selected" : ""}>${k} players${k > 2 ? " · Melee (4-player side of the board)" : " · 2-player side of the board"}</option>`).join("")}</select>
    <p style="margin-top:20px"><button class="go" id="startB">Start ▸</button></p></div>`;
  const picked = () => normGame([...app.querySelectorAll("[data-exp]:checked")].map(x => x.dataset.exp).join("+"));
  const nameIt = () => { const gm = picked(), n = +document.getElementById("np").value, pool = M.poolOf(gm).length;
    document.getElementById("mixName").textContent = `${gameName(gm, n)} · ${pool} armies to choose from${gm === "base" ? " · no special cards" : gm.includes("+") ? " · mixed specials (see warwithstrategy.com/powers)" : ""}`; };
  app.querySelectorAll("[data-exp]").forEach(x => x.onchange = nameIt); document.getElementById("np").onchange = nameIt; nameIt();
  document.getElementById("startB").onclick = () => { GAME = picked(); NP = +document.getElementById("np").value; newGame(); };
}
function newGame() {
  clearTimeout(timer); clearTimeout(autoNext); shown = {}; playAsk = null; armyOpen = false;
  const names = ["You", ...Array.from({ length: NP - 1 }, (_, i) => "Computer " + (i + 1))];
  g = M.createMulti("board", names.map((_, i) => "p" + i), names, { game: GAME });
  render();
}

// ---------- playing (as in Play the computer) ----------
function botsAct() { AI.botsAct(g, i => i !== 0); }
function act(fn) { fn(); botsAct(); render(); }
function pick(c, opt) {
  if (!M.canPick(g, 0)) return;
  if ((c === "CODEBREAK" || c === "DISGUISE") && opt === undefined) { playAsk = c; render(); return; }
  playAsk = null; act(() => M.pickCard(g, 0, c, opt));
}
function claim(a) {
  if (M.claimArmy(g, 0, a)) return;
  for (let i = 1; i < g.n; i++) { const free = g.pool.filter(y => !g.armies.includes(y)); M.claimArmy(g, i, free[Math.floor(Math.random() * free.length)]); }
  M.beginMulti(g);
  if (g.phase === "brief") { g.brief.at = Date.now(); for (let i = 1; i < g.n; i++) g.brief.who.push(i); }
  act(() => {});
}
function briefGo() { if (M.startBattle(g)) act(() => {}); }
function next() { clearTimeout(autoNext); if (g.phase === "result") act(() => M.nextRound(g)); }

// ---------- the board ----------
const OPEN = ["siege-reveal", "call", "decide", "repair", "result", "over"];
function img(src, cls = "", key = "") {
  const fresh = key && shown[key] !== src; if (key) shown[key] = src;
  return `<img class="card ${cls}${fresh ? " deal" : ""}" src="${src}" alt="">`;
}
function roleOf(i) {
  if (g.sd && !g.sd.includes(i) && g.phase !== "over") return `<div class="role o">SITTING OUT</div>`;
  const R = meleeRoles(view); if (!R || !R.targets) return "";
  if (R.targets.includes(i)) return `<div class="role t">TARGET</div>`;
  if (R.lone === i) return `<div class="role w">LONE WOLF</div>`;
  if (R.allies.includes(i)) return `<div class="role">ALLY</div>`;
  return "";
}
function battleSpace(i) {
  const plays = (view.plays && view.plays[i]) || [], open = OPEN.includes(g.phase) || plays.length;
  let first = "", second = "";
  if (open && plays.length) {
    first = img(cardSrc(i, plays[0]), "top", "b" + i);
    if (plays[1] !== undefined) second = img(cardSrc(i, plays[1]), "", "w" + i);
  } else if (i === 0 && view.myPlay && view.myPlay.length) {
    first = img(cardSrc(0, view.myPlay[0]), "top chosen", "c0"); if (view.myPlay[1] !== undefined) second = img(cardSrc(0, view.myPlay[1]), "chosen", "c0b");
  } else if (view.picked && view.picked[i]) first = img(backSrc(i), "top", "p" + i + ":" + g.round + ":" + (view.level || 0));
  const fd = (view.fd && view.fd[i]) || 0;
  const under = fd ? `<div class="fdcards">${Array.from({ length: Math.min(fd, 4) }, () => `<img src="${backSrc(i)}" alt="">`).join("")}</div>` : "";
  const gains = view.res && view.res.gains && ["result", "over"].includes(g.phase) ? view.res.gains[i] : null;
  const gain = gains === null || gains === undefined || !plays.length ? "" : `<div class="gain ${gains ? "" : "zero"}">${gains > 0 ? "+" + gains : gains}</div>`;
  const wingNow = (view.need && view.need[i] === 2) || second;
  return `<div class="sp"><div class="slotx battle">${under}${first || `<span class="ghost">BATTLE</span>`}${roleOf(i)}${gain}</div><div class="lab">BATTLE${fd ? ` · ${fd} UNDER` : ""}</div></div>`
    + (view.sf ? `<div class="sp"><div class="slotx battle dot" style="${wingNow ? "" : "opacity:.55"}">${second || `<span class="ghost">WINGMAN</span>`}</div><div class="lab">WINGMAN</div></div>` : "");
}
function nextSpace(i) {
  if (!view.sf) return "";
  let t = "";
  if (i === 0 && view.fx) {
    const f = view.fx, bits = [];
    if (f.bonus) bits.push("BLITZ<br>next card +" + f.bonus);
    if (f.extra) bits.push("FLAGSHIP<br>hold 5");
    if (f.wing) bits.push("WINGMAN<br>play 2 cards");
    if (f.sentry || f.sentryNow) bits.push("SENTRY<br>can't be upset");
    if (f.promo || f.promoNow) bits.push("PROMOTION");
    t = bits.join("<br><br>");
  }
  return `<div class="sp"><div class="slotx small">${t ? `<div class="nexttxt">${t}</div>` : `<span class="ghost">NEXT<br>ROUND</span>`}</div><div class="lab">NEXT ROUND</div></div>`;
}
function pile(i, n, label, face, armyDeck = false) { // armyDeck: your own deck, which opens View my army
  const k = Math.min(n, 3);
  return `<div class="sp"><div class="slotx small stack${armyDeck ? " tapme" : ""}"${armyDeck ? ` id="myDeck" role="button" tabindex="0" title="View my army: who's left to draw"` : ""}>${n ? Array.from({ length: k }, () => `<img class="card" src="${face}" alt="">`).join("") : `<span class="ghost">${label}</span>`}${n ? `<div class="cnt">${n}</div>` : ""}</div><div class="lab">${label}${armyDeck ? `<br><span class="tapl">VIEW ARMY</span>` : ""}</div></div>`;
}
function edge(i, pos) {
  if (i === undefined) return `<div class="edge empty p-${pos}">Empty side (3 players)</div>`;
  const hand = view.handN ? view.handN[i] : 0;
  const sp = g.n === 2
    ? pile(i, view.deckN[i], "DECK", backSrc(i), i === 0) + battleSpace(i) + nextSpace(i) + pile(i, view.discardN[i], "DISCARD", backSrc(i))
    : battleSpace(i) + pile(i, view.deckN[i], "DECK", backSrc(i), i === 0) + pile(i, view.discardN[i], "DISCARD", backSrc(i)) + nextSpace(i);
  return `<div class="edge p-${pos} ${i === 0 ? "me" : "opp"}" style="--ac:${acol(i)}">
    <div class="ehd"><span class="nm">${i === 0 ? "YOU" : esc(g.names[i]).toUpperCase()}</span><span class="ar">${esc(aname(i)).toUpperCase()}${i ? ` · ${hand} IN HAND` : ""}</span><span class="pts">${g.score[i]}<small>PTS</small></span></div>
    <div class="spaces">${sp}</div></div>`;
}
function dogs(at) {
  const who = g.score.map((s, i) => i).filter(i => Math.min(g.score[i], g.target) === at);
  return who.length ? `<div class="tags">${who.map(i => `<div class="dog" style="--ac:${acol(i)}" title="${esc(g.names[i])}: ${g.score[i]}">${i === 0 ? "★" : i}</div>`).join("")}</div>` : "";
}
function centreText() {
  const head = `<div class="r">ROUND ${g.round} · FIRST TO ${g.target}</div>`;
  let bn = "";
  if (g.phase === "choose") bn = g.sd ? "SUDDEN DEATH" : "CHOOSE";
  else if (g.phase === "siege" || g.phase === "siege-reveal") bn = g.t.level === 1 ? "SIEGE!" : "REINFORCEMENTS!";
  else if (g.phase === "result" || g.phase === "repair" || g.phase === "over") bn = view.res ? multiBanner(view, true) : "";
  else if (g.phase === "call" || g.phase === "decide") bn = "POWERS";
  return { head, bn };
}
function boardHTML() {
  const { head, bn } = centreText();
  if (g.n === 2) {
    const cells = Array.from({ length: g.target + 1 }, (_, k) => `<div class="tc ${k === g.target ? "goal" : ""}">${k}${dogs(k)}</div>`).join("");
    return `<div class="felt two"><div><div class="vtrack">${cells}</div><div class="trk">COMMAND<br>TRACK</div></div>
      <div class="halves">${edge(1, "top")}<div class="midline"><span class="r">${head.replace(/<[^>]+>/g, "")}</span><span class="bn">${bn}</span></div>${edge(0, "bot")}</div></div>`;
  }
  const seatAt = g.n === 3 ? { bot: 0, left: 1, top: 2, right: undefined } : { bot: 0, left: 1, top: 2, right: 3 };
  const R = meleeRoles(view);
  const rl = R && R.targets && R.targets.length ? `<div class="rl">${R.targets.length > 1 ? "Targets" : "Target"}: <b>${R.targets.map(i => esc(g.names[i])).join(", ")}</b>${R.lone >= 0 ? ` · Lone Wolf: <b>${esc(g.names[R.lone])}</b>` : ""}</div>` : "";
  return `<div class="felt four">
    <div class="c-corner k1"><b>CHAIN OF COMMAND</b>Commander › Marshal › General › Colonel › Captain › Lieutenant › Sergeant › Corporal › Sniper › Spy › Saboteur</div>
    <div class="c-corner k2"><b>UPSETS · 2 PTS</b>Snipers beat Colonels and Captains. Spies and Saboteurs beat High Command. A Corporal win scores 2.</div>
    <div class="c-corner k3"><b>MELEE ORDERS</b>Lowest card is the target. Ties: every tied card is a target. Each ally battles each target. Beat the leader: +1 bounty.</div>
    <div class="c-corner k4"><b>${view.sf ? "ORDER OF POWERS" : "SIEGE"}</b>${view.sf ? "Sandstorm › Intercept › Spotter › Scout › Mirage › the battle › after the battle" : "Everyone plays the same rank: 2 face down each, play again, every point ×2."}</div>
    ${edge(seatAt.top, "top")}${edge(seatAt.left, "left")}<div class="centre">${head}<div class="bn">${bn}</div>${rl}</div>${edge(seatAt.right, "right")}${edge(seatAt.bot, "bot")}</div>
    ${trackHTML()}`;
}
function trackHTML() { // the separate 0–16 command track: 0 to 8 on top, then 16 back down to 9
  const cell = k => `<div class="tc ${k === 16 || k === 14 ? "goal" : ""}">${k}${k === 16 ? "<small>4 PLAYERS</small>" : k === 14 ? "<small>3 PLAYERS</small>" : ""}${dogs(k)}</div>`;
  const top = Array.from({ length: 9 }, (_, k) => cell(k)).join("");
  const bot = `<div class="tc logo"><b>INSUB-<br>ORDINATION</b><span>COMMAND TRACK</span></div>` + [16, 15, 14, 13, 12, 11, 10, 9].map(cell).join("");
  return `<div class="htrack">${top}${bot}</div>`;
}

// ---------- drawing the page ----------
function render() {
  clearTimeout(timer); clearTimeout(autoNext);
  if (!g) return setup();
  view = M.viewMulti(g, 0, { army: true });
  useArmies(view.armies);
  const head = `<div class="bhead"><div class="kick2">BOARD VIEW · ALPHA</div><b>${esc(gameName(GAME, NP))} · ${NP} players</b><span style="flex:1"></span><button class="btn2" id="again">New game</button></div>`;
  if (g.phase === "brief") {
    const left = () => Math.max(0, M.BRIEF_MS - (Date.now() - g.brief.at)) / 1000;
    app.innerHTML = head + briefHTML(view, 0, { button: true, left: left() });
    document.getElementById("briefReady").onclick = briefGo;
    timer = setTimeout(briefGo, left() * 1000);
    const tick = setInterval(() => { const el = document.getElementById("briefIn"); if (!el || g.phase !== "brief") return clearInterval(tick); const s = Math.ceil(left()); el.textContent = s > 0 ? `The game starts in ${s}…` : "Starting…"; }, 250);
    bindAgain(); return;
  }
  if (g.phase === "army") {
    app.innerHTML = head + armyPickHTML(view, 0);
    app.querySelectorAll("[data-army]").forEach(b => b.onclick = () => claim(b.dataset.army));
    bindAgain(); return;
  }
  const choosing = g.phase === "choose" || g.phase === "siege", canPickNow = M.canPick(g, 0);
  let orders = "";
  if (choosing) {
    const wait = view.waitOn || [];
    orders = `<div class="prompt">${wait.length ? `Reveille! ${wait.map(j => esc(g.names[j])).join(", ")} must reveal first…`
      : canPickNow ? (g.phase === "siege" ? (g.t.level === 1 ? "SIEGE! " : "REINFORCEMENTS! ") + "Choose your attack card." : g.t.need[0] === 2 ? `Wingman! Choose ${g.t.need[0] - (g.t.plays[0] || []).length === 2 ? "two cards" : "one more card"}.` : "Choose a card from your hand.")
      : "Waiting for the computer…"}</div>`;
  }
  if (g.phase === "siege-reveal") orders = `<div class="banner">${g.t.level === 1 ? "SIEGE!" : "REINFORCEMENTS!"}</div><div class="sub">Same rank! 2 cards face down each, then play again.</div><p><button class="go" id="siegeGo">Commit troops ▸</button></p>`;
  if ((g.phase === "result" || g.phase === "over" || g.phase === "repair") && view.res) {
    orders = `<div class="banner">${multiBanner(view)}</div>${rolesLine(view, 0)}<div class="detail">${multiDetail(view)}</div>`;
    if (g.phase === "result") { orders += `<p><button class="go" id="nextBtn">Next round ▸</button></p>`; autoNext = setTimeout(next, 12000); }
  }
  if (g.phase === "over") { const [h, s2] = multiFinal(view, 0); orders += `<div class="final">GAME OVER · ${h}</div><div class="sub">${s2}</div><p><button class="go" id="again2">Play again</button></p>`; }
  let actHTML = actBoxHTML(view, 0);
  if (!actHTML && playAsk && canPickNow) actHTML = playChoiceHTML(playAsk, view);
  if (!actHTML && g.phase === "decide") actHTML = `<div class="prompt" style="margin-top:8px">Waiting for the computer to decide…</div>`;
  const sp = g.hands[0].filter(c => typeof c === "string");
  const narrow = matchMedia("(max-width:760px)").matches, ordersBox = `<section class="panel orders"><h2>ORDERS</h2>${orders}${actHTML}</section>`;
  app.innerHTML = `${head}<div class="table"><div>${boardHTML()}${narrow ? `<div style="margin-top:12px">${ordersBox}</div>` : ""}
    <section class="panel tray"><div class="lbl">YOUR HAND${canPickNow ? " · TAP A CARD TO PLAY IT" : ""}</div>
      <div class="row">${g.hands[0].map(c => cardImg(cardSrc(0, c), canPickNow ? "pick" : "", canPickNow ? `data-c="${c}" title="Play the ${esc(rank(c))}"` : `title="${esc(rank(c))}"`)).join("") || '<i class="muted">empty</i>'}</div>
      ${sp.map(c => spHelp(c, view.ffa)).join("")}${intelHTML(view)}</section></div>
    <div class="side">${narrow ? "" : ordersBox}
      <section class="panel log"><h2>BATTLE LOG</h2>${multiLogHTML(g.log, g.names) || '<div class="muted">Battle reports appear here.</div>'}</section></div></div>`;
  app.querySelectorAll(".card.pick[data-c]").forEach(e => e.onclick = () => pick(/^\d+$/.test(e.dataset.c) ? +e.dataset.c : e.dataset.c));
  app.querySelectorAll("[data-act]").forEach(e => e.onclick = () => { const c = /^-?\d+$/.test(e.dataset.act) ? +e.dataset.act : e.dataset.act; act(() => M.doAct(g, 0, c, null)); });
  app.querySelectorAll("[data-opt]").forEach(e => e.onclick = () => { const c = playAsk; playAsk = null; if (!e.dataset.opt) { render(); return; } pick(c, e.dataset.opt); });
  const sg = document.getElementById("siegeGo"); if (sg) { sg.onclick = () => act(() => M.toSiege(g)); timer = setTimeout(() => { if (g.phase === "siege-reveal") act(() => M.toSiege(g)); }, 4000); }
  const nb = document.getElementById("nextBtn"); if (nb) nb.onclick = next;
  const a2 = document.getElementById("again2"); if (a2) a2.onclick = setup;
  // your deck opens View my army: full color = still in your draw pile, gray = in your hand or already used
  const md = document.getElementById("myDeck");
  if (md) { const open = () => { armyOpen = true; render(); }; md.onclick = open; md.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } }; }
  if (armyOpen && view.army) {
    app.insertAdjacentHTML("beforeend", armyHTML({ ...view, me: 0 }, g.hands[0]));
    const close = () => { armyOpen = false; render(); };
    document.getElementById("armyClose").onclick = close;
    document.getElementById("armyOv").onclick = e => { if (e.target.id === "armyOv") close(); };
  }
  bindAgain();
}
function bindAgain() { const b = document.getElementById("again"); if (b) b.onclick = () => { if (g.phase === "over" || g.phase === "army" || confirm("Start a new game?")) setup(); }; }

let wasNarrow = matchMedia("(max-width:760px)").matches; // turning a phone or resizing moves the Orders panel
addEventListener("resize", () => { const n = matchMedia("(max-width:760px)").matches; if (n !== wasNarrow) { wasNarrow = n; if (g && g.phase !== "army" && g.phase !== "brief") render(); } });
if (passOK()) setup();
else app.innerHTML = `<div class="panel locked"><div class="kick2">BOARD VIEW · ALPHA</div><h2 class="stencil" style="font-size:30px;color:var(--olv);margin:6px 0">TEACHER TEST PAGE</h2>
  <p>This test page opens from the teacher page. Log in there and click <b>⚗ Board view (alpha)</b>.</p></div>`;
