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
        p.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
        await p.route('https://www.gstatic.com/**', lambda r: r.abort())
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_selector('#jld-tap:not([hidden])', timeout=15000)
        await p.tap('#jld-tap', force=True); await p.wait_for_timeout(1300)
        await p.evaluate("window.__msw.JOURNEY._t.advOpen()"); await p.wait_for_timeout(3600)
        cdp = await ctx.new_cdp_session(p)
        async def touch(t, x, y, i=1):
            await cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if t == 'touchEnd' else [{'x': x, 'y': y, 'id': i}]})
        async def shot(name):
            f = OUT + f'sk{W}_{name}.png'; await p.screenshot(path=f); shots.append((name, f))
        async def fly(dx, dy, ms):
            x0, y0 = W / 2, H * .64
            await touch('touchStart', x0 + dx * 4, y0 + dy * 4); await p.wait_for_timeout(40); await touch('touchEnd', 0, 0)
            await p.wait_for_timeout(ms)
        # the 5 views: fly up (back), down (face), right (side), up-right, down-left
        for nm, dx, dy in [('up', 0, -50), ('down', 0, 50), ('right', 50, 0), ('upright', 36, -36), ('downleft', -36, 36)]:
            await fly(dx, dy, 300); await shot('v_' + nm); await p.wait_for_timeout(500)
        # go next to a monster pack
        await p.evaluate("""() => { const A = window.__msw.JOURNEY._t.ADV(); const m = A.mons[0]; A.hero.x = m.x - 170; A.hero.y = m.y + 10; A.cam.x = A.hero.x; A.cam.y = A.hero.y; A.hero.ax = 1; A.hero.ay = 0;
          A.mons.forEach(o => { if (Math.hypot(o.x - m.x, o.y - m.y) < 260) { o.seen = A.t; } }); }""")
        await p.wait_for_timeout(500)
        await p.tap('#ja-sk0'); await p.wait_for_timeout(350); await shot('s1a'); await p.wait_for_timeout(500); await shot('s1b'); await p.wait_for_timeout(900); await shot('s1c')
        bb = await p.locator('#ja-sk1').bounding_box(); cx, cy = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
        await touch('touchStart', cx, cy, 2); await p.wait_for_timeout(80); await touch('touchEnd', 0, 0, 2); await p.wait_for_timeout(160); await shot('s2tap')
        await p.wait_for_timeout(700)
        await touch('touchStart', cx, cy, 2); await p.wait_for_timeout(600); await shot('s2charge'); await p.wait_for_timeout(800); await shot('s2full')
        await touch('touchEnd', 0, 0, 2); await p.wait_for_timeout(180); await shot('s2fly'); await p.wait_for_timeout(700); await shot('s2boom')
        await p.evaluate("""() => { const A = window.__msw.JOURNEY._t.ADV(); const m = A.mons.find(o => !o.dead && o.sp === 'mush') || A.mons[5]; A.hero.x = m.x - 200; A.hero.y = m.y + 60; A.cam.x = A.hero.x; A.cam.y = A.hero.y; A.hero.ax = 0; A.hero.ay = 1; }""")
        await p.wait_for_timeout(400)
        await p.tap('#ja-sk2'); await p.wait_for_timeout(450); await shot('s3a'); await p.wait_for_timeout(500); await shot('s3b'); await p.wait_for_timeout(1300); await shot('s3c')
        st = await p.evaluate("() => { const A = window.__msw.JOURNEY._t.ADV(); return {dead: A.mons.filter(m => m.dead).length, hurt: A.mons.filter(m => m.hp < 140).length, n: A.mons.length, cd: A.sk.map(v => +v.toFixed(2))} }")
        print(st); print('ERRORS', errs[:8])
        await b.close()
asyncio.run(main())
# contact sheets
ims = [(n, Image.open(f)) for n, f in shots]
def sheet(items, name, cols=4, crop=None):
    t = []
    for n, im in items:
        if crop: im = im.crop(crop)
        t.append(im.resize((im.width // 2, im.height // 2)))
    w, h = t[0].size; rows = (len(t) + cols - 1) // cols
    s = Image.new('RGB', (w * cols, h * rows), 'white')
    for i, im in enumerate(t): s.paste(im, ((i % cols) * w, (i // cols) * h))
    s.save(OUT + name); print(OUT + name, s.size)
# views: crop the middle of the screen
cw, ch = W * 2, H * 2
sheet(ims[:5], f'sk{W}_views.png', 5, (cw // 2 - 260, int(ch * .64) - 360, cw // 2 + 260, int(ch * .64) + 160))
sheet(ims[5:], f'sk{W}_skills.png', 4)
