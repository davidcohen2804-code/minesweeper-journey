import asyncio, random, sys, time
from playwright.async_api import async_playwright

BASE = 'http://localhost:8765/index.html'
FONT_CSS = open('/home/claude/minesweeper/test/fonts.css').read()
OUT = '/home/claude/minesweeper/test/out/'
fails = []


def check(cond, msg):
    if not cond:
        fails.append(msg)
        print('FAIL', msg)


async def page_for(ctx, name):
    pg = await ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' else None)
    await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=FONT_CSS))
    await pg.add_init_script(path='/home/claude/minesweeper/test/fake_room.js')
    await pg.goto(BASE + '#online')
    await pg.wait_for_timeout(400)
    await pg.fill('#o-name', name)
    pg.errs = errs
    pg.nm = name
    return pg

STATE = """() => { const m = __msw, g = m.T.game; return {
  role: m.NET.role, code: m.NET.code, st: m.NET.g && m.NET.g.st, pl: m.NET.g && m.NET.g.pl.map(s => s[1]),
  applied: m.T.applied, mode: m.T.mode, turn: g && g.turn, myIdx: m.T.myIdx, score: g && g.score, ended: g && g.ended,
  seq: g && g.seq, lock: m.T.lock, pend: !!m.NET.pend, scr: document.querySelector('#s-turn').hidden ? (document.querySelector('#s-wait').hidden ? 'other' : 'wait') : 'turn',
  board: g ? Array.from(g.st).join('') : '', pmax: window.__presenceMax || 0 } }"""


async def st(pg):
    return await pg.evaluate(STATE)


async def wait_for(pred, pages, timeout=15, what=''):
    t0 = time.time()
    while time.time() - t0 < timeout:
        ss = [await st(p) for p in pages]
        if pred(ss):
            return ss
        await asyncio.sleep(0.2)
    print('TIMEOUT waiting for', what, [(s['role'], s['st'], s['applied'], s['turn'], s['myIdx']) for s in ss])
    check(False, 'timeout: ' + what)
    return ss


async def one_move(pages, mode='smart'):
    """the player whose turn it is makes one move; returns the page that moved"""
    t0 = time.time()
    while time.time() - t0 < 12:
        for p in pages:
            s = await st(p)
            if s['mode'] == 'online' and s['myIdx'] >= 0 and s['turn'] == s['myIdx'] and not s['ended'] and s['lock'] == 0 and not s['pend']:
                cell, guess = await p.evaluate("""(mode) => { const g = __msw.T.game; const closed = []; for (let i = 0; i < g.N; i++) if (g.st[i] === 0) closed.push(i);
                  const i = closed[Math.floor(Math.random() * closed.length)];
                  let a = g.mine[i] ? 'm' : 's'; if (mode === 'wrong' ) a = g.mine[i] ? 's' : 'm'; if (mode === 'random') a = Math.random() < .5 ? 'm' : 's';
                  return [i, a]; }""", mode)
                await p.evaluate(f"__msw.tTap({cell})")
                await p.click('#a-mine' if guess == 'm' else '#a-safe')
                return p
        await asyncio.sleep(0.15)
    check(False, 'nobody could move')
    return None


async def synced(pages, what):
    return await wait_for(lambda ss: len({s['applied'] for s in ss}) == 1 and len({s['board'] for s in ss}) == 1 and len({str(s['score']) for s in ss}) == 1, pages, 12, what)


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        A = await page_for(ctx, 'Avi')
        B = await page_for(ctx, 'Benny')
        C = await page_for(ctx, 'Gal')
        await A.click('#o-create')
        await A.wait_for_timeout(300)
        await A.click('#dlg-r .gbtn.gold')
        await A.wait_for_timeout(600)
        sa = await st(A)
        check(sa['role'] == 'h' and sa['st'] == 'w' and sa['scr'] == 'wait', 'A hosts a waiting room')
        code = sa['code']
        print('room code', code)
        # B joins from the list, C with the code
        await B.wait_for_selector('#o-list .room button', timeout=5000)
        await B.screenshot(path=OUT + 'online_lobby.png')
        await B.click('#o-list .room button')
        await C.fill('#o-code', code)
        await C.click('#o-join')
        ss = await wait_for(lambda ss: ss[0]['pl'] and len(ss[0]['pl']) == 3 and all(s['pl'] and len(s['pl']) == 3 for s in ss), [A, B, C], 10, 'three seated')
        print('players', ss[0]['pl'])
        await A.screenshot(path=OUT + 'online_wait_host.png', full_page=True)
        await B.screenshot(path=OUT + 'online_wait_guest.png', full_page=True)
        # host picks small board, 30 s
        await A.click('#w-size button:nth-child(1)')
        await A.wait_for_timeout(400)
        await A.click('#w-start')
        ss = await wait_for(lambda ss: all(s['scr'] == 'turn' and s['mode'] == 'online' for s in ss), [A, B, C], 10, 'all in game')
        check(len({s['board'] for s in ss}) == 1, 'same board on all phones')
        check(sorted(s['myIdx'] for s in ss) == [0, 1, 2], 'distinct seats')
        await A.wait_for_timeout(1500)
        await B.screenshot(path=OUT + 'online_turn_B.png')
        # play 6 smart moves, check sync after each
        for k in range(6):
            mover = await one_move([A, B, C], 'smart' if k % 3 else 'random')
            await asyncio.sleep(0.3)
            if k == 1:
                await B.screenshot(path=OUT + 'online_mid_B.png')
            await synced([A, B, C], f'sync after move {k}')
        ss = [await st(p) for p in (A, B, C)]
        print('after 6 moves', ss[0]['applied'], ss[0]['score'])
        # a player aims: the others see the reticle in his colour
        s0 = ss[0]
        mover = None
        for p in (A, B, C):
            s = await st(p)
            if s['turn'] == s['myIdx']:
                mover = p
        await wait_for(lambda ss: all(s['lock'] == 0 for s in ss), [A, B, C], 5, 'locks clear')
        cell = await mover.evaluate("() => { const g = __msw.T.game; for (let i = 0; i < g.N; i++) if (g.st[i] === 0) return i; }")
        await mover.evaluate(f"__msw.tTap({cell})")
        await asyncio.sleep(0.8)
        others = [p for p in (A, B, C) if p is not mover]
        aims = [await p.evaluate("__msw.T.remoteAim") for p in others]
        check(all(a == cell for a in aims), f'remote aim seen {aims} vs {cell}')
        await others[0].screenshot(path=OUT + 'online_remote_aim.png')
        await mover.evaluate(f"__msw.tTap({cell})")  # deselect
        # timeout: push the host's turn clock back
        before = (await st(A))['applied']
        await A.evaluate("__msw.T.turnStart = Date.now() - 40000")
        ss = await wait_for(lambda ss: all(s['applied'].endswith('zzt') and len(s['applied']) == len(before) + 3 for s in ss), [A, B, C], 6, 'timeout move')
        # host leaves -> B or C takes over and the game goes on
        await A.close()
        ss = await wait_for(lambda ss: any(s['role'] == 'h' for s in ss), [B, C], 12, 'host migration')
        newhost = B if (await st(B))['role'] == 'h' else C
        print('new host', newhost.nm)
        check(newhost is B or newhost is C, 'someone took over')
        # if it is A's turn, the new host skips him after 8 s
        for k in range(4):
            s = await st(newhost)
            if s['turn'] == 0:
                await newhost.evaluate("() => { const n = __msw.NET; for (const k in n.gone) n.gone[k] -= 20000; }")
                await wait_for(lambda ss: all(x['applied'].endswith('zzk') for x in ss), [B, C], 6, 'skip absent A')
            await one_move([B, C], 'smart')
            await asyncio.sleep(0.3)
            await synced([B, C], f'sync after migration move {k}')
        # finish the game: play until ended
        guard = 0
        while guard < 120:
            guard += 1
            s = await st(B)
            if s['ended']:
                break
            if s['turn'] == 0:
                await newhost.evaluate("() => { const n = __msw.NET; for (const k in n.gone) n.gone[k] -= 20000; }")
                await asyncio.sleep(0.6)
                continue
            await one_move([B, C], 'smart')
            await asyncio.sleep(0.2)
        ss = await wait_for(lambda ss: all(s['ended'] for s in ss), [B, C], 10, 'game ended')
        await synced([B, C], 'final sync')
        await B.wait_for_timeout(2500)
        await B.screenshot(path=OUT + 'online_results_B.png')
        hs = await st(newhost)
        check(hs['st'] == 'e', 'host marked the game ended')
        # rematch by the new host
        await newhost.evaluate("__msw.NET.role === 'h' && document.querySelector('#dlg-r .gbtn.gold').click()")
        ss = await wait_for(lambda ss: all(s['mode'] == 'online' and s['seq'] == 0 and not s['ended'] for s in ss), [B, C], 10, 'rematch started')
        print('presence max bytes', [s['pmax'] for s in ss])
        for p in (B, C):
            if p.errs:
                print(p.nm, 'errors', p.errs[:5])
            check(not p.errs, p.nm + ' had errors')
        await b.close()
    print('FAILS', len(fails)) if fails else print('ONLINE OK')

if __name__ == "__main__":
    asyncio.run(main())
