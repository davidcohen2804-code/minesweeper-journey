"""Key a flat-green GPT sheet and pack chosen figures into one atlas.
usage: cut.py SHEET.png OUT_PREFIX HEIGHT  name=x0,y0,x1,y1 ...   (boxes in sheet pixels; each box keeps everything inside it)"""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage
src, outp, H = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
mx = np.maximum(r, b)
sat = (g - mx) / np.maximum(g, 1)            # how purely green a pixel is
val = g / 255.0
bgness = np.clip((sat - 0.50) / 0.30, 0, 1) * np.clip((val - 0.50) / 0.25, 0, 1)   # bright, pure green = the screen
a = 1.0 - bgness
a = ndimage.grey_erosion(a, size=(2, 2)) * 0.35 + a * 0.65
rgb = np.stack([r, g, b], -1)
bg = np.array([0, 255, 0], np.float32); m = (a > 0.02) & (a < 0.98)
rgb[m] = np.clip((rgb[m] - bg * (1 - a[m, None])) / np.maximum(a[m, None], 0.25), 0, 255)
edge = (a < 0.98)    # despill only the soft edge, never real green inside an object
rgb[..., 1] = np.where(edge, np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) * 1.05 + 10), rgb[..., 1])
out = np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
frames = []
for arg in sys.argv[4:]:
    name, box = arg.split('='); x0, y0, x1, y1 = map(int, box.split(','))
    crop = out[y0:y1, x0:x1].copy()
    al = crop[..., 3] > 8
    ys, xs = np.where(al)
    crop = crop[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    img = Image.fromarray(crop, 'RGBA')
    k = H / img.height if H > 0 else (-H / 100 if H < 0 else 1)
    img = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
    frames.append((name, img))
pad = 4; W = sum(f.width + pad for _, f in frames) + pad; HH = max(f.height for _, f in frames) + pad * 2
atlas = Image.new('RGBA', (W, HH), (0, 0, 0, 0)); x = pad; rects = {}
for name, f in frames:
    atlas.alpha_composite(f, (x, pad)); rects[name] = [x, pad, f.width, f.height]; x += f.width + pad
atlas.save(outp + '.webp', 'WEBP', quality=92, method=6)
json.dump(rects, open(outp + '.json', 'w'))
print(outp, atlas.size, json.dumps(rects))
