"""Sound for Thin Section No. 001 — Where does an olive keep its oil? (v1.1, 59 s)
George's narration (voice/narration.wav) over a quiet score on a 96 bpm grid and the mill's foley, both placed on the edit's clock.

Reads events.json (window.EV exported by events.mjs, times already in edit seconds). Writes out/mix.wav and out/cues.json.
usage:  LIB=<library> <LIB>/.venv/bin/python mix_en.py
"""
import json, os, sys
import numpy as np, soundfile as sf
LIB = os.environ['LIB']
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, t_, env_exp, whoosh, thump, pop, ding, brown

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'events.json')))
EDIT = float(D['dur']); EV = D['ev']; FULL = 59.0            # the film, then the end card to 59 s
N = int((FULL + .5) * SR)
rng = np.random.default_rng(11)
BPM = 96; BEAT = 60 / BPM; BAR = 4 * BEAT                    # 21 bars of film, 3 of end card
bar = lambda m, b=1: (m - 1) * BAR + (b - 1) * BEAT
tm = next(e for e in EV if e['type'] == 'tmap')
TAU = lambda ft: float(np.interp(ft, tm['ft'], tm['tau']))   # a time of the original animation → the edit's clock
def thin(evs, gap):                                          # sped-up passages: keep hits at least `gap` apart
    out, last = [], -9
    for e in evs:
        if e['t'] - last >= gap: out.append(e); last = e['t']
    return out
_ev = lambda k: [e for e in EV if e['type'] == k]
GAP = {'roll': .2, 'hammer': .17, 'tick': .045}
ev = lambda k: thin(_ev(k), GAP[k]) if k in GAP else _ev(k)
one = lambda k: _ev(k)[0]
curve = {e['name']: (e['dt'], np.array(e['v'])) for e in EV if e['type'] == 'curve'}
def crv(name, t):
    dt, v = curve[name]; return np.interp(t, np.arange(len(v)) * dt, v)

# ───────────────── score ─────────────────
CH = [['D3', 'F3', 'A3', 'C4', 'E4'], ['Bb2', 'F3', 'A3', 'D4'], ['G2', 'F3', 'Bb3', 'D4'], ['A2', 'E3', 'G3', 'D4']]   # Dm9 | Bbmaj7 | Gm7 | Asus4
CHB = [['D3', 'F3', 'A3', 'C4', 'E4'], ['Bb2', 'F3', 'A3', 'D4'], ['G2', 'F3', 'Bb3', 'D4'], ['A2', 'E3', 'G3', 'C#4']]
up = lambda p, k: S.name(S.midi(p) + k)
low = lambda p: up(p, -12) if S.midi(p) > 45 else p
sc = []
def n(t, inst, p, d, v, pan=0., **kw): sc.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))
for mm in range(1, 22):                                       # v1.1: bars 8 and 9 are new (the crusher opened up); from bar 10 on it is the v1.0 score, two bars later
    m = mm if mm <= 7 else {8: 7, 9: 6}.get(mm, mm - 2)        # the v1.0 bar this one plays like
    ch = CH[(mm - 1) % 4] if mm <= 9 else (CHB if m >= 11 else CH)[(m - 1) % 4]; t0 = bar(mm)
    vib = [p for p in ch[1:] if S.midi(p) >= S.midi('F3')]
    if m <= 5:                                                # inside the olive: airy vibraphone + glockenspiel
        for i, p in enumerate(vib): n(t0 + i * .06, 'vibraphone', up(p, 12) if S.midi(p) < 60 else p, BAR * .9, .3, -.3 + .2 * i)
        mel = [(0, 'A5', .42), (2, 'D6', .36), (3, 'C6', .3)] if m % 2 else [(0, 'F5', .38), (2, 'A5', .34)]
        for b, p, v in mel: n(t0 + b * BEAT, 'glockenspiel', p, 1.6, v, .25)
    elif m <= 7:                                              # washer + crusher: bass + marimba
        n(t0, 'cellos_pizz', low(ch[0]), .5, .68, -.1); n(t0 + 2 * BEAT, 'cellos_pizz', low(ch[0]), .5, .52, -.1)
        arp = [up(p, 12) for p in ch[1:]] + [up(ch[1], 24)]; step = .5 if m == 6 else .25
        for i in range(int(4 / step)):
            if m == 6 and i % 4 == 3: continue
            n(t0 + i * step * BEAT, 'marimba', arp[i % len(arp)], .3, .4 if i % 2 == 0 else .28, .3 * (1 if i % 2 else -1))
    elif m <= 10:                                             # malaxer: slow pizzicato, harp
        n(t0, 'cellos_pizz', low(ch[0]), 1.0, .6, -.15); n(t0 + 2 * BEAT, 'cellos_pizz', ch[1], 1.0, .42, .1)
        for i, p in enumerate(ch[1:]): n(t0 + BEAT * .5 + i * .14, 'harp', up(p, 12), 2.0, .36, .35 - .15 * i)
        if m == 10: n(t0 + BEAT * 2, 'glockenspiel', 'A6', 1.5, .28, 0)
    elif m <= 14:                                             # decanter: low drone + bowed vibraphone
        n(t0, 'cellos', 'D2' if m % 2 else 'A2', BAR * .98, .5, 0, attack=.4)
        n(t0, 'vibraphone_bowed', 'A4' if m % 2 else 'F4', BAR * .9, .3, .2, attack=.5)
        if m in (12, 13):
            for i in range(8): n(t0 + i * .5 * BEAT, 'marimba', ['D4', 'A4', 'F4', 'A4'][i % 4], .25, .26, -.2)
    elif m <= 16:                                             # separator: vibraphone + marimba
        n(t0, 'cellos_pizz', low(ch[0]), .6, .58, -.1)
        for i, p in enumerate(vib): n(t0 + i * .05, 'vibraphone', up(p, 12) if S.midi(p) < 60 else p, BAR * .8, .28, -.2 + .15 * i)
        for i in range(8): n(t0 + i * .5 * BEAT, 'marimba', up(ch[1 + i % (len(ch) - 1)], 12), .25, .28 if i % 2 else .36, .3 * (1 if i % 2 else -1))
    else:                                                     # tank and bottle: harp + glock
        for i, p in enumerate(ch[1:]): n(t0 + i * .18, 'harp', up(p, 12), 2.2, .38, .3 - .15 * i)
        if m < 19: n(t0 + BEAT * 2, 'glockenspiel', up(ch[2], 24), 1.4, .3, .2)
# the end card. Sonic logo: two glass taps (the two cuts), then a fifth on the vibraphone as the light comes on behind the slide
LOGO = EDIT + .92
for i, p in enumerate(['D3', 'A3', 'D4', 'E4', 'A4']): n(LOGO + i * .07, 'harp', up(p, 12), 3.2, .4, .3 - .15 * i)
n(LOGO, 'vibraphone', 'D5', 4.5, .42, -.15); n(LOGO + .03, 'vibraphone', 'A5', 4.5, .36, .15)
n(LOGO, 'cellos', 'D2', 4.6, .4, 0, attack=.5)
for i, p in enumerate(['D4', 'A4', 'D5']): n(EDIT + 5.12 + i * .08, 'harp', p, 2.4, .46, .2 - .2 * i)      # the wordmark
n(EDIT + 5.2, 'glockenspiel', 'A6', 2.5, .46, 0); n(EDIT + 5.22, 'vibraphone', 'D5', 2.0, .4, 0)
# sounds that belong to the score: the oil ring lights, the disc wave rises
n(one('oil')['t'], 'glockenspiel', 'A6', 2.0, .42, 0); n(one('oil')['t'] + .02, 'vibraphone', 'A5', 2.0, .3, 0)
for e in ev('tick'):
    if e.get('v') is None: n(e['t'], 'glockenspiel', S.name(S.midi('A5') + [0, 2, 3, 5, 7, 8, 10][e['k'] % 7] + 12 * (e['k'] // 7)), .6, .15 + .008 * e['k'], .3)
mus = S.render(sc, dur=N / SR, master=False)
mus = S.room(mus, size=.45, mix=.18)
mus = mus[:N]

# ───────────────── foley ─────────────────
fx = np.zeros((N, 2), np.float32)
def noise(d): return rng.standard_normal(int(d * SR))
def swish(d, f0, f1, v=1.):
    x = noise(d); out = np.zeros_like(x); hop = 480
    for i in range(0, len(x), hop):
        f = f0 + (f1 - f0) * (i / len(x)); seg_ = bp(x[max(0, i - 2000):i + hop], f * .8, f * 1.25); out[i:i + hop] = seg_[-len(out[i:i + hop]):]
    tt = t_(d)[:len(out)]; env = np.minimum(1, tt / .04) * np.exp(-np.maximum(0, tt - d * .4) / (d * .3))
    return out * env / (np.abs(out).max() + 1e-9) * v
def knock(f=180, v=1., ring=(1200, 2300)):
    d = .35; tt = t_(d)
    body = np.sin(2 * np.pi * f * tt) * np.exp(-tt / .05)
    tr = hp(noise(d), 1500) * np.exp(-tt / .004)
    rg = sum(np.sin(2 * np.pi * fr * tt + i) * np.exp(-tt / (.06 / (i + 1))) for i, fr in enumerate(ring)) * .35
    x = body + tr * .6 + rg; return x / np.abs(x).max() * v
def metal_hit(v=1.):
    d = .25; tt = t_(d)
    x = hp(noise(d), 800) * np.exp(-tt / .012) * .8 + sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt / tau) * g for f, g, tau in [(1730, .5, .05), (2910, .35, .03), (4410, .25, .02)]) + np.sin(2 * np.pi * 95 * tt) * np.exp(-tt / .04) * .7
    return x / np.abs(x).max() * v
def wood(v=1.):
    d = .08; tt = t_(d); f = 900 + 500 * rng.random()
    x = np.sin(2 * np.pi * f * tt) * np.exp(-tt / .012) + bp(noise(d), 1500, 4000) * np.exp(-tt / .006) * .5
    return x / np.abs(x).max() * v
def plopf(v=1., f0=420, f1=900):
    d = .12; tt = t_(d); f = f0 + (f1 - f0) * (tt / d)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .03); return x * v
def bed(t0, t1, lo, hi, v, fade=.4, amp=None):
    a, b = int(t0 * SR), min(N, int(t1 * SR)); x = bp(noise((b - a) / SR + .1), lo, hi)[:b - a]
    tt = np.arange(b - a) / SR; env = np.minimum(1, tt / fade) * np.minimum(1, (tt[-1] - tt) / fade)
    if amp is not None: env = env * amp(t0 + tt)
    x = x / (np.abs(x).max() + 1e-9) * env * v
    fx[a:b, 0] += x; fx[a:b, 1] += x
def hum(t0, t1, fn_f, fn_a, v, harm=(1, .5, .25)):
    a, b = int(t0 * SR), min(N, int(t1 * SR)); tt = t0 + np.arange(b - a) / SR
    ph = 2 * np.pi * np.cumsum(fn_f(tt)) / SR
    x = sum(g * np.sin(ph * (k + 1)) for k, g in enumerate(harm)) * fn_a(tt) * v
    fx[a:b, 0] += x; fx[a:b, 1] += x

rt = lp(brown(N / SR), 400)[:N]; rt = rt / np.abs(rt).max() * .012     # room tone
fx[:, 0] += rt; fx[:, 1] += rt
for e in ev('pulse'): add(fx, thump(.5 * e.get('v', 1), 58), e['t'], .55)
for e in ev('whoosh'): add(fx, whoosh(min(e.get('d', 1.5), 1.8), e.get('v', 1)), e['t'], .5)
for e in ev('cut'): add(fx, swish(.6, 2500, 6500, e.get('v', 1)), e['t'], .32)
fan = one('fan'); bed(fan['t'], fan['t1'], 200, 1800, .09, fade=.5)
w = one('water'); bed(w['t'], w['t1'], 300, 2500, .05, fade=.5)
for i in range(12):
    t = w['t'] + i * (w['t1'] - w['t']) / 12 + .05 * rng.random(); add(fx, plopf(.12, 600 + 400 * rng.random(), 1500), t, .5, .4)
for e in ev('roll'): add(fx, wood(e['v'] * .5), e['t'], .5, e.get('pan', 0))
H0, H1 = TAU(20.3), TAU(31.0)
hum(H0, H1, lambda t: 48 + 0 * t, lambda t: np.clip((t - H0) / .4, 0, 1) * np.clip((H1 - t) / .5, 0, 1), .035)
for e in ev('hammer'): add(fx, metal_hit(.6 * e['v'] + .2), e['t'], .4, .1)
sq = one('squelch'); bed(sq['t'], sq['t1'], 120, 700, .07, fade=.3, amp=lambda t: .6 + .4 * np.sin(2 * np.pi * 2.2 * t) ** 2)
sl = one('slosh'); bed(sl['t'], min(sl['t1'], TAU(41.25)), 80, 500, .08, fade=.8, amp=lambda t: .5 + .5 * np.sin(2 * np.pi * .3 * 2 * t) ** 2)
for e in ev('ding'): add(fx, ding(.5), e['t'], .22)
for e in ev('plop'): add(fx, plopf(.6 * e.get('v', 1)), e['t'], .55, e.get('pan', 0))
for e in ev('lift'): add(fx, whoosh(.8, .7 * e.get('v', 1)), e['t'], .38)
for e in ev('land'): add(fx, knock(160, e.get('v', 1)), e['t'], .48)
for e in ev('slide'): add(fx, swish(1.0, 800, 2500, .7 * e.get('v', 1)), e['t'], .3)
B0, B1 = TAU(43.75), TAU(58.5)                                         # rotation hums follow the speed curves (pitch and level from rev/s)
hum(B0, B1, lambda t: 55 + 70 * crv('bowl', t), lambda t: np.clip(crv('bowl', t) / .55, 0, 1) * np.clip((B1 - t) / .9, 0, 1), .07, harm=(1, .6, .35, .2))
bed(B0, B1, 500, 3000, .03, fade=.8, amp=lambda t: np.clip(crv('bowl', t) / .55, 0, 1))
sw = one('swell'); add(fx, whoosh(1.8, .5), sw['t'], .3)
sd = one('slow'); add(fx, swish(1.5, 1800, 300, .6), sd['t'], .33)
P0, P1 = TAU(57.8), TAU(67.5)
hum(P0, P1, lambda t: 220 + 260 * crv('sep', t), lambda t: np.clip(crv('sep', t) / .5, 0, 1) * np.clip((P1 - t) / .5, 0, 1), .03, harm=(1, .3, .15))
for e in ev('tick'):
    d = .06; tt = t_(d); x = np.sin(2 * np.pi * (3200 + 40 * e['k']) * tt) * np.exp(-tt / .01); add(fx, x * e.get('v', 1), e['t'], .2, .2)
po = one('pour')
for i in range(int((po['t1'] - po['t']) * 7)):
    add(fx, plopf(.35, 250 + 120 * rng.random(), 520 + 200 * rng.random()), po['t'] + i / 7 + .03 * rng.random(), .5, .3)
bed(po['t'], po['t1'], 300, 1500, .04, fade=.3)
add(fx, ding(.6), one('glass')['t'], .28, .3)
for e in ev('label'):
    d = .05; tt = t_(d); x = np.sin(2 * np.pi * 2600 * tt) * np.exp(-tt / .008); add(fx, x, e['t'], .05)
# the end card: two glass taps, a soft rise as the light comes on
def tap(f, v):
    d = .22; tt = t_(d); x = sum(np.sin(2 * np.pi * f * k * tt) * np.exp(-tt / (.05 / k)) * g for k, g in [(1, 1), (2.76, .45), (5.4, .2)]) + hp(noise(d), 4000) * np.exp(-tt / .003) * .5
    return x / np.abs(x).max() * v
add(fx, tap(2350, .8), EDIT + .5, .34, -.2); add(fx, tap(2640, .8), EDIT + .68, .34, .2)
add(fx, whoosh(1.4, .5), EDIT + .5, .26)
tt = np.arange(N) / SR
fx_gate = np.clip((EDIT - .25 - tt) / .3, 0, 1) + (tt > EDIT + .3)      # the mill goes quiet under the dip before the end card
fx_room = np.stack([rt, rt], 1)[:N]
fx = (fx - fx_room) * np.clip(fx_gate, 0, 1)[:, None] + fx_room

# ───────────────── mix ─────────────────
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
mus *= .1 / rms(mus); fx *= .08 / rms(fx)
bedmix = mus * 1.0 + fx * .85
lo = np.stack([lp(bedmix[:, c], 120) for c in range(2)], 1)
bedmix = bedmix - lo * .3                                              # keep the low end lean
v, vsr = sf.read(os.path.join(HERE, 'voice', 'narration.wav'), dtype='float32')
assert vsr == SR, (vsr, SR)
if v.ndim > 1: v = v.mean(1)
voice = np.zeros(N, np.float32); voice[:min(N, len(v))] = v[:N]
env = lp(np.abs(voice), 5); env = np.clip(env / (np.percentile(env, 92) + 1e-9), 0, 1)     # where George speaks
speak = env > .25
g = rms(voice[speak]) / rms(bedmix[speak].mean(1)) * 10 ** (-12.5 / 20)                    # the bed sits 12.5 dB under the voice…
duck = 1 - .26 * env                                                                       # …and dips a little more on each phrase
mix = bedmix * g * duck[:, None] + np.stack([voice, voice], 1)
mix = np.stack([limit(mix[:, c] * .9, .95) for c in range(2)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix[:int(FULL * SR)].astype(np.float32), SR, subtype='FLOAT')
sf.write(os.path.join(HERE, 'out', 'bed.wav'), (bedmix * g)[:int(FULL * SR)].astype(np.float32), SR, subtype='FLOAT')
cues = [dict(t0=e['t'], t1=e['t1'], text=e['text']) for e in _ev('sub')]
json.dump(cues, open(os.path.join(HERE, 'out', 'cues.json'), 'w'), ensure_ascii=False)
print('instruments:', sorted({e['inst'] for e in sc}))
print('\n'.join(S.credits(sorted({e['inst'] for e in sc}))))
print('bed gain', round(g, 3), '| voice rms', round(20 * np.log10(rms(voice[speak])), 1), 'dB | bed rms under speech', round(20 * np.log10(rms((bedmix * g)[speak].mean(1))), 1), 'dB')
print('mix ok', mix.shape[0] / SR, 's')
