"""Field to table: join the three films' mixes (cut at the end of each film) and the links' sound in plan order.
Writes out/mix.wav, out/cues.json (subtitles for the whole film) and out/chapters.txt (YouTube chapters).
usage:  python join_audio.py <repo root>"""
import json, os, sys
import numpy as np, soundfile as sf
ROOT = sys.argv[1]; L = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O = os.path.join(L, 'out')
SR = 48000
FILM = dict(ch1='001-olive-oil', ch2='002-chocolate', ch3='003-milk')
NAME = dict(intro='Three foods', b1='Chocolate', b2='Milk', oa='Three foods, three ways')
NAME1 = 'Olive oil'
plan = json.load(open(os.path.join(L, 'links', 'plan.json'))); links = json.load(open(os.path.join(L, 'links', 'voice', 'cues.json'), encoding='utf-8'))
parts, cues, chaps, t = [], [], [], 0.
for it in plan['items']:
    dur = it['frames'] / 24; n = int(round(dur * SR)); s = it['seg']
    if s in FILM:
        F = os.path.join(ROOT, 'src', 'films', FILM[s])
        x, sr = sf.read(os.path.join(F, 'out', 'mix.wav'), dtype='float32'); assert sr == SR
        x = x[:n]; x = np.pad(x, ((0, n - len(x)), (0, 0)))
        f = int(.35 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]                # the film's dip to black
        for c in json.load(open(os.path.join(F, 'out', 'cues.json'), encoding='utf-8')):
            if c['t0'] < dur - .2: cues.append(dict(t0=round(c['t0'] + t, 3), t1=round(min(c['t1'], dur) + t, 3), text=c['text']))
        if s == 'ch1': chaps.append((t, NAME1))
    else:
        x, sr = sf.read(os.path.join(O, f'links_{s}.wav'), dtype='float32'); assert sr == SR
        x = x[:n]; x = np.pad(x, ((0, n - len(x)), (0, 0)))
        for c in links[s]['cues']: cues.append(dict(t0=round(c['t0'] + t, 3), t1=round(c['t1'] + t, 3), text=c['text']))
        if s in NAME: chaps.append((t, NAME[s]))
    parts.append(x); t += dur
mix = np.concatenate(parts)
sf.write(os.path.join(O, 'mix.wav'), mix, SR, subtype='FLOAT')
json.dump(cues, open(os.path.join(O, 'cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
fmt = lambda s: f"{int(s) // 60}:{int(s) % 60:02d}"
txt = '\n'.join(f"{fmt(a)} {b}" for a, b in chaps)
open(os.path.join(O, 'chapters.txt'), 'w').write(txt + '\n'); print(txt); print('mix', round(len(mix) / SR, 2), 's,', len(cues), 'cues, peak', round(float(np.abs(mix).max()), 3))
