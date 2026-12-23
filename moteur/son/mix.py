"""Le son d'un film : la voix (voice/narration.wav) sur une musique discrète et les bruitages de chaque étape, tous sur l'horloge du film.
Même écriture musicale et mêmes bruitages que les No. 004 à 009. Lit construit/events.json (écrit par outils/preparer.py) et la partie « musique » de film.json. Écrit construit/mix.wav et construit/bed.wav.
usage : LIB=<bibliothèque de sons> <LIB>/.venv/bin/python mix.py <dossier du film>
LIB est le dépôt lemo-opuscar à la version de pipeline/LEMO_VERSION : seuls son échantillonneur d'instruments et ses sons de base servent ici, rien pour l'image.

musique : {"styles": "air slow*2 air*3 walk*5 spin*4 walk drone*5 still*3"} (une mesure par mot ; viser 2,3 à 2,9 s par mesure), et au besoin "accords", "accords_fin" (4 listes de notes), "mesures_fin".
sons : {"type", "t", ...} avec type parmi whoosh, cut, slide, roll, crack, plop, ding, lift, land, tick, snap, beat, squeeze (v = force, pan), bed (t1, lo, hi, v, mod), hum (t1, f, v, harm), pour (t1)."""
import json, os, sys
import numpy as np, soundfile as sf
LIB = os.environ['LIB']
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, bp, lp, hp, add, compress, limit, t_, env_exp, whoosh, thump, pop, ding, brown

FILM = os.path.abspath(sys.argv[1]); HERE = os.path.join(FILM, 'construit')
D = json.load(open(os.path.join(HERE, 'events.json'))); J = json.load(open(os.path.join(HERE, 'film.json'), encoding='utf-8')); MU = J.get('musique', {})
STY = [w.split('*')[0] for w in MU.get('styles', 'air*2 slow*5 walk*7 spin*5 slow*2 still*3').split() for _ in range(int((w.split('*') + ['1'])[1]))]
EDIT = float(D['dur']); EV = D['ev']; END = float(J['TOTAL']) - float(J['EDIT']); FULL = EDIT + END      # the film, then the end card
N = int((FULL + .5) * SR)
rng = np.random.default_rng(12)
BAR = EDIT / len(STY); BEAT = BAR / 4                          # une mesure par style, puis la carte de fin
bar = lambda m, b=1: (m - 1) * BAR + (b - 1) * BEAT
def thin(evs, gap):
    out, last = [], -9
    for e in evs:
        if e['t'] - last >= gap: out.append(e); last = e['t']
    return out
_ev = lambda k: [e for e in EV if e['type'] == k]
GAP = {'roll': .16, 'crack': .14, 'tick': .1}
ev = lambda k: thin(_ev(k), GAP[k]) if k in GAP else _ev(k)

# ───────────────── score: one colour per step of the process ─────────────────
CH = MU.get('accords') or [['F3', 'A3', 'C4', 'E4', 'G4'], ['D3', 'F3', 'A3', 'C4'], ['Bb2', 'F3', 'A3', 'D4'], ['C3', 'F3', 'G3', 'Bb3']]   # Fmaj9 | Dm7 | Bbmaj7 | C7sus4
CHB = MU.get('accords_fin') or [['F3', 'A3', 'C4', 'E4', 'G4'], ['D3', 'F3', 'A3', 'C4'], ['Bb2', 'F3', 'A3', 'D4'], ['C3', 'E3', 'G3', 'Bb3']]
up = lambda p, k: S.name(S.midi(p) + k)
low = lambda p: up(p, -12) if S.midi(p) > 45 else p
sc = []
def n(t, inst, p, d, v, pan=0., **kw): sc.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))
prev = None
for m, sty in enumerate(STY, 1):
    ch = (CHB if m > len(STY) - MU.get('mesures_fin', 3) else CH)[(m - 1) % 4]; t0 = bar(m); first = sty != prev; prev = sty
    vib = [p for p in ch[1:] if S.midi(p) >= S.midi('F3')]
    if sty == 'air':                                          # airy vibraphone + glockenspiel
        for i, p in enumerate(vib): n(t0 + i * .06, 'vibraphone', up(p, 12) if S.midi(p) < 60 else p, BAR * .9, .3, -.3 + .2 * i)
        mel = [(0, 'C6', .42), (2, 'F6', .36), (3, 'E6', .3)] if m % 2 else [(0, 'A5', .38), (2, 'C6', .34)]
        for b, p, v in mel: n(t0 + b * BEAT, 'glockenspiel', p, 1.6, v, .25)
    elif sty == 'walk':                                       # bass + marimba
        n(t0, 'cellos_pizz', low(ch[0]), .5, .68, -.1); n(t0 + 2 * BEAT, 'cellos_pizz', low(ch[0]), .5, .52, -.1)
        arp = [up(p, 12) for p in ch[1:]] + [up(ch[1], 24)]; step = .5 if first else .25
        for i in range(int(4 / step)):
            if first and i % 4 == 3: continue
            n(t0 + i * step * BEAT, 'marimba', arp[i % len(arp)], .3, .4 if i % 2 == 0 else .28, .3 * (1 if i % 2 else -1))
    elif sty == 'slow':                                       # slow pizzicato, harp
        n(t0, 'cellos_pizz', low(ch[0]), 1.0, .6, -.15); n(t0 + 2 * BEAT, 'cellos_pizz', ch[1], 1.0, .42, .1)
        for i, p in enumerate(ch[1:]): n(t0 + BEAT * .5 + i * .14, 'harp', up(p, 12), 2.0, .36, .35 - .15 * i)
    elif sty == 'drone':                                      # low drone + bowed vibraphone
        n(t0, 'cellos', 'F2' if m % 2 else 'C3', BAR * .98, .5, 0, attack=.4)
        n(t0, 'vibraphone_bowed', 'C5' if m % 2 else 'A4', BAR * .9, .3, .2, attack=.5)
        for i in range(8): n(t0 + i * .5 * BEAT, 'marimba', ['F4', 'C5', 'A4', 'C5'][i % 4], .25, .22, -.2)
    elif sty == 'spin':                                       # vibraphone + marimba
        n(t0, 'cellos_pizz', low(ch[0]), .6, .58, -.1)
        for i, p in enumerate(vib): n(t0 + i * .05, 'vibraphone', up(p, 12) if S.midi(p) < 60 else p, BAR * .8, .28, -.2 + .15 * i)
        for i in range(8): n(t0 + i * .5 * BEAT, 'marimba', up(ch[1 + i % (len(ch) - 1)], 12), .25, .28 if i % 2 else .36, .3 * (1 if i % 2 else -1))
    else:                                                     # still: harp + glock
        for i, p in enumerate(ch[1:]): n(t0 + i * .18, 'harp', up(p, 12), 2.2, .38, .3 - .15 * i)
        if m < len(STY): n(t0 + BEAT * 2, 'glockenspiel', up(ch[2], 24), 1.4, .3, .2)
# the end card. Sonic logo: two glass taps (the two cuts), then a fifth on the vibraphone as the light comes on behind the slide
LOGO = EDIT + .92
for i, p in enumerate(['F3', 'C4', 'F4', 'G4', 'C5']): n(LOGO + i * .07, 'harp', up(p, 12), 3.2, .4, .3 - .15 * i)
n(LOGO, 'vibraphone', 'F5', 4.5, .42, -.15); n(LOGO + .03, 'vibraphone', 'C6', 4.5, .36, .15)
n(LOGO, 'cellos', 'F2', 4.6, .4, 0, attack=.5)
WM = EDIT + END - 1.28                                                                                    # the wordmark
for i, p in enumerate(['F4', 'C5', 'F5']): n(WM + i * .08, 'harp', p, 2.4, .46, .2 - .2 * i)
n(WM + .08, 'glockenspiel', 'C7', 2.5, .46, 0); n(WM + .1, 'vibraphone', 'F5', 2.0, .4, 0)
mus = S.render(sc, dur=N / SR, master=False)
mus = S.room(mus, size=.45, mix=.18)
mus = np.pad(mus, ((0, max(0, N - len(mus))), (0, 0)))[:N]                    # the sampler can come back one sample short of N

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
for e in ev('whoosh'): add(fx, whoosh(min(e.get('d', 1.5), 1.8), e.get('v', 1)), e['t'], .5)
for e in ev('cut'): add(fx, swish(.6, 2500, 6500, e.get('v', 1)), e['t'], .32)
for e in ev('slide'): add(fx, swish(1.0, 800, 2500, .7 * e.get('v', 1)), e['t'], .3)
for e in _ev('bed'):
    f = e.get('mod')
    bed(e['t'], e['t1'], e['lo'], e['hi'], e['v'], fade=.5, amp=(lambda t, f=f: .55 + .45 * np.sin(2 * np.pi * f * t) ** 2) if f else None)
for e in _ev('hum'):
    t0, t1 = e['t'], e['t1']
    hum(t0, t1, lambda t, f=e['f']: f + 0 * t, lambda t, t0=t0, t1=t1: np.clip((t - t0) / .5, 0, 1) * np.clip((t1 - t) / .6, 0, 1), e['v'], harm=tuple(e.get('harm', (1, .5, .25))))
for e in ev('roll'): add(fx, wood(e['v'] * .5), e['t'], .5, e.get('pan', 0))
for e in ev('crack'): add(fx, wood(e['v'] * .7), e['t'], .5, e.get('pan', 0))
for e in ev('plop'): add(fx, plopf(.6 * e.get('v', 1)), e['t'], .55, e.get('pan', 0))
for e in ev('ding'): add(fx, ding(.5), e['t'], .22)
for e in ev('lift'): add(fx, whoosh(.8, .7 * e.get('v', 1)), e['t'], .38)
for e in ev('land'): add(fx, knock(160, e.get('v', 1)), e['t'], .48)
for po in _ev('pour'):
    for i in range(int((po['t1'] - po['t']) * 7)):
        add(fx, plopf(.35, 250 + 120 * rng.random(), 520 + 200 * rng.random()), po['t'] + i / 7 + .03 * rng.random(), .5, .3)
    bed(po['t'], po['t1'], 300, 1500, .04, fade=.3)
for e in _ev('snap'): add(fx, knock(420, 1., ring=(2100, 3900)), e['t'], .5); add(fx, wood(.9), e['t'] + .004, .5)
for e in ev('tick'):                                                     # sugar landing, ions coming back: small wet clicks
    add(fx, plopf(.5 * e.get('v', 1), 900 + 500 * rng.random(), 1800 + 600 * rng.random()), e['t'], .4, e.get('pan', 0))
def beatf(v):                                                             # a soft heartbeat, felt more than heard
    d = .3; tt = t_(d); x = np.sin(2 * np.pi * 52 * tt) * np.exp(-tt / .07) + .4 * np.sin(2 * np.pi * 95 * tt) * np.exp(-tt / .03)
    return lp(x, 300)[:len(tt)] / (np.abs(x).max() + 1e-9) * v
for e in _ev('beat'): add(fx, beatf(e.get('v', 1)), e['t'], .7)
for e in _ev('squeeze'):                                                  # (not used in this film)
    add(fx, swish(1.1, 300, 900, .8), e['t'], .4); add(fx, thump(.6), e['t'] + .05, .5)
for e in ev('label'):
    d = .05; tt = t_(d); x = np.sin(2 * np.pi * 2600 * tt) * np.exp(-tt / .008); add(fx, x, e['t'], .05)
# the end card: two glass taps, a soft rise as the light comes on
def tap(f, v):
    d = .22; tt = t_(d); x = sum(np.sin(2 * np.pi * f * k * tt) * np.exp(-tt / (.05 / k)) * g for k, g in [(1, 1), (2.76, .45), (5.4, .2)]) + hp(noise(d), 4000) * np.exp(-tt / .003) * .5
    return x / np.abs(x).max() * v
add(fx, tap(2350, .8), EDIT + .5, .34, -.2); add(fx, tap(2640, .8), EDIT + .68, .34, .2)
add(fx, whoosh(1.4, .5), EDIT + .5, .26)
tt = np.arange(N) / SR
fx_gate = np.clip((EDIT - .25 - tt) / .3, 0, 1) + (tt > EDIT + .3)      # the foley goes quiet under the dip before the end card
fx_room = np.stack([rt, rt], 1)[:N]
fx = (fx - fx_room) * np.clip(fx_gate, 0, 1)[:, None] + fx_room

# ───────────────── mix ─────────────────
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
mus *= .1 / rms(mus); fx *= .08 / rms(fx)
bedmix = mus * 1.0 + fx * .85
lo = np.stack([lp(bedmix[:, c], 120) for c in range(2)], 1)
bedmix = bedmix - lo * .3                                              # keep the low end lean
v, vsr = sf.read(os.path.join(FILM, J.get('voix', 'voice'), 'narration.wav'), dtype='float32')
assert vsr == SR, (vsr, SR)
if v.ndim > 1: v = v.mean(1)
voice = np.zeros(N, np.float32); voice[:min(N, len(v))] = v[:N]
env = lp(np.abs(voice), 5); env = np.clip(env / (np.percentile(env, 92) + 1e-9), 0, 1)     # where George speaks
speak = env > .25
g = rms(voice[speak]) / rms(bedmix[speak].mean(1)) * 10 ** (-12.5 / 20)                    # the bed sits 12.5 dB under the voice…
duck = 1 - .26 * env                                                                       # …and dips a little more on each phrase
mix = bedmix * g * duck[:, None] + np.stack([voice, voice], 1)
mix = np.stack([limit(mix[:, c] * .9, .95) for c in range(2)], 1)
sf.write(os.path.join(HERE, 'mix.wav'), mix[:int(FULL * SR)].astype(np.float32), SR, subtype='FLOAT')
sf.write(os.path.join(HERE, 'bed.wav'), (bedmix * g)[:int(FULL * SR)].astype(np.float32), SR, subtype='FLOAT')
print('instruments:', sorted({e['inst'] for e in sc}))
print('\n'.join(S.credits(sorted({e['inst'] for e in sc}))))
print('bed gain', round(g, 3), '| voice rms', round(20 * np.log10(rms(voice[speak])), 1), 'dB | bed rms under speech', round(20 * np.log10(rms((bedmix * g)[speak].mean(1))), 1), 'dB')
print('mix ok', mix.shape[0] / SR, 's')
