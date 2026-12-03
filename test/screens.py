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
        page.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' and '404' not in m.text and 'ERR_FAILED' not in m.text else None)
        await page.route('https://www.gstatic.com/**', lambda r: r.abort())
        await page.goto('http://localhost:8765/index.html')
        await page.wait_for_selector('#jld-tap:not([hidden])', timeout=15000)
        await page.tap('#jld-tap', force=True); await page.wait_for_timeout(1700)
        shot = lambda n: page.screenshot(path=f'{OUT}/s{W}_{n}.png')
        await shot('01_drew')
        await page.tap('#jr-pop [data-a=claim]'); await page.wait_for_timeout(1800); await shot('02_home_after')
        J = 'window.__msw.JOURNEY._t'
        for n, js in [('03_shop', f'{J}.shopPopup()'), ('04_daily', f'{J}.dailyPopup()'), ('05_board', f'{J}.boardPopup()'), ('06_acct', f'{J}.accountPopup()'), ('07_install', f'{J}.installPopup()')]:
            await page.evaluate(js); await page.wait_for_timeout(700); await shot(n)
        await page.evaluate("document.querySelector('#jr-pop').hidden = true")
        await page.tap('#jh-set'); await page.wait_for_timeout(600); await shot('08_settings')
        await page.evaluate("document.querySelector('#jr-pop').hidden = true")
        await page.tap('#jnav [data-t=map]'); await page.wait_for_timeout(900); await shot('09_map')
        await page.evaluate(f'{J}.startLevel(26)'); await page.wait_for_timeout(700); await shot('10_intro_lock')
        await page.tap('#jr-pop [data-a=go]'); await page.wait_for_timeout(700)
        st = await page.evaluate("() => { const s = window.__msw.JOURNEY.state; const B = s.G.B; const i = B.onIdx.find(i => !B.cells[i].lock && !B.cells[i].ice && B.onIdx.length); return i; }")
        await page.evaluate(f'{J}.openAt({st})'); await page.wait_for_timeout(1200); await shot('11_game_lock')
        await page.evaluate(f'{J}.startDaily()'); await page.wait_for_timeout(700); await shot('12_daily_intro')
        await page.tap('#jr-pop [data-a=go]'); await page.wait_for_timeout(900); await shot('13_daily_start')
        print('ERRORS', errs[:10])
        await b.close()
asyncio.run(main())
