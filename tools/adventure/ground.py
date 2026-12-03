"""A seamless painted meadow tile (top-down): periodic noise for tone, strokes for grass, a few clovers, flowers and petals."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
N = 512; rng = np.random.default_rng(11)
def pnoise(scale, seed):  # periodic noise via FFT filtering: tiles perfectly
    r = np.random.default_rng(seed); w = r.standard_normal((N, N))
    f = np.fft.fft2(w); ky = np.fft.fftfreq(N)[:, None]; kx = np.fft.fftfreq(N)[None, :]
    k = np.sqrt(kx * kx + ky * ky); filt = np.exp(-(k * scale) ** 2)
    out = np.real(np.fft.ifft2(f * filt)); out -= out.min(); out /= out.max(); return out
n1, n2, n3 = pnoise(18, 1), pnoise(60, 2), pnoise(6, 3)
t = n1 * .55 + n2 * .3 + n3 * .15
dark, mid, light, warm = np.array([62, 140, 52]), np.array([96, 178, 66]), np.array([140, 208, 92]), np.array([150, 190, 70])
c = np.where(t[..., None] < .5, dark + (mid - dark) * (t[..., None] / .5), mid + (light - mid) * ((t[..., None] - .5) / .5))
c = c * (1 - n2[..., None] * .18) + warm * (n2[..., None] * .18)
base = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
lay = Image.new('RGBA', (N * 3, N * 3), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
def wrap(fn, x, y):
    for ox in (-N, 0, N):
        for oy in (-N, 0, N): fn(x + ox + N, y + oy + N)
# grass blades: short soft strokes, lighter on top, darker at the base
for i in range(5200):
    x, y = rng.uniform(0, N), rng.uniform(0, N); L = rng.uniform(5, 11); a = rng.uniform(-.5, .5)
    tone = t[int(y) % N, int(x) % N]; li = rng.uniform(.75, 1.25)
    col = tuple(int(min(255, v * li)) for v in (mid * .5 + light * .5 if tone > .45 else dark * .55 + mid * .45)) + (int(rng.uniform(70, 150)),)
    def blade(X, Y, L=L, a=a, col=col): d.line([(X, Y), (X + np.sin(a) * L, Y - np.cos(a) * L)], fill=col, width=2)
    wrap(blade, x, y)
# clovers
for i in range(60):
    x, y = rng.uniform(0, N), rng.uniform(0, N); s = rng.uniform(3, 5)
    def clover(X, Y, s=s):
        for k in range(3):
            an = k * 2.094 + .3; cx, cy = X + np.cos(an) * s, Y + np.sin(an) * s
            d.ellipse([cx - s, cy - s, cx + s, cy + s], fill=(58, 128, 48, 200))
        d.ellipse([X - 1.5, Y - 1.5, X + 1.5, Y + 1.5], fill=(120, 190, 80, 220))
    wrap(clover, x, y)
# tiny flowers: white, pink, yellow
for i in range(70):
    x, y = rng.uniform(0, N), rng.uniform(0, N); s = rng.uniform(2.2, 3.4); col = [(255, 255, 255, 235), (255, 170, 210, 235), (255, 226, 110, 235)][i % 3]
    def flower(X, Y, s=s, col=col):
        for k in range(5):
            an = k * 1.2566; cx, cy = X + np.cos(an) * s, Y + np.sin(an) * s
            d.ellipse([cx - s * .8, cy - s * .8, cx + s * .8, cy + s * .8], fill=col)
        d.ellipse([X - s * .55, Y - s * .55, X + s * .55, Y + s * .55], fill=(255, 200, 60, 255))
    wrap(flower, x, y)
# fallen cherry petals
for i in range(26):
    x, y = rng.uniform(0, N), rng.uniform(0, N); s = rng.uniform(3, 4.5); an = rng.uniform(0, 3.14)
    def petal(X, Y, s=s, an=an):
        pts = [(X + np.cos(an + q * .5) * s * (1.2 if q % 2 else .6), Y + np.sin(an + q * .5) * s * (1.2 if q % 2 else .6)) for q in range(12)]
        d.polygon(pts, fill=(255, 182, 214, 220))
    wrap(petal, x, y)
lay = lay.crop((N, N, 2 * N, 2 * N)).filter(ImageFilter.GaussianBlur(.4))
out = Image.alpha_composite(base, lay).convert('RGB')
out.save('/home/claude/adv/ground.webp', 'WEBP', quality=88, method=6)
# a 2x2 preview to check the seams
pv = Image.new('RGB', (N * 2, N * 2)); [pv.paste(out, (x, y)) for x in (0, N) for y in (0, N)]; pv.save('/tmp/ground_pv.png')
print('ok')
