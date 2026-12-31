// Thin Section No. 013 · la soie d'araignée. Plans : 0 l'araignée sur sa toile ; 1 l'abdomen coupé et ses glandes ; 2 le long conduit ; 3 cristaux et ressorts dans le fil ; 4 les filières ; 5 soie contre acier ; 6 la toile.
// L'araignée est dans araignee.h, les petits outils dans outils.h. Instants : voix::nXX (début), voix::nXXf (fin), EDIT.
#pragma once
#include "araignee.h"
enum { M_PROT = 20, M_CRIS, M_RESS, M_ACIDE, M_ACIER, M_POIDS, M_PAROI };
struct Soie : Base {      // les plans sans araignée : mêmes petites matières
  F gC = 0, gR = 0;
  void obj(const Prim &q, V p, V n, V vue, Mat &m) override {
    switch (q.mat) {
      case M_PROT: m.alb = mix(hex(0xA9C0FF), hex(0xFFD877), q.k); m.rough = .3f; m.emis = mix(hex(0x6F93F5), hex(0xFFB83A), q.k) * .12f; return;
      case M_CRIS: m.alb = hex(0xFFC93C); m.rough = .16f; m.f0 = .09f; m.emis = hex(0xFFAE22) * (.10f + .55f * gC); return;
      case M_RESS: m.alb = hex(0x9DB8FF); m.rough = .3f; m.emis = hex(0x6F93F5) * (.12f + .60f * gR); return;
      case M_ACIDE: m.alb = hex(0xF2562F); m.rough = .22f; m.f0 = .05f; m.emis = hex(0xFF5A33) * .4f; return;
      case M_SOIE: m.alb = hex(0xFFE3A0); m.rough = .16f; m.f0 = .08f; m.emis = hex(0xFFC64A) * (.20f + .5f * max(0.f, q.k - 1)); return;
      case M_ACIER: m.alb = V(.50f, .53f, .57f); m.f0 = .55f; m.rough = .24f; return;
      case M_POIDS: m.alb = V(.20f, .21f, .23f); m.f0 = .30f; m.rough = .34f; m.nb = bumpN(n, p, 20, .04f, 2); return;
      default: m.alb = V(.7f); return; } }
};
// ── plan 2 : le conduit, coupé dans sa longueur. Les protéines arrivent en pelotes, s'étirent et s'alignent à mesure que le tube se resserre.
struct Conduit : Soie {
  Conduit() { lo = V(-2.3f, -7.6f, -2.2f); hi = V(2.3f, 5.6f, .01f); pas = .8f; dn = .006f; zc = 0; }
  static F R(F y) { return mix(1.30f, .20f, sst(4.4f, -5.6f, y)); }
  static F axe(F y) { return .10f * sinf(y * .8f); }
  F forme(V p) override { F r = len(V(p.x - axe(p.y), 0, p.z)), k = R(p.y); return max(r - k - .34f - .05f * vnoise(V(p.x * 1.5f, p.y * 1.5f, 3)), k - r) * .85f; }
  void matiere(V p, int face, V n, Mat &m) override { F r = len(V(p.x - axe(p.y), 0, p.z)), k = R(p.y), u = (r - k) / .34f; m.kind = SSS; m.mfp = .05f; m.rough = .3f; if (face == COUPE) { F id, w = worley(V(p.x * 1.2f, p.y * 3.4f, 0), id), bo = fabsf(fr(p.y * 2.6f + (p.x > 0 ? .37f : 0) + .1f * vnoise(p * 2.f)) - .5f); m.alb = mix(hex(0xD98A86), hex(0xF1B9AC), .5f + .5f * vnoise(p * 4.f) + .1f * w); m.alb = mix(m.alb, hex(0xB0605E), .55f * sst(.44f, .49f, bo)); F ny = len(V(fabsf(u - .5f) * .34f, (fr(p.y * 2.6f + (p.x > 0 ? .37f : 0) + .5f) - .5f) / 2.6f, 0)); m.alb = mix(m.alb, hex(0x8E4A72), .8f * sst(.065f, .045f, ny)); m.alb = mix(m.alb, hex(0xFFE6C8), .7f * sst(.10f, .02f, u)); return; }
    m.alb = r < k + .1f ? mix(hex(0xC77F4E), hex(0xE9B070), .5f + .5f * vnoise(p * 3.f)) : hex(0xC98078); m.nb = bumpN(n, p, 5, .10f, 2); }
  void setup(F t, F acide) {
    T = t; formes(); B.P.clear(); for (int i = 0; i < 92; i++) { F ph = h1(i, 1, 11) + t * .035f; int cy = floorf(ph); int id = i + 101 * cy; F u = fr(ph), y0 = 6.6f - 13.6f * powf(u, .92f), w = sst(1.9f, -2.6f, y0), a = TAU * h1(id, 2, 11), q = sqrtf(h1(id, 3, 11)); F k = R(y0) - .13f; V b(axe(y0) + k * q * cosf(a), y0, k * q * sinf(a) * (sinf(a) > 0 ? .25f : 1.f) - .05f);
      const int N = 34; V av; for (int j = 0; j < N; j++) { auto on = [&](int k) { F f1 = .26f + .16f * h1(id, k, 13), f2 = .55f + .25f * h1(id, k, 14); return .36f * sinf(j * f1 + TAU * h1(id, k, 15) + t * .3f) + .17f * sinf(j * f2 + TAU * h1(id, k, 16) - t * .4f); }; V co(on(1), on(2) - (j - N / 2) * .018f, on(3)); V dr(.045f * sinf(j * .8f + id), -(j - N / 2) * .095f, .04f * cosf(j * .9f + id)); F e = mix(1.f, .16f, w); co = V(co.x * e, co.y, co.z * e); V c = b + mix(co, dr, w); F kk = R(c.y) - .08f; V d(c.x - axe(c.y), 0, c.z); F l = len(d); if (l > kk) { c.x = axe(c.y) + d.x * kk / l; c.z = d.z * kk / l; } boule(c, .050f, M_PROT, .85f * w); if (j) tube(av, c, .030f, M_PROT, .85f * w); av = c; } }
    if (acide > 0) for (int i = 0; i < 60; i++) { F ph = t * .42f + h1(i, 1, 12); int id = i + 67 * (int)floorf(ph); F u = fr(ph), y = mix(.4f, -4.4f, h1(id, 2, 12)); int s = i & 1 ? 1 : -1; F k = R(y); V c(axe(y) + s * mix(k + .30f, k * .15f, u), y - .5f * u, .05f - .1f * h1(id, 3, 12)); boule(c + flotte(id, t, .1f), .055f * acide * sst(0, .15f, u) * sst(1.f, .7f, u), M_ACIDE); }
    B.build(); }
};
// ── plan 3 : l'intérieur du fil. Des paquets rangés (cristaux), reliés par des brins en ressort.
struct Fibre : Soie {
  void setup(F t, F st) {
    T = t; formes(); B.P.clear(); static const V COL[] = {V(-1.05f, .1f, .15f), V(0, .85f, .3f), V(1.05f, -.1f, .15f), V(-.52f, .5f, -.85f), V(.55f, 1.1f, -.85f)}; F pas = 1.85f * st;
    for (int c = 0; c < 5; c++) for (int k = -4; k < 5; k++) { V o(COL[c].x, k * pas + COL[c].y * st, COL[c].z); o = o + flotte(c * 9 + k, t * .5f, .05f); F ro = .25f * sinf(c * 2.1f + k); for (int j = 0; j < 4; j++) { V d(cosf(ro) * (j - 1.5f) * .155f, 0, -sinf(ro) * (j - 1.5f) * .155f); piece(S_CUBE, o + d + V(0, .03f * (j & 1 ? 1 : -1), 0), V(.066f, .36f, .20f), M_CRIS, 0, ro, 0); }
      for (int j = 0; j < 2; j++) { V a = o + V((j - .5f) * .3f, -.34f, .05f), b = V(COL[c].x, (k - 1) * pas + COL[c].y * st, COL[c].z) + flotte(c * 9 + k - 1, t * .5f, .05f) + V((j - .5f) * .3f, .34f, .05f); const int N = 30; V av = a; F ra = .19f / powf(st, 2.6f); for (int i = 1; i <= N; i++) { F u = i / (F)N, an = TAU * 3.5f * u + j * PI + c, e = sst(0, .15f, u) * sst(1, .85f, u); V p = mix(a, b, u) + V(cosf(an) * ra * e, 0, sinf(an) * ra * e); tube(av, p, .034f, M_RESS); boule(p, .034f, M_RESS); av = p; } } }
    B.build(); }
};
// ── plan 4 : les filières de près. Le fil sort par de minuscules becs ; une patte arrière le tire.
struct Buses : Araignee {
  static constexpr F E = 3.4f;      // agrandissement
  Buses() { lo = V(-2.7f, -2.6f, -2.4f); hi = V(2.7f, 1.6f, 2.4f); pas = .8f; dn = .008f; }
  static void cone(int i, V &a, V &b, F &ra, F &rb) { static const V A[] = {V(-.62f, -.55f, .42f), V(.62f, -.55f, .42f), V(-.44f, -.62f, -.55f), V(.44f, -.62f, -.55f), V(-.20f, -.5f, .10f), V(.20f, -.5f, .10f)}, Z[] = {V(-.30f, .72f, .26f), V(.30f, .72f, .26f), V(-.24f, .82f, -.30f), V(.24f, .82f, -.30f), V(-.11f, .42f, .10f), V(.11f, .42f, .10f)}; a = A[i]; b = Z[i]; ra = i < 4 ? .40f : .20f; rb = i < 4 ? .19f : .10f; }
  static F cones(V p) { F d = 9; for (int i = 0; i < 6; i++) { V a, b; F ra, rb; cone(i, a, b, ra, rb); F h = clampf(dot(p - a, b - a) / dot(b - a, b - a)); F e = len(p - a - (b - a) * h) - mix(ra, rb, h) + .022f * gauss((h - .52f) / .05f); d = smin(d, e, .03f); } return d; }
  static F dome(V p) { return ell(p - V(0, -2.35f, -.2f), V(2.3f, 2.05f, 2.1f)); }
  F forme(V p) override { return smin(dome(p), cones(p), .10f); }
  void matiere(V p, int face, V n, Mat &m) override { F d = dome(p), c = cones(p), v = fbm(p * 2.2f, 4); m.kind = SSS; m.mfp = .06f; m.f0 = .04f; m.rough = .36f; m.alb = mix(hex(0x7A4524), hex(0xC08A52), .5f + v); if (c < d + .1f) m.alb = mix(m.alb, mix(hex(0xA8713F), hex(0xE2B67E), .5f + fbm(p * 5.f, 3)), sst(.1f, -.05f, c - d)); m.nb = bumpN(n, p, 7, .16f, 3); }
  void setupB(F t, F tire) {
    T = t; formes(); B.P.clear(); V noeud(.02f, 1.95f, 0); V haut(.55f * tire, 6.5f, -.3f * tire);
    for (int i = 0; i < 6; i++) { V a, b; F ra, rb; cone(i, a, b, ra, rb); V d = norm(b - a), x, y; basis(d, x, y); int n = i < 4 ? 26 : 10; for (int j = 0; j < n; j++) { F r = rb * .92f * sqrtf((j + .5f) / n), an = j * 2.39996f; V o = b + (x * cosf(an) + y * sinf(an)) * r + d * (sqrtf(max(0.f, rb * rb - r * r)) - .02f); V u = norm(d + (x * cosf(an) + y * sinf(an)) * .35f * (r / rb)); tube(o, o + u * .085f, .020f, M_BUSE, 1, S_CYL); tube(o + u * .08f, o + u * .17f, .010f, M_BUSE, 1, S_HEX); if (i < 2 && j < 5) { V s = o + u * .165f; V av = s; for (int q = 1; q <= 10; q++) { F w = q / 10.f; V p = mix(s, noeud, w) + V(0, 0, .10f * w * (1 - w)); tube(av, p, .011f, M_SOIE, 1 + .8f * powf(.5f + .5f * sinf(TAU * (w * 1.2f - t * .8f)), 8.f), S_HEX); av = p; } } } }
    V av = noeud; for (int q = 1; q <= 24; q++) { F w = q / 24.f; V p = mix(noeud, haut, w); tube(av, p, .034f, M_SOIE, 1 + .8f * powf(.5f + .5f * sinf(TAU * (w * 3.f - t * .8f)), 8.f), S_CYL); av = p; }
    F y = mix(2.35f, 3.5f, tire); V P = mix(noeud, haut, (y - 1.95f) / 4.55f); V G = P + V(1.5f, .35f, .55f), K = P + V(4.4f, -1.1f, 1.0f);      // le bout d'une patte arrière accroche le fil
    segment(K, G, .26f, .15f, .3f, 1.3f, 900, 90); segment(G, P + V(.08f, .02f, .06f), .14f, .055f, .1f, 1.6f, 901, 90); for (int j = -1; j < 2; j++) { V a = P + V(.09f, .02f + .02f * j, .06f), b = P + V(-.03f, .07f * j, .10f), c = P + V(-.10f, .09f * j - .05f, .02f); tube(a, b, .020f, M_GRIFFE); tube(b, c, .013f, M_GRIFFE); }
    for (int i = 0; i < 900; i++) { V d = fib(i, 900); if (d.y < .1f) continue; V c = V(0, -2.35f, -.2f) + d * V(2.3f, 2.05f, 2.1f); if (cones(c) < .1f) continue; V n = norm(d + V(0, .6f, 0) + alea(i, 43) * .3f); tube(c, c + n * (.22f + .25f * h1(i, 1, 44)), .009f, M_POILS, h1(i, 2, 44)); }
    B.build(); }
};
// ── plan 5 : un fil de soie et un fil d'acier doux, de même grosseur, tirés pareil. L'acier casse le premier.
struct Banc : Soie {
  F xs = .72f; V hS = V(-.72f, .4f, 0), hA = V(.72f, .4f, 0);
  void setup(F t, F t0, F casse) {
    T = t; formes(); B.P.clear(); piece(S_CUBE, V(0, 2.62f, 0), V(1.55f, .16f, .30f), M_POIDS); for (int s = -1; s < 2; s += 2) { piece(S_CYL, V(s * xs, 2.42f, 0), V(.15f, .10f, .15f), M_ACIER); }
    F n = 0; for (int i = 0; i < 6; i++) n += eout(seg01(t, t0 + .35f + .95f * i, t0 + .75f + .95f * i)); F c = max(0.f, t - casse), etS = .055f * n, etA = .008f * n; F y0 = -.10f;
    for (int s = -1; s < 2; s += 2) { bool ac = s > 0; F x = s * xs, y = y0 - (ac ? etA : etS); F ch = ac && c > 0 ? 4.9f * c * c * 1.6f : 0; V sw = ac ? V(0) : V(.012f * sinf(t * 3.1f) * expf(-c), 0, 0); F yb = y - ch; int mat = ac ? M_ACIER : M_SOIE;
      if (ac && c > 0) { V a(x, 2.35f, 0); F L = .95f, os = .35f * sinf(c * 17) * expf(-3.f * c); V av = a; for (int q = 1; q <= 12; q++) { F w = q / 12.f; V p(x + os * w * w + .10f * w * w, 2.35f - L * w, .08f * w * w); tube(av, p, .040f, mat, 1, S_CYL); boule(p, .040f, mat); av = p; } if (yb > -6) { V b(x, yb, 0); av = b; for (int q = 1; q <= 12; q++) { F w = q / 12.f; V p(x - os * w * w - .16f * w * w, yb + 2.35f * w, .1f * w * w); tube(av, p, .040f, mat, 1, S_CYL); av = p; } } }
      else tube(V(x, 2.35f, 0), V(x, y, 0) + sw, .040f, mat, ac ? 1.f : 1.15f, S_CYL);
      if (yb > -7) { piece(S_CYL, V(x, yb - .06f, 0) + sw, V(.10f, .08f, .10f), M_ACIER); tube(V(x, yb - .1f, 0) + sw, V(x, yb - 1.95f, 0) + sw, .035f, M_ACIER, 1, S_CYL); piece(S_CYL, V(x, yb - 1.98f, 0) + sw, V(.44f, .05f, .44f), M_ACIER); for (int i = 0; i < 6; i++) { F u = eout(seg01(t, t0 + .35f + .95f * i, t0 + .75f + .95f * i)); if (u > 0 && (c <= 0 || t0 + .35f + .95f * i < casse)) piece(S_CYL, V(x, yb - 1.80f + .25f * i + 1.0f * (1 - u), 0) + sw, V(.40f, .115f, .40f) * (.4f + .6f * u), M_POIDS); } }
      (ac ? hA : hS) = V(x, .9f, 0); }
    B.build(); }
};
// ── plans 0 et 6 : la toile, dans le plan x = -.80, centrée sous l'araignée. Rayons et cadre dorés, spirale rose et ses gouttes de colle.
inline void toile(Araignee &S, F t, F gouttes, F rayons = 1, F dy = 0) {
  const V C(-.80f, -.55f + dy, 0); const int N = 28; auto ang = [](int i) { i = (i % N + N) % N; return TAU * (i + .35f * (h1(i, 1, 61) - .5f)) / N; }; auto Rm = [](F a) { return 6.1f + .7f * cosf(4 * a + .6f) + .4f * sinf(3 * a); }; auto P = [&](F r, F a) { F so = .05f * sinf(t * 1.1f) * (1 - powf(min(r / 6.5f, 1.f), 2.f)) + .02f * sinf(t * 1.7f + a * 2) * sst(0, 3, r) * sst(6.5f, 4, r); return C + V(so, r * cosf(a), r * sinf(a)); };
  for (int i = 0; i < N; i++) { F a = ang(i); for (int j = 0; j < 8; j++) S.fil(P(Rm(a) * j / 8.f, a), P(Rm(a) * (j + 1) / 8.f, a), .013f, 1.f + .5f * rayons); if (i % 4 == 0) { F b = ang(i + 4); V p = P(Rm(a), a), q = P(Rm(b), b); for (int j = 0; j < 4; j++) { V u = mix(p, q, j / 4.f), v = mix(p, q, (j + 1) / 4.f); S.fil(u, v, .018f, 1.f + .5f * rayons); } if (i) S.fil(P(Rm(a), a), P(Rm(a) * 2.f, a), .018f, 1); } }
  for (int k = 0; k < 5 * N; k++) { F r = .16f + .11f * k / N; int i = k % N; S.fil(P(r, ang(i)), P(r + .11f / N, ang(i + 1) + (i == N - 1 ? TAU : 0)), .009f, 1); }
  int g = 0; for (int k = 0; k < 25 * N; k++) { F r = 1.25f + .165f * k / N; int i = k % N; F a = ang(i), b = ang(i + 1) + (i == N - 1 ? TAU : 0); if (r > .90f * min(Rm(a), Rm(b)) ) continue; V p = P(r, a), q = P(r + .165f / N, b); q = q; V m = mix(p, q, .5f) - norm(V(0, cosf((a + b) / 2), sinf((a + b) / 2))) * (.035f * r * .5f); S.tube(p, m, .0075f, M_COLLE); S.tube(m, q, .0075f, M_COLLE); if (gouttes > 0) { F L = len(q - p); int n = max(1, (int)(L / .115f)); for (int j = 0; j < n; j++, g++) { F u = (j + .5f) / n; V c = u < .5f ? mix(p, m, u * 2) : mix(m, q, u * 2 - 1); S.boule(c, (.019f + .007f * h1(g, 1, 62)) * gouttes, M_GOUTTE); } } }
}
struct SoieFilm : Film {
  void prepare() override { Araignee::prepare(); }
  std::vector<Coupe> coupes() override { using namespace voix; return {{0, 0}, {n03 - .3f, .5f}, {n05 - .3f, .5f}, {n07 - .3f, .5f}, {n09 - .3f, .5f}, {n11 - .3f, .4f}, {n12 - .3f, .5f}}; }
  Cam cam(int k, F t) override {
    using namespace voix; switch (k) {
      case 0: return camKeys({{0, V(-.1f, .10f, 0), 14.2f, 8, 58, -.12f}, {n01f, V(-.1f, .10f, 0), 13.2f, 7, 50, -.12f}, {n02 + 2.0f, V(-.1f, .3f, 0), 9.6f, 6, 30, -.03f}, {n02 + 3.6f, V(-.32f, 1.66f, .05f), 3.6f, 30, 14, -.02f}, {n03, V(-.36f, 1.80f, .05f), 2.2f, 26, 2, -.02f}}, t, .0025f);
      case 1: return camKeys({{n03 - .6f, V(-.05f, .2f, 0), 9.6f, 5, 26, -.03f}, {n03 + 1.6f, V(-.02f, .45f, 0), 7.0f, 4, 10, -.03f}, {n03f, V(0, .6f, 0), 5.7f, 3, 4, -.03f}, {n04 + 3.f, V(.0f, .62f, 0), 5.2f, 3, -4, -.03f}, {n05, V(-.05f, .85f, 0), 4.5f, 3, -8, -.03f}}, t, .002f);
      case 2: return camKeys({{n05 - .6f, V(0, 3.0f, 0), 9.2f, 4, 12, -.02f}, {n05f, V(0, 1.0f, 0), 8.8f, 3, 4, -.02f}, {n06 + 1.6f, V(0, -.9f, 0), 7.6f, 2, -3, -.02f}, {n07, V(0, -3.0f, 0), 6.6f, 2, -8, -.02f}}, t, .002f);
      case 3: return camKeys({{n07 - .6f, V(0, .2f, 0), 12.5f, 4, 20, -.02f}, {n07 + 3.f, V(0, .2f, 0), 9.0f, 3, 8, -.02f}, {n08, V(0, .1f, 0), 8.6f, 3, 0, -.02f}, {n09, V(0, 0, 0), 9.4f, 3, -12, -.02f}}, t, .003f);
      case 4: return camKeys({{n09 - .6f, V(0, .5f, 0), 9.8f, 18, 16, -.02f}, {n09f, V(0, .85f, 0), 7.6f, 14, 6, -.02f}, {n10 + 1.2f, V(.15f, 1.6f, 0), 9.4f, 10, 0, -.02f}, {n10f + .3f, V(.2f, 1.9f, 0), 9.8f, 8, -8, -.02f}}, t, .003f);
      case 5: return camKeys({{n11 - .5f, V(0, .3f, 0), 12.6f, 5, 12, -.02f}, {n11 + 3.4f, V(0, .0f, 0), 12.6f, 4, 4, -.02f}, {n12, V(0, -.1f, 0), 12.2f, 4, -6, -.02f}}, t, .002f);
      default: return camKeys({{n12 - .5f, V(-.8f, 1.8f, 1.2f), 7.0f, 4, 74, -.02f}, {n12 + 2.0f, V(-.8f, 2.0f, 1.5f), 5.2f, 5, 68, -.02f}, {n12f, V(-.8f, 2.1f, 1.6f), 4.2f, 5, 64, -.02f}, {n13 + 2.6f, V(-.4f, -.1f, 0), 15.5f, 5, 76, -.03f}, {EDIT, V(-.4f, -.1f, 0), 15.0f, 5, 66, -.03f}}, t, .0022f); } }
  void plan(int k, F t, Layer &l) override {
    using namespace voix; auto an = [&](const char *n, V p) { l.an.push_back({n, p}); }; l.bg = .75f;
    if (k == 0 || k == 6) { auto s = std::make_unique<Araignee>(); F q = clampf((n01f + .15f - t) / (n01f + .15f)), dy = k ? 0 : -4.6f * q * q * (1.4f - .4f * q); s->chute = k ? 0 : sst(0, .30f, q); s->setup(t, false); toile(*s, t, k == 6 ? 1.f : .0f, k == 6 ? 1 - R01(t, n12 + 2.0f, n12 + 2.8f) : 0, dy);
      { V a = FIL, b = mix(V(-.80f, 3.2f, .1f), V(-.42f, 6.5f, .02f), s->chute); for (int i = 0; i < 20; i++) { F u = i / 20.f; s->fil(mix(a, b, u), mix(a, b, u + .05f), .016f, 1.4f + 1.6f * s->chute * powf(.5f + .5f * sinf(TAU * (u * 2.f - t * 1.6f)), 6.f)); } } s->B.build(); lumieres(*s, 1.7f, k == 6 ? 1.15f : 1.05f); an("filieres", V(-.36f, 1.74f, .06f)); { F a = TAU * (2 + .35f * (h1(2, 1, 61) - .5f)) / 28; an("rayon", V(-.80f, -.55f + 3.1f * cosf(a), 3.1f * sinf(a))); } an("spirale", V(-.80f, 2.05f, 1.95f)); l.s = std::move(s); l.bgt = V(.35f, .55f, .9f) * .03f; return; }
    if (k == 1) { auto s = std::make_unique<Araignee>(); s->zc = mix(1.2f, 0.f, eio(seg01(t, n03 - .45f, n03 + .9f))); if (s->zc > 1.15f) s->zc = 9; s->glandes = R01(t, n04 + .1f, n04 + .9f); s->flux = R01(t, n04 + 3.4f, n04 + 4.4f); s->setup(t, true); s->fil(FIL, V(-.80f, 4.2f, .1f), .014f, 1.4f); s->B.build(); lumieres(*s, 1.6f, 1.05f); s->light(quad(V(.4f, .9f, 5.5f), V(0, .5f, 0), 1.6f, 1.6f, V(1.f, .93f, .85f) * 9)); an("sac", V(-.36f, .42f, -.05f)); an("glandes", V(.55f, .50f, -.15f)); an("conduit", V(.40f, 1.08f, -.15f)); l.s = std::move(s); return; }
    if (k == 2) { auto s = std::make_unique<Conduit>(); s->setup(t, R01(t, n06 + .2f, n06 + 1.f)); lumieres(*s, 2.2f, 1.f); s->light(quad(V(.5f, -1.f, 8.f), V(0, -1.f, 0), 2.4f, 5.f, V(1.f, .94f, .86f) * 5)); an("prot", V(.35f, 2.6f, .1f)); { F ya = mix(.3f, -1.5f, seg01(t, n06 + .8f, n06f)); an("acide", V(-Conduit::R(ya) * .75f + Conduit::axe(ya), ya, .1f)); } an("aligne", V(.1f, -3.4f, .05f)); l.s = std::move(s); return; }
    if (k == 3) { auto s = std::make_unique<Fibre>(); F et = 1 + .30f * (.5f - .5f * cosf(PI * clampf((t - n08 - 1.3f) / 1.2f, 0, 9))) * (t > n08 + 1.3f); s->gC = R01(t, n07 + 1.f, n07 + 1.8f) * (1 - R01(t, n08 - .3f, n08 + .4f)); s->gR = R01(t, n08, n08 + .7f); s->setup(t, et); lumieres(*s, 2.0f, 1.f); an("cristal", V(.2f, .85f * et, .5f)); an("ressort", V(-.95f, (.1f + .92f) * et, .35f)); l.s = std::move(s); return; }
    if (k == 4) { auto s = std::make_unique<Buses>(); F ti = eio(seg01(t, n10 + .6f, n10f)); s->setupB(t, ti); lumieres(*s, 2.0f, 1.05f); an("bec", V(-.30f, .98f, .30f)); an("patte", V(.62f + .3f * ti, 2.50f + 1.22f * ti, .3f)); an("fil", V(.02f + .05f * ti, 2.1f, .03f)); l.s = std::move(s); return; }
    auto s = std::make_unique<Banc>(); s->setup(t, n11 + 2.4f, n11 + 6.55f); lumieres(*s, 2.2f, 1.f); an("soie", s->hS); an("acier", V(s->hA.x, 1.75f, 0)); l.s = std::move(s); }
  CarteFin fin() override { CarteFin c; for (int k = 0; k < 2; k++) { auto g = std::make_unique<Araignee>(); g->demi = true; if (k) g->zmin = .03f; else g->zc = -.03f; c.moitie[k] = std::move(g); } c.ecart = 2.3f; c.haut = 1.0f; c.zoom = .72f; c.dy = -.35f;
    c.tranche = [](V q, V &col, F &th) -> F { q.z = -.27f; F s = Araignee::abdo(q); if (s < 0) { Mat m; Araignee::lame(q, m); col = m.alb; th = .75f; } return s; }; return c; }
};
Film *creerFilm() { return new SoieFilm; }
