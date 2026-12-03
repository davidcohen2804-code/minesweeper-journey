import asyncio, sys
sys.path.insert(0, '/home/claude/minesweeper/test'); from nodaily import NODAILY
from playwright.async_api import async_playwright
from PIL import Image
OUT = '/home/claude/minesweeper/test/out/'
W, H = 390, 844
TAG = sys.argv[1] if len(sys.argv) > 1 else 'now'
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True)
        await ctx.add_init_script(NODAILY)
        p = await ctx.new_page(); errs = []
        p.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await p.route('https://www.gstatic.com/**', lambda r: r.abort())
        await p.goto('http://localhost:8765/index.html'); await p.wait_for_selector('#jld-tap:not([hidden])', timeout=15000)
        await p.tap('#jld-tap', force=True); await p.wait_for_timeout(1300)
        await p.evaluate("window.__msw.JOURNEY._t.advOpen()"); await p.wait_for_timeout(3600)
        await p.evaluate("""() => { const A = window.__msw.JOURNEY._t.ADV(); const m = A.mons[0]; A.hero.x = m.x - 220; A.hero.y = m.y + 30; A.cam.x = A.hero.x; A.cam.y = A.hero.y; A.hero.ax = 1; A.hero.ay = 0; }""")
        await p.wait_for_timeout(400)
        await p.tap('#ja-sk0'); shots = []
        for i, ms in enumerate([160, 140, 150, 170, 160, 180]):
            await p.wait_for_timeout(ms); f = OUT + f'bolt_{TAG}{i}.png'; await p.screenshot(path=f); shots.append(f)
        print('ERRORS', errs[:5]); await b.close()
        ims = [Image.open(f).crop((W - 120, int(H * 2 * .64) - 560, W + 560, int(H * 2 * .64) + 160)) for f in shots]
        w, h = ims[0].size; s = Image.new('RGB', (w * 3, h * 2), 'white')
        for i, im in enumerate(ims): s.paste(im, ((i % 3) * w, (i // 3) * h))
        s = s.resize((s.width * 2 // 3, s.height * 2 // 3)); s.save(OUT + f'bolt_{TAG}.png'); print(OUT + f'bolt_{TAG}.png', s.size)
asyncio.run(main())
