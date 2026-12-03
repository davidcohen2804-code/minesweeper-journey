/* ===== Journey — part 4: map, popups, progress, loop, API ===== */
const SKEY = 'msj1';
let PR = {u: 1, s: {}, b: {}, inv: {radar: 2, light: 1, bomb: 1, shield: 1}, coins: 150, daily: null, dly: null, ts: 0};
try { const v = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (v && v.s) PR = Object.assign(PR, v); } catch (e) {}
if (typeof PR.coins !== 'number') PR.coins = 150;
function saveP(){ PR.ts = Date.now(); try { localStorage.setItem(SKEY, JSON.stringify(PR)); } catch (e) {} if (JR.cloud) JR.cloud.save(packP()); coinsUI(); }
let BICON = {};
const ICONS = {
  radar: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#0f6a2e"/><circle cx="24" cy="24" r="19" fill="none" stroke="#7dff9a" stroke-width="2.5"/><circle cx="24" cy="24" r="12" fill="none" stroke="#7dff9a" stroke-width="2" opacity=".7"/><circle cx="24" cy="24" r="5" fill="none" stroke="#7dff9a" stroke-width="2" opacity=".6"/><path d="M24 24 L24 5 A19 19 0 0 1 41 16 Z" fill="#7dff9a" opacity=".55"/><circle cx="33" cy="15" r="3" fill="#fff"/></svg>',
  shield: '<svg viewBox="0 0 48 48"><path d="M24 4 7 10v12c0 11 7.3 18.7 17 22 9.7-3.3 17-11 17-22V10z" fill="#ffb81c" stroke="#fff3c2" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 9 12 13.5v8.5c0 8 5 13.8 12 16.6z" fill="#fff" opacity=".35"/></svg>',
  light: '<svg viewBox="0 0 48 48"><path d="M27 3 10 27h12l-4 18 20-26H26z" fill="#ffd21a" stroke="#fff6c2" stroke-width="2.5" stroke-linejoin="round"/><path d="M25 8 15 24h8" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/></svg>',
  bomb: '<svg viewBox="0 0 48 48"><path d="M30 13c3-6 8-6 10-3" fill="none" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/><circle cx="21" cy="28" r="15" fill="#23252f"/><rect x="25" y="10" width="9" height="7" rx="2" fill="#3a3d4d" transform="rotate(30 29 13)"/><ellipse cx="15" cy="22" rx="5" ry="3" fill="#fff" opacity=".7" transform="rotate(-35 15 22)"/><path d="M41 8l2-4 1 4 4 1-4 2-1 4-2-4-4-1z" fill="#ffd25a"/></svg>',
};
function iconImg(svg){ const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')); return im; }

/* ---------- screens ---------- */
function showJ(n){ qs('#jo').hidden = n !== 'onboard'; qs('#jb').hidden = n !== 'boot'; qs('#jh').hidden = n !== 'home'; qs('#jm').hidden = n !== 'map'; qs('#jg').hidden = n !== 'game'; qs('#ja').hidden = n !== 'adv'; if (n !== 'adv' && typeof ADV !== 'undefined' && ADV.on){ ADV.on = false; cancelAnimationFrame(ADV.raf); } navSet(n); closePop(); }
function layoutGame(){
  const r = qs('#jg').getBoundingClientRect(); GW = r.width; GH = r.height; DP = Math.min(2.5, devicePixelRatio || 1);
  for (const c of [cvB, cvF]){ c.width = Math.round(GW * DP); c.height = Math.round(GH * DP); }
  const top = qs('#jg-hud').getBoundingClientRect().bottom - r.top + 8, trayTop = qs('#jg-tray').getBoundingClientRect().top - r.top - 8;
  /* tutorial levels keep a band above the controls for the coach, so tips never cover the tiles */
  const coach = G.L.tut ? 78 : 0, bot = trayTop - coach;
  const B = G.B, avail = bot - top, csW = Math.min((GW - 24) / B.w, 58);
  /* the board is never smaller than the same board on the Classic screen; the hero stage takes what is left above it */
  const csClassic = Math.max(16, Math.min(42, Math.floor((GW - 60) / B.w)));
  let cs = Math.floor(Math.min(csW, (avail - (PR.hero ? 126 : 0)) / B.h));
  if (cs < csClassic) cs = Math.floor(Math.min(csW, Math.max(csClassic, (avail - (PR.hero ? 60 : 0)) / B.h)));
  cs = Math.max(16, Math.min(cs, Math.floor(avail / B.h)));
  CS = cs; const boardH = CS * B.h;
  let stage = PR.hero ? Math.min(230, avail - boardH) : 0; if (stage < 58) stage = 0;
  BX = (GW - CS * B.w) / 2; BY = top + stage + Math.max(0, (avail - stage - boardH) / 2);
  G.stage = stage ? {y0: top - 2, y1: BY - 6} : null;
  G.coachB = GH - trayTop + 2;
  buildSprites(B, G.world);
}

/* ---------- popups ---------- */
function pop(html, cls){ const p = qs('#jr-pop'); if (p.hidden) snd('open'); qs('.pbox', p).className = 'pbox ' + (cls || ''); qs('.pbox', p).innerHTML = html; p.hidden = false; if (G) G.paused = true; return qs('.pbox', p); }
function closePop(){ if (!qs('#jr-pop').hidden) snd('close'); qs('#jr-pop').hidden = true; if (G && !G.ended) G.paused = false; }
const GOALI = {clear: '<i class="gi gi-clear"></i>', gems: '<i class="gi gi-gem"></i>', ice: '<i class="gi gi-ice"></i>', score: '<i class="gi gi-score"></i>'};
const TUT = {
  tap: 'Tap a tile to open it. A number tells how many mines touch that tile.',
  flag: 'Long-press to plant a flag on a mine (or switch to Flag mode below). Tap a number whose mines are all flagged to open everything around it.',
  gems: 'Gems hide under the tiles. Collect them all to win!',
  ice: 'Ice breaks when you open a tile next to it, or with two taps. Smash all the ice!',
  chest: 'Surprise chests are full of coins — spend them on new styles and items for your hero.',
  score: 'Time is limited! Huge chains and fast combos score the most.',
  thick: 'Thick ice! It breaks after two tiles open next to it, or with three taps.',
  lock: 'Locked tiles are always safe — but they only open after you find the key hidden under one of the tiles.',
};
function goalLine(L){
  if (L.goal === 'clear') return 'Clear all the safe tiles';
  if (L.goal === 'gems') return `Collect ${L.gems} gems`;
  if (L.goal === 'ice') return `Break ${L.goalIce} ice tiles`;
  return `Score ${fmt(L.target)} points`;
}
function levelIntro(){
  const L = G.L, chips = [];
  if (L.time) chips.push(`<span class="jchip t">${(L.time / 60 | 0) + ':' + String(L.time % 60).padStart(2, '0')}</span>`);
  chips.push(`<span class="jchip h">3 hearts</span>`);
  if (L.thick) chips.push(`<span class="jchip">Thick ice ×${L.thick}</span>`);
  if (L.locks) chips.push(`<span class="jchip">Locks ×${L.locks}</span>`);
  if (L.boss) chips.push(`<span class="jchip boss">Boss level!</span>`);
  const title = G.daily ? 'Daily Challenge' : `Level ${G.lv}`, sub = G.daily ? (G.practice ? 'Practice run' : 'Official try') : G.world.n;
  const tut = G.daily ? 'Everyone gets this exact board today. Start from the glowing tile and go fast — time, combos and hearts all add to your score!' : L.tut ? TUT[L.tut] : '';
  const b = pop(`<img class="pmasc" src="img/m_point.webp" alt=""><div class="rib">${title}</div><div class="wname">${sub}</div>
    <div class="goalbig">${GOALI[L.goal]}<b>${goalLine(L)}</b></div>
    <div class="jchips">${chips.join('')}</div>
    ${tut ? `<p class="tutp">${tut}</p>` : ''}
    <div class="pbtns"><button class="pb green" data-a="go">Play!</button><button class="pb ghost" data-a="map">${G.daily ? 'Back' : 'Map'}</button></div>`, 'intro');
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; aInit(); if (a.dataset.a === 'go'){ closePop(); G.paused = false; if (G.daily) placeHand(G.B.start); else setTimeout(tutStart, 250); } else if (G.daily){ G = null; JR.nav ? JR.nav('') : showHome(true); } else toMap(); };
}
function winPopup(){
  const rows = G.bonus || [], total = G.score, base = total - rows.reduce((s, r) => s + r[1], 0);
  const stars = total >= G.thr[2] ? 3 : total >= G.thr[1] ? 2 : 1;
  const lv = G.lv, first = !(PR.s[lv] > 0), prevStars = PR.s[lv] || 0;
  PR.s[lv] = Math.max(prevStars, stars); PR.b[lv] = Math.max(PR.b[lv] || 0, total);
  if (lv >= PR.u && lv < LEVELS.length) PR.u = lv + 1;
  const earn = first ? 20 + stars * 10 + (G.L.boss ? 50 : 0) : 5 + Math.max(0, stars - prevStars) * 10;
  PR.coins = (PR.coins | 0) + earn;
  saveP();
  const b = pop(`<img class="pmasc big" src="img/m_trophy.webp" alt=""><div class="rib gold">${G.L.boss ? 'Boss Defeated!' : 'Well Done!'}</div>
    <div class="bigstars">${[0, 1, 2].map(k => `<i class="bs s${k}"></i>`).join('')}</div>
    <div class="tally"><div class="tr"><span>Game score</span><b>${fmt(base)}</b></div>${rows.map(r => `<div class="tr"><span>${r[0]}</span><b>+${fmt(r[1])}</b></div>`).join('')}
    <div class="tr tot"><span>Total</span><b id="jp-total">0</b></div></div>
    <div class="rewards"><span class="rw">${COIN}<b>+${earn}</b></span></div>
    <div class="pbtns">${lv < LEVELS.length ? '<button class="pb green" data-a="next">Next level</button>' : ''}<button class="pb orange" data-a="again">Replay</button><button class="pb ghost" data-a="map">Map</button></div>`, 'win');
  let shown = 0; const el = qs('#jp-total', b), t0 = performance.now();
  (function cnt(){ const k = Math.min(1, (performance.now() - t0) / 1400); shown = Math.round(total * (1 - Math.pow(1 - k, 3))); el.textContent = fmt(shown); if (k < 1 && !qs('#jr-pop').hidden) requestAnimationFrame(cnt); })();
  for (let k = 0; k < stars; k++) setTimeout(() => { const s = qs('.bs.s' + k, b); if (s){ s.classList.add('on'); snd('star', k); buzz(15); } }, 500 + k * 420);
  setTimeout(() => { const r = qs('.rewards', b); if (r && !qs('#jr-pop').hidden){ r.classList.add('on'); snd('chest'); } }, 700 + stars * 420);
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'next') startLevel(lv + 1); else if (a.dataset.a === 'again') startLevel(lv); else toMap(lv); };
}
function failPopup(why){
  const msg = why === 'hearts' ? 'Out of hearts' : why === 'time' ? 'Out of time' : 'Target not reached';
  const lv = G.lv;
  const b = pop(`<img class="pmasc" src="img/m_dizzy.webp" alt=""><div class="rib red">Oh no!</div><div class="failmsg">${msg}</div><p class="tutp">So close! Every try gets a fresh board.</p>
    <div class="pbtns"><button class="pb green" data-a="again">Try again</button><button class="pb ghost" data-a="map">Map</button></div>`, 'fail');
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'again') startLevel(lv); else toMap(); };
}
function pausePopup(){
  if (!G || G.ended) return;
  const q = G.daily && !G.practice && G.started;
  const b = pop(`<div class="rib">Paused</div><div class="goalbig">${GOALI[G.L.goal]}<b>${goalLine(G.L)}</b></div>
    <div class="pbtns"><button class="pb green" data-a="res">Resume</button><button class="pb blue" data-a="hero">Change hero</button><button class="pb orange" data-a="snd">${SND ? 'Sound: On' : 'Sound: Off'}</button>
    <div class="tgl2"><button class="pb ghost" data-a="map">${G.daily ? (q ? 'Quit (ends try)' : 'Quit') : 'Map'}</button><button class="pb ghost" data-a="home">Home</button></div></div>`, 'pause');
  G.paused = true;
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
    if (k === 'res') closePop();
    else if (k === 'hero'){ bagPopup('heroes'); G.paused = true; }
    else if (k === 'snd'){ SND = !SND; try { localStorage.setItem('msj-snd', SND ? '1' : '0'); } catch (er) {} a.textContent = SND ? 'Sound: On' : 'Sound: Off'; }
    else if (k === 'home') leaveGame();
    else if (G && G.daily){ G = null; JR.nav ? JR.nav('') : showHome(true); } else toMap(); };
}
/* the home button in the game bar: ask first, then leave to the home screen */
function homeAsk(){
  if (!G || G.ended){ leaveGame(); return; }
  const q = G.daily && !G.practice && G.started;
  const b = pop(`<img class="pmasc" src="img/m_scared.webp" alt=""><div class="rib">Leave the level?</div><p class="tutp">${q ? 'Leaving now ends your Daily Challenge try.' : 'This level starts over next time.'}</p>
    <div class="pbtns"><button class="pb green" data-a="res">Keep playing</button><button class="pb ghost" data-a="home">Go home</button></div>`, 'pause');
  G.paused = true;
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'res') closePop(); else leaveGame(); };
}
function leaveGame(){ closePop(); G = null; if (JR.nav) JR.nav(''); else showHome(true); }

function settingsPopup(){
  const b = pop(`<div class="rib">Settings</div>
    <div class="pbtns"><div class="tgl2"><button class="pb orange" data-a="mus">${MUS.on ? 'Music: On' : 'Music: Off'}</button><button class="pb orange" data-a="snd">${SND ? 'Sound: On' : 'Sound: Off'}</button></div>
    <button class="pb green" data-a="acc">My account</button>
    ${isApp() ? '' : '<button class="pb blue" data-a="inst">Install on your phone</button>'}
    <button class="pb ghost" data-a="how">How to play</button>
    <button class="pb ghost" data-a="home">Title screen</button>
    <button class="pb ghost" data-a="x">Close</button></div>
    <p class="legal"><a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a> · <a href="terms.html" target="_blank" rel="noopener">Terms of Use</a></p>`, 'set');
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
    if (k === 'snd'){ SND = !SND; try { localStorage.setItem('msj-snd', SND ? '1' : '0'); } catch (er) {} a.textContent = SND ? 'Sound: On' : 'Sound: Off'; }
    else if (k === 'mus'){ setMusicOn(!MUS.on); a.textContent = MUS.on ? 'Music: On' : 'Music: Off'; }
    else if (k === 'acc') accountPopup();
    else if (k === 'inst') installPopup();
    else if (k === 'how') howPopup();
    else if (k === 'home'){ closePop(); booted = false; JR.nav ? JR.nav('') : showHome(true); }
    else closePop(); };
}
function howPopup(){
  const b = pop(`<div class="rib">How to Play</div>
    <p class="tutp">${TUT.tap}</p><p class="tutp">${TUT.flag}</p><p class="tutp">Every level gives you 3 hearts. A mine costs a heart — and every heart you keep turns into points and stars at the end.</p>
    <div class="pbtns"><button class="pb green" data-a="x">Got it</button></div>`, 'how');
  b.onclick = e => { if (e.target.closest('[data-a]')) closePop(); };
}
function friendsPopup(){
  const b = pop(`<div class="rib">Game Modes</div>
    <div class="plist">
     <button class="opt pink" data-a="adv"><span class="oi"><svg viewBox="0 0 24 24"><path d="M12 2.5l2.6 6.1 6.6.5-5 4.4 1.6 6.5L12 16.6 6.2 20l1.6-6.5-5-4.4 6.6-.5z" fill="#fff"/></svg></span><span><b>Hero Adventure</b><small>Walk the Sakura Garden · monsters · skills</small></span></button>
     <button class="opt blue" data-a="online"><span class="oi"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="2"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" fill="none" stroke="#fff" stroke-width="2"/></svg></span><span><b>Online</b><small>Everyone on their own phone · 2–10 players · share a link</small></span></button>
     <button class="opt gold" data-a="classic"><span class="oi"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="1" fill="#c0c0c0" stroke="#fff" stroke-width="1.2"/><rect x="13" y="3" width="8" height="8" rx="1" fill="#e8e8e8" stroke="#fff" stroke-width="1.2"/><rect x="3" y="13" width="8" height="8" rx="1" fill="#e8e8e8" stroke="#fff" stroke-width="1.2"/><rect x="13" y="13" width="8" height="8" rx="1" fill="#c0c0c0" stroke="#fff" stroke-width="1.2"/></svg></span><span><b>Classic</b><small>The original Windows 98 game · solo</small></span></button>
     <button class="opt green" data-a="turns"><span class="oi"><svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.5" fill="none" stroke="#fff" stroke-width="2"/><path d="M3 9l2.5 2.5L3 14M21 9l-2.5 2.5L21 14" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span><b>One phone</b><small>Pass the phone in turns · 2–4 players</small></span></button>
    </div>
    <button class="lnk2" data-a="how">How do turns work?</button>
    <div class="pbtns"><button class="pb ghost" data-a="x">Close</button></div>`, 'friends');
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
    if (k === 'adv'){ closePop(); advOpen(); }
    else if (k === 'online' || k === 'turns' || k === 'classic'){ closePop(); JR.nav && JR.nav(k); }
    else if (k === 'how'){ closePop(); JR.helpTurn && JR.helpTurn(); }
    else closePop(); };
}
function invPopup(){ shopPopup(); }

/* ---------- map ---------- */
const NODE_GAP = 118;
function buildMap(focus){
  const sc = qs('#jm-scroll'), path = qs('#jm-path'), W = sc.clientWidth || 390, n = LEVELS.length;
  const H = 300 + n * NODE_GAP + 130;
  path.style.height = H + 'px';
  const pts = [];
  for (let i = 1; i <= n; i++) pts.push([W / 2 + Math.sin(i * .95 + .4) * Math.min(W * .27, 130), H - 200 - (i - 1) * NODE_GAP]);
  let d = `M ${pts[0][0]} ${pts[0][1] + 140}`;
  for (let i = 0; i < pts.length; i++){ const p = pts[i], q = pts[i - 1] || [p[0], p[1] + 140]; const my = (p[1] + q[1]) / 2; d += ` C ${q[0]} ${my}, ${p[0]} ${my}, ${p[0]} ${p[1]}`; }
  const last = pts[pts.length - 1]; d += ` C ${last[0]} ${last[1] - 60}, ${W / 2} ${last[1] - 80}, ${W / 2} ${last[1] - 150}`;
  const done = Math.max(0, PR.u - 1), cut = done >= n ? H : pts[Math.min(n - 1, done)][1];
  let bands = '';
  for (let w = 0; w < WORLDS.length; w++){
    const y1 = w === 0 ? H : (pts[w * 5 - 1][1] + pts[w * 5][1]) / 2, y0 = w === WORLDS.length - 1 ? 0 : (pts[w * 5 + 4][1] + pts[w * 5 + 5][1]) / 2;
    bands += `<div class="band b${w}" style="top:${y0}px;height:${y1 - y0}px"></div><div class="wlabel" style="top:${pts[w * 5][1] + 58}px">${WORLDS[w].n}</div>`;
  }
  let nodes = '';
  for (let i = 1; i <= n; i++){
    const [x, y] = pts[i - 1], st = PR.s[i] || 0, cls = i < PR.u || st > 0 ? 'done' : i === PR.u ? 'cur' : 'lock';
    nodes += `<button class="node ${cls}" data-lv="${i}" style="left:${x}px;top:${y}px" ${cls === 'lock' ? 'aria-disabled="true"' : ''}><b>${i}</b>${cls === 'lock' ? '<i class="lk"></i>' : ''}<span class="ns">${[0, 1, 2].map(k => `<i class="${k < st ? 'on' : ''}"></i>`).join('')}</span>${cls === 'cur' ? '<img class="you" src="img/m_wave.webp" alt="">' : ''}</button>`;
  }
  path.innerHTML = `${bands}<svg class="road" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4b8"/><stop offset="1" stop-color="#ffc83a"/></linearGradient><clipPath id="rc"><rect x="0" y="${cut}" width="${W}" height="${H - cut}"/></clipPath></defs>
    <path d="${d}" fill="none" stroke="rgba(80,40,0,.35)" stroke-width="26" stroke-linecap="round" transform="translate(0 4)"/>
    <path d="${d}" fill="none" stroke="#f4e3b0" stroke-width="22" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#d9c38a" stroke-width="22" stroke-linecap="round" stroke-dasharray="2 14" opacity=".8"/>
    <path d="${d}" fill="none" stroke="url(#rg)" stroke-width="12" stroke-linecap="round" clip-path="url(#rc)" class="glow"/>
  </svg>${nodes}`;
  const tot = Object.values(PR.s).reduce((a, b) => a + b, 0);
  qs('#jm-stars').textContent = `${tot}/${n * 3}`; coinsUI();
  const fy = pts[Math.min(n, focus || PR.u) - 1][1];
  sc.scrollTop = Math.max(0, fy - sc.clientHeight * .6);
}
function toMap(focus){ G = null; showJ('map'); buildMap(focus); music('menu'); }

/* ---------- loop ---------- */
let running = false, lastF = 0;
function frame(t){
  if (!running) return;
  requestAnimationFrame(frame);
  const dt = Math.min(.05, lastF ? (t - lastF) / 1000 : 0); lastF = t; NOW = t / 1000;
  if (!G || qs('#jg').hidden) return;
  if (!G.paused && !G.ended && G.started){
    G.elapsed += dt;
    if (G.L.time){ const before = Math.ceil(G.timeLeft); G.timeLeft -= dt; if (Math.ceil(G.timeLeft) !== before){ hudTime(); if (G.timeLeft <= 10 && G.timeLeft > 0) snd('tick'); }
      if (G.timeLeft <= 10 && !G.lowT){ G.lowT = 1; react('lowtime'); heroReact('scared'); }
      if (G.timeLeft <= 0){ G.timeLeft = 0; hudTime(); if (G.L.goal === 'score' && G.score >= G.L.target) endLevel(true, '', null); else endLevel(false, G.L.goal === 'score' ? 'score' : 'time', null); } }
  }
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt);
  for (const b of BEAMS) b.t += dt;
  updFx(dt); drawBoard(); drawFx(); hudScore(dt);
}

/* ---------- API ---------- */
let inited = false;
function init(){
  if (inited) return; inited = true;
  cvB = qs('#jg-cv'); cxB = cvB.getContext('2d'); cvF = qs('#jg-fx'); cxF = cvF.getContext('2d');
  for (const k of BOOSTS) BICON[k] = iconImg(ICONS[k]);
  HEART = iconImg('<svg viewBox="0 0 26 24"><path d="M13 22.5S1.5 15.5 1.5 8A5.8 5.8 0 0 1 13 5.2 5.8 5.8 0 0 1 24.5 8c0 7.5-11.5 14.5-11.5 14.5z" fill="#ff2d55" stroke="#fff" stroke-width="2"/></svg>');
  for (const k of BOOSTS){ const b = qs('#jb-' + k); qs('.bi', b).innerHTML = ICONS[k]; b.addEventListener('click', () => { if (!G || G.ended) return; aInit(); armBoost(k); }); }
  qs('#jt-mode').addEventListener('click', e => { if (!G) return; const bt = e.target.closest('[data-m]'); const m = bt ? bt.dataset.m : (G.mode === 'dig' ? 'flag' : 'dig'); if (m === G.mode && bt) return; G.mode = m; G.armed = null; updTray(); snd('flag'); });
  qs('#jg-pause').addEventListener('click', () => { aInit(); pausePopup(); });
  qs('#jg-home').addEventListener('click', () => { aInit(); homeAsk(); });
  qs('#jm-set').addEventListener('click', () => { unlockAudio(); settingsPopup(); });
  initHome();
  qs('#jm-path').addEventListener('click', e => { const n = e.target.closest('.node'); if (!n) return; const lv = +n.dataset.lv; if (lv > PR.u){ n.classList.remove('nope'); void n.offsetWidth; n.classList.add('nope'); return; } aInit(); startLevel(lv); });
  qs('#jr-pop').addEventListener('click', e => { if (e.target.id !== 'jr-pop') return; if (!G || qs('.pbox.pause')) closePop(); });
  bindInput();
  addEventListener('resize', () => { if (G && !qs('#jg').hidden){ layoutGame(); } else if (!qs('#jm').hidden) buildMap(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.ended && !G.paused && !qs('#jg').hidden) pausePopup(); });
}
function armBoost(k){
  if (G.daily){ tip('No skills in the Daily Challenge — everyone is equal!'); return; }
  if (k === 'shield'){
    if (G.shield){ tip(skName('shield') + ' is already on'); return; }
    if (!(PR.inv.shield > 0)){ quickBuy('shield'); return; }
    PR.inv.shield--; saveP(); G.shield = true; snd('shield'); pulse('#jb-shield'); tip(skName('shield') + ' is on: your next mine costs no heart'); castSkill('shield', -1, () => {}); updTray(); return;
  }
  if (!(PR.inv[k] > 0)){ quickBuy(k); return; }
  if (!G.B.placed){ tip('Open your first tile, then use power-ups'); return; }
  G.armed = G.armed === k ? null : k; G.hover = -1; updTray(); snd('tick');
}
const JR = {
  open(view){
    init(); const was = !qs('#jr').hidden; qs('#jr').hidden = false;
    if (!running){ running = true; lastF = 0; requestAnimationFrame(frame); }
    const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = '#5a23c8';
    if (view === 'home'){ if (!booted) boot(); else showHome(!was); return; }
    if (G && !G.ended && !qs('#jg').hidden && was){ layoutGame(); return; }
    booted = true; toMap();
  },
  close(){ qs('#jr').hidden = true; running = false; if (G && !G.ended) G.paused = true; musicOff(); },
  nav: null, helpTurn: null, player: null, cloud: null, setName: null,
  portrait: (id) => heroArt(id).then(() => portrait(id)), portraitNow: (id) => (HART[id] && HART[id].img ? portrait(id) : ''), poseURL: (id, pose) => heroArt(id).then(() => poseURL(id, pose)), arena: {start: arenaStart, stop: arenaStop, act: arenaAct, text: arenaText, say: arenaSay},
  audio: () => { aInit(); if (AC && AC.state === 'suspended') AC.resume().catch(() => {}); sfxLoad(); },
  sfx: (n, k) => { aInit(); sfxLoad(); if (!AC || AC.state !== 'running' || !SFXB) return false; if (n === 'winjingle'){ if (SND) sample('win', .9); return true; } snd(n, k); return true; }, setHero: (id) => { if (!HEROES.some(h => h.id === id)) return; PR.hero = id; look(); saveP(); heroArt(id); }, heroes: () => HEROES.map(h => ({id: h.id, name: h.name, col: h.col})),
  onLogin(r){ cloudMerge(r); }, onAuth(){ const u = JR.cloud && JR.cloud.user && JR.cloud.user(); if (!qs('#jr-pop').hidden && qs('.pbox.acct')){ if (u && PR.signup && !qs('#jo').hidden){ closePop(); showHome(true); } else if (u && PR.signup && qs('#jh').hidden && qs('#jm').hidden && qs('#jg').hidden){ closePop(); showHome(true); } else accountPopup(); } },
  get state(){ return {G, PR, LEVELS, CS, BY}; },
  _t: {showOnboard, bagPopup, heroReact, heroAttack, homeAsk, pausePopup, G: () => G, ADV: () => ADV, advOpen, startLevel, startDaily, shopPopup, dailyPopup, dailyRewardPopup, boardPopup, accountPopup, installPopup, cloudMerge, drState, act, useBoost, armBoost, endLevel, toMap, openAt: (i) => act(i, 'tap'), flag: (i) => act(i, 'flag')},
};
