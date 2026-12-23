"""Thin Section · Field to table: the narrator's link lines -> one voice track per link segment.
Same voice chain as the films: highpass 70 Hz, gentle compression, gain 0.843, soft ceiling at 0.80.
Each segment has its own clock: the first line at START, a GAP between lines (a line can carry "gap"),
then a tail: room for the chapter card after intro/b1/b2, a short breath after oa/ob, the end card after oc.
Writes voice/seg_<id>.wav (48 kHz mono) and voice/cues.json {seg: {len, end?, cues}}.
usage (in this folder, needs ffmpeg):  <LIB>/.venv/bin/python voice_build.py"""
import json, math, os, subprocess
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__)); V = os.path.join(HERE, 'voice')
SR, FPS, START, GAP = 48000, 24, .6, .5
TAIL = dict(intro=3.0, b1=3.0, b2=3.0, oa=.7, ob=.7, oc=5.0)       # seconds after the last line
lines = json.load(open(os.path.join(V, 'lines.json'), encoding='utf-8'))
segs = {}
for l in lines: segs.setdefault(l['seg'], []).append(l)
res = {}
for sid, ls in segs.items():
    t = START; cues = []; parts = []
    for k, l in enumerate(ls):
        src = os.path.join(V, 'wav', l['id'] + '.wav'); tmp = os.path.join(V, 'wav', '_' + l['id'] + '.wav')
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-af',
                        'highpass=f=70,acompressor=threshold=-22dB:ratio=3:attack=8:release=160:makeup=4,aresample=48000', tmp], check=True)
        x, sr = sf.read(tmp, dtype='float32'); os.remove(tmp); assert sr == SR
        x = x * 0.8431
        over = np.abs(x) > 0.80; x[over] = np.sign(x[over]) * (0.80 + 0.041 * np.tanh((np.abs(x[over]) - 0.80) / 0.041))
        if k: t += float(l.get('gap', GAP))
        cues.append(dict(id=l['id'], t0=round(t, 3), t1=round(t + len(x) / SR, 3), text=l['text'])); parts.append((t, x)); t += len(x) / SR
    end = round(t + .5, 2) if sid == 'oc' else None
    ln = math.ceil((t + TAIL[sid]) * FPS) / FPS
    out = np.zeros(int(round(ln * SR)), np.float32)
    for t0, x in parts: i = int(round(t0 * SR)); out[i:i + len(x)] += x
    sf.write(os.path.join(V, f'seg_{sid}.wav'), out, SR, subtype='PCM_16')
    res[sid] = dict(len=round(ln, 4), frames=round(ln * FPS), **({'end': end} if end else {}), cues=cues)
    print(sid, 'len', round(ln, 2), 's,', round(ln * FPS), 'frames | peak', round(float(np.abs(out).max()), 3))
json.dump(res, open(os.path.join(V, 'cues.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('links total', round(sum(r['len'] for r in res.values()), 2), 's')
