import sys, json, os
src = open('src/page.html', encoding='utf-8').read()
eng = open('src/engine.js', encoding='utf-8').read()
app = open('src/app.js', encoding='utf-8').read()
J = 'src/journey/'
jjs = '\n'.join(open(J + f'j{i}.js', encoding='utf-8').read() for i in range(1, 12))
jcss = open(J + 'jr.css', encoding='utf-8').read()
jhtml = open(J + 'jr.html', encoding='utf-8').read()
jcss = jcss.replace('/*JBG*/', 'url(img/mapbg.webp)')
assert '</script' not in eng + app + jjs
cfg = json.load(open('fbcfg.json')) if os.path.exists('fbcfg.json') else {}
app = app.replace('/*FBCFG*/', json.dumps(cfg))
# self-hosted fonts (work offline and inside the installed app)
fonts = ''.join(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url(fonts/{f}) format('woff2')}}\n"
                for fam, w, f in [('Lilita One', 400, 'lilita-one.woff2'), ('Fredoka', 500, 'fredoka-500.woff2'), ('Fredoka', 600, 'fredoka-600.woff2'), ('Fredoka', 700, 'fredoka-700.woff2')])
headx = '''<link rel="preload" href="fonts/lilita-one.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/fredoka-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Minesweeper">
<meta name="description" content="Minesweeper Journey — a bright, juicy Minesweeper adventure: 40 levels, power-ups, gems, a daily challenge, and classic, turns and online modes.">'''
journey = 'const JOURNEY = (() => {\n' + jjs + '\nreturn JR;\n})();\n'
sw = "if ('serviceWorker' in navigator && location.protocol === 'https:' && !(window.claude && typeof window.claude.use === 'function')) addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });\n"
out = src.replace('/*HEADX*/', headx).replace('/*ENGINE*/', eng).replace('/*APP*/', journey + app + '\n' + sw)
out = out.replace('<style>', '<style>\n' + fonts, 1)
out = out.replace('</style>', jcss + '\n</style>', 1)
out = out.replace('<script>', jhtml + '\n<script>', 1)
open('index.html', 'w', encoding='utf-8').write(out)
print('index.html', len(out.encode('utf-8')), 'bytes')

# legal pages (same look as the game)
st = open('legal/_style.css', encoding='utf-8').read()
for name in ('privacy', 'terms'):
    h = open(f'legal/{name}.src.html', encoding='utf-8').read().replace('/*STYLE*/', st)
    open(f'{name}.html', 'w', encoding='utf-8').write(h)
# service worker: offline play for the installed app; the cache name changes with every build
import hashlib, glob
assets = ['./', 'index.html', 'manifest.webmanifest', 'privacy.html', 'terms.html'] + sorted(glob.glob('fonts/*.woff2')) + sorted(glob.glob('icons/*.png')) \
    + sorted(f for f in glob.glob('img/*.webp')) + sorted(glob.glob('audio/*.mp3')) + ['audio/sfx.wav']
hsh = hashlib.sha1()
for f in assets[1:]:
    hsh.update(open(f, 'rb').read())
ver = hsh.hexdigest()[:10]
sw = open('src/sw.js', encoding='utf-8').read().replace('/*VER*/', ver).replace('/*ASSETS*/', json.dumps(assets))
open('sw.js', 'w', encoding='utf-8').write(sw)
print('sw.js', ver, len(assets), 'files')
