// Thin Section No. 012 · le hoquet. Un buste stylisé coupé de profil (plan z = 0) : poumons, diaphragme en dôme, trachée, larynx et cordes vocales ;
// puis le larynx vu d'en haut. Modèle simplifié : pas de côtes, de cœur ni d'organes du ventre dessinés un par un (voir FACTS.md).
// Axes du buste : x vers l'avant, y vers le haut, z vers la gauche du sujet. Instants : voix::nXX (début d'une phrase), voix::nXXf (sa fin), EDIT.
#pragma once
#include "scene_sdf.h"

namespace hq {
inline F ell(V p, V c, V r) { V q = (p - c) / r; return (len(q) - 1) * min(r.x, min(r.y, r.z)); }
inline F capY(V p, F x, F z, F y0, F y1, F r) { return len(p - V(x, clampf(p.y, y0, y1), z)) - r; }
inline F caps(V p, V a, V b, F r) { V pa = p - a, ba = b - a; F h = clampf(dot(pa, ba) / dot(ba, ba)); return len(pa - ba * h) - r; }
inline F rcyl(V p, V c, F r, F hy, F e) { F a = len(V(p.x - c.x, 0, p.z - c.z)) - r + e, b = fabsf(p.y - c.y) - hy + e; return min(max(a, b), 0.f) + len(V(max(a, 0.f), max(b, 0.f), 0)) - e; }
// ── le temps : respiration calme, hoquets (secousse du diaphragme puis fermeture de la glotte), surbrillances
const F HIC[] = {24.55f, 27.05f, 34.05f, 37.15f, 38.90f, 40.20f, 41.35f, 66.85f}, HOLD[] = {.4f, .4f, 2.2f, .4f, .4f, .4f, .4f, .4f};      // HOLD : durée de la glotte fermée (le 3e reste fermé, pour qu'on le voie)
inline F inh(F t) { F u = fmodf(t - 14.2f + 44.f, 4.4f); return u < 1.8f ? eio(u / 1.8f) : u < 2.1f ? 1.f : u < 4.0f ? 1 - eio((u - 2.1f) / 1.9f) : 0.f; }      // poumons remplis, 0..1
inline F amp(F t) { return 1 - .75f * sst(21.6f, 22.4f, t) * (1 - sst(41.6f, 42.6f, t)); }      // pendant les hoquets, on respire à peine
inline F jerk(F t) { F s = 0; for (F h : HIC) s += sst(h, h + .07f, t) * (1 - sst(h + .22f, h + .9f, t)); return min(s, 1.f); }
inline F shut(F t) { F s = 0; for (int i = 0; i < 8; i++) { F h = HIC[i]; s += sst(h + .03f, h + .06f, t) * (1 - sst(h + HOLD[i], h + HOLD[i] + .35f, t)); } return min(s, 1.f); }
inline F vol(F t) { return amp(t) * inh(t) + .85f * jerk(t); }
inline F apex(F t) { return .10f - .22f * amp(t) * inh(t) - .17f * jerk(t); }
inline F glowD(F t) { return .55f * sst(6.0f, 6.6f, t) * (1 - sst(8.6f, 9.6f, t)) + sst(66.70f, 66.95f, t) * (1 - sst(68.2f, 69.0f, t)); }
inline F glowL(F t) { return sst(67.85f, 68.05f, t) * (1 - sst(69.4f, 70.4f, t)); }
}

// ── le buste, coupé de profil
struct Buste : SdfScene {
  F ya = .10f, gap = .045f, gD = 0, gL = 0;      // sommet du dôme, demi-ouverture de la glotte, surbrillances
  static constexpr F W = .07f, E = -.45f;       // épaisseur de la paroi, bord du dôme
  enum { PEAU, PAROI, DIA, VENTRE, COU, POUMON, TRACHEE, MUQUEUSE, CORDE, LARYNX };
  Buste() { lo = V(-.7f, -1.5f, -1.25f); hi = V(.75f, 2.5f, 1.25f); }
  F torso(V p) const { F ch = hq::ell(p, V(.02f, .35f, 0), V(.46f, .90f, .82f)), sh = hq::ell(p, V(-.03f, 1.00f, 0), V(.33f, .25f, 1.00f)), be = hq::ell(p, V(.0f, -.74f, 0), V(.44f, .80f, .76f));
    return smin(smin(ch, sh, .22f), be, .32f); }
  F body(V p) const { V q(p.x, p.y, fabsf(p.z)); F ar = hq::caps(q, V(-.03f, .96f, .96f), V(.02f, -.40f, 1.02f), .16f), ne = hq::rcyl(p, V(.04f, 1.38f, 0), .19f, .34f, .04f),
    he = smin(smin(hq::ell(p, V(.05f, 1.98f, 0), V(.36f, .42f, .31f)), hq::ell(p, V(.22f, 1.76f, 0), V(.20f, .15f, .22f)), .10f), hq::ell(p, V(.41f, 1.99f, 0), V(.06f, .09f, .05f)), .05f);
    return max(smin(smin(smin(torso(p), ar, .10f), ne, .14f), he, .10f), -1.45f - p.y); }      // tronc, épaules, bras, cou, tête (menton et nez disent où est l'avant)
  F domeY(F x, F z) const { return E + (ya - E) * (1 - (x - .02f) * (x - .02f) / .25f - z * z / .6084f); }
  F hd(V p) const { F a = ya - E, dx = -a * 2 * (p.x - .02f) / .25f, dz = -a * 2 * p.z / .6084f, r2 = (p.x - .02f) * (p.x - .02f) / .25f + p.z * p.z / .6084f; return (p.y - (E + a * (1 - r2))) / sqrtf(1 + dx * dx + dz * dz); }      // hauteur au-dessus du diaphragme
  F cav(V p) const { return max(max(torso(p) + W, p.y - .92f), .035f - hd(p)); }
  F flesh(V p) const { return max(body(p), -cav(p)); }
  F lung(V p) const { V q(p.x, p.y, fabsf(p.z)); return max(max(hq::ell(q, V(0, .32f, .41f), V(.39f, .66f, .33f)), .045f - hd(p)), max(torso(p) + W + .015f, p.y - .90f)); }
  F tube(V p) const { V q(p.x, p.y, fabsf(p.z)); return min(hq::capY(p, .10f, 0, .62f, 1.f, .075f), hq::caps(q, V(.10f, .62f, 0), V(.04f, .46f, .30f), .055f)); }
  F lumen(V p) const { V q(p.x, p.y, fabsf(p.z)); F l = min(min(min(hq::capY(p, .10f, 0, .60f, 1.80f, .05f), hq::caps(p, V(.10f, 1.80f, 0), V(.46f, 1.89f, 0), .05f)), hq::ell(p, V(.10f, 1.40f, 0), V(.075f, .11f, .075f))), hq::caps(q, V(.10f, .62f, 0), V(.04f, .46f, .30f), .034f));
    F fold = max(max(fabsf(p.y - 1.40f) - .022f, gap - fabsf(p.z)), fabsf(p.x - .10f) - .09f); return max(l, -fold); }      // les cordes vocales : deux rebords qui laissent une fente
  F forme(V p) override { return max(min(min(flesh(p), lung(p)), tube(p)), -lumen(p)); }
  int tissu(V p, int face) const {
    F f = flesh(p), l = lung(p), t = tube(p), u = lumen(p), b = body(p), h = hd(p);
    if (face == DEHORS) { F a = fabsf(f), c = fabsf(l), d = fabsf(t), e = fabsf(u); if (e < a && e < c && e < d) return fabsf(p.y - 1.40f) < .035f && fabsf(p.x - .10f) < .1f ? CORDE : MUQUEUSE; if (c < a && c < d) return POUMON; if (d < a) return TRACHEE; if (fabsf(b) < .02f) return PEAU; if (fabsf(.035f - h) < .02f) return DIA; return PAROI; }
    if (l < 0 && l < f) return POUMON; if (t < 0 && f > 0) return TRACHEE; if (b > -.018f) return PEAU;
    if (fabsf(p.y - 1.40f) < .035f && fabsf(p.x - .10f) < .1f && u < .03f) return CORDE; if (u < .028f && p.y > .6f) return hq::ell(p, V(.10f, 1.40f, 0), V(.115f, .15f, .115f)) < 0 ? LARYNX : TRACHEE;
    if (b + W < 0 && fabsf(h) < .035f) return DIA; if (b + W < 0 && h < -.035f) return VENTRE; return p.y > .86f ? COU : PAROI; }
  void matiere(V p, int face, V n, Mat &m) override {
    int k = tissu(p, face); F nz = fbm(p * 7.f, 3); m.rough = .45f; m.f0 = .035f; m.kind = DIFF;
    switch (k) {
      case PEAU: m.alb = mix(hex(0xC79A80), hex(0xD8AE92), .5f + .5f * nz); m.rough = .55f; if (face == DEHORS) m.f0 = 0; break;      // peau mate : pas de reflet rasant (sinon un liseré piqué sur le bord)
      case PAROI: m.alb = mix(hex(0xA7545A), hex(0xBA6A68), .5f + .6f * nz); if (face == DEHORS) { m.alb = hex(0xD9A79F); m.rough = .25f; } break;      // paroi ; vue du dedans, la plèvre luisante
      case DIA: { F fib = .5f + .5f * sinf(atan2f(p.z, p.x - .02f) * 40 + 3 * nz); m.alb = mix(hex(0xB0333A), hex(0xCB4B4B), .35f + .3f * fib + .3f * nz); m.rough = face == DEHORS ? .28f : .4f; m.emis = hex(0xEE6C8A) * (.9f * gD); break; }
      case VENTRE: m.alb = mix(hex(0xC9A08A), hex(0xD7B39C), .5f + .6f * fbm(p * 4.f, 3)); break;
      case COU: m.alb = mix(hex(0xB56E6A), hex(0xC4807A), .5f + .6f * nz); break;
      case POUMON: { F id, w = worley(p * 22.f, id); m.alb = mix(hex(0xD98C92), hex(0xEFB0B2), .45f + .4f * nz + .25f * sst(.0f, .25f, w)); m.rough = .5f; if (face == DEHORS) m.nb = bumpN(n, p, 26, .12f, 2); break; }
      case TRACHEE: m.alb = mix(hex(0xE2D3C8), hex(0xEDE2D8), .5f + .5f * nz); m.rough = .35f; m.emis = hex(0xEE6C8A) * (.35f * gL * (p.y > 1.2f)); break;
      case LARYNX: m.alb = mix(hex(0xDCC2B8), hex(0xE8D5CB), .5f + .5f * nz); m.emis = hex(0xEE6C8A) * (.8f * gL); break;
      case MUQUEUSE: m.alb = hex(0xD98F8C); m.rough = .22f; m.f0 = .05f; break;
      default: m.alb = hex(0xF2E8DE); m.rough = .2f; m.f0 = .05f; m.emis = hex(0xEE6C8A) * (1.1f * gL); break;      // cordes vocales
    }
  }
  void objet(const Prim &q, V p, V n, Mat &m) override { m.alb = hex(0xCFEFFF); m.rough = .3f; m.emis = hex(0x9FD8FF) * .35f; }
};
// l'air, petites billes (image de pensée, pas des molécules) : avance quand les poumons se remplissent ; mode 1 : celles au-dessus de la glotte s'arrêtent quand elle se ferme
inline V airPath(F s) { static const V P[5] = {V(.36f, 1.868f, -.022f), V(.10f, 1.80f, -.022f), V(.10f, .66f, -.022f), V(.06f, .54f, -.14f), V(.04f, .48f, -.26f)}; static F L[4] = {len(P[1] - P[0]), len(P[2] - P[1]), len(P[3] - P[2]), len(P[4] - P[3])}; F d = s * (L[0] + L[1] + L[2] + L[3]); for (int i = 0; i < 4; i++) { if (d <= L[i] || i == 3) return mix(P[i], P[i + 1], clampf(d / L[i])); d -= L[i]; } return P[4]; }
inline void airOn(Buste &S, F t, int mode) {
  const int N = 30; F ph = .42f * hq::vol(t); F tc = -1; if (mode == 1) for (int i = 0; i < 8; i++) { F h = hq::HIC[i]; if (t > h + .045f && t < h + hq::HOLD[i] + .35f) tc = h + .045f; }
  for (int i = 0; i < N; i++) { F s = i / (F)N + ph; s -= floorf(s); V c = airPath(s * .97f); if (tc > 0) { F s0 = i / (F)N + .42f * hq::vol(tc); s0 -= floorf(s0); V c0 = airPath(s0 * .97f); if (c0.y > 1.43f) c = c0; }
    if (fabsf(c.y - 1.40f) < .04f && S.gap < .03f) continue; Prim q; q.c = c + V(.02f * sinf(i * 2.3f), 0, 0); q.r = .013f; S.B.P.push_back(q); }
  S.B.build(); }
inline void bustLights(Scene &S, F force = 1) { S.L.clear(); S.lsum = 0; V T(0, .2f, 0); S.light(quad(V(-4.6f, 5.6f, 5.2f), T, 3.4f, 2.8f, V(1.f, .93f, .83f) * (17 * force))); S.light(quad(V(6.0f, 3.4f, -3.0f), T, 1.2f, 4.4f, V(.72f, .86f, 1.f) * (15 * force))); S.light(quad(V(3.6f, .8f, 7.4f), T, 2.0f, 2.6f, V(1.f, .94f, .86f) * (4.5f * force))); S.amb = V(.11f, .11f, .12f) * force; }

// ── le larynx vu d'en haut (axe z vers le haut, l'avant en haut de l'image) : deux cordes vocales en V, la glotte entre elles
struct Glotte : SdfScene {
  F g = .17f;      // demi-ouverture à l'arrière
  Glotte() { lo = V(-1.f, -1.f, -1.7f); hi = V(1.f, 1.f, .1f); zc = 0; }
  static F tube(V p) { return (len(V(p.x / .34f, p.y / .50f, 0)) - 1) * .34f; }      // la lumière du larynx
  F fold(V p) const { F w = g * clampf((.46f - p.y) / .92f, 0, 1) + .004f, a = fabsf(p.z + .44f) - .07f, b = w - fabsf(p.x) + .05f; return max(min(max(a, b), 0.f) + len(V(max(a, 0.f), max(b, 0.f), 0)) - .05f, tube(p) - .02f); }
  F forme(V p) override { F body = max(len(V(p.x, p.y, 0)) - .95f, max(p.z - .4f, -1.6f - p.z)); return max(body, -max(tube(p), -fold(p))); }
  void matiere(V p, int face, V n, Mat &m) override {
    F nz = fbm(p * 6.f, 3), r = len(V(p.x, p.y, 0)); m.kind = DIFF; m.rough = .3f; m.f0 = .045f;
    if (face == COUPE) { F d = tube(p); m.alb = r > .92f ? hex(0xD8AE92) : d < .07f ? mix(hex(0xD98F8C), hex(0xE3A09A), .5f + .5f * nz) : mix(hex(0xB56E6A), hex(0xC4807A), .5f + .6f * nz); m.rough = .45f; return; }
    if (r > .9f) { m.alb = hex(0xC79A80); m.rough = .5f; return; }
    if (fabsf(fold(p)) < .012f) { m.alb = mix(hex(0xEDE2D6), hex(0xF6EEE6), .5f + .5f * nz); m.rough = .16f; m.f0 = .055f; return; }      // cordes vocales, nacrées
    F dz = sst(-1.3f, -.3f, p.z); m.alb = mix(hex(0x6E3A3A), mix(hex(0xC97C7A), hex(0xDC9792), .5f + .5f * nz), dz); m.rough = .22f; }
};

struct Hoquet : Film {
  std::vector<Coupe> coupes() override { return {{0, 0}, {13.0f, .40f}, {27.95f, .36f}, {32.95f, .36f}, {37.95f, .36f}, {53.4f, .50f}}; }
  Cam cam(int k, F t) override {
    switch (k) {
      case 0: return camKeys({{0, V(.04f, .80f, 0), 10.6f, 9, 40, -.19f}, {3.0f, V(.04f, .80f, 0), 10.3f, 8, 34, -.19f}, {voix::n02, V(.05f, .48f, 0), 15.0f, 7, 28, -.03f}, {voix::n02f, V(.05f, .45f, 0), 13.8f, 5, 14, -.03f}, {13.4f, V(.03f, .30f, 0), 11.6f, 6, 8, -.03f}}, t, .003f);
      case 1: return camKeys({{12.6f, V(.02f, .26f, 0), 9.0f, 9, 16, -.03f}, {21.f, V(.02f, .22f, 0), 8.3f, 8, 9, -.03f}, {28.4f, V(.02f, .18f, 0), 7.8f, 7, 4, -.03f}}, t, .003f);
      case 2: return camKeys({{27.6f, V(0, .02f, -.35f), 4.4f, 9, 0, -.02f}, {33.3f, V(0, .02f, -.35f), 3.8f, 6, 0, -.02f}}, t, .002f);
      case 3: return camKeys({{32.6f, V(.10f, 1.24f, 0), 2.9f, 5, 12, -.02f}, {38.3f, V(.10f, 1.26f, 0), 2.45f, 4, 6, -.02f}}, t, .0025f);
      case 4: return camKeys({{37.6f, V(.05f, .45f, 0), 13.4f, 10, 26, -.03f}, {45.f, V(.05f, .45f, 0), 13.0f, 8, 18, -.03f}, {53.8f, V(.05f, .45f, 0), 12.8f, 6, 10, -.03f}}, t, .003f);
      default: return camKeys({{53.0f, V(.05f, .42f, 0), 13.0f, 5, 4, -.03f}, {EDIT, V(.05f, .45f, 0), 13.6f, 7, 18, -.03f}}, t, .003f);
    }
  }
  void plan(int k, F t, Layer &l) override {
    if (k == 2) { auto s = std::make_unique<Glotte>(); F c = sst(31.88f, 31.93f, t) * (1 - sst(32.6f, 33.1f, t)); s->g = .006f + (.15f + .02f * hq::inh(t)) * (1 - c); studio(*s, 1.1f, 1.f); s->light(quad(V(0, .6f, 5.f), V(0, 0, -.4f), 1.2f, 1.2f, V(1.f, .95f, .9f) * 6)); l.an.push_back({"cords", V(-.24f, -.12f, -.37f)}); l.an.push_back({"glottis", V(0, -.28f, -.44f)}); l.s = std::move(s); return; }
    auto s = std::make_unique<Buste>(); Buste &S = *s; S.zc = 0; S.ya = hq::apex(t); S.gap = .045f * (1 - hq::shut(t)) + .003f; S.gD = hq::glowD(t); S.gL = hq::glowL(t);
    if (k == 0) S.zc = mix(1.2f, 0.f, eio(seg01(t, voix::n02 + .25f, voix::n02 + 1.35f)));
    bustLights(S); airOn(S, t, k == 3 ? 1 : 0);
    if (k == 0) { l.an.push_back({"lung", V(.02f, .48f, -.09f)}); l.an.push_back({"diaphragm", V(.20f, S.domeY(.20f, 0), 0)}); }
    if (k == 1) l.an.push_back({"dia2", V(.24f, S.domeY(.24f, 0), 0)});
    if (k == 3) l.an.push_back({"fold", V(.12f, 1.40f, -.03f)});
    l.s = std::move(s); }
  CarteFin fin() override {      // les deux moitiés du buste, et sa coupe de profil en lame mince
    CarteFin c; for (int k = 0; k < 2; k++) { auto b = std::make_unique<Buste>(); bustLights(*b); if (k) b->zmin = .035f; else b->zc = -.035f; c.moitie[k] = std::move(b); } c.ecart = 2.3f; c.haut = .55f; c.zoom = .92f; c.dy = -.48f;
    c.tranche = [](V q, V &col, F &th) -> F { static Buste b; q.z = 0; if (!(fabsf(q.x) < .9f && q.y > -1.6f && q.y < 2.6f)) return 1; F s = b.forme(q); if (s < 0) { Mat m; b.matiere(q, SdfScene::COUPE, V(0, 0, 1), m); col = m.alb; int k = b.tissu(q, SdfScene::COUPE); th = k == Buste::DIA ? 1.f : k == Buste::PEAU ? .5f : .7f; } return s; };
    return c; }
};
Film *creerFilm() { return new Hoquet; }
