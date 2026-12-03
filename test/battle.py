import asyncio, sys
from playwright.async_api import async_playwright
sys.path.insert(0, '/home/claude/minesweeper/test'); from nodaily import NODAILY
OUT = '/home/claude/minesweeper/test/out'
W = [(360, 740), (390, 844)] if len(sys.argv) < 2 else [tuple(map(int, sys.argv[1].split('x')))]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=user-gesture-required'])
        for (w, h) in W:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True)
            await ctx.add_init_script(NODAILY.replace("v.hero = 'ivy'", "v.hero = 'volt'").replace("v.u = 1", "v.u = 30") + "; try { const v = JSON.parse(localStorage.getItem('msj1')); v.u = Math.max(v.u, 30); localStorage.setItem('msj1', JSON.stringify(v)); } catch (e) {}")
            page = await ctx.new_page(); errs = []
            page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
            await page.route('https://www.gstatic.com/**', lambda r: r.abort())
            await page.goto('http://localhost:8765/index.html')
            await page.wait_for_selector('#jld-tap:not([hidden])', timeout=15000)
            await page.tap('#jld-tap', force=True); await page.wait_for_timeout(1600)
            await page.screenshot(path=f'{OUT}/b{w}_home.png')
            J = 'window.__msw.JOURNEY._t'
            # tutorial level: coach band
            await page.evaluate(f'{J}.startLevel(1)'); await page.wait_for_timeout(500)
            await page.evaluate("document.querySelector('#jr-pop [data-a=go]').click()"); await page.wait_for_timeout(1400)
            await page.screenshot(path=f'{OUT}/b{w}_tut.png')
            # bigger level
            await page.evaluate(f'{J}.startLevel(14)'); await page.wait_for_timeout(500)
            await page.evaluate("document.querySelector('#jr-pop [data-a=go]').click()"); await page.wait_for_timeout(600)
            await page.evaluate("() => { const J = window.__msw.JOURNEY, B = J._t.G().B; J._t.openAt(B.onIdx[Math.floor(B.onIdx.length/2)]); }"); await page.wait_for_timeout(1200)
            await page.screenshot(path=f'{OUT}/b{w}_game.png')
            await page.evaluate(f'{J}.heroAttack(2)'); await page.wait_for_timeout(420)
            await page.screenshot(path=f'{OUT}/b{w}_special.png')
            await page.wait_for_timeout(1500)
            for hero in ['ivy', 'volt', 'ronin', 'sakura', 'shade'] if w == W[-1][0] else ['volt']:
                await page.evaluate(f"() => {{ const J = window.__msw.JOURNEY; J.state.PR.hero = '{hero}'; J._t.G().ultT = -99; }}")
                await page.wait_for_timeout(400)
                await page.evaluate(f'{J}.heroAttack(3)')
                for k, ms in enumerate([350, 950, 350, 300, 350]):
                    await page.wait_for_timeout(ms); await page.screenshot(path=f'{OUT}/b{w}_u_{hero}{k}.png')
                await page.wait_for_timeout(900)
            await page.tap('#jg-home'); await page.wait_for_timeout(600); await page.screenshot(path=f'{OUT}/b{w}_homeask.png')
            await page.evaluate("document.querySelector('#jr-pop [data-a=res]').click()"); await page.wait_for_timeout(300)
            await page.tap('#jg-pause'); await page.wait_for_timeout(600); await page.screenshot(path=f'{OUT}/b{w}_pause.png')
            await page.evaluate("document.querySelector('#jr-pop [data-a=hero]').click()"); await page.wait_for_timeout(900); await page.screenshot(path=f'{OUT}/b{w}_bag.png')
            await page.evaluate("document.querySelector('#jr-pop [data-hero=sakura]').click()"); await page.wait_for_timeout(900)
            await page.evaluate("document.querySelector('#jr-pop [data-a=x]').click()"); await page.wait_for_timeout(700); await page.screenshot(path=f'{OUT}/b{w}_swapped.png')
            await page.tap('#jg-home'); await page.wait_for_timeout(500)
            await page.evaluate("document.querySelector('#jr-pop [data-a=home]').click()"); await page.wait_for_timeout(1200); await page.screenshot(path=f'{OUT}/b{w}_backhome.png')
            print(w, 'ERRORS', errs[:8])
            await ctx.close()
        await b.close()
asyncio.run(main())
