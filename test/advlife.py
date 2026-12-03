import asyncio, sys
sys.path.insert(0, '/home/claude/minesweeper/test'); from nodaily import NODAILY
from playwright.async_api import async_playwright
from PIL import Image
OUT = '/home/claude/minesweeper/test/out/'
W, H = (int(v) for v in (sys.argv[1] if len(sys.argv) > 1 else '390x844').split('x'))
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
        await p.evaluate("window.__msw.JOURNEY._t.advOpen()"); await p.wait_for_timeout(6000)
        async def shot(name):
            f = OUT + f'life{W}_{name}.png'; await p.screenshot(path=f); shots.append((name, f))
        await shot('idle')
        # walk to a pack, lightning circle at quarter speed
        await p.evaluate(f"() => {{ const a = {A}, m = a.mons[2]; a.hero.x = m.x - 220; a.hero.y = m.y + 40; a.cam.x = a.hero.x; a.cam.y = a.hero.y; a.hero.ax = 1; a.hero.ay = 0; }}")
        await p.wait_for_timeout(500)
        await p.evaluate(f"() => {{ {A}.tm = .3; }}"); await p.tap('#ja-sk0'); await p.wait_for_timeout(1300); await shot('storm')
        await p.evaluate(f"() => {{ {A}.tm = 1; }}"); await p.wait_for_timeout(1800); await shot('after_storm')
        # meteor on the next pack, slowed to catch flying monsters
        await p.evaluate(f"() => {{ const a = {A}, m = a.mons.find(o => !o.dead && o.sp === 'mush') || a.mons[5]; a.hero.x = m.x - 260; a.hero.y = m.y + 150; a.cam.x = a.hero.x; a.cam.y = a.hero.y; a.sk[3] = 0; window.__mt = [m.x, m.y]; }}")
        await p.wait_for_timeout(500)
        await p.tap('#ja-sk3'); await p.wait_for_timeout(300)
        mt = await p.evaluate(f"() => {{ const a = {A}; return [a.W / 2 + (window.__mt[0] - a.cam.x) * a.z, a.H * .64 + (window.__mt[1] - a.cam.y) * a.z * .8]; }}")
        cdp = await ctx.new_cdp_session(p)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': mt[0], 'y': mt[1], 'id': 1}]}); await p.wait_for_timeout(80)
        await p.evaluate(f"() => {{ {A}.tm = .25; }}")
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        await p.wait_for_timeout(2600); await shot('meteor_hit')
        await p.wait_for_timeout(900); await shot('meteor_fly')
        await p.evaluate(f"() => {{ {A}.tm = 1; }}"); await p.wait_for_timeout(2500); await shot('after_meteor')
        # book 2: beacons + ult rain at half speed
        await p.tap('#ja-books [data-b="2"]'); await p.wait_for_timeout(200)
        await p.tap('#ja-t0'); await p.wait_for_timeout(2400); await shot('beacon')
        await p.tap('#ja-t3'); await p.wait_for_timeout(1300); await p.evaluate(f"() => {{ {A}.tm = .4; }}"); await p.wait_for_timeout(900); await shot('rain')
        await p.evaluate(f"() => {{ {A}.tm = 1; }}"); await p.wait_for_timeout(2600); await shot('after_rain')
        st = await p.evaluate(f"() => {{ const a = {A}; return {{parts: a.parts.length, rest: a.parts.filter(q => q.rest).length, decals: a.decals.length, flies: a.flies.length}} }}")
        print(st); print('ERRORS', errs[:6]); await b.close()
asyncio.run(main())
ims = [Image.open(f) for n, f in shots]
t = [im.resize((im.width // 2, im.height // 2)) for im in ims]; w, h = t[0].size
cols = 5; rows = (len(t) + cols - 1) // cols
s = Image.new('RGB', (w * cols, h * rows), 'white')
for i, im in enumerate(t): s.paste(im, ((i % cols) * w, (i // cols) * h))
s.save(OUT + f'life{W}.png'); print(OUT + f'life{W}.png', s.size)
