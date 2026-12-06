/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "y = x + 2" -> maths markup. Single lower-case letters become variables; y gets its own colour.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^[a-z]$/.test(t) ? '<i class="v' + (t === 'y' ? ' y' : '') + '">' + t + '</i>' : t).join(' ') + '</span>';
}
// Equations with coefficients, like "y = 3x − 5": every x and y becomes a variable. Plain text only (no HTML inside).
const it = s => String(s).replace(/[xy]/g, c => '<i class="v' + (c === 'y' ? ' y' : '') + '">' + c + '</i>');
const mm = s => '<span class="m">' + s + '</span>';
const eq = s => mm(it(s));
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
// A stacked fraction.
const fr = (a, b) => '<span class="gr-fr"><span>' + a + '</span><span>' + b + '</span></span>';
const neg = f => '<span class="gr-nw">−' + f + '</span>';        // a negative fraction: the minus sign stays with it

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

function makeAnswer(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="5"></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// Integer boxes inside a line of text: each {} in html becomes a box. Negatives allowed.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer gr-blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = nf(v); }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// A fraction typed as two boxes: the top number over the bottom number.
const FBX = '<span class="gr-fbx">{}<i></i>{}</span>';
const makeFrac = (host, label, ctx, names) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, names || ['Rise, the top number', 'Run, the bottom number']);
const BOXES = '<span class="m">(</span>{}<span class="m">,</span>{}<span class="m">)</span>';

const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const ZERO = 'A fraction cannot have 0 on the bottom. For a whole-number gradient, put 1 on the bottom.';
const RUN_TOP = 'You have divided the run by the rise. Gradient is rise over run: the change up or down goes on top.';
// Marks a gradient typed as two boxes against rise / run. Any equivalent fraction is right.
// o: { extra(a, b): feedback for this card's own wrong answers, hint: the fallback }
function gradeFrac(bl, rise, run, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return INT; }
  if (b === 0) { bl.mark('bad', [1]); return 'The bottom number is the run, the distance across. These two points are not one above the other, so the run is not 0.'; }
  if (a * run === b * rise) return true;
  bl.mark('bad');
  const own = o.extra && o.extra(a, b);
  if (own) return own;
  if (a * rise === b * run) return RUN_TOP;
  if (a * rise === -b * run) return 'That has the run on top. Gradient is rise over run: the change up or down goes on top. Then check the sign.';
  if (a * run === -b * rise) return rise * run > 0
    ? 'Reading from left to right, this line goes uphill, so its gradient is positive. Subtract in the same order on the top and on the bottom.'
    : 'Reading from left to right, this line goes downhill, so its gradient cannot be positive. Subtract in the same order on the top and on the bottom.';
  return o.hint;
}
// Marks a perpendicular gradient typed as two boxes. The given gradient is p / q, so the answer is −q / p.
// o: { sign: feedback for −m (only the sign changed), flip: for 1/m (only flipped), same: for m itself, hint }
function gradePerp(bl, p, q, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return INT; }
  if (b === 0) { bl.mark('bad', [1]); return ZERO; }
  if (a * p === -b * q) return true;
  bl.mark('bad');
  if (a * q === -b * p) return o.sign;
  if (a * p === b * q) return o.flip;
  if (a * q === b * p) return o.same;
  return o.hint;
}

// The Cartesian plane, in any or all of the four quadrants (from the three unit lessons). A picture unless o.live is set.
// With o.live, points snap to gridline crossings: tap a crossing to place a point, drag a point to move it.
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
// The student's coordinates are never printed while they work: reading them off would give the answer away.
// o: { x: [min, max], y: [min, max], u: drawing units per step, L, R: side margins, h: CSS height, alt: text for screen readers,
//      fixed: [{ p, c: point class, t: label, dx, dy }], live: true, names: ['B'] (one named point per slot), ndx, ndy: where a name sits }
function makePlane(host, o, onChange) {
  const x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
  const ux = o.u || 24, uy = ux;
  const L = o.L || 24, T = 22, R = o.R || 24, B = 20, W = (x1 - x0) * ux, H = (y1 - y0) * uy;
  const X = v => L + (v - x0) * ux, Y = v => T + (y1 - v) * uy;
  const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);       // where the axes sit
  const names = o.names || null, max = names ? names.length : 1;
  const fixed = (o.fixed || []).slice();
  let pts = Array(max).fill(null), locked = !o.live, drag = null, cur = null, msg = '';

  let bg = '<rect class="pp-bg" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>';
  for (let i = x0; i <= x1; i++) bg += '<line class="pp-l" x1="' + X(i) + '" y1="' + T + '" x2="' + X(i) + '" y2="' + (T + H) + '"/>';
  for (let j = y0; j <= y1; j++) bg += '<line class="pp-l" x1="' + L + '" y1="' + Y(j) + '" x2="' + (L + W) + '" y2="' + Y(j) + '"/>';
  bg += '<path class="pp-ax" d="M' + (X(x0) - (x0 < 0 ? 8 : 0)) + ' ' + Y(ay) + 'H' + (X(x1) + 8) + 'M' + X(ax) + ' ' + (Y(y0) + (y0 < 0 ? 8 : 0)) + 'V' + (Y(y1) - 8) + '"/>';
  for (let i = x0; i <= x1; i++) if (i !== ax) bg += '<text class="pp-n" x="' + X(i) + '" y="' + (Y(ay) + 14) + '" text-anchor="middle">' + nf(i) + '</text>';
  for (let j = y0; j <= y1; j++) if (j !== ay) bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(j) + 4) + '" text-anchor="end">' + nf(j) + '</text>';
  bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';
  bg += '<text class="pp-v pp-vx" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">x</text><text class="pp-v pp-vy" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">y</text>';
  const vw = L + W + R, vh = T + H + B;
  const svg = h('<svg class="pp-grid' + (o.live ? ' cg-live' : '') + '" viewBox="0 0 ' + vw + ' ' + vh + '" style="--pp-ar:' + (vw / vh).toFixed(4) + (o.h ? ';--pp-h:' + o.h : '') + '" role="img"' + (o.live ? ' tabindex="0"' : '') + '>' +
    bg + '<g class="pp-under"></g><g class="pp-pts"></g><g class="pp-over"></g></svg>');
  const layer = $('.pp-pts', svg), underG = $('.pp-under', svg), overG = $('.pp-over', svg);
  const wrap = h('<div class="pp-wrap"></div>'), read = h('<div class="pp-read" aria-live="polite"></div>');
  wrap.append(svg);
  if (o.live) wrap.append(read);
  host.append(wrap);

  // A label beside a point. It flips to the left of points near the right-hand edge.
  const lab = (p, text, cls, dx, dy) => {
    const left = dx != null ? dx < 0 : p[0] > x1 - 1.4;
    return '<text class="pp-lb' + (cls ? ' ' + cls : '') + '" x="' + (X(p[0]) + (dx != null ? dx : left ? -10 : 10)) + '" y="' + (Y(p[1]) + (dy != null ? dy : -9)) + '"' + (left ? ' text-anchor="end"' : '') + '>' + text + '</text>';
  };
  const circle = (p, cls, r) => '<circle class="pp-p' + (cls ? ' ' + cls : '') + '" r="' + r + '" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '"/>';
  const placed = () => pts.filter(p => p);
  function draw() {
    layer.innerHTML = fixed.map(f => circle(f.p, f.c == null ? 'b' : f.c, 6) + (f.t ? lab(f.p, f.t, '', f.dx, f.dy) : '')).join('') +
      pts.map((p, i) => p ? circle(p, '', 7) + (names ? lab(p, names[i], 'nm', o.ndx, o.ndy) : '') : '').join('') +
      (cur && !locked ? '<circle class="pp-cur" r="11" cx="' + X(cur[0]) + '" cy="' + Y(cur[1]) + '"/>' : '');
    if (o.live && !locked) read.textContent = msg || (placed().length ? 'Drag the point, or tap another crossing, to move it' : 'Tap a crossing to place ' + (names ? names[0] : 'the point'));
    const n = fixed.length + placed().length;
    svg.setAttribute('aria-label', o.alt || ('Coordinate grid with ' + plural(n, 'point') + (o.live && !locked ? '. Arrow keys move a marker. Enter places a point.' : n ? ': ' + fixed.map(f => f.p).concat(placed()).map(fmt).join(', ') : '')));
  }
  const change = () => { msg = ''; draw(); if (onChange) onChange(placed().length, pts); };
  const note = t => { msg = t; draw(); };
  const loc = e => {
    const m = svg.getScreenCTM(); if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [(p.x - L) / ux + x0, (T + H - p.y) / uy + y0];
  };
  const snap = g => { if (!g) return null; const a = Math.round(g[0]) + 0, b = Math.round(g[1]) + 0; return a >= x0 && a <= x1 && b >= y0 && b <= y1 ? [a, b] : null; };
  // A tap in the middle of a square: the student may be treating the numbers as names for squares, not gridlines.
  const inSquare = g => Math.abs(g[0] - Math.round(g[0])) > 0.32 && Math.abs(g[1] - Math.round(g[1])) > 0.32;
  const at = s => pts.findIndex(p => same(p, s));
  const isFixed = s => fixed.some(f => same(f.p, s));
  function place(s) { pts[0] = s; change(); return 0; }
  if (o.live) {
    svg.addEventListener('pointerdown', e => {
      if (locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const g = loc(e), s = snap(g); if (!s) return;
      e.preventDefault();
      const k = at(s);
      if (k >= 0 && !inSquare(g)) drag = { k };
      else if (inSquare(g)) { note('A point sits where two gridlines cross, not inside a square.'); return; }
      else if (isFixed(s)) return;
      else drag = { k: place(s) };
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    });
    svg.addEventListener('pointermove', e => {
      if (!drag || locked) return;
      const s = snap(loc(e)); if (!s || at(s) >= 0 || isFixed(s)) return;
      pts[drag.k] = s; change();
    });
    const end = () => { drag = null; };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    svg.addEventListener('keydown', e => {
      if (locked) return;
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (step) {
        e.preventDefault();
        cur = cur ? [Math.min(x1, Math.max(x0, cur[0] + step[0])), Math.min(y1, Math.max(y0, cur[1] + step[1]))] : [ax, ay];
        draw();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); e.stopPropagation();          // Enter here places a point; it must not press Check
        if (!cur) { cur = [ax, ay]; draw(); return; }
        if (at(cur) < 0 && !isFixed(cur)) place(cur.slice());
      }
    });
    svg.addEventListener('blur', () => { if (cur) { cur = null; draw(); } });
  }
  draw();
  return {
    svg, X, Y, fixed, lab, circle, box: { x0, x1, y0, y1 },
    pts: () => pts.map(p => p ? p.slice() : null),
    set(a) { pts = Array(max).fill(null); a.forEach((p, i) => { pts[i] = p.slice(); }); msg = ''; draw(); },
    lock() { locked = true; cur = null; svg.classList.remove('cg-live'); read.textContent = ''; draw(); },
    redraw: draw,
    under(s) { underG.insertAdjacentHTML('beforeend', s); },
    over(s) { overG.insertAdjacentHTML('beforeend', s); }
  };
}

/* ---------- drawing helpers for a plane pl ---------- */
// A straight segment: blue (the one being studied) unless cls is 'v' (a second line, purple).
const seg = (pl, a, b, cls) => '<line class="gr-ln' + (cls ? ' ' + cls : '') + '" x1="' + pl.X(a[0]) + '" y1="' + pl.Y(a[1]) + '" x2="' + pl.X(b[0]) + '" y2="' + pl.Y(b[1]) + '"/>';
// The whole line through A and B, cut off at the edges of the grid.
function fullLine(pl, A, B, cls) {
  const b = pl.box, dx = B[0] - A[0], dy = B[1] - A[1];
  let t0 = -1e9, t1 = 1e9;
  const cut = (p, d, lo, hi) => { if (!d) return; const m = (lo - p) / d, n = (hi - p) / d; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); };
  cut(A[0], dx, b.x0, b.x1); cut(A[1], dy, b.y0, b.y1);
  return seg(pl, [A[0] + t0 * dx, A[1] + t0 * dy], [A[0] + t1 * dx, A[1] + t1 * dy], cls);
}
// The rise-and-run triangle from A to B: across first, then up or down. t: [label for the run, label for the rise].
// above = true puts the run label above its side (for downhill lines, where the triangle sits above the line).
function tri(pl, A, B, t, above, shift) {
  let s = '<path class="pp-gd" d="M' + pl.X(A[0]) + ' ' + pl.Y(A[1]) + 'H' + pl.X(B[0]) + 'V' + pl.Y(B[1]) + '"/>';
  if (t && t[0]) s += '<text class="pp-st" x="' + (pl.X((A[0] + B[0]) / 2) + (shift || 0)) + '" y="' + (pl.Y(A[1]) + (above ? -7 : 16)) + '" text-anchor="middle">' + t[0] + '</text>';
  if (t && t[1]) s += '<text class="pp-st" x="' + (pl.X(B[0]) + 6) + '" y="' + (pl.Y((A[1] + B[1]) / 2) + 4) + '">' + t[1] + '</text>';
  return s;
}
// A length written beside the middle of a segment. side: -1 puts it to the left, 1 to the right.
const segLab = (pl, a, b, text, side, dy) => '<text class="cg-len" x="' + (pl.X((a[0] + b[0]) / 2) + (side || -1) * 9) + '" y="' + (pl.Y((a[1] + b[1]) / 2) + (dy || -7)) + '" text-anchor="' + ((side || -1) < 0 ? 'end' : 'start') + '">' + text + '</text>';
// The two shorter sides of a rise-and-run triangle, through the grid points given. Drawn solid so a side lying on an axis still shows.
const legs = (pl, pts) => '<path class="pq-leg" d="M' + pts.map(p => pl.X(p[0]) + ' ' + pl.Y(p[1])).join('L') + '"/>';
// A label at grid point p, moved dx, dy drawing units. anchor: start (default), middle or end.
const lbl = (pl, p, t, dx, dy, anchor) => '<text class="pp-st" x="' + (pl.X(p[0]) + (dx || 0)) + '" y="' + (pl.Y(p[1]) + (dy || 0)) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + t + '</text>';
// The small square that marks a right angle at P, between the directions u and v.
function rightAngle(pl, P, u, v, s) {
  s = s || 0.32;
  const n = w => { const k = s / Math.hypot(w[0], w[1]); return [w[0] * k, w[1] * k]; };
  const a = n(u), b = n(v), q = p => pl.X(p[0]) + ' ' + pl.Y(p[1]);
  return '<path class="pq-ra" d="M' + q([P[0] + a[0], P[1] + a[1]]) + 'L' + q([P[0] + a[0] + b[0], P[1] + a[1] + b[1]]) + 'L' + q([P[0] + b[0], P[1] + b[1]]) + '"/>';
}
// A still picture of a plane. draw(pl) may add to it with pl.under() and pl.over().
function stillPlane(o, draw) {
  const d = document.createElement('div');
  const pl = makePlane(d, o);
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}
// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
// A labelled point for a plane. c: 'b' blue (on the line being studied), 'v' purple, '' ink, 'ok' green.
const UL = { dx: -10, dy: -9 }, UR = { dx: 10, dy: -9 }, LT = { dx: -11, dy: 5 }, DR = { dx: 10, dy: 19 }, DL = { dx: -10, dy: 19 };
const dot = (p, t, pos, c) => Object.assign({ p, t, c: c == null ? 'b' : c }, pos || UL);

// The two points as a table, with the change in each coordinate underneath (from the gradient lesson).
// o: { ask: true (a row of ? for the changes), ch: true (the changes, worked out) }
function ptsTable(A, B, o) {
  o = o || {};
  const sg = v => (v > 0 ? '+' : '') + nf(v);
  const row = (name, p) => '<tr><th>' + name + '</th><td>' + nf(p[0]) + '</td><td>' + nf(p[1]) + '</td></tr>';
  const ch = o.ch ? '<tr><th>Change</th><td class="ok">' + sg(B[0] - A[0]) + '<small>run</small></td><td class="ok">' + sg(B[1] - A[1]) + '<small>rise</small></td></tr>'
    : o.ask ? '<tr><th>Change</th><td class="ask">?</td><td class="ask">?</td></tr>' : '';
  return '<table class="tov gr-pt"><thead><tr><th></th><th>' + mx('x') + '</th><th>' + mx('y') + '</th></tr></thead><tbody>' + row('First point', A) + row('Second point', B) + ch + '</tbody></table>';
}

/* ---------- the pictures and numbers for each question ---------- */
const DM = 'distance-and-midpoint', GR = 'gradient', PP = 'parallel-and-perpendicular';
const O = [0, 0];
const G_ONLY = '<span class="m">gradient =</span>';

// Q1: distance from A (−4, −1) to B (8, 4). Across 12, up 5, distance 13.
const P1 = { x: [-5, 9], y: [-2, 5] }, A1 = [-4, -1], B1 = [8, 4];
const dots1 = () => [dot(A1, 'A (−4, −1)', DR, ''), dot(B1, 'B (8, 4)', UL, '')];
const done1 = pl => tri(pl, A1, B1, ['12', '5']) + segLab(pl, A1, B1, '13');

// Q2: gradient through (−2, 5) and (4, 1). Rise −4, run 6.
const P2 = { x: [-3, 6], y: [-1, 6], L: 46 }, A2 = [-2, 5], B2 = [4, 1];
const dots2 = () => [dot(A2, '(−2, 5)', LT), dot(B2, '(4, 1)', UR)];
const done2 = pl => tri(pl, A2, B2, ['run 6', 'rise −4'], true);

// Q3: y = 4 − 2x (blue) and the parallel line y = −2x − 1 (purple).
const P3 = { x: [-3, 4], y: [-3, 5], u: 22 };
const blue3 = pl => fullLine(pl, [0, 4], [1, 2]);
const par3 = pl => fullLine(pl, [0, -1], [1, -3], 'v');
const E3 = 'y = 4 − 2x', E3P = 'y = −2x − 1';
const E3H = mm(it('y = ') + fr(it('x'), 2) + ' + 4');

// Q4: midpoint of A (−3, 7) and B (5, 1) is (1, 4).
const P4 = { x: [-4, 7], y: [0, 8], L: 70 }, A4 = [-3, 7], B4 = [5, 1], M4 = [1, 4];
const dots4 = () => [dot(A4, 'A (−3, 7)', LT, ''), dot(B4, 'B (5, 1)', UR, '')];
const mid4 = () => dot(M4, '(1, 4)', UR, 'ok');

// Q5: Mia's line through (1, 2) and (4, 8). Rise 6, run 3.
const A5 = [1, 2], B5 = [4, 8];

// Q6: gradient 3/4 (blue) and its perpendicular, gradient −4/3 (purple).
const P6 = { x: [-4, 5], y: [-1, 5], u: 26, L: 46, R: 44 }, T6 = [4, 3], N6 = [-3, 4];
const blue6 = pl => fullLine(pl, O, T6) + legs(pl, [O, [4, 0], T6]) + lbl(pl, [2.7, 0], 'run 4', 0, -7, 'middle') + lbl(pl, [4, 1.5], 'rise 3', 8, 4);
const perp6 = pl => fullLine(pl, O, N6, 'v') + legs(pl, [N6, [-3, 0], O]) + lbl(pl, [-2, 0], 'run 3', 0, -7, 'middle') + lbl(pl, [-3, 2], 'rise −4', -8, 4, 'end') + rightAngle(pl, O, T6, N6);
const F34 = fr(3, 4), F43 = fr(4, 3);

// Q7: M (2, 3) is the midpoint of AB and A is (−1, 5), so B is (5, 1).
const P7 = { x: [-2, 6], y: [-1, 6], u: 30, L: 70, R: 44 }, A7 = [-1, 5], M7 = [2, 3], B7 = [5, 1];
const dots7 = () => [dot(A7, 'A (−1, 5)', LT, ''), dot(M7, 'M (2, 3)', UR, '')];
const done7 = pl => seg(pl, M7, B7) + tri(pl, A7, M7, ['3', '2'], true) + tri(pl, M7, B7, ['3', '2'], false, 12);

// Q8: the horizontal line through (−2, 3) and (4, 3).
const P8 = { x: [-3, 6], y: [-1, 5], L: 52 }, A8 = [-2, 3], B8 = [4, 3];
const dots8 = () => [dot(A8, '(−2, 3)', UL), dot(B8, '(4, 3)', UR)];
const done8 = pl => '<text class="pp-st" x="' + pl.X(1) + '" y="' + (pl.Y(3) + 18) + '" text-anchor="middle">run 6</text><text class="pp-st" x="' + (pl.X(4) + 9) + '" y="' + (pl.Y(3) + 18) + '">rise 0</text>';

// Q9: line 1 through (−3, −1) and (3, 3), gradient 2/3; line 2 through (0, 4) and (2, 1), gradient −3/2.
const P9 = { x: [-4, 4], y: [-2, 5], u: 22 }, L1A = [-3, -1], L1B = [3, 3], L2A = [0, 4], L2B = [2, 1];
function linesTable(done) {
  const row = (n, a, b, g) => '<tr><th>' + n + '</th><td>' + fmt(a) + '</td><td>' + fmt(b) + '</td>' + (done ? '<td class="ok">' + g + '</td>' : '') + '</tr>';
  return '<table class="tov cg-lt"><thead><tr><th></th><th colspan="2">passes through</th>' + (done ? '<th>gradient</th>' : '') + '</tr></thead><tbody>' +
    row('Line 1', L1A, L1B, fr(4, 6) + ' = ' + fr(2, 3)) + row('Line 2', L2A, L2B, neg(fr(3, 2))) + '</tbody></table>';
}

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  bridge: true,
  prompt: 'Level Check: Coordinate geometry',
  sub: 'There are 9 questions, mixed from Distance and midpoint, Gradient, and Parallel and perpendicular lines. After two tries, the check shows the answer and moves on.'
},

/* 2: distance with negative coordinates (target: adding the across and the up) */ {
  from: DM,
  prompt: 'How far is it in a straight line from A ' + pt(A1) + ' to B ' + pt(B1) + '?',
  sub: 'The answer is a whole number.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: dots1() }, P1), pl => pl.under(seg(pl, A1, B1) + done1(pl))), 17, [
    'Across: from −4 to 8 is ' + mx('8 − (−4) = 12') + '. Up: from −1 to 4 is ' + mx('4 − (−1) = 5') + '.',
    'Pythagoras: ' + mx('12² + 5² = 144 + 25 = 169') + ', and ' + mx('√169 = 13') + '. Adding 12 + 5 = 17 would measure the trip around the corner.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(14rem,31vh)', fixed: dots1() }, P1));
    pl.under(seg(pl, A1, B1));
    const ans = makeAnswer(ctl, 'Distance from A to B:', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 13) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 17) return '17 is 12 + 5. That is how far it is across and then up, around the corner. The straight line cuts the corner, so it is shorter. Which rule links the three sides of a right-angled triangle?';
        if (v === 5) return '5 comes from 8 − 4 and 4 − 1: 4 across and 3 up. But A is at ' + pt(A1) + ', on the other side of zero both ways. Count the steps on the grid from −4 to 8, and from −1 to 4.';
        if (v === 169) return '169 is 12² + 5², the square of the distance. Which number, squared, makes 169?';
        if (v === 60) return '60 is 12 × 5. Pythagoras squares each short side, then adds: 12² + 5².';
        if (v === 34) return '34 is 2 × 12 + 2 × 5. Squaring is not doubling: 12² means 12 × 12.';
        if (v === 7) return '7 is 12 − 5. The straight line is the longest side of the triangle, so it is longer than either short side.';
        if (v <= 12) return 'From A to B is 12 across, and the straight line is the longest side of the triangle. It has to be longer than 12.';
        return 'Count the steps across from A to B, then the steps up. Square each one, add the squares, and take the square root.';
      },
      win: () => 'Across 12 and up 5: ' + mx('12² + 5² = 169') + ' and ' + mx('√169 = 13') + '. The straight line is 13 units, shorter than the 17 units around the corner.',
      won() { ans.mark('good'); ans.lock(); pl.under(done1(pl)); },
      solve() { ans.set(13); }
    };
  }
},

/* 3: gradient of a downhill line from two points (target: the sign, and subtracting past zero) */ {
  from: GR,
  prompt: 'This line passes through ' + pt(A2) + ' and ' + pt(B2) + '. What is its gradient?',
  sub: 'Type it as a fraction: the rise over the run.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: dots2() }, P2), pl => pl.under(fullLine(pl, A2, B2) + done2(pl))), 13, [
    'Rise = change in ' + mx('y') + ' = ' + mx('1 − 5 = −4') + '. Run = change in ' + mx('x') + ' = ' + mx('4 − (−2) = 6') + '.',
    'Gradient = ' + fr('−4', 6) + ' = ' + neg(fr(2, 3)) + '. The line goes downhill from left to right, which matches the negative sign.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(14rem,31vh)', fixed: dots2(), alt: 'Coordinate grid with a line through (−2, 5) and (4, 1)' }, P2));
    pl.under(fullLine(pl, A2, B2));
    const bl = makeFrac(ctl, G_ONLY, ctx);
    return {
      check() {
        return gradeFrac(bl, -4, 6, {
          extra(a, b) {
            if (Math.abs(a) === 4 && Math.abs(b) === 2) return '2 is 4 − 2. But the first point is at −2, on the other side of zero. Count the steps across from −2 to 4, or work out ' + mx('4 − (−2)') + '.';
            if (a === -4) return 'The rise is right. The run is the change in ' + mx('x') + ', from −2 to 4.';
            if (b === 6 && a !== 4) return 'The run is right. The rise is the change in ' + mx('y') + ', from 5 down to 1. Going down counts as a negative rise.';
          },
          hint: 'Subtract in the same order each time: the rise is ' + mx('1 − 5') + ' and the run is ' + mx('4 − (−2)') + '. Then put the rise over the run.'
        });
      },
      win: () => 'Gradient = ' + fr('−4', 6) + ' = ' + neg(fr(2, 3)) + '. The rise is ' + mx('1 − 5 = −4') + ' and the run is ' + mx('4 − (−2) = 6') + '. A downhill line has a negative gradient.',
      won() { bl.mark('good'); bl.lock(); pl.under(done2(pl)); },
      solve() { bl.set([-4, 6]); }
    };
  }
},

/* 4: parallel lines have equal gradients, wherever the gradient is written */ {
  from: PP,
  prompt: 'The blue line is ' + eq(E3) + '. Which of these lines is parallel to it?',
  why: () => whyBox(stillPlane(Object.assign({ alt: 'Two parallel lines with gradient −2' }, P3), pl => pl.under(par3(pl) + blue3(pl))), 11, [
    'The gradient is the number that multiplies ' + mx('x') + ', sign included. In ' + eq(E3) + ' that is −2. The 4 only says where the line crosses the ' + mx('y') + '-axis.',
    eq(E3P) + ' also goes down 2 for every 1 across, so the gap between the two lines never changes. Equal gradients: parallel.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(15rem,33vh)', alt: 'Coordinate grid with the line y = 4 − 2x' }, P3));
    pl.under(blue3(pl));
    const ch = makeChoices(ctl, [eq('y = 2x + 4'), eq(E3P), E3H, eq('y = 4x − 2')], ctx);
    ch.wrap.classList.add('gr-four');
    const why = [
      eq('y = 2x + 4') + ' uses the same numbers, but its gradient is 2: it goes uphill. The blue line goes downhill, so the two lines cross. Which number multiplies ' + mx('x') + ' in the blue line’s equation, sign included?',
      '',
      fr(it('x'), 2) + ' is half of ' + mx('x') + ', so this line goes up 1 for every 2 across. The blue line goes down 2 for every 1 across. Sharing the 4 only means they cross the ' + mx('y') + '-axis at the same place.',
      'In ' + eq(E3) + ' the 4 is where the line crosses the ' + mx('y') + '-axis. The gradient is the number that multiplies ' + mx('x') + ', wherever it is written in the equation.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => eq(E3P) + ' has gradient −2, the same as ' + eq(E3) + '. Equal gradients mean the lines never meet. It is drawn in purple.',
      won() { ch.mark(1, 'good'); ch.lock(); pl.under(par3(pl)); },
      solve() { ch.set([1]); }
    };
  }
},

/* 5: midpoint as the average (target: halving the difference) */ {
  from: DM,
  prompt: 'Find the midpoint of A ' + pt(A4) + ' and B ' + pt(B4) + '.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: dots4().concat([mid4()]) }, P4), pl => pl.under(seg(pl, A4, B4))), 13, [
    'Average the ' + mx('x') + '-coordinates: ' + mx('(−3 + 5) ÷ 2 = 2 ÷ 2 = 1') + '. Average the ' + mx('y') + '-coordinates: ' + mx('(7 + 1) ÷ 2 = 8 ÷ 2 = 4') + '.',
    'The midpoint is ' + pt(M4) + '. Half the differences, 4 and 3, are only the steps from A to the midpoint: 4 across and 3 down.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(15rem,33vh)', fixed: dots4() }, P4));
    pl.under(seg(pl, A4, B4));
    const bl = makeBlanks(ctl, '<span>The midpoint is</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
    return {
      check() {
        const v = bl.vals();
        if (same(v, M4)) return true;
        if (v.some(isNaN)) { bl.mark('bad'); return INT; }
        if (Math.abs(v[0]) === 4 && Math.abs(v[1]) === 3) { bl.mark('bad'); return 'You halved the differences: 8 ÷ 2 and 6 ÷ 2. Those are the steps from one end to the midpoint, not its coordinates. What do you do to two numbers to find their average?'; }
        if (v[0] === 2 && v[1] === 8) { bl.mark('bad'); return 'Those are the sums −3 + 5 and 7 + 1. An average has one more step.'; }
        if (v[0] !== M4[0]) {
          bl.mark('bad', [0]);
          if (Math.abs(v[0]) === 4) return 'The first number is half the difference between −3 and 5. For an average, add the two ' + mx('x') + '-coordinates, then halve.';
          if (v[0] === -1) return 'Check the sign of the first number. −3 + 5 is above zero, and so is half of it.';
          if (v[0] === 2) return 'The first number is −3 + 5. Halve it to finish the average.';
          if (Math.abs(v[0]) === 8) return 'The first number is the gap between −3 and 5. The midpoint’s ' + mx('x') + '-coordinate is the number halfway between them.';
          return 'Check the first number. Add the ' + mx('x') + '-coordinates −3 and 5, then halve.';
        }
        bl.mark('bad', [1]);
        if (Math.abs(v[1]) === 3) return 'The second number is half the difference between 7 and 1. For an average, add the two ' + mx('y') + '-coordinates, then halve.';
        if (v[1] === 8) return 'The second number is 7 + 1. Halve it to finish the average.';
        if (Math.abs(v[1]) === 6) return 'The second number is the gap between 7 and 1. The midpoint’s ' + mx('y') + '-coordinate is the number halfway between them.';
        return 'The first number is right. For the second, add the ' + mx('y') + '-coordinates 7 and 1, then halve.';
      },
      win: () => mx('(−3 + 5) ÷ 2 = 1') + ' and ' + mx('(7 + 1) ÷ 2 = 4') + ', so the midpoint is ' + pt(M4) + '. It is 4 across and 3 down from A, and the same again to B.',
      won() { bl.mark('good'); bl.lock(); pl.fixed.push(mid4()); pl.redraw(); },
      solve() { bl.set(M4); }
    };
  }
},

/* 6: rise over run, not run over rise (target: the upside-down gradient) */ {
  from: GR,
  prompt: 'Mia finds the gradient of the line through ' + pt(A5) + ' and ' + pt(B5) + '. She writes ' + fr('4 − 1', '8 − 2') + ' = ' + fr(1, 2) + '. What is the gradient really?',
  why: () => whyBox(stillPlane({ x: [-1, 6], y: [-1, 9], u: 20, L: 44, fixed: [dot(A5, '(1, 2)', DR), dot(B5, '(4, 8)')], alt: 'Coordinate grid with a line through (1, 2) and (4, 8)' },
    pl => pl.under(fullLine(pl, A5, B5) + tri(pl, A5, B5, ['run 3', 'rise 6'], true, 8))), 9.5, [
    'Rise = change in ' + mx('y') + ' = ' + mx('8 − 2 = 6') + '. Run = change in ' + mx('x') + ' = ' + mx('4 − 1 = 3') + '. Gradient = ' + fr(6, 3) + ' = 2.',
    'Mia’s ' + fr(1, 2) + ' would climb only 1 for every 2 across. This line climbs 2 for every 1 across: swapping the rise and the run gives a different line.'
  ]),
  build(stage, ctl, ctx) {
    const box = h('<div class="gr-box"></div>');
    stage.append(box);
    const draw = o => { box.innerHTML = ptsTable(A5, B5, o); };
    draw({ ask: true });
    const bl = makeFrac(ctl, G_ONLY, ctx);
    return {
      check() {
        return gradeFrac(bl, 6, 3, {
          extra(a, b) {
            if (a * 6 === b * 3) return 'That is Mia’s answer. From ' + pt(A5) + ' to ' + pt(B5) + ' the line climbs 6 while it goes only 3 across, so it is steeper than that. Which change belongs on top?';
            if (a === 6 && b !== -3) return 'The rise is right. The run is the change in ' + mx('x') + ', from 1 to 4.';
            if (b === 3 && a !== -6) return 'The run is right. The rise is the change in ' + mx('y') + ', from 2 to 8.';
          },
          hint: 'Mia’s two differences, 3 and 6, are right. Decide which one is the rise, the change in ' + mx('y') + ', and put it on top.'
        });
      },
      win: () => 'Gradient = ' + fr(6, 3) + ' = 2. Mia wrote run over rise. The rise, ' + mx('8 − 2 = 6') + ', goes on top and the run, ' + mx('4 − 1 = 3') + ', goes on the bottom.',
      won() { bl.mark('good'); bl.lock(); draw({ ch: true }); },
      solve() { bl.set([6, 3]); }
    };
  }
},

/* 7: perpendicular gradient: flip and change the sign (target: doing only one of the two) */ {
  from: PP,
  prompt: 'The blue line has gradient ' + F34 + '. What is the gradient of a line perpendicular to it?',
  why: () => whyBox(stillPlane(Object.assign({ alt: 'A line with gradient three quarters and a perpendicular line with gradient negative four thirds' }, P6), pl => pl.under(perp6(pl) + blue6(pl))), 14, [
    'Give the blue triangle a quarter turn: its 4 across and 3 up become 3 across and 4 down. The purple line has gradient ' + fr('−4', 3) + '.',
    'Check: ' + mm(F34 + ' × ' + neg(F43) + ' = ' + fr('−12', 12) + ' = −1') + '. Changing only the sign gives ' + neg(fr(9, 16)) + ', and only flipping gives 1.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(13.5rem,30vh)', alt: 'Coordinate grid with a line through (0, 0) and (4, 3)' }, P6));
    pl.under(blue6(pl));
    const bl = makeFrac(ctl, '<span class="m">perpendicular gradient =</span>', ctx, ['The top number', 'The bottom number']);
    return {
      check() {
        return gradePerp(bl, 3, 4, {
          sign: 'You changed the sign but did not flip the fraction. Check by multiplying: ' + mm(F34 + ' × ' + neg(F34) + ' = ' + neg(fr(9, 16))) + ', not −1.',
          flip: 'You flipped the fraction but did not change the sign. Check by multiplying: ' + mm(F34 + ' × ' + F43 + ' = 1') + ', not −1. Two uphill lines cannot meet at a right angle.',
          same: 'That is the blue line’s own gradient, which gives a parallel line. A perpendicular line needs a gradient that multiplies with ' + F34 + ' to make −1.',
          hint: 'Do two things to ' + F34 + ': flip the fraction, and change its sign. Then check that the two gradients multiply to −1.'
        });
      },
      win: () => neg(F43) + '. Flip ' + F34 + ' to get ' + F43 + ', and change the sign. Check: ' + mm(F34 + ' × ' + neg(F43) + ' = −1') + '. The perpendicular line is drawn in purple.',
      won() { bl.mark('good'); bl.lock(); pl.under(perp6(pl)); },
      solve() { bl.set([-4, 3]); }
    };
  }
},

/* 8: working backwards from a midpoint */ {
  from: DM,
  prompt: 'M ' + pt(M7) + ' is the midpoint of AB, and A is ' + pt(A7) + '. Place B.',
  sub: 'Tap a crossing to place B, or drag it.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: dots7().concat([dot(B7, 'B (5, 1)', UR, 'ok')]) }, P7), pl => pl.under(seg(pl, A7, M7) + done7(pl))), 13, [
    'From A to M is 3 across and 2 down. M is the middle, so the same step again from M reaches B: ' + mx('(2 + 3, 3 − 2) = (5, 1)') + '.',
    'Check with the average: ' + mx('(−1 + 5) ÷ 2 = 2') + ' and ' + mx('(5 + 1) ÷ 2 = 3') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ live: true, names: ['B'], ndx: 10, ndy: -9, h: 'min(15rem,33vh)', fixed: dots7() }, P7), n => ctx.touch(n === 1));
    pl.under(seg(pl, A7, M7));
    return {
      check() {
        const p = pl.pts()[0];
        if (same(p, B7)) return true;
        if (same(p, [4, 6])) return 'Your B doubles M’s coordinates. That would work only if A were at the origin, but A is ' + pt(A7) + '.';
        if (same(p, [5, 5])) return 'Your B is the right distance across, but it is level with A. From A to M the line drops 2. What must it do from M to B?';
        if (p[0] !== B7[0]) return 'Test your B. Its ' + mx('x') + '-coordinate is ' + nf(p[0]) + ', and halfway between −1 and ' + nf(p[0]) + ' is ' + nf((-1 + p[0]) / 2) + '. For M to be the midpoint, that has to be 2.';
        return 'B is the right distance across. Now test its height: halfway between 5 and ' + nf(p[1]) + ' is ' + nf((5 + p[1]) / 2) + ', and for M to be the midpoint that has to be 3.';
      },
      win: () => 'From A to M is 3 across and 2 down, so the same step again lands on B ' + pt(B7) + '. Check: ' + mx('(−1 + 5) ÷ 2 = 2') + ' and ' + mx('(5 + 1) ÷ 2 = 3') + '.',
      won() { pl.lock(); pl.under(done7(pl)); },
      solve() { pl.set([B7]); }
    };
  }
},

/* 9: a horizontal line has gradient 0, not "no gradient" */ {
  from: GR,
  prompt: 'This line passes through ' + pt(A8) + ' and ' + pt(B8) + '. What is its gradient?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: dots8() }, P8), pl => pl.under(fullLine(pl, A8, B8) + done8(pl))), 14, [
    'The run is ' + mx('4 − (−2) = 6') + '. Both points are at height 3, so the rise is ' + mx('3 − 3 = 0') + '.',
    'Gradient = ' + fr(0, 6) + ' = 0: zero shared between 6 is still zero. An undefined gradient needs a run of 0, like ' + fr(6, 0) + ', and that is a vertical line.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(13.5rem,30vh)', fixed: dots8(), alt: 'Coordinate grid with a horizontal line through (−2, 3) and (4, 3)' }, P8));
    pl.under(fullLine(pl, A8, B8));
    const ch = makeChoices(ctl, ['0', '3', '6', 'It has no gradient'], ctx);
    ch.wrap.classList.add('gr-four');
    const why = [
      '',
      '3 is the height of the line, the ' + mx('y') + '-coordinate of both points. The gradient uses the change in height from one point to the other.',
      '6 is the run, the distance across from −2 to 4. The run goes on the bottom of the fraction. What is the rise?',
      'A line has no gradient when its run is 0, because nothing can be divided by 0. Here the run is 6. Which of the two changes is 0 for this line?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 0) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Gradient = ' + fr(0, 6) + ' = 0. Both points are at height 3, so the rise is 0. A horizontal line has gradient 0. It is a vertical line, with a run of 0, that has no gradient.',
      won() { ch.mark(0, 'good'); ch.lock(); pl.under(done8(pl)); },
      solve() { ch.set([0]); }
    };
  }
},

/* 10: parallel, perpendicular or neither, from coordinates alone */ {
  from: PP,
  prompt: 'Line 1 passes through ' + pt(L1A) + ' and ' + pt(L1B) + '. Line 2 passes through ' + pt(L2A) + ' and ' + pt(L2B) + '. How are the two lines related?',
  sub: 'Find the gradient of each line first.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [dot(L1A, ''), dot(L1B, ''), dot(L2A, '', null, 'v'), dot(L2B, '', null, 'v')], alt: 'Line 1 through (−3, −1) and (3, 3) and line 2 through (0, 4) and (2, 1), meeting at a right angle' }, P9),
    pl => pl.under(fullLine(pl, L2A, L2B, 'v') + fullLine(pl, L1A, L1B) + rightAngle(pl, [18 / 13, 25 / 13], [3, 2], [-2, 3]))), 11, [
    'Line 1: rise ' + mx('3 − (−1) = 4') + ' and run ' + mx('3 − (−3) = 6') + ', gradient ' + fr(4, 6) + ' = ' + fr(2, 3) + '. Line 2: rise ' + mx('1 − 4 = −3') + ' and run ' + mx('2 − 0 = 2') + ', gradient ' + neg(fr(3, 2)) + '.',
    'Multiply: ' + mm(fr(2, 3) + ' × ' + neg(fr(3, 2)) + ' = ' + fr('−6', 6) + ' = −1') + '. A product of −1 means the lines meet at a right angle.'
  ]),
  build(stage, ctl, ctx) {
    const box = h('<div class="gr-box"></div>');
    stage.append(box);
    box.innerHTML = linesTable(false);
    const ch = makeChoices(ctl, ['Parallel', 'Perpendicular', 'Neither'], ctx);
    ch.wrap.classList.add('gr-three');
    const why = [
      'Parallel lines have equal gradients. Line 1 rises ' + mx('3 − (−1)') + ' over a run of ' + mx('3 − (−3)') + '. Line 2 rises ' + mx('1 − 4') + ' over a run of ' + mx('2 − 0') + '. Are the two gradients equal?',
      '',
      'The gradients are not equal, so the lines are not parallel. There is a second test before you decide: multiply the two gradients together.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Perpendicular. Line 1 has gradient ' + fr(4, 6) + ' = ' + fr(2, 3) + ' and line 2 has gradient ' + neg(fr(3, 2)) + '. Their product is ' + mm(fr(2, 3) + ' × ' + neg(fr(3, 2)) + ' = −1') + '.',
      won() { ch.mark(1, 'good'); ch.lock(); box.innerHTML = linesTable(true); },
      solve() { ch.set([1]); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
