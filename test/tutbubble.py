import asyncio, sys
sys.path.insert(0, '/home/claude/minesweeper/test')
from nodaily import NODAILY
from playwright.async_api import async_playwright
OUT = '/home/claude/minesweeper/test/out'
async def run(p, W, H, hero):
    ctx = await p.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True)
    await ctx.add_init_script(script=NODAILY)
    if hero: await ctx.add_init_script(script="try{const v=JSON.parse(localStorage.getItem('msj1'));v.hero='ivy';localStorage.setItem('msj1',JSON.stringify(v));}catch(e){}")
    page = await ctx.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    await page.route('https://www.gstatic.com/**', lambda r: r.abort())
    await page.goto('http://localhost:8765/index.html#journey'); await page.wait_for_timeout(1200)
    J = 'window.__msw.JOURNEY._t'
    await page.evaluate(f'{J}.startLevel(2)'); await page.wait_for_timeout(400)
    await page.evaluate("document.querySelector('#jr-pop [data-a=go]').click()"); await page.wait_for_timeout(700)
    await page.evaluate("() => { const J = window.__msw.JOURNEY, B = J.state.G.B; J._t.openAt(B.onIdx[Math.floor(B.onIdx.length/2)]); }"); await page.wait_for_timeout(900)
    await page.screenshot(path=f'{OUT}/tb{W}_{"hero" if hero else "nohero"}.png')
    r = await page.evaluate("() => { const m = document.querySelector('#jg-mascot'), cv = document.querySelector('#jg-cv'); const mr = m.getBoundingClientRect(); return {cls: m.className, hidden: m.hidden, mb: Math.round(mr.bottom), mt: Math.round(mr.top), stage: window.__msw.JOURNEY.state.G.stage}; }")
    print(W, H, 'hero' if hero else 'nohero', r, errs[:3])
    await ctx.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for W, H in [(390, 844), (375, 667)]:
            for hero in (True, False): await run(b, W, H, hero)
        await b.close()
asyncio.run(main())
