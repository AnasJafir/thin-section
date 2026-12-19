// Thin Section No. 007 — Why does ice cream make one tooth hurt? Dentin, its tubules and their fluid, the gum pulling back, cold, the nerve, a toothpaste that plugs the tubules (57.6 s; the end card is a separate scene).
// The toolkit below (renderer, studio, cut faces, geometry, text helpers) is the one No. 001 to No. 003 use.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from '/core/three/post.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EDIT, HOOK, CAPS, CUES } from './narration.js';
import { toothGeometry, toothSDF, toothMat, LES } from './tooth.js';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';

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

// ═════════════════════════ No. 007 · WHY DOES ICE CREAM MAKE ONE TOOTH HURT? ═════════════════════════
// The molar is the teaching model of No. 004 (true in its layers, not to the millimetre). The dentin block is shown about 5,000 times enlarged:
// tubules, their fluid, the odontoblasts and nerve endings at the pulp's edge. Hydrodynamic theory (Brännström): cold moves the fluid, the moving fluid excites the nerve.
const YS = { gm: 0, th: -10, mg: -20 };
const glowM = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
const SCN = {};
const TG = toothGeometry(150);
const toothMatF = (cut, les, ls = 1) => toothMat(cut ? CUTS[cut] : null, les, ls, TIME);
const toothMesh = (parent, mat, K) => { const m = mesh(TG, mat, parent); m.scale.setScalar(K); return m; };
const fixInv = m => { m.updateWorldMatrix(true, false); m.material.userData.U.uInv.value.copy(m.matrixWorld).invert(); };
const sst = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const smaxJ = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };

// ── 1 · life size: a molar standing beside a scoop of vanilla ice cream
const gm = SCN.gm = grp(scene, [0, YS.gm, 0]); floorAt(YS.gm, 0, .8);
const KG = .009, LESG = { value: new THREE.Vector4() };
const gmT = grp(gm, [-.006, 1.31 * KG, 0]); gmT.rotation.y = deg(-25);
const gTooth = toothMesh(gmT, toothMatF(null, LESG), KG);
const SCOOP = { x: .019, z: -.012, r: .0105 };
{
  const R = SCOOP.r, g = new THREE.SphereGeometry(R, 96, 72), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const ridge = .028 * Math.sin(Math.atan2(n.z, n.x) * 7 + n.y * 5) * sst(-.2, .5, n.y);                 // the furrows the scoop leaves
    const lump = .05 * (noise3(n.x * 4 + 3, n.y * 4, n.z * 4) - .5) + .025 * (noise3(n.x * 14, n.y * 14 + 7, n.z * 14) - .5);
    v.copy(n).multiplyScalar(R * (1 + ridge + lump));
    if (v.y < -R * .55) v.y = -R * .55 - (v.y + R * .55) * .08;                                            // a flat bottom, a little lip
    p.setXYZ(i, v.x, v.y + R * .58, v.z);
  }
  g.computeVertexNormals();
  const ice = phys({ color: '#fbf4e4', rough: .58, sheen: .8, sheenRoughness: .45, cc: .25, ccr: .45 });
  mesh(g, ice, gm, [SCOOP.x, 0, SCOOP.z]);
  const pud = lathe([[0, .00055], [R * .85, .0005], [R * 1.05, .0003], [R * 1.12, .00006], [R * 1.12, 0], [0, 0]], 96);
  mesh(pud, phys({ color: '#f7eedb', rough: .1, cc: 1, ccr: .04 }), gm, [SCOOP.x + .0008, 0, SCOOP.z + .0008]);
  const NSD = 70, seeds = inst(new THREE.SphereGeometry(1, 6, 4), { color: '#4a3220', rough: .5 }, NSD, gm);
  for (let i = 0; i < NSD; i++) {                                                                          // vanilla seeds on the surface
    const a = TAU * h3(i, 1, 41), yy = -.3 + 1.2 * h3(i, 2, 41), rr = Math.sqrt(Math.max(0, 1 - Math.min(yy, .98) ** 2)) * 1.02;
    setI(seeds, i, SCOOP.x + Math.cos(a) * rr * R, R * .58 + yy * R * 1.0, SCOOP.z + Math.sin(a) * rr * R, .00007 + .00006 * h3(i, 3, 41));
  }
}

// ── 2 · the teaching model, ≈ 1 m tall, cut front to back, with its gum around the neck
const th = SCN.th = grp(scene, [0, YS.th, 0]); cutPlane('th', 1e4); floorAt(YS.th, 0, 12);
const KT = .42, TO = V3(0, .06 + .12 + 1.32 * KT, 0), LEST = { value: new THREE.Vector4() };
const tTooth = toothMesh(th, toothMatF('th', LEST), KT); tTooth.position.copy(TO);
const TW = (x, y, z = 0) => V3(x * KT, y * KT + TO.y + YS.th, z * KT);
mesh(box(1.1, .06, .8, 0, .03, 0), phys({ color: '#232527', rough: .9 }), th);
mesh(cylY(.012, .06, .2, 24), phys({ ...MAT.steelDark(), rough: .5 }), th, [-.35 * KT, 0, 0]);
mesh(cylY(.012, .06, .2, 24), phys({ ...MAT.steelDark(), rough: .5 }), th, [.22 * KT, 0, 0]);
const GUMTOP = .09, GUMLOW = -.3;                                  // the gum margin, healthy and receded (tooth units)
const recede = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
const gumGeo = (() => {
  const N = 120, S = 1.0, OY = -.25, mc = new MarchingCubes(N, new THREE.MeshBasicMaterial(), false, false, 500000); mc.isolation = 0;
  const f = mc.field, h = N / 2;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i - h) / h * S, y = (j - h) / h * S + OY, z = (k - h) / h * S, d = toothSDF(x, y, z);
    const thk = .035 + .06 * sst(.06, -.3, y);
    let s = smaxJ(d - thk, -d - .004, .02); s = smaxJ(s, y - GUMTOP, .035); s = Math.max(s, -.75 - y);
    f[i + j * N + k * N * N] = -s;
  }
  mc.update();
  const n = mc.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    pos.set([mc.positionArray[v * 3] * S, mc.positionArray[v * 3 + 1] * S + OY, mc.positionArray[v * 3 + 2] * S], v * 3);
    const nx = mc.normalArray[v * 3], ny = mc.normalArray[v * 3 + 1], nz = mc.normalArray[v * 3 + 2], l = Math.hypot(nx, ny, nz) || 1;
    nor.set([nx / l, ny / l, nz / l], v * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  mc.geometry.dispose(); g.computeBoundingSphere(); return g;
})();
const gumMat = new THREE.MeshPhysicalMaterial({ color: '#d77b86', roughness: .42, sheen: .6, sheenRoughness: .4, sheenColor: new THREE.Color('#ffd0d6'), clearcoat: .5, clearcoatRoughness: .25, side: THREE.DoubleSide });
gumMat.clippingPlanes = [CUTS.th.pl, recede];
const gum = mesh(gumGeo, gumMat, th); gum.scale.setScalar(KT); gum.position.copy(TO);

// ── 3 · dentin, magnified: a block cut on its front face, tubules running down to the pulp; their fluid; odontoblasts and nerve endings below
const mg = SCN.mg = grp(scene, [0, YS.mg, 0]);
const BW = .56, BD = .36, BH = 1.6, TR = .038, TS = .13;           // half width, half depth, height; tubule radius and spacing
const FRONT = [], HOLES = [];
for (let x = -BW + .1; x <= BW - .09; x += TS) FRONT.push(x);
for (let j = 1; ; j++) { const zz = -BD + j * TS * .866; if (zz > BD - .07) break; for (let x = -BW + .1 + (j % 2) * TS / 2; x <= BW - .07; x += TS) HOLES.push([x, zz]); }
const blockGeo = (() => {
  const s = new THREE.Shape(); s.moveTo(-BW, -BD);
  for (const x of FRONT) { s.lineTo(x - TR, -BD); s.absarc(x, -BD, TR, Math.PI, 0, true); }
  s.lineTo(BW, -BD); s.lineTo(BW, BD); s.lineTo(-BW, BD); s.lineTo(-BW, -BD);
  for (const [x, y] of HOLES) { const hp = new THREE.Path(); hp.absarc(x, y, TR, 0, TAU, true); s.holes.push(hp); }
  const g = new THREE.ExtrudeGeometry(s, { depth: BH, bevelEnabled: false, curveSegments: 14 }); g.rotateX(-Math.PI / 2); g.translate(0, -BH, 0); g.computeVertexNormals(); return g;
})();
// shape y → world −z: the notched edge (shape y = −BD) is the front face at z = +BD
const dentinMat = phys({ color: '#ead6ad', rough: .58, sheen: .35, cc: .15, ccr: .5 });
const block = mesh(blockGeo, dentinMat, mg);
const fluidMat = phys({ color: '#8fc7e3', rough: .1, cc: 1, ccr: .03, emis: '#08202c' });
const colG = new THREE.CylinderGeometry(1, 1, 1, 20, 1); colG.translate(0, .5, 0);
const NF = FRONT.length, NH = HOLES.length;
const fcol = inst(colG, fluidMat, NF, mg), hcol = inst(colG, fluidMat, NH, mg);
fcol.castShadow = hcol.castShadow = false;
const NB = NF * 7, BEADS = []; for (let i = 0; i < NB; i++) BEADS.push({ f: i % NF, y0: -BH + .1 + (BH - .3) * h3(i, 1, 51), s: .7 + .6 * h3(i, 2, 51) });
const beads = inst(new THREE.SphereGeometry(.011, 10, 8), glowM(.9, 2.0, 2.6), NB, mg);
const pulpG = displace(mergeVertices((() => { const g = new THREE.SphereGeometry(1, 72, 40); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g.scale(BW + .12, .22, BD + .1); return g; })()), .035, 5, 9);
const pulp = mesh(pulpG, phys({ color: '#c55a6c', rough: .45, cc: .4, ccr: .3, sheen: .5 }), mg, [0, -BH - .2, -.02]);
const odo = inst(new THREE.SphereGeometry(1, 20, 14), { color: '#c995b4', rough: .4, cc: .4, sheen: .5 }, NF + NH, mg);
const proc = inst(colG, { color: '#d8b0c8', rough: .4 }, NF, mg);
// the nerve: a trunk along the front under the block, a fine branch up into each front tubule
const nerveCurve = new THREE.CatmullRomCurve3([-.8, -.5, -.2, .1, .4, .7, .85].map((x, i) => V3(x, -BH - .13 + .03 * Math.sin(i * 1.7), BD + .05 + .02 * Math.cos(i * 2.1))));
const nerveMat = phys({ color: '#efcf74', rough: .35, cc: .5, emis: '#000000' });
mesh(new THREE.TubeGeometry(nerveCurve, 120, .028, 14, false), nerveMat, mg);
const branch = inst(colG, nerveMat, NF, mg);
const tipMat = glowM(1, 1, 1); const tips = inst(new THREE.SphereGeometry(.016, 12, 8), tipMat, NF, mg);
const NP = 18, pulses = inst(new THREE.SphereGeometry(.03, 12, 8), glowM(3.2, 2.4, 1.1), NP, mg);
// cold: ice crystals falling on the open ends; toothpaste: mineral grains that settle into them and plug them
const NI = 70, ICE = []; for (let i = 0; i < NI; i++) ICE.push({ x: (h3(i, 1, 52) - .5) * 1.05, z: (h3(i, 2, 52) - .5) * .65, t0: 31.95 + 1.4 * h3(i, 3, 52), r: TAU * h3(i, 4, 52) });
const ice = inst(new THREE.OctahedronGeometry(.03, 0), { color: '#ffffff', rough: .05, cc: 1, ccr: .02, emis: '#5f8fb8' }, NI, mg);
const plugG = new THREE.CylinderGeometry(TR * 1.0, TR * .95, 1, 18, 1); plugG.translate(0, -.5, 0);
const plugs = inst(plugG, { color: '#fbfdf9', rough: .55, sheen: .4, emis: '#3c4642' }, NF + NH, mg);
const NG = 120, GR = []; for (let i = 0; i < NG; i++) { const k = i % (NF + NH), [x, z] = k < NF ? [FRONT[k], BD - TR * .3] : [HOLES[k - NF][0], -HOLES[k - NF][1]]; GR.push({ k, x, z, t0: 46.4 + 2.2 * h3(i, 1, 53), a: TAU * h3(i, 2, 53) }); }
const grains = inst(new THREE.IcosahedronGeometry(.016, 1), { color: '#ffffff', rough: .5, emis: '#4c6a5c' }, NG, mg);
for (const m of [beads, tips, pulses, ice, grains, odo, proc, branch]) m.castShadow = false;

// ───────── the film runs on the narration's clock ─────────
const R = (t, a, b) => ss(seg(t, a, b));
// shots: [t, x, y, d, elevation, azimuth, ox, oy]
const SH = [
  { S: .06, k: [[0, .0105, YS.gm + .012, .19, 9, 24, 0, -260], [3.2, .0105, YS.gm + .012, .175, 11, 16, 0, -260]] },
  { S: 1.1, k: [[3.9, 0, YS.th + .66, 4.4, 8, 18, 0, -40], [7.1, 0, YS.th + .7, 3.9, 7, 6, 0, -40]] },
  { S: 1.6, k: [[7.7, 0, YS.mg - .9, 6.4, 20, -24, 0, -40], [11.0, 0, YS.mg - .85, 5.9, 20, -14, 0, -40], [16.4, 0, YS.mg - .9, 5.5, 13, -6, 0, -40], [21.2, 0, YS.mg - 1.2, 4.9, 9, 4, 0, -40]] },
  { S: 1.1, k: [[21.9, 0, YS.th + .64, 3.6, 6, -12, 0, -40], [25.5, 0, YS.th + .62, 3.3, 5, -4, 0, -40], [26.0, 0, YS.th + .6, 3.1, 4, -4, 0, -40], [31.2, 0, YS.th + .58, 2.9, 4, 4, 0, -40]] },
  { S: 1.6, k: [[32.0, 0, YS.mg - .35, 4.4, 30, -14, 0, -40], [34.2, 0, YS.mg - .45, 4.6, 24, -8, 0, -40], [38.0, 0, YS.mg - .8, 5.2, 14, 0, 0, -40], [38.6, 0, YS.mg - 1.5, 3.0, 6, 6, 0, -40],
    [45.5, 0, YS.mg - 1.45, 2.8, 5, 0, 0, -40], [46.2, 0, YS.mg - .25, 4.0, 34, -10, 0, -40], [50.3, 0, YS.mg - .22, 3.6, 34, 2, 0, -40]] },
  { S: .06, k: [[51.1, .004, YS.gm + .011, .16, 22, -24, 0, -40], [EDIT, .002, YS.gm + .011, .14, 26, -34, 0, -40]] },
];
function camAt(t) {
  let A, B, u, S;
  for (let i = 0; i < SH.length; i++) {
    const k = SH[i].k, nx = SH[i + 1];
    if (t <= k[k.length - 1][0] || !nx) { let j = 0; while (j < k.length - 2 && t > k[j + 1][0]) j++; A = k[j]; B = k[j + 1] ?? k[j]; u = ss(seg(t, A[0], B[0])); S = SH[i].S; break; }
    if (t < nx.k[0][0]) { A = k[k.length - 1]; B = nx.k[0]; u = eio(seg(t, A[0], B[0])); S = Math.exp(lerp(Math.log(SH[i].S), Math.log(nx.S), u)); break; }
  }
  const v = i => lerp(A[i], B[i], u), tg = V3(v(1), v(2), 0);
  const d = Math.exp(lerp(Math.log(A[3]), Math.log(B[3]), u));
  lights(tg, S, v(5)); setCam(tg, d, v(4), v(5), 26, v(6), v(7), 9 * d);
}
const _c = new THREE.Color(), DEN0 = C('#ead6ad'), DENC = C('#dfe9f0'), FL0 = C('#8fc7e3'), FLC = C('#bfeaff'), NV0 = C('#efcf74');
const FIRE = [43.05, 43.6, 44.1, 44.55];                                             // the nerve endings fire
const flowAt = t => R(t, 34.6, 36.2) * (1 - .55 * R(t, 46.6, 49.5));                  // how far the fluid has moved outward (0 … 1)
function state(t) {
  TIME.value = t;
  // 2 · the model: cut open at 4.4 s; the gum margin drops from GUMTOP to GUMLOW (n07)
  CUTS.th.set(t < 4.4 ? 1e4 : lerp(.5, 0, eio(seg(t, 4.4, 5.3))));
  const marg = lerp(GUMTOP + .02, GUMLOW, eio(seg(t, 26.4, 29.6)));
  recede.constant = TO.y + YS.th + marg * KT;
  LEST.value.set(0, 0, 0, t > 42.9 && t < 46 ? 1 : 0);
  // 3 · cold on the open ends, the fluid moves, the nerve fires, the grains plug the tubules
  const cold = R(t, 32.2, 33.6) * (1 - .6 * R(t, 46.2, 48.5)), flow = flowAt(t), tug = R(t, 39.2, 40.6) * (1 - R(t, 47.0, 49.0));
  dentinMat.color.copy(DEN0).lerp(DENC, .55 * cold);
  fluidMat.color.copy(FL0).lerp(FLC, cold);
  const plugK = k => R(t, 46.6 + 1.6 * h3(k, 9, 54), 47.4 + 1.6 * h3(k, 9, 54));
  for (let i = 0; i < NF; i++) {
    const top = -.035 + .025 * flow * (.7 + .3 * Math.sin(t * 3 + i));
    setIQ(fcol, i, _p.set(FRONT[i], -BH, BD - TR * .5), _q.identity(), TR * .62, BH + top, TR * .62);
    const pk = plugK(i); setIQ(plugs, i, _p.set(FRONT[i], .004, BD - TR * .5), _q.identity(), pk > .01 ? .64 : 0, .09 * pk, pk > .01 ? .64 : 0);
    odo.setMatrixAt(i, _m.compose(_p.set(FRONT[i], -BH - .1, BD - .1), _q.identity(), _s.set(.045, .1, .045)));
    setIQ(proc, i, _p.set(FRONT[i], -BH - .05, BD - TR * .1), _q.identity(), .011, .55, .011);
    // a nerve branch from the trunk up into the tubule's inner end; the flow pulls its tip outward
    const base = nerveCurve.getPointAt(clamp((FRONT[i] + .8) / 1.65)), tipY = -BH + .16 + .1 * tug * (.6 + .4 * Math.sin(t * 9 + i * 1.3)), tip = V3(FRONT[i] + .012 * Math.sin(t * 7 + i) * tug, tipY, BD - TR * .1);
    const dir = tip.clone().sub(base), L = dir.length(); _q.setFromUnitVectors(V3(0, 1, 0), dir.normalize());
    setIQ(branch, i, base, _q, .009, L, .009); setI(tips, i, tip.x, tip.y, tip.z, 1);
    const fire = Math.max(0, ...FIRE.map(f => Math.exp(-Math.max(0, t - f) * 6) * (t > f ? 1 : 0))) * (t < 46 ? 1 : 0);
    tips.setColorAt(i, _c.setRGB(1 + 2.5 * fire, .9 + 1.4 * fire, .55 + .4 * fire));
  }
  for (let i = 0; i < NH; i++) {
    const [x, y] = HOLES[i], top = -.035 + .03 * flow * (.7 + .3 * Math.sin(t * 2.6 + i));
    setIQ(hcol, i, _p.set(x, -BH, -y), _q.identity(), TR * .92, BH + top, TR * .92);
    const pk = plugK(NF + i); setIQ(plugs, NF + i, _p.set(x, .004, -y), _q.identity(), pk > .01 ? 1 : 0, .09 * pk, pk > .01 ? 1 : 0);
    odo.setMatrixAt(NF + i, _m.compose(_p.set(x, -BH - .1, -y), _q.identity(), _s.set(.045, .1, .045)));
  }
  for (const m of [fcol, hcol, plugs, odo, proc, branch, tips]) m.instanceMatrix.needsUpdate = true;
  tips.instanceColor.needsUpdate = true;
  BEADS.forEach((b, i) => {                                                               // the fluid's movement, made visible: specks that drift toward the open end
    const y = b.y0 + .45 * flow * b.s + .01 * Math.sin(t * 2 + i);
    setI(beads, i, FRONT[b.f] + .008 * Math.sin(i * 3.1), Math.min(y, -.05), BD - TR * .5 + .018, t > 16.4 ? 1 : 0);
  });
  beads.instanceMatrix.needsUpdate = true;
  const fire = Math.max(0, ...FIRE.map(f => (t > f ? Math.exp(-(t - f) * 5) : 0))) * (t < 46 ? 1 : 0);
  nerveMat.emissive.setRGB(4.5 * fire, 2.6 * fire, .7 * fire);
  for (let i = 0; i < NP; i++) {                                                         // signals running along the nerve toward the brain
    const f = FIRE[i % FIRE.length], u = (t - f) * .9 - .06 * Math.floor(i / FIRE.length);
    const on = t > f && u > 0 && u < 1 && t < 46.5; const p = nerveCurve.getPointAt(clamp(1 - u));
    setI(pulses, i, p.x, p.y, p.z, on ? 1 : 0);
  }
  pulses.instanceMatrix.needsUpdate = true;
  ICE.forEach((c, i) => {
    const f = eio(seg(t, c.t0, c.t0 + .8)), melt = R(t, 44, 47);
    setI(ice, i, c.x, lerp(1.4, .02, f), c.z, t > c.t0 ? (1 - melt) * (.6 + .5 * h3(i, 5, 52)) : 0, c.r + t * .3, c.r * 2, c.r);
  });
  ice.instanceMatrix.needsUpdate = true;
  GR.forEach((g, i) => {
    const f = eio(seg(t, g.t0, g.t0 + .9)), gone = R(t, g.t0 + 1.0, g.t0 + 1.6);
    setI(grains, i, g.x + .02 * Math.cos(g.a) * (1 - f), lerp(1.2, .02, f), g.z + .02 * Math.sin(g.a) * (1 - f), t > g.t0 ? 1 - gone : 0, g.a, g.a * 2, 0);
  });
  grains.instanceMatrix.needsUpdate = true;
}
const _v = V3(0, 0, 0);

// ───────── text layer: Thin Section (brand.css) ─────────
const STAIN = '#EE6C8A'; document.documentElement.style.setProperty('--stain', STAIN);
const MARK = `<svg class="mk" viewBox="0 0 132 44" width="66" height="22"><rect x="2" y="2" width="128" height="40" rx="2.5" fill="rgba(241,239,233,.08)" stroke="#F1EFE9" stroke-width="3.6"/><path fill-rule="evenodd" fill="${STAIN}" d="M31.6 22a18.4 12.4 0 1 0 36.8 0a18.4 12.4 0 1 0 -36.8 0zM42 22a8 4.2 0 1 1 16 0a8 4.2 0 1 1 -16 0z"/><rect x="94" y="3.6" width="34.4" height="36.8" fill="#F1EFE9"/><rect x="94" y="3.6" width="5.6" height="36.8" fill="${STAIN}"/></svg>`;
div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '460px', background: 'linear-gradient(rgba(11,12,14,.8), rgba(11,12,14,.62) 300px, rgba(11,12,14,0))' });
const scrim = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '820px', background: 'linear-gradient(rgba(11,12,14,.62), rgba(11,12,14,.38) 62%, rgba(11,12,14,0))' });
div('brand', `${MARK}<span class="wm"><i>Thin</i><b>Section</b></span><span class="no">No. 007</span>`);
const hookEl = div('hook', HOOK);
const KICKS = [[3.8, 7.2, '01', 'A molar · teaching model'], [7.6, 21.3, '02', 'Dentin · magnified'], [21.8, 31.3, '03', 'Enamel and gum'],
  [31.9, 45.6, '04', 'A cold bite · magnified'], [46.1, 50.4, '05', 'Toothpaste for sensitive teeth']]
  .map(([a, b, n, h]) => ({ a, b, d: div('fig', `<b>Fig. ${n}</b>&nbsp;&nbsp;${h}`) }));
const MID = FRONT.length >> 1;
const LAB = [
  { id: 'enamel', plate: 1, i: '01', name: 'Enamel', sub: 'the hard outer shell', on: 4.7, out: 6.9, at: () => TW(-.47, .42, 0), pin: [440, 1180] },
  { id: 'dentin', plate: 1, i: '02', name: 'Dentin', sub: 'most of the tooth', on: 5.5, out: 7.0, at: () => TW(.3, .05, 0), pin: [1000, 1180] },
  { id: 'tubules', plate: 1, i: '01', name: 'Dentinal tubules', sub: 'a few thousandths of a mm wide', on: 8.4, out: 10.8, at: () => mg.localToWorld(V3(FRONT[MID], -.5, BD)), pin: [1000, 1180] },
  { id: 'fluid', plate: 1, i: '01', name: 'Fluid', sub: 'fills every tubule', on: 16.8, out: 18.9, at: () => mg.localToWorld(V3(FRONT[MID - 2], -.9, BD + TR * .5)), pin: [440, 1180] },
  { id: 'pulp', plate: 1, i: '02', name: 'Pulp', sub: 'nerves, blood vessels', on: 19.0, out: 21.1, at: () => mg.localToWorld(V3(.25, -BH - .28, .2)), pin: [1000, 1180] },
  { id: 'en2', i: '01', name: 'Enamel', sub: 'covers the crown', on: 22.1, out: 25.4, at: () => TW(.47, .42, 0), pin: [1000, 470] },
  { id: 'gum', plate: 1, i: '02', name: 'Gum', sub: 'covers the root', on: 22.7, out: 25.4, at: () => TW(-.5, -.05, .1), pin: [440, 1180] },
  { id: 'root', plate: 1, i: '01', name: 'Exposed root', sub: 'dentin with no enamel', on: 29.5, out: 31.1, at: () => TW(-.42, -.12, .08), pin: [440, 1180] },
  { id: 'nerve', plate: 1, i: '01', name: 'Nerve endings', sub: 'at the edge of the pulp', on: 39.0, out: 42.4, at: () => mg.localToWorld(V3(FRONT[MID], -BH + .16, BD)), pin: [1000, 1180] },
  { id: 'plug', i: '01', name: 'Plugged tubules', sub: 'the fluid stays put', on: 48.0, out: 50.2, at: () => mg.localToWorld(V3(HOLES[Math.floor(HOLES.length / 2)][0], .02, -HOLES[Math.floor(HOLES.length / 2)][1])), pin: [1000, 470] },
].map(l => {
  const box = div('lab r' + (l.plate ? ' p' : ''), `<span class="i">${l.i}</span><div class="n">${l.name}</div>${l.sub ? `<div class="s">${l.sub}</div>` : ''}`);
  const NS = 'http://www.w3.org/2000/svg', ln = document.createElementNS(NS, 'line'), c1 = document.createElementNS(NS, 'circle'), c2 = document.createElementNS(NS, 'circle');
  ln.setAttribute('stroke', 'rgba(241,239,233,.72)'); ln.setAttribute('stroke-width', '1.6');
  c1.setAttribute('r', 5); c1.setAttribute('fill', '#f1efe9'); c2.setAttribute('fill', 'none'); c2.setAttribute('stroke', STAIN); c2.setAttribute('stroke-width', '1.8');
  svg.append(ln, c1, c2); return { ...l, box, ln, c1, c2 };
});
const TAGS = [{ h: '<b>40,000+</b> tubules per mm²', on: 11.5, out: 15.9 }, { h: 'a stadium crowd in <b>1 mm²</b>', on: 13.4, out: 15.9, top: 352 }, { h: '<b>cold</b> on the open ends', on: 32.4, out: 34.1 },
  { h: 'fluid moves <b>outward</b>', on: 34.7, out: 38.1 }, { h: '<b>short, sharp</b> pain', on: 43.2, out: 45.5 }, { h: 'fluoride · arginine <b>plug</b> them', on: 46.5, out: 50.2 }]
  .map(g => ({ ...g, d: div('chip', g.h, { left: 'auto', right: '80px', top: (g.top ?? 268) + 'px' }) }));
const capEl = div('cap', '');
const flash = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '1920px', background: 'radial-gradient(circle at 50% 62%, rgba(255,214,140,.0), rgba(238,108,138,.32))', opacity: 0 });
const cover = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '1920px', background: '#0B0C0E', opacity: 0 });
function overlay(t) {
  const hk = 1 - ss(seg(t, 2.85, 3.2)); hookEl.style.opacity = hk; scrim.style.opacity = hk;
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
  flash.style.opacity = Math.max(0, ...FIRE.map(f => (t > f ? Math.exp(-(t - f) * 7) : 0))) * (t < 46 ? 1 : 0);
  cover.style.opacity = ss(seg(t, EDIT - .32, EDIT - .04));
}

function frame(t) {
  state(t); camAt(t);
  for (const k in SCN) SCN[k].visible = Math.abs(camera.position.y - SCN[k].position.y) < 6;
  scene.updateMatrixWorld(true); fixInv(gTooth); fixInv(tTooth); post.composer.render(); overlay(t);
}
const S0 = +(Q.get('s0') || 0), S1 = +(Q.get('s1') || EDIT);
window.DUR = S1 - S0;
window.render = u => frame(S0 + u);

// ───────── sound and cue events, on the film's clock (read by mix_007.py) ─────────
{
  const ev = [], at = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o }), rnd = (t, k) => h3(t, k, 1);
  at(.2, 'bed', { t1: 3.3, lo: 2500, hi: 8000, v: .015 });                                                          // a quiet room
  for (const a of [3.25, 7.2, 21.3, 31.3, 51.0]) at(a - .05, 'whoosh', { d: 1.0, v: .7 });                         // the camera moves to the next subject
  at(4.4, 'cut'); at(4.45, 'slide', { v: .5 });                                                                     // the model is cut open
  at(7.8, 'bed', { t1: 21.2, lo: 300, hi: 2200, v: .028, mod: .6 });                                                // magnified: a soft wet hiss
  at(26.4, 'slide', { v: .35 });                                                                                    // the gum pulls back
  for (const c of ICE) if (c.t0 < 33.5) at(c.t0 + .8, 'tick', { v: .25 + .2 * rnd(c.t0, 2), pan: c.x * .5 });       // ice crystals land
  at(32.1, 'bed', { t1: 45.5, lo: 3500, hi: 10000, v: .02, mod: .4 });                                              // the cold: a thin crackle
  at(34.6, 'bed', { t1: 38.3, lo: 200, hi: 900, v: .04, mod: 1.2 });                                                // the fluid shifts
  for (let t = 39.3; t < 42.4; t += .5) at(t, 'plop', { v: .1 + .1 * rnd(t, 3), pan: (rnd(t, 4) - .5) * .6 });     // the nerve endings are tugged
  for (const f of FIRE) at(f, 'crack', { v: 1 });                                                                   // they fire
  for (const g of GR) if (g.t0 < 48.2) at(g.t0 + .9, 'tick', { v: .15 + .12 * rnd(g.t0, 5), pan: g.x * .5 });      // the grains settle
  at(51.3, 'bed', { t1: 57.4, lo: 2500, hi: 8000, v: .015 });
  for (const l of LAB) at(l.on, 'label', { id: l.id });
  for (const c of CUES) ev.push({ t: c.t0, type: 'sub', t1: c.t1, text: c.text });
  window.EV = ev.sort((a, b) => a.t - b.t);
}
Promise.all(['600 100px "Newsreader"', '280 34px "Newsreader"', 'italic 500 100px "Newsreader"', '580 54px "Newsreader"', '600 50px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f))).then(() => { frame(S0); window.READY = true; });
