// L'araignée (une orbitèle, modèle) : pendue tête en bas, le fil sort en haut. Axes : y vers le haut, x vers le dos, z vers le côté gauche. L'abdomen se coupe dans le plan z = zc ; dedans, les glandes à soie.
#pragma once
#include "outils.h"
enum { M_PATTE = 1, M_POILS, M_OEIL, M_SOIE, M_COLLE, M_GRAPPE, M_GRAPPE2, M_GOUTTE, M_GRIFFE, M_BUSE };
const V CA(.02f, .62f, 0), CT(-.10f, -.98f, 0), FIL(-.36f, 1.80f, 0);      // abdomen, tête et thorax, départ du fil
struct Araignee : Base {
  F glandes = 0, T2 = 0, flux = 0; bool demi = false; int pose = 0;
  Araignee() { lo = V(-1.25f, -2.0f, -1.15f); hi = V(1.25f, 2.05f, 1.15f); pas = .78f; dn = .005f; }
  static F abdo(V p) { V q = p - CA; F s = .5f + .5f * clampf(q.y / 1.2f, -1, 1); F w = 1.f - .10f * s - .10f * sst(.1f, -1.1f, q.y); F d = ell(q, V(.98f * w, 1.14f, .92f * w)); d = smin(d, len(q - V(.30f, -.45f, .34f)) - .52f, .25f); d = smin(d, len(q - V(.30f, -.45f, -.34f)) - .52f, .25f); return d; }      // deux épaules discrètes
  static F filieres(V p) { V q = p - V(-.34f, 1.60f, 0); q.z = fabsf(q.z); F d = capr(q, V(-.07f, -.10f, .11f), V(-.05f, .17f, .055f), .105f, .045f); d = smin(d, capr(q, V(.09f, -.12f, .13f), V(.05f, .16f, .06f), .10f, .042f), .02f); d = min(d, capr(q, V(.02f, -.06f, .05f), V(.01f, .11f, .03f), .06f, .03f)); return d; }
  static F corps(V p) { V q = p - CT; F t = ell(q, V(.40f, .60f, .47f)); t = smin(t, ell(q - V(.06f, -.40f, 0), V(.30f, .30f, .29f)), .14f); t += .014f * sst(.05f, 0, fabsf(q.y - .02f - .5f * fabsf(q.z))) ; F ped = capr(p, V(-.10f, -.50f, 0), V(-.06f, -.30f, 0), .15f, .15f); V c = q - V(-.12f, -.66f, 0); c.z = fabsf(c.z); F ch = capr(c, V(0, .10f, .11f), V(-.05f, -.18f, .09f), .115f, .075f); return smin(smin(t, ped, .06f), ch, .03f); }
  // le trajet de la glande du fil de rappel : une queue enroulée, un sac, un long conduit replié en S, la filière
  static const std::vector<V> &trajet() { static const std::vector<V> P = [] { std::vector<V> K = {V(.10f, -.22f, -.42f), V(.40f, -.26f, -.44f), V(.56f, -.10f, -.42f), V(.42f, .02f, -.40f), V(.16f, -.04f, -.36f), V(-.12f, .04f, -.30f), V(-.30f, .28f, -.27f), V(-.26f, .60f, -.26f), V(-.02f, .82f, -.26f), V(.28f, .90f, -.24f), V(.46f, 1.04f, -.24f), V(.36f, 1.18f, -.24f), V(.08f, 1.12f, -.22f), V(-.18f, 1.14f, -.20f), V(-.28f, 1.28f, -.17f), V(-.16f, 1.40f, -.14f), V(.02f, 1.44f, -.12f), V(-.06f, 1.54f, -.10f), V(-.28f, 1.58f, -.07f), V(-.36f, 1.78f, -.04f)}, O; for (size_t i = 0; i + 1 < K.size(); i++) for (int j = 0; j < 4; j++) { F u = j / 4.f; V a = K[i ? i - 1 : 0], b = K[i], c = K[i + 1], d = K[min(i + 2, K.size() - 1)]; O.push_back((b * 2 + (c - a) * u + (a * 2 - b * 5 + c * 4 - d) * (u * u) + (b * 3 - a - c * 3 + d) * (u * u * u)) * .5f); } O.push_back(K.back()); return O; }(); return P; }
  static F rayon(F s) { return .062f + .20f * sst(.20f, .33f, s) * sst(.52f, .40f, s) - .030f * sst(.45f, .9f, s); }      // s : 0 au fond, 1 à la sortie
  static F conduit(V p, F &s) { const auto &P = trajet(); F d = 9; int n = P.size() - 1; for (int i = 0; i < n; i++) { V a = P[i], b = P[i + 1] - a; F h = clampf(dot(p - a, b) / dot(b, b)), e = len(p - a - b * h) - rayon((i + h) / n); if (e < d) d = e, s = (i + h) / n; } return d; }
  static F autres(V p, int &k) {      // les autres glandes : 1 rose (colle), 2 bleue (spirale), 3 violette, 4 turquoise
    F d = 9; auto pose = [&](F e, int i) { if (e < d) d = e, k = i; }; F bo = .05f * vnoise(p * 6.f);
    pose(smin(smin(ell(p - V(.50f, .42f, -.42f), V(.24f, .30f, .24f)), ell(p - V(.66f, .66f, -.40f), V(.17f, .22f, .2f)), .08f), capr(p, V(.5f, .7f, -.4f), V(.60f, 1.0f, -.35f), .10f, .05f), .06f) - .4f * bo, 1);
    pose(smin(ell(p - V(-.55f, .18f, -.38f), V(.13f, .30f, .16f)), capr(p, V(-.55f, .4f, -.38f), V(-.50f, 1.15f, -.28f), .06f, .035f), .05f), 2);
    pose(smin(ell(p - V(.08f, .36f, -.55f), V(.20f, .26f, .18f)), capr(p, V(.08f, .5f, -.55f), V(.1f, .7f, -.5f), .08f, .05f), .05f), 3); return d; }
  F dedans(V p) { F s, d = conduit(p, s); int k; return min(d, autres(p, k)); }
  static Grid &G(int k) { static Grid g[2]; return g[k]; }
  static void prepare() { if (LITE || G(0).nx) return; V a(-1.3f, -.9f, -1.0f), b(1.3f, 1.95f, .12f); G(0).build(a, b, .012f, [](V p) { Araignee q; return q.dedans(p); }); }
  F forme(V p) override { F a = abdo(p), f = filieres(p); if (demi) return smin(a, f, .05f); F c = corps(p); F ext = min(smin(a, f, .05f), c); if (zc > 2 || a > .1f) return ext; F creux = a + .055f, in = p.z < .1f && p.y > -.88f && !LITE ? G(0)(p) : dedans(p); return max(ext, -max(creux, -in)); }      // coupé : une coque, les glandes dedans
  void matiere(V p, int face, V n, Mat &m) override {
    F a = abdo(p), c = demi ? 9.f : corps(p), f = filieres(p); m.f0 = .035f;
    if (demi && face != DEHORS) { lame(p, m); return; }
    if (zc < 2 && a < -.045f && f > 0.f && face != COUPE) { F s = 0; int k = 0; F d = conduit(p, s), e = autres(p, k); m.kind = SSS; m.mfp = .05f; m.rough = .16f; m.f0 = .05f;
      if (min(d, e) > .02f) { m.kind = DIFF; m.alb = mix(hex(0x5A2F2A), hex(0x7C4840), .5f + fbm(p * 5.f, 3)); m.rough = .5f; m.nb = bumpN(n, p, 9, .15f, 2); return; }
      if (d < e) { F on = glandes; m.alb = mix(mix(hex(0xC98F2A), hex(0xFFD15A), .5f + .4f * vnoise(p * 9.f)), hex(0xFFE08A), .3f); F w = .5f + .5f * sinf(TAU * (s * 7.f - T * .55f)); m.emis = hex(0xFFB52E) * (on * (.10f + .42f * flux * powf(w, 6.f) * sst(.3f, .42f, s))); return; }
      static const int C[] = {0x888888, 0xE58BB8, 0x6FA5E8, 0xA98BDD}; m.alb = hex(C[k]) * (.85f + .25f * vnoise(p * 7.f)); m.alb = mix(m.alb, V(lum(m.alb)) * .55f, .45f * glandes); return; }
    if (face == COUPE) { m.kind = SSS; m.mfp = .04f; m.rough = .3f; m.alb = a < -.05f && a < c ? mix(hex(0xD98C74), hex(0xF0B69A), .5f + fbm(p * 8.f, 2)) : mix(hex(0xE2B08A), hex(0xF3D2AE), .5f + fbm(p * 10.f, 2)); if (c < a) m.alb = mix(hex(0xC98A66), hex(0xE9B892), .5f + fbm(p * 6.f, 3)); int k; F s; if (a < 0 && min(conduit(p, s), autres(p, k)) < 0) m.alb = hex(0xFFD15A); return; }
    if (f < a && f < c) { m.kind = SSS; m.mfp = .04f; m.alb = mix(hex(0x8A5A34), hex(0xC99A64), .5f + fbm(p * 12.f, 2)); m.rough = .4f; return; }
    if (c < a) { V q = p - CT; m.kind = SSS; m.mfp = .03f; F v = fbm(p * 5.f, 3), b = sst(.12f, .02f, fabsf(q.z)) * sst(-.55f, -.2f, q.y); m.alb = mix(hex(0xA9713C), hex(0xE0B377), .5f + v); m.alb = mix(m.alb, hex(0x5A3218), .65f * b + .5f * sst(.30f, .44f, fabsf(q.z))); m.rough = .34f; m.nb = bumpN(n, p, 16, .10f, 2); return; }
    V q = p - CA; F az = atan2f(q.z, q.x + .2f), v = fbm(q * 3.4f, 4), y = q.y; m.kind = SSS; m.mfp = .035f; m.rough = .36f;      // le dessin du dos : une feuille brune bordée de crème, des taches claires au milieu
    F bord = .62f + .16f * cosf(y * 7.5f) - .30f * sst(-.2f, 1.1f, y) + .10f * v; F fe = sst(bord + .05f, bord - .05f, fabsf(az)); V co = mix(hex(0xC98A4A), hex(0xE9C08A), .5f + v); co = mix(co, mix(hex(0x6A3316), hex(0x9A5426), .5f + 1.2f * v), fe); co = mix(co, hex(0xF6E3BC), .9f * sst(.09f, .03f, fabsf(fabsf(az) - bord)));
    for (int i = 0; i < 6; i++) { V c0(0, .72f - .30f * i, 0); F rr = .085f - .006f * i; co = mix(co, hex(0xFFF0CE), .95f * sst(rr, rr - .035f, len(V(az * .8f, (y - c0.y) * 1.0f, 0)))); if (i == 2) for (int s = -1; s < 2; s += 2) for (int j = 1; j < 3; j++) co = mix(co, hex(0xFFF0CE), .95f * sst(.075f, .04f, len(V(az * .8f - s * .15f * j, y - c0.y - .02f * j, 0)))); }
    if (q.x < -.1f) co = mix(co, mix(hex(0x5B3A22), hex(0x8A6038), .5f + v), sst(-.1f, -.5f, q.x)); m.alb = co; m.nb = bumpN(n, p, 13, .16f, 3); }
  static void lame(V p, Mat &m) {      // la face coupée de la carte de fin : tissu rosé, glandes
    p.z = -.27f; F s, d = conduit(p, s), e; int k; e = autres(p, k); F a = abdo(p); static const int C[] = {0x888888, 0xE58BB8, 0x6FA5E8, 0xA98BDD}; m.kind = SSS; m.mfp = .04f; m.rough = .28f; m.alb = mix(hex(0xE8A08C), hex(0xF6CDB6), .5f + fbm(p * 7.f, 3)); if (a > -.06f) m.alb = hex(0x9A5E38); if (e < 0) m.alb = e > -.03f ? hex(C[k]) * .55f : hex(C[k]); if (d < 0) m.alb = d > -.02f ? hex(0xA8641E) : hex(0xFFCB4A); }
  void obj(const Prim &q, V p, V n, V vue, Mat &m) override {
    switch (q.mat) {
      case M_PATTE: { F u = q.k; m.alb = mix(hex(0xD9A663), hex(0x5E341A), sst(.35f, .65f, .5f + .5f * sinf(u * TAU))); m.rough = .34f; m.f0 = .045f; m.nb = bumpN(n, p, 18, .12f, 2); return; }
      case M_POILS: m.alb = q.k > .5f ? hex(0xE9CFA0) : hex(0x7A5230); m.rough = .5f; return;
      case M_OEIL: m.alb = V(.012f); m.rough = .06f; m.f0 = .07f; return;
      case M_SOIE: m.alb = hex(0xFFE3A0); m.rough = .16f; m.f0 = .08f; m.emis = hex(0xFFC64A) * (.16f + .5f * max(0.f, q.k - 1)); return;
      case M_COLLE: m.alb = hex(0xF0A6CB); m.rough = .2f; m.f0 = .06f; m.emis = hex(0xE985B8) * .16f; return;
      case M_GOUTTE: m.alb = hex(0xF9B6D6); m.rough = .04f; m.f0 = .08f; m.emis = hex(0xF08CC0) * .20f; return;
      case M_GRAPPE: m.kind = SSS; m.mfp = .03f; m.alb = mix(hex(0x4FB8AC), hex(0x9BE0D6), h1((int)q.seed, 3)); m.alb = mix(m.alb, V(lum(m.alb)) * .55f, .45f * glandes); m.rough = .2f; return;
      case M_GRAPPE2: m.kind = SSS; m.mfp = .03f; m.alb = mix(hex(0xD98A5A), hex(0xF0B890), h1((int)q.seed, 3)); m.alb = mix(m.alb, V(lum(m.alb)) * .55f, .45f * glandes); m.rough = .2f; return;
      case M_GRIFFE: m.alb = V(.03f, .02f, .015f); m.rough = .2f; m.f0 = .06f; return;
      default: m.alb = hex(0xB98A58); m.rough = .3f; return; } }
  void segment(V a, V b, F ra, F rb, F k0, F k1, int id, int poils) {      // un article de patte : tubes de plus en plus fins, poils
    const int N = 7; for (int i = 0; i < N; i++) { F u = i / (F)N, v = (i + 1.04f) / N; tube(mix(a, b, u), mix(a, b, v), mix(ra, rb, u), M_PATTE, mix(k0, k1, u), S_CYL); } boule(b, rb * 1.12f, M_PATTE, k1); V d = norm(b - a), x, y; basis(d, x, y);
    for (int i = 0; i < poils; i++) { F u = h1(id, i, 31), an = TAU * h1(id, i, 32); V r = x * cosf(an) + y * sinf(an), c = mix(a, b, u) + r * mix(ra, rb, u) * .95f; F L = .07f + .11f * h1(id, i, 33); tube(c, c + norm(r + d * .9f) * L, .0045f, M_POILS, h1(id, i, 34)); } }
  void patte(int i, int s, V F0, V tire = V(0)) { V A = CT + V(-.16f, .28f - .17f * i, s * .33f), P(F0.x, F0.y, F0.z * s); P = P + tire; int id = i * 2 + (s > 0) + 10; V K = mix(A, P, .36f) + V(.66f, .10f, s * .30f), G = mix(A, P, .74f) + V(.34f, .02f, s * .14f); V m = flotte(id, T * .35f, .05f); K = K + m; G = G + m * .6f;
    segment(A, mix(A, K, .22f), .105f, .10f, .5f, .8f, id + 100, 4); segment(mix(A, K, .22f), K, .105f, .080f, 0, 1.0f, id, 46); segment(K, mix(K, G, .25f), .078f, .072f, .4f, .4f, id + 200, 10); segment(mix(K, G, .25f), G, .070f, .048f, 0, 1.6f, id + 300, 46); segment(G, P, .044f, .020f, 0, 2.0f, id + 400, 40); for (int j = -1; j < 2; j += 2) tube(P, P + V(-.05f, -.02f, .02f * j) , .009f, M_GRIFFE); }
  F chute = 0;      // 1 : elle descend au bout de son fil, les pattes décollées de la toile
  void setup(F t, bool coupe) {      // pose sur la toile (plan x = -.80) ; coupe : le côté z > 0 est retiré
    T = t; formes(); B.P.clear(); static const V FT[] = {V(-.80f, -2.95f, .62f), V(-.80f, -2.35f, 1.65f), V(-.80f, -.55f, 1.45f), V(-.80f, 1.75f, 1.30f)}; for (int s = -1; s < 2; s += 2) for (int i = 0; i < 4; i++) if (!coupe || s < 0) { V nage(.62f + .16f * sinf(t * 9.f + i * 1.7f + s), .30f * sinf(t * 7.5f + i * 2.1f + s * .8f) + (i < 2 ? .35f : -.30f), -.30f * s + .16f * cosf(t * 8.f + i + s)); patte(i, s, FT[i], nage * chute); }
    for (int s = -1; s < 2; s += 2) { if (coupe && s > 0) continue; V a = CT + V(-.20f, -.50f, s * .20f); segment(a, a + V(.16f, -.22f, s * .10f), .06f, .05f, 0, .6f, 60 + s, 14); segment(a + V(.16f, -.22f, s * .10f), a + V(-.04f, -.44f, s * .06f), .05f, .042f, .2f, 1.2f, 70 + s, 22); }      // les palpes
    for (int s = -1; s < 2; s += 2) for (int j = 0; j < 4; j++) { static const V E[] = {V(.12f, -.655f, .055f), V(.02f, -.70f, .065f), V(.10f, -.60f, .20f), V(.02f, -.625f, .215f)}; if (coupe && s > 0) continue; boule(CT + V(E[j].x, E[j].y, E[j].z * s), j < 2 ? .036f : .028f, M_OEIL); }
    for (int i = 0; i < 2600; i++) { V d = fib(i, 2600), c = CA + d * 1.6f; if (coupe && d.z * .95f > min(zc, 1.f) - .03f) continue; for (int k = 0; k < 12; k++) c = c - d * abdo(c); if (filieres(c) < .05f) continue; V n = norm(d + V(0, .7f, 0) + alea(i, 41) * .25f); tube(c - d * .01f, c + n * (.05f + .08f * h1(i, 1, 42)), .0042f, M_POILS, h1(i, 2, 42)); }
    if (coupe && zc < .6f) { for (int i = 0; i < 46; i++) { V c = V(-.10f, .98f, -.50f) + V(alea(i, 51).x * .24f, alea(i, 51).y * .16f, alea(i, 51).z * .12f); boule(c, .050f + .02f * h1(i, 1, 52), M_GRAPPE); } for (int i = 0; i < 40; i++) { V a = alea(i, 53); V c = V(-.52f, 1.10f, -.36f) + V(a.x * .13f, a.y * .22f, a.z * .10f); boule(c, .040f + .016f * h1(i, 1, 54), M_GRAPPE2); } }
  }
  void fil(V a, V b, F r, F k = 1) { tube(a, b, r, M_SOIE, k, S_CYL); }
};
