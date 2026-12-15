// Thin Section — the on-screen text layer shared by every film (components are styled in brand.css).
const Q = new URLSearchParams(location.search), W = 1920;
export const STAINS = { field: '#F2B441', body: '#EE6C8A', animal: '#35BFA9', earth: '#8C8CFF' };   // one stain per series
export const STAIN = STAINS[Q.get('s') || 'field'];
document.documentElement.style.setProperty('--stain', STAIN);
const ov = document.getElementById('ov'), svg = document.getElementById('lines');
export const div = (cls, html, css = {}) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; Object.assign(d.style, css); ov.appendChild(d); return d; };
// the mark: a microscope slide — glass, a lit specimen, a label
export const MARK = (w = 66, stain = STAIN) => `<svg class="mk" viewBox="0 0 132 44" width="${w}" height="${w / 3}"><rect x="2" y="2" width="128" height="40" rx="2.5" fill="rgba(241,239,233,.08)" stroke="#F1EFE9" stroke-width="3.6"/><path fill-rule="evenodd" fill="${stain}" d="M31.6 22a18.4 12.4 0 1 0 36.8 0a18.4 12.4 0 1 0 -36.8 0zM42 22a8 4.2 0 1 1 16 0a8 4.2 0 1 1 -16 0z"/><rect x="94" y="3.6" width="34.4" height="36.8" fill="#F1EFE9"/><rect x="94" y="3.6" width="5.6" height="36.8" fill="${stain}"/></svg>`;
export const WM = '<span class="wm"><i>Thin</i><b>Section</b></span>';
export const brand = no => div('brand', `${MARK()}${WM}<span class="no">No. ${no}</span>`);
export const fig = (n, t) => div('fig', `<b>Fig. ${n}</b>&nbsp;&nbsp;${t}`);
export const hook = h => div('hook', h);
export const cap = h => div('cap', `<span>${h}</span>`);
export const chip = (h, css) => div('chip', h, css);
// a specimen label: index, name, one line of data; a leader line runs from the part ([x, y] in px) to the label
export function label([ax, ay], pin, idx, name, spec, side = 'r') {
  const [px, py] = pin;
  const d = div('lab ' + side, `<span class="i">${idx}</span><div class="n">${name}</div>${spec ? `<div class="s">${spec}</div>` : ''}`,
    side === 'r' ? { right: (W - px) + 'px', top: py + 'px' } : { left: px + 'px', top: py + 'px' });
  const r = d.getBoundingClientRect(), ex = Math.min(Math.max(ax, r.left - 16), r.right + 16), ey = Math.min(Math.max(ay, r.top - 12), r.bottom + 12);
  svg.insertAdjacentHTML('beforeend', `<polyline points="${ax},${ay} ${ex},${ey}" fill="none" stroke="rgba(241,239,233,.72)" stroke-width="1.6"/><circle cx="${ax}" cy="${ay}" r="5" fill="#F1EFE9"/><circle cx="${ax}" cy="${ay}" r="11.5" fill="none" stroke="${STAIN}" stroke-width="1.8"/>`);
}
export const endCard = (no, tagline) => { div('end', `${WM}<div class="tl">${tagline}</div>`); div('src', `<b>No. ${no}</b>&nbsp;·&nbsp;Sources in the caption`); };
export const fontsReady = () => Promise.all(['600 100px "Newsreader"', '280 34px "Newsreader"', 'italic 500 100px "Newsreader"', '600 50px "IBM Plex Sans"', '450 36px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map(f => document.fonts.load(f)));

// ───────── the links of « Field to table »: brand line, title, chapter card, end card (added to page/overlay.js by tools/widen.py) ─────────
// S is one segment of links.js: len (s), caps, and optionally title (s, the title leaves), chap ([number, name], the last 2.7 s), end (s, the end card comes on)
export function linkLayer(S) {
  const sst = u => u * u * (3 - 2 * u), sg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const fade = (u, a, b, f = .45) => sst(sg(u, a, a + f)) * (1 - sst(sg(u, b - f, b)));
  div('', '', { position: 'absolute', left: 0, top: 0, width: '1300px', height: '1080px', background: 'linear-gradient(90deg, rgba(11,12,14,.5), rgba(11,12,14,.26) 55%, rgba(11,12,14,0))' });
  const brand = div('brand', `${MARK()}${WM}<span class="no">Field to table</span>`);
  const title = S.title ? div('lt', `<div class="k">Thin Section · the long cut</div><div class="t">Field <em>to</em> table</div><div class="s">Olive oil · Chocolate · Milk</div>`) : null;
  const chap = S.chap ? div('chap', `<div class="k">Chapter ${S.chap[0]}</div><div class="t">${S.chap[1]}</div>`) : null;
  const end = S.end ? div('endw', `${WM}<div class="tl">The natural world, cut open.</div><div class="hd">@thinsectionfilms</div><div class="so"><b>Field to table</b>&nbsp;·&nbsp;Sources in the description</div>`) : null;
  for (const e of [title, chap, end]) if (e) e.style.opacity = 0;
  return u => {
    brand.style.opacity = end ? 1 - sst(sg(u, S.end - .5, S.end)) : 1;
    if (title) title.style.opacity = fade(u, .45, S.title);
    if (chap) chap.style.opacity = fade(u, S.len - 2.7, S.len - .3);
    if (end) end.style.opacity = sst(sg(u, S.end, S.end + .6));
  };
}
