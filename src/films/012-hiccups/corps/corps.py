"""Fabrique le corps du hoquet à partir du modèle libre MakeHuman (maillage de base et cibles : CC0, github.com/makehumancommunity/makehuman, LICENSE.md section C).
usage : corps.py <makehuman/data> <sortie.bin>      (à relancer seulement pour changer le corps ; le résultat est dans le dépôt)
Sortie : points en centimètres, x vers l'avant, y vers le haut, z vers la DROITE du sujet ; origine : milieu du corps, hauteur des clavicules à y = 0 près du manubrium."""
import json, sys, numpy as np
D, OUT = sys.argv[1], sys.argv[2]
def obj(f):
    v, F, g, G = [], [], '', []
    for l in open(f):
        w = l.split()
        if not w: continue
        if w[0] == 'v': v.append([float(a) for a in w[1:4]])
        elif w[0] == 'g': g = w[1]
        elif w[0] == 'f': F.append([int(a.split('/')[0]) - 1 for a in w[1:]]); G.append(g)
    return np.array(v), F, G
v, F, G = obj(f'{D}/3dobjs/base.obj'); base = v.copy()
def add(n, k):
    if k == 0: return
    for l in open(f'{D}/targets/{n}.target'):
        w = l.split()
        if len(w) == 4 and w[0][0] != '#': v[int(w[0])] += k * np.array([float(a) for a in w[1:]])
AGE = {'young': .8, 'old': .2}; MU = {'averagemuscle': .72, 'maxmuscle': .28}; WE = {'averageweight': .9, 'minweight': .1}
for a, ka in AGE.items():
    for r in ('caucasian', 'african', 'asian'): add(f'macrodetails/{r}-male-{a}', ka / 3)
    for m, km in MU.items():
        for w, kw in WE.items():
            add(f'macrodetails/universal-male-{a}-{m}-{w}', ka * km * kw)
            add(f'macrodetails/height/male-{a}-{m}-{w}-maxheight', ka * km * kw * .12)
            add(f'macrodetails/proportions/male-{a}-{m}-{w}-idealproportions', ka * km * kw * .5)
for e in sys.argv[3:]: n, k = e.split('='); add(n, float(k))
# ── pose : bras le long du corps (le modèle de départ a les bras écartés)
S = json.load(open(f'{D}/rigs/default.mhskel')); W = json.load(open(f'{D}/rigs/default_weights.mhw'))['weights']; J = {k: v[i].mean(0) for k, i in S['joints'].items()}; B = S['bones']
def rot(ax, deg):
    a = np.radians(deg); x, y, z = np.array(ax) / np.linalg.norm(ax); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x*x*C, x*y*C - z*s, x*z*C + y*s], [y*x*C + z*s, c + y*y*C, y*z*C - x*s], [z*x*C - y*s, z*y*C + x*s, c + z*z*C]])
def d(b): return J[B[b]['tail']] - J[B[b]['head']]
u = d('upperarm01.L') ; ang = np.degrees(np.arctan2(u[0], -u[1])); print('bras écarté de', round(ang, 1), '°')
P = {}      # rotation locale (dans le repère du monde) de chaque os articulé
for s, S1 in (('L', 1), ('R', -1)):
    P[f'clavicle.{s}'] = rot([0, 0, 1], -S1 * 5); P[f'shoulder01.{s}'] = rot([0, 0, 1], -S1 * 9); P[f'upperarm01.{s}'] = rot([1, 0, 0], 4) @ rot([0, 0, 1], -S1 * (ang - 14 - 7)); P[f'lowerarm01.{s}'] = rot([1, 0, 0], 20) @ rot([0, 0, 1], S1 * -6)
P['jaw'] = rot([1, 0, 0], -1.7)
T = {}
def glob(b):
    if b in T: return T[b]
    R0, t0 = (np.eye(3), np.zeros(3)) if B[b]['parent'] is None else glob(B[b]['parent']); R = P.get(b)
    if R is None: T[b] = (R0, t0)
    else: h = J[B[b]['head']]; T[b] = (R0 @ R, R0 @ (h - R @ h) + t0)
    return T[b]
acc = np.zeros_like(v); sw = np.zeros(len(v))
for b, L in W.items():
    R, t = glob(b); L = np.array(L)
    if not len(L): continue
    i = L[:, 0].astype(int); k = L[:, 1]; acc[i] += k[:, None] * (v[i] @ R.T + t); sw[i] += k
ok = sw > 1e-6; v[ok] = acc[ok] / sw[ok, None]
# ── faces gardées, subdivision de Catmull et Clark (une fois ici, une fois dans prepare())
def sub(v, F, tag):
    F = np.array([f if len(f) == 4 else f + [f[-1]] for f in F]); fp = v[F].mean(1); E = {}; ed = []; fe = np.zeros_like(F)
    for i, f in enumerate(F.tolist()):
        for k in range(4):
            a, b = f[k], f[(k + 1) % 4]; key = (min(a, b), max(a, b))
            if key not in E: E[key] = len(ed); ed.append([a, b, []])
            e = E[key]; ed[e][2].append(i); fe[i, k] = e
    ep = np.array([(v[a] + v[b] + fp[L[0]] + fp[L[1]]) / 4 if len(L) == 2 else (v[a] + v[b]) / 2 for a, b, L in ed]); n = len(v)
    Q = np.zeros_like(v); R = np.zeros_like(v); c = np.zeros(n); bd = np.zeros_like(v); bc = np.zeros(n); np.add.at(Q, F.ravel(), np.repeat(fp, 4, 0)); np.add.at(c, F.ravel(), 1); ec = np.zeros(n)
    for a, b, L in ed:
        m = (v[a] + v[b]) / 2
        for i in (a, b): R[i] += m; ec[i] += 1
        if len(L) == 1:
            for i in (a, b): bd[i] += m; bc[i] += 1
    c1 = np.maximum(c, 1)[:, None]; nv = (Q / c1 + 2 * R / np.maximum(ec, 1)[:, None] + (c1 - 3) * v) / c1; nv[c == 0] = v[c == 0]; m = bc > 0; nv[m] = (bd[m] / bc[m, None] + v[m]) / 2
    V2 = np.vstack([nv, ep, fp]); N, M = n, n + len(ed); out = []; t2 = []
    for i, f in enumerate(F.tolist()):
        for k in range(4): out.append([f[k], N + fe[i, k], M + i, N + fe[i, k - 1]]); t2.append(tag[i])
    return V2, out, t2
keep = ['body']; Fb = [f for f, g in zip(F, G) if g in keep]; parts = [0] * len(Fb)
extra = {'helper-l-eye': 1, 'helper-r-eye': 1, 'helper-tongue': 2, 'helper-upper-teeth': 3, 'helper-lower-teeth': 3}
for f, g in zip(F, G):
    if g in extra: Fb.append(f); parts.append(extra[g])
V2, F2, tag = sub(v, Fb, parts)
O = np.array([0, J[B['neck01']['head']][1], 0]); X = ((V2 - O) * 10)[:, [2, 1, 0]] * np.array([1, 1, -1])
cv = lambda p: [round(float(a), 2) for a in ((p - O) * 10)[[2, 1, 0]] * np.array([1, 1, -1])]
np.savez('/tmp/corps-apercu.npz', X=X.astype(np.float32), F=np.array(F2, np.int32), tag=np.array(tag))      # pour regarder le maillage, pas pour le film
eye = X[np.unique(np.array(F2)[np.array(tag) == 1])]; eye = eye[eye[:, 2] > 0]; c = (eye.min(0) + eye.max(0)) / 2; print('oeil droit : centre', c.round(2), 'rayon', (np.ptp(eye, 0) / 2).round(2))
for k in ('neck01____head', 'clavicle.L____head', 'jaw____head', 'eye.R____head', 'wrist.R____head'): print(k, cv(J[k]))
# seconde subdivision, moitié droite seulement (le corps est symétrique), au-dessus des cuisses
b = [i for i, t in enumerate(tag) if t == 0]; F2 = [F2[i] for i in b]; X[np.abs(X[:, 2]) < 1e-5, 2] = 0; X3, F3, _ = sub(X, F2, [0] * len(F2)); F3 = np.array(F3); X3[np.abs(X3[:, 2]) < 1e-4, 2] = 0
q = X3[F3]; F3 = F3[(q[:, :, 2].min(1) >= 0) & (q[:, :, 1].max(1) > -64)]; used = np.unique(F3); mp = np.full(len(X3), -1); mp[used] = np.arange(len(used)); X3 = X3[used]; T = mp[np.concatenate([F3[:, [0, 1, 2]], F3[:, [0, 2, 3]]])]
with open(OUT, 'wb') as f: np.array([len(X3), len(T)], np.int32).tofile(f); np.round(X3 * 400).astype(np.int16).tofile(f); T.astype(np.int32).tofile(f)
print(len(X3), 'points,', len(T), 'triangles', X3.min(0).round(1), X3.max(0).round(1))
