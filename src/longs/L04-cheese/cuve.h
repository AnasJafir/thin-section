// Plans 3, 7, 9, 11 : la cuve coupée en deux. Plan 10 : le gel coupé en cubes, vu de près.
#pragma once
#include "commun.h"
struct Cuve : Base {
  static constexpr F R = 2.5f, Y0 = -1.25f, Y1 = 1.25f, EP = .07f; F tourne = 0, gel = 0, coupe = -9, tasse = 0, niveau = .62f, temp = 30, gigue = 0, brasse = 1, coule = 0, poudre = 0, presure = 0, chauffe = 0; V heroT = V(-1.62f, 1.62f, .22f), heroC = V(-.4f, -.55f, 0);
  Cuve() { lo = V(-2.8f, -2.15f, -2.8f); hi = V(4.1f, 1.45f, .02f); zc = 0; pas = .9f; }
  static F paroi(V p) { F r = lxz(p); F ex = max(r - R, max(p.y - Y1, Y0 - p.y)), in = max(r - R + EP, Y0 + EP - p.y); F d = max(ex, -in); F bord = len(V(max(fabsf(r - R + EP / 2) - .03f, 0.f), p.y - Y1, 0)) - .055f; F pied = max(max(fabsf(r - R + .16f) - .05f, max(p.y - Y0, Y0 - .62f - p.y)), fabsf(sinf(atan2f(p.z, p.x) * 3.f + PI / 2)) * r * .33f - .07f); F robi = max(lxz(rotZ(p - V(2.72f, -1.02f, -.35f), PI / 2)) - .13f, fabsf(p.x - 2.75f) - .32f); return min(min(d, bord), min(pied, robi)); }
  F surf(F x, F z) const { F r = sqrtf(x * x + z * z), a = atan2f(z, x); F h = niveau; if (tourne > 0) h += tourne * (.018f * sinf(r * 9 - T * 2.2f + 2 * a) * sst(2.4f, 1.6f, r) + .012f * vnoise(V(x * 2.2f + T * .5f, z * 2.2f, T * .4f)) - .05f * gauss(r / .5f)); if (gigue > 0) h += gigue * .045f * sinf(T * 14) * cosf(r * 2.6f) ; return h; }
  F hautC() const { return mix(niveau, Y0 + EP + .92f, tasse); }      // le dessus du caillé, quand il tombe au fond
  F contenu(V p) const { F r = lxz(p) - R + EP + .002f; return max(r, max(p.y - surf(p.x, p.z), Y0 + EP - p.y)); }
  F jet(V p) const { if (coule <= 0) return 9; F u = p.x - 3.05f, y = -1.02f - 1.15f * max(u, 0.f) * max(u, 0.f) * 1.7f; F bas = mix(-1.1f, -2.1f, coule); return max(len(V(0, (p.y - y) * .62f, p.z + .35f)) - .085f - .01f * vnoise(V(p.x * 6, p.y * 6 + T * 9, 1)), max(3.0f - p.x, bas - p.y)) * .8f; }
  F forme(V p) override { return min(min(paroi(p), contenu(p)), jet(p)); }
  static constexpr F CEL = .27f;
  void matiere(V p, int face, V n, Mat &m) override {
    F w = paroi(p), c = contenu(p); if (jet(p) < min(w, c)) { petitLait(m); m.mfp = .05f; m.alb = hex(0xEFD45E); m.emis = hex(0xD8BE50) * .16f; return; }
    if (w < c) { m.kind = DIFF; m.f0 = .52f; m.rough = face == COUPE ? .22f : .30f; m.alb = V(.44f, .45f, .47f); if (face != COUPE) { F a = atan2f(p.z, p.x); m.nb = bumpN(n, V(a * .5f, p.y * 60.f, 1), 2.f, .02f, 2); if (chauffe > 0) m.emis = hex(0xFF6A20) * (.10f * chauffe * sst(-.2f, -1.2f, p.y)); } return; }
    m.kind = SSS; m.mfp = .07f; m.rough = mix(.05f, .13f, gel); m.f0 = .032f; m.alb = V(.95f, .94f, .89f); F prof = surf(p.x, p.z) - p.y;
    if (face == COUPE && gel < 1 && tourne > 0) { F v = fbm(V(p.x * 1.1f + .5f * sinf(p.y * 2 + T * .6f), p.y * 2.2f - .2f * T, T * .1f), 3); m.alb = m.alb * (1 - .10f * tourne * sst(.0f, .3f, v) * (1 - gel)); }
    if (presure > 0 && gel < 1) m.alb = mix(m.alb, hex(0xBFEFE7), .5f * presure * gauss((prof - .9f * presure) / .5f) * gauss(p.x / 1.1f));
    if (coupe > -8) {      // des fentes en quadrillage, là où les fils sont passés ; ensuite les cubes rétrécissent et tombent dans le petit-lait
      F hc = hautC(), g = R01(coupe - p.x, 0, .25f); F ec = .009f + .026f * tasse; V q = p; F des = tasse * .16f; q.y = p.y - (hc - niveau); q.x += des * CEL * vnoise(V(floorf(q.y / CEL) * 3.1f, 2, 1)); q.y += des * CEL * vnoise(V(floorf(p.x / CEL) * 2.7f, 5, 1)); F fx = fabsf(fr(q.x / CEL) - .5f) * CEL, fy = fabsf(fr(q.y / CEL) - .5f) * CEL, fz = fabsf(fr(q.z / CEL) - .5f) * CEL; F bo = CEL / 2 - ec; F d = face == COUPE ? max(fx, fy) - bo : max(fx, fz) - bo; d = max(d, p.y - hc); F k = g * sst(-.006f, .008f, d); if (tasse > .02f && p.y > hc) k = 1; if (k > .5f) { petitLait(m); return; } m.alb = mix(hex(0xFFF0CC), hex(0xFFF8E4), .5f + .5f * vnoise(p * 7.f)); m.nb = norm(n + V(0, 0, 0)); }
  }
  static void petitLait(Mat &m) { m.kind = SSS; m.mfp = .22f; m.rough = .05f; m.f0 = .035f; m.alb = hex(0xEAD678); m.emis = hex(0xD8BE50) * .04f; }
  void setup(F t) {
    T = t; formes(); B.P.clear(); if (brasse > .01f) { F a = PI + PI * .5f + 1.05f * sinf(t * .8f), up = 3.2f * (1 - brasse); V d(cosf(a), 0, sinf(a)); tube(V(0, .1f + up, -.12f), V(0, 3.6f + up, -.12f), .055f, M_ACIER, 1, S_CYL); V o(0, 0, -.12f); for (int g = -1; g < 2; g += 2) { V e = d * (1.9f * g); if (e.z > 0) e = e * -1.f; if (g == 1 || true) { tube(o + V(0, 1.02f + up, 0), o + V(0, 1.02f + up, 0) + e, .04f, M_ACIER, 1, S_CYL); for (int k = 1; k < 6; k++) { V q = o + e * (k / 5.2f); tube(q + V(0, 1.02f + up, 0), q + V(0, -.9f + up, 0), .026f, M_ACIER, 1, S_CYL); } } } }
    // le thermomètre à cadran, accroché au bord
    piece(S_CYL, heroT, V(.34f, .045f, .34f), M_CADRAN, PI / 2, 0, 0, temp); tube(heroT + V(0, -.3f, -.10f), V(heroT.x, -.35f, -.10f), .026f, M_ACIER, 1, S_CYL);
    if (coupe > -8 && coupe < R + .1f) { F x = coupe; for (int k = 0; k < 13; k++) tube(V(x, 1.75f, -.10f - .18f * k), V(x, -1.12f, -.10f - .18f * k), .010f, M_ACIER); tube(V(x, 1.75f, .05f), V(x, 1.75f, -2.4f), .045f, M_ACIER, 1, S_CYL); for (int k = 0; k < 9; k++) tube(V(x, .75f - .225f * k, -.02f), V(x, .75f - .225f * k, -2.3f), .008f, M_ACIER); tube(V(x, 1.75f, .03f), V(x, -1.15f, .03f), .022f, M_ACIER, 1, S_CYL); tube(V(x, 1.75f, -1.1f), V(x, 2.7f, -1.1f), .035f, M_ACIER, 1, S_CYL); }      // le tranche-caillé : un cadre tendu de fils
    if (poudre > 0) for (int i = 0; i < 260; i++) { F ph = poudre * 2.4f - 1.4f * h1(i, 1, 81); if (ph < 0 || ph > 1) continue; V p(-.55f + .55f * (h1(i, 2, 81) - .5f) * (1 + ph), 2.9f - (2.9f - niveau) * ph * ph, -.75f + .5f * (h1(i, 3, 81) - .5f)); boule(p, .018f + .014f * h1(i, 4, 81), M_POUDRE); }
    if (presure > 0 && presure < .55f) for (int i = 0; i < 14; i++) { F ph = presure * 3.2f - .09f * i; if (ph < 0 || ph > 1) continue; boule(V(.1f + .02f * sinf(i * 3.f), 2.8f - (2.8f - niveau) * ph * ph, -.5f), .045f, M_ENZ); }
    if (!LITE) B.build(); }
};

// ── plan 10 : quelques cubes de caillé dans leur petit-lait
struct Cubes : Base {
  V heroC = V(0), heroW = V(0), heroK = V(0); static const int NX = 9, NY = 5, NZ = 4;
  void setup(F t, F k0, F k1, F s0, F s1, F chaud) {      // k0..k1 : passage des fils ; s0..s1 : les cubes rétrécissent
    T = t; formes(); if (B.S.size() == S_CUBE + 1) for (int i = 0; i <= 8; i++) B.S.push_back(sCube(.012f + .20f * i / 8)); B.P.clear(); F x = mix(-5.6f, 5.6f, seg01(t, k0, k1)), re = R01(t, s0, s1); F c1 = 1.02f;
    for (int i = 0; i < NX; i++) for (int j = 0; j < NY; j++) for (int k = 0; k < NZ; k++) { V c((i - (NX - 1) / 2.f) * c1, (j - (NY - 1) / 2.f) * c1, -k * c1 - .5f); int id = i + 20 * j + 200 * k; F g = R01(x - c.x, -.45f, .8f); if (g <= 0) continue; F r = re * (.75f + .5f * h1(id, 1, 83)); F s = mix(.510f, .498f, g) * (1 - .22f * min(r, 1.f) - .07f * chaud); V o = alea(id, 84) * (.12f * g * re); o.y -= .32f * re * (.4f + .6f * h1(id, 2, 83)) + (j + .5f) * .10f * re; o += flotte(id, t * .35f, .10f) * re; V a = alea(id, 85) * (.30f * re); int f = S_CUBE + 1 + (int)(8 * clampf(.55f * g + .45f * re) + .5f); piece(f, c + o, V(s), M_CAILLE, a.x, a.y, a.z, .30f * chaud); if (i == 3 && j == 3 && k == 0) heroC = c + o + V(0, 0, s); }
    for (int i = 0; i < NX; i++) { F cx = (i - (NX - 1) / 2.f) * c1; if (x - cx > -.45f) continue; F g0 = cx - .51f, d0 = NX / 2.f * c1; piece(S_BOITE, V((g0 + d0) / 2, 0, -2.03f), V((d0 - g0) / 2, 2.55f, 2.04f), M_CAILLE, 0, 0, 0, 0); break; }      // le gel pas encore coupé
    if (x > -5.5f && x < 5.5f) { for (int k = 0; k < 9; k++) tube(V(x, 3.6f, -.02f - .51f * k), V(x, -3.6f, -.02f - .51f * k), .018f, M_ACIER); for (int k = 0; k < 6; k++) tube(V(x, 2.55f - 1.02f * k, .12f), V(x, 2.55f - 1.02f * k, -4.2f), .018f, M_ACIER); tube(V(x, 3.9f, .14f), V(x, -3.9f, .14f), .05f, M_ACIER, 1, S_CYL); }
    F best = 9; if (re > 0) for (int i = 0; i < 620; i++) {      // le petit-lait suinte des faces
      int ci = i % (NX * NY * 2); V c((ci % NX - (NX - 1) / 2.f) * c1, (ci / NX % NY - (NY - 1) / 2.f) * c1, -(ci / (NX * NY)) * c1 - .5f); V d = norm(alea(i, 86) + V(0, .2f, .3f)); F m = max(fabsf(d.x), max(fabsf(d.y), fabsf(d.z))); F ph = (t - s0) * .30f + h1(i, 1, 87) - .7f; if (ph < 0) continue; F u = fr(ph); V p = c + d * (.44f / m) + d * (.38f * u) + V(0, .55f * u * u, 0) + flotte(i, t * .5f, .08f); F r = (.030f + .030f * h1(i, 2, 87)) * sst(0, .2f, u) * sst(1.f, .7f, u) * min(re * 3, 1.f); boule(p, r, M_PETIT); F q = len(p - V(.6f, .2f, .4f)); if (q < best && r > .03f) best = q, heroW = p; }
    brume(mix(V(.030f, .045f, .070f), V(.72f, .58f, .20f), sst(0, .7f, re)), mix(.02f, .070f, re), 26); heroK = V(.2f, .55f, .1f); if (!LITE) B.build(); }
};
