/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "h = 6t − t^2" -> maths markup. Pass maths only: every letter is set as a variable.
// x and t (the inputs) are blue; h, A, P and y (the outputs) are purple; any other letter stays ink. ^2 becomes a raised 2.
function mx(s) {
  return '<span class="m">' + String(s).replace(/[a-zA-Z]/g, c => '<i class="v' + ('xt'.includes(c) ? '' : 'hAPy'.includes(c) ? ' y' : ' p') + '">' + c + '</i>').replace(/\^(\d)/g, '<sup>$1</sup>') + '</span>';
}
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
// A finished table laid across the page. heads: the two row labels.
const stillTable = (xs, ys, heads) => '<table class="tbl gq-st"><tr><th scope="row">' + heads[0] + '</th>' + xs.map(v => '<td>' + nf(v) + '</td>').join('') +
  '</tr><tr><th scope="row">' + heads[1] + '</th>' + ys.map(v => '<td>' + nf(v) + '</td>').join('') + '</tr></table>';
// A table for the Why? panels: every cell is HTML, column ok is shaded.
const workTable = (heads, rows, ok) => '<table class="tbl v gq-w"><tr>' + heads.map(x => '<th>' + x + '</th>').join('') + '</tr>' +
  rows.map(r => '<tr>' + r.map((c, j) => '<td' + (j === ok ? ' class="ok"' : '') + '>' + c + '</td>').join('') + '</tr>').join('') + '</table>';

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
    bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';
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

// Sort tables of values into groups. Each table has its own two row labels.
// items: [{ name, heads, xs, ys, want: index into groups, hints: one for each wrong group }]
function makeSort(host, items, groups, ctx) {
  const pick = items.map(() => null);
  let locked = false;
  const cells = (head, vals) => '<tr><th scope="row">' + head + '</th>' + vals.map(v => '<td>' + nf(v) + '</td>').join('') + '</tr>';
  const list = h('<div class="gq-sort"></div>');
  const rows = items.map((it, i) => {
    const row = h('<div class="gq-row"><table class="tbl mp-mini">' + cells(it.heads[0], it.xs) + cells(it.heads[1], it.ys) + '</table>' +
      '<div class="yn" role="group" aria-label="' + it.name + '">' + groups.map(g => '<button type="button" aria-pressed="false">' + g + '</button>').join('') + '</div></div>');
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

// The fenced patch, drawn to scale: w m wide (the blue side) and 10 − w m long.
// o.len: the text beside the long side ('?' until it is known); o.area: the text inside.
function pen(w, o) {
  o = o || {};
  const s = 15, L = 10 - w, x0 = 26, y0 = 8, W = w * s, H = L * s, vw = x0 + W + 58, vh = y0 + H + 30;
  return '<svg class="mp-pen" viewBox="0 0 ' + vw + ' ' + vh + '" style="width:' + (vw / 15).toFixed(2) + 'rem" role="img" aria-label="A rectangle ' + w + ' m wide' +
    (o.len && o.len !== '?' ? ' and ' + L + ' m long' : '') + (o.area ? ', with area ' + w * L + ' square metres' : '') + '.">' +
    '<rect class="mp-pr" x="' + x0 + '" y="' + y0 + '" width="' + W + '" height="' + H + '"/>' +
    '<line class="mp-pw" x1="' + x0 + '" y1="' + (y0 + H) + '" x2="' + (x0 + W) + '" y2="' + (y0 + H) + '"/>' +
    '<text class="mp-tw" x="' + (x0 + W / 2) + '" y="' + (y0 + H + 21) + '" text-anchor="middle">' + w + ' m</text>' +
    (o.len ? '<text class="mp-tl" x="' + (x0 + W + 9) + '" y="' + (y0 + H / 2 + 5) + '">' + o.len + '</text>' : '') +
    (o.area ? '<text class="mp-ta" x="' + (x0 + W / 2) + '" y="' + (y0 + H / 2 + 5) + '" text-anchor="middle">' + o.area + '</text>' : '') + '</svg>';
}

/* ---------- cards ---------- */
const TS = [0, 1, 2, 3, 4, 5, 6], HS = TS.map(t => 6 * t - t * t);          // the ball, h = 6t − t^2: 0, 5, 8, 9, 8, 5, 0
const P_B = TS.map((t, i) => [t, HS[i]]);
const HD1 = [5, 3, 1, -1, -3, -5], HD2 = [-2, -2, -2, -2, -2];              // its first and second differences
const XA = [1, 2, 3, 4, 5, 6, 7, 8, 9], AS = XA.map(x => x * (10 - x));     // the patch, A = x(10 − x): 9, 16, 21, 24, 25, 24, 21, 16, 9
const P_A = XA.map((x, i) => [x, AS[i]]);
const PX = [7, 8, 9, 10, 11, 12], PV = PX.map(x => -x * x + 20 * x - 64);   // the stall, P = −x^2 + 20x − 64: 27, 32, 35, 36, 35, 32
const H_BALL = [mx('t'), mx('h')], H_AREA = [mx('x'), mx('A')], H_PROF = [mx('x'), mx('P')];
const BALL = { x: [0, 6], y: [0, 10], ux: 40, uy: 24, xn: 't', yn: 'h' };
const AREA = { x: [0, 10], y: [0, 25], ux: 24, uy: 8, yg: 5, ystep: 5, yn: 'A' };
const PROFIT = { x: [0, 18], y: [0, 40], ux: 13, uy: 5, xstep: 2, yg: 10, ystep: 10, yn: 'P' };
const NEG = { x: [0, 8], y: [-8, 10], ux: 30, uy: 12, yg: 2, ystep: 4, xn: 't', yn: 'h' };
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const dots = (ps, c) => ps.map(p => ({ p, c: c || '' }));
const ballCurve = pl => parab(pl, -1, 6, 0);
const BALL_LABEL = 'The height of the ball against time: a curve through (0, 0), (1, 5), (2, 8), (3, 9), (4, 8), (5, 5) and (6, 0).';
// The ball's table beside its graph, for the cards that read the graph.
function ballDuo(stage) {
  const duo = h('<div class="duo"></div>');
  stage.append(duo);
  duo.append(h(stillTable(TS, HS, H_BALL)));
  const pl = makePlane(duo, Object.assign({ still: true, fixed: dots(P_B), h: 'min(17rem,40vh)', label: BALL_LABEL }, BALL));
  pl.under(ballCurve(pl));
  return pl;
}
const SORT_X = [1, 2, 3, 4];
const SORT = [
  { name: 'Savings', heads: ['Weeks', 'Savings ($)'], xs: SORT_X, ys: [30, 45, 60, 75], want: 0, hints: ['',
      'Savings: work out how much is added each week: 45 − 30, then 60 − 45, then 75 − 60. Does that amount change?'] },
  { name: 'Falling object', heads: ['Seconds', 'Distance fallen (m)'], xs: SORT_X, ys: [5, 20, 45, 80], want: 1, hints: [
      'Falling object: the first differences are 15, 25 and 35. They are not all the same. How do those three numbers change?', ''] },
  { name: 'Taxi fare', heads: ['Kilometres', 'Fare ($)'], xs: SORT_X, ys: [7, 10, 13, 16], want: 0, hints: ['',
      'Taxi fare: find how much the fare goes up for each extra kilometre. Is it the same every time?'] },
  { name: 'Area of a square', heads: ['Side (cm)', 'Area (cm²)'], xs: SORT_X, ys: [1, 4, 9, 16], want: 1, hints: [
      'Area of a square: the first differences are 3, 5 and 7. They are not all the same. Find the differences between those.', ''] }
];

const cards = [

/* 1 */ {
  prompt: 'A ball is thrown straight up. After ' + mx('t') + ' seconds its height is ' + mx('h = 6t − t^2') + ' metres. Complete the table.',
  sub: 'A rule like this can tell you how high a throw goes and when to be ready to catch it. ' + mx('6t') + ' means ' + mx('6 × t') + ' and ' + mx('t^2') + ' means ' + mx('t × t') + '.',
  why: () => whyBox(workTable([mx('t'), mx('6 × t − t × t'), mx('h')], [['0', '0 − 0', 0], ['1', '6 − 1', 5], ['2', '12 − 4', 8], ['3', '18 − 9', 9], ['4', '24 − 16', 8], ['5', '30 − 25', 5], ['6', '36 − 36', 0]], 2), null, [
    'At ' + mx('t = 4') + ': ' + mx('6 × 4 = 24') + ' and ' + mx('4 × 4 = 16') + ', so ' + mx('h = 24 − 16 = 8') + '.',
    'The heights rise to 9 and then fall back to 0. The table reads the same from both ends: 0, 5, 8, 9, 8, 5, 0.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeTable(stage, TS, {}, ctx, { heads: H_BALL, name: 'h when t is' });
    return {
      check() {
        const v = tb.vals();
        const empty = TS.map((t, k) => isNaN(v[k]) ? k : -1).filter(k => k >= 0);
        if (empty.length) { empty.forEach(k => tb.mark(k, 'bad')); return 'Fill every box with a whole number.'; }
        const bad = TS.map((t, k) => v[k] !== HS[k] ? k : -1).filter(k => k >= 0);
        if (!bad.length) return true;
        bad.forEach(k => tb.mark(k, 'bad'));
        if (bad.length > 1 && bad.every(k => v[k] === 6 * TS[k])) return 'Those are the values of ' + mx('6t') + '. The rule also takes away ' + mx('t^2') + ': subtract ' + mx('t × t') + ' from each one.';
        if (bad.length > 1 && bad.every(k => v[k] === 4 * TS[k])) return 'It looks as if ' + mx('t^2') + ' was worked out as ' + mx('2 × t') + '. Squaring is different: ' + mx('t^2') + ' means ' + mx('t × t') + '.';
        if (bad.length > 1 && bad.every(k => v[k] === -HS[k])) return 'The sizes are right, but the signs are not. Work out ' + mx('6 × t') + ' first, then take ' + mx('t × t') + ' away from it.';
        if (bad.length > 1 && bad.every(k => v[k] === 6 * TS[k] + TS[k] * TS[k])) return 'Those are ' + mx('6t + t^2') + '. In this rule ' + mx('t^2') + ' is taken away, not added.';
        const t = TS[bad[0]];
        return 'Check ' + mx('t = ' + t) + '. Work out ' + mx('6 × ' + t) + ', then take away ' + mx(t + ' × ' + t) + '.';
      },
      win: () => '0, 5, 8, 9, 8, 5, 0. The ball climbs, slows down, and comes back to a height of 0.',
      won() { TS.forEach((t, k) => tb.mark(k, 'good')); tb.lock(); },
      solve() { tb.set(HS); }
    };
  }
},

/* 2 */ {
  prompt: 'Here are your table and its graph. What is the greatest height the ball reaches, and when?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: P_B.map(p => ({ p, c: eq(p, [3, 9]) ? 'ok' : '', t: eq(p, [3, 9]) ? '(3, 9)' : '', dx: 10, dy: -9 })) }, BALL),
    pl => pl.under(ballCurve(pl) + '<path class="pp-gd" d="M' + pl.X(3) + ' ' + pl.Y(0) + 'V' + pl.Y(9) + 'H' + pl.X(0) + '"/>')), 13, [
    'The highest point of the curve is ' + pt([3, 9]) + '. Read across to the ' + mx('h') + '-axis for the height, 9 m, and down to the ' + mx('t') + '-axis for the time, 3 s.',
    'The biggest ' + mx('h') + ' is in the middle of the table, not in the last column: after 3 seconds the ball is coming down.'
  ]),
  build(stage, ctl, ctx) {
    const pl = ballDuo(stage);
    const bl = makeBlanks(ctl, '<span>The greatest height is</span> {} <span>m, at</span> ' + mx('t =') + ' {} <span>s</span>', ctx, ['greatest height in metres', 'time in seconds']);
    return {
      check() {
        const v = bl.vals();
        if (v[0] === 9 && v[1] === 3) return true;
        bl.mark('bad');
        if (isNaN(v[0]) || isNaN(v[1])) return 'Type a whole number in each box.';
        if (v[0] === 3 && v[1] === 9) return 'Those are the right two numbers, in the other boxes. The height is read from the ' + mx('h') + ' row, and the time from the ' + mx('t') + ' row.';
        if (v[1] === 6 || v[0] === 0) return mx('t = 6') + ' is the last column of the table, but look at the height there: the ball is on the ground. The greatest height is the biggest number in the ' + mx('h') + ' row, wherever it is.';
        if (v[0] === 6) return '6 is the last time in the table, not a height. Look along the ' + mx('h') + ' row for its biggest number.';
        if (v[0] === 9) return 'The height is right. Now find the column where ' + mx('h') + ' has that value and read ' + mx('t') + ' from it.';
        if (v[1] === 3) return 'The time is right. Now read the height for that column from the ' + mx('h') + ' row.';
        return 'Find the highest point of the curve. Read its height from the ' + mx('h') + '-axis and its time from the ' + mx('t') + '-axis.';
      },
      win: () => '9 m, at ' + mx('t = 3') + '. The highest point of the curve is ' + pt([3, 9]) + ', in the middle of the table and not at the end.',
      won() { bl.mark('good'); bl.lock(); pl.fixed.forEach(f => { if (eq(f.p, [3, 9])) { f.c = 'ok'; f.t = '(3, 9)'; f.dx = 10; f.dy = -9; } }); pl.redraw(); },
      solve() { bl.set([9, 3]); }
    };
  }
},

/* 3 */ {
  prompt: 'The ball is thrown from the ground at ' + mx('t = 0') + '. At what time does it land?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: P_B.map(p => ({ p, c: eq(p, [6, 0]) ? 'ok' : '', t: eq(p, [6, 0]) ? '(6, 0)' : '', dx: -10, dy: -9 })) }, BALL), pl => pl.under(ballCurve(pl))), 13, [
    'On the ground the height is 0. The rule gives ' + mx('h = 0') + ' twice: at ' + mx('t = 0') + ', the throw, and at ' + mx('t = 6') + ', because ' + mx('36 − 36 = 0') + '.',
    'On the graph these are the two points where the curve meets the ' + mx('t') + '-axis. The second one is the landing.'
  ]),
  build(stage, ctl, ctx) {
    const pl = ballDuo(stage);
    const ans = makeAnswer(ctl, 'It lands at ' + mx('t ='), ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 6) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type one whole number: the time, in seconds, when the ball lands.';
        if (v === 0) return 'At ' + mx('t = 0') + ' the height is 0, but that is the throw. Find the next time the height is 0.';
        if (v === 3) return 'At ' + mx('t = 3') + ' the ball is at its highest. When it lands it is on the ground. What is its height then?';
        if (v === 9) return '9 is a height: the greatest one. The question asks for the time when the height is back to 0.';
        return 'At ' + mx('t = ' + v) + ' the ball is ' + (v <= 6 ? 'still ' + HS[v] + ' m up' : 'no longer in the table') + '. On the ground its height is 0. Which column shows that, after the throw?';
      },
      win: () => mx('t = 6') + '. The height is 0 twice: at ' + mx('t = 0') + ' when the ball is thrown and at ' + mx('t = 6') + ' when it lands. The flight lasts 6 seconds.',
      won() { ans.mark('good'); ans.lock(); pl.fixed.forEach(f => { if (eq(f.p, [6, 0])) f.c = 'ok'; }); pl.redraw(); },
      solve() { ans.set(6); }
    };
  }
},

/* 4 */ {
  prompt: 'The ball is 8 m high twice. At which two times?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: P_B.map(p => ({ p, c: p[1] === 8 ? 'ok' : '' })) }, BALL),
    pl => pl.under(axisLine(pl, 3) + ballCurve(pl) + level(pl, 2, 4, 8) + note(pl, 2.5, 6.9, '1 s', 'middle') + note(pl, 3.5, 6.9, '1 s', 'middle'))), 13, [
    'The ball passes 8 m on the way up, at ' + mx('t = 2') + ', and again on the way down, at ' + mx('t = 4') + '.',
    'The two times are 1 second either side of ' + mx('t = 3') + '. A parabola is symmetric, and its turning point is on the line of symmetry.'
  ]),
  build(stage, ctl, ctx) {
    const pl = ballDuo(stage);
    const bl = makeBlanks(ctl, mx('t =') + ' {} <span>and</span> ' + mx('t =') + ' {}', ctx, ['first time', 'second time']);
    return {
      check() {
        const v = bl.vals();
        if ((v[0] === 2 && v[1] === 4) || (v[0] === 4 && v[1] === 2)) return true;
        bl.mark('bad');
        if (isNaN(v[0]) || isNaN(v[1])) return 'Type a whole number in each box.';
        if (v.includes(8)) return '8 is the height. Find the columns where ' + mx('h') + ' is 8, and read the time ' + mx('t') + ' from each one.';
        if (v[0] === v[1]) return 'The ball is at 8 m at two different times: once going up and once coming down.';
        if (v.includes(2) || v.includes(4)) return 'One of your times is right. The ball passes 8 m once on the way up and once on the way down. Check the ' + mx('h') + ' row for the other 8.';
        if (v.includes(3)) return 'At ' + mx('t = 3') + ' the ball is at its highest, above 8 m. Look either side of that.';
        return 'Look along the ' + mx('h') + ' row for the number 8. It is there twice. Read ' + mx('t') + ' above each one.';
      },
      win: () => mx('t = 2') + ' on the way up and ' + mx('t = 4') + ' on the way down: 1 second either side of the highest point at ' + mx('t = 3') + '.',
      won() { bl.mark('good'); bl.lock(); pl.fixed.forEach(f => { if (f.p[1] === 8) f.c = 'ok'; }); pl.redraw(); pl.under(level(pl, 2, 4, 8)); },
      solve() { bl.set([2, 4]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A rule that describes a real situation is a <b>model</b>. In a quadratic model, the <b>turning point</b> gives the <b>maximum</b>: here 9 m, at 3 s.',
  sub: 'The <b>' + mx('x') + '-intercepts</b> are where the graph meets the horizontal axis (here the ' + mx('t') + '-axis). The height is 0 there: the throw at ' + mx('t = 0') + ' and the landing at ' + mx('t = 6') + '.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillPlane(Object.assign({}, BALL, { y: [0, 11], label: BALL_LABEL, fixed: [{ p: [0, 0], c: 'b' }, { p: [6, 0], c: 'b' }, { p: [3, 9], c: 'ok' }] }), pl => {
      pl.under(ballCurve(pl));
      pl.over(note(pl, 3, 9.8, 'turning point (3, 9): maximum', 'middle') + note(pl, 0.5, 0.8, 'throw (0, 0)') + note(pl, 5.5, 0.8, 'landing (6, 0)', 'end'));
    }) + '</div>'));
  }
},

/* 5 */ {
  prompt: '20 m of fencing goes all the way around a rectangular vegetable patch. If the patch is 3 m wide, how long is it?',
  why: () => whyBox(pen(3, { len: '7 m' }), null, [
    'The fence has two widths and two lengths. The two widths use ' + mx('2 × 3 = 6') + ' m, leaving 14 m for the two lengths: 7 m each.',
    'A quicker way: one width and one length together are half the fence, 10 m. So the length is ' + mx('10 − 3 = 7') + ' m.'
  ]),
  build(stage, ctl, ctx) {
    const box = h('<div class="mp-penbox"></div>');
    stage.append(box);
    const show = o => { box.innerHTML = pen(3, o); };
    show({ len: '?' });
    const ans = makeAnswer(ctl, 'Length in metres:', ctx);
    return {
      show,
      check() {
        const v = ans.value();
        if (v === 7) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type one whole number: the length of the patch in metres.';
        if (v === 17) return '20 − 3 takes away only one width. The fence goes all the way around: how many widths and how many lengths is that?';
        if (v === 14) return '14 m is the fencing left for both lengths together. How long is each one?';
        if (v === 10) return '10 m is one width and one length together. Take the width away from it.';
        if (v === 3) return 'That would make a square with only 12 m of fence around it. All 20 m is used.';
        return 'With a length of ' + v + ' m the fence would be ' + mx('3 + ' + v + ' + 3 + ' + v + ' = ' + (6 + 2 * v)) + ' m long. It has to be 20 m.';
      },
      win: () => '7 m. One width and one length together make half the fence, 10 m, so the length is ' + mx('10 − 3 = 7') + ' m.',
      won() { ans.mark('good'); ans.lock(); show({ len: '7 m' }); },
      solve() { ans.set(7); },
      recap: () => 'With 20 m of fencing, a patch 3 m wide is 7 m long.'
    };
  },
  then: {
    prompt: 'What is the area of this patch, in square metres?',
    why: () => whyBox(pen(3, { len: '7 m', area: '21 m²' }), null, [
      'Area of a rectangle is width × length: ' + mx('3 × 7 = 21') + ' square metres.',
      'The 20 m is the distance around the patch. The area is the space inside it, so it is a different number.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeAnswer(ctl, 'Area in square metres:', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 21) return true;
          ans.mark('bad');
          if (isNaN(v)) return 'Type one whole number: the area in square metres.';
          if (v === 20) return '20 m is the length of the fence around the patch. The area is the space inside it.';
          if (v === 10) return '3 + 7 adds the two sides. For the area of a rectangle, what do you do with the width and the length?';
          if (v === 42) return 'There is no need to double: the area is one width times one length.';
          return 'The area of a rectangle is its width times its length. The numbers are on the picture.';
        },
        win: () => '21 square metres: ' + mx('3 × 7 = 21') + '. The width times the length.',
        won() { ans.mark('good'); ans.lock(); p1.show({ len: '7 m', area: '21 m²' }); },
        solve() { ans.set(21); }
      };
    }
  }
},

/* 6 */ {
  prompt: 'A patch ' + mx('x') + ' m wide is ' + mx('10 − x') + ' m long, so its area is ' + mx('A = x(10 − x)') + '. Complete the table.',
  sub: 'The column for ' + mx('x = 3') + ' is the patch you just worked out.',
  why: () => whyBox(workTable([mx('x'), mx('x × (10 − x)'), mx('A')], [['1', '1 × 9', 9], ['3', '3 × 7', 21], ['5', '5 × 5', 25], ['7', '7 × 3', 21], ['9', '9 × 1', 9]], 2), null, [
    'For each width, find the length first, then multiply. At ' + mx('x = 7') + ' the length is ' + mx('10 − 7 = 3') + ', so ' + mx('A = 7 × 3 = 21') + '.',
    'A 7 by 3 patch has the same area as a 3 by 7 patch, so the table reads the same from both ends.'
  ]),
  build(stage, ctl, ctx) {
    const idx = XA.map((x, i) => i).filter(i => i !== 2), want = idx.map(i => AS[i]);
    const tb = makeTable(stage, XA, { 2: 21 }, ctx, { heads: H_AREA, name: 'A when x is' });
    return {
      check() {
        const v = tb.vals();
        const empty = idx.map((i, k) => isNaN(v[k]) ? k : -1).filter(k => k >= 0);
        if (empty.length) { empty.forEach(k => tb.mark(k, 'bad')); return 'Fill every box with a whole number.'; }
        const bad = idx.map((i, k) => v[k] !== want[k] ? k : -1).filter(k => k >= 0);
        if (!bad.length) return true;
        bad.forEach(k => tb.mark(k, 'bad'));
        if (bad.length > 1 && bad.every(k => v[k] === 10 - XA[idx[k]])) return 'Those are the lengths, ' + mx('10 − x') + '. The area is the width times the length.';
        if (bad.length > 1 && bad.every(k => v[k] === 10)) return 'The width and the length always add to 10. For the area, multiply them instead.';
        if (bad.length > 1 && bad.every(k => v[k] === 10 * XA[idx[k]])) return 'Those are ' + mx('10 × x') + '. Work out the bracket first: take ' + mx('x') + ' from 10, then multiply by ' + mx('x') + '.';
        const x = XA[idx[bad[0]]];
        return 'Check ' + mx('x = ' + x) + '. The patch is ' + x + ' m wide, so how long is it? Multiply the width by the length.';
      },
      win: () => '9, 16, 21, 24, 25, 24, 21, 16, 9. The areas rise and then fall, even though the fence is 20 m long every time.',
      won() { idx.forEach((i, k) => tb.mark(k, 'good')); tb.lock(); },
      solve() { tb.set(want); }
    };
  }
},

/* 7 */ {
  prompt: 'Which width gives the largest area?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: P_A.map(p => ({ p, c: eq(p, [5, 25]) ? 'ok' : '', t: eq(p, [5, 25]) ? '(5, 25)' : eq(p, [9, 9]) ? '(9, 9)' : '', dx: eq(p, [9, 9]) ? -10 : 10, dy: -9 })) }, AREA), pl => pl.under(parab(pl, -1, 10, 0))), 14, [
    'The turning point of the curve is ' + pt([5, 25]) + ': a patch 5 m wide and 5 m long, a square, with area 25 square metres.',
    'The widest patch in the table, 9 m, is only 1 m long, so its area is just 9. The maximum is at the turning point, not at the end of the table.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    stage.append(duo);
    duo.append(h(stillTable(XA, AS, H_AREA)));
    const pl = makePlane(duo, Object.assign({ still: true, fixed: dots(P_A), h: 'min(16rem,38vh)', label: 'The area of the patch against its width: a curve that rises from (1, 9) and falls to (9, 9).' }, AREA));
    pl.under(parab(pl, -1, 10, 0));
    const bl = makeBlanks(ctl, '<span>The largest area is</span> {} <span>m², when</span> ' + mx('x =') + ' {}', ctx, ['largest area in square metres', 'width in metres']);
    return {
      check() {
        const v = bl.vals();
        if (v[0] === 25 && v[1] === 5) return true;
        bl.mark('bad');
        if (isNaN(v[0]) || isNaN(v[1])) return 'Type a whole number in each box.';
        if (v[0] === 5 && v[1] === 25) return 'Those are the right two numbers, in the other boxes. The area comes from the ' + mx('A') + ' row and the width from the ' + mx('x') + ' row.';
        if (v[1] === 9 || v[1] === 10) return 'That is the widest patch, but a wide patch made from 20 m of fence is very short. Compare its area with the others in the ' + mx('A') + ' row: the largest is not in the last column.';
        if (v[0] === 25) return 'The area is right. Which width ' + mx('x') + ' sits above it in the table?';
        if (v[1] === 5) return 'The width is right. Read the area for that column from the ' + mx('A') + ' row.';
        if (v[0] === 9) return '9 is the area in the first and last columns. Look along the whole ' + mx('A') + ' row for its biggest number.';
        return 'Find the highest point of the curve, or the biggest number in the ' + mx('A') + ' row. Then read the width ' + mx('x') + ' for it.';
      },
      win: () => '25 square metres, when ' + mx('x = 5') + ': a 5 m by 5 m square. The widest patch, 9 m by 1 m, has an area of only 9.',
      won() { bl.mark('good'); bl.lock(); pl.fixed.forEach(f => { if (eq(f.p, [5, 25])) { f.c = 'ok'; f.t = '(5, 25)'; f.dx = 10; f.dy = -9; } }); pl.redraw(); },
      solve() { bl.set([25, 5]); }
    };
  }
},

/* 8 */ {
  prompt: 'The graph of ' + mx('A = x(10 − x)') + ' meets the ' + mx('x') + '-axis at ' + mx('x = 0') + ' and ' + mx('x = 10') + '. What do these two points tell you about the patch?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [0, 0], c: 'ok' }, { p: [10, 0], c: 'ok' }, { p: [5, 25], c: '' }] }, AREA),
    pl => { pl.under(parab(pl, -1, 10, 0)); pl.over(note(pl, 0.5, 2, 'no width') + note(pl, 9.5, 2, 'no length', 'end')); }), 14, [
    'At ' + mx('x = 0') + ' the area is ' + mx('0 × 10 = 0') + ': there is no width. At ' + mx('x = 10') + ' the length is ' + mx('10 − 10 = 0') + ', so the area is ' + mx('10 × 0 = 0') + '.',
    'The ' + mx('x') + '-intercepts are where the area is 0. The largest area is somewhere else: at the turning point, halfway between them.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, fixed: [{ p: [0, 0], c: 'b' }, { p: [10, 0], c: 'b' }], h: 'min(13rem,30vh)', label: 'The curve A = x(10 − x), from (0, 0) up to (5, 25) and down to (10, 0).' }, AREA));
    pl.under(parab(pl, -1, 10, 0));
    const ch = makeChoices(ctl, [
      'These widths give the largest area',
      'The patch has no width or no length, so its area is 0',
      'The fence is 0 m long or 10 m long',
      'The patch is a square'
    ], ctx);
    const why = [
      'Read the height of the curve at those two points. What is ' + mx('A') + ' there? The largest area is at the highest point of the curve.',
      '',
      'The fence is 20 m long for every patch. ' + mx('x') + ' is the width of the patch. What is the area when the width is 0?',
      'The square patch is 5 m by 5 m. At ' + mx('x = 10') + ' the length is ' + mx('10 − 10') + '. What area does that give?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'At ' + mx('x = 0') + ' there is no width, and at ' + mx('x = 10') + ' there is no length. Either way the area is 0, so only widths between 0 and 10 make a patch.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 9 */ {
  prompt: 'Sort each table: does it fit a linear model or a quadratic model?',
  sub: 'Look at how the bottom row changes from each column to the next.',
  why: () => whyBox(workTable(['Table', 'First differences', 'Second differences'], [
      ['Savings', '15, 15, 15', '0, 0'], ['Falling object', '15, 25, 35', '10, 10'], ['Taxi fare', '3, 3, 3', '0, 0'], ['Area of a square', '3, 5, 7', '2, 2']]), null, [
    'The savings go up by $15 every week and the fare by $3 every kilometre. The same change every time is a linear model.',
    'The falling object and the squares change by a different amount each time, but those amounts go up evenly (by 10, and by 2). That is a quadratic model.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const so = makeSort(ctl, SORT, ['Linear', 'Quadratic'], ctx);
    return {
      check() {
        const wrong = so.wrong();
        if (!wrong.length) return true;
        wrong.forEach(i => so.hint(i));
        return wrong.length === 1 ? 'Look again at one table. The note under it gives a hint.' : 'Look again at ' + wrong.length + ' tables. The notes under them give hints.';
      },
      win: () => 'The savings (+15) and the taxi fare (+3) change by the same amount every time: linear. The falling object changes by 15, 25, 35 and the squares by 3, 5, 7: those go up evenly, so they are quadratic.',
      won() { so.lock(); },
      solve() { so.solve(); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Constant <b>first differences</b> mean a <b>linear</b> model. Constant <b>second differences</b> mean a <b>quadratic</b> model.',
  sub: 'The falling object: the first differences 15, 25, 35 change, but the second differences are both 10. The steps along the top row must be equal.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillDiffs(SORT_X, [5, 20, 45, 80], [{ label: 'First differences', vals: [15, 25, 35] }, { label: 'Second differences', vals: [10, 10] }], ['Seconds', 'Distance (m)']) + '</div>'));
  }
},

/* 10 */ {
  prompt: 'Test the ball’s table. Find its second differences: the change from each first difference to the next.',
  why: () => whyBox(stillDiffs(TS, HS, [{ label: 'First differences', vals: HD1 }, { label: 'Second differences', vals: HD2 }], H_BALL), null, [
    'From 5 to 3 is a fall of 2: ' + mx('3 − 5 = −2') + '. From 1 to −1 is also a fall of 2, and so is −3 to −5.',
    'Every second difference is −2. They are constant, so the table fits a quadratic model. They are negative because the ball gains less height each second, then loses it.'
  ]),
  build(stage, ctl, ctx) {
    const df = makeDiffs(stage, TS, HS, [{ label: 'First differences', vals: HD1 }, { label: 'Second differences', ask: true, name: 'Second difference' }], ctx, H_BALL);
    return {
      check() {
        const v = df.vals();
        const empty = HD2.map((d, k) => isNaN(v[k]) ? k : -1).filter(k => k >= 0);
        if (empty.length) { empty.forEach(k => df.mark(k, 'bad')); return INT; }
        const bad = HD2.map((d, k) => v[k] !== d ? k : -1).filter(k => k >= 0);
        if (!bad.length) return true;
        bad.forEach(k => df.mark(k, 'bad'));
        const k = bad[0], a = nf(HD1[k]), b = nf(HD1[k + 1]);
        if (v[k] === 2) return 'The size is right. From ' + a + ' to ' + b + ', does the number go up or down? Show a fall with a negative number.';
        if (k === 2 && v[k] === 0) return 'From 1 to −1 you pass through 0. Count every step on a number line.';
        if (HD1[k] < 0 && Math.abs(v[k]) === Math.abs(HD1[k]) + Math.abs(HD1[k + 1])) return 'Check ' + mx(b + ' − (' + a + ')') + '. Taking away a negative number is the same as adding.';
        return 'Check the change from ' + a + ' to ' + b + '. Count the steps from ' + a + ' down to ' + b + ' on a number line.';
      },
      win: () => 'Every second difference is −2. They are all the same, so the ball’s table fits a quadratic model, just as the ' + mx('t^2') + ' in its rule suggests.',
      won() { HD2.forEach((d, k) => df.mark(k, 'good')); df.lock(); },
      solve() { df.set(HD2); }
    };
  }
},

/* 11 */ {
  prompt: 'A market stall sells drink bottles for $' + mx('x') + ' each. Its daily profit, in dollars, is ' + mx('P = −x^2 + 20x − 64') + '. What is the maximum profit?',
  why: () => whyBox(workTable([mx('x'), mx('−x^2 + 20x − 64'), mx('P')], [['9', '−81 + 180 − 64', 35], ['10', '−100 + 200 − 64', 36], ['11', '−121 + 220 − 64', 35]], 2), null, [
    'The profit is 35 at ' + mx('x = 9') + ' and again at ' + mx('x = 11') + '. Halfway between them is ' + mx('x = 10') + ', the turning point, where the profit is 36.',
    'The last column, ' + mx('x = 12') + ', has a profit of 32. By then the profit is already falling.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    stage.append(duo);
    duo.append(h(stillTable(PX, PV, H_PROF)));
    const bl = makeBlanks(ctl, '<span>The maximum profit is $</span>{}<span>, at a price of $</span>{}', ctx, ['maximum profit in dollars', 'price in dollars']);
    return {
      duo,
      check() {
        const v = bl.vals();
        if (v[0] === 36 && v[1] === 10) return true;
        bl.mark('bad');
        if (isNaN(v[0]) || isNaN(v[1])) return 'Type a whole number in each box.';
        if (v[0] === 10 && v[1] === 36) return 'Those are the right two numbers, in the other boxes. The profit comes from the ' + mx('P') + ' row and the price from the ' + mx('x') + ' row.';
        if (v[1] === 12 || v[0] === 32) return '$12 is the highest price in the table, but compare the last two profits: has the profit kept rising? The maximum is the biggest number in the ' + mx('P') + ' row, wherever it is.';
        if (v[0] === 12) return '12 is the last price in the table, not a profit. Look along the ' + mx('P') + ' row for its biggest number.';
        if (v[0] === 36) return 'The profit is right. Which price ' + mx('x') + ' sits above it in the table?';
        if (v[1] === 10) return 'The price is right. Read the profit for that column from the ' + mx('P') + ' row.';
        return 'Look along the ' + mx('P') + ' row. The profits rise and then fall. Find the biggest one, then read the price above it.';
      },
      win: () => '$36, at a price of $10. The profit rises to the turning point and then falls: at $12 it is already back down to $32.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([36, 10]); },
      recap: () => 'The maximum profit is $36, at a price of $10.'
    };
  },
  then: {
    prompt: 'The stall <b>breaks even</b> when the profit is 0. That happens when ' + mx('x^2 − 20x + 64 = 0') + '. Factorise to find the two break-even prices.',
    sub: 'Multiplying both sides of ' + mx('−x^2 + 20x − 64 = 0') + ' by −1 changes every sign and gives this equation.',
    why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [4, 0], c: 'ok', t: '(4, 0)', dx: 8, dy: -9 }, { p: [16, 0], c: 'ok', t: '(16, 0)', dx: -8, dy: -9 }, { p: [10, 36], c: '' }] }, PROFIT), pl => pl.under(parab(pl, -1, 20, -64))), 14, [
      mx('x^2 − 20x + 64 = (x − 4)(x − 16)') + ', because ' + mx('−4 × −16 = 64') + ' and ' + mx('−4 + −16 = −20') + '.',
      'A product is 0 only when one of its factors is 0, so ' + mx('x = 4') + ' or ' + mx('x = 16') + '. These are the ' + mx('x') + '-intercepts, and the maximum at ' + mx('x = 10') + ' is halfway between them.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx('x =') + ' {} <span>or</span> ' + mx('x =') + ' {}', ctx, ['first break-even price', 'second break-even price']);
      return {
        check() {
          const v = bl.vals(), a = v[0], b = v[1];
          if ((a === 4 && b === 16) || (a === 16 && b === 4)) return true;
          bl.mark('bad');
          if (isNaN(a) || isNaN(b)) return INT;
          if (a < 0 && b < 0 && a * b === 64 && a + b === -20) return 'Those two numbers belong inside the brackets. Now make each bracket equal 0: if ' + mx('x') + ' plus a negative number is 0, is ' + mx('x') + ' negative?';
          if (v.includes(10)) return '$10 is the price for the maximum profit. Breaking even means the profit is 0: solve ' + mx('x^2 − 20x + 64 = 0') + '.';
          if (a * b === 64 && a + b !== 20) return mx(nf(a) + ' × ' + nf(b) + ' = 64') + ', but the two numbers must also add to 20, and these add to ' + nf(a + b) + '. Try another pair of factors of 64.';
          if (a + b === 20 && a * b !== 64) return mx(nf(a) + ' + ' + nf(b) + ' = 20') + ', but the two numbers must also multiply to 64, and these make ' + nf(a * b) + '.';
          if (v.includes(4) || v.includes(16)) return 'One price is right. The two prices multiply to 64 and add to 20. What goes with the one you have?';
          return 'To factorise ' + mx('x^2 − 20x + 64') + ', look for two numbers that multiply to 64 and add to −20. List the factor pairs of 64: 1 and 64, 2 and 32, and so on.';
        },
        win: () => mx('(x − 4)(x − 16) = 0') + ', so ' + mx('x = 4') + ' or ' + mx('x = 16') + '. At $4 and at $16 the stall makes no profit. Between those prices it makes one, and the most at $10, halfway between.',
        won() {
          bl.mark('good'); bl.lock();
          const pl = makePlane(p1.duo, Object.assign({ still: true, h: 'min(13rem,30vh)', label: 'The profit curve, from (4, 0) up to (10, 36) and down to (16, 0).', fixed: [{ p: [4, 0], c: 'ok' }, { p: [16, 0], c: 'ok' }, { p: [10, 36], c: '' }] }, PROFIT));
          pl.under(parab(pl, -1, 20, -64));
        },
        solve() { bl.set([4, 16]); }
      };
    }
  }
},

/* 12 */ {
  prompt: 'The ball lands at ' + mx('t = 6') + '. What does the rule ' + mx('h = 6t − t^2') + ' give for ' + mx('t = 7') + '?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [6, 0], c: '' }, { p: [7, -7], c: 'b', t: '(7, −7)', dx: -10, dy: 5 }] }, NEG), pl => pl.under(parab(pl, -1, 6, 0, '', 0, 6) + parab(pl, -1, 6, 0, 'mp-dash', 6, 8))), 13, [
    mx('6 × 7 = 42') + ' and ' + mx('7 × 7 = 49') + ', so ' + mx('h = 42 − 49 = −7') + '.',
    'After ' + mx('t = 6') + ', ' + mx('t^2') + ' is bigger than ' + mx('6t') + ', so the rule gives negative numbers. On the graph the curve carries on below the ' + mx('t') + '-axis.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(15rem,34vh)', label: 'The height of the ball from t = 0 to t = 6, on a grid that continues to t = 8 and below the t-axis.', fixed: [{ p: [6, 0], c: '' }] }, NEG));
    pl.under(parab(pl, -1, 6, 0, '', 0, 6));
    const bl = makeBlanks(ctl, mx('h =') + ' {}', ctx, ['h when t is 7']);
    return {
      pl,
      check() {
        const v = bl.vals()[0];
        if (v === -7) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number. Start a negative number with a minus sign.';
        if (v === 7) return 'The size is right. You are working out ' + mx('42 − 49') + ': which number is bigger, and what does that do to the sign?';
        if (v === 91) return 'That is ' + mx('42 + 49') + '. The rule takes ' + mx('t^2') + ' away from ' + mx('6t') + '.';
        if (v === 28) return 'It looks as if ' + mx('t^2') + ' was worked out as ' + mx('2 × 7') + '. ' + mx('t^2') + ' means ' + mx('7 × 7') + '.';
        if (v === 0) return 'The height is 0 at ' + mx('t = 6') + '. Put ' + mx('t = 7') + ' into the rule and see what it gives, even if the number looks strange.';
        return 'Work out ' + mx('6 × 7') + ', then take away ' + mx('7 × 7') + '.';
      },
      win: () => mx('h = −7') + ', because ' + mx('42 − 49 = −7') + '. The rule gives a height below zero.',
      won() {
        bl.mark('good'); bl.lock();
        pl.under(parab(pl, -1, 6, 0, 'mp-dash', 6, 8));
        pl.fixed.push({ p: [7, -7], c: 'b', t: '(7, −7)', dx: -10, dy: 5 }); pl.redraw();
      },
      solve() { bl.set([-7]); },
      recap: () => 'At ' + mx('t = 7') + ' the rule gives ' + mx('h = −7') + '.'
    };
  },
  then: {
    prompt: 'The rule says the ball is at −7 m when ' + mx('t = 7') + '. What does that mean for the real ball?',
    why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [0, 0], c: 'ok' }, { p: [6, 0], c: 'ok' }, { p: [7, -7], c: 'b' }] }, NEG),
      pl => { pl.under(parab(pl, -1, 6, 0, '', 0, 6) + parab(pl, -1, 6, 0, 'mp-dash', 6, 8)); pl.over(note(pl, 3, 4, 'the model fits here', 'middle')); }), 13, [
      mx('h = 0') + ' is the ground. The real ball stops there at ' + mx('t = 6') + '. The rule does not know about the ground, so it keeps giving numbers.',
      'The model only fits from ' + mx('t = 0') + ' to ' + mx('t = 6') + ', between the two intercepts. An answer from a model always needs checking against the situation.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.pl.svg.style.setProperty('--pp-h', 'min(11.5rem,26vh)');          // four choices need the room
      const ch = makeChoices(ctl, [
        'The ball is 7 m under the ground',
        'The ball has already landed: the model only fits from ' + mx('t = 0') + ' to ' + mx('t = 6'),
        'The ball is falling at 7 metres per second',
        'The working must be wrong, because a height cannot be negative'
      ], ctx);
      const why = [
        'The ball was thrown over solid ground. What happens to it when its height reaches 0, at ' + mx('t = 6') + '? The rule does not know the ground is there.',
        '',
        mx('h') + ' is a height in metres, not a speed. A height of −7 m would be below the ground. Can this ball get there?',
        'The working is right: ' + mx('42 − 49 = −7') + '. A rule can give numbers that the real situation cannot. For which times does the rule describe the ball?'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => 'The ball stopped when it reached the ground at ' + mx('t = 6') + '. The rule keeps giving numbers, but the model only makes sense from the throw to the landing.',
        won() { ch.mark(1, 'good'); ch.lock(); },
        solve() { ch.set([1]); }
      };
    }
  }
},

/* 13 */ {
  prompt: 'Three students explain quadratic models. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(stillPlane(Object.assign({}, BALL, { y: [0, 11], fixed: [{ p: [0, 0], c: 'b' }, { p: [6, 0], c: 'b' }, { p: [3, 9], c: 'ok' }] }), pl => {
      pl.under(ballCurve(pl));
      pl.over(note(pl, 3, 9.8, 'maximum (3, 9)', 'middle') + note(pl, 0.5, 0.8, 'throw') + note(pl, 5.5, 0.8, 'landing', 'end'));
    }), 12, [
    'The turning point gives the maximum and when it happens. It is in the middle of the table, halfway between the two intercepts.',
    'The intercepts are where the height is 0: the throw and the landing. Each feature of the graph answers a different question.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Ava', say: '“The biggest value is always in the last column of the table, because the numbers keep going up.”', agree: false,
        hint: 'Look back at the ball: 0, 5, 8, 9, 8, 5, 0. Where is the biggest height, and what is in the last column?',
        why: 'In a quadratic model the values can rise and then fall. The maximum is at the turning point: for the ball, 9 m in the middle of the table.' },
      { who: 'Ben', say: '“The ball lands at the turning point, because that is where the graph changes direction.”', agree: false,
        hint: 'At the turning point of the ball’s graph, how high is the ball? How high is it when it lands?',
        why: 'The turning point is the highest point, 9 m up. The ball lands where the height is 0: at an intercept on the ' + mx('t') + '-axis.' },
      { who: 'Chloe', say: '“The turning point tells me the greatest height and when it happens. The intercepts tell me when the height is 0.”', agree: true,
        hint: 'Test it on the ball: the turning point was ' + pt([3, 9]) + ', and the curve met the ' + mx('t') + '-axis at 0 and 6. What did each of those mean?',
        why: 'The turning point ' + pt([3, 9]) + ' means 9 m at 3 s. The intercepts at ' + mx('t = 0') + ' and ' + mx('t = 6') + ' are the throw and the landing.' }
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
      win: () => 'Chloe is right. Ava looked at the end of the table, but a quadratic model rises and then falls. Ben mixed up the turning point (the maximum) with an intercept (the landing).',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'A thrown ball'], [5, 'A fenced patch'], [9, 'Linear or quadratic'], [12, 'Using a model'], [14, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.innerHTML = 'A parabola can model a real situation.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const svg = body => '<svg viewBox="0 0 60 50" aria-hidden="true"><path d="M4 42H58M8 4V48" fill="none" stroke="#1C1E21" stroke-width="1.5"/><path class="gq-cv" d="M12 42Q32 -30 52 42"/>' + body + '</svg>';
  const top = svg('<circle class="pp-p ok" cx="32" cy="6" r="4"/>');
  const ends = svg('<circle class="pp-p ok" cx="12" cy="42" r="4"/><circle class="pp-p ok" cx="52" cy="42" r="4"/>');
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + top + '</span><span>The turning point gives the maximum and when it happens: 9 m at 3 s, or 25 square metres at a width of 5 m. It is not at the end of the table.</span></li>' +
    '<li><span class="art">' + ends + '</span><span>The ' + mx('x') + '-intercepts are where the output is 0: the throw and the landing, a patch with no area, or the break-even prices.</span></li>' +
    '<li><span class="art"><span class="m">10, 10</span></span><span>Constant first differences mean a linear model. Constant second differences mean a quadratic model.</span></li>' +
    '<li><span class="art">' + mx('h = −7') + '</span><span>A model only fits part of its rule. Check that each answer makes sense in the situation.</span></li></ul>'));
}
