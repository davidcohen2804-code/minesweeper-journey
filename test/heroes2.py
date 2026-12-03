import asyncio, sys
from playwright.async_api import async_playwright
OUT = '/home/claude/minesweeper/test/out'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=user-gesture-required'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.route('https://www.gstatic.com/**', lambda r: r.abort())
        await page.goto('http://localhost:8765/index.html')
        await page.wait_for_selector('#jld-tap:not([hidden])', timeout=15000)
        await page.tap('#jld-tap', force=True); await page.wait_for_timeout(1500)
        for k in range(5):
            await page.screenshot(path=f'{OUT}/o_{k}.png'); await page.tap('#jo-next'); await page.wait_for_timeout(1100)
        await page.tap('#jo-next'); await page.wait_for_timeout(900)   # Volt
        await page.tap('#jo-go', force=True); await page.wait_for_timeout(700)
        await page.fill('#ja-name', 'David'); await page.tap('#jr-pop [data-a=guest]'); await page.wait_for_timeout(1500)
        await page.evaluate("document.querySelector('#jr-pop [data-a=claim]') && document.querySelector('#jr-pop [data-a=claim]').click()"); await page.wait_for_timeout(1500)
        await page.evaluate("document.querySelector('#jr-pop').hidden = true")
        await page.tap('#jnav [data-t=hero]'); await page.wait_for_timeout(1200); await page.screenshot(path=f'{OUT}/o_bag.png')
        await page.evaluate("document.querySelector('#jr-pop').hidden = true")
        J = 'window.__msw.JOURNEY._t'
        await page.evaluate(f'{J}.startLevel(12)'); await page.wait_for_timeout(500)
        await page.evaluate("document.querySelector('#jr-pop [data-a=go]').click()"); await page.wait_for_timeout(600)
        await page.evaluate("() => { const J = window.__msw.JOURNEY, B = J.state.G.B; J._t.openAt(B.onIdx[Math.floor(B.onIdx.length/2)]); J.state.PR.inv.light = 3; J.state.PR.inv.bomb = 3; }"); await page.wait_for_timeout(900)
        await page.screenshot(path=f'{OUT}/o_game.png')
        await page.evaluate("() => { const J = window.__msw.JOURNEY, G = J.state.G, B = G.B; J._t.armBoost('light'); const i = B.onIdx.find(i => !B.cells[i].open && B.cells[i].y > 6); J._t.openAt(i); }")
        await page.wait_for_timeout(180); await page.screenshot(path=f'{OUT}/o_cast1.png')
        await page.wait_for_timeout(600); await page.screenshot(path=f'{OUT}/o_cast2.png')
        await page.evaluate("() => { const J = window.__msw.JOURNEY, G = J.state.G, B = G.B; J._t.armBoost('bomb'); const i = B.onIdx.find(i => !B.cells[i].open && B.cells[i].y > 2); J._t.openAt(i); }")
        await page.wait_for_timeout(330); await page.screenshot(path=f'{OUT}/o_cast3.png')
        print('ERRORS', errs[:8])
        await b.close()
asyncio.run(main())
