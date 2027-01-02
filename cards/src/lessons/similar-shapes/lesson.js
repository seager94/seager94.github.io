// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['similar', 'enlargement', 'scale factor', 'corresponding sides'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const n1 = v => (+v).toFixed(1);
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);
// The number in a typed answer, or NaN. A unit in letters or a degree sign after it, spaces and commas are ignored.
const readNum = s => { s = String(s).trim().replace(/[\s,]/g, '').replace(/(°|[a-z]+)$/i, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? +s : NaN; };

/* ---------- components ---------- */
function makeChoices(host, items, ctx, multi) {
  const wrap = h('<div class="choices" role="group"></div>');
  const btns = items.map(html => {
    const b = h('<button type="button" class="choice" aria-pressed="false">' + html + '</button>');
    b.onclick = () => {
      if (multi) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      else btns.forEach(x => x.setAttribute('aria-pressed', x === b));
      btns.forEach(x => x.classList.remove('bad', 'good'));
      ctx.touch(sel().length > 0);
    };
    wrap.append(b);
    return b;
  });
  const sel = () => btns.map((b, i) => b.getAttribute('aria-pressed') === 'true' ? i : -1).filter(i => i >= 0);
  host.append(wrap);
  return {
    wrap, sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}


// A typed number with its unit after the box. value() is the number typed (readNum), or NaN.
function makeAnswer(host, label, ctx, pre, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="sm-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => readNum(inp.value),
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';

// One choice per row (from index-laws). rows: [{ lab, ans, why: [feedback if option 0 was picked, if option 1 was] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="sm-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="sm-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
    btns.forEach((b, k) => { b.onclick = () => {
      if (locked) return;
      pick[i] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', j === k));
      row.classList.remove('bad', 'good');
      ctx.touch(pick.every(p => p !== null));
    }; });
    list.append(row);
    return { row, btns };
  });
  host.append(list);
  return {
    // true, or the feedback for the first row that is wrong
    judge() {
      const wrong = rows.map((r, i) => pick[i] !== r.ans ? i : -1).filter(i => i >= 0);
      if (!wrong.length) return true;
      wrong.forEach(i => els[i].row.classList.add('bad'));
      return rows[wrong[0]].why[pick[wrong[0]]];
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="sm-wy"><div class="sm-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="sm-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
// Agree or disagree with each student. claims: [{ who, say, agree, hint, why }]
function makeClaims(host, claims, ctx) {
  const pick = claims.map(() => null);
  let locked = false;
  const list = h('<div class="claims"></div>');
  const rows = claims.map((c, i) => {
    const row = h('<div class="claim"><span class="av" aria-hidden="true">' + c.who[0] + '</span><p><span class="who">' + c.who + ':</span> ' + c.say + '</p><div class="yn" role="group" aria-label="' + c.who + '">' +
      '<button type="button" aria-pressed="false">Agree</button><button type="button" aria-pressed="false">Disagree</button></div></div>');
    const btns = row.querySelectorAll('.yn button');
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k === 0; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    list.append(row);
    return { row, btns };
  });
  function paint(i) {
    const r = rows[i];
    r.btns[0].setAttribute('aria-pressed', pick[i] === true);
    r.btns[1].setAttribute('aria-pressed', pick[i] === false);
    r.row.classList.remove('bad', 'good');
    const w = $('.why', r.row); if (w) w.remove();
  }
  const explain = (i, cls, txt) => { rows[i].row.classList.add(cls); const w = $('.why', rows[i].row); if (w) w.remove(); rows[i].row.append(h('<p class="why">' + txt + '</p>')); };
  host.append(list);
  return {
    wrong: () => claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0),
    hint: i => explain(i, 'bad', claims[i].hint),
    lock() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good', c.why); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
    solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
  };
}

/* ---------- shapes as lists of corners ---------- */
// A shape is a list of corners [[x, y], ...] in order round the shape, in units, with y going up.
const RAD = Math.PI / 180;
const shift = (pts, dx, dy) => pts.map(p => [p[0] + dx, p[1] + dy]);
const grow = (pts, k) => pts.map(p => [p[0] * k, p[1] * k]);
const box = pts => ({ x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), y1: Math.max(...pts.map(p => p[1])) });
const inside = (q, px) => { let c = false; for (let i = 0, j = px.length - 1; i < px.length; j = i++) { const a = px[i], b = px[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const textW = t => String(t).length * 8.6;
// A triangle from its three sides. Corner 0 is at (0, 0) and corner 1 is along the bottom from it.
// sss(s0, s1, s2): side 0 (corner 0 to 1), side 1 (corner 1 to 2) and side 2 (corner 2 to 0).
const sss = (s0, s1, s2) => { const x = (s0 * s0 + s2 * s2 - s1 * s1) / (2 * s0); return [[0, 0], [s0, 0], [x, Math.sqrt(s2 * s2 - x * x)]]; };

// drawShape(P, s): one shape as SVG (from congruent-shapes, with the tick marks and bare arcs of congruence-asa-and-rhs). P turns a point in
// units into a point on the page.
// s: { pts, cls: 'obj' (yellow, the first shape), 'two' (purple, a second shape) or 'ghost' (a dashed outline),
//      labs: a letter for each corner, written outside it ('' for none),
//      sides: { i: text } a label outside the side from corner i to the next corner ('6 cm'; a label that starts
//             with ? is the length to find, in blue),
//      ticks: { i: n } n tick marks across the middle of side i (sides with the same number of ticks are equal),
//      angles: { i: text } an arc in corner i with its size written inside the shape ('40°', or '?' in blue),
//      out: [i, ...] the corners whose angle size is written outside the corner (a narrow corner),
//      arcs: { i: n } n bare arcs in corner i (corners with the same number of arcs are equal), ar: the radius of the
//            first arc in pixels (default 15; a smaller one for a small picture),
//      sq: [i, ...] a small square in each of these corners (a right angle),
//      name: a letter for the whole shape, written at `at` (in units; default: the middle of the corners) }
function drawShape(P, s) {
  const px = s.pts.map(P), n = px.length, cls = s.cls || 'obj';
  const cx = px.reduce((t, p) => t + p[0], 0) / n, cy = px.reduce((t, p) => t + p[1], 0) / n;
  let out = '<polygon class="sm-sh ' + cls + '" points="' + px.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  const corner = i => {
    const v = px[i], a = px[(i + n - 1) % n], b = px[(i + 1) % n], la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const ua = [(a[0] - v[0]) / la, (a[1] - v[1]) / la], ub = [(b[0] - v[0]) / lb, (b[1] - v[1]) / lb];
    const th = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))), bl = Math.hypot(ua[0] + ub[0], ua[1] + ub[1]) || 1;
    return { v, ua, ub, th, bis: [(ua[0] + ub[0]) / bl, (ua[1] + ub[1]) / bl], sweep: ua[0] * ub[1] - ua[1] * ub[0] > 0 ? 1 : 0 };
  };
  const arc = (c, r, q) => '<path class="sm-arc' + q + '" d="M' + n1(c.v[0] + c.ua[0] * r) + ' ' + n1(c.v[1] + c.ua[1] * r) + 'A' + r + ' ' + r + ' 0 0 ' + c.sweep + ' ' + n1(c.v[0] + c.ub[0] * r) + ' ' + n1(c.v[1] + c.ub[1] * r) + '"/>';
  (s.sq || []).forEach(i => {
    const c = corner(i), k = 9;
    out += '<path class="sm-sq" d="M' + n1(c.v[0] + c.ua[0] * k) + ' ' + n1(c.v[1] + c.ua[1] * k) + 'l' + n1(c.ub[0] * k) + ' ' + n1(c.ub[1] * k) + 'l' + n1(-c.ua[0] * k) + ' ' + n1(-c.ua[1] * k) + '"/>';
  });
  Object.keys(s.arcs || {}).forEach(k => { const c = corner(+k); for (let j = 0; j < s.arcs[k]; j++) out += arc(c, (s.ar || 15) + (s.ar ? 4 : 5) * j, ''); });
  Object.keys(s.angles || {}).forEach(k => {
    const i = +k, t = s.angles[k], q = String(t)[0] === '?' ? ' q' : '', c = corner(i), far = (s.out || []).includes(i);
    const r = far ? -(9 + textW(t) / 2) : Math.max(29, (textW(t) / 2 + (q ? 9 : 5)) / Math.tan(c.th / 2));
    out += arc(c, 15, q) + '<text class="sm-lb' + q + '" x="' + n1(c.v[0] + c.bis[0] * r) + '" y="' + n1(c.v[1] + c.bis[1] * r + 5.5) + '" text-anchor="middle">' + t + '</text>';
  });
  Object.keys(s.ticks || {}).forEach(k => {
    const i = +k, cnt = s.ticks[k], a = px[i], b = px[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
    for (let j = 0; j < cnt; j++) {
      const t = (j - (cnt - 1) / 2) * 5.5, x = (a[0] + b[0]) / 2 + ux * t, y = (a[1] + b[1]) / 2 + uy * t;
      out += '<line class="sm-tk" x1="' + n1(x - uy * 6.5) + '" y1="' + n1(y + ux * 6.5) + '" x2="' + n1(x + uy * 6.5) + '" y2="' + n1(y - ux * 6.5) + '"/>';
    }
  });
  Object.keys(s.sides || {}).forEach(k => {
    const i = +k, t = s.sides[k], q = String(t)[0] === '?' ? ' q' : '', a = px[i], b = px[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d;
    if (inside([m[0] + nx * 3, m[1] + ny * 3], px)) { nx = -nx; ny = -ny; }                // the label goes outside the shape
    const off = ((s.ticks || {})[k] ? 12 : 8) + Math.abs(nx) * textW(t) / 2 + Math.abs(ny) * 9;
    out += '<text class="sm-lb' + q + '" x="' + n1(m[0] + nx * off) + '" y="' + n1(m[1] + ny * off + 5.5) + '" text-anchor="middle">' + t + '</text>';
  });
  if (s.labs) px.forEach((p, i) => {
    if (!s.labs[i]) return;
    const d = Math.hypot(p[0] - cx, p[1] - cy) || 1;
    out += '<text class="sm-lb nm" x="' + n1(p[0] + (p[0] - cx) / d * 14) + '" y="' + n1(p[1] + (p[1] - cy) / d * 14 + 5.5) + '" text-anchor="middle">' + s.labs[i] + '</text>';
  });
  if (s.name) { const c = s.at ? P(s.at) : [cx, cy]; out += '<text class="sm-lb nm" x="' + n1(c[0]) + '" y="' + n1(c[1] + 5.5) + '" text-anchor="middle">' + s.name + '</text>'; }
  return out;
}

// a line of text in a picture
const lab = (x, y, anchor, t, cls) => '<text class="sm-lb' + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';

/* ---------- figPic: shapes drawn to scale in one picture ---------- */
// o: { w, h: the size of the picture in units, u: pixels for one unit, org: [x, y] where the point (0, 0) sits,
//      shapes: [shape, ...] as for drawShape,
//      texts: [{ at: [x, y] in units, dx, dy: a shift in pixels, t, cls: 'nm' (a bold letter) or 'cap' }],
//      say: the description }
// figSvg(o, extra) is the picture (extra: more SVG, drawn on top; it gets the same P), figPic(o, cap) the same as HTML.
function figGeo(o) {
  const u = o.u || 22, pad = 8, org = o.org || [0, 0];
  return { u, pad, W: o.w * u + 2 * pad, H: o.h * u + 2 * pad, P: p => [pad + (p[0] + org[0]) * u, pad + (o.h - p[1] - org[1]) * u] };
}
function figSvg(o, extra, live) {
  const g = figGeo(o);
  let s = '';
  (o.shapes || []).forEach(sh => { s += drawShape(g.P, sh); });
  (o.texts || []).forEach(t => { const p = g.P(t.at); s += lab(p[0] + (t.dx || 0), p[1] + (t.dy || 0) + 5.5, 'middle', t.t, t.cls); });
  if (extra) s += extra(g);
  return '<svg class="sm-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + (o.say || 'A picture of shapes') + '">' + s + '</svg>';
}
const figW = o => '--sm-w:' + (figGeo(o).W / 15 * (o.s || 1)).toFixed(2) + 'rem';
const figPic = (o, cap) => '<div class="sm-pic" style="' + figW(o) + '">' + figSvg(o) + (cap ? '<p class="sm-cap">' + cap + '</p>' : '') + '</div>';
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const holder = h('<div class="sm-hold">' + html + '</div>');
  host.append(holder);
  return { update(html2) { holder.innerHTML = html2; } };
}

/* ---------- pairPic: shapes side by side (from congruent-shapes) ---------- */
// Two (or more) shapes drawn side by side to the same scale. Each shape is given by its corners in units, wherever
// it is: the picture sets them out from left to right, centred top to bottom.
// o: { shapes: [shape, ...] as for drawShape, u: the most pixels for one unit (default 40; the picture is always
//      made to fit a width of 350), gap: the pixels between shapes (default 40), padX, padY: the margins, for labels,
//      say: the description }
function pairGeo(o) {
  const padX = o.padX == null ? 30 : o.padX, padY = o.padY == null ? 26 : o.padY, gap = o.gap == null ? 40 : o.gap, W = 350;
  const bs = o.shapes.map(s => box(s.pts)), sumW = bs.reduce((t, b) => t + b.x1 - b.x0, 0), maxH = Math.max(...bs.map(b => b.y1 - b.y0));
  const u = Math.min(o.u || 40, (W - 2 * padX - gap * (bs.length - 1)) / sumW);
  let x = (W - sumW * u - gap * (bs.length - 1)) / 2;
  const Ps = bs.map(b => { const x0 = x, top = padY + (maxH - (b.y1 - b.y0)) / 2 * u; x += (b.x1 - b.x0) * u + gap; return p => [x0 + (p[0] - b.x0) * u, top + (b.y1 - p[1]) * u]; });
  return { W, H: 2 * padY + maxH * u, Ps, u };
}
function pairSvg(o) {
  const g = pairGeo(o);
  return '<svg class="sm-svg" viewBox="0 0 ' + g.W + ' ' + n1(g.H) + '" role="img" aria-label="' + (o.say || 'Two shapes side by side') + '">' + o.shapes.map((sh, k) => drawShape(g.Ps[k], sh)).join('') + '</svg>';
}
const pairPic = (o, cap) => '<div class="sm-pic" style="--sm-w:' + (350 / 15 * (o.s || 1)).toFixed(2) + 'rem">' + pairSvg(o) + (cap ? '<p class="sm-cap">' + cap + '</p>' : '') + '</div>';

/* ---------- transformations ---------- */
// apply(points, t): the image of a list of points [[x, y], ...] under the transformation t (from
// translations-and-reflections, with the enlargement added in this lesson):
//   { type: 'translate', dx, dy } (right and up are positive),
//   { type: 'reflect', axis: 'x' or 'y' } (the mirror line is that axis),
//   { type: 'rotate', turns: quarter turns anticlockwise (negative for clockwise), about: [x, y] (default the origin) },
//   { type: 'enlarge', k: the scale factor (greater than 0), about: [x, y] the centre (default the origin) }.
function apply(pts, t) {
  return pts.map(p => {
    if (t.type === 'translate') return [p[0] + t.dx, p[1] + t.dy];
    if (t.type === 'reflect') return t.axis === 'x' ? [p[0], -p[1] + 0] : [-p[0] + 0, p[1]];
    const c = t.about || [0, 0];
    if (t.type === 'enlarge') return [c[0] + (p[0] - c[0]) * t.k, c[1] + (p[1] - c[1]) * t.k];
    const n = (((t.turns || 0) % 4) + 4) % 4;
    let x = p[0] - c[0], y = p[1] - c[1];
    for (let i = 0; i < n; i++) { const nx = -y; y = x; x = nx; }
    return [x + c[0] + 0, y + c[1] + 0];
  });
}

/* ---------- makeEnlarge: enlarge a shape from a centre (new in this lesson) ---------- */
// A shape on a grid of unit squares with a marked centre, O, and a row of buttons for the scale factor. The image is
// drawn in purple, with a dashed ray from O through each pair of matching corners.
// o: { w, h: the size of the grid in units, u: pixels for one unit (default 26),
//      org: [x, y] where the centre O sits on the grid; the corners of the shape are given from O,
//      pts: the corners of the shape, labs: a letter for each corner, obj: more marks for the shape (as for drawShape),
//      ilabs: a letter for each corner of the image, img: more marks for the image,
//      ks: the scale factors offered (default 0.5, 1, 1.5, 2 and 3: leave out any whose image would not fit the grid),
//      k0: the scale factor at the start (default 1),
//      fixed: a scale factor that cannot be changed; there are no buttons, and the image stays hidden, with short
//             rays, until show() is called,
//      say: the description of the shape }
// enlSvg(o, st) is the picture: st = { k, image: true to draw the image }. enlPic(o, st) is a still one as HTML.
// makeEnlarge(host, o, onchange) returns { k(), set(k), show(), update(more options), lock() }.
const kName = k => k === 0.5 ? '½' : String(k);
function enlGeo(o) {
  const u = o.u || 26, pad = 8, org = o.org || [1, 1];
  return { u, pad, W: o.w * u + 2 * pad, H: o.h * u + 2 * pad, P: p => [pad + (p[0] + org[0]) * u, pad + (o.h - p[1] - org[1]) * u] };
}
function enlSvg(o, st) {
  const g = enlGeo(o), u = g.u, pad = g.pad, k = st.k, img = apply(o.pts, { type: 'enlarge', k });
  let s = '<rect class="sm-bg" x="' + pad + '" y="' + pad + '" width="' + o.w * u + '" height="' + o.h * u + '"/>';
  for (let i = 0; i <= o.w; i++) s += '<line class="sm-gl" x1="' + (pad + i * u) + '" y1="' + pad + '" x2="' + (pad + i * u) + '" y2="' + (pad + o.h * u) + '"/>';
  for (let j = 0; j <= o.h; j++) s += '<line class="sm-gl" x1="' + pad + '" y1="' + (pad + j * u) + '" x2="' + (pad + o.w * u) + '" y2="' + (pad + j * u) + '"/>';
  const O = g.P([0, 0]);
  o.pts.forEach(p => {                                   // a ray from O through the corner and, if it is drawn, its image
    const far = st.image ? Math.max(1, k) : 1, d = Math.hypot(p[0], p[1]), ext = far + (st.image ? 0.45 : 0.7) / d, e = g.P([p[0] * ext, p[1] * ext]);
    s += '<line class="sm-ray" x1="' + n1(O[0]) + '" y1="' + n1(O[1]) + '" x2="' + n1(e[0]) + '" y2="' + n1(e[1]) + '"/>';
  });
  // a letter beside each corner: to one side of its ray, the side away from the middle of the shape
  const letters = (pts, labs) => {
    const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length, cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
    return pts.map((p, i) => {
      const d = Math.hypot(p[0], p[1]) || 1, side = (-p[1] * (cx - p[0]) + p[0] * (cy - p[1])) > 0 ? -1 : 1, q = g.P(p);
      return lab(q[0] + side * -p[1] / d * 14, q[1] - side * p[0] / d * 14 + 5.5, 'middle', labs[i], 'nm');
    }).join('');
  };
  s += drawShape(g.P, more({ pts: o.pts }, o.obj));
  if (st.image) s += drawShape(g.P, more({ pts: img, cls: 'two' }, o.img));
  if (o.labs) s += letters(o.pts, o.labs);
  if (st.image && k !== 1 && o.ilabs) s += letters(img, o.ilabs);
  s += '<circle class="sm-cen" cx="' + n1(O[0]) + '" cy="' + n1(O[1]) + '" r="4.5"/>' + lab(O[0] - 11, O[1] + 17, 'middle', 'O', 'nm');
  const said = (o.say || 'A shape on a grid, with a centre O') + (st.image ? (k === 1 ? '. The scale factor is 1: the purple image lies exactly on the shape.' : '. The scale factor is ' + kName(k) + ': every corner of the purple image is ' + (k === 0.5 ? 'half' : k + ' times') + ' as far from O as the matching corner of the shape.') : '. The image is not drawn yet.');
  return '<svg class="sm-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + said + '">' + s + '</svg>';
}
const enlW = o => '--sm-w:' + (enlGeo(o).W / 15).toFixed(2) + 'rem';
const enlPic = (o, st) => '<div class="sm-pic" style="' + enlW(o) + '">' + enlSvg(o, st) + '</div>';
function makeEnlarge(host, o, onchange) {
  const ks = o.ks || [0.5, 1, 1.5, 2, 3];
  let k = o.fixed || o.k0 || 1, image = !o.fixed, locked = false;
  const wrap = h('<div class="sm-enl"><div class="sm-pic" style="' + enlW(o) + '"></div>' + (o.fixed ? '' : '<div class="sm-ks"><span id="sm-kl">Scale factor</span><div class="yn" role="group" aria-labelledby="sm-kl">' +
    ks.map(v => '<button type="button" data-k="' + v + '" aria-pressed="false"' + (v === 0.5 ? ' aria-label="one half"' : '') + '>' + kName(v) + '</button>').join('') + '</div></div><p class="sm-read" aria-live="polite"></p>') + '</div>');
  const pic = $('.sm-pic', wrap), read = $('.sm-read', wrap), btns = [...wrap.querySelectorAll('.sm-ks button')];
  function draw() {
    pic.innerHTML = enlSvg(o, { k, image });
    btns.forEach(b => { b.setAttribute('aria-pressed', +b.dataset.k === k); b.disabled = locked; });
    if (read) read.textContent = k === 1 ? 'Scale factor 1: the image lies exactly on the shape.' : 'Scale factor ' + kName(k) + ': each corner of the image is ' + (k === 0.5 ? 'half' : k + ' times') + ' as far from O.';
  }
  btns.forEach(b => { b.onclick = () => { if (locked) return; k = +b.dataset.k; draw(); if (onchange) onchange(k); }; });
  draw();
  host.append(wrap);
  return {
    k: () => k,
    set(v) { k = v; draw(); },
    show() { image = true; draw(); },
    update(o2) { o = more(o, o2); draw(); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- a Cartesian plane with a point or two ---------- */
// planeSvg(o): the first quadrant, with numbered axes. o: { w, h: how far the axes go, u: pixels for one unit,
//   pts: [{ at: [x, y], name, cls: '' (yellow) or 'two' (purple) }], ray: [x, y] a dashed ray from the origin to here, say }
function planeSvg(o) {
  const u = o.u || 28, L = 26, T = 12, R = 18, B = 24, W = L + o.w * u + R, H = T + o.h * u + B, P = p => [L + p[0] * u, T + (o.h - p[1]) * u];
  let s = '<rect class="sm-bg" x="' + L + '" y="' + T + '" width="' + o.w * u + '" height="' + o.h * u + '"/>';
  for (let i = 0; i <= o.w; i++) s += '<line class="sm-gl" x1="' + (L + i * u) + '" y1="' + T + '" x2="' + (L + i * u) + '" y2="' + (T + o.h * u) + '"/>' + '<text class="sm-axn" x="' + (L + i * u) + '" y="' + (T + o.h * u + 17) + '" text-anchor="middle">' + i + '</text>';
  for (let j = 0; j <= o.h; j++) s += '<line class="sm-gl" x1="' + L + '" y1="' + (T + j * u) + '" x2="' + (L + o.w * u) + '" y2="' + (T + j * u) + '"/>' + (j ? '<text class="sm-axn" x="' + (L - 8) + '" y="' + (T + (o.h - j) * u + 5) + '" text-anchor="end">' + j + '</text>' : '');
  s += '<path class="sm-ax" d="M' + L + ' ' + T + 'V' + (T + o.h * u) + 'H' + (L + o.w * u) + '"/>' +
    '<text class="sm-v" x="' + (L + o.w * u + 6) + '" y="' + (T + o.h * u + 5) + '">x</text><text class="sm-v" x="' + (L + 7) + '" y="' + (T + 9) + '">y</text>';
  if (o.ray) { const a = P([0, 0]), b = P(o.ray); s += '<line class="sm-ray" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>'; }
  (o.pts || []).forEach(q => { const c = P(q.at); s += '<circle class="sm-pt' + (q.cls ? ' ' + q.cls : '') + '" cx="' + c[0] + '" cy="' + c[1] + '" r="5.5"/>' + lab(c[0] - 12, c[1] - 9, 'middle', q.name, 'nm'); });
  return { W, svg: '<svg class="sm-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + o.say + '">' + s + '</svg>' };
}
const planePic = o => { const p = planeSvg(o); return '<div class="sm-pic" style="--sm-w:' + (p.W / 15 * (o.s || 1)).toFixed(2) + 'rem">' + p.svg + '</div>'; };

/* ---------- number boxes inside lines of working ---------- */
// makeBlanks(host, rows, ctx, names): each row is HTML in which {} is a box for a number. vals() lists the numbers
// typed (NaN for a box that is not a number); mark(c, [boxes]) colours boxes; set([values]); lock().
function makeBlanks(host, rows, ctx, names) {
  const wrap = h('<div class="answer sm-blanks">' + rows.map(r => '<div class="sm-brow">' + r.replace(/\{\}/g, '<input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="6">') + '</div>').join('') + '</div>');
  const inps = [...wrap.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names[i]);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(wrap);
  return {
    vals: () => inps.map(n => readNum(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = String(v); }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

/* ---------- cards ---------- */
// A single-choice card, or one part of a two-part card. q: { draw(stage, p1), items, ans, fb, win, cls, done(pic, p1), recap }
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.cls) ch.wrap.classList.add(q.cls);
  return Object.assign({
    pic,
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic, p1); },
    solve() { ch.set([q.ans]); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A card with one typed number under the picture. q: { draw(stage), label, post, ans, fb(v), hint, win, done(pic) }
const typed = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const ans = makeAnswer(ctl, q.label, ctx, '', q.post);
  return {
    pic,
    check() {
      const v = ans.value();
      if (isNaN(v)) { ans.mark('bad'); return NUM; }
      if (v === q.ans) return true;
      ans.mark('bad');
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic); },
    solve() { ans.set(String(q.ans)); }
  };
};

// the pictures: every shape is drawn to scale from its numbers
const cm = v => v + ' cm';
const rect = (w, ht) => [[0, 0], [w, 0], [w, ht], [0, ht]];
const near = (v, t) => Math.abs(v - t) < 0.006;
// 1: a photo 4 cm wide and 6 cm high, and three frames: 6 by 8 (2 added to each), 8 by 12 (each doubled), 6 by 4 (swapped)
const P1 = { w: 33.2, h: 14.6, u: 9, org: [0.3, 2.3], shapes: [
  { pts: rect(4, 6), sides: { 0: cm(4), 1: cm(6) } }, { pts: shift(rect(6, 8), 10, 0), cls: 'two', name: 'A' },
  { pts: shift(rect(8, 12), 17.4, 0), cls: 'two', name: 'B' }, { pts: shift(rect(6, 4), 26.8, 0), cls: 'two', name: 'C' }],
  say: 'A yellow photo, 4 centimetres wide and 6 centimetres high, and three purple frames drawn to the same scale. Frame A is 6 wide and 8 high. Frame B is 8 wide and 12 high. Frame C is 6 wide and 4 high' };
// 2: triangle ABC with AB = 4 units along the bottom and AC = 2 units up, enlarged from O
const E2 = { w: 12, h: 8, u: 24, org: [1, 1], pts: [[1, 1], [5, 1], [1, 3]], labs: ['A', 'B', 'C'], ks: [0.5, 1, 1.5, 2],
  say: 'Triangle A B C on a grid, with a centre O below and to the left of it. A is 1 square right and 1 square up from O. Side A B runs 4 squares to the right from A, and side A C runs 2 squares up from A' };
// 3 and the first bridge: triangle ABC (A is 2 right and 1 up from O) with AB = 2 units along the bottom and C above the middle of AB, so the angle at A is 45°
const E3 = { w: 14, h: 8, u: 24, org: [1, 1], pts: [[2, 1], [4, 1], [3, 2]], labs: ['A', 'B', 'C'], ilabs: ['A′', 'B′', 'C′'], fixed: 3,
  say: 'Triangle A B C on a grid, with a centre O below and to the left of it. A is 2 squares right and 1 square up from O. Side A B runs 2 squares to the right from A. C is 1 square up from the middle of A B, so side A C cuts one square from corner to corner' };
// 5: a triangle with a 4 cm side and its enlargement, where the matching side is 14 cm
const T5 = [[0, 0], [4, 0], [1, 3]];
const P5 = { gap: 44, shapes: [{ pts: T5, sides: { 0: cm(4) } }, { pts: grow(T5, 3.5), cls: 'two', sides: { 0: cm(14) } }],
  say: 'A small yellow triangle and a larger purple triangle of the same shape. The bottom side of the yellow triangle is 4 centimetres and the bottom side of the purple triangle is 14 centimetres' };
// 6: similar rectangles, 8 cm by 6 cm and 12 cm by 9 cm
const P6 = v => ({ gap: 60, padX: 44, shapes: [{ pts: rect(8, 6), sides: { 0: cm(8), 1: cm(6) } }, { pts: rect(12, 9), cls: 'two', sides: { 0: v, 1: cm(9) } }],
  say: 'Two rectangles of the same shape. The yellow one is 8 centimetres wide and 6 centimetres high. The purple one is 9 centimetres high, and its width is ' + (v === '?' ? 'marked with a question mark' : '12 centimetres') });
// 7: a triangle with a 14 cm side and its image with scale factor one half
const T7 = sss(14, 9, 11);
const P7 = v => ({ gap: 50, padX: 24, shapes: [{ pts: T7, sides: { 0: cm(14) } }, { pts: grow(T7, 0.5), cls: 'two', sides: { 0: v } }],
  say: 'A yellow triangle whose bottom side is 14 centimetres, and a smaller purple triangle of the same shape. Its bottom side is ' + (v === '?' ? 'marked with a question mark' : '7 centimetres') });
// 8: rectangle A, 10 cm by 4 cm, and rectangle B, 14 cm by 8 cm (4 cm added to each side)
const P8 = { gap: 56, padX: 44, shapes: [{ pts: rect(10, 4), sides: { 0: cm(10), 1: cm(4) }, name: 'A' }, { pts: rect(14, 8), cls: 'two', sides: { 0: cm(14), 1: cm(8) }, name: 'B' }],
  say: 'Rectangle A is 10 centimetres wide and 4 centimetres high. Rectangle B is 14 centimetres wide and 8 centimetres high' };
// the second bridge: a rectangle 4 by 2 and its enlargement, 6 by 3
const P9 = { gap: 60, padX: 44, u: 24, shapes: [{ pts: rect(4, 2), sides: { 0: cm(4), 1: cm(2) }, sq: [0, 1, 2, 3] }, { pts: rect(6, 3), cls: 'two', sides: { 0: cm(6), 1: cm(3) }, sq: [0, 1, 2, 3] }],
  say: 'A rectangle 4 centimetres by 2 centimetres and a rectangle 6 centimetres by 3 centimetres, each with its four right angles marked' };
// 10: a rectangle 3 cm by 2 cm and its image with scale factor 2
const P10 = { gap: 60, padX: 44, u: 24, shapes: [{ pts: rect(3, 2), sides: { 0: cm(3), 1: cm(2) } }, { pts: rect(6, 4), cls: 'two', sides: { 0: cm(6), 1: cm(4) } }],
  say: 'A rectangle 3 centimetres by 2 centimetres and its image, a rectangle 6 centimetres by 4 centimetres' };
// 11: a triangle with sides of 7 cm, 5 cm and 4 cm (perimeter 16 cm); its image has sides of 21 cm, 15 cm and 12 cm
const T11 = sss(7, 5, 4);
const P11 = { u: 26, padX: 44, shapes: [{ pts: T11, sides: { 0: cm(7), 1: cm(5), 2: cm(4) } }],
  say: 'A triangle with sides of 7 centimetres, 5 centimetres and 4 centimetres' };
const P11W = { padX: 50, shapes: [{ pts: grow(T11, 3), cls: 'two', sides: { 0: cm(21), 1: cm(15), 2: cm(12) } }],
  say: 'The image: a triangle of the same shape with sides of 21 centimetres, 15 centimetres and 12 centimetres' };
// 12 (Why? panel): two rectangles that are not similar
const P12 = { gap: 50, padX: 40, u: 30, shapes: [{ pts: rect(2, 1), sides: { 0: cm(2), 1: cm(1) } }, { pts: rect(5, 1), cls: 'two', sides: { 0: cm(5), 1: cm(1) } }],
  say: 'A rectangle 2 centimetres by 1 centimetre and a rectangle 5 centimetres by 1 centimetre' };
// 13: the point P (4, 3) and its image under an enlargement from the origin with scale factor 2
const P13 = done => ({ w: 10, h: 7, pts: [{ at: [4, 3], name: 'P' }].concat(done ? [{ at: [8, 6], name: 'P′', cls: 'two' }] : []), ray: done ? [8, 6] : null,
  say: 'A Cartesian plane with x from 0 to 10 and y from 0 to 7. The point P is at 4, 3' + (done ? '. Its image is at 8, 6, on the same straight line from the origin and twice as far along it' : '') });
// 14: a logo 6 cm wide and 4 cm high, enlarged to 15 cm wide
const P14 = v => ({ gap: 56, padX: 44, shapes: [{ pts: rect(6, 4), sides: { 0: cm(6), 1: cm(4) } }, { pts: rect(15, 10), cls: 'two', sides: { 0: cm(15), 1: v } }],
  say: 'A yellow rectangle 6 centimetres wide and 4 centimetres high, and a larger purple rectangle of the same shape, 15 centimetres wide. Its height is ' + (v === '?' ? 'marked with a question mark' : '10 centimetres') });
// 15 (Why? panel): a 3 by 5 rectangle, a 5 by 7 rectangle (2 added) and a 6 by 10 rectangle (doubled)
const P15 = { gap: 44, padX: 40, shapes: [{ pts: rect(3, 5), sides: { 0: '3', 1: '5' } }, { pts: rect(5, 7), cls: 'ghost', sides: { 0: '5', 1: '7' } }, { pts: rect(6, 10), cls: 'two', sides: { 0: '6', 1: '10' } }],
  say: 'A yellow rectangle 3 by 5, a dashed rectangle 5 by 7 and a purple rectangle 6 by 10. The purple one is the same shape as the yellow one. The dashed one is wider for its height' };

const cards = [

/* 1 */ {
  prompt: 'A photo is 4 cm wide and 6 cm high. Which frame holds a true enlargement of it, with nothing stretched and nothing cut off?',
  sub: 'Zoom in on a photo on a phone and every part of it grows together.',
  why: () => whyBox(figPic(P1), 21, [
    'Frame B: ' + mx('4 × 2 = 8') + ' and ' + mx('6 × 2 = 12') + '. Both lengths are multiplied by the same number, so the photo keeps its shape.',
    'Frame A adds 2 cm to each length: the width grows by half (4 to 6) but the height by only a third (6 to 8), so the photo would be stretched sideways. Frame C is the size of the photo itself, turned on its side.'
  ]),
  build: choice({
    draw: stage => makePic(stage, figPic(P1)),
    items: ['Frame A<br>6 cm wide<br>8 cm high', 'Frame B<br>8 cm wide<br>12 cm high', 'Frame C<br>6 cm wide<br>4 cm high'], ans: 1, cls: 'sm-three',
    fb: ['Frame A adds 2 cm to the width and 2 cm to the height. Going from 4 cm to 6 cm, the width grows by half of itself. Does the height grow by half of itself too?', '',
      'Frame C has the photo’s two lengths the other way round: it is the size of the photo itself, turned on its side. Would the photo be any larger in it?'],
    win: 'Frame B is twice as wide and twice as high as the photo. A true enlargement multiplies every length by the same number.'
  })
},

/* 2 */ {
  prompt: 'Set the scale factor to 2 to enlarge triangle ABC from the centre O. Side AB is 4 units long. How long is the matching side of the purple image?',
  why: () => whyBox(enlPic(E2, { k: 2, image: true }), 20, [
    'With a scale factor of 2, every corner of the image is twice as far from O as the matching corner of ABC, along the same ray.',
    'That makes every side twice as long: ' + mx('4 × 2 = 8') + ' units along the bottom, and ' + mx('2 × 2 = 4') + ' units up the side.'
  ]),
  build(stage, ctl, ctx) {
    const enl = makeEnlarge(stage, E2);
    const ans = makeAnswer(ctl, 'Matching side =', ctx, '', 'units');
    return {
      check() {
        const v = ans.value();
        if (isNaN(v)) { ans.mark('bad'); return NUM; }
        if (enl.k() !== 2) return 'The scale factor is set to ' + kName(enl.k()) + '. Use the buttons under the grid to set it to 2, then look at the bottom side of the purple image.';
        if (v === 8) return true;
        ans.mark('bad');
        return v === 6 ? '6 is ' + mx('4 + 2') + '. The scale factor is not added to a length. Count the squares along the bottom side of the purple image.'
          : v === 4 ? '4 units is the length of AB, and of the upright side of the image. The question asks for the side that matches AB: count the squares along the bottom side of the purple image.'
          : v === 2 ? '2 is ' + mx('4 ÷ 2') + '. A scale factor of 2 makes the image larger. Count the squares along the bottom side of the purple image.'
          : 'Count the squares along the bottom side of the purple image, from the corner on the ray through A to the corner on the ray through B.';
      },
      win: () => 'The matching side is 8 units: a scale factor of 2 makes every side twice as long.',
      won() { ans.mark('good'); ans.lock(); enl.lock(); },
      solve() { enl.set(2); ans.set('8'); }
    };
  }
},

/* 3 */ {
  prompt: 'This triangle will be enlarged from O with a scale factor of 3. Side AB is 2 units long. How long will the matching side of the image be?',
  why: () => whyBox(enlPic(E3, { k: 3, image: true }), 19, [
    'Each corner of the image is 3 times as far from O: A is 2 squares across and 1 up, so A′ is 6 across and 3 up.',
    'Every side becomes 3 times as long: ' + mx('2 × 3 = 6') + ' units. The scale factor multiplies. It is not added.'
  ]),
  build(stage, ctl, ctx) {
    const enl = makeEnlarge(stage, E3);
    const ans = makeAnswer(ctl, 'Matching side =', ctx, '', 'units');
    return {
      enl,
      check() {
        const v = ans.value();
        if (isNaN(v)) { ans.mark('bad'); return NUM; }
        if (v === 6) return true;
        ans.mark('bad');
        return v === 5 ? '5 is ' + mx('2 + 3') + '. On the last card a 4 unit side became 8 units with a scale factor of 2. Was the 2 added, or was something else done with it?'
          : v === 2 ? '2 units is AB itself. The image is larger: every corner moves 3 times as far from O.'
          : v === 4 ? '4 is ' + mx('2 × 2') + '. This time the scale factor is 3.'
          : v === 3 ? '3 is the scale factor. What does it do to the 2 unit side?'
          : 'On the last card a 4 unit side became 8 units with a scale factor of 2. What will a scale factor of 3 do to a 2 unit side?';
      },
      win: () => 'The matching side, A′B′, is 6 units: ' + mx('2 × 3 = 6') + '.',
      won() { ans.mark('good'); ans.lock(); enl.show(); },
      solve() { ans.set('6'); },
      recap: () => 'With a scale factor of 3, the 2 unit side AB becomes A′B′, 6 units long.'
    };
  },
  then: {
    prompt: 'The angle at A is 45°. What is the size of the matching angle of the image, at A′?',
    why: () => whyBox(enlPic(more(E3, { obj: { arcs: { 0: 1 } }, img: { angles: { 0: '45°' } } }), { k: 3, image: true }), 19, [
      'At A, one side runs along a grid line and the other cuts squares from corner to corner. At A′ the two sides run the same ways, so the angle is still 45°.',
      'An enlargement multiplies lengths by the scale factor. It does not change any angle, which is why the image is the same shape.'
    ]),
    build: choice({
      draw: (stage, p1) => { p1.enl.update({ obj: { arcs: { 0: 1 } }, img: { angles: { 0: '?' } } }); return p1.enl; },
      items: ['45°', '90°', '135°'], ans: 0, cls: 'sm-three',
      fb: ['', '90° is twice 45°, and it is also the angle at C. Look at the corner at A′. One of its sides runs along a grid line. Which way does the other side cut the squares, and is that the same as at A?',
        '135° is ' + mx('45° × 3') + '. The scale factor multiplies lengths. Look at the corner at A′: is it any wider than the corner at A?'],
      win: 'The angle at A′ is 45°, the same as at A. An enlargement changes lengths and leaves every angle as it was.',
      done: (pic, p1) => p1.enl.update({ img: { angles: { 0: '45°' } } })
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'An <b>enlargement</b> multiplies every length by the same number, the <b>scale factor</b>. Angles do not change.',
  sub: 'A shape and its image under an enlargement are the same shape. They are called <b>similar</b> shapes.',
  show(stage) { stage.append(h(enlPic(E3, { k: 3, image: true }))); }
},

/* 5 */ {
  prompt: 'The purple triangle is an enlargement of the yellow one. The labelled sides are corresponding sides. What is the scale factor?',
  sub: 'The answer is a decimal.',
  why: () => whyBox(pairPic(P5), 21, [
    'The scale factor is the number the 4 cm side is multiplied by to give 14 cm, so divide: ' + mx('14 ÷ 4 = 3.5') + '.',
    'Check: ' + mx('4 × 3.5 = 14') + '. Every other side of the yellow triangle is multiplied by 3.5 as well.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pairPic(P5)),
    label: 'Scale factor =', ans: 3.5,
    fb: v => v === 10 ? '10 is ' + mx('14 − 4') + ', the amount added to this side. A scale factor is multiplied: 4 cm times what number gives 14 cm?'
      : Math.abs(v - 4 / 14) < 0.01 ? 'That is ' + mx('4 ÷ 14') + ', which would make the image smaller. The image is larger, so divide the image length by the object length.'
      : v === 18 || v === 56 ? 'The scale factor is the number the 4 cm side is multiplied by to give 14 cm. Adding or multiplying the two lengths does not give it.'
      : v === 3 || v === 4 ? mx('4 × ' + v + ' = ' + 4 * v) + ', not 14. The scale factor is between 3 and 4: divide to find it exactly.' : '',
    hint: 'The scale factor is the number the 4 cm side is multiplied by to give 14 cm. Divide the image length by the object length.',
    win: mx('14 ÷ 4 = 3.5') + ', so the scale factor is 3.5.'
  })
},

/* 6 */ {
  prompt: 'These two rectangles are similar: the purple one is the yellow one enlarged. How long is the side marked ?',
  why: () => whyBox(pairPic(P6('12 cm')), 21, [
    'The heights are corresponding sides: ' + mx('9 ÷ 6 = 1.5') + ', so the scale factor is 1.5.',
    'The width is multiplied by the same number: ' + mx('8 × 1.5 = 12') + ' cm. Adding 3 cm to each side would give 11 cm by 9 cm, which is a different shape.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pairPic(P6('?'))),
    label: 'Side marked ? =', post: 'cm', ans: 12,
    fb: v => v === 11 ? '11 is ' + mx('8 + 3') + ': you added the 3 cm that the height grew by. In similar shapes every length is multiplied by the same number. What number is 6 cm multiplied by to give 9 cm?'
      : v === 1.5 ? '1.5 is the scale factor. Now use it on the 8 cm side.'
      : v === 6.75 ? 'That is ' + mx('9 × 6 ÷ 8') + '. In the picture the 9 cm side matches the 6 cm side, and the side marked ? matches the 8 cm side. Find the scale factor from 6 cm and 9 cm first.'
      : v === 8 || v === 9 || v === 6 ? 'That is one of the lengths already on the picture. The purple rectangle is larger than the yellow one, and wider than it is high.' : '',
    hint: 'Find the scale factor from the pair of sides you know, 6 cm and 9 cm. Then multiply the 8 cm side by it.',
    win: 'The scale factor is ' + mx('9 ÷ 6 = 1.5') + ', and ' + mx('8 × 1.5 = 12') + ', so the side is 12 cm.',
    done: pic => pic.update(pairPic(P6('12 cm')))
  })
},

/* 7 */ {
  prompt: 'The purple triangle is the image of the yellow one with a scale factor of ½. How long is the side marked ?',
  why: () => whyBox(pairPic(P7('7 cm')), 21, [
    'A scale factor of ½ multiplies every length by ½: ' + mx('14 × ½ = 7') + ' cm.',
    'A scale factor less than 1 makes the image smaller. It is still called an enlargement, and the two triangles are still similar.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pairPic(P7('?'))),
    label: 'Side marked ? =', post: 'cm', ans: 7,
    fb: v => v === 28 ? '28 is ' + mx('14 × 2') + '. Look at the picture: the purple image is smaller than the yellow triangle. What does multiplying by ½ do?'
      : v === 13.5 ? '13.5 is ' + mx('14 − ½') + '. A scale factor is multiplied, never added or taken away.'
      : v === 14.5 ? '14.5 is ' + mx('14 + ½') + '. A scale factor is multiplied, never added or taken away.'
      : v === 14 ? '14 cm is the side of the yellow triangle. The image is a different size: every length is multiplied by ½.' : '',
    hint: 'Multiply the 14 cm side by the scale factor, ½.',
    win: mx('14 × ½ = 7') + ', so the side is 7 cm. A scale factor less than 1 makes the image smaller.',
    done: pic => pic.update(pairPic(P7('7 cm')))
  })
},

/* 8 */ {
  prompt: 'Ben made rectangle B from rectangle A. Divide each side of B by the matching side of A.',
  why: () => whyBox(pairPic(P8), 21, [
    'Long sides: ' + mx('14 ÷ 10 = 1.4') + '. Short sides: ' + mx('8 ÷ 4 = 2') + '.',
    'Each answer says what that side of A was multiplied by. Ben added 4 cm to each side, and the two sides were not multiplied by the same number.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, pairPic(P8));
    const bl = makeBlanks(ctl, ['<span>Long sides:</span><span class="m">14 ÷ 10 =</span>{}', '<span>Short sides:</span><span class="m">8 ÷ 4 =</span>{}'], ctx, ['14 divided by 10', '8 divided by 4']);
    return {
      pic,
      check() {
        const v = bl.vals(), ok = [v[0] === 1.4, v[1] === 2];
        if (v.some(isNaN)) { bl.mark('bad', [0, 1].filter(i => isNaN(v[i]))); return 'Type a number in each box, using digits only. A decimal point is allowed.'; }
        if (ok[0] && ok[1]) return true;
        bl.mark('bad', [0, 1].filter(i => !ok[i]));
        return v[0] === 4 && v[1] === 4 ? '4 is what was added to each side (' + mx('14 − 10') + ' and ' + mx('8 − 4') + '). The boxes ask for a division: what is each side of A multiplied by?'
          : !ok[0] && (near(v[0], 0.71) || near(v[0], 0.7)) ? 'That is ' + mx('10 ÷ 14') + '. Divide the side of B by the side of A: ' + mx('14 ÷ 10') + '.'
          : !ok[0] && v[0] === 4 ? '4 is ' + mx('14 − 10') + '. The first box asks for ' + mx('14 ÷ 10') + ': 14 tenths, as a decimal.'
          : !ok[0] ? 'Check the first box. ' + mx('14 ÷ 10') + ' is 14 tenths: write it as a decimal.'
          : v[1] === 0.5 ? 'That is ' + mx('4 ÷ 8') + '. Divide the side of B by the side of A: ' + mx('8 ÷ 4') + '.'
          : v[1] === 4 ? '4 is ' + mx('8 − 4') + '. The second box asks for ' + mx('8 ÷ 4') + '.'
          : 'Check the second box. How many times does 4 go into 8?';
      },
      win: () => 'The long side was multiplied by 1.4 and the short side by 2.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([1.4, 2]); },
      recap: () => 'Long sides: ' + mx('14 ÷ 10 = 1.4') + '. Short sides: ' + mx('8 ÷ 4 = 2') + '.'
    };
  },
  then: {
    prompt: 'Is rectangle B similar to rectangle A?',
    why: () => whyBox(pairPic(P8), 21, [
      'In similar shapes every pair of corresponding sides gives the same ratio. Here the ratios are 1.4 and 2.',
      'Rectangle B is the wrong shape to be an enlargement of A: it is too high for its width. With a scale factor of 1.4 it would be ' + mx('4 × 1.4 = 5.6') + ' cm high.'
    ]),
    build: choice({
      draw: (stage, p1) => p1.pic,
      items: ['Yes', 'No'], ans: 1,
      fb: ['Both rectangles have four right angles, so the angles do match. Now look at your two answers. In an enlargement, is every side multiplied by the same number?', ''],
      win: 'The two ratios are different, so B is not similar to A. Adding 4 cm to each side of this rectangle changed its shape.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Two shapes are <b>similar</b> when their matching angles are equal and their <b>corresponding sides</b> are all in the same ratio. That ratio is the <b>scale factor</b>.',
  sub: 'Here ' + mx('6 ÷ 4 = 1.5') + ' and ' + mx('3 ÷ 2 = 1.5') + '. Congruent shapes are similar too, with a scale factor of 1.',
  show(stage) { stage.append(h(pairPic(P9))); }
},

/* 10 */ {
  prompt: 'A rectangle is enlarged with a scale factor of 2. What happens to each of these?',
  why: () => whyBox(pairPic(P10), 21, [
    'Every side is doubled: 3 cm to 6 cm and 2 cm to 4 cm. The perimeter is a sum of sides, so it doubles as well: 10 cm to 20 cm.',
    'The angles are still four right angles, and the image is still a rectangle with the same proportions: the same shape.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, pairPic(P10));
    const pk = makePick(ctl, [
      { lab: 'Each side length', ans: 0, why: ['', 'The scale factor multiplies every length. Look at the picture: what happened to the 3 cm side?'] },
      { lab: 'Each angle', ans: 1, why: ['Each angle of the rectangle is a right angle. What is each angle of the image?', ''] },
      { lab: 'The shape', ans: 1, why: ['The image is larger. But is it a different shape, or the same shape at a new size?', ''] },
      { lab: 'The perimeter', ans: 0, why: ['', 'Add up the four sides of each rectangle in the picture. How do the two totals compare?'] }
    ], ['Doubled', 'Unchanged'], ctx);
    return { pic, check: () => pk.judge(), win: () => 'Lengths double, and so does the perimeter, which is a sum of lengths. The angles and the shape stay the same.', won() { pk.won(); }, solve() { pk.solve(); } };
  }
},

/* 11 */ {
  prompt: 'This triangle has a perimeter of 16 cm. It is enlarged with a scale factor of 3. What is the perimeter of the image?',
  why: () => whyBox(pairPic(P11W), 21, [
    'Each side is multiplied by 3: the sides of the image are 21 cm, 15 cm and 12 cm, and ' + mx('21 + 15 + 12 = 48') + ' cm.',
    'The perimeter is a length, so it is multiplied by the scale factor too: ' + mx('16 × 3 = 48') + ' cm.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pairPic(P11)),
    label: 'Perimeter of the image =', post: 'cm', ans: 48,
    fb: v => v === 19 ? '19 is ' + mx('16 + 3') + '. The scale factor multiplies every length, and a perimeter is a length.'
      : v === 25 ? '25 comes from adding 3 cm to each side. The scale factor multiplies each side. What does the 7 cm side become?'
      : v === 16 ? '16 cm is the perimeter of the yellow triangle. Every side of the image is 3 times as long.'
      : v === 144 ? '144 is ' + mx('16 × 3 × 3') + '. The perimeter is a length, so it is multiplied by the scale factor once.'
      : v === 21 || v === 15 || v === 12 ? 'That is one side of the image. The perimeter is all three sides added together.' : '',
    hint: 'Work out each side of the image and add them, or think about what happens to a sum when every part of it is multiplied by 3.',
    win: mx('16 × 3 = 48') + ', so the perimeter of the image is 48 cm.'
  })
},

/* 12 */ {
  prompt: 'Which pairs of shapes are always similar, whatever their sizes? Choose all of them.',
  why: () => whyBox(pairPic(P12), 19, [
    'Squares, circles and equilateral triangles each come in only one shape: any two differ only in size, so one is an enlargement of the other.',
    'Rectangles and isosceles triangles come in many shapes. These two rectangles have equal angles, but ' + mx('5 ÷ 2 = 2.5') + ' and ' + mx('1 ÷ 1 = 1') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Two squares', 'Two rectangles', 'Two circles', 'Two isosceles triangles', 'Two equilateral triangles'], ctx, true);
    ch.wrap.classList.add('sm-one');
    const want = [0, 2, 4];
    return {
      check() {
        const s = ch.sel();
        if (s.length === 3 && want.every(i => s.includes(i))) return true;
        s.filter(i => !want.includes(i)).forEach(i => ch.mark(i, 'bad'));
        return s.includes(1) ? 'Picture a rectangle 2 cm by 1 cm and a rectangle 5 cm by 1 cm. Their angles match. Are their sides in the same ratio?'
          : s.includes(3) ? 'Picture an isosceles triangle with angles of 70°, 70° and 40°, and another with angles of 30°, 30° and 120°. Are their matching angles equal?'
          : 'You have left out at least one pair. For each pair, ask: could the two shapes ever be different shapes, or only different sizes?';
      },
      win: () => 'Any two squares, any two circles and any two equilateral triangles are similar. Rectangles and isosceles triangles come in many shapes.',
      won() { want.forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set(want); }
    };
  }
},

/* 13 */ {
  prompt: 'The point P is at (4, 3). It is enlarged from the origin with a scale factor of 2. Where is its image, P′?',
  why: () => whyBox(planePic(more(P13(true), { s: 0.9 })), 19, [
    'An enlargement from the origin multiplies both coordinates by the scale factor: ' + mx('4 × 2 = 8') + ' and ' + mx('3 × 2 = 6') + ', so P′ is at (8, 6).',
    'P′ is on the same ray from the origin as P, and twice as far along it. Adding 2 to each coordinate gives (6, 5), which is not on that ray.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, planePic(P13(false)));
    const bl = makeBlanks(ctl, ['<span>P′ is at</span><span class="m">(</span>{}<span class="m">,</span>{}<span class="m">)</span>'], ctx, ['x-coordinate of the image', 'y-coordinate of the image']);
    return {
      check() {
        const v = bl.vals(), ok = [v[0] === 8, v[1] === 6];
        if (v.some(isNaN)) { bl.mark('bad', [0, 1].filter(i => isNaN(v[i]))); return 'Type a number in each box, using digits only.'; }
        if (ok[0] && ok[1]) return true;
        bl.mark('bad', [0, 1].filter(i => !ok[i]));
        return v[0] === 6 && v[1] === 5 ? 'You added 2 to each coordinate. That slides the point across and up. An enlargement from the origin moves it along the ray from the origin: what is done to each coordinate?'
          : v[0] === 6 && v[1] === 8 ? 'Check the order of your two numbers. The first box is how far across the point is, and the second is how far up. P is 4 across and 3 up.'
          : v[0] === 4 && v[1] === 3 ? '(4, 3) is P itself. The image is twice as far from the origin.'
          : v[0] === 2 && v[1] === 1.5 ? '(2, 1.5) is half as far from the origin as P. A scale factor of 2 takes the image further away.'
          : ok[0] ? 'The x-coordinate is right. The scale factor works on the y-coordinate in the same way.'
          : ok[1] ? 'The y-coordinate is right. The scale factor works on the x-coordinate in the same way.'
          : 'P is 4 across and 3 up from the origin. Its image is twice as far across and twice as far up.';
      },
      win: () => 'Both coordinates are multiplied by 2: P′ is at (8, 6).',
      won() { bl.mark('good'); bl.lock(); pic.update(planePic(P13(true))); },
      solve() { bl.set([8, 6]); }
    };
  }
},

/* 14 */ {
  prompt: 'A logo is 6 cm wide and 4 cm high. It is enlarged to fit a banner, so that it is 15 cm wide. How high is the enlarged logo?',
  why: () => whyBox(pairPic(P14('10 cm')), 21, [
    'The widths are corresponding sides: ' + mx('15 ÷ 6 = 2.5') + ', so the scale factor is 2.5.',
    'The height is multiplied by the same number: ' + mx('4 × 2.5 = 10') + ' cm. Adding the extra 9 cm to the height would give 13 cm and stretch the logo.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pairPic(P14('?'))),
    label: 'Height =', post: 'cm', ans: 10,
    fb: v => v === 13 ? '13 is ' + mx('4 + 9') + ': you added the 9 cm that the width grew by. An enlargement multiplies. What number is 6 cm multiplied by to give 15 cm?'
      : v === 2.5 ? '2.5 is the scale factor. Now use it on the 4 cm height.'
      : v === 22.5 ? '22.5 is ' + mx('15 × 6 ÷ 4') + '. The logo is wider than it is high, so its enlargement must be less than 15 cm high. Find the scale factor from the two widths first.'
      : v === 9 ? '9 cm is how much wider the logo became (' + mx('15 − 6') + '). The question asks for the new height.' : '',
    hint: 'Find the scale factor from the two widths, 6 cm and 15 cm. Then multiply the 4 cm height by it.',
    win: 'The scale factor is ' + mx('15 ÷ 6 = 2.5') + ', and ' + mx('4 × 2.5 = 10') + ', so the logo is 10 cm high.',
    done: pic => pic.update(pairPic(P14('10 cm')))
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(pairPic(P15), 21, [
    'A 3 by 5 rectangle doubled is 6 by 10: the same shape. Adding 2 to each side gives 5 by 7, where ' + mx('5 ÷ 3') + ' is about 1.67 and ' + mx('7 ÷ 5 = 1.4') + ': a different shape.',
    'An enlargement multiplies lengths and leaves angles alone. Every square has four right angles and four equal sides, so any two squares are similar.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“To enlarge a 3 by 5 rectangle, add 2 to each side to get 5 by 7.”', agree: false,
        hint: 'Think of the photo and frame A, which was 2 cm wider and 2 cm higher. Did the photo keep its shape?', why: 'An enlargement multiplies every side by the same number. Adding 2 to each side of a 3 by 5 rectangle changes its shape.' },
      { who: who[1], say: '“An enlargement with a scale factor of 2 doubles every angle.”', agree: false,
        hint: 'Think of the triangle on the grid and its 45° angle. What was the matching angle of the image?', why: 'The scale factor multiplies lengths. Angles do not change.' },
      { who: who[2], say: '“All squares are similar to each other.”', agree: true,
        hint: 'Every square has four right angles and four equal sides. Can two squares ever be different shapes?', why: 'Any square is an enlargement of any other: the angles match and all four sides have the same ratio.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Cam is right. To enlarge a shape, multiply every length by the scale factor and leave the angles alone.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Enlargement'], [4, 'Scale factor'], [9, 'What changes, what stays']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Similar shapes are the same shape. Only the size can differ.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap sm-recap">' +
    '<li><span>Similar: the same shape, with sides in the same ratio and equal angles.</span></li>' +
    '<li><span>Scale factor = image length ÷ object length.</span></li>' +
    '<li><span>Multiply every length by the scale factor. Never add.</span></li>' +
    '<li><span>Angles stay the same.</span></li></ul>'));
}
