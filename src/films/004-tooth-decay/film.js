// Thin Section No. 004 — How does sugar put a hole in a tooth? Enamel, plaque, the acid attack and the decay, on a molar cut open (60.29 s; the end card is a separate scene).
// The toolkit below (renderer, studio, cut faces, geometry, text helpers) is the one No. 001 to No. 003 use.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from '/core/three/post.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EDIT, HOOK, CAPS, CUES } from './narration.js';
import { toothGeometry, toothSDF, toothMat, LES } from './tooth.js';

const Q = new URLSearchParams(location.search);
const W = 1080, H = 1920, TAU = Math.PI * 2;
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
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
  const gr = g.createRadialGradient(540, 860, 80, 540, 960, 1500);
  gr.addColorStop(0, '#383a3e'); gr.addColorStop(.45, '#232528'); gr.addColorStop(1, '#0c0d0f');
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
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
    const r = R * (.5 + .8 * h3(i, seed, 1)), ico = new THREE.IcosahedronGeometry(r, 5); ico.deleteAttribute('normal'); ico.deleteAttribute('uv');
    const g = displace(mergeVertices(ico), r * .35, 3 / r, i + seed);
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
  camera.fov = fov; camera.lookAt(tgt); camera.near = d * .05; camera.far = d * 12;
  camera.setViewOffset(W, H, ox, oy, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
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

// ═════════════════════════ No. 004 · HOW DOES SUGAR PUT A HOLE IN A TOOTH? ═════════════════════════
// The molar is a teaching model: true in its layers and proportions, not to the millimetre. Plaque, bacteria and the enamel rods are shown very magnified.
const YS = { gm: 0, th: -10, mg: -20 };
const SCN = {};                                 // the scenes, hidden when the camera is elsewhere
const TG = toothGeometry(150);                 // the molar's surface, in tooth units (1 ≈ 9 mm)
{ let y = 1; while (y > 0 && toothSDF(LES.x, y, LES.z) > 0) y -= .002; LES.top = y; }   // the floor of the central fissure, where the decay starts

const toothMatF = (cut, les, ls = 1) => toothMat(cut ? CUTS[cut] : null, les, ls, TIME);
const toothMesh = (parent, mat, K) => { const m = mesh(TG, mat, parent); m.scale.setScalar(K); return m; };
const fixInv = m => { m.updateWorldMatrix(true, false); m.material.userData.U.uInv.value.copy(m.matrixWorld).invert(); };

// ── 1 · a molar, life size, lying beside sugar cubes
const gm = SCN.gm = grp(scene, [0, YS.gm, 0]); floorAt(YS.gm, 0, .8);
const KG = .009, LESG = { value: new THREE.Vector4() };
const gmT = grp(gm, [-.004, 1.31 * KG, 0]); gmT.rotation.y = deg(-25);          // standing on its roots, crown up
const gTooth = toothMesh(gmT, toothMatF(null, LESG, 2.4), KG);
{
  const sug = phys({ color: '#f6f4ee', rough: .62, sheen: .5, sheenRoughness: .4, cc: .25, ccr: .5 });
  const cube = s => displace(new RoundedBoxGeometry(s, s, s, 3, s * .1), s * .012, 400, 3);
  mesh(cube(.016), sug, gm, [.024, .008, -.012], [0, deg(28), 0]);
  mesh(cube(.016), sug, gm, [.022, .0242, -.013], [deg(2), deg(41), deg(-3)]);
  mesh(cube(.016), sug, gm, [.006, .008, -.034], [0, deg(-14), 0]);
  const NS = 260, cr = inst(new THREE.BoxGeometry(1, 1, 1), { color: '#ffffff', rough: .2, cc: 1, ccr: .05 }, NS, gm);
  for (let i = 0; i < NS; i++) {
    const a = TAU * h3(i, 1, 21), d = .006 + .03 * Math.sqrt(h3(i, 2, 21)), s = .0006 + .0006 * h3(i, 3, 21);
    setI(cr, i, .018 + Math.cos(a) * d * 1.2, s / 2, -.01 + Math.sin(a) * d * .8, s, TAU * h3(i, 4, 21), TAU * h3(i, 5, 21), TAU * h3(i, 6, 21));
  }
}

// ── 2 · the same molar as a teaching model, ≈ 1 m tall, on a stand; cut through the middle, front to back
const th = SCN.th = grp(scene, [0, YS.th, 0]); cutPlane('th', 1e4); floorAt(YS.th, 0, 12);
const KT = .42, TO = V3(0, .06 + .12 + 1.32 * KT, 0), LEST = { value: new THREE.Vector4() };
const tTooth = toothMesh(th, toothMatF('th', LEST), KT); tTooth.position.copy(TO);
const TW = (x, y, z = 0) => V3(x * KT, y * KT + TO.y + YS.th, z * KT);
mesh(box(1.1, .06, .8, 0, .03, 0), phys({ color: '#232527', rough: .9 }), th);
mesh(cylY(.012, .06, .2, 24), phys({ ...MAT.steelDark(), rough: .5 }), th, [-.35 * KT, 0, 0]);
mesh(cylY(.012, .06, .2, 24), phys({ ...MAT.steelDark(), rough: .5 }), th, [.22 * KT, 0, 0]);

// ── 3 · the enamel surface, magnified: hexagonal rods of mineral; plaque on top, its bacteria, the sugar they eat, the acid they make
const mg = SCN.mg = grp(scene, [0, YS.mg, 0]);
const ROD = [], RS = .13, RR = .07;
for (let j = 0; j < 11; j++) for (let i = 0; i < 17; i++) {
  const x = -1.04 + i * RS + (j % 2) * RS / 2, z = .42 - j * RS * .866;
  ROD.push({ x, z, h: h3(i, j, 31), w: (.5 + .5 * h3(i, j, 32)) * (.45 + .55 * Math.exp(-((x / .75) ** 2) - (((z + .12) / .6) ** 2))) });
}
const rodG = new THREE.CylinderGeometry(RR * .97, RR * .97, 1, 6, 1); rodG.translate(0, .5, 0); rodG.rotateY(Math.PI / 6);
const rods = inst(rodG, { color: '#ffffff', rough: .38, cc: .45, ccr: .2, sheen: .3 }, ROD.length, mg);
const matrixSlab = mesh(box(2.06, 1, 1.1, .03, -.5, -.19), phys({ color: '#8d8679', rough: .7 }), mg);
const NCH = 56, BAC = [];
for (let c = 0; c < NCH; c++) {
  const n = 4 + Math.floor(5 * h3(c, 1, 33)); let x = (h3(c, 2, 33) - .5) * 1.4, z = -.62 + .86 * h3(c, 3, 33), y = .04 + .11 * h3(c, 4, 33), a = TAU * h3(c, 5, 33);
  const t0 = 13.4 + 2.2 * h3(c, 6, 33);
  for (let k = 0; k < n; k++) { BAC.push({ x, y, z, t0, c }); a += .5 * (h3(c, k, 34) - .5); x += Math.cos(a) * .05; z += Math.sin(a) * .05; y += .012 * (h3(c, k, 35) - .5); }
}
const bac = inst(new THREE.SphereGeometry(.026, 18, 12), { color: '#ffffff', rough: .35, cc: .5, sheen: .5 }, BAC.length, mg);
const BCOL = C('#a9c95e');
const plaque = mesh(lumps(46, .11, [.78, .035, .5], 7), phys({ color: '#d6c896', rough: .5, cc: .35, ccr: .3, sheen: .5, opacity: .5 }), mg, [0, .07, -.2]);
plaque.material.depthWrite = false; plaque.renderOrder = 2; plaque.castShadow = false;
const SUG = [], BURST = [18.3, 35.75, 37.05, 38.35];
for (let i = 0; i < 64; i++) { const b = i < 34 ? 0 : 1 + (i % 3); SUG.push({ b, t0: BURST[b] + (b ? .55 : 1.5) * h3(i, 1, 36), x: (h3(i, 2, 36) - .5) * 1.3, z: -.6 + .75 * h3(i, 3, 36), r: TAU * h3(i, 4, 36) }); }
const sugar = inst(new RoundedBoxGeometry(.042, .042, .042, 2, .006), { color: '#fbfaf6', rough: .25, cc: 1, ccr: .05 }, SUG.length, mg);
const glow = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
const NA = 160, ACID = [];
for (let i = 0; i < NA; i++) { const late = i >= 110; ACID.push({ s: BAC[(i * 7) % BAC.length], t0: late ? 35.9 + 3.1 * h3(i, 1, 37) : 19.4 + 8.4 * h3(i, 1, 37), rod: (i * 13) % ROD.length }); }
const acid = inst(new THREE.SphereGeometry(.013, 10, 8), glow(2.6, .55, .2), NA, mg);
const FRONT = ROD.map((r, i) => i).filter(i => ROD[i].z > -.1);
const NI = 120, ION = [];
for (let i = 0; i < NI; i++) ION.push({ rod: FRONT[(i * 11) % FRONT.length], ca: i % 2 === 0, back: h3(i, 1, 38) < .6, t0: 28.6 + 2.6 * h3(i, 2, 38), t1: 32.5 + 2.2 * h3(i, 3, 38), t2: 36.0 + 3.0 * h3(i, 4, 38), a: TAU * h3(i, 5, 38), hgt: .35 + .55 * h3(i, 6, 38) });
const caI = inst(new THREE.SphereGeometry(.02, 14, 10), glow(2.2, 1.9, .9), NI / 2, mg), poI = inst(new THREE.TetrahedronGeometry(.027), glow(1.7, .75, 2.2), NI / 2, mg);
const NFL = 60, FL = [];
for (let i = 0; i < NFL; i++) FL.push({ rod: FRONT[(i * 7) % FRONT.length], t0: 32.3 + 2.0 * h3(i, 1, 39), x: (h3(i, 2, 39) - .5) * .5 });
const fluo = inst(new THREE.SphereGeometry(.016, 12, 8), glow(.45, 2.3, .95), NFL, mg);

// ───────── the film runs on the narration's clock: t in seconds, 0 … EDIT ─────────
const R = (t, a, b) => ss(seg(t, a, b));
const LW0 = TW(LES.x, LES.top, 0);
// shots: keys are [t, x, y, d, elevation, azimuth, ox, oy]; between two shots the camera travels to the next subject. Depth of field: aperture ∝ distance, so the subject stays sharp
const SH = [
  { S: .05, k: [[0, -.004, YS.gm + .0095, .118, 10, 32, 0, -230], [3.1, -.004, YS.gm + .0095, .106, 12, 24, 0, -230]] },
  { S: 1.1, k: [[3.75, 0, YS.th + .66, 4.5, 8, 20, 0, -40], [8.15, 0, YS.th + .7, 3.9, 7, 6, 0, -40]] },
  { S: 1.6, k: [[8.75, 0, YS.mg - .36, 2.9, 15, -26, 0, -40], [12.6, 0, YS.mg - .33, 2.55, 15, -15, 0, -40], [13.3, 0, YS.mg - .02, 2.7, 30, -8, 0, -40], [22.4, 0, YS.mg - .02, 2.3, 27, 6, 0, -40],
    [23.0, .1, YS.mg - .08, 1.95, 14, 10, 0, -40], [35.1, .1, YS.mg - .06, 1.7, 13, 2, 0, -40], [35.7, 0, YS.mg - .02, 2.25, 24, -4, 0, -40], [39.35, 0, YS.mg - .02, 2.05, 24, -10, 0, -40]] },
  { S: .8, k: [[40.0, LW0.x, LW0.y, 1.75, 42, 12, 0, -40], [43.5, LW0.x, LW0.y, 1.5, 38, 4, 0, -40], [44.2, 0, YS.th + .9, 2.1, 4, 4, 0, -40], [49.0, 0, YS.th + .88, 1.9, 4, 0, 0, -40],
    [49.6, 0, YS.th + .82, 2.5, 5, 0, 0, -40], [54.0, 0, YS.th + .8, 2.3, 5, -4, 0, -40]] },
  { S: .05, k: [[55.1, -.004, YS.gm + .013, .1, 40, -40, 0, -40], [EDIT, -.004, YS.gm + .014, .082, 48, -50, 0, -40]] },
];
function camAt(t) {
  let A, B, u, S;
  for (let i = 0; i < SH.length; i++) {
    const k = SH[i].k, nx = SH[i + 1];
    if (t <= k[k.length - 1][0] || !nx) {
      let j = 0; while (j < k.length - 2 && t > k[j + 1][0]) j++;
      A = k[j]; B = k[j + 1] ?? k[j]; u = ss(seg(t, A[0], B[0])); S = SH[i].S; break;
    }
    if (t < nx.k[0][0]) { A = k[k.length - 1]; B = nx.k[0]; u = eio(seg(t, A[0], B[0])); S = Math.exp(lerp(Math.log(SH[i].S), Math.log(nx.S), u)); break; }
  }
  const v = i => lerp(A[i], B[i], u), tg = V3(v(1), v(2), 0);
  const d = Math.exp(lerp(Math.log(A[3]), Math.log(B[3]), u));
  lights(tg, S, v(5)); setCam(tg, d, v(4), v(5), 26, v(6), v(7), 9 * d);
}
const KA = [[23.2, 0], [28.2, .22], [31.7, .3], [32.4, .3], [35.0, .17], [35.9, .17], [36.6, .3], [37.1, .23], [37.8, .37], [38.4, .3], [39.2, .46], [99, .46]];
const keyed = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return lerp(K[i - 1][1], K[i][1], ss(seg(t, K[i - 1][0], K[i][0]))); return K[K.length - 1][1]; };
const rodTop = (i, A) => -.004 * ROD[i].h - .55 * A * ROD[i].w * (.75 + .5 * ROD[i].h);
const _c = new THREE.Color(), RC0 = C('#d9d2c2'), RC1 = C('#ece8de');
function state(t) {
  TIME.value = t;
  // 1 · life size: healthy at the start, decayed at the end
  LESG.value.set(t > 54 ? 1 : 0, t > 54 ? 1 : 0, 0, 0);
  // 2 · the model is cut open; the decay goes from a white spot to a hole, through the dentin, into the pulp
  CUTS.th.set(t < 4.4 ? 1e4 : lerp(.5, 0, eio(seg(t, 4.4, 5.3))));
  LEST.value.set(R(t, 40.3, 41.5), R(t, 41.9, 43.0), .78 * R(t, 44.6, 48.6) + .22 * R(t, 49.8, 51.0), R(t, 51.0, 52.0));
  // 3 · magnified: the rods lose mineral under the acid, take some back from saliva and fluoride, lose more each time
  const A = keyed(KA, t);
  for (let i = 0; i < ROD.length; i++) {
    const r = ROD[i], top = rodTop(i, A);
    setI(rods, i, r.x, -1, r.z, 1); rods.instanceMatrix.array[i * 16 + 5] = 1 + top;
    rods.setColorAt(i, _c.copy(RC0).lerp(RC1, clamp(A * r.w * 2.2)));
  }
  rods.instanceMatrix.needsUpdate = true; rods.instanceColor.needsUpdate = true;
  { const k = 1 - .3 * A; matrixSlab.scale.y = k; matrixSlab.position.y = k - 1 - .012; }
  const grow = R(t, 13.3, 15.6); plaque.scale.set(.3 + .7 * grow, grow, .3 + .7 * grow); plaque.visible = grow > .01;
  const eat = Math.max(R(t, 19.0, 19.6) * (1 - R(t, 22.0, 22.8)), ...BURST.slice(1).map(b => R(t, b + .5, b + .8) * (1 - R(t, b + 1.0, b + 1.3))));
  BAC.forEach((b, i) => {
    const s = eo(seg(t, b.t0, b.t0 + .6)), wob = .006 * Math.sin(t * 1.7 + i);
    setI(bac, i, b.x * (.3 + .7 * grow) + wob, b.y * grow, (b.z + .2) * (.3 + .7 * grow) - .2, s, 0, 0, 0);
    bac.setColorAt(i, _c.copy(BCOL).multiplyScalar(1 + .9 * eat * (.6 + .4 * Math.sin(t * 6 + b.c))));
  });
  bac.instanceMatrix.needsUpdate = true; bac.instanceColor.needsUpdate = true;
  SUG.forEach((s, i) => {
    const f = eio(seg(t, s.t0, s.t0 + .9)), gone = R(t, s.t0 + 1.1, s.t0 + 2.4);
    setI(sugar, i, s.x, lerp(1.3, .16, f), s.z, t > s.t0 ? 1 - gone : 0, s.r + t * .4, s.r * 2, s.r);
  });
  sugar.instanceMatrix.needsUpdate = true;
  ACID.forEach((a, i) => {
    const v = seg(t, a.t0, a.t0 + 1.3), on = v > 0 && v < 1, r = ROD[a.rod], b = a.s;
    _p.set(b.x, b.y, b.z).lerp(_v.set(r.x, rodTop(a.rod, A) + .02, r.z), eio(v)); _p.x += .03 * Math.sin(v * 8 + i);
    setI(acid, i, _p.x, _p.y, _p.z, on ? 1 - .8 * ss(seg(v, .8, 1)) : 0);
  });
  acid.instanceMatrix.needsUpdate = true;
  let ci = 0, pi = 0;
  ION.forEach((o, i) => {
    const r = ROD[o.rod], out = o.back ? R(t, o.t0, o.t0 + 1.4) * (1 - R(t, o.t1, o.t1 + 1.3)) + R(t, o.t2, o.t2 + 1.2) : R(t, o.t0, o.t0 + 1.4) + .6 * R(t, o.t0 + 1.4, 35);
    const y0 = rodTop(o.rod, A), vis = t > o.t0 && !(!o.back && t > 34.2) && out > .002;
    const x = r.x + .12 * out * Math.cos(o.a), y = y0 + o.hgt * out + .02 * Math.sin(t * 2 + i), z = r.z + .12 * out * Math.sin(o.a);
    const s = vis ? (o.back ? 1 : 1 - R(t, 33.6, 34.2)) : 0;
    if (o.ca) setI(caI, ci++, x, y, z, s); else setI(poI, pi++, x, y, z, s, t + i, i, 0);
  });
  caI.instanceMatrix.needsUpdate = true; poI.instanceMatrix.needsUpdate = true;
  FL.forEach((f, i) => {
    const v = seg(t, f.t0, f.t0 + 1.2), r = ROD[f.rod];
    setI(fluo, i, r.x + f.x * (1 - v), lerp(.9, rodTop(f.rod, A) + .01, eio(v)), r.z, v > 0 && v < 1 ? 1 - .7 * ss(seg(v, .85, 1)) : 0);
  });
  fluo.instanceMatrix.needsUpdate = true;
}
const _v = V3(0, 0, 0);

// ───────── text layer: Thin Section (brand.css) ─────────
const STAIN = '#EE6C8A'; document.documentElement.style.setProperty('--stain', STAIN);
const MARK = `<svg class="mk" viewBox="0 0 132 44" width="66" height="22"><rect x="2" y="2" width="128" height="40" rx="2.5" fill="rgba(241,239,233,.08)" stroke="#F1EFE9" stroke-width="3.6"/><path fill-rule="evenodd" fill="${STAIN}" d="M31.6 22a18.4 12.4 0 1 0 36.8 0a18.4 12.4 0 1 0 -36.8 0zM42 22a8 4.2 0 1 1 16 0a8 4.2 0 1 1 -16 0z"/><rect x="94" y="3.6" width="34.4" height="36.8" fill="#F1EFE9"/><rect x="94" y="3.6" width="5.6" height="36.8" fill="${STAIN}"/></svg>`;
div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '460px', background: 'linear-gradient(rgba(11,12,14,.8), rgba(11,12,14,.62) 300px, rgba(11,12,14,0))' });
const scrim = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '820px', background: 'linear-gradient(rgba(11,12,14,.62), rgba(11,12,14,.38) 62%, rgba(11,12,14,0))' });
div('brand', `${MARK}<span class="wm"><i>Thin</i><b>Section</b></span><span class="no">No. 004</span>`);
const hookEl = div('hook', HOOK);
const KICKS = [[3.7, 8.2, '01', 'A molar · teaching model'], [8.7, 12.7, '02', 'Enamel · magnified'], [13.2, 22.5, '03', 'Plaque on the enamel'], [22.9, 35.2, '04', 'An acid attack'],
  [35.6, 39.4, '05', 'Again and again'], [39.95, 43.6, '06', 'The fissure, from above'], [44.1, 54.1, '07', 'Decay, cut open']]
  .map(([a, b, n, h]) => ({ a, b, d: div('fig', `<b>Fig. ${n}</b>&nbsp;&nbsp;${h}`) }));
const RODF = FRONT.reduce((b, i) => (ROD[i].z > ROD[b].z + .01 || (Math.abs(ROD[i].z - ROD[b].z) < .01 && Math.abs(ROD[i].x - .25) < Math.abs(ROD[b].x - .25)) ? i : b), FRONT[0]);
const ionAt = ca => { const i = ION.findIndex(o => o.ca === ca && o.back && o.t0 < 29.0); return () => { const o = ION[i], r = ROD[o.rod], out = R(TIME.value, o.t0, o.t0 + 1.4); return mg.localToWorld(V3(r.x + .12 * out * Math.cos(o.a), rodTop(o.rod, keyed(KA, TIME.value)) + o.hgt * out, r.z + .12 * out * Math.sin(o.a))); }; };
const BAC0 = BAC.findIndex(b => b.z > 0 && b.x > .15 && b.t0 < 14.6);
const LAB = [
  { id: 'enamel', plate: 1, i: '01', name: 'Enamel', sub: 'covers the crown', on: 5.6, out: 8.0, at: () => TW(-.47, .42, 0), pin: [440, 1180] },
  { id: 'rods', plate: 1, i: '01', name: 'Enamel rods', sub: 'hydroxyapatite crystals', on: 9.6, out: 12.4, at: () => mg.localToWorld(V3(ROD[RODF].x, -.3, ROD[RODF].z + RR * .8)), pin: [1000, 1180] },
  { id: 'plaque', i: '01', name: 'Plaque', sub: 'a film of bacteria', on: 14.4, out: 17.6, at: () => mg.localToWorld(V3(-.45, .13, -.05)), pin: [440, 470] },
  { id: 'smutans', plate: 1, i: '02', name: '<i>Streptococcus mutans</i>', sub: 'turns sugar into lactic acid', on: 18.6, out: 22.2, at: () => mg.localToWorld(V3(BAC[BAC0].x, BAC[BAC0].y, BAC[BAC0].z)), pin: [1000, 1180] },
  { id: 'ca', i: '01', name: 'Calcium', sub: '', on: 29.2, out: 31.6, at: ionAt(true), pin: [440, 470] },
  { id: 'po', plate: 1, i: '02', name: 'Phosphate', sub: '', on: 29.6, out: 31.6, at: ionAt(false), pin: [1000, 1180] },
  { id: 'white', plate: 1, i: '01', name: 'White spot', sub: 'minerals lost', on: 40.6, out: 41.8, at: () => TW(LES.x + .06, LES.top + .02, .08), pin: [1000, 1180] },
  { id: 'cavity', plate: 1, i: '02', name: 'Cavity', sub: 'permanent damage', on: 42.2, out: 43.4, at: () => TW(LES.x, LES.top, .02), pin: [1000, 1180] },
  { id: 'dentin', plate: 1, i: '01', name: 'Dentin', sub: 'softer than enamel', on: 45.0, out: 48.7, at: () => TW(-.36, .2, 0), pin: [440, 1180] },
  { id: 'pulp', i: '02', name: 'Pulp', sub: 'nerves, blood vessels', on: 50.4, out: 53.8, at: () => TW(.1, .2, 0), pin: [1000, 470] },
].map(l => {
  const box = div('lab r' + (l.plate ? ' p' : ''), `<span class="i">${l.i}</span><div class="n">${l.name}</div>${l.sub ? `<div class="s">${l.sub}</div>` : ''}`);
  const NS = 'http://www.w3.org/2000/svg', ln = document.createElementNS(NS, 'line'), c1 = document.createElementNS(NS, 'circle'), c2 = document.createElementNS(NS, 'circle');
  ln.setAttribute('stroke', 'rgba(241,239,233,.72)'); ln.setAttribute('stroke-width', '1.6');
  c1.setAttribute('r', 5); c1.setAttribute('fill', '#f1efe9'); c2.setAttribute('fill', 'none'); c2.setAttribute('stroke', STAIN); c2.setAttribute('stroke-width', '1.8');
  svg.append(ln, c1, c2); return { ...l, box, ln, c1, c2 };
});
const TAGS = [{ h: '<b>96%</b> mineral', on: 9.0, out: 12.4 }, { h: 'below <b>pH 5.5</b>', on: 23.6, out: 28.0 }, { h: 'saliva + <b>fluoride</b>', on: 32.4, out: 35.0 },
  { h: 'each <b>sugary snack</b>', on: 36.0, out: 39.2 }].map(g => ({ ...g, d: div('chip', g.h, { left: 'auto', right: '80px', top: '268px' }) }));
const capEl = div('cap', '');
const cover = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '1920px', background: '#0B0C0E', opacity: 0 });
function overlay(t) {
  const hk = 1 - ss(seg(t, 2.75, 3.1)); hookEl.style.opacity = hk; scrim.style.opacity = hk;
  for (const k of KICKS) k.d.style.opacity = ss(seg(t, k.a + .1, k.a + .5)) * (1 - ss(seg(t, k.b - .4, k.b)));
  for (const l of LAB) {
    const vis = t >= l.on && t < l.out + .35;
    if (!vis) { l.box.style.opacity = 0; for (const e of [l.ln, l.c1, l.c2]) e.setAttribute('opacity', 0); continue; }
    const [ax, ay] = proj(l.at()), grow = eo(seg(t, l.on, l.on + .38)), txt = ss(seg(t, l.on + .18, l.on + .5)), gone = 1 - ss(seg(t, l.out, l.out + .35)), [px, py] = l.pin;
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

function frame(t) {
  state(t); camAt(t);
  for (const k in SCN) SCN[k].visible = Math.abs(camera.position.y - SCN[k].position.y) < 6;     // draw only the scene the camera is at
  scene.updateMatrixWorld(true); fixInv(gTooth); fixInv(tTooth); post.composer.render(); overlay(t);
}
const S0 = +(Q.get('s0') || 0), S1 = +(Q.get('s1') || EDIT);          // ?s0=&s1= renders a slice of the film
window.DUR = S1 - S0;
window.render = u => frame(S0 + u);

// ───────── sound and cue events, on the film's clock (read by mix_004.py) ─────────
{
  const ev = [], at = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o }), rnd = (t, k) => h3(t, k, 1);
  at(.2, 'bed', { t1: 3.2, lo: 2500, hi: 8000, v: .015 });                                                         // a quiet room
  for (const a of [3.15, 8.2, 39.4, 54.05]) at(a - .05, 'whoosh', { d: 1.0, v: .7 });                              // the camera moves to the next subject
  at(4.4, 'cut'); at(4.45, 'slide', { v: .5 });                                                                    // the model is cut open
  at(8.8, 'bed', { t1: 39.3, lo: 300, hi: 2200, v: .03, mod: .7 });                                                // magnified: a soft wet hiss
  for (let t = 13.5; t < 15.8; t += .35) at(t + .2 * rnd(t, 1), 'plop', { v: .12 + .12 * rnd(t, 2), pan: (rnd(t, 3) - .5) * .8 });   // the bacteria settle
  for (const s of SUG) if (s.b === 0 || s.t0 < 39) at(s.t0 + .9, 'tick', { v: .2 + .2 * h3(s.t0, 1, 2), pan: s.x * .5 });          // sugar lands
  at(19.6, 'bed', { t1: 28.2, lo: 3000, hi: 9000, v: .025, mod: 3.1 });                                           // the acid: a fizz
  at(35.9, 'bed', { t1: 39.2, lo: 3000, hi: 9000, v: .025, mod: 3.1 });
  for (let t = 28.7; t < 31.4; t += .3) at(t + .1 * rnd(t, 4), 'plop', { v: .15 + .15 * rnd(t, 5), pan: (rnd(t, 6) - .5) * .7 });  // minerals leave
  for (let t = 32.5; t < 34.8; t += .28) at(t + .1 * rnd(t, 7), 'tick', { v: .15 + .12 * rnd(t, 8), pan: (rnd(t, 9) - .5) * .7 }); // and some come back
  at(41.9, 'crack', { v: .6 });                                                                                     // the surface gives way
  at(44.4, 'bed', { t1: 50.8, lo: 80, hi: 500, v: .04, mod: .5 });                                                // the decay spreads
  for (let t = 51.2; t < 54.0; t += .62) { at(t, 'beat', { v: .9 }); at(t + .22, 'beat', { v: .55 }); }            // the pulp throbs
  at(55.2, 'bed', { t1: 59.9, lo: 2500, hi: 8000, v: .015 });
  for (const l of LAB) at(l.on, 'label', { id: l.id });
  for (const c of CUES) ev.push({ t: c.t0, type: 'sub', t1: c.t1, text: c.text });
  window.EV = ev.sort((a, b) => a.t - b.t);
}
Promise.all(['600 100px "Newsreader"', '280 34px "Newsreader"', 'italic 500 100px "Newsreader"', '580 54px "Newsreader"', '600 50px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f))).then(() => { frame(S0); window.READY = true; });
