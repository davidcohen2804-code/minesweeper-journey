/* ===== Journey — part 8: the living title scene (title screen + home) ===== */
const scene = (() => {
  const S = {mode: 'bomb', hid: '', hstyle: '', pose: 'idle', poseUntil: 0, cv: null, cx: null, host: null, on: false, ok: false, img: {}, W: 0, H: 0, dpr: 1, cap: 2, t: 0, last: 0, slow: 0, fps: [],
    sparks: [], motes: [], glints: [], jump: -9, nextGlint: 0, sprite: {}, wf: null, wfL: null};
  const A = {bg: 'img/scene_bg.webp', hero: 'img/scene_hero.webp', gems: 'img/scene_gems.webp', water: 'img/scene_water.webp'};
  const GEMR = [[4, 4, 176, 172], [188, 4, 176, 170], [372, 4, 176, 166], [556, 4, 176, 169], [740, 4, 176, 174], [924, 4, 176, 172]];
  const FUSE = [.5988, .013];                       /* fuse tip inside the hero sprite */
  const SUN = [.528, .298];                         /* sun glow inside the plate */
  const FLAG = {x0: 793, x1: 941, y0: 462, y1: 640}; /* flag cloth (plate px) */
  const WATER = [117, 455, 640, 690];               /* water-mask box (plate px): x, y, w, h */
  /* gems: sprite, screen x/y (0..1), size (× width), bob phase, layer (0 back, 1 front) */
  const GEMS = [
    {g: 4, x: .27, y: .30, s: .09, p: .2, z: 0, a: .75}, {g: 2, x: .74, y: .27, s: .08, p: 1.7, z: 0, a: .7},
    {g: 0, x: .11, y: .58, s: .21, p: .6, z: 1}, {g: 2, x: .89, y: .60, s: .19, p: 2.3, z: 1}, {g: 5, x: .87, y: .41, s: .12, p: 3.1, z: 1},
    {g: 3, x: .17, y: .79, s: .15, p: 4.0, z: 1}, {g: 4, x: .79, y: .81, s: .17, p: 5.2, z: 1}, {g: 1, x: .45, y: .86, s: .14, p: 2.8, z: 1},
  ];
  let pLoad = null;
  function load(){
    if (pLoad) return pLoad;
    pLoad = Promise.all(Object.keys(A).map(k => new Promise(res => { const im = new Image(); im.decoding = 'async'; im.onload = () => { S.img[k] = im; (im.decode ? im.decode() : Promise.resolve()).then(res, res); }; im.onerror = () => res(); im.src = A[k]; })))
      .then(() => { S.ok = !!(S.img.bg && S.img.hero); prep(); });
    return pLoad;
  }
  function mk(w, h, f){ const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
  function prep(){
    S.sprite.glow = mk(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,240,170,.95)'); r.addColorStop(.45, 'rgba(255,170,40,.45)'); r.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    S.sprite.halo = mk(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,236,170,.75)'); r.addColorStop(.5, 'rgba(255,200,110,.28)'); r.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    S.sprite.star = mk(64, 64, (g, w) => { const c = w / 2; const r = g.createRadialGradient(c, c, 0, c, c, c * .55); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(c, 0); g.quadraticCurveTo(c + 3, c - 3, w, c); g.quadraticCurveTo(c + 3, c + 3, c, w); g.quadraticCurveTo(c - 3, c + 3, 0, c); g.quadraticCurveTo(c - 3, c - 3, c, 0); g.fill(); });
    S.sprite.bokeh = mk(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, w * .3, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(.75, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, 7); g.fill(); });
    S.sprite.rays = mk(512, 512, (g, w) => { const c = w / 2; g.translate(c, c); for (let i = 0; i < 14; i++){ g.rotate(Math.PI * 2 / 14); const gr = g.createLinearGradient(0, 0, 0, -c); gr.addColorStop(0, 'rgba(255,245,200,.9)'); gr.addColorStop(1, 'rgba(255,245,200,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(-c * (i % 2 ? .07 : .12), -c); g.lineTo(c * (i % 2 ? .07 : .12), -c); g.closePath(); g.fill(); } });
    S.sprite.cloud = mk(420, 170, (g) => { for (const [x, y, r] of [[110, 100, 70], [190, 78, 86], [280, 96, 72], [350, 112, 50], [60, 120, 44]]){ const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.6, 'rgba(255,245,255,.6)'); gr.addColorStop(1, 'rgba(255,240,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 420, 170); } });
    /* falling-water streak texture: tileable vertically */
    S.sprite.streak = mk(128, 256, (g, w, h) => { for (let i = 0; i < 70; i++){ const x = Math.random() * w, y = Math.random() * h, len = 20 + Math.random() * 70, a = .25 + Math.random() * .55; for (const dy of [0, -h, h]){ const gr = g.createLinearGradient(0, y + dy, 0, y + dy + len); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y + dy, 1.2 + Math.random() * 1.6, len); } } });
    if (S.img.water){ S.wfL = mk(WATER[2], WATER[3], () => {}); }
    for (let i = 0; i < 26; i++) S.motes.push(newMote(true));
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function newMote(any){ const k = Math.random() < .3 ? 'b' : 's'; return {k, x: Math.random(), y: any ? Math.random() : 1.05, vy: k === 'b' ? rnd(.006, .014) : rnd(.012, .03), vx: rnd(-.006, .006), s: k === 'b' ? rnd(18, 46) : rnd(7, 15), ph: Math.random() * 7, c: ['#ffe9a8', '#ffc4f0', '#bdf3ff', '#ffffff'][(Math.random() * 4) | 0]}; }

  function start(host){
    if (!host) return; load();
    if (!S.cv){ S.cv = document.createElement('canvas'); S.cv.className = 'scv'; S.cx = S.cv.getContext('2d'); S.cv.addEventListener('pointerdown', onTap); addEventListener('resize', () => { if (S.on) size(); }); }
    if (S.cv.parentNode !== host) host.appendChild(S.cv);
    S.host = host; size();
    if (!S.on){ S.on = true; S.last = 0; requestAnimationFrame(frame); }
  }
  function size(){
    const r = S.host.getBoundingClientRect(); S.W = Math.max(1, r.width); S.H = Math.max(1, r.height);
    S.dpr = Math.min(S.cap, devicePixelRatio || 1); S.cv.width = Math.round(S.W * S.dpr); S.cv.height = Math.round(S.H * S.dpr);
  }
  /* plate placement: cover the screen, keep the castle and sun in view */
  function plate(){ const im = S.img.bg, k = Math.max(S.W / im.width, S.H / im.height) * 1.06;
    return {k, x: (S.W - im.width * k) / 2, y: (S.H - im.height * k) * .4}; }
  function heroBox(){ const im = S.img.hero, my = +(S.host.dataset.my || .5), hero = S.mode === 'hero', w = hero ? Math.min(S.W * .62, S.H * .27) : Math.min(S.W * .8, S.H * .44), h = hero ? w * 440 / 270 : w * im.height / im.width;
    const jk = (S.t - S.jump) / .6, jy = jk >= 0 && jk < 1 ? -Math.sin(jk * Math.PI) * S.H * .07 : 0;
    return {w, h, cx: S.W / 2, cy: S.H * my + jy, rot: jk >= 0 && jk < 1 ? Math.sin(jk * Math.PI * 2) * .12 : 0, sq: 0}; }
  function heroPt(hb, u, v){ const dx = (u - .5) * hb.w * (1 + hb.sq), dy = (v - .5) * hb.h * (1 - hb.sq), c = Math.cos(hb.rot), s = Math.sin(hb.rot); return [hb.cx + dx * c - dy * s, hb.cy + dx * s + dy * c]; }

  function onTap(e){
    if (!S.ok) return;
    const r = S.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, hb = heroBox();
    if (Math.abs(x - hb.cx) < hb.w * .4 && Math.abs(y - hb.cy) < hb.h * .45 && S.t - S.jump > .5){ S.jump = S.t;
      if (S.mode === 'hero'){ S.pose = Math.random() < .5 ? 'cheer' : 'attack'; S.poseUntil = S.t + .9; burst(hb.cx, hb.cy - hb.h * .1, 26, 1.3, true); try { snd(S.pose === 'attack' ? 'booster' : 'combo', 7); } catch (er) {} }
      else { burst(...heroPt(hb, FUSE[0], FUSE[1]), 34, 1.6); try { snd('combo', 7); } catch (er) {} } }
    else burst(x, y, 14, .8, true);
  }
  function burst(x, y, n, f, star){ for (let i = 0; i < n; i++){ const a = Math.random() * Math.PI * 2, v = rnd(80, 260) * f; S.sparks.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, d: rnd(.45, .9), star: !!star, c: star ? '#fff6c8' : null}); } }

  function frame(ts){
    if (!S.on) return;
    if (!S.host || !S.host.offsetParent){ S.on = false; return; }
    requestAnimationFrame(frame);
    if (document.hidden) { S.last = 0; return; }
    const dt = Math.min(.05, S.last ? (ts - S.last) / 1000 : 0); S.last = ts; S.t += dt;
    /* adaptive quality: drop resolution if the phone struggles */
    if (dt){ S.fps.push(dt); if (S.fps.length > 90){ const avg = S.fps.reduce((a, b) => a + b, 0) / S.fps.length; S.fps.length = 0; if (avg > .026 && S.cap > 1.2){ S.cap = Math.max(1.2, S.cap - .4); size(); } } }
    draw(dt);
  }
  function draw(dt){
    const g = S.cx, W = S.W, H = S.H, t = S.t;
    g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (!S.ok){ g.fillStyle = '#6fc3ff'; g.fillRect(0, 0, W, H); return; }
    const P = plate(), bg = S.img.bg;
    g.drawImage(bg, P.x, P.y, bg.width * P.k, bg.height * P.k);
    /* waving flag: redraw the cloth in thin strips that ripple away from the pole */
    { const f = FLAG, n = Math.ceil((f.x1 - f.x0) / 3);
      for (let i = 0; i < n; i++){ const sx = f.x0 + i * 3, u = (sx - f.x0) / (f.x1 - f.x0), dy = Math.sin(t * 4.2 - u * 7) * 6 * Math.pow(u, .8);
        g.drawImage(bg, sx, f.y0, 3.4, f.y1 - f.y0, P.x + sx * P.k, P.y + (f.y0 + dy) * P.k, 3.4 * P.k, (f.y1 - f.y0) * P.k); } }
    /* flowing waterfalls: scrolling streaks masked to the water */
    if (S.wfL && S.img.water){ const L = S.wfL, lg = L.getContext('2d'), st = S.sprite.streak, off = (t * 120) % st.height;
      lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, L.width, L.height);
      for (let x = 0; x < L.width; x += st.width) for (let y = -st.height + off; y < L.height; y += st.height) lg.drawImage(st, x, y);
      lg.globalCompositeOperation = 'destination-in'; lg.drawImage(S.img.water, 0, 0);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; g.drawImage(L, P.x + WATER[0] * P.k, P.y + WATER[1] * P.k, L.width * P.k, L.height * P.k); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    /* sun rays */
    { const sx = P.x + SUN[0] * bg.width * P.k, sy = P.y + SUN[1] * bg.height * P.k, R = Math.max(W, H) * 1.1;
      g.save(); g.translate(sx, sy); g.rotate(t * .045); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .16 + Math.sin(t * .8) * .05; g.drawImage(S.sprite.rays, -R, -R, R * 2, R * 2); g.rotate(-t * .09); g.globalAlpha = .1; g.drawImage(S.sprite.rays, -R * .7, -R * .7, R * 1.4, R * 1.4); g.restore(); }
    /* drifting cloud wisps */
    { const cl = S.sprite.cloud; [[.2, 9, .42, .5], [.47, -6, .34, .62], [.7, 7, .3, .9]].forEach(([y, v, a, s], i) => { const w = W * s * 1.1, x = ((t * v + i * 397) % (W + w) + (W + w)) % (W + w) - w; g.globalAlpha = a; g.drawImage(cl, x, H * y, w, w * cl.height / cl.width); }); g.globalAlpha = 1; }
    const hb = heroBox();
    drawGems(0, W, H, t);
    /* warm halo behind the hero */
    { const r = hb.w * 1.05; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .45 + Math.sin(t * 1.3) * .1; g.drawImage(S.sprite.halo, hb.cx - r, hb.cy - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    /* hero */
    if (S.mode === 'hero'){
      if (S.poseUntil && t > S.poseUntil){ S.pose = 'idle'; S.poseUntil = 0; }
      try { drawHeroFull(g, S.hid, S.pose, hb.cx, hb.cy + hb.h / 2, hb.h, t, {rot: hb.rot * .5}); } catch (e) {}
    } else {
    g.save(); g.translate(hb.cx, hb.cy); g.rotate(hb.rot); g.scale(1 + hb.sq, 1 - hb.sq); g.drawImage(S.img.hero, -hb.w / 2, -hb.h / 2, hb.w, hb.h); g.restore(); }
    /* fuse spark */
    if (S.mode !== 'hero') { const [fx, fy] = heroPt(hb, FUSE[0], FUSE[1]), fl = .85 + Math.random() * .3 + Math.sin(t * 23) * .08, r = hb.w * .16 * fl;
      for (let i = 0, n = Math.random() < dt * 55 ? 1 + (Math.random() * 2 | 0) : 0; i < n; i++){ const a = -Math.PI / 2 + rnd(-1.6, 1.6), v = rnd(70, 210); S.sparks.push({x: fx, y: fy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: rnd(.3, .7)}); }
      g.globalCompositeOperation = 'lighter'; g.drawImage(S.sprite.glow, fx - r, fy - r, r * 2, r * 2); g.globalAlpha = .9; g.drawImage(S.sprite.star, fx - r * .5, fy - r * .5, r, r); g.globalAlpha = 1; }
    /* sparks */
    g.lineCap = 'round';
    for (let i = S.sparks.length - 1; i >= 0; i--){ const p = S.sparks[i]; p.t += dt; if (p.t >= p.d){ S.sparks.splice(i, 1); continue; }
      p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.d;
      if (p.star){ const s = 14 * k + 4; g.globalAlpha = k; g.drawImage(S.sprite.star, p.x - s / 2, p.y - s / 2, s, s); }
      else { g.globalAlpha = k; g.strokeStyle = k > .5 ? '#fff4b0' : '#ffae3a'; g.lineWidth = 2.2 * k + .6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); g.stroke(); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    drawGems(1, W, H, t);
    /* glints on gems */
    if (t > S.nextGlint){ S.nextGlint = t + rnd(.35, .9); const gm = GEMS[(Math.random() * GEMS.length) | 0]; S.glints.push({gm, ox: rnd(-.25, .1), oy: rnd(-.3, 0), t: 0, d: .7, s: rnd(.5, .9)}); }
    g.globalCompositeOperation = 'lighter';
    for (let i = S.glints.length - 1; i >= 0; i--){ const q = S.glints[i]; q.t += dt; if (q.t >= q.d){ S.glints.splice(i, 1); continue; }
      const k = Math.sin(q.t / q.d * Math.PI), [x, y, sz] = gemPos(q.gm, W, H, t), s = sz * q.s * k;
      g.save(); g.translate(x + q.ox * sz, y + q.oy * sz); g.rotate(q.t * 2.5); g.globalAlpha = k; g.drawImage(S.sprite.star, -s / 2, -s / 2, s, s); g.restore(); }
    /* floating sparkles and soft bokeh */
    for (const m of S.motes){ m.y -= m.vy * dt; m.x += m.vx * dt + Math.sin(t + m.ph) * .0004; if (m.y < -.05) Object.assign(m, newMote(false));
      const tw = m.k === 's' ? (Math.sin(t * 3 + m.ph) * .5 + .5) : .5 + Math.sin(t * .7 + m.ph) * .2, x = m.x * W, y = m.y * H;
      g.globalAlpha = m.k === 's' ? tw * .9 : tw * .35; const s = m.s * (m.k === 's' ? .6 + tw * .5 : 1); g.drawImage(m.k === 's' ? S.sprite.star : S.sprite.bokeh, x - s / 2, y - s / 2, s, s); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function gemPos(gm, W, H, t){ const sz = gm.s * W * (gm.z ? 1 : 1), y = gm.y * H + Math.sin(t * (1.1 + gm.p * .07) + gm.p) * H * .011, x = gm.x * W + Math.cos(t * .6 + gm.p) * W * .006; return [x, y, sz]; }
  function drawGems(z, W, H, t){
    const im = S.img.gems; if (!im) return;
    for (const gm of GEMS){ if (gm.z !== z) continue; const [x, y, sz] = gemPos(gm, W, H, t), r = GEMR[gm.g], h = sz * r[3] / r[2];
      S.cx.save(); S.cx.translate(x, y); S.cx.rotate(Math.sin(t * .9 + gm.p) * .09); S.cx.globalAlpha = gm.a || 1; S.cx.drawImage(im, r[0], r[1], r[2], r[3], -sz / 2, -h / 2, sz, h); S.cx.restore(); }
  }
  function setHero(id, style){ if (!id){ S.mode = 'bomb'; return; } S.mode = 'hero'; S.hid = id; S.hstyle = style || 'classic'; S.pose = 'idle'; S.poseUntil = 0; S.jump = S.t; }
  function react(k){ if (S.mode !== 'hero') return; S.pose = k === 'win' ? 'win' : k; S.poseUntil = S.t + 1.2; S.jump = S.t; const hb = heroBox(); burst(hb.cx, hb.cy, 30, 1.4, true); }
  return {load, start, setHero, react, bomb: () => { S.mode = 'bomb'; }, burst: (x, y) => burst(x, y, 20, 1, true)};
})();
