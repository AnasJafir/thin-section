// Thin Section L03 · What happens inside a volcano before it erupts? (16:9, ~5 min 20)
// Plans : 0 la bouteille de soda ; 1 le volcan coupé (la roche fond, la chambre, la montée) ; 2 les bulles (fluide / collant) ;
//         3 deux éruptions côte à côte ; 4 la surveillance ; 5 la ponce. Puis la carte de fin (ponce + lame mince).
// Tous les instants suivent la voix : voix::n05 (début de la phrase n05), voix::n05f (sa fin), EDIT (carte de fin).
#pragma once
#include "scene_sdf.h"

// ── outils communs
inline Shape boite() { Shape s; for (int i = 0; i < 3; i++) for (int k = -1; k < 2; k += 2) { V n(0); n[i] = (F)k; s.n.push_back(n); s.d.push_back(1); } s.rad = 1.8f; return s; }
inline Cam camO(const std::vector<CK> &K, F t, F ox, F ap = .002f) { Cam c = camKeys(K, t, ap); c.ox = ox; return c; }
inline V rotZ(V p, F a) { F c = cosf(a), s = sinf(a); return V(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
inline F fr(F x) { return x - floorf(x); }
// le magma, en code couleur (modèle simplifié) : croûte rouge sombre, cœur orange vif, qui bouge lentement
inline void magma(V p, Mat &m, F heat, F t, F flow = .15f) {
  V q(p.x * .8f + p.y * .6f, -p.x * .6f + p.y * .8f - t * flow, p.z + t * .07f); q = q * 2.6f; q = q + V(vnoise(q * .7f + V(3)), vnoise(q * .7f + V(7)), 0) * .8f;      // axes tournés et domaine déformé : pas de carreaux
  F n = fbm(q, 4); F k = sst(-.45f, .5f, n);
  V c = mix(hex(0x7A1C08), hex(0xFFA43A), k); m.kind = DIFF; m.alb = c * .55f; m.emis = c * (heat * (.5f + 2.2f * k * k)); m.rough = .4f; m.f0 = .03f; }
// la roche de la croûte, en couches (modèle simplifié, aucune couche réelle n'est nommée)
inline V roche(V p) {
  F y = p.y + .11f * fbm(V(p.x * .7f, p.y * 1.1f, p.z * .7f + 3), 3); int b = (int)floorf(y * 2.4f); F r = h1(b + 40, 7);
  V c = r < .25f ? hex(0x6B5F55) : r < .5f ? hex(0x8C7C68) : r < .75f ? hex(0x5A5550) : hex(0x9C8B72); c = c * (.86f + .28f * fbm(p * 7.f, 2));
  return mix(c, c * V(.72f, .70f, .74f), sst(-.4f, -3.4f, p.y)); }
inline void objetCommun(const Prim &q, V p, V n, Mat &m) {     // mat : 0 éclair de séisme, 1 instrument, 2 antenne / blanc, 3 panneau solaire, 4 gaz, 5 bulle, 6 mousse, 7 cendre, 8 bloc, 9 gouttes de lave
  m.kind = DIFF; m.rough = .4f; m.f0 = .04f;
  switch (q.mat) {
    case 0: m.alb = hex(0xFFD27A) * .6f; m.emis = hex(0xFFC060) * (4.f * q.k); return;
    case 1: m.alb = hex(0xF2C14E); m.rough = .35f; return;
    case 2: m.alb = V(.85f); m.rough = .3f; return;
    case 3: m.alb = hex(0x2E4E8C); m.rough = .15f; m.f0 = .12f; return;
    case 4: m.alb = V(.62f, .64f, .66f); m.rough = 1; m.nb = bumpN(n, p, 3, .25f, 2); return;
    case 5: m.alb = hex(0xF4EEDF) * .82f; m.rough = .12f; m.f0 = .09f; m.emis = hex(0xFFD9A0) * (.10f * q.k); return;
    case 6: m.alb = V(.92f, .9f, .86f); m.rough = .7f; m.nb = bumpN(n, p, 14, .15f, 1); return;
    case 7: { F g = .5f + .7f * fbm(p * 3.f, 2); m.alb = mix(hex(0x4A4540), hex(0x8A8278), clampf(g)); m.rough = 1; m.f0 = .02f; m.nb = bumpN(n, p, 2.5f, .35f, 2); m.emis = hex(0xFF6A1E) * (q.k * sst(.2f, -.6f, n.y)); return; }
    case 8: m.alb = hex(0x3B3633); m.rough = .8f; m.nb = bumpN(n, p, 30, .5f, 2); m.emis = hex(0xFF7A2A) * (.35f * q.k); return;
    default: m.alb = hex(0xFFB04A) * .5f; m.emis = hex(0xFFB04A) * 3.f; return;
  }
}

// ── plan 0 : la bouteille de boisson gazeuse (la comparaison du British Geological Survey)
struct Bouteille : SdfScene {
  F ang = 0, capUp = 0, capX = 0; V piv = V(0, -.9f, 0);
  Bouteille() { lo = V(-1.f, -1.2f, -1.f); hi = V(1.f, 1.9f, 1.f); pas = .8f; }
  static F R(F y) { if (y < .40f) return .42f; if (y < .95f) { F u = (y - .40f) / .55f; return mix(.42f, .14f, u * u * (3 - 2 * u)); } return .14f; }
  static F outer(V q) { F r = sqrtf(q.x * q.x + q.z * q.z); return smax((r - R(q.y)) * .72f, -1.f - q.y, .08f); }
  V loc(V p) const { return rotZ(p - piv, -ang) + piv; }
  F shell(V q) const { F o = max(outer(q), q.y - 1.32f); return max(fabsf(o) - .022f, q.y - 1.31f); }
  F liquid(V q) const { return max(outer(q) + .03f, q.y - .70f); }
  F cap(V q) const { V c = q - V(capX, capUp, 0); F r = sqrtf(c.x * c.x + c.z * c.z); return max(r - .17f, fabsf(c.y - 1.34f) - .09f); }
  inline static thread_local bool sansVerre = false;      // les ombres traversent le verre (sinon le liquide reste noir)
  F forme(V p) override { V q = loc(p); F d = min(liquid(q), cap(q)); return sansVerre ? d : min(shell(q), d); }
  bool occ(const Ray &r, F tm) override { sansVerre = true; bool o = SdfScene::occ(r, tm); sansVerre = false; return o; }
  void matiere(V p, int face, V n, Mat &m) override {
    V q = loc(p); F a = shell(q), b = liquid(q), c = cap(q);
    if (c <= a && c <= b) { m.kind = DIFF; m.alb = hex(0xC8302A); m.rough = .35f; m.f0 = .05f; m.nb = bumpN(n, p, 40, .06f, 1); return; }
    if (b < a) { m.kind = SSS; m.alb = hex(0xD9932F); m.mfp = .09f; m.rough = .08f; m.f0 = .03f; if (face == COUPE) m.alb = m.alb * (.93f + .1f * fbm(q * 9.f, 2)); return; }
    m.kind = DIFF; m.alb = hex(0x1F5A36) * (face == DEHORS ? 1.f : 1.6f); m.f0 = .08f; m.rough = .06f;      // verre vert, opaque ici
  }
  void objet(const Prim &q, V p, V n, Mat &m) override { objetCommun(q, p, n, m); }
  void setup(F t) {      // secousse, bulles qui naissent et montent, capsule qui saute, mousse
    F env = R01(t, voix::n03 + 2.4f, voix::n03 + 2.9f) * (1 - R01(t, voix::n03f - .2f, voix::n03f + .4f)); ang = .26f * sinf(t * 15.f) * env;
    F pop = seg01(t, voix::n04 + .35f, voix::n04 + 1.1f); capUp = 2.2f * eout(pop); capX = .5f * pop; B.P.clear();
    F b0 = voix::n03 + 2.6f; if (t > b0) for (int i = 0; i < 70; i++) {      // bulles dans le liquide, sur la face coupée
      F x = (h1(i, 1, 3) - .5f) * .66f, tb = b0 + 1.6f * h1(i, 2, 3), u = t - tb; if (u < 0) continue; F y = -.9f + 1.55f * fr(h1(i, 3, 3) + u * (.25f + .25f * h1(i, 4, 3))); if (y > .66f) continue; F r = (.018f + .025f * h1(i, 5, 3)) * sst(0, .3f, u);
      F lim = R(y) - .06f - r; x = clampf(x, -lim, lim); V c = rotZ(V(x, y, -r * .2f) - piv, ang) + piv; Prim pr; pr.c = c; pr.r = r; pr.mat = 5; pr.k = 0; B.P.push_back(pr); }
    if (t > voix::n04 + .4f) for (int i = 0; i < 130; i++) {      // la mousse jaillit du goulot
      F tb = voix::n04 + .4f + 2.6f * h1(i, 1, 4), u = t - tb; if (u < 0 || u > 2.2f) continue; F a = TAU * h1(i, 2, 4), sp = .25f + .35f * h1(i, 3, 4), v = 2.6f + 1.4f * h1(i, 4, 4);
      V c(cosf(a) * sp * u, 1.33f + v * u - 1.6f * u * u, sinf(a) * sp * u * .6f); F r = (.05f + .06f * h1(i, 5, 4)) * (1 + .8f * u) * sst(2.2f, 1.6f, u); Prim pr; pr.c = c; pr.r = r; pr.mat = 6; pr.vel = V(cosf(a) * sp, v - 3.2f * u, 0); B.P.push_back(pr); }
    if (!LITE) B.build();
  }
};

// ── plans 1 et 4 : le volcan coupé en deux, posé sur un bloc de croûte. 1 unité ≈ quelques kilomètres, rien n'est à l'échelle.
struct Volcan : SdfScene {
  F swell = 0, cham = 0, fill = 0, melt = 0, rise = 0, lava = 0, T = 0, quake = 0, inst = 0, sat = 0, gas = 0, tilt = 0;
  struct Blob { V c; F r; }; std::vector<Blob> bl;
  static constexpr F XW = 3.6f, YB = -3.4f, ZD = 2.9f, YC = -1.8f, YF = 1.27f;
  Volcan() { lo = V(-3.7f, -3.5f, -3.f); hi = V(3.7f, 2.3f, 3.f); zc = 0; }
  static F cone(F r) { F h = r < 2.8f ? 1.85f * powf(1 - r / 2.8f, 1.5f) : 0; h = min(h, 1.5f); return h - .24f * (1 - sst(0, .3f, r)); }
  F top(F x, F z) const { F r = sqrtf(x * x + z * z); return cone(r) + swell * .34f * expf(-r * r / 1.6f) + .035f * vnoise(V(x * 2.3f, 0, z * 2.3f)); }
  F forme(V p) override { F d = (p.y - top(p.x, p.z)) * .55f; return max(d, max(fabsf(p.x) - XW, max(YB - p.y, fabsf(p.z) - ZD))); }
  F chamD(V p) const { F s = .25f + .75f * cham; F x = p.x / (1.25f * s), y = (p.y - YC) / (.44f * s); return (sqrtf(x * x + y * y) - 1) * .4f + .035f * fbm(V(p.x * 2.5f, p.y * 2.5f, 1), 2); }
  bool conduit(V p) const { F cx = .05f * sinf(p.y * 2.2f); return fabsf(p.x - cx) < .085f && p.y > YC && p.y < mix(YC, YF + .02f, fill); }
  F meltF(V p) const { F s = 0; for (auto &b : bl) { F dx = p.x - b.c.x, dy = p.y - b.c.y; s += expf(-(dx * dx + dy * dy) / (b.r * b.r)); } return s; }
  bool magmaAt(V p) const { return (cham > .01f && chamD(p) < 0) || conduit(p) || (bl.size() && meltF(p) > .55f); }
  void matiere(V p, int face, V n, Mat &m) override {
    m.kind = DIFF; m.rough = .85f; m.f0 = .03f;
    if (face == COUPE) { if (magmaAt(p)) { magma(p, m, 1.f, T); return; } m.alb = roche(p); F g = bl.size() ? meltF(p) : 0; if (g > .2f) m.alb = mix(m.alb, hex(0x9A4A22), sst(.2f, .55f, g) * .6f); return; }
    if (p.y < -.04f && fabsf(n.y) < .6f) { m.alb = roche(p); m.nb = bumpN(n, p, 6, .12f, 2); m.f0 = 0; m.rough = 1; return; }
    F r = sqrtf(p.x * p.x + p.z * p.z), g = fbm(p * 4.f, 3); V c = mix(hex(0x55504B), hex(0x8A8178), clampf(.5f + .8f * g));
    c = mix(mix(hex(0x5F5C45), hex(0x7D7655), clampf(.5f + g)), c, 1 - sst(2.3f, 2.85f, r)); m.alb = c; m.nb = bumpN(n, p, 7, .18f, 2); m.f0 = 0; m.rough = 1;
    if (lava > 0 && r < .3f && p.y > YF - .06f) magma(p, m, lava, T, .4f);
  }
  void objet(const Prim &q, V p, V n, Mat &m) override { objetCommun(q, p, n, m); }
  V surf(F x, F z) const { return V(x, top(x, z), z); }
  // instruments : sismomètres, stations GPS, inclinomètre, satellite (modèles simplifiés)
  V seis[2] = {V(-1.9f, 0, -.9f), V(1.55f, 0, -1.25f)}, gps[2] = {V(-.95f, 0, -.55f), V(1.05f, 0, -.45f)}, tm = V(-2.45f, 0, -.35f), satP = V(1.35f, 3.25f, -.9f);
  void addBox(V c, V sc, int mat, F rx = 0, F ry = 0, F rz = 0) { Prim p; p.type = POLY; p.shape = 0; p.r = 1; p.sc = sc; p.c = c; p.mat = mat; rotP(p, rx, ry, rz); B.P.push_back(p); }
  void addS(V c, F r, int mat, F k = 1) { if (r < 1e-3f) return; Prim p; p.c = c; p.r = r; p.mat = mat; p.k = k; B.P.push_back(p); }
  void setup(F t) {
    T = t; B.P.clear(); if (B.S.empty()) B.S.push_back(boite());
    for (int i = 0; i < 2; i++) { seis[i].y = top(seis[i].x, seis[i].z); gps[i].y = top(gps[i].x, gps[i].z); } tm.y = top(tm.x, tm.z);
    if (quake > 0) for (int i = 0; i < 40; i++) {      // séismes : des éclairs brefs autour de la chambre et le long du conduit
      F per = 1.1f + 1.3f * h1(i, 1, 9), u = fr(t / per + h1(i, 2, 9)); if (u > .22f) continue; F k = sst(0, .03f, u) * sst(.22f, .08f, u) * quake; F a = TAU * h1(i, 3, 9);
      V c = i < 28 ? V(cosf(a) * (1.25f * (.25f + .75f * cham) + .18f + .2f * h1(i, 4, 9)), YC + sinf(a) * (.44f * (.25f + .75f * cham) + .14f), .03f) : V((h1(i, 5, 9) - .5f) * .6f, mix(YC + .5f, YF - .3f, h1(i, 6, 9)), .03f);
      addS(c, .035f + .035f * k, 0, k); }
    if (inst > 0) { F s = sst(0, 1, inst);
      for (int i = 0; i < 2; i++) { addBox(seis[i] + V(0, .05f * s, 0), V(.085f, .05f, .085f) * s, 1); addBox(gps[i] + V(0, .2f * s, 0), V(.016f, .2f, .016f) * s, 2); addBox(gps[i] + V(0, .41f * s, 0), V(.07f, .018f, .07f) * s, 1); }
      if (tilt > 0) addBox(tm + V(0, .02f, 0), V(.03f, .06f, .03f) * sst(0, 1, tilt), 1, 0, 0, .12f * sinf(t * 2.f) * tilt); }
    if (sat > 0) { V c = satP + V(.25f * sinf(t * .2f), 0, 0); F s = sst(0, 1, sat); addBox(c, V(.12f, .1f, .1f) * s, 1, 0, .4f, 0); addBox(c + V(.38f, 0, -.15f) * s, V(.24f, .008f, .1f) * s, 3, 0, .4f, 0); addBox(c - V(.38f, 0, -.15f) * s, V(.24f, .008f, .1f) * s, 3, 0, .4f, 0); }
    if (gas > 0) for (int i = 0; i < 34; i++) {      // le gaz qui sort du cratère (couleur pâle : le gaz est en réalité invisible, modèle simplifié)
      F u = fr(t * .13f + h1(i, 1, 11)); F a = TAU * h1(i, 2, 11), sp = .15f + .9f * u; V c(cosf(a) * sp * .5f + .35f * u * u, YF + .15f + 2.2f * u, -.25f + sinf(a) * sp * .4f); addS(c, (.07f + .22f * u) * gas * sst(0, .1f, u) * sst(1, .7f, u), 4); }
    bl.clear(); if (melt > 0) for (int i = 0; i < 24; i++) {      // la roche fond par endroits ; les gouttes se rejoignent et montent
      V b((h1(i, 1, 12) - .5f) * 5.6f, -3.25f + .5f * h1(i, 2, 12), 0); F d = h1(i, 3, 12) * .45f, u = eio(clampf((rise - d) / (1 - .45f))); V e(.9f * (h1(i, 4, 12) - .5f), YC - .05f, 0);
      Blob q; q.c = mix(b, e, u); q.c.x += .06f * sinf(t * .7f + i); q.r = (.06f + .16f * melt * (.6f + .4f * h1(i, 5, 12))) * (1 - .45f * u); bl.push_back(q); }
    if (!LITE) B.build();
  }
};

// ── plan 2 : deux colonnes de magma coupées en long. À gauche, un magma fluide ; à droite, un magma collant, riche en silice.
struct Bulles : SdfScene {
  F T = 0, diss = 0, chains = 0; std::vector<V> heroB; static constexpr F CX = 1.1f;
  Bulles() { lo = V(-2.f, -2.3f, -.7f); hi = V(2.f, 2.3f, .7f); zc = 0; }
  static F col(V p, F cx) { V q(fabsf(p.x - cx) - .72f, fabsf(p.y) - 2.05f, fabsf(p.z) - .5f); return len(V(max(q.x, 0.f), max(q.y, 0.f), max(q.z, 0.f))) + min(max(q.x, max(q.y, q.z)), 0.f) - .06f; }
  F forme(V p) override { return min(col(p, -CX), col(p, CX)); }
  void matiere(V p, int face, V n, Mat &m) override {
    bool L = p.x < 0;
    if (face != COUPE) { m.kind = DIFF; m.alb = L ? hex(0x3A2420) : hex(0x2A1E1C); m.rough = .7f; m.f0 = .04f; m.emis = hex(0xFF5A1E) * .06f; m.nb = bumpN(n, p, 5, .3f, 2); return; }
    if (L) magma(p, m, 1.05f, T, .9f); else { magma(p, m, .55f, T, .05f); m.emis = m.emis * V(1.f, .78f, .7f); }
    if (diss > .01f) { F s = .12f; F cx = floorf(p.x / s), cy = floorf(p.y / s); V c((cx + .2f + .6f * h1((int)cx, (int)cy, 21)) * s, (cy + .2f + .6f * h1((int)cx, (int)cy, 22)) * s, 0); F d = len(V(p.x - c.x, p.y - c.y, 0)); F k = sst(.014f, .007f, d) * diss * (h1((int)cx, (int)cy, 23) < .6f); m.emis = mix(m.emis, hex(0xE8F4FF) * 2.2f, k); m.alb = mix(m.alb, V(.8f), k); }
    if (!L) { F a = fabsf(fbm(V(p.x * 2.4f, p.y * 2.4f, 5), 3)), b = fabsf(fbm(V(p.x * 2.4f + 7, p.y * 2.4f, 9), 3)); F w = sst(.026f, .012f, min(a, b)) * (.35f + .65f * chains); m.emis = mix(m.emis, hex(0xFFE9B0) * 1.3f, w); m.alb = mix(m.alb, hex(0xE8D8B0) * .6f, w); }
  }
  void objet(const Prim &q, V p, V n, Mat &m) override { objetCommun(q, p, n, m); }
  void setup(F t) {
    T = t; B.P.clear(); heroB.assign(2, V(0)); F best[2] = {9, 9};
    diss = R01(t, voix::n18 + .5f, voix::n18 + 1.5f) * (1 - R01(t, voix::n21, voix::n21 + 3.f)); chains = R01(t, voix::n26, voix::n26 + 1.2f);
    for (int s = 0; s < 2; s++) for (int i = 0; i < (s ? 56 : 38); i++) {
      F cx = s ? CX : -CX, x = cx + (h1(i, 1, 30 + s) - .5f) * 1.2f, y0 = -1.9f + (s ? 3.55f : 3.8f) * h1(i, 2, 30 + s), tf = voix::n21 + .2f + 2.2f * (1.9f - y0) / 3.8f, g = sst(tf, tf + .7f, t); if (g <= 0) continue;
      F y = y0, vy = 0;
      if (!s) { F u = max(0.f, t - voix::n23 + .4f); vy = .42f + .22f * h1(i, 3, 30); y = -2.0f + fmodf(y0 + 2.0f + vy * u, 4.0f); if (y < y0 && u > 0) g = 1; }
      else { vy = .018f; y = y0 + vy * max(0.f, t - voix::n23); }
      F r = (.035f + .085f * (y + 2.1f) / 4.2f) * g; if (s) r *= 1 + .5f * R01(t, voix::n29, voix::n29f) * (.5f + .5f * h1(i, 4, 31));
      if (!s) r *= sst(2.06f, 1.86f, y) * sst(-2.05f, -1.9f, y); if (r < .004f) continue;
      F lim = .68f - r; x = cx + clampf(x - cx, -lim, lim); if (s) y = min(y, 1.98f - r);
      Prim p; p.c = V(x, y, -r * .15f); p.r = r; p.mat = 5; p.k = 1; p.vel = V(0, vy, 0); B.P.push_back(p);
      F d = len(V(x - cx * .9f, y - (s ? .9f : .3f), 0)); if (r > .05f && d < best[s]) best[s] = d, heroB[s] = p.c + V(0, 0, r * .8f); }
    if (!LITE) B.build();
  }
};

// ── plan 3 : deux éruptions côte à côte, coupées. À gauche un volcan bouclier (pentes douces, lave fluide) d'où sort une coulée ; à droite un volcan composite (pentes raides) qui explose.
struct Duo : SdfScene {
  F T = 0, flow = 0, boom = 0, teph = 0, pyro = 0, dome = 0, ashOut = 0; V front = V(0), heroT = V(0), heroP = V(0);
  static constexpr F XL = -2.7f, XR = 2.7f;
  Duo() { lo = V(-5.7f, -1.7f, -2.9f); hi = V(5.7f, 2.2f, 2.9f); zc = 0; }
  static F shield(F r) { F h = r < 2.5f ? .85f * powf(1 - r / 2.5f, 1.2f) : 0; return min(h, .70f) - .09f * (1 - sst(0, .34f, r)); }
  static F strato(F r) { F h = r < 1.9f ? 2.0f * powf(1 - r / 1.9f, 1.6f) : 0; return min(h, 1.72f) - .16f * (1 - sst(0, .2f, r)); }
  F top(F x, F z) const { F a = sqrtf((x - XL) * (x - XL) + z * z), b = sqrtf((x - XR) * (x - XR) + z * z); return max(shield(a), strato(b)) + dome * .34f * expf(-b * b / .045f) + .03f * vnoise(V(x * 2.5f, 0, z * 2.5f)); }
  F forme(V p) override { F d = (p.y - top(p.x, p.z)) * .5f; return max(d, max(fabsf(p.x) - 5.6f, max(-1.6f - p.y, fabsf(p.z) - 2.8f))); }
  static F zf(F x) { return -.55f + .16f * sinf(x * 1.7f); }
  F flowLen() const { return .2f + 2.1f * flow; }
  bool lavaFlow(V p) const { F s = XL - .25f - p.x; return s > -.3f && s < flowLen() && fabsf(p.z - zf(p.x)) < .13f + .05f * sinf(p.x * 5.f) && p.y > -.05f; }
  void matiere(V p, int face, V n, Mat &m) override {
    m.kind = DIFF; m.rough = .85f; m.f0 = .03f;
    if (face == COUPE) {
      F cl = .05f * sinf(p.y * 2.f), yl = shield(0) + .01f, yr = strato(0) + dome * .34f;
      if (fabsf(p.x - XL - cl) < .13f && p.y < yl) { magma(p, m, 1.1f, T, .9f); return; }
      if (fabsf(p.x - XR - cl) < .085f && p.y < yr) { magma(p, m, .5f + .6f * boom, T, .05f); F s = .07f, cx = floorf(p.x / s), cy = floorf(p.y / s); F rr = .012f + .014f * h1((int)cx, (int)cy, 52); V c((cx + .5f + .25f * (h1((int)cx, (int)cy, 50) - .5f)) * s, (cy + .5f + .25f * (h1((int)cx, (int)cy, 51) - .5f)) * s, 0); F d = len(V(p.x - c.x, p.y - c.y, 0)); F k = sst(rr + .005f, rr, d) * (1 - boom) * (h1((int)cx, (int)cy, 53) < .7f); m.alb = mix(m.alb, V(.75f), k); m.emis = mix(m.emis, hex(0xF4EEDF) * .4f, k); return; }
      F e1 = len(V((p.x - XL) / 1.f, (p.y + 1.25f) / .28f, 0)), e2 = len(V((p.x - XR) / .8f, (p.y + 1.25f) / .26f, 0)); if (e1 < 1 || e2 < 1) { magma(p, m, e1 < 1 ? 1.1f : .6f, T); return; }
      m.alb = roche(p * V(1, 1.6f, 1) + V(0, .5f, 0)); return; }
    if (p.y < -.04f && fabsf(n.y) < .6f) { m.alb = roche(p * V(1, 1.6f, 1) + V(0, .5f, 0)); m.nb = bumpN(n, p, 6, .12f, 2); m.f0 = 0; m.rough = 1; return; }
    F g = fbm(p * 4.f, 3); bool L = p.x < 0; V c = L ? mix(hex(0x2E2C2B), hex(0x57534F), clampf(.5f + .8f * g)) : mix(hex(0x6A645C), hex(0x9A9184), clampf(.5f + .8f * g));
    F a = sqrtf((p.x - XL) * (p.x - XL) + p.z * p.z), b = sqrtf((p.x - XR) * (p.x - XR) + p.z * p.z); c = mix(mix(hex(0x5F5C45), hex(0x7D7655), clampf(.5f + g)), c, 1 - sst(.2f, .02f, max(shield(a), strato(b)))); m.alb = c; m.nb = bumpN(n, p, 7, .18f, 2); m.f0 = 0; m.rough = 1;
    if (flow > 0 && lavaFlow(p)) { magma(p, m, 1.6f, T, 0); F cr = fbm(V(p.x * 9.f + T * .5f, 0, p.z * 9.f), 2); m.emis = m.emis * (.25f + .75f * sst(.3f, .05f, cr)); m.alb = mix(m.alb, hex(0x241E1C), .7f * sst(.1f, .35f, cr)); }
    if (a < .34f && p.y > .55f) magma(p, m, 1.1f, T, .3f);
    if (dome > .01f && b < .45f && p.y > 1.5f) { F k = fbm(p * 11.f, 2); m.alb = hex(0x3C3430); m.rough = .9f; m.emis = hex(0xFF6A1E) * (dome * 2.2f * sst(.07f, .0f, fabsf(k))); }
  }
  void objet(const Prim &q, V p, V n, Mat &m) override { objetCommun(q, p, n, m); }
  void addS(V c, F r, int mat, F k = 0, V vel = V(0)) { if (r < 1e-3f) return; Prim p; p.c = c; p.r = r; p.mat = mat; p.k = k; p.vel = vel; B.P.push_back(p); }
  void setup(F t) {
    T = t; B.P.clear(); if (B.S.empty()) B.S.push_back(boite());
    { F s = XL - .25f - (flowLen() - .05f); front = V(s, top(s, zf(s)) + .04f, zf(s)); }
    if (boom > 0) for (int i = 0; i < 130; i++) {      // la colonne de cendres, nourrie en continu depuis le cratère
      F u = fr((t - voix::n38) * .22f + h1(i, 1, 41)); if (t - voix::n38 < u * 4.5f) continue; F hgt = 3.9f * powf(u, .8f), w = .1f + .45f * u * u + .9f * sst(.7f, 1.f, u) * h1(i, 6, 41); F ang = TAU * h1(i, 3, 41), q = sqrtf(h1(i, 4, 41));
      V c(XR + cosf(ang) * w * q + .35f * u * u, 1.5f + hgt, sinf(ang) * w * q * .6f - .2f); F r = (.14f + .30f * u) * sst(0, .015f, u) * sst(1.f, .9f, u) * boom;
      if (ashOut > 0) { c.y += 1.4f * ashOut; c.x += 1.6f * ashOut * (.5f + h1(i, 5, 41)); r *= 1 - ashOut; } addS(c, r, 7, .9f * sst(.2f, 0, u) * (1 - ashOut), V(0, .9f, 0)); }
    if (teph > 0) { F best = -1; for (int i = 0; i < 26; i++) {      // les téphras : du grain de cendre au bloc
      F tb = voix::n39 - 1.f + 3.5f * h1(i, 1, 42), a = t - tb; if (a < 0) continue; F ang = (h1(i, 2, 42) - .5f) * 2.6f, v = 1.8f + 1.2f * h1(i, 3, 42); F vx = sinf(ang) * v * .6f, vy = cosf(ang) * v + 1.f, vz = -.3f * h1(i, 4, 42);
      F tl = (vy + sqrtf(vy * vy + 2 * 1.6f * .8f)) / 1.6f; F u = min(a, tl); V c(XR + vx * u, 1.7f + vy * u - .8f * u * u, -.2f + vz * u); F sz = i < 8 ? .012f : i < 18 ? .035f : .075f + .03f * h1(i, 5, 42); c.y = max(c.y, top(c.x, c.z) + sz * .6f);
      Prim p; p.r = sz; p.c = c; p.mat = 8; p.k = a < tl ? 1 : sst(tl + 2, tl, a); if (a < tl) p.vel = V(vx, vy - 1.6f * u, vz); B.P.push_back(p); if (sz > best && a > .8f && c.x > XR + .3f) best = sz, heroT = c; } }
    if (pyro > 0) for (int i = 0; i < 64; i++) {      // la nuée qui dévale le flanc droit
      F s = 2.6f * pyro * (.35f + .65f * h1(i, 1, 43)), x = XR + .2f + s, z = -.35f + (h1(i, 2, 43) - .5f) * (.3f + .5f * s / 2.6f); F r = (.09f + .14f * h1(i, 3, 43)) * (.6f + .4f * s / 2.6f) * sst(0, .15f, pyro) * (1 - ashOut);
      V c(x, top(x, z) + r * .7f + .2f * h1(i, 4, 43) * s / 2.6f, z); addS(c, r, 7, .9f, V(1.6f, 0, 0)); if (i == 0 || c.x > heroP.x) heroP = c; }
    if (!LITE) B.build();
  }
};

// ── plan 5 et carte de fin : la ponce, une roche pleine de bulles de gaz piégées
struct Ponce : SdfScene {
  Ponce() { lo = V(-1.6f, -1.2f, -1.2f); hi = V(1.6f, 1.2f, 1.2f); }
  static F noyau(V p) { return (len(V(p.x / 1.35f, p.y / .9f, p.z / 1.0f)) - 1) * .9f + .07f * fbm(p * 1.4f, 3); }
  F forme(V p) override { return noyau(p); }
  static F vide(V p, F &id) { F a; F d = worley(V(p.x * 6.f, p.y * 8.5f, p.z * 6.f), a); id = a; return d; }      // bulles étirées : 0 au bord d'une cellule
  void matiere(V p, int face, V n, Mat &m) override {
    m.kind = DIFF; m.rough = .8f; m.f0 = .03f; F id; F w = vide(p, id); F hole = sst(.40f - .12f * id, .50f - .12f * id, w);
    V c = mix(hex(0xD8D2C4), hex(0xEDE8DC), clampf(.5f + .9f * fbm(p * 6.f, 2)));
    if (face == DEHORS) { m.alb = mix(c, hex(0x8E877C), hole * .8f); m.nb = bumpN(n, p, 18, .5f, 2); return; }
    m.alb = mix(c, hex(0x4E4740), hole); m.rough = .9f;
  }
};

// ── le film
struct Volcano : Film {
  std::vector<Coupe> coupes() override { return {{0, 0}, {voix::n05 - .25f, .6f}, {voix::n18 - 1.7f, .5f}, {voix::n33 - 1.7f, .5f}, {voix::n43 - 1.7f, .5f}, {voix::n52 - 1.3f, .5f}}; }
  Cam cam(int k, F t) override {
    using namespace voix;
    switch (k) {
      case 0: return camO({{0, V(0, .25f, 0), 7.4f, 12, 32, -.01f}, {n02, V(0, .2f, 0), 7.0f, 10, 22, -.01f}, {n03, V(0, .15f, 0), 6.4f, 6, 6, -.01f}, {n04, V(0, .45f, 0), 6.9f, 6, 2, -.01f}, {n05, V(0, 1.f, 0), 7.8f, 4, -2, -.01f}}, t, .16f * (1 - sst(n03 - 1.f, n03, t)) + .02f);
      case 1: return camO({{n05 - .6f, V(0, -.6f, 0), 14.5f, 10, 26, -.02f}, {n06, V(0, -.8f, 0), 13.2f, 8, 10, -.02f}, {n06f + .4f, V(0, -.9f, 0), 12.6f, 6, 2, -.02f}, {n07, V(0, -2.55f, 0), 6.6f, 3, 0, -.02f}, {n10, V(0, -2.4f, 0), 6.8f, 3, -2, -.02f},
                          {n11 - 1.f, V(0, -1.6f, 0), 7.6f, 4, -2, -.02f}, {n12, V(0, -.5f, 0), 11.f, 17, 6, -.02f}, {n13, V(0, -1.2f, 0), 9.f, 8, 2, -.02f}, {n14, V(0, -.4f, 0), 11.5f, 14, 6, -.02f}, {n15, V(0, -.3f, 0), 10.5f, 10, 2, -.02f}, {n16, V(0, .9f, 0), 5.6f, 16, 4, -.02f}, {n17f, V(0, .6f, 0), 6.2f, 18, 8, -.02f}}, t, 0);
      case 2: return camO({{n18 - 2.f, V(0, 0, 0), 15.f, 4, 8, -.02f}, {n18, V(0, .1f, 0), 13.5f, 3, 4, -.02f}, {n19, V(-1.1f, .2f, 0), 7.5f, 2, 2, -.02f}, {n21, V(-.4f, .5f, 0), 9.5f, 3, 0, -.02f}, {n23, V(-1.1f, .4f, 0), 7.6f, 2, 4, -.02f}, {n24, V(1.1f, .3f, 0), 7.6f, 2, -4, -.02f},
                          {n25, V(1.1f, .4f, 0), 6.6f, 2, -2, -.02f}, {n27, V(0, .1f, 0), 13.f, 3, 0, -.02f}, {n29, V(1.1f, .6f, 0), 7.f, 2, -4, -.02f}, {n30, V(0, 0, 0), 13.2f, 3, 2, -.02f}, {n32f, V(0, .1f, 0), 12.6f, 3, -2, -.02f}}, t, 0);
      case 3: return camO({{n33 - 2.f, V(0, .4f, 0), 17.f, 12, 4, -.02f}, {n33, V(0, .5f, 0), 15.5f, 12, 2, -.02f}, {n34, V(-2.9f, .3f, -.3f), 8.4f, 20, 8, -.02f}, {n36f, V(-3.1f, .2f, -.4f), 8.f, 22, 4, -.02f}, {n37, V(2.6f, 1.f, -.2f), 8.8f, 12, -6, -.02f},
                          {n38, V(2.8f, 2.6f, -.2f), 13.5f, 8, -4, -.02f}, {n39, V(3.f, 2.2f, -.2f), 12.f, 10, -6, -.02f}, {n40, V(3.6f, 1.2f, -.3f), 10.f, 14, -10, -.02f}, {n41f, V(3.1f, 1.6f, -.2f), 10.5f, 12, -4, -.02f}, {n42, V(2.7f, 1.55f, -.1f), 5.4f, 24, -2, -.02f}, {n42f, V(2.7f, 1.5f, -.1f), 5.f, 26, 2, -.02f}}, t, 0);
      case 4: return camO({{n43 - 2.f, V(0, .2f, 0), 12.5f, 16, -14, -.02f}, {n43, V(0, .3f, 0), 11.5f, 14, -8, -.02f}, {n44, V(.2f, .3f, -.6f), 9.5f, 20, -4, -.02f}, {n45, V(0, .5f, -.5f), 8.5f, 24, 0, -.02f}, {n46, V(-1.4f, .4f, -.4f), 6.5f, 22, 6, -.02f},
                          {n47, V(.6f, 1.6f, -.6f), 11.f, 14, 0, -.02f}, {n48, V(.3f, 1.6f, -.3f), 9.f, 10, -2, -.02f}, {n49, V(0, -.7f, 0), 13.f, 10, -4, -.02f}, {n51f, V(0, -.7f, 0), 12.4f, 10, 4, -.02f}}, t, 0);
      default: return camO({{n52 - 1.6f, V(0, 0, 0), 9.8f, 22, -34, -.02f}, {n52 + 1.f, V(0, 0, 0), 8.4f, 16, -22, -.02f}, {EDIT, V(.1f, 0, 0), 7.8f, 12, -12, -.02f}}, t, 0);
    }
  }
  void plan(int k, F t, Layer &l) override {
    using namespace voix;
    if (k == 0) { auto s = std::make_unique<Bouteille>(); s->zc = n03 - .3f > t ? 9.f : mix(1.2f, 0.f, eio(seg01(t, n03 - .3f, n03 + .6f))); s->setup(t); studio(*s, 1.5f, 1.1f); l.an.push_back({"bulles", V(.12f, -.2f, 0)}); l.s = std::move(s); return; }
    if (k == 2) { auto s = std::make_unique<Bulles>(); s->setup(t); studio(*s, 3.f, .8f); l.bg = .8f;
      l.an.push_back({"dissous", V(-1.35f, -.3f, 0)}); l.an.push_back({"bulle", s->heroB[0]}); l.an.push_back({"fluide", V(-1.1f, 1.2f, 0)}); l.an.push_back({"collant", V(1.1f, -.6f, 0)}); l.an.push_back({"chaine", V(1.32f, .25f, 0)}); l.an.push_back({"bulleC", s->heroB[1]}); l.s = std::move(s); return; }
    if (k == 3) { auto s = std::make_unique<Duo>(); s->flow = R01(t, n34, n36f); s->boom = R01(t, n38, n38 + .8f); s->teph = R01(t, n39 - 1.f, n39); s->pyro = eout(seg01(t, n40, n40 + 5.f)); s->ashOut = R01(t, n41f - .5f, n42 + 1.5f); s->dome = R01(t, n42 + .5f, n42f); s->setup(t); studio(*s, 3.f, 1.f);
      l.an.push_back({"flow", s->front}); l.an.push_back({"tephra", s->heroT}); l.an.push_back({"pyro", s->heroP}); l.an.push_back({"dome", V(Duo::XR + .05f, 1.86f, -.05f)}); l.s = std::move(s); return; }
    if (k == 5) { auto s = std::make_unique<Ponce>(); s->zc = mix(1.3f, 0.f, eio(seg01(t, n52 - .6f, n52 + .6f))); studio(*s, 1.f, 1.f); l.an.push_back({"vesicule", V(.3f, .2f, 0)}); l.s = std::move(s); return; }
    auto s = std::make_unique<Volcan>(); Volcan &V0 = *s;
    if (k == 1) {
      V0.zc = mix(3.2f, 0.f, eio(seg01(t, n06 + .1f, n06 + 1.2f))); V0.melt = R01(t, n07 + .5f, n08); V0.rise = seg01(t, n10 - .5f, n11 + 2.f); V0.cham = R01(t, n11 - .5f, n11 + 2.5f); V0.swell = R01(t, n12 + 1.f, n12f); V0.quake = R01(t, n13, n13 + .6f) * (1 - R01(t, n15, n15 + 1.f));
      V0.inst = R01(t, n14, n14 + .8f); V0.fill = R01(t, n15, n16); V0.lava = R01(t, n16 - .4f, n16 + .4f); V0.setup(t); studio(*s, 2.6f, 1.f);
      l.an.push_back({"roche", V(-1.9f, -2.05f, 0)}); if (V0.bl.size()) l.an.push_back({"magma", V0.bl[3].c}); l.an.push_back({"chambre", V(.55f, Volcan::YC, 0)}); l.an.push_back({"vent", V(0, Volcan::YF, 0)});
    } else {
      V0.cham = 1; V0.fill = .62f + .1f * R01(t, n48, n49); V0.swell = R01(t, n45, n45 + 1.5f); V0.quake = R01(t, n44, n44 + .8f); V0.inst = R01(t, n43 + .3f, n44); V0.tilt = R01(t, n46, n46 + .6f); V0.sat = R01(t, n47 - .3f, n47 + .6f); V0.gas = R01(t, n48, n48 + 1.5f); V0.setup(t); studio(*s, 2.6f, 1.f);
      l.an.push_back({"seis", V0.seis[1] + V(0, .1f, 0)}); l.an.push_back({"gps", V0.gps[1] + V(0, .42f, 0)}); l.an.push_back({"tilt", V0.tm + V(0, .06f, 0)}); l.an.push_back({"sat", V0.satP}); l.an.push_back({"gaz", V(.5f, Volcan::YF + 1.3f, -.25f)});
    }
    l.s = std::move(s);
  }
  CarteFin fin() override {
    CarteFin c; for (int k = 0; k < 2; k++) { auto g = std::make_unique<Ponce>(); if (k) g->zmin = .03f; else g->zc = -.03f; c.moitie[k] = std::move(g); } c.ecart = 2.3f; c.haut = .6f; c.zoom = .72f; c.dy = 0;
    c.tranche = [](V q, V &col, F &th) -> F { F s = Ponce::noyau(q); if (s < 0) { F id; F w = Ponce::vide(q, id); F hole = sst(.40f - .12f * id, .50f - .12f * id, w); col = mix(hex(0xC9B796), V(.97f), hole); th = mix(.7f, .05f, hole); } return s; };
    return c; }
};
Film *creerFilm() { return new Volcano; }
