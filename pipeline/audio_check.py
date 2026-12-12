"""Contrôle du son : clics (sauts brusques d'un échantillon à l'autre), coupures isolées, niveaux toutes les 50 ms."""
import sys, wave, numpy as np
w = wave.open(sys.argv[1]); sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
print('durée', round(len(x) / sr, 2), 's | crête', round(float(np.abs(x).max()), 3))
d = np.abs(np.diff(x)); thr = max(np.percentile(d, 99.99) * 3, .2)
c = np.where(d > thr)[0]
print('clics possibles', len(c), [round(i / sr, 2) for i in c[:10]])
h = int(sr * .05); r = np.array([np.sqrt(np.mean(x[i:i + h] ** 2)) for i in range(0, len(x) - h, h)]); db = 20 * np.log10(r + 1e-9)
print('coupures isolées', [round(i * .05, 2) for i in range(1, len(db) - 1) if db[i] < db[i - 1] - 25 and db[i + 1] > db[i] + 25][:10])
print('niveau dB p10/p50/p90', [round(float(v), 1) for v in np.percentile(db, [10, 50, 90])])
print('niveau dB par seconde', [round(float(np.max(db[i:i + 20])), 1) for i in range(0, len(db), 20)])
