import asyncio, sys
sys.path.insert(0, '/home/claude/minesweeper/test'); from nodaily import NODAILY
from playwright.async_api import async_playwright
from PIL import Image
OUT = '/home/claude/minesweeper/test/out/'
W, H = (int(v) for v in (sys.argv[1] if len(sys.argv) > 1 else '390x844').split('x'))
shots = []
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
        await p.evaluate("window.__msw.JOURNEY._t.advOpen()"); await p.wait_for_timeout(3600)
        cdp = await ctx.new_cdp_session(p)
        async def touch(t, x, y, i=1):
            await cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y, 'id': i}]})
        async def shot(name):
            f = OUT + f'spin{W}_{name}.png'; await p.screenshot(path=f); shots.append((name, f))
        await p.evaluate("""() => { const A = window.__msw.JOURNEY._t.ADV(); const m = A.mons[0]; A.hero.x = m.x - 150; A.hero.y = m.y + 120; A.cam.x = A.hero.x; A.cam.y = A.hero.y; A.hero.ax = 1; A.hero.ay = 0; }""")
        await p.wait_for_timeout(500)
        bb = await p.locator('#ja-sk0').bounding_box(); cx, cy = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
        # a short tap still casts the lightning circle
        await touch('touchStart', cx, cy, 2); await p.wait_for_timeout(90); await touch('touchEnd', 0, 0, 2); await p.wait_for_timeout(250)
        tap = await p.evaluate("() => { const A = window.__msw.JOURNEY._t.ADV(); return {storms: A.storms.length, spin: !!A.spin, cd: +A.sk[0].toFixed(1)} }")
        await p.evaluate("() => { const A = window.__msw.JOURNEY._t.ADV(); A.sk[0] = 0; A.storms.length = 0; A.strikes.length = 0; A.tm = .25; }")
        await p.wait_for_timeout(200)
        # hold: the ring fills, then she spins
        await touch('touchStart', cx, cy, 2); await p.wait_for_timeout(700); await shot('hold')
        for i, ms in enumerate([500, 700, 700, 800, 900]):
            await p.wait_for_timeout(ms); await shot(f's{i}')
        await touch('touchEnd', 0, 0, 2)
        st = await p.evaluate("() => { const A = window.__msw.JOURNEY._t.ADV(); return {spin: !!A.spin, cd: +A.sk[0].toFixed(1), hurt: A.mons.filter(m => m.hp < 140 || m.dead).length} }")
        print('tap', tap, 'after hold', st); print('ERRORS', errs[:6]); await b.close()
asyncio.run(main())
ims = [Image.open(f) for n, f in shots]
cw, ch = ims[0].size
cr = [im.crop((0, int(ch * .3), cw, int(ch * .9))).resize((cw // 2, int(ch * .6) // 2)) for im in ims]
w, h = cr[0].size; s = Image.new('RGB', (w * 3, h * 2), 'white')
for i, im in enumerate(cr): s.paste(im, ((i % 3) * w, (i // 3) * h))
s.save(OUT + f'spin{W}.png'); print(OUT + f'spin{W}.png', s.size)
