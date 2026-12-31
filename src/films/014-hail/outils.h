// Boîte à outils d'un Short : formes, petits objets, lumières, brume. Reprise du film L04 et allégée ; chaque film garde sa copie.
#pragma once
#include "scene_sdf.h"
inline V rotZ(V p, F a) { F c = cosf(a), s = sinf(a); return V(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
inline V rotY(V p, F a) { F c = cosf(a), s = sinf(a); return V(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
inline V rotX(V p, F a) { F c = cosf(a), s = sinf(a); return V(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
inline F fr(F x) { return x - floorf(x); }
inline F lxz(V p) { return sqrtf(p.x * p.x + p.z * p.z); }
inline F bte(V p, V b, F r) { V q(fabsf(p.x) - b.x + r, fabsf(p.y) - b.y + r, fabsf(p.z) - b.z + r); V o(max(q.x, 0.f), max(q.y, 0.f), max(q.z, 0.f)); return len(o) + min(max(q.x, max(q.y, q.z)), 0.f) - r; }      // boîte arrondie
inline F cyl(V p, F R, F h, F r) { F a = lxz(p) - R + r, b = fabsf(p.y) - h + r; return min(max(a, b), 0.f) + sqrtf(max(a, 0.f) * max(a, 0.f) + max(b, 0.f) * max(b, 0.f)) - r; }      // cylindre debout, h = demi-hauteur
inline F ell(V p, V r) { V q = p / r; F k = len(q), g = len(q / r); return k < 1e-4f ? -min(r.x, min(r.y, r.z)) : k * (k - 1) / g; }      // ellipsoïde
inline F capr(V p, V a, V b, F ra, F rb) { V pa = p - a, ba = b - a; F h = clampf(dot(pa, ba) / dot(ba, ba)); return len(pa - ba * h) - mix(ra, rb, h); }      // capsule à deux rayons
inline V alea(int i, int k) { return V(h1(i, 1, k) - .5f, h1(i, 2, k) - .5f, h1(i, 3, k) - .5f) * 2.f; }      // -1..1
inline V fib(int i, int n) { F y = 1 - 2 * (i + .5f) / n, r = sqrtf(max(0.f, 1 - y * y)), a = i * 2.3999632f; return V(r * cosf(a), y, r * sinf(a)); }
inline V flotte(int i, F t, F a) { return V(vnoise(V(t, i * 3.17f, 1)), vnoise(V(t, i * 5.31f, 7)), vnoise(V(t, i * 7.77f, 13))) * a; }      // agitation lente
inline Shape sBoite() { Shape s; for (int i = 0; i < 3; i++) for (int k = -1; k < 2; k += 2) { V n(0); n[i] = (F)k; s.n.push_back(n); s.d.push_back(1); } s.rad = 1.75f; return s; }
inline Shape sCyl(int c) { Shape s; for (int i = 0; i < c; i++) { F a = TAU * i / c; s.n.push_back(V(cosf(a), 0, sinf(a))); s.d.push_back(1); } s.n.push_back(V(0, 1, 0)); s.d.push_back(1); s.n.push_back(V(0, -1, 0)); s.d.push_back(1); s.rad = 1.5f; return s; }
inline Shape sCube(F b) { Shape s = sBoite(); for (int a = 0; a < 3; a++) for (int i = -1; i < 2; i += 2) for (int j = -1; j < 2; j += 2) { V n(0); n[(a + 1) % 3] = i; n[(a + 2) % 3] = j; s.n.push_back(norm(n)); s.d.push_back((2 - b) / 1.41421f); } for (int i = 0; i < 8; i++) { V n(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1); s.n.push_back(norm(n)); s.d.push_back((3 - 1.75f * b) / 1.73205f); } return s; }
enum { S_BOITE, S_CYL, S_HEX, S_CUBE, S_GRAIN0 };
struct Base : SdfScene {
  F T = 0; V brC = V(0); F brA = 0, brMax = 40;      // brume : couleur, densité, profondeur maximale
  Base() { lo = V(0); hi = V(0); }
  F forme(V p) override { return 9; }
  void matiere(V p, int face, V n, Mat &m) override {}
  virtual void obj(const Prim &q, V p, V n, V vue, Mat &m) {}
  virtual bool voile(int mat) { return false; }      // ne fait pas d'ombre
  void formes() { if (B.S.empty()) { B.S = {sBoite(), sCyl(14), sCyl(7), sCube(.18f)}; for (int i = 0; i < 4; i++) B.S.push_back(crystal(i + 3)); } }
  void shade(const Ray &r, Hit &h, Mat &m) override { if (h.obj == 1) { m.nb = h.n; m.kind = DIFF; m.rough = .35f; m.ras = .6f; obj(B.P[h.sub], h.p, h.n, r.d, m); return; } SdfScene::shade(r, h, m); }
  bool marchB(const Ray &r, F tm, F &t, int &w) { return hi.x > lo.x && march(r, tm, t, w); }
  void hit(const Ray &r, Hit &h) override { F t; int w; if (marchB(r, h.t, t, w)) { h.t = t; h.obj = 0; h.flag = w; h.sub = 0; } B.hit(r, h, 1); if (h.obj == 0) h.n = sdfN(0, 0, r.o + r.d * h.t, 0); }
  bool occ(const Ray &r, F tm) override { Hit h; h.t = tm; if (B.hit(r, h, 1) && !voile(B.P[h.sub].mat)) return true; F t; int w; return marchB(r, tm, t, w); }
  V fog(const Ray &r, F tm, F &tr, Smp &s) override { tr = expf(-brA * min(tm, brMax)); F h = r.d.y * 3.2f + .9f; return brC * ((1 - tr) * clampf(.55f + .55f * h, .35f, 1.5f)); }
  void brume(V c, F a, F mx = 40) { brC = c; brA = a; brMax = mx; fogOn = a > 0; }
  Prim &boule(V c, F r, int mat, F k = 1) { Prim p; p.c = c; p.r = max(r, 1e-4f); p.mat = mat; p.k = k; p.seed = B.P.size(); B.P.push_back(p); return B.P.back(); }
  Prim &piece(int f, V c, V sc, int mat, F rx = 0, F ry = 0, F rz = 0, F k = 1) { Prim p; p.type = POLY; p.shape = f; p.r = 1; p.sc = V(max(sc.x, 1e-4f), max(sc.y, 1e-4f), max(sc.z, 1e-4f)); p.c = c; p.mat = mat; p.k = k; p.seed = B.P.size(); rotP(p, rx, ry, rz); B.P.push_back(p); return B.P.back(); }
  void tube(V a, V b, F r, int mat, F k = 1, int f = S_HEX) { V d = b - a; F L = len(d); if (L < 1e-5f || r < 1e-5f) return; Prim p; p.type = POLY; p.shape = f; p.r = 1; p.sc = V(r, L / 2, r); p.c = (a + b) * .5f; p.ay = d / L; basis(p.ay, p.ax, p.az); p.mat = mat; p.k = k; p.seed = B.P.size(); B.P.push_back(p); }
};
inline void lumieres(Scene &S, F e, F f = 1) { S.L.clear(); S.lsum = 0; V T(0, .1f * e, 0); S.light(quad(V(-4.0f, 4.4f, 3.4f) * e, T, 2.8f * e, 2.6f * e, V(1.f, .92f, .80f) * (17 * f))); S.light(quad(V(4.6f, 2.8f, -2.8f) * e, T, 1.4f * e, 3.6f * e, V(.76f, .87f, 1.f) * (15 * f))); S.light(quad(V(2.2f, 1.2f, 6.4f) * e, T, 2.6f * e, 2.4f * e, V(1.f, .96f, .90f) * (4.0f * f))); S.amb = V(.10f, .105f, .12f) * f; }
