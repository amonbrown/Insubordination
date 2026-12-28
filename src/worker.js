// Insubordination classroom server: one Durable Object per class code.
import { DurableObject } from "cloudflare:workers";
import { createGame, startRound, pickCard, bothPicked, reveal, toSiege, endGame, winnerOf, viewFor, teacherView, emptyStats } from "./rules.js";
import * as M from "./multi.js";
import * as AI from "./ai.js";

const EXP = M.EXP_KEYS; // expansions: sf Special Forces · ef Elite Forces · af Allied Forces · cf Covert Forces. A game is "base" or any mix, like "sf+cf"
const isMulti = g => g && g.kind === "multi";
// computer fill: computer players take empty seats in a class game. Their seat ids start with "cpu:" and they belong to no student
const isCpu = sid => typeof sid === "string" && sid.startsWith("cpu:");
function runBots(g, stats) {
  if (isMulti(g) && g.phase !== "over" && g.sids.some(isCpu)) AI.botsAct(g, i => isCpu(g.sids[i]), stats);
  if (isMulti(g) && g.phase === "brief" && g.brief) { // computer players are always ready on the special-cards screen
    g.sids.forEach((x, i) => { if (isCpu(x) && !g.brief.who.includes(i)) g.brief.who.push(i); });
    if (!g.sids.some(x => !isCpu(x))) { M.startBattle(g); runBots(g, stats); }
  }
}
const winnerAny = g => isMulti(g) ? M.winnerOfMulti(g) : winnerOf(g);
const endAny = (g, why) => isMulti(g) ? M.endMulti(g, why) : endGame(g, why);
function cardOf(x) { return typeof x === "string" ? x.slice(0, 12) : x | 0; }
// a game's settings: which version, and how many players
const SIZES = [2, 3, 4, 5, 6, 7, 8]; // 5 to 8 players: free-for-all
function cleanPref(game, size) { return { game: M.normGame(game), size: SIZES.includes(+size) ? +size : 2 }; }
// keep only the expansions in the allowed list
function limitGame(game, allowed) { const g = M.normGame(game); return g === "base" ? g : M.normGame(g.split("+").filter(k => allowed.includes(k)).join("+")); }
function gameDesc(p) { const g = M.normGame(p.game); if (g === "base") return `${p.size > 4 ? "Free-for-all" : p.size > 2 ? "Melee" : "Base game"}, ${p.size} players`;
  const ks = g.split("+"); return `${ks.length === 1 ? M.EXP_NAMES[ks[0]] : ks.map(k => M.EXP_NAMES[k].replace(" Forces", "")).join(" + ") + " Forces"}${p.size > 4 ? " Free-for-all" : ""}, ${p.size} players`; }

const CODE_RE = /^[a-z0-9]{4,8}$/;
const GUEST_ROOM = "guests"; // a reserved room where special guests log in with a username and password
const REGISTRY = "__registry__"; // an internal room that keeps the list of class codes (not reachable by students)
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

// teacher-only class manager: list, find and delete classes. Every call needs the teacher password.
async function adminAPI(request, env, url) {
  if (request.method !== "POST") return json({ error: "Use POST." }, 405);
  let b; try { b = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  if (!env.TEACHER_PASSWORD) return json({ error: "No teacher password is set yet. Add TEACHER_PASSWORD in Cloudflare." }, 500);
  if (!sameText(b && b.pw, env.TEACHER_PASSWORD)) return json({ error: "Wrong password." }, 401);
  const stub = name => env.CLASSROOM.get(env.CLASSROOM.idFromName(name));
  const call = (name, path, body) => stub(name).fetch("https://internal" + path, { method: "POST", body: JSON.stringify(body || {}) }).then(r => r.json());
  if (url.pathname === "/api/classes") {
    const { codes } = await call(REGISTRY, "/reg/list");
    const infos = await Promise.all(codes.map(c => call(c, "/admin/info").catch(() => null)));
    const gone = codes.filter((c, i) => infos[i] && !infos[i].created);
    if (gone.length) await call(REGISTRY, "/reg/remove", { codes: gone });
    return json({ classes: infos.filter(x => x && x.created) });
  }
  const code = String((b && b.code) || "").trim().toLowerCase();
  if (!CODE_RE.test(code)) return json({ error: "Class codes are 4–8 letters or numbers." }, 400);
  if (url.pathname === "/api/classes/find") {
    const info = await call(code, "/admin/info");
    if (!info.created) return json({ error: `There's no class with the code ${code.toUpperCase()}.` }, 404);
    await call(REGISTRY, "/reg/add", { code }); return json({ ok: true });
  }
  if (url.pathname === "/api/classes/delete") {
    await call(code, "/admin/delete"); await call(REGISTRY, "/reg/remove", { codes: [code] });
    return json({ ok: true });
  }
  return json({ error: "Not found." }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/classes")) return adminAPI(request, env, url);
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
function fresh(code) { return { created: false, code, students: {}, games: {}, history: [], stats: emptyStats(), settings: { armyView: false, game: "base", size: 2 }, tour: null, createdAt: Date.now() }; }

export class Classroom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.s = null;
    ctx.blockConcurrencyWhile(async () => {
      this.s = (await ctx.storage.get("s")) || null;
      if (this.s && !this.s.settings) this.s.settings = { armyView: false }; // classes made before settings existed
      if (this.s && !this.s.settings.game) Object.assign(this.s.settings, { game: "base", size: 2 });
      if (this.s && !this.s.v2) { // before the expansions could be mixed, "ef" meant Special Forces and Elite Forces together
        if (this.s.settings.game === "ef") this.s.settings.game = "sf+ef";
        if (this.s.tour && this.s.tour.game === "ef") this.s.tour.game = "sf+ef";
        for (const a of Object.values(this.s.accounts || {})) if (a.bots) a.bots.games = [...new Set(a.bots.games.flatMap(k => k === "ef" ? ["sf", "ef"] : EXP.includes(k) ? [k] : []))];
        this.s.v2 = true;
      }
      if (this.s && this.s.tour === undefined) this.s.tour = null;
      if (this.s && this.s.code === GUEST_ROOM && !this.s.accounts) this.s.accounts = {};
    });
  }
  async save() {
    if (!this.s) return;
    this.s.lastActive = Date.now();
    await this.ctx.storage.put("s", this.s);
    if (this.s.created && !this.listed) { this.listed = true; await this.listSelf(); } // classes made before the class manager join its list
  }
  async listSelf() {
    try { await this.env.CLASSROOM.get(this.env.CLASSROOM.idFromName(REGISTRY)).fetch("https://internal/reg/add", { method: "POST", body: JSON.stringify({ code: this.s.code }) }); } catch {}
  }
  // internal: the list of class codes (only in the registry room)
  async registry(path, request) {
    const reg = (await this.ctx.storage.get("reg")) || { codes: {} };
    let b = {}; try { b = await request.json(); } catch {}
    if (path === "/reg/add" && CODE_RE.test(b.code || "")) { reg.codes[b.code] = reg.codes[b.code] || Date.now(); await this.ctx.storage.put("reg", reg); }
    if (path === "/reg/remove") { for (const c of b.codes || []) delete reg.codes[c]; await this.ctx.storage.put("reg", reg); }
    return json({ codes: Object.keys(reg.codes) });
  }
  // internal: a summary of this class, or delete it completely
  async admin(path) {
    const s = this.s;
    if (path === "/admin/info") {
      if (!s || !s.created) return json({ created: false });
      const online = this.onlineSids(), studs = Object.values(s.students);
      const teachers = this.ctx.getWebSockets("teacher").filter(w => (w.deserializeAttachment() || {}).authed).length;
      return json({ created: true, code: s.code, guest: s.code === GUEST_ROOM, createdAt: s.createdAt, lastActive: s.lastActive || s.createdAt,
        students: studs.length, online: studs.filter(x => online.has(x.sid)).length, live: Object.values(s.games).filter(g => g.phase !== "over").length,
        played: s.stats ? s.stats.games : 0, guests: s.accounts ? Object.keys(s.accounts).length : 0, tour: !!(s.tour && s.tour.status === "running"),
        settings: s.settings || null, teachers });
    }
    if (path === "/admin/delete") {
      for (const w of this.ctx.getWebSockets()) {
        this.send(w, { t: "error", fatal: true, msg: "This class was deleted by the teacher." });
        try { w.close(1000, "class deleted"); } catch {}
      }
      await this.ctx.storage.deleteAll();
      this.s = null; this.listed = false;
      return json({ ok: true });
    }
    return json({ error: "Not found." }, 404);
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/reg/")) return this.registry(url.pathname, request);
    if (url.pathname.startsWith("/admin/")) return this.admin(url.pathname);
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
      else if (m.t === "queue" && free) { const p = cleanPref(m.game, m.size); p.game = limitGame(p.game, botsOf(s.accounts[st.account]).games); st.gameId = null; st.pref = p; st.queued = Date.now(); this.matchmake(); }
      await this.save(); this.broadcast(); return;
    }
    const g = st.gameId && s.games[st.gameId]; if (!g) return;
    const i = g.sids.indexOf(st.sid); if (i < 0) return;
    if (m.t === "army") { // first come, first served
      const army = String(m.army || "");
      if (isMulti(g)) {
        const err = M.claimArmy(g, i, army); if (err) { this.send(ws, { t: "error", msg: err }); this.broadcast(); return; }
        if (M.allChosen(g)) M.beginMulti(g);
        runBots(g, s.stats);
      } else {
        if (g.phase !== "army" || g.armies[i] || !(g.pool || []).includes(army)) { this.broadcast(); return; }
        if (g.armies.includes(army)) { this.send(ws, { t: "error", msg: `${g.names[1 - i]} already took that army. Pick a different one.` }); this.broadcast(); return; }
        g.armies[i] = army;
        if (g.armies.every(Boolean)) startRound(g);
      }
      if (g.phase === "over") this.finish(g);
      await this.save(); this.broadcast(); return;
    }
    if (isMulti(g)) {
      if (m.t === "pick") {
        if (m.round !== g.round || m.level !== g.t.level) { this.broadcast(); return; }
        if (!M.pickCard(g, i, cardOf(m.card), m.opt === "high" || m.opt === "low" || m.opt === "copy" || m.opt === "sab" ? m.opt : undefined)) { this.broadcast(); return; }
        if (M.allPicked(g)) M.reveal(g, s.stats);
      } else if (m.t === "call") { if (!M.callIn(g, i, cardOf(m.card), s.stats)) return; }
      else if (m.t === "repair") { if (!M.repair(g, i, cardOf(m.card))) return; }
      else if (m.t === "peek") { if (!M.peek(g, i, m.card | 0)) return; }
      else if (m.t === "burst") { if (!M.burst(g, i, cardOf(m.card))) return; }
      else if (m.t === "act") { // any other choice: Track Switch, a Melee target, Outrider, Search and Rescue, Supply Train, Battle Plan
        const v = m.card === null || m.card === undefined ? null : typeof m.card === "number" ? m.card : String(m.card).slice(0, 12);
        if (!M.doAct(g, i, v, s.stats)) return;
      }
      else if (m.t === "ready") { // the special-cards screen: Ready, or 30 seconds passed
        if (g.phase !== "brief" || !g.brief) { this.broadcast(); return; }
        if (m.auto) { if (Date.now() - g.brief.at < M.BRIEF_MS - 3000) { this.broadcast(); return; } M.startBattle(g); }
        else M.briefReady(g, i, g.sids.map((x, k) => k));
      }
      else if (m.t === "next") { if (g.phase !== "result" || m.round !== g.round || !readyForNext(g, i, m)) { await this.save(); this.broadcast(); return; } M.nextRound(g); }
      else if (m.t === "siege") { if (m.round !== g.round || !M.toSiege(g)) return; }
      else return;
      runBots(g, s.stats);
      if (g.phase === "over" && !g.counted) this.finish(g);
      await this.save(); this.broadcast(); return;
    }
    if (m.t === "pick") {
      if (m.round !== g.round || m.level !== g.t.level) { this.broadcast(); return; }
      if (!pickCard(g, i, m.card | 0)) { this.broadcast(); return; }
      if (bothPicked(g)) { reveal(g, s.stats); if (g.phase === "over") this.finish(g); }
    } else if (m.t === "next") {
      if (g.phase !== "result" || m.round !== g.round) return;
      if (!readyForNext(g, i, m)) { await this.save(); this.broadcast(); return; }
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
        s.created = true; s.createdAt = Date.now(); await this.save(); await this.listSelf();
      }
      a.authed = true; ws.serializeAttachment(a);
      this.send(ws, this.teacherSnapshot()); return;
    }
    if (!a.authed) return;
    if (m.t === "pair") {
      const ids = Array.isArray(m.sids) ? m.sids : [m.a, m.b];
      const list = [...new Set(ids)].map(x => s.students[x]);
      const fill = this.fillTo(list.length);
      if (list.length < (fill ? 1 : 2) || list.length > M.MAX_PLAYERS || list.some(x => !x || this.busy(x) || this.tourPlaying(x))) { this.send(ws, { t: "error", msg: "Those students can't start a game right now." }); return; }
      this.startGame(list, s.settings);
    } else if (m.t === "autopair") {
      const online = this.onlineSids();
      const free = shuffle(Object.values(s.students).filter(x => online.has(x.sid) && !this.busy(x) && !this.tourPlaying(x)));
      for (const grp of this.fillOn() ? fillGroups(free, s.settings.size || 2) : groupUp(free, s.settings.size || 2)) this.startGame(grp, s.settings);
    } else if (m.t === "end") {
      const g = s.games[m.gid]; if (!g || g.phase === "over") return;
      endAny(g, "teacher"); this.finish(g);
    } else if (m.t === "remove") {
      const st = s.students[m.sid]; if (!st) return;
      const g = st.gameId && s.games[st.gameId];
      const T = s.tour;
      if (T && T.status === "running" && T.names[st.sid]) {
        T.out[st.sid] = true; // they forfeit every match still to come
      }
      if (g && g.phase !== "over") { endAny(g, "teacher"); this.finish(g); }
      delete s.students[m.sid];
      for (const w of this.ctx.getWebSockets("student")) { const x = w.deserializeAttachment(); if (x && x.sid === m.sid) { this.send(w, { t: "error", fatal: true, msg: "Your teacher removed you from the class." }); try { w.close(1000, "removed"); } catch {} } }
      this.cleanupGames();
    } else if (m.t === "gbots" && this.isGuestRoom()) { // which play-the-computer versions this guest may choose
      const acct = s.accounts[acctKey(m.user)]; if (!acct) return;
      const games = (Array.isArray(m.games) ? m.games : []).filter(x => EXP.includes(x));
      const sizes = (Array.isArray(m.sizes) ? m.sizes : []).map(Number).filter(x => SIZES.includes(x));
      acct.bots = { games: [...new Set(games)], sizes: [...new Set(sizes)], v: 2 };
    } else if ((m.t === "gadd" || m.t === "gpw" || m.t === "gdel") && this.isGuestRoom()) {
      const key = acctKey(m.user), name = cleanName(m.user);
      if (!key) { this.send(ws, { t: "error", msg: "Type a username." }); return; }
      if (m.t === "gdel") {
        if (!s.accounts[key]) return;
        delete s.accounts[key];
        for (const st of Object.values(s.students).filter(x => x.account === key)) {
          const g = st.gameId && s.games[st.gameId];
          if (g && g.phase !== "over") { endAny(g, "teacher"); this.finish(g); }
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
      const tm = T.matches[m.mid]; if (!tm || tm.winner || !tm.sids.includes(m.sid)) return;
      const g = tm.gameId && s.games[tm.gameId];
      if (g && g.phase !== "over") { tm.force = m.sid; endAny(g, "teacher"); this.finish(g); }
      else { tm.note = "advanced"; this.resolveMatch(tm, [m.sid, ...tm.sids.filter(x => x !== m.sid)]); }
    } else if (m.t === "tcancel") {
      const T = s.tour; if (!T) return;
      const wasRunning = T.status === "running";
      T.status = "cancelled";
      if (wasRunning) for (const g of Object.values(s.games)) if (g.tm && g.phase !== "over") { endAny(g, "teacher"); this.finish(g); }
      s.tour = null;
    } else if (m.t === "rename") {
      const st = s.students[m.sid], name = cleanName(m.name); if (!st || !name) return;
      st.name = name; st.locked = true;
      for (const g of Object.values(s.games)) { const i = g.sids.indexOf(st.sid); if (i >= 0) g.names[i] = name; }
      for (const h of s.history) if (h.sids) { const i = h.sids.indexOf(st.sid); if (i >= 0) h.names[i] = name; }
      if (s.tour && s.tour.names[st.sid]) s.tour.names[st.sid] = name;
    } else if (m.t === "settings") {
      if ("armyView" in m) s.settings.armyView = !!m.armyView;
      if ("fill" in m) s.settings.fill = !!m.fill;
      if ("game" in m || "size" in m) Object.assign(s.settings, cleanPref("game" in m ? m.game : s.settings.game, "size" in m ? m.size : s.settings.size));
    } else if (m.t === "clear") {
      s.history = []; s.stats = emptyStats();
      for (const st of Object.values(s.students)) { st.games = 0; st.wins = 0; }
    } else return;
    await this.save(); this.broadcast();
  }

  // ---------- helpers ----------
  busy(st) { const g = st.gameId && this.s.games[st.gameId]; return !!(g && g.phase !== "over"); }
  // start a game for 2-4 students. pref.game: "base" or "sf". 2-player Base uses the classic engine.
  // computer fill: how many seats a class game with k students gets (0 = no computer players): only in class games, with the
  // teacher's Fill option on, and never the classic 2-player Base game (that one has no computer players on the server)
  fillOn() { const s = this.s; return !this.isGuestRoom() && !!s.settings.fill && !(M.normGame(s.settings.game) === "base" && (s.settings.size || 2) === 2); }
  fillTo(k) { const size = this.s.settings.size || 2; return this.fillOn() && k < size ? size : 0; }
  startGame(list, pref, target) {
    const s = this.s, id = rid(8), ps = shuffle(list.slice());
    let sids = ps.map(x => x.sid), names = ps.map(x => x.name); const game = (pref && pref.game) || "base";
    const fill = pref === s.settings && !target ? this.fillTo(ps.length) : 0;
    if (fill) { for (let k = 1; sids.length < fill; k++) { sids.push("cpu:" + id + ":" + k); names.push("Computer " + k); } }
    s.games[id] = M.normGame(game) === "base" && sids.length === 2
      ? createGame(id, sids, names, target || 10, { pool: M.BASE_ARMIES })
      : M.createMulti(id, sids, names, { game: M.normGame(game), target: target ? scaleTarget(target, sids.length) : undefined });
    if (fill) s.games[id].fill = sids.length - ps.length; // how many computer players
    for (const p of ps) p.gameId = id;
    this.cleanupGames();
    return id;
  }
  cleanupGames() {
    const s = this.s, used = new Set(Object.values(s.students).map(x => x.gameId));
    for (const id of Object.keys(s.games)) if (!used.has(id)) delete s.games[id];
  }
  finish(g) {
    if (g.counted) return; g.counted = true;
    const s = this.s, w = winnerAny(g);
    s.stats.games++;
    g.sids.forEach((sid, i) => { const st = s.students[sid]; if (st) { st.games++; if (w === i) st.wins++; } });
    s.history.unshift({ id: g.id, sids: g.sids.slice(), names: g.names.slice(), armies: (g.armies || []).slice(), sf: !!g.sf, game: g.game || (g.sf ? "sf" : "base"), score: g.score, winner: w, rounds: g.round, why: g.final.why, endedAt: g.endedAt, startedAt: g.startedAt, tour: !!g.tm });
    if (s.history.length > 200) s.history.length = 200;
    this.tourGameOver(g);
  }

  // ---------- tournament ----------
  // Everyone plays for every place, in any version and with any number of students. Each round a group of
  // students (playing for places lo..hi) is split into tables of the chosen size (2, 3 or 4). Then everyone who
  // finished 1st at their table plays on for the top places, everyone who finished 2nd for the next places, and so
  // on, until every group is down to one student. 2-player tournaments with an odd group give one student a bye.
  tourPlaying(st) { const T = this.s.tour; return !!(T && T.status === "running" && T.names[st.sid] && !T.places[st.sid]); }
  startTour(target) {
    const s = this.s, online = this.onlineSids(), size = s.settings.size || 2;
    const players = shuffle(Object.values(s.students).filter(x => online.has(x.sid) && !this.busy(x)));
    if (players.length < 2) return "A tournament needs at least 2 students online who aren't in a game.";
    const T = s.tour = { id: rid(6), status: "running", target, game: s.settings.game || "base", size, n: players.length, rounds: tourRounds(players.length, size),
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
    const T = this.s.tour, size = T.size || 2;
    if (G.sids.length === 1) { T.places[G.sids[0]] = G.lo; G.done = true; this.checkTourDone(); return; }
    let list = G.sids.slice();
    if (size === 2 && list.length % 2) { // one bye: someone still playing, who has had the fewest byes
      const active = list.filter(x => !T.out[x]), pool = active.length ? active : list;
      const fewest = Math.min(...pool.map(x => T.byes[x] || 0)), cand = pool.filter(x => (T.byes[x] || 0) === fewest);
      G.bye = cand[Math.floor(Math.random() * cand.length)];
      T.byes[G.bye] = (T.byes[G.bye] || 0) + 1;
      list = list.filter(x => x !== G.bye);
    }
    for (const sids of tables(shuffle(list), size)) {
      const m = { id: rid(6), group: G.id, sids, a: sids[0], b: sids[1], gameId: null, order: null, winner: null, loser: null, score: null, games: 0, note: "", force: null };
      T.matches[m.id] = m; G.matches.push(m.id);
    }
    for (const mid of G.matches.slice()) if (this.s.tour === T) this.startMatch(T.matches[mid]);
  }
  startMatch(m) {
    const s = this.s, T = s.tour;
    const gone = x => T.out[x] || !s.students[x];
    const active = m.sids.filter(x => !gone(x)), out = shuffle(m.sids.filter(gone));
    if (active.length <= 1) { m.note = "forfeit"; this.resolveMatch(m, active.concat(out)); return; }
    m.games++;
    const id = this.startGame(active.map(x => s.students[x]), { game: T.game || "base" }, T.target);
    s.games[id].tm = m.id; m.gameId = id;
  }
  tourGameOver(g) {
    const T = this.s.tour; if (!T || T.status !== "running" || !g.tm) return;
    const m = T.matches[g.tm]; if (!m || m.winner || m.gameId !== g.id) return;
    m.score = g.score.slice(); m.scoreSids = g.sids.slice();
    const gone = x => T.out[x] || !this.s.students[x];
    const pts = sid => { const i = g.sids.indexOf(sid); return i >= 0 ? g.score[i] : -1; };
    const active = m.sids.filter(x => !gone(x)), out = shuffle(m.sids.filter(gone));
    let order;
    if (m.force) { order = [m.force, ...shuffle(active.filter(x => x !== m.force)).sort((x, y) => pts(y) - pts(x))]; m.note = "advanced"; }
    else if (g.final && g.final.winner !== undefined && g.final.winner !== null && active.includes(g.sids[g.final.winner])) { // won in sudden death
      const ws = g.sids[g.final.winner];
      order = [ws, ...shuffle(active.filter(x => x !== ws)).sort((x, y) => pts(y) - pts(x))];
    } else {
      order = shuffle(active.slice()).sort((x, y) => pts(y) - pts(x)); // ties below 1st place are broken at random
      const top = order.length ? pts(order[0]) : 0;
      if (order.length > 1 && pts(order[1]) === top && g.final && g.final.why !== "teacher") { m.force = null; m.note = "tie"; this.startMatch(m); return; } // tied for 1st: play it again
    }
    m.force = null;
    this.resolveMatch(m, order.concat(out.filter(x => !order.includes(x))));
  }
  // a table is done: order = finishing order, 1st first
  resolveMatch(m, order) {
    const T = this.s.tour;
    if (typeof order === "string") order = [order, ...m.sids.filter(x => x !== order)];
    m.order = order; m.winner = order[0]; m.loser = order[order.length - 1];
    const G = T.groups[m.group];
    if (G.done || G.matches.some(id => !T.matches[id].winner)) return;
    G.done = true;
    const ms = G.matches.map(id => T.matches[id]);
    const depth = Math.max(...ms.map(x => x.order.length));
    let lo = G.lo; const next = [];
    for (let p = 0; p < depth; p++) {
      const sids = ms.filter(x => x.order.length > p).map(x => x.order[p]).concat(p === 0 && G.bye ? [G.bye] : []);
      if (!sids.length) continue;
      next.push(this.addGroup(lo, lo + sids.length - 1, G.depth + 1, sids)); lo += sids.length;
    }
    for (const N of next) this.runGroup(N);
  }
  checkTourDone() {
    const T = this.s.tour;
    if (T && T.status === "running" && Object.keys(T.places).length >= T.n) { T.status = "done"; T.endedAt = Date.now(); }
  }
  tourInfo(sid) {
    const T = this.s.tour; if (!T || !T.names[sid]) return null;
    const info = { status: T.status, n: T.n, rounds: T.rounds, target: T.target, size: T.size || 2, game: T.game, place: T.places[sid] || null };
    const G = T.groups.filter(x => !x.done && x.sids.includes(sid)).pop();
    if (G) {
      const m = G.matches.map(id => T.matches[id]).find(x => x.sids.includes(sid));
      const opps = m ? m.sids.filter(x => x !== sid).map(x => T.names[x]) : [];
      Object.assign(info, { lo: G.lo, hi: G.hi, round: G.depth + 1, bye: G.bye === sid, waiting: !m || !!m.winner,
        rematch: !!(m && !m.winner && m.games > 1), opp: opps.join(", "), opps });
    }
    if (T.status === "done") info.standings = this.standings();
    return info;
  }
  standings() {
    const T = this.s.tour;
    return Object.entries(T.places).sort((a, b) => a[1] - b[1]).map(([sid, place]) => ({ name: T.names[sid], place, out: !!T.out[sid] }));
  }
  matchmake() { // guests who picked the same version and number of players play each other, longest waiting first
    const online = this.onlineSids(), byPref = {};
    const q = Object.values(this.s.students).filter(x => x.queued && online.has(x.sid) && !this.busy(x)).sort((a, b) => a.queued - b.queued);
    for (const x of q) { const p = cleanPref(x.pref && x.pref.game, x.pref && x.pref.size), k = p.game + p.size; (byPref[k] = byPref[k] || { p, list: [] }).list.push(x); }
    for (const { p, list } of Object.values(byPref))
      for (let k = 0; k + p.size <= list.length; k += p.size) { const grp = list.slice(k, k + p.size); grp.forEach(x => { x.queued = null; }); this.startGame(grp, p); }
  }
  lobbyFor(st, online) {
    if (!this.isGuestRoom()) return null;
    const desc = x => gameDesc(cleanPref(x.pref && x.pref.game, x.pref && x.pref.size));
    const others = Object.values(this.s.students).filter(x => x.sid !== st.sid && online.has(x.sid))
      .map(x => ({ name: x.name, status: this.busy(x) ? "playing a game" : x.queued ? `looking for a game (${desc(x)})` : "on the menu", pref: x.queued ? cleanPref(x.pref && x.pref.game, x.pref && x.pref.size) : null }));
    const acct = st.account && this.s.accounts[st.account];
    return { queued: !!st.queued, pref: st.pref ? cleanPref(st.pref.game, st.pref.size) : null, others, bots: botsOf(acct) };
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
      return { user: x.name, key, online: !!(st && online.has(st.sid)), games: st ? st.games : 0, wins: st ? st.wins : 0, bots: botsOf(x) };
    }) : null;
    return { t: "class", code: s.code, guestRoom: this.isGuestRoom(), accounts,
      students: Object.values(s.students).map(x => ({ sid: x.sid, name: x.name, queued: !!x.queued, online: online.has(x.sid), gameId: x.gameId, busy: this.busy(x), tour: this.tourPlaying(x), games: x.games, wins: x.wins })),
      games: Object.values(s.games).map(g => ({ ...(isMulti(g) ? M.teacherMulti(g) : teacherView(g)), tm: g.tm || null })), history: s.history.slice(0, 60), stats: s.stats, settings: s.settings,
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
      this.send(w, { t: "state", name: st.name, armyView: army, game: g ? { ...(isMulti(g) ? M.viewMulti(g, g.sids.indexOf(st.sid), { army }) : viewFor(g, g.sids.indexOf(st.sid), { army })), nextReady: nextReady(g) } : null, record: { games: st.games, wins: st.wins }, tour: this.tourInfo(st.sid), lobby: this.lobbyFor(st, online) });
    }
  }
}
// Next round: the timer (auto) moves on by itself; a click only counts as "ready", and once every player is ready it moves on early
function readyForNext(g, i, m) {
  if (m.auto) return true;
  if (!g.nextVotes || g.nextVotes.round !== g.round) g.nextVotes = { round: g.round, who: [] };
  if (!g.nextVotes.who.includes(i)) g.nextVotes.who.push(i);
  return g.nextVotes.who.length >= g.sids.filter(x => !isCpu(x)).length; // computer players are always ready
}
// who has clicked Next round this round (shown to the players)
function nextReady(g) { const cpu = (g.sids || []).map((x, i) => isCpu(x) ? i : -1).filter(i => i >= 0); return (g.nextVotes && g.nextVotes.round === g.round ? g.nextVotes.who.slice() : []).concat(cpu); } // computer players are always ready
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// computer fill: split students into as few tables of the chosen size as fit, spread evenly (computers fill the rest)
function fillGroups(list, size) {
  if (!list.length) return [];
  const k = Math.ceil(list.length / size), out = Array.from({ length: k }, () => []);
  list.forEach((x, i) => out[i % k].push(x));
  return out;
}
// split students into games of about the chosen size (Melee games hold 3 or 4, free-for-all games 5 to 8), never a game of 1
function groupUp(list, size) {
  const n = list.length; if (n < 2) return [];
  if (size === 2) { const out = []; for (let k = 0; k + 1 < n; k += 2) out.push(list.slice(k, k + 2)); return out; }
  let k = Math.max(1, Math.round(n / size));
  while (Math.ceil(n / k) > (size > 4 ? M.MAX_PLAYERS : 4)) k++;
  const out = Array.from({ length: k }, () => []);
  list.forEach((x, i) => out[i % k].push(x));
  return out.filter(g => g.length >= 2);
}

// tables for one tournament round: pairs for 2-player games, otherwise tables of 3 or 4 (never a table of 1)
function tables(list, size) {
  if (size === 2) { const out = []; for (let k = 0; k + 1 < list.length; k += 2) out.push(list.slice(k, k + 2)); return out; }
  return groupUp(list, size);
}
// how many rounds a tournament takes: group sizes split by finishing place until every group is 1 student
function tourRounds(n, size) {
  if (n <= 1) return 0;
  let sizes;
  if (size === 2) sizes = [Math.ceil(n / 2), Math.floor(n / 2)];
  else { const t = tables(Array.from({ length: n }, (_, i) => i), size).map(x => x.length); const d = Math.max(...t); sizes = Array.from({ length: d }, (_, p) => t.filter(x => x > p).length); }
  return 1 + Math.max(...sizes.map(k => tourRounds(k, size)));
}
// points to win: the chosen 2-player target, a little higher for 3 or 4 players (10 -> 12 and 14, like Melee)
function scaleTarget(t, n) { return n <= 2 ? t : Math.round(t * (M.TARGET[n] || 10) / 10); } // 10 -> 12, 14, 26, 32, 38, 44 for 3 to 8 players

// play-the-computer versions a special guest may choose (every version and size until the teacher changes it)
// games: the expansions this guest may include (online and against the computer). sizes: player counts for playing the computer (none = off)
// (settings saved before 5-8 player games existed get 5-8 too, if the guest could play the computer at all)
function botsOf(acct) { const b = acct && acct.bots; if (!b) return { games: EXP.slice(), sizes: SIZES.slice() };
  const sizes = b.sizes.filter(x => SIZES.includes(x)); if (!b.v && sizes.length) sizes.push(5, 6, 7, 8);
  return { games: b.games.filter(k => EXP.includes(k)), sizes: [...new Set(sizes)] }; }
