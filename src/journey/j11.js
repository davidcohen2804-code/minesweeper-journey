/* ===================== Hero Adventure: Sakura flies over the Sakura Garden where you tap, monsters around, three skill buttons ===================== */
const ADV_MON = {slime0: [4, 4, 235, 190], slime1: [243, 4, 218, 190], mush0: [465, 4, 188, 190], mush1: [657, 4, 191, 190], bomb0: [852, 4, 183, 190], bomb1: [1039, 4, 168, 190]};
const ADV_PROP = {tree: [4, 4, 311, 313], tree2: [319, 4, 190, 216], lantern: [513, 4, 137, 216], crystal: [654, 4, 148, 199], rock: [806, 4, 182, 170], bush: [992, 4, 190, 167], fence: [1186, 4, 188, 158], pond: [1378, 4, 247, 174]};
/* how tall each thing stands in the world (the hero is 128), and how big its footprint is */
const PROPS = {tree: {h: 360, r: 46}, tree2: {h: 240, r: 30}, lantern: {h: 150, r: 24}, crystal: {h: 140, r: 40}, rock: {h: 112, r: 52}, bush: {h: 96, r: 40}, fence: {h: 96, r: 46}, pond: {h: 150, r: 104, flat: true}};
const SPECIES = {
  slime: {f: ['slime0', 'slime1'], h: 84, spd: 58, hop: true, hp: 140, col: 'pink', name: 'Bloom Slime'},
  mush: {f: ['mush0', 'mush1'], h: 92, spd: 72, hp: 180, col: 'orange', name: 'Grumpy Cap'},
  bomb: {f: ['bomb0', 'bomb1'], h: 104, spd: 64, hp: 230, col: 'gold', fuse: [.17, .1], name: 'Fuse Imp'},
  boss: {f: ['boss0', 'boss1'], h: 340, spd: 0, hp: 6000, col: 'pink', rad: 100, boss: true, name: 'Thorn Bloom Queen'},
};
const AK = .8, HERO_H = 128, WALK = 340, WORLD_R = 2100, CAM_Y = .64;
const ADV = {on: false, raf: 0, cv: null, g: null, W: 0, H: 0, dpr: 1, z: 1, t: 0, last: 0, img: {}, ready: null, map: null,
  hero: null, mons: [], fx: [], petals: [], storms: [], strikes: [], balls: [], rings: [], nums: [], cam: {x: 0, y: 0}, tap: {id: null}, joy: {id: null, on: false, dx: 0, dy: 0}, mark: null, keys: {}, aim: null, ts: 1, dark: 0, rt: 0, meteors: [], fields: [], shake: null, spin: null, hold0: null, book: 1, b2cd: [0, 0, 0], b2max: [30, 18, 40], bch: 3, brech: [], beacons: [], stars: [], barrage: null, ult: null, boss: null, stage: 1, kills: 0, need: 25, parts: [], decals: [], flashes: [], flies: [], stop: 0, focus: [], trauma: 0, zp: 0, zpHold: 0, buzzT: -9, sk: [0, 0, 0], vig: null, intro: 0, flw: null};
/* Sakura's three skills: 1 a pink circle of lightning, 2 a pink plasma orb (tap = small, hold = charge a big one), 3 flower trails that catch monsters and pull them in */
const SKCD = [3.2, .35, 7, 9];
/* skill book 2: 1 = star beacon (3 charges, each recharges in 30 s), 2 = star barrage, ult = star rain */
const B2CD = [30, 18, 40];
const ADV_BOSS = {boss0: [4, 4, 382, 372], boss1: [390, 4, 429, 398]};
const advRad = m => SPECIES[m.sp].rad || 0;
/* the floating hero seen from 5 directions (right-facing; mirrored for the left) — filled in when the turnaround art is ready */
const ADV_SAK = {front: [4, 4, 191, 307], front34: [199, 4, 193, 303], side: [396, 4, 191, 303], back34: [591, 4, 182, 305], back: [777, 4, 193, 306]};
/* where the wand's star sits in each view (fraction of the picture, from its top-left) */
const SAK_WAND = {front: [.88, .26], front34: [.89, .28], side: [.89, .28], back34: [.87, .3], back: [.76, .3]};

function advLoad(){
  if (ADV.ready) return ADV.ready;
  const im = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  ADV.ready = Promise.all([im('img/adv_mon.webp'), im('img/adv_props.webp'), im('img/adv_ground.webp'), ADV_SAK ? im('img/adv_sakura.webp') : null, im('img/adv_boss.webp'), heroArt('sakura')]).then(([m, p, gr, sk, bo]) => { ADV.img = {mon: m, props: p, ground: gr, sak: sk, boss: bo}; glowInit(); ADV.flw = advFlowers(); });
  return ADV.ready;
}

/* ---------- the map: a round garden — stone plaza in the middle, four stepping-stone paths, groves, a ring of trees at the edge ---------- */
function advMap(){
  const R = mulb(hashStr('sakura-garden-1')), rnd = (a, b) => a + R() * (b - a);
  const props = [], stones = [], patches = [], paths = [];
  for (let k = 0; k < 4; k++){
    const a0 = k * Math.PI / 2 + .35 + rnd(-.15, .15), pts = [];
    for (let s = 300; s <= WORLD_R - 100; s += 40){ const wob = Math.sin(s / 170 + k * 2) * 70, a = a0 + wob / s; pts.push([Math.cos(a) * s, Math.sin(a) * s]); }
    paths.push(pts);
    pts.forEach(([x, y], i) => { if (i % 1 === 0){ stones.push({x: x + rnd(-10, 10), y: y + rnd(-8, 8), rx: rnd(15, 21), ry: rnd(11, 15), tone: rnd(0, 1)}); } });
  }
  const nearPath = (x, y, d) => paths.some(pts => pts.some(([px, py]) => Math.hypot(px - x, py - y) < d));
  /* open clearings where the monster packs live (between the paths), kept free of trees */
  const camps = [];
  for (let i = 0; i < 4; i++){ const a = i * Math.PI / 2 + .35 + Math.PI / 4 + rnd(-.15, .15), d = rnd(470, 600); camps.push({x: Math.cos(a) * d, y: Math.sin(a) * d}); }
  const addCamps = (n, d0, d1) => { for (let k = 0, tries = 0; k < n && tries < 600; tries++){ const a = rnd(0, TAU), d = rnd(d0, d1), x = Math.cos(a) * d, y = Math.sin(a) * d;
    if (nearPath(x, y, 190) || camps.some(c => Math.hypot(c.x - x, c.y - y) < 520)) continue; camps.push({x, y}); k++; } };
  addCamps(6, 880, 1300); addCamps(8, 1400, WORLD_R - 260);
  const free = (x, y, r) => props.every(p => Math.hypot(p.x - x, p.y - y) > p.r + r + 26) && camps.every(c => Math.hypot(c.x - x, c.y - y) > 200 + r) && Math.hypot(x, y) > 360 + r;
  const place = (kind, n, rMin, rMax, opt = {}) => {
    for (let k = 0, tries = 0; k < n && tries < n * 60; tries++){
      const a = rnd(0, TAU), d = Math.sqrt(rnd(rMin * rMin, rMax * rMax)), x = Math.cos(a) * d, y = Math.sin(a) * d, r = PROPS[kind].r;
      if (!free(x, y, r) || (!opt.path && nearPath(x, y, r + 60))) continue;
      props.push({k: kind, x, y, r, flip: R() < .5, col: !opt.walk}); k++;
    }
  };
  /* the ring of trees that closes the garden */
  for (let row = 0; row < 3; row++){ const rr = WORLD_R + 70 + row * 130, n = Math.round(TAU * rr / 150);
    for (let i = 0; i < n; i++){ const a = (i + (row % 2) * .5) / n * TAU + rnd(-.02, .02), d = rr + rnd(-30, 30);
      props.push({k: row === 1 ? 'tree2' : R() < .75 ? 'tree' : 'bush', x: Math.cos(a) * d, y: Math.sin(a) * d, r: 40, flip: R() < .5, col: true, edge: true}); } }
  /* lanterns along the paths */
  paths.forEach((pts, k) => { for (let i = 4; i < pts.length; i += 7){ const [x, y] = pts[i], [x2, y2] = pts[Math.min(pts.length - 1, i + 1)], nx = -(y2 - y), ny = x2 - x, l = Math.hypot(nx, ny) || 1, side = (i / 7) % 2 ? 1 : -1;
    const lx = x + nx / l * 78 * side, ly = y + ny / l * 78 * side; if (free(lx, ly, 24)) props.push({k: 'lantern', x: lx, y: ly, r: 24, flip: side < 0, col: true}); } });
  /* fences at the plaza mouths */
  paths.forEach(pts => { const [x, y] = pts[2], [x2, y2] = pts[3], nx = -(y2 - y), ny = x2 - x, l = Math.hypot(nx, ny) || 1;
    for (const side of [-1, 1]){ const fx = x + nx / l * 120 * side, fy = y + ny / l * 120 * side; if (free(fx, fy, 46)) props.push({k: 'fence', x: fx, y: fy, r: 46, flip: side > 0, col: true}); } });
  props.push({k: 'pond', x: -560, y: -430, r: 104, flip: false, col: true}, {k: 'pond', x: 640, y: 520, r: 104, flip: true, col: true});
  [[-1350, 950], [1300, -1050], [-900, -1550], [1550, 820], [-1650, -500]].filter(([x, y]) => !nearPath(x, y, 230) && camps.every(c => Math.hypot(c.x - x, c.y - y) > 340)).slice(0, 3)
    .forEach(([x, y], i) => props.push({k: 'pond', x, y, r: 104, flip: i % 2 === 0, col: true}));
  place('tree', 20, 560, WORLD_R - 120); place('tree2', 30, 460, WORLD_R - 100); place('crystal', 16, 450, WORLD_R - 150);
  place('rock', 22, 420, WORLD_R - 100); place('bush', 56, 400, WORLD_R - 60);
  /* sunlit and shaded patches so the meadow never looks tiled */
  for (let i = 0; i < 100; i++){ const a = rnd(0, TAU), d = rnd(0, WORLD_R + 300); patches.push({x: Math.cos(a) * d, y: Math.sin(a) * d, r: rnd(180, 420), c: R() < .55 ? 'rgba(255,248,170,' : 'rgba(30,80,40,', a: rnd(.08, .16)}); }
  return {props, stones, patches, paths, camps, plaza: advPlaza()};
}
/* the plaza: round paving with a pink magic circle, drawn once */
/* a cherry-blossom outline: five round petals, each with the small notch at its tip */
function sakuraPath(g, r){
  g.beginPath();
  for (let i = 0; i < 5; i++){ const a = -Math.PI / 2 + i * TAU / 5, c = Math.cos(a), s = Math.sin(a), P = (u, v) => [(c * u - s * v) * r, (s * u + c * v) * r];
    const p0 = P(.1, 0), c1 = P(.3, -.44), c2 = P(.96, -.44), tl = P(1, -.13), nt = P(.85, 0), tr = P(1, .13), c3 = P(.96, .44), c4 = P(.3, .44);
    g.moveTo(...p0); g.bezierCurveTo(...c1, ...c2, ...tl); g.lineTo(...nt); g.lineTo(...tr); g.bezierCurveTo(...c3, ...c4, ...p0); g.closePath(); }
}
/* a little four-point twinkle */
function twinkle(g, x, y, r){ g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.closePath(); }
function advPlaza(){
  const r = 290, c = document.createElement('canvas'); c.width = r * 2 + 20; c.height = Math.ceil((r * 2 + 20) * AK); const g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2); g.scale(1, AK);
  const R = mulb(77);
  g.fillStyle = '#b8a99c'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  for (let ring = 0; ring < 6; ring++){ const r0 = 40 + ring * 42, r1 = r0 + 42, n = 8 + ring * 6;
    for (let i = 0; i < n; i++){ const a0 = i / n * TAU + ring * .3, a1 = (i + 1) / n * TAU + ring * .3, tone = 168 + R() * 36;
      g.fillStyle = `rgb(${tone + 14},${tone + 4},${tone - 8})`; g.beginPath(); g.arc(0, 0, r1 - 3, a0 + .012, a1 - .012); g.arc(0, 0, r0 + 3, a1 - .012, a0 + .012, true); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(0, 0, r1 - 5, a0 + .02, a1 - .02); g.arc(0, 0, r1 - 11, a1 - .02, a0 + .02, true); g.closePath(); g.fill(); } }
  g.fillStyle = '#c9bcae'; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(90,70,60,.55)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, r - 2, 0, TAU); g.stroke();
  /* the magic circle */
  g.strokeStyle = 'rgba(255,120,190,.85)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 196, 0, TAU); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 160, 0, TAU); g.stroke();
  sakuraPath(g, 148); g.fillStyle = 'rgba(255,186,222,.6)'; g.fill(); g.strokeStyle = 'rgba(255,110,185,.9)'; g.lineWidth = 4; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2.4; for (let i = 0; i < 5; i++){ const a = -Math.PI / 2 + i * TAU / 5; g.beginPath(); g.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); g.lineTo(Math.cos(a) * 104, Math.sin(a) * 104); g.stroke(); }
  g.fillStyle = 'rgba(255,212,110,.95)'; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill();
  for (let i = 0; i < 10; i++){ const a = i / 10 * TAU + .3; g.fillStyle = '#ffcf5a'; g.beginPath(); g.arc(Math.cos(a) * 34, Math.sin(a) * 34, 4.5, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(255,150,205,.9)'; for (let i = 0; i < 16; i++){ const a = i / 16 * TAU; g.save(); g.translate(Math.cos(a) * 178, Math.sin(a) * 178); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 9, 5.5, 0, 0, TAU); g.fill(); g.restore(); }
  /* petals on the stones */
  for (let i = 0; i < 40; i++){ const a = R() * TAU, d = Math.sqrt(R()) * r * .95; g.fillStyle = `rgba(255,${170 + R() * 40 | 0},${205 + R() * 30 | 0},.9)`; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 5, 3, R() * 3, 0, TAU); g.fill(); }
  return c;
}
function advMonsters(map){
  const R = mulb(hashStr('garden-monsters')), rnd = (a, b) => a + R() * (b - a), out = [];
  const kinds = ['slime', 'mush', 'bomb', 'slime', 'mush', 'slime', 'bomb', 'mush', 'slime'];
  map.camps.forEach((c, i) => {
    const sp = kinds[i % kinds.length], hx = c.x, hy = c.y, n = 2 + (R() * 3 | 0);
    for (let k = 0; k < n; k++){ const x = hx + rnd(-90, 90), y = hy + rnd(-90, 90);
      if (advBlocked(map, x, y, 30)) continue;
      out.push({sp, x, y, hx, hy, tx: x, ty: y, st: 'idle', wait: rnd(.2, 2.5), dir: R() < .5 ? 1 : -1, ph: R(), alertT: -9, seen: -99, hit: -9, hp: SPECIES[sp].hp, kx: 0, ky: 0, dead: 0, born: -9, pull: 0, shown: -9, stack: 0, stackT: -9}); }
  });
  return out;
}
function advBlocked(map, x, y, r){
  if (Math.hypot(x, y) > WORLD_R - r) return true;
  for (const p of map.props){ if (!p.col) continue; const dx = p.x - x, dy = (p.y - y) * 1.25; if (dx * dx + dy * dy < (p.r + r) * (p.r + r)) return true; }
  return false;
}

/* ---------- open / close ---------- */
function advOpen(){
  showJ('adv'); musicOff();
  ADV.cv = qs('#ja-cv'); ADV.g = ADV.cv.getContext('2d');
  qs('#ja-load').hidden = false;
  advLoad().then(() => {
    if (!qs('#ja') || qs('#ja').hidden) return;
    qs('#ja-load').hidden = true;
    ADV.map = ADV.map || advMap(); ADV.mons = advMonsters(ADV.map);
    ADV.hero = {x: 0, y: 40, ax: 0, ay: 1, dir: 1, moving: false, mag: 0, cast: -9, charge: null, hp: 1, tgt: null};
    ADV.cam = {x: 0, y: 40}; ADV.fx = []; ADV.storms = []; ADV.strikes = []; ADV.balls = []; ADV.rings = []; ADV.nums = []; ADV.mark = null; ADV.tap.id = null; ADV.meteors = []; ADV.fields = []; ADV.aim = null; ADV.ts = 1; ADV.dark = 0; ADV.spin = null; ADV.hold0 = null; advJoyRest();
    ADV.b2cd = [0, 0, 0]; ADV.bch = 3; ADV.brech = []; ADV.beacons = []; ADV.stars = []; ADV.barrage = null; ADV.ult = null; ADV.boss = null; ADV.stage = 1; ADV.kills = 0; ADV.need = advNeed(1);
    ADV.book = 0; advBookSet(1); advBossUI(); qs('#ja-cut-img').src = 'img/adv_sakura_cut.webp';
    ADV.sk = [0, 0, 0, 0]; ADV.skMax = SKCD.slice(); ADV.t = 0; ADV.last = performance.now();
    ADV.parts = []; ADV.decals = []; ADV.flashes = []; ADV.stop = 0; ADV.trauma = 0; ADV.zp = 0; ADV.zpHold = 0; ADV.flies = []; for (let i = 0; i < 8; i++) ADV.flies.push(advFly(true));
    for (let i = 0; i < 40; i++){ const a = Math.random() * TAU, r = 60 + Math.random() * 520; advPart('petal', Math.cos(a) * r, 40 + Math.sin(a) * r * .8, 0, 0, 0, 0, {rest: true, restT: -Math.random() * 4, stay: 7 + Math.random() * 6}); }
    qs('#ja-pic').src = portrait('sakura'); advResize(); ADV.on = true; [0, 1, 2, 3].forEach(advSkUI);
    cancelAnimationFrame(ADV.raf); const loop = (now) => { if (!ADV.on) return; ADV.raf = requestAnimationFrame(loop); advFrame(now); }; ADV.raf = requestAnimationFrame(loop);
    advBanner('Hero Adventure', 'Sakura Garden');
    music('level');
  });
}
function advClose(){ ADV.on = false; cancelAnimationFrame(ADV.raf); ADV.tap.id = null; advAimCancel(); advJoyRest(); if (ADV.hero){ ADV.hero.charge = null; ADV.hero.tgt = null; } qs('#ja-sk1').classList.remove('charging', 'full'); musicOff(); showHome(true); }
function advResize(){
  const r = qs('#ja').getBoundingClientRect(); ADV.W = r.width; ADV.H = r.height; ADV.dpr = Math.min(2, devicePixelRatio || 1);
  ADV.cv.width = Math.round(ADV.W * ADV.dpr); ADV.cv.height = Math.round(ADV.H * ADV.dpr);
  ADV.z = Math.max(.32, Math.min(.7, Math.min(ADV.W, ADV.H * .6) / 1050));
  const v = ADV.vig = document.createElement('canvas'); v.width = 256; v.height = 256; const g = v.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 60, 128, 128, 182); gr.addColorStop(0, 'rgba(20,0,50,0)'); gr.addColorStop(1, 'rgba(20,0,50,.42)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
}
/* little flowers for the trails, drawn once */
function advFlowers(){
  return [['#ff8fc8', '#ffd1e8'], ['#ffffff', '#ffe6f2'], ['#ffd34d', '#fff2b8'], ['#ff6fae', '#ffc2de']].map(([c1, c2]) => {
    const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d'); g.translate(24, 24);
    for (let q = 0; q < 5; q++){ g.save(); g.rotate(q * TAU / 5); const gr = g.createRadialGradient(0, -9, 1, 0, -9, 10); gr.addColorStop(0, c2); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -10, 7, 10, 0, 0, TAU); g.fill(); g.restore(); }
    g.fillStyle = '#ffc93a'; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(-1.5, -1.5, 2, 0, TAU); g.fill();
    return c; }).concat([(() => { const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d'); g.translate(24, 24); g.rotate(-.6);
    const gr = g.createLinearGradient(0, -16, 0, 16); gr.addColorStop(0, '#a6ec7c'); gr.addColorStop(1, '#3c9a3c'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(13, 0, 0, 18); g.quadraticCurveTo(-13, 0, 0, -18); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -14); g.lineTo(0, 14); g.stroke(); return c; })()]);
}

/* ---------- simulation ---------- */
function advFrame(now){
  const rdt = Math.min(.05, (now - ADV.last) / 1000); ADV.last = now; ADV.rt += rdt;
  const cut = ADV.ult && ADV.ult.phase === 'cut';
  ADV.ts += ((ADV.aim ? .2 : cut ? .12 : 1) - ADV.ts) * Math.min(1, rdt * (cut ? 14 : 9));
  ADV.dark += ((ADV.aim ? 1 : cut ? .4 : 0) - ADV.dark) * Math.min(1, rdt * 8);
  ADV.trauma = Math.max(0, ADV.trauma - rdt * 1.6); ADV.zp += (Math.max(ADV.zpHold, 0) - ADV.zp) * Math.min(1, rdt * (ADV.zp > ADV.zpHold ? 7 : 3)); ADV.zpHold = 0;
  const dt = ADV.rt < ADV.stop ? 0 : rdt * ADV.ts * (ADV.tm || 1); ADV.t += dt;
  advStep(dt); advDraw();
}
function advStep(dt){
  const h = ADV.hero, t = ADV.t;
  const K = ADV.keys; let ux = 0, uy = 0, sp = 0, step = 0;
  if (K.left || K.right || K.up || K.down){ ux = (K.right ? 1 : 0) - (K.left ? 1 : 0); uy = (K.down ? 1 : 0) - (K.up ? 1 : 0); const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; sp = WALK; step = sp * dt; h.tgt = null; if (ADV.mark && !ADV.mark.end) ADV.mark.end = t; }
  else if (ADV.joy.on && Math.hypot(ADV.joy.dx, ADV.joy.dy) > .12){ const J = ADV.joy, l = Math.hypot(J.dx, J.dy); ux = J.dx / l; uy = J.dy / l; sp = WALK * Math.min(1, l); step = sp * dt; h.tgt = null; if (ADV.mark && !ADV.mark.end) ADV.mark.end = t; }
  else if (h.tgt){ const dx = h.tgt.x - h.x, dy = h.tgt.y - h.y, d = Math.hypot(dx, dy);
    if (d < 4){ h.tgt = null; if (ADV.mark && !ADV.mark.end) ADV.mark.end = t; }
    else { ux = dx / d; uy = dy / d; sp = Math.min(WALK, 70 + d * 3.4); step = Math.min(d, sp * dt); } }
  if (h.charge){ sp *= .45; step *= .45; }
  if (ADV.spin || (ADV.barrage && t - ADV.barrage.t0 < ADV.barrage.charge)){ sp = 0; step = 0; }
  h.mag += (sp / WALK - h.mag) * Math.min(1, dt * 8);
  if (step > 0){
    let nx = h.x + ux * step, ny = h.y + uy * step; const rr = Math.hypot(nx, ny), lim = WORLD_R - 40;
    if (rr > lim){ nx *= lim / rr; ny *= lim / rr; }
    h.x = nx; h.y = ny; h.ax = ux; h.ay = uy; if (Math.abs(ux) > .2) h.dir = ux > 0 ? 1 : -1; h.moving = true;
    if (Math.random() < dt * 14) ADV.fx.push({k: 'spark', x: h.x - ux * 26 + (Math.random() - .5) * 20, y: h.y - uy * 10, vx: -ux * 30, vy: -20 - Math.random() * 30, col: 'pink', t0: t, d: .6, s: 6 + Math.random() * 5, hz: 40});
  } else h.moving = false;
  ADV.cam.x += (h.x - ADV.cam.x) * Math.min(1, dt * 6); ADV.cam.y += (h.y - ADV.cam.y) * Math.min(1, dt * 6);
  for (let k = 0; k < 4; k++) if (ADV.sk[k] > 0){ ADV.sk[k] = Math.max(0, ADV.sk[k] - dt); advSkUI(k); }
  if (h.charge){ const k = Math.min(1, (t - h.charge.t0) / 1.2); qs('#ja-sk1').style.setProperty('--ch', (k * 360).toFixed(1) + 'deg'); ADV.zpHold = Math.max(ADV.zpHold, .025 * k);
    if (Math.random() < dt * (14 + 26 * k)){ const w = advWand(), a = Math.random() * TAU, r = 70 + Math.random() * 60; ADV.fx.push({k: 'suck', x: w.x, y: w.y, hz: w.hz, a, r, t0: t, d: .32}); }
    if (k >= 1 && !h.charge.full){ h.charge.full = true; qs('#ja-sk1').classList.add('full'); const w = advWand(); ADV.fx.push({k: 'ring', x: w.x, y: w.y, hz: w.hz, t0: t, d: .35, r: 70}); advBuzz(20); aInit(); snd('star', 2); } }
  advStorms(dt); advBalls(dt); advRings(dt); advMeteors(dt); advSpinStep(dt); advHoldStep(); advB2Step(dt);
  /* monsters */
  for (const m of ADV.mons){
    const S = SPECIES[m.sp];
    if (m.boss){ if (!m.dead) advBossStep(m, dt); continue; }
    if (!m.dead && (m.hz > 0 || m.vz)){ m.vz -= 1600 * dt; m.hz = Math.max(0, (m.hz || 0) + m.vz * dt); if (!m.hz && m.vz < 0){ advDust(m.x, m.y, S.h * .5); m.vz = m.vz < -320 ? -m.vz * .26 : 0; } }
    if (m.dead){ if (m.minion) continue; if (t > m.respawn){ const a = Math.random() * TAU, r = 30 + Math.random() * 90; m.x = m.hx + Math.cos(a) * r; m.y = m.hy + Math.sin(a) * r; if (!advBlocked(ADV.map, m.x, m.y, 28)){ m.dead = 0; m.hp = S.hp; m.born = t; m.st = 'idle'; m.wait = 1; m.pull = 0; } } continue; }
    if (m.kx || m.ky){ const nx = m.x + m.kx * dt, ny = m.y + m.ky * dt; if (!advBlocked(ADV.map, nx, ny, 24)){ m.x = nx; m.y = ny; } m.kx *= Math.pow(.02, dt); m.ky *= Math.pow(.02, dt); if (Math.abs(m.kx) + Math.abs(m.ky) < 4) m.kx = m.ky = 0; }
    const dx = h.x - m.x, dy = h.y - m.y, d = Math.hypot(dx, dy) || 1;
    if (m.hz > 0){ m.moving = false; continue; }
    if (m.pull){ /* caught by the flowers: dragged to Sakura */
      if (d > 118 && t - m.pull < 2.6){ const st = Math.min(d - 118, 430 * dt); m.x += dx / d * st; m.y += dy / d * st; m.dir = dx > 0 ? 1 : -1; m.moving = true; m.ph += dt * 6; continue; }
      m.pull = 0; m.st = 'watch';
    }
    if (d < 250 && t - m.seen > 7){ m.seen = t; m.alertT = t; }
    let tx = m.tx, ty = m.ty, speed = S.spd, moving = false;
    if (d < 92){ tx = m.x - dx / d * 120; ty = m.y - dy / d * 120; speed = S.spd * 1.7; m.st = 'flee'; }
    else if (d < 250){ m.dir = dx > 0 ? 1 : -1; if (d > 165){ tx = h.x - dx / d * 150; ty = h.y - dy / d * 150; m.st = 'near'; } else { m.st = 'watch'; tx = m.x; ty = m.y; } }
    else if (m.st !== 'idle' && m.st !== 'walk'){ m.st = 'idle'; m.wait = .6 + Math.random() * 1.5; tx = m.x; ty = m.y; }
    if (m.st === 'idle'){ m.wait -= dt; if (m.wait <= 0){ const a = Math.random() * TAU, r = 40 + Math.random() * 150; m.tx = m.hx + Math.cos(a) * r; m.ty = m.hy + Math.sin(a) * r; m.st = 'walk'; } tx = m.x; ty = m.y; }
    if (m.st === 'walk'){ tx = m.tx; ty = m.ty; }
    const ex = tx - m.x, ey = ty - m.y, el = Math.hypot(ex, ey);
    if (el > 6){
      const st = Math.min(el, speed * dt), nx = m.x + ex / el * st, ny = m.y + ey / el * st;
      if (!advBlocked(ADV.map, nx, ny, 24)){ m.x = nx; m.y = ny; moving = true; m.dir = m.st === 'near' || m.st === 'watch' ? (dx > 0 ? 1 : -1) : ex > 0 ? 1 : -1; }
      else if (m.st === 'walk'){ m.st = 'idle'; m.wait = .4 + Math.random(); }
    } else if (m.st === 'walk'){ m.st = 'idle'; m.wait = 1 + Math.random() * 2.5; }
    m.moving = moving; if (moving) m.ph += dt * (S.hop ? 2.4 : 3.4);
  }
  if (ADV.mons.some(m => m.gone)) ADV.mons = ADV.mons.filter(m => !m.gone);
  const rr = m => SPECIES[m.sp].boss ? SPECIES[m.sp].rad : SPECIES[m.sp].h * .4;
  for (let i = 0; i < ADV.mons.length; i++){ const a = ADV.mons[i]; if (a.dead) continue;
    for (let j = i + 1; j < ADV.mons.length; j++){ const b = ADV.mons[j]; if (b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), need = rr(a) + rr(b);
      if (d < need && d > .01){ const push = (need - d) * .5 * Math.min(1, dt * 10), ux = dx / d, uy = dy / d, ka = a.boss ? 0 : b.boss ? 2 : 1, kb = b.boss ? 0 : a.boss ? 2 : 1;
        if (ka && !advBlocked(ADV.map, a.x - ux * push * ka, a.y - uy * push * ka, 24)){ a.x -= ux * push * ka; a.y -= uy * push * ka; }
        if (kb && !advBlocked(ADV.map, b.x + ux * push * kb, b.y + uy * push * kb, 24)){ b.x += ux * push * kb; b.y += uy * push * kb; } } } }
  advLife(dt);
  for (let i = ADV.fx.length - 1; i >= 0; i--) if (t - ADV.fx[i].t0 > ADV.fx[i].d) ADV.fx.splice(i, 1);
  for (let i = ADV.nums.length - 1; i >= 0; i--) if (t - ADV.nums[i].t0 > 1.1) ADV.nums.splice(i, 1);
}
/* ---------- hits, damage numbers, defeat ---------- */
function advDamage(m, dmg, fx, fy, push){
  if (m.dead) return; const t = ADV.t, S = SPECIES[m.sp], crit = Math.random() < .15;
  const v = Math.max(1, Math.round(dmg * (crit ? 1.7 : 1) * (.88 + Math.random() * .24)));
  m.hp -= v; m.hit = t; m.shown = t; if (!m.pull) { m.seen = t; m.st = 'watch'; }
  if (!m.boss){ const dx = m.x - fx, dy = m.y - fy, d = Math.hypot(dx, dy) || 1; m.kx += dx / d * (push || 120); m.ky += dy / d * (push || 120); if ((push || 0) >= 150 && !(m.hz > 20)) m.vz = Math.min(560, 160 + push * 1.3); }
  if (t - m.stackT > .55) m.stack = 0; m.stackT = t;
  ADV.nums.push({x: m.x + (Math.random() - .5) * 14, y: m.y, h: S.h, v, crit, t0: t, row: m.stack++, dx: (Math.random() - .5) * 18});
  if (t - (m.hfx || -9) > .07){ m.hfx = t; ADV.fx.push({k: 'hitfx', x: m.x, y: m.y, hz: (m.hz || 0) + S.h * .45, t0: t, d: crit ? .2 : .13, rot: Math.random() * 6, s: crit ? 1.5 : 1, crit}); }
  if (crit && !m.boss) advShakeAdd(.03);
  if (m.boss){ advBossUI(); if (m.hp <= 0) advBossDie(m); return; }
  if (m.hp <= 0){ m.dead = t; m.respawn = t + 7 + Math.random() * 3; m.pull = 0; if (m.minion) m.gone = true; advKill(m);
    for (let i = 0; i < 18; i++){ const a = Math.random() * TAU, sp = 60 + Math.random() * 160; ADV.fx.push({k: 'spark', x: m.x, y: m.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6 - 60, col: i % 3 ? S.col : 'w', t0: t, d: .55 + Math.random() * .35, s: 10 + Math.random() * 12, hz: S.h * .45}); }
    ADV.fx.push({k: 'poof', x: m.x, y: m.y, sp: m.sp, dir: m.dir, t0: t, d: .45}); advImpact(m.x, m.y, .3, {decal: 'splat', d: 4});
    aInit(); snd('pop', 6); snd('combo', 4); }
}
function advHitArea(x, y, r, dmg, push, once){
  let n = 0; for (const m of ADV.mons){ if (m.dead || (once && once.has(m))) continue; if (Math.hypot(m.x - x, (m.y - y) * 1.15) < r + advRad(m)){ advDamage(m, dmg, x, y, push); if (once) once.add(m); n++; } } return n;
}

/* a natural lightning path between two points (midpoint displacement) */
function boltPts(R, x0, y0, x1, y1, depth, rough){
  let pts = [[x0, y0], [x1, y1]];
  for (let d = 0; d < depth; d++){ const out = [pts[0]];
    for (let i = 1; i < pts.length; i++){ const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, o = (R() - .5) * l * rough;
      out.push([(ax + bx) / 2 - dy / l * o, (ay + by) / 2 + dx / l * o], [bx, by]); }
    pts = out; }
  return pts;
}
/* light, not paint: a soft pink haze, a hot pink body, a pale inner line and a white-hot core */
function advStrokeBolt(g, pts, z, al, w, grad){
  if (al <= 0) return;
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  const C = (rgb, a) => grad ? grad(rgb, a) : `rgba(${rgb},${a})`;
  g.strokeStyle = C('255,79,184', .2 * al); g.lineWidth = 20 * z * w + 2; g.stroke();
  g.strokeStyle = C('255,79,184', .36 * al); g.lineWidth = 9 * z * w + 1; g.stroke();
  g.strokeStyle = C('255,96,190', al); g.lineWidth = 4.2 * z * w + .7; g.stroke();
  g.strokeStyle = C('255,226,243', al); g.lineWidth = 1.7 * z * w + .4; g.stroke();
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = C('255,255,255', .9 * al); g.lineWidth = .9 * z * w + .3; g.stroke();
  g.restore();
}
/* ---------- skill 1, held: she spins in place; lightning arms whirl out of her and a ring of lightning grows ---------- */
const SPIN_HOLD = .3, SPIN_CD = 6.5, SPIN_REV = 2.2, SPIN_ARMS = 5;
function advHoldStep(){
  const H0 = ADV.hold0; if (!H0 || H0.fired) return;
  const k = Math.min(1, (ADV.rt - H0.t0) / SPIN_HOLD); qs('#ja-sk0').style.setProperty('--ch', (k * 360).toFixed(1) + 'deg');
  if (k >= 1){ H0.fired = true; advSpin(); }
}
function advSpin(){
  const h = ADV.hero, t = ADV.t; if (!ADV.on || ADV.sk[0] > 0 || ADV.spin) return;
  advAimCancel();
  ADV.spin = {t0: t, d: 1.6, R: 0, hit: new Set(), arm: new Map(), next: t + .1, seed: (Math.random() * 1e6) | 0};
  h.tgt = null; if (ADV.mark && !ADV.mark.end) ADV.mark.end = t;
  ADV.sk[0] = ADV.skMax[0] = SPIN_CD; advSkUI(0); h.cast = t;
  const b = qs('#ja-sk0'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
  advCastFx('#ff6fc4'); ADV.fx.push({k: 'shock', x: h.x, y: h.y, r: 300, t0: t, d: .45}); ADV.flashes.push({x: h.x, y: h.y, r: 260, t0: t, d: .4});
  advShakeAdd(.3); advPunch(.045); advBuzz(30); aInit(); snd('ult');
}
function advSpinStep(dt){
  const S = ADV.spin; if (!S) return; const t = ADV.t, h = ADV.hero, age = t - S.t0, u = Math.min(1, age / 1.3);
  S.R = 40 + 520 * (1 - Math.pow(1 - u, 2.4));
  const rot = age * TAU * SPIN_REV;
  for (const m of ADV.mons){ if (m.dead) continue; const dx = m.x - h.x, dy = m.y - h.y, d = Math.hypot(dx, dy);
    const mr = advRad(m);
    if (!S.hit.has(m) && d - mr <= S.R + 20){ if (!S.hit.size){ advStopFor(.04); advShakeAdd(.15); } S.hit.add(m); advDamage(m, 70 + Math.random() * 25, h.x, h.y, 260); continue; }
    if (d - mr > S.R) continue;
    const ang = Math.atan2(dy, dx);
    for (let i = 0; i < SPIN_ARMS; i++){ let da = ang - (rot + i * TAU / SPIN_ARMS - d / 240); da = ((da % TAU) + TAU) % TAU; if (da > Math.PI) da -= TAU;
      if (Math.abs(da) * d < 36 + mr){ if (t - (S.arm.get(m) || -9) > .3){ S.arm.set(m, t); advDamage(m, 18 + Math.random() * 8, h.x, h.y, 60); } break; } } }
  if (Math.random() < dt * 40){ const a = Math.random() * TAU, rr = S.R * (.3 + Math.random() * .7); ADV.fx.push({k: 'spark', x: h.x + Math.cos(a) * rr, y: h.y + Math.sin(a) * rr, vx: Math.cos(a) * 80, vy: -40, col: Math.random() < .6 ? 'pink' : 'w', t0: t, d: .35, s: 10 + Math.random() * 8, hz: 8}); }
  advGust(h.x, h.y, S.R + 30, 90, S.R - 60);
  if (t >= S.next){ S.next += .25; aInit(); snd('atk_bolt'); }
  if (age > S.d){ ADV.spin = null; ADV.fx.push({k: 'shock', x: h.x, y: h.y, r: 200, t0: t, d: .35}); }
}
/* the arms start at her body and curl outward along the ground */
function advSpinArm(R, X0, Y0, SX, SY, h, z, a, rad){
  const c1 = [SX(h.x + Math.cos(a + .55) * rad * .33), SY(h.y + Math.sin(a + .55) * rad * .33)], c2 = [SX(h.x + Math.cos(a + .25) * rad * .66), SY(h.y + Math.sin(a + .25) * rad * .66)], e = [SX(h.x + Math.cos(a) * rad), SY(h.y + Math.sin(a) * rad)];
  return boltPts(R, X0, Y0, ...c1, 2, .4).concat(boltPts(R, ...c1, ...c2, 2, .4).slice(1), boltPts(R, ...c2, ...e, 2, .4).slice(1));
}
function advDrawSpinGround(g, SX, SY, z, t){
  const S = ADV.spin; if (!S) return; const h = ADV.hero, age = t - S.t0, fade = Math.min(1, age / .12) * Math.min(1, (S.d - age) / .35 + .0001), X = SX(h.x), Y = SY(h.y);
  if (fade <= 0) return;
  g.save(); g.translate(X, Y); g.scale(1, AK);
  const r0 = 150 * z, gd = g.createRadialGradient(0, 0, 0, 0, 0, r0); gd.addColorStop(0, `rgba(255,190,230,${.55 * fade})`); gd.addColorStop(1, 'rgba(255,120,200,0)'); g.fillStyle = gd; g.beginPath(); g.arc(0, 0, r0, 0, TAU); g.fill();
  g.save(); g.rotate(age * TAU * SPIN_REV * .5); g.strokeStyle = `rgba(255,255,255,${.6 * fade})`; g.lineWidth = 2.4 * z + .5;
  for (let q = 0; q < 3; q++){ g.beginPath(); g.arc(0, 0, (60 + q * 28) * z, q * 2.1, q * 2.1 + 1.8); g.stroke(); } g.restore();
  const R = S.R * z, ra = fade * Math.max(.25, 1 - age / 1.6);
  g.strokeStyle = `rgba(255,170,220,${.42 * ra})`; g.lineWidth = 44 * z; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
  g.strokeStyle = `rgba(255,255,255,${.85 * ra})`; g.lineWidth = 2.6 * z + 1; g.stroke();
  g.restore();
}
function advDrawSpinAir(g, SX, SY, z, t){
  const S = ADV.spin; if (!S) return; const h = ADV.hero, age = t - S.t0, fade = Math.min(1, age / .1) * Math.min(1, (S.d - age) / .35 + .0001); if (fade <= 0) return;
  const rot = age * TAU * SPIN_REV, X0 = SX(h.x), Y0 = SY(h.y) - (advFloat() + 14 + HERO_H * .42) * z, rad = S.R, Rf = mulb((S.seed + Math.floor(age / .035) * 7919) | 0);
  /* the arms and their fading trail */
  for (let i = 0; i < SPIN_ARMS; i++){ const a = rot + i * TAU / SPIN_ARMS;
    for (const [lag, al] of [[.45, .16], [.22, .36], [0, 1]]) advStrokeBolt(g, advSpinArm(Rf, X0, Y0, SX, SY, h, z, a - lag, rad), z, fade * al * (.75 + .25 * Rf()), al === 1 ? .95 : .55); }
  /* the growing ring is made of lightning */
  const N = 20, ra = fade * Math.max(.3, 1 - age / 1.6);
  for (let q = 0; q < N; q++){ const a0 = q / N * TAU + rot * .15, a1 = a0 + TAU / N * (.7 + .3 * Rf()), j = 14;
    advStrokeBolt(g, boltPts(Rf, SX(h.x + Math.cos(a0) * rad), SY(h.y + Math.sin(a0) * rad), SX(h.x + Math.cos(a1) * (rad + (Rf() - .5) * j)), SY(h.y + Math.sin(a1) * (rad + (Rf() - .5) * j)), 2, .5), z, ra * (.6 + .4 * Rf()), .65); }
  /* soft light behind her, then Sakura herself on top so you see her turning */
  g.save(); const r = 60 * z, gl = g.createRadialGradient(X0, Y0, 0, X0, Y0, r); gl.addColorStop(0, `rgba(255,214,240,${.45 * fade})`); gl.addColorStop(1, 'rgba(255,120,200,0)'); g.fillStyle = gl; g.beginPath(); g.arc(X0, Y0, r, 0, TAU); g.fill(); g.restore();
  advHero(g, SX, SY, z, t, true);
}
/* ---------- skill 1: a pink circle where lightning rains down ---------- */
function advStorm(){
  const h = ADV.hero, t = ADV.t, cx = h.x + h.ax * 210, cy = h.y + h.ay * 210;
  ADV.storms.push({x: cx, y: cy, r: 190, t0: t, d: 1.5, next: t + .22, n: 0, max: 26, seed: (Math.random() * 1e6) | 0});
  h.cast = t; advCastFx('#ff6fc4'); const w = advWand(); ADV.fx.push({k: 'upbolt', x: w.x, y: w.y, hz: w.hz, t0: t, d: .28, seed: (Math.random() * 1e6) | 0});
  advShakeAdd(.12); advBuzz(14); aInit(); snd('special');
}
function advStorms(dt){
  const t = ADV.t;
  for (let i = ADV.storms.length - 1; i >= 0; i--){ const s = ADV.storms[i];
    while (t >= s.next && s.n < s.max){ s.n++; s.next += .035 + Math.random() * .05;
      const a = Math.random() * TAU, rr = s.r * Math.sqrt(Math.random()) * (Math.random() < .25 ? 1.22 : .95);
      const fin = s.n === s.max; ADV.strikes.push({x: fin ? s.x : s.x + Math.cos(a) * rr, y: fin ? s.y : s.y + Math.sin(a) * rr, t0: t + (fin ? .12 : 0), life: fin ? .42 : .19 + Math.random() * .09, seed: (Math.random() * 1e6) | 0, sx: fin ? 0 : (Math.random() - .5) * 110, hit: false, st: s, snd: s.n % 3 === 1, big: fin}); }
    if (t > s.t0 + s.d + .4) ADV.storms.splice(i, 1); }
  for (let i = ADV.strikes.length - 1; i >= 0; i--){ const k = ADV.strikes[i];
    if (!k.hit && t - k.t0 > .04){ k.hit = true;
      if (k.big){ advHitArea(k.x, k.y, 150, 70 + Math.random() * 20, 230); advImpact(k.x, k.y, .9, {d: 5}); advShakeAdd(.42); advPunch(.035); advStopFor(.06); advBuzz(40); ADV.fx.push({k: 'shock', x: k.x, y: k.y, r: 260, t0: t, d: .5}); aInit(); snd('ult_hit'); snd('boom'); }
      else { advHitArea(k.x, k.y, 80, 30 + Math.random() * 16, 90); advImpact(k.x, k.y, .2, {d: 2.6}); advShakeAdd(.035); }
      for (let q = 0; q < 6; q++){ const b = Math.random() * TAU, v = 60 + Math.random() * 120; ADV.fx.push({k: 'spark', x: k.x, y: k.y, vx: Math.cos(b) * v, vy: Math.sin(b) * v * .5 - 60, col: q % 2 ? 'pink' : 'w', t0: t, d: .28 + Math.random() * .25, s: 8 + Math.random() * 8, hz: 4}); }
      if (k.snd){ aInit(); snd('atk_bolt'); } }
    if (t - k.t0 > k.life) ADV.strikes.splice(i, 1); }
}

/* ---------- skill 2: the pink plasma orb — tap for a small one, hold to charge a big one ---------- */
function advChargeStart(){
  const h = ADV.hero; if (!ADV.on || ADV.sk[1] > 0 || h.charge) return;
  advAimCancel();
  h.charge = {t0: ADV.t, full: false}; const b = qs('#ja-sk1'); b.classList.add('charging'); b.style.setProperty('--ch', '0deg');
}
function advChargeEnd(){
  const h = ADV.hero; if (!h || !h.charge) return;
  const t = ADV.t, held = t - h.charge.t0, k = Math.min(1, held / 1.2); h.charge = null;
  const b = qs('#ja-sk1'); b.classList.remove('charging', 'full'); b.style.setProperty('--ch', '0deg');
  const w = advWand(), big = held > .22, rng = advRange(h.ax, h.ay);
  ADV.balls.push({x: w.x, y: w.y, vx: h.ax * (big ? 480 : 700), vy: h.ay * (big ? 480 : 700), r: big ? 24 + 30 * k : 13, dmg: big ? 50 + 120 * k : 26, big, k: big ? k : 0, dist: 0, max: rng, t0: t, hz: w.hz});
  ADV.sk[1] = ADV.skMax[1] = big ? 1.1 : SKCD[1]; advSkUI(1); h.cast = t;
  /* recoil: she is pushed back a little, a flash leaves the wand */
  const kb = big ? 14 + 16 * k : 6, nx = h.x - h.ax * kb, ny = h.y - h.ay * kb; if (Math.hypot(nx, ny) < WORLD_R - 40){ h.x = nx; h.y = ny; }
  ADV.fx.push({k: 'muzzle', x: w.x, y: w.y, hz: w.hz, a: Math.atan2(h.ay * AK, h.ax), t0: t, d: big ? .18 : .12, s: big ? 1 + k : .6});
  advShakeAdd(big ? .14 + .14 * k : .05); advPunch(big ? .02 + .02 * k : 0); advBuzz(big ? 22 : 10);
  aInit(); snd(big ? 'atk_bolt' : 'atk_magic'); if (big && k > .9) snd('special');
}
function advBalls(dt){
  const t = ADV.t;
  for (let i = ADV.balls.length - 1; i >= 0; i--){ const b = ADV.balls[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.dist += Math.hypot(b.vx, b.vy) * dt;
    if (Math.random() < dt * (b.big ? 40 : 22)) ADV.fx.push({k: 'spark', x: b.x, y: b.y, vx: (Math.random() - .5) * 40, vy: (Math.random() - .5) * 40, col: 'pink', t0: t, d: .35, s: b.r * .8, hz: b.hz});
    let end = b.dist > b.max || Math.hypot(b.x, b.y) > WORLD_R + 60, first = null;
    for (const m of ADV.mons){ if (m.dead) continue; if (Math.hypot(m.x - b.x, (m.y - b.y) * 1.15) < b.r + 30 + advRad(m)){ first = m; end = true; break; } }
    if (!end) continue;
    ADV.balls.splice(i, 1);
    const R = b.big ? 100 + 90 * b.k : 40, fx = b.x - b.vx * .04, fy = b.y - b.vy * .04;
    if (first) advDamage(first, b.dmg, fx, fy, b.big ? 230 : 150);
    if (first && !b.big) advStopFor(.022);
    advImpact(b.x, b.y, b.big ? .5 + .5 * b.k : .22, {nodecal: !b.big}); if (b.big){ advStopFor(.05 + .03 * b.k); advShakeAdd(.25 + .25 * b.k); advPunch(.02 + .025 * b.k); advBuzz(30); }
    if (b.big) advHitArea(b.x, b.y, R, 35 + 70 * b.k, 200, new Set(first ? [first] : []));
    ADV.fx.push({k: 'boom', x: b.x, y: b.y, r: R, t0: t, d: b.big ? .6 : .35, hz: b.hz, big: b.big});
    for (let q = 0; q < (b.big ? 26 : 9); q++){ const a = Math.random() * TAU, v = 60 + Math.random() * (b.big ? 240 : 120); ADV.fx.push({k: 'spark', x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, col: q % 3 ? 'pink' : 'w', t0: t, d: .4 + Math.random() * .3, s: 9 + Math.random() * 10, hz: b.hz}); }
    aInit(); snd(b.big ? 'ult_hit' : 'hit');
  }
}
/* how far a shot can go before it leaves the screen */
function advRange(ax, ay){
  const z = ADV.z, ex = ADV.W / 2 / z, ey = ay > 0 ? ADV.H * (1 - CAM_Y) / (z * AK) : ADV.H * CAM_Y / (z * AK);
  const d = Math.min(Math.abs(ax) > .01 ? ex / Math.abs(ax) : 1e9, Math.abs(ay) > .01 ? ey / Math.abs(ay) : 1e9) * .82;
  return Math.max(240, Math.min(900, d));
}
/* where the wand is, for the orb (world x/y on the ground, plus a height) */
function advWand(){
  const h = ADV.hero, [view, flip] = advView(h.ax, h.ay), R = ADV_SAK[view], hh = HERO_H * R[3] / ADV_SAK.front[3], w = hh * R[2] / R[3], f = SAK_WAND[view];
  const fx = flip ? 1 - f[0] : f[0];
  return {x: h.x + (fx - .5) * w, y: h.y + 2, hz: advFloat() + (1 - f[1]) * hh};
}
function advFloat(){ return 10 + Math.sin(ADV.t * 2.1) * 6; }

/* ---------- skill 3: flower trails run out across the meadow, hit monsters and pull them to Sakura ---------- */
function advBloom(){
  const h = ADV.hero, t = ADV.t;
  ADV.rings.push({x: h.x, y: h.y, t0: t, R: 0, last: 0, max: 1000, dur: 1.35, pts: [], hit: new Set(), first: false});
  h.cast = t; advCastFx('#7be07a');
  for (let i = 0; i < 22; i++){ const a = Math.random() * TAU, v = 120 + Math.random() * 200; advPart(i % 4 ? 'petal' : 'leaf', h.x, h.y, 40, Math.cos(a) * v, Math.sin(a) * v * .8, 160 + Math.random() * 200); }
  ADV.fx.push({k: 'shock', x: h.x, y: h.y, r: 220, t0: t, d: .4}); advShakeAdd(.12); advPunch(.02); advBuzz(14); aInit(); snd('special');
}
function advRings(dt){
  const t = ADV.t;
  for (let i = ADV.rings.length - 1; i >= 0; i--){ const rg = ADV.rings[i], u = Math.min(1, (t - rg.t0) / rg.dur);
    rg.R = rg.max * (1 - Math.pow(1 - u, 2.2));
    for (let rr = Math.floor(rg.last / 48) * 48 + 48; rr <= rg.R; rr += 48){
      const n = Math.max(8, Math.floor(TAU * rr / 52));
      for (let q = 0; q < n; q++){ const a = (q + Math.random() * .8) / n * TAU, o = rr + (Math.random() - .5) * 34, x = rg.x + Math.cos(a) * o, y = rg.y + Math.sin(a) * o;
        if (Math.hypot(x, y) > WORLD_R + 30) continue;
        rg.pts.push({x, y, t0: t + Math.random() * .07, f: Math.random() < .15 ? 4 : (Math.random() * 4) | 0, rot: Math.random() * 6, s: .7 + Math.random() * .6}); }
      rg.last = rr; }
    let caught = 0;
    for (const m of ADV.mons){ if (m.dead || rg.hit.has(m)) continue; if (Math.hypot(m.x - rg.x, m.y - rg.y) <= rg.R + 24 + advRad(m)){ rg.hit.add(m); advDamage(m, 22, rg.x, rg.y, 30); if (!m.dead && !m.boss){ m.pull = t; m.kx = m.ky = 0; caught++; } } }
    if (caught){ aInit(); snd('pop', 9); if (!rg.first){ rg.first = true; advStopFor(.03); advShakeAdd(.08); } }
    if (u < 1) advGust(rg.x, rg.y, rg.R + 30, 70, rg.R - 70);
    if (u < 1) for (let q = 0; q < 4; q++){ const a = Math.random() * TAU; ADV.fx.push({k: 'petal', x: rg.x + Math.cos(a) * rg.R, y: rg.y + Math.sin(a) * rg.R, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, t0: t, d: .8, rot: Math.random() * 6}); }
    if (rg.pts.length > 300 && Math.random() < .1) rg.pts = rg.pts.filter(p => t - p.t0 < 1.7);
    if (t - rg.t0 > rg.dur + 1.8) ADV.rings.splice(i, 1);
  }
}
function advSkill(k){
  if (!ADV.on || ADV.sk[k] > 0) return;
  advAimCancel();
  if (k === 0) advStorm(); else if (k === 2) advBloom();
  ADV.sk[k] = ADV.skMax[k] = SKCD[k]; advSkUI(k);
  const b = qs('#ja-sk' + k); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
}
function advAimStart(){
  const h = ADV.hero; if (!ADV.on || ADV.sk[3] > 0 || ADV.aim) return;
  const d = Math.min(300, advRange(h.ax, h.ay) * .6);
  ADV.aim = {x: h.x + h.ax * d, y: h.y + h.ay * d, id: null, btn: null, drag: false, t0: ADV.rt};
  h.tgt = null; if (ADV.mark && !ADV.mark.end) ADV.mark.end = ADV.t; advJoyRest();
  qs('#ja').classList.add('aiming'); qs('#ja-sk3').classList.add('aim'); aInit(); snd('star', 2);
}
function advAimCancel(){ if (!ADV.aim) return; ADV.aim = null; qs('#ja').classList.remove('aiming'); qs('#ja-sk3').classList.remove('aim'); }
function advAimTo(e){ const p = advScreenToWorld(e); ADV.aim.x = p.x; ADV.aim.y = p.y; }
function advDrop(){
  const a = ADV.aim; if (!a) return; advAimCancel();
  const t = ADV.t; ADV.meteors.push({x: a.x, y: a.y, t0: t, d: .55, sx: (Math.random() < .5 ? -1 : 1) * (140 + Math.random() * 60), r: 175});
  ADV.sk[3] = ADV.skMax[3] = SKCD[3]; advSkUI(3); ADV.hero.cast = t;
  const b = qs('#ja-sk3'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
  advCastFx('#5cc1ff'); advShakeAdd(.1); advBuzz(16); aInit(); snd('ult');
}
function advMeteorPos(m, k){ const e = k * k; return {x: m.x + m.sx * (1 - e), hz: 900 * (1 - e)}; }
function advMeteors(dt){
  const t = ADV.t;
  for (let i = ADV.meteors.length - 1; i >= 0; i--){ const m = ADV.meteors[i], k = (t - m.t0) / m.d;
    if (k < 1){ if (Math.random() < dt * 70){ const p = advMeteorPos(m, k); ADV.fx.push({k: 'spark', x: p.x, y: m.y, vx: (Math.random() - .5) * 50, vy: -30, col: Math.random() < .6 ? 'pink' : 'w', t0: t, d: .35, s: 14 + Math.random() * 12, hz: p.hz}); } continue; }
    ADV.meteors.splice(i, 1);
    advHitArea(m.x, m.y, m.r, 150 + Math.random() * 40, 260);
    ADV.fx.push({k: 'boom', x: m.x, y: m.y, r: m.r * .95, t0: t, d: .9, hz: 0, big: true}, {k: 'shock', x: m.x, y: m.y, r: m.r * 1.4, t0: t, d: .6}, {k: 'shock', x: m.x, y: m.y, r: m.r * .9, t0: t + .08, d: .5}, {k: 'pillar', x: m.x, y: m.y, t0: t, d: .32});
    for (let q = 0; q < 34; q++){ const a = Math.random() * TAU, v = 90 + Math.random() * 320; ADV.fx.push({k: 'spark', x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .55 - 80, col: q % 3 ? 'pink' : 'w', t0: t, d: .45 + Math.random() * .4, s: 10 + Math.random() * 14, hz: 10}); }
    ADV.fields.push({x: m.x, y: m.y, r: m.r, t0: t, d: 3.4, next: t + .3, n: 0, seed: (Math.random() * 1e6) | 0});
    advShakeAdd(.5); advPunch(.06); advBuzz(45); ADV.stop = ADV.rt + .07; advImpact(m.x, m.y, 1.6, {d: 8});
    aInit(); snd('ult_hit');
  }
  /* the ground keeps crackling: every few tenths of a second it zaps whoever stands inside */
  for (let i = ADV.fields.length - 1; i >= 0; i--){ const f = ADV.fields[i];
    while (t >= f.next && f.next < f.t0 + f.d){ f.next += .3; f.n++;
      for (const mo of ADV.mons){ if (mo.dead) continue; if (Math.hypot(mo.x - f.x, (mo.y - f.y) * 1.15) < f.r + advRad(mo)) advDamage(mo, 16 + Math.random() * 10, mo.x + (Math.random() - .5) * 10, mo.y - 4, 20); }
      for (let q = 0; q < 3; q++){ const a = Math.random() * TAU, rr = f.r * Math.sqrt(Math.random()) * .9; ADV.fx.push({k: 'zap', x: f.x + Math.cos(a) * rr, y: f.y + Math.sin(a) * rr, t0: t, d: .18, seed: (Math.random() * 1e6) | 0}); }
      if (f.n % 3 === 1){ aInit(); snd('atk_bolt'); } }
    if (t > f.t0 + f.d + .5) ADV.fields.splice(i, 1); }
}
function advSkUI(k){ const b = qs('#ja-sk' + k); if (!b) return; const f = ADV.sk[k] / ((ADV.skMax && ADV.skMax[k]) || SKCD[k]); b.style.setProperty('--cd', (Math.min(1, f) * 360).toFixed(1) + 'deg'); b.classList.toggle('cool', f > 0); advCdNum(b, ADV.sk[k], 'a' + k); }

/* ---------- drawing ---------- */
function advDraw(){
  const g = ADV.g, W = ADV.W, H = ADV.H, z = ADV.z * (1 + ADV.zp), t = ADV.t, dpr = ADV.dpr, cam = ADV.cam, M = ADV.map, IM = ADV.img;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  /* camera shake that feels like weight: smooth, strongest right after the blow */
  const tr = ADV.trauma * ADV.trauma * 15, rt = ADV.rt, ox = tr * (Math.sin(rt * 43) * .6 + Math.sin(rt * 71 + 1.3) * .4), oy = tr * (Math.sin(rt * 37 + 2.1) * .6 + Math.sin(rt * 83 + .4) * .4);
  const cx = W / 2 + ox, cy = H * CAM_Y + oy, SX = x => cx + (x - cam.x) * z, SY = y => cy + (y - cam.y) * z * AK;
  const x0 = cam.x - cx / z, x1 = cam.x + (W - cx) / z, y0 = cam.y - cy / (z * AK), y1 = cam.y + (H - cy) / (z * AK);
  g.fillStyle = '#5fae47'; g.fillRect(0, 0, W, H);
  if (IM.ground){ const T = 560, tw = T * z, th = T * z * AK;
    for (let ty = Math.floor(y0 / T); ty * T < y1; ty++) for (let tx = Math.floor(x0 / T); tx * T < x1; tx++) g.drawImage(IM.ground, Math.floor(SX(tx * T)), Math.floor(SY(ty * T)), Math.ceil(tw) + 1, Math.ceil(th) + 1); }
  for (const p of M.patches){ if (p.x + p.r < x0 || p.x - p.r > x1 || p.y + p.r < y0 || p.y - p.r > y1) continue;
    const X = SX(p.x), Y = SY(p.y), r = p.r * z; g.save(); g.translate(X, Y); g.scale(1, AK); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, p.c + p.a + ')'); gr.addColorStop(1, p.c + '0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); }
  for (const s of M.stones){ if (s.x < x0 - 30 || s.x > x1 + 30 || s.y < y0 - 30 || s.y > y1 + 30) continue;
    const X = SX(s.x), Y = SY(s.y), rx = s.rx * z, ry = s.ry * z * AK * 1.1;
    g.fillStyle = 'rgba(40,70,30,.35)'; g.beginPath(); g.ellipse(X + 1, Y + 3 * z, rx, ry, 0, 0, TAU); g.fill();
    const c = 176 + s.tone * 34; g.fillStyle = `rgb(${c + 10},${c},${c - 14})`; g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(X - rx * .2, Y - ry * .3, rx * .55, ry * .4, 0, 0, TAU); g.fill(); }
  { const P = M.plaza, w = P.width * z, hh = P.height * z; g.drawImage(P, SX(0) - w / 2, SY(0) - hh / 2, w, hh);
    g.save(); g.translate(SX(0), SY(0)); g.scale(1, AK); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .35 + .15 * Math.sin(t * 1.4);
    g.strokeStyle = '#ff8fd0'; g.lineWidth = 6 * z; g.shadowColor = '#ff5fb0'; g.shadowBlur = 18; g.beginPath(); g.arc(0, 0, 196 * z, t * .3, t * .3 + TAU * .7); g.stroke(); g.restore(); }
  /* marks left on the ground, then skill decals: flower trails, the lightning circle */
  advDrawDecals(g, SX, SY, z, t);
  advDrawGroundFx(g, SX, SY, z, t);
  advDrawRings(g, SX, SY, z, t);
  advDrawMark(g, SX, SY, z, t);
  for (const s of ADV.storms) advDrawStormGround(g, s, SX, SY, z, t);
  for (const f of ADV.fields) advDrawField(g, f, SX, SY, z, t);
  for (const b of ADV.beacons) advDrawBeaconGround(g, b, SX, SY, z, t);
  advDrawSpinGround(g, SX, SY, z, t);
  for (const m of ADV.meteors) advDrawMeteorGround(g, m, SX, SY, z, t);
  advDrawUltGround(g, SX, SY, z, t);
  advDrawParts(g, SX, SY, z, t, true);
  advDrawLights(g, SX, SY, z, t, x0, x1, y0, y1);
  /* places where a skill is landing: a tree in front of them turns see-through, like for Sakura and the boss */
  ADV.focus = [];
  for (const m of ADV.meteors) ADV.focus.push({x: m.x, y: m.y, r: 140});
  for (const f of ADV.fields) ADV.focus.push({x: f.x, y: f.y, r: f.r * .7});
  for (const s of ADV.storms) ADV.focus.push({x: s.x, y: s.y, r: s.r * .7});
  for (const f of ADV.flashes) if (f.r > 120) ADV.focus.push({x: f.x, y: f.y, r: f.r * .45});
  const items = [];
  for (const p of M.props){ const S = PROPS[p.k], hw = S.h * 1.2; if (p.x + hw < x0 || p.x - hw > x1 || p.y - 40 > y1 || p.y + S.h * 1.6 < y0) continue; items.push({y: p.y + (S.flat ? -200 : 0), p}); }
  for (const m of ADV.mons){ const mg = m.boss ? 420 : 80; if (m.dead || m.x < x0 - mg || m.x > x1 + mg || m.y < y0 - 40 || m.y > y1 + mg * 2) continue; items.push({y: m.y, m}); }
  items.push({y: ADV.hero.y, hero: true});
  /* effects live in the world too: they are sorted with everything else, so trees in front cover them */
  for (const s of ADV.stars) items.push({y: s.y, fx: 'star', o: s});
  for (const b of ADV.balls) items.push({y: b.y, fx: 'ball', o: b});
  for (const b of ADV.beacons) items.push({y: b.y, fx: 'beacon', o: b});
  for (const k of ADV.strikes) items.push({y: k.y, fx: 'bolt', o: k});
  for (const m of ADV.meteors) items.push({y: m.y, fx: 'meteor', o: m});
  if (ADV.ult) for (const d of ADV.ult.drops) if (t >= d.t0 && t - d.t0 < d.fall) items.push({y: d.y, fx: 'drop', o: d});
  items.sort((a, b) => a.y - b.y);
  for (const it of items){
    if (it.fx){ advFxShadow(g, it, SX, SY, z, t); continue; }
    const o = it.p || it.m || ADV.hero, X = SX(o.x), Y = SY(o.y);
    if (it.p && PROPS[it.p.k].flat) continue;
    let r = it.p ? PROPS[it.p.k].r * 1.15 : it.m ? SPECIES[it.m.sp].h * .36 / (1 + (it.m.hz || 0) / 160) : 30 * (1 - .12 * Math.sin(t * 2.1));
    g.fillStyle = it.hero ? 'rgba(60,0,60,.26)' : 'rgba(20,40,20,.28)'; g.beginPath(); g.ellipse(X, Y, r * z, r * z * .38, 0, 0, TAU); g.fill(); }
  /* she can fly behind trees and lanterns: if something drawn after her covers her, show her faintly through it */
  let heroAt = -1, hidden = false; const HX = SX(ADV.hero.x), HY = SY(ADV.hero.y), hw = 26 * z, hh = (HERO_H + advFloat()) * z;
  for (let i = 0; i < items.length; i++){ const it = items[i];
    if (it.p){ advProp(g, it.p, SX, SY, z, t);
      if (heroAt >= 0 && !hidden){ const S = PROPS[it.p.k], R = ADV_PROP[it.p.k], ph = S.h * z, pw = ph * R[2] / R[3], PX = SX(it.p.x), PY = SY(it.p.y);
        if (!S.flat && PX + pw * .4 > HX - hw && PX - pw * .4 < HX + hw && PY > HY - hh * .2 && PY - ph * .95 < HY - hh * .35) hidden = true; } }
    else if (it.m) advMon(g, it.m, SX, SY, z, t);
    else if (it.fx){ const o = it.o;
      if (it.fx === 'star') advDrawStar(g, o, SX, SY, z, t);
      else if (it.fx === 'ball') advDrawOrb(g, SX(o.x), SY(o.y) - o.hz * z, o.r * z, t, 1);
      else if (it.fx === 'beacon') advDrawBeacon(g, o, SX, SY, z, t);
      else if (it.fx === 'bolt') advDrawStrike(g, o, SX, SY, z, t);
      else if (it.fx === 'meteor') advDrawMeteor(g, o, SX, SY, z, t);
      else if (it.fx === 'drop') advDrawDrop(g, o, SX, SY, z, t); }
    else { advHero(g, SX, SY, z, t); heroAt = i; }
  }
  if (hidden){ g.save(); g.globalAlpha = .5; advHero(g, SX, SY, z, t, true); g.restore(); }
  /* pull vines from caught monsters to Sakura */
  for (const m of ADV.mons){ if (!m.pull || m.dead) continue; const k = Math.min(1, (t - m.pull) / .2), X0 = SX(m.x), Y0 = SY(m.y) - SPECIES[m.sp].h * z * .4, X1 = SX(ADV.hero.x), Y1 = SY(ADV.hero.y) - (advFloat() + HERO_H * .45) * z;
    const MX = (X0 + X1) / 2, MY = Math.min(Y0, Y1) - 36 * z;
    g.save(); g.globalAlpha = .9 * k; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,150,210,.7)'; g.lineWidth = 7 * z; g.beginPath(); g.moveTo(X0, Y0); g.quadraticCurveTo(MX, MY, X1, Y1); g.stroke();
    g.strokeStyle = '#3f9a3a'; g.lineWidth = 3 * z; g.stroke(); g.strokeStyle = '#9be27a'; g.lineWidth = 1.2 * z; g.stroke();
    for (let q = 1; q < 4; q++){ const u = q / 4, x = (1 - u) * (1 - u) * X0 + 2 * u * (1 - u) * MX + u * u * X1, y = (1 - u) * (1 - u) * Y0 + 2 * u * (1 - u) * MY + u * u * Y1, sz = 16 * z; g.drawImage(ADV.flw[q % 4], x - sz / 2, y - sz / 2, sz, sz); }
    for (let q = 0; q < 5; q++){ const an = t * 2.4 + q * TAU / 5, x = SX(m.x) + Math.cos(an) * SPECIES[m.sp].h * .38 * z, y = SY(m.y) - SPECIES[m.sp].h * .3 * z + Math.sin(an) * 8 * z, sz = 18 * z; g.drawImage(ADV.flw[q % 4], x - sz / 2, y - sz / 2, sz, sz); }
    g.restore(); }
  advDrawSpinAir(g, SX, SY, z, t);
  if (ADV.hero.charge){ const k = Math.min(1, (t - ADV.hero.charge.t0) / 1.2), w = advWand(); advDrawOrb(g, SX(w.x), SY(w.y) - w.hz * z, (10 + 30 * k) * z, t, .6 + .4 * k); }
  /* sparks, blasts, defeat puffs */
  for (const f of ADV.fx){ const k = (t - f.t0) / f.d; if (k < 0 || k > 1) continue;
    if (f.k === 'spark'){ const dt = t - f.t0, X = SX(f.x + f.vx * dt), Y = SY(f.y) - (f.hz || 0) * z + (f.vy * dt + 70 * dt * dt) * z, r = f.s * z * (1 - k * .5);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k; g.drawImage(GLW[f.col] || GLW.w, X - r, Y - r, r * 2, r * 2); g.restore(); }
    else if (f.k === 'boom'){ const X = SX(f.x), Y = SY(f.y) - (f.hz || 0) * z * Math.max(0, 1 - k * 2), r = f.r * z * (.35 + .75 * Math.sqrt(k));
      g.save(); const gr = g.createRadialGradient(X, Y, 0, X, Y, r * 1.3); gr.addColorStop(0, 'rgba(255,240,250,.95)'); gr.addColorStop(.35, 'rgba(255,120,205,.8)'); gr.addColorStop(1, 'rgba(255,80,180,0)');
      g.globalAlpha = Math.pow(1 - k, 1.5); g.fillStyle = gr; g.beginPath(); g.arc(X, Y, r * 1.3, 0, TAU); g.fill();
      g.translate(SX(f.x), SY(f.y)); g.scale(1, AK); g.globalAlpha = (1 - k) * .9; g.strokeStyle = '#ff5fb8'; g.lineWidth = (f.big ? 7 : 4) * z * (1 - k * .6); g.beginPath(); g.arc(0, 0, r * 1.15, 0, TAU); g.stroke();
      g.strokeStyle = '#ffffff'; g.lineWidth = 2 * z * (1 - k); g.beginPath(); g.arc(0, 0, r * 1.15, 0, TAU); g.stroke(); g.restore(); }
    else if (f.k === 'zap'){ const X = SX(f.x), Y = SY(f.y), R = mulb((f.seed + Math.floor((t - f.t0) / .04) * 17) | 0);
      g.save(); g.globalAlpha = (1 - k) * .8; const gs = g.createRadialGradient(X, Y, 0, X, Y, 28 * z); gs.addColorStop(0, 'rgba(255,225,245,.9)'); gs.addColorStop(1, 'rgba(255,110,200,0)'); g.translate(X, Y); g.scale(1, .5); g.translate(-X, -Y); g.fillStyle = gs; g.beginPath(); g.arc(X, Y, 28 * z, 0, TAU); g.fill(); g.restore();
      advStrokeBolt(g, boltPts(R, X, Y, X + (R() - .5) * 24 * z, Y - (46 + R() * 44) * z, 3, .5), z, 1 - k, .6); }
    else if (f.k === 'pillar'){ const X = SX(f.x), Y = SY(f.y), w = 46 * z * (1 - k * .6), top = Y - 700 * z;
      g.save(); g.globalCompositeOperation = 'lighter'; const gp = g.createLinearGradient(0, top, 0, Y); gp.addColorStop(0, 'rgba(255,120,210,0)'); gp.addColorStop(.6, `rgba(255,150,220,${.5 * (1 - k)})`); gp.addColorStop(1, `rgba(255,235,250,${.9 * (1 - k)})`);
      g.fillStyle = gp; g.beginPath(); g.moveTo(X - w * .35, top); g.lineTo(X + w * .35, top); g.lineTo(X + w, Y); g.lineTo(X - w, Y); g.closePath(); g.fill();
      const r = 120 * z * (.6 + .6 * k); const gd = g.createRadialGradient(X, Y, 0, X, Y, r); gd.addColorStop(0, `rgba(255,255,255,${.9 * (1 - k)})`); gd.addColorStop(.4, `rgba(255,150,220,${.6 * (1 - k)})`); gd.addColorStop(1, 'rgba(255,100,200,0)');
      g.fillStyle = gd; g.translate(X, Y); g.scale(1, .55); g.translate(-X, -Y); g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill(); g.restore(); }
    else if (f.k === 'shock'){ const X = SX(f.x), Y = SY(f.y), r = f.r * z * (.2 + .8 * Math.sqrt(k));
      g.save(); g.translate(X, Y); g.scale(1, AK); g.globalAlpha = 1 - k; g.strokeStyle = 'rgba(255,214,238,.9)'; g.lineWidth = 12 * z * (1 - k) + 1; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.strokeStyle = '#ff5fb8'; g.lineWidth = 3 * z + .5; g.stroke(); g.restore(); }
    else if (f.k === 'upbolt'){ const X = SX(f.x), Y = SY(f.y) - f.hz * z, R = mulb((f.seed + Math.floor((t - f.t0) / .035) * 13) | 0);
      advStrokeBolt(g, boltPts(R, X, Y, X + (R() - .5) * 40 * z, Y - 460 * z, 4, .35), z, 1 - k, .9); }
    else if (f.k === 'suck'){ const q = (1 - k) * (1 - k), X = SX(f.x) + Math.cos(f.a) * f.r * z * q, Y = SY(f.y) - f.hz * z + Math.sin(f.a) * f.r * z * AK * q, r = (5 + 5 * k) * Math.max(.8, z / .37);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4 + .6 * k; g.drawImage(GLW.pink, X - r * 2, Y - r * 2, r * 4, r * 4); g.restore(); }
    else if (f.k === 'ring'){ const X = SX(f.x), Y = SY(f.y) - f.hz * z, r = f.r * z * (.2 + .8 * k) + 4;
      g.save(); g.globalAlpha = 1 - k; g.strokeStyle = '#fff'; g.lineWidth = 3 * (1 - k) + 1; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.stroke(); g.strokeStyle = '#ff6fc4'; g.lineWidth = 1.4; g.beginPath(); g.arc(X, Y, r * 1.08, 0, TAU); g.stroke(); g.restore(); }
    else if (f.k === 'muzzle'){ const X = SX(f.x), Y = SY(f.y) - f.hz * z, r = (18 + 22 * f.s) * Math.max(.8, z / .37) * (.6 + .6 * k);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k; g.drawImage(GLW.pink, X - r, Y - r, r * 2, r * 2); g.drawImage(GLW.w, X - r * .45, Y - r * .45, r * .9, r * .9);
      g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 2; for (const d of [-.5, 0, .5]){ const a = f.a + d, l = r * (d ? .9 : 1.5); g.beginPath(); g.moveTo(X + Math.cos(a) * r * .3, Y + Math.sin(a) * r * .3); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); } g.restore(); }
    else if (f.k === 'wandflash'){ const X = SX(f.x), Y = SY(f.y) - f.hz * z, r = (10 + 16 * Math.sin(Math.min(1, k * 2) * Math.PI / 2)) * Math.max(.8, z / .37);
      g.save(); g.globalAlpha = 1 - k; g.globalCompositeOperation = 'lighter'; g.drawImage(GLW.pink, X - r * 1.8, Y - r * 1.8, r * 3.6, r * 3.6); g.globalCompositeOperation = 'source-over'; g.translate(X, Y); g.rotate(k * 2); twinkle(g, 0, 0, r); g.fillStyle = '#fff'; g.fill(); g.restore(); }
    else if (f.k === 'hitfx'){ const X = SX(f.x), Y = SY(f.y) - f.hz * z, r = 16 * f.s * Math.max(.85, z / .37) * (.7 + .8 * k);
      g.save(); g.globalAlpha = 1 - k; g.translate(X, Y); g.rotate(f.rot); g.strokeStyle = f.crit ? '#ffd0ec' : '#fff'; g.lineCap = 'round'; g.lineWidth = 2.4;
      for (let i = 0; i < 6; i++){ const a = i * TAU / 6; g.beginPath(); g.moveTo(Math.cos(a) * r * .45, Math.sin(a) * r * .45); g.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15); g.stroke(); }
      twinkle(g, 0, 0, r * .7 * (1 - k * .5)); g.fillStyle = f.crit ? '#ff8fd3' : '#fff'; g.fill(); g.restore(); }
    else if (f.k === 'dust'){ const X = SX(f.x), Y = SY(f.y), r = f.r * z * (.5 + .9 * k);
      g.save(); g.globalAlpha = .55 * (1 - k); g.fillStyle = '#e8dcc4'; for (let q = 0; q < 4; q++){ const a = q * 1.7 + f.r; g.beginPath(); g.ellipse(X + Math.cos(a) * r * .9, Y + Math.sin(a) * r * .3 - k * 6 * z, r * .55, r * .32, 0, 0, TAU); g.fill(); } g.restore(); }
    else if (f.k === 'petal'){ const dt = t - f.t0, X = SX(f.x + f.vx * dt), Y = SY(f.y + f.vy * dt) - (14 + 40 * Math.sin(k * Math.PI)) * z;
      g.save(); g.globalAlpha = 1 - k; g.translate(X, Y); g.rotate(f.rot + dt * 5); g.fillStyle = '#ffb3d9'; g.beginPath(); g.ellipse(0, 0, 6, 3.4, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-1.5, -.8, 2.4, 1.2, 0, 0, TAU); g.fill(); g.restore(); }
    else if (f.k === 'poof'){ const S = SPECIES[f.sp], R = ADV_MON[S.f[0]], h = S.h * z, w = h * R[2] / R[3], X = SX(f.x), Y = SY(f.y) - k * 18 * z;
      g.save(); g.globalAlpha = 1 - k; g.translate(X, Y); if (f.dir < 0) g.scale(-1, 1); g.drawImage(ADV.img.mon, R[0], R[1], R[2], R[3], -w / 2, -h, w, h); g.globalCompositeOperation = 'lighter'; g.drawImage(ADV.img.mon, R[0], R[1], R[2], R[3], -w / 2, -h, w, h); g.restore(); }
  }
  advDrawParts(g, SX, SY, z, t, false);
  advDrawFlies(g, SX, SY, z, t);
  advDrawNums(g, SX, SY, z, t);
  if (ADV.vig) g.drawImage(ADV.vig, 0, 0, W, H);
  for (const f of ADV.fx) if (f.k === 'screenflash'){ const k = (t - f.t0) / f.d; if (k >= 0 && k < 1){ g.fillStyle = `rgba(255,232,246,${.42 * (1 - k) * (1 - k)})`; g.fillRect(0, 0, W, H); } }
  if (ADV.dark > .01){ g.fillStyle = `rgba(14,0,34,${.4 * ADV.dark})`; g.fillRect(0, 0, W, H); }
  if (ADV.aim) advDrawAim(g, SX, SY, z);
}
function advDrawField(g, f, SX, SY, z, t){
  const life = t - f.t0, a = Math.min(1, life / .15) * Math.max(0, Math.min(1, (f.t0 + f.d + .4 - t) / .5)); if (a <= 0) return;
  const X = SX(f.x), Y = SY(f.y), r = f.r * z;
  g.save(); g.translate(X, Y); g.scale(1, AK);
  const gr = g.createRadialGradient(0, 0, r * .1, 0, 0, r); gr.addColorStop(0, `rgba(255,150,215,${.32 * a})`); gr.addColorStop(.7, `rgba(255,110,200,${.17 * a})`); gr.addColorStop(1, 'rgba(255,90,190,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.globalAlpha = a * (.5 + .25 * Math.sin(t * 23)); g.strokeStyle = 'rgba(255,125,205,.95)'; g.lineWidth = 2.4 * z + .5; g.setLineDash([14 * z, 10 * z]); g.lineDashOffset = -t * 60 * z; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  const R = mulb((f.seed + Math.floor(t / .045) * 131) | 0);
  for (let q = 0; q < 9; q++){ const a0 = R() * TAU, r0 = r * R() * .35, a1 = a0 + (R() - .5) * 1.6, r1 = r * (.45 + R() * .5);
    advStrokeBolt(g, boltPts(R, Math.cos(a0) * r0, Math.sin(a0) * r0, Math.cos(a1) * r1, Math.sin(a1) * r1, 3, .4), z, a * (.55 + .45 * R()), .85); }
  g.restore();
}
function advDrawMeteorGround(g, m, SX, SY, z, t){
  const k = Math.min(1, (t - m.t0) / m.d), X = SX(m.x), Y = SY(m.y), r = m.r * z;
  g.save(); g.translate(X, Y); g.scale(1, AK);
  g.fillStyle = `rgba(255,120,200,${.1 + .18 * k})`; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.strokeStyle = `rgba(255,95,184,${.5 + .5 * k})`; g.lineWidth = 3 * z + 1; g.stroke();
  g.fillStyle = `rgba(40,0,50,${.12 + .3 * k})`; g.beginPath(); g.arc(0, 0, (18 + 52 * k) * z, 0, TAU); g.fill();
  g.restore();
}
function advDrawMeteor(g, m, SX, SY, z, t){
  const k = Math.min(1, (t - m.t0) / m.d), p = advMeteorPos(m, k), X = SX(p.x), Y = SY(m.y) - p.hz * z, r = 40 * z;
  const vx = SX(m.x) - SX(m.x + m.sx), vy = 900 * z, l = Math.hypot(vx, vy), ux = vx / l, uy = vy / l, L = 190 * z;
  g.save(); const gr = g.createLinearGradient(X, Y, X - ux * L, Y - uy * L); gr.addColorStop(0, 'rgba(255,150,215,.85)'); gr.addColorStop(1, 'rgba(255,110,200,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(X - uy * r * .9, Y + ux * r * .9); g.lineTo(X - ux * L, Y - uy * L); g.lineTo(X + uy * r * .9, Y - ux * r * .9); g.closePath(); g.fill(); g.restore();
  advDrawOrb(g, X, Y, r, t, 1);
}
function advDrawAim(g, SX, SY, z){
  const a = ADV.aim, rt = ADV.rt, k = Math.min(1, (rt - a.t0) / .2), X = SX(a.x), Y = SY(a.y), r = 175 * z * (.6 + .4 * k), h = ADV.hero;
  g.save(); g.setLineDash([5, 7]); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(SX(h.x), SY(h.y) - 30 * z); g.lineTo(X, Y); g.stroke(); g.setLineDash([]);
  g.translate(X, Y); g.scale(1, AK);
  const gr = g.createRadialGradient(0, 0, r * .2, 0, 0, r); gr.addColorStop(0, 'rgba(255,160,220,.12)'); gr.addColorStop(1, 'rgba(255,120,200,.36)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.strokeStyle = '#ff7ccb'; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke();
  g.save(); g.rotate(rt * 1.6); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; for (let q = 0; q < 4; q++){ g.beginPath(); g.arc(0, 0, r * .8, q * TAU / 4, q * TAU / 4 + .9); g.stroke(); } g.restore();
  g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.moveTo(0, -12); g.lineTo(0, 12); g.stroke();
  g.restore();
  /* the orb already waits up in the sky above the spot */
  const oy = Y - 330 * z - 8 * Math.sin(rt * 3), or = 26 * z + 6;
  g.save(); const gb = g.createLinearGradient(X, oy, X, Y); gb.addColorStop(0, 'rgba(255,170,225,.5)'); gb.addColorStop(1, 'rgba(255,170,225,0)'); g.fillStyle = gb; g.fillRect(X - or * .25, oy, or * .5, Y - oy); g.restore();
  advDrawOrb(g, X, oy, or, rt, .85);
}
function advDrawRings(g, SX, SY, z, t){
  if (!ADV.flw) return;
  for (const rg of ADV.rings){ const X = SX(rg.x), Y = SY(rg.y), rx = Math.max(1, rg.R * z), fade = Math.max(0, 1 - Math.max(0, t - rg.t0 - rg.dur) / .5);
    if (fade > 0){ g.save(); g.translate(X, Y); g.scale(1, AK);
      const gr = g.createRadialGradient(0, 0, rx * .25, 0, 0, rx); gr.addColorStop(0, 'rgba(255,190,225,0)'); gr.addColorStop(.85, `rgba(255,170,215,${.15 * fade})`); gr.addColorStop(1, `rgba(255,140,200,${.28 * fade})`);
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill();
      g.globalAlpha = fade; g.strokeStyle = 'rgba(255,178,220,.5)'; g.lineWidth = 48 * z; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 3 * z + 1; g.stroke();
      g.strokeStyle = '#3f9a3a'; g.lineWidth = 2.4 * z + .6; g.beginPath(); g.arc(0, 0, Math.max(1, rx - 16 * z), 0, TAU); g.stroke();
      g.restore(); }
    g.save();
    for (const p of rg.pts){ const age = t - p.t0; if (age < 0 || age > 1.6) continue; const X2 = SX(p.x), Y2 = SY(p.y); if (X2 < -30 || X2 > ADV.W + 30 || Y2 < -30 || Y2 > ADV.H + 30) continue;
      const k = Math.min(1, age / .2), s = Math.max(11, 30 * z) * p.s * (.3 + .7 * k);
      g.globalAlpha = age > 1.1 ? 1 - (age - 1.1) / .5 : 1; g.setTransform(ADV.dpr, 0, 0, ADV.dpr, 0, 0); g.translate(X2, Y2); g.rotate(p.rot); g.scale(1, AK * 1.1); g.drawImage(ADV.flw[p.f], -s / 2, -s / 2, s, s); }
    g.restore(); }
}
function advDrawStormGround(g, s, SX, SY, z, t){
  const life = t - s.t0, a = Math.min(1, life / .15) * Math.max(0, Math.min(1, (s.t0 + s.d + .35 - t) / .35)); if (a <= 0) return;
  const X = SX(s.x), Y = SY(s.y), r = s.r * z * (.7 + .3 * Math.min(1, life / .2));
  let fl = 0; for (const k of ADV.strikes) if (k.st === s) fl = Math.max(fl, 1 - (t - k.t0) / .12);
  g.save(); g.translate(X, Y); g.scale(1, AK); g.globalAlpha = a;
  const gr = g.createRadialGradient(0, 0, r * .1, 0, 0, r); gr.addColorStop(0, `rgba(255,224,241,${.5 + .2 * fl})`); gr.addColorStop(.72, `rgba(255,176,218,${.46 + .18 * fl})`); gr.addColorStop(1, `rgba(255,120,196,${.66 + .2 * fl})`);
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  const sw = Math.min(1, life / .2) * TAU, a0 = -Math.PI / 2;
  g.lineWidth = 6 * z; g.strokeStyle = '#ff4fa8'; g.beginPath(); g.arc(0, 0, r, a0, a0 + sw); g.stroke();
  g.lineWidth = 2.2 * z; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, r - 5 * z, a0, a0 + sw); g.stroke();
  if (life < .26){ const hx = Math.cos(a0 + sw) * r, hy = Math.sin(a0 + sw) * r, hr = 26 * z + 6; g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(GLW.w, hx - hr, hy - hr, hr * 2, hr * 2); g.restore(); }
  g.save(); g.rotate(t * 1.4); g.setLineDash([12 * z, 9 * z]); g.lineWidth = 2.4 * z; g.strokeStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(0, 0, r * .74, 0, TAU); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; for (let q = 0; q < 6; q++){ const an = q / 6 * TAU; twinkle(g, Math.cos(an) * r * .74, Math.sin(an) * r * .74, 7 * z); g.fill(); } g.restore();
  g.save(); g.rotate(-t * .6); sakuraPath(g, r * .5); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill(); g.strokeStyle = 'rgba(255,95,184,.85)'; g.lineWidth = 2.2 * z; g.stroke(); g.restore();
  { const R = mulb((s.seed + Math.floor(t / .045)) | 0);
    for (let q = 0; q < 4; q++){ const a0 = R() * TAU, a1 = a0 + .3 + R() * .35; advStrokeBolt(g, boltPts(R, Math.cos(a0) * r, Math.sin(a0) * r, Math.cos(a1) * r, Math.sin(a1) * r, 3, .5), z, a * (.6 + .4 * R()), .45); } }
  g.restore();
}
function advDrawStrike(g, s, SX, SY, z, t){
  const age = t - s.t0; if (age < 0 || age > s.life) return;
  const X = SX(s.x), Y = SY(s.y), top = Y - 560 * z, TX = X + s.sx * z, B = s.big ? 2.2 : 1;
  /* the main channel keeps its path (each re-strike lights the same channel); the side forks flicker */
  const R0 = mulb(s.seed | 0), Rf = mulb((s.seed + Math.floor(age / .035) * 7919) | 0);
  const lead = Math.min(1, age / .05);
  const I = age < .05 ? 1 : age < .08 ? .45 : age < .12 ? 1 : Math.max(0, 1 - (age - .12) / (s.life - .12)) * (.6 + .4 * Rf());
  const main = boltPts(R0, TX, top, X, Y, 4, .32).map(([x, y]) => [x + (Rf() - .5) * 3 * z, y]);
  const cut = top + (Y - top) * lead, vis = [];
  for (let q = 0; q < main.length; q++){ const [x, y] = main[q]; if (y <= cut){ vis.push([x, y]); continue; } const [px, py] = main[q - 1], u = (cut - py) / (y - py || 1); vis.push([px + (x - px) * u, cut]); break; }
  const grad = (rgb, a) => { const gr = g.createLinearGradient(0, top, 0, Y); gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(.3, `rgba(${rgb},${a * .45})`); gr.addColorStop(.65, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},${a})`); return gr; };
  if (lead >= 1){ /* light pool on the grass, then the hot touch-down point */
    const pr = 74 * z; g.save(); g.translate(X, Y); g.scale(1, .5); const gp = g.createRadialGradient(0, 0, 0, 0, 0, pr); gp.addColorStop(0, `rgba(255,170,225,${.55 * I})`); gp.addColorStop(.5, `rgba(255,110,200,${.28 * I})`); gp.addColorStop(1, 'rgba(255,90,190,0)');
    g.fillStyle = gp; g.beginPath(); g.arc(0, 0, pr, 0, TAU); g.fill();
    const k = age / s.life; g.globalAlpha = (1 - k) * .75; g.strokeStyle = '#ffb3e0'; g.lineWidth = 2 * z + .5; g.beginPath(); g.arc(0, 0, (16 + 80 * Math.sqrt(k)) * z, 0, TAU); g.stroke(); g.restore();
    for (let q = 0; q < 3; q++){ const a = Rf() * TAU, L = (26 + Rf() * 40) * z; advStrokeBolt(g, boltPts(Rf, X, Y, X + Math.cos(a) * L, Y + Math.sin(a) * L * .45, 2, .55), z, .8 * I, .5); } }
  for (let b = 0; b < 3; b++){ const q0 = 4 + ((Rf() * 9) | 0); if (q0 >= vis.length - 1 || Rf() > .75) continue; const [px, py] = vis[q0], dir = Rf() < .5 ? -1 : 1;
    advStrokeBolt(g, boltPts(Rf, px, py, px + dir * (26 + Rf() * 60) * z, py + (40 + Rf() * 80) * z, 3, .5), z, .75 * I, .5, grad); }
  advStrokeBolt(g, vis, z, I, B, grad);
  if (lead >= 1 && age < .09){ g.save(); g.globalCompositeOperation = 'lighter'; const r = 16 * z; const gw = g.createRadialGradient(X, Y, 0, X, Y, r); gw.addColorStop(0, 'rgba(255,255,255,.95)'); gw.addColorStop(1, 'rgba(255,200,235,0)'); g.fillStyle = gw; g.translate(X, Y); g.scale(1, .6); g.translate(-X, -Y); g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill(); g.restore(); }
}
function advDrawOrb(g, X, Y, r, t, a){
  g.save();
  const ga = g.createRadialGradient(X, Y, r * .4, X, Y, r * 2.2); ga.addColorStop(0, 'rgba(255,110,200,.75)'); ga.addColorStop(.55, 'rgba(255,90,190,.28)'); ga.addColorStop(1, 'rgba(255,90,190,0)');
  g.globalAlpha = a; g.fillStyle = ga; g.beginPath(); g.arc(X, Y, r * 2.2, 0, TAU); g.fill();
  const gb = g.createRadialGradient(X - r * .28, Y - r * .3, r * .08, X, Y, r); gb.addColorStop(0, '#ffffff'); gb.addColorStop(.32, '#ffe0f2'); gb.addColorStop(.72, '#ff6cc0'); gb.addColorStop(1, '#e02a92');
  g.fillStyle = gb; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill();
  g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = '#ff2fa0'; g.shadowBlur = Math.max(4, r * .5);
  for (let q = 0; q < 5; q++){ const an = t * 6 + q * TAU / 5 + Math.random() * .4; let px = X + Math.cos(an) * r * .55, py = Y + Math.sin(an) * r * .55;
    g.strokeStyle = q % 2 ? '#ffffff' : '#ffc2e6'; g.lineWidth = Math.max(1.1, r * .085); g.beginPath(); g.moveTo(px, py);
    for (let s = 1; s <= 4; s++){ const aa = an + s * .28, rr = r * (.55 + s * .26); px = X + Math.cos(aa) * rr + (Math.random() - .5) * r * .3; py = Y + Math.sin(aa) * rr + (Math.random() - .5) * r * .3; g.lineTo(px, py); }
    g.stroke(); }
  g.shadowBlur = 0; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .45 * a; g.drawImage(GLW.w, X - r * .75, Y - r * .75, r * 1.5, r * 1.5);
  g.restore();
}
function advDrawNums(g, SX, SY, z, t){
  for (const n of ADV.nums){ const k = (t - n.t0) / 1.1; if (k < 0 || k > 1) continue;
    const zz = Math.max(z, .78), pop = k < .07 ? .5 + k / .07 * .95 : k < .16 ? 1.45 - (k - .07) / .09 * .45 : 1, sh = n.crit && k < .25 ? Math.sin(k * 120) * 3 : 0;
    const X = SX(n.x) + (n.dx || 0) * zz * Math.min(1, k * 4) + sh, Y = SY(n.y) - n.h * z - 10 * z - n.row * 28 * zz - k * 30 * zz, s = (n.crit ? 42 : 31) * zz * pop;
    g.save(); g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; g.font = `${Math.round(s)}px 'Lilita One', Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (n.crit && k < .4){ g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - k / .4) * .8; const r = s * 1.3; g.drawImage(GLW.pink, X - r, Y - r, r * 2, r * 2); g.restore(); }
    g.lineWidth = Math.max(3, s * .22); g.strokeStyle = n.crit ? '#4a0030' : '#3a1600'; g.strokeText(String(n.v), X, Y);
    const gr = g.createLinearGradient(0, Y - s / 2, 0, Y + s / 2); if (n.crit){ gr.addColorStop(0, '#fff0f8'); gr.addColorStop(1, '#ff3f8e'); } else { gr.addColorStop(0, '#fff6c8'); gr.addColorStop(1, '#ff9a1a'); }
    g.fillStyle = gr; g.fillText(String(n.v), X, Y); g.restore(); }
}
function advProp(g, p, SX, SY, z, t){
  const S = PROPS[p.k], R = ADV_PROP[p.k], im = ADV.img.props; if (!im) return;
  const h = S.h * z, w = h * R[2] / R[3], X = SX(p.x), Y = SY(p.y), hero = ADV.hero;
  let al = 1; if ((p.k === 'tree' || p.k === 'tree2') && !p.edge){ const dx = hero.x - p.x, dy = hero.y - p.y; if (dy < -6 && dy > -S.h * .9 && Math.abs(dx) < S.h * .38) al = .5;
    const B = ADV.boss; if (B){ const bx = B.x - p.x, by = B.y - p.y; if (by < -6 && by > -S.h * 1.1 && Math.abs(bx) < S.h * .5 + 60) al = Math.min(al, .4); }
    for (const f of ADV.focus){ const fx = f.x - p.x, fy = f.y - p.y; if (fy < -6 && fy > -S.h * 1.05 && Math.abs(fx) < S.h * .45 + f.r) { al = Math.min(al, .42); break; } } }
  g.save(); g.globalAlpha = al; g.translate(X, Y + (S.flat ? h * .42 : 0)); g.rotate(advSway(p, t)); if (p.flip) g.scale(-1, 1);
  g.drawImage(im, R[0], R[1], R[2], R[3], -w / 2, -h * (S.flat ? 1 : .97), w, h); g.restore();
  if (p.k === 'pond') advPondLife(g, p, X, Y, w, h, t);
  if (p.k === 'lantern'){ const r = 46 * z * (1 + .06 * Math.sin(t * 7 + p.x)); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55 + .15 * Math.sin(t * 5 + p.y); g.drawImage(GLW.gold, X - r + (p.flip ? -1 : 1) * 2 * z, Y - h * .56 - r, r * 2, r * 2); g.restore(); }
  else if (p.k === 'crystal'){ const r = 70 * z; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .28 + .16 * Math.sin(t * 1.8 + p.x * .01); g.drawImage(GLW.purple, X - r, Y - h * .5 - r, r * 2, r * 2); g.restore(); }
}
function advMon(g, m, SX, SY, z, t){
  if (m.boss) return advDrawBoss(g, m, SX, SY, z, t);
  const S = SPECIES[m.sp], im = ADV.img.mon; if (!im) return;
  const fr = m.moving ? S.f[Math.floor(m.ph * 2) % 2] : S.f[0], R = ADV_MON[fr], h = S.h * z, w = h * R[2] / R[3];
  const hop = m.moving && !m.pull ? (S.hop ? Math.abs(Math.sin(m.ph * Math.PI)) * 12 : Math.abs(Math.sin(m.ph * Math.PI)) * 2.5) * z : 0;
  const shake = t - m.hit < .18 ? Math.sin((t - m.hit) * 90) * 3 * z : 0, born = Math.min(1, (t - m.born) / .6);
  const X = SX(m.x) + shake, Y = SY(m.y) - hop - (m.hz || 0) * z;
  g.save(); g.globalAlpha = born; g.translate(X, Y); if (m.hz > 0) g.rotate((m.kx >= 0 ? 1 : -1) * Math.min(.5, m.hz / 240)); if (m.dir < 0) g.scale(-1, 1); g.drawImage(im, R[0], R[1], R[2], R[3], -w / 2, -h, w, h);
  if (t - m.hit < .14){ g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55 * (1 - (t - m.hit) / .14); g.drawImage(im, R[0], R[1], R[2], R[3], -w / 2, -h, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = born; }
  if (S.fuse){ const fx = -w / 2 + S.fuse[0] * w, fy = -h + S.fuse[1] * h, r = h * (.2 + .04 * Math.sin(t * 19 + m.x) + .03 * Math.sin(t * 31)); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .7 * born; g.drawImage(GLW.gold, fx - r, fy - r, r * 2, r * 2); }
  g.restore();
  /* health bar after a hit */
  if (t - m.shown < 3 && m.hp < S.hp){ const zb = Math.max(z, .7), bw = 54 * zb, bh = 7 * zb, bx = X - bw / 2, by = Y - h - 12 * zb, v = Math.max(0, m.hp / S.hp);
    g.save(); g.globalAlpha = Math.min(1, (3 - (t - m.shown)) / .4); g.fillStyle = '#1a0840'; rrA(g, bx - 2, by - 2, bw + 4, bh + 4, 5); g.fill(); g.fillStyle = '#3a2470'; rrA(g, bx, by, bw, bh, 3.5); g.fill();
    const gr = g.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#ff9a8a'); gr.addColorStop(1, '#e0283c'); g.fillStyle = gr; if (v > 0){ rrA(g, bx, by, Math.max(bh, bw * v), bh, 3.5); g.fill(); } g.restore(); }
  const ak = (t - m.alertT) / 1.1; if (ak >= 0 && ak < 1 && t - m.shown > 3){ const y = Y - h - 16 * z - Math.sin(Math.min(1, ak * 4) * Math.PI / 2) * 8 * z;
    g.save(); g.globalAlpha = ak > .8 ? (1 - ak) / .2 : 1; g.font = `${Math.round(30 * Math.max(z, .75))}px 'Lilita One', Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#3a0a2a'; g.strokeText('!', X, y); g.fillStyle = '#ffd23f'; g.fillText('!', X, y); g.restore(); }
}
/* Sakura floats: a gentle hover, leaning into the way she flies; she shows her face going down, her back going up */
function advView(ax, ay){
  const s = Math.round(Math.atan2(ay, ax) / (Math.PI / 4));
  return [[0, 'side', false], [1, 'front34', false], [2, 'front', false], [3, 'front34', true], [4, 'side', true], [-4, 'side', true], [-3, 'back34', true], [-2, 'back', false], [-1, 'back34', false]].find(v => v[0] === s).slice(1);
}
function advHero(g, SX, SY, z, t, ghost){
  const h = ADV.hero, S = ADV.spin, sa = S ? (t - S.t0) * TAU * SPIN_REV : 0, lift = S ? 14 * Math.sin(Math.PI * Math.min(1, (t - S.t0) / S.d)) : 0;
  const X = SX(h.x), Yg = SY(h.y), Y = Yg - (advFloat() + lift) * z;
  const [view, flip] = S ? advView(Math.cos(sa + Math.PI / 2), Math.sin(sa + Math.PI / 2)) : advView(h.ax, h.ay);
  const lean = S ? 0 : h.ax * h.mag * .15 + Math.sin(t * 1.7) * .018;
  if (!ghost){ g.save(); g.translate(X, Yg); g.scale(1, AK * .5); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .3 + .1 * Math.sin(t * 2.1); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 58 * z); gr.addColorStop(0, 'rgba(255,140,200,.8)'); gr.addColorStop(1, 'rgba(255,140,200,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 58 * z, 0, TAU); g.fill(); g.restore(); }
  const im = ADV.img.sak, R = ADV_SAK[view];
  if (ADV.hold0 && !ADV.hold0.fired && !ghost){ const k = Math.min(1, (ADV.rt - ADV.hold0.t0) / SPIN_HOLD), R = mulb((Math.floor(ADV.rt / .04) * 17) | 0), cy = Y - HERO_H * z * .5, rr = HERO_H * z * (.42 + .1 * k);
    for (let q = 0; q < 2 + Math.round(3 * k); q++){ const a0 = R() * TAU, a1 = a0 + .6 + R() * .6; advStrokeBolt(g, boltPts(R, X + Math.cos(a0) * rr * .7, cy + Math.sin(a0) * rr, X + Math.cos(a1) * rr * .7, cy + Math.sin(a1) * rr, 2, .6), z, .5 + .5 * k, .5); } }
  if (ADV.barrage && !ghost){ const B = ADV.barrage, age = t - B.t0, k = age < B.charge ? .45 + .55 * age / B.charge : Math.min(1, (B.charge + B.d - age) / .4) * .85; advAura(g, X, Y - HERO_H * z * .5, HERO_H * z * .42, HERO_H * z * .62, t, k); }
  if (im){ const hh = HERO_H * z * R[3] / ADV_SAK.front[3], w = hh * R[2] / R[3];
    g.save(); g.translate(X, Y - hh * .5); g.rotate(lean); if (flip) g.scale(-1, 1); g.drawImage(im, R[0], R[1], R[2], R[3], -w / 2, -hh * .5, w, hh);
    if (t - h.cast < .3){ g.globalCompositeOperation = 'lighter'; g.globalAlpha = .35 * (1 - (t - h.cast) / .3); g.drawImage(im, R[0], R[1], R[2], R[3], -w / 2, -hh * .5, w, hh); }
    g.restore(); }
  else drawPose(g, 'sakura', t - h.cast < .45 ? 'attack' : 'idle', X, Y, HERO_H * z, {flip: h.dir < 0, rot: lean});
}

function advDrawMark(g, SX, SY, z, t){
  const m = ADV.mark; if (!m) return; const out = m.end ? (t - m.end) / .3 : 0; if (out >= 1){ ADV.mark = null; return; }
  const X = SX(m.x), Y = SY(m.y), a = 1 - out, k = Math.min(1, (t - m.t0) / .35), p = .5 + .5 * Math.sin(t * 6);
  g.save(); g.translate(X, Y); g.scale(1, AK * .72); g.lineWidth = 3;
  if (k < 1){ g.globalAlpha = (1 - k) * a; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, 10 + 28 * k, 0, TAU); g.stroke(); }
  g.globalAlpha = .9 * a; g.strokeStyle = '#ff5fb8'; g.lineWidth = 3.5; g.beginPath(); g.arc(0, 0, 13 + 2 * p, 0, TAU); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(255,140,205,.5)'; g.beginPath(); g.arc(0, 0, 6.5, 0, TAU); g.fill();
  g.restore();
}
/* ---------- controls: joystick (bottom-left), or tap / hold-and-drag on the map to fly there, keys on a computer, four skill buttons ---------- */
function advScreenToWorld(e){
  const r = qs('#ja').getBoundingClientRect(), z = ADV.z;
  let x = ADV.cam.x + (e.clientX - r.left - ADV.W / 2) / z, y = ADV.cam.y + (e.clientY - r.top - ADV.H * CAM_Y) / (z * AK);
  const rr = Math.hypot(x, y), lim = WORLD_R - 40; if (rr > lim){ x *= lim / rr; y *= lim / rr; }
  return {x, y};
}
function advJoyRest(){ const J = ADV.joy; J.id = null; J.on = false; J.dx = J.dy = 0; const k = qs('#ja-knob'), b = qs('#ja-joy'); if (k) k.style.transform = ''; if (b) b.classList.remove('on'); }
function advTapTo(e, first){
  const {x, y} = advScreenToWorld(e);
  ADV.hero.tgt = {x, y};
  if (first || !ADV.mark || ADV.mark.end) ADV.mark = {x, y, t0: ADV.t, end: 0}; else { ADV.mark.x = x; ADV.mark.y = y; }
}
function advInit(){
  const el = qs('#ja'), T = ADV.tap, J = ADV.joy, jb = qs('#ja-joy'), knob = qs('#ja-knob'), RJ = 54;
  const joyC = () => { const r = jb.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const joyMove = e => { const [cx, cy] = joyC(); let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy); if (l > RJ){ dx = dx / l * RJ; dy = dy / l * RJ; } J.dx = dx / RJ; J.dy = dy / RJ; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  const grab = e => { try { el.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); };
  el.addEventListener('pointerdown', e => {
    if (!ADV.on || e.target.closest('button') || e.target.closest('.ja-top')) return;
    if (ADV.aim){ if (ADV.aim.id === null){ ADV.aim.id = e.pointerId; advAimTo(e); grab(e); } return; }
    const [cx, cy] = joyC();
    if (J.id === null && Math.hypot(e.clientX - cx, e.clientY - cy) < 88){ J.id = e.pointerId; J.on = true; jb.classList.add('on'); joyMove(e); grab(e); return; }
    if (T.id !== null) return; T.id = e.pointerId; advTapTo(e, true); grab(e);
  });
  el.addEventListener('pointermove', e => { if (!ADV.on) return;
    if (ADV.aim && e.pointerId === ADV.aim.id){ advAimTo(e); e.preventDefault(); }
    else if (e.pointerId === J.id){ joyMove(e); e.preventDefault(); }
    else if (e.pointerId === T.id){ advTapTo(e, false); e.preventDefault(); } });
  const up = e => {
    if (ADV.aim && e.pointerId === ADV.aim.id){ if (e.type === 'pointerup') advDrop(); else ADV.aim.id = null; }
    if (e.pointerId === J.id) advJoyRest();
    if (e.pointerId === T.id) T.id = null; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  /* skill 4: tap the button, then touch the map where it should fall (drag to adjust, let go to drop) — or drag straight from the button */
  const met = qs('#ja-sk3');
  met.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); if (ADV.aim){ advAimCancel(); return; } advAimStart(); if (ADV.aim){ ADV.aim.btn = e.pointerId; try { met.setPointerCapture(e.pointerId); } catch (er) {} } });
  met.addEventListener('pointermove', e => { const a = ADV.aim; if (!a || a.btn !== e.pointerId) return; const r = met.getBoundingClientRect(); if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) > r.width * .8){ a.drag = true; advAimTo(e); } });
  met.addEventListener('pointerup', e => { e.stopPropagation(); const a = ADV.aim; if (a && a.btn === e.pointerId){ a.btn = null; if (a.drag) advDrop(); } });
  met.addEventListener('pointercancel', e => { const a = ADV.aim; if (a && a.btn === e.pointerId) a.btn = null; });
  const b0 = qs('#ja-sk0');
  b0.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); if (!ADV.on || ADV.sk[0] > 0 || ADV.spin || ADV.hold0) return;
    ADV.hold0 = {t0: ADV.rt, id: e.pointerId, fired: false}; b0.classList.add('holding'); try { b0.setPointerCapture(e.pointerId); } catch (er) {} });
  const rel0 = e => { const H0 = ADV.hold0; if (!H0 || H0.id !== e.pointerId) return; ADV.hold0 = null; b0.classList.remove('holding'); b0.style.setProperty('--ch', '0deg'); if (e.type === 'pointerup' && !H0.fired) advSkill(0); };
  b0.addEventListener('pointerup', rel0); b0.addEventListener('pointercancel', rel0); b0.addEventListener('lostpointercapture', rel0);
  for (const k of [2]){ const b = qs('#ja-sk' + k); b.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); advSkill(k); }); }
  const orb = qs('#ja-sk1');
  orb.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); try { orb.setPointerCapture(e.pointerId); } catch (er) {} advChargeStart(); });
  const fire = e => { e.stopPropagation(); advChargeEnd(); };
  orb.addEventListener('pointerup', fire); orb.addEventListener('pointercancel', fire); orb.addEventListener('lostpointercapture', fire);
  el.querySelectorAll('.ja-sk').forEach(b => { if (!b.querySelector('.ja-cdn')){ const n = document.createElement('b'); n.className = 'ja-cdn'; b.appendChild(n); } });
  qs('#ja-books').querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); advBookSet(+b.dataset.b); }));
  const tb = (id, fn) => qs(id).addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); fn(); const b = qs(id); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); });
  tb('#ja-t0', advBeacon); tb('#ja-t1', advBarrage); tb('#ja-t3', advUlt);
  qs('#ja-home').addEventListener('click', () => advClose());
  const KM = {ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down'};
  addEventListener('keydown', e => { if (!ADV.on) return; if (KM[e.code]){ ADV.keys[KM[e.code]] = true; e.preventDefault(); return; }
    if (e.code === 'KeyQ' && !e.repeat){ advBookSet(ADV.book === 1 ? 2 : 1); return; }
    if (ADV.book === 2){ if (e.repeat) return; if (e.code === 'Digit1' || e.code === 'KeyJ') advBeacon(); else if (e.code === 'Digit2' || e.code === 'KeyK') advBarrage(); else if (e.code === 'Digit3' || e.code === 'Digit4' || e.code === 'KeyU') advUlt(); return; }
    if (false){}
    else if ((e.code === 'Digit1' || e.code === 'KeyJ') && !e.repeat){ if (!ADV.hold0 && !ADV.spin && !(ADV.sk[0] > 0)) ADV.hold0 = {t0: ADV.rt, id: 'key', fired: false}; } else if ((e.code === 'Digit2' || e.code === 'KeyK') && !e.repeat) advChargeStart(); else if (e.code === 'Digit3' || e.code === 'KeyL') advSkill(2); else if ((e.code === 'Digit4' || e.code === 'KeyU') && !e.repeat){ if (ADV.aim) advAimCancel(); else advAimStart(); } else if (e.code === 'Escape') advAimCancel(); });
  addEventListener('keyup', e => { if (KM[e.code]) ADV.keys[KM[e.code]] = false; if ((e.code === 'Digit1' || e.code === 'KeyJ') && ADV.hold0 && ADV.hold0.id === 'key'){ const H0 = ADV.hold0; ADV.hold0 = null; qs('#ja-sk0').style.setProperty('--ch', '0deg'); if (!H0.fired) advSkill(0); } if (ADV.on && (e.code === 'Digit2' || e.code === 'KeyK')) advChargeEnd(); });
  addEventListener('resize', () => { if (ADV.on) advResize(); });
  document.addEventListener('visibilitychange', () => { ADV.last = performance.now(); });
}

/* ===================== progression: kill monsters → the boss comes ===================== */
function advNeed(stage){ return 20 + stage * 5; }
function advBanner(small, big, ms){
  const ban = qs('#ja-banner'); ban.querySelector('small').textContent = small; ban.querySelector('b').textContent = big;
  ban.hidden = false; ban.classList.remove('go'); void ban.offsetWidth; ban.classList.add('go'); clearTimeout(ADV.banT); ADV.banT = setTimeout(() => { ban.hidden = true; }, ms || 3200);
}
function advBossUI(){
  const el = qs('#ja-boss'), B = ADV.boss; if (!el) return;
  el.classList.toggle('fight', !!B);
  if (B){ const k = Math.max(0, B.hp) / B.maxhp; qs('#ja-bname').textContent = SPECIES.boss.name; qs('#ja-bfill').style.width = (k * 100).toFixed(1) + '%'; qs('#ja-bcount').textContent = Math.ceil(k * 100) + '%'; }
  else { qs('#ja-bname').textContent = 'Stage ' + ADV.stage + ' · Boss'; qs('#ja-bfill').style.width = (Math.min(1, ADV.kills / ADV.need) * 100).toFixed(1) + '%'; qs('#ja-bcount').textContent = ADV.kills + '/' + ADV.need; }
}
function advKill(m){
  if (ADV.boss) return;
  ADV.kills++; if (ADV.kills >= ADV.need) advBossSpawn(); advBossUI();
}
function advNewMon(sp, x, y){
  return {sp, x, y, hx: x, hy: y, tx: x, ty: y, st: 'idle', wait: .5, dir: Math.random() < .5 ? 1 : -1, ph: Math.random(), alertT: -9, seen: -99, hit: -9, hp: SPECIES[sp].hp, kx: 0, ky: 0, dead: 0, born: ADV.t, pull: 0, shown: -9, stack: 0, stackT: -9};
}
function advBossSpawn(){
  /* above her on screen — the view reaches farthest that way — or the nearest free direction to it */
  const h = ADV.hero, t = ADV.t; let x = h.x, y = h.y;
  let best = null;   /* the screen is tall: up to 470 above/below her, at most 300 to the side; pick the most open spot */
  for (const d of [1, .8, 1.15]) for (let k = 0; k < 16; k++){ const a = -Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .4, cx = h.x + Math.cos(a) * 300 * d, cy = h.y + Math.sin(a) * 470 * d;
    if (Math.hypot(cx, cy) > WORLD_R - 280) continue;
    const n = ADV.map.props.reduce((c, p) => c + (p.col && Math.hypot(p.x - cx, (p.y - cy) * 1.25) < p.r + 190 ? 1 : 0), 0), sc = n * 10 + k * .5 + Math.abs(d - 1) * 4;
    if (!best || sc < best.sc) best = {x: cx, y: cy, sc}; }
  if (best){ x = best.x; y = best.y; } else { x = h.x * .85; y = h.y * .85; }
  const S = SPECIES.boss, hp = Math.round(S.hp * (1 + .45 * (ADV.stage - 1))), m = advNewMon('boss', x, y);
  Object.assign(m, {boss: true, hp, maxhp: hp, born: t, next: t + 2.8, spawnT: -9});
  ADV.mons.push(m); ADV.boss = m; advShakeAdd(.45); advBuzz(35);
  for (let q = 0; q < 34; q++){ const a = Math.random() * TAU, v = 80 + Math.random() * 260; ADV.fx.push({k: q % 2 ? 'petal' : 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - 60, col: q % 3 ? 'pink' : 'w', t0: t, d: .7 + Math.random() * .5, s: 12 + Math.random() * 12, hz: 20, rot: Math.random() * 6}); }
  ADV.fx.push({k: 'shock', x, y, r: 320, t0: t, d: .7}); advImpact(x, y, 1.4, {d: 10});
  advBanner('Stage ' + ADV.stage + ' boss', S.name); aInit(); snd('ult'); advBossUI();
}
function advBossStep(m, dt){
  const t = ADV.t; if (t - m.born < 1.3) return;
  if (t < m.next) return;
  m.next = t + Math.max(2.3, 3.4 - .25 * (ADV.stage - 1)); m.spawnT = t;
  const alive = ADV.mons.filter(o => o.minion && !o.dead).length, n = Math.min(3, 12 - alive);
  for (let i = 0; i < n; i++){ const a = Math.PI / 2 + (Math.random() - .5) * 2.6, d = 130 + Math.random() * 70, sp = ['slime', 'slime', 'mush', 'bomb'][(Math.random() * 4) | 0];
    const o = advNewMon(sp, m.x + Math.cos(a) * d, m.y + Math.sin(a) * d * .7); o.minion = true; o.kx = Math.cos(a) * 240; o.ky = Math.sin(a) * 180; o.seen = t; ADV.mons.push(o);
    for (let q = 0; q < 6; q++) ADV.fx.push({k: 'spark', x: o.x, y: o.y, vx: (Math.random() - .5) * 120, vy: -40 - Math.random() * 80, col: 'pink', t0: t, d: .45, s: 10 + Math.random() * 8, hz: 30}); }
  if (n){ aInit(); snd('pop', 4); }
}
function advBossDie(m){
  const t = ADV.t; m.dead = t; m.gone = true; ADV.boss = null;
  for (let q = 0; q < 60; q++){ const a = Math.random() * TAU, v = 90 + Math.random() * 380; ADV.fx.push({k: q % 3 ? 'petal' : 'spark', x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - 90, col: q % 2 ? 'pink' : 'w', t0: t, d: .8 + Math.random() * .6, s: 14 + Math.random() * 16, hz: 120 + Math.random() * 120, rot: Math.random() * 6}); }
  ADV.fx.push({k: 'boom', x: m.x, y: m.y, r: 240, t0: t, d: 1, hz: 150, big: true}, {k: 'shock', x: m.x, y: m.y, r: 420, t0: t, d: .8}, {k: 'shock', x: m.x, y: m.y, r: 260, t0: t + .12, d: .6}, {k: 'pillar', x: m.x, y: m.y, t0: t, d: .45});
  advShakeAdd(.7); advPunch(.06); advBuzz(70); ADV.stop = ADV.rt + .12; advImpact(m.x, m.y, 1.8, {d: 10});
  ADV.stage++; ADV.kills = 0; ADV.need = advNeed(ADV.stage);
  advBanner('Boss defeated!', 'Stage ' + ADV.stage, 3400); aInit(); snd('ult_hit'); snd('combo', 8); advBossUI();
}
function advDrawBoss(g, m, SX, SY, z, t){
  const S = SPECIES.boss, im = ADV.img.boss, spawning = t - m.spawnT < .9, R = ADV_BOSS[spawning ? 'boss1' : 'boss0'], R0 = ADV_BOSS.boss0;
  const h = S.h * z * R[3] / R0[3], w = h * R[2] / R[3], X = SX(m.x), Y = SY(m.y), rise = Math.min(1, (t - m.born) / 1.3), e = 1 - Math.pow(1 - rise, 3);
  g.save(); g.translate(X, Y); g.scale(1, AK * .55); const gr = g.createRadialGradient(0, 0, 0, 0, 0, S.rad * 1.6 * z); gr.addColorStop(0, `rgba(255,110,200,${.42 + .12 * Math.sin(t * 3)})`); gr.addColorStop(1, 'rgba(255,110,200,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, S.rad * 1.6 * z, 0, TAU); g.fill(); g.restore();
  if (!im) return;
  g.save(); if (rise < 1){ g.beginPath(); g.rect(X - w, Y - h * 1.6, w * 2, h * 1.6 + 6 * z); g.clip(); }
  const sh = t - m.hit < .16 ? Math.sin((t - m.hit) * 80) * 2.5 * z : 0, top = Y - h * .97 + (1 - e) * h;
  g.drawImage(im, R[0], R[1], R[2], R[3], X - w / 2 + sh, top, w, h);
  if (t - m.hit < .12){ g.globalCompositeOperation = 'lighter'; g.globalAlpha = .35 * (1 - (t - m.hit) / .12); g.drawImage(im, R[0], R[1], R[2], R[3], X - w / 2 + sh, top, w, h); }
  g.restore();
}

/* ===================== skill book 2 ===================== */
function advBookSet(b){
  if (ADV.book === b) return; ADV.book = b; advAimCancel();
  if (ADV.hero && ADV.hero.charge){ ADV.hero.charge = null; qs('#ja-sk1').classList.remove('charging', 'full'); }
  ADV.hold0 = null; qs('#ja-sk0').classList.remove('holding');
  qs('#ja-skills1').hidden = b !== 1; qs('#ja-skills2').hidden = b !== 2;
  qs('#ja-books').querySelectorAll('button').forEach(x => x.classList.toggle('on', +x.dataset.b === b));
  advB2UI(); [0, 1, 2, 3].forEach(advSkUI);
}
function advB2UI(){
  const b0 = qs('#ja-t0'), b1 = qs('#ja-t1'), b3 = qs('#ja-t3'); if (!b0) return;
  const f0 = ADV.bch > 0 ? 0 : Math.min(...ADV.brech) / B2CD[0];
  b0.style.setProperty('--cd', (Math.min(1, f0) * 360).toFixed(1) + 'deg'); b0.classList.toggle('cool', f0 > 0);
  b0.querySelectorAll('.ja-pips i').forEach((p, i) => p.classList.toggle('off', i >= ADV.bch)); advCdNum(b0, ADV.bch > 0 ? 0 : Math.min(...ADV.brech), 'b0');
  [[b1, 1], [b3, 2]].forEach(([b, k]) => { const f = ADV.b2cd[k] / ADV.b2max[k]; b.style.setProperty('--cd', (Math.min(1, f) * 360).toFixed(1) + 'deg'); b.classList.toggle('cool', f > 0); advCdNum(b, ADV.b2cd[k], 'b' + k); });
  b1.classList.toggle('live', !!ADV.barrage);
}
/* 1 — the star beacon: set it down where she stands; every 2 seconds it sends two pink stars of light out in drifting curves */
function advBeacon(){
  if (!ADV.on || ADV.bch <= 0) return; advAimCancel();
  const h = ADV.hero, t = ADV.t; ADV.bch--; ADV.brech.push(B2CD[0]);
  ADV.beacons.push({x: h.x, y: h.y + 4, t0: t, d: 30, next: t + .8, flash: -9, landed: false});
  while (ADV.beacons.length > 3) advBeaconBreak(ADV.beacons.shift());
  h.cast = t; advCastFx('#ffc94d'); advBuzz(10); aInit(); snd('special'); advB2UI();
}
function advStar(x, y, hz, a, o){ ADV.stars.push(Object.assign({x, y, hz, a, sp: 520, curve: 0, t0: ADV.t, life: 1.4, dmg: 45, pierce: 2, hit: new Set(), rot: Math.random() * 6, size: 1}, o)); }
/* 2 — the star barrage: she powers up in a pink aura, then fires stars non-stop for 8 seconds at the closest monsters */
function advBarrage(){
  if (!ADV.on || ADV.b2cd[1] > 0 || ADV.barrage) return; advAimCancel();
  const t = ADV.t; ADV.barrage = {t0: t, charge: .9, d: 8, next: t + .9, n: 0, out: false};
  ADV.b2cd[1] = ADV.b2max[1] = B2CD[1]; ADV.hero.cast = t; advCastFx('#ff5fc0'); advB2UI(); advBuzz(12); aInit(); snd('booster');
}
/* ult — star rain: a cut-in of her dashing across, then pink stars of David fall all over the screen */
function advUlt(){
  if (!ADV.on || ADV.b2cd[2] > 0 || ADV.ult) return; advAimCancel();
  ADV.ult = {phase: 'cut', rt0: ADV.rt, n: 0, max: 46, next: 0, drops: []};
  ADV.b2cd[2] = ADV.b2max[2] = B2CD[2]; ADV.hero.cast = ADV.t; advB2UI();
  const c = qs('#ja-cut'); c.hidden = false; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); clearTimeout(ADV.cutT); ADV.cutT = setTimeout(() => { c.hidden = true; c.classList.remove('go'); }, 1150);
  advCastFx('#9a5cff'); advBuzz(25); aInit(); snd('ult');
}
function advB2Step(dt){
  const t = ADV.t, h = ADV.hero;
  for (let k = 1; k < 3; k++) if (ADV.b2cd[k] > 0) ADV.b2cd[k] = Math.max(0, ADV.b2cd[k] - dt);
  if (ADV.brech.length) ADV.brech = ADV.brech.map(v => v - dt).filter(v => { if (v <= 0){ ADV.bch = Math.min(3, ADV.bch + 1); return false; } return true; });
  /* beacons */
  for (let i = ADV.beacons.length - 1; i >= 0; i--){ const b = ADV.beacons[i];
    if (t - b.t0 > b.d){ ADV.beacons.splice(i, 1); advBeaconBreak(b); continue; }
    if (!b.landed && t - b.t0 > .3){ b.landed = true; ADV.fx.push({k: 'shock', x: b.x, y: b.y, r: 120, t0: t, d: .35}); advDust(b.x, b.y, 60); advGust(b.x, b.y, 120, 220); advShakeAdd(.12); advBuzz(14); aInit(); snd('clink'); }
    if (t >= b.next){ b.next += 2; b.flash = t; for (let q = 0; q < 6; q++){ const a = Math.random() * TAU; ADV.fx.push({k: 'spark', x: b.x, y: b.y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 60 - 40, col: q % 2 ? 'gold' : 'pink', t0: t, d: .35, s: 10, hz: 62}); } for (let q = 0; q < 2; q++) advStar(b.x, b.y, 62, Math.random() * TAU, {curve: (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * 1.1), sp: 470 + Math.random() * 130, life: 1.7, dmg: 48, pierce: 3}); if (Math.random() < .5){ aInit(); snd('atk_magic'); } } }
  /* barrage */
  const B = ADV.barrage;
  if (B){ const age = t - B.t0;
    if (age > B.charge + B.d){ ADV.barrage = null; ADV.fx.push({k: 'shock', x: h.x, y: h.y, r: 160, t0: t, d: .35}); }
    else if (age < B.charge){ ADV.zpHold = Math.max(ADV.zpHold, .035 * age / B.charge); if (Math.random() < dt * 30){ const a = Math.random() * TAU, r = 90 + Math.random() * 60; ADV.fx.push({k: 'suck', x: h.x, y: h.y, hz: 60, a, r, t0: t, d: .3}); } if (Math.random() < dt * 40){ const a = Math.random() * TAU; ADV.fx.push({k: 'spark', x: h.x + Math.cos(a) * 40, y: h.y + Math.sin(a) * 20, vx: -Math.cos(a) * 20, vy: -90 - Math.random() * 90, col: Math.random() < .7 ? 'pink' : 'w', t0: t, d: .5, s: 8 + Math.random() * 8, hz: 10}); } }
    else while (t >= B.next){ if (!B.out){ B.out = true; ADV.fx.push({k: 'shock', x: h.x, y: h.y, r: 240, t0: t, d: .4}); ADV.flashes.push({x: h.x, y: h.y, r: 220, t0: t, d: .35}); advShakeAdd(.28); advPunch(.03); advStopFor(.04); advBuzz(30); aInit(); snd('special'); }
      B.next += .07; B.n++;
      const w = advWand(), near = ADV.mons.filter(m => !m.dead && Math.hypot(m.x - h.x, m.y - h.y) < 760).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y)).slice(0, 3);
      const tg = near[(Math.random() * near.length) | 0]; let a = tg ? Math.atan2(tg.y - w.y, tg.x - w.x) : Math.atan2(h.ay, h.ax); a += (Math.random() - .5) * .35;
      advStar(w.x, w.y, w.hz, a, {sp: 900, life: .95, dmg: 18, pierce: 1, size: .72, curve: (Math.random() - .5) * .5});
      ADV.fx.push({k: 'muzzle', x: w.x, y: w.y, hz: w.hz, a: Math.atan2(Math.sin(a) * AK, Math.cos(a)), t0: t, d: .08, s: .4}); if (B.n % 3 === 0) advShakeAdd(.025);
      if (B.n % 4 === 1){ aInit(); snd('atk_magic'); } } }
  /* stars in flight */
  for (let i = ADV.stars.length - 1; i >= 0; i--){ const s = ADV.stars[i];
    s.a += s.curve * dt; s.x += Math.cos(s.a) * s.sp * dt; s.y += Math.sin(s.a) * s.sp * dt; s.rot += dt * 8;
    let gone = t - s.t0 > s.life || Math.hypot(s.x, s.y) > WORLD_R + 80;
    if (!gone) for (const m of ADV.mons){ if (m.dead || s.hit.has(m)) continue; if (Math.hypot(m.x - s.x, (m.y - s.y) * 1.15) < 34 + advRad(m)){ s.hit.add(m); advDamage(m, s.dmg, s.x - Math.cos(s.a) * 10, s.y - Math.sin(s.a) * 10, 70); if (--s.pierce <= 0){ gone = true; break; } } }
    if (gone){ ADV.stars.splice(i, 1); if (s.hit.size) advImpact(s.x, s.y, .05, {nodecal: true}); for (let q = 0; q < 4; q++) ADV.fx.push({k: 'spark', x: s.x, y: s.y, vx: (Math.random() - .5) * 90, vy: (Math.random() - .5) * 60, col: q % 2 ? 'pink' : 'w', t0: t, d: .3, s: 8 * s.size + 4, hz: s.hz}); } }
  /* ult */
  const U = ADV.ult;
  if (U){ if (U.phase === 'cut') ADV.zpHold = Math.max(ADV.zpHold, .04);
    if (U.phase === 'cut'){ if (ADV.rt - U.rt0 > .95){ U.phase = 'rain'; U.next = t; ADV.fx.push({k: 'screenflash', t0: t, d: .3}); advShakeAdd(.2); advBuzz(30); aInit(); snd('special'); } }
    else {
      const z = ADV.z, cx = ADV.cam.x, cy = ADV.cam.y, hw = ADV.W / 2 / z * .9, up = ADV.H * CAM_Y / (z * AK) * .88, dn = ADV.H * (1 - CAM_Y) / (z * AK) * .85;
      while (U.n < U.max && t >= U.next){ U.n++; U.next += .055;
        const vis = ADV.mons.filter(m => !m.dead && Math.abs(m.x - cx) < hw && m.y > cy - up && m.y < cy + dn), m = vis.length && Math.random() < .4 ? vis[(Math.random() * vis.length) | 0] : null;
        U.drops.push({x: m ? m.x + (Math.random() - .5) * 40 : cx + (Math.random() * 2 - 1) * hw, y: m ? m.y + (Math.random() - .5) * 30 : cy - up + Math.random() * (up + dn), t0: t, fall: .3, hit: false, rot: (Math.random() - .5) * .5, s: .85 + Math.random() * .4}); }
      for (const d of U.drops) if (!d.hit && t - d.t0 >= d.fall){ d.hit = true;
        if (d.big){ advHitArea(d.x, d.y, 320, 260 + Math.random() * 60, 260); advImpact(d.x, d.y, 1.8, {glyph: d.rot, d: 6}); ADV.fx.push({k: 'shock', x: d.x, y: d.y, r: 520, t0: t, d: .7}, {k: 'shock', x: d.x, y: d.y, r: 320, t0: t + .1, d: .5}, {k: 'pillar', x: d.x, y: d.y, t0: t, d: .45}); advShakeAdd(.75); advPunch(.07); advStopFor(.11); advBuzz(70); aInit(); snd('ult_hit'); snd('boom'); continue; }
        advHitArea(d.x, d.y, 115, 130 + Math.random() * 40, 150); advImpact(d.x, d.y, .4, {glyph: d.rot, d: 3.2}); advShakeAdd(.05);
        for (let q = 0; q < 6; q++){ const a = Math.random() * TAU, v = 60 + Math.random() * 160; ADV.fx.push({k: 'spark', x: d.x, y: d.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5 - 60, col: q % 2 ? 'pink' : 'w', t0: t, d: .4, s: 10 + Math.random() * 8, hz: 6}); }
        if (U.n % 3 === 0){ aInit(); snd('hit'); } }
      if (U.n >= U.max && !U.fin){ U.fin = true; const vis = ADV.mons.filter(m => !m.dead && Math.abs(m.x - cx) < hw && m.y > cy - up && m.y < cy + dn); let fx = cx, fy = cy; if (vis.length){ fx = vis.reduce((a, m) => a + m.x, 0) / vis.length; fy = vis.reduce((a, m) => a + m.y, 0) / vis.length; } U.drops.push({x: fx, y: fy, t0: t + .35, fall: .5, hit: false, rot: 0, s: 3.2, big: true}); }
      U.drops = U.drops.filter(d => t - d.t0 < d.fall + (d.big ? 1 : .7));
      if (U.fin && !U.drops.length) ADV.ult = null; } }
  if (ADV.book === 2) advB2UI();
}
/* ---------- drawing for book 2 ---------- */
function advDrawBeaconGround(g, b, SX, SY, z, t){
  const age = t - b.t0, a = Math.min(1, age / .25) * Math.min(1, (b.d - age) / .6 + .0001), fl = Math.max(0, 1 - (t - b.flash) / .35); if (a <= 0) return;
  const X = SX(b.x), Y = SY(b.y), r = 58 * z;
  g.save(); g.translate(X, Y); g.scale(1, AK); g.globalAlpha = a;
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.6); gr.addColorStop(0, `rgba(255,170,225,${.5 + .3 * fl})`); gr.addColorStop(1, 'rgba(255,120,200,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 1.6, 0, TAU); g.fill();
  g.strokeStyle = '#ff6fc4'; g.lineWidth = 2.6 * z + .6; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.rotate(t * .8); sakuraPath(g, r * .82); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6 * z + .4; g.stroke();
  g.restore();
}
function advDrawBeacon(g, b, SX, SY, z, t){
  const age = t - b.t0, a = Math.min(1, age / .25) * Math.min(1, (b.d - age) / .6 + .0001), fl = Math.max(0, 1 - (t - b.flash) / .35); if (a <= 0) return;
  const dropK = Math.min(1, age / .3), drop = age < .3 ? (1 - dropK * dropK) * 420 : age < .5 ? -Math.sin((age - .3) / .2 * Math.PI) * 14 : 0;
  const X = SX(b.x), Y = SY(b.y) - (62 + 6 * Math.sin(t * 2.4 + b.t0) + drop) * z, r = Math.max(9, 22 * z) * (1 + .25 * fl);
  g.save(); g.globalAlpha = a;
  const gb = g.createLinearGradient(X, Y, X, SY(b.y)); gb.addColorStop(0, `rgba(255,190,235,${.55 + .3 * fl})`); gb.addColorStop(1, 'rgba(255,140,210,0)'); g.fillStyle = gb; g.fillRect(X - r * .28, Y, r * .56, SY(b.y) - Y);
  const gg = g.createRadialGradient(X, Y, 0, X, Y, r * 2.6); gg.addColorStop(0, `rgba(255,150,220,${.6 + .3 * fl})`); gg.addColorStop(1, 'rgba(255,110,200,0)'); g.fillStyle = gg; g.beginPath(); g.arc(X, Y, r * 2.6, 0, TAU); g.fill();
  g.translate(X, Y); g.rotate(Math.sin(t * 1.3 + b.t0) * .25);
  twinkle(g, 0, 0, r); g.fillStyle = '#ff8fd3'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke();
  twinkle(g, 0, 0, r * .45); g.fillStyle = '#fff'; g.fill();
  g.restore();
}
function advDrawStar(g, s, SX, SY, z, t){
  const X = SX(s.x), Y = SY(s.y) - s.hz * z, r = Math.max(6, 15 * z) * s.size, tx = X - Math.cos(s.a) * s.sp * .09 * z, ty = Y - Math.sin(s.a) * s.sp * .09 * z * AK;
    g.save(); g.lineCap = 'round'; const tr = g.createLinearGradient(tx, ty, X, Y); tr.addColorStop(0, 'rgba(255,120,200,0)'); tr.addColorStop(1, 'rgba(255,150,220,.85)');
    g.strokeStyle = tr; g.lineWidth = r * 1.1; g.beginPath(); g.moveTo(tx, ty); g.lineTo(X, Y); g.stroke();
    const gg = g.createRadialGradient(X, Y, 0, X, Y, r * 2.2); gg.addColorStop(0, 'rgba(255,180,230,.8)'); gg.addColorStop(1, 'rgba(255,110,200,0)'); g.fillStyle = gg; g.beginPath(); g.arc(X, Y, r * 2.2, 0, TAU); g.fill();
    g.translate(X, Y); g.rotate(s.rot); twinkle(g, 0, 0, r); g.fillStyle = '#ffb0de'; g.fill(); twinkle(g, 0, 0, r * .5); g.fillStyle = '#fff'; g.fill();
  g.restore();
}
/* a power-up aura like a flame around her, flickering upward */
function advAura(g, cx, cy, rx, ry, t, k){
  if (k <= 0) return;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let L = 0; L < 3; L++){ const sc = 1 + L * .16, al = (.36 - L * .1) * k;
    g.beginPath();
    for (let i = 0; i <= 56; i++){ const a = i / 56 * TAU, s = Math.sin(a), up = Math.max(0, -s), n = Math.sin(a * 7 + t * (11 + L * 3)) * .5 + Math.sin(a * 13 - t * 17 + L) * .5;
      const x = cx + Math.cos(a) * rx * sc * (1 - up * .35), y = cy + s * ry * sc * (1 + up * up * (.45 + .3 * n) + .05 * n);
      i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath();
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy - ry * .3, ry * sc * 1.5); gr.addColorStop(0, 'rgba(255,170,230,0)'); gr.addColorStop(.55, `rgba(255,120,210,${al * .55})`); gr.addColorStop(1, `rgba(255,80,190,${al})`);
    g.fillStyle = gr; g.fill(); }
  g.restore();
}
/* a star of David: two interlaced triangles */
function hexagram(g, x, y, r, rot){
  g.beginPath();
  for (let k = 0; k < 2; k++){ for (let i = 0; i < 3; i++){ const a = rot - Math.PI / 2 + k * Math.PI / 3 + i * TAU / 3, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); }
}
function advDrawDrop(g, d, SX, SY, z, t){
  const age = t - d.t0, X = SX(d.x), Yg = SY(d.y), r = Math.max(22, 56 * z) * d.s, k = age / d.fall, Y = Yg - (1 - k * k) * 640 * z;
  g.save(); const st = g.createLinearGradient(X, Y - 150, X, Y); st.addColorStop(0, 'rgba(255,140,210,0)'); st.addColorStop(1, 'rgba(255,180,230,.8)'); g.fillStyle = st; g.fillRect(X - r * .22, Y - 150, r * .44, 150);
  const gg = g.createRadialGradient(X, Y, 0, X, Y, r * 1.9); gg.addColorStop(0, 'rgba(255,190,235,.75)'); gg.addColorStop(1, 'rgba(255,110,200,0)'); g.fillStyle = gg; g.beginPath(); g.arc(X, Y, r * 1.9, 0, TAU); g.fill();
  hexagram(g, X, Y, r, d.rot); g.fillStyle = 'rgba(255,175,225,.55)'; g.fill(); g.lineJoin = 'round'; g.strokeStyle = '#ff4fb0'; g.lineWidth = 3.4; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
  g.restore();
}
function advDrawUltGround(g, SX, SY, z, t){
  const U = ADV.ult; if (!U || U.phase !== 'rain') return;
  for (const d of U.drops){ const age = t - d.t0 - d.fall; if (age < 0) continue; const k = age / .7, X = SX(d.x), Yg = SY(d.y), r = Math.max(22, 56 * z) * d.s;
    g.save(); g.globalAlpha = 1 - k; const fr = r * (1.2 + 1.4 * k); const gf = g.createRadialGradient(X, Yg, 0, X, Yg, fr); gf.addColorStop(0, `rgba(255,240,250,${.9 * (1 - k)})`); gf.addColorStop(.4, 'rgba(255,130,210,.55)'); gf.addColorStop(1, 'rgba(255,100,200,0)');
    g.translate(X, Yg); g.scale(1, .5); g.fillStyle = gf; g.beginPath(); g.arc(0, 0, fr, 0, TAU); g.fill();
    hexagram(g, 0, 0, r * (1 + 1.2 * k), d.rot); g.strokeStyle = '#ff6fc4'; g.lineWidth = 3; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke();
    g.restore(); }
}

/* ===================== a living map: petals that fall and settle, butterflies, wind, ground marks, light ===================== */
const PART_COL = {petal: ['#ffb3d9', '#ffc9e3', '#ff9fcf', '#fff0f6'], leaf: ['#7fcf5a', '#5fb547', '#9be27a'], dirt: ['#9a7652', '#b8946a', '#7d5c3e'], ember: ['#ffd0ee']};
function advPart(k, x, y, hz, vx, vy, vz, o){
  if (ADV.parts.length > 340){ const i = ADV.parts.findIndex(q => q.rest); ADV.parts.splice(i >= 0 ? i : 0, 1); }
  const c = PART_COL[k], p = Object.assign({k, x, y, hz, vx, vy, vz, rot: Math.random() * 6, vr: (Math.random() - .5) * 9, ph: Math.random() * 6, col: c[(Math.random() * c.length) | 0], s: .8 + Math.random() * .5, rest: false, restT: 0, stay: k === 'dirt' ? 2.5 + Math.random() * 2 : 5 + Math.random() * 5, t0: ADV.t}, o || {});
  ADV.parts.push(p); return p;
}
function advDust(x, y, r){ ADV.fx.push({k: 'dust', x, y, r: Math.max(26, r), t0: ADV.t, d: .45}); }
function advDecal(k, x, y, r, d, rot){
  if (ADV.decals.length > 70) ADV.decals.shift();
  const R = Math.random, cracks = []; if (k === 'scorch' && r > 60) for (let i = 0; i < 6; i++){ const a = R() * TAU; cracks.push([a, .4 + R() * .6, (R() - .5) * .8]); }
  const em = []; for (let i = 0; i < (k === 'scorch' ? 3 + (r / 20 | 0) : 0); i++){ const a = R() * TAU, q = Math.sqrt(R()) * .8; em.push([Math.cos(a) * q, Math.sin(a) * q, .5 + R()]); }
  ADV.decals.push({k, x, y, r, d, t0: ADV.t, rot: rot || 0, cracks, em});
}
/* a blow on the ground: petals, leaves and dirt fly up and fall back, a mark is left, nearby plants shake, the grass lights up */
function advImpact(x, y, pw, o = {}){
  const t = ADV.t;
  if (pw >= .1){ const n = Math.round(5 + pw * 16);
    for (let i = 0; i < n; i++){ const a = Math.random() * TAU, v = (50 + Math.random() * 150) * (.6 + pw * .45), r = Math.random(), k = r < .45 ? 'petal' : r < .75 ? 'leaf' : 'dirt';
      advPart(k, x + Math.cos(a) * 10, y + Math.sin(a) * 8, 3, Math.cos(a) * v, Math.sin(a) * v * .8, 170 + Math.random() * 230 * (.5 + pw * .5)); } }
  for (let i = 0; i < Math.round(2 + pw * 6); i++){ const a = Math.random() * TAU, v = 40 + Math.random() * 140; advPart('ember', x, y, 6, Math.cos(a) * v, Math.sin(a) * v * .7, 120 + Math.random() * 220); }
  if (!o.nodecal) advDecal(o.glyph !== undefined ? 'glyph' : o.decal || 'scorch', x, y, o.glyph !== undefined ? 70 : 22 + pw * 70, o.d || 2.5 + pw * 2.5, o.glyph);
  advGust(x, y, 80 + pw * 170, 160 + pw * 300);
  const R = 110 + pw * 230;
  for (const p of ADV.map.props){ if (p.k === 'pond' || p.k === 'rock') continue; const d = Math.hypot(p.x - x, (p.y - y) * 1.2); if (d < R) p.wob = {t0: t, a: (1 - d / R) * (.03 + .04 * Math.min(1.5, pw)) * (p.k === 'bush' ? 1.7 : p.k === 'lantern' || p.k === 'crystal' || p.k === 'fence' ? .45 : 1)}; }
  ADV.flashes.push({x, y, r: 70 + pw * 170, t0: t, d: .3 + pw * .15});
  if (ADV.flashes.length > 40) ADV.flashes.shift();
}
/* wind from a blow or a passing wave: lifts what lies on the grass and scares the butterflies; `inner` = only beyond this radius */
function advGust(x, y, r, pw, inner){
  inner = inner || 0;
  for (const p of ADV.parts){ if (p.k === 'ember') continue; const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1; if (d > r || d < inner) continue;
    const f = pw * (1 - (d - inner) / Math.max(1, r - inner)) * (p.k === 'dirt' ? .5 : 1); p.vx += dx / d * f; p.vy += dy / d * f * .8; if (p.rest || p.hz < 4){ p.rest = false; p.vz = Math.max(p.vz, f * (.45 + Math.random() * .4)); p.hz = Math.max(p.hz, 1); } }
  for (const b of ADV.flies){ const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1; if (d < r + 60){ b.vx += dx / d * 260; b.vy += dy / d * 200; b.flee = ADV.t; } }
}
function advFly(any){
  const cx = ADV.cam ? ADV.cam.x : 0, cy = ADV.cam ? ADV.cam.y : 0, a = Math.random() * TAU, r = any ? Math.random() * 600 : 650 + Math.random() * 200;
  return {x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * .9, hz: 40 + Math.random() * 50, vx: 0, vy: 0, tx: cx, ty: cy, next: 0, ph: Math.random() * 6, col: ['#ffb3d9', '#fff3a8', '#d9c2ff', '#ffffff', '#ffc77a'][(Math.random() * 5) | 0], flee: -9};
}
function advLife(dt){
  const t = ADV.t, z = ADV.z, h = ADV.hero, cx = ADV.cam.x, cy = ADV.cam.y, hw = ADV.W / 2 / z, up = ADV.H * CAM_Y / (z * AK), dn = ADV.H * (1 - CAM_Y) / (z * AK);
  /* sakura petals drifting down over the whole garden */
  const airborne = ADV.parts.reduce((n, p) => n + (p.amb && !p.rest ? 1 : 0), 0);
  if (airborne < 22 && Math.random() < dt * 3.2) advPart('petal', cx + (Math.random() * 2.4 - 1.2) * hw, cy - up + Math.random() * (up + dn), 260 + Math.random() * 240, 22 + Math.random() * 22, 4 + Math.random() * 10, -30 - Math.random() * 18, {amb: true});
  const moving = h.mag > .3;
  for (let i = ADV.parts.length - 1; i >= 0; i--){ const p = ADV.parts[i];
    if (p.rest){
      if (moving){ const dx = p.x - h.x, dy = p.y - h.y, d = Math.hypot(dx, dy); if (d < 70 && p.k !== 'dirt'){ p.rest = false; p.hz = 2; p.vz = 60 + Math.random() * 70; p.vx = dx / (d || 1) * 90 + h.ax * 60; p.vy = dy / (d || 1) * 70 + h.ay * 40; } }
      if (p.rest && t - p.restT > p.stay) ADV.parts.splice(i, 1);
      continue; }
    const light = p.k === 'petal' || p.k === 'leaf';
    p.vz -= (light ? 380 : 980) * dt; if (light && p.vz < -60) p.vz = -60;
    if (light){ p.x += Math.sin(t * 2.2 + p.ph) * 26 * dt; p.vx += (24 - p.vx) * Math.min(1, dt * .6); p.vy *= 1 - Math.min(1, dt * .8); }
    else { p.vx *= 1 - Math.min(1, dt * .4); p.vy *= 1 - Math.min(1, dt * .4); }
    p.x += p.vx * dt; p.y += p.vy * dt; p.hz += p.vz * dt; p.rot += p.vr * dt;
    if (p.hz <= 0){ p.hz = 0;
      if (p.k === 'ember'){ ADV.parts.splice(i, 1); continue; }
      if (p.k === 'dirt' && p.vz < -160){ p.vz = -p.vz * .32; p.vx *= .55; p.vy *= .55; }
      else { p.rest = true; p.restT = t; p.vx = p.vy = p.vz = 0; } }
    if (Math.abs(p.x - cx) > hw * 2.2 || p.y < cy - up * 1.6 || p.y > cy + dn * 2.2) ADV.parts.splice(i, 1); }
  /* butterflies */
  for (const b of ADV.flies){
    if (Math.abs(b.x - cx) > hw * 1.6 || b.y < cy - up * 1.3 || b.y > cy + dn * 1.6){ Object.assign(b, advFly(false)); continue; }
    const dh = Math.hypot(b.x - h.x, b.y - h.y);
    if (dh < 110){ b.vx += (b.x - h.x) / (dh || 1) * 500 * dt; b.vy += (b.y - h.y) / (dh || 1) * 400 * dt; b.flee = t; }
    if (t > b.next){ b.next = t + 1.5 + Math.random() * 2.5; const a = Math.random() * TAU, r = 60 + Math.random() * 200; b.tx = b.x + Math.cos(a) * r; b.ty = b.y + Math.sin(a) * r * .8; }
    const sp = t - b.flee < 1.2 ? 200 : 70, dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy) || 1;
    b.vx += (dx / d * sp - b.vx) * Math.min(1, dt * 1.8); b.vy += (dy / d * sp - b.vy) * Math.min(1, dt * 1.8);
    b.x += (b.vx + Math.sin(t * 5 + b.ph) * 30) * dt; b.y += (b.vy + Math.cos(t * 4 + b.ph) * 20) * dt; b.hz = 45 + Math.sin(t * 2.6 + b.ph) * 22 + (t - b.flee < 1.2 ? 40 : 0); }
  for (let i = ADV.flashes.length - 1; i >= 0; i--) if (t - ADV.flashes[i].t0 > ADV.flashes[i].d) ADV.flashes.splice(i, 1);
  for (let i = ADV.decals.length - 1; i >= 0; i--) if (t - ADV.decals[i].t0 > ADV.decals[i].d) ADV.decals.splice(i, 1);
}
/* trees and bushes breathe with the wind (they lean, never grow) and shake after a blow */
function advSway(p, t){
  let a = 0;
  if (p.k === 'tree' || p.k === 'tree2' || p.k === 'bush') a = (p.k === 'bush' ? .016 : .011) * Math.sin(t * 1.1 + p.x * .011) + .005 * Math.sin(t * 2.3 + p.y * .013);
  if (p.wob){ const k = t - p.wob.t0; if (k > 1.4) p.wob = null; else a += p.wob.a * Math.exp(-3.6 * k) * Math.sin(16 * k); }
  return a;
}
function advPondLife(g, p, X, Y, w, h, t){
  const cx = X, cy = Y + h * .42 - h * .55;
  g.save(); g.beginPath(); g.ellipse(cx, cy, w * .3, h * .22, 0, 0, TAU); g.clip();
  for (let i = 0; i < 3; i++){ const ph = t * .45 + i / 3 + (p.x & 7) * .1, k = ph % 1, R = mulb((Math.floor(ph) * 31 + i * 7 + p.x) | 0), rx = cx + (R() - .5) * w * .4, ry = cy + (R() - .5) * h * .28;
    g.globalAlpha = .55 * (1 - k); g.strokeStyle = '#ffffff'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(rx, ry, 3 + k * w * .09, (3 + k * w * .09) * .45, 0, 0, TAU); g.stroke(); }
  for (let i = 0; i < 4; i++){ const a = .5 + .5 * Math.sin(t * 3 + i * 1.9 + p.y), sx = cx + Math.sin(i * 2.3 + p.x) * w * .18, sy = cy + Math.cos(i * 1.7) * h * .1;
    g.globalAlpha = .7 * a; g.fillStyle = '#fff'; twinkle(g, sx, sy, 2.4 + a * 1.6); g.fill(); }
  g.restore();
}
function advDrawDecals(g, SX, SY, z, t){
  for (const d of ADV.decals){ const age = t - d.t0, a = Math.pow(1 - age / d.d, 1.4), X = SX(d.x), Y = SY(d.y), r = d.r * z; if (a <= 0 || X + r < -20 || X - r > ADV.W + 20) continue;
    g.save(); g.translate(X, Y); g.scale(1, AK * .78); g.globalAlpha = a;
    if (d.k === 'scorch'){
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, 'rgba(48,26,40,.5)'); gr.addColorStop(.6, 'rgba(60,40,30,.28)'); gr.addColorStop(1, 'rgba(60,40,30,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(40,20,30,.45)'; g.lineWidth = 2; for (const [an, l, b] of d.cracks){ g.beginPath(); g.moveTo(Math.cos(an) * r * .2, Math.sin(an) * r * .2); g.lineTo(Math.cos(an + b * .3) * r * l * .6, Math.sin(an + b * .3) * r * l * .6); g.lineTo(Math.cos(an + b) * r * l, Math.sin(an + b) * r * l); g.stroke(); }
      const ea = Math.max(0, 1 - age / Math.min(2.2, d.d * .6)); if (ea > 0){ g.globalCompositeOperation = 'lighter'; for (const [ex, ey, es] of d.em){ const er = (3 + 3 * es) * (.6 + .4 * Math.sin(t * 9 + ex * 20)); g.globalAlpha = a * ea; g.drawImage(GLW.pink, ex * r - er * 2, ey * r - er * 2, er * 4, er * 4); } } }
    else if (d.k === 'glyph'){ g.rotate(0); hexagram(g, 0, 0, r * .9, d.rot); g.strokeStyle = `rgba(255,110,200,${.55})`; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.stroke(); }
    else if (d.k === 'splat'){ g.fillStyle = 'rgba(255,150,205,.45)'; for (let i = 0; i < 6; i++){ const an = i * 1.05 + d.x, q = r * (.3 + (i % 3) * .2); g.beginPath(); g.ellipse(Math.cos(an) * q, Math.sin(an) * q, r * .16, r * .09, an, 0, TAU); g.fill(); } }
    g.restore(); }
}
/* landed things (ground=true) or things in the air */
function advDrawParts(g, SX, SY, z, t, ground){
  const W = ADV.W, H = ADV.H;
  for (const p of ADV.parts){ const onGround = p.rest || p.hz < 1.5; if (onGround !== ground) continue;
    const X = SX(p.x), Y = SY(p.y) - p.hz * z; if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue;
    let a = 1; if (p.rest){ const k = (t - p.restT) / p.stay; a = k > .7 ? Math.max(0, 1 - (k - .7) / .3) : 1; }
    if (p.k === 'ember'){ const r = (3 + 3 * p.s) * Math.max(.6, z / .37); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .9; g.drawImage(GLW.pink, X - r * 2, Y - r * 2, r * 4, r * 4); g.restore(); continue; }
    const sc = Math.max(.75, z / .37) * p.s;
    g.save(); g.globalAlpha = a; g.translate(X, Y); g.rotate(p.rot); if (ground) g.scale(1, .55); else g.scale(1, .55 + .45 * Math.abs(Math.sin(t * 6 + p.ph)));
    g.fillStyle = p.col;
    if (p.k === 'petal'){ g.beginPath(); g.ellipse(0, 0, 4.4 * sc, 2.6 * sc, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-1.2 * sc, -.6 * sc, 1.8 * sc, .9 * sc, 0, 0, TAU); g.fill(); }
    else if (p.k === 'leaf'){ g.beginPath(); g.moveTo(-4.6 * sc, 0); g.quadraticCurveTo(0, -3.2 * sc, 4.6 * sc, 0); g.quadraticCurveTo(0, 3.2 * sc, -4.6 * sc, 0); g.fill(); }
    else { g.beginPath(); g.arc(0, 0, 2 * sc, 0, TAU); g.fill(); }
    g.restore(); }
}
/* light on the grass: lanterns and crystals, and every bright effect */
function advDrawLights(g, SX, SY, z, t, x0, x1, y0, y1){
  const W = ADV.W, H = ADV.H;
  const L = (x, y, r, rgb, a, add) => { if (a <= .01 || !(r > 0)) return; const X = SX(x), Y = SY(y), R = r * z; if (X + R < 0 || X - R > W || Y + R < 0 || Y - R > H) return;
    g.save(); if (add) g.globalCompositeOperation = 'lighter'; g.translate(X, Y); g.scale(1, AK * .8); const gr = g.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(.5, `rgba(${rgb},${a * .45})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.restore(); };
  for (const p of ADV.map.props){ if (p.x < x0 - 200 || p.x > x1 + 200 || p.y < y0 - 200 || p.y > y1 + 200) continue;
    if (p.k === 'lantern'){ const f = .85 + .1 * Math.sin(t * 7 + p.x) + .05 * Math.sin(t * 13 + p.y); L(p.x, p.y + 8, 130, '255,200,120', .2 * f); L(p.x, p.y + 8, 60, '255,225,160', .12 * f, true); }
    else if (p.k === 'crystal') L(p.x, p.y + 6, 120, '196,150,255', .16 + .05 * Math.sin(t * 1.8 + p.x * .01)); }
  for (const b of ADV.balls){ L(b.x, b.y, 60 + b.r * 2.4, '255,120,200', .3); L(b.x, b.y, 30 + b.r, '255,220,240', .18, true); }
  for (const s of ADV.stars) L(s.x, s.y, 46 * s.size, '255,140,210', .22);
  for (const b of ADV.beacons){ const fl = Math.max(0, 1 - (t - b.flash) / .35); L(b.x, b.y, 110, '255,140,210', .22 + .2 * fl); }
  for (const m of ADV.meteors){ const k = Math.min(1, (t - m.t0) / m.d); L(m.x, m.y, 80 + 220 * k, '255,120,200', .4 * k); }
  if (ADV.ult) for (const d of ADV.ult.drops){ const k = (t - d.t0) / d.fall; if (k >= 0 && k < 1) L(d.x, d.y, (50 + 90 * k) * (d.big ? 2.5 : 1), '255,150,215', .38 * k); }
  for (const f of ADV.flashes){ const k = (t - f.t0) / f.d; L(f.x, f.y, f.r * (.6 + .6 * k), '255,170,225', .5 * (1 - k)); L(f.x, f.y, f.r * .4, '255,235,245', .3 * (1 - k), true); }
  const h = ADV.hero; if (h.charge){ const w = advWand(), k = Math.min(1, (t - h.charge.t0) / 1.2); L(w.x, w.y, 70 + 60 * k, '255,120,200', .25 + .15 * k); }
  if (ADV.barrage) L(h.x, h.y, 130, '255,120,210', .3);
  if (ADV.spin) L(h.x, h.y, 160, '255,150,220', .35);
}
/* shadows on the grass under things in the air */
function advFxShadow(g, it, SX, SY, z, t){
  const o = it.o; let r = 0, a = .2;
  if (it.fx === 'star'){ r = 10 * o.size; a = .18; }
  else if (it.fx === 'ball'){ r = o.r * .9 + 6; a = .24; }
  else if (it.fx === 'beacon'){ r = 16; a = .2; }
  else if (it.fx === 'drop'){ const k = Math.max(0, Math.min(1, (t - o.t0) / o.fall)); r = (18 + 30 * k) * (o.big ? 2.6 : 1); a = .1 + .25 * k; }
  if (!r) return;
  g.fillStyle = `rgba(40,0,50,${a})`; g.beginPath(); g.ellipse(SX(o.x), SY(o.y), r * z, r * z * .38, 0, 0, TAU); g.fill();
}
function advDrawFlies(g, SX, SY, z, t){
  const sc = Math.max(.7, z / .37);
  for (const b of ADV.flies){ const X = SX(b.x), Yg = SY(b.y), Y = Yg - b.hz * z; if (X < -20 || X > ADV.W + 20 || Y < -20 || Y > ADV.H + 20) continue;
    g.fillStyle = 'rgba(30,50,20,.18)'; g.beginPath(); g.ellipse(X, Yg, 4 * sc, 1.6 * sc, 0, 0, TAU); g.fill();
    const f = Math.abs(Math.sin(t * 19 + b.ph)), dir = b.vx >= 0 ? 1 : -1;
    g.save(); g.translate(X, Y); g.scale(dir, 1); g.fillStyle = b.col; g.strokeStyle = 'rgba(80,20,60,.55)'; g.lineWidth = .8;
    for (const s of [-1, 1]){ g.beginPath(); g.ellipse(s * 3.4 * sc * f, -1.6 * sc, 3.4 * sc * f + .5, 2.8 * sc, s * .35, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.ellipse(s * 2.4 * sc * f, 1.6 * sc, 2.2 * sc * f + .4, 1.8 * sc, -s * .3, 0, TAU); g.fill(); g.stroke(); }
    g.fillStyle = '#4a2a40'; g.fillRect(-.7, -3 * sc, 1.4, 6 * sc);
    g.restore(); }
}

/* ===================== the feel of the skills: weight, punch, a signature on every cast ===================== */
function advShakeAdd(a){ ADV.trauma = Math.min(1, ADV.trauma + a); }
function advPunch(a){ ADV.zp = Math.min(.1, ADV.zp + a); }
function advStopFor(s){ ADV.stop = Math.max(ADV.stop, ADV.rt + s); }
function advBuzz(ms){ if (ADV.rt - ADV.buzzT < .07) return; ADV.buzzT = ADV.rt; buzz(ms); }
/* every cast: the wand flares and a magic circle opens at her feet */
function advCastFx(col){
  const h = ADV.hero, t = ADV.t, w = advWand();
  ADV.fx.push({k: 'castring', x: h.x, y: h.y, t0: t, d: .5, col}, {k: 'wandflash', x: w.x, y: w.y, hz: w.hz, t0: t, d: .25});
  for (let i = 0; i < 8; i++){ const a = Math.random() * TAU; ADV.fx.push({k: 'spark', x: h.x + Math.cos(a) * 30, y: h.y + Math.sin(a) * 18, vx: Math.cos(a) * 30, vy: -60 - Math.random() * 80, col: 'pink', t0: t, d: .5, s: 8 + Math.random() * 6, hz: 10}); }
}
function advBeaconBreak(b){
  const t = ADV.t;
  for (let q = 0; q < 14; q++){ const a = Math.random() * TAU, v = 60 + Math.random() * 160; ADV.fx.push({k: 'spark', x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - 50, col: q % 2 ? 'gold' : 'pink', t0: t, d: .5, s: 10 + Math.random() * 8, hz: 62}); }
  for (let q = 0; q < 6; q++){ const a = Math.random() * TAU; advPart('petal', b.x, b.y, 60, Math.cos(a) * 80, Math.sin(a) * 60, 80 + Math.random() * 80); }
  ADV.flashes.push({x: b.x, y: b.y, r: 120, t0: t, d: .3}); aInit(); snd('ice');
}
function advDrawGroundFx(g, SX, SY, z, t){
  for (const f of ADV.fx){ if (f.k !== 'castring') continue; const k = (t - f.t0) / f.d; if (k < 0 || k > 1) continue;
    const X = SX(f.x), Y = SY(f.y), r = (24 + 96 * Math.sqrt(k)) * z;
    g.save(); g.translate(X, Y); g.scale(1, AK); g.globalAlpha = 1 - k;
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.75, 'rgba(255,200,235,.25)'); gr.addColorStop(1, 'rgba(255,200,235,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.strokeStyle = f.col; g.lineWidth = 4 * z + 1; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.6 * z + .5; g.beginPath(); g.arc(0, 0, r * .9, 0, TAU); g.stroke();
    g.rotate(k * 1.4); sakuraPath(g, r * .72); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.4 * z + .4; g.stroke();
    g.restore(); }
}
/* seconds left on a waiting button, and a shine the moment it is back */
function advCdNum(b, rem, key){
  const n = b.querySelector('.ja-cdn'), was = ADV.cdWas || (ADV.cdWas = {}); if (!n) return;
  const txt = rem >= 1 ? String(Math.ceil(rem)) : ''; if (n.textContent !== txt) n.textContent = txt;
  if (was[key] > 0 && !(rem > 0)){ b.classList.remove('ready'); void b.offsetWidth; b.classList.add('ready'); }
  was[key] = rem;
}
