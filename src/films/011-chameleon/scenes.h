// Thin Section No. 011 : comment le caméléon change de couleur. Un caméléon panthère (forme stylisée), sa peau coupée (couches),
// le réseau de cristaux de guanine d'un iridophore (modèle simplifié), la couche profonde et l'infrarouge, la carte de fin (lame de peau).
// Repères de temps : voix::n05 (début de la phrase n05), voix::n05f (sa fin), EDIT (début de la carte de fin).
#pragma once
#include "scene_sdf.h"

#include "animal.h"

// une onde de lumière : une suite serrée de petites sphères le long d'un trajet, qui ondule et avance ; lam : longueur d'onde à l'image, amp : amplitude, a..b : portion visible (en longueur)
inline void onde(Bvh &B, V A, V E, F lam, F amp, F phase, F r, int mat, F k, F a, F b, V tr = V(0, 0, 1), F fa = .25f, F fb = .25f) { V d = E - A; F L = len(d); d = d / L; V n = norm(cross(tr, d)); a = max(a, 0.f); b = min(b, L); F pas = r * .55f; for (F x = a; x < b; x += pas) { F bord = min(1.f, min((x - a + .02f) / fa, (b - x + .02f) / fb)); Prim p; p.c = A + d * x + n * (amp * sinf(TAU * x / lam - phase)); p.r = r * (.35f + .65f * clampf(bord)); p.mat = mat; p.k = k; B.P.push_back(p); } }

// ══ un morceau de peau, coupé (modèle simplifié : épiderme, cellules à pigment jaune, iridophores, iridophores profonds, derme)
struct Cel { F e, id; V c; };      // bord (0 au contact de la voisine), numéro, centre relatif
inline Cel cellule(F x, F y, F gx, F gy, int g) { F X = x * gx, Y = y * gy; int ix = floorf(X), iy = floorf(Y); F b = 9, b2 = 9; Cel r{0, 0, V(0)}; for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { F cx = ix + i + .15f + .7f * h1(ix + i, iy + j, g), cy = iy + j + .15f + .7f * h1(ix + i, iy + j, g + 7), d = (cx - X) * (cx - X) + (cy - Y) * (cy - Y); if (d < b) { b2 = b; b = d; r.id = h1(ix + i, iy + j, g + 3); r.c = V((X - cx) / gx, (Y - cy) / gy, 0); } else if (d < b2) b2 = d; } r.e = sqrtf(b2) - sqrtf(b); return r; }
struct Peau : SdfScene {
  F sc = 1;                                                   // échelle (carte de fin)
  F etat = 0;                                                 // teinte de la couche d'iridophores : 0 bleu, 1 orange
  F ir = 0, ir0 = 0;                                          // les rayons infrarouges (plan de la couche profonde)
  Peau() { lo = V(-1.4f, -.85f, -1.f); hi = V(1.4f, .62f, 1.f); pas = .75f; dn = .005f; }
  static F bosse(F x, F z) { F id, w = worley(V(x * 2.6f, 4.5f, z * 2.6f), id); return .85f * (1 - expf(-3.2f * w)) * (.8f + .4f * id); }      // les écailles bombées
  static F top(F x, F z) { return .37f + .15f * bosse(x, z); }
  static F bloc(V p) { return max(max(fabsf(p.x) - 1.3f, fabsf(p.z) - .9f), max(p.y - top(p.x, p.z), -.75f - p.y)); }
  F forme(V p) override { return bloc(p / sc) * sc; }
  static F lim(int i, F x, F z, F b) { static const F Y[5] = {-.055f, -.20f, -.45f, -.98f, -9}; static const F A[5] = {1.f, .8f, .45f, .12f, 0}; return .42f + Y[i] + .15f * (b - .33f) * A[i] + .014f * vnoise(V(x * (4 + 2 * i), i * 3.3f, z * 5)); }
  static V couche(V p, F etat, F &th, F *haut = nullptr) {      // couleur d'un point du tissu ; haut : petit relief des cellules
    F b = bosse(p.x, p.z), x = p.x + p.z * .7f, y = p.y, s = top(p.x, p.z) - y, H = 0; V c; F L0 = lim(0, p.x, p.z, b), L1 = lim(1, p.x, p.z, b), L2 = lim(2, p.x, p.z, b), L3 = lim(3, p.x, p.z, b); F jo = 9;
    if (y > L0) { F st = .5f + .5f * sinf(s * 420 + 3 * vnoise(p * 7.f)); c = mix(hex(0xBFD0A8), hex(0xE6EBD0), st); if (s < .012f) c = hex(0xF3F4E4); th = .35f; }
    else if (y > L1) { Cel k = cellule(x, y, 8.5f, 11.f, 21); F g; F w = worley(V(x, y, 1) * 62.f, g); c = mix(hex(0xC98A12), hex(0xFFD23A), sst(.05f, .4f, w) * (.6f + .5f * g)); F no = len(V(k.c.x * 1.1f, k.c.y * 1.6f, 0)) - .017f; if (no < 0) c = hex(0xE9DDB4); c = mix(hex(0x7E5A14), c, sst(.02f, .13f, k.e)); H = sst(0, .35f, k.e); th = .8f; }
    else if (y > L2) { Cel k = cellule(x, y, 5.2f, 8.5f, 31); F a = (k.id - .5f) * 1.2f, u = (x * cosf(a) + y * sinf(a)) * 62, v = (y * cosf(a) - x * sinf(a)) * 62 * 1.1547f; u += .5f * (((int)floorf(v)) & 1); F fu = u - floorf(u) - .5f, fv = (v - floorf(v) - .5f) * .87f, gr = sst(.40f, .22f, sqrtf(fu * fu + fv * fv)); V te = mix(mix(hex(0x2F62D8), hex(0x5AA6F2), k.id), mix(hex(0xE8642A), hex(0xF6B048), k.id), etat); c = mix(te * .42f, te * 1.12f + V(.06f), gr); F no = len(V(k.c.x, k.c.y * 1.7f, 0)) - .026f; if (no < 0) c = mix(hex(0xC9C2D2), hex(0x9E94AE), sst(-.012f, 0.f, no)); c = mix(hex(0x2A3550), c, sst(.015f, .10f, k.e)); H = sst(0, .4f, k.e); th = .9f; }
    else if (y > L3) { Cel k = cellule(x, y, 2.9f, 5.4f, 41); F a = (k.id - .5f) * 1.5f, u = x * cosf(a) + y * sinf(a), v = y * cosf(a) - x * sinf(a); Cel q = cellule(u, v, 15.f, 34.f, 51); c = mix(hex(0xB9B3A4), hex(0xF7F4EA), .25f + .8f * q.id); c = c * (.9f + .2f * vnoise(V(u * 30, v * 6, 2))); c = mix(hex(0x6B5F58), c, sst(.03f, .20f, q.e)); c = mix(hex(0x8E7468), c, sst(.012f, .06f, k.e)); H = .6f * sst(0, .3f, q.e) + .4f * sst(0, .2f, k.e); th = .6f; }
    else { F f = sinf((y + .035f * sinf(x * 9 + 2 * vnoise(p * 3.f))) * 150 + 2 * vnoise(p * 9.f)); c = mix(hex(0xB9706A), hex(0xE0A79A), .5f + .4f * f); static const F VX[4][3] = {{-.95f, -.66f, .035f}, {-.22f, -.645f, .028f}, {.48f, -.665f, .04f}, {1.05f, -.65f, .024f}}; for (auto &v : VX) { F d = len(V(x - v[0], y - v[1], 0)) - v[2]; if (d < .012f) c = d < 0 ? hex(0x7A1A1E) : hex(0xE9B7A6); } th = .9f; }
    for (F L : {L0, L1, L2, L3}) jo = min(jo, fabsf(y - L)); c = c * (1 - .45f * gauss(jo / .006f)); if (haut) *haut = H; return c; }
  void matiere(V p, int face, V n, Mat &m) override {
    p = p / sc; m.rough = .36f; m.f0 = .04f; m.ras = .5f; F th;
    if (face == DEHORS && n.y > .25f) { F id, w = worley(V(p.x * 2.6f, 4.5f, p.z * 2.6f), id), i2, w2 = worley(V(p.x, 3, p.z) * 15.f, i2); V c = mix(hex(0x3E9C40), hex(0x7DBB3C), .3f + .5f * id + .3f * vnoise(p * 3.f)) * (.55f + .45f * sst(0.f, .16f, w)) * (.92f + .12f * i2); m.alb = c; m.kind = SSS; m.mfp = .02f; m.rough = .42f; m.nb = bumpN(n, p, 16.f, .10f * sst(.4f, 0.f, w2) + .05f, 2); return; }
    if (face == DEHORS && n.y < -.6f) { m.alb = hex(0x9C6B5F); return; }
    F h0, hx, hy, e = .0035f; m.alb = couche(p, etat, th, &h0); if (face == DEHORS) { m.alb = m.alb * .85f; return; } couche(p + V(e, 0, 0), etat, th, &hx); couche(p + V(0, e, 0), etat, th, &hy); m.nb = norm(V(clampf((h0 - hx) / e * .012f, -.7f, .7f), clampf((h0 - hy) / e * .012f, -.7f, .7f), face == DOS ? -1.f : 1.f)); }
  void objet(const Prim &q, V p, V n, Mat &m) override { V c = hex(0xFF3414); m.alb = c * .4f; m.emis = c * 2.2f; m.rough = .3f; m.f0 = 0; }
  void rayons(F t) {                                          // l'infrarouge : il descend jusqu'à la couche profonde et repart
    B.P.clear(); if (ir <= 0) return; const F X0[3] = {-.80f, -.14f, .52f}; F yd = .42f - .66f, top = 1.08f;
    for (int c = 0; c < 3; c++) { V A(X0[c] - .10f, top, .10f), M(X0[c] + .14f, yd, .06f), E(X0[c] + .38f, top, .10f); F L1 = len(M - A), f = (t - ir0 - .4f * c) * 1.5f; onde(B, A, M, .17f, .026f, t * 9, .0125f * ir, 1, 1, 0, f); if (f > L1) onde(B, M, E, .17f, .026f, t * 9 - TAU * L1 / .17f, .0125f * ir, 1, 1, 0, f - L1); }
    B.build(); }
};

// ══ dans un iridophore : le réseau triangulaire de cristaux de guanine, la lumière qui arrive et celle qui repart (modèle simplifié, échelle non respectée)
struct Reseau : Scene {
  Bvh B; enum { CRIS, PT, JAUNE }; std::vector<V> col; F a = 1, nappe = 0; V Cr, Cf; V cristal;
  static constexpr F CY = -2.15f, RC = .37f, YT = 4.45f, Y0 = 2.75f, Y1 = 3.25f, ZR = .55f; F ex = 0;
  void hit(const Ray &r, Hit &h) override { B.hit(r, h, 0); }
  bool occ(const Ray &r, F tm) override { Hit h; h.t = tm; if (!B.hit(r, h, 0)) return false; return B.P[h.sub].mat == CRIS; }      // l'onde et le voile jaune ne font pas d'ombre
  F sdf(int o, int s, V p, F t) override { return B.sdf(s, p, t); }
  void shade(const Ray &r, Hit &h, Mat &m) override {
    const Prim &q = B.P[h.sub]; m.nb = h.n; F c = clampf(dot(h.n, -r.d));
    if (q.mat == CRIS) { F id = h1((int)(q.k), 5, 9); V nac = V(.5f) + V(.5f * cosf(TAU * (c * 1.1f + id * .5f)), .5f * cosf(TAU * (c * 1.1f + id * .5f - .33f)), .5f * cosf(TAU * (c * 1.1f + id * .5f - .67f))); V perle = mix(V(.60f, .63f, .68f), nac, .16f); m.alb = mix(perle, Cr * .8f + V(.12f), .30f) * ((.72f + .28f * id) * mix(.22f, 1.f, sst(-3.2f, .1f, h.p.z))); m.rough = .13f; m.f0 = .12f; m.emis = Cr * ((.02f + .30f * powf(1 - c, 3)) * mix(.25f, 1.f, sst(-3.f, .1f, h.p.z))); m.nb = bumpN(h.n, h.p, 5.f, .04f, 2); return; }
    if (q.mat == JAUNE) { Cel k = cellule(h.p.x, h.p.y + h.p.z * .4f, 1.1f, 2.4f, 61); F id, w = worley(h.p * 7.f, id); m.kind = GEL; m.alb = mix(hex(0xF0B818), hex(0xFFD84A), sst(0.f, .3f, w)) * mix(.55f, 1.f, sst(.03f, .14f, k.e)); m.tr = .62f + .2f * sst(.12f, .02f, k.e); return; }
    V e = col[(int)q.k]; m.alb = V(0); m.f0 = 0; m.emis = e * (1.35f + .5f * c); }
  F haut() const { return CY + a * .866f * 3; }
  void setup(F t) {
    a = 1.12f * (1 + .43f * eio(seg01(t, voix::n10 + 1.6f, voix::n10 + 3.8f)));       // au repos, l'écart est environ 30 % plus petit qu'excité (1 / 0,7 ≈ 1,43)
    nappe = eout(seg01(t, voix::n09 - .3f, voix::n09 + .6f));
    ex = sst(voix::n10 + 2.0f, voix::n10 + 3.9f, t); Cr = mix(hex(0x2F6BFF), hex(0xFF6420), ex); Cf = mix(hex(0x3FD45E), hex(0xFFA522), ex);
    col = {V(1.f, .97f, .90f), Cr, Cf};
    B.P.clear(); if (B.S.empty()) { Shape s; auto add = [&](V n, F d) { s.n.push_back(norm(n)); s.d.push_back(d); }; for (int i = 0; i < 3; i++) for (int g = -1; g < 2; g += 2) { V n(0); n[i] = (F)g; add(n, 1); } s.rad = 1.75f; B.S.push_back(s);
      for (int v = 0; v < 4; v++) { Shape c; auto ad = [&](V n, F d) { c.n.push_back(norm(n)); c.d.push_back(d); }; int q = 0; auto j = [&] { return .22f * (h1(v, q++, 77) - .5f); }; for (int i = -1; i < 2; i += 2) for (int k = -1; k < 2; k += 2) for (int l = -1; l < 2; l += 2) ad(V(i + j(), k + j(), l + j()), .80f + j() * .35f); for (int i = -1; i < 2; i += 2) { ad(V(i, j(), j()), .90f + j() * .3f); ad(V(j(), i, j()), .90f + j() * .3f); ad(V(j(), j(), i), .90f + j() * .3f); } c.rad = 1.25f; B.S.push_back(c); } }
    int nc = 0; for (int l = 0; l < 4; l++) for (int j = -5; j <= 3; j++) for (int i = -6; i <= 6; i++) { Prim p; p.type = POLY; p.shape = 1 + (nc % 4); p.r = RC; p.mat = CRIS; p.k = nc; F q = nc * 1.7f; rotP(p, .5f * sinf(q), q, .5f * cosf(q * 1.3f)); p.c = V(a * (i + .5f * (j & 1) + .5f * (l & 1)), CY + a * .866f * (j + .333f * (l & 1)), -a * .82f * l) + V(.03f * sinf(q), .03f * cosf(q * 2), 0); nc++; B.P.push_back(p); }
    cristal = V(a * -1.5f + (CY > 0), CY + a * .866f * 1, RC * .9f);
    if (nappe > .01f) { Prim p; p.type = POLY; p.shape = 0; p.r = 1; p.sc = V(4.2f, (Y1 - Y0) / 2 * nappe, .9f); p.c = V(0, (Y0 + Y1) / 2, 0); p.mat = JAUNE; B.P.push_back(p); }
    F on = sst(voix::n07, voix::n07 + .4f, t); if (on > 0) {            // l'onde blanche arrive ; une onde de couleur repart de chacune des trois premières rangées, en phase
      F lam = mix(.62f, .90f, ex), v = 3.0f, f = (t - voix::n07) * v, ph = t * 7; V I(.62f, haut() + .10f, ZR), A(-.40f, haut() + 6.0f, ZR);      /* le rayon blanc arrive presque droit : il passe à droite de l'étiquette « Yellow pigment » */ F L1 = len(I - A); onde(B, A, I, .74f, .15f, ph, .055f * on, PT, 0, L1 - (YT - I.y) / ((A.y - I.y) / L1), f, V(0, 0, 1), 1.1f);
      for (int k = 0; k < 3; k++) { F y = haut() + .10f - k * a * .866f; V D(.70f + .30f * k, y, ZR), E(2.95f + .30f * k, y + 6.2f, ZR); F g = f - L1 - .5f * k, L2 = len(E - D), cy = (E.y - D.y) / L2, sa = (Y0 - y) / cy, sb = (Y1 - y) / cy, st = (YT - y) / cy; if (g <= 0) continue; F r = .046f * on; bool n = nappe > .5f; onde(B, D, E, lam, .13f, ph, r, PT, 1, 0, n ? min(g, sa) : min(g, st), V(0, 0, 1), .25f, n ? .25f : clampf(1.1f + (st - g), .25f, 1.1f)); if (n) onde(B, D, E, lam, .13f, ph, r, PT, 2, sb, min(g, st), V(0, 0, 1), .25f, clampf(1.1f + (st - g), .25f, 1.1f)); } }
    B.build(); }
  V milieu() const { F y = haut() + .1f; return mix(V(.70f, y, ZR), V(2.95f, y + 6.2f, ZR), .30f); }
};

// ══ le film
struct Cameleon : Film {
  void prepare() override { if (!LITE) kam::KD().build(); }
  std::vector<Coupe> coupes() override { return {{0, 0}, {voix::n04f + .25f, .5f}, {28.6f, .5f}, {voix::n11 - .35f, .45f}, {voix::n13 - .45f, .5f}}; }
  Cam cam(int k, F t) override {
    V flanc = kam::monde(V(.08f, -.02f, .27f));
    switch (k) {
      case 0: return camKeys({{0, V(-.03f, -.15f, 0), 15.4f, 7, 30, -.09f}, {voix::n02, V(-.03f, -.15f, 0), 15.0f, 6, 20, -.04f}, {voix::n03 + 2, V(-.03f, -.15f, 0), 14.8f, 5, 9, -.02f}, {voix::n04, V(0, -.12f, 0), 14.2f, 4, 4, -.01f}, {voix::n04f + .6f, flanc, 3.2f, 4, 2, 0}}, t, .003f);
      case 1: return camKeys({{voix::n04f, V(0, .3f, 0), 8.2f, 58, 24, -.02f}, {voix::n05 + .4f, V(0, .26f, 0), 7.8f, 50, 20, -.02f}, {voix::n05 + 2.6f, V(0, .1f, 0), 7.2f, 12, 10, -.02f}, {voix::n06 + 1.8f, V(0, .12f, 0), 6.6f, 8, 4, -.02f}, {28.9f, V(-.1f, .12f, 0), 2.2f, 4, 0, 0}}, t, .003f);
      case 2: return camKeys({{28.4f, V(-.6f, -.6f, 0), 7.f, 8, -12, 0}, {voix::n07, V(0, .9f, 0), 16.5f, 5, -6, -.02f}, {voix::n09 - .6f, V(0, 1.5f, 0), 18.5f, 4, -2, -.02f}, {voix::n10, V(0, 1.6f, 0), 19.f, 4, 3, -.02f}, {voix::n11, V(0, 1.7f, 0), 19.5f, 4, 8, -.02f}}, t, .002f);
      case 3: return camKeys({{voix::n11 - .5f, V(.05f, .5f, 0), 8.4f, 18, -16, -.02f}, {voix::n11 + 1.6f, V(.05f, .38f, 0), 7.2f, 5, -8, -.02f}, {voix::n13, V(.05f, .34f, 0), 6.9f, 4, -2, -.02f}}, t, .003f);
      default: return camKeys({{voix::n13 - .6f, V(-.03f, -.12f, 0), 15.4f, 7, -14, -.03f}, {EDIT, V(-.03f, -.12f, 0), 14.8f, 5, 8, -.03f}}, t, .003f);
    }
  }
  static F teinte0(F t) { return sst(voix::n03 + 1.0f, voix::n03 + 4.2f, t) * (1 - sst(voix::n04 + .6f, voix::n04 + 2.8f, t)); }      // vert → orange (accéléré), puis retour au vert
  void plan(int k, F t, Layer &l) override {
    if (k == 0 || k == 4) {
      auto s = std::make_unique<Kameleon>(); s->k = k == 0 ? teinte0(t) : sst(voix::n13 + 1.9f, voix::n13 + 3.3f, t); studio(*s, 1.7f);
      l.an.push_back({"cameleon", kam::monde(V(.05f, .08f, .27f))}); l.s = std::move(s); return; }
    if (k == 2) {
      auto s = std::make_unique<Reseau>(); s->setup(t); V T(0, 1, 0); s->light(quad(V(-9, 10, 12), T, 6, 5, V(1.f, .93f, .84f) * 9)); s->light(quad(V(10, 4, -8), T, 3, 9, V(.72f, .86f, 1.f) * 10)); s->light(quad(V(6, -2, 12), T, 4, 6, V(.9f, .94f, 1.f) * 2.5f)); s->amb = V(.10f, .10f, .12f);
      l.bg = .8f; l.bgt = s->Cr * (.16f * sst(voix::n07, voix::n07 + 1.f, t));
      l.an.push_back({"guanine", s->cristal}); l.an.push_back({"reflet", s->milieu()}); l.an.push_back({"jaune", V(-1.9f, (Reseau::Y0 + Reseau::Y1) / 2, .5f)}); l.s = std::move(s); return; }
    auto s = std::make_unique<Peau>(); studio(*s, 1.1f);
    if (k == 1) { s->zc = t < voix::n05 + .35f ? 9.f : mix(1.0f, 0.f, eio(seg01(t, voix::n05 + .35f, voix::n05 + 1.6f))); s->etat = 0;
      l.an.push_back({"xantho", V(.42f, .45f - .11f, 0)}); l.an.push_back({"irido", V(-.38f, .45f - .30f, 0)}); }
    if (k == 3) { s->zc = 0; s->ir0 = voix::n11 + .6f; s->ir = sst(s->ir0, s->ir0 + .3f, t); s->rayons(t); if (s->ir > 0) s->amb = V(.12f);
      l.an.push_back({"profond", V(-.45f, .45f - .72f, 0)}); l.an.push_back({"infra", V(.16f, .45f - .58f, .07f)}); }
    l.s = std::move(s); }
  CarteFin fin() override {      // deux moitiés du morceau de peau, et sa lame mince
    CarteFin c; for (int k = 0; k < 2; k++) { auto g = std::make_unique<Peau>(); g->sc = .62f; g->lo = g->lo * .62f; g->hi = g->hi * .62f; if (k) g->zmin = .03f; else g->zc = -.03f; c.moitie[k] = std::move(g); } c.ecart = 2.25f; c.haut = .6f; c.zoom = .72f; c.dy = 0;
    c.tranche = [](V q, V &col, F &th) -> F { q.z = 0; F s = max(fabsf(q.x) - 1.3f, max(q.y - Peau::top(q.x, 0), -.75f - q.y)); if (s < 0) col = Peau::couche(q, 0, th); return s; };
    return c; }
};
Film *creerFilm() { return new Cameleon; }
