/* Minesweeper Journey — offline support for the installed app */
const CACHE = 'msj-836168e40e';
const ASSETS = ["./", "index.html", "manifest.webmanifest", "privacy.html", "terms.html", "fonts/fredoka-500.woff2", "fonts/fredoka-600.woff2", "fonts/fredoka-700.woff2", "fonts/lilita-one.woff2", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-48.png", "icons/icon-512.png", "icons/maskable-512.png", "img/adv_boss.webp", "img/adv_ground.webp", "img/adv_mon.webp", "img/adv_props.webp", "img/adv_sakura.webp", "img/adv_sakura_cut.webp", "img/hero_ivy.webp", "img/hero_ronin.webp", "img/hero_sakura.webp", "img/hero_shade.webp", "img/hero_volt.webp", "img/m_cheer.webp", "img/m_dizzy.webp", "img/m_point.webp", "img/m_scared.webp", "img/m_trophy.webp", "img/m_wave.webp", "img/mapbg.webp", "img/scene_bg.webp", "img/scene_gems.webp", "img/scene_hero.webp", "img/scene_water.webp", "audio/level.mp3", "audio/menu.mp3", "audio/win.mp3", "audio/woosh.mp3", "audio/sfx.wav"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('msj-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    /* the page: fresh when online, cached when offline */
    e.respondWith(fetch(r).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put('./', cp)); return res; }).catch(() => caches.match('./').then((m) => m || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then((m) => m || fetch(r).then((res) => {
    if (res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(r, cp)); }
    return res;
  })));
});
