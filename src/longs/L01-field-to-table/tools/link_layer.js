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
