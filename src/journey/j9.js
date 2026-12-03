/* ===== Journey — part 9: heroes (choose, show, react, battle) and the hero bag (styles & items) ===== */
const HEROES = [
  {id: 'ivy', name: 'Ivy', role: 'The Archer', line: 'Sharp eyes, steady hands — she never misses a mine.', col: '#1fa3c4', fx: 'arrow'},
  {id: 'volt', name: 'Volt', role: 'Lord of Lightning', line: 'Strikes fast. Wins louder.', col: '#3d7bff', fx: 'bolt'},
  {id: 'ronin', name: 'Ronin', role: 'The Dark Samurai', line: 'Silent, patient — and deadly precise.', col: '#d0283c', fx: 'slash'},
  {id: 'sakura', name: 'Sakura', role: 'Star Magician', line: 'Sparkles first, questions later!', col: '#ff5fb0', fx: 'magic'},
  {id: 'shade', name: 'Shade', role: 'The Shadow', line: 'Unseen. Unstoppable.', col: '#8b5cff', fx: 'shadow'},
];
/* pose rectangles in each hero atlas: x, y, w, h, feet (0..1 across the pose) */
const HATLAS = {"ivy": {"idle": [4, 4, 260, 440, 0.45], "cheer": [272, 4, 268, 440, 0.388], "hurt": [548, 4, 287, 404, 0.494], "win": [843, 4, 264, 445, 0.551], "scared": [1115, 4, 248, 425, 0.546], "attack": [1371, 4, 330, 436, 0.877]}, "volt": {"idle": [4, 4, 295, 440, 0.498], "cheer": [307, 4, 299, 455, 0.399], "hurt": [614, 4, 300, 397, 0.476], "win": [922, 4, 290, 455, 0.544], "scared": [1220, 4, 245, 405, 0.558], "attack": [1473, 4, 326, 395, 0.613]}, "ronin": {"idle": [4, 4, 247, 440, 0.55], "cheer": [259, 4, 262, 422, 0.469], "hurt": [529, 4, 270, 401, 0.512], "win": [807, 4, 277, 425, 0.578], "scared": [1092, 4, 242, 414, 0.555], "attack": [1342, 4, 317, 417, 0.827]}, "sakura": {"idle": [4, 4, 299, 440, 0.468], "cheer": [311, 4, 267, 444, 0.325], "hurt": [586, 4, 306, 425, 0.431], "win": [900, 4, 299, 459, 0.528], "scared": [1207, 4, 249, 424, 0.566], "attack": [1464, 4, 330, 414, 0.836]}, "shade": {"idle": [4, 4, 289, 440, 0.518], "cheer": [301, 4, 291, 422, 0.398], "hurt": [600, 4, 284, 398, 0.509], "win": [892, 4, 290, 440, 0.552], "scared": [1190, 4, 242, 402, 0.359], "attack": [1440, 4, 319, 403, 0.106]}};
/* outfit recolors: hue range of the outfit → new hue (degrees); s/l multipliers */
const SV = (from, a, b, c) => [{id: 'classic', n: 'Classic'}, Object.assign({from, lv: 4, c: 250}, a), Object.assign({from, lv: 9, c: 400}, b), Object.assign({from, lv: 14, c: 600}, c)];
const STYLES = {
  ivy: SV([165, 250], {id: 'crimson', n: 'Crimson', to: 352}, {id: 'royal', n: 'Royal', to: 275}, {id: 'gold', n: 'Golden', to: 44, s: 1.1, l: 1.08}),
  volt: SV([195, 250], {id: 'inferno', n: 'Inferno', to: 12}, {id: 'royal', n: 'Royal', to: 278}, {id: 'emerald', n: 'Emerald', to: 145}),
  ronin: SV([335, 375], {id: 'azure', n: 'Azure', to: 215}, {id: 'jade', n: 'Jade', to: 150}, {id: 'gold', n: 'Golden', to: 42, l: 1.12}),
  sakura: SV([290, 350], {id: 'lilac', n: 'Lilac', to: 265}, {id: 'sky', n: 'Sky', to: 200}, {id: 'mint', n: 'Mint', to: 160}),
  shade: SV([245, 300], {id: 'crimson', n: 'Crimson', to: 350}, {id: 'toxic', n: 'Toxic', to: 105}, {id: 'frost', n: 'Frost', to: 195, l: 1.15}),
};
const HITEMS = [
  {id: 'aura_gold', slot: 'aura', n: 'Golden Aura', d: 'A warm golden glow with sparkles', lv: 3, c: 200, col: '#ffd25a'},
  {id: 'crown', slot: 'hat', n: 'Royal Crown', d: 'Fit for a mine-sweeping king', lv: 5, c: 350},
  {id: 'buddy', slot: 'pet', n: 'Bomb Buddy', d: 'A tiny bomb pal floats by your side', lv: 8, c: 500},
  {id: 'aura_storm', slot: 'aura', n: 'Storm Aura', d: 'Crackling blue energy', lv: 10, c: 300, col: '#7ff0ff'},
  {id: 'halo', slot: 'hat', n: 'Halo', d: 'A shining golden ring', lv: 12, c: 400},
  {id: 'aura_bloom', slot: 'aura', n: 'Blossom Aura', d: 'Pink petals drift around you', lv: 15, c: 300, col: '#ff8cd2'},
];
const heroOf = id => HEROES.find(h => h.id === id) || HEROES[0];
const playerLevel = () => Math.max(1, Object.keys(PR.s || {}).length + 1);
function look(){ PR.look = PR.look || {}; const L = PR.look[PR.hero] || (PR.look[PR.hero] = {style: 'classic'}); return L; }
function owned(k){ PR.own = PR.own || {}; return !!PR.own[k]; }

/* ---------- art: atlas loading, recolor, poses, portraits ---------- */
const HART = {};
function heroArt(id){
  if (HART[id]) return HART[id].p;
  const a = HART[id] = {img: null, sty: {}, p: null};
  a.p = new Promise(res => { const im = new Image(); im.onload = () => { a.img = im; res(a); }; im.onerror = () => res(a); im.src = 'img/hero_' + id + '.webp'; });
  return a.p;
}
function rgb2hsl(r, g, b){ r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn){ const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
function hsl2rgb(h, s, l){ h = ((h % 360) + 360) % 360 / 360; if (!s) return [l * 255, l * 255, l * 255];
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]; }
/* the atlas with an outfit style applied (made once, then cached) */
function styled(id, sid){
  const a = HART[id]; if (!a || !a.img) return null;
  const st = (STYLES[id] || []).find(s => s.id === sid);
  if (!st || !st.from) return a.img;
  if (a.sty[sid]) return a.sty[sid];
  const c = document.createElement('canvas'); c.width = a.img.width; c.height = a.img.height; const g = c.getContext('2d'); g.drawImage(a.img, 0, 0);
  try {
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data, [h0, h1] = st.from;
    for (let i = 0; i < px.length; i += 4){
      if (px[i + 3] < 8) continue;
      let [h, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]); if (h1 > 360 && h < h1 - 360) h += 360;
      if (s < .22 || l < .08 || l > .95 || h < h0 || h > h1) continue;
      const k = Math.min(1, Math.min(h - h0, h1 - h) / 12);           /* soft edge of the hue range */
      const nh = st.to + (h - (h0 + h1) / 2) * .35, [r, gg, b] = hsl2rgb(nh, Math.min(1, s * (st.s || 1)), Math.min(1, l * (st.l || 1)));
      px[i] = px[i] + (r - px[i]) * k; px[i + 1] = px[i + 1] + (gg - px[i + 1]) * k; px[i + 2] = px[i + 2] + (b - px[i + 2]) * k;
    }
    g.putImageData(d, 0, 0);
  } catch (e) { return a.img; }
  return (a.sty[sid] = c);
}
function heroSrc(id){ const a = HART[id]; return a && a.img ? a.img : null; }
/* draw one pose with its feet at (x, y), idle pose height = h */
function drawPose(g, id, pose, x, y, h, o){
  const src = heroSrc(id, o && o.style), R = (HATLAS[id] || {})[pose] || (HATLAS[id] || {}).idle; if (!src || !R) return null;
  const k = h / ((HATLAS[id].idle || R)[3]), w = R[2] * k, hh = R[3] * k, fx = (R[4] + .5) / 2;
  const sx = o && o.sx || 1, sy = o && o.sy || 1, flip = o && o.flip;
  g.save(); g.translate(x, y); if (o && o.rot) g.rotate(o.rot); g.scale(flip ? -sx : sx, sy);
  if (o && o.alpha != null) g.globalAlpha = o.alpha;
  g.drawImage(src, R[0], R[1], R[2], R[3], -w * fx, -hh, w, hh);
  if (pose === 'idle' && !(o && o.still)) drawLife(g, id, w, hh, -w * fx);
  g.restore();
  return {x: x - w * fx * (flip ? -1 : 1), y: y - hh, w, h: hh, top: y - hh};
}
/* ---------- alive, never inflating: the hero stands still; cloth sways and their magic glows (idle pose) ----------
   cloth: polygons (u, v across the idle pose) of loose cloth or hair, stretched gently away from the body, wave running down;
   glow: small lights on weapons and eyes; glint: a light that runs along a weapon now and then */
const HLIFE = {
  volt: {cloth: [[[.21, .40], [.12, .42], [.05, .50], [0, .60], [0, .83], [.08, .88], [.20, .86], [.28, .80], [.25, .70], [.17, .62], [.16, .52], [.22, .45]]], side: [-1],
    glow: [{u: .86, v: .17, r: .13, c: 'cyan', f: 'zap'}, {u: .82, v: .37, r: .12, c: 'cyan', f: 'zap'}, {u: .80, v: .57, r: .11, c: 'cyan', f: 'zap'}], arc: [[.87, .12], [.84, .3], [.8, .5], [.79, .74]]},
  ivy: {cloth: [[[.19, .44], [.12, .52], [.07, .62], [.03, .74], [.02, .81], [.12, .82], [.22, .76], [.24, .66], [.18, .60], [.16, .53]]], side: [-1],
    glow: [{u: .06, v: .30, r: .06, c: 'gold', f: 'tw'}], glint: [[.93, .23], [.86, .45], [.73, .80]]},
  ronin: {cloth: [[[.25, .55], [.16, .56], [.09, .61], [.04, .68], [.07, .74], [.16, .71], [.25, .66], [.28, .60]], [[.83, .60], [.90, .64], [.96, .75], [.90, .77], [.84, .71]]], side: [-1, 1],
    glow: [], glint: [[.96, .41], [.88, .46], [.80, .52]]},
  sakura: {cloth: [[[.23, .21], [.12, .25], [.04, .33], [0, .45], [.02, .56], [.10, .59], [.18, .56], [.23, .46], [.26, .33]], [[.23, .58], [.14, .62], [.11, .71], [.19, .73], [.26, .66]]], side: [-1, -1],
    glow: [{u: .90, v: .24, r: .15, c: 'pink', f: 'star'}]},
  shade: {cloth: [[[.31, .09], [.18, .09], [.09, .14], [.07, .23], [.15, .26], [.27, .21]], [[.31, .35], [.18, .35], [.07, .40], [.10, .45], [.24, .45]], [[.21, .59], [.10, .64], [.02, .71], [.06, .77], [.17, .76], [.26, .68]]], side: [-1, -1, -1],
    glow: [{u: .46, v: .275, r: .08, c: 'purple', f: 'eye'}, {u: .70, v: .28, r: .08, c: 'purple', f: 'eye'}, {u: .83, v: .53, r: .11, c: 'purple', f: 'flame'}]},
};
const CLOTH = {};
function clothLayer(id, i){
  const key = id + i; if (CLOTH[key] !== undefined) return CLOTH[key];
  const a = HART[id], R = HATLAS[id] && HATLAS[id].idle, poly = HLIFE[id].cloth[i]; if (!a || !a.img || !R) return null;
  const c = document.createElement('canvas'); c.width = R[2]; c.height = R[3]; const g = c.getContext('2d');
  g.beginPath(); poly.forEach(([u, v], q) => q ? g.lineTo(u * R[2], v * R[3]) : g.moveTo(u * R[2], v * R[3])); g.closePath(); g.fill();
  g.globalCompositeOperation = 'source-in'; g.drawImage(a.img, R[0], R[1], R[2], R[3], 0, 0, R[2], R[3]);
  const us = poly.map(p => p[0]), vs = poly.map(p => p[1]);
  return (CLOTH[key] = {cv: c, u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs)});
}
function drawLife(g, id, w, hh, ox){
  const L = HLIFE[id], R = HATLAS[id] && HATLAS[id].idle; if (!L || !R || w < 24) return; glowInit();
  const t = performance.now() / 1000, sw = w / R[2];
  L.cloth.forEach((poly, i) => {
    const c = clothLayer(id, i); if (!c) return;
    const side = L.side[i] || -1, px0 = c.u0 * R[2], pw = (c.u1 - c.u0) * R[2], dw0 = pw * sw, xin = side < 0 ? ox + c.u1 * w : ox + c.u0 * w;
    const n = Math.max(6, Math.min(40, Math.round((c.v1 - c.v0) * hh / 2.5)));
    for (let q = 0; q < n; q++){
      const a = c.v0 + (c.v1 - c.v0) * q / n, b = c.v0 + (c.v1 - c.v0) * (q + 1) / n, ramp = Math.pow(((a + b) / 2 - c.v0) / (c.v1 - c.v0), 1.15);
      const d = ramp * (.5 + .5 * Math.sin(t * 2.2 - (a + b) * 4.5 + i * 1.7)) * w * .035, dw = dw0 + d;
      g.drawImage(c.cv, px0, a * R[3], pw, (b - a) * R[3] + .5, side < 0 ? xin - dw : xin, -hh + a * hh, dw, (b - a) * hh + .6);
    }
  });
  const P = (u, v) => [ox + u * w, -hh + v * hh];
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const gl of L.glow || []){
    const [x, y] = P(gl.u, gl.v); let al = .45, r = gl.r * w;
    if (gl.f === 'zap') al = .3 + .25 * Math.sin(t * 13 + gl.v * 20) * Math.sin(t * 7.3 + gl.u * 9) + .15;
    else if (gl.f === 'eye') al = .45 + .25 * Math.sin(t * 1.6);
    else if (gl.f === 'flame') al = .35 + .18 * Math.sin(t * 9) * Math.sin(t * 5.1);
    else if (gl.f === 'star' || gl.f === 'tw') al = .4 + .3 * Math.sin(t * 2.4 + gl.u * 5);
    g.globalAlpha = Math.max(0, al); g.drawImage(GLW[gl.c] || GLW.w, x - r, y - r, r * 2, r * 2);
    if (gl.f === 'star' || gl.f === 'tw'){ const sr = r * (.35 + .12 * Math.sin(t * 3)); g.globalAlpha = Math.max(0, al) * .9; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, w * .008); g.beginPath(); for (let q = 0; q < 4; q++){ const an = t * .9 + q * Math.PI / 2; g.moveTo(x, y); g.lineTo(x + Math.cos(an) * sr, y + Math.sin(an) * sr); } g.stroke(); }
  }
  if (L.arc){ const ph = (t * .55) % 1; if (ph < .12){ const pts = L.arc.map(([u, v]) => P(u, v)); g.globalAlpha = 1 - ph / .12; g.strokeStyle = '#dff6ff'; g.lineWidth = Math.max(1, w * .01); g.beginPath();
    for (let q = 0; q < pts.length - 1; q++){ const [x0, y0] = pts[q], [x1, y1] = pts[q + 1]; for (let z = 0; z <= 4; z++){ const k = z / 4, j = z && z < 4 ? (Math.random() - .5) * w * .06 : 0; const xx = x0 + (x1 - x0) * k + j, yy = y0 + (y1 - y0) * k; q || z ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } } g.stroke(); } }
  if (L.glint){ const ph = (t / 3.4) % 1; if (ph < .22){ const k = ph / .22, seg = L.glint, m = (seg.length - 1) * k, q = Math.min(seg.length - 2, Math.floor(m)), f = m - q;
    const [x, y] = P(seg[q][0] + (seg[q + 1][0] - seg[q][0]) * f, seg[q][1] + (seg[q + 1][1] - seg[q][1]) * f), r = w * .09;
    g.globalAlpha = Math.sin(k * Math.PI) * .9; g.drawImage(GLW.w, x - r, y - r, r * 2, r * 2); } }
  g.restore();
}
/* square portrait of the idle pose's head, as a data URL for <img> and avatars */
const PORT = {};
function portrait(id, sid){
  const key = id + ':' + (sid || 'classic'); if (PORT[key]) return PORT[key];
  const src = heroSrc(id, sid), R = HATLAS[id] && HATLAS[id].idle; if (!src || !R) return '';
  const S = 160, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  const side = R[2] * .78, sx = R[0] + (R[2] - side) / 2, sy = R[1];
  g.drawImage(src, sx, sy, side, side, 0, 0, S, S);
  return (PORT[key] = c.toDataURL('image/png'));
}

/* one pose as an image (classic look), for other players' heroes in online games */
const POSEU = {};
function poseURL(id, pose, sid){
  const key = id + ':' + pose + ':' + (sid || ''); if (POSEU[key]) return POSEU[key];
  const a = HART[id], R = HATLAS[id] && HATLAS[id][pose]; if (!a || !a.img || !R) return '';
  const src = sid ? heroSrc(id, sid) || a.img : a.img;
  const c = document.createElement('canvas'); c.width = R[2]; c.height = R[3]; c.getContext('2d').drawImage(src, R[0], R[1], R[2], R[3], 0, 0, R[2], R[3]);
  return (POSEU[key] = c.toDataURL('image/png'));
}
/* ---------- items drawn around the hero ---------- */
function drawAura(g, it, cx, cy, h, t, a){
  const col = it.col, r = h * .62 * (1 + Math.sin(t * 2.2) * .05);
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, col + 'aa'); gr.addColorStop(.55, col + '44'); gr.addColorStop(1, col + '00');
  g.save(); g.globalAlpha = a == null ? 1 : a; g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
  for (let k = 0; k < 9; k++){ const ph = (t * .35 + k / 9) % 1, ang = k * 2.4 + t * .6, rr = h * (.18 + .3 * ((k * 37) % 10) / 10);
    const x = cx + Math.cos(ang) * rr, y = cy + h * .45 - ph * h * 1.05, s = (it.id === 'aura_bloom' ? 7 : 4) * (1 - ph) + 1.5;
    g.globalAlpha = (a == null ? 1 : a) * Math.sin(ph * Math.PI); g.fillStyle = it.id === 'aura_storm' ? '#e8ffff' : it.id === 'aura_bloom' ? '#ffd1ec' : '#fff6c8';
    g.beginPath(); if (it.id === 'aura_bloom') g.ellipse(x, y, s, s * .6, ang, 0, TAU); else g.arc(x, y, s, 0, TAU); g.fill(); }
  if (it.id === 'aura_storm' && Math.random() < .08){ g.globalAlpha = .9; g.strokeStyle = '#bff8ff'; g.lineWidth = 2; g.beginPath(); let x = cx + (Math.random() - .5) * h * .6, y = cy - h * .4; g.moveTo(x, y); for (let k = 0; k < 4; k++){ x += (Math.random() - .5) * 18; y += h * .12; g.lineTo(x, y); } g.stroke(); }
  g.restore();
}
function drawHat(g, it, box, t, scale){
  if (!box) return; const cx = box.x + box.w * .5, top = box.top + box.h * .02, s = box.h * .17 * (scale || 1);
  g.save(); g.translate(cx, top + Math.sin(t * 2) * 2);
  if (it.id === 'halo'){ g.globalCompositeOperation = 'lighter'; g.strokeStyle = '#ffe48a'; g.lineWidth = s * .16; g.shadowColor = '#ffd23f'; g.shadowBlur = 12; g.beginPath(); g.ellipse(0, -s * .3, s * .62, s * .2, 0, 0, TAU); g.stroke(); }
  else { const w = s * 1.1, hh = s * .72; g.translate(0, -hh * .55);
    const gr = g.createLinearGradient(0, -hh, 0, hh * .4); gr.addColorStop(0, '#fff1a8'); gr.addColorStop(.5, '#ffc21a'); gr.addColorStop(1, '#d98a00');
    g.fillStyle = gr; g.strokeStyle = '#7a4300'; g.lineWidth = Math.max(1.5, s * .07); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-w / 2, hh * .4); g.lineTo(-w / 2, -hh * .35); g.lineTo(-w / 4, hh * .02); g.lineTo(0, -hh * .62); g.lineTo(w / 4, hh * .02); g.lineTo(w / 2, -hh * .35); g.lineTo(w / 2, hh * .4); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ff2d55'; for (const [x, y] of [[-w / 2, -hh * .35], [0, -hh * .62], [w / 2, -hh * .35]]){ g.beginPath(); g.arc(x, y, s * .09, 0, TAU); g.fill(); }
    g.fillStyle = '#5ad1ff'; g.beginPath(); g.arc(0, hh * .12, s * .1, 0, TAU); g.fill(); }
  g.restore();
}
let BUDDY = null;
function drawBuddy(g, box, t, h){
  if (!box) return; if (!BUDDY){ BUDDY = new Image(); BUDDY.src = 'img/m_wave.webp'; }
  if (!BUDDY.complete || !BUDDY.naturalWidth) return;
  const bh = h * .34, bw = bh * BUDDY.naturalWidth / BUDDY.naturalHeight, x = box.x + box.w + bw * .1, y = box.top + box.h * .35 + Math.sin(t * 3) * bh * .08;
  g.drawImage(BUDDY, x, y, bw, bh);
}
/* everything equipped, around a pose drawn with feet at (x, y) */
function drawHeroFull(g, id, pose, x, y, h, t, o){ return drawPose(g, id, pose, x, y, h, o); }

/* ---------- the in-game stage: your hero vs. the bomb, with health bars ---------- */
const ST = {pose: 'idle', until: 0, opp: 'wave', oppUntil: 0, shots: [], fx: [], jump: 0, hurt: 0, ohurt: 0};
const ULTS = {ivy: ['Triple Shot', 'Storm of Arrows'], volt: ['Chain Spark', 'Wrath of Zeus'], ronin: ['Twin Slash', 'Crimson Moon'], sakura: ['Star Burst', 'Starlight Shower'], shade: ['Shadow Strike', 'Shadow Legion']};
function heroReact(kind){
  if (!G || !PR.hero) return;
  const t = NOW;
  const set = (p, d) => { ST.pose = p; ST.until = t + d; ST.jump = t; };
  const opp = (p, d) => { ST.opp = p; ST.oppUntil = t + d; };
  if (kind === 'combo'){ set('attack', .55); ST.atk = t; later(() => shoot(), 180); }
  else if (kind === 'gem') { if (ST.pose === 'idle' || ST.pose === 'scared') set('cheer', .7); }
  else if (kind === 'boom'){ set('hurt', 1.2); ST.hurt = t; opp('cheer', 1.3); if (G.hp) G.hp.meHit = t; }
  else if (kind === 'win'){ set('win', 99); opp('dizzy', 99); }
  else if (kind === 'lose'){ set('hurt', 99); opp('trophy', 99); }
  else if (kind === 'scared'){ set('scared', 99); }
}
/* streaks power the attacks: 1 = shot, 2 = special (named, 3 hits), 3 = ultimate (full-screen cut-in) */
function heroAttack(tier){
  if (!G || !PR.hero) return;
  if (!G.stage){ heroReact('combo'); return; }
  if (tier >= 3 && (ULT.k || NOW - (G.ultT || -99) < 12)) tier = 2;
  if (tier >= 3){ ultimate(); return; }
  heroReact('combo');
  if (tier < 2) return;
  const p = stageXY(), h = heroOf(PR.hero);
  later(() => shoot(true), 300); later(() => shoot(true), 430); snd('special');
  fxRing(ST.fx, NOW, p.hx, p.y - p.h * .45, p.h * .16, p.h * .55, h.col, 5, .45);
  if (!p.compact) fxText(ST.fx, NOW, GW / 2, p.y - p.h * .5, ULTS[PR.hero][0] + '!', '#ffe27a', 1.1, 22);
}
/* ---------- ultimates ---------- */
const ULT = {k: null, id: '', t0: 0, hit: false, to: 0, seed: 1};
function ultimate(){
  const id = PR.hero, h = heroOf(id), p = stageXY();
  G.ultT = NOW; ST.pose = 'attack'; ST.until = NOW + 2.7; ST.jump = NOW; ST.atk = NOW + .9;
  const s = G.stage; cutIn(qs('#jg-cut'), id, '', {top: s.y0 - 4, left: 0, width: GW, height: Math.max(60, BY - s.y0)});
  snd('ult'); buzz([15, 30, 15]);
  Object.assign(ULT, {k: h.fx, id, t0: NOW + .95, hit: false, done: false, seed: (Math.random() * 1e9) | 0});
}
/* the solo stage drives the shared ultimate renderer (j10) with one target: the bomb */
function ultBack(g, p){ if (ULT.k) ultLayer(g, ULT, true, {x: p.hx, y: p.y, h: p.h}, [{x: p.ox, y: p.y, h: p.h}], NOW, GW, GH); }
function ultFront(g, p){
  if (!ULT.k) return;
  const bx = p.ox, by = p.y - p.h * .42, H = p.h, col = heroOf(ULT.id).col;
  ultLayer(g, ULT, false, {x: p.hx, y: p.y, h: p.h}, [{x: p.ox, y: p.y, h: p.h}], NOW, GW, GH, () => {
    ST.ohurt = NOW; ST.opp = 'dizzy'; ST.oppUntil = NOW + 1.3; if (G.hp) G.hp.foeHit = NOW;
    fxImpact(ST.fx, NOW, bx, by, ULT.k, H * .9); fxRing(ST.fx, NOW, bx, by, H * .1, H * .6, col, 6, .5);
    snd('ult_hit'); buzz([30, 40, 60]);
  });
  if (ULT.done) ULT.k = null;
}
/* ---------- health bars ---------- */
function rrPath(g, x, y, w, h, r){ r = Math.min(r, h / 2, w / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function foeHP(){
  const B = G.B, L = G.L; if (G.ended && G.won) return 0;
  let k = openedSafe(B) / Math.max(1, B.safeTotal);
  if (L.goal === 'gems') k = Math.max(k, G.gemsGot / Math.max(1, L.gems));
  if (L.goal === 'ice'){ const n = iceLeft(B); if (B.placed && G.ice0 == null) G.ice0 = n; if (G.ice0) k = Math.max(k, 1 - n / G.ice0); }
  return Math.max(0, 1 - k);
}
function hpBar(g, x, y, w, v, trail, cols, name, right, segs, hit, small){
  const h = small ? 10 : 13, t = NOW, fl = t - hit < .35 ? 1 - (t - hit) / .35 : 0;
  g.save();
  g.font = (small ? 13 : 16) + "px 'Lilita One', Fredoka, sans-serif"; g.textBaseline = 'alphabetic'; g.textAlign = right ? 'right' : 'left'; g.lineJoin = 'round';
  g.lineWidth = 4; g.strokeStyle = '#1a0840'; g.strokeText(name, right ? x + w : x, y - 4); g.fillStyle = '#fff'; g.fillText(name, right ? x + w : x, y - 4);
  rrPath(g, x - 3, y - 3, w + 6, h + 6, 9); g.fillStyle = '#1a0840'; g.fill();
  rrPath(g, x, y, w, h, 6.5); g.fillStyle = '#3a2470'; g.fill();
  g.save(); rrPath(g, x, y, w, h, 6.5); g.clip();
  const seg = (a, b, style) => { const x0 = right ? x + w * (1 - b) : x + w * a; g.fillStyle = style; g.fillRect(x0, y, w * (b - a), h); };
  if (trail > v) seg(v, trail, '#fff6c8');
  if (v > 0){ const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]); seg(0, v, gr);
    g.fillStyle = 'rgba(255,255,255,.38)'; g.fillRect(right ? x + w * (1 - v) : x, y + 2, w * v, 3); }
  g.fillStyle = 'rgba(26,8,64,.85)'; for (let q = 1; q < segs; q++) g.fillRect(x + w * q / segs - 1, y, 2, h);
  if (fl){ g.globalAlpha = fl * .8; g.fillStyle = '#fff'; g.fillRect(x, y, w, h); }
  g.restore(); g.restore();
}
function drawBars(g, p){
  const s = G.stage, hp = G.hp || (G.hp = {me: 1, meT: 1, foe: 1, foeT: 1, meHit: -9, foeHit: -9}), dt = Math.min(.05, NOW - (hp.t || NOW)); hp.t = NOW;
  const me = Math.max(0, G.hearts) / 3, foe = foeHP();
  if (foe < hp.foe - .001 && NOW - hp.foeHit > .4) hp.foeHit = NOW;
  hp.me = me; hp.foe = foe;
  hp.meT = hp.meT > me ? Math.max(me, hp.meT - dt * (NOW - hp.meHit > .5 ? .9 : 0)) : me;
  hp.foeT = hp.foeT > foe ? Math.max(foe, hp.foeT - dt * (NOW - hp.foeHit > .45 ? .7 : 0)) : foe;
  if (p.compact){ const y = (s.y0 + s.y1) / 2 + 4, x0 = p.hx + p.h * .42, x1 = p.ox - p.h * .42, w = Math.max(40, (x1 - x0) / 2 - 10);
    hpBar(g, x0, y, w, me, hp.meT, ['#8dff6a', '#28b43c'], heroOf(PR.hero).name, false, 3, hp.meHit, true);
    hpBar(g, x1 - w, y, w, foe, hp.foeT, ['#ffa06a', '#e0283c'], G.L.boss ? 'Boom King' : 'Bomb', true, 1, hp.foeHit, true); return; }
  const w = Math.min(160, GW * .36), y = s.y0 + 26, m = 14;
  hpBar(g, m, y, w, me, hp.meT, ['#8dff6a', '#28b43c'], heroOf(PR.hero).name, false, 3, hp.meHit);
  hpBar(g, GW - m - w, y, w, foe, hp.foeT, ['#ffa06a', '#e0283c'], G.L.boss ? 'Boom King' : 'Bomb', true, 1, hp.foeHit);
}
function stageXY(){
  if (!G || !G.stage) return null; const s = G.stage, sh = s.y1 - s.y0;
  if (sh < 110){ const h = (sh - 4) * .98; return {h, hx: 14 + h * .32, ox: GW - 14 - h * .36, y: s.y1 - 2, compact: true}; }
  const h = (sh - 36) * .98; return {h, hx: GW * .24, ox: GW * .78, y: s.y1 - 2};
}
function shoot(quiet){
  const p = stageXY(); if (!p) return;
  const hero = heroOf(PR.hero); if (!quiet) snd('atk_' + hero.fx);
  ST.shots.push({fx: hero.fx, t0: NOW, d: hero.fx === 'bolt' ? .26 : .42, x0: p.hx + p.h * .25, y0: p.y - p.h * .62, x1: p.ox - p.h * .12, y1: p.y - p.h * .5, col: hero.col});
}
function drawStage(g){
  const p = stageXY(); if (!p || !PR.hero) return;
  const t = NOW; if (!HART[PR.hero]) heroArt(PR.hero);
  g.save(); g.beginPath(); g.rect(0, G.stage.y0 - 6, GW, BY - 4 - (G.stage.y0 - 6)); g.clip();
  if (ST.until && t > ST.until){ ST.pose = G.lowT && !G.ended ? 'scared' : 'idle'; ST.until = 0; }
  if (ST.oppUntil && t > ST.oppUntil){ ST.opp = 'wave'; ST.oppUntil = 0; }
  ultBack(g, p);
  /* soft floor glow */
  g.save(); g.globalAlpha = .35; const fl = g.createRadialGradient(p.hx, p.y, 0, p.hx, p.y, p.h * .5); fl.addColorStop(0, 'rgba(20,0,60,.55)'); fl.addColorStop(1, 'rgba(20,0,60,0)'); g.fillStyle = fl; g.fillRect(p.hx - p.h * .5, p.y - p.h * .15, p.h, p.h * .3); g.restore();
  /* the bomb on the right */
  const mi = MZIMG[ST.opp] || MZIMG.wave;
  if (mi && mi.complete && mi.naturalWidth){ const oh = p.h * .8, ow = oh * mi.naturalWidth / mi.naturalHeight, hit = t - ST.ohurt < .5 ? Math.sin((t - ST.ohurt) * 60) * 4 : 0;
    const ok = (t - ST.ohurt) / .45, rec = ok >= 0 && ok < 1 ? Math.sin(ok * Math.PI) * (1 - ok * .4) : 0;
    g.save(); g.translate(p.ox + hit + rec * p.h * .12, p.y); g.rotate(rec * .22); g.scale(-1, 1); g.drawImage(mi, -ow / 2, -oh, ow, oh);
    const fz = FUSE_AT[ST.opp] || FUSE_AT.wave, fx = -ow / 2 + fz[0] * ow, fy = -oh + fz[1] * oh, fr = oh * (.16 + .03 * Math.sin(t * 19) + .02 * Math.sin(t * 31));
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .75; g.drawImage(GLW.gold || GLW.w || mi, fx - fr, fy - fr, fr * 2, fr * 2); g.restore(); }
  /* your hero (glowing while the ultimate runs) */
  if (ULT.k){ const u = Math.max(0, t - ULT.t0 + .95), a = Math.min(1, u / .3) * (.6 + Math.sin(t * 14) * .15); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a;
    const gr = g.createRadialGradient(p.hx, p.y - p.h * .45, 0, p.hx, p.y - p.h * .45, p.h * .7); gr.addColorStop(0, heroOf(PR.hero).col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(p.hx - p.h * .7, p.y - p.h * 1.15, p.h * 1.4, p.h * 1.4); g.restore(); }
  const jk = (t - ST.jump) / .35, pop = jk >= 0 && jk < 1 ? Math.sin(jk * Math.PI) : 0;
  const shake = t - ST.hurt < .4 ? Math.sin((t - ST.hurt) * 70) * 5 : 0;
  const ak = ST.atk ? (t - ST.atk) / .42 : 9, lunge = ak >= 0 && ak < 1 ? Math.sin(ak * Math.PI) * p.h * .2 : 0;
  const kk = (t - ST.hurt) / .55, knock = kk >= 0 && kk < 1 ? -Math.sin(kk * Math.PI) * (1 - kk * .5) * p.h * .14 : 0;
  const hop = ST.pose === 'win' ? Math.abs(Math.sin(t * 4.2)) * p.h * .1 : 0;
  drawHeroFull(g, PR.hero, ST.pose, p.hx + shake + lunge + knock, p.y - pop * p.h * .06 - hop, p.h * .92, t, {rot: knock ? knock / p.h * .5 : lunge / p.h * .25});
  /* shots */
  for (let i = ST.shots.length - 1; i >= 0; i--){
    const s = ST.shots[i], k = Math.min(1, (t - s.t0) / s.d);
    if (k >= 1){ ST.shots.splice(i, 1); ST.ohurt = t; ST.opp = 'dizzy'; ST.oppUntil = t + .8; fxImpact(ST.fx, t, s.x1, s.y1, s.fx, p.h * .5); snd('hit'); if (G.hp) G.hp.foeHit = t; continue; }
    drawShot(g, s, k, s.x0, s.y0, s.x1, s.y1, t, p.h * .5);
  }
  ultFront(g, p);
  drawFxList(g, ST.fx, t, GW, GH);
  drawBars(g, p);
  g.restore();
}
const MZIMG = {};
const FUSE_AT = {wave: [.75, .08], cheer: [.70, .08], dizzy: [.52, .08], trophy: [.15, .12], scared: [.72, .06], point: [.72, .07]};
['wave', 'cheer', 'dizzy', 'trophy', 'scared', 'point'].forEach(k => { const im = new Image(); im.src = 'img/m_' + k + '.webp'; MZIMG[k] = im; });

/* ---------- first run: choose your hero, then sign up ---------- */
let OB = {i: 0};
function showOnboard(){
  G = null; showJ('onboard'); OB.i = Math.max(0, HEROES.findIndex(h => h.id === PR.hero));
  scene.start(qs('#jo .jo-scene')); HEROES.forEach(h => heroArt(h.id));
  obShow(0);
}
function obShow(dir){
  const h = HEROES[OB.i]; heroArt(h.id).then(() => { if (HEROES[OB.i] === h) scene.setHero(h.id, PR.look && PR.look[h.id] && PR.look[h.id].style); });
  qs('#jo-name').textContent = h.name; qs('#jo-role').textContent = h.role; qs('#jo-line').textContent = h.line;
  qs('#jo-go span').textContent = 'Play as ' + h.name; qs('#jo').style.setProperty('--hc', h.col);
  qs('#jo-dots').innerHTML = HEROES.map((x, k) => `<i class="${k === OB.i ? 'on' : ''}"></i>`).join('');
  const card = qs('#jo .jo-card'); card.classList.remove('in', 'l', 'r'); void card.offsetWidth; card.classList.add('in', dir < 0 ? 'l' : 'r');
}
function obStep(d){ OB.i = (OB.i + d + HEROES.length) % HEROES.length; snd('ui'); obShow(d); }
function obChoose(){
  const h = HEROES[OB.i], first = !PR.hero; PR.hero = h.id; look(); saveP(); snd('chest'); scene.react('win');
  if (first || !((JR.cloud && JR.cloud.user && JR.cloud.user()))) setTimeout(signupPopup, 450); else showHome(true);
}
function signupPopup(){
  const c = JR.cloud, ok = !!(c && c.ok()), u = ok && c.user(), nm = ((JR.player && JR.player()) || {}).name || '';
  const h = heroOf(PR.hero);
  const b = pop(`<div class="rib">Welcome, hero!</div>
    <div class="acc"><span class="pav big"><img alt="" src="${portrait(h.id)}"></span><span><b>${h.name}</b><small style="color:#7a5ac8">${h.role}</small></span></div>
    <label class="fld"><span>Your player name</span><input id="ja-name" maxlength="14" autocomplete="nickname" placeholder="Your nickname" value=""></label>
    ${u ? '<p class="psub">You are signed in — your progress is saved to the cloud ✓</p><div class="pbtns"><button class="pb green" data-a="go">Let\'s play!</button></div>'
      : ok ? `<p class="psub">Sign up to save your hero and progress, join the leaderboard and play online with friends.</p>
      <button class="pb gbtn" data-a="in"><i class="glogo"></i>Continue with Google</button>
      <button class="lnk2" data-a="guest">Play as a guest</button>
      <p class="legal">By signing up you agree to the <a href="terms.html" target="_blank" rel="noopener">Terms of Use</a> and the <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</p>`
      : '<div class="pbtns"><button class="pb green" data-a="go">Let\'s play!</button></div>'}`, 'acct');
  const inp = qs('#ja-name', b); inp.value = nm; inp.addEventListener('input', () => { JR.setName && JR.setName(inp.value); });
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
    if (!inp.value.trim()){ inp.focus(); inp.classList.remove('no'); void inp.offsetWidth; inp.classList.add('no'); snd('nope'); return; }
    if (k === 'in'){ PR.signup = 1; saveP(); c.signIn(); }
    else { PR.signup = 1; saveP(); closePop(); showHome(true); } };
}

/* ---------- choose your hero ---------- */
let BAGTAB = 'heroes';
function bagPopup(tab){
  BAGTAB = 'heroes'; if (!PR.hero) PR.hero = 'ivy';
  const id = PR.hero, lvl = playerLevel();
  let grid = '';
  grid = HEROES.map(h => `<button class="btile${h.id === id ? ' eq' : ''}" data-hero="${h.id}" style="--hc:${h.col}"><img alt="" src="${portrait(h.id)}"><b>${h.name}</b><small>${h.role}</small></button>`).join('');
  const b = pop(`<div class="rib gold">Choose your hero</div>
    <div class="bagtop"><canvas id="jbag-cv" width="300" height="300"></canvas><div class="bagwho"><b>${heroOf(id).name}</b><small>${heroOf(id).role}</small><em class="bagline">${esc(heroOf(id).line)}</em><span class="bagult">Ultimate: <b>${ULTS[id][1]}</b></span></div></div>
    <div class="bgrid">${grid}</div>
    <div class="pbtns"><button class="pb green" data-a="x">Done</button></div>`, 'bag');
  heroArt(id).then(() => bagPreview());
  b.onclick = e => {
    const hb = e.target.closest('[data-hero]'); if (hb){ PR.hero = hb.dataset.hero; look(); saveP(); snd('chest'); heroArt(PR.hero).then(() => { bagPopup(); scene.setHero(PR.hero); homeBadges(); }); return; }
    if (e.target.closest('[data-a]')) { closePop(); if (!qs('#jh').hidden) showHome(false); }
  };
}
function tileHTML(k, n, art, lv, c, eq, own, lvl, d){
  const locked = lv && lvl < lv, state = eq ? '<span class="tst eq">Equipped</span>' : own ? '<span class="tst">Equip</span>' : locked ? `<span class="tst lk">Level ${lv}</span>` : `<span class="tst buy">${COIN}${c}</span>`;
  return `<button class="btile${eq ? ' eq' : ''}${locked ? ' locked' : ''}" data-k="${k}" ${d ? `title="${esc(d)}"` : ''}>${art}<b>${n}</b>${state}</button>`;
}
function bagTile(k, el){
  const [kind, a, b2] = k.split(':'), L = look(), lvl = playerLevel(), msg = qs('#jr-pop .pmsg');
  let lv = 0, c = 0, apply;
  if (kind === 'style'){ const st = (STYLES[a] || []).find(s => s.id === b2); lv = st.lv || 0; c = st.c || 0; apply = () => { L.style = b2; }; }
  else { const it = HITEMS.find(x => x.id === a); lv = it.lv; c = it.c; apply = () => { L[it.slot] = L[it.slot] === it.id ? '' : it.id; }; }
  const free = !lv, have = free || owned(k);
  if (!have){
    if (lvl < lv){ el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); snd('nope'); msg.hidden = false; msg.textContent = `Unlocks at player level ${lv} — finish more levels!`; return; }
    if ((PR.coins | 0) < c){ el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); snd('nope'); msg.hidden = false; msg.textContent = `You need ${fmt(c - PR.coins)} more coins.`; return; }
    const from = PR.coins; PR.coins -= c; PR.own = PR.own || {}; PR.own[k] = 1; coinCount(from, PR.coins); snd('chest'); const r = el.getBoundingClientRect(); sparkBurst(r.left + r.width / 2, r.top + r.height / 2);
  } else snd('flag');
  apply(); saveP(); scene.setHero(PR.hero, L.style);
  setTimeout(() => bagPopup(), have ? 0 : 260);
}
let bagRAF = 0;
function bagPreview(){
  cancelAnimationFrame(bagRAF);
  const cv = qs('#jbag-cv'); if (!cv) return; const g = cv.getContext('2d'), t0 = performance.now();
  (function f(){ if (!qs('#jbag-cv') || qs('#jr-pop').hidden) return; const t = (performance.now() - t0) / 1000;
    g.clearRect(0, 0, 300, 300); drawHeroFull(g, PR.hero, 'idle', 150, 288, 250, t); bagRAF = requestAnimationFrame(f); })();
}

/* ---------- hero skills: the four powers, in each hero's own style ---------- */
const SKILLS = {
  ivy: {radar: ['Eagle Eye', 'Eagle Eye', 'An arrow reveals a 3×3 area'], light: ['Piercing Arrow', 'Pierce', 'One arrow opens a whole row'], bomb: ['Arrow Rain', 'Arrow Rain', 'A storm of arrows clears a 5×5 area'], shield: ['Feather Guard', 'Guard', 'Your next mine costs no heart']},
  volt: {radar: ['Static Spark', 'Spark', 'A spark reveals a 3×3 area'], light: ['Chain Lightning', 'Chain', 'Lightning opens a whole row'], bomb: ['Thunderstorm', 'Storm', 'Thunder clears a 5×5 area'], shield: ['Storm Aegis', 'Aegis', 'Your next mine costs no heart']},
  ronin: {radar: ['Focus Strike', 'Focus', 'A precise strike reveals a 3×3 area'], light: ['Blade Wind', 'Blade', 'One slash opens a whole row'], bomb: ['Thousand Cuts', '1000 Cuts', 'A flurry of slashes clears a 5×5 area'], shield: ['Iron Will', 'Iron Will', 'Your next mine costs no heart']},
  sakura: {radar: ['Star Sparkle', 'Sparkle', 'Magic reveals a 3×3 area'], light: ['Rainbow Beam', 'Rainbow', 'A rainbow opens a whole row'], bomb: ['Starfall', 'Starfall', 'Falling stars clear a 5×5 area'], shield: ['Heart Barrier', 'Heart', 'Your next mine costs no heart']},
  shade: {radar: ['Shadow Peek', 'Peek', 'Shadows reveal a 3×3 area'], light: ['Shadow Dash', 'Dash', 'A dash opens a whole row'], bomb: ['Eclipse', 'Eclipse', 'Darkness clears a 5×5 area'], shield: ['Smoke Veil', 'Veil', 'Your next mine costs no heart']},
};
const SV0 = '<svg viewBox="0 0 48 48">', SVZ = '</svg>';
const SKICON = {
  ivy: {
    radar: SV0 + '<path d="M4 24s8-12 20-12 20 12 20 12-8 12-20 12S4 24 4 24z" fill="#fff" stroke="#0e5a6e" stroke-width="2.5"/><circle cx="24" cy="24" r="7.5" fill="#1fa3c4"/><circle cx="24" cy="24" r="3.2" fill="#08303a"/><path d="M9 39 37 11" stroke="#ffd25a" stroke-width="3" stroke-linecap="round"/><path d="M37 11l-7 1 6 6z" fill="#ffd25a"/>' + SVZ,
    light: SV0 + '<path d="M4 24h34" stroke="#ffd25a" stroke-width="4.5" stroke-linecap="round"/><path d="M44 24 33 17v14z" fill="#fff3b0" stroke="#b7791f" stroke-width="2" stroke-linejoin="round"/><path d="M4 24l5-6M4 24l5 6M9 24l5-6M9 24l5 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M14 14h10M10 34h12" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>' + SVZ,
    bomb: SV0 + '<g stroke-linecap="round"><path d="M12 4v28M24 2v32M36 6v26" stroke="#ffd25a" stroke-width="3.4"/></g><path d="M12 40l-5-9h10zM24 42l-5-9h10zM36 38l-5-9h10z" fill="#fff3b0" stroke="#b7791f" stroke-width="1.8" stroke-linejoin="round"/>' + SVZ,
    shield: SV0 + '<path d="M24 4 8 10v12c0 11 7 18.5 16 22 9-3.5 16-11 16-22V10z" fill="#1fa3c4" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><path d="M30 12c-9 3-14 12-14 24 3-5 8-9 14-12-4 0-7 1-9 3 3-6 7-10 9-15z" fill="#fff"/>' + SVZ,
  },
  volt: {
    radar: SV0 + '<path d="M24 3l4 13 13-4-9 10 12 6-14 2 2 14-8-11-8 11 2-14-14-2 12-6-9-10 13 4z" fill="#ffe14a" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="24" r="5" fill="#fff"/>' + SVZ,
    light: SV0 + '<path d="M3 26 13 16l6 9 8-12 6 10 6-7 6 6" fill="none" stroke="#fff6a8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 26 13 16l6 9 8-12 6 10 6-7 6 6" fill="none" stroke="#3d7bff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' + SVZ,
    bomb: SV0 + '<path d="M12 22a8 8 0 0 1 2-15 10 10 0 0 1 19 2 7 7 0 0 1 3 13z" fill="#e8eefc" stroke="#7a86a8" stroke-width="2"/><path d="M17 24l-4 9h6l-3 10 9-13h-6l3-6zM31 24l-3 7h5l-2 8 7-11h-5l2-4z" fill="#ffe14a" stroke="#b7791f" stroke-width="1.4" stroke-linejoin="round"/>' + SVZ,
    shield: SV0 + '<path d="M24 4 8 10v12c0 11 7 18.5 16 22 9-3.5 16-11 16-22V10z" fill="#3d7bff" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><path d="M27 10 17 26h7l-3 13 11-17h-7z" fill="#ffe14a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>' + SVZ,
  },
  ronin: {
    radar: SV0 + '<circle cx="24" cy="24" r="17" fill="none" stroke="#fff" stroke-width="3"/><circle cx="24" cy="24" r="9" fill="none" stroke="#ff5a6a" stroke-width="3"/><circle cx="24" cy="24" r="3" fill="#fff"/><path d="M24 2v8M24 38v8M2 24h8M38 24h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' + SVZ,
    light: SV0 + '<path d="M6 30 40 12" stroke="#eef2f8" stroke-width="5" stroke-linecap="round"/><path d="M6 30 40 12" stroke="#9aa6bd" stroke-width="1.4" stroke-linecap="round"/><path d="M4 31l7-4M2 34l6-3" stroke="#d0283c" stroke-width="4" stroke-linecap="round"/><path d="M10 38c10-4 20-10 30-22" fill="none" stroke="#ff5a6a" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>' + SVZ,
    bomb: SV0 + '<path d="M8 10l32 28M40 10 8 38M24 4v40" stroke="#ff5a6a" stroke-width="4.5" stroke-linecap="round"/><path d="M8 10l32 28M40 10 8 38M24 4v40" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>' + SVZ,
    shield: SV0 + '<path d="M24 4 8 10v12c0 11 7 18.5 16 22 9-3.5 16-11 16-22V10z" fill="#2a1a22" stroke="#d0283c" stroke-width="3" stroke-linejoin="round"/><path d="M14 14c4 6 8 8 10 8s6-2 10-8" fill="none" stroke="#ffd25a" stroke-width="2.6" stroke-linecap="round"/><circle cx="24" cy="28" r="5" fill="#d0283c"/>' + SVZ,
  },
  sakura: {
    radar: SV0 + '<path d="M24 2c2 12 10 20 22 22-12 2-20 10-22 22-2-12-10-20-22-22 12-2 20-10 22-22z" fill="#ff8cd2" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><circle cx="24" cy="24" r="4" fill="#fff"/>' + SVZ,
    light: SV0 + '<path d="M2 30c10-14 34-14 44 0" fill="none" stroke="#ff5f8a" stroke-width="4"/><path d="M5 31c9-11 29-11 38 0" fill="none" stroke="#ffd25a" stroke-width="4"/><path d="M8 32c8-8 24-8 32 0" fill="none" stroke="#5ad1ff" stroke-width="4"/><path d="M11 33c7-5 19-5 26 0" fill="none" stroke="#b77bff" stroke-width="4"/>' + SVZ,
    bomb: SV0 + '<g fill="#ffd25a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"><path d="M12 30l2 5 5 .5-4 3.5 1.2 5-4.2-2.8L7.8 44 9 39l-4-3.5 5-.5z"/><path d="M34 22l2 5 5 .5-4 3.5 1.2 5-4.2-2.8L29.8 36 31 31l-4-3.5 5-.5z"/><path d="M24 6l1.6 4 4 .4-3 2.8 1 4-3.6-2.2-3.6 2.2 1-4-3-2.8 4-.4z"/></g><path d="M6 24 12 30M28 16l6 6M18 2l6 4" stroke="#ff8cd2" stroke-width="2.4" stroke-linecap="round"/>' + SVZ,
    shield: SV0 + '<path d="M24 42S5 30 5 17A10 10 0 0 1 24 12a10 10 0 0 1 19 5c0 13-19 25-19 25z" fill="#ff5fb0" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><path d="M13 15a5 5 0 0 1 5-4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>' + SVZ,
  },
  shade: {
    radar: SV0 + '<path d="M4 24s8-12 20-12 20 12 20 12-8 12-20 12S4 24 4 24z" fill="#2a1b4a" stroke="#b89bff" stroke-width="2.5"/><circle cx="24" cy="24" r="7" fill="#e6dcff"/><circle cx="24" cy="24" r="3" fill="#7b4dff"/>' + SVZ,
    light: SV0 + '<path d="M2 20h24M6 28h22M10 36h14" stroke="#b89bff" stroke-width="3" stroke-linecap="round" opacity=".8"/><g transform="translate(36 26)"><path d="M0-11 3-3 11 0 3 3 0 11-3 3-11 0-3-3z" fill="#e6dcff" stroke="#7b4dff" stroke-width="2" stroke-linejoin="round"/><circle r="2.2" fill="#7b4dff"/></g>' + SVZ,
    bomb: SV0 + '<circle cx="24" cy="24" r="19" fill="none" stroke="#b89bff" stroke-width="3" opacity=".6"/><circle cx="24" cy="24" r="14" fill="#1a1030"/><path d="M24 10a14 14 0 0 1 0 28" fill="none" stroke="#e6dcff" stroke-width="3"/>' + SVZ,
    shield: SV0 + '<path d="M10 34c-6 0-8-8-2-10-2-7 6-11 10-6 2-7 13-7 14 1 7-1 10 8 4 11 3 5-3 9-7 6-3 4-10 4-12 0-2 2-6 1-7-2z" fill="#8b5cff" stroke="#e6dcff" stroke-width="2.2" stroke-linejoin="round"/><path d="M18 26c3-3 9-3 12 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>' + SVZ,
  },
};
const skHero = () => (SKILLS[PR.hero] ? PR.hero : '');
function skName(k){ const h = skHero(); return h ? SKILLS[h][k][0] : BNAME[k]; }
function skShort(k){ const h = skHero(); return h ? SKILLS[h][k][1] : BNAME[k]; }
function skDesc(k){ const h = skHero(); return h ? SKILLS[h][k][2] : BDESC[k]; }
function skIcon(k){ const h = skHero(); return h ? SKICON[h][k] : ICONS[k]; }
const SKIMG = {};
function skImg(k){ const key = (skHero() || '_') + k; return SKIMG[key] || (SKIMG[key] = iconImg(skIcon(k))); }
/* the tray shows the current hero's skills */
function skTray(){
  const h = skHero() || '_';
  for (const k of BOOSTS){ const b = qs('#jb-' + k); if (!b || b.dataset.h === h) continue; b.dataset.h = h; qs('.bi', b).innerHTML = skIcon(k); qs('small', b).textContent = skShort(k); }
}
/* cast: the hero performs the skill on the stage, the effect flies to the target, then the tiles resolve */
function castSkill(k, i, apply){
  const p = stageXY(), hero = heroOf(PR.hero);
  if (!p || !PR.hero || k === 'shield'){ if (PR.hero && p){ ST.pose = 'cheer'; ST.until = NOW + .7; ST.jump = NOW; } apply(); return; }
  ST.pose = 'attack'; ST.until = NOW + .7; ST.jump = NOW;
  const [tx, ty] = cellXY(i), x0 = p.hx + p.h * .22, y0 = p.y - p.h * .6;
  G.casting = true;
  if (k === 'bomb'){
    for (let n = 0; n < 9; n++){ const a = n / 9 * TAU, rr = CS * (n ? 1.6 : 0); ST.skill.push({fx: hero.fx, col: hero.col, t0: NOW + n * .05, d: .38, x0: tx + Math.cos(a) * rr * .3, y0: Math.min(y0, ty - CS * 6), x1: tx + Math.cos(a) * rr, y1: ty + Math.sin(a) * rr, fall: 1}); }
  } else ST.skill.push({fx: hero.fx, col: hero.col, t0: NOW, d: k === 'light' ? .3 : .34, x0, y0, x1: k === 'light' ? BX - CS : tx, y1: ty, row: k === 'light'});
  snd(hero.fx === 'bolt' ? 'booster' : 'combo', 8);
  later(() => { G.casting = false; apply(); skillImpact(k, hero, tx, ty); }, (k === 'bomb' ? .75 : .34) * 1000);
}
function skillImpact(k, hero, x, y){
  const c = hero.col, light = c + 'cc';
  if (k === 'light'){ const B = G.B; for (let q = 0; q < 16; q++) sparkle(BX + Math.random() * B.w * CS, y, 1, 'gold', 120, CS * .4); ring(x, y, CS * .2, CS * 1.4, c, 5, .4); }
  else { ring(x, y, CS * .3, CS * (k === 'bomb' ? 3.6 : 2.1), c, 8, .5); ring(x, y, CS * .2, CS * (k === 'bomb' ? 2.6 : 1.4), '#ffffff', 4, .4); burst(x, y, k === 'bomb' ? 26 : 14, [c, '#ffffff', light], 300, CS * .16, 800); }
}
ST.skill = [];
/* drawn on the effects layer every frame */
function drawSkills(g){
  if (!ST.skill.length) return;
  const t = NOW;
  for (let i = ST.skill.length - 1; i >= 0; i--){
    const s = ST.skill[i]; if (t < s.t0) continue; const k = Math.min(1, (t - s.t0) / s.d);
    const x = s.x0 + (s.x1 - s.x0) * (s.fall ? k : k), y = s.y0 + (s.y1 - s.y0) * (s.fall ? k * k : k) - (s.fx === 'arrow' && !s.row && !s.fall ? Math.sin(k * Math.PI) * CS * 1.2 : 0);
    g.save(); g.globalCompositeOperation = 'lighter';
    if (s.row){ /* a streak racing across the row */
      const hx = BX + (G.B.w * CS + CS * 2) * k - CS, gr = g.createLinearGradient(hx - CS * 4, 0, hx, 0); gr.addColorStop(0, s.col + '00'); gr.addColorStop(1, s.col);
      g.fillStyle = gr; g.fillRect(hx - CS * 4, s.y1 - CS * .18, CS * 4, CS * .36);
      g.translate(hx, s.y1); drawGlyph(g, s.fx, s.col, CS * .5, t, 0);
    } else { const ang = Math.atan2(s.y1 - y + (s.fall ? 1 : 0), (s.x1 - x) || .01); g.translate(x, y); drawGlyph(g, s.fx, s.col, CS * (s.fall ? .42 : .55), t, s.fall ? Math.PI / 2 : ang); }
    g.restore();
    if (k >= 1){ ST.skill.splice(i, 1); sparkle(s.x1, s.y1, 6, 'gold', 140, CS * .3); }
  }
}
/* one projectile in the hero's style: arrow, bolt, slash, star, shuriken */
function drawGlyph(g, fx, col, r, t, ang){
  g.rotate(ang); g.shadowColor = col; g.shadowBlur = 14;
  if (fx === 'arrow'){ g.strokeStyle = '#fff3a0'; g.lineWidth = r * .16; g.beginPath(); g.moveTo(-r * 1.6, 0); g.lineTo(r * .4, 0); g.stroke(); g.fillStyle = '#fff3a0'; g.beginPath(); g.moveTo(r * .8, 0); g.lineTo(r * .2, -r * .32); g.lineTo(r * .2, r * .32); g.closePath(); g.fill(); }
  else if (fx === 'bolt'){ g.strokeStyle = '#e8fbff'; g.lineWidth = r * .18; g.beginPath(); g.moveTo(-r * 1.4, 0); for (let q = 1; q <= 5; q++) g.lineTo(-r * 1.4 + q * r * .44, (q % 2 ? -1 : 1) * r * .3 * Math.random()); g.stroke(); }
  else if (fx === 'slash'){ g.strokeStyle = '#ff8a96'; g.lineWidth = r * .22; g.beginPath(); g.arc(0, 0, r, -1.3, 1.3); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = r * .08; g.stroke(); }
  else if (fx === 'magic'){ g.rotate(t * 6); g.fillStyle = '#ffd1ec'; g.beginPath(); for (let q = 0; q < 10; q++){ const rr = q % 2 ? r * .4 : r; g.lineTo(Math.cos(q * Math.PI / 5) * rr, Math.sin(q * Math.PI / 5) * rr); } g.closePath(); g.fill(); }
  else { g.rotate(t * 18); g.fillStyle = '#d9caff'; g.beginPath(); for (let q = 0; q < 4; q++){ g.rotate(Math.PI / 2); g.moveTo(0, 0); g.lineTo(r * .25, -r * .2); g.lineTo(0, -r); g.lineTo(-r * .25, -r * .2); g.closePath(); } g.fill(); }
}
/* the shield shows as a glowing bubble around the hero */
function drawShieldBubble(g){
  const p = stageXY(); if (!p || !G || !G.shield || !PR.hero) return; const hero = heroOf(PR.hero), r = p.h * .5 * (1 + Math.sin(NOW * 4) * .03);
  g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(p.hx, p.y - p.h * .45, r * .55, p.hx, p.y - p.h * .45, r); gr.addColorStop(0, hero.col + '00'); gr.addColorStop(.8, hero.col + '55'); gr.addColorStop(1, hero.col + 'cc');
  g.fillStyle = gr; g.beginPath(); g.arc(p.hx, p.y - p.h * .45, r, 0, TAU); g.fill(); g.restore();
}
