// Thin Section No. 010 : ce qui fait éclater le pop-corn. Un grain de maïs coupé en deux, chauffé : l'eau devient vapeur, la pression monte, la coque cède, l'amidon gonfle en mousse, le grain saute.
// 1 unité ≈ 2,6 mm (le grain fait environ 2,4 unités de haut). Pointe du grain vers le bas. Repères de temps : voix::n05 (début de la phrase), voix::n05f (sa fin), EDIT.
#pragma once
#include "scene_sdf.h"
const F PANY = -1.21f;                                   // dessus de la poêle

inline F tear(V p) { F s = .52f + .48f * sst(-1.2f, .25f, p.y); return (len(V(p.x / (.93f * s), p.y / 1.18f, p.z / (.70f * s))) - 1) * .36f; }     // le grain : une goutte, pointe en bas
inline F ellD(V p, V c, V r) { V q = (p - c) / r; return (len(q) - 1) * min(r.x, min(r.y, r.z)); }
const V GERM_C(0, -.74f, 0), GERM_R(.24f, .34f, .28f), SOFT_C(0, -.12f, 0), SOFT_R(.40f, .62f, .32f);
const int NB = 8;
const F BL[NB][4] = {{0, 1.1f, 0, 1.05f}, {-.95f, .75f, .2f, .8f}, {.95f, .8f, -.1f, .85f}, {.1f, 1.9f, .3f, .75f}, {-.55f, 1.55f, -.6f, .7f}, {.6f, 1.6f, .55f, .7f}, {0, .5f, .7f, .65f}, {0, .6f, -.6f, .65f}};

struct Popcorn : SdfScene {
  F bulge = 0, gel = 0, heat = 0, crack = 0, open = 0, g = 0, leg = 0;   // pression (gonflement de la coque), amidon en gel, chaleur de la poêle, fêlure, coque ouverte, mousse (0 à 1), jambe d'amidon
  V P = V(0); F ang = 0, S = 1;                                          // place, bascule (autour de z), échelle
  bool hook = false, pan = true; enum { PAN, WATER, STEAM, PUFF };
  Popcorn() { lo = V(-3.2f, -1.25f, -2.6f); hi = V(3.2f, 4.6f, 2.6f); pas = .8f; }
  V loc(V p) const { V r = (p - P) / S; F c = cosf(-ang), s = sinf(-ang); return V(r.x * c - r.y * s, r.x * s + r.y * c, r.z); }
  F kern(V q) const { F k = 1 + .035f * bulge; F d = tear(q / k) * k; if (crack > 0) d += .05f * crack * gauss(q.x / .035f) * sst(.75f, 1.05f, q.y); return d; }
  F hull(V q) const { F d = kern(q); d = max(d, -(d + .045f)); if (open > 0) { F yt = mix(1.4f, -.15f, open) + .12f * vnoise(V(atan2f(q.z, q.x) * 3, 1.3f, 0)); d = max(d, (q.y - yt) * .8f); } return d; }
  F flake(V q) const { F d = 9; for (int i = 0; i < NB; i++) { V c = mix(V(0, .1f, 0), V(BL[i][0], BL[i][1], BL[i][2]) * 1.5f, g); F r = BL[i][3] * 1.5f * mix(.25f, 1.f, g); d = i ? smin(d, len(q - c) - r, .45f) : len(q - c) - r; } return d + .10f * g * fbm(q * 2.3f, 3); }
  F legD(V q) const { if (leg <= 0) return 9; V a(1.05f, .25f, 0), dir = norm(V(.42f, -1, 0)); F L = 1.75f * leg; V b = a + dir * L; V pa = q - a; F u = clampf(dot(pa, dir) / max(L, 1e-3f)); return len(pa - dir * (u * L)) - (.42f - .14f * u) + .04f * fbm(q * 3.f, 2); }
  F foam(V q) const { return smin(mix(kern(q) + .045f, flake(q), sst(0, .3f, g)), legD(q), .25f); }
  F one(V q) const { if (g <= 0) return kern(q); return min(hull(q), foam(q)); }
  F forme(V p) override {
    if (!hook) return one(loc(p)) * S;
    static const F K[7][3] = {{0, 0, .3f}, {-1.9f, -1.3f, 1.2f}, {1.8f, -1.0f, 2.4f}, {-1.4f, 1.7f, 4.1f}, {1.6f, 1.6f, .9f}, {-3.3f, .4f, 5.3f}, {3.4f, .3f, 3.3f}};      // grains couchés dans la poêle : x, z, angle
    F d = 9; for (auto &k : K) { V r = p - V(k[0], PANY + .66f, k[1]); F c = cosf(k[2]), s = sinf(k[2]); V u(r.x * c - r.z * s, r.x * s + r.z * c, r.y); d = min(d, tear(V(u.x, u.y, u.z))); } return d; }
  V hookLoc(V p) const { static const F K[7][3] = {{0, 0, .3f}, {-1.9f, -1.3f, 1.2f}, {1.8f, -1.0f, 2.4f}, {-1.4f, 1.7f, 4.1f}, {1.6f, 1.6f, .9f}, {-3.3f, .4f, 5.3f}, {3.4f, .3f, 3.3f}}; F b = 9; V o; for (auto &k : K) { V r = p - V(k[0], PANY + .66f, k[1]); F c = cosf(k[2]), s = sinf(k[2]); V u(r.x * c - r.z * s, r.x * s + r.z * c, r.y); F d = tear(u); if (d < b) b = d, o = u; } return o; }
  static void skin(V q, Mat &m) { m.kind = SSS; m.mfp = .025f; m.alb = mix(hex(0xC9821C), hex(0xF0B53A), clampf(.55f + .7f * fbm(q * 2.6f, 3))) * (.93f + .1f * vnoise(q * 14.f)); m.rough = .2f; m.f0 = .05f; }
  void foamMat(V q, int face, Mat &m) const {
    m.kind = SSS; m.mfp = .06f; m.rough = .55f; m.f0 = .03f; F id; V wq = q * 6.f + V(fbm(q * 1.7f, 2), fbm(q * 1.7f + V(5), 2), 0) * 1.2f; F w = worley(V(wq.x, wq.y, face == COUPE ? 0.3f : wq.z), id);
    if (face == COUPE) { F wall = sst(.13f, .03f, w); m.alb = mix(hex(0xCDB894) * (.78f + .22f * id), hex(0xFBF5E6), wall); m.mfp = mix(.02f, .05f, wall); return; }
    m.alb = mix(hex(0xF4ECD8), hex(0xFFFBF0), clampf(.5f + fbm(q * 4.f, 3))) * (.92f + .08f * id); }
  void matiere(V p, int face, V n, Mat &m) override {
    V q = hook ? hookLoc(p) : loc(p);
    if (hook || g <= 0) {
      if (face != COUPE) { skin(q, m); m.nb = bumpN(n, q, 6, .05f, 2); return; }
      F d = kern(q), dg = ellD(q, GERM_C, GERM_R), ds = ellD(q, SOFT_C, SOFT_R) + .02f * fbm(q * 9.f, 2); m.rough = .45f; m.f0 = .04f; m.kind = SSS; m.mfp = .03f;
      if (d > -.045f) { m.alb = hex(0xB8741C) * (.9f + .15f * fbm(q * 20.f, 2)); m.mfp = .02f; m.rough = .25f; }
      else if (dg < 0) { m.alb = mix(hex(0xE6D49A), hex(0xD9C27E), clampf(.5f + fbm(q * 12.f, 3))); m.rough = .5f; }
      else if (ds < 0) { m.alb = mix(hex(0xF4EEE0), hex(0xFFFDF6), clampf(.5f + fbm(q * 16.f, 3))); m.alb = mix(m.alb, hex(0xF0D58E), .75f * gel); m.rough = mix(.6f, .12f, gel); m.f0 = mix(.03f, .07f, gel); m.mfp = mix(.02f, .08f, gel); }
      else { m.alb = mix(hex(0xE7A93A), hex(0xF2C460), clampf(.5f + fbm(q * 7.f, 3))); m.rough = .3f; m.mfp = .05f; }
      F e = min(fabsf(d + .045f), min(fabsf(dg), fabsf(ds)));  m.alb = m.alb * (.78f + .22f * sst(.004f, .016f, e)); return; }      // un trait plus sombre entre les régions
    F h = hull(q), f = foam(q);
    if (h < f) { if (face == COUPE) { m.kind = SSS; m.alb = hex(0xB8741C); m.mfp = .02f; m.rough = .25f; return; } skin(q, m); m.nb = bumpN(n, q, 6, .05f, 2); return; }
    foamMat(q, face, m); if (face != COUPE) m.nb = bumpN(n, q, 5, .18f, 3);
  }
  void objet(const Prim &o, V p, V n, Mat &m) override {
    if (o.mat == PAN) { F r = len(V(p.x, 0, p.z)); m.kind = DIFF; m.alb = hex(0x2C2D31) * (.85f + .2f * vnoise(p * 3.f)); m.rough = .32f; m.f0 = .35f; m.emis = mix(hex(0xFF7A1E), hex(0xFF3B0A), sst(0, 3, r)) * (heat * 1.1f * expf(-r * r / 4.f)) * (n.y > .5f ? 1.f : 0.f); return; }
    if (o.mat == WATER) { m.kind = DIFF; m.alb = hex(0x7CC6F2); m.emis = hex(0x5FB8F0) * .35f; m.rough = .08f; m.f0 = .08f; return; }
    if (o.mat == STEAM) { m.kind = DIFF; m.alb = V(.92f, .95f, 1.f); m.emis = V(.85f, .9f, 1.f) * .3f; m.rough = .45f; m.f0 = .04f; return; }
    m.kind = GEL; m.alb = V(.95f); m.tr = .32f * o.k; m.nb = n;
  }
  void addPan() { if (!pan) return; Shape b; for (int k = 0; k < 3; k++) for (int s = -1; s < 2; s += 2) { V nn(0); nn[k] = (F)s; b.n.push_back(nn); b.d.push_back(1); } b.rad = 1.75f; B.S.push_back(b); Prim q; q.type = POLY; q.shape = (int)B.S.size() - 1; q.sc = V(16, .1f, 16); q.c = V(0, PANY - .1f, 0); q.mat = PAN; B.P.push_back(q); }
  void sph(V c, F r, int mat, F k = 1) { if (r < 2e-3f) return; Prim q; q.c = c; q.r = r; q.mat = mat; q.k = k; B.P.push_back(q); }
};

// les gouttes d'eau, puis la vapeur, sur la face coupée (z = 0) : modèle simplifié, l'eau est en réalité répartie dans l'amidon
inline void drops(Popcorn &S, F t) {
  F in = R01(t, voix::n04 + .3f, voix::n04 + 1.6f), st = R01(t, voix::n05 + 1.2f, voix::n05 + 3.0f), grow = R01(t, voix::n06, voix::n07f), gone = R01(t, voix::n09f - .6f, voix::n10 + .3f);
  for (int i = 0; i < 64; i++) {
    F a = TAU * h1(i, 1, 51), rr = sqrtf(h1(i, 2, 51)) * .86f; V c = SOFT_C + V(cosf(a) * rr * SOFT_R.x, sinf(a) * rr * SOFT_R.y, 0); if (ellD(c, GERM_C, GERM_R) < .05f) continue;
    bool late = i >= 34; F r0 = .028f + .012f * h1(i, 3, 51), r = late ? r0 * st * (1 + .9f * grow) : r0 * (in * (1 - st) + st * (1.4f + 1.3f * grow * (.6f + .8f * h1(i, 4, 51))));
    r *= 1 - gone; if (r < .004f) continue; c.z = -r * .45f; S.sph(c, r, st > .5f ? Popcorn::STEAM : Popcorn::WATER); }
}
// la vapeur qui s'échappe de la mousse : voiles qui montent et s'effacent (modèle simplifié)
inline void puffs(Popcorn &S, F t, F t0) {
  for (int i = 0; i < 46; i++) { F s = t0 + 2.6f * h1(i, 3, 52), u = seg01(t, s, s + 1.3f); if (u <= 0 || u >= 1) continue; F a = TAU * h1(i, 1, 52), rr = 1.3f * sqrtf(h1(i, 2, 52)); V c(cosf(a) * rr, 3.3f + .5f * (1 - rr / 1.3f) + 2.4f * eout(u), sinf(a) * rr * .8f); c.x += .25f * sinf(u * 5 + i); S.sph(c * S.S + S.P, (.06f + .1f * h1(i, 4, 52)) * (1 - .6f * u) * sst(0, .1f, u) * S.S, Popcorn::STEAM); }
}

struct MonFilm : Film {
  std::vector<Coupe> coupes() override { return {{0, 0}, {voix::n02 - .3f, .5f}, {voix::n12 - .35f, .45f}, {voix::n14 - .3f, .5f}}; }
  Cam cam(int k, F t) override {
    using namespace voix;
    if (k == 0) return camKeys({{0, V(0, PANY + .4f, .2f), 21.f, 38, 18, -.04f}, {n02, V(0, PANY + .5f, 0), 16.5f, 30, 6, -.04f}}, t, .004f);
    if (k == 1) return camKeys({{n02 - .6f, V(0, .1f, 0), 12.5f, 14, 38, -.03f}, {n02 + 1.8f, V(0, 0, 0), 11.f, 8, 20, -.03f}, {n03, V(0, -.05f, 0), 10.6f, 4, 6, -.03f}, {n04, V(0, -.08f, 0), 10.2f, 3, 2, -.03f}, {n04 + 2.2f, V(0, -.05f, 0), 7.6f, 3, 0, -.03f},
                               {n05, V(0, -.25f, 0), 10.f, 7, -4, -.03f}, {n06, V(0, .1f, 0), 9.f, 4, 2, -.03f}, {n07, V(0, .05f, 0), 8.6f, 3, 4, -.03f}, {n08, V(0, 0, 0), 8.4f, 3, 0, -.03f}, {n09, V(0, .15f, 0), 9.8f, 5, -6, -.03f}, {n09f - .2f, V(0, .25f, 0), 10.6f, 6, -8, -.03f},
                               {n10 + 1.f, V(0, 1.3f, 0), 26.f, 8, -9, -.03f}, {n10 + 3.f, V(0, 1.5f, 0), 28.f, 8, -4, -.03f}, {n11, V(0, 2.3f, 0), 30.f, 8, 4, -.03f}, {n12, V(0, 2.4f, 0), 30.5f, 8, 8, -.03f}}, t, .003f);
    if (k == 2) return camKeys({{n12 - .6f, V(0, 1.6f, 0), 29.f, 9, 28, -.03f}, {n12f, V(-.4f, 2.6f, 0), 32.f, 10, 18, -.03f}, {n13f, V(-.6f, 1.8f, 0), 30.f, 14, 4, -.03f}}, t, .003f);
    return camKeys({{n14 - .6f, V(0, 1.6f, 0), 29.f, 8, 34, -.03f}, {n14 + 2.4f, V(0, 1.5f, 0), 27.f, 6, 8, -.03f}, {EDIT, V(0, 1.4f, 0), 25.5f, 5, 0, -.03f}}, t, .003f);
  }
  void plan(int k, F t, Layer &l) override {
    using namespace voix;
    auto s = std::make_unique<Popcorn>(); Popcorn &S = *s;
    if (k == 0) { S.hook = true; S.lo = V(-4.5f, PANY - .01f, -3.f); S.hi = V(4.5f, PANY + 1.5f, 3.f); S.heat = .12f; studio(S, 1.8f); S.addPan(); }
    if (k == 1) {
      S.zc = mix(1.4f, 0.f, eio(seg01(t, n02 + .7f, n02 + 1.9f))); S.heat = R01(t, n05 + .1f, n05 + 2.4f) * (.75f + .25f * R01(t, n09, n10)); S.bulge = R01(t, n06 + 1.f, n07f); S.gel = R01(t, n08 + .3f, n08f); S.crack = R01(t, n09 + 2.4f, n09 + 3.6f); S.open = R01(t, n09f - .1f, n10 + .4f); S.g = eout(seg01(t, n09f + .1f, n10 + 2.0f));
      studio(S, 1.3f, 1.f); S.addPan(); drops(S, t); if (t > n11 - .3f) puffs(S, t, n11 - .2f);
      if (t < n04) { l.an.push_back({"pericarp", V(-.90f, .22f, 0)}); l.an.push_back({"germ", V(.08f, -.78f, 0)}); l.an.push_back({"starch", V(-.5f, .5f, 0)}); }
      l.an.push_back({"water", V(.06f, .02f, 0)}); l.an.push_back({"steam", V(-.15f, -.05f, 0)}); l.an.push_back({"gel", V(.12f, .35f, 0)}); l.an.push_back({"foam", V(.9f, 2.2f, 0)}); l.an.push_back({"puff", V(-.3f, 4.6f, 0)});
    }
    if (k == 2) {
      S.g = 1; S.open = 1; S.leg = eout(seg01(t, n12 + .2f, n12 + 1.0f)); F u = seg01(t, n12 + .9f, n12f + .3f); S.P = V(-.9f * u, 6.f * u * (1 - u), 0); S.ang = TAU * eio(u);
      S.lo = V(-5, PANY - .01f, -3.f); S.hi = V(5, 9, 3.f); studio(S, 2.2f); S.heat = .6f; S.addPan();
      F c = cosf(S.ang), sn = sinf(S.ang); V tip = V(1.05f, .25f, 0) + norm(V(.42f, -1, 0)) * 1.75f * S.leg; l.an.push_back({"leg", S.P + V(tip.x * c - tip.y * sn, tip.x * sn + tip.y * c, 0)});
    }
    if (k == 3) { S.g = 1; S.open = 1; S.zc = mix(4.f, 0.f, eio(seg01(t, n14 + .6f, n14 + 2.2f))); studio(S, 2.f); S.heat = .3f; S.addPan(); l.an.push_back({"foam2", V(.4f, 1.3f, 0)}); }
    S.B.build(); l.s = std::move(s);
  }
  CarteFin fin() override {      // deux moitiés du pop-corn éclaté, et sa lame mince : la mousse d'amidon
    CarteFin c; for (int k = 0; k < 2; k++) { auto g = std::make_unique<Popcorn>(); g->g = 1; g->open = 1; g->pan = false; g->S = .5f; g->P = V(0, -.75f, 0); g->lo = V(-1.5f, -1.2f, -1.2f); g->hi = V(1.5f, 1.6f, 1.2f); if (k) g->zmin = .03f; else g->zc = -.03f; g->B.build(); c.moitie[k] = std::move(g); }
    c.ecart = 2.2f; c.haut = .6f; c.zoom = .42f; c.dy = -1.4f;
    c.tranche = [](V q, V &col, F &th) -> F { static Popcorn g = [] { Popcorn p; p.g = 1; p.open = 1; return p; }(); V p(q.x, q.y, 0); F s = g.one(p); if (s < 0) { Mat m; g.matiere(p, SdfScene::COUPE, V(0, 0, 1), m); col = m.alb; th = g.hull(p) < g.foam(p) ? .3f : lum(m.alb) > .6f ? .45f : .9f; } return s; };
    return c; }
};
Film *creerFilm() { return new MonFilm; }
