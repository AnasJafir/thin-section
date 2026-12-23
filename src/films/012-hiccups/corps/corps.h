// Le corps du hoquet, en centimètres (1 unité de scène = 20 cm). Peau : modèle libre MakeHuman (CC0), changé en grille. Dedans : coupe médiane dessinée (coupe.txt), voies aériennes, poumon gauche, bronches, œsophage, aorte et diaphragme en volume.
// Axes : x vers l'avant, y vers le haut, z vers la droite du sujet. Le côté z < 0 (gauche du sujet) porte l'intérieur ; le cœur n'est pas dessiné, pour laisser voir le poumon.
#pragma once
#include "maillage.h"
#include "scene_sdf.h"
namespace anat {
const F CM = 20;
inline F ell(V p, V c, V r) { V q = (p - c) / r; F k = len(q), k2 = len(q / r); return k2 > 1e-6f ? k * (k - 1) / k2 : -min(r.x, min(r.y, r.z)); }
inline F caps(V p, V a, V b, F ra, F rb) { V pa = p - a, ba = b - a; F h = clampf(dot(pa, ba) / dot(ba, ba)); return len(pa - ba * h) - mix(ra, rb, h); }
template <int N> inline F fil(V p, const V (&P)[N], const F (&r)[N]) { F d = 1e9; for (int i = 0; i + 1 < N; i++) d = min(d, caps(p, P[i], P[i + 1], r[i], r[i + 1])); return d; }
inline F tab(F y, const F (*T)[2], int n) { if (y >= T[0][0]) return T[0][1]; for (int i = 1; i < n; i++) if (y >= T[i][0]) return mix(T[i][1], T[i - 1][1], sst(0, 1, (y - T[i][0]) / (T[i - 1][0] - T[i][0]))); return T[n - 1][1]; }
inline F ext(F s, F az, F W, F r) { F a = s + r, b = az - W + r; return min(max(a, b), 0.f) + len(V(max(a, 0.f), max(b, 0.f), 0)) - r; }      // forme plate épaissie de -W à W, bords ronds

struct Atlas {
  Grid tete, tronc, voie, poum, cage, tubes; std::vector<Plat> P; const Plat *nez, *gorge, *bouche; std::vector<const Plat *> pleins; bool pret = false;
  const Plat *get(const char *n) { for (auto &q : P) if (q.nom == n) return &q; fprintf(stderr, "forme absente : %s\n", n); exit(3); }
  // ── volumes calculés une fois
  F voieF(V p) const {      // l'air du nez aux bronches ; la fente des cordes vocales est ajoutée après (elle bouge)
    F az = fabsf(p.z), n = ext((*nez)(p.x, p.y), az, .45f + .85f * sst(16.2f, 14.6f, p.x) - .55f * sst(12.f, 13.4f, p.y), .18f); V q(p.x, p.y, az);
    F co = min(min(ell(q, V(11.4f, 10.55f, 1.25f), V(3.1f, .42f, .72f)), ell(q, V(10.9f, 11.65f, 1.25f), V(2.5f, .36f, .62f))), ell(q, V(10.4f, 12.55f, 1.1f), V(1.3f, .26f, .5f))); n = smax(n, -co, .16f);      // les trois cornets
    static const F W[][2] = {{8.5f, 1.35f}, {5.f, 1.45f}, {2.5f, 1.35f}, {.6f, .9f}, {-.6f, .5f}, {-1.12f, .3f}, {-1.45f, .72f}, {-1.95f, .75f}, {-2.7f, .78f}, {-4.6f, .85f}}; F g = ext((*gorge)(p.x, p.y), az, tab(p.y, W, 10), .22f);
    F b = ext((*bouche)(p.x, p.y), az, 2.3f - .11f * max(0.f, p.x - 9.f) * max(0.f, p.x - 9.f) * .55f, .25f); F d = min(min(n, g), b); if (d < .8f) for (auto *s : pleins) if (s->dans(p.x, p.y)) d = max(d, -ext((*s)(p.x, p.y), az, s->nom == "epiglotte" ? 1.05f : s->nom == "voile" ? 1.2f : s->nom == "langue" ? 2.1f : 3.f, .1f));
    return d; }
  static F poumonF(V p) {      // poumon gauche (z < 0) : sommet au-dessus de la clavicule, creux laissé par le cœur, sillon de l'aorte, scissure oblique
    F az = -p.z; static const F X0[][2] = {{-4.4f, .4f}, {-6.f, -1.4f}, {-9.f, -3.2f}, {-13.f, -4.9f}, {-20.f, -5.7f}, {-28.f, -5.4f}, {-38.f, -4.4f}}, X1[][2] = {{-4.4f, 1.6f}, {-6.f, 3.5f}, {-9.f, 5.9f}, {-13.f, 8.3f}, {-18.f, 9.8f}, {-24.f, 10.6f}, {-38.f, 11.2f}}, Z0[][2] = {{-4.4f, 4.f}, {-7.f, 2.2f}, {-11.f, 1.35f}, {-20.f, .95f}, {-38.f, .9f}}, Z1[][2] = {{-4.4f, 5.f}, {-6.f, 7.f}, {-9.f, 9.4f}, {-14.f, 11.4f}, {-22.f, 12.6f}, {-38.f, 13.2f}};
    F a = tab(p.y, X0, 7), b = tab(p.y, X1, 7), c = tab(p.y, Z0, 5), e = tab(p.y, Z1, 6), rx = (b - a) / 2, rz = (e - c) / 2, qx = fabsf(p.x - (a + b) / 2) / rx, qz = fabsf(az - (c + e) / 2) / rz; F k = powf(powf(qx, 2.6f) + powf(qz, 2.6f), 1 / 2.6f); F d = (k - 1) * min(rx, rz) * .92f; d = max(d, p.y + 4.4f);
    d = smax(d, -ell(p, V(6.2f, -20.6f, .4f), V(4.6f, 5.6f, 4.9f)), .9f); d = smax(d, -(fil(p, AO, AOr) - .22f), .5f);      // empreintes du cœur et de l'aorte
    F f = (p.y + 17.2f) * .80f + (p.x - .8f) * .60f - .25f * sinf(p.x * .7f); d = max(d, .17f - fabsf(f) - .02f * max(0.f, -d) * 5); return d; }      // scissure
  static const V AO[8]; static const F AOr[8]; static const V OE[7]; static const F OEr[7];
  static F cageF(V p) { V q(p.x, p.y, -fabsf(p.z)); return min(poumonG(q) - .38f, 1e9f); }
  static F poumonG(V p) {      // la place du poumon, sans creux ni scissure
    F az = -p.z; static const F X0[][2] = {{-4.2f, .4f}, {-6.f, -1.6f}, {-9.f, -3.4f}, {-13.f, -5.1f}, {-20.f, -5.9f}, {-28.f, -5.6f}, {-38.f, -4.6f}}, X1[][2] = {{-4.2f, 1.6f}, {-6.f, 3.6f}, {-9.f, 6.f}, {-13.f, 8.4f}, {-18.f, 9.9f}, {-24.f, 10.7f}, {-38.f, 11.3f}}, Z1[][2] = {{-4.2f, 5.f}, {-6.f, 7.1f}, {-9.f, 9.5f}, {-14.f, 11.5f}, {-22.f, 12.7f}, {-38.f, 13.3f}}, Z0[][2] = {{-4.2f, 4.f}, {-7.f, 2.1f}, {-11.f, 1.2f}, {-20.f, .8f}, {-38.f, .8f}};
    F a = tab(p.y, X0, 7), b = tab(p.y, X1, 7), c = tab(p.y, Z0, 5), e = tab(p.y, Z1, 6), rx = (b - a) / 2, rz = (e - c) / 2, qx = fabsf(p.x - (a + b) / 2) / rx, qz = fabsf(az - (c + e) / 2) / rz; F k = powf(powf(qx, 2.6f) + powf(qz, 2.6f), 1 / 2.6f); return max((k - 1) * min(rx, rz) * .92f, p.y + 4.2f); }
  void prepare(const char *bin, const char *coupe) {
    if (pret) return; Maillage M; if (!M.lire(bin)) { perror(bin); exit(3); } M.grille(tete, V(-11, -5, 0), V(18.6f, 26.6f, 10.6f), .11f); M.grille(tronc, V(-12, -63.5f, 0), V(19, -1, 27.6f), .25f);
    P = lirePlats(coupe); for (auto &q : P) q.grille(.05f, q.nom.rfind("vide_", 0) == 0 ? 1.2f : .35f); nez = get("vide_nez"); gorge = get("vide_gorge"); bouche = get("vide_bouche"); for (auto n : {"langue", "voile", "epiglotte", "dent_haut", "dent_bas", "palais_os", "machoire", "arytenoide"}) pleins.push_back(get(n));
    voie.build(V(4.2f, -5.2f, 0), V(17.6f, 14, 3.2f), .07f, [&](V p) { return voieF(p); });
    poum.build(V(-7.5f, -38, -14), V(12.5f, -3.4f, 0), .15f, [&](V p) { return poumonF(p); }); static const Plat th = [] { Plat q; q.P = {1.9f, -9.8f, 2.5f, -8.3f, 3.3f, -7.3f, 4.3f, -6.75f, 5.4f, -6.7f, 6.3f, -7.2f, 7.0f, -8.4f, 7.7f, -10.2f, 8.9f, -13.5f, 9.85f, -17.5f, 10.3f, -21, 10.7f, -25, 11.3f, -28, 11.4f, -38, 2.9f, -38, 2.2f, -34, 1.3f, -30.5f, .5f, -27, .1f, -23, .0f, -19, .15f, -15.5f, .7f, -12.4f}; q.grille(.1f, 1.f); return q; }();
    cage.build(V(-8, -39, -15), V(12.5f, -3, 0), .15f, [&](V p) { return smin(cageF(p), ext(th(p.x, p.y), fabsf(p.z), 2.6f, .5f), .8f); });
    tubes.build(V(-2.5f, -37, -6), V(8.5f, -4, 0), .1f, [&](V p) { return tubesF(p); }); pret = true; }
  static F tubesF(V p) { return min(min(trachee(p), oeso(p)), aorte(p)); }
  static F trachee(V p) {      // trachée et bronches : anneaux en C, ouverts en arrière
    const V A(6.1f, -4.2f, 0), B(3.15f, -14.6f, 0), G(1.7f, -17.4f, -4.2f), D(1.9f, -17.6f, 3.6f); V ax = norm(B - A); F s = dot(p - A, ax), h = clampf(s, 0, len(B - A)); V q = p - A - ax * h; F rq = len(q), av = rq > 1e-4f ? dot(q, norm(cross(V(0, 0, 1), ax))) / rq : 0; F r = 1.12f + .085f * cosf(s * TAU / .69f) * sst(-.55f, -.25f, av); F d = rq - r; auto br = [&](V E) { V a = norm(E - B); F t = clampf(dot(p - B, a), 0, len(E - B)); return len(p - B - a * t) - .84f - .06f * cosf(t * TAU / .6f); }; return smin(d, min(br(G), br(D)), .35f); }
  static F oeso(V p) { V q(p.x, p.y, p.z * .7f); return fil(q, OE, OEr); } static F aorte(V p) { return fil(p, AO, AOr); }
  static F airBas(V p) { const V A(6.1f, -4.2f, 0), B(3.15f, -14.6f, 0), G(1.7f, -17.4f, -4.2f), D(1.9f, -17.6f, 3.6f); return min(caps(p, A, B, .85f, .85f), min(caps(p, B, G, .62f, .6f), caps(p, B, D, .62f, .6f))); }
  static F vaisseaux(V p) { return min(fil(p, OE2, OE2r), min(fil(p, AO, AI), caps(p, AO[0], AO[0] * 2 - AO[1], 1.05f, 1.05f))); } static const V OE2[7]; static const F OE2r[7], AI[8];
  F peau(V p) const { F az = fabsf(p.z); V q(p.x, p.y, az); if (p.y > -1.6f && az < 10.4f) return tete(q); if (p.y < -2.6f || az > 9.4f) return p.y > -1.2f ? min(max(tronc(V(q.x, -1.2f, q.z)), 0.f) + p.y + 1.2f, max(tete(q), .2f)) : tronc(q); return mix(tronc(q), tete(q), p.y + 2.6f); }
};
const V Atlas::AO[8] = {V(6.0f, -14.6f, -1.5f), V(5.1f, -12.8f, -1.7f), V(3.3f, -11.8f, -2.2f), V(1.2f, -12.4f, -3.0f), V(-.2f, -14.6f, -3.5f), V(-.6f, -20.f, -3.2f), V(.2f, -28.f, -1.9f), V(2.1f, -36.5f, -.2f)}; const F Atlas::AOr[8] = {1.25f, 1.25f, 1.2f, 1.15f, 1.1f, 1.05f, 1.0f, .95f}, Atlas::AI[8] = {1.12f, 1.05f, 1.f, .95f, .9f, .85f, .8f, .75f};
const V Atlas::OE[7] = {V(4.4f, -5.f, 0), V(3.6f, -7.f, 0), V(2.35f, -10.5f, 0), V(1.3f, -14.f, 0), V(.95f, -18.f, 0), V(1.3f, -22.5f, 0), V(3.9f, -30.5f, 0)}; const F Atlas::OEr[7] = {.5f, .5f, .5f, .5f, .5f, .52f, .55f};
const V Atlas::OE2[7] = {V(4.4f, -5.f, 0), V(3.6f, -7.f, 0), V(2.35f, -10.5f, 0), V(1.3f, -14.f, 0), V(.95f, -18.f, 0), V(1.3f, -22.5f, 0), V(3.9f, -30.5f, 0)}; const F Atlas::OE2r[7] = {.16f, .16f, .16f, .16f, .16f, .17f, .2f};
inline Atlas &atlas() { static Atlas A; return A; }
}

struct Corps : SdfScene {
  const anat::Atlas &A = anat::atlas(); F souffle = 0, gap = .3f, gD = 0, gL = 0, dy = 0; bool entier = false;       // souffle : 0 repos, 1 inspiration ; gap : demi-ouverture de la glotte (cm) ; dy : sursaut du corps ; entier : rien de creusé (avant la coupe)
  static constexpr F REPOS = -21.7f, COURSE = 4.f, EP = .75f;
  enum { PEAU, CHAIR, DIA, POUMON, TRACHEE, MUQUEUSE, CORDE, PLEVRE, AORTE, OESO, SANG, VENTRE };
  Corps() { lo = V(-.62f, -2.95f, -1.4f); hi = V(.96f, 1.34f, 1.4f); fin = .0005f; dn = .006f; pas = .9f; }
  F sommet() const { return REPOS - COURSE * souffle; }
  static F rr(F x, F z) { F u = (x - 3.2f) / 8.4f, w = z / 12.9f; return u * u + w * w; }
  F bosse(F x, F z) const { F r = rr(x, z), k = max(0.f, 1 - powf(r, 1.25f)); return k; }
  F domeY(F x, F z) const { F k = bosse(x, z), av = clampf((x - 3.2f) / 8.4f, -1, 1), E = av > 0 ? mix(-31.5f, -26.8f, av * av) : mix(-31.5f, -34.f, av * av), top = sommet() + 1.1f * gauss((fabsf(z) - 7) / 4.f), y = E + (top - E) * powf(k, .55f); F u = clampf((6.3f - x) / 5.2f); return y - 9.5f * gauss(z / 3.6f) * u * u * (1 - .12f * souffle); }
  F hd(V p) const { F y = domeY(p.x, p.z), e = .25f, gx = (domeY(p.x + e, p.z) - y) / e, gz = (domeY(p.x, p.z + e) - y) / e; return (p.y - y) / sqrtf(1 + min(gx * gx + gz * gz, 30.f)); }
  F pousse(F x, F y, F z) const { return (-22.6f - sommet()) * powf(bosse(x, z), .55f) * sst(-53.f, -30.f, y); }      // ce que le diaphragme déplace dans le ventre
  V detend(V p) const { p.y -= dy * sst(-45, -8, p.y); F g = (p.y + 38) / 8.5f; p.x -= .95f * souffle * expf(-g * g) * sst(2, 11, p.x); F h = (p.y + 17) / 9.f; p.x -= .28f * souffle * expf(-h * h) * sst(2, 11, p.x); return p; }      // le ventre avance un peu à l'inspiration
  F creux(V p, F &cav, F &lum, F &pou, F &tub, F &air) const {
    cav = lum = pou = tub = air = 1e3f; if (p.y > -6 && p.y < 14.5f && p.x > 3.5f) { lum = A.voie(V(p.x, p.y, fabsf(p.z))); if (p.y < 0 && p.y > -4) { F f = max(max(fabsf(p.y + 1.74f) - .24f, gap - fabsf(p.z)), 5.55f - p.x); f = len(V(max(fabsf(p.y + 1.74f) - .14f, 0.f), max(gap + .1f - fabsf(p.z), 0.f), 0)) - .1f; lum = max(lum, -max(f, fabsf(p.z) - 1.2f)); } }
    if (p.y < -3 && p.y > -40) { V q(p.x, p.y, -fabsf(p.z)); F h = hd(p); cav = max(A.cage(q), -h); if (cav < 2.f) { pou = p.z < .5f ? max(A.poum(p), .12f - h) : 1e3f; if (p.y > -37) { tub = max(A.tubes(q), .1f - h); } } if (p.y > -19) air = anat::Atlas::airBas(p); if (p.y > -37) air = min(air, max(anat::Atlas::vaisseaux(p), .1f - h)); }
    return 0; }
  F forme(V u) override { V p = detend(u * anat::CM); F b = A.peau(p); if (b > 1.2f || entier) return b / anat::CM; F c, l, o, t, a; creux(p, c, l, o, t, a); F d = max(b, -c); d = min(d, min(o, t)); d = max(d, -min(l, a)); return d / anat::CM; }
  int quoi(V p) const { F b = A.peau(p), c, l, o, t, a; creux(p, c, l, o, t, a); F m = fabsf(b); int k = PEAU; auto T = [&](F v, int n) { if (fabsf(v) < m) m = fabsf(v), k = n; }; if (entier) return PEAU; T(c, PLEVRE); T(o, POUMON); T(l, MUQUEUSE); if (t < 1e2f) { T(anat::Atlas::trachee(p), TRACHEE); T(anat::Atlas::oeso(p), OESO); T(anat::Atlas::aorte(p), AORTE); } if (a < 1e2f) { T(anat::Atlas::airBas(p), MUQUEUSE); T(anat::Atlas::vaisseaux(p), SANG); } if (k == PLEVRE && hd(p) < .12f) k = DIA; if (k == MUQUEUSE && fabsf(p.y + 1.74f) < .27f && fabsf(p.z) < gap + .32f) k = CORDE; return k; }
  // ── la peau : teint, lèvres, sourcils, cheveux courts, barbe rasée
  void teint(V p, V n, Mat &m) {
    F az = fabsf(p.z), n1 = fbm(p * .55f, 3), n2 = fbm(p * 3.1f + V(9), 3), n3 = vnoise(p * 9.f); V c = mix(hex(0xBC876A), hex(0xC59273), .5f + .30f * n1); c = c * (1 + .035f * n2 + .02f * n3); m.kind = SSS; m.mfp = .0085f; m.rough = .52f + .06f * n2; m.f0 = .024f; m.nb = bumpN(n, p, 5.5f, .035f, 2);
    if (p.y > 0) {
      F rouge = .5f * gauss((p.x - 14.2f) / 1.8f) * gauss((p.y - 10.2f) / 1.6f) * gauss((az - 3.6f) / 1.7f) + .55f * gauss((p.x - 16.8f) / .8f) * gauss((p.y - 9.8f) / 1.f) + .5f * gauss((p.x - 3.f) / 1.6f) * gauss((p.y - 12) / 2.6f) * sst(7.2f, 8.4f, az); c = mix(c, c * V(1.12f, .74f, .70f), clampf(rouge));
      F lar = 2.75f, u = az / lar, hau = 7.62f - .55f * u * u - .13f * gauss(az / .28f) , bas = 5.72f + .95f * u * u * u; F lev = sst(.10f, -.10f, p.y - hau) * sst(-.12f, .12f, p.y - bas) * sst(1.02f, .92f, u) * sst(12.6f, 13.6f, p.x); if (lev > 0) { c = mix(c, hex(0xA55A4E) * (1 + .12f * n3), .85f * lev); m.rough = mix(m.rough, .32f, lev); m.nb = norm(mix(m.nb, bumpN(n, V(p.x * .4f, p.y * .5f, p.z * 2.4f), 5.f, .05f, 2), lev)); }
      F mou = gauss((p.y - 6.72f) / .07f) * sst(1.05f, .9f, u) * sst(13.f, 14.f, p.x); c = c * (1 - .75f * mou);
      F bar = sst(9.0f, 7.6f, p.y + .32f * max(0.f, 12.5f - p.x) * -1.f) * sst(3.4f, 5.6f, p.x) * sst(.2f, 2.2f, p.y + .10f * p.x) * (1 - lev); F poil = sst(.15f, .55f, vnoise(p * 17.f)); c = mix(c, c * V(.70f, .72f, .78f), bar * (.45f + .5f * poil));      // barbe rasée
      F sx = az - 3.3f, sy = p.y - (15.9f + .34f * sst(-1.9f, .9f, sx) - .62f * sst(.9f, 2.6f, sx)), la = .34f * sst(-2.3f, -1.5f, sx) * (1 - .72f * sst(.2f, 2.5f, sx)) + .02f, e = sst(1.25f, .45f, fabsf(sy) / la) * sst(-2.3f, -1.7f, sx) * sst(2.7f, 1.9f, sx) * sst(10.f, 11.5f, p.x); if (e > 0) { F st = vnoise(V(sx * 5.5f - sy * 9.f, sy * 3.2f + sx * 1.2f, 3.f)) * .5f + .5f * vnoise(V(sx * 12.f - sy * 20.f, sy * 6.f, 7.f)); c = mix(c, hex(0x2C1D15), clampf(e * (.62f + .75f * st)) * .92f); m.rough = mix(m.rough, .6f, e); }
      V o(12.9f, 13.95f, 3.03f); F dy2 = len(V(p.x, p.y, az) - o) - 1.47f; F cil = sst(.16f, .02f, dy2) * sst(13.2f, 13.9f, p.x) * (p.y > 13.9f ? 1.f : .35f); c = mix(c, hex(0x1E120E), .9f * cil);
      F front = 21.1f - .55f * gauss((az - 1.f) / 2.f) + .12f * az, tempe = 13.6f - .28f * max(0.f, p.y - 13.f) * 0 - 3.4f * sst(20.5f, 17.5f, p.y) - 1.6f * sst(17.f, 14.f, p.y), H = max(p.y - front, min(tempe - 1.6f - p.x, 40.f)); H = min(H, p.y - (p.x > 2.2f ? 13.2f + 1.3f * sst(5.2f, 3.4f, p.x) * -1 : 7.4f + .5f * n1)); F oreille = len(V((p.x - 3.2f) / 2.5f, (p.y - 11.9f) / 3.3f, 0)); if (az > 6.9f) H = min(H, (oreille - 1) * 2.f);
      H += .22f * vnoise(p * 1.4f) + .30f * vnoise(p * 9.f); F ch = sst(-.35f, .9f, H); if (ch > 0) { V g(p.x * 2.2f, p.y * 2.2f, p.z * 2.2f); F br = fbm(V(g.x * 3.f + 2 * vnoise(p * .8f), g.y * 1.1f, g.z * 3.f) * 2.f, 3); c = mix(c, mix(hex(0x14100E), hex(0x2F241D), .5f + .7f * br), .93f * ch); m.kind = ch > .5f ? DIFF : SSS; m.rough = mix(m.rough, .55f, ch); m.f0 = mix(m.f0, .04f, ch); m.nb = norm(mix(m.nb, bumpN(n, V(p.x * 1.6f, p.y * .7f, p.z * 1.6f), 8.f, .16f, 2), ch)); } }
    else { F tet = len(V(p.y + 20.6f, az - 9.6f, 0)); if (p.x > 6) { c = mix(c, hex(0x9A6350), .7f * sst(1.4f, .9f, tet + .12f * n2)); } c = c * (1 - .16f * gauss((p.y + 47.6f) / .7f) * gauss(az / .5f)); }
    m.alb = c; }
  inline static thread_local V vue = V(0, 0, -1);      // direction du regard : pas de reflet rasant sur la peau (sinon un liseré piqué)
  void shade(const Ray &r, Hit &h, Mat &m) override { vue = r.d; SdfScene::shade(r, h, m); }
  void matiere(V u, int face, V n, Mat &m) override {
    V p = detend(u * anat::CM); F n1 = fbm(p * 1.1f, 3), n2 = fbm(p * 4.f + V(5), 3); m.kind = DIFF; m.rough = .42f; m.f0 = .035f; V rose = hex(0xEE6C8A);
    if (face == DEHORS) switch (quoi(p)) {
      case PEAU: teint(p, n, m); if (-dot(vue, n) < .24f) m.f0 = 0; return;
      case DIA: dia(p, m, n1, n2); m.rough = .3f; m.nb = bumpN(n, V(p.x * .5f, p.y, p.z * .5f), 3.f, .05f, 2); return;
      case POUMON: { F id, w = worley(p * .95f + V(.3f * n1), id), id2, w2 = worley(p * 3.4f, id2); m.alb = mix(hex(0xC9757A), hex(0xE4A2A0), .5f + .45f * n1 + .12f * (id - .5f)); m.alb = mix(m.alb, hex(0x9A5560), .30f * sst(.10f, .0f, w) + .10f * sst(.12f, 0.f, w2)); m.kind = SSS; m.mfp = .006f; m.rough = .30f; m.f0 = .04f; m.nb = bumpN(n, p, 2.4f, .07f, 3); return; }
      case TRACHEE: { V ax = norm(V(-2.95f, -10.4f, 0)); F s = dot(p - V(6.1f, -4.2f, 0), ax), an = .5f + .5f * cosf((s < 10.8f ? s / .69f : dot(p - V(3.15f, -14.6f, 0), norm(V(-1.45f, -2.8f, -4.2f))) / .6f) * TAU); m.alb = mix(hex(0xC98A80), hex(0xE9DCCF), sst(.25f, .7f, an)); m.rough = .3f; m.emis = rose * (.0f * gL); return; }
      case OESO: m.alb = mix(hex(0xB8706A), hex(0xCB8A80), .5f + .5f * sinf(p.z * 9 + 3 * n1) * .6f); m.rough = .34f; return;
      case AORTE: m.alb = mix(hex(0xC05A4E), hex(0xD6857A), .5f + .6f * n1); m.kind = SSS; m.mfp = .005f; m.rough = .3f; return;
      case SANG: m.alb = hex(0x6A1D20) * (1 + .2f * n2); m.rough = .25f; return;
      case CORDE: m.alb = mix(hex(0xF1E6DA), hex(0xFBF4EC), .5f + .5f * n2); m.rough = .18f; m.f0 = .055f; m.emis = rose * (1.2f * gL); return;
      case MUQUEUSE: { F b = sst(5, 8, p.y); m.alb = mix(hex(0xC56E69), hex(0xD98A80), .5f + .6f * n1); m.alb = mix(m.alb, hex(0xCB6A66), .4f * b); m.rough = .2f; m.f0 = .05f; m.nb = bumpN(n, p, 3.f, .05f, 2); m.emis = rose * (.5f * gL * gauss((p.y + 1.7f) / 1.3f)); return; }
      default: { F co = .5f + .5f * cosf((p.y + .55f * p.x) * TAU / 2.35f); m.alb = mix(hex(0xA9524E), hex(0xD8A698), sst(.45f, .8f, co)); m.rough = .24f; m.f0 = .045f; return; } }      // paroi vue du dedans : côtes sous la plèvre
    if (face == DOS) { coupe(p, m, n1, n2); return; }
    coupe(p, m, n1, n2); }
  void dia(V p, Mat &m, F n1, F n2) const { F a = atan2f(p.z * .65f, p.x - 5.f), r = len(V((p.x - 5.2f) / 3.6f, p.z / 5.2f, 0)), fib = .5f + .5f * sinf(a * 58 + 4 * n1); V mus = mix(hex(0x94262C), hex(0xC24444), .25f + .45f * fib + .35f * n2), ten = mix(hex(0xD9B8A6), hex(0xE9D2C2), .5f + .3f * fib); m.alb = mix(ten, mus, sst(.45f, .85f, r + .10f * n1)); m.rough = .36f; m.emis = hex(0xEE6C8A) * (.85f * gD); }
  // ── la face coupée : la première forme rencontrée, du dessus vers le fond
  void coupe(V p, Mat &m, F n1, F n2) const {
    F b = -A.peau(p), c, l, o, t, a; creux(p, c, l, o, t, a); m.rough = .34f; m.f0 = .04f; m.kind = DIFF; V rose = hex(0xEE6C8A); F e = 9, hh = p.y < -20 ? hd(p) : 9.f; V q = p; V base; bool ventre = false;
    if (t < 0 && c < 0) { if (anat::Atlas::trachee(p) < 0) { m.alb = hex(0xE4D8CC); return; } m.alb = anat::Atlas::oeso(p) < 0 ? hex(0xC98074) : hex(0xD98C7C); return; }
    if (o < 0 && c < .1f) { m.alb = mix(hex(0xC9757A), hex(0xE09A98), .5f + .5f * n2); return; }
    F in = A.cage(V(p.x, p.y, -fabsf(p.z))); if (in < .2f && hh > -EP && hh < .1f && p.y < -20) { dia(p, m, n1, n2); m.alb = mix(m.alb, hex(0xA8262E) * (1 + .22f * n2), .9f); m.emis = rose * (.85f * gD); return; }
    if (p.x > 1.4f && p.y < -21 && hh < -EP) { q.y += pousse(p.x, p.y, 0); ventre = true; }
    // fond : peau, graisse, puis chair
    F gr = p.y > 0 ? .55f : p.y > -26 ? .75f : 1.35f; if (b < .2f) base = mix(hex(0xC08A68), hex(0xD8A684), .5f + .5f * n1); else if (b < .2f + gr + .12f * n1 && !(p.y > 2 && p.x > 8)) { F id, w = worley(p * 3.2f, id); base = mix(hex(0xDDB36C), hex(0xEFD08E), .4f + .5f * id) * (.82f + .18f * sst(.02f, .2f, w)); } else base = p.y < -26 && p.x > 3 ? mix(hex(0xE0B87A), hex(0xEBCB92), .5f + .6f * n1) : mix(hex(0xA9504C), hex(0xC07066), .5f + .35f * n1 + .25f * n2);
    m.alb = base; if (p.y > 2 && p.x > 8) m.alb = b < .2f ? base : mix(hex(0xB9605A), hex(0xCB8074), .5f + .5f * n2);
    if (fabsf(p.y + 1.74f) < .30f && p.x > 5.5f && p.x < 7.45f && (*A.gorge)(p.x, p.y) < .06f) { m.alb = mix(hex(0xEBDCCB), hex(0xF8F0E6), .5f + .5f * n2); m.rough = .2f; m.emis = rose * (1.0f * gL); return; }      // les cordes vocales fermées, dans le plan de coupe
    F bord = 9; for (int i = (int)A.P.size() - 1; i >= 0; i--) { const Plat &s = A.P[i]; F x = s.mob ? q.x : p.x, y = s.mob ? q.y : p.y; if (!s.dans(x, y)) continue; F d = s(x, y); if (d >= 0) { bord = min(bord, d); continue; } if (s.nom[0] == 'v' && s.nom[4] == '_') continue; if (s.mob && (!ventre)) continue; tissu(s.tissu, V(x, y, p.z), -d, m, n1, n2); bord = min(bord, -d); break; }
    e = bord; m.alb = m.alb * (1 - .42f * sst(.075f, .0f, e)); m.alb = m.alb * (1 - .3f * sst(.1f, 0.f, min(min(fabsf(l), fabsf(c)), fabsf(a)))); if (gL > 0) m.emis += rose * (.55f * gL * gauss(len(V(p.x - 6.4f, p.y + 1.7f, 0)) / 1.7f)); }
  static void tissu(const std::string &t, V p, F e, Mat &m, F n1, F n2) {
    auto M = [&](unsigned a, unsigned b, F k) { m.alb = mix(hex(a), hex(b), clampf(k)); };
    if (t == "os") { F id, w = worley(p * 4.2f, id); M(0xE9DCC2, 0xF3EAD6, .5f + .5f * n1); if (e > .13f) { M(0xB9705A, 0xE2C09A, .25f + 2.6f * w); } m.rough = .5f; }      // os spongieux sous une couche compacte
    else if (t == "cartilage") { M(0xC9D3D2, 0xE3EAE6, .5f + .5f * n1); m.rough = .22f; } else if (t == "disque") { M(0xB7BDB6, 0xD9DBD0, .5f + .5f * sinf(e * 40)); m.rough = .25f; } else if (t == "noyau") { M(0xD5DFDC, 0xEEF2EC, .5f + n2); m.rough = .15f; }
    else if (t == "muscle2") { F f = fbm(V(p.x * 2.2f + p.y * .5f, p.y * .55f, 0) * 2.6f, 3); M(0x8E2F31, 0xB9524C, .5f + .9f * f); } else if (t == "tendon") M(0xE3D6C0, 0xF2E9D8, .5f + n1); else if (t == "graisse") { F id, w = worley(p * 3.f, id); M(0xE0B464, 0xF1D38E, .3f + .5f * id + w); }
    else if (t == "nerf") M(0xEFDDA8, 0xF8EECB, .5f + .8f * n2); else if (t == "liquide") M(0x5B3A44, 0x76505A, .5f + n1);
    else if (t == "cortex" || t == "cortex2") {      // circonvolutions : lignes sinueuses sombres (les sillons), écorce plus foncée au bord
      V w(p.x + 1.3f * vnoise(p * .55f), p.y + 1.3f * vnoise(p * .55f + V(17)), 0); F s = fabsf(vnoise(V(w.x * .72f, w.y * .72f, t == "cortex2" ? 3.3f : 8.1f))), l = sst(.085f, .02f, s); M(0xCF9187, 0xE6B4A6, .5f + .5f * n1 + .3f * sst(.05f, .3f, s)); if (t == "cortex") m.alb = mix(m.alb, hex(0x7C4348), .85f * l); m.rough = .24f; m.f0 = .05f; }
    else if (t == "blanche") { M(0xEAD9C6, 0xF7ECDD, .5f + n1); m.rough = .28f; } else if (t == "ventricule") M(0x4A2A34, 0x5E3842, .5f + n1);
    else if (t == "cervelet") { V c(1.6f, 12.f, 0); V d = p - c; F a = atan2f(d.y, d.x), r = len(d), s = sinf(r * 11 + 2.2f * sinf(a * 5) + 2 * n1); M(0xB9706C, 0xDDA497, .5f + .5f * s); m.rough = .28f; }
    else if (t == "glande") { F id, w = worley(p * 3.f, id); M(0xC98458, 0xE3AC7C, .3f + 2 * w); } else if (t == "sinus") { M(0x8A4442, 0xA65C56, .5f + n1); m.rough = .25f; }
    else if (t == "muqueuse") { M(0xCB6E68, 0xE09488, .5f + n2); m.rough = .24f; } else if (t == "langue") { F f = fbm(V(p.x * 1.2f, p.y * 1.2f, 0) + V(.8f * sinf(p.x * 1.1f + p.y), .8f * cosf(p.y * 1.3f), 0), 4); M(0x9C3A3C, 0xCB6660, .5f + 1.1f * f); if (e < .16f) m.alb = mix(hex(0xE09A8C), m.alb, .3f); }
    else if (t == "dent") { M(0xF1EADB, 0xFFFBF1, .5f + n1); if (e > .11f) m.alb = hex(0xE9D3A4); m.rough = .16f; m.f0 = .055f; }
    else if (t == "oesophage") { M(0xB4655E, 0xD08C80, e < .16f ? .3f : .9f); } else if (t == "artere") { M(0x7E1C20, 0x9C2A2A, .5f + n1); if (e < .13f) m.alb = hex(0xDFA38E); m.rough = .22f; }
    else if (t == "foie") { F id, w = worley(p * 1.9f, id); M(0x5E1F1B, 0x86332A, .35f + .5f * id + .5f * n1); m.alb = m.alb * (.86f + .14f * sst(0.f, .2f, w)); F v = len(V(p.x - 8.3f, (p.y + 27.4f) * 1.2f, 0)); if (v < .55f || len(V(p.x - 6.2f, p.y + 26.6f, 0)) < .34f || len(V(p.x - 10.2f, p.y + 30.f, 0)) < .3f) m.alb = hex(0x2E0D12); m.rough = .22f; m.f0 = .05f; }
    else if (t == "estomac" || t == "intestin") { M(0xC6776C, 0xE2A596, .5f + n2 + (e < .14f ? .4f : 0.f)); m.rough = .26f; } else if (t == "creux") { M(0x8E4642, 0xB56A5E, .5f + 1.4f * fbm(p * 3.4f, 3)); m.alb = m.alb * (.55f + .45f * sst(.5f, 0.f, e)); m.rough = .22f; } }
  void objet(const Prim &q, V u, V n, Mat &m) override {
    if (q.mat == 1) {      // l'œil : blanc, iris brun, pupille
      V d = norm(V(dot(n, q.ax), dot(n, q.ay), dot(n, q.az))); F a = acosf(clampf(d.x, -1, 1)), an = atan2f(d.y, d.z); F ir = .43f, pu = .19f; m.kind = DIFF; m.rough = .05f; m.f0 = .05f; m.nb = n;
      if (a < pu) m.alb = V(.004f); else if (a < ir) { F st = fbm(V(an * 5.f, a * 9.f, 2.f), 3); m.alb = mix(hex(0x3A1F10), hex(0x7A4B28), .5f + .8f * st) * (1 - .6f * sst(ir - .07f, ir, a)); } else { F ve = sst(.2f, .02f, fabsf(vnoise(V(an * 3.f, a * 7.f, 1.f) * 2.f))); m.alb = mix(hex(0xD9CFC6), hex(0xC98F84), .18f * ve + .35f * sst(.75f, 1.3f, a)); }
      F ombre = sst(.10f, .55f, d.y); m.alb = m.alb * (1 - .55f * ombre); return; }
    m.alb = hex(0xCFEFFF); m.rough = .25f; m.emis = hex(0x9FD8FF) * .35f; }
  void yeux() { for (int s = -1; s < 2; s += 2) { if ((s > 0 && zc < .1f) || (s < 0 && zmin > -.1f)) continue; Prim q; q.mat = 1; V c(12.9f, 13.95f + dy, 3.03f * s); q.c = c / anat::CM; q.r = 1.45f / anat::CM; q.ax = norm(V(1, -.02f, s * -.03f)); q.az = norm(cross(q.ax, V(0, 1, 0))); q.ay = cross(q.az, q.ax); B.P.push_back(q); } }
};
