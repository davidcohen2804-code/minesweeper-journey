import asyncio, sys
sys.path.insert(0, '/home/claude/minesweeper/test')
from nodaily import NODAILY
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        await ctx.add_init_script(script=NODAILY)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.route('https://www.gstatic.com/**', lambda r: r.abort())
        await page.goto('http://localhost:8765/index.html#journey'); await page.wait_for_timeout(1200)
        J = 'window.__msw.JOURNEY'
        await page.evaluate(f'{J}._t.startLevel(4)'); await page.wait_for_timeout(400)
        await page.evaluate("document.querySelector('#jr-pop [data-a=go]').click()"); await page.wait_for_timeout(300)
        # open the first tile, flag every mine plus ONE safe tile, then open all other safe tiles
        r = await page.evaluate("""async () => { const J = window.__msw.JOURNEY, t = J._t, G = () => J.state.G;
          const B = G().B; t.openAt(B.onIdx[Math.floor(B.onIdx.length / 2)]); await new Promise(r => setTimeout(r, 300));
          const mines = B.onIdx.filter(i => B.cells[i].mine), safe = B.onIdx.filter(i => !B.cells[i].mine && !B.cells[i].open && !B.cells[i].lock);
          const wrong = safe[safe.length - 1];
          for (const i of mines.slice(1)) t.flag(i);   // one mine left unflagged...
          t.flag(wrong);                                 // ...and one wrong flag instead
          for (const i of safe) if (i !== wrong){ const c = B.cells[i]; while (c.ice) t.openAt(i); if (!c.open) t.openAt(i); await new Promise(r => setTimeout(r, 15)); }
          return {flags: document.querySelector('#jg-flags').textContent, wrong, opened: B.cells[wrong].open}; }""")
        print('before', r)
        await page.wait_for_timeout(2500)
        st = await page.evaluate(f"() => {{ const G = {J}.state.G; return G ? {{ended: G.ended, wrongOpen: G.B.cells[{r['wrong']}].open}} : 'popup'; }}")
        print('after', st)
        await page.wait_for_timeout(4500)
        print('popup', await page.evaluate("() => !document.querySelector('#jr-pop').hidden && document.querySelector('#jr-pop .rib').textContent"))
        print('ERR', errs[:5]); await b.close()
asyncio.run(main())
