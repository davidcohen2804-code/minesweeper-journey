import asyncio, sys
from playwright.async_api import async_playwright
OUT = '/home/claude/minesweeper/test/out/'
NAMES = ['Avi', 'Benny', 'Gal', 'Dana', 'Eli', 'Noa', 'Omer', 'Tal', 'Yael', 'Ron']
HS = ['volt', 'sakura', 'ronin', 'ivy', 'shade']
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for (w, h) in [(390, 844), (360, 740)]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True)
            p = await ctx.new_page(); errs = []
            p.on('pageerror', lambda e: errs.append(str(e)))
            await p.goto('http://localhost:8765/index.html#turns'); await p.wait_for_timeout(900)
            for N in ([2, 3, 4, 5, 6, 7, 8, 10] if w == 390 else [2, 5, 10]):
                await p.evaluate(f"""() => {{ const m = __msw, pl = []; for (let k = 0; k < {N}; k++) pl.push({{name: {NAMES!r}[k], col: k, hero: {HS!r}[k % 5]}});
                  m.tStart(new m.TurnGame({{seed: 7, w: 9, h: 11, n: 18, players: pl, s0: 0}}), {{mode: 'local', tl: 30, myIdx: -1, gid: 'x' + {N}, applied: ''}}); }}""")
                await p.wait_for_timeout(1200)
                await p.screenshot(path=OUT + f'ar{w}_{N}.png', clip={'x': 0, 'y': 0, 'width': w, 'height': 330})
            print(w, 'errors', errs[:4])
            await ctx.close()
        await b.close()
asyncio.run(main())
