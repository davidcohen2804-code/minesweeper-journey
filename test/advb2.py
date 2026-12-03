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
        await p.evaluate("window.__msw.JOURNEY._t.advOpen()"); await p.wait_for_timeout(3800)
        async def shot(name):
            f = OUT + f'b2{W}_{name}.png'; await p.screenshot(path=f); shots.append((name, f))
        await shot('start')
        # book 2
        await p.tap('#ja-books [data-b="2"]'); await p.wait_for_timeout(300)
        vis = await p.evaluate("() => [!document.querySelector('#ja-skills1').hidden, !document.querySelector('#ja-skills2').hidden]")
        await p.evaluate(f"() => {{ const a = {A}, m = a.mons[0]; a.hero.x = m.x - 160; a.hero.y = m.y + 80; a.cam.x = a.hero.x; a.cam.y = a.hero.y; }}")
        await p.wait_for_timeout(300)
        for i in range(3): await p.tap('#ja-t0'); await p.wait_for_timeout(120)
        ch = await p.evaluate(f"() => [{A}.bch, {A}.beacons.length]")
        await p.wait_for_timeout(2300); await shot('beacons')
        await p.tap('#ja-t1'); await p.wait_for_timeout(600); await shot('charge')
        await p.wait_for_timeout(1500); await shot('barrage')
        await p.tap('#ja-t3'); await p.wait_for_timeout(450); await shot('cut')
        await p.wait_for_timeout(1300); await shot('rain')
        await p.wait_for_timeout(900); await shot('rain2')
        # boss: one kill away
        await p.evaluate(f"() => {{ const a = {A}; a.kills = a.need - 1; }}")
        await p.tap('#ja-books [data-b="1"]'); await p.wait_for_timeout(200)
        await p.evaluate(f"() => {{ const a = {A}; a.sk[0] = 0; const m = a.mons.find(o => !o.dead); a.hero.x = m.x - 200; a.hero.y = m.y; a.hero.ax = 1; a.hero.ay = 0; a.cam.x = a.hero.x; a.cam.y = a.hero.y; }}")
        await p.tap('#ja-sk0'); await p.wait_for_timeout(2600)
        st1 = await p.evaluate(f"() => {{ const a = {A}; return {{boss: !!a.boss, kills: a.kills, bar: document.querySelector('#ja-bname').textContent + ' ' + document.querySelector('#ja-bcount').textContent}} }}")
        await shot('boss')
        await p.wait_for_timeout(2600); await shot('boss_spawn')
        print('boss on screen', await p.evaluate(f"() => {{ const a = {A}, B = a.boss; if (!B) return null; return {{w: [Math.round(B.x), Math.round(B.y)], hero: [Math.round(a.hero.x), Math.round(a.hero.y)], scr: [Math.round(a.W / 2 + (B.x - a.cam.x) * a.z), Math.round(a.H * .64 + (B.y - a.cam.y) * a.z * .8)], r: Math.round(Math.hypot(B.x, B.y))}} }}"))
        await p.evaluate(f"() => {{ const a = {A}; if (a.boss) a.boss.hp = 300; a.sk[0] = 0; const B = a.boss; if (B){{ a.hero.x = B.x - 230; a.hero.y = B.y; a.hero.ax = 1; a.hero.ay = 0; }} }}")
        await p.tap('#ja-sk0'); await p.wait_for_timeout(1500); await shot('boss_dead')
        st2 = await p.evaluate(f"() => {{ const a = {A}; return {{boss: !!a.boss, stage: a.stage, need: a.need, minions: a.mons.filter(m => m.minion && !m.dead).length, bar: document.querySelector('#ja-bname').textContent + ' ' + document.querySelector('#ja-bcount').textContent}} }}")
        print('books visible', vis, 'beacon charges/placed', ch, 'boss', st1, 'after', st2)
        print('ERRORS', errs[:6]); await b.close()
asyncio.run(main())
ims = [Image.open(f) for n, f in shots]
t = [im.resize((im.width // 2, im.height // 2)) for im in ims]; w, h = t[0].size
cols = 4; rows = (len(t) + cols - 1) // cols
s = Image.new('RGB', (w * cols, h * rows), 'white')
for i, im in enumerate(t): s.paste(im, ((i % cols) * w, (i // cols) * h))
s.save(OUT + f'b2{W}.png'); print(OUT + f'b2{W}.png', s.size)
