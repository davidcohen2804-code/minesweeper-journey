import asyncio, sys
sys.path.insert(0, '/home/claude/minesweeper/test'); from nodaily import NODAILY
from playwright.async_api import async_playwright
OUT = '/home/claude/minesweeper/test/out/'
W, H = (int(v) for v in (sys.argv[1] if len(sys.argv) > 1 else '390x844').split('x'))
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True)
        await ctx.add_init_script(NODAILY)
        p = await ctx.new_page(); errs = []
        p.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        p.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
        await p.route('https://www.gstatic.com/**', lambda r: r.abort())
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_selector('#jld-tap:not([hidden])', timeout=15000)
        await p.tap('#jld-tap', force=True); await p.wait_for_timeout(1300)
        await p.screenshot(path=OUT + f'adv{W}_home.png')
        await p.tap('#jnav [data-t=friends]'); await p.wait_for_timeout(600)
        await p.screenshot(path=OUT + f'adv{W}_modes.png')
        await p.evaluate("document.querySelector('#jr-pop [data-a=adv]').click()"); await p.wait_for_timeout(2500)
        await p.screenshot(path=OUT + f'adv{W}_0.png')
        # fly by tapping on the map
        cdp = await ctx.new_cdp_session(p)
        async def touch(t, x, y):
            await cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y, 'id': 1}]})
        await touch('touchStart', W * .8, H * .3); await touch('touchEnd', 0, 0)
        await p.wait_for_timeout(500); await p.screenshot(path=OUT + f'adv{W}_1.png')
        await p.wait_for_timeout(1800); await p.screenshot(path=OUT + f'adv{W}_2.png')
        await p.tap('#ja-sk0'); await p.wait_for_timeout(250); await p.screenshot(path=OUT + f'adv{W}_cast.png')
        await p.tap('#ja-sk2'); await p.wait_for_timeout(500); await p.screenshot(path=OUT + f'adv{W}_cast2.png')
        await p.evaluate("() => { const A = window.__msw.JOURNEY._t.ADV(), m = A.mons[3]; A.hero.x = m.x - 230; A.hero.y = m.y + 40; A.cam.x = A.hero.x; A.cam.y = A.hero.y; }")
        await p.wait_for_timeout(1200); await p.screenshot(path=OUT + f'adv{W}_mons.png')
        await p.evaluate("() => { const A = window.__msw.JOURNEY._t.ADV(), m = A.mons[3]; A.hero.x = m.x - 120; A.hero.y = m.y + 10; }")
        await p.wait_for_timeout(1500); await p.screenshot(path=OUT + f'adv{W}_mons2.png')
        st = await p.evaluate("() => { const A = window.__msw.JOURNEY._t.ADV(); return {x: Math.round(A.hero.x), y: Math.round(A.hero.y), mons: A.mons.length, props: A.map.props.length} }")
        print(st)
        print('ERRORS', errs[:8])
        await b.close()
asyncio.run(main())
