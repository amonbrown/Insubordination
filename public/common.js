// Shared display helpers for the student page and teacher dashboard.
const N = {1:"Saboteur",2:"Spy",3:"Sniper",4:"Corporal",5:"Sergeant",6:"Lieutenant",7:"Captain",8:"Colonel",9:"General",10:"Marshal",11:"Commander"};
const SLUG = {1:"01_saboteur",2:"02_spy",3:"03_sniper",4:"04_corporal",5:"05_sergeant",6:"06_lieutenant",7:"07_captain",8:"08_colonel",9:"09_general",10:"10_marshal",11:"11_commander"};
// ----- armies and special cards -----
const ARMYINFO = {
  cobalt: { name: "Cobalt", unit: "Fleet", color: "#2B5797", style: "Steady and hard to beat" },
  jade: { name: "Jade", unit: "Jungle Rangers", color: "#2E7D6B", style: "Slows the enemy down" },
  amber: { name: "Amber", unit: "Desert Corps", color: "#B85C12", style: "Tricks and sieges" },
  onyx: { name: "Onyx", unit: "Night Ops", color: "#2A2D31", style: "Hidden moves" },
  garnet: { name: "Garnet", unit: "Iron Vanguard", color: "#8E2430", style: "All-out attack" },
  amethyst: { name: "Amethyst", unit: "Storm Signal Corps", color: "#6A4C9C", style: "Steals and spies" },
  turquoise: { name: "Turquoise", unit: "Sky Wing", color: "#248FA3", style: "Strikes from above" },
  copper: { name: "Copper", unit: "Forge Engineers", color: "#A24E25", style: "Traps and repairs" },
  slate: { name: "Slate", unit: "Stone Wall Infantry", color: "#55595E", style: "Unbreakable defense" },
  citrine: { name: "Citrine", unit: "Sunburst Artillery", color: "#8E9010", style: "Bright, loud attacks" },
  tourmaline: { name: "Tourmaline", unit: "Rose Brigade", color: "#C2407E", style: "Charm with thorns" },
  sunstone: { name: "Sunstone", unit: "Dawn Medics", color: "#D46A3C", style: "Second chances" },
  bronze: { name: "Bronze", unit: "Old Legion", color: "#6B4A2B", style: "Veterans and old tricks" },
  gold: { name: "Gold", unit: "Royal Guard", color: "#A07A00", style: "Royal power" },
  brass: { name: "Brass", unit: "Bugle Corps", color: "#857640", style: "Sound the call" },
  titanium: { name: "Titanium", unit: "Armor Corps", color: "#5F7890", style: "Tough armor" },
};
const SPECIALS = { cobalt: ["FLAG", "HOLD"], jade: ["VINES", "SCOUT"], amber: ["MIRAGE", "SAND"], onyx: ["SWAP", "PHANTOM"],
  garnet: ["STEAM", "BLITZ"], amethyst: ["INTERCEPT", "LIGHTNING"], turquoise: ["DIVE", "WING"], copper: ["TRAP", "FIELD"],
  slate: ["LANDSLIDE", "CORNER"], citrine: ["FLARE", "SUNBURST"], tourmaline: ["THORNS", "ROSEGUARD"], sunstone: ["SUNRISE", "RESCUE"],
  bronze: ["OLDTRICK", "VETERAN"], gold: ["KINGSGUARD", "CROWN"], brass: ["FANFARE", "REVEILLE"], titanium: ["LIGHTARMOR", "TITAN"] };
const SNAME = { FLAG: "Flagship", HOLD: "Naval Blockade", VINES: "Vines", SCOUT: "Scout", PHANTOM: "Phantom", SWAP: "Spotter", MIRAGE: "Mirage", SAND: "Sandstorm",
  STEAM: "Steamroller", BLITZ: "Blitz", INTERCEPT: "Intercept", LIGHTNING: "Lightning Strike", TRAP: "Booby Trap", FIELD: "Field Repair", DIVE: "Dive Bomb", WING: "Wingman",
  LANDSLIDE: "Rampart Drop", CORNER: "Cornerstone", FLARE: "Flare", SUNBURST: "Sunburst", THORNS: "Thorns", ROSEGUARD: "Rose Guard", SUNRISE: "Sunrise", RESCUE: "Rescue",
  OLDTRICK: "Old Trick", VETERAN: "Veteran", KINGSGUARD: "King's Guard", CROWN: "Crown", FANFARE: "Fanfare", REVEILLE: "Reveille", LIGHTARMOR: "Light Armor", TITAN: "Anvil" };
const SIMG = { FLAG: "flagship", HOLD: "naval_blockade", VINES: "vines", SCOUT: "scout", PHANTOM: "phantom", SWAP: "spotter", MIRAGE: "mirage", SAND: "sandstorm",
  STEAM: "steamroller", BLITZ: "blitz", INTERCEPT: "intercept", LIGHTNING: "lightning_strike", TRAP: "booby_trap", FIELD: "field_repair", DIVE: "dive_bomb", WING: "wingman",
  LANDSLIDE: "rampart_drop", CORNER: "cornerstone", FLARE: "flare", SUNBURST: "sunburst", THORNS: "thorns", ROSEGUARD: "rose_guard", SUNRISE: "sunrise", RESCUE: "rescue",
  OLDTRICK: "old_trick", VETERAN: "veteran", KINGSGUARD: "kings_guard", CROWN: "crown", FANFARE: "fanfare", REVEILLE: "reveille", LIGHTARMOR: "light_armor", TITAN: "anvil" };
// what each special does (Melee changes in brackets)
const STEXT = {
  FLAG: "Plays as a Colonel. If it wins, draw 1 extra card (hold 5).",
  HOLD: "Plays as a Sergeant. If it loses, the winner scores 0. [Melee: you also score 1 for each battle it loses.]",
  VINES: "Plays as a Corporal. Your opponent's card counts 3 ranks lower. A win scores 2. [Melee: a win scores 1.]",
  SCOUT: "Plays as a Sniper. See your opponent's hand. [Melee: the leader's hand.]",
  MIRAGE: "Copies your opponent's card and starts a siege; +1 if Amber wins it. [Melee: copies the highest card, +1 for each battle it wins.]",
  SAND: "No rank. The whole round is canceled. Nobody scores.",
  SWAP: "Rank 0. After the reveal, call in any card from your hand to replace it, then draw 1.",
  PHANTOM: "Plays as a Colonel. It can't be upset, and Booby Trap can't beat it. [Melee: counts 1 rank higher.]",
  STEAM: "Plays as a Colonel. Every win scores 2.",
  BLITZ: "Plays as a Colonel. If it wins, your next card counts 1 rank higher.",
  INTERCEPT: "Plays as a Lieutenant. Steal your opponent's special power, or see their hand.",
  LIGHTNING: "Plays as a Captain. If it wins, the battle scores double.",
  DIVE: "Plays as a Sergeant. Counts as a Spy against High Command.",
  WING: "Plays as a Lieutenant. If it wins, next round you play two cards.",
  TRAP: "No rank. Beats Officers and High Command for 2. Loses to everything else. [Melee: counts as a Sergeant for finding the target.]",
  FIELD: "Plays as a Corporal. Take a card back from your discard pile.",
  LANDSLIDE: "Plays as a Colonel. If it wins, the loser discards the top 2 cards of their deck.",
  CORNER: "Plays as a Lieutenant. If their card is 4 or more ranks higher, the battle is a draw: 0 points, no siege.",
  FLARE: "Plays as a Sniper. See your opponent's hand. It also upsets Lieutenants. [Melee: the leader's hand.]",
  SUNBURST: "Plays as a Colonel. If it wins, you pick a card from the loser's hand for them to discard.",
  THORNS: "Plays as a Corporal. If it loses, you still score 1.",
  ROSEGUARD: "Plays as a Captain. Snipers can't upset it.",
  SUNRISE: "Plays as a Captain. It wins ties (1 point) instead of starting a siege.",
  RESCUE: "Plays as a Corporal. If it loses, the winner scores 0 and you draw 1 extra card (hold 5).",
  OLDTRICK: "Plays as a Spy. It upsets High Command and Colonels.",
  VETERAN: "Plays as a Captain. It can't be upset. If you're behind on points, it counts 2 ranks higher.",
  KINGSGUARD: "Plays as a Marshal. Spies can't upset it (Saboteurs still can).",
  CROWN: "Plays as a General. If it beats an Officer or higher, +1 point.",
  FANFARE: "Plays as a Captain. A win scores 2.",
  REVEILLE: "Plays as a Sergeant. If it wins, next round the loser reveals their card before you choose.",
  LIGHTARMOR: "Plays as a Spy, so it upsets High Command. A Sniper can't beat it: that battle is a standoff.",
  TITAN: "Plays as a General. If it loses, the winner scores 1 less (an upset scores 1).",
};
let ARMY = ["cobalt", "jade"];
function useArmies(a) { const d = ["cobalt", "jade", "amber", "onyx"]; ARMY = (a || []).map((x, i) => x || d[i]); if (ARMY.length < 2) ARMY = ["cobalt", "jade"]; }
function armyOf(i) { return typeof i === "string" ? i : ARMY[i] || "cobalt"; }
function acol(i) { return (ARMYINFO[armyOf(i)] || ARMYINFO.cobalt).color; }
function aname(i) { return (ARMYINFO[armyOf(i)] || ARMYINFO.cobalt).name; }
function cardSrc(i, r) { return typeof r === "string" ? `/cards/special_${SIMG[r]}.jpg` : `/cards/${armyOf(i)}_${SLUG[r]}.jpg`; }
function backSrc(i) { return `/cards/back_${armyOf(i)}.jpg`; }
function cardImg(src, cls = "", attrs = "") { return `<img class="card ${cls}" src="${src}" ${attrs} alt="">`; }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function rank(r) { return typeof r === "string" ? SNAME[r] || r : N[r] || "?"; }
function resBanner(r, names) {
  if (!r) return "";
  if (r.k === "stalemate") return "STALEMATE";
  if (r.k === "nosiege") return "SIEGE CAN'T FINISH";
  const label = { upset: "UPSET! ", underdog: "UNDERDOG! ", siege: "SIEGE WON! ", reinforcements: "REINFORCEMENTS WON! ", battle: "" }[r.k] || "";
  return `${label}+${r.p} ${esc(names[r.w]).toUpperCase()}`;
}
function resSub(r) {
  if (!r) return "";
  if (r.k === "stalemate") return "Tied three times. Nobody scores.";
  if (r.k === "nosiege") return "A player doesn't have the cards to finish the siege.";
  if (r.k === "upset") return `The ${rank(r.wc)} topples the ${rank(r.lc)}.`;
  if (r.k === "underdog") return `The Corporal beats the ${rank(r.lc)} and scores double.`;
  return `The ${rank(r.wc)} beats the ${rank(r.lc)}.`;
}
function tieText(tie) {
  if (!tie) return ["", ""];
  return tie.level === 1
    ? ["SIEGE!", `Both played a ${rank(tie.rank)}. Each side commits 2 cards face down, then plays another card for 2 points.`]
    : ["REINFORCEMENTS!", "Tied again! Each side commits 2 more cards face down and plays their last card for 3 points."];
}
function finalText(score, why, names, me, target) {
  const [a, b] = score, w = a > b ? 0 : b > a ? 1 : -1;
  let head = w < 0 ? `IT'S A TIE ${a}–${b}` : `${esc(names[w]).toUpperCase()} WINS ${Math.max(a, b)}–${Math.min(a, b)}`;
  if (me !== undefined && w >= 0) head = w === me ? `YOU WIN ${Math.max(a, b)}–${Math.min(a, b)}!` : `${esc(names[w]).toUpperCase()} WINS ${Math.max(a, b)}–${Math.min(a, b)}`;
  const sub = { ten: `${w >= 0 ? esc(names[w]) : "Someone"} reached ${target || 10} points.`, siege: "A siege couldn't be finished, so the game ended. Most points wins.",
    out: "A player ran out of cards, so the game ended. Most points wins.", teacher: "Your teacher ended this game." }[why] || "";
  return [head, sub];
}
function logHTML(log, names) {
  return (log || []).map(e => {
    const lines = (e.h || []).map(h => {
      const tag = h[2] === 0 ? "" : h[2] === 1 ? "Siege: " : "Reinforcements: ";
      return `<div>${tag}<b style="color:${acol(0)}">${esc(names[0])}</b> ${rank(h[0])} vs <b style="color:${acol(1)}">${esc(names[1])}</b> ${rank(h[1])}</div>`;
    }).join("");
    const r = e.res, k = r ? r.k : "";
    const res = !r ? "" : k === "stalemate" ? "Stalemate, no points." : k === "nosiege" ? "Siege couldn't be finished."
      : `+${r.p} ${esc(names[r.w])}${k === "battle" ? "" : " (" + k + ")"}. Score ${e.sc[0]}–${e.sc[1]}.`;
    return `<div class="le ${k}"><div class="lh">ROUND ${e.r}</div>${lines}<div class="lr">${res}</div></div>`;
  }).join("");
}
function ord(n) { const v = n % 100; return n + (v >= 11 && v <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"); }
function placeLabel(lo, hi) { return hi === lo + 1 ? (lo === 1 ? "1st place: the championship" : `${ord(lo)} place`) : `${ord(lo)}–${ord(hi)} place`; }
function wsURL(role, code) { return `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws/${role}?class=${encodeURIComponent(code)}`; }

// ----- Melee and Special Forces games (2 to 4 players) -----
function gameName(game, n) { return game === "ef" ? "Elite Forces" : game === "sf" ? "Special Forces" : n > 2 ? "Melee" : "Base game"; }
function gameLabel(g) { return `${gameName(g.game || (g.sf ? "sf" : "base"), g.n)} · ${g.n} players`; }
function an(w) { return /^[AEIOU]/.test(w) ? "an" : "a"; }
function targetOf(res) { // the player every battle involved (Melee alliance), or -1
  const b = (res && res.battles) || []; if (!b.length) return -1;
  for (const c of [b[0].i, b[0].j]) if (b.every(x => x.i === c || x.j === c)) return c;
  return -1;
}
function battleLine(b, names) {
  const nm = i => `<b style="color:${acol(i)}">${esc(names[i])}</b>`;
  const kind = { upset: " (upset!)", underdog: " (underdog!)", trap: " (Booby Trap!)", siege: " (siege)", reinforcements: " (reinforcements)" }[b.k] || "";
  const out = b.w === null ? "standoff" : b.p ? `${nm(b.w)} +${b.p}${kind}` : `${nm(b.w)} wins, but scores 0`;
  const pos = i => names[i] === "You" ? `<b style="color:${acol(i)}">Your</b>` : `${nm(i)}'s`;
  return `<div class="bl">${pos(b.i)} ${rank(b.ci)} vs ${pos(b.j)} ${rank(b.cj)}: ${out}${b.hold ? ` · ${nm(b.w === b.i ? b.j : b.i)} +${b.hold} (Naval Blockade)` : ""}</div>`;
}
function multiBanner(g) {
  const r = g.res; if (!r) return "";
  if (r.k === "sandstorm") return "SANDSTORM!";
  if (r.k === "stalemate") return "STALEMATE";
  if (r.k === "nosiege") return "SIEGE CAN'T FINISH";
  const parts = r.gains.map((p, i) => p ? `+${p} ${esc(g.names[i]).toUpperCase()}` : "").filter(Boolean);
  const tag = r.k === "siege" ? "SIEGE WON! " : r.k === "reinforcements" ? "REINFORCEMENTS WON! " : (r.battles || []).some(b => b.k === "upset" && b.p) ? "UPSET! " : "";
  return tag + (parts.join(" · ") || "NOBODY SCORES");
}
// Melee only, once a round is scored: who was the target (lowest card) and who were allies. null = nothing to show
function meleeRoles(g) {
  if (!g || g.n < 3 || !g.res || !["result", "repair", "over"].includes(g.phase)) return null;
  const b = g.res.battles || []; if (!b.length) return null;
  return { target: b.length > 1 ? targetOf(g.res) : -1 };
}
// a plain-words line for the middle of the table: "Jordan is the target. Your allies: Maya, Ava"
function rolesLine(g, me) {
  const R = meleeRoles(g); if (!R) return "";
  const nm = i => `<b style="color:${acol(i)}">${i === me ? "You" : esc(g.names[i])}</b>`;
  if (R.target < 0) return `<div class="roleline open">⚔ <b>No alliance this round.</b> Two or more players tied for the lowest card, so every card battled every other card.</div>`;
  const allies = g.names.map((_, i) => i).filter(i => i !== R.target);
  if (R.target === me) return `<div class="roleline tgt">🎯 <b>You were the target</b> (lowest card). ${allies.map(nm).join(", ")} all battled you.</div>`;
  const mates = allies.filter(i => i !== me);
  return `<div class="roleline">🎯 ${nm(R.target)} ${R.target === me ? "were" : "was"} <b>the target</b> (lowest card).${me >= 0 ? ` 🤝 Your ${mates.length > 1 ? "allies" : "ally"}: ${mates.map(nm).join(", ")}. Allies don't battle each other.` : ` 🤝 Allies: ${allies.map(nm).join(", ")}.`}</div>`;
}
function multiDetail(g) {
  const r = g.res; if (!r) return "";
  return `${(r.notes || []).map(x => `<div class="note">★ ${esc(x)}</div>`).join("")}${(r.battles || []).map(b => battleLine(b, g.names)).join("")}`;
}
function multiLogHTML(log, names) {
  return (log || []).map(e => {
    const lines = (e.h || []).map(h => `<div>${h.level ? (h.level === 1 ? "Siege: " : "Reinforcements: ") : ""}${h.plays.map((p, i) => `<b style="color:${acol(i)}">${esc(names[i])}</b> ${p.map(rank).join(" + ")}`).join(", ")}</div>`).join("");
    const r = e.res, k = r ? r.k : "";
    const res = !r ? "" : k === "sandstorm" ? "Sandstorm: round canceled." : k === "stalemate" ? "Stalemate, no points." : k === "nosiege" ? "Siege couldn't be finished."
      : (r.gains.map((p, i) => p ? `+${p} ${esc(names[i])}` : "").filter(Boolean).join(", ") || "Nobody scores.") + ` Score ${e.sc.join("–")}.`;
    const hot = (r && r.notes && r.notes.length) || ["siege", "reinforcements", "sandstorm"].includes(k);
    return `<div class="le ${hot ? "siege" : ""}"><div class="lh">ROUND ${e.r}</div>${lines}${(r && r.notes || []).map(x => `<div class="small">★ ${esc(x)}</div>`).join("")}<div class="lr">${res}</div></div>`;
  }).join("");
}
function multiFinal(g, me) {
  const top = Math.max(...g.score), W = g.score.map((x, i) => x === top ? i : -1).filter(i => i >= 0);
  const head = W.length > 1 ? `TIE AT THE TOP: ${W.map(i => esc(g.names[i]).toUpperCase()).join(" & ")}` : W[0] === me ? `YOU WIN WITH ${top}!` : `${esc(g.names[W[0]]).toUpperCase()} WINS WITH ${top}`;
  const why = g.final && g.final.why;
  const sub = { ten: `${W.length === 1 ? esc(g.names[W[0]]) : "Someone"} reached ${g.target} points.`, siege: "A siege couldn't be finished, so the game ended. Most points wins.",
    out: "A player ran out of cards, so the game ended. Most points wins.", teacher: "Your teacher ended this game." }[why] || "";
  return [head, sub + " Final score: " + g.names.map((n, i) => `${esc(n)} ${g.score[i]}`).join(", ") + "."];
}
// army choosing screen. me = this player's seat, or -1 for the teacher
function armyPickHTML(g, me) {
  const mine = me >= 0 ? g.armies[me] : null;
  const who = a => { const k = g.armies.indexOf(a); return k >= 0 ? g.names[k] : null; };
  const sf = g.sf;
  const tiles = (g.pool || []).map(a => {
    const I = ARMYINFO[a], by = who(a), free = !by && me >= 0 && !mine;
    return `<button class="atile ${by ? "taken" : ""} ${by && k_is(g, a, me) ? "mine" : ""}" ${free ? `data-army="${a}"` : "disabled"} style="--ac:${I.color}">
      <img src="/cards/back_${a}.jpg" alt=""><div class="an">${I.name.toUpperCase()}</div><div class="au">${I.unit}</div>
      ${sf ? `<div class="asp">${SPECIALS[a].map(x => `<span title="${esc(STEXT[x])}">★ ${SNAME[x]}</span>`).join("")}</div><div class="ast">${I.style}</div>` : ""}
      ${by ? `<div class="aby">${k_is(g, a, me) ? "YOUR ARMY" : "Taken by " + esc(by)}</div>` : free ? `<div class="aby go2">Choose</div>` : ""}</button>`;
  }).join("");
  const waiting = g.names.filter((_, i) => !g.armies[i]);
  return `<div class="panel apick"><div class="kick2">${esc(gameLabel(g)).toUpperCase()}</div>
    <h2>${me < 0 ? "CHOOSING ARMIES" : mine ? `YOU'RE ${ARMYINFO[mine].name.toUpperCase()}` : "CHOOSE YOUR ARMY"}</h2>
    <p>${me < 0 ? "" : mine ? `Waiting for ${waiting.map(esc).join(", ")} to choose<span class="dots"></span>` : `Players: ${g.names.map(esc).join(", ")}. First come, first served: once someone takes an army, nobody else can.`}
    ${sf && !mine && me >= 0 ? " Each army has two special cards. Hover over one to see what it does." : ""}</p>
    <div class="atiles">${tiles}</div></div>`;
}
function k_is(g, a, me) { return me >= 0 && g.armies[me] === a; }
// the table for a Melee or Special Forces game. opts: { me, teacher, hide }
function multiBoardHTML(g, opts = {}) {
  const me = opts.me ?? -1, hide = !!opts.hide, T = !!opts.teacher;
  const open = ["result", "siege-reveal", "call", "repair", "over"].includes(g.phase);
  const roles = meleeRoles(g);
  const seat = i => {
    const plays = T ? (open && g.plays[i] ? g.plays[i] : null) : (g.plays ? g.plays[i] : null);
    const pend = T ? (g.plays[i] && g.plays[i].length ? g.plays[i] : null) : (i === me ? g.myPlay : null);
    let slot;
    const early = !plays && g.early && g.early[i];
    if (early) slot = early.map(c => `<div class="slotc">${cardImg(cardSrc(i, c), "mid flip", `title="${esc(rank(c))}"`)}<span>REVEALED FIRST</span></div>`).join("");
    else if (plays) slot = plays.map(c => cardImg(cardSrc(i, c), "mid flip", `title="${esc(rank(c))}"`)).join("") + (g.called && g.called[i] !== undefined ? `<div class="called">called in ${an(rank(g.called[i]))} ${esc(rank(g.called[i]))}</div>` : "");
    else if (g.phase === "over") slot = "";
    else if (g.picked[i] || pend) {
      const face = pend && (i === me || (T && !hide));
      slot = face ? pend.map(c => `<div class="slotc">${cardImg(cardSrc(i, c), "mid")}<span>${i === me ? "YOUR CARD" : "PICKED"}</span></div>`).join("")
        : `<div class="slotc">${cardImg(backSrc(i), "mid")}<span>READY</span></div>`;
    } else slot = `<div class="mslot">${g.phase === "army" ? "" : "choosing…"}</div>`;
    const hand = opts.teacher ? (g.hands[i] || []).map(c => hide ? cardImg(backSrc(i), "xs") : cardImg(cardSrc(i, c), "xs", `title="${esc(rank(c))}"`)).join("")
      : i === me ? "" : (g.oppHands ? (g.oppHands[i] || []).map(c => cardImg(cardSrc(i, c), "xs")).join("") : Array(g.handN[i] || 0).fill(0).map(() => cardImg(backSrc(i), "xs")).join(""));
    const fd = g.fd && g.fd[i] && !["result", "over"].includes(g.phase) ? `<div class="meta">+${g.fd[i]} FACE DOWN</div>` : "";
    const acting = (g.acting || []).includes(i);
    const role = roles ? (roles.target === i ? `<div class="role tgt">🎯 ${i === me ? "YOU ARE THE TARGET" : "TARGET"}</div>`
      : roles.target >= 0 ? `<div class="role ally">🤝 ${i === me ? "YOU: ALLY" : me >= 0 && roles.target === me ? "ATTACKING YOU" : "ALLY"}</div>`
      : `<div class="role open">⚔ EVERYONE BATTLES</div>`) : "";
    return `<div class="seat ${i === me ? "me" : ""} ${roles && roles.target === i ? "is-tgt" : roles && roles.target >= 0 ? "is-ally" : ""}" style="--ac:${acol(i)}">${role}<div class="sh"><div><div class="snm">${esc(g.names[i]).toUpperCase()}${i === me ? ' <span class="you">YOU</span>' : ""}</div><div class="arm">${aname(i).toUpperCase()} ARMY</div></div>
      <div class="stag"><span>${g.score[i]}</span><small>/${g.target}</small></div></div><div class="meter"><div style="width:${Math.min(100, g.score[i] * 100 / g.target)}%"></div></div>
      <div class="splay">${slot}</div>${fd}${acting ? `<div class="acting">${g.phase === "call" ? "Spotter: calling in a card…" : g.actKinds && g.actKinds[i] === "burst" ? "Sunburst: picking a card to discard…" : g.actKinds && g.actKinds[i] === "peek" ? "Picking whose hand to see…" : "Field Repair: choosing a card…"}</div>` : ""}
      <div class="shand">${hand}</div><div class="counts"><span>Deck <b>${g.deckN[i] ?? 22}</b></span><span>Discard <b>${g.discardN[i] ?? 0}</b></span></div></div>`;
  };
  return `<div class="seats n${g.n}">${g.names.map((_, i) => seat(i)).join("")}</div>`;
}

// ----- card zoom: hover on a computer, press and hold on a phone or tablet -----
(function () {
  let el = null, timer = null, held = false, sx = 0, sy = 0;
  const hoverOK = () => window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const cardAt = t => t && t.closest ? t.closest("img.card") : null;
  function show(img, x, y, center) {
    hide();
    el = document.createElement("div"); el.className = "zoom" + (center ? " center" : "");
    el.innerHTML = `<img src="${img.src}" alt="">${img.title ? `<div>${esc(img.title.replace(/^(Play|Call in|Take back) the /, ""))}</div>` : ""}`;
    document.body.appendChild(el);
    if (!center) place(x, y);
  }
  function place(x, y) {
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    let left = x + 24; if (left + w > vw - 8) left = x - w - 24; if (left < 8) left = 8;
    let top = y - h / 2; top = Math.max(8, Math.min(top, vh - h - 8));
    el.style.left = left + "px"; el.style.top = top + "px";
  }
  function hide() { if (el) { el.remove(); el = null; } }
  document.addEventListener("mouseover", e => {
    const img = cardAt(e.target); if (!img || !hoverOK()) return;
    clearTimeout(timer); sx = e.clientX; sy = e.clientY;
    timer = setTimeout(() => show(img, sx, sy, false), 300);
  });
  document.addEventListener("mousemove", e => { sx = e.clientX; sy = e.clientY; if (el && !el.classList.contains("center")) place(sx, sy); });
  document.addEventListener("mouseout", e => { if (cardAt(e.target)) { clearTimeout(timer); hide(); } });
  document.addEventListener("mousedown", () => { clearTimeout(timer); hide(); });
  document.addEventListener("touchstart", e => {
    const img = cardAt(e.target); held = false; clearTimeout(timer); if (!img) return;
    timer = setTimeout(() => { held = true; show(img, 0, 0, true); }, 420);
  }, { passive: true });
  document.addEventListener("touchmove", () => { if (!held) clearTimeout(timer); }, { passive: true });
  document.addEventListener("touchend", e => { clearTimeout(timer); if (held) { e.preventDefault(); hide(); setTimeout(() => { held = false; }, 50); } });
  document.addEventListener("touchcancel", () => { clearTimeout(timer); hide(); held = false; });
  // a press and hold only looks at the card: it never plays it
  document.addEventListener("click", e => { if (held && cardAt(e.target)) { e.preventDefault(); e.stopPropagation(); held = false; } }, true);
  document.addEventListener("contextmenu", e => { if (cardAt(e.target)) e.preventDefault(); });
  window.addEventListener("scroll", hide, true);
})();
