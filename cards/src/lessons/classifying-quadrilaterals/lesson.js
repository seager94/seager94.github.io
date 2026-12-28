// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['quadrilateral', 'parallelogram', 'rectangle', 'rhombus', 'trapezium', 'kite'];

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
const whyBox = (pic, width, lines, stack) => '<div class="cq-wy' + (stack ? ' cq-stack' : '') + '"><div class="cq-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cq-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// One choice per row (from index-laws). rows: [{ lab, ans, why: [feedback if option 0 was picked, if option 1 was] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="cq-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="cq-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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

// Match each name to one of the lettered pictures (after makeMatch in angles-on-parallel-lines).
// words: the names; letters: the options; want: the index of the right letter for each word.
function makeMatch(host, words, letters, want, ctx) {
  const pick = words.map(() => null);
  let locked = false;
  const wrap = h('<div class="cq-match"></div>');
  const rows = words.map((w, i) => {
    const row = h('<div class="cq-mr"><span class="cq-mw">' + w + '</span><div class="yn" role="group" aria-label="The picture for ' + w.toLowerCase() + '">' +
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
    s += '<line class="cq-tick" x1="' + n1(c[0] + u[1] * 6.5) + '" y1="' + n1(c[1] - u[0] * 6.5) + '" x2="' + n1(c[0] - u[1] * 6.5) + '" y2="' + n1(c[1] + u[0] * 6.5) + '"/>';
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
    s += '<path class="cq-arw" d="M' + n1(b[0] + u[1] * 5.5) + ' ' + n1(b[1] - u[0] * 5.5) + 'L' + n1(c[0]) + ' ' + n1(c[1]) + 'L' + n1(b[0] - u[1] * 5.5) + ' ' + n1(b[1] + u[0] * 5.5) + '"/>';
  }
  return s;
}
// a small square in the corner V, whose neighbours are U and W (pixels)
function cornerSq(V, U, W) {
  const un = P => { const d = Math.hypot(P[0] - V[0], P[1] - V[1]) || 1; return [(P[0] - V[0]) / d, (P[1] - V[1]) / d]; };
  const u = un(U), w = un(W);
  return '<path class="cq-ra" d="M' + n1(V[0] + u[0] * 10) + ' ' + n1(V[1] + u[1] * 10) + 'L' + n1(V[0] + (u[0] + w[0]) * 10) + ' ' + n1(V[1] + (u[1] + w[1]) * 10) + 'L' + n1(V[0] + w[0] * 10) + ' ' + n1(V[1] + w[1] * 10) + '"/>';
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
  return '<svg class="cq-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A quadrilateral') + '">' +
    '<polygon class="cq-shape ' + (o.fill || 'known') + '" points="' + px.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>' + (pr.ok ? quadMarks(px, pr, o.show) : '') + '</svg>';
}
const picW = (W, s) => 'width:min(100%,' + (W / 16 * (s || 1)).toFixed(2) + 'rem);--w:' + W.toFixed(0);
const quadPic = (o, cap) => '<div class="cq-pic" style="' + picW(quadGeo(o).W, o.s) + '">' + quadSvg(o) + (cap ? '<p class="cq-cap">' + cap + '</p>' : '') + '</div>';
const row = pics => '<div class="cq-row">' + pics.join('') + '</div>';
// four pictures, two by two
const grid4 = pics => '<div class="cq-row cq-four">' + pics.join('') + '</div>';

/* ---------- makeQuad: a pegboard with four corners ---------- */
const PEG = { cols: 7, rows: 5, gap: 40, pad: 24 };
const pegBox = () => ({ W: PEG.pad * 2 + (PEG.cols - 1) * PEG.gap, H: PEG.pad * 2 + (PEG.rows - 1) * PEG.gap });
const pegXY = p => [PEG.pad + p[0] * PEG.gap, PEG.pad + (PEG.rows - 1 - p[1]) * PEG.gap];
// o: { marks: true draws the tick marks, arrowheads and right-angle squares, say }; sel: the corner picked up
function pegSvg(o, pts, live, sel) {
  const { W, H } = pegBox(), px = pts.map(pegXY), pr = props(pts);
  let s = '';
  for (let y = 0; y < PEG.rows; y++) for (let x = 0; x < PEG.cols; x++) { const q = pegXY([x, y]); s += '<circle class="cq-dot" cx="' + q[0] + '" cy="' + q[1] + '" r="2.6"/>'; }
  if (live) for (let y = 0; y < PEG.rows; y++) for (let x = 0; x < PEG.cols; x++) { const q = pegXY([x, y]); s += '<circle class="cq-peg" data-x="' + x + '" data-y="' + y + '" cx="' + q[0] + '" cy="' + q[1] + '" r="19"/>'; }
  s += '<polygon class="cq-shape find" points="' + px.map(p => p[0] + ',' + p[1]).join(' ') + '"/>';
  if (o.marks && pr.ok) s += quadMarks(px, pr);
  px.forEach((p, i) => {
    s += '<circle class="cq-h' + (sel === i ? ' on' : '') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (live ? 8 : 4) + '"/>';
    if (live) s += '<circle class="cq-hit cq-corner" data-c="' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="19" tabindex="0" role="button" aria-pressed="' + (sel === i) +
      '" aria-label="Corner ' + (i + 1) + ', ' + pts[i][0] + ' across and ' + pts[i][1] + ' up. Arrow keys move it"/>';
  });
  return '<svg class="cq-svg" viewBox="0 0 ' + W + ' ' + H + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + (o.say || 'A quadrilateral on a pegboard of dots') + '">' + s + '</svg>';
}
const pegPic = (pts, o) => '<div class="cq-pic" style="' + picW(pegBox().W, (o || {}).s) + '">' + pegSvg(Object.assign({ marks: true }, o), pts, false, null) + '</div>';
// The words for the list under the pegboard.
const pairs = n => n === 0 ? 'none' : n === 1 ? '1 pair' : '2 pairs';
function equalSay(pr) {
  if (pr.allEq) return 'all 4';
  const sizes = [...new Set(pr.d2)].map(d => pr.d2.filter(e => e === d).length).filter(c => c > 1);
  if (!sizes.length) return 'none';
  if (sizes[0] === 3) return '3 sides';
  const opp = pr.oppEq[0] || pr.oppEq[1];
  return (sizes.length === 2 ? '2 pairs, ' : '1 pair, ') + (opp ? 'opposite each other' : 'next to each other');
}
function propList(pts) {
  const pr = props(pts);
  if (!pr.ok) return '<li>' + (pr.why === 'line' ? 'Three corners are in one straight line.' : 'Two sides cross, so this is not a quadrilateral.') + '</li>';
  return '<li>Parallel sides: <b>' + pairs(pr.nPar) + '</b></li><li>Equal sides: <b>' + equalSay(pr) + '</b></li><li>Right angles: <b>' + pr.nRight + '</b></li>';
}
// makeQuad(host, o, ctx, onchange): a pegboard on a card. A grid of dots 40 px apart (7 across, 5 up) carries a
// quadrilateral whose four corners the student moves from dot to dot: drag a corner; or tap a corner and then tap a
// dot; or use the arrow keys on a corner. Two corners cannot share a dot. Under the board a live list gives the
// properties of the shape as it stands (pairs of parallel sides, equal sides, right angles), from props().
// The marks themselves are drawn once the card is answered (lock()).
// o: { start: four corners [[x, y], ...] in order round the shape, x from 0 to 6 across and y from 0 to 4 up, s, say }
// onchange() after every move. points(): the corners; props(): their properties; moved(); set(points); lock().
function makeQuad(host, o, ctx, onchange) {
  let pts = o.start.map(p => p.slice()), sel = null, locked = false, moved = false, drag = null;
  const wrap = h('<div class="cq-geo"><div class="cq-pic" style="' + picW(pegBox().W, o.s) + '"></div><ul class="cq-read" aria-live="polite"></ul></div>');
  const pic = $('.cq-pic', wrap), read = $('.cq-read', wrap);
  function draw(focus) {
    pic.innerHTML = pegSvg({ say: o.say, marks: locked }, pts, !locked, sel);
    read.innerHTML = propList(pts);
    if (focus != null) { const el = pic.querySelector('.cq-corner[data-c="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function move(i, x, y, focus) {
    x = Math.max(0, Math.min(PEG.cols - 1, x)); y = Math.max(0, Math.min(PEG.rows - 1, y));
    if (locked || (pts[i][0] === x && pts[i][1] === y) || pts.some((p, j) => j !== i && p[0] === x && p[1] === y)) return false;
    pts[i] = [x, y]; moved = true;
    draw(focus);
    if (onchange) onchange();
    return true;
  }
  pic.addEventListener('pointerdown', e => {
    const el = e.target.closest('.cq-corner');
    if (locked || !el) return;
    drag = { c: +el.dataset.c, moved: false };
    try { pic.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });
  pic.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = $('svg', pic).getBoundingClientRect(), f = pegBox().W / r.width;
    const x = Math.round(((e.clientX - r.left) * f - PEG.pad) / PEG.gap), y = PEG.rows - 1 - Math.round(((e.clientY - r.top) * f - PEG.pad) / PEG.gap);
    if (move(drag.c, x, y)) drag.moved = true;
  });
  pic.addEventListener('pointerup', e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved) return;
    // a tap on a corner picks it up (or puts it down); a tap on a dot while a corner is picked up moves it there.
    // The pointer is captured by the picture, so find what is under it.
    const el = document.elementFromPoint(e.clientX, e.clientY), cor = el && el.closest ? el.closest('.cq-corner') : null;
    if (cor) { sel = sel === +cor.dataset.c ? null : +cor.dataset.c; draw(); }
  });
  pic.addEventListener('pointercancel', () => { drag = null; });
  pic.addEventListener('click', e => {
    const el = e.target.closest('.cq-peg');
    if (!el || locked || sel === null) return;
    move(sel, +el.dataset.x, +el.dataset.y);
  });
  pic.addEventListener('keydown', e => {
    const el = e.target.closest('.cq-corner');
    if (!el || locked) return;
    const i = +el.dataset.c, step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (step) { e.preventDefault(); e.stopPropagation(); move(i, pts[i][0] + step[0], pts[i][1] + step[1], i); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); sel = sel === i ? null : i; draw(i); }
  });
  draw();
  host.append(wrap);
  return {
    points: () => pts.map(p => p.slice()),
    props: () => props(pts),
    moved: () => moved,
    set(p) { pts = p.map(q => q.slice()); sel = null; draw(); },
    lock() { locked = true; sel = null; draw(); }
  };
}
const NOT_QUAD = pr => pr.why === 'line' ? 'Three of the corners are in one straight line, so this is not a quadrilateral. Move one corner off the line.'
  : 'Two of the sides cross, so this is not a quadrilateral. Move a corner until the four sides go round the shape without crossing.';

/* ---------- cards ---------- */
// A single-choice card, or one part of a two-part card. q: { draw(stage, p1) returns what done() needs, items,
// ans, three: true for three across, fb: [feedback for each wrong choice], win, done(pic, p1), recap }
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : (p1 ? null : (stage.hidden = true, null));
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('cq-three');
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
// a picture that a card can redraw
const hold = (stage, html) => { const box = h('<div class="cq-hold">' + html + '</div>'); stage.append(box); return box; };

// the shapes, each drawn to scale from its corners and turned as its card needs
const Q1 = { pts: [[0, 0], [3, 0], [3, 3], [0, 3]], rot: 45, k: 34, s: 1.1, show: { arrows: false }, say: 'A shape standing on one corner. Its four sides carry matching tick marks and each corner has a small square in it' };
const Q2 = { pts: [[0, 0], [5, 0], [7, 3], [2, 3]], k: 32, s: 1.1, say: 'A leaning shape with four sides. The top and bottom sides carry one tick mark and one arrowhead each. The two sloping sides carry two tick marks and two arrowheads each. No corner has a square in it' };
const Q3A = { pts: [[2, 0], [4, 3], [2, 4], [0, 3]], rot: 115, k: 27, pad: 6, say: 'Shape A, lying on its side. Two sides that meet carry one tick mark each, and the other two sides, which also meet, carry two tick marks each' };
const Q3B = { pts: [[0, 0], [3, 0], [3, 2], [0, 2]], rot: 20, k: 35, pad: 6, say: 'Shape B, tilted. Every corner has a small square in it. Its long sides carry one tick mark and one arrowhead each, and its short sides two of each' };
const Q3C = { pts: [[0, 0], [6, 0], [4, 3], [1, 3]], rot: -15, k: 20, pad: 6, say: 'Shape C, tilted. Its longest side and the side opposite carry one arrowhead each. There are no tick marks and no squares' };
const Q3D = { pts: [[0, 0], [5, 0], [8, 4], [3, 4]], rot: -10, k: 16, pad: 6, say: 'Shape D, leaning over. All four sides carry one tick mark. One pair of opposite sides carries one arrowhead each and the other pair two each. No corner has a square in it' };
const Q5 = { pts: [[0, 0], [5, 0], [5, 3], [0, 3]], k: 32, s: 1.1, show: { ticks: false, arrows: false }, say: 'A rectangle 5 units long and 3 units wide, with a small square in each corner' };
const Q5B = more(Q5, { show: { ticks: false }, say: 'The same rectangle. Its long sides carry one arrowhead each and its short sides two arrowheads each' });
const Q6 = { pts: [[0, 0], [4, 0], [4, 4], [0, 4]], rot: 20, k: 27, s: 1.1, show: { arrows: false, sq: false }, say: 'A tilted square. Each of its four sides carries one tick mark' };
const Q6B = more(Q6, { show: { arrows: false }, say: 'A tilted square. Each side carries one tick mark and each corner has a small square in it' });
const Q6R = { pts: [[0, 0], [5, 0], [5, 2], [0, 2]], k: 26, show: { arrows: false }, say: 'A rectangle 5 units long and 2 units wide, with a small square in each corner. Its long sides carry one tick mark each and its short sides two' };
const Q7 = { pts: [[0, 0], [5, 0], [9, 3], [4, 3]], k: 24, show: { arrows: false }, say: 'A rhombus leaning to the right. Each of its four sides carries one tick mark' };
const Q7S = { pts: [[0, 0], [5, 0], [5, 5], [0, 5]], rot: 15, k: 24, show: { arrows: false }, say: 'A tilted square. Each side carries one tick mark and each corner has a small square in it' };
const Q8R = { pts: [[0, 0], [6, 0], [6, 2], [0, 2]], k: 30, show: { ticks: false }, say: 'A rectangle 6 units long and 2 units wide, with a small square in each corner and matching arrowheads on its opposite sides' };
const Q8S = { pts: [[0, 0], [2, 0], [2, 2], [0, 2]], k: 30, show: { ticks: false }, say: 'A square with sides of 2 units, with a small square in each corner and matching arrowheads on its opposite sides' };
const Q9P = { pts: [[0, 0], [4, 0], [6, 3], [2, 3]], k: 26, say: 'A parallelogram: matching arrowheads and matching tick marks on each pair of opposite sides' };
const Q9R = { pts: [[0, 0], [5, 0], [5, 3], [0, 3]], k: 26, say: 'A rectangle: a small square in each corner, and matching arrowheads and tick marks on each pair of opposite sides' };
const Q9H = { pts: [[0, 0], [5, 0], [8, 4], [3, 4]], k: 20, say: 'A rhombus: a parallelogram with the same tick mark on all four sides' };
const Q9S = { pts: [[0, 0], [3, 0], [3, 3], [0, 3]], k: 27, say: 'A square: the same tick mark on all four sides, a small square in each corner and matching arrowheads on each pair of opposite sides' };
const PEG_SAY = 'A pegboard of dots, 7 across and 5 up, with a four-sided shape whose corners sit on four of the dots';
const G10 = { start: [[1, 1], [5, 0], [5, 3], [2, 4]], s: 1.2, say: PEG_SAY };
const G10S = [[1, 1], [4, 1], [5, 3], [2, 3]];
const G11 = { start: [[0, 1], [4, 0], [6, 3], [2, 4]], s: 1.2, say: PEG_SAY };
const G11S = [[3, 0], [5, 3], [3, 4], [1, 3]];
const G12 = { start: [[1, 1], [5, 1], [5, 3], [1, 3]], s: 1.2, say: PEG_SAY };
const G12S = [[1, 1], [3, 1], [3, 3], [1, 3]];
const Q13 = { pts: [[0, 0], [7, 0], [7, 3], [0, 3]], rot: 25, k: 24, show: { arrows: false }, say: 'A tilted rectangle 7 units long and 3 units wide. Each corner has a small square in it, and its long sides and short sides carry different tick marks' };
const Q14 = { pts: [[0, 0], [6, 0], [6, 6], [0, 6]], k: 20, s: 1.05, say: 'A shape with four sides. Every side carries one tick mark, every corner has a small square in it, and each pair of opposite sides carries matching arrowheads' };
const Q15 = { pts: [[0, 0], [2, 0], [2, 2], [0, 2]], rot: 45, k: 34, show: { arrows: false }, say: 'A square standing on one corner, with a tick mark on each side and a small square in each corner' };
const DRAG = 'Drag a corner to another dot, or tap a corner and then a dot.';

const cards = [

/* 1 */ {
  prompt: 'This shape stands on one corner. Is it still a square?',
  sub: 'Tiles, signs and windows are often set on a corner. Matching tick marks show equal sides, and a small square in a corner shows a right angle.',
  why: () => whyBox(row([quadPic(more(Q1, { k: 26, s: 1 })), quadPic(more(Q1, { rot: 0, k: 26, s: 1, say: 'The same square turned so that two of its sides are level' }))]), 15, [
    'It has four equal sides (the matching tick marks) and four right angles (the small squares). Those two properties are what make a square.',
    'Turn the page an eighth of a turn and it looks like the usual picture. Turning a shape changes none of its sides or angles, so it was a square all along.'
  ], true),
  build: choice({
    draw: stage => hold(stage, quadPic(Q1)),
    items: ['No: it is a diamond', 'Yes: it has four equal sides and four right angles', 'No: a square has level sides'], ans: 1,
    fb: ['“Diamond” is an everyday word for how a shape looks when it stands on a corner. A maths name comes from the sides and angles. Read the marks on this shape: what do they tell you?',
      , 'No rule says which way up a shape has to be. Read the tick marks and the small squares in the corners: what do they tell you about the sides and the angles?'],
    win: 'Yes. Four equal sides and four right angles make a square, whichever way up it is drawn.'
  })
},

/* 2 */ {
  prompt: 'This is a parallelogram. Choose every property the marks show.',
  sub: 'Sides with matching arrowheads are parallel. Sides with matching tick marks are equal.',
  why: () => whyBox(quadPic(more(Q2, { k: 24, s: 1 })), 13, [
    'The top and bottom sides share one arrowhead and one tick mark; the sloping sides share two of each. So each pair of opposite sides is parallel and equal.',
    'No corner has a small square, so there are no right angles. The sloping sides have a different tick mark from the level ones, so the four sides are not all equal.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(quadPic(Q2)));
    const ch = makeChoices(ctl, ['Opposite sides are parallel', 'Opposite sides are equal', 'It has four right angles', 'All four sides are equal'], ctx, true);
    return {
      check() {
        const s = ch.sel();
        if (s.join() === '0,1') return true;
        if (s.includes(2)) { ch.mark(2, 'bad'); return 'A right angle is shown by a small square in the corner. Look at the four corners of this shape: is there a square in any of them?'; }
        if (s.includes(3)) { ch.mark(3, 'bad'); return 'Sides are equal only when their tick marks match. Count the tick marks on a level side, then on a sloping side.'; }
        if (!s.includes(0)) return 'There is more to choose. Matching arrowheads show parallel sides: compare the arrowheads on each side with those on the side opposite.';
        return 'There is more to choose. Matching tick marks show equal sides: compare the tick marks on each side with those on the side opposite.';
      },
      win: () => 'Opposite sides are parallel, and opposite sides are equal. This parallelogram has no right angles, and its sides are not all the same length.',
      won() { [0, 1].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 1]); }
    };
  }
},

/* 3 */ {
  prompt: 'Match each name to its quadrilateral: trapezium, kite, rhombus or rectangle.',
  why: () => whyBox(row([quadPic(Q3A, 'A'), quadPic(Q3B, 'B'), quadPic(Q3C, 'C'), quadPic(Q3D, 'D')]), 30, [
    'C has one pair of parallel sides (one pair of arrowheads): a trapezium. A has two pairs of equal sides, and the equal sides meet: a kite.',
    'D has four equal sides: a rhombus, even though it leans like a pushed-over box. B has four right angles: a rectangle, even though it is tilted.'
  ], true),
  build(stage, ctl, ctx) {
    stage.append(h(row([quadPic(Q3A, 'A'), quadPic(Q3B, 'B'), quadPic(Q3C, 'C'), quadPic(Q3D, 'D')])));
    stage.firstElementChild.classList.add('cq-close');
    const words = ['Trapezium', 'Kite', 'Rhombus', 'Rectangle'], want = [2, 0, 3, 1];
    const mt = makeMatch(ctl, words, ['A', 'B', 'C', 'D'], want, ctx);
    const hint = [
      'A trapezium has one pair of parallel sides. Which shape has arrowheads on only two of its sides?',
      'A kite has two pairs of equal sides, and the equal sides are next to each other. Look for matching tick marks on sides that meet.',
      'A rhombus has four equal sides. Which shape has the same tick mark on all four sides?',
      'A rectangle has four right angles. Which shape has a small square in every corner?'
    ];
    return {
      check() {
        const wrong = mt.wrong();
        if (!wrong.length) return true;
        wrong.forEach(mt.bad);
        if (mt.picks()[2] === 0) return 'Shape A looks the most like a diamond, but go by its marks: some of its sides have one tick and some have two. A rhombus has four equal sides.';
        return hint[wrong[0]];
      },
      win: () => 'C is the trapezium (one pair of parallel sides), A the kite (equal sides that meet), D the rhombus (four equal sides) and B the rectangle (four right angles).',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>quadrilateral</b> is named by its properties: parallel sides, equal sides and right angles.',
  sub: 'It is not named by which way up it is drawn. A square on its corner is still a square, and a tilted rectangle is still a rectangle.',
  show(stage) { stage.append(h(grid4([quadPic(more(Q3C, { k: 21 }), 'Trapezium'), quadPic(more(Q3A, { k: 25 }), 'Kite'), quadPic(more(Q3D, { k: 18 }), 'Rhombus'), quadPic(more(Q3B, { k: 33 }), 'Rectangle')]))); }
},

/* 5 */ {
  prompt: 'Which of these is true of every rectangle?',
  why: () => whyBox(quadPic(more(Q5B, { k: 24, s: 1 })), 9, [
    'The top and bottom sides both meet the left side at a right angle, so they run in the same direction and never meet: they are parallel. So are the left and right sides.',
    'A shape with both pairs of opposite sides parallel is a parallelogram. Every rectangle has that property, so every rectangle is a parallelogram.'
  ]),
  build: choice({
    draw: stage => hold(stage, quadPic(Q5)),
    items: ['All of its sides are equal', 'None of its sides are parallel', 'Its opposite sides are parallel'], ans: 2, three: true,
    fb: ['The question says every rectangle. This one is 5 units long and 3 units wide: are all of its sides equal?',
      'Look at the top and bottom sides. Both meet the left side at a right angle. Do they get closer together anywhere?'],
    win: 'Its opposite sides are parallel, both pairs. That is the property of a parallelogram, so every rectangle is a parallelogram.',
    done: pic => { pic.innerHTML = quadPic(Q5B); }
  })
},

/* 6 */ {
  prompt: 'A rectangle is a quadrilateral with four right angles. Does a square have four right angles?',
  why: () => whyBox(quadPic(more(Q6B, { k: 20, s: 1 })), 8, [
    'Every corner of a square is a right angle: the corner of a sheet of paper fits each one exactly.',
    'Tilting the square does not change its angles, so it has four right angles whichever way it is turned.'
  ]),
  build: choice({
    draw: stage => hold(stage, quadPic(Q6)),
    items: ['Only when it sits level', 'Yes, always', 'No'], ans: 1, three: true,
    fb: ['Turning a shape does not change its angles. This square is drawn to scale: would the corner of a sheet of paper fit into each of its corners?',
      , 'This square is drawn to scale. Would the corner of a sheet of paper fit exactly into each of its corners?'],
    win: 'Yes. A square has four right angles, however it is turned.',
    done: pic => { pic.innerHTML = quadPic(Q6B); },
    recap: 'A rectangle is a quadrilateral with four right angles, and a square has four right angles.'
  }),
  then: {
    prompt: 'So which of these is true?',
    why: () => whyBox(row([quadPic(more(Q6B, { k: 18, s: 1 })), quadPic(Q6R)]), 15, [
      'A shape is a rectangle when it has four right angles. A square has them, so every square is a rectangle. Its four equal sides make it a special rectangle.',
      'It does not work the other way round. The second rectangle is 5 units by 2 units: four right angles, but its sides are not all equal, so it is not a square.'
    ], true),
    build: choice({
      draw: () => null,
      items: ['Every rectangle is a square', 'Squares and rectangles are separate families', 'Every square is a rectangle'], ans: 2,
      fb: ['A square needs four equal sides as well. Think of a rectangle 5 units long and 2 units wide: is it a square?',
        'A square has four equal sides as well, but an extra property does not take its right angles away. Check the square against the rule for a rectangle: what is the one thing a rectangle needs?'],
      win: 'Every square is a rectangle, because it has the four right angles a rectangle needs. Its equal sides make it a special rectangle, not a different kind of shape.'
    })
  }
},

/* 7 */ {
  prompt: 'A rhombus has four equal sides. Which other shape always has four equal sides?',
  why: () => whyBox(row([quadPic(more(Q7, { k: 18 })), quadPic(more(Q7S, { k: 18 }))]), 17, [
    'A shape is a rhombus when it has four equal sides. A square always has them, so every square is a rhombus: one with right angles.',
    'A rectangle only sometimes has four equal sides, and a trapezium can have four different sides.'
  ], true),
  build: choice({
    draw: stage => hold(stage, quadPic(Q7)),
    items: ['Square', 'Rectangle', 'Trapezium'], ans: 0, three: true,
    fb: [, 'A rectangle needs four right angles, and most rectangles have two long sides and two short ones. Which shape has four equal sides every time?',
      'A trapezium needs one pair of parallel sides, and its four sides can all be different lengths. Which shape has four equal sides every time?'],
    win: 'A square always has four equal sides, so every square is a rhombus.',
    done: pic => { pic.innerHTML = row([quadPic(Q7), quadPic(Q7S)]); }
  })
},

/* 8 */ {
  prompt: 'Is each statement always true, sometimes true or never true?',
  why: () => whyBox(row([quadPic(Q8R), quadPic(Q8S)]), 17, [
    'Sometimes: a rectangle is a square only when its four sides are equal. The first rectangle is not a square; the second is. Always: every square has both pairs of opposite sides parallel.',
    'Never: a parallelogram has two pairs of parallel sides. With exactly one pair, a shape is not a parallelogram.'
  ], true),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const pk = makePick(ctl, [
      { lab: 'A rectangle is a square.', ans: 1, why: ['Think of a rectangle 6 units long and 2 units wide. Are its four sides equal?', '', 'A square has four right angles, so what does that make it? Then ask whether a rectangle can ever have four equal sides.'] },
      { lab: 'A square is a parallelogram.', ans: 0, why: ['', 'A parallelogram needs both pairs of opposite sides parallel. Is there any square whose opposite sides are not parallel?', 'A parallelogram needs both pairs of opposite sides parallel. Check the opposite sides of a square.'] },
      { lab: 'A parallelogram has exactly one pair of parallel sides.', ans: 2, why: ['How many pairs of parallel sides does a shape need before it is called a parallelogram?', 'How many pairs of parallel sides does a shape need before it is called a parallelogram? Does that number ever change?', ''] }
    ], ['Always', 'Sometimes', 'Never'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'Sometimes, always, never. Only some rectangles have four equal sides, every square has two pairs of parallel sides, and so does every parallelogram.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A square has every property of a <b>rectangle</b> (four right angles) and every property of a <b>rhombus</b> (four equal sides), so it is both.',
  sub: 'Rectangles and rhombuses are <b>parallelograms</b>: both pairs of their opposite sides are parallel. So a square is a parallelogram as well.',
  show(stage) { stage.append(h(grid4([quadPic(Q9P, 'Parallelogram'), quadPic(Q9R, 'Rectangle'), quadPic(Q9H, 'Rhombus'), quadPic(Q9S, 'Square')]))); }
},

/* 10 */ {
  prompt: 'Move the corners to make a parallelogram that is not a rectangle.',
  sub: DRAG + ' The list under the board gives the properties of your quadrilateral.',
  why: () => whyBox(pegPic(G10S, { say: 'A parallelogram on the pegboard, leaning to the right, with matching arrowheads and tick marks on its opposite sides' }), 15, [
    'This is one of many that work. Its top and bottom sides are level, and each sloping side goes 1 across and 2 up, so both pairs of opposite sides are parallel.',
    'The level sides and the sloping sides do not meet at right angles, so it has no right angles and is not a rectangle.'
  ]),
  build(stage, ctl, ctx) {
    const geo = makeQuad(stage, G10, ctx, () => ctx.touch(true));
    return {
      check() {
        const p = geo.props();
        if (!p.ok) return NOT_QUAD(p);
        if (p.parallelogram && !p.rectangle) return true;
        if (p.rectangle) return 'Your shape has four right angles, so it is a rectangle. Every rectangle is a parallelogram, but this card asks for one that is not a rectangle. Slide one side along so that it leans.';
        if (p.nPar === 1) return 'One pair of opposite sides is parallel. A parallelogram needs both pairs. Look at the two sides that are not parallel: make one go the same number of dots across and up as the other.';
        return 'No sides are parallel yet. Two sides are parallel when each goes the same number of dots across and the same number up. Do that for both pairs of opposite sides.';
      },
      win: () => { const p = geo.props(); return 'Both pairs of opposite sides are parallel, and there are no right angles' + (p.rhombus ? '. Its sides are all equal, so it is a rhombus too.' : ': a parallelogram that is not a rectangle.'); },
      won() { geo.lock(); },
      solve() { geo.set(G10S); }
    };
  }
},

/* 11 */ {
  prompt: 'Now make a kite that does not have four equal sides.',
  sub: DRAG,
  why: () => whyBox(pegPic(G11S, { say: 'A kite on the pegboard, pointing down. Its two long sides meet at the bottom and its two short sides meet at the top' }), 15, [
    'This is one of many that work. Its two long sides meet at the bottom corner and its two short sides meet at the top corner: two pairs of equal sides, each pair next to each other.',
    'The long sides are about 3.6 units and the short sides about 2.2 units, so the four sides are not all equal.'
  ]),
  build(stage, ctl, ctx) {
    const geo = makeQuad(stage, G11, ctx, () => ctx.touch(true));
    return {
      check() {
        const p = geo.props();
        if (!p.ok) return NOT_QUAD(p);
        if (p.kite && !p.allEq) return true;
        if (p.allEq) return 'All four sides of your shape are equal. This card asks for a kite whose sides are not all equal: make one pair of sides that meet longer than the other pair.';
        if (p.oppEq[0] && p.oppEq[1]) return 'Your shape has two pairs of equal sides, but the equal sides are opposite each other. In a kite, the equal sides are next to each other: they meet at a corner.';
        return 'A kite has two pairs of equal sides, and the sides of each pair meet at a corner. Choose two opposite corners. Make the two sides that meet at one of them equal, then do the same at the other.';
      },
      win: () => { const p = geo.props(), a = [...new Set(p.len.map(units))]; return 'A kite: two sides of ' + a[0] + ' that meet, and two sides of ' + a[1] + ' that meet.'; },
      won() { geo.lock(); },
      solve() { geo.set(G11S); }
    };
  }
},

/* 12 */ {
  prompt: 'This is a rectangle. Move its corners to make a square.',
  sub: DRAG,
  why: () => whyBox(pegPic(G12S, { say: 'A square on the pegboard with sides of 2 units' }), 15, [
    'This is one of many that work: each side is 2 units, so the four sides are equal, and the four corners are still right angles.',
    'A square can also be made on a tilt: every side then uses the same two numbers of dots, such as 1 one way and 2 the other.'
  ]),
  build(stage, ctl, ctx) {
    const geo = makeQuad(stage, G12, ctx, () => ctx.touch(true));
    return {
      geo,
      check() {
        const p = geo.props();
        if (!p.ok) return NOT_QUAD(p);
        if (p.square) return true;
        if (p.rectangle) return 'It still has four right angles, but its sides are ' + units(Math.max(...p.len)) + ' and ' + units(Math.min(...p.len)) + '. A square needs four equal sides.';
        if (p.rhombus) return 'Its four sides are equal, but the corners are no longer right angles. A square needs both.';
        return 'A square needs four equal sides and four right angles. Read the list under the board to see which your shape is missing.';
      },
      win: () => 'A square: four sides of ' + units(geo.props().len[0]) + ' and four right angles.',
      won() { geo.lock(); },
      solve() { geo.set(G12S); },
      recap: () => 'You changed the rectangle into a square.'
    };
  },
  then: {
    prompt: 'Is your square still a rectangle?',
    why: () => whyBox(pegPic(G12S, { say: 'A square on the pegboard with sides of 2 units and a small square in each corner' }), 15, [
      'A rectangle is a quadrilateral with four right angles. The square still has all four, so it is still a rectangle.',
      'Making the sides equal added a property; it did not take one away. A square is a rectangle with four equal sides.'
    ]),
    build: choice({
      draw: () => null,
      items: ['No: it is a square now', 'Yes: it still has four right angles'], ans: 1,
      fb: ['It is a square now, but does that stop it being a rectangle? A rectangle is a quadrilateral with four right angles. Read the list under the board: how many does your square have?'],
      win: 'Yes. It still has four right angles, so it is still a rectangle: a rectangle whose sides are all equal.'
    })
  }
},

/* 13 */ {
  prompt: '“I have four right angles, and my sides are not all equal.” Which name fits this quadrilateral best?',
  why: () => whyBox(quadPic(more(Q13, { k: 22 })), 11, [
    'Four right angles make it a rectangle. The picture shows one that fits the clue, 7 units long and 3 units wide.',
    'A square and a rhombus each need four equal sides, and the clue says the sides are not all equal.'
  ]),
  build: choice({
    draw: stage => { const box = hold(stage, ''); stage.hidden = true; return box; },
    items: ['Square', 'Rhombus', 'Rectangle'], ans: 2, three: true,
    fb: ['A square does have four right angles. But what else does a square need, and what does the clue say about the sides?',
      'A rhombus needs four equal sides, and the clue rules that out. Which name goes with four right angles?'],
    win: 'A rectangle: four right angles. Its sides are not all equal, so it is not a square.',
    done: pic => { pic.innerHTML = quadPic(Q13); pic.parentElement.hidden = false; }
  })
},

/* 14 */ {
  prompt: 'This shape has four equal sides and four right angles. It can be called a parallelogram, a rectangle, a rhombus or a square. Which name says the most about it?',
  why: () => whyBox(quadPic(more(Q14, { k: 16, s: 1 })), 8, [
    'All four names are true. “Parallelogram” gives only the parallel sides, “rectangle” adds the right angles and “rhombus” adds the equal sides.',
    '“Square” gives everything at once: four equal sides and four right angles, and so two pairs of parallel sides as well.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(quadPic(Q14)));
    const ch = makeChoices(ctl, ['Parallelogram', 'Rectangle', 'Rhombus', 'Square'], ctx);
    ch.wrap.classList.add('cq-fourch');
    const fb = ['True, but that name only promises two pairs of parallel sides. Which name also tells you about the equal sides and the right angles?',
      'True, but that name only promises four right angles. Which name also tells you that the four sides are equal?',
      'True, but that name only promises four equal sides. Which name also tells you about the right angles?'];
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 3) return true;
        ch.mark(s, 'bad');
        return fb[s];
      },
      win: () => 'Square. The other three names are true as well, but only “square” gives both the four equal sides and the four right angles.',
      won() { ch.mark(3, 'good'); ch.lock(); },
      solve() { ch.set([3]); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students talk about quadrilaterals. Agree or disagree with each one.',
  why: () => whyBox(row([quadPic(Q15), quadPic(more(Q9R, { k: 24, show: { ticks: false }, say: 'A rectangle with a small square in each corner and matching arrowheads on each pair of opposite sides' }))]), 15, [
    'Ava: a rectangle needs four right angles, and a square has them. Equal sides are an extra property, so a square is a special rectangle. Cam: turning a shape changes none of its sides or angles.',
    'Ben: the opposite sides of every rectangle are parallel, and that is what makes a parallelogram.'
  ], true),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“A square is not a rectangle, because its sides are all equal.”', agree: false,
        hint: 'What is the one thing a shape needs to be a rectangle? Does having equal sides take that away?', why: 'A square has four right angles, so it is a rectangle. Its equal sides make it a special one.' },
      { who: who[1], say: '“Every rectangle is a parallelogram.”', agree: true,
        hint: 'A parallelogram has both pairs of opposite sides parallel. Check the opposite sides of a rectangle.', why: 'Both pairs of opposite sides of a rectangle are parallel, so it is a parallelogram.' },
      { who: who[2], say: '“A square turned onto its corner becomes a different shape.”', agree: false,
        hint: 'When a shape is turned, do its side lengths change? Do its angles?', why: 'Turning changes no side and no angle. It is still a square.' }
    ], ctx);
    $('.claims', ctl).classList.add('cq-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. A shape is named by its properties, so a square is also a rectangle, and it stays a square however it is turned.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Named by properties'], [4, 'Families'], [9, 'Make it and name it']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A quadrilateral is named by its properties, and one shape can have more than one name.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + quadSvg(more(o, { pad: 4, say: '' })) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art({ pts: [[0, 0], [2, 0], [2, 2], [0, 2]], rot: 45, k: 17, show: { arrows: false, ticks: false, sq: false } }) + '<span>Quadrilaterals are named by their properties, not by which way up they are.</span></li>' +
    '<li>' + art({ pts: [[0, 0], [3, 0], [4, 2], [1, 2]], k: 13, show: { ticks: false, arrows: false } }) + '<span>A parallelogram has both pairs of opposite sides parallel.</span></li>' +
    '<li>' + art({ pts: [[0, 0], [4, 0], [4, 2], [0, 2]], k: 12, show: { ticks: false, arrows: false, sq: false } }) + '<span>A rectangle is a parallelogram with right angles. A rhombus is a parallelogram with equal sides.</span></li>' +
    '<li>' + art({ pts: [[0, 0], [2, 0], [2, 2], [0, 2]], k: 20, show: { arrows: false, ticks: false, sq: false } }) + '<span>A square is both a rectangle and a rhombus.</span></li></ul>'));
}
