/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "y = x + 2" -> maths markup. Single lower-case letters become variables; y gets its own colour.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^[a-z]$/.test(t) ? '<i class="v' + (t === 'y' ? ' y' : '') + '">' + t + '</i>' : t).join(' ') + '</span>';
}
// Formulas: every letter is italic. Lower-case letters are blue variables, the letter named in two is the purple
// second variable, and any capital is the formula's subject in plain ink.
function fx(s, two) {
  return '<span class="m">' + String(s).replace(/[A-Za-z]/g, c => '<i class="' + (c === two ? 'v2' : /[A-Z]/.test(c) ? 'o' : 'v') + '">' + c + '</i>') + '</span>';
}
const FV = s => fx(s, 'w');          // boxes: l and h blue, w purple, V in plain ink
const FC = s => fx(s);               // cost: h blue, C in plain ink
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

/* ---------- components ---------- */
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

// A sentence with one or more whole-number boxes. parts: a string is text, null is a box.
function makeAnswer(host, parts, ctx) {
  if (typeof parts === 'string') parts = [parts, null];
  let n = 0;
  const row = h('<div class="answer">' + parts.map((p, k) => p == null
    ? '<input id="ans' + (n++) + '" type="text" inputmode="numeric" autocomplete="off" maxlength="5">'
    : parts[k + 1] === null ? '<label for="ans' + n + '">' + p + '</label>' : '<span>' + p + '</span>').join('') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inps.forEach(x => x.classList.remove('bad', 'good')); ctx.touch(inps.every(x => x.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = inp => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; };
  return {
    value: () => num(inps[0]),
    mark: (c, i) => (i == null ? inps : [inps[i]]).forEach(x => x.classList.add(c)),
    set: v => [].concat(v).forEach((x, i) => { inps[i].value = x; }),
    lock: () => inps.forEach(x => { x.disabled = true; })
  };
}

/* ---------- plotting points: the Cartesian plane ---------- */
// A table of values laid across the page.
const rowTable = (xs, ys) => '<table class="tov across"><tr><th>Input</th>' + xs.map(v => '<td>' + v + '</td>').join('') +
  '</tr><tr><th>Output</th>' + ys.map(v => '<td>' + nf(v) + '</td>').join('') + '</tr></table>';

// The Cartesian plane, in any or all of the four quadrants. Points snap to gridline crossings.
// Tap a crossing to place a point, drag a point to move it, tap a point to take it off (when there is more than one).
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
// The student's coordinates are never printed while they work: reading them off would give the answer away.
// o: { x: [min, max], y: [min, max], ux, uy (drawing units per step), xstep, ystep (label every n),
//      fixed: [{ p, c: point class, t: label }], max: most points, h: CSS height when the card needs a smaller picture,
//      still: true (a picture only) }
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
  bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';
  bg += '<text class="pp-v pp-vx" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">x</text><text class="pp-v pp-vy" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">y</text>';
  const vw = L + W + R, vh = T + H + B;
  const svg = h('<svg class="pp-grid' + (locked ? ' locked' : '') + '" viewBox="0 0 ' + vw + ' ' + vh + '" style="--pp-ar:' + (vw / vh).toFixed(4) + (o.h ? ';--pp-h:' + o.h : '') + '" role="img"' + (o.still ? '' : ' tabindex="0"') + '>' +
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
    if (!n) return 'Tap a crossing to place ' + (max === 1 ? 'the point' : 'a point');
    if (max === 1) return 'Drag the point, or tap another crossing, to move it';
    return n + ' of ' + max + ' placed' + (n === max ? '. Drag a point to move it, or tap it to take it off' : '');
  }
  function draw() {
    layer.innerHTML = fixed.map(f => circle(f.p, f.c == null ? 'fx' : f.c, 6) + (f.t ? lab(f.p, f.t, '', f.dx, f.dy) : '')).join('') +
      pts.map(p => p ? circle(p, '', 7) : '').join('') +
      (cur && !locked ? '<circle class="pp-cur" r="11" cx="' + X(cur[0]) + '" cy="' + Y(cur[1]) + '"/>' : '');
    if (!locked) read.textContent = status();
    const n = fixed.length + placed().length;
    svg.setAttribute('aria-label', 'Coordinate grid with ' + plural(n, 'point') + (locked ? (n ? ': ' + fixed.map(f => f.p).concat(placed()).map(fmt).join(', ') : '') : '. Arrow keys move a marker. Enter places or removes a point.'));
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
    svg, X, Y, fixed, lab,
    pts: () => pts.map(p => p ? p.slice() : null),
    placed: () => placed().map(p => p.slice()),
    set(a) { pts = Array(max).fill(null); a.forEach((p, i) => { pts[i] = p.slice(); }); msg = ''; draw(); },
    lock() { locked = true; cur = null; svg.classList.add('locked'); read.textContent = ''; draw(); },
    redraw: draw,
    under(s) { underG.insertAdjacentHTML('beforeend', s); },
    over(s) { overG.insertAdjacentHTML('beforeend', s); }
  };
}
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
const seg = (pl, a, b) => '<line class="pp-ln" x1="' + pl.X(a[0]) + '" y1="' + pl.Y(a[1]) + '" x2="' + pl.X(b[0]) + '" y2="' + pl.Y(b[1]) + '"/>';
// A still picture of a plane. draw(pl) may add to it with pl.under() and pl.over().
function stillPlane(o, draw) {
  const d = document.createElement('div');
  const pl = makePlane(d, Object.assign({ still: true }, o));
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}

// Feedback for a point p plotted where t was wanted. Never names the answer.
function diag(p, t) {
  const me = 'Your point', sx = p[0] < 0 ? ' left' : ' across', sy = p[1] < 0 ? ' down' : ' up';
  const where = me + ' is ' + Math.abs(p[0]) + sx + ' and ' + Math.abs(p[1]) + sy + '.';
  if (p[0] === t[1] && p[1] === t[0]) return where + ' That is the two numbers in the other order. In ' + pt(t) + ', which number says how far to go left or right?';
  if (p[0] === -t[0] && p[1] === -t[1] && t[0] && t[1]) return where + ' Check both signs: a negative first number goes left of the vertical axis, and a negative second number goes below the horizontal axis.';
  if (p[0] === -t[0] && p[1] === t[1]) return me + ' is the right distance from each axis, but on the wrong side of the vertical axis. Look at the sign of the first number in ' + pt(t) + '.';
  if (p[1] === -t[1] && p[0] === t[0]) return me + ' is the right distance from each axis, but on the wrong side of the horizontal axis. Look at the sign of the second number in ' + pt(t) + '.';
  if (Math.abs(p[0]) === Math.abs(t[1]) && Math.abs(p[1]) === Math.abs(t[0])) return where + ' The first number in ' + pt(t) + ' is the one that goes across (or left). Then check each sign.';
  if (Math.abs(t[0]) - Math.abs(p[0]) === 1 && Math.abs(t[1]) - Math.abs(p[1]) === 1) return where + ' Both counts are one short. The axis you start on is 0, so the first gridline you reach is 1.';
  if (p[0] === t[0]) return me + ' is the right distance ' + (t[0] < 0 ? 'to the left' : 'across') + '. Now count the gridlines ' + (t[1] < 0 ? 'down' : 'up') + ' again, starting from 0 on the axis.';
  if (p[1] === t[1]) return me + ' is at the right height. Now check the first number in ' + pt(t) + (t[0] < 0 ? ': how far is that, and on which side of the vertical axis?' : ': count the gridlines across again, starting from 0 on the axis.');
  return where + ' Start at the origin. The first number in ' + pt(t) + ' says how far across, the second how far up or down.';
}

/* ---------- stories from graphs: the line graph ---------- */
// Line graph with labelled axes. Values are in real units and every data point sits on a gridline crossing.
// o: { x: { max, step, every, unit, title }, y: { max, step, every, title }, lines: [{ pts: [[x, y], ...] }], tap: bool, small: bool }
// The line being studied is blue. With tap: true, each section of the line (the piece between two neighbouring
// points) can be chosen by tapping it, or with Tab and Enter.
const GL = 46, GT = 28, GW = 360, GH = 180, GB = GT + GH, GVW = GL + GW + 22, GVH = GB + 42;
function gScale(o) {
  return { X: v => GL + v / o.x.max * GW, Y: v => GB - v / o.y.max * GH };
}
function makeGraph(host, o, onPick) {
  const { X, Y } = gScale(o);
  const nx = Math.round(o.x.max / o.x.step), ny = Math.round(o.y.max / o.y.step);
  const ex = o.x.every || 1, ey = o.y.every || 1;
  const main = o.lines[0].pts;
  const span = i => main[i][0] + ' to ' + main[i + 1][0] + (o.x.unit ? ' ' + o.x.unit : '');
  let s = '<rect class="sg-bg" x="' + GL + '" y="' + GT + '" width="' + GW + '" height="' + GH + '"/>';
  for (let k = 0; k <= nx; k++) {
    const v = k * o.x.step;
    if (k) s += '<line class="sg-l" x1="' + X(v) + '" y1="' + GT + '" x2="' + X(v) + '" y2="' + GB + '"/>';
    if (k % ex === 0) s += '<text class="sg-n" x="' + X(v) + '" y="' + (GB + 17) + '" text-anchor="middle">' + v + '</text>';
  }
  for (let k = 0; k <= ny; k++) {
    const v = k * o.y.step;
    if (k) s += '<line class="sg-l" x1="' + GL + '" y1="' + Y(v) + '" x2="' + (GL + GW) + '" y2="' + Y(v) + '"/>';
    if (k % ey === 0) s += '<text class="sg-n" x="' + (GL - 7) + '" y="' + (Y(v) + 4.5) + '" text-anchor="end">' + v + '</text>';
  }
  s += '<path class="sg-ax" d="M' + GL + ' ' + (GT - 6) + 'V' + GB + 'H' + (GL + GW + 6) + '"/>' +
    '<text class="sg-t" x="4" y="' + (GT - 13) + '">' + o.y.title + '</text>' +
    '<text class="sg-t" x="' + (GL + GW / 2) + '" y="' + (GB + 36) + '" text-anchor="middle">' + o.x.title + '</text>';
  for (let i = 0; i < main.length - 1; i++) {
    const xy = 'x1="' + X(main[i][0]) + '" y1="' + Y(main[i][1]) + '" x2="' + X(main[i + 1][0]) + '" y2="' + Y(main[i + 1][1]) + '"';
    s += '<g class="sg-sec" data-i="' + i + '"><line class="sg-halo" ' + xy + '/><line class="sg-hit" ' + xy + '/></g>';
  }
  o.lines.forEach(ln => {
    s += '<polyline class="sg-line" points="' + ln.pts.map(p => X(p[0]) + ',' + Y(p[1])).join(' ') + '"/>' +
      ln.pts.map(p => '<circle class="sg-dot" r="4" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '"/>').join('');
  });
  const alt = 'Line graph of ' + o.y.title + ' against ' + o.x.title + '. ' + o.lines.map(ln => ln.pts.map(p => p[0] + ', ' + p[1]).join('; ')).join('. ');
  const wrap = h('<div class="sg-wrap"><svg class="sg' + (o.small ? ' s' : '') + '" viewBox="0 0 ' + GVW + ' ' + GVH + '" role="' + (o.tap ? 'group' : 'img') + '" aria-label="' + alt.replace(/"/g, '') + '">' + s + '<g class="sg-top"></g></svg></div>');
  const svg = $('svg', wrap), top = $('.sg-top', wrap), secs = [...wrap.querySelectorAll('.sg-sec')];
  let sel = null, locked = !o.tap, read = null;
  if (o.tap) {
    read = h('<div class="readout sg-read"></div>');
    wrap.append(read);
    secs.forEach((g, i) => { g.classList.add('tap'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-pressed', 'false'); g.setAttribute('aria-label', 'Section from ' + span(i)); });
    svg.addEventListener('click', e => { const g = e.target.closest('.sg-sec'); if (g) pick(+g.getAttribute('data-i')); });
    svg.addEventListener('keydown', e => {
      const g = e.target.closest('.sg-sec');
      if (!g || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); e.stopPropagation();          // Enter chooses the section; it must not also press Check
      pick(+g.getAttribute('data-i'));
    });
  }
  function paint() {
    secs.forEach((g, i) => { g.classList.remove('bad', 'good'); g.classList.toggle('on', i === sel); if (o.tap) g.setAttribute('aria-pressed', i === sel); });
    if (read) read.innerHTML = sel == null ? 'Tap a section of the line' : 'Your section: <b>' + span(sel) + '</b>';
  }
  function pick(i) { if (locked) return; sel = i; paint(); if (onPick) onPick(i); }
  paint();
  host.append(wrap);
  return {
    sel: () => sel,
    set(i) { sel = i; paint(); },
    mark(i, c) { secs[i].classList.add(c); },
    // Highlight a section whether or not the graph can be tapped.
    hi(i, c) { secs[i].classList.remove('on', 'bad', 'good'); secs[i].classList.add(c); },
    lock() { locked = true; if (read) read.hidden = true; secs.forEach(g => { g.classList.remove('tap'); g.removeAttribute('tabindex'); }); },
    // Draw extra SVG (guides, value labels) on top of the graph.
    add(str) { top.insertAdjacentHTML('beforeend', str); }
  };
}
// Extras drawn on a graph. All take the graph's options and positions in the graph's own units.
// Dashed line straight down from a point to the bottom axis.
function gDrop(o, x, y) { const { X, Y } = gScale(o); return '<path class="sg-gd" d="M' + X(x) + ' ' + Y(y) + 'V' + GB + '"/>'; }
// A label beside the point (x, y), moved dx, dy SVG units. a: start, middle or end. k: true for a value read off the graph.
function gTag(o, x, y, text, dx, dy, a, k) {
  const { X, Y } = gScale(o), tx = X(x) + dx, ty = Y(y) + dy, w = text.length * 7.4 + 12;
  const rx = a === 'start' ? tx - 6 : a === 'end' ? tx - w + 6 : tx - w / 2;
  return '<g class="sg-tag' + (k ? ' k' : '') + '"><rect x="' + rx + '" y="' + (ty - 14.5) + '" width="' + w + '" height="20" rx="6"/><text x="' + tx + '" y="' + ty + '" text-anchor="' + a + '">' + text + '</text></g>';
}
// The graph as a still picture. extra: SVG drawn on top. hi: sections to tint green.
function stillGraph(o, extra, hi) {
  const d = document.createElement('div');
  const g = makeGraph(d, Object.assign({}, o, { tap: false, small: false }));
  (hi || []).forEach(i => g.hi(i, 'good'));
  if (extra) g.add(extra);
  return $('svg', d).outerHTML;
}

/* ---------- formulas that vary: the box of unit cubes, and tables ---------- */
// A box of unit cubes, l along the front, w going back, h up. The number sits beside each edge with its letter.
// o.base = [l, w, h]: cubes outside that starting box are drawn pale (they are new).
// o.frame = [l, w, h]: leave room for a box that big, so the picture does not jump when the box grows.
function boxSVG(l, w, hh, o) {
  o = o || {};
  const U = o.U || 20, DX = U * 0.5, DY = U * 0.36, lab = o.lab !== false, F = o.frame || [l, w, hh], b = o.base;
  const mL = lab ? 50 : 3, mR = lab ? 54 : 3, mB = lab ? 23 : 3, mT = 4;
  const x0 = mL, y0 = mT + F[2] * U + F[1] * DY, W = mL + F[0] * U + F[1] * DX + mR, H = y0 + mB;
  const P = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  let g = '';
  const cell = (cls, isNew, pts) => { g += '<polygon class="fv-c ' + cls + (isNew ? ' new' : '') + '" points="' + P(pts) + '"/>'; };
  for (let i = 0; i < l; i++) for (let k = 0; k < hh; k++)
    cell('f', b && !(i < b[0] && k < b[2]), [[x0 + i * U, y0 - k * U], [x0 + (i + 1) * U, y0 - k * U], [x0 + (i + 1) * U, y0 - (k + 1) * U], [x0 + i * U, y0 - (k + 1) * U]]);
  const tp = (i, j) => [x0 + i * U + j * DX, y0 - hh * U - j * DY];
  for (let i = 0; i < l; i++) for (let j = 0; j < w; j++)
    cell('t', b && !(i < b[0] && j < b[1] && hh <= b[2]), [tp(i, j), tp(i + 1, j), tp(i + 1, j + 1), tp(i, j + 1)]);
  const rp = (j, k) => [x0 + l * U + j * DX, y0 - k * U - j * DY];
  for (let j = 0; j < w; j++) for (let k = 0; k < hh; k++)
    cell('r', b && !(l <= b[0] && j < b[1] && k < b[2]), [rp(j, k), rp(j + 1, k), rp(j + 1, k + 1), rp(j, k + 1)]);
  if (lab) {
    g += '<line class="fv-el" x1="' + x0 + '" y1="' + y0 + '" x2="' + (x0 + l * U) + '" y2="' + y0 + '"/>' +
      '<line class="fv-el" x1="' + x0 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + (y0 - hh * U) + '"/>' +
      '<line class="fv-ew" x1="' + (x0 + l * U) + '" y1="' + y0 + '" x2="' + (x0 + l * U + w * DX) + '" y2="' + (y0 - w * DY) + '"/>' +
      '<text class="fv-bt" x="' + (x0 + l * U / 2) + '" y="' + (y0 + 18) + '" text-anchor="middle"><tspan class="v">l</tspan> = ' + l + '</text>' +
      '<text class="fv-bt" x="' + (x0 - 8) + '" y="' + (y0 - hh * U / 2 + 5) + '" text-anchor="end"><tspan class="v">h</tspan> = ' + hh + '</text>' +
      '<text class="fv-bt" x="' + (x0 + l * U + w * DX / 2 + 9) + '" y="' + (y0 - w * DY / 2 + 14) + '"><tspan class="v2">w</tspan> = ' + w + '</text>';
  }
  return '<svg class="' + (o.cls || 'fv-still') + '" viewBox="0 0 ' + W.toFixed(1) + ' ' + H.toFixed(1) + '"' + (o.cls ? '' : ' style="width:' + (W / 14).toFixed(2) + 'rem"') +
    ' role="img" aria-label="Box ' + l + ' long, ' + w + ' wide and ' + hh + ' high, made of ' + plural(l * w * hh, 'unit cube') + '">' + g + '</svg>';
}
// A still box with one line under it.
const boxFig = (l, w, hh, cap, o) => '<figure class="fv-fig">' + boxSVG(l, w, hh, o) + '<figcaption>' + cap + '</figcaption></figure>';

// The live box: the picture, and under it the formula with the three values in place and the cube count.
function makeBox(host, dims, frame) {
  const fig = h('<div class="fv-boxw"></div>'), live = h('<div class="live"></div>');
  host.append(fig, live);
  let cur = dims.slice(), base = null, note = '';
  function draw() {
    fig.innerHTML = boxSVG(cur[0], cur[1], cur[2], { frame, base, cls: 'fv-box' });
    live.innerHTML = '<span class="m"><i class="o">V</i> = ' + cur.join(' × ') + ' = ' + cur[0] * cur[1] * cur[2] + '</span> unit cubes' + (note ? '<small>' + note + '</small>' : '');
  }
  draw();
  return {
    // Grow the box to d. Cubes outside the starting box b are drawn pale.
    grow(b, d, n) { base = b; note = n || ''; cur = d.slice(); draw(); }
  };
}

// A small table: a corner label, the top row, then rows of { lab, cells, cls }.
const QM = '<span class="fv-q">?</span>';
function tbl(corner, heads, rows) {
  return '<table class="fv-tb"><tr><th>' + corner + '</th>' + heads.map(x => '<td>' + x + '</td>').join('') + '</tr>' +
    rows.map(r => '<tr' + (r.cls ? ' class="' + r.cls + '"' : '') + '><th>' + r.lab + '</th>' + r.cells.map(x => '<td>' + x + '</td>').join('') + '</tr>').join('') + '</table>';
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- this check's pictures ---------- */
const PP = 'plotting-points', SG = 'stories-from-graphs', FF = 'formulas-that-vary';
const FULL = { x: [-6, 6], y: [-6, 6] };                        // all four quadrants
const DIGITS = 'Type a whole number, using digits only.';
const MIN = 'Time (minutes)';

// Question 1: a point in the 3rd quadrant.
const Q1 = [-2, -4];
// Question 2: Ella's walk to the library and back.
const LIB = { x: { max: 28, step: 2, every: 2, unit: 'minutes', title: MIN }, y: { max: 800, step: 200, title: 'Distance from home (m)' },
  lines: [{ pts: [[0, 0], [8, 600], [20, 600], [26, 0]] }] };
// Question 3: a 2 by 2 by 1 box, then l made 2 times as long and h made 3 times as high.
const BOX0 = [2, 2, 1], BOX1 = [4, 2, 3];
// Question 4: output = 2 × input + 1.
const RULE = x => 2 * x + 1, RIN = [0, 1, 2, 3], RPTS = RIN.map(x => [x, RULE(x)]);
const RGRID = { x: [0, 8], y: [0, 8] };
// Question 5: the speed of a train.
const TRAIN = { x: { max: 10, step: 1, unit: 'minutes', title: MIN }, y: { max: 80, step: 20, title: 'Speed (km/h)' },
  lines: [{ pts: [[0, 0], [2, 60], [7, 60], [9, 0], [10, 0]] }] };
// Question 6: kayak hire, C = 8h + 10.
const kayak = full => tbl(FC('h') + ' (hours)', [3, 4], [{ lab: FC('C') + ' (dollars)', cells: [34, full ? 42 : QM] }]
  .concat(full ? [{ lab: 'the extra hour', cells: ['', '+8'], cls: 'fv-x' }] : []));
const kayakAll = () => tbl(FC('h') + ' (hours)', [1, 2, 3, 4], [{ lab: FC('C') + ' (dollars)', cells: [18, 26, 34, 42] },
  { lab: 'each extra hour', cells: ['', '+8', '+8', '+8'], cls: 'fv-x' }]);
// Question 7: two points with a coordinate of 0.
const ONY = [0, -3], ONX = [-3, 0];
const AXPTS = [{ p: ONY, c: 'ok', t: '(0, −3)', dx: 10, dy: 5 }, { p: ONX, c: 'fx', t: '(−3, 0)', dx: -8, dy: -11 }];
// Question 8: a rainwater tank over 8 days.
const TANK = { x: { max: 8, step: 1, unit: 'days', title: 'Time (days)' }, y: { max: 600, step: 100, title: 'Water in the tank (L)' },
  lines: [{ pts: [[0, 200], [2, 500], [3, 500], [5, 300], [6, 100], [8, 100]] }] };
const tankTags = () => gTag(TANK, 4, 400, '200 L in 2 days', 10, -6, 'start', true) + gTag(TANK, 5.5, 200, '200 L in 1 day', 10, -4, 'start', true);

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  bridge: true,
  prompt: 'Level Check: Graphs and formulas',
  sub: 'There are 8 questions, mixed from Plotting points, Stories from graphs and Formulas that vary. After two tries, the check shows the answer and moves on.'
},

/* 2: a point with two negative coordinates (order of the pair, and which way each sign goes) */ {
  from: PP,
  prompt: 'Plot the point ' + pt(Q1) + '.',
  sub: 'Tap a crossing to place the point, or drag it.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: Q1, c: '', t: '(−2, −4)', dx: -10, dy: 18 }] }, FULL), pl => pl.under(route(pl, Q1, true))), 16, [
    'The ' + mx('x') + '-coordinate comes first. It is −2, so go 2 to the left of the origin.',
    'The ' + mx('y') + '-coordinate is −4, so go 4 down from there. Both numbers are negative, which puts the point in the 3rd quadrant.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(20rem,43vh)' }, FULL), n => ctx.touch(n === 1));
    return {
      check() { const p = pl.pts()[0]; return eq(p, Q1) || diag(p, Q1); },
      win: () => pt(Q1) + ' is 2 to the left of the origin, then 4 down. The first number is always the one that goes left or right.',
      won() { pl.lock(); pl.under(route(pl, Q1)); pl.over(pl.lab(Q1, '(−2, −4)', '', -10, 18)); },
      solve() { pl.set([Q1]); }
    };
  }
},

/* 3: "how long" needs both ends of a section (a point read as a duration) */ {
  from: SG,
  prompt: 'Ella walks to the library, reads there, then walks home. How many minutes did she spend at the library?',
  why: () => whyBox(stillGraph(LIB, gDrop(LIB, 8, 600) + gDrop(LIB, 20, 600) + gTag(LIB, 14, 600, '8 to 20 min', 0, 24, 'middle', true), [1]), 23, [
    'At the library her distance from home does not change, so that part of the story is the flat section. It starts at 8 minutes and ends at 20 minutes.',
    mx('20 − 8 = 12') + ', so she was there for 12 minutes. The 20 on its own is only the moment she left.'
  ]),
  build(stage, ctl, ctx) {
    const g = makeGraph(stage, LIB);
    const ans = makeAnswer(ctl, ['She was at the library for', null, 'minutes'], ctx);
    const why = {
      20: '20 minutes is the moment she left the library: a single point. Her visit is a whole section of the line. When did she arrive?',
      8: '8 minutes is the moment she arrived. When did she leave? The visit is the gap between the two times.',
      600: '600 is her distance from home in metres. The question asks for a time, so read along the bottom axis.',
      28: 'You added the two times. Find how far apart they are instead.',
      6: '6 minutes is how long the walk home took. The visit is the section where her distance from home does not change.',
      26: '26 minutes is the whole trip. The visit is only the section where her distance from home does not change.'
    };
    return {
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        return why[v] || 'Find the section where her distance from home does not change. Read the time where it starts and the time where it ends, then find the difference. Each gridline is 2 minutes.';
      },
      win: () => '12 minutes. The flat section runs from 8 to 20 minutes, and 20 − 8 = 12. A “how long” question needs both ends of a section.',
      won() { ans.mark('good'); ans.lock(); g.hi(1, 'good'); g.add(gDrop(LIB, 8, 600) + gDrop(LIB, 20, 600) + gTag(LIB, 14, 600, '8 to 20 min', 0, 24, 'middle', true)); },
      solve() { ans.set(12); }
    };
  }
},

/* 4: two changes multiply, they do not add (2 + 3 = 5) */ {
  from: FF,
  prompt: 'This box holds 4 cubes. ' + FV('l') + ' is made 2 times as long and ' + FV('h') + ' is made 3 times as high. ' + FV('w') + ' stays the same. What happens to ' + FV('V') + '?',
  why: () => whyBox('<div class="fv-row">' + boxFig(2, 2, 1, '2 × 2 × 1 = 4', { U: 16 }) + boxFig(4, 2, 1, '× 2 = 8', { U: 16, lab: false, base: BOX0 }) +
    boxFig(4, 2, 3, '× 3 = 24', { U: 16, lab: false, base: BOX0 }) + '</div>', 25.5, [
    'Making ' + FV('l') + ' 2 times as long gives 2 copies of the box: 8 cubes. Making ' + FV('h') + ' 3 times as high stacks 3 layers of those: 24 cubes.',
    '24 is 6 × 4. The two changes multiply, 2 × 3 = 6. They do not add to 2 + 3 = 5.'
  ]),
  build(stage, ctl, ctx) {
    const box = makeBox(stage, BOX0, BOX1);
    const ch = makeChoices(ctl, [FV('V') + ' is 5 times as big', FV('V') + ' is 6 times as big', FV('V') + ' is 3 times as big', FV('V') + ' is 24 times as big'], ctx);
    const why = [
      '2 + 3 = 5 adds the two changes. Take them one at a time: making ' + FV('l') + ' 2 times as long doubles ' + FV('V') + '. What does making ' + FV('h') + ' 3 times as high do to that new ' + FV('V') + '?',
      '',
      '3 times is what the change to ' + FV('h') + ' does on its own. ' + FV('l') + ' changed as well. What does making ' + FV('l') + ' 2 times as long do to ' + FV('V') + '?',
      '24 is the number of cubes in the new box, not how many times as big it is. The box started with 4 cubes.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '6 times as big: 4 × 2 × 3 = 24, which is 6 × 4. The change to ' + FV('l') + ' multiplies ' + FV('V') + ' by 2 and the change to ' + FV('h') + ' multiplies it by 3, so together they multiply it by 2 × 3 = 6, not 2 + 3 = 5.',
      won() { box.grow(BOX0, BOX1, 'You started with 4 cubes. New cubes are pale.'); ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 5: a row of a table is the point (input, output): work out the outputs, then plot them the right way round */ {
  from: PP,
  prompt: 'The rule is ' + mx('output = 2 × input + 1') + '. Plot the points for inputs 2 and 3.',
  sub: 'The points for inputs 0 and 1 are plotted. Tap a crossing to place each new point.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: RPTS.map((p, i) => ({ p, c: '', t: i > 1 ? fmt(p) : '', dx: -10, dy: -9 })) }, RGRID), pl => pl.under(seg(pl, [0, 1], [3.5, 8]))), 13, [
    mx('2 × 2 + 1 = 5') + ' and ' + mx('2 × 3 + 1 = 7') + '. The input is the ' + mx('x') + '-coordinate and the output is the ' + mx('y') + '-coordinate, so the points are ' + pt([2, 5]) + ' and ' + pt([3, 7]) + '.',
    'Every step of 1 across climbs 2, so the four points line up.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    stage.append(duo);
    duo.append(h('<div>' + rowTable(RIN, [1, 3, '?', '?']) + '</div>'));
    const pl = makePlane(duo, Object.assign({ max: 2, h: 'min(19rem,41vh)', fixed: RPTS.slice(0, 2).map(p => ({ p, c: 'fx' })) }, RGRID), n => ctx.touch(n === 2));
    const want = RPTS.slice(2);
    return {
      check() {
        const P = pl.placed(), has = q => P.some(p => eq(p, q));
        if (want.every(has)) return true;
        if (has([5, 2]) || has([7, 3])) return 'One of your points has its row backwards. The input is the ' + mx('x') + '-coordinate, so it goes across. Which number tells you how far up?';
        if (has([2, 4]) || has([3, 6])) return 'That is 2 × the input. The rule has one more step after multiplying.';
        if (has([2, 6]) || has([3, 8])) return 'You added 1 to the input first, then doubled. Multiply the input by 2 first, then add 1.';
        if (has([2, 3]) || has([3, 4])) return 'That is the input + 1. The rule multiplies the input by 2 before it adds 1.';
        const off = P.find(p => p[0] !== 2 && p[0] !== 3);
        if (off) return 'One of your points is ' + off[0] + ' across. The new points are for inputs 2 and 3, so one goes 2 across and the other 3 across.';
        if (P[0][0] === P[1][0]) return 'Both of your points are ' + P[0][0] + ' across. Each input gets one point: one for input 2 and one for input 3.';
        const bad = P.find(p => !want.some(w => eq(p, w)));
        return 'Your point for input ' + bad[0] + ' is ' + bad[1] + ' up. Work out 2 × ' + bad[0] + ' + 1, then count that many gridlines up.';
      },
      win: () => '2 × 2 + 1 = 5 and 2 × 3 + 1 = 7, so the new points are ' + pt([2, 5]) + ' and ' + pt([3, 7]) + '. Every step of 1 across climbs 2, so the four points line up.',
      won() { pl.lock(); pl.under(seg(pl, [0, 1], [3.5, 8])); const td = duo.querySelectorAll('td'); td[6].textContent = 5; td[7].textContent = 7; },
      solve() { pl.set(want); }
    };
  }
},

/* 6: a graph is not a picture, and flat only means stopped on a speed graph at 0 */ {
  from: SG,
  prompt: 'This graph shows the speed of a train. What is the train doing from 2 minutes to 7 minutes?',
  why: () => whyBox(stillGraph(TRAIN, gTag(TRAIN, 4.5, 60, 'stays at 60 km/h', 0, -10, 'middle', true), [1]), 23, [
    'The left axis is speed, so the height of the line is how fast the train is going. It is not height above the ground.',
    'From 2 to 7 minutes the line is flat at 60 km/h: the speed is not changing. The train is stopped only where the line is at 0 km/h, from 9 to 10 minutes.'
  ]),
  build(stage, ctl, ctx) {
    const g = makeGraph(stage, Object.assign({}, TRAIN, { small: true }));
    const ch = makeChoices(ctl, ['It is waiting at a station', 'It is travelling at a steady speed', 'It is crossing the flat top of a hill', 'It is speeding up'], ctx);
    const why = [
      'A flat section means no change, but no change in what? Read the height of that section on the left axis. Would a waiting train have that speed?',
      '',
      'The line has the shape of a hill, but read the label on the left axis. What is the height of the line measuring?',
      'Speeding up would make the line rise. From 2 to 7 minutes, does the height of the line change?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'The left axis is speed, and from 2 to 7 minutes the line stays at 60 km/h: a steady speed. On a speed graph, only a speed of 0 means stopped.',
      won() { ch.mark(1, 'good'); ch.lock(); g.hi(1, 'good'); g.add(gTag(TRAIN, 4.5, 60, 'stays at 60 km/h', 0, -10, 'middle', true)); },
      solve() { ch.set([1]); }
    };
  }
},

/* 7: adding 1 to an input adds what it is multiplied by (not 1, and not the fixed part) */ {
  from: FF,
  prompt: 'Hiring a kayak costs ' + FC('C = 8h + 10') + ' dollars for ' + FC('h') + ' hours, so 3 hours cost $34. How many more dollars does a 4th hour add?',
  why: () => whyBox(kayakAll(), 19, [
    'Each hour costs $8 and the $10 is paid once: 8 × 3 + 10 = 34 and 8 × 4 + 10 = 42. That is 8 more.',
    FC('h') + ' is multiplied by 8, so adding 1 to ' + FC('h') + ' adds one more lot of 8 to ' + FC('C') + ', every time.'
  ]),
  build(stage, ctl, ctx) {
    const tb = h('<div class="fv-tbw">' + kayak(false) + '</div>');
    stage.append(tb);
    const ans = makeAnswer(ctl, 'Extra dollars for the 4th hour', ctx);
    const why = {
      1: FC('h') + ' goes up by 1, but an hour does not cost $1. Look at what ' + FC('h') + ' is multiplied by in the formula.',
      42: '$42 is the cost of 4 hours altogether. The question asks how much more that is than $34.',
      18: '18 is 8 + 10. The $10 is paid once, however long you stay. Which part of the formula grows when ' + FC('h') + ' goes up?',
      10: '$10 is the part of the cost that never changes. Which part of the formula grows when ' + FC('h') + ' goes up?',
      9: '9 is 8 + 1. Work out the cost of 4 hours with the formula, then compare it with $34.',
      34: '$34 is the cost of 3 hours. Work out the cost of 4 hours, then find the difference.',
      76: 'You added the two costs. Find how much more 4 hours cost than 3 hours.'
    };
    return {
      check() {
        const v = ans.value();
        if (v === 8) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        return why[v] || 'Work out 8 × 4 + 10, then compare it with 34.';
      },
      win: () => '$8 more: 8 × 4 + 10 = 42, and 42 − 34 = 8. ' + FC('h') + ' is multiplied by 8, so adding 1 to ' + FC('h') + ' adds 8 to ' + FC('C') + '. The $10 is paid once and does not change.',
      won() { tb.innerHTML = kayak(true); ans.mark('good'); ans.lock(); },
      solve() { ans.set(8); }
    };
  }
},

/* 8: a coordinate of 0 keeps a point on an axis, and the order of the pair says which axis */ {
  from: PP,
  prompt: 'Which of these points is on the ' + mx('y') + '-axis?',
  sub: 'The points are not drawn. Use their coordinates.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: AXPTS }, FULL)), 16, [
    pt(ONY) + ' goes 0 across, so it never leaves the ' + mx('y') + '-axis. Then it goes 3 down.',
    pt(ONX) + ' goes 3 left, then 0 up or down, so it stays on the ' + mx('x') + '-axis. The order of the pair decides which axis.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(18rem,40vh)' }, FULL));
    const ch = makeChoices(ctl, [pt(ONX), pt([3, 3]), pt(ONY), pt([-3, -3])], ctx, false, 'cg-four');
    const why = [
      pt(ONX) + ' goes 3 left, then 0 up or down. With no steps up or down, which axis does the point stay on?',
      pt([3, 3]) + ' is 3 across and 3 up, so it is off both axes. A point on an axis has a coordinate of 0.',
      '',
      pt([-3, -3]) + ' is 3 left and 3 down, so it is off both axes. A point on an axis has a coordinate of 0.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => pt(ONY) + ' goes 0 across, so it stays on the ' + mx('y') + '-axis, then 3 down. ' + pt(ONX) + ' also has a 0, but it goes 3 left and 0 up, so it is on the ' + mx('x') + '-axis.',
      won() { ch.mark(2, 'good'); ch.lock(); AXPTS.forEach(f => pl.fixed.push(f)); pl.redraw(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 9: steeper means faster change (the same fall in less time) */ {
  from: SG,
  prompt: 'This graph shows the water in a rainwater tank over 8 days. Tap the section where water was being used fastest.',
  why: () => whyBox(stillGraph(TANK, tankTags(), [3]), 23, [
    'Using water makes the line fall, and it falls twice. From day 3 to day 5 the tank drops from 500 L to 300 L: 200 L in 2 days.',
    'From day 5 to day 6 it drops from 300 L to 100 L: the same 200 L in only 1 day. That section is steeper, so the water is going faster.'
  ]),
  build(stage, ctl, ctx) {
    const g = makeGraph(stage, Object.assign({}, TANK, { tap: true }), () => ctx.touch(true));
    const flat = 'That section is flat, so the amount of water is not changing: none is being used. Using water makes the line fall.';
    const why = [
      'In that section the line rises from 200 L to 500 L, so water is going into the tank. Using water makes the line fall.',
      flat,
      'Water is being used there. Now compare it with the other falling section: how many litres does each one lose in a single day?',
      '',
      flat
    ];
    return {
      check() { const s = g.sel(); if (s === 3) return true; g.mark(s, 'bad'); return why[s]; },
      win: () => 'From day 5 to day 6 the tank drops 200 L in 1 day. From day 3 to day 5 it drops the same 200 L, but over 2 days. The steeper section is the faster change.',
      won() { g.mark(3, 'good'); g.lock(); g.add(tankTags()); },
      solve() { g.set(3); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
