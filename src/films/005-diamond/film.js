import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from '/core/three/post.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EDIT, HOOK, CAPS, CUES } from './narration.js';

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

// ═════════════════════════ No. 005 · HOW DOES PLAIN CARBON BECOME A DIAMOND? ═════════════════════════
// The atoms, the mantle rock and the growing crystal are shown very magnified. The block of crust and mantle is a schematic, true in its depths (1 unit = 100 km).
const YS = { life: 0, at: -10, deep: -20, e: -30 };
const SCN = {};
const CU = Object.fromEntries(CUES.map(c => [c.id, c]));
const A = (id, dt = 0) => CU[id].t0 + dt, Z = (id, dt = 0) => CU[id].t1 + dt, F = (id, f) => CU[id].t0 + f * (CU[id].t1 - CU[id].t0);
const R = (t, a, b) => ss(seg(t, a, b));
const _v = V3(0, 0, 0), _y = V3(0, 1, 0), _c = new THREE.Color();
// a jeweller's light box for the cut stone: white strips on black, so its facets flash the way a diamond's do under shop lights
const GK = +(Q.get('gk') || 1), GI = +(Q.get('gi') || 1), GX = +(Q.get('gx') || 45), GRY = +(Q.get('gb') || .2);   // light-box strength, reflection, tilt, grey of the room
const gemEnv = (() => {
  const s = new THREE.Scene(); s.background = new THREE.Color('#030304');
  { const b = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }));   // a dim grey room, darker below
    const pos = b.geometry.attributes.position, col = []; for (let i = 0; i < pos.count; i++) { const v = GRY * (.35 + .65 * ss(seg(pos.getY(i) / 20, -.6, .7))); col.push(v, v, v * 1.04); }
    b.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.add(b); }
  const strip = (w, h, x, y, z, k, tint = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); m.material.color.multiplyScalar(GK); s.add(m);
  };
  strip(6, 1.1, 0, 6, 1.5, 7); strip(1, 5, 5.5, 1.5, 2, 5, '#fff4e6'); strip(1, 5, -5.5, 1, 1.5, 4.5, '#e8f0ff');
  strip(3, .6, 2, 2.5, 6, 9); strip(3, .6, -2.5, 3.5, 5.5, 6); strip(.5, 3, 0, -1, 6, 3);
  strip(2, 2, 3, -4, -3, 2.5); strip(2.5, .5, -3, 4, -4, 5); strip(8, .4, 0, -5.5, 0, 1.2, '#ffd9b0');
  [['#ff3b30', 4, 3], ['#ff9f0a', -4, 2.5], ['#34c759', 1, 5], ['#0a84ff', -1.5, -4], ['#bf5af2', 5, -1]].forEach(([c, x, z], i) => strip(.35, .35, x, 2 + i * .7, z, 3, c));   // the fire: small coloured flashes
  const pm = new THREE.PMREMGenerator(renderer), tx = pm.fromScene(s, .015).texture; pm.dispose(); return tx;
})();
function gemMat(tint = '#ffffff', rough = 0, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: tint, metalness: 0, roughness: rough, transmission: o.trans ?? 1, ior: 2.42, thickness: .6, specularIntensity: 1,
    envMapIntensity: o.envI ?? 2.6, flatShading: true, side: THREE.DoubleSide, attenuationColor: new THREE.Color(tint), attenuationDistance: 3 });
  if (o.env) m.envMap = o.env;
  if (o.mirror) { m.metalness = 1; m.transmission = 0; m.dispersion = 0; m.iridescence = 0; }   // the cut stone: every facet mirrors either black or a light, as a diamond seems to
  m.dispersion = 5; m.iridescence = .15; return m;
}
const bond = (m, i, a, b, r = 1, s = 1) => {                       // a cylinder of height 1 laid from a to b
  _v.subVectors(b, a); const L = _v.length(); _q.setFromUnitVectors(_y, _v.normalize());
  setIQ(m, i, _p.addVectors(a, b).multiplyScalar(.5), _q, r * s, L * s, r * s);
};

// ── 1 · a cut diamond beside a pencil, life size
const life = SCN.life = grp(scene, [0, YS.life, 0]); floorAt(YS.life, 0, .8);
const DD = .011;                                                  // the diamond: 11 mm across, a brilliant cut
const gemG = new THREE.LatheGeometry([[0, -.43], [.24, -.21], [.5, -.008], [.5, .008], [.4, .085], [.285, .16], [0, .16]].map(([r, y]) => new THREE.Vector2(r * DD, y * DD)), 24);
const gemP = grp(life, [.012, 0, .004]); gemP.rotation.set(deg(GX), deg(20), 0);
const gemC = gemG.toNonIndexed();                                // light and dark wedges, as the pavilion shows through a real brilliant's table
{
  const P = gemC.attributes.position, col = [];
  for (let f = 0; f < P.count; f += 3) {
    let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { x += P.getX(f + k) / 3; y += P.getY(f + k) / 3; z += P.getZ(f + k) / 3; }
    const sg = Math.floor((Math.atan2(z, x) + Math.PI) / TAU * 24 + .5) % 2, v = y > .15 * DD ? (sg ? .3 : .85) : y > 0 ? (sg ? .95 : .72) : (sg ? .55 : .9);
    for (let k = 0; k < 3; k++) col.push(v, v, v);
  }
  gemC.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
}
const gemM = gemMat('#ffffff', 0, { env: gemEnv, mirror: true, envI: GI }); gemM.vertexColors = true;
const gem = mesh(gemC, gemM, gemP);
{ gemP.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(gem); gemP.position.y -= b.min.y - .00005; }
const pen = grp(life, [-.004, 0, .006]); pen.rotation.y = deg(28);          // the pencil, tip toward the diamond
{
  const r = .0036, hy = .866 * r;
  const body = new THREE.CylinderGeometry(r, r, .16, 6, 1); body.translate(0, -.08 - .011, 0); alongX(body);
  mesh(body, phys({ color: '#e7b22b', rough: .38, cc: .7, ccr: .2 }), pen, [0, hy, 0]);
  const wood = new THREE.LatheGeometry([new THREE.Vector2(r, -.011), new THREE.Vector2(.0011, -.0015)], 6); alongX(wood);
  mesh(wood, phys({ color: '#d8ad78', rough: .75, sheen: .3 }), pen, [0, hy, 0]);
  const tip = new THREE.LatheGeometry([new THREE.Vector2(.0011, -.0015), new THREE.Vector2(.00012, .0009), new THREE.Vector2(0, .00095)], 24); alongX(tip);
  mesh(tip, phys({ color: '#3a3c40', metal: .55, rough: .32 }), pen, [0, hy, 0]);
}
const TIPW = () => pen.localToWorld(V3(.0005, .0032, 0));
const GEMW = () => gemP.localToWorld(V3(0, .14 * DD, 0));

// ── 2 · carbon atoms, magnified about ten million times: graphite sheets, then the diamond frame
const at = SCN.at = grp(scene, [0, YS.at, 0]);
const LG = .25, LD = .27, AD = 4 * LD / Math.sqrt(3), NPER = 22, NAT = NPER * 3;
let GP = [], DP = [];
for (let s = 0; s < 3; s++) {                                     // honeycomb sheets, stacked ABA
  const pts = [], a1 = V3(LG * Math.sqrt(3), 0, 0), a2 = V3(LG * Math.sqrt(3) / 2, 0, LG * 1.5), off = s === 1 ? V3(0, 0, LG) : V3(0, 0, 0);
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) for (const b of [V3(0, 0, 0), V3(0, 0, LG)]) {
    const p = a1.clone().multiplyScalar(i).addScaledVector(a2, j).add(b).add(off); p.y = (s - 1) * .59; p.x += .03; p.z -= .05; pts.push(p);
  }
  pts.sort((p, q) => (p.x ** 2 + p.z ** 2) - (q.x ** 2 + q.z ** 2)); GP.push(...pts.slice(0, NPER));
}
{
  const B = [V3(0, 0, 0), V3(0, .5, .5), V3(.5, 0, .5), V3(.5, .5, 0)], pts = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) for (const b of B) for (const o of [V3(0, 0, 0), V3(.25, .25, .25)])
    pts.push(V3(i + b.x + o.x, j + b.y + o.y, k + b.z + o.z).multiplyScalar(AD));
  pts.sort((p, q) => p.length() - q.length()); DP = pts.slice(0, NAT);   // DP[0] is the atom at the centre
}
const MAP = [];                                                   // each graphite atom moves to a diamond site: layer by layer, nearest first
{
  const order = DP.map((p, i) => i).sort((a, b) => DP[a].y - DP[b].y), used = new Set();
  for (let s = 0; s < 3; s++) {
    const pool = order.slice(s * NPER, s * NPER + NPER);
    for (let k = 0; k < NPER; k++) {
      const g = GP[s * NPER + k]; let best = -1, bd = 1e9;
      for (const i of pool) if (!used.has(i)) { const d = (DP[i].x - g.x) ** 2 + (DP[i].z - g.z) ** 2; if (d < bd) { bd = d; best = i; } }
      used.add(best); MAP.push(best);
    }
  }
}
const pairs = (P, L, same) => { const o = []; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if ((!same || same(i, j)) && P[i].distanceTo(P[j]) < L * 1.08) o.push([i, j]); return o; };
const GB = pairs(GP, LG, (i, j) => Math.floor(i / NPER) === Math.floor(j / NPER));
const DB = pairs(DP, LD);
const CENTRE = MAP.indexOf(0), MI = new Map(MAP.map((d, g) => [d, g]));
const atomM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .26, clearcoat: 1, clearcoatRoughness: .12, emissive: '#000000' });
const atoms = inst(new THREE.SphereGeometry(.072, 32, 20), atomM, NAT, at);
const bondG = new THREE.CylinderGeometry(.019, .019, 1, 14, 1);
const gb = inst(bondG, { color: '#c9ccd2', rough: .3, cc: .5 }, GB.length, at), db = inst(bondG, { color: '#ffffff', rough: .28, cc: .6 }, DB.length, at);
for (let i = 0; i < NAT; i++) atoms.setColorAt(i, C('#5a5e66')); atoms.setColorAt(CENTRE, C('#8C8CFF'));
const DB4 = DB.map(([i, j], k) => (i === 0 || j === 0) ? k : -1).filter(k => k >= 0);
for (let k = 0; k < DB.length; k++) db.setColorAt(k, C(DB4.includes(k) ? '#8C8CFF' : '#d8dbe0'));
const plateM = phys({ ...MAT.steelDark(), rough: .35 });
const plates = [1, -1].map(s => mesh(new RoundedBoxGeometry(2.6, .3, 1.9, 4, .03), plateM, at, [0, s * 2.2, 0]));
const hot = new THREE.PointLight('#ff6a2a', 0, 4, 1.6); at.add(hot);

// ── 3 · the crust and the mantle, a block 2.2 units deep (220 km); later a kimberlite pipe erupts through it
const e = SCN.e = grp(scene, [0, YS.e, 0]); floorAt(YS.e - 2.25, 0, 14);
const BW = 2.4, BD = .9, KM = .01;
function vcol(g, f) { const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = f(p.getY(i), n.getY(i), p.getX(i)); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
const vmat = o => { const m = phys(o); m.vertexColors = true; return m; };
const crustG = vcol(new THREE.BoxGeometry(BW, .35, BD, 24, 4, 8).translate(0, -.175, 0), (y, ny) => ny > .5 ? C('#5d6b3c') : C('#7a6650').lerp(C('#5b4a3a'), -y / .35));
mesh(crustG, vmat({ color: '#ffffff', rough: .85 }), e);
const mantleG = vcol(new THREE.BoxGeometry(BW, 1.85, BD, 4, 40, 4).translate(0, -.35 - .925, 0), y => C('#9a4a24').lerp(C('#e0702a'), clamp((-y - .35) / 1.85)));
const mantleM = vmat({ color: '#ffffff', rough: .9, emis: '#ff4a10' }); mantleM.emissiveIntensity = .18;
mesh(mantleG, mantleM, e);
const lineM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#8C8CFF').multiplyScalar(1.6) });
const deepLine = mesh(box(BW, .012, .004, 0, 0, 0), lineM, e, [0, -150 * KM, BD / 2 + .004]); deepLine.castShadow = false;
const tickM = new THREE.MeshBasicMaterial({ color: '#f1efe9' });
for (let k = 0; k <= 4; k++) mesh(box(k % 2 ? .05 : .09, .008, .004), tickM, e, [BW / 2 - (k % 2 ? .025 : .045), -k * 50 * KM, BD / 2 + .004]).castShadow = false;
mesh(box(.006, 2, .004), tickM, e, [BW / 2 - .003, -1, BD / 2 + .004]).castShadow = false;
const EH = 8.849 * KM;                                            // Mount Everest, 8.85 km: seventeen of them, one on top of another
const evG = displace(mergeVertices((() => { const g = new THREE.ConeGeometry(.052, EH, 7, 4); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g.translate(0, EH * .42, 0); })()), .003, 60, 5).translate(0, EH * .08, 0);
vcol(evG, y => y > EH * .55 ? C('#f2f3f5') : C('#6f7378'));
const ev = inst(evG, vmat({ color: '#ffffff', rough: .6 }), 17, e);
const EVT = i => F('n08', .08) + i * (F('n08', .7) - F('n08', .08)) / 16;
const PX = .5, PZ = BD / 2 + .002;                                // the pipe, a carrot of kimberlite, cut by the front face
cutPlane('pipe', PZ);
const pipeM = phys({ color: '#2f3640', rough: .7, cut: 'pipe', mode: 3, cap: '#ff5d1e', capR: .5, scale: .03, emis: '#ff3c0a', lim: [1, -3, -3, 0] });
pipeM.emissiveIntensity = 1.6;
const pipe = mesh(new THREE.LatheGeometry([[0, -1.72], [.03, -1.66], [.055, -1.3], [.1, -.75], [.17, -.25], [.235, -.02], [.26, .012], [0, .012]].map(([r, y]) => new THREE.Vector2(r, y)), 64), pipeM, e, [PX, 0, BD / 2]);
pipe.castShadow = false;
const pipeR = y => y > -.02 ? .25 : y > -.25 ? lerp(.17, .235, (y + .25) / .23) : y > -.75 ? lerp(.1, .17, (y + .75) / .5) : y > -1.3 ? lerp(.055, .1, (y + 1.3) / .55) : .04;
const NXC = 26, XC = [];
for (let i = 0; i < NXC; i++) XC.push({ d: .03 + .5 * h3(i, 1, 51), u: h3(i, 2, 51) * 2 - 1, r: TAU * h3(i, 3, 51), s: .7 + .6 * h3(i, 4, 51), fly: h3(i, 5, 51) });
const xc = inst(new THREE.OctahedronGeometry(.016), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, emissive: '#dfe6ff', emissiveIntensity: .9, flatShading: true }), NXC, e);
const strayM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, emissive: '#dfe6ff', emissiveIntensity: .9, flatShading: true, clearcoat: 1 });
const stray = mesh(new THREE.OctahedronGeometry(.03), strayM, e); stray.castShadow = false;
const NPL = 90, PL = [];
for (let i = 0; i < NPL; i++) PL.push({ t0: 0, a: TAU * h3(i, 1, 52), v: .4 + .9 * h3(i, 2, 52), up: .6 + 1.2 * h3(i, 3, 52), s: .5 + h3(i, 4, 52), hot: h3(i, 5, 52) < .35, dt: .9 * h3(i, 6, 52) });
const plume = inst(new THREE.IcosahedronGeometry(.03, 1), { color: '#ffffff', rough: .9 }, NPL, e);
PL.forEach((p, i) => plume.setColorAt(i, C(p.hot ? '#ff7a2a' : '#6d6a66')));

// ── 4 · mantle rock (peridotite) magnified, around a diamond that grows in it
const deep = SCN.deep = grp(scene, [0, YS.deep, 0]);
const grainG = displace(mergeVertices((() => { const g = new THREE.IcosahedronGeometry(.16, 3); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; })()), .03, 9, 2);
const GR = [];
for (let i = 0; GR.length < 120 && i < 4000; i++) {
  const p = V3(h3(i, 1, 61) * 2 - 1, h3(i, 2, 61) * 2 - 1, h3(i, 3, 61) * 2 - 1).multiplyScalar(1.15);
  if (p.length() < .42 || p.length() > 1.15 || p.z > .18 + .35 * Math.abs(p.x)) continue;
  if (GR.some(g => g.p.distanceTo(p) < .2)) continue;
  const k = h3(i, 4, 61); GR.push({ p, s: .75 + .6 * h3(i, 5, 61), r: [TAU * h3(i, 6, 61), TAU * h3(i, 7, 61), 0], col: k < .6 ? '#5f8f36' : k < .78 ? '#8f1d2b' : k < .92 ? '#2d3b2b' : '#5a6a2e' });
}
const grainM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .45, clearcoat: .6, clearcoatRoughness: .3, emissive: '#ff3a08', emissiveIntensity: 0, transmission: 0 });
const grains = inst(grainG, grainM, GR.length, deep);
GR.forEach((g, i) => { setI(grains, i, g.p.x, g.p.y, g.p.z, g.s, ...g.r); grains.setColorAt(i, C(g.col)); });
const crystal = mesh(new THREE.OctahedronGeometry(.2), gemMat('#fbf7ee', .02), deep); crystal.rotation.set(deg(10), deg(30), deg(8));
const glowD = new THREE.PointLight('#ff6a2a', 0, 5, 1.4); glowD.position.set(0, -.2, .6); deep.add(glowD);
const GRL = GR.reduce((b, g, i) => (g.col === '#5f8f36' && g.p.z > GR[b].p.z - .05 && g.p.x < -.2 && g.p.y > 0 ? i : b), 0);

// ───────── the film runs on the narration's clock: t in seconds, 0 … EDIT ─────────
scene.updateMatrixWorld(true);
const GW = GEMW(), MID = GW.clone().lerp(TIPW(), .5), MIDP = GW.clone().lerp(TIPW(), .72);
const SH = [
  { S: .03, k: [[0, GW.x, GW.y, .062, 16, 34, 0, -230], [Z('n01', -.1), GW.x, GW.y, .056, 18, 22, 0, -230]] },
  { S: .05, k: [[A('n02', .35), MIDP.x, MIDP.y, .17, 20, 12, 0, -40], [Z('n02', .1), MIDP.x, MIDP.y, .16, 22, 2, 0, -40]] },
  { S: 1.6, k: [[A('n03', -.05), 0, YS.at, 4.4, 20, -22, 0, -40], [Z('n03'), 0, YS.at, 4.1, 18, -8, 0, -40], [Z('n04'), 0, YS.at, 3.7, 16, 12, 0, -40], [Z('n05', .2), 0, YS.at, 3.8, 18, 28, 0, -40]] },
  { S: 1.9, k: [[A('n06', .1), 0, YS.at, 6.0, 4, 30, 0, -40], [Z('n06', .25), 0, YS.at, 5.6, 4, 38, 0, -40]] },
  { S: 2.6, k: [[A('n07', .05), 0, YS.e - .6, 8.6, 22, 26, 0, -40], [F('n07', .55), .05, YS.e - 1.05, 10.6, 14, 18, 0, -40], [Z('n07', .2), .05, YS.e - 1.1, 10.4, 12, 14, 0, -40],
    [A('n08', .1), -.45, YS.e - .8, 5.2, 6, 8, 0, -40], [Z('n08', .2), -.45, YS.e - .8, 4.9, 4, 2, 0, -40]] },
  { S: 1.4, k: [[A('n09', .05), 0, YS.deep, 3.5, 12, -18, 0, -40], [Z('n09'), 0, YS.deep, 2.9, 10, -6, 0, -40], [Z('n10', .2), 0, YS.deep, 2.5, 8, 6, 0, -40]] },
  { S: 2.6, k: [[A('n11', .05), .35, YS.e - .85, 6.4, 8, -12, 0, -40], [Z('n11', .2), .35, YS.e - .6, 6.0, 10, -4, 0, -40]] },
  { S: 1.0, k: [[A('n12', .1), PX, YS.e - 1.15, 2.1, 4, -8, 0, -40], [Z('n12', .3), PX, YS.e - 1.07, 1.7, 4, 2, 0, -40]] },
  { S: .05, k: [[A('n13', .1), MIDP.x, MIDP.y, .16, 26, -16, 0, -40], [EDIT, GW.x, GW.y, .07, 30, -34, 0, -40]] },
];
function camAt(t) {
  let a, b, u, S;
  for (let i = 0; i < SH.length; i++) {
    const k = SH[i].k, nx = SH[i + 1];
    if (t <= k[k.length - 1][0] || !nx) {
      let j = 0; while (j < k.length - 2 && t > k[j + 1][0]) j++;
      a = k[j]; b = k[j + 1] ?? k[j]; u = ss(seg(t, a[0], b[0])); S = SH[i].S; break;
    }
    if (t < nx.k[0][0]) { a = k[k.length - 1]; b = nx.k[0]; u = eio(seg(t, a[0], b[0])); S = Math.exp(lerp(Math.log(SH[i].S), Math.log(nx.S), u)); break; }
  }
  const v = i => lerp(a[i], b[i], u), tg = V3(v(1), v(2), 0);
  const d = Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), u));
  lights(tg, S, v(5)); setCam(tg, d, v(4), v(5), 26, v(6), v(7), 9 * d);
}
const MORPH0 = F('n04', .3), MORPH1 = F('n04', .58), SLIDE = F('n03', .7);
const MAGMA0 = F('n11', .1), MAGMA1 = F('n11', .62), BLOW = F('n11', .66);
const magmaH = t => lerp(-1.75, .03, eio(seg(t, MAGMA0, MAGMA1)));
const _a = V3(0, 0, 0), _b = V3(0, 0, 0), ATP = Array.from({ length: NAT }, () => V3(0, 0, 0));
function state(t) {
  TIME.value = t;
  // 2 · graphite: three sheets, the top and bottom slide apart; then each atom locks onto four others
  const sl = R(t, SLIDE, SLIDE + 1.1) * (1 - R(t, A('n04', -.2), MORPH0)), mo = eio(seg(t, MORPH0, MORPH1));
  for (let i = 0; i < NAT; i++) {
    const s = Math.floor(i / NPER), g = GP[i];
    _a.copy(g); _a.x += (s - 1) * .45 * sl;
    ATP[i].lerpVectors(_a, DP[MAP[i]], mo);
    const sq = 1 - .035 * R(t, F('n06', .2), F('n06', .55));
    setI(atoms, i, ATP[i].x, ATP[i].y * sq, ATP[i].z, 1 + .25 * (i === CENTRE) * R(t, F('n04', .62), F('n04', .72)));
  }
  atoms.instanceMatrix.needsUpdate = true;
  GB.forEach(([i, j], k) => bond(gb, k, ATP[i], ATP[j], 1, 1 - ss(seg(mo, 0, .35))));
  gb.instanceMatrix.needsUpdate = true;
  DB.forEach(([i, j], k) => { const lit = DB4.includes(k); bond(db, k, ATP[MI.get(i)], ATP[MI.get(j)], lit ? 1.25 : 1, ss(seg(mo, .55, 1)) * (lit ? 1 : 1)); });
  db.instanceMatrix.needsUpdate = true;
  at.rotation.y = .12 * t - .8 + .4 * R(t, A('n05'), Z('n05'));
  const pr = eio(seg(t, F('n06', .15), F('n06', .5))) * (1 - R(t, Z('n06', .1), Z('n06', .6)));
  plates[0].position.y = lerp(2.2, 1.06, pr); plates[1].position.y = -plates[0].position.y; plates.forEach(p => { p.visible = pr > .001; });
  const ht = R(t, F('n06', .6), F('n06', .9)) * (1 - R(t, Z('n06', .1), Z('n06', .6)));
  atomM.emissive.set('#ff5a1a'); atomM.emissiveIntensity = .9 * ht; hot.intensity = 6 * ht;
  // 3 · the block: the 150 km line, the Everests; the eruption
  deepLine.scale.x = Math.max(.001, eo(seg(t, F('n07', .55), F('n07', .75))));
  for (let i = 0; i < 17; i++) { const k = eo(seg(t, EVT(i), EVT(i) + .3)); setI(ev, i, -.62 - (i % 2) * .02, -(i + 1) * EH, BD / 2 + .06, k > .001 ? k : 0, 0, .7 * i, 0); }
  ev.instanceMatrix.needsUpdate = true;
  const h = magmaH(t); pipeM.userData.U.uLim.value.set(YS.e - 3, YS.e + h, 0, 0); pipe.visible = t > MAGMA0;
  XC.forEach((c, i) => {
    let y = h - .06 - c.d * .9, out = 0;
    if (y > -.01) { out = seg(t, BLOW + .1 * c.fly, BLOW + .9 + .3 * c.fly); y = -.01 + out * (.5 + .5 * c.fly); }
    const x = PX + c.u * pipeR(Math.min(y, 0)) * .75 + out * Math.cos(c.r) * .25;
    setI(xc, i, x, y, PZ + .02 + out * .05, t > MAGMA0 && y > -1.7 && out < .98 ? c.s * (1 - ss(seg(out, .7, 1))) : 0, t * 2 + c.r, c.r, 0);
  });
  xc.instanceMatrix.needsUpdate = true;
  const sy = Math.min(lerp(-1.55, -1.08, seg(t, MAGMA0 + .3, Z('n12', .3))), h - .1);
  stray.position.set(PX - .02, sy, PZ + .03); stray.rotation.set(t * .7, t * .5, .3); stray.visible = h > -1.5;
  const dk = R(t, F('n12', .3), F('n12', .8));
  strayM.color.lerpColors(C('#ffffff'), C('#26272a'), dk); strayM.emissiveIntensity = .9 * (1 - dk); strayM.roughness = .05 + .55 * dk;
  PL.forEach((p, i) => {
    const v = seg(t, BLOW + p.dt * .6, BLOW + p.dt * .6 + 2.2), on = v > 0 && v < 1;
    const r = .05 + p.v * .45 * eo(v), y = .02 + p.up * .9 * eo(v) - .25 * v * v;
    setI(plume, i, PX + Math.cos(p.a) * r, y, BD / 2 + Math.sin(p.a) * r * .6, on ? p.s * (1 + 1.6 * v) * (1 - ss(seg(v, .75, 1))) : 0, p.a, p.a * 2, 0);
  });
  plume.instanceMatrix.needsUpdate = true;
  // 4 · deep in the mantle: hot rock, a crystal grows and waits
  const g = eo(seg(t, F('n09', .45), Z('n09', .3)));
  crystal.scale.setScalar(.04 + .96 * g); crystal.rotation.y = deg(30) + .18 * t; crystal.visible = t > A('n09', -.6);
  grainM.emissiveIntensity = .03 + .05 * R(t, F('n09', .1), F('n09', .4)); glowD.intensity = .6 + .9 * R(t, F('n09', .1), F('n09', .4));
  // 1 · the diamond turns a little, catching the light
  gem.rotation.y = .1 * t;
}

// ───────── text layer: Thin Section (brand.css) ─────────
const STAIN = '#8C8CFF'; document.documentElement.style.setProperty('--stain', STAIN);
const MARK = `<svg class="mk" viewBox="0 0 132 44" width="66" height="22"><rect x="2" y="2" width="128" height="40" rx="2.5" fill="rgba(241,239,233,.08)" stroke="#F1EFE9" stroke-width="3.6"/><path fill-rule="evenodd" fill="${STAIN}" d="M31.6 22a18.4 12.4 0 1 0 36.8 0a18.4 12.4 0 1 0 -36.8 0zM42 22a8 4.2 0 1 1 16 0a8 4.2 0 1 1 -16 0z"/><rect x="94" y="3.6" width="34.4" height="36.8" fill="#F1EFE9"/><rect x="94" y="3.6" width="5.6" height="36.8" fill="${STAIN}"/></svg>`;
div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '460px', background: 'linear-gradient(rgba(11,12,14,.8), rgba(11,12,14,.62) 300px, rgba(11,12,14,0))' });
const scrim = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '820px', background: 'linear-gradient(rgba(11,12,14,.62), rgba(11,12,14,.38) 62%, rgba(11,12,14,0))' });
div('brand', `${MARK}<span class="wm"><i>Thin</i><b>Section</b></span><span class="no">No. 005</span>`);
const hookEl = div('hook', HOOK);
const KICKS = [[A('n02', -.1), Z('n02', .3), '01', 'Diamond and pencil · life size'], [A('n03', -.1), Z('n03', .3), '02', 'Graphite · atom by atom'],
  [A('n04', -.1), Z('n05', .4), '03', 'Diamond · atom by atom'], [A('n06', 0), Z('n06', .3), '04', 'What it takes'],
  [A('n07', 0), Z('n08', .3), '05', 'Crust and mantle · schematic'], [A('n09', 0), Z('n10', .3), '06', 'Mantle rock · magnified'],
  [A('n11', 0), Z('n11', .3), '07', 'A kimberlite eruption'], [A('n12', 0), Z('n12', .4), '08', 'Too slow']]
  .map(([a, b, n, h]) => ({ a, b, d: div('fig', `<b>Fig. ${n}</b>&nbsp;&nbsp;${h}`) }));
const SHEET = GP.reduce((b, p, i) => (i >= 2 * NPER && p.x > GP[b].x ? i : b), 2 * NPER);
const LAB = [
  { id: 'diamond', plate: 1, i: '01', name: 'Diamond', sub: 'pure carbon', on: F('n02', .12), out: Z('n02', .1), at: GEMW, pin: [1000, 1180] },
  { id: 'graphite', i: '02', name: 'Graphite', sub: 'pencil “lead”, pure carbon', on: F('n02', .62), out: Z('n02', .1), at: TIPW, pin: [560, 470] },
  { id: 'sheet', plate: 1, i: '01', name: 'Sheet of atoms', sub: 'weak bonds between sheets', on: F('n03', .4), out: Z('n03', -.1), at: () => at.localToWorld(ATP[SHEET].clone()), pin: [1000, 1180] },
  { id: 'atom', plate: 1, i: '01', name: 'Carbon atom', sub: 'four bonds', on: F('n04', .62), out: Z('n04', -.1), at: () => at.localToWorld(ATP[CENTRE].clone()), pin: [1000, 1180] },
  { id: 'depth', i: '01', name: '150 km', sub: 'diamonds form below this', on: F('n07', .62), out: A('n08', .7), at: () => e.localToWorld(V3(BW / 2 - .1, -150 * KM, BD / 2)), pin: [1000, 470] },
  { id: 'mantle', plate: 1, i: '02', name: 'Mantle', sub: 'hot, solid rock', on: F('n07', .8), out: A('n08', .7), at: () => e.localToWorld(V3(.3, -1.85, BD / 2)), pin: [1000, 1180] },
  { id: 'olivine', i: '01', name: 'Olivine', sub: 'mantle rock', on: F('n09', .25), out: Z('n09', .1), at: () => deep.localToWorld(GR[GRL].p.clone()), pin: [560, 470] },
  { id: 'crystal', plate: 1, i: '02', name: 'Diamond crystal', sub: 'magnified', on: F('n09', .75), out: Z('n10', -.1), at: () => deep.localToWorld(V3(0, .2 * crystal.scale.x, 0)), pin: [1000, 1180] },
  { id: 'pipe', i: '01', name: 'Kimberlite', sub: 'magma from the mantle', on: F('n11', .45), out: Z('n11', -.1), at: () => e.localToWorld(V3(PX, -.7, PZ)), pin: [560, 470] },
  { id: 'slow', plate: 1, i: '01', name: 'A slow crystal', sub: 'turns back into graphite', on: F('n12', .45), out: Z('n12', .1), at: () => stray.getWorldPosition(V3(0, 0, 0)), pin: [1000, 1180] },
].map(l => {
  const box = div('lab r' + (l.plate ? ' p' : ''), `<span class="i">${l.i}</span><div class="n">${l.name}</div>${l.sub ? `<div class="s">${l.sub}</div>` : ''}`);
  const NS = 'http://www.w3.org/2000/svg', ln = document.createElementNS(NS, 'line'), c1 = document.createElementNS(NS, 'circle'), c2 = document.createElementNS(NS, 'circle');
  ln.setAttribute('stroke', 'rgba(241,239,233,.72)'); ln.setAttribute('stroke-width', '1.6');
  c1.setAttribute('r', 5); c1.setAttribute('fill', '#f1efe9'); c2.setAttribute('fill', 'none'); c2.setAttribute('stroke', STAIN); c2.setAttribute('stroke-width', '1.8');
  svg.append(ln, c1, c2); return { ...l, box, ln, c1, c2 };
});
const TAGS = [{ h: 'both pure <b>carbon</b>', on: F('n02', .85), out: Z('n02', .2) }, { h: 'sheets <b>slide</b>', on: SLIDE + .2, out: Z('n03') },
  { h: '<b>4 bonds</b> per atom', on: F('n04', .7), out: Z('n04', .1) }, { h: 'hardest <b>natural</b> material', on: F('n05', .4), out: Z('n05', .3) },
  { h: 'not made from <b>coal</b>', on: F('n07', .15), out: F('n07', .6) }, { h: '<b>≈ 17 ×</b> Mount Everest', on: F('n08', .55), out: Z('n08', .2) },
  { h: 'over <b>1,000 °C</b>', on: F('n09', .3), out: Z('n09', .2) }, { h: 'up to <b>3.5 billion</b> years', on: F('n10', .55), out: Z('n10', .2) },
  { h: '<b>10 to 45 hours</b> to the surface', on: F('n11', .72), out: Z('n11', .2) }].map(g => ({ ...g, d: div('chip', g.h, { left: 'auto', right: '80px', top: '268px' }) }));
const capEl = div('cap', '');
const cover = div('', '', { position: 'absolute', left: 0, top: 0, width: '1080px', height: '1920px', background: '#0B0C0E', opacity: 0 });
function overlay(t) {
  const hk = 1 - ss(seg(t, Z('n01', -.45), Z('n01', -.1))); hookEl.style.opacity = hk; scrim.style.opacity = hk;
  for (const k of KICKS) k.d.style.opacity = ss(seg(t, k.a + .1, k.a + .5)) * (1 - ss(seg(t, k.b - .4, k.b)));
  for (const l of LAB) {
    const vis = t >= l.on && t < l.out + .35;
    if (!vis) { l.box.style.opacity = 0; for (const el of [l.ln, l.c1, l.c2]) el.setAttribute('opacity', 0); continue; }
    const [ax, ay] = proj(l.at()), grow = eo(seg(t, l.on, l.on + .38)), txt = ss(seg(t, l.on + .18, l.on + .5)), gone = 1 - ss(seg(t, l.out, l.out + .35)), [px, py] = l.pin;
    l.box.style.right = (W - px) + 'px'; l.box.style.top = (py + 10 * (1 - txt)) + 'px'; l.box.style.opacity = txt * gone;
    const r = l.box.getBoundingClientRect(), ex = clamp(ax, r.left - 16, r.right + 16), ey = clamp(ay, r.top - 12, r.bottom + 12);
    l.ln.setAttribute('x1', ax); l.ln.setAttribute('y1', ay); l.ln.setAttribute('x2', ax + (ex - ax) * grow); l.ln.setAttribute('y2', ay + (ey - ay) * grow);
    l.c1.setAttribute('cx', ax); l.c1.setAttribute('cy', ay); l.c2.setAttribute('cx', ax); l.c2.setAttribute('cy', ay); l.c2.setAttribute('r', 5 + 6.5 * grow);
    for (const el of [l.ln, l.c1, l.c2]) el.setAttribute('opacity', gone);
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
  scene.updateMatrixWorld(true); post.composer.render(); overlay(t);
}
const S0 = +(Q.get('s0') || 0), S1 = +(Q.get('s1') || EDIT);          // ?s0=&s1= renders a slice of the film
window.DUR = S1 - S0;
window.render = u => frame(S0 + u);

// ───────── sound and cue events, on the film's clock (read by mix_005.py) ─────────
{
  const ev2 = [], at2 = (t, type, o = {}) => ev2.push({ t: +t.toFixed(3), type, ...o }), rnd = (t, k) => h3(t, k, 1);
  at2(.2, 'bed', { t1: Z('n02', .3), lo: 2500, hi: 8000, v: .015 });                                                     // a quiet room
  for (const id of ['n03', 'n06', 'n07', 'n09', 'n11', 'n12', 'n13']) at2(A(id, -.55), 'whoosh', { d: 1.0, v: .65 });   // the camera moves on
  at2(SLIDE + .05, 'slide', { v: .45 }); at2(SLIDE + .2, 'slide', { v: .3 });                                             // the sheets slide
  for (let i = 0; i < 14; i++) { const tt = MORPH0 + (MORPH1 - MORPH0) * (.45 + .55 * i / 13) + .05 * rnd(i, 1); at2(tt, 'tick', { v: .16 + .14 * rnd(i, 2), pan: (rnd(i, 3) - .5) * .8 }); }   // atoms lock
  at2(F('n04', .64), 'tick', { v: .45 });
  at2(F('n06', .45), 'land', { v: .9 }); at2(F('n06', .47), 'land', { v: .6 });                                           // the plates press
  at2(F('n06', .6), 'bed', { t1: Z('n06', .4), lo: 60, hi: 400, v: .035, mod: .6 });                                       // heat
  at2(A('n07', 0), 'bed', { t1: Z('n08', .3), lo: 50, hi: 260, v: .03, mod: .3 });                                         // deep earth
  at2(F('n07', .6), 'slide', { v: .3 });
  for (let i = 0; i < 17; i++) at2(EVT(i) + .05, 'tick', { v: .14 + .05 * (i % 3), pan: -.3 });                           // the Everests stack up
  at2(A('n09', 0), 'bed', { t1: Z('n10', .3), lo: 70, hi: 500, v: .035, mod: .4 });                                        // hot rock
  for (let i = 0; i < 6; i++) at2(F('n09', .5) + i * .35, 'tick', { v: .12 + .03 * i, pan: .1 });                          // the crystal grows
  at2(MAGMA0, 'bed', { t1: Z('n12', .3), lo: 40, hi: 300, v: .05, mod: .8 });                                              // magma rises
  at2(BLOW, 'boom', { v: 1 }); at2(BLOW + .02, 'crack', { v: .6 }); at2(BLOW + .05, 'beat', { v: 1 }); at2(BLOW + .5, 'beat', { v: .6 });                     // the eruption
  at2(F('n12', .35), 'beat', { v: .5 });
  at2(A('n13', 0), 'bed', { t1: EDIT - .3, lo: 2500, hi: 8000, v: .015 });
  for (const l of LAB) at2(l.on, 'label', { id: l.id });
  for (const c of CUES) ev2.push({ t: c.t0, type: 'sub', t1: c.t1, text: c.text });
  window.EV = ev2.sort((a, b) => a.t - b.t);
}
Promise.all(['600 100px "Newsreader"', '280 34px "Newsreader"', 'italic 500 100px "Newsreader"', '580 54px "Newsreader"', '600 50px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f))).then(() => { frame(S0); window.READY = true; });
