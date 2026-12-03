"""Cut sprites out of a flat-green sheet: alpha from green dominance, despill, split into parts."""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage

src = sys.argv[1]
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
key = g - np.maximum(r, b)                      # how "green-screen" a pixel is
a = 1.0 - np.clip((key - 28.0) / (110.0 - 28.0), 0, 1)
a = ndimage.grey_erosion(a, size=(2, 2)) * 0.35 + a * 0.65   # pull the fringe in a bit
# despill: green never above the brighter of red/blue
g2 = np.minimum(g, np.maximum(r, b) * 1.02 + 6)
rgb = np.stack([r, g2, b], -1)
# partial pixels: undo the green mix (premultiplied against pure green)
bg = np.array([0, 255, 0], np.float32)
m = (a > 0.02) & (a < 0.98)
rgb[m] = np.clip((rgb[m] - bg * (1 - a[m, None])) / np.maximum(a[m, None], 0.25), 0, 255)
rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) * 1.02 + 6)
out = np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
lab, n = ndimage.label(a > 0.5)
sizes = ndimage.sum(np.ones_like(a), lab, range(1, n + 1))
objs = ndimage.find_objects(lab)
parts = sorted([(int(sizes[i]), objs[i]) for i in range(n) if sizes[i] > 800], key=lambda t: -t[0])
res = []
for k, (sz, sl) in enumerate(parts):
    y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
    p = 6
    y0, x0, y1, x1 = max(0, y0 - p), max(0, x0 - p), min(a.shape[0], y1 + p), min(a.shape[1], x1 + p)
    crop = out[y0:y1, x0:x1].copy()
    # keep only this component (plus soft edge) in the crop
    mask = ndimage.binary_dilation(lab[y0:y1, x0:x1] == (objs.index(sl) + 1), iterations=4)
    crop[..., 3] = (crop[..., 3] * mask).astype(np.uint8)
    res.append({'k': k, 'size': sz, 'box': [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]})
    Image.fromarray(crop, 'RGBA').save(f'/tmp/part_{k}.png')
print(json.dumps(res))
