// Shared display helpers for the student page and teacher dashboard.
// ----- website theme: matches a board edition. Saved on this device; the 🎨 button in the corner changes it -----
const THEMES = [["base", "Base game", "#2F3A24"], ["sf", "Special Forces", "linear-gradient(135deg,#2E2A1C 60%,#C9A227 60%)"], ["ef", "Elite Forces", "linear-gradient(135deg,#2F363D 60%,#AEB8C1 60%)"],
  ["af", "Allied Forces", "url(/themes/camo_allied.png)"], ["cf", "Covert Forces", "url(/themes/camo_covert.png)"]];
function setTheme(k) { if (!THEMES.some(t => t[0] === k)) k = "base"; document.documentElement.dataset.theme = k; try { localStorage.setItem("insub-theme", k); } catch (e) {} }
(function () {
  let k = "base"; try { k = localStorage.getItem("insub-theme") || "base"; } catch (e) {}
  document.documentElement.dataset.theme = THEMES.some(t => t[0] === k) ? k : "base";
  window.addEventListener("storage", e => { if (e.key === "insub-theme") setTheme(e.newValue); }); // other tabs, and the play-the-computer window
  if (/[?&]embed=1/.test(location.search)) return; // the computer game inside a page: no second button
  function add() {
    const b = document.createElement("button"); b.className = "themebtn"; b.textContent = "🎨 Theme"; b.title = "Change the website colors to match a board"; document.body.appendChild(b);
    let menu = null;
    const close = () => { if (menu) { menu.remove(); menu = null; } };
    b.onclick = e => {
      e.stopPropagation(); if (menu) return close();
      menu = document.createElement("div"); menu.className = "thememenu";
      const cur = document.documentElement.dataset.theme;
      const bv = typeof boardOn === "function" ? boardOn() : true;
      menu.innerHTML = `<div class="tt">WEBSITE THEME</div>` + THEMES.map(([k, t, bg]) => `<button data-th="${k}" class="${cur === k ? "on" : ""}"><span class="sw" style="background:${bg};background-size:cover"></span>${t}</button>`).join("")
        + `<div class="tt tt2">GAME TABLE</div><div class="vw"><button data-vw="board" class="${bv ? "on" : ""}">Board</button><button data-vw="classic" class="${bv ? "" : "on"}">Classic</button></div>`;
      menu.onclick = ev => { const x = ev.target.closest("[data-th]"); if (x) { setTheme(x.dataset.th); close(); }
        const v = ev.target.closest("[data-vw]"); if (v) { setView(v.dataset.vw); close(); } ev.stopPropagation(); };
      document.body.appendChild(menu);
    };
    document.addEventListener("click", close);
  }
  if (document.body) add(); else document.addEventListener("DOMContentLoaded", add);
})();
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
  emerald: { name: "Emerald", unit: "Cavalry Lancers", color: "#1F9D58", style: "Fast charges and flank attacks" },
  peridot: { name: "Peridot", unit: "Forest Archers", color: "#6E9426", style: "Long-range shots" },
  aquamarine: { name: "Aquamarine", unit: "Coast Guard", color: "#3E9AA3", style: "Rescues and comebacks" },
  pearl: { name: "Pearl", unit: "Arctic Corps", color: "#7E95A3", style: "Patient and cold" },
  malachite: { name: "Malachite", unit: "Canyon Raiders", color: "#14593A", style: "Raids and ambushes" },
  carnelian: { name: "Carnelian", unit: "Shield Corps", color: "#B8461F", style: "Hold the line, hit back" },
  iron: { name: "Iron", unit: "Railway Brigade", color: "#5C4A40", style: "Supplies and switches" },
  ruby: { name: "Ruby", unit: "Fire Throwers", color: "#C0143C", style: "Burn it all down" },
  lapis: { name: "Lapis", unit: "Codebreakers", color: "#26388F", style: "Read the enemy's mind" },
  opal: { name: "Opal", unit: "Super Spies", color: "#8A7BB5", style: "Disguises and impostors" },
  morganite: { name: "Morganite", unit: "Peace Envoys", color: "#C9705F", style: "Truces and ceasefires" },
  moonstone: { name: "Moonstone", unit: "Satellite Command", color: "#5F7FA8", style: "Eyes in the sky" },
  silver: { name: "Silver", unit: "Sentinels", color: "#6B7885", style: "Always on watch" },
  obsidian: { name: "Obsidian", unit: "Razor Guard", color: "#2A1B33", style: "Sharp and silent" },
  sapphire: { name: "Sapphire", unit: "War Council", color: "#1E74D2", style: "Plans and votes" },
  platinum: { name: "Platinum", unit: "Medal Corps", color: "#8C826A", style: "Bravery and promotions" },
};
const SPECIALS = { cobalt: ["FLAG", "HOLD"], jade: ["VINES", "SCOUT"], amber: ["MIRAGE", "SAND"], onyx: ["SWAP", "PHANTOM"],
  garnet: ["STEAM", "BLITZ"], amethyst: ["INTERCEPT", "LIGHTNING"], turquoise: ["DIVE", "WING"], copper: ["TRAP", "FIELD"],
  slate: ["LANDSLIDE", "CORNER"], citrine: ["FLARE", "SUNBURST"], tourmaline: ["THORNS", "ROSEGUARD"], sunstone: ["SUNRISE", "RESCUE"],
  bronze: ["OLDTRICK", "VETERAN"], gold: ["KINGSGUARD", "CROWN"], brass: ["FANFARE", "REVEILLE"], titanium: ["LIGHTARMOR", "TITAN"],
  emerald: ["OUTRIDER", "FLANK"], peridot: ["VOLLEY", "LONGSHOT"], aquamarine: ["LIFELINE", "SEARCH"], pearl: ["HIBERNATE", "ICEBRIDGE"],
  malachite: ["RAID", "AMBUSH"], carnelian: ["STANDFIRM", "COUNTER"], iron: ["SUPPLY", "SWITCH"], ruby: ["BACKDRAFT", "SCORCHED"],
  lapis: ["CODEBREAK", "SCRAMBLE"], opal: ["DISGUISE", "IMPOSTOR"], morganite: ["TRUCE", "CEASEFIRE"], moonstone: ["ORBITSCAN", "UPLINK"],
  silver: ["NIGHTWATCH", "SENTRY"], obsidian: ["SHATTER", "CUTTHROAT"], sapphire: ["BATTLEPLAN", "COUNCIL"], platinum: ["BRAVERY", "PROMOTION"] };
const SNAME = { FLAG: "Flagship", HOLD: "Naval Blockade", VINES: "Vines", SCOUT: "Scout", PHANTOM: "Phantom", SWAP: "Spotter", MIRAGE: "Mirage", SAND: "Sandstorm",
  STEAM: "Steamroller", BLITZ: "Blitz", INTERCEPT: "Intercept", LIGHTNING: "Lightning Strike", TRAP: "Booby Trap", FIELD: "Field Repair", DIVE: "Dive Bomb", WING: "Wingman",
  LANDSLIDE: "Rampart Drop", CORNER: "Cornerstone", FLARE: "Flare", SUNBURST: "Sunburst", THORNS: "Thorns", ROSEGUARD: "Rose Guard", SUNRISE: "Sunrise", RESCUE: "Rescue",
  OLDTRICK: "Old Trick", VETERAN: "Veteran", KINGSGUARD: "King's Guard", CROWN: "Crown", FANFARE: "Fanfare", REVEILLE: "Reveille", LIGHTARMOR: "Light Armor", TITAN: "Anvil",
  OUTRIDER: "Outrider", FLANK: "Flanking Ride", VOLLEY: "Arrow Volley", LONGSHOT: "Longshot", LIFELINE: "Lifeline", SEARCH: "Search and Rescue", HIBERNATE: "Hibernate", ICEBRIDGE: "Ice Bridge",
  RAID: "Raid", AMBUSH: "Canyon Ambush", STANDFIRM: "Stand Firm", COUNTER: "Counterstrike", SUPPLY: "Supply Train", SWITCH: "Track Switch", BACKDRAFT: "Backdraft", SCORCHED: "Scorched Earth",
  CODEBREAK: "Codebreak", SCRAMBLE: "Scramble", DISGUISE: "Disguise", IMPOSTOR: "Impostor", TRUCE: "Truce", CEASEFIRE: "Ceasefire", ORBITSCAN: "Orbital Scan", UPLINK: "Uplink",
  NIGHTWATCH: "Night Watch", SENTRY: "Sentry Post", SHATTER: "Shatter", CUTTHROAT: "Cutthroat", BATTLEPLAN: "Battle Plan", COUNCIL: "Overrule", BRAVERY: "Bravery", PROMOTION: "Promotion" };
const SIMG = { FLAG: "flagship", HOLD: "naval_blockade", VINES: "vines", SCOUT: "scout", PHANTOM: "phantom", SWAP: "spotter", MIRAGE: "mirage", SAND: "sandstorm",
  STEAM: "steamroller", BLITZ: "blitz", INTERCEPT: "intercept", LIGHTNING: "lightning_strike", TRAP: "booby_trap", FIELD: "field_repair", DIVE: "dive_bomb", WING: "wingman",
  LANDSLIDE: "rampart_drop", CORNER: "cornerstone", FLARE: "flare", SUNBURST: "sunburst", THORNS: "thorns", ROSEGUARD: "rose_guard", SUNRISE: "sunrise", RESCUE: "rescue",
  OLDTRICK: "old_trick", VETERAN: "veteran", KINGSGUARD: "kings_guard", CROWN: "crown", FANFARE: "fanfare", REVEILLE: "reveille", LIGHTARMOR: "light_armor", TITAN: "anvil",
  OUTRIDER: "outrider", FLANK: "flanking_ride", VOLLEY: "arrow_volley", LONGSHOT: "longshot", LIFELINE: "lifeline", SEARCH: "search_and_rescue", HIBERNATE: "hibernate", ICEBRIDGE: "ice_bridge",
  RAID: "raid", AMBUSH: "canyon_ambush", STANDFIRM: "stand_firm", COUNTER: "counterstrike", SUPPLY: "supply_train", SWITCH: "track_switch", BACKDRAFT: "backdraft", SCORCHED: "scorched_earth",
  CODEBREAK: "codebreak", SCRAMBLE: "scramble", DISGUISE: "disguise", IMPOSTOR: "impostor", TRUCE: "truce", CEASEFIRE: "ceasefire", ORBITSCAN: "orbital_scan", UPLINK: "uplink",
  NIGHTWATCH: "night_watch", SENTRY: "sentry_post", SHATTER: "shatter", CUTTHROAT: "cutthroat", BATTLEPLAN: "battle_plan", COUNCIL: "overrule", BRAVERY: "bravery", PROMOTION: "promotion" };
// what each special does (Melee changes in brackets)
const STEXT = {
  FLAG: "Plays as a Colonel. If it wins, draw 1 extra card (hold 5).",
  HOLD: "Plays as a Sergeant. If it loses, your opponent scores 0. [Melee: you also score 1 for each battle it loses.]",
  VINES: "Plays as a Corporal. Their card counts 3 ranks lower. [Melee: a win scores only 1.]",
  SCOUT: "Plays as a Sniper. Your opponent shows you their hand. [Melee: the leader shows you their hand. Tied? You pick.]",
  MIRAGE: "Copies your opponent's card and starts a siege. Win it for +1 point. [Melee: copies the highest card. +1 for each win.]",
  SAND: "All revealed cards are discarded. Nobody scores this round.",
  SWAP: "Rank 0. After the reveal, call in any card from your hand to replace it (not High Command), then draw 1.",
  PHANTOM: "Plays as a Colonel. It can't be upset, and it beats Booby Trap. [Melee: counts as a General.]",
  STEAM: "Plays as a Colonel. Every win scores 2.",
  BLITZ: "Plays as a Colonel. If it wins, your next card counts 1 rank higher.",
  INTERCEPT: "Plays as a Lieutenant. Steal their special. No special? See their hand. [Melee: steal any special. None? See the leader's hand.]",
  LIGHTNING: "Plays as a Captain. If it wins, the battle scores double.",
  DIVE: "Plays as a Sergeant. Counts as a Spy against High Command.",
  WING: "Plays as a Lieutenant. If it wins, next round you play two cards.",
  TRAP: "No rank. Beats Officers and High Command for 2. Loses to the rest. [Melee: finds the target as a Sergeant.]",
  FIELD: "Plays as a Corporal. Take a card back from your discard pile.",
  LANDSLIDE: "Plays as a Colonel. If it wins, they discard the top 2 cards of their deck. [Melee: hits every player it beats.]",
  CORNER: "Plays as a Lieutenant. A card 4 or more ranks higher only gets a standoff: 0 points, no siege.",
  FLARE: "Plays as a Sniper. See their hand. Upsets Lieutenants, Captains and Colonels. [Melee: see the leader's hand. Tied? You pick.]",
  SUNBURST: "Plays as a Colonel. If it wins, look at their hand and pick one card for them to discard. [Melee: do it to every player it beats.]",
  THORNS: "Plays as a Corporal. If it loses, you still score 1. [Melee: score 1 for each battle it loses.]",
  ROSEGUARD: "Plays as a Captain. Snipers can't upset it.",
  SUNRISE: "Plays as a Captain. Against another Captain, it wins for 1 point. No siege.",
  RESCUE: "Plays as a Corporal. If it loses, they score 0 and you draw 1 extra card (hold 5). [Melee: every player it loses to scores 0.]",
  OLDTRICK: "Plays as a Spy. It also upsets Colonels.",
  VETERAN: "Plays as a Captain. It can't be upset. If you have fewer points than your opponent, it plays as a General instead. [Melee: if you have fewer points than the leader, it plays as a General.]",
  KINGSGUARD: "Plays as a Marshal. Spies and Saboteurs can't upset it.",
  CROWN: "Plays as a General. If it beats a Lieutenant, Captain or Colonel, it scores 2. [Melee: each Lieutenant, Captain or Colonel it beats scores 2.]",
  FANFARE: "Plays as a Captain. A win scores 2.",
  REVEILLE: "Plays as a Sergeant. If it wins, next round they reveal their card first. [Melee: every player it beats reveals first.]",
  LIGHTARMOR: "Plays as a Spy, so it upsets Generals, Marshals and Commanders. Against a Sniper, it's a standoff. If it loses, the winner scores 0. [Melee: every player who beats it scores 0.]",
  TITAN: "Plays as a General. If it loses, the winner scores 1 less point. [Melee: every player who beats it scores 1 less point.]",
  OUTRIDER: "Plays as a Sergeant. Look at the top card of their deck. Leave it, or put it on the bottom of their deck. [Melee: do this to the leader's deck.]",
  FLANK: "Plays as a Lieutenant. Battles the top card of their deck; their card goes back to hand. [Melee: instead of battling the target, it battles the card of any player you pick.]",
  VOLLEY: "Plays as a Sniper. Upsets any Officer: Lieutenant, Captain or Colonel.",
  LONGSHOT: "Plays as a Corporal. A win scores 3.",
  LIFELINE: "Plays as a Corporal. If you're behind by 3 or more, score 1 when it's revealed. [Melee: behind means behind the leader.]",
  SEARCH: "Plays as a Sergeant. If it wins, put any card from your discard pile on top of your deck.",
  HIBERNATE: "Plays as a Corporal. After it's played, shuffle it back into your deck.",
  ICEBRIDGE: "Plays as a Sergeant. Next round, your card counts 2 ranks higher.",
  RAID: "Plays as a Sergeant. If it wins, you score nothing, but they lose 1 point. [Melee: each player it beats loses 1.]",
  AMBUSH: "Plays as a Sniper. Upsets Captains, Colonels and all High Command.",
  STANDFIRM: "Plays as a Corporal. If it would lose, the battle is a standoff: nobody scores.",
  COUNTER: "Plays as a Captain. If it gets upset, it wins instead (1 point).",
  SUPPLY: "Plays as a Sergeant. If it wins, draw 2 cards, then discard 1.",
  SWITCH: "Plays as a Lieutenant. After the reveal, you may switch this card to their rank, starting a siege. [Melee: switch to any other player's rank. Then find the target. Cards that match are a standoff.]",
  BACKDRAFT: "Plays as a Lieutenant. If it loses, the winner discards one of their cards without looking.",
  SCORCHED: "Rank 0. Nobody scores. Everyone shuffles their hand into their deck and draws 4.",
  CODEBREAK: "Rank 0. Before the reveal, call it: Lieutenant or lower, or Captain or higher. If you're right, you win and score 2 points. [Melee: finds the target as a Sergeant. In each battle, a right call wins 1.]",
  SCRAMBLE: "Plays as a Corporal. Your opponent shuffles their hand into their deck and draws the same number. [Melee: every opponent shuffles and redraws.]",
  DISGUISE: "Plays as a Saboteur, or as a copy of the highest rank card in your discard pile, up to a Colonel. Specials don't count.",
  IMPOSTOR: "Plays as a Spy. Upsets High Command, and upsets Officers like a Sniper.",
  TRUCE: "Rank 0. Nobody battles. Everyone scores 1. [Melee: you score 2. Everyone else scores 1.]",
  CEASEFIRE: "Plays as a Sergeant. Next round, no upsets can happen.",
  ORBITSCAN: "Plays as a Sergeant. Look at the top 3 cards of your opponent's deck. [Melee: the top 3 of the leader's deck.]",
  UPLINK: "Plays as a Corporal. If it wins, your opponent shows you their hand. [Melee: pick a player it beat. They show you their hand.]",
  NIGHTWATCH: "Rank 0. Loses to Lieutenants and higher. Beats every lower card for 2. [Melee: a win scores 1. Finds the target as a Sergeant.]",
  SENTRY: "Plays as a Corporal. Your next card can't be upset.",
  SHATTER: "Plays as a Colonel. If it loses, the winner draws up to only 3 cards for the rest of the game.",
  CUTTHROAT: "Plays as a Saboteur. Upsets Officers as well as High Command.",
  BATTLEPLAN: "Plays as a Captain. If it wins, look at your top 3 cards and add one to your hand.",
  COUNCIL: "Plays as a Lieutenant. Counts as a General against an Officer. [Melee: you pick the target for everyone this round.]",
  BRAVERY: "Plays as a Lieutenant. It can upset High Command.",
  PROMOTION: "Plays as a Sergeant. If it loses, your next card is promoted to the next High Command rank.",
};
// how a special card plays in a free-for-all (5 to 8 players) when its printed rule talks about the target, the leader or "who it beat".
// The printed cards don't change: this note shows next to the card.
const FFA_LEADER = "Free-for-all: \"the leader\" is the player in first place (not you). Tied? You pick.";
const FFA_BEAT = "Free-for-all: \"they\" means one player: the one with the highest-ranked card it beat.";
const FFA_WIN = "Free-for-all: \"the winner\" means one player: the one with the highest-ranked card that beat it.";
const FFA_NOTE = {
  SAND: "Free-for-all: only your own card's battles are called off. Nobody scores against it, and it scores nothing.",
  TRUCE: "Free-for-all: your card sits the round out (no battles) and you score 2.",
  SCORCHED: "Free-for-all: nobody scores in battles against this card. Then you shuffle your hand into your deck and draw 4.",
  HOLD: "Free-for-all: every player who beats it scores 0, but you don't score points for its losses.",
  THORNS: "Free-for-all: if it loses any battles, you score 1 (once, not once per battle).",
  MIRAGE: "Free-for-all: it copies the highest card played. If it wins, +1 once. No siege.",
  LANDSLIDE: FFA_BEAT, SUNBURST: FFA_BEAT, REVEILLE: FFA_BEAT,
  UPLINK: "Free-for-all: the player with the highest-ranked card it beat shows you their hand.",
  SHATTER: FFA_WIN, BACKDRAFT: FFA_WIN,
  COUNCIL: "Free-for-all: there's no target, so it plays the 2-player way: it counts as a General against an Officer.",
  FLANK: "Free-for-all: there's no target to go around, so it battles every player like any other card.",
  TRAP: "Free-for-all: there's no target. It battles every player: it beats Officers and High Command for 2 and loses to the rest.",
  CODEBREAK: "Free-for-all: there's no target. Your call counts in every battle, and each right call wins 1.",
  NIGHTWATCH: "Free-for-all: there's no target. It battles every player, and each win scores 1.",
  SWITCH: "Free-for-all: you may switch to any other player's rank. Cards that match it are a standoff.",
  SCOUT: FFA_LEADER, FLARE: FFA_LEADER, INTERCEPT: FFA_LEADER, OUTRIDER: FFA_LEADER, ORBITSCAN: FFA_LEADER, LIFELINE: FFA_LEADER, VETERAN: FFA_LEADER,
};
// a special card's rule as text, with its free-for-all note when the game is a free-for-all
function spText(c, ffa) { return STEXT[c] + (ffa && FFA_NOTE[c] ? " ⚔ " + FFA_NOTE[c] : ""); }
// the same, as HTML for the help line under a hand
function spHelp(c, ffa) { return `<div class="sphelp">★ <b>${esc(rank(c))}:</b> ${esc(STEXT[c])}${ffa && FFA_NOTE[c] ? `<div class="ffanote">⚔ ${esc(FFA_NOTE[c])}</div>` : ""}</div>`; }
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
function finalText(score, why, names, me, target, winner) {
  const [a, b] = score, w = winner !== undefined && winner !== null ? winner : a > b ? 0 : b > a ? 1 : -1;
  let head = w < 0 ? `IT'S A TIE ${a}–${b}` : `${esc(names[w]).toUpperCase()} WINS ${Math.max(a, b)}–${Math.min(a, b)}`;
  if (me !== undefined && w >= 0) head = w === me ? `YOU WIN ${Math.max(a, b)}–${Math.min(a, b)}!` : `${esc(names[w]).toUpperCase()} WINS ${Math.max(a, b)}–${Math.min(a, b)}`;
  const sub = { ten: `${w >= 0 ? esc(names[w]) : "Someone"} reached ${target || 10} points.`, siege: "A siege couldn't be finished, so the game ended. Most points wins.",
    out: "A player ran out of cards, so the game ended. Most points wins.", teacher: "Your teacher ended this game.",
    sudden: `Tied for first, so it went to sudden death. ${w >= 0 ? esc(names[w]) : ""} won it.` }[why] || "";
  if (why === "sudden" && w >= 0) head = w === me ? `YOU WIN IN SUDDEN DEATH!` : `${esc(names[w]).toUpperCase()} WINS IN SUDDEN DEATH`;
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
// a game is "base", or a mix of expansions like "sf+cf" (sf Special Forces · ef Elite Forces · af Allied Forces · cf Covert Forces)
const EXPS = [["sf", "Special Forces", "8 armies, gold specials"], ["ef", "Elite Forces", "8 armies, silver specials"], ["af", "Allied Forces", "8 armies, camo specials"], ["cf", "Covert Forces", "8 armies, digital camo specials"]];
function normGame(game) { if (game === "all") return "sf+ef+af+cf"; const ks = String(game || "").split("+"); const out = EXPS.map(e => e[0]).filter(k => ks.includes(k)); return out.length ? out.join("+") : "base"; }
function gameName(game, n) {
  const g = normGame(game); if (g === "base") return n > 4 ? "Free-for-all" : n > 2 ? "Melee" : "Base game";
  const ks = g.split("+"), nm = k => EXPS.find(e => e[0] === k)[1];
  return (ks.length === 1 ? nm(ks[0]) : ks.map(k => nm(k).replace(" Forces", "")).join(" + ") + " Forces") + (n > 4 ? " Free-for-all" : "");
}
function gameLabel(g) { return `${gameName(g.game || (g.sf ? "sf" : "base"), g.n)} · ${g.n} players`; }
// what a player is doing while the table waits on them
const ACTING = { call: "Spotter: calling in a card…", burst: "Sunburst: picking a card to discard…", repair: "Field Repair: taking a card back…", peek: "Picking whose hand to see…",
  switch: "Track Switch: deciding…", target: "Picking a target…", outrider: "Outrider: checking a deck…", search: "Search and Rescue: picking a card…", supply: "Supply Train: discarding a card…", plan: "Battle Plan: picking a card…" };
// the box for a decision this player has to make (every kind). Buttons carry data-act values; send them back with the act's kind
function actBoxHTML(g, me) {
  const a = g.act; if (!a) return "";
  const box = (h, body) => `<div class="actbox"><b>${h}</b> ${body}</div>`;
  const cards = (owner, list, verb) => `<div class="hand" style="margin-top:8px">${list.map(c => cardImg(cardSrc(owner, c), "sm pick", `data-act="${c}" title="${verb} the ${esc(rank(c))}"`)).join("")}</div>`;
  const btns = list => `<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${list.map(([v, t, col]) => `<button class="go" data-act="${esc(v)}"${col ? ` style="--ac:${col};background:${col}"` : ""}>${t}</button>`).join("")}</div>`;
  const pl = j => [j, esc(g.names[j]), acol(j)];
  if (a.kind === "call") return box("Your Spotter calls in a card.", "Pick the card from your hand that replaces it:" + cards(me, a.opts, "Call in"));
  if (a.kind === "repair") return box("Field Repair!", "Take one card back from your discard pile into your hand:" + cards(me, a.opts, "Take back"));
  if (a.kind === "peek") return box(`${esc(a.why)}!`, (a.why === "Uplink" ? "Your card beat more than one player." : "Players are tied for the lead.") + " Whose hand do you want to see?" + btns(a.opts.map(pl)));
  if (a.kind === "burst") return box("Sunburst!", `Pick a card from ${esc(g.names[a.from])}'s hand for them to discard:` + cards(a.from, a.opts, "Discard their"));
  if (a.kind === "switch") return box("Track Switch!", "Stay a Lieutenant, or switch to another card's rank (matching it starts a siege when every card ties):" +
    btns(a.opts.map((r, x) => [r, x === 0 ? `Stay ${an(rank(r))} ${esc(rank(r))}` : `Switch to ${esc(rank(r))}${a.who && a.who[r] ? ` (${a.who[r].map(j => esc(g.names[j])).join(", ")})` : ""}`])));
  if (a.kind === "target") return box(`${esc(a.why)}!`, (a.why === "Overrule" ? "Pick the target for everyone: every other card battles that player." : "Pick which player your Flanking Ride battles.") + btns(a.opts.map(pl)));
  if (a.kind === "outrider") return box("Outrider!", `The top card of ${esc(g.names[a.from])}'s deck is ${an(rank(a.card))} <b>${esc(rank(a.card))}</b>. Leave it there, or send it to the bottom?<div class="hand" style="margin-top:8px">${cardImg(cardSrc(a.from, a.card), "sm", `title="${esc(rank(a.card))}"`)}</div>` + btns([["keep", "Leave it on top"], ["bottom", "Send it to the bottom"]]));
  if (a.kind === "search") return box("Search and Rescue!", "Pick a card from your discard pile to put on top of your deck:" + cards(me, a.opts, "Rescue"));
  if (a.kind === "supply") return box("Supply Train!", "You drew 2 cards. Now discard 1 card from your hand:" + cards(me, a.opts, "Discard"));
  if (a.kind === "plan") return box("Battle Plan!", "These are the top cards of your deck. Add one to your hand:" + cards(me, a.opts, "Take"));
  return "";
}
// the choice made when playing Codebreak or Disguise. Returns HTML for a small chooser, or "" for any other card
function playChoiceHTML(c, g) {
  if (c === "CODEBREAK") return `<div class="actbox"><b>Codebreak: call it!</b> What will your opponent${g.n > 2 ? "s" : ""} play?<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="go" data-opt="low">Lieutenant or lower</button><button class="go" data-opt="high">Captain or higher</button><button data-opt="" style="background:#fff;color:#333;border:1.5px solid #999;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer">Cancel</button></div></div>`;
  if (c === "DISGUISE") { const top = g.disguiseTop; return `<div class="actbox"><b>Disguise:</b> how does it play?<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="go" data-opt="sab">As a Saboteur</button>${top ? `<button class="go" data-opt="copy">As ${an(rank(top))} ${esc(rank(top))} (highest in your discard pile, up to a Colonel)</button>` : ""}<button data-opt="" style="background:#fff;color:#333;border:1.5px solid #999;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer">Cancel</button></div></div>`; }
  return "";
}
// what a player has seen: a hand (Scout, Flare, Wiretap, Uplink) or the top of a deck (Orbital Scan)
function intelHTML(g) {
  let h = "";
  if (g.intel) h += `<div class="intel"><b>${esc(g.intel.why)}:</b> ${esc(g.names[g.intel.from])} was holding ${g.intel.cards.map(c => cardImg(cardSrc(g.intel.from, c), "xs", `title="${esc(rank(c))}"`)).join("")}</div>`;
  if (g.scan) h += `<div class="intel"><b>${esc(g.scan.why)}:</b> the top of ${esc(g.names[g.scan.from])}'s deck was ${g.scan.cards.map(c => cardImg(cardSrc(g.scan.from, c), "xs", `title="${esc(rank(c))}"`)).join("") || "empty"}</div>`;
  return h;
}
function an(w) { return /^[AEIOU]/.test(w) ? "an" : "a"; }
function targetOf(res) { // the player every battle involved (Melee alliance), or -1
  const b = (res && res.battles) || []; if (!b.length) return -1;
  for (const c of [b[0].i, b[0].j]) if (b.every(x => x.i === c || x.j === c)) return c;
  return -1;
}
function battleLine(b, names) {
  const nm = i => `<b style="color:${acol(i)}">${esc(names[i])}</b>`;
  const kind = { upset: " (upset!)", underdog: " (underdog!)", trap: " (Booby Trap!)", siege: " (siege)", reinforcements: " (reinforcements)" }[b.k] || "";
  const out = b.w === null ? "standoff" : b.p ? `${nm(b.w)} +${b.p}${kind}${b.bounty ? " (includes +1 bounty: beat the leader)" : ""}` : `${nm(b.w)} wins, but scores 0`;
  const pos = i => names[i] === "You" ? `<b style="color:${acol(i)}">Your</b>` : `${nm(i)}'s`;
  return `<div class="bl">${pos(b.i)} ${rank(b.ci)} vs ${pos(b.j)} ${rank(b.cj)}: ${out}${b.hold ? ` · ${nm(b.w === b.i ? b.j : b.i)} +${b.hold} (Naval Blockade)` : ""}</div>`;
}
// the round's result. Each player who scored gets their own line, most points first (ties in a random order that
// stays the same for the round), followed by any special rule that gave them points: "+2 MAYA · UPSET".
// oneLine: everything on one line, for small spaces like the teacher's game list
const WHY = { upset: "UPSET", underdog: "UNDERDOG", trap: "BOOBY TRAP", codebreak: "CODEBREAK", nightwatch: "NIGHT WATCH", longshot: "LONGSHOT", sunrise: "SUNRISE", counter: "COUNTERSTRIKE" };
function scoreReasons(g) {
  const r = g.res, why = g.names.map(() => []);
  const add = (i, t) => { if (t && !why[i].includes(t)) why[i].push(t); };
  for (const b of r.battles || []) {
    if (b.w !== null && b.w !== undefined && b.p > 0) {
      const card = b.w === b.i ? b.ci : b.cj, normal = (r.mult || 1) === 1;
      // a special card is named only when its rule changed the points (Crown, Steamroller, Lightning Strike, Fanfare...)
      add(b.w, WHY[b.k] || (b.k === "battle" && normal && b.p - (b.bounty || 0) !== 1 && typeof card === "string" && SNAME[card] ? SNAME[card].toUpperCase() : ""));
      if (b.bounty) add(b.w, "BOUNTY");
    }
    if (b.thorns && b.li !== undefined) add(b.li, "THORNS");
    if (b.hold && b.li !== undefined) add(b.li, "NAVAL BLOCKADE");
  }
  const round = r.k === "siege" || r.mult === 2 ? "SIEGE" : r.k === "reinforcements" || r.mult === 3 ? "REINFORCEMENTS" : r.k === "truce" ? "TRUCE" : "";
  if (round) why.forEach((w, i) => { if (r.gains[i]) w.unshift(round); });
  return why;
}
function multiBanner(g, oneLine) {
  const r = g.res; if (!r) return "";
  if (r.k === "sandstorm") return "SANDSTORM!";
  if (r.k === "stalemate") return "STALEMATE";
  if (r.k === "nosiege") return "SIEGE CAN'T FINISH";
  const tie = i => ((g.round || 0) * 7919 + (i + 1) * 104729) % 997; // a fixed shuffle for this round, so tied players don't swap places on every refresh
  const order = r.gains.map((p, i) => [p, i]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || tie(a[1]) - tie(b[1]));
  if (!order.length) return "NOBODY SCORES";
  const why = scoreReasons(g), sign = p => (p > 0 ? "+" : "") + p;
  if (oneLine) return order.map(([p, i]) => `${sign(p)} ${esc(g.names[i]).toUpperCase()}${why[i].length ? " (" + why[i].join(", ") + ")" : ""}`).join(" · ");
  return order.map(([p, i]) => `<div class="bline"><span class="bpts">${sign(p)}</span> ${esc(g.names[i]).toUpperCase()}${why[i].length ? `<span class="bwhy"> · ${why[i].join(" · ")}</span>` : ""}</div>`).join("");
}
// Melee only, once a round is scored: who was the target (lowest card) and who were allies. null = nothing to show
function meleeRoles(g) {
  if (!g || g.n < 3 || g.ffa || !g.res || !["result", "repair", "over"].includes(g.phase)) return null;
  const b = g.res.battles || []; if (!b.length) return null;
  const inPlay = i => !g.sd || g.sd.includes(i);
  const T = g.res.targets || (b.length > 1 && targetOf(g.res) >= 0 ? [targetOf(g.res)] : []);
  const allies = g.names.map((_, i) => i).filter(i => !T.includes(i) && inPlay(i));
  return { target: T.length === 1 ? T[0] : -1, targets: T, allies, lone: T.length > 1 && allies.length === 1 ? allies[0] : -1 };
}
// a plain-words line for the middle of the table: "Jordan is the target. Your allies: Maya, Ava"
function rolesLine(g, me) {
  if (g && g.sd && g.phase !== "over") { const nm2 = i => `<b style="color:${acol(i)}">${i === me ? "You" : esc(g.names[i])}</b>`;
    const R0 = meleeRoles(g), extra = g.sd.length > 2 && R0 && R0.targets && R0.targets.length ? ` ${R0.targets.map(nm2).join(" and ")} ${R0.targets.length > 1 ? "were targets" : (R0.targets[0] === me ? "were" : "was") + " the target"}.` : "";
    return `<div class="roleline tgt">⚡ <b>Sudden death:</b> ${g.sd.map(nm2).join(" vs ")}. Tied for first: fresh hands, one more round. Whoever scores less is out.${extra}</div>`; }
  if (g && g.ffa && g.res && ["result", "repair", "over"].includes(g.phase)) return `<div class="roleline open">⚔ <b>Free-for-all:</b> every card battled every other card.</div>`;
  const R = meleeRoles(g); if (!R) return "";
  const nm = i => `<b style="color:${acol(i)}">${i === me ? "You" : esc(g.names[i])}</b>`;
  if (R.targets.length > 1) {
    const list = a => a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
    const tg = list(R.targets.map(nm)), al = list(R.allies.map(nm)), both = R.targets.length === 2 ? "both" : "all";
    return `<div class="roleline tgt">🎯 ${tg} tied for the lowest card, so ${R.targets.includes(me) ? `you're ${both} targets` : `they're ${both} targets`}. ${R.lone >= 0 ? `🐺 ${nm(R.lone)} ${R.lone === me ? "are" : "is"} the <b>Lone Wolf</b> and battled every target.` : `🤝 ${al} battled each target.`}</div>`;
  }
  if (R.target < 0) return "";
  const allies = g.names.map((_, i) => i).filter(i => i !== R.target);
  if (R.target === me) return `<div class="roleline tgt">🎯 <b>You were the target</b> (lowest card). ${allies.map(nm).join(", ")} all battled you.</div>`;
  const mates = allies.filter(i => i !== me);
  return `<div class="roleline">🎯 ${nm(R.target)} ${R.target === me ? "were" : "was"} <b>the target</b> (lowest card).${me >= 0 ? ` 🤝 Your ${mates.length > 1 ? "allies" : "ally"}: ${mates.map(nm).join(", ")}. Allies don't battle each other.` : ` 🤝 Allies: ${allies.map(nm).join(", ")}.`}</div>`;
}
function multiDetail(g) {
  const r = g.res; if (!r) return "";
  const notes = (r.notes || []).map(x => `<div class="note">★ ${esc(x)}</div>`).join(""), bs = r.battles || [];
  // free-for-all: a player sees their own battles, and the rest fold away (8 players fight 28 battles a round)
  if (g.ffa && g.me >= 0 && bs.length > 8) {
    const mine = bs.filter(b => b.i === g.me || b.j === g.me), rest = bs.filter(b => b.i !== g.me && b.j !== g.me);
    return `${notes}<div class="bhead2">YOUR BATTLES</div>${mine.map(b => battleLine(b, g.names)).join("") || '<div class="bl muted">Your card sat this round out.</div>'}
      <details class="allb"><summary>See all ${bs.length} battles</summary>${rest.map(b => battleLine(b, g.names)).join("")}</details>`;
  }
  return `${notes}${bs.map(b => battleLine(b, g.names)).join("")}`;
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
  const top = Math.max(...g.score), sdw = g.final && g.final.winner !== undefined ? g.final.winner : null;
  const W = sdw !== null ? [sdw] : g.score.map((x, i) => x === top ? i : -1).filter(i => i >= 0);
  const head = sdw !== null ? (sdw === me ? "YOU WIN IN SUDDEN DEATH!" : `${esc(g.names[sdw]).toUpperCase()} WINS IN SUDDEN DEATH`) : W.length > 1 ? `TIE AT THE TOP: ${W.map(i => esc(g.names[i]).toUpperCase()).join(" & ")}` : W[0] === me ? `YOU WIN WITH ${top}!` : `${esc(g.names[W[0]]).toUpperCase()} WINS WITH ${top}`;
  const why = g.final && g.final.why;
  const sub = { ten: `${W.length === 1 ? esc(g.names[W[0]]) : "Someone"} reached ${g.target} points.`, siege: "A siege couldn't be finished, so the game ended. Most points wins.",
    out: "A player ran out of cards, so the game ended. Most points wins.", teacher: "Your teacher ended this game.",
    sudden: `Tied for first at ${top}, so the tied players played sudden death.` }[why] || "";
  return [head, sub + " Final score: " + g.names.map((n, i) => `${esc(n)} ${g.score[i]}`).join(", ") + "."];
}
// army choosing screen. me = this player's seat, or -1 for the teacher
// Show your special cards: every army's 2 specials, before the first battle. opts.button: show a Ready button; opts.left: seconds left
function briefHTML(g, me, opts = {}) {
  const who = (g.brief && g.brief.who) || [], n = g.names.length;
  const rows = g.names.map((nm, i) => { const a = g.armies[i]; if (!a || !SPECIALS[a]) return "";
    return `<div class="brrow" style="--ac:${acol(i)}"><div class="brh"><b>${i === me ? "YOU" : esc(nm).toUpperCase()}</b><span>${esc(aname(i))}</span>${who.includes(i) ? `<em>Ready ✓</em>` : ""}</div>
      <div class="brcards">${SPECIALS[a].map(x => `<div class="brc">${cardImg(cardSrc(i, x), "mid", `title="${esc(rank(x))}"`)}<div><b>${esc(SNAME[x])}</b><p>${esc(spText(x, g.ffa))}</p></div></div>`).join("")}</div></div>`; }).join("");
  const mine = me >= 0 && who.includes(me), waiting = g.names.map((x, j) => j).filter(j => !who.includes(j) && j !== me).map(j => esc(g.names[j]));
  return `<div class="panel apick brief"><div class="kick2">${esc(gameLabel(g)).toUpperCase()}</div><h2>SHOW YOUR SPECIAL CARDS</h2>
    <p>Before the first battle, look at every army's 2 special cards and what they do. Everyone's deck is shuffled with them inside.</p>
    <div class="brgrid">${rows}</div>
    ${opts.button && me >= 0 ? `<p style="margin-top:16px"><button class="go" id="briefReady"${mine ? " disabled" : ""}>${mine ? "Ready ✓" : "Ready"}</button></p>${mine && waiting.length ? `<div class="muted small">Waiting for ${waiting.join(", ")}… (${who.length} of ${n} ready)</div>` : ""}` : `<div class="muted small" style="margin-top:12px">${who.length} of ${n} ready</div>`}
    <div class="nextin" id="briefIn">The game starts in ${Math.max(0, Math.ceil(opts.left ?? 30))}…</div></div>`;
}
function armyPickHTML(g, me) {
  const mine = me >= 0 ? g.armies[me] : null;
  const who = a => { const k = g.armies.indexOf(a); return k >= 0 ? g.names[k] : null; };
  const sf = g.sf;
  const tiles = (g.pool || []).map(a => {
    const I = ARMYINFO[a], by = who(a), free = !by && me >= 0 && !mine;
    return `<button class="atile ${by ? "taken" : ""} ${by && k_is(g, a, me) ? "mine" : ""}" ${free ? `data-army="${a}"` : "disabled"} style="--ac:${I.color}">
      <img src="/cards/back_${a}.jpg" alt=""><div class="an">${I.name.toUpperCase()}</div><div class="au">${I.unit}</div>
      ${sf ? `<div class="asp">${SPECIALS[a].map(x => `<span title="${esc(spText(x, g.ffa))}">★ ${SNAME[x]}</span>`).join("")}</div><div class="ast">${I.style}</div>` : ""}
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
  const open = ["result", "siege-reveal", "call", "decide", "repair", "over"].includes(g.phase);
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
    const out = g.sd && !g.sd.includes(i) && g.phase !== "over";
    const isT = roles && roles.targets && roles.targets.includes(i), isA = roles && roles.allies && roles.allies.includes(i);
    const role = out ? `<div class="role open">${i === me ? "YOU'RE OUT: SUDDEN DEATH" : "WATCHING THE SUDDEN DEATH"}</div>`
      : roles && (isT || isA) ? (isT ? `<div class="role tgt">🎯 ${i === me ? "YOU ARE A TARGET" : "TARGET"}</div>`
      : roles.lone === i ? `<div class="role ally">🐺 ${i === me ? "YOU: LONE WOLF" : "LONE WOLF"}</div>`
      : `<div class="role ally">🤝 ${i === me ? "YOU: ALLY" : me >= 0 && roles.targets.includes(me) ? "ATTACKING YOU" : "ALLY"}</div>`) : "";
    if (out) slot = `<div class="mslot">sitting out</div>`;
    return `<div class="seat ${i === me ? "me" : ""} ${isT ? "is-tgt" : isA ? "is-ally" : ""}" style="--ac:${acol(i)}">${role}<div class="sh"><div><div class="snm">${esc(g.names[i]).toUpperCase()}${i === me ? ' <span class="you">YOU</span>' : ""}</div><div class="arm">${aname(i).toUpperCase()} ARMY</div></div>
      <div class="stag"><span>${g.score[i]}</span><small>/${g.target}</small></div></div><div class="meter"><div style="width:${Math.min(100, g.score[i] * 100 / g.target)}%;background:${acol(i)}"></div></div>
      <div class="splay">${slot}</div>${fd}${acting ? `<div class="acting">${ACTING[g.actKinds && g.actKinds[i]] || (g.phase === "call" ? ACTING.call : "Choosing…")}</div>` : ""}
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
// the whole army: full color = still in the draw pile, gray = in hand or already used
function armyHTML(g, myHand) {
  const me = g.me, groups = [["HIGH COMMAND", [11, 10, 9]], ["OFFICERS", [8, 7, 6]], ["TROOPS", [5, 4]], ["SPECIAL OPS", [3, 2, 1]]];
  if (g.sf) groups.push(["SPECIAL FORCES", SPECIALS[armyOf(me)]]);
  const total = 22 + (g.sf ? 2 : 0), inDeck = Object.values(g.army).reduce((a, b) => a + b, 0), inHand = myHand.length, used = total - inDeck - inHand;
  const row = ranks => ranks.map(r => (typeof r === "string" ? [0] : [0, 1]).map(k => cardImg(cardSrc(me, r), "sm" + (k < (g.army[r] || 0) ? "" : " used"), `title="${rank(r)}: ${k < (g.army[r] || 0) ? "still in your draw pile" : "in your hand or already used"}"`)).join("")).join("");
  return `<div class="overlay" id="armyOv"><div class="panel army" role="dialog" aria-label="Your army">
    <div class="row" style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><div class="kick2">YOUR ${aname(me).toUpperCase()} ARMY</div><h2>WHO'S LEFT TO DRAW</h2></div><button class="go" id="armyClose">Close</button></div>
    <div class="key"><span><b>${inDeck}</b> full color: still in your draw pile</span><span><b>${inHand}</b> in your hand</span><span><b>${used}</b> already used</span><span class="muted">Gray = in your hand or already used</span></div>
    ${groups.map(([name, ranks]) => `<div class="grp"><div class="lbl">${name}</div><div class="cards">${row(ranks)}</div></div>`).join("")}
  </div></div>`;
}

// ===================== Board view =====================
// The 2–4 player table drawn like the printed board. Board is the default; the 🎨 menu switches to Classic
// (saved on this device). 5–8 player games always use the classic seats. Styles: /board.css.
function boardOn() { try { return localStorage.getItem("insub-view") !== "classic"; } catch (e) { return true; } }
function setView(k) { try { localStorage.setItem("insub-view", k === "classic" ? "classic" : "board"); } catch (e) {} window.dispatchEvent(new Event("insub-view")); }
window.addEventListener("storage", e => { if (e.key === "insub-view") window.dispatchEvent(new Event("insub-view")); });
// your own deck opens View my army (when the page has that button)
document.addEventListener("click", e => { const d = e.target.closest && e.target.closest("#bvDeck"); if (d) { const b = document.getElementById("armyBtn"); if (b) b.click(); } });
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target && e.target.id === "bvDeck") { e.preventDefault(); const b = document.getElementById("armyBtn"); if (b) b.click(); } });
const BV_OPEN = ["siege-reveal", "call", "decide", "repair", "result", "over"];
const bvShown = {}; // which cards were already on the table, so only new ones slide in
function bvImg(src, cls, key, title) {
  const fresh = key && bvShown[key] !== src; if (key) bvShown[key] = src;
  return `<img class="card ${cls || ""}${fresh ? " bv-deal" : ""}" src="${src}" alt=""${title ? ` title="${esc(title)}"` : ""}>`;
}
// g: a 2–4 player game as the page has it. opts.me: your seat (-1 for the teacher); opts.teacher, opts.hide (projector);
// opts.duel: the 2-player Base game (one card a battle; plays/myPlay are single cards)
function feltBoardHTML(g, opts = {}) {
  const n = g.names.length, me = opts.me ?? -1, T = !!opts.teacher, hide = !!opts.hide, duel = !!opts.duel;
  const open = BV_OPEN.includes(g.phase), round = g.round || 0, lvl = g.level || 0, target = g.target || 10;
  const one = x => x === null || x === undefined ? null : Array.isArray(x) ? (x.length ? x : null) : [x];
  const R = !duel && n > 2 ? meleeRoles(g) : null;
  const gainOf = i => {
    if (!g.res || !["result", "over"].includes(g.phase)) return null;
    if (duel) return g.res.w === null || g.res.w === undefined ? (g.res.k ? 0 : null) : (g.res.w === i ? g.res.p : 0);
    return g.res.gains ? g.res.gains[i] : null;
  };
  const seatCards = i => { // what sits in this player's Battle space
    if (duel) {
      const shownNow = g.phase === "result" || g.phase === "siege-reveal" || g.phase === "over";
      if (T) { const c = one(g.plays && g.plays[i]); if (!c) return {}; return shownNow ? { face: c } : hide ? { back: true } : { face: c, tag: "PICKED", chosen: true }; }
      if (g.plays) return { face: one(g.plays[i]) };
      if (i === me && g.myPlay !== null && g.myPlay !== undefined) return { face: one(g.myPlay), chosen: true, tag: "YOUR CARD" };
      return g.picked && g.picked[i] && g.phase !== "over" ? { back: true } : {};
    }
    const plays = T ? (open && g.plays[i] && g.plays[i].length ? g.plays[i] : null) : one(g.plays ? g.plays[i] : null);
    if (plays) return { face: plays };
    if (g.early && g.early[i]) return { face: g.early[i], tag: "REVEALED FIRST" };
    if (g.phase === "over") return {};
    if (T) { const p = g.plays[i] && g.plays[i].length ? g.plays[i] : null; return p ? (hide ? { back: true } : { face: p, tag: "PICKED", chosen: true }) : {}; }
    if (i === me && g.myPlay && g.myPlay.length) return { face: g.myPlay, tag: "YOUR CARD", chosen: true };
    return g.picked && g.picked[i] ? { back: true } : {};
  };
  const role = i => {
    if (g.sd && !g.sd.includes(i) && g.phase !== "over") return `<div class="bv-role o">SITTING OUT</div>`;
    const sc = seatCards(i); if (sc.tag === "REVEALED FIRST") return `<div class="bv-role e">REVEALED FIRST</div>`;
    if (!R || !R.targets) return "";
    if (R.targets.includes(i)) return `<div class="bv-role t">TARGET</div>`;
    if (R.lone === i) return `<div class="bv-role w">LONE WOLF</div>`;
    return R.allies.includes(i) ? `<div class="bv-role">ALLY</div>` : "";
  };
  const battle = i => {
    const sc = seatCards(i), key = (opts.key || "") + i;
    let first = "", second = "";
    if (sc.face) {
      first = bvImg(cardSrc(i, sc.face[0]), "bv-top" + (sc.chosen ? " bv-chosen" : ""), "b" + key, rank(sc.face[0]));
      if (sc.face[1] !== undefined) second = bvImg(cardSrc(i, sc.face[1]), sc.chosen ? "bv-chosen" : "", "w" + key, rank(sc.face[1]));
    } else if (sc.back) first = bvImg(backSrc(i), "bv-top", "p" + key + ":" + round + ":" + lvl);
    const fdn = (g.fd && g.fd[i]) || 0, showFd = fdn && !["result", "over"].includes(g.phase);
    const under = showFd ? `<div class="bv-fd">${Array.from({ length: Math.min(fdn, 4) }, () => `<img src="${backSrc(i)}" alt="">`).join("")}</div>` : "";
    const gn = gainOf(i), gain = gn === null || gn === undefined || !sc.face ? "" : `<div class="bv-gain ${gn ? "" : "zero"}">${gn > 0 ? "+" + gn : gn}</div>`;
    const called = !duel && g.called && g.called[i] !== undefined && sc.face ? `<div class="bv-under">called in ${an(rank(g.called[i]))} ${esc(rank(g.called[i]))}</div>` : "";
    const wingUsed = second || (g.need && g.need[i] === 2);
    return `<div class="bv-sp"><div class="bv-slot bv-big${showFd ? " bv-hasfd" : ""}">${under}${first || `<span class="bv-ghost">${g.phase === "siege" ? "ATTACK<br>CARD" : "BATTLE"}</span>`}${role(i)}${gain}</div><div class="bv-lab">BATTLE${showFd ? ` · ${fdn} UNDER` : ""}${sc.tag && sc.tag !== "REVEALED FIRST" && !sc.back ? ` · ${sc.tag}` : ""}</div>${called}</div>`
      + (g.sf ? `<div class="bv-sp"><div class="bv-slot bv-big bv-dot" style="${wingUsed ? "" : "opacity:.55"}">${second || `<span class="bv-ghost">WINGMAN</span>`}</div><div class="bv-lab">WINGMAN</div></div>` : "");
  };
  const nextSp = i => {
    if (!g.sf) return "";
    let t = "";
    if (i === me && g.fx) {
      const f = g.fx, bits = [];
      if (f.bonus) bits.push("BLITZ<br>next card +" + f.bonus);
      if (f.extra) bits.push("FLAGSHIP<br>hold 5");
      if (f.wing) bits.push("WINGMAN<br>play 2 cards");
      if (f.sentry || f.sentryNow) bits.push("SENTRY<br>can't be upset");
      if (f.promo || f.promoNow) bits.push("PROMOTION");
      t = bits.join("<br><br>");
    }
    return `<div class="bv-sp"><div class="bv-slot bv-sm">${t ? `<div class="bv-note">${t}</div>` : `<span class="bv-ghost">NEXT<br>ROUND</span>`}</div><div class="bv-lab">NEXT ROUND</div></div>`;
  };
  const pile = (i, cnt, label, deck) => {
    const k = Math.min(cnt || 0, 3), tap = deck && i === me && opts.army;
    return `<div class="bv-sp"><div class="bv-slot bv-sm bv-stack${tap ? " bv-tap" : ""}"${tap ? ` id="bvDeck" role="button" tabindex="0" title="View my army: who's left to draw"` : ""}>${cnt ? Array.from({ length: k }, () => `<img class="card" src="${backSrc(i)}" alt="">`).join("") : `<span class="bv-ghost">${label}</span>`}${cnt ? `<div class="bv-cnt">${cnt}</div>` : ""}</div><div class="bv-lab">${label}${tap ? `<br><span class="bv-tapl">VIEW ARMY</span>` : ""}</div></div>`;
  };
  const handRow = i => {
    let cards = null;
    if (T) cards = (g.hands && g.hands[i] || []).map(c => hide ? `<img class="card" src="${backSrc(i)}" alt="">` : cardImg(cardSrc(i, c), "", `title="${esc(rank(c))}"`));
    else if (i !== me && g.oppHands && g.oppHands[i]) cards = g.oppHands[i].map(c => cardImg(cardSrc(i, c), "", `title="${esc(rank(c))}"`));
    else if (i !== me && duel && g.oppHand) cards = g.oppHand.map(c => cardImg(cardSrc(i, c), "", `title="${esc(rank(c))}"`));
    return cards && cards.length ? `<div class="bv-hand">${cards.join("")}</div>` : "";
  };
  const edge = (i, pos) => {
    if (i === undefined) return `<div class="bv-edge bv-empty p-${pos}">Empty side (3 players)</div>`;
    const hn = g.handN ? g.handN[i] : (g.hands && g.hands[i] ? g.hands[i].length : 0);
    const acting = (g.acting || []).includes(i) && !["result", "over"].includes(g.phase) ? `<span class="bv-acting">${g.phase === "call" ? "CALLING IN" : g.phase === "repair" ? "FIELD REPAIR" : "DECIDING"}</span>` : "";
    const sp = n === 2 ? pile(i, g.deckN[i], "DECK", true) + battle(i) + nextSp(i) + pile(i, g.discardN[i], "DISCARD")
      : battle(i) + pile(i, g.deckN[i], "DECK", true) + pile(i, g.discardN[i], "DISCARD") + nextSp(i);
    return `<div class="bv-edge p-${pos}${i === me ? " bv-me" : ""}" style="--ac:${acol(i)}">
      <div class="bv-ehd"><span class="bv-nm">${i === me ? "YOU" : esc(g.names[i]).toUpperCase()}</span><span class="bv-ar">${esc(aname(i)).toUpperCase()}${i !== me && hn !== undefined ? ` · ${hn} IN HAND` : ""}</span>${acting}<span class="bv-pts">${g.score[i]}<small>PTS</small></span></div>
      <div class="bv-spaces">${sp}</div>${handRow(i)}</div>`;
  };
  const dogs = at => {
    const who = g.score.map((s, i) => i).filter(i => Math.min(g.score[i], target) === at);
    return who.length ? `<div class="bv-tags">${who.map(i => `<div class="bv-dog" style="--ac:${acol(i)}" title="${esc(g.names[i])}: ${g.score[i]}">${i === me ? "★" : i + 1}</div>`).join("")}</div>` : "";
  };
  const bn = g.phase === "choose" ? (g.sd ? "SUDDEN DEATH" : "CHOOSE") : g.phase === "siege" || g.phase === "siege-reveal" ? (lvl > 1 ? "REINFORCEMENTS!" : "SIEGE!")
    : g.phase === "call" ? "SPOTTER!" : g.phase === "decide" ? "DECISION!" : g.phase === "repair" ? "FIELD REPAIR"
    : (g.phase === "result" || g.phase === "over") && g.res ? (duel ? resBanner(g.res, g.names) : multiBanner(g, true)) : "";
  const head = `ROUND ${round} · FIRST TO ${target}`;
  const base = me >= 0 ? me : 0, at = k => (base + k) % n;
  if (n === 2) {
    const top = Math.max(target, 1), cells = Array.from({ length: top + 1 }, (_, k) => `<div class="bv-tc${k === target ? " goal" : ""}">${k}${dogs(k)}</div>`).join("");
    return `<div class="bv-host"><div class="bv-felt bv-two"><div><div class="bv-vt">${cells}</div><div class="bv-trk">COMMAND<br>TRACK</div></div>
      <div class="bv-halves">${edge(at(1), "top")}<div class="bv-mid"><span class="bv-r">${head}</span><span class="bv-bn">${bn}</span></div>${edge(at(0), "bot")}</div></div></div>`;
  }
  const seat = n === 3 ? { bot: at(0), left: at(1), top: at(2), right: undefined } : { bot: at(0), left: at(1), top: at(2), right: at(3) };
  const rl = R && R.targets && R.targets.length && open ? `<div class="bv-rl">${R.targets.length > 1 ? "Targets" : "Target"}: <b>${R.targets.map(i => i === me ? "You" : esc(g.names[i])).join(", ")}</b>${R.lone >= 0 ? ` · Lone Wolf: <b>${R.lone === me ? "You" : esc(g.names[R.lone])}</b>` : ""}</div>` : "";
  const goals = [14, 16, target];
  const cell = k => `<div class="bv-tc${goals.includes(k) && k <= 16 && (k === target || (n === 3 && k === 14) || (n === 4 && k === 16)) ? " goal" : ""}">${k}${k === target ? "<small>GOAL</small>" : ""}${dogs(k)}</div>`;
  const track = target <= 16 ? `<div class="bv-ht">${Array.from({ length: 9 }, (_, k) => cell(k)).join("")}<div class="bv-tc bv-logo"><b>INSUB-<br>ORDINATION</b><span>COMMAND TRACK</span></div>${[16, 15, 14, 13, 12, 11, 10, 9].map(cell).join("")}</div>` : "";
  return `<div class="bv-host"><div class="bv-felt bv-four">
    <div class="bv-corner k1"><b>CHAIN OF COMMAND</b>Commander › Marshal › General › Colonel › Captain › Lieutenant › Sergeant › Corporal › Sniper › Spy › Saboteur</div>
    <div class="bv-corner k2"><b>UPSETS · 2 PTS</b>Snipers beat Colonels and Captains. Spies and Saboteurs beat High Command. A Corporal win scores 2.</div>
    <div class="bv-corner k3"><b>MELEE ORDERS</b>Lowest card is the target. Ties: every tied card is a target. Each ally battles each target. Beat the leader: +1 bounty.</div>
    <div class="bv-corner k4"><b>${g.sf ? "ORDER OF POWERS" : "SIEGE"}</b>${g.sf ? "Sandstorm › Intercept › Spotter › Scout › Mirage › the battle › after the battle" : "Everyone plays the same rank: 2 face down each, play again, every point ×2."}</div>
    ${edge(seat.top, "top")}${edge(seat.left, "left")}<div class="bv-centre"><div class="bv-r">${head}</div><div class="bv-bn">${bn}</div>${rl}</div>${edge(seat.right, "right")}${edge(seat.bot, "bot")}</div>${track}</div>`;
}
// every 2–4 player table goes through here: board view when it's on, the classic seats otherwise
function tableHTML(g, opts = {}) { return boardOn() && !g.ffa && g.names.length <= 4 ? feltBoardHTML(g, opts) : multiBoardHTML(g, opts); }
