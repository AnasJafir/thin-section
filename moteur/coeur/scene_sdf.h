// Scène de départ pour un film neuf : un ou plusieurs volumes décrits par une fonction de distance, un plan de coupe, et des petits objets (sphères, grains).
// Il suffit d'écrire forme() et matiere(). Les scènes plus lourdes (voir exemples/carie) écrivent leur propre Scene.
#pragma once
#include "engine.h"
struct SdfScene : Scene {
  V lo = V(-2), hi = V(2);                  // boîte qui contient tout le volume
  F zc = 1e3f, zmin = -1e3f;                // coupe : on ne garde que zmin < z < zc
  F pas = .88f, fin = .0006f, dn = .004f;   // prudence de la marche (baisser si trous), précision, pas des normales
  Bvh B;                                    // petits objets ; B.build() après les avoir ajoutés
  enum { DEHORS, COUPE, DOS };
  virtual F forme(V p) = 0;                 // distance au volume plein, négative dedans
  virtual void matiere(V p, int face, V n, Mat &m) = 0;              // face : DEHORS (peau), COUPE (z = zc) ou DOS (z = zmin)
  virtual void objet(const Prim &q, V p, V n, Mat &m) { m.alb = V(.8f); m.rough = .3f; }
  F map(V p, int &w) { F d = forme(p); w = DEHORS; F c = p.z - zc; if (c > d) d = c, w = COUPE; c = zmin - p.z; if (c > d) d = c, w = DOS; return d; }
  F sdf(int o, int sub, V p, F time) override { if (o == 1) return B.sdf(sub, p, time); int w; return map(p, w); }
  V sdfN(int o, int sub, V p, F time) override { if (o == 1) return Scene::sdfN(o, sub, p, time); int w; map(p, w); if (w == COUPE) return V(0, 0, 1); if (w == DOS) return V(0, 0, -1); auto f = [&](V q) { return forme(q); }; F e = dn; return norm(V(f(p + V(e, 0, 0)) - f(p - V(e, 0, 0)), f(p + V(0, e, 0)) - f(p - V(0, e, 0)), f(p + V(0, 0, e)) - f(p - V(0, 0, e))) + V(0, 0, 1e-9f)); }
  bool march(const Ray &r, F tm, F &tt, int &w) {
    V a = lo, b = hi; b.z = min(b.z, zc + fin * .8f); a.z = max(a.z, zmin - fin * .8f); if (b.z <= a.z) return false; F t0 = 1e-4f, t1 = tm;
    for (int k = 0; k < 3; k++) { F iv = 1 / (fabsf(r.d[k]) > 1e-9f ? r.d[k] : 1e-9f), u = (a[k] - r.o[k]) * iv, v = (b[k] - r.o[k]) * iv; t0 = max(t0, min(u, v)); t1 = min(t1, max(u, v)); } if (t0 >= t1) return false;
    F t = t0; for (int i = 0; i < 240 && t < t1; i++) { F d = map(r.o + r.d * t, w); if (d < fin + t * .00004f) { tt = t; return true; } t += max(d * pas, fin * 1.3f); } return false; }
  void hit(const Ray &r, Hit &h) override { F t; int w; if (march(r, h.t, t, w)) { h.t = t; h.obj = 0; h.flag = w; h.sub = 0; } B.hit(r, h, 1); if (h.obj == 0) h.n = sdfN(0, 0, r.o + r.d * h.t, 0); }
  bool occ(const Ray &r, F tm) override { Hit h; h.t = tm; if (B.hit(r, h, 1, true)) return true; F t; int w; return march(r, tm, t, w); }
  void shade(const Ray &r, Hit &h, Mat &m) override { m.nb = h.n; if (h.obj == 1) objet(B.P[h.sub], h.p, h.n, m); else matiere(h.p, h.flag, h.n, m); }
};
// un éclairage de studio pour commencer : grande lumière chaude à gauche, liseré froid à droite, un peu de face ; e = taille du sujet
inline void studio(Scene &S, F e = 1, F force = 1) { S.L.clear(); S.lsum = 0; V T(0); S.light(quad(V(-3.6f, 4.2f, 4.f) * e, T, 2.6f * e, 2.2f * e, V(1.f, .93f, .83f) * (16 * force))); S.light(quad(V(4.6f, 2.8f, -2.4f) * e, T, .9f * e, 3.4f * e, V(.72f, .86f, 1.f) * (14 * force))); S.light(quad(V(3.f, .6f, 6.f) * e, T, 1.6f * e, 2.f * e, V(1.f, .94f, .86f) * (3.f * force))); S.amb = V(.11f, .11f, .12f) * force; }
