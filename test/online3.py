import asyncio, time
from playwright.async_api import async_playwright
import online
from online import page_for, st, wait_for, check, fails, OUT, BASE, FONT_CSS

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        A = await page_for(ctx, 'Avi')
        await A.click('#o-create'); await A.wait_for_timeout(300); await A.click('#dlg-r .gbtn.gold'); await A.wait_for_timeout(700)
        s = await st(A); code = s['code']
        link = await A.evaluate("document.querySelector('#w-link').value")
        wa = await A.evaluate("document.querySelector('#w-wa').href")
        h = await A.evaluate("location.hash")
        print('link', link, '| hash', h)
        check(link.endswith('#room-' + code), 'link has the room')
        check(h == '#room-' + code, 'address bar holds the room link')
        check('wa.me/?text=' in wa and code in wa, 'whatsapp link')
        await A.screenshot(path=OUT + 'wait_share.png', full_page=True)
        # B opens the link directly
        B = await ctx.new_page()
        B.errs = []
        B.on('pageerror', lambda e: B.errs.append(str(e)))
        await B.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=FONT_CSS))
        await B.add_init_script(path='/home/claude/minesweeper/test/fake_room.js')
        await B.add_init_script(script="try{localStorage.setItem('msw.oname', JSON.stringify('Benny'))}catch(e){}")
        await B.goto(BASE + '#room-' + code)
        ss = await wait_for(lambda ss: ss[1]['code'] == code and ss[1]['scr'] == 'wait' and ss[0]['pl'] and len(ss[0]['pl']) == 2, [A, B], 10, 'B joined by link')
        print('players', ss[0]['pl'])
        # host reloads: B (holds the game) takes over, A comes back as a seated player
        await A.reload()
        ss = await wait_for(lambda ss: ss[1]['role'] == 'h' and ss[0]['code'] == code and ss[0]['scr'] == 'wait' and ss[0]['pl'] and len(ss[0]['pl']) == 2, [A, B], 20, 'host reload: B takes over, A back in')
        print('after reload', [(s['role'], s['pl']) for s in ss])
        # B leaves -> hash back to online
        await B.evaluate("document.querySelector('#w-x').click()")
        await B.wait_for_timeout(500)
        check(await B.evaluate("location.hash") == '#online', 'leaving clears the room link')
        for p in (A, B):
            errs = getattr(p, 'errs', [])
            check(not errs, 'errors ' + str(errs[:3]))
        await b.close()
    print('FAILS', fails) if fails else print('INVITE OK')

asyncio.run(main())
