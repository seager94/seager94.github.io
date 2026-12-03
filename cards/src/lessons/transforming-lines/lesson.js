/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "y = x + 2" -> maths markup. Single lower-case letters become variables; y gets its own colour.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^[a-z]$/.test(t) ? '<i class="v' + (t === 'y' ? ' y' : '') + '">' + t + '</i>' : t).join(' ') + '</span>';
}
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const sg = v => (v < 0 ? '−' : '+') + Math.abs(v);              // a change: +2, −2
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

// Maths markup for this lesson. x is blue and y is purple; m and c are plain italics (they are numbers the student sets).
const XV = '<i class="v">x</i>', YV = '<i class="v y">y</i>';
const M = s => '<span class="m">' + s + '</span>';
const PM = M('<i>m</i>'), PC = M('<i>c</i>');
const GEN = M(YV + ' = <i>m</i>' + XV + ' + <i>c</i>');
// A stacked fraction. Gradients in this lesson are whole numbers or halves.
const FR = (a, b) => '<span class="tl-fr"><span>' + a + '</span><span>' + b + '</span></span>';
const HALF = M(FR(1, 2)), NHALF = M('−' + FR(1, 2));
const whole = v => Number.isInteger(v);
// The term mx: 2x, −x, x over 2, 3x over 2.
const mTerm = m => whole(m) ? (m === 1 ? '' : m === -1 ? '−' : nf(m)) + XV : (m < 0 ? '−' : '') + FR((Math.abs(2 * m) === 1 ? '' : Math.abs(2 * m)) + XV, 2);
const cPart = c => c > 0 ? ' + ' + c : c < 0 ? ' − ' + (-c) : '';
// The right-hand side of a rule from its two numbers: 2x + 1, −x + 3, 0x + 2.
const linBody = (m, c) => mTerm(m) + cPart(c);
const lin = (m, c) => M(YV + ' = ' + linBody(m, c));
const linText = (m, c) => 'y = ' + (whole(m) ? (m === 1 ? '' : m === -1 ? '−' : nf(m)) + 'x' : (m < 0 ? '−' : '') + (Math.abs(2 * m) === 1 ? '' : Math.abs(2 * m)) + 'x/2') + cPart(c);
// A slider value: −2, or a half as a fraction.
const mVal = v => whole(v) ? nf(v) : (v < 0 ? '−' : '') + FR(Math.abs(2 * v), 2);
const YX = lin(1, 0);
const XA = mx('x') + '-axis', YA = mx('y') + '-axis', YVAL = mx('y') + '-value', XVAL = mx('x') + '-value';

/* ---------- components ---------- */
// cls: an extra class for the group (the choose-a-graph card lays its choices out as three pictures).
function makeChoices(host, items, ctx, multi, cls) {
  const wrap = h('<div class="choices' + (cls ? ' ' + cls : '') + '" role="group"></div>');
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

// The Cartesian plane from the plotting-points lesson, in any or all of the four quadrants. Points snap to gridline crossings.
// Tap a crossing to place a point, drag a point to move it, tap a point to take it off (when there is more than one).
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
// o: { x: [min, max], y: [min, max], ux, uy (drawing units per step), xstep, ystep (label every n),
//      fixed: [{ p, c: point class, t: label }], max: most points, hint: the line under the grid before a point is placed,
//      h: CSS height when the card needs a smaller picture, still: true (a picture only),
//      plain: true (axis letters in ink, for pictures where blue and purple mean graphs) }
function makePlane(host, o, onChange) {
  const x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
  const ux = o.ux || Math.max(20, Math.min(44, Math.round(290 / Math.max(x1 - x0, y1 - y0)))), uy = o.uy || ux;
  const L = 24, T = 22, R = 24, B = 20, W = (x1 - x0) * ux, H = (y1 - y0) * uy;
  const X = v => L + (v - x0) * ux, Y = v => T + (y1 - v) * uy;
  const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);       // where the axes sit
  const xs = o.xstep || 1, ys = o.ystep || 1;
  const max = o.max || 1;
  const fixed = (o.fixed || []).map(f => Array.isArray(f) ? { p: f } : f);
  let pts = Array(max).fill(null), locked = !!o.still, drag = null, cur = null, msg = '';

  let bg = '<rect class="pp-bg" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>';
  for (let i = x0; i <= x1; i++) bg += '<line class="pp-l" x1="' + X(i) + '" y1="' + T + '" x2="' + X(i) + '" y2="' + (T + H) + '"/>';
  for (let j = y0; j <= y1; j++) bg += '<line class="pp-l" x1="' + L + '" y1="' + Y(j) + '" x2="' + (L + W) + '" y2="' + Y(j) + '"/>';
  bg += '<path class="pp-ax" d="M' + (X(x0) - (x0 < 0 ? 8 : 0)) + ' ' + Y(ay) + 'H' + (X(x1) + 8) + 'M' + X(ax) + ' ' + (Y(y0) + (y0 < 0 ? 8 : 0)) + 'V' + (Y(y1) - 8) + '"/>';
  for (let i = x0; i <= x1; i++) if (i !== ax && i % xs === 0) bg += '<text class="pp-n" x="' + X(i) + '" y="' + (Y(ay) + 14) + '" text-anchor="middle">' + nf(i) + '</text>';
  for (let j = y0; j <= y1; j++) if (j !== ay && j % ys === 0) bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(j) + 4) + '" text-anchor="end">' + nf(j) + '</text>';
  if (x0 >= 0) bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';   // on a four-quadrant grid a 0 here runs into the −1
  bg += '<text class="pp-v pp-vx" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">x</text><text class="pp-v pp-vy" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">y</text>';
  const vw = L + W + R, vh = T + H + B;
  const svg = h('<svg class="pp-grid' + (o.plain ? ' plain' : '') + (locked ? ' locked' : '') + '" viewBox="0 0 ' + vw + ' ' + vh + '" style="--pp-ar:' + (vw / vh).toFixed(4) + (o.h ? ';--pp-h:' + o.h : '') + '" role="img"' + (o.still ? '' : ' tabindex="0"') + '>' +
    bg + '<g class="pp-under"></g><g class="pp-pts"></g><g class="pp-over"></g></svg>');
  const layer = $('.pp-pts', svg), underG = $('.pp-under', svg), overG = $('.pp-over', svg);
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
    if (!n) return o.hint || 'Tap a crossing to place ' + (max === 1 ? 'the point' : 'a point');
    if (max === 1) return 'Drag the point, or tap another crossing, to move it';
    return plural(n, 'point') + ' marked. Drag a point to move it, or tap it to take it off';
  }
  function draw() {
    layer.innerHTML = fixed.map(f => circle(f.p, f.c == null ? 'fx' : f.c, 6) + (f.t ? lab(f.p, f.t, '', f.dx, f.dy) : '')).join('') +
      pts.map(p => p ? circle(p, o.cls || '', 7) : '').join('') +
      (cur && !locked ? '<circle class="pp-cur" r="11" cx="' + X(cur[0]) + '" cy="' + Y(cur[1]) + '"/>' : '');
    if (!locked) read.textContent = status();
    const n = fixed.length + placed().length;
    svg.setAttribute('aria-label', (o.label ? o.label + '. ' : '') + 'Coordinate grid with ' + plural(n, 'point') + (locked ? (n ? ': ' + fixed.map(f => f.p).concat(placed()).map(fmt).join(', ') : '') : '. Arrow keys move a marker. Enter places or removes a point.'));
  }
  const change = () => { msg = ''; draw(); if (onChange) onChange(placed().length, pts); };
  const note = t => { msg = t; draw(); };
  const loc = e => {
    const m = svg.getScreenCTM(); if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [(p.x - L) / ux + x0, (T + H - p.y) / uy + y0];
  };
  const snap = g => { if (!g) return null; const a = Math.round(g[0]) + 0, b = Math.round(g[1]) + 0; return a >= x0 && a <= x1 && b >= y0 && b <= y1 ? [a, b] : null; };
  const at = s => pts.findIndex(p => eq(p, s));
  const isFixed = s => fixed.some(f => eq(f.p, s));
  // Put a point in the first empty slot. Returns the slot, or -1.
  function place(s) {
    const f = pts.findIndex(p => !p);
    if (f >= 0) { pts[f] = s; change(); return f; }
    if (max === 1) { pts[0] = s; change(); return 0; }
    note('Take a point off before you mark another.');
    return -1;
  }
  if (!o.still) {
    svg.addEventListener('pointerdown', e => {
      if (locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const s = snap(loc(e)); if (!s) return;
      e.preventDefault();
      const k = at(s);
      if (k >= 0) drag = { k, moved: false };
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
    svg, X, Y, fixed, lab, circle,
    pts: () => pts.map(p => p ? p.slice() : null),
    placed: () => placed().map(p => p.slice()),
    set(a) { pts = Array(max).fill(null); a.forEach((p, i) => { pts[i] = p.slice(); }); msg = ''; draw(); },
    lock() { locked = true; cur = null; svg.classList.add('locked'); read.textContent = ''; draw(); },
    redraw: draw,
    under(s) { underG.insertAdjacentHTML('beforeend', s); },
    over(s) { overG.insertAdjacentHTML('beforeend', s); }
  };
}

/* ---------- drawing on a plane ---------- */
const BOX = { x: [-6, 6], y: [-6, 6] };
// The part of the line y = mx + c that fits inside the grid box. cls: 'v' (a second graph, purple), 'gh' (where a line used to be).
function lineSeg(pl, box, m, c, cls) {
  const x0 = box.x[0], x1 = box.x[1], y0 = box.y[0], y1 = box.y[1];
  let a = x0, b = x1;
  if (m === 0) { if (c < y0 || c > y1) return ''; }
  else {
    const p = (y0 - c) / m, q = (y1 - c) / m;
    a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q));
    if (a >= b) return '';
  }
  return '<line class="si-ln' + (cls ? ' ' + cls : '') + '" x1="' + pl.X(a).toFixed(1) + '" y1="' + pl.Y(m * a + c).toFixed(1) + '" x2="' + pl.X(b).toFixed(1) + '" y2="' + pl.Y(m * b + c).toFixed(1) + '"/>';
}
// One step along a line from the point p: 1 across, then m up or down, with both moves labelled.
function step(pl, p, m) {
  return '<path class="pp-gd" d="M' + pl.X(p[0]) + ' ' + pl.Y(p[1]) + 'H' + pl.X(p[0] + 1) + 'V' + pl.Y(p[1] + m) + '"/>' +
    '<text class="pp-st" x="' + pl.X(p[0] + 0.5) + '" y="' + (pl.Y(p[1]) + (m > 0 ? 14 : -6)) + '" text-anchor="middle">+1</text>' +
    '<text class="pp-st" x="' + (pl.X(p[0] + 1) + 6) + '" y="' + (pl.Y(p[1] + m / 2) + 4) + '">' + sg(m) + '</text>';
}
// A rule written beside its line, in the line's colour.
const lineLab = (pl, x, y, text, cls, end) => '<text class="si-lb' + (cls ? ' ' + cls : '') + '" x="' + pl.X(x) + '" y="' + pl.Y(y) + '"' + (end ? ' text-anchor="end"' : '') + '>' +
  text.replace(/[xy]/g, t => '<tspan class="si-it">' + t + '</tspan>') + '</text>';
// The dashed gap between two lines at one x, with its length.
const gap = (pl, x, ya, yb) => '<path class="pp-gd" d="M' + pl.X(x) + ' ' + pl.Y(ya) + 'V' + pl.Y(yb) + '"/><text class="pp-st" x="' + (pl.X(x) + 6) + '" y="' + (pl.Y((ya + yb) / 2) + 4) + '">' + Math.abs(ya - yb) + '</text>';

// A still picture of a plane. draw(pl) may add to it with pl.under() and pl.over().
function stillPlane(o, draw) {
  const d = document.createElement('div');
  const pl = makePlane(d, Object.assign({ still: true }, o));
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}
// A still graph. lines: [[m, c, class]]. draw(pl) may add labels, steps and so on.
function graph(o, lines, draw) {
  o = Object.assign({ plain: true, label: 'Graph of ' + andList(lines.map(l => linText(l[0], l[1]))) }, BOX, o);
  return stillPlane(o, pl => { pl.under(lines.map(l => lineSeg(pl, o, l[0], l[1], l[2])).join('')); if (draw) draw(pl); });
}
// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// A point moving straight up or down from a to b, with an optional label beside the arrow.
function mv(pl, a, b, t) {
  const x = pl.X(a[0]), y1 = pl.Y(a[1]), y2 = pl.Y(b[1]), d = y2 > y1 ? 1 : -1;
  const s = y1 + d * 8, tip = y2 - d * 8;
  return ((tip - d * 6 - s) * d > 1 ? '<path class="tl-ar" d="M' + x + ' ' + s + 'V' + (tip - d * 6) + '"/>' : '') +
    '<path class="tl-ah" d="M' + x + ' ' + tip + 'l-4.5 ' + (-d * 8) + 'h9z"/>' +
    (t ? '<text class="pp-st" x="' + (x + 8) + '" y="' + ((y1 + y2) / 2 + 4) + '">' + t + '</text>' : '');
}
// The starting line y = x: grey dashes with its rule beside it. low: put the rule under the line instead of beside its top.
const yx = (pl, box, low) => lineSeg(pl, box || BOX, 1, 0, 'gh') + (low ? lineLab(pl, 3.5, 2.5, 'y = x', 'gh') : lineLab(pl, 4.7, 5.25, 'y = x', 'gh', true));

// A slider for m or c. The letter sits beside the slider, never on the line.
function makeSl(host, name, min, max, step, value, onInput) {
  const row = h('<div class="slider"><label for="tl-sl-' + name + '"><span class="m"><i>' + name + '</i> = <span class="si-val"></span></span></label>' +
    '<span class="end">' + nf(min) + '</span><input id="tl-sl-' + name + '" type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '"><span class="end">' + nf(max) + '</span></div>');
  const inp = $('input', row), out = $('.si-val', row);
  const paint = () => { out.innerHTML = mVal(+inp.value); inp.setAttribute('aria-valuetext', whole(+inp.value) ? nf(+inp.value) : (inp.value < 0 ? '−' : '') + Math.abs(2 * inp.value) + '/2'); inp.style.setProperty('--fill', ((inp.value - min) / (max - min) * 100) + '%'); };
  inp.addEventListener('input', () => { paint(); onInput(+inp.value); });
  paint();
  host.append(row);
  return { set(v) { inp.value = v; paint(); }, lock() { inp.disabled = true; } };
}

// The line lab: a plane with a live blue line y = mx + c, its rule printed beside it, and a slider for each of m and c
// that the student may change. m moves in halves. A value with no slider is shown in place in the rule.
// o: { m, c: starting values, sl: 'mc' | 'm' | 'c' | '', fixed: points to draw, h, line: false (no line yet), eq: HTML shown instead of the rule }
function makeLab(host, o, onChange) {
  const duo = h('<div class="si-duo"></div>'), side = h('<div class="si-side"><div class="si-eq" aria-live="polite"></div></div>');
  host.append(duo);
  const pl = makePlane(duo, Object.assign({ still: true, plain: true, h: o.h || 'min(20rem,46vh)', fixed: o.fixed || [] }, BOX));
  duo.append(side);
  pl.under('<g class="si-gh"></g><g class="tl-tg"></g><g class="si-dyn"></g>');
  const dyn = $('.si-dyn', pl.svg), gh = $('.si-gh', pl.svg), tg = $('.tl-tg', pl.svg), eqEl = $('.si-eq', side);
  let m = o.m, c = o.c, on = o.line !== false;
  const sl = {};
  function draw() {
    dyn.innerHTML = on ? lineSeg(pl, BOX, m, c) : '';
    eqEl.innerHTML = on ? '<small>Your line</small>' + lin(m, c) : (o.eq || '');
    pl.svg.setAttribute('aria-label', on ? 'Graph of the line ' + linText(m, c) : 'A coordinate grid');
  }
  function sliders(which) {
    if (which.includes('m') && !sl.m) sl.m = makeSl(side, 'm', -3, 3, 0.5, m, v => { m = v; draw(); if (onChange) onChange(); });
    if (which.includes('c') && !sl.c) sl.c = makeSl(side, 'c', -5, 5, 1, c, v => { c = v; draw(); if (onChange) onChange(); });
  }
  sliders(o.sl || '');
  draw();
  return {
    pl, sliders,
    m: () => m, c: () => c,
    set(a, b) { m = a; c = b; on = true; if (sl.m) sl.m.set(a); if (sl.c) sl.c.set(b); draw(); },
    lock() { if (sl.m) sl.m.lock(); if (sl.c) sl.c.lock(); },
    ghost(html) { gh.innerHTML = html; },                 // the starting line, drawn under everything
    target(a, b) { tg.innerHTML = lineSeg(pl, BOX, a, b, 'v'); },   // a second line to match, in purple, under the blue line
    // Recolour fixed points (for example green once the line passes through them) or add new ones.
    mark(cls, extra) { pl.fixed.forEach(f => { if (f.c !== 'fx') f.c = cls; }); (extra || []).forEach(f => pl.fixed.push(f)); pl.redraw(); draw(); }
  };
}

// A table of values laid across the page, with a typed box in some cells. Whole numbers, negatives allowed.
// rows: [{ head: HTML, name: plain text, vals: [...], ask: [column indexes to leave as boxes] }]
function makeTbl(host, xs, rows, ctx) {
  const boxes = [];
  const wrap = h('<div class="tl-tbw"><table class="tl-tb"><tr><th>' + mx('x') + '</th>' + xs.map(v => '<td>' + nf(v) + '</td>').join('') + '</tr>' +
    rows.map(r => '<tr><th>' + r.head + '</th>' + r.vals.map((v, i) => '<td>' + ((r.ask || []).includes(i)
      ? '<input class="tl-in" type="text" inputmode="text" autocomplete="off" maxlength="3" aria-label="' + r.name + ' when x = ' + nf(xs[i]) + '">' : nf(v)) + '</td>').join('') + '</tr>').join('') + '</table></div>');
  wrap.querySelectorAll('input').forEach(inp => {
    boxes.push(inp);
    inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(boxes.every(b => b.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(wrap);
  return {
    vals: () => boxes.map(b => { const v = b.value.trim().replace(/[−–]/g, '-'); return /^-?\d+$/.test(v) ? +v : NaN; }),
    mark: (i, c) => boxes[i].classList.add(c),
    set: a => boxes.forEach((b, i) => { b.value = nf(a[i]); }),
    lock: () => boxes.forEach(b => { b.disabled = true; })
  };
}
// The same table, still. ok: [row, column] cells to tint green.
const stillTbl = (xs, rows, ok) => '<table class="tl-tb"><tr><th>' + mx('x') + '</th>' + xs.map(v => '<td>' + nf(v) + '</td>').join('') + '</tr>' +
  rows.map((r, k) => '<tr><th>' + r.head + '</th>' + r.vals.map((v, i) => '<td' + ((ok || []).some(c => c[0] === k && c[1] === i) ? ' class="ok"' : '') + '>' + nf(v) + '</td>').join('') + '</tr>').join('') + '</table>';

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

/* ---------- cards ---------- */
const DIGITS = 'Type a whole number, using digits only.';
const MINI = { x: [-4, 4], y: [-4, 4], ux: 22 };                 // the small graphs on the choose-a-graph card
const TX = [-3, -1, 0, 2, 4];                                   // the x-values in the table card
const TALL = 'min(18rem,41vh)', SHORT = 'min(15rem,34vh)';
// Points on a still picture: grey where a point started, ink where it landed, green for the answer.
const P = (p, c, t, dx, dy) => ({ p, c, t, dx, dy });

const cards = [

/* 1: hook, the line y = x */ {
  prompt: 'This is the line ' + YX + '. Mark the point on it where ' + M(XV + ' = −4') + '.',
  sub: 'A taxi fare, a phone plan, a savings total: every sloping straight-line graph is this one line stretched, flipped or slid up or down. Start with the line itself.',
  why: () => whyBox(graph({ fixed: [P([-4, -4], 'ok', '(−4, −4)', 10, 17), P([0, 0], 'fx'), P([1, 1], 'fx'), P([3, 3], 'fx')] }, [[1, 0]], pl => pl.under(lineLab(pl, 3.5, 2.5, 'y = x'))), 15, [
    'The rule ' + YX + ' says that the ' + YVAL + ' equals the ' + XVAL + ' at every point: ' + pt([0, 0]) + ', ' + pt([1, 1]) + ', ' + pt([3, 3]) + '.',
    'When ' + M(XV + ' = −4') + ', ' + M(YV + ' = −4') + ' as well. The point is ' + pt([-4, -4]) + ': 4 to the left of the ' + YA + ' and 4 below the ' + XA + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ plain: true, max: 1, h: TALL, label: 'Graph of y = x', hint: 'Tap a crossing on the line to mark the point' }, BOX), n => ctx.touch(n > 0));
    pl.under(lineSeg(pl, BOX, 1, 0) + lineLab(pl, 3.5, 2.5, 'y = x'));
    return {
      check() {
        const p = pl.placed()[0];
        if (eq(p, [-4, -4])) return true;
        if (eq(p, [-4, 4])) return M(XV + ' = −4') + ' is right. But on ' + YX + ' the ' + YVAL + ' is the same number as the ' + XVAL + ', sign and all. Your point has ' + M(YV + ' = 4') + '.';
        if (eq(p, [4, 4])) return 'Your point is on the line, but its ' + XVAL + ' is 4. Negative ' + XVAL + 's are to the left of the ' + YA + '.';
        if (p[0] === p[1]) return 'Your point ' + pt(p) + ' is on the line, but its ' + XVAL + ' is ' + nf(p[0]) + '. Move along the line until ' + M(XV + ' = −4') + '.';
        if (p[0] === -4) return 'The ' + XVAL + ' is right, but ' + pt(p) + ' is off the line. On ' + YX + ' the ' + YVAL + ' must equal the ' + XVAL + '.';
        return pt(p) + ' is not on the line: its ' + XVAL + ' and ' + YVAL + ' are different. Find the point on the blue line that is 4 to the left of the ' + YA + '.';
      },
      win: () => pt([-4, -4]) + ': on ' + YX + ' the ' + YVAL + ' always equals the ' + XVAL + '. Every line in this lesson is built by changing the ' + YVAL + 's of this one.',
      won() { pl.lock(); },
      solve() { pl.set([[-4, -4]]); }
    };
  }
},

/* 2: predict, then see, y = 2x */ {
  prompt: 'Predict first. To make ' + lin(2, 0) + ', every ' + YVAL + ' on ' + YX + ' is doubled. What happens to the line?',
  why: () => whyBox(graph({ fixed: [P([0, 0], 'fx'), P([1, 1], 'fx'), P([3, 3], 'fx'), P([1, 2], ''), P([3, 6], '')] }, [[1, 0]], pl => pl.under(mv(pl, [1, 1], [1, 2]) + mv(pl, [3, 3], [3, 6]))), 15, [
    'Double the ' + YVAL + 's of ' + pt([0, 0]) + ', ' + pt([1, 1]) + ' and ' + pt([3, 3]) + ': 0 stays 0, 1 becomes 2 and 3 becomes 6.',
    'The three points move by different amounts (0, 1 and 3), so the line does not slide. Points further from the ' + XA + ' move more, so the line tilts and gets steeper.'
  ]),
  then: {
    prompt: 'The blue line is ' + lin(2, 0) + '. Each grey point keeps its ' + XVAL + ' and doubles its ' + YVAL + '. Mark where both points land.',
    why: () => whyBox(graph({ fixed: [P([2, 2], 'fx'), P([-1, -1], 'fx'), P([2, 4], 'ok', '(2, 4)', 10, 5), P([-1, -2], 'ok', '(−1, −2)', -10, 5)] }, [[1, 0, 'gh'], [2, 0]], pl => pl.under(mv(pl, [2, 2], [2, 4]) + mv(pl, [-1, -1], [-1, -2]))), 15, [
      pt([2, 2]) + ' goes to ' + pt([2, 4]) + ' and ' + pt([-1, -1]) + ' goes to ' + pt([-1, -2]) + '. Each ' + YVAL + ' is multiplied by 2 and each ' + XVAL + ' stays the same.',
      'Points above the ' + XA + ' move up and points below it move down. ' + pt([0, 0]) + ' stays where it is, because 2 × 0 = 0. The line is pulled away from the ' + XA + ' on both sides.'
    ]),
    build(stage, ctl, ctx) {
      stage.replaceChildren();
      const pl = makePlane(stage, Object.assign({ plain: true, max: 2, h: SHORT, label: 'Graph of y = x and y = 2x', hint: 'Tap a crossing to mark where a grey point lands',
        fixed: [P([2, 2], 'fx', '(2, 2)', 10, 17), P([-1, -1], 'fx', '(−1, −1)', -10, 5)] }, BOX), n => ctx.touch(n > 0));
      pl.under(yx(pl) + lineSeg(pl, BOX, 2, 0) + lineLab(pl, 2.2, 5.25, 'y = 2x', '', true));
      const want = [[2, 4], [-1, -2]];
      return {
        check() {
          const got = pl.placed();
          const b = got.find(p => !want.some(w => eq(w, p)));
          if (b) {
            if (eq(b, [4, 2]) || eq(b, [-2, -1])) return pt(b) + ' has its ' + XVAL + ' doubled. The ' + XVAL + ' stays the same. Only the ' + YVAL + ' doubles, so each point moves straight up or straight down.';
            if (b[0] === b[1]) return pt(b) + ' is still on the grey line ' + YX + '. Doubling both numbers slides a point along the old line. Keep the ' + XVAL + ' and double only the ' + YVAL + '.';
            if (eq(b, [-1, 1])) return pt(b) + ' adds 2 to the ' + YVAL + ': −1 + 2 = 1. Doubling means multiplying by 2. What is 2 × −1?';
            if (eq(b, [-1, 2])) return 'Double −1 carefully: 2 × −1 is negative. That point moves further below the ' + XA + ', not above it.';
            if (b[1] === 2 * b[0]) return pt(b) + ' is on the blue line, but the grey points are at ' + M(XV + ' = 2') + ' and ' + M(XV + ' = −1') + ', and they keep those ' + XVAL + 's. Go straight up or down from each grey point.';
            return pt(b) + ' is not where a grey point lands. Go straight up or down from a grey point until you meet the blue line, then check that the new ' + YVAL + ' is double the old one.';
          }
          if (got.length < 2) return 'That one is right. Now mark where the other grey point lands.';
          return true;
        },
        win: () => 'Every ' + YVAL + ' doubled: 2 became 4 and −1 became −2. Each point moved straight away from the ' + XA + ', and ' + pt([0, 0]) + ' stayed put. The line tilted; it did not slide.',
        won() { pl.lock(); pl.under(mv(pl, [2, 2], [2, 4], '×2') + mv(pl, [-1, -1], [-1, -2]) + mv(pl, [3, 3], [3, 6]) + mv(pl, [-2, -2], [-2, -4]) + mv(pl, [-3, -3], [-3, -6])); },
        solve() { pl.set(want); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.append(h('<div class="si-pic">' + graph({ h: SHORT, fixed: [P([0, 0], 'fx'), P([3, 3], 'fx', '(3, 3)', 10, 17)] }, [[1, 0]], pl => pl.under(lineLab(pl, 4.7, 5.25, 'y = x', '', true))) + '</div>'));
    const ch = makeChoices(ctl, ['It slides up 2 and stays just as steep', 'It gets steeper: points move further from the ' + XA, 'It slides 2 to the right and stays just as steep', 'It gets less steep: points move closer to the ' + XA], ctx);
    const why = [
      'Sliding up 2 would add 2 to every ' + YVAL + '. Doubling is different. Try it on ' + pt([0, 0]) + ' and on ' + pt([3, 3]) + ': do both points move the same distance?',
      '',
      'Doubling changes ' + YVAL + 's, and a ' + YVAL + ' is a height. So points move up or down, not sideways. Try it on ' + pt([0, 0]) + ' and on ' + pt([3, 3]) + ': do both move the same distance?',
      'Try a point. ' + pt([3, 3]) + ' has a ' + YVAL + ' of 3. Double it. Is the new point closer to the ' + XA + ' or further from it?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Prediction locked in. Doubling leaves ' + pt([0, 0]) + ' alone and moves ' + pt([3, 3]) + ' a long way, so the line has to tilt. Now see it.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); },
      recap: () => 'You predicted that doubling every ' + YVAL + ' makes the line steeper.'
    };
  }
},

/* 3: y = x/2 */ {
  prompt: 'To make ' + lin(0.5, 0) + ', every ' + YVAL + ' on ' + YX + ' is halved. The point ' + pt([4, 4]) + ' moves straight down. What is its new ' + YVAL + '?',
  why: () => whyBox(graph({ fixed: [P([4, 4], 'fx'), P([2, 2], 'fx'), P([-4, -4], 'fx'), P([4, 2], 'ok', '(4, 2)', 10, 17), P([2, 1], ''), P([-4, -2], '')] }, [[1, 0, 'gh'], [0.5, 0]], pl => pl.under(mv(pl, [4, 4], [4, 2]) + mv(pl, [2, 2], [2, 1]) + mv(pl, [-4, -4], [-4, -2]))), 15, [
    M(FR(XV, 2)) + ' means half of ' + mx('x') + '. When ' + M(XV + ' = 4') + ', ' + M(YV + ' = 4 ÷ 2 = 2') + ', so ' + pt([4, 4]) + ' moves down to ' + pt([4, 2]) + '.',
    'Every point moves halfway to the ' + XA + ': ' + pt([2, 2]) + ' to ' + pt([2, 1]) + ', and ' + pt([-4, -4]) + ' up to ' + pt([-4, -2]) + '. ' + pt([0, 0]) + ' stays put. The line is squashed towards the ' + XA + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = h('<div class="si-pic">' + graph({ h: TALL, fixed: [P([4, 4], 'fx', '(4, 4)', 10, 17)] }, [[1, 0, 'gh']], pl => pl.under(lineLab(pl, 4.7, 5.25, 'y = x', 'gh', true))) + '</div>');
    stage.append(pic);
    const ans = makeAnswer(ctl, 'New ' + YVAL + ' =', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 2) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 8) return '8 is double 4. In ' + M(FR(XV, 2)) + ' the ' + mx('x') + ' is divided by 2, so every ' + YVAL + ' is halved.';
        if (v === 4) return 'A ' + YVAL + ' of 4 leaves the point on ' + YX + '. The new rule halves it.';
        if (v === 1) return '1 is a quarter of 4. Halve the ' + YVAL + ' once.';
        if (v === 0) return 'Only ' + pt([0, 0]) + ' has a ' + YVAL + ' that stays at 0. Half of 4 is not 0.';
        return 'Start with the ' + YVAL + ' of ' + pt([4, 4]) + ' and divide it by 2.';
      },
      win: () => pt([4, 4]) + ' moves down to ' + pt([4, 2]) + '. Halving every ' + YVAL + ' pulls the line towards the ' + XA + ', so the blue line ' + lin(0.5, 0) + ' is less steep than ' + YX + '.',
      won() {
        ans.mark('good'); ans.lock();
        pic.innerHTML = graph({ h: TALL, fixed: [P([4, 4], 'fx', '(4, 4)', 10, -9), P([4, 2], 'ok', '(4, 2)', 10, 17)] }, [[1, 0, 'gh'], [0.5, 0]],
          pl => pl.under(lineLab(pl, 4.7, 5.25, 'y = x', 'gh', true) + mv(pl, [4, 4], [4, 2], '÷2') + mv(pl, [2, 2], [2, 1]) + mv(pl, [6, 6], [6, 3]) + mv(pl, [-4, -4], [-4, -2]) + mv(pl, [-6, -6], [-6, -3])));
      },
      solve() { ans.set(2); }
    };
  }
},

/* bridge: stretch and compression */ {
  bridge: true,
  prompt: 'Multiplying every ' + YVAL + ' by a number bigger than 1 is a <b>vertical stretch</b>: the line is pulled away from the ' + XA + '. Multiplying by a number between 0 and 1 is a <b>vertical compression</b>: the line is squashed towards the ' + XA + '.',
  sub: 'Blue is ' + lin(2, 0) + ', a stretch of the grey line ' + YX + '. Purple is ' + lin(0.5, 0) + ', a compression. Both still pass through ' + pt([0, 0]) + '.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + graph({}, [[1, 0, 'gh'], [0.5, 0, 'v'], [2, 0]], pl => pl.under(lineLab(pl, 4.7, 5.25, 'y = x', 'gh', true) + lineLab(pl, 2.2, 5.25, 'y = 2x', '', true))) + '</div>'));
  }
},

/* 4: y = −x, a reflection */ {
  prompt: 'To make ' + lin(-1, 0) + ', every ' + YVAL + ' on ' + YX + ' changes sign. The grey point ' + pt([3, 3]) + ' keeps its ' + XVAL + '. Mark where it lands.',
  why: () => whyBox(graph({ fixed: [P([3, 3], 'fx'), P([-2, -2], 'fx'), P([3, -3], 'ok', '(3, −3)', 10, 17), P([-2, 2], '', '(−2, 2)', -10, -9)] }, [[1, 0, 'gh'], [-1, 0]], pl => pl.under(mv(pl, [3, 3], [3, -3]) + mv(pl, [-2, -2], [-2, 2]))), 15, [
    'Change the sign of the ' + YVAL + ': 3 becomes −3, so ' + pt([3, 3]) + ' goes to ' + pt([3, -3]) + '. Below the axis, −2 becomes 2, so ' + pt([-2, -2]) + ' goes to ' + pt([-2, 2]) + '.',
    'Each point ends up the same distance from the ' + XA + ', on the other side, and ' + pt([0, 0]) + ' stays put. The ' + XA + ' acts like a mirror: this is a <b>reflection</b> in the ' + XA + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ plain: true, max: 1, h: TALL, label: 'Graph of y = x', hint: 'Tap a crossing to mark where the grey point lands',
      fixed: [P([3, 3], 'fx', '(3, 3)', 10, 17)] }, BOX), n => ctx.touch(n > 0));
    pl.under(yx(pl));
    return {
      check() {
        const p = pl.placed()[0];
        if (eq(p, [3, -3])) return true;
        if (eq(p, [-3, 3])) return pt(p) + ' changes the sign of the ' + XVAL + '. The ' + XVAL + ' stays at 3. Only the ' + YVAL + ' changes sign, so the point moves straight up or straight down.';
        if (eq(p, [-3, -3])) return pt(p) + ' changes both signs, which lands back on the grey line ' + YX + '. Keep the ' + XVAL + ' at 3.';
        if (p[0] === 3) return 'The ' + XVAL + ' is right. Now the ' + YVAL + ': it starts at 3 and changes sign. Same distance from the ' + XA + ', other side.';
        return 'Start at ' + pt([3, 3]) + ' and move straight up or down, so the ' + XVAL + ' stays at 3. Then make the ' + YVAL + ' the opposite of 3.';
      },
      win: () => pt([3, 3]) + ' lands on ' + pt([3, -3]) + ': the same distance from the ' + XA + ', on the other side. Do that to every point and the whole line flips over the ' + XA + '. This is a reflection in the ' + XA + '.',
      won() {
        pl.lock();
        pl.under(lineSeg(pl, BOX, -1, 0) + lineLab(pl, -4.5, 5.25, 'y = −x') + mv(pl, [3, 3], [3, -3]) + mv(pl, [5, 5], [5, -5]) + mv(pl, [-2, -2], [-2, 2]) + mv(pl, [-4, -4], [-4, 4]));
      },
      solve() { pl.set([[3, -3]]); }
    };
  }
},

/* 5: y = x + 3, a translation (target misconception: a move to the right, or a stretch) */ {
  prompt: 'The blue line is ' + lin(1, 3) + '. How did the points of ' + YX + ' move to get there?',
  why: () => whyBox(graph({ fixed: [P([2, 2], 'fx'), P([-3, -3], 'fx'), P([0, 0], 'fx'), P([2, 5], 'ok', '(2, 5)', -10, -5), P([-3, 0], ''), P([0, 3], '')] }, [[1, 0, 'gh'], [1, 3]], pl => pl.under(mv(pl, [2, 2], [2, 5], '+3') + mv(pl, [-3, -3], [-3, 0], '+3') + mv(pl, [0, 0], [0, 3]))), 15, [
    lin(1, 3) + ' says: take the ' + YVAL + ' from ' + YX + ', then add 3. So ' + pt([2, 2]) + ' becomes ' + pt([2, 5]) + ' and ' + pt([-3, -3]) + ' becomes ' + pt([-3, 0]) + '.',
    'Every point rises by the same 3, so the line slides up and stays just as steep. Nothing is multiplied, so this is not a stretch. The 3 is added to a height, so the move is up, not sideways.'
  ]),
  build(stage, ctl, ctx) {
    const draw = done => graph({ h: SHORT, fixed: [P([0, 0], 'fx'), P([2, 2], 'fx'), P([-3, -3], 'fx')].concat(done ? [P([0, 3], ''), P([2, 5], ''), P([-3, 0], '')] : []) }, [[1, 0, 'gh'], [1, 3]],
      pl => pl.under(lineLab(pl, 3.5, 2.5, 'y = x', 'gh') + lineLab(pl, -1.6, 2.6, 'y = x + 3', '', true) + (done ? mv(pl, [0, 0], [0, 3], '+3') + mv(pl, [2, 2], [2, 5], '+3') + mv(pl, [-3, -3], [-3, 0], '+3') : '')));
    const pic = h('<div class="si-pic">' + draw(false) + '</div>');
    stage.append(pic);
    const ch = makeChoices(ctl, ['Every point moved 3 to the right', 'Every ' + YVAL + ' was multiplied by 3', 'Every point moved up 3', 'Every point moved down 3'], ctx);
    const why = [
      'Test it on the grey point ' + pt([0, 0]) + '. Moving 3 to the right would put it at ' + pt([3, 0]) + '. Put ' + M(XV + ' = 3') + ' into ' + lin(1, 3) + ': do you get 0? The + 3 is added to the ' + YVAL + ', and a ' + YVAL + ' is a height.',
      'Multiplying by 3 is a stretch. It would leave ' + pt([0, 0]) + ' where it is, because 3 × 0 = 0, and it would make the line steeper. Is the blue line steeper than the grey one?',
      '',
      'Look straight above ' + pt([0, 0]) + '. The grey line is at height 0 there. Is the blue line higher or lower?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Every point moved up 3: ' + pt([0, 0]) + ' to ' + pt([0, 3]) + ', ' + pt([2, 2]) + ' to ' + pt([2, 5]) + '. The + 3 is added to every ' + YVAL + ', so the whole line slides up without tilting.',
      won() { ch.mark(2, 'good'); ch.lock(); pic.innerHTML = draw(true); },
      solve() { ch.set([2]); }
    };
  }
},

/* 6: y = x − 4, a translation down */ {
  prompt: 'Now ' + lin(1, -4) + '. The grey point ' + pt([2, 2]) + ' is on ' + YX + '. Mark where it lands.',
  why: () => whyBox(graph({ fixed: [P([2, 2], 'fx'), P([0, 0], 'fx'), P([5, 5], 'fx'), P([2, -2], 'ok', '(2, −2)', 10, 17), P([0, -4], ''), P([5, 1], '')] }, [[1, 0, 'gh'], [1, -4]], pl => pl.under(mv(pl, [2, 2], [2, -2], '−4') + mv(pl, [0, 0], [0, -4]) + mv(pl, [5, 5], [5, 1]))), 15, [
    'Put ' + M(XV + ' = 2') + ' into ' + lin(1, -4) + ': ' + M(YV + ' = 2 − 4 = −2') + '. The ' + XVAL + ' stays at 2, so ' + pt([2, 2]) + ' moves straight down 4 to ' + pt([2, -2]) + '.',
    'The same happens to every point: ' + pt([0, 0]) + ' moves down to ' + pt([0, -4]) + ' and ' + pt([5, 5]) + ' to ' + pt([5, 1]) + '. Adding a number moves the line up; subtracting moves it down.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ plain: true, max: 1, h: TALL, label: 'Graph of y = x', hint: 'Tap a crossing to mark where the grey point lands',
      fixed: [P([2, 2], 'fx', '(2, 2)', -10, -5)] }, BOX), n => ctx.touch(n > 0));
    pl.under(yx(pl));
    return {
      check() {
        const p = pl.placed()[0];
        if (eq(p, [2, -2])) return true;
        if (eq(p, [6, 2])) return pt(p) + ' is on ' + lin(1, -4) + ', because 6 − 4 = 2. But each point keeps its ' + XVAL + '. The − 4 changes the ' + YVAL + ', so ' + pt([2, 2]) + ' does not move sideways.';
        if (eq(p, [-2, 2])) return 'You moved the point 4 to the left. The − 4 is taken from the ' + YVAL + ', and a ' + YVAL + ' is a height, so the point does not move sideways. Keep the ' + XVAL + ' at 2.';
        if (eq(p, [2, 6])) return 'You moved the point up 4. Look at the sign in ' + M(XV + ' − 4') + '.';
        if (eq(p, [2, -4])) return 'A ' + YVAL + ' of −4 belongs to the point with ' + M(XV + ' = 0') + '. This point starts at height 2 and moves 4 from there.';
        if (p[0] === 2) return 'The ' + XVAL + ' is right. Now work out the ' + YVAL + ' from the rule: put ' + M(XV + ' = 2') + ' into ' + M(XV + ' − 4') + '.';
        return 'Keep the ' + XVAL + ' at 2 and move straight up or down. The rule gives the new ' + YVAL + ': put ' + M(XV + ' = 2') + ' into ' + M(XV + ' − 4') + '.';
      },
      win: () => pt([2, 2]) + ' moves down 4 to ' + pt([2, -2]) + '. Every point of ' + YX + ' moves down 4, so the line slides down and crosses the ' + YA + ' at −4.',
      won() {
        pl.lock();
        pl.under(lineSeg(pl, BOX, 1, -4) + lineLab(pl, 5.6, -0.3, 'y = x − 4', '', true) + mv(pl, [2, 2], [2, -2], '−4') + mv(pl, [0, 0], [0, -4]) + mv(pl, [5, 5], [5, 1]) + mv(pl, [-2, -2], [-2, -6]));
      },
      solve() { pl.set([[2, -2]]); }
    };
  }
},

/* bridge: y = mx + c */ {
  bridge: true,
  prompt: 'In ' + GEN + ', ' + PM + ' multiplies every ' + YVAL + ': it <b>stretches</b> or compresses the line ' + YX + ', and a negative ' + PM + ' also <b>reflects</b> it in the ' + XA + '. ' + PC + ' is added to every ' + YVAL + ': it <b>translates</b> the line up or down.',
  sub: 'Grey is ' + YX + '. Purple is ' + lin(2, 0) + ', the stretch. Blue is ' + lin(2, 1) + ': the purple line moved up 1.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + graph({ fixed: [P([0, 0], 'fx'), P([0, 1], '')] }, [[1, 0, 'gh'], [2, 0, 'v'], [2, 1]], pl => pl.under(lineLab(pl, 4.7, 5.25, 'y = x', 'gh', true))) + '</div>'));
  }
},

/* 7: choose the graph of y = 2x − 1 */ {
  prompt: 'Which graph shows ' + lin(2, -1) + '?',
  sub: 'The grey dashed line on each graph is ' + YX + '.',
  why: () => whyBox(graph({ fixed: [P([1, 1], 'fx'), P([1, 2], ''), P([0, -1], 'ok', '(0, −1)', 10, 17)] }, [[1, 0, 'gh'], [2, 0, 'v'], [2, -1]]), 15, [
    'Stretch: doubling every ' + YVAL + ' turns ' + YX + ' (grey) into ' + lin(2, 0) + ' (purple). ' + pt([1, 1]) + ' goes up to ' + pt([1, 2]) + '.',
    'Translate: subtracting 1 then moves every point down 1, giving ' + lin(2, -1) + ' (blue). ' + pt([1, 2]) + ' comes back down to ' + pt([1, 1]) + ' and ' + pt([0, 0]) + ' goes to ' + pt([0, -1]) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const NAME = ['A', 'B', 'C'], gs = [[2, 1], [1, -1], [2, -1]];
    const ch = makeChoices(ctl, gs.map((g, k) => '<span class="tl-pt">Graph ' + NAME[k] + '</span>' +
      graph(Object.assign({ h: 'min(12.5rem,29vh)', label: 'Graph ' + NAME[k] + ': a line crossing the y-axis at ' + nf(g[1]) + (g[0] === 1 ? ', as steep as y = x' : ', steeper than y = x') }, MINI), [[1, 0, 'gh'], g])), ctx, false, 'tl-picks');
    const why = [
      'Graph A is steeper than the grey line, so the stretch is right. But it crosses the ' + YA + ' above ' + pt([0, 0]) + '. Which way does − 1 move every point?',
      'Graph B crosses the ' + YA + ' at −1, so the move down is right. But it is exactly as steep as the grey line: nothing has been stretched. What does the 2 do to every ' + YVAL + '?',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Graph C. The 2 doubles every ' + YVAL + ', so the line is steeper than ' + YX + '. The − 1 then moves every point down 1, so it crosses the ' + YA + ' at −1.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 8: describe y = x -> y = −3x + 2 */ {
  prompt: 'How does ' + YX + ' become ' + lin(-3, 2) + '?',
  why: () => whyBox(graph({ fixed: [P([1, 1], 'fx'), P([1, -3], ''), P([1, -1], 'ok', '(1, −1)', 10, 5), P([0, 2], 'ok', '(0, 2)', 10, -5)] }, [[1, 0, 'gh'], [-3, 0, 'v'], [-3, 2]]), 15, [
    'The −3 multiplies every ' + YVAL + ' of ' + YX + ': ' + pt([1, 1]) + ' goes to ' + pt([1, -3]) + '. That is 3 times as far from the ' + XA + ', on the other side (purple).',
    'The + 2 then lifts every point 2: ' + pt([1, -3]) + ' goes to ' + pt([1, -1]) + ' and ' + pt([0, 0]) + ' goes to ' + pt([0, 2]) + ' (blue).'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [
      'Stretch by a factor of 2, then move down 3',
      'Stretch by a factor of 3 and reflect in the ' + XA + ', then move up 2',
      'Stretch by a factor of 3 and reflect in the ' + XA + ', then move 2 to the right',
      'Move down 3, then move up 2'], ctx);
    const why = [
      'That swaps the jobs of the two numbers. In ' + M('−3' + XV + ' + 2') + ', which number multiplies ' + mx('x') + ' and which is added on?',
      '',
      'The stretch and the reflection are right. But the + 2 is added to every ' + YVAL + ', and a ' + YVAL + ' is a height. Which way does adding to a height move a point?',
      'Moving down 3 would be ' + lin(1, -3) + '. In ' + M('−3' + XV) + ' the −3 multiplies ' + mx('x') + ', and multiplying does not slide a line. What does it do instead?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Multiplying by −3 stretches the line by a factor of 3 and reflects it in the ' + XA + '. Adding 2 then moves every point up 2, so the line crosses the ' + YA + ' at 2.',
      won() {
        ch.mark(1, 'good'); ch.lock();
        stage.hidden = false;
        stage.append(h('<div class="si-pic">' + graph({ h: 'min(13rem,28vh)', fixed: [P([0, 2], '')] }, [[1, 0, 'gh'], [-3, 2]], pl => pl.under(lineLab(pl, 4.7, 5.25, 'y = x', 'gh', true))) + '</div>'));
      },
      solve() { ch.set([1]); }
    };
  }
},

/* 9: only a translation moves the origin (stretch against translation) */ {
  prompt: 'Three of these lines still pass through ' + pt([0, 0]) + ', like ' + YX + '. Which one does not?',
  why: () => whyBox(graph({ fixed: [P([0, 0], 'fx'), P([0, -2], 'ok', '(0, −2)', 10, 17)] }, [[3, 0, 'v'], [-1, 0, 'v'], [0.5, 0, 'v'], [1, -2]]), 15, [
    'When ' + M(XV + ' = 0') + ': 3 × 0 = 0, the opposite of 0 is 0, and 0 ÷ 2 = 0. The three purple lines all pass through ' + pt([0, 0]) + '.',
    lin(1, -2) + ' gives ' + M('0 − 2 = −2') + ', so the blue line crosses the ' + YA + ' at ' + pt([0, -2]) + '. Adding or subtracting is the only change that moves ' + pt([0, 0]) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [lin(3, 0), lin(-1, 0), lin(1, -2), lin(0.5, 0)], ctx);
    const why = [
      'Put ' + M(XV + ' = 0') + ' into ' + lin(3, 0) + ': what is 3 × 0? A stretch multiplies, and multiplying 0 leaves 0.',
      'Put ' + M(XV + ' = 0') + ' into ' + lin(-1, 0) + '. Changing the sign of 0 still gives 0, so a reflection leaves ' + pt([0, 0]) + ' in place.',
      '',
      'Put ' + M(XV + ' = 0') + ' into ' + lin(0.5, 0) + ': half of 0 is 0. A compression multiplies, so ' + pt([0, 0]) + ' stays.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => lin(1, -2) + ' sends ' + pt([0, 0]) + ' down to ' + pt([0, -2]) + '. Stretches, compressions and reflections multiply, and multiplying 0 gives 0, so they leave ' + pt([0, 0]) + ' alone. Only a translation moves every point.',
      won() {
        ch.mark(2, 'good'); ch.lock();
        stage.hidden = false;
        stage.append(h('<div class="si-pic">' + graph({ h: 'min(13rem,28vh)', fixed: [P([0, 0], 'fx'), P([0, -2], '')] }, [[1, 0, 'gh'], [1, -2]], pl => pl.under(lineLab(pl, 4.7, 5.25, 'y = x', 'gh', true) + mv(pl, [0, 0], [0, -2]))) + '</div>'));
      },
      solve() { ch.set([2]); }
    };
  }
},

/* 10: sliders, match a target line */ {
  prompt: 'Your blue line starts as ' + YX + '. Set ' + PM + ' and ' + PC + ' so it lies exactly on the purple line.',
  sub: PM + ' stretches or reflects the line. ' + PC + ' moves it up or down.',
  why: () => whyBox(graph({ fixed: [P([0, 3], 'ok', '(0, 3)', 10, -5), P([1, 1], 'fx')] }, [[1, 0, 'gh'], [-2, 3]], pl => pl.under(step(pl, [0, 3], -2))), 15, [
    'The purple line crosses the ' + YA + ' at ' + pt([0, 3]) + ', so ' + pt([0, 0]) + ' has moved up 3: ' + M('<i>c</i> = 3') + '.',
    'From ' + pt([0, 3]) + ', 1 across takes the line down 2, to ' + pt([1, 1]) + '. Falling means a reflection, and 2 for each 1 across means a stretch by a factor of 2: ' + M('<i>m</i> = −2') + '.'
  ]),
  build(stage, ctl, ctx) {
    const lab = makeLab(stage, { m: 1, c: 0, sl: 'mc' }, () => ctx.touch(true));
    lab.target(-2, 3);
    return {
      check() {
        const m = lab.m(), c = lab.c();
        if (m === -2 && c === 3) return true;
        if (m === -2) return 'Your line is parallel to the purple line, so the stretch and the reflection are right. Now it has to move ' + (c < 3 ? 'up' : 'down') + '. Which slider does that?';
        if (c === 3 && m === 2) return 'Both lines cross the ' + YA + ' at the same point, and yours is just as steep. But yours climbs and the purple line falls. What does a reflection do to ' + PM + '?';
        if (c === 3 && m > 0) return 'Both lines cross the ' + YA + ' at the same point, so ' + PC + ' is right. But the purple line falls from left to right, so its ' + YVAL + 's have changed sign. Then check how steep it is.';
        if (c === 3 && m === 0) return PC + ' is right. But your line is flat, and the purple line falls from left to right.';
        if (c === 3) return PC + ' is right, and both lines fall from left to right. Yours is ' + (m > -2 ? 'not steep enough' : 'too steep') + '. Change the stretch.';
        return 'Start with ' + PC + ': slide your line up or down until it crosses the ' + YA + ' where the purple line does. Then use ' + PM + ' to stretch and reflect it.';
      },
      win: () => lin(-2, 3) + ': the line ' + YX + ' stretched by a factor of 2 and reflected in the ' + XA + ', then moved up 3.',
      won() { lab.lock(); },
      solve() { lab.set(-2, 3); }
    };
  }
},

/* 11: a table of y = x beside y = 2x */ {
  prompt: 'Fill in the two missing values for ' + lin(2, 0) + '.',
  why: () => '<div class="wy"><div class="wy-pic">' + stillTbl(TX, [{ head: YX, vals: TX }, { head: lin(2, 0), vals: TX.map(v => 2 * v) }], [[1, 1], [1, 4]]) + '</div><div class="wy-t">' +
    '<p>' + lin(2, 0) + ' multiplies each ' + mx('x') + ' by 2: 2 × −1 = −2 and 2 × 4 = 8. Every number in the bottom row is double the one above it.</p>' +
    '<p>From the middle row to the bottom row the values change by −3, −1, 0, 2 and 4: a different amount every time. A translation such as ' + lin(1, 2) + ' would change every value by the same amount.</p></div></div>',
  build(stage, ctl, ctx) {
    const tb = makeTbl(stage, TX, [{ head: YX, name: 'y = x', vals: TX }, { head: lin(2, 0), name: 'y = 2x', vals: TX.map(v => 2 * v), ask: [1, 4] }], ctx);
    return {
      check() {
        const v = tb.vals(), a = v[0], b = v[1];
        if (a === -2 && b === 8) return true;
        if (a !== -2) tb.mark(0, 'bad');
        if (b !== 8) tb.mark(1, 'bad');
        if (isNaN(a) || isNaN(b)) return 'Type a whole number in each box. Use the minus key for a negative number.';
        if (a === 1 || b === 6) return (a === 1 ? '−1 + 2 = 1' : '4 + 2 = 6') + ' adds 2 to the ' + YVAL + '. Adding 2 would be the rule ' + lin(1, 2) + ', which slides the line up. In ' + lin(2, 0) + ' the 2 multiplies.';
        if (a === 2) return 'Check the sign under ' + M(XV + ' = −1') + '. Doubling a negative number moves it further below zero.';
        if (a === -3) return '−1 − 2 = −3 subtracts 2. In ' + M('2' + XV) + ' the 2 multiplies ' + mx('x') + '.';
        return 'Look at the columns that are already filled in: −3 gives −6 and 2 gives 4. What happens to each ' + YVAL + ' of ' + YX + '?';
      },
      win: () => 'Each ' + YVAL + ' of ' + YX + ' is doubled: −1 becomes −2 and 4 becomes 8. The values change by different amounts and 0 stays at 0. That is a stretch, not a slide.',
      won() { tb.mark(0, 'good'); tb.mark(1, 'good'); tb.lock(); },
      solve() { tb.set([-2, 8]); }
    };
  }
},

/* 12: predict, then test, y = −x/2 + 4 */ {
  prompt: 'Predict before you test. What are the ' + mx('y') + '-intercept and the gradient of ' + lin(-0.5, 4) + '?',
  why: () => whyBox(graph({ fixed: [P([0, 0], 'fx'), P([0, 4], 'ok', '(0, 4)', 10, -9)] }, [[1, 0, 'gh'], [-0.5, 0, 'v'], [-0.5, 4]], pl => pl.under(mv(pl, [0, 0], [0, 4], '+4'))), 15, [
    M('−' + FR(XV, 2)) + ' is ' + M('−' + FR(1, 2) + ' × ' + XV) + ': halve every ' + YVAL + ' of ' + YX + ' and change its sign. That compresses and reflects the line (purple), so the gradient is ' + NHALF + '.',
    'The + 4 then moves every point up 4 (blue). ' + pt([0, 0]) + ' goes to ' + pt([0, 4]) + ', so the ' + mx('y') + '-intercept is 4.'
  ]),
  then: {
    prompt: 'Now test your prediction. Set the sliders to draw ' + lin(-0.5, 4) + '.',
    why: () => whyBox(graph({ fixed: [P([0, 4], 'ok', '(0, 4)', 10, -9), P([2, 3], 'fx'), P([4, 2], 'fx')] }, [[-0.5, 4]]), 15, [
      'When ' + M(XV + ' = 0') + ', ' + M(YV + ' = 0 + 4 = 4') + ': the line crosses the ' + YA + ' at 4.',
      'When ' + M(XV + ' = 2') + ', ' + M(YV + ' = −1 + 4 = 3') + '. When ' + M(XV + ' = 4') + ', ' + M(YV + ' = −2 + 4 = 2') + '. Down 1 for every 2 across: a gradient of ' + NHALF + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const lab = p1.lab;
      lab.set(1, 0);
      lab.sliders('mc');
      return {
        check() {
          const m = lab.m(), c = lab.c();
          if (m === -0.5 && c === 4) return true;
          if (m === 0.5 && c === 4) return 'Your line is ' + lin(0.5, 4) + '. Check the sign in front of ' + M(FR(XV, 2)) + '.';
          if (m === -2 && c === 4) return 'Your line falls 2 for each 1 across. ' + M(FR(XV, 2)) + ' is half of ' + mx('x') + ', so the line should be less steep than ' + YX + ', not steeper.';
          if (c === 4) return PC + ' is right. Now compare the number multiplying ' + mx('x') + ' in your rule with the one in ' + lin(-0.5, 4) + '.';
          if (m === -0.5) return PM + ' is right. Now compare the number added on the end of your rule with the one in ' + lin(-0.5, 4) + '.';
          return 'Your line is ' + lin(m, c) + '. Compare it with ' + lin(-0.5, 4) + ', one number at a time.';
        },
        win: () => 'It crosses the ' + YA + ' at 4 and falls 1 for every 2 across, as predicted: ' + pt([0, 4]) + ', ' + pt([2, 3]) + ', ' + pt([4, 2]) + '.',
        won() { lab.lock(); lab.mark('ok', [P([0, 4], 'ok', '(0, 4)', 10, -9), P([2, 3], 'fx'), P([4, 2], 'fx')]); },
        solve() { lab.set(-0.5, 4); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const lab = makeLab(stage, { m: 1, c: 0, line: false, h: 'min(14.5rem,31vh)', eq: '<small>The rule to predict</small>' + lin(-0.5, 4) }, () => ctx.touch(true));
    lab.ghost(yx(lab.pl));
    const ch = makeChoices(ctl, [mx('y') + '-intercept 4, gradient −2', mx('y') + '-intercept ' + NHALF + ', gradient 4', mx('y') + '-intercept 4, gradient ' + NHALF, mx('y') + '-intercept 4, gradient ' + HALF], ctx);
    const why = [
      'The ' + mx('y') + '-intercept is right. But ' + M(FR(XV, 2)) + ' means ' + mx('x') + ' divided by 2, which is half of ' + mx('x') + '. So what number multiplies ' + mx('x') + '?',
      'That swaps the jobs of the two numbers. The number added on moves the line up or down, so it sets where the line crosses the ' + YA + '. Which number is added on here?',
      '',
      'Nearly. Look at the sign in front of ' + M(FR(XV, 2)) + ': every ' + YVAL + ' has changed sign. What does a reflection do to the gradient?'
    ];
    return {
      lab,
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Prediction locked in: the + 4 moves the line up 4, and multiplying by ' + NHALF + ' compresses and reflects it. Now test it.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); },
      recap: () => 'You predicted that ' + lin(-0.5, 4) + ' has ' + mx('y') + '-intercept 4 and gradient ' + NHALF + '.'
    };
  }
},

/* 13: wrap-up */ {
  prompt: 'Three students describe how ' + YX + ' becomes ' + lin(2, 3) + '. Agree or disagree with each one.',
  why: () => whyBox(graph({ fixed: [P([1, 1], 'fx'), P([1, 2], ''), P([1, 5], 'ok', '(1, 5)', 10, 5), P([0, 3], 'ok', '(0, 3)', -10, -5)] }, [[1, 0, 'gh'], [2, 0, 'v'], [2, 3]]), 14, [
    'The 2 multiplies: every ' + YVAL + ' of ' + YX + ' doubles (purple). ' + pt([1, 1]) + ' goes to ' + pt([1, 2]) + ' and ' + pt([0, 0]) + ' stays.',
    'The + 3 is added: every point then moves up 3 (blue). ' + pt([1, 2]) + ' goes to ' + pt([1, 5]) + ' and ' + pt([0, 0]) + ' goes to ' + pt([0, 3]) + '. Kai’s description is the standard one.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Mia', 'Sam', 'Kai'];
    const cl = makeClaims(ctl, [
      { who: 'Mia', say: '“The + 3 moves the line 3 to the right.”', agree: false,
        hint: 'Follow ' + pt([0, 0]) + '. Put ' + M(XV + ' = 0') + ' into the rule: where does that point end up?', why: M(XV + ' = 0') + ' gives ' + M(YV + ' = 3') + ', so ' + pt([0, 0]) + ' went up to ' + pt([0, 3]) + '. ' + PC + ' is added to the ' + YVAL + ', so it moves every point up or down.' },
      { who: 'Sam', say: '“The 2 moves the line up 2.”', agree: false,
        hint: 'A move up 2 would be ' + lin(1, 2) + '. What does the 2 in ' + M('2' + XV) + ' do to each ' + YVAL + '?', why: 'The 2 multiplies every ' + YVAL + ': a stretch. It makes the line steeper and leaves ' + pt([0, 0]) + ' in place.' },
      { who: 'Kai', say: '“Double every ' + YVAL + ', then add 3 to each one. That is a stretch by a factor of 2, then a move up 3.”', agree: true,
        hint: 'Test Kai’s idea on ' + pt([1, 1]) + ': double the ' + YVAL + ', then add 3. Is the new point on ' + lin(2, 3) + '?', why: pt([1, 1]) + ' goes to ' + pt([1, 2]) + ', then to ' + pt([1, 5]) + ', and 2 × 1 + 3 = 5. ' + PM + ' stretches; ' + PC + ' translates.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Kai has it. In ' + GEN + ', ' + PM + ' stretches the line (and reflects it when negative) and ' + PC + ' moves it up or down. ' + lin(2, 3) + ' is ' + YX + ' stretched by a factor of 2, then moved up 3.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'The line y = x'], [1, 'Stretch and compress'], [4, 'Reflect'], [5, 'Translate'], [8, 'Stretch, then move'], [11, 'Sliders'], [12, 'A table'], [13, 'Predict'], [14, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.innerHTML = 'Every line ' + GEN + ' is ' + YX + ', transformed.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const ico = inner => '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 2V38M2 26H38" fill="none" stroke="#2B2D2F" stroke-width="2"/>' + inner + '</svg>';
  const ln = (d, col) => '<path d="' + d + '" fill="none" stroke="' + (col || '#2F6FED') + '" stroke-width="3" stroke-linecap="round"/>';
  const old = '<path d="M4 36L34 6" fill="none" stroke="#5F6670" stroke-width="2" stroke-dasharray="4 3"/>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + ico(old + ln('M9 36L23 8')) + '</span><span>Multiplying every ' + YVAL + ' by a number bigger than 1 is a vertical stretch. Multiplying by a number between 0 and 1 is a vertical compression. ' + pt([0, 0]) + ' stays where it is.</span></li>' +
    '<li><span class="art">' + ico(old + ln('M4 16L24 36')) + '</span><span>A negative multiplier changes the sign of every ' + YVAL + ': a reflection in the ' + XA + '.</span></li>' +
    '<li><span class="art">' + ico(old + ln('M4 26L24 6')) + '</span><span>Adding a number to every ' + YVAL + ' translates the line up; subtracting translates it down. It never tilts the line.</span></li>' +
    '<li><span class="art">' + ico(ln('M7 36L23 4') + '<circle cx="14" cy="22" r="4" fill="#2B2D2F"/>') + '</span><span>In ' + GEN + ', ' + PM + ' stretches or reflects and ' + PC + ' translates up or down: stretch first, then move.</span></li></ul>'));
}
