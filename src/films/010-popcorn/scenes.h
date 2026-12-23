// Thin Section No. 010 : ce qui fait éclater le pop-corn. Un grain de maïs coupé en deux, chauffé dans une poêle huilée : l'eau devient vapeur, la pression monte, la coque cède, l'amidon gonfle en mousse, le grain saute.
// 1 unité ≈ 2,6 mm (le grain fait environ 2,4 unités de haut). Pointe du grain vers le bas. Repères de temps : voix::n05 (début de la phrase), voix::n05f (sa fin), EDIT.
// Tout ce qui est lourd (grain, fleur de pop-corn à plusieurs stades, alvéoles de la mousse) est calculé une fois dans des grilles : voir Mais::prepare().
#pragma once
#include "scene_sdf.h"
#include "maillage.h"
const F PANY = -1.21f, PANR = 21.f, PANH = 4.2f;            // dessus de la poêle, rayon et hauteur du bord

namespace mais {
inline F ellD(V p, V c, V r) { V q = (p - c) / r; F k = len(q), k2 = len(q / r); return k2 > 1e-6f ? k * (k - 1) / k2 : -min(r.x, min(r.y, r.z)); }
inline F courbeTab(F y, const F (*T)[2], int n) { if (y <= T[0][0]) return T[0][1]; for (int i = 1; i < n; i++) if (y <= T[i][0]) { F u = (y - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); auto P = [&](int k) { return T[min(n - 1, max(0, k))][1]; }; F a = P(i - 2), b = P(i - 1), c = P(i), d = P(i + 1); return .5f * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); } return T[n - 1][1]; }
// le grain entier : dôme arrondi, flancs qui se resserrent, petit bout pâle et fibreux ; un peu plus plat du côté du germe (x < 0)
inline F grainF(V p) {
  static const F X[][2] = {{-1.2f, .12f}, {-1.12f, .20f}, {-1.0f, .25f}, {-.86f, .34f}, {-.6f, .52f}, {-.2f, .69f}, {.2f, .76f}, {.55f, .72f}, {.85f, .56f}, {1.03f, .34f}, {1.13f, .0f}}, Z[][2] = {{-1.2f, .13f}, {-1.12f, .21f}, {-1.0f, .27f}, {-.86f, .40f}, {-.6f, .64f}, {-.2f, .86f}, {.2f, .95f}, {.55f, .90f}, {.85f, .69f}, {1.03f, .42f}, {1.13f, .0f}};
  F h = clampf((p.y - .22f) / .91f), do_ = sqrtf(max(1e-3f, 1 - h * h)), a = p.y > .22f ? .76f * do_ : max(courbeTab(p.y, X, 11), .02f), b = p.y > .22f ? .95f * do_ : max(courbeTab(p.y, Z, 11), .02f), x = p.x < 0 ? p.x / .93f : p.x; F d = (len(V(x / a, p.z / b, 0)) - 1) * min(a, b) * .8f; F v = max(p.y - 1.12f, -1.2f - p.y); d = smax(d, v, .06f);
  if (p.x < 0) d += .05f * gauss(p.z / .36f) * gauss((p.y + .42f) / .42f);      // le creux au-dessus du germe
  F a2 = atan2f(p.z, p.x); return d + .004f * sinf(a2 * 21 + 3 * vnoise(p * 2.f)) * sst(1.f, -.6f, p.y) + .010f * fbm(p * 2.2f, 2); }
struct Boule { V c0, c; F r, t; };      // un lobe : d'où il part (dans le grain), où il arrive, son rayon, son retard
inline std::vector<Boule> &lobes() { static std::vector<Boule> L; if (L.empty()) {
  static const F A[][4] = {{0, 1.05f, 0, 1.18f}, {-1.75f, 1.05f, .25f, 1.12f}, {1.7f, .85f, -.2f, 1.15f}, {.15f, 2.55f, .35f, 1.08f}, {-1.15f, 2.2f, -.85f, .98f}, {1.25f, 2.05f, .85f, .95f}, {-.35f, 1.0f, 1.65f, 1.02f}, {.35f, .95f, -1.65f, 1.02f}, {-1.55f, .05f, -.95f, .72f}, {1.35f, .0f, .95f, .70f}}; int s = 0;
  for (auto &q : A) { V c(q[0], q[1], q[2]); F R = q[3]; int k0 = s++; F t0 = k0 ? .05f + .30f * h1(k0, 1, 71) : 0; V o(c.x * .10f, .25f + .16f * (c.y - 1), c.z * .10f); L.push_back({o, c, R, t0}); V dehors = norm(c - V(0, .7f, 0)); if (k0 == 0) dehors = V(0, 1, 0);
    int n = 9; for (int i = 0; i < n; i++) { F z = 1 - 1.55f * (i + .5f) / n, a = i * 2.39996f + 6.28f * h1(k0, 2, 71), r = sqrtf(max(0.f, 1 - z * z)); V t, b; basis(dehors, t, b); V d = dehors * z + t * (r * cosf(a)) + b * (r * sinf(a)); F rr = R * (.38f + .20f * h1(k0, i, 72)); V c2 = c + d * (R * .80f); F t2 = min(.62f, t0 + .10f + .20f * h1(k0, i, 73)); L.push_back({o, c2, rr, t2});
      for (int j = 0; j < 4; j++) { V e = norm(V(h1(k0, i, 80 + j) - .5f, h1(k0, i, 90 + j) - .5f, h1(k0, i, 100 + j) - .5f) + d * .55f); L.push_back({o, c2 + e * (rr * .82f), rr * (.36f + .22f * h1(k0, i, 110 + j)), min(.72f, t2 + .08f)}); } } } } return L; }
// la fleur au stade g (0 : dans le grain, 1 : ouverte)
inline F fleurF(V p, F g) { F d = 1e9; for (auto &b : lobes()) { F u = clampf((g - b.t) / (1 - b.t)), e = eout(u); V c = mix(b.c0, b.c, e); F r = b.r * mix(.16f, 1.f, e), q = len(p - c) - r; if (q < d + .13f) d = smin(d, q, .02f + .11f * b.r * e); } return d + .035f * g * fbm(p * 2.6f + V(3), 3); }
const int NG = 9; const F GS[NG] = {0, .07f, .15f, .25f, .37f, .5f, .65f, .82f, 1.f};
struct Mais_ { Grid grain, fleur[NG], alv; Plat germe, axe, farine; bool pret = false;
  static Plat plat(std::vector<F> pts) { Plat q; int n = pts.size() / 2; for (int i = 0; i < n; i++) for (int k = 0; k < 8; k++) { F u = k / 8.f; for (int c = 0; c < 2; c++) { auto P = [&](int j) { return pts[2 * (((j % n) + n) % n) + c]; }; F a = P(i - 1), b = P(i), d = P(i + 1), e = P(i + 2); q.P.push_back(.5f * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u)); } } q.grille(.008f, .15f); return q; }
  void prepare() { if (pret) return; pret = true;
    germe = plat({-.06f, -1.03f, -.24f, -.88f, -.42f, -.62f, -.535f, -.30f, -.575f, .02f, -.50f, .25f, -.36f, .20f, -.21f, -.02f, -.10f, -.34f, -.02f, -.70f, .03f, -.94f}); axe = plat({-.20f, -.80f, -.31f, -.66f, -.42f, -.38f, -.455f, -.08f, -.41f, .06f, -.35f, -.02f, -.315f, -.30f, -.25f, -.54f, -.17f, -.72f}); farine = plat({.02f, -.62f, .02f, -.28f, -.08f, .02f, -.12f, .30f, -.03f, .54f, .14f, .60f, .30f, .47f, .37f, .20f, .35f, -.12f, .25f, -.42f, .13f, -.66f});
    if (LITE) return;
    grain.build(V(-.95f, -1.32f, -1.12f), V(.95f, 1.28f, 1.12f), .02f, [](V p) { return grainF(p); });
    for (int i = 0; i < NG; i++) { F R = mix(1.4f, 3.7f, GS[i]); fleur[i].build(V(-R, -1.35f, -R), V(R, mix(1.7f, 4.6f, GS[i]), R), .055f, [i](V p) { return fleurF(p, GS[i]); }); }
    alv.build(V(-3.8f, -1.4f, -.36f), V(3.8f, 4.7f, .06f), .0155f, [](V p) { return alvF(p); }); }
  static F alvF(V p) {      // les alvéoles : bulles serrées aux parois fines, plus grosses vers le cœur
    V w = p + V(vnoise(p * 1.3f), vnoise(p * 1.3f + V(7)), vnoise(p * 1.3f + V(13))) * .22f; F gros = sst(2.1f, .3f, len(p - V(0, 1.3f, 0))), id, id2; F a = worley(w * 3.1f, id), b = worley(w * 6.4f + V(31), id2); F d1 = (.085f - a) / 3.1f * .8f, d2 = (.11f - b) / 6.4f * .8f; return smax(mix(d2, d1, sst(.25f, .6f, gros)), -.075f, .05f); }      // négatif : dans le vide d'une bulle
  F fl(V q, F g) const { int i = 0; while (i + 2 < NG && g > GS[i + 1]) i++; F u = clampf((g - GS[i]) / (GS[i + 1] - GS[i])); F a = fleur[i](q), b = fleur[i + 1](q); return mix(a, b, u); }
};
inline Mais_ &M() { static Mais_ m; return m; }
}

struct Popcorn : SdfScene {
  F bulge = 0, gel = 0, heat = 0, crack = 0, open = 0, g = 0, leg = 0, huile = 1, vap = 0, t = 0;   // pression (gonflement de la coque), amidon en gel, chaleur, fêlure, coque ouverte, mousse (0 à 1), jambe d'amidon, huile, vapeur
  V P = V(0); F ang = 0, S = 1; bool pan = true;             // place, bascule (autour de z), échelle
  struct Autre { V p; F a, b, s; int type; F tour; }; std::vector<Autre> autres;      // le reste de la poêle : grains (type 0) et fleurs (type 1), posés ailleurs
  enum { SOL = 2, WATER = 1, STEAM = 2, BULLE = 3 };
  const mais::Mais_ &K = mais::M();
  Popcorn() { lo = V(-4.2f, -1.25f, -4.2f); hi = V(4.2f, 5.2f, 4.2f); pas = .8f; dn = .012f; fin = .0012f; }
  V loc(V p) const { V r = (p - P) / S; F c = cosf(-ang), s = sinf(-ang); return V(r.x * c - r.y * s, r.x * s + r.y * c, r.z); }
  F kern(V q) const { F k = 1 + .04f * bulge; F d = K.grain(q / k) * k; if (crack > 0) { F l = q.x - .05f * sinf(q.y * 9 + 2 * sinf(q.z * 5)); d += .06f * crack * gauss(l / .03f) * sst(.95f - .9f * crack, 1.05f, q.y); } return d; }
  F hull(V q) const { F d = kern(q); d = max(d, -(d + .034f)); if (open > 0) { F a = atan2f(q.z, q.x), yt = mix(1.5f, -.28f, open) + (.30f * vnoise(V(cosf(a) * 1.6f, sinf(a) * 1.6f, 4.3f)) + .05f * vnoise(V(a * 6, 1.3f, 0))) * sst(0, .5f, open); d = max(d, (q.y - yt) * .7f); } return d; }
  F legD(V q) const { if (leg <= 0) return 9; V a(1.15f, .55f, .9f), dir = norm(V(.42f, -1, .22f)); F L = 2.35f * leg; V pa = q - a; F u = clampf(dot(pa, dir) / max(L, 1e-3f)); F d = len(pa - dir * (u * L)) - (.58f - .26f * u); V bout = a + dir * L; d = smin(d, len(q - bout - V(.12f, .1f, .16f)) - .30f, .1f); d = smin(d, len(q - bout - V(-.16f, .16f, -.14f)) - .27f, .1f); return d + .03f * fbm(q * 3.f, 2); }
  F foam(V q) const { F a = kern(q) + .036f; if (g <= 0) return a; F d = K.fl(q, g); d = g < .3f ? smin(a, d, .05f) : min(max(a, q.y + .1f), d); return leg > 0 ? smin(d, legD(q), .22f) : d; }
  F ech() const { return mix(.34f, 1.f, powf(g, .8f)); }      // les bulles grandissent avec la fleur
  F alveoles(V q) const { F e = ech(); V u = (q - V(0, .3f, 0)) / e + V(0, .3f, 0); return K.alv(V(u.x, u.y, fabsf(u.z) > .3f ? .3f : -fabsf(u.z))) * e; }
  F one(V q) const { if (g <= 0) return kern(q); return min(hull(q), foam(q)); }
  F forme(V p) override {
    V q = loc(p); F d = one(q); if (g > .05f && zc < 5 && p.z > zc - .32f && d < 0 && d > -4) { F h = hull(q); if (h > 0) d = max(foam(q), min(-alveoles(q - V(0, 0, max(0.f, zc))), .2f) - .06f * (1 - sst(.02f, .35f, g))); } d *= S;
    for (auto &o : autres) { V r = p - o.p; F R = (o.type ? 3.9f : 1.45f) * o.s, L = len(r - V(0, o.type ? 1.f * o.s : 0, 0)); if (L > R + .6f) { d = min(d, L - R); continue; } d = min(d, autre(o, p)); } return d; }
  static V tourne(const Autre &o, V r) { F c = cosf(o.a), s = sinf(o.a); V u(r.x * c - r.z * s, r.y, r.x * s + r.z * c); c = cosf(o.b); s = sinf(o.b); return V(u.x, u.y * c - u.z * s, u.y * s + u.z * c) / o.s; }
  F autre(const Autre &o, V p) const { V u = tourne(o, p - o.p); return (o.type ? min(K.fleur[mais::NG - 1](u), max(K.grain(u), u.y + .2f)) : K.grain(u)) * o.s; }
  static void skin(V q, Mat &m) { m.kind = SSS; m.mfp = .035f; F y = q.y, n1 = fbm(q * 2.6f, 3); V c = mix(hex(0xC67A12), hex(0xEFB22E), clampf(.35f + .45f * sst(-.7f, .8f, y) + .35f * n1)); c = mix(c, hex(0xF7D06A), .45f * sst(.65f, 1.1f, y)); c = c * (.95f + .06f * vnoise(V(atan2f(q.z, q.x) * 9.f, q.y * 1.4f, 2.f)));
    F b = sst(-.88f, -1.02f, y + .03f * vnoise(q * 9.f)); if (b > 0) { c = mix(c, mix(hex(0xC9A878), hex(0xE4CFA6), .5f + .5f * vnoise(V(atan2f(q.z, q.x) * 6.f, q.y * 3.f, 0))), b); }      // le bout pâle, là où le grain tenait à l'épi
    m.alb = c; m.rough = mix(.15f, .6f, b); m.f0 = mix(.055f, .03f, b); m.ras = .35f; }
  void mousse(V q, V n, int face, Mat &m) const {
    m.kind = DIFF; m.rough = .5f; m.f0 = .03f; m.ras = .3f; F n1 = fbm(q * 3.f, 3); if (face != DEHORS) { m.alb = mix(hex(0xF3E7CC), hex(0xFFFAEE), .5f + .6f * n1); m.rough = .4f; return; }
    F creux = clampf((K.fleur[mais::NG - 1](q + n * .16f) / .16f)); if (g < .98f) creux = .8f; V c = mix(hex(0xF0D9A2), hex(0xFFFBF1), sst(.15f, .85f, creux + .25f * n1)); F pr = len(q - V(0, .4f, 0)); c = mix(c, hex(0xEFC468), .55f * sst(1.35f, .6f, pr)); m.alb = c; }      // plus jaune dans les plis et près de la coque
  void germeCoupe(V q, Mat &m, F e) const {      // la face coupée du grain
    F n1 = fbm(q * 5.f, 3), d = kern(q), id, w; F k = 1 + .04f * bulge; F x = q.x / k, y = q.y / k; m.kind = SSS; m.f0 = .045f; m.nb = V(0, 0, 1); F G = K.germe(x, y), A = K.axe(x, y), H = K.farine(x, y) + .02f * fbm(q * 8.f, 2);
    if (d > -.030f) { m.alb = mix(hex(0xA8620F), hex(0xD48E22), .5f + .8f * vnoise(q * 16.f)); m.mfp = .02f; m.rough = .2f; return; }      // la coque
    if (d > -.048f) { m.alb = hex(0xF3DDA0); m.mfp = .015f; m.rough = .3f; return; }                                                        // une fine assise claire dessous
    if (y < -.99f) { m.alb = mix(hex(0x6B4524), hex(0xB48A55), .5f + n1); m.rough = .5f; return; }                                          // le bout
    if (G < 0) { m.alb = mix(hex(0xEBD9A8), hex(0xF6EBC9), .5f + .5f * n1); if (A < 0) { F s = .5f + .5f * sinf(A * 190); m.alb = mix(hex(0xC9A75A), hex(0xE3C983), s); } m.alb = m.alb * (1 - .35f * gauss(G / .012f)) * (1 - .3f * gauss(A / .010f)); m.rough = .35f; m.mfp = .035f; m.nb = norm(V(.25f * gauss(G / .03f), 0, 1)); return; }
    F bl = sst(.035f, -.035f, H); w = worley(V(x, y, .2f) * 21.f, id); V dur = mix(hex(0xDB8E18), hex(0xF2BE4C), clampf(.45f + .5f * n1 + .5f * sst(-.35f, -.05f, d) * -.8f + .2f * (id - .5f))) * (.90f + .10f * sst(.02f, .2f, w)), mou = mix(hex(0xF3EEE2), hex(0xFFFEFA), .5f + .7f * fbm(q * 14.f, 3)); mou = mou * (1 - .22f * sst(.05f, .01f, fabsf(vnoise(V(x * 3.4f, y * 5.f, 1.f)))));      // amidon dur, ambré et vitreux ; amidon mou, blanc et farineux, un peu fendillé
    V gl = mix(hex(0xF2D79A), hex(0xFBECC8), .5f + .5f * n1); m.alb = mix(dur, mix(mou, gl, .85f * gel), bl); m.rough = mix(mix(.24f, .62f, bl), .10f, gel * (.4f + .6f * bl)); m.f0 = mix(.05f, .07f, gel); m.mfp = mix(.05f, mix(.02f, .09f, gel), bl); if (bl > .3f && gel < .6f) m.nb = bumpN(V(0, 0, 1), q, 14.f, .10f * (1 - gel), 2); }
  void matiere(V p, int face, V n, Mat &m) override {
    V q = loc(p); F d0 = one(q) * S; for (auto &o : autres) if (autre(o, p) < d0 - .02f && len(p - o.p) < 6 * o.s) { V u = tourne(o, p - o.p); if (o.type == 0 || max(K.grain(u), u.y + .2f) < K.fleur[mais::NG - 1](u)) { skin(u, m); m.nb = bumpN(n, u, 5, .03f, 2); } else { mousse(u, n, DEHORS, m); m.nb = bumpN(n, u, 4.5f, .12f, 3); } return; }
    if (g <= 0) { if (face != COUPE) { skin(q, m); m.nb = bumpN(n, q, 5, .03f, 2); return; } germeCoupe(q, m, 0); return; }
    F h = hull(q), f = foam(q); if (h < f || (h < .01f && kern(q) > -.05f && q.y < .3f)) { if (face == COUPE) { m.kind = SSS; m.alb = hex(0xB06A12); m.mfp = .02f; m.rough = .25f; return; } skin(q, m); m.nb = bumpN(n, q, 5, .04f, 2); return; }
    bool dedans = zc < 5 && p.z > zc - .33f && f < -.012f; mousse(q, n, dedans ? COUPE : DEHORS, m); if (!dedans) m.nb = bumpN(n, q, 4.5f, .12f, 3); }
  // ── la poêle : acier noir culotté, film d'huile, bord relevé
  void sol(const Ray &r, Hit &h) const { if (!pan) return; if (r.d.y < -1e-5f) { F t = (PANY - r.o.y) / r.d.y; V p = r.o + r.d * t; if (t > 1e-3f && t < h.t && p.x * p.x + p.z * p.z < PANR * PANR) h.t = t, h.obj = SOL, h.flag = 0, h.n = V(0, 1, 0); }
    F a = r.d.x * r.d.x + r.d.z * r.d.z, b = r.o.x * r.d.x + r.o.z * r.d.z, c = r.o.x * r.o.x + r.o.z * r.o.z - PANR * PANR, D = b * b - a * c; if (D > 0 && a > 1e-9f) { F t = (-b + sqrtf(D)) / a; V p = r.o + r.d * t; if (t > 1e-3f && t < h.t && p.y > PANY && p.y < PANY + PANH) h.t = t, h.obj = SOL, h.flag = 1, h.n = norm(V(-p.x, 0, -p.z)); } }
  void hit(const Ray &r, Hit &h) override { SdfScene::hit(r, h); sol(r, h); }
  F sdf(int o, int sub, V p, F tm) override { return o == SOL ? 1 : SdfScene::sdf(o, sub, p, tm); }
  void shade(const Ray &r, Hit &h, Mat &m) override { if (h.obj != SOL) { SdfScene::shade(r, h, m); return; }
    V p = h.p; m.kind = DIFF; F n1 = fbm(p * .5f, 4), rr = len(V(p.x, 0, p.z)); m.alb = mix(hex(0x141210), hex(0x2B2622), clampf(.4f + .7f * n1)); m.f0 = .09f; m.rough = clampf(.42f + .25f * n1); m.nb = bumpN(h.n, p, 7.f, .05f, 3); m.ras = .8f;
    if (h.flag == 1) { m.rough = .5f; return; } F fl = huile * sst(-.12f, .06f, fbm(V(p.x, 0, p.z) * .23f + V(3.7f), 3) + .75f * gauss(rr / 9.f) + .02f); if (fl > 0) { V on = bumpN(h.n, V(p.x, t * .35f, p.z), .8f, .035f + .05f * heat, 2); m.rough = mix(m.rough, .05f, fl); m.nb = norm(mix(m.nb, on, fl)); m.f0 = mix(m.f0, .05f, fl); m.alb = mix(m.alb, m.alb * V(1.5f, 1.15f, .6f), fl); } }
  // ── la vapeur : un voile en volume, qui monte et s'effiloche
  V fog(const Ray &r, F tmax, F &trans, Smp &s) override { trans = 1; if (vap <= 0) return V(0); V a = vlo, b = vhi; F t0 = 0, t1 = tmax; for (int k = 0; k < 3; k++) { F iv = 1 / (fabsf(r.d[k]) > 1e-9f ? r.d[k] : 1e-9f), u = (a[k] - r.o[k]) * iv, v = (b[k] - r.o[k]) * iv; t0 = max(t0, min(u, v)); t1 = min(t1, max(u, v)); } if (t0 >= t1) return V(0);
    const int N = 14; F dt = (t1 - t0) / N, x = t0 + dt * s.one(); V e(0); for (int i = 0; i < N; i++, x += dt) { F d = nuage(r.o + r.d * x) * vap; if (d <= 0) continue; F at = expf(-d * dt); e += V(.80f, .84f, .90f) * (trans * (1 - at) * 1.05f); trans *= at; } return e; }
  V vlo, vhi, vc; F vr = 1, vt = 0;      // boîte du nuage, son pied, sa largeur, son horloge
  F nuage(V p) const { V q = p - vc; F y = q.y / (vhi.y - vc.y); if (y < 0 || y > 1) return 0; F la = vr * (.35f + 1.1f * y), rr = len(V(q.x + .5f * vr * sinf(q.y * .8f - vt * 1.1f) * y, 0, q.z)) / la; if (rr > 1.3f) return 0; F f = fbm(V(q.x, q.y - vt * 2.3f, q.z) * (1.5f / vr) + V(0, 0, vt * .3f), 4); F d = (1.15f - rr) * .55f + f * 1.15f - .28f; return max(0.f, d) * sst(0, .10f, y) * sst(1.f, .45f, y) * 1.5f / vr; }
  void vapeur(V pied, F haut, F large, F force, F horloge) { vap = force; fogOn = force > 0; vc = pied; vr = large; vt = horloge; vlo = pied + V(-large * 2, 0, -large * 2); vhi = pied + V(large * 2, haut, large * 2); }
  void objet(const Prim &o, V p, V n, Mat &m) override {
    if (o.mat == WATER) { m.kind = DIFF; m.alb = hex(0x3E9FE0); m.emis = hex(0x4FB4F2) * .22f; m.rough = .07f; m.f0 = .07f; return; }
    if (o.mat == STEAM) { m.kind = DIFF; m.alb = V(.90f, .93f, .96f); m.emis = V(.85f, .92f, 1.f) * .12f; m.rough = .12f; m.f0 = .06f; return; }
    m.kind = GEL; m.alb = hex(0xE8C36A); m.tr = .10f * o.k; m.nb = n; }
  void sph(V c, F r, int mat, F k = 1) { if (r < 2e-3f) return; Prim q; q.c = c; q.r = r; q.mat = mat; q.k = k; B.P.push_back(q); }
  void bulles(F t0) {      // l'huile frémit autour du grain
    if (heat <= 0) return; for (int i = 0; i < 90; i++) { F per = .5f + .7f * h1(i, 1, 61), ph = h1(i, 2, 61), u = (t0 + 50) / per + ph; int nb = (int)floorf(u); u -= nb; F a = TAU * h1(i, nb, 62), R = .32f + 1.25f * powf(h1(i, nb, 63), 1.6f); if (h1(i, nb, 64) > heat) continue; F r = (.018f + .05f * h1(i, nb, 65)) * sst(0, .35f, u) * (u < .93f ? 1.f : 0.f); sph(V(cosf(a) * R + P.x * 0, PANY + r * .25f, sinf(a) * R), r, BULLE); } }
};

// l'eau dans l'amidon, puis la vapeur, sur la face coupée (z = 0) : modèle simplifié, l'eau est en réalité répartie dans l'amidon
struct Goutte { F x, y, r; };
inline const std::vector<Goutte> &gouttes() { static std::vector<Goutte> L; if (L.empty()) { auto &K = mais::M(); for (int i = 0; i < 6000 && L.size() < 84; i++) { F x = -.7f + 1.4f * h1(i, 1, 51), y = -.95f + 1.95f * h1(i, 2, 51), r = .017f + .020f * powf(h1(i, 3, 51), 2.f); if (mais::grainF(V(x, y, 0)) > -.12f || K.germe(x, y) < .04f || y < -.85f) continue; bool ok = true; for (auto &g : L) if (len(V(g.x - x, g.y - y, 0)) < .095f) ok = false; if (ok) L.push_back({x, y, r}); } } return L; }
inline void drops(Popcorn &S, F t) {
  F st0 = voix::n05 + 1.0f, grow = R01(t, voix::n06, voix::n07f), gone = R01(t, voix::n09f - .5f, voix::n10 + .1f); int i = 0;
  for (auto &g : gouttes()) { F h = h1(i, 4, 51), in = R01(t, voix::n04 + .3f + 1.2f * h, voix::n04 + .8f + 1.2f * h), st = R01(t, st0 + 1.6f * h, st0 + .7f + 1.6f * h); i++; F r = g.r * in * mix(1.f, 1.35f + 1.25f * grow * (.5f + h), st) * (1 - gone); if (r < .003f) continue; F tre = st * .006f * sinf(t * 31 + i * 5) * (.3f + grow); S.sph(V(g.x + tre, g.y - tre, r * .12f), r, st > .5f ? Popcorn::STEAM : Popcorn::WATER, st > .5f ? 1.f + .5f * st : 1.f); } }

struct MonFilm : Film {
  void prepare() override { mais::M().prepare(); }
  std::vector<Coupe> coupes() override { return {{0, 0}, {voix::n02 - .3f, .5f}, {voix::n12 - .35f, .45f}, {voix::n14 - .3f, .5f}}; }
  static constexpr F POP0 = 2.05f;      // dans l'ouverture, le grain du milieu éclate
  Cam cam(int k, F t) override {
    using namespace voix;
    if (k == 0) return camKeys({{0, V(.2f, PANY + .5f, .2f), 18.f, 30, 24, -.17f}, {1.7f, V(.1f, PANY + .7f, 0), 17.f, 28, 18, -.17f}, {2.3f, V(0, PANY + 1.4f, 0), 28.f, 25, 14, -.20f}, {n02, V(0, PANY + 1.5f, 0), 28.f, 22, 11, -.18f}}, t, .006f);
    if (k == 1) return camKeys({{n02 - .6f, V(0, .1f, 0), 11.6f, 12, 40, -.03f}, {n02 + 1.8f, V(0, 0, 0), 9.4f, 7, 20, -.03f}, {n03, V(0, -.02f, 0), 8.6f, 4, 7, -.03f}, {n04, V(0, -.05f, 0), 8.3f, 3, 3, -.03f}, {n04 + 2.4f, V(.02f, .0f, 0), 6.6f, 3, 0, -.03f},
                               {n05, V(0, -.12f, 0), 8.6f, 8, -5, -.03f}, {n06, V(0, .02f, 0), 7.8f, 4, 2, -.03f}, {n07, V(0, .05f, 0), 7.2f, 3, 5, -.03f}, {n08, V(.02f, .05f, 0), 6.4f, 3, 0, -.03f}, {n09, V(0, .12f, 0), 8.6f, 5, -6, -.03f}, {n09f - .2f, V(0, .35f, 0), 10.0f, 6, -9, -.03f},
                               {n10 + 1.f, V(0, 1.1f, 0), 22.f, 7, -10, -.03f}, {n10 + 3.f, V(0, 1.3f, 0), 24.f, 6, -5, -.03f}, {n11, V(0, 1.9f, 0), 26.f, 7, 4, -.04f}, {n12, V(0, 2.2f, 0), 26.f, 7, 9, -.04f}}, t, .004f);
    if (k == 2) return camKeys({{n12 - .6f, V(.2f, .9f, 0), 25.f, 6, 30, -.03f}, {n12 + .9f, V(.4f, .9f, 0), 24.f, 5, 24, -.03f}, {n12f, V(-.3f, 2.4f, 0), 33.f, 8, 15, -.04f}, {n13f, V(-.6f, 1.6f, 0), 30.f, 12, 5, -.03f}}, t, .004f);
    return camKeys({{n14 - .6f, V(0, 1.2f, 0), 26.f, 9, 38, -.03f}, {n14 + 2.4f, V(0, 1.2f, 0), 23.f, 6, 9, -.03f}, {EDIT, V(0, 1.2f, 0), 21.f, 5, 0, -.03f}}, t, .004f); }
  static void lumieres(Popcorn &S, F e, F f = 1) { S.L.clear(); S.lsum = 0; V T(0, .3f, 0); S.light(quad(V(-3.4f, 5.f, 3.2f) * e, T, 3.0f * e, 2.4f * e, V(1.f, .93f, .82f) * (13 * f))); S.light(quad(V(4.4f, 2.6f, -3.6f) * e, T, 1.8f * e, 3.2f * e, V(1.f, .80f, .56f) * (15 * f))); S.light(quad(V(2.4f, 3.4f, 5.6f) * e, T, 2.2f * e, 2.f * e, V(1.f, .95f, .88f) * ((3.2f + 3.f * S.g * (S.zc < 3)) * f))); S.amb = V(.10f, .10f, .11f) * f; }
  static void poele(Popcorn &S, bool fleurs, F vide) {      // d'autres grains, d'autres fleurs, autour et derrière
    for (int i = 0; i < 26; i++) { F a = TAU * h1(i, 1, 41), r = vide + (13.f - vide) * sqrtf(h1(i, 2, 41)); V p(cosf(a) * r, 0, sinf(a) * r); if (p.z > .5f * vide && fabsf(p.x) < 4.5f && vide > 3) continue; bool f = fleurs && h1(i, 3, 41) < .42f && r > vide + 2.2f; bool ok = true; for (auto &o : S.autres) if (len(V(o.p.x - p.x, 0, o.p.z - p.z)) < (f || o.type ? 5.6f : 1.9f)) ok = false; if (!ok) continue; F s = f ? .80f : .92f + .12f * h1(i, 4, 41); p.y = PANY + (f ? .55f * s + .25f : .72f * s); S.autres.push_back({p, TAU * h1(i, 5, 41), f ? .5f * (h1(i, 6, 41) - .5f) : PI / 2 + .25f * (h1(i, 6, 41) - .5f), s, f ? 1 : 0, 0}); } }
  void plan(int k, F t, Layer &l) override {
    using namespace voix;
    auto s = std::make_unique<Popcorn>(); Popcorn &S = *s; S.t = t;
    if (k == 0) {
      static const F G[][4] = {{-2.15f, -1.5f, 1.2f, .1f}, {1.9f, -1.3f, 2.4f, -.1f}, {-1.75f, 1.35f, 4.1f, .15f}, {1.75f, 1.25f, .9f, .0f}, {-3.9f, .1f, 5.3f, .1f}, {3.8f, .15f, 3.3f, -.1f}, {.2f, -2.9f, 5.9f, .1f}, {-.2f, 2.75f, 2.9f, .1f}, {3.3f, -3.2f, .4f, 0}, {-3.4f, -3.4f, 1.9f, 0}, {5.6f, -1.4f, 2.f, 0}, {-5.7f, -1.7f, 4.4f, 0}, {.9f, -5.f, 3.f, 0}, {-1.7f, -5.2f, .2f, 0}, {4.6f, 2.5f, 1.4f, 0}, {-4.4f, 2.7f, 5.f, 0}};
      F u = seg01(t, POP0, POP0 + .5f); for (auto &q : G) { V p(q[0], PANY + .70f, q[1]); F e = .5f * eout(u) * gauss(len(p) / 6); S.autres.push_back({p * V(1 + e, 1, 1 + e), q[2], PI / 2 + q[3] + .5f * e, 1.f, 0, 0}); }
      S.P = V(0, .55f * 0 + 2.0f * u * (1 - u), 0); F tr = sst(POP0 - .7f, POP0, t) * (1 - sst(POP0, POP0 + .05f, t)); S.ang = (.32f + .02f * tr * sinf(t * 90)) * (1 - .8f * eout(u)); S.P.y += (1 - eout(u)) * -.10f; S.open = R01(t, POP0, POP0 + .10f); S.crack = tr; S.g = eout(seg01(t, POP0 + .01f, POP0 + .42f)); S.heat = .8f; S.lo = V(-7.5f, PANY - .01f, -7.f); S.hi = V(7.5f, 5.6f, 5.f); lumieres(S, 1.9f); S.bulles(t); if (t > POP0 && t < 4) S.vapeur(V(0, 0, 0), 7, 1.7f, .8f * sst(POP0, POP0 + .15f, t) * (1 - sst(POP0 + .5f, POP0 + 1.4f, t)), t - POP0 + 1); }
    if (k == 1) {
      S.zc = mix(1.6f, 0.f, eio(seg01(t, n02 + .7f, n02 + 1.9f))); if (S.zc > 1.5f) S.zc = 1e3f; S.heat = R01(t, n05 + .1f, n05 + 2.4f) * (.75f + .25f * R01(t, n09, n10)); S.bulge = R01(t, n06 + 1.f, n07f) * (1 + .12f * sinf(t * 43) * R01(t, n09, n09f)); S.gel = R01(t, n08 + .3f, n08f); S.crack = R01(t, n09 + 2.4f, n09f); S.open = R01(t, n09f, n10 + .55f); S.g = eio(seg01(t, n09f + .05f, n10 + 2.3f));
      lumieres(S, 1.35f + .75f * S.g, 1 + .30f * S.g); S.bulles(t); drops(S, t); if (S.g > 0) S.zc = 0;
      F v = sst(n09f, n10 + .4f, t) * (1 - .55f * sst(n10 + 1.6f, n10 + 3.f, t)) * (1 - .7f * sst(n11f, n12, t)); v = max(v, sst(n11 - .2f, n11 + .6f, t) * (1 - sst(n11f, n12 + .2f, t))); if (v > .01f) S.vapeur(V(0, mix(.9f, 3.2f, S.g), -.3f), mix(3.f, 6.f, S.g), mix(.5f, 1.5f, S.g), .95f * v, t - n09f);
      if (t < n04) { l.an.push_back({"pericarp", V(.62f, .60f, 0)}); l.an.push_back({"germ", V(-.38f, -.35f, 0)}); l.an.push_back({"starch", V(.12f, .15f, 0)}); }
      l.an.push_back({"water", V(.42f, .33f, 0)}); l.an.push_back({"steam", V(-.05f, .42f, 0)}); l.an.push_back({"gel", V(.16f, .22f, 0)}); l.an.push_back({"foam", V(1.2f, 1.5f, 0)}); l.an.push_back({"puff", V(-.3f, 5.6f, 0)});
    }
    if (k == 2) {
      S.g = 1; S.open = 1; S.leg = eout(seg01(t, n12 + .2f, n12 + 1.0f)); F u = seg01(t, n12 + .9f, n12f + .3f), ec = sst(n12 + .55f, n12 + .8f, t) * (1 - sst(n12 + .8f, n12 + .95f, t)); S.P = V(-1.1f * u, 6.5f * u * (1 - u) + .95f * S.leg * (1 - sst(.7f, 1.f, u)) - .30f * ec, 0); S.leg *= 1 - .5f * sst(.75f, 1.f, u); S.ang = .16f * S.leg * (1 - u) + (TAU) * eio(u); S.heat = .7f;
      S.lo = V(-13, PANY - .01f, -13.f); S.hi = V(13, 10, 7.f); lumieres(S, 2.6f); poele(S, true, 6.2f); S.bulles(t);
      F c = cosf(S.ang), sn = sinf(S.ang); V tip = V(1.15f, .55f, .9f) + norm(V(.42f, -1, .22f)) * 1.6f * S.leg; l.an.push_back({"leg", S.P + V(tip.x * c - tip.y * sn, tip.x * sn + tip.y * c, tip.z + .35f)});
    }
    if (k == 3) { S.g = 1; S.open = 1; S.zc = mix(4.4f, 0.f, eio(seg01(t, n14 + .6f, n14 + 2.2f))); if (S.zc > 4.3f) S.zc = 1e3f; S.heat = .3f; S.lo = V(-13, PANY - .01f, -13.f); S.hi = V(13, 5.6f, 5.f); lumieres(S, 2.4f); poele(S, true, 6.f); for (auto &o : S.autres) if (o.p.z > -1.f) o.p.x += o.p.x > 0 ? 40 : -40; l.an.push_back({"foam2", V(.9f, 1.6f, 0)}); }
    S.B.build(); l.s = std::move(s); l.bg = .8f; l.bgt = V(1.f, .62f, .30f) * .05f;
  }
  CarteFin fin() override {      // deux moitiés du pop-corn éclaté, et sa lame mince : la mousse d'amidon
    CarteFin c; for (int k = 0; k < 2; k++) { auto g = std::make_unique<Popcorn>(); g->g = 1; g->open = 1; g->pan = false; g->S = .46f; g->P = V(0, -.75f, 0); g->lo = V(-1.8f, -1.4f, -1.8f); g->hi = V(1.8f, 1.5f, 1.8f); if (k) g->zmin = 0; else g->zc = 0; g->B.build(); c.moitie[k] = std::move(g); }
    c.ecart = 2.3f; c.haut = .6f; c.zoom = .36f; c.dy = -1.35f;
    c.tranche = [](V q, V &col, F &th) -> F { static Popcorn g = [] { Popcorn p; p.g = 1; p.open = 1; return p; }(); V p(q.x, q.y, -.02f); F h = g.hull(p), s = min(h, g.foam(p)); if (s < 0) { F a = g.alveoles(p); col = h < 0 ? hex(0xC07A1E) : a < 0 ? hex(0xFFFBF0) : hex(0xD9B878); th = h < 0 ? .8f : a < 0 ? .12f : .9f; } return s; };
    return c; }
};
Film *creerFilm() { return new MonFilm; }
