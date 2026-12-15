// Thin Section No. 001 — Where does an olive keep its oil? The photoreal olive-mill film, re-timed on the English narration (47.5 s; the end card is a separate scene).
// Matter changes form at each step: whole olives → crushed paste → liquid layers → a continuous stream of oil.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from '/core/three/post.js';
import { EDIT, HOOK, CAPS, CUES } from './ch2_narration.js';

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
  m.userData.U = U; return m;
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


// ═════════════════════════ No. 002 · WHERE DOES CHOCOLATE GET ITS TASTE? ═════════════════════════
// (the toolkit above is No. 001's; from here on everything is this film's)
function lights(tgt, S, az = 0) {            // the studio around a subject of size S (m)
  const A = deg(az);
  key.position.set(tgt.x - 1.6 * S * Math.cos(A - .9), tgt.y + 3.2 * S, tgt.z + 1.6 * S * Math.sin(A + .9) + 1.6 * S); key.target.position.copy(tgt);
  const sc = key.shadow.camera; Object.assign(sc, { left: -2 * S, right: 2 * S, top: 2 * S, bottom: -2 * S, near: .1 * S, far: 9 * S }); sc.updateProjectionMatrix(); key.shadow.normalBias = .004 * S;
  rim.width = 2.6 * S; rim.height = .7 * S; rim.position.set(tgt.x + 1.7 * S * Math.sin(A + 2.6), tgt.y + 1.2 * S, tgt.z + 1.7 * S * Math.cos(A + 2.6)); rim.lookAt(tgt);
  top.width = top.height = 3 * S; top.position.set(tgt.x, tgt.y + 3.2 * S, tgt.z); top.lookAt(tgt);
}

// ── 1 · the cacao pod, life size (20 cm long, 9 cm across), cut lengthwise; the cut faces the camera
const POD = { L: .20, R: .045, y: .122 }, H2 = POD.L / 2;
const pod = grp(scene, [0, POD.y, 0]); pod.rotation.z = deg(-7);
const pod2 = grp(scene, [-.085, .047, -.17]);
cutPlane('pod', 0);
const prof = s => POD.R * Math.pow(Math.sin(Math.PI * Math.pow(clamp(s), .86)), .48) * (1 - .1 * s);      // s: 0 at the stem, 1 at the tip
const ridge = (th, y) => 1 + .06 * Math.cos(5 * (th + .3 * y / H2)) + .026 * Math.cos(10 * (th + .3 * y / H2) + .6);   // ten furrows, five of them deep, twisting a little
const wart = (x, y, z) => (noise3(x * 110, y * 110, z * 110) - .5) + .7 * (noise3(x * 42 + 7, y * 42, z * 42) - .5);
function podShell(d0, d1, mat, w0 = 0, w1 = 0, parent = pod) {     // a closed shell between two depths under the pod's surface (m); w0, w1: how much the skin's bumps show at each depth
  const N = 140, a = [], b = [], solid = d1 > .04;
  const pt = (s, d) => [Math.max(0, prof(s) - d), H2 * (1 - 2 * s) * (1 - d / H2)];
  for (let i = 0; i <= N; i++) a.push(pt(i / N, d0));
  for (let i = N; i >= 0; i--) b.push(pt(i / N, d1));
  const g = lathe(solid ? a : [...a, ...b], 260), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), th = Math.atan2(z, x);
    const ra = prof((1 - y / (H2 * (1 - d0 / H2))) / 2) - d0, rb = prof((1 - y / (H2 * (1 - d1 / H2))) / 2) - d1;
    const w = solid || Math.abs(r - ra) < Math.abs(r - rb) ? w0 : w1, k = ridge(th, y) * (1 + w * wart(x, y, z));
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals(); return mesh(g, mat, parent);
}
const SKIN = { color: '#c98a1c', rough: .5, cc: .3, ccr: .35 };
podShell(0, .0013, phys({ ...SKIN, cut: 'pod', mode: 4, cap: '#b07a22', capR: .6 }), .03, .03);                                   // the skin
podShell(.0016, .0125, phys({ color: '#e7dcae', rough: .7, cut: 'pod', mode: 4, cap: '#f6edc8', capR: .78 }), .03, 0);              // the husk
podShell(.0128, .0148, phys({ color: '#f3efe6', rough: .28, cc: .9, ccr: .15, cut: 'pod', mode: 4, cap: '#f5f2ea', capR: .3 }));   // the wet white lining
mesh(cylY(.0034, -.078, .083, 20), phys({ color: '#ece2c4', rough: .6, cut: 'pod', mode: 4, cap: '#f7f0da', capR: .6 }), pod);       // the placenta the beans hang on
podShell(0, 1, phys({ ...SKIN, color: '#b9741d' }), .03, 0, pod2); pod2.rotation.set(.2, .5, Math.PI / 2 - .12);                     // a whole pod, lying behind
// the beans: 5 rows around the axis, each bean in its coat of white pulp; the purple inside shows where the cut passes
const BEAN = { a: .0122, b: .0070, c: .0043, coat: .0017 };
const ell = (ra, rb, n = 28) => { const p = []; for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + Math.PI * i / n; p.push([Math.cos(t) * rb, Math.sin(t) * ra]); } return p; };
const flatZ = (g, k) => { g.scale(1, 1, k); g.computeVertexNormals(); return g; };
const KZ = (BEAN.c + BEAN.coat) / (BEAN.b + BEAN.coat);
const coatG = flatZ(lathe([...ell(BEAN.a + BEAN.coat, BEAN.b + BEAN.coat), ...ell(BEAN.a, BEAN.b).reverse()], 40), KZ);
const kernG = flatZ(lathe(ell(BEAN.a * .985, BEAN.b * .985), 40), KZ);
const NB = 50;
const beanCoat = new THREE.InstancedMesh(coatG, phys({ color: '#f1ede2', rough: .22, cc: 1, ccr: .12, cut: 'pod', mode: 4, cap: '#f6f3ea', capR: .28 }), NB);
const beanKern = new THREE.InstancedMesh(kernG, phys({ color: '#7b4f78', rough: .5, cut: 'pod', mode: 4, cap: '#b47aab', capR: .45 }), NB);
for (const m of [beanCoat, beanKern]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; pod.add(m); }
{
  const X = new THREE.Vector3(), Yv = new THREE.Vector3(), Z = new THREE.Vector3(), B = new THREE.Matrix4(); let n = 0;
  for (let k = 0; k < 5; k++) for (let j = 0; j < 10; j++) {
    const y = .074 - j * .0152 + .003 * (h3(k, j, 1) - .5), th = deg(18 + 72 * k) + .3 * y / H2 + .08 * (h3(k, j, 2) - .5);
    const rc = prof((1 - y / H2) / 2) * ridge(th, y) - .0148, sc = clamp(rc / .027, 0, 1) * (.94 + .1 * h3(k, j, 3));
    if (rc < .013) { setI(beanCoat, n, 0, 0, 0, 0); setI(beanKern, n, 0, 0, 0, 0); n++; continue; }
    const tilt = deg(34 + 10 * (h3(k, j, 4) - .5)), er = V3(Math.cos(th), 0, Math.sin(th)), up = V3(0, 1, 0);
    Yv.copy(er).multiplyScalar(Math.cos(tilt)).addScaledVector(up, Math.sin(tilt)); Z.copy(er).multiplyScalar(-Math.sin(tilt)).addScaledVector(up, Math.cos(tilt)); X.crossVectors(Yv, Z);
    const rho = .0045 + (BEAN.a + BEAN.coat) * sc * Math.cos(tilt);
    _m.compose(_p.set(rho * Math.cos(th), y, rho * Math.sin(th)), _q.setFromRotationMatrix(B.makeBasis(X, Yv, Z)), _s.set(sc, sc, sc));
    beanCoat.setMatrixAt(n, _m); beanKern.setMatrixAt(n, _m); n++;
  }
  beanCoat.instanceMatrix.needsUpdate = beanKern.instanceMatrix.needsUpdate = true;
}
floorAt(0, 0, 1.6);


// one fresh bean, lifted out of the pod and cut on its own plane (the specimen for "Fresh, they are bitter")
cutPlane('bean', 1e4);
const spec = grp(scene, [0, POD.y, 0]);
mesh(coatG, phys({ color: '#f1ede2', rough: .22, cc: 1, ccr: .12, cut: 'bean', mode: 4, cap: '#f6f3ea', capR: .28 }), spec);
mesh(kernG, phys({ color: '#8a5a86', rough: .5, cut: 'bean', mode: 4, cap: '#d29bc9', capR: .45 }), spec);

// ───────── shared bits for the machines ─────────
const YS = { fb: -5, dry: -10, ro: -15, wn: -20, gr: -25, cn: -30, tp: -35 };
const WOODS = ['#8b6338', '#7a5630', '#96693c', '#84603a', '#70502c'];
const wood = (i, cut) => phys({ color: WOODS[i % 5], rough: .8, cut, mode: 0, cap: '#b08a58', capR: .85 });
const steel = cut => phys({ ...MAT.steel(), cut }), dark = cut => phys({ ...MAT.frame(), cut }), sdark = cut => phys({ ...MAT.steelDark(), cut });
const base = () => phys({ color: '#232527', rough: .92 });               // floor plates and stands: matt, so the top light does not burn them white
const MB = 2.1;                                                    // beans in the machines are drawn at about twice life size so they read
const mbG = flatZ(lathe(ell(BEAN.a * MB, BEAN.b * MB, 20), 24), BEAN.c / BEAN.b);
const inst = (g, o, n, parent) => { const m = new THREE.InstancedMesh(g, o.isMaterial ? o : phys(o), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; };
const C = h => new THREE.Color(h), lerp = (a, b, k) => a + (b - a) * k;
const tint = (m, a, b, k, ca, cb) => { m.color.lerpColors(C(a), C(b), clamp(k)); if (ca) m.userData.U.uCap.value.lerpColors(C(ca), C(cb), clamp(k)); };
for (const k in YS) floorAt(YS[k], 0, 9);
const CHOC = { color: '#3a1f10', rough: .16, cc: 1, ccr: .06 };

// ── 2 · the fermentation box: a slatted wooden crate, the wet beans heaped inside under banana leaves; the front is cut away
const fb = grp(scene, [0, YS.fb, 0]); cutPlane('fb', 1e4);
const FB = { W: 1.3, H: .6, D: .86, y0: .42, cz: .16 };
{
  const { W: w, H: h, D: d, y0 } = FB, th = .035;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(box(.075, y0 + h + .04, .075, sx * (w / 2 + .01), (y0 + h + .04) / 2, sz * (d / 2 + .01)), wood(4, sz > 0 ? 'fb' : undefined), fb);
  for (let i = 0; i < 9; i++) mesh(box(.128, th, d, -w / 2 + .074 + i * .144, y0, 0), wood(i, 'fb'), fb);                 // slats with gaps: the sweatings drain through
  for (let j = 0; j < 4; j++) {
    const y = y0 + .085 + j * .15;
    mesh(box(w, .138, th, 0, y, -d / 2), wood(j + 1), fb); mesh(box(w, .138, th, 0, y, d / 2), wood(j + 2, 'fb'), fb);
    mesh(box(th, .138, d, -w / 2, y, 0), wood(j, 'fb'), fb); mesh(box(th, .138, d, w / 2, y, 0), wood(j + 3, 'fb'), fb);
  }
  mesh(box(w + .3, .02, d + .2, 0, .12, 0), base(), fb); for (const s of [-1, 1]) mesh(box(w + .3, .07, .02, 0, .155, s * (d / 2 + .1)), base(), fb);   // the tray that catches the sweatings
}
const fbPulpM = phys({ color: '#efe9da', rough: .32, cc: .8, ccr: .22, cut: 'fb', mode: 4, cap: '#f1ebdc', capR: .38 });
const fbMass = mesh(displace(new THREE.BoxGeometry(FB.W - .1, .46, FB.D - .1, 36, 10, 24), .016, 7, 3), fbPulpM, fb, [0, FB.y0 + .25, 0]);
const fbCoatM = phys({ color: '#f1ede2', rough: .25, cc: 1, ccr: .12, cut: 'fb', mode: 4, cap: '#f6f3ea', capR: .3 });
const fbKernM = phys({ color: '#7b4f78', rough: .5, cut: 'fb', mode: 4, cap: '#b47aab', capR: .45 });
const NF = 171, fbCoat = inst(coatG, fbCoatM, NF + 90, fb), fbKern = inst(kernG, fbKernM, NF + 90, fb);
{
  let n = 0;                                   // a wall of beans right at the cut, so the section shows them
  for (let j = 0; j < 9; j++) for (let i = 0; i < 19 && n < NF; i++, n++) {
    const x = -FB.W / 2 + .1 + i * .061 + .02 * (h3(i, j, 1) - .5) + (j % 2) * .03, y = FB.y0 + .055 + j * .05 + .014 * (h3(i, j, 2) - .5), z = FB.cz + .012 * (h3(i, j, 3) - .5);
    for (const m of [fbCoat, fbKern]) setI(m, n, x, y, z, MB, 1.2 * (h3(i, j, 4) - .5), 1.2 * (h3(i, j, 5) - .5), TAU * h3(i, j, 6));
  }
  for (; n < NF; n++) for (const m of [fbCoat, fbKern]) setI(m, n, 0, 0, 0, 0);
  for (let i = 0; i < 90; i++, n++) {          // and the top of the heap
    const x = (h3(i, 1, 7) - .5) * (FB.W - .2), z = (h3(i, 2, 7) - .5) * (FB.D - .2), y = FB.y0 + .5 + .03 * h3(i, 3, 7);
    for (const m of [fbCoat, fbKern]) setI(m, n, x, y, z, MB, Math.PI / 2 + .5 * (h3(i, 4, 7) - .5), 0, TAU * h3(i, 5, 7));
  }
}
const leafG = (() => {
  const g = new THREE.PlaneGeometry(1.25, .42, 24, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = x / .625, w = Math.sqrt(Math.max(0, 1 - u * u)); p.setXYZ(i, x, y * (.25 + .75 * w), .03 * Math.cos(y * 7) - .03 * u * u + .006 * Math.sin(x * 22 + y * 9)); }
  g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g;
})();
const leafM = phys({ color: '#2f5a26', rough: .6, cc: .15, ccr: .4 });
[[-.25, 0, .2], [.3, .1, -.5], [.02, -.2, 2.3]].forEach(([x, z, r], i) => mesh(leafG, leafM, fb, [x, FB.y0 + .585 + .014 * i, z], [0, r, 0]));
const fbDrip = inst(new THREE.SphereGeometry(.013, 10, 8), { color: '#e9e2cf', rough: .1, cc: 1 }, 10, fb);
const fbGlow = new THREE.PointLight('#ffc48a', 0, 2.4, 1.6); fbGlow.position.set(0, FB.y0 + .3, FB.cz + .4); fb.add(fbGlow);

// ── 3 · drying in the sun: one layer of beans on a raised mat
const dry = grp(scene, [0, YS.dry, 0]);
{
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(box(.06, .5, .06, sx * .82, .25, sz * .5), wood(4), dry);
  for (const s of [-1, 1]) { mesh(box(1.76, .07, .05, 0, .5, s * .53), wood(1), dry); mesh(box(.05, .07, 1.06, s * .86, .5, 0), wood(2), dry); }
  mesh(box(1.7, .012, 1.04, 0, .485, 0), phys({ color: '#b8a274', rough: .92 }), dry);
}
const ND = 190, dryM = phys({ color: '#8a5a3a', rough: .4, cc: .5 }), dryBeans = inst(mbG, dryM, ND, dry);
for (let i = 0; i < ND; i++) { const c = i % 19, r = Math.floor(i / 19); setI(dryBeans, i, -.76 + c * .084 + .04 * (h3(i, 1, 9) - .5) + (r % 2) * .04, .5 + BEAN.c * MB * .9, -.44 + r * .098 + .04 * (h3(i, 2, 9) - .5), 1, Math.PI / 2, 0, TAU * h3(i, 3, 9)); }

// ── 4 · the drum roaster: the drum turns on an axis that points at the camera; its front is cut away so the beans show
const ro = grp(scene, [0, YS.ro, 0]); cutPlane('ro', 1e4);
const RD = { r: .46, L: .9, y: 1.02, cz: .1 };
const roDrum = grp(ro, [0, RD.y, 0]);
mesh(alongZ(shell([[RD.r, -RD.L / 2], [RD.r, RD.L / 2]], .014, 120)), phys({ ...MAT.steel(), color: '#5d6268', rough: .38, cut: 'ro' }), roDrum);   // brushed, not polished: the whole drum faces the key light and a polished one burns white
mesh(alongZ(lathe([[0, RD.L / 2], [RD.r, RD.L / 2], [RD.r, RD.L / 2 + .012], [0, RD.L / 2 + .012]], 96)), sdark(), roDrum).rotation.y = Math.PI;      // the back plate
for (let i = 0; i < 4; i++) mesh(box(.012, .085, RD.L - .06, 0, RD.r - .055, 0), sdark('ro'), roDrum).rotation.z = i * TAU / 4;                       // lifting vanes
{
  mesh(box(1.3, .08, 1.0, 0, .04, 0), base(), ro);
  for (const s of [-1, 1]) { mesh(box(.07, RD.y, .07, s * .58, RD.y / 2, -.38), dark(), ro); mesh(box(.07, RD.y, .07, s * .58, RD.y / 2, .38), dark('ro'), ro); mesh(box(.07, .07, .84, s * .58, RD.y, 0), dark('ro'), ro); }
  mesh(box(.74, .07, .62, 0, .34, -.1), sdark('ro'), ro);                                                                                              // the burner
  mesh(shell([[.05, RD.y + RD.r + .02], [.2, RD.y + RD.r + .36]], .01, 64), steel(), ro, [0, 0, -.25]);                                             // the hopper, behind the cut
}
const roFl = inst(new THREE.ConeGeometry(.034, .17, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, .95, .2) }), 18, ro);
const roGlow = new THREE.PointLight('#ff7a2a', 0, 3, 1.5); roGlow.position.set(0, .5, .2); ro.add(roGlow);
const NR = 90, roM = phys({ color: '#6a4630', rough: .45, cc: .3 }), roBeans = inst(mbG, roM, NR, ro);

// ── 5 · the winnower: rollers crack the beans, a fan blows the light shells aside, the heavy nibs fall straight down
const wn = grp(scene, [0, YS.wn, 0]);
const wnR = [-1, 1].map(s => mesh(alongZ(cylY(.085, -.19, .19, 40)), sdark(), wn, [s * .092, 1.86, 0]));
const wnFan = grp(wn, [-.78, 1.22, 0]);
{
  mesh(box(1.9, .06, .7, .05, .03, 0), base(), wn);
  for (const s of [-1, 1]) mesh(box(.05, 2.05, .05, s * .36, 1.025, -.22), dark(), wn);
  mesh(shell([[.07, 2.0], [.3, 2.38]], .012, 64), steel(), wn);                                                             // the hopper
  mesh(box(.66, 1.3, .02, 0, 1.2, -.21), sdark(), wn);                                                                       // the back of the drop channel
  for (const s of [-1, 1]) for (let b = 0; b < 2; b++) mesh(box(.03, .1, .46, s * .092, 1.86, 0), dark(), wn).visible = false;
  mesh(alongX(shell([[.27, -.1], [.27, .1]], .012, 64)), steel(), wn, [-.78, 1.22, 0]);                                     // the fan's ring
  mesh(alongX(shell([[.25, 0], [.15, .3]], .01, 64)), steel(), wn, [-.66, 1.22, 0]);                                        // its nozzle
  mesh(box(.06, 1.22, .06, -.78, .61, -.2), dark(), wn);
  for (let i = 0; i < 5; i++) mesh(box(.02, .22, .1, 0, .12, 0), sdark(), wnFan).rotation.x = i * TAU / 5;
  mesh(alongX(cylY(.05, -.04, .04, 24)), dark(), wnFan);
  const bin = (x, y, w, h, d, m) => { mesh(box(w, .02, d, x, y, 0), m, wn); mesh(box(w, h, .02, x, y + h / 2, -d / 2), m, wn); mesh(box(.02, h, d, x - w / 2, y + h / 2, 0), m, wn); mesh(box(.02, h, d, x + w / 2, y + h / 2, 0), m, wn); mesh(box(w, h * .45, .02, x, y + h * .225, d / 2), m, wn); };
  bin(.82, .32, .56, .5, .5, phys(MAT.paint())); bin(0, .36, .6, .16, .46, steel());                                        // the shell bin, the nib tray
  mesh(box(.5, .3, .4, 0, .2, 0), dark(), wn);
}
const nibG = displace(new THREE.IcosahedronGeometry(.017, 1), .007, 55, 2), NIB = { color: '#3d2415', rough: .5, cc: .2 };
const shG = (() => { const g = new THREE.SphereGeometry(.024, 8, 6); g.scale(1, .16, .7); return g; })();
const wnBeans = inst(mbG, { color: '#3f2716', rough: .45, cc: .3 }, 14, wn), wnNibs = inst(nibG, NIB, 70, wn), wnSh = inst(shG, { color: '#a67c52', rough: .7 }, 70, wn);
mesh(lumps(110, .02, [.24, .05, .17], 5), phys(NIB), wn, [0, .43, 0]);
mesh(lumps(60, .024, [.2, .05, .18], 8, [1, .5, 1]), phys({ color: '#a67c52', rough: .7 }), wn, [.82, .38, 0]);

// ── 6 · the stone grinder: two granite wheels on a turning granite slab; the drum's front is cut away
const gr = grp(scene, [0, YS.gr, 0]); cutPlane('gr', 1e4);
const GRANITE = { color: '#8f8c88', rough: .82 };
const grSlab = grp(gr, [0, 0, 0]), grWheels = [-1, 1].map(s => mesh(alongX(cylY(.17, -.075, .075, 64)), phys(GRANITE), gr, [s * .26, .43 + .17, 0]));
{
  mesh(cylY(.4, 0, .336, 64), dark(), gr); mesh(cylY(.4, .336, .338, 64), base(), gr); mesh(cylY(.56, 0, .04, 64), base(), gr);   // the pedestal stops 2 mm under the slab (a shared surface flickers through the cut) and its top is matt
  mesh(shell([[.5, .34], [.5, .88]], .014, 120), steel('gr'), gr);
  mesh(lathe([[0, .34], [.486, .34], [.486, .43], [0, .43]], 96), phys({ ...GRANITE, cut: 'gr', cap: '#9a9792', capR: .85 }), grSlab);
  mesh(alongX(cylY(.022, -.44, .44, 20)), sdark(), gr, [0, .6, 0]); mesh(cylY(.03, .6, 1.06, 20), sdark(), gr);
  mesh(box(1.12, .05, .08, 0, 1.06, 0), dark(), gr); for (const s of [-1, 1]) mesh(box(.05, .2, .08, s * .535, .97, 0), dark(), gr);
}
const grLiqM = phys({ ...CHOC, cut: 'gr', mode: 4, cap: '#3a1f10', capR: .2 });
const grLiq = mesh(cylY(.484, 0, 1, 96), grLiqM, gr, [0, .4315, 0]);   // 1.5 mm above the slab: a shared surface flickers on the cut face
const grNibs = mesh(lumps(140, .024, [.4, .07, .4], 12), phys(NIB), gr, [0, .5, 0]);

// ── 7 · the conche: a warm trough, a shaft with paddles, the chocolate stirred for hours
const cn = grp(scene, [0, YS.cn, 0]); cutPlane('cn', 1e4);
const CN = { R: .4, top: .22, L: 1.4, y: .78 };
const uShape = (R, top, th) => { const s = new THREE.Shape(); s.moveTo(-R, top); s.lineTo(-R, 0); s.absarc(0, 0, R, Math.PI, TAU, false); s.lineTo(R, top); s.lineTo(R - th, top); s.lineTo(R - th, 0); s.absarc(0, 0, R - th, TAU, Math.PI, true); s.lineTo(-R + th, top); s.closePath(); return s; };
const fillShape = (R, lv) => { const s = new THREE.Shape(); s.moveTo(-R, lv); s.lineTo(-R, 0); s.absarc(0, 0, R, Math.PI, TAU, false); s.lineTo(R, lv); s.closePath(); return s; };
const extrudeX = (shape, L) => { const g = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false, curveSegments: 48 }); g.translate(0, 0, -L / 2); g.rotateY(Math.PI / 2); return g; };
const cnShaft = grp(cn, [0, CN.y, 0]);
{
  mesh(extrudeX(uShape(CN.R, CN.top, .016), CN.L), steel('cn'), cn, [0, CN.y, 0]);
  for (const s of [-1, 1]) mesh(extrudeX(fillShape(CN.R, CN.top), .018), sdark('cn'), cn, [s * (CN.L / 2 + .009), CN.y, 0]);
  for (const s of [-1, 1]) { mesh(box(.08, CN.y - .1, .7, s * .56, (CN.y - .1) / 2, 0), base(), cn); }
  mesh(box(1.5, .06, .8, 0, .03, 0), base(), cn);
  mesh(alongX(cylY(.03, -CN.L / 2 - .12, CN.L / 2 + .12, 24)), sdark(), cnShaft);
  for (let i = 0; i < 6; i++) { const pd = grp(cnShaft, [-.55 + i * .22, 0, 0]); pd.rotation.x = i * 1.05; mesh(box(.03, .34, .12, 0, .19, 0), sdark(), pd); mesh(box(.14, .04, .12, 0, .35, 0), sdark(), pd); }
  mesh(box(.2, .28, .3, CN.L / 2 + .24, CN.y, 0), dark(), cn);                                                                // the drive
}
const cnLiqM = phys({ ...CHOC, cut: 'cn', mode: 4, cap: '#3a1f10', capR: .2 });
const cnLiq = mesh(extrudeX(fillShape(CN.R - .018, .02), CN.L - .01), cnLiqM, cn, [0, CN.y, 0]);
const sugG = new THREE.BoxGeometry(.014, .014, .014), cnSugar = inst(sugG, { color: '#f4f2ec', rough: .35 }, 90, cn);
const cnScoop = mesh(alongX(shell([[.11, -.16], [.11, .16]], .008, 32)), steel(), cn, [-.42, 1.62, 0], [0, 0, -.5]);

// ── 8 · tempering and the mould
const tp = grp(scene, [0, YS.tp, 0]); cutPlane('tp', 1e4);
const TP = { kx: -.42, ky: .98, R: .3, mx: .34, my: .34 };
const arc = (R, a0, a1, n = 30) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([R * Math.cos(a), R * Math.sin(a)]); } return p; };
{
  mesh(lathe([...arc(TP.R, -Math.PI / 2, 0), ...arc(TP.R - .014, 0, -Math.PI / 2)], 96), steel('tp'), tp, [TP.kx, TP.ky, 0]);                        // the kettle
  mesh(cylY(.27, 0, TP.ky - .132, 64), dark(), tp, [TP.kx, 0, 0]); mesh(cylY(.27, TP.ky - .132, TP.ky - .13, 64), base(), tp, [TP.kx, 0, 0]); mesh(cylY(.3, 0, .05, 64), base(), tp, [TP.kx, 0, 0]);          // the tempering machine: the kettle sits in a warm housing
  mesh(alongX(shell([[.03, 0], [.022, .16]], .005, 20)), steel(), tp, [TP.kx + TP.R - .03, TP.ky - .1, 0], [0, 0, -.5]);                           // the spout
  mesh(box(.9, .3, .56, TP.mx, .15, 0), base(), tp);                                                                                                 // the bench
  const m = phys({ color: '#7f858b', rough: .6 }), w = .56, d = .3, h = .04, x = TP.mx, y = TP.my - .02;                                  // the mould: a tray with one bar-shaped cavity
  mesh(box(w + .06, .012, d + .06, x, y - .006, 0), m, tp); mesh(box(w + .06, h, .03, x, y + h / 2, -d / 2 - .015), m, tp); mesh(box(w + .06, h, .03, x, y + h / 2, d / 2 + .015), m, tp);
  mesh(box(.03, h, d, x - w / 2 - .015, y + h / 2, 0), m, tp); mesh(box(.03, h, d, x + w / 2 + .015, y + h / 2, 0), m, tp);
}
const tpLiq = mesh(lathe([...arc(TP.R - .016, -Math.PI / 2, -.25), [0, (TP.R - .016) * Math.sin(-.25)]], 96), phys({ ...CHOC, cut: 'tp', mode: 4, cap: '#3a1f10', capR: .2 }), tp, [TP.kx, TP.ky, 0]);
const tpStream = mesh(stream([[TP.kx + TP.R + .1, TP.ky - .18, 0], [TP.kx + TP.R + .2, TP.ky - .32, 0], [TP.mx - .1, TP.my + .22, 0], [TP.mx - .06, TP.my + .02, 0]], .016, .011, .5), phys(CHOC), tp);
const tpFill = mesh(box(.56, .03, .3, 0, .015, 0), phys(CHOC), tp, [TP.mx, TP.my - .02, 0]);
// Still chocolate seen almost edge-on (in the grinder, the kettle and the mould) mirrors the studio at a grazing angle and turns white.
// These three surfaces get no clearcoat and a weak specular, so they stay brown with a soft sheen.
const LIQ_SI = .04, LIQ_R = .4;
for (const m of [grLiqM, tpLiq.material, tpFill.material]) { m.clearcoat = 0; m.specularIntensity = LIQ_SI; m.roughness = LIQ_R; }
const barA = grp(tp), barB = grp(tp), BARM = phys({ color: '#3b1f10', rough: .1, cc: 1, ccr: .04 });
for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) {
  const g = c < 2 ? barA : barB, x0 = c < 2 ? -.168 : .112, x = -.224 + c * .112;
  mesh(box(.1, .022, .088, x - x0, .019, -.1 + r * .1), BARM, g);
  if (r === 0) mesh(box(.112, .012, .3, x - x0, .006, 0), BARM, g);
}

// ───────── the film runs on the narration's clock: t in seconds, 0 … EDIT ─────────
const R = (t, a, b) => ss(seg(t, a, b));
// shots: keys are [t, x, y, d, elevation, azimuth, ox, oy]; between two shots the camera travels down to the next step of the process
const SH = [
  { S: .15, aper: 110, k: [[0, 0, POD.y + .012, .9, 5, 34, 0, -230], [3.0, 0, POD.y + .012, .86, 5, 34, 0, -230], [4.6, 0, POD.y + .004, .6, 7, 36, 0, -40], [8.4, 0, POD.y + .004, .58, 7, 37, 0, -40], [9.9, .04, POD.y + .004, .56, 6, 33, 0, -30], [13.05, .04, POD.y + .004, .54, 6, 31, 0, -30]] },
  { S: 1.3, k: [[13.65, 0, YS.fb + .7, 8.6, 14, 30, 0, -60], [17.6, 0, YS.fb + .7, 7.6, 13, 24, 0, -60], [19.4, 0, YS.fb + .66, 6.0, 8, 12, 0, -40], [26.0, 0, YS.fb + .66, 5.6, 8, 8, 0, -40]] },
  { S: 1.3, k: [[26.6, 0, YS.dry + .5, 5.8, 36, 26, 0, -40], [29.0, 0, YS.dry + .5, 5.2, 38, 18, 0, -40]] },
  { S: 1.3, k: [[29.6, 0, YS.ro + .92, 8.4, 9, 28, 0, -40], [31.2, 0, YS.ro + .96, 6.6, 7, 12, 0, -40], [35.1, 0, YS.ro + .96, 6.1, 7, 8, 0, -40]] },
  { S: 1.9, k: [[35.7, .03, YS.wn + 1.25, 10.4, 6, 18, 0, -60], [39.6, .03, YS.wn + 1.25, 9.4, 6, 12, 0, -60], [41.0, 0, YS.wn + .5, 4.2, 24, 16, 0, -40], [44.6, 0, YS.wn + .5, 3.7, 24, 10, 0, -40]] },
  { S: 1.2, k: [[45.2, 0, YS.gr + .62, 7.6, 24, 26, 0, -40], [47.0, 0, YS.gr + .62, 6.3, 18, 14, 0, -40], [50.0, 0, YS.gr + .62, 5.9, 16, 8, 0, -40]] },
  { S: 1.3, k: [[50.6, .05, YS.cn + .9, 9.4, 16, 26, 0, -40], [53.0, .05, YS.cn + .82, 8.2, 13, 14, 0, -40], [56.6, .05, YS.cn + .82, 7.8, 12, 8, 0, -40]] },
  { S: 1.2, k: [[57.2, -.02, YS.tp + .7, 8.6, 14, 22, 0, -40], [61.4, 0, YS.tp + .68, 7.6, 13, 12, 0, -40], [62.6, .4, YS.tp + .7, 3.6, 12, 6, 0, -20], [65.2, .4, YS.tp + .72, 3.2, 12, 2, 0, -20]] },
];
function camAt(t) {
  let A, B, u, S, aper = 300;
  for (let i = 0; i < SH.length; i++) {
    const k = SH[i].k, nx = SH[i + 1];
    if (t <= k[k.length - 1][0] || !nx) {
      let j = 0; while (j < k.length - 2 && t > k[j + 1][0]) j++;
      A = k[j]; B = k[j + 1]; u = ss(seg(t, A[0], B[0])); S = SH[i].S; aper = SH[i].aper ?? 300; break;
    }
    if (t < nx.k[0][0]) { A = k[k.length - 1]; B = nx.k[0]; u = eio(seg(t, A[0], B[0])); S = Math.exp(lerp(Math.log(SH[i].S), Math.log(nx.S), u)); aper = lerp(SH[i].aper ?? 300, nx.aper ?? 300, u); break; }
  }
  const v = i => lerp(A[i], B[i], u), tg = V3(v(1), v(2), 0);
  const d = Math.exp(lerp(Math.log(A[3]), Math.log(B[3]), u));
  lights(tg, S, v(5)); setCam(tg, d, v(4), v(5), 26, v(6), v(7), aper);
  const sun = R(t, 26.2, 26.8) * (1 - R(t, 29.0, 29.6)); key.intensity = 1.7 + 1.3 * sun; key.color.lerpColors(C('#fff1e2'), C('#ffdca0'), sun);
}

function state(t) {
  TIME.value = t;
  // 1 · the pod is sliced open; one bean comes forward, cut in two
  CUTS.pod.set(t < .9 ? 1e4 : lerp(.07, 0, eio(seg(t, .9, 1.9))));
  const sp = eio(seg(t, 8.8, 10.0)) * (1 - eio(seg(t, 12.5, 13.0)));
  spec.position.set(.088 * sp, POD.y + .012 * sp, -.012 + .07 * sp); spec.scale.setScalar(sp < .01 ? 0 : .6 + 1.15 * sp); spec.rotation.set(0, 0, -.35 * sp);
  CUTS.bean.set(spec.position.z);
  // 2 · fermentation: the front of the box is cut away; in a week the white pulp drains, the heap heats, the purple seeds turn brown
  CUTS.fb.set(t < 17.9 ? 1e4 : lerp(FB.D / 2 + .06, FB.cz, eio(seg(t, 17.9, 19.0))));
  const kf = R(t, 19.6, 25.4);
  tint(fbCoatM, '#f1ede2', '#b98d5c', kf, '#f6f3ea', '#c49a68'); tint(fbKernM, '#7b4f78', '#6e4126', kf, '#b47aab', '#8a5230'); tint(fbPulpM, '#efe9da', '#c6a878', kf, '#f1ebdc', '#cdb083');
  fbMass.scale.y = 1 - .1 * kf; fbMass.position.y = FB.y0 + .25 - .023 * kf;
  fbGlow.intensity = 0 * R(t, 18.6, 21.5) * (1 - R(t, 25.2, 26.0));
  for (let i = 0; i < 10; i++) { const u = (t * .9 + h3(i, 1, 3) * 3) % 1.6, on = t > 14.6 && u < .5; setI(fbDrip, i, -.55 + i * .122 + .01 * h3(i, 2, 3), FB.y0 - .03 - 1.1 * u * u, (h3(i, 3, 3) - .5) * .6, on ? 1 : 0); }
  fbDrip.instanceMatrix.needsUpdate = true;
  // 3 · drying
  const kd = R(t, 26.6, 29.0); tint(dryM, '#8a5a3a', '#684530', kd); dryM.roughness = lerp(.4, .65, kd); dryM.clearcoat = lerp(.5, .05, kd);
  // 4 · roasting: the drum turns, the beans ride up its wall and fall back; they darken
  CUTS.ro.set(t < 30.0 ? 1e4 : lerp(RD.L / 2 + .08, RD.cz, eio(seg(t, 30.0, 30.9))));
  const w4 = 2.1 * (t - 29); roDrum.rotation.z = -w4;
  for (let i = 0; i < NR; i++) {
    const u = ((w4 * .28 + h3(i, 1, 4)) % 1 + 1) % 1, r = RD.r - .03 - .05 * h3(i, 2, 4), z = lerp(-RD.L / 2 + .06, RD.cz - .04, h3(i, 3, 4)); let x, y;
    if (u < .68) { const a = deg(-90 - 112 * u / .68); x = r * Math.cos(a); y = r * Math.sin(a); }
    else { const v = (u - .68) / .32, a1 = deg(-202), a0 = deg(-80); x = lerp(r * Math.cos(a1), r * Math.cos(a0), v); y = lerp(r * Math.sin(a1), r * Math.sin(a0), v * v); }
    setI(roBeans, i, x, RD.y + y, z, 1, t * 3 + i, i, t * 2 + i * 2);
  }
  roBeans.instanceMatrix.needsUpdate = true; tint(roM, '#6a4630', '#3a2314', R(t, 30.8, 34.6));
  const fire = R(t, 29.3, 29.8) * (1 - R(t, 35.2, 35.6));
  for (let i = 0; i < 18; i++) { const s = fire * (.55 + .22 * Math.sin(t * 23 + i * 1.7)); setI(roFl, i, -.3 + (i % 9) * .075, .375 + .085 * s, -.3 + Math.floor(i / 9) * .2, s); }
  roFl.instanceMatrix.needsUpdate = true; roGlow.intensity = 3 * fire * (.85 + .15 * Math.sin(t * 17));
  // 5 · winnowing: the rollers crack the beans; the fan carries the shells to the bin, the nibs drop into the tray
  const w5 = t - 35; wnR[0].rotation.z = -w5 * 5; wnR[1].rotation.z = w5 * 5; wnFan.rotation.x = w5 * 14;
  for (let i = 0; i < 14; i++) { const u = (w5 * .55 + i / 14) % 1; setI(wnBeans, i, (h3(i, 1, 5) - .5) * .2 * (1 - u), 2.32 - .42 * u, (h3(i, 2, 5) - .5) * .2 * (1 - u), 1, t * 2 + i, i, i * 2); }
  for (let i = 0; i < 70; i++) {
    const u = (w5 * .5 + h3(i, 3, 5)) % 1, v = (w5 * .42 + h3(i, 6, 5)) % 1;
    setI(wnNibs, i, (h3(i, 4, 5) - .5) * .14, 1.78 - 1.28 * u * u, (h3(i, 5, 5) - .5) * .24, .8 + .5 * h3(i, 7, 5), t * 3 + i, i, t * 2);
    setI(wnSh, i, .04 + .8 * Math.pow(v, 1.25) + (h3(i, 8, 5) - .5) * .1, 1.78 - 1.02 * Math.pow(v, 1.7) + .04 * Math.sin(t * 9 + i), (h3(i, 9, 5) - .5) * .3, .7 + .5 * h3(i, 10, 5), t * 5 + i, i, t * 4 + i);
  }
  for (const m of [wnBeans, wnNibs, wnSh]) m.instanceMatrix.needsUpdate = true;
  // 6 · grinding: the slab turns under the granite wheels; the nibs become a liquid
  CUTS.gr.set(t < 45.6 ? 1e4 : lerp(.6, .06, eio(seg(t, 45.6, 46.5))));
  const w6 = t - 44; grSlab.rotation.y = w6 * 1.6; grWheels[0].rotation.x = -w6 * 4.2; grWheels[1].rotation.x = w6 * 4.2;
  const km = R(t, 46.6, 49.2); grNibs.scale.setScalar(1 - .75 * km); grNibs.position.y = .5 - .1 * km; grNibs.rotation.y = w6 * 1.6; grNibs.visible = km < .9;
  grLiq.scale.y = .02 + .2 * R(t, 46.4, 48.6); grLiqM.roughness = lerp(.55, LIQ_R, km);
  // 7 · conching: sugar goes in; the paddles turn
  CUTS.cn.set(t < 50.9 ? 1e4 : lerp(.5, 0, eio(seg(t, 50.9, 51.8))));
  cnShaft.rotation.x = (t - 50) * 1.5;
  for (let i = 0; i < 90; i++) { const u = (t - 51.0) * .9 - h3(i, 1, 6) * 1.6, on = u > 0 && u < 1 && t < 53.4; setI(cnSugar, i, -.36 + .1 * u + (h3(i, 2, 6) - .5) * .12, 1.56 - .78 * u * u, (h3(i, 3, 6) - .5) * .12 - .12, on ? 1 : 0, i, t * 4 + i, i * 2); }
  cnSugar.instanceMatrix.needsUpdate = true; cnScoop.rotation.z = -.5 - .7 * R(t, 50.8, 51.4) * (1 - R(t, 53.0, 53.6)); cnScoop.position.x = -.42 - 1.6 * R(t, 53.5, 54.3); cnScoop.visible = t < 54.3;
  tint(cnLiqM, '#3a1f10', '#45271a', R(t, 51.6, 53.6), '#3a1f10', '#45271a');
  // 8 · tempering, the mould, the bar
  CUTS.tp.set(t < 57.6 ? 1e4 : lerp(.4, 0, eio(seg(t, 57.6, 58.4))));
  tpStream.visible = t > 59.55 && t < 61.6;
  const fill = R(t, 59.9, 61.5); tpFill.scale.y = .02 + .98 * fill; tpFill.visible = t > 59.85 && t < 61.95;
  const out = eio(seg(t, 61.95, 62.9)), turn = eio(seg(t, 62.3, 63.2)), snap = eo(seg(t, 63.55, 63.75));
  // lying flat in the mould the bar mirrors the studio and burns white: its gloss comes up as it turns to face the camera
  const gloss = ss(seg(turn, .25, .8)); BARM.clearcoat = gloss; BARM.specularIntensity = lerp(.04, 1, gloss); BARM.roughness = lerp(.4, .1, gloss);
  for (const [g, s, x0] of [[barA, -1, -.168], [barB, 1, .112]]) { g.visible = t >= 61.95; g.position.set(TP.mx + x0 + s * .018 * snap, TP.my - .02 + .42 * out, .1 * out); g.rotation.set(1.15 * turn, 0, -s * .17 * snap); }
}

// ───────── text layer: Thin Section (brand.css) ─────────
const STAIN = '#F2B441'; document.documentElement.style.setProperty('--stain', STAIN);
const MARK = `<svg class="mk" viewBox="0 0 132 44" width="66" height="22"><rect x="2" y="2" width="128" height="40" rx="2.5" fill="rgba(241,239,233,.08)" stroke="#F1EFE9" stroke-width="3.6"/><path fill-rule="evenodd" fill="${STAIN}" d="M31.6 22a18.4 12.4 0 1 0 36.8 0a18.4 12.4 0 1 0 -36.8 0zM42 22a8 4.2 0 1 1 16 0a8 4.2 0 1 1 -16 0z"/><rect x="94" y="3.6" width="34.4" height="36.8" fill="#F1EFE9"/><rect x="94" y="3.6" width="5.6" height="36.8" fill="${STAIN}"/></svg>`;
div('', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '250px', background: 'linear-gradient(rgba(11,12,14,.74), rgba(11,12,14,.5) 140px, rgba(11,12,14,0))' });
const scrim = div('', '', { position: 'absolute', left: 0, top: 0, width: '1300px', height: '1080px', background: 'linear-gradient(90deg, rgba(11,12,14,.68), rgba(11,12,14,.42) 58%, rgba(11,12,14,0))' });
div('brand', `${MARK}<span class="wm"><i>Thin</i><b>Section</b></span><span class="no">Field to table · 2/3</span>`);
const hookEl = div('hook', HOOK);
const KICKS = [[3.2, 13.1, '01', 'Inside the cacao pod · life size'], [13.6, 26.1, '02', 'Fermentation box'], [26.6, 29.1, '03', 'Drying'], [29.6, 35.2, '04', 'Drum roaster'], [35.7, 44.7, '05', 'Winnower'],
  [45.2, 50.1, '06', 'Stone grinder'], [50.6, 56.7, '07', 'Conche'], [57.2, 64.6, '08', 'Tempering and mould']].map(([a, b, n, h]) => ({ a, b, d: div('fig', `<b>Fig. ${n}</b>&nbsp;&nbsp;${h}`) }));
const LW = (g, x, y, z = 0) => () => g.localToWorld(V3(x, y, z));
const LAB = [
  { id: 'husk', i: '01', name: 'Husk', sub: '', on: 4.5, out: 8.2, at: LW(pod, -.039, -.01), pin: [300, 900] },
  { id: 'pulp', i: '02', name: 'Pulp', sub: 'sweet, white', on: 5.0, out: 8.2, at: LW(pod, -.006, .066), pin: [1000, 420] },
  { id: 'beans', plate: 1, i: '03', name: 'Beans', sub: '20–60 in a pod', on: 5.5, out: 8.2, at: LW(pod, .018, -.012), pin: [1000, 1150] },
  { id: 'fresh', i: '01', name: 'Fresh bean', sub: 'bitter, astringent', on: 10.0, out: 12.4, at: () => spec.localToWorld(V3(0, .004, 0)), pin: [1000, 520] },
  { id: 'leaf', i: '01', name: 'Banana leaves', sub: 'cover the heap', on: 14.3, out: 17.5, at: LW(fb, -.3, FB.y0 + .6, .12), pin: [420, 560] },
  { id: 'sweat', plate: 1, i: '01', name: 'Sweatings', sub: 'the pulp drains away', on: 20.6, out: 25.6, at: LW(fb, -.43, .24, .3), pin: [330, 1175] },
  { id: 'drum', i: '01', name: 'Drum', sub: 'turns the beans over the heat', on: 31.4, out: 34.8, at: LW(ro, .34, RD.y + .34, .1), pin: [1000, 420] },
  { id: 'rollers', i: '01', name: 'Rollers', sub: 'crack the shell', on: 36.3, out: 39.4, at: LW(wn, .13, 1.86, .19), pin: [1000, 430] },
  { id: 'fan', i: '02', name: 'Fan', sub: 'blows the shells away', on: 37.0, out: 39.4, at: LW(wn, -.78, 1.3, .12), pin: [330, 700] },
  { id: 'nib', i: '01', name: 'Nibs', sub: 'the bean, in pieces', on: 41.4, out: 44.4, at: LW(wn, .06, .47, .1), pin: [1000, 520] },
  { id: 'stone', i: '01', name: 'Granite wheels', sub: 'crush the nibs', on: 46.1, out: 49.8, at: LW(gr, .26, .74, .08), pin: [1000, 420] },
  { id: 'liquor', plate: 1, i: '02', name: 'Cocoa liquor', sub: 'melted by the friction', on: 47.8, out: 49.8, at: LW(gr, -.22, .5, .07), pin: [400, 1200] },
  { id: 'sugar', i: '01', name: 'Sugar', sub: '', on: 51.1, out: 53.0, at: LW(cn, -.33, 1.3, -.1), pin: [330, 520] },
  { id: 'paddles', i: '01', name: 'Paddles', sub: 'stir it warm', on: 53.5, out: 56.4, at: LW(cn, .12, CN.y + .22, 0), pin: [1000, 420] },
  { id: 'bar', i: '01', name: 'Form V crystals', sub: 'gloss and snap', on: 63.0, out: 64.6, at: () => barB.localToWorld(V3(.05, .03, 0)), pin: [1000, 560] },
].map(l => {
  const box = div('lab r' + (l.plate ? ' p' : ''), `<span class="i">${l.i}</span><div class="n">${l.name}</div>${l.sub ? `<div class="s">${l.sub}</div>` : ''}`);
  const NS = 'http://www.w3.org/2000/svg', ln = document.createElementNS(NS, 'line'), c1 = document.createElementNS(NS, 'circle'), c2 = document.createElementNS(NS, 'circle');
  ln.setAttribute('stroke', 'rgba(241,239,233,.72)'); ln.setAttribute('stroke-width', '1.6');
  c1.setAttribute('r', 5); c1.setAttribute('fill', '#f1efe9'); c2.setAttribute('fill', 'none'); c2.setAttribute('stroke', STAIN); c2.setAttribute('stroke-width', '1.8');
  svg.append(ln, c1, c2); return { ...l, box, ln, c1, c2 };
});
const TAGS = [{ h: '<b>5–7</b> days', on: 14.0, out: 17.6 }, { h: 'up to <b>50 °C</b>', on: 18.6, out: 25.6 }, { h: '<b>55% → 7.5%</b> water', on: 26.9, out: 28.9 }, { h: '<b>105–150 °C</b> · 20–30 min', on: 31.0, out: 34.9 },
  { h: '≈ <b>53%</b> cocoa butter', on: 41.8, out: 44.4 }, { h: '≈ <b>25</b> microns', on: 52.8, out: 54.5 }, { h: '<b>4 hours</b> to <b>3 days</b>', on: 54.8, out: 56.4 },
  { h: '<b>45 °C</b> melt', on: 57.7, out: 58.9 }, { h: '<b>27 °C</b> cool', on: 59.1, out: 60.3 }, { h: '<b>31 °C</b> warm again', on: 60.5, out: 61.9 }].map(g => ({ ...g, d: div('chip', g.h, { left: 'auto', right: '96px', top: '58px' }) }));
const capEl = div('cap', '');
const cover = div('', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '1080px', background: '#0B0C0E', opacity: 0 });
function overlay(t) {
  const hk = 1 - ss(seg(t, 2.75, 3.1)); hookEl.style.opacity = hk; scrim.style.opacity = hk;
  for (const k of KICKS) k.d.style.opacity = ss(seg(t, k.a + .1, k.a + .5)) * (1 - ss(seg(t, k.b - .4, k.b)));
  for (const l of LAB) {
    const vis = t >= l.on && t < l.out + .35;
    if (!vis) { l.box.style.opacity = 0; for (const e of [l.ln, l.c1, l.c2]) e.setAttribute('opacity', 0); continue; }
    const [ax, ay] = proj(l.at()), grow = eo(seg(t, l.on, l.on + .38)), txt = ss(seg(t, l.on + .18, l.on + .5)), gone = 1 - ss(seg(t, l.out, l.out + .35)), [px, py] = WP(l.pin);
    l.box.style.right = (W - px) + 'px'; l.box.style.top = (py + 10 * (1 - txt)) + 'px'; l.box.style.opacity = txt * gone;
    const r = l.box.getBoundingClientRect(), ex = clamp(ax, r.left - 16, r.right + 16), ey = clamp(ay, r.top - 12, r.bottom + 12);
    l.ln.setAttribute('x1', ax); l.ln.setAttribute('y1', ay); l.ln.setAttribute('x2', ax + (ex - ax) * grow); l.ln.setAttribute('y2', ay + (ey - ay) * grow);
    l.c1.setAttribute('cx', ax); l.c1.setAttribute('cy', ay); l.c2.setAttribute('cx', ax); l.c2.setAttribute('cy', ay); l.c2.setAttribute('r', 5 + 6.5 * grow);
    for (const e of [l.ln, l.c1, l.c2]) e.setAttribute('opacity', gone);
  }
  for (const g of TAGS) g.d.style.opacity = ss(seg(t, g.on, g.on + .3)) * (1 - ss(seg(t, g.out, g.out + .3)));
  const c = CAPS.find(c => t >= c.t0 && t < c.t1 && c.t0 < EDIT);
  if (c) capEl.innerHTML = `<span>${c.html}</span>`;
  capEl.style.opacity = c ? ss(seg(t, c.t0, c.t0 + .1)) * (1 - ss(seg(t, c.t1 - .1, c.t1))) : 0;
  cover.style.opacity = ss(seg(t, EDIT - .32, EDIT - .04));          // dip to the stage colour before the end card
}

function frame(t) { WT = t; state(t); camAt(t); scene.updateMatrixWorld(true); post.composer.render(); overlay(t); }
const S0 = +(Q.get('s0') || 0), S1 = +(Q.get('s1') || EDIT);          // ?s0=&s1= renders a slice of the film
window.DUR = S1 - S0;
window.render = u => frame(S0 + u);

// ───────── sound and cue events, on the film's clock (read by mix_002.py) ─────────
{
  const ev = [], at = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o }), rnd = (t, k) => h3(t, k, 1);
  at(.9, 'cut'); at(.95, 'slide', { v: .5 });                                                                      // the pod is sliced open
  at(8.8, 'whoosh', { d: 1.1, v: .45 }); at(12.5, 'whoosh', { d: .8, v: .35 });                                    // the bean comes forward, goes back
  for (const a of [13.05, 26.0, 29.0, 35.1, 44.6, 50.0, 56.6]) at(a - .05, 'whoosh', { d: 1.0, v: .7 });           // the camera drops to the next step
  at(14.6, 'bed', { t1: 25.9, lo: 150, hi: 900, v: .05, mod: 1.3 });                                               // the heap at work: a slow wet murmur
  for (let t = 14.8; t < 25.8; t += .62) at(t + .2 * rnd(t, 1), 'plop', { v: .3 + .3 * rnd(t, 2), pan: (rnd(t, 3) - .5) * .8 });   // the sweatings drip
  at(17.9, 'cut', { v: .6 });
  at(26.7, 'bed', { t1: 29.0, lo: 2000, hi: 7000, v: .018 });                                                      // open air
  for (let t = 26.9; t < 28.9; t += .37) at(t, 'roll', { v: .28, pan: rnd(t, 4) - .5 });
  at(29.7, 'hum', { t1: 35.2, f: 62, v: .05 }); at(29.7, 'bed', { t1: 35.2, lo: 300, hi: 1400, v: .045 });         // the drum and its burner
  at(30.0, 'cut', { v: .6 });
  for (let t = 29.9; t < 35.1; t += .21) at(t + .05 * rnd(t, 5), 'roll', { v: .3 + .3 * rnd(t, 6), pan: (rnd(t, 7) - .5) * .6 });   // beans tumbling
  at(35.8, 'bed', { t1: 44.5, lo: 200, hi: 1800, v: .07 });                                                        // the fan
  for (let t = 35.9; t < 44.4; t += .17) at(t + .06 * rnd(t, 8), 'crack', { v: .35 + .35 * rnd(t, 9), pan: .1 });   // shells cracking
  at(45.3, 'hum', { t1: 50.0, f: 44, v: .06, harm: [1, .6, .4, .2] }); at(45.3, 'bed', { t1: 50.0, lo: 90, hi: 420, v: .06, mod: .8 });   // stone on stone
  at(45.6, 'cut', { v: .6 });
  at(50.7, 'hum', { t1: 56.6, f: 52, v: .035 }); at(51.0, 'bed', { t1: 53.3, lo: 3000, hi: 9000, v: .05 });        // the motor; sugar pouring
  at(50.9, 'cut', { v: .6 }); at(51.9, 'bed', { t1: 56.6, lo: 80, hi: 500, v: .07, mod: .35 });                    // the slow slosh
  at(57.6, 'cut', { v: .5 }); for (const t of [57.7, 59.1, 60.5]) at(t, 'ding', { v: .5 });                        // three temperatures
  at(59.6, 'pour', { t1: 61.6 }); at(61.95, 'lift', { v: .8 }); at(63.55, 'snap');
  for (const l of LAB) at(l.on, 'label', { id: l.id });
  for (const c of CUES) ev.push({ t: c.t0, type: 'sub', t1: c.t1, text: c.text });
  window.EV = ev.sort((a, b) => a.t - b.t);
}
Promise.all(['600 100px "Newsreader"', '280 34px "Newsreader"', 'italic 500 100px "Newsreader"', '580 54px "Newsreader"', '600 50px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f))).then(() => { frame(S0); window.READY = true; });
