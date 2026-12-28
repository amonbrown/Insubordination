// Insubordination engine for Melee (3 or 4 players) and every expansion: Special Forces, Elite Forces, Allied Forces, Covert Forces (2, 3 or 4 players).
// The classic 2-player Base game keeps using rules.js. Pure functions on plain JSON (so games can be saved).

export const BASE_ARMIES = ["cobalt", "jade", "amber", "onyx"];
export const SF_ARMIES = ["cobalt", "jade", "amber", "onyx", "garnet", "amethyst", "turquoise", "copper"];
export const EF_ARMIES = SF_ARMIES.concat(["slate", "citrine", "tourmaline", "sunstone", "bronze", "gold", "brass", "titanium"]);
export const AF_ARMIES = ["emerald", "peridot", "aquamarine", "pearl", "malachite", "carnelian", "iron", "ruby"];
export const CF_ARMIES = ["lapis", "opal", "morganite", "moonstone", "silver", "obsidian", "sapphire", "platinum"];
export const ELITE_ARMIES = ["slate", "citrine", "tourmaline", "sunstone", "bronze", "gold", "brass", "titanium"];
export const ALL_ARMIES = EF_ARMIES.concat(AF_ARMIES, CF_ARMIES);
// a game is "base", or the expansions it includes joined by "+" in this order: sf (Special Forces), ef (Elite Forces), af (Allied Forces), cf (Covert Forces)
export const EXPANSIONS = { sf: SF_ARMIES, ef: ELITE_ARMIES, af: AF_ARMIES, cf: CF_ARMIES };
export const EXP_KEYS = ["sf", "ef", "af", "cf"];
export const EXP_NAMES = { sf: "Special Forces", ef: "Elite Forces", af: "Allied Forces", cf: "Covert Forces" };
export function normGame(game) {
  if (game === "all") return EXP_KEYS.join("+");
  const ks = String(game || "").split("+").filter(k => EXP_KEYS.includes(k));
  return ks.length ? EXP_KEYS.filter(k => ks.includes(k)).join("+") : "base";
}
export function poolOf(game) { game = normGame(game); return game === "base" ? BASE_ARMIES.slice() : [...new Set(game.split("+").flatMap(k => EXPANSIONS[k]))]; }
export const GAME_KINDS = ["base", "sf", "ef", "af", "cf"]; // single choices; any mix of expansions also works (see normGame)
export const SPECIALS = { cobalt: ["FLAG", "HOLD"], jade: ["VINES", "SCOUT"], amber: ["MIRAGE", "SAND"], onyx: ["SWAP", "PHANTOM"],
  garnet: ["STEAM", "BLITZ"], amethyst: ["INTERCEPT", "LIGHTNING"], turquoise: ["DIVE", "WING"], copper: ["TRAP", "FIELD"],
  slate: ["LANDSLIDE", "CORNER"], citrine: ["FLARE", "SUNBURST"], tourmaline: ["THORNS", "ROSEGUARD"], sunstone: ["SUNRISE", "RESCUE"],
  bronze: ["OLDTRICK", "VETERAN"], gold: ["KINGSGUARD", "CROWN"], brass: ["FANFARE", "REVEILLE"], titanium: ["LIGHTARMOR", "TITAN"],
  emerald: ["OUTRIDER", "FLANK"], peridot: ["VOLLEY", "LONGSHOT"], aquamarine: ["LIFELINE", "SEARCH"], pearl: ["HIBERNATE", "ICEBRIDGE"],
  malachite: ["RAID", "AMBUSH"], carnelian: ["STANDFIRM", "COUNTER"], iron: ["SUPPLY", "SWITCH"], ruby: ["BACKDRAFT", "SCORCHED"],
  lapis: ["CODEBREAK", "SCRAMBLE"], opal: ["DISGUISE", "IMPOSTOR"], morganite: ["TRUCE", "CEASEFIRE"], moonstone: ["ORBITSCAN", "UPLINK"],
  silver: ["NIGHTWATCH", "SENTRY"], obsidian: ["SHATTER", "CUTTHROAT"], sapphire: ["BATTLEPLAN", "COUNCIL"], platinum: ["BRAVERY", "PROMOTION"] };
// listed rank of each special (null = no rank)
const SR = { FLAG: 8, HOLD: 5, VINES: 4, SCOUT: 3, PHANTOM: 8, SWAP: 0, MIRAGE: null, SAND: null, STEAM: 8, BLITZ: 8, INTERCEPT: 6, LIGHTNING: 7, TRAP: null, FIELD: 4, DIVE: 5, WING: 6,
  LANDSLIDE: 8, CORNER: 6, FLARE: 3, SUNBURST: 8, THORNS: 4, ROSEGUARD: 7, SUNRISE: 7, RESCUE: 4, OLDTRICK: 2, VETERAN: 7, KINGSGUARD: 10, CROWN: 9, FANFARE: 7, REVEILLE: 5, LIGHTARMOR: 2, TITAN: 9,
  OUTRIDER: 5, FLANK: 6, VOLLEY: 3, LONGSHOT: 4, LIFELINE: 4, SEARCH: 5, HIBERNATE: 4, ICEBRIDGE: 5, RAID: 5, AMBUSH: 3, STANDFIRM: 4, COUNTER: 7, SUPPLY: 5, SWITCH: 6, BACKDRAFT: 6, SCORCHED: 0,
  CODEBREAK: 0, SCRAMBLE: 4, DISGUISE: 1, IMPOSTOR: 2, TRUCE: 0, CEASEFIRE: 5, ORBITSCAN: 5, UPLINK: 4, NIGHTWATCH: 0, SENTRY: 4, SHATTER: 8, CUTTHROAT: 1, BATTLEPLAN: 7, COUNCIL: 6, BRAVERY: 6, PROMOTION: 5 };
const POW = { FLAG: "flag", HOLD: "hold", VINES: "vines", SCOUT: "scout", PHANTOM: "noupset", SWAP: "swap", MIRAGE: "mirage", SAND: "sand", STEAM: "steam", BLITZ: "blitz",
  INTERCEPT: "intercept", LIGHTNING: "lightning", TRAP: "trap", FIELD: "field", DIVE: "dive", WING: "wing",
  LANDSLIDE: "landslide", CORNER: "corner", FLARE: "flare", SUNBURST: "sunburst", THORNS: "thorns", ROSEGUARD: "nosniper", SUNRISE: "sunrise", RESCUE: "rescue",
  OLDTRICK: "oldtrick", VETERAN: "veteran", KINGSGUARD: "nospy", CROWN: "crown", FANFARE: "fanfare", REVEILLE: "reveille", LIGHTARMOR: "lightarmor", TITAN: "titan",
  OUTRIDER: "outrider", FLANK: "flank", VOLLEY: "volley", LONGSHOT: "longshot", LIFELINE: "lifeline", SEARCH: "search", HIBERNATE: "hibernate", ICEBRIDGE: "icebridge",
  RAID: "raid", AMBUSH: "ambush", STANDFIRM: "standfirm", COUNTER: "counter", SUPPLY: "supply", SWITCH: "switch", BACKDRAFT: "backdraft", SCORCHED: "scorched",
  CODEBREAK: "codebreak", SCRAMBLE: "scramble", DISGUISE: "disguise", IMPOSTOR: "impostor", TRUCE: "truce", CEASEFIRE: "ceasefire", ORBITSCAN: "orbitscan", UPLINK: "uplink",
  NIGHTWATCH: "nightwatch", SENTRY: "sentry", SHATTER: "shatter", CUTTHROAT: "cutthroat", BATTLEPLAN: "battleplan", COUNCIL: "council", BRAVERY: "bravery", PROMOTION: "promotion" };
export const SNAME = { FLAG: "Flagship", HOLD: "Naval Blockade", VINES: "Vines", SCOUT: "Scout", PHANTOM: "Phantom", SWAP: "Spotter", MIRAGE: "Mirage", SAND: "Sandstorm",
  STEAM: "Steamroller", BLITZ: "Blitz", INTERCEPT: "Intercept", LIGHTNING: "Lightning Strike", TRAP: "Booby Trap", FIELD: "Field Repair", DIVE: "Dive Bomb", WING: "Wingman",
  LANDSLIDE: "Rampart Drop", CORNER: "Cornerstone", FLARE: "Flare", SUNBURST: "Sunburst", THORNS: "Thorns", ROSEGUARD: "Rose Guard", SUNRISE: "Sunrise", RESCUE: "Rescue",
  OLDTRICK: "Old Trick", VETERAN: "Veteran", KINGSGUARD: "King's Guard", CROWN: "Crown", FANFARE: "Fanfare", REVEILLE: "Reveille", LIGHTARMOR: "Light Armor", TITAN: "Anvil",
  OUTRIDER: "Outrider", FLANK: "Flanking Ride", VOLLEY: "Arrow Volley", LONGSHOT: "Longshot", LIFELINE: "Lifeline", SEARCH: "Search and Rescue", HIBERNATE: "Hibernate", ICEBRIDGE: "Ice Bridge",
  RAID: "Raid", AMBUSH: "Canyon Ambush", STANDFIRM: "Stand Firm", COUNTER: "Counterstrike", SUPPLY: "Supply Train", SWITCH: "Track Switch", BACKDRAFT: "Backdraft", SCORCHED: "Scorched Earth",
  CODEBREAK: "Codebreak", SCRAMBLE: "Scramble", DISGUISE: "Disguise", IMPOSTOR: "Impostor", TRUCE: "Truce", CEASEFIRE: "Ceasefire", ORBITSCAN: "Orbital Scan", UPLINK: "Uplink",
  NIGHTWATCH: "Night Watch", SENTRY: "Sentry Post", SHATTER: "Shatter", CUTTHROAT: "Cutthroat", BATTLEPLAN: "Battle Plan", COUNCIL: "Overrule", BRAVERY: "Bravery", PROMOTION: "Promotion" };
const N = { 1: "Saboteur", 2: "Spy", 3: "Sniper", 4: "Corporal", 5: "Sergeant", 6: "Lieutenant", 7: "Captain", 8: "Colonel", 9: "General", 10: "Marshal", 11: "Commander" };
export const cname = c => typeof c === "string" ? SNAME[c] || c : N[c] || "?";
export const TARGET = { 2: 10, 3: 14, 4: 16, 5: 26, 6: 32, 7: 38, 8: 44 }; // Melee goals went up by 2 with the bounty (Dec 2026)
export const MAX_PLAYERS = 8; // 5 to 8 players: free-for-all (no target), every card battles every other card

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const listed = c => typeof c === "string" ? SR[c] : c;

// ---------- setup ----------
export function createMulti(id, sids, names, opts = {}) {
  const n = sids.length;
  const game = normGame(opts.game || (opts.sf ? "sf" : "base"));
  const ffa = !!opts.ffa || n >= 5; // free-for-all: no target, every card battles every other card
  const g = { kind: "multi", id, sids, names, n, game, sf: game !== "base", target: opts.rounds ? 99999 : opts.target || TARGET[n] || 10,
    ffa, flat: !!opts.flat, maxRounds: opts.rounds || 0, // flat: upsets and underdog wins score 1. maxRounds: end after this many rounds instead of at a points goal
    pool: game === "base" && n > 4 ? SF_ARMIES.slice() : poolOf(game), armies: Array(n).fill(null), // the Base game has 4 armies, so 5-8 players use the 8 Special Forces armies, without special cards
    decks: [], hands: [], disc: [], score: Array(n).fill(0), round: 0, phase: "army",
    fx: Array.from({ length: n }, () => ({ extra: 0, bonus: 0, wing: false, repair: false })), intel: Array(n).fill(null), scan: Array(n).fill(null),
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
  // special cards in play? Everyone sees every army's specials before the first battle (rulebook setup: "Show your special cards")
  if (g.sf) { g.phase = "brief"; g.brief = { at: Date.now(), who: [] }; return; }
  g.phase = "dealt"; startRound(g);
}
export const BRIEF_MS = 30000; // the special-cards screen starts the game after 30 seconds, or sooner once everyone taps Ready
// player i taps Ready; the game starts once every seat in `need` is ready
export function briefReady(g, i, need) {
  if (g.phase !== "brief" || !g.brief) return false;
  if (!g.brief.who.includes(i)) g.brief.who.push(i);
  if (need.every(j => g.brief.who.includes(j))) startBattle(g);
  return true;
}
export function startBattle(g) { if (g.phase !== "brief") return false; g.brief = null; g.phase = "dealt"; startRound(g); return true; }

function freshTable(n) { return { level: 0, plays: Array(n).fill(null), need: Array(n).fill(1), pot: Array.from({ length: n }, () => []), fd: Array(n).fill(0),
  hist: [], res: null, tie: null, act: null, mir: Array(n).fill(false), notes: [], wingRound: false, first: {} }; }

// hand size: 3 cards in the original 2-player base game (Cobalt vs Jade), 4 in Melee, Special Forces and Elite Forces
export function handSize(g) { return normGame(g.game || (g.sf ? "sf" : "base")) === "base" && g.n === 2 ? 3 : 4; }
const inPlay = (g, i) => !g.sd || g.sd.includes(i);
export function startRound(g) {
  if (g.phase === "over") return;
  if (g.sdNew) { // sudden death starts: each tied player shuffles hand, deck and discard pile together
    g.sdNew = false;
    for (const i of g.sd) { g.decks[i] = shuffle(g.decks[i].concat(g.hands[i], g.disc[i])); g.hands[i] = []; g.disc[i] = []; g.fx[i] = { extra: 0, bonus: 0, wing: false, repair: false }; g.intel[i] = null; }
  }
  for (const x of g.fx) if (x.ice) { x.bonus = Math.max(x.bonus || 0, x.ice); x.ice = 0; }
  g.cease = !!g.ceaseNext; g.ceaseNext = false;
  for (const x of g.fx) { x.sentryNow = !!x.sentry; x.sentry = false; x.promoNow = !!x.promo; x.promo = false; }
  for (let i = 0; i < g.n; i++) {
    if (!inPlay(g, i)) continue;
    const cap = (g.fx[i].cap3 ? 3 : handSize(g)) + (g.fx[i].extra || 0); g.fx[i].extra = 0;
    while (g.hands[i].length < cap && g.decks[i].length) g.hands[i].push(g.decks[i].pop());
  }
  if (g.maxRounds && g.round >= g.maxRounds) { endMulti(g, "rounds"); return; }
  if (g.hands.some((h, i) => inPlay(g, i) && h.length === 0)) { endMulti(g, "out"); if (g.sdNew) startRound(g); return; }
  g.round++; g.t = freshTable(g.n); g.phase = "choose";
  for (let i = 0; i < g.n; i++) if (!inPlay(g, i)) { g.t.need[i] = 0; g.t.plays[i] = []; } // sitting out this sudden death
  for (let i = 0; i < g.n; i++) { // Reveille: the players it beat reveal first this round
    const r = g.fx[i].rev; g.fx[i].rev = null;
    if (r && r.length) g.t.first[i] = [...new Set(r.filter(j => j !== i))];
  }
  for (let i = 0; i < g.n; i++) {
    if (g.fx[i].wing && inPlay(g, i) && g.hands[i].length >= 2) { g.t.need[i] = 2; g.t.wingRound = true; }
    g.fx[i].wing = false;
  }
}

const done = (g, j) => (g.t.plays[j] || []).length >= g.t.need[j];
// a Reveille player waits until the players it beat have picked (they reveal first)
export function waitingOn(g, i) { const f = g.phase === "choose" && g.t.first && g.t.first[i]; return f ? f.filter(j => !done(g, j)) : []; }
export function canPick(g, i) { return (g.phase === "choose" || g.phase === "siege") && (g.t.plays[i] || []).length < g.t.need[i] && !waitingOn(g, i).length; }
export function pickCard(g, i, c, opt) {
  if (!canPick(g, i)) return false;
  const k = g.hands[i].findIndex(x => x === c); if (k < 0) return false;
  g.hands[i].splice(k, 1); (g.t.plays[i] = g.t.plays[i] || []).push(c); g.t.pot[i].push(c);
  if (c === "CODEBREAK" && (opt === "high" || opt === "low")) (g.t.cb = g.t.cb || {})[i] = opt;
  if (c === "DISGUISE" && (opt === "copy" || opt === "sab")) (g.t.dis = g.t.dis || {})[i] = opt;
  return true;
}
// the number card Disguise can copy: the top number card of your discard pile, or null
// the rank card Disguise can copy: the highest rank card in your discard pile, up to a Colonel (specials don't count), or null
export function disguiseCopy(g, i) { const d = (g.disc[i] || []).filter(c => typeof c === "number" && c <= 8); return d.length ? Math.max(...d) : null; }
export function allPicked(g) { return g.t.plays.every((p, i) => p && p.length >= g.t.need[i]); }

// ---------- fighters ----------
function F(card, bonus = 0) {
  const l = listed(card);
  return { card, listed: l, powers: typeof card === "string" ? [POW[card]] : [], rank: l === null ? null : l + (l ? bonus : 0) };
}
const has = (f, p) => f.powers.includes(p);

// one battle. Returns [winner 0|1|null, points, kind]. melee = Melee scoring changes.
let NOUPS = false;
let FLAT = false; // Battle Royale: upsets and underdog wins score 1 like any other win
function compare(a, b, melee) {
  for (const [x, y, wi] of [[a, b, 0], [b, a, 1]]) {
    if (has(x, "trap") && y.card === "PHANTOM") return [1 - wi, 1, "battle"];
    if (has(x, "trap")) {
      const r = y.rank;
      if (r === null || r === 0 || r >= 6) return [wi, has(y, "titan") ? 1 : 2, "trap"];
      let p = r === 4 && !FLAT ? 2 : 1; if (has(y, "steam")) p = 2; if (melee && has(y, "vines")) p = 1;
      if (has(x, "hold")) p = 0;
      return [1 - wi, p, r === 4 ? "underdog" : "battle"];
    }
  }
  for (const [x, y, wi] of [[a, b, 0], [b, a, 1]]) {
    if (has(x, "codebreak") && x.cbGuess) { const hi = y.rank >= 7; if ((x.cbGuess === "high") === hi) return [wi, melee ? 1 : 2, "codebreak"]; }
  }
  for (const [x, y, wi] of [[a, b, 0], [b, a, 1]]) if (has(x, "nightwatch") && !has(y, "nightwatch")) {
    if (y.rank >= 6) return [1 - wi, has(y, "longshot") ? 3 : y.listed === 4 && !FLAT ? 2 : 1, "battle"];
    return [wi, melee ? 1 : 2, "nightwatch"];
  }
  let ra = a.rank, rb = b.rank;
  if (has(a, "vines")) rb -= 3;
  if (has(b, "vines")) ra -= 3;
  const ups = (x, rx, y, ry) => !NOUPS && !has(y, "noupset") && !has(y, "veteran") && !(has(y, "nospy") && (rx === 1 || rx === 2 || has(x, "dive"))) && ((((rx === 1 || rx === 2) || has(x, "dive")) && ry >= 9) || (has(x, "oldtrick") && ry === 8) || (rx === 3 && (ry === 7 || ry === 8 || (ry === 6 && (has(x, "flare") || has(x, "volley"))) || (ry >= 9 && has(x, "ambush"))) && !has(y, "nosniper"))
    || (has(x, "impostor") && !false && ry >= (false ? 7 : 6) && ry <= 8 && !has(y, "nosniper")) || (has(x, "cutthroat") && ry >= 6) || (has(x, "bravery") && ry >= 9));
  if (ra === rb) { if (has(a, "sunrise") && !has(b, "sunrise")) return [0, 1, "sunrise"]; if (has(b, "sunrise") && !has(a, "sunrise")) return [1, 1, "sunrise"]; return [null, 0, "standoff"]; }
  if ((has(a, "corner") && rb - ra >= 4) || (has(b, "corner") && ra - rb >= 4)) return [null, 0, "wall"];
  if ((has(a, "lightarmor") && rb === 3) || (has(b, "lightarmor") && ra === 3)) return [null, 0, "wall"];
  let w, p, k;
  if (ups(a, ra, b, rb)) { w = 0; p = 2; k = "upset"; if (has(b, "counter")) { w = 1; k = "counter"; p = 1; } }
  else if (ups(b, rb, a, ra)) { w = 1; p = 2; k = "upset"; if (has(a, "counter")) { w = 0; k = "counter"; p = 1; } }
  else { w = ra > rb ? 0 : 1; const wf = w === 0 ? a : b; if (wf.listed === 4) { p = 2; k = "underdog"; } else { p = 1; k = "battle"; } }
  if (FLAT && (k === "upset" || k === "underdog")) p = 1;
  const win = w === 0 ? a : b, lose = w === 0 ? b : a;
  if (has(lose, "standfirm")) return [null, 0, "wall"];
  if (has(win, "longshot")) p = Math.max(p, 3);
  if (melee && has(win, "vines")) p = 1;
  if (has(win, "lightning")) p *= 2;
  if (has(win, "steam") || has(win, "fanfare")) p = Math.max(p, 2);
  if (has(win, "crown") && lose.rank >= 6) p += 1;
  if (has(lose, "titan")) p = Math.max(0, p - 1);
  if (has(lose, "hold") || has(lose, "rescue") || has(lose, "lightarmor")) p = 0; // Light Armor: if it loses, the winner scores 0
  return [w, p, k];
}

// score every battle for a table of fighters (fs[i] = list of fighters). Returns {gains, battles, won, siege}
function score(g, fs, mult) {
  const n = g.n, melee = n > 2, gains = Array(n).fill(0), battles = [], won = new Set();
  FLAT = !!g.flat;
  const lead = fs.map(l => l.length ? Math.max(...l.map(f => f.tgt !== undefined ? f.tgt : f.rank)) : Infinity); // Infinity: sitting out (sudden death)
  let targets = null;
  let pairs = [];
  if (n === 2) pairs = [[0, 1]];
  else if (g.ffa) { for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]); }
  else {
    let lead2 = lead.slice(); if (false) fs.forEach((l, x) => { if (l.some(f => has(f, "council"))) lead2[x] = 99; });
    const low = Math.min(...lead2), L = lead2.filter(x => x === low).length === 1 ? lead2.indexOf(low) : -1;
    // every card tied for the lowest is a target; each ally battles each target (targets don't battle each other, allies don't either)
    const T = L >= 0 ? [L] : lead2.map((x, i) => x === low ? i : -1).filter(i => i >= 0);
    targets = T;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (T.includes(i) !== T.includes(j)) pairs.push([i, j]);
    if (!false) for (let i = 0; i < n; i++) if (fs[i].some(f => has(f, "council"))) { // Overrule: pick the target that helps you most
      let bestT = L, bv = -99;
      const pickT = g.t && g.t.dec && g.t.dec.council ? g.t.dec.council[i] : undefined;
      if (pickT !== undefined) { bestT = pickT; bv = 1e9; }
      else for (let T = 0; T < n; T++) { if (T === i) continue; let v = 0;
        for (let x = 0; x < n; x++) if (x !== T) for (const a of fs[x]) for (const b of fs[T]) { const [w, p] = compare(a, b, true); const gx = w === 0 ? p : 0, gT = w === 1 ? p : 0; if (x === i) v += gx; else v -= gx / 2; if (x === i) v -= gT; }
        if (v > bv) { bv = v; bestT = T; } }
      pairs = []; for (let x = 0; x < n; x++) if (x !== bestT) pairs.push(x < bestT ? [x, bestT] : [bestT, x]);
      targets = [bestT];
      break;
    }
    for (let i = 0; i < n; i++) if (targets && targets.length && !targets.includes(i) && fs[i].some(f => has(f, "flank"))) { // Flanking Ride: battles one player you pick, instead of the target(s)
      let best = targets[0], bv = -9;
      const pickJ = g.t && g.t.dec && g.t.dec.flank ? g.t.dec.flank[i] : undefined;
      if (pickJ !== undefined) best = pickJ;
      else for (let j = 0; j < n; j++) if (j !== i) { let v = 0; for (const a of fs[i]) for (const b of fs[j]) { const [w, p] = compare(a, b, true); v += w === 0 ? p : w === 1 ? -p : 0; } if (v > bv) { bv = v; best = j; } }
      pairs = pairs.filter(([x, y]) => !((x === i && targets.includes(y)) || (y === i && targets.includes(x)))); pairs.push(i < best ? [i, best] : [best, i]);
    }
  }
  if (g.sd) pairs = pairs.filter(([i, j]) => g.sd.includes(i) && g.sd.includes(j)); // sudden death: only the tied players battle
  // the bounty (Melee): each battle won against the leader (most points; ties count) scores 1 extra. Not in a free-for-all or sudden death
  const top = Math.max(...g.score), leaders = new Set(melee && !g.ffa && !g.sd && top > 0 ? g.score.map((x, i) => x === top ? i : -1).filter(i => i >= 0) : []);
  const once = new Set(); // Battle Royale: Thorns and Mirage pay out once a round, not once per battle
  const off = f => g.ffa && (has(f, "sand") || has(f, "truce") || has(f, "scorched")); // Battle Royale: these cards sit the round out
  for (const [i, j] of pairs) for (const a of fs[i]) for (const b of fs[j]) {
    if (off(a) || off(b)) continue;
    let [w, p, k] = compare(a, b, melee);
    const rec = { i, j, ci: a.card, cj: b.card, w: w === null ? null : (w === 0 ? i : j), p: 0, k };
    if (w !== null) {
      const wi = w === 0 ? i : j, li = w === 0 ? j : i, wf = w === 0 ? a : b, lf = w === 0 ? b : a;
      if (melee && p && has(wf, "mirage") && !(g.ffa && once.has("m" + wi))) { p += 1; once.add("m" + wi); }
      if (melee && !g.ffa && has(lf, "hold")) { gains[li] += mult; rec.hold = mult; }
      if (has(lf, "thorns") && !(g.ffa && once.has("t" + li))) { gains[li] += mult; rec.thorns = mult; once.add("t" + li); }
      rec.wf = wf; rec.lf = lf; rec.wi = wi; rec.li = li;
      if (has(wf, "raid")) { gains[li] -= mult; rec.raid = mult; p = 0; }
      rec.p = p * mult; gains[wi] += p * mult; won.add(wi);
      if (leaders.has(li) && p > 0) { gains[wi] += 1; rec.p += 1; rec.bounty = 1; }
    }
    battles.push(rec);
  }
  return { gains, battles, won, lead, targets };
}

// ---------- the reveal ----------
// all cards are in. Works out every special power in order, then scores (or starts a siege, or asks a Spotter to call in a card).
export function reveal(g, st) {
  const t = g.t, n = g.n, bonus = t.level === 0 ? g.fx.map(x => x.bonus) : Array(n).fill(0);
  if (t.level === 0) g.fx.forEach(x => { x.bonus = 0; });
  t.hist.push({ level: t.level, plays: t.plays.map(p => p.slice()) });
  for (const p of t.plays) for (const c of p) if (typeof c === "number" && st) st.cards[c].played++;
  // 1. Sandstorm cancels the round
  if (!g.ffa && t.plays.some(p => p.includes("SAND"))) {
    const who = t.plays.findIndex(p => p.includes("SAND"));
    t.res = { k: "sandstorm", gains: Array(n).fill(0), battles: [], notes: [`${g.names[who]}'s Sandstorm cancels the round. Nobody scores.`] };
    return finishRound(g, st);
  }
  if (!g.ffa && t.plays.some(p => p.includes("TRUCE"))) {
    const who = t.plays.findIndex(p => p.includes("TRUCE"));
    const tg = Array(n).fill(1); if (n > 2) tg[who] = 2;
    t.res = { k: "truce", gains: tg, battles: [], notes: [`${g.names[who]}'s Truce: nobody battles, and everyone scores 1.`] };
    return finishRound(g, st);
  }
  NOUPS = !!g.cease;
  for (let i = 0; i < n; i++) if (t.level === 0 && t.plays[i].includes("LIFELINE")) {
    const top = Math.max(...g.score.filter((_, j) => j !== i));
    if (top - g.score[i] >= 3) { g.score[i] += 1; t.notes = t.notes || []; (t.life = t.life || []).push(i); }
  }
  const fs = t.plays.map((p, i) => p.map(c => F(c, bonus[i])));
  if (n > 2) for (const l of fs) for (const f of l) if (f.card === "PHANTOM") f.rank += 1;
  for (let i = 0; i < n; i++) if (t.level === 0) for (const f of fs[i]) {
    if (g.fx[i].sentryNow) f.powers = f.powers.concat(["noupset"]);
    if (g.fx[i].promoNow && f.rank !== null) { f.rank = f.rank < 9 ? 9 : Math.min(11, f.rank + 1); f.listed = f.rank; }
  }
  for (let i = 0; i < n; i++) for (const f of fs[i]) if (has(f, "codebreak")) { // call it before the reveal: guess the likelier half of what's left
    let lo = 0, hi = 0; for (let j = 0; j < n; j++) if (j !== i) for (const c of g.hands[j].concat(g.decks[j], t.plays[j])) { const r = listed(c); if (r !== null && r >= 7) hi++; else lo++; }
    f.cbGuess = (t.cb && t.cb[i]) || (hi > lo ? "high" : "low"); // the player's call (the computer guesses the likelier half)
  }
  for (let i = 0; i < n; i++) for (const f of fs[i]) if (has(f, "veteran") && g.score[i] < Math.max(...g.score.filter((_, j) => j !== i))) f.rank += 2;
  t.fs = fs; t.notes = []; t.dec = null; t.mirageNow = false;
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
  if (g.ffa && g.n > MAX_PLAYERS && c.length > 1) c.splice(0, c.length, c[Math.floor(Math.random() * c.length)]); // Battle Royale: a tie for first is picked at random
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
  if (melee) for (const l of fs) for (const f of l) if (has(f, "codebreak") || has(f, "nightwatch")) f.tgt = 5; // count as a Sergeant when finding the target
  // 5. Mirage copies a card
  let mirage = false;
  for (let i = 0; i < n; i++) for (const f of fs[i]) if (has(f, "mirage")) {
    const others = []; for (let j = 0; j < n; j++) if (j !== i) for (const o of fs[j]) if (o.rank !== null) others.push(o);
    const top = others.sort((a, b) => b.rank - a.rank)[0];
    f.rank = top ? top.rank : 0; mirage = true; t.mirageNow = true; if (t.level === 0) t.mir[i] = true;
    if (top) t.notes.push(`${g.names[i]}'s Mirage copies the ${cname(top.card)}.`);
  }
  for (const l of fs) for (const f of l) if (f.rank === null) f.rank = 0;
  // Allied Forces powers that act before the battle
  for (let i = 0; i < n; i++) for (const f of fs[i]) {
    if (has(f, "outrider")) g.fx[i].outrider = spyTarget(g, i); // after the round: look at the top card of the leader's deck, keep it there or send it to the bottom
    if (has(f, "orbitscan")) { const j = spyTarget(g, i); g.scan[i] = { from: j, cards: g.decks[j].slice(-3).reverse(), why: "Orbital Scan" }; t.notes.push(`${g.names[i]}'s Orbital Scan looks at the top of ${g.names[j]}'s deck.`); }
  }
  if (n === 2 && t.level === 0) for (let i = 0; i < 2; i++) if (fs[i].some(f => has(f, "flank")) && g.decks[1 - i].length) {
    const j = 1 - i, c = g.decks[j].pop();
    for (const x of t.plays[j]) { const q = t.pot[j].indexOf(x); if (q >= 0) t.pot[j].splice(q, 1); g.hands[j].push(x); }
    t.pot[j].push(c); fs[j] = [F(c, 0)]; if (fs[j][0].rank === null) fs[j][0].rank = 0;
    t.notes.push(`${g.names[i]}'s Flanking Ride goes around: it battles the top card of ${g.names[j]}'s deck (${cname(c)}).`);
    break;
  }
  for (let i = 0; i < n; i++) for (const f of fs[i]) if (has(f, "disguise")) { // become any number card in your discard pile, or stay a Saboteur
    const top = disguiseCopy(g, i);
    const want = t.dis && t.dis[i], opts = want === "sab" || top === null ? [1] : [top]; let best = null;
    for (const r of opts) { f.rank = r; f.listed = r; const sc = score(g, fs, 1); const v = sc.gains[i] - Math.max(...sc.gains.filter((_, x) => x !== i)); if (!best || v > best[0]) best = [v, r]; }
    f.rank = best[1]; f.listed = best[1];
  }
  if (n > 2 && false) for (const l of fs) for (const f of l) if (has(f, "council")) f.rank = 9;
  if (n === 2 || g.ffa) for (let i = 0; i < n; i++) for (const f of fs[i]) if (has(f, "council") && fs.some((l, j) => j !== i && l.some(o => o.rank >= 6 && o.rank <= 8))) f.rank = 9;
  t.dec = t.dec || { done: {}, sw: {}, council: {}, flank: {} };
  const act = decideActs(g);
  if (Object.keys(act).length) { t.act = act; g.phase = "decide"; return; }
  return battle(g, st);
}
// choices made after the reveal: Track Switch (stay, or switch to another card's rank), and in Melee the target for Overrule or Flanking Ride
function decideActs(g) {
  const t = g.t, n = g.n, fs = t.fs, d = t.dec, act = {};
  for (let i = 0; i < n; i++) fs[i].forEach((f, k) => {
    if (act[i]) return;
    if (has(f, "switch") && !d.done[`sw:${i}:${k}`]) {
      const opts = [f.rank]; for (let j = 0; j < n; j++) if (j !== i) for (const o of fs[j]) if (!opts.includes(o.rank)) opts.push(o.rank);
      if (opts.length > 1) act[i] = { kind: "switch", k, opts, who: Object.fromEntries(opts.slice(1).map(r => [r, [...Array(n).keys()].filter(j => j !== i && fs[j].some(o => o.rank === r))])) };
      else d.done[`sw:${i}:${k}`] = true;
    }
    if (!act[i] && n > 2 && !g.ffa && has(f, "council") && !d.done[`council:${i}`]) act[i] = { kind: "target", why: "Overrule", opts: [...Array(n).keys()].filter(j => j !== i) };
    if (!act[i] && n > 2 && !g.ffa && has(f, "flank") && !d.done[`flank:${i}`]) act[i] = { kind: "target", why: "Flanking Ride", opts: [...Array(n).keys()].filter(j => j !== i) };
  });
  return act;
}
// the best choice for player i's decision (the computer players use this). Returns a value for decide()
export function autoDecide(g, i) {
  const t = g.t, a = t.act && t.act[i]; if (!a) return null;
  if (a.kind === "target") return null; // null: let the rules pick the target that helps most
  const f = t.fs[i][a.k], keep = f.rank; let best = null;
  for (const r of a.opts) {
    f.rank = r; const sc = score(g, t.fs, 1), lead = sc.lead;
    let v = sc.gains[i] - Math.max(...sc.gains.filter((_, x) => x !== i));
    if (g.n === 2 ? sc.battles[0].w === null : lead.every(x => x === lead[0])) v = 0.4;
    if (!best || v > best[0]) best = [v, r];
  }
  f.rank = keep; return best[1];
}
// a player answers a decision after the reveal. v = a rank (Track Switch), a player (target), or null for the automatic choice
export function decide(g, i, v, st) {
  const t = g.t, a = g.phase === "decide" && t.act && t.act[i]; if (!a) return false;
  const d = t.dec;
  if (a.kind === "switch") {
    const r = v === null || v === undefined ? autoDecide(g, i) : +v; if (!a.opts.includes(r)) return false;
    d.done[`sw:${i}:${a.k}`] = true; const f = t.fs[i][a.k];
    if (r !== f.rank) t.notes.push(`${g.names[i]}'s Track Switch switches to ${an(cname(r))} ${cname(r)}.`);
    f.rank = r;
  } else if (a.kind === "target") {
    const key = a.why === "Overrule" ? "council" : "flank";
    if (v !== null && v !== undefined && !a.opts.includes(+v)) return false;
    d.done[`${key}:${i}`] = true;
    if (v !== null && v !== undefined) { d[key][i] = +v; t.notes.push(`${g.names[i]}'s ${a.why} picks ${g.names[+v]}.`); }
  } else return false;
  delete t.act[i];
  const more = decideActs(g);
  for (const k of Object.keys(more)) if (!t.act[k]) t.act[k] = more[k];
  if (Object.keys(t.act).length) return true;
  t.act = null; battle(g, st); return true;
}
const an = w => /^[AEIOU]/.test(w) ? "an" : "a";
function battle(g, st) {
  const t = g.t, n = g.n, fs = t.fs, melee = n > 2, mirage = !!t.mirageNow;
  // 6. the battle
  const wing = t.wingRound && t.level === 0;
  const mult = melee ? [1, 2, 3][t.level] : 1;
  const r = score(g, fs, mult);
  const tie = !wing && !g.ffa && (n === 2 ? (r.battles[0].w === null && r.battles[0].k === "standoff") || (mirage && t.level === 0) : r.lead.every(x => x === r.lead[0]));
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
  if (n === 2 && t.level > 0 && r.battles[0].w !== null && has(fs[r.battles[0].w][0], "raid")) { const wi = r.battles[0].w; gains = [0, 0]; gains[1 - wi] = -1; }
  if (!g.ffa && t.plays.some(p => p.includes("SCORCHED"))) { gains = Array(n).fill(0); r.battles.forEach(b => { b.p = 0; }); }
  for (const i of t.life || []) t.notes.push(`${g.names[i]}'s Lifeline scores 1.`);
  if (g.ffa) for (let i = 0; i < n; i++) {
    if (t.plays[i].includes("TRUCE")) { gains[i] += 2; t.notes.push(`${g.names[i]}'s Truce sits the round out and scores 2.`); }
    if (t.plays[i].includes("SAND")) t.notes.push(`${g.names[i]}'s Sandstorm calls off its own battles. Nobody scores against it.`);
    if (t.plays[i].includes("SCORCHED")) t.notes.push(`${g.names[i]}'s Scorched Earth: nobody scores against it, and ${g.names[i]} draws a new hand.`);
  }
  // Battle Royale: a power that hits "the player it beat" (or "the winner") hits just one player: the highest-ranked card it beat (or that beat it)
  const best = new Map(), keep = (f, p, b, v) => { let m = best.get(f); if (!m) best.set(f, m = {}); if (!m[p] || v > m[p].v) m[p] = { b, v }; };
  if (g.ffa) for (const b of r.battles) {
    if (b.w === null || !b.wf) continue;
    for (const p of ["landslide", "sunburst", "reveille", "uplink"]) if (has(b.wf, p)) keep(b.wf, p, b, b.lf.rank);
    for (const p of ["shatter", "backdraft"]) if (has(b.lf, p)) keep(b.lf, p, b, b.wf.rank);
  }
  const hit = (f, p, b) => has(f, p) && (!g.ffa || (best.get(f) && best.get(f)[p] && best.get(f)[p].b === b));
  t.res = { k: melee && t.level ? (t.level === 1 ? "siege" : "reinforcements") : "round", gains, battles: r.battles, notes: t.notes, mult, targets: melee && !g.ffa ? r.targets : null };
  // 7. after the battle: new-army powers that act on the player each card beat
  const upl = {};
  if (!(n === 2 && t.level > 0 && gains.every(x => x === 0))) for (const b of r.battles) {
    if (b.w === null || !b.wf) continue;
    if (hit(b.wf, "landslide", b)) for (let q = 0; q < 2 && g.decks[b.li].length; q++) g.disc[b.li].push(g.decks[b.li].pop());
    if (hit(b.wf, "sunburst", b)) (g.fx[b.wi].burst = g.fx[b.wi].burst || []).push(b.li);
    if (has(b.lf, "rescue")) g.fx[b.li].extra = 1;
    if (hit(b.wf, "reveille", b)) (g.fx[b.wi].rev = g.fx[b.wi].rev || []).push(b.li);
    if (has(b.wf, "search")) g.fx[b.wi].search = true; // after the round: put a card from the discard pile on top of the deck
    if (hit(b.wf, "uplink", b)) (upl[b.wi] = upl[b.wi] || []).includes(b.li) || upl[b.wi].push(b.li);
    if (hit(b.lf, "shatter", b)) g.fx[b.wi].cap3 = true;
    if (has(b.lf, "promotion")) g.fx[b.li].promo = true;
    if (has(b.wf, "battleplan")) g.fx[b.wi].plan = true; // after the round: look at the top 3 of your deck, add one to your hand
    if (hit(b.lf, "backdraft", b) && g.hands[b.wi].length) { const h = g.hands[b.wi]; g.disc[b.wi].push(h.splice(Math.floor(Math.random() * h.length), 1)[0]); }
    if (has(b.wf, "supply") && !g.fx[b.wi].supply) { // draw 2 now; after the round, discard 1
      for (let q = 0; q < 2 && g.decks[b.wi].length; q++) g.hands[b.wi].push(g.decks[b.wi].pop());
      g.fx[b.wi].supply = true;
    }
  }
  for (const [w, L] of Object.entries(upl)) { // Uplink: a player it beat shows you their hand (beat more than one? you pick)
    const i = +w;
    if (L.length === 1) g.intel[i] = { from: L[0], cards: g.hands[L[0]].slice(), why: "Uplink" };
    else g.fx[i].peek = { opts: L, why: "Uplink" };
  }
  for (let i = 0; i < n; i++) if (fs[i].some(f => has(f, "icebridge"))) g.fx[i].ice = 2;
  for (let i = 0; i < n; i++) {
    if (fs[i].some(f => has(f, "sentry"))) g.fx[i].sentry = true;
    if (fs[i].some(f => has(f, "ceasefire"))) g.ceaseNext = true;
    if (fs[i].some(f => has(f, "scramble"))) for (let j = 0; j < n; j++) if (j !== i) { const k = g.hands[j].length; g.decks[j].push(...g.hands[j]); g.hands[j] = []; shuffle(g.decks[j]); while (g.hands[j].length < k && g.decks[j].length) g.hands[j].push(g.decks[j].pop()); }
  }
  if (fs.some(l => l.some(f => has(f, "scorched")))) for (let i = 0; i < n; i++) {
    if (g.ffa && !fs[i].some(f => has(f, "scorched"))) continue; // Battle Royale: only the Scorched Earth player redraws
    g.decks[i].push(...g.hands[i]); g.hands[i] = []; shuffle(g.decks[i]);
    while (g.hands[i].length < handSize(g) && g.decks[i].length) g.hands[i].push(g.decks[i].pop());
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
  for (let i = 0; i < g.n; i++) {
    if (!g.sd) g.score[i] = Math.max(0, g.score[i] + t.res.gains[i]);
    for (const c of t.pot[i]) { if (c === "HIBERNATE") g.decks[i].splice(Math.floor(Math.random() * (g.decks[i].length + 1)), 0, c); else g.disc[i].push(c); }
    t.pot[i] = [];
  }
  if (st) st.rounds++;
  g.log.unshift({ r: g.round, h: t.hist.slice(), res: { k: t.res.k, gains: t.res.gains, notes: t.res.notes }, sc: g.score.slice() });
  if (g.log.length > 30) g.log.length = 30;
  if (g.phase === "over") return;
  g.phase = "result";
  if (g.sd) { // sudden death: anyone who scores less is out; one player left wins
    const best = Math.max(...g.sd.map(i => t.res.gains[i])), left = g.sd.filter(i => t.res.gains[i] === best);
    const outNow = g.sd.filter(i => !left.includes(i));
    if (left.length === 1) { t.res.notes.push(`${g.names[left[0]]} wins the sudden death!`); g.phase = "over"; g.final = { why: "sudden", winner: left[0], from: g.sdWhy }; g.endedAt = Date.now(); return; }
    t.res.notes.push(`Sudden death: still tied${outNow.length ? ` (${outNow.map(i => g.names[i]).join(" and ")} ${outNow.length > 1 ? "are" : "is"} out)` : ""}. ${left.map(i => g.names[i]).join(" and ")} play again.`);
    g.sd = left; return;
  }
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
  for (let i = 0; i < g.n; i++) {
    const x = g.fx[i];
    if (!act[i] && x.outrider !== undefined && x.outrider !== null) { const j = x.outrider; x.outrider = null; const d = g.decks[j]; if (d.length) act[i] = { kind: "outrider", from: j, card: d[d.length - 1], opts: ["keep", "bottom"] }; }
    if (!act[i] && x.search) { x.search = false; const opts = [...new Set(g.disc[i].filter(c => c !== "SEARCH"))]; if (opts.length) act[i] = { kind: "search", opts }; }
    if (!act[i] && x.supply) { x.supply = false; if (g.hands[i].length) act[i] = { kind: "supply", opts: [...new Set(g.hands[i])] }; }
    if (!act[i] && x.plan) { x.plan = false; const d = g.decks[i]; if (d.length) act[i] = { kind: "plan", opts: d.slice(-3).reverse() }; }
  }
  return act;
}
export function nextRound(g) {
  if (g.phase !== "result") return false;
  const act = pendingActs(g);
  if (Object.keys(act).length) { g.t.act = act; g.phase = "repair"; return true; }
  g.t.act = null;
  for (let i = 0; i < g.n; i++) if (g.intel[i] && g.intel[i].used) g.intel[i] = null; else if (g.intel[i]) g.intel[i].used = true;
  g.scan = g.scan || Array(g.n).fill(null);
  for (let i = 0; i < g.n; i++) if (g.scan[i] && g.scan[i].used) g.scan[i] = null; else if (g.scan[i]) g.scan[i].used = true;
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
// Outrider, Search and Rescue, Supply Train and Battle Plan choices after a round
export function afterAct(g, i, v) {
  const t = g.t, a = g.phase === "repair" && t.act && t.act[i]; if (!a) return false;
  if (a.kind === "outrider") {
    if (v !== "keep" && v !== "bottom") return false;
    const d = g.decks[a.from];
    if (v === "bottom" && d.length && d[d.length - 1] === a.card) d.unshift(d.pop());
  } else if (a.kind === "search") {
    const k = g.disc[i].indexOf(v); if (k < 0 || v === "SEARCH") return false;
    g.decks[i].push(g.disc[i].splice(k, 1)[0]);
  } else if (a.kind === "supply") {
    const k = g.hands[i].indexOf(v); if (k < 0) return false;
    g.disc[i].push(g.hands[i].splice(k, 1)[0]);
  } else if (a.kind === "plan") {
    const d = g.decks[i], top = d.slice(-3); let k = -1;
    for (let x = top.length - 1; x >= 0; x--) if (top[x] === v) { k = d.length - top.length + x; break; }
    if (k < 0) return false;
    g.hands[i].push(d.splice(k, 1)[0]);
  } else return false;
  actDone(g, i); return true;
}
// the computer's choice for any decision (also handy as a default)
export function autoAct(g, i) {
  const a = g.t && g.t.act && g.t.act[i]; if (!a) return null;
  const V = c => typeof c === "number" ? c : ({ FLAG: 8, PHANTOM: 9, STEAM: 9, KINGSGUARD: 10, CROWN: 9, TITAN: 9, TRAP: 8, LANDSLIDE: 8, SUNBURST: 8, VETERAN: 8, FANFARE: 8, LIGHTNING: 8, BLITZ: 8, SHATTER: 8, COUNTER: 7, BATTLEPLAN: 7 }[c] || 6);
  const best = l => l.slice().sort((x, y) => V(y) - V(x))[0], worst = l => l.slice().sort((x, y) => V(x) - V(y))[0];
  if (a.kind === "switch" || a.kind === "target") return autoDecide(g, i);
  if (a.kind === "outrider") return V(a.card) >= 7 ? "bottom" : "keep";
  if (a.kind === "search" || a.kind === "plan" || a.kind === "repair" || a.kind === "burst") return best(a.opts);
  if (a.kind === "supply") return worst(a.opts);
  if (a.kind === "peek") return a.opts[Math.floor(Math.random() * a.opts.length)];
  if (a.kind === "call") return a.opts[0];
  return null;
}
// one entry point for every decision a player can be asked to make
export function doAct(g, i, v, st) {
  const a = g.t && g.t.act && g.t.act[i]; if (!a) return false;
  if (a.kind === "call") return callIn(g, i, v, st);
  if (a.kind === "repair") return repair(g, i, v);
  if (a.kind === "peek") return peek(g, i, v);
  if (a.kind === "burst") return burst(g, i, v);
  if (a.kind === "switch" || a.kind === "target") return decide(g, i, v, st);
  return afterAct(g, i, v);
}
export function endMulti(g, why) {
  if (g.phase === "over") return;
  // tied for first (Melee, or a 2-player game with expansion armies)? Sudden death between the tied players instead
  const top = Math.max(...g.score), tied = g.score.map((x, i) => x === top ? i : -1).filter(i => i >= 0);
  if (tied.length > 1 && !g.ffa && !g.maxRounds && !g.sd && why !== "teacher") {
    g.sd = tied; g.sdNew = true; g.sdWhy = why;
    if (g.t && g.t.res && g.t.res.notes) g.t.res.notes.push(`Tied for first! Sudden death: ${tied.map(i => g.names[i]).join(" vs ")}. Fresh hands, one more round.`);
    return;
  }
  g.phase = "over"; g.final = { why }; g.endedAt = Date.now();
}
// the single winner, or -1 for a tie at the top
export function winnerOfMulti(g) { if (g.final && g.final.winner !== undefined) return g.final.winner; const top = Math.max(...g.score), w = g.score.filter(x => x === top).length === 1 ? g.score.indexOf(top) : -1; return w; }

function counts(deck) { const c = {}; for (const x of deck) c[x] = (c[x] || 0) + 1; return c; }
const SHOWN = ["result", "siege-reveal", "call", "decide", "repair"];
export function viewMulti(g, i, opts = {}) {
  const t = g.t || freshTable(g.n);
  const shown = SHOWN.includes(g.phase) || (g.phase === "over" && t.plays.every(Boolean));
  const myAct = t.act && t.act[i] ? t.act[i] : null;
  const first = (g.phase === "choose" && t.first) || {};
  const early = {}; for (const j of first[i] || []) if (done(g, j)) early[j] = t.plays[j]; // Reveille: cards revealed to me first
  const revealTo = Object.keys(first).map(Number).filter(h => first[h].includes(i));
  return { multi: true, ffa: !!g.ffa, sd: g.sd || null, brief: g.brief || null, maxRounds: g.maxRounds || 0, id: g.id, me: i, n: g.n, game: g.game || (g.sf ? "sf" : "base"), sf: g.sf, names: g.names, early, waitOn: waitingOn(g, i), revealTo, armies: g.armies, pool: g.pool, score: g.score, target: g.target, round: g.round, phase: g.phase,
    deckN: g.decks.map(d => d.length), discardN: g.disc.map(d => d.length), hand: (g.hands[i] || []).slice(), handN: g.hands.map(h => (h || []).length),
    level: t.level, need: t.need, picked: t.plays.map((p, k) => !!p && p.length >= t.need[k]), myPlay: t.plays[i], plays: shown ? t.plays : null,
    fd: t.fd, res: t.res, tie: t.tie, final: g.final, log: g.log.slice(0, 12),
    act: myAct, acting: t.act ? Object.keys(t.act).map(Number) : [], actKinds: t.act ? Object.fromEntries(Object.entries(t.act).map(([k, v]) => [k, v.kind])) : {}, called: t.called || null,
    intel: g.phase === "choose" || g.phase === "siege" ? g.intel[i] : null, fx: g.fx[i],
    oppHands: g.phase === "over" ? g.hands : null,
    army: opts.army && g.decks[i] ? counts(g.decks[i]) : null, disc: myAct && myAct.kind === "repair" ? g.disc[i].slice() : null,
    scan: g.scan ? g.scan[i] : null, disguiseTop: g.disc && g.disc[i] ? disguiseCopy(g, i) : null };
}
export function teacherMulti(g) {
  const t = g.t || freshTable(g.n);
  return { multi: true, ffa: !!g.ffa, sd: g.sd || null, brief: g.brief || null, id: g.id, sids: g.sids, n: g.n, game: g.game || (g.sf ? "sf" : "base"), sf: g.sf, names: g.names, armies: g.armies, pool: g.pool, score: g.score, target: g.target, round: g.round, phase: g.phase,
    deckN: g.decks.map(d => d.length), discardN: g.disc.map(d => d.length), hands: g.hands, level: t.level, need: t.need, plays: t.plays, picked: t.plays.map((p, k) => !!p && p.length >= t.need[k]),
    fd: t.fd, res: t.res, tie: t.tie, final: g.final, log: g.log.slice(0, 8), acting: t.act ? Object.keys(t.act).map(Number) : [], actKinds: t.act ? Object.fromEntries(Object.entries(t.act).map(([k, v]) => [k, v.kind])) : {}, called: t.called || null,
    startedAt: g.startedAt, endedAt: g.endedAt };
}
