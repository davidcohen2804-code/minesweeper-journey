/* ---------- ultimates (shared by the solo stage and the online arena) ---------- */
const UD = 1.75;
function urnd(i, k, seed){ const x = Math.sin(((seed || 1) + i * 127.1 + k * 311.7) * 12.9898) * 43758.5453; return x - Math.floor(x); }
function star5(g, x, y, r, rot){ g.beginPath(); for (let q = 0; q < 10; q++){ const a = rot + q * Math.PI / 5 - Math.PI / 2, rr = q % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
function bolt(g, x0, y0, x1, y1, jit, w, col){
  const pts = [[x0, y0]], n = 9; for (let q = 1; q < n; q++){ const k = q / n; pts.push([x0 + (x1 - x0) * k + (Math.random() - .5) * jit, y0 + (y1 - y0) * k + (Math.random() - .5) * jit * .3]); } pts.push([x1, y1]);
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = col; g.lineWidth = w * 2.6; g.globalAlpha = .45; g.shadowColor = col; g.shadowBlur = 26; g.beginPath(); pts.forEach(([x, y], q) => q ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
  g.globalAlpha = 1; g.strokeStyle = '#f4fbff'; g.lineWidth = w; g.shadowBlur = 12; g.stroke();
  for (let b = 2; b < n - 1; b += 3){ const [bx, by] = pts[b]; g.lineWidth = w * .45; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + (Math.random() - .5) * jit * 1.6, by + jit * (.4 + Math.random() * .5)); g.stroke(); }
  g.restore();
}
const SIL = {};
function silhouette(id, pose, col){
  const key = id + pose + col; if (SIL[key]) return SIL[key];
  const a = HART[id], R = HATLAS[id] && HATLAS[id][pose]; if (!a || !a.img || !R) return null;
  const c = document.createElement('canvas'); c.width = R[2]; c.height = R[3]; const g = c.getContext('2d');
  g.drawImage(a.img, R[0], R[1], R[2], R[3], 0, 0, R[2], R[3]); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, R[2], R[3]);
  return (SIL[key] = c);
}
/* the full-screen cut-in: the hero's attack pose and the ultimate's name */
function cutIn(cut, id, sid, r){
  if (!cut) return; const h = heroOf(id);
  if (r){ Object.assign(cut.style, {top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', height: r.height + 'px', right: 'auto', bottom: 'auto'}); cut.style.setProperty('--ch', r.height + 'px'); }
  cut.style.setProperty('--hc', h.col);
  const im = cut.querySelector('img'), u = poseURL(id, 'attack', sid); im.src = u || ''; if (!u) heroArt(id).then(() => { im.src = poseURL(id, 'attack', sid); });
  cut.querySelector('.cutname').textContent = ULTS[id][1]; cut.querySelector('.cuthero').textContent = h.name + ' · Ultimate';
  cut.hidden = false; clearTimeout(cut._to); cut._to = setTimeout(() => { cut.hidden = true; }, 1300);
}
/* one ultimate against any number of targets. U = {k: fx, id, t0, seed}, src/targets = {x, y (feet), h} */
function ultLayer(g, U, back, src, tgs, now, W, H, onHit){
  const u = now - U.t0, S = U.seed, n = tgs.length;
  if (!n) return;
  const cx = tgs.reduce((a, t) => a + t.x, 0) / n, mh = Math.max(...tgs.map(t => t.h));
  if (back){
    const t = u + .95; if (t < 0) return;
    const k = Math.min(1, t / .25, Math.max(0, (UD + .95 - t) / .35));
    g.save(); g.globalAlpha = .42 * k; g.fillStyle = '#0a0320'; g.fillRect(0, 0, W, H); g.restore();
    if (u < 0) return;
    const fade = Math.min(1, u / .3, Math.max(0, (UD - u) / .4));
    g.save();
    if (U.k === 'slash'){ /* the crimson moon rises behind the targets */
      const by = tgs[0].y - mh * .42, r = mh * (n > 1 ? .5 : .62), my = by - mh * .12 - (1 - Math.min(1, u / .5)) * mh * .3, mx = n > 1 ? cx : tgs[0].x;
      g.globalAlpha = fade; const gr = g.createRadialGradient(mx, my, r * .2, mx, my, r * 1.6); gr.addColorStop(0, 'rgba(255,40,60,.55)'); gr.addColorStop(1, 'rgba(255,40,60,0)'); g.fillStyle = gr; g.fillRect(mx - r * 1.6, my - r * 1.6, r * 3.2, r * 3.2);
      g.fillStyle = '#e0182e'; g.shadowColor = '#ff2d45'; g.shadowBlur = 30; g.beginPath(); g.arc(mx, my, r, 0, TAU); g.fill();
      g.shadowBlur = 0; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(mx + r * .38, my - r * .22, r * .86, 0, TAU); g.fill();
    } else if (U.k === 'magic'){ /* turning magic circles under the targets */
      for (const tg of tgs){ g.save(); g.globalAlpha = fade; g.translate(tg.x, tg.y - 4); g.scale(1, .32); g.rotate(u * 2.2);
        g.strokeStyle = '#ff8fd0'; g.shadowColor = '#ff5fb0'; g.shadowBlur = 18; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, tg.h * .62, 0, TAU); g.stroke();
        g.lineWidth = 3; g.beginPath(); g.arc(0, 0, tg.h * .46, 0, TAU); g.stroke();
        g.fillStyle = '#fff0fa'; for (let q = 0; q < 8; q++){ const a = q * TAU / 8; star5(g, Math.cos(a) * tg.h * .54, Math.sin(a) * tg.h * .54, Math.max(4, tg.h * .05), a); g.fill(); } g.restore(); }
    } else if (U.k === 'bolt'){ /* storm clouds */
      const span = n > 1 ? Math.max(mh * 1.8, (Math.max(...tgs.map(t => t.x)) - Math.min(...tgs.map(t => t.x))) + mh * 1.2) : mh * 1.8, top = Math.max(10, Math.min(...tgs.map(t => t.y)) - mh * 1.25);
      g.globalAlpha = .75 * fade; for (let q = 0; q < 7 + n; q++){ const x = cx + (urnd(q, 1, S) - .5) * span, y = top + urnd(q, 2, S) * 18, rr = mh * (.25 + urnd(q, 3, S) * .2);
        const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(70,80,130,.9)'); gr.addColorStop(1, 'rgba(40,40,90,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    } else if (U.k === 'shadow'){ /* creeping darkness */
      for (const tg of tgs){ const bx = tg.x, by = tg.y - tg.h * .42; g.globalAlpha = .5 * fade; const gr = g.createRadialGradient(bx, by, 0, bx, by, tg.h * 1.2); gr.addColorStop(0, 'rgba(90,40,200,.6)'); gr.addColorStop(1, 'rgba(20,0,60,0)'); g.fillStyle = gr; g.fillRect(bx - tg.h * 1.2, by - tg.h * 1.2, tg.h * 2.4, tg.h * 2.4); }
    }
    g.restore();
    return;
  }
  if (u < 0) return;
  if (u > UD){ U.done = true; return; }
  g.save(); g.globalCompositeOperation = 'lighter';
  if (U.k === 'arrow'){
    const per = Math.max(10, Math.ceil(26 / n));
    tgs.forEach((tg, ti) => { const Hh = tg.h, bx = tg.x, by = tg.y - Hh * .42;
      for (let i = 0; i < per; i++){
        const t0 = .02 + i * (.78 / per), k = (u - t0) / .26; if (k < 0) continue;
        const tx = bx + (urnd(i, 1 + ti, S) - .5) * Hh * 1.1, ty = by + (urnd(i, 2 + ti, S) - .3) * Hh * .5, sx = tx + Hh * .9, sy = Math.min(-20, ty - Hh * 2.2);
        if (k >= 1){ if (k < 1.9){ g.globalAlpha = 1 - (k - 1) / .9; g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(tx, ty, Math.max(2, Hh * .025) * (1 + (k - 1)), 0, TAU); g.fill(); g.globalAlpha = 1; } continue; }
        const x = sx + (tx - sx) * k, y = sy + (ty - sy) * k, ang = Math.atan2(ty - sy, tx - sx), L = Math.max(16, Hh * .18);
        g.save(); g.translate(x, y); g.rotate(ang); g.strokeStyle = '#fff3a0'; g.lineWidth = 3; g.shadowColor = '#ffd23f'; g.shadowBlur = 14;
        g.beginPath(); g.moveTo(-L, 0); g.lineTo(4, 0); g.stroke(); g.fillStyle = '#fffbe0'; g.beginPath(); g.moveTo(10, 0); g.lineTo(0, -5); g.lineTo(0, 5); g.closePath(); g.fill();
        g.shadowBlur = 0; g.globalAlpha = .8; g.drawImage(GLW.gold, -L * .35, -L * .35, L * .7, L * .7);
        g.globalAlpha = .3; g.lineWidth = 7; g.beginPath(); g.moveTo(-L * 2, 0); g.lineTo(-L * .9, 0); g.stroke(); g.restore();
      }
      if (u > .72 && u < 1){ const k = (u - .72) / .28, dir = bx >= src.x ? 1 : -1; drawShot(g, {fx: 'arrow'}, k, src.x + dir * src.h * .25, src.y - src.h * .6, bx - dir * Hh * .1, by, u, Hh * .95); }
    });
  } else if (U.k === 'bolt'){
    tgs.forEach((tg, ti) => { const Hh = tg.h, bx = tg.x, by = tg.y - Hh * .42, d = n > 1 ? ti * .07 : 0;
      for (const s0 of [0, .26, .52, .86]){ const s = s0 + d, k = u - s; if (k < 0 || k > .2) continue;
        const big = s0 > .8, off = big ? 0 : (urnd(s0 * 10, 4 + ti, S) - .5) * Hh * .8;
        bolt(g, bx + off * .4 + (urnd(s0 * 10, 5 + ti, S) - .5) * 40, -10, bx + off * .25, by, big ? Math.max(30, Hh * .32) : Math.max(22, Hh * .24), big ? Math.max(5, Hh * .05) : Math.max(3, Hh * .028), '#7fd4ff');
        if (ti === 0){ g.globalAlpha = (.2 - k) / .2 * (big ? .55 : .3); g.fillStyle = '#d8f3ff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } }
      if (u > .3){ for (let q = 0; q < 3; q++){ const a = u * 9 + q * 2.1; g.strokeStyle = '#bfe9ff'; g.lineWidth = 2; g.shadowColor = '#5ad1ff'; g.shadowBlur = 10; g.beginPath(); g.arc(bx, by, Hh * (.32 + q * .06), a, a + .9); g.stroke(); } }
    });
  } else if (U.k === 'slash'){
    tgs.forEach((tg, ti) => { const Hh = tg.h, bx = tg.x, by = tg.y - Hh * .42, d = n > 1 ? ti * .05 : 0;
      for (const [s0, a] of [[.3, -.5], [.48, .55], [.66, -.05]]){ const k = (u - s0 - d) / .14; if (k < 0 || k > 3) continue;
        const len = Hh * .95, kk = Math.min(1, k), al = k < 1 ? 1 : Math.max(0, 1 - (k - 1) / 2);
        g.save(); g.translate(bx, by); g.rotate(a); g.globalAlpha = al; g.strokeStyle = '#ff3550'; g.shadowColor = '#ff1a3a'; g.shadowBlur = 24; g.lineCap = 'round'; g.lineWidth = Math.max(5, Hh * .065);
        g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(-len / 2 + len * kk, 0); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, Hh * .022); g.stroke(); g.restore(); }
    });
    if (u > .86){ const k = Math.min(1, (u - .86) / .12), al = Math.max(0, 1 - (u - .98) / .6), y = tgs[0].y - mh * .42;
      g.globalAlpha = al; g.strokeStyle = '#ff2d45'; g.shadowColor = '#ff2d45'; g.shadowBlur = 30; g.lineWidth = Math.max(8, mh * .085); g.beginPath(); g.moveTo(-20, y + 10); g.lineTo(-20 + (W + 40) * k, y - 10); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = Math.max(3, mh * .026); g.stroke(); g.globalAlpha = 1; }
  } else if (U.k === 'magic'){
    const per = Math.max(10, Math.ceil(30 / n));
    tgs.forEach((tg, ti) => { const Hh = tg.h, bx = tg.x, by = tg.y - Hh * .42;
      for (let i = 0; i < per; i++){
        const t0 = i * (.84 / per), k = (u - t0) / .42; if (k < 0 || k > 1) continue;
        const tx = bx + (urnd(i, 1 + ti, S) - .5) * Hh * 1.2, ty = by + (urnd(i, 2 + ti, S) - .4) * Hh * .55, sx = tx - Hh * .5 + urnd(i, 3 + ti, S) * Hh * .3, sy = -20;
        const e = k * k, x = sx + (tx - sx) * e, y = sy + (ty - sy) * e, r = Math.max(3, Hh * (.03 + urnd(i, 4, S) * .035));
        const c = ['#ff8fd0', '#ffe27a', '#ffffff', '#c8a0ff'][i % 4];
        g.strokeStyle = c; g.globalAlpha = .4; g.lineWidth = r * .7; g.beginPath(); g.moveTo(x - (tx - sx) * .12, y - (ty - sy) * .12); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 14; star5(g, x, y, r, u * 8 + i); g.fill(); g.shadowBlur = 0;
      }
      if (u > .9 && u < 1.5){ const k = (u - .9) / .6; g.globalAlpha = 1 - k; g.fillStyle = '#ffd1ec'; star5(g, bx, by, Hh * (.2 + k * .9), k * 2); g.fill(); g.globalAlpha = 1; }
    });
  } else if (U.k === 'shadow'){
    g.globalCompositeOperation = 'source-over';
    const sil = silhouette(U.id, 'attack', '#2a1060'), glow = silhouette(U.id, 'attack', '#a47bff');
    if (sil){ const R = HATLAS[U.id].attack, base = src.h * .9 * R[3] / HATLAS[U.id].idle[3];
      const nc = Math.max(5, n);
      for (let i = 0; i < nc; i++){ const tg = tgs[i % n], t0 = .04 + i * (.56 / nc), k = (u - t0) / .3; if (k < 0 || k > 1.6) continue;
        const hh = Math.min(base, tg.h * 1.05), ww = hh * R[2] / R[3], bx = tg.x, by = tg.y - tg.h * .42, dir = tg.x >= src.x ? 1 : -1;
        const kk = Math.min(1, k), e = 1 - Math.pow(1 - kk, 3), x = src.x + (bx - dir * tg.h * .35 - src.x) * e, y = src.y + (tg.y - src.y) * e + (i % 2 ? -1 : 1) * (i % 3) * 2, al = k < 1 ? .92 : Math.max(0, 1 - (k - 1) / .6);
        g.save(); g.translate(x, y); if (dir < 0) g.scale(-1, 1);
        g.globalAlpha = al * .55; g.drawImage(glow, -ww * .5 - 3, -hh - 3, ww + 6, hh + 6); g.globalAlpha = al; g.drawImage(sil, -ww * .5, -hh, ww, hh); g.restore();
        if (k > 1){ g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = al; g.strokeStyle = '#c9a8ff'; g.shadowColor = '#7b4dff'; g.shadowBlur = 20; g.lineWidth = Math.max(3, tg.h * .03); g.translate(bx, by); g.rotate(i * 1.1); g.beginPath(); g.moveTo(-tg.h * .35, 0); g.lineTo(tg.h * .35, 0); g.stroke(); g.restore(); } }
      g.globalAlpha = 1; }
  }
  g.restore();
  if (!U.hit && u > .95){ U.hit = true; onHit && onHit(); }
}

/* ---------- battle effects shared by the solo stage and the online arena: each keeps its own list ---------- */
const FXC = {arrow: 'gold', bolt: 'cyan', slash: 'red', magic: 'pink', shadow: 'purple'};
const FXH = {arrow: '#ffd23f', bolt: '#7fd8ff', slash: '#ff4560', magic: '#ff7ac8', shadow: '#a47bff'};
function fxRing(L, t, x, y, r0, r1, col, w, d){ L.push({k: 'r', x, y, r0, r1, col, w, t0: t, d}); }
function fxSpark(L, t, x, y, n, col, spd, size){ for (let q = 0; q < n; q++){ const a = Math.random() * TAU, v = spd * (.3 + Math.random() * .7); L.push({k: 'g', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, col, s: size * (.5 + Math.random() * .7), t0: t, d: .35 + Math.random() * .3}); } }
function fxImpact(L, t, x, y, fx, sz){ L.push({k: 'i', x, y, fx, sz, t0: t, d: .42, a: Math.random() * TAU}); fxSpark(L, t, x, y, 7, FXC[fx] || 'gold', sz * 2, sz * .14); }
function fxText(L, t, x, y, txt, col, d, size){ L.push({k: 't', x, y, txt, col, t0: t, d: d || 1.2, size: size || 22}); }
function drawFxList(g, L, t, W, H){
  g.save();
  for (let i = L.length - 1; i >= 0; i--){
    const f = L[i], k = (t - f.t0) / f.d; if (k >= 1 || k < -2){ L.splice(i, 1); continue; } if (k < 0 || f.k === 't') continue;
    if (f.k === 'r'){ const r = f.r0 + (f.r1 - f.r0) * (1 - Math.pow(1 - k, 3)); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - k) * .9; g.strokeStyle = f.col; g.lineWidth = f.w * (1 - k) + .5; g.beginPath(); g.arc(f.x, f.y, r, 0, TAU); g.stroke(); }
    else if (f.k === 'g'){ const dt = t - f.t0, x = f.x + f.vx * dt, y = f.y + f.vy * dt + 60 * dt * dt, r = f.s * (1 - k * .6); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k; g.drawImage(GLW[f.col] || GLW.w, x - r, y - r, r * 2, r * 2); }
    else if (f.k === 'i'){
      g.globalCompositeOperation = 'lighter';
      const r1 = f.sz * (.16 + .42 * Math.sqrt(k)), r2 = f.sz * (.32 + .62 * k), col = FXH[f.fx] || '#fff';
      g.globalAlpha = (1 - k) * .85; g.drawImage(GLW[FXC[f.fx]] || GLW.w, f.x - r2, f.y - r2, r2 * 2, r2 * 2);
      g.globalAlpha = Math.pow(1 - k, 2); g.drawImage(GLW.w, f.x - r1, f.y - r1, r1 * 2, r1 * 2);
      g.globalAlpha = 1 - k; g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = Math.max(1.2, f.sz * .045) * (1 - k * .6);
      g.beginPath(); for (let q = 0; q < 7; q++){ const a = f.a + q * TAU / 7, i0 = f.sz * (.12 + .38 * k), i1 = f.sz * (.24 + .62 * k); g.moveTo(f.x + Math.cos(a) * i0, f.y + Math.sin(a) * i0); g.lineTo(f.x + Math.cos(a) * i1, f.y + Math.sin(a) * i1); } g.stroke();
    }
  }
  g.globalCompositeOperation = 'source-over';
  for (const f of L){ if (f.k !== 't') continue; const k = (t - f.t0) / f.d; if (k < 0 || k >= 1) continue;
    const sc = k < .14 ? .7 + k / .14 * .35 : 1.05 - Math.min(.05, k - .14), y = f.y - k * 12;
    g.save(); g.globalAlpha = k > .75 ? (1 - k) / .25 : 1; g.translate(Math.min(W - 80, Math.max(80, f.x)), y); g.scale(sc, sc);
    g.font = `${f.size}px 'Lilita One', Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#1a0840'; g.strokeText(f.txt, 0, 0); g.fillStyle = f.col; g.fillText(f.txt, 0, 0); g.restore(); }
  g.restore();
}
/* one hero shot in flight: s = {fx}, k = 0..1 along the path, sz = size of the shot (about half a hero) */
function shotAt(s, k, x0, y0, x1, y1){ const arc = s.fx === 'arrow' ? Math.min(56, Math.abs(x1 - x0) * .2) : s.fx === 'magic' ? Math.min(26, Math.abs(x1 - x0) * .1) : 0; return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(Math.max(0, Math.min(1, k)) * Math.PI) * arc]; }
function drawShot(g, s, k, x0, y0, x1, y1, t, sz){
  const [x, y] = shotAt(s, k, x0, y0, x1, y1), [px, py] = shotAt(s, k - .06, x0, y0, x1, y1), ang = Math.atan2(y - py, x - px);
  g.save(); g.globalCompositeOperation = 'lighter';
  if (s.fx === 'arrow'){
    for (let i = 7; i >= 1; i--){ const [tx, ty] = shotAt(s, k - i * .028, x0, y0, x1, y1), r = sz * (.2 - i * .018); if (r <= 0) continue; g.globalAlpha = (1 - i / 8) * .55; g.drawImage(GLW.gold, tx - r, ty - r, r * 2, r * 2); }
    g.globalAlpha = 1; g.translate(x, y); g.rotate(ang); const L = sz * .42;
    g.drawImage(GLW.gold, -sz * .3, -sz * .3, sz * .6, sz * .6);
    g.strokeStyle = '#fff4c4'; g.lineCap = 'round'; g.lineWidth = Math.max(2, sz * .045); g.beginPath(); g.moveTo(-L, 0); g.lineTo(L * .2, 0); g.stroke();
    g.lineWidth = Math.max(1.5, sz * .03); g.beginPath(); g.moveTo(-L, 0); g.lineTo(-L - sz * .08, -sz * .07); g.moveTo(-L * .85, 0); g.lineTo(-L * .85 - sz * .08, -sz * .07); g.moveTo(-L, 0); g.lineTo(-L - sz * .08, sz * .07); g.moveTo(-L * .85, 0); g.lineTo(-L * .85 - sz * .08, sz * .07); g.stroke();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(L * .2 + sz * .14, 0); g.lineTo(L * .2, -sz * .06); g.lineTo(L * .2, sz * .06); g.closePath(); g.fill();
  } else if (s.fx === 'bolt'){
    const n = 9, pts = []; for (let q = 0; q <= n; q++){ const kk = k * q / n, j = Math.sin(q / n * Math.PI) * sz * .22; const [bx, by] = shotAt(s, kk, x0, y0, x1, y1); pts.push([bx + (Math.random() - .5) * j, by + (Math.random() - .5) * j]); }
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = '#4fc3ff'; g.globalAlpha = .5; g.lineWidth = Math.max(4, sz * .14); g.beginPath(); pts.forEach(([a, b], q) => q ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke();
    g.globalAlpha = 1; g.strokeStyle = '#f2fbff'; g.lineWidth = Math.max(1.5, sz * .045); g.stroke();
    for (let q = 2; q < n; q += 3){ const [a, b] = pts[q]; g.lineWidth = Math.max(1, sz * .025); g.beginPath(); g.moveTo(a, b); g.lineTo(a + (Math.random() - .5) * sz * .5, b + (Math.random() - .2) * sz * .4); g.stroke(); }
    g.drawImage(GLW.cyan, x - sz * .38, y - sz * .38, sz * .76, sz * .76);
  } else if (s.fx === 'slash'){
    for (let i = 3; i >= 0; i--){ const [tx, ty] = shotAt(s, k - i * .05, x0, y0, x1, y1), r = sz * .36, al = i ? .28 / i : 1;
      g.save(); g.translate(tx, ty); g.rotate(ang); g.globalAlpha = al;
      const gr = g.createLinearGradient(-r * .2, 0, r, 0); gr.addColorStop(0, 'rgba(255,40,70,0)'); gr.addColorStop(.6, '#ff3a5c'); gr.addColorStop(1, '#fff1f4');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, -1.25, 1.25); g.arc(-r * .38, 0, r * .9, 1.12, -1.12, true); g.closePath(); g.fill(); g.restore(); }
    g.globalAlpha = .7; g.drawImage(GLW.red, x - sz * .4, y - sz * .4, sz * .8, sz * .8);
  } else if (s.fx === 'magic'){
    for (let i = 6; i >= 1; i--){ const [tx, ty] = shotAt(s, k - i * .035, x0, y0, x1, y1), r = sz * (.09 - i * .009); if (r <= 0) continue; g.globalAlpha = (1 - i / 7) * .9; g.fillStyle = i % 2 ? '#ffd6f0' : '#ffe9a8'; star5(g, tx + Math.sin(t * 9 + i) * sz * .05, ty + Math.cos(t * 9 + i) * sz * .05, r, t * 5 + i); g.fill(); }
    g.globalAlpha = .9; g.drawImage(GLW.pink, x - sz * .42, y - sz * .42, sz * .84, sz * .84);
    g.globalAlpha = 1; g.fillStyle = '#fff6fb'; star5(g, x, y, sz * .15, t * 7); g.fill();
  } else if (s.fx === 'shadow'){
    for (let i = 6; i >= 1; i--){ const [tx, ty] = shotAt(s, k - i * .03, x0, y0, x1, y1), r = sz * (.28 - i * .03); if (r <= 0) continue; g.globalAlpha = (1 - i / 7) * .5; g.drawImage(GLW.purple, tx - r, ty - r, r * 2, r * 2); }
    g.globalAlpha = .95; g.drawImage(GLW.purple, x - sz * .36, y - sz * .36, sz * .72, sz * .72);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#1b0838'; g.beginPath(); g.arc(x, y, sz * .09, 0, TAU); g.fill();
    g.translate(x, y); g.rotate(t * 16); g.fillStyle = '#e6dbff'; g.beginPath(); for (let q = 0; q < 4; q++){ g.rotate(Math.PI / 2); g.moveTo(0, 0); g.lineTo(sz * .035, -sz * .03); g.lineTo(0, -sz * .14); g.lineTo(-sz * .035, -sz * .03); g.closePath(); } g.fill();
  }
  g.restore();
}

/* ---------- glow sprites (also needed before any level is played) ---------- */
function glowInit(){ if (!GLW.w){ GLW.w = glowSpr(255, 255, 255); GLW.gold = glowSpr(255, 205, 70); GLW.pink = glowSpr(255, 90, 210); GLW.cyan = glowSpr(90, 220, 255); GLW.orange = glowSpr(255, 140, 40); GLW.red = glowSpr(255, 60, 60); GLW.purple = glowSpr(170, 110, 255); GLW.blue = glowSpr(90, 140, 255); } }

/* ---------- the online arena: every player's hero, facing each other, with health bars ---------- */
const AR = {cv: null, g: null, get: null, raf: 0, P: [], shots: [], fx: [], ult: null, cut: null, key: ''};
const nowS = () => performance.now() / 1000;
function arenaStart(cv, get, cut){
  arenaStop(); glowInit();
  Object.assign(AR, {cv, g: cv.getContext('2d'), get, cut, P: [], shots: [], fx: [], ult: null, key: ''});
  HEROES.forEach(h => heroArt(h.id));
  const loop = () => { AR.raf = requestAnimationFrame(loop); try { arenaDraw(); } catch (e) { console.error(e); } };
  AR.raf = requestAnimationFrame(loop);
}
function arenaStop(){ cancelAnimationFrame(AR.raf); AR.raf = 0; AR.cv = null; AR.ult = null; if (AR.cut) AR.cut.hidden = true; }
/* where each hero stands: 2 players face each other; more stand in one or two rows, all turned to the middle */
function arenaLayout(N, W, H){
  const out = [], foot = H - 20;
  if (H < 110){ /* a short screen: small heroes at the edges, labels beside them */
    if (N <= 2){ const h = H - 6; for (let k = 0; k < N; k++){ const x = N === 1 ? W / 2 : k ? W - 12 - h * .36 : 12 + h * .32; out.push({x, y: H - 2, h, flip: k === 1, bw: Math.max(44, W / 2 - h * .8 - 22), side: N === 1 ? 0 : k ? 1 : -1, compact: true}); } return out; }
    const sl = W / N, h = Math.min(H - 24, sl * 1.25); for (let k = 0; k < N; k++) out.push({x: sl * (k + .5), y: H - 2, h, flip: (k + .5) > N / 2, bw: Math.min(96, sl - 6), small: true, top: true}); return out; }
  if (N <= 2){ const h = Math.min(H - 64, W * .4); for (let k = 0; k < N; k++) out.push({x: N === 1 ? W / 2 : W * (k ? .74 : .26), y: foot, h, flip: k === 1, bw: Math.min(150, W * .38), big: true}); return out; }
  if (N <= 5){ const sl = W / N, h = Math.min(H - 60, sl * 1.3); for (let k = 0; k < N; k++) out.push({x: sl * (k + .5), y: foot, h, flip: (k + .5) > N / 2, bw: Math.min(112, sl - 8)}); return out; }
  /* two rows: the back row stands in the gaps of the front row; back labels above the heads, front labels under the feet */
  const nf = Math.ceil((N + 1) / 2), nb = N - nf, sf = W / nf, g0 = Math.floor((nf - 1 - nb) / 2);
  const hf = Math.min(H * .52, sf * 1.2), hb = hf * .85, ff = H - 34, yb = 30 + hb, bw = Math.min(92, sf - 8);
  let fi = 0, bi = 0;
  for (let k = 0; k < N; k++){
    const back = k % 2 === 1 && bi < nb;
    if (back){ const x = (g0 + bi + 1) * sf; out.push({x, y: yb, h: hb, flip: x > W / 2, bw, back: true, small: true}); bi++; }
    else { const x = (fi + .5) * sf; out.push({x, y: ff, h: hf, flip: x > W / 2, bw, small: true, low: true}); fi++; }
  }
  return out;
}
function arenaSlots(){ return AR.L || []; }
function arenaAct(k, kind, tier){
  const S = AR.get && AR.get(); if (!S || !AR.cv) return;
  const t = nowS(), P = AR.P, L = arenaSlots(); if (!L[k]) return;
  const me = P[k] || (P[k] = {}), hero = S.P[k].hero || 'ivy', fx = heroOf(hero).fx;
  if (kind === 'safe' || kind === 'found'){
    me.pose = 'attack'; me.until = t + (tier >= 3 ? 2.6 : .7); me.jump = t; me.atk = t + (tier >= 3 ? .9 : .05);
    const tg = S.P.map((p, j) => j).filter(j => j !== k);
    if (tier >= 3){
      AR.ult = {k: fx, id: hero, t0: t + .95, seed: (Math.random() * 1e9) | 0, hit: false, src: k, tg};
      const r = AR.cv.getBoundingClientRect(); cutIn(AR.cut, hero, '', {top: r.top, left: r.left, width: r.width, height: r.height}); arenaSnd('ult');
      tg.forEach(j => { (P[j] || (P[j] = {})).hold = t + 1.95; });
      arenaText(L[k].x, L[k].y - L[k].h * .45, ULTS[hero][1] + '!', '#fff', 1.6);
      return;
    }
    const nshot = tier >= 2 ? 3 : 1; arenaSnd('atk_' + fx); if (tier >= 2) arenaSnd('special');
    tg.forEach((j, ti) => { for (let q = 0; q < nshot; q++) AR.shots.push({fx, from: k, to: j, t0: t + .16 + q * .13, d: fx === 'bolt' ? .26 : .42, last: q === nshot - 1, first: ti === 0, col: heroOf(hero).col});
      (P[j] || (P[j] = {})).hold = t + .16 + (nshot - 1) * .13 + .42; });
    if (tier >= 2) arenaText(L[k].x, L[k].y - L[k].h * .45, ULTS[hero][0] + '!', '#ffe27a', 1.2);
  } else if (kind === 'boom'){
    me.pose = 'hurt'; me.until = t + 1.3; me.hurt = t; me.hit = t; me.hold = 0; me.kb = t; me.kbd = L[k].flip ? 1 : -1;
    const l = L[k]; arenaRing(l.x, l.y - l.h * .45, l.h * .12, l.h * .7, '#ffb21a', 6, .45); arenaSpark(l.x, l.y - l.h * .45, 12, 'orange', l.h * 1.6, l.h * .14);
  } else if (kind === 'wrong'){ me.pose = 'scared'; me.until = t + 1; me.hurt = t; me.hit = t; me.hold = 0; }
  else if (kind === 'timeout'){ me.pose = 'scared'; me.until = t + 1; }
}
function arenaSay(k, txt, col){ const l = (AR.L || [])[k]; if (l) arenaText(l.x, l.y - l.h * .45, txt, col || '#ffe066', 1.4); }
function arenaText(x, y, txt, col, d){ fxText(AR.fx, nowS(), x, y, txt, col, d, 22); }
function arenaRing(x, y, r0, r1, col, w, d){ fxRing(AR.fx, nowS(), x, y, r0, r1, col, w, d); }
function arenaSpark(x, y, n, col, spd, size){ fxSpark(AR.fx, nowS(), x, y, n, col, spd, size); }
function arenaSnd(n, k){ const S = AR.get && AR.get(); if (S && S.snd === false) return; aInit(); sfxLoad(); snd(n, k); }
function rrA(g, x, y, w, h, r){ r = Math.min(r, h / 2, w / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function fitText(g, s, w){ if (g.measureText(s).width <= w) return s; let a = Array.from(s); while (a.length > 1 && g.measureText(a.join('') + '…').width > w) a.pop(); return a.join('') + '…'; }
function arenaDraw(){
  const cv = AR.cv; if (!cv || !cv.isConnected) return;
  const S = AR.get && AR.get(); if (!S || !S.P.length) return;
  const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)){ cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = AR.g; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const t = nowS(), N = S.P.length, key = N + ':' + W + ':' + H;
  if (AR.key !== key){ AR.key = key; AR.L = arenaLayout(N, W, H); }
  const L = AR.L, P = AR.P;
  /* health shown on the bars: drops when the hit lands, with a pale trail */
  for (let k = 0; k < N; k++){
    const q = P[k] || (P[k] = {}), v = Math.max(0, Math.min(1, S.hp[k] == null ? 1 : S.hp[k]));
    if (q.hp == null){ q.hp = v; q.tr = v; }
    if (!(q.hold && t < q.hold)){ if (v < q.hp - .001){ q.hit = t; } q.hp = v; }
    if (q.tr < q.hp) q.tr = q.hp; else if (q.tr > q.hp && t - (q.hit || 0) > .45) q.tr = Math.max(q.hp, q.tr - .6 / 60);
  }
  const U = AR.ult, src = U && L[U.src] ? {x: L[U.src].x, y: L[U.src].y, h: L[U.src].h} : null, tgs = U ? U.tg.filter(j => L[j]).map(j => ({x: L[j].x, y: L[j].y, h: L[j].h})) : [];
  if (U && src) ultLayer(g, U, true, src, tgs, t, W, H);
  /* spotlight on whoever's turn it is */
  const cur = S.ended ? -1 : S.turn;
  if (cur >= 0 && L[cur]){ const l = L[cur], a = .75 + Math.sin(t * 4) * .2;
    g.save(); const beam = g.createLinearGradient(0, 0, 0, l.y); beam.addColorStop(0, 'rgba(255,230,120,0)'); beam.addColorStop(1, 'rgba(255,230,120,.28)'); g.fillStyle = beam;
    g.beginPath(); g.moveTo(l.x - l.h * .18, 0); g.lineTo(l.x + l.h * .18, 0); g.lineTo(l.x + l.h * .5, l.y); g.lineTo(l.x - l.h * .5, l.y); g.closePath(); g.fill();
    g.globalAlpha = a; const fl = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.h * .55); fl.addColorStop(0, 'rgba(255,220,90,.95)'); fl.addColorStop(.6, 'rgba(255,190,40,.35)'); fl.addColorStop(1, 'rgba(255,190,40,0)'); g.fillStyle = fl;
    g.translate(l.x, l.y); g.scale(1, .26); g.beginPath(); g.arc(0, 0, l.h * .55, 0, TAU); g.fill(); g.restore(); }
  /* the heroes: back row first */
  const order = [...Array(N).keys()].sort((a, b) => (L[b].back ? 1 : 0) - (L[a].back ? 1 : 0));
  for (const k of order){
    const l = L[k], p = S.P[k], q = P[k], id = p.hero || HEROES[k % HEROES.length].id;
    let pose = S.ended ? (S.win.includes(k) ? 'win' : 'hurt') : q.hp < .2 ? 'scared' : 'idle';
    if (q.until && t < q.until) pose = q.pose;
    const jk = q.jump ? (t - q.jump) / .35 : 9, pop = jk >= 0 && jk < 1 ? Math.sin(jk * Math.PI) : 0;
    const sh = q.hurt && t - q.hurt < .4 ? Math.sin((t - q.hurt) * 70) * 4 : 0, bob = 0, face = l.flip ? -1 : 1;
    const ak = q.atk ? (t - q.atk) / .42 : 9, lunge = ak >= 0 && ak < 1 ? Math.sin(ak * Math.PI) * l.h * .2 * face : 0;
    const kk = q.kb ? (t - q.kb) / .55 : 9, knock = kk >= 0 && kk < 1 ? Math.sin(kk * Math.PI) * (1 - kk * .5) * l.h * .14 * (q.kbd || -face) : 0;
    const win = pose === 'win', hop = win ? Math.abs(Math.sin(t * 4.2 + k)) * l.h * .1 : 0;
    const o = {flip: l.flip, alpha: p.off ? .4 : 1, rot: knock ? knock / l.h * .5 : lunge / l.h * .25};
    g.save(); g.globalAlpha = .3; g.fillStyle = 'rgba(20,0,60,.6)'; g.beginPath(); g.ellipse(l.x, l.y, l.h * .26, l.h * .06, 0, 0, TAU); g.fill(); g.restore();
    drawPose(g, id, pose, l.x + sh + lunge + knock, l.y - pop * l.h * .08 + bob - hop, l.h, o);
  }
  /* shots in flight */
  for (let i = AR.shots.length - 1; i >= 0; i--){
    const s = AR.shots[i], a = L[s.from], b = L[s.to]; if (!a || !b){ AR.shots.splice(i, 1); continue; }
    const k = (t - s.t0) / s.d; if (k < 0) continue;
    const dir = b.x >= a.x ? 1 : -1, x0 = a.x + dir * a.h * .22, y0 = a.y - a.h * .6, x1 = b.x - dir * b.h * .08, y1 = b.y - b.h * .5;
    if (k >= 1){ AR.shots.splice(i, 1); const q = P[s.to] || (P[s.to] = {}); if (s.last){ q.pose = 'hurt'; q.until = t + .5; q.hurt = t; q.hold = 0; q.kb = t; q.kbd = dir; if (s.first) arenaSnd('hit'); }
      fxImpact(AR.fx, t, x1, y1, s.fx, Math.max(26, b.h * .5)); continue; }
    drawShot(g, s, k, x0, y0, x1, y1, t, Math.max(24, a.h * .5));
  }
  if (U && src){ ultLayer(g, U, false, src, tgs, t, W, H, () => {
      U.tg.forEach(j => { const q = P[j] || (P[j] = {}), l = L[j]; if (!l) return; q.pose = 'hurt'; q.until = t + 1; q.hurt = t; q.hold = 0; q.kb = t; q.kbd = l.x >= L[U.src].x ? 1 : -1; fxImpact(AR.fx, t, l.x, l.y - l.h * .45, U.k, l.h * .9); });
      arenaSnd('ult_hit');
    });
    if (U.done) AR.ult = null; }
  /* names, scores, health bars, the turn timer */
  for (const k of order){
    const l = L[k], p = S.P[k], q = P[k], cur1 = k === cur, small = !!l.small;
    if (S.lobby){ const fs = small ? 12 : 15, y = l.low ? H - 8 : Math.max(fs + 4, l.y - l.h * 1.03 - 4); g.save(); g.font = `${fs}px 'Lilita One', Fredoka, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#1a0840';
      const nm = fitText(g, p.me ? p.name + ' (you)' : p.name, l.bw + 10); g.strokeText(nm, l.x, y); g.fillStyle = p.me ? '#ffe066' : '#fff'; g.fillText(nm, l.x, y); g.restore(); continue; }
    const bw = l.bw, bh = small ? 7 : l.compact ? 9 : 11, by = l.compact ? H / 2 + 2 : l.top ? 21 : l.low ? H - 11 : Math.max(small ? 21 : 30, l.y - l.h * (small ? 1.02 : 1.04) - 6),
      bx = l.compact ? (l.side > 0 ? l.x - l.h * .42 - bw : l.side < 0 ? l.x + l.h * .42 : l.x - bw / 2) : Math.max(3, Math.min(W - bw - 3, l.x - bw / 2)), fs = small ? 11 : l.big ? 16 : 13;
    g.save(); if (p.off) g.globalAlpha = .55;
    g.font = `${fs}px 'Lilita One', Fredoka, sans-serif`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    const sc = '★' + (S.score[k] | 0), scw = g.measureText(sc).width, nm = fitText(g, p.me && l.big ? p.name + ' (you)' : p.name, bw - scw - 6);
    g.lineWidth = small ? 3 : 4; g.strokeStyle = '#1a0840';
    g.textAlign = 'left'; g.strokeText(nm, bx, by - 4); g.fillStyle = cur1 ? '#ffe066' : p.me ? '#8ff0ff' : '#fff'; g.fillText(nm, bx, by - 4);
    g.textAlign = 'right'; g.strokeText(sc, bx + bw, by - 4); g.fillStyle = '#ffd23f'; g.fillText(sc, bx + bw, by - 4);
    rrA(g, bx - 2.5, by - 2.5, bw + 5, bh + 5, 7); g.fillStyle = cur1 ? '#ffd23f' : '#1a0840'; g.fill();
    rrA(g, bx, by, bw, bh, 5); g.fillStyle = '#3a2470'; g.fill();
    g.save(); rrA(g, bx, by, bw, bh, 5); g.clip();
    const right = l.flip;
    const seg = (a, b, st) => { const x0 = right ? bx + bw * (1 - b) : bx + bw * a; g.fillStyle = st; g.fillRect(x0, by, bw * (b - a), bh); };
    if (q.tr > q.hp) seg(q.hp, q.tr, '#fff6c8');
    const pc = PCOLS[p.col] || '#7cf06a', low = q.hp < .25 && !S.ended && Math.sin(t * 10) > 0;
    if (q.hp > 0){ const gr = g.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, low ? '#ff9a8a' : shadeHex(pc, .35)); gr.addColorStop(1, low ? '#e0283c' : pc); seg(0, q.hp, gr); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(right ? bx + bw * (1 - q.hp) : bx, by + 1.5, bw * q.hp, Math.max(2, bh * .25)); }
    const fl = q.hit && t - q.hit < .3 ? 1 - (t - q.hit) / .3 : 0; if (fl){ g.globalAlpha = fl * .8; g.fillStyle = '#fff'; g.fillRect(bx, by, bw, bh); }
    g.restore();
    if (cur1 && S.tf != null){ const w = bw * Math.max(0, Math.min(1, S.tf)), ty = l.low ? by - fs - 9 : by + bh + 4; rrA(g, bx, ty, bw, 5, 2.5); g.fillStyle = 'rgba(26,8,64,.75)'; g.fill(); if (w > 1){ rrA(g, bx, ty, w, 5, 2.5); g.fillStyle = S.tf < .3 ? (Math.sin(t * 12) > 0 ? '#ff5a5a' : '#ffb0a0') : '#ffe066'; g.fill(); } }
    g.restore();
  }
  drawFxList(g, AR.fx, t, W, H);
}
const PCOLS = ['#ff5b65', '#42b9ff', '#45d69a', '#b58aff', '#ffc34d', '#ff8dca', '#ff9a3c', '#2fd6d6', '#b6e34a', '#8f9bff'];
function shadeHex(h, k){ const n = parseInt(h.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, f = c => Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k)); return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }
