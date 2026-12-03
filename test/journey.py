import asyncio, sys, os
from playwright.async_api import async_playwright
import sys as _s; _s.path.insert(0, "/home/claude/minesweeper/test")
from nodaily import NODAILY
SOLVE = """
window.__solve = () => {
  const JOURNEY = window.__msw.JOURNEY; const G = JOURNEY.state.G; if (!G || G.ended) return 'done';
  const B = G.B, cells = B.cells, T = JOURNEY._t;
  for (const i of B.onIdx){ const c = cells[i]; if (!c.open || c.mine || c.n === 0) continue;
    const unk = B.nb[i].filter(k => !cells[k].open && !cells[k].flag);
    const fl = B.nb[i].filter(k => cells[k].flag || cells[k].boom).length;
    if (!unk.length) continue;
    if (fl === c.n){ for (const k of unk){ T.openAt(k); return 'open'; } }
    if (fl + unk.length === c.n){ T.flag(unk[0]); return 'flag'; }
  }
  const cand = B.onIdx.filter(k => !cells[k].open && !cells[k].flag);
  if (!cand.length) return 'stuck';
  const safe = cand.filter(k => !cells[k].mine && !cells[k].ice);
  const pool = (window.__cheat && safe.length) ? safe : cand;
  T.openAt(pool[(Math.random()*pool.length)|0]); return 'guess';
};
"""
async def main():
    W,H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
    out = '/home/claude/minesweeper/test/out'; os.makedirs(out, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':W,'height':H}, device_scale_factor=3, is_mobile=True, has_touch=True)
        await ctx.add_init_script(script=NODAILY)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        css = open('/home/claude/minesweeper/test/fonts.css').read()
        await page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=css))
        await page.route('https://www.gstatic.com/**', lambda r: r.abort())
        await page.goto('http://localhost:8765/index.html'); await page.wait_for_timeout(1200)
        await page.screenshot(path=f'{out}/j{W}_0home.png')
        await page.wait_for_selector('#jld-tap:not([hidden])', timeout=12000); await page.tap('#jld-tap', force=True); await page.wait_for_timeout(900)
        await page.tap('#jnav [data-t=map]'); await page.wait_for_timeout(900)
        await page.screenshot(path=f'{out}/j{W}_1map.png')
        await page.tap('.node[data-lv="1"]'); await page.wait_for_timeout(800)
        await page.screenshot(path=f'{out}/j{W}_2intro.png')
        await page.tap('#jr-pop [data-a="go"]'); await page.wait_for_timeout(400)
        await page.evaluate("() => { window.JOURNEY = window.__msw.JOURNEY; }")
        await page.evaluate(SOLVE)
        # first tap in the middle of the board
        st = await page.evaluate("() => { const G = JOURNEY.state.G; const B = G.B; const i = B.onIdx[(B.onIdx.length/2)|0]; JOURNEY._t.openAt(i); return B.mines; }")
        await page.wait_for_timeout(260)
        await page.screenshot(path=f'{out}/j{W}_3cascade.png')
        await page.wait_for_timeout(700)
        await page.screenshot(path=f'{out}/j{W}_4after.png')
        # play out with cheat guesses (avoid mines) a few steps, with a forced boom
        for k in range(200):
            r = await page.evaluate("() => { window.__cheat = true; return __solve(); }")
            if r in ('done','stuck'): break
            await page.wait_for_timeout(60)
        await page.wait_for_timeout(2600)
        await page.screenshot(path=f'{out}/j{W}_5win.png')
        await page.wait_for_timeout(5200)
        await page.screenshot(path=f'{out}/j{W}_6winpop.png')
        print('state', await page.evaluate("() => { const s = JOURNEY.state; return {u: s.PR.u, stars: s.PR.s, inv: s.PR.inv}; }"))
        # level 5 (ice) direct: unlock and start, then show the board with ice + a boom
        await page.evaluate("() => { const s = JOURNEY.state; s.PR.u = 8; JOURNEY._t.startLevel(6); }")
        await page.wait_for_timeout(600)
        await page.tap('#jr-pop [data-a="go"]'); await page.wait_for_timeout(300)
        await page.evaluate("() => { const G = JOURNEY.state.G; const B = G.B; JOURNEY._t.openAt(B.onIdx[(B.onIdx.length/2)|0]); }")
        await page.wait_for_timeout(700)
        for k in range(14):
            await page.evaluate("() => { window.__cheat = true; return __solve(); }"); await page.wait_for_timeout(70)
        await page.evaluate("() => { const G = JOURNEY.state.G; const B = G.B; const m = B.onIdx.find(i => B.cells[i].mine && !B.cells[i].flag && !B.cells[i].open); JOURNEY._t.openAt(m); }")
        await page.wait_for_timeout(180)
        await page.screenshot(path=f'{out}/j{W}_7boom.png')
        await page.wait_for_timeout(900)
        await page.evaluate("() => JOURNEY._t.armBoost('bomb')")
        await page.wait_for_timeout(200)
        await page.screenshot(path=f'{out}/j{W}_8armed.png')
        await page.evaluate("() => JOURNEY._t.toMap()")
        await page.wait_for_timeout(600)
        await page.screenshot(path=f'{out}/j{W}_9map2.png')
        print('ERRORS', errs[:8])
        await b.close()
asyncio.run(main())
