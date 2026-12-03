/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "y = x + 2" -> maths markup. Single lower-case letters become variables; y gets its own colour.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^[a-z]$/.test(t) ? '<i class="v' + (t === 'y' ? ' y' : '') + '">' + t + '</i>' : t).join(' ') + '</span>';
}
// Equations with coefficients, like "y = 3x − 5": every x and y becomes a variable. Plain text only (no HTML inside).
const it = s => String(s).replace(/[xy]/g, c => '<i class="v' + (c === 'y' ? ' y' : '') + '">' + c + '</i>');
const mm = s => '<span class="m">' + s + '</span>';
const eq = s => mm(it(s));
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
// A stacked fraction.
const fr = (a, b) => '<span class="gr-fr"><span>' + a + '</span><span>' + b + '</span></span>';
const neg = f => '<span class="gr-nw">−' + f + '</span>';        // a negative fraction: the minus sign stays with it

/* ---------- drag engine for the sorter (pointer events: mouse, touch, pen) ---------- */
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
    wrap, sel,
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
  const row = h('<div class="answer gr-blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = nf(v); }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// A fraction typed as two boxes: the top number over the bottom number.
const FBX = '<span class="gr-fbx">{}<i></i>{}</span>';
const TOPBOT = ['The top number', 'The bottom number'];
const makeFrac = (host, label, ctx, names) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, names || TOPBOT);

const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const ZERO = 'A fraction cannot have 0 on the bottom. For a whole-number gradient, put 1 on the bottom.';
// Marks a gradient typed as two boxes against rise / run. Any equivalent fraction is right.
// o: { flip, sign, both: feedback for run over rise, the wrong sign, and both at once; hint: the fallback }
function gradeFrac(bl, rise, run, o, at) {
  const v = bl.vals(), k = at || 0, a = v[k], b = v[k + 1], box = [k, k + 1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad', box); return INT; }
  if (b === 0) { bl.mark('bad', [k + 1]); return ZERO; }
  if (a * run === b * rise) return true;
  bl.mark('bad', box);
  if (a * rise === b * run) return o.flip;
  if (a * run === -b * rise) return o.sign;
  if (a * rise === -b * run) return o.both || o.flip;
  return o.hint;
}
// Marks a perpendicular gradient typed as two boxes. The given gradient is p / q, so the answer is −q / p.
// o: { sign: feedback for −m (only the sign changed), flip: for 1/m (only flipped), same: for m itself, extra(a, b), hint }
function gradePerp(bl, p, q, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return INT; }
  if (b === 0) { bl.mark('bad', [1]); return ZERO; }
  if (a * p === -b * q) return true;
  bl.mark('bad');
  if (a * q === -b * p) return o.sign;
  if (a * p === b * q) return o.flip;
  if (a * q === b * p) return o.same;
  return (o.extra && o.extra(a, b)) || o.hint;
}

// The Cartesian plane as a picture, in any or all of the four quadrants (the grid from the gradient lesson).
// o: { x: [min, max], y: [min, max], u: drawing units per step, L, R: side margins, h: CSS height,
//      fixed: [{ p, c: point class, t: label, dx, dy }], alt: text for screen readers }
function makePlane(host, o) {
  const x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
  const ux = o.u || 24, uy = ux;
  const L = o.L || 24, T = 22, R = o.R || 24, B = 20, W = (x1 - x0) * ux, H = (y1 - y0) * uy;
  const X = v => L + (v - x0) * ux, Y = v => T + (y1 - v) * uy;
  const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);       // where the axes sit
  const fixed = (o.fixed || []).slice();

  let bg = '<rect class="pp-bg" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>';
  for (let i = x0; i <= x1; i++) bg += '<line class="pp-l" x1="' + X(i) + '" y1="' + T + '" x2="' + X(i) + '" y2="' + (T + H) + '"/>';
  for (let j = y0; j <= y1; j++) bg += '<line class="pp-l" x1="' + L + '" y1="' + Y(j) + '" x2="' + (L + W) + '" y2="' + Y(j) + '"/>';
  bg += '<path class="pp-ax" d="M' + (X(x0) - (x0 < 0 ? 8 : 0)) + ' ' + Y(ay) + 'H' + (X(x1) + 8) + 'M' + X(ax) + ' ' + (Y(y0) + (y0 < 0 ? 8 : 0)) + 'V' + (Y(y1) - 8) + '"/>';
  for (let i = x0; i <= x1; i++) if (i !== ax) bg += '<text class="pp-n" x="' + X(i) + '" y="' + (Y(ay) + 14) + '" text-anchor="middle">' + nf(i) + '</text>';
  for (let j = y0; j <= y1; j++) if (j !== ay) bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(j) + 4) + '" text-anchor="end">' + nf(j) + '</text>';
  bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';
  bg += '<text class="pp-v pp-vx" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">x</text><text class="pp-v pp-vy" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">y</text>';
  const vw = L + W + R, vh = T + H + B;
  const svg = h('<svg class="pp-grid" viewBox="0 0 ' + vw + ' ' + vh + '" style="--pp-ar:' + (vw / vh).toFixed(4) + (o.h ? ';--pp-h:' + o.h : '') + '" role="img">' +
    bg + '<g class="pp-under"></g><g class="pp-pts"></g><g class="pp-over"></g></svg>');
  const layer = $('.pp-pts', svg), underG = $('.pp-under', svg), overG = $('.pp-over', svg);
  const wrap = h('<div class="pp-wrap"></div>');
  wrap.append(svg);
  host.append(wrap);

  // A label beside a point. It flips to the left of points near the right-hand edge.
  const lab = (p, text, cls, dx, dy) => {
    const left = dx != null ? dx < 0 : p[0] > x1 - 1.4;
    return '<text class="pp-lb' + (cls ? ' ' + cls : '') + '" x="' + (X(p[0]) + (dx != null ? dx : left ? -10 : 10)) + '" y="' + (Y(p[1]) + (dy != null ? dy : -9)) + '"' + (left ? ' text-anchor="end"' : '') + '>' + text + '</text>';
  };
  const circle = (p, cls, r) => '<circle class="pp-p' + (cls ? ' ' + cls : '') + '" r="' + r + '" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '"/>';
  function draw() {
    layer.innerHTML = fixed.map(f => circle(f.p, f.c == null ? 'b' : f.c, 6) + (f.t ? lab(f.p, f.t, '', f.dx, f.dy) : '')).join('');
    svg.setAttribute('aria-label', o.alt || 'Coordinate grid');
  }
  draw();
  return {
    svg, X, Y, fixed, lab, circle, box: { x0, x1, y0, y1 },
    redraw: draw,
    clear() { underG.innerHTML = ''; overG.innerHTML = ''; },
    under(s) { underG.insertAdjacentHTML('beforeend', s); },
    over(s) { overG.insertAdjacentHTML('beforeend', s); }
  };
}
// Drawing helpers for a plane pl.
const seg = (pl, a, b, cls) => '<line class="gr-ln' + (cls ? ' ' + cls : '') + '" x1="' + pl.X(a[0]) + '" y1="' + pl.Y(a[1]) + '" x2="' + pl.X(b[0]) + '" y2="' + pl.Y(b[1]) + '"/>';
// The whole line through A and B, cut off at the edges of the grid.
function fullLine(pl, A, B, cls) {
  const b = pl.box, dx = B[0] - A[0], dy = B[1] - A[1];
  let t0 = -1e9, t1 = 1e9;
  const cut = (p, d, lo, hi) => { if (!d) return; const m = (lo - p) / d, n = (hi - p) / d; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); };
  cut(A[0], dx, b.x0, b.x1); cut(A[1], dy, b.y0, b.y1);
  return seg(pl, [A[0] + t0 * dx, A[1] + t0 * dy], [A[0] + t1 * dx, A[1] + t1 * dy], cls);
}
// The two shorter sides of a rise-and-run triangle, through the grid points given. Drawn solid so a side lying on an axis still shows.
const legs = (pl, pts) => '<path class="pq-leg" d="M' + pts.map(p => pl.X(p[0]) + ' ' + pl.Y(p[1])).join('L') + '"/>';
// A label at grid point p, moved dx, dy drawing units. anchor: start (default), middle or end.
const lbl = (pl, p, t, dx, dy, anchor) => '<text class="pp-st" x="' + (pl.X(p[0]) + (dx || 0)) + '" y="' + (pl.Y(p[1]) + (dy || 0)) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + t + '</text>';
const dash = (pl, a, b) => '<path class="pp-gd" d="M' + pl.X(a[0]) + ' ' + pl.Y(a[1]) + 'L' + pl.X(b[0]) + ' ' + pl.Y(b[1]) + '"/>';
// The small square that marks a right angle at P, between the directions u and v.
function rightAngle(pl, P, u, v, s) {
  s = s || 0.32;
  const n = w => { const k = s / Math.hypot(w[0], w[1]); return [w[0] * k, w[1] * k]; };
  const a = n(u), b = n(v), q = p => pl.X(p[0]) + ' ' + pl.Y(p[1]);
  return '<path class="pq-ra" d="M' + q([P[0] + a[0], P[1] + a[1]]) + 'L' + q([P[0] + a[0] + b[0], P[1] + a[1] + b[1]]) + 'L' + q([P[0] + b[0], P[1] + b[1]]) + '"/>';
}
// A still picture of a plane. draw(pl) may add to it with pl.under() and pl.over().
function stillPlane(o, draw) {
  const d = document.createElement('div');
  const pl = makePlane(d, o);
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}
const stillOn = (stage, o, draw) => stage.append(h('<div class="br-pic">' + stillPlane(o, draw) + '</div>'));
// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
// A labelled point for a plane.
const UL = { dx: -10, dy: -9 }, UR = { dx: 10, dy: -9 }, RT = { dx: 11, dy: 5 }, LT = { dx: -11, dy: 5 }, DR = { dx: 10, dy: 19 };
const dot = (p, t, pos, c) => Object.assign({ p, t, c: c == null ? 'b' : c }, pos || UL);

// A purple line (or segment) that turns about a fixed point. Drag its round end, tap any grid point, or use the arrow keys.
// o: { pivot, start, seg: true for a segment, name: what the handle is called, extra(H): more SVG drawn with the line }
function makeSwing(pl, o, onChange) {
  const svg = pl.svg, b = pl.box, P = o.pivot;
  let H = o.start.slice(), locked = false;
  $('.pp-under', svg).insertAdjacentHTML('beforebegin', '<g class="pq-swl"></g>');
  svg.insertAdjacentHTML('beforeend', '<g class="pq-swh"><circle class="pq-halo" r="15"/><circle class="pq-hd" r="8" tabindex="0" role="slider" aria-label="' + o.name + '. Use the arrow keys to move it."/></g>');
  svg.classList.add('pq-live');
  svg.setAttribute('role', 'group');
  const lineG = $('.pq-swl', svg), halo = $('.pq-halo', svg), hd = $('.pq-hd', svg);
  function draw() {
    lineG.innerHTML = (o.seg ? seg(pl, P, H, 'v') : fullLine(pl, P, H, 'v')) + (o.extra ? o.extra(H) : '');
    [halo, hd].forEach(c => { c.setAttribute('cx', pl.X(H[0])); c.setAttribute('cy', pl.Y(H[1])); });
    hd.setAttribute('aria-valuenow', H[0]);
    hd.setAttribute('aria-valuetext', fmt(H));
  }
  function set(p, quiet) {
    const q = [Math.max(b.x0, Math.min(b.x1, Math.round(p[0]))), Math.max(b.y0, Math.min(b.y1, Math.round(p[1])))];
    if ((q[0] === P[0] && q[1] === P[1]) || (q[0] === H[0] && q[1] === H[1])) return;
    H = q; draw();
    if (!quiet && onChange) onChange(H);
  }
  const at = e => {
    const r = svg.getBoundingClientRect(), k = svg.viewBox.baseVal.width / r.width;
    return [b.x0 + ((e.clientX - r.left) * k - pl.X(b.x0)) / (pl.X(1) - pl.X(0)), b.y1 - ((e.clientY - r.top) * k - pl.Y(b.y1)) / (pl.Y(0) - pl.Y(1))];
  };
  svg.addEventListener('pointerdown', e => {
    if (locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    set(at(e));
    hd.focus({ preventScroll: true });
    const move = ev => { if (!locked) set(at(ev)); };
    const end = () => { svg.removeEventListener('pointermove', move); svg.removeEventListener('pointerup', end); svg.removeEventListener('pointercancel', end); };
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  });
  hd.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!d || locked) return;
    e.preventDefault();
    let q = [H[0] + d[0], H[1] + d[1]];
    if (q[0] === P[0] && q[1] === P[1]) q = [q[0] + d[0], q[1] + d[1]];           // step over the fixed point
    if (q[0] < b.x0 || q[0] > b.x1 || q[1] < b.y0 || q[1] > b.y1) return;
    set(q);
  });
  draw();
  return {
    get: () => H.slice(),
    set: p => set(p, true),
    lock() { locked = true; svg.classList.add('pq-locked'); hd.removeAttribute('tabindex'); }
  };
}

// A small picture of two lines: the first blue, the second purple. Each line is given by two points, on axes from −5 to 5.
const MB = { X: v => 30 + v * 5, Y: v => 30 - v * 5, box: { x0: -5, x1: 5, y0: -5, y1: 5 } };
const mini = (a, b) => '<svg class="pq-mini" viewBox="0 0 60 60" aria-hidden="true"><rect x="1" y="1" width="58" height="58" rx="6" fill="#fff" stroke="#D8DCE3"/><path d="M30 5V55M5 30H55" stroke="#C9CED8" stroke-width="1.5"/>' +
  fullLine(MB, a[0], a[1]) + fullLine(MB, b[0], b[1], 'v') + '</svg>';
const M_PAR = () => mini([[0, 1], [1, 3]], [[0, -4], [1, -2]]);
const M_PERP = () => mini([[0, 1], [1, 3]], [[0, 3], [2, 2]]);
const M_NEI = () => mini([[0, 0], [1, 2]], [[0, 0], [1, -2]]);
const M_HV = () => mini([[0, 4], [1, 4]], [[1, 0], [1, 1]]);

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

/* ---------- pictures used by more than one card ---------- */
const O = [0, 0];
const HALF = fr(1, 2), THIRD = fr(1, 3), QUARTER = fr(1, 4);

// Card 1: the blue line y = 2x + 1 and a purple line that turns about (3, −2).
const PA = { x: [-3, 6], y: [-3, 6] }, BA0 = [0, 1], BA1 = [1, 3], PV = [3, -2], PV1 = [4, 0];
const blueA = pl => fullLine(pl, BA0, BA1) + legs(pl, [BA0, [1, 1], BA1]) + lbl(pl, [0.5, 1], '1', 0, 16, 'middle') + lbl(pl, [1, 2], '2', 8, 4);
const purpleA = (pl, nums) => legs(pl, [PV, [4, -2], PV1]) + (nums ? lbl(pl, [3.5, -2], '1', 0, 16, 'middle') + lbl(pl, [4, -1], '2', 8, 4) : '');
const whyA = () => stillPlane(Object.assign({ fixed: [dot(PV, '', null, 'v')], alt: 'Two parallel lines, each going up 2 for every 1 across' }, PA),
  pl => pl.under(fullLine(pl, PV, PV1, 'v') + blueA(pl) + purpleA(pl, true)));

// Card 2: y = 3x + 1 with the two lines parallel to it.
const PB = { x: [-4, 4], y: [-5, 5], u: 22 };
const parB = pl => fullLine(pl, [0, -5], [1, -2], 'v') + fullLine(pl, [0, 4], [1, 7], 'v');
const picB = () => stillPlane(Object.assign({ alt: 'Three parallel lines with gradient 3' }, PB), pl => pl.under(parB(pl) + fullLine(pl, [0, 1], [1, 4])));

// Card 3: the line through (0, 1) and (2, 7), and a parallel line from (3, 0).
const PC = { x: [-1, 6], y: [-1, 8], u: 26, R: 50 }, C0 = [0, 1], C1 = [2, 7], C2 = [3, 0], C3 = [5, 6];
const dotsC = () => [dot(C0, '(0, 1)', UR), dot(C1, '(2, 7)', LT), dot(C2, '(3, 0)', { dx: 8, dy: -9 }, 'v')];
const doneC = pl => fullLine(pl, C2, C3, 'v') + legs(pl, [C0, [2, 1], C1]) + lbl(pl, [1, 1], 'run 2', 0, 16, 'middle') + lbl(pl, [2, 4], 'rise 6', 8, 4) +
  legs(pl, [C2, [5, 0], C3]) + lbl(pl, [4, 0], 'run 2', 0, 30, 'middle') + lbl(pl, [5, 3], 'rise 6', 8, 4);
const whyC = () => stillPlane(Object.assign({ fixed: dotsC().concat([dot(C3, '(5, 6)', RT, 'ok')]), alt: 'Two parallel lines, each rising 6 over a run of 2' }, PC),
  pl => pl.under(fullLine(pl, C0, C1) + doneC(pl)));

// Cards 4 and 5: the segment from (0, 0) to (2, 1) and its quarter turn, from (0, 0) to (−1, 2).
// The numbers are the sides of each triangle. lv: 0 = the blue triangle only, 1 = the purple triangle too, 2 = with the purple rise as −2 (it goes down). purple: draw the purple segment too.
const PT = { x: [-3, 3], y: [-3, 3], u: 30 }, T1 = [2, 1], T2 = [-1, 2];
function turnArt(pl, lv, purple) {
  let s = (purple ? seg(pl, O, T2, 'v') : '') + seg(pl, O, T1) + legs(pl, [O, [2, 0], T1]) + lbl(pl, [1.45, 0], '2', 0, -5, 'middle') + lbl(pl, [2, 0.5], '1', 8, 4);
  if (lv) s += legs(pl, [T2, [-1, 0], O]) + lbl(pl, [-0.62, 0], '1', 0, -5, 'middle') + lbl(pl, [-1, 1], lv > 1 ? '−2' : '2', -8, 4, 'end') + rightAngle(pl, O, T1, T2);
  return s;
}
const PTS = { x: [-2, 3], y: [-1, 3], u: 30 };                    // the same picture, cropped, for still views
const picT = lv => stillPlane(Object.assign({ fixed: [dot(O, '', null, '')], alt: 'A blue segment from (0, 0) to (2, 1) and a purple segment from (0, 0) to (−1, 2), meeting at a right angle' }, PTS),
  pl => pl.under(turnArt(pl, lv, true)));

// Card 6: gradients 2/3 and −3/2.
const PS = { x: [-3, 4], y: [-1, 4], u: 30, L: 36 }, S1 = [3, 2], S2 = [-2, 3];
const picS = () => stillPlane(Object.assign({ fixed: [dot(O, '', null, '')], alt: 'A blue segment from (0, 0) to (3, 2) and a purple segment from (0, 0) to (−2, 3), meeting at a right angle' }, PS),
  pl => pl.under(seg(pl, O, S2, 'v') + seg(pl, O, S1) + legs(pl, [O, [3, 0], S1]) + lbl(pl, [1.5, 0], 'run 3', 0, 30, 'middle') + lbl(pl, [3, 1], 'rise 2', 8, 4) +
    legs(pl, [S2, [-2, 0], O]) + lbl(pl, [-1, 0], 'run 2', -10, 30, 'middle') + lbl(pl, [-2, 1.5], 'rise −3', -8, 4, 'end') + rightAngle(pl, O, S1, S2)));

// Card 7: the line with gradient 3 and its perpendicular.
const PD = { x: [-4, 4], y: [-3, 3], u: 28 }, D1 = [1, 3], D2 = [-3, 1];
const blueD = pl => fullLine(pl, O, D1) + legs(pl, [O, [1, 0], D1]) + lbl(pl, [0.5, 0], 'run 1', 14, 30, 'middle') + lbl(pl, [1, 1.5], 'rise 3', 8, 4);
const perpD = pl => fullLine(pl, O, D2, 'v') + legs(pl, [D2, [-3, 0], O]) + lbl(pl, [-1.5, 0], 'run 3', 0, 30, 'middle') + lbl(pl, [-3, 0.5], 'rise −1', -8, 4, 'end') + rightAngle(pl, O, D1, D2);
const whyD = () => stillPlane(Object.assign({ alt: 'A line with gradient 3 and a perpendicular line with gradient negative one third' }, PD), pl => pl.under(perpD(pl) + blueD(pl)));

// Card 8: the line with gradient −2/5 and its perpendicular.
const PE = { x: [-3, 6], y: [-2, 5], u: 26, R: 50 }, E0 = [0, 4], E1 = [5, 2], E2 = [-2, -1];
const blueE = pl => fullLine(pl, E0, E1) + legs(pl, [E0, [5, 4], E1]) + lbl(pl, [2.5, 4], 'run 5', 0, -7, 'middle') + lbl(pl, [5, 3], 'rise −2', 8, 4);
const perpE = pl => fullLine(pl, E2, E0, 'v') + legs(pl, [E2, [0, -1], E0]) + lbl(pl, [-1, -1], 'run 2', 0, 16, 'middle') + lbl(pl, [0, 1.5], 'rise 5', 8, 4) + rightAngle(pl, E0, [5, -2], [-2, -5]);
const whyE = () => stillPlane(Object.assign({ alt: 'A line with gradient negative two fifths and a perpendicular line with gradient five halves' }, PE), pl => pl.under(perpE(pl) + blueE(pl)));

// Card 9: y = −4x + 3 and a perpendicular line.
const PF = { x: [-3, 5], y: [-1, 5], u: 26 };
const whyF = () => stillPlane(Object.assign({ alt: 'The line y = −4x + 3 and a perpendicular line with gradient one quarter' }, PF),
  pl => pl.under(fullLine(pl, [0, 3], [4, 4], 'v') + fullLine(pl, [0, 3], [1, -1]) + legs(pl, [[0, 3], [0, -1], [1, -1]]) + lbl(pl, [0.5, -1], 'run 1', 2, 16, 'middle') + lbl(pl, [0, 0.5], 'rise −4', -8, 4, 'end') +
    legs(pl, [[0, 3], [4, 3], [4, 4]]) + lbl(pl, [2.5, 3], 'run 4', 0, 16, 'middle') + lbl(pl, [4, 3.5], 'rise 1', 8, 4) + rightAngle(pl, [0, 3], [1, -4], [4, 1])));

// Card 11: the quadrilateral ABCD.
const PR = { x: [-2, 5], y: [-1, 5], u: 30 }, QA = [0, 0], QB = [4, 2], QC = [3, 4], QD = [-1, 2];
const dotsR = () => [dot(QA, 'A', { dx: 9, dy: 19 }, ''), dot(QB, 'B', RT, ''), dot(QC, 'C', UR, ''), dot(QD, 'D', LT, '')];
const cornerB = pl => rightAngle(pl, QB, [-4, -2], [-1, 2]);
// lv: 0 = AB and BC coloured, 1 = with the right angle at B, 2 = all four sides coloured and every corner marked
const quadArt = (pl, lv) => seg(pl, QD, QC, lv > 1 ? '' : 'pq-n') + seg(pl, QA, QD, lv > 1 ? 'v' : 'pq-n') + seg(pl, QB, QC, 'v') + seg(pl, QA, QB) + (lv ? cornerB(pl) : '') +
  (lv > 1 ? rightAngle(pl, QA, [4, 2], [-1, 2]) + rightAngle(pl, QC, [1, -2], [-4, -2]) + rightAngle(pl, QD, [4, 2], [1, -2]) : '');
const picR = lv => stillPlane(Object.assign({ fixed: dotsR(), alt: 'Quadrilateral with corners A (0, 0), B (4, 2), C (3, 4) and D (−1, 2)' }, PR), pl => pl.under(quadArt(pl, lv)));

// Card 12: gradient 4 and its perpendicular.
const PW = { x: [-4, 4], y: [-2, 4], u: 26 };
const whyW = () => stillPlane(Object.assign({ alt: 'A line with gradient 4 and a perpendicular line with gradient negative one quarter' }, PW),
  pl => pl.under(fullLine(pl, O, [-4, 1], 'v') + fullLine(pl, O, [1, 4]) + rightAngle(pl, O, [1, 4], [-4, 1])));

const cards = [

/* 1 */ {
  prompt: 'Turn the purple line until it never meets the blue line, however far both lines go.',
  sub: 'The two rails of a train track must never meet, or the train comes off. Drag the purple dot, or tap a grid point.',
  why: () => whyBox(whyA(), 13, [
    'Both lines go up 2 for every 1 across, so neither one gains on the other.',
    'At every value of ' + mx('x') + ' the blue line is exactly 9 units above the purple line. A gap that never shrinks never closes.'
  ]),
  then: {
    prompt: 'The blue line goes up 2 for every 1 across, so its gradient is 2. What is the gradient of your purple line?',
    sub: 'Use the triangle drawn on the purple line.',
    why: () => whyBox(whyA(), 13, [
      'On the purple line, from ' + pt(PV) + ' to ' + pt(PV1) + ': the run is ' + mx('4 − 3 = 1') + ' and the rise is ' + mx('0 − (−2) = 2') + ', so the gradient is ' + fr(2, 1) + ' = 2.',
      'With any other gradient, one line would climb faster than the other. The gap would change, and somewhere the lines would meet.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      pl.svg.style.setProperty('--pp-h', 'min(16rem,35vh)');
      const bl = makeFrac(ctl, '<span class="m">gradient of the purple line =</span>', ctx, ['Rise, the top number', 'Run, the bottom number']);
      return {
        check() {
          return gradeFrac(bl, 2, 1, {
            flip: 'You have divided the run by the rise. Gradient is rise over run: the change up goes on top.',
            sign: 'Reading from left to right, the purple line goes uphill, so its gradient is positive.',
            both: 'That has the run on top, and the purple line goes uphill, so its gradient is positive.',
            hint: 'Start at ' + pt(PV) + ' and follow the triangle: count the steps across, then the steps up. Put the rise over the run.'
          });
        },
        win: () => 'Gradient = ' + fr(2, 1) + ' = 2, exactly the same as the blue line. Both lines climb at the same rate, so the purple line never catches the blue one.',
        won() { bl.mark('good'); bl.lock(); pl.under(purpleA(pl, true)); },
        solve() { bl.set([2, 1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(20rem,44vh)', fixed: [dot(PV, '', null, 'v')] }, PA));
    pl.under(blueA(pl));
    const inBox = m => m[0] >= PA.x[0] && m[0] <= PA.x[1] && m[1] >= PA.y[0] && m[1] <= PA.y[1];
    // Where the purple line through PV and H meets y = 2x + 1 (null when it never does).
    const meet = H => { const dx = H[0] - PV[0], dy = H[1] - PV[1], d = 2 * dx - dy; if (!d) return null; const x = -(3 * dx + 3 * dy) / d; return [x, 2 * x + 1]; };
    const sw = makeSwing(pl, {
      pivot: PV, start: [-2, 1], name: 'Movable end of the purple line',
      extra(H) { const m = meet(H); return m && inBox(m) ? '<circle class="pq-meet" r="9" cx="' + pl.X(m[0]) + '" cy="' + pl.Y(m[1]) + '"/>' : ''; }
    }, () => ctx.touch(true));
    return {
      pl,
      check() {
        const H = sw.get(), m = meet(H);
        if (!m) return true;
        if (inBox(m)) return 'Your line crosses the blue line at the ring. Keep turning it until the gap between the two lines is the same all the way along.';
        const dx = H[0] - PV[0], dy = H[1] - PV[1];
        if (!dx) return 'Your line is vertical and the blue line is not. Follow both lines upwards: they meet just above the top of the grid.';
        const g = gcd(dx, dy), up = dy * Math.sign(dx);
        const rate = up === 0 ? 'stays level' : 'goes ' + (up > 0 ? 'up ' : 'down ') + Math.abs(dy) / g + ' for every ' + Math.abs(dx) / g + ' across';
        return 'They do not meet on this grid, but lines go on forever. The blue line goes up 2 for every 1 across and yours ' + rate + '. The gap between them keeps changing, so off the grid they meet.';
      },
      win: () => 'These lines never meet. The gap between them stays the same all the way along. Lines like this are called <b>parallel</b>.',
      won() { sw.lock(); pl.under(purpleA(pl, false)); },
      solve() { sw.set(PV1); },
      recap: () => 'You turned the purple line until it never meets the blue line.'
    };
  }
},

/* 2 */ {
  prompt: 'The blue line is ' + eq('y = 3x + 1') + '. Tap every line that is parallel to it.',
  why: () => whyBox(picB(), 11, [
    'The gradient is the number that multiplies ' + mx('x') + '. ' + eq('y = 3x − 5') + ' and ' + eq('y = 4 + 3x') + ' both go up 3 for every 1 across, like the blue line. The −5 and the 4 only slide the line down or up.',
    eq('y = −3x + 1') + ' has gradient −3 and ' + mm(it('y = ') + fr(it('x'), 3)) + ' has gradient ' + THIRD + '. They use the same digit, but the gradient itself must be equal.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(18rem,40vh)', alt: 'Coordinate grid with the line y = 3x + 1' }, PB));
    pl.under(fullLine(pl, [0, 1], [1, 4]));
    const ch = makeChoices(ctl, [eq('y = 3x − 5'), eq('y = −3x + 1'), mm(it('y = ') + fr(it('x'), 3)), eq('y = 4 + 3x')], ctx, true);
    ch.wrap.classList.add('gr-four');
    return {
      check() {
        const s = ch.sel();
        if (s.includes(1)) { ch.mark(1, 'bad'); return eq('y = −3x + 1') + ' has gradient −3: it goes down 3 for every 1 across, while the blue line goes up 3. One line goes uphill and the other goes downhill, so they cross.'; }
        if (s.includes(2)) { ch.mark(2, 'bad'); return fr(it('x'), 3) + ' is a third of ' + mx('x') + ', so this line goes up only 1 for every 3 across. That is much flatter than the blue line, so the two lines meet.'; }
        if (s.length === 2) return true;
        return s[0] === 0
          ? 'Right so far, but there is one more. The gradient is the number that multiplies ' + mx('x') + ', wherever it is written in the equation.'
          : 'Right so far, but there is one more. A number added or subtracted at the end slides a line up or down. It does not turn the line.';
      },
      win: () => eq('y = 3x − 5') + ' and ' + eq('y = 4 + 3x') + ' both have gradient 3, the same as ' + eq('y = 3x + 1') + '. They are drawn in purple: three lines that never meet.',
      won() { ch.mark(0, 'good'); ch.mark(3, 'good'); ch.lock(); pl.under(parB(pl)); },
      solve() { ch.set([0, 3]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Lines that never meet are <b>parallel</b>. Parallel lines have <b>equal gradients</b>.',
  sub: 'These three lines all have gradient 3. Only their heights are different.',
  show(stage) { stage.append(h('<div class="br-pic">' + picB() + '</div>')); }
},

/* 3 */ {
  prompt: 'The blue line passes through ' + pt(C0) + ' and ' + pt(C1) + '. A parallel line passes through ' + pt(C2) + ' and (5, ?). What is the hidden number?',
  why: () => whyBox(whyC(), 12, [
    'Blue line: rise = ' + mx('7 − 1 = 6') + ' and run = ' + mx('2 − 0 = 2') + ', so its gradient is ' + fr(6, 2) + ' = 3.',
    'The parallel line has gradient 3 as well. Its run is ' + mx('5 − 3 = 2') + ', so its rise is ' + mx('2 × 3 = 6') + ' and the hidden number is ' + mx('0 + 6 = 6') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(17rem,38vh)', fixed: dotsC(), alt: 'Coordinate grid with a line through (0, 1) and (2, 7), and the point (3, 0)' }, PC));
    pl.under(fullLine(pl, C0, C1) + dash(pl, [5, -1], [5, 8]) + lbl(pl, [5, 8], '(5, ?)', 0, -7, 'middle'));
    const ans = makeAnswer(ctl, 'The hidden number is', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 6) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 7) return 'The blue line ends at height 7, but it started at height 1, so it did not rise 7. The purple line starts at height 0.';
        if (v === 3) return '3 is the gradient: up 3 for every 1 across. From ' + eq('x = 3') + ' to ' + eq('x = 5') + ' the purple line goes more than 1 across.';
        if (v === 15) return '15 is 5 × 3. But the purple line does not start at the origin. It starts at ' + pt(C2) + ', so its run is only from 3 to 5.';
        if (v === 2) return '2 is the run, from 3 to 5. How far does a line with the blue line’s gradient rise over that run?';
        return 'Find the rise of the blue line from ' + eq('x = 0') + ' to ' + eq('x = 2') + '. A parallel line has the same gradient, so the purple line rises just as far from ' + eq('x = 3') + ' to ' + eq('x = 5') + '.';
      },
      win: () => '6. The blue line rises 6 over a run of 2, a gradient of 3. A parallel line has the same gradient, so from ' + pt(C2) + ' it also rises 6 over a run of 2, to ' + pt(C3) + '.',
      won() { ans.mark('good'); ans.lock(); pl.clear(); pl.under(fullLine(pl, C0, C1) + doneC(pl)); pl.fixed.push(dot(C3, '(5, 6)', RT, 'ok')); pl.redraw(); },
      solve() { ans.set(6); }
    };
  }
},

/* 4 */ {
  prompt: 'Give the blue segment a quarter turn anticlockwise about ' + pt(O) + '. Where does its end land?',
  sub: 'Drag the purple dot, or tap a grid point.',
  why: () => whyBox(picT(1), 13, [
    'The triangle turns with the segment. Its side of 2 across becomes 2 up, and its side of 1 up becomes 1 across to the left.',
    'So the end moves from ' + pt(T1) + ' to ' + pt(T2) + '. The two segments meet at a right angle.'
  ]),
  then: {
    prompt: 'Find the gradient of each segment.',
    sub: 'Read each segment from left to right.',
    why: () => whyBox(picT(2), 13, [
      'Blue, from ' + pt(O) + ' to ' + pt(T1) + ': rise 1 and run 2, so the gradient is ' + HALF + '.',
      'Purple, from ' + pt(T2) + ' to ' + pt(O) + ': rise = ' + mx('0 − 2 = −2') + ' and run = ' + mx('0 − (−1) = 1') + ', so the gradient is ' + fr('−2', 1) + ' = −2.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const bl = makeBlanks(ctl, '<span class="pq-grp"><span>Blue gradient =</span>' + FBX + '</span><span class="pq-grp"><span>Purple gradient =</span>' + FBX + '</span>', ctx,
        ['Blue gradient, the top number', 'Blue gradient, the bottom number', 'Purple gradient, the top number', 'Purple gradient, the bottom number']);
      return {
        check() {
          const blue = gradeFrac(bl, 1, 2, {
            flip: 'For the blue segment you have the run on top. Gradient is rise over run.',
            sign: 'The blue segment goes uphill from left to right, so its gradient is positive.',
            hint: 'Blue segment: from ' + pt(O) + ' to ' + pt(T1) + ', how far up and how far across? Put the rise over the run.'
          }, 0);
          if (blue !== true) return blue;
          return gradeFrac(bl, -2, 1, {
            sign: 'The blue gradient is right. For the purple segment the steepness is right too, but read it from left to right, from ' + pt(T2) + ' to ' + pt(O) + '. Does it go uphill or downhill?',
            flip: 'The blue gradient is right. Your purple gradient is the blue one with only its sign changed. The turn also swapped the sides of the triangle: which side of the purple triangle is the rise now?',
            both: 'The blue gradient is right, but you have used it again for the purple segment. The purple triangle has turned: its sides have swapped, and it slopes the other way.',
            hint: 'The blue gradient is right. Purple segment: from ' + pt(T2) + ' to ' + pt(O) + ', how far across and how far down? Going down is a negative rise.'
          }, 2);
        },
        win: () => 'Blue: ' + HALF + '. Purple: ' + fr('−2', 1) + ' = −2. The quarter turn swapped the rise and the run, and turned uphill into downhill.',
        won() { bl.mark('good'); bl.lock(); pl.clear(); pl.under(turnArt(pl, 2)); },
        solve() { bl.set([1, 2, -2, 1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(15rem,33vh)', fixed: [dot(O, '', null, '')], alt: 'Coordinate grid with a segment from (0, 0) to (2, 1)' }, PT));
    pl.under(turnArt(pl, 0));
    const sw = makeSwing(pl, { pivot: O, start: T1, seg: true, name: 'End of the purple segment' }, () => ctx.touch(true));
    const why = {
      '1,-2': 'That is a quarter turn clockwise, the way the hands of a clock move. Anticlockwise goes the other way.',
      '-2,1': 'That is a mirror image in the ' + mx('y') + '-axis, not a turn. The angle between the segments is wider than the corner of a page.',
      '2,-1': 'That is a mirror image in the ' + mx('x') + '-axis, not a turn. The angle between the segments is narrower than the corner of a page.',
      '-2,-1': 'That is a half turn: the segment points straight back the other way. A quarter turn is half as far.',
      '1,2': 'Swapping the two coordinates flips the segment over a diagonal line. The angle between the segments is much narrower than the corner of a page.',
      '2,1': 'The purple segment is still on top of the blue one. Turn it a quarter turn anticlockwise.'
    };
    return {
      pl,
      check() {
        const H = sw.get();
        if (H[0] === T2[0] && H[1] === T2[1]) return true;
        return why[H.join(',')] || 'A turn keeps the length of the segment and the shape of its triangle. The triangle’s 2 across becomes 2 up. Which way does its 1 up point after the turn?';
      },
      win: () => 'The end lands on ' + pt(T2) + '. The triangle turns with the segment: its 2 across becomes 2 up, and its 1 up becomes 1 across to the left.',
      won() { sw.lock(); pl.clear(); pl.under(turnArt(pl, 1)); },
      solve() { sw.set(T2); },
      recap: () => 'A quarter turn takes the end of the segment from ' + pt(T1) + ' to ' + pt(T2) + '.'
    };
  }
},

/* 5 */ {
  prompt: 'The two segments meet at a right angle. Their gradients are ' + HALF + ' and −2. Multiply the two gradients.',
  why: () => whyBox(picT(2), 13, [
    mm(HALF + ' × −2 = ' + fr('−2', 2) + ' = −1') + '. Half of −2 is −1.',
    'The quarter turn swapped the rise and the run, which flips the fraction: ' + HALF + ' becomes ' + fr(2, 1) + '. It also turned uphill into downhill, which changes the sign.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="br-pic pq-sm">' + picT(2) + '</div>'));
    const bl = makeBlanks(ctl, mm(HALF + ' × −2 =') + '{}', ctx, ['The product of the two gradients']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === -1) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number. Start a negative number with a minus sign.';
        if (v === 1) return 'The size is right. But one gradient is positive and the other is negative. What sign does a positive times a negative have?';
        if (v === -4 || v === 4) return 'That is 2 × 2. The first gradient is a half, and multiplying by a half halves a number.';
        if (v === -2 || v === 2) return 'Multiplying by a half changes a number: it halves it. What is half of −2?';
        return 'Multiplying by a half halves a number. What is half of −2?';
      },
      win: () => mm(HALF + ' × −2 = −1') + '. One gradient is positive and the other is negative, so the product is negative, and here it is exactly −1.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([-1]); }
    };
  }
},

/* 6 */ {
  prompt: 'Another pair that meets at a right angle. This time the gradients are ' + fr(2, 3) + ' and ' + neg(fr(3, 2)) + '. Multiply them.',
  why: () => whyBox(picS(), 14, [
    'Multiply the tops and multiply the bottoms: ' + mm(fr(2, 3) + ' × ' + fr('−3', 2) + ' = ' + fr('−6', 6) + ' = −1') + '.',
    'The same thing happened as before. The quarter turn flipped ' + fr(2, 3) + ' to ' + fr(3, 2) + ' and changed its sign, so the product is −1 again.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="br-pic pq-sm">' + picS() + '</div>'));
    const bl = makeBlanks(ctl, mm(fr(2, 3) + ' × ' + neg(fr(3, 2)) + ' =') + '{}', ctx, ['The product of the two gradients']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === -1) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number. Start a negative number with a minus sign.';
        if (v === 1) return 'The size is right. But one gradient is positive and the other is negative. What sign does the product have?';
        if (v === -6 || v === 6) return 'That is the tops multiplied together. Multiply the bottoms together as well, then simplify the fraction.';
        if (v === 0) return 'The gradients are multiplied, not added. Multiply the tops together and the bottoms together.';
        return 'Multiply the tops, 2 × −3, and the bottoms, 3 × 2. Then simplify the fraction you get.';
      },
      win: () => mm(fr(2, 3) + ' × ' + neg(fr(3, 2)) + ' = ' + fr('−6', 6) + ' = −1') + '. A different pair of segments at a right angle, and the same product.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([-1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Lines that meet at a right angle are <b>perpendicular</b>. The gradients of perpendicular lines <b>multiply to −1</b>.',
  sub: 'Each gradient is the <b>negative reciprocal</b> of the other: flip the fraction and change the sign. ' + HALF + ' becomes ' + fr('−2', 1) + ', and ' + fr(2, 3) + ' becomes ' + neg(fr(3, 2)) + '.',
  show(stage) { stage.append(h('<div class="br-pic">' + picT(2) + '</div>')); }
},

/* 7 */ {
  prompt: 'The blue line has gradient 3. What is the gradient of a line perpendicular to it?',
  why: () => whyBox(whyD(), 14, [
    'Give the blue triangle a quarter turn: its 1 across and 3 up become 3 across and 1 up. Reading from left to right, the purple line goes down 1 for every 3 across: ' + neg(THIRD) + '.',
    'Both changes are needed. −3 only changes the sign: ' + mx('3 × −3 = −9') + '. ' + THIRD + ' only flips the fraction: ' + mm('3 × ' + THIRD + ' = 1') + '. ' + neg(THIRD) + ' does both: ' + mm('3 × ' + neg(THIRD) + ' = −1') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(15rem,33vh)', alt: 'Coordinate grid with a line through (0, 0) and (1, 3)' }, PD));
    // The line a wrong answer would give, drawn in purple so the student can see it is not at a right angle.
    const show = B => { pl.clear(); pl.under((B ? fullLine(pl, O, B, 'v') : '') + blueD(pl)); };
    show(null);
    const ch = makeChoices(ctl, [mm('−3'), THIRD, neg(THIRD), mm('3')], ctx);
    ch.wrap.classList.add('gr-four');
    ch.wrap.addEventListener('click', () => show(null));
    const why = [
      mx('3 × −3 = −9') + ', not −1. Changing only the sign gives the mirror image of the blue line. It is drawn in purple: look at the angle between the two lines.',
      mm('3 × ' + THIRD + ' = 1') + ', not −1. Flipping the fraction without changing the sign gives another uphill line. It is drawn in purple: look at the angle between the two lines.',
      '',
      'A gradient of 3 is the blue line’s own gradient. Equal gradients make lines parallel, not perpendicular.'
    ];
    const wrongLine = [[1, -3], [3, 1], null, null];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); show(wrongLine[s]); return why[s]; },
      win: () => neg(THIRD) + '. Write 3 as ' + fr(3, 1) + ', flip it to get ' + THIRD + ', and change the sign. Check: ' + mm('3 × ' + neg(THIRD) + ' = −1') + '.',
      won() { ch.mark(2, 'good'); ch.lock(); pl.clear(); pl.under(perpD(pl) + blueD(pl)); },
      solve() { ch.set([2]); }
    };
  }
},

/* 8 */ {
  prompt: 'The blue line has gradient ' + neg(fr(2, 5)) + '. What is the gradient of a line perpendicular to it?',
  why: () => whyBox(whyE(), 14, [
    'Flip ' + fr(2, 5) + ' to get ' + fr(5, 2) + '. The blue gradient is negative, so the perpendicular gradient is positive: ' + fr(5, 2) + '.',
    'Check by multiplying: ' + mm(neg(fr(2, 5)) + ' × ' + fr(5, 2) + ' = ' + fr('−10', 10) + ' = −1') + '. The blue line goes downhill, so the purple line goes uphill.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(14rem,31vh)', alt: 'Coordinate grid with a line through (0, 4) and (5, 2)' }, PE));
    pl.under(blueE(pl));
    const bl = makeFrac(ctl, '<span class="m">perpendicular gradient =</span>', ctx);
    return {
      check() {
        return gradePerp(bl, -2, 5, {
          sign: 'You changed the sign but did not flip the fraction. Check by multiplying: ' + mm(neg(fr(2, 5)) + ' × ' + fr(2, 5) + ' = ' + neg(fr(4, 25))) + ', not −1.',
          flip: 'You flipped the fraction but kept the negative sign. Check by multiplying: a negative times a negative is positive, so the product is 1, not −1.',
          same: 'That is the blue line’s own gradient, which gives a parallel line. A perpendicular line needs a gradient that multiplies with it to make −1.',
          hint: 'Do two things to ' + neg(fr(2, 5)) + ': flip the fraction, and change its sign. Then check that the two gradients multiply to −1.'
        });
      },
      win: () => fr(5, 2) + '. Flip ' + fr(2, 5) + ' to get ' + fr(5, 2) + ', and change the sign from negative to positive. Check: ' + mm(neg(fr(2, 5)) + ' × ' + fr(5, 2) + ' = −1') + '.',
      won() { bl.mark('good'); bl.lock(); pl.clear(); pl.under(perpE(pl) + blueE(pl)); },
      solve() { bl.set([5, 2]); }
    };
  }
},

/* 9 */ {
  prompt: 'A line is perpendicular to ' + eq('y = −4x + 3') + '. What is its gradient?',
  sub: 'No picture this time. Type the gradient as a fraction.',
  why: () => whyBox(whyF(), 13, [
    'The gradient of ' + eq('y = −4x + 3') + ' is −4, the number that multiplies ' + mx('x') + '. Write it as ' + fr('−4', 1) + '.',
    'Flip it and change the sign: ' + QUARTER + '. Check: ' + mm('−4 × ' + QUARTER + ' = −1') + '. The 3 only says where the line crosses the ' + mx('y') + '-axis.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, '<span class="m">perpendicular gradient =</span>', ctx);
    const three = 'You have used the 3. That is where the line crosses the ' + mx('y') + '-axis. The gradient is the number that multiplies ' + mx('x') + '.';
    return {
      check() {
        return gradePerp(bl, -4, 1, {
          sign: 'You changed the sign but did not flip the fraction. Check by multiplying: ' + mx('−4 × 4 = −16') + ', not −1. Write −4 as ' + fr('−4', 1) + ' first.',
          flip: 'You flipped the fraction but kept the negative sign. A negative times a negative is positive, so the product is 1, not −1.',
          same: 'That is the gradient of ' + eq('y = −4x + 3') + ' itself, which gives a parallel line.',
          extra: (a, b) => (Math.abs(a) === 3 * Math.abs(b) || Math.abs(b) === 3 * Math.abs(a)) ? three : '',
          hint: 'First read the gradient from the equation: it is the number that multiplies ' + mx('x') + '. Then flip it and change its sign.'
        });
      },
      win: () => QUARTER + '. The gradient of ' + eq('y = −4x + 3') + ' is −4, or ' + fr('−4', 1) + '. Flip it and change the sign: ' + mm('−4 × ' + QUARTER + ' = −1') + '.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([1, 4]); }
    };
  }
},

/* 10 */ {
  prompt: 'Sort each pair of lines: parallel, perpendicular or neither?',
  sub: 'Drag each pair into a box, or tap a pair and then a box.',
  why: () => whyBox('<div class="pq-four">' + [[M_PAR(), '2 and 2', 'parallel'], [M_PERP(), '2 × ' + neg(HALF) + ' = −1', 'perpendicular'], [M_NEI(), '2 × −2 = −4', 'neither'], [M_HV(), 'flat and upright', 'perpendicular']]
    .map(f => '<figure>' + f[0] + '<figcaption><span class="m">' + f[1] + '</span><b>' + f[2] + '</b></figcaption></figure>').join('') + '</div>', 21, [
    'Compare the gradients. Equal gradients: parallel. A product of −1: perpendicular. Anything else, like 2 and −2 with a product of −4: neither.',
    'A vertical line has no gradient, so ' + eq('y = 4') + ' and ' + eq('x = 1') + ' cannot be tested by multiplying. But a horizontal line and a vertical line always meet at a right angle.'
  ]),
  build(stage, ctl, ctx) {
    const BIN = ['Parallel', 'Perpendicular', 'Neither'];
    const e2 = mm(it('y = −') + fr(it('x'), 2) + ' + 3');
    const pairs = [
      { a: eq('y = 2x + 1'), b: eq('y = 2x − 4'), t: 0, say: () => eq('y = 2x + 1') + ' and ' + eq('y = 2x − 4') + ' both have gradient 2. The +1 and the −4 only slide a line up or down. What do equal gradients mean?' },
      { a: eq('y = 2x + 1'), b: e2, t: 1, say: k => k === 0
        ? 'The gradients of ' + eq('y = 2x + 1') + ' and ' + e2 + ' are 2 and ' + neg(HALF) + '. They are not equal, so these lines are not parallel. Try multiplying them.'
        : 'Multiply the gradients of ' + eq('y = 2x + 1') + ' and ' + e2 + ' before you decide: 2 × ' + neg(HALF) + '.' },
      { a: eq('y = 2x'), b: eq('y = −2x'), t: 2, say: k => k === 1
        ? 'For ' + eq('y = 2x') + ' and ' + eq('y = −2x') + ', multiply the gradients: ' + mx('2 × −2 = −4') + ', not −1. Opposite signs alone give a mirror image, not a right angle.'
        : eq('y = 2x') + ' goes uphill and ' + eq('y = −2x') + ' goes downhill. Their gradients, 2 and −2, are not equal, so the lines cross.' },
      { a: eq('y = 4'), b: eq('x = 1'), t: 1, say: () => 'Picture ' + eq('y = 4') + ' and ' + eq('x = 1') + '. One is a horizontal line and the other is a vertical line. What angle do they make where they cross?' }
    ];
    const place = pairs.map(() => 'tray');
    let sel = null, locked = false;
    const bins = h('<div class="bins pq-three">' + BIN.map((n, k) => '<div class="bin" data-drop="s' + k + '"><button type="button" class="bin-h">' + n + '</button><div class="bin-c"></div></div>').join('') + '</div>');
    const tray = h('<div class="chips" data-drop="tray"></div>');
    stage.append(bins); ctl.append(tray);
    const hostOf = w => w === 'tray' ? tray : $('.bin[data-drop=' + w + '] .bin-c', bins);
    const chips = pairs.map((p, i) => {
      const c = h('<button type="button" class="chip pq-chip">' + p.a + p.b + '</button>');
      c.onclick = () => { if (locked) return; sel = sel === i ? null : i; draw(); };
      draggable(c, { accept: ['s0', 's1', 's2', 'tray'], onDrop: t => move(i, t.getAttribute('data-drop')) });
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
        const wrong = [2, 3, 1, 0].filter(i => place[i] !== 's' + pairs[i].t);        // the sign-only trap first, then the special case
        if (!wrong.length) return true;
        wrong.forEach(i => chips[i].classList.add('bad'));
        const i = wrong[0];
        return pairs[i].say(+place[i].slice(1)) + (wrong.length > 1 ? ' Then look again at the other highlighted ' + (wrong.length > 2 ? 'pairs' : 'pair') + '.' : '');
      },
      win: () => 'Equal gradients, 2 and 2: parallel. A product of −1, from 2 × ' + neg(HALF) + ': perpendicular. ' + eq('y = 2x') + ' and ' + eq('y = −2x') + ' are neither, because ' + mx('2 × −2 = −4') + '. A horizontal line and a vertical line are always perpendicular.',
      won() { locked = true; chips.forEach(c => { c.classList.remove('sel', 'bad'); c.classList.add('good'); }); },
      solve() { pairs.forEach((p, i) => { place[i] = 's' + p.t; }); sel = null; chips.forEach(c => c.classList.remove('bad')); draw(); }
    };
  }
},

/* 11 */ {
  prompt: 'A ' + pt(QA) + ', B ' + pt(QB) + ', C ' + pt(QC) + ' and D ' + pt(QD) + ' are joined in order. Find the gradients of AB and BC.',
  why: () => whyBox(picR(1), 13, [
    'AB, from ' + pt(QA) + ' to ' + pt(QB) + ': rise 2 and run 4, so the gradient is ' + fr(2, 4) + ' = ' + HALF + '. BC, from ' + pt(QB) + ' to ' + pt(QC) + ': rise = ' + mx('4 − 2 = 2') + ' and run = ' + mx('3 − 4 = −1') + ', so the gradient is ' + fr(2, '−1') + ' = −2.',
    mm(HALF + ' × −2 = −1') + ', so AB and BC are perpendicular. The corner at B is a right angle.'
  ]),
  then: {
    prompt: 'Is ABCD a rectangle?',
    sub: 'Check the other two sides, DC and AD.',
    why: () => whyBox(picR(2), 13, [
      'DC, from ' + pt(QD) + ' to ' + pt(QC) + ': rise 2 and run 4, gradient ' + HALF + ', equal to AB. AD, from ' + pt(QA) + ' to ' + pt(QD) + ': rise 2 and run −1, gradient −2, equal to BC.',
      'Opposite sides are parallel, and sides that meet have gradients that multiply to −1. So every corner is a right angle, and ABCD is a rectangle.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const ch = makeChoices(ctl, ['Yes. DC is parallel to AB, and AD is parallel to BC', 'No. DC and AB have different gradients', 'No. Only the corner at B is a right angle', 'Coordinates are not enough to tell'], ctx);
      ch.wrap.classList.add('gr-tight');
      const why = [
        '',
        'Work out the gradient of DC from ' + pt(QD) + ' to ' + pt(QC) + ': the rise is 4 − 2 and the run is 3 − (−1). Simplify the fraction before you compare it with AB.',
        'Find the gradients of DC and AD, then compare them with AB and BC. What do they tell you about the other three corners?',
        'Coordinates give the gradient of every side, and gradients show which sides are parallel and which are perpendicular. Find the gradients of DC and AD.'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 0) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => 'Yes. DC has gradient ' + fr(2, 4) + ' = ' + HALF + ', the same as AB. AD has gradient ' + fr(2, '−1') + ' = −2, the same as BC. Two pairs of parallel sides and a right angle make a rectangle.',
        won() { ch.mark(0, 'good'); ch.lock(); pl.clear(); pl.under(quadArt(pl, 2)); },
        solve() { ch.set([0]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(14rem,31vh)', fixed: dotsR(), alt: 'Quadrilateral with corners A (0, 0), B (4, 2), C (3, 4) and D (−1, 2)' }, PR));
    pl.under(quadArt(pl, 0));
    const bl = makeBlanks(ctl, '<span class="pq-grp"><span>Gradient of AB =</span>' + FBX + '</span><span class="pq-grp"><span>Gradient of BC =</span>' + FBX + '</span>', ctx,
      ['Gradient of AB, the top number', 'Gradient of AB, the bottom number', 'Gradient of BC, the top number', 'Gradient of BC, the bottom number']);
    return {
      pl,
      check() {
        const ab = gradeFrac(bl, 2, 4, {
          flip: 'For AB you have the run on top. Gradient is rise over run.',
          sign: 'AB goes uphill from left to right, so its gradient is positive.',
          hint: 'For AB, from ' + pt(QA) + ' to ' + pt(QB) + ': the rise is 2 − 0 and the run is 4 − 0. Put the rise over the run.'
        }, 0);
        if (ab !== true) return ab;
        return gradeFrac(bl, 2, -1, {
          sign: 'AB is right. For BC the steepness is right too, but from B to C the line goes up while it moves to the left. What sign is that run, and so the gradient?',
          flip: 'AB is right. For BC you have the run on top. From B ' + pt(QB) + ' to C ' + pt(QC) + ', the rise is 4 − 2 and the run is 3 − 4.',
          both: 'AB is right. For BC, the rise is 4 − 2 and the run is 3 − 4. Put the rise on top and keep the sign of the run.',
          hint: 'AB is right. For BC, from ' + pt(QB) + ' to ' + pt(QC) + ': the rise is 4 − 2 and the run is 3 − 4. Keep the signs.'
        }, 2);
      },
      win: () => 'AB has gradient ' + fr(2, 4) + ' = ' + HALF + ' and BC has gradient ' + fr(2, '−1') + ' = −2. Since ' + mm(HALF + ' × −2 = −1') + ', AB and BC are perpendicular: the corner at B is a right angle.',
      won() { bl.mark('good'); bl.lock(); pl.under(cornerB(pl)); },
      solve() { bl.set([1, 2, -2, 1]); },
      recap: () => 'AB has gradient ' + HALF + ' and BC has gradient −2, so the corner at B is a right angle.'
    };
  }
},

/* 12 */ {
  prompt: 'A line has gradient 4. Three students find the gradient of a perpendicular line. Agree or disagree with each one.',
  why: () => whyBox(whyW(), 12, [
    'Gradient 4 is ' + fr(4, 1) + '. Flip it: ' + QUARTER + '. Change the sign: ' + neg(QUARTER) + '. Check: ' + mm('4 × ' + neg(QUARTER) + ' = −1') + '.',
    'Leo’s −4 gives ' + mx('4 × −4 = −16') + ' and Priya’s ' + QUARTER + ' gives ' + mm('4 × ' + QUARTER + ' = 1') + '. Only a product of −1 means a right angle.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Leo', 'Priya', 'Tom'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Perpendicular lines go opposite ways, so I change the sign. The gradient is −4.”', agree: false,
        hint: 'Multiply Leo’s gradient by 4. Do you get −1?', why: mx('4 × −4 = −16') + '. Changing only the sign gives the mirror image of the line.' },
      { who: who[1], say: '“Perpendicular means turned over, so I flip the fraction. The gradient is ' + QUARTER + '.”', agree: false,
        hint: 'Both of Priya’s lines go uphill. Can two uphill lines meet at a right angle?', why: mm('4 × ' + QUARTER + ' = 1') + '. Flipping without changing the sign gives another uphill line.' },
      { who: who[2], say: '“I flip the fraction and change the sign. The gradient is ' + neg(QUARTER) + ', because ' + mm('4 × ' + neg(QUARTER) + ' = −1') + '.”', agree: true,
        hint: 'Check Tom’s multiplication. What must the gradients of perpendicular lines multiply to?', why: 'The negative reciprocal: flip and change the sign, so the product is −1.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Tom has it. A quarter turn swaps the rise and the run and reverses the slope, so the perpendicular gradient is the negative reciprocal: flip the fraction <b>and</b> change the sign.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Lines that never meet'], [4, 'A quarter turn'], [8, 'Perpendicular gradients'], [11, 'Parallel, perpendicular or neither'], [13, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Gradients show when lines are parallel and when they are perpendicular.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + M_PAR() + '</span><span>Parallel lines never meet. They have equal gradients.</span></li>' +
    '<li><span class="art">' + M_PERP() + '</span><span>Perpendicular lines meet at a right angle. Their gradients multiply to −1.</span></li>' +
    '<li><span class="art"><span class="m">' + fr(2, 3) + '→' + neg(fr(3, 2)) + '</span></span><span>To find a perpendicular gradient, flip the fraction and change the sign. Doing only one of the two is not enough.</span></li>' +
    '<li><span class="art">' + M_HV() + '</span><span>A horizontal line and a vertical line are perpendicular too, even though a vertical line has no gradient.</span></li></ul>'));
}
