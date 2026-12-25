# Soundtrack for the film: a soft hand-drum groove with a plucked bass, plus one small sound per cue in out/cues.json.
# Everything is synthesised here; nothing is sampled.
import json, sys, wave
import numpy as np
from scipy.signal import butter, lfilter

SR = 48000
d = json.load(open(sys.argv[1]))
DUR = d['dur']
N = int(round(DUR * SR))
mus = np.zeros(N + SR)
sfx = np.zeros(N + SR)
rng = np.random.default_rng(7)

def env(n, a=0.002, r=8.0):
    t = np.arange(n) / SR
    return np.minimum(1.0, t / a) * np.exp(-t * r)

def put(buf, t, x, g=1.0):
    i = int(round(t * SR))
    if i < 0 or i >= len(buf): return
    x = x[: len(buf) - i]
    buf[i:i + len(x)] += x * g

def band(x, lo, hi, order=2):
    b, a = butter(order, [lo / (SR / 2), hi / (SR / 2)], btype='band')
    return lfilter(b, a, x)

def low(x, hz, order=2):
    b, a = butter(order, hz / (SR / 2))
    return lfilter(b, a, x)

def tone(f, dur, r=8.0, a=0.003, h2=0.0, h3=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + h2 * np.sin(4 * np.pi * f * t) + h3 * np.sin(6 * np.pi * f * t)
    return x * env(n, a, r)

def sweep(f0, f1, dur, r=6.0, a=0.004, curve=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; u = (t / dur) ** curve
    f = f0 + (f1 - f0) * u
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, a, r)

def noise(dur, r=20.0, a=0.002):
    n = int(dur * SR)
    return rng.standard_normal(n) * env(n, a, r)

# ---------- drums ----------
def dum():
    n = int(.42 * SR); t = np.arange(n) / SR
    f = 62 + 70 * np.exp(-t * 34)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8.5)
    return x + np.pad(.2 * band(noise(.03, 70), 300, 1800), (0, n - int(.03 * SR)))

def tek():
    x = band(noise(.14, 34), 1900, 6200) * 1.4
    x[: int(.09 * SR)] += .55 * tone(880, .09, 46)
    return x

def ka():
    return band(noise(.07, 60), 3200, 8200)

def pluck(f, dur=.75):
    n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for k in range(1, 11):
        x += (1.0 / k ** 1.15) * np.sin(2 * np.pi * f * k * (1 + .0006 * k * k) * t) * np.exp(-t * (2.6 + 1.5 * k))
    x[: int(.012 * SR)] += .25 * rng.standard_normal(int(.012 * SR)) * np.linspace(1, 0, int(.012 * SR))
    return low(x, 2600) * np.minimum(1, t / .002)

BPM = 104.0
STEP = 60.0 / BPM / 2            # an eighth note
BAR = STEP * 8
START, STOP = 1.25, DUR - 1.15   # the groove enters with the title and stops for the last hit
D2, A2, C3, BB2, G2 = 73.42, 110.0, 130.81, 116.54, 98.0
bass_bars = [[(0, D2), (3, D2), (4, A2)], [(0, D2), (3, D2), (6, C3)], [(0, D2), (3, D2), (4, A2)], [(0, BB2), (3, BB2), (4, A2), (6, G2)]]
bar = 0
t = START
while t < STOP - .05:
    fill = bar % 4 == 3
    for s in range(8):
        ts = t + s * STEP
        if ts >= STOP: break
        sw = .012 if s % 2 else 0.0              # a touch of swing on the off-beats
        if s in (0, 4): put(mus, ts, dum(), .95 if s == 0 else .8)
        if s in (1, 3, 6): put(mus, ts + sw, tek(), .5)
        if s in (2, 5, 7): put(mus, ts + sw, ka(), .16)
        if fill and s == 7:
            put(mus, ts + STEP / 2, tek(), .34)
    for s, f in bass_bars[bar % 4]:
        ts = t + s * STEP
        if ts < STOP: put(mus, ts, pluck(f), .5)
    t += BAR; bar += 1
# quieter under the opening seconds of each new idea would be fussy; one steady level reads better on a TV
mus *= .50

# ---------- one sound per cue ----------
def bell(f, dur=.6, r=7.0):
    return tone(f, dur, r, .002, .35, .12)

def s_pop(): return sweep(420, 980, .09, 30) * .8
def s_tap(): return tone(1250, .05, 70) * .8
def s_whoosh():
    n = int(.36 * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n) * np.sin(np.pi * t / .36) ** 2
    return .9 * (.55 * band(x, 500, 1600) + .45 * band(x, 1600, 4200))
def s_buzz():
    x = np.zeros(int(.5 * SR)); put(x, 0, sweep(150, 62, .14, 14), 1.0); put(x, .012, bell(988, .22, 16), .55); put(x, .075, bell(1319, .36, 11), .6); return x
def s_right():
    x = np.zeros(int(.9 * SR))
    for i, f in enumerate([880.0, 1174.66, 1760.0]): put(x, i * .07, bell(f, .6, 7.5), .55)      # A D A over the bass on D
    return x
def s_wrong():
    x = np.zeros(int(.5 * SR))
    for i, f in enumerate([196.0, 147.0]):
        n = int(.2 * SR); t = np.arange(n) / SR
        y = sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 3, 5, 7)) * np.minimum(1, t / .004) * np.exp(-t * 9)
        put(x, i * .15, low(y, 1700), .5)
    return x
def s_drop(): return sweep(110, 48, .26, 12) * 1.0
def s_title():
    x = np.zeros(int(1.6 * SR)); put(x, 0, dum(), 1.1)
    for f, g in [(587.33, .5), (739.99, .42), (880.0, .42), (1174.66, .3)]: put(x, .01, bell(f, 1.5, 3.2), g)
    put(x, 0, band(noise(.5, 7), 3500, 9000), .22); return x
def s_scan():
    n = int(1.05 * SR); t = np.arange(n) / SR; f = 760 + 520 * (.5 - .5 * np.cos(2 * np.pi * t / 1.05))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 1.05) * (.6 + .4 * np.sin(2 * np.pi * 11 * t)) * .5
def s_ok():
    x = np.zeros(int(.4 * SR)); put(x, 0, bell(1568, .12, 26), .6); put(x, .09, bell(2093, .26, 14), .6); return x
def s_key():
    x = np.zeros(int(.05 * SR)); put(x, 0, band(noise(.02, 160), 1800, 7000), 1.4); put(x, 0, tone(2100, .03, 90), .5); return x
def s_arm():
    x = np.zeros(int(.6 * SR))
    for i, f in enumerate([587.33, 739.99, 880.0, 1174.66]): put(x, i * .05, bell(f, .3, 13), .5)
    return x
def s_stamp():
    x = np.zeros(int(.4 * SR)); put(x, 0, sweep(170, 55, .2, 16), 1.1); put(x, 0, low(noise(.09, 38), 2400), .7); return x
def s_ice():
    n = int(.85 * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for f, g in [(2637, 1.0), (3136, .8), (3951, .6), (5274, .35)]:
        x += g * np.sin(2 * np.pi * f * (1 - .05 * t) * t) * np.exp(-t * (5 + f / 1500))
    return x * (.65 + .35 * np.sin(2 * np.pi * 23 * t)) * np.minimum(1, t / .003) * .34
def s_thud():
    x = np.zeros(int(.3 * SR)); put(x, 0, sweep(210, 84, .16, 20), .9); put(x, 0, low(noise(.06, 50), 900), .7); return x
def s_rewind():
    n = int(.55 * SR); t = np.arange(n) / SR; f = 380 + 900 * (t / .55) ** 1.6 + 30 * np.sin(2 * np.pi * 18 * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .55) ** .8 * .6
def s_shield():
    x = np.zeros(int(.7 * SR))
    for f, g in [(1760, .6), (2640, .4), (3520, .25)]: put(x, 0, tone(f, .6, 7), g)
    return x * .8
def s_ting():
    x = np.zeros(int(.9 * SR))
    for f, g, r in [(2100, .6, 6), (3170, .45, 7.5), (4230, .3, 9), (5890, .2, 12)]: put(x, 0, tone(f, .85, r, .001), g)
    put(x, 0, band(noise(.03, 90), 2500, 9000), .5); return x * .8
def s_swipe():
    n = int(.22 * SR); t = np.arange(n) / SR
    return band(rng.standard_normal(n) * np.sin(np.pi * t / .22) ** 2, 1800, 6500) * .9
def s_coin():
    x = np.zeros(int(.5 * SR)); put(x, 0, bell(987.77, .09, 30), .55); put(x, .07, bell(1318.5, .4, 9), .6); return x
def s_win():
    x = np.zeros(int(1.8 * SR))
    for i, f in enumerate([587.33, 739.99, 880.0, 1174.66]): put(x, i * .09, bell(f, .9, 5), .5)
    for f in (880.0, 1174.66, 1479.98): put(x, .36, bell(f, 1.3, 3.2), .34)
    return x
def s_tick(): return tone(1150, .06, 55, .001, .3) * .8
def s_gold():
    x = np.zeros(int(1.0 * SR))
    for i, f in enumerate([1174.66, 1479.98, 1760.0, 2349.32]): put(x, i * .06, bell(f, .7, 6.5), .42)
    return x

SOUNDS = {'pop': (s_pop, .30), 'tap': (s_tap, .26), 'whoosh': (s_whoosh, .24), 'buzz': (s_buzz, .46), 'right': (s_right, .36), 'wrong': (s_wrong, .50), 'drop': (s_drop, .55),
          'title': (s_title, .55), 'scan': (s_scan, .16), 'ok': (s_ok, .24), 'key': (s_key, .22), 'arm': (s_arm, .36), 'stamp': (s_stamp, .55), 'ice': (s_ice, .6), 'thud': (s_thud, .5),
          'rewind': (s_rewind, .30), 'shield': (s_shield, .46), 'ting': (s_ting, .42), 'swipe': (s_swipe, .26), 'coin': (s_coin, .36), 'win': (s_win, .42), 'tick': (s_tick, .30), 'gold': (s_gold, .40)}
missing = sorted({c['n'] for c in d['cues']} - set(SOUNDS))
if missing: sys.exit('no sound for: ' + ', '.join(missing))
for c in d['cues']:
    f, g = SOUNDS[c['n']]
    put(sfx, c['t'], f(), g * c['v'])

mix = (mus + sfx)[:N]
fade = int(.5 * SR); mix[-fade:] *= np.linspace(1, 0, fade) ** 1.5
mix = np.tanh(mix * 1.15) / 1.15                       # soft ceiling for the few moments where hits coincide
peak = np.abs(mix).max(); mix *= 10 ** (-1.5 / 20) / peak
st = np.repeat((mix * 32767).astype(np.int16)[:, None], 2, axis=1)
w = wave.open(sys.argv[2], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes()); w.close()
rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
print('seconds %.2f  peak before %.2f  music rms %.1f dB  effects rms %.1f dB  mix rms %.1f dB' % (N / SR, peak, rms(mus[:N]), rms(sfx[:N]), rms(mix)))

if len(sys.argv) > 3:      # balance report: each effect's level against the groove in the same 150 ms, in the 700-6000 Hz band where the ear picks it out
    mb, sb = band(mus[:N], 700, 6000), band(sfx[:N], 700, 6000); out = {}
    for c in d['cues']:
        i = int(c['t'] * SR); j = min(N, i + int(.15 * SR))
        out.setdefault(c['n'], []).append((rms(sb[i:j]) - rms(mb[i:j]), rms(sfx[i:j]) - rms(mus[i:j])))
    for k in sorted(out): print('%-7s x%-2d  band %+5.1f dB   full %+5.1f dB' % (k, len(out[k]), np.median([v[0] for v in out[k]]), np.median([v[1] for v in out[k]])))
