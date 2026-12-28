// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['translation', 'reflection', 'image', 'coordinates'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const mx = s => '<span class="m">' + s + '</span>';
const xv = '<span class="m"><i>x</i></span>', yv = '<span class="m"><i>y</i></span>';
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m tr-nw">' + fmt(p).replace(' ', '&nbsp;') + '</span>';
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
  const row = h('<div class="answer tr-blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
  const part = (name, a, b) => '<span class="tr-part"><input type="text" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="Units ' + name + '"><span>units</span>' +
    '<span class="yn" role="group" aria-label="Direction ' + name + '"><button type="button" aria-pressed="false">' + a + '</button><button type="button" aria-pressed="false">' + b + '</button></span></span>';
  const row = h('<div class="answer tr-trans"><span class="tr-tl">' + label + '</span>' + part('across', 'right', 'left') + '<span class="tr-and">and</span>' + part('up or down', 'up', 'down') + '</div>');
  const parts = [...row.querySelectorAll('.tr-part')].map(p => ({ inp: $('input', p), btns: [...p.querySelectorAll('button')], dir: null }));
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
  const list = h('<div class="tr-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="tr-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
const whyBox = (pic, width, lines) => '<div class="tr-wy"><div class="tr-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="tr-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

  let bg = '<rect class="tr-bg" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>';
  for (let i = x0; i <= x1; i++) bg += '<line class="tr-gl" x1="' + X(i) + '" y1="' + T + '" x2="' + X(i) + '" y2="' + (T + H) + '"/>';
  for (let j = y0; j <= y1; j++) bg += '<line class="tr-gl" x1="' + L + '" y1="' + Y(j) + '" x2="' + (L + W) + '" y2="' + Y(j) + '"/>';
  bg += '<path class="tr-ax" d="M' + (X(x0) - (x0 < 0 ? 8 : 0)) + ' ' + Y(ay) + 'H' + (X(x1) + 8) + 'M' + X(ax) + ' ' + (Y(y0) + (y0 < 0 ? 8 : 0)) + 'V' + (Y(y1) - 8) + '"/>';
  if (!o.nonum) {
    for (let i = x0; i <= x1; i++) if (i !== ax) bg += '<text class="tr-n" x="' + X(i) + '" y="' + (Y(ay) + 14) + '" text-anchor="middle">' + nf(i) + '</text>';
    for (let j = y0; j <= y1; j++) if (j !== ay) bg += '<text class="tr-n" x="' + (X(ax) - 6) + '" y="' + (Y(j) + 4) + '" text-anchor="end">' + nf(j) + '</text>';
    bg += '<text class="tr-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';
  }
  bg += '<text class="tr-v" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">x</text><text class="tr-v" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">y</text>';
  const vw = L + W + R, vh = T + H + B;
  const svg = h('<svg class="tr-grid' + (locked ? ' locked' : '') + '" viewBox="0 0 ' + vw + ' ' + vh + '" style="--tr-ar:' + (vw / vh).toFixed(4) + (o.h ? ';--tr-h:' + o.h : '') + '" role="img"' + (o.still ? '' : ' tabindex="0"') + '>' +
    bg + '<g class="tr-under"></g><g class="tr-shapes"></g><g class="tr-pts"></g><g class="tr-over"></g></svg>');
  const layer = $('.tr-pts', svg), underG = $('.tr-under', svg), shapeG = $('.tr-shapes', svg), overG = $('.tr-over', svg);
  const wrap = h('<div class="tr-wrap"></div>'), read = h('<div class="tr-read" aria-live="polite"></div>');
  wrap.append(svg);
  if (!o.still) wrap.append(read);
  host.append(wrap);

  // A label beside a point. It flips to the left of points near the right-hand edge.
  const lab = (p, text, cls, dx, dy) => {
    const left = dx != null ? dx < 0 : p[0] > x1 - 1.4;
    return '<text class="tr-lb' + (cls ? ' ' + cls : '') + '" x="' + (X(p[0]) + (dx != null ? dx : left ? -10 : 10)) + '" y="' + (Y(p[1]) + (dy != null ? dy : -9)) + '"' + (left ? ' text-anchor="end"' : '') + '>' + text + '</text>';
  };
  const circle = (p, cls, r) => '<circle class="tr-p' + (cls ? ' ' + cls : '') + '" r="' + r + '" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '"/>';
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
      (cur && !locked ? '<circle class="tr-cur" r="11" cx="' + X(cur[0]) + '" cy="' + Y(cur[1]) + '"/>' : '');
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
    over(s) { overG.insertAdjacentHTML('beforeend', s); }
  };
}
// A dashed route from p across and then up or down to q, with the two legs labelled ("6 right", "2 down").
// vfirst: true goes up or down first, then across.
function steps(pl, p, q, vfirst) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  if (vfirst) return '<path class="tr-gd" d="M' + pl.X(p[0]) + ' ' + pl.Y(p[1]) + 'V' + pl.Y(q[1]) + 'H' + pl.X(q[0]) + '"/>' +
    '<text class="tr-st" x="' + (pl.X(p[0]) + 6) + '" y="' + (pl.Y(p[1] + dy / 2) + 4) + '">' + say([0, dy]) + '</text>' +
    '<text class="tr-st" x="' + pl.X(p[0] + dx / 2) + '" y="' + (pl.Y(q[1]) + (dy > 0 ? -6 : 15)) + '" text-anchor="middle">' + say([dx, 0]) + '</text>';
  let s = '<path class="tr-gd" d="M' + pl.X(p[0]) + ' ' + pl.Y(p[1]) + 'H' + pl.X(q[0]) + 'V' + pl.Y(q[1]) + '"/>';
  if (dx) s += '<text class="tr-st" x="' + pl.X(p[0] + dx / 2) + '" y="' + (pl.Y(p[1]) + (dy > 0 ? 15 : -6)) + '" text-anchor="middle">' + say([dx, 0]) + '</text>';
  if (dy) s += '<text class="tr-st" x="' + (pl.X(q[0]) + (dx < 0 ? -6 : 6)) + '" y="' + (pl.Y(p[1] + dy / 2) + 4) + '"' + (dx < 0 ? ' text-anchor="end"' : '') + '>' + say([0, dy]) + '</text>';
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
const slide = (pts, dx, dy) => apply(pts, { type: 'translate', dx, dy });
const flip = (pts, axis) => apply(pts, { type: 'reflect', axis });
// true when b is a slide of a: every corner has moved by the same amounts
const isSlide = (a, b) => b.every(Boolean) && b.every((q, i) => q[0] - a[i][0] === b[0][0] - a[0][0] && q[1] - a[i][1] === b[0][1] - a[0][1]);
// A shape on a plane pl: the polygon, a dot on each corner and (labs) a letter outside each corner.
function shapeSvg(pl, pts, cls, labs) {
  const px = pts.map(p => [pl.X(p[0]), pl.Y(p[1])]);
  const c = [px.reduce((t, p) => t + p[0], 0) / px.length, px.reduce((t, p) => t + p[1], 0) / px.length];
  let s = '<polygon class="tr-sh ' + cls + '" points="' + px.map(p => p[0] + ',' + p[1]).join(' ') + '"/>';
  px.forEach(p => { s += '<circle class="tr-vx ' + cls + '" r="3.5" cx="' + p[0] + '" cy="' + p[1] + '"/>'; });
  if (labs) px.forEach((p, i) => {
    const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1;
    s += '<text class="tr-lb nm" x="' + (p[0] + (p[0] - c[0]) / d * 15).toFixed(1) + '" y="' + (p[1] + (p[1] - c[1]) / d * 15 + 5).toFixed(1) + '" text-anchor="middle">' + labs[i] + '</text>';
  });
  return s;
}
// makeShape(host, o, ctx): on makePlane, a yellow shape (the object, its corners labelled A, B, C) and a purple
// shape (the image, A′, B′, C′).
// o: { plane: the options for makePlane (x, y, h, say, ...), obj: the corners of the object [[x, y], ...],
//      labs: the corner letters (default A, B, C; null for none),
//      mode: 'place' the student taps the grid points of the image's corners in order (A′ first);
//            'move'  arrow buttons slide the image one unit at a time, and with flips: true two more buttons
//                    reflect it in the x-axis or the y-axis. The image starts on top of the object. No count of
//                    the moves is shown, because that would give the answer away;
//            'pick'  the corners of the object are buttons, and the student taps one;
//            'still' (default) a picture only,
//      img: the corners of the image, for a still picture, ghost: a shape drawn as a dashed outline (a step on the way),
//      more: [shapes] extra yellow shapes with no letters, ctl: where the move buttons go (default: under the plane) }
// Returns { pl, image(): the corners of the image (null for a corner not yet placed), setImage(points),
//           sel(): the corner picked, setSel(i), mark('bad' | 'good' | ''), lock() }.
function makeShape(host, o, ctx) {
  const mode = o.mode || 'still', labs = o.labs === undefined ? ['A', 'B', 'C'] : o.labs, ilabs = labs ? labs.map(l => l + '′') : null;
  let img = o.img ? o.img.map(p => p.slice()) : mode === 'move' ? o.obj.map(p => p.slice()) : null;
  let sel = null, locked = false, bar = null, note = null;
  const pl = makePlane(host, Object.assign({}, o.plane, mode === 'place' ? { names: ilabs, cls: 'v' } : { still: true }),
    mode === 'place' ? n => { pl.svg.classList.remove('bad'); draw(); ctx.touch(n === o.obj.length); } : null);
  function draw() {
    let s = (o.more || []).map(m => shapeSvg(pl, m, 'obj', null)).join('');
    if (o.ghost) s += shapeSvg(pl, o.ghost, 'ghost', null);
    if (o.obj.length) s += shapeSvg(pl, o.obj, 'obj', labs);
    if (mode === 'place') {
      const ps = pl.pts().filter(Boolean);
      if (ps.length > 1) s += '<poly' + (ps.length === o.obj.length ? 'gon' : 'line') + ' class="tr-sh img" points="' + ps.map(p => pl.X(p[0]) + ',' + pl.Y(p[1])).join(' ') + '"/>';
    } else if (img) s += shapeSvg(pl, img, 'img', mode === 'pick' || (mode === 'move' && same(img, o.obj)) ? null : ilabs);
    if (mode === 'pick') o.obj.forEach((p, i) => {
      if (sel === i) s += '<circle class="tr-ring" r="13" cx="' + pl.X(p[0]) + '" cy="' + pl.Y(p[1]) + '"/>';
      s += '<circle class="tr-hit" data-i="' + i + '" r="17" cx="' + pl.X(p[0]) + '" cy="' + pl.Y(p[1]) + '" tabindex="' + (locked ? -1 : 0) + '" role="button" aria-pressed="' + (sel === i) + '" aria-label="Corner ' + labs[i] + '"/>';
    });
    pl.shapes(s);
  }
  if (mode === 'move') {
    const btn = (d, t, name) => '<button type="button" class="tr-b" data-d="' + d + '" aria-label="' + name + '">' + t + '</button>';
    bar = h('<div class="tr-move" role="group" aria-label="Move the image">' + btn('l', '← Left', 'Move 1 unit left') + btn('r', 'Right →', 'Move 1 unit right') + btn('u', '↑ Up', 'Move 1 unit up') + btn('d', '↓ Down', 'Move 1 unit down') +
      (o.flips ? btn('x', 'Flip in the <i>x</i>-axis', 'Reflect in the x-axis') + btn('y', 'Flip in the <i>y</i>-axis', 'Reflect in the y-axis') : '') + '</div>');
    note = h('<p class="tr-note" aria-live="polite"></p>');
    bar.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || locked) return;
      const d = b.dataset.d, next = d === 'x' || d === 'y' ? flip(img, d) : slide(img, d === 'l' ? -1 : d === 'r' ? 1 : 0, d === 'u' ? 1 : d === 'd' ? -1 : 0);
      if (next.some(p => p[0] < pl.x[0] || p[0] > pl.x[1] || p[1] < pl.y[0] || p[1] > pl.y[1])) { note.textContent = 'The image cannot leave the grid.'; return; }
      note.textContent = ''; pl.svg.classList.remove('bad');
      img = next; draw(); ctx.touch(!same(img, o.obj));
    });
    (o.ctl || host).append(bar, note);
  }
  if (mode === 'pick') {
    const choose = t => { const c = t.closest && t.closest('.tr-hit'); if (!c || locked) return false; sel = +c.dataset.i; pl.svg.classList.remove('bad'); draw(); const again = pl.svg.querySelector('.tr-hit[data-i="' + sel + '"]'); if (again) again.focus({ preventScroll: true }); ctx.touch(true); return true; };
    pl.svg.addEventListener('click', e => { choose(e.target); });
    pl.svg.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && choose(e.target)) { e.preventDefault(); e.stopPropagation(); } });
    pl.svg.classList.remove('locked');
  }
  draw();
  return {
    pl,
    image: () => mode === 'place' ? pl.pts() : img ? img.map(p => p.slice()) : null,
    setImage(pts) { if (mode === 'place') pl.set(pts); else img = pts.map(p => p.slice()); draw(); },
    sel: () => sel,
    setSel(i) { sel = i; draw(); },
    mark(c) { pl.svg.classList.remove('bad', 'good'); if (c) pl.svg.classList.add(c); },
    lock() { locked = true; pl.lock(); if (bar) bar.querySelectorAll('button').forEach(b => { b.disabled = true; }); if (note) note.textContent = ''; draw(); }
  };
}
// A still picture of an object and its image, as HTML. draw(pl) may add to it with pl.under() and pl.over().
function shapePic(o, draw) {
  const d = document.createElement('div');
  const sh = makeShape(d, Object.assign({}, o, { mode: 'still' }), null);
  if (draw) draw(sh.pl);
  return sh.pl.svg.outerHTML;
}

/* ---------- the shapes: scalene triangles, so that a slide and a flip can be told apart ---------- */
const T1 = [[-5, 1], [-1, 1], [-5, 4]], T1I = slide(T1, 6, -3);
const P1 = { x: [-6, 6], y: [-3, 5], h: 'min(15rem,36vh)', say: 'A coordinate grid with a yellow triangle A B C on the left and its purple image, the same way up, on the right. A is at (−5, 1) and A′ at (1, −2)' };
const T2 = [[-1, 1], [2, 1], [2, 3]], T2I = slide(T2, -4, -3);
const P2 = { x: [-6, 6], y: [-3, 6], h: 'min(16rem,37vh)', say: 'A coordinate grid with a yellow triangle A B C near the middle. A is at (−1, 1), B at (2, 1) and C at (2, 3)' };
const T3 = [[-5, -4], [-2, -4], [-5, -2]], T3I = slide(T3, 7, 5);
const P3 = { x: [-6, 6], y: [-5, 4], h: 'min(16rem,37vh)', say: 'A coordinate grid with a yellow triangle A B C at the bottom left and its purple image, the same way up, at the top right. A is at (−5, −4) and A′ at (2, 1)' };
const P5 = { x: [-5, 5], y: [-4, 4], h: 'min(21rem,40vh)', padL: 14, padR: 20 };
const T6 = [[2, 1], [5, 1], [2, 5]], T6I = flip(T6, 'x');
const P6 = { x: [-5, 5], y: [-5, 5], h: 'min(23rem,44vh)', padL: 14, padR: 20, say: 'A coordinate grid with a yellow triangle A B C above the x-axis. A is at (2, 1), B at (5, 1) and C at (2, 5)' };
const P7 = { x: [-6, 6], y: [-4, 2], h: 'min(11rem,26vh)' };
const T8 = [[-6, 1], [-2, 1], [-2, 4]], T8I = flip(T8, 'x');
const P8 = { x: [-7, 2], y: [-5, 5], h: 'min(17rem,35vh)', say: 'A coordinate grid with a yellow triangle A B C above the x-axis and its purple image below it, upside down. A is at (−6, 1) and A′ at (−6, −1)' };
const TA = [[-4, 1], [-1, 1], [-4, 3]], TB = [[-4, -1], [-2, -1], [-4, 2]], TC = [[1, 1], [4, 1], [4, 3]];
const P10 = { x: [-5, 5], y: [-4, 4], nonum: true, h: 'min(11.5rem,25vh)' };
const T11 = [[-6, -1], [-4, -1], [-6, 2]], T11M = slide(T11, 8, -2), T11I = slide(T11M, -3, 6);
const P11 = { x: [-7, 5], y: [-4, 7], h: 'min(18rem,40vh)', say: 'A coordinate grid with a yellow triangle on the left, a dashed outline of it lower down on the right, and its purple image at the top, across the y-axis' };
const T12 = [[1, -2], [5, -2], [5, -4]], T12I = flip(T12, 'y');
const P12 = { x: [-6, 6], y: [-5, 1], h: 'min(12rem,28vh)', say: 'A coordinate grid with a yellow triangle on the right of the y-axis and its purple mirror image on the left' };
const T13 = [[-4, 0], [0, 3], [-2, 5]], T13I = flip(T13, 'y');
const P13 = { x: [-5, 5], y: [-2, 6], h: 'min(18rem,40vh)', say: 'A coordinate grid with a yellow triangle. Corner A is on the x-axis at (−4, 0), corner B is on the y-axis at (0, 3) and corner C is at (−2, 5)' };
const M14 = [-6, -2, 2].map(x => [[x, 3], [x, 1], [x + 3, 1]]);
const P14 = { x: [-7, 6], y: [-1, 5], h: 'min(11rem,26vh)', say: 'A coordinate grid with a row of three matching triangles. The top corner of the middle one is marked at (−2, 3) and the top corner of the right-hand one at (2, 3)' };
const hold = (stage, html) => { const box = h('<div class="tr-hold">' + html + '</div>'); stage.append(box); return box; };

/* ---------- cards ---------- */
// A single-choice card, or one part of a two-part card. q: { draw(stage, p1), items, ans, fb, win, done(pic, p1), recap }
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('tr-three');
  return Object.assign({
    pic,
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic, p1); },
    solve() { ch.set([q.ans]); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A translation typed in two parts. q: { draw(stage, p1), label, ans: [dx, dy], fb(v): feedback for that answer or '',
// hint: the general hint, win, done(pic), recap }
const typedTrans = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const tb = makeTrans(ctl, q.label, ctx);
  return Object.assign({
    pic,
    check() {
      const v = tb.vec();
      if (!v) { tb.mark('bad'); return WHOLE; }
      const xok = v[0] === q.ans[0], yok = v[1] === q.ans[1];
      if (xok && yok) return true;
      tb.mark('bad', xok ? [1] : yok ? [0] : null);
      return q.fb(v) || (xok ? 'The part across is right. ' + q.hintY : yok ? 'The part up or down is right. ' + q.hintX : q.hint);
    },
    win: () => q.win,
    won() { tb.mark('good'); tb.lock(); if (q.done) q.done(pic); },
    solve() { tb.set(q.ans); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A point typed as two coordinates. q: { draw(stage, p1), label, ans: [x, y], fb(v), hint, win, done(pic, p1) }
const typedPoint = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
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
    won() { bl.mark('good'); bl.lock(); if (q.done) q.done(pic, p1); },
    solve() { bl.set(q.ans); }
  };
};
const COUNT = 'You may have counted the grid points, including the one the corner starts on. Count the steps: each move from one gridline to the next is 1 unit.';

const cards = [

/* 1 */ {
  prompt: 'The yellow triangle slides to the purple triangle, its image. A ' + pt([-5, 1]) + ' goes to A′ ' + pt([1, -2]) + '. B is at ' + pt([-1, 1]) + '. What are the coordinates of B′?',
  sub: 'Game characters, map pins and printed patterns are moved like this: every point by the same amount.',
  why: () => whyBox(shapePic({ plane: more(P1, { h: null }), obj: T1, img: T1I }, pl => pl.under(steps(pl, T1[2], T1I[2]))), 17, [
    'From A to A′ the ' + xv + '-coordinate goes from −5 to 1, which is 6 to the right, and the ' + yv + '-coordinate goes from 1 to −2, which is 3 down.',
    'Every point of the triangle moves the same way (the dashed line follows C). For B: ' + mx('−1 + 6 = 5') + ' and ' + mx('1 − 3 = −2') + ', so B′ is ' + pt([5, -2]) + '.'
  ]),
  build: typedPoint({
    draw: stage => makeShape(stage, { plane: P1, obj: T1, img: T1I }, null),
    label: 'B′ is at', ans: [5, -2],
    fb: v => eq(v, [1, -2]) ? 'That is A′, the image of A. B′ is the image of B: find the corner of the purple triangle that matches B.'
      : eq(v, [-1, 1]) ? 'That is B itself. B′ is where B ends up: find the matching corner of the purple triangle.'
      : eq(v, [-2, 5]) ? 'You have both numbers, in the other order. The ' + xv + '-coordinate (across) comes first.'
      : eq(v, [5, 4]) ? 'The first number is right. From A to A′ the ' + yv + '-coordinate goes from 1 to −2. Is that up or down?'
      : eq(v, [5, 1]) ? 'The first number is right. The triangle also moved down: compare the ' + yv + '-coordinates of A and A′.'
      : eq(v, [-7, 4]) ? 'You moved B the opposite way. A went to the right and down, and B moves the same way as A.'
      : v[0] === 5 ? 'The first number is right. Look straight across from B′ to the ' + yv + '-axis to read the second.'
      : v[1] === -2 ? 'The second number is right. Look straight up from B′ to the ' + xv + '-axis to read the first.' : '',
    hint: 'Work out how A moved to reach A′: how far across, and how far down? B moves by the same amounts.',
    win: 'B′ is ' + pt([5, -2]) + '. A moved 6 right and 3 down, and so did B: ' + mx('−1 + 6 = 5') + ' and ' + mx('1 − 3 = −2') + '.'
  })
},

/* 2 */ {
  prompt: 'Slide this triangle 4 units left and 3 units down.',
  sub: 'Use the arrow buttons. The purple triangle is the image, and it starts on top of the yellow one.',
  why: () => whyBox(shapePic({ plane: more(P2, { h: null }), obj: T2, img: T2I }, pl => pl.under(steps(pl, T2[0], T2I[0]))), 16, [
    'Follow corner A: 4 steps left takes it from ' + pt([-1, 1]) + ' to ' + pt([-5, 1]) + ', then 3 steps down takes it to ' + pt([-5, -2]) + '.',
    'B and C move by the same amounts, so the image is the same size and shape and faces the same way. Only its position has changed.'
  ]),
  build(stage, ctl, ctx) {
    const sh = makeShape(stage, { plane: P2, obj: T2, mode: 'move', ctl }, ctx);
    return {
      check() {
        const im = sh.image(), d = [im[0][0] - T2[0][0], im[0][1] - T2[0][1]];
        if (d[0] === -4 && d[1] === -3) return true;
        sh.mark('bad');
        if (d[0] === 4 && d[1] === 3) return 'The sizes are right, but both directions are opposite. Left is towards the negative numbers on the ' + xv + '-axis, and down is towards the negative numbers on the ' + yv + '-axis.';
        if (d[0] === -3 && d[1] === -4) return 'You have used the two numbers the other way round. Read the prompt again: which number goes with left, and which with down?';
        if (d[0] === -3 && d[1] === -2) return COUNT;
        if (Math.abs(d[0]) === 4 && Math.abs(d[1]) === 3) return 'The sizes are right, but one direction is not. Check corner A against A′: has it gone left, and has it gone down?';
        if (d[0] === -4) return 'The move across is right. Now check the move down: count the steps from the row A is in to the row A′ is in.';
        if (d[1] === -3) return 'The move down is right. Now check the move across: count the steps from the column A is in to the column A′ is in.';
        return 'Check corner A against A′. Count the steps across between them, then the steps down: each press of a button is one step.';
      },
      win: () => 'Every corner has moved 4 left and 3 down: A ' + pt([-1, 1]) + ' is now A′ ' + pt([-5, -2]) + '.',
      won() { sh.mark('good'); sh.lock(); },
      solve() { sh.setImage(T2I); }
    };
  }
},

/* 3 */ {
  prompt: 'A slide like this is called a translation. Which translation takes the yellow triangle to its purple image?',
  sub: 'Pick one corner and follow it to its image.',
  why: () => whyBox(shapePic({ plane: more(P3, { h: null }), obj: T3, img: T3I }, pl => pl.under(steps(pl, T3[1], T3I[1]))), 17, [
    'Follow B ' + pt([-2, -4]) + ' to B′ ' + pt([5, 1]) + '. Across: from −2 to 5 is 7 steps to the right. Up: from −4 to 1 is 5 steps.',
    'Count steps, not grid points: going from −2 to 5 passes 8 grid points, counting both ends, but it is 7 moves. A and C give the same answer.'
  ]),
  build: typedTrans({
    draw: stage => makeShape(stage, { plane: P3, obj: T3, img: T3I }, null),
    label: 'The translation is', ans: [7, 5],
    fb: v => eq(v, [8, 6]) || (Math.abs(v[0]) === 8 && v[1] === 5) || (v[0] === 7 && Math.abs(v[1]) === 6) ? COUNT
      : eq(v, [-7, -5]) ? 'That takes the purple image back to the yellow triangle. Go the other way: from A to A′.'
      : Math.abs(v[0]) === 7 && Math.abs(v[1]) === 5 ? 'The sizes are right, but one direction is not. From A to A′, do you go right or left? Up or down?'
      : Math.abs(v[0]) === 5 && Math.abs(v[1]) === 7 ? 'You have the two numbers the other way round. Count the steps across first, then the steps up.' : '',
    hintX: 'Count the steps across from the column A is in to the column A′ is in.',
    hintY: 'Count the steps up from the row A is in to the row A′ is in.',
    hint: 'Start at A. Count the steps across until you are under A′, then the steps up to reach it.',
    win: '7 right and 5 up. Every corner makes the same move: A ' + pt([-5, -4]) + ' goes to A′ ' + pt([2, 1]) + '.',
    done: sh => sh.pl.under(steps(sh.pl, T3[1], T3I[1])),
    recap: 'The translation is 7 right and 5 up.'
  }),
  then: {
    prompt: 'The same translation moves the point ' + pt([-10, -9]) + ', which is off this grid. Where is its image?',
    sub: '7 right and 5 up.',
    why: () => whyBox(shapePic({ plane: { x: [-11, 1], y: [-10, 1], ux: 22, fixed: [{ p: [-10, -9], c: 'k', t: '(−10, −9)', dx: -4, dy: 20 }, { p: [-3, -4], c: 'v', t: '(−3, −4)', dx: 10, dy: -9 }] }, obj: [], labs: null }, pl => pl.under(steps(pl, [-10, -9], [-3, -4]))), 15, [
      'Right changes the ' + xv + '-coordinate: ' + mx('−10 + 7 = −3') + '. Up changes the ' + yv + '-coordinate: ' + mx('−9 + 5 = −4') + '.',
      'So the image is ' + pt([-3, -4]) + '. A translation can be worked out from the coordinates alone, with no grid.'
    ]),
    build: typedPoint({
      label: 'Its image is at', ans: [-3, -4],
      fb: v => eq(v, [-17, -14]) ? 'You moved the point 7 left and 5 down. Moving right makes the ' + xv + '-coordinate bigger: on a number line, 7 to the right of −10 is closer to 0.'
        : eq(v, [-5, -2]) ? 'You used the 7 and the 5 the other way round. Right or left changes the ' + xv + '-coordinate, and up or down changes the ' + yv + '-coordinate.'
        : eq(v, [-2, -3]) ? 'The translation is 7 right and 5 up. Check how many you added to each coordinate.'
        : eq(v, [3, 4]) ? 'Check the signs. Start at −10 on a number line and count 7 to the right: do you get as far as 0?'
        : eq(v, [-4, -3]) ? 'You have both numbers, in the other order. The ' + xv + '-coordinate comes first.'
        : v[0] === -3 ? 'The ' + xv + '-coordinate is right. For the ' + yv + '-coordinate, start at −9 and go 5 up.'
        : v[1] === -4 ? 'The ' + yv + '-coordinate is right. For the ' + xv + '-coordinate, start at −10 and go 7 to the right.' : '',
      hint: 'Moving right adds to the ' + xv + '-coordinate and moving up adds to the ' + yv + '-coordinate. Start at −10 on a number line and count 7 to the right.',
      win: pt([-3, -4]) + ': ' + mx('−10 + 7 = −3') + ' and ' + mx('−9 + 5 = −4') + '.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>translation</b> slides every point the same distance in the same direction. The new shape is called the <b>image</b>.',
  sub: 'Right or left changes the ' + xv + '-coordinate. Up or down changes the ' + yv + '-coordinate. The image is written with dashes: A′ is the image of A.',
  show(stage) { stage.append(h('<div class="tr-br">' + shapePic({ plane: P3, obj: T3, img: T3I }, pl => pl.under(steps(pl, T3[1], T3I[1]))) + '</div>')); }
},

/* 5 */ {
  prompt: 'The ' + yv + '-axis is a mirror. Tap where the image of point P appears in the mirror.',
  sub: 'Tap a crossing to place the point.',
  why: () => whyBox(shapePic({ plane: more(P5, { h: null, fixed: [{ p: [-4, 3], c: 'k', t: 'P', dx: -10 }, { p: [4, 3], c: 'v', t: 'P′' }] }), obj: [], labs: null }, pl => pl.under('<path class="tr-gd" d="M' + pl.X(-4) + ' ' + pl.Y(3) + 'H' + pl.X(4) + '"/><text class="tr-st" x="' + pl.X(-2) + '" y="' + (pl.Y(3) + 15) + '" text-anchor="middle">4 units</text><text class="tr-st" x="' + pl.X(2) + '" y="' + (pl.Y(3) + 15) + '" text-anchor="middle">4 units</text>')), 15, [
    'P is 4 units to the left of the mirror, so its image is 4 units to the right of it, straight across.',
    'The image stays at the same height: P ' + pt([-4, 3]) + ' goes to P′ ' + pt([4, 3]) + '.'
  ]),
  build(stage, ctl, ctx) {
    const P = [-4, 3], T = [4, 3];
    const pl = makePlane(stage, more(P5, { fixed: [{ p: P, c: 'k', t: 'P', dx: -10 }], cls: 'v' }), n => ctx.touch(n === 1));
    return {
      check() {
        const p = pl.pts()[0];
        if (eq(p, T)) return true;
        if (eq(p, [-4, -3])) return 'That would be the image if the ' + xv + '-axis were the mirror. Here the mirror is the ' + yv + '-axis, the one that runs up and down. Which side of it must the image be on?';
        if (eq(p, [4, -3])) return 'Your point has crossed both axes. Only the ' + yv + '-axis is a mirror, so the image stays at the same height as P.';
        if (p[0] === 0) return 'Your point is on the mirror itself. P is some distance in front of the mirror, so its image is the same distance behind it.';
        if (p[0] < 0) return 'Your point is on the same side of the mirror as P. An image appears on the other side of the mirror.';
        if (p[1] !== 3) return 'The image is straight across the mirror from P, at the same height. Which row is P in?';
        return 'It is on the right side and at the right height. Count how far P is from the ' + yv + '-axis: its image is the same distance from the mirror.';
      },
      win: () => 'P′ is at ' + pt(T) + ': straight across the mirror from P, and the same 4 units from it.',
      won() { pl.lock(); pl.over(pl.lab(T, 'P′')); pl.under('<path class="tr-gd" d="M' + pl.X(-4) + ' ' + pl.Y(3) + 'H' + pl.X(4) + '"/>'); },
      solve() { pl.set([T]); }
    };
  }
},

/* 6 */ {
  prompt: 'Reflect triangle ABC in the ' + xv + '-axis. Tap where A′, B′ and C′ go, in that order.',
  sub: 'A reflection is a mirror image. Here the ' + xv + '-axis is the mirror line.',
  why: () => whyBox(shapePic({ plane: more(P6, { h: null }), obj: T6, img: T6I }, pl => pl.under('<path class="tr-gd" d="M' + pl.X(2) + ' ' + pl.Y(5) + 'V' + pl.Y(-5) + '"/>')), 15, [
    'Each corner goes straight across the mirror line to the same distance on the other side. C is 5 units above the ' + xv + '-axis, so C′ is 5 units below it. A and B are 1 unit above, so A′ and B′ are 1 unit below.',
    'The image is flipped: C is at the top of the yellow triangle and C′ is at the bottom of the purple one. A slide could not do that.'
  ]),
  build(stage, ctl, ctx) {
    const sh = makeShape(stage, { plane: P6, obj: T6, mode: 'place' }, ctx);
    const L = ['A', 'B', 'C'], key = p => p[0] + ',' + p[1];
    return {
      check() {
        const ps = sh.image();
        if (same(ps, T6I)) return true;
        sh.mark('bad');
        if (ps.map(key).sort().join() === T6I.map(key).sort().join()) return 'The three points are in the right places, but the labels are not. A′ is the image of A, so it is straight across the ' + xv + '-axis from A. Tap a point to take it off.';
        if (same(ps, T6)) return 'Those are the corners of ABC itself. Its image is on the other side of the mirror line, the ' + xv + '-axis.';
        if (isSlide(T6, ps)) return 'Your triangle is the same way up as ABC, so it has been slid, not reflected. In a mirror, the corners nearest the mirror stay nearest to it. Which corners of ABC are closest to the ' + xv + '-axis?';
        if (same(ps, flip(T6, 'y'))) return 'That is the reflection in the ' + yv + '-axis. The ' + xv + '-axis is the one that runs across, so the image belongs below it.';
        if (same(ps, flip(T6I, 'y'))) return 'Your triangle has crossed both axes. Only the ' + xv + '-axis is the mirror, so each corner stays in its own column.';
        const i = ps.findIndex((p, k) => !eq(p, T6I[k]));
        return 'Check ' + L[i] + '′. It is straight across the ' + xv + '-axis from ' + L[i] + ', and as far below the axis as ' + L[i] + ' is above it.';
      },
      win: () => 'A′ ' + pt(T6I[0]) + ', B′ ' + pt(T6I[1]) + ' and C′ ' + pt(T6I[2]) + '. Each corner is as far below the mirror line as it was above, so the triangle is flipped.',
      won() { sh.mark('good'); sh.lock(); },
      solve() { sh.setImage(T6I); }
    };
  }
},

/* 7 */ {
  prompt: 'The point ' + pt([5, -2]) + ' is reflected in the ' + yv + '-axis. What are the coordinates of its image?',
  why: () => whyBox(shapePic({ plane: more(P7, { h: null, fixed: [{ p: [5, -2], c: 'k', t: '(5, −2)', dx: -8, dy: 20 }, { p: [-5, -2], c: 'v', t: '(−5, −2)', dx: -4, dy: 20 }] }), obj: [], labs: null }, pl => pl.under('<path class="tr-gd" d="M' + pl.X(-5) + ' ' + pl.Y(-2) + 'H' + pl.X(5) + '"/>')), 17, [
    'The point is 5 units to the right of the ' + yv + '-axis, so its image is 5 units to the left: the ' + xv + '-coordinate changes from 5 to −5.',
    'It stays at the same height, below the ' + xv + '-axis, so the ' + yv + '-coordinate is still −2. The image is ' + pt([-5, -2]) + '.'
  ]),
  build: typedPoint({
    draw: stage => { stage.hidden = true; return hold(stage, ''); },
    label: 'Its image is at', ans: [-5, -2],
    fb: v => eq(v, [5, 2]) ? 'That is its image in the ' + xv + '-axis. The mirror here is the ' + yv + '-axis, which runs up and down, so the point moves across to the other side of it.'
      : eq(v, [-5, 2]) ? 'You changed both signs. A mirror that runs up and down sends a point across, to the left or right. Does its height change?'
      : Math.abs(v[0]) === 2 && Math.abs(v[1]) === 5 ? 'The two numbers have changed places. A reflection in an axis keeps each number in its own position: only a sign can change.'
      : eq(v, [5, -2]) ? 'That is the point itself. It is 5 units from the ' + yv + '-axis, so its image is on the other side of that axis.' : '',
    hint: 'Picture the point: it is to the right of the ' + yv + '-axis and below the ' + xv + '-axis. Its image is straight across the ' + yv + '-axis, the same distance from it.',
    win: pt([-5, -2]) + '. The ' + xv + '-coordinate changes sign and the ' + yv + '-coordinate stays the same.',
    done: pic => { pic.innerHTML = shapePic({ plane: more(P7, { fixed: [{ p: [5, -2], c: 'k', t: '(5, −2)', dx: -8, dy: 20 }, { p: [-5, -2], c: 'v', t: '(−5, −2)', dx: -4, dy: 20 }] }), obj: [], labs: null }, pl => pl.under('<path class="tr-gd" d="M' + pl.X(-5) + ' ' + pl.Y(-2) + 'H' + pl.X(5) + '"/>')); pic.parentElement.hidden = false; }
  })
},

/* 8 */ {
  prompt: 'The yellow triangle was reflected to give the purple triangle. Which axis was the mirror line?',
  why: () => whyBox(shapePic({ plane: more(P8, { h: null }), obj: T8, img: T8I }, pl => pl.under('<path class="tr-gd" d="M' + pl.X(-2) + ' ' + pl.Y(4) + 'V' + pl.Y(-4) + '"/>')), 13, [
    'The image is straight below the object, and the ' + xv + '-axis runs between them, halfway. Each corner and its image are the same distance from the ' + xv + '-axis.',
    'It is not a translation: C is at the top of the yellow triangle and C′ at the bottom of the purple one, so the shape has been flipped.'
  ]),
  build: choice({
    draw: stage => makeShape(stage, { plane: P8, obj: T8, img: T8I }, null),
    items: ['The ' + xv + '-axis', 'The ' + yv + '-axis', 'Neither: it is a translation'], ans: 0, three: true,
    fb: [, 'A mirror line lies between a shape and its image, halfway. These two triangles are both on the left of the ' + yv + '-axis. Which axis runs between them?',
      'A translation keeps a shape the same way up. Compare C, at the top of the yellow triangle, with C′. Has the triangle been flipped?'],
    win: 'The ' + xv + '-axis. It lies halfway between each corner and its image.',
    recap: 'The mirror line was the ' + xv + '-axis.'
  }),
  then: {
    prompt: 'A ' + pt([-6, 1]) + ' went to A′ ' + pt([-6, -1]) + ', and C ' + pt([-2, 4]) + ' went to C′ ' + pt([-2, -4]) + '. What does a reflection in the ' + xv + '-axis do to the coordinates?',
    why: () => whyBox(shapePic({ plane: more(P8, { h: null }), obj: T8, img: T8I }), 13, [
      'Each corner stays in its own column, so its ' + xv + '-coordinate is unchanged: −6 stays −6 and −2 stays −2.',
      'It moves to the same distance on the other side of the ' + xv + '-axis, so its ' + yv + '-coordinate changes sign: 1 becomes −1 and 4 becomes −4.'
    ]),
    build: choice({
      items: ['It keeps ' + yv + ' and changes the sign of ' + xv, 'It keeps ' + xv + ' and changes the sign of ' + yv, 'It changes both signs'], ans: 1, three: true,
      fb: ['Look at A and A′ again: ' + pt([-6, 1]) + ' and ' + pt([-6, -1]) + '. Which of the two numbers is the same in both?', ,
        'Look at A and A′ again: ' + pt([-6, 1]) + ' and ' + pt([-6, -1]) + '. Has the first number changed?'],
      win: 'It keeps ' + xv + ' and changes the sign of ' + yv + '. The name can mislead: the ' + xv + '-axis is the mirror, and it is the ' + yv + '-coordinate that changes.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'In a <b>reflection</b>, each point and its image are the same distance from the <b>mirror line</b>, on opposite sides, and the shape is flipped.',
  sub: 'In the ' + xv + '-axis, ' + mx('(<i>x</i>, <i>y</i>)') + ' goes to ' + mx('(<i>x</i>, −<i>y</i>)') + '. In the ' + yv + '-axis, ' + mx('(<i>x</i>, <i>y</i>)') + ' goes to ' + mx('(−<i>x</i>, <i>y</i>)') + '.',
  show(stage) { stage.append(h('<div class="tr-br">' + shapePic({ plane: P8, obj: T8, img: T8I }, pl => pl.under('<path class="tr-gd" d="M' + pl.X(-2) + ' ' + pl.Y(4) + 'V' + pl.Y(-4) + 'M' + pl.X(-6) + ' ' + pl.Y(1) + 'V' + pl.Y(-1) + '"/>')) + '</div>')); }
},

/* 10 */ {
  prompt: 'In each picture the yellow shape has been moved to the purple one. Is each move a translation or a reflection?',
  why: () => whyBox('<div class="tr-trio">' + [[TA, flip(TA, 'y'), 'A'], [TB, slide(TB, 5, 0), 'B'], [TC, flip(TC, 'x'), 'C']].map(q => '<div class="tr-fig">' + shapePic({ plane: more(P10, { h: null }), obj: q[0], img: q[1], labs: null }) + '<p class="tr-cap">' + q[2] + '</p></div>').join('') + '</div>', 24, [
    'In B the purple triangle faces the same way as the yellow one, so it is a translation, even though it has crossed the ' + yv + '-axis.',
    'In A the triangle faces the other way (flipped left to right), and in C it is upside down. A flip means a reflection: A in the ' + yv + '-axis, C in the ' + xv + '-axis.'
  ]),
  build(stage, ctl, ctx) {
    const pics = [[TA, flip(TA, 'y'), 'A', 'Picture A: a yellow triangle on the left of the y-axis with its upright side on the left, and a purple triangle on the right of the y-axis with its upright side on the right'],
      [TB, slide(TB, 5, 0), 'B', 'Picture B: a yellow triangle on the left of the y-axis and a purple triangle on the right of it. Both have the upright side on the left'],
      [TC, flip(TC, 'x'), 'C', 'Picture C: a yellow triangle above the x-axis with its point at the top, and a purple triangle below the x-axis with its point at the bottom']];
    stage.append(h('<div class="tr-trio">' + pics.map(q => '<div class="tr-fig">' + shapePic({ plane: more(P10, { say: q[3] }), obj: q[0], img: q[1], labs: null }) + '<p class="tr-cap">' + q[2] + '</p></div>').join('') + '</div>'));
    const pk = makePick(ctl, [
      { lab: 'Picture A', ans: 1, why: ['Look at picture A. The yellow triangle has its upright side on the left. Which side is the upright side of the purple one on? Could a slide do that?', ''] },
      { lab: 'Picture B', ans: 0, why: ['', 'Look at picture B. The triangle has crossed an axis, but that does not make it a reflection. Does the purple triangle face the same way as the yellow one, or has it been flipped?'] },
      { lab: 'Picture C', ans: 1, why: ['Look at picture C. The yellow triangle has its point at the top. Where is the point of the purple one? Could a slide do that?', ''] }
    ], ['Translation', 'Reflection'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'A and C are reflections: the triangle is flipped. B is a translation: the triangle faces the same way, even though it has crossed the ' + yv + '-axis.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 11 */ {
  prompt: 'The yellow triangle is translated 8 right and 2 down, then 3 left and 6 up. Which single translation does the same job?',
  sub: 'The dashed outline shows where the triangle is after the first move.',
  why: () => whyBox(shapePic({ plane: more(P11, { h: null }), obj: T11, ghost: T11M, img: T11I }, pl => pl.under(steps(pl, T11[2], T11I[2], true))), 14, [
    'Across: 8 right then 3 left leaves ' + mx('8 − 3 = 5') + ' right. Up and down: 2 down then 6 up leaves ' + mx('6 − 2 = 4') + ' up.',
    'So one translation of 5 right and 4 up does the same job. Opposite directions partly undo each other, so the sizes are not added.'
  ]),
  build: typedTrans({
    draw: stage => makeShape(stage, { plane: P11, obj: T11, ghost: T11M, img: T11I }, null),
    label: 'One translation:', ans: [5, 4],
    fb: v => Math.abs(v[0]) === 11 || Math.abs(v[1]) === 8 ? 'You have added the sizes of two moves. But right and left are opposite directions, and so are up and down: 8 right and then 3 left does not leave you 11 to the right, and 2 down and then 6 up does not leave you 8 up.'
      : eq(v, [8, -2]) || eq(v, [-3, 6]) ? 'That is only one of the two translations. Do both, one after the other, and see where the triangle ends up.'
      : eq(v, [-5, -4]) ? 'The sizes are right, but check the directions. 8 right is more than 3 left: which way does the triangle end up overall?'
      : Math.abs(v[0]) === 5 && Math.abs(v[1]) === 4 ? 'The sizes are right, but one direction is not. Compare a corner of the yellow triangle with the same corner of the purple one.' : '',
    hintX: 'For across: 8 right, then 3 left. Where does that leave the triangle?',
    hintY: 'For up and down: 2 down, then 6 up. Where does that leave the triangle?',
    hint: 'Take the two directions one at a time. Across: 8 right, then 3 left. Up and down: 2 down, then 6 up.',
    win: '5 right and 4 up: ' + mx('8 − 3 = 5') + ' and ' + mx('6 − 2 = 4') + '. Two translations, one after the other, make one translation.',
    done: sh => sh.pl.under(steps(sh.pl, T11[2], T11I[2], true))
  })
},

/* 12 */ {
  prompt: 'The yellow triangle is reflected in the ' + yv + '-axis to give the purple one. The purple triangle is then reflected in the ' + yv + '-axis again. Where does it end up?',
  why: () => whyBox(shapePic({ plane: more(P12, { h: null }), obj: T12, img: T12I }), 17, [
    'The first reflection takes A ' + pt([1, -2]) + ' to ' + pt([-1, -2]) + '. The second changes the sign of the ' + xv + '-coordinate again, giving ' + pt([1, -2]) + ': back at A.',
    'The same happens to every point, so the triangle is back where it started, facing the way it did at first. A second reflection in the same line undoes the first.'
  ]),
  build: choice({
    draw: stage => makeShape(stage, { plane: P12, obj: T12, img: T12I }, null),
    items: ['Twice as far from the ' + yv + '-axis', 'Back where it started', 'On the other side of the ' + xv + '-axis'], ans: 1, three: true,
    fb: ['A reflection does not move a shape further from the mirror: each point of the image is as far from the mirror as the point it came from. Reflect A′ in the ' + yv + '-axis: where does it land?', ,
      'The mirror is the ' + yv + '-axis both times, so every point stays at its own height. Reflect A′ in the ' + yv + '-axis: where does it land?'],
    win: 'Back where it started. The second reflection changes the sign of each ' + xv + '-coordinate back again, so it undoes the first.'
  })
},

/* 13 */ {
  prompt: 'This triangle is going to be reflected in the ' + yv + '-axis. One corner will not move. Tap that corner.',
  why: () => whyBox(shapePic({ plane: more(P13, { h: null }), obj: T13, img: T13I }), 15, [
    'B ' + pt([0, 3]) + ' is on the mirror line, 0 units from it. Its image is 0 units from the mirror on the other side, which is the same place.',
    'A ' + pt([-4, 0]) + ' is on an axis too, but it is the ' + xv + '-axis, not the mirror. A is 4 units from the mirror, so it moves to ' + pt([4, 0]) + '.'
  ]),
  build(stage, ctl, ctx) {
    const sh = makeShape(stage, { plane: P13, obj: T13, mode: 'pick' }, ctx);
    return {
      check() {
        const s = sh.sel();
        if (s === 1) return true;
        sh.mark('bad');
        if (s === 0) return 'A is on an axis, but which one? The mirror line is the ' + yv + '-axis. How far is A from the mirror?';
        return 'C is 2 units from the ' + yv + '-axis, so its image is 2 units away on the other side. Which corner is no distance at all from the mirror?';
      },
      win: () => 'B is on the mirror line itself, so its image is in the same place. A point on the mirror line does not move.',
      won() { sh.mark('good'); sh.lock(); sh.setImage(T13I); },
      solve() { sh.setSel(1); }
    };
  }
},

/* 14 */ {
  prompt: 'A tile border repeats one shape along a row. The top corner is at ' + pt([-2, 3]) + ' on one shape and at ' + pt([2, 3]) + ' on the next. Which translation takes each shape to the next one?',
  sub: 'A part can be 0 units, and then it needs no direction.',
  why: () => whyBox(shapePic({ plane: more(P14, { h: null, fixed: [{ p: [-2, 3], c: 'k', t: '(−2, 3)', dx: -9, dy: -8 }, { p: [2, 3], c: 'k', t: '(2, 3)', dx: 9, dy: -8 }] }), obj: M14[1], more: [M14[0], M14[2]], labs: null }, pl => pl.under(steps(pl, [-2, 3], [2, 3]))), 19, [
    'From −2 to 2 on the ' + xv + '-axis is 4 steps to the right: 2 steps to reach 0 and 2 more after it. Both corners have a ' + yv + '-coordinate of 3, so the move up or down is 0.',
    'Each shape is 3 units wide and there is a gap of 1 unit before the next, so the pattern repeats every 4 units.'
  ]),
  build: typedTrans({
    draw: stage => makeShape(stage, { plane: more(P14, { fixed: [{ p: [-2, 3], c: 'k', t: '(−2, 3)', dx: -9, dy: -8 }, { p: [2, 3], c: 'k', t: '(2, 3)', dx: 9, dy: -8 }] }), obj: M14[1], more: [M14[0], M14[2]], labs: null }, null),
    label: 'The translation is', ans: [4, 0],
    fb: v => v[0] === 0 ? 'The corner moves from −2 to 2 on the ' + xv + '-axis. Those are two different places, on opposite sides of 0. Count the steps from one to the other.'
      : Math.abs(v[0]) === 3 ? 'That is the width of one shape. There is a gap before the next shape begins: go from one marked corner to the next marked corner.'
      : Math.abs(v[0]) === 5 ? COUNT
      : v[0] === -4 ? 'The size is right. Go from the corner at ' + pt([-2, 3]) + ' to the corner at ' + pt([2, 3]) + ': is that to the right or to the left?' : '',
    hintX: 'Count the steps from −2 to 2 on the ' + xv + '-axis.',
    hintY: 'Both marked corners have a ' + yv + '-coordinate of 3. How far up or down is the move from one to the other?',
    hint: 'Go from the corner at ' + pt([-2, 3]) + ' to the corner at ' + pt([2, 3]) + '. Count the steps across, and compare the two ' + yv + '-coordinates.',
    win: '4 right and 0 up or down: from −2 to 2 is 4 steps, and both corners are at a height of 3. Every shape in the border is a translation of the one before.',
    done: sh => sh.pl.under(steps(sh.pl, [-2, 3], [2, 3]))
  })
},

/* 15 */ {
  prompt: 'Three students talk about translations and reflections. Agree or disagree with each one.',
  why: () => whyBox(shapePic({ plane: { x: [-5, 5], y: [-5, 5] }, obj: T6, img: T6I }), 12, [
    'Ava and Cam: this is a reflection in the ' + xv + '-axis. The triangle is flipped, with C at the top and C′ at the bottom. Each ' + xv + '-coordinate stays the same and each ' + yv + '-coordinate changes sign.',
    'Ben: in a translation every corner moves the same distance in the same direction, so every pair of coordinates changes by the same amounts.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“A reflection slides the shape to the other side of the axis without changing which way it faces.”', agree: false,
        hint: 'Think of the triangle you reflected in the ' + xv + '-axis. C was at the top. Where was C′?', why: 'A reflection flips the shape: the corners nearest the mirror line stay nearest to it.' },
      { who: who[1], say: '“A translation changes the coordinates of every corner by the same amounts.”', agree: true,
        hint: 'When the triangle moved 7 right and 5 up, did any corner move by a different amount?', why: 'Every point slides the same distance in the same direction.' },
      { who: who[2], say: '“Reflecting in the ' + xv + '-axis changes the sign of the ' + xv + '-coordinate.”', agree: false,
        hint: 'A ' + pt([-6, 1]) + ' went to A′ ' + pt([-6, -1]) + ' in the ' + xv + '-axis. Which number changed sign?', why: 'The ' + xv + '-axis is the mirror, so points move up or down across it: the ' + yv + '-coordinate changes sign.' }
    ], ctx);
    $('.claims', ctl).classList.add('tr-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. A reflection flips the shape, and in the ' + xv + '-axis it is the ' + yv + '-coordinate that changes sign.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Translations'], [4, 'Reflections'], [9, 'Which one, and one after another']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A translation slides a shape, and a reflection flips it over a mirror line.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap tr-recap">' +
    '<li><span>Translation: every point moves the same distance in the same direction.</span></li>' +
    '<li><span>Reflection: every point crosses the mirror line to the same distance on the other side, and the shape is flipped.</span></li>' +
    '<li><span>With the ' + xv + '-axis as the mirror, ' + yv + ' changes sign. With the ' + yv + '-axis as the mirror, ' + xv + ' changes sign.</span></li>' +
    '<li><span>Neither one changes the size or the shape.</span></li></ul>'));
}
