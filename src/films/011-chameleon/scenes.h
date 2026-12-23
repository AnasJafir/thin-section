// Thin Section No. 011 : comment le caméléon change de couleur. Un caméléon panthère (forme stylisée), sa peau coupée (couches),
// le réseau de cristaux de guanine d'un iridophore (modèle simplifié), la couche profonde et l'infrarouge, la carte de fin (lame de peau).
// Repères de temps : voix::n05 (début de la phrase n05), voix::n05f (sa fin), EDIT (début de la carte de fin).
#pragma once
#include "scene_sdf.h"

// ── petites formes
inline F sdEll(V p, V r) { F k0 = len(p / r), k1 = len(p / (r * r)); return k0 * (k0 - 1) / max(k1, 1e-6f); }
inline F sdCap(V p, V a, V b, F ra, F rb) { V pa = p - a, ba = b - a; F h = clampf(dot(pa, ba) / dot(ba, ba)); return len(pa - ba * h) - mix(ra, rb, h); }
inline V couleurCam(F k) { V G = hex(0x3E9B45), Y = hex(0xE2BE36), O = hex(0xEE7F2C); return k < .5f ? mix(G, Y, k * 2) : mix(Y, O, k * 2 - 1); }      // vert au calme, jaune puis orange excité

// ══ le caméléon (forme stylisée, repère local : corps le long de x, tête vers +x, côté caméra vers +z ; 1 unité ≈ 6 cm)
namespace kam {
const F ANG = .33f;                                         // la branche monte vers la droite
inline V loc(V p) { F c = cosf(ANG), s = sinf(ANG); return V(p.x * c + p.y * s, -p.x * s + p.y * c, p.z); }
inline V monde(V q) { F c = cosf(ANG), s = sinf(ANG); return V(q.x * c - q.y * s, q.x * s + q.y * c, q.z); }
const F BY = -.87f, BR = .085f;                              // la branche : axe y = BY, rayon BR
struct Queue { V p[48]; F r[48]; int n = 0; Queue() {      // la queue enroulée vers le bas, en spirale
    p[n] = V(-.80f, .02f, 0); r[n++] = .15f; V C(-1.55f, -.30f, 0); F th0 = PI / 2;
    for (int i = 0; i <= 44; i++) { F u = i / 44.f, th = th0 + u * 2.3f * PI, R = .40f * expf(-.16f * (th - th0)); p[n] = C + V(cosf(th), sinf(th), 0) * R; r[n++] = mix(.12f, .03f, powf(u, .8f)); } } };
inline const Queue &Q() { static Queue q; return q; }
struct Patte { V a, b, c; };
inline const Patte *pattes() { static Patte P[4] = {{V(.55f, -.22f, .17f), V(.80f, -.48f, .31f), V(.68f, -.77f, .11f)}, {V(.50f, -.22f, -.17f), V(.71f, -.48f, -.30f), V(.58f, -.77f, -.11f)},
                                                    {V(-.52f, -.20f, .17f), V(-.74f, -.46f, .31f), V(-.58f, -.77f, .11f)}, {V(-.58f, -.20f, -.17f), V(-.82f, -.46f, -.30f), V(-.67f, -.77f, -.11f)}}; return P; }
const V OEIL(1.19f, .17f, .165f);
inline F oeil(V q) { V e = OEIL; e.z = q.z > 0 ? e.z : -e.z; return sdEll(q - e, V(.125f, .125f, .11f)); }
inline F corps(V q) {
  V b = q - V(0, .02f, 0); b.y += .10f * b.x * b.x; F d = sdEll(b, V(.98f, .47f, .27f)); d = smin(d, sdEll(b - V(0, .37f, 0), V(.86f, .13f, .05f)), .05f);       // le dos et sa crête
  F h = sdEll(q - V(1.12f, .10f, 0), V(.42f, .27f, .21f)); h = smin(h, sdEll(q - V(.92f, .30f, 0), V(.34f, .17f, .09f)), .08f); d = smin(d, h, .16f);     // la tête et son casque
  d = smin(d, oeil(q), .035f);
  if (q.x < -.6f) { const Queue &T = Q(); F t = 9; for (int i = 0; i + 1 < T.n; i++) t = min(t, sdCap(q, T.p[i], T.p[i + 1], T.r[i], T.r[i + 1])); d = smin(d, t, .10f); }
  if (q.y < -.1f) for (int k = 0; k < 4; k++) { const Patte &P = pattes()[k]; F l = min(sdCap(q, P.a, P.b, .075f, .062f), sdCap(q, P.b, P.c, .062f, .05f)); l = smin(l, sdEll(q - V(P.c.x, -.795f, P.c.z * .55f), V(.085f, .045f, .075f)), .04f); d = smin(d, l, .07f); }
  return d; }
inline F branche(V q) { V b(0, q.y - BY, q.z); return len(b) - BR - .008f * vnoise(V(q.x * 3, 1, 2)); }
struct Data { Grid g; void build() { g.build(V(-2.15f, -.95f, -.5f), V(1.7f, .75f, .5f), .02f, [](V q) { return corps(q); }); } };
}
kam::Data KD;
struct Kameleon : SdfScene {
  F k = 0;                                                    // 0 vert (calme) → 1 orange (excité)
  Kameleon() { lo = V(-6.f, -3.f, -.6f); hi = V(6.f, 3.f, .6f); }
  static F ck(V q) { F d = KD.g(q); return d < .06f ? kam::corps(q) : d; }
  F forme(V p) override { V q = kam::loc(p); return min(ck(q), kam::branche(q)); }
  void matiere(V p, int face, V n, Mat &m) override {
    V q = kam::loc(p);
    if (kam::branche(q) < ck(q)) { F g = fbm(V(q.x * 5, q.y * 22, q.z * 22), 4); m.alb = mix(hex(0x4A3222), hex(0x7C5A3C), .5f + g); m.rough = .7f; m.f0 = .03f; m.nb = bumpN(n, p, 20, .35f, 3); return; }
    V c = couleurCam(k); m.rough = .42f; m.f0 = .045f;
    if (kam::oeil(q) < .012f && fabsf(q.z) > .12f) {         // l'œil : une tourelle à anneaux, la pupille noire
      V e = kam::OEIL; e.z = q.z > 0 ? e.z : -e.z; V ax = norm(V(.35f, .05f, q.z > 0 ? 1.f : -1.f)); F a = dot(norm(q - e), ax);
      c = c * (.82f + .18f * sinf(acosf(clampf(a, -1, 1)) * 34)); if (a > .93f) c = mix(hex(0xD9C99A), c, sst(.955f, .93f, a)); if (a > .962f) c = hex(0x0B0B0C), m.rough = .08f, m.f0 = .06f;
      m.alb = c; m.nb = n; return; }
    F stripe = sst(.055f, .02f, fabsf(q.y - (-.19f + .04f * sinf(q.x * 3)))) * sst(-.95f, -.7f, q.x) * sst(.95f, .75f, q.x);      // la bande claire sur le flanc
    F bar = sst(.45f, .85f, sinf(q.x * 10.5f + .8f)) * sst(-.32f, -.05f, q.y) * sst(-.95f, -.75f, q.x) * sst(.85f, .7f, q.x);     // les barres
    c = c * (1 - .26f * bar); c = mix(c, hex(0xEEE6C4), .8f * stripe);
    if (q.x > .85f && fabsf(q.y - (.035f + .12f * (q.x - 1.5f) * (q.x - 1.5f))) < .011f) c = c * .45f;      // la bouche
    F sc; F w = worley(q * 34.f, sc); c = c * (.86f + .2f * sc) * (.78f + .22f * sst(0.f, .25f, w));        // les écailles
    m.alb = V(min(c.x, .95f), min(c.y, .95f), min(c.z, .95f)); m.nb = bumpN(n, p, 34, .22f, 2); }
};

// ══ un morceau de peau, coupé (modèle simplifié : épiderme, cellules à pigment jaune, iridophores, iridophores profonds, derme)
struct Peau : SdfScene {
  F sc = 1;                                                   // échelle (carte de fin)
  F etat = 0;                                                 // teinte de la couche d'iridophores : 0 bleu, 1 orange
  F ir = 0, ir0 = 0;                                          // les rayons infrarouges (plan de la couche profonde)
  Peau() { lo = V(-1.4f, -.85f, -1.f); hi = V(1.4f, .55f, 1.f); }
  static F top(F x, F z) { return .45f + .016f * vnoise(V(x * 10, 1.3f, z * 10)); }
  static F bloc(V p) { return max(max(fabsf(p.x) - 1.3f, fabsf(p.z) - .9f), max(p.y - top(p.x, p.z), -.75f - p.y)); }
  F forme(V p) override { return bloc(p / sc) * sc; }
  static V couche(V p, F etat, F &th) {                       // couleur d'un point du tissu, d'après sa profondeur sous la surface
    F s = top(p.x, p.z) - p.y; V c; F id;
    if (s < .05f) { c = mix(hex(0xD5DDBC), hex(0xBFCB9E), .5f + fbm(p * 30.f, 2)); th = .45f; }
    else if (s < .17f) { F w = worley(p * 16.f, id); c = mix(hex(0xB2861C), hex(0xEDC036), sst(0.f, .35f, w)) * (.9f + .2f * id); th = .8f; }
    else if (s < .42f) { F w = worley(p * 9.f, id); c = mix(hex(0x7FA8EC), hex(0xF2A24A), etat) * (.8f + .3f * vnoise(p * 70.f)) ; c = mix(c, hex(0xE8EEF4), .25f + .25f * sst(.15f, 0.f, w)); th = .9f; }
    else if (s < .98f) { F row = floorf((p.y + 3) / .06f), u = (p.x + .03f * (row - 50)) / .15f + .5f * h1((int)row, 3) + .2f * vnoise(p * 6.f); F v = (p.y + 3) / .06f - row, e = min(min(u - floorf(u), 1 - (u - floorf(u))) * 2.5f, min(v, 1 - v)); c = mix(hex(0xB5AE9E), hex(0xECE8DD), sst(.04f, .16f, e)) * (.94f + .1f * h1((int)floorf(u), (int)row, 7)); th = .65f; }
    else { c = mix(hex(0xA9766A), hex(0xC4917F), .5f + fbm(p * 12.f, 2)); th = .9f; }
    F b = min(min(fabsf(s - .05f), fabsf(s - .17f)), min(fabsf(s - .42f), fabsf(s - .98f))); c = c * (1 - .35f * gauss(b / .006f)); return c; }
  void matiere(V p, int face, V n, Mat &m) override {
    p = p / sc; m.rough = .5f; m.f0 = .04f; F th;
    if (face == DEHORS && n.y > .6f) { F id; F w = worley(V(p.x * 13, 0, p.z * 13), id); V c = couleurCam(0) * (.85f + .25f * id) * (.7f + .3f * sst(0.f, .3f, w)); m.alb = c; m.rough = .4f; m.nb = bumpN(n, V(p.x, 0, p.z) * 13.f, 1.f, .25f * sst(.3f, 0.f, w) + .05f, 2); return; }
    if (face == DEHORS && n.y < -.6f) { m.alb = hex(0x9C6B5F); return; }
    m.alb = couche(p, etat, th); m.rough = .45f; if (face == DEHORS) m.alb = m.alb * .82f;
    m.nb = face == DEHORS ? n : norm(n + V(.03f * vnoise(p * 40.f), .03f * vnoise(p * 40.f + V(5)), 0)); }
  void objet(const Prim &q, V p, V n, Mat &m) override { V c = hex(0xFF3A1E); m.alb = c * .5f; m.emis = c * (1.3f + .9f * clampf(dot(n, V(0, 0, 1)))); m.rough = .3f; m.f0 = .02f; }
  void rayons(F t) {                                          // l'infrarouge : il descend jusqu'à la couche profonde et repart
    B.P.clear(); if (ir <= 0) return; const F X0[3] = {-.62f, .02f, .62f}; F yd = .45f - .62f, top = 1.0f;
    for (int c = 0; c < 3; c++) { V A(X0[c], top, .07f), M(X0[c] + .14f, yd, .07f), E(X0[c] + .42f, top, .07f); F L1 = len(M - A), L2 = len(E - M), L = L1 + L2, sp = .13f, d0 = (t - ir0 - .35f * c) * 1.25f;
      for (int k = 0; k * sp < L + 1e-3f; k++) { F d = d0 - k * sp; if (d < 0) break; d = fmodf(d, L); V P = d < L1 ? mix(A, M, d / L1) : mix(M, E, (d - L1) / L2); Prim pr; pr.c = P; pr.r = .027f * ir; B.P.push_back(pr); } }
    B.build(); }
};

// ══ dans un iridophore : le réseau triangulaire de cristaux de guanine, la lumière qui arrive et celle qui repart (modèle simplifié, échelle non respectée)
struct Reseau : Scene {
  Bvh B; enum { CRIS, PT, JAUNE }; std::vector<V> col; F a = 1, nappe = 0; V Cr, Cf; V cristal;
  static constexpr F CY = -1.7f, RC = .30f, Y0 = 2.68f, Y1 = 3.12f;
  void hit(const Ray &r, Hit &h) override { B.hit(r, h, 0); }
  void shade(const Ray &r, Hit &h, Mat &m) override {
    const Prim &q = B.P[h.sub]; m.nb = h.n;
    if (q.mat == CRIS) { m.alb = V(.80f, .82f, .85f); m.rough = .14f; m.f0 = .09f; m.emis = Cr * (.10f * (.4f + .6f * clampf(dot(h.n, -r.d)))); return; }
    if (q.mat == JAUNE) { F id; F w = worley(V(h.p.x * 1.6f, h.p.y * 2.2f, 3.1f), id); m.alb = mix(hex(0xB9891A), hex(0xEFC13A), sst(0.f, .3f, w)) * (.9f + .15f * id); m.rough = .55f; m.f0 = .03f; m.nb = bumpN(h.n, h.p, 2.5f, .15f, 2); return; }
    V c = col[(int)q.k]; m.alb = c * .5f; m.emis = c * (1.4f + .8f * clampf(dot(h.n, -r.d))); m.rough = .3f; m.f0 = .02f; }
  F haut() const { return CY + a * .866f * 3 + RC; }
  void setup(F t) {
    a = 1 + .43f * eio(seg01(t, voix::n10 + 1.6f, voix::n10 + 3.8f));       // au repos, l'écart est environ 30 % plus petit qu'excité (1 / 0,7 ≈ 1,43)
    nappe = eout(seg01(t, voix::n09 - .3f, voix::n09 + .6f));
    F ex = sst(voix::n10 + 2.0f, voix::n10 + 3.9f, t); Cr = mix(hex(0x3F7BFF), hex(0xFF6A2A), ex); Cf = mix(hex(0x47D46A), hex(0xFFAA2E), ex);
    col = {V(1.f, .96f, .88f), Cr, nappe > .5f ? Cf : Cr};
    B.P.clear(); if (B.S.empty()) { Shape s; for (int i = 0; i < 3; i++) for (int g = -1; g < 2; g += 2) { V n(0); n[i] = (F)g; s.n.push_back(n); s.d.push_back(1); } s.rad = 1.75f; B.S.push_back(s); }
    for (int l = 0; l < 2; l++) for (int j = -3; j <= 3; j++) for (int i = -6; i <= 6; i++) { Prim p; p.r = RC; p.mat = CRIS; p.c = V(a * (i + .5f * (j & 1) + .5f * l), CY + a * .866f * (j + .333f * l), -a * .82f * l); B.P.push_back(p); }
    cristal = V(a * -1.5f, CY + a * .866f * 1, RC * .7f);
    if (nappe > .01f) { Prim p; p.type = POLY; p.shape = 0; p.r = 1; p.sc = V(4.2f, (Y1 - Y0) / 2 * nappe, .5f); p.c = V(0, (Y0 + Y1) / 2, 0); p.mat = JAUNE; B.P.push_back(p); }
    F on = sst(voix::n07, voix::n07 + .4f, t); if (on > 0) {            // les deux rayons, en points de lumière
      V I(0, haut() - .05f, .2f), A(-3.2f, 5.6f, .2f), E(3.2f, 5.6f, .2f); F L1 = len(I - A), L2 = len(E - I), L = L1 + L2, sp = .30f, d0 = (t - voix::n07) * 2.4f;
      for (int k = 0; k * sp < L + 1e-3f; k++) { F d = d0 - k * sp; if (d < 0) break; d = fmodf(d, L); bool out = d >= L1; V P = out ? mix(I, E, (d - L1) / L2) : mix(A, I, d / L1); if (nappe > .01f && P.y > Y0 - .12f && P.y < Y1 + .12f) continue;
        Prim p; p.c = P; p.r = .075f * on; p.mat = PT; p.k = !out ? 0 : (P.y > Y1 && nappe > .5f) ? 2 : 1; B.P.push_back(p); } }
    B.build(); }
  V milieu() const { return mix(V(0, haut(), .2f), V(3.2f, 5.6f, .2f), .3f); }
};

// ══ le film
struct Cameleon : Film {
  void prepare() override { if (!LITE) KD.build(); }
  std::vector<Coupe> coupes() override { return {{0, 0}, {voix::n04f + .25f, .5f}, {28.6f, .5f}, {voix::n11 - .35f, .45f}, {voix::n13 - .45f, .5f}}; }
  Cam cam(int k, F t) override {
    V flanc = kam::monde(V(.08f, -.02f, .27f));
    switch (k) {
      case 0: return camKeys({{0, V(-.15f, -.05f, 0), 15.5f, 9, 22, -.07f}, {voix::n02, V(-.15f, -.05f, 0), 14.5f, 8, 14, -.04f}, {voix::n03 + 2, V(-.1f, -.05f, 0), 13.8f, 6, 6, -.03f}, {voix::n04, V(0, -.05f, 0), 12.5f, 5, 4, -.02f}, {voix::n04f + .6f, flanc, 3.2f, 4, 2, 0}}, t, .003f);
      case 1: return camKeys({{voix::n04f, V(0, .3f, 0), 8.2f, 58, 24, -.02f}, {voix::n05 + .4f, V(0, .26f, 0), 7.8f, 50, 20, -.02f}, {voix::n05 + 2.6f, V(0, .1f, 0), 7.2f, 12, 10, -.02f}, {voix::n06 + 1.8f, V(0, .12f, 0), 6.6f, 8, 4, -.02f}, {28.9f, V(-.1f, .18f, 0), 2.4f, 4, 0, 0}}, t, .003f);
      case 2: return camKeys({{28.4f, V(-.6f, -.6f, 0), 7.f, 8, -12, 0}, {voix::n07, V(0, .9f, 0), 16.5f, 5, -6, -.02f}, {voix::n09 - .6f, V(0, 1.5f, 0), 18.5f, 4, -2, -.02f}, {voix::n10, V(0, 1.6f, 0), 19.f, 4, 3, -.02f}, {voix::n11, V(0, 1.7f, 0), 19.5f, 4, 8, -.02f}}, t, .002f);
      case 3: return camKeys({{voix::n11 - .5f, V(.05f, .5f, 0), 8.4f, 18, -16, -.02f}, {voix::n11 + 1.6f, V(.05f, .38f, 0), 7.2f, 5, -8, -.02f}, {voix::n13, V(.05f, .34f, 0), 6.9f, 4, -2, -.02f}}, t, .003f);
      default: return camKeys({{voix::n13 - .6f, V(-.15f, -.05f, 0), 13.6f, 8, -14, -.04f}, {EDIT, V(-.1f, -.05f, 0), 12.4f, 6, 6, -.04f}}, t, .003f);
    }
  }
  static F teinte0(F t) { return sst(voix::n03 + 1.0f, voix::n03 + 4.2f, t) * (1 - sst(voix::n04 + .6f, voix::n04 + 2.8f, t)); }      // vert → orange (accéléré), puis retour au vert
  void plan(int k, F t, Layer &l) override {
    if (k == 0 || k == 4) {
      auto s = std::make_unique<Kameleon>(); s->k = k == 0 ? teinte0(t) : sst(voix::n13 + 1.9f, voix::n13 + 3.3f, t); studio(*s, 1.7f);
      l.an.push_back({"cameleon", kam::monde(V(.05f, .08f, .27f))}); l.s = std::move(s); return; }
    if (k == 2) {
      auto s = std::make_unique<Reseau>(); s->setup(t); V T(0, 1, 0); s->light(quad(V(-9, 10, 12), T, 6, 5, V(1.f, .93f, .84f) * 9)); s->light(quad(V(10, 4, -8), T, 3, 9, V(.72f, .86f, 1.f) * 10)); s->light(quad(V(6, -2, 12), T, 4, 6, V(.9f, .94f, 1.f) * 2.5f)); s->amb = V(.10f, .10f, .12f);
      l.bg = .8f; l.bgt = s->Cr * (.35f * sst(voix::n07, voix::n07 + 1.f, t));
      l.an.push_back({"guanine", s->cristal}); l.an.push_back({"reflet", s->milieu()}); l.an.push_back({"jaune", V(-1.9f, (Reseau::Y0 + Reseau::Y1) / 2, .5f)}); l.s = std::move(s); return; }
    auto s = std::make_unique<Peau>(); studio(*s, 1.1f);
    if (k == 1) { s->zc = t < voix::n05 + .35f ? 9.f : mix(1.0f, 0.f, eio(seg01(t, voix::n05 + .35f, voix::n05 + 1.6f))); s->etat = 0;
      l.an.push_back({"xantho", V(.42f, .45f - .11f, 0)}); l.an.push_back({"irido", V(-.38f, .45f - .30f, 0)}); }
    if (k == 3) { s->zc = 0; s->ir0 = voix::n11 + .6f; s->ir = sst(s->ir0, s->ir0 + .3f, t); s->rayons(t);
      l.an.push_back({"profond", V(-.45f, .45f - .72f, 0)}); l.an.push_back({"infra", V(.16f, .45f - .58f, .07f)}); }
    l.s = std::move(s); }
  CarteFin fin() override {      // deux moitiés du morceau de peau, et sa lame mince
    CarteFin c; for (int k = 0; k < 2; k++) { auto g = std::make_unique<Peau>(); g->sc = .62f; g->lo = g->lo * .62f; g->hi = g->hi * .62f; if (k) g->zmin = .03f; else g->zc = -.03f; c.moitie[k] = std::move(g); } c.ecart = 2.25f; c.haut = .6f; c.zoom = .72f; c.dy = 0;
    c.tranche = [](V q, V &col, F &th) -> F { q.z = 0; F s = max(fabsf(q.x) - 1.3f, max(q.y - Peau::top(q.x, 0), -.75f - q.y)); if (s < 0) col = Peau::couche(q, 0, th); return s; };
    return c; }
};
Film *creerFilm() { return new Cameleon; }
