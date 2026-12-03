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
// The right-hand side of a rule from its two numbers: 2x + 1, −x + 3, 0x + 2.
const linBody = (m, c) => (m === 1 ? '' : m === -1 ? '−' : nf(m)) + XV + (c > 0 ? ' + ' + c : c < 0 ? ' − ' + (-c) : '');
const lin = (m, c) => M(YV + ' = ' + linBody(m, c));
const linText = (m, c) => 'y = ' + (m === 1 ? '' : m === -1 ? '−' : nf(m)) + 'x' + (c > 0 ? ' + ' + c : c < 0 ? ' − ' + (-c) : '');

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

// A slider for m or c. The letter sits beside the slider, never on the line.
function makeSl(host, name, min, max, value, onInput) {
  const row = h('<div class="slider"><label for="si-sl-' + name + '"><span class="m"><i>' + name + '</i> = <span class="si-val">' + nf(value) + '</span></span></label>' +
    '<span class="end">' + nf(min) + '</span><input id="si-sl-' + name + '" type="range" min="' + min + '" max="' + max + '" step="1" value="' + value + '"><span class="end">' + nf(max) + '</span></div>');
  const inp = $('input', row), out = $('.si-val', row);
  const paint = () => { out.textContent = nf(+inp.value); inp.style.setProperty('--fill', ((inp.value - min) / (max - min) * 100) + '%'); };
  inp.addEventListener('input', () => { paint(); onInput(+inp.value); });
  paint();
  host.append(row);
  return { set(v) { inp.value = v; paint(); }, lock() { inp.disabled = true; } };
}

// The line lab: a plane with a live blue line y = mx + c, its rule printed beside it, and a slider for each of m and c
// that the student may change. A value with no slider is shown in place in the rule.
// o: { m, c: starting values, sl: 'mc' | 'm' | 'c' | '', fixed: points to draw, h, line: false (no line yet), eq: HTML shown instead of the rule }
function makeLab(host, o, onChange) {
  const duo = h('<div class="si-duo"></div>'), side = h('<div class="si-side"><div class="si-eq" aria-live="polite"></div></div>');
  host.append(duo);
  const pl = makePlane(duo, Object.assign({ still: true, plain: true, h: o.h || 'min(20rem,46vh)', fixed: o.fixed || [] }, BOX));
  duo.append(side);
  pl.under('<g class="si-gh"></g><g class="si-dyn"></g>');
  const dyn = $('.si-dyn', pl.svg), gh = $('.si-gh', pl.svg), eqEl = $('.si-eq', side);
  let m = o.m, c = o.c, on = o.line !== false;
  const sl = {};
  function draw() {
    dyn.innerHTML = on ? lineSeg(pl, BOX, m, c) : '';
    eqEl.innerHTML = on ? '<small>Your line</small>' + lin(m, c) : (o.eq || '');
    pl.svg.setAttribute('aria-label', on ? 'Graph of the line ' + linText(m, c) : 'An empty coordinate grid');
  }
  function sliders(which) {
    if (which.includes('m') && !sl.m) sl.m = makeSl(side, 'm', -3, 3, m, v => { m = v; draw(); if (onChange) onChange(); });
    if (which.includes('c') && !sl.c) sl.c = makeSl(side, 'c', -5, 5, c, v => { c = v; draw(); if (onChange) onChange(); });
  }
  sliders(o.sl || '');
  draw();
  return {
    pl, sliders,
    m: () => m, c: () => c,
    set(a, b) { m = a; c = b; on = true; if (sl.m) sl.m.set(a); if (sl.c) sl.c.set(b); draw(); },
    lock() { if (sl.m) sl.m.lock(); if (sl.c) sl.c.lock(); },
    ghost(a, b) { gh.innerHTML = lineSeg(pl, BOX, a, b, 'gh'); },
    // Recolour fixed points (for example green once the line passes through them) or add new ones.
    mark(cls, extra) { pl.fixed.forEach(f => { if (f.c !== 'fx') f.c = cls; }); (extra || []).forEach(f => pl.fixed.push(f)); pl.redraw(); draw(); }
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
const DIGITS = 'Type a whole number, using digits only.';
const tilt = m => m > 0 ? 'climbs ' + m : m < 0 ? 'falls ' + (-m) : 'stays level';
const MINI = { x: [-4, 4], y: [-4, 4], ux: 22 };                 // the small graphs on the matching card

const cards = [

/* 1: hook */ {
  prompt: 'Set ' + PM + ' and ' + PC + ' so the line passes through ' + pt([0, 1]) + ' and ' + pt([2, 5]) + '.',
  sub: 'A taxi fare is a straight line: a flag fall, then a steady rate for each kilometre. Two numbers set the whole line. Drag each slider and watch what it does.',
  why: () => whyBox(graph({ fixed: [{ p: [0, 1], c: 'ok', t: '(0, 1)', dx: 10, dy: 17 }, { p: [2, 5], c: 'ok', t: '(2, 5)', dx: 10, dy: 14 }] }, [[2, 1]]), 15, [
    'The sliders that work are ' + M('<i>m</i> = 2') + ' and ' + M('<i>c</i> = 1') + ', giving ' + lin(2, 1) + '. When ' + M(XV + ' = 0') + ', ' + M(YV + ' = 2 × 0 + 1 = 1') + ', so the line passes through ' + pt([0, 1]) + '.',
    'When ' + M(XV + ' = 2') + ', ' + M(YV + ' = 2 × 2 + 1 = 5') + ', so it passes through ' + pt([2, 5]) + ' as well.'
  ]),
  build(stage, ctl, ctx) {
    const lab = makeLab(stage, { m: 1, c: 0, sl: 'mc', fixed: [{ p: [0, 1], c: '', t: '(0, 1)', dx: 10, dy: 17 }, { p: [2, 5], c: '', t: '(2, 5)', dx: 10, dy: 14 }] }, () => ctx.touch(true));
    return {
      check() {
        const m = lab.m(), c = lab.c(), at2 = 2 * m + c;
        if (m === 2 && c === 1) return true;
        if (m === 1 && c === 2) return 'Your line crosses the ' + mx('y') + '-axis at 2, so it misses ' + pt([0, 1]) + '. Move one slider at a time and watch that crossing: which slider sets it?';
        if (c === 1) return 'Your line passes through ' + pt([0, 1]) + '. But when ' + M(XV + ' = 2') + ' it is at height ' + nf(at2) + ', and the second point is at height 5. Which slider tilts the line without moving it off ' + pt([0, 1]) + '?';
        if (at2 === 5) return 'Your line passes through ' + pt([2, 5]) + ', but it crosses the ' + mx('y') + '-axis at ' + nf(c) + ', so it misses ' + pt([0, 1]) + '. Fix that crossing first, then tilt the line.';
        if (m === 2) return 'Your line climbs at the right rate, but it is ' + Math.abs(c - 1) + (c > 1 ? ' too high' : ' too low') + ' at both points. Which slider slides the whole line up or down?';
        return 'When ' + M(XV + ' = 0') + ' your line is at height ' + nf(c) + ', but ' + pt([0, 1]) + ' is at height 1. Start there: which slider moves the place where the line crosses the ' + mx('y') + '-axis?';
      },
      win: () => lin(2, 1) + ' passes through both points: 2 × 0 + 1 = 1 and 2 × 2 + 1 = 5. One slider slid the line and the other tilted it. Next, take them one at a time.',
      won() { lab.lock(); lab.mark('ok'); },
      solve() { lab.set(2, 1); }
    };
  }
},

/* 2: only c */ {
  prompt: 'Now only ' + PC + ' moves. Slide the line so it passes through ' + pt([0, -3]) + '.',
  sub: PM + ' stays at 2.',
  why: () => whyBox(graph({ fixed: [{ p: [0, -3], c: 'ok', t: '(0, −3)', dx: 10, dy: 17 }] }, [[2, -3]]), 15, [
    'On the ' + mx('y') + '-axis, ' + M(XV + ' = 0') + '. Then ' + M('2' + XV) + ' is 0, so ' + mx('y') + ' is just ' + PC + '.',
    'With ' + M('<i>c</i> = −3') + ': ' + M(YV + ' = 2 × 0 − 3 = −3') + '. The line crosses the ' + mx('y') + '-axis at ' + pt([0, -3]) + '.'
  ]),
  then: {
    prompt: 'You changed ' + PC + ' from 1 to −3. The grey dashed line shows where the line was. What changed?',
    why: () => whyBox(graph({}, [[2, 1, 'gh'], [2, -3]], pl => pl.under(step(pl, [-3, -5], 2) + step(pl, [2, 1], 2))), 15, [
      'Step 1 across on each line. The grey line climbs 2, from ' + pt([-3, -5]) + ' to ' + pt([-2, -3]) + '. The blue line climbs 2 as well, from ' + pt([2, 1]) + ' to ' + pt([3, 3]) + '.',
      'Both rules multiply ' + mx('x') + ' by 2, so both lines are equally steep. Changing ' + PC + ' from 1 to −3 moved every point down 4.'
    ]),
    build(stage, ctl, ctx, p1) {
      const lab = p1.lab;
      lab.ghost(2, 1);
      const ch = makeChoices(ctl, ['The line slid down 4 and got steeper', 'The line slid down 4. Its steepness stayed the same', 'The line slid down 4 and got less steep', 'The line turned to slope the other way'], ctx);
      const why = [
        'Check with the grid. From ' + pt([0, 1]) + ' on the grey line, step 1 across: how far up to meet the line again? Now do the same from ' + pt([0, -3]) + ' on the blue line.',
        '',
        'Pick a point on each line and step 1 across. Count how far each line climbs. Is the blue climb really smaller?',
        'Both lines go up from left to right. Sloping the other way would mean going down as ' + mx('x') + ' goes up.'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => 'Both lines climb 2 for every 1 across, so they are equally steep. Changing ' + PC + ' slides the whole line up or down. It does not tilt it.',
        won() { ch.mark(1, 'good'); ch.lock(); lab.pl.under(step(lab.pl, [-3, -5], 2) + step(lab.pl, [2, 1], 2)); },
        solve() { ch.set([1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const lab = makeLab(stage, { m: 2, c: 1, sl: 'c', h: 'min(15rem,32vh)', fixed: [{ p: [0, -3], c: '', t: '(0, −3)', dx: 10, dy: 17 }] }, () => ctx.touch(true));
    return {
      lab,
      check() {
        const c = lab.c();
        if (c === -3) return true;
        if (c === 3) return 'Your line crosses the ' + mx('y') + '-axis at 3, above the ' + mx('x') + '-axis. ' + pt([0, -3]) + ' is below it.';
        return 'Your line crosses the ' + mx('y') + '-axis at ' + nf(c) + '. The point ' + pt([0, -3]) + ' is ' + (c > -3 ? 'lower' : 'higher') + ' than that. Keep sliding.';
      },
      win: () => lin(2, -3) + ' crosses the ' + mx('y') + '-axis at −3, exactly the value of ' + PC + '.',
      won() { lab.lock(); lab.mark('ok'); },
      solve() { lab.set(2, -3); },
      recap: () => 'With ' + M('<i>c</i> = −3') + ', the line ' + lin(2, -3) + ' passes through ' + pt([0, -3]) + '.'
    };
  }
},

/* 3: read c from a graph */ {
  prompt: 'This line is ' + M(YV + ' = 2' + XV + ' + <i>c</i>') + '. What is ' + PC + '?',
  why: () => whyBox(graph({ fixed: [{ p: [0, 4], c: 'ok', t: '(0, 4)', dx: 10, dy: 17 }] }, [[2, 4]]), 15, [
    'Every point on the ' + mx('y') + '-axis has ' + M(XV + ' = 0') + '. Put that into the rule: ' + M(YV + ' = 2 × 0 + <i>c</i> = <i>c</i>') + '.',
    'This line crosses the ' + mx('y') + '-axis at ' + pt([0, 4]) + ', so ' + M('<i>c</i> = 4') + ' and the rule is ' + lin(2, 4) + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = h('<div class="si-pic">' + graph({ h: 'min(19rem,44vh)' }, [[2, 4]]) + '</div>');
    stage.append(pic);
    const ans = makeAnswer(ctl, M('<i>c</i> ='), ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 4) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 2) return '2 is the number multiplying ' + mx('x') + ': the line climbs 2 for each 1 across. On the last card, what did the ' + PC + ' slider move?';
        if (v === 6) return '6 is the height of the line when ' + M(XV + ' = 1') + '. ' + PC + ' is the height when ' + M(XV + ' = 0') + '.';
        if (v === 0) return 'If ' + PC + ' were 0, the line would pass through the origin. This line crosses the ' + mx('y') + '-axis somewhere else.';
        return 'Find the point where the line crosses the ' + mx('y') + '-axis. How high is it?';
      },
      win: () => M('<i>c</i> = 4') + '. The line crosses the ' + mx('y') + '-axis at ' + pt([0, 4]) + ', and when ' + M(XV + ' = 0') + ' the rule gives 2 × 0 + 4 = 4.',
      won() { ans.mark('good'); ans.lock(); pic.innerHTML = graph({ h: 'min(19rem,44vh)', fixed: [{ p: [0, 4], c: 'ok', t: '(0, 4)', dx: 10, dy: 17 }] }, [[2, 4]]); },
      solve() { ans.set(4); }
    };
  }
},

/* 4: only m, steepness */ {
  prompt: 'Now only ' + PM + ' moves. Make the line climb 3 units for every 1 unit across.',
  sub: PC + ' stays at 1.',
  why: () => whyBox(graph({ fixed: [{ p: [0, 1], c: 'fx' }, { p: [1, 4], c: 'ok', t: '(1, 4)', dx: 10, dy: -9 }] }, [[3, 1]], pl => pl.under(step(pl, [0, 1], 3))), 15, [
    'When ' + M(XV + ' = 0') + ', ' + M(YV + ' = 3 × 0 + 1 = 1') + '. When ' + M(XV + ' = 1') + ', ' + M(YV + ' = 3 × 1 + 1 = 4') + '. That is a climb of 3.',
    'Each extra 1 in ' + mx('x') + ' adds one more lot of ' + PM + ' to ' + mx('y') + '. So ' + M('<i>m</i> = 3') + ' climbs 3 for every 1 across.'
  ]),
  build(stage, ctl, ctx) {
    const lab = makeLab(stage, { m: 1, c: 1, sl: 'm', fixed: [{ p: [0, 1], c: 'fx' }] }, () => ctx.touch(true));
    return {
      check() {
        const m = lab.m();
        if (m === 3) return true;
        if (m < 0) return 'Your line goes down as ' + mx('x') + ' goes up. Climbing means going up from left to right.';
        if (m === 0) return 'Your line is level: it does not climb at all.';
        return 'From ' + pt([0, 1]) + ', step 1 across. Your line is then at height ' + (m + 1) + ', a climb of ' + m + '. Tilt it until that climb is 3.';
      },
      win: () => lin(3, 1) + ' climbs 3 for each 1 across: from ' + pt([0, 1]) + ' to ' + pt([1, 4]) + '. The line tilted about ' + pt([0, 1]) + '. It did not slide.',
      won() { lab.lock(); lab.pl.under(step(lab.pl, [0, 1], 3)); },
      solve() { lab.set(3, 1); }
    };
  }
},

/* 5: only m, negative */ {
  prompt: 'Still only ' + PM + '. Make the line pass through ' + pt([2, -3]) + '.',
  sub: PC + ' stays at 1.',
  why: () => whyBox(graph({ fixed: [{ p: [0, 1], c: 'fx' }, { p: [1, -1], c: 'fx' }, { p: [2, -3], c: 'ok', t: '(2, −3)', dx: -10, dy: 5 }] }, [[-2, 1]], pl => pl.under(step(pl, [2, -3], -2))), 15, [
    'From ' + pt([0, 1]) + ' the line has to drop 4 in 2 steps across, so 2 down for each step: 1, then −1, then −3. That is ' + M('<i>m</i> = −2') + '.',
    'Check ' + pt([2, -3]) + ' in ' + lin(-2, 1) + ': ' + M('−2 × 2 + 1 = −4 + 1 = −3') + '. One more step across takes the line down 2 again, to ' + pt([3, -5]) + '.'
  ]),
  build(stage, ctl, ctx) {
    const lab = makeLab(stage, { m: 3, c: 1, sl: 'm', fixed: [{ p: [0, 1], c: 'fx' }, { p: [2, -3], c: '', t: '(2, −3)', dx: -10, dy: 5 }] }, () => ctx.touch(true));
    return {
      check() {
        const m = lab.m();
        if (m === -2) return true;
        if (m > 0) return 'Your line climbs to the right, but ' + pt([2, -3]) + ' is lower than ' + pt([0, 1]) + '. The line has to fall as ' + mx('x') + ' goes up. Try the other half of the slider.';
        if (m === 0) return 'Your line is level at height 1. It has to fall to reach ' + pt([2, -3]) + '.';
        return 'When ' + M(XV + ' = 2') + ' your line is at height ' + nf(2 * m + 1) + ', but the point is at height −3. Your line falls ' + (m === -1 ? 'too slowly.' : 'too fast.');
      },
      win: () => lin(-2, 1) + ' falls 2 for each 1 across: ' + pt([0, 1]) + ', ' + pt([1, -1]) + ', ' + pt([2, -3]) + '. A negative ' + PM + ' makes the line slope down from left to right.',
      won() { lab.lock(); lab.mark('ok', [{ p: [1, -1], c: 'fx' }]); lab.pl.under(step(lab.pl, [2, -3], -2)); },
      solve() { lab.set(-2, 1); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'In ' + GEN + ', ' + PC + ' is the <b>' + mx('y') + '-intercept</b>: where the line crosses the ' + mx('y') + '-axis. ' + PM + ' is the <b>gradient</b>: how much ' + mx('y') + ' changes when ' + mx('x') + ' goes up by 1.',
  sub: 'This is ' + lin(2, 1) + ': ' + mx('y') + '-intercept 1, gradient 2. A negative gradient slopes down.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + graph({ fixed: [{ p: [0, 1], c: '', t: '(0, 1)', dx: 10, dy: 17 }] }, [[2, 1]], pl => pl.under(step(pl, [1, 3], 2))) + '</div>'));
  }
},

/* 6: read m from a graph */ {
  prompt: 'This line is ' + M(YV + ' = <i>m</i>' + XV + ' + 3') + '. What is ' + PM + '?',
  why: () => whyBox(graph({ fixed: [{ p: [0, 3], c: 'fx' }, { p: [1, 5], c: 'ok', t: '(1, 5)', dx: 10, dy: -9 }] }, [[2, 3]], pl => pl.under(step(pl, [0, 3], 2))), 15, [
    'Start at the ' + mx('y') + '-intercept, ' + pt([0, 3]) + '. Step 1 across and the line is at ' + pt([1, 5]) + ': it climbed 2, so ' + M('<i>m</i> = 2') + '.',
    'Check with the rule ' + lin(2, 3) + ': ' + M('2 × 1 + 3 = 5') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = h('<div class="si-pic">' + graph({ h: 'min(19rem,44vh)' }, [[2, 3]]) + '</div>');
    stage.append(pic);
    const ans = makeAnswer(ctl, M('<i>m</i> ='), ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 2) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 3) return '3 is where the line crosses the ' + mx('y') + '-axis. That is ' + PC + ', and it is already in the rule. ' + PM + ' is the gradient: step 1 across and count the climb.';
        if (v === 1) return '1 is the step across. How far does the line climb during that step?';
        if (v === 0) return 'A gradient of 0 would mean no climb at all. This line climbs as ' + mx('x') + ' goes up.';
        if (v === 5) return '5 is the height of the line when ' + M(XV + ' = 1') + '. The gradient is how far it climbed to get there from ' + pt([0, 3]) + '.';
        return 'Start at ' + pt([0, 3]) + '. Step 1 across, then count how far up you go to meet the line again.';
      },
      win: () => M('<i>m</i> = 2') + ': from ' + pt([0, 3]) + ' the line climbs to ' + pt([1, 5]) + '. The 3 is the ' + mx('y') + '-intercept, not the gradient.',
      won() { ans.mark('good'); ans.lock(); pic.innerHTML = graph({ h: 'min(19rem,44vh)', fixed: [{ p: [0, 3], c: 'fx' }] }, [[2, 3]], pl => pl.under(step(pl, [0, 3], 2))); },
      solve() { ans.set(2); }
    };
  }
},

/* 7: m = 0 */ {
  prompt: 'Both sliders are back. Make the line pass through ' + pt([-3, 2]) + ' and ' + pt([4, 2]) + '.',
  why: () => whyBox(graph({ fixed: [{ p: [-3, 2], c: 'ok', t: '(−3, 2)', dx: 10, dy: -9 }, { p: [4, 2], c: 'ok', t: '(4, 2)', dx: -10, dy: -9 }] }, [[0, 2]]), 15, [
    'With ' + M('<i>m</i> = 0') + ' the rule is ' + lin(0, 2) + '. But ' + M('0 × ' + XV) + ' is 0 for every ' + mx('x') + ', so ' + M(YV + ' = 2') + ' at every point: ' + pt([-3, 2]) + ', ' + pt([0, 2]) + ', ' + pt([4, 2]) + '.',
    'A gradient of 0 means no climb and no fall. The rule shrinks to ' + M(YV + ' = <i>c</i>') + ', a horizontal line through ' + M('(0, <i>c</i>)') + '.'
  ]),
  build(stage, ctl, ctx) {
    const lab = makeLab(stage, { m: 1, c: -1, sl: 'mc', fixed: [{ p: [-3, 2], c: '', t: '(−3, 2)', dx: 10, dy: -9 }, { p: [4, 2], c: '', t: '(4, 2)', dx: -10, dy: -9 }] }, () => ctx.touch(true));
    return {
      check() {
        const m = lab.m(), c = lab.c();
        if (m === 0 && c === 2) return true;
        if (m === 0) return 'Your line is level, but at height ' + nf(c) + '. Slide it to the height of the two points.';
        if (c === 2) return 'Your line crosses the ' + mx('y') + '-axis at the right height, but it ' + tilt(m) + ' for each 1 across. The two points are at the same height. What gradient gives no climb and no fall?';
        return 'Both points are at height 2, so the line cannot climb or fall between them. Your line ' + tilt(m) + ' for each 1 across. Deal with the gradient first.';
      },
      win: () => 'With ' + M('<i>m</i> = 0') + ' the rule is ' + lin(0, 2) + ', which is just ' + M(YV + ' = 2') + '. ' + mx('y') + ' stays at 2 whatever ' + mx('x') + ' is, so the line is horizontal.',
      won() { lab.lock(); lab.mark('ok'); },
      solve() { lab.set(0, 2); }
    };
  }
},

/* 8: match rules to graphs */ {
  prompt: 'Match each rule to its graph.',
  sub: 'Drag each rule under a graph, or tap a rule and then a graph.',
  why: () => '<div class="si-trio">' + [['A', -1, 3, 'crosses at 3, falls 1 per step'], ['B', 0.5, -2, 'crosses at −2, climbs 0.5 per step'], ['C', 2, 1, 'crosses at 1, climbs 2 per step']]
      .map(t => '<figure><b>Graph ' + t[0] + '</b>' + graph(Object.assign({ h: '8.5rem', fixed: [{ p: [0, t[2]], c: 'ok' }] }, MINI), [[t[1], t[2]]]) + '<figcaption>' + lin(t[1], t[2]) + '<br>' + t[3] + '</figcaption></figure>').join('') + '</div>' +
    '<div class="wy-t"><p>Read ' + PC + ' first: it is where the line crosses the ' + mx('y') + '-axis. The crossings are at 3, −2 and 1, and that alone sorts the three graphs.</p>' +
    '<p>Then check ' + PM + '. Graph A falls, so its gradient is negative. Graph B climbs 1 for every 2 across, which is 0.5 for each 1 across. Graph C climbs 2 for each 1 across.</p></div>',
  build(stage, ctl, ctx) {
    const NAME = ['A', 'B', 'C'];
    const graphs = [{ m: -1, c: 3 }, { m: 0.5, c: -2 }, { m: 2, c: 1 }];
    const rules = [{ m: 2, c: 1, t: 2 }, { m: -1, c: 3, t: 0 }, { m: 0.5, c: -2, t: 1 }];
    const place = rules.map(() => 'tray');
    let sel = null, locked = false;
    const bins = h('<div class="bins si-three">' + graphs.map((g, k) => '<div class="bin" data-drop="s' + k + '"><span class="si-bt">Graph ' + NAME[k] + '</span>' +
      graph(Object.assign({ h: 'min(12.5rem,29vh)', label: 'Graph ' + NAME[k] + ': a line crossing the y-axis at ' + nf(g.c) + (g.m < 0 ? ', sloping down' : ', sloping up') }, MINI), [[g.m, g.c]]) + '<div class="bin-c"></div></div>').join('') + '</div>');
    const tray = h('<div class="chips" data-drop="tray"></div>');
    stage.append(bins); ctl.append(tray);
    const hostOf = w => w === 'tray' ? tray : $('.bin[data-drop=' + w + '] .bin-c', bins);
    const chips = rules.map((r, i) => {
      const c = h('<button type="button" class="chip">' + lin(r.m, r.c) + '</button>');
      c.onclick = () => { if (locked) return; sel = sel === i ? null : i; draw(); };
      draggable(c, { accept: ['s0', 's1', 's2', 'tray'], onDrop: t => move(i, t.getAttribute('data-drop')) });
      return c;
    });
    function move(i, where) {
      if (locked) return;
      if (where !== 'tray') place.forEach((p, j) => { if (p === where && j !== i) place[j] = 'tray'; });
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
        const wrong = rules.map((r, i) => place[i] !== 's' + r.t ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => chips[i].classList.add('bad'));
        const r = rules[wrong[0]], k = +place[wrong[0]].slice(1), g = graphs[k];
        return 'Graph ' + NAME[k] + ' crosses the ' + mx('y') + '-axis at ' + nf(g.c) + ' and slopes ' + (g.m < 0 ? 'down' : 'up') + '. Now look at ' + lin(r.m, r.c) + ': which number is its ' + mx('y') + '-intercept' +
          ((r.m < 0) !== (g.m < 0) ? ', and is its gradient positive or negative?' : '?');
      },
      win: () => 'A is ' + lin(-1, 3) + ': it crosses at 3 and slopes down. B is ' + lin(0.5, -2) + ': it crosses at −2 and climbs gently. C is ' + lin(2, 1) + ': it crosses at 1 and climbs 2 for each 1 across.',
      won() { locked = true; chips.forEach(c => { c.classList.remove('sel'); c.classList.add('good'); }); },
      solve() { rules.forEach((r, i) => { place[i] = 's' + r.t; }); sel = null; chips.forEach(c => c.classList.remove('bad')); draw(); }
    };
  }
},

/* 9: predict, then test */ {
  prompt: 'Predict before you test. What will the line ' + lin(-2, 3) + ' look like?',
  why: () => whyBox(graph({ label: 'An empty grid with the point (0, 3) marked', fixed: [{ p: [0, 3], c: 'ok', t: '(0, 3)', dx: -22, dy: 5 }] }, [], pl => pl.under(step(pl, [0, 3], -2))), 15, [
    'Match ' + lin(-2, 3) + ' with ' + GEN + ': ' + M('<i>m</i> = −2') + ' and ' + M('<i>c</i> = 3') + '.',
    M('<i>c</i> = 3') + ' puts the ' + mx('y') + '-intercept at ' + pt([0, 3]) + '. ' + M('<i>m</i> = −2') + ' is negative, so ' + mx('y') + ' goes down 2 each time ' + mx('x') + ' goes up 1.'
  ]),
  then: {
    prompt: 'Now test your prediction. Set the sliders to draw ' + lin(-2, 3) + '.',
    why: () => whyBox(graph({ fixed: [{ p: [0, 3], c: 'ok', t: '(0, 3)', dx: -22, dy: 5 }] }, [[-2, 3]], pl => pl.under(step(pl, [0, 3], -2) + step(pl, [1, 1], -2))), 15, [
      'When ' + M(XV + ' = 0') + ', ' + M(YV + ' = −2 × 0 + 3 = 3') + ': the line crosses the ' + mx('y') + '-axis at 3.',
      'When ' + M(XV + ' = 1') + ', ' + M(YV + ' = −2 + 3 = 1') + '. When ' + M(XV + ' = 2') + ', ' + M(YV + ' = −4 + 3 = −1') + '. Down 2 for each 1 across.'
    ]),
    build(stage, ctl, ctx, p1) {
      const lab = p1.lab;
      lab.set(1, 0);
      lab.sliders('mc');
      return {
        check() {
          const m = lab.m(), c = lab.c();
          if (m === -2 && c === 3) return true;
          if (m === 3 && c === -2) return 'Your sliders have the two numbers in each other’s places. In ' + lin(-2, 3) + ', which number multiplies ' + mx('x') + '? That one is ' + PM + '.';
          if (m === 2 && c === 3) return 'Your line is ' + lin(2, 3) + '. Check the sign of the number multiplying ' + mx('x') + '.';
          if (c === 3) return PC + ' is right. Now compare the number multiplying ' + mx('x') + ' in your rule with the one in ' + lin(-2, 3) + '.';
          if (m === -2) return PM + ' is right. Now compare the number added on the end of your rule with the one in ' + lin(-2, 3) + '.';
          return 'Your line is ' + lin(m, c) + '. Compare it with ' + lin(-2, 3) + ', one number at a time.';
        },
        win: () => 'It crosses the ' + mx('y') + '-axis at 3 and falls 2 for each 1 across, as predicted: ' + pt([0, 3]) + ', ' + pt([1, 1]) + ', ' + pt([2, -1]) + '.',
        won() { lab.lock(); lab.mark('ok', [{ p: [0, 3], c: 'ok', t: '(0, 3)', dx: -22, dy: 5 }]); lab.pl.under(step(lab.pl, [0, 3], -2)); },
        solve() { lab.set(-2, 3); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const lab = makeLab(stage, { m: 1, c: 0, line: false, h: 'min(15rem,33vh)', eq: '<small>The rule to predict</small>' + lin(-2, 3) }, () => ctx.touch(true));
    const ch = makeChoices(ctl, ['It crosses the ' + mx('y') + '-axis at −2 and slopes up', 'It crosses the ' + mx('y') + '-axis at 3 and slopes up', 'It crosses the ' + mx('y') + '-axis at 3 and slopes down', 'It crosses the ' + mx('y') + '-axis at −2 and slopes down'], ctx);
    const why = [
      'That uses −2 as the ' + mx('y') + '-intercept and 3 as the gradient. Compare with ' + GEN + ': which number multiplies ' + mx('x') + '?',
      'The ' + mx('y') + '-intercept is right. Now look at the gradient, the number multiplying ' + mx('x') + '. What does its sign tell you?',
      '',
      'The direction is right. But −2 multiplies ' + mx('x') + ', so it is the gradient, not the ' + mx('y') + '-intercept. Which number is ' + PC + '?'
    ];
    return {
      lab,
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Prediction locked in: ' + M('<i>c</i> = 3') + ', so it crosses the ' + mx('y') + '-axis at 3, and ' + M('<i>m</i> = −2') + ' is negative, so it slopes down. Now test it.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); },
      recap: () => 'You predicted that ' + lin(-2, 3) + ' crosses the ' + mx('y') + '-axis at 3 and slopes down.'
    };
  }
},

/* 10: which is steeper */ {
  prompt: 'Which line is steeper: ' + lin(3, -1) + ' or ' + lin(1, 5) + '?',
  sub: 'No graph this time. Decide from the rules.',
  why: () => whyBox(graph({}, [[3, -1], [1, 5, 'v']], pl => pl.under(step(pl, [0, -1], 3) + step(pl, [-4, 1], 1) + lineLab(pl, 1.7, 2.3, linText(3, -1)) + lineLab(pl, -2.6, 3.7, linText(1, 5), 'v', true))), 15, [
    lin(3, -1) + ' has gradient 3: it climbs 3 for each 1 across. ' + lin(1, 5) + ' means ' + M(YV + ' = 1' + XV + ' + 5') + ', gradient 1: it climbs 1 for each 1 across.',
    'The 5 is a ' + mx('y') + '-intercept. It makes the purple line start higher, at ' + pt([0, 5]) + ', but it does not tilt it.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [lin(3, -1), lin(1, 5), 'They are equally steep'], ctx);
    const why = ['',
      '5 is the biggest number here, but in ' + lin(1, 5) + ' it is ' + PC + ': it sets where the line crosses the ' + mx('y') + '-axis, not how steep it is. Which number in each rule is the gradient?',
      'Two lines are equally steep only when ' + mx('x') + ' is multiplied by the same number. What multiplies ' + mx('x') + ' in each rule? (' + mx('x') + ' on its own means ' + M('1' + XV) + '.)'];
    return {
      check() { const s = ch.sel()[0]; if (s === 0) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => lin(3, -1) + ' climbs 3 for each 1 across. ' + lin(1, 5) + ' climbs only 1. Its 5 lifts the line higher up the ' + mx('y') + '-axis, but higher is not steeper.',
      won() {
        ch.mark(0, 'good'); ch.lock();
        stage.hidden = false;
        stage.append(h('<div class="si-pic">' + graph({ h: 'min(16rem,35vh)' }, [[3, -1], [1, 5, 'v']], pl => pl.under(lineLab(pl, 1.7, 2.3, linText(3, -1)) + lineLab(pl, -2.6, 3.7, linText(1, 5), 'v', true))) + '</div>'));
      },
      solve() { ch.set([0]); }
    };
  }
},

/* 11: Sam's claim */ {
  prompt: 'Sam says: “A bigger ' + PC + ' makes a line steeper.” Do you agree?',
  why: () => whyBox(graph({}, [[1, 1], [1, 4, 'v']], pl => pl.under(step(pl, [0, 1], 1) + step(pl, [0, 4], 1) + lineLab(pl, 2.6, 1.6, linText(1, 1)) + lineLab(pl, -2.3, 3, linText(1, 4), 'v', true))), 15, [
    'From ' + pt([0, 1]) + ' the blue line climbs 1 to reach ' + pt([1, 2]) + '. From ' + pt([0, 4]) + ' the purple line climbs 1 to reach ' + pt([1, 5]) + '. Same climb, same steepness.',
    'Both rules have ' + M('<i>m</i> = 1') + '. The bigger ' + PC + ' lifts every point of the purple line 3 higher. It slides the line; it does not tilt it.'
  ]),
  build(stage, ctl, ctx) {
    const draw = done => graph({ h: 'min(17rem,38vh)' }, [[1, 1], [1, 4, 'v']], pl => pl.under((done ? step(pl, [0, 1], 1) + step(pl, [0, 4], 1) : '') + lineLab(pl, 2.6, 1.6, linText(1, 1)) + lineLab(pl, -2.3, 3, linText(1, 4), 'v', true)));
    const pic = h('<div class="si-pic">' + draw(false) + '</div>');
    stage.append(pic);
    const ch = makeChoices(ctl, ['Agree: the purple line is steeper', 'Disagree: the lines are equally steep', 'Disagree: the purple line is less steep'], ctx);
    const why = [
      'The purple line is higher, but higher is not steeper. Start anywhere on each line, step 1 across and count the climb. Is the purple climb bigger?',
      '',
      'Start anywhere on each line, step 1 across and count the climb. Is the purple climb really smaller?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Sam is wrong. Both lines climb 1 for each 1 across, because both have ' + M('<i>m</i> = 1') + '. The bigger ' + PC + ' only lifts the purple line 3 higher.',
      won() { ch.mark(1, 'good'); ch.lock(); pic.innerHTML = draw(true); },
      solve() { ch.set([1]); }
    };
  }
},

/* 12: same m, different c */ {
  prompt: 'The purple line is ' + lin(2, 1) + '. Draw a line through ' + pt([0, -3]) + ' that never meets it, however far both lines go.',
  why: () => whyBox(graph({}, [[2, 1, 'v'], [2, -3]], pl => pl.under(gap(pl, 1, 3, -1) + gap(pl, 2, 5, 1))), 15, [
    'At any ' + mx('x') + ', ' + M('2' + XV + ' + 1') + ' is 4 more than ' + M('2' + XV + ' − 3') + '. When ' + M(XV + ' = 1') + ' the heights are 3 and −1. When ' + M(XV + ' = 2') + ' they are 5 and 1.',
    'The gap is 4 everywhere, so it never shrinks to 0 and the lines never meet. A different gradient would make the gap change, and the lines would cross.'
  ]),
  then: {
    prompt: 'Which of these lines would also never meet ' + lin(2, 1) + '?',
    why: () => whyBox(graph({}, [[2, 1, 'v'], [2, 5]], pl => pl.under(gap(pl, -2, 1, -3) + gap(pl, -3, -1, -5))), 15, [
      lin(2, 5) + ' has gradient 2 as well, so it stays exactly 4 above ' + lin(2, 1) + ' at every ' + mx('x') + '.',
      lin(-2, 1) + ' and ' + lin(3, 1) + ' both pass through ' + pt([0, 1]) + ', so they meet the purple line there. ' + lin(1, -3) + ' meets it at ' + pt([-4, -7]) + ': ' + M('2 × −4 + 1 = −7') + ' and ' + M('−4 − 3 = −7') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ch = makeChoices(ctl, [lin(-2, 1), lin(3, 1), lin(2, 5), lin(1, -3)], ctx);
      const why = [
        'It has the same ' + mx('y') + '-intercept as ' + lin(2, 1) + ', so where do both lines cross the ' + mx('y') + '-axis? And a gradient of −2 is not the same as 2.',
        'Look at the ' + mx('y') + '-intercepts. Where does each line cross the ' + mx('y') + '-axis?',
        '',
        'Its gradient is 1, not 2, so the gap between the lines keeps changing. Try ' + M(XV + ' = −4') + ' in both rules.'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => lin(2, 5) + ' has gradient 2 as well, so it stays 4 above ' + lin(2, 1) + '. Same ' + PM + ', different ' + PC + ': the lines never meet.',
        won() { ch.mark(2, 'good'); ch.lock(); },
        solve() { ch.set([2]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const lab = makeLab(stage, { m: 1, c: 0, sl: 'mc', h: 'min(15rem,34vh)', fixed: [{ p: [0, -3], c: '', t: '(0, −3)', dx: 10, dy: 17 }] }, () => ctx.touch(true));
    lab.pl.under(lineSeg(lab.pl, BOX, 2, 1, 'v') + lineLab(lab.pl, -3.1, -4.6, linText(2, 1), 'v', true));
    return {
      lab,
      check() {
        const m = lab.m(), c = lab.c();
        if (m === 2 && c === -3) return true;
        if (m === 2 && c === 1) return 'Your line is the purple line, so they meet everywhere. Slide yours down to ' + pt([0, -3]) + '.';
        if (m === 2) return 'Your line never meets the purple line, but it crosses the ' + mx('y') + '-axis at ' + nf(c) + ', so it misses ' + pt([0, -3]) + '.';
        if (c === -3 && m === 3) return 'Your line passes through ' + pt([0, -3]) + ', but it is steeper than the purple line, so it catches up. They meet at ' + pt([4, 9]) + ', just off the top of the grid.';
        if (c === -3) return 'Your line passes through ' + pt([0, -3]) + ', but the purple line climbs faster, so the gap between them changes. Follow both lines to the left: they cross.';
        return 'First put your line on ' + pt([0, -3]) + '. Then think: what would keep the gap between the two lines the same everywhere?';
      },
      win: () => lin(2, -3) + ' has the same gradient as ' + lin(2, 1) + ', so it stays exactly 4 below it at every ' + mx('x') + '. The lines never meet.',
      won() { lab.lock(); lab.mark('ok'); lab.pl.under(gap(lab.pl, 1, 3, -1) + gap(lab.pl, 2, 5, 1)); },
      solve() { lab.set(2, -3); },
      recap: () => 'Your line ' + lin(2, -3) + ' has the same gradient as ' + lin(2, 1) + ', so the two never meet.'
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Lines with the same gradient and different ' + mx('y') + '-intercepts never meet. They are called <b>parallel lines</b>.',
  sub: lin(2, 1) + ' and ' + lin(2, -3) + ': same ' + PM + ', different ' + PC + '.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + graph({}, [[2, 1, 'v'], [2, -3]], pl => pl.under(lineLab(pl, -3.1, -4.6, linText(2, 1), 'v', true) + lineLab(pl, 3.1, 2.2, linText(2, -3)))) + '</div>'));
  }
},

/* 13: whole-number points on 2x + 3y = 12 */ {
  prompt: 'This line is ' + M('2' + XV + ' + 3' + YV + ' = 12') + '. How many of its points have whole-number coordinates? Mark every one.',
  sub: 'The grid shows only ' + mx('x') + ' and ' + mx('y') + ' of 0 or more.',
  why: () => whyBox(graph({ x: [0, 7], y: [0, 5], label: 'Graph of 2x + 3y = 12', fixed: [[0, 4], [3, 2], [6, 0]].map(p => ({ p, c: 'ok', t: fmt(p), dx: 10, dy: -9 })) }, [[-2 / 3, 4]]), 17, [
    'Try each whole number for ' + mx('y') + '. ' + M(YV + ' = 0') + ' gives ' + M('2' + XV + ' = 12') + ', so ' + M(XV + ' = 6') + '. ' + M(YV + ' = 2') + ' gives ' + M('2' + XV + ' = 6') + ', so ' + M(XV + ' = 3') + '. ' + M(YV + ' = 4') + ' gives ' + M('2' + XV + ' = 0') + ', so ' + M(XV + ' = 0') + '.',
    M(YV + ' = 1') + ' gives ' + M('2' + XV + ' = 9') + ' and ' + M(YV + ' = 3') + ' gives ' + M('2' + XV + ' = 3') + '. Neither ' + mx('x') + ' is a whole number, so there are exactly 3 points.'
  ]),
  build(stage, ctl, ctx) {
    const box = { x: [0, 7], y: [0, 5] };
    const pl = makePlane(stage, Object.assign({ plain: true, max: 6, h: 'min(17rem,38vh)', label: 'Graph of 2x + 3y = 12', hint: 'Tap a crossing to mark a point. Tap a point again to take it off.' }, box), n => ctx.touch(n > 0));
    pl.under(lineSeg(pl, box, -2 / 3, 4));
    const want = [[0, 4], [3, 2], [6, 0]];
    return {
      check() {
        const P = pl.placed();
        const off = P.find(p => 2 * p[0] + 3 * p[1] !== 12);
        if (off) return 'Test ' + pt(off) + ' in the rule: 2 × ' + off[0] + ' + 3 × ' + off[1] + ' = ' + (2 * off[0] + 3 * off[1]) + ', not 12. That point is not on the line.';
        if (P.length === want.length) return true;
        if (!P.some(p => p[0] === 0 || p[1] === 0)) return 'Your marked point is on the line, but it is not the only one. Look at each end of the line, where it meets an axis: 0 is a whole number too.';
        return 'Every point you marked is on the line, but you have not found them all. Follow the line from end to end and look for each crossing it passes exactly through.';
      },
      win: () => 'There are 3: ' + pt([0, 4]) + ', ' + pt([3, 2]) + ' and ' + pt([6, 0]) + '. Check one: 2 × 3 + 3 × 2 = 12. From each point to the next, ' + mx('x') + ' goes up 3 and ' + mx('y') + ' goes down 2.',
      won() { pl.lock(); },
      solve() { pl.set(want); }
    };
  }
},

/* 14: wrap-up */ {
  prompt: 'Three students describe the line ' + lin(3, 2) + '. Agree or disagree with each one.',
  why: () => whyBox(graph({ fixed: [{ p: [0, 2], c: 'ok', t: '(0, 2)', dx: -22, dy: 5 }] }, [[3, 2]], pl => pl.under(step(pl, [0, 2], 3))), 14, [
    'When ' + M(XV + ' = 0') + ', ' + M(YV + ' = 3 × 0 + 2 = 2') + ', so the ' + mx('y') + '-intercept is 2. That is ' + PC + ', the number added on.',
    'When ' + M(XV + ' = 1') + ', ' + M(YV + ' = 3 + 2 = 5') + ': up 3 for 1 across, so the gradient is 3. That is ' + PM + ', the number multiplying ' + mx('x') + '. Kai’s reading is the standard one.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Mia', 'Sam', 'Kai'];
    const cl = makeClaims(ctl, [
      { who: 'Mia', say: '“It crosses the ' + mx('y') + '-axis at 3, because the 3 comes first.”', agree: false,
        hint: 'Put ' + M(XV + ' = 0') + ' into the rule. What is ' + mx('y') + '?', why: 'When ' + M(XV + ' = 0') + ', ' + M(YV + ' = 3 × 0 + 2 = 2') + '. The ' + mx('y') + '-intercept is ' + PC + ', the number added on.' },
      { who: 'Sam', say: '“If I change the 2 to a 6, the line gets steeper.”', agree: false,
        hint: 'Would ' + lin(3, 6) + ' climb more for each 1 across, or just sit higher?', why: PC + ' slides the line up without tilting it. Both lines climb 3 for each 1 across.' },
      { who: 'Kai', say: '“When ' + mx('x') + ' goes up by 1, ' + mx('y') + ' goes up by 3. When ' + mx('x') + ' is 0, ' + mx('y') + ' is 2. So the gradient is 3 and the ' + mx('y') + '-intercept is 2.”', agree: true,
        hint: 'Test Kai’s idea with ' + M(XV + ' = 0') + ' and ' + M(XV + ' = 1') + '.', why: M(XV + ' = 0') + ' gives 2 and ' + M(XV + ' = 1') + ' gives 5: up 3. That is how to read ' + GEN + '.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Kai has it: in ' + GEN + ', ' + PM + ' is the gradient and ' + PC + ' is the ' + mx('y') + '-intercept. ' + lin(3, 2) + ' climbs 3 for each 1 across and crosses the ' + mx('y') + '-axis at 2.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Two sliders'], [1, 'What c does'], [3, 'What m does'], [6, 'Reading a rule'], [10, 'Steepness'], [12, 'Parallel lines'], [14, 'Another form'], [15, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.innerHTML = 'Two numbers set a straight line: ' + GEN + '.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const ico = inner => '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 2V38M2 26H38" fill="none" stroke="#2B2D2F" stroke-width="2"/>' + inner + '</svg>';
  const ln = (d, col) => '<path d="' + d + '" fill="none" stroke="' + (col || '#2F6FED') + '" stroke-width="3" stroke-linecap="round"/>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + ico(ln('M4 26L30 4') + '<circle cx="14" cy="17.5" r="4" fill="#2B2D2F"/>') + '</span><span>' + PC + ' is the ' + mx('y') + '-intercept: the line crosses the ' + mx('y') + '-axis at ' + M('(0, <i>c</i>)') + '. Changing ' + PC + ' slides the line up or down without tilting it.</span></li>' +
    '<li><span class="art">' + ico(ln('M6 36L28 4') + '<path d="M14 24.4H21V14.2" fill="none" stroke="#2B2D2F" stroke-width="2" stroke-dasharray="3 3"/>') + '</span><span>' + PM + ' is the gradient: how much ' + mx('y') + ' changes when ' + mx('x') + ' goes up by 1. A bigger ' + PM + ' is steeper, and a negative ' + PM + ' slopes down.</span></li>' +
    '<li><span class="art">' + ico(ln('M3 12H37')) + '</span><span>' + M('<i>m</i> = 0') + ' gives a horizontal line, ' + M(YV + ' = <i>c</i>') + '.</span></li>' +
    '<li><span class="art">' + ico(ln('M4 22L22 4') + ln('M16 36L36 16', '#8A2BB8')) + '</span><span>Same ' + PM + ', different ' + PC + ': the lines are parallel and never meet.</span></li></ul>'));
}
