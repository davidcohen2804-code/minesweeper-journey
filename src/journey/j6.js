/* ===== Journey — part 6: the living mascot (reactions + guided tutorial) ===== */
const MZ = {to: 0, last: 0};
function mascot(pose, text, ms){
  /* tutorial talk: the coach band above the controls (reserved on tutorial levels) — never over the tiles */
  const co = qs('#jg-coach'); if (!co) return;
  if (!text){ mascotHide(); return; }
  if (!(G && G.L && G.L.tut)){ quip(text, pose); return; }
  qs('img', co).src = 'img/m_' + pose + '.webp'; qs('.cb', co).textContent = text;
  co.style.bottom = ((G && G.coachB) || 90) + 'px';
  co.hidden = false; co.classList.remove('in'); void co.offsetWidth; co.classList.add('in');
  if (typeof ST !== 'undefined' && G && G.stage){ ST.opp = pose === 'cheer' ? 'cheer' : pose === 'dizzy' ? 'dizzy' : 'point'; ST.oppUntil = NOW + (ms ? ms / 1000 : 5); }
  clearTimeout(MZ.to); if (ms) MZ.to = setTimeout(mascotHide, ms);
  MZ.last = performance.now();
}
function mascotHide(){ const co = qs('#jg-coach'); if (co) co.hidden = true; clearTimeout(MZ.to); const el = qs('#jg-mascot'); if (el) el.hidden = true; }
/* a short shout from the stage (reactions outside the tutorial) */
function quip(text, pose){
  if (!G) return; MZ.last = performance.now();
  const p = typeof stageXY === 'function' ? stageXY() : null;
  if (p){ ST.opp = pose === 'cheer' ? 'cheer' : pose === 'dizzy' ? 'dizzy' : pose === 'scared' ? 'scared' : ST.opp; ST.oppUntil = NOW + 1.2;
    floatText(p.ox, p.y - p.h * .95, text, {size: 20, c1: '#fff', c2: '#ffd25a', stroke: '#3a1180', d: 1.2, vy: -18}); }
  else floatText(GW / 2, BY - 18, text, {size: 20, c1: '#fff', c2: '#ffd25a', stroke: '#3a1180', d: 1.2, vy: -18});
}
function react(kind){
  if (!G || G.tut) return;
  if (kind === 'combo'){ if (performance.now() - MZ.last < 2500) return; mascot('cheer', ['Wow!', 'What a combo!', 'On fire!', 'Insane!'][(Math.random() * 4) | 0], 1500); }
  else if (kind === 'boom') mascot('dizzy', G.hearts === 1 ? 'Ouch! One heart left — careful!' : 'Ouch!', 1900);
  else if (kind === 'win') mascot('trophy', 'We did it!', 2200);
  else if (kind === 'lowtime') mascot('scared', 'Hurry! Time is running out!', 1800);
}
/* hint from what the player can see: a cell that is surely safe / surely a mine */
function findHint(B, want){
  for (const i of B.onIdx){
    const c = B.cells[i]; if (!c.open || c.mine || !c.n) continue;
    let need = c.n; const unk = [];
    for (const k of B.nb[i]){ const kc = B.cells[k]; if (kc.flag || kc.boom) need--; else if (!kc.open) unk.push(k); }
    if (!unk.length) continue;
    if (want === 'safe' && need === 0){ const k = unk.find(j => !B.cells[j].ice && !B.cells[j].flag); if (k != null) return k; }
    if (want === 'mine' && need === unk.length) return unk[0];
  }
  return -1;
}
function placeHand(i, long){
  const h = qs('#jg-hand'); if (!h) return;
  if (i < 0 || !G){ h.hidden = true; return; }
  const [x, y] = cellXY(i);
  h.style.left = x + 'px'; h.style.top = y + 'px'; h.classList.toggle('long', !!long); h.hidden = false;
}
function tutStart(){
  if (!G || !G.L.tut) return;
  const t = G.L.tut; G.tut = t; G.tutStep = 0;
  if (t === 'tap'){ const B = G.B, mid = B.onIdx.reduce((best, i) => { const c = B.cells[i], d = Math.abs(c.x - (B.w - 1) / 2) + Math.abs(c.y - (B.h - 1) / 2); return d < best[0] ? [d, i] : best; }, [1e9, -1])[1];
    G.tutCell = mid; placeHand(mid); mascot('point', 'Tap this tile to start!'); }
  else if (t === 'flag'){ G.tutCell = -1; mascot('point', "Open a tile — then I'll show you how to flag a bomb"); }
  else { const txt = {gems: 'Gems hide under the tiles — collect them all!', ice: 'Ice breaks when you open a tile next to it, or with two taps', chest: 'Surprise chests are full of coins — open them all!', score: 'Time is limited! Huge chains and combos = the most points', thick: 'Thick ice! It needs two open tiles next to it — or three taps', lock: 'Locks are always safe! The key hides under one of the tiles — find it'}[t] || '';
    G.tut = null; mascot('wave', txt, 4200); }
}
/* called after every resolved action */
function tutAfter(kind, i){
  if (!G || !G.tut || G.ended) return;
  const B = G.B;
  if (G.tut === 'tap'){
    if (G.tutStep === 0 && kind === 'open'){
      G.tutStep = 1; const h = findHint(B, 'safe');
      if (h >= 0){ G.tutCell = h; placeHand(h); mascot('point', 'A number tells how many bombs touch it. This one is safe — open it!'); }
      else { const m = findHint(B, 'mine');
        if (m >= 0){ G.tut = 'flag'; G.tutStep = 1; G.tutCell = m; placeHand(m, true); mascot('point', 'A number tells how many bombs touch it. This one must be a bomb — long-press to flag it'); }
        else { G.tutStep = 2; G.tut = null; G.tutCell = -1; placeHand(-1); mascot('wave', 'Numbers show how many bombs touch them. Only open tiles you know are safe!', 4200); } }
    } else if (G.tutStep === 1 && kind === 'open'){
      G.tutStep = 2; G.tutCell = -1; placeHand(-1); G.tut = null;
      mascot('cheer', 'Great! Keep going until the whole board is clear', 2800);
    }
    if (G.tutStep === 2 && G.tut){ G.tut = null; G.tutCell = -1; placeHand(-1); mascotHide(); }
  } else if (G.tut === 'flag'){
    if (G.tutStep === 0 && kind === 'open'){
      const m = findHint(B, 'mine');
      if (m >= 0){ G.tutStep = 1; G.tutCell = m; placeHand(m, true); mascot('point', 'This one must be a bomb! Long-press to flag it'); }
    } else if (G.tutStep === 1 && kind === 'flag' && i === G.tutCell){
      G.tutStep = 2; G.tutCell = -1; placeHand(-1); G.tut = null;
      mascot('cheer', 'Nice! Tap a number whose bombs are all flagged — it opens all the rest', 4200);
    } else if (G.tutStep === 1 && kind === 'open'){
      const m = findHint(B, 'mine'); if (m >= 0 && m !== G.tutCell){ G.tutCell = m; placeHand(m, true); }
    }
  }
}
