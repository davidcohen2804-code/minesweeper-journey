"""Cut a 3x2 hero pose sheet (flat green) into an atlas: idle, cheer, hurt, win, scared, attack.
Small detached bits (sparks, arrows) stay with the pose of their grid cell. All poses share one scale."""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage
src, hid = sys.argv[1], sys.argv[2]
POSES = ['idle', 'cheer', 'hurt', 'win', 'scared', 'attack']
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
H, W = im.shape[:2]
r, g, b = im[..., 0], im[..., 1], im[..., 2]
key = g - np.maximum(r, b)
a = 1.0 - np.clip((key - 28.0) / (110.0 - 28.0), 0, 1)
a = ndimage.grey_erosion(a, size=(2, 2)) * 0.35 + a * 0.65
rgb = np.stack([r, np.minimum(g, np.maximum(r, b) * 1.02 + 6), b], -1)
bg = np.array([0, 255, 0], np.float32)
m = (a > 0.02) & (a < 0.98)
rgb[m] = np.clip((rgb[m] - bg * (1 - a[m, None])) / np.maximum(a[m, None], 0.25), 0, 255)
rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) * 1.02 + 6)
out = np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
lab, n = ndimage.label(a > 0.35)
objs = ndimage.find_objects(lab); sizes = ndimage.sum(np.ones_like(a), lab, range(1, n + 1))
cells = {}
for i, sl in enumerate(objs):
    if sizes[i] < 60: continue
    cy = (sl[0].start + sl[0].stop) / 2; cx = (sl[1].start + sl[1].stop) / 2
    cell = (0 if cy < H / 2 else 1) * 3 + min(2, int(cx / (W / 3)))
    cells.setdefault(cell, []).append(i + 1)
parts = []
for cell in range(6):
    ids = cells.get(cell, [])
    if not ids: raise SystemExit(f'missing pose {cell}')
    mask = np.isin(lab, ids)
    mask = ndimage.binary_dilation(mask, iterations=3)
    ys, xs = np.where(mask)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    crop = out[y0:y1, x0:x1].copy(); crop[..., 3] = (crop[..., 3] * mask[y0:y1, x0:x1]).astype(np.uint8)
    # trim fully transparent borders
    al = crop[..., 3] > 8; yy, xx = np.where(al)
    crop = crop[yy.min():yy.max() + 1, xx.min():xx.max() + 1]
    # feet: centre of the lowest solid rows
    al = crop[..., 3] > 128; rows = np.where(al.any(1))[0]; bot = rows.max()
    fx = np.where(al[max(0, bot - 30):bot + 1].any(0))[0]
    parts.append({'img': Image.fromarray(crop, 'RGBA'), 'footx': float(fx.mean()) if len(fx) else crop.shape[1] / 2})
# one scale for every pose: the idle pose becomes 440 px tall
s = 440 / parts[0]['img'].height
atlas_w = sum(int(p['img'].width * s) + 8 for p in parts); atlas_h = max(int(p['img'].height * s) for p in parts) + 8
atlas = Image.new('RGBA', (atlas_w, atlas_h), (0, 0, 0, 0)); x = 4; rects = {}
for name, p in zip(POSES, parts):
    w, h = int(p['img'].width * s), int(p['img'].height * s)
    atlas.alpha_composite(p['img'].resize((w, h), Image.LANCZOS), (x, 4))
    rects[name] = [x, 4, w, h, round(p['footx'] * s / w, 3)]
    x += w + 8
atlas.save(f'/home/claude/minesweeper/img/hero_{hid}.webp', quality=88, method=6)
print(json.dumps({hid: rects}))
