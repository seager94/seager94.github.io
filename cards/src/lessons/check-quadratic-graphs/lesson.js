/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const num = s => { s = String(s).trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
const same = (v, a, b) => (v[0] === a && v[1] === b) || (v[0] === b && v[1] === a);

// "x^2 − 7x + 10 = 0" -> maths markup. x is blue, y is purple, any other letter stays ink. ^2 becomes a raised 2.
// Plain text only: do not pass HTML through it.
function mx(s) {
  return '<span class="m">' + String(s).replace(/([a-z])|\^(\d)/g, (m, c, d) => d ? '<sup>' + d + '</sup>'
    : '<i class="v' + (c === 'y' ? ' y' : c === 'x' ? '' : ' p') + '">' + c + '</i>') + '</span>';
}
// One bracket of a factorised quadratic, named by the x-value that makes it 0: br(5) is (x − 5), br(−2) is (x + 2), br(0) is x.
const br = r => r === 0 ? 'x' : '(x ' + (r > 0 ? '− ' + r : '+ ' + (-r)) + ')';
// The same bracket with a number t in place of x: subs(2, −2) is (2 + 2).
const subs = (t, r) => '(' + nf(t) + (r > 0 ? ' − ' + r : ' + ' + (-r)) + ')';
// x^2 + bx + c as text, and the same thing with a number t in place of x.
const sgn = n => (n > 0 ? ' + ' : ' − ') + Math.abs(n);
const poly = (b, c) => 'x^2' + (b ? (b > 0 ? ' + ' : ' − ') + (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'x' : '') + (c ? sgn(c) : '');
const par = t => t < 0 ? '(' + nf(t) + ')' : String(t);
const subQ = (t, b, c) => par(t) + '^2' + (b ? (b > 0 ? ' + ' : ' − ') + (Math.abs(b) === 1 ? '' : Math.abs(b) + ' × ') + par(t) : '') + (c ? sgn(c) : '');
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const sqm = n => '<span class="m">(' + nf(n) + ')<sup>2</sup></span>';      // (−3) squared
const NARROW = () => window.matchMedia('(max-width:34rem)').matches;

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
    node: wrap,
    sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

// Integer boxes inside a line of text: each {} in html becomes a box. Negatives allowed.
// names: a screen-reader name for each box. onInput: called whenever a box changes.
function makeBlanks(host, html, ctx, names, onInput) {
  const row = h('<div class="answer pp-blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); if (onInput) onInput(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  return {
    node: row,
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = nf(v); }); if (onInput) onInput(); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

// A table for the Why? panels: every cell is HTML, column ok is shaded.
const workTable = (heads, rows, ok) => '<table class="tbl v gq-w"><tr>' + heads.map(x => '<th>' + x + '</th>').join('') + '</tr>' +
  rows.map(r => '<tr>' + r.map((c, j) => '<td' + (j === ok ? ' class="ok"' : '') + '>' + c + '</td>').join('') + '</tr>').join('') + '</table>';

// Table of values (from growing-patterns). given[i] fills column i; every other column gets a box to type in.
// o.heads: the two row labels; o.name: what a box holds, for screen readers. Negative numbers are allowed.
function makeTable(host, xs, given, ctx, o) {
  // On a narrow screen the table stands upright, one row per x-value, so it fits the width.
  const up = NARROW();
  const t = up ? h('<table class="tbl v"><tr><th>' + o.heads[0] + '</th><th>' + o.heads[1] + '</th></tr></table>')
               : h('<table class="tbl"><tr><th scope="row">' + o.heads[0] + '</th></tr><tr><th scope="row">' + o.heads[1] + '</th></tr></table>');
  let r1 = t.rows[0], r2 = t.rows[1];
  const boxes = [];
  const td = html => { const c = document.createElement('td'); c.innerHTML = html; return c; };
  const ready = () => boxes.every(b => b.value.trim() !== '');
  xs.forEach((x, i) => {
    if (up) { const r = t.insertRow(); r1 = r2 = r; }
    r1.append(td(nf(x)));
    if (given[i] != null) { r2.append(td(nf(given[i]))); return; }
    const inp = h('<input type="text" autocomplete="off" spellcheck="false" maxlength="4" aria-label="' + o.name + ' ' + nf(x) + '">');
    inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(ready()); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
    const c = td(''); c.append(inp); r2.append(c);
    boxes.push(inp);
  });
  host.append(t);
  return {
    vals: () => boxes.map(b => num(b.value)),
    mark: (k, cls) => boxes[k].classList.add(cls),
    set: arr => arr.forEach((v, k) => { boxes[k].value = nf(v); boxes[k].classList.remove('bad'); }),
    lock: () => boxes.forEach(b => { b.disabled = true; })
  };
}
// A finished table laid across the page.
const stillTable = (xs, ys) => '<table class="tbl gq-st"><tr><th scope="row">' + mx('x') + '</th>' + xs.map(v => '<td>' + nf(v) + '</td>').join('') +
  '</tr><tr><th scope="row">' + mx('y') + '</th>' + ys.map(v => '<td>' + nf(v) + '</td>').join('') + '</tr></table>';

// Table of values with its differences underneath, each one sitting between the two values it comes from.
// rows: [{ label, vals, ask, name }]. A row with ask: true is boxes to type in. On a narrow screen it stands upright.
function makeDiffs(host, xs, ys, rows, ctx) {
  const up = NARROW();
  const g = h('<div class="gq-df' + (up ? ' up' : '') + '"></div>');
  if (up) { g.style.gridTemplateColumns = 'repeat(' + (2 + rows.length) + ',auto)'; g.style.gridTemplateRows = 'auto repeat(' + 2 * xs.length + ',1.05rem)'; }
  else g.style.gridTemplateColumns = 'auto repeat(' + 2 * xs.length + ',1.75rem)';
  const boxes = [];
  const put = (line, start, span, html, cls) => {
    const c = h('<div class="gq-c ' + cls + '">' + html + '</div>');
    c.style.gridArea = up ? start + ' / ' + line + ' / span ' + span + ' / auto' : line + ' / ' + start + ' / auto / span ' + span;
    g.append(c);
    return c;
  };
  put(1, 1, 1, mx('x'), 'hd');
  put(2, 1, 1, mx('y'), 'hd');
  xs.forEach((x, i) => { put(1, 2 + 2 * i, 2, nf(x), 'val'); put(2, 2 + 2 * i, 2, nf(ys[i]), 'val'); });
  const ready = () => boxes.every(b => b.value.trim() !== '');
  rows.forEach((r, k) => {
    put(3 + k, 1, 1, r.label, 'hd');
    for (let j = 0; j < xs.length - 1 - k; j++) {
      const c = put(3 + k, 3 + 2 * j + k, 2, r.ask ? '' : '<span>' + nf(r.vals[j]) + '</span>', 'd');
      if (!r.ask) continue;
      const inp = h('<input type="text" autocomplete="off" spellcheck="false" maxlength="4" aria-label="' + r.name + ' ' + (j + 1) + ' of ' + (xs.length - 1 - k) + '">');
      inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(ready()); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
      c.append(inp);
      boxes.push(inp);
    }
  });
  host.append(g);
  return {
    vals: () => boxes.map(b => num(b.value)),
    mark: (k, cls) => boxes[k].classList.add(cls),
    set: arr => arr.forEach((v, k) => { boxes[k].value = nf(v); boxes[k].classList.remove('bad'); }),
    lock: () => boxes.forEach(b => { b.disabled = true; })
  };
}
const stillDiffs = (xs, ys, rows) => { const d = document.createElement('div'); makeDiffs(d, xs, ys, rows); return d.innerHTML; };

// The Cartesian plane (from plotting-points). Points snap to gridline crossings.
// Tap a crossing to place a point, drag a point to move it, tap a point to take it off (when there is more than one).
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
// The student's coordinates are never printed while they work: reading them off would give the answer away.
// o: { x: [min, max], y: [min, max], ux, uy (drawing units per step), xstep, ystep (label every n), yg (a gridline every n up),
//      fixed: [{ p, c: point class, t: label }], max: most points, h: CSS height when the card needs a smaller picture,
//      still: true (a picture only), bare: true (no axis letters), nonum: true (no numbers on the axes) }
function makePlane(host, o, onChange) {
  const x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
  const ux = o.ux || Math.max(20, Math.min(44, Math.round(290 / Math.max(x1 - x0, y1 - y0)))), uy = o.uy || ux;
  const L = 24, T = 22, R = 24, B = 20, W = (x1 - x0) * ux, H = (y1 - y0) * uy;
  const X = v => L + (v - x0) * ux, Y = v => T + (y1 - v) * uy;
  const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);       // where the axes sit
  const xs = o.xstep || 1, ys = o.ystep || 1, yg = o.yg || 1;
  const max = o.max || 1;
  const fixed = (o.fixed || []).map(f => Array.isArray(f) ? { p: f } : f);
  let pts = Array(max).fill(null), locked = !!o.still, drag = null, cur = null, msg = '';

  let bg = '<rect class="pp-bg" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>';
  for (let i = x0; i <= x1; i++) bg += '<line class="pp-l" x1="' + X(i) + '" y1="' + T + '" x2="' + X(i) + '" y2="' + (T + H) + '"/>';
  for (let j = y0; j <= y1; j++) if (j % yg === 0) bg += '<line class="pp-l" x1="' + L + '" y1="' + Y(j) + '" x2="' + (L + W) + '" y2="' + Y(j) + '"/>';
  bg += '<path class="pp-ax" d="M' + (X(x0) - (x0 < 0 ? 8 : 0)) + ' ' + Y(ay) + 'H' + (X(x1) + 8) + 'M' + X(ax) + ' ' + (Y(y0) + (y0 < 0 ? 8 : 0)) + 'V' + (Y(y1) - 8) + '"/>';
  if (!o.nonum) {
    for (let i = x0; i <= x1; i++) if (i !== ax && i % xs === 0) bg += '<text class="pp-n" x="' + X(i) + '" y="' + (Y(ay) + 14) + '" text-anchor="middle">' + nf(i) + '</text>';
    for (let j = y0; j <= y1; j++) if (j !== ay && j % ys === 0) bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(j) + 4) + '" text-anchor="end">' + nf(j) + '</text>';
    bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';
  }
  if (!o.bare) bg += '<text class="pp-v" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">x</text><text class="pp-v" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">y</text>';
  const vw = L + W + R, vh = T + H + B;
  const svg = h('<svg class="pp-grid' + (locked ? ' locked' : '') + '" viewBox="0 0 ' + vw + ' ' + vh + '" style="--pp-ar:' + (vw / vh).toFixed(4) + (o.h ? ';--pp-h:' + o.h : '') + '" role="img"' + (o.still ? '' : ' tabindex="0"') + '>' +
    bg + '<g class="pp-under"></g><g class="pp-live"></g><g class="pp-pts"></g><g class="pp-over"></g></svg>');
  const layer = $('.pp-pts', svg), underG = $('.pp-under', svg), liveG = $('.pp-live', svg), overG = $('.pp-over', svg);
  const wrap = h('<div class="pp-wrap"></div>'), read = h('<div class="pp-read" aria-live="polite"></div>');
  wrap.append(svg);
  if (!o.still) wrap.append(read);
  host.append(wrap);

  // A label beside a point. It flips to the left of points near the right-hand edge.
  const lab = (p, text, cls, dx, dy) => {
    const left = dx != null ? dx < 0 : p[0] > x1 - 1.4;
    return '<text class="pp-lb' + (cls ? ' ' + cls : '') + '" x="' + (X(p[0]) + (dx != null ? dx : left ? -10 : 10)) + '" y="' + (Y(p[1]) + (dy != null ? dy : -9)) + '"' + (left ? ' text-anchor="end"' : '') + '>' + text + '</text>';
  };
  const circle = (p, cls, r) => '<circle class="pp-p' + (cls ? ' ' + cls : '') + '" r="' + r + '" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '"/>';
  const placed = () => pts.filter(p => p);
  function status() {
    if (msg) return msg;
    const n = placed().length;
    if (!n) return 'Tap a crossing to place ' + (max === 1 ? 'the point' : 'a point');
    if (max === 1) return 'Drag the point, or tap another crossing, to move it';
    return n + ' of ' + max + ' placed' + (n === max ? '. Drag a point to move it, or tap it to take it off' : '');
  }
  function draw() {
    layer.innerHTML = fixed.map(f => circle(f.p, f.c == null ? 'fx' : f.c, f.r || 6) + (f.t ? lab(f.p, f.t, '', f.dx, f.dy) : '')).join('') +
      pts.map(p => p ? circle(p, '', 7) : '').join('') +
      (cur && !locked ? '<circle class="pp-cur" r="11" cx="' + X(cur[0]) + '" cy="' + Y(cur[1]) + '"/>' : '');
    if (!locked) read.textContent = status();
    const n = fixed.length + placed().length;
    svg.setAttribute('aria-label', (o.label ? o.label + ' ' : '') + 'Coordinate grid with ' + plural(n, 'point') + (locked ? (n ? ': ' + fixed.map(f => f.p).concat(placed()).map(fmt).join(', ') : '') : '. Arrow keys move a marker. Enter places or removes a point.'));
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
  const at = s => pts.findIndex(p => eq(p, s));
  const isFixed = s => fixed.some(f => eq(f.p, s));
  // Put a point in the first empty slot. Returns the slot, or -1.
  function place(s) {
    const f = pts.findIndex(p => !p);
    if (f >= 0) { pts[f] = s; change(); return f; }
    if (max === 1) { pts[0] = s; change(); return 0; }
    note('Every point is placed. Drag one to move it, or tap it to take it off.');
    return -1;
  }
  if (!o.still) {
    svg.addEventListener('pointerdown', e => {
      if (locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const g = loc(e), s = snap(g); if (!s) return;
      e.preventDefault();
      const k = at(s);
      if (k >= 0 && !inSquare(g)) drag = { k, moved: false };
      else if (inSquare(g)) { note('A point sits where two gridlines cross, not inside a square.'); return; }
      else if (isFixed(s)) return;
      else { const f = place(s); if (f < 0) return; drag = { k: f, moved: true }; }
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    });
    svg.addEventListener('pointermove', e => {
      if (!drag || locked) return;
      const s = snap(loc(e)); if (!s || at(s) >= 0 || isFixed(s)) return;
      pts[drag.k] = s; drag.moved = true; change();
    });
    const end = e => {
      if (!drag) return;
      if (e.type === 'pointerup' && !drag.moved && max > 1 && !locked) { pts[drag.k] = null; change(); }
      drag = null;
    };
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
        const k = at(cur);
        if (k >= 0) { if (max > 1) { pts[k] = null; change(); } }
        else if (!isFixed(cur)) place(cur.slice());
      }
    });
    svg.addEventListener('blur', () => { if (cur) { cur = null; draw(); } });
  }
  draw();
  return {
    svg, X, Y, fixed, lab, circle, box: { x0, x1, y0, y1 },
    pts: () => pts.map(p => p ? p.slice() : null),
    placed: () => placed().map(p => p.slice()),
    set(a) { pts = Array(max).fill(null); a.forEach((p, i) => { pts[i] = p.slice(); }); msg = ''; draw(); },
    lock() { locked = true; cur = null; svg.classList.add('locked'); read.textContent = ''; draw(); },
    redraw: draw,
    under(s) { underG.insertAdjacentHTML('beforeend', s); },
    over(s) { overG.insertAdjacentHTML('beforeend', s); },
    live(s) { liveG.innerHTML = s; },                       // the graph that moves with a slider
    wipe() { underG.innerHTML = ''; overG.innerHTML = ''; }
  };
}
/* Drawing helpers for a plane pl. */
// The parabola y = ax^2 + bx + c as one smooth path, drawn only where it is inside the grid.
// A piece of a parabola is exactly a quadratic Bezier curve: its control point is where the two end tangents meet.
function parab(pl, a, b, c, cls) {
  const B = pl.box, f = x => a * x * x + b * x + c;
  let lo = B.x0, hi = B.x1;
  if (a) {
    const xv = -b / (2 * a), w = Math.sqrt(Math.max(0, ((a > 0 ? B.y1 : B.y0) - f(xv)) / a));
    lo = Math.max(lo, xv - w); hi = Math.min(hi, xv + w);
  }
  if (!(hi > lo)) return '';
  const r = v => Math.round(v * 100) / 100;
  const cy = f(lo) + (2 * a * lo + b) * (hi - lo) / 2;
  return '<path class="gq-cv' + (cls ? ' ' + cls : '') + '" d="M' + r(pl.X(lo)) + ' ' + r(pl.Y(f(lo))) + 'Q' + r(pl.X((lo + hi) / 2)) + ' ' + r(pl.Y(cy)) + ' ' + r(pl.X(hi)) + ' ' + r(pl.Y(f(hi))) + '"/>';
}
// A still picture of a plane. draw(pl) may add to it with pl.under() and pl.over().
function stillPlane(o, draw) {
  const d = document.createElement('div');
  const pl = makePlane(d, Object.assign({ still: true }, o));
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}
// The axis of symmetry: a dashed upright line at x = k, with an optional label near the top.
function axisLine(pl, k, text) {
  const B = pl.box, d = 'x1="' + pl.X(k) + '" y1="' + pl.Y(B.y0) + '" x2="' + pl.X(k) + '" y2="' + pl.Y(B.y1) + '"';
  return '<line class="gq-axw" ' + d + '/><line class="gq-ax" ' + d + '/>' +
    (text ? '<text class="pp-st" text-anchor="end" transform="rotate(-90 ' + (pl.X(k) + 14) + ' ' + (pl.Y(B.y1) + 6) + ')" x="' + (pl.X(k) + 14) + '" y="' + (pl.Y(B.y1) + 6) + '">' + text + '</text>' : '');
}
const note = (pl, x, y, text, anchor) => '<text class="pp-st" x="' + pl.X(x) + '" y="' + pl.Y(y) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + text + '</text>';

// Why? panels: the card's picture (width in rem, or null to take its own width) beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic"' + (width ? ' style="width:' + width + 'rem"' : '') + '>' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// The rule y = (x − p)(x − q), named by the x-values that make each bracket 0.
const fac = (p, q) => 'y = ' + br(p) + br(q);
const R = (p, q) => mx(fac(p, q));
const E = (p, q) => mx(br(p) + br(q));

// Build a factorised rule: y = (x ± □)(x ± □). Each sign is a button the student presses; each number is typed.
function makeForm(host, ctx) {
  const part = k => '<button type="button" class="ff-sg">±</button><input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="2" aria-label="Number in bracket ' + k + '">';
  const row = h('<div class="answer ff-form">' + mx('y = (x') + part(1) + mx(')(x') + part(2) + mx(')') + '</div>');
  const sg = [...row.querySelectorAll('.ff-sg')], inps = [...row.querySelectorAll('input')];
  const sign = [0, 0];
  let locked = false;
  const ready = () => sign.every(s => s) && inps.every(n => n.value.trim() !== '');
  const clear = () => [...sg, ...inps].forEach(n => n.classList.remove('bad', 'good'));
  const paint = k => {
    sg[k].textContent = sign[k] > 0 ? '+' : sign[k] < 0 ? '−' : '±';
    sg[k].setAttribute('aria-label', 'Sign in bracket ' + (k + 1) + ': ' + (sign[k] > 0 ? 'plus' : sign[k] < 0 ? 'minus' : 'not chosen') + '. Press to change.');
  };
  sg.forEach((b, k) => { paint(k); b.onclick = () => { if (locked) return; sign[k] = sign[k] > 0 ? -1 : 1; paint(k); clear(); ctx.touch(ready()); }; });
  inps.forEach(inp => {
    inp.addEventListener('input', () => { clear(); ctx.touch(ready()); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const nums = () => inps.map(n => /^\d+$/.test(n.value.trim()) ? +n.value.trim() : NaN);
  return {
    nums,
    roots: () => nums().map((n, k) => -sign[k] * n + 0),          // the x-value that makes each bracket 0
    mark: c => [...sg, ...inps].forEach(n => n.classList.add(c)),
    set(a) { a.forEach((p, k) => { sign[k] = p[0]; paint(k); inps[k].value = p[1]; }); clear(); },
    lock() { locked = true; sg.forEach(b => { b.disabled = true; }); inps.forEach(n => { n.disabled = true; }); }
  };
}

// A number line from lo to hi. marks: [{ x, t }] are solutions, drawn as green dots with an optional label above.
function numLine(lo, hi, marks) {
  marks = marks || [];
  const u = 26, L = 22, W = (hi - lo) * u, lab = marks.some(m => m.t), y = lab ? 34 : 14, vw = W + 2 * L, vh = y + 30;
  const X = v => L + (v - lo) * u;
  let s = '<line x1="' + (L - 12) + '" y1="' + y + '" x2="' + (L + W + 12) + '" y2="' + y + '"/>';
  for (let i = lo; i <= hi; i++) {
    const on = marks.some(m => m.x === i);
    s += '<line class="sq-tk" x1="' + X(i) + '" y1="' + (y - 5) + '" x2="' + X(i) + '" y2="' + (y + 5) + '"/>' +
      '<text' + (on ? ' class="sq-on"' : '') + ' x="' + X(i) + '" y="' + (y + 22) + '">' + nf(i) + '</text>';
  }
  marks.forEach(m => {
    s += '<circle class="sq-dot" cx="' + X(m.x) + '" cy="' + y + '" r="7"/>' + (m.t ? '<text class="sq-lb" x="' + X(m.x) + '" y="' + (y - 15) + '">' + m.t + '</text>' : '');
  });
  return '<svg class="sq-nl" viewBox="0 0 ' + vw + ' ' + vh + '" style="width:min(100%,' + (vw * 0.068).toFixed(1) + 'rem)" role="img" aria-label="Number line from ' + nf(lo) + ' to ' + nf(hi) +
    (marks.length ? ', with ' + marks.map(m => nf(m.x)).join(' and ') + ' marked' : '') + '.">' + s + '</svg>';
}

// Lines of working, one under the other. A row may be [label, maths].
const steps = rows => '<div class="sq-steps' + (Array.isArray(rows[0]) ? ' sq-lab' : '') + '">' +
  rows.map(r => Array.isArray(r) ? '<small>' + r[0] + '</small><span>' + r[1] + '</span>' : '<span>' + r + '</span>').join('') + '</div>';

// (x − p)(x − q) = 0, when the two typed values v are not p and q.
function solsFb(v, p, q) {
  if (v.some(isNaN)) return INT;
  const rs = [p, q];
  if (v[0] === v[1] && rs.includes(v[0])) return mx('x = ' + nf(v[0])) + ' is right, but you typed it twice. The other bracket gives a different solution.';
  const flip = rs.find(r => r !== 0 && !v.includes(r) && v.includes(-r));
  if (flip != null) {
    const t = -flip;
    return 'Test ' + mx('x = ' + nf(t)) + ' in the bracket ' + mx(br(flip)) + ': ' + mx(subs(t, flip) + ' = ' + nf(t - flip)) + ', not 0. Which value of ' + mx('x') + ' makes that bracket 0?';
  }
  const hit = rs.filter(r => v.includes(r));
  if (hit.length === 1) return mx('x = ' + nf(hit[0])) + ' is right: it makes ' + mx(br(hit[0])) + ' equal 0. Now find the value that makes the other bracket 0.';
  return 'A product is 0 only when one of its factors is 0. Which value of ' + mx('x') + ' makes ' + mx(br(p)) + ' equal 0? Which makes ' + mx(br(q)) + ' equal 0?';
}

// x^2 + bx + c = 0 with solutions p and q, when the two typed values v are not p and q.
function quadFb(v, b, c, p, q) {
  if (v.some(isNaN)) return INT;
  const isR = t => t === p || t === q;
  const pair = 'two numbers that multiply to ' + nf(c) + ' and add to ' + nf(b);
  if (v[0] === v[1] && isR(v[0])) return mx('x = ' + nf(v[0])) + ' is right, but you typed it twice. The other bracket gives a different solution.';
  if (same(v, -p, -q)) {
    return 'Your two numbers do factorise it: ' + mx(poly(b, c) + ' = ' + br(p) + br(q)) + '. But a solution has to make a bracket equal 0. Which value of ' + mx('x') + ' makes ' + mx(br(p)) + ' equal 0?';
  }
  const hit = v.filter(isR);
  if (hit.length) return mx('x = ' + nf(hit[0])) + ' is right. For the other solution, finish the factorising: the numbers in the brackets are ' + pair + '.';
  const t = v[0];
  return (Math.abs(t) < 100 ? 'Test ' + mx('x = ' + nf(t)) + ': ' + mx(subQ(t, b, c) + ' = ' + nf(t * t + b * t + c)) + ', not 0. ' : '') + 'Factorise first: find ' + pair + '.';
}

/* ---------- shared text and feedback ---------- */
const HEADS = [mx('x'), mx('y')];
const SOLS = mx('x =') + ' {} <span>or</span> ' + mx('x =') + ' {}';
const SOL_NAMES = ['First solution', 'Second solution'];
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const INT1 = 'Type a whole number. Start a negative number with a minus sign.';
const sol = (p, q) => mx('x = ' + nf(p)) + ' or ' + mx('x = ' + nf(q));
// An x-intercept, marked green with its coordinates. Its label sits on the outside of the parabola.
const icept = (x, left) => ({ p: [x, 0], c: 'ok', t: fmt([x, 0]), dx: left ? -10 : 10, dy: -9 });
const GQ = 'graphing-quadratics', FF = 'factorised-form', SQ = 'solving-quadratics';

// Tables and grids drawn on a card and again in its Why? panel.
const TX = [-2, -1, 0, 1, 2], TY = TX.map(x => x * x - 3);                       // y = x^2 − 3: 1, −2, −3, −2, 1
const DX = [0, 1, 2, 3, 4], DY = DX.map(x => 2 * x * x);                         // y = 2x^2: 0, 2, 8, 18, 32
const DROWS = [{ label: 'First differences', vals: [2, 6, 10, 14] }, { label: 'Second differences', vals: [4, 4, 4] }];
const P_AX = { x: [-3, 7], y: [-10, 4], ux: 24, uy: 16, ystep: 2 };              // the grid for y = (x + 1)(x − 5)
const P_DN = { x: [-3, 3], y: [-9, 2] };                                         // the grid for y = −2x^2
const P_RL = { x: [-7, 3], y: [-10, 4], ux: 24, uy: 16, ystep: 2 };              // the grid for y = (x + 5)(x − 1)
const P_YI = { x: [-1, 7], y: [-2, 14], ux: 30, uy: 14, ystep: 2, yg: 2 };       // the grid for y = (x − 3)(x − 4)

/* ---------- cards ---------- */
const cards = [

/* 1 */ {
  bridge: true,
  prompt: 'Level Check: Quadratic graphs and equations',
  sub: 'There are 9 questions, mixed from Graphing quadratics, Factorised form and Solving quadratic equations. After two tries, the check shows the answer and moves on.'
},

/* 2: a table of values with negative x (target: (−2)^2 = −4) */ {
  from: GQ,
  prompt: 'Complete the table of values for ' + mx('y = x^2 − 3') + '.',
  why: () => whyBox(workTable([mx('x'), mx('x^2 − 3'), mx('y')], TX.map(x => [nf(x), mx(par(x) + ' × ' + par(x) + ' − 3 = ' + x * x + ' − 3'), nf(x * x - 3)]), 2), null, [
    sqm(-2) + ' means ' + mx('(−2) × (−2)') + '. A negative times a negative is positive, so it is 4, and ' + mx('4 − 3 = 1') + '.',
    'That is why the table reads the same from both ends: 1, −2, −3, −2, 1. The lowest value is at ' + mx('x = 0') + '.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeTable(stage, TX, {}, ctx, { heads: HEADS, name: 'y when x is' });
    return {
      check() {
        const v = tb.vals();
        const empty = TX.map((x, k) => isNaN(v[k]) ? k : -1).filter(k => k >= 0);
        if (empty.length) { empty.forEach(k => tb.mark(k, 'bad')); return 'Fill every box with a whole number. Start a negative number with a minus sign.'; }
        const bad = TX.map((x, k) => v[k] !== TY[k] ? k : -1).filter(k => k >= 0);
        if (!bad.length) return true;
        bad.forEach(k => tb.mark(k, 'bad'));
        if (TX.every((x, k) => v[k] === x * x)) return 'Those are the values of ' + mx('x^2') + '. The rule is ' + mx('x^2 − 3') + ': take 3 away from each one.';
        if (TX.every((x, k) => v[k] === x * x + 3)) return 'You added 3 to each square. Look at the sign in front of the 3 in the rule.';
        if (bad.length > 1 && bad.every(k => v[k] === 2 * TX[k] - 3)) return 'You worked out 2 × ' + mx('x') + '. Squaring is different: ' + mx('x^2') + ' means ' + mx('x × x') + ', the number times itself.';
        const neg = bad.find(k => TX[k] < 0 && v[k] === -TX[k] * TX[k] - 3);
        if (neg != null) { const x = TX[neg]; return 'Look at ' + mx('x = ' + nf(x)) + '. ' + sqm(x) + ' means ' + mx(par(x) + ' × ' + par(x)) + '. What sign does a negative times a negative have? Then take away 3.'; }
        const x = TX[bad[0]];
        if (v[bad[0]] === -TY[bad[0]]) return 'Check ' + mx('x = ' + nf(x)) + '. The size is right, but the sign is not. Work out ' + mx(par(x) + ' × ' + par(x)) + ', then take away 3. Does that go below zero?';
        return 'Check ' + mx('x = ' + nf(x)) + '. Work out ' + mx(par(x) + ' × ' + par(x)) + ' first, then take away 3.';
      },
      win: () => '1, −2, −3, −2, 1. ' + sqm(-2) + ' is ' + mx('(−2) × (−2) = 4') + ', and ' + mx('4 − 3 = 1') + '. A negative number squared is positive.',
      won() { TX.forEach((x, k) => tb.mark(k, 'good')); tb.lock(); },
      solve() { tb.set(TY); }
    };
  }
},

/* 3: the null factor law (target: reading the solutions straight off the brackets) */ {
  from: SQ,
  prompt: 'Solve ' + mx('(x + 4)(x − 7) = 0') + '.',
  why: () => whyBox(workTable([mx('x'), mx('(x + 4)(x − 7)'), 'Value'], [['−4', mx('0 × −11'), '0'], ['7', mx('11 × 0'), '0'], ['4', mx('8 × −3'), '−24']], 2), null, [
    'A product is 0 only when one of its factors is 0. ' + mx('x + 4 = 0') + ' when ' + mx('x = −4') + ', and ' + mx('x − 7 = 0') + ' when ' + mx('x = 7') + '.',
    'Reading 4 straight off the first bracket does not work: ' + mx('(4 + 4)(4 − 7) = 8 × −3 = −24') + ', not 0.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, SOLS, ctx, SOL_NAMES);
    return {
      check() {
        const v = bl.vals();
        if (same(v, -4, 7)) return true;
        bl.mark('bad');
        return solsFb(v, -4, 7);
      },
      win: () => sol(-4, 7) + '. ' + mx('(x + 4)') + ' is 0 when ' + mx('x = −4') + ', and ' + mx('(x − 7)') + ' is 0 when ' + mx('x = 7') + '. Each solution has the opposite sign to the number in its bracket.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        stage.append(h('<div class="sq-hold">' + numLine(-5, 8, [{ x: -4, t: 'x + 4 = 0' }, { x: 7, t: 'x − 7 = 0' }]) + '</div>'));
      },
      solve() { bl.set([-4, 7]); }
    };
  }
},

/* 4: the axis of symmetry is halfway between the x-intercepts */ {
  from: FF,
  prompt: 'Which line is the axis of symmetry of ' + R(-1, 5) + '?',
  sub: 'No graph this time. Start with where the parabola meets the ' + mx('x') + '-axis.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [icept(-1, true), icept(5)] }, P_AX),
    pl => pl.under(axisLine(pl, 2) + parab(pl, 1, -4, -5) + note(pl, 0.5, 1, '3', 'middle') + note(pl, 3.5, 1, '3', 'middle'))), 12, [
    mx('x + 1 = 0') + ' when ' + mx('x = −1') + ', and ' + mx('x − 5 = 0') + ' when ' + mx('x = 5') + ', so the ' + mx('x') + '-intercepts are −1 and 5.',
    'From −1 to 5 is 6 steps, so halfway is 3 steps from each: ' + mx('−1 + 3 = 2') + '. Or add and halve: ' + mx('(−1 + 5) ÷ 2 = 2') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span>The axis of symmetry is</span> ' + mx('x =') + ' {}', ctx, ['x-value of the axis of symmetry']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 2) return true;
        bl.mark('bad');
        if (isNaN(v)) return INT1;
        if (v === -2) return 'That is halfway between 1 and −5. Test ' + mx('x = 1') + ' in the bracket ' + mx('(x + 1)') + ': ' + mx('(1 + 1) = 2') + ', not 0. Find the real ' + mx('x') + '-intercepts first.';
        if (v === 3) return 'Check the intercept from ' + mx('(x + 1)') + ': which side of the ' + mx('y') + '-axis is it on? Then give the ' + mx('x') + '-value halfway between the two intercepts, not the distance to it.';
        if (v === 6) return '6 is the distance from one intercept to the other. The axis is halfway along that gap. Which ' + mx('x') + '-value is that?';
        if (v === 4) return '4 is ' + mx('−1 + 5') + '. To find the number halfway between two numbers, add them and then halve.';
        if (v === -3) return 'One intercept is to the left of the ' + mx('y') + '-axis and the other is further to the right. Which value of ' + mx('x') + ' makes ' + mx('(x − 5)') + ' equal 0?';
        if (v === -1 || v === 5) return mx('x = ' + nf(v)) + ' passes through one intercept. The axis of symmetry is halfway between the two.';
        if (v === 1 || v === -5) return 'Test ' + mx('x = ' + nf(v)) + ' in the bracket ' + mx(br(-v)) + ': ' + mx(subs(v, -v) + ' = ' + nf(2 * v)) + ', not 0. Find the two intercepts, then the value halfway between them.';
        return 'Find the two ' + mx('x') + '-intercepts: the values that make each bracket 0. The axis of symmetry is the same distance from both.';
      },
      win: () => mx('x = 2') + '. The intercepts are −1 and 5, and 2 is 3 steps from each: ' + mx('(−1 + 5) ÷ 2 = 2') + '.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        const pl = makePlane(stage, Object.assign({ still: true, h: 'min(14rem,32vh)', fixed: [icept(-1, true), icept(5)], label: 'The curve y = (x + 1)(x − 5) and its axis of symmetry.' }, P_AX));
        pl.under(axisLine(pl, 2, 'axis of symmetry') + parab(pl, 1, -4, -5));
      },
      solve() { bl.set([2]); }
    };
  }
},

/* 5: reading a and c from a graph */ {
  from: GQ,
  prompt: 'Which rule has this graph?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [1, -1], c: 'v', t: '(1, −1)', dx: 10, dy: -7 }, { p: [1, -2], c: 'ok', t: '(1, −2)', dx: 10, dy: 12 }] }, P_DN),
    pl => pl.under(parab(pl, -1, 0, 0, 'v') + parab(pl, -2, 0, 0))), 10, [
    'The parabola opens downwards, so the number in front of ' + mx('x^2') + ' is negative. Its turning point is still (0, 0), so nothing is added or taken away.',
    'At ' + mx('x = 1') + ', ' + mx('y = −2 × 1 = −2') + '. Every height is twice as far from the ' + mx('x') + '-axis as for ' + mx('y = −x^2') + ' (purple), which passes through (1, −1).'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(17rem,38vh)', fixed: [{ p: [1, -2], c: '', t: '(1, −2)', dx: 10, dy: -9 }],
      label: 'A parabola that opens downwards from its turning point at the origin and passes through (1, −2).' }, P_DN));
    pl.under(parab(pl, -2, 0, 0));
    const ch = makeChoices(ctl, [mx('y = 2x^2'), mx('y = x^2 − 2'), mx('y = −2x^2'), mx('y = −x^2 − 2')], ctx);
    ch.node.classList.add('gq-four');
    const why = [
      'Test ' + mx('x = 1') + ' in ' + mx('y = 2x^2') + ': ' + mx('2 × 1 = 2') + ', above the ' + mx('x') + '-axis. This parabola opens downwards. What does that say about the number in front of ' + mx('x^2') + '?',
      mx('y = x^2 − 2') + ' is ' + mx('y = x^2') + ' moved down 2: it opens upwards, with its turning point at (0, −2). Which way does this parabola open, and where does it turn?',
      '',
      'Test ' + mx('x = 0') + ' in ' + mx('y = −x^2 − 2') + ': ' + mx('y = 0 − 2 = −2') + ', so that parabola turns at (0, −2). Where is this parabola’s turning point?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('y = −2x^2') + '. The negative opens the parabola downwards, the turning point stays at (0, 0), and at ' + mx('x = 1') + ' the height is ' + mx('−2 × 1 = −2') + '.',
      won() { ch.mark(2, 'good'); ch.lock(); pl.fixed[0].c = 'ok'; pl.redraw(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 6: factorise, then the null factor law (target: giving the numbers in the brackets as the solutions) */ {
  from: SQ,
  prompt: 'Solve ' + mx('x^2 − 2x − 8 = 0') + '.',
  why: () => whyBox(workTable([mx('x'), mx('x^2 − 2x − 8'), 'Value'], [['4', mx('16 − 8 − 8'), '0'], ['−2', mx('4 + 4 − 8'), '0']], 2), null, [
    mx('−4 × 2 = −8') + ' and ' + mx('−4 + 2 = −2') + ', so ' + mx('x^2 − 2x − 8 = (x − 4)(x + 2)') + '.',
    mx('x − 4 = 0') + ' when ' + mx('x = 4') + ', and ' + mx('x + 2 = 0') + ' when ' + mx('x = −2') + '. The solutions have the opposite signs to the numbers in the brackets.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, SOLS, ctx, SOL_NAMES);
    return {
      check() {
        const v = bl.vals();
        if (same(v, 4, -2)) return true;
        bl.mark('bad');
        return quadFb(v, -2, -8, 4, -2);
      },
      win: () => mx('(x − 4)(x + 2) = 0') + ', so ' + sol(4, -2) + '. The numbers in the brackets are −4 and 2; the solutions have the opposite signs.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        stage.append(h(steps([mx('x^2 − 2x − 8 = 0'), mx('(x − 4)(x + 2) = 0'), sol(4, -2)])));
      },
      solve() { bl.set([4, -2]); }
    };
  }
},

/* 7: from x-intercepts to a rule (target: the sign in each bracket) */ {
  from: FF,
  prompt: 'A parabola has ' + mx('x') + '-intercepts at −5 and 1. Write its rule in factorised form.',
  sub: 'Press ± to choose the sign in each bracket, then type the number.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [icept(-5, true), icept(1)] }, P_RL), pl => pl.under(parab(pl, 1, 4, -5))), 12, [
    'The rule needs a bracket that is 0 at ' + mx('x = −5') + ': that is ' + mx('(x + 5)') + ', because ' + mx('−5 + 5 = 0') + '.',
    'It also needs a bracket that is 0 at ' + mx('x = 1') + ': that is ' + mx('(x − 1)') + ', because ' + mx('1 − 1 = 0') + '. So ' + R(-5, 1) + '.'
  ]),
  build(stage, ctl, ctx) {
    const want = [-5, 1];
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(15rem,34vh)', fixed: [icept(-5, true), icept(1)], label: 'A grid with the points (−5, 0) and (1, 0) marked.' }, P_RL));
    const fm = makeForm(ctl, ctx);
    return {
      check() {
        const got = fm.roots();
        if (fm.nums().some(isNaN)) { fm.mark('bad'); return 'Type a whole number in each box, without a sign. The sign goes on the ± button.'; }
        if (same(got, want[0], want[1])) return true;
        fm.mark('bad');
        const m = want.find(w => !got.includes(w));
        if (got.includes(-m)) return 'Test ' + mx('x = ' + nf(m)) + ' in your bracket ' + mx(br(-m)) + ': ' + mx(subs(m, -m) + ' = ' + nf(2 * m)) + ', not 0. Which bracket is 0 when ' + mx('x = ' + nf(m)) + '?';
        const ok = want.find(w => got.includes(w));
        return (ok != null ? 'Your bracket ' + mx(br(ok)) + ' is right: it is 0 at ' + mx('x = ' + nf(ok)) + '. ' : '') +
          'One bracket has to be 0 when ' + mx('x = ' + nf(m)) + '. What do you do to ' + nf(m) + ' to get 0?';
      },
      win: () => R(-5, 1) + '. ' + mx('(x + 5)') + ' is 0 at ' + mx('x = −5') + ', and ' + mx('(x − 1)') + ' is 0 at ' + mx('x = 1') + '.',
      won() { fm.mark('good'); fm.lock(); pl.under(parab(pl, 1, 4, -5)); },
      solve() { fm.set([[1, 5], [-1, 1]]); }
    };
  }
},

/* 8: second differences decide between linear, quadratic and neither */ {
  from: GQ,
  prompt: 'Is the rule behind this table linear, quadratic or neither?',
  sub: 'Look at how ' + mx('y') + ' changes from each column to the next.',
  why: () => whyBox(stillDiffs(DX, DY, DROWS), null, [
    'The first differences are 2, 6, 10, 14. They are not all the same, so the rule is not linear.',
    'They go up by 4 every time, so the second differences are all 4. Constant second differences mean a quadratic rule: this one is ' + mx('y = 2x^2') + '.'
  ]),
  build(stage, ctl, ctx) {
    const hold = h('<div class="sq-hold"></div>');
    stage.append(hold);
    hold.innerHTML = stillTable(DX, DY);
    const ch = makeChoices(ctl, ['Linear', 'Quadratic', 'Neither'], ctx);
    ch.node.classList.add('gq-three');
    const why = [
      'For a linear rule, ' + mx('y') + ' changes by the same amount every time. Here the changes start with ' + mx('2 − 0') + ' and ' + mx('8 − 2') + '. Are they the same?',
      '',
      'The first differences are 2, 6, 10 and 14. They are not all the same, but find the differences between those four numbers. What do you notice?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Quadratic. The first differences 2, 6, 10, 14 keep changing, but the second differences are all 4.',
      won() { ch.mark(1, 'good'); ch.lock(); hold.innerHTML = stillDiffs(DX, DY, DROWS); },
      solve() { ch.set([1]); }
    };
  }
},

/* 9: make one side 0 first (target: using the null factor law on a product that is not 0) */ {
  from: SQ,
  prompt: 'Solve ' + mx('x^2 + 3x = 10') + '.',
  why: () => whyBox(workTable([mx('x'), mx('x^2 + 3x'), 'Value'], [['−5', mx('25 − 15'), '10'], ['2', mx('4 + 6'), '10']], 2), null, [
    'The null factor law needs 0 on one side. Subtract 10 from both sides: ' + mx('x^2 + 3x − 10 = 0') + '.',
    mx('5 × −2 = −10') + ' and ' + mx('5 + −2 = 3') + ', so ' + mx('(x + 5)(x − 2) = 0') + '. The solutions −5 and 2 both make the original equation true.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, SOLS, ctx, SOL_NAMES);
    return {
      check() {
        const v = bl.vals();
        if (same(v, -5, 2)) return true;
        bl.mark('bad');
        if (v.some(isNaN)) return INT;
        if (v.includes(10) || v.includes(7)) return mx('x(x + 3) = 10') + ' does not mean ' + mx('x = 10') + ' or ' + mx('x + 3 = 10') + '. Two numbers can multiply to 10 without either being 10. Only a product of 0 forces a factor to be 0, so subtract 10 from both sides first.';
        if (v.includes(-5) || v.includes(2) || same(v, 5, -2)) return quadFb(v, 3, -10, -5, 2).replace('finish the factorising', 'subtract 10 from both sides and factorise');
        const t = v[0];
        return (Math.abs(t) < 100 ? 'Test ' + mx('x = ' + nf(t)) + ': ' + mx(subQ(t, 3, 0) + ' = ' + nf(t * t + 3 * t)) + ', not 10. ' : '') + 'Get 0 on one side first: subtract 10 from both sides. Then factorise the left side.';
      },
      win: () => mx('x^2 + 3x − 10 = 0') + ', then ' + mx('(x + 5)(x − 2) = 0') + ', so ' + sol(-5, 2) + '.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        stage.append(h(steps([mx('x^2 + 3x = 10'), mx('x^2 + 3x − 10 = 0'), mx('(x + 5)(x − 2) = 0'), sol(-5, 2)])));
      },
      solve() { bl.set([-5, 2]); }
    };
  }
},

/* 10: the y-intercept from factorised form */ {
  from: FF,
  prompt: 'Where does ' + R(3, 4) + ' cross the ' + mx('y') + '-axis?',
  sub: 'No graph this time.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [0, 12], c: 'ok', t: '(0, 12)', dx: 10, dy: -4 }] }, P_YI), pl => pl.under(parab(pl, 1, -7, 12))), 12, [
    'On the ' + mx('y') + '-axis ' + mx('x = 0') + ', so ' + mx('y = (0 − 3)(0 − 4) = −3 × −4') + '.',
    'A negative times a negative is positive, so ' + mx('y = 12') + '. The curve crosses the ' + mx('y') + '-axis at (0, 12).'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span>The ' + mx('y') + '-intercept is</span> {}', ctx, ['y-intercept']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 12) return true;
        bl.mark('bad');
        if (isNaN(v)) return INT1;
        if (v === -12) return 'The size is right. At ' + mx('x = 0') + ' the brackets are −3 and −4. What sign does a negative times a negative have?';
        if (v === -7) return 'You added the brackets: ' + mx('−3 + −4') + '. Brackets written side by side are multiplied.';
        if (v === 7) return '7 is ' + mx('3 + 4') + '. Put ' + mx('x = 0') + ' into each bracket, then multiply the two results.';
        if (v === 3 || v === 4) return mx('x = ' + v) + ' is an ' + mx('x') + '-intercept, where ' + mx('y = 0') + '. On the ' + mx('y') + '-axis it is ' + mx('x') + ' that is 0.';
        if (v === -3 || v === -4) return nf(v) + ' is the value of one bracket when ' + mx('x = 0') + '. Work out the other bracket too, then multiply.';
        if (v === 0) return mx('y') + ' is 0 at the ' + mx('x') + '-intercepts. On the ' + mx('y') + '-axis it is ' + mx('x') + ' that is 0. Put that into the rule.';
        return 'Every point on the ' + mx('y') + '-axis has ' + mx('x = 0') + '. Put 0 into each bracket, then multiply.';
      },
      win: () => '12. ' + mx('(0 − 3)(0 − 4) = −3 × −4 = 12') + ', so the curve crosses the ' + mx('y') + '-axis at (0, 12).',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        const pl = makePlane(stage, Object.assign({ still: true, h: 'min(14rem,32vh)', fixed: [{ p: [0, 12], c: 'ok', t: '(0, 12)', dx: 10, dy: -4 }], label: 'The curve y = (x − 3)(x − 4).' }, P_YI));
        pl.under(parab(pl, 1, -7, 12));
      },
      solve() { bl.set([12]); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
