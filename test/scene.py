import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    W,H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
    out = '/home/claude/minesweeper/test/out'
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=user-gesture-required'])
        ctx = await b.new_context(viewport={'width':W,'height':H}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        page.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
        await page.route('https://www.gstatic.com/**', lambda r: r.abort())
        await page.goto('http://localhost:8765/index.html')
        await page.wait_for_selector('#jld-tap:not([hidden])', timeout=15000)
        for k in range(3):
            await page.wait_for_timeout(450); await page.screenshot(path=f'{out}/sc{W}_t{k}.png')
        await page.tap('#jld-tap', force=True); await page.wait_for_timeout(1600)
        await page.screenshot(path=f'{out}/sc{W}_home_pop.png')
        await page.evaluate("() => { document.querySelector('#jr-pop').hidden = true; }")
        await page.wait_for_timeout(500); await page.screenshot(path=f'{out}/sc{W}_home.png')
        print('ERRORS', errs[:8])
        await b.close()
asyncio.run(main())
