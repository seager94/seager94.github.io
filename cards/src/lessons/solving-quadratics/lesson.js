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

/* ---------- pictures for this lesson ---------- */
const sized = (cls, vw, vh, label, body) => '<svg class="sq-pic ' + cls + '" viewBox="0 0 ' + vw + ' ' + vh + '" style="--sq-ar:' + (vw / vh).toFixed(4) + '" role="img" aria-label="' + label + '">' + body + '</svg>';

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

// The square garden: its area is known (yellow). side is the label on two sides; grid draws the 49 unit squares.
function garden(side, grid) {
  const x0 = 54, y0 = 8, S = 112, u = S / 7;
  let s = '<rect class="sq-gd-r" x="' + x0 + '" y="' + y0 + '" width="' + S + '" height="' + S + '"/>';
  if (grid) for (let i = 1; i < 7; i++) s += '<line class="sq-gd-g" x1="' + (x0 + i * u) + '" y1="' + y0 + '" x2="' + (x0 + i * u) + '" y2="' + (y0 + S) + '"/><line class="sq-gd-g" x1="' + x0 + '" y1="' + (y0 + i * u) + '" x2="' + (x0 + S) + '" y2="' + (y0 + i * u) + '"/>';
  s += '<rect class="sq-gd-o" x="' + x0 + '" y="' + y0 + '" width="' + S + '" height="' + S + '"/>' +
    '<text class="sq-gd-a" x="' + (x0 + S / 2) + '" y="' + (y0 + S / 2) + '" text-anchor="middle" dominant-baseline="central">49 m²</text>' +
    '<text class="sq-gd-s" x="' + (x0 + S / 2) + '" y="' + (y0 + S + 19) + '" text-anchor="middle">' + side + '</text>' +
    '<text class="sq-gd-s" x="' + (x0 - 8) + '" y="' + (y0 + S / 2) + '" text-anchor="end" dominant-baseline="central">' + side + '</text>';
  return sized('sq-gd', 176, 146, 'A square garden with an area of 49 square metres. Each side: ' + side + '.', s);
}

// The rectangle for (x + p)(x + q): height x + p, length x + q. Blue parts hold x, the yellow corner is a known number.
// The strips are drawn only for whole numbers from 1 to 6.
function areaGrid(p, q) {
  const X0 = 30, Y0 = 26, S = 64, U = 20;
  const ok = [p, q].every(n => Number.isInteger(n) && n >= 1 && n <= 6);
  const vw = X0 + S + Math.max(ok ? q : 0, 3) * U + 8, vh = Y0 + S + Math.max(ok ? p : 0, 3) * U + 8;
  const xs = '<tspan class="sq-x">x</tspan>';
  const cell = (cls, x, y, w, hh, t) => '<rect class="' + cls + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '"/>' +
    '<text x="' + (x + w / 2) + '" y="' + (y + hh / 2) + '" dominant-baseline="central">' + t + '</text>';
  const xn = n => (n === 1 ? '' : n) + xs;
  let s = cell('sq-v', X0, Y0, S, S, xs + '²') +
    '<text x="' + (X0 + S / 2) + '" y="' + (Y0 - 9) + '">' + xs + '</text><text x="' + (X0 - 11) + '" y="' + (Y0 + S / 2) + '" dominant-baseline="central">' + xs + '</text>';
  if (ok) {
    s += cell('sq-v', X0 + S, Y0, q * U, S, xn(q)) + cell('sq-v', X0, Y0 + S, S, p * U, xn(p)) + cell('sq-n', X0 + S, Y0 + S, q * U, p * U, p * q) +
      '<text x="' + (X0 + S + q * U / 2) + '" y="' + (Y0 - 9) + '">' + q + '</text><text x="' + (X0 - 11) + '" y="' + (Y0 + S + p * U / 2) + '" dominant-baseline="central">' + p + '</text>';
  }
  return sized('sq-ag', vw, vh, ok ? 'A rectangle x + ' + p + ' tall and x + ' + q + ' long, cut into four parts: x squared, ' + q + 'x, ' + p + 'x and ' + p * q + '.' : 'A square with side x. Its area is x squared.', s);
}

// Lines of working, one under the other. A row may be [label, maths].
const steps = rows => '<div class="sq-steps' + (Array.isArray(rows[0]) ? ' sq-lab' : '') + '">' +
  rows.map(r => Array.isArray(r) ? '<small>' + r[0] + '</small><span>' + r[1] + '</span>' : '<span>' + r + '</span>').join('') + '</div>';

/* ---------- shared text and feedback ---------- */
const SOLS = mx('x =') + ' {} <span>or</span> ' + mx('x =') + ' {}';
const SOL_NAMES = ['First solution', 'Second solution'];
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const INT1 = 'Type a whole number. Start a negative number with a minus sign.';
const sol = (p, q) => mx('x = ' + nf(p)) + ' or ' + mx('x = ' + nf(q));
const icept = (x, left) => ({ p: [x, 0], c: 'ok', t: fmt([x, 0]), dx: left ? -10 : 10, dy: -9 });
const PB = { x: [-1, 8], y: [-4, 12], ux: 32, uy: 16, ystep: 2, yg: 2 };         // the grid for y = x^2 − 7x + 10

// x^2 = r^2, when the two typed values v are not r and −r.
function squareFb(v, r) {
  const a = r * r;
  if (v.some(isNaN)) return INT;
  const hit = v.find(t => Math.abs(t) === r);
  if (hit != null) {
    return (v[0] === v[1] ? 'You typed ' + nf(hit) + ' twice. ' : mx('x = ' + nf(hit)) + ' is right. ') + 'A different number also has a square of ' + a + '. Think about ' +
      (hit > 0 ? 'negative numbers: what sign does a negative times a negative have?' : 'the positive numbers too.');
  }
  if (v.includes(a)) return mx('x^2') + ' means ' + mx('x × x') + '. ' + mx(a + ' × ' + a) + ' is ' + a * a + ', far more than ' + a + '.';
  if (v.includes(2 * a) || v.includes(Math.floor(a / 2)) || v.includes(Math.ceil(a / 2))) return mx('x^2') + ' means ' + mx('x × x') + ', not ' + mx('2 × x') + '. Which number multiplied by itself makes ' + a + '?';
  return mx('x^2') + ' means ' + mx('x × x') + '. Which number multiplied by itself makes ' + a + '? Then look for a second one.';
}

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

/* ---------- cards ---------- */
const cards = [

/* 1 */ {
  prompt: 'A square garden has an area of 49 m². How long is each side?',
  sub: 'Turf, paving and fencing are all ordered by working back from an area to a length.',
  why: () => whyBox(garden('7 m', true), 9, [
    'The area of a square is side × side.',
    mx('7 × 7 = 49') + ', so each side is 7 m: 7 rows of 7 square metres.'
  ]),
  build(stage, ctl, ctx) {
    const pic = h('<div class="sq-hold"></div>');
    stage.append(pic);
    const draw = done => { pic.innerHTML = garden(done ? '7 m' : '?', done); };
    draw(false);
    const bl = makeBlanks(ctl, '<span>Side length</span> {} <span>m</span>', ctx, ['Side length in metres']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 7) return true;
        bl.mark('bad');
        if (isNaN(v)) return INT1;
        if (v < 0) return 'A side length cannot be negative. Which positive number, multiplied by itself, makes 49?';
        if (v === 24 || v === 25) return 'Halving 49 does not work: the area of a square is side × side, not side × 2. ' + mx(v + ' × ' + v) + ' is far more than 49.';
        if (v === 12 || v === 13) return 'Dividing by 4 is for the distance around a square. Area is side × side. Which number multiplied by itself makes 49?';
        if (v === 2401) return 'That is ' + mx('49 × 49') + '. You need to go the other way: which number, multiplied by itself, makes 49?';
        if (v === 49) return '49 is the area. A side of 49 m would give an area of ' + mx('49 × 49') + ' m². Which number multiplied by itself makes 49?';
        return 'The area of a square is side × side. ' + (Math.abs(v) < 100 ? mx(v + ' × ' + v + ' = ' + v * v) + ', not 49. ' : '') + 'Which number multiplied by itself makes 49?';
      },
      win: () => '7 m, because ' + mx('7 × 7 = 49') + '.',
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([7]); },
      recap: () => 'A square with an area of 49 m² has sides of 7 m, because ' + mx('7 × 7 = 49') + '.'
    };
  },
  then: {
    prompt: 'Call the side ' + mx('x') + ' metres, so ' + mx('x^2 = 49') + '. This equation has a second solution. What is it?',
    sub: 'A solution is any number that makes the equation true, even one that could not be a length.',
    reset: false,
    why: () => whyBox(numLine(-8, 8, [{ x: -7, t: '(−7)² = 49' }, { x: 7, t: '7² = 49' }]), null, [
      mx('(−7) × (−7) = 49') + ', because a negative times a negative is positive.',
      '7 and −7 are the same distance from 0, on opposite sides. Both square to 49, so both are solutions of ' + mx('x^2 = 49') + '.'
    ]),
    build(stage, ctl, ctx) {
      const bl = makeBlanks(ctl, mx('x =') + ' {}', ctx, ['The second solution']);
      return {
        check() {
          const v = bl.vals()[0];
          if (v === -7) return true;
          bl.mark('bad');
          if (isNaN(v)) return INT1;
          if (v === 7) return 'That is the solution you already have. Look for a different number whose square is 49. What sign does a negative times a negative have?';
          if (v === -49 || v === 49) return mx(par(v) + ' × ' + par(v)) + ' is 2401, not 49. You need a number that gives 49 when it is multiplied by itself.';
          if (v === 0) return mx('0 × 0 = 0') + ', not 49. Try squaring a negative number: what sign does the answer have?';
          return (Math.abs(v) < 100 ? mx(par(v) + ' × ' + par(v) + ' = ' + v * v) + ', not 49. ' : '') + 'Squaring means multiplying a number by itself. What sign does a negative times a negative have?';
        },
        win: () => '−7. ' + mx('(−7) × (−7) = 49') + ', so ' + mx('x^2 = 49') + ' has two solutions, 7 and −7. Only 7 makes sense for a garden.',
        won() { bl.mark('good'); bl.lock(); stage.append(h('<div class="live">' + mx('7 × 7 = 49') + ' and ' + mx('(−7) × (−7) = 49') + '</div>')); },
        solve() { bl.set([-7]); }
      };
    }
  }
},

/* 2 */ {
  prompt: 'Solve ' + mx('x^2 = 25') + '.',
  why: () => whyBox(numLine(-6, 6, [{ x: -5, t: '(−5)² = 25' }, { x: 5, t: '5² = 25' }]), null, [
    mx('5 × 5 = 25') + ' and ' + mx('(−5) × (−5) = 25') + '.',
    'A negative times a negative is positive, so a number and its opposite always have the same square.'
  ]),
  build(stage, ctl, ctx) {
    const pic = h('<div class="sq-hold"></div>');
    stage.append(pic);
    pic.innerHTML = numLine(-6, 6);
    const bl = makeBlanks(ctl, SOLS, ctx, SOL_NAMES);
    return {
      check() {
        const v = bl.vals();
        if (same(v, 5, -5)) return true;
        bl.mark('bad');
        return squareFb(v, 5);
      },
      win: () => sol(5, -5) + '. ' + mx('5^2 = 25') + ' and ' + mx('(−5)^2 = 25') + '.',
      won() { bl.mark('good'); bl.lock(); pic.innerHTML = numLine(-6, 6, [{ x: -5, t: 'x = −5' }, { x: 5, t: 'x = 5' }]); },
      solve() { bl.set([5, -5]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'An equation whose highest power of ' + mx('x') + ' is ' + mx('x^2') + ' is a <b>quadratic equation</b>. A quadratic equation can have <b>two solutions</b>.',
  sub: mx('x^2 = 25') + ' is true when ' + mx('x = 5') + ' and when ' + mx('x = −5') + '. Always look for both.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + numLine(-6, 6, [{ x: -5, t: 'x = −5' }, { x: 5, t: 'x = 5' }]) + '</div>'));
  }
},

/* 3 */ {
  prompt: 'Two numbers multiply to make 0. What must be true?',
  why: () => whyBox(workTable(['First number', 'Second number', 'Product'], [['0', '7', '0'], ['−3', '0', '0'], ['0', '0', '0'], ['4', '−4', '−16'], ['3', '5', '15']]), null, [
    'Whenever one of the numbers is 0, the product is 0: ' + mx('0 × 7 = 0') + ' and ' + mx('−3 × 0 = 0') + '.',
    'If neither number is 0, the product cannot be 0: ' + mx('4 × −4 = −16') + ' and ' + mx('3 × 5 = 15') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Both numbers are 0', 'At least one of the numbers is 0', 'The numbers are opposites, like 4 and −4', 'Nothing: any two numbers could do it'], ctx);
    const why = [
      'Try ' + mx('0 × 7') + '. Is the product 0? Did both numbers have to be 0?',
      '',
      'Try it: ' + mx('4 × −4 = −16') + ', not 0. Opposites add to 0, but this is a product.',
      'Try ' + mx('3 × 5') + ' or ' + mx('−2 × 6') + '. Can you ever reach 0 without using a 0?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'At least one of them is 0. ' + mx('0 × 7 = 0') + ' and ' + mx('−3 × 0 = 0') + ', but two numbers that are not 0 never multiply to 0.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 4 */ {
  prompt: 'Solve ' + mx('(x − 3)(x + 6) = 0') + '.',
  sub: 'Two brackets multiply to make 0, so one of the brackets must be 0.',
  why: () => whyBox(workTable([mx('x'), mx('(x − 3)(x + 6)'), 'Value'], [['3', mx('0 × 9'), '0'], ['−6', mx('−9 × 0'), '0']], 2), null, [
    mx('x − 3 = 0') + ' when ' + mx('x = 3') + ', and ' + mx('x + 6 = 0') + ' when ' + mx('x = −6') + '.',
    'Each solution has the opposite sign to the number in its bracket, because it has to cancel that number out.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, SOLS, ctx, SOL_NAMES);
    return {
      check() {
        const v = bl.vals();
        if (same(v, 3, -6)) return true;
        bl.mark('bad');
        return solsFb(v, 3, -6);
      },
      win: () => sol(3, -6) + '. ' + mx('(x − 3)') + ' is 0 when ' + mx('x = 3') + ', and ' + mx('(x + 6)') + ' is 0 when ' + mx('x = −6') + '.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        stage.append(h(numLine(-7, 4, [{ x: -6, t: 'x + 6 = 0' }, { x: 3, t: 'x − 3 = 0' }])));
      },
      solve() { bl.set([3, -6]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'If a product is 0, at least one of its factors is 0. This is the <b>null factor law</b>.',
  sub: 'So ' + mx('(x − 3)(x + 6) = 0') + ' splits into two easy equations: ' + mx('x − 3 = 0') + ' or ' + mx('x + 6 = 0') + '.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + numLine(-7, 4, [{ x: -6, t: 'x + 6 = 0' }, { x: 3, t: 'x − 3 = 0' }]) + '</div>'));
  }
},

/* 5 */ {
  prompt: 'Tap every equation that ' + mx('x = −4') + ' solves.',
  sub: 'Put −4 in place of ' + mx('x') + ' and see whether the equation is true.',
  why: () => whyBox(workTable(['Equation', 'With ' + mx('x = −4'), 'True?'], [
      [mx('x^2 = 16'), mx('(−4)^2 = 16'), 'Yes'],
      [mx('(x − 4)(x + 1) = 0'), mx('−8 × −3 = 24'), 'No'],
      [mx('(x + 4)(x − 1) = 0'), mx('0 × −5 = 0'), 'Yes'],
      [mx('x^2 = −16'), mx('(−4)^2 = 16'), 'No']], 2), null, [
    mx('(−4)^2') + ' is ' + mx('−4 × −4 = 16') + ', so −4 solves ' + mx('x^2 = 16') + '. No number has a square of −16.',
    'The bracket that is 0 at ' + mx('x = −4') + ' is ' + mx('(x + 4)') + ', not ' + mx('(x − 4)') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('x^2 = 16'), mx('(x − 4)(x + 1) = 0'), mx('(x + 4)(x − 1) = 0'), mx('x^2 = −16')], ctx, true);
    return {
      check() {
        const s = ch.sel(), has = i => s.includes(i);
        const bad = [1, 3].filter(has);
        if (!bad.length && has(0) && has(2)) return true;
        bad.forEach(i => ch.mark(i, 'bad'));
        const msg = [];
        if (has(1)) msg.push('In ' + mx('(x − 4)(x + 1)') + ', −4 gives ' + mx('(−4 − 4)(−4 + 1) = −8 × −3') + '. Neither bracket is 0, so the product is not 0.');
        if (has(3)) msg.push(mx('(−4)^2') + ' means ' + mx('−4 × −4') + '. What sign does a negative times a negative have?');
        if (msg.length) return msg.join(' ');
        if (!has(0)) return 'Test ' + mx('x^2 = 16') + ' again: ' + mx('(−4)^2') + ' means ' + mx('−4 × −4') + '. What does that make?';
        return 'Test ' + mx('(x + 4)(x − 1) = 0') + ' again: what is ' + mx('−4 + 4') + '? What happens to a product when one factor is 0?';
      },
      win: () => mx('x^2 = 16') + ' and ' + mx('(x + 4)(x − 1) = 0') + '. ' + mx('(−4)^2 = 16') + ', and ' + mx('−4 + 4 = 0') + ' makes the first bracket 0.',
      won() { ch.mark(0, 'good'); ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([0, 2]); }
    };
  }
},

/* 6 */ {
  prompt: 'To solve ' + mx('x^2 + 5x + 6 = 0') + ', factorise the left side first.',
  sub: 'Find two numbers that multiply to 6 and add to 5. The rectangle shows what your brackets make.',
  why: () => whyBox(areaGrid(2, 3), 10, [
    'The yellow corner is ' + mx('2 × 3 = 6') + ', and the two blue strips are ' + mx('2x + 3x = 5x') + '.',
    'So the rectangle ' + mx('(x + 2)(x + 3)') + ' holds exactly ' + mx('x^2 + 5x + 6') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = h('<div class="sq-hold"></div>'), live = h('<div class="live"></div>');
    stage.append(pic, live);
    const bl = makeBlanks(ctl, mx('x^2 + 5x + 6 = (x +') + ' {} ' + mx(')(x +') + ' {} ' + mx(')'), ctx, ['Number in the first bracket', 'Number in the second bracket'], () => draw());
    function draw() {
      const [p, q] = bl.vals();
      pic.innerHTML = areaGrid(p, q);
      live.innerHTML = isNaN(p) || isNaN(q) ? '<span class="lab">Type two numbers to see what your brackets make.</span>'
        : '<span class="lab">Your brackets make</span>' + mx(poly(p + q, p * q)) + '<small>You need ' + mx('x^2 + 5x + 6') + '</small>';
    }
    draw();
    return {
      check() {
        const v = bl.vals(), [p, q] = v;
        if (same(v, 2, 3)) return true;
        bl.mark('bad');
        if (v.some(isNaN)) return INT;
        if (same(v, 1, 6)) return mx('1 × 6 = 6') + ', so the yellow corner is right. But ' + mx('1 + 6 = 7') + ', so the blue strips make ' + mx('7x') + '. Try another pair that multiplies to 6.';
        if (same(v, -2, -3) || same(v, -1, -6)) return 'Those multiply to 6, but they add to a negative number. The middle term is ' + mx('+5x') + ', so both numbers are positive.';
        if (same(v, 5, 6)) return '5 and 6 are the numbers in the equation. The two numbers you need <b>multiply</b> to 6 and <b>add</b> to 5.';
        if (p * q === 6) return 'Those multiply to 6, but they add to ' + nf(p + q) + '. Try another pair that multiplies to 6.';
        if (p + q === 5) return 'Those add to 5, so the blue strips are right. But the yellow corner is ' + mx(par(p) + ' × ' + par(q) + ' = ' + nf(p * q)) + ', and it needs to be 6.';
        return 'The yellow corner is the two numbers multiplied: it must be 6. The two blue strips together must make ' + mx('5x') + ', so the numbers add to 5.';
      },
      win: () => mx('x^2 + 5x + 6 = (x + 2)(x + 3)') + '. ' + mx('2 × 3 = 6') + ' and ' + mx('2 + 3 = 5') + '.',
      won() { bl.mark('good'); bl.lock(); live.innerHTML = mx('x^2 + 5x + 6 = (x + 2)(x + 3)'); },
      solve() { bl.set([2, 3]); },
      recap: () => mx('x^2 + 5x + 6 = (x + 2)(x + 3)'),
      live
    };
  },
  then: {
    prompt: 'So ' + mx('(x + 2)(x + 3) = 0') + '. Solve it.',
    reset: false,
    why: () => whyBox(numLine(-5, 1, [{ x: -3 }, { x: -2 }]), null, [
      mx('x + 2 = 0') + ' when ' + mx('x = −2') + ', and ' + mx('x + 3 = 0') + ' when ' + mx('x = −3') + '.',
      'Check in the original equation: ' + mx('(−2)^2 + 5 × (−2) + 6 = 4 − 10 + 6 = 0') + ' and ' + mx('(−3)^2 + 5 × (−3) + 6 = 9 − 15 + 6 = 0') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, SOLS, ctx, SOL_NAMES);
      return {
        check() {
          const v = bl.vals();
          if (same(v, -2, -3)) return true;
          bl.mark('bad');
          return solsFb(v, -2, -3);
        },
        win: () => sol(-2, -3) + '. Each one makes a bracket 0, so the product is 0. Factorising turned one hard equation into two easy ones.',
        won() { bl.mark('good'); bl.lock(); if (p1 && p1.live) p1.live.innerHTML = mx('(x + 2)(x + 3) = 0') + '<small>' + sol(-2, -3) + '</small>'; },
        solve() { bl.set([-2, -3]); }
      };
    }
  }
},

/* 7 */ {
  prompt: 'Solve ' + mx('x^2 − x − 12 = 0') + '.',
  sub: 'Factorise first: find two numbers that multiply to −12 and add to −1.',
  why: () => whyBox(workTable([mx('x'), mx('x^2 − x − 12'), 'Value'], [['4', mx('16 − 4 − 12'), '0'], ['−3', mx('9 + 3 − 12'), '0']], 2), null, [
    mx('−4 × 3 = −12') + ' and ' + mx('−4 + 3 = −1') + ', so ' + mx('x^2 − x − 12 = (x − 4)(x + 3)') + '.',
    mx('x − 4 = 0') + ' when ' + mx('x = 4') + ', and ' + mx('x + 3 = 0') + ' when ' + mx('x = −3') + '. Both make the original equation true.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, SOLS, ctx, SOL_NAMES);
    return {
      check() {
        const v = bl.vals();
        if (same(v, 4, -3)) return true;
        bl.mark('bad');
        return quadFb(v, -1, -12, 4, -3);
      },
      win: () => mx('(x − 4)(x + 3) = 0') + ', so ' + sol(4, -3) + '. The numbers in the brackets are −4 and 3; the solutions have the opposite signs.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        stage.append(h(steps([mx('x^2 − x − 12 = 0'), mx('(x − 4)(x + 3) = 0'), sol(4, -3)])));
      },
      solve() { bl.set([4, -3]); }
    };
  }
},

/* 8 */ {
  prompt: 'Solve ' + mx('x^2 + 2x = 15') + '.',
  sub: 'The null factor law needs 0 on one side.',
  why: () => whyBox(workTable([mx('x'), mx('x^2 + 2x'), 'Value'], [['−5', mx('25 − 10'), '15'], ['3', mx('9 + 6'), '15']], 2), null, [
    'Subtract 15 from both sides: ' + mx('x^2 + 2x − 15 = 0') + '. Then ' + mx('5 × −3 = −15') + ' and ' + mx('5 + −3 = 2') + ', so ' + mx('(x + 5)(x − 3) = 0') + '.',
    'The solutions −5 and 3 both make the original equation true.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, SOLS, ctx, SOL_NAMES);
    return {
      check(attempt) {
        const v = bl.vals();
        if (same(v, -5, 3)) return true;
        bl.mark('bad');
        if (v.some(isNaN)) return INT;
        if (v.includes(15) || v.includes(13)) return mx('x(x + 2) = 15') + ' does not mean ' + mx('x = 15') + ' or ' + mx('x + 2 = 15') + '. Two numbers can multiply to 15 without either being 15. Only a product of 0 forces a factor to be 0, so subtract 15 from both sides first.';
        if (!v.includes(-5) && !v.includes(3) && !same(v, 5, -3) && attempt < 2) return 'Get 0 on one side first: subtract 15 from both sides. Then factorise the left side.';
        return quadFb(v, 2, -15, -5, 3).replace('Factorise first', 'After subtracting 15 from both sides, factorise');
      },
      win: () => mx('x^2 + 2x − 15 = 0') + ', then ' + mx('(x + 5)(x − 3) = 0') + ', so ' + sol(-5, 3) + '.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        stage.append(h(steps([mx('x^2 + 2x = 15'), mx('x^2 + 2x − 15 = 0'), mx('(x + 5)(x − 3) = 0'), sol(-5, 3)])));
      },
      solve() { bl.set([-5, 3]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To solve a quadratic equation: <b>make one side 0</b>, <b>factorise</b>, then <b>set each factor to 0</b>.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + steps([
      ['', mx('x^2 + 2x = 15')],
      ['Make one side 0', mx('x^2 + 2x − 15 = 0')],
      ['Factorise', mx('(x + 5)(x − 3) = 0')],
      ['Set each factor to 0', sol(-5, 3)]]) + '</div>'));
  }
},

/* 9 */ {
  prompt: 'Solve ' + mx('x^2 = 3x') + '.',
  why: () => whyBox(workTable([mx('x'), mx('x^2'), mx('3x')], [['0', mx('0 × 0 = 0'), mx('3 × 0 = 0')], ['3', mx('3 × 3 = 9'), mx('3 × 3 = 9')]]), null, [
    'Subtract ' + mx('3x') + ' from both sides: ' + mx('x^2 − 3x = 0') + '. Take out the common factor: ' + mx('x(x − 3) = 0') + ', so ' + sol(0, 3) + '.',
    'Dividing both sides by ' + mx('x') + ' gives only ' + mx('x = 3') + '. It loses ' + mx('x = 0') + ', because you cannot divide by 0.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, SOLS, ctx, SOL_NAMES);
    const move = 'Subtract ' + mx('3x') + ' from both sides instead, then take out the common factor.';
    return {
      check() {
        const v = bl.vals();
        if (same(v, 0, 3)) return true;
        bl.mark('bad');
        if (v.some(isNaN)) return INT;
        const has = t => v.includes(t);
        if (has(3) && has(-3)) return mx('x = 3') + ' is right. Test ' + mx('x = −3') + ': ' + mx('(−3)^2 = 9') + ' but ' + mx('3 × (−3) = −9') + '. This is not like ' + mx('x^2 = 9') + ', because there is an ' + mx('x') + ' on both sides. ' + move;
        if (has(3)) return mx('x = 3') + ' is right. If you divided both sides by ' + mx('x') + ', a solution was lost on the way. ' + move;
        if (has(0) && has(-3)) return mx('x = 0') + ' is right. Test ' + mx('x = −3') + ' in the bracket ' + mx('(x − 3)') + ': ' + mx('(−3 − 3) = −6') + ', not 0. Which value of ' + mx('x') + ' makes that bracket 0?';
        if (has(0)) return mx('x = 0') + ' is right. ' + mx('x^2 − 3x = x(x − 3)') + '. Which value of ' + mx('x') + ' makes the bracket 0?';
        return 'Get 0 on one side: subtract ' + mx('3x') + ' from both sides. Both terms of ' + mx('x^2 − 3x') + ' share a common factor. Take it out, then use the null factor law.';
      },
      win: () => mx('x^2 − 3x = 0') + ', then ' + mx('x(x − 3) = 0') + ', so ' + sol(0, 3) + '. Dividing both sides by ' + mx('x') + ' would have lost ' + mx('x = 0') + '.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        stage.append(h(steps([mx('x^2 = 3x'), mx('x^2 − 3x = 0'), mx('x(x − 3) = 0'), sol(0, 3)])));
      },
      solve() { bl.set([0, 3]); }
    };
  }
},

/* 10 */ {
  prompt: 'Jo says: “' + mx('(x + 2)(x + 3) = 6') + ', so ' + mx('x + 2 = 6') + ' or ' + mx('x + 3 = 6') + '.” Find the real solutions.',
  sub: 'Expand the brackets first.',
  why: () => whyBox(workTable([mx('x'), mx('(x + 2)(x + 3)'), 'Value'], [['0', mx('2 × 3'), '6'], ['−5', mx('−3 × −2'), '6'], ['4 (Jo)', mx('6 × 7'), '42']]), null, [
    'A product of 6 could be ' + mx('2 × 3') + ', ' + mx('−3 × −2') + ' or ' + mx('1 × 6') + ', so neither bracket has to be 6. Only a product of 0 forces a factor to be 0.',
    'Expand and make one side 0: ' + mx('x^2 + 5x + 6 = 6') + ', so ' + mx('x^2 + 5x = 0') + ' and ' + mx('x(x + 5) = 0') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, SOLS, ctx, SOL_NAMES);
    const law = ' Two numbers can multiply to 6 without either being 6. The null factor law only works when the product is 0.';
    const next = ' Expanding and rearranging gives ' + mx('x^2 + 5x = 0') + '. Take out the common factor to find the other solution.';
    return {
      check() {
        const v = bl.vals();
        if (same(v, 0, -5)) return true;
        bl.mark('bad');
        if (v.some(isNaN)) return INT;
        const has = t => v.includes(t);
        if (has(4)) return 'Test Jo’s ' + mx('x = 4') + ': ' + mx('(4 + 2)(4 + 3) = 6 × 7 = 42') + ', not 6.' + law;
        if (has(3)) return 'Test Jo’s ' + mx('x = 3') + ': ' + mx('(3 + 2)(3 + 3) = 5 × 6 = 30') + ', not 6.' + law;
        const z = [-2, -3].find(has);
        if (z != null) return mx('x = ' + nf(z)) + ' makes a bracket 0, so the product would be 0, not 6. Expand the brackets, then subtract 6 from both sides.';
        if (has(0) && has(5)) return mx('x = 0') + ' is right. Test ' + mx('x = 5') + ': ' + mx('7 × 8 = 56') + ', not 6. After rearranging you get ' + mx('x(x + 5) = 0') + '. Which value of ' + mx('x') + ' makes ' + mx('x + 5') + ' equal 0?';
        if (has(0)) return mx('x = 0') + ' is right: ' + mx('2 × 3 = 6') + '.' + next;
        if (has(-5)) return mx('x = −5') + ' is right: ' + mx('−3 × −2 = 6') + '.' + next;
        return 'Expand to get ' + mx('x^2 + 5x + 6 = 6') + ', then subtract 6 from both sides so that one side is 0.';
      },
      win: () => mx('x^2 + 5x + 6 = 6') + ', so ' + mx('x^2 + 5x = 0') + ' and ' + mx('x(x + 5) = 0') + ': ' + sol(0, -5) + '. Jo used the null factor law on a product that was not 0.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        stage.append(h(steps([mx('(x + 2)(x + 3) = 6'), mx('x^2 + 5x + 6 = 6'), mx('x^2 + 5x = 0'), mx('x(x + 5) = 0'), sol(0, -5)])));
      },
      solve() { bl.set([0, -5]); }
    };
  }
},

/* 11 */ {
  prompt: 'Solve ' + mx('x^2 − 7x + 10 = 0') + '.',
  why: () => whyBox(numLine(0, 7, [{ x: 2, t: 'x − 2 = 0' }, { x: 5, t: 'x − 5 = 0' }]), null, [
    mx('−2 × −5 = 10') + ' and ' + mx('−2 + −5 = −7') + ', so ' + mx('x^2 − 7x + 10 = (x − 2)(x − 5)') + '.',
    'The constant is positive and the middle term is negative, so both numbers in the brackets are negative and both solutions are positive.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, SOLS, ctx, SOL_NAMES);
    return {
      check() {
        const v = bl.vals();
        if (same(v, 2, 5)) return true;
        bl.mark('bad');
        return quadFb(v, -7, 10, 2, 5);
      },
      win: () => mx('(x − 2)(x − 5) = 0') + ', so ' + sol(2, 5) + '. ' + mx('−2 × −5 = 10') + ' and ' + mx('−2 + −5 = −7') + '.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        stage.append(h(steps([mx('x^2 − 7x + 10 = 0'), mx('(x − 2)(x − 5) = 0'), sol(2, 5)])));
      },
      solve() { bl.set([2, 5]); },
      recap: () => mx('x^2 − 7x + 10 = 0') + ' has the solutions ' + mx('x = 2') + ' and ' + mx('x = 5') + '.'
    };
  },
  then: {
    prompt: 'Check both solutions: put each one into ' + mx('x^2 − 7x + 10') + '.',
    reset: false,
    why: () => whyBox(workTable([mx('x'), mx('x^2 − 7x + 10'), 'Value'], [['2', mx('4 − 14 + 10'), '0'], ['5', mx('25 − 35 + 10'), '0'], ['3', mx('9 − 21 + 10'), '−2']]), null, [
      'Both solutions make the left side 0, so both are correct.',
      'A value that is not a solution, such as 3, gives something else. Substituting catches a wrong answer in a few seconds.'
    ]),
    build(stage, ctl, ctx) {
      const W = [4, 14, 0, 25, 35, 0];
      const row = t => mx(t + '^2 − 7 × ' + t + ' + 10 =') + ' {} ' + mx('−') + ' {} ' + mx('+ 10 =') + ' {}';
      const bl = makeBlanks(ctl, row(2) + '<span class="sq-brk"></span>' + row(5), ctx,
        ['2 squared', '7 times 2', 'Value when x is 2', '5 squared', '7 times 5', 'Value when x is 5']);
      bl.node.classList.add('sq-chk');
      return {
        check() {
          const v = bl.vals();
          if (v.every((x, k) => x === W[k])) return true;
          if (v.some(isNaN)) { bl.mark('bad'); return INT; }
          if (v[1] === -14 || v[4] === -35) { bl.mark('bad', [v[1] === -14 ? 1 : 4]); return 'The minus sign is already in front of that box. Type the size of ' + mx('7 × ' + (v[1] === -14 ? 2 : 5)) + ' with no sign.'; }
          const k = v.findIndex((x, i) => x !== W[i]), t = k < 3 ? 2 : 5;
          bl.mark('bad', [k]);
          if (k % 3 === 0) return mx(t + '^2') + ' means ' + mx(t + ' × ' + t) + (v[k] === 2 * t && t !== 2 ? ', not ' + mx(t + ' × 2') + '.' : '.');
          if (k % 3 === 1) return v[k] === 7 + t ? mx('7 × ' + t) + ' is a product. You added 7 and ' + t + '.' : 'Check ' + mx('7 × ' + t) + '.';
          return 'The first two boxes in that line are right. ' + mx(W[k - 2] + ' − ' + W[k - 1]) + ' goes below zero. Work it out, then add 10.';
        },
        win: () => 'Both give 0: ' + mx('4 − 14 + 10 = 0') + ' and ' + mx('25 − 35 + 10 = 0') + '. Substituting is a quick check for any solution.',
        won() { bl.mark('good'); bl.lock(); },
        solve() { bl.set(W); }
      };
    }
  }
},

/* 12 */ {
  prompt: 'Where does the parabola ' + mx('y = x^2 − 7x + 10') + ' meet the ' + mx('x') + '-axis?',
  sub: 'At every point on the ' + mx('x') + '-axis, ' + mx('y = 0') + '.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [icept(2, true), icept(5)] }, PB), pl => pl.under(parab(pl, 1, -7, 10))), 12, [
    'On the ' + mx('x') + '-axis ' + mx('y = 0') + ', so the ' + mx('x') + '-intercepts are where ' + mx('x^2 − 7x + 10 = 0') + '.',
    'You solved that equation on the last card: ' + sol(2, 5) + '. The solutions of the equation are the ' + mx('x') + '-intercepts of the graph.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, mx('x =') + ' {} <span>and</span> ' + mx('x =') + ' {}', ctx, ['First x-value', 'Second x-value']);
    return {
      check(attempt) {
        const v = bl.vals();
        if (same(v, 2, 5)) return true;
        bl.mark('bad');
        if (v.some(isNaN)) return INT;
        if (v.includes(10)) return '10 is the value of ' + mx('y') + ' when ' + mx('x = 0') + ': that is where the parabola crosses the ' + mx('y') + '-axis. On the ' + mx('x') + '-axis it is ' + mx('y') + ' that is 0.';
        if (!v.includes(2) && !v.includes(5) && !same(v, -2, -5) && attempt < 2) return 'On the ' + mx('x') + '-axis ' + mx('y = 0') + ', so you need the values of ' + mx('x') + ' that make ' + mx('x^2 − 7x + 10') + ' equal 0. You have met that equation before.';
        return quadFb(v, -7, 10, 2, 5);
      },
      win: () => mx('x = 2') + ' and ' + mx('x = 5') + '. The solutions of ' + mx('x^2 − 7x + 10 = 0') + ' are the ' + mx('x') + '-intercepts of ' + mx('y = x^2 − 7x + 10') + '.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        const pl = makePlane(stage, Object.assign({ still: true, h: 'min(17rem,38vh)', fixed: [icept(2, true), icept(5)], label: 'The curve y = x squared − 7x + 10.' }, PB));
        pl.under(parab(pl, 1, -7, 10));
      },
      solve() { bl.set([2, 5]); }
    };
  }
},

/* 13 */ {
  prompt: 'Three students talk about solving quadratic equations. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(numLine(-7, 7, [{ x: -6, t: '(−6)² = 36' }, { x: 6, t: '6² = 36' }]), null, [
    mx('x^2 = 36') + ' has two solutions, 6 and −6, because a negative times a negative is positive.',
    'The null factor law only works on a product that equals 0. That is why the first step is always to make one side 0.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Mia', say: '“' + mx('x^2 = 36') + ' has one solution, ' + mx('x = 6') + '.”', agree: false,
        hint: 'Work out ' + mx('(−6)^2') + '. Is it 36?',
        why: mx('(−6) × (−6) = 36') + ' as well, so the solutions are 6 and −6.' },
      { who: 'Jack', say: '“To solve ' + mx('x^2 + 2x = 15') + ', I first subtract 15 from both sides so that one side is 0.”', agree: true,
        hint: 'What does the null factor law need the product to equal?',
        why: 'The null factor law needs a product of 0: ' + mx('x^2 + 2x − 15 = 0') + ' factorises to ' + mx('(x + 5)(x − 3) = 0') + '.' },
      { who: 'Priya', say: '“' + mx('(x − 1)(x + 4) = 6') + ', so ' + mx('x − 1 = 6') + ' or ' + mx('x + 4 = 6') + '.”', agree: false,
        hint: 'Priya’s first equation gives ' + mx('x = 7') + '. Test it: what is ' + mx('(7 − 1)(7 + 4)') + '?',
        why: mx('x = 7') + ' gives ' + mx('6 × 11 = 66') + ', not 6. Two numbers can multiply to 6 without either being 6. Only a product of 0 forces a factor to be 0.' }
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
      win: () => 'Jack is right. Mia forgot the negative solution, and Priya used the null factor law on a product that was not 0.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Two solutions'], [3, 'Null factor law'], [7, 'Factorise to solve'], [11, 'Traps'], [13, 'Check and graph'], [15, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.innerHTML = 'A quadratic equation can have two solutions.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const graph = '<svg viewBox="0 0 60 50" aria-hidden="true"><path d="M4 20H56" fill="none" stroke="#1C1E21" stroke-width="1.5"/><path class="gq-cv" d="M12 4Q30 84 48 4"/><circle class="pp-p ok" cx="16.2" cy="20" r="4"/><circle class="pp-p ok" cx="43.8" cy="20" r="4"/></svg>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + mx('x^2 = 49') + '</span><span>Look for both solutions: ' + mx('x = 7') + ' or ' + mx('x = −7') + ', because ' + mx('(−7)^2') + ' is 49 too.</span></li>' +
    '<li><span class="art"><span class="m">□ × □ = 0</span></span><span>The null factor law: if a product is 0, one of its factors is 0. So ' + mx('(x − 3)(x + 6) = 0') + ' gives ' + mx('x = 3') + ' or ' + mx('x = −6') + '.</span></li>' +
    '<li><span class="art"><span class="m">= 0</span></span><span>Make one side 0 first, then factorise: ' + mx('x^2 + 2x = 15') + ' becomes ' + mx('(x + 5)(x − 3) = 0') + '. A product of 6 or 15 tells you nothing, and dividing by ' + mx('x') + ' loses ' + mx('x = 0') + '.</span></li>' +
    '<li><span class="art">' + graph + '</span><span>Check by substituting. The solutions of ' + mx('x^2 − 7x + 10 = 0') + ' are the ' + mx('x') + '-intercepts of ' + mx('y = x^2 − 7x + 10') + '.</span></li></ul>'));
}
