// La molaire dans sa gencive : forme, couches (émail, dentine, pulpe), os, carie. 1 unité = 7,5 mm. Tout est décrit par des formules.
#pragma once
#include "engine.h"
const F PX = -.09f, PZ = .08f;                  // le puits du sillon, où la carie commence ; la coupe passe par z = PZ
inline F ellp(F x, F z, F a, F b, F n = 2.7f) { F q = powf(powf(fabsf(x / a), n) + powf(fabsf(z / b), n), 1 / n); return (q - 1) * min(a, b); }
inline F segd(F x, F z, F ax, F az, F bx, F bz, F &u) { F dx = bx - ax, dz = bz - az; u = clampf(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); F px = x - ax - dx * u, pz = z - az - dz * u; return sqrtf(px * px + pz * pz); }
inline F grooves(F x, F z) {
  F w = .02f * vnoise(V(x * 7, 3.3f, z * 7)); x += w; z += .02f * vnoise(V(x * 7, 9.1f, z * 7)); F u, g = 0; F zc = PZ - .05f + .05f * cosf((x - PX) * 5);
  if (fabsf(x) < .62f) g = max(g, gauss((z - zc) / .042f) * sst(.58f, .3f, fabsf(x)));
  F d = segd(x, z, PX, PZ, -.10f, .66f, u); g = max(g, gauss(d / .04f) * (1 - .55f * u)); d = segd(x, z, -.02f, .04f, -.03f, -.64f, u); g = max(g, gauss(d / .042f) * (1 - .5f * u)); d = segd(x, z, .24f, .03f, .42f, .5f, u); g = max(g, .8f * gauss(d / .036f) * (1 - .6f * u));
  d = segd(x, z, -.32f, .06f, -.46f, .22f, u); g = max(g, .45f * gauss(d / .03f) * (1 - u)); d = segd(x, z, -.3f, .04f, -.47f, -.14f, u); g = max(g, .45f * gauss(d / .03f) * (1 - u)); d = segd(x, z, .34f, .03f, .5f, -.16f, u); g = max(g, .45f * gauss(d / .03f) * (1 - u));
  return g;
}
inline F occl(F x, F z, bool dej = false) {
  static const F C[5][3] = {{-.34f, .31f, 1.0f}, {.14f, .33f, .97f}, {.49f, .12f, .87f}, {-.33f, -.32f, 1.04f}, {.22f, -.33f, 1.0f}};
  F h = -9; for (auto &c : C) { F dx = x - c[0], dz = z - c[1]; F r = sqrtf(dx * dx + dz * dz + (dej ? .06f : .035f)) - (dej ? .245f : .187f); F v = c[2] - (dej ? .7f : .86f) * r; h = h < -5 ? v : smax(h, v, dej ? .12f : .045f); }
  F mr = .80f - 3.2f * (fabsf(x) - .57f) * (fabsf(x) - .57f) - .5f * z * z; h = smax(h, mr, .08f); if (dej) return h - .17f;
  F wr = fbm(V(x * 5, 1.7f, z * 5), 3); h += .03f * wr; h -= .105f * grooves(x, z); F px = x - PX, pz = z - PZ; h -= .07f * gauss(sqrtf(px * px + pz * pz) / .06f); return h;
}
struct TD { F tooth, dent, pulp; };
inline F rootX(int k, F s) { return k == 0 ? -.29f - .13f * s + .055f * s * s : .29f + .10f * s - .045f * s * s; }
inline TD toothD(V p) {
  TD r; F y = p.y, x = p.x, z = p.z;
  F a = .585f + .15f * sst(-.02f, .45f, y) - .10f * sst(.6f, 1.1f, y), b = .51f + .15f * sst(-.02f, .38f, y) - .14f * sst(.5f, 1.1f, y);
  F gr = .035f * sst(.12f, .7f, y) * (z > 0 ? gauss((x + .09f) / .085f) + .7f * gauss((x - .4f) / .07f) : gauss((x + .03f) / .085f)); F side = ellp(x, z, a, b - gr);
  F top = y - occl(x, z), crown = smax(side, top * .62f, .11f); F cej = -.02f + .07f * cosf(2 * atan2f(z, x)) * -1; crown = smax(crown, (cej - y) * .9f, .05f);
  F s = max(0.f, -y), L = 1.62f, m = 9; F tr = smax(ellp(x, z, .565f - .05f * s, .49f, 2.4f), max(-y - .42f, y - .25f), .1f);
  for (int k = 0; k < 2; k++) { F q = clampf(s / L), rx = mix(.27f, .085f, q), rz = mix(.44f, .15f, q), dx = x - rootX(k, s); F d = (sqrtf(dx * dx / (rx * rx) + z * z / (rz * rz)) - 1) * rx; d = smax(d, -y - L, .14f); d = max(d, y - .2f); m = min(m, d); }
  F root = smin(tr, m, .12f); r.tooth = smin(crown, root, .025f);
  F th = .03f + .15f * sst(-.05f, .5f, y); F dc = smax(ellp(x, z, a, b) + th, (y - occl(x, z, true)) * .7f, .1f); dc = max(dc, -y - .05f); r.dent = smin(dc, root + .004f, .03f);
  F ch = smax(ellp(x, z, .36f, .25f, 2.6f), max(-y - .16f, y - .16f) , .1f), c = 9;           // la chambre, ses cornes, les canaux
  static const F H[4][3] = {{-.27f, .16f, .40f}, {.16f, .17f, .37f}, {-.25f, -.16f, .41f}, {.18f, -.16f, .38f}};
  for (auto &h : H) { F q = clampf((y - .05f) / (h[2] - .05f)), dx = x - mix(h[0] * .85f, h[0], q), dz = z - h[1] * mix(.8f, 1, q), dy = max(0.f, y - h[2]) + max(0.f, .05f - y); ch = smin(ch, sqrtf(dx * dx + dz * dz * .6f + dy * dy) - mix(.11f, .035f, q), .07f); }
  for (int k = 0; k < 2; k++) { F q = clampf(s / L), dx = x - rootX(k, s), rz = mix(.2f, .05f, q), rx = mix(.075f, .022f, q); F d = (sqrtf(dx * dx / (rx * rx) + z * z / (rz * rz)) - 1) * rx; c = min(c, max(d, max(y, -y - L + .03f))); }
  r.pulp = smin(ch, c, .07f); return r;
}
const F SPC = 1.49f;
inline V toothLocal(V p, int &k) { k = (int)floorf(p.x / SPC + .5f); k = max(-2, min(2, k)); V q = p; q.x -= k * SPC; if (k == 1) { q.x = -q.x; q = q * 1.04f; } else if (k == -1) { q.y -= .02f; q.z -= .03f; q = q * 1.02f; } else if (k) { q.x = -q.x; q.z = -q.z; q = q * 1.06f; } return q; }

struct Decay { F ws = 0, hole = 0, dent = 0, pulp = 0, pain = 0; };
struct JawData { Grid tooth, dent, pulp, solid, bone, crown; F ytop = 0;
  bool io(const char *fn, bool wr) { FILE *f = fopen(fn, wr ? "wb" : "rb"); if (!f) return false; bool ok = true; auto x = [&](void *p, size_t n) { ok = ok && (wr ? fwrite(p, 1, n, f) : fread(p, 1, n, f)) == n; }; for (Grid *g : {&tooth, &dent, &pulp, &solid, &bone, &crown}) { x(&g->nx, 12); x(&g->o, 12); x(&g->h, 4); if (!wr) g->d.resize((size_t)g->nx * g->ny * g->nz); x(g->d.data(), g->d.size() * 4); } x(&ytop, 4); fclose(f); return ok; }
  void build() {
    const char *cf = getenv("CARIE_CACHE"); if (cf && io(cf, false)) return; make(); if (cf) io(cf, true); }
  void make() {
    V lo(-3.8f, -2.5f, -1.45f), hi(3.8f, 1.25f, 1.45f); F st = .0145f;
    tooth.build(lo, hi, st, [](V p) { int k; return toothD(toothLocal(p, k)).tooth; }); dent.build(lo, hi, st, [](V p) { int k; return toothD(toothLocal(p, k)).dent; }); pulp.build(lo, hi, st, [](V p) { int k; return toothD(toothLocal(p, k)).pulp; });
    auto gum = [&](V p) {
      F xm = fabsf(p.x / SPC - floorf(p.x / SPC)) - .5f; xm *= SPC;            // 0 entre deux dents
      F pap = gauss(xm / .2f), bw = .92f + .28f * sst(-.1f, -1.6f, p.y) + .04f * cosf(p.x * TAU / SPC), top = -.17f + .16f * pap; F body = smax(fabsf(p.z) - bw, p.y - top - .1f * gauss((fabsf(p.z) - .72f) / .3f), .5f);
      F t = tooth(p); F mg = .06f + .30f * pap + .02f * vnoise(p * 3.f); F col = smax(t - .12f - .05f * pap, (p.y - mg) * .9f, .14f); F g = smin(body, col, .22f); g = max(g, -(t - .004f)); return g + .006f * vnoise(p * 9.f); };
    solid.build(lo, hi, st, [&](V p) { return min(tooth(p), gum(p)); });
    bone.build(lo, hi, st, [&](V p) { F xm = p.x / SPC - floorf(p.x / SPC) - .5f; F bt = -.42f + .1f * gauss(xm * SPC / .25f); F bw = .92f + .28f * sst(-.1f, -1.6f, p.y); return smax(fabsf(p.z) - bw + .2f, p.y - bt - .03f * vnoise(p * 4.f), .1f); });
    crown.build(V(-.86f, -.2f, -.86f), V(.86f, 1.2f, .86f), .005f, [&](V p) { return min(toothD(p).tooth, solid(p) + (p.y > .25f ? 0.f : 0.f)); });
    ytop = 1.2f; while (ytop > 0 && crown(V(PX, ytop, PZ)) > 0) ytop -= .002f;
  }
};
extern JawData JD;

inline F holeD(V p, const Decay &D) {      // le vide creusé par la carie
  if (D.hole <= 0) return 9; F r = len(V(p.x - PX, (p.y - .45f) * .8f, p.z - PZ)); if (r > .75f) return r - .6f;
  F nz = .028f * fbm(p * 11.f, 3) + .012f * vnoise(p * 34.f); V q = p - V(PX, JD.ytop + .02f, PZ); F h = D.hole; F e = (len(V(q.x / (.185f * h + .001f), q.y / (.25f * h + .001f), q.z / (.165f * h + .001f))) - 1) * .165f * h; F d = e;
  if (D.dent > 0) { V c = p - V(PX + .02f, JD.ytop - .225f, PZ); F k = D.dent, e2 = (len(V(c.x / (.40f * k + .001f), c.y / (.135f * k + .001f), c.z / (.33f * k + .001f))) - 1) * .135f * k; e2 = smax(e2, JD.dent(p) + .012f, .03f); e2 = smax(e2, .045f - JD.pulp(p), .05f); d = smin(d, e2, .06f); }
  if (D.pulp > 0) { V a(PX, JD.ytop - .27f, PZ); F L = .24f * D.pulp, t = clampf((a.y - p.y) / max(L, .001f)), w = mix(.13f, .05f, t); V c(p.x - a.x + .05f * t, p.y - (a.y - L * t), p.z - a.z); d = smin(d, len(c) - w, .06f); }
  return d + nz * min(1.f, h * 1.5f);
}

// Le sujet est un bloc découpé dans le monde : faces planes, posé au soleil. Il peut être en plusieurs morceaux (la coupe s'ouvre, la lame mince monte).
const F BX = 1.13f, BY = -2.12f;
struct Piece { F z0 = -9, z1 = 9; V off = V(0); };
enum { P_ALL, P_ENAMEL, P_DENTIN, P_PULP, P_REST };
inline V CHALK = V(.2f, .4f, .8f);      // couleur du décor
inline V chalk(V c) { F g = powf(clampf(lum(c)), .6f); return mix(CHALK, V(1), .10f + .22f * g) * (.30f + .85f * g); }      // tout ce qu'on ne nomme pas prend la couleur du décor
struct JawScene : Scene {
  std::vector<Piece> pc{Piece()}; std::array<F, 5> ck{}; void part(Mat &m, int id) const { if (ck[id] > 0) m.alb = mix(m.alb, chalk(m.alb), ck[id]); }      // ck : effacement de chaque tissu
  Decay D; Grid HG; bool hg = false;
  void prep() { if (D.hole > 0 && !LITE) { HG.build(V(PX - .56f, -.02f, PZ - .5f), V(PX + .60f, .95f, PZ + .5f), .0075f, [&](V p) { return holeD(p, D); }); hg = true; } }
  F hd(V p) const { if (!hg) return holeD(p, D); V a = p - HG.o; if (a.x < 0 || a.y < 0 || a.z < 0 || a.x > 1.16f || a.y > .97f || a.z > 1.f) return .15f; return HG(p); }
  Bvh B; bool fine = true; F ivory = .35f;
  F solid(V p) const { if (fine && fabsf(p.x) < .85f && p.y > .3f && p.y < 1.19f && fabsf(p.z) < .85f) return JD.crown(p); return JD.solid(p); }
  F map(V p, int &w, int k = 0) const { F d = solid(p); w = 0; F c = p.z - pc[k].z1; if (c > d) d = c, w = 1; c = pc[k].z0 - p.z; if (c > d) d = c, w = 3; c = fabsf(p.x) - BX; if (c > d) d = c, w = 4; c = BY - p.y; if (c > d) d = c, w = 5; if (D.hole > 0) { F h = -hd(p); if (h > d) d = h, w = 2; } return d; }
  F sdf(int obj, int sub, V p, F time) override { if (obj == 1) return B.sdf(sub, p, time); int w; return map(p - pc[sub].off, w, sub); }
  V sdfN(int obj, int sub, V p, F time) override { if (obj == 1) return Scene::sdfN(obj, sub, p, time); p = p - pc[sub].off; int w; map(p, w, sub); if (w == 1) return V(0, 0, 1); if (w == 3) return V(0, 0, -1); if (w == 4) return V(p.x > 0 ? 1 : -1, 0, 0); if (w == 5) return V(0, -1, 0); F e = w == 0 && fine && p.y > .3f ? .0045f : .007f; auto f = [&](V q) { int u; return map(q, u, sub); }; return norm(V(f(p + V(e, 0, 0)) - f(p - V(e, 0, 0)), f(p + V(0, e, 0)) - f(p - V(0, e, 0)), f(p + V(0, 0, e)) - f(p - V(0, 0, e)))); }
  bool march(const Ray &r, F tm, F &tt, int &w, int &sub) const {
    bool ok = false; for (int q = 0; q < (int)pc.size(); q++) { V o = r.o - pc[q].off; V lo(-BX - .0005f, BY - .0005f, max(-1.4f, pc[q].z0 - .0005f)), hi(BX + .0005f, 1.15f, min(1.4f, pc[q].z1 + .0005f)); if (hi.z <= lo.z) continue; F t0 = 1e-4f, t1 = tm;
      for (int k = 0; k < 3; k++) { F iv = 1 / (fabsf(r.d[k]) > 1e-9f ? r.d[k] : 1e-9f), a = (lo[k] - o[k]) * iv, b = (hi[k] - o[k]) * iv; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); } if (t0 >= t1) continue;
      F t = t0; int ww; for (int i = 0; i < 220 && t < t1; i++) { F d = map(o + r.d * t, ww, q); if (d < min(.0006f + t * .00004f, .00005f + t * .05f)) { tt = tm = t; w = ww; sub = q; ok = true; break; } t += max(d * .88f, .0008f); } }
    return ok;
  }
  void hit(const Ray &r, Hit &h) override { F t; int w, k; if (march(r, h.t, t, w, k)) { h.t = t; h.obj = 0; h.flag = w; h.sub = k; } B.hit(r, h, 1); if (h.obj == 0) h.n = sdfN(0, h.sub, r.o + r.d * h.t, 0); }
  bool occ(const Ray &r, F tm) override { Hit h; h.t = tm; if (B.hit(r, h, 1, true)) return true; F t; int w, k; return march(r, tm, t, w, k); }

  // couleurs de la carie : du brun noir au jaune, du vide vers le tissu sain
  void stain(V p, Mat &m, F den) const {
    if (D.hole <= 0) return; F d = hd(p) + .02f * fbm(p * 9.f, 3); F w = den > .5f ? .13f * (.3f + .7f * max(D.dent, D.pulp)) : .035f; F k = 1 - clampf(d / w); if (k <= 0) return;
    V c = mix(mix(hex(0xC98A3E), hex(0x7A4218), sst(.2f, .6f, k)), hex(0x1E0F08), sst(.6f, 1.f, k)); m.alb = mix(m.alb, c, sst(0, .35f, k)); m.rough = mix(m.rough, .6f, k); m.mfp *= 1 - .7f * k; }
  void section(V p, Mat &m, V &n) const {
    int kt; V q = toothLocal(p, kt); F t = JD.tooth(p), d = JD.dent(p), u = JD.pulp(p); n = V(0, 0, 1);
    if (t < 0) {
      if (u < 0) {          // pulpe : tissu rose, artère, veine, nerf
        V c = mix(hex(0xE4767A), hex(0xCF5058), .5f + .5f * fbm(p * 14.f, 3)); F s = -q.y; F hb = 0; V hc; F z = 0;
        for (int k = 0; k < 2; k++) for (int j = 0; j < 7; j++) {
          F up = clampf((q.y + .22f) / .55f), sp = (j - 3) * (.0075f + .064f * powf(up, 1.2f)), x0 = q.y < -.1f ? rootX(k, max(0.f, s)) : mix(rootX(k, .1f), k ? .15f : -.24f, sst(-.1f, .25f, q.y)); F thin = j % 2 ? 1.f : sst(-.62f, -.22f, q.y); if (thin < .05f) continue;
          F xs = x0 + sp + .012f * sinf(q.y * 13 + j * 2.1f + k) * (.4f + up); F w = (j == 3 ? .0135f : .0095f) * (1 - .45f * up) * thin; F dd = fabsf(q.x - xs) / w; if (dd < 1) { F hh = sqrtf(1 - dd * dd); if (hh > hb) { hb = hh; hc = j % 3 == 0 ? hex(0xF2C95A) : j % 3 == 1 ? hex(0xE0262B) : hex(0x5A56A8); z = (q.x - xs) / w; } } }
        if (hb > 0) { c = mix(c, hc, min(1.f, hb * 1.6f)); n = norm(V(z * .7f * (toothLocal(V(p.x + .01f, p.y, p.z), kt).x > q.x ? 1 : -1), 0, 1)); }
        m.alb = c; m.rough = .16f; m.mfp = .035f; m.f0 = .045f; F e = sst(-.03f, 0, u); m.alb = m.alb * (1 - .25f * e); part(m, P_PULP); if (D.pain > 0) m.emis = hex(0xFF2A20) * (D.pain * .75f * (.35f + .65f * gauss(len(V(q.x - PX, q.y - .3f, 0)) / .45f)));
      } else if (d < 0) {   // dentine : tubules en courbe douce de la pulpe vers l'émail
        F ax = q.y > .05f ? atan2f(q.x, q.y + .55f) * 60 : (q.y * 42 + 8 * fabsf(q.x - rootX(q.x > 0, max(0.f, -q.y)))); F rr = q.y > .05f ? len(V(q.x, q.y + .55f, 0)) : q.x; ax = mix(q.y * 42, atan2f(q.x, q.y + .55f) * 60, sst(-.1f, .25f, q.y));
        F tub = fbm(V(ax * 1.5f + 2.2f * sinf(rr * 8), rr * 3, 2.f), 3), big = fbm(p * 3.f, 3); m.alb = mix(hex(0xF4D5B0), hex(0xE6B88C), .5f + .6f * tub + .25f * big); m.alb = mix(m.alb, hex(0xCF9862), .55f * sst(.05f, 0, u)); m.alb = mix(m.alb, hex(0xF8E6CC), .6f * sst(-.035f, 0, d)); m.rough = .36f; m.mfp = .022f; m.f0 = .035f; n = norm(V(.05f * tub, .04f * big, 1)); part(m, P_DENTIN); stain(p, m, 1);
      } else {              // émail : vitreux, stries de croissance
        F th = d - t, k = d / max(th, 1e-3f); F st = .5f + .5f * sinf(d * 260 + 5 * fbm(p * 4.f, 2)), hs = vnoise(V(q.x * 9 + q.y * 5, d * 2, 0)); m.alb = mix(hex(0xEDEEEC), hex(0xF8F0E0), k) * (.80f - .055f * st + .09f * hs); m.alb = mix(m.alb, hex(0xD6B586), .5f * sst(.02f, 0, d)); m.rough = .13f; m.mfp = .045f; m.f0 = .055f; n = norm(V(.03f * hs, .03f * st, 1)); part(m, P_ENAMEL);
        if (D.ws > 0 && kt == 0) { F a = JD.ytop - p.y, r = fabsf(p.x - PX) + .03f * fbm(p * 12.f, 2), w = D.ws * sst(.2f, .08f, r - .3f * (.12f - a)) * sst(.3f, .1f, a); m.alb = mix(m.alb, V(.97f, .965f, .94f), w); m.rough = mix(m.rough, .55f, w); m.mfp *= 1 - .6f * w; } stain(p, m, 0); }
      return;
    }
    F b = JD.bone(p); if (t < .034f && p.y < -.24f) { F f = vnoise(V(p.y * 90, t * 40, p.x * 6)); m.alb = mix(hex(0xC77A6C), hex(0xE7B6A2), .5f + .5f * f); m.rough = .4f; m.mfp = .02f; part(m, P_REST); return; }   // ligament
    if (b < 0) { F id, w = worley(V(p.x * 8.5f, p.y * 8.5f, p.z * 8.5f) + V(fbm(p * 4.f, 2)), id); F cor = max(sst(-.085f, -.05f, b), sst(.085f, .055f, t)); F bar = max(cor, sst(.17f, .09f, w)); m.alb = mix(mix(hex(0x7E2A22), hex(0xA8483A), id), hex(0xE9D5B4), bar); m.rough = mix(.2f, .5f, bar); m.mfp = .025f; F g = sst(.09f, .13f, w) * (1 - sst(.17f, .22f, w)) * (1 - cor); m.alb = m.alb * (1 - .35f * g); part(m, P_REST); return; }
    F s = JD.solid(p); m.alb = mix(hex(0xE08F8C), hex(0xF2B8AC), .5f + .6f * fbm(V(p.x * 9, p.y * 5, p.z * 9), 3)); m.alb = mix(m.alb, hex(0xC9606A), .8f * sst(-.05f, -.01f, s)); m.rough = .22f; m.mfp = .05f; part(m, P_REST);
  }
  void shade(const Ray &r, Hit &h, Mat &m) override {
    V p = h.p; if (h.obj == 0) p = p - pc[h.sub].off; if (h.obj == 1) { m.kind = DIFF; m.alb = V(.90f, .895f, .88f) * (.93f + .10f * vnoise(p * 55.f)); m.emis = m.alb * .025f; m.f0 = .055f; m.rough = .16f; m.nb = bumpN(h.n, p, 70, .10f, 1); return; }
    m.kind = SSS; if (h.flag == 1 || h.flag >= 3) { V n; section(p, m, n); m.nb = h.flag == 1 ? n : h.flag == 3 ? V(n.x, n.y, -n.z) : h.n; return; }
    if (h.flag == 2) { F d = JD.dent(p), u = JD.pulp(p); if (u < 0) { m.alb = hex(0xB2303A); m.rough = .15f; m.mfp = .04f; if (D.pain > 0) m.emis = hex(0xFF2A20) * D.pain * .8f; } else if (d < 0) { F k = .5f + .5f * fbm(p * 13.f, 4); m.alb = mix(hex(0x1C0D07), hex(0x8A4E1E), k * k); m.rough = .32f; m.mfp = .012f; } else { F k = .5f + .6f * fbm(p * 16.f, 3); m.alb = mix(hex(0x6A3E1C), hex(0xE6D8BC), sst(.0f, .11f, p.y - JD.ytop + .13f + .05f * k)); m.rough = .4f; m.mfp = .02f; } m.nb = bumpN(h.n, p, 26, .35f); return; }
    F t = JD.tooth(p); int kt; V q = toothLocal(p, kt);
    if (t < .006f + (p.y > .3f ? .05f : 0)) {
      F cj = -.02f - .07f * cosf(2 * atan2f(q.z, q.x)); F e = sst(cj - .03f, cj + .02f, q.y);
      F cut = p.y > .3f ? grooves(q.x, q.z) * sst(1.f, .9f, len(V(q.x, 0, q.z)) / .62f) : 0; V en = mix(hex(0xEBCF9C), hex(0xF6EBD2), sst(-.02f, .55f, q.y)); en = mix(en, hex(0xEFF1EE), .55f * sst(.72f, 1.f, q.y)); en = en * (.90f + .05f * fbm(p * 4.f, 3)) * mix(V(1), V(.92f, .80f, .65f), ivory); en = mix(en, hex(0xA97B48), .5f * cut * cut * (.6f + .8f * (.5f + .5f * vnoise(p * 9.f))));
      m.alb = mix(hex(0xD9B378), en, e); part(m, P_ENAMEL); m.rough = mix(.35f, .17f, e); m.mfp = .055f; m.f0 = .05f; V n = h.n; n = bumpN(n, V(p.x, p.y * 3, p.z), 22, .014f * e + .1f * (1 - e)); n = bumpN(n, p, 5, .018f); if (e > .5f) { F pk = sinf(q.y * 190 + 3 * vnoise(p * 3.f)) * sst(.85f, .3f, q.y) * (.6f + .4f * vnoise(p * 6.f)); n = norm(n + V(0, .022f * pk, 0)); }
      if (kt == 0 && D.ws > 0) { F u; F r0 = len(V(p.x - PX, 0, p.z - PZ)), r1 = segd(p.x, p.z, -.28f, .05f, .14f, .05f, u); F dd = min(r0, r1 + .03f) + .07f * fbm(p * 7.f, 3); F w = D.ws * sst(.20f, .09f, dd); m.alb = mix(m.alb, V(.975f, .975f, .965f), w); m.emis += V(1.f, .99f, .95f) * (.045f * w); m.rough = mix(m.rough, .6f, w); m.mfp = mix(m.mfp, .012f, w); n = bumpN(n, p, 60, .25f * w, 1); }
      m.nb = n; if (kt == 0) stain(p, m, 0); return; }
    F v = fbm(p * 2.6f, 4), vs = 1 - fabsf(fbm(V(p.x * 3.f, p.y * 1.5f, p.z * 3) + V(5), 4)) * 5; m.alb = mix(hex(0xF0A9A2), hex(0xE08A88), .5f + .7f * v); m.alb = mix(m.alb, hex(0xCB5F68), .30f * clampf(vs)); m.alb = mix(m.alb, hex(0xF6BDB2), .5f * sst(.12f, .02f, t)); m.rough = .30f; m.mfp = .085f; m.f0 = .042f; part(m, P_REST); m.nb = bumpN(bumpN(h.n, p, 13, .10f), p, 34, .05f, 1);
  }
};
// des grains de sucre posés sur la dent et la gencive ; certains tombent encore
inline void sugarOn(JawScene &S, int n, F t, F fallFrom, F fallTo, int seed, F spread = 1.f) {
  if (LITE) return;
  if (S.B.S.empty()) for (int i = 0; i < 9; i++) S.B.S.push_back(crystal(i)); Decay kd = S.D;
  for (int i = 0; i < n; i++) {
    F x = (h1(i, 1, seed) - .5f) * 2 * 2.4f * spread, z = (h1(i, 2, seed) - .5f) * 2 * 1.05f * spread; if (h1(i, 9, seed) < .6f) x *= .33f, z *= .6f; if (S.D.hole > 0 && len(V(x - PX, 0, (z - PZ) * .8f)) < .235f && h1(i, 14, seed) < .95f) continue; F y = 1.2f, r = .017f + .017f * h1(i, 3, seed) ; if (h1(i, 11, seed) > .93f) r *= 1.5f; int w; F d = 1; while (y > -.3f && (d = S.map(V(x, y, z), w)) > .004f) y -= max(.002f, d * .7f); if (y < -.25f) continue;
    V nn = S.sdfN(0, 0, V(x, y, z), 0); if (nn.y < .62f) continue; Prim p; p.type = POLY; p.shape = i % 9; p.r = r; p.sc = V(1, 1, 1 + .4f * h1(i, 5, seed)); F a = TAU * h1(i, 4, seed), b = .5f * (h1(i, 6, seed) - .5f), c = TAU * h1(i, 7, seed); p.c = V(x, y, z) + nn * (r * .55f);
    if (h1(i, 8, seed) < .35f && fallTo > fallFrom) { F tl = mix(fallFrom, fallTo, h1(i, 10, seed)), vy = 2.6f; if (t < tl) { p.c.y += vy * (tl - t); p.vel = V(0, -vy, 0); a += 5 * (tl - t); b += 7 * (tl - t) * (h1(i, 12, seed) - .5f); } if (p.c.y > 3.2f || (t < tl && x < -.7f)) continue; }
    rotP(p, b + 1.57f * (i % 2), a, c * (i % 3 == 0)); S.B.P.push_back(p); }
  S.D = kd; S.B.build();
}
