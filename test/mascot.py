import asyncio, sys
from playwright.async_api import async_playwright
import sys as _s; _s.path.insert(0, "/home/claude/minesweeper/test")
from nodaily import NODAILY
async def main():
    W,H = 390, 844
    out = '/home/claude/minesweeper/test/out'
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':W,'height':H}, device_scale_factor=3, is_mobile=True, has_touch=True)
        await ctx.add_init_script(script=NODAILY)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        css = open('/home/claude/minesweeper/test/fonts.css').read()
        await page.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=css))
        await page.route('https://www.gstatic.com/**', lambda r: r.abort())
        await page.goto('http://localhost:8765/index.html')
        await page.wait_for_selector('#jld-tap:not([hidden])', timeout=15000); await page.tap('#jld-tap', force=True); await page.wait_for_timeout(900)
        await page.tap('#jh-play', force=True); await page.wait_for_timeout(700)
        await page.screenshot(path=f'{out}/m_0intro.png')
        await page.tap('#jr-pop [data-a="go"]'); await page.wait_for_timeout(900)
        await page.screenshot(path=f'{out}/m_1tut.png')
        J = "window.__msw.JOURNEY"
        await page.evaluate(f"() => {{ const J={J}; J._t.openAt(J.state.G.tutCell); }}"); await page.wait_for_timeout(1000)
        await page.screenshot(path=f'{out}/m_2tut.png')
        await page.evaluate(f"() => {{ const J={J}; const c=J.state.G.tutCell; if (c>=0) J._t.openAt(c); }}"); await page.wait_for_timeout(900)
        await page.screenshot(path=f'{out}/m_3tut.png')
        # level 2 flag tutorial
        await page.evaluate(f"() => {{ const J={J}; J._t.startLevel(2); }}"); await page.wait_for_timeout(500)
        await page.tap('#jr-pop [data-a="go"]'); await page.wait_for_timeout(700)
        await page.evaluate(f"() => {{ const J={J}, B=J.state.G.B; J._t.openAt(B.onIdx[(B.onIdx.length/2)|0]); }}"); await page.wait_for_timeout(1000)
        await page.screenshot(path=f'{out}/m_4flag.png')
        # boom reaction on level 4 (no tutorial)
        await page.evaluate(f"() => {{ const J={J}; J.state.PR.u = 5; J._t.startLevel(4); }}"); await page.wait_for_timeout(500)
        await page.tap('#jr-pop [data-a="go"]'); await page.wait_for_timeout(400)
        await page.evaluate(f"() => {{ const J={J}, B=J.state.G.B; J._t.openAt(B.onIdx[(B.onIdx.length/2)|0]); }}"); await page.wait_for_timeout(600)
        await page.evaluate(f"() => {{ const J={J}, B=J.state.G.B; const m=B.onIdx.find(i=>B.cells[i].mine && !B.cells[i].open); J._t.openAt(m); }}"); await page.wait_for_timeout(900)
        await page.screenshot(path=f'{out}/m_5boom.png')
        await page.evaluate(f"() => {{ const J={J}; J._t.toMap(); }}"); await page.wait_for_timeout(900)
        await page.screenshot(path=f'{out}/m_6map.png')
        print('ERRORS', errs[:6])
        await b.close()
asyncio.run(main())
