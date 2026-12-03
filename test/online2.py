import asyncio, time
from online import page_for, st, wait_for, one_move, synced, check, fails, OUT
from playwright.async_api import async_playwright

FREEZE = "() => { const N = __msw.NET; clearInterval(N.iv); N.iv = null; for (const u of N.unsub) u(); N.unsub = []; }"

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        A = await page_for(ctx, 'Avi'); B = await page_for(ctx, 'Benny'); C = await page_for(ctx, 'Gal')
        await A.click('#o-create'); await A.wait_for_timeout(300); await A.click('#dlg-r .gbtn.gold'); await A.wait_for_timeout(600)
        code = (await st(A))['code']
        for p in (B, C):
            await p.fill('#o-code', code); await p.click('#o-join')
        await wait_for(lambda ss: all(s['pl'] and len(s['pl']) == 3 for s in ss), [A, B, C], 10, 'seated')
        await A.click('#w-start')
        await wait_for(lambda ss: all(s['scr'] == 'turn' for s in ss), [A, B, C], 10, 'in game')
        # host (seat 0) moves first, then it is B's turn
        await one_move([A, B, C], 'smart')
        await synced([A, B, C], 'first move')
        # play on until it is B's or C's turn (seat 1/2)
        for _ in range(6):
            s = await st(B)
            if s['turn'] in (1, 2): break
            await one_move([A, B, C], 'smart'); await synced([A, B, C], 'until not host turn')
        await wait_for(lambda ss: all(s['lock'] == 0 for s in ss), [A, B, C], 5, 'locks')
        # the host's phone freezes with its presence still up
        await A.evaluate(FREEZE)
        before = (await st(B))['applied']
        mover = await one_move([B, C], 'smart')
        ss = await wait_for(lambda ss: all(len(s['applied']) == len(before) + 3 for s in ss) and any(s['role'] == 'h' for s in ss), [B, C], 12, 'stuck host: the mover takes over and its move lands')
        print('after takeover', [(s['role'], s['applied'][-6:]) for s in ss])
        await synced([B, C], 'sync after takeover')
        # a few more moves between B and C (A's turns get skipped only if A leaves; A is still 'here', so time it out)
        for k in range(3):
            s = await st(B)
            if s['turn'] == 0:
                for p in (B, C):
                    await p.evaluate("__msw.T.turnStart = Date.now() - 40000")
                await wait_for(lambda ss: all(x['turn'] != 0 for x in ss), [B, C], 8, 'time out frozen A')
                continue
            await one_move([B, C], 'smart'); await synced([B, C], f'move {k} after takeover')
        for p in (B, C):
            check(not p.errs, p.nm + ' errors ' + str(p.errs[:3]))
        await b.close()
    print('FAILS', fails) if fails else print('STUCK-HOST OK')

asyncio.run(main())
