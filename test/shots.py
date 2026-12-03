import asyncio, sys, json
from playwright.async_api import async_playwright

BASE = 'http://localhost:8765/index.html'
FONT_CSS = open('/home/claude/minesweeper/test/fonts.css').read()
OUT = '/home/claude/minesweeper/test/out/'
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)


async def page_for(ctx, q=''):
    pg = await ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=FONT_CSS))
    await pg.add_init_script(path='/home/claude/minesweeper/test/fake_room.js')
    await pg.goto(BASE + q)
    await pg.evaluate('document.fonts.ready')
    pg.errs = errs
    return pg


async def main():
    import os
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await page_for(ctx)
        tag = f'{W}x{H}'
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=OUT + f'home_{tag}.png')
        await pg.evaluate("location.hash='classic'")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + f'classic_{tag}.png')
        # play a little: tap the centre cell
        await pg.evaluate("""() => { const m = __msw; const c = m.C; m.cReveal(Math.floor(c.N/2)); }""")
        await pg.wait_for_timeout(200)
        await pg.screenshot(path=OUT + f'classic_play_{tag}.png')
        await pg.evaluate("location.hash='turns'")
        await pg.wait_for_timeout(300)
        await pg.click('#l-count button[data-v="3"]')
        await pg.screenshot(path=OUT + f'setup_{tag}.png', full_page=True)
        await pg.click('#l-go')
        await pg.wait_for_timeout(1600)
        await pg.screenshot(path=OUT + f'turn_{tag}.png')
        # select a closed tile
        i = await pg.evaluate("""() => { const g = __msw.T.game; for (let i = 0; i < g.N; i++) if (g.st[i] === 0 && !g.mine[i]) { const nb = g.nb[i].some(j => g.st[j] === 1); if (nb) return i; } return -1; }""")
        await pg.evaluate(f"__msw.tTap({i})")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + f'turn_sel_{tag}.png')
        # guess safe on it (it is safe)
        await pg.click('#a-safe')
        await pg.wait_for_timeout(250)
        await pg.screenshot(path=OUT + f'turn_safe_mid_{tag}.png')
        await pg.wait_for_timeout(1700)
        # find a mine and guess mine (found)
        j = await pg.evaluate("""() => { const g = __msw.T.game; for (let i = 0; i < g.N; i++) if (g.st[i] === 0 && g.mine[i]) return i; return -1; }""")
        await pg.evaluate(f"__msw.tTap({j})")
        await pg.click('#a-mine')
        await pg.wait_for_timeout(450)
        await pg.screenshot(path=OUT + f'turn_found_mid_{tag}.png')
        await pg.wait_for_timeout(1500)
        # boom: next mine, guess safe
        j = await pg.evaluate("""() => { const g = __msw.T.game; for (let i = g.N-1; i >= 0; i--) if (g.st[i] === 0 && g.mine[i]) return i; return -1; }""")
        await pg.evaluate(f"__msw.tTap({j})")
        await pg.click('#a-safe')
        await pg.wait_for_timeout(180)
        await pg.screenshot(path=OUT + f'turn_boom_mid_{tag}.png')
        await pg.wait_for_timeout(1700)
        await pg.screenshot(path=OUT + f'turn_after_{tag}.png')
        st = await pg.evaluate("""() => { const g = __msw.T.game; return {score: g.score, turn: g.turn, seq: g.seq, lock: __msw.T.lock}; }""")
        print('state', st)
        # finish the game quickly through the engine and show results
        await pg.evaluate("""() => { const m = __msw, g = m.T.game; let guard = 0; while (!g.ended && guard++ < 400) { let i = -1; for (let k = 0; k < g.N; k++) if (g.st[k] === 0) { i = k; break; } m.tPlay(m.enc(i, g.mine[i] ? 'm' : 's'), false); } }""")
        await pg.wait_for_timeout(2200)
        await pg.screenshot(path=OUT + f'results_{tag}.png')
        print('errors', pg.errs)
        await b.close()

asyncio.run(main())
