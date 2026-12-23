// Thin Section No. 012 · le hoquet. Un corps humain coupé de profil (corps/corps.h) : poumon gauche, diaphragme en dôme, trachée, larynx et cordes vocales ;
// puis le larynx vu d'en haut. Le cœur n'est pas dessiné, pour laisser voir le poumon (voir FACTS.md). Instants : voix::nXX (début d'une phrase), voix::nXXf (sa fin), EDIT.
#pragma once
#include "scene_sdf.h"
#include "corps/corps.h"

namespace hq {
inline F ell(V p, V c, V r) { V q = (p - c) / r; return (len(q) - 1) * min(r.x, min(r.y, r.z)); }
inline F capY(V p, F x, F z, F y0, F y1, F r) { return len(p - V(x, clampf(p.y, y0, y1), z)) - r; }
inline F caps(V p, V a, V b, F r) { V pa = p - a, ba = b - a; F h = clampf(dot(pa, ba) / dot(ba, ba)); return len(pa - ba * h) - r; }
inline F rcyl(V p, V c, F r, F hy, F e) { F a = len(V(p.x - c.x, 0, p.z - c.z)) - r + e, b = fabsf(p.y - c.y) - hy + e; return min(max(a, b), 0.f) + len(V(max(a, 0.f), max(b, 0.f), 0)) - e; }
// ── le temps : respiration calme, hoquets (secousse du diaphragme puis fermeture de la glotte), surbrillances
const F HIC[] = {3.02f, 24.55f, 27.05f, 34.05f, 37.15f, 38.90f, 40.20f, 41.35f, 66.85f}, HOLD[] = {.4f, .4f, .4f, 2.2f, .4f, .4f, .4f, .4f, .4f};      // HOLD : durée de la glotte fermée (le 4e reste fermé, pour qu'on le voie)
inline F inh(F t) { F u = fmodf(t - 14.2f + 44.f, 4.4f); return u < 1.8f ? eio(u / 1.8f) : u < 2.1f ? 1.f : u < 4.0f ? 1 - eio((u - 2.1f) / 1.9f) : 0.f; }      // poumons remplis, 0..1
inline F amp(F t) { return 1 - .75f * sst(21.6f, 22.4f, t) * (1 - sst(41.6f, 42.6f, t)); }      // pendant les hoquets, on respire à peine
inline F jerk(F t) { F s = 0; for (F h : HIC) s += sst(h, h + .07f, t) * (1 - sst(h + .22f, h + .9f, t)); return min(s, 1.f); }
inline F shut(F t) { F s = 0; for (int i = 0; i < 9; i++) { F h = HIC[i]; s += sst(h + .03f, h + .06f, t) * (1 - sst(h + HOLD[i], h + HOLD[i] + .35f, t)); } return min(s, 1.f); }
inline F vol(F t) { return amp(t) * inh(t) + .85f * jerk(t); }
inline F apex(F t) { return .10f - .22f * amp(t) * inh(t) - .17f * jerk(t); }
inline F glowD(F t) { return .55f * sst(6.0f, 6.6f, t) * (1 - sst(8.6f, 9.6f, t)) + sst(66.70f, 66.95f, t) * (1 - sst(68.2f, 69.0f, t)); }
inline F glowL(F t) { return sst(67.85f, 68.05f, t) * (1 - sst(69.4f, 70.4f, t)); }
}

// ── le corps : voir corps/corps.h. Une unité de scène = 20 cm.
// l'air, petites billes (image de pensée, pas des molécules) : entre par le nez, avance quand les poumons se remplissent ; celles au-dessus de la glotte s'arrêtent quand elle se ferme
inline V airPath(F s) { static const V P[] = {V(17.6f, 8.6f, -.55f), V(16.1f, 9.3f, -.55f), V(14.6f, 10.6f, -.45f), V(11.5f, 11.1f, -.3f), V(8.3f, 10.4f, -.3f), V(6.6f, 9.f, -.3f), V(6.15f, 7.f, -.3f), V(6.2f, 3.5f, -.3f), V(6.25f, .5f, -.22f), V(6.45f, -1.7f, -.12f), V(6.15f, -4.6f, -.3f), V(3.3f, -14.3f, -.3f), V(2.6f, -15.9f, -2.2f), V(1.7f, -17.4f, -4.2f)}; const int n = sizeof(P) / sizeof(V); static F L[n], T = [] { F t = 0; for (int i = 0; i + 1 < n; i++) t += L[i] = len(P[i + 1] - P[i]); return t; }(); F d = s * T; for (int i = 0; i + 1 < n; i++) { if (d <= L[i] || i == n - 2) return mix(P[i], P[i + 1], clampf(d / L[i])); d -= L[i]; } return P[n - 1]; }
inline void airOn(Corps &S, F t) {
  const int N = 34; F ph = .42f * hq::vol(t); F tc = -1; for (int i = 0; i < 9; i++) { F h = hq::HIC[i]; if (t > h + .045f && t < h + hq::HOLD[i] + .35f) tc = h + .045f; }
  for (int i = 0; i < N; i++) { F s = i / (F)N + ph; s -= floorf(s); V c = airPath(s); if (tc > 0) { F s0 = i / (F)N + .42f * hq::vol(tc); s0 -= floorf(s0); V c0 = airPath(s0); if (c0.y > -1.4f) c = c0; }
    if (fabsf(c.y + 1.74f) < .5f && S.gap < .15f) continue; Prim q; q.c = (c + V(.16f * sinf(i * 2.3f), .1f * sinf(i * 4.1f), .1f * sinf(i * 3.7f))) / anat::CM; q.r = .19f / anat::CM; S.B.P.push_back(q); } }
inline void bustLights(Scene &S, F force = 1) { S.L.clear(); S.lsum = 0; V T(.2f, -.4f, 0); S.light(quad(V(5.2f, 4.6f, 5.4f), T, 3.0f, 3.0f, V(1.f, .94f, .85f) * (17 * force))); S.light(quad(V(-5.6f, 3.4f, -3.4f), T, 2.6f, 5.f, V(.72f, .86f, 1.f) * (8 * force))); S.light(quad(V(-3.4f, 1.6f, 7.0f), T, 2.6f, 2.6f, V(1.f, .95f, .9f) * (4.5f * force))); S.amb = V(.10f, .10f, .11f) * force; }

// ── le larynx vu d'en haut, comme au laryngoscope (axe z vers le haut, l'avant en haut de l'image) : épiglotte, replis, bosses des aryténoïdes, bandes ventriculaires, et au fond les deux cordes vocales en V
struct Glotte : SdfScene {
  F g = .17f, serre = 0;      // demi-ouverture à l'arrière ; serre : 0 ouvert, 1 fermé (les aryténoïdes se rapprochent)
  static constexpr F ZC = -.70f;
  Glotte() { lo = V(-1.15f, -1.45f, -2.3f); hi = V(1.15f, 1.35f, .95f); pas = .85f; dn = .008f; }
  static F ro(V p, F a, F b, F y0) { return len(V(p.x / a, (p.y - y0) / b, 0)); }
  F corde(V p) const { F w = g * clampf((.44f - p.y) / .92f, 0, 1) + .003f, ax = fabsf(p.x), a = fabsf(p.z - ZC + .10f * sst(w, w + .3f, ax)) - .035f, b = w + .045f - ax; return max(min(max(a, b), 0.f) + len(V(max(a, 0.f), max(b, 0.f), 0)) - .045f, max(p.y - .50f, -.62f - p.y)); }
  F epi(V p) const { F y = p.y - .22f - .20f * clampf(p.z, -.2f, .9f), r = len(V(p.x * .92f, y, 0)), a = atan2f(fabsf(p.x), max(y, 1e-3f)); F lim = 1.12f - .85f * sst(.25f, .82f, p.z), d = fabsf(r - .60f - .05f * cosf(a * 3)) - .028f; d = smax(d, (a - lim) * .5f, .08f); d = smax(d, p.z - .74f, .06f); return y < 0 ? max(d, -y) : d; }
  static Grid &G(int k) { static Grid g[2]; return g[k]; }      // la muqueuse, ouverte et serrée : calculée une fois
  static void prepare() { for (int k = 0; k < 2; k++) { Glotte q; q.serre = k; G(k).build(V(-1.16f, -1.46f, -2.32f), V(1.16f, 1.36f, .98f), .0145f, [&](V p) { return q.muqueuse(p); }); } }
  F forme(V p) override { F d = G(0)(p); if (serre > 0) d = mix(d, G(1)(p), serre); return p.z < -.3f ? min(d, corde(p)) : d; }
  F muqueuse(V p) const {
    F ax = fabsf(p.x), r = ro(p, .52f, .80f, .0f), H = -.04f - .62f * sst(1.02f, .42f, r) + .17f * gauss((r - 1.06f) / .17f) * sst(1.0f, .2f, p.y) - .34f * gauss((r - 1.48f) / .22f) * sst(.75f, .1f, p.y) + .5f * sst(1.75f, 2.3f, r); H -= .16f * gauss(p.x / .055f) * sst(-.45f, -.62f, p.y) * sst(-1.05f, -.8f, p.y);
    F k = 1 - .30f * serre; F m = min(anat::ell(p, V(0, 0, 0), V(1)), 1e3f); m = 1e3f; { V q(ax, p.y, p.z); m = smin(anat::ell(q, V(.155f * k, -.74f, .02f), V(.115f, .14f, .16f)), anat::ell(q, V(.30f * k + .01f, -.62f, .03f), V(.10f, .12f, .15f)), .08f); }
    F d = smin((p.z - H) * .55f, m, .10f); 
    F t1 = (ro(p, .235f, .52f, -.02f) - 1) * .235f, t2 = (ro(p, .36f, .60f, -.02f) - 1) * .36f, sous = p.z - (ZC + .17f);      // le trou central, plus large sous les bandes ventriculaires
    F tr = (ro(p, .40f, .50f, -.05f) - 1) * .40f + .022f * cosf((p.z - ZC) * 26) * sst(ZC - .2f, ZC - .4f, p.z);
    d = smax(d, -t1, .06f); d = max(d, -smax(t2, sous, .06f)); if (p.z < ZC) d = max(min(d, 1e3f), -max(max(tr, p.z - ZC), -2.05f - p.z)); d = min(d, p.z + 2.05f);
    return min(d, smin(epi(p), max(d, .0f) + .03f, .10f)); }
  void matiere(V p, int face, V n, Mat &m) override {
    F n1 = fbm(p * 2.6f, 3), n2 = fbm(p * 9.f, 3); m.kind = DIFF; m.rough = .24f; m.f0 = .045f; m.nb = bumpN(n, p, 9.f, .05f, 2);
    V w(p.x + .10f * vnoise(p * 4.f), p.y + .10f * vnoise(p * 4.f + V(9)), p.z); F ve = sst(.05f, .012f, fabsf(vnoise(w * 5.2f))) * sst(-.1f, .35f, vnoise(p * 3.f + V(4)));      // petits vaisseaux
    if (corde(p) < .006f) { m.alb = mix(hex(0xF6E8D6), hex(0xFFF7EC), .5f + .5f * n1); m.alb = mix(m.alb, hex(0xDD9082), .8f * sst(.14f, .30f, fabsf(p.x) - g * clampf((.44f - p.y) / .92f, 0, 1))); m.rough = .16f; m.f0 = .055f; m.kind = DIFF; return; }
    F e = epi(p); V c = mix(hex(0xC9706A), hex(0xDE9489), .5f + .55f * n1); if (e < .02f) c = mix(c, hex(0xE9BFA0), .55f * sst(-.05f, .35f, p.z)); c = mix(c, hex(0xA83A3C), .55f * ve); F prof = sst(ZC, -1.7f, p.z); if (prof > 0) { c = mix(hex(0xC87C72), hex(0xE3C3B4), .5f + .5f * cosf((p.z - ZC) * 26)); c = c * (1 - .55f * prof); m.rough = .6f; m.f0 = 0; m.kind = DIFF; m.nb = n; } m.alb = c * (1 + .06f * n2); }
};

// la moitié droite du corps s'écarte pour ouvrir la vue : deux copies de la scène, comme sur la carte de fin
struct Ouvre : Scene {
  std::unique_ptr<Corps> g, d; V dp; F ang = 0; V piv = V(-.3f, 0, 0);
  V vers(V p) const { V q = p - dp - piv; F c = cosf(ang), s = sinf(ang); return V(q.x * c - q.z * s, q.y, q.x * s + q.z * c) + piv; } V dir(V q) const { F c = cosf(ang), s = sinf(ang); return V(q.x * c - q.z * s, q.y, q.x * s + q.z * c); } V inv(V q) const { F c = cosf(ang), s = -sinf(ang); return V(q.x * c - q.z * s, q.y, q.x * s + q.z * c); }
  void hit(const Ray &r, Hit &h) override { g->hit(r, h); if (d) { Hit k; k.t = h.t; Ray q{vers(r.o), dir(r.d), r.time}; d->hit(q, k); if (k.obj >= 0) { h = k; h.obj += 10; h.n = inv(k.n); } } }
  bool occ(const Ray &r, F tm) override { if (g->occ(r, tm)) return true; return d && d->occ(Ray{vers(r.o), dir(r.d), r.time}, tm); }
  F sdf(int o, int s, V p, F t) override { return o >= 10 ? d->sdf(o - 10, s, vers(p), t) : g->sdf(o, s, p, t); }
  V sdfN(int o, int s, V p, F t) override { return o >= 10 ? inv(d->sdfN(o - 10, s, vers(p), t)) : g->sdfN(o, s, p, t); }
  void shade(const Ray &r, Hit &h, Mat &m) override { if (h.obj < 10) { g->shade(r, h, m); return; } Hit k = h; k.obj -= 10; k.p = vers(h.p); k.n = dir(h.n); d->shade(Ray{vers(r.o), dir(r.d), r.time}, k, m); m.nb = inv(m.nb); }
};

struct Hoquet : Film {
  void prepare() override { anat::atlas().prepare("../corps/corps.bin", "../corps/coupe.txt"); if (!LITE) Glotte::prepare(); }
  std::vector<Coupe> coupes() override { return {{0, 0}, {13.0f, .40f}, {27.95f, .36f}, {32.95f, .36f}, {37.95f, .36f}, {53.4f, .50f}}; }
  Cam cam(int k, F t) override {
    switch (k) {
      case 0: return camKeys({{0, V(.18f, .05f, 0), 9.4f, 3, 47, -.20f}, {3.0f, V(.18f, .05f, 0), 9.0f, 3, 41, -.20f}, {voix::n02 + .2f, V(.18f, -.20f, 0), 10.0f, 3, 34, -.10f}, {voix::n02 + 2.2f, V(.30f, -.72f, 0), 11.0f, 3, 18, -.08f}, {voix::n02f, V(.42f, -.74f, 0), 10.9f, 4, 14, -.08f}, {12.0f, V(.42f, -.74f, 0), 10.8f, 4, 12, -.08f}, {13.4f, V(.18f, -.98f, 0), 6.8f, 5, 10, -.03f}}, t, .0022f);
      case 1: return camKeys({{12.6f, V(.16f, -.92f, 0), 6.6f, 6, 15, -.03f}, {21.f, V(.16f, -.96f, 0), 5.9f, 5, 9, -.03f}, {28.4f, V(.16f, -.98f, 0), 5.5f, 5, 5, -.03f}}, t, .0022f);
      case 2: return camKeys({{27.6f, V(0, .08f, -.1f), 5.4f, 7, 3, -.02f}, {30.6f, V(0, -.02f, -.4f), 4.9f, 2, 0, -.02f}, {33.3f, V(0, -.04f, -.5f), 4.2f, 1, 0, -.02f}}, t, .002f);
      case 3: return camKeys({{32.6f, V(.36f, .06f, 0), 2.1f, 4, 17, -.03f}, {38.3f, V(.33f, -.03f, 0), 1.45f, 3, 9, -.03f}}, t, .0025f);
      case 4: return camKeys({{37.6f, V(.16f, -.62f, 0), 11.0f, 5, 24, -.03f}, {45.f, V(.16f, -.60f, 0), 10.9f, 4, 17, -.03f}, {53.8f, V(.16f, -.58f, 0), 10.8f, 3, 10, -.03f}}, t, .0022f);
      default: return camKeys({{53.0f, V(.16f, -.60f, 0), 10.8f, 3, 6, -.03f}, {EDIT, V(.16f, -.64f, 0), 11.0f, 4, 18, -.03f}}, t, .0022f);
    }
  }
  static std::unique_ptr<Corps> corps(F t) { auto s = std::make_unique<Corps>(); s->souffle = hq::vol(t); s->gap = .33f * (1 - hq::shut(t)) + .004f; s->gD = hq::glowD(t); s->gL = hq::glowL(t); s->dy = (t < 5 ? .9f : .5f) * hq::jerk(t); return s; }
  void plan(int k, F t, Layer &l) override {
    if (k == 2) { auto s = std::make_unique<Glotte>(); F c = sst(31.88f, 31.93f, t) * (1 - sst(32.6f, 33.1f, t)); s->g = .003f + (.165f + .02f * hq::inh(t)) * (1 - c); s->serre = c; studio(*s, 1.1f, .55f); s->light(quad(V(.25f, .5f, 5.2f), V(0, -.1f, -.6f), .9f, .9f, V(1.f, .95f, .88f) * 32)); l.an.push_back({"cords", V(-.15f, -.10f, -.66f)}); l.an.push_back({"glottis", V(0, -.24f, -.70f)}); l.s = std::move(s); return; }
    F ouv = k == 0 ? seg01(t, voix::n02 + .15f, voix::n02 + 1.75f) : 1; auto s = corps(t); if (ouv > 0) s->zc = 0; s->yeux(); if (ouv > 0) airOn(*s, t); s->B.build();
    if (k == 0) { l.an.push_back({"lung", V(.34f, -.90f, -.20f)}); l.an.push_back({"diaphragm", V(.40f, (s->domeY(8.f, 0) - .4f) / anat::CM, 0)}); }
    if (k == 1) l.an.push_back({"dia2", V(.42f, (s->domeY(8.4f, 0) - .4f) / anat::CM, 0)});
    if (k == 3) l.an.push_back({"fold", V(.33f, -.087f, -.01f)});
    if (ouv <= 0) { s->entier = true; bustLights(*s); l.s = std::move(s); return; }
    if (ouv >= 1) { s->zc = 0; bustLights(*s); l.s = std::move(s); return; }
    auto o = std::make_unique<Ouvre>(); auto d = corps(t); d->zmin = 0; d->yeux(); d->B.build(); F e = eio(ouv); o->dp = V(-.35f * e - 3.2f * e * e, .0f, .9f * sst(0, .5f, e)); o->ang = -.9f * e; o->g = std::move(s); o->d = std::move(d); bustLights(*o); l.s = std::move(o); }
  CarteFin fin() override {      // les deux moitiés du corps, et la coupe de profil en lame mince
    CarteFin c; for (int k = 0; k < 2; k++) { auto b = std::make_unique<Corps>(); if (k) b->zmin = 0; else b->zc = 0; b->yeux(); b->B.build(); bustLights(*b); c.moitie[k] = std::move(b); } c.ecart = 2.3f; c.haut = 1.f; c.zoom = .92f; c.dy = .75f;
    c.tranche = [](V q, V &col, F &th) -> F { static Corps b; q.z = -.0005f; if (!(fabsf(q.x) < 1.f && q.y > -2.9f && q.y < 1.4f)) return 1; F s = b.forme(q); if (s < 0) { Mat m; b.matiere(q, SdfScene::COUPE, V(0, 0, 1), m); col = m.alb; th = .7f; } return s; };
    return c; }
};
Film *creerFilm() { return new Hoquet; }
