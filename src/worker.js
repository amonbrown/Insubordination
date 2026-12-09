// Insubordination classroom server: one Durable Object per class code.
import { DurableObject } from "cloudflare:workers";
import { createGame, startRound, pickCard, bothPicked, reveal, toSiege, endGame, winnerOf, viewFor, teacherView, emptyStats } from "./rules.js";

const CODE_RE = /^[a-z0-9]{4,8}$/;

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
function fresh(code) { return { created: false, code, students: {}, games: {}, history: [], stats: emptyStats(), settings: { armyView: false }, createdAt: Date.now() }; }

export class Classroom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.s = null;
    ctx.blockConcurrencyWhile(async () => {
      this.s = (await ctx.storage.get("s")) || null;
      if (this.s && !this.s.settings) this.s.settings = { armyView: false }; // classes made before settings existed
    });
  }
  async save() { await this.ctx.storage.put("s", this.s); }

  async fetch(request) {
    const url = new URL(request.url);
    const role = url.pathname.endsWith("/teacher") ? "teacher" : "student";
    const code = (url.searchParams.get("class") || "").toLowerCase();
    if (!this.s) this.s = fresh(code);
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
  async webSocketClose(ws) { try { ws.close(); } catch {} this.broadcast(); }
  async webSocketError(ws) { this.broadcast(); }

  async onStudent(ws, a, m) {
    const s = this.s;
    if (m.t === "join") {
      if (!s.created) { this.send(ws, { t: "error", fatal: true, msg: "There's no class with that code. Check the code with your teacher." }); return; }
      let st = typeof m.sid === "string" ? s.students[m.sid] : null;
      const name = cleanName(m.name);
      if (!st) {
        if (!name) { this.send(ws, { t: "error", fatal: true, msg: "Please type your name." }); return; }
        if (Object.keys(s.students).length >= 80) { this.send(ws, { t: "error", fatal: true, msg: "This class is full." }); return; }
        const sid = rid(12);
        st = s.students[sid] = { sid, name, gameId: null, games: 0, wins: 0, joinedAt: Date.now() };
      } else if (name) st.name = name;
      a.sid = st.sid; ws.serializeAttachment(a);
      this.send(ws, { t: "you", sid: st.sid, name: st.name });
      await this.save(); this.broadcast(); return;
    }
    const st = a.sid && s.students[a.sid]; if (!st) return;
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
      if (!A || !B || A === B || this.busy(A) || this.busy(B)) { this.send(ws, { t: "error", msg: "Those two students can't be paired right now." }); return; }
      this.pairUp(A, B);
    } else if (m.t === "autopair") {
      const online = this.onlineSids();
      const free = shuffle(Object.values(s.students).filter(x => online.has(x.sid) && !this.busy(x)));
      for (let k = 0; k + 1 < free.length; k += 2) this.pairUp(free[k], free[k + 1]);
    } else if (m.t === "end") {
      const g = s.games[m.gid]; if (!g || g.phase === "over") return;
      endGame(g, "teacher"); this.finish(g);
    } else if (m.t === "remove") {
      const st = s.students[m.sid]; if (!st) return;
      const g = st.gameId && s.games[st.gameId];
      if (g && g.phase !== "over") { endGame(g, "teacher"); this.finish(g); }
      delete s.students[m.sid];
      for (const w of this.ctx.getWebSockets("student")) { const x = w.deserializeAttachment(); if (x && x.sid === m.sid) { this.send(w, { t: "error", fatal: true, msg: "Your teacher removed you from the class." }); try { w.close(1000, "removed"); } catch {} } }
      this.cleanupGames();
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
  pairUp(A, B) {
    const s = this.s, id = rid(8);
    const [p0, p1] = Math.random() < 0.5 ? [A, B] : [B, A];
    s.games[id] = createGame(id, [p0.sid, p1.sid], [p0.name, p1.name]);
    p0.gameId = id; p1.gameId = id;
    this.cleanupGames();
  }
  cleanupGames() {
    const s = this.s, used = new Set(Object.values(s.students).map(x => x.gameId));
    for (const id of Object.keys(s.games)) if (!used.has(id)) delete s.games[id];
  }
  finish(g) {
    const s = this.s, w = winnerOf(g);
    s.stats.games++;
    g.sids.forEach((sid, i) => { const st = s.students[sid]; if (st) { st.games++; if (w === i) st.wins++; } });
    s.history.unshift({ id: g.id, names: g.names, score: g.score, winner: w, rounds: g.round, why: g.final.why, endedAt: g.endedAt, startedAt: g.startedAt });
    if (s.history.length > 200) s.history.length = 200;
  }
  onlineSids() {
    const set = new Set();
    for (const w of this.ctx.getWebSockets("student")) { const x = w.deserializeAttachment(); if (x && x.sid) set.add(x.sid); }
    return set;
  }
  teacherSnapshot() {
    const s = this.s, online = this.onlineSids();
    return { t: "class", code: s.code,
      students: Object.values(s.students).map(x => ({ sid: x.sid, name: x.name, online: online.has(x.sid), gameId: x.gameId, busy: this.busy(x), games: x.games, wins: x.wins })),
      games: Object.values(s.games).map(teacherView), history: s.history.slice(0, 60), stats: s.stats, settings: s.settings };
  }
  send(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch {} }
  broadcast() {
    const s = this.s; if (!s) return;
    let snap = null;
    for (const w of this.ctx.getWebSockets("teacher")) { const x = w.deserializeAttachment(); if (x && x.authed) this.send(w, snap || (snap = this.teacherSnapshot())); }
    for (const w of this.ctx.getWebSockets("student")) {
      const x = w.deserializeAttachment(); if (!x || !x.sid) continue;
      const st = s.students[x.sid]; if (!st) continue;
      const g = st.gameId && s.games[st.gameId];
      this.send(w, { t: "state", name: st.name, game: g ? viewFor(g, g.sids.indexOf(st.sid), { army: !!(s.settings && s.settings.armyView) }) : null, record: { games: st.games, wins: st.wins } });
    }
  }
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
