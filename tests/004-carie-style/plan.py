"""Découpe le film en tranches de coût égal (les plans agrandis coûtent plus cher). usage : plan.py <nombre de tranches>"""
import json, sys
N = 1615; n = int(sys.argv[1]); C = [(3.35, 1.3), (8.52, .3), (39.70, .9), (43.80, 1.3), (54.20, .4), (60.29, 1.3), (99, .35)]
c = [next(k for b, k in C if f / 24 < b) for f in range(N)]; tot = sum(c); out, a, s = [], 0, 0
for f in range(N):
    s += c[f]
    if s >= tot * (len(out) + 1) / n - 1e-6 or f == N - 1: out.append(dict(k=len(out), a=a, b=f + 1)); a = f + 1
print(json.dumps([o for o in out if o['b'] > o['a']]))
