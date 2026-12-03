"""Build audio/sfx.wav: Kenney CC0 interface sounds + a few sounds synthesized here (boom, coin, gem, bell),
level-matched, trimmed, faded, packed into one sprite. Prints the offsets table for the game."""
import numpy as np, soundfile as sf, json
SR = 32000
K = '/tmp/sfx/kenney-interface-sounds/addons/kenney_interface_sounds/'
def load(f):
    d, sr = sf.read(f)
    if d.ndim > 1: d = d.mean(1)
    n = int(len(d) * SR / sr)
    return np.interp(np.linspace(0, len(d) - 1, n), np.arange(len(d)), d)
def trim(d, th=0.003):
    nz = np.where(np.abs(d) > th)[0]
    return d[max(0, nz[0] - 16): nz[-1] + 64] if len(nz) else d
def fade(d, fi=0.002, fo=0.012):
    a, b = int(SR * fi), int(SR * fo)
    d = d.copy(); d[:a] *= np.linspace(0, 1, a); d[-b:] *= np.linspace(1, 0, b); return d
def level(d, target_db):
    # match short-term loudness: RMS of the loudest 60 ms window
    w = int(SR * .06); e = np.convolve(d * d, np.ones(w) / w, 'same'); r = np.sqrt(e.max()) + 1e-9
    g = 10 ** (target_db / 20) / r; d = d * g
    pk = np.abs(d).max()
    return d / pk * .95 if pk > .95 else d
def reverb(d, t=0.7, mix=.18, seed=1):
    rng = np.random.default_rng(seed); n = int(SR * t)
    ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 6.5, n)); ir[:int(SR*.01)] *= np.linspace(0, 1, int(SR*.01))
    ir /= np.sqrt((ir ** 2).sum())
    wet = np.convolve(d, ir)
    out = np.zeros(len(wet)); out[:len(d)] += d * (1 - mix); out += wet * mix
    return out
def lp(x, fc):  # one-pole low-pass with a cutoff that can change per sample
    fc = np.broadcast_to(fc, x.shape); a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a[i]) * x[i] + a[i] * s; y[i] = s
    return y
t = lambda dur: np.arange(int(SR * dur)) / SR
rng = np.random.default_rng(7)
def boom():
    T = t(1.4)
    f = 95 * np.exp(-T * 3.2) + 32; ph = 2 * np.pi * np.cumsum(f) / SR
    sub = np.sin(ph) * np.exp(-T * 3.0) * 1.0
    n = rng.standard_normal(len(T)); body = lp(n, 3200 * np.exp(-T * 4.5) + 140) * np.exp(-T * 3.6) * 3.2
    click = rng.standard_normal(len(T)) * np.exp(-T * 160) * .9
    crack = np.zeros(len(T)); idx = rng.choice(int(SR * .7), 70, replace=False) + int(SR * .02)
    crack[idx] = rng.standard_normal(70) * np.exp(-idx / SR * 4)
    crack = np.convolve(crack, np.exp(-np.arange(64) / 6))[:len(T)]; crack = crack - lp(crack, 1500)
    x = sub + body + click + crack * .8
    x = np.tanh(x * 1.6) / np.tanh(1.6)
    x[:int(SR * .004)] *= np.linspace(0, 1, int(SR * .004))
    return reverb(x, 1.0, .16)
def bell(f0, dur=0.9, br=1.0):
    T = t(dur); x = np.zeros(len(T))
    for m, a, dcy in [(1, 1, 4.5), (2.76, .45 * br, 7), (5.4, .25 * br, 11), (8.9, .12 * br, 16)]:
        x += a * np.sin(2 * np.pi * f0 * m * T) * np.exp(-T * dcy)
    x *= 1 - np.exp(-T * 900)
    return x
def coin():
    a = bell(1975, .09, .6); b = bell(2637, .5, .7)
    x = np.zeros(int(SR * .62)); x[:len(a)] += a * .9; s = int(SR * .07); x[s:s + len(b)] += b
    return reverb(x, .5, .14)
def gem():
    x = np.zeros(int(SR * .9))
    for k, f in enumerate([1319, 1661, 1976, 2637]):
        b = bell(f, .6, 1.1); s = int(SR * .055 * k); x[s:s + len(b)] += b * (1 - k * .12)
    sh = rng.standard_normal(len(x)) * np.exp(-np.arange(len(x)) / SR * 5); sh = sh - lp(sh, 6000)
    return reverb(x + sh * .08, .8, .22)
def star():
    return reverb(bell(1568, .8, .9), .7, .2)

# ---------- battle sounds (heroes' attacks and hits): warm, soft-edged, short ----------
from scipy.signal import butter, sosfilt
def bw(x, f, kind='low', order=4):
    return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)
def svf(x, fc, q=.7, mode='bp'):  # time-varying state-variable filter (12 dB/oct)
    fc = np.broadcast_to(np.asarray(fc, float), x.shape); y = np.zeros_like(x); lo = bd = 0.0; k = 1 / q
    for i in range(len(x)):
        f = 2 * np.sin(np.pi * min(fc[i], SR * .2) / SR)
        hi = x[i] - lo - k * bd; bd += f * hi; lo += f * bd
        y[i] = bd if mode == 'bp' else lo if mode == 'lp' else hi
    return y
def env(T, a, d):
    return (1 - np.exp(-T / max(a, 1e-4))) * np.exp(-T / d)
def warm_reverb(d, t_=.6, mix=.18):
    rng2 = np.random.default_rng(3); n = int(SR * t_)
    ir = bw(rng2.standard_normal(n), 3800) * np.exp(-np.linspace(0, 6.5, n)); ir[:int(SR * .012)] *= np.linspace(0, 1, int(SR * .012))
    ir /= np.sqrt((ir ** 2).sum()); wet = np.convolve(d, ir)
    out = np.zeros(len(wet)); out[:len(d)] += d * (1 - mix); out += wet * mix
    return out
def finish(x, t_=.6, mix=.18):
    return bw(warm_reverb(x, t_, mix), 7000, order=2)
def place(x, y, at):
    s = int(SR * at); n = min(len(y), len(x) - s)
    if n > 0: x[s:s + n] += y[:n]
    return x
def whoosh2(dur, f0, f1, q=1.2, shape=1.6):
    T = t(dur); fc = f0 * (f1 / f0) ** (T / dur)
    w = svf(rng.standard_normal(len(T)), fc, q, 'bp')
    return w * np.sin(np.pi * np.clip(T / dur, 0, 1)) ** shape
def pluck(f, dur, damp=.992):
    n = int(SR / f); buf = bw(rng.uniform(-1, 1, n * 3), 3000)[-n:].copy(); out = np.zeros(int(SR * dur))
    for i in range(len(out)):
        j = i % n; v = buf[j]; buf[j] = damp * .5 * (v + buf[(j + 1) % n]); out[i] = v
    return bw(out, 2200)
def atk_arrow():
    x = np.zeros(int(SR * .45))
    place(x, pluck(147, .3) * env(t(.3), .001, .1) * .9, 0)
    place(x, np.sin(2 * np.pi * np.cumsum(np.linspace(700, 1150, int(SR * .16))) / SR) * env(t(.16), .01, .06) * .12, .02)
    place(x, whoosh2(.26, 700, 2100, 1.4) * 1.1, .03)
    return finish(x, .45, .14)
def atk_bolt():
    T = t(.42); fcar = 760 * np.exp(-T * 7) + 180
    zap = np.sin(2 * np.pi * np.cumsum(fcar) / SR + 3 * np.sin(2 * np.pi * 57 * T)) * env(T, .002, .08) * .5
    cr = np.zeros(len(T)); idx = np.sort(rng.choice(int(SR * .28), 70, replace=False)); cr[idx] = rng.standard_normal(70) * np.exp(-idx / SR * 8)
    cr = bw(bw(np.convolve(cr, np.exp(-np.arange(48) / 6))[:len(T)], 1200, 'high', 2), 4200) * .9
    rum = bw(rng.standard_normal(len(T)), 220) * env(T, .01, .12) * 2.4
    return finish(bw(zap, 3500) + cr + rum, .6, .16)
def atk_slash():
    x = np.zeros(int(SR * .6))
    place(x, whoosh2(.17, 520, 3200, 2.0, 1.3) * 1.3, 0)
    T = t(.5); sh = np.zeros(len(T))
    for f, a, d in [(1760, .5, .2), (2637, .32, .14), (3520, .18, .09), (2217, .28, .26)]:
        sh += a * np.sin(2 * np.pi * f * T) * env(T, .008, d)
    place(x, bw(sh, 5000) * .3, .08)
    return finish(x, .55, .16)
def atk_magic():
    x = np.zeros(int(SR * .75))
    for k, f in enumerate([1047, 1319, 1568, 2093]):
        place(x, bell(f, .5, .55) * (.85 - k * .1), .042 * k)
    sh = bw(bw(rng.standard_normal(len(x)), 2600, 'high', 2), 6000) * env(t(len(x) / SR), .04, .16) * .05
    return finish(x * .5 + sh, .8, .24)
def atk_shadow():
    T = t(.48); fc = 220 + 900 * np.sin(np.pi * np.clip(T / .48, 0, 1)) ** 1.4
    w = svf(rng.standard_normal(len(T)), fc, 3.0, 'bp') * np.sin(np.pi * np.clip(T / .48, 0, 1)) ** 1.5 * 1.1
    sub = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-T * 2) + 50) / SR) * np.sin(np.pi * np.clip(T / .48, 0, 1)) * .35
    return finish(w + sub, .7, .2)
def hit():
    T = t(.28); body = np.sin(2 * np.pi * np.cumsum(165 * np.exp(-T * 22) + 55) / SR) * env(T, .0008, .075)
    snap = bw(rng.standard_normal(len(T)), 2400) * env(T, .0005, .014) * 1.1
    return finish(np.tanh((body + snap) * 1.15), .3, .08)
def special():
    x = np.zeros(int(SR * .6))
    for k, f in enumerate([392, 494, 587, 784]):
        tt = t(.6 - .055 * k); tone = (np.sin(2 * np.pi * f * tt) * .7 + np.sin(2 * np.pi * f * 2 * tt) * .12) * env(tt, .006, .18)
        place(x, tone, .055 * k)
    place(x, whoosh2(.45, 400, 2400, 1.1) * .6, 0)
    return finish(x * .5, .8, .22)
def ult():
    T = t(1.2); x = np.zeros(len(T))
    for f in [98, 147, 196, 247, 294]:   # a G major swell from detuned saws through an opening filter
        for dt in (-.005, .005):
            ph = (f * (1 + dt) * T) % 1; x += (2 * ph - 1) * .11
    x = svf(x, 180 + 2300 * (T / 1.2) ** 2, .9, 'lp') * np.clip(T / .85, 0, 1) ** 2 * np.where(T > 1.0, np.exp(-(T - 1.0) * 10), 1)
    x += whoosh2(1.0, 300, 2000, 1.0, 2.2) * .5 * np.pad(np.ones(int(SR * 1.0)), (0, len(T) - int(SR * 1.0)))[:len(T)] if False else 0
    r = whoosh2(1.0, 300, 2000, 1.0, 2.2) * .5; x[:len(r)] += r
    return finish(x, 1.1, .26)
def ult_hit():
    T = t(1.3); sub = np.sin(2 * np.pi * np.cumsum(85 * np.exp(-T * 4) + 36) / SR) * env(T, .001, .32)
    body = svf(rng.standard_normal(len(T)), 900 * np.exp(-T * 5) + 110, .8, 'lp') * env(T, .001, .16) * 2.2
    x = np.tanh((sub + body) * 1.1) * .9
    for k, fq in enumerate([1047, 1568, 2093]):
        place(x, bell(fq, .7, .6) * .22, .07 + k * .05)
    return finish(x, 1.1, .22)
S = {}  # name: (samples, level dB)
S['pop'] = (load(K + 'drop_003.wav'), -9)
S['flag'] = (load(K + 'toggle_002.wav'), -12)
S['unflag'] = (load(K + 'back_002.wav'), -14)
S['crack'] = (load(K + 'glass_002.wav'), -11)
S['shatter'] = (load(K + 'glass_004.wav'), -12)
S['locked'] = (load(K + 'error_008.wav'), -13)
S['reward'] = (load(K + 'confirmation_001.wav'), -9)
S['key'] = (load(K + 'confirmation_002.wav'), -9)
S['combo'] = (load(K + 'confirmation_003.wav'), -10)
S['booster'] = (load(K + 'maximize_002.wav'), -10)
S['shield'] = (load(K + 'maximize_009.wav'), -10)
S['lose'] = (load(K + 'error_006.wav'), -10)
S['nope'] = (load(K + 'error_004.wav'), -13)
S['ui'] = (load(K + 'select_002.wav'), -15)
S['open'] = (load(K + 'maximize_006.wav'), -14)
S['close'] = (load(K + 'minimize_008.wav'), -15)
S['tick'] = (load(K + 'tick_002.wav'), -16)
S['boom'] = (bw(boom(), 5200, order=2), -5)
S['coin'] = (coin(), -11)
S['gem'] = (gem(), -10)
S['star'] = (star(), -9)
S['atk_arrow'] = (atk_arrow(), -16)
S['atk_bolt'] = (atk_bolt(), -16)
S['atk_slash'] = (atk_slash(), -16)
S['atk_magic'] = (atk_magic(), -15)
S['atk_shadow'] = (atk_shadow(), -15)
S['hit'] = (hit(), -14)
S['special'] = (special(), -14)
S['ult'] = (ult(), -13)
S['ult_hit'] = (ult_hit(), -9)
parts, table, pos = [], {}, 0
gap = np.zeros(int(SR * .05))
for k, (d, db) in S.items():
    d = fade(level(trim(d), db))
    table[k] = [round(pos / SR, 4), round(len(d) / SR, 4)]
    parts += [d, gap]; pos += len(d) + len(gap)
out = np.concatenate(parts)
sf.write('/home/claude/minesweeper/audio/sfx.wav', out, SR, subtype='PCM_16')
print(json.dumps(table)); print('total', round(len(out) / SR, 2), 's')
