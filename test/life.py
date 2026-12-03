import asyncio, sys
from playwright.async_api import async_playwright
sys.path.insert(0, '/home/claude/minesweeper/test'); from nodaily import NODAILY
OUT = '/home/claude/minesweeper/test/out/'
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        await ctx.add_init_script(NODAILY)
        p = await ctx.new_page(); errs = []
        p.on('pageerror', lambda e: errs.append(str(e)))
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_selector('#jld-tap:not([hidden])', timeout=15000)
        await p.tap('#jld-tap', force=True); await p.wait_for_timeout(1500)
        # each hero, big, two moments apart: cloth must move, the body must not
        for hid in ['ivy', 'volt', 'ronin', 'sakura', 'shade']:
            await p.evaluate(f"() => {{ const J = window.__msw.JOURNEY; J.setHero('{hid}'); J._t.bagPopup('heroes'); }}")
            await p.wait_for_timeout(900)
            el = await p.query_selector('#jbag-cv')
            await el.screenshot(path=OUT + f'life_{hid}_a.png'); await p.wait_for_timeout(700); await el.screenshot(path=OUT + f'life_{hid}_b.png')
            await p.evaluate("document.querySelector('#jr-pop [data-a=x]').click()"); await p.wait_for_timeout(300)
        await p.screenshot(path=OUT + 'life_home.png')
        print('ERRORS', errs[:5])
        await b.close()
asyncio.run(main())
