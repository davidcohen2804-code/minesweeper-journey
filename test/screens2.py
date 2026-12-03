import asyncio, sys
from playwright.async_api import async_playwright
OUT = '/home/claude/minesweeper/test/out'
async def main():
    W,H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=user-gesture-required'])
        ctx = await b.new_context(viewport={'width':W,'height':H}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.route('https://www.gstatic.com/**', lambda r: r.abort())
        await page.goto('http://localhost:8765/index.html#journey')
        await page.wait_for_timeout(1500)
        shot = lambda n: page.screenshot(path=f'{OUT}/t{W}_{n}.png')
        J = 'window.__msw.JOURNEY._t'
        # win a level fast: open safe cells programmatically
        await page.evaluate(f'{J}.startLevel(3)'); await page.wait_for_timeout(500)
        await page.evaluate("document.querySelector('#jr-pop [data-a=go]').click()"); await page.wait_for_timeout(500)
        solve = """async () => { const J = window.__msw.JOURNEY; const t = J._t; const G = () => J.state.G;
          const B0 = G().B; const st = B0.onIdx[Math.floor(B0.onIdx.length/2)]; t.openAt(st); await new Promise(r=>setTimeout(r,300));
          for (let k = 0; k < 400 && G() && !G().ended; k++){ const B = G().B; const i = B.onIdx.find(i => !B.cells[i].open && !B.cells[i].mine && !B.cells[i].lock && !B.cells[i].flag); if (i == null) break; const c = B.cells[i]; while (c.ice) t.openAt(i); t.openAt(i); await new Promise(r=>setTimeout(r,25)); } }"""
        await page.evaluate(solve); await page.wait_for_timeout(5200); await shot('01_win')
        await page.wait_for_timeout(1500); await shot('02_win_rewards')
        # quick buy when empty
        await page.evaluate(f"{J}.startLevel(4)"); await page.wait_for_timeout(400)
        await page.evaluate("document.querySelector('#jr-pop [data-a=go]').click()"); await page.wait_for_timeout(400)
        await page.evaluate("() => { const s = window.__msw.JOURNEY.state; s.PR.inv.bomb = 0; }")
        await page.tap('#jb-bomb'); await page.wait_for_timeout(600); await shot('03_quickbuy')
        await page.evaluate("document.querySelector('#jr-pop [data-a=x]').click()"); await page.wait_for_timeout(300)
        # daily: play and win
        await page.evaluate(f'{J}.startDaily()'); await page.wait_for_timeout(400)
        await page.evaluate("document.querySelector('#jr-pop [data-a=go]').click()"); await page.wait_for_timeout(400)
        await page.evaluate("""async () => { const J = window.__msw.JOURNEY; const t = J._t; const G = () => J.state.G; t.openAt(G().B.start); await new Promise(r=>setTimeout(r,300));
          for (let k = 0; k < 400 && G() && !G().ended; k++){ const B = G().B; const i = B.onIdx.find(i => !B.cells[i].open && !B.cells[i].mine); if (i == null) break; t.openAt(i); await new Promise(r=>setTimeout(r,20)); } }""")
        await page.wait_for_timeout(6500); await shot('04_daily_result')
        pr = await page.evaluate("() => JSON.stringify(window.__msw.JOURNEY.state.PR.dly)")
        print('dly', pr)
        await page.evaluate("document.querySelector('#jr-pop [data-a=home]').click()"); await page.wait_for_timeout(1500); await shot('05_home_daily_done')
        print('ERRORS', errs[:10])
        await b.close()
asyncio.run(main())
