import asyncio, sys, time
sys.path.insert(0, '/home/claude/minesweeper/test')
from online import page_for, st, wait_for, one_move, synced, check, fails, OUT
from playwright.async_api import async_playwright
N = int(sys.argv[1]) if len(sys.argv) > 1 else 2
NAMES = ['Avi', 'Benny', 'Gal', 'Dana', 'Eli', 'Noa', 'Omer', 'Tal', 'Yael', 'Ron']
HEROES = ['volt', 'sakura', 'ronin', 'ivy', 'shade']
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pages = []
        for k in range(N):
            p = await page_for(ctx, NAMES[k]); pages.append(p)
            await p.wait_for_timeout(300)
            await p.click(f'#o-hero [data-h={HEROES[k % 5]}]')
        A = pages[0]
        await A.wait_for_timeout(500); await A.screenshot(path=OUT + f'ov{N}_lobby.png')
        await A.click('#o-create'); await A.wait_for_timeout(400)
        await A.fill('#dlg-rn', 'Friday Night Mines'); await A.screenshot(path=OUT + f'ov{N}_create.png')
        await A.click('#dlg-r .gbtn.gold'); await A.wait_for_timeout(700)
        code = (await st(A))['code']
        for p in pages[1:]:
            await p.wait_for_selector('#o-list .room button', timeout=6000)
            if p is pages[1]: await p.screenshot(path=OUT + f'ov{N}_list.png')
            await p.click('#o-list .room button'); await p.wait_for_timeout(250)
        await wait_for(lambda ss: all(s['pl'] and len(s['pl']) == N for s in ss), pages, 15, 'seated')
        await A.wait_for_timeout(1500)
        await A.screenshot(path=OUT + f'ov{N}_wait_host.png'); await pages[1].screenshot(path=OUT + f'ov{N}_wait_guest.png')
        await A.click('#w-size button:nth-child(1)'); await A.wait_for_timeout(300)
        await A.click('#w-start')
        await wait_for(lambda ss: all(s['scr'] == 'turn' and s['mode'] == 'online' for s in ss), pages, 12, 'in game')
        await A.wait_for_timeout(1800)
        await A.screenshot(path=OUT + f'ov{N}_start.png')
        # a few smart moves
        for k in range(4):
            mover = await one_move(pages, 'smart')
            await asyncio.sleep(0.45)
            if k == 0: await A.screenshot(path=OUT + f'ov{N}_move.png')
            await synced(pages, f'sync {k}')
        await A.wait_for_timeout(800)
        # force an ultimate on the host's screen
        await A.evaluate("() => { __msw.JOURNEY.arena.act(1 % __msw.T.game.P, 'found', 3); }"); print("cut visible", await A.evaluate("!document.querySelector('#t-cut').hidden"))
        for k, ms in enumerate([300, 900, 450, 500]):
            await A.wait_for_timeout(ms); await A.screenshot(path=OUT + f'ov{N}_ult{k}.png')
        await A.wait_for_timeout(1200)
        await A.evaluate("() => { __msw.JOURNEY.arena.act(0, 'boom'); }"); await A.wait_for_timeout(250); await A.screenshot(path=OUT + f'ov{N}_boom.png')
        # finish
        guard = 0
        while guard < 150:
            guard += 1
            if (await st(A))['ended']: break
            await one_move(pages, 'smart'); await asyncio.sleep(0.15)
        await A.wait_for_timeout(2600); await A.screenshot(path=OUT + f'ov{N}_results.png')
        await A.evaluate("document.querySelector('#dlg').hidden = true"); await A.wait_for_timeout(500); await A.screenshot(path=OUT + f'ov{N}_end.png')
        for p in pages:
            if p.errs: print(p.nm, 'errors', p.errs[:5])
        await b.close()
    print('FAILS', fails if fails else 0)
asyncio.run(main())
