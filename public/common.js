// Shared display helpers for the student page and teacher dashboard.
const N = {1:"Saboteur",2:"Spy",3:"Sniper",4:"Corporal",5:"Sergeant",6:"Lieutenant",7:"Captain",8:"Colonel",9:"General",10:"Marshal",11:"Commander"};
const SLUG = {1:"01_saboteur",2:"02_spy",3:"03_sniper",4:"04_corporal",5:"05_sergeant",6:"06_lieutenant",7:"07_captain",8:"08_colonel",9:"09_general",10:"10_marshal",11:"11_commander"};
const ARMY = ["cobalt", "jade"];
function cardSrc(i, r) { return `/cards/${ARMY[i]}_${SLUG[r]}.jpg`; }
function backSrc(i) { return `/cards/back_${ARMY[i]}.jpg`; }
function cardImg(src, cls = "", attrs = "") { return `<img class="card ${cls}" src="${src}" ${attrs} alt="">`; }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function rank(r) { return N[r] || "?"; }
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
      return `<div>${tag}<b class="c">${esc(names[0])}</b> ${rank(h[0])} vs <b class="j">${esc(names[1])}</b> ${rank(h[1])}</div>`;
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
