// Thin Section No. 001 — Where does an olive keep its oil? The photoreal olive-mill film, re-timed on the English narration (47.5 s; the end card is a separate scene).
// Matter changes form at each step: whole olives → crushed paste → liquid layers → a continuous stream of oil.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from '/core/three/post.js';
import { FULL, CUE, SUBS, BEAT } from './ch1_timeline.js';
import { EDIT, HOOK, CAPS, CUES } from './ch1_narration.js';

const Q = new URLSearchParams(location.search);
const W = 1920, H = 1080, TAU = Math.PI * 2;
// ── 16:9 version for the long film « Field to table » (written by tools/widen.py): same scenes, same clock, reframed ──
const WK = +(Q.get('wk') || 1.45);                   // vertical view = the 9:16 film's horizontal view × WK
const WF = f => 2 * Math.atan(Math.tan(f * Math.PI / 360) * (1080 / 1920) * WK) * 180 / Math.PI;
const _ws = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
let WT = 0;                                         // the film's clock, set by frame()
const WHX = +(Q.get('whx') || -380);                // while the question is on screen the subject sits right of centre
const WX = ox => ox * .45 + WHX * (1 - _ws(WT, 2.7, 3.7));
const WY = oy => oy * .3;
const WP = ([x, y]) => [Math.round(Math.min(1820, Math.max(440, 960 + (x - 540) * 2.1))), Math.round(Math.min(860, Math.max(170, 540 + (y - 880) * .6)))];
for (const c of CAPS) c.html = c.html.replace(/<br\s*\/?>/g, ' ');   // a wide line needs no breaks

const deg = d => d * Math.PI / 180;

// ───────── renderer, studio ─────────
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(+(Q.get('pr') || 1.5)); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, W / H, .01, 200);
const post = makePost(renderer, scene, camera, W, H, { ssaa: +(Q.get('ss') || 1.5), ao: true, aoRadius: .25, aoThickness: 1, aoScale: 1.6, aoAmt: .6 });
post.bloom.strength = .25; post.bloom.radius = .5; post.bloom.threshold = 1.6;
post.vig.uniforms.amt.value = .34; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.warm.value = .1;
{
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createRadialGradient(W / 2, H * .45, 80, W / 2, H / 2, 1500);
  gr.addColorStop(0, '#383a3e'); gr.addColorStop(.45, '#232528'); gr.addColorStop(1, '#0c0d0f');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr');
hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture;
scene.environmentIntensity = .42; scene.environmentRotation = new THREE.Euler(0, 1.9, 0);
RectAreaLightUniformsLib.init();
const key = new THREE.DirectionalLight('#fff1e2', 1.7); key.castShadow = true; key.shadow.mapSize.set(4096, 4096);
key.shadow.bias = -.0002; key.shadow.radius = 5; key.shadow.blurSamples = 16;
scene.add(key, key.target);
const rim = new THREE.RectAreaLight('#dfe9ff', 5, 1, 1); scene.add(rim);
const top = new THREE.RectAreaLight('#ffffff', .5, 1, 1); scene.add(top);
scene.add(new THREE.HemisphereLight('#c9d3e0', '#1a1712', .18));
function studio(tgt, S, az = 0) {           // lights placed around the target, scaled to the subject size S (m)
  const A = deg(az);
  key.position.set(tgt.x - 1.6 * S * Math.cos(A - .9), tgt.y + 3.2 * S, tgt.z + 1.6 * S * Math.sin(A + .9) + 1.6 * S);
  key.target.position.copy(tgt);
  const sc = key.shadow.camera; Object.assign(sc, { left: -1.5 * S, right: 1.5 * S, top: 1.5 * S, bottom: -1.5 * S, near: .1 * S, far: 8 * S }); sc.updateProjectionMatrix();
  key.shadow.normalBias = .004 * S;
  rim.width = 2.6 * S; rim.height = .7 * S; rim.position.set(tgt.x + 1.7 * S * Math.sin(A + 2.6), tgt.y + 1.2 * S, tgt.z + 1.7 * S * Math.cos(A + 2.6)); rim.lookAt(tgt);
  top.width = top.height = 3 * S; top.position.set(tgt.x, tgt.y + 3.2 * S, tgt.z); top.lookAt(tgt);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20 * S, 20 * S).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .42 }));
  floor.receiveShadow = true; scene.add(floor); return floor;
}

// ───────── cut faces on physical materials: back faces seen through the cut become the section ─────────
const CAPLIB = `
  varying vec3 vWP;
  uniform vec4 uP, uLim, uC; uniform float uCut, uMode, uCapR, uCapM, uLimMode, uScale, uFR, uT; uniform vec3 uCap, uFO, uFrom; uniform vec2 uFlow; uniform mat4 projectionMatrix;
  #ifdef FLOW
  varying float vFl;
  #endif
  float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 hsh2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hsh(i), hsh(i + vec2(1., 0.)), f.x), mix(hsh(i + vec2(0., 1.)), hsh(i + vec2(1., 1.)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(p); p *= 2.03; a *= .5; } return s; }
`;
const CAPCOL = `
  vec3 capBase = uCap;
  #ifdef FRONT
    float kf = 1. - smoothstep(uFR - .05, uFR + .05, distance(vWP, uFO));
    diffuseColor.rgb = mix(uFrom, diffuseColor.rgb, kf); capBase = mix(uFrom, uCap, kf);
  #endif
  #ifdef FLOW
    if (vFl > uFlow.x || vFl < uFlow.y) discard;
  #endif
  bool capOn = false; vec3 capN = vec3(0., 0., 1.);
  if (!gl_FrontFacing && uCut > .5 && uMode < 4.5) {
    capOn = true;
    vec3 rd = normalize(vWP - cameraPosition); float dn = dot(uP.xyz, rd); vec3 hp = vWP;
    if (abs(dn) > 1e-6) { float s = -(dot(uP.xyz, cameraPosition) + uP.w) / dn; if (s > 0.) hp = cameraPosition + rd * s; }
    capN = normalize((viewMatrix * vec4(uP.xyz, 0.)).xyz); if (capN.z < 0.) capN = -capN;
    vec3 pn = uP.xyz; vec3 e1 = normalize(abs(pn.y) < .9 ? cross(pn, vec3(0., 1., 0.)) : cross(pn, vec3(1., 0., 0.))); vec3 e2 = cross(pn, e1);
    vec2 uv = vec2(dot(hp, e1), dot(hp, e2)) / uScale;
    vec3 c = capBase; float r = uCapR, m = uCapM;
    if (uMode > .5 && uMode < 1.5) {                       // olive flesh: cells, oil droplets, greener toward the skin
      float tt = length((hp - uC.xyz) * vec3(1., 1. / 1.3, 1.)) / uC.w;
      c = mix(vec3(.80, .76, .48), vec3(.56, .57, .25), smoothstep(.55, 1., tt));
      float ang = atan(hp.y - uC.y, hp.x - uC.x);
      float fib = vn(vec2(ang * 38., tt * 5.));
      c *= .95 + .08 * fbm(uv * .08) + .07 * (fib - .5);
      vec2 dg = uv * .7, dc = floor(dg), dfr = fract(dg); vec2 dh = hsh2(dc + 11.);
      float drad = .1 + .16 * dh.x, dd = length(dfr - (.5 + (dh - .5) * .5)), dsp = (1. - smoothstep(drad - .04, drad, dd)) * step(.4, dh.y);
      c = mix(c, vec3(.93, .8, .36), dsp * .8); c *= 1. - .35 * smoothstep(drad - .07, drad - .01, dd) * dsp; r = mix(.4, .05, dsp);
    } else if (uMode > 1.5 && uMode < 2.5) {               // the stone: woody grain
      float w = fbm(uv * vec2(1.2, 7.)); c = mix(vec3(.30, .21, .12), vec3(.62, .49, .33), w); r = .82;
    } else if (uMode > 2.5 && uMode < 3.5) {               // paste / pomace: crushed flesh, skin flecks, stone grit, oil
      float a = fbm(uv * 1.3), b = vn(uv * 3.1), k = vn(uv * 5.7 + 9.);
      c = capBase * (.8 + .4 * a);
      c = mix(c, vec3(.08, .07, .04), smoothstep(.78, .86, b) * .9);
      c = mix(c, vec3(.66, .58, .42), smoothstep(.84, .9, k) * .8);
      float oil = smoothstep(.8, .9, vn(uv * 4.3 + 4.));
      c = mix(c, vec3(.6, .48, .12), oil * .5); r = mix(.58, .08, oil);
    } else if (uMode > 3.5) {                              // liquid section
      c = capBase * (.94 + .08 * fbm(uv * .4)); r = uCapR;
      if (uLimMode > .5 && uLimMode < 1.5) c *= mix(.72, 1.18, smoothstep(uLim.x, uLim.y, hp.y)) + .25 * smoothstep(uLim.y - .004 * (uLim.y - uLim.x) * 30., uLim.y, hp.y);
    } else {
      c *= .9 + .12 * vn(uv * vec2(60., 1.));               // machined face
    }
    diffuseColor.rgb = c; roughnessFactor = r; metalnessFactor = m;
    #ifdef CAP_LIM
      bool ok = uLimMode < 1.5 ? (hp.y > uLim.x && hp.y < uLim.y) : (length(vec2(hp.y - uLim.x, hp.z)) > uLim.y && length(vec2(hp.y - uLim.x, hp.z)) < uLim.z);
      if (ok) { vec4 cc = projectionMatrix * viewMatrix * vec4(hp, 1.); gl_FragDepth = mix(clamp(cc.z / cc.w * .5 + .5, 0., 1.), gl_FragCoord.z, .002); }
    #endif
  }
`;
const CUTS = {};
const TIME = { value: 0 };
function cutPlane(k, c = 0) {
  const pl = new THREE.Plane(new THREE.Vector3(0, 0, -1), c);
  return (CUTS[k] = { pl, u: { value: new THREE.Vector4(0, 0, -1, c) }, set(v) { pl.constant = v; this.u.value.w = v; } });
}
function phys(o) {
  const m = new THREE.MeshPhysicalMaterial({ color: o.color ?? '#cccccc', roughness: o.rough ?? .4, metalness: o.metal ?? 0,
    clearcoat: o.cc ?? 0, clearcoatRoughness: o.ccr ?? .2, sheen: o.sheen ?? 0, sheenRoughness: .6, emissive: o.emis ?? '#000000',
    transparent: !!o.opacity, opacity: o.opacity ?? 1, alphaMap: o.alphaMap ?? null, alphaTest: o.alphaMap ? .5 : 0, side: THREE.DoubleSide });
  const cs = o.cut ? CUTS[o.cut] : null;
  if (cs) m.clippingPlanes = [cs.pl];
  const U = { uP: cs ? cs.u : { value: new THREE.Vector4(0, 0, -1, 1e4) }, uCut: { value: cs ? 1 : 0 }, uMode: { value: o.mode ?? 0 },
    uCap: { value: new THREE.Color(o.cap ?? o.color ?? '#cccccc') }, uCapR: { value: o.capR ?? .45 }, uCapM: { value: o.capM ?? (o.metal ?? 0) },
    uLimMode: { value: o.lim ? o.lim[0] : 0 }, uLim: { value: new THREE.Vector4(...(o.lim ? o.lim.slice(1) : [0, 0, 0]), 0) },
    uC: { value: new THREE.Vector4(...(o.center ?? [0, 0, 0, 1])) }, uScale: { value: o.scale ?? .01 },
    uFO: o.front ? o.front.O : { value: new THREE.Vector3() }, uFR: o.front ? o.front.R : { value: 1e3 }, uFrom: { value: new THREE.Color(o.from ?? '#000000') },
    uFlow: o.flow ?? { value: new THREE.Vector2(2, -1) }, uT: TIME };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', (o.flow ? '#define FLOW\nattribute float fl; varying float vFl;\n' : '') + '#include <common>\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.flow ? 'vFl = fl;' : ''))
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (inverse(viewMatrix) * mvPosition).xyz;');
    let fs = sh.fragmentShader.replace('#include <common>', (o.lim ? '#define CAP_LIM\n' : '') + (o.front ? '#define FRONT\n' : '') + (o.flow ? '#define FLOW\n' : '') + '#include <common>\n' + CAPLIB)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + CAPCOL)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (capOn) { normal = capN; nonPerturbedNormal = capN; }' + (o.flow ? '\nnormal = normalize(normal + .22 * vec3(sin(vFl * 140. - uT * 11.), cos(vFl * 90. - uT * 7.), 0.));' : ''));
    if (o.lim) fs = fs.replace('void main() {', 'void main() {\n  gl_FragDepth = gl_FragCoord.z;');
    sh.fragmentShader = fs;
  };
  m.customProgramCacheKey = () => 'cap' + (o.lim ? 'L' : '') + (o.front ? 'F' : '') + (o.flow ? 'W' : '');
  return m;
}
const mesh = (geo, mat, parent = scene, pos, rot) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); parent.add(m); return m; };
const grp = (parent = scene, pos) => { const g = new THREE.Group(); if (pos) g.position.set(...pos); parent.add(g); return g; };

// ───────── materials ─────────
const MAT = {
  steel: () => ({ color: '#c8ccd1', metal: 1, rough: .3, capR: .38 }),
  steelDark: () => ({ color: '#8e9398', metal: 1, rough: .42, capR: .45 }),
  paint: () => ({ color: '#3d5566', rough: .42, cc: .6, ccr: .25, cap: '#7f8b93', capM: 1, capR: .4 }),
  frame: () => ({ color: '#2d3034', rough: .5, cc: .3, metal: .3 }),
  rubber: () => ({ color: '#18191b', rough: .85 }),
};
const OLIVE_COLS = ['#3d4420', '#5a3a4a', '#2f2a2e', '#57602a', '#4a3a2a', '#6a4560', '#3a3f22'];

// ───────── geometry ─────────
function lathe(poly, n = 96) {
  let a = 0; for (let i = 0; i < poly.length; i++) { const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length]; a += x0 * y1 - x1 * y0; }
  const p = a > 0 ? poly.slice() : poly.slice().reverse();
  const g = new THREE.LatheGeometry([...p, p[0]].map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), n); g.computeVertexNormals(); return g;
}
const shell = (outer, th, n) => lathe([...outer, ...outer.slice().reverse().map(([r, y]) => [r - th, y])], n);
const alongX = g => { g.rotateZ(-Math.PI / 2); return g; };
const alongZ = g => { g.rotateX(Math.PI / 2); return g; };
const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const cylY = (r, y0, y1, n = 48, open = false) => { const g = new THREE.CylinderGeometry(r, r, y1 - y0, n, 1, open); g.translate(0, (y0 + y1) / 2, 0); return g; };
// 3D value noise for organic shapes
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const s = t => t * t * (3 - 2 * t), u = s(xf), v = s(yf), w = s(zf), L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => h3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
function displace(g, amp, freq, seed = 0) {
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const d = (noise3(v.x * freq + seed, v.y * freq, v.z * freq) - .5) * 2 + (noise3(v.x * freq * 2.3, v.y * freq * 2.3 + seed, v.z * freq * 2.3) - .5);
    v.addScaledVector(n, d * amp); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
function oliveGeo(R) {            // an olive: an ellipsoid, a little fuller at the stem end
  const g = new THREE.SphereGeometry(R, 48, 36), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + .07 * (y / R); p.setXYZ(i, x * k, y * 1.3, z * k); }
  g.computeVertexNormals(); return g;
}
function lumps(n, R, spread, seed, shape = [1, 1, 1]) {   // a pile of crushed paste: many irregular lumps
  const gs = [];
  for (let i = 0; i < n; i++) {
    const r = R * (.5 + .8 * h3(i, seed, 1)), g = displace(new THREE.IcosahedronGeometry(r, 2), r * .35, 3 / r, i + seed);
    const a = h3(i, seed, 2) * TAU, d = Math.sqrt(h3(i, seed, 3));
    g.translate(Math.cos(a) * d * spread[0] * shape[0], (h3(i, seed, 4) - .5) * spread[1] * shape[1], Math.sin(a) * d * spread[2] * shape[2]);
    gs.push(g);
  }
  return mergeGeometries(gs);
}
function stream(pts, r0, r1, rough = .4) {          // a continuous liquid stream: a tube that thins as it falls, a slight ripple
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, 160, 1, 32, false), p = g.attributes.position, nrm = g.attributes.normal;
  const seg = 161, ring = 33;
  for (let i = 0; i < seg; i++) {
    const u = i / (seg - 1), c = curve.getPointAt(u), r = r0 + (r1 - r0) * Math.pow(u, .6);
    for (let j = 0; j < ring; j++) {
      const k = i * ring + j, n = new THREE.Vector3(nrm.getX(k), nrm.getY(k), nrm.getZ(k));
      const rip = 1 + rough * .18 * Math.sin(u * 60 + j * .4) * Math.sin(u * 23);
      p.setXYZ(k, c.x + n.x * r * rip, c.y + n.y * r * rip, c.z + n.z * r * rip);
    }
  }
  g.computeVertexNormals(); return g;
}
function perforated(cols = 64, rows = 10) {        // alpha map for a perforated sheet
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#000';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { x.beginPath(); x.arc((i + (j % 2) * .5 + .5) * 1024 / cols, (j + .5) * 256 / rows, 4.6, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
}

// ───────── text layer ─────────
const ov = document.getElementById('ov'), svg = document.getElementById('lines');
const M = s => `<span class="m">${s}</span>`;
const div = (cls, html, css = {}) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; Object.assign(d.style, css); ov.appendChild(d); return d; };
const proj = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
function label(anchor, pin, idx, name, spec) {
  const [ax, ay] = proj(anchor), [px, py] = pin;
  const d = div('lab', `<span class="i">${idx}</span><div class="n">${name}</div>${spec ? `<div class="s">${spec}</div>` : ''}`, { right: (W - px) + 'px', top: py + 'px' });
  const r = d.getBoundingClientRect(), ex = Math.min(Math.max(ax, r.left - 14), r.right + 14), ey = Math.min(Math.max(ay, r.top - 10), r.bottom + 10);
  const mx = ex, my = ey;
  svg.insertAdjacentHTML('beforeend', `<polyline points="${ax},${ay} ${mx},${my}" fill="none" stroke="rgba(241,239,233,.75)" stroke-width="1.6"/><circle cx="${ax}" cy="${ay}" r="5" fill="#f1efe9"/><circle cx="${ax}" cy="${ay}" r="11" fill="none" stroke="rgba(241,239,233,.35)" stroke-width="1.2"/>`);
}
const kick = (n, h) => div('kick', `${M(n)}&nbsp;&nbsp;${h}`);
const sub = h => div('sub', h.replace(/(\d[\d–]*)/g, M('$1')));
const tag = h => div('tag', h);
function setCam(tgt, d, el, az, fov = 26, ox = 0, oy = 0, aper = 300, maxCoc = 12) {
  const E = deg(el), A = deg(az);
  camera.position.set(tgt.x + d * Math.cos(E) * Math.sin(A), tgt.y + d * Math.sin(E), tgt.z + d * Math.cos(E) * Math.cos(A));
  camera.fov = WF(fov); camera.lookAt(tgt); camera.near = d * .05; camera.far = d * 12;
  camera.setViewOffset(W, H, WX(ox), WY(oy), W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  post.dof.focus = d; post.dof.aper = aper; post.dof.maxCoc = maxCoc;
}

// ═════════════════════════ THE FILM ═════════════════════════
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = u => u * u * (3 - 2 * u);
const eio = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const eo = u => 1 - Math.pow(1 - u, 3);
const ei = u => u * u * u;
const V3 = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const Y = { olive: 6.0, wash: 0, crush: -4.5, malax: -9, dec: -13.5, sep: -18, tank: -22.5 };
const OIL = { color: '#cfae33', rough: .05, cc: 1, ccr: .03, emis: '#4b3d06' };
const PASTE = { color: '#6a5a2c', rough: .42, cc: .55, ccr: .3 };
const WATER = { color: '#9fb2b6', rough: .04, cc: 1, ccr: .02 };
const RO = .022;                                                   // olives in the machines (drawn at twice life size so they read)
const floors = [];
function floorAt(y, x = 0, s = 8) { const f = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .45 })); f.position.set(x, y, 0); f.receiveShadow = true; scene.add(f); floors.push(f); return f; }
const olivesMesh = (n, R = RO) => { const m = new THREE.InstancedMesh(oliveGeo(R), new THREE.MeshPhysicalMaterial({ roughness: .26, clearcoat: 1, clearcoatRoughness: .1 }), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(OLIVE_COLS[i % OLIVE_COLS.length])); scene.add(m); return m; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const setI = (m, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => { _q.setFromEuler(_e.set(rx, ry, rz)); m.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q, _s.set(s, s, s))); };
for (const k of ['olive', 'pit', 'wash', 'malax', 'helix', 'dec', 'scroll', 'sep', 'tank', 'bot', 'pipe']) cutPlane(k, 1e4);
CUTS.pipe.set(0);
const FR = {}; const front = k => (FR[k] ??= { O: { value: new THREE.Vector3() }, R: { value: -1 } });

// ── 1 · the olive (life size, R = 10.5 mm)
const R0 = .0105;
const olive = grp(scene, [0, Y.olive + R0 * 1.3, 0]);
const pitG = grp(scene);
const OCEN = new THREE.Vector3(0, Y.olive + R0 * 1.3, 0);
{
  const N = 40, outer = [], cav = [];
  for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + Math.PI * i / N, y = Math.sin(a) * R0 * 1.3, r = Math.cos(a) * R0 * (1 + .07 * Math.sin(a)); outer.push([r, y]); }
  const PR = [.38 * R0, .66 * R0 * 1.3];
  for (let i = N; i >= 0; i--) { const a = -Math.PI / 2 + Math.PI * i / N; cav.push([Math.cos(a) * PR[0], Math.sin(a) * PR[1]]); }
  const skinTh = .03 * R0, outerIn = outer.map(([r, y]) => [Math.max(0, r - skinTh), y * (1 - skinTh / (R0 * 1.3))]);
  mesh(lathe([...outer, ...outerIn.slice().reverse()], 128), phys({ color: '#3a2a30', rough: .28, cc: 1, ccr: .12, cut: 'olive', mode: 0, cap: '#3c3a1c', capR: .5 }), olive);
  mesh(lathe([...outerIn.map(([r, y]) => [r * .994, y * .994]), ...cav], 128), phys({ color: '#b9ad62', rough: .6, cut: 'olive', mode: 1, scale: .00055, cc: .6, ccr: .25, center: [OCEN.x, OCEN.y, OCEN.z, R0] }), olive);
  const sg = new THREE.SphereGeometry(1, 64, 48); sg.scale(PR[0], PR[1], PR[0]); displace(sg, .00035, 1800, 4);
  mesh(sg, phys({ color: '#7d6246', rough: .8, cut: 'pit', mode: 2, scale: .0011 }), pitG);
  const kg = new THREE.SphereGeometry(1, 48, 32); kg.scale(PR[0] * .45, PR[1] * .62, PR[0] * .32);
  mesh(kg, phys({ color: '#d9cbaa', rough: .55, cut: 'pit', mode: 0, cap: '#e8dcbf', capR: .5 }), pitG);
  mesh(oliveGeo(R0), phys({ color: '#2c2a16', rough: .26, cc: 1, ccr: .1 }), scene, [-.024, Y.olive + R0 * .98, -.04], [0, .25, Math.PI / 2 - .05]);
  mesh(oliveGeo(R0 * .95), phys({ color: '#3d2536', rough: .26, cc: 1, ccr: .1 }), scene, [.027, Y.olive + R0 * .93, -.055], [0, -.3, Math.PI / 2 + .08]);
}
const oliveFloor = floorAt(Y.olive, 0, .4);

// ── 2 · leaf blower + washer
const wash = grp(scene, [0, Y.wash, 0]);
const washFan = grp(wash, [-.12, 2.45, 0]);
{
  const S = { ...MAT.steel(), cut: 'wash' };
  mesh(shell([[.16, 1.15], [.6, 1.9]], .02), phys(S), wash, [-1.0, 0, 0]);
  mesh(box(1.95, .05, .5, -.2, 1.0), phys(MAT.rubber()), wash);
  for (const x of [-1.15, .75]) mesh(alongZ(cylY(.06, -.28, .28, 32)), phys(MAT.steelDark()), wash, [x, 1.0, 0]);
  mesh(shell([[.62, 1.2], [.17, 1.52], [.17, 2.75]], .015, 64), phys(S), wash, [-.12, 0, 0]);
  for (let i = 0; i < 6; i++) { const b = mesh(box(.13, .008, .045, .075, 0, 0), phys(MAT.steelDark()), washFan); b.rotation.set(.45, i * TAU / 6, 0); }
  mesh(cylY(.035, -.03, .03, 20), phys(MAT.steelDark()), washFan);
  mesh(mergeGeometries([box(1.0, .03, .72, 1.35, .02), box(.03, .85, .72, .87, .43), box(.03, .85, .72, 1.83, .43), box(1.0, .85, .03, 1.35, .43, -.34), box(1.0, .85, .03, 1.35, .43, .34)]), phys(S), wash);
  mesh(box(.92, .5, .64, 1.35, .3), phys({ ...WATER, opacity: .78, cut: 'wash', mode: 4, cap: '#8ea4a9', capR: .05 }), wash);
  for (const [x, z] of [[-.95, .2], [-.95, -.2], [.55, .2], [.55, -.2], [.9, .3], [1.8, .3], [.9, -.3], [1.8, -.3]]) mesh(cylY(.02, 0, x > .8 ? .02 : .99, 12), phys(MAT.steelDark()), wash, [x, 0, z]);
  mesh(box(.5, .08, .5, -.12, 2.85), phys(MAT.paint()), wash);
}
floorAt(Y.wash - .001, .2, 7);
const washPile = olivesMesh(60), washBob = olivesMesh(18), belt = olivesMesh(40), leaves = (() => { const g = new THREE.SphereGeometry(1, 16, 8); g.scale(.04, .004, .018); const m = new THREE.InstancedMesh(g, new THREE.MeshPhysicalMaterial({ color: '#56632f', roughness: .55, side: THREE.DoubleSide }), 18); m.frustumCulled = false; scene.add(m); return m; })();

// ── 3 · hammer crusher, exploded toward the camera
const crush = grp(scene, [0, Y.crush, 0]);
const crL = { grid: grp(crush, [0, .2, 0]), rotor: grp(crush, [0, .2, 0]), front: grp(crush, [0, .2, .03]), hammers: [] };
{
  const steel = phys(MAT.steel()), dark = phys(MAT.steelDark()), paint = phys(MAT.paint()), frm = phys(MAT.frame());
  mesh(alongZ(lathe([[.82, -.34], [.82, .02], [.74, .02], [.74, -.28], [0, -.28], [0, -.34]], 128)), steel, crush, [0, .2, 0]);
  mesh(shell([[.13, 1.5], [.46, 2.05]], .02), steel, crush, [0, -.4, 0]);
  mesh(box(.28, .5, .3, 0, 1.0, 0), steel, crush);
  mesh(mergeGeometries([box(.16, 1.0, .5, -.58, -.8, 0), box(.16, 1.0, .5, .58, -.8, 0), box(1.6, .1, .8, 0, -1.25, .05)]), frm, crush);
  mesh(box(.3, .32, .32, 0, -.6, 0), steel, crush);
  mesh(alongZ(cylY(.62, -.25, .25, 96, true)), phys({ color: '#b7bcc2', metal: 1, rough: .36, alphaMap: perforated() }), crL.grid);
  for (const z of [-.25, .25]) mesh(alongZ(lathe([[.66, z - .02], [.66, z + .02], [.6, z + .02], [.6, z - .02]], 96)), steel, crL.grid);
  mesh(alongZ(cylY(.2, -.2, .2, 64)), dark, crL.rotor);
  mesh(alongZ(cylY(.06, -1.9, .32, 32)), steel, crL.rotor);
  for (let i = 0; i < 4; i++) {
    const h = grp(crL.rotor); h.rotation.z = i * TAU / 4;
    mesh(box(.34, .09, .36, .36, 0, 0), dark, h);
    mesh(box(.05, .095, .365, .52, 0, 0), phys({ color: '#ff6b3d', rough: .45, cc: .3 }), h);
  }
  mesh(alongZ(lathe([[.82, -.03], [.82, .03], [0, .03], [0, -.03]], 128)), steel, crL.front);
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; mesh(alongZ(cylY(.025, .03, .07, 12)), dark, crL.front, [.76 * Math.cos(a), .76 * Math.sin(a), 0]); }
  const mo = grp(crush, [1.45, -.58, 0]);
  mesh(alongZ(cylY(.3, -.42, .42, 64)), paint, mo);
  for (let i = 0; i < 10; i++) mesh(alongZ(lathe([[.33, -.38 + i * .08], [.33, -.36 + i * .08], [.29, -.36 + i * .08], [.29, -.38 + i * .08]], 64)), paint, mo);
  mesh(box(.6, .14, .7, 0, -.38, 0), frm, mo);
}
floorAt(Y.crush - 1.31, .3, 7);
const crushIn = olivesMesh(30), crushHopper = olivesMesh(20);
const crushBits = (() => { const m = new THREE.InstancedMesh(displace(new THREE.IcosahedronGeometry(.03, 1), .01, 60, 2), phys(PASTE), 40); m.castShadow = true; m.frustumCulled = false; crL.rotor.add(m); return m; })();
const crushPile = mesh(lumps(70, .06, [.3, .12, .24], 3), phys(PASTE), scene, [0, Y.crush - 1.12, .05]);

// ── 4 · malaxer: heated trough, slow helix, paste
const malax = grp(scene, [0, Y.malax, 0]);
const helixG = grp(malax);
const MXL = 2.4;
{
  const S = { ...MAT.steel(), cut: 'malax' };
  const U = (ri, ro, top) => {
    const s = new THREE.Shape(), N = 48;
    s.moveTo(-ro, top); for (let i = 0; i <= N; i++) { const a = Math.PI + Math.PI * i / N; s.lineTo(ro * Math.cos(a), ro * Math.sin(a)); }
    s.lineTo(ro, top); s.lineTo(ri, top); for (let i = N; i >= 0; i--) { const a = Math.PI + Math.PI * i / N; s.lineTo(ri * Math.cos(a), ri * Math.sin(a)); }
    s.lineTo(-ri, top);
    const g = new THREE.ExtrudeGeometry(s, { depth: MXL, bevelEnabled: false, curveSegments: 1 }); g.rotateY(Math.PI / 2); g.translate(-MXL / 2, 0, 0); return g;
  };
  mesh(U(.5, .52, .5), phys(S), malax);
  mesh(U(.524, .6, .44), phys({ ...WATER, color: '#b8a58c', cut: 'malax', mode: 4, cap: '#c9ae8a', capR: .08 }), malax);   // warm water in the jacket
  mesh(U(.604, .625, .5), phys(S), malax);
  for (const x of [-MXL / 2 - .02, MXL / 2 + .02]) {
    const s = new THREE.Shape(); s.moveTo(-.625, .5); for (let i = 0; i <= 48; i++) { const a = Math.PI + Math.PI * i / 48; s.lineTo(.625 * Math.cos(a), .625 * Math.sin(a)); } s.lineTo(.625, .5);
    const g = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x - .015, 0, 0); mesh(g, phys(S), malax);
  }
  const fill = new THREE.Shape(); fill.moveTo(-.495, -.08); for (let i = 0; i <= 48; i++) { const a = Math.PI + Math.PI * i / 48; fill.lineTo(.495 * Math.cos(a), .495 * Math.sin(a)); } fill.lineTo(.495, -.08);
  const fg = new THREE.ExtrudeGeometry(fill, { depth: MXL - .02, bevelEnabled: false }); fg.rotateY(Math.PI / 2); fg.translate(-MXL / 2 + .01, 0, 0);
  mesh(fg, phys({ ...PASTE, cut: 'malax', mode: 3, cap: '#6a5a2c', scale: .02, lim: [1, Y.malax - .5, Y.malax - .085] }), malax);
  const top = new THREE.PlaneGeometry(MXL - .02, .98, 120, 50); top.rotateX(-Math.PI / 2); top.translate(0, -.075, 0); displace(top, .012, 9, 5);
  mesh(top, phys({ ...PASTE, cut: 'malax', mode: 5 }), malax);
  mesh(alongX(cylY(.045, -MXL / 2 - .3, MXL / 2 + .25, 24)), phys({ ...MAT.steel(), cut: 'helix' }), helixG);
  mesh(helix(.3, .44, -1.1, 1.1, .73, 2), phys({ ...MAT.steelDark(), color: '#6f747a', rough: .62, cut: 'helix', mode: 5 }), helixG);
  for (let i = 0; i < 6; i++) { const g = box(.035, .62, .04, 0, 0, 0); g.rotateX(i * 1.2); g.translate(-1.0 + i * .4, 0, 0); mesh(g, phys({ ...MAT.steelDark(), cut: 'helix' }), helixG); }
  mesh(box(.42, .5, .5, MXL / 2 + .48, 0, 0), phys(MAT.paint()), malax);
  mesh(mergeGeometries([box(.12, .7, .5, -.9, -.95), box(.12, .7, .5, .9, -.95)]), phys(MAT.frame()), malax);
}
floorAt(Y.malax - 1.3, 0, 7);
function helix(r0, r1, x0, x1, pitch, starts = 1, steps = 60) {
  const pos = [], idx = []; const turns = (x1 - x0) / pitch, N = Math.ceil(turns * steps);
  for (let s = 0; s < starts; s++) { const base = pos.length / 3;
    for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N, a = TAU * turns * i / N + TAU * s / starts, R1 = typeof r1 === 'function' ? r1(x) : r1;
      for (const r of [r0, R1]) pos.push(x, r * Math.cos(a), r * Math.sin(a)); if (i < N) { const v = base + i * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const DROPS = [];
{ const C0 = [[.35, -.2], [.16, -.3], [.52, -.33], [.3, -.42]];
  for (let c = 0; c < C0.length; c++) for (let j = 0; j < 4; j++) { const a = h3(c, j, 1) * TAU, r = .05 + .04 * h3(c, j, 2); DROPS.push({ c, cx: C0[c][0], cy: C0[c][1], x: C0[c][0] + r * Math.cos(a), y: C0[c][1] + r * Math.sin(a) * .8, r: .012 + .008 * h3(c, j, 3), j }); } }
const dropMesh = (() => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 32, 20), phys(OIL), DROPS.length); m.frustumCulled = false; malax.add(m); return m; })();

// ── 5 · decanter: horizontal bowl, scroll, three layers
const dec = grp(scene, [0, Y.dec, 0]);
const DAX = .2;
const decL = { casing: grp(dec), bowl: grp(dec, [0, DAX, 0]), scroll: grp(dec, [0, DAX, 0]), rings: [] };
{
  const steel = phys({ ...MAT.steel(), cut: 'dec' });
  mesh(alongX(lathe([[.44, -1.42], [.44, .6], [.2, 1.42], [.16, 1.42], [.4, .6], [.4, -1.38], [.12, -1.38], [.12, -1.42]], 128)), steel, decL.bowl);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; mesh(box(1.9, .025, .025, -.4, .452 * Math.cos(a), .452 * Math.sin(a)), phys({ ...MAT.steelDark(), cut: 'dec' }), decL.bowl); }
  const F = front('dec');
  const ring = (r0, r1, o) => { const m = mesh(alongX(lathe([[r1, -1.36], [r1, .58], [r0, .58], [r0, -1.36]], 128)), phys({ ...o, cut: 'dec', front: F, from: '#6a5a2c', lim: [2, Y.dec + DAX, r0 + .002, r1 - .002] }), dec, [0, DAX, 0]); decL.rings.push(m); return m; };
  ring(.315, .398, { color: '#4a3a22', rough: .7, mode: 3, cap: '#5a4628', scale: .02 });
  ring(.235, .315, { ...WATER, mode: 4, cap: '#9fb2b6', capR: .1 });
  ring(.12, .235, { ...OIL, color: '#cfae33', mode: 4, cap: '#dcbd45', capR: .07 });
  mesh(alongX(cylY(.11, -1.36, 1.38, 48)), phys({ ...MAT.steel(), cut: 'scroll' }), decL.scroll);
  mesh(helix(.11, x => x < .6 ? .375 : .375 - (x - .6) / .8 * .2, -1.3, 1.36, .3, 1), phys({ color: '#ff6b3d', rough: .45, cc: .3, metal: .2, cut: 'scroll', mode: 5 }), decL.scroll);
  mesh(alongX(cylY(.07, -1.95, -1.42, 32)), phys(MAT.steel()), decL.bowl); mesh(alongX(cylY(.07, 1.42, 1.9, 32)), phys(MAT.steel()), decL.bowl);
  mesh(alongX(cylY(.26, 1.75, 2.2, 48)), phys(MAT.paint()), dec, [0, DAX, 0]);
  mesh(alongX(cylY(.32, 2.25, 2.9, 48)), phys(MAT.paint()), dec, [0, -.62, 0]);
  const cs = phys({ ...MAT.steel(), color: '#b9bdc2', cut: 'dec' });
  mesh(mergeGeometries([box(3.3, .04, .95, 0, -.4), box(3.3, .55, .04, 0, -.15, -.47)]), cs, dec);
  mesh(mergeGeometries([box(3.3, .04, .95, 0, .75), box(3.3, .9, .04, 0, .3, -.47), box(.04, .9, .95, -1.65, .3), box(.04, .9, .95, 1.65, .3), box(3.3, .9, .04, 0, .3, .47)]), cs, decL.casing);
  mesh(mergeGeometries([box(.2, .7, .7, -1.3, -.75), box(.2, .7, .7, 1.3, -.75), box(3.4, .1, .9, 0, -1.1)]), phys(MAT.frame()), dec);
  mesh(mergeGeometries([box(.55, .4, .6, 1.85, -.75), box(.04, .55, .6, 1.6, -.5)]), phys(MAT.steelDark()), dec);
}
floorAt(Y.dec - 1.16, 0, 8);
const decPom = (() => { const m = new THREE.InstancedMesh(displace(new THREE.IcosahedronGeometry(.035, 1), .012, 50, 7), phys({ color: '#4d3c23', rough: .8 }), 16); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; })();
mesh(lumps(30, .04, [.2, .06, .2], 25), phys({ color: '#4d3c23', rough: .8 }), scene, [1.85, Y.dec - .57, 0]);

// ── 6 · vertical disc separator
const sep = grp(scene, [0, Y.sep, 0]);
const SPn = 16, SPy = .5, SPg = .028;
const sepL = { cover: grp(sep), stack: grp(sep), bowl: grp(sep), discs: [] };
{
  const S = { ...MAT.steel(), cut: 'sep' };
  mesh(box(1.0, .55, .8, 0, -.08), phys(MAT.paint()), sep);
  mesh(cylY(.26, -.95, -.35, 48), phys(MAT.paint()), sep);
  mesh(cylY(.05, .2, 1.45, 24), phys(MAT.steelDark()), sep);
  mesh(mergeGeometries([box(.12, .55, .6, -.6, -.6), box(.12, .55, .6, .6, -.6), box(1.5, .08, .8, 0, -.92)]), phys(MAT.frame()), sep);
  mesh(lathe([[.06, .26], [.42, .38], [.48, .7], [.36, 1.14], [.2, 1.28], [.17, 1.28], [.33, 1.12], [.44, .7], [.39, .41], [.06, .3]], 128), phys(S), sepL.bowl);
  for (let i = 0; i < SPn; i++) {
    const y = SPy + i * SPg, th = .008, k = Math.tan(deg(40));
    sepL.discs.push(mesh(lathe([[.07, y], [.33, y + .26 * k * .55], [.33, y + .26 * k * .55 + th], [.07, y + th]], 96), phys({ ...MAT.steel(), color: i % 2 ? '#c8ccd1' : '#b9bec4' }), sepL.stack));
  }
  mesh(lathe([[.5, .62], [.56, .62], [.56, .95], [.38, 1.3], [.12, 1.42], [.12, 1.46], [.06, 1.46], [.06, 1.38], [.35, 1.25], [.5, .93]], 128), phys(S), sepL.cover);
}
floorAt(Y.sep - .96, 0, 7);

// ── 7 · settling tank + bottle
const tank = grp(scene, [0, Y.tank, 0]);
const TK = {};
{
  mesh(shell([[.05, .4], [.55, .72], [.55, 2.05], [.1, 2.25]], .02, 128), phys({ ...MAT.steel(), cut: 'tank' }), tank, [-.5, 0, 0]);
  mesh(lathe([[0, .43], [.06, .43], [.52, .73], [.52, .76], [0, .76]], 128), phys({ ...OIL, cut: 'tank', mode: 4, cap: '#dcbd45', capR: .08, lim: [1, Y.tank, Y.tank + .76] }), tank, [-.5, 0, 0]);
  TK.fill = mesh(lathe([[0, 0], [.52, 0], [.52, 1], [0, 1]], 128), phys({ ...OIL, cut: 'tank', mode: 4, cap: '#dcbd45', capR: .08 }), tank, [-.5, .76, 0]);
  for (const [x, z] of [[-.4, .3], [.4, .3], [-.4, -.3], [.4, -.3]]) mesh(cylY(.03, 0, .75, 16), phys(MAT.steelDark()), tank, [-.5 + x, 0, z]);
  mesh(alongX(cylY(.022, -.5, .55, 24)), phys(MAT.steel()), tank, [0, .4, 0]);
  mesh(alongX(cylY(.034, .08, .16, 32)), phys(MAT.steelDark()), tank, [0, .4, 0]);
  mesh(box(.012, .09, .02, .12, .46, 0), phys({ color: '#ff6b3d', rough: .4, cc: .4 }), tank);
  mesh(cylY(.022, .33, .422, 24), phys(MAT.steel()), tank, [.55, 0, 0]);
  const bp = [[0, 0], [.035, 0], [.037, .008], [.037, .19], [.032, .215], [.016, .25], [.0135, .275], [.0145, .292], [.0145, .3], [.011, .3], [.01, .292], [.0095, .275], [.012, .25], [.029, .215], [.034, .19], [.034, .006], [0, .006]];
  mesh(lathe(bp, 96), phys({ color: '#1c3122', rough: .04, cc: 1, ccr: .02, opacity: .92, cut: 'bot', mode: 0, cap: '#3a5a40', capR: .1 }), tank, [.55, 0, 0]);
  TK.bfill = mesh(lathe([[0, 0], [.0335, 0], [.0335, 1], [0, 1]], 64), phys({ ...OIL, cut: 'bot', mode: 4, cap: '#e2b232', capR: .07 }), tank, [.55, .007, 0]);
  for (const [x, z] of [[.68, -.09], [.77, -.03]]) { const b2 = grp(tank, [x, 0, z]); mesh(lathe(bp, 96), phys({ color: '#1c3122', rough: .04, cc: 1, ccr: .02 }), b2); mesh(cylY(.0155, .288, .312, 32), phys({ color: '#c9a65a', metal: 1, rough: .3 }), b2); }
}
floorAt(Y.tank - .001, 0, 6);

// ── pipes, always cut open, and what flows in them
const PIPES = [
  [[1.35, .06, 0], [1.35, -1.3, 0], [0, -1.3, 0], [0, -2.9, 0]],
  [[0, -5.35, 0], [0, -6.3, 0], [-.9, -6.3, 0], [-.9, -8.45, 0]],
  [[1.0, -9.6, 0], [1.0, -11.0, 0], [-2.1, -11.0, 0], [-2.1, -13.3, 0], [-1.45, -13.3, 0]],
  [[-1.55, -13.6, 0], [-1.55, -15.3, 0], [0, -15.3, 0], [0, -16.5, 0]],
  [[.5, -17.0, 0], [.9, -17.0, 0], [.9, -19.6, 0], [-.5, -19.6, 0], [-.5, -20.25, 0]],
];
const pipeMat = phys({ ...MAT.steel(), cut: 'pipe' });
function pipeGeo(pts, r = .07, th = .014) {
  const gs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), L = a.distanceTo(b);
    const g = lathe([[r, -L / 2 - (i ? r : 0)], [r, L / 2 + r], [r - th, L / 2 + r], [r - th, -L / 2 - (i ? r : 0)]], 40);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); gs.push(g);
  }
  return mergeGeometries(gs);
}
for (const p of PIPES) mesh(pipeGeo(p), pipeMat);
function ppath(pts) { const P = pts.map(p => new THREE.Vector3(...p)), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
  const len = L[L.length - 1]; return { len, at(u, o = new THREE.Vector3()) { const s = clamp(u) * len; let i = 1; while (i < L.length - 1 && L[i] < s) i++; return o.copy(P[i - 1]).lerp(P[i], (s - L[i - 1]) / (L[i] - L[i - 1] || 1)); } }; }
// liquid streams: one tube per path, revealed by a moving front (flow attribute = arc length 0..1)
const STREAMS = [];
function liquid(pts, r, o, t0, t1, v) {
  const P = pts.map(p => new THREE.Vector3(...p)), curve = new THREE.CurvePath();
  for (let i = 0; i < P.length - 1; i++) curve.add(new THREE.LineCurve3(P[i], P[i + 1]));
  const n = 220, g = new THREE.TubeGeometry(curve, n, r, 20, false), fl = new Float32Array(g.attributes.position.count);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= 20; j++) fl[i * 21 + j] = i / n;
  g.setAttribute('fl', new THREE.BufferAttribute(fl, 1));
  const flow = { value: new THREE.Vector2(-1, -2) }, m = mesh(g, phys({ ...o, flow }));
  STREAMS.push({ flow, t0, t1, L: curve.getLength(), v, m }); return m;
}
liquid(PIPES[3], .032, OIL, 46.6, 68, .7);
liquid([[-1.45, -13.32, 0], [-1.55, -13.45, 0], [-1.55, -13.62, 0]], .03, OIL, 46.3, 68, .7);
liquid(PIPES[4], .03, OIL, 60, 73, .7);
liquid([[.5, -17.0, 0], [.48, -16.98, 0]], .03, OIL, 59.8, 73, .7);
liquid([[-.45, -17.4, 0], [-.9, -17.4, 0], [-.95, -18.9, 0]], .025, { ...WATER, color: '#a9bcc0' }, 60.4, 68, .6);
liquid([[.55, Y.tank + .33, 0], [.55, Y.tank + .2, 0], [.55, Y.tank + .01, 0]], .0042, OIL, CUE.bottle - .3, 75.4, .5);
// solid flows: olives and paste bits along paths
const FLOWS = [];
function bits(m, pts, n, s, t0, t1, v, jit = .02, tumble = true) { const p = ppath(pts); FLOWS.push({ m, p, n, s, t0, t1, v, jit, tumble }); }
const pipeOlives = olivesMesh(34);
bits(belt, [[-1.0, 1.05, 0], [.72, 1.05, 0], [1.0, .9, 0], [1.2, .55, 0]], 40, 1, 13.2, 30, .42, .14, false);
bits(pipeOlives, PIPES[0].concat([[0, -3.4, 0]]), 34, 1, 15.5, 30, .7, .03);
const pasteBits = (() => { const m = new THREE.InstancedMesh(displace(new THREE.IcosahedronGeometry(.04, 1), .014, 45, 3), phys(PASTE), 110); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; })();
bits(pasteBits, [[0, -5.1, 0]].concat(PIPES[1]), 50, 1, CUE.paste, 42, .55, .02);
const pasteBits2 = (() => { const m = new THREE.InstancedMesh(displace(new THREE.IcosahedronGeometry(.04, 1), .014, 45, 4), phys(PASTE), 70); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; })();
bits(pasteBits2, PIPES[2], 70, 1, 41.0, 58, .55, .02);

// ───────── time-driven state ─────────
const DT = 1 / 200;
function integ(fn) { const n = Math.ceil((FULL + 2) / DT), A = new Float64Array(n + 1); for (let i = 0; i < n; i++) A[i + 1] = A[i] + fn((i + .5) * DT) * DT; return t => { const x = clamp(t / DT, 0, n - .001), i = Math.floor(x); return A[i] + (A[i + 1] - A[i]) * (x - i); }; }
const ramp = (t, a, b, v0, v1) => v0 + (v1 - v0) * ss(seg(t, a, b));
const SPD = {
  belt: integ(t => t < 13 ? 0 : .9),
  fan: integ(t => ramp(t, CUE.fan - .8, CUE.fan + .3, 0, 1.15)),
  hammer: integ(t => t < CUE.crushExplode ? ramp(t, 20.3, 21.2, 0, .55) : t < CUE.crushLand ? ramp(t, CUE.crushExplode - .3, CUE.crushExplode + .2, .55, .1) : ramp(t, CUE.crushLand + .2, CUE.crushLand + 1.0, .1, .62)),
  helix: integ(t => ramp(t, 30.5, 31.5, 0, .3)),
  bowl: integ(t => t < CUE.decSlow ? ramp(t, CUE.decStart, CUE.decStart + 2.2, 0, .55) : ramp(t, CUE.decSlow, CUE.decSlow + 1.2, .55, .07) + ramp(t, CUE.decLand + .2, CUE.decLand + 1.4, 0, .48)),
  sep: integ(t => ramp(t, 58.2, 59.4, 0, .5) - ramp(t, CUE.sepWave - .4, CUE.sepWave, 0, .42) + ramp(t, CUE.sepLand - .6, CUE.sepLand + .4, 0, .42)),
};
const rate = (k, t) => (SPD[k](t + .02) - SPD[k](t - .02)) / .04;

function state(t) {
  TIME.value = t;
  // olive: open (pit lifted out toward the camera), pit returns, cut closes, shrinks… no: grows to machine-olive size while falling into the hopper
  const pitOut = eo(seg(t, 4.0, 5.6)) * (1 - eio(seg(t, 10.9, 11.7)));
  pitG.position.set(OCEN.x + .0045 * pitOut, OCEN.y + .002 * pitOut, .016 * pitOut); pitG.rotation.set(0, 0, -.12 * pitOut);
  CUTS.pit.set(.016 * pitOut + (t > 11.7 ? 1e4 : 0));
  CUTS.olive.set(t < 11.7 ? 0 : .03 * eio(seg(t, 11.7, 12.4)) + (t > 12.4 ? 1e4 : 0));
  const fk = eio(seg(t, CUE.fall, CUE.fall + 2.3));
  const sc = 1 + (RO / R0 - 1) * ss(seg(t, CUE.fall, CUE.fall + 2.0));
  const op = V3(OCEN.x + (-1.0 - OCEN.x) * fk, OCEN.y + (Y.wash + 1.75 - OCEN.y) * fk, 0);
  olive.position.copy(op); olive.scale.setScalar(sc); olive.rotation.set(0, (t - 7) * .1 * (t > 7 ? 1 : 0), fk * 1.4);
  pitG.position.add(olive.position.clone().sub(OCEN)); pitG.scale.setScalar(sc);
  olive.visible = pitG.visible = t < CUE.fall + 2.4;
  oliveFloor.visible = t < 16;
  // wash
  CUTS.wash.set(.9 - .95 * eio(seg(t, 14.6, 15.6)));
  washFan.rotation.y = TAU * SPD.fan(t);
  for (let i = 0; i < 60; i++) { const yy = 1.25 + .55 * h3(i, 2, 2), a = i * 2.4, rr = Math.sqrt(h3(i, 1, 1)) * (.1 + (yy - 1.15) * .6); setI(washPile, i, -1.0 + Math.cos(a) * rr, Y.wash + yy, Math.sin(a) * rr, t > 12 ? 1 : 0, h3(i, 5, 5) * 6, h3(i, 6, 6) * 6, h3(i, 7, 7) * 6); }
  for (let i = 0; i < 18; i++) { const on = t > 14 && t < 31; setI(washBob, i, 1.0 + .7 * h3(i, 20, 1), Y.wash + .57 + .01 * Math.sin(t * 3 + i), (h3(i, 30, 1) - .5) * .5, on ? 1 : 0, t * .3 + i, i, 0); }
  for (let i = 0; i < 18; i++) {
    const L = 1.9, u = ((i / 18 + (t - CUE.fan) * .7 / L) % 1 + 1) % 1, on = t > CUE.fan && t < 22 && u < (t - CUE.fan) * .7 / L;
    setI(leaves, i, -.12 + (h3(i, 3, 1) - .5) * .18, Y.wash + 1.25 + u * L, (h3(i, 4, 1) - .5) * .18, on ? 1 : 0, t * 4 + i, t * 3 + i * 2, t * 5);
  }
  for (const m of [washPile, washBob, leaves]) m.instanceMatrix.needsUpdate = true;
  // crusher: front plate swings out on the shaft axis, then the grid and the rotor follow; they land; the cover stays open
  const cov = eio(seg(t, CUE.crushCut + .3, CUE.crushCut + 1.3));
  const ex = eio(seg(t, CUE.crushExplode, CUE.crushExplode + 1.0)) * (1 - ei(seg(t, CUE.crushLand - .9, CUE.crushLand)));
  crL.front.position.z = .03 + 2.3 * cov; crL.grid.position.z = .8 * ex; crL.rotor.position.z = 1.6 * ex;
  crL.rotor.rotation.z = -TAU * SPD.hammer(t);
  for (let i = 0; i < 40; i++) { const a = i * TAU / 40 + h3(i, 1, 9) * .2, r = .5 + .06 * h3(i, 4, 9), on = t > CUE.crushCut + 1 && !(t > CUE.crushExplode && t < CUE.crushLand); setI(crushBits, i, r * Math.cos(a), r * Math.sin(a), (h3(i, 8, 9) - .5) * .4, on ? .7 + .5 * h3(i, 2, 9) : 0, i, i * 2, 0); }
  crushBits.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < 20; i++) { const yy = 1.7 + .3 * h3(i, 70, 1), a = i * 2.3, rr = (.05 + .17 * h3(i, 60, 1)) * (yy - 1.5) / .5; setI(crushHopper, i, Math.cos(a) * rr, Y.crush + yy, Math.sin(a) * rr, t > 16.5 ? 1 : 0, i, i * 3, i); }
  crushHopper.instanceMatrix.needsUpdate = true;
  crushPile.scale.set(1, .2 + .8 * ss(seg(t, CUE.paste, CUE.paste + 5)), 1);
  // malaxer
  CUTS.malax.set(1.0 - 1.05 * eio(seg(t, CUE.malaxCut, CUE.malaxCut + .8)));
  CUTS.helix.set(t < 35.4 ? 1e4 : .5 - .5 * eio(seg(t, 35.4, 36.4)));
  helixG.rotation.x = TAU * SPD.helix(t);
  for (let i = 0; i < DROPS.length; i++) {
    const d = DROPS[i], k = eio(seg(t, CUE.merge + .9 + d.c * .55, CUE.merge + 2.9 + d.c * .55));
    const x = d.x + (d.cx - d.x) * k, y = d.y + (d.cy - d.y) * k, last = d.j === 0, vol = DROPS.filter(e => e.c === d.c).reduce((s, e) => s + e.r ** 3, 0);
    const r = last ? d.r + (Math.cbrt(vol) - d.r) * ss(seg(k, .85, 1)) : d.r * (1 - ss(seg(k, .9, 1)));
    const show = t > 33 && t < 43; setI(dropMesh, i, x, y, .0, show ? r : 0);
  }
  dropMesh.instanceMatrix.needsUpdate = true;
  // decanter
  CUTS.dec.set(1.2 - 1.25 * eio(seg(t, 43.0, 44.0)));
  const dx = eio(seg(t, CUE.decExplode, CUE.decExplode + 1.2)) * (1 - ei(seg(t, CUE.decLand - 1.0, CUE.decLand)));
  const dx2 = eio(seg(t, CUE.decExplode + .25, CUE.decExplode + 1.45)) * (1 - ei(seg(t, CUE.scrollLand - .7, CUE.scrollLand)));
  decL.casing.position.y = 1.35 * dx; decL.scroll.position.z = 1.15 * dx2;
  CUTS.scroll.set(t < 43 ? 1e4 : decL.scroll.position.z + (1.2 - 1.2 * eio(seg(t, 43.0, 44.0))));
  decL.bowl.rotation.x = TAU * SPD.bowl(t); decL.scroll.rotation.x = TAU * SPD.bowl(t) * 1.04;
  const F = front('dec'); F.O.value.set(-1.36, Y.dec + DAX, 0); F.R.value = t < CUE.decSeparate ? -1 : 3.2 * eo(seg(t, CUE.decSeparate, CUE.decSeparate + 2.6)) + .05;
  for (let i = 0; i < 16; i++) { const L = .9, u = ((i / 16 + (t - 46.5) * .5 / L) % 1 + 1) % 1, on = t > 46.5 && t < 57.5 && u < (t - 46.5) * .5 / L;
    setI(decPom, i, 1.44 + u * .4, Y.dec + DAX - u * u * .75, (h3(i, 1, 4) - .5) * .1, on ? 1 : 0, i + t, i, 0); }
  decPom.instanceMatrix.needsUpdate = true;
  // separator
  CUTS.sep.set(1.0 - 1.05 * eio(seg(t, CUE.sepCut, CUE.sepCut + .8)));
  const cv = eio(seg(t, CUE.sepWave - .6, CUE.sepWave + .4)) * (1 - ei(seg(t, CUE.sepLand - .5, CUE.sepLand + .2)));
  sepL.cover.position.y = .95 * cv;
  sepL.discs.forEach((m, i) => { const w = eio(seg(t, CUE.sepWave + i * .07, CUE.sepWave + i * .07 + .7)) * (1 - ei(seg(t, CUE.sepLand - .9 + (SPn - i) * .03, CUE.sepLand - .3 + (SPn - i) * .03))); m.position.y = .03 * i * w; });
  sepL.stack.rotation.y = sepL.bowl.rotation.y = TAU * SPD.sep(t);
  // tank, bottle
  CUTS.tank.set(1.0 - 1.05 * eio(seg(t, 68.0, 68.8)));
  CUTS.bot.set(t < 70 ? 1e4 : 0);
  TK.fill.scale.y = .25 + .9 * ss(seg(t, 66.5, 71.5));
  TK.bfill.scale.y = .002 + .133 * ss(seg(t, CUE.bottle, 75.0));
  // flows
  for (const s of STREAMS) s.flow.value.set((t - s.t0) * s.v / s.L, (t - s.t1) * s.v / s.L);
  for (const f of FLOWS) {
    for (let i = 0; i < f.m.count; i++) {
      if (i >= f.n) { setI(f.m, i, 0, -999, 0, 0); continue; }
      const u = ((i / f.n + t * f.v / f.p.len) % 1 + 1) % 1, front_ = (t - f.t0) * f.v / f.p.len, tail = (t - f.t1) * f.v / f.p.len;
      if (!(t >= f.t0 && u <= front_ && u >= tail)) { setI(f.m, i, 0, -999, 0, 0); continue; }
      f.p.at(u, _p); const j = f.jit;
      setI(f.m, i, _p.x + (h3(i, 1, 2) - .5) * 2 * j, _p.y + (h3(i, 2, 2) - .5) * j, _p.z + (h3(i, 3, 2) - .5) * 2 * j, f.s * (.85 + .3 * h3(i, 4, 2)), f.tumble ? t * 2 + i : h3(i, 5, 2) * 6, i, f.tumble ? t * 3 : Math.PI / 2);
    }
    f.m.instanceMatrix.needsUpdate = true;
  }
}

// ───────── camera (monotone cubic keys) + the studio rig that travels with it ─────────
const K = (t, x, y, d, el, az, ox = 0, oy = 0) => ({ t, x, y, z: 0, d, el, az, ox, oy });
const o = -60;
const CAM = [
  K(0, -.0072, OCEN.y + .0065, .04, 3, 4, 0, 0), K(2.3, -.0072, OCEN.y + .0065, .045, 3, 3, 0, 0),
  K(5.6, .002, OCEN.y + .0005, .19, 14, -4, 0, -30), K(7.6, .002, OCEN.y, .2, 16, -12, 0, -30), K(11.4, .002, OCEN.y, .19, 18, 12, 0, -30),
  K(12.8, 0, OCEN.y - .02, .32, 18, 10, 0, -20), K(14.6, -.6, 2.4, 6.5, 14, 6, 0, o), K(16.6, .3, 1.35, 11.6, 14, -8, 0, o), K(19.2, .3, 1.3, 11.2, 16, 10, 0, o),
  K(21.3, .2, Y.crush + .55, 10.2, 12, 22, 0, -170), K(22.6, .2, Y.crush + .55, 10.2, 12, 28, 0, -170), K(24.4, .3, Y.crush + .6, 11.4, 16, 38, 0, -170),
  K(26.0, .3, Y.crush + .55, 11.0, 14, 34, 0, -170), K(27.6, .2, Y.crush + .5, 10.2, 10, 26, 0, -170), K(29.4, .2, Y.crush + .1, 10.4, 10, 22, 0, -120),
  K(31.4, .25, Y.malax - .1, 9.6, 16, -10, 0, o), K(33.6, .25, Y.malax - .15, 8.8, 12, 8, 0, o), K(35.6, .3, Y.malax - .2, 5.0, 6, 3, 0, o),
  K(37.2, .34, Y.malax - .3, 1.9, 1, 0, 0, -120), K(40.8, .34, Y.malax - .3, 1.75, 1, 0, 0, -120),
  K(43.5, .1, Y.dec + .15, 9.8, 10, -14, 0, o), K(45.8, .1, Y.dec + .15, 9.4, 10, 6, 0, o), K(48.6, .2, Y.dec + .6, 11.2, 18, 30, 0, o),
  K(50.4, .1, Y.dec + .5, 10.6, 14, 22, 0, o), K(52.0, -.55, Y.dec + DAX, 3.4, 3, 2, 0, -160), K(54.8, -.45, Y.dec + DAX, 3.1, 3, 0, 0, -160), K(56.4, .2, Y.dec + .15, 9.8, 10, -8, 0, o), K(57.6, .2, Y.dec - .2, 10.0, 10, -8, 0, o),
  K(59.2, 0, Y.sep + .7, 8.6, 12, 14, 0, o), K(61.6, 0, Y.sep + .95, 8.2, 5, 4, 0, o), K(64.6, 0, Y.sep + .95, 8.0, 5, -6, 0, o), K(66.8, 0, Y.sep + .5, 8.6, 12, -8, 0, o),
  K(69.0, -.1, Y.tank + 1.0, 6.4, 12, 8, 0, o), K(71.4, .35, Y.tank + .35, 1.9, 8, 16, -40, -40), K(74.8, .4, Y.tank + .3, 1.6, 7, 10, -40, -40),
  K(76.4, .1, Y.tank + 3.5, 16, 10, -6, 120, 0), K(79.2, .1, -8.5, 52, 10, -14, 260, 0), K(82.5, .1, -8.5, 53.5, 10, -16, 260, 0),
];
const CK = ['x', 'y', 'z', 'd', 'el', 'az', 'ox', 'oy'], TAN = {};
for (const f of CK) { const n = CAM.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((CAM[i + 1][f] - CAM[i][f]) / (CAM[i + 1].t - CAM[i].t));
  for (let i = 1; i < n - 1; i++) { if (d[i - 1] * d[i] <= 0) continue; const h0 = CAM[i].t - CAM[i - 1].t, h1 = CAM[i + 1].t - CAM[i].t; m[i] = 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]); }
  TAN[f] = m; }
// the distance key is interpolated in log space, so the scale change from the olive (cm) to the machines (m) feels even
for (const k of CAM) k.ld = Math.log(k.d);
{ const n = CAM.length, d = [], m = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) d.push((CAM[i + 1].ld - CAM[i].ld) / (CAM[i + 1].t - CAM[i].t));
  for (let i = 1; i < n - 1; i++) { if (d[i - 1] * d[i] <= 0) continue; const h0 = CAM[i].t - CAM[i - 1].t, h1 = CAM[i + 1].t - CAM[i].t; m[i] = 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]); } TAN.ld = m; }
let CAMD = 1;
function camAt(t) {
  let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1].t) i++;
  const a = CAM[i], b = CAM[i + 1], h = b.t - a.t, u = clamp((t - a.t) / h);
  const u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const c = {}; for (const f of [...CK, 'ld']) c[f] = h00 * a[f] + h10 * h * TAN[f][i] + h01 * b[f] + h11 * h * TAN[f][i + 1];
  // during the fall, aim at the olive
  const fallK = ss(seg(t, CUE.fall - .2, CUE.fall + .6)) * (1 - ss(seg(t, CUE.fall + 2.0, CUE.fall + 3.4)));
  const tgt = V3(c.x, c.y, c.z).lerp(olive.position, fallK);
  const d = Math.exp(c.ld), E = deg(c.el), A = deg(c.az); CAMD = d;
  camera.position.set(tgt.x + d * Math.cos(E) * Math.sin(A), tgt.y + d * Math.sin(E), tgt.z + d * Math.cos(E) * Math.cos(A));
  camera.fov = WF(26); camera.lookAt(tgt); camera.near = d * .04; camera.far = d * 10 + 40;
  camera.setViewOffset(W, H, WX(c.ox), WY(c.oy), W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  post.dof.focus = d; post.dof.aper = 24 * d; post.dof.maxCoc = 12;
  if (post.dof.ao) post.dof.ao.updateGtaoMaterial({ radius: .03 * d, thickness: .12 * d, distanceExponent: 1.2, scale: 1.6, distanceFallOff: .6, samples: 16 });
  // the studio rig keeps its relation to the camera
  const S = d * .3;
  key.position.set(tgt.x - 1.6 * S * Math.cos(A - .9), tgt.y + 3.2 * S, tgt.z + 1.6 * S * Math.sin(A + .9) + 1.6 * S * Math.cos(A)); key.target.position.copy(tgt);
  const sc = key.shadow.camera; Object.assign(sc, { left: -2.2 * S, right: 2.2 * S, top: 2.2 * S, bottom: -2.2 * S, near: .05 * S, far: 10 * S }); sc.updateProjectionMatrix(); key.shadow.normalBias = .004 * S;
  rim.width = 2.6 * S; rim.height = .7 * S; rim.position.set(tgt.x + 1.7 * S * Math.sin(A + 2.6), tgt.y + 1.2 * S, tgt.z + 1.7 * S * Math.cos(A + 2.6)); rim.lookAt(tgt);
  top.width = top.height = 3 * S; top.position.set(tgt.x, tgt.y + 3.2 * S, tgt.z); top.lookAt(tgt);
  return tgt;
}

// ───────── time: the film plays on the narration's clock ─────────
// τ (0 … 52.5 s, the edit) → t (0 … 82.5 s, the original animation): a monotone curve through hand-set points, so speed changes are ramps, never jumps.
const TMAP = [[0, .4], [3.0, 3.2], [8.8, 11.0], [11.9, 15.4], [13.3, 18.7], [15.3, 25.3], [16.2, 28.0], [24.3, 39.8], [25.3, 43.9], [35.7, 55.5], [41.2, 65.4], [47.5, 76.8]];
function pchip(P, m0, m1) {
  const n = P.length, h = [], d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = P[i + 1][0] - P[i][0]; d[i] = (P[i + 1][1] - P[i][1]) / h[i]; }
  m[0] = m0 ?? d[0]; m[n - 1] = m1 ?? d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return x => {
    if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1];
    let i = 0; while (x > P[i + 1][0]) i++;
    const u = (x - P[i][0]) / h[i], u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * P[i][1] + (u3 - 2 * u2 + u) * h[i] * m[i] + (-2 * u3 + 3 * u2) * P[i + 1][1] + (u3 - u2) * h[i] * m[i + 1];
  };
}
const T0_OF = pchip(TMAP);
// v1.1: the hammer crusher (t 18.7 → 28.0) plays near its original speed instead of 3× faster. Up to A and from B on, the curve is the v1.0 curve
// itself (after B, shifted by DELTA = two bars), with matching slopes at both joins, so only the frames between A and B are new pictures.
const A = 13.3, B0 = 16.2, DELTA = 5.0, B = B0 + DELTA, dT0 = x => (T0_OF(x + 1e-4) - T0_OF(x - 1e-4)) / 2e-4;
const SLOW = pchip([[A, 18.7], [14.1, 20.0], [16.6, 22.5], [19.4, 25.0], [20.2, 26.25], [B, 28.0]], dT0(A), dT0(B0));
const T_OF = x => x <= A ? T0_OF(x) : x >= B ? T0_OF(x - DELTA) : SLOW(x);
const TAU_OF = t => { let lo = 0, hi = EDIT; for (let i = 0; i < 44; i++) { const mid = (lo + hi) / 2; if (T_OF(mid) < t) lo = mid; else hi = mid; } return (lo + hi) / 2; };

// ───────── text layer: Thin Section (brand.css) — brand line, hook, figure line, specimen labels, one data chip, narration captions ─────────
const STAIN = '#F2B441'; document.documentElement.style.setProperty('--stain', STAIN);
const MARK = `<svg class="mk" viewBox="0 0 132 44" width="66" height="22"><rect x="2" y="2" width="128" height="40" rx="2.5" fill="rgba(241,239,233,.08)" stroke="#F1EFE9" stroke-width="3.6"/><path fill-rule="evenodd" fill="${STAIN}" d="M31.6 22a18.4 12.4 0 1 0 36.8 0a18.4 12.4 0 1 0 -36.8 0zM42 22a8 4.2 0 1 1 16 0a8 4.2 0 1 1 -16 0z"/><rect x="94" y="3.6" width="34.4" height="36.8" fill="#F1EFE9"/><rect x="94" y="3.6" width="5.6" height="36.8" fill="${STAIN}"/></svg>`;
const topScrim = div('', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '250px', background: 'linear-gradient(rgba(11,12,14,.74), rgba(11,12,14,.5) 140px, rgba(11,12,14,0))' });   // keeps the brand and figure lines readable over any picture
const scrim = div('', '', { position: 'absolute', left: 0, top: 0, width: '1300px', height: '1080px', background: 'linear-gradient(90deg, rgba(11,12,14,.68), rgba(11,12,14,.42) 58%, rgba(11,12,14,0))' });
const brandEl = div('brand', `${MARK}<span class="wm"><i>Thin</i><b>Section</b></span><span class="no">Field to table · 1/3</span>`);
const hookEl = div('hook', HOOK);
const KICKS = [[3.0, 12.4, '01', 'Inside the olive · life size'], [12.6, 20, '02', 'Leaf fan and washer'], [20, 30, '03', 'Hammer crusher'], [30, 41.2, '04', 'Malaxer'],
  [43.6, 57.5, '05', 'Decanter · horizontal centrifuge'], [57.5, 67.5, '06', 'Vertical separator'], [67.5, 75.4, '07', 'Tank and bottle']]
  .map(([a, b, n, h]) => ({ a, b, d: div('fig', `<b>Fig. ${n}</b>&nbsp;&nbsp;${h}`) }));
const wp = (g, x, y, z = 0) => g.localToWorld(new THREE.Vector3(x, y, z));
const GRID_AT = (Q.get('ga') || '.35,.5,-.25').split(',').map(Number), GRID_PIN = (Q.get('gp') || '1000,350').split(',').map(Number);   // tuned on stills
const LAB = [
  { id: 'skin', i: '01', name: 'Skin', sub: '1–3% of the fruit', on: 6.9, out: 11.1, at: () => wp(olive, -.0095, .0085, .0002), pin: [330, 440] },
  { id: 'pulp', i: '02', name: 'Flesh', sub: 'holds the oil', on: 7.3, out: 11.1, at: () => wp(olive, -.0052, -.0072, .0002), pin: [252, 1092] },
  { id: 'pit', i: '03', name: 'Stone', sub: '2–4% of the oil', on: 7.7, out: 11.1, at: () => pitG.localToWorld(V3(.0012, .0015, .0001)), pin: [1000, 440] },
  { id: 'blow', i: '01', name: 'Fan', sub: 'pulls leaves away', on: 15.2, out: 20.2, at: () => wp(wash, -.12, 2.2), pin: [330, 560] },
  { id: 'washer', i: '02', name: 'Washer', sub: 'water takes the soil off', on: 16.4, out: 20.2, at: () => wp(wash, 1.6, .55), pin: [1000, 930] },
  { id: 'hammer', plate: 1, i: '01', name: 'Hammers', sub: 'strike the olives', on: 20.9, out: 28.6, at: () => crL.rotor.localToWorld(V3(0, 0, .2)).add(V3(.3, .35, 0)), pin: [306, 900] },
  { id: 'grid', i: '02', name: 'Grid', sub: 'fixed, perforated', on: CUE.crushExplode + .65, out: 25.4, at: () => crL.grid.localToWorld(V3(GRID_AT[0], GRID_AT[1], GRID_AT[2])), pin: GRID_PIN },
  { id: 'paste', plate: 1, i: '03', name: 'Paste', sub: 'the olives, crushed', on: 26.0, out: 30.0, at: () => V3(.15, Y.crush - 1.05, .1), pin: [1000, 1150] },
  { id: 'malax', i: '01', name: 'Screw', sub: 'turns the paste slowly', on: 31.6, out: 36.4, at: () => wp(malax, -.15, .3, -.2), pin: [1000, 350] },
  { id: 'heat', plate: 1, i: '02', name: 'Warm jacket', sub: 'water in a double wall', on: 32.4, out: 36.4, at: () => wp(malax, .4, -.56, 0), pin: [1000, 1180] },
  { id: 'scroll', i: '01', name: 'Scroll', sub: 'pushes the solids out', on: CUE.decExplode - .1, out: 50.7, at: () => wp(dec, .25, DAX + .3, decL.scroll.position.z + .12), pin: [1000, 350] },
  { id: 'pom', i: '01', name: 'Pomace', sub: 'heavy: at the wall', on: 51.6, out: 55.3, at: () => wp(dec, -.8, DAX + .356), pin: [430, 350] },
  { id: 'wat', i: '02', name: 'Water', sub: 'in between', on: 51.8, out: 55.3, at: () => wp(dec, -.5, DAX + .275), pin: [700, 350] },
  { id: 'oil', i: '03', name: 'Oil', sub: 'light: at the centre', on: 52.0, out: 55.3, at: () => wp(dec, -.2, DAX + .18), pin: [1000, 350] },
  { id: 'disc', plate: 1, i: '01', name: 'Disc stack', sub: 'parts the water from the oil', on: CUE.sepWave + 1.0, out: 65.2, at: () => wp(sep, .28, SPy + .3, .1), pin: [1000, 350] },
  { id: 'tank', i: '01', name: 'Tank', sub: '24–48 hours of rest', on: 68.7, out: 72.6, at: () => wp(tank, -.25, 1.3, 0), pin: [1000, 350] },
  { id: 'bottle', i: '02', name: 'Bottle', sub: 'dark glass', on: 72.0, out: 75.0, at: () => wp(tank, .565, .27, 0), pin: [600, 1150] },
].map(l => {
  const box = div('lab r' + (l.plate ? ' p' : ''), `<span class="i">${l.i}</span><div class="n">${l.name}</div>${l.sub ? `<div class="s">${l.sub}</div>` : ''}`);
  const NS = 'http://www.w3.org/2000/svg', ln = document.createElementNS(NS, 'line'), c1 = document.createElementNS(NS, 'circle'), c2 = document.createElementNS(NS, 'circle');
  ln.setAttribute('stroke', 'rgba(241,239,233,.72)'); ln.setAttribute('stroke-width', '1.6');
  c1.setAttribute('r', 5); c1.setAttribute('fill', '#f1efe9'); c2.setAttribute('fill', 'none'); c2.setAttribute('stroke', STAIN); c2.setAttribute('stroke-width', '1.8');
  svg.append(ln, c1, c2); return { ...l, box, ln, c1, c2 };
});
const TAGS = [{ h: '<b>27 °C</b> max', on: 31.6, out: 39.6 }, { h: '<b>3,000–3,500</b> rpm', on: 45.0, out: 55.3 }, { h: '<b>≈ 6,000</b> rpm', on: 59.6, out: 65.0 }]
  .map(g => ({ ...g, d: div('chip', g.h, { left: 'auto', right: '96px', top: '58px' }) }));
const capEl = div('cap', '');
const cover = div('', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', background: '#0B0C0E', opacity: 0 });
function overlay(t, tau) {
  const hk = 1 - ss(seg(tau, 2.7, 3.05)); hookEl.style.opacity = hk; scrim.style.opacity = hk;
  for (const k of KICKS) k.d.style.opacity = ss(seg(t, k.a + .1, k.a + .5)) * (1 - ss(seg(t, k.b - .4, k.b)));
  for (const l of LAB) {
    const vis = t >= l.on && t < l.out + .35;
    if (!vis) { l.box.style.opacity = 0; for (const e of [l.ln, l.c1, l.c2]) e.setAttribute('opacity', 0); continue; }
    const [ax, ay] = proj(l.at()), grow = eo(seg(t, l.on, l.on + .38)), txt = ss(seg(t, l.on + .18, l.on + .5)), gone = 1 - ss(seg(t, l.out, l.out + .35));
    const [px, py] = WP(l.pin);
    l.box.style.right = (W - px) + 'px'; l.box.style.top = (py + 10 * (1 - txt)) + 'px'; l.box.style.opacity = txt * gone;
    const r = l.box.getBoundingClientRect(), ex = clamp(ax, r.left - 16, r.right + 16), ey = clamp(ay, r.top - 12, r.bottom + 12);
    l.ln.setAttribute('x1', ax); l.ln.setAttribute('y1', ay); l.ln.setAttribute('x2', ax + (ex - ax) * grow); l.ln.setAttribute('y2', ay + (ey - ay) * grow);
    l.c1.setAttribute('cx', ax); l.c1.setAttribute('cy', ay); l.c2.setAttribute('cx', ax); l.c2.setAttribute('cy', ay); l.c2.setAttribute('r', 5 + 6.5 * grow);
    for (const e of [l.ln, l.c1, l.c2]) e.setAttribute('opacity', gone);
  }
  for (const g of TAGS) g.d.style.opacity = ss(seg(t, g.on, g.on + .3)) * (1 - ss(seg(t, g.out, g.out + .3)));
  const c = CAPS.find(c => tau >= c.t0 && tau < c.t1);
  if (c) capEl.innerHTML = `<span>${c.html}</span>`;
  capEl.style.opacity = c ? ss(seg(tau, c.t0, c.t0 + .1)) * (1 - ss(seg(tau, c.t1 - .1, c.t1))) : 0;
  cover.style.opacity = ss(seg(tau, EDIT - .32, EDIT - .04));          // dip to the stage colour before the end card
}

function frame(tau) { WT = tau; const t = T_OF(tau); state(t); camAt(t); scene.updateMatrixWorld(true); post.composer.render(); overlay(t, tau); }
const S0 = +(Q.get('s0') || 0), S1 = +(Q.get('s1') || EDIT);          // ?s0=&s1= renders a slice of the edit (used to re-render one passage)
window.DUR = S1 - S0;
window.render = u => frame(S0 + u);
window.TMAP = { T_OF, TAU_OF };

// ───────── sound and cue events (same vocabulary as the colour version's mixer) ─────────
{
  const ev = [], at = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
  at(CUE.drop, 'pulse'); for (let k = 1; k < 4; k++) at(CUE.drop + k * BEAT * 2, 'pulse', { v: .7 });
  at(CUE.pull, 'whoosh', { d: 2.6 }); at(4.0, 'slide', { v: .4 });
  at(11.7, 'cut', { v: .5 }); at(CUE.fall, 'whoosh', { d: 2.2, v: .7 }); at(CUE.fall + 2.3, 'plop', { pan: -.3 });
  at(CUE.fan - .5, 'fan', { t1: 21.0 }); at(14.6, 'cut', { v: .5 }); at(15.2, 'water', { t1: 21.0, pan: .4 });
  for (let t = 13.4; t < 21; t += .31) at(t, 'roll', { v: .45 + .3 * h3(t, 1, 1), pan: -.1 });
  at(CUE.crushCut + .3, 'lift', { v: .6 }); at(CUE.crushExplode, 'lift'); at(CUE.crushLand - .05, 'land'); at(CUE.crushLand + .15, 'land', { v: .6 });
  { let last = Math.floor(SPD.hammer(20) * 4); for (let t = 20; t < 31; t += .002) { const f = Math.floor(SPD.hammer(t) * 4); if (f !== last) { last = f; at(t, 'hammer', { v: clamp(rate('hammer', t) / .6) }); } } }
  at(CUE.paste, 'squelch', { t1: 30.5 });
  at(CUE.malaxCut, 'cut'); at(31, 'slosh', { t1: 41.3 }); at(CUE.heat, 'ding', { v: .5 });
  for (let c = 0; c < 4; c++) at(CUE.merge + 2.75 + c * .55, 'plop', { v: .8, pan: 0 });
  at(43.0, 'cut', { v: .8 });
  at(CUE.decStart, 'spinup'); at(CUE.decSeparate, 'swell'); at(CUE.decExplode, 'lift'); at(CUE.decExplode + .25, 'slide');
  at(CUE.decSlow, 'slow'); at(CUE.decOil, 'oil'); at(CUE.scrollLand - .02, 'land', { v: .8 }); at(CUE.decLand - .02, 'land'); at(CUE.decLand + .05, 'land', { v: .7 });
  at(CUE.sepCut, 'cut'); at(CUE.sepWave - .6, 'lift', { v: .7 });
  for (let i = 0; i < SPn; i++) at(CUE.sepWave + i * .07 + .1, 'tick', { k: i });
  for (let i = 0; i < SPn; i++) at(CUE.sepLand - .9 + (SPn - i) * .03 + .6, 'tick', { k: i, v: .6 });
  at(CUE.sepLand + .2, 'land', { v: .7 });
  at(67.9, 'cut', { v: .6 }); at(CUE.bottle - .4, 'pour', { t1: 75.2 }); at(75.1, 'glass');
  at(CUE.rise, 'whoosh', { d: 3.2, v: .8 }); at(CUE.title, 'title');
  for (const l of LAB) at(l.on, 'label', { id: l.id });
  const curve = (name, fn) => { const v = []; for (let t = 0; t < FULL; t += .02) v.push(+fn(t).toFixed(4)); ev.push({ t: 0, type: 'curve', name, dt: .02, v }); };
  curve('bowl', t => rate('bowl', t)); curve('sep', t => rate('sep', t)); curve('hammer', t => rate('hammer', t)); curve('fan', t => rate('fan', t));
  // onto the edit's clock: every time becomes τ; what falls outside the edit is dropped; the rate curves are resampled along τ
  const T0 = T_OF(0), T1 = T_OF(EDIT), out = [];
  for (const e of ev) {
    if (e.type === 'curve') continue;
    if (e.t < T0 - .01 || e.t > T1) continue;
    const o = { ...e, t: +TAU_OF(e.t).toFixed(3), ft: e.t }; if (e.t1 != null) o.t1 = +TAU_OF(Math.min(e.t1, T1)).toFixed(3);
    if (o.type === 'label' && !LAB.some(l => l.id === o.id)) continue;
    out.push(o);
  }
  for (const name of ['bowl', 'sep', 'hammer', 'fan']) { const v = []; for (let x = 0; x < EDIT; x += .02) v.push(+rate(name, T_OF(x)).toFixed(4)); out.push({ t: 0, type: 'curve', name, dt: .02, v }); }
  { const tau = [], tt = []; for (let x = 0; x <= EDIT + 1e-6; x += .05) { tau.push(+x.toFixed(2)); tt.push(+T_OF(x).toFixed(3)); } out.push({ t: 0, type: 'tmap', tau, ft: tt }); }
  for (const c of CUES) out.push({ t: c.t0, type: 'sub', t1: c.t1, text: c.text });
  out.sort((a, b) => a.t - b.t); window.EV = out;
}
Promise.all(['600 100px "Newsreader"', '280 34px "Newsreader"', 'italic 500 100px "Newsreader"', '580 54px "Newsreader"', '600 50px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f))).then(() => { frame(0); window.READY = true; });
