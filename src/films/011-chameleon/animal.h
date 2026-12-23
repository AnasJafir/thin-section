// Le caméléon panthère : silhouette de profil dessinée, gonflée en volume, puis détaillée (crêtes, yeux en tourelle, pattes en pince, écailles). Repère local : corps le long de x, tête vers +x, côté caméra vers +z ; 1 unité ≈ 6 cm.
#pragma once
#include "maillage.h"
#include "scene_sdf.h"
inline F sdEll(V p, V r) { F k0 = len(p / r), k1 = len(p / (r * r)); return k0 * (k0 - 1) / max(k1, 1e-6f); }
inline F sdCap(V p, V a, V b, F ra, F rb) { V pa = p - a, ba = b - a; F h = clampf(dot(pa, ba) / max(dot(ba, ba), 1e-9f)); return len(pa - ba * h) - mix(ra, rb, h); }
inline Plat platLisse(std::vector<F> pts, F pas, F marge) { Plat q; int n = pts.size() / 2; for (int i = 0; i < n; i++) for (int k = 0; k < 8; k++) { F u = k / 8.f; for (int c = 0; c < 2; c++) { auto P = [&](int j) { return pts[2 * (((j % n) + n) % n) + c]; }; F a = P(i - 1), b = P(i), d = P(i + 1), e = P(i + 2); q.P.push_back(.5f * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u)); } } q.grille(pas, marge); return q; }
namespace kam {
const F ANG = .20f;                                         // la branche monte vers la droite
inline V loc(V p) { F c = cosf(ANG), s = sinf(ANG); return V(p.x * c + p.y * s, -p.x * s + p.y * c, p.z); }
inline V monde(V q) { F c = cosf(ANG), s = sinf(ANG); return V(q.x * c - q.y * s, q.x * s + q.y * c, q.z); }
const F BY = -.90f, BR = .092f;                              // la branche : axe y = BY, rayon BR
struct Queue { V p[60]; F r[60]; int n = 0; Queue() {      // la queue, qui descend puis s'enroule en spirale
    const V D[5] = {V(-.78f, .06f, 0), V(-1.05f, -.02f, 0), V(-1.32f, -.10f, .01f), V(-1.56f, -.24f, .02f), V(-1.70f, -.44f, .03f)}; const F DR[5] = {.155f, .125f, .108f, .096f, .088f}; for (int i = 0; i < 4; i++) for (int k = 0; k < 4; k++) { F u = k / 4.f; auto P = [&](int j) { return D[min(4, max(0, j))]; }; V a = P(i - 1), b = P(i), c = P(i + 1), e = P(i + 2); p[n] = (b * 2 + (c - a) * u + (a * 2 - b * 5 + c * 4 - e) * (u * u) + (b * 3 - a - c * 3 + e) * (u * u * u)) * .5f; r[n++] = mix(DR[i], DR[i + 1], u); }
    V C(-1.39f, -.55f, .03f); F th0 = PI - .32f; for (int i = 0; i <= 42; i++) { F u = i / 42.f, th = th0 + u * 2.15f * PI, R = .335f * expf(-.175f * (th - th0)); p[n] = C + V(cosf(th), sinf(th), .05f * u) * R; r[n++] = mix(.086f, .020f, powf(u, .8f)); } } };
inline const Queue &Q() { static Queue q; return q; }
const V OEIL(1.165f, .150f, .155f);
inline V oeilC(V q) { V e = OEIL; e.z = q.z > 0 ? e.z : -e.z; return e; }
inline V regard(V q) { return norm(V(.42f, .06f, q.z > 0 ? 1.f : -1.f)); }
inline F oeil(V q) { V e = oeilC(q), a = regard(q), d = q - e; F h = dot(d, a), b = sdEll(q - e, V(.132f, .130f, .118f)); F c = sdCap(q, e, e + a * .118f, .105f, .050f); F o = smin(b, c, .05f); return smax(o, -(len(d - a * .172f) - .024f), .02f) + .0022f * cosf(acosf(clampf(h / max(len(d), 1e-4f), -1, 1)) * 40); }
struct Forme { Plat corps, bouche; std::vector<V> dos, gorge; Forme() {
    corps = platLisse({1.625f, .045f, 1.63f, .115f, 1.56f, .185f, 1.42f, .245f, 1.27f, .315f, 1.12f, .395f, .98f, .485f, .87f, .545f, .795f, .50f, .745f, .425f, .66f, .415f, .45f, .495f, .20f, .555f, -.08f, .550f, -.36f, .475f, -.60f, .350f, -.80f, .215f, -.97f, .115f, -.98f, -.02f, -.86f, -.115f, -.66f, -.250f, -.36f, -.415f, -.05f, -.505f, .25f, -.500f, .50f, -.405f, .68f, -.270f, .80f, -.205f, .95f, -.215f, 1.12f, -.175f, 1.32f, -.105f, 1.50f, -.035f, 1.59f, .0f}, .01f, .5f);
    for (F x = .72f; x > -.95f; x -= .043f) { F y = .7f; while (y > -.2f && corps(x, y) > 0) y -= .004f; dos.push_back(V(x, y - .006f, 0)); } for (F x = 1.18f; x > .42f; x -= .042f) { F y = -.7f; while (y < .2f && corps(x, y) > 0) y += .004f; gorge.push_back(V(x, y + .006f, 0)); } } };
inline const Forme &Fm() { static Forme f; return f; }
inline F bouche(V q) { static const V M[7] = {V(1.66f, .055f, 0), V(1.54f, .042f, 0), V(1.40f, .010f, 0), V(1.26f, -.022f, 0), V(1.12f, -.040f, 0), V(1.00f, -.030f, 0), V(.93f, .010f, 0)}; F d = 9; V a(q.x, q.y, 0); for (int i = 0; i < 6; i++) d = min(d, sdCap(a, M[i], M[i + 1], 0, 0)); return d; }
inline F patte(V q, V a, V b, V c, bool devant) { F s = q.z > 0 ? 1.f : -1.f; (void)s; F l = sdCap(q, a, b, .082f, .064f); l = smin(l, sdCap(q, b, c, .060f, .046f), .035f); V pm(c.x, BY + BR + .045f, 0); l = smin(l, sdCap(q, c, pm + V(0, .01f, c.z * .35f), .046f, .050f), .03f);      // la pince : deux doigts groupés d'un côté, trois de l'autre
  for (int cote = -1; cote < 2; cote += 2) { int nd = (cote > 0) == devant ? 2 : 3; for (int k = 0; k < nd; k++) { F x0 = c.x + (k - (nd - 1) * .5f) * .040f, x1 = c.x + (k - (nd - 1) * .5f) * .058f; V pr = V(x0, pm.y, cote * .03f); for (int i = 1; i <= 4; i++) { F th = PI / 2 - cote * (i * .50f), R = BR + .026f; V pt(mix(x0, x1, i / 4.f), BY + sinf(th) * R, cosf(th) * R); l = smin(l, sdCap(q, pr, pt, .030f, .027f - .002f * i), .012f); pr = pt; } F th = PI / 2 - cote * 2.35f; l = min(l, sdCap(q, pr, V(x1, BY + sinf(th) * (BR + .012f), cosf(th) * (BR + .012f)), .015f, .003f)); } } return l; }
inline F gonfle(V q) { F s = -Fm().corps(q.x, q.y), tete = sst(.70f, .98f, q.x); F W = mix(.262f, .205f, tete) * (1 - .35f * sst(-.5f, -1.f, q.x)), R = mix(.36f, .24f, tete); if (tete > 0) W *= 1 - .55f * tete * sst(.24f, .46f, q.y - .10f * (1.2f - q.x)) ; F u = 1 - min(s / R, 1.f), z = q.z / W; return (sqrtf(z * z + u * u) - 1) * min(W, R) * .85f; }
inline F corps(V q) {
  F d = gonfle(q); F az = fabsf(q.z); V m(q.x, q.y, az);
  d += .0035f * sinf(q.x * 34 + q.y * 8) * sst(-.62f, -.4f, q.x) * sst(.55f, .35f, q.x) * sst(-.4f, -.1f, q.y) * sst(.42f, .15f, q.y);      // les côtes, à peine
  F cr = min(sdCap(m, V(1.60f, .165f, .055f), V(1.36f, .270f, .105f), .022f, .024f), min(sdCap(m, V(1.36f, .270f, .105f), V(1.10f, .355f, .120f), .024f, .026f), sdCap(m, V(1.10f, .355f, .120f), V(.86f, .515f, .035f), .026f, .022f))); d = smin(d, cr, .045f);      // l'arête du front et du casque
  d = smin(d, sdEll(m - V(1.60f, .155f, .045f), V(.085f, .038f, .030f)), .03f);      // les deux bosses du museau
  d = smin(d, sdCap(m, V(.84f, .07f, .13f), V(.98f, -.06f, .15f), .06f, .05f), .06f);      // la joue
  if (q.x > .85f) d += .013f * gauss(bouche(q) / .009f) * sst(.0f, .03f, az);
  d = smin(d, oeil(q), .022f);
  if (q.y > .0f) for (auto &c : Fm().dos) if (fabsf(c.x - q.x) < .07f) d = smin(d, sdCap(q, c, c + V(-.012f, .036f + .012f * sst(-.2f, .5f, c.x), 0), .014f, .003f), .012f);
  if (q.x > .35f && q.y < .1f) for (auto &c : Fm().gorge) if (fabsf(c.x - q.x) < .07f) d = smin(d, sdCap(q, c, c + V(-.006f, -.030f, 0), .013f, .003f), .012f);
  if (q.x < -.5f) { const Queue &T = Q(); F t = 9; for (int i = 0; i + 1 < T.n; i++) t = min(t, sdCap(q, T.p[i], T.p[i + 1], T.r[i], T.r[i + 1])); d = smin(d, t, .06f); }
  if (q.y < .05f) { d = smin(d, patte(q, V(.52f, -.20f, .15f), V(.86f, -.40f, .30f), V(.74f, -.73f, .13f), true), .05f); d = smin(d, patte(q, V(.46f, -.22f, -.15f), V(.70f, -.50f, -.28f), V(.42f, -.74f, -.12f), true), .05f); d = smin(d, patte(q, V(-.56f, -.10f, .14f), V(-.94f, -.36f, .30f), V(-.72f, -.73f, .13f), false), .05f); d = smin(d, patte(q, V(-.52f, -.14f, -.14f), V(-.72f, -.46f, -.28f), V(-.40f, -.74f, -.12f), false), .05f); }
  return d; }
inline F brancheF(V q) { F a = atan2f(q.z, q.y - BY), x = q.x; F ax = .03f * sinf(x * .9f), r = len(V(0, q.y - BY - ax * 0, q.z)); F n1 = fbm(V(x * 2.2f, cosf(a) * 1.6f, sinf(a) * 1.6f), 3), n2 = fabsf(vnoise(V(x * 3.f, cosf(a) * 7.f, sinf(a) * 7.f))); F noeud = .035f * gauss((x - 1.75f) / .12f) + .03f * gauss((x + 2.35f) / .16f) + .02f * gauss((x - .12f) / .10f) * (cosf(a) < 0 ? 1.f : .2f); return (r - BR - .016f * n1 + .012f * sst(.22f, .0f, n2) - noeud) * .8f; }
inline F feuille(V q, V o, V d, V n, F L) { V t = norm(cross(n, d)), r = q - o; F x = dot(r, d) / L, y = dot(r, t) / L, z = dot(r, n) / L; if (x < -.3f || x > 1.3f) return len(r - d * (L * .5f)) - L * .7f; z += .16f * (x - .3f) * (x - .3f) + .35f * y * y - .010f * cosf(y * 44 + x * 30) * sst(.0f, .12f, fabsf(y)) * .3f; F w = .30f * powf(max(0.f, sinf(PI * powf(clampf(x), .75f))), .8f); F e = max(fabsf(y) - w, max(-x, x - 1)); return max(e, fabsf(z) - .010f - .012f * gauss(y / .012f)) * L * .7f; }
inline F feuilles(V q) { return min(min(feuille(q, V(1.78f, BY + .06f, .05f), norm(V(.55f, .75f, .35f)), norm(V(-.6f, .55f, .55f)), .62f), feuille(q, V(-2.36f, BY + .05f, .05f), norm(V(-.42f, .80f, .30f)), norm(V(.55f, .3f, .75f)), .58f)), feuille(q, V(-2.30f, BY - .05f, .05f), norm(V(.15f, -.90f, .40f)), norm(V(.35f, .35f, .85f)), .5f)); }
struct Data { Grid g, b, f; void build() { g.build(V(-1.95f, -1.10f, -.44f), V(1.78f, .70f, .44f), .0125f, [](V q) { return corps(q); }); b.build(V(-4.2f, -1.18f, -.28f), V(4.2f, -.62f, .28f), .016f, [](V q) { return brancheF(q); }); f.build(V(-2.75f, -1.5f, -.25f), V(2.35f, -.1f, .55f), .016f, [](V q) { return feuilles(q); }); } };
inline Data &KD() { static Data d; return d; }
// ── les écailles : un pavé de petits grains bombés, avec des tubercules plus gros ici et là
inline F ecaille(V q, F &teinte, F &bord) { F id, id2; F w = worley(q * 38.f, id), g = worley(q * 17.f + V(5), id2); F gros = sst(.52f, .62f, id2) * sst(.06f, .22f, g); teinte = id; bord = mix(sst(0.f, .22f, w), sst(.02f, .18f, g), gros); return mix(sst(0.f, .38f, w) * .0030f, sst(.02f, .55f, g) * .0062f, gros); }
}
struct Kameleon : SdfScene {
  F k = 0; F souffle = 0;                                    // k : 0 vert (calme) → 1 jaune et orange (excité)
  enum { ANIMAL, BRANCHE, FEUILLE };
  Kameleon() { lo = V(-4.2f, -2.1f, -.6f); hi = V(4.2f, 1.6f, .7f); pas = .78f; dn = .004f; fin = .0005f; }
  static F peau(V q) { F d = kam::KD().g(q); if (d < .02f) { F t, b; d -= kam::ecaille(q, t, b) * sst(.02f, .008f, fabsf(d)); } return d; }
  F forme(V p) override { V q = kam::loc(p); return min(peau(q), min(kam::KD().b(q), kam::KD().f(q))); }
  void matiere(V p, int face, V n, Mat &m) override {
    V q = kam::loc(p); F a = peau(q), b = kam::KD().b(q), f = kam::KD().f(q); m.kind = DIFF; m.nb = n;
    if (f < a && f < b) { F v = vnoise(q * 9.f); m.alb = mix(hex(0x2A6A22), hex(0x5C9C34), .5f + .5f * v); m.rough = .38f; m.f0 = .035f; m.ras = .3f; return; }
    if (b < a) { F an = atan2f(q.z, q.y - kam::BY), g = fbm(V(q.x * 4, cosf(an) * 6, sinf(an) * 6), 4), l = fbm(q * 5.f + V(9), 3); m.alb = mix(hex(0x3B2B20), hex(0x8A6C4E), clampf(.45f + .9f * g)); m.alb = mix(m.alb, hex(0x9DB08A), .75f * sst(.12f, .30f, l) * sst(-.3f, .4f, n.y + .3f)); m.rough = .75f; m.f0 = .025f; m.ras = .3f; m.nb = bumpN(n, q, 26, .16f, 3); return; }
    couleur(q, n, m); }
  void couleur(V q, V n, Mat &m) const {
    F te, bo; kam::ecaille(q, te, bo); F n1 = fbm(q * 2.4f, 3), n2 = vnoise(q * 9.f), az = fabsf(q.z); m.kind = SSS; m.mfp = .010f; m.rough = .56f; m.f0 = .03f; m.ras = .3f;
    // au calme : vert, barres vert-bleu ; excité : jaune, barres orange à rouge. La bande claire du flanc reste.
    V fond = mix(mix(hex(0x3FA045), hex(0x74B83E), clampf(.45f + .9f * n1)), mix(hex(0xF0BE22), hex(0xF7D94A), .5f + n1), k), bar = mix(mix(hex(0x16705A), hex(0x1F8A54), .5f + n2 * .5f), mix(hex(0xD9481A), hex(0xEE7A22), .5f + .5f * n2), k);
    F ph = q.x * 11.2f + .9f * q.y + .5f * n1, ba = sst(-.15f, .75f, sinf(ph) + .45f * n1) * sst(-.44f, -.26f, q.y) * sst(-.98f, -.72f, q.x) * sst(.80f, .62f, q.x); V c = mix(fond, bar, .85f * ba);
    if (q.x < -.80f) { const kam::Queue &T = kam::Q(); F best = 9, s = 0; int j = 0; for (int i = 0; i < T.n; i++) { F d = len(q - T.p[i]); if (d < best) best = d, j = i; } s = j * .62f; F qb = sst(-.1f, .4f, sinf(s * 1.25f)); c = mix(fond, bar, .8f * qb); }      // la queue annelée
    F tete = sst(.74f, .92f, q.x); V cou = mix(mix(hex(0x58A83C), hex(0x9CC24A), .5f + n1), mix(hex(0xF2A81E), hex(0xF6D23C), .5f + n1), k); c = mix(c, cou, tete);
    F ventre = sst(-.24f, -.40f, q.y) * (1 - tete) * sst(-.75f, -.5f, q.x); c = mix(c, mix(hex(0xA9CB8E), hex(0xF4DFA0), k), .6f * ventre);
    if (q.y < -.22f && (az > .17f || q.y < -.46f)) c = mix(fond, bar, .55f * sst(-.1f, .5f, sinf(q.y * 34 + q.x * 6)));      // les pattes
    F yb = q.y - (.055f + .05f * sinf(q.x * 2.2f + .5f)), st = sst(.050f, .018f, fabsf(yb) + .020f * n2 + .030f * vnoise(V(q.x * 7.f, q.y * 9.f, 3.f)) - .004f) * sst(-.80f, -.62f, q.x) * sst(.80f, .60f, q.x) * sst(.10f, .17f, az); c = mix(c, mix(hex(0xCFE9E4), hex(0xFFF6DA), k), .72f * st);      // la bande claire
    if (tete > .5f) { F b = kam::bouche(q); if (q.y < .3f) c = mix(c, hex(0xE9EFD6), .70f * sst(.040f, .012f, b)); c = c * (1 - .75f * gauss(b / .0065f)); F ar = sst(.05f, .015f, fabsf(q.y - mix(.20f, .46f, (1.5f - q.x) / .62f))); c = mix(c, mix(hex(0x2E8C7A), hex(0xE0601C), k), .45f * ar * sst(.03f, .08f, az)); }
    F oe = kam::oeil(q); if (oe < .012f && az > .10f) { V e = kam::oeilC(q), ax = kam::regard(q), d = norm(q - e); F ca = dot(d, ax), an = atan2f(d.y - ax.y * ca, d.x - ax.x * ca), r = acosf(clampf(ca, -1, 1)); F ray = sst(-.1f, .4f, sinf(an * 9)); c = mix(mix(hex(0x66AE48), hex(0xF0B628), k), mix(hex(0x1D7460), hex(0xD8501C), k), .7f * ray * sst(.32f, .5f, r)); c = c * (.80f + .20f * sst(-.3f, .5f, cosf(r * 40)));      // la paupière en cône, rayée
      if (r < .30f) c = mix(hex(0xD8C27A), c, sst(.20f, .30f, r)); if (r < .165f) { m.kind = DIFF; m.alb = r < .10f ? V(.004f) : mix(hex(0x9A5A18), hex(0x3A200C), sst(.15f, .10f, r)); m.rough = .04f; m.f0 = .06f; return; } }
    c = c * (.88f + .24f * te) * (.62f + .38f * bo); m.alb = V(min(c.x, .93f), min(c.y, .93f), min(c.z, .93f)); }
};
