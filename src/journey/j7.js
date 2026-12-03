/* ===== Journey — part 7: coins, shop, daily reward, daily challenge, account, install ===== */
const PRICE = {radar: 60, shield: 80, light: 100, bomb: 150}, PACK = 290;
const COIN = '<i class="coin"></i>';
const fmt = n => Number(n || 0).toLocaleString('en-US');
const CHEST = '<svg viewBox="0 0 48 48"><path d="M6 20h36v20a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#c9792e"/><path d="M6 20c0-7 8-12 18-12s18 5 18 12z" fill="#e8a04f"/><path d="M6 20h36v5H6z" fill="#ffd25a"/><path d="M13 9.5v33M35 9.5v33" stroke="#ffd25a" stroke-width="4"/><rect x="20" y="17" width="8" height="11" rx="2" fill="#fff3b0" stroke="#8a4a00" stroke-width="2"/><path d="M10 14c3-3 7-4 10-4" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".6"/></svg>';

/* ---------- coins ---------- */
function coinsUI(v){ document.querySelectorAll('#jr [data-coins]').forEach(e => { e.textContent = fmt(v == null ? PR.coins : v); }); }
function coinCount(from, to){
  const t0 = performance.now();
  (function step(){ const k = Math.min(1, (performance.now() - t0) / 700); coinsUI(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); })();
}
/* real coins fly from (x, y) to the coin counter that is on screen */
function coinFly(x, y, n, done){
  const tgt = [...document.querySelectorAll('#jr .coinpill')].find(e => e.offsetParent), lay = qs('#jr');
  if (!tgt){ done && done(); return; }
  const r = tgt.getBoundingClientRect(), tx = r.left + 20, ty = r.top + r.height / 2, k = Math.min(12, Math.max(5, Math.round(n / 12)));
  for (let i = 0; i < k; i++){
    const c = document.createElement('i'); c.className = 'coin flyc'; lay.appendChild(c);
    const sx = x + (Math.random() - .5) * 70, sy = y + (Math.random() - .5) * 50;
    c.style.left = sx + 'px'; c.style.top = sy + 'px';
    const a = c.animate([{transform: 'translate(0,0) scale(.3)', opacity: 0}, {transform: 'translate(0,-24px) scale(1.2)', opacity: 1, offset: .3}, {transform: `translate(${tx - sx}px,${ty - sy}px) scale(.75)`, opacity: 1}], {duration: 720 + i * 55, easing: 'cubic-bezier(.55,0,.8,.3)', fill: 'forwards'});
    a.onfinish = () => { c.remove(); snd('coin', i); tgt.classList.remove('bump'); void tgt.offsetWidth; tgt.classList.add('bump'); if (i === k - 1 && done) done(); };
  }
}
function giveCoins(n, x, y){ const from = PR.coins | 0; PR.coins = from + n; saveP(); coinFly(x, y, n, () => coinCount(from, PR.coins)); }

/* ---------- shop ---------- */
const BDESC = {radar: 'Safely reveals a 3×3 area', light: 'Opens a whole row', bomb: 'Safely blasts a 5×5 area', shield: 'Your next mine costs no heart'};
function buy(k, el, msg){
  const cost = k === 'pack' ? PACK : PRICE[k];
  if ((PR.coins | 0) < cost){
    el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); snd('nope'); buzz(30);
    if (msg){ msg.hidden = false; msg.textContent = `You need ${fmt(cost - PR.coins)} more coins — play a level to earn them!`; }
    return false;
  }
  const from = PR.coins; PR.coins -= cost; (k === 'pack' ? BOOSTS : [k]).forEach(x => { PR.inv[x] = (PR.inv[x] || 0) + 1; }); saveP();
  coinCount(from, PR.coins); snd('chest'); buzz(15);
  const r = el.getBoundingClientRect(); sparkBurst(r.left + r.width / 2, r.top + r.height / 2);
  if (msg) msg.hidden = true;
  navSet(qs('#jm').hidden ? 'home' : 'map');
  return true;
}
function sparkBurst(x, y){
  const lay = qs('#jr');
  for (let i = 0; i < 10; i++){
    const s = document.createElement('i'); s.className = 'spk'; lay.appendChild(s); s.style.left = x + 'px'; s.style.top = y + 'px';
    const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 40;
    s.animate([{transform: 'translate(-50%,-50%) scale(1)', opacity: 1}, {transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d}px)) scale(.2)`, opacity: 0}], {duration: 520, easing: 'ease-out'}).onfinish = () => s.remove();
  }
}
function shopPopup(){
  const row = k => `<div class="invrow"><span class="ii">${skIcon(k)}</span><span class="it"><b>${skName(k)}</b><small>${skDesc(k)}</small><em>Owned: <span data-own="${k}">${PR.inv[k] || 0}</span></em></span><button type="button" class="buy" data-buy="${k}">${COIN}<b>${PRICE[k]}</b></button></div>`;
  const b = pop(`<div class="rib gold">Shop</div><p class="psub" style="margin-top:-4px">${skHero() ? heroOf(PR.hero).name + "'s skills" : 'Power-ups'}</p>
    <div class="coinbar">${COIN}<b data-coins>${fmt(PR.coins)}</b></div>
    <div class="plist">${BOOSTS.map(row).join('')}
     <div class="invrow pack"><span class="ii">${CHEST}</span><span class="it"><b>Hero Pack</b><small>One of each skill</small><em class="save">Save ${PRICE.radar + PRICE.shield + PRICE.light + PRICE.bomb - PACK}!</em></span><button type="button" class="buy" data-buy="pack">${COIN}<b>${PACK}</b></button></div></div>
    <p class="pmsg" hidden></p>
    <div class="pbtns"><button class="pb green" data-a="x">Done</button></div>`, 'shop');
  coinsUI();
  b.onclick = e => {
    const bb = e.target.closest('[data-buy]');
    if (bb){ if (buy(bb.dataset.buy, bb, qs('.pmsg', b))) b.querySelectorAll('[data-own]').forEach(o => { o.textContent = String(PR.inv[o.dataset.own] || 0); }); return; }
    if (e.target.closest('[data-a]')) closePop();
  };
}
/* in-game: tap an empty power-up → buy one on the spot */
function quickBuy(k){
  const b = pop(`<div class="rib gold">${skName(k)}</div><span class="qbi">${skIcon(k)}</span><p class="qdesc">${skDesc(k)}</p>
    <div class="coinbar">${COIN}<b data-coins>${fmt(PR.coins)}</b></div><p class="pmsg" hidden></p>
    <div class="pbtns"><button class="pb green" data-a="buy">Buy for ${COIN}<b>${PRICE[k]}</b></button><button class="pb ghost" data-a="x">Not now</button></div>`, 'qbuy');
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'buy'){ if (buy(k, a, qs('.pmsg', b))) setTimeout(() => { closePop(); updTray(); pulse('#jb-' + k); armBoost(k); }, 380); }
    else closePop(); };
}

/* ---------- daily reward: 7-day streak ---------- */
const DREW = [{c: 50}, {c: 75}, {c: 100}, {c: 125}, {c: 150}, {c: 200}, {c: 400}];
function drState(){
  const t = ymdOf(), y = ymdOf(new Date(Date.now() - 864e5)), d = PR.daily || {};
  if (d.last === t) return {claimed: true, idx: ((d.streak || 1) - 1) % 7, streak: d.streak || 1};
  const streak = d.last === y ? (d.streak || 0) + 1 : 1;
  return {claimed: false, idx: (streak - 1) % 7, streak};
}
function drLabel(r){ return r.c && r.b ? `${r.c} + ${skShort(r.b)}` : r.c ? String(r.c) : skShort(r.b); }
function dailyRewardPopup(){
  const st = drState();
  const cells = DREW.map((r, k) => `<div class="dcell${k === 6 ? ' big' : ''}${k < st.idx || (k === st.idx && st.claimed) ? ' got' : k === st.idx ? ' today' : ''}"><small>Day ${k + 1}</small><span class="dri">${k === 6 ? CHEST : r.b ? skIcon(r.b) : '<i class="coin big"></i>'}</span><b>${drLabel(r)}</b><i class="chk"></i></div>`).join('');
  const b = pop(`<img class="pmasc" src="img/m_cheer.webp" alt=""><div class="rib gold">Daily Reward</div>
    <p class="psub">Come back every day — the reward grows!</p>
    <div class="dgrid">${cells}</div>
    <div class="pbtns">${st.claimed ? '<p class="psub dim">Come back tomorrow for the next reward</p><button class="pb ghost" data-a="x">Close</button>' : '<button class="pb green" data-a="claim">Claim!</button>'}</div>`, 'drew');
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a !== 'claim'){ closePop(); return; }
    const s2 = drState(); if (s2.claimed){ closePop(); return; }
    a.disabled = true; PR.daily = {last: ymdOf(), streak: s2.streak}; const rw = DREW[s2.idx];
    const cell = b.querySelectorAll('.dcell')[s2.idx], cr = cell.getBoundingClientRect();
    cell.classList.add('got', 'pop'); snd('chest'); buzz(20); sparkBurst(cr.left + cr.width / 2, cr.top + cr.height / 2);
    if (rw.b){ PR.inv[rw.b] = (PR.inv[rw.b] || 0) + 1; }
    saveP();
    setTimeout(() => { closePop(); if (rw.c) giveCoins(rw.c, cr.left + cr.width / 2, cr.top + cr.height / 2); navSet(qs('#jm').hidden ? 'home' : 'map'); homeBadges(); if (rw.b) pulse('#jnav [data-t=shop] i'); }, 650);
  };
}

/* ---------- daily challenge ---------- */
const SHAPE_N = {round: 'Pillow', heart: 'Heart', diamond: 'Diamond', circle: 'Circle', plus: 'Cross', hourglass: 'Hourglass', ring: 'Ring', islands: 'Islands'};
function msToMidnight(){ const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); return m - n; }
function hms(ms){ const s = Math.max(0, Math.floor(ms / 1000)); return `${String(s / 3600 | 0).padStart(2, '0')}:${String((s / 60 | 0) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
let dTimer = 0;
function dailyMine(){ const ymd = ymdOf(); return PR.dly && PR.dly.d === ymd ? PR.dly : null; }
function dailyPopup(){
  const ymd = ymdOf(), L = dailyLevel(ymd), mine = dailyMine(), played = !!(mine && mine.st), dt = new Date();
  const b = pop(`<img class="pmasc" src="img/m_point.webp" alt=""><div class="rib">Daily Challenge</div>
    <div class="wname">${dt.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'})}</div>
    <div class="goalbig"><i class="gi gi-cal"></i><span><b>Same board for every player</b><small>One official try a day · same board for all</small></span></div>
    <div class="jchips"><span class="jchip t">3:00</span><span class="jchip">${L.gems} gems</span><span class="jchip">${SHAPE_N[L.sh] || 'Mystery'} board</span></div>
    ${played ? `<div class="dmine"><span>Your score today</span><b>${fmt(mine.s)}</b><em id="jd-rank"></em></div>` : ''}
    <div class="dtimer">New challenge in <b id="jd-left">${hms(msToMidnight())}</b></div>
    <div class="pbtns"><button class="pb ${played ? 'orange' : 'green'}" data-a="go">${played ? 'Practice this board' : 'Play!'}</button><button class="pb blue" data-a="lb">Leaderboard</button><button class="pb ghost" data-a="x">Close</button></div>`, 'daily');
  clearInterval(dTimer); dTimer = setInterval(() => { const el = qs('#jd-left'); if (!el || qs('#jr-pop').hidden){ clearInterval(dTimer); return; } el.textContent = hms(msToMidnight()); if (ymdOf() !== ymd){ clearInterval(dTimer); dailyPopup(); } }, 1000);
  if (played) myRank(ymd).then(r => { const el = qs('#jd-rank'); if (el && r) el.textContent = `Rank #${r.rank} of ${r.of}`; });
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
    if (k === 'go'){ unlockAudio(); snd('chest'); startDaily(); }
    else if (k === 'lb') boardPopup();
    else closePop(); };
}
function myRank(ymd){
  const c = JR.cloud; if (!c || !c.user()) return Promise.resolve(null);
  return c.board(ymd).then(list => { if (!list) return null; const i = list.findIndex(r => r.me); return i < 0 ? null : {rank: i + 1, of: list.length}; }).catch(() => null);
}
function boardPopup(){
  const ymd = ymdOf(), c = JR.cloud;
  const b = pop(`<div class="rib gold">Today's Best</div><div class="lb" id="jlb"><div class="lbmsg">Loading…</div></div>
    <div class="pbtns"><button class="pb ghost" data-a="x">Close</button></div>`, 'lbp');
  const box = qs('#jlb', b);
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'in'){ c.signIn(); } else closePop(); };
  if (!c || !c.ok()){ box.innerHTML = '<div class="lbmsg">The leaderboard lives on the game website. Play there to join it!</div>'; return; }
  c.ready().then(() => {
    if (!c.user()){ box.innerHTML = '<div class="lbmsg">Sign in with Google to see today\'s leaderboard — and get your name on it!</div><button class="pb gbtn" data-a="in"><i class="glogo"></i>Sign in with Google</button>'; return; }
    return c.board(ymd).then(list => {
      if (!list || !list.length){ box.innerHTML = '<div class="lbmsg">No scores yet today — be the first!</div>'; return; }
      const top = list.slice(0, 30), mi = list.findIndex(r => r.me);
      const row = (r, i) => `<div class="lbr${r.me ? ' me' : ''}"><span class="lbn${i < 3 ? ' m' + i : ''}">${i + 1}</span><span class="lbname"></span><b>${fmt(r.s)}</b></div>`;
      box.innerHTML = top.map(row).join('') + (mi >= 30 ? '<div class="lbgap">···</div>' + row(list[mi], mi) : '');
      const names = box.querySelectorAll('.lbname'), shown = mi >= 30 ? top.concat([list[mi]]) : top;
      names.forEach((el, i) => { el.textContent = shown[i].n || 'Player'; });
      const me = box.querySelector('.me'); if (me) me.scrollIntoView({block: 'nearest'});
    });
  }).catch(() => { box.innerHTML = '<div class="lbmsg">No connection right now. Try again in a moment.</div>'; });
}
function dailyBegin(){ if (G.practice) return; PR.dly = {d: G.daily, st: 1, s: 0, t: 0, w: 0}; saveP(); }
function dailyResult(win, why){
  const s = G.score, t = Math.round(G.elapsed), off = !G.practice, earn = off ? (win ? 40 : 10) : 0;
  if (off){ PR.dly = {d: G.daily, st: 1, s, t, w: win ? 1 : 0}; PR.coins = (PR.coins | 0) + earn; saveP(); if (JR.cloud) JR.cloud.daily(PR.dly); }
  const msg = win ? 'Board cleared!' : why === 'time' ? 'Out of time' : 'Out of hearts';
  const b = pop(`<img class="pmasc${win ? ' big' : ''}" src="img/m_${win ? 'trophy' : 'dizzy'}.webp" alt=""><div class="rib ${win ? 'gold' : 'red'}">Daily Challenge</div>
    <div class="failmsg${win ? ' ok' : ''}">${msg}</div>
    <div class="dmine big"><span>Your score</span><b id="jd-sc">0</b><em id="jd-rank">${off ? '' : 'Practice run — not on the leaderboard'}</em></div>
    ${earn ? `<div class="gift">${COIN}<span>+${earn} coins</span></div>` : ''}
    <div class="pbtns"><button class="pb blue" data-a="lb">Leaderboard</button><button class="pb green" data-a="home">Home</button></div>`, win ? 'win' : 'fail');
  const el = qs('#jd-sc', b), t0 = performance.now();
  (function cnt(){ const k = Math.min(1, (performance.now() - t0) / 1200); el.textContent = fmt(Math.round(s * (1 - Math.pow(1 - k, 3)))); if (k < 1 && !qs('#jr-pop').hidden) requestAnimationFrame(cnt); })();
  if (off) setTimeout(() => myRank(G ? G.daily : ymdOf()).then(r => { const e2 = qs('#jd-rank'); if (e2 && r) e2.textContent = `Rank #${r.rank} of ${r.of} today`; }), 900);
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'lb') boardPopup(); else { closePop(); JR.nav ? JR.nav('') : showHome(true); } };
}

/* ---------- account (Google) ---------- */
function accountPopup(view){
  const c = JR.cloud, ok = !!(c && c.ok()), u = ok ? c.user() : null, nm = ((JR.player && JR.player()) || {}).name || '';
  const legal = '<p class="legal">By signing in you agree to the <a href="terms.html" target="_blank" rel="noopener">Terms of Use</a> and the <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</p>';
  let body;
  if (view === 'del') body = `<p class="psub">Delete your account and all of your cloud data (progress, scores, name)?<br><b>This can't be undone.</b> Progress on this device stays.</p>
    <div class="pbtns"><button class="pb red" data-a="delok">Delete forever</button><button class="pb ghost" data-a="back">Cancel</button></div>`;
  else if (u) body = `<div class="acc"><span class="pav big">${u.photo ? '' : esc((nm || 'P').slice(0, 1).toUpperCase())}</span><span><b>Signed in</b><small>Progress is saved to the cloud ✓</small></span></div>
    <label class="fld"><span>Player name</span><input id="ja-name" maxlength="14" autocomplete="nickname" placeholder="Your nickname" value=""></label>
    <div class="pbtns"><button class="pb green" data-a="x">Done</button><button class="pb ghost" data-a="out">Sign out</button><button class="lnk2 danger" data-a="del">Delete account</button></div>`;
  else body = `<p class="psub">Save your progress to your Google account and keep playing on any phone.</p>
    <label class="fld"><span>Player name</span><input id="ja-name" maxlength="14" autocomplete="nickname" placeholder="Your nickname" value=""></label>
    ${ok ? `<button class="pb gbtn" data-a="in"><i class="glogo"></i>Sign in with Google</button>${legal}` : '<p class="legal">Cloud save works on the game website.</p>'}
    <div class="pbtns"><button class="pb ghost" data-a="x">Close</button></div>`;
  const b = pop(`<img class="pmasc" src="img/m_wave.webp" alt=""><div class="rib">${view === 'del' ? 'Delete Account' : 'My Account'}</div>${body}`, 'acct');
  const inp = qs('#ja-name', b); if (inp){ inp.value = nm; inp.addEventListener('input', () => { JR.setName && JR.setName(inp.value); }); }
  if (u && u.photo){ const av = qs('.pav', b); const im = new Image(); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.src = u.photo; av.appendChild(im); }
  b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
    if (k === 'in') c.signIn();
    else if (k === 'out'){ c.signOut(); closePop(); }
    else if (k === 'del') accountPopup('del');
    else if (k === 'back') accountPopup();
    else if (k === 'delok'){ a.disabled = true; a.textContent = 'Deleting…'; c.remove().then(okd => { closePop(); toastJ(okd ? 'Your account was deleted' : 'Could not delete right now — try again'); }); }
    else closePop(); };
}
function esc(s){ return String(s).replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch])); }
let toastTO = 0;
function toastJ(t){ let el = qs('#jr-toast'); if (!el){ el = document.createElement('div'); el.id = 'jr-toast'; qs('#jr').appendChild(el); } el.textContent = t; el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(toastTO); toastTO = setTimeout(() => { el.hidden = true; }, 2600); }

/* ---------- cloud save (progress follows the Google account) ---------- */
function objify(v){ if (Array.isArray(v)){ const o = {}; v.forEach((x, i) => { if (x != null) o[i] = x; }); return o; } return v && typeof v === 'object' ? v : {}; }
function packP(){ return {u: PR.u, s: PR.s, b: PR.b, inv: PR.inv, coins: PR.coins | 0, daily: PR.daily || null, dly: PR.dly || null, hero: PR.hero || null, look: PR.look || null, own: PR.own || null, signup: PR.signup || 0, ts: PR.ts || 0}; }
function cloudMerge(r){
  if (!r || typeof r !== 'object'){ if (JR.cloud) JR.cloud.save(packP()); return; }
  const s = objify(r.s), bb = objify(r.b), m = Object.assign({}, PR);
  m.u = Math.max(PR.u || 1, r.u || 1);
  m.s = Object.assign({}, s); for (const k in PR.s) m.s[k] = Math.max(PR.s[k] || 0, s[k] || 0);
  m.b = Object.assign({}, bb); for (const k in PR.b) m.b[k] = Math.max(PR.b[k] || 0, bb[k] || 0);
  m.coins = Math.max(PR.coins | 0, r.coins | 0);
  m.inv = Object.assign({}, PR.inv); const ri = r.inv || {}; for (const k of BOOSTS) m.inv[k] = Math.max(PR.inv[k] || 0, ri[k] || 0);
  const rd = r.daily || {}, ld = PR.daily || {}; m.daily = (rd.last || '') > (ld.last || '') ? rd : PR.daily || null;
  const ry = r.dly || {}, ly = PR.dly || {}; m.dly = (ry.d || '') > (ly.d || '') || ((ry.d || '') === (ly.d || '') && (ry.s | 0) > (ly.s | 0)) ? r.dly : PR.dly || null;
  if (r.hero && (!PR.hero || (r.ts || 0) > (PR.ts || 0))) m.hero = r.hero;
  m.look = Object.assign({}, r.look || {}, PR.look || {}); if ((r.ts || 0) > (PR.ts || 0) && r.look) Object.assign(m.look, r.look);
  m.own = Object.assign({}, r.own || {}, PR.own || {}); m.signup = PR.signup || r.signup || 0;
  PR = m; saveP();
  if (!qs('#jh').hidden) showHome(false); else if (!qs('#jm').hidden) buildMap();
}

/* ---------- install (home-screen app) ---------- */
let DEFER = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); DEFER = e; });
const isApp = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
function installPopup(){
  if (DEFER){ const d = DEFER; DEFER = null; d.prompt(); d.userChoice.then(ch => { if (ch && ch.outcome === 'accepted') toastJ('Installing… find the game on your home screen'); }).catch(() => {}); return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const share = '<i class="ishare"></i>';
  const steps = ios ? [`Tap the Share button ${share} at the bottom of Safari`, 'Scroll down and choose “Add to Home Screen”', 'Tap “Add” — the game appears like a real app']
    : ['Open the browser menu <b>⋮</b>', 'Choose “Install app” or “Add to Home screen”', 'Confirm — the game appears like a real app'];
  const b = pop(`<img class="pmasc" src="img/m_point.webp" alt=""><div class="rib">Install the Game</div>
    <p class="psub">Play full-screen from your home screen — even offline.</p>
    <ol class="steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>
    <div class="pbtns"><button class="pb green" data-a="x">Got it</button></div>`, 'inst');
  b.onclick = e => { if (e.target.closest('[data-a]')) closePop(); };
}

/* ---------- home extras ---------- */
let drAuto = false;
function homeBadges(){
  const r = qs('#jh-drew'), d = qs('#jh-daily'); if (!r || !d) return;
  const st = drState(); r.classList.toggle('ready', !st.claimed); qs('.sbadge', r).hidden = st.claimed;
  const mine = dailyMine(), played = !!(mine && mine.st); d.classList.toggle('ready', !played); qs('.sbadge', d).hidden = played;
  qs('small', d).textContent = played ? hms(msToMidnight()).slice(0, 5) : 'Challenge';
}
function homeExtras(){
  coinsUI(); homeBadges();
  if (!drAuto && !drState().claimed){ drAuto = true; setTimeout(() => { if (!qs('#jh').hidden && qs('#jr-pop').hidden) dailyRewardPopup(); }, 1100); }
}
