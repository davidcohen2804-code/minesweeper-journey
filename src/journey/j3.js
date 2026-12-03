/* ===== Journey — part 3: sound, game flow, input, HUD ===== */
let AC = null, AMAS = null, ANZ = null, SND = true;
try { SND = localStorage.getItem('msj-snd') !== '0'; } catch (e) {}
function aInit(){
  try { if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; } catch (e) {}
  if (AC){ if (AC.state === 'suspended') AC.resume(); sfxLoad(); return; }
  try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; AC = new C(); AMAS = AC.createGain(); AMAS.gain.value = .5; AMAS.connect(AC.destination);
    const n = AC.sampleRate | 0; ANZ = AC.createBuffer(1, n, AC.sampleRate); const d = ANZ.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } catch (e) { AC = null; }
}
function aEnv(t, v, d){ const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); g.connect(AMAS); return g; }
function tn(f0, f1, d, type, v, dl = 0){ if (!AC || !SND) return; const t = AC.currentTime + dl, o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); o.connect(aEnv(t, v, d)); o.start(t); o.stop(t + d + .05); }
function nz(d, v, type, f0, f1, dl = 0){ if (!AC || !SND) return; const t = AC.currentTime + dl, s = AC.createBufferSource(); s.buffer = ANZ; s.loop = true; const f = AC.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(f); f.connect(aEnv(t, v, d)); s.start(t, Math.random() * .5); s.stop(t + d + .05); }
/* sound effects: one sprite of recorded (Kenney, CC0) and studio-made sounds; synth fallback until it loads */
const SPR = {"pop": [0.0, 0.1933], "flag": [0.2432, 0.1021], "unflag": [0.3953, 0.0719], "crack": [0.5172, 0.1275], "shatter": [0.6947, 0.6558], "locked": [1.4005, 0.1393], "reward": [1.5898, 0.289], "key": [1.9288, 0.5283], "combo": [2.5071, 0.3179], "booster": [2.875, 0.2562], "shield": [3.1812, 0.2094], "lose": [3.4406, 0.2274], "nope": [3.718, 0.1045], "ui": [3.8724, 0.0468], "open": [3.9693, 0.3713], "close": [4.3906, 0.2123], "tick": [4.6529, 0.0232], "boom": [4.7262, 1.4935], "coin": [6.2696, 0.7583], "gem": [7.078, 1.0184], "star": [8.1464, 0.912], "atk_arrow": [9.1084, 0.5599], "atk_bolt": [9.7182, 0.5798], "atk_slash": [10.3481, 0.7152], "atk_magic": [11.1133, 0.9953], "atk_shadow": [12.1586, 0.9503], "hit": [13.1589, 0.331], "special": [13.54, 0.9715], "ult": [14.5615, 1.8332], "ult_hit": [16.4447, 1.5488]};
let SFXB = null;
function sp(n, rate, vol, dl){
  if (!SFXB || !AC || !SND) return false; const r = SPR[n]; if (!r) return false;
  const s = AC.createBufferSource(); s.buffer = SFXB; s.playbackRate.value = rate || 1;
  const g = AC.createGain(); g.gain.value = vol == null ? 1 : vol; s.connect(g); g.connect(AMAS); s.start(AC.currentTime + (dl || 0), r[0], r[1]); return true;
}
const SFX = {
  pop: (k) => sp('pop', Math.pow(2, Math.min(k, 16) * .7 / 12), .75) || (() => { const f = 520 * Math.pow(2, Math.min(k, 24) / 12); tn(f, f * 1.5, .07, 'sine', .07); })(),
  flag: () => sp('flag', 1, .9) || (tn(900, 1400, .06, 'triangle', .08), nz(.05, .05, 'highpass', 3000, 5000)),
  unflag: () => sp('unflag', 1, .9) || tn(1100, 700, .06, 'triangle', .06),
  boom: () => sp('boom', .96 + Math.random() * .08, 1) || (tn(120, 35, .6, 'sine', .45), nz(.7, .4, 'lowpass', 1600, 90), tn(70, 30, .4, 'sawtooth', .12)),
  gem: () => sp('gem', 1, .85) || [1319, 1568, 2093].forEach((f, i) => tn(f, f, .12, 'sine', .07, i * .05)),
  chest: () => sp('reward', 1, .9) || [784, 988, 1175, 1568].forEach((f, i) => tn(f, f, .14, 'triangle', .08, i * .06)),
  ice: () => sp('shatter', 1 + Math.random() * .12, .55) || (nz(.18, .16, 'highpass', 2500, 7000), tn(2400, 1800, .08, 'sine', .05)),
  clink: () => sp('crack', .95 + Math.random() * .15, .8) || (tn(2600, 2200, .05, 'sine', .07), tn(3300, 3000, .05, 'sine', .04, .03)),
  combo: (k) => sp('combo', Math.pow(2, Math.min(k, 12) / 24), .8) || [0, 4, 7, 12].forEach((s, i) => tn(660 * Math.pow(2, (s + k) / 12), 660 * Math.pow(2, (s + k) / 12), .1, 'triangle', .07, i * .045)),
  booster: () => sp('booster', 1, .9) || (nz(.35, .2, 'bandpass', 500, 4000), tn(300, 1200, .3, 'sawtooth', .06)),
  shield: () => sp('shield', 1, .9) || (tn(500, 1000, .25, 'sine', .1), tn(750, 1500, .25, 'sine', .06, .05)),
  star: (k) => sp('star', [1, 1.26, 1.5][k] || 1.5, .85) || (() => { const f = [784, 988, 1319][k] || 1319; tn(f, f, .25, 'triangle', .14); tn(f * 2, f * 2, .2, 'sine', .05, .02); })(),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tn(f, f, .3, 'triangle', .12, i * .1)),
  lose: () => sp('lose', .9, .9) || [392, 330, 262, 196].forEach((f, i) => tn(f, f * .97, .32, 'triangle', .1, i * .17)),
  tick: () => sp('tick', 1, .6) || tn(1800, 1800, .03, 'square', .03),
  coin: (k) => sp('coin', 1 + Math.min(k, 12) * .025, .55) || tn(1975, 2637, .12, 'sine', .06),
  key: () => sp('key', 1, .9) || SFX.chest(),
  locked: () => sp('locked', 1, .85) || SFX.clink(),
  ui: () => sp('ui', 1, .7),
  open: () => sp('open', 1.12, .45),
  close: () => sp('close', 1.05, .35),
  nope: () => sp('nope', 1, .8) || tn(300, 200, .12, 'square', .05),
  /* the heroes' attacks: a little pitch wobble keeps repeats from sounding mechanical */
  atk_arrow: () => sp('atk_arrow', .97 + Math.random() * .06, .9), atk_bolt: () => sp('atk_bolt', .97 + Math.random() * .06, .85),
  atk_slash: () => sp('atk_slash', .97 + Math.random() * .06, .85), atk_magic: () => sp('atk_magic', .98 + Math.random() * .04, .85),
  atk_shadow: () => sp('atk_shadow', .97 + Math.random() * .06, .9), hit: () => sp('hit', .92 + Math.random() * .14, .9),
  special: () => sp('special', 1, .85), ult: () => sp('ult', 1, .9), ult_hit: () => sp('ult_hit', 1, .95),
};
function sfxLoad(){ if (SFXB || !AC) return; loadBuf('sfx', 'wav').then(b => { if (b) SFXB = b; }); }
let lastPop = 0;
function later(fn, ms){ const g0 = G; return setTimeout(() => { if (G && G === g0) fn(); }, ms); }
function snd(n, k){ if (!AC || !SND) return; if (n === 'pop'){ const t = AC.currentTime; if (t - lastPop < .028) return; lastPop = t; } SFX[n] && SFX[n](k || 0); }
function buzz(ms){ try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }

/* ---------- state ---------- */
let G = null, AN = [], NOW = 0, PTR = null, longTO = 0;
const BOOSTS = ['radar', 'light', 'bomb', 'shield'];
const BNAME = {radar: 'Radar', light: 'Lightning', bomb: 'Super Bomb', shield: 'Shield'};
const COMBOW = [[3, 'Nice!'], [5, 'Sweet!'], [8, 'Perfect!'], [12, 'Insane!'], [16, 'Legendary!'], [22, 'Unstoppable!']];
const r50 = v => Math.round(v / 50) * 50;
function thresholds(L, B){
  if (L.goal === 'score') return [L.target, r50(L.target * 1.35), r50(L.target * 1.7)];
  const S = B.safeTotal, add = (L.gems || 0) * 300 + (L.ice || 0) * 40 + (L.chests || 0) * 150;
  return [0, r50(S * 12 + add + 1500), r50(S * 18 + add + 3500)];
}
function startLevel(lv){ aInit(); const L = LEVELS[lv - 1]; beginGame(lv, L, newBoard(L), null); }
function startDaily(){
  aInit(); const ymd = ymdOf(), L = dailyLevel(ymd), B = dailyBoard(L);
  beginGame(0, L, B, {daily: ymd, practice: !!(PR.dly && PR.dly.d === ymd && PR.dly.st)});
}
function beginGame(lv, L, B, x){
  G = {lv, L, B, world: L.daily ? worldOf(101 + (+L.daily % 7)) : worldOf(lv), score: 0, shownScore: 0, hearts: 3, combo: 0, lastAct: -9, hits: 0, gemsGot: 0, mode: 'dig', armed: null,
    started: false, elapsed: 0, timeLeft: L.time || 0, ended: false, shield: false, cascGift: false, comboGift: false, words: 0, pressed: -1, hover: -1, shake: 0, finale: 0, daily: '', practice: false};
  Object.assign(G, x || {});
  G.thr = thresholds(L, B);
  AN = B.cells.map(() => ({o: -1, f: -1, th: -1, sh: -1}));
  PARTS = []; TEXTS = []; FLY = []; G.tutCell = G.daily ? B.start : -1; G.tut = null;
  mascotHide(); placeHand(-1);
  Object.assign(ST, {pose: 'idle', until: 0, opp: 'wave', oppUntil: 0, shots: [], fx: [], jump: 0, hurt: 0, ohurt: 0, atk: 0}); ULT.k = null; if (PR.hero) heroArt(PR.hero);
  showJ('game'); layoutGame(); hudAll(); updTray();
  levelIntro(); music('level'); loadBuf('win');
}
const mult = () => Math.min(4, 1 + .2 * Math.max(0, G.combo - 1));
const cellXY = i => { const c = G.B.cells[i]; return [BX + (c.x + .5) * CS, BY + (c.y + .5) * CS]; };
function cellAt(ev){
  const r = cvB.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  const cx = Math.floor((x - BX) / CS), cy = Math.floor((y - BY) / CS);
  if (cx < 0 || cy < 0 || cx >= G.B.w || cy >= G.B.h) return -1;
  const i = cy * G.B.w + cx; return G.B.cells[i].on ? i : -1;
}
function act(i, kind){
  if (!G || G.ended || G.paused || i < 0) return;
  const c = G.B.cells[i];
  if (G.casting) return;
  if (G.armed){ useBoost(G.armed, i); return; }
  if (kind === 'flag' || (G.mode === 'flag' && !c.open)){ toggleFlag(i); return; }
  if (c.open){ const ev = chordAt(G.B, i); if (ev) resolve(ev, i); return; }
  if (c.flag){ AN[i].sh = NOW; snd('clink'); if (!G.flagTip){ G.flagTip = 1; tip('Flagged! Long-press (or Flag mode) to remove the flag'); } return; }
  if (G.daily && !G.started && i !== G.B.start){ AN[i].sh = NOW; snd('clink'); tip('Start from the glowing tile — same start for everyone'); return; }
  const first = !G.started;
  const ev = openAt(G.B, i, null);
  if (first && G.B.placed && ev && ev.opened.length){ G.started = true; if (G.daily){ G.tutCell = -1; placeHand(-1); dailyBegin(); } }
  resolve(ev, i);
  if (ev && ev.opened.length && !ev.booms.length) tutAfter('open', i);
}
function toggleFlag(i){
  const c = G.B.cells[i];
  if (c.open) return;
  if (c.det){ AN[i].sh = NOW; return; }
  c.flag = !c.flag; AN[i].f = NOW; snd(c.flag ? 'flag' : 'unflag'); buzz(8);
  hudGoal();
  if (c.flag){ tutAfter('flag', i); later(() => stuckCheck(i), 1300); }
}
/* the board is solved except for safe tiles hidden under wrong flags: pop those flags and open them */
function stuckCheck(origin){
  if (!G || G.ended || G.fixing) return false;
  const B = G.B, wrong = []; let left = 0;
  for (const i of B.onIdx){ const c = B.cells[i]; if (c.open || c.mine) continue; if (c.flag) wrong.push(i); else left++; }
  if (left || !wrong.length) return false;
  G.fixing = true; tip('Oops — a flag was on a safe tile!');
  wrong.forEach((i, n) => later(() => {
    const c = B.cells[i]; if (c.open) return;
    const [x, y] = cellXY(i);
    c.flag = false; c.ice = 0; c.lock = false; AN[i].f = -1; AN[i].sh = NOW;
    floatText(x, y - CS * .6, 'Safe!', {size: 22, c1: '#fff', c2: '#7ff0ff', stroke: '#0a3a6a', d: 1.1});
    burst(x, y, 10, ['#ff2d55', '#ffffff', '#ffd25a'], 220, CS * .14, 700); snd('unflag');
    if (n === wrong.length - 1) G.fixing = false;
    resolve(openAt(B, i, null), i);
  }, 450 + n * 380));
  return true;
}
function resolve(ev, origin, viaBoost){
  if (!ev) return;
  const [ox, oy] = cellXY(origin);
  if (ev.locked != null){ AN[ev.locked].sh = NOW; snd('locked'); tip('Locked! Find the key — locked tiles are always safe'); }
  if (ev.cracked >= 0){ const ci = ev.cracked; AN[ci].sh = NOW; snd('clink'); const [x, y] = cellXY(ci); burst(x, y, 5, ['#ffffff', '#c9f3ff'], 160, CS * .12, 800); if (!G.iceTip){ G.iceTip = 1; tip('Ice! One more tap breaks it — or open a tile next to it'); } }
  const n = ev.opened.filter(o => !G.B.cells[o.i].mine).length;
  if (n > 0){
    G.combo = NOW - G.lastAct < 2.4 ? G.combo + 1 : 1; G.lastAct = NOW;
    const m = mult(), pts = Math.round(n * 10 * m);
    let total = pts, maxD = 0;
    for (const o of ev.opened){
      if (G.B.cells[o.i].mine) continue;
      const t0 = NOW + o.d * .032; AN[o.i].o = t0; maxD = Math.max(maxD, o.d);
      later(() => { const [x, y] = cellXY(o.i); sparkle(x, y, 2, 'w', 90, CS * .35); burst(x, y, 2, cellCols(o.i), 160, CS * .14, 700); snd('pop', o.d); }, Math.max(0, o.d * 32));
    }
    if (n >= 8){
      const bonus = Math.round(n * n * .6 / 10) * 10; total += bonus;
      if (!stageSmall()) later(() => { floatText(GW / 2, stageMid() + 30, `Chain ×${n}  +${bonus}`, {size: 20, d: 1.1, c1: '#fff', c2: '#7ff0ff', stroke: '#1b2a8f', vy: -14}); }, Math.min(500, maxD * 32));
      if (n >= 25 && !G.cascGift){ G.cascGift = true; later(() => giveBoost(null, ox, oy, 'Chain bonus!'), 600); }
    } else floatText(ox, oy - CS * .4, '+' + pts, {size: 15 + Math.min(9, G.combo), d: .8});
    addScore(total);
    const w = COMBOW.filter(cw => cw[0] <= G.combo).pop(), tier = G.combo >= 8 || n >= 25 ? 3 : G.combo >= 5 || n >= 15 ? 2 : 1;
    if (w && G.combo >= 3 && w[0] > G.words){ G.words = w[0]; comboWord(w[1]); heroAttack(tier); if (G.combo >= 5) react('combo'); }
    else if (n >= 8) heroAttack(tier);
    if (G.combo >= 12 && !G.comboGift){ G.comboGift = true; later(() => giveBoost('radar', ox, oy, 'Combo bonus!'), 700); }
  }
  if (ev.partial) for (const t of ev.partial){ AN[t.i].sh = NOW + t.d * .032; later(() => { const [x, y] = cellXY(t.i); burst(x, y, 6, ['#ffffff', '#c9f3ff'], 170, CS * .13, 800); snd('clink'); }, t.d * 32); }
  if (ev.key){ const kd = ev.key.d * 32 + 120, ul = ev.unlocked || [];
    later(() => { const [x, y] = cellXY(ev.key.i); snd('key'); buzz(20); sparkle(x, y, 16, 'gold', 240, CS * .55); ring(x, y, CS * .3, CS * 2, '#ffe066', 6, .5); floatText(x, y - CS, 'You found the key!', {size: 24, c1: '#fff', c2: '#ffd25a', stroke: '#6a2a00', d: 1.3});
      ul.forEach((j, n) => { AN[j].ul = NOW + .35 + n * .12; later(() => { const [jx, jy] = cellXY(j); sparkle(jx, jy, 8, 'gold', 160, CS * .4); snd('pop', 8 + n); }, 350 + n * 120); }); }, kd); }
  for (const t of ev.thawed){
    AN[t.i].th = NOW + t.d * .032; addScore(40);
    later(() => { const [x, y] = cellXY(t.i); burst(x, y, 7, ['#ffffff', '#c9f3ff', '#8fdcff'], 220, CS * .16, 800); snd('ice'); }, t.d * 32);
  }
  for (const g of ev.gems){
    G.gemsGot++; addScore(300); heroReact('gem');
    later(() => { const [x, y] = cellXY(g.i); sparkle(x, y, 10, 'pink', 160, CS * .5); ring(x, y, CS * .3, CS * 1.4, '#ff8cf0', 4, .5); snd('gem');
      const tgt = qs('#jg-goal .gi').getBoundingClientRect(), gr = cvF.getBoundingClientRect();
      fly(SP.gem, x, y, tgt.left - gr.left + tgt.width / 2, tgt.top - gr.top + tgt.height / 2, .75, () => { hudGoal(); pulse('#jg-goal'); });
      floatText(x, y - CS * .5, '+300', {size: 18, c1: '#fff', c2: '#ff8cf0', stroke: '#5b0a6a'}); }, g.d * 32 + 120);
  }
  for (const ch of ev.chests){ addScore(150); later(() => { const [x, y] = cellXY(ch.i); snd('chest'); sparkle(x, y, 12, 'gold', 170, CS * .5); giveBoost(null, x, y, 'Surprise chest!'); }, ch.d * 32 + 150); }
  if (ev.det) for (const i of ev.det) AN[i].f = NOW + .1;
  for (const b of ev.booms) boom(b);
  hudGoal();
  if (!G.ended) checkEnd(origin);
}
function cellCols(){ return [`hsl(${TILE_H},90%,68%)`, `hsl(${TILE_H + 14},90%,78%)`, '#ffffff']; }
function boom(i){
  const [x, y] = cellXY(i), c = G.B.cells[i];
  G.combo = 0; G.words = 0;
  if (G.shield){
    G.shield = false; c.flag = true; c.det = true; c.boom = false; c.open = false; AN[i].f = NOW;
    snd('shield'); ring(x, y, CS * .3, CS * 2.2, '#7ff0ff', 6, .6); sparkle(x, y, 16, 'cyan', 220, CS * .5);
    floatText(x, y - CS, 'Shield saved you!', {size: 22, c1: '#fff', c2: '#7ff0ff', stroke: '#0a3a6a', d: 1.3}); updTray(); return;
  }
  G.hearts--; G.hits++; AN[i].o = NOW;
  snd('boom'); buzz([40, 30, 60]); G.shake = .22;
  ring(x, y, CS * .2, CS * 3.2, '#ffd25a', 10, .55); ring(x, y, CS * .2, CS * 2.2, '#ff5a3a', 6, .45);
  sparkle(x, y, 18, 'orange', 320, CS * .6); burst(x, y, 22, ['#2a2c38', '#ff8a2a', '#ffd25a', '#5a4a6a'], 380, CS * .2, 900); smoke(x, y, 7);
  flashScreen('boom');
  hudHearts(true); heroReact('boom'); later(() => react('boom'), 250);
  floatText(x, y - CS, 'BOOM!', {size: 34, c1: '#fff3c2', c2: '#ff5a1a', stroke: '#4a0a00', d: 1, pop: .9});
}
function addScore(v){ if (G) G.score += v; }
/* gifts are coins now (chests, huge chains, long combos) */
function giveBoost(k, x, y, label){
  const n = label && label.indexOf('Chain') === 0 ? 25 : k ? 20 : 15, gr = cvF.getBoundingClientRect();
  floatText(GW / 2, stageSmall() ? stageMid() : stageMid() - 26, (label ? label + '  ' : '') + '+' + n + ' coins', {size: 19, c1: '#fff7c2', c2: '#ffb21a', stroke: '#6a2a00', d: 1.2, vy: -12});
  sparkle(x, y, 6, 'gold', 120, CS * .35); snd('coin', 4);
  giveCoins(n, gr.left + x, gr.top + y);
}
function useBoost(k, i){
  const B = G.B, [x, y] = cellXY(i);
  if (!B.placed || G.casting) return;
  PR.inv[k]--; saveP(); G.armed = null; updTray(); buzz(20);
  castSkill(k, i, () => {
    const list = k === 'radar' ? areaIdx(B, i, 1) : k === 'bomb' ? areaIdx(B, i, 2) : rowIdx(B, i);
    const ev = resolveArea(B, list); if (!ev) return;
    snd('booster');
    if (k === 'light'){ PARTS.push({k: 'r', x: BX - 10, y, r0: 0, r1: 0, c: '#fff', w: 0, t: 0, d: .01}); beam(y); }
    else { ring(x, y, CS * .3, CS * (k === 'bomb' ? 3.4 : 2), k === 'bomb' ? '#ffb21a' : '#7ff0ff', 8, .55); sparkle(x, y, k === 'bomb' ? 26 : 14, k === 'bomb' ? 'orange' : 'cyan', 260, CS * .55); if (k === 'bomb'){ G.shake = .3; smoke(x, y, 6); } }
    resolve(ev, i, true);
  });
}
let BEAMS = [];
function beam(y){ BEAMS.push({y, t: 0}); for (let k = 0; k < 18; k++) sparkle(BX + Math.random() * G.B.w * CS, y, 1, 'cyan', 120, CS * .5); }
function checkEnd(origin){
  const B = G.B, L = G.L, cleared = openedSafe(B) >= B.safeTotal;
  if (G.hearts <= 0){ endLevel(false, 'hearts'); return; }
  let done = false;
  if (L.goal === 'clear') done = cleared;
  else if (L.goal === 'gems') done = G.gemsGot >= L.gems || cleared;
  else if (L.goal === 'ice') done = iceLeft(B) === 0 || cleared;
  else if (L.goal === 'score') done = cleared;
  if (done) endLevel(true, '', origin);
  else stuckCheck(origin);
}
function endLevel(win, why, origin){
  if (G.ended) return;
  G.ended = true; G.won = !!win; G.armed = null; updTray();
  const B = G.B;
  if (win){
    let k = 0; const o = G.B.cells[origin == null ? B.onIdx[0] : origin];
    const rest = B.onIdx.filter(i => !B.cells[i].open).sort((a, b) => cheb(B.cells[a], o) - cheb(B.cells[b], o));
    let fin = 0;
    for (const i of rest){
      const c = B.cells[i], d = cheb(c, o);
      if (c.mine){ if (!c.flag){ c.flag = true; c.autoF = true; AN[i].f = NOW + .25 + d * .05; } }
      else { c.ice = 0; c.lock = false; c.flag = false; c.open = true; c.gem = false; c.chest = false; AN[i].o = NOW + .25 + d * .05; fin += 20; k++;
        later(() => { const [x, y] = cellXY(i); sparkle(x, y, 3, 'gold', 110, CS * .45); snd('pop', d + 6); }, 250 + d * 50); }
    }
    G.finale = fin; addScore(fin);
    if (fin){ const [x, y] = cellXY(o === B.cells[origin] ? origin : B.onIdx[0]); later(() => floatText(GW / 2, BY + B.h * CS / 2, `Victory party! +${fin}`, {size: 28, c1: '#fff', c2: '#ffd25a', stroke: '#6a1a8f', d: 1.4}), 300); }
    heroReact('win');
    later(() => { duck(3.6); if (MUS.buf.win && SND) sample('win', .95); else snd('win'); confetti(); }, 350);
    later(() => finale(), 900 + Math.min(900, k * 12));
  } else {
    const o = B.cells[origin == null ? B.onIdx[0] : origin];
    for (const i of B.onIdx){ const c = B.cells[i]; if (c.mine && !c.open && !c.flag){ c.open = true; AN[i].o = NOW + .3 + cheb(c, o) * .06; } }
    heroReact('lose');
    later(() => { duck(2.6); snd('lose'); }, 400);
    later(() => G.daily ? dailyResult(false, why) : failPopup(why), 1400);
  }
}
function confetti(){ const cols = ['#ff5a8a', '#ffd25a', '#5ad1ff', '#8b5cff', '#5aff9a', '#ff8a2a', '#ffffff']; for (let k = 0; k < 140; k++){ PARTS.push({k: 'q', x: Math.random() * GW, y: -20 - Math.random() * 200, vx: (Math.random() - .5) * 80, vy: 80 + Math.random() * 160, g: 120, rot: Math.random() * TAU, vr: (Math.random() - .5) * 10, s: 7 + Math.random() * 7, c: cols[(Math.random() * cols.length) | 0], t: 0, d: 2.6 + Math.random() * 1.2}); } }

/* ---------- board drawing ---------- */
function drawBoard(){
  const g = cxB, B = G.B, s = CS * DP;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cvB.width, cvB.height);
  let sx = 0, sy = 0; if (G.shake > 0){ sx = (Math.random() - .5) * 14 * G.shake * DP; sy = (Math.random() - .5) * 14 * G.shake * DP; }
  g.drawImage(PANEL, sx, sy);
  const preview = G.armed && G.hover >= 0 ? new Set(G.armed === 'radar' ? areaIdx(B, G.hover, 1) : G.armed === 'bomb' ? areaIdx(B, G.hover, 2) : G.armed === 'light' ? rowIdx(B, G.hover) : []) : null;
  for (const i of B.onIdx){
    const c = B.cells[i], a = AN[i];
    let X = (BX + c.x * CS) * DP + sx, Y = (BY + c.y * CS) * DP + sy;
    if (a.sh >= 0 && NOW - a.sh < .35) X += Math.sin((NOW - a.sh) * 70) * s * .07 * (1 - (NOW - a.sh) / .35);
    const showOpen = c.open && a.o <= NOW;
    if (showOpen){
      const p = a.o < 0 ? 1 : Math.min(1, (NOW - a.o) / .26);
      const pop = p < 1 ? (p < .6 ? .55 + p / .6 * .6 : 1.15 - (p - .6) / .4 * .15) : 1;
      if (c.mine){ drawS(g, SP.crater, X, Y, s, pop); drawS(g, SP.bomb, X, Y, s, pop); }
      else { drawS(g, SP.open, X, Y, s, Math.min(1, pop)); if (c.n) drawS(g, SP.num[c.n], X, Y, s, pop); }
      if (p < .55){ g.globalAlpha = 1 - p / .55; drawS(g, jellyOf(B, c), X, Y, s, 1 + p * .5); g.globalAlpha = 1; }
    } else {
      let sc = 1; if (G.pressed === i && !c.open) sc = .9;
      drawS(g, jellyOf(B, c), X, Y, s, sc);
      if (G.pressed === i){ g.globalAlpha = .18; g.fillStyle = '#000'; rrp(g, X + s * .1, Y + s * .1, s * .8, s * .8, s * .2); g.fill(); g.globalAlpha = 1; }
      if (c.ice || (a.th >= 0 && NOW < a.th + .3)){ const p = a.th >= 0 && NOW >= a.th ? (NOW - a.th) / .3 : 0; g.globalAlpha = 1 - p; drawS(g, c.ice === 1 ? SP.ice2 : c.ice === 3 ? SP.ice3 : SP.ice, X, Y, s, 1 + p * .3); g.globalAlpha = 1; }
      if (c.lock || (a.ul > 0 && NOW < a.ul + .4)){ const p = a.ul > 0 && NOW >= a.ul ? (NOW - a.ul) / .4 : 0; g.globalAlpha = .22 * (1 - p); g.fillStyle = '#1a0a40'; rrp(g, X + s * .06, Y + s * .06, s * .88, s * .84, s * .22); g.fill(); g.globalAlpha = 1 - p; drawS(g, SP.lock, X, Y - p * s * .4, s, 1 + p * .4); g.globalAlpha = 1; }
      if (c.flag){ const p = a.f < 0 ? 1 : Math.max(0, Math.min(1, (NOW - a.f) / .3)); if (p > 0){ const b = p < 1 ? Math.sin(p * Math.PI) * .35 + p : 1; drawS(g, c.det ? SP.det : SP.flag, X, Y, s, b); } }
    }
    if (preview && preview.has(i)){ g.globalAlpha = .35 + .15 * Math.sin(NOW * 12); g.fillStyle = G.armed === 'bomb' ? '#ffb21a' : '#7ff0ff'; rrp(g, X + s * .06, Y + s * .06, s * .88, s * .88, s * .24); g.fill(); g.globalAlpha = 1; }
  }
  if (G.tutCell >= 0){ const [x, y] = cellXY(G.tutCell), k = (NOW * 1.6) % 1; g.strokeStyle = `rgba(255,214,70,${1 - k})`; g.lineWidth = 4 * DP; g.beginPath(); g.arc(x * DP, y * DP, CS * (.5 + k * .45) * DP, 0, TAU); g.stroke(); g.strokeStyle = '#ffd23f'; g.lineWidth = 3 * DP; rrp(g, (x - CS / 2) * DP + 2, (y - CS / 2) * DP + 2, CS * DP - 4, CS * DP - 4, CS * .26 * DP); g.stroke(); }
  if (PTR && !PTR.moved && PTR.i >= 0 && !G.armed){
    const k = (performance.now() - PTR.t0) / 380, c = B.cells[PTR.i];
    if (k > .3 && k < 1 && !c.open){ const [x, y] = cellXY(PTR.i); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3 * DP; g.lineCap = 'round'; g.beginPath(); g.arc(x * DP, y * DP, CS * .62 * DP, -Math.PI / 2, -Math.PI / 2 + TAU * (k - .3) / .7); g.stroke(); }
  }
  for (let b = BEAMS.length - 1; b >= 0; b--){
    const bm = BEAMS[b], k = bm.t / .5; if (k >= 1){ BEAMS.splice(b, 1); continue; }
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k;
    const gr = g.createLinearGradient(0, (bm.y - CS * .5) * DP, 0, (bm.y + CS * .5) * DP); gr.addColorStop(0, 'rgba(120,240,255,0)'); gr.addColorStop(.5, 'rgba(220,252,255,1)'); gr.addColorStop(1, 'rgba(120,240,255,0)');
    g.fillStyle = gr; g.fillRect(0, (bm.y - CS * .5) * DP, cvB.width, CS * DP); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
}
function drawS(g, spr, X, Y, s, sc){ if (sc === 1) g.drawImage(spr, X, Y); else { const d = s * (1 - sc) / 2; g.drawImage(spr, X + d, Y + d, s * sc, s * sc); } }

/* ---------- input ---------- */
function bindInput(){
  cvB.addEventListener('pointerdown', e => {
    if (!G || G.ended || G.paused) return;
    aInit();
    const i = cellAt(e); if (i < 0){ return; }
    e.preventDefault();
    PTR = {id: e.pointerId, i, x: e.clientX, y: e.clientY, t0: performance.now(), moved: false, long: false};
    G.pressed = i; G.hover = i;
    try { cvB.setPointerCapture(e.pointerId); } catch (er) {}
    clearTimeout(longTO);
    if (!G.armed) longTO = later(() => { if (PTR && !PTR.moved){ PTR.long = true; G.pressed = -1; const c = G.B.cells[PTR.i]; if (!c.open) toggleFlag(PTR.i); } }, 380);
  });
  cvB.addEventListener('pointermove', e => {
    if (!G) return;
    if (G.armed){ const i = cellAt(e); if (i >= 0) G.hover = i; }
    if (!PTR || e.pointerId !== PTR.id) return;
    if (Math.hypot(e.clientX - PTR.x, e.clientY - PTR.y) > 14){ PTR.moved = true; G.pressed = -1; clearTimeout(longTO); }
  });
  const up = e => {
    if (!PTR || e.pointerId !== PTR.id) return;
    clearTimeout(longTO);
    const p = PTR; PTR = null; G.pressed = -1;
    if (!p.long && !p.moved) act(p.i, 'tap');
  };
  cvB.addEventListener('pointerup', up); cvB.addEventListener('pointercancel', e => { if (PTR && e.pointerId === PTR.id){ clearTimeout(longTO); PTR = null; G.pressed = -1; } });
  cvB.addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- HUD ---------- */
function hudAll(){ qs('#jg-lv').textContent = G.daily ? String(+G.daily.slice(6)) : String(G.lv); qs('#jg .lvb').classList.toggle('day', !!G.daily); qs('#jg-tray').classList.toggle('nob', !!G.daily); hudHearts(false); hudGoal(); hudTime(); placeStars(); qs('#jg-score').textContent = '0'; qs('#jg-fill').style.width = '0%'; }
function hudHearts(lost){
  const el = qs('#jg-hearts'); el.textContent = '';
  for (let k = 0; k < 3; k++){ const h = document.createElement('i'); h.className = 'hrt' + (k < G.hearts ? '' : ' off') + (lost && k === G.hearts ? ' lost' : ''); el.appendChild(h); }
}
function goalText(){
  const L = G.L, B = G.B;
  if (L.goal === 'clear') return [`${openedSafe(B)}/${B.safeTotal}`, 'Clear board'];
  if (L.goal === 'gems') return [`${Math.min(G.gemsGot, L.gems)}/${L.gems}`, 'Gems'];
  if (L.goal === 'ice') return [`${L.goalIce - iceLeft(B)}/${L.goalIce}`, 'Break ice'];
  return [(G.score >= L.target ? '✓ ' : '') + fmt(L.target), 'Target'];
}
function hudGoal(){
  const [v, lbl] = goalText(), el = qs('#jg-goal');
  el.dataset.g = G.L.goal; qs('.gv', el).textContent = v; qs('.gl', el).textContent = lbl;
  const fl = qs('#jg-flags'); if (fl){ let f = 0; for (const i of G.B.onIdx){ const c = G.B.cells[i]; if (c.flag || c.boom) f++; } const left = G.B.mines - f; fl.textContent = String(left); fl.parentNode.classList.toggle('neg', left < 0); if (left < 0 && !G.negTip){ G.negTip = 1; tip('Too many flags — one of them is on a safe tile'); } }
}
function hudTime(){
  const el = qs('#jg-time');
  if (!G.L.time){ el.hidden = true; return; }
  el.hidden = false; const t = Math.max(0, Math.ceil(G.timeLeft)); qs('b', el).textContent = (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); el.classList.toggle('low', t <= 15);
}
function placeStars(){
  const max = G.thr[2] * 1.08, el = qs('#jg-bar');
  el.querySelectorAll('.st').forEach((s, k) => { const v = k === 0 ? (G.L.goal === 'score' ? G.thr[0] : 0) : G.thr[k]; s.style.insetInlineStart = (k === 0 && G.L.goal !== 'score' ? 6 : v / max * 100) + '%'; s.classList.remove('on'); s.hidden = k === 0 && G.L.goal !== 'score'; });
}
function hudScore(dt){
  if (G.shownScore < G.score){ G.shownScore = Math.min(G.score, G.shownScore + Math.max(10, (G.score - G.shownScore) * dt * 6)); qs('#jg-score').textContent = fmt(Math.round(G.shownScore)); }
  const max = G.thr[2] * 1.08; qs('#jg-fill').style.width = Math.min(100, G.shownScore / max * 100) + '%';
  qs('#jg-bar').querySelectorAll('.st').forEach((s, k) => { const v = k === 0 ? G.thr[0] : G.thr[k]; if (k > 0 || G.L.goal === 'score'){ const on = G.shownScore >= v && v > 0; if (on && !s.classList.contains('on')){ s.classList.add('on'); snd('star', k); } } });
  const cb = qs('#jg-combo'); const m = mult(), on = G.combo >= 2 && NOW - G.lastAct < 2.4;
  cb.classList.toggle('on', on); if (on) qs('b', cb).textContent = '×' + m.toFixed(1).replace('.0', '');
  if (G.L.goal === 'score') hudGoal();
}
function updTray(){
  skTray();
  for (const k of BOOSTS){ const b = qs('#jb-' + k); qs('.bc', b).textContent = String(PR.inv[k] || 0); b.classList.toggle('empty', !(PR.inv[k] > 0)); b.classList.toggle('armed', !!G && G.armed === k); b.classList.toggle('act', !!G && k === 'shield' && G.shield); }
  const m = qs('#jt-mode'); if (G) m.classList.toggle('flag', G.mode === 'flag');
  const t = qs('#jg-armtip'); if (G && G.armed){ t.hidden = false; t.textContent = (G.armed === 'light' ? 'Tap a row — ' : 'Tap a tile — ') + skName(G.armed) + (G.armed === 'light' ? ' opens it' : G.armed === 'radar' ? ' reveals around it' : ' clears around it'); } else t.hidden = true;
}
function pulse(sel){ const el = qs(sel); if (!el) return; el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
function comboWord(w){ snd('combo', Math.min(12, G.combo)); const y = stageMid(); floatText(GW / 2, y, w, {size: stageSmall() ? 22 : 30, d: 1.1, c1: '#fffbe0', c2: '#ffb21a', stroke: '#7a1aa8', vy: stageSmall() ? -6 : -16, pop: .8}); }
/* the middle of the hero stage (or just above the board when there is no stage) */
function stageMid(){ if (!(G && G.stage)) return Math.max(40, BY - 34); const s = G.stage; return s.y1 - s.y0 < 110 ? s.y0 + 14 : (s.y0 + s.y1) / 2 + 6; }
const stageSmall = () => !!(G && G.stage && G.stage.y1 - G.stage.y0 < 110);
let tipTO = 0;
function tip(t){ const el = qs('#jg-tip'); el.textContent = t; el.style.top = (G && G.stage ? G.stage.y0 + 50 : BY - 44) + 'px'; el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(tipTO); tipTO = setTimeout(() => { el.hidden = true; }, 2200); }
function flashScreen(k){ const f = qs('#jg-flash'); f.className = ''; void f.offsetWidth; f.className = k; }

/* victory finale: remaining hearts and bonuses turn into points on the live bar */
function finale(){
  const B = G.B, L = G.L, steps = [];
  react('win');
  G.bonus = [];
  const cx = GW / 2, cy = BY + B.h * CS / 2;
  for (let k = 0; k < G.hearts; k++) steps.push(() => {
    const hs = qs('#jg-hearts').children[k], r = hs.getBoundingClientRect(), gr = cvF.getBoundingClientRect();
    hs.classList.add('off');
    fly(HEART, r.left - gr.left + r.width / 2, r.top - gr.top + r.height / 2, cx, cy, .55, () => {
      addScore(1000); snd('combo', 4 + k * 3); buzz(12);
      sparkle(cx, cy, 16, 'pink', 260, 26); burst(cx, cy, 16, ['#ff2d55', '#ff8ab0', '#ffffff', '#ffd25a'], 320, 9, 600); ring(cx, cy, 10, 120, '#ff8ab0', 6, .5);
      floatText(cx, cy, '+1000', {size: 34, c1: '#fff', c2: '#ff5a8a', stroke: '#6a0a3a', d: 1, pop: .8});
    });
  });
  if (G.hearts) G.bonus.push(['Hearts left', G.hearts * 1000]);
  if (!G.hits) steps.push(() => { addScore(1500); G.bonus.push(['Flawless!', 1500]); snd('chest'); sparkle(cx, cy, 20, 'gold', 280, 26); floatText(cx, cy - 40, 'Flawless! +1500', {size: 30, c1: '#fff', c2: '#ffd25a', stroke: '#6a2a00', d: 1.2}); });
  const tb = L.time ? Math.max(0, Math.round(G.timeLeft)) * 20 : Math.max(0, Math.round((B.safeTotal * 1.3 - G.elapsed) * 1.2) * 10);
  if (tb > 0) steps.push(() => { addScore(tb); G.bonus.push([L.time ? 'Time left' : 'Speed bonus', tb]); snd('combo', 9); floatText(cx, cy + 10, (L.time ? 'Time bonus +' : 'Speed bonus +') + tb, {size: 26, c1: '#fff', c2: '#7ff0ff', stroke: '#0a3a6a', d: 1.1}); });
  let fl = 0; for (const i of B.onIdx){ const c = B.cells[i]; if (c.flag && c.mine && !c.det && !c.autoF) fl++; }
  if (fl) steps.push(() => { addScore(fl * 50); G.bonus.push(['Correct flags', fl * 50]); snd('flag'); floatText(cx, cy - 10, 'Correct flags +' + fl * 50, {size: 24, c1: '#fff', c2: '#ffb0c0', stroke: '#6a0a2a', d: 1.1}); });
  steps.forEach((f, k) => later(f, k * 650));
  later(() => { if (G.daily) dailyResult(true); else if (L.goal === 'score' && G.score < L.target) failPopup('score'); else winPopup(); }, steps.length * 650 + 1100);
}
let HEART = null;
