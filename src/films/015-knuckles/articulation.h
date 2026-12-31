// L'articulation à la base d'un doigt, coupée de profil (plan z = 0). En bas la tête du métacarpien, en haut la base de la phalange ; à droite le dos du doigt. Modèle simplifié.
#pragma once
#include "outils.h"
enum { T_PEAU = 1, T_GRAS, T_TENDON, T_OS, T_CORTEX, T_CART, T_LIQ, T_CAPS, T_GAZ, T_POULIE };
enum { A_TIC = 40, A_TICB, A_ONDE };
struct Joint : Base {
  F g = .05f, gaz = 0, onde = -1, lisse = 0, fluide = 0, irm = 0, choc = 0; int grain = 0; static constexpr F RH = 1.02f, EC = .15f; static V H() { return V(0, -1.12f, 0); }
  Joint() { lo = V(-2.6f, -7.2f, -2.3f); hi = V(2.6f, 8.4f, .002f); zc = 0; pas = .80f; dn = .006f; }
  static F peau(V p) { F y = p.y, k = 1 + .10f * gauss((y + .6f) / 1.5f) - .10f * sst(1.5f, 5.f, y) + .10f * gauss((y - 6.4f) / .8f) - .05f * sst(-2.f, -6.f, y); V q(p.x - .02f + .05f * sst(-1.f, -5.f, y), 0, p.z * 1.08f); return (len(q) - 1.98f * k - .02f * vnoise(p * 1.6f) - .018f * cosf(y * 13.f + vnoise(p * 2.f)) * gauss((y + .4f) / 1.2f) * sst(.4f, 1.4f, p.x)) * .9f; }
  static F meta(V p) { V q = p - H(); F t = ell(q, V(RH, RH, .98f)); F s = capr(p, V(.02f, -7.5f, 0), V(0, -2.4f, 0), .66f, .60f); return smin(t, s, .55f); }
  F phal(V p) const { V q = p - V(0, g, 0); F b = ell(q - V(0, .62f, 0), V(1.06f, .80f, .98f)); F s = capr(q, V(0, 1.6f, 0), V(.02f, 7.f, 0), .58f, .50f); F d = smin(b, s, .55f); return smax(d, RH + 2 * EC + .03f - len(q - H()), .04f); }
  F cartM(V p) const { V q = p - H(); F l = len(q), a = atan2f(lxz(q), q.y); return max(l - RH - EC * sst(2.05f, 1.55f, a), RH * .8f - l); }
  F cartP(V p) const { V q = p - H() - V(0, g, 0); F l = len(q), a = atan2f(lxz(q), q.y); return max(max(l - (RH + 2 * EC + .06f), RH + EC + .03f - l), (a - .86f) * 1.1f); }
  F dedansC(V p) const { V q = p - V(0, -.42f + .5f * g, 0); F y = q.y / (1.06f + .5f * g), x = lxz(q) / (1.36f - .05f * min(1.f, g * 2)); return (sqrtf(x * x + y * y) - 1) * 1.05f; }      // l'intérieur de la capsule
  F bulle(V p) const { if (gaz <= 0) return 9; V q = p - H() - V(0, g * .5f, 0); F l = len(q), a = atan2f(lxz(q), q.y), th = .5f * g * .92f * sst(0, .4f, gaz) * sqrtf(max(.02f, 1 - powf(min(a / (.98f * gaz + .02f), 1.f), 2.f))); F bo = .02f * vnoise(p * 4.f); return max(fabsf(l - RH - EC - .015f) - th + bo, (a - .98f * gaz) * 1.1f) * .8f; }
  int tissu(V p) const {
    if (bulle(p) < 0) return T_GAZ; F m = meta(p), f = phal(p); if (m < 0) return m > -.085f ? T_CORTEX : T_OS; if (f < 0) return f > -.085f ? T_CORTEX : T_OS; if (cartM(p) < 0 || cartP(p) < 0) return T_CART; F c = dedansC(p); if (c < 0) return T_LIQ; if (c < .13f) return T_CAPS;
    F s = peau(p); if (s > -.13f) return T_PEAU; F xd = p.x - 1.36f - .06f * gauss((p.y + .5f) / 1.2f) + .25f * sst(-2.f, -5.f, p.y) + .30f * sst(1.f, 4.f, p.y); if (fabsf(xd) < .10f) return T_TENDON; F xf = p.x + 1.46f - .28f * sst(-1.8f, -4.5f, p.y) - .36f * sst(.8f, 4.f, p.y); if (fabsf(xf) < .17f) return T_TENDON; return T_GRAS; }
  F forme(V p) override { F d = peau(p); if (gaz > 0) d = max(d, -bulle(p)); return d; }
  V couleur(int k, V p, Mat &m) const {
    F v = fbm(p * 3.f, 3), w = vnoise(p * 7.f); m.kind = SSS; m.mfp = .05f; m.rough = .30f; m.f0 = .04f; switch (k) {
      case T_PEAU: return mix(hex(0xD79C80), hex(0xEBC0A6), .5f + v);
      case T_GRAS: { F id, c = worley(p * 7.5f, id); return mix(mix(hex(0xE7B768), hex(0xF3D298), .5f + .5f * (id - .5f) + v), hex(0xCF9A5E), .28f * sst(.08f, .0f, c)); }
      case T_TENDON: return mix(hex(0xDDE0E0), hex(0xF6F6F2), .5f + .5f * sinf(p.x * 90 + 2 * w));
      case T_CORTEX: m.rough = .24f; return mix(hex(0xF1E4C4), hex(0xFBF3DD), .5f + v);
      case T_OS: { F id, c = worley(p * 6.5f + V(.3f * w), id); m.mfp = .04f; return mix(hex(0xC9876A), hex(0xF0DDB6), .25f + .75f * sst(.05f, .15f, .22f - c + .03f)); }
      case T_CART: m.mfp = .12f; m.rough = mix(.24f, .14f, lisse); m.f0 = .05f; m.emis = hex(0x8FD0FF) * (.30f * lisse); return mix(hex(0xA9D6F5), hex(0xD9F0FF), .5f + .5f * w);
      case T_LIQ: m.mfp = .20f; m.rough = .18f; m.f0 = .05f; m.emis = hex(0xFFC23A) * (.05f + .28f * fluide); return mix(hex(0xF7C244), hex(0xFFDD7C), .5f + v);
      case T_CAPS: return mix(hex(0xC9767A), hex(0xE8A5A2), .5f + .5f * sinf(p.y * 40 + 3 * w)); default: return hex(0xCDB0FF); } }
  void matiere(V p, int face, V n, Mat &m) override {
    if (irm > 0) { int k = tissu(p); if (face != COUPE && bulle(p) < .02f) k = T_GAZ; static const F G[] = {0, .50f, .78f, .10f, .46f, .05f, .40f, .92f, .14f, .015f, .1f}; F b = G[k] * (.86f + .28f * fbm(p * 3.f, 3)); V q(floorf(p.x * 26), floorf(p.y * 26), 0); b = b * (.90f + .20f * h1((int)q.x + 300, (int)q.y + 300, 7 + grain)) + .035f * h1((int)q.x + 300, (int)q.y + 300, 90 + grain); m.kind = DIFF; m.alb = V(0.f); m.f0 = 0; m.emis = V(.86f, .93f, 1.f) * (b * .9f); return; }
    if (face == COUPE) { int k = tissu(p); m.alb = couleur(k, p, m); m.nb = bumpN(n, p, k == T_OS ? 9 : 5, k == T_LIQ || k == T_CART ? .015f : .06f, 2); if (onde >= 0) { F l = len(p - H() - V(0, .9f, 0)); m.emis += hex(0xFF8A3C) * (.9f * choc * gauss((l - onde) / .16f)); } return; }
    if (gaz > 0 && peau(p) < -.06f) { V q = p - H(); F l = len(q); bool bas = l < RH + EC + .02f + g * .2f; m.alb = couleur(T_CART, p, m); m.kind = DIFF; m.rough = .06f; m.f0 = .06f; F a = atan2f(lxz(q), q.y); if (a > .86f * gaz) m.alb = couleur(T_LIQ, p, m); m.emis = hex(0xB79CF5) * (.10f + .30f * sst(.75f, 1.f, a / max(.98f * gaz, .05f))) + (bas ? hex(0x8A6CE0) * .06f : V(0)); return; }
    m.alb = couleur(T_PEAU, p, m); m.nb = bumpN(n, p, 6, .05f, 3); m.rough = .42f; }
  void obj(const Prim &q, V p, V n, V vue, Mat &m) override { if (q.mat == A_TIC) { m.alb = V(.30f, .33f, .40f); m.emis = V(.18f, .20f, .25f) * .5f; return; } if (q.mat == A_TICB) { m.alb = hex(0xFFB066); m.emis = hex(0xFF8A3C) * 1.0f; return; } m.alb = hex(0xFFB066); m.emis = hex(0xFF8A3C) * q.k; }
};
