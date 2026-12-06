/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "C = 7h + 17" -> maths markup. Pass maths only: every letter is set as a variable.
// Lower-case letters are the input (blue); y and upper-case letters are the output (purple). ^2, ^−1 and ^x are raised.
const it = c => '<i class="v' + (c === 'y' || c === c.toUpperCase() ? ' y' : '') + '">' + c + '</i>';
function mx(s) {
  return '<span class="m">' + String(s).replace(/\^(−?\d+|[a-z])|[a-zA-Z]/g, (m, p) => p ? '<sup>' + (/[a-z]/.test(p) ? it(p) : p) + '</sup>' : it(m)) + '</span>';
}
const M = s => '<span class="m">' + s + '</span>';
const XI = it('x'), YI = it('y');
const fr = (a, b) => '<span class="cf-fr"><span>' + a + '</span><span>' + b + '</span></span>';
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const num = s => { s = String(s).trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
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

// One whole-number answer (0 and up). after: a unit printed after the box.
function makeAnswer(host, label, ctx, after) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="5">' + (after ? '<span>' + after + '</span>' : '') + '</div>');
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
  const row = h('<div class="answer pp-blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = nf(v); }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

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
// A finished table laid across the page. rows: [row label, cells]. A cell is a number, HTML, '?' (the value being asked for),
// or [value, 'k' | 'ok'] to shade it yellow (a known number) or green (the answer).
const cellOf = v => typeof v === 'number' ? nf(v) : v;
const cell = v => v === '?' ? '<td class="cf-ask">?</td>' : Array.isArray(v) ? '<td class="cf-' + v[1] + '">' + cellOf(v[0]) + '</td>' : '<td>' + cellOf(v) + '</td>';
const rowsTable = rows => '<table class="tbl gq-st cf-tb">' + rows.map(r => '<tr><th scope="row">' + r[0] + '</th>' + r[1].map(cell).join('') + '</tr>').join('') + '</table>';

// Table of values with its differences underneath, each one sitting between the two values it comes from.
// rows: [{ label, vals, ask, name }]. A row with ask: true is boxes to type in. On a narrow screen it stands upright.
function makeDiffs(host, xs, ys, rows, ctx, heads) {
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
  put(1, 1, 1, heads[0], 'hd');
  put(2, 1, 1, heads[1], 'hd');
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
const stillDiffs = (xs, ys, rows, heads) => { const d = document.createElement('div'); makeDiffs(d, xs, ys, rows, null, heads); return d.innerHTML; };

// The Cartesian plane (from plotting-points). Points snap to gridline crossings.
// Tap a crossing to place a point, drag a point to move it, tap a point to take it off (when there is more than one).
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
// The student's coordinates are never printed while they work: reading them off would give the answer away.
// o: { x: [min, max], y: [min, max], ux, uy (drawing units per step), xstep, ystep (label every n), yg (a gridline every n up),
//      fixed: [{ p, c: point class, t: label }], max: most points, h: CSS height when the card needs a smaller picture,
//      still: true (a picture only), xn, yn: the axis letters (x and y unless given), bare: true (no axis letters), nonum: true (no numbers on the axes) }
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
    if (x0 >= 0) bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';   // on a four-quadrant grid a 0 here runs into the −1
  }
  if (!o.bare) bg += '<text class="pp-v" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">' + (o.xn || 'x') + '</text><text class="pp-v" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">' + (o.yn || 'y') + '</text>';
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
// The parabola y = ax^2 + bx + c as one smooth path, drawn only where it is inside the grid (and between from and to, if given).
// A piece of a parabola is exactly a quadratic Bezier curve: its control point is where the two end tangents meet.
function parab(pl, a, b, c, cls, from, to) {
  const B = pl.box, f = x => a * x * x + b * x + c;
  let lo = B.x0, hi = B.x1;
  if (a) {
    const xv = -b / (2 * a), w = Math.sqrt(Math.max(0, ((a > 0 ? B.y1 : B.y0) - f(xv)) / a));
    lo = Math.max(lo, xv - w); hi = Math.min(hi, xv + w);
  }
  if (from != null) lo = Math.max(lo, from);
  if (to != null) hi = Math.min(hi, to);
  if (!(hi > lo)) return '';
  const r = v => Math.round(v * 100) / 100;
  const cy = f(lo) + (2 * a * lo + b) * (hi - lo) / 2;
  return '<path class="gq-cv' + (cls ? ' ' + cls : '') + '" d="M' + r(pl.X(lo)) + ' ' + r(pl.Y(f(lo))) + 'Q' + r(pl.X((lo + hi) / 2)) + ' ' + r(pl.Y(cy)) + ' ' + r(pl.X(hi)) + ' ' + r(pl.Y(f(hi))) + '"/>';
}
// A dashed level line from one point across to another.
const level = (pl, x1, x2, y) => '<path class="pp-gd" d="M' + pl.X(x1) + ' ' + pl.Y(y) + 'H' + pl.X(x2) + '"/>';
// The axis of symmetry: a dashed upright line at x = k, with an optional label near the top.
function axisLine(pl, k, text) {
  const B = pl.box, d = 'x1="' + pl.X(k) + '" y1="' + pl.Y(B.y0) + '" x2="' + pl.X(k) + '" y2="' + pl.Y(B.y1) + '"';
  return '<line class="gq-axw" ' + d + '/><line class="gq-ax" ' + d + '/>' +
    (text ? '<text class="pp-st" text-anchor="end" transform="rotate(-90 ' + (pl.X(k) + 14) + ' ' + (pl.Y(B.y1) + 6) + ')" x="' + (pl.X(k) + 14) + '" y="' + (pl.Y(B.y1) + 6) + '">' + text + '</text>' : '');
}
const note = (pl, x, y, text, anchor) => '<text class="pp-st" x="' + pl.X(x) + '" y="' + pl.Y(y) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + text + '</text>';
// A still picture of a plane. draw(pl) may add to it with pl.under() and pl.over().
function stillPlane(o, draw) {
  const d = document.createElement('div');
  const pl = makePlane(d, Object.assign({ still: true }, o));
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}
// Why? panels: the card's picture (width in rem, or null to take its own width) beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic"' + (width ? ' style="width:' + width + 'rem"' : '') + '>' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// The graph of y = f(x), drawn only where it has a value inside the grid. A rule with no output for some x
// (f gives NaN or runs off to infinity) leaves a gap there, so y = 1/x comes out as two separate branches.
// Each piece ends exactly on the edge of the grid. lo and hi narrow the x-values used.
function curve(pl, f, cls, lo, hi) {
  const B = pl.box, N = 240, r = v => Math.round(v * 100) / 100;
  lo = lo == null ? B.x0 : lo; hi = hi == null ? B.x1 : hi;
  const inside = x => { const y = f(x); return isFinite(y) && y >= B.y0 && y <= B.y1; };
  const edge = (a, b) => { for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (inside(m)) a = m; else b = m; } return a; };   // a is inside, b is not
  let d = '', pen = false, prev = null;
  const add = x => { d += (pen ? 'L' : 'M') + r(pl.X(x)) + ' ' + r(pl.Y(f(x))); pen = true; };
  for (let i = 0; i <= N; i++) {
    const x = lo + (hi - lo) * i / N;
    if (inside(x)) { if (prev != null && !pen) add(edge(x, prev)); add(x); }
    else { if (pen) add(edge(prev, x)); pen = false; }
    prev = x;
  }
  return '<path class="gq-cv' + (cls ? ' ' + cls : '') + '" d="' + d + '"/>';
}
// The parabola y = a(x − h)^2 + k.
const vpar = (pl, a, hv, k, cls) => parab(pl, a, -2 * a * hv, a * hv * hv + k, cls);
// The part of the line y = mx + c that fits inside the grid. cls: 'v' (a second graph, purple), 'gh' (the starting line y = x, grey dashes).
function lineSeg(pl, m, c, cls) {
  const B = pl.box;
  let a = B.x0, b = B.x1;
  if (m === 0) { if (c < B.y0 || c > B.y1) return ''; }
  else {
    const p = (B.y0 - c) / m, q = (B.y1 - c) / m;
    a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q));
    if (a >= b) return '';
  }
  return '<line class="cf-ln' + (cls ? ' ' + cls : '') + '" x1="' + pl.X(a).toFixed(1) + '" y1="' + pl.Y(m * a + c).toFixed(1) + '" x2="' + pl.X(b).toFixed(1) + '" y2="' + pl.Y(m * b + c).toFixed(1) + '"/>';
}
// A rule written beside its graph, in the graph's colour.
const ruleLab = (pl, x, y, text, cls, end) => '<text class="cf-lb' + (cls ? ' ' + cls : '') + '" x="' + pl.X(x) + '" y="' + pl.Y(y) + '"' + (end ? ' text-anchor="end"' : '') + '>' +
  text.replace(/[xy]/g, t => '<tspan class="cf-it">' + t + '</tspan>') + '</text>';
// A dashed path straight up or down from a to b: how far a point has moved.
const drop = (pl, a, b) => '<path class="pp-gd" d="M' + pl.X(a[0]) + ' ' + pl.Y(a[1]) + 'V' + pl.Y(b[1]) + '"/>';
const P = (p, c, t, dx, dy) => ({ p, c, t, dx, dy });
const pic = html => h('<div class="cf-pic">' + html + '</div>');

/* ---------- this check's numbers and pictures ---------- */
const ML = 'modelling-with-lines', MP = 'modelling-with-parabolas', TL = 'transforming-lines', TP = 'transforming-parabolas', FF = 'families-of-functions';
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const DIGITS = 'Type a whole number, using digits only.';
const BOXES = '<span class="m">(</span>{}<span class="m">,</span>{}<span class="m">)</span>';
const PIC = 'min(17rem,39vh)', LOW = 'min(15.5rem,35vh)';
const XA = mx('x') + '-axis', YA = mx('y') + '-axis', XVAL = mx('x') + '-value', YVAL = mx('y') + '-value';
const YX = mx('y = x'), SQ = mx('y = x^2');
const BOX6 = { x: [-6, 6], y: [-6, 6] };
const yx = pl => lineSeg(pl, 1, 0, 'gh') + ruleLab(pl, 4.7, 5.25, 'y = x', 'gh', true);

// bike hire: $31 for 2 hours and $52 for 5 hours, so C = 7h + 17
const HIRE = full => rowsTable(full
  ? [[mx('h') + ' (hours)', [0, 2, 5]], [mx('C') + ' ($)', [[17, 'k'], 31, 52]]]
  : [[mx('h') + ' (hours)', [2, 5]], [mx('C') + ' ($)', [31, 52]]]);

// y = (x + 4)^2 − 1 beside y = x^2
const TPB = { x: [-7, 3], y: [-3, 7] };
const movedPic = (done, o) => stillPlane(Object.assign({ label: 'The parabola y = x squared' + (done ? ' and the parabola y = (x + 4) squared − 1.' : '.'),
  fixed: [P([0, 0], 'fx')].concat(done ? [P([-4, -1], 'ok', '(−4, −1)', 10, 17)] : []) }, TPB, o),
  pl => pl.under(vpar(pl, 1, 0, 0, 'v') + ruleLab(pl, 1.9, 6.1, 'y = x²', 'v', true) + (done ? vpar(pl, 1, -4, -1) : '')));

// y = x^3
const CUBE = { x: [-3, 3], y: [-8, 8], ux: 30, uy: 11, yg: 2, ystep: 4 };

// the stone: H = 10t − t^2, 16 m high at 2 s and 8 s, down at 10 s
const STONE = { x: [0, 10], y: [0, 30], ux: 24, uy: 6, xstep: 2, yg: 5, ystep: 10, xn: 't', yn: 'H' };
const STONE_PTS = [P([0, 0], ''), P([2, 16], '', '(2, 16)', 10, 5), P([8, 16], '', '(8, 16)', -10, 5), P([10, 0], '', '(10, 0)', -8, -9)];
const stoneFull = pl => parab(pl, -1, 10, 0) + axisLine(pl, 5);

// the gym: C = 12w + 45
const GYM = done => rowsTable([[mx('w') + ' (weeks)', [0, 9, 10]], [mx('C') + ' ($)', [[45, 'k']].concat(done ? [153, 165] : ['?', '?'])]]);

// y = −(x − 2)^2 + 5
const TPC = { x: [-3, 7], y: [-3, 7] };
const archPic = (done, o) => stillPlane(Object.assign({ label: 'A parabola that opens downwards, with its highest point 2 to the right of the y-axis and 5 above the x-axis.',
  fixed: done ? [P([2, 5], 'ok', '(2, 5)', 10, -9), P([1, 4], 'fx'), P([3, 4], 'fx')] : [P([2, 5], '')] }, TPC, o), pl => pl.under(vpar(pl, -1, 2, 5)));

// a table with constant second differences: y = x^2 + x + 3
const QX = [0, 1, 2, 3, 4], QY = QX.map(x => x * x + x + 3);                 // 3, 5, 9, 15, 23
const QH = [mx('x'), mx('y')];
const QDIFFS = () => stillDiffs(QX, QY, [{ label: 'First differences', vals: [2, 4, 6, 8] }, { label: 'Second differences', vals: [2, 2, 2] }], QH);

// y = (1/2)^x
const EXPB = { x: [-4, 4], y: [-2, 6] };
const HALFX = M(YI + ' = (' + fr(1, 2) + ')<sup>' + XI + '</sup>'), RECIP = M(YI + ' = ' + fr(1, XI)), ROOT = M(YI + ' = <span class="cf-rt">√<span class="cf-rad">' + XI + '</span></span>');
const HALF = M(fr(1, 2)), QUARTER = M(fr(1, 4));
const decayPic = o => stillPlane(Object.assign({ label: 'A curve that falls from left to right through (−2, 4), (−1, 2) and (0, 1), then runs close to the x-axis without touching it.',
  fixed: [P([-2, 4], '', '(−2, 4)', -10, 5), P([-1, 2], '', '(−1, 2)', -10, 5), P([0, 1], '', '(0, 1)', 10, -7)] }, EXPB, o), pl => pl.under(curve(pl, x => Math.pow(0.5, x))));

// y = −2x + 4. done: 0 (the card), 1 (answered), 2 (the Why? panel, with y = −2x in purple)
const fallPic = (done, o) => stillPlane(Object.assign({ label: 'The line y = x, and a line that falls from left to right through (0, 4), (1, 2) and (2, 0).',
  fixed: done ? [P([0, 4], 'ok', '(0, 4)', 10, -5), P([1, 2], 'fx', '(1, 2)', 10, -5), P([2, 0], 'fx')] : [P([0, 4], ''), P([1, 2], ''), P([2, 0], '')] }, BOX6, o),
  pl => pl.under(yx(pl) + (done === 2 ? lineSeg(pl, -2, 0, 'v') : '') + lineSeg(pl, -2, 4)));

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  bridge: true,
  prompt: 'Level Check: Models and transformations',
  sub: 'There are 10 questions, mixed from Modelling with lines, Modelling with parabolas, Transforming lines, Transforming parabolas and Families of functions. After two tries, the check shows the answer and moves on.'
},

/* 2: a linear model from two data points (target: a whole bill divided by its hours; the first data value read as the intercept) */ {
  from: ML,
  prompt: 'A bike hire shop charges a booking fee, then the same amount for every hour. A 2-hour hire costs $31 and a 5-hour hire costs $52. Complete the model.',
  sub: mx('h') + ' is the time in hours. ' + mx('C') + ' is the cost in dollars.',
  why: () => whyBox(rowsTable([[mx('h'), [0, 2, 5]], [mx('7h'), [0, 14, 35]], [mx('C'), [[17, 'k'], 31, 52]]]), null, [
    'From 2 hours to 5 hours is 3 more hours, and the cost goes up by 52 − 31 = 21 dollars. 21 ÷ 3 = 7, so the gradient is $7 for each hour.',
    'Two hours cost 2 × 7 = 14 dollars, so 31 − 14 = 17 dollars is charged before any time is used: the intercept. Check 5 hours: 7 × 5 + 17 = 52.'
  ]),
  build(stage, ctl, ctx) {
    const hold = pic(HIRE(false));
    stage.append(hold);
    const bl = makeBlanks(ctl, mx('C =') + ' {} ' + mx('h +') + ' {}', ctx, ['Dollars for each hour', 'Booking fee in dollars']);
    return {
      check() {
        const [a, b] = bl.vals();
        if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return INT; }
        if (a === 7 && b === 17) return true;
        bl.mark('bad', [a !== 7 ? 0 : -1, b !== 17 ? 1 : -1]);
        if (a < 0 || b < 0) return 'Both numbers are positive here: there is a fee to pay, and the cost goes up with every hour.';
        if (a === 17 && b === 7) return 'Test ' + mx('h = 2') + ': 17 × 2 + 7 = 41, but that hire cost $31. Which number is charged for every hour, and which is charged once?';
        if (a === 21) return '$21 is the extra cost for the whole jump from 2 hours to 5 hours. How many extra hours is that?';
        if (a === 3) return '3 is the number of extra hours. How many extra dollars did those 3 hours cost, and how much is that for each one?';
        if (a === 15 || a === 16 || a === 10) return 'Dividing a whole bill by its hours only works if a hire of 0 hours costs $0, and this shop charges a booking fee. Compare the two hires instead: how much more money, for how many more hours?';
        if (a === 7 && (b === 31 || b === 52)) return 'The 7 is right. But $' + b + ' is the cost of a ' + (b === 31 ? 2 : 5) + '-hour hire, with the hours already in it. The number on the end is the cost when ' + mx('h = 0') + '. Take the cost of those hours off.';
        if (a === 7 && b === 24) return 'The 7 is right. 24 is 31 − 7: that takes off one hour. Take off both hours to get back to ' + mx('h = 0') + '.';
        if (a === 7 && b === 0) return 'The 7 is right. But with no booking fee, 2 hours at $7 would cost only $14, and that hire cost $31. What is the rest for?';
        if (a === 7) return 'The 7 is right. Now the booking fee: start from the 2-hour hire, which cost $31, and take off 2 hours at $7 each.';
        if (b === 17) return 'The 17 is right. Now the hourly charge: the extra 3 hours cost an extra $21. How much is that for each hour?';
        return 'Find how much more the longer hire cost (52 − 31) and how many more hours it had (5 − 2). Share the dollars between the hours, then work back to 0 hours.';
      },
      win: () => mx('C = 7h + 17') + '. The extra 3 hours cost an extra $21, so each hour costs 21 ÷ 3 = 7 dollars. Two hours cost $14, and 31 − 14 = 17 dollars is the booking fee.',
      won() { bl.mark('good'); bl.lock(); hold.innerHTML = HIRE(true); },
      solve() { bl.set([7, 17]); }
    };
  }
},

/* 3: the turning point of y = (x + 4)^2 − 1 (target: x + 4 read as a move to the right) */ {
  from: TP,
  prompt: 'What is the turning point of ' + mx('y = (x + 4)^2 − 1') + '?',
  sub: 'The purple parabola is ' + SQ + ', with its turning point at ' + pt([0, 0]) + '.',
  why: () => whyBox(movedPic(true), 14, [
    mx('(x + 4)^2') + ' is never negative, and it is 0 only when ' + mx('x = −4') + '. So the lowest point is at ' + mx('x = −4') + ', where ' + mx('y = 0 − 1 = −1') + '.',
    'Compared with ' + SQ + ', the parabola has moved 4 to the left, not to the right, and then 1 down.'
  ]),
  build(stage, ctl, ctx) {
    const hold = pic(movedPic(false, { h: PIC }));
    stage.append(hold);
    const bl = makeBlanks(ctl, 'Turning point ' + BOXES, ctx, ['x-coordinate of the turning point', 'y-coordinate of the turning point']);
    return {
      check() {
        const [a, b] = bl.vals();
        if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return INT; }
        if (a === -4 && b === -1) return true;
        bl.mark('bad', [a !== -4 ? 0 : -1, b !== -1 ? 1 : -1]);
        if (a === 4 && b === -1) return 'The −1 is right. Now test your ' + XVAL + ': at ' + mx('x = 4') + ' the bracket is 4 + 4 = 8, not 0. The turning point is where the bracket equals 0.';
        if (a === 4 && b === 1) return 'Test ' + mx('x = 4') + ': the bracket is 4 + 4 = 8, not 0. The turning point is where the bracket equals 0. Then look at the sign of the number on the end.';
        if (a === -4 && b === 1) return 'The ' + mx('x') + '-coordinate is right. The number on the end is added to every ' + YVAL + ', so it moves the parabola up or down. Which way does ' + mx('− 1') + ' move it?';
        if (Math.abs(a) === 1 && Math.abs(b) === 4) return 'Those numbers are in the wrong places. The bracket sets the ' + mx('x') + '-coordinate, and the number on the end sets the ' + mx('y') + '-coordinate.';
        if (a === 0 && b === 15) return 'That is where the parabola crosses the ' + YA + ': at ' + mx('x = 0') + ' the rule gives 16 − 1 = 15. The turning point is the lowest point, where the bracket equals 0.';
        if (a === -4) return 'The ' + mx('x') + '-coordinate is right. For the ' + mx('y') + '-coordinate, work out the rule when the bracket is 0.';
        if (b === -1) return 'The ' + mx('y') + '-coordinate is right. For the ' + mx('x') + '-coordinate, find the value of ' + mx('x') + ' that makes ' + mx('x + 4') + ' equal 0.';
        return mx('(x + 4)^2') + ' is smallest when it equals 0. Find the ' + XVAL + ' that makes the bracket 0, then the ' + YVAL + ' at that point.';
      },
      win: () => pt([-4, -1]) + '. The bracket is 0 when ' + mx('x = −4') + ', and then ' + mx('y = 0 − 1 = −1') + '. Compared with ' + SQ + ', the parabola has moved 4 to the left and 1 down.',
      won() { bl.mark('good'); bl.lock(); hold.innerHTML = movedPic(true, { h: PIC }); },
      solve() { bl.set([-4, -1]); }
    };
  }
},

/* 4: a table for y = x^3 (target: the cube of a negative number comes out positive) */ {
  from: FF,
  prompt: 'Complete the table of values for ' + mx('y = x^3') + '.',
  why: () => whyBox(stillPlane(Object.assign({ label: 'The graph of y = x cubed.', fixed: [P([-2, -8], 'fx'), P([-1, -1], 'ok', '(−1, −1)', -10, -7), P([0, 0], 'fx'), P([1, 1], 'fx'), P([2, 8], 'ok', '(2, 8)', -10, 5)] }, CUBE),
    pl => pl.under(curve(pl, x => x * x * x))), 12, [
    mx('(−3)^3 = (−3) × (−3) × (−3) = 9 × (−3) = −27') + '. Two negatives multiply to a positive, and the third makes the answer negative again.',
    'So the graph of ' + mx('y = x^3') + ' is below the ' + XA + ' on the left and above it on the right. ' + pt([-1, -1]) + ' and ' + pt([2, 8]) + ' are on it; ' + pt([-3, -27]) + ' is off the bottom of this grid.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeTable(stage, [-3, -1, 0, 2], [null, null, 0, null], ctx, { heads: [mx('x'), mx('y')], name: 'y when x is' });
    const want = [-27, -1, 8];
    return {
      check() {
        const v = tb.vals(), [a, b, c] = v;
        if (v.some(isNaN)) { v.forEach((k, i) => { if (isNaN(k)) tb.mark(i, 'bad'); }); return INT; }
        if (v.every((k, i) => k === want[i])) return true;
        v.forEach((k, i) => { if (k !== want[i]) tb.mark(i, 'bad'); });
        if (a === 27 || (b === 1 && a !== 9)) return 'Check the signs. A cube multiplies three copies: ' + mx('(−1) × (−1)') + ' is positive, but then it is multiplied by ' + mx('−1') + ' once more.';
        if (a === -9 || b === -3 || c === 6) return mx('x^3') + ' is not 3 × ' + mx('x') + '. It means ' + mx('x × x × x') + ': three copies of ' + mx('x') + ' multiplied together.';
        if (a === 9 || c === 4) return 'That is ' + mx('x^2') + ': two copies multiplied. A cube multiplies three copies, ' + mx('x × x × x') + '.';
        if (c === 9) return '9 is ' + mx('3^2') + '. Under ' + mx('x = 2') + ' the base is 2 and the index is 3: three copies of 2 multiplied together.';
        return 'Multiply three copies of each ' + XVAL + ', one step at a time, and watch the sign at each step.';
      },
      win: () => mx('(−3)^3 = −27') + ', ' + mx('(−1)^3 = −1') + ' and ' + mx('2^3 = 8') + '. Cubing a negative number gives a negative number, because three negatives are multiplied.',
      won() { want.forEach((k, i) => tb.mark(i, 'good')); tb.lock(); },
      solve() { tb.set(want); }
    };
  }
},

/* 5: multiplying every y-value by −2 (target: a multiplier treated as a slide) */ {
  from: TL,
  prompt: 'To make ' + mx('y = −2x') + ', every ' + YVAL + ' on ' + YX + ' is multiplied by −2. The grey point ' + pt([2, 2]) + ' keeps its ' + XVAL + '. Mark where it lands.',
  why: () => whyBox(stillPlane(Object.assign({ label: 'The lines y = x and y = −2x.', fixed: [P([2, 2], 'fx'), P([-1, -1], 'fx'), P([2, -4], 'ok', '(2, −4)', 10, 5), P([-1, 2], '', '(−1, 2)', -10, -5)] }, BOX6),
    pl => pl.under(yx(pl) + lineSeg(pl, -2, 0) + drop(pl, [2, 2], [2, -4]) + drop(pl, [-1, -1], [-1, 2]))), 14, [
    'The ' + XVAL + ' stays at 2 and the ' + YVAL + ' is multiplied by −2: 2 × −2 = −4. The point moves straight down to ' + pt([2, -4]) + '.',
    'Every point does the same: ' + pt([-1, -1]) + ' goes to ' + pt([-1, 2]) + '. Each one ends up twice as far from the ' + XA + ', on the other side. That is a stretch and a reflection, not a slide.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ max: 1, h: 'min(17rem,39vh)', label: 'The line y = x.', fixed: [P([2, 2], 'fx', '(2, 2)', 10, 17)] }, BOX6), n => ctx.touch(n > 0));
    pl.under(yx(pl));
    return {
      check() {
        const p = pl.placed()[0];
        if (eq(p, [2, -4])) return true;
        if (eq(p, [-4, 2])) return pt(p) + ' multiplies the ' + XVAL + ' by −2. The ' + XVAL + ' stays at 2. Only the ' + YVAL + ' is multiplied, so the point moves straight up or straight down.';
        if (eq(p, [2, 4])) return 'You doubled the ' + YVAL + '. Now look at the sign of −2: which side of the ' + XA + ' does the point end up on?';
        if (eq(p, [2, 0])) return 'That takes 2 away from the ' + YVAL + ': 2 − 2 = 0. Subtracting 2 would slide the whole line down. In ' + mx('−2x') + ' the −2 multiplies.';
        if (eq(p, [2, -2])) return 'That changes the sign of the ' + YVAL + ', which is a reflection. The −2 also stretches. How far from the ' + XA + ' should the point be now?';
        if (p[0] === 2) return 'The ' + XVAL + ' is right. Now the ' + YVAL + ': it starts at 2 and is multiplied by −2.';
        return 'Start at ' + pt([2, 2]) + ' and move straight up or down, so the ' + XVAL + ' stays at 2. Then multiply the ' + YVAL + ' by −2.';
      },
      win: () => pt([2, 2]) + ' lands on ' + pt([2, -4]) + ', because 2 × −2 = −4. Multiplying by −2 reflects the line in the ' + XA + ' and stretches it by a factor of 2. The point ' + pt([0, 0]) + ' stays where it is.',
      won() { pl.lock(); pl.under(lineSeg(pl, -2, 0) + ruleLab(pl, -3.1, 5.25, 'y = −2x', '', true) + drop(pl, [2, 2], [2, -4])); },
      solve() { pl.set([[2, -4]]); }
    };
  }
},

/* 6: the maximum of a quadratic model sits on its axis of symmetry */ {
  from: MP,
  prompt: 'A stone is thrown up from the ground, and its height follows a quadratic model. It is 16 m high after 2 seconds and again after 8 seconds, and it lands after 10 seconds. At what time is it highest?',
  sub: mx('t') + ' is the time in seconds and ' + mx('H') + ' is the height in metres. The top of the curve is hidden.',
  why: () => whyBox(stillPlane(Object.assign({ label: 'The height of the stone against time: a parabola through (0, 0), (2, 16), (5, 25), (8, 16) and (10, 0).', fixed: STONE_PTS.concat([P([5, 25], 'ok', '(5, 25)', 10, -7)]) }, STONE), pl => pl.under(stoneFull(pl))), 15, [
    'The stone is 16 m high at ' + mx('t = 2') + ' and at ' + mx('t = 8') + '. A parabola is symmetrical, so its axis of symmetry is halfway between them: (2 + 8) ÷ 2 = 5.',
    'Check with the ground: it leaves at ' + mx('t = 0') + ' and lands at ' + mx('t = 10') + ', and (0 + 10) ÷ 2 = 5 again. The turning point is the maximum: 25 m at 5 seconds.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(13rem,30vh)', label: 'The height of the stone against time. The curve rises from (0, 0) through (2, 16) and comes down through (8, 16) to (10, 0). The part between is hidden.', fixed: STONE_PTS.slice() }, STONE));
    pl.under(parab(pl, -1, 10, 0, '', 0, 2) + parab(pl, -1, 10, 0, '', 8, 10) + note(pl, 5, 22, 'top hidden', 'middle'));
    const ans = makeAnswer(ctl, 'It is highest at ' + mx('t ='), ctx, 'seconds');
    return {
      check() {
        const v = ans.value();
        if (v === 5) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 10) return '10 seconds is when the stone lands, at a height of 0. The highest point comes earlier.';
        if (v === 0) return 'At ' + mx('t = 0') + ' the stone is still on the ground. It climbs first, then falls.';
        if (v === 16) return '16 m is a height, and the stone is at that height twice. The question asks for a time.';
        if (v > 10) return 'The stone has landed by ' + mx('t = 10') + ', so the time has to be between 0 and 10 seconds.';
        if (v === 2 || v === 8) return 'At ' + mx('t = 2') + ' and ' + mx('t = 8') + ' the stone is at the same height: once on the way up and once on the way down. Where is the top, compared with those two times?';
        if (v === 4 || v === 6) return 'A parabola is symmetrical, so the top is exactly halfway between two times with the same height. Is ' + v + ' halfway between 2 and 8?';
        return 'A parabola is symmetrical. The stone is 16 m high at ' + mx('t = 2') + ' and at ' + mx('t = 8') + ', so the top is exactly halfway between those two times.';
      },
      win: () => '5 seconds. A parabola is symmetrical, so its turning point is halfway between 2 and 8, and halfway between 0 and 10. The model is ' + mx('H = 10t − t^2') + ', with a maximum of 25 m.',
      won() { ans.mark('good'); ans.lock(); pl.wipe(); pl.under(stoneFull(pl)); pl.fixed.push(P([5, 25], 'ok', '(5, 25)', 10, -7)); pl.redraw(); },
      solve() { ans.set(5); }
    };
  }
},

/* 7: the gradient is what one more week adds (target: the intercept read as the rate) */ {
  from: ML,
  prompt: 'A gym membership costs ' + mx('C = 12w + 45') + ' dollars after ' + mx('w') + ' weeks. How much more does 10 weeks cost than 9 weeks?',
  why: () => whyBox(rowsTable([[mx('w'), [0, 1, 9, 10]], [mx('12w'), [0, 12, 108, 120]], [mx('C'), [[45, 'k'], 57, 153, 165]]]), null, [
    'Every week adds $12: 57 − 45 = 12 and 165 − 153 = 12. That is the gradient, the number that multiplies ' + mx('w') + '.',
    'The $45 is the intercept: the cost at ' + mx('w = 0') + ', charged once. It is in every total, so it cancels when two totals are compared.'
  ]),
  build(stage, ctl, ctx) {
    const hold = pic(GYM(false));
    stage.append(hold);
    const ans = makeAnswer(ctl, 'Week 10 adds $', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 45) return 'The $45 is in the cost of 9 weeks and in the cost of 10 weeks, so it does not change between them. It is charged once. Which number is paid again every week?';
        if (v === 165) return '$165 is the whole cost of 10 weeks: 12 × 10 + 45. How much of that had already been paid by week 9?';
        if (v === 153) return '$153 is the whole cost of 9 weeks: 12 × 9 + 45. Compare it with the cost of 10 weeks.';
        if (v === 57) return '57 is 12 + 45, the cost of the first week with the joining fee in it. Week 10 has no joining fee. What does it add?';
        if (v === 120 || v === 108) return v + ' is 12 × ' + v / 12 + ', the weekly fees up to week ' + v / 12 + '. Find how much is added from week 9 to week 10.';
        if (v === 1) return 'One more week, yes. How many dollars does that week add?';
        return 'Work out the cost at ' + mx('w = 9') + ' and at ' + mx('w = 10') + ', then subtract. Or look at the rule: which number is paid again every week?';
      },
      win: () => '$12. Ten weeks cost 12 × 10 + 45 = 165 dollars and nine weeks cost 12 × 9 + 45 = 153 dollars, and 165 − 153 = 12. The gradient, 12, is the cost of each extra week. The 45 is the intercept, paid once.',
      won() { ans.mark('good'); ans.lock(); hold.innerHTML = GYM(true); },
      solve() { ans.set(12); }
    };
  }
},

/* 8: a rule for a parabola that opens downwards (target: the sign inside the bracket; a minus on the end read as a flip) */ {
  from: TP,
  prompt: 'Which rule gives the blue parabola?',
  why: () => whyBox(archPic(true), 14, [
    'At ' + mx('x = 2') + ' the bracket in ' + mx('y = −(x − 2)^2 + 5') + ' is 0, so ' + mx('y = 5') + ': the turning point is ' + pt([2, 5]) + '. One step either side, ' + mx('y = −1 + 5 = 4') + '.',
    'The minus sign in front makes every squared value negative, so the parabola opens downwards from its turning point, which is a maximum.'
  ]),
  build(stage, ctl, ctx) {
    const hold = pic(archPic(false, { h: LOW }));
    stage.append(hold);
    const ch = makeChoices(ctl, [mx('y = (x − 2)^2 − 5'), mx('y = −(x + 2)^2 + 5'), mx('y = −(x − 2)^2 + 5'), mx('y = −(x − 5)^2 + 2')], ctx);
    const fb = [
      'Test the turning point. At ' + mx('x = 2') + ' this rule gives 0 − 5 = −5, but the blue parabola is above the ' + XA + ' there. A minus on the end moves a parabola down. It does not turn it over.',
      'This one opens downwards, as it should. But its bracket is 0 when ' + mx('x = −2') + ', so its turning point is to the left of the ' + YA + '. Where is the blue turning point?',
      '',
      'This one opens downwards, as it should. But its bracket is 0 when ' + mx('x = 5') + ', and then ' + mx('y = 2') + '. The bracket sets the ' + mx('x') + '-coordinate of the turning point, and the number on the end sets the ' + mx('y') + '-coordinate.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => mx('y = −(x − 2)^2 + 5') + '. The bracket is 0 at ' + mx('x = 2') + ' and then ' + mx('y = 5') + ', so the turning point is ' + pt([2, 5]) + '. The minus sign in front turns the parabola over, so it opens downwards.',
      won() { ch.mark(2, 'good'); ch.lock(); hold.innerHTML = archPic(true, { h: LOW }); },
      solve() { ch.set([2]); }
    };
  }
},

/* 9: constant second differences mean a quadratic model */ {
  from: MP,
  prompt: 'Which kind of model fits this table of values?',
  why: () => whyBox(QDIFFS(), null, [
    'First differences: 5 − 3 = 2, 9 − 5 = 4, 15 − 9 = 6 and 23 − 15 = 8. They are not constant, so the model is not linear.',
    'Second differences: 4 − 2 = 2, 6 − 4 = 2 and 8 − 6 = 2. They are constant, so the model is quadratic and its graph is a parabola.'
  ]),
  build(stage, ctl, ctx) {
    const hold = pic(rowsTable([[QH[0], QX], [QH[1], QY]]));
    stage.append(hold);
    const ch = makeChoices(ctl, [
      'Linear: ' + mx('y') + ' goes up at every step',
      'Linear with gradient 2: the jumps grow by 2 each time',
      'Quadratic: the second differences are constant',
      'Neither: the first differences keep changing'
    ], ctx);
    const fb = [
      'Going up is not enough. For a linear model, ' + mx('y') + ' has to go up by the same amount at every step. Work out each jump: 3 to 5, then 5 to 9, then 9 to 15.',
      'The jumps do grow by 2 each time. But the gradient of a line is the jump itself, and it has to stay the same. Do the jumps stay the same here?',
      '',
      'The first differences do change, so the model is not linear. Now look at how they change: find the difference between each jump and the next one.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => 'Quadratic. The first differences are 2, 4, 6 and 8, so no single gradient fits. The second differences are all 2, and constant second differences mean a quadratic model.',
      won() { ch.mark(2, 'good'); ch.lock(); hold.innerHTML = QDIFFS(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 10: recognise an exponential that decays */ {
  from: FF,
  prompt: 'Which rule gives this graph?',
  sub: 'Three of its points are marked.',
  why: () => whyBox(decayPic(), 13, [
    'Check the marked points with ' + HALFX + ': the rule gives 1 at ' + mx('x = 0') + ', and each step to the left doubles the ' + YVAL + ', to 2 at ' + mx('x = −1') + ' and 4 at ' + mx('x = −2') + '.',
    'Each step to the right halves it: 1, then ' + HALF + ', then ' + QUARTER + '. The ' + YVAL + 's get close to 0 but never reach it, so the curve never touches the ' + XA + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(pic(decayPic({ h: PIC })));
    const ch = makeChoices(ctl, [mx('y = 2^x'), RECIP, HALFX, ROOT], ctx);
    ch.node.classList.add('gq-four');
    const fb = [
      mx('y = 2^x') + ' passes through ' + pt([0, 1]) + ' as well, but it climbs from left to right: at ' + mx('x = 1') + ' it gives 2. Is this graph climbing or falling?',
      RECIP + ' has no output at ' + mx('x = 0') + ', so its graph never touches the ' + YA + '. This graph crosses it at ' + pt([0, 1]) + '.',
      '',
      ROOT + ' has no output for negative ' + XVAL + 's, so its graph has nothing to the left of the ' + YA + '. This graph does.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => HALFX + '. Each step to the right halves the ' + YVAL + ': 4, 2, 1, then ' + HALF + '. It is an exponential, so it passes through ' + pt([0, 1]) + ' and never reaches the ' + XA + '.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 11: read m and c from a graph (target: the x-intercept read as c, a sideways move) */ {
  from: TL,
  prompt: 'Complete the rule for the blue line.',
  sub: 'The grey dashed line is ' + YX + '.',
  why: () => whyBox(fallPic(2), 14, [
    'At ' + mx('x = 0') + ' the blue line is at ' + mx('y = 4') + '. The + 4 moved every point of the purple line ' + mx('y = −2x') + ' up 4, so ' + pt([0, 0]) + ' went to ' + pt([0, 4]) + '.',
    'From ' + pt([0, 4]) + ', 1 across takes the line down 2, to ' + pt([1, 2]) + '. Falling 2 for each 1 across means a multiplier of −2: a stretch by a factor of 2 and a reflection.'
  ]),
  build(stage, ctl, ctx) {
    const hold = pic(fallPic(0, { h: PIC }));
    stage.append(hold);
    const bl = makeBlanks(ctl, mx('y =') + ' {} ' + mx('x +') + ' {}', ctx, ['The number that multiplies x', 'The number added on the end']);
    return {
      check() {
        const [m, c] = bl.vals();
        if (isNaN(m) || isNaN(c)) { bl.mark('bad'); return INT; }
        if (m === -2 && c === 4) return true;
        bl.mark('bad', [m !== -2 ? 0 : -1, c !== 4 ? 1 : -1]);
        if (m === 4 && c === -2) return 'That swaps the jobs of the two numbers. The number on the end is where the line crosses the ' + YA + '. The number multiplying ' + mx('x') + ' is how far the line rises or falls for each 1 across.';
        if (m === -2 && c === 2) return 'The −2 is right. But 2 is where the line crosses the ' + XA + '. The number on the end is added to every ' + YVAL + ', so it moves ' + pt([0, 0]) + ' straight up or down, not sideways. Where does the line cross the ' + YA + '?';
        if (m === 2 && c === 4) return 'The 4 is right, and the line is as steep as you say. But it falls from left to right, so its ' + YVAL + 's have changed sign. What does a reflection do to the number multiplying ' + mx('x') + '?';
        if (c === 4) return 'The 4 is right. Now the number multiplying ' + mx('x') + ': from ' + pt([0, 4]) + ', go 1 across to the next marked point. How far does the line rise or fall?';
        if (m === -2) return 'The −2 is right. The number on the end moves the line up or down, so it is the ' + YVAL + ' where ' + mx('x = 0') + '.';
        return 'Start where the line crosses the ' + YA + ': that gives the number on the end. Then go 1 across from there and see how far the line rises or falls.';
      },
      win: () => mx('y = −2x + 4') + '. The line ' + YX + ' has been stretched by a factor of 2 and reflected in the ' + XA + ', then moved up 4, so it crosses the ' + YA + ' at 4.',
      won() { bl.mark('good'); bl.lock(); hold.innerHTML = fallPic(1, { h: PIC }); },
      solve() { bl.set([-2, 4]); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
