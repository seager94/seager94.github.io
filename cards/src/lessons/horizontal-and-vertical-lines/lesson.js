/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "y = x + 2" -> maths markup. Single lower-case letters become variables; y gets its own colour.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^[a-z]$/.test(t) ? '<i class="v' + (t === 'y' ? ' y' : '') + '">' + t + '</i>' : t).join(' ') + '</span>';
}
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const le = (ax, v) => mx(ax + ' = ' + nf(v));                   // the equation of a line, for prompts and feedback
// Where a point is, in words, without printing its coordinates.
const spot = p => Math.abs(p[0]) + (p[0] < 0 ? ' left' : ' across') + ' and ' + Math.abs(p[1]) + (p[1] < 0 ? ' down' : ' up');

/* ---------- drag engine (pointer events: mouse, touch, pen) ---------- */
function dropAt(x, y, accept) {
  for (const n of document.elementsFromPoint(x, y)) {
    const t = n.closest ? n.closest('[data-drop]') : null;
    if (t && accept.includes(t.getAttribute('data-drop'))) return t;
  }
  return null;
}
function draggable(node, opt) {
  node.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (node.disabled) return;
    const sx = e.clientX, sy = e.clientY;
    let g = null, hot = null;
    const move = ev => {
      if (!g) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return;
        g = node.cloneNode(true); g.removeAttribute('id'); g.style.width = node.getBoundingClientRect().width + 'px';
        g.classList.add('drag-ghost');
        document.body.append(g);
        node.classList.add('dragging');
      }
      g.style.left = ev.clientX + 'px';
      g.style.top = ev.clientY + 'px';
      const t = dropAt(ev.clientX, ev.clientY, opt.accept);
      if (t !== hot) { if (hot) hot.classList.remove('drop-hot'); hot = t; if (hot) hot.classList.add('drop-hot'); }
    };
    const end = ev => {
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', end);
      node.removeEventListener('pointercancel', end);
      if (!g) return;                       // it was a tap: the click handler deals with it
      g.remove();
      node.classList.remove('dragging');
      if (hot) hot.classList.remove('drop-hot');
      const stop = c => { c.stopImmediatePropagation(); c.preventDefault(); };
      node.addEventListener('click', stop, true);
      setTimeout(() => node.removeEventListener('click', stop, true), 60);
      if (ev.type === 'pointerup' && hot) opt.onDrop(hot, ev);
    };
    try { node.setPointerCapture(e.pointerId); } catch (_) {}
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
  });
}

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
    node: wrap, sel,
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

// The equation of a horizontal or vertical line: choose the letter, type the number. Negatives allowed.
function makeEqn(host, lead, ctx) {
  const row = h('<div class="answer hv-eqn"><span>' + lead + '</span><span class="hv-seg hv-xy" role="group" aria-label="Letter">' +
    '<button type="button" aria-pressed="false" aria-label="x"><i class="v">x</i></button><button type="button" aria-pressed="false" aria-label="y"><i class="v y">y</i></button></span>' +
    '<span class="m">=</span><input type="text" autocomplete="off" spellcheck="false" maxlength="4" aria-label="Number"></div>');
  const seg = $('.hv-seg', row), btns = [...row.querySelectorAll('button')], inp = $('input', row);
  let ax = null;
  const clear = () => { seg.classList.remove('bad', 'good'); inp.classList.remove('bad', 'good'); };
  const paint = () => btns.forEach((b, i) => b.setAttribute('aria-pressed', ax === 'xy'[i]));
  const ready = () => ctx.touch(ax != null && inp.value.trim() !== '');
  btns.forEach((b, i) => { b.onclick = () => { ax = 'xy'[i]; clear(); paint(); ready(); }; });
  inp.addEventListener('input', () => { clear(); ready(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    ax: () => ax,
    val: () => toInt(inp.value),
    mark(c, part) { if (part !== 'num') seg.classList.add(c); if (part !== 'ax') inp.classList.add(c); },
    set(a, v) { ax = a; inp.value = nf(v); paint(); },
    lock() { btns.forEach(b => { b.disabled = true; }); inp.disabled = true; }
  };
}

// The Cartesian plane, in any or all of the four quadrants (the grid from plotting-points). Points snap to gridline crossings.
// Tap a crossing to place a point, drag a point to move it, tap a point to take it off (when there is more than one).
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
// The student's coordinates are never printed while they work: reading them off would give the answer away.
// o: { x: [min, max], y: [min, max], ux, uy (drawing units per step), xstep, ystep (label every n),
//      fixed: [{ p, c: point class, t: label }], max: most points, h: CSS height when the card needs a smaller picture,
//      start: points already in the student's slots, still: true (a picture only) }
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
  (o.start || []).forEach((p, i) => { pts[i] = p.slice(); });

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
    if (!o.label) svg.setAttribute('aria-label', 'Coordinate grid with ' + plural(n, 'point') + (locked ? (n ? ': ' + fixed.map(f => f.p).concat(placed()).map(fmt).join(', ') : '') : '. Arrow keys move a marker. Enter places or removes a point.'));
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
    svg, wrap, X, Y, fixed, lab, circle,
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

/* ---------- drawing helpers for a plane pl ---------- */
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
function lineLab(pl, ln, o) {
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
// A still picture of a plane. draw(pl) may add to it with pl.under() and pl.over().
function stillPlane(o, draw) {
  const d = document.createElement('div');
  const pl = makePlane(d, Object.assign({ still: true }, o));
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}
// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
// A still picture of a region: one side of a line shaded, the boundary solid or dashed.
const regionPic = (o, ln, hi, dashed, more) => stillPlane(o, pl => { pl.under(shadeS(pl, ln, hi) + lineS(pl, ln, dashed ? 'dash' : '')); pl.over(lineLab(pl, ln)); if (more) more(pl); });

// Several lines on one grid: tap one to choose it. Keyboard: Tab to a line, Enter or Space chooses it.
function makeLinePick(host, o, lines, ctx) {
  const pl = makePlane(host, Object.assign({ still: true, label: true }, o));
  let sel = -1, locked = false;
  pl.over(lines.map((ln, i) => '<g class="hv-pick" data-i="' + i + '" tabindex="0" role="button" aria-pressed="false" aria-label="' +
    (ln.ax === 'x' ? 'Vertical line crossing the x-axis at ' : 'Horizontal line crossing the y-axis at ') + nf(ln.v) + '">' +
    '<line class="hv-hit" ' + lineAt(pl, ln) + '/><line class="hv-ln k" ' + lineAt(pl, ln) + '/></g>').join(''));
  const gs = [...pl.svg.querySelectorAll('.hv-pick')];
  pl.svg.setAttribute('role', 'group');
  pl.svg.setAttribute('aria-label', 'Coordinate grid with ' + lines.length + ' lines. Choose one.');
  const read = h('<div class="pp-read" aria-live="polite">Tap a line to choose it</div>');
  pl.wrap.append(read);
  const paint = () => gs.forEach((g, i) => { g.classList.toggle('sel', i === sel); g.classList.remove('bad'); g.setAttribute('aria-pressed', i === sel); });
  const choose = i => { if (locked) return; sel = i; paint(); read.textContent = 'Tap another line to change your choice'; ctx.touch(true); };
  gs.forEach((g, i) => {
    g.addEventListener('click', () => choose(i));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); choose(i); } });
  });
  return {
    pl,
    sel: () => sel,
    mark: (i, c) => { gs[i].classList.remove('sel'); gs[i].classList.add(c); },
    set(i) { sel = i; paint(); },
    lock() { locked = true; pl.svg.classList.add('hv-done'); read.textContent = ''; gs.forEach(g => g.removeAttribute('tabindex')); }
  };
}

// A region to shade: the boundary line is drawn; the student chooses the side to shade and how the boundary is drawn.
// Tap a side of the line on the grid, or use the buttons. Nothing is chosen at the start.
function makeRegion(stage, ctl, o, ln, ctx) {
  const pl = makePlane(stage, Object.assign({ still: true, label: true }, o));
  const words = ln.ax === 'x' ? ['left', 'right'] : ['below', 'above'];
  let side = null, style = null, locked = false;
  pl.under('<g class="hv-rg"></g>');
  const rg = $('.hv-rg', pl.svg);
  pl.over(boxS(sideBox(pl, ln, false), 'hv-half', ' data-hi="0"') + boxS(sideBox(pl, ln, true), 'hv-half', ' data-hi="1"') + lineLab(pl, ln));
  const swatch = d => '<svg class="hv-sw" viewBox="0 0 30 8" aria-hidden="true"><line x1="1" y1="4" x2="29" y2="4"' + (d ? ' stroke-dasharray="7 4"' : '') + '/></svg>';
  const bar = h('<div class="hv-opts"><div class="hv-seg" role="group" aria-label="Side to shade">' +
    words.map(w => '<button type="button" aria-pressed="false">Shade ' + w + '</button>').join('') + '</div>' +
    '<div class="hv-seg" role="group" aria-label="Boundary line"><button type="button" aria-pressed="false">' + swatch(false) + 'Solid line</button>' +
    '<button type="button" aria-pressed="false">' + swatch(true) + 'Dashed line</button></div></div>');
  ctl.append(bar);
  const segs = [...bar.querySelectorAll('.hv-seg')], btns = [...bar.querySelectorAll('button')];
  function draw() {
    rg.innerHTML = (side == null ? '' : shadeS(pl, ln, side)) + lineS(pl, ln, style == null ? 'und' : style === 'dashed' ? 'dash' : '');
    btns[0].setAttribute('aria-pressed', side === false); btns[1].setAttribute('aria-pressed', side === true);
    btns[2].setAttribute('aria-pressed', style === 'solid'); btns[3].setAttribute('aria-pressed', style === 'dashed');
    pl.svg.setAttribute('aria-label', 'Coordinate grid with the line ' + ln.ax + ' = ' + nf(ln.v) + '. ' +
      (side == null ? 'Nothing is shaded yet.' : 'The side ' + words[side ? 1 : 0] + (ln.ax === 'x' ? ' of' : '') + ' the line is shaded.') + (style ? ' The line is ' + style + '.' : ''));
  }
  function pick(s, st) {
    if (locked) return;
    if (s != null) side = s;
    if (st) style = st;
    segs.forEach(g => g.classList.remove('bad'));
    draw(); ctx.touch(side != null && style != null);
  }
  pl.svg.querySelectorAll('.hv-half').forEach(r => r.addEventListener('click', () => pick(r.getAttribute('data-hi') === '1')));
  btns[0].onclick = () => pick(false); btns[1].onclick = () => pick(true);
  btns[2].onclick = () => pick(null, 'solid'); btns[3].onclick = () => pick(null, 'dashed');
  draw();
  return {
    pl,
    side: () => side, style: () => style,
    bad: k => segs[k].classList.add('bad'),
    set(s, st) { side = s; style = st; draw(); },
    lock() { locked = true; pl.svg.classList.add('hv-done'); segs.forEach(g => g.classList.add('good')); btns.forEach(b => { b.disabled = true; }); }
  };
}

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
const FULL = { x: [-6, 6], y: [-6, 6] };                        // all four quadrants
const SEA = { x: [-5, 6], y: [-3, 5] };                         // the ship's chart
const SHIP = [[-2, 3], [0, 3], [4, 3]];
const SHIP_FX = [{ p: SHIP[0], c: '', t: '(−2, 3)', dx: -10, dy: -9 }, { p: SHIP[1], c: '', t: '(0, 3)' }, { p: SHIP[2], c: '', t: '(4, 3)' }];
const Y3 = { ax: 'y', v: 3 }, YM2 = { ax: 'y', v: -2 }, XM1 = { ax: 'x', v: -1 }, X2 = { ax: 'x', v: 2 }, X4 = { ax: 'x', v: 4 }, X3 = { ax: 'x', v: 3 };
const YM1 = { ax: 'y', v: -1 }, XM2 = { ax: 'x', v: -2 }, X1 = { ax: 'x', v: 1 }, Y2 = { ax: 'y', v: 2 };
const WIDE = { x: [-3, 8], y: [-4, 6] };                        // room to the right of x = 3
const RECT = { x: [-2, 6], y: [-2, 5] };
const EDGES = [{ ax: 'x', v: 1 }, { ax: 'x', v: 4 }, { ax: 'y', v: 0 }, { ax: 'y', v: 3 }];
const INSIDE = [[2, 1], [2, 2], [3, 1], [3, 2]];
const rectS = pl => { pl.under(EDGES.map(e => lineS(pl, e)).join('')); pl.over(EDGES.map(e => lineLab(pl, e)).join('')); };
const BOXES = '<span class="m">(</span>{}<span class="m">,</span>{}<span class="m">)</span>';
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const SORT_O = { x: [-3, 5], y: [-3, 6] };

const cards = [

/* 1: the hook. Three positions, then what they share */ {
  prompt: 'A ship sails due east. Its log gives three positions: ' + pt(SHIP[0]) + ', ' + pt(SHIP[1]) + ' and ' + pt(SHIP[2]) + '. Plot them.',
  sub: 'A navigator plots positions like these to check the ship is holding its course. Tap a crossing to place each point.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: SHIP_FX }, SEA), pl => pl.under(route(pl, SHIP[0]) + route(pl, SHIP[2]))), 17, [
    pt(SHIP[0]) + ' is 2 left of the origin, then 3 up. ' + pt(SHIP[2]) + ' is 4 across, then 3 up.',
    pt(SHIP[1]) + ' is 0 across, so it stays on the ' + mx('y') + '-axis, 3 up. The first number always says how far across.'
  ]),
  then: {
    prompt: 'What do all three positions share?',
    why: () => whyBox(stillPlane(Object.assign({ fixed: SHIP_FX }, SEA), pl => { pl.under(lineS(pl, Y3)); pl.over(lineLab(pl, Y3)); }), 17, [
      'The ' + mx('x') + '-coordinates are −2, 0 and 4. They change as the ship moves east.',
      'The ' + mx('y') + '-coordinates are 3, 3 and 3. The ship never moves north or south, so its path runs straight across the grid.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const ch = makeChoices(ctl, ['The same ' + mx('x') + '-coordinate', 'The same ' + mx('y') + '-coordinate', 'The same distance from the origin', 'Nothing: all three are different'], ctx);
      const why = [
        'The ' + mx('x') + '-coordinate is the first number in each pair. Read the three first numbers: are they the same?',
        '',
        pt(SHIP[1]) + ' is 3 steps from the origin. Is ' + pt(SHIP[2]) + ' only 3 steps away as well?',
        'The three points are different, but compare the pairs one number at a time. Look at the second number in each.'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => 'Each position has ' + mx('y') + '-coordinate 3. The ship stays 3 above the ' + mx('x') + '-axis, so its path is a line straight across.',
        won() { ch.mark(1, 'good'); ch.lock(); pl.under(lineS(pl, Y3)); },
        solve() { ch.set([1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ max: 3, h: 'min(16rem,33vh)' }, SEA), n => ctx.touch(n === 3));
    return {
      pl,
      check() {
        const P = pl.placed();
        const extra = P.filter(p => !SHIP.some(t => eq(p, t))), missing = SHIP.filter(t => !P.some(p => eq(p, t)));
        if (!extra.length && !missing.length) return true;
        const p = extra[0], where = 'One of your points is ' + spot(p) + '.';
        const sw = missing.find(t => t[0] === p[1] && t[1] === p[0]);
        if (sw) return where + ' That is ' + pt(sw) + ' with its numbers in the other order. Which number says how far to go across?';
        const sg = missing.find(t => Math.abs(t[0]) === Math.abs(p[0]) && Math.abs(t[1]) === Math.abs(p[1]));
        if (sg) return where + ' That is the right distance from each axis for ' + pt(sg) + ', but on the wrong side. A negative first number goes left of the origin, and a negative second number goes below it.';
        const sx = missing.find(t => t[0] === p[0]);
        if (sx) return where + ' That is the right distance across for ' + pt(sx) + '. Now check how far up it should be.';
        if (p[1] === 3) return where + ' It is at the right height. Check how far across it is against the first numbers in the log.';
        return where + ' That is not one of the three positions. Start at the origin: the first number says how far across (left if it is negative), the second how far up.';
      },
      win: () => 'The log is plotted: ' + pt(SHIP[0]) + ', then ' + pt(SHIP[1]) + ', then ' + pt(SHIP[2]) + ', moving east each time.',
      won() { pl.lock(); pl.over(pl.lab(SHIP[0], '(−2, 3)', '', -10, -9) + pl.lab(SHIP[1], '(0, 3)') + pl.lab(SHIP[2], '(4, 3)')); },
      solve() { pl.set(SHIP); },
      recap: () => 'You plotted ' + pt(SHIP[0]) + ', ' + pt(SHIP[1]) + ' and ' + pt(SHIP[2]) + '.'
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Every point with ' + mx('y') + '-coordinate 3 lies on one <b>horizontal line</b>. Its equation is <b>' + le('y', 3) + '</b>.',
  sub: 'The equation says nothing about ' + mx('x') + ', so ' + mx('x') + ' can be any number. The line crosses the ' + mx('y') + '-axis at 3 and runs on in both directions.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillPlane(Object.assign({ fixed: SHIP_FX }, SEA), pl => { pl.under(lineS(pl, Y3)); pl.over(lineLab(pl, Y3)); }) + '</div>'));
  }
},

/* 2: target misconception: y = -2 drawn through -2 on the x-axis */ {
  prompt: 'Plot three points that lie on the line ' + le('y', -2) + '.',
  sub: 'Any three will do. Tap a crossing to place each point.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [-3, -2], c: '', t: '(−3, −2)', dx: 0, dy: 20 }, { p: [1, -2], c: '', t: '(1, −2)', dx: 0, dy: 20 }, { p: [4, -2], c: '', t: '(4, −2)', dx: 0, dy: 20 }] }, FULL),
    pl => { pl.under(lineS(pl, YM2)); pl.over(lineLab(pl, YM2)); }), 16, [
    le('y', -2) + ' fixes the ' + mx('y') + '-coordinate: every point on the line is 2 below the ' + mx('x') + '-axis. The ' + mx('x') + '-coordinate can be anything.',
    'So the line crosses the ' + mx('y') + '-axis at −2 and runs across the grid. It is horizontal, even though the ' + mx('y') + '-axis itself is vertical.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ max: 3 }, FULL), n => ctx.touch(n === 3));
    return {
      check() {
        const P = pl.placed(), ok = P.filter(p => p[1] === -2).length;
        if (ok === 3) return true;
        if (P.every(p => p[0] === -2)) return 'Your points line up through −2 on the ' + mx('x') + '-axis, so the coordinate they share is the ' + mx('x') + '-coordinate. Which coordinate does ' + le('y', -2) + ' fix?';
        if (P.every(p => p[1] === 2)) return 'Your points do share a ' + mx('y') + '-coordinate, but they are above the ' + mx('x') + '-axis. Check the sign in ' + le('y', -2) + '.';
        if (P.every(p => p[0] === 2)) return 'Your points line up through 2 on the ' + mx('x') + '-axis, so they share an ' + mx('x') + '-coordinate. The equation is about ' + mx('y') + '. Then check its sign.';
        const bad = P.find(p => p[1] !== -2);
        return (ok ? plural(ok, 'point') + ' of yours ' + (ok === 1 ? 'fits' : 'fit') + '. ' : '') + 'Look at your point ' + spot(bad) + '. What is its ' + mx('y') + '-coordinate, and does that make ' + le('y', -2) + ' true?';
      },
      win: () => 'All three of your points have ' + mx('y') + '-coordinate −2, so they sit on a horizontal line that crosses the ' + mx('y') + '-axis at −2.',
      won() { pl.lock(); pl.under(lineS(pl, YM2)); pl.over(lineLab(pl, YM2)); },
      solve() { pl.set([[-3, -2], [1, -2], [4, -2]]); }
    };
  }
},

/* 3: tap the line x = -1 */ {
  prompt: 'Four lines are drawn. Tap the line ' + le('x', -1) + '.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [-1, 4], c: '', t: '(−1, 4)', dx: -10, dy: 5 }, { p: [-1, -3], c: '', t: '(−1, −3)', dx: -10, dy: 5 }] }, FULL),
    pl => { pl.under(lineS(pl, XM1) + lineS(pl, YM1, 'v')); pl.over(lineLab(pl, XM1) + lineLab(pl, YM1)); }), 16, [
    le('x', -1) + ' fixes the ' + mx('x') + '-coordinate. ' + pt([-1, 4]) + ' and ' + pt([-1, -3]) + ' both fit, and the line through them runs up and down, crossing the ' + mx('x') + '-axis at −1.',
    'The horizontal line through −1 on the ' + mx('y') + '-axis is ' + le('y', -1) + ': there it is the ' + mx('y') + '-coordinate that stays at −1.'
  ]),
  build(stage, ctl, ctx) {
    const lines = [{ ax: 'y', v: 1 }, XM1, { ax: 'x', v: 1 }, YM1];
    const lp = makeLinePick(stage, FULL, lines, ctx);
    const why = [
      'That line is horizontal and crosses the ' + mx('y') + '-axis at 1. On ' + le('x', -1) + ' every point has the same ' + mx('x') + '-coordinate. Which way must that line run?',
      '',
      'That line is vertical, and every point on it has ' + mx('x') + '-coordinate 1, like ' + pt([1, 2]) + '. Check the sign.',
      'That line crosses the ' + mx('y') + '-axis at −1. Take a point on it, like ' + pt([3, -1]) + '. Which of its coordinates is −1?'
    ];
    return {
      check() { const s = lp.sel(); if (s === 1) return true; lp.mark(s, 'bad'); return why[s]; },
      win: () => 'Every point on this line has ' + mx('x') + '-coordinate −1, like ' + pt([-1, 4]) + ' and ' + pt([-1, -3]) + '. It crosses the ' + mx('x') + '-axis at −1 and runs straight up and down.',
      won() {
        lp.mark(1, 'good'); lp.lock();
        lp.pl.fixed.push({ p: [-1, 4], c: '', t: '(−1, 4)', dx: -10, dy: 5 }, { p: [-1, -3], c: '', t: '(−1, −3)', dx: -10, dy: 5 });
        lp.pl.redraw(); lp.pl.over(lineLab(lp.pl, XM1));
      },
      solve() { lp.set(1); }
    };
  }
},

/* 4: the equation of the vertical line through two points */ {
  prompt: 'This line passes through ' + pt([2, -3]) + ' and ' + pt([2, 4]) + '. What is its equation?',
  sub: 'Choose the letter, then type the number.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [2, 4], c: '', t: '(2, 4)' }, { p: [2, -3], c: '', t: '(2, −3)' }] }, FULL), pl => { pl.under(lineS(pl, X2)); pl.over(lineLab(pl, X2)); }), 16, [
    'Both points are 2 across: the ' + mx('x') + '-coordinate is 2 each time. The ' + mx('y') + '-coordinates, −3 and 4, are different.',
    'The coordinate that never changes names the line, so it is ' + le('x', 2) + '. It crosses the ' + mx('x') + '-axis at 2.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(19rem,41vh)', fixed: [{ p: [2, 4], c: '', t: '(2, 4)' }, { p: [2, -3], c: '', t: '(2, −3)' }] }, FULL));
    pl.under(lineS(pl, X2));
    const en = makeEqn(ctl, 'The line is', ctx);
    return {
      check() {
        const a = en.ax(), v = en.val();
        if (a === 'x' && v === 2) return true;
        if (isNaN(v)) { en.mark('bad', 'num'); return 'Type a whole number after the equals sign. Start a negative number with a minus sign.'; }
        if (a === 'y' && v === 2) { en.mark('bad', 'ax'); return 'The number is right. Now the letter: in ' + pt([2, 4]) + ' and ' + pt([2, -3]) + ', is the 2 the ' + mx('x') + '-coordinate or the ' + mx('y') + '-coordinate?'; }
        if (a === 'x' && v === -2) { en.mark('bad', 'num'); return 'The letter is right. Check the sign: is the line to the left or the right of the ' + mx('y') + '-axis?'; }
        if (a === 'x') { en.mark('bad', 'num'); return 'The letter is right. The number has to be the ' + mx('x') + '-coordinate of every point on the line. What do the two marked points share?'; }
        en.mark('bad');
        if (v === 4 || v === -3) return nf(v) + ' is the ' + mx('y') + '-coordinate of just one of the points. The equation uses the coordinate that is the same for both.';
        return 'Compare ' + pt([2, -3]) + ' and ' + pt([2, 4]) + '. Which coordinate is the same in both, and is it an ' + mx('x') + '- or a ' + mx('y') + '-coordinate?';
      },
      win: () => le('x', 2) + '. Both points have ' + mx('x') + '-coordinate 2, and so does every other point on the line, such as ' + pt([2, 0]) + '.',
      won() { en.mark('good'); en.lock(); pl.over(lineLab(pl, X2)); },
      solve() { en.set('x', 2); }
    };
  }
},

/* 5: where two lines cross */ {
  prompt: 'The lines ' + le('x', 4) + ' and ' + le('y', -2) + ' cross at one point. What are its coordinates?',
  sub: 'The lines are not drawn. Use what each equation fixes.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [4, -2], c: 'ok', t: '(4, −2)', dx: 10, dy: 18 }] }, FULL), pl => { pl.under(lineS(pl, X4) + lineS(pl, YM2, 'v')); pl.over(lineLab(pl, X4) + lineLab(pl, YM2, { left: true })); }), 16, [
    'Every point on ' + le('x', 4) + ' has ' + mx('x') + '-coordinate 4. Every point on ' + le('y', -2) + ' has ' + mx('y') + '-coordinate −2.',
    'The crossing point is on both lines, so it has both: ' + pt([4, -2]) + ', with the ' + mx('x') + '-coordinate written first.'
  ]),
  build(stage, ctl, ctx) {
    const T = [4, -2];
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(18rem,38vh)' }, FULL));
    const bl = makeBlanks(ctl, '<span>The lines cross at</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
    return {
      check() {
        const v = bl.vals();
        if (eq(v, T)) return true;
        if (isNaN(v[0]) || isNaN(v[1])) { bl.mark('bad'); return INT; }
        if (v[0] === T[1] && v[1] === T[0]) { bl.mark('bad'); return 'You have both numbers, in the other order. Which line fixes the ' + mx('x') + '-coordinate, the one written first?'; }
        if (v[0] === T[0] && v[1] === -T[1]) { bl.mark('bad', [1]); return 'The first number is right. Check the sign of the second against the equation of the horizontal line.'; }
        if (v[0] === -T[0] && v[1] === T[1]) { bl.mark('bad', [0]); return 'The second number is right. Check the sign of the first against the equation of the vertical line.'; }
        if (v[0] === T[0]) { bl.mark('bad', [1]); return 'The first number is right. The point is also on ' + le('y', -2) + '. What does that equation fix?'; }
        if (v[1] === T[1]) { bl.mark('bad', [0]); return 'The second number is right. The point is also on ' + le('x', 4) + '. What does that tell you about its ' + mx('x') + '-coordinate?'; }
        bl.mark('bad');
        if (Math.abs(v[0]) === 2 && Math.abs(v[1]) === 4) return 'Those are the right two distances, but ' + le('x', 4) + ' fixes the ' + mx('x') + '-coordinate, and that is written first. Then check each sign.';
        return 'The crossing point is on both lines. Every point on ' + le('x', 4) + ' has the same ' + mx('x') + '-coordinate. Start there, then do the same with ' + le('y', -2) + '.';
      },
      win: () => pt(T) + '. Being on ' + le('x', 4) + ' fixes the ' + mx('x') + '-coordinate at 4, and being on ' + le('y', -2) + ' fixes the ' + mx('y') + '-coordinate at −2.',
      won() {
        bl.mark('good'); bl.lock();
        pl.under(lineS(pl, X4) + lineS(pl, YM2, 'v')); pl.over(lineLab(pl, X4) + lineLab(pl, YM2, { left: true }));
        pl.fixed.push({ p: T, c: 'ok', t: '(4, −2)', dx: 10, dy: 18 }); pl.redraw();
      },
      solve() { bl.set(T); }
    };
  }
},

/* 6: is a point on a line? Then: which lines is it on? */ {
  prompt: 'Does the point ' + pt([5, 3]) + ' lie on the line ' + le('x', 3) + '?',
  sub: 'The point is not plotted. Use its coordinates.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [5, 3], c: 'ok', t: '(5, 3)' }] }, WIDE), pl => { pl.under(lineS(pl, X3) + route(pl, [5, 3])); pl.over(lineLab(pl, X3)); }), 16, [
    'In ' + pt([5, 3]) + ' the first number, 5, is the ' + mx('x') + '-coordinate. The 3 is the ' + mx('y') + '-coordinate.',
    le('x', 3) + ' needs an ' + mx('x') + '-coordinate of 3. This point is 5 across, so it sits 2 to the right of the line.'
  ]),
  then: {
    prompt: 'Which of these lines does ' + pt([5, 3]) + ' lie on? Choose every one.',
    why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [5, 3], c: 'ok', t: '(5, 3)' }] }, WIDE), pl => { pl.under(lineS(pl, { ax: 'x', v: 5 }) + lineS(pl, Y3, 'v')); pl.over(lineLab(pl, { ax: 'x', v: 5 }) + lineLab(pl, Y3, { left: true })); }), 16, [
      'The ' + mx('x') + '-coordinate is 5, so the point is on the vertical line ' + le('x', 5) + '.',
      'The ' + mx('y') + '-coordinate is 3, so it is also on the horizontal line ' + le('y', 3) + '. The point is where those two lines cross.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const ch = makeChoices(ctl, [le('x', 5), le('y', 5), le('y', 3), le('x', -5)], ctx, true);
      ch.node.classList.add('hv-four');
      return {
        check() {
          const s = ch.sel();
          if (s.length === 2 && s.includes(0) && s.includes(2)) return true;
          if (s.includes(1)) { ch.mark(1, 'bad'); return le('y', 5) + ' needs a ' + mx('y') + '-coordinate of 5. In ' + pt([5, 3]) + ', which number is the ' + mx('y') + '-coordinate?'; }
          if (s.includes(3)) { ch.mark(3, 'bad'); return 'Every point on ' + le('x', -5) + ' is to the left of the ' + mx('y') + '-axis. Check the sign of the first number in ' + pt([5, 3]) + '.'; }
          return 'That line is right, and there is one more. A point has two coordinates, and each one puts it on a line.';
        },
        win: () => pt([5, 3]) + ' is on ' + le('x', 5) + ', because its ' + mx('x') + '-coordinate is 5, and on ' + le('y', 3) + ', because its ' + mx('y') + '-coordinate is 3. It is where they cross.',
        won() {
          ch.mark(0, 'good'); ch.mark(2, 'good'); ch.lock();
          pl.under(lineS(pl, { ax: 'x', v: 5 }, 'k') + lineS(pl, Y3, 'k')); pl.over(lineLab(pl, { ax: 'x', v: 5 }) + lineLab(pl, Y3, { left: true }));
        },
        solve() { ch.set([0, 2]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(18rem,37vh)' }, WIDE));
    pl.under(lineS(pl, X3)); pl.over(lineLab(pl, X3));
    const ch = makeChoices(ctl, ['Yes, it is on the line', 'No, it is to the left of the line', 'No, it is to the right of the line'], ctx);
    ch.node.classList.add('hv-three');
    const why = [
      'The 3 in ' + pt([5, 3]) + ' is its second number. Which coordinate is that, and which coordinate does ' + le('x', 3) + ' fix?',
      'Right that it is not on the line. Its ' + mx('x') + '-coordinate is the first number in ' + pt([5, 3]) + '. Is that less than 3 or more than 3?',
      ''
    ];
    return {
      pl,
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'No. ' + le('x', 3) + ' needs an ' + mx('x') + '-coordinate of 3, but ' + pt([5, 3]) + ' has ' + mx('x') + '-coordinate 5. It is 2 to the right of the line.',
      won() { ch.mark(2, 'good'); ch.lock(); pl.fixed.push({ p: [5, 3], c: 'ok', t: '(5, 3)' }); pl.redraw(); },
      solve() { ch.set([2]); },
      recap: () => pt([5, 3]) + ' is not on ' + le('x', 3) + ': its ' + mx('x') + '-coordinate is 5.'
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A line splits the plane in two. <b>' + mx('x ≤ 2') + '</b> is every point on or to the left of the line ' + le('x', 2) + '. The line is included, so it is drawn <b>solid</b>.',
  sub: '<b>' + mx('x > 2') + '</b> is every point to the right. Points on the line have ' + mx('x') + ' exactly 2, so they are left out and the line is drawn <b>dashed</b>.',
  show(stage) {
    const o = { x: [-3, 6], y: [-3, 3], ux: 22 };
    const fig = (hi, dashed, cap) => '<figure class="hv-fig">' + regionPic(o, X2, hi, dashed) + '<figcaption>' + cap + '</figcaption></figure>';
    stage.append(h('<div class="hv-two">' + fig(false, false, mx('x ≤ 2') + ': solid, line included') + fig(true, true, mx('x > 2') + ': dashed, line left out') + '</div>'));
  }
},

/* 7: shade y > -1 */ {
  prompt: 'Shade the region ' + mx('y > −1') + '.',
  sub: 'Tap a side of the line to shade it. Then choose how the boundary line is drawn.',
  why: () => whyBox(regionPic(Object.assign({ fixed: [{ p: [2, 3], c: 'ok', t: '(2, 3)' }, { p: [3, -1], c: '', t: '(3, −1)', dx: 0, dy: 20 }] }, FULL), YM1, true, true), 16, [
    'Test a point above the line, like ' + pt([2, 3]) + ': its ' + mx('y') + '-coordinate is 3, and ' + mx('3 > −1') + ' is true. So the side above is shaded.',
    'A point on the line, like ' + pt([3, -1]) + ', has ' + mx('y') + '-coordinate exactly −1. ' + mx('−1 > −1') + ' is false, so the line is left out: dashed.'
  ]),
  build(stage, ctl, ctx) {
    const rg = makeRegion(stage, ctl, Object.assign({ h: 'min(20rem,43vh)' }, FULL), YM1, ctx);
    return {
      check() {
        const up = rg.side(), dashed = rg.style() === 'dashed';
        if (up && dashed) return true;
        if (!up && dashed) { rg.bad(0); return 'Test a point on your shaded side, like ' + pt([2, -4]) + '. Its ' + mx('y') + '-coordinate is −4. Is −4 greater than −1?'; }
        if (up) { rg.bad(1); return 'The side is right. Now the boundary: a point on the line has ' + mx('y') + '-coordinate exactly −1. Is −1 greater than −1?'; }
        rg.bad(0); rg.bad(1);
        return 'Two things to check. First test the origin: its ' + mx('y') + '-coordinate is 0. Is ' + mx('0 > −1') + ' true, and is the origin shaded? Then ask whether points on the line itself fit.';
      },
      win: () => mx('y > −1') + ' is every point above the line ' + le('y', -1) + '. The line is dashed because points on it have ' + mx('y') + ' exactly −1, and −1 is not greater than −1.',
      won() { rg.lock(); },
      solve() { rg.set(true, 'dashed'); }
    };
  }
},

/* 8: shade x <= -2 */ {
  prompt: 'Now shade the region ' + mx('x ≤ −2') + '.',
  why: () => whyBox(regionPic(Object.assign({ fixed: [{ p: [-5, 2], c: 'ok', t: '(−5, 2)', dx: 10, dy: -9 }, { p: [-2, -3], c: 'ok', t: '(−2, −3)', dx: -10, dy: 5 }] }, FULL), XM2, false, false), 16, [
    'Test a point to the left, like ' + pt([-5, 2]) + ': its ' + mx('x') + '-coordinate is −5, and ' + mx('−5 ≤ −2') + ' is true. Further left means smaller.',
    'A point on the line, like ' + pt([-2, -3]) + ', has ' + mx('x') + '-coordinate −2. ' + mx('−2 ≤ −2') + ' is true, so the line is part of the region: solid.'
  ]),
  build(stage, ctl, ctx) {
    const rg = makeRegion(stage, ctl, Object.assign({ h: 'min(20rem,43vh)' }, FULL), XM2, ctx);
    return {
      check() {
        const right = rg.side(), solid = rg.style() === 'solid';
        if (!right && solid) return true;
        if (right && solid) { rg.bad(0); return 'Test a point on your shaded side, like the origin. Its ' + mx('x') + '-coordinate is 0. Is 0 less than or equal to −2?'; }
        if (!right) { rg.bad(1); return 'The side is right. Now the boundary: a point on the line has ' + mx('x') + '-coordinate exactly −2. Is ' + mx('−2 ≤ −2') + ' true? What does that mean for the line?'; }
        rg.bad(0); rg.bad(1);
        return 'Two things to check. First test the origin: is ' + mx('0 ≤ −2') + ' true, and is the origin shaded? Then ask whether a point on the line itself fits ' + mx('x ≤ −2') + '.';
      },
      win: () => mx('x ≤ −2') + ' is the line ' + le('x', -2) + ' and everything to its left, where the ' + mx('x') + '-coordinates are −3, −4 and smaller. The line is solid because ' + mx('−2 ≤ −2') + ' is true.',
      won() { rg.lock(); },
      solve() { rg.set(false, 'solid'); }
    };
  }
},

/* 9: sort points by x > 1 */ {
  prompt: 'Which of these points are in the region ' + mx('x > 1') + '? Sort all five.',
  sub: 'Drag each point into a box, or tap a point and then tap a box.',
  why: () => whyBox(regionPic(Object.assign({ fixed: [{ p: [3, -2], c: 'ok', t: '(3, −2)' }, { p: [2, 0], c: 'ok', t: '(2, 0)', dx: 10, dy: -9 }, { p: [1, 4], c: '', t: '(1, 4)' },
    { p: [-2, 5], c: '', t: '(−2, 5)' }, { p: [0, 3], c: '', t: '(0, 3)', dx: -10, dy: -9 }] }, SORT_O), X1, true, true), 14, [
    'Only the ' + mx('x') + '-coordinate matters. 3 and 2 are greater than 1, so ' + pt([3, -2]) + ' and ' + pt([2, 0]) + ' are in the region, to the right of the line.',
    pt([1, 4]) + ' is on the dashed line: 1 is not greater than 1. ' + pt([0, 3]) + ' and ' + pt([-2, 5]) + ' have big ' + mx('y') + '-coordinates, but their ' + mx('x') + '-coordinates are 0 and −2.'
  ]),
  build(stage, ctl, ctx) {
    const items = [
      { p: [3, -2], bin: 'yes', say: 'Its ' + mx('x') + '-coordinate is the first number. The −2 is its ' + mx('y') + '-coordinate and plays no part here.' },
      { p: [1, 4], bin: 'no', say: 'Its ' + mx('x') + '-coordinate is exactly 1. Is 1 greater than 1?' },
      { p: [-2, 5], bin: 'no', say: 'The 5 is its ' + mx('y') + '-coordinate. Which number is its ' + mx('x') + '-coordinate, and is that greater than 1?' },
      { p: [2, 0], bin: 'yes', say: 'Its ' + mx('x') + '-coordinate is 2. Is 2 greater than 1?' },
      { p: [0, 3], bin: 'no', say: 'The 3 is its ' + mx('y') + '-coordinate. Which number is its ' + mx('x') + '-coordinate, and is that greater than 1?' }
    ];
    const place = items.map(() => 'tray');
    let sel = null, locked = false;
    const bins = h('<div class="bins hv-bins"><div class="bin" data-drop="yes"><button type="button" class="bin-h">In the region ' + mx('x > 1') + '</button><div class="bin-c"></div></div>' +
      '<div class="bin" data-drop="no"><button type="button" class="bin-h">Not in the region</button><div class="bin-c"></div></div></div>');
    const tray = h('<div class="chips" data-drop="tray"></div>');
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(11.5rem,25vh)' }, SORT_O));
    pl.under(shadeS(pl, X1, true) + lineS(pl, X1, 'dash')); pl.over(lineLab(pl, X1));
    stage.append(bins); ctl.append(tray);
    const hostOf = w => w === 'tray' ? tray : $('.bin[data-drop=' + w + '] .bin-c', bins);
    const chips = items.map((it, i) => {
      const c = h('<button type="button" class="chip">' + pt(it.p) + '</button>');
      c.onclick = () => { if (locked) return; sel = sel === i ? null : i; draw(); };
      draggable(c, { accept: ['yes', 'no', 'tray'], onDrop: t => move(i, t.getAttribute('data-drop')) });
      return c;
    });
    function move(i, where) {
      if (locked) return;
      place[i] = where; sel = null;
      chips.forEach(c => c.classList.remove('bad'));
      draw(); ctx.touch(place.every(p => p !== 'tray'));
    }
    function draw() {
      chips.forEach((c, i) => { const host = hostOf(place[i]); if (c.parentNode !== host) host.append(c); c.classList.toggle('sel', sel === i); });
    }
    bins.querySelectorAll('.bin').forEach(b => b.addEventListener('click', e => { if (!e.target.closest('.chip') && sel != null) move(sel, b.getAttribute('data-drop')); }));
    tray.addEventListener('click', e => { if (!e.target.closest('.chip') && sel != null) move(sel, 'tray'); });
    draw();
    return {
      check() {
        const wrong = items.map((it, i) => place[i] !== it.bin ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => chips[i].classList.add('bad'));
        const w = items[wrong[0]];
        return plural(wrong.length, 'point') + (wrong.length === 1 ? ' is' : ' are') + ' in the wrong box. Look at ' + pt(w.p) + '. ' + w.say;
      },
      win: () => 'Only ' + pt([3, -2]) + ' and ' + pt([2, 0]) + ' have an ' + mx('x') + '-coordinate greater than 1. ' + pt([1, 4]) + ' is on the boundary line itself, and ' + mx('x > 1') + ' leaves the line out.',
      won() {
        locked = true; chips.forEach(c => { c.classList.remove('sel', 'bad'); c.classList.add('good'); c.disabled = true; });
        items.forEach(it => pl.fixed.push({ p: it.p, c: it.bin === 'yes' ? 'ok' : '' })); pl.redraw();
      },
      solve() { items.forEach((it, i) => { place[i] = it.bin; }); sel = null; chips.forEach(c => c.classList.remove('bad')); draw(); }
    };
  }
},

/* 10: a rectangle from four lines. A point inside, then how many */ {
  prompt: 'Four lines make a rectangle: ' + le('x', 1) + ', ' + le('x', 4) + ', ' + le('y', 0) + ' and ' + le('y', 3) + '. Plot one point inside it.',
  sub: 'The lines are not drawn. Inside means between the lines, not on one.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [2, 1], c: 'ok', t: '(2, 1)' }] }, RECT), rectS), 15, [
    le('x', 1) + ' and ' + le('x', 4) + ' are vertical, so a point inside has an ' + mx('x') + '-coordinate between 1 and 4.',
    le('y', 0) + ' is the ' + mx('x') + '-axis and ' + le('y', 3) + ' is horizontal, so its ' + mx('y') + '-coordinate is between 0 and 3. One point that fits both is ' + pt([2, 1]) + '.'
  ]),
  then: {
    prompt: 'How many points with whole-number coordinates are strictly inside the rectangle?',
    sub: 'Strictly inside means not on any of the four lines.',
    why: () => whyBox(stillPlane(Object.assign({ fixed: INSIDE.map(p => ({ p, c: 'ok' })) }, RECT), rectS), 15, [
      'Between ' + le('x', 1) + ' and ' + le('x', 4) + ', the whole-number ' + mx('x') + '-coordinates are 2 and 3. Between ' + le('y', 0) + ' and ' + le('y', 3) + ', the ' + mx('y') + '-coordinates are 1 and 2.',
      'That gives ' + mx('2 × 2 = 4') + ' points: ' + INSIDE.map(pt).join(', ') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const ans = makeAnswer(ctl, 'Points strictly inside:', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 4) return true;
          ans.mark('bad');
          if (isNaN(v)) return 'Type a whole number, using digits only.';
          if (v === 16) return '16 counts every crossing in the rectangle, edges included. Leave out the points that are on any of the four lines.';
          if (v === 9) return '9 is the area: the number of squares inside. Count the points where gridlines cross instead.';
          if (v === 12) return '12 is the number of crossings on the edges. Count the crossings between the edges.';
          if (v === 8 || v === 6) return 'Some of the points in your count are on an edge. All four lines are edges: the two vertical ones and the two horizontal ones.';
          if (v === 1) return 'Your own point is one of them. Which other crossings are between all four lines?';
          if (v === 2) return 'Two whole numbers lie between 1 and 4, so there are two possible ' + mx('x') + '-coordinates. For each one, how many ' + mx('y') + '-coordinates lie between 0 and 3?';
          return 'Inside the rectangle, ' + mx('x') + ' is greater than 1 and less than 4. Which whole numbers is that? Then do the same for ' + mx('y') + ', between 0 and 3.';
        },
        win: () => '4 points. ' + mx('x') + ' can be 2 or 3 and ' + mx('y') + ' can be 1 or 2: ' + INSIDE.map(pt).join(', ') + '.',
        won() { ans.mark('good'); ans.lock(); pl.set([]); INSIDE.forEach(p => pl.fixed.push({ p, c: 'ok' })); pl.redraw(); },
        solve() { ans.set(4); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(18rem,38vh)' }, RECT), n => ctx.touch(n === 1));
    const inside = p => p[0] > 1 && p[0] < 4 && p[1] > 0 && p[1] < 3;
    return {
      pl,
      check() {
        const p = pl.pts()[0], x = p[0], y = p[1];
        if (inside(p)) return true;
        if (x >= 1 && x <= 4 && y >= 0 && y <= 3) {
          const e = x === 1 ? le('x', 1) : x === 4 ? le('x', 4) : y === 0 ? le('y', 0) : le('y', 3);
          return 'Your point is on the line ' + e + ', an edge of the rectangle. A point inside sits between the lines, not on one.';
        }
        if (x >= 0 && x <= 3 && y >= 1 && y <= 4) return 'Your point would fit if ' + le('x', 1) + ' and ' + le('x', 4) + ' ran across the grid. Which way does a line like ' + le('x', 1) + ' run, and which axis does it cross?';
        if (x < 1 || x > 4) return 'Your point is ' + spot(p) + '. The lines ' + le('x', 1) + ' and ' + le('x', 4) + ' are vertical. How far across must a point be to sit between them?';
        return 'Your point is ' + spot(p) + '. That is between ' + le('x', 1) + ' and ' + le('x', 4) + ', but the lines ' + le('y', 0) + ' and ' + le('y', 3) + ' are horizontal. How far up must a point be to sit between them?';
      },
      win: () => 'Your point ' + pt(pl.pts()[0]) + ' is inside: its ' + mx('x') + '-coordinate is between 1 and 4, and its ' + mx('y') + '-coordinate is between 0 and 3.',
      won() { pl.lock(); rectS(pl); },
      solve() { pl.set([[2, 1]]); },
      recap: () => 'Your point ' + pt(pl.pts()[0]) + ' is inside the rectangle made by ' + le('x', 1) + ', ' + le('x', 4) + ', ' + le('y', 0) + ' and ' + le('y', 3) + '.'
    };
  }
},

/* 11: choose the inequality for a shaded region */ {
  prompt: 'Which inequality describes the shaded region?',
  why: () => whyBox(regionPic(Object.assign({ fixed: [{ p: [3, -2], c: 'ok', t: '(3, −2)' }, { p: [-3, 2], c: '', t: '(−3, 2)', dx: 0, dy: -10 }] }, FULL), Y2, false, true), 16, [
    'The boundary is horizontal and crosses the ' + mx('y') + '-axis at 2, so it is the line ' + le('y', 2) + '. Shaded points such as ' + pt([3, -2]) + ' have ' + mx('y') + '-coordinates less than 2.',
    'The line is dashed, so points on it, such as ' + pt([-3, 2]) + ', are left out. That makes it ' + mx('y < 2') + ', not ' + mx('y ≤ 2') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(18rem,38vh)' }, FULL));
    pl.under(shadeS(pl, Y2, false) + lineS(pl, Y2, 'dash'));
    const ch = makeChoices(ctl, [mx('y ≤ 2'), mx('x < 2'), mx('y < 2'), mx('y > 2')], ctx);
    ch.node.classList.add('hv-four');
    const why = [
      'The letter and the side are right. Now look at how the boundary is drawn. Are points on the line part of the region?',
      mx('x < 2') + ' is everything to the left of a vertical line. This boundary runs across the grid. Which coordinate stays the same all the way along it?',
      '',
      'Test a shaded point, like the origin. Its ' + mx('y') + '-coordinate is 0. Is 0 greater than 2?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('y < 2') + '. The boundary is the horizontal line ' + le('y', 2) + ', the shading is below it, and the dashed line leaves out the points where ' + mx('y') + ' is exactly 2.',
      won() { ch.mark(2, 'good'); ch.lock(); pl.over(lineLab(pl, Y2)); },
      solve() { ch.set([2]); }
    };
  }
},

/* 12: wrap-up. Student explanations against the standard idea */ {
  prompt: 'Three students explain lines and regions. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [2, 3], c: '', t: '(2, 3)' }, { p: [4, 3], c: '', t: '(4, 3)' }, { p: [-1, -2], c: '', t: '(−1, −2)', dx: -10, dy: 5 }, { p: [-1, -5], c: '', t: '(−1, −5)', dx: -10, dy: 5 }] }, FULL),
    pl => { pl.under(lineS(pl, Y3) + lineS(pl, XM1, 'v')); pl.over(lineLab(pl, Y3, { left: true }) + lineLab(pl, XM1)); }), 15, [
    le('y', 3) + ' fixes the ' + mx('y') + '-coordinate, so the line runs across, through 3 on the ' + mx('y') + '-axis. ' + le('x', -1) + ' fixes the ' + mx('x') + '-coordinate, so it runs up and down.',
    'For a region, test a point on the boundary. If it makes the inequality true, the line is solid. If not, the line is dashed.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Noah', 'Lily'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + le('y', 3) + ' is a vertical line, because it goes through 3 on the ' + mx('y') + '-axis and the ' + mx('y') + '-axis is vertical.”', agree: false,
        hint: 'Name two points with ' + mx('y') + '-coordinate 3, like ' + pt([0, 3]) + ' and ' + pt([4, 3]) + '. Which way does the line through them run?',
        why: 'It does pass through 3 on the ' + mx('y') + '-axis, but it crosses the axis there. Every point is 3 up, so the line is horizontal.' },
      { who: who[1], say: '“On ' + le('x', -1) + ' every point has ' + mx('x') + '-coordinate −1, like ' + pt([-1, 0]) + ' and ' + pt([-1, 5]) + '. So the line is vertical.”', agree: true,
        hint: 'Check Noah’s two points. Do both fit ' + le('x', -1) + ', and which way does the line through them run?',
        why: 'The ' + mx('x') + '-coordinate is fixed and the ' + mx('y') + '-coordinate is free, so the line runs up and down.' },
      { who: who[2], say: '“For ' + mx('x > 2') + ' the boundary line is solid, because the line ' + le('x', 2) + ' is where the region starts.”', agree: false,
        hint: 'Is the point ' + pt([2, 0]) + ' part of ' + mx('x > 2') + '? Is 2 greater than 2?',
        why: 'Points on the line have ' + mx('x') + ' exactly 2, and ' + mx('2 > 2') + ' is false. The line is left out, so it is dashed. Solid is for ≤, where the line is included.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Noah has it: the letter in the equation is the coordinate that stays fixed. ' + le('y', 3) + ' is horizontal, ' + le('x', -1) + ' is vertical, and ' + mx('x > 2') + ' has a dashed boundary.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'A ship’s path'], [2, 'Horizontal or vertical'], [5, 'Points on lines'], [8, 'Either side of a line'], [11, 'Regions'], [13, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The letter in the equation is the coordinate that stays fixed.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const BLUE = '#2F6FED', PURPLE = '#8A2BB8';
  const ico = inner => '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3V37M3 20H37" fill="none" stroke="#2B2D2F" stroke-width="1.5"/>' + inner + '</svg>';
  const ln = (d, c, more) => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="3"' + (more || '') + '/>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + ico(ln('M3 10H37', BLUE)) + '</span><span>' + le('y', 3) + ' is a horizontal line. Every point on it has ' + mx('y') + '-coordinate 3, and it crosses the ' + mx('y') + '-axis at 3.</span></li>' +
    '<li><span class="art">' + ico(ln('M28 3V37', BLUE)) + '</span><span>' + le('x', 2) + ' is a vertical line. Every point on it has ' + mx('x') + '-coordinate 2, and it crosses the ' + mx('x') + '-axis at 2.</span></li>' +
    '<li><span class="art">' + ico(ln('M32 3V37', BLUE) + ln('M3 27H37', PURPLE) + '<circle cx="32" cy="27" r="3.5" fill="#2B2D2F"/>') + '</span><span>The lines ' + le('x', 4) + ' and ' + le('y', -2) + ' cross at ' + pt([4, -2]) + ', the one point that is on both.</span></li>' +
    '<li><span class="art">' + ico('<rect x="3" y="3" width="25" height="34" fill="' + BLUE + '" fill-opacity=".2"/>' + ln('M28 3V37', BLUE)) + '</span><span>' + mx('x ≤ 2') + ' includes its boundary line, so the line is solid. ' + mx('x > 2') + ' leaves it out, so the line is dashed. Test a point to check the side.</span></li></ul>'));
}
