"""Sound for the links of « Field to table »: George (voice/seg_<id>.wav) over a quiet score in F, room tone,
a soft whoosh as each link comes out of black, a harp phrase under each chapter card, the end card's logo after the last line.
Writes ../out/links_<id>.wav (48 kHz stereo float), exactly as long as the segment.
usage:  LIB=<library> <LIB>/.venv/bin/python mix_links.py"""
import json, os, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.environ['LIB'])
from core.audio import sampler as S
from core.audio.sfx import SR, lp, hp, add, limit, t_, whoosh, brown

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True)
D = json.load(open(os.path.join(HERE, 'voice', 'cues.json'), encoding='utf-8'))
rng = np.random.default_rng(7)
CH = [['F3', 'A3', 'C4', 'E4', 'G4'], ['D3', 'F3', 'A3', 'C4'], ['Bb2', 'F3', 'A3', 'D4'], ['C3', 'F3', 'G3', 'Bb3']]   # Fmaj9 | Dm7 | Bbmaj7 | C7sus4
up = lambda p, k: S.name(S.midi(p) + k)
low = lambda p: up(p, -12) if S.midi(p) > 45 else p
BAR = 60 / 94 * 4
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
def tap(f, v):
    d = .22; tt = t_(d); x = sum(np.sin(2 * np.pi * f * k * tt) * np.exp(-tt / (.05 / k)) * g for k, g in [(1, 1), (2.76, .45), (5.4, .2)]) + hp(rng.standard_normal(len(tt)), 4000) * np.exp(-tt / .003) * .5
    return x / np.abs(x).max() * v
for k, (sid, seg) in enumerate(D.items()):
    LEN = seg['len']; N = int(round(LEN * SR)); sc = []
    def n(t, inst, p, d, v, pan=0., **kw):
        if t < LEN - .3: sc.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))
    stop = seg.get('end', LEN - (2.8 if sid in ('intro', 'b1', 'b2') else .6))       # the bed rests under the cards
    m = 0; t0 = .25
    while t0 < stop - .5:                                                           # harp + vibraphone, a slow cello under it
        ch = CH[(m + k) % 4]
        n(t0, 'cellos', low(ch[0]), BAR * .95, .34, 0, attack=.6)
        for i, p in enumerate(ch[1:]): n(t0 + .2 + i * .16, 'harp', up(p, 12), 2.4, .3, .3 - .15 * i)
        n(t0 + BAR / 2, 'vibraphone', up(ch[2], 12) if S.midi(ch[2]) < 60 else ch[2], BAR * .45, .2, -.2)
        if m % 2: n(t0 + BAR * .75, 'glockenspiel', up(ch[1], 24), 1.4, .2, .25)
        m += 1; t0 += BAR
    if 'chap' in seg or sid in ('intro', 'b1', 'b2'):                               # the chapter card: a rising harp fifth, one glockenspiel note
        c0 = LEN - 2.7
        for i, p in enumerate(['F4', 'C5', 'F5', 'G5']): n(c0 + i * .09, 'harp', p, 2.2, .4, -.2 + .15 * i)
        n(c0 + .3, 'glockenspiel', 'C7', 2.0, .34, 0); n(c0, 'vibraphone', 'F5', 2.2, .3, .1)
    if 'end' in seg:                                                                # the end card: the films' logo
        L0 = seg['end'] + .2
        for i, p in enumerate(['F3', 'C4', 'F4', 'G4', 'C5']): n(L0 + i * .07, 'harp', up(p, 12), 3.2, .4, .3 - .15 * i)
        n(L0, 'vibraphone', 'F5', 4.0, .42, -.15); n(L0 + .03, 'vibraphone', 'C6', 4.0, .36, .15); n(L0, 'cellos', 'F2', 4.0, .4, 0, attack=.5)
    mus = S.render(sc, dur=N / SR + 1, master=False); mus = S.room(mus, size=.45, mix=.18)[:N]
    if len(mus) < N: mus = np.pad(mus, ((0, N - len(mus)), (0, 0)))
    fx = np.zeros((N, 2), np.float32)
    rt = lp(brown(N / SR + .1), 400)[:N]; rt = rt / np.abs(rt).max() * .012; fx[:, 0] += rt; fx[:, 1] += rt
    add(fx, whoosh(1.2, .5), .05, .3)
    if 'chap' in seg or sid in ('intro', 'b1', 'b2'): add(fx, whoosh(1.0, .45), LEN - 2.8, .25)
    if 'end' in seg: add(fx, tap(2350, .8), seg['end'], .34, -.2); add(fx, tap(2640, .8), seg['end'] + .18, .34, .2)
    mus *= .1 / rms(mus); fx *= .05 / rms(fx)
    bed = mus + fx * .85
    v, vsr = sf.read(os.path.join(HERE, 'voice', f'seg_{sid}.wav'), dtype='float32'); assert vsr == SR
    voice = np.zeros(N, np.float32); voice[:min(N, len(v))] = v[:N]
    env = lp(np.abs(voice), 5); env = np.clip(env / (np.percentile(env, 92) + 1e-9), 0, 1); speak = env > .25
    g = rms(voice[speak]) / rms(bed[speak].mean(1)) * 10 ** (-13.5 / 20)            # a touch further under the voice than in the films
    duck = 1 - .26 * env
    tt = np.arange(N) / SR; fade = np.clip(tt / .3, 0, 1) * np.clip((LEN - tt) / .45, 0, 1)
    mix = bed * g * (duck * fade)[:, None] + np.stack([voice, voice], 1)
    mix = np.stack([limit(mix[:, c] * .9, .95) for c in range(2)], 1)
    sf.write(os.path.join(OUT, f'links_{sid}.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
    print(sid, round(LEN, 2), 's | bed gain', round(g, 3))
