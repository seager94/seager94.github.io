/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "y = x^2 − 4" -> maths markup. x is blue, y is purple, any other letter (a, c) stays ink. ^2 becomes a raised 2.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => {
    const m = /^([−-]?\d*)([a-z]{1,2})(\^(\d))?$/.exec(t);
    if (!m) return t;
    return m[1] + m[2].split('').map(c => '<i class="v' + (c === 'y' ? ' y' : c === 'x' ? '' : ' p') + '">' + c + '</i>').join('') + (m[4] ? '<sup>' + m[4] + '</sup>' : '');
  }).join(' ') + '</span>';
}
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const num = s => { s = String(s).trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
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

// Slider for a number the student chooses (a or c in a rule). The letter stays ink: blue is kept for x.
function makeParam(host, name, min, max, value, onInput) {
  const row = h('<div class="slider"><label for="sl-' + name + '"><span class="m"><i class="v p">' + name + '</i> = <span class="val"></span></span></label>' +
    '<span class="end">' + nf(min) + '</span><input id="sl-' + name + '" type="range" min="' + min + '" max="' + max + '" step="1" value="' + value + '"><span class="end">' + max + '</span></div>');
  const inp = $('input', row), out = $('.val', row);
  const paint = () => { out.textContent = nf(+inp.value); inp.style.setProperty('--fill', ((inp.value - min) / (max - min) * 100) + '%'); };
  inp.addEventListener('input', () => { paint(); onInput(+inp.value); });
  paint();
  host.append(row);
  return { value: () => +inp.value, set(v) { inp.value = v; paint(); onInput(+v); }, lock() { inp.disabled = true; } };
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
// A finished table laid across the page.
const stillTable = (xs, ys) => '<table class="tbl gq-st"><tr><th scope="row">' + mx('x') + '</th>' + xs.map(v => '<td>' + nf(v) + '</td>').join('') +
  '</tr><tr><th scope="row">' + mx('y') + '</th>' + ys.map(v => '<td>' + nf(v) + '</td>').join('') + '</tr></table>';
// A table for the Why? panels: every cell is HTML, column ok is shaded.
const workTable = (heads, rows, ok) => '<table class="tbl v gq-w"><tr>' + heads.map(x => '<th>' + x + '</th>').join('') + '</tr>' +
  rows.map(r => '<tr>' + r.map((c, j) => '<td' + (j === ok ? ' class="ok"' : '') + '>' + c + '</td>').join('') + '</tr>').join('') + '</table>';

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
// The route to a point: across from the origin, then up or down. With words = true, the two legs are labelled.
function route(pl, p, words) {
  let s = '<path class="pp-gd" d="M' + pl.X(0) + ' ' + pl.Y(0) + 'H' + pl.X(p[0]) + 'V' + pl.Y(p[1]) + '"/>';
  if (words) {
    const ac = Math.abs(p[0]) + (p[0] < 0 ? ' left' : ' across'), up = Math.abs(p[1]) + (p[1] < 0 ? ' down' : ' up');
    if (p[0]) s += '<text class="pp-st" x="' + pl.X(p[0] / 2) + '" y="' + (pl.Y(0) - 6) + '" text-anchor="middle">' + ac + '</text>';
    if (p[1]) s += '<text class="pp-st" x="' + (pl.X(p[0]) + (p[0] < 0 ? -6 : 6)) + '" y="' + (pl.Y(p[1] / 2) + 4) + '"' + (p[0] < 0 ? ' text-anchor="end"' : '') + '>' + up + '</text>';
  }
  return s;
}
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
// Ruler lines from point to point.
const poly = (pl, ps, cls) => '<polyline class="gq-seg' + (cls ? ' ' + cls : '') + '" points="' + ps.map(p => pl.X(p[0]) + ',' + pl.Y(p[1])).join(' ') + '"/>';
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

// Sort tables of values into groups. Every table shares the x-values xs, shown once above them.
// items: [{ name, ys, want: index into groups, hints: one for each wrong group }]
function makeSort(host, xs, items, groups, ctx) {
  const pick = items.map(() => null);
  let locked = false;
  const cells = (head, vals) => '<table class="tbl gq-mini"><tr><th scope="row">' + head + '</th>' + vals.map(v => '<td>' + nf(v) + '</td>').join('') + '</tr></table>';
  const list = h('<div class="gq-sort"><div class="gq-row gq-top"><span></span>' + cells(mx('x'), xs) + '</div></div>');
  const rows = items.map((it, i) => {
    const row = h('<div class="gq-row"><span class="av" aria-hidden="true">' + it.name + '</span>' + cells(mx('y'), it.ys) +
      '<div class="yn" role="group" aria-label="Table ' + it.name + '">' + groups.map(g => '<button type="button" aria-pressed="false">' + g + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('.yn button')];
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    list.append(row);
    return { row, btns };
  });
  function paint(i) {
    rows[i].btns.forEach((b, k) => b.setAttribute('aria-pressed', pick[i] === k));
    rows[i].row.classList.remove('bad', 'good');
    const w = $('.gq-hint', rows[i].row); if (w) w.remove();
  }
  host.append(list);
  return {
    wrong: () => items.map((it, i) => pick[i] !== it.want ? i : -1).filter(i => i >= 0),
    hint(i) { paint(i); rows[i].row.classList.add('bad'); rows[i].row.append(h('<p class="gq-hint">' + items[i].hints[pick[i]] + '</p>')); },
    lock() { locked = true; rows.forEach((r, i) => { paint(i); r.row.classList.add('good'); r.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { items.forEach((it, i) => { pick[i] = it.want; paint(i); }); }
  };
}

/* ---------- cards ---------- */
const XS = [-3, -2, -1, 0, 1, 2, 3], YS = XS.map(x => x * x);          // y = x^2
const P_SQ = XS.map(x => [x, x * x]);
const D1 = [-5, -3, -1, 1, 3, 5], D2 = [2, 2, 2, 2, 2];                 // its first and second differences
const X2 = [-1, 0, 1, 2, 3], Y2 = X2.map(x => x * x - 2 * x);          // y = x^2 − 2x: 3, 0, −1, 0, 3
const P_2 = X2.map((x, i) => [x, Y2[i]]);
const HEADS = [mx('x'), mx('y')];
const SQ_PLANE = { x: [-3, 3], y: [0, 9] };                             // the grid for y = x^2
const key = p => p[0] + ',' + p[1];
const BOXES = '<span class="m">(</span>{}<span class="m">,</span>{}<span class="m">)</span>';
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const dots = (ps, c) => ps.map(p => ({ p, c: c || '' }));
// The rules as the sliders write them: y = x^2 + c and y = ax^2.
const ruleC = c => mx('y = x^2' + (c ? (c > 0 ? ' + ' + c : ' − ' + (-c)) : ''));
const ruleA = a => mx('y = ' + (a === 1 ? '' : a === -1 ? '−' : nf(a)) + 'x^2');
const SORT_X = [0, 1, 2, 3, 4];
const SORT = [
  { name: 'A', ys: [3, 5, 7, 9, 11], want: 0, hints: ['',
      'The second differences are all 0, but that only says the first differences never change. What does a table with constant first differences count as?',
      'Work out the first differences: 5 − 3, then 7 − 5, and so on. What do you notice?'] },
  { name: 'B', ys: [1, 2, 5, 10, 17], want: 1, hints: [
      'The first differences are 1, 3, 5, 7. They are not all the same, so it is not linear. How do those four numbers change?', '',
      'The first differences are 1, 3, 5, 7. Now find the differences between those.'] },
  { name: 'C', ys: [1, 2, 4, 8, 16], want: 2, hints: [
      'The first differences are 1, 2, 4, 8. Are they all the same?',
      'The first differences are 1, 2, 4, 8, so the second differences are 1, 2, 4. Are those all the same?', ''] },
  { name: 'D', ys: [10, 9, 6, 1, -6], want: 1, hints: [
      'The first differences are −1, −3, −5, −7. They are not all the same. How do they change each time?', '',
      'A table can fall and still have a pattern. The first differences are −1, −3, −5, −7. Find the differences between those.'] }
];

const cards = [

/* 1 */ {
  prompt: 'Complete the table of values for ' + mx('y = x^2') + '.',
  sub: 'The arc of water from a drinking fountain is a curve, and rules with ' + mx('x^2') + ' in them draw curves like it. ' + mx('x^2') + ' means ' + mx('x × x') + '.',
  why: () => whyBox(workTable([mx('x'), mx('x × x'), mx('y')], XS.map(x => [nf(x), nf(x) + ' × ' + nf(x), x * x]), 2), null, [
    sqm(-3) + ' means ' + mx('−3 × −3') + '. A negative times a negative is positive, so it is 9, the same as ' + mx('3 × 3') + '.',
    'That is why the table reads the same from both ends: 9, 4, 1, 0, 1, 4, 9. No value of ' + mx('x') + ' gives a negative ' + mx('y') + '.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeTable(stage, XS, {}, ctx, { heads: HEADS, name: 'y when x is' });
    return {
      check() {
        const v = tb.vals();
        const empty = XS.map((x, k) => isNaN(v[k]) ? k : -1).filter(k => k >= 0);
        if (empty.length) { empty.forEach(k => tb.mark(k, 'bad')); return 'Fill every box with a whole number.'; }
        const bad = XS.map((x, k) => v[k] !== YS[k] ? k : -1).filter(k => k >= 0);
        if (!bad.length) return true;
        bad.forEach(k => tb.mark(k, 'bad'));
        if (bad.length > 1 && bad.every(k => Math.abs(v[k]) === 2 * Math.abs(XS[k]))) return 'Those are 2 × ' + mx('x') + '. Squaring is different: ' + mx('x^2') + ' means ' + mx('x × x') + ', the number times itself.';
        const neg = bad.find(k => XS[k] < 0 && v[k] === -YS[k]);
        if (neg != null) { const x = nf(XS[neg]); return 'Look at ' + mx('x = ' + x) + '. ' + sqm(XS[neg]) + ' means ' + mx(x + ' × ' + x) + '. What sign does a negative times a negative have?'; }
        if (bad.length > 1 && bad.every(k => v[k] === XS[k])) return 'Those are the ' + mx('x') + '-values again. Square each one: multiply it by itself.';
        const x = XS[bad[0]];
        if (x === 0) return 'Check ' + mx('x = 0') + '. What is 0 × 0?';
        return 'Check ' + mx('x = ' + nf(x)) + '. Multiply ' + nf(x) + ' by itself' + (x < 0 ? ', and think about the sign of a negative times a negative.' : '.');
      },
      win: () => '9, 4, 1, 0, 1, 4, 9. A negative number squared is positive: ' + sqm(-3) + ' is ' + mx('−3 × −3 = 9') + '.',
      won() { XS.forEach((x, k) => tb.mark(k, 'good')); tb.lock(); },
      solve() { tb.set(YS); }
    };
  }
},

/* 2 */ {
  prompt: 'Plot the seven pairs from your table as points.',
  sub: 'Each column is one point: ' + mx('x') + ' across, then ' + mx('y') + ' up. Tap a crossing to place a point; tap a point again to take it off.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: P_SQ.map(p => ({ p, c: '', t: eq(p, [-2, 4]) ? '(−2, 4)' : '', dx: -10, dy: -9 })) }, SQ_PLANE), pl => pl.under(route(pl, [-2, 4], true))), 12, [
    'Take the column ' + mx('x = −2') + ', ' + mx('y = 4') + '. Go 2 left of the origin, then 4 up. That is the point ' + pt([-2, 4]) + '.',
    pt([-2, 4]) + ' and ' + pt([2, 4]) + ' sit at the same height, because ' + sqm(-2) + ' and ' + mx('2<sup>2</sup>') + ' are both 4.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    stage.append(duo);
    duo.append(h(stillTable(XS, YS)));
    const pl = makePlane(duo, Object.assign({ max: 7, h: NARROW() ? 'min(26rem,58vh)' : 'min(21rem,48vh)' }, SQ_PLANE), n => ctx.touch(n > 0));
    return {
      check() {
        const P = pl.placed(), want = P_SQ.map(key);
        const extra = P.filter(p => !want.includes(key(p))), missing = P_SQ.filter(r => !P.some(p => eq(p, r)));
        if (!extra.length && !missing.length) return true;
        if (extra.length) { const p = extra[0]; return 'Your point at ' + mx('x = ' + nf(p[0])) + ' is ' + p[1] + ' up. Check the column for ' + mx('x = ' + nf(p[0])) + ' in the table.'; }
        if (missing.every(r => r[0] < 0)) return 'Those points are right. The columns with a negative ' + mx('x') + ' still need points: negative ' + mx('x') + '-values are to the left of the ' + mx('y') + '-axis.';
        return 'Those points are right. ' + plural(missing.length, 'more column') + ' of the table still need' + (missing.length === 1 ? 's' : '') + ' a point.';
      },
      win: () => 'All seven points are on. They do not lie on a straight line: the climb from one point to the next keeps changing.',
      won() { pl.lock(); },
      solve() { pl.set(P_SQ); }
    };
  }
},

/* 3 */ {
  prompt: 'How should the seven points be joined to show ' + mx('y = x^2') + '?',
  why: () => whyBox(stillPlane({ x: [0, 2], y: [0, 2], ux: 90, fixed: [{ p: [0, 0], c: '' }, { p: [1, 1], c: '' }, { p: [0.5, 0.25], c: 'ok', t: '(½, ¼)', dx: 10, dy: 16 }] },
    pl => pl.under(poly(pl, [[0, 0], [1, 1], [2, 4]], 'ink') + parab(pl, 1, 0, 0))), 13, [
    'Halfway between ' + mx('x = 0') + ' and ' + mx('x = 1') + ' the rule gives ' + mx('½ × ½ = ¼') + '. The ruler line (dashed) is at ½ there, which is too high.',
    'The rule works for every ' + mx('x') + ', not only whole numbers, so the points in between fill in a smooth curve that bends under the ruler lines.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const pic = (label, draw) => stillPlane(Object.assign({ bare: true, nonum: true, label, fixed: dots(P_SQ) }, SQ_PLANE), draw);
    const ch = makeChoices(ctl, [
      pic('Ruler lines from point to point.', pl => pl.under(poly(pl, P_SQ))) + '<span>Ruler lines from point to point, with a sharp corner at the bottom</span>',
      pic('A smooth curve through the points.', pl => pl.under(parab(pl, 1, 0, 0))) + '<span>A smooth curve, rounded at the bottom</span>',
      pic('The points left as dots.') + '<span>Leave them as dots: the rule only works for whole numbers</span>'
    ], ctx);
    ch.node.classList.add('gq-three', 'gq-pics');
    const why = [
      'Test a value between two points. At ' + mx('x = ½') + ' the rule gives ' + mx('½ × ½') + '. Is that on the ruler line from ' + pt([0, 0]) + ' to ' + pt([1, 1]) + ', or below it?',
      '',
      'The rule works for every number, not only whole numbers: try ' + mx('x = ½') + '. So there are points in between. What shape do they make?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'A smooth curve. Between the points the rule still works: at ' + mx('x = ½') + ', ' + mx('y = ¼') + ', which is below the ruler line. So the bottom is rounded, not a sharp corner.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 4 */ {
  prompt: 'From each column to the next, how much does ' + mx('y') + ' change?',
  sub: 'Take each ' + mx('y') + '-value minus the one before it. These six numbers are the <b>first differences</b>.',
  why: () => whyBox(stillDiffs(XS, YS, [{ label: 'First differences', vals: D1 }]), null, [
    'Each first difference is a ' + mx('y') + '-value minus the one before it: ' + mx('4 − 9 = −5') + ', then ' + mx('1 − 4 = −3') + ', and so on.',
    'On the left the curve is falling, so the changes are negative. On the right it is rising, so they are positive.'
  ]),
  build(stage, ctl, ctx) {
    const df = makeDiffs(stage, XS, YS, [{ label: 'First differences', ask: true, name: 'First difference' }], ctx);
    return {
      check() {
        const v = df.vals();
        const empty = D1.map((d, k) => isNaN(v[k]) ? k : -1).filter(k => k >= 0);
        if (empty.length) { empty.forEach(k => df.mark(k, 'bad')); return INT; }
        const bad = D1.map((d, k) => v[k] !== d ? k : -1).filter(k => k >= 0);
        if (!bad.length) return true;
        bad.forEach(k => df.mark(k, 'bad'));
        if (bad.every(k => v[k] === -D1[k])) {
          return bad[0] < 3 && bad.every(k => k < 3)
            ? 'The sizes are right. From 9 to 4, does ' + mx('y') + ' rise or fall? Show a fall with a negative number.'
            : 'The sizes are right, but the signs are not. Take the next ' + mx('y') + '-value minus the one before it: the first is ' + mx('4 − 9') + '.';
        }
        const k = bad[0];
        return 'Check the change from ' + mx('y = ' + YS[k]) + ' to ' + mx('y = ' + YS[k + 1]) + '. Work out ' + mx(YS[k + 1] + ' − ' + YS[k]) + '.';
      },
      win: () => 'The first differences are −5, −3, −1, 1, 3, 5. They are not all the same, which is why the points are not in a straight line.',
      won() { D1.forEach((d, k) => df.mark(k, 'good')); df.lock(); },
      solve() { df.set(D1); }
    };
  }
},

/* 5 */ {
  prompt: 'Now find the change from each first difference to the next.',
  sub: 'These five numbers are the <b>second differences</b>.',
  why: () => whyBox(stillDiffs(XS, YS, [{ label: 'First differences', vals: D1 }, { label: 'Second differences', vals: D2 }]), null, [
    'From −5 to −3 is 2 steps up the number line: ' + mx('−3 − (−5) = −3 + 5 = 2') + '. From −1 to 1 is also 2 steps up.',
    'Every second difference is 2. The climb changes from column to column, but it always changes by the same amount.'
  ]),
  build(stage, ctl, ctx) {
    const df = makeDiffs(stage, XS, YS, [{ label: 'First differences', vals: D1 }, { label: 'Second differences', ask: true, name: 'Second difference' }], ctx);
    return {
      check() {
        const v = df.vals();
        const empty = D2.map((d, k) => isNaN(v[k]) ? k : -1).filter(k => k >= 0);
        if (empty.length) { empty.forEach(k => df.mark(k, 'bad')); return INT; }
        const bad = D2.map((d, k) => v[k] !== d ? k : -1).filter(k => k >= 0);
        if (!bad.length) return true;
        bad.forEach(k => df.mark(k, 'bad'));
        const k = bad[0], a = nf(D1[k]), b = nf(D1[k + 1]);
        if (v[k] === -2) return 'From ' + a + ' to ' + b + ' is a rise, not a fall: ' + b + ' is further right on a number line. What sign does a rise have?';
        if (D1[k] < 0 && Math.abs(v[k]) === Math.abs(D1[k]) + Math.abs(D1[k + 1]) && k !== 2) return 'Check ' + mx(b + ' − (' + a + ')') + '. Taking away a negative number is the same as adding.';
        if (k === 2 && v[k] === 0) return 'From −1 to 1 you pass through 0. Count every step on a number line.';
        return 'Check the change from ' + a + ' to ' + b + '. Count the steps from ' + a + ' up to ' + b + ' on a number line.';
      },
      win: () => 'Every second difference is 2. The first differences keep changing, but they change by the same amount each time.',
      won() { D2.forEach((d, k) => df.mark(k, 'good')); df.lock(); },
      solve() { df.set(D2); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The smooth curve of ' + mx('y = x^2') + ' is a <b>parabola</b>. Its lowest point is the <b>turning point</b>. The line that folds it onto itself is its <b>axis of symmetry</b>.',
  sub: 'Here the turning point is ' + pt([0, 0]) + ', and the axis of symmetry is the ' + mx('y') + '-axis, which is the line ' + mx('x = 0') + '.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillPlane({ x: [-4, 4], y: [-2, 9], fixed: dots(P_SQ) }, pl => {
      pl.under(axisLine(pl, 0, 'axis of symmetry') + parab(pl, 1, 0, 0));
      pl.over(note(pl, 0.4, -1.3, 'turning point (0, 0)'));
    }) + '</div>'));
  }
},

/* 6 */ {
  prompt: 'This parabola is ' + mx('y = x^2 − 4') + '. What are the coordinates of its turning point?',
  why: () => whyBox(stillPlane({ x: [-4, 4], y: [-5, 6], fixed: [{ p: [0, 0], c: 'v' }, { p: [0, -4], c: 'ok', t: '(0, −4)', dx: 10, dy: 16 }] },
    pl => pl.under(parab(pl, 1, 0, 0, 'v') + parab(pl, 1, 0, -4) + note(pl, 0.3, -2, '4 down'))), 13, [
    'Every ' + mx('y') + '-value of ' + mx('y = x^2 − 4') + ' is 4 less than for ' + mx('y = x^2') + ' (purple), so the whole parabola sits 4 lower.',
    'The turning point moves from ' + pt([0, 0]) + ' down to ' + pt([0, -4]) + '. Check: at ' + mx('x = 0') + ', ' + mx('y = 0 − 4 = −4') + '.'
  ]),
  build(stage, ctl, ctx) {
    const T = [0, -4];
    const pl = makePlane(stage, { x: [-4, 4], y: [-5, 6], still: true, h: 'min(18.5rem,42vh)', label: 'The parabola y = x squared minus 4.' });
    pl.under(parab(pl, 1, 0, -4));
    const bl = makeBlanks(ctl, '<span>The turning point is</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
    return {
      pl,
      check() {
        const v = bl.vals();
        if (eq(v, T)) return true;
        bl.mark('bad');
        if (isNaN(v[0]) || isNaN(v[1])) return INT;
        if (eq(v, [-4, 0])) return 'Those are the right two numbers, in the other order. The ' + mx('x') + '-coordinate (across) comes first.';
        if (eq(v, [0, 4])) return 'The ' + mx('x') + '-coordinate is right. Is the lowest point above the ' + mx('x') + '-axis or below it?';
        if (v[1] === 0 && Math.abs(v[0]) === 2) return 'That is a point where the parabola crosses the ' + mx('x') + '-axis. The turning point is its lowest point.';
        if (eq(v, [0, 0])) return pt([0, 0]) + ' is the turning point of ' + mx('y = x^2') + '. The − 4 in this rule moves every point. Which way, and how far?';
        if (v[0] === 0) return 'The ' + mx('x') + '-coordinate is right. Now read the height of the lowest point from the ' + mx('y') + '-axis.';
        if (v[1] === -4) return 'The ' + mx('y') + '-coordinate is right. The lowest point sits on the ' + mx('y') + '-axis. What is ' + mx('x') + ' there?';
        return 'Find the lowest point of the curve. Read how far across it is, then how far up or down.';
      },
      win: () => pt(T) + '. At ' + mx('x = 0') + ', ' + mx('y = 0 − 4 = −4') + ', and every other ' + mx('x') + ' gives a bigger ' + mx('y') + '. It is ' + mx('y = x^2') + ' moved down 4.',
      won() { bl.mark('good'); bl.lock(); pl.fixed.push({ p: T, c: 'ok', t: '(0, −4)', dx: 10, dy: 16 }); pl.redraw(); },
      solve() { bl.set(T); },
      recap: () => 'The turning point of ' + mx('y = x^2 − 4') + ' is ' + pt(T) + '.'
    };
  },
  then: {
    prompt: 'Which line is the axis of symmetry of ' + mx('y = x^2 − 4') + '?',
    why: () => whyBox(stillPlane({ x: [-4, 4], y: [-5, 6], fixed: [{ p: [-3, 5], c: '' }, { p: [3, 5], c: '' }, { p: [0, -4], c: 'ok' }] },
      pl => pl.under(axisLine(pl, 0) + parab(pl, 1, 0, -4) + '<path class="pp-gd" d="M' + pl.X(-3) + ' ' + pl.Y(5) + 'H' + pl.X(3) + '"/>' + note(pl, -1.5, 5.3, '3 left', 'middle') + note(pl, 1.5, 5.3, '3 right', 'middle'))), 13, [
      'Fold the parabola along the ' + mx('y') + '-axis and the two halves match: ' + pt([-3, 5]) + ' lands on ' + pt([3, 5]) + '.',
      'Every point on that fold line has an ' + mx('x') + '-coordinate of 0, so the line is called ' + mx('x = 0') + '. It passes through the turning point.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const ch = makeChoices(ctl, [mx('y = 0'), mx('x = 0'), mx('x = −4'), mx('y = −4')], ctx);
      ch.node.classList.add('gq-four');
      const why = [
        mx('y = 0') + ' is the ' + mx('x') + '-axis, a line that runs across. Fold the picture along it: do the two parts of the parabola match?',
        '',
        mx('x = −4') + ' is an upright line 4 to the left of the ' + mx('y') + '-axis. The fold line has to pass through the turning point. What is ' + mx('x') + ' there?',
        mx('y = −4') + ' is a line that runs across, touching the bottom of the parabola. The fold line has to cut the parabola into two matching halves.'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => mx('x = 0') + ': the upright line through the turning point. Every point on it has an ' + mx('x') + '-coordinate of 0, so it is the ' + mx('y') + '-axis.',
        won() { ch.mark(1, 'good'); ch.lock(); pl.under(axisLine(pl, 0, 'axis of symmetry')); },
        solve() { ch.set([1]); }
      };
    }
  }
},

/* 7 */ {
  prompt: 'Choose ' + mx('c') + ' so that the parabola ' + mx('y = x^2 + c') + ' has its turning point at ' + pt([0, 2]) + '.',
  why: () => whyBox(stillPlane({ x: [-4, 4], y: [-5, 7], fixed: [{ p: [0, 0], c: 'v' }, { p: [0, 2], c: 'ok', t: '(0, 2)', dx: 10, dy: 16 }] },
    pl => pl.under(parab(pl, 1, 0, 0, 'v') + parab(pl, 1, 0, 2))), 12, [
    'With ' + mx('c = 2') + ' the rule is ' + mx('y = x^2 + 2') + '. Every ' + mx('y') + '-value is 2 more than for ' + mx('y = x^2') + ' (purple).',
    'So every point moves up 2, and the turning point goes from ' + pt([0, 0]) + ' to ' + pt([0, 2]) + '. The shape and the axis of symmetry stay the same.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, { x: [-4, 4], y: [-5, 7], still: true, h: 'min(19rem,44vh)' });
    const rd = h('<div class="readout" aria-live="polite"></div>');
    stage.append(rd);
    let moved = false;
    const show = c => { pl.live(parab(pl, 1, 0, c)); rd.innerHTML = ruleC(c); pl.svg.setAttribute('aria-label', 'The parabola y = x squared ' + (c < 0 ? 'minus ' + (-c) : 'plus ' + c) + '.'); if (moved) ctx.touch(true); };
    const sl = makeParam(ctl, 'c', -4, 4, 0, show);
    show(0);
    moved = true;
    return {
      check() {
        const c = sl.value();
        if (c === 2) return true;
        if (c === -2) return 'With ' + mx('c = −2') + ' the turning point is 2 below the ' + mx('x') + '-axis. The target, ' + pt([0, 2]) + ', is above it.';
        return 'With ' + mx('c = ' + nf(c)) + ' the turning point is at ' + pt([0, c]) + '. The target is ' + (c < 2 ? 'higher' : 'lower') + ' than that.';
      },
      win: () => mx('c = 2') + '. Adding 2 lifts every point of ' + mx('y = x^2') + ' (purple) up 2, so the turning point moves from ' + pt([0, 0]) + ' to ' + pt([0, 2]) + '.',
      won() { sl.lock(); pl.under(parab(pl, 1, 0, 0, 'v')); pl.fixed.push({ p: [0, 2], c: 'ok' }); pl.redraw(); },
      solve() { sl.set(2); }
    };
  }
},

/* 8 */ {
  prompt: 'This is ' + mx('y = x^2') + '. Predict: what will ' + mx('y = −x^2') + ' look like?',
  sub: 'In ' + mx('−x^2') + ' the squaring is done first, then the result is made negative.',
  why: () => whyBox(stillPlane({ x: [-4, 4], y: [-6, 6], fixed: [{ p: [2, 4], c: 'v', t: '(2, 4)' }, { p: [2, -4], c: 'b', t: '(2, −4)', dy: 18 }] },
    pl => pl.under(parab(pl, 1, 0, 0, 'v') + parab(pl, -1, 0, 0))), 13, [
    'At ' + mx('x = 2') + ', ' + mx('y = x^2') + ' gives 4 and ' + mx('y = −x^2') + ' gives −4. Every height keeps its size but changes sign.',
    'So each point of ' + mx('y = x^2') + ' (purple) flips to the other side of the ' + mx('x') + '-axis. The parabola opens downwards, and ' + pt([0, 0]) + ' is now its highest point.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, { x: [-4, 4], y: [-6, 6], still: true, h: 'min(16rem,36vh)', label: 'The parabola y = x squared.' });
    pl.live(parab(pl, 1, 0, 0));
    const ch = makeChoices(ctl, ['The same curve: squaring makes everything positive', 'The same shape, flipped to open downwards', 'The same curve, moved down 1', 'A narrower curve that still opens upwards'], ctx);
    const why = [
      'Squaring comes first, then the negative. At ' + mx('x = 2') + ', ' + mx('−x^2') + ' is ' + mx('−(2 × 2)') + '. Is that positive?',
      '',
      'Moving down 1 would be ' + mx('y = x^2 − 1') + '. Here every ' + mx('y') + '-value is made negative instead. What happens to the point ' + pt([2, 4]) + '?',
      'Each height keeps its size and only its sign changes. At ' + mx('x = 2') + ' the height 4 becomes ' + mx('−(2 × 2)') + '. Where is that point?'
    ];
    return {
      pl,
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'It flips. Every height changes sign, so ' + pt([2, 4]) + ' becomes ' + pt([2, -4]) + ' and the parabola (purple) opens downwards, like the arc of water from a fountain.',
      won() { ch.mark(1, 'good'); ch.lock(); pl.under(parab(pl, -1, 0, 0, 'v')); },
      solve() { ch.set([1]); },
      recap: () => mx('y = −x^2') + ' is ' + mx('y = x^2') + ' flipped to open downwards.'
    };
  },
  then: {
    prompt: 'Now test other values of ' + mx('a') + ' in ' + mx('y = ax^2') + '. Make a parabola that opens downwards and passes through the marked point ' + pt([1, -3]) + '.',
    why: () => whyBox(stillPlane({ x: [-4, 4], y: [-6, 6], fixed: [{ p: [1, -1], c: 'v', t: '(1, −1)', dx: 10, dy: -7 }, { p: [1, -3], c: 'ok', t: '(1, −3)', dx: 10, dy: 5 }] },
      pl => pl.under(parab(pl, -1, 0, 0, 'v') + parab(pl, -3, 0, 0))), 13, [
      'A negative ' + mx('a') + ' makes every height negative, so the parabola opens downwards. At ' + mx('x = 1') + ', ' + mx('y = −3 × 1 = −3') + '.',
      'Every height of ' + mx('y = −3x^2') + ' is 3 times as far from the ' + mx('x') + '-axis as for ' + mx('y = −x^2') + ' (purple), so the curve is narrower.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      pl.wipe();
      pl.fixed.push({ p: [1, -3], c: 'fx', t: '(1, −3)', dx: 10, dy: 5 });
      pl.redraw();
      const rd = h('<div class="readout" aria-live="polite"></div>');
      stage.append(rd);
      let moved = false;
      const show = a => { pl.live(parab(pl, a, 0, 0)); rd.innerHTML = ruleA(a); pl.svg.setAttribute('aria-label', 'The graph of y = ' + a + ' x squared, and the marked point (1, −3).'); if (moved) ctx.touch(true); };
      const sl = makeParam(ctl, 'a', -3, 3, 1, show);
      show(1);
      moved = true;
      return {
        check() {
          const a = sl.value();
          if (a === -3) return true;
          if (a === 3) return 'With ' + mx('a = 3') + ' the parabola passes through ' + pt([1, 3]) + ', above the ' + mx('x') + '-axis. The marked point is below it. What has to change about ' + mx('a') + '?';
          if (a > 0) return 'With ' + mx('a = ' + a) + ' the parabola opens upwards. Which values of ' + mx('a') + ' made it open downwards?';
          if (a === 0) return 'With ' + mx('a = 0') + ' the rule gives ' + mx('y = 0') + ' for every ' + mx('x') + ': a flat line, not a parabola. Try the negative values.';
          return 'It opens downwards now. At ' + mx('x = 1') + ' your curve is at ' + mx('y = ' + nf(a)) + ', and the marked point is lower. Does the curve need to be wider or narrower?';
        },
        win: () => mx('a = −3') + '. A negative ' + mx('a') + ' opens the parabola downwards. A bigger size of ' + mx('a') + ' makes every height bigger, so the curve is narrower.',
        won() { sl.lock(); pl.fixed[pl.fixed.length - 1].c = 'ok'; pl.redraw(); },
        solve() { sl.set(-3); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A rule whose highest power of ' + mx('x') + ' is ' + mx('x^2') + ', like ' + mx('y = x^2 − 4') + ' or ' + mx('y = −3x^2') + ', is called <b>quadratic</b>. Its graph is a parabola.',
  sub: 'You found that the second differences of ' + mx('y = x^2') + ' are all the same. That is true for every quadratic rule, as long as ' + mx('x') + ' goes up in equal steps.',
  show(stage) { stage.append(h('<div class="br-pic">' + stillDiffs(XS, YS, [{ label: 'First differences', vals: D1 }, { label: 'Second differences', vals: D2 }]) + '</div>')); }
},

/* 9 */ {
  prompt: 'Sort each table: linear, quadratic or neither?',
  sub: 'Linear: the first differences are all the same. Quadratic: the first differences change, but the second differences are all the same.',
  why: () => whyBox(workTable(['Table', 'First differences', 'Second differences'], [
      ['A', '2, 2, 2, 2', '0, 0, 0'], ['B', '1, 3, 5, 7', '2, 2, 2'], ['C', '1, 2, 4, 8', '1, 2, 4'], ['D', '−1, −3, −5, −7', '−2, −2, −2']]), null, [
    'A goes up by 2 every time, so it is linear. B and D have first differences that change, but by the same amount each time (2, and −2), so they are quadratic.',
    'C doubles. Its first differences double too, and so do its second differences, so nothing ever settles: it is neither.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const so = makeSort(ctl, SORT_X, SORT, ['Linear', 'Quadratic', 'Neither'], ctx);
    return {
      check() {
        const wrong = so.wrong();
        if (!wrong.length) return true;
        wrong.forEach(i => so.hint(i));
        return wrong.length === 1 ? 'Look again at table ' + SORT[wrong[0]].name + '. The note under it gives a hint.'
                                  : 'Look again at tables ' + wrong.map(i => SORT[i].name).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. The notes under them give hints.';
      },
      win: () => 'A adds 2 every time: linear. B and D have constant second differences (2, and −2): quadratic. C doubles, so its differences never settle: neither.',
      won() { so.lock(); },
      solve() { so.solve(); }
    };
  }
},

/* 10 */ {
  prompt: 'Where does the parabola ' + mx('y = x^2 + 3') + ' cross the ' + mx('y') + '-axis?',
  sub: 'No graph this time. Think about what ' + mx('x') + ' is at every point on the ' + mx('y') + '-axis.',
  why: () => whyBox(stillPlane({ x: [-4, 4], y: [-1, 10], fixed: [{ p: [0, 3], c: 'ok', t: '(0, 3)', dx: 10, dy: 16 }] }, pl => pl.under(parab(pl, 1, 0, 3))), 11, [
    'Every point on the ' + mx('y') + '-axis has ' + mx('x = 0') + '. Put that into the rule: ' + mx('y = 0<sup>2</sup> + 3 = 3') + '.',
    'So the parabola crosses the ' + mx('y') + '-axis at ' + pt([0, 3]) + ', and its ' + mx('y') + '-intercept is 3. For ' + mx('y = x^2 + c') + ' that is also the turning point.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'The ' + mx('y') + '-intercept is', ctx);
    return {
      check(attempt) {
        const v = ans.value();
        if (v === 3) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type one whole number: the ' + mx('y') + '-value where the parabola crosses the ' + mx('y') + '-axis.';
        if (v === 0) return '0 is where ' + mx('y = x^2') + ' crosses. What does the + 3 do to every point of that parabola?';
        if (v === 9) return '9 is ' + mx('3<sup>2</sup>') + '. On the ' + mx('y') + '-axis, ' + mx('x') + ' is not 3. What is it?';
        if (v === 12) return '12 is ' + mx('3<sup>2</sup> + 3') + ', the height at ' + mx('x = 3') + '. Which value of ' + mx('x') + ' puts a point on the ' + mx('y') + '-axis?';
        if (v === 4) return '4 is the height at ' + mx('x = 1') + '. Which value of ' + mx('x') + ' puts a point on the ' + mx('y') + '-axis?';
        return attempt < 2 ? 'Every point on the ' + mx('y') + '-axis has the same ' + mx('x') + '-coordinate. Put that value into the rule.'
                           : 'On the ' + mx('y') + '-axis, ' + mx('x = 0') + '. Work out ' + mx('0<sup>2</sup> + 3') + '.';
      },
      win: () => '3. On the ' + mx('y') + '-axis ' + mx('x = 0') + ', and ' + mx('0<sup>2</sup> + 3 = 3') + '. The parabola crosses at ' + pt([0, 3]) + ', which is also its turning point.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(3); }
    };
  }
},

/* 11 */ {
  prompt: 'On ' + mx('y = x^2') + ', the point at ' + mx('x = 5') + ' has ' + mx('y = 25') + '. Which other value of ' + mx('x') + ' also gives ' + mx('y = 25') + '?',
  why: () => whyBox(stillPlane({ x: [-6, 6], y: [0, 30], ux: 22, uy: 6, yg: 5, ystep: 5, xstep: 2, fixed: [{ p: [5, 25], c: '', t: '(5, 25)' }, { p: [-5, 25], c: 'ok', t: '(−5, 25)', dx: 10, dy: -9 }] },
    pl => pl.under(axisLine(pl, 0) + parab(pl, 1, 0, 0) + '<path class="pp-gd" d="M' + pl.X(-5) + ' ' + pl.Y(25) + 'H' + pl.X(5) + '"/>' + note(pl, -2.5, 19.5, '5 left', 'middle') + note(pl, 2.5, 19.5, '5 right', 'middle'))), 16, [
    sqm(-5) + ' means ' + mx('−5 × −5') + ', and a negative times a negative is positive: 25.',
    'The parabola is symmetric about the ' + mx('y') + '-axis, so the point 5 to the right has a mirror image 5 to the left, at the same height.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, { x: [-6, 6], y: [0, 30], ux: 22, uy: 6, yg: 5, ystep: 5, xstep: 2, still: true, h: 'min(17rem,38vh)', label: 'The parabola y = x squared.', fixed: [{ p: [5, 25], c: '', t: '(5, 25)' }] });
    pl.under(parab(pl, 1, 0, 0));
    const bl = makeBlanks(ctl, '<span>The other value is</span> <span class="m"><i class="v">x</i> =</span> {}', ctx, ['x-value']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === -5) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number. Start a negative number with a minus sign.';
        if (v === 5) return mx('x = 5') + ' is the one you already have. Look for a different number whose square is 25. Use the symmetry of the parabola.';
        if (Math.abs(v) === 25) return '25 is the ' + mx('y') + '-value. Which other ' + mx('x') + ', multiplied by itself, makes 25?';
        if (v === 0) return mx('0 × 0') + ' is 0, the turning point. Look for the mirror image of ' + pt([5, 25]) + ' on the other side of the axis of symmetry.';
        return mx(nf(v) + ' × ' + nf(v) + ' = ' + v * v) + ', not 25. The point you want is the mirror image of ' + pt([5, 25]) + ' in the axis of symmetry.';
      },
      win: () => mx('x = −5') + ', because ' + sqm(-5) + ' is ' + mx('−5 × −5 = 25') + '. The two points are mirror images, 5 either side of the axis of symmetry.',
      won() {
        bl.mark('good'); bl.lock();
        pl.fixed.push({ p: [-5, 25], c: 'ok', t: '(−5, 25)', dx: 10, dy: -9 }); pl.redraw();
        pl.under('<path class="pp-gd" d="M' + pl.X(-5) + ' ' + pl.Y(25) + 'H' + pl.X(5) + '"/>');
      },
      solve() { bl.set([-5]); }
    };
  }
},

/* 12 */ {
  prompt: 'Complete the table of values for ' + mx('y = x^2 − 2x') + '.',
  sub: 'For each ' + mx('x') + ', square it, then take away 2 lots of it.',
  why: () => whyBox(workTable([mx('x'), mx('x^2 − 2x'), mx('y')], [
      ['−1', '1 − (−2) = 1 + 2', 3], ['0', '0 − 0', 0], ['1', '1 − 2', '−1'], ['2', '4 − 4', 0], ['3', '9 − 6', 3]], 2), null, [
    'At ' + mx('x = −1') + ': ' + sqm(-1) + ' is ' + mx('−1 × −1 = 1') + ', and ' + mx('2x') + ' is ' + mx('2 × −1 = −2') + '.',
    'Taking away −2 is the same as adding 2, so ' + mx('y = 1 + 2 = 3') + '.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    stage.append(duo);
    const tb = makeTable(duo, X2, {}, ctx, { heads: HEADS, name: 'y when x is' });
    return {
      duo,
      check() {
        const v = tb.vals();
        const empty = X2.map((x, k) => isNaN(v[k]) ? k : -1).filter(k => k >= 0);
        if (empty.length) { empty.forEach(k => tb.mark(k, 'bad')); return INT; }
        const bad = X2.map((x, k) => v[k] !== Y2[k] ? k : -1).filter(k => k >= 0);
        if (!bad.length) return true;
        bad.forEach(k => tb.mark(k, 'bad'));
        if (bad.length > 1 && X2.every((x, k) => v[k] === x * x)) return 'Those are the values of ' + mx('x^2') + '. This rule also takes away ' + mx('2x') + ': subtract 2 lots of ' + mx('x') + ' from each one.';
        if (bad[0] === 0) {
          if (v[0] === 1) return 'Look at ' + mx('x = −1') + '. ' + sqm(-1) + ' means ' + mx('−1 × −1') + '. What sign does a negative times a negative have?';
          if (v[0] === -1) return 'Look at ' + mx('x = −1') + '. ' + sqm(-1) + ' is 1, and ' + mx('2x') + ' is ' + mx('2 × −1 = −2') + '. What happens when you take away a negative number?';
          if (v[0] === -3) return 'Look at ' + mx('x = −1') + '. Start with ' + sqm(-1) + ', which means ' + mx('−1 × −1') + ': is that negative? Then take away ' + mx('2 × −1') + '.';
        }
        const x = X2[bad[0]];
        return 'Check ' + mx('x = ' + nf(x)) + '. Work out ' + mx(nf(x) + ' × ' + nf(x)) + ', then take away ' + mx('2 × ' + nf(x)) + '.';
      },
      win: () => '3, 0, −1, 0, 3. At ' + mx('x = −1') + ': ' + sqm(-1) + ' is 1, and taking away ' + mx('2 × −1 = −2') + ' adds 2, giving 3.',
      won() { X2.forEach((x, k) => tb.mark(k, 'good')); tb.lock(); },
      solve() { tb.set(Y2); },
      recap: () => 'For ' + mx('y = x^2 − 2x') + ', the ' + mx('x') + '-values −1 to 3 give ' + mx('y') + ' = 3, 0, −1, 0, 3.'
    };
  },
  then: {
    prompt: 'Your five points are plotted. What is the turning point of ' + mx('y = x^2 − 2x') + '?',
    sub: 'The ' + mx('y') + '-values read the same from both ends. Use that.',
    why: () => whyBox(stillPlane({ x: [-2, 4], y: [-2, 4], fixed: P_2.map(p => ({ p, c: eq(p, [1, -1]) ? 'ok' : '', t: eq(p, [1, -1]) ? '(1, −1)' : '', dx: 10, dy: 16 })) },
      pl => pl.under(axisLine(pl, 1) + parab(pl, 1, -2, 0) + '<path class="pp-gd" d="M' + pl.X(-1) + ' ' + pl.Y(3) + 'H' + pl.X(3) + '"/>')), 14, [
      pt([0, 0]) + ' and ' + pt([2, 0]) + ' are at the same height, and so are ' + pt([-1, 3]) + ' and ' + pt([3, 3]) + '. Halfway between each pair is ' + mx('x = 1') + ', the axis of symmetry.',
      'The turning point is on that line. At ' + mx('x = 1') + ', ' + mx('y = 1 − 2 = −1') + ', so it is ' + pt([1, -1]) + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const T = [1, -1];
      const pl = makePlane(p1.duo, { x: [-2, 4], y: [-2, 4], still: true, h: 'min(16rem,36vh)', fixed: dots(P_2) });
      const bl = makeBlanks(ctl, '<span>The turning point is</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
      return {
        check() {
          const v = bl.vals();
          if (eq(v, T)) return true;
          bl.mark('bad');
          if (isNaN(v[0]) || isNaN(v[1])) return INT;
          if (eq(v, [-1, 1])) return 'Those are the right two numbers, in the other order. The ' + mx('x') + '-coordinate comes first.';
          if (eq(v, [0, 0]) || eq(v, [2, 0])) return pt(v) + ' is on the parabola, but another point is at the same height. The turning point is on the axis of symmetry, halfway between them.';
          if (eq(v, [-1, 3]) || eq(v, [3, 3])) return pt(v) + ' is one of the highest points in the table. The turning point of this parabola is its lowest point.';
          if (v[0] === 1) return 'The ' + mx('x') + '-coordinate is right. Read the ' + mx('y') + '-value for ' + mx('x = 1') + ' from your table, and check its sign.';
          if (v[1] === -1) return 'The ' + mx('y') + '-coordinate is right. Which ' + mx('x') + ' in your table gives that ' + mx('y') + '-value?';
          return 'Find the two columns with the same ' + mx('y') + '-value. The turning point is halfway between them, at the lowest ' + mx('y') + ' in the table.';
        },
        win: () => pt(T) + '. The pairs ' + pt([0, 0]) + ', ' + pt([2, 0]) + ' and ' + pt([-1, 3]) + ', ' + pt([3, 3]) + ' are mirror images in the line ' + mx('x = 1') + ', so the lowest point is on it.',
        won() {
          bl.mark('good'); bl.lock();
          pl.fixed.forEach(f => { if (eq(f.p, T)) { f.c = 'ok'; f.t = '(1, −1)'; f.dx = 10; f.dy = 16; } });
          pl.redraw();
          pl.under(axisLine(pl, 1) + parab(pl, 1, -2, 0));
        },
        solve() { bl.set(T); }
      };
    }
  }
},

/* 13 */ {
  prompt: 'Three students explain parabolas. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: P_SQ.map(p => ({ p, c: '', t: eq(p, [-3, 9]) ? '(−3, 9)' : '', dx: 10, dy: 16 })) }, SQ_PLANE), pl => pl.under(parab(pl, 1, 0, 0))), 11, [
    sqm(-3) + ' is ' + mx('−3 × −3 = 9') + ', so the point is ' + pt([-3, 9]) + ', level with ' + pt([3, 9]) + '. The rule works between the points too, so the curve is smooth.',
    'Adding 2 to the rule would lift this whole picture up 2, taking the turning point from ' + pt([0, 0]) + ' to ' + pt([0, 2]) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Mia', say: '“' + sqm(-3) + ' is −9, because the 3 has a minus sign.”', agree: false,
        hint: 'Write ' + sqm(-3) + ' as a multiplication. What sign does a negative times a negative have?',
        why: sqm(-3) + ' is ' + mx('−3 × −3 = 9') + '. A square is never negative, so ' + mx('y = x^2') + ' never dips below the ' + mx('x') + '-axis.' },
      { who: 'Jack', say: '“To graph ' + mx('y = x^2') + ', join the points with a ruler. The bottom is a sharp V.”', agree: false,
        hint: 'Test a value between two points. What does the rule give at ' + mx('x = ½') + '? Is that on the ruler line from ' + pt([0, 0]) + ' to ' + pt([1, 1]) + '?',
        why: 'The rule works between the plotted points too: (½, ¼) is under the ruler line. A parabola is a smooth curve, rounded at its turning point.' },
      { who: 'Priya', say: '“' + mx('y = x^2 + 2') + ' is ' + mx('y = x^2') + ' moved up 2, so its turning point is ' + pt([0, 2]) + '.”', agree: true,
        hint: 'Compare the two rules at ' + mx('x = 0') + ', then at ' + mx('x = 1') + '. How much bigger is ' + mx('x^2 + 2') + ' each time?',
        why: 'Adding 2 lifts every point by 2. The turning point moves from ' + pt([0, 0]) + ' to ' + pt([0, 2]) + ', and the axis of symmetry stays at ' + mx('x = 0') + '.' }
    ];
    const cl = makeClaims(ctl, claims, ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(i => cl.hint(i));
        return wrong.length === 1 ? 'Look again at what ' + claims[wrong[0]].who + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + wrong.map(i => claims[i].who).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. The notes under them give hints.';
      },
      win: () => 'Priya is right. Mia forgot that a negative times a negative is positive. Jack’s ruler lines miss the points in between, which make a smooth curve.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'The curve'], [3, 'Differences'], [6, 'Moving the parabola'], [9, 'Quadratic or not'], [11, 'Reading a parabola'], [14, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.innerHTML = 'A quadratic rule draws a parabola.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const svg = body => '<svg viewBox="0 0 60 50" aria-hidden="true"><path d="M4 42H56M30 4V48" fill="none" stroke="#1C1E21" stroke-width="1.5"/>' + body + '</svg>';
  const up = svg('<path class="gq-cv" d="M12 6Q30 78 48 6"/><circle class="pp-p ok" cx="30" cy="42" r="4"/>');
  const both = svg('<path class="gq-cv" d="M16 4Q30 64 44 4"/><path class="gq-cv v" d="M8 48Q30 22 52 48"/>');
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + sqm(-3) + '</span><span>A negative number squared is positive: ' + sqm(-3) + ' is ' + mx('−3 × −3 = 9') + '. So ' + mx('x = −3') + ' and ' + mx('x = 3') + ' give the same ' + mx('y') + '.</span></li>' +
    '<li><span class="art">' + up + '</span><span>The points of a quadratic rule join in a smooth curve, a parabola. It has a turning point and an axis of symmetry, and no sharp corner.</span></li>' +
    '<li><span class="art"><span class="m">2, 2, 2</span></span><span>In a table, a linear rule has constant first differences. A quadratic rule has constant second differences.</span></li>' +
    '<li><span class="art">' + both + '</span><span>In ' + mx('y = ax^2 + c') + ', ' + mx('c') + ' moves the parabola up or down, so the turning point is (0, ' + mx('c') + '). A negative ' + mx('a') + ' opens it downwards, and a bigger ' + mx('a') + ' makes it narrower.</span></li></ul>'));
}
