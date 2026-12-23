// Le film : plans et fondus, rendu d'une image, débruitage, étalonnage, ligne de commande. Ne connaît ni les objets d'un film ni la charte.
#pragma once
#include "engine.h"
#include "temps.h"     // écrit par outils/preparer.py : EDIT, TOTAL, FPS, FORMAT_L, FORMAT_H et les repères de la voix (voix::n05, voix::n05f)
#include "look.h"      // la charte choisie (habillage/<nom>) : fond, courbe, halo, vignette, grain
#include <memory>
#include <chrono>

// Un plan, à un instant donné. w : poids dans le fondu ; bg, bgt : force et teinte du fond ; eps : recul des rayons (0 = automatique ; 1.6e-3 pour les scènes où 1 unité est toute petite à l'image) ; spp : multiplie le nombre d'échantillons du plan ; an : repères des étiquettes.
struct Layer { std::unique_ptr<Scene> s; std::function<Cam(F)> cam; F w = 1; F bg = 1; V bgt = V(0); std::vector<std::pair<std::string, V>> an; F eps = 0; F spp = 1; };
struct Coupe { F t, fondu; };          // début d'un plan et durée du fondu qui y mène
// Ce qu'un film doit dire (scenes.h). La carte de fin vient de la charte (fin.h) ; le film lui donne ses deux moitiés et sa lame mince.
struct CarteFin { std::unique_ptr<Scene> moitie[2]; std::function<F(V, V &, F &)> tranche; F ecart = 2.12f, haut = 1.1f, zoom = 1.18f, dy = .28f; };
struct Film {
  virtual ~Film() {}
  virtual void prepare() {}                                    // calculs faits une fois (grilles de distances)
  virtual std::vector<Coupe> coupes() = 0;                     // le premier plan commence à 0
  virtual Cam cam(int plan, F t) = 0;
  virtual void plan(int k, F t, Layer &l) = 0;                 // remplit l.s, l.an et, au besoin, l.bg, l.eps, l.spp
  virtual CarteFin fin() { return CarteFin(); }
};
Film *creerFilm();                                             // défini par le scenes.h du film
#include "fin.h"                                               // charte : void finPlan(Film &, F u, Layer &)

inline std::vector<Layer> layers(Film &f, F t) {
  std::vector<Coupe> C = f.coupes(); int n = C.size(); if (TOTAL > EDIT) C.push_back({EDIT, 0}); C.push_back({1e6f, 0}); std::vector<Layer> O;
  for (int k = 0; k + 1 < (int)C.size(); k++) {
    F a = C[k].t, b = C[k + 1].t, X = C[k].fondu, Y = C[k + 1].fondu; F w = (k == 0 ? 1.f : X > 0 ? sst(a - X / 2, a + X / 2, t) : t >= a ? 1.f : 0.f) * (Y > 0 ? 1 - sst(b - Y / 2, b + Y / 2, t) : t < b ? 1.f : 0.f);
    if (w <= .001f) continue; Layer l; l.w = w; if (k < n) { l.cam = [&f, k](F q) { return f.cam(k, q); }; f.plan(k, t, l); } else finPlan(f, t - EDIT, l); O.push_back(std::move(l)); }
  return O;
}
typedef std::vector<V> Buf;
inline void blur(Buf &a, int w, int h, F s) { int r = ceilf(s * 2.5f); std::vector<F> k(r + 1); F q = 0; for (int i = 0; i <= r; i++) { k[i] = expf(-.5f * i * i / (s * s)); q += k[i] * (i ? 2 : 1); } for (auto &x : k) x /= q; Buf b(a.size()); par(h, [&](int y) { for (int x = 0; x < w; x++) { V c(0); for (int i = -r; i <= r; i++) c += a[y * w + min(w - 1, max(0, x + i))] * k[abs(i)]; b[y * w + x] = c; } }); par(h, [&](int y) { for (int x = 0; x < w; x++) { V c(0); for (int i = -r; i <= r; i++) c += b[min(h - 1, max(0, y + i)) * w + x] * k[abs(i)]; a[y * w + x] = c; } }); }
inline void atrous(Buf &c, std::vector<F> &var, const std::vector<Px> &G, int w, int h, int it, F sl, F nn) {   // filtre "à trous", guidé par normales, profondeur et variance
  for (int k = 0; k < it; k++) { int st = 1 << k; Buf o(c.size()); std::vector<F> ov(var.size()); static const F K[3] = {.375f, .25f, .0625f};
    par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; const Px &g = G[i]; F v = 0, vw = 0; for (int b = -1; b < 2; b++) for (int a = -1; a < 2; a++) { int X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; F q = (a ? 1 : 2) * (b ? 1 : 2); v += q * var[Y * w + X]; vw += q; } F sd = sl * sqrtf(v / vw) + 1e-4f, li = lum(c[i]); V s(0); F sw = 0, sv = 0;
      for (int b = -2; b < 3; b++) for (int a = -2; a < 3; a++) { int X = x + a * st, Y = y + b * st; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; int j = Y * w + X; const Px &q = G[j]; F nd = max(0.f, dot(g.n, q.n)); F e = K[abs(a)] * K[abs(b)]; if (i != j) { e *= powf(nd, nn) * expf(-fabsf(g.z - q.z) / (.012f * g.z * st / 4 + .004f * g.z + 1e-4f) - fabsf(lum(c[j]) - li) / sd - fabsf(g.id - q.id) * 4); } s += c[j] * e; sv += var[j] * e * e; sw += e; } o[i] = s / sw; ov[i] = sv / (sw * sw); } }); c.swap(o); var.swap(ov); }
}
inline void renderLayer(Layer &l, F t, int w, int h, int spp, Buf &out) {
  Scene &S = *l.s; std::vector<Px> G(w * h); Cam c0 = l.cam(t - .2f / FPS), c1 = l.cam(t + .2f / FPS), cm = l.cam(t); F eps = 2.5e-4f * cm.focus / 4; eps = l.eps > 0 ? l.eps : clampf(eps, 5e-4f, 1.2e-3f); uint32_t fs = hu((uint32_t)(t * 24 + .5f) + 991);
  par((h + 7) / 8, [&](int B) { for (int y = B * 8; y < min(h, B * 8 + 8); y++) for (int x = 0; x < w; x++) { Px &o = G[y * w + x]; memset(&o, 0, sizeof o); F m1 = 0, m2 = 0; uint32_t ps = hu(hu(y * w + x) ^ fs);
    for (int i = 0; i < spp; i++) { Smp s(ps, i); F a, b, u, v; s.two(a, b); s.two(u, v); F tm = s.one() - .5f; F k = tm + .5f; Cam c = c0; c.p = mix(c0.p, c1.p, k); c.x = norm(mix(c0.x, c1.x, k)); c.y = norm(mix(c0.y, c1.y, k)); c.z = norm(mix(c0.z, c1.z, k)); c.oy = mix(c0.oy, c1.oy, k); c.ox = mix(c0.ox, c1.ox, k); c.focus = mix(c0.focus, c1.focus, k); c.ap = c0.ap;
      a = a < .5f ? sqrtf(2 * a) - 1 : 1 - sqrtf(2 - 2 * a); b = b < .5f ? sqrtf(2 * b) - 1 : 1 - sqrtf(2 - 2 * b); F px = ((x + .5f + a * .62f) / h * 2 - (F)w / h), py = 1 - (y + .5f + b * .62f) / h * 2; px -= c.ox * 2; py -= c.oy * 2; V d = c.z * c.f + c.x * px + c.y * py; V q = c.p + d * (c.focus / c.f); F r = c.ap * sqrtf(u), ph = TAU * v; V o2 = c.p + c.x * (r * cosf(ph)) + c.y * (r * sinf(ph));
      Px z; memset(&z, 0, sizeof z); trace(S, Ray{o2, norm(q - o2), tm * .3f / FPS}, s, z, eps); if (!(z.z >= 0 && z.z < 1e9f && mxc(z.alb) < 1e6f && dot(z.n, z.n) < 1e6f && lum(z.dif) < 1e9f && lum(z.spc) < 1e9f)) { z = Px(); z.alb = V(.5f); z.n = V(0, 0, 1); z.z = o.z / max(i, 1); z.id = o.id / max(i, 1); } o.dif += z.dif; o.spc += z.spc; o.alb += z.alb; o.n += z.n; o.z += z.z; o.id += z.id; F L = lum(z.dif); m1 += L; m2 += L * L; F Q = lum(z.spc); o.c.x += Q; o.c.y += Q * Q; if (z.z >= 1e3f) o.c.z += 1, o.vu += z.vu; }
    F iv = 1.f / spp; { F nf = o.c.z, nh = spp - nf; o.z = nh > .5f ? (o.z - nf * 1e3f) / nh : 1e3f; o.id = nh > .5f ? o.id / nh : 0; }      // profondeur et objet : moyenne des seuls rayons qui touchent (sinon les contours sont mal lissés)
    o.dif = o.dif * iv; o.spc = o.spc * iv; o.alb = o.alb * iv; o.n = o.n * iv; m1 *= iv; m2 *= iv; o.var = max(0.f, m2 - m1 * m1) * iv; o.c.x *= iv; o.c.y = max(0.f, o.c.y * iv - o.c.x * o.c.x) * iv; o.c.z *= iv; } });
  Buf D(w * h), P(w * h); std::vector<F> vd(w * h), vs(w * h); std::vector<F> cov(w * h);
  par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; Px &o = G[i]; V a = o.alb + V(.02f); if (!(mxc(o.dif) < 1e9f)) o.dif = V(0); if (!(mxc(o.spc) < 1e9f)) o.spc = V(0); if (!(o.var < 1e12f)) o.var = 0; if (!(o.c.y < 1e12f)) o.c.y = 0; D[i] = o.dif / a; F la = lum(a); vd[i] = o.var / (la * la); P[i] = o.spc; vs[i] = o.c.y; cov[i] = o.vu / spp;      /* le fond, vu à travers ce qui le voile */ o.n = norm(o.n + V(0, 0, 1e-5f)); } });
  atrous(D, vd, G, w, h, 5, 4.f, 48); atrous(P, vs, G, w, h, 4, 2.6f, 96);
  out.assign(w * h, V(0)); par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; F X = (x + .5f) / w - .5f, Y = (y + .5f) / h - .47f; F r = sqrtf(X * X * .75f + Y * Y * 1.6f) * 1.25f; V bg = look::fond(r) * l.bg; if (mxc(l.bgt) > 0) { F X0 = X - cm.ox * h / w; bg += l.bgt * (expf(-(X0 * X0 * (w > h ? (F)w * w / h / h : .32f) + (Y + .02f) * (Y + .02f)) * 34) * .55f); } out[i] = D[i] * (G[i].alb + V(.02f)) + P[i] + bg * cov[i]; } });
}
inline void renderFrame(Film &film, F t, int w, int h, int spp, std::vector<unsigned char> &px) {
  auto O = layers(film, t); Buf acc(w * h, V(0)); F sw = 0; for (auto &l : O) { Buf b; int n = max(1, (int)(spp * l.spp + .5f)); if (O.size() > 1) n = max(8, n / 2); renderLayer(l, t, w, h, n, b); for (size_t i = 0; i < b.size(); i++) acc[i] += b[i] * l.w; sw += l.w; } for (auto &c : acc) c = c / max(sw, .001f);
  Buf bl(w * h); for (size_t i = 0; i < bl.size(); i++) { F m = mxc(acc[i]); bl[i] = acc[i] * (min(1.f, max(0.f, m - look::SEUIL)) / max(m, 1e-4f)); } int hw = w / 2, hh = h / 2; Buf b2(hw * hh); for (int y = 0; y < hh; y++) for (int x = 0; x < hw; x++) b2[y * hw + x] = (bl[2 * y * w + 2 * x] + bl[2 * y * w + 2 * x + 1] + bl[(2 * y + 1) * w + 2 * x] + bl[(2 * y + 1) * w + 2 * x + 1]) * .25f; Buf b3 = b2; F q = max(w, h) / 1920.f; blur(b2, hw, hh, 5 * q); blur(b3, hw, hh, 24 * q);
  F fade = 1; fade = min(fade, 1 - sst(EDIT - .30f, EDIT - .04f, t) * (t < EDIT ? 1 : 0)); if (t >= EDIT) fade = sst(EDIT - .02f, EDIT + .40f, t); V stage = look::SCENE;
  px.resize(w * h * 3); uint32_t fs = hu((uint32_t)(t * 24 + .5f) * 7 + 3); par(h, [&](int y) { for (int x = 0; x < w; x++) { int i = y * w + x; F fx = min(hw - 1.001f, max(0.f, x * .5f - .25f)), fy = min(hh - 1.001f, max(0.f, y * .5f - .25f)); int X = fx, Y = fy; auto S = [&](Buf &b) { return mix(mix(b[Y * hw + X], b[Y * hw + X + 1], fx - X), mix(b[(Y + 1) * hw + X], b[(Y + 1) * hw + X + 1], fx - X), fy - Y); };
    V c = acc[i] + S(b2) * look::HALO1 + S(b3) * look::HALO2; F vx = (x + .5f) / w - .5f, vy = (y + .5f) / h - .5f; c = c * (1 - look::VIGNETTE * sst(.25f, 1.f, (vx * vx * 1.3f + vy * vy * 1.5f) * 1.9f)); c = mix(stage, c, fade); c = look::courbe(c); F g = (h1(x, y, fs & 0xffff) + h1(x, y, (fs >> 8) & 0xffff) - 1); for (int k = 0; k < 3; k++) { F v = c[k] <= .0031308f ? 12.92f * c[k] : 1.055f * powf(c[k], 1 / 2.4f) - .055f; v = v * 255 + look::GRAIN * g * (.8f + .9f * (1 - fabsf(2 * v - 1))) ; px[i * 3 + k] = clampf(v + .5f, 0, 255); } } });
}
inline void project(const Cam &c, V p, int w, int h, F &x, F &y) { V q = p - c.p; F z = dot(q, c.z); x = (dot(q, c.x) * c.f / z + c.ox * 2 + (F)w / h) * h / 2; y = (1 - (dot(q, c.y) * c.f / z + c.oy * 2)) * h / 2; }

// anchors [f0 f1] | cout <largeur> <spp> <pas> | still <dossier> <largeur> <spp> t1 t2 ... | film <largeur> <spp> <f0> <f1> (rgb brut sur la sortie)
inline int filmMain(int n, char **a) {
  auto T0 = std::chrono::steady_clock::now(); auto el = [&] { return std::chrono::duration<double>(std::chrono::steady_clock::now() - T0).count(); }; std::unique_ptr<Film> film(creerFilm()); film->prepare(); fprintf(stderr, "préparation %.1f s\n", el()); std::string mode = n > 1 ? a[1] : ""; const int NF = (int)(TOTAL * FPS + .5f); auto haut = [](int w) { return (w * FORMAT_H / FORMAT_L) & ~1; };
  if (mode == "anchors") { LITE = true; int A = n > 2 ? atoi(a[2]) : 0, Z = n > 3 ? atoi(a[3]) : NF; printf("{"); for (int f = A; f < Z; f++) { F t = f / FPS; auto O = layers(*film, t); printf("%s\"%d\":{", f > A ? "," : "", f); bool c = false; for (auto &l : O) { Cam cm = l.cam(t); for (auto &q : l.an) { F x, y; project(cm, q.second, FORMAT_L, FORMAT_H, x, y); printf("%s\"%s\":[%.1f,%.1f]", c ? "," : "", q.first.c_str(), x, y); c = true; } } printf("}"); } printf("}\n"); return 0; }
  std::vector<unsigned char> px;
  if (mode == "cout" && n > 4) { int w = atoi(a[2]), spp = atoi(a[3]), pas = atoi(a[4]); printf("["); for (int f = 0; f < NF; f += pas) { double s = el(); renderFrame(*film, f / FPS, w, haut(w), spp, px); printf("%s[%d,%.4f]", f ? "," : "", f, el() - s); } printf("]\n"); return 0; }
  if (mode == "still" && n > 5) { int w = atoi(a[3]), h = haut(w), spp = atoi(a[4]); for (int i = 5; i < n; i++) { double s = el(); F t = roundf(atof(a[i]) * FPS) / FPS; renderFrame(*film, t, w, h, spp, px); char fn[512]; snprintf(fn, 512, "%s/f_%07.3f.ppm", a[2], t); FILE *p = fopen(fn, "wb"); if (!p) { perror(fn); return 1; } fprintf(p, "P6\n%d %d\n255\n", w, h); fwrite(px.data(), 1, px.size(), p); fclose(p); fprintf(stderr, "t=%.2f  %.1f s\n", t, el() - s); } return 0; }
  if (mode == "film" && n > 5) { int w = atoi(a[2]), h = haut(w), spp = atoi(a[3]), f0 = atoi(a[4]), f1 = min(NF, atoi(a[5])); for (int f = f0; f < f1; f++) { double s = el(); renderFrame(*film, f / FPS, w, h, spp, px); if (fwrite(px.data(), 1, px.size(), stdout) != px.size()) { fprintf(stderr, "sortie coupée\n"); return 1; } fflush(stdout); fprintf(stderr, "image %d  %.1f s\n", f, el() - s); } return 0; }
  fprintf(stderr, "usage : anchors [f0 f1] | cout <largeur> <spp> <pas> | still <dossier> <largeur> <spp> t... | film <largeur> <spp> <f0> <f1>\n"); return 2;
}
