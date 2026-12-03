/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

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
// A finished table laid across the page.
const stillTable = (xs, ys) => '<table class="tbl gq-st"><tr><th scope="row">' + mx('x') + '</th>' + xs.map(v => '<td>' + nf(v) + '</td>').join('') +
  '</tr><tr><th scope="row">' + mx('y') + '</th>' + ys.map(v => '<td>' + nf(v) + '</td>').join('') + '</tr></table>';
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

// "y = (x − 1)(x − 5)" -> maths markup. x is blue, y is purple, any other letter stays ink. ^2 becomes a raised 2.
// Plain text only: do not pass HTML through it.
function mx(s) {
  return '<span class="m">' + String(s).replace(/([a-z])|\^(\d)/g, (m, c, d) => d ? '<sup>' + d + '</sup>'
    : '<i class="v' + (c === 'y' ? ' y' : c === 'x' ? '' : ' p') + '">' + c + '</i>') + '</span>';
}
// One bracket of a factorised rule, named by the x-value that makes it 0: br(5) is (x − 5), br(−2) is (x + 2).
const br = r => r === 0 ? 'x' : '(x ' + (r > 0 ? '− ' + r : '+ ' + (-r)) + ')';
const fac = (p, q) => 'y = ' + br(p) + br(q);
const R = (p, q) => mx(fac(p, q));
const E = (p, q) => mx(br(p) + br(q));
// The same bracket with a number t in place of x: subs(2, −2) is (2 + 2).
const subs = (t, r) => '(' + nf(t) + (r > 0 ? ' − ' + r : ' + ' + (-r)) + ')';
const same = (v, a, b) => (v[0] === a && v[1] === b) || (v[0] === b && v[1] === a);

// Match each graph to a rule. items: [{ name, pic, want: index into opts }]; opts: HTML for each rule.
function makeMatch(host, items, opts, ctx) {
  const pick = items.map(() => null);
  let locked = false;
  const wrap = h('<div class="ff-match"></div>');
  const cols = items.map((it, i) => {
    const col = h('<div class="ff-mc"><div class="ff-pic"><span class="av" aria-hidden="true">' + it.name + '</span>' + it.pic + '</div>' +
      '<div class="ff-opts" role="group" aria-label="Rule for graph ' + it.name + '">' + opts.map(o => '<button type="button" class="ff-opt" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...col.querySelectorAll('.ff-opt')];
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    wrap.append(col);
    return { col, btns };
  });
  function paint(i) {
    cols[i].btns.forEach((b, k) => b.setAttribute('aria-pressed', pick[i] === k));
    cols[i].col.classList.remove('bad', 'good');
  }
  host.append(wrap);
  return {
    picks: () => pick.slice(),
    wrong: () => items.map((it, i) => pick[i] !== it.want ? i : -1).filter(i => i >= 0),
    bad: i => cols[i].col.classList.add('bad'),
    lock() { locked = true; cols.forEach((c, i) => { paint(i); c.col.classList.add('good'); c.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { items.forEach((it, i) => { pick[i] = it.want; paint(i); }); }
  };
}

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

/* ---------- cards ---------- */
const XS = [0, 1, 2, 3, 4, 5, 6], YS = XS.map(x => (x - 1) * (x - 5));       // y = (x − 1)(x − 5): 5, 0, −3, −4, −3, 0, 5
const PTS = XS.map((x, i) => [x, YS[i]]);
const HEADS = [mx('x'), mx('y')];
const PA = { x: [-1, 7], y: [-5, 6] };                                         // the grid for y = (x − 1)(x − 5)
const BOXES = '<span class="m">(</span>{}<span class="m">,</span>{}<span class="m">)</span>';
const ROOTS = mx('x =') + ' {} <span>and</span> ' + mx('x =') + ' {}';
const ROOT_NAMES = ['First x-value', 'Second x-value'];
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const INT1 = 'Type a whole number. Start a negative number with a minus sign.';
const dots = (ps, c) => ps.map(p => ({ p, c: c || '' }));
const signOf = n => n < 0 ? 'negative' : 'positive';
// An x-intercept, marked green with its coordinates. Its label sits on the outside of the parabola.
const icept = (x, left) => ({ p: [x, 0], c: 'ok', t: fmt([x, 0]), dx: left ? -10 : 10, dy: -9 });
// A still picture of y = (x − 1)(x − 5) with some points marked.
const picA = (fixed, extra) => stillPlane(Object.assign({ fixed }, PA), pl => pl.under((extra ? extra(pl) : '') + parab(pl, 1, -6, 5)));

// Feedback for "where does y = (x − p)(x − q) meet the x-axis?" when the two typed values v are not p and q.
function rootsFb(v, p, q) {
  if (v.some(isNaN)) return INT;
  const rs = [p, q];
  const flip = rs.find(r => !v.includes(r) && v.includes(-r));
  if (flip != null) {
    const t = -flip;
    return 'Test ' + mx('x = ' + nf(t)) + ' in the bracket ' + mx(br(flip)) + ': ' + mx(subs(t, flip) + ' = ' + nf(t - flip)) + ', not 0. Which value of ' + mx('x') + ' makes that bracket 0?';
  }
  const hit = rs.filter(r => v.includes(r));
  if (hit.length === 1) return mx('x = ' + nf(hit[0])) + ' is right: it makes ' + mx(br(hit[0])) + ' equal 0. Now find the value that makes the other bracket 0.';
  return 'A product is 0 only when one of its factors is 0. Which value of ' + mx('x') + ' makes ' + mx(br(p)) + ' equal 0? Which makes ' + mx(br(q)) + ' equal 0?';
}

const MATCH_OPTS = [[1, 3], [-1, 3], [1, -3]];
const MATCH = [
  { name: 'A', roots: [-1, 3], want: 1, abc: [1, -2, -3] },
  { name: 'B', roots: [-3, 1], want: 2, abc: [1, 2, -3] },
  { name: 'C', roots: [1, 3], want: 0, abc: [1, -4, 3] }
];

const cards = [

/* 1 */ {
  prompt: 'Complete the table of values for ' + R(1, 5) + '.',
  sub: 'A skate bowl dips below ground level and comes back up. To find where a curve like that meets the ground, start with a table: work out each bracket, then multiply them.',
  why: () => whyBox(workTable([mx('x'), E(1, 5), mx('y')], XS.map(x => [x, nf(x - 1) + ' × ' + nf(x - 5), nf((x - 1) * (x - 5))]), 2), null, [
    'Work out each bracket first, then multiply. At ' + mx('x = 2') + ' the brackets are 1 and −3, and ' + mx('1 × −3 = −3') + '.',
    'At ' + mx('x = 0') + ' both brackets are negative, and a negative times a negative is positive: ' + mx('−1 × −5 = 5') + '.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeTable(stage, XS, {}, ctx, { heads: HEADS, name: 'y when x is' });
    return {
      check() {
        const v = tb.vals();
        const empty = XS.map((x, k) => isNaN(v[k]) ? k : -1).filter(k => k >= 0);
        if (empty.length) { empty.forEach(k => tb.mark(k, 'bad')); return 'Fill every box with a whole number. Start a negative number with a minus sign.'; }
        const bad = XS.map((x, k) => v[k] !== YS[k] ? k : -1).filter(k => k >= 0);
        if (!bad.length) return true;
        bad.forEach(k => tb.mark(k, 'bad'));
        if (bad.length > 1 && bad.every(k => v[k] === 2 * XS[k] - 6)) return 'You added the two brackets. Brackets written side by side are multiplied: work out each bracket, then multiply the two results.';
        if (bad.length > 1 && (bad.every(k => v[k] === XS[k] - 1) || bad.every(k => v[k] === XS[k] - 5))) return 'Those are the values of one bracket. Work out the other bracket as well, then multiply the two.';
        const f = bad.find(k => v[k] === -YS[k]);
        if (f != null) {
          const x = XS[f], a = x - 1, b = x - 5;
          return 'Look at ' + mx('x = ' + x) + '. The brackets are ' + nf(a) + ' and ' + nf(b) + '. What sign does a ' + signOf(a) + ' times a ' + signOf(b) + ' have?';
        }
        const x = XS[bad[0]];
        return 'Check ' + mx('x = ' + x) + '. The brackets are ' + mx(subs(x, 1)) + ' and ' + mx(subs(x, 5)) + '. Work out each one, then multiply.';
      },
      win: () => '5, 0, −3, −4, −3, 0, 5. At ' + mx('x = 0') + ' both brackets are negative, and ' + mx('−1 × −5 = 5') + '.',
      won() { XS.forEach((x, k) => tb.mark(k, 'good')); tb.lock(); },
      solve() { tb.set(YS); }
    };
  }
},

/* 2 */ {
  prompt: 'Here are your seven points, joined in a smooth curve. Where does the curve meet the ' + mx('x') + '-axis?',
  sub: 'At every point on the ' + mx('x') + '-axis, ' + mx('y = 0') + '. Type the two ' + mx('x') + '-values.',
  why: () => whyBox(picA(dots(PTS).map(f => f.p[1] === 0 ? icept(f.p[0], f.p[0] === 5) : f)), 12, [
    'At ' + mx('x = 1') + ' the first bracket is ' + mx('1 − 1 = 0') + ', so ' + mx('y = 0 × −4 = 0') + '.',
    'At ' + mx('x = 5') + ' the second bracket is ' + mx('5 − 5 = 0') + ', so ' + mx('y = 4 × 0 = 0') + '. Anything times 0 is 0.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    stage.append(duo);
    duo.append(h(stillTable(XS, YS)));
    const pl = makePlane(duo, Object.assign({ still: true, h: NARROW() ? 'min(17rem,42vh)' : 'min(18rem,40vh)', fixed: dots(PTS), label: 'The curve y = (x − 1)(x − 5).' }, PA));
    pl.under(parab(pl, 1, -6, 5));
    const bl = makeBlanks(ctl, ROOTS, ctx, ROOT_NAMES);
    return {
      check() {
        const v = bl.vals();
        if (same(v, 1, 5)) return true;
        bl.mark('bad');
        if (v.some(isNaN)) return INT;
        if (v.includes(0)) return 'At ' + mx('x = 0') + ' the curve is 5 above the ' + mx('x') + '-axis: that is where it crosses the ' + mx('y') + '-axis. Look for the columns where ' + mx('y') + ' is 0.';
        if (v.includes(3)) return 'At ' + mx('x = 3') + ' the curve is at its lowest, 4 below the ' + mx('x') + '-axis. Look for the columns where ' + mx('y') + ' is 0.';
        if (v.includes(-1) || v.includes(-5)) return 'Read the ' + mx('x') + '-values from the top row of the table. Are the two points to the left or to the right of the ' + mx('y') + '-axis?';
        const hit = [1, 5].filter(r => v.includes(r));
        if (hit.length) return mx('x = ' + hit[0]) + ' is right. Another column of the table has ' + mx('y = 0') + ' too.';
        return 'Find the columns of the table where ' + mx('y') + ' is 0, then read the ' + mx('x') + '-value above each one.';
      },
      win: () => mx('x = 1') + ' and ' + mx('x = 5') + '. At ' + pt([1, 0]) + ' and ' + pt([5, 0]) + ' the height is 0, so the curve is on the ' + mx('x') + '-axis.',
      won() {
        bl.mark('good'); bl.lock();
        pl.fixed.forEach(f => { if (f.p[1] === 0) Object.assign(f, icept(f.p[0], f.p[0] === 5)); });
        pl.redraw();
      },
      solve() { bl.set([1, 5]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'If a product is 0, one of its factors must be 0. This is the <b>null factor law</b>.',
  sub: 'So ' + E(1, 5) + ' is 0 only when ' + mx('x − 1 = 0') + ' or ' + mx('x − 5 = 0') + '. The points where a curve meets the ' + mx('x') + '-axis are its <b>' + mx('x') + '-intercepts</b>.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillPlane({ x: [-3, 9], y: [-5, 6], fixed: [
      { p: [1, 0], c: 'ok', t: 'x − 1 = 0', dx: 10, dy: -9 }, { p: [5, 0], c: 'ok', t: 'x − 5 = 0', dx: 10, dy: -9 }] },
      pl => pl.under(parab(pl, 1, -6, 5))) + '</div>'));
  }
},

/* 3 */ {
  prompt: 'No table this time. Where does ' + R(2, 6) + ' meet the ' + mx('x') + '-axis?',
  sub: 'Use the null factor law: which values of ' + mx('x') + ' make a bracket equal 0?',
  why: () => whyBox(stillPlane({ x: [-1, 9], y: [-5, 6], fixed: [icept(2, true), icept(6)] }, pl => pl.under(parab(pl, 1, -8, 12))), 13, [
    'At ' + mx('x = 2') + ': ' + mx('(2 − 2)(2 − 6) = 0 × −4 = 0') + '. At ' + mx('x = 6') + ': ' + mx('(6 − 2)(6 − 6) = 4 × 0 = 0') + '.',
    'No other value of ' + mx('x') + ' makes either bracket 0, so these are the only ' + mx('x') + '-intercepts.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, ROOTS, ctx, ROOT_NAMES);
    return {
      check() {
        const v = bl.vals();
        if (same(v, 2, 6)) return true;
        bl.mark('bad');
        return rootsFb(v, 2, 6);
      },
      win: () => mx('x = 2') + ' and ' + mx('x = 6') + '. ' + mx('(2 − 2)') + ' is 0 and ' + mx('(6 − 6)') + ' is 0, and anything times 0 is 0.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        const pl = makePlane(stage, { x: [-1, 9], y: [-5, 6], still: true, h: 'min(14rem,32vh)', fixed: [icept(2, true), icept(6)], label: 'The curve y = (x − 2)(x − 6).' });
        pl.under(parab(pl, 1, -8, 12));
      },
      solve() { bl.set([2, 6]); }
    };
  }
},

/* 4 */ {
  prompt: 'Where does ' + R(-2, 3) + ' meet the ' + mx('x') + '-axis?',
  why: () => whyBox(stillPlane({ x: [-4, 5], y: [-7, 5], fixed: [icept(-2, true), icept(3)] }, pl => pl.under(parab(pl, 1, -1, -6))), 12, [
    mx('x + 2 = 0') + ' when ' + mx('x = −2') + ', and ' + mx('x − 3 = 0') + ' when ' + mx('x = 3') + '.',
    'Each intercept is the number that makes its bracket 0, so its sign is the opposite of the sign inside the bracket.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, ROOTS, ctx, ROOT_NAMES);
    const api = {
      pl: null,
      check() {
        const v = bl.vals();
        if (same(v, -2, 3)) return true;
        bl.mark('bad');
        return rootsFb(v, -2, 3);
      },
      win: () => mx('x = −2') + ' and ' + mx('x = 3') + '. ' + mx('(x + 2)') + ' is 0 when ' + mx('x = −2') + ', and ' + mx('(x − 3)') + ' is 0 when ' + mx('x = 3') + '. Each intercept has the opposite sign to the number in its bracket.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        api.pl = makePlane(stage, { x: [-4, 5], y: [-7, 5], still: true, h: 'min(14rem,32vh)', fixed: [icept(-2, true), icept(3)], label: 'The curve y = (x + 2)(x − 3).' });
        api.pl.under(parab(api.pl, 1, -1, -6));
      },
      solve() { bl.set([-2, 3]); },
      recap: () => R(-2, 3) + ' meets the ' + mx('x') + '-axis at ' + mx('x = −2') + ' and ' + mx('x = 3') + '.'
    };
    return api;
  },
  then: {
    prompt: 'Check the intercept at −2. Put ' + mx('x = −2') + ' into the rule.',
    why: () => whyBox(stillPlane({ x: [-4, 5], y: [-7, 5], fixed: [icept(-2, true), icept(3), { p: [2, -4], c: '', t: '(2, −4)', dx: 10, dy: 5 }] }, pl => pl.under(parab(pl, 1, -1, -6))), 12, [
      mx('(−2 + 2)(−2 − 3) = 0 × −5 = 0') + ', so ' + pt([-2, 0]) + ' is on the curve.',
      'At ' + mx('x = 2') + ' the first bracket is ' + mx('2 + 2 = 4') + ', so ' + mx('y = 4 × −1 = −4') + '. The curve is below the ' + mx('x') + '-axis there, not on it.'
    ]),
    build(stage, ctl, ctx, p1) {
      const W = [0, -5, 0];
      const bl = makeBlanks(ctl, mx('y = (−2 + 2)(−2 − 3) =') + ' {} ' + mx('×') + ' {} ' + mx('=') + ' {}', ctx, ['Value of the first bracket', 'Value of the second bracket', 'y']);
      return {
        check() {
          const v = bl.vals();
          if (v.every((x, k) => x === W[k])) return true;
          if (v.some(isNaN)) { bl.mark('bad'); return INT; }
          if (v[0] !== 0) { bl.mark('bad', [0]); return 'Check the first bracket, ' + mx('−2 + 2') + '. Start at −2 on a number line and go up 2. Where do you land?'; }
          if (v[1] !== -5) {
            bl.mark('bad', [1]);
            return v[1] === 5 ? 'The size is right. ' + mx('−2 − 3') + ' starts below zero and goes 3 further down. What sign does it have?'
                              : 'Check the second bracket, ' + mx('−2 − 3') + '. Start at −2 on a number line and go 3 further down.';
          }
          bl.mark('bad', [2]);
          return 'Both brackets are right. What do you get when you multiply any number by 0?';
        },
        win: () => mx('0 × −5 = 0') + ', so ' + pt([-2, 0]) + ' is on the curve. At ' + mx('x = 2') + ' the rule gives ' + mx('4 × −1 = −4') + ', which is below the axis.',
        won() {
          bl.mark('good'); bl.lock();
          if (p1 && p1.pl) { p1.pl.fixed.push({ p: [2, -4], c: '', t: '(2, −4)', dx: 10, dy: 5 }); p1.pl.redraw(); }
        },
        solve() { bl.set(W); }
      };
    }
  }
},

/* 5 */ {
  prompt: 'One of these parabolas has an ' + mx('x') + '-intercept at ' + mx('x = −4') + '. Which one?',
  why: () => whyBox(stillPlane({ x: [-6, 3], y: [-7, 5], fixed: [icept(-4, true), icept(1)] }, pl => pl.under(parab(pl, 1, 3, -4))), 12, [
    'An ' + mx('x') + '-intercept at −4 needs a bracket that is 0 when ' + mx('x = −4') + '. That bracket is ' + mx('(x + 4)') + ', because ' + mx('−4 + 4 = 0') + '.',
    'The bracket ' + mx('(x − 4)') + ' is 0 at ' + mx('x = 4') + ' instead, on the other side of the ' + mx('y') + '-axis.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [R(4, 1), R(-4, 1), R(4, -1), mx('y = x^2 − 4')], ctx);
    const why = [
      'Test ' + mx('x = −4') + ': the brackets are ' + mx('(−4 − 4) = −8') + ' and ' + mx('(−4 − 1) = −5') + '. Neither is 0. What would a bracket need to look like to be 0 at −4?',
      '',
      'Test ' + mx('x = −4') + ' in ' + mx('(x − 4)') + ': ' + mx('(−4 − 4) = −8') + ', not 0. And ' + mx('(−4 + 1) = −3') + '. What would a bracket need to look like to be 0 at −4?',
      'Test ' + mx('x = −4') + ': ' + mx('(−4)^2 − 4 = 16 − 4 = 12') + ', not 0. Look for a bracket that becomes 0 when ' + mx('x = −4') + '.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => R(-4, 1) + '. The bracket ' + mx('(x + 4)') + ' is 0 when ' + mx('x = −4') + ', because ' + mx('−4 + 4 = 0') + '.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 6 */ {
  prompt: 'A parabola is symmetric, so its axis of symmetry is halfway between its ' + mx('x') + '-intercepts. Which line is the axis of symmetry of ' + R(1, 5) + '?',
  why: () => whyBox(picA([icept(1), icept(5, true)], pl => axisLine(pl, 3) + note(pl, 2, -0.9, '2', 'middle') + note(pl, 4, -0.9, '2', 'middle')), 12, [
    'From 1 to 5 is 4 steps, so halfway is 2 steps from each intercept: ' + mx('1 + 2 = 3') + '.',
    'Another way: add the intercepts and halve, ' + mx('(1 + 5) ÷ 2 = 3') + '. Every point on the line has an ' + mx('x') + '-coordinate of 3, so it is called ' + mx('x = 3') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(18rem,40vh)', fixed: [icept(1), icept(5, true)], label: 'The curve y = (x − 1)(x − 5).' }, PA));
    pl.under(parab(pl, 1, -6, 5));
    const bl = makeBlanks(ctl, '<span>The axis of symmetry is</span> ' + mx('x =') + ' {}', ctx, ['x-value of the axis of symmetry']);
    return {
      pl,
      check() {
        const v = bl.vals()[0];
        if (v === 3) return true;
        bl.mark('bad');
        if (isNaN(v)) return INT1;
        if (v === 4) return '4 is the distance from one intercept to the other. The axis is halfway along that gap. How far is that from each intercept?';
        if (v === 6) return '6 is ' + mx('1 + 5') + '. To find the number halfway between two numbers, add them and then halve.';
        if (v === 2) return '2 is how far the axis is from each intercept. Start at ' + mx('x = 1') + ' and go 2 to the right.';
        if (v === 1 || v === 5) return mx('x = ' + v) + ' passes through one intercept. The axis of symmetry is halfway between the two.';
        if (v < 0) return 'Both intercepts are to the right of the ' + mx('y') + '-axis, so the line halfway between them is too.';
        return 'Find the number halfway between 1 and 5 on the ' + mx('x') + '-axis: the same distance from each.';
      },
      win: () => mx('x = 3') + '. It is 2 steps from each intercept, and ' + mx('(1 + 5) ÷ 2 = 3') + '.',
      won() { bl.mark('good'); bl.lock(); pl.under(axisLine(pl, 3, 'axis of symmetry')); },
      solve() { bl.set([3]); },
      recap: () => 'The axis of symmetry of ' + R(1, 5) + ' is ' + mx('x = 3') + ', halfway between the intercepts.'
    };
  },
  then: {
    prompt: 'The turning point is on the axis of symmetry. What are its coordinates?',
    sub: 'Put ' + mx('x = 3') + ' into the rule.',
    why: () => whyBox(picA([icept(1), icept(5, true), { p: [3, -4], c: 'ok', t: '(3, −4)', dx: 10, dy: 16 }], pl => axisLine(pl, 3)), 12, [
      'The turning point is on the axis of symmetry, so its ' + mx('x') + '-coordinate is 3.',
      'At ' + mx('x = 3') + ': ' + mx('y = (3 − 1)(3 − 5) = 2 × −2 = −4') + '. The turning point is ' + pt([3, -4]) + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const T = [3, -4], pl = p1.pl;
      const bl = makeBlanks(ctl, '<span>The turning point is</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
      return {
        check() {
          const v = bl.vals();
          if (eq(v, T)) return true;
          bl.mark('bad');
          if (isNaN(v[0]) || isNaN(v[1])) return INT;
          if (eq(v, [-4, 3])) return 'Those are the right two numbers, in the other order. The ' + mx('x') + '-coordinate (across) comes first.';
          if (eq(v, [3, 4])) return 'The ' + mx('x') + '-coordinate is right. At ' + mx('x = 3') + ' the brackets are 2 and −2. What sign does a positive times a negative have?';
          if (eq(v, [3, 0])) return 'The ' + mx('x') + '-coordinate is right, but ' + mx('y') + ' is 0 only at the intercepts. Work out ' + mx('(3 − 1)(3 − 5)') + '.';
          if (eq(v, [3, 5])) return 'The ' + mx('x') + '-coordinate is right. 5 is the height at ' + mx('x = 0') + '. Work out ' + mx('(3 − 1)(3 − 5)') + ' instead.';
          if (v[0] === 3) return 'The ' + mx('x') + '-coordinate is right. For ' + mx('y') + ', work out each bracket of ' + mx('(3 − 1)(3 − 5)') + ', then multiply.';
          if (v[1] === -4) return 'The ' + mx('y') + '-coordinate is right. The turning point is on the axis of symmetry. What is ' + mx('x') + ' on that line?';
          return 'The turning point is on the dashed line, so start with its ' + mx('x') + '-coordinate. Then put that value into the rule.';
        },
        win: () => pt(T) + '. At ' + mx('x = 3') + ', ' + mx('y = (3 − 1)(3 − 5) = 2 × −2 = −4') + '.',
        won() { bl.mark('good'); bl.lock(); pl.fixed.push({ p: T, c: 'ok', t: '(3, −4)', dx: 10, dy: 16 }); pl.redraw(); },
        solve() { bl.set(T); }
      };
    }
  }
},

/* 7 */ {
  prompt: 'Where does ' + R(1, 5) + ' cross the ' + mx('y') + '-axis?',
  sub: 'At every point on the ' + mx('y') + '-axis, ' + mx('x = 0') + '. Put 0 into each bracket.',
  why: () => whyBox(picA([{ p: [0, 5], c: 'ok', t: '(0, 5)', dx: 10, dy: -4 }]), 12, [
    'On the ' + mx('y') + '-axis ' + mx('x = 0') + ', so ' + mx('y = (0 − 1)(0 − 5) = −1 × −5') + '.',
    'A negative times a negative is positive, so ' + mx('y = 5') + '. The curve crosses the ' + mx('y') + '-axis at ' + pt([0, 5]) + ': its ' + mx('y') + '-intercept is 5.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const W = [-1, -5, 5];
    const bl = makeBlanks(ctl, mx('y = (0 − 1)(0 − 5) =') + ' {} ' + mx('×') + ' {} ' + mx('=') + ' {}', ctx, ['Value of the first bracket', 'Value of the second bracket', 'y']);
    return {
      check() {
        const v = bl.vals();
        if (v.every((x, k) => x === W[k])) return true;
        if (v.some(isNaN)) { bl.mark('bad'); return INT; }
        if (v[0] !== -1 || v[1] !== -5) {
          const k = v[0] !== -1 ? 0 : 1, n = k ? 5 : 1;
          bl.mark('bad', [k]);
          return v[k] === n ? mx('0 − ' + n) + ' starts at zero and goes ' + n + ' down. Which side of zero is that?'
                            : 'Check the ' + (k ? 'second' : 'first') + ' bracket: start at 0 on a number line and go ' + n + ' down.';
        }
        bl.mark('bad', [2]);
        if (v[2] === -5) return 'The size is right. Both brackets are negative. What sign does a negative times a negative have?';
        if (v[2] === -6) return 'You added the brackets. Brackets written side by side are multiplied.';
        return 'Both brackets are right. Now multiply them, and think about the sign.';
      },
      win: () => '5. ' + mx('(0 − 1)(0 − 5) = −1 × −5 = 5') + ', so the curve crosses the ' + mx('y') + '-axis at ' + pt([0, 5]) + '.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set(W); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A rule written as brackets multiplied together, like ' + R(1, 5) + ', is in <b>factorised form</b>.',
  sub: 'It shows the ' + mx('x') + '-intercepts straight away. The axis of symmetry is halfway between them, the turning point is on that line, and ' + mx('x = 0') + ' gives the <b>' + mx('y') + '-intercept</b>.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillPlane({ x: [-3, 9], y: [-5, 6], fixed: [
      { p: [1, 0], c: 'ok', t: '(1, 0)', dx: 10, dy: -9 }, { p: [5, 0], c: 'ok', t: '(5, 0)', dx: 10, dy: -9 },
      { p: [3, -4], c: 'ok', t: '(3, −4)', dx: 10, dy: 16 }, { p: [0, 5], c: 'ok', t: '(0, 5)', dx: -10, dy: 4 }] },
      pl => pl.under(axisLine(pl, 3, 'axis of symmetry') + parab(pl, 1, -6, 5))) + '</div>'));
  }
},

/* 8 */ {
  prompt: 'Match each graph to its rule.',
  sub: 'Read where each parabola meets the ' + mx('x') + '-axis.',
  why: () => whyBox(workTable(['Graph', 'Meets the axis at', 'Rule'], MATCH.map(it =>
      [it.name, nf(it.roots[0]) + ' and ' + nf(it.roots[1]), E(it.roots[0], it.roots[1])])), null, [
    'For each intercept, write the bracket that is 0 there. An intercept at −1 gives ' + mx('(x + 1)') + ', and an intercept at 3 gives ' + mx('(x − 3)') + '.',
    'The sign in the bracket is always the opposite of the sign of the intercept.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const items = MATCH.map(it => ({ name: it.name, want: it.want,
      pic: stillPlane({ x: [-4, 4], y: [-5, 4], ux: 24, uy: 16, ystep: 2, bare: true, fixed: dots([[it.roots[0], 0], [it.roots[1], 0]]),
        label: 'Graph ' + it.name + ': a parabola meeting the x-axis at ' + nf(it.roots[0]) + ' and ' + nf(it.roots[1]) + '.' }, pl => pl.under(parab(pl, it.abc[0], it.abc[1], it.abc[2]))) }));
    const mt = makeMatch(ctl, items, MATCH_OPTS.map(o => E(o[0], o[1])), ctx);
    return {
      check() {
        const wrong = mt.wrong();
        if (!wrong.length) return true;
        wrong.forEach(i => mt.bad(i));
        const i = wrong[0], it = MATCH[i], o = MATCH_OPTS[mt.picks()[i]];
        const r = o.find(x => !it.roots.includes(x));
        return 'Look at graph ' + it.name + '. The rule you chose gives ' + mx('y = 0') + ' at ' + mx('x = ' + nf(r)) + ', because ' + mx(br(r)) + ' is 0 there. Does graph ' + it.name + ' meet the ' + mx('x') + '-axis at ' + nf(r) + '?' +
          (wrong.length > 1 ? ' Then check the other highlighted graph' + (wrong.length > 2 ? 's' : '') + ' the same way.' : '');
      },
      win: () => 'A is ' + R(-1, 3) + ', B is ' + R(1, -3) + ' and C is ' + R(1, 3) + '. Each bracket is 0 at one of the graph’s ' + mx('x') + '-intercepts.',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* 9 */ {
  prompt: 'A parabola has ' + mx('x') + '-intercepts at −1 and 4. Write its rule in factorised form.',
  sub: 'Press ± to choose the sign in each bracket, then type the number.',
  why: () => whyBox(stillPlane({ x: [-3, 6], y: [-7, 3], fixed: [icept(-1, true), icept(4)] }, pl => pl.under(parab(pl, 1, -3, -4))), 12, [
    'The rule needs a bracket that is 0 at ' + mx('x = −1') + ': that is ' + mx('(x + 1)') + ', because ' + mx('−1 + 1 = 0') + '.',
    'It also needs a bracket that is 0 at ' + mx('x = 4') + ': that is ' + mx('(x − 4)') + '. So ' + R(-1, 4) + '.'
  ]),
  build(stage, ctl, ctx) {
    const want = [-1, 4];
    const pl = makePlane(stage, { x: [-3, 6], y: [-7, 3], still: true, h: 'min(15rem,34vh)', fixed: [icept(-1, true), icept(4)], label: 'A grid with the points (−1, 0) and (4, 0) marked.' });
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
      win: () => R(-1, 4) + '. ' + mx('(x + 1)') + ' is 0 at ' + mx('x = −1') + ', and ' + mx('(x − 4)') + ' is 0 at ' + mx('x = 4') + '.',
      won() { fm.mark('good'); fm.lock(); pl.under(parab(pl, 1, -3, -4)); },
      solve() { fm.set([[1, 1], [-1, 4]]); }
    };
  }
},

/* 10 */ {
  prompt: 'Where does ' + R(-3, 2) + ' cross the ' + mx('y') + '-axis?',
  sub: 'No frame this time.',
  why: () => whyBox(stillPlane({ x: [-5, 4], y: [-7, 5], fixed: [{ p: [0, -6], c: 'ok', t: '(0, −6)', dx: 10, dy: 16 }] }, pl => pl.under(parab(pl, 1, 1, -6))), 12, [
    'On the ' + mx('y') + '-axis ' + mx('x = 0') + ', so ' + mx('y = (0 + 3)(0 − 2) = 3 × −2') + '.',
    'A positive times a negative is negative, so ' + mx('y = −6') + '. The curve crosses the ' + mx('y') + '-axis at ' + pt([0, -6]) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span>The ' + mx('y') + '-intercept is</span> {}', ctx, ['y-intercept']);
    return {
      check(attempt) {
        const v = bl.vals()[0];
        if (v === -6) return true;
        bl.mark('bad');
        if (isNaN(v)) return INT1;
        if (v === 6) return 'The size is right. At ' + mx('x = 0') + ' the brackets are 3 and −2. What sign does a positive times a negative have?';
        if (v === 1) return 'You added the brackets: ' + mx('3 + −2') + '. Brackets written side by side are multiplied.';
        if (v === -3 || v === 2) return mx('x = ' + nf(v)) + ' is an ' + mx('x') + '-intercept, where ' + mx('y = 0') + '. On the ' + mx('y') + '-axis it is ' + mx('x') + ' that is 0.';
        if (v === 3 || v === -2) return nf(v) + ' is the value of one bracket when ' + mx('x = 0') + '. Work out the other bracket too, then multiply.';
        if (v === 0) return mx('y') + ' is 0 at the ' + mx('x') + '-intercepts. On the ' + mx('y') + '-axis it is ' + mx('x') + ' that is 0. Put that into the rule.';
        return attempt < 2 ? 'Every point on the ' + mx('y') + '-axis has ' + mx('x = 0') + '. Put 0 into each bracket, then multiply.'
                           : 'Work out ' + mx('(0 + 3)') + ' and ' + mx('(0 − 2)') + ', then multiply them. Check the sign.';
      },
      win: () => '−6. ' + mx('(0 + 3)(0 − 2) = 3 × −2 = −6') + ', so the curve crosses the ' + mx('y') + '-axis at ' + pt([0, -6]) + '.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([-6]); }
    };
  }
},

/* 11 */ {
  prompt: 'How many times does ' + mx('y = x^2 + 4') + ' meet the ' + mx('x') + '-axis?',
  why: () => whyBox(stillPlane({ x: [-4, 4], y: [-1, 10], fixed: [{ p: [0, 4], c: 'ok', t: '(0, 4)', dx: 10, dy: 16 }] }, pl => pl.under(parab(pl, 1, 0, 4))), 11, [
    mx('x^2') + ' is never negative: its smallest value is 0, at ' + mx('x = 0') + '. So the smallest ' + mx('y') + ' can be is ' + mx('0 + 4 = 4') + '.',
    'For ' + mx('y') + ' to be 0, ' + mx('x^2') + ' would have to be −4. That is impossible, so the whole parabola sits above the ' + mx('x') + '-axis.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [
      'Twice, at ' + mx('x = 2') + ' and ' + mx('x = −2'),
      'Once, at ' + mx('x = −4'),
      'Never',
      'Twice, at ' + mx('x = 4') + ' and ' + mx('x = −4')
    ], ctx);
    const why = [
      'Test ' + mx('x = 2') + ': ' + mx('2^2 + 4') + ' is ' + mx('4 + 4') + '. Is that 0? Then test ' + mx('x = −2') + ' the same way.',
      'Test ' + mx('x = −4') + ': ' + mx('(−4)^2') + ' is 16, and ' + mx('16 + 4') + ' is not 0. Can ' + mx('x^2') + ' ever be negative?',
      '',
      'Test ' + mx('x = 4') + ': ' + mx('4^2 + 4 = 20') + ', not 0. To reach 0, ' + mx('x^2') + ' would have to be −4. Can a square be negative?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Never. ' + mx('x^2') + ' is never negative, so ' + mx('x^2 + 4') + ' is always at least 4. The lowest point is ' + pt([0, 4]) + ', above the ' + mx('x') + '-axis.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 12 */ {
  prompt: mx('y = (x − 2)^2') + ' means ' + R(2, 2) + '. Where does it meet the ' + mx('x') + '-axis?',
  why: () => whyBox(stillPlane({ x: [-2, 6], y: [-1, 9], fixed: [{ p: [2, 0], c: 'ok', t: '(2, 0)', dx: 10, dy: 19 }] }, pl => pl.under(parab(pl, 1, -4, 4))), 11, [
    'Both brackets are ' + mx('(x − 2)') + ', and both are 0 at ' + mx('x = 2') + '. No other value of ' + mx('x') + ' makes a bracket 0.',
    'Everywhere else ' + mx('y') + ' is a square of a number that is not 0, so it is positive. The parabola touches the axis at ' + pt([2, 0]) + ' and turns back up.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [
      'At ' + mx('x = 2') + ' and ' + mx('x = −2'),
      'Only at ' + mx('x = 2'),
      'Only at ' + mx('x = −2'),
      'Never: a square is always positive'
    ], ctx);
    const why = [
      'Test ' + mx('x = −2') + ': both brackets are ' + mx('(−2 − 2) = −4') + ', and ' + mx('−4 × −4') + ' is not 0. The two brackets are the same, so how many values of ' + mx('x') + ' make one of them 0?',
      '',
      'Test ' + mx('x = −2') + ': the bracket is ' + mx('(−2 − 2) = −4') + ', not 0. Which value of ' + mx('x') + ' makes ' + mx('x − 2') + ' equal 0?',
      'A square is never negative, but it can be 0: ' + mx('0 × 0 = 0') + '. Is there a value of ' + mx('x') + ' that makes the bracket ' + mx('(x − 2)') + ' equal 0?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Only at ' + mx('x = 2') + '. Both brackets are 0 at the same place, so the parabola touches the ' + mx('x') + '-axis once, at ' + pt([2, 0]) + ', which is its turning point.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 13 */ {
  prompt: 'Put it together for ' + R(-4, 2) + '. Start with its ' + mx('x') + '-intercepts.',
  why: () => whyBox(stillPlane({ x: [-6, 4], y: [-10, 4], ux: 24, uy: 16, ystep: 2, fixed: [icept(-4, true), icept(2)] }, pl => pl.under(parab(pl, 1, 2, -8))), 12, [
    mx('x + 4 = 0') + ' when ' + mx('x = −4') + ', and ' + mx('x − 2 = 0') + ' when ' + mx('x = 2') + '.',
    'Check: ' + mx('(−4 + 4)(−4 − 2) = 0 × −6 = 0') + ' and ' + mx('(2 + 4)(2 − 2) = 6 × 0 = 0') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, ROOTS, ctx, ROOT_NAMES);
    const api = {
      pl: null,
      check() {
        const v = bl.vals();
        if (same(v, -4, 2)) return true;
        bl.mark('bad');
        return rootsFb(v, -4, 2);
      },
      win: () => mx('x = −4') + ' and ' + mx('x = 2') + '. ' + mx('(x + 4)') + ' is 0 at −4, and ' + mx('(x − 2)') + ' is 0 at 2.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        api.pl = makePlane(stage, { x: [-6, 4], y: [-10, 4], ux: 24, uy: 16, ystep: 2, still: true, h: 'min(15rem,34vh)', fixed: [icept(-4, true), icept(2)], label: 'A grid with the x-intercepts (−4, 0) and (2, 0) marked.' });
      },
      solve() { bl.set([-4, 2]); },
      recap: () => R(-4, 2) + ' has ' + mx('x') + '-intercepts at −4 and 2.'
    };
    return api;
  },
  then: {
    prompt: 'Now find its turning point.',
    sub: 'It is on the axis of symmetry, halfway between the intercepts.',
    why: () => whyBox(stillPlane({ x: [-6, 4], y: [-10, 4], ux: 24, uy: 16, ystep: 2, fixed: [icept(-4, true), icept(2), { p: [-1, -9], c: 'ok', t: '(−1, −9)', dx: 34, dy: 5 }] },
      pl => pl.under(axisLine(pl, -1) + parab(pl, 1, 2, -8))), 12, [
      'From −4 to 2 is 6 steps, so halfway is 3 steps from each: ' + mx('−4 + 3 = −1') + '. The axis of symmetry is ' + mx('x = −1') + '.',
      'At ' + mx('x = −1') + ': ' + mx('y = (−1 + 4)(−1 − 2) = 3 × −3 = −9') + '. The turning point is ' + pt([-1, -9]) + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const T = [-1, -9], pl = p1.pl;
      const bl = makeBlanks(ctl, '<span>The turning point is</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
      return {
        check() {
          const v = bl.vals();
          if (eq(v, T)) return true;
          bl.mark('bad');
          if (isNaN(v[0]) || isNaN(v[1])) return INT;
          if (eq(v, [-9, -1])) return 'Those are the right two numbers, in the other order. The ' + mx('x') + '-coordinate (across) comes first.';
          if (v[0] === -1) {
            if (v[1] === 9) return 'The ' + mx('x') + '-coordinate is right. At ' + mx('x = −1') + ' the brackets are 3 and −3. What sign does a positive times a negative have?';
            if (v[1] === -8) return 'The ' + mx('x') + '-coordinate is right. −8 is the height at ' + mx('x = 0') + ', the ' + mx('y') + '-intercept. Use ' + mx('x = −1') + ' instead.';
            if (v[1] === 0) return 'The ' + mx('x') + '-coordinate is right, but ' + mx('y') + ' is 0 only at the intercepts. Work out ' + mx('(−1 + 4)(−1 − 2)') + '.';
            return 'The ' + mx('x') + '-coordinate is right. For ' + mx('y') + ', work out each bracket of ' + mx('(−1 + 4)(−1 − 2)') + ', then multiply.';
          }
          if (v[0] === 1) return 'From −4 to 2 is 6 steps, so halfway is 3 steps from each intercept. Count 3 steps to the right of −4 on a number line.';
          if (v[0] === -2) return '−2 is ' + mx('−4 + 2') + '. To find the number halfway between two numbers, add them and then halve.';
          if (v[0] === 3 || v[0] === 6 || v[0] === -3) return 'From −4 to 2 is 6 steps, and halfway is 3 steps. Start at −4 and count 3 steps to the right.';
          if (v[0] === 0) return 'The intercepts are not the same distance from 0: −4 is 4 away and 2 is 2 away. Find the number that is the same distance from both.';
          if (v[0] === -4 || v[0] === 2) return 'That is the ' + mx('x') + '-value of an intercept. The turning point is on the axis of symmetry, halfway between the two intercepts.';
          if (v[1] === -9) return 'The ' + mx('y') + '-coordinate is right. Check the ' + mx('x') + '-coordinate: it is halfway between −4 and 2.';
          return 'Start with the ' + mx('x') + '-coordinate: the number halfway between −4 and 2. Then put that value into the rule.';
        },
        win: () => pt(T) + '. Halfway between −4 and 2 is −1, and ' + mx('(−1 + 4)(−1 − 2) = 3 × −3 = −9') + '.',
        won() {
          bl.mark('good'); bl.lock();
          if (!pl) return;
          pl.under(axisLine(pl, -1) + parab(pl, 1, 2, -8));
          pl.fixed.push({ p: T, c: 'ok', t: '(−1, −9)', dx: 34, dy: 5 }); pl.redraw();
        },
        solve() { bl.set(T); }
      };
    }
  }
},

/* 14 */ {
  prompt: 'Three students explain factorised form. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(stillPlane({ x: [-4, 5], y: [-7, 5], fixed: [icept(-2, true), icept(3)] }, pl => pl.under(axisLine(pl, 0.5) + parab(pl, 1, -1, -6))), 11, [
    R(-2, 3) + ' is 0 when ' + mx('x + 2 = 0') + ' or ' + mx('x − 3 = 0') + ', so its ' + mx('x') + '-intercepts are −2 and 3: the opposite signs to the numbers in the brackets.',
    'The axis of symmetry is always halfway between the two intercepts. Some parabolas, like ' + mx('y = x^2 + 4') + ', have no ' + mx('x') + '-intercepts at all.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Mia', say: '“' + R(-2, 3) + ' meets the ' + mx('x') + '-axis at 2 and −3, the numbers in the brackets.”', agree: false,
        hint: 'Put ' + mx('x = 2') + ' into the first bracket. Is ' + mx('2 + 2') + ' equal to 0?',
        why: 'A bracket is 0 when ' + mx('x') + ' is the opposite of the number in it: ' + mx('−2 + 2 = 0') + ' and ' + mx('3 − 3 = 0') + '. The intercepts are −2 and 3.' },
      { who: 'Jack', say: '“The axis of symmetry of ' + R(1, 5) + ' is ' + mx('x = 3') + ', because 3 is halfway between 1 and 5.”', agree: true,
        hint: 'Where does this parabola meet the ' + mx('x') + '-axis? How far is 3 from each of those two places?',
        why: 'The intercepts are 1 and 5, and 3 is 2 steps from each. A parabola is symmetric, so its axis is halfway between them.' },
      { who: 'Priya', say: '“Every parabola meets the ' + mx('x') + '-axis in two places.”', agree: false,
        hint: 'Think about ' + mx('y = x^2 + 4') + '. Can ' + mx('x^2 + 4') + ' ever be 0?',
        why: mx('y = x^2 + 4') + ' never meets the ' + mx('x') + '-axis, and ' + mx('y = (x − 2)^2') + ' only touches it once, at ' + mx('x = 2') + '.' }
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
      win: () => 'Jack is right. Mia read the signs straight from the brackets, but each intercept is the value that makes its bracket 0. Priya forgot parabolas that touch the axis once or miss it.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Where y = 0'], [3, 'Reading the brackets'], [6, 'Symmetry and intercepts'], [9, 'Rules and graphs'], [12, 'One or none'], [14, 'Putting it together'], [15, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.innerHTML = 'Factorised form shows where a parabola meets the ' + mx('x') + '-axis.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const svg = body => '<svg viewBox="0 0 60 50" aria-hidden="true"><path d="M4 20H56" fill="none" stroke="#1C1E21" stroke-width="1.5"/>' + body + '</svg>';
  const sym = svg('<path d="M30 3V48" fill="none" stroke="#1C1E21" stroke-width="1.5" stroke-dasharray="4 3"/><path class="gq-cv" d="M12 4Q30 84 48 4"/><circle class="pp-p ok" cx="16.2" cy="20" r="4"/><circle class="pp-p ok" cx="43.8" cy="20" r="4"/>');
  const none = svg('<path class="gq-cv" d="M6 3Q17 37 28 3"/><path class="gq-cv" d="M36 2Q45 28 54 2"/><circle class="pp-p ok" cx="17" cy="20" r="4"/>');
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art"><span class="m">□ × 0 = 0</span></span><span>The null factor law: if a product is 0, one of its factors is 0. So ' + R(1, 5) + ' meets the ' + mx('x') + '-axis where ' + mx('x − 1 = 0') + ' or ' + mx('x − 5 = 0') + ': at 1 and 5.</span></li>' +
    '<li><span class="art">' + mx('(x + 2)') + '</span><span>Each intercept has the opposite sign to the number in its bracket: ' + mx('(x + 2)') + ' is 0 at ' + mx('x = −2') + ', not 2.</span></li>' +
    '<li><span class="art">' + sym + '</span><span>The axis of symmetry is halfway between the ' + mx('x') + '-intercepts, and the turning point is on it. Putting ' + mx('x = 0') + ' into the rule gives the ' + mx('y') + '-intercept.</span></li>' +
    '<li><span class="art">' + none + '</span><span>Not every parabola has two ' + mx('x') + '-intercepts: ' + mx('y = (x − 2)^2') + ' touches the axis once, and ' + mx('y = x^2 + 4') + ' never reaches it.</span></li></ul>'));
}
