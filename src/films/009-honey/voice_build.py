"""Thin Section: lay the narrator's lines on a clock and build voice/narration.wav (48 kHz mono) and voice/cues.json.
Same voice chain as No. 001: highpass 70 Hz, gentle compression, gain 0.843, ceiling 0.841.
usage:  <LIB>/.venv/bin/python voice_build.py [gap=.55] [start=.3]      (run in the film folder; needs ffmpeg)
A line can carry "gap": seconds of silence before it (a scene change wants a longer breath)."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__)); V = os.path.join(HERE, 'voice')
opt = dict(a.split('=') for a in sys.argv[1:]); GAP = float(opt.get('gap', .55)); START = float(opt.get('start', .3))
lines = json.load(open(os.path.join(V, 'lines.json'), encoding='utf-8'))
SR = 48000; t = START; cues = []; parts = []
for k, l in enumerate(lines):
    src = os.path.join(V, 'wav', l['id'] + '.wav'); tmp = os.path.join(V, 'wav', '_' + l['id'] + '.wav')
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-af',
                    'highpass=f=70,acompressor=threshold=-22dB:ratio=3:attack=8:release=160:makeup=4,aresample=48000', tmp], check=True)
    x, sr = sf.read(tmp, dtype='float32'); os.remove(tmp); assert sr == SR
    x = x * 0.8431
    over = np.abs(x) > 0.80; x[over] = np.sign(x[over]) * (0.80 + 0.041 * np.tanh((np.abs(x[over]) - 0.80) / 0.041))
    if k: t += float(l.get('gap', GAP))
    cues.append(dict(id=l['id'], t0=round(t, 3), t1=round(t + len(x) / SR, 3), text=l['text'])); parts.append((t, x)); t += len(x) / SR
total = t + .6; out = np.zeros(int(total * SR), np.float32)
for t0, x in parts: i = int(round(t0 * SR)); out[i:i + len(x)] += x
sf.write(os.path.join(V, 'narration.wav'), out, SR, subtype='PCM_16')
json.dump(dict(total=round(total, 2), cues=cues), open(os.path.join(V, 'cues.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
for c in cues: print(c['id'], c['t0'], c['t1'], c['text'])
print('total', round(total, 2), 's | words', sum(len(c['text'].split()) for c in cues), '| peak', round(float(np.abs(out).max()), 3))
