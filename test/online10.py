import asyncio, sys, time
sys.path.insert(0, '/home/claude/minesweeper/test')
import online as O
from playwright.async_api import async_playwright
HEROES = ['ivy', 'volt', 'ronin', 'sakura', 'shade']
NAMES = ['Avi', 'Benny', 'Gal', 'Dana', 'Eli', 'Fay', 'Gil', 'Hila', 'Ido', 'Yael']
async def page_for(ctx, name, hero):
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    await pg.add_init_script(script='window.__fakeGoneMs = 9000;')
    await pg.add_init_script(path='/home/claude/minesweeper/test/fake_room.js')
    await pg.add_init_script(script=f"try{{localStorage.setItem('msj1', JSON.stringify({{u:1,s:{{}},b:{{}},inv:{{radar:2,light:1,bomb:1,shield:1}},coins:150,hero:'{hero}',signup:1}}))}}catch(e){{}}")
    await pg.goto(O.BASE + '#online'); await pg.wait_for_timeout(300)
    await pg.fill('#o-name', name); pg.errs = errs; pg.nm = name
    return pg
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pages = [await page_for(ctx, NAMES[k], HEROES[k % 5]) for k in range(int(sys.argv[1]) if len(sys.argv) > 1 else 10)]
        A = pages[0]
        await A.click('#o-create'); await A.wait_for_timeout(300); await A.click('#dlg-r .gbtn.gold'); await A.wait_for_timeout(700)
        code = (await O.st(A))['code']; print('room', code)
        for p in pages[1:]:
            await p.fill('#o-code', code); await p.click('#o-join'); await p.wait_for_timeout(400)
        ss = await O.wait_for(lambda ss: ss[0]['pl'] and len(ss[0]["pl"]) == len(pages), pages, 20, 'ten seated')
        print('players', ss[0]['pl'])
        await A.screenshot(path=O.OUT + 'o10_wait.png', full_page=True)
        await A.click('#w-size button:nth-child(3)'); await A.wait_for_timeout(300)
        await A.click('#w-start')
        ss = await O.wait_for(lambda ss: all(s['scr'] == 'turn' and s['mode'] == 'online' for s in ss), pages, 15, 'all in game')
        O.check(sorted(s['myIdx'] for s in ss) == list(range(len(pages))), 'ten distinct seats')
        await A.wait_for_timeout(1200)
        await A.screenshot(path=O.OUT + 'o10_turn.png')
        for k in range(4):
            mover = await O.one_move(pages, 'smart')
            await O.synced(pages, f'move {k}')
        # force a found-mine fight animation on A's screen for the screenshot
        await A.evaluate("() => { heroFight = null; }")
        await A.evaluate("() => { const g = __msw.T.game; }")
        mover = await O.one_move(pages, 'smart'); await A.wait_for_timeout(450)
        await A.screenshot(path=O.OUT + 'o10_fight.png')
        hv = await A.evaluate("() => [...document.querySelectorAll('#t-chips .av.hav')].length")
        print('hero avatars on A:', hv, 'fails', O.fails, 'errs', [e for p in pages for e in p.errs][:5])
        await b.close()
asyncio.run(main())
