// Thin Section No. 003 — How does a cow turn grass into milk? The four-chamber stomach and the udder, cut open (68.75 s; the end card is a separate scene).
// The toolkit below (renderer, studio, cut faces, geometry, text helpers) is the one No. 001 and No. 002 use.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from '/core/three/post.js';
import { EDIT, HOOK, CAPS, CUES } from './ch3_narration.js';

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


// ═════════════════════════ No. 003 · HOW DOES A COW TURN GRASS INTO MILK? ═════════════════════════
// (the toolkit above is No. 001's; from here on everything is this film's)
// The organs are teaching models: true in their parts and proportions, not to the millimetre.
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const setI = (m, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => { _q.setFromEuler(_e.set(rx, ry, rz)); m.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q, _s.set(s, s, s))); };
const setIQ = (m, i, p, q, sx, sy = sx, sz = sx) => m.setMatrixAt(i, _m.compose(p, q, _s.set(sx, sy, sz)));
const inst = (g, o, n, parent) => { const m = new THREE.InstancedMesh(g, o.isMaterial ? o : phys(o), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; };
const C = h => new THREE.Color(h), lerp = (a, b, k) => a + (b - a) * k;
const tint = (m, a, b, k, ca, cb) => { m.color.lerpColors(C(a), C(b), clamp(k)); if (ca) m.userData.U.uCap.value.lerpColors(C(ca), C(cb), clamp(k)); };
function floorAt(y, x = 0, s = 8) { const f = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .45 })); f.position.set(x, y, 0); f.receiveShadow = true; scene.add(f); return f; }
function lights(tgt, S, az = 0) {            // the studio around a subject of size S (m)
  const A = deg(az);
  key.position.set(tgt.x - 1.6 * S * Math.cos(A - .9), tgt.y + 3.2 * S, tgt.z + 1.6 * S * Math.sin(A + .9) + 1.6 * S); key.target.position.copy(tgt);
  const sc = key.shadow.camera; Object.assign(sc, { left: -2 * S, right: 2 * S, top: 2 * S, bottom: -2 * S, near: .1 * S, far: 9 * S }); sc.updateProjectionMatrix(); key.shadow.normalBias = .004 * S;
  rim.width = 2.6 * S; rim.height = .7 * S; rim.position.set(tgt.x + 1.7 * S * Math.sin(A + 2.6), tgt.y + 1.2 * S, tgt.z + 1.7 * S * Math.cos(A + 2.6)); rim.lookAt(tgt);
  top.width = top.height = 3 * S; top.position.set(tgt.x, tgt.y + 3.2 * S, tgt.z); top.lookAt(tgt);
}
const lumpy = (a, f, sd = 0) => (x, y, z) => a * 2 * (noise3(x * f + 3 + sd, y * f, z * f) - .5);
// a closed organ wall: an ellipsoid shell (radii rx, ry; depth rz) with a wall th thick. fo / fi push the outer / inner surface out (+) or in (−), in metres;
// the lining (inner surface) and the outside get their own colours; warp bends the result
function ellShell(rx, ry, th, nY = 110, nA = 150) {
  const a = [], b = [];
  for (let i = 0; i <= nY; i++) { const t = -Math.PI / 2 + Math.PI * i / nY; a.push([rx * Math.cos(t), ry * Math.sin(t)]); }
  for (let i = nY; i >= 0; i--) { const t = -Math.PI / 2 + Math.PI * i / nY; b.push([(rx - th) * Math.cos(t), (ry - th) * Math.sin(t)]); }
  return lathe([...a, ...b], nA);
}
function organ({ rx, ry, rz = rx, th, fo = () => 0, fi = fo, co, ci, warp, nY = 110, nA = 150 }) {
  const g = ellShell(rx, ry, th, nY, nA), p = g.attributes.position, lim = 1 - th / (2 * Math.min(rx, ry)), cO = C(co), cI = C(ci), col = new Float32Array(p.count * 3), w = V3(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, y, z) || 1e-6, inner = Math.hypot(x / rx, y / ry, z / rx) < lim;
    const d = (inner ? fi : fo)(x, y, z, Math.atan2(z, x) + Math.PI, Math.acos(clamp(y / r, -1, 1))), k = 1 + d / r;
    w.set(x * k, y * k, z * k * rz / rx); if (warp) warp(w);
    p.setXYZ(i, w.x, w.y, w.z); (inner ? cI : cO).toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function tube(L, r, th, cO, cI, n = 64) {     // an open tube of wall th along y, 0 … L; the lining gets its own colour
  const g = shell([[r, 0], [r, L]], th, n), p = g.attributes.position, col = new Float32Array(p.count * 3), a = C(cO), b = C(cI);
  for (let i = 0; i < p.count; i++) (Math.hypot(p.getX(i), p.getZ(i)) < r - th / 2 ? b : a).toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
const vc = m => { m.vertexColors = true; m.color.set('#ffffff'); return m; };
function cellEdge(u, v) {                     // honeycomb: 1 on the walls between cells, 0 in the middle of a cell
  const j0 = Math.floor(v); let d1 = 9, d2 = 9;
  for (let j = j0 - 1; j <= j0 + 1; j++) {
    const off = (((j % 2) + 2) % 2) * .5, i0 = Math.floor(u - off);
    for (let i = i0 - 1; i <= i0 + 1; i++) { const d = Math.hypot(u - (i + off + .5), (v - (j + .5)) * 1.15); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  }
  return 1 - ss(clamp((d2 - d1) / .2));
}
const YS = { gm: 0, st: -10, mc: -20, bl: -30, ud: -40, av: -50 };
const SCN = {};                                 // the scenes, hidden when the camera is elsewhere

// ── 1 · grass and a glass of milk, life size
const gm = SCN.gm = grp(scene, [0, YS.gm, 0]); floorAt(YS.gm, 0, 3);
{
  const blades = [[], []];
  for (let i = 0; i < 54; i++) {
    const h = .1 + .09 * h3(i, 1, 1), w = .0075 + .003 * h3(i, 2, 1), bend = .5 + .9 * h3(i, 3, 1);
    const g = new THREE.PlaneGeometry(w, h, 1, 14); g.translate(0, h / 2, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), u = y / h; p.setXYZ(k, x * (1 - u * .9), y - bend * bend * u * u * h * .12, bend * u * u * h * .45); }
    g.rotateY(TAU * h3(i, 4, 1)); g.rotateX(.18 * (h3(i, 5, 1) - .5)); g.rotateZ(.25 * (h3(i, 6, 1) - .5));
    const a = TAU * h3(i, 7, 1), d = .016 * Math.sqrt(h3(i, 8, 1)); g.translate(Math.cos(a) * d, .004, Math.sin(a) * d);
    blades[i % 2].push(g);
  }
  mesh(mergeGeometries(blades[0]), phys({ color: '#4c7a2a', rough: .45, cc: .35, ccr: .3, sheen: .3 }), gm, [-.058, 0, 0]);
  mesh(mergeGeometries(blades[1]), phys({ color: '#6b8f34', rough: .5, cc: .3, ccr: .3, sheen: .3 }), gm, [-.058, 0, 0]);
  mesh(lumps(26, .007, [.026, .004, .026], 3), phys({ color: '#4a3626', rough: .92 }), gm, [-.058, .004, 0]);
  const glass = mesh(shell([[.031, .0], [.034, .12]], .0022, 96), phys({ color: '#ffffff', rough: .04, cc: 1, ccr: .02, opacity: .2 }), gm, [.052, 0, 0]); glass.material.depthWrite = true;
  glass.material.depthWrite = false; glass.renderOrder = 2; glass.castShadow = false;
  mesh(cylY(.0305, 0, .006, 64), phys({ color: '#ffffff', rough: .05, cc: 1, opacity: .3 }), gm, [.052, 0, 0]).renderOrder = 2;
  mesh(lathe([[0, .006], [.0292, .006], [.0315, .092], [.0305, .0935], [0, .0935]], 96), phys({ color: '#f4f1e9', rough: .28, sheen: .5, cc: .5, ccr: .2, emis: '#151412' }), gm, [.052, 0, 0]);
}

// ── 2 · the stomach: one organ, four chambers (a teaching model on a stand), cut open along its middle
const st = SCN.st = grp(scene, [0, YS.st, 0]); cutPlane('st', 1e4); floorAt(YS.st, 0, 12);
const base = () => phys({ color: '#232527', rough: .92 });
const TIS = { rough: .38, cc: .55, ccr: .3, sheen: .25, cut: 'st', mode: 4, cap: '#e2a998', capR: .6 };
const groove = (x, y) => -.045 * Math.exp(-(((y + .02) / .05) ** 2)) * ss(clamp((x + .38) / .3));
const RU = { x: -.22, y: .62, rx: .46, ry: .36, rz: .32, th: .028, lv: .04 };
const rumen = grp(st, [RU.x, RU.y, 0]), soft = lumpy(.012, 4);
mesh(organ({ rx: RU.rx, ry: RU.ry, rz: RU.rz, th: RU.th, nY: 130, nA: 180, co: '#cf9887', ci: '#6f5339',
  fo: (x, y, z) => groove(x, y) + soft(x, y, z), fi: (x, y, z) => groove(x, y) + soft(x, y, z) - .016 * Math.pow(noise3(x * 48, y * 48, z * 48), 3) }), vc(phys(TIS)), rumen);
{ // what the rumen holds: a fibre mat floating on a brown-green liquid; gas above
  const a = [], rx = RU.rx - RU.th - .02, ry = RU.ry - RU.th - .02, t1 = Math.asin(RU.lv / ry);
  for (let i = 0; i <= 60; i++) { const t = -Math.PI / 2 + (t1 + Math.PI / 2) * i / 60; a.push([rx * Math.cos(t), ry * Math.sin(t)]); }
  a.push([0, RU.lv]);
  const g = lathe(a, 140), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, y, z) || 1e-6, k = 1 + (groove(x, y) + soft(x, y, z)) / r; p.setXYZ(i, x * k, y, z * k * RU.rz / RU.rx); }
  g.computeVertexNormals();
  mesh(g, phys({ color: '#5d5a30', rough: .2, cc: .8, ccr: .15, cut: 'st', mode: 4, cap: '#6c6838', capR: .4 }), rumen);
  const gs = [];
  for (let i = 0; i < 170; i++) {
    const L = .05 + .09 * h3(i, 1, 2), r = .0028 + .003 * h3(i, 2, 2), c = new THREE.CylinderGeometry(r, r * .7, L, 5, 1);
    c.rotateX(TAU * h3(i, 3, 2)); c.rotateZ(TAU * h3(i, 4, 2));
    let x, y, z, k = 0; do { x = (h3(i, 5, 2 + k) - .5) * .76; y = RU.lv - .01 + .075 * h3(i, 6, 2 + k); z = (h3(i, 7, 2 + k) - .5) * .5; k++; } while ((x / .38) ** 2 + (y / .27) ** 2 + (z / .25) ** 2 > 1 && k < 30);
    c.translate(x, y, z); gs.push(c);
  }
  mesh(mergeGeometries(gs), phys({ color: '#9da552', rough: .6, sheen: .3, cut: 'st', mode: 4, cap: '#b9bb6a', capR: .6 }), rumen);
}
const RE = { x: .3, y: .5, z: .03, r: .17 };
const ret = grp(st, [RE.x, RE.y, RE.z]);
mesh(organ({ rx: RE.r, ry: RE.r, rz: .15, th: .018, nY: 150, nA: 220, co: '#cf9887', ci: '#8f6c4d', fo: lumpy(.006, 7, 1),
  fi: (x, y, z, th, ph) => lumpy(.006, 7, 1)(x, y, z) - .013 * cellEdge(th * 37 / TAU, ph * 6.2) }), vc(phys(TIS)), ret);
const OM = { x: .53, y: .71, z: .06, r: .15 };
const om = grp(st, [OM.x, OM.y, OM.z]), omLeaves = grp(om);
mesh(organ({ rx: OM.r, ry: OM.r, rz: .13, th: .015, co: '#cf9887', ci: '#b49473', fo: lumpy(.006, 7, 2) }), vc(phys(TIS)), om);
for (let i = 0; i < 11; i++) {
  const x = -.11 + .022 * i, r = Math.sqrt(Math.max(0, .128 ** 2 - x * x)) * .96, g = new THREE.CylinderGeometry(r, r, .0045, 48); g.rotateZ(Math.PI / 2); g.scale(1, 1, .13 / .15);
  mesh(g, phys({ color: '#d2bb98', rough: .55, sheen: .3, cut: 'st', mode: 4, cap: '#e2cfb0', capR: .6 }), omLeaves, [x, 0, 0]);
}
const AB = { x: .44, y: .43, z: .04, a: -105 };
const ab = grp(st, [AB.x, AB.y, AB.z]); ab.rotation.z = deg(AB.a);
mesh(organ({ rx: .115, ry: .34, rz: .1, th: .014, nY: 140, nA: 120, co: '#cc8e82', ci: '#b24a40', fo: lumpy(.005, 6, 3),
  fi: (x, y, z, th) => lumpy(.005, 6, 3)(x, y, z) - .012 * Math.max(0, Math.sin(11 * th + y * 9)) ** 2,
  warp: w => { const s = (w.y + .34) / .68, k = 1 - .5 * s; w.x *= k; w.z *= k; w.y += .34; w.x -= .2 * s * s; } }), vc(phys(TIS)), ab);
const ES = { x: .14, y: .74, a: 35, L: 1.6 };
const es = grp(st, [ES.x, ES.y, 0]); es.rotation.z = deg(-ES.a);
mesh(tube(ES.L, .042, .011, '#cf9a8c', '#bf7a6e', 72), vc(phys(TIS)), es);
const bolus = mesh(displace(new THREE.IcosahedronGeometry(.03, 3), .005, 60, 4), phys({ color: '#76733a', rough: .5, cc: .4 }), st);
mesh(box(2.2, .06, .8, .2, .03, 0), base(), st);
for (const [x, y1] of [[-.22, .3], [.7, .25]]) mesh(cylY(.014, .06, y1, 24), phys({ ...MAT.steelDark(), rough: .5 }), st, [x, 0, -.02]);

// ── 3 · inside the rumen, magnified: plant fibres, the microbes that break them down, the wall that soaks up their acids
const mc = SCN.mc = grp(scene, [0, YS.mc, 0]);
const FIB = [[-1.2, .25, .05, 1.3, -.1, .1, .07], [-1.3, -.35, -.12, 1.2, .15, -.05, .06], [-.6, 1.0, .12, .7, -1.0, -.1, .055], [-1.4, .55, -.35, 1.4, .7, -.2, .065], [.2, -1.1, -.05, -.3, 1.1, .08, .05], [-1.3, -.8, .2, 1.3, -.5, -.15, .045]];
const fibres = FIB.map(([x0, y0, z0, x1, y1, z1, r], i) => {
  const a = V3(x0, y0, z0), b = V3(x1, y1, z1), L = a.distanceTo(b), g = new THREE.CylinderGeometry(r, r, L, 28, 60, true), p = g.attributes.position;
  for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), th = Math.atan2(z, x), q = 1 + .09 * Math.cos(9 * th + y * 2) + .25 * (noise3(x * 30, y * 8 + i, z * 30) - .5); p.setXYZ(k, x * q, y, z * q); }
  g.computeVertexNormals();
  const m = mesh(g, phys({ color: i % 2 ? '#a7ad5a' : '#b9b46e', rough: .55, sheen: .4, cc: .2 }), mc);
  m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize());
  return { m, a, b, r };
});
const wallZ = -.85;
mesh(displace(new THREE.PlaneGeometry(5, 4, 60, 48), .03, 3, 5), phys({ color: '#6a4c35', rough: .6, cc: .3 }), mc, [0, 0, wallZ]);
const NPA = 150, papG = new THREE.CapsuleGeometry(.045, .2, 4, 12); papG.translate(0, .145, 0); papG.rotateX(Math.PI / 2);
const pap = inst(papG, { color: '#7a5940', rough: .5, cc: .35, sheen: .3 }, NPA, mc), PAP = [];
for (let i = 0; i < NPA; i++) { const x = -2.1 + (i % 15) * .3 + .1 * (h3(i, 1, 3) - .5) + (Math.floor(i / 15) % 2) * .15, y = -1.5 + Math.floor(i / 15) * .32 + .1 * (h3(i, 2, 3) - .5), s = .8 + .4 * h3(i, 3, 3); PAP.push(V3(x, y, wallZ + .2 * s)); setI(pap, i, x, y, wallZ, s, .15 * (h3(i, 4, 3) - .5), .15 * (h3(i, 5, 3) - .5), 0); }
const NB = 330, bactG = new THREE.CapsuleGeometry(.012, .042, 4, 10), bact = inst(bactG, { color: '#ffffff', rough: .35, cc: .6, sheen: .4 }, NB, mc), BACT = [];
const BCOL = ['#dfe9e6', '#e9dbb8', '#d3dbe9', '#efe3d2', '#c9e3dc'];
for (let i = 0; i < NB; i++) {
  bact.setColorAt(i, C(BCOL[i % 5]));
  const f = i < 260 ? fibres[i % fibres.length] : null;
  BACT.push({ f, u: h3(i, 1, 4), th: TAU * h3(i, 2, 4), x: (h3(i, 3, 4) - .5) * 2.4, y: (h3(i, 4, 4) - .5) * 2.4, z: (h3(i, 5, 4) - .5) * .9, ph: TAU * h3(i, 6, 4) });
}
const protoG = new THREE.SphereGeometry(.085, 32, 20); protoG.scale(1, .62, .62);
const proto = [0, 1, 2].map(i => mesh(protoG, phys({ color: '#ece2d0', rough: .3, sheen: .7, cc: .6, opacity: .88 }), mc));
const NV = 110, vfa = inst(new THREE.SphereGeometry(.016, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(.55, 2.2, 1.9) }), NV, mc);

// ── 4 · a blood vessel, magnified and cut open lengthwise: red cells, and what the cow digested joining them
const bl = SCN.bl = grp(scene, [0, YS.bl, 0]); cutPlane('bl', 1e4);
const VR = .24;
mesh(alongX(tube(3.8, VR, .035, '#b65a52', '#7c2424', 96)), vc(phys({ rough: .25, cc: .8, ccr: .1, cut: 'bl', mode: 4, cap: '#cf7a6c', capR: .55 })), bl, [-1.9, 0, 0]);
const rbcG = (() => { const R = .05, a = [], n = 24, t = r => .011 * (.35 + 1.5 * (r / R) ** 2 - 1.15 * (r / R) ** 4); for (let i = 0; i <= n; i++) a.push([R * i / n, t(R * i / n)]); for (let i = n; i >= 0; i--) a.push([R * i / n, -t(R * i / n)]); return lathe(a, 40); })();
const NR = 190, rbc = inst(rbcG, { color: '#ad1a1f', rough: .32, cc: .7, ccr: .2, cut: 'bl', mode: 4, cap: '#c7383a', capR: .4 }, NR, bl);
const NN = 70, nut = inst(new THREE.SphereGeometry(.014, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(.55, 2.2, 1.9) }), NN, bl);

// ── 5 · the udder, a teaching model hanging from its mount, cut through the two quarters on one side
const ud = SCN.ud = grp(scene, [0, YS.ud, 0]); cutPlane('ud', 1e4); floorAt(YS.ud, 0, 6);
const UD = { y: .64, rx: .32, ry: .27, rz: .28, zc: .13 };
{
  const g = new THREE.SphereGeometry(1, 180, 140), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > .55) y = .55 + (y - .55) * .4;                                              // flat on top, where it meets the body
    const k = 1 - .07 * Math.exp(-((z / .12) ** 2)) * (1 - y) - .03 * Math.exp(-((x / .1) ** 2)) * (1 - y) + .02 * (noise3(x * 3, y * 3, z * 3) - .5);
    p.setXYZ(i, x * UD.rx * k, y * UD.ry, z * UD.rz * k);
  }
  g.computeVertexNormals();
  mesh(g, phys({ color: '#d7ad9a', rough: .5, sheen: .4, cc: .25, cut: 'ud', mode: 4, cap: '#ecc9b9', capR: .7 }), ud, [0, UD.y, 0]);
  mesh(box(.78, .03, .66, 0, UD.y + .165, 0), base(), ud); mesh(box(.04, .9, .04, 0, UD.y + .63, -.28), base(), ud);
}
const MILK = { color: '#f6f3ec', rough: .3, sheen: .3, cut: 'ud', mode: 4, cap: '#fbf9f4', capR: .5 };
const teatFill = [], cisterns = [];
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  const x = sx * .14, z = sz * UD.zc, y0 = .44;
  const tg = shell([[.026, 0], [.025, -.04], [.021, -.075], [.012, -.092], [.003, -.096]], .007, 48);
  mesh(tg, phys({ color: '#d9a798', rough: .45, sheen: .4, cc: .3, cut: 'ud', mode: 4, cap: '#e8bfae', capR: .6 }), ud, [x, y0, z]);
  if (sz > 0) {
    const f = mesh(lathe([[0, 0], [.018, 0], [.017, -.04], [.013, -.072], [0, -.078]], 40), phys(MILK), ud, [x, y0 + .002, z]); teatFill.push(f);
    const c = new THREE.SphereGeometry(1, 40, 28); c.scale(.07, .045, .05);
    cisterns.push(mesh(c, phys(MILK), ud, [x, y0 + .05, z]));
  }
}
const ductM = phys({ ...MILK, color: '#f1ebe0' }), lobM = phys({ color: '#efd3c6', rough: .5, sheen: .4, cut: 'ud', mode: 4, cap: '#f6e2d8', capR: .6 }), vesM = phys({ color: '#9c1d25', rough: .35, cc: .5, cut: 'ud', mode: 4, cap: '#bf2f38', capR: .5 });
const ENDS = [];
for (const sx of [-1, 1]) {
  const c0 = V3(sx * .14, .53, UD.zc);
  for (let b = 0; b < 3; b++) {
    const a1 = deg(-38 + 38 * b + 10 * (h3(b, sx, 5) - .5)), p1 = V3(c0.x + .09 * Math.sin(a1), c0.y + .09 * Math.cos(a1), UD.zc + .01 * (b - 1));
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([c0, c0.clone().lerp(p1, .5).add(V3(.01, 0, 0)), p1]), 16, .009, 10), ductM, ud);
    for (let c = 0; c < 3; c++) {
      const a2 = a1 + deg(-30 + 30 * c), p2 = V3(p1.x + .085 * Math.sin(a2), p1.y + .085 * Math.cos(a2), UD.zc + .015 * (h3(b, c, 6) - .5));
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p1, p1.clone().lerp(p2, .5).add(V3(0, .01, 0)), p2]), 12, .0055, 8), ductM, ud);
      ENDS.push(p2);
    }
  }
}
const lob = inst(new THREE.SphereGeometry(.015, 14, 10), lobM, ENDS.length * 11, ud);
ENDS.forEach((e, j) => { for (let i = 0; i < 11; i++) { const a = TAU * h3(i, j, 7), b = Math.acos(2 * h3(i, j, 8) - 1), r = .026 * Math.cbrt(h3(i, j, 9)); setI(lob, j * 11 + i, e.x + r * Math.sin(b) * Math.cos(a), e.y + .01 + r * Math.cos(b), e.z + r * Math.sin(b) * Math.sin(a), .8 + .4 * h3(i, j, 10)); } });
for (let i = 0; i < 9; i++) {                         // blood vessels coming down from the body and running between the lobules
  const x = (i - 4) * .065, pts = [V3(x * .6, UD.y + .2, UD.zc + .01), V3(x, .76, UD.zc + .02 * (h3(i, 1, 8) - .5)), V3(x * 1.15 + .02 * (h3(i, 2, 8) - .5), .62, UD.zc + .015), V3(x * 1.1, .52 + .03 * h3(i, 3, 8), UD.zc - .01)];
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, i % 3 ? .006 : .009, 10), vesM, ud);
}
const NDR = 8, drops = inst(new THREE.SphereGeometry(.007, 14, 10), { color: '#f8f6f0', rough: .15, cc: 1 }, NDR, ud);

// ── 6 · alveoli, magnified: sacs of milk-making cells around a duct, wrapped in muscle cells and capillaries; cut through the middle
const av = SCN.av = grp(scene, [0, YS.av, 0]); cutPlane('av', 1e4);
const AVC = V3(0, .92, 0), RA = .085, ALV = [];
for (let i = 0; i < 18; i++) {                       // the sacs sit on a dome around the end of the duct
  const y = 1 - 1.75 * (i + .5) / 18, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + .4;
  ALV.push(V3(AVC.x + .27 * r * Math.cos(a), AVC.y + .25 * y + .02, AVC.z + .27 * r * Math.sin(a)));
}
const NC = 120, cellG = new THREE.SphereGeometry(.0135, 10, 8); cellG.scale(1, .78, 1);
const cells = inst(cellG, { color: '#e3aea7', rough: .4, sheen: .5, cc: .3, cut: 'av', mode: 4, cap: '#efc7c0', capR: .6 }, ALV.length * NC, av);
const nucl = inst(new THREE.SphereGeometry(.005, 10, 8), { color: '#6b467a', rough: .4, cut: 'av', mode: 4, cap: '#8a5f9c', capR: .5 }, ALV.length * NC, av);
const lumen = inst(new THREE.SphereGeometry(1, 36, 24), { color: '#f6f3ec', rough: .3, sheen: .3, cut: 'av', mode: 4, cap: '#fbf9f4', capR: .5 }, ALV.length, av);
const myo = inst(new THREE.TorusGeometry(RA + .012, .0035, 6, 56), { color: '#b4514c', rough: .4, cc: .4, cut: 'av', mode: 4, cap: '#c8635d', capR: .5 }, ALV.length * 3, av);
const CELLDIR = []; for (let k = 0; k < NC; k++) { const y = 1 - 2 * (k + .5) / NC, r = Math.sqrt(1 - y * y), a = k * 2.39996; CELLDIR.push(V3(r * Math.cos(a), y, r * Math.sin(a))); }
const MYOQ = ALV.map((_, i) => [0, 1, 2].map(k => new THREE.Quaternion().setFromEuler(new THREE.Euler(TAU * h3(i, k, 11), TAU * h3(i, k, 12), TAU * h3(i, k, 13)))));
const avDuct = phys({ color: '#efe5da', rough: .35, sheen: .3, cut: 'av', mode: 4, cap: '#f7f1ea', capR: .5 });
mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, .05, 0), V3(.02, .45, 0), V3(0, .8, 0)]), 40, .03, 16), avDuct, av);
for (const c of ALV) mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, .8, 0), AVC.clone().lerp(c, .45), c]), 16, .012, 10), avDuct, av);
const capM = phys({ color: '#b0212b', rough: .35, cc: .5, cut: 'av', mode: 4, cap: '#c93a42', capR: .5 });
for (let i = 0; i < 12; i++) {
  const pts = []; for (let k = 0; k < 7; k++) { const j = (i * 3 + k) % ALV.length, c = ALV[j], d = CELLDIR[(i * 17 + k * 29) % NC]; pts.push(c.clone().addScaledVector(d, RA + .022)); }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .0055, 8), capM, av);
}
const NF = 220, fat = inst(new THREE.SphereGeometry(.0042, 10, 8), { color: '#f7ebc0', rough: .2, cc: 1 }, NF, av);
const NM = 26, avMilk = inst(new THREE.SphereGeometry(.016, 14, 10), { color: '#f8f6f0', rough: .2, cc: 1, cut: 'av', mode: 4, cap: '#fbf9f4' }, NM, av);

// ───────── the film runs on the narration's clock: t in seconds, 0 … EDIT ─────────
const R = (t, a, b) => ss(seg(t, a, b));
// shots: keys are [t, x, y, d, elevation, azimuth, ox, oy]; between two shots the camera travels to the next subject
const SH = [
  { S: .25, aper: 140, k: [[0, .0, YS.gm + .072, .78, 7, 24, 0, -230], [3.05, .0, YS.gm + .072, .72, 7, 18, 0, -230]] },
  { S: 1.5, k: [[3.65, .2, YS.st + .7, 8.2, 9, 18, 0, -40], [6.6, .2, YS.st + .68, 7.4, 8, 10, 0, -40], [7.4, -.2, YS.st + .62, 4.6, 7, 6, 0, -40], [11.1, -.2, YS.st + .62, 4.3, 7, 2, 0, -40]] },
  { S: 1.6, aper: 160, k: [[11.75, 0, YS.mc, 3.2, 4, 12, 0, -40], [17.2, 0, YS.mc, 2.7, 4, 4, 0, -40], [18.4, .1, YS.mc - .05, 3.0, 3, 22, 0, -40], [22.6, .1, YS.mc - .05, 2.8, 3, 26, 0, -40]] },
  { S: 1.5, k: [[23.1, .32, YS.st + .9, 5.6, 8, 14, 0, -40], [28.3, .32, YS.st + .9, 5.2, 8, 8, 0, -40], [29.2, .42, YS.st + .62, 3.3, 9, 10, 0, -40], [33.2, .42, YS.st + .62, 3.0, 9, 4, 0, -40], [34.0, .75, YS.st + .36, 3.8, 12, 6, 0, -40], [38.4, .75, YS.st + .36, 3.5, 12, 2, 0, -40]] },
  { S: 1.2, aper: 220, k: [[39.0, 0, YS.bl, 3.4, 6, 14, 0, -40], [42.5, 0, YS.bl, 3.0, 6, 8, 0, -40]] },
  { S: .9, k: [[43.0, 0, YS.ud + .62, 3.1, 6, 16, 0, -40], [44.3, 0, YS.ud + .6, 2.8, 5, 6, 0, -40], [48.6, 0, YS.ud + .6, 2.6, 5, 2, 0, -40]] },
  { S: .8, aper: 200, k: [[49.1, 0, YS.av + .9, 2.6, 6, 14, 0, -40], [54.9, 0, YS.av + .92, 2.0, 6, 6, 0, -40], [55.7, 0, YS.av + .92, 1.95, 6, 6, 0, -40], [58.6, 0, YS.av + .92, 1.8, 6, 2, 0, -40]] },
  { S: .6, k: [[59.1, .14, YS.ud + .43, 1.4, 3, 8, 0, -40], [61.9, .14, YS.ud + .41, 1.25, 3, 4, 0, -40]] },
  { S: .25, aper: 140, k: [[62.5, .0, YS.gm + .07, .8, 8, 26, 0, -40], [68.75, .0, YS.gm + .07, .72, 8, 18, 0, -40]] },
];
function camAt(t) {
  let A, B, u, S, aper = 300;
  for (let i = 0; i < SH.length; i++) {
    const k = SH[i].k, nx = SH[i + 1];
    if (t <= k[k.length - 1][0] || !nx) {
      let j = 0; while (j < k.length - 2 && t > k[j + 1][0]) j++;
      A = k[j]; B = k[j + 1] ?? k[j]; u = ss(seg(t, A[0], B[0])); S = SH[i].S; aper = SH[i].aper ?? 300; break;
    }
    if (t < nx.k[0][0]) { A = k[k.length - 1]; B = nx.k[0]; u = eio(seg(t, A[0], B[0])); S = Math.exp(lerp(Math.log(SH[i].S), Math.log(nx.S), u)); aper = lerp(SH[i].aper ?? 300, nx.aper ?? 300, u); break; }
  }
  const v = i => lerp(A[i], B[i], u), tg = V3(v(1), v(2), 0);
  const d = Math.exp(lerp(Math.log(A[3]), Math.log(B[3]), u));
  lights(tg, S, v(5)); setCam(tg, d, v(4), v(5), 26, v(6), v(7), aper);
}

const ES_D = V3(Math.sin(deg(ES.a)), Math.cos(deg(ES.a)), 0), YAX = V3(0, 1, 0), _d = V3(0, 0, 1), _e1 = V3(), _e2 = V3(), _v = V3(), _w = V3();
const CELLQ = CELLDIR.map(d => new THREE.Quaternion().setFromUnitVectors(YAX, d));
const BPOS = BACT.map(() => V3()), NPOS = Array.from({ length: NN }, () => V3());
function state(t) {
  TIME.value = t;
  // 2 · the stomach is cut open; the cud goes up the oesophagus and comes back down; the omasum's leaves press
  CUTS.st.set(t < 4.3 ? 1e4 : lerp(.45, 0, eio(seg(t, 4.3, 5.4))));
  const s = t < 26.3 ? lerp(-.12, 1.75, eio(seg(t, 23.6, 25.3))) : lerp(1.75, -.12, eio(seg(t, 26.3, 27.9)));
  bolus.visible = t > 23.4 && t < 28.1; bolus.position.set(ES.x + ES_D.x * s, ES.y + ES_D.y * s, 0); bolus.scale.setScalar(t < 26 ? 1 : .82); bolus.rotation.set(t * .7, t * .4, 0);
  omLeaves.scale.x = 1 - .1 * Math.max(0, Math.sin((t - 30.4) * 4.4)) * R(t, 30.2, 30.8) * (1 - R(t, 32.8, 33.4));
  // 3 · in the rumen: the fibres thin as the microbes eat; the acids they make go into the wall
  const kf = 1 - .2 * R(t, 12.4, 17.4);
  for (const f of fibres) f.m.scale.set(kf, 1, kf);
  BACT.forEach((b, i) => {
    if (b.f) {
      const f = b.f, L = f.a.distanceTo(f.b); _d.copy(f.b).sub(f.a).normalize();
      _e1.crossVectors(_d, V3(0, 0, 1)); if (_e1.lengthSq() < 1e-4) _e1.set(1, 0, 0); _e1.normalize(); _e2.crossVectors(_d, _e1);
      const u = b.u + .006 * Math.sin(t * 1.3 + b.ph), th = b.th + .15 * Math.sin(t * .9 + b.ph), rr = f.r * kf + .02;
      BPOS[i].copy(f.a).addScaledVector(_d, L * u).addScaledVector(_e1, rr * Math.cos(th)).addScaledVector(_e2, rr * Math.sin(th));
      _v.copy(_d).addScaledVector(_e1, .3 * Math.sin(b.ph + t)).normalize(); setIQ(bact, i, BPOS[i], _q.setFromUnitVectors(YAX, _v), 1);
    } else {
      BPOS[i].set(b.x + .06 * Math.sin(t * .5 + b.ph), b.y + .05 * Math.cos(t * .4 + b.ph), b.z + .04 * Math.sin(t * .3 + b.ph));
      setI(bact, i, BPOS[i].x, BPOS[i].y, BPOS[i].z, 1, t * .6 + b.ph, b.ph * 2, t * .4);
    }
  });
  bact.instanceMatrix.needsUpdate = true;
  proto.forEach((p, i) => { p.position.set([-.55, .6, .15][i] + .05 * (t - 12) * (i - 1), [.35, -.3, .75][i] + .03 * Math.sin(t * .6 + i), [.28, .25, -.25][i]); p.rotation.set(.3 * i, t * .3 + i, .2 * Math.sin(t + i)); });
  for (let i = 0; i < NV; i++) {
    const f = fibres[i % fibres.length], v = seg(t, 18.0 + 2.8 * h3(i, 1, 12), 19.7 + 2.8 * h3(i, 1, 12)), on = v > 0 && v < 1 && t < 22.6;
    _v.copy(f.a).lerp(f.b, .15 + .7 * h3(i, 2, 12)); _w.copy(PAP[(i * 7) % NPA]);
    const k = eio(v); _v.lerp(_w, k); _v.x += .04 * Math.sin(v * 9 + i); _v.y += .04 * Math.cos(v * 7 + i);
    setI(vfa, i, _v.x, _v.y, _v.z, on ? 1 - .7 * ss(seg(v, .8, 1)) : 0);
  }
  vfa.instanceMatrix.needsUpdate = true;
  // 4 · blood: red cells stream along the vessel; what the gut absorbed joins them
  CUTS.bl.set(t < 39.1 ? 1e4 : lerp(.3, 0, eio(seg(t, 39.1, 39.8))));
  for (let i = 0; i < NR; i++) {
    const a = TAU * h3(i, 1, 14), rr = .19 * Math.sqrt(h3(i, 2, 14)), sp = .6 * (1 - .55 * (rr / VR) ** 2), x = ((h3(i, 3, 14) * 3.6 + sp * t) % 3.6) - 1.8;
    setI(rbc, i, x, rr * Math.cos(a), rr * Math.sin(a), .9 + .2 * h3(i, 4, 14), t * .8 + i, i * 1.3, t * .5 + i);
  }
  rbc.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < NN; i++) {
    const t0 = 39.2 + 2.2 * h3(i, 1, 15), v = eio(seg(t, t0, t0 + .9)), a = TAU * h3(i, 2, 15), rr = .17 * Math.sqrt(h3(i, 3, 15)), x0 = -1.2 + 2.4 * h3(i, 4, 15);
    NPOS[i].set(x0 + .5 * Math.max(0, t - t0 - .9) + .1 * v, lerp(.2, rr * Math.cos(a), v), lerp(-.05, rr * Math.sin(a), v));
    setI(nut, i, NPOS[i].x, NPOS[i].y, NPOS[i].z, t > t0 && t < 42.7 ? 1 : 0);
  }
  nut.instanceMatrix.needsUpdate = true;
  // 5 · the udder is cut open; before milking the milk comes down into the cisterns and the teats
  CUTS.ud.set(t < 43.4 ? 1e4 : lerp(.45, UD.zc, eio(seg(t, 43.4, 44.3))));
  const fill = R(t, 58.8, 60.6);
  cisterns.forEach(c => c.scale.setScalar(.7 + .3 * fill)); teatFill.forEach(f => { f.scale.y = .15 + .85 * fill; f.visible = fill > .01; });
  for (let i = 0; i < NDR; i++) { const u = ((t - 60.7) * .9 + i / NDR) % 1, on = t > 60.7 && t - 60.7 > i / NDR / .9; setI(drops, i, .14, .344 - .3 * u * u, UD.zc, on ? 1 : 0); }
  drops.instanceMatrix.needsUpdate = true;
  // 6 · the alveoli: milk builds up inside the sacs; at milking the muscle cells around them squeeze it out into the duct
  CUTS.av.set(t < 49.4 ? 1e4 : lerp(.4, 0, eio(seg(t, 49.4, 50.3))));
  const sq = R(t, 56.0, 56.8) * (1 - R(t, 58.1, 58.7)), kA = 1 - .13 * sq * (.85 + .15 * Math.sin(t * 9)), lf = R(t, 50.6, 55.4);
  ALV.forEach((c, i) => {
    for (let k = 0; k < NC; k++) { const j = i * NC + k, dd = CELLDIR[k]; _v.copy(c).addScaledVector(dd, RA * kA); setIQ(cells, j, _v, CELLQ[k], 1); _v.copy(c).addScaledVector(dd, RA * kA - .0015); setIQ(nucl, j, _v, CELLQ[k], 1); }
    setI(lumen, i, c.x, c.y, c.z, (RA - .012) * kA * (.4 + .6 * lf) * (1 - .25 * sq));
    for (let k = 0; k < 3; k++) setIQ(myo, i * 3 + k, c, MYOQ[i][k], kA);
  });
  for (const m of [cells, nucl, lumen, myo]) m.instanceMatrix.needsUpdate = true;
  tint(myo.material, '#b4514c', '#e0675c', sq, '#c8635d', '#e8786c');
  for (let j = 0; j < NF; j++) {
    const c = ALV[j % ALV.length], t0 = 50.6 + 4.4 * h3(j, 1, 16), v = seg(t, t0, t0 + .9), dd = CELLDIR[(j * 13) % NC];
    _v.copy(c).addScaledVector(dd, (RA - .014) * kA * (1 - .7 * eio(v)));
    setI(fat, j, _v.x, _v.y, _v.z, v > 0 && v < 1 && t < 56 ? 1 : 0);
  }
  fat.instanceMatrix.needsUpdate = true;
  for (let j = 0; j < NM; j++) { const u = ((t - 56.4) * .45 + j / NM) % 1, on = t > 56.4 && t < 58.9 && (t - 56.4) * .45 > j / NM - 1; setI(avMilk, j, .012 * Math.sin(j * 2.3), .8 - .72 * u, 0, on ? .9 + .3 * h3(j, 1, 17) : 0); }
  avMilk.instanceMatrix.needsUpdate = true;
}

// ───────── text layer: Thin Section (brand.css) ─────────
const STAIN = '#35BFA9'; document.documentElement.style.setProperty('--stain', STAIN);
const MARK = `<svg class="mk" viewBox="0 0 132 44" width="66" height="22"><rect x="2" y="2" width="128" height="40" rx="2.5" fill="rgba(241,239,233,.08)" stroke="#F1EFE9" stroke-width="3.6"/><path fill-rule="evenodd" fill="${STAIN}" d="M31.6 22a18.4 12.4 0 1 0 36.8 0a18.4 12.4 0 1 0 -36.8 0zM42 22a8 4.2 0 1 1 16 0a8 4.2 0 1 1 -16 0z"/><rect x="94" y="3.6" width="34.4" height="36.8" fill="#F1EFE9"/><rect x="94" y="3.6" width="5.6" height="36.8" fill="${STAIN}"/></svg>`;
div('', '', { position: 'absolute', left: 0, top: 0, width: '1920px', height: '250px', background: 'linear-gradient(rgba(11,12,14,.74), rgba(11,12,14,.5) 140px, rgba(11,12,14,0))' });
const scrim = div('', '', { position: 'absolute', left: 0, top: 0, width: '1300px', height: '1080px', background: 'linear-gradient(90deg, rgba(11,12,14,.68), rgba(11,12,14,.42) 58%, rgba(11,12,14,0))' });
div('brand', `${MARK}<span class="wm"><i>Thin</i><b>Section</b></span><span class="no">Field to table · 3/3</span>`);
const hookEl = div('hook', HOOK);
const KICKS = [[3.7, 11.2, '01', "A cow's stomach · teaching model"], [11.8, 22.6, '02', 'Inside the rumen'], [23.1, 28.4, '03', 'Chewing the cud'], [28.8, 33.4, '04', 'Reticulum and omasum'],
  [33.8, 38.5, '05', 'Abomasum'], [39.0, 42.6, '06', 'A blood vessel'], [43.0, 48.7, '07', 'The udder, cut open'], [49.1, 58.7, '08', 'Alveoli · magnified'], [59.1, 62.0, '09', 'Teat']]
  .map(([a, b, n, h]) => ({ a, b, d: div('fig', `<b>Fig. ${n}</b>&nbsp;&nbsp;${h}`) }));
const LW = (g, x, y, z = 0) => () => g.localToWorld(V3(x, y, z));
const ALV0 = ALV.reduce((b, c, i) => (Math.abs(c.z) < Math.abs(ALV[b].z) && c.x > 0 ? i : b), 0), ALV1 = ALV.reduce((b, c, i) => (Math.abs(c.z) < Math.abs(ALV[b].z) && c.x < 0 ? i : b), 1);
const LAB = [
  { id: 'rumen', plate: 1, i: '01', name: 'Rumen', sub: 'a fermentation vat', on: 7.6, out: 10.9, at: LW(rumen, -.1, -.1, -.03), pin: [420, 1160] },
  { id: 'microbes', i: '01', name: 'Microbes', sub: 'bacteria, protozoa', on: 12.2, out: 17.2, at: () => mc.localToWorld(BPOS[5].clone()), pin: [1000, 470] },
  { id: 'fibre', plate: 1, i: '02', name: 'Plant fibre', sub: 'cellulose', on: 13.2, out: 17.2, at: () => mc.localToWorld(fibres[1].a.clone().lerp(fibres[1].b, .7)), pin: [440, 1160] },
  { id: 'wall', i: '01', name: 'Rumen wall', sub: 'soaks up the acids', on: 18.8, out: 22.3, at: () => mc.localToWorld(PAP[67].clone()), pin: [1000, 470] },
  { id: 'oes', i: '01', name: 'Oesophagus', sub: 'up to the mouth and back', on: 23.7, out: 28.1, at: LW(es, 0, .9, 0), pin: [440, 470] },
  { id: 'ret', plate: 1, i: '02', name: 'Reticulum', sub: 'honeycomb lining', on: 29.2, out: 33.2, at: LW(ret, -.02, -.06, -.01), pin: [400, 1160] },
  { id: 'om', i: '03', name: 'Omasum', sub: 'its leaves take up water', on: 30.8, out: 33.2, at: LW(om, .02, .03, -.06), pin: [1000, 470] },
  { id: 'ab', i: '04', name: 'Abomasum', sub: 'acid and enzymes', on: 34.2, out: 38.2, at: LW(ab, .01, .3, -.02), pin: [1000, 470] },
  { id: 'rbc', plate: 1, i: '01', name: 'Red blood cells', sub: '', on: 39.6, out: 42.3, at: () => bl.localToWorld(V3(.25, -.12, -.08)), pin: [1000, 1160] },
  { id: 'nut', i: '02', name: 'Nutrients', sub: 'from the gut', on: 40.3, out: 42.3, at: () => bl.localToWorld(NPOS[3].clone()), pin: [440, 470] },
  { id: 'ves', i: '01', name: 'Blood vessels', sub: '', on: 44.4, out: 48.3, at: LW(ud, -.13, .76, UD.zc), pin: [440, 470] },
  { id: 'duct', plate: 1, i: '02', name: 'Milk ducts', sub: '', on: 45.2, out: 48.3, at: LW(ud, .19, .62, UD.zc), pin: [1000, 1160] },
  { id: 'alv', plate: 1, i: '01', name: 'Alveolus', sub: 'milk-making cells', on: 50.4, out: 55.1, at: () => av.localToWorld(ALV[ALV0].clone().add(V3(0, 0, 0))), pin: [1000, 1160] },
  { id: 'cap', plate: 1, i: '02', name: 'Capillaries', sub: 'bring the blood', on: 51.6, out: 55.1, at: () => av.localToWorld(ALV[ALV1].clone().add(V3(-RA - .02, 0, 0))), pin: [440, 470] },
  { id: 'myo', i: '01', name: 'Muscle cells', sub: 'squeeze the sac', on: 56.2, out: 58.5, at: () => av.localToWorld(ALV[ALV0].clone().add(V3(RA + .01, .02, 0))), pin: [1000, 470] },
  { id: 'cist', plate: 1, i: '01', name: 'Teat cistern', sub: 'fills before milking', on: 59.6, out: 61.7, at: LW(ud, .14, .4, UD.zc), pin: [440, 1160] },
].map(l => {
  const box = div('lab r' + (l.plate ? ' p' : ''), `<span class="i">${l.i}</span><div class="n">${l.name}</div>${l.sub ? `<div class="s">${l.sub}</div>` : ''}`);
  const NS = 'http://www.w3.org/2000/svg', ln = document.createElementNS(NS, 'line'), c1 = document.createElementNS(NS, 'circle'), c2 = document.createElementNS(NS, 'circle');
  ln.setAttribute('stroke', 'rgba(241,239,233,.72)'); ln.setAttribute('stroke-width', '1.6');
  c1.setAttribute('r', 5); c1.setAttribute('fill', '#f1efe9'); c2.setAttribute('fill', 'none'); c2.setAttribute('stroke', STAIN); c2.setAttribute('stroke-width', '1.8');
  svg.append(ln, c1, c2); return { ...l, box, ln, c1, c2 };
});
const TAGS = [{ h: '≈ <b>100 litres</b>', on: 8.2, out: 10.9 }, { h: 'up to <b>70%</b> of its energy', on: 19.4, out: 22.3 }, { h: '<b>8–9 hours</b> a day', on: 26.6, out: 28.2 },
  { h: '<b>500 L</b> of blood · <b>1 L</b> of milk', on: 44.0, out: 48.3 }, { h: 'hormone: <b>oxytocin</b>', on: 56.2, out: 58.5 }].map(g => ({ ...g, d: div('chip', g.h, { left: 'auto', right: '96px', top: '58px' }) }));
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

function frame(t) { WT = t;
  state(t); camAt(t);
  for (const k in SCN) SCN[k].visible = Math.abs(camera.position.y - SCN[k].position.y) < 6;     // draw only the scene the camera is at
  scene.updateMatrixWorld(true); post.composer.render(); overlay(t);
}
const S0 = +(Q.get('s0') || 0), S1 = +(Q.get('s1') || EDIT);          // ?s0=&s1= renders a slice of the film
window.DUR = S1 - S0;
window.render = u => frame(S0 + u);

// ───────── sound and cue events, on the film's clock (read by mix_003.py) ─────────
{
  const ev = [], at = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o }), rnd = (t, k) => h3(t, k, 1);
  at(.2, 'bed', { t1: 3.2, lo: 2500, hi: 8000, v: .02 });                                                         // grass, open air
  for (const a of [3.1, 11.15, 22.65, 38.45, 42.55, 48.65, 58.65, 61.95]) at(a - .05, 'whoosh', { d: 1.0, v: .7 }); // the camera moves to the next subject
  at(4.3, 'cut'); at(4.35, 'slide', { v: .5 });                                                                    // the model is cut open
  at(5.0, 'bed', { t1: 11.1, lo: 60, hi: 380, v: .06, mod: .45 }); at(23.2, 'bed', { t1: 38.3, lo: 60, hi: 380, v: .05, mod: .45 });   // the rumen at work: a slow low gurgle
  at(11.8, 'bed', { t1: 22.6, lo: 300, hi: 2200, v: .035, mod: .9 });                                             // magnified fluid
  for (let t = 12.0; t < 22.4; t += .55) at(t + .25 * rnd(t, 1), 'plop', { v: .18 + .2 * rnd(t, 2), pan: (rnd(t, 3) - .5) * .8 });   // gas bubbles
  for (let t = 18.1; t < 22.2; t += .32) at(t + .1 * rnd(t, 4), 'tick', { v: .25 + .2 * rnd(t, 5), pan: (rnd(t, 6) - .5) * .6 });   // the acids going into the wall
  at(23.6, 'lift', { v: .6 }); for (let t = 25.4; t < 26.3; t += .3) at(t, 'roll', { v: .3 }); at(26.3, 'lift', { v: .45 });    // the cud goes up, is chewed, comes down
  for (let t = 30.4; t < 33.0; t += .71) at(t, 'plop', { v: .2, pan: .2 });                                        // the omasum presses
  for (let t = 39.2; t < 42.5; t += .82) { at(t, 'beat', { v: .8 }); at(t + .28, 'beat', { v: .5 }); }             // a heartbeat in the vessel
  at(39.1, 'cut', { v: .5 }); at(39.2, 'bed', { t1: 42.5, lo: 120, hi: 900, v: .05, mod: 1.2 });
  at(43.4, 'cut', { v: .6 }); at(49.4, 'cut', { v: .5 });
  for (let t = 50.8; t < 55.6; t += .45) at(t + .15 * rnd(t, 7), 'tick', { v: .15 + .15 * rnd(t, 8), pan: (rnd(t, 9) - .5) * .6 });  // milk droplets forming
  at(56.0, 'squeeze'); at(56.4, 'pour', { t1: 58.6 });
  for (let t = 60.75; t < 61.9; t += 1 / .9 / NDR * 2) at(t, 'plop', { v: .3, pan: .15 });                        // drops at the teat
  at(62.4, 'bed', { t1: 68.4, lo: 2500, hi: 8000, v: .02 });
  for (const l of LAB) at(l.on, 'label', { id: l.id });
  for (const c of CUES) ev.push({ t: c.t0, type: 'sub', t1: c.t1, text: c.text });
  window.EV = ev.sort((a, b) => a.t - b.t);
}
Promise.all(['600 100px "Newsreader"', '280 34px "Newsreader"', 'italic 500 100px "Newsreader"', '580 54px "Newsreader"', '600 50px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f))).then(() => { frame(S0); window.READY = true; });
