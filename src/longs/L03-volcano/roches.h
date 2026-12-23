// Les matières du volcan : magma, roches de la croûte, terrain, et le nuage de cendres (moteur/coeur/nuee.h). Modèles simplifiés : aucune couche réelle n'est nommée, rien n'est à l'échelle.
#pragma once
#include "scene_sdf.h"
#include "relief.h"
#include "nuee.h"

inline Cam camO(const std::vector<CK> &K, F t, F ox, F ap = .002f) { Cam c = camKeys(K, t, ap); c.ox = ox; return c; }
inline V rotZ(V p, F a) { F c = cosf(a), s = sinf(a); return V(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
inline F fr(F x) { return x - floorf(x); }

// ── le magma : du rouge sombre au jaune pâle selon la chaleur (code couleur, aucune température n'est donnée)
inline V lave(F T) { static const F X[] = {0, .28f, .48f, .68f, .86f, 1}; static const V C[] = {hex(0x0E0302), hex(0x5A0D04), hex(0xC93408), hex(0xFF7E1C), hex(0xFFB44A), hex(0xFFE0A0)}; T = clampf(T); int i = 0; while (i < 4 && T > X[i + 1]) i++; return mix(C[i], C[i + 1], (T - X[i]) / (X[i + 1] - X[i])); }
// bord : distance à la paroi, vers l'intérieur ; vit : vitesse d'écoulement ; etire : allongement des filets ; froid : 0 fluide et chaud, 1 pâteux et plus sombre
inline F chaleur(V p, F t, V vit, V etire, F bord, F froid) {
  V q = (p - vit * t) * etire; V w(fbm(q * 1.3f + V(3, 0, t * .05f), 3), fbm(q * 1.3f + V(9, 4, t * .04f), 3), 0); q = q + w * .9f; F n = fbm(q * 1.5f, 4), f = fabsf(fbm(q * 2.3f + V(17), 3));
  F T = mix(.80f, .60f, froid) + .30f * n - mix(.16f, .26f, froid) * sst(.07f, .0f, f); return T * mix(.50f, 1.f, sst(-.01f, .13f, bord)); }
inline void brule(Mat &m, F T, F force) { m.kind = DIFF; m.alb = hex(0x2A120A); m.rough = .35f; m.f0 = .035f; m.ras = .3f; m.emis = lave(T) * (force * (.25f + 1.75f * T * T)); }

// ── la croûte coupée : couches de sédiments, puis un socle cristallin ; rend la couleur, et un petit relief pour l'éclairage
inline V croute(V p, F &rel) {
  F y = p.y + .13f * fbm(V(p.x * .55f, 1.7f, p.z * .55f + 3), 3) + .025f * fbm(p * 2.6f, 2); static const F Y[] = {-.05f, -.34f, -.50f, -.93f, -1.10f, -1.55f, -1.74f, -2.22f, -99}; static const int K[] = {0, 1, 2, 3, 2, 4, 2, 3, 5};
  int i = 0; while (y < Y[i]) i++; F haut = i ? Y[i - 1] : .1f, bas = Y[i], jo = min(i ? haut - y : 9.f, y - bas); V c; F g = fbm(p * 9.f, 3), id; rel = 0;
  switch (K[i]) {
    case 0: c = mix(hex(0x4A3A28), hex(0x6B5438), .5f + g); rel = g; break;
    case 1: case 4: { F a = (h1((int)floorf(p.x * .9f + y * 2), i, 3) - .5f) * .7f, st = sinf((y + p.x * a * .25f + .02f * vnoise(p * 5.f)) * 150); c = K[i] == 1 ? mix(hex(0x8E7859), hex(0xB8A27F), .5f + .22f * st + .7f * g) : mix(hex(0x6E5244), hex(0x96786A), .5f + .22f * st + .7f * g); rel = .35f * st + .8f * g; break; }      // grès, à lits obliques
    case 2: { F st = sinf((y + .012f * vnoise(p * 4.f)) * 330) + .6f * sinf(y * 131); c = mix(hex(0x2E2D2F), hex(0x5A5653), .45f + .20f * st + .5f * g); rel = .5f * st; break; }      // schiste, en feuillets
    case 3: { F w = worley(V(p.x * 2.4f + .5f * floorf(y * 6.5f), y * 6.5f, p.z * 2.4f), id); F b = sst(.02f, .10f, w); c = mix(hex(0x8E8674), hex(0xBDB5A0), .35f + .4f * id + .6f * g) * mix(.55f, 1.f, b); rel = b + .5f * g; break; }      // calcaire, en blocs
    default: { F w = worley(p * 15.f + V(g * .6f), id); F i2, w2 = worley(p * 33.f, i2); c = id < .30f ? hex(0x9A8279) : id < .62f ? hex(0xA9A39B) : id < .84f ? hex(0x6F6C6D) : hex(0x2A282B); c = c * (.80f + .30f * i2) * (.72f + .28f * sst(0, .10f, w)); rel = .6f * sst(0, .12f, w) + .3f * i2; } }      // socle, à gros cristaux
  c = c * (1 - .42f * gauss(jo / .010f)); return mix(c, c * V(.62f, .58f, .60f), sst(-1.6f, -3.6f, p.y)); }
// l'intérieur du cône : coulées sombres et lits de cendres empilés, parallèles aux pentes ; s : 0 à la base, 1 à la surface
inline V cone_(V p, F s, F &rel) {
  F k = s * 10.f + .55f * fbm(V(p.x * 1.6f, p.y * .4f, p.z * 1.6f), 3) + .12f * vnoise(p * 7.f); int i = (int)floorf(k); F u = k - i, id, g = fbm(p * 11.f, 3); F q = h1(i, 5, 13); V c;
  if (q < .5f) { F w = worley(V(p.x * 9.f, k * 1.1f, p.z * 9.f), id); c = mix(hex(0x3A3735), hex(0x625C57), .3f + .4f * id + .5f * g) * mix(.6f, 1.f, sst(.01f, .10f, w)); c = mix(c, hex(0x7C4431), .55f * sst(.78f, .98f, u)); rel = sst(0, .12f, w); }      // coulée fissurée, au dessus rougi
  else { F w = worley(p * mix(16.f, 30.f, h1(i, 6, 13)), id); c = mix(hex(0x7D6C5A), hex(0xAA967C), .4f + .7f * g + .12f * sinf(k * 34)) ; c = mix(c, id < .16f ? hex(0x5A524C) : id < .26f ? hex(0x86685A) : c * (.86f + .2f * id), sst(.03f, .14f, w)); rel = .5f * g + .4f * sst(0, .15f, w); }                                            // cendres et blocs
  return c * (1 - .45f * gauss(min(u, 1 - u) / .06f)); }
// le terrain vu de dehors
inline void terrain(V p, V n, const Relief &R, F y, F neige, F volcan, Mat &m) {      // volcan : 1 sur l'édifice, 0 dans la plaine
  m.kind = DIFF; m.rough = .95f; m.f0 = 0; m.ras = 0; F g = fbm(p * 5.f, 3), g2 = fbm(p * 21.f, 2), veg = R.lit(R.veg, p.x, p.z), er = R.lit(R.E, p.x, p.z); V roc = mix(hex(0x4D4845), hex(0x8B8177), clampf(.45f + .28f * g + .55f * g2)); { F i1, i2, w1 = worley(p * 30.f, i1), w2 = worley(p * 71.f, i2); roc = roc * ((.74f + .42f * i1 * i2 + .10f * i1) * (.70f + .30f * sst(0.f, .16f, w1)) * (.80f + .20f * sst(0.f, .2f, w2))); } roc = mix(roc, hex(0x9A8C7C), .5f * sst(-.02f, -.35f, er)); roc = mix(roc, hex(0x6A4234), .35f * sst(.1f, .5f, fbm(p * 1.7f + V(8), 2)));
  V pre = mix(hex(0x62654A), hex(0x8C8763), clampf(.5f + g)); V c = mix(pre, roc, clampf(volcan * 1.2f + sst(.86f, .66f, n.y) * .8f)); if (veg > .02f) { F v = h1((int)floorf(p.x * 28), (int)floorf(p.z * 28), 5); c = mix(hex(0x171C15), mix(hex(0x353F30), hex(0x5C624C), v), sst(.05f, .75f, veg)); }
  if (neige > 0) { F s = sst(-.04f, .10f, y - neige + .22f * g + .05f * g2) * sst(.38f, .62f, n.y); c = mix(c, V(.88f, .90f, .93f), s); }
  m.alb = c; m.nb = bumpN(n, p, 30, .24f, 3); }
