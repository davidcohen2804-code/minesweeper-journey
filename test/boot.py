import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    W,H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
    out = '/home/claude/minesweeper/test/out'
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=user-gesture-required'])
        ctx = await b.new_context(viewport={'width':W,'height':H}, device_scale_factor=3, is_mobile=True, has_touch=True)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        page.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
        await page.route('https://www.gstatic.com/**', lambda r: r.abort())
        await page.goto('http://localhost:8765/index.html')
        await page.wait_for_timeout(700); await page.screenshot(path=f'{out}/b{W}_0ident.png')
        await page.wait_for_timeout(900); await page.screenshot(path=f'{out}/b{W}_1ident2.png')
        await page.wait_for_timeout(1600); await page.screenshot(path=f'{out}/b{W}_2loading.png')
        await page.wait_for_selector('#jld-tap:not([hidden])', timeout=12000)
        await page.wait_for_timeout(400); await page.screenshot(path=f'{out}/b{W}_3ready.png')
        await page.tap('#jld-tap', force=True); await page.wait_for_timeout(1200)
        if await page.evaluate("!document.getElementById('jo').hidden"):
            await page.screenshot(path=f'{out}/b{W}_3b_onboard.png'); await page.tap('#jo-go', force=True); await page.wait_for_timeout(700)
            await page.fill('#ja-name', 'Tester'); await page.tap('#jr-pop [data-a=guest]'); await page.wait_for_timeout(1500)
        await page.screenshot(path=f'{out}/b{W}_4home.png')
        if await page.locator('#jr-pop [data-a=claim]').count(): await page.tap('#jr-pop [data-a=claim]'); await page.wait_for_timeout(1600)
        st = await page.evaluate("() => ({ac: window.__msw.JOURNEY && 1, music: !!document.querySelector('#jnav:not([hidden])')})")
        print('home', st)
        await page.tap('#jnav [data-t=map]'); await page.wait_for_timeout(900)
        await page.screenshot(path=f'{out}/b{W}_5map.png')
        await page.tap('#jnav [data-t=home]'); await page.wait_for_timeout(900)
        await page.tap('#jh-play', force=True); await page.wait_for_timeout(900)
        await page.screenshot(path=f'{out}/b{W}_6intro.png')
        print('ERRORS', errs[:8])
        await b.close()
asyncio.run(main())
