/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const mx = s => '<span class="m">' + s + '</span>';
const xv = '<span class="m"><i>x</i></span>', yv = '<span class="m"><i>y</i></span>';
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m ct-nw">' + fmt(p).replace(' ', '&nbsp;') + '</span>';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const same = (a, b) => a.length === b.length && a.every((p, i) => eq(p, b[i]));
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);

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

// Integer boxes inside a line of text: each {} in html becomes a box. Negatives allowed (from plotting-points).
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer ct-blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
const BOXES = '<span class="m">(</span>{}<span class="m">,</span>{}<span class="m">)</span>';
const XY = ['x-coordinate', 'y-coordinate'];
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';

// makeTrans(host, label, ctx): a translation typed as two parts: a whole number of units with right or left, and a
// whole number of units with up or down. A part of 0 units needs no direction.
// vec() gives [dx, dy] (right and up are positive), or null when a box does not hold a whole number.
function makeTrans(host, label, ctx) {
  const part = (name, a, b) => '<span class="ct-part"><input type="text" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="Units ' + name + '"><span>units</span>' +
    '<span class="yn" role="group" aria-label="Direction ' + name + '"><button type="button" aria-pressed="false">' + a + '</button><button type="button" aria-pressed="false">' + b + '</button></span></span>';
  const row = h('<div class="answer ct-trans"><span class="ct-tl">' + label + '</span>' + part('across', 'right', 'left') + '<span class="ct-and">and</span>' + part('up or down', 'up', 'down') + '</div>');
  const parts = [...row.querySelectorAll('.ct-part')].map(p => ({ inp: $('input', p), btns: [...p.querySelectorAll('button')], dir: null }));
  let locked = false;
  const num = p => { const s = p.inp.value.trim(); return /^\d+$/.test(s) ? +s : NaN; };
  const ready = () => parts.every(p => p.inp.value.trim() !== '' && (p.dir !== null || num(p) === 0));
  const paint = () => parts.forEach(p => p.btns.forEach((b, k) => b.setAttribute('aria-pressed', p.dir === k)));
  const clear = () => parts.forEach(p => { p.inp.classList.remove('bad', 'good'); p.btns[0].parentElement.classList.remove('bad', 'good'); });
  parts.forEach(p => {
    p.inp.addEventListener('input', () => { clear(); ctx.touch(ready()); });
    p.inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
    p.btns.forEach((b, k) => { b.onclick = () => { if (locked) return; p.dir = k; paint(); clear(); ctx.touch(ready()); }; });
  });
  host.append(row);
  return {
    vec() { const n = parts.map(num); if (n.some(isNaN)) return null; return n.map((v, i) => v === 0 ? 0 : v * (parts[i].dir === 0 ? 1 : -1)); },
    // c: 'bad' or 'good'; only: [0] for the across part, [1] for the up-or-down part
    mark(c, only) { parts.forEach((p, i) => { if (only && !only.includes(i)) return; p.inp.classList.add(c); p.btns[0].parentElement.classList.add(c); }); },
    set(v) { v.forEach((d, i) => { parts[i].inp.value = Math.abs(d); parts[i].dir = d === 0 ? null : d > 0 ? 0 : 1; }); paint(); },
    lock() { locked = true; parts.forEach(p => { p.inp.disabled = true; p.btns.forEach(b => { b.disabled = true; }); }); }
  };
}
const WHOLE = 'Type a whole number of units in each box, using digits only.';
// a translation in words: say([7, 5]) is "7 right and 5 up"
const say = v => (v[0] ? Math.abs(v[0]) + (v[0] > 0 ? ' right' : ' left') : '') + (v[0] && v[1] ? ' and ' : '') + (v[1] ? Math.abs(v[1]) + (v[1] > 0 ? ' up' : ' down') : '');

// One choice per row (from index-laws). rows: [{ lab, ans, why: [feedback if option 0 was picked, if option 1 was] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="ct-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="ct-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
    btns.forEach((b, k) => { b.onclick = () => {
      if (locked) return;
      pick[i] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', j === k));
      row.classList.remove('bad', 'good');
      ctx.touch(pick.every(p => p !== null));
    }; });
    list.append(row);
    return { row, btns };
  });
  host.append(list);
  return {
    // true, or the feedback for the first row that is wrong
    judge() {
      const wrong = rows.map((r, i) => pick[i] !== r.ans ? i : -1).filter(i => i >= 0);
      if (!wrong.length) return true;
      wrong.forEach(i => els[i].row.classList.add('bad'));
      return rows[wrong[0]].why[pick[wrong[0]]];
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ct-wy"><div class="ct-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ct-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- the Cartesian plane (makePlane from plotting-points) ---------- */
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
// The student's coordinates are never printed while they work: reading them off would give the answer away.
// o: { x: [min, max], y: [min, max], ux (drawing units per step), fixed: [{ p, c: point class, t: label, dx, dy }],
//      max: most points, names: ['A′', 'B′'] (one named point per slot), cls: the class of the student's points
//      ('v' is purple, for an image), h: CSS height when the card needs a smaller picture,
//      still: true (a picture only), nonum: true (no numbers on the axes, for a small picture),
//      padL, padR: the margins left and right of the grid in drawing units (default 24) }
// Grid points are 28 px apart or more on a 390 px phone when the plane is at most 10 units wide and high and
// has padL: 14 and padR: 20 (a card where the student taps grid points).
function makePlane(host, o, onChange) {
  const x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
  const ux = o.ux || Math.max(20, Math.min(44, Math.round(290 / Math.max(x1 - x0, y1 - y0)))), uy = ux;
  const L = o.padL || 24, T = 22, R = o.padR || 24, B = 20, W = (x1 - x0) * ux, H = (y1 - y0) * uy;
  const X = v => L + (v - x0) * ux, Y = v => T + (y1 - v) * uy;
  const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);       // where the axes sit
  const names = o.names || null, max = names ? names.length : (o.max || 1);
  const fixed = (o.fixed || []).map(f => Array.isArray(f) ? { p: f } : f);
  let pts = Array(max).fill(null), locked = !!o.still, drag = null, cur = null, msg = '';

  let bg = '<rect class="ct-bg" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>';
  for (let i = x0; i <= x1; i++) bg += '<line class="ct-gl" x1="' + X(i) + '" y1="' + T + '" x2="' + X(i) + '" y2="' + (T + H) + '"/>';
  for (let j = y0; j <= y1; j++) bg += '<line class="ct-gl" x1="' + L + '" y1="' + Y(j) + '" x2="' + (L + W) + '" y2="' + Y(j) + '"/>';
  bg += '<path class="ct-ax" d="M' + (X(x0) - (x0 < 0 ? 8 : 0)) + ' ' + Y(ay) + 'H' + (X(x1) + 8) + 'M' + X(ax) + ' ' + (Y(y0) + (y0 < 0 ? 8 : 0)) + 'V' + (Y(y1) - 8) + '"/>';
  if (!o.nonum) {
    for (let i = x0; i <= x1; i++) if (i !== ax) bg += '<text class="ct-n" x="' + X(i) + '" y="' + (Y(ay) + 14) + '" text-anchor="middle">' + nf(i) + '</text>';
    for (let j = y0; j <= y1; j++) if (j !== ay) bg += '<text class="ct-n" x="' + (X(ax) - 6) + '" y="' + (Y(j) + 4) + '" text-anchor="end">' + nf(j) + '</text>';
    bg += '<text class="ct-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';
  }
  bg += '<text class="ct-v" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">x</text><text class="ct-v" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">y</text>';
  const vw = L + W + R, vh = T + H + B;
  const svg = h('<svg class="ct-grid' + (locked ? ' locked' : '') + '" viewBox="0 0 ' + vw + ' ' + vh + '" style="--ct-ar:' + (vw / vh).toFixed(4) + (o.h ? ';--ct-h:' + o.h : '') + '" role="img"' + (o.still ? '' : ' tabindex="0"') + '>' +
    bg + '<g class="ct-under"></g><g class="ct-live"></g><g class="ct-shapes"></g><g class="ct-pts"></g><g class="ct-over"></g></svg>');
  const layer = $('.ct-pts', svg), liveG = $('.ct-live', svg), underG = $('.ct-under', svg), shapeG = $('.ct-shapes', svg), overG = $('.ct-over', svg);
  const wrap = h('<div class="ct-wrap"></div>'), read = h('<div class="ct-read" aria-live="polite"></div>');
  wrap.append(svg);
  if (!o.still) wrap.append(read);
  host.append(wrap);

  // A label beside a point. It flips to the left of points near the right-hand edge.
  const lab = (p, text, cls, dx, dy) => {
    const left = dx != null ? dx < 0 : p[0] > x1 - 1.4;
    return '<text class="ct-lb' + (cls ? ' ' + cls : '') + '" x="' + (X(p[0]) + (dx != null ? dx : left ? -10 : 10)) + '" y="' + (Y(p[1]) + (dy != null ? dy : -9)) + '"' + (left ? ' text-anchor="end"' : '') + '>' + text + '</text>';
  };
  const circle = (p, cls, r) => '<circle class="ct-p' + (cls ? ' ' + cls : '') + '" r="' + r + '" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '"/>';
  const placed = () => pts.filter(p => p);
  function status() {
    if (msg) return msg;
    const n = placed().length, f = pts.findIndex(p => !p);
    if (names) return f >= 0 ? 'Tap a crossing to place ' + names[f] : 'Drag a point to move it, or tap it to take it off';
    if (!n) return 'Tap a crossing to place the point';
    return 'Drag the point, or tap another crossing, to move it';
  }
  function draw() {
    layer.innerHTML = fixed.map(f => circle(f.p, f.c == null ? 'fx' : f.c, 6) + (f.t ? lab(f.p, f.t, f.tc || '', f.dx, f.dy) : '')).join('') +
      pts.map((p, i) => p ? circle(p, o.cls || '', 7) + (names ? lab(p, names[i], 'nm') : '') : '').join('') +
      (cur && !locked ? '<circle class="ct-cur" r="11" cx="' + X(cur[0]) + '" cy="' + Y(cur[1]) + '"/>' : '');
    if (!locked) read.textContent = status();
    if (!o.say) svg.setAttribute('aria-label', 'Coordinate grid with ' + plural(fixed.length + placed().length, 'point') + (locked ? '' : '. Arrow keys move a marker. Enter places or removes a point.'));
  }
  if (o.say) svg.setAttribute('aria-label', o.say);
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
    note('Every point is placed. Drag one to move it, or tap it to take it off.');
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
    svg, X, Y, fixed, lab, circle, x: o.x, y: o.y,
    pts: () => pts.map(p => p ? p.slice() : null),
    set(a) { pts = Array(max).fill(null); a.forEach((p, i) => { pts[i] = p.slice(); }); msg = ''; draw(); },
    lock() { locked = true; cur = null; svg.classList.add('locked'); read.textContent = ''; draw(); },
    redraw: draw,
    shapes(s) { shapeG.innerHTML = s; },
    under(s) { underG.insertAdjacentHTML('beforeend', s); },
    live(s) { liveG.innerHTML = s; },                     // one layer that is replaced each time (the arm to the student's point)
    over(s) { overG.insertAdjacentHTML('beforeend', s); }
  };
}

// A dashed route from p across and then up or down to q, with the two legs labelled ("6 right", "2 down").
// vfirst: true goes up or down first, then across.
function steps(pl, p, q, vfirst) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  if (vfirst) return '<path class="ct-gd" d="M' + pl.X(p[0]) + ' ' + pl.Y(p[1]) + 'V' + pl.Y(q[1]) + 'H' + pl.X(q[0]) + '"/>' +
    '<text class="ct-st" x="' + (pl.X(p[0]) + 6) + '" y="' + (pl.Y(p[1] + dy / 2) + 4) + '">' + say([0, dy]) + '</text>' +
    '<text class="ct-st" x="' + pl.X(p[0] + dx / 2) + '" y="' + (pl.Y(q[1]) + (dy > 0 ? -6 : 15)) + '" text-anchor="middle">' + say([dx, 0]) + '</text>';
  let s = '<path class="ct-gd" d="M' + pl.X(p[0]) + ' ' + pl.Y(p[1]) + 'H' + pl.X(q[0]) + 'V' + pl.Y(q[1]) + '"/>';
  if (dx) s += '<text class="ct-st" x="' + pl.X(p[0] + dx / 2) + '" y="' + (pl.Y(p[1]) + (dy > 0 ? 15 : -6)) + '" text-anchor="middle">' + say([dx, 0]) + '</text>';
  if (dy) s += '<text class="ct-st" x="' + (pl.X(q[0]) + (dx < 0 ? -6 : 6)) + '" y="' + (pl.Y(p[1] + dy / 2) + 4) + '"' + (dx < 0 ? ' text-anchor="end"' : '') + '>' + say([0, dy]) + '</text>';
  return s;
}

/* ---------- transformations and makeShape ---------- */
// apply(points, t): the image of a list of points [[x, y], ...] under the transformation t:
//   { type: 'translate', dx, dy } (right and up are positive),
//   { type: 'reflect', axis: 'x' or 'y' } (the mirror line is that axis),
//   { type: 'rotate', turns: quarter turns anticlockwise (negative for clockwise), about: [x, y] (default the origin) }.
function apply(pts, t) {
  return pts.map(p => {
    if (t.type === 'translate') return [p[0] + t.dx, p[1] + t.dy];
    if (t.type === 'reflect') return t.axis === 'x' ? [p[0], -p[1] + 0] : [-p[0] + 0, p[1]];
    const c = t.about || [0, 0], n = (((t.turns || 0) % 4) + 4) % 4;
    let x = p[0] - c[0], y = p[1] - c[1];
    for (let i = 0; i < n; i++) { const nx = -y; y = x; x = nx; }
    return [x + c[0] + 0, y + c[1] + 0];
  });
}
const flip = (pts, axis) => apply(pts, { type: 'reflect', axis });
// rot(points, turns, about): quarter turns anticlockwise (negative for clockwise) about a point (default the origin)
const rot = (pts, turns, about) => apply(pts, { type: 'rotate', turns, about });
const O = [0, 0];
// true when b is a slide of a: every corner has moved by the same amounts
const isSlide = (a, b) => b.every(Boolean) && b.every((q, i) => q[0] - a[i][0] === b[0][0] - a[0][0] && q[1] - a[i][1] === b[0][1] - a[0][1]);
const d2 = (a, b) => (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]);     // the square of the distance between two points
// The arm of a rotation: a dashed line on the plane pl from the centre c to the point p. cls: 'obj' (yellow) or 'img' (purple).
const armSvg = (pl, c, p, cls) => '<line class="ct-arm ' + cls + '" x1="' + pl.X(c[0]) + '" y1="' + pl.Y(c[1]) + '" x2="' + pl.X(p[0]) + '" y2="' + pl.Y(p[1]) + '"/>';
// A right-angle mark at c between the arms to p and q. Nothing is drawn unless the two arms are at right angles.
function sqSvg(pl, c, p, q) {
  const a = [p[0] - c[0], p[1] - c[1]], b = [q[0] - c[0], q[1] - c[1]];
  const la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]);
  if (!la || !lb || a[0] * b[0] + a[1] * b[1] !== 0) return '';
  const s = 10, ua = [a[0] / la * s, -a[1] / la * s], ub = [b[0] / lb * s, -b[1] / lb * s], f = v => v.toFixed(1);
  return '<path class="ct-sq" d="M' + f(pl.X(c[0]) + ua[0]) + ' ' + f(pl.Y(c[1]) + ua[1]) + 'l' + f(ub[0]) + ' ' + f(ub[1]) + 'l' + f(-ua[0]) + ' ' + f(-ua[1]) + '"/>';
}
// A shape on a plane pl: the polygon, a dot on each corner and (labs) a letter outside each corner.
function shapeSvg(pl, pts, cls, labs) {
  const px = pts.map(p => [pl.X(p[0]), pl.Y(p[1])]);
  const c = [px.reduce((t, p) => t + p[0], 0) / px.length, px.reduce((t, p) => t + p[1], 0) / px.length];
  let s = '<polygon class="ct-sh ' + cls + '" points="' + px.map(p => p[0] + ',' + p[1]).join(' ') + '"/>';
  px.forEach(p => { s += '<circle class="ct-vx ' + cls + '" r="3.5" cx="' + p[0] + '" cy="' + p[1] + '"/>'; });
  if (labs) px.forEach((p, i) => {
    const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1;
    s += '<text class="ct-lb nm" x="' + (p[0] + (p[0] - c[0]) / d * 15).toFixed(1) + '" y="' + (p[1] + (p[1] - c[1]) / d * 15 + 5).toFixed(1) + '" text-anchor="middle">' + labs[i] + '</text>';
  });
  return s;
}
// makeShape(host, o, ctx): on makePlane, a yellow shape (the object, its corners labelled A, B, C) and a purple
// shape (the image, A′, B′, C′). From translations-and-reflections, with a rotate mode ('turn') added.
// o: { plane: the options for makePlane (x, y, h, say, ...), obj: the corners of the object [[x, y], ...],
//      labs: the corner letters (default A, B, C; null for none),
//      mode: 'place' the student taps the grid points of the image's corners in order (A′ first);
//            'turn'  two buttons turn the image a quarter turn anticlockwise or clockwise about o.centre. The image
//                    starts on top of the object. No count of the turns is shown: the student counts them;
//            'pick'  the student taps one of the points in o.picks: [{ p, t: its letter, dx, dy }] (with no picks,
//                    the corners of the object are the buttons);
//            'still' (default) a picture only,
//      centre: [x, y] the centre of rotation, drawn as a dark dot (clab: its letter, cdx, cdy: where the letter sits),
//      arm: the number of a corner (0 is A). A dashed arm is drawn from the centre to that corner of the object and,
//           once the image has that corner, to the same corner of the image, so the arm turns with the shape,
//      sq: true marks the right angle between the two arms (never while the student is still placing corners),
//      img: the corners of the image, for a still picture, ghost: a shape drawn as a dashed outline (a step on the
//      way, or a target), more: [shapes] extra yellow shapes with no letters, ctl: where the turn buttons go
//      (default: under the plane) }
// Returns { pl, image(): the corners of the image (null for a corner not yet placed), setImage(points),
//           turns(): the turns made in turn mode (anticlockwise quarter turns less clockwise ones), setTurns(n),
//           sel(): the point picked, setSel(i), mark('bad' | 'good' | ''), lock() }.
function makeShape(host, o, ctx) {
  const mode = o.mode || 'still', labs = o.labs === undefined ? ['A', 'B', 'C'] : o.labs, ilabs = labs ? labs.map(l => l + '′') : null;
  const C = o.centre || null, arm = o.arm == null ? -1 : o.arm;
  const picks = mode === 'pick' ? (o.picks || o.obj.map((p, i) => ({ p, t: labs[i], corner: true }))) : [];
  let img = o.img ? o.img.map(p => p.slice()) : mode === 'turn' ? o.obj.map(p => p.slice()) : null;
  let sel = null, locked = false, bar = null, note = null, n = 0;
  const fixed = (o.plane.fixed || []).concat(C ? [{ p: C, c: 'ctr', t: o.clab || '', dx: o.cdx, dy: o.cdy }] : []);
  const pl = makePlane(host, Object.assign({}, o.plane, { fixed }, mode === 'place' ? { names: ilabs, cls: 'v' } : { still: true }),
    mode === 'place' ? k => { pl.svg.classList.remove('bad'); draw(); ctx.touch(k === o.obj.length); } : null);
  function draw() {
    const im = mode === 'place' ? pl.pts() : img, onTop = mode === 'turn' && same(img, o.obj);
    let s = (o.more || []).map(m => shapeSvg(pl, m, 'obj', null)).join('');
    if (C && arm >= 0) {
      s += armSvg(pl, C, o.obj[arm], 'obj');
      if (im && im[arm] && !onTop) s += armSvg(pl, C, im[arm], 'img') + (o.sq && (mode !== 'place' || locked) ? sqSvg(pl, C, o.obj[arm], im[arm]) : '');
    }
    if (o.ghost) s += shapeSvg(pl, o.ghost, 'ghost', null);
    if (o.obj.length) s += shapeSvg(pl, o.obj, 'obj', labs);
    if (mode === 'place') {
      const ps = im.filter(Boolean);
      if (ps.length > 1) s += '<poly' + (ps.length === o.obj.length ? 'gon' : 'line') + ' class="ct-sh img" points="' + ps.map(p => pl.X(p[0]) + ',' + pl.Y(p[1])).join(' ') + '"/>';
    } else if (img) s += shapeSvg(pl, img, 'img', onTop ? null : ilabs);
    picks.forEach((k, i) => {
      if (!k.corner) s += '<circle class="ct-p ctr" r="6" cx="' + pl.X(k.p[0]) + '" cy="' + pl.Y(k.p[1]) + '"/>' + pl.lab(k.p, k.t, 'nm', k.dx, k.dy);
      if (sel === i) s += '<circle class="ct-ring" r="13" cx="' + pl.X(k.p[0]) + '" cy="' + pl.Y(k.p[1]) + '"/>';
      s += '<circle class="ct-hit" data-i="' + i + '" r="17" cx="' + pl.X(k.p[0]) + '" cy="' + pl.Y(k.p[1]) + '" tabindex="' + (locked ? -1 : 0) + '" role="button" aria-pressed="' + (sel === i) + '" aria-label="' + (k.corner ? 'Corner ' : 'Point ') + k.t + '"/>';
    });
    pl.shapes(s);
  }
  if (mode === 'turn') {
    bar = h('<div class="ct-move" role="group" aria-label="Turn the image"><button type="button" class="ct-b" data-d="1" aria-label="Quarter turn anticlockwise">↺ Anticlockwise</button>' +
      '<button type="button" class="ct-b" data-d="-1" aria-label="Quarter turn clockwise">Clockwise ↻</button></div>');
    note = h('<p class="ct-note" aria-live="polite"></p>');
    bar.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || locked) return;
      const next = rot(o.obj, n + +b.dataset.d, C);
      if (next.some(p => p[0] < pl.x[0] || p[0] > pl.x[1] || p[1] < pl.y[0] || p[1] > pl.y[1])) { note.textContent = 'The image cannot leave the grid.'; return; }
      note.textContent = ''; pl.svg.classList.remove('bad');
      n += +b.dataset.d; img = next; draw(); ctx.touch(true);
    });
    (o.ctl || host).append(bar, note);
  }
  if (mode === 'pick') {
    const choose = t => { const c = t.closest && t.closest('.ct-hit'); if (!c || locked) return false; sel = +c.dataset.i; pl.svg.classList.remove('bad'); draw(); const again = pl.svg.querySelector('.ct-hit[data-i="' + sel + '"]'); if (again) again.focus({ preventScroll: true }); ctx.touch(true); return true; };
    pl.svg.addEventListener('click', e => { choose(e.target); });
    pl.svg.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && choose(e.target)) { e.preventDefault(); e.stopPropagation(); } });
    pl.svg.classList.remove('locked');
  }
  draw();
  return {
    pl,
    image: () => mode === 'place' ? pl.pts() : img ? img.map(p => p.slice()) : null,
    setImage(pts) { if (mode === 'place') pl.set(pts); else img = pts.map(p => p.slice()); draw(); },
    turns: () => n,
    setTurns(k) { n = k; img = rot(o.obj, n, C); draw(); },
    sel: () => sel,
    setSel(i) { sel = i; draw(); },
    mark(c) { pl.svg.classList.remove('bad', 'good'); if (c) pl.svg.classList.add(c); },
    lock() { locked = true; pl.lock(); if (mode === 'pick') pl.svg.classList.add('locked'); if (bar) bar.querySelectorAll('button').forEach(b => { b.disabled = true; }); if (note) note.textContent = ''; draw(); }
  };
}
// A still picture of an object and its image, as HTML. draw(pl) may add to it with pl.under() and pl.over().
function shapePic(o, draw) {
  const d = document.createElement('div');
  const sh = makeShape(d, Object.assign({}, o, { mode: 'still' }), null);
  if (draw) draw(sh.pl);
  return sh.pl.svg.outerHTML;
}
// A still plane with single points on it and an arm from the origin to each one that asks for it.
// pts: [{ p, c: 'k' (yellow, the point) or 'v' (purple, an image), t: label, dx, dy, arm: 'obj' or 'img' }]
function pointStage(host, plane, pts) {
  const pl = makePlane(host, more(plane, { still: true, fixed: [{ p: O, c: 'ctr' }].concat(pts) }));
  pl.under(pts.map(f => f.arm ? armSvg(pl, O, f.p, f.arm) : '').join(''));
  return pl;
}
// The same picture as HTML, for a Why? panel or a bridge. draw(pl) may add to it.
function pointPic(plane, pts, draw) {
  const pl = pointStage(document.createElement('div'), plane, pts);
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}

/* ---------- the shapes (none is used in the two lessons) ---------- */
const TR = 'translations-and-reflections', RO = 'rotations';
const T1 = [[2, -4], [5, -4], [5, -2]], V1 = [-7, 6], T1I = apply(T1, { type: 'translate', dx: V1[0], dy: V1[1] });
const P1 = { x: [-6, 6], y: [-5, 5], h: 'min(19rem,40vh)', say: 'A coordinate grid with a yellow triangle A B C at the bottom right and its purple image, the same way up, at the top left. A is at (2, −4) and A′ at (−5, 2)' };
const PTAP = { x: [-5, 5], y: [-5, 5], h: 'min(23rem,44vh)', padL: 14, padR: 20 };       // grid points 28 px apart or more on a phone
const T2 = [[-4, 2], [-2, 2], [-2, 5]], T2I = flip(T2, 'y');
const Q3 = [-6, 4], Q3I = [6, -4];
const P3 = { x: [-7, 7], y: [-5, 5], h: 'min(15rem,32vh)', say: 'A coordinate grid with the point (−6, 4), its image (6, −4) and a dashed arm from the origin to each one. The two arms make one straight line' };
const T4 = [[-4, -5], [-2, -5], [-2, -2]], C4 = [-5, -4], T4I = rot(T4, -1, C4);
const P4 = { x: [-7, 2], y: [-7, 2], h: 'min(23rem,44vh)', padL: 14, padR: 20 };        // 9 units each way: every own-corner image fits
const Q5 = [-3, 5], Q5I = [-3, -5];
const P5 = { x: [-6, 6], y: [-6, 6], h: 'min(16rem,34vh)', say: 'A coordinate grid with the point (−3, 5) above the x-axis and its image (−3, −5) straight below it, the same distance under the x-axis' };
const L6 = [[1, 2], [4, 2], [4, 3], [2, 3], [2, 4], [1, 4]];
const P6 = { x: [-5, 5], y: [-5, 5], nonum: true, h: 'min(11.5rem,25vh)' };
const PICS6 = [[rot(L6, 1, L6[0]), 'A', 'Picture A: a yellow L shape at the top right and a purple copy standing upright across the y-axis, against the left edge of the yellow shape, which has kept its bottom left corner'],
  [rot(L6, -1), 'B', 'Picture B: the yellow L shape at the top right and a purple copy at the bottom right, below the x-axis, standing upright'],
  [rot(L6, 1), 'C', 'Picture C: the yellow L shape at the top right and a purple copy at the top left, on the other side of the y-axis, standing upright']];
const TA = [[-4, 1], [-2, 1], [-2, 4]], TB = [[2, 1], [4, 1], [2, 4]], TC = [[-4, 1], [-1, 1], [-1, 3]];
const P7 = { x: [-5, 5], y: [-4, 4], nonum: true, h: 'min(11.5rem,25vh)' };
const PICS7 = [[TA, apply(TA, { type: 'translate', dx: 6, dy: 0 }), 'A', 'Picture A: a yellow triangle on the left of the y-axis and a purple triangle on the right of it. Both have the upright side on the right and the point at the top'],
  [TB, rot(TB, 2), 'B', 'Picture B: a yellow triangle at the top right with its upright side on the left and its point at the top, and a purple triangle at the bottom left with its upright side on the right and its point at the bottom'],
  [TC, flip(TC, 'x'), 'C', 'Picture C: a yellow triangle above the x-axis with its point at the top, and a purple triangle straight below it, under the x-axis, with its point at the bottom']];
const T8 = [[2, 2], [3, 5], [6, 3]], T8M = flip(T8, 'x'), T8I = flip(T8M, 'y');
const P8 = { x: [-7, 7], y: [-6, 6], h: 'min(17rem,36vh)', say: 'A coordinate grid with a yellow triangle A B C at the top right. A is at (2, 2), B at (3, 5) and C at (6, 3)' };
const key = p => p[0] + ',' + p[1];
const LET = ['A', 'B', 'C'];
const ownCorner = (obj, ps) => obj.findIndex(c => same(ps, rot(obj, 1, c)) || same(ps, rot(obj, -1, c)));
const hold = (stage, html) => { const box = h('<div class="ct-hold">' + html + '</div>'); stage.append(box); return box; };
const trio = (pics, plane, why) => '<div class="ct-trio">' + pics.map(q => '<div class="ct-fig">' + shapePic({ plane: more(plane, why ? { h: null } : { say: q[q.length - 1] }), obj: q.length === 4 ? q[0] : L6, img: q.length === 4 ? q[1] : q[0], labs: null, centre: O }) + '<p class="ct-cap">' + q[q.length - 2] + '</p></div>').join('') + '</div>';

/* ---------- questions ---------- */
// A single-choice question. q: { draw(stage), items, ans, fb, win, done(pic) }
const choice = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('ct-three');
  return {
    pic,
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic); },
    solve() { ch.set([q.ans]); }
  };
};
// A point typed as two coordinates. q: { draw(stage), label, ans: [x, y], fb(v), hint, win, done(pic) }
const typedPoint = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const bl = makeBlanks(ctl, '<span>' + q.label + '</span> ' + BOXES, ctx, XY);
  return {
    pic,
    check() {
      const v = bl.vals();
      if (eq(v, q.ans)) return true;
      if (isNaN(v[0]) || isNaN(v[1])) { bl.mark('bad'); return INT; }
      bl.mark('bad', v[0] === q.ans[0] ? [1] : v[1] === q.ans[1] ? [0] : null);
      return q.fb(v) || q.hint;
    },
    win: () => q.win,
    won() { bl.mark('good'); bl.lock(); if (q.done) q.done(pic); },
    solve() { bl.set(q.ans); }
  };
};
// Tap A′, B′ and C′. q: { plane, obj, ans, centre, clab, cdx, cdy, arm, fb(points): feedback for that image or '', win }
const placeImage = q => (stage, ctl, ctx) => {
  const sh = makeShape(stage, { plane: q.plane, obj: q.obj, mode: 'place', centre: q.centre, clab: q.clab, cdx: q.cdx, cdy: q.cdy, arm: q.arm, sq: true }, ctx);
  return {
    check() {
      const ps = sh.image();
      if (same(ps, q.ans)) return true;
      sh.mark('bad');
      if (ps.map(key).sort().join() === q.ans.map(key).sort().join()) return 'The three points are in the right places, but the labels are not. A′ is the image of A, B′ of B and C′ of C. Tap a point to take it off.';
      if (same(ps, q.obj)) return 'Those are the corners of ABC itself. Its image is where the triangle ends up.';
      const f = q.fb(ps);
      if (f) return f;
      const i = ps.findIndex((p, k) => !eq(p, q.ans[k]));
      return q.one(LET[i]);
    },
    win: () => q.win,
    won() { sh.mark('good'); sh.lock(); },
    solve() { sh.setImage(q.ans); }
  };
};
const COUNT = 'You may have counted the grid points, including the one the corner starts on. Count the steps: each move from one gridline to the next is 1 unit.';

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Transformations',
  sub: 'There are 8 questions, mixed from the lessons “Translations and reflections” and “Rotations and combined transformations”. Read what each one asks for: a slide, a flip or a turn, and about which line or point. After two tries, the check shows the answer and moves on.'
},

/* 1: a translation read from a picture (counting grid points; the direction) */ {
  from: TR,
  prompt: 'Which translation takes the yellow triangle to its purple image?',
  why: () => whyBox(shapePic({ plane: more(P1, { h: null }), obj: T1, img: T1I }, pl => pl.under(steps(pl, T1[2], T1I[2], true))), 16, [
    'Follow C ' + pt(T1[2]) + ' to C′ ' + pt(T1I[2]) + '. Up: from −2 to 4 is 6 steps. Across: from 5 to −2 is 7 steps to the left.',
    'Count steps, not grid points. A and B move by the same amounts: every point of a shape moves the same way in a translation.'
  ]),
  build(stage, ctl, ctx) {
    const sh = makeShape(stage, { plane: P1, obj: T1, img: T1I }, null);
    const tb = makeTrans(ctl, 'The translation is', ctx);
    return {
      check() {
        const v = tb.vec();
        if (!v) { tb.mark('bad'); return WHOLE; }
        const xok = v[0] === V1[0], yok = v[1] === V1[1];
        if (xok && yok) return true;
        tb.mark('bad', xok ? [1] : yok ? [0] : null);
        if (eq(v, [-8, 7]) || (v[0] === -8 && yok) || (xok && v[1] === 7)) return COUNT;
        if (eq(v, [7, -6])) return 'That takes the purple image back to the yellow triangle. Go the other way: from A to A′.';
        if (Math.abs(v[0]) === 7 && Math.abs(v[1]) === 6) return 'The sizes are right, but one direction is not. From A to A′, do you go right or left? Up or down?';
        if (Math.abs(v[0]) === 6 && Math.abs(v[1]) === 7) return 'You have the two numbers the other way round. Count the steps across first, then the steps up.';
        if (xok) return 'The part across is right. Count the steps up from the row A is in to the row A′ is in.';
        if (yok) return 'The part up or down is right. Count the steps across from the column A is in to the column A′ is in.';
        return 'Start at A. Count the steps across until you are under A′, then the steps up to reach it.';
      },
      win: () => '7 left and 6 up. Every corner makes the same move: A ' + pt(T1[0]) + ' goes to A′ ' + pt(T1I[0]) + '.',
      won() { tb.mark('good'); tb.lock(); sh.pl.under(steps(sh.pl, T1[2], T1I[2], true)); },
      solve() { tb.set(V1); }
    };
  }
},

/* 2: reflect in the y-axis by placing corners (a slide in place of a flip) */ {
  from: TR,
  prompt: 'Reflect triangle ABC in the ' + yv + '-axis. Tap where A′, B′ and C′ go, in that order.',
  why: () => whyBox(shapePic({ plane: more(PTAP, { h: null }), obj: T2, img: T2I }, pl => pl.under('<path class="ct-gd" d="M' + pl.X(-4) + ' ' + pl.Y(2) + 'H' + pl.X(4) + '"/>')), 15, [
    'Each corner goes straight across the mirror line to the same distance on the other side. A is 4 units to the left of the ' + yv + '-axis, so A′ is 4 units to the right of it. B and C are 2 units to the left, so B′ and C′ are 2 units to the right.',
    'The image is flipped: the upright side BC is nearest the mirror, and so is B′C′. A slide would have put A′ nearest the mirror.'
  ]),
  build: placeImage({
    plane: PTAP, obj: T2, ans: T2I,
    fb: ps => isSlide(T2, ps) ? 'Your triangle faces the same way as ABC, so it has been slid, not reflected. In a mirror, the corners nearest the mirror stay nearest to it. Which corners of ABC are closest to the ' + yv + '-axis?'
      : same(ps, flip(T2, 'x')) ? 'That is the reflection in the ' + xv + '-axis. The ' + yv + '-axis is the one that runs up and down, so the image belongs on the other side of it, at the same height.'
      : same(ps, rot(T2, 2)) ? 'Your triangle has crossed both axes. Only the ' + yv + '-axis is the mirror, so each corner stays in its own row.' : '',
    one: l => 'Check ' + l + '′. It is straight across the ' + yv + '-axis from ' + l + ', and as far to the right of the axis as ' + l + ' is to the left.',
    win: 'A′ ' + pt(T2I[0]) + ', B′ ' + pt(T2I[1]) + ' and C′ ' + pt(T2I[2]) + '. Each corner is as far to the right of the mirror line as it was to the left, so the triangle is flipped.'
  })
},

/* 3: a half turn from coordinates */ {
  from: RO,
  prompt: 'The point ' + pt(Q3) + ' makes a half turn about the origin. What are the coordinates of its image?',
  why: () => whyBox(pointPic(more(P3, { h: null }), [{ p: Q3, c: 'k', t: '(−6, 4)', dx: 10, dy: -9, arm: 'obj' }, { p: Q3I, c: 'v', t: '(6, −4)', dx: -10, dy: 18, arm: 'img' }]), 17, [
    'A half turn sends the point straight through the origin to the opposite side. The arm went 6 left and 4 up, so now it goes 6 right and 4 down.',
    'The image is ' + pt(Q3I) + ': both coordinates change sign, and each number stays in its own place.'
  ]),
  build: typedPoint({
    draw: stage => { stage.hidden = true; return hold(stage, ''); },
    label: 'Its image is at', ans: Q3I,
    fb: v => eq(v, [6, 4]) || eq(v, [-6, -4]) ? 'Only one sign has changed, which is a reflection in an axis. A half turn sends the point straight through the origin, so it crosses both axes.'
      : eq(v, [4, 6]) || eq(v, [-4, -6]) ? 'The numbers swap places in a quarter turn. After a half turn the arm from the origin points the opposite way: it went 6 left and 4 up, so where does it go now?'
      : eq(v, [-4, 6]) || eq(v, [4, -6]) ? 'The two numbers have changed places. In a half turn each number stays in its own place. What does change?'
      : eq(v, Q3) ? 'That is the point itself. A half turn takes it to the opposite side of the origin.' : '',
    hint: 'Picture the arm from the origin to the point: 6 left and 4 up. After a half turn it points the opposite way. How far across and how far down does it go?',
    win: pt(Q3I) + '. A half turn about the origin changes the sign of both coordinates.',
    done: pic => { pic.innerHTML = pointPic(P3, [{ p: Q3, c: 'k', t: '(−6, 4)', dx: 10, dy: -9, arm: 'obj' }, { p: Q3I, c: 'v', t: '(6, −4)', dx: -10, dy: 18, arm: 'img' }]); pic.parentElement.hidden = false; }
  })
},

/* 4: a quarter turn about a point that is not on the shape (turning about the shape's own corner) */ {
  from: RO,
  prompt: 'Rotate triangle ABC a quarter turn clockwise about the point P. Tap where A′, B′ and C′ go, in that order.',
  sub: 'The dashed arm joins P to C.',
  why: () => whyBox(shapePic({ plane: more(P4, { h: null }), obj: T4, img: T4I, centre: C4, clab: 'P', cdx: -10, cdy: 5, arm: 2, sq: true }), 15, [
    'Count from P, the centre. C is 3 right and 2 up from P, so after a quarter turn clockwise C′ is 2 right and 3 down from P, at ' + pt(T4I[2]) + '. The two dashed arms show this.',
    'A is 1 right and 1 down from P, so A′ is 1 left and 1 down, at ' + pt(T4I[0]) + '. B is 3 right and 1 down, so B′ is 1 left and 3 down, at ' + pt(T4I[1]) + '. No corner stays where it was: the whole triangle swings round P.'
  ]),
  build: placeImage({
    plane: P4, obj: T4, ans: T4I, centre: C4, clab: 'P', cdx: -10, cdy: 5, arm: 2,
    fb: ps => {
      const own = ownCorner(T4, ps);
      if (own >= 0) return 'You have turned the triangle about its own corner ' + LET[own] + ', which has stayed where it was. The centre of the turn is P, which is not on the triangle, so every corner moves. Start with the dashed arm from P to C: where is its end after the turn?';
      if (same(ps, rot(T4, 1, C4))) return 'That is a quarter turn anticlockwise about P. Clockwise is the way the hands of a clock move. Which way should the dashed arm to C swing?';
      if (same(ps, rot(T4, 2, C4))) return 'That is a half turn about P. After a quarter turn, the arm to C′ makes a right angle with the arm to C.';
      if (isSlide(T4, ps)) return 'Your triangle faces the same way as ABC, so it has been slid, not turned. After a quarter turn, a side that ran across runs up and down.';
      return '';
    },
    one: l => 'Check ' + l + '′. Picture a line from P to ' + l + '. Turn it a quarter turn clockwise about P and keep it the same length.',
    win: 'A′ ' + pt(T4I[0]) + ', B′ ' + pt(T4I[1]) + ' and C′ ' + pt(T4I[2]) + '. The whole triangle has swung round P, and each corner is the same distance from P as before.'
  })
},

/* 5: a reflection from coordinates (which coordinate changes sign) */ {
  from: TR,
  prompt: 'The point ' + pt(Q5) + ' is reflected in the ' + xv + '-axis. What are the coordinates of its image?',
  why: () => whyBox(pointPic(more(P5, { h: null }), [{ p: Q5, c: 'k', t: '(−3, 5)', dx: -10, dy: 5 }, { p: Q5I, c: 'v', t: '(−3, −5)', dx: -10, dy: 5 }], pl => pl.under('<path class="ct-gd" d="M' + pl.X(-3) + ' ' + pl.Y(5) + 'V' + pl.Y(-5) + '"/>')), 13, [
    'The point is 5 units above the ' + xv + '-axis, so its image is 5 units below it: the ' + yv + '-coordinate changes from 5 to −5.',
    'It stays in the same column, to the left of the ' + yv + '-axis, so the ' + xv + '-coordinate is still −3. The image is ' + pt(Q5I) + '.'
  ]),
  build: typedPoint({
    draw: stage => { stage.hidden = true; return hold(stage, ''); },
    label: 'Its image is at', ans: Q5I,
    fb: v => eq(v, [3, 5]) ? 'That is its image in the ' + yv + '-axis. The mirror here is the ' + xv + '-axis, which runs across, so the point moves straight down to the other side of it.'
      : eq(v, [3, -5]) ? 'You changed both signs, which is a half turn. A mirror that runs across sends a point up or down. Does the point move left or right at all?'
      : Math.abs(v[0]) === 5 && Math.abs(v[1]) === 3 ? 'The two numbers have changed places. A reflection in an axis keeps each number in its own position: only a sign can change.'
      : eq(v, Q5) ? 'That is the point itself. It is 5 units from the ' + xv + '-axis, so its image is on the other side of that axis.' : '',
    hint: 'Picture the point: it is to the left of the ' + yv + '-axis and above the ' + xv + '-axis. Its image is straight across the ' + xv + '-axis, the same distance from it.',
    win: pt(Q5I) + '. The ' + yv + '-coordinate changes sign and the ' + xv + '-coordinate stays the same.',
    done: pic => { pic.innerHTML = pointPic(P5, [{ p: Q5, c: 'k', t: '(−3, 5)', dx: -10, dy: 5 }, { p: Q5I, c: 'v', t: '(−3, −5)', dx: -10, dy: 5 }], pl => pl.under('<path class="ct-gd" d="M' + pl.X(-3) + ' ' + pl.Y(5) + 'V' + pl.Y(-5) + '"/>')); pic.parentElement.hidden = false; }
  })
},

/* 6: which image is a quarter turn anticlockwise about the origin (direction; the shape's own corner) */ {
  from: RO,
  prompt: 'The yellow shape makes a quarter turn anticlockwise about the origin. Which picture shows where it ends up, in purple?',
  why: () => whyBox(shapePic({ plane: more(P6, { h: null }), obj: L6, img: rot(L6, 1), labs: null, centre: O, arm: 0, sq: true }), 14, [
    'Follow the corner nearest the origin. It starts 1 right and 2 up from the origin. After a quarter turn anticlockwise it is 2 left and 1 up: the same distance away, with a right angle between the two dashed arms.',
    'In picture A the shape turned about its own corner, so that corner did not move. In picture B it went round the origin the other way, clockwise.'
  ]),
  build: choice({
    draw: stage => { stage.append(h(trio(PICS6, P6, false))); },
    items: ['Picture A', 'Picture B', 'Picture C'], ans: 2, three: true,
    fb: ['In picture A the shape has turned on the spot, about its own corner. The turn is about the origin, where the axes cross, so the whole shape swings round that point to a new place.',
      'In picture B the shape has gone round the origin, but clockwise, the way the hands of a clock move. Anticlockwise is the other way round.'],
    win: 'Picture C. The whole shape swings a quarter turn anticlockwise round the origin, from the top right to the top left.'
  })
},

/* 7: translation, reflection or rotation (a shape that crosses an axis is not always reflected) */ {
  from: TR,
  prompt: 'In each picture the yellow shape has been moved to the purple one. Is each move a translation, a reflection or a rotation?',
  why: () => whyBox(trio(PICS7, P7, true), 24, [
    'In A the purple triangle faces the same way as the yellow one, so it is a translation, even though it has crossed the ' + yv + '-axis.',
    'In B left and right have swapped and so have top and bottom, which one reflection in an axis cannot do: it is a rotation, a half turn about the origin. In C only top and bottom have swapped: a reflection in the ' + xv + '-axis.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(trio(PICS7, P7, false)));
    const pk = makePick(ctl, [
      { lab: 'Picture A', ans: 0, why: ['', 'Look at picture A. The triangle has crossed an axis, but that does not make it a reflection. Does the purple triangle face the same way as the yellow one, or has it been flipped?',
        'Look at picture A. A rotation turns a shape, so its sides point in new directions. Which side of each triangle is the upright side on?'] },
      { lab: 'Picture B', ans: 2, why: ['Look at picture B. A translation keeps a shape the same way up. Is the point of the purple triangle still at the top?',
        'Look at picture B. A reflection in an axis swaps left and right, or top and bottom, but not both. Here both have swapped. Which move does that?', ''] },
      { lab: 'Picture C', ans: 1, why: ['Look at picture C. A translation keeps a shape the same way up. Where is the point of the purple triangle?', '',
        'Look at picture C. The upright side is on the right in both triangles, and only top and bottom have swapped. A turn that put the point at the bottom would also move the upright side to the left.'] }
    ], ['Translation', 'Reflection', 'Rotation'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'A is a translation: the triangle faces the same way. B is a rotation, a half turn about the origin. C is a reflection in the ' + xv + '-axis.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 8: two reflections make a half turn */ {
  from: RO,
  prompt: 'Triangle ABC is reflected in the ' + xv + '-axis, and then its image is reflected in the ' + yv + '-axis. Which single move takes ABC straight to where it ends up?',
  why: () => whyBox(shapePic({ plane: more(P8, { h: null }), obj: T8, ghost: T8M, img: T8I, centre: O, arm: 0 }), 16, [
    'Follow A ' + pt(T8[0]) + '. The first reflection changes the sign of its ' + yv + '-coordinate, giving ' + pt(T8M[0]) + '. The second changes the sign of its ' + xv + '-coordinate, giving A′ ' + pt(T8I[0]) + '.',
    'Changing both signs is what a half turn about the origin does: A, the origin and A′ are in one straight line. B ' + pt(T8[1]) + ' ends at ' + pt(T8I[1]) + ' and C ' + pt(T8[2]) + ' at ' + pt(T8I[2]) + '.'
  ]),
  build: choice({
    draw: stage => makeShape(stage, { plane: P8, obj: T8 }, null),
    items: ['A quarter turn clockwise about the origin', 'A half turn about the origin', 'A translation'], ans: 1, three: true,
    fb: ['Try it with corner A ' + pt(T8[0]) + '. Reflect it in the ' + xv + '-axis, then reflect that point in the ' + yv + '-axis. Is the angle at the origin between the start and the end a right angle, or are they in one straight line?', ,
      'A translation keeps a shape the same way up. After a reflection in the ' + xv + '-axis, is the triangle still the same way up? And does the second reflection put that right?'],
    win: 'A half turn about the origin. The first reflection changes the sign of ' + yv + ' and the second changes the sign of ' + xv + ', so both coordinates change sign.',
    done: sh => { const d = document.createElement('div'); const s2 = makeShape(d, { plane: P8, obj: T8, ghost: T8M, img: T8I, centre: O, arm: 0 }, null); sh.pl.svg.replaceWith(s2.pl.svg); }
  })
}
];

const SECTIONS = [[0, 'Level Check']];
