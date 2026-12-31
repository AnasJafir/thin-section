// Thin Section No. 014 · la grêle. Plans : 0 le grêlon qu'on coupe ; 1 l'orage coupé en deux ; 2 les gouttes gèlent et le grêlon grossit ; 3 le bord du grêlon : glace trouble, glace claire ;
// 4 couche après couche ; 5 il tombe ; 6 petit et géant ; 7 le plus gros des États-Unis ; 8 les anneaux. Instants : voix::nXX (début), voix::nXXf (fin), EDIT.
#pragma once
#include "outils.h"
#include "nuee.h"
enum { M_GLACE = 1, M_EAU, M_AIR, M_PLUIE, M_BULLE, M_SPLAT, M_TRAIT, M_REGLE, M_NOIR, M_REPERE };
struct Commun : Base {
  bool voile(int m) override { return m == M_EAU || m == M_PLUIE; }
  void obj(const Prim &q, V p, V n, V vue, Mat &m) override {
    F c = clampf(-dot(n, vue)); switch (q.mat) {
      case M_GLACE: m.kind = SSS; m.mfp = .35f * q.r; m.alb = mix(hex(0xCFE4F4), hex(0xF6FAFD), .5f + .5f * vnoise(p * (2.5f / q.r))); m.rough = .10f; m.f0 = .05f; m.nb = bumpN(n, p, 2.2f / q.r, .16f, 2); m.emis = hex(0xBFDcF2) * .05f; return;
      case M_EAU: m.kind = GEL; m.alb = hex(0x4FB0FF); m.tr = .34f + .60f * powf(1 - c, 1.6f); m.emis = hex(0x2F8FF0) * (.10f + .35f * powf(1 - c, 2.f)); return;
      case M_AIR: m.alb = hex(0xFF9A3C); m.rough = .4f; m.emis = hex(0xFF8A28) * (.75f * q.k); return;
      case M_PLUIE: if (q.type == SPH) { m.alb = hex(0x2F8FE0); m.rough = .08f; m.f0 = .06f; m.emis = hex(0x3FA4F5) * .30f; return; } m.alb = hex(0xA9CCE8); m.rough = .1f; m.emis = hex(0x7FB0DA) * .22f; return;
      case M_BULLE: m.alb = mix(hex(0xE9F5FF), hex(0x5E9FD2), sst(.75f, .15f, c)); m.rough = .05f; m.f0 = .08f; m.emis = hex(0xBFE0FA) * .10f; return;
      case M_SPLAT: m.kind = SSS; m.mfp = .05f; m.alb = hex(0xEAF3FA); m.rough = .2f; return;
      case M_TRAIT: m.alb = hex(0xBFD6EA); m.emis = hex(0x9CC4E8) * (.45f * q.k); return;
      case M_REGLE: { m.alb = V(.52f, .54f, .56f); m.f0 = .45f; m.rough = .32f; return; }
      case M_NOIR: m.alb = V(.02f); m.rough = .5f; return;
      default: m.alb = V(.7f); return; } }
};
inline F bulles(V p, F &tir) {      // distance à la bulle la plus proche (une par case, au hasard), en rayons de bulle
  V c(floorf(p.x), floorf(p.y), floorf(p.z)); F d = 9; for (int i = 0; i < 27; i++) { V q = c + V(i % 3 - 1, i / 3 % 3 - 1, i / 9 - 1); int h = (int)q.x * 73 + (int)q.y * 179 + (int)q.z * 283 + 5000; F r = .10f + .24f * powf(h1(h, 1, 5), 2.f); V o = q + V(h1(h, 2, 5), h1(h, 3, 5), h1(h, 4, 5)); F e = len(p - o) / r; if (e < d) d = e, tir = h1(h, 6, 5); } return d; }
// ── le grêlon : une boule bosselée ; dedans, des anneaux de glace claire et de glace trouble
struct Grele : Commun {
  F R0 = 1.25f, crois = 1, bosses = .5f, mouille = .5f, lueur = -1; V o = V(0); F ry = 0, rx = 0; int g = 3;
  void boite() { F e = R0 * crois * (1.25f + .35f * bosses) + .02f; lo = o - V(e); hi = o + V(e); pas = .72f; dn = .004f * R0; }
  V loc(V p) const { return rotY(rotX(p - o, rx), ry); }
  F rayon(V d) const { F w = 0; if (bosses > 0) { for (int i = 0; i < 26; i++) { V f = fib(i, 26) + alea(i, g) * .22f; F c = dot(d, norm(f)); w += (.10f + .16f * h1(i, g, 7)) * sst(.86f, 1.f, c); } } return R0 * (1 - .10f * bosses + bosses * w + .10f * vnoise(d * 1.6f + V(g)) + .030f * vnoise(d * 6.f + V(g))); }
  F forme(V p) override { V q = loc(p); F l = len(q), e = R0 * crois; if (l > e * (1.3f + .4f * bosses)) return l - e * (1.25f + .35f * bosses); if (l < e * .5f) return l - e * .7f; return (l - rayon(q / l) * crois) * .8f; }
  static F bord(int i) { static const F B[] = {.15f, .29f, .40f, .56f, .67f, .84f, 1.2f}; return B[i]; }      // pair : glace trouble, impair : glace claire
  static int couche(F u) { for (int i = 0; i < 7; i++) if (u < bord(i)) return i; return 6; }
  void glace(V q, F u, Mat &m) const { F w = u + .018f * vnoise(q * 3.f / R0) + .008f * vnoise(q * 11.f / R0); int k = couche(w); bool cl = k & 1; F b0 = k ? bord(k - 1) : 0, b1 = bord(k), e = min(w - b0 + (k ? 0 : 1), b1 - w); m.kind = SSS; m.rough = .10f; m.f0 = .05f;
    if (cl) { m.mfp = .22f * R0; m.alb = mix(hex(0x4E9BD3), hex(0x8FCBF0), .5f + .6f * vnoise(q * 2.4f / R0)); } else { m.mfp = .05f * R0; m.alb = mix(hex(0xEEF5FA), hex(0xFFFFFF), .5f + .5f * vnoise(q * 6.f / R0)); F id = 0, c = bulles(q * 15.f / R0, id); m.alb = mix(m.alb, hex(0x86B4DA), .75f * sst(1.05f, .80f, c)); m.alb = mix(m.alb, V(1.f), .9f * sst(.45f, .25f, len(V(c - .35f, 0, 0)) * (c < .8f ? 1.f : 9.f))); }
    m.alb = mix(m.alb, hex(0x2E6FA8), .45f * sst(.012f, .002f, e) * (w < .97f)); if (lueur >= 0) m.emis = (cl ? hex(0x3FA2F2) : hex(0xBFDDF5)) * (.75f * gauss((w - lueur) / .055f)); }
  void matiere(V p, int face, V n, Mat &m) override { V q = loc(p); F l = max(len(q), 1e-4f), u = l / rayon(q / l); if (face == COUPE || face == DOS) { glace(q, u, m); m.nb = bumpN(n, q, 5.f / R0, .035f, 3); return; }
    m.kind = SSS; m.mfp = .26f * R0; F v = fbm(q * 1.9f / R0, 4), id = 0, bu = bulles(q * 11.f / R0, id); m.alb = mix(hex(0x74AFDB), hex(0xF2F9FE), clampf(.50f + 2.1f * v)); m.alb = mix(m.alb, hex(0xE6F4FF), .6f * sst(1.f, .8f, bu) * sst(1.f, .2f, clampf(.5f + 2.f * v))); m.rough = mix(.26f, .045f, mouille); m.f0 = .06f; m.nb = bumpN(n, q, 5.f / R0, .055f, 3); m.emis = hex(0x2C7FC4) * .05f; if (lueur >= 0) m.emis = hex(0x3FA2F2) * (.3f * gauss((1 - lueur) / .08f)); }
};
inline void pluie(Commun &S, F t, int n, V c, V e, F vit, F L, F r, int sel) { for (int i = 0; i < n; i++) { F ph = fr(h1(i, 9, sel) - t * vit / (2 * e.y) * (.85f + .3f * h1(i, 2, sel))); V p = c + V(alea(i, sel).x * e.x, (ph * 2 - 1) * e.y, alea(i, sel).z * e.z); S.tube(p - V(0, L / 2, 0), p + V(0, L / 2, 0), r, M_PLUIE); } }
// ── plan 1 : le nuage d'orage, coupé en deux. L'air chaud en billes orange, les gouttes en bleu, la glace en blanc.
struct Orage : Commun {
  Nuee N; static constexpr F SOL = -4.3f, GEL0 = .85f;
  Orage() { lo = V(-9, -9.f, -6); hi = V(9, SOL + .6f, 13.f); pas = .8f; }
  F forme(V p) override { return p.y - SOL - .10f * vnoise(V(p.x * .7f, 1, p.z * .7f)) - .25f * sst(-2.5f, -5.5f, p.z) * (1 + vnoise(V(p.x * .5f, 4, 2))); }
  void matiere(V p, int face, V n, Mat &m) override { F v = fbm(V(p.x * 1.3f, 0, p.z * 2.4f), 3); F cx = floorf(p.x * 1.1f + .3f * p.z), cz = floorf(p.z * 1.3f); m.kind = DIFF; m.alb = mix(hex(0x2E3F22), hex(0x5E6B34), h1((int)cx + 50, (int)cz + 50, 3)) * (.8f + v); m.rough = .8f; m.nb = bumpN(n, p, 9, .2f, 2); }
  static V chemin(F u, F a, F b) { V A(2.9f, -3.75f, 1.05f), B(.55f, -3.2f, .95f), C(-.10f, -1.4f, 1.12f), D(.05f, 1.2f, 1.12f), E(.10f, 3.1f, 1.05f), G(2.2f, 3.9f, .65f); F s = u * 5; int i = min(4, (int)s); s -= i; V P[8] = {A * 2 - B, A, B, C, D, E, G, G * 2 - E}; V p0 = P[i], p1 = P[i + 1], p2 = P[i + 2], p3 = P[i + 3]; V p = (p1 * 2 + (p2 - p0) * s + (p0 * 2 - p1 * 5 + p2 * 4 - p3) * (s * s) + (p1 * 3 - p0 - p2 * 3 + p3) * (s * s * s)) * .5f; F l = mix(.55f, .75f, sst(.25f, .6f, u)); return p + V(a * l, b * .22f * (u < .3f ? 1.4f : .6f), 0); }
  void setup(F t, F air, F gouttes) {
    T = t; formes(); B.P.clear(); if (!LITE) {
      N.boite(V(-3.3f, -2.1f, -1.9f), V(3.3f, 4.6f, 1.05f), .036f); N.sig = 20; N.alb = V(.52f, .57f, .66f); N.cle = V(1.f, .92f, .82f) * 1.05f; N.ciel = V(.13f, .17f, .25f); N.liser = V(.45f, .58f, .80f) * .8f; N.relief = 1.f; fogOn = 1; std::vector<Bouffee> P;
      for (int i = 0; i < 150; i++) { F u = h1(i, 1, 21), y = mix(-1.55f, 3.2f, u), w = 1.35f + .35f * sinf(y * 1.7f + .6f) + .25f * sst(-1.f, -1.6f, y), a = TAU * h1(i, 2, 21), q = sqrtf(h1(i, 3, 21)); P.push_back({V(w * q * cosf(a), y, -.55f + .95f * q * sinf(a)), .42f + .30f * h1(i, 4, 21), t * .05f * (h1(i, 5, 21) - .5f) * 2 + i, 1, 0, i, norm(alea(i, 22))}); }
      for (int i = 0; i < 70; i++) { V a = alea(i, 23); P.push_back({V(.5f + a.x * 2.3f, 3.62f + a.y * .26f, -.65f + a.z * .8f), .34f + .20f * h1(i, 4, 23), t * .04f + i, 1, 0, i + 200, V(0, 1, 0)}); }      // l'enclume, étalée en haut
      N.verse(P); N.eclaire(V(-3.2f, 4.4f, 4.5f)); }
    if (air > 0) for (int i = 0; i < 210; i++) { F ph = t * .16f + h1(i, 1, 24); int id = i + 211 * (int)floorf(ph); F u = fr(ph), a = (h1(id, 2, 24) - .5f) * 2, b = (h1(id, 3, 24) - .5f) * 2; V p = chemin(u, a, b) + flotte(id, t * .8f, .06f), q = chemin(max(0.f, u - .035f), a, b) + flotte(id, t * .8f, .06f); F k = air * sst(0, .06f, u) * sst(1.f, .9f, u); boule(p, .030f * k, M_AIR, 1); tube(q, p, .012f * k, M_AIR, .5f); }
    if (gouttes > 0) for (int i = 0; i < 40; i++) { F ph = t * .11f + h1(i, 1, 25); int id = i + 41 * (int)floorf(ph); F u = mix(.36f, .84f, fr(ph)), a = (h1(id, 2, 25) - .5f) * 2; V p = chemin(u, a, .8f) + V(0, 0, .06f); F k = gouttes * sst(0, .1f, fr(ph)) * sst(1, .9f, fr(ph)); if (p.y > GEL0 + .25f * h1(id, 3, 25)) boule(p, .062f * k, M_GLACE); else boule(p, .062f * k, M_PLUIE); }
    for (int i = 0; i < 34; i++) tube(V(-2.5f + .15f * i, GEL0, 1.12f), V(-2.5f + .15f * i + .08f, GEL0, 1.12f), .012f * gouttes, M_TRAIT, gouttes);
    pluie(*this, t, 260, V(-1.1f, -2.9f, -.6f), V(.75f, 1.45f, .5f), 5.f, .22f, .006f, 26); B.build(); }
  V fog(const Ray &r, F tm, F &tr, Smp &s) override { return N.traverse(r, tm, tr, s); }
};
// ── plans 2, 4, 5 : dans le nuage. Un grêlon au milieu, des gouttes qui montent vers lui, de la brume.
struct Dedans : Grele {
  void gouttes(F t, int n, F vit, F taille, F touche, V e) { for (int i = 0; i < n; i++) { F ph = t * vit * (.8f + .4f * h1(i, 1, 31)) + h1(i, 2, 31); int id = i + 97 * (int)floorf(ph); F u = fr(ph); V a = alea(id, 32); V p = V(a.x * e.x, mix(-e.y, e.y, u), a.z * e.z); V d = p - o; F l = lxz(d), R = R0 * crois; if (p.z > 3.5f) continue; if (l < R * 1.1f && p.y > o.y - R * .75f) { continue; } F k = sst(0, .08f, u) * sst(1.f, .92f, u); boule(p, taille * (.6f + .7f * h1(id, 3, 32)) * k, M_EAU); if (touche > 0 && l < R * .8f && p.y > o.y - R * 1.9f && p.y < o.y - R * .75f) {} } }
};
// ── plan 3 : le bord du grêlon, coupé et très agrandi. La glace pousse vers le haut.
struct Bord : Commun {
  static constexpr F CY = -4.6f, RA = 3.55f, RB = 4.05f, RC = 4.95f, RD = 5.70f; F R = RC, film = 0;
  Bord() { lo = V(-2.4f, -2.6f, -1.6f); hi = V(2.4f, 1.7f, .002f); zc = 0; pas = .85f; dn = .006f; }
  F surf(V p) const { F a = atan2f(p.x, p.y - CY); return .05f * vnoise(V(a * 9.f, R * 2.f, 3)) + .025f * vnoise(V(a * 26.f, R * 5.f, 8)); }
  F forme(V p) override { V q(p.x, p.y - CY, p.z * .6f); return len(q) - R - film * .15f - surf(p) * (1 - .7f * film); }
  void matiere(V p, int face, V n, Mat &m) override { F r = len(V(p.x, p.y - CY, 0)), a = atan2f(p.x, p.y - CY), w = r + .05f * vnoise(V(a * 7.f, r * 1.5f, 1)); m.kind = SSS; m.f0 = .05f; m.rough = .10f; bool eau = film > 0 && len(V(p.x, p.y - CY, p.z * .6f)) > R + surf(p) * .3f;
    if (eau) { m.mfp = .5f; m.alb = hex(0x2F92F0); m.emis = hex(0x2A86EA) * .28f; m.rough = .04f; return; } bool cl = (w > RA && w < RB) || w > RC; if (cl) { m.mfp = .30f; m.alb = mix(hex(0x5AA6DC), hex(0x9AD2F3), .5f + .6f * vnoise(p * 2.f)); } else { m.mfp = .06f; m.alb = mix(hex(0xEDF4FA), hex(0xFFFFFF), .5f + .6f * fbm(p * 5.f, 2)); }
    F e = min(fabsf(w - RA), min(fabsf(w - RB), fabsf(w - RC))); m.alb = mix(m.alb, hex(0x3F7FB5), .35f * sst(.03f, .004f, e)); m.nb = bumpN(n, p, 4, .03f, 3); if (face == DEHORS) m.nb = bumpN(n, p, 9, .12f, 2); }
  void setup(F t, F gele, F lent) {      // gele : intensité des gouttes qui gèlent d'un coup ; lent : celles qui s'étalent
    T = t; formes(); B.P.clear(); auto D = [](F a, F r) { return V(r * sinf(a), CY + r * cosf(a), 0); };
    for (int i = 0; i < 900; i++) { F a = (h1(i, 1, 41) - .5f) * .74f, r = i < 620 ? mix(RB + .06f, RC - .05f, h1(i, 2, 41)) : mix(2.4f, RA - .05f, h1(i, 2, 41)); if (r > R - .04f) continue; F s = (.018f + .036f * powf(h1(i, 3, 41), 2.f)) * sst(R - .04f, R - .12f, r); boule(D(a, r) - V(0, 0, s * .45f), s, M_BULLE); }
    for (int i = 0; i < 26; i++) { F v = .85f, ph = t * v + h1(i, 1, 42); int id = i + 29 * (int)floorf(ph); F u = fr(ph), a = (h1(id, 2, 42) - .5f) * .66f, z = -.1f - .5f * h1(id, 3, 42), s = .12f + .06f * h1(id, 4, 42), k = max(gele, lent); if (k <= 0) continue; F uc = .55f; if (u < uc) { V p = D(a, R + film * .14f + s * .5f + 3.4f * (1 - u / uc)) + V(0, 0, z); Prim &q = boule(p, s * k, M_EAU); q.vel = V(0); } else if (gele > 0) { F w = (u - uc) / (1 - uc); for (int j = 0; j < 5; j++) { V b = alea(id * 5 + j, 43); boule(D(a + b.x * .022f, R + .01f) + V(0, 0, z + b.z * .1f), s * (.42f - .30f * w) * gele, M_SPLAT); } } }
    if (lent > 0) for (int i = 0; i < 46; i++) { F ph = t * .55f + h1(i, 1, 44); int id = i + 47 * (int)floorf(ph); F u = fr(ph), a = (h1(id, 2, 44) - .5f) * .62f, s = .028f + .022f * h1(id, 3, 44); V p = D(a + .01f * sinf(u * 9 + i), R - .02f + .24f * u + .35f * sst(.6f, 1, u) * u) + V(0, 0, .035f); boule(p, s * lent * sst(0, .15f, u) * sst(1.f, .8f, u), M_BULLE); }
    B.build(); }
};
// ── plan 6 : deux grêlons à la même échelle, et le décor qui défile à leur vitesse
struct Course : Commun {
  std::unique_ptr<Grele> a, b;
  void hit(const Ray &r, Hit &h) override { Base::hit(r, h); Hit k; k.t = h.t; a->hit(r, k); if (k.obj >= 0) { h = k; h.obj = 10; } k = Hit(); k.t = h.t; b->hit(r, k); if (k.obj >= 0) { h = k; h.obj = 11; } }
  bool occ(const Ray &r, F tm) override { return Base::occ(r, tm) || a->occ(r, tm) || b->occ(r, tm); }
  F sdf(int o, int s, V p, F t) override { return o == 10 ? a->sdf(0, s, p, t) : o == 11 ? b->sdf(0, s, p, t) : Base::sdf(o, s, p, t); }
  V sdfN(int o, int s, V p, F t) override { return o == 10 ? a->sdfN(0, s, p, t) : o == 11 ? b->sdfN(0, s, p, t) : Base::sdfN(o, s, p, t); }
  void shade(const Ray &r, Hit &h, Mat &m) override { if (h.obj >= 10) { Hit k = h; k.obj = 0; (h.obj == 10 ? a : b)->shade(r, k, m); return; } Base::shade(r, h, m); }
};
// ── plan 7 : le record, posé sur une table, une règle devant
struct Table : Grele {
  static bool bois(V p) { return p.y < -1.24f; }
  Table() { R0 = 1.18f; bosses = 1.f; g = 9; mouille = .7f; }
  void boite() { lo = V(-4, -1.6f, -3.2f); hi = V(4, 1.7f, 2.6f); pas = .72f; dn = .004f; }
  F forme(V p) override { F b = bte(p - V(0, -1.40f, -.3f), V(3.6f, .15f, 2.4f), .05f), g1 = Grele::forme(p); V q = p - V(1.42f, -1.0f, .75f); F l = len(q), pt = l > .5f ? l - .3f : l - .27f - .02f * vnoise(q * 9.f); return min(b, min(g1, pt)); }
  void matiere(V p, int face, V n, Mat &m) override { if (p.y < -1.235f) { F v = fbm(V(p.x * .8f, 1, p.z * 6.f), 4), g = fbm(V(p.x * 3.f, 1, p.z * 44.f), 2); m.kind = DIFF; m.alb = mix(hex(0x33251B), hex(0x6E4C30), clampf(.45f + v + .35f * g)); m.rough = .42f; m.f0 = .04f; m.nb = bumpN(n, V(p.x * .3f, p.y, p.z * 3.f), 9, .05f, 2); return; } Grele::matiere(p, face, n, m); }
};
inline void glaciales(Scene &S, F e, F f = 1) { S.L.clear(); S.lsum = 0; V T(0); S.light(quad(V(-3.8f, 4.2f, 3.6f) * e, T, 2.6f * e, 2.6f * e, V(1.f, .95f, .88f) * (15 * f))); S.light(quad(V(4.4f, 2.2f, -3.0f) * e, T, 1.8f * e, 3.8f * e, V(.62f, .82f, 1.f) * (22 * f))); S.light(quad(V(-3.6f, -1.8f, -3.4f) * e, T, 2.f * e, 2.f * e, V(.55f, .75f, 1.f) * (9 * f))); S.light(quad(V(1.8f, .8f, 6.2f) * e, T, 2.4f * e, 2.4f * e, V(1.f, .97f, .93f) * (6.5f * f))); S.amb = V(.09f, .105f, .13f) * f; }
struct GreleFilm : Film {
  std::vector<Coupe> coupes() override { using namespace voix; return {{0, 0}, {n03 - .2f, .6f}, {n05 - .4f, .5f}, {n07 - .3f, .5f}, {n09 - .3f, .5f}, {n10 - .3f, .5f}, {n11 - .3f, .4f}, {n12 - .3f, .5f}, {n13 - .3f, .6f}}; }
  Cam cam(int k, F t) override {
    using namespace voix; switch (k) {
      case 0: return camKeys({{0, V(0, .0f, 0), 13.6f, 8, 26, -.10f}, {n01f, V(0, .0f, 0), 12.6f, 7, 18, -.10f}, {n02 + 1.6f, V(0, 0, 0), 11.6f, 5, 8, -.02f}, {n02 + 4.f, V(0, 0, 0), 9.6f, 3, 0, -.02f}, {n03, V(.1f, .1f, 0), 7.2f, 3, -8, -.02f}}, t, .0025f);
      case 1: return camKeys({{n03 - .5f, V(0, -.2f, 0), 27.f, 2, 16, -.02f}, {n03f + .4f, V(0, -.3f, 0), 23.5f, 2, 6, -.02f}, {n04 + 2.f, V(0, -.9f, 0), 20.f, 2, 2, -.02f}, {n04 + 4.6f, V(0, .5f, 0), 15.5f, 2, -3, -.02f}, {n05 + .2f, V(0, 1.4f, 0), 10.f, 2, -5, -.02f}}, t, .001f);
      case 2: return camKeys({{n05 - .6f, V(0, 0, 0), 7.4f, 0, 14, -.02f}, {n05f, V(0, 0, 0), 6.0f, 0, 6, -.02f}, {n06 + 2.f, V(0, 0, 0), 6.6f, -2, 0, -.02f}, {n07, V(0, .1f, 0), 6.0f, -4, -10, -.02f}}, t, .004f);
      case 3: return camKeys({{n07 - .5f, V(0, -.05f, 0), 8.6f, 5, 8, -.02f}, {n07f, V(0, .1f, 0), 7.6f, 3, 0, -.02f}, {n08 + 1.f, V(0, .35f, 0), 7.2f, 3, -3, -.02f}, {n09, V(0, .6f, 0), 7.6f, 3, -8, -.02f}}, t, .002f);
      case 4: return camKeys({{n09 - .5f, V(0, 0, 0), 10.4f, 2, 10, -.02f}, {n10, V(0, 0, 0), 12.4f, 2, -8, -.02f}}, t, .003f);
      case 5: return camKeys({{n10 - .5f, V(0, .3f, 0), 12.6f, -14, 16, -.02f}, {n10 + 1.8f, V(0, .0f, 0), 11.6f, -4, 6, -.02f}, {n11, V(0, -.3f, 0), 12.6f, 16, -6, -.02f}}, t, .003f);
      case 6: return camKeys({{n11 - .5f, V(0, 0, 0), 11.8f, 2, 8, -.02f}, {n12, V(0, 0, 0), 11.4f, 2, -6, -.02f}}, t, .002f);
      case 7: return camKeys({{n12 - .5f, V(.12f, -.25f, 0), 16.8f, 16, 16, -.02f}, {n12f, V(.12f, -.25f, 0), 15.0f, 11, 0, -.02f}, {n13, V(.12f, -.25f, 0), 14.8f, 11, -4, -.02f}}, t, .002f);
      default: return camKeys({{n13 - .6f, V(0, 0, 0), 12.6f, 4, 14, -.02f}, {n13f - .6f, V(0, 0, 0), 11.0f, 3, 2, -.02f}, {EDIT, V(0, 0, 0), 10.8f, 3, -4, -.02f}}, t, .0025f); } }
  static void nuage(Scene &S, F k) {}
  void plan(int k, F t, Layer &l) override {
    using namespace voix; auto an = [&](const char *n, V p) { l.an.push_back({n, p}); }; l.bg = .8f; V nuit = V(.30f, .48f, .75f) * .05f; l.bgt = nuit;
    if (k == 0) { auto s = std::make_unique<Grele>(); s->ry = .25f * t; s->rx = .1f; F c = eio(seg01(t, n02 + .2f, n02 + 1.7f)); { F v = clampf((n02 + .4f - t) / (n02 + .4f)); s->ry = 1.05f - 7.5f * v * v; s->rx = .1f + 3.2f * v * v; s->o = V(.05f * sinf(t * 23) * v, .16f * v * sinf(t * 9.f), 0); } s->zc = mix(1.75f, 0.f, c); if (s->zc > 1.7f) s->zc = 9; s->boite(); s->formes(); F fo = 1 - R01(t, n02 - .3f, n02 + 1.2f); pluie(*s, -t, 130, V(0, 0, -2.5f), V(4.2f, 5.f, 2.2f), 5.f + 9.f * fo, .5f + .7f * fo, .010f, 51); for (int i = 0; i < 40; i++) { F ph = fr(h1(i, 9, 52) + t * 1.05f + .3f * h1(i, 8, 52) * t); if (i >= 12 && fo <= .02f) continue; V a = alea(i, 52); boule(*s, V(a.x * 3.6f + (a.x > 0 ? 1.7f : -1.7f), 11.f * ph - 5.5f, -1.2f + a.z * 2.4f), (.10f + .16f * h1(i, 2, 52)) * (i < 12 ? 1.f : fo), i); s->B.P.back().vel = V(0, 11.f * 1.1f / 48.f, 0); } s->B.build(); glaciales(*s, 1.3f); an("clair", V(.40f, .30f, 0)); an("trouble", V(-.36f, -.24f, 0)); { F u1 = .48f * 1.25f, u2 = .76f * 1.25f; an("clair", V(u1 * .5f, u1 * .86f, 0)); an("clair2", V(u2 * .6f, u2 * .8f, 0)); an("trouble2", V(-.62f * 1.25f * .7f, .62f * 1.25f * .7f, 0)); } l.s = std::move(s); return; }
    if (k == 1) { auto s = std::make_unique<Orage>(); s->setup(t, R01(t, n04 - .2f, n04 + .7f), R01(t, n04 + 2.6f, n04 + 3.4f)); s->L.clear(); s->lsum = 0; s->light(quad(V(-6, 9, 9), V(0, 0, 0), 5, 5, V(1.f, .92f, .82f) * 26)); s->light(quad(V(8, 5, -5), V(0, 0, 0), 4, 6, V(.6f, .75f, 1.f) * 16)); s->amb = V(.10f, .12f, .16f); an("air", V(.05f, -2.2f, 1.05f)); an("gel", V(1.3f, Orage::GEL0, 1.12f)); an("nuage", V(-1.3f, 2.4f, .05f)); l.s = std::move(s); return; }
    if (k == 2) { auto s = std::make_unique<Dedans>(); F g = R01(t, n05 + .3f, n05 + 1.5f), gr = seg01(t, n06 + 1.2f, n07); s->R0 = .20f; s->crois = 1; s->R0 = mix(.20f, .74f, powf(gr, .8f)); s->bosses = .5f * gr; s->g = 3; s->ry = .5f * t; s->rx = .3f * sinf(t * .4f); s->o = V(.08f * sinf(t * .9f), .06f * sinf(t * 1.3f), 0); s->T = t; s->formes(); if (g >= 1) s->boite(); else boule(*s, s->o, .20f, 0, g);
      for (int i = 0; i < 16; i++) { V a = alea(i, 61); V p = V(a.x * 1.35f, a.y * 2.3f, -.4f - 1.6f * fabsf(a.z)) + flotte(i, t * .7f, .12f); if (len(V(p.x, p.y, 0)) < .75f) p.x += p.x > 0 ? .7f : -.7f; F gi = R01(t, n05 + .2f + 1.8f * h1(i, 2, 61), n05 + .9f + 1.8f * h1(i, 2, 61)); F s1 = .13f + .07f * h1(i, 3, 61); s->boule(p, s1 * (1 - sst(.35f, .5f, gi)), M_EAU); s->boule(p, s1 * .99f * sst(.35f, .5f, gi), M_GLACE); }
      F liq = R01(t, n06 - .2f, n06 + .8f); if (liq > 0) for (int i = 0; i < 46; i++) { F v = .42f * (.8f + .4f * h1(i, 1, 62)), ph = t * v + h1(i, 2, 62); int id = i + 53 * (int)floorf(ph); F u = fr(ph); V a = alea(id, 63); bool vise = i < 16; V p; F r = (.055f + .045f * h1(id, 3, 63)) * liq; if (vise) { V d = norm(V(a.x * .8f, -1.f, a.z * .5f + .2f)); F D = 3.6f * (1 - u) + s->R0 * .93f; p = s->o + d * D; r *= sst(0, .1f, u); } else { p = V(a.x * 1.7f, mix(-2.8f, 2.8f, u), -.6f - 2.f * fabsf(a.z)); r *= sst(0, .08f, u) * sst(1, .92f, u); } s->boule(p, r, M_EAU); }
      s->B.build(); s->brume(V(.20f, .32f, .54f) * .34f, .060f, 14); glaciales(*s, 1.2f, .95f); an("gelee", s->o + V(s->R0 * .5f, s->R0 * .5f, s->R0 * .5f)); { V p(-.55f, -1.05f, .1f); an("goutte", p); } l.s = std::move(s); return; }
    if (k == 3) { auto s = std::make_unique<Bord>(); F a = seg01(t, n07 - .2f, n07f + .2f), b = seg01(t, n08 + .2f, n09 + .1f); s->R = mix(mix(4.10f, Bord::RC, a), Bord::RD, b); s->film = R01(t, n08 - .3f, n08 + .5f); s->setup(t, 1 - R01(t, n07f + .1f, n08), R01(t, n08 - .1f, n08 + .6f)); glaciales(*s, 1.6f, .95f); s->light(quad(V(.4f, 1.2f, 6.f), V(0, 0, 0), 1.8f, 2.4f, V(1.f, .98f, .96f) * 9)); an("trouble3", V(.35f, mix(-.42f, .02f, a), 0)); an("bulle", V(.2f, s->R + Bord::CY + .1f, .05f)); an("claire3", V(-.35f, Bord::CY + Bord::RC + .22f, 0)); l.s = std::move(s); return; }
    if (k == 4) { auto s = std::make_unique<Grele>(); F g = seg01(t, n09 - .2f, n09f + .1f); s->R0 = 1.35f; s->crois = mix(.42f, 1.f, g); s->ry = 1.05f; s->rx = .1f; s->o = V(.16f * sinf(t * 1.1f), .10f * sinf(t * 1.7f), 0); s->zc = 0; s->bosses = .5f; s->boite(); s->formes(); F froid = .5f + .5f * sinf(g * TAU * 1.5f);
      for (int i = 0; i < 60; i++) { F v = .36f * (.8f + .4f * h1(i, 1, 71)), ph = t * v + h1(i, 2, 71); int id = i + 61 * (int)floorf(ph); F u = fr(ph); V a = alea(id, 72); V p(a.x * 2.4f - .5f * sinf(t * .5f), mix(-3.4f, 3.4f, u), -.9f - 2.f * fabsf(a.z)); F r = (.05f + .05f * h1(id, 3, 72)) * sst(0, .08f, u) * sst(1, .92f, u) * (.55f + .45f * froid); if (froid < .5f && h1(id, 4, 72) > .4f) s->boule(p, r * .8f, M_GLACE); else s->boule(p, r, M_EAU); }
      s->B.build(); s->brume(mix(V(.18f, .26f, .48f), V(.36f, .46f, .56f), froid) * .34f, .060f, 16); glaciales(*s, 1.4f); F uu = .5f * (Grele::bord(4) + Grele::bord(5)) * 1.3f; an("derniere", s->o + V(uu * .7f, uu * .7f, 0)); l.s = std::move(s); return; }
    if (k == 5) { auto s = std::make_unique<Grele>(); F c = max(0.f, t - n10 - 1.4f); s->R0 = 1.05f; s->ry = .4f * t; s->rx = .5f * t; s->bosses = .5f; s->mouille = 1; s->o = V(0, .12f * sinf(t * 2.1f) * (1 - sst(0, .5f, c)), 0); s->boite(); s->formes(); F vt = mix(.25f, 1.f, sst(0, 1.2f, c)); F dep = c < 1.2f ? .25f * c + .3125f * c * c : .75f + (c - 1.2f); F haut = 9.f * dep; 
      for (int i = 0; i < 110; i++) { V a = alea(i, 81); F y = fmodf(a.y * 6.f + 60.f + (t - n10) * 1.2f * (c > 0 ? 0 : 1) + haut, 12.f) - 6.f; F L = .12f + 1.0f * vt * (c > 0 ? 1 : .2f); s->tube(V(a.x * 3.4f, y - L / 2, -1.2f + a.z * 2.2f), V(a.x * 3.4f, y + L / 2, -1.2f + a.z * 2.2f), .008f, M_PLUIE); }
      for (int i = 0; i < 9; i++) { V a = alea(i, 82); F y = a.y * 3.5f; s->boule(V(a.x * 2.4f + (a.x > 0 ? .8f : -.8f), y, -1.6f + a.z), .12f + .10f * h1(i, 1, 82), M_GLACE); }
      s->B.build(); s->brume(mix(V(.30f, .40f, .54f), V(.10f, .14f, .20f), sst(0, 1.4f, c)) * .36f, .055f, 14); glaciales(*s, 1.4f); l.s = std::move(s); return; }
    if (k == 6) { auto s = std::make_unique<Course>(); s->formes(); auto mk = [&](F R, V o, F v, int g, F b) { auto q = std::make_unique<Grele>(); q->R0 = R; q->o = o; q->g = g; q->bosses = b; q->ry = v * t; q->rx = .7f * v * t; q->mouille = 1; q->boite(); q->formes(); return q; }; s->a = mk(.165f, V(-.92f, .1f + .05f * sinf(t * 2.f), 0), .8f, 3, .2f); s->b = mk(.70f, V(.62f, .1f + .07f * sinf(t * 1.4f), 0), .5f, 9, .8f); F v1 = 1.55f, v2 = 6.2f;      // 40 et 160 km/h : quatre fois plus vite
      for (int s1 = -1; s1 < 2; s1 += 2) for (int i = 0; i < 60; i++) { V a = alea(i + (s1 > 0 ? 100 : 0), 91); F v = s1 > 0 ? v2 : v1; F y = fmodf(a.y * 4.f + 80.f + t * v, 8.f) - 4.f, x = s1 > 0 ? .62f + a.x * .85f : -.92f + a.x * .52f; F L = .07f * v; s->tube(V(x, y - L / 2, -.9f + a.z * .7f), V(x, y + L / 2, -.9f + a.z * .7f), .007f, M_PLUIE); }
      for (int i = 0; i < 9; i++) { F y = i * 1.f - 4.f; F y1 = fmodf(y + 80 + t * v1, 9.f) - 4.5f, y2 = fmodf(y + 80 + t * v2, 9.f) - 4.5f; s->tube(V(-1.62f, y1, -.3f), V(-1.42f, y1, -.3f), .014f, M_TRAIT, 1); s->tube(V(1.42f, y2, -.3f), V(1.62f, y2, -.3f), .014f, M_TRAIT, 1); }
      s->tube(V(-.36f, -5, -.6f), V(-.36f, 5, -.6f), .006f, M_TRAIT, .6f); s->B.build(); glaciales(*s, 1.5f); an("petit", V(-.92f, .25f, .1f)); an("geant", V(.70f, .55f, .45f)); l.s = std::move(s); return; }
    if (k == 7) { auto s = std::make_unique<Table>(); s->ry = .6f; s->rx = .2f; s->o = V(-.10f, -.10f, -.35f); s->boite(); s->formes(); s->piece(S_CUBE, V(-.10f, -1.228f, 1.25f), V(1.50f, .022f, .20f), M_REGLE); for (int i = 0; i <= 20; i++) { F x = -.10f - 1.25f + .125f * i, L = i % 5 == 0 ? .13f : .07f; s->piece(S_BOITE, V(x, -1.205f, 1.25f - .20f + L + .01f), V(i % 5 == 0 ? .010f : .006f, .002f, L), M_NOIR); } s->boule(V(.98f, -1.205f, 1.62f), .045f, M_GLACE); s->B.build(); glaciales(*s, 1.7f, 1.05f); an("record", V(.35f, .55f, .55f)); an("regle", V(-.9f, -1.2f, 1.3f)); an("golf", V(1.42f, -.8f, .95f)); l.s = std::move(s); return; }
    auto s = std::make_unique<Grele>(); s->ry = 1.05f; s->rx = .1f; s->zc = 0; s->R0 = 1.35f; s->boite(); s->formes(); F a = seg01(t, n13 + .4f, n13f - .4f); s->lueur = a <= 0 || a >= 1 ? -1.f : mix(-.05f, 1.08f, a); if (s->lueur < 0 && a > 0 && a < 1) s->lueur = 0; pluie(*s, t, 50, V(0, 0, -3.f), V(4.2f, 5.f, 1.6f), 5.f, .35f, .008f, 53); s->B.build(); glaciales(*s, 1.4f); l.s = std::move(s); }
  static void boule(Commun &S, V p, F r, int i, F g = 1) { if (g < 1) { S.boule(p, r * (1 - sst(.35f, .5f, g)), M_EAU); S.boule(p, r * .99f * sst(.35f, .5f, g), M_GLACE); } else S.boule(p, r, M_GLACE); }
  CarteFin fin() override { CarteFin c; for (int k = 0; k < 2; k++) { auto g = std::make_unique<Grele>(); g->R0 = 1.15f; g->ry = 1.05f; g->rx = .1f; if (k) g->zmin = .03f; else g->zc = -.03f; g->boite(); c.moitie[k] = std::move(g); } c.ecart = 2.3f; c.haut = .6f; c.zoom = .80f; c.dy = 0;
    c.tranche = [](V q, V &col, F &th) -> F { static Grele g; g.R0 = 1.15f; g.ry = 1.05f; g.rx = .1f; q.z = 0; V p = g.loc(q); F l = max(len(p), 1e-4f), R = g.rayon(p / l); if (l < R) { Mat m; g.glace(p, l / R, m); col = m.alb; th = .7f; } return l - R; }; return c; }
};
Film *creerFilm() { return new GreleFilm; }
