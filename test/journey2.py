import asyncio, sys, os
from playwright.async_api import async_playwright
import sys as _s; _s.path.insert(0, "/home/claude/minesweeper/test")
from nodaily import NODAILY
async def main():
    W,H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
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
        await page.goto('http://localhost:8765/index.html#journey'); await page.wait_for_timeout(1300)
        J = "window.__msw.JOURNEY"
        await page.screenshot(path=f'{out}/k{W}_0map.png')
        # ice level 5
        await page.evaluate(f"() => {{ const J={J}; J.state.PR.u = 20; J._t.startLevel(5); }}"); await page.wait_for_timeout(500)
        await page.screenshot(path=f'{out}/k{W}_1intro5.png')
        await page.tap('#jr-pop [data-a="go"]'); await page.wait_for_timeout(300)
        await page.evaluate(f"() => {{ const J={J}, B=J.state.G.B; const i=B.onIdx.find(k=>!B.cells[k].ice && B.cells[k].x===Math.floor(B.w/2)); J._t.openAt(i); }}"); await page.wait_for_timeout(900)
        await page.evaluate(f"() => {{ const J={J}, B=J.state.G.B; const i=B.onIdx.find(k=>B.cells[k].ice===2); if (i!=null) J._t.openAt(i); }}"); await page.wait_for_timeout(300)
        await page.screenshot(path=f'{out}/k{W}_2ice.png')
        # timed score level 7
        await page.evaluate(f"() => {{ const J={J}; J._t.startLevel(7); }}"); await page.wait_for_timeout(500)
        await page.screenshot(path=f'{out}/k{W}_3intro7.png')
        await page.tap('#jr-pop [data-a="go"]'); await page.wait_for_timeout(300)
        await page.evaluate(f"() => {{ const J={J}, B=J.state.G.B; J._t.openAt(B.onIdx[(B.onIdx.length/2)|0]); }}"); await page.wait_for_timeout(1000)
        await page.screenshot(path=f'{out}/k{W}_4timed.png')
        # pause
        await page.tap('#jg-pause'); await page.wait_for_timeout(500)
        await page.screenshot(path=f'{out}/k{W}_5pause.png')
        await page.tap('#jr-pop [data-a="res"]'); await page.wait_for_timeout(300)
        # force time out -> fail (score not reached)
        await page.evaluate(f"() => {{ {J}.state.G.timeLeft = .2; }}"); await page.wait_for_timeout(2200)
        await page.screenshot(path=f'{out}/k{W}_6fail.png')
        # hearts fail on level 4
        await page.evaluate(f"() => {{ const J={J}; J._t.startLevel(4); }}"); await page.wait_for_timeout(400)
        await page.tap('#jr-pop [data-a="go"]'); await page.wait_for_timeout(200)
        await page.evaluate(f"() => {{ const J={J}, B=J.state.G.B; J._t.openAt(B.onIdx[(B.onIdx.length/2)|0]); }}"); await page.wait_for_timeout(500)
        for k in range(3):
            await page.evaluate(f"() => {{ const J={J}, B=J.state.G.B; const m=B.onIdx.find(i=>B.cells[i].mine && !B.cells[i].open && !B.cells[i].flag); if (m!=null) J._t.openAt(m); }}"); await page.wait_for_timeout(350)
        await page.wait_for_timeout(1800)
        await page.screenshot(path=f'{out}/k{W}_7failh.png')
        print('ERRORS', errs[:6])
        await b.close()
asyncio.run(main())
