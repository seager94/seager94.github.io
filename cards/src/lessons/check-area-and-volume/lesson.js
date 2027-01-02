/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const more = (a, b) => Object.assign({}, a, b);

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

// A typed number. post: the unit shown after the box. A decimal is read as well, so that it gets feedback and not
// "type a number"; a typed $, comma or space is ignored.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="av-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.replace(/[\s,$]/g, ''); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';

// Why? panels: the question's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="av-wy"><div class="av-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="av-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// A still picture on a card that can be redrawn: set(html) replaces it.
function makePic(host, html) {
  const box = h('<div class="av-hold"></div>');
  box.innerHTML = html;
  host.append(box);
  return { set(x) { box.innerHTML = x; } };
}

/* ---------- triangles, drawn to scale ---------- */
// One triangle, drawn from its numbers. All lengths are in units; k is the number of pixels to a unit.
// The base runs from 0 to b along the bottom and the top is a units along and ht units up
// (a < 0 or a > b: the top is past the end of the base, so the height falls outside the triangle).
// o: { b, ht, a, k,
//      turn: true draws the base down the left side, with the height running across,
//      grid: true draws the square grid, gx: [from, to] sets how far the grid runs across (default: just the triangle),
//      unit: a label under the first grid square ('1 cm'),
//      rect: true draws the surrounding rectangle (dashed), hgt: true draws the perpendicular height (dashed, with a
//      right-angle mark at its foot; when it falls outside, the base is extended to meet it),
//      fill: 'known' (yellow, the default), 'q' (blue: the area to find) or 'plain',
//      halves: [left, right] shades the two right-angled triangles either side of the height ('known', 'q' or 'plain'),
//      rail: true draws the line through the top parallel to the base, with matching arrowheads on the two,
//      knob: true draws a handle on the top (makeSlide),
//      labs: { base, left, right, hgt, ext: length labels, written outside the shape beside their lines (left is the
//              side from the start of the base to the top, right the side from its end, ext the extension of the base);
//              inL, inR, mid: written inside the left half, the right half and the whole triangle; top: above the picture.
//              A label that starts with ? is blue (still to find). mid may be [text, across, up] to place it. },
//      at: { left: 0.3 } moves a side's label along its side (0 = bottom, 1 = top; default halfway),
//      tap: true makes each labelled line a button, sel: the line chosen (blue),
//      pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page, say: the description }
const TRI_PAD = [14, 14, 30, 14];
function triBox(o) {
  const gx0 = o.gx ? o.gx[0] : Math.min(0, o.a), gx1 = o.gx ? o.gx[1] : Math.max(o.b, o.a), pad = o.pad || TRI_PAD;
  const uw = o.turn ? o.ht : gx1 - gx0, uh = o.turn ? gx1 - gx0 : o.ht;
  return { gx0, gx1, pad, W: pad[3] + uw * o.k + pad[1], H: pad[0] + uh * o.k + pad[2] };
}
// The four lines a label or a tap can belong to, as pairs of points in units.
const triLines = o => ({ base: [[0, 0], [o.b, 0]], left: [[0, 0], [o.a, o.ht]], right: [[o.b, 0], [o.a, o.ht]], hgt: [[o.a, 0], [o.a, o.ht]] });
function triSvg(o, live) {
  const { gx0, gx1, pad, W, H } = triBox(o), k = o.k, b = o.b, ht = o.ht, a = o.a, labs = o.labs || {}, at = o.at || {};
  const P = (x, y) => o.turn ? [pad[3] + y * k, pad[0] + (x - gx0) * k] : [pad[3] + (x - gx0) * k, pad[0] + (ht - y) * k];
  const A = P(0, 0), B = P(b, 0), C = P(a, ht), F = P(a, 0);
  const cen = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
  const n1 = v => v.toFixed(1), pts = a2 => a2.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
  const line = (cls, p, q, more2) => '<line class="' + cls + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"' + (more2 || '') + '/>';
  const txt = (cls, x, y, anchor, t) => '<text class="av-t-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  // a label beside the line pq, on the side away from the point `away`, t of the way from p to q
  const beside = (p, q, away, t, label, cls) => {
    const x0 = p[0] + (q[0] - p[0]) * t, y0 = p[1] + (q[1] - p[1]) * t;
    let nx = -(q[1] - p[1]), ny = q[0] - p[0];
    const len = Math.hypot(nx, ny); nx /= len; ny /= len;
    if ((x0 - away[0]) * nx + (y0 - away[1]) * ny < 0) { nx = -nx; ny = -ny; }
    return txt(cls, x0 + nx * 9, y0 + ny * 9 + (ny > 0.5 ? 13 : ny < -0.5 ? -2 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label);
  };
  // which side of the height its label goes: outside when the height is outside, otherwise in the wider part
  const hs = o.hside || (a > b ? 1 : a < 0 ? -1 : a === 0 ? -1 : a === b ? 1 : a >= b / 2 ? -1 : 1);
  const sel = o.sel || null, on = key => sel === key ? ' sel' : '';
  let s = '';
  if (o.grid) {
    for (let x = gx0; x <= gx1; x++) s += line('av-t-gl', P(x, 0), P(x, ht));
    for (let y = 0; y <= ht; y++) s += line('av-t-gl', P(gx0, y), P(gx1, y));
  }
  const fill = o.halves ? 'plain' : o.fill || 'known';
  if (o.halves) s += '<polygon class="av-t-half ' + o.halves[0] + '" points="' + pts([A, F, C]) + '"/><polygon class="av-t-half ' + o.halves[1] + '" points="' + pts([F, B, C]) + '"/>';
  if (o.rect) s += '<polygon class="av-t-rect" points="' + pts([P(Math.min(0, a), 0), P(Math.max(b, a), 0), P(Math.max(b, a), ht), P(Math.min(0, a), ht)]) + '"/>';
  if (o.rail) {
    const chev = p => '<path class="av-t-chev" d="M' + n1(p[0] - 5) + ' ' + n1(p[1] - 5) + 'l5 5l-5 5"/>';
    s += line('av-t-rail', P(gx0, ht), P(gx1, ht)) + chev(P(b - 0.5, 0)) + chev(P(gx1 - 0.5, ht));
  }
  s += '<polygon class="av-t-tri ' + fill + '" points="' + pts([A, B, C]) + '"/>';
  if (o.hgt) {
    if (a > b) s += line('av-t-dash', B, F); else if (a < 0) s += line('av-t-dash', A, F);
    s += line('av-t-dash' + on('hgt'), F, C);
    const ux = P(a - hs, 0), u = [(ux[0] - F[0]) / k * 9, (ux[1] - F[1]) / k * 9], v = [(C[0] - F[0]) / (ht * k) * 9, (C[1] - F[1]) / (ht * k) * 9];
    s += '<path class="av-t-ra" d="M' + n1(F[0] + u[0]) + ' ' + n1(F[1] + u[1]) + 'L' + n1(F[0] + u[0] + v[0]) + ' ' + n1(F[1] + u[1] + v[1]) + 'L' + n1(F[0] + v[0]) + ' ' + n1(F[1] + v[1]) + '"/>';
  }
  const L = triLines(o), px = key => L[key].map(p => P(p[0], p[1]));
  if (sel && sel !== 'hgt') s += line('av-t-pk', px(sel)[0], px(sel)[1]);
  if (labs.base) s += beside(A, B, C, at.base || 0.5, labs.base, on('base'));
  if (labs.left) s += beside(A, C, cen, at.left || 0.5, labs.left, on('left'));
  if (labs.right) s += beside(B, C, cen, at.right || 0.5, labs.right, on('right'));
  if (labs.hgt) s += beside(F, C, P(a - hs, ht / 2), at.hgt || 0.5, labs.hgt, on('hgt'));
  if (labs.ext) s += beside(a > b ? B : A, F, C, 0.5, labs.ext);
  const inside = (label, x, y) => { const p = P(x, y); return txt('in', p[0], p[1] + 5.5, 'middle', label); };
  if (labs.inL) s += inside(labs.inL, a * 2 / 3, ht / 3);
  if (labs.inR) s += inside(labs.inR, (2 * a + b) / 3, ht / 3);
  if (labs.mid) s += Array.isArray(labs.mid) ? inside(labs.mid[0], labs.mid[1], labs.mid[2]) : inside(labs.mid, (a + b) / 3, ht / 3);
  if (labs.top) s += txt('', (P(Math.min(0, a), ht)[0] + P(Math.max(b, a), ht)[0]) / 2, pad[0] - 7, 'middle', labs.top);
  if (o.unit && !o.turn) {
    const p = P(gx0, 0), y = p[1] + 9;
    s += '<path class="av-t-un" d="M' + n1(p[0]) + ' ' + (y - 4) + 'v8M' + n1(p[0]) + ' ' + y + 'h' + k + 'M' + n1(p[0] + k) + ' ' + (y - 4) + 'v8"/><text class="av-t-unl" x="' + n1(p[0] + k / 2) + '" y="' + (y + 17) + '" text-anchor="middle">' + o.unit + '</text>';
  }
  if (live && o.tap) ['base', 'left', 'right', 'hgt'].filter(key => labs[key]).forEach(key => {
    // the middle of the line, so that two lines that meet do not share a tap target
    const [p, q] = px(key), m = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    s += line('av-t-hit', m(0.18), m(0.82), ' data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + (sel === key) + '" aria-label="The line labelled ' + labs[key] + '"');
  });
  if (o.knob) {
    s += '<circle class="av-t-knob" cx="' + n1(C[0]) + '" cy="' + n1(C[1]) + '" r="9"/>';
    if (live) s += '<circle class="av-t-grab" cx="' + n1(C[0]) + '" cy="' + n1(C[1]) + '" r="17" tabindex="0" role="slider" aria-label="Top of the triangle, in centimetres along the line" aria-valuemin="' + o.lo + '" aria-valuemax="' + o.hi + '" aria-valuenow="' + a + '"/>';
  }
  return '<svg class="av-t-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && (o.tap || o.knob) ? 'group' : 'img') + '" aria-label="' + (o.say || 'A triangle') + '">' + s + '</svg>';
}
const triWidth = o => 'width:min(100%,' + (triBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';

// A still, labelled triangle, as HTML (for bridges, Why? panels and rows of pictures).
const triPic = o => '<div class="av-t-pic" style="' + triWidth(o) + '">' + triSvg(o, false) + '</div>';

/* ---------- parallelograms, drawn to scale ---------- */
// One parallelogram, drawn from its numbers. All lengths are in units; k is the number of pixels to a unit.
// The base runs from 0 to b along the bottom, the shape is ht units high and its top is shifted a units along
// (a = 0 is a rectangle; a > b: the height from the top left corner falls outside, past the end of the base).
// o: { b, ht, a, k,
//      grid: true draws the square grid, gx: [from, to] sets how far the picture runs across (default: just the shape),
//      bh: the height of the picture in units (default ht; makeLean keeps it fixed while the shape gets lower),
//      unit: a label under the first grid square ('1 cm'),
//      fill: 'known' (yellow, the default), 'q' (blue: the area to find), 'other' (purple: a second shape) or 'plain',
//      hgt: true draws the perpendicular height from the top left corner (dashed, with a right-angle mark at its
//      foot; when it falls outside, the base is extended to meet it),
//      h2: true draws the height that goes with the slanted sides, from the top left corner to the far slanted side,
//      cut: how far (0 to b) the right-angled triangle at the left end has been slid towards the right end (makeCut),
//      diag: true draws the diagonal from the end of the base to the top left corner and colours the triangle
//      under it blue (the area to find) unless diagKnown is set,
//      frame: true draws the sides as four strips with a hinge at each corner (makeLean, hinge mode),
//      labs: { base, side, hgt, h2, ext: length labels, written outside the shape beside their lines (side is the
//              slanted side at the left, ext the extension of the base); mid: written inside ([text, across, up] to
//              place it), tri: inside the triangle under the diagonal, top: above the picture.
//              A label that starts with ? is blue (still to find). },
//      at: { hgt: 0.3 } moves a label along its line (0 = bottom, 1 = top; default halfway), hside: 1 or -1 puts the
//      height's label on its right or left,
//      tap: true makes each labelled line a button, sel: the lines chosen (blue), as a list,
//      pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page, say: the description }
const PARA_PAD = [14, 14, 30, 14];
function paraBox(o) {
  const gx0 = o.gx ? o.gx[0] : 0, gx1 = o.gx ? o.gx[1] : o.b + o.a, pad = o.pad || PARA_PAD, bh = o.bh || o.ht;
  return { gx0, gx1, pad, bh, W: pad[3] + (gx1 - gx0) * o.k + pad[1], H: pad[0] + bh * o.k + pad[2] };
}
// The lines a label or a tap can belong to, as pairs of points in units.
const paraLines = o => ({ base: [[0, 0], [o.b, 0]], side: [[0, 0], [o.a, o.ht]], hgt: [[o.a, 0], [o.a, o.ht]] });
function paraSvg(o, live) {
  const { gx0, gx1, pad, bh, W, H } = paraBox(o), k = o.k, b = o.b, ht = o.ht, a = o.a, labs = o.labs || {}, at = o.at || {};
  const P = (x, y) => [pad[3] + (x - gx0) * k, pad[0] + (bh - y) * k];
  const A = P(0, 0), B = P(b, 0), C = P(b + a, ht), D = P(a, ht), F = P(a, 0), cen = P((b + a) / 2, ht / 2);
  const n1 = v => v.toFixed(1), pts = a2 => a2.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
  const line = (cls, p, q, more2) => '<line class="' + cls + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"' + (more2 || '') + '/>';
  const txt = (cls, x, y, anchor, t) => '<text class="av-p-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  // a label beside the line pq, on the side away from the point `away`, t of the way from p to q
  const beside = (p, q, away, t, label, cls) => {
    const x0 = p[0] + (q[0] - p[0]) * t, y0 = p[1] + (q[1] - p[1]) * t;
    let nx = -(q[1] - p[1]), ny = q[0] - p[0];
    const len = Math.hypot(nx, ny); nx /= len; ny /= len;
    if ((x0 - away[0]) * nx + (y0 - away[1]) * ny < 0) { nx = -nx; ny = -ny; }
    return txt(cls, x0 + nx * 9, y0 + ny * 9 + (ny > 0.5 ? 13 : ny < -0.5 ? -2 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label);
  };
  // a small square in the corner at p, between the directions towards u and v
  const corner = (p, u, v) => {
    const d = (q, r) => { const len = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[0] - q[0]) / len * 9, (r[1] - q[1]) / len * 9]; };
    const e = d(p, u), f = d(p, v);
    return '<path class="av-p-ra" d="M' + n1(p[0] + e[0]) + ' ' + n1(p[1] + e[1]) + 'L' + n1(p[0] + e[0] + f[0]) + ' ' + n1(p[1] + e[1] + f[1]) + 'L' + n1(p[0] + f[0]) + ' ' + n1(p[1] + f[1]) + '"/>';
  };
  const hs = o.hside || (a > b ? -1 : 1);
  const sel = o.sel || [], on = key => sel.includes(key) ? ' sel' : '';
  const fill = o.fill || 'known';
  let s = '';
  if (o.cut != null) {
    // the body, the place the triangle came from (dashed) and the triangle where it is now
    const t = o.cut, T = [P(t, 0), P(a + t, 0), P(a + t, ht)];
    s += '<polygon class="av-p-shape ' + fill + '" points="' + pts([F, B, C, D]) + '"/>';
    if (t > 0) s += '<polygon class="av-p-ghost" points="' + pts([A, F, D]) + '"/>';
    s += '<polygon class="av-p-piece"' + (live && o.slides ? ' tabindex="0" role="button" aria-label="The triangle at the ' + (t >= b ? 'right' : 'left') + ' end. Press Enter to slide it to the other end"' : '') + ' points="' + pts(T) + '"/>';
  } else if (o.diag) {
    s += '<polygon class="av-p-shape ' + fill + '" points="' + pts([A, B, C, D]) + '"/><polygon class="av-p-shape ' + (o.diagKnown ? 'known' : 'q') + '" points="' + pts([A, B, D]) + '"/>';
  } else s += '<polygon class="av-p-shape ' + fill + (o.frame ? ' frame' : '') + '" points="' + pts([A, B, C, D]) + '"/>';
  // the grid goes over the shading, so the squares inside a shape can still be counted
  if (o.grid) {
    for (let x = gx0; x <= gx1; x++) s += line('av-p-gl in', P(x, 0), P(x, bh));
    for (let y = 0; y <= bh; y++) s += line('av-p-gl in', P(gx0, y), P(gx1, y));
  }
  if (o.frame) s += [A, B, C, D].map(p => '<circle class="av-p-pin" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="4.5"/>').join('');
  if (o.hgt && a > 0) {
    if (a > b) s += line('av-p-dash', B, F);
    s += line('av-p-dash' + on('hgt'), F, D) + corner(F, P(a > b ? a - 1 : a - hs, 0), D);
  }
  if (o.h2) {
    // the foot of the height on the far slanted side: move from the top left corner at a right angle to the slanted sides
    const side = Math.hypot(a, ht), d = b * ht / side, G = P(a + ht / side * d, ht - a / side * d);
    s += line('av-p-dash', D, G) + corner(G, C, D);
    if (labs.h2) s += beside(D, G, A, at.h2 || 0.5, labs.h2);
  }
  const L = paraLines(o), px = key => L[key].map(p => P(p[0], p[1]));
  sel.filter(key => key !== 'hgt').forEach(key => { s += line('av-p-pk', px(key)[0], px(key)[1]); });
  if (labs.base) s += beside(A, B, D, at.base || 0.5, labs.base, on('base'));
  if (labs.side) s += beside(A, D, cen, at.side || 0.5, labs.side, on('side'));
  if (labs.hgt) s += beside(F, D, P(a - hs, ht / 2), at.hgt || 0.5, labs.hgt, on('hgt'));
  if (labs.ext) s += beside(B, F, D, 0.5, labs.ext);
  const inside = (label, x, y) => { const p = P(x, y); return txt('in', p[0], p[1] + 5.5, 'middle', label); };
  if (labs.mid) s += Array.isArray(labs.mid) ? inside(labs.mid[0], labs.mid[1], labs.mid[2]) : inside(labs.mid, (b + a) / 2 + (o.cut || 0) / 2, ht / 2);
  if (labs.tri) s += Array.isArray(labs.tri) ? inside(labs.tri[0], labs.tri[1], labs.tri[2]) : inside(labs.tri, (b + a) / 3, ht / 3);
  if (labs.top) s += txt('', (P(gx0, 0)[0] + P(gx1, 0)[0]) / 2, pad[0] - 7, 'middle', labs.top);
  if (o.unit) {
    const p = P(gx0, 0), y = p[1] + 9;
    s += '<path class="av-p-un" d="M' + n1(p[0]) + ' ' + (y - 4) + 'v8M' + n1(p[0]) + ' ' + y + 'h' + k + 'M' + n1(p[0] + k) + ' ' + (y - 4) + 'v8"/><text class="av-p-unl" x="' + n1(p[0] + k / 2) + '" y="' + (y + 17) + '" text-anchor="middle">' + o.unit + '</text>';
  }
  if (live && o.tap) ['base', 'side', 'hgt'].filter(key => labs[key]).forEach(key => {
    // the middle of the line, so that two lines that meet do not share a tap target
    const [p, q] = px(key), m = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    s += line('av-p-hit', m(0.18), m(0.82), ' data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + sel.includes(key) + '" aria-label="The line labelled ' + labs[key] + '"');
  });
  return '<svg class="av-p-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && (o.tap || o.slides) ? 'group' : 'img') + '" aria-label="' + (o.say || 'A parallelogram') + '">' + s + '</svg>';
}
const paraWidth = o => 'width:min(100%,' + (paraBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + paraBox(o).W.toFixed(0);

// A still, labelled parallelogram, as HTML (for bridges, Why? panels and rows of pictures).
const paraPic = o => '<div class="av-p-pic" style="' + paraWidth(o) + '">' + paraSvg(o, false) + '</div>';

/* ---------- rectangular prisms, drawn to scale ---------- */
// One rectangular prism in an oblique view, drawn from its numbers. The length l runs across, the width w runs
// back (drawn up and to the right at half its length: DX across and DY up for each unit) and the height ht runs
// up. The front, the top and the right-hand side can be seen. All lengths are in units; k is pixels to a unit.
// o: { l, w, ht, k,
//      cubes: true draws the prism as unit cubes, one layer at a time, with the layers shaded alternately,
//      lift: true lifts each layer clear of the one below, so that the top of every layer can be seen,
//      liftRoom: true keeps room above the block for the lifted layers, so the picture does not change size,
//      bh: the height of the picture in units (default ht; makeCubes keeps it fixed while layers are added),
//      fill: 'known' (yellow, the default), 'other' (purple: a second solid) or 'plain' (see-through: the three
//      hidden edges are dashed),
//      floor: true shades the base (with fill 'plain'),
//      water: a depth; the prism is filled to that depth in blue (with fill 'plain'),
//      floors: n draws lines that cut the height into n equal floors,
//      labs: { l, w, h: edge labels, written outside the solid beside the front bottom edge, the right-hand bottom
//              edge and the front left edge; top: above the picture; name: above the picture in bold (Box A);
//              face: on the top face; base: on the base; water: beside the depth of the water, with a measuring
//              line; floorH: beside the bottom floor, with a measuring line.
//              A label that starts with ? is blue (still to find). },
//      pad: [top, right, bottom, left] room for labels in pixels (worked out from the labels if left out),
//      s: scale on the page, say: the description }
const DX = 0.4, DY = 0.3;
const textW = t => String(t).length * 8.5;
function solidBox(o) {
  const labs = o.labs || {}, k = o.k, bh = o.bh || o.ht;
  const gap = o.w * DY * k + 6, room = o.lift || o.liftRoom ? (o.ht - 1) * gap : 0;
  const pad = o.pad || [labs.top || labs.name ? 28 : 8,
    Math.max(8, labs.w ? 12 + textW(labs.w) - o.w * DX * k / 2 : 0, labs.water ? 22 + textW(labs.water) : 0),
    labs.l || labs.w ? 26 : 8,
    Math.max(8, labs.h ? 12 + textW(labs.h) : 0, labs.floorH ? 22 + textW(labs.floorH) : 0)];
  return { pad, bh, gap, room, W: pad[3] + (o.l + o.w * DX) * k + pad[1], H: pad[0] + room + (bh + o.w * DY) * k + pad[2] };
}
function solidSvg(o) {
  const { pad, bh, gap, room, W, H } = solidBox(o), k = o.k, l = o.l, w = o.w, ht = o.ht, labs = o.labs || {};
  const n1 = v => v.toFixed(1);
  // a point x along, y back and z up, raised by `up` pixels
  const P = (x, y, z, up) => [pad[3] + (x + y * DX) * k, pad[0] + room + (bh + w * DY - z - y * DY) * k - (up || 0)];
  const poly = (cls, a) => '<polygon class="' + cls + '" points="' + a.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  const line = (cls, p, q) => '<line class="' + cls + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>';
  const txt = (x, y, anchor, t, cls) => '<text class="av-r-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const topOf = (z, up) => [P(0, 0, z, up), P(l, 0, z, up), P(l, w, z, up), P(0, w, z, up)];
  const frontOf = (z0, z1, up) => [P(0, 0, z0, up), P(l, 0, z0, up), P(l, 0, z1, up), P(0, 0, z1, up)];
  const sideOf = (z0, z1, up) => [P(l, 0, z0, up), P(l, w, z0, up), P(l, w, z1, up), P(l, 0, z1, up)];
  // the faces of the slab from z0 to z1 that can be seen; the side is a shade darker
  const slab = (cls, z0, z1, up, top, shade) => (top ? poly(cls, topOf(z1, up)) : '') + poly(cls, frontOf(z0, z1, up)) + poly(cls, sideOf(z0, z1, up)) + (shade ? poly('av-r-sh', sideOf(z0, z1, up)) : '');
  // a measuring line with a tick at each end, from p to q
  const measure = (p, q) => '<path class="av-r-un" d="M' + n1(p[0] - 4) + ' ' + n1(p[1]) + 'h8M' + n1(p[0]) + ' ' + n1(p[1]) + 'L' + n1(q[0]) + ' ' + n1(q[1]) + 'M' + n1(q[0] - 4) + ' ' + n1(q[1]) + 'h8"/>';
  const fill = o.fill || 'known';
  let s = '';
  if (o.cubes) {
    for (let i = 0; i < ht; i++) {
      const up = o.lift ? i * gap : 0, top = o.lift || i === ht - 1;
      s += slab('av-r-f ' + fill + (i % 2 ? ' alt' : ''), i, i + 1, up, top, true);
      for (let x = 1; x < l; x++) s += line('av-r-cl', P(x, 0, i, up), P(x, 0, i + 1, up)) + (top ? line('av-r-cl', P(x, 0, i + 1, up), P(x, w, i + 1, up)) : '');
      for (let y = 1; y < w; y++) s += line('av-r-cl', P(l, y, i, up), P(l, y, i + 1, up)) + (top ? line('av-r-cl', P(0, y, i + 1, up), P(l, y, i + 1, up)) : '');
    }
  } else if (fill === 'plain') {
    if (o.floor) s += poly('av-r-floor', topOf(0));
    if (o.water) s += slab('av-r-f q', 0, o.water, 0, true, false);
    s += line('av-r-hid', P(0, w, 0), P(l, w, 0)) + line('av-r-hid', P(0, w, 0), P(0, 0, 0)) + line('av-r-hid', P(0, w, 0), P(0, w, ht));
    s += slab('av-r-f plain', 0, ht, 0, true, false);
  } else {
    s += slab('av-r-f ' + fill, 0, ht, 0, true, true);
    for (let j = 1; j < (o.floors || 0); j++) { const z = j * ht / o.floors; s += line('av-r-cl', P(0, 0, z), P(l, 0, z)) + line('av-r-cl', P(l, 0, z), P(l, w, z)); }
  }
  const A = P(0, 0, 0), B = P(l, 0, 0), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  if (labs.l) s += txt(mid(A, B)[0], A[1] + 19, 'middle', labs.l);
  if (labs.w) { const m = P(l, w / 2, 0); s += txt(m[0] + 8, m[1] + 15, 'start', labs.w); }
  if (labs.h) { const m = P(0, 0, ht / 2); s += txt(m[0] - 8, m[1] + 5.5, 'end', labs.h); }
  if (labs.floorH) { const p = [A[0] - 9, A[1]], q = [A[0] - 9, P(0, 0, ht / o.floors)[1]]; s += measure(p, q) + txt(p[0] - 9, mid(p, q)[1] + 5.5, 'end', labs.floorH); }
  if (labs.water) { const c = P(l, w, 0), p = [c[0] + 9, c[1]], q = [c[0] + 9, P(l, w, o.water)[1]]; s += measure(p, q) + txt(p[0] + 9, mid(p, q)[1] + 5.5, 'start', labs.water); }
  if (labs.top || labs.name) s += txt(mid(A, P(l, w, 0))[0], pad[0] - 10, 'middle', labs.top || labs.name, labs.name ? 'name' : '');
  if (labs.face) { const m = P(l / 2, w / 2, ht); s += txt(m[0], m[1] + 5.5, 'middle', labs.face); }
  if (labs.base) { const m = P(l / 2, w / 2, 0); s += txt(m[0], m[1] + 5.5, 'middle', labs.base); }
  const say = o.say || (o.cubes ? 'A block of small cubes: ' + l + ' cubes long, ' + w + ' cubes wide and ' + plural(ht, 'layer') + ' high' + (o.lift ? ', with the layers lifted apart' : '') : 'A rectangular prism');
  return '<svg class="av-r-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const solidWidth = o => 'width:min(100%,' + (solidBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + solidBox(o).W.toFixed(0);

// A still rectangular prism, to scale, as HTML (for cards, bridges, Why? panels and rows of pictures).
// o is as for solidSvg: three edges labelled with labs: { l, w, h } and no cubes unless o.cubes is set.
const boxPic = o => '<div class="av-r-pic" style="' + solidWidth(o) + '">' + solidSvg(o) + '</div>';

/* ---------- solids, drawn to scale ---------- */
// Every solid is drawn in one oblique view: x runs across, y runs back (drawn up and to the right at half its
// length: DX across and DY up for each unit) and z runs up. A face can be seen when it is turned towards VIEW.
const VIEW = [DX, -1, DY];
const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vMid = pts => pts.reduce((c, p) => [c[0] + p[0] / pts.length, c[1] + p[1] / pts.length, c[2] + p[2] / pts.length], [0, 0, 0]);

// The faces of a right prism. sec is its cross-section, a convex polygon as [across, up] pairs, and len is its
// length. The cross-section faces the front and the length runs back; with stand, the cross-section lies flat
// ([across, back] pairs) and the length runs up. Keys: 'end' (the near or bottom end), 'end2', 'side0', 'side1', ...
// (side i joins corner i of the cross-section to the next corner).
function prismFaces(sec, len, stand) {
  const at = (p, t) => stand ? [p[0], p[1], t] : [p[0], t, p[1]];
  const faces = [{ key: 'end', end: true, pts: sec.map(p => at(p, 0)) }, { key: 'end2', end: true, pts: sec.map(p => at(p, len)) }];
  sec.forEach((p, i) => { const q = sec[(i + 1) % sec.length]; faces.push({ key: 'side' + i, pts: [at(p, 0), at(q, 0), at(q, len), at(p, len)] }); });
  return faces;
}
// One slice of a prism, t of the way along (0 to 1), as a polygon in space.
const prismSlice = (sec, len, t, stand) => sec.map(p => stand ? [p[0], p[1], t * len] : [p[0], t * len, p[1]]);
// The faces of a square pyramid standing on its base (side by side, ht high), and one level slice of it.
function pyramidFaces(side, ht) {
  const b = [[0, 0, 0], [side, 0, 0], [side, side, 0], [0, side, 0]], top = [side / 2, side / 2, ht];
  return [{ key: 'base', pts: b }].concat(b.map((p, i) => ({ key: 'side' + i, pts: [p, b[(i + 1) % 4], top] })));
}
const pyramidSlice = (side, ht, t) => { const m = side * t / 2, n = side - m; return [[m, m, t * ht], [n, m, t * ht], [n, n, t * ht], [m, n, t * ht]]; };

// A picture of one or more solids. o: { k: pixels to a unit,
//   solids: [{ faces (from prismFaces or pyramidFaces), or cone: { r, ht } (a cone standing on its base),
//              fill: 'known' (yellow, the default) or 'other' (purple: a second solid),
//              flat: true gives the ends the same shade as the sides (otherwise the cross-section is a deeper yellow),
//              plain: true draws the solid see-through, with its hidden edges dashed,
//              slices: [polygons in space], drawn in blue inside a see-through solid,
//              names: { key: words for a screen reader } for faces that can be tapped }],
//   tap: true makes each face that can be seen a button; sel: the key of the face chosen (blue),
//   lines: [{ p, q }] dashed lines between points in space (a perpendicular height),
//   marks: [{ at, u, v }] a right-angle mark at a point, between the directions u and v,
//   labs: [{ t, at: a point in space, dx, dy: pixels to move it, a: 'start', 'middle' or 'end' }]; a label that
//         starts with ? is blue (still to find); top: a label above the picture,
//   cut: { poly: a flat polygon as [across, up] pairs, box: [width, height] in units } draws the shape of a cut
//        beside the solid, face on (makeSlice),
//   pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page, say: the description }
const conePts = c => { const a = []; for (let i = 0; i < 48; i++) { const th = i / 48 * 2 * Math.PI; a.push([c.r + c.r * Math.cos(th), c.r + c.r * Math.sin(th), 0]); } return a; };
function sceneBox(o) {
  const k = o.k, pad = o.pad || [10, 10, 10, 10];
  const raw = p => [(p[0] + DX * p[1]) * k, -(p[2] + DY * p[1]) * k];
  const all = [];
  o.solids.forEach(s => { if (s.cone) conePts(s.cone).concat([[s.cone.r, s.cone.r, s.cone.ht]]).forEach(p => all.push(raw(p))); else s.faces.forEach(f => f.pts.forEach(p => all.push(raw(p)))); });
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const cutW = o.cut ? 34 + o.cut.box[0] * k : 0, bodyH = Math.max(y1 - y0, o.cut ? o.cut.box[1] * k + 24 : 0);
  return { pad, x0, y0, sw: x1 - x0, bodyH, W: pad[3] + (x1 - x0) + cutW + pad[1], H: pad[0] + bodyH + pad[2],
    P: p => [pad[3] + raw(p)[0] - x0, pad[0] + bodyH - (y1 - y0) + raw(p)[1] - y0] };
}
function sceneSvg(o, live) {
  const { pad, sw, bodyH, W, H, P } = sceneBox(o), k = o.k;
  const n1 = v => v.toFixed(1);
  const ptsOf = a => a.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
  const txt = (x, y, anchor, t, cls) => '<text class="av-s-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  let s = '', hits = '';
  o.solids.forEach(sol => {
    const fill = sol.fill || 'known';
    if (sol.cone) {
      // the outline of a cone: the hull of its base circle and its top, found by walking round the points
      const pts = conePts(sol.cone).concat([[sol.cone.r, sol.cone.r, sol.cone.ht]]).map(P).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const half = list => { const hull = []; list.forEach(p => { while (hull.length > 1 && turn(hull[hull.length - 2], hull[hull.length - 1], p) <= 0) hull.pop(); hull.push(p); }); hull.pop(); return hull; };
      s += '<polygon class="av-s-f ' + fill + '" points="' + ptsOf(half(pts).concat(half(pts.slice().reverse()))) + '"/>';
      return;
    }
    const centre = vMid([].concat(...sol.faces.map(f => f.pts)));
    const seen = f => { let n = vCross(vSub(f.pts[1], f.pts[0]), vSub(f.pts[2], f.pts[0])); if (vDot(n, vSub(vMid(f.pts), centre)) < 0) n = n.map(v => -v); return vDot(n, VIEW) > 1e-6; };
    const front = sol.faces.filter(seen), back = sol.faces.filter(f => !seen(f));
    if (sol.plain) {
      back.forEach(f => { s += '<polygon class="av-s-hid" points="' + ptsOf(f.pts.map(P)) + '"/>'; });
      (sol.slices || []).forEach(sl => { s += '<polygon class="av-s-f q" points="' + ptsOf(sl.map(P)) + '"/>'; });
    }
    front.forEach(f => {
      const pts = ptsOf(f.pts.map(P)), on = o.sel === f.key;
      s += '<polygon class="av-s-f ' + (sol.plain ? 'plain' : on ? 'q sel' : fill + (f.end && !sol.flat ? ' end' : '')) + '" points="' + pts + '"/>';
      if (live && o.tap) hits += '<polygon class="av-s-hit" points="' + pts + '" data-k="' + f.key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + ((sol.names || {})[f.key] || 'A face') + '"/>';
    });
  });
  (o.lines || []).forEach(l => { const p = P(l.p), q = P(l.q); s += '<line class="av-s-dash" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; });
  (o.marks || []).forEach(m => {
    const d = 9 / k, add = (p, v, w) => [p[0] + (v[0] + w[0]) * d, p[1] + (v[1] + w[1]) * d, p[2] + (v[2] + w[2]) * d], z = [0, 0, 0];
    const a = P(add(m.at, m.u, z)), b = P(add(m.at, m.u, m.v)), c = P(add(m.at, z, m.v));
    s += '<path class="av-s-ra" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'L' + n1(b[0]) + ' ' + n1(b[1]) + 'L' + n1(c[0]) + ' ' + n1(c[1]) + '"/>';
  });
  (o.labs || []).forEach(l => { const p = P(l.at); s += txt(p[0] + (l.dx || 0), p[1] + (l.dy || 0), l.a || 'middle', l.t); });
  if (o.top) s += txt(pad[3] + sw / 2, pad[0] - 10, 'middle', o.top);
  if (o.cut) {
    const c = o.cut, us = c.poly.map(p => p[0]), vs = c.poly.map(p => p[1]);
    const cx = pad[3] + sw + 34 + c.box[0] * k / 2, cy = pad[0] + 24 + (bodyH - 24) / 2;
    const mu = (Math.min(...us) + Math.max(...us)) / 2, mv = (Math.min(...vs) + Math.max(...vs)) / 2;
    s += txt(cx, pad[0] + 13, 'middle', 'The cut', 'cap') + '<polygon class="av-s-f q" points="' + ptsOf(c.poly.map(p => [cx + (p[0] - mu) * k, cy - (p[1] - mv) * k])) + '"/>';
  }
  return '<svg class="av-s-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A solid') + '">' + s + hits + '</svg>';
}
const sceneWidth = o => 'width:min(100%,' + (sceneBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + sceneBox(o).W.toFixed(0);
// Any scene as a still picture, as HTML.
const scenePic = o => '<div class="av-s-pic" style="' + sceneWidth(o) + '">' + sceneSvg(o, false) + '</div>';

// A right prism as a scene, from its cross-section and its length.
// o: { sec: the cross-section, a convex polygon as [across, up] pairs; len; stand: true stands it on its end;
//      fill, flat, plain, slices: [how far along, 0 to 1] (see sceneSvg); and k, tap, sel, lines, marks, labs, top,
//      pad, s, say as for sceneSvg }
const prismScene = o => more(o, { solids: [{ faces: prismFaces(o.sec, o.len, o.stand), fill: o.fill, flat: o.flat, plain: o.plain, names: o.names,
  slices: (o.slices || []).map(t => prismSlice(o.sec, o.len, t, o.stand)) }] });
// A still right prism, to scale, with its cross-section shaded a deeper yellow, as HTML.
const prismPic = o => scenePic(prismScene(o));

// A triangular prism lying with a triangular end to the front, with the usual labels.
// o: { b: the triangle's base, h: its perpendicular height, a: how far along the base the top is (default halfway),
//      len: the length of the prism, down: true turns the triangle point down (a trough),
//      labs: { base, hgt, slant, len, face: a label on the triangle }, hgt: false leaves the dashed height out,
//      and anything prismScene takes }
function triPrism(o) {
  const b = o.b, h = o.h, a = o.a == null ? b / 2 : o.a, L = o.labs || {}, y = o.down ? h : 0;
  const labs = [];
  if (L.base) labs.push(o.down ? { t: L.base, at: [b / 2, 0, h], dy: -8 } : { t: L.base, at: [b / 2, 0, 0], dy: 19 });
  if (L.hgt) labs.push({ t: L.hgt, at: [a, 0, o.down ? h * 0.72 : h * 0.3], dx: 6, dy: 5.5, a: 'start' });
  if (L.slant) labs.push({ t: L.slant, at: [a / 2, 0, h / 2], dx: -8, dy: 2, a: 'end' });
  if (L.len) labs.push(o.down ? { t: L.len, at: [0, o.len / 2, h], dx: -8, dy: -3, a: 'end' } : { t: L.len, at: [b, o.len / 2, 0], dx: 8, dy: 15, a: 'start' });
  if (L.face) labs.push({ t: L.face, at: [(b + a) / 3 + (a < b / 2 ? 0.4 : -0.4), 0, o.down ? h * 0.72 : h * 0.3], dx: -6, dy: 5.5, a: 'end' });
  const tall = o.hgt !== false;
  return prismScene(more({
    sec: o.down ? [[0, h], [a, 0], [b, h]] : [[0, 0], [b, 0], [a, h]],
    lines: tall ? [{ p: [a, 0, 0], q: [a, 0, h] }] : [],
    marks: tall ? [{ at: [a, 0, y], u: [a >= b ? -1 : 1, 0, 0], v: [0, 0, o.down ? -1 : 1] }] : [],
    pad: [o.top ? 28 : 10, Math.max(10, L.len && !o.down ? 12 + textW(L.len) - o.len * DX * o.k / 2 : 0), L.base && !o.down ? 26 : L.len && !o.down ? 16 : 10, Math.max(10, L.slant ? 14 + textW(L.slant) : 0)]
  }, more(o, { labs: labs.concat(o.more || []) })));
}

// Two triangles on one base with their tops on a line parallel to the base (question 5). A is yellow and B, which
// leans, is purple. o: { b: the base, ht: the distance between the lines, a: [top of A, top of B] along the line,
// k: pixels to a unit, labs: { base, ht, a, b: a label above each triangle's top }, say }
function twinPic(o) {
  const k = o.k, x0 = -3, x1 = Math.max(o.b, o.a[1]) + 1, pl = 44, pt = 26, pb = 30;
  const W = pl + (x1 - x0) * k + 10, H = pt + o.ht * k + pb, labs = o.labs || {};
  const P = (x, y) => [pl + (x - x0) * k, pt + (o.ht - y) * k], n1 = v => v.toFixed(1);
  const pts = a => a.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
  const line = (cls, p, q) => '<line class="' + cls + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>';
  const txt = (x, y, anchor, t) => '<text class="av-t-l" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const chev = p => '<path class="av-t-chev" d="M' + n1(p[0] - 5) + ' ' + n1(p[1] - 5) + 'l5 5l-5 5"/>';
  const A = P(0, 0), B = P(o.b, 0), F = P(-2, 0), G = P(-2, o.ht);
  let s = line('av-t-rail', P(x0, 0), P(x1, 0)) + line('av-t-rail', P(x0, o.ht), P(x1, o.ht)) + chev(P(-0.9, 0)) + chev(P(-0.9, o.ht));
  s += '<polygon class="av-t-tri other av-two" points="' + pts([A, B, P(o.a[1], o.ht)]) + '"/><polygon class="av-t-tri known av-two" points="' + pts([A, B, P(o.a[0], o.ht)]) + '"/>';
  s += line('av-t-dash', F, G) + '<path class="av-t-ra" d="M' + n1(F[0] - 9) + ' ' + n1(F[1]) + 'v-9h9"/>';
  s += txt(F[0] - 8, (F[1] + G[1]) / 2 + 5.5, 'end', labs.ht) + txt((A[0] + B[0]) / 2, A[1] + 21, 'middle', labs.base);
  s += txt(P(o.a[0], o.ht)[0], pt - 8, 'middle', labs.a) + txt(P(o.a[1], o.ht)[0], pt - 8, 'middle', labs.b);
  return '<div class="av-t-pic" style="width:min(100%,' + (W / 16 * (o.s || 1)).toFixed(2) + 'rem)"><svg class="av-t-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + o.say + '">' + s + '</svg></div>';
}

/* ---------- questions ---------- */
// A typed-answer question.
// q: { pic: the picture as HTML, label, post, ans, fb(v): feedback for one wrong value, hint: feedback for any other,
//      win, done: the picture once the answer is right or has been shown }
const typed = q => (stage, ctl, ctx) => {
  const pic = makePic(stage, q.pic);
  const ans = makeAnswer(ctl, q.label, ctx, q.post);
  return {
    check() {
      const v = ans.value();
      if (v === q.ans) return true;
      ans.mark('bad');
      if (isNaN(v)) return NUM;
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) pic.set(q.done); },
    solve() { ans.set(String(q.ans)); }
  };
};
const row = pics => '<div class="av-row">' + pics.join('') + '</div>';
const AT = 'area-of-triangles', AP = 'area-of-parallelograms', VR = 'volume-of-rectangular-prisms', VP = 'volume-of-prisms';

// the pictures, each drawn to scale from its numbers
const B1 = { l: 6, w: 5, ht: 3, k: 26, s: 1.2, labs: { l: '6 cm', w: '5 cm', h: '3 cm' },
  say: 'A box 6 centimetres long, 5 centimetres wide and 3 centimetres high' };
const B1C = more(B1, { cubes: true, say: 'The box filled with 1 centimetre cubes: 3 layers, each 6 cubes long and 5 cubes wide' });
const T2 = { b: 13, ht: 6, a: 8, k: 18, s: 1.25, hgt: true, pad: [12, 20, 30, 52], labs: { base: '13 cm', left: '10 cm', hgt: '6 cm' },
  say: 'A triangle with a base of 13 centimetres and a slanted side of 10 centimetres. A dashed line 6 centimetres long runs from the top to the base and meets the base at a right angle' };
const P3 = q => ({ b: 15, ht: 9, a: 4, k: 14, s: 1.25, hgt: true, pad: [28, 14, 30, 14], labs: { base: '15 cm', hgt: q, top: 'Area 135 cm²' },
  say: 'A parallelogram with an area of 135 square centimetres and a base of 15 centimetres. Its perpendicular height is marked ' + (q === '?' ? 'with a question mark' : q) });
const T4 = { b: 18, h: 12, len: 5, k: 11, s: 1.25, labs: { base: '18 cm', hgt: '12 cm', slant: '15 cm', len: '5 cm' },
  say: 'A triangular prism 5 centimetres long. Its triangular end has a base of 18 centimetres, a perpendicular height of 12 centimetres and slanted sides of 15 centimetres' };
const T4B = more(T4, { labs: { base: '18 cm', hgt: '12 cm', len: '5 cm', face: '108 cm²' },
  say: 'The triangular prism. Its triangular end has an area of 108 square centimetres and the prism is 5 centimetres long' });
const TWO = { b: 6, ht: 7, a: [2, 11], k: 20, s: 1.2, labs: { base: '6 cm', ht: '7 cm', a: 'A', b: 'B' },
  say: 'Two triangles on the same base of 6 centimetres. Their tops are on a line parallel to the base and 7 centimetres above it. The top of triangle A is above the base. Triangle B leans: its top is 5 centimetres past the end of the base' };
const C6 = { l: 4, w: 3, ht: 3, k: 30, s: 1.15, cubes: true, liftRoom: true };
const P7 = { b: 16, ht: 5, a: 12, k: 10, s: 1.5, hgt: true, pad: [12, 14, 30, 44], labs: { base: '16 cm', side: '13 cm', hgt: '5 cm' }, at: { side: 0.55 },
  say: 'A parallelogram that leans to the right, with a base of 16 centimetres and slanted sides of 13 centimetres. A dashed line 5 centimetres long runs from the top to the base and meets the base at a right angle' };
const NAMES = ['Solid A', 'Solid B', 'Solid C', 'Solid D'];
const TRI8 = [[0, 0], [4, 0], [2, 3.5]], BOX8 = [[0, 0], [3, 0], [3, 2], [0, 2]];
const FOUR = [
  { solids: [{ faces: pyramidFaces(4, 5) }], say: 'Solid A: it stands on a square base and its four triangular faces meet at a point on top' },
  { solids: [{ faces: prismFaces(TRI8, 7), flat: true }], say: 'Solid B: it has a triangle at the front, a matching triangle at the back and rectangles joining them' },
  { solids: [{ cone: { r: 2, ht: 5 } }], say: 'Solid C: it stands on a circular base and narrows to a point on top' },
  { solids: [{ faces: prismFaces(BOX8, 5, true), flat: true }], say: 'Solid D: a tall box. Every face is a rectangle' }].map(o => more(o, { k: 17, pad: [8, 6, 6, 6] }));
const T9 = q => ({ b: 14, ht: 10, a: 5, k: 15, s: 1.2, hgt: true, pad: [28, 20, 30, 20], labs: { base: '14 cm', hgt: q, top: 'Area 70 cm²' },
  say: 'A triangle with an area of 70 square centimetres and a base of 14 centimetres. Its perpendicular height is marked ' + (q === '?' ? 'with a question mark' : q) });

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Area and volume',
  sub: 'There are 9 questions, mixed from the four lessons on the areas of triangles and parallelograms and the volumes of prisms. Some pictures show a length you do not need. After two tries, the check shows the answer and moves on.'
},

/* 1: the volume of a box (the edges added) */ {
  from: VR,
  prompt: 'This box is 6 cm long, 5 cm wide and 3 cm high. What is its volume?',
  why: () => whyBox(boxPic(more(B1C, { k: 20, s: 1 })), 13, [
    'One layer of 1 cm cubes covers the base: ' + mx('6 × 5 = 30') + ' cubes.',
    'The box is 3 cm high, so there are 3 layers: ' + mx('30 × 3 = 90 cm³') + '. That is length × width × height.'
  ]),
  build: typed({
    pic: boxPic(B1), done: boxPic(B1C),
    label: 'Volume =', post: 'cm³', ans: 90,
    fb: v => v === 14 ? 'That adds the three edges, which gives a length. Volume counts the 1 cm cubes that fill the box: how many fit in one layer, and how many layers are there?'
      : v === 30 ? 'That is ' + mx('6 × 5') + ', the number of 1 cm cubes in one layer. The box is 3 cm high.'
      : v === 18 || v === 15 ? 'That multiplies two of the edges, which gives the area of one face. The third edge has not been used.'
      : v === 33 ? 'An edge has been added where it is multiplied: 33 is ' + mx('6 × 5 + 3') + ', and it is also ' + mx('(6 + 5) × 3') + '. The three edges are all multiplied: the cubes in one layer, times the number of layers.'
      : v === 126 ? 'That is the area of the six faces added together. Volume is the space inside the box: the cubes in one layer, times the number of layers.' : '',
    hint: 'Volume = length × width × height. Find how many 1 cm cubes fit in the bottom layer, then count the layers.',
    win: mx('6 × 5 × 3 = 90 cm³') + ': 30 cubes in each layer, and 3 layers.'
  })
},

/* 2: the area of a triangle (the slanted side as the height; no halving) */ {
  from: AT,
  prompt: 'Three lengths are marked on this triangle. What is its area?',
  why: () => whyBox(triPic(more(T2, { s: 1 })), 15, [
    'The base is 13 cm and the perpendicular height is 6 cm, the dashed line with the right-angle mark.',
    mx('½ × 13 × 6 = ½ × 78 = 39 cm²') + '. The 10 cm side is slanted, so it is not used.'
  ]),
  build: typed({
    pic: triPic(T2),
    label: 'Area =', post: 'cm²', ans: 39,
    fb: v => v === 65 ? 'That uses the 10 cm side as the height, but that side is slanted. The height must meet the base at a right angle.'
      : v === 78 ? 'That is base × height, the area of the whole rectangle around the triangle. How much of that rectangle does the triangle cover?'
      : v === 130 ? 'That multiplies the base by the 10 cm slanted side. Use the length that meets the base at a right angle, and remember that a triangle is part of its rectangle.'
      : v === 30 || v === 60 ? 'That pairs the 10 cm slanted side with the height. Use the base, and the length that meets the base at a right angle.'
      : v === 19 ? '19 is ' + mx('13 + 6') + '. Area multiplies the base and the height, then halves.'
      : v === 29 ? 'That adds the three lengths. Area needs only two of them: the base, and the length that meets it at a right angle.' : '',
    hint: 'Area = half of base × perpendicular height. Choose the length that meets the base at a right angle, and leave the slanted side out.',
    win: 'Half of ' + mx('13 × 6 = 78') + ' is 39 cm². The 10 cm slanted side is not needed.'
  })
},

/* 3: the height of a parallelogram from its area */ {
  from: AP,
  prompt: 'A parallelogram has an area of 135 cm² and a base of 15 cm. What is its perpendicular height?',
  why: () => whyBox(paraPic(more(P3('9 cm'), { k: 11, s: 1 })), 14, [
    'Area of a parallelogram = base × perpendicular height, so ' + mx('15 × height = 135') + '.',
    'The height is ' + mx('135 ÷ 15 = 9 cm') + '. Check: ' + mx('15 × 9 = 135') + '.'
  ]),
  build: typed({
    pic: paraPic(P3('?')), done: paraPic(P3('9 cm')),
    label: 'Perpendicular height =', post: 'cm', ans: 9,
    fb: v => v === 120 ? '120 is ' + mx('135 − 15') + '. The base and the height are multiplied to make the area, so undo a multiplication.'
      : v === 150 ? '150 is ' + mx('135 + 15') + '. The base and the height are multiplied to make the area, so undo a multiplication.'
      : v === 18 ? 'Something has been doubled. Doubling belongs to a triangle, which is half of base × height. A parallelogram is the whole of base × height.'
      : v === 4.5 ? 'A half has been taken. The half belongs to a triangle. A parallelogram is the whole of base × height.'
      : v === 2025 ? 'That is ' + mx('135 × 15') + '. Here 135 cm² is already the area: 15 × height makes 135.' : '',
    hint: '15 × height = 135. Which number times 15 makes 135?',
    win: mx('135 ÷ 15 = 9 cm') + '. Check: ' + mx('15 × 9 = 135') + '.'
  })
},

/* 4: the volume of a triangular prism (base × height × length) */ {
  from: VP,
  prompt: 'Four lengths are marked on this triangular prism. What is its volume?',
  why: () => whyBox(scenePic(triPrism(more(T4B, { k: 9, s: 1 }))), 15, [
    'The cross-section is the triangle: ' + mx('½ × 18 × 12 = 108 cm²') + '. The 15 cm sides are slanted, so they are not its height.',
    'Volume = area of the cross-section × length: ' + mx('108 × 5 = 540 cm³') + '. Without the half you get 1080 cm³, the box around it.'
  ]),
  build: typed({
    pic: scenePic(triPrism(T4)), done: scenePic(triPrism(T4B)),
    label: 'Volume =', post: 'cm³', ans: 540,
    fb: v => v === 1080 ? 'That is ' + mx('18 × 12 × 5') + ', the volume of a box. The cross-section is a triangle: what is its area?'
      : v === 675 ? 'That uses the 15 cm slanted side as the height of the triangle. The height meets the base at a right angle.'
      : v === 1350 ? 'That uses the 15 cm slanted side, and it leaves out the half. Start with the area of the triangle: half of base × perpendicular height.'
      : v === 108 ? 'That is the area of the triangle. The prism is 5 cm long.'
      : v === 216 ? 'That is ' + mx('18 × 12') + '. The end is a triangle, so its area is half of that. Then the 5 cm length is still to use.'
      : v === 270 ? 'That is not the volume. 270 is half of ' + mx('108 × 5') + ', which halves a second time, and it is also ' + mx('18 × 15') + ', which uses a slanted side. The triangle’s area is half of base × perpendicular height, and then it is multiplied by the length.'
      : v === 135 ? 'That is half of ' + mx('18 × 15') + ', which uses the 15 cm slanted side as the height of the triangle. The height meets the base at a right angle. Then the 5 cm length is still to use.'
      : v === 113 ? '113 is ' + mx('108 + 5') + '. The area of the cross-section is multiplied by the length.'
      : v === 50 ? 'That adds the four lengths. Find the area of the triangle, then multiply by the length of the prism.' : '',
    hint: 'Find the area of the triangular cross-section first, then multiply by the length. One of the four lengths is not needed.',
    win: 'The triangle is ' + mx('½ × 18 × 12 = 108 cm²') + ', and ' + mx('108 × 5 = 540 cm³') + '. The 15 cm slanted side is not needed.'
  })
},

/* 5: same base, same parallel lines */ {
  from: AT,
  prompt: 'Triangles A and B have the same 6 cm base. Their tops are on a line parallel to the base, 7 cm above it. Which triangle has the greater area?',
  why: () => whyBox(twinPic(more(TWO, { k: 14, s: 1 })), 15, [
    'Each triangle has a base of 6 cm. Each has a perpendicular height of 7 cm, the distance between the parallel lines.',
    'So each area is ' + mx('½ × 6 × 7 = 21 cm²') + '. Triangle B has longer sides, but it is thinner, and the two balance.'
  ]),
  build(stage, ctl, ctx) {
    makePic(stage, twinPic(TWO));
    const ch = makeChoices(ctl, ['Triangle A', 'Triangle B', 'They are the same'], ctx);
    ch.wrap.classList.add('av-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Triangle A does look fuller. But area comes from the base and the perpendicular height. Compare the two bases, then the two heights, measured straight up from the line of the base.';
        return 'Triangle B does have longer sides. But area comes from the base and the perpendicular height. Compare the two bases, then the two heights, measured straight up from the line of the base.';
      },
      win: () => 'They are the same. Both have a base of 6 cm and a perpendicular height of 7 cm, so both are half of ' + mx('6 × 7') + ': 21 cm².',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 6: cubes in a block (only the cubes that can be seen) */ {
  from: VR,
  prompt: 'This block is made of small cubes, stacked with no gaps. Some of them cannot be seen. How many cubes make the block?',
  why: () => whyBox(boxPic(more(C6, { k: 20, s: 1, lift: true })), 10, [
    'Lift the layers apart. Each layer is 4 cubes long and 3 cubes wide: ' + mx('4 × 3 = 12') + ' cubes.',
    'There are 3 layers: ' + mx('12 × 3 = 36') + ' cubes. With the layers together, 12 of the cubes are hidden inside and at the back.'
  ]),
  build: typed({
    pic: boxPic(C6), done: boxPic(more(C6, { lift: true })),
    label: 'Number of cubes =', ans: 36,
    fb: v => v === 24 ? 'That counts only what can be seen from here: 24 cubes show at least one face. More cubes are hidden behind and underneath them. How many cubes are in one whole layer?'
      : v === 33 ? 'That counts the squares on the three faces you can see. A cube on an edge shows two or three squares, and some cubes show none. Count the cubes in one layer instead.'
      : v === 12 ? 'That is the number of cubes in one layer, and it is also the number on the front face. How many layers are there?'
      : v === 9 ? 'That is the side of the block: one slice, 3 cubes wide and 3 cubes high. How many slices like that are there along the block?'
      : v === 10 ? 'That adds the three edges. Count the cubes in one layer, then the number of layers.' : '',
    hint: 'Count the cubes in the top layer: how many along, and how many back? Every layer is the same. Then count the layers.',
    win: 'Each layer has ' + mx('4 × 3 = 12') + ' cubes, and there are 3 layers: ' + mx('12 × 3 = 36') + ' cubes.'
  })
},

/* 7: the area of a parallelogram (base × slanted side) */ {
  from: AP,
  prompt: 'Three lengths are marked on this parallelogram. What is its area?',
  why: () => whyBox(paraPic(more(P7, { k: 8, s: 1 })), 17, [
    'The base is 16 cm and the perpendicular height is 5 cm, the dashed line with the right-angle mark.',
    mx('16 × 5 = 80 cm²') + '. The 13 cm sides are slanted. A rectangle with sides of 16 cm and 13 cm would be 208 cm², far more than this shape.'
  ]),
  build: typed({
    pic: paraPic(P7),
    label: 'Area =', post: 'cm²', ans: 80,
    fb: v => v === 208 ? 'That multiplies the base by the 13 cm slanted side. Push a rectangle over and its sides stay the same length while its area shrinks. Which length meets the base at a right angle?'
      : v === 40 ? 'A half has been taken. The half belongs to a triangle. A parallelogram is the whole of base × perpendicular height.'
      : v === 65 ? 'That pairs the 13 cm slanted side with the height. The height goes with the side it meets at a right angle.'
      : v === 104 ? 'That uses the 13 cm slanted side, and it halves. Use the length that meets the base at a right angle. A parallelogram needs no half.'
      : v === 34 ? 'That adds the three lengths. Area needs only two of them: the base, and the length that meets it at a right angle.'
      : v === 58 ? 'That is the distance around the parallelogram. Its area is base × perpendicular height.'
      : v === 21 ? '21 is ' + mx('16 + 5') + '. The base and the perpendicular height are multiplied.' : '',
    hint: 'Area of a parallelogram = base × perpendicular height. Choose the length that meets the base at a right angle, and leave the slanted side out.',
    win: mx('16 × 5 = 80 cm²') + ': base × perpendicular height. The 13 cm slanted side is not needed.'
  })
},

/* 8: which solids are prisms */ {
  from: VP,
  prompt: 'Which of these solids are prisms? Choose every one.',
  why: () => whyBox(row([prismPic({ sec: TRI8, len: 7, k: 13, plain: true, slices: [0.25, 0.75], say: 'Solid B with two slices, both the same triangle' }),
    prismPic({ sec: BOX8, len: 5, stand: true, k: 13, plain: true, slices: [0.25, 0.75], say: 'Solid D with two level slices, both the same rectangle' })]), 12, [
    'Every slice along solid B is the same triangle, and every level slice of solid D is the same rectangle. A prism has the same cross-section all the way along.',
    'Solid A is a pyramid and solid C is a cone. Each narrows to a point, so its slices get smaller.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="av-four">' + FOUR.map((o, i) => '<figure>' + scenePic(o) + '<figcaption>' + NAMES[i] + '</figcaption></figure>').join('') + '</div>'));
    const ch = makeChoices(ctl, NAMES, ctx, true);
    ch.wrap.classList.add('av-four-c');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 2 && s.includes(1) && s.includes(3)) return true;
        if (s.includes(0)) { ch.mark(0, 'bad'); return 'Solid A narrows to a point. Would a slice near the top be the same size as a slice near the base?'; }
        if (s.includes(2)) { ch.mark(2, 'bad'); return 'Solid C narrows to a point. Would a slice near the top be the same size as a slice near the base?'; }
        return 'There is one more. For each solid, ask whether a slice would be the same shape and size all the way along.';
      },
      win: () => 'Solids B and D. Each has the same cross-section all the way along: a triangle for B and a rectangle for D. Solids A and C narrow to a point, so they are not prisms.',
      won() { [1, 3].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([1, 3]); }
    };
  }
},

/* 9: the height of a triangle from its area (area ÷ base) */ {
  from: AT,
  prompt: 'A triangle has an area of 70 cm² and a base of 14 cm. What is its perpendicular height?',
  why: () => whyBox(triPic(more(T9('10 cm'), { k: 11, s: 1 })), 12, [
    'The area is half of base × height, so base × height is double the area: ' + mx('2 × 70 = 140') + '.',
    mx('14 × height = 140') + ', so the height is ' + mx('140 ÷ 14 = 10 cm') + '. Check: ' + mx('½ × 14 × 10 = 70') + '.'
  ]),
  build: typed({
    pic: triPic(T9('?')), done: triPic(T9('10 cm')),
    label: 'Perpendicular height =', post: 'cm', ans: 10,
    fb: v => v === 5 ? 'That is ' + mx('70 ÷ 14') + '. But 70 cm² is only half of base × height. What is the whole of base × height?'
      : v === 2.5 ? 'That halves 70 first. The area is already half of base × height, so base × height is double the area, not half of it.'
      : v === 140 ? 'That is base × height, double the area. Now use the 14 cm base to find the height.'
      : v === 35 ? 'That is half of the area. The area is already half of base × height, so go the other way: double it.'
      : v === 56 || v === 84 ? 'That adds or subtracts the two numbers. Half of 14 × height makes 70, so undo the half, then undo the multiplication.'
      : v === 980 ? 'That is ' + mx('14 × 70') + '. Here 70 cm² is already the area: half of 14 × height makes 70.'
      : v === 490 ? 'That is half of ' + mx('14 × 70') + '. Here 70 cm² is the area, not the height: half of 14 × height makes 70.' : '',
    hint: 'Half of base × height is 70, so base × height is double that. Then divide by the 14 cm base.',
    win: 'Base × height is double the area: 140. Then ' + mx('140 ÷ 14 = 10 cm') + '. Check: half of ' + mx('14 × 10') + ' is 70.'
  })
}
];

const SECTIONS = [[0, 'Level Check']];
