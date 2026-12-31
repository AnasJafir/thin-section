// L04 fromage : ce que tous les plans partagent. Caméra, formes, matières des petits objets, lumières, brume du liquide.
#pragma once
#include "scene_sdf.h"

inline Cam camO(const std::vector<CK> &K, F t, F ox, F ap = .002f) { Cam c = camKeys(K, t, ap); c.ox = ox; return c; }
inline V rotZ(V p, F a) { F c = cosf(a), s = sinf(a); return V(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
inline V rotY(V p, F a) { F c = cosf(a), s = sinf(a); return V(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
inline V rotX(V p, F a) { F c = cosf(a), s = sinf(a); return V(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
inline F fr(F x) { return x - floorf(x); }
inline F lxz(V p) { return sqrtf(p.x * p.x + p.z * p.z); }
inline F bte(V p, V b, F r) { V q(fabsf(p.x) - b.x + r, fabsf(p.y) - b.y + r, fabsf(p.z) - b.z + r); V o(max(q.x, 0.f), max(q.y, 0.f), max(q.z, 0.f)); return len(o) + min(max(q.x, max(q.y, q.z)), 0.f) - r; }      // boîte arrondie
inline F cyl(V p, F R, F h, F r) { F a = lxz(p) - R + r, b = fabsf(p.y) - h + r; return min(max(a, b), 0.f) + sqrtf(max(a, 0.f) * max(a, 0.f) + max(b, 0.f) * max(b, 0.f)) - r; }      // cylindre debout, bords ronds, h = demi-hauteur
inline V fib(int i, int n) { F y = 1 - 2 * (i + .5f) / n, r = sqrtf(max(0.f, 1 - y * y)), a = i * 2.3999632f; return V(r * cosf(a), y, r * sinf(a)); }
inline V alea(int i, int k) { return V(h1(i, 1, k) - .5f, h1(i, 2, k) - .5f, h1(i, 3, k) - .5f) * 2.f; }      // -1..1
inline V flotte(int i, F t, F a) { return V(vnoise(V(t, i * 3.17f, 1)), vnoise(V(t, i * 5.31f, 7)), vnoise(V(t, i * 7.77f, 13))) * a; }      // agitation lente

inline Shape sBoite() { Shape s; for (int i = 0; i < 3; i++) for (int k = -1; k < 2; k += 2) { V n(0); n[i] = (F)k; s.n.push_back(n); s.d.push_back(1); } s.rad = 1.75f; return s; }
inline Shape sCyl(int c = 14) { Shape s; for (int i = 0; i < c; i++) { F a = TAU * i / c; s.n.push_back(V(cosf(a), 0, sinf(a))); s.d.push_back(1); } s.n.push_back(V(0, 1, 0)); s.d.push_back(1); s.n.push_back(V(0, -1, 0)); s.d.push_back(1); s.rad = 1.5f; return s; }
inline Shape sCube(F b) { Shape s = sBoite(); for (int a = 0; a < 3; a++) for (int i = -1; i < 2; i += 2) for (int j = -1; j < 2; j += 2) { V n(0); n[(a + 1) % 3] = i; n[(a + 2) % 3] = j; s.n.push_back(norm(n)); s.d.push_back((2 - b) / 1.41421f); } for (int i = 0; i < 8; i++) { V n(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1); s.n.push_back(norm(n)); s.d.push_back((3 - 1.75f * b) / 1.73205f); } return s; }      // cube aux arêtes biseautées
enum { S_BOITE, S_CYL, S_HEX, S_GRAIN0, S_CUBE = S_GRAIN0 + 4 };
enum { M_GRAS = 1, M_CAS, M_POIL, M_LAC, M_ACIDE, M_ENZ, M_BACT, M_EAU, M_ACIER, M_BOIS, M_CAILLE, M_SEL, M_GOUT, M_CRIST, M_FOIN, M_GAZ, M_CADRAN, M_PETIT, M_NOYAU, M_ADN, M_CELL, M_POUDRE, M_NOIR };

inline V pate(V p, F age, F &rel) {      // la pâte pressée : grains de caillé soudés, à peine visibles ; age 0 : jeune et pâle, 1 : vieux et doré
  F id, w = worley(p * V(7.f, 9.f, 7.f) + V(vnoise(p * 6.f), vnoise(p * 6.f + V(9)), 0) * .5f, id), g = fbm(p * 5.f, 3); rel = .5f * sst(.10f, 0, w) + .5f * g; V c = mix(mix(hex(0xF1D68C), hex(0xF8E6B0), .5f + g + .3f * (id - .5f)), mix(hex(0xE29A34), hex(0xF0B653), .5f + g + .35f * (id - .5f)), age); return c * (1 - .16f * sst(.07f, 0, w)); }

inline void objetCommun(const Prim &q, V p, V n, V vue, Mat &m) {
  m.kind = DIFF; m.rough = .35f; m.f0 = .04f; m.ras = .6f; F c = clampf(-dot(n, vue));
  switch (q.mat) {
    case M_GRAS: m.kind = SSS; m.mfp = .22f * q.r; m.alb = mix(hex(0xF9B21E), hex(0xFFD670), .5f + .5f * vnoise(p * (2.2f / q.r))); m.rough = .16f; m.f0 = .045f; return;
    case M_CAS: m.alb = mix(hex(0xB9CCFA), hex(0xEDF2FF), clampf(.45f + .7f * n.y * .5f + .3f * h1((int)q.seed, 5))); m.rough = .5f; m.ras = .4f; m.emis = hex(0x8FA9F0) * (.05f * q.k); return;
    case M_POIL: m.alb = hex(0xA9BEFF); m.rough = .4f; m.emis = hex(0x7F9CF5) * .10f; return;
    case M_LAC: m.alb = hex(0xEE86C4); m.rough = .22f; m.f0 = .05f; m.emis = hex(0xE964B4) * (.10f + .25f * q.k); return;
    case M_ACIDE: m.alb = hex(0xF2562F); m.rough = .22f; m.f0 = .05f; m.emis = hex(0xFF5A33) * (.12f + .35f * q.k); return;
    case M_ENZ: m.alb = mix(hex(0x18A79B), hex(0x58E3D6), .5f + .5f * vnoise(p * (3.f / q.r))); m.rough = .28f; m.f0 = .05f; m.emis = hex(0x1FC9BB) * .14f; m.nb = bumpN(n, p, 5.f / q.r, .12f, 2); return;
    case M_BACT: m.kind = SSS; m.mfp = .18f * q.r; m.alb = mix(hex(0x5FA62F), hex(0xA6E070), .5f + .5f * vnoise(p * (3.f / q.r))); m.rough = .3f; m.nb = bumpN(n, p, 7.f / q.r, .10f, 2); return;
    case M_EAU: m.alb = hex(0x2F8FE0); m.rough = .08f; m.f0 = .06f; m.emis = hex(0x3FA4F5) * .22f; return;
    case M_ACIER: m.alb = V(.46f, .47f, .49f); m.f0 = .55f; m.rough = .26f; return;
    case M_BOIS: { F v = fbm(V(p.x * .8f, p.y * 9.f, p.z * 9.f), 3); m.alb = mix(hex(0x6A4323), hex(0xA9753F), .5f + v); m.rough = .6f; return; }
    case M_CAILLE: { F r; m.kind = SSS; m.mfp = .035f; m.alb = mix(hex(0xFBEBC4), hex(0xFFF6DE), .5f + .8f * fbm(p * 6.f, 2)); r = q.k; m.alb = mix(m.alb, hex(0xF8D88A), r); m.rough = .28f; m.f0 = .045f; m.nb = bumpN(n, p, 9.f, .06f, 2); return; }
    case M_SEL: m.alb = V(.93f, .95f, .97f); m.rough = .1f; m.f0 = .08f; m.emis = V(.6f, .65f, .7f) * .12f; return;
    case M_GOUT: m.alb = hex(0xFF8A1F); m.rough = .25f; m.emis = hex(0xFF8420) * (.25f + .7f * q.k); return;
    case M_CRIST: m.alb = V(.93f, .95f, .96f); m.rough = .16f; m.f0 = .09f; m.emis = V(.75f, .82f, .9f) * .10f; return;
    case M_FOIN: { F s = sinf(dot(p - q.c, q.ax) / max(q.sc.x, 1e-3f) * 14.f); m.alb = mix(hex(0x8A7420), hex(0xC7AC4A), .5f + .3f * s + .5f * fbm(p * 14.f, 2)); m.rough = .7f; return; }
    case M_GAZ: m.kind = GEL; m.alb = hex(0xD9C2FF); m.tr = .14f + .5f * powf(1 - c, 2.f); m.emis = hex(0xB58CFF) * (.10f + .6f * powf(1 - c, 2.5f)) * q.k; return;
    case M_PETIT: m.alb = hex(0xE8D870); m.rough = .06f; m.f0 = .05f; m.emis = hex(0xE0CC58) * .20f; return;
    case M_NOYAU: m.kind = SSS; m.mfp = .1f; m.alb = hex(0xB78AE0); m.rough = .35f; m.nb = bumpN(n, p, 6, .15f, 2); return;
    case M_ADN: m.alb = q.k > .5f ? hex(0xFFC24A) : hex(0xE9E3F5); m.emis = q.k > .5f ? hex(0xFFB02A) * .5f : V(0); m.rough = .3f; return;
    case M_CELL: m.kind = GEL; m.alb = hex(0xF3E3C2); m.tr = .10f + .62f * powf(1 - c, 2.2f); m.nb = bumpN(n, p, 2.6f, .16f, 3); return;
    case M_POUDRE: m.alb = hex(0xB9E58E); m.emis = hex(0x8ED45A) * .3f; m.rough = .8f; return;
    case M_NOIR: m.alb = V(.03f); m.rough = .4f; return;
    case M_CADRAN: { V u = p - q.c; F x = dot(u, q.ax) / (q.sc.x * q.r), y = dot(u, q.az) / (q.sc.z * q.r), r = sqrtf(x * x + y * y), a = atan2f(x, -y); m.alb = V(.90f, .90f, .87f); m.rough = .25f; if (r > .93f) { m.alb = V(.4f); m.f0 = .5f; return; }      // cadran : -135° à +135° pour 0 à 60 °C
      F g = a / (PI * .75f) * 6; if (fabsf(a) < PI * .77f && r > .68f && r < .86f && fabsf(g - roundf(g)) < .06f / r) m.alb = V(.05f); F an = (q.k / 60.f - .5f) * PI * 1.5f; V d(sinf(an), -cosf(an), 0); F lo = x * d.x + y * d.y, la = fabsf(x * d.y - y * d.x); if (lo > -.12f && lo < .74f && la < .05f * (1 - .6f * lo)) m.alb = hex(0xC8201A); if (r < .09f) m.alb = V(.08f); return; }
    default: m.alb = V(.8f); return;
  }
}

struct Base : SdfScene {
  F T = 0; V brC = V(0); F brA = 0, brMax = 40;      // brume : couleur, densité, profondeur maximale
  Base() { lo = V(0); hi = V(0); }
  F forme(V p) override { return 9; }
  void matiere(V p, int face, V n, Mat &m) override {}
  void formes() { if (B.S.empty()) { B.S = {sBoite(), sCyl(), sCyl(7)}; for (int i = 0; i < 4; i++) B.S.push_back(crystal(i + 3)); B.S.push_back(sCube(.16f)); } }
  static bool voile(int k) { return k == M_GAZ || k == M_CELL; }
  void shade(const Ray &r, Hit &h, Mat &m) override { if (h.obj == 1) { m.nb = h.n; objetCommun(B.P[h.sub], h.p, h.n, r.d, m); return; } SdfScene::shade(r, h, m); }
  bool marchB(const Ray &r, F tm, F &t, int &w) { return hi.x > lo.x && march(r, tm, t, w); }
  void hit(const Ray &r, Hit &h) override { F t; int w; if (marchB(r, h.t, t, w)) { h.t = t; h.obj = 0; h.flag = w; h.sub = 0; } B.hit(r, h, 1); if (h.obj == 0) h.n = sdfN(0, 0, r.o + r.d * h.t, 0); }
  bool occ(const Ray &r, F tm) override { Hit h; h.t = tm; if (B.hit(r, h, 1) && !voile(B.P[h.sub].mat)) return true; F t; int w; return marchB(r, tm, t, w); }
  V fog(const Ray &r, F tm, F &tr, Smp &s) override { tr = expf(-brA * min(tm, brMax)); F h = r.d.y * 3.2f + .9f; return brC * ((1 - tr) * clampf(.55f + .55f * h, .35f, 1.5f)); }
  void brume(V c, F a, F mx = 40) { brC = c; brA = a; brMax = mx; fogOn = a > 0; }
  Prim &boule(V c, F r, int mat, F k = 1) { Prim p; p.c = c; p.r = max(r, 1e-4f); p.mat = mat; p.k = k; p.seed = B.P.size(); B.P.push_back(p); return B.P.back(); }
  Prim &piece(int f, V c, V sc, int mat, F rx = 0, F ry = 0, F rz = 0, F k = 1) { Prim p; p.type = POLY; p.shape = f; p.r = 1; p.sc = V(max(sc.x, 1e-4f), max(sc.y, 1e-4f), max(sc.z, 1e-4f)); p.c = c; p.mat = mat; p.k = k; rotP(p, rx, ry, rz); B.P.push_back(p); return B.P.back(); }
  void tube(V a, V b, F r, int mat, F k = 1, int f = S_HEX) { V d = b - a; F L = len(d); if (L < 1e-5f || r < 1e-5f) return; Prim p; p.type = POLY; p.shape = f; p.r = 1; p.sc = V(r, L / 2, r); p.c = (a + b) * .5f; p.ay = d / L; basis(p.ay, p.ax, p.az); p.mat = mat; p.k = k; B.P.push_back(p); }
  void enzyme(V c, F r, V dir) { V t, b; basis(norm(dir), t, b); boule(c + t * (.62f * r) - norm(dir) * (.1f * r), r * .74f, M_ENZ); boule(c - t * (.62f * r) - norm(dir) * (.1f * r), r * .70f, M_ENZ); boule(c - norm(dir) * (.55f * r), r * .66f, M_ENZ); }      // deux lobes, une fente au milieu (tournée vers dir)
  void lactose(V c, F r, int i, F t, F k = .3f) { V a = norm(alea(i, 71) + flotte(i, t * .5f, .6f)), u, w; basis(a, u, w); tube(c - u * (r * .42f) - a * (.2f * r), c - u * (r * .42f) + a * (.2f * r), r * .52f, M_LAC, k); tube(c + u * (r * .62f) - a * (.2f * r), c + u * (r * .62f) + a * (.2f * r), r * .52f, M_LAC, k); }      // deux anneaux accrochés : deux sucres
  void acide(V c, F r, int i) { V a = norm(alea(i, 72)); boule(c, r * .62f, M_ACIDE, .4f); boule(c + a * (r * .62f), r * .48f, M_ACIDE, .4f); boule(c - norm(a + V(.4f, .9f, .1f)) * (r * .58f), r * .44f, M_ACIDE, .4f); }
};
// une micelle de caséine : un amas de petites boules, et sa couche de poils
struct Micelle { V c; F r; F poils = 1; int id = 0; };
inline void lumieres(Scene &S, F e, F f = 1) { S.L.clear(); S.lsum = 0; V T(0, .2f * e, 0); S.light(quad(V(-4.2f, 4.6f, 2.6f) * e, T, 2.8f * e, 2.4f * e, V(1.f, .91f, .78f) * (18 * f))); S.light(quad(V(4.8f, 2.8f, -3.2f) * e, T, 1.4f * e, 3.2f * e, V(.80f, .87f, 1.f) * (14 * f))); S.light(quad(V(2.2f, 1.8f, 6.4f) * e, T, 3.0f * e, 2.2f * e, V(1.f, .96f, .90f) * (4.2f * f))); S.amb = V(.10f, .105f, .12f) * f; }
