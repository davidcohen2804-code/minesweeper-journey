// Test double for the artifact runtime's `room` capability: every page of the same browser context
// shares one lobby through BroadcastChannel. Enforces the presence limits of the real runtime
// (4 KiB merged JSON, strings up to 1 KiB, identifier keys) so a page that breaks them fails here too.
(() => {
  const q = new URLSearchParams(location.search);
  if (q.get('noroom') === '1') {
    window.claude = { use: async () => { await new Promise((r) => setTimeout(r, 300)); return null; } };
    return;
  }
  const myPeer = 'p' + Math.random().toString(36).slice(2, 12);
  const ch = new BroadcastChannel('fake-room-lobby');
  const others = new Map();
  let mine = {};
  let snapshot = Object.freeze([]);
  const handlers = new Set();
  const deep = (o) => JSON.parse(JSON.stringify(o));
  const selfPeer = () => Object.freeze({ peer: myPeer, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: Object.freeze(deep(mine)), updatedAt: Date.now() });
  function rebuild() {
    snapshot = Object.freeze([selfPeer(), ...[...others.entries()].map(([peer, o]) => Object.freeze({ peer, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: o.presence, updatedAt: o.updatedAt }))]);
    const c = { peers: snapshot, joined: [], left: [], updated: [] };
    requestAnimationFrame(() => { for (const h of handlers) { try { h(c); } catch (e) { console.error('onPeers handler threw', e); } } });
  }
  ch.onmessage = (e) => {
    const m = e.data;
    if (window.__fakeDead) return;
    if (m.type === 'bye') { if (others.delete(m.peer)) rebuild(); return; }
    const ps = JSON.stringify(m.presence);
    const o = others.get(m.peer);
    if (!o) { others.set(m.peer, { presence: Object.freeze(m.presence), ps, updatedAt: Date.now(), seen: Date.now() }); rebuild(); }
    else { o.seen = Date.now(); if (o.ps !== ps) { o.presence = Object.freeze(m.presence); o.ps = ps; o.updatedAt = Date.now(); rebuild(); } }
  };
  setInterval(() => {
    if (window.__fakeDead) return;
    ch.postMessage({ type: 'hb', peer: myPeer, presence: mine });
    const now = Date.now(); let gone = false;
    for (const [k, o] of others) if (now - o.seen > (window.__fakeGoneMs || 1500)) { others.delete(k); gone = true; }
    if (gone) rebuild();
  }, 300);
  addEventListener('pagehide', () => ch.postMessage({ type: 'bye', peer: myPeer }));
  function checkVal(v, path, depth) {
    if (depth > 8) throw Object.assign(new Error('too deep at ' + path), { code: 'invalid_argument' });
    if (typeof v === 'string') { if (new TextEncoder().encode(v).length > 1024) throw Object.assign(new Error('string over 1 KiB at ' + path), { code: 'invalid_argument' }); return; }
    if (Array.isArray(v)) { v.forEach((x, i) => checkVal(x, path + '[' + i + ']', depth + 1)); return; }
    if (v && typeof v === 'object') {
      for (const k of Object.keys(v)) {
        if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(k)) throw Object.assign(new Error('bad key ' + k), { code: 'invalid_argument' });
        checkVal(v[k], path + '.' + k, depth + 1);
      }
    }
  }
  window.__presenceLog = [];
  const room = {
    presence: async (patch) => {
      const next = Object.assign({}, mine);
      for (const k in patch) { if (patch[k] === null) delete next[k]; else next[k] = patch[k]; }
      const s = JSON.stringify(next);
      const bytes = new TextEncoder().encode(s).length;
      window.__presenceMax = Math.max(window.__presenceMax || 0, bytes);
      if (bytes > 4096) { console.error('PRESENCE TOO BIG ' + bytes); throw Object.assign(new Error('presence over 4 KiB: ' + bytes), { code: 'invalid_argument' }); }
      try { checkVal(next, '', 1); } catch (e) { console.error('PRESENCE INVALID ' + e.message); throw e; }
      mine = JSON.parse(s);
      if (!window.__fakeDead) ch.postMessage({ type: 'p', peer: myPeer, presence: mine });
      rebuild();
    },
    peers: () => snapshot,
    onPeers: (fn) => { handlers.add(fn); queueMicrotask(() => fn({ peers: snapshot, joined: snapshot, left: [], updated: [] })); return () => handlers.delete(fn); },
    connected: () => true,
    onConnection: (fn) => { queueMicrotask(() => fn(true)); return () => {}; },
    emit: async () => { throw Object.assign(new Error('not_permitted'), { code: 'not_permitted' }); },
    on: () => () => {},
    join: async () => { throw Object.assign(new Error('not_permitted'), { code: 'not_permitted' }); },
  };
  rebuild();
  window.claude = { use: async (n) => { await new Promise((r) => setTimeout(r, 150)); return n === 'room' ? room : null; } };
  window.__fakePeer = myPeer;
})();
