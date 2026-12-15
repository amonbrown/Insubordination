// Insubordination engine for Melee (3 or 4 players) and the Special Forces expansion (2, 3 or 4 players).
// The classic 2-player Base game keeps using rules.js. Pure functions on plain JSON (so games can be saved).

export const BASE_ARMIES = ["cobalt", "jade", "amber", "onyx"];
export const SF_ARMIES = ["cobalt", "jade", "amber", "onyx", "garnet", "amethyst", "turquoise", "copper"];
export const EF_ARMIES = SF_ARMIES.concat(["slate", "citrine", "tourmaline", "sunstone", "bronze", "gold", "brass", "titanium"]);
export const GAME_KINDS = ["base", "sf", "ef"]; // Base (4 armies) · Special Forces (8 armies) · Elite Forces (all 16 armies)
export const SPECIALS = { cobalt: ["FLAG", "HOLD"], jade: ["VINES", "SCOUT"], amber: ["MIRAGE", "SAND"], onyx: ["SWAP", "PHANTOM"],
  garnet: ["STEAM", "BLITZ"], amethyst: ["INTERCEPT", "LIGHTNING"], turquoise: ["DIVE", "WING"], copper: ["TRAP", "FIELD"],
  slate: ["LANDSLIDE", "CORNER"], citrine: ["FLARE", "SUNBURST"], tourmaline: ["THORNS", "ROSEGUARD"], sunstone: ["SUNRISE", "RESCUE"],
  bronze: ["OLDTRICK", "VETERAN"], gold: ["KINGSGUARD", "CROWN"], brass: ["FANFARE", "REVEILLE"], titanium: ["LIGHTARMOR", "TITAN"] };
// listed rank of each special (null = no rank)
const SR = { FLAG: 8, HOLD: 5, VINES: 4, SCOUT: 3, PHANTOM: 8, SWAP: 0, MIRAGE: null, SAND: null, STEAM: 8, BLITZ: 8, INTERCEPT: 6, LIGHTNING: 7, TRAP: null, FIELD: 4, DIVE: 5, WING: 6,
  LANDSLIDE: 8, CORNER: 6, FLARE: 3, SUNBURST: 8, THORNS: 4, ROSEGUARD: 7, SUNRISE: 7, RESCUE: 4, OLDTRICK: 2, VETERAN: 7, KINGSGUARD: 10, CROWN: 9, FANFARE: 7, REVEILLE: 5, LIGHTARMOR: 2, TITAN: 9 };
const POW = { FLAG: "flag", HOLD: "hold", VINES: "vines", SCOUT: "scout", PHANTOM: "noupset", SWAP: "swap", MIRAGE: "mirage", SAND: "sand", STEAM: "steam", BLITZ: "blitz",
  INTERCEPT: "intercept", LIGHTNING: "lightning", TRAP: "trap", FIELD: "field", DIVE: "dive", WING: "wing",
  LANDSLIDE: "landslide", CORNER: "corner", FLARE: "flare", SUNBURST: "sunburst", THORNS: "thorns", ROSEGUARD: "nosniper", SUNRISE: "sunrise", RESCUE: "rescue",
  OLDTRICK: "oldtrick", VETERAN: "veteran", KINGSGUARD: "nospy", CROWN: "crown", FANFARE: "fanfare", REVEILLE: "reveille", LIGHTARMOR: "lightarmor", TITAN: "titan" };
export const SNAME = { FLAG: "Flagship", HOLD: "Naval Blockade", VINES: "Vines", SCOUT: "Scout", PHANTOM: "Phantom", SWAP: "Spotter", MIRAGE: "Mirage", SAND: "Sandstorm",
  STEAM: "Steamroller", BLITZ: "Blitz", INTERCEPT: "Intercept", LIGHTNING: "Lightning Strike", TRAP: "Booby Trap", FIELD: "Field Repair", DIVE: "Dive Bomb", WING: "Wingman",
  LANDSLIDE: "Rampart Drop", CORNER: "Cornerstone", FLARE: "Flare", SUNBURST: "Sunburst", THORNS: "Thorns", ROSEGUARD: "Rose Guard", SUNRISE: "Sunrise", RESCUE: "Rescue",
  OLDTRICK: "Old Trick", VETERAN: "Veteran", KINGSGUARD: "King's Guard", CROWN: "Crown", FANFARE: "Fanfare", REVEILLE: "Reveille", LIGHTARMOR: "Light Armor", TITAN: "Anvil" };
const N = { 1: "Saboteur", 2: "Spy", 3: "Sniper", 4: "Corporal", 5: "Sergeant", 6: "Lieutenant", 7: "Captain", 8: "Colonel", 9: "General", 10: "Marshal", 11: "Commander" };
export const cname = c => typeof c === "string" ? SNAME[c] || c : N[c] || "?";
export const TARGET = { 2: 10, 3: 12, 4: 14 };

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const listed = c => typeof c === "string" ? SR[c] : c;

// ---------- setup ----------
export function createMulti(id, sids, names, opts = {}) {
  const n = sids.length;
  const game = GAME_KINDS.includes(opts.game) ? opts.game : opts.sf ? "sf" : "base";
  const g = { kind: "multi", id, sids, names, n, game, sf: game !== "base", target: opts.target || TARGET[n] || 10,
    pool: (game === "ef" ? EF_ARMIES : game === "sf" ? SF_ARMIES : BASE_ARMIES).slice(), armies: Array(n).fill(null),
    decks: [], hands: [], disc: [], score: Array(n).fill(0), round: 0, phase: "army",
    fx: Array.from({ length: n }, () => ({ extra: 0, bonus: 0, wing: false, repair: false })), intel: Array(n).fill(null),
    t: null, log: [], final: null, startedAt: Date.now(), endedAt: null };
  return g;
}
// a player claims an army; first come, first served. Returns an error message or null.
export function claimArmy(g, i, army) {
  if (g.phase !== "army") return "Armies are already chosen.";
  if (!g.pool.includes(army)) return "That army isn't in this game.";
  if (g.armies[i]) return "You already chose an army.";
  const k = g.armies.indexOf(army);
  if (k >= 0) return `${g.names[k]} already took that army. Pick a different one.`;
  g.armies[i] = army;
  return null;
}
export function allChosen(g) { return g.armies.every(Boolean); }
export function beginMulti(g) {
  for (let i = 0; i < g.n; i++) {
    const d = []; for (let r = 1; r <= 11; r++) d.push(r, r);
    if (g.sf) d.push(...SPECIALS[g.armies[i]]);
    g.decks[i] = shuffle(d); g.hands[i] = []; g.disc[i] = [];
  }
  g.phase = "dealt"; startRound(g);
}

function freshTable(n) { return { level: 0, plays: Array(n).fill(null), need: Array(n).fill(1), pot: Array.from({ length: n }, () => []), fd: Array(n).fill(0),
  hist: [], res: null, tie: null, act: null, mir: Array(n).fill(false), notes: [], wingRound: false, first: {} }; }

// hand size: 3 cards in the original 2-player base game (Cobalt vs Jade), 4 in Melee, Special Forces and Elite Forces
export function handSize(g) { return (g.game || (g.sf ? "sf" : "base")) === "base" && g.n === 2 ? 3 : 4; }
export function startRound(g) {
  if (g.phase === "over") return;
  for (let i = 0; i < g.n; i++) {
    const cap = handSize(g) + (g.fx[i].extra || 0); g.fx[i].extra = 0;
    while (g.hands[i].length < cap && g.decks[i].length) g.hands[i].push(g.decks[i].pop());
  }
  if (g.hands.some(h => h.length === 0)) { endMulti(g, "out"); return; }
  g.round++; g.t = freshTable(g.n); g.phase = "choose";
  for (let i = 0; i < g.n; i++) { // Reveille: the players it beat reveal first this round
    const r = g.fx[i].rev; g.fx[i].rev = null;
    if (r && r.length) g.t.first[i] = [...new Set(r.filter(j => j !== i))];
  }
  for (let i = 0; i < g.n; i++) {
    if (g.fx[i].wing && g.hands[i].length >= 2) { g.t.need[i] = 2; g.t.wingRound = true; }
    g.fx[i].wing = false;
  }
}

const done = (g, j) => (g.t.plays[j] || []).length >= g.t.need[j];
// a Reveille player waits until the players it beat have picked (they reveal first)
export function waitingOn(g, i) { const f = g.phase === "choose" && g.t.first && g.t.first[i]; return f ? f.filter(j => !done(g, j)) : []; }
export function canPick(g, i) { return (g.phase === "choose" || g.phase === "siege") && (g.t.plays[i] || []).length < g.t.need[i] && !waitingOn(g, i).length; }
export function pickCard(g, i, c) {
  if (!canPick(g, i)) return false;
  const k = g.hands[i].findIndex(x => x === c); if (k < 0) return false;
  g.hands[i].splice(k, 1); (g.t.plays[i] = g.t.plays[i] || []).push(c); g.t.pot[i].push(c);
  return true;
}
export function allPicked(g) { return g.t.plays.every((p, i) => p && p.length >= g.t.need[i]); }

// ---------- fighters ----------
function F(card, bonus = 0) {
  const l = listed(card);
  return { card, listed: l, powers: typeof card === "string" ? [POW[card]] : [], rank: l === null ? null : l + (l ? bonus : 0) };
}
const has = (f, p) => f.powers.includes(p);

// one battle. Returns [winner 0|1|null, points, kind]. melee = Melee scoring changes.
function compare(a, b, melee) {
  for (const [x, y, wi] of [[a, b, 0], [b, a, 1]]) {
    if (has(x, "trap") && y.card === "PHANTOM") return [1 - wi, 1, "battle"];
    if (has(x, "trap")) {
      const r = y.rank;
      if (r === null || r === 0 || r >= 6) return [wi, has(y, "titan") ? 1 : 2, "trap"];
      let p = r === 4 ? 2 : 1; if (has(y, "steam")) p = 2; if (melee && has(y, "vines")) p = 1;
      if (has(x, "hold")) p = 0;
      return [1 - wi, p, r === 4 ? "underdog" : "battle"];
    }
  }
  let ra = a.rank, rb = b.rank;
  if (has(a, "vines")) rb -= 3;
  if (has(b, "vines")) ra -= 3;
  const ups = (x, rx, y, ry) => !has(y, "noupset") && !has(y, "veteran") && !(has(y, "nospy") && (rx === 2 || has(x, "dive"))) && ((((rx === 1 || rx === 2) || has(x, "dive")) && ry >= 9) || (has(x, "oldtrick") && ry === 8) || (rx === 3 && (ry === 7 || ry === 8 || (ry === 6 && has(x, "flare"))) && !has(y, "nosniper")));
  if (ra === rb) { if (has(a, "sunrise") && !has(b, "sunrise")) return [0, 1, "sunrise"]; if (has(b, "sunrise") && !has(a, "sunrise")) return [1, 1, "sunrise"]; return [null, 0, "standoff"]; }
  if ((has(a, "corner") && rb - ra >= 4) || (has(b, "corner") && ra - rb >= 4)) return [null, 0, "wall"];
  if ((has(a, "lightarmor") && rb === 3) || (has(b, "lightarmor") && ra === 3)) return [null, 0, "wall"];
  let w, p, k;
  if (ups(a, ra, b, rb)) { w = 0; p = 2; k = "upset"; }
  else if (ups(b, rb, a, ra)) { w = 1; p = 2; k = "upset"; }
  else { w = ra > rb ? 0 : 1; const wf = w === 0 ? a : b; if (wf.listed === 4) { p = 2; k = "underdog"; } else { p = 1; k = "battle"; } }
  const win = w === 0 ? a : b, lose = w === 0 ? b : a;
  if (melee && has(win, "vines")) p = 1;
  if (has(win, "lightning")) p *= 2;
  if (has(win, "steam") || has(win, "fanfare")) p = Math.max(p, 2);
  if (has(win, "crown") && lose.rank >= 6) p += 1;
  if (has(lose, "titan")) p = Math.max(0, p - 1);
  if (has(lose, "hold") || has(lose, "rescue")) p = 0;
  return [w, p, k];
}

// score every battle for a table of fighters (fs[i] = list of fighters). Returns {gains, battles, won, siege}
function score(g, fs, mult) {
  const n = g.n, melee = n > 2, gains = Array(n).fill(0), battles = [], won = new Set();
  const lead = fs.map(l => Math.max(...l.map(f => f.rank)));
  let pairs = [];
  if (n === 2) pairs = [[0, 1]];
  else {
    const low = Math.min(...lead), L = lead.filter(x => x === low).length === 1 ? lead.indexOf(low) : -1;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (L < 0 || i === L || j === L) pairs.push([i, j]);
  }
  for (const [i, j] of pairs) for (const a of fs[i]) for (const b of fs[j]) {
    let [w, p, k] = compare(a, b, melee);
    const rec = { i, j, ci: a.card, cj: b.card, w: w === null ? null : (w === 0 ? i : j), p: 0, k };
    if (w !== null) {
      const wi = w === 0 ? i : j, li = w === 0 ? j : i, wf = w === 0 ? a : b, lf = w === 0 ? b : a;
      if (melee && p && has(wf, "mirage")) p += 1;
      if (melee && has(lf, "hold")) { gains[li] += mult; rec.hold = mult; }
      if (has(lf, "thorns")) { gains[li] += mult; rec.thorns = mult; }
      rec.wf = wf; rec.lf = lf; rec.wi = wi; rec.li = li;
      rec.p = p * mult; gains[wi] += p * mult; won.add(wi);
    }
    battles.push(rec);
  }
  return { gains, battles, won, lead };
}

// ---------- the reveal ----------
// all cards are in. Works out every special power in order, then scores (or starts a siege, or asks a Spotter to call in a card).
export function reveal(g, st) {
  const t = g.t, n = g.n, bonus = t.level === 0 ? g.fx.map(x => x.bonus) : Array(n).fill(0);
  if (t.level === 0) g.fx.forEach(x => { x.bonus = 0; });
  t.hist.push({ level: t.level, plays: t.plays.map(p => p.slice()) });
  for (const p of t.plays) for (const c of p) if (typeof c === "number" && st) st.cards[c].played++;
  // 1. Sandstorm cancels the round
  if (t.plays.some(p => p.includes("SAND"))) {
    const who = t.plays.findIndex(p => p.includes("SAND"));
    t.res = { k: "sandstorm", gains: Array(n).fill(0), battles: [], notes: [`${g.names[who]}'s Sandstorm cancels the round. Nobody scores.`] };
    return finishRound(g, st);
  }
  const fs = t.plays.map((p, i) => p.map(c => F(c, bonus[i])));
  if (n > 2) for (const l of fs) for (const f of l) if (f.card === "PHANTOM") f.rank += 1;
  for (let i = 0; i < n; i++) for (const f of fs[i]) if (has(f, "veteran") && g.score[i] < Math.max(...g.score.filter((_, j) => j !== i))) f.rank += 2;
  t.fs = fs; t.notes = [];
  // 2. Intercept steals a special power, or wiretaps a hand
  for (let i = 0; i < n; i++) for (const f of fs[i]) {
    if (!has(f, "intercept")) continue;
    const cands = [];
    for (let j = 0; j < n; j++) if (j !== i) for (const o of fs[j]) if (o.powers.length && !has(o, "intercept")) cands.push([j, o]);
    if (cands.length) {
      let best = null;
      for (const [j, o] of cands) { // steal whichever power helps most this round
        const sf = { ...f, powers: f.powers.filter(p => p !== "intercept").concat(o.powers) }, so = { ...o, powers: [], rank: o.rank === null ? 0 : o.rank };
        const tmp = fs.map((l, x) => l.map(y => y === f ? sf : y === o ? so : y)).map(l => l.map(y => ({ ...y, rank: y.rank === null || has(y, "swap") ? 0 : y.rank })));
        const { gains } = score(g, tmp, 1); const v = gains[i] - Math.max(...gains.filter((_, x) => x !== i));
        if (!best || v > best[0]) best = [v, j, o];
      }
      const [, j, o] = best;
      t.notes.push(`${g.names[i]}'s Intercept steals the power of ${g.names[j]}'s ${cname(o.card)}.`);
      f.powers = f.powers.filter(p => p !== "intercept").concat(o.powers); o.powers = []; if (o.rank === null) o.rank = 0;
    } else {
      f.powers = f.powers.filter(p => p !== "intercept");
      t.notes.push(`${g.names[i]}'s Intercept finds nothing to steal, so it wiretaps the leader's hand.`);
      spyLook(g, i, "Wiretap", "Wiretap");
    }
  }
  // 3. Spotter: its player calls in a card from their hand (not High Command)
  const act = {};
  for (let i = 0; i < n; i++) fs[i].forEach((f, k) => {
    if (!has(f, "swap")) return;
    const opts = g.hands[i].filter(c => c !== "SAND");
    if (opts.length) act[i] = { kind: "call", k, opts: [...new Set(opts)] };
    else { f.powers = f.powers.filter(p => p !== "swap"); f.rank = 0; t.notes.push(`${g.names[i]}'s Spotter has no card to call in, so it loses to every card.`); }
  });
  if (Object.keys(act).length) { t.act = act; g.phase = "call"; return; }
  return afterCalls(g, st);
}
function spyCands(g, i) { // every opponent tied for the most points
  const o = [...Array(g.n).keys()].filter(j => j !== i), top = Math.max(...o.map(j => g.score[j])); return o.filter(j => g.score[j] === top);
}
function spyLook(g, i, why, who) { // show the leader's hand now, or ask which tied leader to look at (between rounds)
  const c = spyCands(g, i);
  if (c.length === 1) { const j = c[0]; g.intel[i] = { from: j, cards: g.hands[j].slice(), why }; g.t.notes.push(`${g.names[i]}'s ${who} sees ${g.names[j]}'s hand.`); }
  else { g.fx[i].peek = { opts: c, why }; g.t.notes.push(`${g.names[i]}'s ${who}: ${c.map(j => g.names[j]).join(" and ")} are tied for the lead, so ${g.names[i]} picks whose hand to see.`); }
}
function spyTarget(g, i) { // who a Scout or Wiretap looks at: the only opponent, or the leading opponent in Melee
  let best = -1; for (let j = 0; j < g.n; j++) if (j !== i && (best < 0 || g.score[j] > g.score[best])) best = j; return best;
}
// a Spotter's player called in card c
export function callIn(g, i, c, st) {
  const t = g.t; if (g.phase !== "call" || !t.act || !t.act[i] || t.act[i].kind !== "call") return false;
  if (!t.act[i].opts.includes(c)) return false;
  const k = g.hands[i].indexOf(c); if (k < 0) return false;
  g.hands[i].splice(k, 1); t.pot[i].push(c);
  if (g.decks[i].length) g.hands[i].push(g.decks[i].pop()); // Spotter: draw a card to replace the one called in
  const old = t.fs[i][t.act[i].k], nf = F(c, 0); nf.powers = nf.powers.concat(old.powers.filter(p => p !== "swap"));
  t.fs[i][t.act[i].k] = nf; t.called = t.called || {}; t.called[i] = c;
  if (typeof c === "number" && st) st.cards[c].played++;
  t.notes.push(`${g.names[i]}'s Spotter calls in ${/^[AEIOU]/.test(cname(c)) ? "an" : "a"} ${cname(c)}.`);
  delete t.act[i];
  if (!Object.keys(t.act).length) { t.act = null; afterCalls(g, st); }
  return true;
}
function afterCalls(g, st) {
  const t = g.t, n = g.n, fs = t.fs, melee = n > 2;
  // 4. Scout shows a hand
  for (let i = 0; i < n; i++) for (const f of fs[i]) if (has(f, "scout") || has(f, "flare")) {
    spyLook(g, i, "Scout", has(f, "flare") ? "Flare" : "Scout");
  }
  // Booby Trap has no rank: rank 0 in 2-player, counts as a Sergeant in Melee when finding the target
  for (const l of fs) for (const f of l) if (f.rank === null && has(f, "trap")) f.rank = melee ? 5 : 0;
  // 5. Mirage copies a card
  let mirage = false;
  for (let i = 0; i < n; i++) for (const f of fs[i]) if (has(f, "mirage")) {
    const others = []; for (let j = 0; j < n; j++) if (j !== i) for (const o of fs[j]) if (o.rank !== null) others.push(o);
    const top = others.sort((a, b) => b.rank - a.rank)[0];
    f.rank = top ? top.rank : 0; mirage = true; if (t.level === 0) t.mir[i] = true;
    if (top) t.notes.push(`${g.names[i]}'s Mirage copies the ${cname(top.card)}.`);
  }
  for (const l of fs) for (const f of l) if (f.rank === null) f.rank = 0;
  // 6. the battle
  const wing = t.wingRound && t.level === 0;
  const mult = melee ? [1, 2, 3][t.level] : 1;
  const r = score(g, fs, mult);
  const tie = !wing && (n === 2 ? (r.battles[0].w === null && r.battles[0].k === "standoff") || (mirage && t.level === 0) : r.lead.every(x => x === r.lead[0]));
  if (tie) {
    if (st) { if (t.level === 0) st.sieges++; else if (t.level === 1) st.reinforcements++; }
    if (t.level === 2) { t.res = { k: "stalemate", gains: Array(n).fill(0), battles: r.battles, notes: t.notes.concat(["Tied three times: stalemate. Nobody scores."]) }; if (st) st.stalemates++; return finishRound(g, st); }
    const short = g.decks.some(d => d.length < 2) || g.hands.some(h => h.length < 1);
    if (short) { t.res = { k: "nosiege", gains: Array(n).fill(0), battles: r.battles, notes: t.notes.concat(["A siege can't be finished, so the game ends."]) }; finishRound(g, st); endMulti(g, "siege"); return; }
    t.level++;
    for (let i = 0; i < n; i++) { for (let q = 0; q < 2; q++) t.pot[i].push(g.decks[i].pop()); t.fd[i] += 2; }
    t.tie = { level: t.level, rank: r.lead[0], mirage: mirage && t.level === 1, notes: t.notes.slice() };
    g.phase = "siege-reveal"; return;
  }
  let gains = r.gains;
  if (n === 2 && t.level > 0 && r.battles[0].w !== null) { // a 2-player siege scores 2 (or 3), +1 for a Mirage, doubled by Lightning Strike, 0 if the loser held the line
    const b = r.battles[0], wi = b.w, wf = fs[wi][0], lf = fs[1 - wi][0];
    let p = (t.level === 1 ? 2 : 3) + (t.mir[wi] ? 1 : 0);
    if (has(wf, "lightning")) p *= 2;
    if (has(lf, "hold")) p = 0;
    gains = [0, 0]; gains[wi] = p; b.p = p; b.k = t.level === 1 ? "siege" : "reinforcements";
    if (st) st.siegeWins++;
  }
  for (const b of r.battles) {
    if (b.w === null || !st) continue;
    if (["battle", "upset", "underdog"].includes(b.k)) st[b.k]++;
    const wc = b.w === b.i ? b.ci : b.cj; if (typeof wc === "number") st.cards[wc].won++;
  }
  t.res = { k: melee && t.level ? (t.level === 1 ? "siege" : "reinforcements") : "round", gains, battles: r.battles, notes: t.notes, mult };
  // 7. after the battle: new-army powers that act on the player each card beat
  if (!(n === 2 && t.level > 0 && gains.every(x => x === 0))) for (const b of r.battles) {
    if (b.w === null || !b.wf) continue;
    if (has(b.wf, "landslide")) for (let q = 0; q < 2 && g.decks[b.li].length; q++) g.disc[b.li].push(g.decks[b.li].pop());
    if (has(b.wf, "sunburst")) (g.fx[b.wi].burst = g.fx[b.wi].burst || []).push(b.li);
    if (has(b.lf, "rescue")) g.fx[b.li].extra = 1;
    if (has(b.wf, "reveille")) (g.fx[b.wi].rev = g.fx[b.wi].rev || []).push(b.li);
  }
  for (const b of r.battles) { delete b.wf; delete b.lf; }
  for (let i = 0; i < n; i++) {
    const pw = new Set(fs[i].flatMap(f => f.powers));
    if (r.won.has(i)) {
      if (pw.has("flag")) { g.fx[i].extra = 1; t.notes.push(`${g.names[i]}'s Flagship draws 1 extra card.`); }
      if (pw.has("blitz")) { g.fx[i].bonus = 1; t.notes.push(`${g.names[i]}'s Blitz: next card counts 1 rank higher.`); }
      if (pw.has("wing")) { g.fx[i].wing = true; t.notes.push(`${g.names[i]}'s Wingman: next round, play two cards.`); }
    }
    if (pw.has("field")) g.fx[i].repair = true;
  }
  return finishRound(g, st);
}
function finishRound(g, st) {
  const t = g.t;
  for (let i = 0; i < g.n; i++) { g.score[i] += t.res.gains[i]; g.disc[i].push(...t.pot[i]); t.pot[i] = []; }
  if (st) st.rounds++;
  g.log.unshift({ r: g.round, h: t.hist.slice(), res: { k: t.res.k, gains: t.res.gains, notes: t.res.notes }, sc: g.score.slice() });
  if (g.log.length > 30) g.log.length = 30;
  if (g.phase === "over") return;
  g.phase = "result";
  if (Math.max(...g.score) >= g.target) endMulti(g, "ten");
}
export function toSiege(g) {
  if (g.phase !== "siege-reveal") return false;
  g.t.plays = Array(g.n).fill(null); g.t.need = Array(g.n).fill(1); g.phase = "siege"; return true;
}
// after a result: Field Repair players take a card back and Sunburst players pick a card to discard, then the next round starts
function pendingActs(g) {
  const act = {};
  for (let i = 0; i < g.n; i++) if (g.fx[i].repair) {
    g.fx[i].repair = false;
    const opts = [...new Set(g.disc[i].filter(c => c !== "FIELD"))];
    if (opts.length) act[i] = { kind: "repair", opts };
  }
  for (let i = 0; i < g.n; i++) if (!act[i] && g.fx[i].peek) { act[i] = { kind: "peek", opts: g.fx[i].peek.opts, why: g.fx[i].peek.why }; g.fx[i].peek = null; }
  for (let i = 0; i < g.n; i++) while (!act[i] && g.fx[i].burst && g.fx[i].burst.length) {
    const j = g.fx[i].burst.shift();
    if (g.hands[j].length) act[i] = { kind: "burst", from: j, opts: [...new Set(g.hands[j])] };
  }
  return act;
}
export function nextRound(g) {
  if (g.phase !== "result") return false;
  const act = pendingActs(g);
  if (Object.keys(act).length) { g.t.act = act; g.phase = "repair"; return true; }
  g.t.act = null;
  for (let i = 0; i < g.n; i++) if (g.intel[i] && g.intel[i].used) g.intel[i] = null; else if (g.intel[i]) g.intel[i].used = true;
  startRound(g); return true;
}
function actDone(g, i) { delete g.t.act[i]; if (!Object.keys(g.t.act).length) { g.t.act = null; g.phase = "result"; nextRound(g); } }
export function repair(g, i, c) {
  const t = g.t; if (g.phase !== "repair" || !t.act || !t.act[i] || t.act[i].kind !== "repair") return false;
  const k = g.disc[i].indexOf(c); if (k < 0 || c === "FIELD") return false;
  g.disc[i].splice(k, 1); g.hands[i].push(c); actDone(g, i);
  return true;
}
export function peek(g, i, j) { // Scout, Flare or Wiretap: pick which tied leader shows you their hand
  const t = g.t; if (g.phase !== "repair" || !t.act || !t.act[i] || t.act[i].kind !== "peek" || !t.act[i].opts.includes(j)) return false;
  g.intel[i] = { from: j, cards: g.hands[j].slice(), why: t.act[i].why }; actDone(g, i);
  return true;
}
export function burst(g, i, c) { // Sunburst: the winner picks a card from the loser's hand to discard
  const t = g.t; if (g.phase !== "repair" || !t.act || !t.act[i] || t.act[i].kind !== "burst") return false;
  const j = t.act[i].from, k = g.hands[j].indexOf(c); if (k < 0) return false;
  g.disc[j].push(g.hands[j].splice(k, 1)[0]); actDone(g, i);
  return true;
}
export function endMulti(g, why) {
  if (g.phase === "over") return;
  g.phase = "over"; g.final = { why }; g.endedAt = Date.now();
}
// the single winner, or -1 for a tie at the top
export function winnerOfMulti(g) { const top = Math.max(...g.score), w = g.score.filter(x => x === top).length === 1 ? g.score.indexOf(top) : -1; return w; }

function counts(deck) { const c = {}; for (const x of deck) c[x] = (c[x] || 0) + 1; return c; }
const SHOWN = ["result", "siege-reveal", "call", "repair"];
export function viewMulti(g, i, opts = {}) {
  const t = g.t || freshTable(g.n);
  const shown = SHOWN.includes(g.phase) || (g.phase === "over" && t.plays.every(Boolean));
  const myAct = t.act && t.act[i] ? t.act[i] : null;
  const first = (g.phase === "choose" && t.first) || {};
  const early = {}; for (const j of first[i] || []) if (done(g, j)) early[j] = t.plays[j]; // Reveille: cards revealed to me first
  const revealTo = Object.keys(first).map(Number).filter(h => first[h].includes(i));
  return { multi: true, id: g.id, me: i, n: g.n, game: g.game || (g.sf ? "sf" : "base"), sf: g.sf, names: g.names, early, waitOn: waitingOn(g, i), revealTo, armies: g.armies, pool: g.pool, score: g.score, target: g.target, round: g.round, phase: g.phase,
    deckN: g.decks.map(d => d.length), discardN: g.disc.map(d => d.length), hand: (g.hands[i] || []).slice(), handN: g.hands.map(h => (h || []).length),
    level: t.level, need: t.need, picked: t.plays.map((p, k) => !!p && p.length >= t.need[k]), myPlay: t.plays[i], plays: shown ? t.plays : null,
    fd: t.fd, res: t.res, tie: t.tie, final: g.final, log: g.log.slice(0, 12),
    act: myAct, acting: t.act ? Object.keys(t.act).map(Number) : [], actKinds: t.act ? Object.fromEntries(Object.entries(t.act).map(([k, v]) => [k, v.kind])) : {}, called: t.called || null,
    intel: g.phase === "choose" || g.phase === "siege" ? g.intel[i] : null, fx: g.fx[i],
    oppHands: g.phase === "over" ? g.hands : null,
    army: opts.army && g.decks[i] ? counts(g.decks[i]) : null, disc: myAct && myAct.kind === "repair" ? g.disc[i].slice() : null };
}
export function teacherMulti(g) {
  const t = g.t || freshTable(g.n);
  return { multi: true, id: g.id, sids: g.sids, n: g.n, game: g.game || (g.sf ? "sf" : "base"), sf: g.sf, names: g.names, armies: g.armies, pool: g.pool, score: g.score, target: g.target, round: g.round, phase: g.phase,
    deckN: g.decks.map(d => d.length), discardN: g.disc.map(d => d.length), hands: g.hands, level: t.level, need: t.need, plays: t.plays, picked: t.plays.map((p, k) => !!p && p.length >= t.need[k]),
    fd: t.fd, res: t.res, tie: t.tie, final: g.final, log: g.log.slice(0, 8), acting: t.act ? Object.keys(t.act).map(Number) : [], actKinds: t.act ? Object.fromEntries(Object.entries(t.act).map(([k, v]) => [k, v.kind])) : {}, called: t.called || null,
    startedAt: g.startedAt, endedAt: g.endedAt };
}
