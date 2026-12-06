/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "y = 3x − 2", "D = 15 − 3t" -> maths markup. A single letter (with or without a number in front) becomes a variable:
// y and upper-case letters are the second variable (purple); every other letter is the first variable (blue).
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => {
    const m = /^(\(?[−-]?\d*)([a-zA-Z])(\)?)$/.exec(t);
    return m ? m[1] + '<i class="v' + (m[2] === 'y' || m[2] === m[2].toUpperCase() ? ' y' : '') + '">' + m[2] + '</i>' + m[3] : t;
  }).join(' ') + '</span>';
}
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const sg = v => (v < 0 ? '−' : '+') + Math.abs(v);              // a change: +2, −2
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const diffs = a => a.slice(1).map((v, i) => sg(v - a[i]));      // the steps between neighbours, as labels
const le = (ax, v) => mx(ax + ' = ' + nf(v));                   // the equation of a horizontal or vertical line
// Where a point is, in words, without printing its coordinates.
const spot = p => Math.abs(p[0]) + (p[0] < 0 ? ' left' : ' across') + ' and ' + Math.abs(p[1]) + (p[1] < 0 ? ' down' : ' up');
// Rules of the form y = mx + c.
const XV = '<i class="v">x</i>', YV = '<i class="v y">y</i>';
const M = s => '<span class="m">' + s + '</span>';
// The right-hand side of a rule from its two numbers: 2x + 1, −x + 3, 0x + 2.
const linBody = (m, c) => (m === 1 ? '' : m === -1 ? '−' : nf(m)) + XV + (c > 0 ? ' + ' + c : c < 0 ? ' − ' + (-c) : '');
const lin = (m, c) => M(YV + ' = ' + linBody(m, c));
const linText = (m, c) => 'y = ' + (m === 1 ? '' : m === -1 ? '−' : nf(m)) + 'x' + (c > 0 ? ' + ' + c : c < 0 ? ' − ' + (-c) : '');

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

const toInt = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };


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
    vals: () => inps.map(n => toInt(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = nf(v); }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

// A table laid across the page. o: { rows: [[header HTML, values], ...], top / bot: step labels drawn between the columns,
// above the first row / below the last row, ok / k: [row, column] cells to tint green (an answer) / yellow (a known number) }.
// '?' marks the cell being asked about.
function acrossT(o) {
  const n = o.rows[0][1].length;
  const has = (list, r, c) => (list || []).some(z => z[0] === r && z[1] === c);
  const cls = (v, r, c) => { const a = []; if (v === '?') a.push('ask'); if (has(o.ok, r, c)) a.push('ok'); if (has(o.k, r, c)) a.push('k'); return a.length ? ' class="' + a.join(' ') + '"' : ''; };
  const sr = list => '<tr class="lt-sr"><th></th>' + Array.from({ length: n }, (_, c) => '<td>' + (c && list[c - 1] ? '<span>' + list[c - 1] + '</span>' : '') + '</td>').join('') + '</tr>';
  return '<table class="tov across lt-ac">' + (o.top ? sr(o.top) : '') +
    o.rows.map((row, r) => '<tr><th>' + row[0] + '</th>' + row[1].map((v, c) => '<td' + cls(v, r, c) + '>' + (typeof v === 'number' ? nf(v) : v) + '</td>').join('') + '</tr>').join('') +
    (o.bot ? sr(o.bot) : '') + '</table>';
}
// A box on the stage holding an across table that a card can redraw.
function tableBox(host, o) {
  const box = h('<div class="lt-box"></div>');
  box.innerHTML = acrossT(o);
  host.append(box);
  return { set(o2) { box.innerHTML = acrossT(o2); } };
}

// The Cartesian plane from the plotting-points lesson, in any or all of the four quadrants. Points snap to gridline crossings.
// Tap a crossing to place a point, drag a point to move it, tap a point to take it off (when there is more than one).
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
// o: { x: [min, max], y: [min, max], ux, uy (drawing units per step), xstep, ystep (label every n),
//      fixed: [{ p, c: point class, t: label }], max: most points, hint: the line under the grid before a point is placed,
//      h: CSS height when the card needs a smaller picture, still: true (a picture only),
//      plain: true (axis letters in ink, for pictures where blue and purple mean graphs), xl, yl: axis letters }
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
  bg += '<text class="pp-v pp-vx" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">' + (o.xl || 'x') + '</text><text class="pp-v pp-vy" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">' + (o.yl || 'y') + '</text>';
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
    box: { x0, x1, y0, y1 },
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

/* ---------- horizontal and vertical lines, and regions ---------- */
// A line is { ax: 'x' | 'y', v }: x = v runs up and down, y = v runs across. Each is drawn right across the grid.
function lineXY(pl, ln) {
  const b = pl.box;
  return ln.ax === 'x' ? [pl.X(ln.v), pl.Y(b.y1), pl.X(ln.v), pl.Y(b.y0)] : [pl.X(b.x0), pl.Y(ln.v), pl.X(b.x1), pl.Y(ln.v)];
}
const lineAt = (pl, ln) => { const d = lineXY(pl, ln); return 'x1="' + d[0] + '" y1="' + d[1] + '" x2="' + d[2] + '" y2="' + d[3] + '"'; };
// cls: '' (blue, the line being studied), 'v' (purple, a second line), 'k' (ink), 'und' (not yet decided), plus 'dash'.
const lineS = (pl, ln, cls) => '<line class="hv-ln' + (cls ? ' ' + cls : '') + '" ' + lineAt(pl, ln) + '/>';
// The equation written beside its line: at the top of a vertical line, at the right-hand end of a horizontal one.
// o: { left, low, below } move it to the other side or the other end.
function hvLab(pl, ln, o) {
  o = o || {};
  const b = pl.box, t = '<tspan class="hv-t' + ln.ax + '">' + ln.ax + '</tspan> = ' + nf(ln.v);
  if (ln.ax === 'x') {
    const left = o.left != null ? o.left : (ln.v < 0 || ln.v > b.x1 - 2);
    return '<text class="hv-eq" x="' + (pl.X(ln.v) + (left ? -6 : 6)) + '" y="' + (o.low ? pl.Y(b.y0) - 6 : pl.Y(b.y1) + 14) + '"' + (left ? ' text-anchor="end"' : '') + '>' + t + '</text>';
  }
  const below = o.below != null ? o.below : ln.v === -1;
  return '<text class="hv-eq" x="' + (o.left ? pl.X(b.x0) + 4 : pl.X(b.x1) - 4) + '" y="' + (pl.Y(ln.v) + (below ? 16 : -6)) + '"' + (o.left ? '' : ' text-anchor="end"') + '>' + t + '</text>';
}
// One side of a line. hi = true is the side with the bigger numbers: right of x = v, above y = v.
function sideBox(pl, ln, hi) {
  const b = pl.box, xa = pl.X(b.x0), xb = pl.X(b.x1), ya = pl.Y(b.y1), yb = pl.Y(b.y0);
  if (ln.ax === 'x') { const m = pl.X(ln.v); return hi ? [m, ya, xb - m, yb - ya] : [xa, ya, m - xa, yb - ya]; }
  const m = pl.Y(ln.v);
  return hi ? [xa, ya, xb - xa, m - ya] : [xa, m, xb - xa, yb - m];
}
const boxS = (d, cls, more) => '<rect class="' + cls + '"' + (more || '') + ' x="' + d[0] + '" y="' + d[1] + '" width="' + d[2] + '" height="' + d[3] + '"/>';
const shadeS = (pl, ln, hi) => boxS(sideBox(pl, ln, hi), 'hv-sh');
// The route to a point: across from the origin, then up or down.
const route = (pl, p) => '<path class="pp-gd" d="M' + pl.X(0) + ' ' + pl.Y(0) + 'H' + pl.X(p[0]) + 'V' + pl.Y(p[1]) + '"/>';
// A still picture of a region: one side of a line shaded, the boundary solid or dashed.
const regionPic = (o, ln, hi, dashed, more) => stillPlane(o, pl => { pl.under(shadeS(pl, ln, hi) + lineS(pl, ln, dashed ? 'dash' : '')); pl.over(hvLab(pl, ln)); if (more) more(pl); });

// Linear or not linear, one choice for each table. items: [{ name, xs, ys, linear, hint }]
function makeSort(host, items, ctx) {
  const pick = items.map(() => null);
  let locked = false;
  const list = h('<div class="lt-sort"></div>');
  const tab = (t, steps) => acrossT({ rows: [[mx('x'), t.xs], [mx('y'), t.ys]], bot: steps ? diffs(t.ys) : null });
  const rows = items.map((t, i) => {
    const row = h('<div class="lt-row"><b>Table ' + t.name + '</b><div class="lt-box">' + tab(t) + '</div><div class="yn" role="group" aria-label="Table ' + t.name + '">' +
      '<button type="button" aria-pressed="false">Linear</button><button type="button" aria-pressed="false">Not linear</button></div></div>');
    const btns = row.querySelectorAll('.yn button');
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k === 0; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    list.append(row);
    return { row, btns };
  });
  const clear = i => { const w = $('.lt-note', rows[i].row); if (w) w.remove(); };
  function paint(i) {
    const r = rows[i];
    r.btns[0].setAttribute('aria-pressed', pick[i] === true);
    r.btns[1].setAttribute('aria-pressed', pick[i] === false);
    r.row.classList.remove('bad', 'good');
    clear(i);
  }
  host.append(list);
  return {
    wrong: () => items.map((t, i) => pick[i] !== t.linear ? i : -1).filter(i => i >= 0),
    hint(i) { clear(i); rows[i].row.classList.add('bad'); rows[i].row.append(h('<p class="lt-note">' + items[i].hint + '</p>')); },
    // Lock the choices and write each table's differences under it.
    lock() {
      locked = true;
      items.forEach((t, i) => { clear(i); rows[i].row.classList.remove('bad'); rows[i].row.classList.add('good'); $('.lt-box', rows[i].row).innerHTML = tab(t, true); rows[i].btns.forEach(b => { b.disabled = true; }); });
    },
    solve() { items.forEach((t, i) => { pick[i] = t.linear; paint(i); }); }
  };
}

// A cost bar: one block for each part of the total. parts: [{ v: text on the block, cap: caption under it, k: 'num' | 'var', wide }]
// Yellow = an amount charged once. Blue = an amount charged for each unit of the variable.
function barHTML(parts, label) {
  return '<div class="rs-bar" role="img" aria-label="' + label + '">' + parts.map(p => '<span class="rs-seg"><span class="rs-blk ' + p.k + (p.wide ? ' wide' : '') + '">' + p.v + '</span><small>' + p.cap + '</small></span>').join('') + '</div>';
}

/* ---------- cards ---------- */
const LT = 'linear-tables-and-graphs', HV = 'horizontal-and-vertical-lines', RS = 'rate-and-start-value', SI = 'slope-and-intercept';
const XY = [mx('x'), mx('y')];
const FULL = { x: [-6, 6], y: [-6, 6] };                        // all four quadrants
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const DIGITS = 'Type a whole number, using digits only.';
const RULE_BOXES = M(YV + ' =') + ' {} ' + M(XV + ' +') + ' {}';
const A_X = [0, 3, 6, 9], A_Y = [5, 11, 17, 23];                // y = 2x + 5, with x in steps of 3
const A_ROWS = [[XY[0], A_X], [XY[1], A_Y]];
const A_STEPS = { rows: A_ROWS, top: ['+3', '+3', '+3'], bot: ['+6', '+6', '+6'], k: [[1, 0]] };
const XM3 = { ax: 'x', v: -3 }, XM2 = { ax: 'x', v: -2 };
const HIRE_BAR = () => barHTML([{ v: '$8', cap: 'booking fee', k: 'num' }].concat([1, 2, 3, 4, 5].map(n => ({ v: '$3', cap: 'hour ' + n, k: 'var' }))),
  'An $8 block for the booking fee, then a $3 block for each of 5 hours');
const HIKE = { x: [0, 6], y: [0, 16], ux: 40, uy: 15, ystep: 3, xl: 't', yl: 'D', fixed: [0, 1, 2, 3, 4, 5].map(t => ({ p: [t, 15 - 3 * t], c: '' })),
  label: 'A straight line going down through (0, 15), (1, 12), (2, 9) and on to (5, 0)' };
const hikePic = (o, more) => stillPlane(Object.assign({}, HIKE, o), pl => { pl.under(lineSeg(pl, HIKE, -3, 15)); if (more) more(pl); });
const SORT = [['A', [2, 5, 10, 17]], ['B', [15, 11, 7, 3]], ['C', [-4, -1, 2, 5]]];
const ON_O = { x: [-3, 6], y: [-4, 7] };                        // room for (2, 5) and (5, 2) beside y = 4x − 3

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Linear relationships',
  sub: 'There are 10 questions, mixed from Linear tables and graphs, Horizontal and vertical lines, Rate and start value, and Slope and intercept. After two tries, the check shows the answer and moves on.'
},

/* 1: rule from a table where x goes up in steps of 3 (target: using the difference in y as the coefficient) */ {
  from: LT,
  prompt: 'This table is linear. Complete its rule.',
  sub: 'Look at both rows before you decide.',
  why: () => whyBox(acrossT(A_STEPS), 14, [
    mx('y') + ' goes up 6 while ' + mx('x') + ' goes up 3. That is ' + mx('6 ÷ 3 = 2') + ' for each 1 in ' + mx('x') + ', so the rule has ' + mx('2x') + ', not ' + mx('6x') + '.',
    'When ' + mx('x = 0') + ', ' + mx('y = 5') + ', so ' + mx('y = 2x + 5') + '. Check a column: ' + mx('2 × 6 + 5 = 17') + '.'
  ]),
  build(stage, ctl, ctx) {
    const tb = tableBox(stage, { rows: A_ROWS });
    const bl = makeBlanks(ctl, RULE_BOXES, ctx, ['The number that multiplies x', 'The number added on']);
    return {
      check() {
        const v = bl.vals(), a = v[0], b = v[1];
        if (a === 2 && b === 5) return true;
        if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return INT; }
        if (a === 6) { bl.mark('bad', [0]); return '6 is the difference between the ' + mx('y') + '-values. How much does ' + mx('x') + ' go up at each step? Test the column ' + mx('x = 3') + ': 6 × 3 is already more than 11.'; }
        if (a === 3) { bl.mark('bad', [0]); return '3 is the step in ' + mx('x') + '. How much does ' + mx('y') + ' go up for each 1 of those 3?'; }
        if (a === 18) { bl.mark('bad', [0]); return 'You multiplied the two steps. ' + mx('y') + ' goes up 6 while ' + mx('x') + ' goes up 3: share the 6 across the 3.'; }
        if (a === 5 && b === 2) { bl.mark('bad'); return 'The two numbers have swapped jobs. Test the column ' + mx('x = 0') + ': your rule gives 2, but the table says 5.'; }
        if (a === 2) { bl.mark('bad', [1]); return 'The first box is right: ' + mx('y') + ' goes up 2 for each 1 in ' + mx('x') + '. Now look at the column ' + mx('x = 0') + ', where ' + mx('2x') + ' is 0.'; }
        if (b === 5) { bl.mark('bad', [0]); return 'The second box is right: it matches the column ' + mx('x = 0') + '. Now test the column ' + mx('x = 3') + ': your rule gives ' + nf(a * 3 + 5) + ', but the table says 11.'; }
        bl.mark('bad');
        return 'Start with the column ' + mx('x = 0') + ': it shows the number added on. Then find how much ' + mx('y') + ' changes for each 1 in ' + mx('x') + '.';
      },
      win: () => mx('y = 2x + 5') + '. The difference is 6, but ' + mx('x') + ' goes up 3 at each step, so 6 ÷ 3 = 2 multiplies ' + mx('x') + '. When ' + mx('x = 0') + ', ' + mx('y = 5') + '.',
      won() { bl.mark('good'); bl.lock(); tb.set(A_STEPS); },
      solve() { bl.set([2, 5]); }
    };
  }
},

/* 2: three points on x = −3 (target: x = −3 drawn as a horizontal line through −3 on the y-axis) */ {
  from: HV,
  prompt: 'Plot three points that lie on the line ' + le('x', -3) + '.',
  sub: 'Any three will do. Tap a crossing to place each point.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [-3, 4], c: '', t: '(−3, 4)', dx: 10, dy: 5 }, { p: [-3, 1], c: '', t: '(−3, 1)', dx: 10, dy: 5 }, { p: [-3, -2], c: '', t: '(−3, −2)', dx: 10, dy: 5 }] }, FULL),
    pl => { pl.under(lineS(pl, XM3)); pl.over(hvLab(pl, XM3)); }), 16, [
    le('x', -3) + ' fixes the ' + mx('x') + '-coordinate: every point on the line is 3 left of the ' + mx('y') + '-axis. The ' + mx('y') + '-coordinate can be anything.',
    'So the line crosses the ' + mx('x') + '-axis at −3 and runs up and down the grid. It is vertical, even though the ' + mx('x') + '-axis itself is horizontal.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ max: 3 }, FULL), n => ctx.touch(n === 3));
    return {
      check() {
        const P = pl.placed(), ok = P.filter(p => p[0] === -3).length;
        if (ok === 3) return true;
        if (P.every(p => p[1] === -3)) return 'Your points line up through −3 on the ' + mx('y') + '-axis, so the coordinate they share is the ' + mx('y') + '-coordinate. Which coordinate does ' + le('x', -3) + ' fix?';
        if (P.every(p => p[0] === 3)) return 'Your points do share an ' + mx('x') + '-coordinate, but they are to the right of the ' + mx('y') + '-axis. Check the sign in ' + le('x', -3) + '.';
        if (P.every(p => p[1] === 3)) return 'Your points line up through 3 on the ' + mx('y') + '-axis, so they share a ' + mx('y') + '-coordinate. The equation is about ' + mx('x') + '. Then check its sign.';
        const bad = P.find(p => p[0] !== -3);
        return (ok ? plural(ok, 'point') + ' of yours ' + (ok === 1 ? 'fits' : 'fit') + '. ' : '') + 'Look at your point ' + spot(bad) + '. What is its ' + mx('x') + '-coordinate, and does that make ' + le('x', -3) + ' true?';
      },
      win: () => 'Every point on ' + le('x', -3) + ' has ' + mx('x') + '-coordinate −3, so the points sit on a vertical line that crosses the ' + mx('x') + '-axis at −3.',
      won() { pl.lock(); pl.under(lineS(pl, XM3)); pl.over(hvLab(pl, XM3)); },
      solve() { pl.set([[-3, 4], [-3, 1], [-3, -2]]); }
    };
  }
},

/* 3: a fee charged once and a rate charged for each hour (target: swapping the rate and the starting value) */ {
  from: RS,
  prompt: 'A bike hire shop charges an $8 booking fee, then $3 for each hour. What does it cost to hire a bike for 5 hours?',
  why: () => whyBox(HIRE_BAR(), 24, [
    'The booking fee is charged once: $8. Each hour adds $3, so 5 hours add ' + mx('5 × 3 = 15') + ' dollars.',
    mx('8 + 15 = 23') + '. The 8 is the starting value and the 3 is the rate, so the rule is ' + mx('C = 3h + 8') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Hiring a bike for 5 hours costs $', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 23) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 43) return '43 is 8 × 5 + 3: that charges $8 for every hour. The $8 booking fee is paid once. Which amount is paid for each hour?';
        if (v === 55) return '55 is (8 + 3) × 5: that pays the booking fee five times. It is charged once, at the start.';
        if (v === 15) return '$15 is 5 × 3, the five hours alone. The booking fee is charged as well.';
        if (v === 40) return '40 is 8 × 5. The booking fee is charged once, not for each hour. Each hour costs $3.';
        if (v === 16) return '16 is 8 + 3 + 5. Each of the 5 hours costs $3, so multiply before you add the booking fee.';
        if (v === 11) return '$11 covers the booking fee and 1 hour. This hire is for 5 hours.';
        if (v === 20) return '$20 covers the booking fee and 4 hours. This hire is for 5 hours.';
        return 'Start with the $8 booking fee. Then add $3 for each of the 5 hours.';
      },
      win: () => '$23: the $8 booking fee, plus 5 lots of $3. 8 + 15 = 23.',
      won() { ans.mark('good'); ans.lock(); stage.hidden = false; stage.append(h(HIRE_BAR())); },
      solve() { ans.set(23); }
    };
  }
},

/* 4: read the gradient and the y-intercept from a graph */ {
  from: SI,
  prompt: 'Write the rule for this line.',
  why: () => whyBox(graph({ fixed: [{ p: [0, 4], c: 'ok', t: '(0, 4)', dx: 10, dy: -6 }] }, [[-3, 4]], pl => pl.under(step(pl, [2, -2], -3))), 15, [
    'The line crosses the ' + mx('y') + '-axis at ' + pt([0, 4]) + ', so the number added on is 4.',
    'For each 1 across, the line falls 3, so the gradient is −3 and the rule is ' + lin(-3, 4) + '. Check ' + M(XV + ' = 1') + ': ' + mx('−3 × 1 + 4 = 1') + '.'
  ]),
  build(stage, ctl, ctx) {
    const H = 'min(18rem,40vh)';
    const pic = h('<div class="si-pic">' + graph({ h: H }, [[-3, 4]]) + '</div>');
    stage.append(pic);
    const bl = makeBlanks(ctl, RULE_BOXES, ctx, ['The gradient', 'The y-intercept']);
    return {
      check() {
        const v = bl.vals(), m = v[0], c = v[1];
        if (m === -3 && c === 4) return true;
        if (isNaN(m) || isNaN(c)) { bl.mark('bad'); return INT; }
        if (m === 4 && c === -3) { bl.mark('bad'); return 'The two numbers have swapped jobs. Which one is the height where the line crosses the ' + mx('y') + '-axis?'; }
        if (m === 3 && c === 4) { bl.mark('bad', [0]); return 'The second box is right. Now follow the line 1 step to the right. Does it go up or down?'; }
        if (m === -3 && c === 1) { bl.mark('bad', [1]); return 'The first box is right. 1 is the height of the line when ' + M(XV + ' = 1') + '. The second box is the height when ' + M(XV + ' = 0') + '.'; }
        if (m === -3) { bl.mark('bad', [1]); return 'The first box is right: the line falls 3 for each 1 across. Now find the point where the line crosses the ' + mx('y') + '-axis. How high is it?'; }
        if (c === 4) { bl.mark('bad', [0]); return 'The second box is right. Start at the point where the line crosses the ' + mx('y') + '-axis and go 1 to the right. How far do you move, and which way, to get back onto the line?'; }
        bl.mark('bad');
        return 'Start where the line crosses the ' + mx('y') + '-axis: that height is the number added on. Then go 1 to the right and see how far the line rises or falls.';
      },
      win: () => lin(-3, 4) + '. The line crosses the ' + mx('y') + '-axis at 4, and it falls 3 for each 1 across, so the gradient is −3.',
      won() {
        bl.mark('good'); bl.lock();
        pic.innerHTML = graph({ h: H, fixed: [{ p: [0, 4], c: 'ok', t: '(0, 4)', dx: 10, dy: -6 }] }, [[-3, 4]], pl => pl.under(step(pl, [2, -2], -3)));
      },
      solve() { bl.set([-3, 4]); }
    };
  }
},

/* 5: linear or not, from the differences */ {
  from: LT,
  prompt: 'Which of these tables are linear?',
  sub: 'Choose Linear or Not linear for each table.',
  why: () => whyBox('<div class="lt-stack">' + SORT.map(t =>
      '<figure><b>Table ' + t[0] + '</b>' + acrossT({ rows: [[XY[0], [1, 2, 3, 4]], [XY[1], t[1]]], bot: diffs(t[1]) }) + '</figure>').join('') + '</div>', 15, [
    'Table B: ' + mx('11 − 15 = −4') + ', ' + mx('7 − 11 = −4') + ' and ' + mx('3 − 7 = −4') + '. Table C: the difference is +3 every time. A constant difference makes a table linear, going down or going up.',
    'Table A goes up by 3, then 5, then 7. It follows a pattern, but the difference changes, so its points would bend away from a straight line.'
  ]),
  build(stage, ctl, ctx) {
    const st = makeSort(stage, [
      { name: 'A', xs: [1, 2, 3, 4], ys: SORT[0][1], linear: false,
        hint: 'These go up every time. Now find each difference: 5 − 2, 10 − 5 and 17 − 10. Are they all the same?' },
      { name: 'B', xs: [1, 2, 3, 4], ys: SORT[1][1], linear: true,
        hint: 'A table can go down and still have a constant difference. Work out 11 − 15, 7 − 11 and 3 − 7.' },
      { name: 'C', xs: [1, 2, 3, 4], ys: SORT[2][1], linear: true,
        hint: 'Starting below zero does not change the test. Work out −1 − (−4), 2 − (−1) and 5 − 2.' }
    ], ctx);
    const NAME = ['A', 'B', 'C'];
    return {
      check() {
        const wrong = st.wrong();
        if (!wrong.length) return true;
        wrong.forEach(st.hint);
        return wrong.length === 1 ? 'Look again at table ' + NAME[wrong[0]] + '. The note under it gives a hint.'
                                  : 'Look again at tables ' + andList(wrong.map(i => NAME[i])) + '. The notes under them give hints.';
      },
      win: () => 'Tables B and C are linear: B changes by −4 at every step and C by +3. Table A goes up by 3, 5, then 7, so its difference is not constant.',
      won() { st.lock(); },
      solve() { st.solve(); }
    };
  }
},

/* 6: the rule for a graph that goes down (target: the starting value and the rate swapped) */ {
  from: RS,
  prompt: 'A hiker walks back to camp. The graph shows the distance ' + mx('D') + ' km still to go after ' + mx('t') + ' hours. Which rule matches it?',
  why: () => whyBox(hikePic({ fixed: HIKE.fixed.map((f, i) => i ? f : { p: f.p, c: 'ok', t: '(0, 15)', dx: 10, dy: 3 }) }, pl => pl.under(step(pl, [2, 9], -3))), 13, [
    'The line starts at 15 on the vertical axis: the hiker is 15 km from camp. For each hour across it drops 3, so ' + mx('3t') + ' is taken away.',
    mx('D = 15 − 3t') + '. Check ' + mx('t = 5') + ': ' + mx('15 − 15 = 0') + ', where the hiker reaches camp.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="si-pic">' + hikePic({ h: 'min(14rem,32vh)' }) + '</div>'));
    const ch = makeChoices(ctl, [mx('D = 15t − 3'), mx('D = 15 − 3t'), mx('D = 15 + 3t'), mx('D = 5 − 3t')], ctx);
    const fb = [
      'It fits ' + mx('t = 1') + ': 15 × 1 − 3 = 12. Now test ' + mx('t = 0') + ': it gives −3, but the hiker starts well above 0. The starting value stands alone. The rate goes with ' + mx('t') + '.',
      '',
      'Test ' + mx('t = 1') + ': 15 + 3 = 18, but the graph shows 12. Is the line going up or down?',
      'Test ' + mx('t = 0') + ': it gives 5, but look at where the line meets the vertical axis. The 5 is where the line meets the other axis.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => mx('D = 15 − 3t') + '. The starting value is 15 km. The rate is 3 km less each hour, so ' + mx('3t') + ' is taken away. The hiker reaches camp at ' + mx('t = 5') + '.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 7: the inequality for a shaded region with a solid boundary */ {
  from: HV,
  prompt: 'Which inequality describes the shaded region?',
  why: () => whyBox(regionPic(Object.assign({ fixed: [{ p: [2, 3], c: 'ok', t: '(2, 3)' }, { p: [-2, -4], c: '', t: '(−2, −4)', dx: -10, dy: 5 }] }, FULL), XM2, true, false), 16, [
    'The boundary is vertical and crosses the ' + mx('x') + '-axis at −2, so it is the line ' + le('x', -2) + '. Shaded points such as ' + pt([2, 3]) + ' have ' + mx('x') + '-coordinates greater than −2.',
    'The line is solid, so points on it, such as ' + pt([-2, -4]) + ', are included. That makes it ' + mx('x ≥ −2') + ', not ' + mx('x > −2') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(18rem,38vh)' }, FULL));
    pl.under(shadeS(pl, XM2, true) + lineS(pl, XM2));
    const ch = makeChoices(ctl, [mx('x > −2'), mx('y ≥ −2'), mx('x ≤ −2'), mx('x ≥ −2')], ctx);
    ctl.lastElementChild.classList.add('hv-four');
    const why = [
      'The letter and the side are right. Now look at how the boundary is drawn. Are points on the line part of the region?',
      mx('y ≥ −2') + ' is everything on or above a horizontal line. This boundary runs up and down the grid. Which coordinate stays the same all the way along it?',
      'Test a shaded point, like the origin. Its ' + mx('x') + '-coordinate is 0. Is 0 less than −2?',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 3) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('x ≥ −2') + '. The boundary is the vertical line ' + le('x', -2) + ', the shading is to its right, and the solid line includes the points where ' + mx('x') + ' is exactly −2.',
      won() { ch.mark(3, 'good'); ch.lock(); pl.over(hvLab(pl, XM2)); },
      solve() { ch.set([3]); }
    };
  }
},

/* 8: steepness comes from the gradient (target: a bigger number added on makes a line steeper) */ {
  from: SI,
  prompt: 'Which of these lines is the steepest?',
  sub: 'No graph this time. Decide from the rules.',
  why: () => whyBox(graph({}, [[4, -5], [1, 5, 'v']], pl => pl.under(step(pl, [1, -1], 4) + step(pl, [-4, 1], 1) + lineLab(pl, 0.6, -4.6, linText(4, -5)) + lineLab(pl, -2.6, 3.7, linText(1, 5), 'v', true))), 15, [
    lin(4, -5) + ' has gradient 4: it climbs 4 for each 1 across. That is more than the gradients 3, 2 and 1 of the other lines.',
    'The 5 in ' + lin(1, 5) + ' is a ' + mx('y') + '-intercept. It makes the purple line start higher, at ' + pt([0, 5]) + ', but it does not tilt it.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [lin(2, 3), lin(1, 5), lin(4, -5), lin(3, 1)], ctx);
    ctl.lastElementChild.classList.add('hv-four');
    const why = [
      'This line climbs 2 for each 1 across. Look at what multiplies ' + mx('x') + ' in the other rules. Does any line climb more?',
      '5 is the biggest number added on, but it sets where the line crosses the ' + mx('y') + '-axis, not how steep it is. Which number in each rule is the gradient? (' + mx('x') + ' on its own means ' + M('1' + XV) + '.)',
      '',
      'Comparing gradients is the right idea: this line climbs 3 for each 1 across. Check every rule. Does any line climb more?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => lin(4, -5) + ' climbs 4 for each 1 across, more than any of the others. The number added on moves a line up or down the ' + mx('y') + '-axis, but higher is not steeper.',
      won() {
        ch.mark(2, 'good'); ch.lock();
        stage.hidden = false;
        stage.append(h('<div class="si-pic">' + graph({ h: 'min(15rem,33vh)' }, [[4, -5], [1, 5, 'v']], pl => pl.under(lineLab(pl, 0.6, -4.6, linText(4, -5)) + lineLab(pl, -2.6, 3.7, linText(1, 5), 'v', true))) + '</div>'));
      },
      solve() { ch.set([2]); }
    };
  }
},

/* 9: a point is on a line when its coordinates fit the rule */ {
  from: LT,
  prompt: 'Which of these points is on the line ' + mx('y = 4x − 3') + '?',
  sub: 'The first coordinate is ' + mx('x') + '. The second is ' + mx('y') + '.',
  why: () => whyBox(graph(Object.assign({ plain: false, fixed: [{ p: [2, 5], c: 'ok', t: '(2, 5)', dx: -10, dy: -4 }, { p: [5, 2], c: '', t: '(5, 2)', dx: -10, dy: -9 }] }, ON_O), [[4, -3]]), 13, [
    'Put ' + mx('x = 2') + ' into the rule: ' + mx('4 × 2 − 3 = 5') + '. That matches the ' + mx('y') + '-coordinate, so ' + pt([2, 5]) + ' is on the line.',
    pt([5, 2]) + ' has the same numbers the other way round. When ' + mx('x = 5') + ' the rule gives ' + mx('4 × 5 − 3 = 17') + ', not 2.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [pt([5, 2]), pt([1, 7]), pt([3, 0]), pt([2, 5])], ctx);
    ctl.lastElementChild.classList.add('hv-four');
    const why = [
      'The first coordinate is ' + mx('x') + ', so this point has ' + mx('x = 5') + '. Is 4 × 5 − 3 equal to 2?',
      'When ' + mx('x = 1') + ', 4 × 1 is 4. Does the rule then add 3 or subtract 3?',
      'This point has ' + mx('x = 3') + ' and ' + mx('y = 0') + '. Work out 4 × 3 − 3. Is it 0? The 3 in the rule is subtracted. It is not a value of ' + mx('x') + '.',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 3) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => pt([2, 5]) + '. When ' + mx('x = 2') + ' the rule gives 4 × 2 − 3 = 5, which matches the ' + mx('y') + '-coordinate. A point is on the line when its coordinates fit the rule.',
      won() { ch.mark(3, 'good'); ch.lock(); },
      solve() { ch.set([3]); }
    };
  }
},

/* 10: from a rule to its graph */ {
  from: SI,
  prompt: 'Plot two points that lie on the line ' + lin(2, -3) + '.',
  sub: 'Any two will do. Tap a crossing to place each point.',
  why: () => whyBox(graph({ fixed: [{ p: [0, -3], c: 'ok', t: '(0, −3)', dx: -10, dy: 5 }, { p: [2, 1], c: '', t: '(2, 1)', dx: -10, dy: -6 }] }, [[2, -3]], pl => pl.under(step(pl, [0, -3], 2))), 15, [
    'When ' + M(XV + ' = 0') + ', ' + M(YV + ' = 2 × 0 − 3 = −3') + ', so the line crosses the ' + mx('y') + '-axis at ' + pt([0, -3]) + '.',
    'The gradient is 2, so each 1 across climbs 2: ' + pt([1, -1]) + ', then ' + pt([2, 1]) + '. Check: ' + mx('2 × 2 − 3 = 1') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ plain: true, max: 2, label: 'Coordinate grid' }, FULL), n => ctx.touch(n === 2));
    const on = p => p[1] === 2 * p[0] - 3;
    return {
      check() {
        const P = pl.placed(), bad = P.find(p => !on(p));
        if (P.length === 2 && !bad) return true;
        const x = bad[0], y = bad[1];
        const me = (P.some(on) ? 'One of your points is on the line. ' : '') + 'Your point ' + spot(bad);
        if (x === -3 && y === 0) return me + ' is on the ' + mx('x') + '-axis. The −3 in the rule is the value of ' + mx('y') + ' when ' + M(XV + ' = 0') + '. Which axis is that on?';
        if (y === 2 * x + 3) return me + ' fits a rule that adds 3 after doubling. This rule subtracts 3.';
        if (y === 2 * x) return me + ' has a ' + mx('y') + '-coordinate that is double its ' + mx('x') + '-coordinate. The rule has one more step after doubling.';
        if (y === -3 * x + 2) return me + ' fits a rule where the two numbers have swapped jobs. In ' + lin(2, -3) + ', which number multiplies ' + mx('x') + '?';
        if (y === -2 * x - 3) return me + ' is on a line that falls as you go to the right. In this rule ' + mx('x') + ' is multiplied by positive 2. Which way does that tilt the line?';
        if (x === 2 * y - 3) return me + ' has its coordinates the other way round. ' + mx('x') + ' goes across or left, and ' + mx('y') + ' goes up or down.';
        return me + ' does not fit the rule. Double its ' + mx('x') + '-coordinate, then subtract 3. Does that give its ' + mx('y') + '-coordinate?';
      },
      win: () => 'Every point on ' + lin(2, -3) + ' fits the rule. The line crosses the ' + mx('y') + '-axis at −3 and climbs 2 for each 1 across.',
      won() { pl.lock(); pl.under(lineSeg(pl, FULL, 2, -3)); pl.over(lineLab(pl, 3.3, 2.6, linText(2, -3))); },
      solve() { pl.set([[0, -3], [2, 1]]); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
