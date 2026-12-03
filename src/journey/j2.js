/* ===== Journey — part 2: rendering & effects ===== */
const TAU = Math.PI * 2;
const qs = (s, r) => (r || document).querySelector(s);
function mkC(w, h){ const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function rrp(g, x, y, w, h, r){ r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const NUMC = ['', '#2f7bff', '#12a150', '#ff3b30', '#8b3dff', '#ff8a00', '#00a3b8', '#3b3b3b', '#8a8a8a'];
let cvB, cxB, cvF, cxF, GW = 0, GH = 0, DP = 1, CS = 40, BX = 0, BY = 0;
const SP = {jelly: [], num: []};
let PANEL = null;

function jellySpr(hue, s){
  const c = mkC(s, s), g = c.getContext('2d'), p = s * .05, w = s - p * 2, r = s * .25, hb = w * .9;
  /* a calm, evenly lit tile: raised like the classic game, without shine that pulls the eye */
  g.fillStyle = `hsl(${hue},42%,30%)`; rrp(g, p, p + s * .07, w, w - s * .07, r); g.fill();
  let gr = g.createLinearGradient(0, p, 0, p + hb);
  gr.addColorStop(0, `hsl(${hue},58%,71%)`); gr.addColorStop(.5, `hsl(${hue},52%,60%)`); gr.addColorStop(1, `hsl(${hue},50%,52%)`);
  g.fillStyle = gr; rrp(g, p, p, w, hb, r); g.fill();
  g.strokeStyle = `hsla(${hue},80%,90%,.45)`; g.lineWidth = Math.max(1, s * .025); rrp(g, p + s * .025, p + s * .025, w - s * .05, hb - s * .05, r * .85); g.stroke();
  gr = g.createLinearGradient(0, p, 0, p + hb * .45); gr.addColorStop(0, 'rgba(255,255,255,.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; rrp(g, p + w * .12, p + hb * .06, w * .76, hb * .34, r * .7); g.fill();
  return c;
}
function openSpr(s, boom){
  const c = mkC(s, s), g = c.getContext('2d'), p = s * .05, w = s - p * 2, r = s * .2;
  const gr = g.createLinearGradient(0, p, 0, p + w);
  if (boom){ gr.addColorStop(0, '#ff8a7a'); gr.addColorStop(1, '#d9483a'); } else { gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, '#f4dfc2'); }
  g.fillStyle = gr; rrp(g, p, p, w, w, r); g.fill();
  g.save(); rrp(g, p, p, w, w, r); g.clip();
  const sh = g.createLinearGradient(0, p, 0, p + w * .22); sh.addColorStop(0, boom ? 'rgba(90,0,0,.35)' : 'rgba(120,64,20,.22)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh; g.fillRect(p, p, w, w * .22); g.restore();
  g.strokeStyle = boom ? 'rgba(120,0,0,.4)' : 'rgba(160,110,60,.28)'; g.lineWidth = Math.max(1, s * .02); rrp(g, p, p, w, w, r); g.stroke();
  return c;
}
function numSpr(n, s){
  const c = mkC(s, s), g = c.getContext('2d');
  g.font = `900 ${Math.round(s * .64)}px Rubik, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const y = s * .53;
  g.lineJoin = 'round'; g.lineWidth = s * .09; g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText(String(n), s / 2, y);
  const gr = g.createLinearGradient(0, s * .2, 0, s * .85); gr.addColorStop(0, NUMC[n]); gr.addColorStop(1, shade(NUMC[n], -.28));
  g.fillStyle = gr; g.fillText(String(n), s / 2, y);
  return c;
}
function shade(hex, k){ const v = parseInt(hex.slice(1), 16); let r = v >> 16, gg = v >> 8 & 255, b = v & 255; const f = x => Math.round(k < 0 ? x * (1 + k) : x + (255 - x) * k); return `rgb(${f(r)},${f(gg)},${f(b)})`; }
function flagSpr(s, det){
  const c = mkC(s, s), g = c.getContext('2d'), px = s * .36;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(px + s * .02, s * .8, s * .2, s * .06, 0, 0, TAU); g.fill();
  g.strokeStyle = '#7a4a12'; g.lineWidth = s * .075; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, s * .2); g.lineTo(px, s * .78); g.stroke();
  g.strokeStyle = '#ffd25a'; g.lineWidth = s * .035; g.beginPath(); g.moveTo(px - s * .01, s * .22); g.lineTo(px - s * .01, s * .76); g.stroke();
  const gr = g.createLinearGradient(px, s * .18, px + s * .42, s * .5);
  if (det){ gr.addColorStop(0, '#7df9ff'); gr.addColorStop(1, '#0aa6d6'); } else { gr.addColorStop(0, '#ff5a6e'); gr.addColorStop(1, '#d8102c'); }
  g.fillStyle = gr; g.beginPath(); g.moveTo(px + s * .02, s * .17); g.quadraticCurveTo(px + s * .3, s * .22, px + s * .46, s * .33); g.quadraticCurveTo(px + s * .28, s * .42, px + s * .02, s * .52); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = s * .03; g.beginPath(); g.moveTo(px + s * .07, s * .24); g.quadraticCurveTo(px + s * .22, s * .26, px + s * .32, s * .31); g.stroke();
  g.fillStyle = '#ffd25a'; g.beginPath(); g.arc(px, s * .17, s * .05, 0, TAU); g.fill();
  return c;
}
function bombSpr(s){
  const c = mkC(s, s), g = c.getContext('2d'), cx = s * .47, cy = s * .55, r = s * .27;
  g.strokeStyle = '#8a5a2b'; g.lineWidth = s * .05; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + r * .5, cy - r * .8); g.quadraticCurveTo(cx + r * .9, cy - r * 1.5, cx + r * 1.3, cy - r * 1.3); g.stroke();
  const gr = g.createRadialGradient(cx - r * .35, cy - r * .35, r * .1, cx, cy, r); gr.addColorStop(0, '#7b7f93'); gr.addColorStop(.45, '#2a2c38'); gr.addColorStop(1, '#0b0c12');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
  g.fillStyle = '#3a3d4d'; rrp(g, cx + r * .2, cy - r * 1.02, r * .55, r * .4, r * .1); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(cx - r * .38, cy - r * .4, r * .22, r * .13, -.7, 0, TAU); g.fill();
  g.fillStyle = '#ffd25a'; star(g, cx + r * 1.33, cy - r * 1.33, s * .09, s * .04, 6); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + r * 1.33, cy - r * 1.33, s * .025, 0, TAU); g.fill();
  return c;
}
function star(g, x, y, R, r, n){ g.beginPath(); for (let i = 0; i < n * 2; i++){ const a = i / (n * 2) * TAU - Math.PI / 2, d = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); }
function iceSpr(s, cracked){
  const c = mkC(s, s), g = c.getContext('2d'), p = s * .04, w = s - p * 2, r = s * .25;
  const gr = g.createLinearGradient(0, p, s, s); gr.addColorStop(0, 'rgba(235,252,255,.92)'); gr.addColorStop(.5, 'rgba(170,230,255,.78)'); gr.addColorStop(1, 'rgba(120,200,255,.85)');
  g.fillStyle = gr; rrp(g, p, p, w, w, r); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = s * .035; rrp(g, p + s * .02, p + s * .02, w - s * .04, w - s * .04, r * .9); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = s * .05; g.lineCap = 'round';
  g.beginPath(); g.moveTo(s * .22, s * .5); g.lineTo(s * .48, s * .24); g.moveTo(s * .3, s * .7); g.lineTo(s * .68, s * .32); g.stroke();
  g.strokeStyle = 'rgba(80,170,230,.55)'; g.lineWidth = s * .03;
  g.beginPath(); g.moveTo(s * .6, s * .55); g.lineTo(s * .72, s * .68); g.lineTo(s * .66, s * .8); g.moveTo(s * .72, s * .68); g.lineTo(s * .82, s * .64); g.stroke();
  if (cracked){ g.strokeStyle = 'rgba(40,110,170,.85)'; g.lineWidth = s * .035; g.lineJoin = 'round'; g.beginPath(); g.moveTo(s * .5, s * .5); g.lineTo(s * .3, s * .32); g.lineTo(s * .22, s * .14); g.moveTo(s * .5, s * .5); g.lineTo(s * .76, s * .4); g.lineTo(s * .9, s * .46); g.moveTo(s * .5, s * .5); g.lineTo(s * .44, s * .76); g.lineTo(s * .5, s * .92); g.moveTo(s * .5, s * .5); g.lineTo(s * .24, s * .62); g.stroke(); }
  return c;
}

function thickSpr(s){
  const c = iceSpr(s, false), g = c.getContext('2d'), p = s * .04, w = s - p * 2;
  const gr = g.createLinearGradient(0, p, 0, p + w); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.35, 'rgba(200,240,255,.55)'); gr.addColorStop(1, 'rgba(90,170,240,.55)');
  g.fillStyle = gr; rrp(g, p, p, w, w, s * .25); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(p + s * .06, p + s * .2); g.quadraticCurveTo(s * .3, p - s * .02, s * .5, p + s * .12); g.quadraticCurveTo(s * .72, p - s * .02, s - p - s * .06, p + s * .2); g.lineTo(s - p - s * .06, p + s * .26); g.quadraticCurveTo(s / 2, p + s * .2, p + s * .06, p + s * .26); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(60,140,210,.9)'; g.lineWidth = s * .04; rrp(g, p + s * .03, p + s * .03, w - s * .06, w - s * .06, s * .22); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.95)'; for (const [x, y] of [[.3, .55], [.62, .7], [.72, .45]]){ star(g, s * x, s * y, s * .07, s * .025, 6); g.fill(); }
  return c;
}
function lockSpr(s){
  const c = mkC(s, s), g = c.getContext('2d'), cx = s / 2, bw = s * .46, bh = s * .36, by = s * .44;
  g.strokeStyle = '#9aa3b8'; g.lineWidth = s * .09; g.lineCap = 'round'; g.beginPath(); g.arc(cx, by, s * .15, Math.PI, 0); g.stroke();
  g.strokeStyle = '#e8ecf5'; g.lineWidth = s * .035; g.beginPath(); g.arc(cx, by, s * .15, Math.PI * 1.1, Math.PI * 1.5); g.stroke();
  const gr = g.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#ffe066'); gr.addColorStop(.6, '#f5a514'); gr.addColorStop(1, '#b56a00');
  g.fillStyle = gr; rrp(g, cx - bw / 2, by, bw, bh, s * .07); g.fill(); g.strokeStyle = '#6b3a00'; g.lineWidth = s * .03; g.stroke();
  g.fillStyle = '#5a2a00'; g.beginPath(); g.arc(cx, by + bh * .42, s * .05, 0, TAU); g.fill(); g.fillRect(cx - s * .018, by + bh * .42, s * .036, bh * .32);
  g.fillStyle = 'rgba(255,255,255,.55)'; rrp(g, cx - bw / 2 + s * .04, by + s * .03, bw * .3, bh * .25, s * .03); g.fill();
  return c;
}
function keySpr(s){
  const c = mkC(s, s), g = c.getContext('2d');
  g.save(); g.translate(s / 2, s / 2); g.rotate(-.6);
  const gr = g.createLinearGradient(0, -s * .3, 0, s * .3); gr.addColorStop(0, '#fff3a0'); gr.addColorStop(.5, '#ffc21a'); gr.addColorStop(1, '#d07a00');
  g.fillStyle = gr; g.strokeStyle = '#6b3a00'; g.lineWidth = s * .035;
  g.beginPath(); g.arc(-s * .2, 0, s * .14, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = '#6b3a00'; g.beginPath(); g.arc(-s * .2, 0, s * .05, 0, TAU); g.fill();
  g.fillStyle = gr; g.fillRect(-s * .07, -s * .04, s * .38, s * .08); g.strokeRect(-s * .07, -s * .04, s * .38, s * .08);
  g.fillRect(s * .2, s * .04, s * .05, s * .1); g.fillRect(s * .1, s * .04, s * .05, s * .07);
  g.restore(); return c;
}
function gemSpr(s){
  const c = mkC(s, s), g = c.getContext('2d'), cx = s / 2, top = s * .22, mid = s * .42, bot = s * .82, hw = s * .32;
  const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, '#ff9cf0'); gr.addColorStop(.5, '#e23bd8'); gr.addColorStop(1, '#7a12b8');
  g.fillStyle = gr; g.beginPath(); g.moveTo(cx - hw * .55, top); g.lineTo(cx + hw * .55, top); g.lineTo(cx + hw, mid); g.lineTo(cx, bot); g.lineTo(cx - hw, mid); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = s * .03; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(cx - hw * .55, top); g.lineTo(cx, top); g.lineTo(cx - hw * .2, mid); g.lineTo(cx - hw, mid); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = s * .02; g.beginPath(); g.moveTo(cx - hw, mid); g.lineTo(cx + hw, mid); g.moveTo(cx - hw * .2, mid); g.lineTo(cx, bot); g.lineTo(cx + hw * .2, mid); g.stroke();
  g.fillStyle = '#fff'; star(g, cx + hw * .62, top + s * .02, s * .08, s * .025, 4); g.fill();
  return c;
}
function chestSpr(s){
  const c = mkC(s, s), g = c.getContext('2d'), x = s * .18, y = s * .4, w = s * .64, h = s * .42;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(s / 2, y + h + s * .02, w * .55, s * .06, 0, 0, TAU); g.fill();
  let gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#b8692a'); gr.addColorStop(1, '#7a3c12');
  g.fillStyle = gr; rrp(g, x, y, w, h, s * .05); g.fill();
  gr = g.createLinearGradient(0, s * .2, 0, y + s * .04); gr.addColorStop(0, '#d98a44'); gr.addColorStop(1, '#9a4f1c');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x, y + s * .04); g.lineTo(x, s * .32); g.quadraticCurveTo(s / 2, s * .14, x + w, s * .32); g.lineTo(x + w, y + s * .04); g.closePath(); g.fill();
  g.fillStyle = '#ffd25a'; g.fillRect(x, y - s * .01, w, s * .06); g.fillRect(s / 2 - s * .05, s * .3, s * .1, s * .2);
  g.fillStyle = '#7a3c12'; g.fillRect(s / 2 - s * .02, s * .38, s * .04, s * .06);
  g.strokeStyle = '#ffd25a'; g.lineWidth = s * .03; rrp(g, x, y, w, h, s * .05); g.stroke();
  return c;
}
function glowSpr(r, g2, b){ const s = 64, c = mkC(s, s), x = c.getContext('2d'), gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, `rgba(${r},${g2},${b},1)`); gr.addColorStop(.25, `rgba(${r},${g2},${b},.55)`); gr.addColorStop(1, `rgba(${r},${g2},${b},0)`); x.fillStyle = gr; x.fillRect(0, 0, s, s); return c; }
const GLW = {};
function buildSprites(B, world){
  const s = Math.round(CS * DP);
  SP.jelly = [jellySpr(TILE_H, s)];
  SP.open = openSpr(s, false); SP.crater = openSpr(s, true);
  SP.num = [null]; for (let n = 1; n <= 8; n++) SP.num.push(numSpr(n, s));
  SP.flag = flagSpr(s, false); SP.det = flagSpr(s, true); SP.bomb = bombSpr(s); SP.ice = iceSpr(s, false); SP.ice2 = iceSpr(s, true); SP.ice3 = thickSpr(s); SP.lock = lockSpr(s); SP.key = keySpr(s); SP.gem = gemSpr(s); SP.chest = chestSpr(s);
  if (!GLW.w){ GLW.w = glowSpr(255, 255, 255); GLW.gold = glowSpr(255, 205, 70); GLW.pink = glowSpr(255, 90, 210); GLW.cyan = glowSpr(90, 220, 255); GLW.orange = glowSpr(255, 140, 40); GLW.red = glowSpr(255, 60, 60); GLW.purple = glowSpr(170, 110, 255); GLW.blue = glowSpr(90, 140, 255); }
  PANEL = mkC(GW * DP, GH * DP); const g = PANEL.getContext('2d');
  /* one solid, quiet surface under the whole board: the busy background never shows between tiles */
  g.shadowColor = 'rgba(20,0,60,.5)'; g.shadowBlur = 18 * DP; g.shadowOffsetY = 5 * DP;
  g.fillStyle = '#2a2470';
  for (const i of B.onIdx){ const c = B.cells[i]; rrp(g, (BX + c.x * CS - CS * .1) * DP, (BY + c.y * CS - CS * .1) * DP, CS * 1.2 * DP, CS * 1.2 * DP, CS * .38 * DP); g.fill(); }
  g.shadowColor = 'transparent';
  g.fillStyle = 'rgba(12,6,44,.42)';
  for (const i of B.onIdx){ const c = B.cells[i]; rrp(g, (BX + c.x * CS + CS * .02) * DP, (BY + c.y * CS + CS * .02) * DP, CS * .96 * DP, CS * .96 * DP, CS * .26 * DP); g.fill(); }
}
const TILE_H = 232;   /* every closed tile has the same calm colour: nothing on the board pulls the eye */
const jellyOf = () => SP.jelly[0];

/* ---------- particles / floating text / flyers (fx canvas, CSS px) ---------- */
let PARTS = [], TEXTS = [], FLY = [];
function burst(x, y, n, cols, spd, size, grav){
  for (let k = 0; k < n; k++){ const a = Math.random() * TAU, v = spd * (.4 + Math.random() * .8); PARTS.push({k: 'q', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * .3, g: grav == null ? 900 : grav, rot: Math.random() * TAU, vr: (Math.random() - .5) * 14, s: size * (.6 + Math.random() * .7), c: cols[(Math.random() * cols.length) | 0], t: 0, d: .55 + Math.random() * .4}); }
}
function sparkle(x, y, n, col, spd, size){
  for (let k = 0; k < n; k++){ const a = Math.random() * TAU, v = spd * (.3 + Math.random() * .9); PARTS.push({k: 'g', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: size * (.5 + Math.random() * .8), c: col, t: 0, d: .35 + Math.random() * .35}); }
}
function ring(x, y, r0, r1, col, w, d){ PARTS.push({k: 'r', x, y, r0, r1, c: col, w, t: 0, d}); }
function smoke(x, y, n){ for (let k = 0; k < n; k++){ const a = Math.random() * TAU, v = 20 + Math.random() * 60; PARTS.push({k: 's', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, s: 10 + Math.random() * 14, t: 0, d: .8 + Math.random() * .6}); } }
function floatText(x, y, txt, o){ TEXTS.push(Object.assign({x, y, txt, t: 0, d: .9, size: 16, c1: '#fff', c2: '#ffe27a', stroke: '#5b1a8f', vy: -40, pop: .5}, o || {})); }
function fly(spr, x, y, tx, ty, d, done){ FLY.push({spr, x, y, tx, ty, t: 0, d, done, cx: (x + tx) / 2 + (Math.random() - .5) * 120, cy: Math.min(y, ty) - 90}); }
function updFx(dt){
  for (let i = PARTS.length - 1; i >= 0; i--){
    const p = PARTS[i]; p.t += dt; if (p.t >= p.d){ PARTS[i] = PARTS[PARTS.length - 1]; PARTS.pop(); continue; }
    if (p.k === 'q'){ p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.vx *= .99; }
    else if (p.k === 'g'){ p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .9; p.vy *= .9; }
    else if (p.k === 's'){ p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .95; p.vy *= .95; }
  }
  for (let i = TEXTS.length - 1; i >= 0; i--){ const t = TEXTS[i]; t.t += dt; t.y += t.vy * dt; if (t.t >= t.d) TEXTS.splice(i, 1); }
  for (let i = FLY.length - 1; i >= 0; i--){ const f = FLY[i]; f.t += dt; if (f.t >= f.d){ FLY.splice(i, 1); if (f.done) f.done(); } }
  if (PARTS.length > 700) PARTS.splice(0, PARTS.length - 700);
}
function drawFx(){
  const g = cxF; g.setTransform(DP, 0, 0, DP, 0, 0); g.clearRect(0, 0, GW, GH);
  try { drawShieldBubble(g); drawStage(g); drawSkills(g); } catch (e) {}
  for (const p of PARTS){
    const k = p.t / p.d;
    if (p.k === 'q'){ g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); g.restore(); }
    else if (p.k === 's'){ g.globalAlpha = .35 * (1 - k); g.fillStyle = '#5a4a6a'; g.beginPath(); g.arc(p.x, p.y, p.s * (1 + k * 1.5), 0, TAU); g.fill(); }
  }
  g.globalCompositeOperation = 'lighter';
  for (const p of PARTS){
    const k = p.t / p.d;
    if (p.k === 'g'){ const r = p.s * (1 - k * .5); g.globalAlpha = 1 - k; g.drawImage(GLW[p.c] || GLW.w, p.x - r, p.y - r, r * 2, r * 2); }
    else if (p.k === 'r'){ const r = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - k, 3)); g.globalAlpha = 1 - k; g.strokeStyle = p.c; g.lineWidth = p.w * (1 - k) + .5; g.beginPath(); g.arc(p.x, p.y, Math.max(.1, r), 0, TAU); g.stroke(); }
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (const f of FLY){
    const k = f.t / f.d, e = k * k * (3 - 2 * k), u = 1 - e;
    const x = u * u * f.x + 2 * u * e * f.cx + e * e * f.tx, y = u * u * f.y + 2 * u * e * f.cy + e * e * f.ty, s = CS * (1.1 - .4 * k);
    g.drawImage(f.spr, x - s / 2, y - s / 2, s, s);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .6; g.drawImage(GLW.pink, x - s * .7, y - s * .7, s * 1.4, s * 1.4); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const t of TEXTS){
    const k = t.t / t.d, pop = k < .15 ? 1 + (1 - k / .15) * t.pop : 1, sz = t.size * pop;
    g.globalAlpha = k > .75 ? (1 - k) / .25 : 1;
    g.font = `900 ${sz}px Rubik, system-ui, sans-serif`;
    const hw = g.measureText(t.txt).width / 2 + 10, tx = Math.max(hw, Math.min(GW - hw, t.x));
    g.lineWidth = Math.max(3, sz * .16); g.strokeStyle = t.stroke; g.strokeText(t.txt, tx, t.y);
    const gr = g.createLinearGradient(0, t.y - sz / 2, 0, t.y + sz / 2); gr.addColorStop(0, t.c1); gr.addColorStop(1, t.c2);
    g.fillStyle = gr; g.fillText(t.txt, tx, t.y);
  }
  g.globalAlpha = 1;
}
