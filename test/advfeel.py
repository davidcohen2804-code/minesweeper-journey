import asyncio, sys
sys.path.insert(0, '/home/claude/minesweeper/test'); from nodaily import NODAILY
from playwright.async_api import async_playwright
from PIL import Image
OUT = '/home/claude/minesweeper/test/out/'
W, H = 390, 844
shots = []
A = "window.__msw.JOURNEY._t.ADV()"
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True)
        await ctx.add_init_script(NODAILY)
        p = await ctx.new_page(); errs = []
        p.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        p.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        await p.route('https://www.gstatic.com/**', lambda r: r.abort())
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_selector('#jld-tap:not([hidden])', timeout=15000)
        await p.tap('#jld-tap', force=True); await p.wait_for_timeout(1300)
        await p.evaluate("window.__msw.JOURNEY._t.advOpen()"); await p.wait_for_timeout(4500)
        cdp = await ctx.new_cdp_session(p)
        async def touch(t, x, y, i=2): await cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y, 'id': i}]})
        async def shot(name):
            f = OUT + f'feel_{name}.png'; await p.screenshot(path=f); shots.append((name, f))
        async def near(i):
            await p.evaluate(f"() => {{ const a = {A}, m = a.mons.filter(o => !o.dead)[{i}]; a.hero.x = m.x - 230; a.hero.y = m.y + 30; a.cam.x = a.hero.x; a.cam.y = a.hero.y; a.hero.ax = 1; a.hero.ay = 0; a.sk = [0, 0, 0, 0]; }}")
            await p.wait_for_timeout(300)
        # lightning circle: the circle draws itself, then the finale bolt
        await near(0); await p.evaluate(f"() => {{ {A}.tm = .3; }}")
        await p.tap('#ja-sk0'); await p.wait_for_timeout(250); await shot('storm_open')
        await p.wait_for_timeout(4700); await shot('storm_final')
        await p.evaluate(f"() => {{ {A}.tm = 1; }}"); await p.wait_for_timeout(1200)
        # orb: charging pulls energy in; release kicks back
        await near(3); bb = await p.locator('#ja-sk1').bounding_box(); cx, cy = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
        await touch('touchStart', cx, cy); await p.wait_for_timeout(700); await shot('orb_charge'); await p.wait_for_timeout(700); await shot('orb_full')
        await p.evaluate(f"() => {{ {A}.tm = .25; }}"); await touch('touchEnd', 0, 0); await p.wait_for_timeout(180); await shot('orb_release')
        await p.evaluate(f"() => {{ {A}.tm = 1; }}"); await p.wait_for_timeout(1500)
        # spin start
        await near(6); bb = await p.locator('#ja-sk0').bounding_box(); cx, cy = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
        await touch('touchStart', cx, cy); await p.wait_for_timeout(220); await shot('spin_hold')
        await p.evaluate(f"() => {{ {A}.tm = .3; }}"); await p.wait_for_timeout(420); await shot('spin_start'); await touch('touchEnd', 0, 0)
        await p.evaluate(f"() => {{ {A}.tm = 1; }}"); await p.wait_for_timeout(2000); await shot('buttons_cd')
        # book 2: beacon drop, ult finale
        await p.tap('#ja-books [data-b="2"]'); await near(9)
        await p.evaluate(f"() => {{ {A}.tm = .3; }}"); await p.tap('#ja-t0'); await p.wait_for_timeout(650); await shot('beacon_drop')
        await p.evaluate(f"() => {{ {A}.tm = 1; }}"); await p.tap('#ja-t3'); await p.wait_for_timeout(1000 + 46 * 55 + 300)
        await p.evaluate(f"() => {{ {A}.tm = .3; }}"); await p.wait_for_timeout(900); await shot('ult_final'); await p.wait_for_timeout(700); await shot('ult_final2')
        st = await p.evaluate(f"() => {{ const a = {A}; return {{zp: +a.zp.toFixed(3), trauma: +a.trauma.toFixed(2), cdn: [...document.querySelectorAll('.ja-cdn')].map(n => n.textContent).join(',')}} }}")
        print(st); print('ERRORS', errs[:6]); await b.close()
asyncio.run(main())
ims = [Image.open(f) for n, f in shots]
cr = [im.crop((0, 300, 780, 1688)).resize((390, 694)) for im in ims]
w, h = cr[0].size; cols = 4; rows = (len(cr) + cols - 1) // cols
s = Image.new('RGB', (w * cols, h * rows), 'white')
for i, im in enumerate(cr): s.paste(im, ((i % cols) * w, (i // cols) * h))
s.save(OUT + 'feel.png'); print(OUT + 'feel.png', s.size, [n for n, f in shots])
