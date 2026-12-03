/* ===== Journey — part 5: music, boot (ident → loading → tap), home, bottom nav ===== */
const MUS = {buf: {}, pend: {}, cur: null, want: '', on: true, gain: null};
try { MUS.on = localStorage.getItem('msj-mus') !== '0'; } catch (e) {}
const MVOL = {menu: .5, level: .3};
function acEarly(){
  if (AC) return;
  try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; AC = new C(); AMAS = AC.createGain(); AMAS.gain.value = .5; AMAS.connect(AC.destination);
    const n = AC.sampleRate | 0; ANZ = AC.createBuffer(1, n, AC.sampleRate); const d = ANZ.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } catch (e) { AC = null; }
}
function mGain(){ if (!MUS.gain && AC){ MUS.gain = AC.createGain(); MUS.gain.gain.value = 1; MUS.gain.connect(AC.destination); } return MUS.gain; }
function loadBuf(name, ext){
  if (MUS.buf[name]) return Promise.resolve(MUS.buf[name]);
  if (MUS.pend[name]) return MUS.pend[name];
  acEarly(); if (!AC) return Promise.resolve(null);
  MUS.pend[name] = fetch('audio/' + name + '.' + (ext || 'mp3')).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
    .then(ab => new Promise((res, rej) => AC.decodeAudioData(ab, res, rej))).then(b => (MUS.buf[name] = b)).catch(() => null);
  return MUS.pend[name];
}
function loopPts(b){ const d = b.getChannelData(0), n = d.length, th = 1e-3; let a = 0, z = n - 1; while (a < n - 1 && Math.abs(d[a]) < th) a++; while (z > a && Math.abs(d[z]) < th) z--; return [a / b.sampleRate, (z + 1) / b.sampleRate]; }
function music(name){
  MUS.want = name;
  if (!AC || AC.state !== 'running') return;
  if (MUS.cur && MUS.cur.name === name) return;
  loadBuf(name).then(b => {
    if (!b || MUS.want !== name || (MUS.cur && MUS.cur.name === name)) return;
    const t = AC.currentTime;
    if (MUS.cur){ const o = MUS.cur; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, .25); setTimeout(() => { try { o.s.stop(); } catch (e) {} }, 1600); }
    const s = AC.createBufferSource(); s.buffer = b; s.loop = true;
    const [a, z] = loopPts(b); if (z - a > 1){ s.loopStart = a; s.loopEnd = z; }
    const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(MUS.on ? MVOL[name] : 0, t + 1);
    s.connect(g); g.connect(mGain()); s.start(t, a);
    MUS.cur = {s, g, name};
  });
}
function musicOff(){ MUS.want = ''; if (MUS.cur && AC){ const o = MUS.cur, t = AC.currentTime; o.g.gain.setTargetAtTime(0, t, .3); setTimeout(() => { try { o.s.stop(); } catch (e) {} }, 1500); MUS.cur = null; } }
function duck(sec){ if (!MUS.gain || !AC) return; const t = AC.currentTime, g = MUS.gain.gain; g.cancelScheduledValues(t); g.setTargetAtTime(.15, t, .08); g.setTargetAtTime(1, t + sec, .6); }
function setMusicOn(v){ MUS.on = v; try { localStorage.setItem('msj-mus', v ? '1' : '0'); } catch (e) {} if (MUS.cur && AC) MUS.cur.g.gain.setTargetAtTime(v ? MVOL[MUS.cur.name] : 0, AC.currentTime, .2); }
function sample(name, vol){ if (!AC || !SND) return; loadBuf(name).then(b => { if (!b || AC.state !== 'running') return; const s = AC.createBufferSource(); s.buffer = b; const g = AC.createGain(); g.gain.value = vol; s.connect(g); g.connect(AC.destination); s.start(); }); }
/* 'ambient': the game's sounds mix with other apps (a TikTok live, music) instead of stopping them */
function mixAudio(){ try { if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'; } catch (e) {} }
mixAudio();
function unlockAudio(){ mixAudio(); acEarly(); if (AC && AC.state !== 'running'){ AC.resume().then(() => { if (MUS.want) music(MUS.want); }).catch(() => {}); } else if (MUS.want && !MUS.cur) music(MUS.want); }

/* ---------- boot ---------- */
let booted = false;
function cssImg(v){ const m = /url\((?:"|')?(.*?)(?:"|')?\)/.exec(getComputedStyle(document.documentElement).getPropertyValue(v) || ''); return m ? m[1] : ''; }
function decodeUrl(u){ return new Promise(res => { if (!u) return res(); const im = new Image(); im.onload = im.onerror = () => res(); im.src = u; if (im.decode) im.decode().then(res, res); }); }
let loadedOnce = false;
function boot(){
  const again = loadedOnce;
  booted = true; showJ('boot'); scene.load(); scene.bomb();
  const id = qs('#jb .jid'), ld = qs('#jb .jld'), tapB = qs('#jld-tap'), fill = qs('#jld-fill'), pct = qs('#jld-pct'), bar = qs('#jb .jld-bar');
  if (again){ id.hidden = true; ld.hidden = false; bar.hidden = true; tapB.hidden = false; scene.start(qs('#jb .jld-scene')); music('menu'); return; }
  id.hidden = false; ld.hidden = true; tapB.hidden = true; bar.hidden = false; fill.style.width = '0%';
  id.classList.remove('go'); void id.offsetWidth; id.classList.add('go');
  acEarly();
  const tasks = [scene.load(), decodeUrl(cssImg('--jbg')), document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve(), loadBuf('menu'), loadBuf('woosh'), loadBuf('sfx', 'wav').then(b => { if (b) SFXB = b; })];
  let done = 0; tasks.forEach(p => Promise.resolve(p).then(() => done++, () => done++));
  setTimeout(() => {
    id.hidden = true; ld.hidden = false; scene.start(qs('#jb .jld-scene'));
    const t0 = performance.now(); let shown = 0;
    (function step(){
      if (qs('#jb').hidden) return;
      const el = performance.now() - t0, target = Math.min(1, el > 7000 ? 1 : done / tasks.length), timeCap = Math.min(1, el / 2300);
      shown += (Math.min(target, timeCap) - shown) * .12; if (Math.min(target, timeCap) >= 1 && shown > .985) shown = 1;
      fill.style.width = (shown * 100).toFixed(1) + '%'; pct.textContent = Math.floor(shown * 100) + '%';
      if (shown >= 1){ loadedOnce = true; setTimeout(() => { bar.hidden = true; tapB.hidden = false; }, 250); return; }
      requestAnimationFrame(step);
    })();
  }, 2500);
}
function bootTap(){
  if (qs('#jld-tap').hidden) return;
  unlockAudio(); sample('woosh', .8); snd('chest');
  if (!PR.hero) showOnboard(); else showHome(true);
}

/* ---------- home ---------- */
function showHome(enter){
  G = null; showJ('home');
  const p = (JR.player && JR.player()) || {}, nm = (p.name || '').trim() || 'Player';
  qs('#jh-name').textContent = nm; const av = qs('#jh-av'); av.textContent = nm.slice(0, 1).toUpperCase(); av.classList.remove('hasimg');
  if (PR.hero) heroArt(PR.hero).then(() => { const u = portrait(PR.hero, look().style); if (u && !qs('#jh').hidden){ av.innerHTML = `<img alt="" src="${u}">`; av.classList.add('hasimg'); } });
  const lv = Math.min(PR.u, LEVELS.length), w = worldOf(lv), st = PR.s[lv] || 0;
  qs('#jh-lvl').textContent = 'Level ' + Math.max(1, Object.keys(PR.s).length + 1);
  qs('#jh-stars').textContent = `${Object.values(PR.s).reduce((a, b) => a + b, 0)}/${LEVELS.length * 3}`;
  qs('#jh-world').textContent = w.n; qs('#jh-lvname').textContent = 'Level ' + lv;
  qs('#jh-dnum').textContent = String(new Date().getDate());
  if (PR.hero){ heroArt(PR.hero).then(() => scene.setHero(PR.hero, look().style)); } else scene.bomb();
  scene.start(qs('#jh .jh-scene'));
  qs('#jh-lvstars').querySelectorAll('i').forEach((s, k) => s.classList.toggle('on', k < st));
  const h = qs('#jh'); h.classList.remove('enter'); if (enter){ void h.offsetWidth; h.classList.add('enter'); }
  music('menu'); homeExtras();
}
/* new things the player can buy right now (styles for the current hero + items) */
function shopCount(){
  if (!PR.hero || typeof STYLES === 'undefined') return 0;
  const lvl = playerLevel(), c = PR.coins | 0; let n = 0;
  (STYLES[PR.hero] || []).forEach(s => { if (s.lv && lvl >= s.lv && s.c <= c && !owned('style:' + PR.hero + ':' + s.id)) n++; });
  HITEMS.forEach(it => { if (lvl >= it.lv && it.c <= c && !owned('item:' + it.id)) n++; });
  return n;
}
function navSet(tab){
  const n = qs('#jnav'); n.hidden = !(tab === 'home' || tab === 'map');
  const nh = qs('#jnav-hero');
  if (nh && PR.hero){ const put = () => { const u = portrait(PR.hero); if (u && nh.getAttribute('src') !== u) nh.src = u; }; if (HART[PR.hero] && HART[PR.hero].img) put(); else heroArt(PR.hero).then(put); }
  n.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  coinsUI();
}
function initHome(){
  advInit();
  qs('#jld-tap').addEventListener('click', bootTap);
  qs('#jb .jld').addEventListener('click', e => { if (e.target.id !== 'jld-tap') bootTap(); });
  qs('#jh-play').addEventListener('click', () => { unlockAudio(); snd('chest'); startLevel(Math.min(PR.u, LEVELS.length)); });
  qs('#jh-set').addEventListener('click', () => { unlockAudio(); settingsPopup(); });
  qs('#jo-prev').addEventListener('click', () => obStep(-1)); qs('#jo-next').addEventListener('click', () => obStep(1));
  qs('#jo-go').addEventListener('click', () => { unlockAudio(); obChoose(); });
  { let sx = null; const jo = qs('#jo'); jo.addEventListener('pointerdown', e => { sx = e.clientX; }); jo.addEventListener('pointerup', e => { if (sx == null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 50 && !e.target.closest('button')) obStep(d < 0 ? 1 : -1); }); }
  qs('#jh-drew').addEventListener('click', () => { unlockAudio(); dailyRewardPopup(); });
  qs('#jh-adv').addEventListener('click', () => { unlockAudio(); advOpen(); });
  heroArt('sakura').then(() => { const u = portrait('sakura'); if (u) qs('#jh-advpic').src = u; });
  qs('#jh-daily').addEventListener('click', () => { unlockAudio(); dailyPopup(); });
  document.querySelectorAll('#jr .coinpill').forEach(c => c.addEventListener('click', () => { unlockAudio(); bagPopup('heroes'); }));
  qs('#jh-swap').addEventListener('click', () => { unlockAudio(); bagPopup('heroes'); });
  qs('#jnav').addEventListener('click', e => {
    const b = e.target.closest('[data-t]'); if (!b) return; unlockAudio();
    const t = b.dataset.t;
    if (t === 'home'){ if (JR.nav) JR.nav(''); else showHome(true); }
    else if (t === 'map'){ if (JR.nav) JR.nav('journey'); else toMap(); }

    else if (t === 'hero') bagPopup();
    else if (t === 'friends') friendsPopup();
    else if (t === 'classic'){ JR.nav && JR.nav('classic'); }
  });
  qs('#jr').addEventListener('pointerdown', () => { if (!booted || !qs('#jb').hidden) return; unlockAudio(); }, true);
  qs('#jr').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.closest('#jg-tray') && b.id !== 'jld-tap') snd('ui'); }, true);
  document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden){ AC.suspend().catch(() => {}); } else if (!qs('#jr').hidden && booted && qs('#jb').hidden) AC.resume().catch(() => {}); });
}
