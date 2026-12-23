"""Découpe le film en tranches de coût égal (les plans agrandis coûtent plus cher). usage : plan.py <nombre de tranches>"""
import json, sys
N = 1615; n = int(sys.argv[1]); C = [(3.35, .6), (8.52, .2), (39.70, 1.), (43.80, .6), (54.20, .2), (60.29, .6), (99, .1)]
c = [next(k for b, k in C if f / 24 < b) for f in range(N)]; tot = sum(c); out, a, s = [], 0, 0
for f in range(N):
    s += c[f]
    if s >= tot * (len(out) + 1) / n - 1e-6 or f == N - 1: out.append(dict(k=len(out), a=a, b=f + 1)); a = f + 1
print(json.dumps([o for o in out if o['b'] > o['a']]))
