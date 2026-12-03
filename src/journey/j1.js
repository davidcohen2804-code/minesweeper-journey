/* ===== Journey (next-gen) — part 1: levels, shapes, board logic ===== */
const SHAPES = {
  rect: () => true,
  round: (u, v, w, h, x, y) => !((x === 0 || x === w - 1) && (y === 0 || y === h - 1)),
  circle: (u, v) => u * u + v * v <= 1.1,
  diamond: (u, v) => Math.abs(u) + Math.abs(v) <= 1.18,
  heart: (u, v) => { const X = u * 1.1, Y = -v * 1.08 + .12, a = X * X + Y * Y - 1; return a * a * a - X * X * Y * Y * Y <= 0; },
  plus: (u, v) => Math.abs(u) <= .45 || Math.abs(v) <= .4,
  ring: (u, v) => { const r = Math.sqrt(u * u + v * v); return r <= 1.1 && r >= .44; },
  hourglass: (u, v) => Math.abs(u) <= Math.abs(v) * .95 + .32,
  islands: (u, v) => ((u + .4) ** 2 + (v + .45) ** 2 <= .4) || ((u - .4) ** 2 + (v - .45) ** 2 <= .4) || (Math.abs(u - v) <= .34 && Math.abs(u) <= .75),
};
/* worlds: name, board hue range */
const WORLDS = [
  {n: 'Candy Valley', h0: 176, h1: 288}, {n: 'Crystal Caves', h0: 190, h1: 250}, {n: 'Lava Mountain', h0: 330, h1: 395}, {n: 'Cloud Kingdom', h0: 200, h1: 320},
  {n: 'Enchanted Forest', h0: 95, h1: 175}, {n: 'Golden Desert', h0: 25, h1: 55}, {n: 'Frozen Kingdom', h0: 185, h1: 215}, {n: 'Dragon Castle', h0: 270, h1: 345},
];
/* 40 levels. d = mine density; ice = frozen tiles; thick = thick ice; locks = locked safe tiles (one hidden key opens them) */
const LV = (w, h, sh, goal, o) => Object.assign({w, h, sh, goal}, o || {});
const LEVELS = [
  LV(6, 7, 'rect', 'clear', {tut: 'tap'}), LV(7, 8, 'round', 'clear', {tut: 'flag'}), LV(7, 9, 'round', 'gems', {gems: 3, tut: 'gems'}), LV(9, 9, 'heart', 'clear'), LV(8, 9, 'circle', 'ice', {ice: 6, tut: 'ice'}),
  LV(9, 10, 'diamond', 'gems', {gems: 4, chests: 1, tut: 'chest'}), LV(8, 10, 'round', 'score', {target: 2600, time: 100, tut: 'score'}), LV(9, 11, 'plus', 'clear', {ice: 8}), LV(9, 10, 'islands', 'gems', {gems: 5}), LV(9, 11, 'hourglass', 'clear', {chests: 2, time: 150, boss: 1}),
  LV(9, 11, 'ring', 'ice', {ice: 10}), LV(9, 12, 'round', 'gems', {gems: 5, chests: 1}), LV(9, 11, 'heart', 'clear', {time: 160}), LV(9, 12, 'diamond', 'gems', {ice: 10, gems: 3}), LV(9, 12, 'round', 'score', {target: 5200, time: 120}),
  LV(9, 12, 'islands', 'ice', {ice: 12}), LV(9, 12, 'plus', 'gems', {gems: 6, chests: 2}), LV(9, 12, 'ring', 'clear', {time: 180}), LV(9, 12, 'hourglass', 'clear', {ice: 14, gems: 4}), LV(9, 12, 'heart', 'clear', {ice: 8, gems: 5, chests: 2, time: 240, boss: 1}),
  LV(8, 10, 'circle', 'ice', {thick: 6, tut: 'thick'}), LV(9, 11, 'heart', 'gems', {gems: 5, thick: 4}), LV(9, 12, 'rect', 'score', {target: 6000, time: 130}), LV(9, 12, 'diamond', 'ice', {ice: 8, thick: 6}), LV(9, 12, 'islands', 'clear', {time: 190, chests: 1}),
  LV(8, 10, 'round', 'clear', {locks: 5, tut: 'lock'}), LV(9, 11, 'plus', 'gems', {gems: 5, locks: 6}), LV(9, 12, 'ring', 'score', {target: 6500, time: 140}), LV(9, 12, 'hourglass', 'clear', {locks: 6, thick: 5}), LV(9, 12, 'heart', 'gems', {gems: 6, locks: 6, chests: 1, time: 220, boss: 1}),
  LV(9, 12, 'rect', 'ice', {ice: 8, thick: 10}), LV(9, 12, 'diamond', 'gems', {gems: 5, ice: 10}), LV(9, 12, 'islands', 'clear', {locks: 6, ice: 8}), LV(9, 12, 'circle', 'score', {target: 7000, time: 140}), LV(9, 12, 'plus', 'ice', {thick: 8, locks: 5}),
  LV(9, 12, 'ring', 'clear', {time: 170}), LV(9, 12, 'hourglass', 'gems', {gems: 6, locks: 6}), LV(9, 12, 'heart', 'ice', {ice: 8, thick: 8, gems: 3}), LV(9, 12, 'diamond', 'score', {target: 7600, time: 150}), LV(9, 12, 'rect', 'clear', {locks: 7, thick: 8, gems: 5, chests: 2, time: 260, boss: 1}),
];
LEVELS.forEach((L, i) => { L.d = +(0.11 + i * 0.0023).toFixed(3); if (L.thick || L.ice) L.goalIce = (L.ice || 0) + (L.thick || 0); });
const worldOf = lv => lv > 100 ? WORLDS[(lv * 7) % WORLDS.length] : WORLDS[Math.min(WORLDS.length - 1, Math.floor((lv - 1) / 5))];

function newBoard(L) {
  const w = L.w, h = L.h, cells = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + .5) / w * 2 - 1, v = (y + .5) / h * 2 - 1;
    cells.push({x, y, on: !!SHAPES[L.sh](u, v, w, h, x, y), mine: false, n: 0, open: false, flag: false, ice: 0, gem: false, chest: false, boom: false, det: false, lock: false, key: false});
  }
  const nb = cells.map((c) => {
    const out = [];
    if (!c.on) return out;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const x = c.x + dx, y = c.y + dy;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const j = y * w + x; if (cells[j].on) out.push(j);
    }
    return out;
  });
  const onIdx = cells.map((c, i) => c.on ? i : -1).filter(i => i >= 0);
  const B = {w, h, cells, nb, onIdx, placed: false, mines: Math.max(3, Math.round(onIdx.length * L.d)), L};
  const pool = shuffle(onIdx.slice()); let pk = 0;
  for (let k = 0; k < (L.ice || 0) && pk < pool.length; k++) cells[pool[pk++]].ice = 2;
  for (let k = 0; k < (L.thick || 0) && pk < pool.length; k++) cells[pool[pk++]].ice = 3;
  for (let k = 0; k < (L.locks || 0) && pk < pool.length; k++){ const c = cells[pool[pk++]]; if (!c.ice) c.lock = true; else k--; }
  B.safeTotal = onIdx.length - B.mines;
  return B;
}
let RAND = Math.random;
function mulb(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s){ let h = 2166136261; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function shuffle(a){ for (let i = a.length - 1; i > 0; i--){ const j = RAND() * (i + 1) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
/* ---------- no-guess generation: accept only boards a player can clear by logic ---------- */
function solvable(B, first) {
  const cells = B.cells, st = new Int8Array(cells.length), safeTotal = B.onIdx.length - B.mines;
  let opened = 0, unlocked = !B.onIdx.some(i => cells[i].lock);
  for (const i of B.onIdx) if (cells[i].lock) st[i] = 3;
  const stack = [];
  const open = i => { if (st[i] !== 0) return; stack.push(i); while (stack.length){ const k = stack.pop(); if (st[k] !== 0) continue; st[k] = 1; opened++;
    if (cells[k].key && !unlocked){ unlocked = true; for (const j of B.onIdx) if (st[j] === 3){ st[j] = 0; stack.push(j); } }
    if (cells[k].n === 0) for (const j of B.nb[k]) if (st[j] === 0) stack.push(j); } };
  open(first);
  for (let guard = 0; guard < 500 && opened < safeTotal; guard++){
    let prog = false; const cons = [];
    for (const i of B.onIdx){
      if (st[i] !== 1 || cells[i].n === 0) continue;
      let need = cells[i].n; const unk = [];
      for (const k of B.nb[i]){ if (st[k] === 2) need--; else if (st[k] === 0) unk.push(k); }
      if (!unk.length) continue;
      if (need === 0){ for (const k of unk) open(k); prog = true; }
      else if (need === unk.length){ for (const k of unk) st[k] = 2; prog = true; }
      else cons.push({u: unk, n: need});
    }
    if (prog) continue;
    outer: for (let a = 0; a < cons.length; a++){
      const A = cons[a];
      for (let b = 0; b < cons.length; b++){
        if (a === b) continue; const C = cons[b];
        let inter = 0; for (const k of A.u) if (C.u.includes(k)) inter++;
        if (!inter) continue;
        const cOnly = C.u.filter(k => !A.u.includes(k)), aOnly = A.u.filter(k => !C.u.includes(k));
        if (C.n - A.n === cOnly.length && cOnly.length){ for (const k of cOnly) st[k] = 2; for (const k of aOnly) open(k); prog = true; break outer; }
        if (C.n === A.n && !aOnly.length && cOnly.length){ for (const k of cOnly) open(k); prog = true; break outer; }
      }
    }
    if (prog) continue;
    let unknown = 0, known = 0; for (const i of B.onIdx){ if (st[i] === 0) unknown++; else if (st[i] === 2) known++; }
    const left = B.mines - known;
    if (unknown && left === 0){ for (const i of B.onIdx) if (st[i] === 0) open(i); continue; }
    if (unknown && left === unknown){ for (const i of B.onIdx) if (st[i] === 0) st[i] = 2; continue; }
    break;
  }
  return opened >= safeTotal;
}
function place(B, first) {
  const f = B.cells[first], L = B.L;
  const cand = B.onIdx.filter(i => cheb(B.cells[i], f) > 1 && !B.cells[i].lock);
  const locked = B.onIdx.some(i => B.cells[i].lock);
  const m = Math.min(B.mines, cand.length);
  B.mines = m; B.safeTotal = B.onIdx.length - m;
  let ok = false;
  for (let tries = 0; tries < 600 && !ok; tries++){
    for (const i of B.onIdx) B.cells[i].mine = false;
    shuffle(cand);
    for (let k = 0; k < m; k++) B.cells[cand[k]].mine = true;
    for (const i of B.onIdx) B.cells[i].n = B.nb[i].reduce((s, j) => s + (B.cells[j].mine ? 1 : 0), 0);
    if (locked){ for (const i of B.onIdx) B.cells[i].key = false; const kc = shuffle(B.onIdx.filter(i => !B.cells[i].mine && !B.cells[i].lock && cheb(B.cells[i], f) >= 2)); if (kc.length) B.cells[kc[0]].key = true; }
    ok = solvable(B, first); B.tries = tries + 1;
  }
  B.noGuess = ok;
  const safeFar = shuffle(B.onIdx.filter(i => !B.cells[i].mine && !B.cells[i].key && !B.cells[i].lock && cheb(B.cells[i], f) >= 2));
  let k = 0;
  for (let g = 0; g < (L.gems || 0) && k < safeFar.length; g++) B.cells[safeFar[k++]].gem = true;
  for (let g = 0; g < (L.chests || 0) && k < safeFar.length; g++) B.cells[safeFar[k++]].chest = true;
  B.placed = true;
}
/* open a cell (tap). Returns an event record for animation/scoring, or null */
function openAt(B, i, ev) {
  const c = B.cells[i];
  if (!c.on || c.open || c.flag) return ev;
  ev = ev || {opened: [], thawed: [], gems: [], chests: [], booms: [], shake: -1, cracked: -1};
  if (c.lock){ ev.locked = i; return ev; }
  if (c.ice){ c.ice--; if (c.ice <= 0){ c.ice = 0; ev.thawed.push({i, d: 0}); } else ev.cracked = i; return ev; }
  if (!B.placed) place(B, i);
  if (c.mine){ c.open = true; c.boom = true; ev.booms.push(i); thawAround(B, i, 1, ev); return ev; }
  const base = ev.opened.length, depth = new Map([[i, 0]]), q = [i];
  c.open = true; ev.opened.push({i, d: 0});
  while (q.length){
    const j = q.shift(), dj = depth.get(j);
    if (B.cells[j].n !== 0) continue;
    for (const k of B.nb[j]){
      const kc = B.cells[k];
      if (kc.open || kc.flag || kc.ice || kc.mine || kc.lock) continue;
      kc.open = true; depth.set(k, dj + 1); ev.opened.push({i: k, d: dj + 1}); q.push(k);
    }
  }
  for (let t = base; t < ev.opened.length; t++){
    const o = ev.opened[t], oc = B.cells[o.i];
    if (oc.gem){ oc.gem = false; ev.gems.push(o); }
    if (oc.chest){ oc.chest = false; ev.chests.push(o); }
    if (oc.key){ oc.key = false; ev.key = o; for (const j of B.onIdx) if (B.cells[j].lock){ B.cells[j].lock = false; (ev.unlocked = ev.unlocked || []).push(j); } }
    thawAround(B, o.i, o.d + 1, ev);
  }
  return ev;
}
function thawAround(B, i, d, ev) {
  for (const k of B.nb[i]){ const kc = B.cells[k]; if (kc.ice){ kc.ice = Math.max(0, kc.ice - 2); if (!kc.ice) ev.thawed.push({i: k, d}); else (ev.partial = ev.partial || []).push({i: k, d}); } }
}
/* chord: tap on an open number whose flags match */
function chordAt(B, i) {
  const c = B.cells[i];
  if (!c.open || c.boom || c.n === 0) return null;
  let f = 0; for (const k of B.nb[i]){ const kc = B.cells[k]; if (kc.flag || kc.boom) f++; }
  if (f !== c.n) return null;
  let ev = null, any = false;
  for (const k of B.nb[i]){ const kc = B.cells[k]; if (!kc.open && !kc.flag && !kc.ice && !kc.lock){ ev = openAt(B, k, ev); any = true; } }
  return any ? ev : null;
}
/* boosters: safely resolve an area (mines become detected flags, the rest opens) */
function resolveArea(B, list) {
  let ev = {opened: [], thawed: [], gems: [], chests: [], booms: [], shake: -1, cracked: -1, det: []};
  if (!B.placed) return null;
  for (const i of list){ const c = B.cells[i]; if (!c.on || c.open) continue; if (c.mine){ if (!c.flag || !c.det){ c.flag = true; c.det = true; ev.det.push(i); } } }
  for (const i of list){ const c = B.cells[i]; if (!c.on || c.open || c.mine || c.lock) continue; c.flag = false; if (c.ice){ c.ice = 0; ev.thawed.push({i, d: 0}); } ev = openAt(B, i, ev); }
  return ev;
}
function areaIdx(B, i, r) {
  const c = B.cells[i], out = [];
  for (let y = c.y - r; y <= c.y + r; y++) for (let x = c.x - r; x <= c.x + r; x++){ if (x < 0 || y < 0 || x >= B.w || y >= B.h) continue; out.push(y * B.w + x); }
  return out;
}
function rowIdx(B, i) { const y = B.cells[i].y, out = []; for (let x = 0; x < B.w; x++) out.push(y * B.w + x); return out; }
function openedSafe(B) { let n = 0; for (const i of B.onIdx){ const c = B.cells[i]; if (c.open && !c.mine) n++; } return n; }
function iceLeft(B) { let n = 0; for (const i of B.onIdx) if (B.cells[i].ice) n++; return n; }
/* ---------- daily challenge: one board for everyone today ---------- */
function ymdOf(d){ d = d || new Date(); return '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
const DSH = ['round', 'heart', 'diamond', 'circle', 'plus', 'hourglass', 'ring', 'islands'];
function dailyLevel(ymd){
  const r = mulb(hashStr('msj-day-' + ymd));
  return LV(9, 12, DSH[(r() * DSH.length) | 0], 'clear', {time: 180, gems: 4, daily: ymd, d: +(0.17 + r() * 0.02).toFixed(3)});
}
function centerCell(B){ return B.onIdx.reduce((best, i) => { const c = B.cells[i], d = Math.abs(c.x - (B.w - 1) / 2) + Math.abs(c.y - (B.h - 1) / 2); return d < best[0] ? [d, i] : best; }, [1e9, -1])[1]; }
function dailyBoard(L){
  RAND = mulb(hashStr('msj-board-' + L.daily));
  try { const B = newBoard(L), st = centerCell(B); place(B, st); B.start = st; return B; }
  finally { RAND = Math.random; }
}
