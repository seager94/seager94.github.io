// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['area', 'radius', 'diameter', 'π', 'semicircle'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (...a) => Object.assign({}, ...a);
// is(v, 28.26, 28.27): v is one of these numbers.
const is = (v, ...xs) => xs.some(x => Math.abs(v - x) < 1e-6);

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

// A typed number, whole or decimal. post: the unit shown after the box. text() is what was typed (digits and a point,
// or null), so that an answer asked for to one decimal place can be marked digit for digit; value() is its number.
// A typed $, comma or space is ignored.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ar-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="9">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const text = () => { const v = inp.value.replace(/[\s,$]/g, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? (v[0] === '.' ? '0' + v : v) : null; };
  return {
    text,
    value: () => { const t = text(); return t === null ? NaN : parseFloat(t); },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits and a decimal point only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ar-wy"><div class="ar-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ar-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- circles, drawn to scale (circlePic, from pi-and-circumference) ---------- */
// Points are [across, up] in units, measured from wherever the card likes (usually the centre of the circle).
// pol(r, deg) is the point r from the centre in the direction deg (0 is to the right, 90 is up).
const pol = (r, deg) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)];
// A radius towards deg and a diameter along deg, on a circle of radius r centred at c (default [0, 0]), as { p, q }.
const radiusLine = (r, deg, c) => { c = c || [0, 0]; const e = pol(r, deg); return { p: c, q: [c[0] + e[0], c[1] + e[1]] }; };
const diameterLine = (r, deg, c) => { c = c || [0, 0]; const e = pol(r, deg); return { p: [c[0] - e[0], c[1] - e[1]], q: [c[0] + e[0], c[1] + e[1]] }; };

// A picture of one or more circles with lines on them. o: { k: pixels to a unit,
//   circles: [{ c: centre, r, fill: 'known' (yellow, the default), 'plain' or 'second' (purple) }],
//   view: [left, bottom, right, top] in units (default: just the circles),
//   spokes: [{ p, q }] thin lines (the spokes of a wheel),
//   lines: [{ p, q, lab: a label beside the line, t: how far along the label sits (0 to 1), side: 1 or -1 for
//            which side, dash: true, find: true (blue: the length to find) }],
//   dots: [{ at, lab, dx, dy }] small marks such as a centre, with a label moved dx, dy pixels from the dot,
//   rings: [{ c, r, lab }] an arrow that runs around the outside of a circle (its circumference), with a label in its gap,
//   measure: [{ p, q, lab }] a level measuring line with a tick at each end and a label under it,
//   labs: [{ t, at, a: 'start', 'middle' or 'end', dx, dy }] other labels,
//   a label that starts with ? is blue (the thing to find),
//   pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page, say: the description }
function circBox(o) {
  const cs = o.circles || [];
  const v = o.view || [Math.min(...cs.map(c => c.c[0] - c.r)), Math.min(...cs.map(c => c.c[1] - c.r)), Math.max(...cs.map(c => c.c[0] + c.r)), Math.max(...cs.map(c => c.c[1] + c.r))];
  const pad = o.pad || [12, 12, 12, 12];
  return { v, pad, W: pad[3] + (v[2] - v[0]) * o.k + pad[1], H: pad[0] + (v[3] - v[1]) * o.k + pad[2] };
}
function circleSvg(o) {
  const { v, pad, W, H } = circBox(o), k = o.k;
  const P = p => [pad[3] + (p[0] - v[0]) * k, pad[0] + (v[3] - p[1]) * k];
  const n1 = x => x.toFixed(1);
  const txt = (x, y, anchor, t) => '<text class="ar-l' + (String(t)[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const seg = (cls, a, b) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
  let s = '';
  (o.circles || []).forEach(c => { const a = P(c.c); s += '<circle class="ar-c ' + (c.fill || 'known') + '" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="' + n1(c.r * k) + '"/>'; });
  (o.spokes || []).forEach(l => { s += seg('ar-spoke', P(l.p), P(l.q)); });
  (o.rings || []).forEach(g => {
    // an arrow all the way around, just outside the circle, starting and ending either side of the top
    const c = P(g.c), R = g.r * k + 9, at = deg => [c[0] + R * Math.cos(deg * Math.PI / 180), c[1] - R * Math.sin(deg * Math.PI / 180)];
    const a = at(70), b = at(110), th = 110 * Math.PI / 180, d = [Math.sin(th), Math.cos(th)], w = [-d[1], d[0]];
    s += '<path class="ar-ring" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'A' + n1(R) + ' ' + n1(R) + ' 0 1 1 ' + n1(b[0]) + ' ' + n1(b[1]) + '"/>' +
      '<path class="ar-head" d="M' + n1(b[0] + d[0] * 3) + ' ' + n1(b[1] + d[1] * 3) + 'L' + n1(b[0] - d[0] * 8 + w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 + w[1] * 5) + 'L' + n1(b[0] - d[0] * 8 - w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 - w[1] * 5) + 'z"/>';
    if (g.lab) s += txt(c[0], c[1] - R - (String(g.lab).length > 2 ? 9 : -5), 'middle', g.lab);
  });
  (o.lines || []).forEach(l => {
    const a = P(l.p), b = P(l.q), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    s += seg('ar-ln' + (l.dash ? ' dash' : '') + (l.find ? ' q' : ''), a, b);
    if (l.lab) {
      const t = l.t == null ? 0.5 : l.t, sd = l.side || 1, nx = -d[1] * sd, ny = d[0] * sd;
      s += txt(a[0] + (b[0] - a[0]) * t + nx * 11, a[1] + (b[1] - a[1]) * t + ny * 11 + (ny > 0.5 ? 12 : ny < -0.5 ? -2 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', l.lab);
    }
  });
  (o.measure || []).forEach(m => {
    const a = P(m.p), b = P(m.q);
    s += '<path class="ar-un" d="M' + n1(a[0]) + ' ' + n1(a[1] - 5) + 'v10M' + n1(a[0]) + ' ' + n1(a[1]) + 'H' + n1(b[0]) + 'M' + n1(b[0]) + ' ' + n1(b[1] - 5) + 'v10"/>' + txt((a[0] + b[0]) / 2, a[1] + 19, 'middle', m.lab);
  });
  (o.dots || []).forEach(d => { const a = P(d.at); s += '<circle class="ar-dot" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="3.5"/>' + (d.lab ? txt(a[0] + (d.dx == null ? -9 : d.dx), a[1] + (d.dy == null ? 16 : d.dy), 'middle', d.lab) : ''); });
  (o.labs || []).forEach(l => { const a = P(l.at); s += txt(a[0] + (l.dx || 0), a[1] + (l.dy || 0) + 5.5, l.a || 'middle', l.t); });
  return '<svg class="ar-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A circle') + '">' + s + '</svg>';
}
const circWidth = o => 'width:min(100%,' + (circBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';

// A still circle picture, to scale, as HTML (for cards, bridges and Why? panels).
const circlePic = o => '<div class="ar-pic" style="' + circWidth(o) + '">' + circleSvg(o) + '</div>';

// A still picture on a card that can be redrawn: update(more) changes its options. picFn(o) returns the picture as HTML.
function makePic(host, picFn, o) {
  let box = h(picFn(o));
  host.append(box);
  return { update(more2) { o = more(o, more2); const nb = h(picFn(o)); box.replaceWith(nb); box = nb; } };
}

/* ---------- radius squares (new in this lesson) ---------- */
// radiusSquares(o): a circle with the squares that trap its area, drawn to scale, as HTML. A "radius square" is a
// square with sides as long as the radius; its corner is at the centre of the circle.
// o: { r: the radius in units, k: pixels to a unit, s: scale on the page, pad: [top, right, bottom, left],
//      outer: true draws the square that just holds the circle, cut into four radius squares by dashed lines,
//      inner: true draws the square inside the circle that joins the ends of two diameters (purple: it is made of four
//             half radius squares, so its area is 2 radius squares),
//      one: true draws one radius square in a heavy line (top right; drawn with outer as well),
//      lab: the label for the sides of that radius square, written above it and to its right ('r' or '10 cm'),
//      say: the description }
// rsqSvg(o) is the SVG alone.
const RSQ_PAD = [26, 50, 10, 10];
function rsqBox(o) { const pad = o.pad || RSQ_PAD; return { pad, W: pad[3] + 2 * o.r * o.k + pad[1], H: pad[0] + 2 * o.r * o.k + pad[2] }; }
function rsqSvg(o) {
  const { pad, W, H } = rsqBox(o), R = o.r * o.k, cx = pad[3] + R, cy = pad[0] + R, n1 = x => (+x).toFixed(1);
  const txt = (x, y, anchor, t) => '<text class="ar-l" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  let s = '';
  if (o.outer) s += '<rect class="ar-sq plain" x="' + n1(cx - R) + '" y="' + n1(cy - R) + '" width="' + n1(2 * R) + '" height="' + n1(2 * R) + '"/>';
  s += '<circle class="ar-c known" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(R) + '"/>';
  if (o.inner) s += '<polygon class="ar-sq second" points="' + [[cx, cy - R], [cx + R, cy], [cx, cy + R], [cx - R, cy]].map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  if (o.outer) s += '<line class="ar-ln dash" x1="' + n1(cx - R) + '" y1="' + n1(cy) + '" x2="' + n1(cx + R) + '" y2="' + n1(cy) + '"/><line class="ar-ln dash" x1="' + n1(cx) + '" y1="' + n1(cy - R) + '" x2="' + n1(cx) + '" y2="' + n1(cy + R) + '"/>';
  if (o.one || o.outer) s += '<rect class="ar-sq one" x="' + n1(cx) + '" y="' + n1(cy - R) + '" width="' + n1(R) + '" height="' + n1(R) + '"/>';
  s += '<circle class="ar-dot" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="3.5"/>';
  if (o.lab) s += txt(cx + R / 2, cy - R - 8, 'middle', o.lab) + txt(cx + R + 8, cy - R / 2 + 5.5, 'start', o.lab);
  return '<svg class="ar-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A circle and a radius square') + '">' + s + '</svg>';
}
const radiusSquares = o => '<div class="ar-pic" style="width:min(100%,' + (rsqBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)">' + rsqSvg(o) + '</div>';

/* ---------- sectors rearranged (new in this lesson) ---------- */
// sectorsSvg(o): on the left a circle cut into n equal sectors, the top half yellow and the bottom half purple. On the
// right the same sectors stood side by side, head to tail: the yellow ones point up (their curved edges lie along the
// bottom) and the purple ones point down. With more sectors the shape on the right gets closer to a rectangle, one
// radius tall and half a circumference wide. Everything is drawn from R, the radius in pixels.
// o: { n: 4, 8, 16 or 32 sectors, R: the radius in pixels (default 52), s: scale on the page,
//      rLab: a label for a measuring line under one radius of the circle ('r'),
//      hLab: a label for a measuring line up the right-hand side of the new shape (its height),
//      wLab: a label for a measuring line under the new shape (its width); a label that starts with ? is blue,
//      say: the description }
// sectorsPic(o) is a still picture. makeSectors(host, o, ctx) puts the picture on a card with a slider under it that
// sets the number of sectors; it returns { n(): the number of sectors, set(n), update(more): change the labels }.
const SEC_N = [4, 8, 16, 32];
function secBox(o) { const R = o.R || 52; return { R, cx: 8 + R, cy: 8 + R, sx: 8 + 2 * R + 22, W: 8 + 2 * R + 22 + 3.54 * R + 32, H: 8 + 2 * R + 34 }; }
function sectorsSvg(o) {
  const { R, cx, cy, sx, W, H } = secBox(o), n = o.n || 4, a = Math.PI / n, n1 = x => (+x).toFixed(1);
  const txt = (x, y, anchor, t) => '<text class="ar-l' + (String(t)[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  let s = '';
  for (let i = 0; i < n; i++) {
    const t0 = 2 * a * i, t1 = 2 * a * (i + 1);
    s += '<path class="ar-sec ' + (i < n / 2 ? 'known' : 'second') + '" d="M' + n1(cx) + ' ' + n1(cy) + 'L' + n1(cx + R * Math.cos(t0)) + ' ' + n1(cy - R * Math.sin(t0)) + 'A' + R + ' ' + R + ' 0 0 0 ' + n1(cx + R * Math.cos(t1)) + ' ' + n1(cy - R * Math.sin(t1)) + 'Z"/>';
  }
  const st = R * Math.sin(a), ct = R * Math.cos(a), ty = cy - ct / 2;
  for (let j = 0; j < n / 2; j++) {
    const ax = sx + st + 2 * st * j, px = ax + st;
    s += '<path class="ar-sec known" d="M' + n1(ax) + ' ' + n1(ty) + 'L' + n1(ax - st) + ' ' + n1(ty + ct) + 'A' + R + ' ' + R + ' 0 0 0 ' + n1(ax + st) + ' ' + n1(ty + ct) + 'Z"/>' +
      '<path class="ar-sec second" d="M' + n1(px) + ' ' + n1(ty + ct) + 'L' + n1(px - st) + ' ' + n1(ty) + 'A' + R + ' ' + R + ' 0 0 1 ' + n1(px + st) + ' ' + n1(ty) + 'Z"/>';
  }
  const level = (x1, x2, y, lab) => '<path class="ar-un" d="M' + n1(x1) + ' ' + n1(y - 5) + 'v10M' + n1(x1) + ' ' + n1(y) + 'H' + n1(x2) + 'M' + n1(x2) + ' ' + n1(y - 5) + 'v10"/>' + txt((x1 + x2) / 2, y + 20, 'middle', lab);
  if (o.rLab) s += level(cx, cx + R, cy + R + 9, o.rLab);
  if (o.wLab) s += level(sx + st / 2, sx + st / 2 + n * st, cy + R + 9, o.wLab);
  if (o.hLab) { const x = sx + (n + 1) * st + 10; s += '<path class="ar-un" d="M' + n1(x - 5) + ' ' + n1(cy - R / 2) + 'h10M' + n1(x) + ' ' + n1(cy - R / 2) + 'V' + n1(cy + R / 2) + 'M' + n1(x - 5) + ' ' + n1(cy + R / 2) + 'h10"/>' + txt(x + 9, cy + 5.5, 'start', o.hLab); }
  const said = l => String(l)[0] === '?' ? 'a question mark' : l;
  const say = o.say || 'On the left, a circle cut into ' + n + ' equal sectors, the top half yellow and the bottom half purple' + (o.rLab ? ', with its radius marked ' + o.rLab : '') +
    '. On the right, the same ' + n + ' sectors stand side by side: the yellow ones point up and the purple ones point down, so the curved edges of the yellow sectors run along the bottom and those of the purple sectors along the top. ' +
    (n < 16 ? 'The shape has bumpy top and bottom edges and leaning ends.' : 'The shape is close to a rectangle.') +
    (o.hLab ? ' Its height is marked ' + said(o.hLab) + '.' : '') + (o.wLab ? ' Its width is marked ' + said(o.wLab) + '.' : '');
  return '<svg class="ar-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const secWidth = o => 'width:min(100%,' + (secBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const sectorsPic = o => '<div class="ar-pic" style="' + secWidth(o) + '">' + sectorsSvg(o) + '</div>';
function makeSectors(host, o, ctx) {
  o = Object.assign({ n: 4 }, o);
  const box = h('<div class="ar-pic" style="' + secWidth(o) + '"></div>');
  const row = h('<div class="slider ar-slide"><label for="ar-n">Sectors: <span class="val"></span></label><span class="end">4</span>' +
    '<input id="ar-n" type="range" min="0" max="3" step="1" value="' + SEC_N.indexOf(o.n) + '"><span class="end">32</span></div>');
  const inp = $('input', row), out = $('.val', row);
  const draw = () => {
    box.innerHTML = sectorsSvg(o);
    out.textContent = o.n; inp.setAttribute('aria-valuetext', o.n + ' sectors');
    inp.style.setProperty('--fill', (SEC_N.indexOf(o.n) / 3 * 100) + '%');
  };
  inp.addEventListener('input', () => { o.n = SEC_N[+inp.value]; draw(); });
  draw();
  host.append(box, row);
  return { n: () => o.n, set(n) { o.n = n; inp.value = SEC_N.indexOf(n); draw(); }, update(more2) { Object.assign(o, more2); draw(); } };
}

/* ---------- parts of circles (arcPic, from circumference, with a rectangle that has a semicircle on its end) ---------- */
// arcSvg(o): a semicircle, a quarter circle, or a "bullet" (a rectangle with a semicircle on its right-hand end),
// drawn to scale. All lengths are in units; k is the number of pixels to a unit.
// o: { kind: 'semi' (d: its diameter; the straight edge is at the bottom), 'quarter' (r: its radius; the two straight
//            edges run right and up from the corner) or 'bullet' (len: the length of the rectangle, d: its width,
//            which is the diameter of the semicircle),
//      k, pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page,
//      labs: a label for each edge by its name, written outside the shape beside the edge. The edges are
//            semi: curve, straight; quarter: curve, across, up; bullet: top, bottom, left, curve.
//      radius: a label for a dashed radius drawn inside a semicircle (from the middle of the straight edge),
//      join: true draws the dashed line where a bullet's rectangle meets its semicircle,
//      mids: [[text, x, y]] labels inside the shape, at x, y in units from its bottom left corner (an area);
//            a label that starts with ? is blue (the thing to find),
//      say: the description }
// arcPic(o) is a still picture, as HTML.
const ARC_PAD = [20, 44, 28, 44];
function arcGeom(o) {
  if (o.kind === 'semi') {
    const r = o.d / 2;
    return { box: [0, 0, o.d, r], marks: o.radius ? [[r, 0, 1, -1]] : [], edges: [
      { key: 'curve', d: [['M', o.d, 0], ['A', r, 0, 0]], at: [r, r], out: [0, 1] },
      { key: 'straight', d: [['M', 0, 0], ['L', o.d, 0]], at: [r, 0], out: [0, -1] }],
      fill: [['M', o.d, 0], ['A', r, 0, 0]],
      dash: o.radius ? [{ a: [r, 0], b: [r, r], lab: o.radius }] : [] };
  }
  if (o.kind === 'quarter') {
    const r = o.r, m = r * Math.SQRT1_2;
    return { box: [0, 0, r, r], marks: [[0, 0, 1, -1]], edges: [
      { key: 'curve', d: [['M', r, 0], ['A', r, 0, r]], at: [m, m], out: [Math.SQRT1_2, Math.SQRT1_2] },
      { key: 'across', d: [['M', 0, 0], ['L', r, 0]], at: [r / 2, 0], out: [0, -1] },
      { key: 'up', d: [['M', 0, 0], ['L', 0, r]], at: [0, r / 2], out: [-1, 0] }],
      fill: [['M', 0, 0], ['L', r, 0], ['A', r, 0, r]], dash: [] };
  }
  const r = o.d / 2, L = o.len;
  return { box: [0, 0, L + r, o.d], marks: [[0, 0, 1, -1], [0, o.d, 1, 1]], edges: [
    { key: 'top', d: [['M', 0, o.d], ['L', L, o.d]], at: [L / 2, o.d], out: [0, 1] },
    { key: 'bottom', d: [['M', 0, 0], ['L', L, 0]], at: [L / 2, 0], out: [0, -1] },
    { key: 'left', d: [['M', 0, 0], ['L', 0, o.d]], at: [0, r], out: [-1, 0] },
    { key: 'curve', d: [['M', L, 0], ['A', r, L, o.d]], at: [L + r, r], out: [1, 0] }],
    fill: [['M', 0, 0], ['L', L, 0], ['A', r, L, o.d], ['L', 0, o.d]],
    dash: o.join ? [{ a: [L, 0], b: [L, o.d] }] : [] };
}
function arcBox(o) { const g = arcGeom(o), pad = o.pad || ARC_PAD; return { g, pad, W: pad[3] + (g.box[2] - g.box[0]) * o.k + pad[1], H: pad[0] + (g.box[3] - g.box[1]) * o.k + pad[2] }; }
function arcSvg(o) {
  const { g, pad, W, H } = arcBox(o), k = o.k, labs = o.labs || {}, n1 = x => (+x).toFixed(1);
  const P = p => [pad[3] + p[0] * k, pad[0] + (g.box[3] - p[1]) * k];
  // steps: M x y, L x y, or A r x y (an arc of radius r, anticlockwise as drawn, to the point x, y)
  const path = d => d.map(st => { const p = P([st[st.length - 2], st[st.length - 1]]); return st[0] === 'A' ? 'A' + n1(st[1] * k) + ' ' + n1(st[1] * k) + ' 0 0 0 ' + n1(p[0]) + ' ' + n1(p[1]) : st[0] + n1(p[0]) + ' ' + n1(p[1]); }).join('');
  const txt = (x, y, anchor, t) => '<text class="ar-l' + (String(t)[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const beside = (p, out, t) => txt(p[0] + out[0] * 10, p[1] - out[1] * 10 + (out[1] < -0.5 ? 13 : out[1] > 0.5 ? -2 : 5.5), out[0] > 0.4 ? 'start' : out[0] < -0.4 ? 'end' : 'middle', t);
  let s = '<path class="ar-arcfill" d="' + path(g.fill) + 'Z"/>';
  g.dash.forEach(d => { s += '<path class="ar-ln dash" d="' + path([['M', d.a[0], d.a[1]], ['L', d.b[0], d.b[1]]]) + '"/>'; });
  // a right-angle mark at x, y: its arms run ux across and uy down the page (1 or -1)
  g.marks.forEach(m => { const c = P([m[0], m[1]]); s += '<path class="ar-ra" d="M' + n1(c[0] + 10 * m[2]) + ' ' + n1(c[1]) + 'v' + (10 * m[3]) + 'h' + (-10 * m[2]) + '"/>'; });
  g.edges.forEach(e => { s += '<path class="ar-edge" d="' + path(e.d) + '"/>'; });
  g.edges.forEach(e => { if (labs[e.key] != null) s += beside(P(e.at), e.out, labs[e.key]); });
  g.dash.forEach(d => { if (d.lab) { const m = P([(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2]); s += beside(m, [1, 0], d.lab); } });
  (o.mids || []).forEach(m => { const p = P([m[1], m[2]]); s += txt(p[0], p[1] + 5.5, 'middle', m[0]); });
  return '<svg class="ar-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'Part of a circle') + '">' + s + '</svg>';
}
const arcPic = o => '<div class="ar-pic" style="width:min(100%,' + (arcBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)">' + arcSvg(o) + '</div>';

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1): draws or changes the picture and returns it, label, post, ans, dp: the number of decimal
//      places the prompt asks for (the typed digits must then match), alt: a second value that is also right (the
//      answer worked out with the π key where it differs from the 3.14 answer at that rounding),
//      near: values before rounding, so that a right answer with too many places is told to round,
//      round: for a whole-number answer, how far from it an unrounded right answer can be,
//      fb(v): feedback for one wrong value, hint: feedback for any other, win,
//      done(pic, p1): changes the picture once the answer is right, recap }
const places = dp => dp == null || dp === 0 ? 'the nearest whole number' : dp === 1 ? 'one decimal place' : dp + ' decimal places';
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ans = makeAnswer(ctl, q.label, ctx, q.post);
  const want = (q.dp == null ? [String(q.ans)] : [q.ans.toFixed(q.dp)]).concat(q.alt == null ? [] : [q.alt.toFixed(q.dp)]);
  return Object.assign({
    pic,
    check() {
      const v = ans.value(), t = ans.text();
      if (q.dp == null ? v === q.ans : want.includes(t)) return true;
      ans.mark('bad');
      if (isNaN(v)) return NUM;
      if (v === q.ans || (q.alt != null && v === q.alt)) return 'That is the right size. Write it to ' + places(q.dp) + ', no more and no fewer.';
      if ((q.near || []).some(x => Math.abs(v - x) < 0.0051) || (q.round && Math.abs(v - q.ans) < q.round)) return 'That is the right size. Round it to ' + places(q.dp) + '.';
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { ans.set(want[0]); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A single-choice card (or part). q: { draw(stage, p1): returns the picture, items, ans, fb, win, recap, done(pic),
//   wide: true stacks the choices (long sentences) in place of three across }
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ch = makeChoices(ctl, q.items, ctx);
  if (!q.wide) ch.wrap.classList.add('ar-three');
  return Object.assign({
    pic,
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic); },
    solve() { ch.set([q.ans]); }
  }, q.recap ? { recap: () => q.recap } : {});
};
const one = r => [{ c: [0, 0], r }];
const C0 = { at: [0, 0] };
const USE = 'Use π ≈ 3.14 and give your answer to one decimal place.';
const asQ = q => String(q)[0] === '?' ? 'a question mark' : q;

/* ---------- the pictures, each drawn to scale from its numbers (the numbers are in the brief's Numbers section) ---------- */
// 1: the circle, the square around it (4 radius squares) and the square inside it (2 radius squares)
const Q1 = { r: 5, k: 14, s: 1.25, outer: true, inner: true, lab: 'r',
  say: 'A yellow circle fits exactly inside a large square. Dashed lines through the centre cut the large square into four equal small squares, and each small square has sides as long as the radius, marked r. One small square is outlined. Inside the circle a purple tilted square joins the four points where the dashed lines meet the circle, so it is made of four triangles, each half of a small square' };
// 2: a circle with a radius of 10 cm and one radius square
const Q2 = { r: 10, k: 6.6, s: 1.25, pad: [26, 62, 10, 10], one: true, lab: '10 cm',
  say: 'A circle with one radius square drawn on it: a square with one corner at the centre of the circle and sides 10 centimetres long, the same as the radius' };
// 3: the sectors
const S3 = more2 => more({ rLab: 'r', s: 1.05 }, more2);
// 5: a circle with a radius of 5 cm
const C5 = q => ({ k: 12, s: 1.3, circles: one(5), dots: [C0], lines: [more(radiusLine(5, 30), { lab: '5 cm', side: -1 })], labs: [{ t: q, at: [0, -2.6] }],
  say: 'A circle. A line from its centre to its edge is labelled 5 centimetres. Its area is marked ' + asQ(q) });
// 6: a circle with a diameter of 14 cm
const C6 = (q, rad) => ({ k: 9, s: 1.3, circles: one(7), dots: [C0],
  lines: [more(diameterLine(7, 0), { lab: '14 cm', side: -1, t: 0.27 })].concat(rad ? [more(radiusLine(7, 90), { lab: '7 cm' })] : []), labs: [{ t: q, at: [0, -3.7] }],
  say: 'A circle. A line right across it through the centre is labelled 14 centimetres. ' + (rad ? 'A line from the centre to the edge is labelled 7 centimetres. ' : '') + 'Its area is marked ' + asQ(q) });
// 7: a circle with a radius of 4 cm
const C7 = q => ({ k: 14, s: 1.3, circles: one(4), dots: [C0], lines: [more(radiusLine(4, 30), { lab: '4 cm', side: -1 })], labs: q ? [{ t: q, at: [0, -2.1] }] : [],
  say: 'A circle. A line from its centre to its edge is labelled 4 centimetres.' + (q ? ' Its area is marked ' + q : '') });
// 8: a mirror with a radius of 11 cm
const C8 = q => ({ k: 5.4, s: 1.3, circles: one(11), dots: [C0], lines: [more(radiusLine(11, 30), { lab: '11 cm', side: -1 })], labs: [{ t: q, at: [0, -5.7] }],
  say: 'A round mirror. A line from its centre to its edge is labelled 11 centimetres. Its area is marked ' + asQ(q) });
// 9 (bridge)
const C9 = { k: 12, s: 1.3, pad: [36, 24, 12, 24], circles: one(5), dots: [C0], rings: [{ c: [0, 0], r: 5, lab: 'C = 2πr' }],
  lines: [more(radiusLine(5, 30), { lab: 'r', side: -1 })], labs: [{ t: 'A = πr²', at: [0, -2.6] }],
  say: 'A circle with a radius marked r. An arrow all the way around its edge is labelled C equals 2 π r. Inside the circle is written A equals π r squared' };
// 10: a semicircle with a diameter of 18 m
const A10 = (q, rad) => ({ kind: 'semi', d: 18, k: 11.6, s: 1.2, labs: { straight: '18 m' }, radius: rad ? '9 m' : null, mids: [[q, 4.5, 3.3]],
  say: 'A semicircle. Its straight edge is labelled 18 metres. ' + (rad ? 'A dashed line from the middle of the straight edge up to the curved edge is labelled 9 metres. ' : '') + 'Its area is marked ' + asQ(q) });
// 11: a quarter circle with a radius of 6 m
const A11 = q => ({ kind: 'quarter', r: 6, k: 20, s: 1.2, pad: [14, 24, 28, 24], labs: { across: '6 m' }, mids: [[q, 2.4, 2.3]],
  say: 'A quarter circle with a right angle at its corner. The straight edge along the bottom is labelled 6 metres. Its area is marked ' + asQ(q) });
// 12: a rectangle 10 m by 6 m with a semicircle on its right-hand end
const A12 = done => ({ kind: 'bullet', len: 10, d: 6, k: 20, s: 1.15, pad: [26, 14, 12, 50], labs: { top: '10 m', left: '6 m' }, join: !!done,
  mids: done ? [['60 m²', 5, 3], ['14.13', 11.45, 3.5], ['m²', 11.45, 2.5]] : [],
  say: 'A rectangle with a semicircle on its right-hand end. The top of the rectangle is labelled 10 metres and its left side is labelled 6 metres. The left side is as long as the straight edge of the semicircle.' +
    (done ? ' A dashed line separates the two parts. The rectangle is marked 60 square metres and the semicircle 14.13 square metres.' : '') });
// 13: a round table top with an area of 2826 cm²
const C13 = (rq, edge) => ({ k: 2, s: 1.3, pad: [36, 24, 12, 24], circles: one(30), dots: [C0], rings: edge ? [{ c: [0, 0], r: 30, lab: edge }] : [],
  lines: [more(radiusLine(30, 30), { lab: rq, find: rq === '?', side: -1 })], labs: [{ t: '2826 cm²', at: [0, -16] }],
  say: 'A round table top seen from above, marked 2826 square centimetres. A line from its centre to its edge is labelled ' + asQ(rq) + (edge ? '. An arrow all the way around its edge is labelled ' + asQ(edge) : '') });
// 14: one large pizza and two small ones
const P14 = done => ({ k: 3.8, s: 1.1, pad: [12, 12, 30, 12], circles: [{ c: [15, 15], r: 15 }, { c: [44, 15], r: 10, fill: 'second' }, { c: [68, 15], r: 10, fill: 'second' }],
  lines: [more(diameterLine(15, 0, [15, 15]), { lab: '30 cm', side: -1 }), more(diameterLine(10, 0, [44, 15]), { lab: '20 cm', side: -1 }), more(diameterLine(10, 0, [68, 15]), { lab: '20 cm', side: -1 })],
  labs: done ? [{ t: '225π cm²', at: [15, 0], dy: 16 }, { t: '100π cm²', at: [44, 0], dy: 16 }, { t: '100π cm²', at: [68, 0], dy: 16 }] : [],
  say: 'Three round pizzas seen from above, drawn to scale. A large yellow one is 30 centimetres across. Two small purple ones are each 20 centimetres across.' + (done ? ' The large one is marked 225 π square centimetres and each small one 100 π square centimetres.' : '') });

const cards = [

/* 1: the hook */ {
  prompt: 'A “radius square” is a square with sides as long as the radius of the circle. Four of them make the big square around this circle. How many radius squares does the circle cover?',
  sub: 'The price of a pizza, the paint for a round table top and the turf for a round lawn all depend on the area of a circle.',
  why: () => whyBox(radiusSquares(more(Q1, { k: 10, s: 1 })), 11, [
    'The four radius squares make the big square, and the circle fits inside it with the corners left over. So the circle covers less than 4 radius squares.',
    'The purple tilted square is made of four triangles, each half of a radius square, so it is 2 radius squares. It fits inside the circle. So the circle covers more than 2 and less than 4: about 3.'
  ]),
  build: choice({
    draw: stage => makePic(stage, radiusSquares, Q1),
    items: ['Fewer than 2', 'Between 2 and 4', 'More than 4'], ans: 1,
    fb: ['Look at the purple tilted square inside the circle. It is made of four triangles, and each one is half of a radius square. Is the circle larger or smaller than the tilted square?', ,
      'Four radius squares make the whole of the big square. The circle sits inside the big square and does not reach its corners.'],
    win: 'Between 2 and 4. The big square around the circle is 4 radius squares, and the tilted square inside it is 2.'
  })
},

/* 2: an estimate with 3 radius squares */ {
  prompt: 'This circle has a radius of 10 cm. Use 3 radius squares to estimate its area.',
  why: () => whyBox(radiusSquares(more(Q2, { k: 5, s: 1 })), 11, [
    'One radius square is 10 cm by 10 cm, so its area is ' + mx('10 × 10 = 100 cm²') + '.',
    'The circle covers about 3 radius squares: ' + mx('3 × 100 = 300 cm²') + '. Squaring the radius means ' + mx('10 × 10') + ', not ' + mx('10 × 2') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, radiusSquares, Q2),
    label: 'Area ≈', post: 'cm²', ans: 300,
    fb: v => is(v, 60) ? 'That uses ' + mx('10 × 2') + '. A radius square is 10 cm long and 10 cm wide. What is the area of a square like that?'
      : is(v, 30) ? 'That is ' + mx('3 × 10') + ', three radius lengths. Each radius square is 10 cm by 10 cm: find its area first.'
      : is(v, 900) ? 'That squares ' + mx('3 × 10') + '. Find the area of one radius square first, then take 3 of them.'
      : is(v, 400) ? 'That is 4 radius squares, the whole of the big square around the circle. The circle is smaller than that: use 3.'
      : is(v, 200) ? 'That is 2 radius squares, the tilted square inside the circle. The circle is larger than that: use 3.'
      : is(v, 100) ? 'That is one radius square. The circle covers about 3 of them.'
      : is(v, 1200) ? 'That squares 20 cm, the diameter. A radius square has sides as long as the radius, 10 cm.'
      : is(v, 314, 314.2, 314.16) ? 'That uses π, which gives a closer value. This card asks for the quick estimate with 3 radius squares.' : '',
    hint: 'One radius square is 10 cm by 10 cm. Find its area, then take 3 of them.',
    win: 'One radius square is ' + mx('10 × 10 = 100 cm²') + ', so the circle is about ' + mx('3 × 100 = 300 cm²') + '.'
  })
},

/* 3: the sectors rearranged: how tall, then how wide */ {
  prompt: 'The circle is cut into sectors, and the sectors are stood side by side. With more sectors, the new shape gets closer to a rectangle. How tall is that rectangle?',
  sub: 'Slide to cut the circle into more sectors.',
  why: () => whyBox(sectorsPic({ n: 32, rLab: 'r', hLab: 'r' }), 20, [
    'Each sector reaches from the centre of the circle to its edge, so every sector is one radius long.',
    'Stood on end, side by side, the sectors make a shape that is one radius tall.'
  ]),
  build(stage, ctl, ctx) {
    const sec = makeSectors(stage, S3({ hLab: '?' }), ctx);
    const c = choice({
      items: ['The radius', 'The diameter', 'The circumference'], ans: 0,
      fb: [, 'The diameter runs all the way across the circle. Each sector reaches only from the centre of the circle to its edge.',
        'The circumference runs around the edge of the circle. The curved edges of the sectors lie along the top and bottom of the new shape, not up its side.'],
      win: 'The radius. Every sector reaches from the centre to the edge, so the new shape is one radius tall.',
      recap: 'The rearranged sectors make a shape one radius tall.',
      done: () => sec.update({ hLab: 'r' })
    })(stage, ctl, ctx);
    c.pic = sec;
    return c;
  },
  then: {
    prompt: 'How wide is the rectangle?',
    sub: 'The curved edges of the yellow sectors run along the bottom, and those of the purple sectors along the top.',
    why: () => whyBox(sectorsPic({ n: 32, rLab: 'r', hLab: 'r', wLab: 'π × r' }), 20, [
      'All of the curved edges together make the circumference, ' + mx('2 × π × r') + '. Half of them (the yellow sectors) run along the bottom and half (the purple sectors) along the top.',
      'So the width is half of the circumference: ' + mx('π × r') + '. A rectangle ' + mx('π × r') + ' wide and ' + mx('r') + ' tall has an area of ' + mx('π × r × r') + '.'
    ]),
    build: choice({
      draw: (stage, p1) => { p1.pic.update({ wLab: '?' }); return p1.pic; },
      items: ['The diameter, ' + mx('2 × r'), 'Half of the circumference, ' + mx('π × r'), 'The whole circumference, ' + mx('2 × π × r')], ans: 1,
      fb: ['The sectors are not laid across the circle. Their curved edges, which made the circumference, now run along the top and the bottom of the new shape.', ,
        'All of the curved edges together make the whole circumference, but they are shared between the top and the bottom of the shape. How much of it runs along the bottom alone?'],
      win: 'Half of the circumference: half of ' + mx('2 × π × r') + ' is ' + mx('π × r') + '. The rectangle is ' + mx('r') + ' tall and ' + mx('π × r') + ' wide.',
      done: pic => pic.update({ wLab: 'π × r' })
    })
  }
},

/* 4 (bridge) */ {
  bridge: true,
  prompt: 'The rectangle is r tall and π × r wide, so the area of a circle = <b>π × r × r</b> = <b>πr²</b>. That is a little more than 3 radius squares.',
  show(stage) { stage.append(h(sectorsPic({ n: 32, rLab: 'r', hLab: 'r', wLab: 'π × r', s: 1.5 }))); }
},

/* 5: from a radius */ {
  prompt: 'This circle has a radius of 5 cm. What is its area?',
  sub: USE,
  why: () => whyBox(circlePic(more(C5('78.5 cm²'), { s: 1 })), 10, [
    'Area = π × r². Square the radius first: ' + mx('5² = 5 × 5 = 25') + '.',
    'Then multiply by π: ' + mx('3.14 × 25 = 78.5 cm²') + '. That is a little more than 3 radius squares of 25 cm².'
  ]),
  build: typed({
    draw: stage => makePic(stage, circlePic, C5('? cm²')),
    label: 'Area =', post: 'cm²', ans: 78.5, dp: 1, near: [78.54],
    fb: v => is(v, 31.4, 31.42) ? 'That is ' + mx('2 × π × 5') + ', the circumference: the distance around the edge. For the area, the radius is multiplied by itself, not by 2.'
      : is(v, 15.7, 15.71) ? 'That is ' + mx('π × 5') + ', with the radius used once. Area = π × r × r.'
      : is(v, 314, 314.2, 314.16) ? 'That squares 10 cm, the diameter. The area formula squares the radius.'
      : is(v, 246.5, 246.49, 246.7, 246.74) ? 'That squares ' + mx('π × 5') + '. Only the radius is squared: work out ' + mx('5²') + ' first, then multiply by π.'
      : is(v, 157, 157.1, 157.08) ? 'That is ' + mx('2 × π × 5²') + '. The 2 belongs to the circumference, ' + mx('2 × π × r') + '. The area is ' + mx('π × r²') + '.'
      : is(v, 75) ? mx('3 × 5²') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 25) ? 'That is ' + mx('5²') + ', one radius square. The circle covers π of them.'
      : is(v, 28.1, 28.14) ? 'That adds 3.14 to ' + mx('5²') + '. The circle covers π radius squares, so multiply.'
      : is(v, 79) ? 'Close. Keep one decimal place.' : '',
    hint: 'Area = π × r². Square the radius, then multiply by 3.14.',
    win: mx('5² = 25') + ' and ' + mx('3.14 × 25 = 78.5') + ', so the area is 78.5 cm².',
    done: pic => pic.update(C5('78.5 cm²'))
  })
},

/* 6: from a diameter (the target misconception: squaring the diameter) */ {
  prompt: 'This circle has a diameter of 14 cm. What is its area?',
  sub: USE,
  why: () => whyBox(circlePic(more(C6('153.9 cm²', true), { s: 1 })), 10, [
    'The area formula uses the radius, and the radius is half of the diameter: ' + mx('14 ÷ 2 = 7 cm') + '.',
    mx('3.14 × 7² = 3.14 × 49 = 153.86') + ', which is 153.9 cm². Squaring 14 gives 4 times as much, because a 14 by 14 square holds four 7 by 7 radius squares.'
  ]),
  build: typed({
    draw: stage => makePic(stage, circlePic, C6('? cm²')),
    label: 'Area =', post: 'cm²', ans: 153.9, dp: 1, near: [153.86, 153.94],
    fb: v => is(v, 615.4, 615.44, 615.8, 615.75) ? 'That squares the 14 cm. The 14 cm runs all the way across the circle. Which length does the area formula square?'
      : is(v, 44, 43.96, 43.98) ? 'That is ' + mx('π × 14') + ', the circumference: the distance around the edge. The area is ' + mx('π × r²') + '.'
      : is(v, 22, 21.98, 21.99) ? 'That is ' + mx('π × 7') + ', with the radius used once. Area = π × r × r.'
      : is(v, 307.7, 307.72, 307.9, 307.88) ? 'That is ' + mx('2 × π × 7²') + '. The 2 belongs to the circumference, ' + mx('2 × π × r') + '. The area is ' + mx('π × r²') + '.'
      : is(v, 87.9, 87.92, 88, 87.96) ? 'That is ' + mx('2 × π × 14') + ', which is not the area. Area = π × r², and r is half of the 14 cm.'
      : is(v, 196) ? 'That is ' + mx('14²') + ': it squares the diameter and leaves out π. Area = π × r², with the radius.'
      : is(v, 49) ? 'That is ' + mx('7²') + ', one radius square. The circle covers π of them.'
      : is(v, 147) ? mx('3 × 7²') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 154) ? 'Close. Use 3.14 for π and keep one decimal place.' : '',
    hint: 'Area = π × r². The picture gives the diameter, so find the radius first.',
    win: 'The radius is ' + mx('14 ÷ 2 = 7 cm') + ', and ' + mx('3.14 × 7² = 3.14 × 49 = 153.86') + ', or 153.9 cm².',
    done: pic => pic.update(C6('153.9 cm²', true))
  })
},

/* 7: which one is the area (the target misconception: 2πr for the area, doubling for squaring) */ {
  prompt: 'This circle has a radius of 4 cm. One of these is its circumference in centimetres and one is its area in square centimetres. Which is the area?',
  why: () => whyBox(circlePic(more(C7('16π cm²'), { s: 1 })), 10, [
    'Area = π × r² = ' + mx('π × 4² = π × 16') + ', which is 16π cm². Squaring 4 means ' + mx('4 × 4') + '.',
    '8π is ' + mx('2 × π × 4') + ', the circumference in centimetres. 64π is ' + mx('π × 8²') + ', which squares the diameter.'
  ]),
  build: choice({
    draw: stage => makePic(stage, circlePic, C7(null)),
    items: [mx('8π'), mx('16π'), mx('64π')], ans: 1,
    fb: ['8π is ' + mx('2 × π × 4') + ', the distance around the edge. For the area the radius is squared, and squaring a number is not the same as doubling it.', ,
      '64π is ' + mx('π × 8²') + ', and 8 cm is the diameter. The area formula squares the radius.'],
    win: '16π. Area = π × r² = ' + mx('π × 4²') + ', and ' + mx('4² = 16') + '.',
    done: pic => pic.update(C7('16π cm²'))
  })
},

/* 8: exact, then as a decimal */ {
  prompt: 'A round mirror has a radius of 11 cm. What is its area, written exactly as a multiple of π?',
  why: () => whyBox(circlePic(more(C8('121π cm²'), { s: 1 })), 10, [
    'Area = π × r² = ' + mx('π × 11²') + '. Squaring 11 means ' + mx('11 × 11 = 121') + '.',
    'So the area is 121π cm². It is exact, because π has not been rounded.'
  ]),
  build: choice({
    draw: stage => makePic(stage, circlePic, C8('? cm²')),
    items: [mx('11π cm²'), mx('22π cm²'), mx('121π cm²')], ans: 2,
    fb: ['That is ' + mx('π × 11') + ', with the radius used once. Area = π × r × r.',
      'That doubles the 11 where it should be squared. ' + mx('2 × π × 11') + ' is the circumference, a length.'],
    win: '121π cm². ' + mx('11² = 121') + ', so the area is ' + mx('π × 121') + '.',
    recap: 'The area is exactly ' + mx('π × 11² = 121π cm²') + '.',
    done: pic => pic.update(C8('121π cm²'))
  }),
  then: {
    prompt: 'Now write that area as a decimal.',
    sub: USE,
    why: () => whyBox(circlePic(more(C8('379.9 cm²'), { s: 1 })), 10, [
      '121π means 121 × π. With π ≈ 3.14: ' + mx('121 × 3.14 = 379.94') + ', which is 379.9 cm² to one decimal place.',
      'The π key on a calculator gives 380.13…, which is 380.1 cm². The two differ because 3.14 is itself rounded; 121π cm² is the exact area.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Area ≈', post: 'cm²', ans: 379.9, alt: 380.1, dp: 1, near: [379.94, 380.13],
      fb: v => is(v, 69.1, 69.08, 69.12) ? 'That is 22π as a decimal. The area is 121π.'
        : is(v, 34.5, 34.54, 34.6, 34.56) ? 'That is 11π as a decimal. The area is 121π.'
        : is(v, 363) ? mx('121 × 3') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
        : is(v, 121) ? '121π means 121 × π. Multiply 121 by 3.14.'
        : is(v, 124.1, 124.14) ? '121π means 121 × π, not 121 + π. Multiply 121 by 3.14.'
        : is(v, 380, 379, 380.2, 379.8) ? 'Close. Check your rounding: one decimal place.' : '',
      hint: '121π means 121 × π. Use 3.14 for π.',
      win: mx('121 × 3.14 = 379.94') + ', so the area is about 379.9 cm². (The π key on a calculator gives 380.1 cm², which is marked right as well.)',
      done: pic => pic.update(C8('379.9 cm²'))
    })
  }
},

/* 9 (bridge) */ {
  bridge: true,
  prompt: 'The circumference is a length: <b>2πr</b>, in centimetres. The area is <b>πr²</b>, in square centimetres. Halve a diameter before you square.',
  show(stage) { stage.append(h(circlePic(C9))); }
},

/* 10: a semicircle from its diameter */ {
  prompt: 'A stage is a semicircle with a diameter of 18 m. What is its area?',
  sub: USE,
  why: () => whyBox(arcPic(more(A10('127.2 m²', true), { s: 1 })), 15, [
    'The radius is ' + mx('18 ÷ 2 = 9 m') + '. A whole circle with that radius has an area of ' + mx('3.14 × 9² = 3.14 × 81 = 254.34 m²') + '.',
    'The semicircle is half of it: ' + mx('254.34 ÷ 2 = 127.17') + ', which is 127.2 m².'
  ]),
  build: typed({
    draw: stage => makePic(stage, arcPic, A10('? m²')),
    label: 'Area =', post: 'm²', ans: 127.2, dp: 1, near: [127.17, 127.23],
    fb: v => is(v, 254.3, 254.34, 254.5, 254.47) ? 'That is the area of the whole circle. The stage is half of a circle.'
      : is(v, 508.7, 508.68, 508.9, 508.94) ? 'Check which length you squared, and that you took half. The 18 m is the diameter, and the area formula squares the radius.'
      : is(v, 1017.4, 1017.36, 1017.9, 1017.88) ? 'Two things to check: the area formula squares the radius, not the 18 m diameter, and the stage is only half of a circle.'
      : is(v, 28.3, 28.26, 28.27) ? 'That is half of the circumference, the length of the curved edge. The area is half of ' + mx('π × r²') + '.'
      : is(v, 56.5, 56.52, 56.55) ? 'That is ' + mx('π × 18') + ', the circumference of the whole circle. The area is half of ' + mx('π × r²') + '.'
      : is(v, 113, 113.04, 113.1) ? 'That is ' + mx('2 × π × 18') + ', which is not an area. The area of the whole circle is ' + mx('π × r²') + ', and r is half of the 18 m.'
      : is(v, 40.5, 81) ? 'That works with ' + mx('9²') + ' but leaves out π. A whole circle covers π radius squares.'
      : is(v, 121.5) ? mx('3 × 9² ÷ 2') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 127, 127.1, 127.3) ? 'Close. Use 3.14 for π and round once, to one decimal place.' : '',
    hint: 'Find the area of a whole circle that is 18 m across, then take half of it. The area formula uses the radius.',
    win: 'The radius is 9 m. Whole circle: ' + mx('3.14 × 9² = 254.34 m²') + '. Half of it: 127.17, or 127.2 m².',
    done: pic => pic.update(A10('127.2 m²', true))
  })
},

/* 11: a quarter circle from its radius */ {
  prompt: 'A garden bed in the corner of a yard is a quarter of a circle with a radius of 6 m. What is its area?',
  sub: USE,
  why: () => whyBox(arcPic(more(A11('28.3 m²'), { s: 1 })), 11, [
    'A whole circle with a radius of 6 m has an area of ' + mx('3.14 × 6² = 3.14 × 36 = 113.04 m²') + '.',
    'The bed is a quarter of it: ' + mx('113.04 ÷ 4 = 28.26') + ', which is 28.3 m².'
  ]),
  build: typed({
    draw: stage => makePic(stage, arcPic, A11('? m²')),
    label: 'Area =', post: 'm²', ans: 28.3, dp: 1, near: [28.26, 28.27],
    fb: v => is(v, 113, 113.04, 113.1) ? 'That is the area of a whole circle with a radius of 6 m. Two things to check: the bed is a quarter of a circle, and the 6 m is its radius.'
      : is(v, 56.5, 56.52, 56.55) ? 'That is half of the circle. The bed is a quarter of a circle.'
      : is(v, 9.4, 9.42) ? 'That is a quarter of the circumference, the length of the curved edge. The area is a quarter of ' + mx('π × r²') + '.'
      : is(v, 37.7, 37.68, 37.70) ? 'That is ' + mx('2 × π × 6') + ', the circumference of the whole circle. The area is a quarter of ' + mx('π × r²') + '.'
      : is(v, 4.7, 4.71) ? 'That is a quarter of ' + mx('π × 6') + ', with the radius used once. Area = π × r × r.'
      : is(v, 9, 36) ? 'That works with ' + mx('6²') + ' but leaves out π. A whole circle covers π radius squares.'
      : is(v, 27) ? mx('3 × 6² ÷ 4') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 28) ? 'Close. Use 3.14 for π and keep one decimal place.' : '',
    hint: 'Find the area of a whole circle with a radius of 6 m, then take a quarter of it.',
    win: 'Whole circle: ' + mx('3.14 × 6² = 113.04 m²') + '. A quarter of it: 28.26, or 28.3 m².',
    done: pic => pic.update(A11('28.3 m²'))
  })
},

/* 12: a rectangle with a semicircle on one end */ {
  prompt: 'A play area is a rectangle 10 m long and 6 m wide, with a semicircle on one end. What is its total area?',
  sub: USE,
  why: () => whyBox(arcPic(more(A12(true), { k: 14, s: 1, mids: [['60 m²', 5, 3]], say: 'A rectangle with a semicircle on its right-hand end, separated by a dashed line. The top of the rectangle is labelled 10 metres and its left side 6 metres. The rectangle is marked 60 square metres.' })), 14, [
    'The rectangle is ' + mx('10 × 6 = 60 m²') + '. The semicircle is 6 m across, so its radius is 3 m: ' + mx('3.14 × 3² ÷ 2 = 14.13 m²') + '.',
    'Together: ' + mx('60 + 14.13 = 74.13') + ', which is 74.1 m².'
  ]),
  build: typed({
    draw: stage => makePic(stage, arcPic, A12(false)),
    label: 'Total area =', post: 'm²', ans: 74.1, dp: 1, near: [74.13, 74.14],
    fb: v => is(v, 60) ? 'That is the rectangle alone. The semicircle on the end is part of the play area too.'
      : is(v, 14.1, 14.13, 14.14) ? 'That is the semicircle alone. Add the rectangle.'
      : is(v, 88.3, 88.26, 88.27) ? 'You have added a whole circle. The end of the play area is a semicircle, half of a circle.'
      : is(v, 116.5, 116.52, 116.55) ? 'Check the semicircle. It is 6 m across, so 6 m is its diameter. The area formula squares the radius.'
      : is(v, 173, 173.04, 173.1) ? 'Two things to check on the curved end: it is 6 m across, so its radius is half of that, and it is half of a circle.'
      : is(v, 69.4, 69.42) ? 'You added half of a circumference, which is a length. The semicircle needs an area: half of ' + mx('π × r²') + '.'
      : is(v, 78.8, 78.84, 78.85) ? 'You added a circumference, which is a length. The semicircle needs an area: half of ' + mx('π × r²') + '.'
      : is(v, 73.5) ? 'Close. π is a little more than 3: use 3.14 for the semicircle.'
      : is(v, 74) ? 'Close. Keep one decimal place.' : '',
    hint: 'Split the play area into a rectangle and a semicircle. Find the area of each, then add.',
    win: 'Rectangle ' + mx('10 × 6 = 60 m²') + ', semicircle ' + mx('3.14 × 3² ÷ 2 = 14.13 m²') + ': ' + mx('60 + 14.13 = 74.13') + ', or 74.1 m².',
    done: pic => pic.update(A12(true))
  })
},

/* 13: from an area back to the radius, then the edging */ {
  prompt: 'The top of a round table has an area of 2826 cm². What is its radius, to the nearest centimetre?',
  sub: 'Use π ≈ 3.14.',
  why: () => whyBox(circlePic(more(C13('30 cm'), { s: 1 })), 11, [
    'Area = π × r², so r² is the area ÷ π: ' + mx('2826 ÷ 3.14 = 900') + '.',
    'The radius is the number that squares to 900: ' + mx('√900 = 30 cm') + '. Check: ' + mx('3.14 × 30² = 2826') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, circlePic, C13('?')),
    label: 'Radius =', post: 'cm', ans: 30, round: 0.05,
    fb: v => is(v, 900) || Math.abs(v - 899.5) < 0.1 ? 'That is r², the radius multiplied by itself. Which number multiplied by itself makes that?'
      : is(v, 450) || Math.abs(v - 449.8) < 0.1 ? 'Halving undoes doubling, and the radius was not doubled: it was squared. Divide the area by π, then undo the squaring.'
      : is(v, 53, 53.2, 53.16) ? 'That takes the square root of the area itself. The area is π × r², so divide by π first.'
      : is(v, 8874, 8873.6, 8873.64, 8878) || Math.abs(v - 8878.1) < 0.1 ? 'That multiplies by π, which goes from r² to the area. You have the area, so go the other way.'
      : is(v, 60) ? 'That is the distance right across the table top. The radius reaches only from the centre to the edge.'
      : is(v, 15) ? 'That is half of the radius. Divide the area by π, then take the square root; there is nothing to halve.'
      : is(v, 942) ? mx('2826 ÷ 3') + ' is close to r², but π is 3.14, and r² is not yet the radius.' : '',
    hint: 'Area = π × r². Undo each step in turn: divide the area by π to get r², then find the number that squares to it.',
    win: mx('2826 ÷ 3.14 = 900') + ', and ' + mx('√900 = 30') + ', so the radius is 30 cm.',
    recap: 'The table top has a radius of ' + mx('√(2826 ÷ 3.14) = 30 cm') + '.',
    done: pic => pic.update(C13('30 cm'))
  }),
  then: {
    prompt: 'An edging strip goes all the way around the table top. What length of edging is needed, to the nearest centimetre?',
    sub: 'Use π ≈ 3.14.',
    why: () => whyBox(circlePic(more(C13('30 cm', '188 cm'), { s: 1 })), 11, [
      'The edging runs around the edge, so its length is the circumference: ' + mx('2 × π × r') + '.',
      mx('2 × 3.14 × 30 = 188.4') + ', which is 188 cm to the nearest centimetre. One measurement, the area, gave the radius and then the circumference.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.update(C13('30 cm', '?')); return p1.pic; },
      label: 'Edging =', post: 'cm', ans: 188, round: 0.6,
      fb: v => is(v, 94, 94.2, 94.25) ? 'That is ' + mx('π × 30') + ', which is only half of the way around. The circumference is π × the diameter.'
        : is(v, 2826, 2827, 2827.4, 2827.43) ? 'That is the area of the top, in square centimetres. The edging is a length: the distance around the edge.'
        : is(v, 377, 376.8, 376.99) ? 'That doubles twice. The circumference is ' + mx('2 × π × r') + ', or π × the diameter, not 2 × π × the diameter.'
        : is(v, 60) ? 'That is the diameter, the distance straight across. The edging goes around the edge, which is π times as long.'
        : is(v, 180) ? mx('3 × 60') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
        : is(v, 189) ? 'Close. Use 3.14 for π, and round to the nearest whole number only at the end.' : '',
      hint: 'The edging runs around the edge of the top, so its length is the circumference: 2 × π × the radius.',
      win: mx('2 × 3.14 × 30 = 188.4') + ', so about 188 cm of edging is needed.',
      done: pic => pic.update(C13('30 cm', '188 cm'))
    })
  }
},

/* 14: one large pizza or two small ones */ {
  prompt: 'One large pizza has a diameter of 30 cm. Two small pizzas each have a diameter of 20 cm. Which is more pizza: the large one, or the two small ones together?',
  why: () => whyBox(circlePic(more(P14(true), { k: 3.6, s: 1 })), 19, [
    'How much pizza there is depends on area. The large pizza has a radius of 15 cm: ' + mx('π × 15² = 225π cm²') + '.',
    'Each small pizza has a radius of 10 cm: ' + mx('π × 10² = 100π cm²') + ', so two make 200π cm². The large pizza is more, even though ' + mx('20 + 20') + ' is more than 30.'
  ]),
  build: choice({
    wide: true,
    draw: stage => makePic(stage, circlePic, P14(false)),
    items: ['The two small ones: ' + mx('20π + 20π = 40π') + ' against ' + mx('30π'),
      'The large one: ' + mx('900π cm²') + ' against ' + mx('2 × 400π = 800π cm²'),
      'The large one: ' + mx('225π cm²') + ' against ' + mx('2 × 100π = 200π cm²')], ans: 2,
    fb: ['20π and 30π are π × each diameter: the distances around the pizzas. How much pizza there is depends on area.',
      'Those square the diameters, 30 cm and 20 cm. Which length does the area formula square?'],
    win: 'The large one. Its radius is 15 cm, so its area is ' + mx('π × 15² = 225π cm²') + '. Each small one is ' + mx('π × 10² = 100π cm²') + ', and two make 200π cm².',
    done: pic => pic.update(P14(true))
  })
},

/* 15: claims */ {
  prompt: 'Three students talk about the area of a circle. Agree with the ones who are right.',
  why: () => whyBox(circlePic({ k: 14, s: 1, circles: one(5), dots: [C0], lines: [more(diameterLine(5, 0), { lab: '10 cm', side: -1, t: 0.27 }), more(radiusLine(5, 90), { lab: '5 cm' })], labs: [{ t: '25π cm²', at: [0, -2.7] }],
    say: 'A circle. A line right across it is labelled 10 centimetres and a line from the centre to the edge 5 centimetres. Its area is marked 25 π square centimetres' }), 11, [
    'Ava squared the diameter. With a diameter of 10 cm the radius is 5 cm, so the area is ' + mx('π × 5² = 25π cm²') + '. Ben is right: π is about 3.14.',
    'Cam: with a radius of 5 cm, ' + mx('πr² = 25π') + ' but ' + mx('2πr = 10π') + '. One is an area and the other is a length. They give the same number only when the radius is 2.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“With a diameter of 10 cm, the area is ' + mx('π × 10² cm²') + '.”', agree: false,
        hint: 'Which length does the area formula square: the radius or the diameter?', why: 'The radius is 5 cm, so the area is ' + mx('π × 5² = 25π cm²') + '. ' + mx('π × 10²') + ' is 4 times too large.' },
      { who: who[1], say: '“The area of a circle is a bit more than 3 times its radius squared.”', agree: true,
        hint: 'Think of the radius squares on the first card. Roughly how large is π?', why: 'Area = π × r², and π ≈ 3.14 is a bit more than 3.' },
      { who: who[2], say: '“' + mx('πr²') + ' and ' + mx('2πr') + ' give the same number for every circle.”', agree: false,
        hint: 'Try a radius of 5 cm in both.', why: 'With a radius of 5 cm, ' + mx('πr² = 25π') + ' and ' + mx('2πr = 10π') + '. Squaring is not the same as doubling.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Area = π × r²: square the radius, not the diameter, and do not double it. The area is in square units; the circumference, 2 × π × r, is a length.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'About three radius squares'], [4, 'Using πr²'], [9, 'Parts, and working backwards']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The area of a circle is π × its radius squared.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = svg => '<span class="art">' + svg + '</span>';
  const circ = lines => circleSvg({ k: 4, pad: [3, 3, 3, 3], circles: one(5), dots: [C0], lines, say: '' });
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(circ([radiusLine(5, 0)])) + '<span>' + mx('Area = π × r²') + '.</span></li>' +
    '<li>' + art(circ([more(diameterLine(5, 0), { dash: true }), radiusLine(5, 90)])) + '<span>Use the radius: halve the diameter first.</span></li>' +
    '<li>' + art(rsqSvg({ r: 5, k: 4, pad: [3, 3, 3, 3], one: true, say: '' })) + '<span>Area is in square units; circumference is a length.</span></li>' +
    '<li>' + art(circ([more(radiusLine(5, 0), { find: true })])) + '<span>To go back from an area: divide by π, then take the square root.</span></li></ul>'));
}
