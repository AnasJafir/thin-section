// Thin Section L03 · What happens inside a volcano before it erupts? (16:9, ~5 min 20)
// Plans : 0 la bouteille de soda ; 1 le volcan coupé (la roche fond, la chambre, la montée) ; 2 les bulles (fluide / collant) ;
//         3 deux éruptions côte à côte ; 4 la surveillance ; 5 la ponce. Puis la carte de fin (ponce + lame mince).
// Tous les instants suivent la voix : voix::n05 (début de la phrase n05), voix::n05f (sa fin), EDIT (carte de fin).
#pragma once
#include "roches.h"

inline Shape boite() { Shape s; for (int i = 0; i < 3; i++) for (int k = -1; k < 2; k += 2) { V n(0); n[i] = (F)k; s.n.push_back(n); s.d.push_back(1); } s.rad = 1.8f; return s; }
inline Shape cylindre(int c = 18) { Shape s; for (int i = 0; i < c; i++) { F a = TAU * i / c; s.n.push_back(V(cosf(a), 0, sinf(a))); s.d.push_back(1); } s.n.push_back(V(0, 1, 0)); s.d.push_back(1); s.n.push_back(V(0, -1, 0)); s.d.push_back(1); s.rad = 1.5f; return s; }
inline Shape tetra() { Shape s; for (V n : {V(1, 1, 1), V(-1, -1, 1), V(-1, 1, -1), V(1, -1, -1)}) { s.n.push_back(norm(-n)); s.d.push_back(.33f); } s.rad = 1.02f; return s; }
enum { S_BOITE, S_CYL, S_TETRA, S_BLOC0 };      // formes communes ; S_BLOC0 à +4 : éclats de roche
enum { M_JAUNE = 1, M_BLANC, M_PANNEAU, M_BULLE, M_POINT, M_BLOC, M_GOUTTE, M_SILICE, M_OR, M_GRIS, M_AVION, M_FIOLE, M_SODA };
inline void objetCommun(const Prim &q, V p, V n, V vue, Mat &m) {
  m.kind = DIFF; m.rough = .4f; m.f0 = .04f; F c = clampf(-dot(n, vue));
  switch (q.mat) {
    case M_JAUNE: m.alb = hex(0xE8AE24); m.rough = .35f; return;
    case M_BLANC: m.alb = V(.84f, .85f, .86f); m.rough = .25f; return;
    case M_GRIS: m.alb = V(.34f, .35f, .37f); m.rough = .3f; m.f0 = .25f; return;
    case M_OR: m.alb = hex(0xC88A2A) * .7f; m.f0 = .55f; m.rough = .28f; m.nb = bumpN(n, p, 26, .35f, 2); return;
    case M_PANNEAU: { V u = p - q.c; F a = dot(u, q.ax) / (q.sc.x * q.r) * 4, b = dot(u, q.az) / (q.sc.z * q.r) * 2; F g = min(min(fr(a), 1 - fr(a)), min(fr(b), 1 - fr(b)) * .8f); m.alb = mix(V(.55f), hex(0x122B66), sst(.03f, .07f, g)); m.rough = .12f; m.f0 = .10f; return; }
    case M_BULLE: m.kind = GEL; m.alb = hex(0xFFE2B4); m.tr = .16f + .30f * (1 - c) * (1 - c); m.emis = hex(0xFFC98A) * (q.k * (.05f + .85f * powf(1 - c, 2.5f))); return;
    case M_SODA: m.kind = GEL; m.alb = V(1.f, .97f, .90f); m.tr = .10f + .55f * powf(1 - c, 2.f); return;
    case M_POINT: m.alb = V(.5f); m.emis = hex(0xFFF1D8) * (1.7f * q.k); m.f0 = 0; return;
    case M_BLOC: { F g = fbm(p * 24.f, 2); m.alb = mix(hex(0x24201E), hex(0x575049), .5f + g); m.rough = .9f; m.f0 = .02f; m.nb = bumpN(n, p, 40, .3f, 2); m.emis = lave(.62f * q.k + .3f * g) * (q.k * sst(.02f, .0f, fabsf(g + .1f)) * 2.f); return; }
    case M_GOUTTE: m.alb = hex(0x2A120A); m.emis = lave(.72f + .28f * q.k) * (2.4f * (.4f + .6f * q.k)); return;
    case M_SILICE: m.alb = hex(0xDCE9EE); m.rough = .15f; m.f0 = .08f; m.emis = V(.62f, .80f, .92f) * (.22f * q.k); return;
    case M_AVION: m.alb = V(.86f, .88f, .90f); m.rough = .22f; m.f0 = .06f; return;
    default: m.alb = hex(0x9BE36A); m.emis = hex(0x7ED04A) * .35f; m.rough = .1f; m.f0 = .08f; return;
  }
}
struct Decor : SdfScene {      // ce que tous les plans partagent : petits objets, nuage
  F T = 0; Nuee N; V vue = V(0, 0, -1);
  void formes() { if (B.S.empty()) { B.S = {boite(), cylindre(), tetra()}; for (int i = 0; i < 4; i++) B.S.push_back(crystal(i + 3)); } }
  void objet(const Prim &q, V p, V n, Mat &m) override { objetCommun(q, p, n, vue, m); }
  void shade(const Ray &r, Hit &h, Mat &m) override { if (h.obj == 1) { m.nb = h.n; objetCommun(B.P[h.sub], h.p, h.n, r.d, m); return; } SdfScene::shade(r, h, m); }
  bool occ(const Ray &r, F tm) override { Hit h; h.t = tm; if (B.hit(r, h, 1)) { int k = B.P[h.sub].mat; if (k != M_BULLE && k != M_SODA && k != M_POINT && k != M_GOUTTE) return true; } F t; int w; return march(r, tm, t, w); }
  V fog(const Ray &r, F tm, F &tr, Smp &s) override { return N.traverse(r, tm, tr, s); }
  Prim &boule(V c, F r, int mat, F k = 1, V vel = V(0)) { Prim p; p.c = c; p.r = r; p.mat = mat; p.k = k; p.vel = vel; B.P.push_back(p); return B.P.back(); }
  void piece(int forme_, V c, V sc, int mat, F rx = 0, F ry = 0, F rz = 0) { if (mxc(sc) < 1e-4f) return; Prim p; p.type = POLY; p.shape = forme_; p.r = 1; p.sc = sc; p.c = c; p.mat = mat; rotP(p, rx, ry, rz); B.P.push_back(p); }
};
inline void lumieres(Scene &S, F e, F f = 1) { S.L.clear(); S.lsum = 0; V T(0, .2f * e, 0); S.light(quad(V(-4.6f, 4.4f, .8f) * e, T, 2.6f * e, 2.2f * e, V(1.f, .90f, .76f) * (23 * f))); S.light(quad(V(4.6f, 2.6f, -3.4f) * e, T, 1.4f * e, 3.2f * e, V(.66f, .82f, 1.f) * (15 * f))); S.light(quad(V(-1.4f, 1.6f, 6.6f) * e, T, 3.2f * e, 2.2f * e, V(1.f, .96f, .90f) * (6.2f * f))); S.amb = V(.10f, .11f, .13f) * f; }

// ── plan 0 : la bouteille de boisson gazeuse (la comparaison du British Geological Survey)
struct Bouteille : Decor {
  F ang = 0, capUp = 0, capX = 0, mous = 0, t0 = 0; V piv = V(0, -.9f, 0); enum { VERRE = 3, FOND = 4 };
  Bouteille() { lo = V(-1.f, -1.2f, -1.f); hi = V(1.6f, 1.9f, 1.f); pas = .8f; }
  static F R(F y) { static const F P[][2] = {{-1.f, .40f}, {-.9f, .425f}, {-.5f, .415f}, {-.15f, .40f}, {.15f, .415f}, {.36f, .40f}, {.56f, .325f}, {.76f, .225f}, {.95f, .168f}, {1.12f, .148f}, {1.22f, .146f}, {1.33f, .146f}}; if (y <= -1) return .40f; for (int i = 1; i < 12; i++) if (y <= P[i][0]) { F u = (y - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); auto q = [&](int k) { return P[min(11, max(0, k))][1]; }; F a = q(i - 2), b = q(i - 1), c = q(i), d = q(i + 1); return .5f * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u) + .022f * sst(.018f, .008f, fabsf(y - 1.20f)); } return .146f; }
  static F ext(V q) { F r = sqrtf(q.x * q.x + q.z * q.z); F fondB = -1.f + .055f * sst(.34f, .10f, r) - q.y; return smax(max((r - R(q.y)) * .75f, q.y - 1.33f), fondB, .07f); }
  V loc(V p) const { return rotZ(p - piv, -ang) + piv; }
  F liquide(V q) const { F niv = .66f; if (ang != 0) niv += .35f * q.x * ang * 4; return max(ext(q) + .040f, q.y - niv); }
  F mousse(V q) const { if (mous <= 0) return 9; return max(ext(q) + .042f, max(.60f - .25f * mous - q.y + .03f * vnoise(q * 9.f), q.y - mix(.62f, 1.36f, mous))) ; }
  F capsule(V q) const { V c = q - V(capX, 1.33f + capUp, 0); if (capUp > 0) c = rotZ(c, capUp * 2.6f); F r = sqrtf(c.x * c.x + c.z * c.z), a = atan2f(c.z, c.x), y = c.y; F jup = .172f + .030f * sst(.03f, -.09f, y) + .007f * cosf(21 * a) * sst(.02f, -.06f, y); F d = max(r - jup, max(y - .055f + .25f * r * r, -.085f - y)); return max(d, -max(r - jup + .018f, y - .025f)) * .7f; }
  F forme(V p) override { V q = loc(p); F d = min(liquide(q), min(mousse(q), capsule(q))); if (zc < 3) { F e = ext(q); d = min(d, max(max(e, -.036f - e), max(zc - .02f - p.z, q.y - 1.33f))); } return d; }
  void hit(const Ray &r, Hit &h) override { Decor::hit(r, h); V a = lo, b = hi; b.z = min(b.z, zc); F t0 = 1e-3f, t1 = h.t; for (int k = 0; k < 3; k++) { F iv = 1 / (fabsf(r.d[k]) > 1e-9f ? r.d[k] : 1e-9f), u = (a[k] - r.o[k]) * iv, v = (b[k] - r.o[k]) * iv; t0 = max(t0, min(u, v)); t1 = min(t1, max(u, v)); } if (t0 >= t1) return;
    F t = t0; F s0 = ext(loc(r.o + r.d * t)); F sg = s0 < 2e-3f ? -1.f : 1.f; if (sg < 0) t += .004f; for (int i = 0; i < 120 && t < t1; i++) { V p = r.o + r.d * t; F d = sg * ext(loc(p)); if (d < 8e-4f) { if (sg < 0 && t < t0 + .012f) { t += .006f; continue; } h.t = t; h.obj = sg > 0 ? VERRE : FOND; auto f = [&](V q) { return ext(loc(q)); }; F e = .003f; h.n = norm(V(f(p + V(e, 0, 0)) - f(p - V(e, 0, 0)), f(p + V(0, e, 0)) - f(p - V(0, e, 0)), f(p + V(0, 0, e)) - f(p - V(0, 0, e)))); if (sg < 0) h.n = -h.n; return; } t += max(d * .85f, .0015f); } }
  bool occ(const Ray &r, F tm) override { return Decor::occ(r, tm); }
  void shade(const Ray &r, Hit &h, Mat &m) override { if (h.obj == VERRE || h.obj == FOND) { V q = loc(h.p); m.kind = GEL; m.alb = hex(0x9FD8B4); F c = clampf(-dot(h.n, r.d)); m.tr = h.obj == VERRE ? .04f + .42f * powf(1 - c, 2.6f) : .16f; m.nb = h.n; F id, w = worley(V(q.x, q.y, q.z) * 21.f, id); if (id < .30f && q.y < 1.1f && h.obj == VERRE) m.nb = norm(h.n + V(h1((int)(id * 9999), 1) - .5f, h1((int)(id * 9999), 2) - .3f, h1((int)(id * 9999), 3) - .5f) * (.9f * sst(.35f, .1f, 1 - w - .45f))); return; } Decor::shade(r, h, m); }
  void matiere(V p, int face, V n, Mat &m) override {
    V q = loc(p); F b = liquide(q), c = capsule(q), s = mousse(q); m.kind = DIFF; F e = ext(q);
    if (zc < 3 && p.z > zc - .03f && e > -.038f && e < .003f && c > .002f && s > .002f) { m.alb = hex(0x86B8A2); m.emis = hex(0x5FA88A) * .05f; m.rough = .12f; m.f0 = .06f; return; }      // la tranche du verre
    if (c <= b && c <= s) { m.alb = hex(0xB3221C); m.rough = .22f; m.f0 = .07f; if (capUp > 0 && dot(n, V(0, 1, 0)) < -.3f) m.alb = V(.6f); return; }
    if (s < b + .002f) { F id, w = worley(q * 30.f, id), i2, w2 = worley(q * 62.f, i2); m.kind = SSS; m.mfp = .03f; m.alb = mix(hex(0xE9C68A), hex(0xFFF7E6), sst(0, .22f, w) * (.75f + .25f * sst(0, .2f, w2))); m.rough = .35f; m.nb = norm(n + V(id - .5f, i2 - .5f, 0) * .35f); return; }
    m.kind = SSS; m.mfp = .16f; m.rough = .05f; m.f0 = .03f; m.alb = mix(hex(0xC25F0C), hex(0xF0A02A), sst(-1.f, .7f, q.y + .1f * fbm(q * 2.f, 2))); if (face == COUPE) m.nb = bumpN(n, q, 3, .02f, 2); }
  void setup(F t) {      // secousse, bulles qui naissent et montent, capsule qui saute, mousse
    T = t; formes(); B.P.clear(); F env = R01(t, voix::n03 + 2.4f, voix::n03 + 2.9f) * (1 - R01(t, voix::n03f - .2f, voix::n03f + .4f)); ang = .26f * sinf(t * 15.f) * env; if (fabsf(ang) < 1e-5f) ang = 0;
    t0 = voix::n04 + .35f; F pop = seg01(t, t0, t0 + .9f); capUp = 2.6f * eout(pop); capX = .7f * pop; mous = .35f * R01(t, voix::n03 + 2.8f, voix::n03f) + .65f * R01(t, t0 - .05f, t0 + .12f);
    F b0 = voix::n03 + 2.5f; for (int i = 0; i < 150; i++) { bool calme = i < 26; F x = (h1(i, 1, 3) - .5f) * .74f, tb = calme ? -9 : b0 + 1.6f * h1(i, 2, 3), u = t - tb; if (u < 0) continue; F y = -.92f + 1.56f * fr(h1(i, 3, 3) + u * (.16f + .25f * h1(i, 4, 3))); F r = (calme ? .008f : .011f + .026f * powf(h1(i, 5, 3), 2.f)) * sst(0, .3f, u); if (y > .62f - r) continue; F lim = R(y) - .06f - r; x = clampf(x, -lim, lim); boule(rotZ(V(x + .008f * sinf(t * 7 + i), y, zc < 1 ? zc - r * .1f : .3f * (h1(i, 6, 3) - .5f)) - piv, ang) + piv, r, M_SODA); }
    if (t > t0 && t < voix::n05 + 1) { N.boite(V(-1.05f, 1.2f, -.8f), V(1.05f, 4.3f, .8f), .021f); N.sig = 34; N.alb = V(.93f, .88f, .78f); N.cle = V(1.f, .95f, .86f) * 1.5f; N.ciel = V(.34f, .35f, .38f); fogOn = 1; std::vector<Bouffee> L;
      F fin = R01(t, t0 + 2.2f, t0 + 3.2f); for (int i = 0; i < 210; i++) { F cyc = 1.25f, ph = (t - t0) / cyc - h1(i, 1, 4); int c = (int)floorf(ph); if (c < 0) continue; F u = (ph - c) * cyc; int id = i + 211 * c; F a = TAU * h1(id, 2, 4), sp = .05f + .42f * powf(h1(id, 3, 4), 1.6f), v = (3.7f + 1.1f * h1(id, 4, 4)) * (1 - .8f * fin); V p(cosf(a) * sp * u, 1.31f + v * u - 3.1f * u * u, sinf(a) * sp * u); F r = (.075f + .13f * u) * sst(0, .03f, u) * sst(cyc, cyc * .72f, u) * (1 - .6f * fin); if (p.y < 1.25f || r < .02f) continue; L.push_back({p, r, u * 2, 1, 0, id, V(-sinf(a), 0, cosf(a))}); }
      N.verse(L); N.eclaire(V(-4.6f, 4.4f, 3.f));
      for (int i = 0; i < 90; i++) { F ph = (t - t0) / 1.3f - h1(i, 1, 6); int c = (int)floorf(ph); if (c < 0) continue; F u = (ph - c) * 1.3f; int id = i + 97 * c; F a = TAU * h1(id, 2, 6), sp = .3f + .9f * h1(id, 3, 6), v = (3.6f + 1.2f * h1(id, 4, 6)) * (1 - .8f * fin); V vel(cosf(a) * sp, v - 6.2f * u, sinf(a) * sp); boule(V(vel.x * u, 1.33f + v * u - 3.1f * u * u, vel.z * u), .010f + .018f * h1(id, 5, 6), M_SODA, 1, vel); } }
    if (!LITE) B.build(); }
};

// ── plans 1 et 4 : le volcan coupé en deux, posé sur un bloc de croûte. Rien n'est à l'échelle.
struct Volcan : Decor {
  F swell = 0, cham = 0, fill = 0, fiss = 0, melt = 0, rise = 0, lava = 0, quake = 0, inst = 0, sat = 0, gas = 0, tilt = 0, carte = 0;
  struct Blob { V c; F r; }; std::vector<Blob> bl; struct Onde { V c; F u, k; }; std::vector<Onde> on;
  static constexpr F XW = 3.6f, YB = -3.4f, ZD = 2.9f, YC = -1.8f, YF = 1.27f;
  F yf() const { return YF + .34f * swell; }      // le fond du cratère, soulevé par le gonflement
  static Relief &R() { static Relief r; return r; }
  Volcan() { lo = V(-3.7f, -3.5f, -3.f); hi = V(3.7f, 2.3f, 3.f); zc = 0; dn = .007f; pas = .9f; }
  static F brut(F r) { return r < 2.8f ? 1.85f * powf(1 - r / 2.8f, 1.5f) : 0; }
  static F cone(F r) { return min(brut(r), 1.5f) - .24f * (1 - sst(0, .3f, r)); }
  static void prepare() { Relief &r = R(); if (r.nx) return; r.build(-3.75f, -3.05f, 3.75f, 3.05f, LITE ? .06f : .009f, [](F x, F z) { F a = atan2f(z, x), q = sqrtf(x * x + z * z), k = q * (1 + .07f * vnoise(V(cosf(a) * 1.5f, sinf(a) * 1.5f, 2)) * sst(.35f, 1.2f, q)); F h = cone(k), rid = 1 - 2 * fabsf(vnoise(V(cosf(a) * 4.5f, sinf(a) * 4.5f, q * .9f))); return h + .05f * rid * sst(.3f, .8f, q) * sst(2.7f, 1.2f, q) + .05f * fbm(V(x * 1.1f, 3, z * 1.1f), 4) * sst(.3f, 1.f, q); }); if (LITE) return;
    r.erode(150000, 1.f, 1, [](F x, F z) { F q = sqrtf(x * x + z * z); return sst(.33f, .42f, q) * (q < 2.6f ? 1.f : .35f); }); r.foret(.036f, .020f, [&r](F x, F z) { F y = r(x, z); return clampf((.42f - y) * 3 + .55f * fbm(V(x * 1.6f, 7, z * 1.6f), 3) - .25f) * sst(.72f, .84f, r.normale(x, z).y); }); }
  F gonf(F x, F z) const { return swell > 0 ? swell * .34f * expf(-(x * x + z * z) / 1.6f) : 0; }
  F top(F x, F z) const { return R()(x, z) + gonf(x, z); }
  F forme(V p) override { F d = (p.y - top(p.x, p.z)) * .52f; return max(d, max(fabsf(p.x) - XW, max(YB - p.y, fabsf(p.z) - ZD))); }
  // le magma : distance signée approchée (négative dedans)
  F chamD(V p) const { F s = .22f + .78f * cham, x = p.x / (1.28f * s), y = (p.y - YC - .03f * sinf(p.x * 2)) / ((p.y > YC ? .46f : .36f) * s); return (sqrtf(x * x + y * y) - 1) * .36f * s + .05f * fbm(V(p.x * 2.6f, p.y * 3.4f, 1), 3); }
  static F axe(F y) { return .055f * sinf(y * 2.2f + .4f) + .018f * sinf(y * 7.f); }
  F condD(V p) const { if (fill <= 0) return 9; F w = .070f + .018f * vnoise(V(1, p.y * 4.f, 0)) + .05f * sst(-1.15f, -1.45f, p.y) + .11f * sst(yf() - .12f, yf() + .04f, p.y) * lava, yt = mix(YC, yf() + .02f, fill); return max(fabsf(p.x - axe(p.y)) - w, max(p.y - yt - .06f, YC - p.y)); }
  F fissD(V p) const { if (fiss <= 0) return 9; F y0 = -.55f, y1 = 1.12f + .20f * swell, x = axe(y0) - (p.y - y0) * .60f + .04f * sinf(p.y * 5) + .015f * vnoise(V(p.y * 9.f, 2, 0)); return max(fabsf(p.x - x) - .024f - .012f * vnoise(V(3, p.y * 6, 0)), max(y0 - p.y, p.y - mix(y0, y1, fiss))); }
  F fondD(V p) const { if (melt <= 0) return 9; F s = 0; V w = p + V(vnoise(p * 3.1f), vnoise(p * 3.1f + V(5)), 0) * .07f; for (auto &b : bl) { F dx = w.x - b.c.x, dy = (w.y - b.c.y) * .72f; s += expf(-(dx * dx + dy * dy) / (b.r * b.r)); } F d = (.55f - s) * .16f; F zone = melt * sst(-2.35f, -3.0f, p.y + .25f * vnoise(V(p.x * 1.3f, 4, 0))) * (1 - .92f * cham); if (zone > .02f) { F id, k = worley(V(w.x * 5.2f, w.y * 7.f, .3f), id); d = min(d, (k - .13f * zone * (.4f + id)) / 9.f); } return d; }
  F mag(V p, F &halo) const { F d = min(condD(p), fissD(p)); if (cham > .01f) d = smin(d, chamD(p), .06f); halo = d; if (p.y < -1.3f) { F f = fondD(p); halo = min(d, f * 5.f); d = min(d, f); } return d; }
  void coupe(V p, V n, Mat &m) const {
    F ha, dm = mag(p, ha); if (dm < 0) { F col = sst(-1.45f, -1.2f, p.y); F a = col < 1 ? chaleur(p, T, V(.03f, .05f, 0), V(1.7f, 2.3f, 1), -dm, 0) : 0, b = col > 0 ? chaleur(p, T, V(0, .42f, 0), V(6.f, 1.5f, 1), -dm * 1.6f, 0) : 0; brule(m, mix(a, b, col), 1.05f); return; }
    F r = sqrtf(p.x * p.x + p.z * p.z), h0, hx, hy, e = .006f; auto f = [&](V q, F &h) { q.y -= gonf(q.x, q.z) * sst(-2.4f, 0, q.y); F b = brut(sqrtf(q.x * q.x + q.z * q.z)); return q.y > -.05f + .03f * vnoise(q * 3.f) && b > .03f ? cone_(q, clampf(q.y / b, 0, 1.2f), h) : croute(q, h); };
    m.kind = DIFF; m.rough = .8f; m.f0 = .025f; m.ras = .2f; m.alb = f(p, h0); f(p + V(e, 0, 0), hx); f(p + V(0, e, 0), hy); m.nb = norm(n + V(clampf((h0 - hx) * .5f, -.4f, .4f), clampf((h0 - hy) * .5f, -.4f, .4f), 0));
    dm = max(ha, 0.f); F ch = expf(-dm / .085f); m.emis = lave(.5f) * (.50f * ch * ch) + hex(0xFF5A18) * (.055f * expf(-dm / .24f)); m.alb = mix(m.alb, m.alb * V(.74f, .50f, .42f), sst(.10f, .0f, dm));      // la roche cuite et éclairée par le magma
    for (auto &o : on) { F d = len(p - o.c), k = 0; for (int i = 0; i < 3; i++) { F R0 = .62f * o.u - .075f * i; if (R0 > 0) k += gauss((d - R0) / .011f) * (1 - .28f * i); } m.emis += hex(0xFFE0A0) * (o.k * (2.4f * k * (1 - o.u) * (1 - o.u) + 3.f * gauss(d / .035f) * sst(.35f, 0, o.u))); } }
  void matiere(V p, int face, V n, Mat &m) override {
    if (face == COUPE) { coupe(p, n, m); return; } F y = R()(p.x, p.z), r = sqrtf(p.x * p.x + p.z * p.z);
    if (p.y < top(p.x, p.z) - .02f) { F h; m.kind = DIFF; m.rough = .9f; m.f0 = 0; m.alb = croute(p, h); m.nb = bumpN(n, p, 9, .2f, 2); return; }
    terrain(p, n, R(), y, r > .30f ? 1.08f : 9.f, sst(.10f, .30f, brut(r)), m); m.alb = mix(m.alb, hex(0x5A3A30), sst(.40f, .24f, r));
    if (carte > 0) { F u = gonf(p.x, p.z) / (.34f * max(swell, .01f)), ph = fr(u * 6.5f), k = carte * sst(.02f, .10f, u); V a(.5f + .5f * cosf(TAU * ph), .5f + .5f * cosf(TAU * (ph - .33f)), .5f + .5f * cosf(TAU * (ph - .67f))); F bal = sst(-.05f, .05f, (carte * 1.3f - .15f) * 7.2f - 3.6f - p.x); m.alb = mix(m.alb, a * (.25f + .75f * clampf(lum(m.alb) * 2.2f + .25f)), .72f * sst(0, .3f, k) * bal); }      // la carte des déformations, vue par satellite
    if (lava > 0 && r < .30f) { F k = lava * sst(.29f, .22f, r + .03f * vnoise(p * 14.f)); if (k > .5f) brule(m, chaleur(p, T, V(.1f, 0, .06f), V(5, 5, 5), .2f, 0) * k, 1.15f); else m.emis = lave(.45f) * (.25f * lava); }
    if (fiss > .97f) { F d = len(V(p.x + 1.02f, 0, p.z + .05f)); if (d < .09f) brule(m, .8f * sst(.09f, .03f, d) + .1f, 1.f); } }
  V surf(F x, F z) const { return V(x, top(x, z), z); }
  // instruments (modèles simplifiés, très agrandis) : sismomètres, stations GPS, inclinomètre, satellite
  V seis[2] = {V(-1.9f, 0, -.9f), V(1.62f, 0, -.55f)}, gps[2] = {V(-1.05f, 0, -.42f), V(.80f, 0, .78f)}, tm = V(-.62f, 0, 1.02f), satP = V(1.35f, 3.05f, -.9f);
  void setup(F t) {
    T = t; formes(); B.P.clear(); on.clear(); for (int i = 0; i < 2; i++) { seis[i].y = top(seis[i].x, seis[i].z); gps[i].y = top(gps[i].x, gps[i].z); } tm.y = top(tm.x, tm.z);
    if (quake > 0) for (int i = 0; i < 9; i++) {      // séismes : des ondes brèves autour de la chambre et le long du conduit
      F per = 1.9f + 1.5f * h1(i, 1, 9), ph = t / per + h1(i, 2, 9); int c = (int)floorf(ph); F u = (ph - c) * per / 1.15f; if (u > 1) continue; int id = i + 40 * c; F a = TAU * h1(id, 3, 9), s = .22f + .78f * cham; V q = i < 6 ? V(cosf(a) * (1.28f * s + .15f + .25f * h1(id, 4, 9)), YC + sinf(a) * (.46f * s + .18f), 0) : V((h1(id, 5, 9) - .5f) * .7f, mix(YC + .7f, yf() - .5f, h1(id, 6, 9)), 0); on.push_back({q, u, quake}); }
    if (inst > 0) { F s = sst(0, 1, inst); for (int i = 0; i < 2; i++) {
        V q = seis[i]; piece(S_BOITE, q + V(0, .045f, 0) * s, V(.095f, .055f, .075f) * s, M_JAUNE); piece(S_BOITE, q + V(0, .105f, 0) * s, V(.102f, .008f, .082f) * s, M_GRIS); piece(S_CYL, q + V(.13f, .16f, 0) * s, V(.008f, .17f, .008f) * s, M_GRIS); piece(S_BOITE, q + V(.13f, .30f, .02f) * s, V(.085f, .006f, .058f) * s, M_PANNEAU, .75f, 0, 0);      // caisson, panneau solaire
        V g = gps[i]; F s = sst(0, 1, inst) * (i == 0 ? 1.f : sst(1.1f, 1.8f, zc)); if (s < .01f) continue; for (int k = 0; k < 3; k++) { F a = TAU * k / 3 + .5f; piece(S_CYL, g + V(cosf(a) * .055f, .13f, sinf(a) * .055f) * s, V(.008f, .155f, .008f) * s, M_GRIS, -sinf(a) * -.36f, 0, cosf(a) * .36f); } piece(S_CYL, g + V(0, .285f, 0) * s, V(.078f, .010f, .078f) * s, M_BLANC); boule(g + V(0, .275f, 0) * s, .062f * s, M_BLANC); piece(S_CYL, g + V(0, .02f, 0) * s, V(.10f, .02f, .10f) * s, M_GRIS); } }      // trépied, antenne
    if (tilt > 0 && zc > 1.2f) { F s = sst(0, 1, tilt) * sst(1.2f, 1.8f, zc), a = .10f * sinf(t * 1.5f) * s; V c = tm + V(0, .10f, 0) * s; piece(S_BOITE, c, V(.17f, .042f, .034f) * s, M_JAUNE, 0, 0, .16f + a); V ax = V(cosf(.16f + a), sinf(.16f + a), 0), n0 = V(-ax.y, ax.x, 0); piece(S_CYL, c + n0 * (.030f * s) + V(0, 0, .018f) * s, V(.022f, .058f, .022f) * s, M_FIOLE, 0, 0, PI / 2 + .16f + a); boule(c + n0 * (.034f * s) + ax * (.030f * clampf(a * 12, -1, 1) * s) + V(0, 0, .034f) * s, .013f * s, M_BLANC); }      // inclinomètre, dessiné comme un niveau
    if (sat > 0) { V c = satP + V(.25f * sinf(t * .2f), 0, 0); F s = sst(0, 1, sat); piece(S_BOITE, c, V(.12f, .13f, .10f) * s, M_OR, 0, .4f, 0); V dx(cosf(.4f), 0, -sinf(.4f)); for (int g = -1; g < 2; g += 2) { piece(S_BOITE, c + dx * (.42f * g * s), V(.27f, .007f, .11f) * s, M_PANNEAU, .5f, .4f, 0); piece(S_CYL, c + dx * (.14f * g * s), V(.010f, .05f, .010f) * s, M_GRIS, 0, 0, PI / 2); } piece(S_BOITE, c + V(-.02f, -.16f, .07f) * s, V(.20f, .012f, .055f) * s, M_BLANC, .7f, .4f, 0); }      // corps, panneaux, antenne radar
    if (gas > 0) { N.boite(V(-1.3f, yf() - .1f, -1.5f), V(2.1f, 4.2f, .9f), .036f); N.sig = 3.4f; N.alb = V(.62f, .66f, .70f); N.cle = V(1.f, .95f, .88f) * 1.3f; N.relief = .45f; fogOn = 1; std::vector<Bouffee> L; for (int i = 0; i < 70; i++) { F ph = t * .16f + h1(i, 1, 11); int c = (int)floorf(ph); F u = ph - c; int id = i + 71 * c; F a = TAU * h1(id, 2, 11), sp = .10f + .55f * u; L.push_back({V(cosf(a) * sp * .6f + .75f * u * u, yf() + .02f + 2.5f * powf(u, .85f), -.2f + sinf(a) * sp * .5f), (.10f + .34f * u) * gas * sst(0, .08f, u) * sst(1, .75f, u), u * 3, 1, 0, id, V(-sinf(a), 0, cosf(a))}); } N.verse(L); N.eclaire(V(-4.6f, 4.4f, .8f)); }
    if (lava > 0 && gas <= 0) for (int i = 0; i < 46; i++) { F per = .95f, ph = t / per + h1(i, 1, 14); int c = (int)floorf(ph); F u = (ph - c) * per; int id = i + 47 * c; F a = TAU * h1(id, 2, 14), sp = .10f + .30f * h1(id, 3, 14), v = 1.1f + 1.3f * h1(id, 4, 14); V vel(cosf(a) * sp, v - 4.2f * u, sinf(a) * sp - .06f), p = V(axe(yf()) + vel.x * u, yf() + v * u - 2.1f * u * u, -.08f + vel.z * u); F r = (.007f + .015f * h1(id, 5, 14)) * lava; if (p.y > top(p.x, p.z) - .05f) boule(p, r, M_GOUTTE, 1 - .6f * u, vel); }      // éclaboussures de lave
    bl.clear(); if (melt > 0) for (int i = 0; i < 24; i++) {      // la roche fond par endroits ; les poches se rejoignent et montent
      V b((h1(i, 1, 12) - .5f) * 5.6f, -3.2f + .5f * h1(i, 2, 12), 0); F d = h1(i, 3, 12) * .45f, u = eio(clampf((rise - d) / (1 - .45f))); V e(.9f * (h1(i, 4, 12) - .5f), YC - .05f, 0); Blob q; q.c = mix(b, e, u); q.c.x += .05f * sinf(t * .7f + i) + .10f * sinf(q.c.y * 5 + i) * u * (1 - u) * 4; q.r = (.05f + .15f * melt * (.5f + .5f * h1(i, 5, 12))) * (1 - .40f * u); bl.push_back(q); }
    if (!LITE) B.build(); }
};

// ── plan 2 : deux conduits de magma coupés en long, dans la roche. À gauche, un magma fluide ; à droite, un magma collant, riche en silice.
struct Bulles : Decor {
  F diss = 0, chains = 0; std::vector<V> heroB; V heroC = V(1.45f, .35f, .1f); static constexpr F CX = 1.35f, LG = .80f;
  Bulles() { lo = V(-7.f, -4.2f, -.8f); hi = V(7.f, 4.2f, .5f); zc = 0; }
  F forme(V p) override { return max(max(fabsf(p.x) - 6.9f, fabsf(p.y) - 4.1f), fabsf(p.z) - .75f); }
  static F paroi(F x, F y, int s) { F cx = (s ? CX : -CX) + .05f * sinf(y * 1.4f + s * 2) + .02f * vnoise(V(y * 3.f, s * 5.f, 0)); return fabsf(x - cx) - LG - .06f * vnoise(V(y * 1.1f, s * 9.f + (x > cx ? 3 : 0), 0)) - .018f * vnoise(V(y * 6.f, s * 4.f, 1)); }
  void matiere(V p, int face, V n, Mat &m) override {
    int s = p.x > 0; F d = paroi(p.x, p.y, s); if (d < 0) { brule(m, s ? chaleur(p, T, V(0, .03f, 0), V(1.2f, 1.6f, 1), -d, .9f) : chaleur(p, T, V(0, .55f, 0), V(2.4f, 1.f, 1), -d, 0), s ? .80f : .66f); return; }
    F h0, hx, hy, e = .008f; auto f = [](V q, F &h) { return croute(V(q.x * .55f + 3, q.y * .30f - 2.75f, q.z), h); }; m.kind = DIFF; m.rough = .75f; m.f0 = .03f; m.ras = .2f; m.alb = f(p, h0) * .62f; f(p + V(e, 0, 0), hx); f(p + V(0, e, 0), hy); m.nb = norm(n + V(clampf((h0 - hx) * .5f, -.4f, .4f), clampf((h0 - hy) * .5f, -.4f, .4f), 0)); F ch = expf(-d / .10f); m.alb = mix(m.alb, hex(0x2E1D18), .75f * sst(.16f, 0, d)); m.emis = lave(.5f) * (.42f * ch * ch) + hex(0xFF5A18) * (.07f * expf(-d / .5f)); }
  void setup(F t) {
    T = t; formes(); B.P.clear(); heroB.assign(2, V(0)); F best[2] = {9, 9}; diss = R01(t, voix::n18 + .5f, voix::n18 + 1.5f) * (1 - R01(t, voix::n21, voix::n21 + 3.f)); chains = R01(t, voix::n26 - .2f, voix::n26 + 2.4f);
    auto borne = [](F x, F y, int s, F r) { F cx = s ? CX : -CX; F l = LG - .10f - r; return cx + clampf(x - cx, -l, l) + .05f * sinf(y * 1.4f + s * 2); };
    if (diss > .01f) for (int s = 0; s < 2; s++) for (int i = 0; i < 260; i++) { F v = s ? .02f : .16f; F y = -3.6f + fmodf(7.2f * h1(i, 2, 60 + s) + v * (t - voix::n18 + 4), 7.2f), x = borne((s ? CX : -CX) + (h1(i, 1, 60 + s) - .5f) * 2 * LG + .03f * sinf(t * 1.3f + i), y, s, .01f); F k = .6f + .4f * sinf(t * 2.f + i * 1.7f); boule(V(x, y, .004f), .0105f * diss * (.75f + .5f * h1(i, 3, 60)), M_POINT, k); }
    for (int s = 0; s < 2; s++) for (int i = 0; i < (s ? 120 : 62); i++) {      // les bulles naissent d'abord en haut, là où la pression est plus faible
      F x0 = (s ? CX : -CX) + (h1(i, 1, 30 + s) - .5f) * 1.6f, y0 = -3.3f + 6.7f * h1(i, 2, 30 + s), tf = voix::n21 + .2f + 2.4f * (3.4f - y0) / 6.7f, g = sst(tf, tf + .8f, t); if (g <= 0) continue; F y = y0, vy = 0; int id = i;
      if (!s) { F u = max(0.f, t - voix::n23 + .4f); vy = .55f + .45f * h1(i, 3, 30); F Y = y0 + 3.6f + vy * u; int c = (int)floorf(Y / 7.4f); y = -3.6f + Y - 7.4f * c; id = i + 63 * c; if (c) x0 = -CX + (h1(id, 1, 30) - .5f) * 1.6f, g = 1; } else { vy = .016f; y = y0 + vy * max(0.f, t - voix::n23); }
      F mont = clampf((y + 3.3f) / 6.7f), r = (s ? .030f + .050f * mont + .060f * powf(h1(i, 4, 31), 3.f) : .035f + .085f * mont + .06f * powf(h1(id, 4, 31), 3.f)) * g; if (s) r *= 1 + .55f * R01(t, voix::n29, voix::n29f) * (.4f + .6f * h1(i, 5, 31)) + .02f * sinf(t * 3 + i); if (r < .004f) continue;
      F x = borne(x0 + (s ? 0 : .05f * sinf(t * 2.1f + id * 2.f)), y, s, r); boule(V(x, y, -r * .30f), r, M_BULLE, 1, V(0, vy, 0)); F dd = len(V(x - (s ? CX + .25f : -CX - .2f), y - (s ? .75f : .35f), 0)); if (r > .07f && dd < best[s]) best[s] = dd, heroB[s] = V(x, y, r * .6f); }
    if (chains > 0) { F bh = 9; for (int s = 0; s < 2; s++) for (int k = 0; k < (s ? 30 : 10); k++) {      // la silice : des tétraèdres accrochés par leurs sommets ; longs et emmêlés à droite, rares et courts à gauche
        F x = borne((s ? CX : -CX) + (h1(k, 1, 90 + s) - .5f) * 1.5f, 0, s, .05f), y = -3.f + 6.2f * h1(k, 2, 90 + s), a = TAU * h1(k, 3, 90 + s), z = .05f + .08f * h1(k, 6, 90); if (!s) y = -3.4f + fmodf(y + 3.4f + .35f * t, 6.8f); int n = s ? 26 + 16 * h1(k, 4, 90) : 4; F pas_ = .062f; for (int j = 0; j < n; j++) { F ap = sst(j / (F)n * .7f, j / (F)n * .7f + .3f, chains); if (ap <= 0) break; a += .95f * vnoise(V(j * .33f, k * 3.7f + s * 11, t * .06f)); x += cosf(a) * pas_; y += sinf(a) * pas_; if (paroi(x, y, s) > -.05f) { a += PI * .55f; x += (s ? CX - x : -CX - x) * .08f; } z = clampf(z + .02f * vnoise(V(j * .5f, k * 1.3f, 8)), .03f, .16f);
            Prim p; p.type = POLY; p.shape = S_TETRA; p.r = .050f * ap; p.c = V(x, y, z); p.mat = M_SILICE; p.k = 1; rotP(p, .6f + .5f * (j & 1), a + (j & 1) * PI, .4f * k); B.P.push_back(p); F q = len(V(x - CX - .3f, y - .35f, 0)); if (s && q < bh) bh = q, heroC = p.c; } } }
    if (!LITE) B.build(); }
};

// ── plan 3 : deux éruptions côte à côte, coupées. À gauche un volcan bouclier (pentes douces, lave fluide) d'où sort une coulée ; à droite un volcan composite (pentes raides) qui explose.
struct Duo : Decor {
  F flow = 0, boom = 0, teph = 0, pyro = 0, dome = 0, ashOut = 0, av = -1; V front = V(0), heroT = V(0), heroP = V(0);
  static constexpr F XL = -2.7f, XR = 2.7f; static Relief &R() { static Relief r; return r; }
  Duo() { lo = V(-5.7f, -1.7f, -2.9f); hi = V(5.7f, 2.4f, 2.9f); zc = 0; dn = .007f; pas = .9f; }
  static F brutL(F r) { return r < 2.6f ? .85f * powf(1 - r / 2.6f, 1.2f) : 0; } static F brutR(F r) { return r < 1.9f ? 2.0f * powf(1 - r / 1.9f, 1.6f) : 0; }
  static F shield(F r) { return min(brutL(r), .70f) - .10f * (1 - sst(.05f, .34f, r)); } static F strato(F r) { return min(brutR(r), 1.72f) - .16f * (1 - sst(0, .2f, r)); }
  static F zf(F x) { return -.52f + .15f * sinf(x * 1.7f) + .05f * sinf(x * 4.3f); }
  static void prepare() { Relief &r = R(); if (r.nx) return; r.build(-5.75f, -2.95f, 5.75f, .2f, LITE ? .06f : .009f, [](F x, F z) { F a = sqrtf((x - XL) * (x - XL) + z * z), b = sqrtf((x - XR) * (x - XR) + z * z), g = atan2f(z, x - XR), rid = 1 - 2 * fabsf(vnoise(V(cosf(g) * 4.f, sinf(g) * 4.f, b))); F hl = shield(a) + .018f * (1 - 2 * fabsf(fbm(V(x * 4.f, 1, z * 4.f), 3))) * sst(.36f, .6f, a) * sst(2.6f, 1.8f, a), hr = strato(b) + .05f * rid * sst(.25f, .6f, b) * sst(1.9f, 1.f, b); F h = smax(hl, hr, .05f) + .045f * fbm(V(x * 1.1f, 5, z * 1.1f), 4) * sst(.2f, .8f, min(a, b)); F s = XL - .2f - x; if (s > -.1f && s < 2.9f) h -= .05f * gauss((z - zf(x)) / .17f) * sst(-.1f, .15f, s); return h; }); if (LITE) return;
    r.erode(150000, 1.f, 3, [](F x, F z) { F b = sqrtf((x - XR) * (x - XR) + z * z), a = sqrtf((x - XL) * (x - XL) + z * z); return b < 1.9f ? sst(.21f, .30f, b) : a < 2.4f ? .10f * sst(.35f, .5f, a) : .3f; }); r.foret(.034f, .018f, [&r](F x, F z) { F y = r(x, z), s = XL - .2f - x, k = s > -.2f && s < 3 ? sst(.22f, .42f, fabsf(z - zf(x))) : 1; return k * clampf((.30f - y) * 4 + .6f * fbm(V(x * 1.5f, 2, z * 1.5f), 3) - .30f) * sst(.72f, .84f, r.normale(x, z).y); }); }
  F domeY(F b, V q) const { if (dome <= 0 || b > .5f) return -9; F Rd = .20f + .26f * dome, u = b / Rd; if (u > 1) return -9; F id, w = worley(q * 10.f, id); return mix(1.36f, 1.52f, dome) + .36f * dome * powf(1 - u * u, .45f) - .22f * u * u + .045f * dome * (sst(0, .30f, w) * (.4f + id) - .5f); }      // une calotte de lave pâteuse, en blocs, qui recouvre le sommet
  F flowLen() const { return .2f + 2.45f * flow; }
  F larg(F s) const { F L = flowLen(); return (.17f + .04f * sinf(s * 5.f) + .06f * sst(L - .7f, L - .15f, s)) * sqrtf(clampf((L - s) / .16f)) * sst(-.32f, -.2f, s); }
  F epais(F x, F z) const { if (flow <= 0) return 0; F s = XL - .25f - x; if (s < -.33f || s > flowLen()) return 0; F w = larg(s); if (w < .01f) return 0; F u = (z - zf(x)) / w; return .070f * sqrtf(max(0.f, 1 - u * u * u * u)) * (.86f + .18f * vnoise(V(x * 11.f, 3, z * 11.f))); }
  F top(F x, F z) const { F h = R()(x, z) + epais(x, z); if (dome > 0) { F b = sqrtf((x - XR) * (x - XR) + z * z); h = max(h, domeY(b, V(x, 0, z))); } return h; }
  F forme(V p) override { F d = (p.y - top(p.x, p.z)) * .5f; return max(d, max(fabsf(p.x) - 5.6f, max(-1.6f - p.y, fabsf(p.z) - 2.8f))); }
  static F chD(V p, F cx, F rx, F ry) { return (len(V((p.x - cx) / rx, (p.y + 1.22f) / ry, 0)) - 1) * ry + .035f * fbm(p * 3.f, 2); }
  void matiere(V p, int face, V n, Mat &m) override {
    F a = sqrtf((p.x - XL) * (p.x - XL) + p.z * p.z), b = sqrtf((p.x - XR) * (p.x - XR) + p.z * p.z); bool L = p.x < 0;
    if (face == COUPE) {
      F cl = .045f * sinf(p.y * 2.3f) + .012f * vnoise(V(p.y * 7.f, 1, 0)), w = L ? .115f + .10f * sst(.5f, .64f, p.y) : .075f; F dc = max(fabsf(p.x - (L ? XL : XR) - cl) - w - .012f * vnoise(V(p.y * 5.f, 7, 0)), -1.1f - p.y), dm = smin(dc, L ? chD(p, XL, 1.05f, .27f) : chD(p, XR, .85f, .26f), .06f); if (!L && dome > .01f) dm = max(dm, p.y - top(p.x, 0) + .16f);
      if (dm < 0) { F co = sst(-1.0f, -.85f, p.y); if (L) { brule(m, mix(chaleur(p, T, V(.03f, .05f, 0), V(2, 2.6f, 1), -dm, 0), chaleur(p, T, V(0, .6f, 0), V(4.5f, 1.2f, 1), -dm * 1.5f, 0), co), 1.05f); } else { brule(m, mix(chaleur(p, T, V(.01f, .02f, 0), V(2, 2.6f, 1), -dm, .8f), chaleur(p, T, V(0, .04f + 1.4f * boom * (1 - ashOut), 0), V(4.f, 1.6f, 1), -dm * 1.5f, .8f * (1 - boom) + .5f * dome), co), .85f + .35f * boom * (1 - ashOut)); if (co > .1f && boom < 1) { F id, wb = worley(V(p.x * 19.f, p.y * 19.f, 2), id); m.emis = mix(m.emis, hex(0xFFE6C0) * .9f, .55f * (1 - boom) * co * sst(.16f, .30f, wb) * (id < .6f)); } } return; }
      if (!L && dome > .01f && p.y > R()(p.x, p.z) - .02f) { F id, wo = worley(V(p.x, p.y, 0) * 13.f, id), pr = top(p.x, 0) - p.y; m.alb = mix(hex(0x3C3532), hex(0x6A5C53), id); m.rough = .8f; m.emis = lave(mix(.30f, .52f, sst(.05f, .34f, pr)) + .16f * sst(.08f, 0, wo)) * (.45f * dome * sst(.0f, .30f, pr) + .55f * dome * sst(.06f, 0, wo)); return; }
      F h0, hx, hy, e = .006f; auto f = [&](V q, F &h) { F r = q.x < 0 ? sqrtf((q.x - XL) * (q.x - XL) + q.z * q.z) : sqrtf((q.x - XR) * (q.x - XR) + q.z * q.z), bh = q.x < 0 ? brutL(r) : brutR(r); return q.y > -.04f + .02f * vnoise(q * 3.f) && bh > .03f ? cone_(V(q.x * 1.2f, q.y, q.z), clampf(q.y / bh, 0, 1.2f) * (q.x < 0 ? .7f : 1.f), h) : croute(q * V(1, 1.7f, 1), h); };
      m.kind = DIFF; m.rough = .8f; m.f0 = .025f; m.ras = .2f; m.alb = f(p, h0); if (L && p.y > 0) m.alb = m.alb * V(.62f, .60f, .60f); f(p + V(e, 0, 0), hx); f(p + V(0, e, 0), hy); m.nb = norm(n + V(clampf((h0 - hx) * .5f, -.4f, .4f), clampf((h0 - hy) * .5f, -.4f, .4f), 0)); F ch = expf(-dm / .075f); m.emis = lave(.5f) * (.5f * ch * ch) + hex(0xFF5A18) * (.08f * expf(-dm / .25f)); m.alb = mix(m.alb, m.alb * V(.72f, .42f, .34f), sst(.10f, 0, dm)); return; }
    if (p.y < top(p.x, p.z) - .02f) { F h; m.kind = DIFF; m.rough = .9f; m.f0 = 0; m.alb = croute(p * V(1, 1.7f, 1), h); m.nb = bumpN(n, p, 9, .2f, 2); return; }
    F y = R()(p.x, p.z); terrain(p, n, R(), y, L || b < .24f ? 9.f : 1.22f, L ? sst(.10f, .30f, brutL(a)) : sst(.12f, .30f, brutR(b)), m); if (L) m.alb = mix(m.alb, m.alb * V(.50f, .47f, .46f), sst(.12f, .32f, brutL(a)));
    F sale = max(teph * .55f, ashOut) * sst(3.2f, .6f, b); if (sale > 0) m.alb = mix(m.alb, hex(0x6E6860), .8f * sale * sst(.2f, .7f, n.y));      // la cendre retombe
    if (N.nx) m.alb = m.alb * mix(.30f, 1.f, N.ombre(p));
    F ep = epais(p.x, p.z); if (ep > .012f) { F s = XL - .25f - p.x, w = larg(s), u = (p.z - zf(p.x)) / max(w, .02f), v = .24f, id; V q((s - v * T) * 7.5f + .18f * vnoise(V(p.x * 9.f, 1, p.z * 9.f)), u * 1.35f + .18f * vnoise(V(p.x * 6.f, 0, p.z * 6.f)), .5f); F wo = worley(q, id), froid = clampf(s / 2.9f) * .5f + .45f * u * u, fe = sst(.05f + .13f * (1 - froid), .01f, wo), Tq = mix(.97f, .74f, froid) * (mix(.42f, .22f, froid) + .66f * fe) + .12f * (id - .5f); F bout = sst(flowLen() - .22f, flowLen() - .02f, s); Tq = max(Tq, .74f * bout * (.45f + .55f * sst(.2f, 0.f, wo))); m.alb = mix(hex(0x141110), hex(0x2C2624), id); m.rough = .7f; m.f0 = .02f; m.ras = .3f; m.nb = bumpN(n, p, 26, .12f, 2); m.emis = lave(Tq) * (.15f + 2.0f * Tq * Tq) * sst(.25f, .5f, Tq); }
    else if (flow > 0) { F s = XL - .25f - p.x; if (s > -.3f && s < flowLen() + .5f) { F L0 = flowLen() - .12f, d = len(V(max(s - L0, 0.f), 0, max(fabsf(p.z - zf(p.x)) - larg(clampf(s, 0, L0)), 0.f))); m.emis += hex(0xFF5A18) * (.16f * expf(-d / .07f)); } }
    if (a < .33f && p.y > .5f) { F k = sst(.32f, .25f, a + .03f * vnoise(p * 13.f)); if (k > .5f) brule(m, chaleur(p, T, V(.12f, 0, .05f), V(5, 5, 5), .2f, 0), 1.15f); else m.emis = lave(.45f) * .22f; }
    if (dome > .01f && b < .5f && p.y > R()(p.x, p.z) + .008f) { F id, wo = worley(V(p.x, 0, p.z) * 10.f, id); m.alb = mix(hex(0x3C3532), hex(0x77695F), id) * (.8f + .4f * vnoise(p * 21.f)); m.rough = .95f; m.emis = lave(.60f) * (1.5f * dome * sst(.09f, .0f, wo) * sst(.44f, .12f, b)); }
    else if (boom > 0 && b < .22f && p.y > 1.4f) m.emis = lave(.7f) * (1.2f * boom * (1 - ashOut)); }
  void avion(V c, F cap, F roulis, F s) {      // un avion de ligne, très agrandi : fuselage, ailes en flèche, empennage, moteurs
    if (B.S.size() < 9) { Shape f = cylindre(14); f.n.pop_back(); f.n.pop_back(); f.d.pop_back(); f.d.pop_back(); for (int i = 0; i < 14; i++) { F a = TAU * i / 14; V r(cosf(a), 0, sinf(a)); f.n.push_back(norm(r + V(0, 3.4f, 0))); f.d.push_back(12.9f); f.n.push_back(norm(r + V(0, -1.9f, 0))); f.d.push_back(8.9f); f.n.push_back(norm(r + V(0, -.7f, 0))); f.d.push_back(6.4f); } f.rad = 14; B.S.resize(7); B.S.push_back(f);      // axe long : y (queue vers +y)
      Shape a; auto ad = [&](V n, F d) { F l = len(n); a.n.push_back(n / l); a.d.push_back(d / l); }; ad(V(0, 0, 1), .13f); ad(V(0, 0, -1), .13f); ad(V(-1, 0, 0), 0); ad(V(1, 0, 0), 11); ad(V(-.55f, 1, 0), 2.2f); ad(V(.62f, -1, 0), 1.9f); a.rad = 14; B.S.push_back(a); }
    V X(cosf(cap), 0, sinf(cap)), U(0, 1, 0), W = norm(cross(X, U)); V U2 = U * cosf(roulis) + W * sinf(roulis), W2 = norm(cross(X, U2)); auto pose = [&](int sh, V loc, V ax, V ay, V az, F r, V sc = V(1)) { Prim p; p.type = POLY; p.shape = sh; p.r = r; p.sc = sc; p.ax = ax; p.ay = ay; p.az = az; p.c = c + X * (loc.x * s) + U2 * (loc.y * s) + W2 * (loc.z * s); p.mat = M_AVION; B.P.push_back(p); };      // X : vers l'avant
    pose(7, V(0), W2, -X, U2, .032f * s); for (int g = -1; g < 2; g += 2) { pose(8, V(.02f, -.012f, .01f * g), W2 * (F)g, -X, U2, .040f * s); pose(8, V(-.36f, .012f, 0), W2 * (F)g, -X, U2, .040f * s, V(.40f, .45f, .7f)); pose(S_CYL, V(.045f, -.040f, .14f * g), W2, X, U2, .020f * s, V(1, 2.1f, 1)); } pose(8, V(-.34f, .01f, 0), U2, -X, W2, .040f * s, V(.42f, .55f, .7f)); }
  void setup(F t) {
    T = t; formes(); B.P.clear(); { F s = XL - .25f - (flowLen() - .10f); front = V(s, top(s, zf(s)) + .01f, zf(s)); }
    bool nuage = (boom > 0 || pyro > 0) && ashOut < 1; if (nuage) { N.boite(V(XR - 2.3f, pyro > 0 ? -.05f : 1.2f, -1.9f), V(XR + 3.4f, 6.1f, 1.5f), LITE ? .3f : .028f); N.sig = 24; N.alb = V(.20f, .178f, .158f); N.cle = V(1.f, .90f, .76f) * 2.5f; N.ciel = V(.22f, .25f, .32f); N.liser = V(.50f, .62f, .80f) * 1.3f; fogOn = 1; std::vector<Bouffee> L;
      F dep = t - voix::n38; if (boom > 0) for (int i = 0; i < 250; i++) {      // la colonne de cendres, nourrie en continu depuis le cratère, qui s'étale en haut
        F ph = dep * .20f + .50f * (1 - expf(-1.5f * dep)) - fr(i * .61803f); int c = (int)floorf(ph); if (c < 0) continue; F u = ph - c; int id = i + 251 * c; F hgt = 3.75f * powf(u, .72f), w = .05f + .50f * u * sqrtf(u) + 1.1f * sst(.62f, 1.f, u) * h1(id, 6, 41); F a = TAU * h1(id, 3, 41), q = sqrtf(h1(id, 4, 41)); V p(XR + cosf(a) * w * q + .55f * u * u, 1.55f + hgt - .25f * sst(.7f, 1.f, u) * q, -.12f + sinf(a) * w * q * .8f); F r = (.13f + .47f * u) * (.55f + .45f * sst(0, .03f, u)) * boom; p.y += 1.6f * ashOut; p.x += 1.8f * ashOut * (.5f + h1(i, 5, 41)); r *= 1 - ashOut; L.push_back({p, r, u * 5.f, (1 - .7f * ashOut) * (u > .84f ? .999f * sst(1.f, .84f, u) : 1.f), 1.2f * sst(.16f, 0, u) * (1 - ashOut), id, V(-sinf(a), 0, cosf(a))}); }
      if (dep > 0 && dep < 4.5f) for (int i = 0; i < 80; i++) {      // le premier souffle : tout part d'un coup, puis se dilue
        F az = TAU * h1(i, 1, 47), in = 1.05f * sqrtf(h1(i, 2, 47)), v = 1.0f + 1.7f * h1(i, 3, 47), a = max(0.f, dep - .15f * h1(i, 4, 47)), e = 1 - expf(-2.6f * a); V dir(sinf(in) * cosf(az), cosf(in), sinf(in) * sinf(az) * .7f); V p = V(XR, 1.5f, -.12f) + dir * (v * e) + V(.10f * a, .16f * a, 0); L.push_back({p, .08f + .40f * e * (.6f + .5f * h1(i, 5, 47)), 2.4f * e + i, .999f * powf(sst(4.5f, 1.4f, dep + .8f * h1(i, 6, 47)), 3.f), 1.3f * sst(.55f, .05f, a), i + 7000, V(-sinf(az), 0, cosf(az))}); }
      if (pyro > 0) for (int i = 0; i < 150; i++) {      // la nuée qui dévale le flanc droit
        F e = h1(i, 1, 43), s = 2.30f * pyro * (1 - e * e * .92f), x = XR + .16f + s, z = -.42f + (h1(i, 2, 43) - .5f) * (.22f + .62f * s / 2.6f) - .12f * s / 2.6f; F r = (.12f + .19f * h1(i, 3, 43)) * (.55f + 1.0f * s / 2.6f) * sst(0, .12f, pyro) * (1 - ashOut); F bo = .60f * powf(h1(i, 4, 43), 2.f) * s / 2.6f * sst(1.f, .2f, e) * (1 + .5f * sinf(t * 1.3f + i)); V p(x, top(x, z) + r * .45f + bo, z); L.push_back({p, r, t * 2.2f + i, 1 - .7f * ashOut, .55f * sst(.35f, 0, bo) * h1(i, 7, 43), i + 9000, V(0, 0, 1)}); if (i == 0 || p.x > heroP.x) heroP = p + V(-.15f, r * .4f, 0); }
      if (LITE) { N.nx = 0; } else { N.verse(L); N.eclaire(V(-4.6f, 4.4f, .8f)); } }
    if (teph > 0) { for (int i = 0; i <= 130; i++) { bool hero = i == 130;      // les téphras : du grain de cendre au bloc
        F tb = hero ? voix::n39 + 1.2f : voix::n39 - 1.2f + 6.4f * h1(i, 1, 42), a = t - tb; if (a < 0) continue; F an = (h1(i, 2, 42) - .5f) * 2.7f, v = 1.9f + 1.4f * h1(i, 3, 42), vx = sinf(an) * v * .75f, vy = cosf(an) * v + 1.f, vz = .7f * (h1(i, 4, 42) - .55f), g = 2.1f; if (hero) vx = .52f, vy = 2.9f, vz = -.10f; F tl = 9; for (F q = .3f; q < 6; q += .06f) if (1.7f + vy * q - .5f * g * q * q < top(XR + vx * q, -.15f + vz * q)) { tl = q; break; } F u = min(a, tl); V c(XR + vx * u, 1.7f + vy * u - .5f * g * u * u, -.15f + vz * u); if (u >= tl && (c.z > 0 || fabsf(c.x - XL) < .5f)) continue; if (fabsf(c.x) > 5.5f) continue; F sz = i < 60 ? .014f + .010f * h1(i, 5, 42) : i < 100 ? .036f + .020f * h1(i, 5, 42) : .085f + .045f * h1(i, 5, 42); if (hero) sz = .15f; if (u >= tl) c.y = top(c.x, c.z) + .45f * sz; F ch = a < tl ? 1.f : sst(tl + 2.5f, tl, a);
        Prim p; p.type = POLY; p.shape = S_BLOC0 + i % 4; p.r = sz * sst(0, .1f, a); p.c = c; p.mat = M_BLOC; p.k = ch; F ro = 3.f * u + i; rotP(p, ro, ro * .7f, i); if (a < tl) p.vel = V(vx, vy - g * u, vz); B.P.push_back(p); if (hero) heroT = c + V(0, a < tl ? 0 : .05f, 0); } }
    if (av > 0 && av < 1) { auto P = [](F u) { return V(-2.2f + 2.9f * sinf(PI * (.10f + .92f * u)), 3.05f + .30f * u, 1.1f - 2.1f * u); }; V p = P(av), d = P(av + .01f) - P(av - .01f); avion(p, atan2f(d.z, d.x), -.55f * sst(.1f, .4f, av) * sst(.95f, .7f, av), 1.05f); }
    if (!LITE) B.build(); }
};

// ── plan 5 et carte de fin : la ponce, une roche pleine de bulles de gaz piégées
struct Ponce : SdfScene {
  static Grid &G() { static Grid g; return g; } static Grid &C() { static Grid g; return g; }
  Ponce() { lo = V(-1.6f, -1.2f, -1.2f); hi = V(1.6f, 1.2f, 1.2f); pas = .8f; dn = .006f; }
  static F noyau(V p) { return (len(V(p.x / 1.35f, p.y / .9f, p.z / 1.0f)) - 1) * .8f + .10f * fbm(p * 1.4f, 3) + .03f * (1 - 2 * fabsf(vnoise(p * 3.2f))); }
  static F trous(V p) { V w = p + V(vnoise(p * 1.7f), vnoise(p * 1.7f + V(7)), vnoise(p * 1.7f + V(13))) * .16f; w.y += .25f * w.x; F i1, i2; F a = worley(w * V(2.7f, 4.4f, 3.2f), i1), b = worley(w * V(6.4f, 10.f, 7.4f) + V(31), i2); F d = i1 < .55f ? (.17f - a) / 3.8f : 1; F e = i2 < .80f ? (.19f - b) / 8.5f : 1.f; return min(d, e); }      // négatif : dans une bulle ; deux tailles, étirées par l'écoulement
  static void prepare() { if (LITE || C().nx) return; C().build(V(-1.6f, -1.2f, -1.2f), V(1.6f, 1.2f, 1.2f), .0135f, [](V p) { return noyau(p) > .12f ? .2f : trous(p); }); G().build(V(-1.7f, -1.3f, -1.3f), V(1.7f, 1.3f, 1.3f), .03f, noyau); }
  F forme(V p) override { F d = G()(p); if (d > .06f) return d - .02f; return smax(d, -C()(p), .012f); }
  void matiere(V p, int face, V n, Mat &m) override {
    m.kind = SSS; m.mfp = .018f; m.rough = .7f; m.f0 = .03f; m.ras = .4f; F g = fbm(p * 5.f, 3); V c = mix(hex(0xCFC4B0), hex(0xF3ECDD), clampf(.5f + .9f * g)); F prof = face == COUPE ? 0 : zc < 3 ? sst(0, .10f, zc - p.z) : sst(.0f, .07f, -G()(p)); c = mix(c, hex(0xCDB698), .55f * prof); F id, w = worley(p * 19.f, id); if (id < .035f && w > .12f) { c = hex(0x2A2624); m.kind = DIFF; m.rough = .15f; } m.alb = c; m.nb = bumpN(n, p, 40, .12f, 2); }
};

// ── le film
struct Volcano : Film {
  void prepare() override { Volcan::prepare(); Duo::prepare(); Ponce::prepare(); }
  // false : le film s'ouvre sur la bouteille (storyboard validé) ; true : sur le volcan qui fume, puis la bouteille à la phrase n02 (proposition)
  static bool volcanDabord() { return true; }
  static int n_(int k) { return volcanDabord() ? (k == 0 ? 6 : k - 1) : k; }
  std::vector<Coupe> coupes() override { auto C = std::vector<Coupe>{{0, 0}, {voix::n05 - .25f, .6f}, {voix::n18 - 1.7f, .5f}, {voix::n33 - 1.7f, .5f}, {voix::n43 - 1.7f, .5f}, {voix::n52 - 1.3f, .5f}}; if (volcanDabord()) C.insert(C.begin() + 1, {voix::n02 - .35f, .5f}); return C; }
  Cam cam(int k, F t) override {
    using namespace voix; k = n_(k);
    switch (k) {
      case 6: return camO({{0, V(0, .55f, 0), 12.6f, 15, 24, -.01f}, {n02 + .3f, V(0, .62f, 0), 11.2f, 13, 8, -.01f}}, t, .17f);
      case 0: return camO({{0, V(0, .02f, 0), 7.6f, 12, 32, -.01f}, {n02, V(0, .0f, 0), 7.3f, 10, 22, -.01f}, {n03, V(0, -.05f, 0), 7.2f, 6, 6, -.01f}, {n04, V(0, .45f, 0), 7.8f, 6, 2, -.01f}, {n05, V(0, 1.1f, 0), 8.6f, 4, -2, -.01f}}, t, .17f * (1 - sst(n03 - 1.f, n03, t)) + .02f);
      case 1: return camO({{n05 - .6f, V(0, -.55f, 0), 15.f, 16, 30, -.02f}, {n06, V(0, -.7f, 0), 14.f, 12, 12, -.02f}, {n06f + .4f, V(0, -.85f, 0), 13.2f, 8, 3, -.02f}, {n07, V(0, -2.35f, 0), 6.2f, 3, 0, -.02f}, {n10, V(0, -2.2f, 0), 6.6f, 3, -2, -.02f},
                          {n11 - 1.f, V(0, -1.6f, 0), 7.6f, 4, -2, -.02f}, {n12, V(0, -.35f, 0), 12.f, 14, 6, -.02f}, {n13, V(0, -1.0f, 0), 9.4f, 8, 2, -.02f}, {n14, V(0, -.3f, 0), 12.f, 14, 6, -.02f}, {n15, V(0, -.25f, 0), 11.4f, 10, 2, -.02f}, {n16, V(0, 1.12f, 0), 6.0f, 15, 4, -.02f}, {n17f, V(0, .9f, 0), 6.6f, 17, 8, -.02f}}, t, 0);
      case 2: return camO({{n18 - 2.f, V(0, .1f, 0), 11.5f, 4, 8, -.02f}, {n18, V(0, .1f, 0), 10.5f, 3, 4, -.02f}, {n19, V(-1.2f, .2f, 0), 7.2f, 2, 2, -.02f}, {n21, V(-.4f, .5f, 0), 9.0f, 3, 0, -.02f}, {n23, V(-1.2f, .4f, 0), 7.4f, 2, 4, -.02f}, {n24, V(1.3f, .3f, 0), 7.2f, 2, -4, -.02f},
                          {n25, V(1.3f, .4f, 0), 6.0f, 2, -2, -.02f}, {n27, V(0, .1f, 0), 10.5f, 3, 0, -.02f}, {n29, V(1.3f, .6f, 0), 6.6f, 2, -4, -.02f}, {n30, V(0, 0, 0), 10.6f, 3, 2, -.02f}, {n32f, V(0, .1f, 0), 10.0f, 3, -2, -.02f}}, t, 0);
      case 3: return camO({{n33 - 2.f, V(0, .5f, 0), 18.f, 14, 4, -.02f}, {n33, V(0, .5f, 0), 16.5f, 13, 2, -.02f}, {n34, V(-3.0f, .30f, -.3f), 9.0f, 24, 10, -.02f}, {n35, V(-3.5f, .30f, -.4f), 6.8f, 27, 6, -.02f}, {n36f, V(-4.0f, .22f, -.5f), 5.6f, 28, -4, -.02f}, {n37, V(2.6f, 1.05f, -.2f), 9.4f, 12, -6, -.02f},
                          {n38 - .1f, V(2.65f, 1.45f, -.2f), 9.0f, 11, -7, -.02f}, {n38 + 1.5f, V(2.8f, 2.75f, -.2f), 15.f, 8, -5, -.02f}, {n39, V(3.f, 2.5f, -.2f), 13.5f, 10, -6, -.02f}, {n40, V(3.5f, 1.35f, -.3f), 11.f, 14, -10, -.02f}, {n41, V(2.3f, 2.4f, -.2f), 13.5f, 10, -4, -.02f}, {n41f, V(2.3f, 2.3f, -.2f), 13.5f, 10, -3, -.02f}, {n42 + .8f, V(2.75f, 1.70f, -.1f), 5.4f, 20, -4, -.02f}, {n42f, V(2.75f, 1.74f, -.1f), 4.4f, 22, 4, -.02f}}, t, 0);
      case 4: return camO({{n43 - 2.f, V(0, .1f, 0), 14.f, 18, -14, -.02f}, {n43, V(0, .2f, 0), 12.8f, 16, -8, -.02f}, {n44, V(.7f, .1f, -.3f), 8.6f, 16, -4, -.02f}, {n44f - .4f, V(.6f, .0f, -.2f), 8.0f, 14, 2, -.02f}, {n45 + .6f, V(.62f, .95f, .6f), 6.2f, 20, 14, -.02f}, {n45f, V(.66f, 1.0f, .6f), 4.6f, 16, 22, -.02f}, {n46 + .2f, V(-.45f, .85f, .9f), 4.2f, 16, -12, -.02f}, {n46f, V(-.5f, .82f, .9f), 3.8f, 15, -8, -.02f},
                          {n47 + .8f, V(.2f, .95f, -.2f), 14.5f, 34, 6, -.02f}, {n47f, V(.2f, .95f, -.2f), 14.f, 36, 14, -.02f}, {n48 + .6f, V(.4f, 1.55f, 0), 12.5f, 14, 16, -.02f}, {n49, V(0, -.3f, 0), 14.f, 12, -4, -.02f}, {n51f, V(0, -.3f, 0), 13.4f, 12, 4, -.02f}}, t, 0);
      default: return camO({{n52 - 1.6f, V(0, 0, 0), 9.8f, 22, -34, -.02f}, {n52 + 1.f, V(0, 0, 0), 7.0f, 14, -20, -.02f}, {EDIT, V(.05f, 0, 0), 5.6f, 8, -8, -.02f}}, t, 0);
    }
  }
  void plan(int k, F t, Layer &l) override {
    using namespace voix; k = n_(k);
    if (k == 6) { auto s = std::make_unique<Volcan>(); s->zc = 9; s->gas = 1; s->setup(t); lumieres(*s, 2.6f, 1.f); l.s = std::move(s); return; }
    if (k == 0) { auto s = std::make_unique<Bouteille>(); s->zc = n03 - .3f > t ? 9.f : mix(1.2f, 0.f, eio(seg01(t, n03 - .3f, n03 + .6f))); s->setup(t); studio(*s, 1.5f, 1.15f); l.an.push_back({"bulles", V(.12f, -.2f, 0)}); l.s = std::move(s); return; }
    if (k == 2) { auto s = std::make_unique<Bulles>(); s->setup(t); lumieres(*s, 3.f, .75f); l.bg = .8f;
      l.an.push_back({"dissous", V(-1.55f, -.3f, 0)}); l.an.push_back({"bulle", s->heroB[0]}); l.an.push_back({"fluide", V(-1.35f, 1.2f, 0)}); l.an.push_back({"collant", V(1.35f, -.6f, 0)}); l.an.push_back({"chaine", s->heroC}); l.an.push_back({"bulleC", s->heroB[1]}); l.s = std::move(s); return; }
    if (k == 3) { auto s = std::make_unique<Duo>(); s->flow = seg01(t, n34 - .5f, n36f); s->boom = R01(t, n38, n38 + .5f); s->teph = R01(t, n39 - 1.f, n39 + 2.f); s->pyro = eout(seg01(t, n40, n40 + 5.5f)); s->ashOut = R01(t, n41f - .7f, n42 + 1.2f); s->dome = R01(t, n42 + .3f, n42f - .3f); s->av = seg01(t, n41 - .3f, n41f + .2f); s->setup(t); lumieres(*s, 3.f, 1.f);
      l.an.push_back({"flow", s->front}); l.an.push_back({"tephra", s->heroT}); l.an.push_back({"pyro", s->heroP}); l.an.push_back({"dome", V(Duo::XR + .05f, 1.86f, -.05f)}); l.s = std::move(s); return; }
    if (k == 5) { auto s = std::make_unique<Ponce>(); s->zc = mix(1.3f, 0.f, eio(seg01(t, n52 - .6f, n52 + .6f))); studio(*s, 1.f, 1.f); l.an.push_back({"vesicule", V(.3f, .2f, 0)}); l.s = std::move(s); return; }
    auto s = std::make_unique<Volcan>(); Volcan &V0 = *s;
    if (k == 1) {
      V0.zc = mix(3.2f, 0.f, eio(seg01(t, n06 + .1f, n06 + 1.2f))); V0.melt = R01(t, n07 + .5f, n08); V0.rise = seg01(t, n10 - .5f, n11 + 2.f); V0.cham = R01(t, n11 - .5f, n11 + 2.5f); V0.swell = R01(t, n12 + 1.f, n12f); V0.quake = R01(t, n13, n13 + .6f) * (1 - R01(t, n15, n15 + 1.f));
      V0.inst = R01(t, n14, n14 + .8f) * (1 - R01(t, n15 - .3f, n15 + .5f)); V0.fill = seg01(t, n15 - .2f, n16); V0.fiss = R01(t, n15 + 2.f, n16 + .3f); V0.lava = R01(t, n16 - .4f, n16 + .4f); V0.setup(t); lumieres(*s, 2.6f, 1.f);
      l.an.push_back({"roche", V(-1.9f, -2.05f, 0)}); if (V0.bl.size()) l.an.push_back({"magma", V0.bl[3].c}); l.an.push_back({"chambre", V(.55f, Volcan::YC, 0)}); l.an.push_back({"vent", V(.17f, V0.yf() + .19f, -.02f)});
    } else {
      V0.zc = mix(0.f, 3.2f, eio(seg01(t, n44f - .3f, n45 + .8f)) * (1 - eio(seg01(t, n48f - .2f, n49 + 1.f)))); V0.cham = 1; V0.fill = .62f + .1f * R01(t, n48, n49); V0.swell = R01(t, n45, n45 + 1.5f); V0.quake = R01(t, n44, n44 + .8f); V0.inst = R01(t, n43 + .3f, n44); V0.tilt = R01(t, n46 - .3f, n46 + .3f); V0.sat = R01(t, n47 - .3f, n47 + .6f) * (1 - R01(t, n48 - .2f, n48 + .5f)); V0.carte = R01(t, n47 + .8f, n47f) * (1 - R01(t, n48, n48 + 1.f)); V0.gas = R01(t, n48, n48 + 1.5f); V0.setup(t); lumieres(*s, 2.6f, 1.f);
      l.an.push_back({"seis", V0.seis[1] + V(0, .06f, 0)}); l.an.push_back({"gps", V0.gps[1] + V(0, .30f, 0)}); l.an.push_back({"tilt", V0.tm + V(0, .10f, 0)}); l.an.push_back({"sat", V0.satP}); l.an.push_back({"gaz", V(.14f, V0.yf() + .75f, -.25f)});
    }
    l.s = std::move(s);
  }
  CarteFin fin() override {
    CarteFin c; for (int k = 0; k < 2; k++) { auto g = std::make_unique<Ponce>(); if (k) g->zmin = .03f; else g->zc = -.03f; c.moitie[k] = std::move(g); } c.ecart = 2.3f; c.haut = .6f; c.zoom = .72f; c.dy = 0;
    c.tranche = [](V q, V &col, F &th) -> F { F s = Ponce::noyau(q); if (s < 0) { F v = LITE ? 1 : Ponce::C()(V(q.x, q.y, 0)); F hole = sst(.004f, -.004f, v); col = mix(hex(0xC9B796), V(.97f), hole); th = mix(.7f, .05f, hole); } return s; };
    return c; }
};
Film *creerFilm() { return new Volcano; }
