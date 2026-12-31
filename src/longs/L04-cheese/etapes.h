// Plans 8 (d'où vient la présure), 13 (le tamis en terre cuite), 14 (les plaques), 15 (le sel), 16 (le moule).
#pragma once
#include "commun.h"

// ── plan 8 : la caillette d'un veau, ouverte ; puis une levure qui fabrique la même enzyme
struct Origine : Base {
  F ouvre = 0, lev = 0; V heroS = V(-3.6f, .2f, 0), heroY = V(3.6f, .3f, 0); static constexpr F XS = -3.7f, XY = 3.9f;
  Origine() { lo = V(XS - 2.4f, -2.1f, -1.5f); hi = V(XS + 2.5f, 2.3f, 1.5f); pas = .72f; dn = .008f; }
  static F sac(V p, F &u) {      // une poche courbe, large au fond, étroite à la sortie
    V q = p - V(XS, 0, 0); static const V C[] = {V(-.95f, 1.75f, 0), V(-1.05f, .95f, 0), V(-.95f, .05f, 0), V(-.35f, -.70f, 0), V(.55f, -.75f, 0), V(1.20f, -.15f, 0), V(1.55f, .65f, 0), V(1.70f, 1.45f, 0)}; static const F R[] = {.26f, .55f, .92f, 1.00f, .82f, .56f, .36f, .24f}; F d = 9; u = 0; for (int i = 0; i < 7; i++) { V a = C[i], b = C[i + 1] - a; F h = clampf(dot(q - a, b) / dot(b, b)); F e = len(q - a - b * h) - mix(R[i], R[i + 1], h * h * (3 - 2 * h)); if (e < d) u = i + h; d = smin(d, e, .22f); } return max(d, max(q.y - 1.72f + .25f * (q.x > 0) , -9.f)); }
  F forme(V p) override { F u, d = sac(p, u); d += .02f * fbm(p * 3.f, 2); if (zc < 1.4f) { F e = -d - .13f; F pli = .16f * powf(.5f + .5f * sinf(p.x * 5.2f + 1.8f * p.y + 1.3f * sinf(p.y * 2.f)), 3.f) * sst(.6f, 1.6f, u) * sst(5.6f, 4.2f, u); d = max(d, e - pli); } return d; }
  void matiere(V p, int face, V n, Mat &m) override { F u, d = sac(p, u) + .02f * fbm(p * 3.f, 2); m.kind = SSS; m.mfp = .06f; m.f0 = .04f; if (face == COUPE) { m.alb = mix(hex(0xD98A80), hex(0xF0B8A8), .5f + fbm(p * 7.f, 3)); if (d > -.05f) m.alb = hex(0xE9C3B2); m.rough = .3f; return; } if (d < -.06f) { m.alb = mix(hex(0xC9675F), hex(0xEE9A88), .5f + fbm(p * 4.f, 3)); m.rough = .16f; m.nb = bumpN(n, p, 13, .18f, 2); return; } F v = 1 - 2 * fabsf(vnoise(p * 2.4f + V(3))); m.alb = mix(mix(hex(0xD79083), hex(0xECBBA9), .5f + fbm(p * 2.f, 3)), hex(0xA84A48), .5f * sst(.90f, .99f, v)); m.rough = .24f; m.nb = bumpN(n, p, 6, .08f, 2); }
  void setup(F t, F s0, F y0) {
    T = t; formes(); B.P.clear(); if (ouvre > .6f) for (int i = 0; i < 90; i++) { F ph = (t - s0) / 4.f + h1(i, 1, 91) - .6f; if (ph < 0) continue; F u = fr(ph); int id = i + 97 * (int)ph; F x = -.9f + 2.0f * h1(id, 2, 91), y = -.95f + 1.05f * h1(id, 3, 91); V p(XS + x, y + .35f * u, -.55f + .75f * u); F a, d = sac(p, a); if (d > -.2f) continue; enzyme(p + flotte(id, t * .6f, .12f), .060f * sst(0, .2f, u) * sst(1.f, .8f, u) * (ouvre - .6f) * 2.5f, V(0, 0, 1)); }
    if (lev > 0) { V c(XY, 0, 0); Prim &e = boule(c, 1.f, M_CELL); e.sc = V(1); e.r = 1.55f * sst(0, 1, lev); boule(c + V(1.45f, 1.05f, -.1f), .72f * lev, M_CELL); boule(c + V(-.55f, .25f, -.1f), .50f * lev, M_NOYAU); for (int i = 0; i < 46; i++) { F a = i * .42f; V o = c + V(.10f + .021f * i - .35f, -.52f, .45f); o = c + V(-.70f + .032f * i, -.55f + .10f * sinf(i * .13f), .55f); V d(0, .13f * cosf(a), .13f * sinf(a)); bool g = i > 17 && i < 29; boule(o + d, .042f * lev, M_ADN, g ? 1.f : 0.f); boule(o - d, .042f * lev, M_ADN, g ? 1.f : 0.f); if (i % 3 == 0) tube(o + d, o - d, .014f * lev, M_ADN, 0); }      // le gène de la chymosine, en doré
      boule(c + V(.75f, .62f, -.3f), .22f * lev, M_CAS); boule(c + V(.95f, -.35f, -.35f), .17f * lev, M_CAS);
      for (int i = 0; i < 70; i++) { F ph = (t - y0) / 4.4f + h1(i, 1, 92) - .55f; if (ph < 0) continue; F u = fr(ph); int id = i + 71 * (int)ph; V d = norm(alea(id, 93) + V(.25f, .1f, .35f)); V p = c + mix(V(0, -.45f, .5f), d * 1.5f, sst(0, .45f, u)) + d * (2.1f * max(0.f, u - .4f)) + flotte(id, t * .6f, .15f); enzyme(p, .10f * sst(0, .12f, u) * sst(1.f, .82f, u) * lev, d); } heroY = c + V(.1f, -.5f, .8f); }
    if (!LITE) B.build(); }
};

// ── plan 13 : un tamis en terre cuite du Néolithique, reconstitué. Un entonnoir percé de trous, le caillé dedans, le petit-lait qui goutte.
struct Tamis : Base {
  V heroT = V(.75f, -.15f, .72f); F caille = 0;
  Tamis() { lo = V(-1.7f, -1.45f, -1.7f); hi = V(1.7f, 1.2f, 1.7f); pas = .72f; dn = .005f; }
  static F Ro(F y) { return .55f + .42f * (y + 1.2f) + .22f * sst(.2f, 1.05f, y); }
  static F plein(V p) { F a = atan2f(p.z, p.x); return (lxz(p) - Ro(p.y) - .018f * vnoise(V(cosf(a) * 2, p.y * 3.f, sinf(a) * 2)) - .012f * sinf(p.y * 26)) * .88f; }
  static F coque(V p) { F e = plein(p); F d = max(e, -.105f - e); d = max(d, p.y - 1.02f - .03f * vnoise(V(p.x * 3, 1, p.z * 3))); d = smax(d, -1.2f - p.y, .05f); d = min(d, max(max(e, -1.2f - p.y), p.y + 1.07f)); F a = atan2f(p.z, p.x); F rg = floorf((p.y + 1.02f) / .29f), y = -1.02f + (rg + .5f) * .29f; if (p.y > -1.05f && p.y < .72f) { F nb = floorf(TAU * Ro(y) / .33f), da = TAU / nb, k = fr(a / da + .5f * fmodf(fabsf(rg), 2.f)) - .5f; F q = len(V(k * da * Ro(p.y), (p.y - y) * .95f, 0)) - .050f - .010f * vnoise(V(rg * 3, floorf(a / da) * 1.7f, 2)); d = smax(d, -q, .03f); } if (p.y < -.9f) { V g(fr(p.x / .24f) - .5f, 0, fr(p.z / .24f) - .5f); F q = len(g * .24f) - .05f; if (lxz(p) < .48f) d = smax(d, -q, .02f); } return d; }
  F grain(V p) const { if (caille <= 0) return 9; F e = plein(p) + .14f; if (e > .2f) return e; F id, w = worley(p * 4.6f, id); F h = mix(-1.0f, .60f, caille) + .16f * (1 - lxz(p)) ; return max(max(e, -1.05f - p.y), p.y - h - .10f * sst(0, .35f, w) + .05f) * .75f; }
  F forme(V p) override { return min(coque(p), grain(p)); }
  void matiere(V p, int face, V n, Mat &m) override { if (grain(p) < coque(p)) { m.kind = SSS; m.mfp = .05f; m.alb = mix(hex(0xF8E6BC), hex(0xFFF4DC), .5f + fbm(p * 8.f, 2)); m.rough = .22f; return; } F g = fbm(p * 3.f, 4), h = fbm(p * 1.3f + V(7), 3); m.kind = DIFF; m.alb = mix(hex(0x6E4E3A), hex(0xB58E6A), clampf(.5f + .9f * g)); m.alb = mix(m.alb, hex(0x33271F), .70f * sst(.05f, .40f, h - .10f * p.y)); F id, w = worley(p * 2.1f, id); m.alb = m.alb * (1 - .35f * sst(.012f, .0f, w) * (id < .5f)); m.rough = .85f; m.f0 = .02f; m.ras = .2f; m.nb = bumpN(n, p, 22, .22f, 3); }
  void setup(F t, F g0) { T = t; formes(); B.P.clear(); if (t > g0) for (int i = 0; i < 46; i++) { F per = 1.1f + .9f * h1(i, 1, 95), ph = (t - g0) / per - h1(i, 2, 95); if (ph < 0) continue; F u = fr(ph) * per; F a = TAU * h1(i, 3, 95), y = -1.05f + 1.0f * powf(h1(i, 4, 95), 1.6f), r = Ro(y) + .02f; if (i < 26) r = .45f * sqrtf(h1(i, 5, 95)), y = -1.22f; F gonfle = sst(0, .45f, u), v = max(0.f, u - .5f); V p(cosf(a) * r, y - 3.2f * v * v - (i < 26 ? .02f : .12f * gonfle), sinf(a) * r); if (p.y < -2.9f) continue; boule(p, .045f * gonfle * (i < 26 ? 1.f : .8f), M_PETIT); } if (!LITE) B.build(); }
};

// ── plan 14 : le caillé se soude en plaques, qu'on retourne et qu'on empile
struct Plaques : Base {
  struct Pl { V c; F a; }; Pl P_[3]; F soude = 0; V heroP = V(0);
  Plaques() { lo = V(-3.6f, -.95f, -1.5f); hi = V(3.6f, 2.9f, 1.4f); pas = .8f; dn = .006f; }
  static F plaque(V q, int i) { F e = bte(q, V(1.28f, .24f, .86f), .13f); if (e > .3f) return e - .05f; return e + .035f * fbm(q * 2.3f + V(i * 5.f), 3); }
  static F table(V p) { F d = bte(p - V(0, -.62f, 0), V(3.4f, .20f, 1.35f), .05f); return max(d, -bte(p - V(0, -.42f, 0), V(3.28f, .14f, 1.23f), .04f)); }
  int qui(V p, F &d, V &q) const { d = 9; int k = 0; for (int i = 0; i < 3; i++) { V r = rotZ(p - P_[i].c, -P_[i].a); F e = plaque(r, i); if (e < d) d = e, k = i, q = r; } return k; }
  F forme(V p) override { F d; V q; qui(p, d, q); return min(d, table(p)); }
  void matiere(V p, int face, V n, Mat &m) override { F d; V q; int k = qui(p, d, q); if (table(p) < d) { m.alb = V(.44f, .45f, .47f); m.f0 = .52f; m.rough = .30f; m.nb = bumpN(n, V(p.x * .6f, p.y, p.z * 24.f), 2, .02f, 2); return; }
    F id, w = worley(q * V(4.4f, 6.f, 4.4f) + V(k * 9.f) + V(vnoise(q * 5.f), vnoise(q * 5.f + V(4)), 0) * .4f, id); F jo = sst(mix(.20f, .07f, soude), 0, w); m.kind = SSS; m.mfp = .04f; m.alb = mix(hex(0xF6DA96), hex(0xFFEDC0), .5f + .7f * (id - .5f) + .6f * fbm(q * 6.f, 2)) * (1 - mix(.42f, .15f, soude) * jo); m.rough = .24f; m.f0 = .042f; F ww = worley((q + n * .0f + V(.03f, .02f, .03f)) * V(4.4f, 6.f, 4.4f) + V(k * 9.f), id); m.nb = norm(bumpN(n, q, 7, .05f, 2) + V(ww - w, ww - w, 0) * .10f * (1 - .6f * soude)); }
  void setup(F t, F r0) {      // r0 : la première plaque se retourne, puis la deuxième
    T = t; formes(); B.P.clear(); F base = -.22f; P_[0] = {V(-1.85f, base, .05f), 0}; P_[1] = {V(.95f, base, 0), 0}; F u = eio(seg01(t, r0, r0 + 1.7f)); F h = 1.55f * sinf(PI * u); P_[0].c = V(mix(-1.85f, .92f, u), mix(base, base + .50f, u) + h, .02f); P_[0].a = -PI * u; P_[2] = {V(-1.95f, base, -.02f), 0}; F ar = eout(seg01(t, r0 + .9f, r0 + 2.f)); P_[2].c.x = mix(-6.4f, -1.95f, ar); F v = eio(seg01(t, r0 + 2.3f, r0 + 4.f)); P_[2].c.x = mix(P_[2].c.x, .98f, v); P_[2].c.y = mix(base, base + 1.0f, v) + 1.25f * sinf(PI * v); P_[2].a = -PI * v; heroP = P_[1].c + V(.3f, .1f, .86f); if (!LITE) B.build(); }
};

// ── plan 15 : les plaques broyées, le sel qui tombe
struct Sel : Base {
  V heroS = V(0), heroW = V(0);
  Sel() { lo = V(-3.7f, -1.3f, -1.9f); hi = V(3.7f, -.2f, 1.7f); pas = .9f; }
  static F bac(V p) { F d = bte(p - V(0, -.80f, 0), V(3.5f, .42f, 1.5f), .10f); return max(d, -bte(p - V(0, -.62f, 0), V(3.38f, .50f, 1.38f), .08f)); }
  F forme(V p) override { return min(bac(p), max(bte(p - V(0, -1.02f, 0), V(3.4f, .16f, 1.4f), .02f), p.y + .98f + .012f * vnoise(V(p.x * 4, T, p.z * 4)))); }
  void matiere(V p, int face, V n, Mat &m) override { if (p.y > -1.02f && p.y < -.95f && fabsf(p.x) < 3.36f && fabsf(p.z) < 1.36f) { m.kind = SSS; m.mfp = .2f; m.alb = hex(0xEAD678); m.rough = .05f; return; } m.alb = V(.44f, .45f, .47f); m.f0 = .52f; m.rough = .30f; }
  static F tas(F x, F z) { return -.98f + 1.25f * expf(-(x * x / 3.6f + z * z / 1.0f)); }
  void setup(F t, F s0) {
    T = t; formes(); B.P.clear(); F br = .5f * sinf(t * .9f); for (int i = 0; i < 620; i++) { F x = (h1(i, 1, 101) - .5f) * 6.2f, z = (h1(i, 2, 101) - .5f) * 2.3f; F H = tas(x, z), y = mix(-.92f, H, powf(h1(i, 3, 101), .45f)); if (H < -.86f && h1(i, 4, 101) < .4f) continue; F s = .8f + .5f * h1(i, 5, 101); V a = alea(i, 102) * PI; F rm = .25f * sst(-.6f, .2f, y) * br; piece(S_GRAIN0 + i % 4, V(x + .10f * rm, y + .06f * fabsf(rm), z), V(.15f, .155f, .21f) * s, M_CAILLE, a.x + rm, a.y, a.z + rm * .7f, .55f); }
    F best = 9; for (int i = 0; i < 1100; i++) { F ph = (t - s0) / 1.25f - 2.6f * h1(i, 1, 103); if (ph < 0) continue; F x = (h1(i, 2, 103) - .5f) * 4.4f, z = (h1(i, 3, 103) - .5f) * 1.7f, yb = tas(x, z) + .14f, u = min(ph, 1.f), y = mix(3.6f, yb, u * u); F s = .011f + .012f * h1(i, 4, 103); if (ph > 1) s *= sst(5.f, 2.2f, ph); if (s < .003f) continue; piece(S_BOITE, V(x + .06f * sinf(i), y, z), V(s), M_SEL, i * 1.3f + 5 * u, i * .7f, 3 * u); F q = len(V(x - .35f, y - 1.25f, z - .3f)); if (q < best) best = q, heroS = V(x, y, z); }
    if (t > s0 + 2.6f) for (int i = 0; i < 90; i++) { F ph = fr((t - s0) / 1.7f + h1(i, 1, 104)); F x = (h1(i, 2, 104) - .5f) * 5.f, z = .3f + .75f * h1(i, 3, 104); F y = mix(tas(x, z) + .10f, -.93f, ph * ph); boule(V(x, y, z + .18f), .038f * sst(0, .2f, ph) * R01(t, s0 + 2.6f, s0 + 3.6f), M_PETIT); }
    heroW = V(-2.5f, -.97f, 1.15f); if (!LITE) B.build(); }
};

// ── plan 16 : le moule percé, la presse, puis la jeune meule
struct Moule : Base {
  F presse = 0, ouvert = 0, plein_ = 1; V heroW = V(0);
  Moule() { lo = V(-1.75f, -1.75f, -1.75f); hi = V(1.75f, 3.4f, 1.75f); pas = .82f; dn = .005f; }
  F hc() const { return mix(.95f, .42f, presse); } F leve() const { return 3.4f * ouvert; }
  F moule(V p) const { V q = p - V(0, leve(), 0); F r = lxz(q); F d = max(fabsf(r - 1.36f) - .045f, fabsf(q.y) - 1.22f); d = min(d, len(V(max(fabsf(r - 1.36f) - .06f, 0.f), q.y - 1.22f, 0)) - .05f); F a = atan2f(q.z, q.x), da = TAU / 26, y0 = .235f, rg = floorf(q.y / y0); F k = fr(a / da + .5f * fmodf(fabsf(rg), 2.f)) - .5f; F t = len(V(k * da * 1.36f, (fr(q.y / y0) - .5f) * y0, 0)) - .042f; if (fabsf(q.y) < 1.05f) d = max(d, -t); return d; }
  F socle(V p) const { return bte(p - V(0, -1.42f, 0), V(1.7f, .13f, 1.7f), .05f); }
  F plateau(V p) const { V q = p - V(0, hc() + .14f + leve() * 1.0f, 0); F d = cyl(q, 1.27f, .11f, .03f); return min(d, max(lxz(q) - .17f - .018f * sinf(q.y * 46), max(-q.y, q.y - 3.f))); }
  F cail(V p) const { F y0 = -1.27f, y1 = hc(); F r = 1.30f; return cyl(p - V(0, (y0 + y1) / 2, 0), r, (y1 - y0) / 2, .05f + .05f * ouvert); }
  F forme(V p) override { return min(min(socle(p), cail(p)), min(moule(p), plateau(p))); }
  void matiere(V p, int face, V n, Mat &m) override { F c = cail(p), o = min(socle(p), min(moule(p), plateau(p))); if (o < c) { m.alb = V(.45f, .46f, .48f); m.f0 = .52f; m.rough = .27f; if (socle(p) <= o) { F v = fbm(V(p.x * .8f, p.y * 2, p.z * 6.f), 4); m.f0 = .035f; m.rough = .5f; m.alb = mix(hex(0x4A2C17), hex(0x8E5D33), clampf(.45f + v)); } return; }
    V q = p; q.y = -1.27f + (p.y + 1.27f) * (2.22f / (hc() + 1.27f)); F id, w = worley(q * V(3.6f, 3.6f, 3.6f) + V(vnoise(q * 4.f), vnoise(q * 4.f + V(4)), 0) * .5f, id); F jo = sst(mix(.26f, .05f, presse), 0, w); m.kind = SSS; m.mfp = .04f; m.alb = mix(hex(0xF5D489), hex(0xFFEBBA), .5f + .8f * (id - .5f) * (1 - .6f * presse) + .5f * fbm(q * 6.f, 2)) * (1 - mix(.55f, .10f, presse) * jo); m.rough = .30f; m.nb = bumpN(n, p, 9, .05f, 2); }
  void setup(F t, F p0) { T = t; formes(); B.P.clear(); if (t > p0 && ouvert < .2f) for (int i = 0; i < 120; i++) { F per = .9f + .6f * h1(i, 1, 111), ph = (t - p0) / per - h1(i, 2, 111); if (ph < 0) continue; F u = fr(ph) * per, a = zc < 1 ? PI + PI * h1(i, 3, 111) : TAU * h1(i, 3, 111), y = -1.0f + 1.6f * h1(i, 4, 111); if (i % 3 == 0) a = h1(i, 5, 111) < .5f ? -.02f : PI + .02f; F v = max(0.f, u - .25f); V p(cosf(a) * (1.45f + .05f * v), y - 2.6f * v * v - .1f * u, min(sinf(a) * 1.45f, zc - .02f)); if (p.y < -1.25f) continue; boule(p, .034f * sst(0, .2f, u), M_PETIT); heroW = p; } if (!LITE) B.build(); }
};
