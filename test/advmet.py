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
            f = OUT + f'met{W}_{name}.png'; await p.screenshot(path=f); shots.append((name, f))
        # joystick: hold bottom-left and push up-right
        jb = await p.locator('#ja-joy').bounding_box(); jx, jy = jb['x'] + jb['width'] / 2, jb['y'] + jb['height'] / 2
        await touch('touchStart', jx, jy)
        for i in range(1, 6): await touch('touchMove', jx + i * 7, jy - i * 7); await p.wait_for_timeout(20)
        await p.wait_for_timeout(900); await shot('joy')
        pos1 = await p.evaluate("() => { const A = window.__msw.JOURNEY._t.ADV(); return [Math.round(A.hero.x), Math.round(A.hero.y), A.joy.on] }")
        await touch('touchEnd', 0, 0); await p.wait_for_timeout(200)
        # next to a monster pack
        await p.evaluate("""() => { const A = window.__msw.JOURNEY._t.ADV(); const m = A.mons[0]; A.hero.x = m.x - 260; A.hero.y = m.y + 140; A.cam.x = A.hero.x; A.cam.y = A.hero.y; A.hero.ax = 1; A.hero.ay = 0; }""")
        await p.wait_for_timeout(500)
        mon = await p.evaluate("""() => { const A = window.__msw.JOURNEY._t.ADV(), m = A.mons[0], z = A.z; return [A.W / 2 + (m.x - A.cam.x) * z, A.H * .64 + (m.y - A.cam.y) * z * .8]; }""")
        await p.tap('#ja-sk3'); await p.wait_for_timeout(450); await shot('aim')
        ts = await p.evaluate("() => +window.__msw.JOURNEY._t.ADV().ts.toFixed(2)")
        await touch('touchStart', W * .3, H * .3); await p.wait_for_timeout(120)
        for i in range(1, 6): await touch('touchMove', W * .3 + (mon[0] - W * .3) * i / 5, H * .3 + (mon[1] - H * .3) * i / 5); await p.wait_for_timeout(30)
        await p.wait_for_timeout(200); await shot('aim2')
        await p.evaluate("() => { window.__msw.JOURNEY._t.ADV().tm = .2; }")
        await touch('touchEnd', 0, 0); await p.wait_for_timeout(900); await shot('fall')
        await p.wait_for_timeout(1250); await shot('boom')
        await p.wait_for_timeout(900); await shot('boom2')
        await p.evaluate("() => { window.__msw.JOURNEY._t.ADV().tm = 1; }")
        await p.wait_for_timeout(500); await shot('field1'); await p.wait_for_timeout(900); await shot('field2')
        st = await p.evaluate("() => { const A = window.__msw.JOURNEY._t.ADV(); return {cd: A.sk.map(v => +v.toFixed(1)), fields: A.fields.length, dead: A.mons.filter(m => m.dead).length, aim: !!A.aim} }")
        # cancel: tap the button twice
        await p.evaluate("() => { const A = window.__msw.JOURNEY._t.ADV(); A.sk[3] = 0; }")
        await p.tap('#ja-sk3'); await p.wait_for_timeout(150); a1 = await p.evaluate("() => !!window.__msw.JOURNEY._t.ADV().aim")
        await p.tap('#ja-sk3'); await p.wait_for_timeout(150); a2 = await p.evaluate("() => !!window.__msw.JOURNEY._t.ADV().aim")
        print('joystick moved to', pos1, 'slow', ts, st, 'cancel', a1, a2)
        print('ERRORS', errs[:6]); await b.close()
asyncio.run(main())
ims = [Image.open(f) for n, f in shots]
t = [im.resize((im.width // 2, im.height // 2)) for im in ims]; w, h = t[0].size
s = Image.new('RGB', (w * 4, h * 2), 'white')
for i, im in enumerate(t): s.paste(im, ((i % 4) * w, (i // 4) * h))
s.save(OUT + f'met{W}.png'); print(OUT + f'met{W}.png', s.size)
