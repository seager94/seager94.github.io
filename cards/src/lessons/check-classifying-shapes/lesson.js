/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const more = (a, b) => Object.assign({}, a, b);
const RAD = Math.PI / 180;
const n1 = v => (+v).toFixed(1);
const BT = 'building-triangles', CT = 'classifying-triangles', CQ = 'classifying-quadrilaterals', SF = 'shape-flowcharts';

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

// Why? panels: the question's picture, width in rem, beside two short lines of working (stack: true puts a wide
// picture above the lines).
const whyBox = (pic, width, lines, stack) => '<div class="cs-wy' + (stack ? ' cs-stack' : '') + '"><div class="cs-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cs-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// One choice per row (from building-triangles). rows: [{ lab, ans, why: [feedback if option 0 was picked, if option 1 was, ...] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="cs-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="cs-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
    list,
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

// Match each name to one of the lettered pictures (from classifying-quadrilaterals).
// words: the names; letters: the options; want: the index of the right letter for each word.
function makeMatch(host, words, letters, want, ctx) {
  const pick = words.map(() => null);
  let locked = false;
  const wrap = h('<div class="cs-match"></div>');
  const rows = words.map((w, i) => {
    const row = h('<div class="cs-mr"><span class="cs-mw">' + w + '</span><div class="yn" role="group" aria-label="The picture for ' + w.toLowerCase() + '">' +
      letters.map(l => '<button type="button" aria-pressed="false">' + l + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    wrap.append(row);
    return { row, btns };
  });
  function paint(i) {
    rows[i].btns.forEach((b, k) => b.setAttribute('aria-pressed', pick[i] === k));
    rows[i].row.classList.remove('bad', 'good');
  }
  host.append(wrap);
  return {
    picks: () => pick.slice(),
    wrong: () => words.map((w, i) => pick[i] !== want[i] ? i : -1).filter(i => i >= 0),
    bad: i => rows[i].row.classList.add('bad'),
    lock() { locked = true; rows.forEach((r, i) => { paint(i); r.row.classList.add('good'); r.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { words.forEach((w, i) => { pick[i] = want[i]; paint(i); }); }
  };
}

/* ---------- drawing: labels and marks ---------- */
const picW = (W, s) => 'width:min(100%,' + (W / 16 * (s || 1)).toFixed(2) + 'rem);--w:' + W.toFixed(0);
const lab = (x, y, anchor, t, cls) => '<text class="cs-l' + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
// a label beside the line pq, at its middle, off pixels out on the side away from the point `away`
const beside = (p, q, away, label, off, cls) => {
  const x0 = (p[0] + q[0]) / 2, y0 = (p[1] + q[1]) / 2;
  let nx = -(q[1] - p[1]), ny = q[0] - p[0];
  const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
  if ((x0 - away[0]) * nx + (y0 - away[1]) * ny < 0) { nx = -nx; ny = -ny; }
  return lab(x0 + nx * off, y0 + ny * off + (ny > 0.5 ? 12 : ny < -0.5 ? -1 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label, cls);
};
// n tick marks across the line pq, centred a fraction t of the way along it (default: the middle)
function tickMarks(p, q, n, t) {
  if (t == null) t = 0.5;
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], mid = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  let s = '';
  for (let j = 0; j < n; j++) {
    const c = [mid[0] + u[0] * (j - (n - 1) / 2) * 5, mid[1] + u[1] * (j - (n - 1) / 2) * 5];
    s += '<line class="cs-tick" x1="' + n1(c[0] + u[1] * 6.5) + '" y1="' + n1(c[1] - u[0] * 6.5) + '" x2="' + n1(c[0] - u[1] * 6.5) + '" y2="' + n1(c[1] + u[0] * 6.5) + '"/>';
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
    s += '<path class="cs-arw" d="M' + n1(b[0] + u[1] * 5.5) + ' ' + n1(b[1] - u[0] * 5.5) + 'L' + n1(c[0]) + ' ' + n1(c[1]) + 'L' + n1(b[0] - u[1] * 5.5) + ' ' + n1(b[1] + u[0] * 5.5) + '"/>';
  }
  return s;
}
// The marks at one corner of a polygon: V is the corner, U and W its neighbours (pixels).
// m: { sq: true for a right-angle square, arc: the number of arcs (default 1), lab: '40°' or '?' (a ? is blue) }
function cornerMark(V, U, W, m) {
  const un = P => { const d = Math.hypot(P[0] - V[0], P[1] - V[1]) || 1; return [(P[0] - V[0]) / d, (P[1] - V[1]) / d]; };
  const u = un(U), w = un(W), th = Math.acos(Math.max(-1, Math.min(1, u[0] * w[0] + u[1] * w[1])));
  let s = '';
  if (m.sq) s += '<path class="cs-ra" d="M' + n1(V[0] + u[0] * 11) + ' ' + n1(V[1] + u[1] * 11) + 'L' + n1(V[0] + (u[0] + w[0]) * 11) + ' ' + n1(V[1] + (u[1] + w[1]) * 11) + 'L' + n1(V[0] + w[0] * 11) + ' ' + n1(V[1] + w[1] * 11) + '"/>';
  else for (let j = 0; j < (m.arc == null ? 1 : m.arc); j++) {
    const r = 15 + 4 * j;
    s += '<path class="cs-arc" d="M' + n1(V[0] + u[0] * r) + ' ' + n1(V[1] + u[1] * r) + 'A' + r + ' ' + r + ' 0 0 ' + (u[0] * w[1] - u[1] * w[0] > 0 ? 1 : 0) + ' ' + n1(V[0] + w[0] * r) + ' ' + n1(V[1] + w[1] * r) + '"/>';
  }
  if (m.lab) {
    let bx = u[0] + w[0], by = u[1] + w[1]; const bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
    const d = m.d || Math.max(32, 11 / Math.sin(th / 2) + 16);
    s += lab(V[0] + bx * d, V[1] + by * d + 5.5, 'middle', m.lab, m.lab[0] === '?' ? 'cs-lq' : '');
  }
  return s;
}

/* ---------- triangles, drawn to scale (after triSvg in classifying-triangles) ---------- */
// o: { sides: [a, b, c] in units (a joins corner 0 to corner 1, b joins 1 to 2 and c joins 2 to 0), or
//      angs: [A, B] the angles at corners 0 and 1 in degrees, with base: the length of side a,
//      rot: degrees the triangle is turned anticlockwise (0: side a is level, at the bottom),
//      k: pixels to a unit, labs: [l0, l1, l2] a label beside each side, ticks: [n0, n1, n2] tick marks on each side,
//      marks: [m0, m1, m2] one for each corner, as in cornerMark, pad: pixels around, s: scale on the page, say }
function triPts(o) {
  let a, b, c;
  if (o.sides) [a, b, c] = o.sides;
  else { const A = o.angs[0] * RAD, B = o.angs[1] * RAD, C = Math.PI - A - B; a = o.base; b = a * Math.sin(A) / Math.sin(C); c = a * Math.sin(B) / Math.sin(C); }
  const x = (a * a + c * c - b * b) / (2 * a), y = Math.sqrt(Math.max(0, c * c - x * x));
  const r = (o.rot || 0) * RAD, cs = Math.cos(r), sn = Math.sin(r);
  return [[0, 0], [a, 0], [x, y]].map(p => [p[0] * cs - p[1] * sn, p[0] * sn + p[1] * cs]);
}
function triGeo(o) {
  const p = triPts(o), k = o.k || 1, pad = o.pad == null ? 30 : o.pad;
  const x0 = Math.min(...p.map(q => q[0])), x1 = Math.max(...p.map(q => q[0])), y0 = Math.min(...p.map(q => q[1])), y1 = Math.max(...p.map(q => q[1]));
  return { W: pad * 2 + (x1 - x0) * k, H: pad * 2 + (y1 - y0) * k, px: p.map(q => [pad + (q[0] - x0) * k, pad + (y1 - q[1]) * k]) };
}
function triSvg(o) {
  const { W, H, px } = triGeo(o), labs = o.labs || [], ticks = o.ticks || [], marks = o.marks || [];
  let s = '<polygon class="cs-shape known" points="' + px.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  [0, 1, 2].forEach(i => {
    const p = px[i], q = px[(i + 1) % 3], r = px[(i + 2) % 3];
    if (marks[i]) s += cornerMark(p, q, r, marks[i]);
    if (ticks[i]) s += tickMarks(p, q, ticks[i]);
    if (labs[i]) s += beside(p, q, r, labs[i], ticks[i] ? 16 : 11);
  });
  return '<svg class="cs-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A triangle') + '">' + s + '</svg>';
}
const triPic = (o, cap) => '<div class="cs-pic" style="' + picW(triGeo(o).W, o.s) + '">' + triSvg(o) + (cap ? '<p class="cs-cap">' + cap + '</p>' : '') + '</div>';

/* ---------- quadrilaterals: their properties, worked out from the corners (from classifying-quadrilaterals) ---------- */
// props(points): the properties of the quadrilateral whose corners, in order round the shape, are four points
// with whole-number coordinates. Side i joins corner i to corner i + 1. The tests are exact (cross product for
// parallel, dot product for a right angle, squares of the lengths for equal sides).
// Returns { par, nPar, d2, allEq, adjEq, right, nRight, parallelogram, rectangle, rhombus, square, kite, onePair,
//   ticks: [tick marks for each side: sides with matching marks are equal; 0 for a side equal to no other],
//   arrows: [arrowheads for each side: sides with matching arrowheads are parallel; 0 for none],
//   fwd: [true when the arrowheads on side i point from corner i to corner i + 1] }
function props(pts) {
  const v = pts.map((p, i) => { const q = pts[(i + 1) % 4]; return [q[0] - p[0], q[1] - p[1]]; });
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const turn = v.map((a, i) => cross(a, v[(i + 1) % 4]));
  const d2 = v.map(a => dot(a, a));
  const par = [cross(v[0], v[2]) === 0, cross(v[1], v[3]) === 0], nPar = par.filter(Boolean).length;
  const way = Math.sign(pts.reduce((t, q, i) => t + cross(q, pts[(i + 1) % 4]), 0));
  const right = v.map((a, i) => dot(v[(i + 3) % 4], a) === 0 && Math.sign(turn[(i + 3) % 4]) === way), nRight = right.filter(Boolean).length;
  const allEq = d2.every(d => d === d2[0]);
  const adjEq = (d2[0] === d2[1] && d2[2] === d2[3]) || (d2[1] === d2[2] && d2[3] === d2[0]);
  const ticks = [0, 0, 0, 0];
  let mark = 0;
  d2.forEach((d, i) => {
    if (ticks[i] || d2.filter(e => e === d).length < 2) return;
    mark++;
    d2.forEach((e, j) => { if (e === d) ticks[j] = mark; });
  });
  const arrows = [0, 0, 0, 0], fwd = [true, true, true, true];
  let head = 0;
  [0, 1].forEach(i => {
    if (!par[i]) return;
    head++;
    arrows[i] = arrows[i + 2] = head;
    fwd[i + 2] = dot(v[i], v[i + 2]) > 0;
  });
  return { par, nPar, d2, allEq, adjEq, right, nRight, parallelogram: nPar === 2, rectangle: nRight === 4, rhombus: allEq, square: allEq && nRight === 4, kite: adjEq, onePair: nPar === 1, ticks, arrows, fwd };
}
// The marks of a quadrilateral, from its properties. px: the corners in pixels; pr: props() of its corners;
// show: { ticks: false, arrows: false, sq: false } leaves a kind of mark out.
function quadMarks(px, pr, show) {
  show = show || {};
  let s = '';
  if (show.sq !== false) pr.right.forEach((r, i) => { if (r) s += cornerMark(px[i], px[(i + 1) % 4], px[(i + 3) % 4], { sq: true }); });
  for (let i = 0; i < 4; i++) {
    const p = px[i], q = px[(i + 1) % 4], tk = show.ticks === false ? 0 : pr.ticks[i], ar = show.arrows === false ? 0 : pr.arrows[i];
    if (tk) s += tickMarks(p, q, tk, ar ? 0.3 : 0.5);
    if (ar) { const t = tk ? 0.68 : 0.5; s += pr.fwd[i] ? arrowMarks(p, q, ar, t) : arrowMarks(q, p, ar, 1 - t); }
  }
  return s;
}
// quadPic(o, cap): a quadrilateral drawn to scale from its corners, with its true marks.
// o: { pts: the four corners in order, whole numbers, in units (y goes up), rot: degrees turned anticlockwise,
//      k: pixels to a unit, pad, s: scale on the page, show: { ticks, arrows, sq }, say }
function quadGeo(o) {
  const r = (o.rot || 0) * RAD, cs = Math.cos(r), sn = Math.sin(r), k = o.k || 20, pad = o.pad == null ? 12 : o.pad;
  const p = o.pts.map(q => [q[0] * cs - q[1] * sn, q[0] * sn + q[1] * cs]);
  const x0 = Math.min(...p.map(q => q[0])), x1 = Math.max(...p.map(q => q[0])), y1 = Math.max(...p.map(q => q[1])), y0 = Math.min(...p.map(q => q[1]));
  return { W: pad * 2 + (x1 - x0) * k, H: pad * 2 + (y1 - y0) * k, px: p.map(q => [pad + (q[0] - x0) * k, pad + (y1 - q[1]) * k]) };
}
function quadSvg(o) {
  const { W, H, px } = quadGeo(o);
  return '<svg class="cs-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A quadrilateral') + '">' +
    '<polygon class="cs-shape known" points="' + px.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>' + quadMarks(px, props(o.pts), o.show) + '</svg>';
}
const quadPic = (o, cap) => '<div class="cs-pic" style="' + picW(quadGeo(o).W, o.s) + '">' + quadSvg(o) + (cap ? '<p class="cs-cap">' + cap + '</p>' : '') + '</div>';
const row = pics => '<div class="cs-row">' + pics.join('') + '</div>';

/* ---------- strips and hinged sides (from building-triangles) ---------- */
// A strip from p to q (pixels): a dark outline under a lighter face.
const stripLine = (p, q) => {
  const xy = 'x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"';
  return '<line class="cs-so" ' + xy + '/><line class="cs-si" ' + xy + '/>';
};
const pinDot = p => '<circle class="cs-pin" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="3.2"/>';
// flatPic(o): a long strip lying flat with two shorter strips hinged at its ends and lying along it, drawn to
// scale, each with its length. o: { a, b: the short strips, c: the long one, k: pixels to a unit, say }
// When a + b = c the free ends just touch; when a + b < c a dashed line shows the gap between them.
function flatPic(o) {
  const k = o.k, pad = [34, 30, 34, 30], lift = 15, W = pad[3] + o.c * k + pad[1], H = pad[0] + lift + pad[2];
  const A = [pad[3], pad[0] + lift], B = [pad[3] + o.c * k, pad[0] + lift], P = [A[0] + o.a * k, pad[0]], Q = [B[0] - o.b * k, pad[0]], A2 = [A[0], pad[0]], B2 = [B[0], pad[0]];
  let s = stripLine(A, B) + stripLine(A2, P) + stripLine(B2, Q);
  if (o.a + o.b < o.c) s += '<line class="cs-gap" x1="' + n1(P[0] + 8) + '" y1="' + n1(P[1]) + '" x2="' + n1(Q[0] - 8) + '" y2="' + n1(Q[1]) + '"/>';
  s += pinDot(A2) + pinDot(B2);
  s += lab((A[0] + B[0]) / 2, A[1] + 25, 'middle', o.c + ' cm') + lab((A2[0] + P[0]) / 2, pad[0] - 14, 'middle', o.a + ' cm') + lab((B2[0] + Q[0]) / 2, pad[0] - 14, 'middle', o.b + ' cm');
  return '<div class="cs-pic" style="' + picW(W, o.s) + '"><svg class="cs-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + o.say + '">' + s + '</svg></div>';
}
// The angle in degrees between sides a and c of a triangle whose third side is t.
const hingeAng = (a, c, t) => Math.acos((a * a + c * c - t * t) / (2 * a * c)) / RAD;
// hingePic(o): a side c lying flat with a side a hinged at its left end, ang degrees up from flat, and a dashed
// blue line for the third side, labelled q ('?' or its length). o: { a, c, ang, k, q, s, say }
function hingePic(o) {
  const al = o.ang * RAD, k = o.k, pad = [22, 40, 32, 34];
  const tip = [o.a * Math.cos(al), o.a * Math.sin(al)], x0 = Math.min(0, tip[0]);
  const W = pad[3] + (o.c - x0) * k + pad[1], H = pad[0] + tip[1] * k + pad[2];
  const px = p => [pad[3] + (p[0] - x0) * k, pad[0] + (tip[1] - p[1]) * k];
  const A = px([0, 0]), B = px([o.c, 0]), P = px(tip);
  const s = '<line class="cs-q" x1="' + n1(P[0]) + '" y1="' + n1(P[1]) + '" x2="' + n1(B[0]) + '" y2="' + n1(B[1]) + '"/>' + stripLine(A, B) + stripLine(A, P) + pinDot(A) +
    beside(A, B, P, o.c + ' cm', 15) + beside(A, P, B, o.a + ' cm', 15) + beside(P, B, A, o.q, 15, 'cs-lq');
  return '<div class="cs-pic" style="' + picW(W, o.s) + '"><svg class="cs-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + o.say + '">' + s + '</svg></div>';
}

/* ---------- flowcharts (from shape-flowcharts) ---------- */
// The questions a flowchart can ask. test(shape) answers the question for a triangle { sides: [a, b, c] }.
const QS = {
  all3: { text: 'Are all three sides equal?', test: s => s.sides.every(v => v === s.sides[0]) },
  two: { text: 'Are two sides equal?', test: s => new Set(s.sides).size < 3 }
};
// A flowchart is data: { start: id, nodes: { id: node } }. A node is a question
// { q: a key of QS, yes: id, no: id, down: 'yes' or 'no' (the arrow drawn downwards; the other goes right) }
// or an end box { end: 'its label' }.
// runFlow(chart, shape): sends a shape through the flowchart by answering each question for it.
// Returns { end: the id of the end box it reaches, label, path: [[question id, 'yes' or 'no'], ...] }.
function runFlow(chart, shape) {
  let id = chart.start;
  const path = [];
  while (chart.nodes[id].yes) {
    const ans = QS[chart.nodes[id].q].test(shape) ? 'yes' : 'no';
    path.push([id, ans]);
    id = chart.nodes[id][ans];
  }
  return { end: id, label: chart.nodes[id].end, path };
}
const cap1 = w => w[0].toUpperCase() + w.slice(1);
// The chart as HTML. st: { path: [[id, answer]] drawn in blue, cur: the box the shape is at, small: true for a Why? panel }
function flowHTML(chart, st) {
  st = st || {};
  const edges = new Set((st.path || []).map(p => p[0] + ':' + p[1])), seen = new Set((st.path || []).map(p => p[0]));
  (st.path || []).forEach(p => seen.add(chart.nodes[p[0]][p[1]]));
  const cls = id => (seen.has(id) ? ' on' : '') + (st.cur === id ? ' cur' : '');
  function node(id) {
    const n = chart.nodes[id];
    if (!n.yes) return '<div class="cs-e' + cls(id) + '">' + n.end + '</div>';
    const side = n.down === 'yes' ? 'no' : 'yes';
    const box = '<div class="cs-qb' + cls(id) + '"><span>' + QS[n.q].text + '</span></div>';
    const leaf = !chart.nodes[n[side]].yes;   // an end box sits straight after its arrow; a question starts a second column
    return '<div class="cs-node"><div class="cs-top">' + box + '<span class="cs-h' + (leaf ? ' cs-short' : '') + (edges.has(id + ':' + side) ? ' on' : '') + '"><em>' + cap1(side) + '</em></span>' + (leaf ? node(n[side]) : '') + '</div>' +
      (leaf ? '' : '<div class="cs-side">' + node(n[side]) + '</div>') + '<div class="cs-v' + (edges.has(id + ':' + n.down) ? ' on' : '') + '"><em>' + cap1(n.down) + '</em></div><div class="cs-down">' + node(n[n.down]) + '</div></div>';
  }
  const started = st.cur != null || (st.path || []).length > 0;
  return '<div class="cs-flow' + (st.small ? ' cs-small' : '') + '" role="group" aria-label="' + chart.say + '"><div class="cs-start' + (started ? ' on' : '') + '">Start</div><div class="cs-v cs-v0' + (started ? ' on' : '') + '"></div>' + node(chart.start) + '</div>';
}
const flowPic = (chart, st) => '<div class="cs-scroll">' + flowHTML(chart, st) + '</div>';
// makeFlow(host, chart, ctx, o): a flowchart on a card. On a phone the chart scrolls sideways inside its frame.
// o: { mode: 'trace' (o.shape sits at Start, and the student taps Yes or No at each question until it reaches an
//      end box; Back takes one step back) or 'still' (nothing to tap), ctl: where the buttons go }
// wrongStep() gives the first question answered wrongly for the shape. Also: show(st), mark(cls), lock(), solve().
function makeFlow(host, chart, ctx, o) {
  o = o || {};
  const wrap = h('<div class="cs-scroll"></div>');
  let path = [], cur = chart.start, locked = false, shown = null, ask = null;
  const atEnd = () => !chart.nodes[cur].yes;
  function draw() {
    wrap.innerHTML = flowHTML(chart, shown || (o.mode === 'trace' ? { path, cur } : {}));
    if (ask) {
      const q = atEnd() ? null : QS[chart.nodes[cur].q].text;
      $('.cs-now', ask).innerHTML = q ? 'The shape is at: <b>' + q + '</b>' : 'The shape has reached the end box <b>' + chart.nodes[cur].end + '</b>.';
      ask.querySelectorAll('[data-a]').forEach(b => { b.disabled = locked || atEnd(); });
      $('[data-back]', ask).disabled = locked || !path.length;
      $('.cs-btns', ask).hidden = locked;
    }
    const c = wrap.querySelector('.cur'); if (c && wrap.scrollWidth > wrap.clientWidth) wrap.scrollLeft = Math.max(0, c.offsetLeft - 20);
  }
  host.append(wrap);
  if (o.mode === 'trace') {
    ask = h('<div class="cs-ask"><p class="cs-now" aria-live="polite"></p><div class="cs-btns"><button type="button" class="cs-b" data-a="yes">Yes</button><button type="button" class="cs-b" data-a="no">No</button><button type="button" class="cs-b cs-back" data-back="1">Back</button></div></div>');
    ask.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || locked || b.disabled) return;
      if (b.dataset.back) { const last = path.pop(); cur = last[0]; }
      else { path.push([cur, b.dataset.a]); cur = chart.nodes[cur][b.dataset.a]; }
      draw(); ctx.touch(atEnd());
    });
    (o.ctl || host).append(ask);
  }
  draw();
  return {
    wrap,
    // the first question the student answered differently from the shape: { id, said }, or null
    wrongStep() { const truth = runFlow(chart, o.shape).path; for (let i = 0; i < path.length; i++) if (!truth[i] || truth[i][0] !== path[i][0] || truth[i][1] !== path[i][1]) return { id: path[i][0], said: path[i][1] }; return null; },
    mark(c) { wrap.classList.remove('bad', 'good'); if (c) wrap.classList.add(c); },
    show(st) { shown = st || null; draw(); },
    lock() { locked = true; draw(); },
    solve() { const r = runFlow(chart, o.shape); path = r.path; cur = r.end; draw(); }
  };
}
// the chart from the lesson, and the chart with its two questions the other way round
const TRI = { say: 'A flowchart for triangles. First question: are all three sides equal? Yes leads to the end box equilateral. No leads to the second question: are two sides equal? Yes leads to isosceles and no leads to scalene', start: 'a', nodes: {
  a: { q: 'all3', yes: 'e1', no: 'b', down: 'no' }, b: { q: 'two', yes: 'e2', no: 'e3', down: 'no' },
  e1: { end: 'equilateral' }, e2: { end: 'isosceles' }, e3: { end: 'scalene' } } };
const SWAP = { say: 'A flowchart for triangles. First question: are two sides equal? Yes leads to the end box isosceles. No leads to the second question: are all three sides equal? Yes leads to equilateral and no leads to scalene', start: 'a', nodes: {
  a: { q: 'two', yes: 'e2', no: 'b', down: 'no' }, b: { q: 'all3', yes: 'e1', no: 'e3', down: 'no' },
  e1: { end: 'equilateral' }, e2: { end: 'isosceles' }, e3: { end: 'scalene' } } };

/* ---------- the shapes ---------- */
const cm = a => a.map(v => v + ' cm');
const F1 = { a: 6, b: 9, c: 15, k: 15, say: 'A 15 centimetre strip lying flat, with a 6 centimetre strip and a 9 centimetre strip lying along it. Their free ends just touch' };
const T2 = { angs: [28, 62], base: 200, rot: 14, pad: 16, s: 1.1, marks: [{ lab: '28°' }, { lab: '62°' }, { lab: '?' }], say: 'A tilted triangle. Two of its angles are marked 28 degrees and 62 degrees, and the third is marked with a question mark' };
const T2B = more(T2, { marks: [{ lab: '28°' }, { lab: '62°' }, { sq: true }], say: 'The same triangle. Its angles are 28 degrees and 62 degrees, and a small square marks the third angle as a right angle' });
const Q3S = { pts: [[0, 0], [2, 1], [1, 3], [-1, 2]], k: 34, show: { arrows: false }, say: 'A tilted square: each side carries one tick mark and each corner has a small square in it' };
const Q3R = { pts: [[0, 0], [6, 0], [6, 4], [0, 4]], k: 23, show: { arrows: false }, say: 'A rectangle 6 units long and 4 units wide: a small square in each corner, one tick mark on each long side and two on each short side' };
const T4 = { sides: [11, 8, 6], rot: 152, k: 13, labs: cm([11, 8, 6]), pad: 34, say: 'A tilted triangle with sides of 11 centimetres, 8 centimetres and 6 centimetres' };
const T5 = { sides: [11, 6, 6], rot: 118, k: 17, ticks: [0, 1, 1], pad: 16, s: 1.1, say: 'A long, low triangle tipped up on one end. Its longest side has no tick mark, and each of the other two sides carries one tick mark' };
const H6 = { a: 6, c: 11, ang: 50, k: 20, q: '?', say: 'An 11 centimetre side lying flat, with a 6 centimetre side hinged at its left end. A dashed line marked with a question mark joins their free ends' };
const Q7A = { pts: [[0, 0], [6, 0], [7, 3], [1, 3]], rot: 20, k: 17, pad: 6, say: 'Shape A, leaning and tilted. Each pair of opposite sides carries matching arrowheads. The long sides carry one tick mark and the short sides two' };
const Q7B = { pts: [[0, 2], [3, 0], [7, 2], [3, 4]], rot: 22, k: 16, pad: 6, say: 'Shape B, lying on its side. Two sides that meet carry one tick mark each, and the other two sides, which also meet, carry two each. It has no arrowheads' };
const Q7C = { pts: [[0, 0], [6, 0], [4, 3], [0, 3]], rot: -18, k: 18, pad: 6, say: 'Shape C, tilted. Its longest side and the side opposite carry one arrowhead each. Two corners have small squares. It has no tick marks' };
const Q7D = { pts: [[0, 0], [3, 1], [4, 4], [1, 3]], k: 21, pad: 6, say: 'Shape D, standing on a corner. All four sides carry one tick mark, and each pair of opposite sides carries matching arrowheads' };
const T8 = { sides: [8, 8, 8], rot: 12, k: 13, labs: cm([8, 8, 8]), pad: 34, say: 'A tilted triangle with three sides of 8 centimetres' };
const stageRow = (stage, html) => { const box = h('<div class="cs-stage">' + html + '</div>'); stage.append(box); return box; };
const hold = (stage, html) => { const box = h('<div class="cs-hold">' + html + '</div>'); stage.append(box); return box; };

/* ---------- cards ---------- */
// A single-choice question. q: { draw(stage) returns what done() needs, items, ans, three: true for three across,
// fb: [feedback for each wrong choice], win, done(pic) }
const choice = q => (stage, ctl, ctx) => {
  const pic = q.draw(stage);
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('cs-three');
  return {
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic); },
    solve() { ch.set([q.ans]); }
  };
};
const SIDE_NAMES = ['Scalene', 'Isosceles', 'Equilateral'], ANGLE_NAMES = ['Acute-angled', 'Right-angled', 'Obtuse-angled'];

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Classifying shapes',
  sub: 'There are 9 questions, mixed from the four lessons on classifying shapes: building triangles, naming triangles, naming quadrilaterals and flowcharts. Some ask about lengths, some about names and some about a flowchart. After two tries, the check shows the answer and moves on.'
},

/* 1: which sets of three lengths make a triangle */ {
  from: BT,
  prompt: 'Decide whether each set of three lengths makes a triangle.',
  why: () => whyBox(flatPic(F1), 17, [
    mx('5 + 9 = 14') + ' is more than 12, and ' + mx('8 + 8 = 16') + ' is more than 14. Those two sets make a triangle.',
    mx('6 + 9 = 15') + ' is only equal to 15, so those two sides lie flat along the longest, as in the picture. ' + mx('4 + 6 = 10') + ' is less than 11, so those two cannot reach each other.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const pk = makePick(ctl, [
      { lab: '5 cm, 12 cm, 9 cm', ans: 0, why: ['', 'Look at 5 cm, 12 cm, 9 cm. Find the longest length, then add the other two and compare the total with it.'] },
      { lab: '6 cm, 15 cm, 9 cm', ans: 1, why: ['Look at 6 cm, 15 cm, 9 cm. Add the two shorter lengths and compare the total with the longest. Could the two shorter sides lift off the longest and still meet?', ''] },
      { lab: '11 cm, 4 cm, 6 cm', ans: 1, why: ['Look at 11 cm, 4 cm, 6 cm. Add the two shorter lengths. Can they reach across the longest?', ''] },
      { lab: '8 cm, 14 cm, 8 cm', ans: 0, why: ['', 'Look at 8 cm, 14 cm, 8 cm. Two sides can be equal. Add the two shorter lengths and compare the total with 14 cm.'] }
    ], ['Makes a triangle', 'Does not'], ctx);
    pk.list.classList.add('cs-sets');
    return {
      check: () => pk.judge(),
      win: () => 'Two sets work: ' + mx('5 + 9') + ' is more than 12 and ' + mx('8 + 8') + ' is more than 14. Two do not: ' + mx('6 + 9') + ' is only equal to 15, and ' + mx('4 + 6') + ' is less than 11.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 2: two names from two angles */ {
  from: CT,
  prompt: 'Two angles of this triangle are 28° and 62°. Choose both names that fit it: one from its sides and one from its angles.',
  why: () => whyBox(triPic(more(T2B, { base: 170, s: 1 })), 13, [
    'The three angles add to 180°: ' + mx('180 − 28 − 62 = 90') + '. The third angle is a right angle, so the triangle is right-angled.',
    'The angles 28°, 62° and 90° are all different, so no two sides are equal: it is scalene.'
  ]),
  build(stage, ctl, ctx) {
    const pic = hold(stage, triPic(T2));
    const ch = makeChoices(ctl, SIDE_NAMES.concat(ANGLE_NAMES), ctx, true);
    ch.wrap.classList.add('cs-six');
    return {
      check() {
        const s = ch.sel(), sides = s.filter(i => i < 3), angles = s.filter(i => i >= 3);
        if (s.length === 2 && s.includes(0) && s.includes(4)) return true;
        if (sides.length !== 1 || angles.length !== 1) return 'Every triangle has two names. Choose one side name (top row) and one angle name (bottom row).';
        if (angles[0] === 3) { ch.mark(3, 'bad'); return 'The two angles you can see are acute, but the triangle has a third angle. The three angles add to 180°: work out the third before you choose.'; }
        if (angles[0] === 5) { ch.mark(5, 'bad'); return 'An obtuse-angled triangle has one angle of more than 90°. The three angles add to 180°: work out the third angle and check its size.'; }
        if (sides[0] === 1) { ch.mark(1, 'bad'); return 'An isosceles triangle has two equal angles. Work out the third angle: is it the same size as either of the other two?'; }
        ch.mark(2, 'bad'); return 'An equilateral triangle has three equal angles as well as three equal sides. Are 28° and 62° the same size?';
      },
      win: () => 'Scalene and right-angled. The third angle is ' + mx('180 − 28 − 62 = 90°') + ', and three different angles mean three different sides.',
      won() { [0, 4].forEach(i => ch.mark(i, 'good')); ch.lock(); pic.innerHTML = triPic(T2B); },
      solve() { ch.set([0, 4]); }
    };
  }
},

/* 3: every square is a rectangle (target misconception) */ {
  from: CQ,
  prompt: 'Which statement is true?',
  why: () => whyBox(row([quadPic(more(Q3S, { k: 26 }), 'Square'), quadPic(more(Q3R, { k: 17 }), 'Rectangle')]), 16, [
    'A rectangle is a quadrilateral with four right angles. A square has four right angles, so every square is a rectangle. Its four equal sides make it a special one.',
    'It does not work the other way round: the rectangle in the picture has sides of two different lengths, so it is not a square.'
  ], true),
  build: choice({
    draw: stage => { stage.append(h(row([quadPic(Q3S, 'Square'), quadPic(Q3R, 'Rectangle')]))); },
    items: ['Every rectangle is a square', 'A square is never a rectangle', 'Every square is a rectangle'], ans: 2, three: true,
    fb: ['A square needs four equal sides. Look at the tick marks on the rectangle in the picture: are its four sides equal?',
      'A shape needs one thing to be a rectangle: four right angles. Count the right angles of the square. Do its equal sides take any of them away?'],
    win: 'Every square is a rectangle, because it has four right angles. A square is a special rectangle, with four equal sides as well.'
  })
},

/* 4: trace a triangle through a flowchart */ {
  from: SF,
  prompt: 'Answer each question to send this triangle through the flowchart. Where does it end?',
  why: () => whyBox(flowPic(TRI, { path: [['a', 'no'], ['b', 'no']], small: true }), 17, [
    'Its sides are 11 cm, 8 cm and 6 cm. They are not all equal, so the answer to the first question is No, and the triangle moves down.',
    'No two of its sides are equal, so the answer to the second question is No as well. That arrow leads to the end box “scalene”.'
  ]),
  build(stage, ctl, ctx) {
    const box = stageRow(stage, triPic(T4));
    const fl = makeFlow(box, TRI, ctx, { mode: 'trace', shape: { sides: [11, 8, 6] }, ctl });
    const hints = {
      a: 'Look again at the first question. Read the three lengths on the triangle: are all three the same?',
      b: 'Look again at the second question. Read the three lengths on the triangle: are any two of them the same?'
    };
    return {
      check() {
        const w = fl.wrongStep();
        if (!w) return true;
        fl.mark('bad');
        return hints[w.id];
      },
      win: () => 'No, then No: 11 cm, 8 cm and 6 cm are all different, so the triangle follows the arrows to the end box “scalene”.',
      won() { fl.mark('good'); fl.lock(); },
      solve() { fl.solve(); }
    };
  }
},

/* 5: a tilted isosceles triangle (target misconception) */ {
  from: CT,
  prompt: 'This triangle shows tick marks in place of lengths. Which side name fits it?',
  why: () => whyBox(triPic(more(T5, { rot: 0, k: 14, s: 1, say: 'The same triangle turned so that its longest side is level, at the bottom. The two sides that rise to the top carry one tick mark each' })), 12, [
    'Two sides carry matching tick marks, so those two sides are equal. The third side has no mark and is longer. Exactly two equal sides: isosceles.',
    'Turn it until the unmarked side is at the bottom and it looks like the usual picture. Turning a triangle changes none of its sides, so the name was isosceles all along.'
  ]),
  build: choice({
    draw: stage => { stage.append(h(triPic(T5))); },
    items: ['Scalene', 'Isosceles', 'Equilateral'], ans: 1, three: true,
    fb: ['It looks lopsided, but a side name comes from the sides, not from which way up the triangle is drawn. Sides with matching tick marks are equal: how many sides match?',
      , 'An equilateral triangle needs three equal sides. Look at each side in turn: does every one of them carry a tick mark?'],
    win: 'Isosceles: two sides carry matching tick marks, so exactly two sides are equal. Which way up it is drawn makes no difference.'
  })
},

/* 6: the third side */ {
  from: BT,
  prompt: 'Two sides of a triangle are 6 cm and 11 cm. Choose every length that could be the third side.',
  why: () => whyBox('<div class="cs-row">' + hingePic({ a: 6, c: 11, ang: hingeAng(6, 11, 7), k: 11, q: '7 cm', say: 'A triangle with sides of 11 centimetres, 6 centimetres and 7 centimetres' }) + hingePic({ a: 6, c: 11, ang: hingeAng(6, 11, 12), k: 11, q: '12 cm', say: 'A triangle with sides of 11 centimetres, 6 centimetres and 12 centimetres. The hinge between the two given sides is opened wider' }) + '</div>', 24, [
    '7 cm works: ' + mx('6 + 7 = 13') + ' is more than 11. So does 12 cm, which is then the longest side: ' + mx('6 + 11 = 17') + ' is more than 12.',
    '5 cm and 17 cm only make flat lines: ' + mx('6 + 5 = 11') + ' and ' + mx('6 + 11 = 17') + ' are equal to the longest side, not more. 19 cm is longer than the other two sides together.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(hingePic(H6)));
    const ch = makeChoices(ctl, ['5 cm', '7 cm', '12 cm', '17 cm', '19 cm'].map(mx), ctx, true);
    ch.wrap.classList.add('cs-five');
    return {
      check() {
        const s = ch.sel();
        if (s.join() === '1,2') return true;
        if (s.includes(4)) { ch.mark(4, 'bad'); return 'Try 19 cm. It would be the longest side. Can the 6 cm side and the 11 cm side together reach across it?'; }
        if (s.includes(0)) { ch.mark(0, 'bad'); return 'Try 5 cm. The two shorter sides are then 5 cm and 6 cm. Compare their total with 11 cm: is it more, or only equal?'; }
        if (s.includes(3)) { ch.mark(3, 'bad'); return 'With 17 cm, the third side is the longest. Compare it with the other two sides added together: are they more, or only equal?'; }
        if (s.includes(2)) return 'There is one more. The third side does not have to be the longest: test each shorter length with the 6 cm side against 11 cm.';
        return 'There is one more. Remember that the third side could be the longest of the three.';
      },
      win: () => '7 cm and 12 cm. The third side has to be longer than ' + mx('11 − 6 = 5 cm') + ' and shorter than ' + mx('11 + 6 = 17 cm') + '.',
      won() { [1, 2].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([1, 2]); }
    };
  }
},

/* 7: match four marked shapes to their names */ {
  from: CQ,
  prompt: 'Match each name to its quadrilateral: kite, parallelogram, rhombus or trapezium.',
  why: () => whyBox(row([quadPic(Q7A, 'A'), quadPic(Q7B, 'B'), quadPic(Q7C, 'C'), quadPic(Q7D, 'D')]), 30, [
    'C has one pair of parallel sides (one pair of arrowheads): a trapezium. B has two pairs of equal sides, and the equal sides meet: a kite.',
    'A and D both have two pairs of parallel sides. D has the same tick mark on all four sides, so it is the rhombus, even though it stands on a corner. A has two different tick marks: the parallelogram.'
  ], true),
  build(stage, ctl, ctx) {
    stage.append(h(row([quadPic(Q7A, 'A'), quadPic(Q7B, 'B'), quadPic(Q7C, 'C'), quadPic(Q7D, 'D')])));
    stage.firstElementChild.classList.add('cs-close');
    const words = ['Kite', 'Parallelogram', 'Rhombus', 'Trapezium'], want = [1, 0, 3, 2];
    const mt = makeMatch(ctl, words, ['A', 'B', 'C', 'D'], want, ctx);
    const hint = [
      'A kite has two pairs of equal sides, and the equal sides are next to each other. Look for matching tick marks on sides that meet.',
      'A parallelogram has two pairs of parallel sides. Two shapes have arrowheads on all four sides. Which of them does not have four equal sides?',
      'A rhombus has four equal sides. Which shape has the same tick mark on all four sides?',
      'A trapezium has one pair of parallel sides. Which shape has arrowheads on only two of its sides?'
    ];
    return {
      check() {
        const wrong = mt.wrong();
        if (!wrong.length) return true;
        wrong.forEach(mt.bad);
        if (mt.picks()[0] === 3) return 'Shape D stands on a corner, but go by its marks: all four of its sides carry the same tick mark. Which name is for four equal sides? Then find the shape with two different pairs of equal sides that meet.';
        return hint[wrong[0]];
      },
      win: () => 'B is the kite (equal sides that meet), A the parallelogram (two pairs of parallel sides), D the rhombus (four equal sides) and C the trapezium (one pair of parallel sides).',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* 8: the order of the questions (target misconception) */ {
  from: SF,
  prompt: 'This flowchart asks “Are two sides equal?” before “Are all three sides equal?”. Where does an equilateral triangle end?',
  why: () => whyBox(flowPic(SWAP, { path: [['a', 'yes']], small: true }), 17, [
    'Take any two sides of an equilateral triangle: they are equal. So its answer to “Are two sides equal?” is Yes, and that arrow leads to “isosceles”.',
    'It leaves before the question about three equal sides is asked. The order of the questions matters: asking about three equal sides first would send it to its own end box.'
  ]),
  build(stage, ctl, ctx) {
    const box = stageRow(stage, triPic(T8));
    const fl = makeFlow(box, SWAP, ctx, { mode: 'still' });
    return choice({
      draw: () => fl,
      items: ['At “isosceles”', 'At “equilateral”', 'At “scalene”'], ans: 0, three: true,
      fb: [, 'Start at the top and answer the first question for this triangle. Take any two of its sides: are they equal? Follow the arrow for that answer.',
        'A triangle reaches “scalene” only by answering No twice. Take any two sides of this triangle: can it answer No to the first question?'],
      win: 'At “isosceles”. Two of its sides are equal, so it answers Yes to the first question and leaves before the question about three equal sides is asked.',
      done: f => f.show({ path: [['a', 'yes']] })
    })(stage, ctl, ctx);
  }
},

/* 9: always, sometimes or never */ {
  from: CQ,
  prompt: 'Is each statement always true, sometimes true or never true?',
  why: () => whyBox(row([quadPic(more(Q7D, { k: 20, pad: 10, show: { arrows: false }, say: 'A rhombus with no right angles: each side carries one tick mark' }), 'Rhombus'), quadPic(more(Q3S, { k: 27 }), 'Rhombus and square')]), 15, [
    'Sometimes: a rhombus needs four equal sides. It may lean, with no right angles, or it may have four right angles, and then it is a square.',
    'Always: the opposite sides of every rectangle are parallel, both pairs. Never: two pairs of parallel sides are what make a parallelogram, so it cannot have only one.'
  ], true),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const pk = makePick(ctl, [
      { lab: 'A rhombus has four right angles.', ans: 1, why: ['Think of a rhombus that leans over, like a square pushed to one side. Are its corners still right angles?', '', 'A square has four equal sides, so a square is a rhombus. How many right angles does a square have?'] },
      { lab: 'A rectangle is a parallelogram.', ans: 0, why: ['', 'A parallelogram has two pairs of parallel sides. Is there any rectangle whose opposite sides are not parallel?', 'A parallelogram has two pairs of parallel sides. Check both pairs of opposite sides of a rectangle.'] },
      { lab: 'A parallelogram has only one pair of parallel sides.', ans: 2, why: ['What makes a shape a parallelogram? Count the pairs of parallel sides it must have.', 'What makes a shape a parallelogram? Count the pairs of parallel sides it must have. Can one pair ever be missing?', ''] }
    ], ['Always', 'Sometimes', 'Never'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'Sometimes, always, never. A rhombus has four right angles only when it is a square, every rectangle has two pairs of parallel sides, and so does every parallelogram.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
