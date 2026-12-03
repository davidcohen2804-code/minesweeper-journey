/* ---------- pure game logic (no DOM) ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function nbrs(w, h) {
  const A = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const l = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const X = x + dx, Y = y + dy;
      if (X >= 0 && X < w && Y >= 0 && Y < h) l.push(Y * w + X);
    }
    A.push(l);
  }
  return A;
}
/* a room's name: up to 22 characters, may be empty */
function roomName(s) {
  s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  return Array.from(s).slice(0, 22).join('');
}
function cleanName(s, def = 'Player') {
  s = String(s == null ? '' : s)
    .replace(/[\u0000-\u001f\u007f-\u009f­​-‏‪-‮⁠-⁯﻿]/g, '')
    .replace(/\s+/g, ' ').trim();
  return Array.from(s).slice(0, 14).join('') || def;
}

/* Turn-mode board: the same on every phone for the same seed. Mines from the seed, then a starting
   opening (a blank region) is picked so the first player has numbers to read. */
function genBoard(seed, w, h, n) {
  const N = w * h, NB = nbrs(w, h);
  let last = null;
  for (let k = 0; k < 64; k++) {
    const r = mulberry((seed + Math.imul(k, 0x9E3779B1)) >>> 0);
    const a = Array.from({ length: N }, (_, i) => i);
    const mine = new Uint8Array(N);
    for (let i = 0; i < n; i++) {
      const j = i + Math.floor(r() * (N - i));
      const t = a[i]; a[i] = a[j]; a[j] = t;
      mine[a[i]] = 1;
    }
    const cnt = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (!mine[i]) for (const j of NB[i]) if (mine[j]) cnt[i]++;
    const seen = new Uint8Array(N), regs = [];
    for (let i = 0; i < N; i++) {
      if (mine[i] || cnt[i] || seen[i]) continue;
      const vis = new Uint8Array(N), q = [i];
      vis[i] = 1;
      for (let x = 0; x < q.length; x++) {
        const c = q[x];
        if (cnt[c] === 0) { seen[c] = 1; for (const j of NB[c]) if (!vis[j] && !mine[j]) { vis[j] = 1; q.push(j); } }
      }
      regs.push({ i, size: q.length });
    }
    last = { mine, cnt, nb: NB, start: -1 };
    const minS = Math.max(6, Math.round(N * 0.06)), maxS = Math.round(N * 0.42);
    let cand = regs.filter((g) => g.size >= minS && g.size <= maxS);
    if (!cand.length) cand = regs.filter((g) => g.size >= minS);
    if (!cand.length) continue;
    const pick = cand[Math.floor(r() * cand.length)];
    return { mine, cnt, nb: NB, start: pick.i };
  }
  return last;
}

/* st: 0 closed, 1 open, 2 defused (flag of own[i]), 3 exploded (by own[i]) */
class TurnGame {
  constructor({ seed, w, h, n, players, s0 }) {
    Object.assign(this, { seed, w, h, n, N: w * h, players, P: players.length });
    const b = genBoard(seed, w, h, n);
    this.mine = b.mine; this.cnt = b.cnt; this.nb = b.nb;
    this.st = new Uint8Array(this.N);
    this.own = new Int8Array(this.N).fill(-1);
    this.score = new Array(this.P).fill(0);
    this.stat = players.map(() => ({ s: 0, f: 0, b: 0, w: 0 }));
    this.turn = (s0 || 0) % this.P;
    this.seq = 0; this.ended = false;
    this.safeLeft = this.N - n; this.minesLeft = n;
    this.startOpened = b.start >= 0 ? this.open(b.start) : [];
  }
  /* flood-open from i; returns [[cell, ring], ...] in ring order */
  open(i) {
    if (this.st[i] !== 0 || this.mine[i]) return [];
    const q = [[i, 0]];
    this.st[i] = 1; this.safeLeft--;
    for (let k = 0; k < q.length; k++) {
      const [c, d] = q[k];
      if (this.cnt[c] === 0) for (const j of this.nb[c]) {
        if (this.st[j] === 0 && !this.mine[j]) { this.st[j] = 1; this.safeLeft--; q.push([j, d + 1]); }
      }
    }
    return q;
  }
  /* code: 2 base-36 chars cell + 'm' (mine) / 's' (safe); 'zzt' time out, 'zzk' skip (player away) */
  apply(code) {
    const p = this.turn, ev = { p, code, seq: this.seq, kind: 'over', delta: 0 };
    if (this.ended) return ev;
    this.seq++;
    if (code === 'zzt' || code === 'zzk') {
      ev.kind = code === 'zzt' ? 'timeout' : 'skip';
    } else {
      const i = parseInt(code.slice(0, 2), 36), a = code[2];
      ev.cell = i;
      if (!(i >= 0 && i < this.N) || this.st[i] !== 0 || (a !== 'm' && a !== 's')) {
        ev.kind = 'bad';
      } else if (a === 'm') {
        if (this.mine[i]) {
          this.st[i] = 2; this.own[i] = p; this.minesLeft--;
          this.score[p] += 3; this.stat[p].f++; ev.kind = 'found'; ev.delta = 3; ev.extra = true;
        } else {
          ev.opened = this.open(i); this.score[p] -= 1; this.stat[p].w++; ev.kind = 'wrong'; ev.delta = -1;
        }
      } else if (this.mine[i]) {
        this.st[i] = 3; this.own[i] = p; this.minesLeft--;
        this.score[p] -= 3; this.stat[p].b++; ev.kind = 'boom'; ev.delta = -3;
      } else {
        ev.opened = this.open(i); this.score[p] += 1; this.stat[p].s++; ev.kind = 'safe'; ev.delta = 1;
      }
    }
    if (this.safeLeft === 0 || this.minesLeft === 0) { this.ended = true; ev.end = true; }
    this.turn = ev.extra && !this.ended ? p : (p + 1) % this.P;
    ev.next = this.turn;
    return ev;
  }
}
const enc = (i, a) => i.toString(36).padStart(2, '0') + a;

/* ---------- online wire format (presence is untrusted: validate everything) ---------- */
const SIZES = {
  s: { w: 8, h: 8, n: 12, l: 'Small' },
  m: { w: 9, h: 11, n: 18, l: 'Medium' },
  l: { w: 11, h: 14, n: 28, l: 'Large' },
};
const TIMES = [15, 30, 60, 0];
function parseG(x) {
  if (!x || typeof x !== 'object') return null;
  const { id, ep, sd, z, tl, s0, pl, mv, st } = x;
  if (typeof id !== 'string' || !/^[a-z0-9]{4,12}$/.test(id)) return null;
  if (!Number.isInteger(ep) || ep < 1 || ep > 1e6) return null;
  if (!Number.isInteger(sd) || sd < 0 || sd > 4294967295) return null;
  if (!Object.prototype.hasOwnProperty.call(SIZES, z)) return null;
  if (!TIMES.includes(tl)) return null;
  if (!['w', 'p', 'e'].includes(st)) return null;
  if (!Array.isArray(pl) || pl.length < 1 || pl.length > 10) return null;
  const P = [];
  for (const s of pl) {
    if (!Array.isArray(s) || typeof s[0] !== 'string' || !/^[a-z0-9]{6,16}$/.test(s[0])) return null;
    if (!Number.isInteger(s[2]) || s[2] < 0 || s[2] > 9) return null;
    P.push([s[0], cleanName(s[1]), s[2], /^(ivy|volt|ronin|sakura|shade)$/.test(s[3] || '') ? s[3] : '']);
  }
  if (!Number.isInteger(s0) || s0 < 0 || s0 >= P.length) return null;
  const mva = mv == null ? [] : mv; // the realtime database drops empty lists
  if (!Array.isArray(mva) || mva.length > 4 || !mva.every((c) => typeof c === 'string')) return null;
  const mvs = mva.join('');
  if (mvs.length % 3 || !/^[0-9a-z]*$/.test(mvs)) return null;
  const S = SIZES[z];
  return { id, ep, sd, z, w: S.w, h: S.h, n: S.n, tl, s0, pl: P, mvs, st, rn: roomName(x.rn) };
}
function packG(g) {
  const mv = [];
  for (let i = 0; i < g.mvs.length; i += 900) mv.push(g.mvs.slice(i, i + 900));
  return { id: g.id, ep: g.ep, sd: g.sd, z: g.z, tl: g.tl, s0: g.s0, pl: g.pl, mv, st: g.st, rn: g.rn || '' };
}
function parseRq(s) {
  const m = typeof s === 'string' && /^([a-z0-9]{4,12})\.(\d{1,4})\.(\d{1,4})\.([ms])$/.exec(s);
  return m ? { id: m[1], seq: +m[2], cell: +m[3], a: m[4] } : null;
}
