// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['polygon', 'quadrilateral', 'isosceles triangle', 'equilateral triangle', 'scalene triangle', 'regular polygon'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);
const RAD = Math.PI / 180;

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

// Why? panels: the card's picture, width in rem, beside two short lines of working (stack: true puts a wide
// picture above the lines).
const whyBox = (pic, width, lines, stack) => '<div class="sf-wy' + (stack ? ' sf-stack' : '') + '"><div class="sf-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="sf-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- quadrilaterals: their properties, worked out from the corners ---------- */
// props(points): the properties of the quadrilateral whose corners, in order round the shape, are four points
// with whole-number coordinates: [[x, y], [x, y], [x, y], [x, y]]. Side i joins corner i to corner i + 1.
// Returns { ok: false, why: 'line' (three corners in one line) or 'cross' (two sides cross) }, or
// { ok: true,
//   par: [sides 0 and 2 are parallel, sides 1 and 3 are parallel], nPar: how many pairs of parallel sides,
//   d2: the squares of the side lengths, len: the lengths, allEq: four equal sides,
//   oppEq: [sides 0 and 2 are equal, sides 1 and 3 are equal], adjEq: two pairs of equal sides that meet,
//   right: [is the angle at corner i a right angle], nRight: how many right angles,
//   convex: no corner points inwards,
//   parallelogram, rectangle, rhombus, square, kite: true when the shape has the properties that name needs
//     (so a square is also a parallelogram, a rectangle and a rhombus),
//   onePair: exactly one pair of parallel sides,
//   ticks: [tick marks for each side: sides with matching marks are equal; 0 for a side equal to no other],
//   arrows: [arrowheads for each side: sides with matching arrowheads are parallel; 0 for none],
//   fwd: [true when the arrowheads on side i point from corner i to corner i + 1] }
// The tests are exact: with whole-number corners the squares of the lengths, the cross product (parallel) and the
// dot product (right angle) are whole numbers, so a shape that only looks like a rectangle is not accepted.
// A check can ask for "a parallelogram that is not a rectangle" with p.parallelogram && !p.rectangle.
function props(pts) {
  const v = pts.map((p, i) => { const q = pts[(i + 1) % 4]; return [q[0] - p[0], q[1] - p[1]]; });
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const turn = v.map((a, i) => cross(a, v[(i + 1) % 4]));
  if (turn.some(t => t === 0)) return { ok: false, why: 'line' };
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const cut = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  if (cut(pts[0], pts[1], pts[2], pts[3]) || cut(pts[1], pts[2], pts[3], pts[0])) return { ok: false, why: 'cross' };
  const d2 = v.map(a => dot(a, a));
  const par = [cross(v[0], v[2]) === 0, cross(v[1], v[3]) === 0], nPar = par.filter(Boolean).length;
  // a right angle is 90 degrees inside the shape: a corner that points inwards at 270 degrees is not one
  const way = Math.sign(pts.reduce((t, q, i) => t + cross(q, pts[(i + 1) % 4]), 0));
  const right = v.map((a, i) => dot(v[(i + 3) % 4], a) === 0 && Math.sign(turn[(i + 3) % 4]) === way), nRight = right.filter(Boolean).length;
  const allEq = d2.every(d => d === d2[0]), oppEq = [d2[0] === d2[2], d2[1] === d2[3]];
  const adjEq = (d2[0] === d2[1] && d2[2] === d2[3]) || (d2[1] === d2[2] && d2[3] === d2[0]);
  // tick marks: one mark for the first set of equal sides, two for the second
  const ticks = [0, 0, 0, 0];
  let mark = 0;
  d2.forEach((d, i) => {
    if (ticks[i] || d2.filter(e => e === d).length < 2) return;
    mark++;
    d2.forEach((e, j) => { if (e === d) ticks[j] = mark; });
  });
  // arrowheads: one for the first pair of parallel sides, two for the second; both sides of a pair point the same way
  const arrows = [0, 0, 0, 0], fwd = [true, true, true, true];
  let head = 0;
  [0, 1].forEach(i => {
    if (!par[i]) return;
    head++;
    arrows[i] = arrows[i + 2] = head;
    fwd[i + 2] = dot(v[i], v[i + 2]) > 0;
  });
  return {
    ok: true, par, nPar, d2, len: d2.map(Math.sqrt), allEq, oppEq, adjEq, right, nRight,
    convex: turn.every(t => t > 0) || turn.every(t => t < 0),
    parallelogram: nPar === 2, rectangle: nRight === 4, rhombus: allEq, square: allEq && nRight === 4, kite: adjEq,
    onePair: nPar === 1, ticks, arrows, fwd
  };
}

const n1 = v => (+v).toFixed(1);
const fmtLen = v => Number.isInteger(v) ? String(v) : v.toFixed(1);
// a length in a sentence: a length that is not a whole number is rounded to one decimal place and says so
const sayLen = v => (Number.isInteger(v) ? '' : 'about ') + fmtLen(v);
const units = v => sayLen(v) + (v === 1 ? ' unit' : ' units');
// n tick marks across the line pq, centred a fraction t of the way along it
function tickMarks(p, q, n, t) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], mid = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  let s = '';
  for (let j = 0; j < n; j++) {
    const c = [mid[0] + u[0] * (j - (n - 1) / 2) * 5, mid[1] + u[1] * (j - (n - 1) / 2) * 5];
    s += '<line class="sf-tick" x1="' + n1(c[0] + u[1] * 6.5) + '" y1="' + n1(c[1] - u[0] * 6.5) + '" x2="' + n1(c[0] - u[1] * 6.5) + '" y2="' + n1(c[1] + u[0] * 6.5) + '"/>';
  }
  return s;
}
// n arrowheads on the line pq, pointing from p to q, centred a fraction t of the way along it
function arrowMarks(p, q, n, t) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], mid = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  let s = '';
  for (let j = 0; j < n; j++) {
    const c = [mid[0] + u[0] * ((j - (n - 1) / 2) * 7 + 4), mid[1] + u[1] * ((j - (n - 1) / 2) * 7 + 4)];
    const b = [c[0] - u[0] * 8, c[1] - u[1] * 8];
    s += '<path class="sf-arw" d="M' + n1(b[0] + u[1] * 5.5) + ' ' + n1(b[1] - u[0] * 5.5) + 'L' + n1(c[0]) + ' ' + n1(c[1]) + 'L' + n1(b[0] - u[1] * 5.5) + ' ' + n1(b[1] + u[0] * 5.5) + '"/>';
  }
  return s;
}
// a small square in the corner V, whose neighbours are U and W (pixels)
function cornerSq(V, U, W) {
  const un = P => { const d = Math.hypot(P[0] - V[0], P[1] - V[1]) || 1; return [(P[0] - V[0]) / d, (P[1] - V[1]) / d]; };
  const u = un(U), w = un(W);
  return '<path class="sf-ra" d="M' + n1(V[0] + u[0] * 10) + ' ' + n1(V[1] + u[1] * 10) + 'L' + n1(V[0] + (u[0] + w[0]) * 10) + ' ' + n1(V[1] + (u[1] + w[1]) * 10) + 'L' + n1(V[0] + w[0] * 10) + ' ' + n1(V[1] + w[1] * 10) + '"/>';
}
// The marks of a quadrilateral, from its properties. px: the corners in pixels; pr: props() of its corners;
// show: { ticks: false, arrows: false, sq: false } leaves a kind of mark out.
// A side with tick marks and arrowheads has the ticks nearer its start and the arrowheads nearer its end.
function quadMarks(px, pr, show) {
  show = show || {};
  let s = '';
  if (show.sq !== false) pr.right.forEach((r, i) => { if (r) s += cornerSq(px[i], px[(i + 1) % 4], px[(i + 3) % 4]); });
  for (let i = 0; i < 4; i++) {
    const p = px[i], q = px[(i + 1) % 4], tk = show.ticks === false ? 0 : pr.ticks[i], ar = show.arrows === false ? 0 : pr.arrows[i];
    if (tk) s += tickMarks(p, q, tk, ar ? 0.3 : 0.5);
    if (ar) { const t = tk ? 0.68 : 0.5; s += pr.fwd[i] ? arrowMarks(p, q, ar, t) : arrowMarks(q, p, ar, 1 - t); }
  }
  return s;
}

// quadPic(o): a quadrilateral drawn to scale from its corners, as HTML. Its marks come from props(), so they are
// always the true ones: matching tick marks on equal sides, matching arrowheads on parallel sides and a small
// square in each right angle.
// o: { pts: the four corners in order, whole numbers, in units (y goes up),
//      rot: degrees the picture is turned anticlockwise (the properties are worked out before turning),
//      k: pixels to a unit, pad: pixels around, s: scale on the page,
//      show: { ticks, arrows, sq } set one to false to leave those marks out,
//      fill: 'known' (yellow, the default) or 'find' (blue), say: the description }
// cap: a letter or name under the picture.
function quadGeo(o) {
  const r = (o.rot || 0) * RAD, cs = Math.cos(r), sn = Math.sin(r), k = o.k || 20, pad = o.pad == null ? 12 : o.pad;
  const p = o.pts.map(q => [q[0] * cs - q[1] * sn, q[0] * sn + q[1] * cs]);
  const x0 = Math.min(...p.map(q => q[0])), x1 = Math.max(...p.map(q => q[0])), y1 = Math.max(...p.map(q => q[1])), y0 = Math.min(...p.map(q => q[1]));
  return { W: pad * 2 + (x1 - x0) * k, H: pad * 2 + (y1 - y0) * k, px: p.map(q => [pad + (q[0] - x0) * k, pad + (y1 - q[1]) * k]) };
}
function quadSvg(o) {
  const { W, H, px } = quadGeo(o), pr = props(o.pts);
  return '<svg class="sf-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A quadrilateral') + '">' +
    '<polygon class="sf-shape ' + (o.fill || 'known') + '" points="' + px.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>' + (pr.ok ? quadMarks(px, pr, o.show) : '') + '</svg>';
}
const picW = (W, s) => 'width:min(100%,' + (W / 16 * (s || 1)).toFixed(2) + 'rem);--w:' + W.toFixed(0);
const quadPic = (o, cap) => '<div class="sf-pic" style="' + picW(quadGeo(o).W, o.s) + '">' + quadSvg(o) + (cap ? '<p class="sf-cap">' + cap + '</p>' : '') + '</div>';
const row = pics => '<div class="sf-row">' + pics.join('') + '</div>';
// four pictures, two by two
const grid4 = pics => '<div class="sf-row sf-four">' + pics.join('') + '</div>';


/* ---------- triangles and other polygons, drawn to scale ---------- */
// triPic(o, cap): a triangle from its three side lengths (after triSvg in classifying-triangles).
// o: { sides: [a, b, c] in units: a joins corner 0 to corner 1, b joins 1 to 2 and c joins 2 to 0,
//      rot: degrees the triangle is turned anticlockwise (0: side a is level, at the bottom),
//      k: pixels to a unit, labs: [l0, l1, l2] a label beside each side, pad, s: scale on the page, say }
function triPts(o) {
  const [a, b, c] = o.sides;
  const x = (a * a + c * c - b * b) / (2 * a), y = Math.sqrt(Math.max(0, c * c - x * x));
  const r = (o.rot || 0) * RAD, cs = Math.cos(r), sn = Math.sin(r);
  return [[0, 0], [a, 0], [x, y]].map(p => [p[0] * cs - p[1] * sn, p[0] * sn + p[1] * cs]);
}
function triGeo(o) {
  const p = triPts(o), k = o.k || 1, pad = o.pad == null ? 30 : o.pad;
  const x0 = Math.min(...p.map(q => q[0])), x1 = Math.max(...p.map(q => q[0])), y1 = Math.max(...p.map(q => q[1])), y0 = Math.min(...p.map(q => q[1]));
  return { W: pad * 2 + (x1 - x0) * k, H: pad * 2 + (y1 - y0) * k, px: p.map(q => [pad + (q[0] - x0) * k, pad + (y1 - q[1]) * k]) };
}
// a label beside the line pq, at its middle, on the side away from the point `away`
const beside = (p, q, away, label, off) => {
  const x0 = (p[0] + q[0]) / 2, y0 = (p[1] + q[1]) / 2;
  let nx = -(q[1] - p[1]), ny = q[0] - p[0];
  const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
  if ((x0 - away[0]) * nx + (y0 - away[1]) * ny < 0) { nx = -nx; ny = -ny; }
  return '<text class="sf-l" x="' + n1(x0 + nx * off) + '" y="' + n1(y0 + ny * off + (ny > 0.5 ? 12 : ny < -0.5 ? -1 : 5.5)) + '" text-anchor="' + (nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle') + '">' + label + '</text>';
};
function triSvg(o) {
  const { W, H, px } = triGeo(o), labs = o.labs || [];
  let s = '<polygon class="sf-shape known" points="' + px.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  [0, 1, 2].forEach(i => { if (labs[i]) s += beside(px[i], px[(i + 1) % 3], px[(i + 2) % 3], labs[i], 11); });
  return '<svg class="sf-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A triangle') + '">' + s + '</svg>';
}
const triPic = (o, cap) => '<div class="sf-pic" style="' + picW(triGeo(o).W, o.s) + '">' + triSvg(o) + (cap ? '<p class="sf-cap">' + cap + '</p>' : '') + '</div>';
// polyPic(o): any polygon from its corners, in units (y goes up). o: { pts, k, pad, s, say }
function polyPic(o) {
  const k = o.k || 20, pad = o.pad == null ? 8 : o.pad, xs = o.pts.map(p => p[0]), ys = o.pts.map(p => p[1]);
  const x0 = Math.min(...xs), y1 = Math.max(...ys), W = pad * 2 + (Math.max(...xs) - x0) * k, H = pad * 2 + (y1 - Math.min(...ys)) * k;
  return '<div class="sf-pic" style="' + picW(W, o.s) + '"><svg class="sf-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A polygon') + '">' +
    '<polygon class="sf-shape known" points="' + o.pts.map(p => n1(pad + (p[0] - x0) * k) + ',' + n1(pad + (y1 - p[1]) * k)).join(' ') + '"/></svg></div>';
}

/* ---------- flowcharts ---------- */
// The questions a flowchart can ask. test(shape) answers the question for a shape, so a flowchart can be run.
// A shape is { sides: [a, b, c] } or { angs: [A, B, C] } for a triangle, { pts: four corners } for a
// quadrilateral (answered through props), or { n: sides, regular, concave } for any other polygon.
const same = a => a.every(v => v === a[0]);
const QS = {
  all3: { text: 'Are all three sides equal?', test: s => same(s.sides) },
  two: { text: 'Are two sides equal?', test: s => new Set(s.sides).size < 3 },
  rightA: { text: 'Is one angle a right angle?', test: s => s.angs.includes(90) },
  obtuse: { text: 'Is one angle bigger than 90°?', test: s => Math.max(...s.angs) > 90 },
  twoAcute: { text: 'Are at least two angles smaller than 90°?', test: s => s.angs.filter(a => a < 90).length >= 2 },
  twoEqA: { text: 'Are two angles equal?', test: s => new Set(s.angs).size < 3 },
  par2: { text: 'Two pairs of parallel sides?', test: s => props(s.pts).nPar === 2 },
  right4: { text: 'Does it have four right angles?', test: s => props(s.pts).nRight === 4 },
  eq4: { text: 'Are all four sides equal?', test: s => props(s.pts).allEq },
  sq: { text: 'Four equal sides and four right angles?', test: s => props(s.pts).square },
  six: { text: 'Does it have six sides?', test: s => s.n === 6 },
  regular: { text: 'Are all sides and angles equal?', test: s => !!s.regular },
  concave: { text: 'Does any corner point inwards?', test: s => !!s.concave }
};
// A flowchart is data: { start: id, nodes: { id: node } }. A node is
//   a question { q: a key of QS, yes: id, no: id, down: 'yes' or 'no' (the arrow drawn downwards; the other goes right) },
//   an empty question box { blank: true, yes, no, down } that takes a chip { q, end } from the card,
//   an end box { end: 'its label' }, an empty end box { blankEnd: true } that takes a chip { label },
//   or an end box that belongs to a chip: { endOf: id } shows the `end` of the chip placed in question box `id`.
// fills: { id: chip } says which chip the student has put in each empty box.
const nodeQ = (chart, id, fills) => { const n = chart.nodes[id]; return n.blank ? (fills && fills[id] ? fills[id].q : null) : n.q; };
function endLabel(chart, id, fills) {
  const n = chart.nodes[id];
  if (n.blankEnd) return fills && fills[id] ? fills[id].label : null;
  if (n.endOf) return fills && fills[n.endOf] ? fills[n.endOf].end : null;
  return n.end;
}
// runFlow(chart, shape, fills): sends a shape through the flowchart by answering each question for it.
// Returns { end: the id of the end box it reaches (null if it meets an empty question box), label: that box's
// label, path: [[question id, 'yes' or 'no'], ...] }. Every check in this lesson runs the chart this way.
function runFlow(chart, shape, fills) {
  let id = chart.start;
  const path = [];
  while (chart.nodes[id].yes) {
    const q = nodeQ(chart, id, fills);
    if (!q) return { end: null, label: null, path };
    const ans = QS[q].test(shape) ? 'yes' : 'no';
    path.push([id, ans]);
    id = chart.nodes[id][ans];
  }
  return { end: id, label: endLabel(chart, id, fills), path };
}
// The first test shape that does not reach the end box with its own name: { shape, label }, or null.
function flowFail(chart, fills, shapes) {
  for (const s of shapes) { const r = runFlow(chart, s, fills); if (r.label !== s.name) return { shape: s, label: r.label }; }
  return null;
}
const cap1 = w => w[0].toUpperCase() + w.slice(1);
// The chart as HTML. st: { fills, path: [[id, answer]] drawn in blue, cur: the box the shape is at,
//   mode: 'fill' (empty boxes are buttons), 'pick' (end boxes are buttons), sel: the empty box chosen,
//   picked: the end box chosen, small: true for a Why? panel }
function flowHTML(chart, st) {
  st = st || {};
  const fills = st.fills || {}, edges = new Set((st.path || []).map(p => p[0] + ':' + p[1])), seen = new Set((st.path || []).map(p => p[0]));
  (st.path || []).forEach(p => seen.add(chart.nodes[p[0]][p[1]]));
  const cls = id => (seen.has(id) ? ' on' : '') + (st.cur === id ? ' cur' : '');
  function node(id) {
    const n = chart.nodes[id];
    if (!n.yes) {
      const label = endLabel(chart, id, fills);
      if (n.blankEnd && st.mode === 'fill') return '<button type="button" class="sf-e sf-blank' + (label ? ' sf-filled' : '') + (st.sel === id ? ' sel' : '') + '" data-b="' + id + '" aria-label="' + (label ? 'End box: ' + label + '. Tap to empty it' : 'Empty end box') + '">' + (label || '?') + '</button>';
      if (st.mode === 'pick') return '<button type="button" class="sf-e sf-pick" data-e="' + id + '" aria-pressed="' + (st.picked === id) + '">' + label + '</button>';
      return '<div class="sf-e' + cls(id) + (label ? '' : ' sf-wait') + (n.blankEnd || n.endOf ? ' sf-mine' : '') + '">' + (label || '?') + '</div>';
    }
    const q = nodeQ(chart, id, fills), text = q ? QS[q].text : '?', side = n.down === 'yes' ? 'no' : 'yes';
    const box = n.blank && st.mode === 'fill'
      ? '<button type="button" class="sf-q sf-blank' + (q ? ' sf-filled' : '') + (st.sel === id ? ' sel' : '') + '" data-b="' + id + '" aria-label="' + (q ? 'Question box: ' + text + ' Tap to empty it' : 'Empty question box') + '"><span>' + text + '</span></button>'
      : '<div class="sf-q' + cls(id) + (n.blank ? ' sf-mine' : '') + '"><span>' + text + '</span></div>';
    const leaf = !chart.nodes[n[side]].yes;   // an end box sits straight after its arrow; a question starts a second column
    return '<div class="sf-node"><div class="sf-top">' + box + '<span class="sf-h' + (leaf ? ' sf-short' : '') + (edges.has(id + ':' + side) ? ' on' : '') + '"><em>' + cap1(side) + '</em></span>' + (leaf ? node(n[side]) : '') + '</div>' +
      (leaf ? '' : '<div class="sf-side">' + node(n[side]) + '</div>') + '<div class="sf-v' + (edges.has(id + ':' + n.down) ? ' on' : '') + '"><em>' + cap1(n.down) + '</em></div><div class="sf-down">' + node(n[n.down]) + '</div></div>';
  }
  const started = st.cur != null || (st.path || []).length > 0;
  return '<div class="sf-flow' + (st.small ? ' sf-small' : '') + '" role="group" aria-label="' + (chart.say || 'A flowchart') + '"><div class="sf-start' + (started ? ' on' : '') + '">Start</div><div class="sf-v sf-v0' + (started ? ' on' : '') + '"></div>' + node(chart.start) + '</div>';
}
const flowPic = (chart, st) => '<div class="sf-scroll">' + flowHTML(chart, st) + '</div>';
// makeFlow(host, chart, ctx, o): a flowchart on a card, drawn from its data. Question boxes have pointed ends, with
// a Yes arrow and a No arrow; end boxes are rounded. On a phone the chart scrolls sideways inside its frame, and
// every box is at least 44 px high.
// o: { mode, ctl: where the buttons or chips go (default: under the chart), hints: { id: feedback } }
//   mode 'trace': o.shape sits at Start, and the student taps Yes or No at each question until it reaches an end
//     box (Back takes one step back). wrongStep() gives the first question answered wrongly for the shape.
//   mode 'fill': the chart has empty boxes and o.chips: [{ text, q, end } or { text, label }] are the chips. Tap an
//     empty box to choose it, then a chip to put it there; tap a filled box to empty it. With every question box
//     empty and end boxes that belong to the chips (endOf), this is the order mode: the student sets the order
//     of the questions. fail(shapes) runs the student's chart and returns the first shape that ends in the wrong box.
//   mode 'pick': the end boxes are buttons and one can be chosen. picked() gives its id.
//   mode 'still': nothing to tap.
// Also: show(chart2, st) redraws with another chart, lock(), solve(answer).
function makeFlow(host, chart, ctx, o) {
  o = o || {};
  const wrap = h('<div class="sf-scroll"></div>'), ctlHost = o.ctl || host;
  let path = [], cur = chart.start, fills = {}, sel = null, picked = null, locked = false, shown = null, ask = null, tray = null;
  const blanks = [];
  (function walk(id) { const n = chart.nodes[id]; if (n.blank || n.blankEnd) blanks.push(id); if (n.yes) { const side = n.down === 'yes' ? 'no' : 'yes'; walk(n[side]); walk(n[n.down]); } })(chart.start);
  // empty boxes in reading order: question boxes from the top, then end boxes
  blanks.sort((a, b) => (chart.nodes[a].blankEnd ? 1 : 0) - (chart.nodes[b].blankEnd ? 1 : 0));
  const nextEmpty = () => blanks.find(id => !fills[id]) || null;
  if (o.mode === 'fill') sel = nextEmpty();
  const atEnd = () => !chart.nodes[cur].yes;
  function draw() {
    if (shown) { wrap.innerHTML = flowHTML(shown.chart, shown.st); return; }
    wrap.innerHTML = flowHTML(chart, o.mode === 'trace' ? { path, cur } : o.mode === 'fill' ? { fills, mode: locked ? null : 'fill', sel } : o.mode === 'pick' ? { mode: locked ? null : 'pick', picked } : (o.st || {}));
    if (ask) {
      const q = atEnd() ? null : QS[chart.nodes[cur].q].text;
      $('.sf-now', ask).innerHTML = q ? 'The shape is at: <b>' + q + '</b>' : 'The shape has reached the end box <b>' + endLabel(chart, cur) + '</b>.';
      ask.querySelectorAll('[data-a]').forEach(b => { b.disabled = locked || atEnd(); });
      $('[data-back]', ask).disabled = locked || !path.length;
      $('.sf-btns', ask).hidden = locked;
    }
    if (tray) tray.querySelectorAll('button').forEach((b, i) => { const used = Object.values(fills).includes(o.chips[i]); b.disabled = locked || used; b.classList.toggle('used', used); });
    const c = wrap.querySelector('.cur, .sel'); if (c && c.scrollIntoView && wrap.scrollWidth > wrap.clientWidth) wrap.scrollLeft = Math.max(0, c.offsetLeft - 20);
  }
  host.append(wrap);
  if (o.mode === 'trace') {
    ask = h('<div class="sf-ask"><p class="sf-now" aria-live="polite"></p><div class="sf-btns"><button type="button" class="sf-b" data-a="yes">Yes</button><button type="button" class="sf-b" data-a="no">No</button><button type="button" class="sf-b sf-back" data-back="1">Back</button></div></div>');
    ask.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || locked || b.disabled) return;
      if (b.dataset.back) { const last = path.pop(); cur = last[0]; }
      else { path.push([cur, b.dataset.a]); cur = chart.nodes[cur][b.dataset.a]; }
      draw(); ctx.touch(atEnd());
    });
    ctlHost.append(ask);
  }
  if (o.mode === 'fill') {
    tray = h('<div class="sf-tray" role="group" aria-label="Chips to place">' + o.chips.map((c, i) => '<button type="button" class="sf-chip" data-i="' + i + '">' + c.text + '</button>').join('') + '</div>');
    tray.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || locked || b.disabled) return;
      if (!sel) sel = nextEmpty();
      if (!sel) return;
      fills[sel] = o.chips[+b.dataset.i]; sel = nextEmpty();
      draw(); ctx.touch(blanks.every(id => fills[id]));
    });
    ctlHost.append(tray);
    wrap.addEventListener('click', e => {
      const b = e.target.closest('[data-b]');
      if (!b || locked) return;
      const id = b.dataset.b;
      if (fills[id]) delete fills[id];
      sel = id; draw(); ctx.touch(false);
      const again = wrap.querySelector('[data-b="' + id + '"]'); if (again) again.focus({ preventScroll: true });
    });
  }
  if (o.mode === 'pick') wrap.addEventListener('click', e => {
    const b = e.target.closest('[data-e]');
    if (!b || locked) return;
    picked = b.dataset.e; draw(); ctx.touch(true);
    const again = wrap.querySelector('[data-e="' + picked + '"]'); if (again) again.focus({ preventScroll: true });
  });
  draw();
  return {
    wrap,
    end: () => atEnd() ? cur : null,
    path: () => path.slice(),
    // the first question the student answered differently from the shape: { id, said }, or null
    wrongStep() { const truth = runFlow(chart, o.shape).path; for (let i = 0; i < path.length; i++) if (!truth[i] || truth[i][0] !== path[i][0] || truth[i][1] !== path[i][1]) return { id: path[i][0], said: path[i][1] }; return null; },
    fills: () => Object.assign({}, fills),
    fail: shapes => flowFail(chart, fills, shapes),
    picked: () => picked,
    mark(c) { wrap.classList.remove('bad', 'good'); if (c) wrap.classList.add(c); },
    show(chart2, st) { shown = chart2 ? { chart: chart2, st: st || {} } : null; draw(); },
    lock() { locked = true; sel = null; draw(); },
    // trace: the true path of the shape; fill: answer = { id: index of its chip }; pick: answer = the end box
    solve(answer) {
      if (o.mode === 'trace') { const r = runFlow(chart, o.shape); path = r.path; cur = r.end; }
      if (o.mode === 'fill') { fills = {}; Object.keys(answer).forEach(id => { fills[id] = o.chips[answer[id]]; }); sel = null; }
      if (o.mode === 'pick') picked = answer;
      draw();
    }
  };
}

/* ---------- the flowcharts ---------- */
const TRI = { say: 'A flowchart for triangles. First question: are all three sides equal? Yes leads to the end box equilateral. No leads to the second question: are two sides equal? Yes leads to isosceles and no leads to scalene', start: 'a', nodes: {
  a: { q: 'all3', yes: 'e1', no: 'b', down: 'no' }, b: { q: 'two', yes: 'e2', no: 'e3', down: 'no' },
  e1: { end: 'equilateral' }, e2: { end: 'isosceles' }, e3: { end: 'scalene' } } };
const BAD = { say: 'A flowchart for triangles. First question: are two sides equal? Yes leads to the end box isosceles. No leads to the second question: are all three sides equal? Yes leads to equilateral and no leads to scalene', start: 'a', nodes: {
  a: { q: 'two', yes: 'e2', no: 'b', down: 'no' }, b: { q: 'all3', yes: 'e1', no: 'e3', down: 'no' },
  e1: { end: 'equilateral' }, e2: { end: 'isosceles' }, e3: { end: 'scalene' } } };
const ANG = { say: 'A flowchart for triangles. First question: is one angle a right angle? Yes leads to the end box right-angled. No leads to an empty question box. From it, yes leads to obtuse-angled and no leads to acute-angled', start: 'a', nodes: {
  a: { q: 'rightA', yes: 'e1', no: 'b', down: 'no' }, b: { blank: true, yes: 'e2', no: 'e3', down: 'no' },
  e1: { end: 'right-angled' }, e2: { end: 'obtuse-angled' }, e3: { end: 'acute-angled' } } };
const ANG_ENDS = { say: 'A flowchart for triangles. First question: is one angle a right angle? Yes leads to an empty end box. No leads to the second question: is one angle bigger than 90 degrees? Yes leads to an empty end box and no leads to another empty end box', start: 'a', nodes: {
  a: { q: 'rightA', yes: 'e1', no: 'b', down: 'no' }, b: { q: 'obtuse', yes: 'e2', no: 'e3', down: 'no' },
  e1: { blankEnd: true }, e2: { blankEnd: true }, e3: { blankEnd: true } } };
const ANG_DONE = { say: 'The finished flowchart: is one angle a right angle, then is one angle bigger than 90 degrees', start: 'a', nodes: {
  a: { q: 'rightA', yes: 'e1', no: 'b', down: 'no' }, b: { q: 'obtuse', yes: 'e2', no: 'e3', down: 'no' },
  e1: { end: 'right-angled' }, e2: { end: 'obtuse-angled' }, e3: { end: 'acute-angled' } } };
const QUAD = { say: 'A flowchart for quadrilaterals. The first question box is empty: no leads to the end box not a parallelogram, and yes leads to a second empty question box. From the second box, yes leads to the question are all four sides equal, where yes ends at square and no at rectangle. No leads to the same question again, where yes ends at rhombus and no at other parallelogram', start: 'a', nodes: {
  a: { blank: true, yes: 'b', no: 'e0', down: 'yes' }, b: { blank: true, yes: 'c', no: 'd', down: 'yes' },
  c: { q: 'eq4', yes: 'e1', no: 'e2', down: 'yes' }, d: { q: 'eq4', yes: 'e3', no: 'e4', down: 'yes' },
  e0: { end: 'not a parallelogram' }, e1: { end: 'square' }, e2: { end: 'rectangle' }, e3: { end: 'rhombus' }, e4: { end: 'other parallelogram' } } };
const TWOQ = { say: 'A flowchart with two questions. Does it have four right angles? Yes leads to: are all four sides equal, where yes ends at square and no at rectangle. No leads to the same question, where yes ends at rhombus and no at other parallelogram', start: 'b', nodes: {
  b: { q: 'right4', yes: 'c', no: 'd', down: 'yes' },
  c: { q: 'eq4', yes: 'e1', no: 'e2', down: 'yes' }, d: { q: 'eq4', yes: 'e3', no: 'e4', down: 'yes' },
  e1: { end: 'square' }, e2: { end: 'rectangle' }, e3: { end: 'rhombus' }, e4: { end: 'other parallelogram' } } };
const HEX = { say: 'A flowchart for polygons. First question: does it have six sides? No leads to the end box not a hexagon. Yes leads to: are all sides and angles equal? Yes leads to regular hexagon. No leads to: does any corner point inwards? Yes leads to irregular concave hexagon and no to irregular convex hexagon', start: 'a', nodes: {
  a: { q: 'six', yes: 'b', no: 'e0', down: 'yes' }, b: { q: 'regular', yes: 'e1', no: 'c', down: 'no' }, c: { q: 'concave', yes: 'e2', no: 'e3', down: 'no' },
  e0: { end: 'not a hexagon' }, e1: { end: 'regular hexagon' }, e2: { end: 'irregular concave hexagon' }, e3: { end: 'irregular convex hexagon' } } };
const MISS = { say: 'A flowchart for quadrilaterals. First question: two pairs of parallel sides? No leads to the end box not a parallelogram. Yes leads to: does it have four right angles? Yes leads to the end box rectangle and no leads to other parallelogram', start: 'a', nodes: {
  a: { q: 'par2', yes: 'b', no: 'e0', down: 'yes' }, b: { q: 'right4', yes: 'e1', no: 'e2', down: 'no' },
  e0: { end: 'not a parallelogram' }, e1: { end: 'rectangle' }, e2: { end: 'other parallelogram' } } };
const FIXED = { say: 'The flowchart with a third question. After yes to four right angles it asks: are all four sides equal? Yes ends at square and no at rectangle', start: 'a', nodes: {
  a: { q: 'par2', yes: 'b', no: 'e0', down: 'yes' }, b: { q: 'right4', yes: 'c', no: 'e2', down: 'no' }, c: { q: 'eq4', yes: 'e3', no: 'e1', down: 'no' },
  e0: { end: 'not a parallelogram' }, e1: { end: 'rectangle' }, e2: { end: 'other parallelogram' }, e3: { end: 'square' } } };
const ORD = { say: 'A flowchart with three empty question boxes, one under another. Yes at each question leads to an end box that comes with the question. No at the last question leads to the end box other parallelogram', start: 'a', nodes: {
  a: { blank: true, yes: 'ea', no: 'b', down: 'no' }, b: { blank: true, yes: 'eb', no: 'c', down: 'no' }, c: { blank: true, yes: 'ec', no: 'e4', down: 'no' },
  ea: { endOf: 'a' }, eb: { endOf: 'b' }, ec: { endOf: 'c' }, e4: { end: 'other parallelogram' } } };

/* ---------- the shapes ---------- */
const cm = a => a.map(v => v + ' cm');
const T1 = { sides: [7, 4, 7], rot: 62, k: 15, labs: cm([7, 4, 7]), pad: 34, say: 'A leaning triangle with sides of 7 centimetres, 4 centimetres and 7 centimetres' };
const T2 = { sides: [5, 5, 5], rot: 25, k: 19, labs: cm([5, 5, 5]), pad: 34, say: 'A tilted triangle with three sides of 5 centimetres' };
const T3A = { sides: [8, 5, 8], rot: 0, k: 9, labs: cm([8, 5, 8]), pad: 26, say: 'Triangle A, lying on one side, with sides of 8 centimetres, 5 centimetres and 8 centimetres' };
const T3B = { sides: [7, 6, 5], rot: 0, k: 10, labs: cm([7, 6, 5]), pad: 26, say: 'Triangle B, standing on a level side, with sides of 7 centimetres, 6 centimetres and 5 centimetres' };
const T3C = { sides: [6, 6, 6], rot: 20, k: 10, labs: cm([6, 6, 6]), pad: 26, say: 'Triangle C, tilted, with three sides of 6 centimetres' };
const T7 = { sides: [9, 9, 9], rot: 15, k: 11, labs: cm([9, 9, 9]), pad: 34, say: 'A tilted triangle with three sides of 9 centimetres' };
const angTri = (a, b, c, name) => ({ angs: [a, b, c], name, say: 'a triangle whose angles are ' + a + '°, ' + b + '° and ' + c + '°' });
const TEST5 = [angTri(90, 50, 40, 'right-angled'), angTri(70, 60, 50, 'acute-angled'), angTri(110, 40, 30, 'obtuse-angled'), angTri(80, 50, 50, 'acute-angled'), angTri(100, 40, 40, 'obtuse-angled')];
const TEST6 = [angTri(90, 60, 30, 'right-angled'), angTri(120, 35, 25, 'obtuse-angled'), angTri(80, 60, 40, 'acute-angled')];
const SQ = { pts: [[0, 0], [3, 0], [3, 3], [0, 3]], name: 'square', say: 'a square' };
const RECT = { pts: [[0, 0], [4, 0], [4, 2], [0, 2]], name: 'rectangle', say: 'a rectangle 4 units long and 2 units wide' };
const RHOM = { pts: [[0, 0], [5, 0], [8, 4], [3, 4]], name: 'rhombus', say: 'a rhombus with no right angles' };
const PARA = { pts: [[0, 0], [4, 0], [5, 2], [1, 2]], name: 'other parallelogram', say: 'a parallelogram with no right angles, whose sides are not all equal' };
const KITE = { pts: [[2, 0], [4, 3], [2, 4], [0, 3]], name: 'not a parallelogram', say: 'a kite' };
const qp = (shape, k, cap, more2) => quadPic(Object.assign({ pts: shape.pts, k, pad: 8, say: cap1(shape.say) + '. Matching tick marks show its equal sides' }, more2 || {}), cap);
const NOARW = { show: { arrows: false } };
const LSHAPE = { n: 6, regular: false, concave: true, pts: [[0, 0], [4, 0], [4, 2], [2, 2], [2, 4], [0, 4]], k: 24, say: 'A polygon shaped like the letter L, with two long sides and several short ones' };
const stageRow = (stage, html) => { const box = h('<div class="sf-stage">' + html + '</div>'); stage.append(box); return box; };

/* ---------- cards ---------- */
// A trace card, or part 1 of a two-part card. q: { chart, shape, pic: HTML, hints: { id: { yes, no } }, win, recap }
const trace = q => (stage, ctl, ctx) => {
  const box = stageRow(stage, q.pic);
  const fl = makeFlow(box, q.chart, ctx, { mode: 'trace', shape: q.shape, ctl });
  return Object.assign({
    fl, box,
    check() {
      const w = fl.wrongStep();
      if (!w) return true;
      fl.mark('bad');
      return (q.hints[w.id] && q.hints[w.id][w.said]) || 'Look again at the question “' + QS[q.chart.nodes[w.id].q].text + '” Check the shape before you answer.';
    },
    win: () => q.win,
    won() { fl.mark('good'); fl.lock(); },
    solve() { fl.solve(); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A single-choice card, or one part of a two-part card.
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : (p1 ? null : (stage.hidden = true, null));
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('sf-three');
  return {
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
  };
};
// A card where the student fills empty boxes. q: { chart, chips, tests, answer, fb(fail), win, side: true puts
// the chips beside the chart }
const fill = q => (stage, ctl, ctx) => {
  const box = q.side ? stageRow(stage, '') : stage;
  const fl = makeFlow(box, q.chart, ctx, { mode: 'fill', chips: q.chips, ctl: q.side ? box : ctl });
  return {
    fl,
    check() {
      const f = fl.fail(q.tests);
      if (!f) return true;
      fl.mark('bad');
      return q.fb(f, fl.fills());
    },
    win: () => q.win,
    won() { fl.mark('good'); fl.lock(); },
    solve() { fl.solve(q.answer); }
  };
};
const tested = f => 'Test your flowchart with ' + f.shape.say + '. It ends at “' + f.label + '”.';

const cards = [

/* 1 */ {
  prompt: 'Answer each question to send this triangle through the flowchart. Where does it end?',
  sub: 'Quizzes, help lines and sorting machines work this way: one yes-or-no question at a time. Tap Yes or No.',
  why: () => whyBox(flowPic(TRI, { path: [['a', 'no'], ['b', 'yes']], small: true }), 17, [
    'Its sides are 7 cm, 4 cm and 7 cm. They are not all equal, so the answer to the first question is No, and the triangle moves down.',
    'Two of its sides are equal, so the answer to the second question is Yes. That arrow leads to the end box “isosceles”.'
  ]),
  build: trace({
    chart: TRI, shape: { sides: [7, 4, 7] }, pic: triPic(T1),
    hints: { a: { yes: 'Look again at the first question. Read the three lengths on the triangle: are all three the same?' },
      b: { no: 'Look again at the second question. Read the three lengths on the triangle: are any two of them the same?' } },
    win: 'No, then Yes: the triangle follows the arrows to the end box “isosceles”.'
  })
},

/* 2 */ {
  prompt: 'The last triangle ended at “isosceles”. Send this triangle through the same flowchart.',
  why: () => whyBox(flowPic(TRI, { path: [['a', 'yes']], small: true }), 17, [
    'All three sides are 5 cm, so the answer to the first question is Yes. That arrow leads straight to the end box “equilateral”.',
    'The triangle never meets the second question. A shape only answers the questions on its own path.'
  ]),
  build: trace({
    chart: TRI, shape: { sides: [5, 5, 5] }, pic: triPic(T2),
    hints: { a: { no: 'Look again at the first question. Read the three lengths on the triangle: is any one of them different from the others?' } },
    win: 'Yes at the first question, so it goes straight to “equilateral” and never meets the second question.'
  })
},

/* 3 */ {
  prompt: 'Which triangle ends at “scalene” in this flowchart?',
  why: () => whyBox(flowPic(TRI, { path: [['a', 'no'], ['b', 'no']], small: true }), 17, [
    'Triangle B has sides of 7 cm, 6 cm and 5 cm. They are not all equal (No), and no two are equal (No again), so it ends at “scalene”.',
    'Triangle A (8 cm, 5 cm, 8 cm) answers No, then Yes, and ends at “isosceles”. Triangle C (6 cm each) answers Yes at once and ends at “equilateral”.'
  ]),
  build(stage, ctl, ctx) {
    const box = stageRow(stage, '<div class="sf-tris sf-col">' + triPic(T3A, 'A') + triPic(T3B, 'B') + triPic(T3C, 'C') + '</div>');
    const fl = makeFlow(box, TRI, ctx, { mode: 'still' });
    const ch = makeChoices(ctl, ['Triangle A', 'Triangle B', 'Triangle C'], ctx);
    ch.wrap.classList.add('sf-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Send triangle A through the flowchart. Its sides are 8 cm, 5 cm and 8 cm: what does it answer at the second question?';
        return 'Send triangle C through the flowchart. Its sides are all 6 cm: what does it answer at the first question?';
      },
      win: () => 'Triangle B answers No twice, because 7 cm, 6 cm and 5 cm are all different, so it ends at “scalene”.',
      won() { ch.mark(1, 'good'); ch.lock(); fl.show(TRI, { path: [['a', 'no'], ['b', 'no']] }); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>flowchart</b> asks one yes-or-no question at a time. Each answer sends the shape along one arrow until it reaches an <b>end box</b>.',
  sub: 'Question boxes have pointed ends and two arrows leaving them, Yes and No. End boxes are rounded and have no arrows leaving them.',
  show(stage) { stage.append(h(flowPic(TRI, { path: [['a', 'no'], ['b', 'yes']] }))); }
},

/* 5 */ {
  prompt: 'This flowchart sorts triangles by their angles, but one question is missing. Choose the question that makes it work.',
  sub: 'Tap a question to put it in the empty box. Tap the box to take it out again.',
  why: () => whyBox(flowPic(ANG_DONE, { small: true }), 18, [
    'Triangles that reach the second question have no right angle. “Is one angle bigger than 90°?” splits them: Yes for obtuse-angled, No for acute-angled.',
    'Every triangle has at least two angles smaller than 90°, so that question sends them all the same way. “Are two angles equal?” is about a different property.'
  ]),
  build: fill({
    chart: ANG, tests: TEST5, answer: { b: 1 }, side: true,
    chips: [{ text: QS.twoAcute.text, q: 'twoAcute' }, { text: QS.obtuse.text, q: 'obtuse' }, { text: QS.twoEqA.text, q: 'twoEqA' }],
    fb: (f, fills) => tested(f) + (fills.b.q === 'twoAcute' ? ' Try your question on some other triangles. Does any triangle answer No to it?' : ' Is that the right box for it? The missing question has to tell obtuse-angled triangles from acute-angled ones.'),
    win: '“Is one angle bigger than 90°?” splits the triangles that are left: Yes leads to obtuse-angled and No to acute-angled.'
  })
},

/* 6 */ {
  prompt: 'Now the questions are in place, and the three end boxes are empty. Label each end box.',
  sub: 'Tap a label to put it in the box that is marked. Tap a box to choose it or to empty it.',
  why: () => whyBox(flowPic(ANG_DONE, { small: true }), 18, [
    'Follow each arrow. Yes to “Is one angle a right angle?” can only lead to right-angled. Yes to “Is one angle bigger than 90°?” leads to obtuse-angled.',
    'A triangle that answers No to both has no right angle and no obtuse angle, so all three of its angles are acute: acute-angled.'
  ]),
  build: fill({
    chart: ANG_ENDS, tests: TEST6, answer: { e1: 1, e2: 2, e3: 0 }, side: true,
    chips: [{ text: 'acute-angled', label: 'acute-angled' }, { text: 'right-angled', label: 'right-angled' }, { text: 'obtuse-angled', label: 'obtuse-angled' }],
    fb: f => 'Test your flowchart with ' + f.shape.say + '. It ends in the box you labelled “' + f.label + '”. Follow its answers along the arrows to see which box it reaches.',
    win: 'Yes to a right angle leads to right-angled, Yes to an angle bigger than 90° leads to obtuse-angled, and No to both leaves acute-angled.'
  })
},

/* 7 */ {
  prompt: 'This flowchart asks the same two questions in the other order. Send this equilateral triangle through it. Where does it end?',
  why: () => whyBox(flowPic(BAD, { path: [['a', 'yes']], small: true }), 17, [
    'The triangle has sides of 9 cm, 9 cm and 9 cm. Take any two of them: they are equal. So the honest answer to “Are two sides equal?” is Yes.',
    'That arrow leads to “isosceles”. The triangle leaves the flowchart before the question about three equal sides is ever asked.'
  ]),
  build: trace({
    chart: BAD, shape: { sides: [9, 9, 9] }, pic: triPic(T7),
    hints: { a: { no: 'Look again at the first question. Choose any two sides of this triangle: are they equal? The question does not say “only two”.' } },
    win: 'It ends at “isosceles”, and it never reaches the question about three equal sides. The equilateral triangle has not reached its own end box.',
    recap: 'With the questions in this order, the equilateral triangle ended at “isosceles”.'
  }),
  then: {
    prompt: 'How should the flowchart be fixed?',
    why: () => whyBox(flowPic(TRI, { path: [['a', 'yes']], small: true }), 17, [
      'Ask “Are all three sides equal?” first. The equilateral triangles leave at once, to their own end box.',
      'Only then ask “Are two sides equal?”. Every triangle that is still in the flowchart and answers Yes has exactly two equal sides. The order of the questions matters.'
    ]),
    build: choice({
      draw: () => null,
      items: ['Remove the second question', 'Add a question about right angles', 'Ask about three equal sides first'], ans: 2,
      fb: ['With one question there are only two end boxes, and there are three kinds of triangle to sort. Which question let the equilateral triangle leave too early?',
        'Right angles are a different way of sorting triangles, and no equilateral triangle has one. The trouble here is where the equilateral triangle left the flowchart: which question let it out too early?'],
      win: 'Ask about three equal sides first. Then only triangles with exactly two equal sides can answer Yes to the second question.',
      done: (pic, p1) => { p1.fl.mark(null); p1.fl.show(TRI, { path: [['a', 'yes']] }); }
    })
  }
},

/* 8 */ {
  prompt: 'Two questions are missing from this flowchart for quadrilaterals. Put a question in each empty box.',
  why: () => whyBox(flowPic(QUAD, { fills: { a: { q: 'par2' }, b: { q: 'right4' } }, small: true }), 38, [
    'The first No arrow leads to “not a parallelogram”, so the first question must be about two pairs of parallel sides.',
    'After the second question, the Yes side ends at square or rectangle and the No side at rhombus or other parallelogram. Squares and rectangles share four right angles, so that is the second question.'
  ], true),
  build: fill({
    chart: QUAD, tests: [SQ, RECT, RHOM, PARA, KITE], answer: { a: 1, b: 0 },
    chips: [{ text: QS.right4.text, q: 'right4' }, { text: QS.par2.text, q: 'par2' }, { text: QS.eq4.text, q: 'eq4' }],
    fb: f => tested(f) + ' Follow it through your questions, one arrow at a time, to find the question that sends it the wrong way.',
    win: 'Parallel sides first, then right angles. Each of the five test shapes reached its own end box.'
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'A good flowchart sends every shape to <b>exactly one end box</b>, and each question <b>splits</b> the shapes that are still together.',
  sub: 'The order matters: a question asked too early can let a shape leave by the wrong arrow.',
  show(stage) { stage.append(h(flowPic(TWOQ))); }
},

/* 10 */ {
  prompt: 'A flowchart has to sort these four quadrilaterals. Which question would not help?',
  why: () => whyBox('<div class="sf-quads">' + qp(SQ, 22, '', NOARW) + qp(RECT, 22, '', NOARW) + qp(RHOM, 12, '', NOARW) + qp(PARA, 22, '', NOARW) + '</div>', 26, [
    'All four shapes have four sides, so all four answer Yes to “Does it have four sides?” and stay together. The question splits nothing.',
    '“Does it have four right angles?” splits them two and two (the square and the rectangle say Yes). So does “Are all its sides equal?” (the square and the rhombus say Yes).'
  ], true),
  build: choice({
    draw: stage => stageRow(stage, '<div class="sf-quads">' + qp(SQ, 27, '', NOARW) + qp(RECT, 27, '', NOARW) + qp(RHOM, 14, '', NOARW) + qp(PARA, 27, '', NOARW) + '</div>'),
    items: ['Does it have four right angles?', 'Does it have four sides?', 'Are all its sides equal?'], ans: 1, three: true,
    fb: ['Answer that question for each of the four shapes. Do they all give the same answer, or does it split them into two groups?',
      , 'Answer that question for each of the four shapes, using the tick marks. Do they all give the same answer, or does it split them into two groups?'],
    win: 'All four shapes answer Yes to “Does it have four sides?”, so they stay together. A useful question splits the shapes.'
  })
},

/* 11 */ {
  prompt: 'This flowchart picks out a regular polygon with six sides. Send this polygon through it. Where does it end?',
  sub: 'A polygon with a corner that points inwards is called concave. One with no such corner is convex.',
  why: () => whyBox(flowPic(HEX, { path: [['a', 'yes'], ['b', 'no'], ['c', 'yes']], small: true }), 22, [
    'Count right round the L-shape: it has six sides, so Yes. It has two long sides and four short ones, so its sides are not all equal: No.',
    'The corner inside the bend of the L points into the shape, so Yes: it is concave. It ends at “irregular concave hexagon”.'
  ]),
  build: trace({
    chart: HEX, shape: LSHAPE, pic: polyPic(LSHAPE),
    hints: { a: { no: 'Count the sides again, one at a time, going right round the shape. Count the short sides inside the bend as well.' },
      b: { yes: 'Look again at the second question. Compare the long sides with the short ones: are all the sides the same length?' },
      c: { no: 'Look again at the last question. Go round the corners one at a time. Is there one where the outline bends into the shape?' } },
    win: 'Yes, No, Yes: six sides, not all equal, one corner pointing inwards.'
  })
},

/* 12 */ {
  prompt: 'This flowchart should send the square and the rectangle to different end boxes, but both finish in the same one. Tap that end box: a question is missing there.',
  why: () => whyBox(flowPic(MISS, { path: [['a', 'yes'], ['b', 'yes']], small: true }), 19, [
    'Both shapes have two pairs of parallel sides (Yes) and four right angles (Yes), so both follow the same arrows to the end box “rectangle”.',
    'Two different shapes in one end box means the flowchart has not finished sorting. Another question is needed at that box.'
  ]),
  build(stage, ctl, ctx) {
    const box = stageRow(stage, '<div class="sf-tris sf-col">' + qp(SQ, 20, 'Square', NOARW) + qp(RECT, 20, 'Rectangle', NOARW) + '</div>');
    const fl = makeFlow(box, MISS, ctx, { mode: 'pick' });
    return {
      fl,
      check() {
        const e = fl.picked();
        if (e === 'e1') return true;
        fl.mark('bad');
        return 'Send the square through the flowchart, then the rectangle. Does either of them reach the box you tapped?';
      },
      win: () => 'Both shapes answer Yes, then Yes, and finish at “rectangle”. That is where another question is needed.',
      won() { fl.mark('good'); fl.lock(); fl.show(MISS, { path: [['a', 'yes'], ['b', 'yes']] }); },
      solve() { fl.solve('e1'); },
      recap: () => 'The square and the rectangle both finish at “rectangle”.'
    };
  },
  then: {
    prompt: 'Which question should be added there?',
    why: () => whyBox(flowPic(FIXED, { path: [['a', 'yes'], ['b', 'yes']], small: true }), 30, [
      'The square has four equal sides and this rectangle does not, so “Are all four sides equal?” sends them along different arrows.',
      'Both shapes have four sides and two pairs of parallel sides, so those questions would leave them together.'
    ], true),
    build: choice({
      draw: () => null,
      items: ['Are all four sides equal?', 'Does it have four sides?', 'Two pairs of parallel sides?'], ans: 0, three: true,
      fb: [, 'The square and the rectangle both answer Yes to that, so they would stay together. Which property does the square have that this rectangle does not?',
        'Both shapes have already answered Yes to that question at the top of the flowchart. Which property does the square have that this rectangle does not?'],
      win: '“Are all four sides equal?” The square answers Yes and the rectangle answers No, so now they reach different end boxes.',
      done: (pic, p1) => { p1.fl.show(FIXED, { path: [['a', 'yes'], ['b', 'yes']] }); }
    })
  }
},

/* 13 */ {
  prompt: 'A flowchart must send four different shapes to four different end boxes. If every shape answers the same number of yes-or-no questions, what is the smallest that number can be?',
  why: () => whyBox(flowPic(TWOQ, { small: true }), 38, [
    'One question has two answers, so it can split four shapes into two pairs. A second question splits each pair.',
    'Each shape answers two questions, and there are ' + mx('2 × 2 = 4') + ' end boxes. One question is too few, and four are more than are needed.'
  ], true),
  build: choice({
    items: ['1', '2', '4'], ans: 1, three: true,
    fb: ['One question has only two answers, so it leads to only two end boxes. How many end boxes are needed?',
      , 'A question does not have to pick out one shape at a time. A good question splits the shapes into two groups, and the next question can split each group again.'],
    win: 'Two. The first question splits the four shapes into two pairs, and the second splits each pair: 2 × 2 = 4 end boxes.'
  })
},

/* 14 */ {
  prompt: 'Put the three questions in an order that sends four shapes to four different end boxes.',
  sub: 'The shapes are a square, a rectangle, a rhombus and another parallelogram. Each question brings its own Yes box with it.',
  why: () => whyBox(flowPic(ORD, { fills: { a: { q: 'sq', end: 'square' }, b: { q: 'right4', end: 'rectangle' }, c: { q: 'eq4', end: 'rhombus' } }, small: true }), 19, [
    'A square answers Yes to all three questions, so it leaves at whichever comes first. The question about four equal sides and four right angles has to come first, so that the square leaves at its own box.',
    'After that, the other two questions can go in either order: the rectangle answers Yes only to four right angles, and the rhombus only to four equal sides.'
  ]),
  build: fill({
    chart: ORD, tests: [SQ, RECT, RHOM, PARA], answer: { a: 1, b: 0, c: 2 }, side: true,
    chips: [{ text: QS.right4.text, q: 'right4', end: 'rectangle' }, { text: QS.sq.text, q: 'sq', end: 'square' }, { text: QS.eq4.text, q: 'eq4', end: 'rhombus' }],
    fb: f => tested(f) + ' Another of the four shapes ends there too. Which question lets ' + f.shape.say.split(' ').slice(0, 2).join(' ') + ' leave too early?',
    win: 'The square is taken out first, so each of the four shapes reaches a different end box. The other two questions work in either order.'
  })
},

/* 15 */ {
  prompt: 'Three students talk about flowcharts. Agree or disagree with each one.',
  why: () => whyBox(flowPic(BAD, { path: [['a', 'yes']], small: true }), 17, [
    'Ava: order matters. In this flowchart “Are two sides equal?” comes first, and an equilateral triangle leaves at “isosceles”.',
    'Ben and Cam: a flowchart has finished sorting only when different shapes reach different end boxes, and every shape must reach exactly one.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“The questions in a flowchart can go in any order.”', agree: false,
        hint: 'Think of the flowchart that asked “Are two sides equal?” first. Where did the equilateral triangle end?', why: 'Asked too early, a question lets a shape leave by the wrong arrow: the equilateral triangle ended at “isosceles”.' },
      { who: who[1], say: '“A flowchart that leaves two different shapes in one end box needs another question.”', agree: true,
        hint: 'Think of the square and the rectangle that finished in the same box. What fixed that flowchart?', why: 'One more question at that box splits the two shapes.' },
      { who: who[2], say: '“Every shape that enters a flowchart should reach exactly one end box.”', agree: true,
        hint: 'At each question a shape answers Yes or No and follows one arrow. How many end boxes can it reach?', why: 'Each answer picks one arrow, so a shape follows one path to one end box.' }
    ], ctx);
    $('.claims', ctl).classList.add('sf-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are right. The order of the questions matters, and a flowchart is finished when every shape reaches one end box of its own.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Follow the flowchart'], [4, 'Build the flowchart'], [9, 'Design and debug']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A flowchart sorts shapes by asking about their properties, one question at a time.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap sf-recap">' +
    '<li><span>A flowchart sorts with yes-or-no questions, one at a time.</span></li>' +
    '<li><span>The order of the questions matters.</span></li>' +
    '<li><span>Each question should split the shapes that are still together.</span></li>' +
    '<li><span>Test a flowchart by running shapes through it.</span></li></ul>'));
}
