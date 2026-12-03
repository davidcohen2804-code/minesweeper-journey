import asyncio
from playwright.async_api import async_playwright

BASE = 'http://localhost:8765/index.html'
FONT_CSS = open('/home/claude/minesweeper/test/fonts.css').read()
OUT = '/home/claude/minesweeper/test/out/'
fails = []


def check(c, m):
    if not c:
        fails.append(m)
        print('FAIL', m)


async def touch(pg, i, hold=0):
    """real touch-like pointer sequence on classic cell i"""
    box = await pg.evaluate(f"(() => {{ const r = document.querySelectorAll('#c-board .c')[{i}].getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2]; }})()")
    await pg.evaluate(f"""(() => {{ const el = document.querySelectorAll('#c-board .c')[{i}]; const o = {{bubbles:true, pointerId: 7, pointerType:'touch', isPrimary:true, clientX:{box[0]}, clientY:{box[1]}, button:0}};
      el.dispatchEvent(new PointerEvent('pointerdown', o)); window.__tmp = o; }})()""")
    if hold:
        await pg.wait_for_timeout(hold)
    await pg.evaluate(f"(() => {{ const el = document.querySelectorAll('#c-board .c')[{i}]; el.dispatchEvent(new PointerEvent('pointerup', window.__tmp)); }})()")


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=FONT_CSS))
        await pg.goto(BASE + '?noroom=1#classic')
        await pg.wait_for_timeout(400)
        S = "(() => { const C = __msw.C; return {st: Array.from(C.st), mine: Array.from(C.mine), over: C.over, won: C.won, flags: C.flags, t: C.t, started: C.started, w: C.w, h: C.h, n: C.n, face: document.querySelector('#c-face')._f}; })()"
        s = await pg.evaluate(S)
        check(s['w'] == 9 and s['h'] == 9 and s['n'] == 10, 'beginner 9x9/10')
        # first click on a mine: it moves to the top-left corner (or the first free square)
        m = s['mine'].index(1)
        await touch(pg, m)
        s = await pg.evaluate(S)
        check(not s['over'] and s['mine'][m] == 0 and sum(s['mine']) == 10, 'first click is never a mine')
        first_free = next(j for j in range(81) if s['mine'][j] == 1)
        check(s['st'][m] == 1, 'clicked square opened')
        check(s['started'] and s['t'] == 1, 'timer starts at 1 on the first click')
        # long press flags, again question mark, again clear
        closed = next(j for j in range(81) if s['st'][j] == 0)
        await touch(pg, closed, 520)
        s = await pg.evaluate(S)
        check(s['st'][closed] == 2 and s['flags'] == 1, 'long press = flag')
        await touch(pg, closed, 520)
        s = await pg.evaluate(S)
        check(s['st'][closed] == 3 and s['flags'] == 0, 'second long press = ?')
        await touch(pg, closed, 520)
        s = await pg.evaluate(S)
        check(s['st'][closed] == 0, 'third long press clears')
        # flag mode: a tap flags
        await pg.click('#c-mf')
        await touch(pg, closed)
        s = await pg.evaluate(S)
        check(s['st'][closed] == 2, 'flag mode tap flags')
        await touch(pg, closed)
        await touch(pg, closed)
        await pg.click('#c-mo')
        # chord: find an opened number whose mines we flag, then tap it
        r = await pg.evaluate("""(() => { const C = __msw.C; for (let i = 0; i < C.N; i++) { if (C.st[i] !== 1 || !C.cnt[i]) continue; const cl = C.nb[i].filter(j => C.st[j] === 0); const ms = cl.filter(j => C.mine[j]); if (cl.length > ms.length && ms.length === C.cnt[i]) return [i, ms, cl.filter(j => !C.mine[j])]; } return null; })()""")
        if r:
            i, ms, safe = r
            for j in ms:
                await pg.evaluate(f"__msw.cFlag({j})")
            await touch(pg, i)
            s = await pg.evaluate(S)
            check(all(s['st'][j] == 1 for j in safe), 'chord opens the rest')
        else:
            print('no chord case on this board (skipped)')
        # win: open every safe square
        await pg.evaluate("(() => { const C = __msw.C; for (let i = 0; i < C.N; i++) if (!C.mine[i] && C.st[i] !== 1) { if (C.st[i] === 2) __msw.cFlag(i), __msw.cFlag(i); __msw.cReveal(i); } })()")
        s = await pg.evaluate(S)
        check(s['won'] and s['face'] == 'cool' and all(s['st'][j] == 2 for j in range(81) if s['mine'][j]), 'win: all mines flagged, cool face')
        await pg.wait_for_timeout(700)
        dlg = await pg.evaluate("document.querySelector('#dlg').hidden ? '' : document.querySelector('#dlg-t').textContent")
        check(dlg == 'New record', 'best time asks for a name: ' + repr(dlg))
        await pg.screenshot(path=OUT + 'classic_best.png')
        await pg.fill('#dlg-b input', 'דוד')
        await pg.click('#dlg-r button')
        await pg.wait_for_timeout(200)
        await pg.screenshot(path=OUT + 'classic_besttable.png')
        await pg.click('#dlg-r .btn.def')
        # loss: new game, open something safe first, then a mine
        await pg.click('#c-face')
        await pg.evaluate("(() => { const C = __msw.C; let i = 0; while (C.mine[i]) i++; __msw.cReveal(i); })()")
        s = await pg.evaluate(S)
        if not s['won']:
            # put a wrong flag somewhere safe to check the crossed-out mine
            wf = next((j for j in range(81) if s['st'][j] == 0 and not s['mine'][j]), None)
            if wf is not None:
                await pg.evaluate(f"__msw.cFlag({wf})")
            mi = next(j for j in range(81) if s['mine'][j] and s['st'][j] == 0)
            await touch(pg, mi)
            s = await pg.evaluate(S)
            check(s['over'] and not s['won'] and s['st'][mi] == 4 and s['face'] == 'dead', 'loss: red mine, dead face')
            if wf is not None:
                check(s['st'][wf] == 5, 'wrong flag crossed out')
            await pg.screenshot(path=OUT + 'classic_lost.png')
        # expert board in portrait is 16 wide x 30 tall
        await pg.evaluate("document.querySelector('#c-mg').click()")
        await pg.wait_for_timeout(150)
        await pg.screenshot(path=OUT + 'classic_menu.png')
        await pg.evaluate("[...document.querySelectorAll('#menu button')].find(b => b.textContent.includes('Expert')).click()")
        s = await pg.evaluate(S)
        check(s['w'] == 16 and s['h'] == 30 and s['n'] == 99, 'expert turned upright 16x30')
        await pg.wait_for_timeout(200)
        await pg.screenshot(path=OUT + 'classic_expert.png')
        sw = await pg.evaluate("[document.documentElement.scrollWidth, innerWidth, document.querySelector('#desk').scrollWidth, document.querySelector('#desk').clientWidth]")
        check(sw[0] <= sw[1] and sw[2] <= sw[3], 'no sideways page scroll ' + str(sw))
        # online without a room: clear message, buttons off
        await pg.evaluate("location.hash = 'online'")
        await pg.wait_for_timeout(1200)
        txt = await pg.evaluate("[document.querySelector('#o-st').textContent, document.querySelector('#o-create').disabled]")
        check(txt[0] in ('Online is not available here', 'No connection — check your internet') and txt[1], 'no room: online off ' + str(txt))
        await pg.screenshot(path=OUT + 'online_noroom.png', full_page=True)
        check(not errs, 'page errors ' + str(errs))
        await b.close()
    print('FAILS', fails) if fails else print('CLASSIC OK')

asyncio.run(main())
