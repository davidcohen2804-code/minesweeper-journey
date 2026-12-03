/* ===================== helpers ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
const store = {
  get(k, d) { try { const v = localStorage.getItem('msw.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('msw.' + k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
};
const sget = (k) => { try { return sessionStorage.getItem('msw.' + k); } catch (e) { return null; } };
const sset = (k, v) => { try { sessionStorage.setItem('msw.' + k, v); } catch (e) { /* storage blocked */ } };
const rid = (n) => { const a = 'abcdefghijkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)]; return s; };
const rseed = () => Math.floor(Math.random() * 4294967296) >>> 0;
const rnd = (a, b) => a + Math.random() * (b - a);
const vib = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* not allowed here */ } };
const initial = (s) => { const a = Array.from(String(s || '?').trim()); return /\d/.test(a[a.length - 1] || '') && a.length > 1 && /^Player/.test(a.join('')) ? a[a.length - 1] : a[0] || '?'; };
const svgURL = (svg) => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
const PCOL = ['#ff5b65', '#42b9ff', '#45d69a', '#b58aff', '#ffc34d', '#ff8dca', '#ff9a3c', '#2fd6d6', '#b6e34a', '#8f9bff'];
const PCN = ['red', 'blue', 'green', 'purple', 'yellow', 'pink', 'orange', 'teal', 'lime', 'indigo'];
const MAXP = 10; /* players in one online room */
const HEROID = /^(ivy|volt|ronin|sakura|shade)$/;
const myHero = () => { try { const h = JOURNEY.state.PR.hero; return HEROID.test(h || '') ? h : ''; } catch (e) { return ''; } };

/* ===================== pictures ===================== */
const NCOL = ['', '#0000ff', '#008000', '#ff0000', '#000080', '#800000', '#008080', '#000000', '#808080'];
const PX = {
  n: {
    1: ['...##...', '..###...', '.####...', '...##...', '...##...', '...##...', '...##...', '...##...', '.######.', '.######.'],
    2: ['.######.', '########', '##....##', '.....###', '...####.', '.####...', '###.....', '##......', '########', '########'],
    3: ['#######.', '########', '......##', '......##', '..#####.', '..#####.', '......##', '......##', '########', '#######.'],
    4: ['.....##.', '....###.', '...####.', '..##.##.', '.##..##.', '##...##.', '########', '########', '.....##.', '.....##.'],
    5: ['########', '########', '##......', '##......', '#######.', '########', '......##', '......##', '########', '#######.'],
    6: ['.######.', '########', '##......', '##......', '#######.', '########', '##....##', '##....##', '########', '.######.'],
    7: ['########', '########', '......##', '.....##.', '....##..', '...##...', '..##....', '..##....', '..##....', '..##....'],
    8: ['.######.', '########', '##....##', '##....##', '.######.', '########', '##....##', '##....##', '########', '.######.'],
  },
  mine: ['......#......', '......#......', '..#.#####.#..', '...#######...', '..##WW#####..', '..##WW#####..', '#############', '..#########..', '..#########..', '...#######...', '..#.#####.#..', '......#......', '......#......'],
  flag: ['.....RR#....', '...RRRR#....', '.RRRRRR#....', '...RRRR#....', '.....RR#....', '.......#....', '.......#....', '.......#....', '.....#####..', '...#########'],
  q: ['.######.', '##....##', '##....##', '.....##.', '....##..', '...##...', '...##...', '........', '...##...', '...##...'],
  x: ['##....##', '.##..##.', '..####..', '...##...', '..####..', '.##..##.', '##....##'],
};
function runs(rows, map, ox, oy) {
  let o = '';
  rows.forEach((r, y) => {
    let x = 0;
    while (x < r.length) {
      const ch = r[x], c = map[ch];
      if (!c) { x++; continue; }
      let e = x;
      while (e < r.length && r[e] === ch) e++;
      o += `<rect x="${ox + x}" y="${oy + y}" width="${e - x}" height="1" fill="${c}"/>`;
      x = e;
    }
  });
  return o;
}
const pxSVG = (body, vb = 16) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" shape-rendering="crispEdges">${body}</svg>`;
const flagSVG = (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M57 20v50" stroke="#15171c" stroke-width="7" stroke-linecap="round"/><path d="M57 17 19 33l38 16z" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width="3" stroke-linejoin="round"/><path d="M57 22 31 33l26 6z" fill="#fff" opacity=".3"/><path d="M41 71h32l6 10H35z" fill="#15171c"/><rect x="27" y="79" width="60" height="9" rx="2" fill="#15171c"/></svg>`;
const ICON = {
  mine: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="mg" cx="38%" cy="34%" r="72%"><stop offset="0" stop-color="#7d879b"/><stop offset=".32" stop-color="#2a303c"/><stop offset="1" stop-color="#050609"/></radialGradient></defs><g stroke="#0c0e13" stroke-width="8" stroke-linecap="round"><path d="M50 10v80M10 50h80M22 22l56 56M78 22 22 78"/></g><g fill="#0c0e13"><circle cx="50" cy="9" r="6"/><circle cx="50" cy="91" r="6"/><circle cx="9" cy="50" r="6"/><circle cx="91" cy="50" r="6"/><circle cx="21" cy="21" r="5"/><circle cx="79" cy="79" r="5"/><circle cx="79" cy="21" r="5"/><circle cx="21" cy="79" r="5"/></g><circle cx="50" cy="50" r="29" fill="url(#mg)"/><ellipse cx="39" cy="38" rx="9" ry="5.5" fill="#fff" opacity=".85" transform="rotate(-35 39 38)"/></svg>',
  bomb: '<svg viewBox="0 0 64 64"><defs><radialGradient id="bb" cx="34%" cy="30%" r="72%"><stop offset="0" stop-color="#6b7283"/><stop offset=".38" stop-color="#1f232c"/><stop offset="1" stop-color="#000"/></radialGradient></defs><circle cx="28" cy="38" r="21" fill="url(#bb)"/><path d="M35 15l9 4-4 9-9-4z" fill="#3b404c" stroke="#000" stroke-width="1.5"/><path d="M42 16c4-6 9-8 13-5" fill="none" stroke="#c48a3b" stroke-width="3" stroke-linecap="round"/><path class="spark" d="M57 3l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#ffd23a" stroke="#ff8a00" stroke-width="1"/><ellipse cx="20" cy="29" rx="6" ry="3.6" fill="#fff" opacity=".75" transform="rotate(-38 20 29)"/></svg>',
  swirl: '<svg viewBox="0 0 64 64"><defs><radialGradient id="swg" cx="50%" cy="50%" r="55%"><stop offset="0" stop-color="#f0fdff"/><stop offset=".45" stop-color="#62d4ff"/><stop offset="1" stop-color="#1c5fd6"/></radialGradient></defs><circle cx="32" cy="32" r="27" fill="url(#swg)" stroke="#0d3f9e" stroke-width="2"/><path d="M33 31c0-2-3-3-4-1-2 3 1 7 5 6 5-1 7-7 4-11-4-6-13-5-16 1-4 8 2 17 11 17 11 0 17-10 14-20" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".95"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="#ffd24a" stroke="#c98a00" stroke-width="1.2" stroke-linejoin="round"/></svg>',
  crown: '<svg viewBox="0 0 32 24"><path d="M3 20 1 6l8 6 7-10 7 10 8-6-2 14z" fill="#ffd24a" stroke="#a86a00" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="19" width="26" height="4" rx="1" fill="#f0a516" stroke="#a86a00" stroke-width="1.2"/><circle cx="16" cy="12" r="2" fill="#ff5b65"/></svg>',
  watch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="13.5" r="8"/><path d="M12 13.5V9M9.5 2.5h5M19 6l1.5-1.5"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M18.4 13a6.5 6.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a6.4 6.4 0 0 0-1.7-1L14 3.5h-4l-.4 2.5a6.4 6.4 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a6.5 6.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a6.4 6.4 0 0 0 1.7 1l.4 2.5h4l.4-2.5a6.4 6.4 0 0 0 1.7-1l2.4 1 2-3.4zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5l-7 7 7 7M19 5l-7 7 7 7"/></svg>',
  spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  globe: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#2f7bff" stroke="#3a2200" stroke-width="2.5"/><path d="M13 14c4 1 6 4 5 7s-5 3-5 7 4 4 4 8M30 9c-2 3 0 6 3 7s6 4 4 8-5 3-5 7" fill="none" stroke="#5be46c" stroke-width="4" stroke-linecap="round"/><path d="M5 24h38M24 5c-6 6-6 32 0 38M24 5c6 6 6 32 0 38" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/><ellipse cx="17" cy="15" rx="5" ry="3" fill="#fff" opacity=".45" transform="rotate(-30 17 15)"/></svg>',
  flags2: '<svg viewBox="0 0 48 48"><g stroke="#0c2a12" stroke-width="3" stroke-linecap="round"><path d="M14 8v32M34 8v32"/></g><path d="M14 7 3 13l11 6z" fill="#ff5b65" stroke="#0c2a12" stroke-width="2" stroke-linejoin="round"/><path d="M34 7l11 6-11 6z" fill="#42b9ff" stroke="#0c2a12" stroke-width="2" stroke-linejoin="round"/><rect x="7" y="38" width="14" height="5" rx="1.5" fill="#0c2a12"/><rect x="27" y="38" width="14" height="5" rx="1.5" fill="#0c2a12"/></svg>',
  trophy: '<svg viewBox="0 0 64 48"><path d="M20 4h24v12c0 9-5 15-12 15S20 25 20 16z" fill="#ffd24a" stroke="#a86a00" stroke-width="2"/><path d="M20 8h-8c0 9 4 13 9 13M44 8h8c0 9-4 13-9 13" fill="none" stroke="#a86a00" stroke-width="2.5"/><path d="M28 31h8l2 7H26z" fill="#f0a516" stroke="#a86a00" stroke-width="2"/><rect x="20" y="38" width="24" height="7" rx="2" fill="#f0a516" stroke="#a86a00" stroke-width="2"/><path d="M25 8v9c0 4 2 7 5 8" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" stroke-linecap="round"/></svg>',
};
function setupPictures() {
  const css = [];
  const u = (s) => svgURL(s);
  for (let k = 1; k <= 8; k++) css.push(`.px .c.n${k}{background-image:${u(pxSVG(runs(PX.n[k], { '#': NCOL[k] }, 4, 3)))}}`);
  const mine = runs(PX.mine, { '#': '#000', W: '#fff' }, 2, 2);
  let x = '';
  for (let k = 0; k < 11; k++) x += `<rect x="${3 + k}" y="${3 + k}" width="2" height="1" fill="#f00"/><rect x="${12 - k}" y="${3 + k}" width="2" height="1" fill="#f00"/>`;
  css.push(`.px .c.m,.px .c.mx,.ico.px-mine{background-image:${u(pxSVG(mine))}}`);
  css.push(`.px .c.wf{background-image:${u(pxSVG(mine + x))}}`);
  css.push(`.px .c.f,.ico.px-flag{background-image:${u(pxSVG(runs(PX.flag, { R: '#f00', '#': '#000' }, 2, 3)))}}`);
  css.push(`.px .c.q{background-image:${u(pxSVG(runs(PX.q, { '#': '#000' }, 4, 3)))}}`);
  css.push(`.ico.px-tile{background-image:${u(pxSVG('<rect x="1" y="1" width="14" height="14" fill="#808080"/><path d="M1 1h14l-2 2H3v10l-2 2z" fill="#fff"/><rect x="3" y="3" width="10" height="10" fill="#c0c0c0"/>'))}}`);
  css.push(`:root{--mine:${u(ICON.mine)}}`);
  PCOL.forEach((c, k) => css.push(`.arc .c.d.p${k},.ovflag.p${k}{--pc:${c};--fl:${u(flagSVG(c))};background-image:var(--fl)}`));
  const st = document.createElement('style');
  st.textContent = css.join('\n');
  document.head.append(st);
  const X = pxSVG(runs(PX.x, { '#': '#000' }, 0, 0), 8).replace('viewBox="0 0 8 8"', 'viewBox="0 0 8 7"');
  $$('.tb .x').forEach((b) => { b.innerHTML = X; });
  $$('.ibtn[data-close],#t-x,#w-x').forEach((b) => { b.innerHTML = ICON.back; });
  $('#t-gear').innerHTML = ICON.gear;
  $('#t-copy').innerHTML = ICON.copy;
  $('#w-copy').innerHTML = ICON.copy;
  $('#ci-classic').innerHTML = FACE.smile;
  $('#ci-turns').innerHTML = ICON.flags2;
  $('#ci-online').innerHTML = ICON.globe;
  $('#gi-bomb').innerHTML = ICON.bomb;
  $('#gi-swirl').innerHTML = ICON.swirl;
}

/* ---------- LED digits and the smiley ---------- */
const SEGP = (() => {
  const t = 1.25, G = 0.7, X0 = 2, X1 = 11, Y0 = 2, YM = 11.5, Y1 = 21;
  const H = (a, b, y) => `${a},${y} ${a + t},${y - t} ${b - t},${y - t} ${b},${y} ${b - t},${y + t} ${a + t},${y + t}`;
  const V = (x, a, b) => `${x},${a} ${x + t},${a + t} ${x + t},${b - t} ${x},${b} ${x - t},${b - t} ${x - t},${a + t}`;
  return { a: H(X0 + G, X1 - G, Y0), b: V(X1, Y0 + G, YM - G), c: V(X1, YM + G, Y1 - G), d: H(X0 + G, X1 - G, Y1), e: V(X0, YM + G, Y1 - G), f: V(X0, Y0 + G, YM - G), g: H(X0 + G, X1 - G, YM) };
})();
const DMAP = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' };
function ledStr(v, d = 3) {
  if (typeof v === 'string') return v;
  v = Math.round(v);
  if (v < 0) return '-' + String(Math.min(-v, 10 ** (d - 1) - 1)).padStart(d - 1, '0');
  return String(Math.min(v, 10 ** d - 1)).padStart(d, '0');
}
function led(el, v, d = 3) {
  const s = ledStr(v, d);
  if (el._v === s) return;
  el._v = s;
  let o = '';
  [...s].forEach((ch, k) => {
    const on = DMAP[ch] || '';
    for (const q of 'abcdefg') o += `<polygon points="${SEGP[q]}" transform="translate(${k * 13} 0)" fill="${on.includes(q) ? '#ff1a1a' : '#470000'}"/>`;
  });
  el.innerHTML = `<svg viewBox="0 0 ${s.length * 13} 23" aria-hidden="true">${o}</svg>`;
  el.setAttribute('aria-label', s);
}
const FROWS = ['......KKKKK......', '....KKYYYYYKK....', '...KYYYYYYYYYK...', '..KYYYYYYYYYYYK..', '.KYYYYYYYYYYYYYK.', '.KYYYYYYYYYYYYYK.', 'KYYYYYYYYYYYYYYYK', 'KYYYYYYYYYYYYYYYK', 'KYYYYYYYYYYYYYYYK', 'KYYYYYYYYYYYYYYYK', 'KYYYYYYYYYYYYYYYK', '.KYYYYYYYYYYYYYK.', '.KYYYYYYYYYYYYYK.', '..KYYYYYYYYYYYK..', '...KYYYYYYYYYK...', '....KKYYYYYKK....', '......KKKKK......'];
const row = (y, a, b) => { const r = []; for (let x = a; x <= b; x++) r.push([x, y]); return r; };
const EYES = [[5, 5], [6, 5], [5, 6], [6, 6], [10, 5], [11, 5], [10, 6], [11, 6]];
const SMILE = [[4, 10], [12, 10], [5, 11], [11, 11], ...row(12, 6, 10)];
const FACES = {
  smile: [...EYES, ...SMILE],
  oh: [...EYES, ...row(10, 7, 9), [6, 11], [10, 11], [6, 12], [10, 12], ...row(13, 7, 9)],
  cool: [...SMILE, ...row(5, 2, 14), ...row(6, 4, 7), ...row(6, 9, 12), ...row(7, 5, 7), ...row(7, 9, 11)],
  dead: [[4, 4], [6, 4], [5, 5], [4, 6], [6, 6], [10, 4], [12, 4], [11, 5], [10, 6], [12, 6], ...row(11, 6, 10), [5, 12], [11, 12], [4, 13], [12, 13]],
};
const FACE = {};
for (const k in FACES) {
  const g = FROWS.map((r) => r.split(''));
  for (const [x, y] of FACES[k]) g[y][x] = 'K';
  FACE[k] = `<svg viewBox="0 0 17 17" shape-rendering="crispEdges" aria-hidden="true">${runs(g.map((r) => r.join('')), { K: '#000', Y: '#ffff00' }, 0, 0)}</svg>`;
}
function setFace(el, k) { if (el._f !== k) { el._f = k; el.innerHTML = FACE[k]; } }

/* ===================== sound ===================== */
const SND = { ctx: null, on: store.get('snd', true) };
function actx() {
  try { if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; } catch (e) { /* older browser */ }
  if (!SND.ctx) { try { const A = window.AudioContext || window.webkitAudioContext; if (A) SND.ctx = new A(); } catch (e) { SND.ctx = null; } }
  const c = SND.ctx;
  if (c && c.state === 'suspended') c.resume().catch(() => {});
  return c;
}
addEventListener('pointerdown', () => actx(), { capture: true, passive: true });
function tone(f, d, o = {}) {
  const c = SND.ctx; if (!c || c.state !== 'running') return;
  const t = c.currentTime + (o.at || 0), osc = c.createOscillator(), g = c.createGain();
  osc.type = o.type || 'square'; osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
  g.gain.setValueAtTime(o.v || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  osc.connect(g).connect(c.destination); osc.start(t); osc.stop(t + d + 0.02);
}
function noise(d, o = {}) {
  const c = SND.ctx; if (!c || c.state !== 'running') return;
  const t = c.currentTime, n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 1.6;
  const s = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; lp.type = 'lowpass'; lp.frequency.setValueAtTime(o.f1 || 2400, t); lp.frequency.exponentialRampToValueAtTime(o.f2 || 80, t + d);
  g.gain.setValueAtTime(o.v || 0.5, t);
  s.connect(lp).connect(g).connect(c.destination); s.start(t);
}
const SFX = {
  tick: () => tone(1800, 0.03, { v: 0.03 }),
  sel: () => tone(660, 0.05, { type: 'triangle', v: 0.05, to: 880 }),
  pop: () => tone(520, 0.1, { type: 'sine', v: 0.14, to: 1150 }),
  ripple: (k) => tone(700 + k * 55, 0.05, { type: 'triangle', v: 0.035 }),
  boom: () => { noise(1.1, { v: 0.9, f1: 3000, f2: 60 }); tone(90, 0.6, { type: 'sine', v: 0.35, to: 35 }); },
  found: () => [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.12, { v: 0.05, at: k * 0.07 })),
  wrong: () => { tone(392, 0.18, { type: 'sawtooth', v: 0.05, to: 330 }); tone(311, 0.3, { type: 'sawtooth', v: 0.05, at: 0.18, to: 233 }); },
  turn: () => { tone(880, 0.08, { type: 'triangle', v: 0.06 }); tone(1320, 0.12, { type: 'triangle', v: 0.05, at: 0.08 }); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, k) => tone(f, 0.14, { v: 0.05, at: k * 0.11 })),
  warn: () => tone(1000, 0.05, { v: 0.045 }),
  ult: () => { noise(0.55, { v: 0.22, f1: 300, f2: 3500 }); [392, 523, 659, 784, 1047].forEach((f, k) => tone(f, 0.16, { v: 0.06, at: 0.45 + k * 0.06 })); },
};
/* the same studio sounds as the Journey when its audio is ready; the little synth is only a fallback */
const JSFX = { sel: () => ['ui'], pop: () => ['pop', 4], ripple: (k) => ['pop', k], boom: () => ['boom'], found: () => ['chest'], wrong: () => ['nope'], turn: () => ['star', 1], win: () => ['winjingle'], warn: () => ['tick'], ult: () => null };
const play = (k, ...a) => {
  if (!SND.on) return;
  try { const m = JSFX[k] && JSFX[k](...a); if (JSFX[k] && (!m || JOURNEY.sfx(m[0], m[1]))) return; } catch (e) { /* journey audio not ready */ }
  try { SFX[k](...a); } catch (e) { /* audio off */ }
};
document.addEventListener('pointerdown', () => { try { JOURNEY.audio(); } catch (e) { /* no audio */ } }, { capture: true, passive: true });
/* a long press is a game move (flag), never "save picture" or a context menu */
document.addEventListener('contextmenu', (e) => { if (!(e.target.closest && e.target.closest('input,textarea,a,[contenteditable]'))) e.preventDefault(); }, { capture: true });
document.addEventListener('dragstart', (e) => { if (e.target && /^(IMG|CANVAS)$/.test(e.target.tagName)) e.preventDefault(); }, { capture: true });

/* ===================== effects ===================== */
const FX = { ps: [], on: false, d: 1, t: 0 };
const fxc = $('#fx'), fxx = fxc.getContext('2d');
function fxSize() { FX.d = Math.min(2, devicePixelRatio || 1); fxc.width = Math.round(innerWidth * FX.d); fxc.height = Math.round(innerHeight * FX.d); }
function fx(p) {
  p.age = 0; p.vx = p.vx || 0; p.vy = p.vy || 0; p.rot = p.rot || 0;
  FX.ps.push(p);
  if (!FX.on) { FX.on = true; FX.t = performance.now(); requestAnimationFrame(fxLoop); }
}
function fxLoop(t) {
  const dt = Math.max(0, Math.min(0.05, (t - FX.t) / 1000)); FX.t = Math.max(FX.t, t);
  const c = fxx; c.setTransform(FX.d, 0, 0, FX.d, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
  const keep = [];
  for (const p of FX.ps) {
    p.age += dt; if (p.age >= p.life) continue;
    if (p.drag) { const f = Math.pow(p.drag, dt * 60); p.vx *= f; p.vy *= f; }
    p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += (p.vr || 0) * dt;
    fxDraw(p, Math.max(0, p.age / p.life)); keep.push(p);
  }
  FX.ps = keep;
  if (keep.length) requestAnimationFrame(fxLoop);
  else { FX.on = false; c.clearRect(0, 0, innerWidth, innerHeight); }
}
function fxDraw(p, k) {
  const c = fxx; c.save();
  switch (p.t) {
    case 'fire': c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k; c.fillStyle = k < 0.2 ? '#fff7c0' : k < 0.45 ? '#ffc23a' : k < 0.7 ? '#ff5a1a' : '#7a1a08'; c.beginPath(); c.arc(p.x, p.y, p.r * (1 - k * 0.7), 0, 7); c.fill(); break;
    case 'smoke': c.globalAlpha = 0.45 * (1 - k); c.fillStyle = '#2c2c38'; c.beginPath(); c.arc(p.x, p.y, p.r * (0.6 + k * 1.2), 0, 7); c.fill(); break;
    case 'deb': c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = 1 - k * k; c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-p.s / 2, p.s / 4, p.s, p.s / 4); break;
    case 'ring': { const e = 1 - (1 - k) ** 3; c.strokeStyle = p.c || '#fff'; c.globalAlpha = (1 - k) * 0.9; c.lineWidth = Math.max(1, (1 - k) * (p.w || 10)); c.beginPath(); c.arc(p.x, p.y, p.R * e, 0, 7); c.stroke(); break; }
    case 'flash': { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.R); g.addColorStop(0, `rgba(255,255,230,${1 - k})`); g.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = g; c.fillRect(p.x - p.R, p.y - p.R, p.R * 2, p.R * 2); break; }
    case 'spark': c.globalCompositeOperation = 'lighter'; c.strokeStyle = p.c; c.globalAlpha = 1 - k; c.lineWidth = p.w || 2.5; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); c.stroke(); break;
    case 'star': { c.translate(p.x, p.y); c.rotate(p.rot); const s = p.s * (1 - k * 0.5); c.globalAlpha = 1 - k; c.fillStyle = p.c; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.34 : s, a = (i * Math.PI) / 4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); break; }
    case 'coin': { c.translate(p.x, p.y); c.scale(Math.cos(p.age * p.fl), 1); c.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1; c.fillStyle = '#ffd24a'; c.strokeStyle = '#a86a00'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, p.s, 0, 7); c.fill(); c.stroke(); break; }
    case 'conf': c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.cos(p.age * p.fl)); c.fillStyle = p.c; c.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); break;
    case 'dust': c.fillStyle = p.c || '#e8e8e8'; c.globalAlpha = (1 - k) * 0.9; c.beginPath(); c.arc(p.x, p.y, p.r * (1 - k * 0.5), 0, 7); c.fill(); break;
    default: break;
  }
  c.restore();
}
function explode(x, y) {
  fx({ t: 'flash', x, y, R: 130, life: 0.22 });
  fx({ t: 'ring', x, y, R: 180, life: 0.55, w: 12 });
  fx({ t: 'ring', x, y, R: 95, life: 0.4, w: 6, c: '#ffd36b' });
  for (let i = 0; i < (RM ? 10 : 46); i++) { const a = rnd(0, 6.283), s = rnd(60, 430); fx({ t: 'fire', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, r: rnd(6, 16), life: rnd(0.35, 0.85), drag: 0.9, g: 240 }); }
  for (let i = 0; i < (RM ? 4 : 14); i++) { const a = rnd(3.4, 6.0), s = rnd(180, 520); fx({ t: 'deb', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 1300, s: rnd(5, 11), vr: rnd(-14, 14), c: ['#c8cdd7', '#ffffff', '#7a8293', '#3a3f4b'][i % 4], life: rnd(0.9, 1.4) }); }
  for (let i = 0; i < (RM ? 3 : 10); i++) fx({ t: 'smoke', x: x + rnd(-14, 14), y: y + rnd(-10, 10), vx: rnd(-40, 40), vy: rnd(-90, -30), r: rnd(10, 22), life: rnd(1, 1.6), drag: 0.97 });
}
function sparkle(x, y, col) {
  fx({ t: 'ring', x, y, R: 85, life: 0.5, w: 7, c: col });
  for (let i = 0; i < (RM ? 8 : 24); i++) { const a = rnd(0, 6.283), s = rnd(90, 330); fx({ t: i % 3 ? 'spark' : 'star', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: i % 2 ? col : '#ffd400', s: rnd(5, 9), vr: rnd(-8, 8), life: rnd(0.45, 0.9), drag: 0.9, g: 120 }); }
  for (let i = 0; i < (RM ? 3 : 9); i++) { const a = rnd(3.6, 5.8), s = rnd(220, 380); fx({ t: 'coin', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 900, s: rnd(5, 7), fl: rnd(8, 14), life: rnd(0.8, 1.1) }); }
}
function dust(x, y, n) {
  for (let i = 0; i < (RM ? 3 : n); i++) { const a = rnd(3.3, 6.1), s = rnd(30, 150); fx({ t: 'dust', x: x + rnd(-8, 8), y: y + rnd(-8, 8), vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 260, r: rnd(2, 4.5), life: rnd(0.4, 0.8), c: i % 2 ? '#ffffff' : '#9aa1b0' }); }
}
function confetti(cols) {
  for (let i = 0; i < (RM ? 30 : 150); i++) fx({ t: 'conf', x: rnd(0, innerWidth), y: rnd(-200, -10), vx: rnd(-60, 60), vy: rnd(80, 260), g: 60, s: rnd(8, 14), vr: rnd(-6, 6), fl: rnd(6, 14), c: cols[i % cols.length], life: rnd(2.6, 3.8), drag: 0.995 });
}
const ovl = $('#ovl');
function ovAdd(cls, r, style) {
  const d = document.createElement('div');
  d.className = cls;
  Object.assign(d.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  if (style) for (const k in style) d.style.setProperty(k, style[k]);
  ovl.append(d);
  d.addEventListener('animationend', () => d.remove());
  setTimeout(() => d.remove(), 2500);
  return d;
}
function floatTxt(x, y, txt, col, delay = 0) {
  setTimeout(() => {
    const d = document.createElement('div');
    d.className = 'float'; d.textContent = txt;
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.setProperty('--pc', col);
    ovl.append(d); setTimeout(() => d.remove(), 1200);
  }, delay);
}
function toast(msg, ms = 2400) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, ms);
}
function avatar(p) {
  const a = document.createElement('span');
  a.className = 'av'; a.style.setProperty('--pc', PCOL[p.col]); a.textContent = initial(p.name);
  const put = (u) => { if (!u || a.classList.contains('hav')) return; a.textContent = ''; a.classList.add('hav'); const im = document.createElement('img'); im.alt = ''; im.src = u; a.prepend(im); };
  if (p.hero && JOURNEY.portrait){ const now = JOURNEY.portraitNow(p.hero); if (now) put(now); else JOURNEY.portrait(p.hero).then(put); }
  return a;
}
function banner(txt, p) {
  const b = $('#banner'); b.textContent = '';
  const d = document.createElement('div');
  d.style.setProperty('--pc', PCOL[p.col]);
  d.append(avatar(p), document.createTextNode(txt));
  b.append(d); b.hidden = false;
  clearTimeout(banner.h); banner.h = setTimeout(() => { b.hidden = true; }, 1400);
}

/* ===================== screens, dialogs, menus ===================== */
let SCR = 'home';
const SCREENS = ['home', 'classic', 'setup', 'online', 'wait', 'turn'];
function show(n) {
  for (const s of SCREENS) $('#s-' + s).hidden = s !== n;
  $('#b-classic').hidden = n !== 'classic';
  $('#b-turn').hidden = n !== 'turn';
  $('#app').className = n === 'classic' ? 'retro' : 'arcade jx';
  if (n !== 'wait' && n !== 'turn') arenaOff();
  const tc = $('meta[name="theme-color"]'); if (tc) tc.content = n === 'classic' ? '#008080' : '#2630a0';
  SCR = n; $('#desk').scrollTop = 0; closeMenu();
  if (n === 'classic') requestAnimationFrame(cSize);
  if (n === 'turn') requestAnimationFrame(tSize);
}
function go(h) {
  const before = location.hash;
  try { location.hash = h; } catch (e) { /* sandbox */ }
  if (location.hash === before) route();
}
function route() {
  const h = location.hash.slice(1);
  const inv = /^room-(\d{4})$/.exec(h), onl = h === 'online' || !!inv;
  if (!onl && NET.chan) netLeave(true);
  if (inv && NET.code !== inv[1]) NET.invite = inv[1];
  if (h !== 'turns' && T.mode === 'local') tStop();
  closeDlg();
  if (!(h === 'classic' || h === 'turns' || onl)) { show('home'); JOURNEY.open(h === 'journey' ? 'map' : 'home'); return; }
  JOURNEY.close();
  if (h === 'classic') { show('classic'); if (!C.st) cNew(); }
  else if (h === 'turns') { if (T.mode === 'local' && T.game) show('turn'); else { show('setup'); renderSetup(); } }
  else if (onl) openOnline();
  else show('home');
}
const ARTIFACT_URL = 'https://claude.ai/artifact/UxMQfsygM5LjvD4gmT5J3w';
function roomLink(code) { return (inClaude() ? ARTIFACT_URL : location.origin + location.pathname) + '#room-' + code; }
function setHash(h) { try { history.replaceState(null, '', '#' + h); } catch (e) { /* sandbox */ } }
function dialog({ title, body, buttons, retro, onOpen }) {
  const d = $('#dlg'); d.className = 'dlg' + (retro ? ' retro' : '');
  $('.dbox', d).className = 'dbox' + (retro ? '' : ' panel');
  $('#dlg-t').textContent = title;
  const b = $('#dlg-b'); b.textContent = '';
  if (typeof body === 'string') b.innerHTML = body; else if (body) b.append(body);
  const r = $('#dlg-r'); r.textContent = '';
  for (const bt of buttons || [{ label: 'Close', primary: true }]) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = retro ? 'btn' + (bt.primary ? ' def' : '') : 'gbtn ' + (bt.primary ? 'gold' : 'blue');
    el.textContent = bt.label;
    el.onclick = () => { closeDlg(); if (bt.act) bt.act(); };
    r.append(el);
  }
  d.hidden = false;
  if (onOpen) onOpen(b);
}
function closeDlg() { $('#dlg').hidden = true; }
function ask(title, msg, yes, fn) {
  dialog({ title, body: `<p style="margin:0">${msg}</p>`, buttons: [{ label: 'Cancel' }, { label: yes, primary: true, act: fn }] });
}
let MENU = null;
function openMenu(items, anchor, retro) {
  if (MENU === anchor) { closeMenu(); return; }
  closeMenu();
  const m = $('#menu'); m.className = 'menu ' + (retro ? 'retro' : 'arc'); m.textContent = '';
  for (const it of items) {
    if (it === '-') { m.append(document.createElement('hr')); continue; }
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem');
    const ck = document.createElement('span'); ck.className = 'ck'; ck.textContent = it.ck ? '✓' : '';
    const tx = document.createElement('span'); tx.textContent = it.t;
    b.append(ck, tx);
    if (it.k) { const k = document.createElement('span'); k.className = 'k'; k.textContent = it.k; b.append(k); }
    b.onclick = () => { closeMenu(); it.a(); };
    m.append(b);
  }
  m.hidden = false;
  const r = anchor.getBoundingClientRect(), mw = m.offsetWidth;
  const right = Math.max(8, Math.min(innerWidth - r.right, innerWidth - mw - 8));
  m.style.right = right + 'px'; m.style.left = 'auto'; m.style.top = (r.bottom + 4) + 'px';
  MENU = anchor; anchor.setAttribute('aria-expanded', 'true');
}
function closeMenu() {
  $('#menu').hidden = true;
  if (MENU) { MENU.setAttribute('aria-expanded', 'false'); MENU = null; }
}
document.addEventListener('pointerdown', (e) => {
  if (MENU && !e.target.closest('#menu') && !MENU.contains(e.target)) closeMenu();
}, true);
function helpTurn() {
  dialog({
    title: 'How turns work',
    body: `<ol class="rules"><li>On your turn, pick a closed tile and guess: <b>Mine!</b> or <b>Safe</b>.</li><li><b>Mine!</b> and you're right: <bdi>+3</bdi> and another turn. Wrong: <bdi>−1</bdi>.</li><li><b>Safe</b> and you're right: <bdi>+1</bdi>. It was a mine? Boom: <bdi>−3</bdi>.</li><li>A number on an open tile tells how many mines touch it, diagonals too. That's how you guess smart.</li><li>The game ends when all the empty tiles are open or all the mines are found. Most points wins.</li></ol>`,
  });
}

/* ===================== Classic (Windows 98, one to one) ===================== */
const LV = { b: { w: 9, h: 9, n: 10 }, i: { w: 16, h: 16, n: 40 }, e: { w: 30, h: 16, n: 99 } };
const LVN = { b: 'Beginner', i: 'Intermediate', e: 'Expert', c: 'Custom' };
const C = { lvl: store.get('lvl', 'b'), cust: store.get('cust', { w: 20, h: 12, n: 40 }), marks: store.get('marks', true), snd: store.get('csnd', false), mode: 'o', zoom: 0, st: null, timer: null };
if (!LVN[C.lvl]) C.lvl = 'b';
const cB = $('#c-board'), cF = $('#c-face'), cM = $('#c-mines'), cT = $('#c-time');
let cEls = [], cPressed = [];
function cNew() {
  clearInterval(C.timer); C.timer = null;
  let { w, h, n } = C.lvl === 'c' ? C.cust : LV[C.lvl];
  if (innerHeight > innerWidth && w > h) [w, h] = [h, w];
  const N = w * h;
  Object.assign(C, { w, h, n, N, nb: nbrs(w, h), st: new Uint8Array(N), mine: new Uint8Array(N), cnt: new Uint8Array(N), opened: 0, flags: 0, started: false, over: false, won: false, t: 0 });
  const a = Array.from({ length: N }, (_, i) => i);
  for (let i = 0; i < n; i++) { const j = i + Math.floor(Math.random() * (N - i)); const t = a[i]; a[i] = a[j]; a[j] = t; C.mine[a[i]] = 1; }
  cCount();
  cB.style.setProperty('--w', w); cB.textContent = ''; cEls = [];
  const fr = document.createDocumentFragment();
  for (let i = 0; i < N; i++) { const d = document.createElement('div'); d.className = 'c'; d.dataset.i = i; fr.append(d); cEls.push(d); }
  cB.append(fr);
  cSize(); cLed(); setFace(cF, 'smile');
  $('#c-tip').textContent = `${LVN[C.lvl]} · ${w}×${h} · ${n} mines\nTap opens · Long-press flags · Tap a number to open around it` + (w > 9 ? '\nUse − and + below to zoom the board' : '');
  $('#c-tip').style.whiteSpace = 'pre-line';
}
function cCount() { C.cnt.fill(0); for (let i = 0; i < C.N; i++) if (!C.mine[i]) for (const j of C.nb[i]) if (C.mine[j]) C.cnt[i]++; }
function deskInner() {
  const d = $('#desk'), s = getComputedStyle(d);
  return [d.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), d.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)];
}
function setCS(b, cs) { b.style.setProperty('--cs', cs + 'px'); b.style.setProperty('--bv', Math.max(2, Math.min(5, Math.round(cs / 9))) + 'px'); }
function cSize() {
  if (!C.st) return;
  const fit = Math.floor((deskInner()[0] - 28) / C.w);
  setCS(cB, Math.max(14, Math.min(64, Math.max(16, Math.min(42, fit)) + C.zoom * 4)));
}
function cClass(i) {
  switch (C.st[i]) {
    case 1: return C.cnt[i] ? 'c o n' + C.cnt[i] : 'c o';
    case 2: return 'c f';
    case 3: return 'c q';
    case 4: return 'c o mx';
    case 5: return 'c o wf';
    case 6: return 'c o m';
    default: return 'c';
  }
}
function cRender() { for (let i = 0; i < C.N; i++) cEls[i].className = cClass(i); }
function cLed() { led(cM, C.n - C.flags); led(cT, C.t); }
function cFace() { setFace(cF, C.over ? (C.won ? 'cool' : 'dead') : 'smile'); }
function cStart(i) {
  C.started = true; C.t = 1; cLed();
  C.timer = setInterval(() => {
    if (SCR !== 'classic' || document.hidden || C.over) return;
    if (C.t < 999) { C.t++; cLed(); if (C.snd) { try { SFX.tick(); } catch (e) { /* audio off */ } } }
  }, 1000);
  if (C.mine[i]) { // Windows: the first click is never a mine; that mine moves to the top-left corner (or the first free square)
    C.mine[i] = 0;
    let j = 0;
    while (j < C.N && (C.mine[j] || j === i)) j++;
    C.mine[j] = 1; cCount();
  }
}
function cFlood(i) {
  const stack = [i];
  while (stack.length) {
    const c = stack.pop();
    if (C.st[c] === 1 || C.st[c] === 2) continue;
    C.st[c] = 1; C.opened++;
    if (C.cnt[c] === 0) for (const j of C.nb[c]) if (C.st[j] === 0 || C.st[j] === 3) stack.push(j);
  }
}
function cReveal(i) {
  if (C.over) return;
  const s = C.st[i]; if (s === 1 || s === 2) return;
  if (!C.started) cStart(i);
  if (C.mine[i]) { cLose([i]); return; }
  cFlood(i); cRender(); cCheckWin();
}
function cChord(i) {
  if (C.over || C.st[i] !== 1 || !C.cnt[i]) return;
  let f = 0; for (const j of C.nb[i]) if (C.st[j] === 2) f++;
  if (f !== C.cnt[i]) return;
  const boom = [];
  for (const j of C.nb[i]) { const s = C.st[j]; if (s === 0 || s === 3) { if (C.mine[j]) boom.push(j); else cFlood(j); } }
  if (boom.length) { cLose(boom); return; }
  cRender(); cCheckWin();
}
function cFlag(i) {
  if (C.over) return;
  const s = C.st[i]; if (s === 1) return;
  if (s === 0) { C.st[i] = 2; C.flags++; } else if (s === 2) { C.st[i] = C.marks ? 3 : 0; C.flags--; } else C.st[i] = 0;
  cEls[i].className = cClass(i); cLed();
}
function cLose(list) {
  C.over = true; clearInterval(C.timer);
  for (const j of list) C.st[j] = 4;
  for (let k = 0; k < C.N; k++) {
    if (C.mine[k] && C.st[k] !== 2 && C.st[k] !== 4) C.st[k] = 6;
    else if (!C.mine[k] && C.st[k] === 2) C.st[k] = 5;
  }
  cRender(); cFace();
  if (C.snd) { try { SFX.boom(); } catch (e) { /* audio off */ } }
}
function cCheckWin() {
  if (C.opened !== C.N - C.n) return;
  C.over = C.won = true; clearInterval(C.timer);
  for (let k = 0; k < C.N; k++) if (C.mine[k]) C.st[k] = 2;
  C.flags = C.n; cLed(); cRender(); cFace();
  if (C.snd) { try { SFX.win(); } catch (e) { /* audio off */ } }
  if (LV[C.lvl] && C.t < best()[C.lvl].t) { const l = C.lvl, t = C.t; setTimeout(() => askName(l, t), 450); }
}
const BEST0 = { b: { t: 999, n: 'Anonymous' }, i: { t: 999, n: 'Anonymous' }, e: { t: 999, n: 'Anonymous' } };
function best() {
  const b = store.get('best', null) || {}, o = {};
  for (const l of ['b', 'i', 'e']) o[l] = b[l] && Number.isInteger(b[l].t) ? { t: b[l].t, n: cleanName(b[l].n, 'Anonymous') } : BEST0[l];
  return o;
}
function askName(l, t) {
  const box = document.createElement('div');
  box.innerHTML = '<p style="margin:0">You have the fastest time for <b></b> level. Please enter your name.</p><input class="ain" maxlength="20">';
  box.querySelector('b').textContent = LVN[l];
  const inp = box.querySelector('input'); inp.value = store.get('bname', '');
  dialog({ title: 'New record', retro: true, body: box, buttons: [{ label: 'OK', primary: true, act() { const B = best(); const nm = cleanName(inp.value, 'Anonymous'); store.set('bname', nm); B[l] = { t, n: nm }; store.set('best', B); showBest(); } }], onOpen() { setTimeout(() => { inp.focus(); inp.select(); }, 50); } });
}
function showBest() {
  const B = best(), box = document.createElement('div');
  for (const l of ['b', 'i', 'e']) {
    const r = document.createElement('div'); r.className = 'brow';
    const a = document.createElement('span'), b = document.createElement('b'), c = document.createElement('span');
    a.textContent = LVN[l]; b.textContent = B[l].t + ' seconds'; c.textContent = B[l].n;
    r.append(a, b, c); box.append(r);
  }
  dialog({ title: 'Fastest Mine Sweepers', retro: true, body: box, buttons: [{ label: 'Reset Scores', act() { store.set('best', BEST0); showBest(); } }, { label: 'OK', primary: true }] });
}
function askCustom() {
  const c = C.cust, box = document.createElement('div'); box.className = 'cust';
  box.innerHTML = '<label for="cu-h">Height:</label><input class="ain" id="cu-h" inputmode="numeric"><label for="cu-w">Width:</label><input class="ain" id="cu-w" inputmode="numeric"><label for="cu-n">Mines:</label><input class="ain" id="cu-n" inputmode="numeric"><p class="note" style="grid-column:1/-1">Height 9–24 · Width 9–30</p>';
  box.querySelector('#cu-h').value = c.h; box.querySelector('#cu-w').value = c.w; box.querySelector('#cu-n').value = c.n;
  dialog({ title: 'Custom Field', retro: true, body: box, buttons: [{ label: 'Cancel' }, { label: 'OK', primary: true, act() {
    const h = clamp(parseInt(box.querySelector('#cu-h').value, 10) || 9, 9, 24), w = clamp(parseInt(box.querySelector('#cu-w').value, 10) || 9, 9, 30);
    const n = clamp(parseInt(box.querySelector('#cu-n').value, 10) || 10, 10, (w - 1) * (h - 1));
    C.cust = { w, h, n }; store.set('cust', C.cust); C.lvl = 'c'; store.set('lvl', 'c'); C.zoom = 0; cNew();
  } }] });
}
function cLevel(l) { C.lvl = l; store.set('lvl', l); C.zoom = 0; cNew(); }
function cUnpress() { for (const i of cPressed) cEls[i].className = cClass(i); cPressed = []; cFace(); }
function bindBoard(el, h) {
  let P = null;
  const cellOf = (e) => { const t = e.target.closest && e.target.closest('.c'); return t && el.contains(t) ? +t.dataset.i : -1; };
  const stop = () => { if (P) { clearTimeout(P.tm); P = null; if (h.cancel) h.cancel(); } };
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button === 2) { const i = cellOf(e); if (i >= 0 && h.right) h.right(i); return; }
    if (e.button > 0 || P) return;
    const i = cellOf(e); if (i < 0) return;
    P = { i, x: e.clientX, y: e.clientY, id: e.pointerId, long: false };
    if (h.long) P.tm = setTimeout(() => { if (P) { P.long = true; if (h.cancel) h.cancel(); h.long(P.i); } }, 380);
    if (h.down) h.down(i);
  });
  el.addEventListener('pointermove', (e) => { if (P && e.pointerId === P.id && Math.hypot(e.clientX - P.x, e.clientY - P.y) > 12) stop(); });
  el.addEventListener('pointerup', (e) => {
    if (!P || e.pointerId !== P.id) return;
    clearTimeout(P.tm); const p = P; P = null;
    if (p.long) return;
    if (h.cancel) h.cancel();
    h.tap(p.i);
  });
  el.addEventListener('pointercancel', stop);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
bindBoard(cB, {
  down(i) {
    if (C.over) return;
    if (C.mode === 'o') {
      const s = C.st[i];
      if (s === 0 || s === 3) cPressed = [i];
      else if (s === 1 && C.cnt[i]) cPressed = C.nb[i].filter((j) => C.st[j] === 0 || C.st[j] === 3);
      for (const j of cPressed) cEls[j].className = 'c p';
    }
    setFace(cF, 'oh');
  },
  cancel: cUnpress,
  tap(i) { if (C.over) return; const s = C.st[i]; if (s === 1) cChord(i); else if (C.mode === 'f') cFlag(i); else cReveal(i); cFace(); },
  long(i) { if (C.over) return; vib(25); const s = C.st[i]; if (s === 1) cChord(i); else if (C.mode === 'o') cFlag(i); else cReveal(i); cFace(); },
  right(i) { cFlag(i); },
});
cF.addEventListener('click', cNew);
addEventListener('keydown', (e) => { if (e.key === 'F2' && SCR === 'classic') { e.preventDefault(); cNew(); } });
$('#c-mg').addEventListener('click', (e) => openMenu([
  { t: 'New', k: 'F2', a: cNew }, '-',
  { t: 'Beginner', ck: C.lvl === 'b', a: () => cLevel('b') }, { t: 'Intermediate', ck: C.lvl === 'i', a: () => cLevel('i') }, { t: 'Expert', ck: C.lvl === 'e', a: () => cLevel('e') }, { t: 'Custom…', ck: C.lvl === 'c', a: askCustom }, '-',
  { t: 'Marks (?)', ck: C.marks, a: () => { C.marks = !C.marks; store.set('marks', C.marks); } },
  { t: 'Sound', ck: C.snd, a: () => { C.snd = !C.snd; store.set('csnd', C.snd); actx(); } }, '-',
  { t: 'Best Times…', a: showBest }, '-',
  { t: 'Exit', a: () => go('journey') },
], e.currentTarget, true));
$('#c-mh').addEventListener('click', (e) => openMenu([
  { t: 'How to Play', a: () => dialog({ title: 'How to Play', retro: true, body: '<ol class="rules"><li>Open every tile that has no mine under it to win.</li><li>Tap opens a tile. Long-press plants a flag (once more: a question mark).</li><li>A number tells how many mines touch that tile, diagonals too.</li><li>Tap a number that already has enough flags around it to open all the rest around it.</li><li>Your first tap is never a mine. The clock starts on your first tap.</li><li>The “Flag” button below turns every tap into a flag. The smiley starts a new game.</li></ol>', buttons: [{ label: 'OK', primary: true }] }) },
  { t: 'About Minesweeper', a: () => dialog({ title: 'About', retro: true, body: '<p style="margin:0">Minesweeper Journey for your phone. Classic mode stays true to the Windows 98 game, with turns and online modes around it.</p>', buttons: [{ label: 'OK', primary: true }] }) },
], e.currentTarget, true));
function cMode(m) { C.mode = m; $('#c-mo').classList.toggle('on', m === 'o'); $('#c-mf').classList.toggle('on', m === 'f'); }
$('#c-mo').addEventListener('click', () => cMode('o'));
$('#c-mf').addEventListener('click', () => cMode('f'));
$('#c-zo').addEventListener('click', () => { C.zoom = Math.max(-6, C.zoom - 1); cSize(); });
$('#c-zi').addEventListener('click', () => { C.zoom = Math.min(6, C.zoom + 1); cSize(); });

/* ===================== turns (local and online share this) ===================== */
const T = { mode: null, game: null, sel: -1, tl: 30, turnStart: 0, lock: 0, myIdx: -1, gid: null, applied: '', endShown: false, cells: [], tick: null, lastSec: -1, cs: 36, remoteAim: -1, absent: new Set(), ret: null, ret2: null, tmr: null, stk: [], succ: [], ultAt: [] };
/* ---------- the hero arena above the board (drawn by the Journey module) ---------- */
const ARN = { on: null };
function arenaOn(cv, get) { try { if (ARN.on !== cv) { JOURNEY.arena.start(cv, get, $('#t-cut')); ARN.on = cv; } } catch (e) { console.error(e); } }
function arenaOff() { if (!ARN.on) return; ARN.on = null; try { JOURNEY.arena.stop(); } catch (e) { /* gone */ } }
function arenaAct(k, kind, tier) { try { if (ARN.on) JOURNEY.arena.act(k, kind, tier || 1); } catch (e) { console.error(e); } }
/* health: every point a player wins hurts all rivals, every point lost hurts yourself — so the bars always rank like the scores */
function hpOf(g) {
  const N = g.P, gain = g.stat.map((s) => s.s + 3 * s.f), pen = g.stat.map((s) => s.w + 3 * s.b), tot = gain.reduce((a, b) => a + b, 0);
  const D = gain.map((x, k) => tot - x + pen[k]), S = Math.max(8, g.n * 3 * Math.max(1, N - 1) / Math.max(2, N) * 1.1, Math.max(...D) * 1.15);
  return D.map((d) => Math.max(0, 1 - d / S));
}
function arenaState() {
  const g = T.game; if (!g) return null;
  const top = Math.max(...g.score);
  let tf = null; if (T.tl && !g.ended) tf = Math.max(0, Math.min(1, (T.tl - (Date.now() - T.turnStart) / 1000) / T.tl));
  return { P: g.players.map((p, k) => ({ name: p.name, col: p.col, hero: p.hero || '', me: T.mode === 'online' && k === T.myIdx, off: T.absent.has(k) })), turn: g.turn, hp: hpOf(g), score: g.score, ended: g.ended, win: g.ended ? g.score.map((s, k) => (s === top ? k : -1)).filter((k) => k >= 0) : [], tf, snd: SND.on };
}
function waitState() {
  const g = NET.g; if (!g) return null;
  return { P: g.pl.map((s) => ({ name: s[1], col: s[2], hero: HEROID.test(s[3] || '') ? s[3] : '', me: s[0] === NET.uid, off: false })), turn: -1, hp: g.pl.map(() => 1), score: g.pl.map(() => 0), ended: false, win: [], tf: null, lobby: true, snd: SND.on };
}
const tB = $('#t-board'), tF = $('#t-face');
function tStart(game, opts) {
  Object.assign(T, { game, sel: -1, lock: 0, endShown: false, turnStart: Date.now(), lastSec: -1, remoteAim: -1, absent: new Set(), stk: [], succ: [], ultAt: [] }, opts);
  tBuild(); show('turn'); tRenderAll(); arenaOn($('#t-arena'), arenaState);
  clearInterval(T.tick); T.tick = setInterval(tTick, 200); tTick();
  setTimeout(() => { if (T.game === game && !game.ended && !game.seq) tAnnounce(null); }, 350);
}
function tStop() { clearInterval(T.tick); T.tick = null; T.game = null; T.mode = null; T.sel = -1; T.gid = null; ovl.textContent = ''; $('#banner').hidden = true; if (ARN.on === $('#t-arena')) arenaOff(); }
function tBuild() {
  const g = T.game; tB.textContent = ''; tB.style.setProperty('--w', g.w); T.cells = [];
  const fr = document.createDocumentFragment();
  for (let i = 0; i < g.N; i++) { const d = document.createElement('div'); d.className = 'c'; d.dataset.i = i; fr.append(d); T.cells.push(d); }
  T.ret = document.createElement('div'); T.ret.className = 'ret'; T.ret.hidden = true;
  T.ret2 = document.createElement('div'); T.ret2.className = 'ret remote'; T.ret2.hidden = true;
  fr.append(T.ret, T.ret2); tB.append(fr);
  $('#t-chips').textContent = ''; T.tmr = null;
  setCS(tB, Math.max(22, Math.min(50, Math.floor((deskInner()[0] - 26) / g.w))));
  const online = T.mode === 'online';
  $('#t-title').textContent = online ? roomTitle() : g.P + ' players';
  $('#t-copy').hidden = !online; $('#t-dot').hidden = !online;
  setFace(tF, 'smile');
}
function tSize() {
  const g = T.game; if (!g || SCR !== 'turn') return;
  const [iw, ih] = deskInner(), ar = $('#t-arena');
  const fitW = Math.floor((Math.min(iw, 520) - 22) / g.w);
  const chrome = $('#s-turn').offsetHeight - $('#t-bw').offsetHeight - ar.offsetHeight, avail = ih - chrome - 4;
  /* the board gets the same cells as the Classic screen; the hero arena takes the rest of the height */
  const want = Math.max(16, Math.min(42, fitW));
  const arH = clamp(Math.round(avail - g.h * want), 58, g.P > 5 ? 260 : 240);
  ar.style.height = arH + 'px';
  const fitH = Math.floor((avail - arH) / g.h);
  T.cs = Math.max(16, Math.min(want, fitH)); setCS(tB, T.cs); tRet();
}
function tCell(i) {
  const g = T.game, el = T.cells[i], s = g.st[i];
  let cls = 'c', txt = '';
  if (s === 0) {
    if (g.ended) { if (g.mine[i]) cls = 'c o m'; else { cls = 'c o' + (g.cnt[i] ? ' n' + g.cnt[i] : ''); txt = g.cnt[i] || ''; } }
    else if (i === T.sel) cls = 'c sel' + (T.mode === 'online' && NET.pend ? ' pend' : '');
  } else if (s === 1) { cls = 'c o' + (g.cnt[i] ? ' n' + g.cnt[i] : ''); txt = g.cnt[i] || ''; }
  else if (s === 2) cls = 'c d p' + g.players[g.own[i]].col;
  else cls = 'c x';
  el.className = cls;
  if (el.textContent !== String(txt)) el.textContent = txt;
  return el;
}
function tRenderAll() { const g = T.game; if (!g) return; for (let i = 0; i < g.N; i++) tCell(i); tChips(); tHeader(); tRet(); tStatus(); }
function myTurn() { const g = T.game; return !!g && !g.ended && (T.mode === 'local' || T.myIdx === g.turn); }
function canAct() { return myTurn() && !T.lock && !(T.mode === 'online' && NET.pend); }
function tChips() {
  const g = T.game, el = $('#t-chips');
  if (el.children.length !== g.P) {
    el.textContent = '';
    el.style.setProperty('--cols', g.P <= 3 ? g.P : g.P === 4 ? 2 : g.P <= 6 ? 3 : g.P <= 8 ? 4 : 5); el.classList.toggle('dense', g.P > 6);
    g.players.forEach((p, k) => {
      const c = document.createElement('div'); c.className = 'chip'; c.style.setProperty('--pc', PCOL[p.col]);
      const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = p.name;
      const sc = document.createElement('span'); sc.className = 'sc'; sc.innerHTML = '<b></b>' + ICON.star;
      const box = document.createElement('span'); box.className = 'ci2'; box.append(nm, sc);
      if (T.mode === 'online' && k === T.myIdx) { const tg = document.createElement('span'); tg.className = 'tag'; tg.textContent = 'You'; box.append(tg); }
      const av = avatar(p); c.append(av, box); el.append(c);
    });
  }
  const top = Math.max(...g.score);
  [...el.children].forEach((c, k) => {
    c.classList.toggle('cur', !g.ended && g.turn === k);
    c.classList.toggle('off', T.absent.has(k));
    $('.sc b', c).textContent = g.score[k];
    const av = $('.av', c); let cr = $('.crown', av);
    const lead = top > 0 && g.score[k] === top;
    if (lead && !cr) { cr = document.createElement('span'); cr.className = 'crown'; cr.innerHTML = ICON.crown; av.append(cr); } else if (!lead && cr) cr.remove();
  });
  const cur = el.children[g.turn];
  if (!g.ended && T.tl && cur) {
    if (!T.tmr) { T.tmr = document.createElement('span'); T.tmr.className = 'tmr'; T.tmr.innerHTML = ICON.watch + '<b></b>'; }
    if (T.tmr.parentNode !== cur) cur.append(T.tmr);
  } else if (T.tmr) T.tmr.remove();
}
function tHeader() { const g = T.game; led($('#t-mines'), g.minesLeft); $('#t-mleft b').textContent = g.minesLeft; }
function tStatus() {
  const g = T.game, st = $('#a-status'); if (!g) return;
  st.textContent = '';
  const p = g.players[g.turn];
  let main, sub = '';
  st.classList.toggle('ev', !!(T.lock && T.ev));
  if (T.lock && T.ev && !g.ended) {
    const q = g.players[T.ev.p], n = q.name;
    const t = { safe: '+1 for ' + n, found: 'Mine found! +3 for ' + n, wrong: 'No mine there. −1 for ' + n, boom: 'Boom! −3 for ' + n, timeout: 'Time is up for ' + n, skip: 'Skipping ' + n }[T.ev.kind];
    if (t) { st.append(avatar(q)); const m = document.createElement('span'); m.textContent = t; st.append(m); $('#a-mine').disabled = true; $('#a-safe').disabled = true; return; }
  }
  if (g.ended) main = 'Game over';
  else if (T.mode === 'online' && T.myIdx < 0) { main = 'Watching · ' + p.name + "'s turn"; }
  else if (T.mode === 'online' && T.myIdx !== g.turn) { main = p.name + "'s turn"; sub = 'Waiting…'; }
  else {
    main = T.mode === 'online' ? 'Your turn!' : p.name + "'s turn";
    sub = NET.pend && T.mode === 'online' ? 'Sending…' : T.sel >= 0 ? "What's under it?" : 'Pick a closed tile';
  }
  if (!g.ended) st.append(avatar(p));
  const m = document.createElement('span'); m.textContent = main; st.append(m);
  if (sub) { const s = document.createElement('small'); s.textContent = sub; st.append(s); }
  const ok = canAct() && T.sel >= 0;
  $('#a-mine').disabled = !ok; $('#a-safe').disabled = !ok;
}
function tRet() {
  const g = T.game; if (!g || !T.ret) return;
  const cs = T.cs;
  const place = (el, i, col) => {
    const x = i % g.w, y = Math.floor(i / g.w);
    Object.assign(el.style, { left: (x * cs - 4) + 'px', top: (y * cs - 4) + 'px', width: (cs + 8) + 'px', height: (cs + 8) + 'px' });
    if (col) el.style.setProperty('--rc', col);
    el.hidden = false;
  };
  if (T.sel >= 0 && !g.ended) place(T.ret, T.sel); else T.ret.hidden = true;
  const ra = T.remoteAim;
  if (ra >= 0 && ra < g.N && g.st[ra] === 0 && !g.ended && ra !== T.sel) place(T.ret2, ra, PCOL[g.players[g.turn].col]); else T.ret2.hidden = true;
}
function tTap(i) {
  const g = T.game; if (!g || g.ended) return;
  if (!canAct()) { if (T.mode === 'online' && T.myIdx >= 0 && g.turn !== T.myIdx) toast("It's not your turn yet"); return; }
  if (g.st[i] !== 0) return;
  const prev = T.sel; T.sel = prev === i ? -1 : i;
  if (prev >= 0) tCell(prev);
  if (T.sel >= 0) tCell(T.sel);
  tRet(); tStatus(); play('sel');
  if (T.mode === 'online') netAim(T.sel);
}
bindBoard(tB, { tap: tTap });
function tGuess(a) {
  if (!canAct() || T.sel < 0) return;
  const i = T.sel;
  if (T.mode === 'local') tPlay(enc(i, a), true); else netMove(i, a);
}
$('#a-mine').addEventListener('click', () => tGuess('m'));
$('#a-safe').addEventListener('click', () => tGuess('s'));
function tPlay(code, anim) {
  const g = T.game, ev = g.apply(code);
  if (ev.kind === 'over') return ev;
  if (ev.p != null) {
    const k = ev.p; T.stk[k] = T.stk[k] || 0; T.succ[k] = T.succ[k] || 0;
    if (ev.kind === 'safe' || ev.kind === 'found') {
      T.stk[k]++; T.succ[k]++;
      let tr = ev.kind === 'found' ? (T.stk[k] >= 3 ? 3 : 2) : T.stk[k] >= 5 ? 3 : T.stk[k] >= 3 ? 2 : 1;
      if (tr === 3 && T.succ[k] - (T.ultAt[k] == null ? -99 : T.ultAt[k]) < 4) tr = 2;
      if (tr === 3) T.ultAt[k] = T.succ[k];
      ev.tier = tr;
    } else if (ev.kind === 'wrong' || ev.kind === 'boom' || ev.kind === 'timeout') T.stk[k] = 0;
  }
  const prev = T.sel; T.sel = -1; T.turnStart = Date.now(); T.lastSec = -1; T.remoteAim = -1;
  if (prev >= 0 && prev !== ev.cell) tCell(prev);
  let dur = 0;
  if (anim) { T.ev = ev; dur = tAnim(ev); } else for (let i = 0; i < g.N; i++) tCell(i);
  T.turnStart = Date.now() + dur;
  tChips(); tHeader(); tRet();
  if (anim) T.lock++;
  tStatus();
  setTimeout(() => {
    if (anim) T.lock = Math.max(0, T.lock - 1);
    if (T.game !== g) return;
    tStatus();
    if (g.ended) tEnd(); else if (anim) tAnnounce(ev);
  }, dur);
  return ev;
}
function rings(op) { let m = 0; for (const [, d] of op) m = Math.max(m, d); return m; }
function ripple(op) {
  const g = T.game, by = new Map();
  for (const [i, d] of op) { if (!by.has(d)) by.set(d, []); by.get(d).push(i); }
  for (const [d, list] of by) {
    setTimeout(() => {
      if (T.game !== g) return;
      for (const i of list) tCell(i).classList.add('rv');
      if (d > 0 && d < 12) play('ripple', d);
    }, d * 38);
  }
}
function flyCube(r) {
  ovAdd('fly', r, { '--dx': rnd(-70, 70) + 'px', '--r': rnd(-220, 220) + 'deg', 'border-width': tB.style.getPropertyValue('--bv') || '4px' });
}
function jolt(i) {
  const g = T.game, x0 = i % g.w, y0 = Math.floor(i / g.w);
  for (let y = y0 - 2; y <= y0 + 2; y++) for (let x = x0 - 2; x <= x0 + 2; x++) {
    if (x < 0 || y < 0 || x >= g.w || y >= g.h || (x === x0 && y === y0)) continue;
    const el = T.cells[y * g.w + x], d = Math.hypot(x - x0, y - y0), f = (RM ? 0 : 7) / d;
    el.style.setProperty('--jx', ((x - x0) / d) * f + 'px'); el.style.setProperty('--jy', ((y - y0) / d) * f + 'px');
    el.classList.remove('jo'); void el.offsetWidth; el.classList.add('jo');
    setTimeout(() => el.classList.remove('jo'), 450);
  }
}
function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 700); }
function faceFlash(k, ms) {
  setFace(tF, k); clearTimeout(faceFlash.h);
  faceFlash.h = setTimeout(() => { if (T.game) setFace(tF, T.game.ended ? 'cool' : 'smile'); }, ms);
}
function tAnim(ev) {
  const g = T.game, P = g.players[ev.p], col = PCOL[P.col];
  const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
  switch (ev.kind) {
    case 'safe': {
      const [x, y, r] = mid(T.cells[ev.cell]);
      flyCube(r); dust(x, y, 12); ripple(ev.opened);
      play('pop'); floatTxt(x, y, '+1', col, 100); faceFlash('smile', 300); arenaAct(ev.p, 'safe', ev.tier); if (ev.tier >= 3) vib([20, 40, 20]);
      return 420 + Math.min(700, rings(ev.opened) * 40);
    }
    case 'wrong': {
      const [x, y, r] = mid(T.cells[ev.cell]);
      ovAdd('ovflag p' + P.col, r); play('wrong'); faceFlash('oh', 1100); vib(40); arenaAct(ev.p, 'wrong');
      restart($('#t-panel'), 'redflash');
      setTimeout(() => { if (T.game !== g) return; flyCube(r); dust(x, y, 10); ripple(ev.opened); floatTxt(x, y, '−1', col); }, 430);
      return 950 + Math.min(600, rings(ev.opened) * 40);
    }
    case 'found': {
      arenaAct(ev.p, 'found', ev.tier); if (ev.tier >= 3) vib([20, 40, 20]);
      const el = tCell(ev.cell); el.classList.add('drop');
      const [x, y] = mid(el);
      setTimeout(() => sparkle(x, y, col), 230);
      play('found'); faceFlash('cool', 1300); floatTxt(x, y, '+3', col, 180); vib(30);
      return 1000;
    }
    case 'boom': {
      arenaAct(ev.p, 'boom');
      const el = T.cells[ev.cell]; el.className = 'c flash'; el.textContent = '';
      const [x, y] = mid(el);
      explode(x, y); play('boom'); vib([80, 40, 140]);
      setTimeout(() => { if (T.game === g) tCell(ev.cell); }, 140);
      if (!RM) restart($('#t-panel'), 'shake');
      jolt(ev.cell); faceFlash('dead', 1600); floatTxt(x, y, '−3', col, 260);
      return 1350;
    }
    case 'timeout': toast('Time is up for ' + P.name); play('wrong'); arenaAct(ev.p, 'timeout'); return 500;
    case 'skip': toast(P.name + ' is offline — skipping'); return 400;
    default: for (let i = 0; i < g.N; i++) tCell(i); return 150;
  }
}
/* the hero of player k jumps out of their chip: attack every rival on a found mine, get hurt on a boom */
function heroFight(k, kind) {
  const g = T.game; if (!g || RM || !JOURNEY.poseURL) return;
  const P = g.players[k]; if (!P || !P.hero) return;
  const chips = [...$('#t-chips').children], me = chips[k]; if (!me) return;
  const r = me.getBoundingClientRect(), ov = $('#ovl');
  JOURNEY.poseURL(P.hero, kind === 'found' ? 'attack' : 'hurt').then((u) => {
    if (!u || T.game !== g) return;
    const im = document.createElement('img'); im.className = 'hpop' + (kind === 'boom' ? ' hurt' : ''); im.src = u; im.alt = '';
    const h = Math.min(150, innerHeight * .2); im.style.height = h + 'px'; im.style.left = (r.left + r.width / 2) + 'px'; im.style.top = (r.bottom + 4) + 'px';
    ov.append(im); setTimeout(() => im.remove(), 1500);
    if (kind !== 'found') { restart(me, 'hit'); return; }
    chips.forEach((c, j) => {
      if (j === k) return; const t = c.getBoundingClientRect(), sh = document.createElement('i'); sh.className = 'hshot';
      sh.style.setProperty('--pc', PCOL[P.col]); sh.style.left = (r.left + r.width / 2) + 'px'; sh.style.top = (r.top + r.height / 2) + 'px'; ov.append(sh);
      const a = sh.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 1, offset: .2 }, { transform: `translate(calc(-50% + ${t.left + t.width / 2 - r.left - r.width / 2}px), calc(-50% + ${t.top + t.height / 2 - r.top - r.height / 2}px)) scale(.8)`, opacity: 1 }], { duration: 520, delay: 260 + j * 40, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'both' });
      a.onfinish = () => { sh.remove(); restart(c, 'hit'); };
    });
  });
}
function tAnnounce(ev) {
  const g = T.game; if (!g || g.ended) return;
  if (ev && ev.extra) { try { JOURNEY.arena.say(g.turn, 'Extra turn!'); } catch (e) { /* no arena */ } }
  if (myTurn()) { play('turn'); vib(20); }
  restart($('#a-status'), 'turnin');
}
function tTick() {
  const g = T.game; if (!g) return;
  let sec = null, frac = 1;
  if (T.tl && !g.ended) {
    const left = Math.max(0, Math.min(T.tl, T.tl - (Date.now() - T.turnStart) / 1000));
    sec = Math.ceil(left); frac = left / T.tl;
    if (sec !== T.lastSec) { T.lastSec = sec; if (sec > 0 && sec <= 3 && myTurn()) play('warn'); }
    if (T.mode === 'local' && left <= 0 && !T.lock && SCR === 'turn') { tPlay('zzt', true); return; }
  }
  led($('#t-clock'), g.ended || sec == null ? '---' : sec);
  if (T.tmr) {
    $('b', T.tmr).textContent = sec == null ? '' : sec + 's';
    T.tmr.classList.toggle('low', sec != null && frac <= 0.3);
    T.tmr.classList.toggle('beat', sec != null && sec <= 3 && !RM);
  }
}
function tEnd() {
  if (T.endShown) return;
  const g = T.game; T.endShown = true; T.sel = -1;
  const rest = [];
  for (let i = 0; i < g.N; i++) if (g.st[i] === 0) rest.push(i);
  rest.forEach((i, k) => setTimeout(() => { if (T.game === g) tCell(i).classList.add('rv'); }, k * 16));
  tRet(); tChips(); tStatus(); setFace(tF, 'cool'); led($('#t-clock'), '---');
  setTimeout(() => { if (T.game === g && SCR === 'turn') tResults(); }, Math.min(1500, 450 + rest.length * 16));
}
function tResults() {
  const g = T.game;
  if (T.mode === 'online') fbRecord(g);
  const order = g.players.map((p, k) => ({ p, k, s: g.score[k], st: g.stat[k] })).sort((a, b) => b.s - a.s);
  const top = order[0].s, win = order.filter((o) => o.s === top);
  const box = document.createElement('div'); box.className = 'res';
  const h = document.createElement('div'); h.className = 'rh'; h.innerHTML = ICON.trophy;
  const ht = document.createElement('span'); ht.textContent = win.length > 1 ? 'Tie! ' + win.map((o) => o.p.name).join(' & ') : win[0].p.name + ' wins!';
  h.append(ht); box.append(h);
  const nums = [];
  order.forEach((o, r) => {
    const row = document.createElement('div'); row.className = 'rrow' + (o.s === top ? ' top' : '');
    const rk = document.createElement('span'); rk.className = 'rk'; rk.textContent = r + 1;
    const rn = document.createElement('span'); rn.className = 'rn';
    const b = document.createElement('b'); b.textContent = o.p.name + (T.mode === 'online' && o.k === T.myIdx ? ' (you)' : '');
    const sm = document.createElement('small'); sm.textContent = [`Mines ${o.st.f}`, `Safe ${o.st.s}`, o.st.b ? `Boom ${o.st.b}` : '', o.st.w ? `Misses ${o.st.w}` : ''].filter(Boolean).join(' · ');
    rn.append(b, sm);
    const rs = document.createElement('span'); rs.className = 'rs'; rs.textContent = '0'; nums.push([rs, o.s]);
    row.append(rk, avatar(o.p), rn, rs); box.append(row);
  });
  const t0 = performance.now();
  const count = (t) => { const k = Math.min(1, (t - t0) / 1200); for (const [el, v] of nums) el.textContent = Math.round(v * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(count); };
  requestAnimationFrame(count);
  let buttons;
  if (T.mode === 'local') buttons = [{ label: 'Menu', act: () => go('journey') }, { label: 'Play again', primary: true, act: startLocal }];
  else if (NET.role === 'h') buttons = [{ label: 'Leave', act: () => netLeave() }, { label: 'Another round', primary: true, act: hostAgain }];
  else buttons = [{ label: 'Leave', act: () => netLeave() }, { label: 'Close', primary: true, act: () => toast('Waiting for the host to start a new round') }];
  dialog({ title: 'Game over', body: box, buttons });
  confetti([PCOL[win[0].p.col], '#ffd24a', '#ffffff', '#4de5ff', PCOL[order[order.length - 1].p.col]]);
  play('win');
}
$('#t-x').addEventListener('click', () => {
  if (T.mode === 'online') ask('Leave the room', 'Leave this game?', 'Leave', () => netLeave());
  else ask('Exit', 'End the game and go back to the menu?', 'Exit', () => go('journey'));
});
$('#t-gear').addEventListener('click', (e) => openMenu([
  { t: 'Sound', ck: SND.on, a: () => { SND.on = !SND.on; store.set('snd', SND.on); actx(); if (SND.on) play('sel'); } },
  { t: 'How to play', a: helpTurn },
  ...(T.mode === 'online' ? [{ t: 'Copy the room link', a: copyCode }] : []), '-',
  { t: T.mode === 'online' ? 'Leave the room' : 'Exit the game', a: () => $('#t-x').click() },
], e.currentTarget, false));
function copyCode() {
  if (!NET.code) return;
  const link = roomLink(NET.code), box = $('#w-link');
  const manual = () => { if (SCR === 'wait') { box.focus(); box.select(); } toast('Room link: ' + link, 5000); };
  try { navigator.clipboard.writeText(link).then(() => toast('Room link copied. Send it to your friends!'), manual); } catch (e) { manual(); }
}
$('#w-copy2').addEventListener('click', copyCode);
$('#w-link').addEventListener('focus', (e) => e.target.select());
$('#t-pill').addEventListener('click', () => { if (T.mode === 'online') copyCode(); });
$('#w-pill').addEventListener('click', copyCode);
addEventListener('resize', () => { fxSize(); if (SCR === 'classic') cSize(); if (SCR === 'turn') tSize(); });

/* ===================== turns on one phone ===================== */
const LS = { n: clamp(store.get('ln', 2) | 0, 2, 4), names: store.get('lnames', ['', '', '', '']), cols: store.get('lcols', [0, 1, 2, 3]), size: store.get('lsize', 'm'), tl: store.get('ltl', 30), round: 0 };
if (!Array.isArray(LS.names) || LS.names.length < 4) LS.names = ['', '', '', ''];
if (!Array.isArray(LS.cols) || LS.cols.length < 4 || new Set(LS.cols.slice(0, 4)).size < 4 || !LS.cols.every((c) => Number.isInteger(c) && c >= 0 && c < PCOL.length)) LS.cols = [0, 1, 2, 3];
if (!SIZES[LS.size]) LS.size = 'm';
if (!TIMES.includes(LS.tl)) LS.tl = 30;
function segFill(el, items, cur, fn) {
  /* same options as on screen: only move the highlight (re-creating the buttons on every room update could swallow a tap) */
  const sig = items.map((it) => it.v + '|' + it.l + '|' + (it.s || '')).join(';');
  if (el.dataset.sig === sig && el.children.length === items.length) {
    items.forEach((it, k) => { const b = el.children[k]; b.className = it.v === cur ? 'on' : ''; b.onclick = fn ? () => fn(it.v) : null; });
    return;
  }
  el.dataset.sig = sig;
  el.textContent = '';
  for (const it of items) {
    const b = document.createElement('button'); b.type = 'button';
    b.className = it.v === cur ? 'on' : '';
    const t = document.createElement('span'); t.textContent = it.l; b.append(t);
    if (it.s) { const s = document.createElement('small'); s.textContent = it.s; b.append(s); }
    if (fn) b.onclick = () => fn(it.v);
    el.append(b);
  }
}
const sizeItems = () => Object.keys(SIZES).map((k) => ({ v: k, l: SIZES[k].l, s: `${SIZES[k].w}×${SIZES[k].h}` }));
const timeItems = () => TIMES.map((t) => ({ v: t, l: t ? t + 's' : 'None', s: t ? 'per turn' : 'no limit' }));
function renderSetup() {
  $$('#l-count button').forEach((b) => { b.className = +b.dataset.v === LS.n ? 'on' : ''; });
  segFill($('#l-size'), sizeItems(), LS.size, (v) => { LS.size = v; store.set('lsize', v); renderSetup(); });
  segFill($('#l-time'), timeItems(), LS.tl, (v) => { LS.tl = v; store.set('ltl', v); renderSetup(); });
  const box = $('#l-players'); box.textContent = '';
  for (let k = 0; k < LS.n; k++) {
    const row = document.createElement('div'); row.className = 'prow';
    const sw = document.createElement('button'); sw.type = 'button'; sw.className = 'sw';
    sw.style.setProperty('--pc', PCOL[LS.cols[k]]); sw.setAttribute('aria-label', 'Color: ' + PCN[LS.cols[k]]);
    sw.onclick = () => {
      const used = new Set(LS.cols.slice(0, LS.n).filter((_, j) => j !== k));
      let c = LS.cols[k];
      do { c = (c + 1) % PCOL.length; } while (used.has(c));
      LS.cols[k] = c; store.set('lcols', LS.cols); renderSetup();
    };
    const inp = document.createElement('input'); inp.className = 'ain'; inp.maxLength = 14; inp.placeholder = 'Player ' + (k + 1); inp.value = LS.names[k] || '';
    inp.oninput = () => { LS.names[k] = inp.value; store.set('lnames', LS.names); };
    row.append(sw, inp); box.append(row);
  }
}
$$('#l-count button').forEach((b) => b.addEventListener('click', () => {
  LS.n = +b.dataset.v; store.set('ln', LS.n);
  const seen = new Set();
  for (let k = 0; k < 4; k++) { while (seen.has(LS.cols[k])) LS.cols[k] = (LS.cols[k] + 1) % PCOL.length; seen.add(LS.cols[k]); }
  renderSetup();
}));
function startLocal() {
  const S = SIZES[LS.size];
  const players = [];
  const hs = ['ivy', 'volt', 'ronin', 'sakura', 'shade'], mine = myHero(), order = mine ? [mine, ...hs.filter((h) => h !== mine)] : hs;
  for (let k = 0; k < LS.n; k++) players.push({ name: cleanName(LS.names[k], 'Player ' + (k + 1)), col: LS.cols[k], hero: order[k % order.length] });
  const game = new TurnGame({ seed: rseed(), w: S.w, h: S.h, n: S.n, players, s0: LS.round % LS.n });
  LS.round++;
  T.mode = 'local';
  tStart(game, { mode: 'local', tl: LS.tl, myIdx: -1, gid: rid(6), applied: '' });
}
$('#l-go').addEventListener('click', startLocal);

/* ===================== online with friends =====================
   Everyone who has this page open shares one room. Presence is the only channel every viewer may use,
   so a game lives in presence: the host keeps the seed and the move list in its own presence (x.g) and
   advertises the room (gl); players put their move request in theirs (x.rq). Every phone replays the
   same moves from the same seed. If the host leaves, the first seated player still here takes over. */
const NET = { room: null, avail: undefined, conn: true, chan: null, code: null, role: null, g: null, lastHost: 0, joinAt: 0, pend: null, rq: null, aim: -1, unsub: [], iv: null, gone: {}, lobbyGl: null, peersBy: new Map(), hostUid: null, me: { name: store.get('oname', ''), col: clamp(store.get('ocol', 0) | 0, 0, 5) } };
NET.uid = sget('uid');
if (!NET.uid || !/^[a-z0-9]{6,16}$/.test(NET.uid)) { NET.uid = rid(10); sset('uid', NET.uid); }
let roomP = null;
const inClaude = () => !!(window.claude && typeof window.claude.use === 'function');
function getRoom() {
  if (!roomP) {
    roomP = (async () => {
      let r = null;
      if (inClaude()) {
        NET.kind = 'claude';
        try { r = await window.claude.use('room'); } catch (e) { r = null; }
      } else {
        NET.kind = 'fb';
        try { const fb = await fbInit(); await FB.ready; if (FB.user) r = fbRoom(fb); } catch (e) { r = null; NET.fbErr = true; }
      }
      NET.room = r; NET.avail = !!r;
      if (!r) setTimeout(() => { roomP = null; }, 0);
      if (r) {
        try {
          r.onPeers(() => { if (SCR === 'online') renderLobby(); }, () => { NET.avail = false; if (SCR === 'online') renderLobby(); });
          r.onConnection((c) => { NET.conn = c; netDot(); if (SCR === 'online') renderLobby(); }, () => {});
        } catch (e) { /* older runtime */ }
      }
      if (SCR === 'online') renderLobby();
      return r;
    })();
  }
  return roomP;
}
function chanFor(room, code) {
  let x = {}, alive = true;
  return {
    presence(patch) {
      for (const k in patch) { if (patch[k] === null) delete x[k]; else x[k] = patch[k]; }
      x.k = code;
      return alive ? room.presence({ x: Object.assign({}, x) }) : Promise.resolve();
    },
    peers() {
      const out = [];
      for (const p of room.peers()) {
        const px = p.presence && p.presence.x;
        if (px && typeof px === 'object' && px.k === code) out.push({ peer: p.peer, sameTab: p.sameTab, presence: px, updatedAt: p.updatedAt });
      }
      return out;
    },
    onPeers(fn, err) { return room.onPeers(() => { if (alive) fn(); }, err); },
    leave() { alive = false; x = {}; return room.presence({ x: null }); },
  };
}
const myName = () => cleanName(NET.me.name);
function openOnline() {
  if (NET.chan) { if (NET.g && NET.g.st !== 'w' && T.mode === 'online' && T.game) show('turn'); else { show('wait'); renderWait(); } return; }
  show('online'); renderLobby(); getRoom();
  if (!inClaude()) fbInit().catch(() => { NET.fbErr = true; renderLobby(); });
  const inp = $('#o-name'); if (document.activeElement !== inp) inp.value = NET.me.name;
}
function lobbyRooms() {
  const out = new Map();
  if (!NET.room) return [];
  let peers = [];
  try { peers = NET.room.peers(); } catch (e) { peers = []; }
  for (const p of peers) {
    const gl = p.presence && p.presence.gl;
    if (!gl || typeof gl !== 'object' || p.sameTab) continue;
    if (typeof gl.c !== 'string' || !/^\d{4}$/.test(gl.c)) continue;
    const r = { c: gl.c, h: cleanName(gl.h), rn: roomName(gl.rn), n: clamp(gl.n | 0, 1, MAXP), s: gl.s === 'p' ? 'p' : 'w', z: SIZES[gl.z] ? gl.z : 'm', t: p.updatedAt || 0, col: clamp(gl.cl | 0, 0, PCOL.length - 1) };
    const o = out.get(r.c); if (!o || o.t < r.t) out.set(r.c, r);
  }
  return [...out.values()].sort((a, b) => (a.s === b.s ? b.t - a.t : a.s === 'w' ? -1 : 1));
}
function renderLobby() {
  const dot = $('#o-dot'), st = $('#o-st');
  const site = !inClaude();
  $('#o-acct').hidden = !site;
  $('#o-note').textContent = 'To play together, send your friends the link to this page. Your room will show up in their list.' + (site ? '' : ' You need to be signed in to Claude.');
  if (site) {
    const signed = !!FB.user;
    $('#o-login').hidden = signed || !FB.fb; $('#o-who').hidden = !signed;
    $('#o-me').hidden = !signed;
    if (signed) renderWho();
  }
  if (site && FB.fb && !FB.user) { dot.className = 'dot wait'; st.textContent = 'Sign in with Google'; }
  else if (site && NET.fbErr && !NET.avail) { dot.className = 'dot bad'; st.textContent = 'No connection — check your internet'; }
  else if (NET.avail === undefined || (site && !FB.fb)) { dot.className = 'dot wait'; st.textContent = 'Connecting…'; }
  else if (!NET.avail) { dot.className = 'dot bad'; st.textContent = 'Online is not available here'; }
  else if (NET.conn === false) { dot.className = 'dot wait'; st.textContent = 'Connecting…'; }
  else { dot.className = 'dot ok'; st.textContent = 'Online · connected'; }
  $('#o-create').disabled = !NET.avail; $('#o-join').disabled = !NET.avail;
  const sws = $('#o-sw');
  if (sws.children.length !== PCOL.length) {
    sws.textContent = '';
    PCOL.forEach((c, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.style.setProperty('--pc', c); b.setAttribute('aria-label', 'Color ' + PCN[k]); b.onclick = () => { NET.me.col = k; store.set('ocol', k); fbSaveMe(); renderLobby(); }; sws.append(b); });
  }
  [...sws.children].forEach((b, k) => b.classList.toggle('on', k === NET.me.col));
  heroPick($('#o-hero'));
  const iv = $('#o-inv');
  iv.hidden = !NET.invite;
  if (NET.invite) iv.textContent = site && !FB.user ? `You're invited to room ${NET.invite}. Sign in with Google and you'll join automatically.` : !cleanName(NET.me.name, '') ? `You're invited to room ${NET.invite}. Type your name and tap “Join” below.` : `Joining room ${NET.invite}…`;
  if (NET.invite && !$('#o-code').value) $('#o-code').value = NET.invite;
  setTimeout(tryInvite, 0);
  const L = $('#o-list'); L.textContent = '';
  const rooms = lobbyRooms();
  if (!rooms.length) {
    const e = document.createElement('div'); e.className = 'empty';
    e.textContent = site && !FB.user ? 'Sign in with Google to see the open rooms here.' : NET.avail === false ? 'Meanwhile you can play “Turns on one phone”. Online play works when the page is opened by someone signed in to Claude with access to it.' : 'No open rooms right now. Create a room and send your friends the link to this page.';
    L.append(e);
  }
  for (const r of rooms) {
    const row = document.createElement('div'); row.className = 'room';
    const tx = document.createElement('span'); tx.className = 'rt';
    const b = document.createElement('b'); b.textContent = r.rn || r.h + "'s room";
    const s = document.createElement('small'); s.textContent = `${r.rn ? 'Host ' + r.h + ' · ' : ''}${r.n} in the room · ${SIZES[r.z].l} board${r.s === 'p' ? ' · playing now' : ''}`;
    tx.append(b, s);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'gbtn small ' + (r.s === 'w' ? 'green' : 'blue');
    btn.textContent = r.s === 'w' ? 'Join' : 'Watch';
    btn.onclick = () => enter(r.c, false);
    row.append(avatar({ name: r.h, col: r.col }), tx, btn); L.append(row);
  }
}
$('#o-name').addEventListener('input', (e) => { NET.me.name = e.target.value; store.set('oname', NET.me.name); fbSaveMe(); });
function tryInvite() {
  const c = NET.invite;
  if (!c || NET.chan || !NET.avail || SCR !== 'online' || !cleanName(NET.me.name, '')) return;
  NET.invite = null; enter(c, false);
}
function needName() {
  if (cleanName(NET.me.name, '')) return false;
  toast('Type your name first'); $('#o-name').focus(); return true;
}
async function enter(code, host, hostG) {
  if (needName()) return;
  const room = await getRoom();
  if (!room) { toast('Online is not available here'); return; }
  if (NET.chan) await netLeave(true);
  NET.chan = chanFor(room, code); NET.code = code; NET.role = host ? 'h' : 'p';
  Object.assign(NET, { joinAt: Date.now(), lastHost: Date.now(), gone: {}, pend: null, rq: null, aim: -1, hostUid: host ? NET.uid : null });
  NET.g = host ? hostG : null;
  try { NET.unsub.push(NET.chan.onPeers(() => netSync(), () => {})); } catch (e) { /* listener refused */ }
  pubSelf();
  clearInterval(NET.iv); NET.iv = setInterval(netTick, 300);
  setHash('room-' + code);
  show('wait'); renderWait(); netSync();
}
$('#o-create').addEventListener('click', () => {
  if (needName()) return;
  const box = document.createElement('div'); box.className = 'rnbox';
  const lb = document.createElement('label'); lb.className = 'lbl'; lb.textContent = 'Name your room'; lb.htmlFor = 'dlg-rn';
  const inp = document.createElement('input'); inp.className = 'ain'; inp.id = 'dlg-rn'; inp.maxLength = 22; inp.autocomplete = 'off'; inp.value = myName() + "'s room"; inp.placeholder = 'Room name';
  const nt = document.createElement('p'); nt.className = 'note'; nt.textContent = 'Friends see this name in the list of open rooms.';
  box.append(lb, inp, nt);
  const go2 = () => createRoom(roomName(inp.value) || myName() + "'s room");
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { closeDlg(); go2(); } });
  dialog({ title: 'New room', body: box, buttons: [{ label: 'Cancel' }, { label: 'Create room', primary: true, act: go2 }], onOpen: () => { try { inp.focus(); inp.select(); } catch (e) { /* no focus */ } } });
});
function createRoom(rn) {
  const used = new Set(lobbyRooms().map((r) => r.c));
  let code; do { code = String(1000 + Math.floor(Math.random() * 9000)); } while (used.has(code));
  enter(code, true, { id: rid(8), ep: 1, sd: rseed(), z: 'm', w: SIZES.m.w, h: SIZES.m.h, n: SIZES.m.n, tl: 30, s0: 0, pl: [[NET.uid, myName(), NET.me.col, myHero()]], mvs: '', st: 'w', rn });
}
const roomTitle = () => (NET.g && NET.g.rn) || 'Room ' + (NET.code || '');
/* pick your hero (lobby and room) */
function heroPick(el) {
  if (!el) return;
  let hs = []; try { hs = JOURNEY.heroes(); } catch (e) { return; }
  const cur = myHero();
  if (el.children.length !== hs.length) {
    el.textContent = '';
    hs.forEach((h) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hp'; b.dataset.h = h.id; b.style.setProperty('--hc', h.col); b.setAttribute('aria-label', h.name);
      const im = document.createElement('img'); im.alt = ''; JOURNEY.portrait(h.id).then((u) => { if (u) im.src = u; });
      const s = document.createElement('small'); s.textContent = h.name; b.append(im, s);
      b.onclick = () => { JOURNEY.setHero(h.id); play('sel'); heroPick(el); if (NET.chan) pubSelf(); if (SCR === 'wait') renderWait(); };
      el.append(b);
    });
  }
  [...el.children].forEach((b) => b.classList.toggle('on', b.dataset.h === cur));
}
$('#o-join').addEventListener('click', () => {
  const v = $('#o-code').value.replace(/\D/g, '');
  if (!/^\d{4}$/.test(v)) { toast('A room code has 4 digits'); return; }
  enter(v, false);
});
function pubSelf() { if (NET.role === 'h') pubHost(); else pubPlayer(); }
function pubPlayer() {
  if (!NET.chan) return;
  NET.gi = NET.g ? NET.g.id : null;
  NET.chan.presence({ v: 1, r: 'p', u: NET.uid, nm: myName(), cl: NET.me.col, hr: myHero() || null, rq: NET.rq || null, aim: NET.aim, gi: NET.gi, g: null }).catch(() => {});
  lobbyList(null);
}
function pubHost() {
  if (!NET.chan || !NET.g) return;
  const g = NET.g;
  NET.chan.presence({ v: 1, r: 'h', u: NET.uid, nm: myName(), cl: NET.me.col, rq: null, aim: NET.aim, g: packG(g) }).catch(() => {});
  lobbyList({ c: NET.code, h: myName(), cl: NET.me.col, n: g.pl.length, z: g.z, s: g.st === 'w' ? 'w' : 'p', rn: g.rn || '' });
}
function lobbyList(gl) {
  const s = JSON.stringify(gl);
  if (s === NET.lobbyGl || !NET.room) return;
  NET.lobbyGl = s;
  NET.room.presence({ gl }).catch(() => {});
}
function netAim(i) { NET.aim = i; pubSelf(); }
function better(a, b) {
  if (a.g.ep !== b.g.ep) return a.g.ep > b.g.ep;
  if (a.g.mvs.length !== b.g.mvs.length) return a.g.mvs.length > b.g.mvs.length;
  return String(a.peer) < String(b.peer);
}
function netSync() {
  const ch = NET.chan; if (!ch) return;
  let peers = [];
  try { peers = ch.peers(); } catch (e) { peers = []; }
  const now = Date.now();
  NET.peersBy = new Map();
  for (const p of peers) { const pr = p.presence; if (pr && typeof pr.u === 'string' && /^[a-z0-9]{6,16}$/.test(pr.u)) NET.peersBy.set(pr.u, p); }
  NET.peersBy.set(NET.uid, { peer: 'me', sameTab: true, presence: { u: NET.uid, r: NET.role, nm: myName(), cl: NET.me.col } });
  let best = NET.role === 'h' && NET.g ? { g: NET.g, peer: (peers.find((p) => p.sameTab) || {}).peer || '', me: true, u: NET.uid } : null;
  for (const p of peers) {
    if (p.sameTab) continue;
    const pr = p.presence; if (!pr || pr.r !== 'h') continue;
    const g = parseG(pr.g); if (!g) continue;
    const cand = { g, peer: p.peer, me: false, u: pr.u, at: p.updatedAt || now };
    if (!best || better(cand, best)) best = cand;
  }
  if (best && !best.me) {
    NET.lastHost = now; NET.hostUid = best.u;
    if (NET.role === 'h') { NET.role = 'p'; pubPlayer(); }
    NET.g = best.g;
    if (hostStuck(best, now)) takeOver(now);
  } else if (best && best.me) { NET.lastHost = now; NET.hostUid = NET.uid; }
  else if (NET.g && NET.role !== 'h' && now - NET.lastHost > 5000) {
    const holders = NET.g.pl.filter((s) => { const p = NET.peersBy.get(s[0]); return s[0] === NET.uid || !!(p && p.presence && p.presence.gi === NET.g.id); });
    const rank = holders.findIndex((s) => s[0] === NET.uid);
    if (rank >= 0 && now - NET.lastHost > 5000 * (rank + 1)) {
      NET.g = JSON.parse(JSON.stringify(NET.g)); NET.g.ep++;
      NET.role = 'h'; NET.hostUid = NET.uid; NET.lastHost = now; NET.rq = null; NET.pend = null;
      pubHost(); toast('The host left. Your phone now runs the room');
    }
  }
  if (!NET.g) { if (now - NET.joinAt > 12000) { toast('No room found with that code'); netLeave(); } return; }
  if (NET.role === 'p' && NET.gi !== NET.g.id) pubPlayer();
  applyG();
  if (NET.role === 'h' && NET.chan) hostTick(now);
}
/* the host's phone went to sleep with its presence still up: the move clock ran out long ago, or my move
   waits unanswered. The player whose turn it is (or, on a time-out, the first seated player here) takes over. */
function hostStuck(best, now) {
  const g = NET.g, game = T.game;
  if (!g || g.st !== 'p' || !game || T.gid !== g.id || game.ended || T.myIdx < 0 || now - best.at < 4000) return false;
  if (NET.pend && now - NET.pend.at > 4500 && game.turn === T.myIdx) return true;
  if (!g.tl || now - T.turnStart < g.tl * 1000 + 9000) return false;
  const first = g.pl.find((s) => s[0] !== best.u && NET.peersBy.has(s[0]));
  return !!first && first[0] === NET.uid;
}
function takeOver(now) {
  const rq = parseRq(NET.rq), g = JSON.parse(JSON.stringify(NET.g));
  g.ep++;
  NET.g = g; NET.role = 'h'; NET.hostUid = NET.uid; NET.lastHost = now;
  if (rq && rq.id === g.id && T.game && rq.seq === T.game.seq && T.game.turn === T.myIdx && T.game.st[rq.cell] === 0) g.mvs += enc(rq.cell, rq.a);
  NET.rq = null; NET.pend = null;
  pubHost();
}
function applyG() {
  const g = NET.g; if (!g) return;
  if (g.st === 'w') {
    if (T.mode === 'online') { tStop(); closeDlg(); }
    if (SCR !== 'wait') show('wait');
    renderWait(); return;
  }
  if (T.mode !== 'online' || T.gid !== g.id || !T.game) {
    closeDlg();
    const players = g.pl.map((s) => ({ uid: s[0], name: s[1], col: s[2], hero: HEROID.test(s[3] || '') ? s[3] : '' }));
    NET.pend = null; NET.rq = null;
    tStart(new TurnGame({ seed: g.sd, w: g.w, h: g.h, n: g.n, players, s0: g.s0 }), { mode: 'online', tl: g.tl, myIdx: g.pl.findIndex((s) => s[0] === NET.uid), gid: g.id, applied: '' });
  }
  if (g.mvs !== T.applied) {
    if (g.mvs.startsWith(T.applied)) {
      const add = g.mvs.slice(T.applied.length), k = add.length / 3;
      T.applied = g.mvs;
      for (let j = 0; j < k; j++) tPlay(add.substr(j * 3, 3), j === k - 1 && k <= 3 && SCR === 'turn');
    } else {
      const players = g.pl.map((s) => ({ uid: s[0], name: s[1], col: s[2], hero: HEROID.test(s[3] || '') ? s[3] : '' }));
      const game = new TurnGame({ seed: g.sd, w: g.w, h: g.h, n: g.n, players, s0: g.s0 });
      for (let j = 0; j < g.mvs.length; j += 3) game.apply(g.mvs.substr(j, 3));
      T.game = game; T.applied = g.mvs; T.sel = -1; tBuild(); tRenderAll();
      if (game.ended) tEnd();
    }
    if (NET.pend && T.game.seq > NET.pend.seq) { NET.pend = null; NET.rq = null; NET.aim = -1; pubSelf(); }
  }
  const game = T.game;
  T.absent = new Set(g.pl.map((s, k) => (NET.peersBy.has(s[0]) ? -1 : k)).filter((k) => k >= 0));
  const seat = g.pl[game.turn], hp = seat && seat[0] !== NET.uid ? NET.peersBy.get(seat[0]) : null;
  const aim = hp && hp.presence && Number.isInteger(hp.presence.aim) ? hp.presence.aim : -1;
  if (aim !== T.remoteAim) { T.remoteAim = aim; tRet(); }
  tChips(); tStatus(); netDot();
}
function freeCol(g, want, u) {
  const used = new Set(g.pl.filter((s) => s[0] !== u).map((s) => s[2]));
  if (!used.has(want)) return want;
  for (let c = 0; c < PCOL.length; c++) if (!used.has(c)) return c;
  return want;
}
function netTick() {
  if (!NET.chan) return;
  netSync();
  if (!NET.chan) return;
  const now = Date.now();
  if (NET.pend && now - NET.pend.at > 8000) { NET.pend = null; NET.rq = null; pubPlayer(); toast("That move didn't go through — try again"); if (T.game) { tStatus(); if (T.sel >= 0) tCell(T.sel); } }
}
function hostTick(now) {
  const g = NET.g; if (!g) return;
  const by = NET.peersBy; let ch = false;
  for (const s of g.pl) if (by.has(s[0])) delete NET.gone[s[0]]; else if (!NET.gone[s[0]]) NET.gone[s[0]] = now;
  if (g.st === 'w') {
    for (const [u, p] of by) {
      if (u === NET.uid) continue;
      const pr = p.presence; if (!pr || pr.r !== 'p') continue;
      const nm = cleanName(pr.nm), cl = Number.isInteger(pr.cl) ? clamp(pr.cl, 0, PCOL.length - 1) : 0, hr = HEROID.test(pr.hr || '') ? pr.hr : '';
      const s = g.pl.find((x) => x[0] === u);
      if (!s) { if (g.pl.length < MAXP) { g.pl.push([u, nm, freeCol(g, cl, u), hr]); ch = true; } }
      else {
        if (s[1] !== nm) { s[1] = nm; ch = true; }
        if ((s[3] || '') !== hr) { s[3] = hr; ch = true; }
        const fc = freeCol(g, cl, u); if (s[2] !== fc) { s[2] = fc; ch = true; }
      }
    }
    const keep = g.pl.filter((s) => s[0] === NET.uid || !NET.gone[s[0]] || now - NET.gone[s[0]] < 6000);
    if (keep.length !== g.pl.length) { g.pl = keep; ch = true; }
    const me = g.pl.find((s) => s[0] === NET.uid);
    if (me && me[1] !== myName()) { me[1] = myName(); ch = true; }
    if (me && (me[3] || '') !== myHero()) { me[3] = myHero(); ch = true; }
    if (me) { const fc = freeCol(g, NET.me.col, NET.uid); if (me[2] !== fc) { me[2] = fc; ch = true; } }
    if (!me) { g.pl.unshift([NET.uid, myName(), freeCol(g, NET.me.col, NET.uid), myHero()]); ch = true; }
  } else if (g.st === 'p') {
    const game = T.game;
    if (game && T.gid === g.id && T.applied === g.mvs) {
      if (game.ended) { g.st = 'e'; ch = true; }
      else {
        const seat = g.pl[game.turn];
        if (seat[0] !== NET.uid) {
          const p = by.get(seat[0]);
          if (p) {
            const rq = parseRq(p.presence.rq);
            if (rq && rq.id === g.id && rq.seq === game.seq && rq.cell < game.N && game.st[rq.cell] === 0) { g.mvs += enc(rq.cell, rq.a); ch = true; }
          } else if (now - NET.gone[seat[0]] > 8000) { g.mvs += 'zzk'; ch = true; }
        }
        if (!ch && g.tl && now - T.turnStart > g.tl * 1000 + 1200) { g.mvs += 'zzt'; ch = true; }
      }
    }
  }
  if (ch) { pubHost(); applyG(); }
}
function netMove(i, a) {
  const g = T.game; if (!NET.g || !g) return;
  if (NET.role === 'h') {
    if (g.turn !== T.myIdx || g.st[i] !== 0) return;
    NET.g.mvs += enc(i, a); NET.aim = -1; pubHost(); applyG(); return;
  }
  NET.pend = { seq: g.seq, at: Date.now() };
  NET.rq = `${NET.g.id}.${g.seq}.${i}.${a}`; NET.aim = i;
  pubPlayer(); tCell(i); tStatus();
}
function hostStart() {
  const g = NET.g; if (NET.role !== 'h' || !g || g.pl.length < 2) return;
  Object.assign(g, { id: rid(8), ep: g.ep + 1, sd: rseed(), mvs: '', st: 'p', s0: 0 });
  pubHost(); applyG();
}
function hostAgain() {
  const g = NET.g; if (NET.role !== 'h' || !g) return;
  const by = NET.peersBy;
  g.pl = g.pl.filter((s) => s[0] === NET.uid || by.has(s[0]));
  for (const [u, p] of by) {
    if (g.pl.length >= MAXP) break;
    if (p.presence && p.presence.r === 'p' && !g.pl.some((s) => s[0] === u)) g.pl.push([u, cleanName(p.presence.nm), freeCol(g, clamp(p.presence.cl | 0, 0, PCOL.length - 1), u), HEROID.test(p.presence.hr || '') ? p.presence.hr : '']);
  }
  const P = g.pl.length;
  Object.assign(g, { id: rid(8), ep: g.ep + 1, sd: rseed(), mvs: '', st: P >= 2 ? 'p' : 'w', s0: P >= 2 ? (g.s0 + 1) % P : 0 });
  pubHost(); applyG();
}
function renderWait() {
  const g = NET.g;
  if (NET.code) {
    const link = roomLink(NET.code);
    if ($('#w-link').value !== link) $('#w-link').value = link;
    $('#w-wa').href = 'https://wa.me/?text=' + encodeURIComponent(`Come play Minesweeper with me! Room ${NET.code}:\n${link}`);
  }
  $('#w-title').textContent = roomTitle();
  led($('#w-led'), NET.code || '----', 4); $('#w-code').textContent = NET.code || '----';
  const host = NET.role === 'h';
  $('#w-rnrow').hidden = !host || !g; $('#w-rname').hidden = host || !g || !g.rn; if (g && !host) $('#w-rname').textContent = g.rn || '';
  if (host && g && document.activeElement !== $('#w-rn')) $('#w-rn').value = g.rn || '';
  const seated = !!(g && g.pl.some((s) => s[0] === NET.uid)); $('#w-herow').hidden = !seated; if (seated) heroPick($('#w-hero'));
  if (g) arenaOn($('#w-arena'), waitState); $('#w-arena').classList.toggle('big', !!(g && g.pl.length > 5));
  const chips = $('#w-chips'); chips.textContent = '';
  if (!g) {
    const e = document.createElement('div'); e.className = 'empty'; e.style.gridColumn = '1/-1'; e.textContent = 'Finding the room…'; chips.append(e);
    $('#w-set').hidden = true; $('#w-start').hidden = true; $('#w-msg').textContent = ''; return;
  }
  chips.style.setProperty('--cols', g.pl.length <= 2 ? 2 : g.pl.length <= 6 ? 3 : 4); chips.classList.toggle('dense', g.pl.length > 6);
  for (const s of g.pl) {
    const p = { name: s[1], col: s[2], hero: HEROID.test(s[3] || '') ? s[3] : '' };
    const c = document.createElement('div'); c.className = 'chip'; c.style.setProperty('--pc', PCOL[s[2]]);
    const box = document.createElement('span'); box.className = 'ci2';
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = s[1];
    const tg = document.createElement('span'); tg.className = 'tag';
    tg.textContent = [s[0] === NET.hostUid ? 'Host' : '', s[0] === NET.uid ? 'You' : ''].filter(Boolean).join(' · ');
    box.append(nm, tg); c.append(avatar(p), box); chips.append(c);
  }
  const spect = [...NET.peersBy.keys()].filter((u) => !g.pl.some((s) => s[0] === u)).length;
  $('#w-spec').hidden = !spect; $('#w-spec').textContent = spect ? `${spect} more watching` : '';
  $('#w-set').hidden = false;
  const setSize = host ? (v) => { const S = SIZES[v]; Object.assign(NET.g, { z: v, w: S.w, h: S.h, n: S.n }); pubHost(); renderWait(); } : null;
  const setTime = host ? (v) => { NET.g.tl = v; pubHost(); renderWait(); } : null;
  segFill($('#w-size'), sizeItems(), g.z, setSize); $('#w-size').classList.toggle('ro', !host);
  segFill($('#w-time'), timeItems(), g.tl, setTime); $('#w-time').classList.toggle('ro', !host);
  $('#w-start').hidden = !host; $('#w-start').disabled = g.pl.length < 2;
  $('#w-msg').textContent = host ? (g.pl.length < 2 ? 'Waiting for someone else to join…' : '') : (g.pl.some((s) => s[0] === NET.uid) ? 'Waiting for the host to start…' : 'The room is full — you can watch');
  netDot();
}
$('#w-start').addEventListener('click', hostStart);
$('#w-rn').addEventListener('input', (e) => {
  if (NET.role !== 'h' || !NET.g) return;
  NET.g.rn = roomName(e.target.value); $('#w-title').textContent = roomTitle();
  clearTimeout(NET.rnT); NET.rnT = setTimeout(() => { if (NET.g) pubHost(); }, 400);
});
$('#w-x').addEventListener('click', () => netLeave());
function netDot() {
  const cls = 'dot ' + (NET.conn === false ? 'wait' : 'ok');
  $('#w-dot').className = cls; $('#t-dot').className = cls;
}
async function netLeave(silent) {
  clearInterval(NET.iv); NET.iv = null;
  for (const u of NET.unsub) { try { u(); } catch (e) { /* gone */ } }
  NET.unsub = [];
  const ch = NET.chan;
  Object.assign(NET, { chan: null, g: null, role: null, code: null, pend: null, rq: null, aim: -1, hostUid: null });
  if (T.mode === 'online') tStop();
  closeDlg();
  lobbyList(null);
  if (ch) { try { await ch.leave(); } catch (e) { /* gone */ } }
  if (!silent && /^#(online|room-\d{4})$/.test(location.hash)) { setHash('online'); show('online'); renderLobby(); }
}

/* ===================== the public site: Gmail sign-in and live rooms (Firebase) ===================== */
const FB_CFG = /*FBCFG*/;
const FB_VER = '11.0.2';
const FB_HOSTED = /\.(web\.app|firebaseapp\.com)$/.test(location.hostname);
const FB = { p: null, ready: null, user: null, prof: null, fb: null, room: null, saveT: null, rec: '' };
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.append(s); });
}
function fbInit() {
  if (!FB.p) {
    FB.p = (async () => {
      for (const m of ['app', 'auth', 'database']) await loadScript(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-${m}-compat.js`);
      const cfg = Object.assign({}, FB_CFG);
      if (FB_HOSTED) cfg.authDomain = location.hostname; // same site as the page: sign-in works in every browser
      const fb = window.firebase, app = fb.initializeApp(cfg), auth = fb.auth(), db = fb.database();
      FB.fb = { fb, app, auth, db };
      FB.ready = new Promise((res) => { let first = true; auth.onAuthStateChanged((u) => { fbUser(u).finally(() => { if (first) { first = false; res(); } }); }); });
      auth.getRedirectResult().then((r) => { if (sget('redir') && !(r && r.user) && !auth.currentUser) toast("Sign-in didn't finish. Open the link in Chrome or Safari and try again", 4500); sset('redir', ''); }).catch(() => { if (sget('redir')) toast("Sign-in didn't finish. Open the link in Chrome or Safari and try again", 4500); sset('redir', ''); });
      if (SCR === 'online') renderLobby();
      return FB.fb;
    })();
    FB.p.catch(() => { FB.p = null; });
  }
  return FB.p;
}
async function fbUser(u) {
  const prev = FB.user && FB.user.uid;
  FB.user = u;
  if (u && u.uid !== prev) {
    const ref = FB.fb.db.ref('users/' + u.uid);
    let prof = null;
    try { prof = (await ref.once('value')).val(); } catch (e) { prof = null; }
    if (!prof) {
      prof = { nick: cleanName((u.displayName || '').split(' ')[0] || NET.me.name), col: NET.me.col, games: 0, wins: 0, points: 0 };
      try { await ref.set(Object.assign({ since: FB.fb.fb.database.ServerValue.TIMESTAMP }, prof)); } catch (e) { /* offline */ }
    }
    FB.prof = prof;
    if (prof.name) ref.child('name').remove().catch(() => {});
    try { JOURNEY.onLogin(prof.journey || null); } catch (e) { console.error(e); }
    if (prof.dly == null && JOURNEY.state.PR.dly && JOURNEY.state.PR.dly.st) JOURNEY.cloud.daily(JOURNEY.state.PR.dly);
    NET.me.name = cleanName(prof.nick); NET.me.col = clamp(prof.col | 0, 0, 5);
    store.set('oname', NET.me.name); store.set('ocol', NET.me.col);
    ref.on('value', (s) => { if (FB.user && FB.user.uid === u.uid && s.val()) { FB.prof = s.val(); if (SCR === 'online') renderWho(); } });
    const inp = $('#o-name'); if (inp && document.activeElement !== inp) inp.value = NET.me.name;
    roomP = null; getRoom();
  } else if (!u && prev) {
    if (NET.chan) await netLeave(true);
    if (FB.room) FB.room.close();
    FB.room = null; FB.prof = null; NET.room = null; NET.avail = false; roomP = null;
  }
  if (SCR === 'online') renderLobby();
  try { JOURNEY.onAuth(); } catch (e) { /* journey not open */ }
}
function renderWho() {
  const box = $('#o-who'), u = FB.user, p = FB.prof || {};
  if (!u) return;
  box.textContent = '';
  let pic;
  if (u.photoURL && /^https:\/\//.test(u.photoURL)) { pic = document.createElement('img'); pic.className = 'pic'; pic.alt = ''; pic.referrerPolicy = 'no-referrer'; pic.src = u.photoURL; }
  else pic = avatar({ name: NET.me.name, col: NET.me.col });
  const at = document.createElement('span'); at.className = 'at';
  const b = document.createElement('b'); b.textContent = 'Hi, ' + cleanName(p.nick || NET.me.name);
  const sm = document.createElement('small'); sm.textContent = `${p.games | 0} games · ${p.wins | 0} wins · ${p.points | 0} points`;
  const out = document.createElement('button'); out.type = 'button'; out.className = 'lnk'; out.textContent = 'Sign out';
  out.onclick = () => { try { FB.fb.auth.signOut(); } catch (e) { /* already out */ } };
  at.append(b, sm); box.append(pic, at, out);
}
function fbSignIn() {
  if (!FB.fb) { toast('One moment, connecting…'); fbInit().catch(() => toast('No connection — check your internet')); return; }
  const { fb, auth } = FB.fb, prov = new fb.auth.GoogleAuthProvider();
  prov.setCustomParameters({ prompt: 'select_account' });
  const redirect = () => { sset('redir', '1'); auth.signInWithRedirect(prov).catch(() => { sset('redir', ''); toast("Sign-in didn't work — try again"); }); };
  if (FB_HOSTED) { redirect(); return; }
  auth.signInWithPopup(prov).catch((e) => {
    const c = e && e.code;
    if (c === 'auth/popup-blocked' || c === 'auth/operation-not-supported-in-this-environment' || c === 'auth/web-storage-unsupported') redirect();
    else if (c !== 'auth/popup-closed-by-user' && c !== 'auth/cancelled-popup-request') toast("Sign-in didn't work — try again");
  });
}
$('#o-google').addEventListener('click', fbSignIn);
function fbSaveMe() {
  if (!FB.user || !FB.fb) return;
  clearTimeout(FB.saveT);
  const uid = FB.user.uid;
  FB.saveT = setTimeout(() => { FB.fb.db.ref('users/' + uid).update({ nick: cleanName(NET.me.name), col: NET.me.col }).catch(() => {}); }, 700);
}
function fbRecord(g) {
  if (!FB.user || !FB.fb || NET.kind !== 'fb' || T.myIdx < 0 || FB.rec === T.gid) return;
  FB.rec = T.gid;
  const inc = FB.fb.fb.database.ServerValue.increment, my = g.score[T.myIdx], top = Math.max(...g.score);
  FB.fb.db.ref('users/' + FB.user.uid).update({ games: inc(1), wins: inc(my === top ? 1 : 0), points: inc(my) }).catch(() => {});
}
/* the same room surface the page uses inside Claude, over the Realtime Database */
function fbRoom({ fb, auth, db }) {
  if (FB.room && !FB.room.closed) return FB.room;
  const uid = auth.currentUser.uid, key = uid + '_' + NET.uid, ref = db.ref('presence/' + key), all = db.ref('presence');
  let mine = { v: 1 }, conn = false, snapshot = [], cache = {}, data = {}, off = 0, dead = false;
  const hs = new Set(), cs = new Set();
  const fire = () => { for (const h of hs) { try { h({ peers: snapshot }); } catch (e) { console.error(e); } } };
  const snap = () => {
    const out = [{ peer: key, sameTab: true, isMe: true, presence: mine, updatedAt: Date.now() }], now = Date.now() + off;
    for (const k in data) {
      if (k === key) continue;
      const o = data[k];
      if (!o || typeof o !== 'object' || !o.p || typeof o.p !== 'object') continue;
      if (typeof o.t === 'number' && now - o.t > 120000) continue;
      const js = JSON.stringify(o.p);
      if (!cache[k] || cache[k].js !== js) cache[k] = { js, at: Date.now() };
      out.push({ peer: k, sameTab: false, isMe: k.startsWith(uid + '_'), presence: o.p, updatedAt: cache[k].at });
    }
    snapshot = out;
  };
  const pub = () => { if (!dead) ref.set({ t: fb.database.ServerValue.TIMESTAMP, p: mine }).catch(() => {}); };
  const onConn = (s) => { conn = !!s.val(); if (conn) { ref.onDisconnect().remove(); pub(); } for (const h of cs) { try { h(conn); } catch (e) { /* listener */ } } };
  const onAll = (s) => { data = s.val() || {}; snap(); fire(); };
  const onOff = (s) => { off = s.val() || 0; };
  db.ref('.info/connected').on('value', onConn);
  db.ref('.info/serverTimeOffset').on('value', onOff);
  all.on('value', onAll);
  const beat = setInterval(pub, 45000);
  addEventListener('pagehide', () => { ref.remove().catch(() => {}); });
  snap();
  const r = {
    presence(patch) { for (const k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; } pub(); snap(); setTimeout(fire, 0); return Promise.resolve(); },
    peers() { return snapshot; },
    onPeers(fn) { hs.add(fn); setTimeout(() => fn({ peers: snapshot }), 0); return () => hs.delete(fn); },
    connected() { return conn; },
    onConnection(fn) { cs.add(fn); setTimeout(() => fn(conn), 0); return () => cs.delete(fn); },
    get closed() { return dead; },
    close() { dead = true; clearInterval(beat); db.ref('.info/connected').off('value', onConn); db.ref('.info/serverTimeOffset').off('value', onOff); all.off('value', onAll); ref.onDisconnect().cancel().catch(() => {}); ref.remove().catch(() => {}); hs.clear(); cs.clear(); },
  };
  FB.room = r;
  return r;
}

/* ===================== start ===================== */
setupPictures();
fxSize();
setFace(cF, 'smile'); setFace(tF, 'smile');
led(cM, 10); led(cT, 0); led($('#t-mines'), 0); led($('#t-clock'), '---');
$$('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
$$('[data-close]').forEach((b) => b.addEventListener('click', () => go('journey')));
$$('[data-help]').forEach((b) => b.addEventListener('click', helpTurn));
JOURNEY.nav = (h) => go(h); JOURNEY.helpTurn = () => helpTurn(); JOURNEY.player = () => ({ name: (NET.me && NET.me.name) ? myName() : '' });
JOURNEY.setName = (v) => { NET.me.name = String(v || '').slice(0, 14); store.set('oname', NET.me.name); fbSaveMe(); };
/* Journey <-> Google account: cloud save, daily leaderboard, sign in/out, delete */
JOURNEY.cloud = {
  ok: () => !inClaude(),
  ready: () => fbInit().then(() => FB.ready),
  user: () => (FB.user ? { photo: /^https:\/\//.test(FB.user.photoURL || '') ? FB.user.photoURL : '' } : null),
  signIn: () => fbSignIn(),
  signOut: () => { try { FB.fb.auth.signOut(); } catch (e) { /* already out */ } },
  save(o) { if (!FB.user || !FB.fb) return; clearTimeout(FB.jT); const uid = FB.user.uid; FB.jT = setTimeout(() => { FB.fb.db.ref('users/' + uid + '/journey').set(JSON.parse(JSON.stringify(o))).catch(() => {}); }, 1500); },
  daily(r) { if (!FB.user || !FB.fb || !r) return; FB.fb.db.ref('users/' + FB.user.uid + '/dly').set({ d: String(r.d), s: r.s | 0, t: r.t | 0, w: r.w ? 1 : 0, n: cleanName(NET.me.name) }).catch(() => {}); },
  board(day) {
    if (!FB.user || !FB.fb) return Promise.resolve(null);
    return FB.fb.db.ref('users').orderByChild('dly/d').equalTo(String(day)).once('value').then((snap) => {
      const out = []; snap.forEach((c) => { const v = c.val() && c.val().dly; if (v && String(v.d) === String(day)) out.push({ n: cleanName(v.n), s: v.s | 0, t: v.t | 0, me: c.key === FB.user.uid }); });
      return out.sort((a, b) => b.s - a.s || a.t - b.t);
    });
  },
  async remove() {
    const u = FB.user; if (!u || !FB.fb) return false;
    try { await FB.fb.db.ref('users/' + u.uid).remove(); } catch (e) { return false; }
    try { await u.delete(); }
    catch (e) {
      if (e && e.code === 'auth/requires-recent-login') { try { await u.reauthenticateWithPopup(new FB.fb.fb.auth.GoogleAuthProvider()); await u.delete(); } catch (e2) { try { await FB.fb.auth.signOut(); } catch (e3) { /* out */ } return true; } }
      else { try { await FB.fb.auth.signOut(); } catch (e3) { /* out */ } }
    }
    return true;
  },
};
if (!inClaude()) setTimeout(() => { fbInit().catch(() => {}); }, 1200);
addEventListener('hashchange', route);
addEventListener('pagehide', () => { if (NET.chan) { try { NET.chan.leave(); } catch (e) { /* closing */ } } });
route();
window.__msw = { JOURNEY, C, T, NET, LS, FB, cNew, cReveal, cFlag, cChord, tPlay, tTap, tGuess, startLocal, tStart, tSize, hostTick, netSync, route, go, enc, TurnGame };
