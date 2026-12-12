// Insubordination classroom server: one Durable Object per class code.
import { DurableObject } from "cloudflare:workers";
import { createGame, startRound, pickCard, bothPicked, reveal, toSiege, endGame, winnerOf, viewFor, teacherView, emptyStats } from "./rules.js";

const CODE_RE = /^[a-z0-9]{4,8}$/;
const GUEST_ROOM = "guests"; // a reserved room where special guests log in with a username and password

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/ws\/(student|teacher)$/);
    if (m) {
      const code = (url.searchParams.get("class") || "").toLowerCase();
      if (!CODE_RE.test(code)) return new Response("Bad class code", { status: 400 });
      if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
      const stub = env.CLASSROOM.get(env.CLASSROOM.idFromName(code));
      return stub.fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};

function cleanName(s) {
  return String(s || "").replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁤﻿]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);
}
function rid(n = 10) { const a = "abcdefghijkmnpqrstuvwxyz23456789"; let s = ""; const b = crypto.getRandomValues(new Uint8Array(n)); for (const x of b) s += a[x % a.length]; return s; }
function sameText(a, b) { // compare without leaking length/timing much
  a = String(a || ""); b = String(b || ""); let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
// guest passwords are stored only as salted PBKDF2 hashes
async function hashPw(pw, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(pw)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 5000 }, key, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function acctKey(u) { return cleanName(u).toLowerCase(); }
function fresh(code) { return { created: false, code, students: {}, games: {}, history: [], stats: emptyStats(), settings: { armyView: false }, tour: null, createdAt: Date.now() }; }

export class Classroom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.s = null;
    ctx.blockConcurrencyWhile(async () => {
      this.s = (await ctx.storage.get("s")) || null;
      if (this.s && !this.s.settings) this.s.settings = { armyView: false }; // classes made before settings existed
      if (this.s && this.s.tour === undefined) this.s.tour = null;
      if (this.s && this.s.code === GUEST_ROOM && !this.s.accounts) this.s.accounts = {};
    });
  }
  async save() { await this.ctx.storage.put("s", this.s); }

  async fetch(request) {
    const url = new URL(request.url);
    const role = url.pathname.endsWith("/teacher") ? "teacher" : "student";
    const code = (url.searchParams.get("class") || "").toLowerCase();
    if (!this.s) this.s = fresh(code);
    if (this.s.code === GUEST_ROOM && !this.s.accounts) this.s.accounts = {};
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server, [role]);
    server.serializeAttachment({ role, sid: null, authed: false });
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---------- messages ----------
  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > 2000) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== "object") return;
    const a = ws.deserializeAttachment() || {};
    try {
      if (a.role === "teacher") await this.onTeacher(ws, a, m);
      else await this.onStudent(ws, a, m);
    } catch (e) {
      this.send(ws, { t: "error", msg: "Something went wrong on the server." });
    }
  }
  async webSocketClose(ws) {
    try { ws.close(); } catch {}
    if (this.isGuestRoom()) { // a guest who leaves stops waiting for a game
      const a = ws.deserializeAttachment() || {}, st = a.sid && this.s.students[a.sid];
      if (st && st.queued && !this.onlineSids().has(st.sid)) { st.queued = null; await this.save(); }
    }
    this.broadcast();
  }
  isGuestRoom() { return !!(this.s && this.s.code === GUEST_ROOM); }
  async webSocketError(ws) { this.broadcast(); }

  async onStudent(ws, a, m) {
    const s = this.s;
    if (m.t === "join" && this.isGuestRoom()) {
      if (!s.created || !Object.keys(s.accounts).length) { this.send(ws, { t: "error", fatal: true, msg: "The special guests room isn't open yet." }); return; }
      const acct = s.accounts[acctKey(m.user)];
      const ok = acct && sameText(await hashPw(m.pw || "", acct.salt), acct.hash);
      if (!ok) {
        a.fails = (a.fails || 0) + 1; ws.serializeAttachment(a);
        this.send(ws, { t: "error", fatal: true, msg: "That username and password don't match." });
        if (a.fails >= 6) { try { ws.close(1008, "too many tries"); } catch {} }
        return;
      }
      const key = acctKey(m.user);
      let st = Object.values(s.students).find(x => x.account === key);
      if (!st) { const sid = rid(12); st = s.students[sid] = { sid, name: acct.name, account: key, locked: true, gameId: null, games: 0, wins: 0, joinedAt: Date.now() }; }
      st.name = acct.name;
      const old = st.gameId && s.games[st.gameId];
      if (!old || old.phase === "over") st.gameId = null; // logging in starts on the menu, unless a game is still going
      a.sid = st.sid; ws.serializeAttachment(a);
      this.send(ws, { t: "you", sid: st.sid, name: st.name, guest: true });
      await this.save(); this.broadcast(); return;
    }
    if (m.t === "join") {
      if (!s.created) { this.send(ws, { t: "error", fatal: true, msg: "There's no class with that code. Check the code with your teacher." }); return; }
      let st = typeof m.sid === "string" ? s.students[m.sid] : null;
      const name = cleanName(m.name);
      if (!st) {
        if (!name) { this.send(ws, { t: "error", fatal: true, msg: "Please type your name." }); return; }
        if (Object.keys(s.students).length >= 80) { this.send(ws, { t: "error", fatal: true, msg: "This class is full." }); return; }
        const sid = rid(12);
        st = s.students[sid] = { sid, name, gameId: null, games: 0, wins: 0, joinedAt: Date.now() };
      } else if (name && !st.locked) st.name = name; // once the teacher renames a student, the name sticks
      a.sid = st.sid; ws.serializeAttachment(a);
      this.send(ws, { t: "you", sid: st.sid, name: st.name });
      await this.save(); this.broadcast(); return;
    }
    const st = a.sid && s.students[a.sid]; if (!st) return;
    if (this.isGuestRoom() && (m.t === "queue" || m.t === "unqueue" || m.t === "home")) {
      const cur = st.gameId && s.games[st.gameId], free = !cur || cur.phase === "over";
      if (m.t === "home" && free) { st.gameId = null; st.queued = null; }
      else if (m.t === "unqueue") st.queued = null;
      else if (m.t === "queue" && free) { st.gameId = null; st.queued = st.queued || Date.now(); this.matchmake(); }
      await this.save(); this.broadcast(); return;
    }
    const g = st.gameId && s.games[st.gameId]; if (!g) return;
    const i = g.sids.indexOf(st.sid); if (i < 0) return;
    if (m.t === "pick") {
      if (m.round !== g.round || m.level !== g.t.level) { this.broadcast(); return; }
      if (!pickCard(g, i, m.card | 0)) { this.broadcast(); return; }
      if (bothPicked(g)) { reveal(g, s.stats); if (g.phase === "over") this.finish(g); }
    } else if (m.t === "next") {
      if (g.phase !== "result" || m.round !== g.round) return;
      startRound(g); if (g.phase === "over") this.finish(g);
    } else if (m.t === "siege") {
      if (m.round !== g.round || !toSiege(g)) return;
    } else return;
    await this.save(); this.broadcast();
  }

  async onTeacher(ws, a, m) {
    const s = this.s;
    if (m.t === "auth") {
      const pw = this.env.TEACHER_PASSWORD;
      if (!pw) { this.send(ws, { t: "error", fatal: true, msg: "No teacher password is set yet. Add TEACHER_PASSWORD in Cloudflare (see the setup guide)." }); return; }
      if (!sameText(m.pw, pw)) { this.send(ws, { t: "error", fatal: true, msg: "Wrong password." }); return; }
      if (!s.created) {
        if (!m.create) { this.send(ws, { t: "error", fatal: true, msg: "There's no class with that code yet. Use Create a class instead." }); return; }
        s.created = true; s.createdAt = Date.now(); await this.save();
      }
      a.authed = true; ws.serializeAttachment(a);
      this.send(ws, this.teacherSnapshot()); return;
    }
    if (!a.authed) return;
    if (m.t === "pair") {
      const A = s.students[m.a], B = s.students[m.b];
      if (!A || !B || A === B || this.busy(A) || this.busy(B) || this.tourPlaying(A) || this.tourPlaying(B)) { this.send(ws, { t: "error", msg: "Those two students can't be paired right now." }); return; }
      this.pairUp(A, B);
    } else if (m.t === "autopair") {
      const online = this.onlineSids();
      const free = shuffle(Object.values(s.students).filter(x => online.has(x.sid) && !this.busy(x) && !this.tourPlaying(x)));
      for (let k = 0; k + 1 < free.length; k += 2) this.pairUp(free[k], free[k + 1]);
    } else if (m.t === "end") {
      const g = s.games[m.gid]; if (!g || g.phase === "over") return;
      endGame(g, "teacher"); this.finish(g);
    } else if (m.t === "remove") {
      const st = s.students[m.sid]; if (!st) return;
      const g = st.gameId && s.games[st.gameId];
      const T = s.tour;
      if (T && T.status === "running" && T.names[st.sid]) {
        T.out[st.sid] = true; // they forfeit every match still to come
        const tm = g && g.tm && T.matches[g.tm];
        if (tm && !tm.winner) tm.force = tm.a === st.sid ? tm.b : tm.a;
      }
      if (g && g.phase !== "over") { endGame(g, "teacher"); this.finish(g); }
      delete s.students[m.sid];
      for (const w of this.ctx.getWebSockets("student")) { const x = w.deserializeAttachment(); if (x && x.sid === m.sid) { this.send(w, { t: "error", fatal: true, msg: "Your teacher removed you from the class." }); try { w.close(1000, "removed"); } catch {} } }
      this.cleanupGames();
    } else if ((m.t === "gadd" || m.t === "gpw" || m.t === "gdel") && this.isGuestRoom()) {
      const key = acctKey(m.user), name = cleanName(m.user);
      if (!key) { this.send(ws, { t: "error", msg: "Type a username." }); return; }
      if (m.t === "gdel") {
        if (!s.accounts[key]) return;
        delete s.accounts[key];
        for (const st of Object.values(s.students).filter(x => x.account === key)) {
          const g = st.gameId && s.games[st.gameId];
          if (g && g.phase !== "over") { endGame(g, "teacher"); this.finish(g); }
          delete s.students[st.sid];
          for (const w of this.ctx.getWebSockets("student")) { const x = w.deserializeAttachment(); if (x && x.sid === st.sid) { this.send(w, { t: "error", fatal: true, msg: "This guest login was removed." }); try { w.close(1000, "removed"); } catch {} } }
        }
        this.cleanupGames();
      } else {
        const pw = String(m.pw || "");
        if (pw.length < 4 || pw.length > 40) { this.send(ws, { t: "error", msg: "Passwords need 4 to 40 characters." }); return; }
        if (m.t === "gadd" && s.accounts[key]) { this.send(ws, { t: "error", msg: "That username is already taken." }); return; }
        if (m.t === "gpw" && !s.accounts[key]) return;
        if (m.t === "gadd" && Object.keys(s.accounts).length >= 40) { this.send(ws, { t: "error", msg: "That's the most guest logins this room can hold." }); return; }
        const salt = rid(16);
        s.accounts[key] = { name: m.t === "gadd" ? name : s.accounts[key].name, salt, hash: await hashPw(pw, salt), createdAt: Date.now() };
      }
    } else if (m.t === "tstart") {
      if (s.tour && s.tour.status === "running") { this.send(ws, { t: "error", msg: "A tournament is already running." }); return; }
      const err = this.startTour([5, 7, 10].includes(m.target) ? m.target : 10);
      if (err) { this.send(ws, { t: "error", msg: err }); return; }
    } else if (m.t === "tadvance") {
      const T = s.tour; if (!T || T.status !== "running") return;
      const tm = T.matches[m.mid]; if (!tm || tm.winner || (m.sid !== tm.a && m.sid !== tm.b)) return;
      const g = tm.gameId && s.games[tm.gameId];
      if (g && g.phase !== "over") { tm.force = m.sid; endGame(g, "teacher"); this.finish(g); }
      else { tm.note = "advanced"; this.resolveMatch(tm, m.sid); }
    } else if (m.t === "tcancel") {
      const T = s.tour; if (!T) return;
      const wasRunning = T.status === "running";
      T.status = "cancelled";
      if (wasRunning) for (const g of Object.values(s.games)) if (g.tm && g.phase !== "over") { endGame(g, "teacher"); this.finish(g); }
      s.tour = null;
    } else if (m.t === "rename") {
      const st = s.students[m.sid], name = cleanName(m.name); if (!st || !name) return;
      st.name = name; st.locked = true;
      for (const g of Object.values(s.games)) { const i = g.sids.indexOf(st.sid); if (i >= 0) g.names[i] = name; }
      for (const h of s.history) if (h.sids) { const i = h.sids.indexOf(st.sid); if (i >= 0) h.names[i] = name; }
      if (s.tour && s.tour.names[st.sid]) s.tour.names[st.sid] = name;
    } else if (m.t === "settings") {
      s.settings.armyView = !!m.armyView;
    } else if (m.t === "clear") {
      s.history = []; s.stats = emptyStats();
      for (const st of Object.values(s.students)) { st.games = 0; st.wins = 0; }
    } else return;
    await this.save(); this.broadcast();
  }

  // ---------- helpers ----------
  busy(st) { const g = st.gameId && this.s.games[st.gameId]; return !!(g && g.phase !== "over"); }
  pairUp(A, B, target = 10) {
    const s = this.s, id = rid(8);
    const [p0, p1] = Math.random() < 0.5 ? [A, B] : [B, A];
    s.games[id] = createGame(id, [p0.sid, p1.sid], [p0.name, p1.name], target);
    p0.gameId = id; p1.gameId = id;
    this.cleanupGames();
    return id;
  }
  cleanupGames() {
    const s = this.s, used = new Set(Object.values(s.students).map(x => x.gameId));
    for (const id of Object.keys(s.games)) if (!used.has(id)) delete s.games[id];
  }
  finish(g) {
    const s = this.s, w = winnerOf(g);
    s.stats.games++;
    g.sids.forEach((sid, i) => { const st = s.students[sid]; if (st) { st.games++; if (w === i) st.wins++; } });
    s.history.unshift({ id: g.id, sids: g.sids.slice(), names: g.names.slice(), score: g.score, winner: w, rounds: g.round, why: g.final.why, endedAt: g.endedAt, startedAt: g.startedAt, tour: !!g.tm });
    if (s.history.length > 200) s.history.length = 200;
    this.tourGameOver(g);
  }

  // ---------- tournament ----------
  // Single elimination where everyone plays for every place: each round, winners of a group play on for the
  // top half of its places and losers play for the bottom half, until every group is down to one student.
  tourPlaying(st) { const T = this.s.tour; return !!(T && T.status === "running" && T.names[st.sid] && !T.places[st.sid]); }
  startTour(target) {
    const s = this.s, online = this.onlineSids();
    const players = shuffle(Object.values(s.students).filter(x => online.has(x.sid) && !this.busy(x)));
    if (players.length < 2) return "A tournament needs at least 2 students online who aren't in a game.";
    const T = s.tour = { id: rid(6), status: "running", target, n: players.length, rounds: Math.ceil(Math.log2(players.length)),
      startedAt: Date.now(), endedAt: null, names: {}, out: {}, byes: {}, places: {}, groups: [], matches: {} };
    for (const p of players) { T.names[p.sid] = p.name; p.gameId = null; }
    this.cleanupGames();
    this.runGroup(this.addGroup(1, players.length, 0, players.map(p => p.sid)));
    return null;
  }
  addGroup(lo, hi, depth, sids) {
    const T = this.s.tour, G = { id: T.groups.length, lo, hi, depth, sids, matches: [], bye: null, done: false };
    T.groups.push(G); return G;
  }
  runGroup(G) {
    const T = this.s.tour;
    if (G.sids.length === 1) { T.places[G.sids[0]] = G.lo; G.done = true; this.checkTourDone(); return; }
    let list = G.sids.slice();
    if (list.length % 2) { // one bye: someone still playing, who has had the fewest byes
      const active = list.filter(x => !T.out[x]), pool = active.length ? active : list;
      const fewest = Math.min(...pool.map(x => T.byes[x] || 0)), cand = pool.filter(x => (T.byes[x] || 0) === fewest);
      G.bye = cand[Math.floor(Math.random() * cand.length)];
      T.byes[G.bye] = (T.byes[G.bye] || 0) + 1;
      list = list.filter(x => x !== G.bye);
    }
    shuffle(list);
    for (let k = 0; k < list.length; k += 2) {
      const m = { id: rid(6), group: G.id, a: list[k], b: list[k + 1], gameId: null, winner: null, loser: null, score: null, games: 0, note: "", force: null };
      T.matches[m.id] = m; G.matches.push(m.id);
    }
    for (const mid of G.matches.slice()) if (this.s.tour === T) this.startMatch(T.matches[mid]);
  }
  startMatch(m) {
    const s = this.s, T = s.tour;
    const oa = T.out[m.a] || !s.students[m.a], ob = T.out[m.b] || !s.students[m.b];
    if (oa || ob) { m.note = "forfeit"; this.resolveMatch(m, oa && ob ? (Math.random() < 0.5 ? m.a : m.b) : oa ? m.b : m.a); return; }
    m.games++;
    const id = this.pairUp(s.students[m.a], s.students[m.b], T.target);
    s.games[id].tm = m.id; m.gameId = id;
  }
  tourGameOver(g) {
    const T = this.s.tour; if (!T || T.status !== "running" || !g.tm) return;
    const m = T.matches[g.tm]; if (!m || m.winner || m.gameId !== g.id) return;
    m.score = g.score.slice(); m.scoreSids = g.sids.slice();
    const wi = winnerOf(g), w = m.force || (wi >= 0 ? g.sids[wi] : null);
    if (m.force) m.note = "advanced";
    m.force = null;
    if (!w) { m.note = "tie"; this.startMatch(m); return; } // tied: play it again
    this.resolveMatch(m, w);
  }
  resolveMatch(m, w) {
    const T = this.s.tour;
    m.winner = w; m.loser = w === m.a ? m.b : m.a;
    const G = T.groups[m.group];
    if (G.done || G.matches.some(id => !T.matches[id].winner)) return;
    G.done = true;
    const W = G.matches.map(id => T.matches[id].winner).concat(G.bye ? [G.bye] : []);
    const L = G.matches.map(id => T.matches[id].loser);
    const gw = this.addGroup(G.lo, G.lo + W.length - 1, G.depth + 1, W);
    const gl = this.addGroup(G.lo + W.length, G.hi, G.depth + 1, L);
    this.runGroup(gw); this.runGroup(gl);
  }
  checkTourDone() {
    const T = this.s.tour;
    if (T && T.status === "running" && Object.keys(T.places).length >= T.n) { T.status = "done"; T.endedAt = Date.now(); }
  }
  tourInfo(sid) {
    const T = this.s.tour; if (!T || !T.names[sid]) return null;
    const info = { status: T.status, n: T.n, rounds: T.rounds, target: T.target, place: T.places[sid] || null };
    const G = T.groups.filter(x => !x.done && x.sids.includes(sid)).pop();
    if (G) {
      const m = G.matches.map(id => T.matches[id]).find(x => x.a === sid || x.b === sid);
      Object.assign(info, { lo: G.lo, hi: G.hi, round: G.depth + 1, bye: G.bye === sid, waiting: !m || !!m.winner,
        rematch: !!(m && !m.winner && m.games > 1), opp: m ? T.names[m.a === sid ? m.b : m.a] : null });
    }
    if (T.status === "done") info.standings = this.standings();
    return info;
  }
  standings() {
    const T = this.s.tour;
    return Object.entries(T.places).sort((a, b) => a[1] - b[1]).map(([sid, place]) => ({ name: T.names[sid], place, out: !!T.out[sid] }));
  }
  matchmake() { // pair the two guests who have been waiting longest
    const online = this.onlineSids();
    const q = Object.values(this.s.students).filter(x => x.queued && online.has(x.sid) && !this.busy(x)).sort((a, b) => a.queued - b.queued);
    for (let k = 0; k + 1 < q.length; k += 2) { q[k].queued = null; q[k + 1].queued = null; this.pairUp(q[k], q[k + 1]); }
  }
  lobbyFor(st, online) {
    if (!this.isGuestRoom()) return null;
    const others = Object.values(this.s.students).filter(x => x.sid !== st.sid && online.has(x.sid))
      .map(x => ({ name: x.name, status: this.busy(x) ? "playing a game" : x.queued ? "looking for a game" : "on the menu" }));
    return { queued: !!st.queued, others };
  }
  onlineSids() {
    const set = new Set();
    for (const w of this.ctx.getWebSockets("student")) { const x = w.deserializeAttachment(); if (x && x.sid) set.add(x.sid); }
    return set;
  }
  teacherSnapshot() {
    const s = this.s, online = this.onlineSids();
    const accounts = this.isGuestRoom() ? Object.entries(s.accounts).map(([key, x]) => {
      const st = Object.values(s.students).find(y => y.account === key);
      return { user: x.name, key, online: !!(st && online.has(st.sid)), games: st ? st.games : 0, wins: st ? st.wins : 0 };
    }) : null;
    return { t: "class", code: s.code, guestRoom: this.isGuestRoom(), accounts,
      students: Object.values(s.students).map(x => ({ sid: x.sid, name: x.name, queued: !!x.queued, online: online.has(x.sid), gameId: x.gameId, busy: this.busy(x), tour: this.tourPlaying(x), games: x.games, wins: x.wins })),
      games: Object.values(s.games).map(g => ({ ...teacherView(g), tm: g.tm || null })), history: s.history.slice(0, 60), stats: s.stats, settings: s.settings,
      tour: s.tour ? { ...s.tour, standings: this.standings() } : null };
  }
  send(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch {} }
  broadcast() {
    const s = this.s; if (!s) return;
    let snap = null;
    for (const w of this.ctx.getWebSockets("teacher")) { const x = w.deserializeAttachment(); if (x && x.authed) this.send(w, snap || (snap = this.teacherSnapshot())); }
    const online = this.onlineSids(), army = !!(s.settings && s.settings.armyView) || this.isGuestRoom();
    for (const w of this.ctx.getWebSockets("student")) {
      const x = w.deserializeAttachment(); if (!x || !x.sid) continue;
      const st = s.students[x.sid]; if (!st) continue;
      const g = st.gameId && s.games[st.gameId];
      this.send(w, { t: "state", name: st.name, game: g ? viewFor(g, g.sids.indexOf(st.sid), { army }) : null, record: { games: st.games, wins: st.wins }, tour: this.tourInfo(st.sid), lobby: this.lobbyFor(st, online) });
    }
  }
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
