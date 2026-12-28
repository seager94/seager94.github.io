// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['rotation', 'image', 'transformation', 'origin'];


/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const mx = s => '<span class="m">' + s + '</span>';
const xv = '<span class="m"><i>x</i></span>', yv = '<span class="m"><i>y</i></span>';
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m ro-nw">' + fmt(p).replace(' ', '&nbsp;') + '</span>';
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
  const row = h('<div class="answer ro-blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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

// One choice per row (from index-laws). rows: [{ lab, ans, why: [feedback if option 0 was picked, if option 1 was] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="ro-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="ro-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
const whyBox = (pic, width, lines) => '<div class="ro-wy"><div class="ro-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ro-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

  let bg = '<rect class="ro-bg" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>';
  for (let i = x0; i <= x1; i++) bg += '<line class="ro-gl" x1="' + X(i) + '" y1="' + T + '" x2="' + X(i) + '" y2="' + (T + H) + '"/>';
  for (let j = y0; j <= y1; j++) bg += '<line class="ro-gl" x1="' + L + '" y1="' + Y(j) + '" x2="' + (L + W) + '" y2="' + Y(j) + '"/>';
  bg += '<path class="ro-ax" d="M' + (X(x0) - (x0 < 0 ? 8 : 0)) + ' ' + Y(ay) + 'H' + (X(x1) + 8) + 'M' + X(ax) + ' ' + (Y(y0) + (y0 < 0 ? 8 : 0)) + 'V' + (Y(y1) - 8) + '"/>';
  if (!o.nonum) {
    for (let i = x0; i <= x1; i++) if (i !== ax) bg += '<text class="ro-n" x="' + X(i) + '" y="' + (Y(ay) + 14) + '" text-anchor="middle">' + nf(i) + '</text>';
    for (let j = y0; j <= y1; j++) if (j !== ay) bg += '<text class="ro-n" x="' + (X(ax) - 6) + '" y="' + (Y(j) + 4) + '" text-anchor="end">' + nf(j) + '</text>';
    bg += '<text class="ro-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';
  }
  bg += '<text class="ro-v" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">x</text><text class="ro-v" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">y</text>';
  const vw = L + W + R, vh = T + H + B;
  const svg = h('<svg class="ro-grid' + (locked ? ' locked' : '') + '" viewBox="0 0 ' + vw + ' ' + vh + '" style="--ro-ar:' + (vw / vh).toFixed(4) + (o.h ? ';--ro-h:' + o.h : '') + '" role="img"' + (o.still ? '' : ' tabindex="0"') + '>' +
    bg + '<g class="ro-under"></g><g class="ro-live"></g><g class="ro-shapes"></g><g class="ro-pts"></g><g class="ro-over"></g></svg>');
  const layer = $('.ro-pts', svg), liveG = $('.ro-live', svg), underG = $('.ro-under', svg), shapeG = $('.ro-shapes', svg), overG = $('.ro-over', svg);
  const wrap = h('<div class="ro-wrap"></div>'), read = h('<div class="ro-read" aria-live="polite"></div>');
  wrap.append(svg);
  if (!o.still) wrap.append(read);
  host.append(wrap);

  // A label beside a point. It flips to the left of points near the right-hand edge.
  const lab = (p, text, cls, dx, dy) => {
    const left = dx != null ? dx < 0 : p[0] > x1 - 1.4;
    return '<text class="ro-lb' + (cls ? ' ' + cls : '') + '" x="' + (X(p[0]) + (dx != null ? dx : left ? -10 : 10)) + '" y="' + (Y(p[1]) + (dy != null ? dy : -9)) + '"' + (left ? ' text-anchor="end"' : '') + '>' + text + '</text>';
  };
  const circle = (p, cls, r) => '<circle class="ro-p' + (cls ? ' ' + cls : '') + '" r="' + r + '" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '"/>';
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
      (cur && !locked ? '<circle class="ro-cur" r="11" cx="' + X(cur[0]) + '" cy="' + Y(cur[1]) + '"/>' : '');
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
const armSvg = (pl, c, p, cls) => '<line class="ro-arm ' + cls + '" x1="' + pl.X(c[0]) + '" y1="' + pl.Y(c[1]) + '" x2="' + pl.X(p[0]) + '" y2="' + pl.Y(p[1]) + '"/>';
// A right-angle mark at c between the arms to p and q. Nothing is drawn unless the two arms are at right angles.
function sqSvg(pl, c, p, q) {
  const a = [p[0] - c[0], p[1] - c[1]], b = [q[0] - c[0], q[1] - c[1]];
  const la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]);
  if (!la || !lb || a[0] * b[0] + a[1] * b[1] !== 0) return '';
  const s = 10, ua = [a[0] / la * s, -a[1] / la * s], ub = [b[0] / lb * s, -b[1] / lb * s], f = v => v.toFixed(1);
  return '<path class="ro-sq" d="M' + f(pl.X(c[0]) + ua[0]) + ' ' + f(pl.Y(c[1]) + ua[1]) + 'l' + f(ub[0]) + ' ' + f(ub[1]) + 'l' + f(-ua[0]) + ' ' + f(-ua[1]) + '"/>';
}
// A shape on a plane pl: the polygon, a dot on each corner and (labs) a letter outside each corner.
function shapeSvg(pl, pts, cls, labs) {
  const px = pts.map(p => [pl.X(p[0]), pl.Y(p[1])]);
  const c = [px.reduce((t, p) => t + p[0], 0) / px.length, px.reduce((t, p) => t + p[1], 0) / px.length];
  let s = '<polygon class="ro-sh ' + cls + '" points="' + px.map(p => p[0] + ',' + p[1]).join(' ') + '"/>';
  px.forEach(p => { s += '<circle class="ro-vx ' + cls + '" r="3.5" cx="' + p[0] + '" cy="' + p[1] + '"/>'; });
  if (labs) px.forEach((p, i) => {
    const d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1;
    s += '<text class="ro-lb nm" x="' + (p[0] + (p[0] - c[0]) / d * 15).toFixed(1) + '" y="' + (p[1] + (p[1] - c[1]) / d * 15 + 5).toFixed(1) + '" text-anchor="middle">' + labs[i] + '</text>';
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
      if (ps.length > 1) s += '<poly' + (ps.length === o.obj.length ? 'gon' : 'line') + ' class="ro-sh img" points="' + ps.map(p => pl.X(p[0]) + ',' + pl.Y(p[1])).join(' ') + '"/>';
    } else if (img) s += shapeSvg(pl, img, 'img', onTop ? null : ilabs);
    picks.forEach((k, i) => {
      if (!k.corner) s += '<circle class="ro-p ctr" r="6" cx="' + pl.X(k.p[0]) + '" cy="' + pl.Y(k.p[1]) + '"/>' + pl.lab(k.p, k.t, 'nm', k.dx, k.dy);
      if (sel === i) s += '<circle class="ro-ring" r="13" cx="' + pl.X(k.p[0]) + '" cy="' + pl.Y(k.p[1]) + '"/>';
      s += '<circle class="ro-hit" data-i="' + i + '" r="17" cx="' + pl.X(k.p[0]) + '" cy="' + pl.Y(k.p[1]) + '" tabindex="' + (locked ? -1 : 0) + '" role="button" aria-pressed="' + (sel === i) + '" aria-label="' + (k.corner ? 'Corner ' : 'Point ') + k.t + '"/>';
    });
    pl.shapes(s);
  }
  if (mode === 'turn') {
    bar = h('<div class="ro-move" role="group" aria-label="Turn the image"><button type="button" class="ro-b" data-d="1" aria-label="Quarter turn anticlockwise">↺ Anticlockwise</button>' +
      '<button type="button" class="ro-b" data-d="-1" aria-label="Quarter turn clockwise">Clockwise ↻</button></div>');
    note = h('<p class="ro-note" aria-live="polite"></p>');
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
    const choose = t => { const c = t.closest && t.closest('.ro-hit'); if (!c || locked) return false; sel = +c.dataset.i; pl.svg.classList.remove('bad'); draw(); const again = pl.svg.querySelector('.ro-hit[data-i="' + sel + '"]'); if (again) again.focus({ preventScroll: true }); ctx.touch(true); return true; };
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

/* ---------- the shapes: an L and scalene triangles, which have no symmetry, so every turn and flip looks different ---------- */
const L1 = [[1, 1], [3, 1], [3, 2], [2, 2], [2, 4], [1, 4]];
const P1 = { x: [-5, 5], y: [-4, 5], nonum: true, h: 'min(11.5rem,25vh)' };
const PTAP = { x: [-5, 5], y: [-5, 5], h: 'min(23rem,44vh)', padL: 14, padR: 20 };       // grid points 28 px apart or more on a phone
const PP = [2, 4], PPI = [4, -2];                       // card 2
const QQ = [3, -4], QQI = [-3, 4];                      // card 3
const T5 = [[2, 2], [5, 2], [5, 4]], T5I = rot(T5, 1);
const T6 = [[1, 1], [3, 1], [1, 4]], C6 = [4, 2], T6I = rot(T6, -1, C6);
const P6 = { x: [-2, 7], y: [-3, 6], h: 'min(23rem,44vh)', padL: 14, padR: 20 };       // 9 units each way: every likely wrong image fits
const T7 = [[3, 2], [5, 2], [5, 5]], C7 = [1, -1], T7I = rot(T7, 1, C7);
const K7 = [{ p: [0, 0], t: 'P', dx: 10, dy: -9 }, { p: C7, t: 'Q', dx: 10, dy: 20 }, { p: [1, 3], t: 'R', dx: 10, dy: -9 }];
const P7 = { x: [-6, 6], y: [-2, 6], h: 'min(19rem,40vh)', say: 'A coordinate grid with a yellow triangle A B C on the right and its purple image, turned a quarter turn, on the left. Three points are marked: P at the origin, Q at (1, −1) and R at (1, 3)' };
const SS = [1, 5], SQ = [-5, 1], SH = [-1, -5];         // card 8
const P8 = { x: [-6, 6], y: [-6, 6], h: 'min(19rem,38vh)', say: 'A coordinate grid with the point S at (1, 5) and a dashed arm from the origin to S' };
const TA = [[-4, 1], [-1, 1], [-4, 3]], TB = [[1, 1], [3, 1], [3, 4]], TC = [[1, 1], [4, 1], [1, 3]];
const P10 = { x: [-5, 5], y: [-4, 4], nonum: true, h: 'min(11.5rem,25vh)' };
const T11 = [[2, 2], [4, 2], [2, 5]], T11M = flip(T11, 'x'), T11I = flip(T11M, 'y');
const P11 = { x: [-6, 6], y: [-6, 6], h: 'min(17rem,36vh)', say: 'A coordinate grid with a yellow triangle A B C at the top right, a dashed outline of it at the bottom right, below the x-axis, and its purple image at the bottom left' };
const T12 = [[2, 2], [5, 2], [2, 4]], T12I = rot(T12, 1);
const P12 = { x: [-6, 6], y: [-6, 6], h: 'min(19rem,38vh)' };
const B14 = [[0, 0], [4, 0], [4, 2]];
const P14 = { x: [-5, 5], y: [-5, 5], nonum: true, h: 'min(17rem,37vh)', say: 'A coordinate grid with a pinwheel of four matching triangles that meet at the origin. Blade 1, in yellow, points right along the x-axis. Blade 2, in purple, points up along the y-axis. The other two blades point left and down' };
const blades = pl => [[B14, '1'], [rot(B14, 1), '2']].map(b => '<text class="ro-lb nm" text-anchor="middle" x="' + (b[0].reduce((t, p) => t + pl.X(p[0]), 0) / 3).toFixed(1) + '" y="' + (b[0].reduce((t, p) => t + pl.Y(p[1]), 0) / 3 + 5).toFixed(1) + '">' + b[1] + '</text>').join('');
const pin = more => ({ plane: more || P14, obj: B14, img: rot(B14, 1), more: [rot(B14, 2), rot(B14, 3)], labs: null, centre: O });
const key = p => p[0] + ',' + p[1];
const LET = ['A', 'B', 'C'];
// the corner the student has turned the shape about, if they turned it a quarter turn about one of its own corners
const ownCorner = (obj, ps) => obj.findIndex(c => same(ps, rot(obj, 1, c)) || same(ps, rot(obj, -1, c)));
const CLOCK = 'Clockwise is the way the hands of a clock move.';

/* ---------- cards ---------- */
// A single-choice card, or one part of a two-part card. q: { draw(stage, p1), items, ans, fb, win, done(pic, p1), recap }
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('ro-three');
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
// A point typed as two coordinates. q: { draw(stage, p1), label, ans: [x, y], fb(v), hint, win, done(pic, p1), recap }
const typedPoint = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const bl = makeBlanks(ctl, '<span>' + q.label + '</span> ' + BOXES, ctx, XY);
  return Object.assign({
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
  }, q.recap ? { recap: () => q.recap } : {});
};
// Tap the image of one point after a turn about the origin. The arm from the origin to the point is drawn, and an
// arm follows the student's own point. q: { p, name, ans, ldx, ldy: where the image's label sits, fb(point), win, sq: mark the right angle once answered, recap,
// h: a height for the plane when the card needs a smaller one }
const tapPoint = q => (stage, ctl, ctx) => {
  const pl = makePlane(stage, Object.assign({}, PTAP, { fixed: [{ p: O, c: 'ctr' }, { p: q.p, c: 'k', t: q.name }], cls: 'v' }, q.h ? { h: q.h } : {}),
    (n, pts) => { pl.live(pts[0] ? armSvg(pl, O, pts[0], 'img') : ''); ctx.touch(n === 1); });
  pl.under(armSvg(pl, O, q.p, 'obj'));
  return Object.assign({
    pic: pl,
    check() { const p = pl.pts()[0]; return eq(p, q.ans) ? true : q.fb(p); },
    win: () => q.win,
    won() { pl.lock(); pl.live(armSvg(pl, O, q.ans, 'img') + (q.sq ? sqSvg(pl, O, q.p, q.ans) : '')); pl.over(pl.lab(q.ans, q.name + '′', '', q.ldx, q.ldy)); },
    solve() { pl.set([q.ans]); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// Tap A′, B′ and C′ for a quarter turn. q: { plane (default PTAP), obj, arm: the corner the dashed arm goes to (default 0, A), centre, clab, cdx, cdy, turns, ans, name: what the centre is called,
// dir: 'clockwise' or 'anticlockwise', other(ps): feedback for a turn about the wrong centre, win }
const placeTurn = q => (stage, ctl, ctx) => {
  const sh = makeShape(stage, { plane: q.plane || PTAP, obj: q.obj, mode: 'place', centre: q.centre, clab: q.clab, cdx: q.cdx, cdy: q.cdy, arm: q.arm || 0, sq: true }, ctx);
  const AL = LET[q.arm || 0];                              // the corner the dashed arm goes to
  return {
    check() {
      const ps = sh.image();
      if (same(ps, q.ans)) return true;
      sh.mark('bad');
      if (ps.map(key).sort().join() === q.ans.map(key).sort().join()) return 'The three points are in the right places, but the labels are not. A′ is the image of A, B′ of B and C′ of C. Tap a point to take it off.';
      if (same(ps, q.obj)) return 'Those are the corners of ABC itself. Its image is where the triangle ends up after the turn.';
      const own = ownCorner(q.obj, ps);
      if (own >= 0) return 'You have turned the triangle about its own corner ' + LET[own] + ', which has stayed where it was. The centre of the turn is ' + q.name + ', so every corner moves. Start with the dashed arm from ' + q.name + ' to ' + AL + ': where is its end after the turn?';
      const o2 = q.other ? q.other(ps) : '';
      if (o2) return o2;
      if (same(ps, rot(q.obj, -q.turns, q.centre))) return 'That is a quarter turn the other way. ' + CLOCK + ' Which way should the dashed arm to ' + AL + ' swing for a turn that is ' + q.dir + '?';
      if (same(ps, rot(q.obj, 2, q.centre))) return 'That is a half turn. After a quarter turn, the arm to ' + AL + '′ makes a right angle with the arm to ' + AL + '.';
      if (same(ps, flip(q.obj, 'x')) || same(ps, flip(q.obj, 'y'))) return 'That is a mirror image of ABC, a reflection. A rotation turns the triangle without flipping it over. Turn the dashed arm to ' + AL + ' first.';
      if (isSlide(q.obj, ps)) return 'Your triangle faces the same way as ABC, so it has been slid, not turned. After a quarter turn, a side that ran across runs up and down.';
      const i = ps.findIndex((p, k) => !eq(p, q.ans[k]));
      return 'Check ' + LET[i] + '′. Picture a line from ' + q.name + ' to ' + LET[i] + '. Turn it a quarter turn ' + q.dir + ' about ' + q.name + ' and keep it the same length.';
    },
    win: () => q.win,
    won() { sh.mark('good'); sh.lock(); },
    solve() { sh.setImage(q.ans); }
  };
};
const tri1 = q => '<div class="ro-fig">' + shapePic({ plane: more(P1, { say: q[2], h: q[3] ? null : P1.h }), obj: L1, img: q[0], labs: null, centre: O }) + '<p class="ro-cap">' + q[1] + '</p></div>';
const PICS1 = [[rot(L1, 1), 'A', 'Picture A: a yellow L shape at the top right, close to the origin, and a purple copy at the top left, on the other side of the y-axis, lying on its side'],
  [rot(L1, -1), 'B', 'Picture B: the yellow L shape at the top right and a purple copy at the bottom right, below the x-axis, lying on its side'],
  [rot(L1, -1, L1[0]), 'C', 'Picture C: the yellow L shape at the top right and a purple copy lying on its side across the x-axis, along the bottom edge of the yellow shape, which has kept its bottom left corner']];
const PICS10 = [[TA, flip(TA, 'y'), 'A', 'Picture A: a yellow triangle on the left of the y-axis with its upright side on the left, and a purple triangle on the right of the y-axis with its upright side on the right. Both have the point at the top'],
  [TB, rot(TB, 2), 'B', 'Picture B: a yellow triangle at the top right with its upright side on the right and its point at the top, and a purple triangle at the bottom left with its upright side on the left and its point at the bottom'],
  [TC, rot(TC, -1), 'C', 'Picture C: a yellow triangle at the top right whose longer side runs across, and a purple triangle at the bottom right whose longer side runs down']];
const trio10 = why => '<div class="ro-trio">' + PICS10.map(q => '<div class="ro-fig">' + shapePic({ plane: more(P10, why ? { h: null } : { say: q[3] }), obj: q[0], img: q[1], labs: null, centre: O }) + '<p class="ro-cap">' + q[2] + '</p></div>').join('') + '</div>';

const cards = [

/* 1 */ {
  prompt: 'The yellow shape makes a quarter turn clockwise about the origin. Which picture shows where it ends up, in purple?',
  sub: 'Clock hands, bike wheels and the blades of a wind turbine all turn about a fixed point.',
  why: () => whyBox(shapePic({ plane: more(P1, { h: null }), obj: L1, img: rot(L1, -1), labs: null, centre: O, arm: 0, sq: true }), 14, [
    'Follow the corner nearest the origin. It starts 1 right and 1 up from the origin. After a quarter turn clockwise it is 1 right and 1 down: the same distance away, with a right angle between the two dashed arms.',
    'In picture A the shape went the other way round, anticlockwise. In picture C it turned about its own corner, so that corner did not move at all.'
  ]),
  build: choice({
    draw: stage => { stage.append(h('<div class="ro-trio">' + PICS1.map(q => tri1(q)).join('') + '</div>')); },
    items: ['Picture A', 'Picture B', 'Picture C'], ans: 1, three: true,
    fb: ['In picture A the shape has gone round the origin, but anticlockwise. ' + CLOCK + ' A hand pointing to the top right moves on towards the bottom right.', ,
      'In picture C the shape has turned on the spot, about its own corner. The turn is about the origin, where the axes cross, so the whole shape swings round that point to a new place.'],
    win: 'Picture B. The whole shape swings a quarter turn clockwise round the origin, from the top right to the bottom right.'
  })
},

/* 2 */ {
  prompt: 'The point P is at ' + pt(PP) + '. Tap its image after a quarter turn clockwise about the origin.',
  sub: 'The dashed arm joins the origin to P. Picture the arm turning, with P on its end.',
  why: () => whyBox(pointPic(more(PTAP, { h: null }), [{ p: PP, c: 'k', t: 'P', arm: 'obj' }, { p: PPI, c: 'v', t: 'P′', dx: 10, dy: 17, arm: 'img' }], pl => pl.under(sqSvg(pl, O, PP, PPI))), 15, [
    'The arm from the origin to P goes 2 right and 4 up. After a quarter turn clockwise it goes 4 right and 2 down, so P′ is ' + pt(PPI) + '.',
    'The arm has not changed length, so P′ is the same distance from the origin as P. The angle between the two arms is a right angle.'
  ]),
  build: tapPoint({
    p: PP, name: 'P', ans: PPI, sq: true, ldx: 10, ldy: 17,
    fb: p => eq(p, [-4, 2]) ? 'That is a quarter turn anticlockwise. ' + CLOCK + ' The arm to P points up and a little to the right: which way does a clock hand move from there?'
      : eq(p, [-2, -4]) ? 'That is a half turn: your point is straight across the origin from P. A quarter turn makes a right angle between the two arms.'
      : eq(p, [2, -4]) || eq(p, [-2, 4]) ? 'That is the mirror image of P in an axis: a flip, not a turn. After a quarter turn, the arm to the image makes a right angle with the arm to P.'
      : d2(p, O) !== d2(PP, O) ? 'A turn keeps the point the same distance from the origin, because the arm does not stretch or shrink. The arm to P goes 2 across and 4 up. Is your arm the same length?'
      : 'Your point is the right distance from the origin, but look at the angle between the two arms. A quarter turn is a right angle, and clockwise is the way the hands of a clock move.',
    win: 'P′ is at ' + pt(PPI) + '. The arm has turned through a right angle, and P′ is the same distance from the origin as P.'
  })
},

/* 3 */ {
  prompt: 'The point Q is at ' + pt(QQ) + '. Tap its image after a half turn about the origin.',
  sub: 'A half turn is two quarter turns.',
  why: () => whyBox(pointPic(more(PTAP, { h: null }), [{ p: QQ, c: 'k', t: 'Q', arm: 'obj' }, { p: QQI, c: 'v', t: 'Q′', arm: 'img' }]), 15, [
    'After a half turn the arm points the opposite way. The arm to Q goes 3 right and 4 down, so the arm to Q′ goes 3 left and 4 up: Q′ is ' + pt(QQI) + '.',
    'Q, the origin and Q′ lie on one straight line, and Q and Q′ are the same distance from the origin.'
  ]),
  build: tapPoint({
    p: QQ, name: 'Q', ans: QQI, h: 'min(21rem,40vh)',
    fb: p => eq(p, [-4, -3]) || eq(p, [4, 3]) ? 'That is a quarter turn: the two arms make a right angle. A half turn goes twice as far, until the arm points the opposite way.'
      : eq(p, [3, 4]) || eq(p, [-3, -4]) ? 'That is the mirror image of Q in an axis: a flip, not a turn. After a half turn the arm points the opposite way, so Q, the origin and the image are in one straight line.'
      : d2(p, O) !== d2(QQ, O) ? 'A turn keeps the point the same distance from the origin, because the arm does not stretch or shrink. The arm to Q goes 3 across and 4 down. Is your arm the same length?'
      : 'Your point is the right distance from the origin. After a half turn the arm points the opposite way: Q, the origin and the image are in one straight line.',
    win: 'Q′ is at ' + pt(QQI) + ': straight through the origin from Q, and the same distance from it.',
    recap: 'A half turn about the origin takes Q ' + pt(QQ) + ' to Q′ ' + pt(QQI) + '.'
  }),
  then: {
    prompt: 'For a half turn, does it matter whether you turn clockwise or anticlockwise?',
    why: () => whyBox(pointPic(more(PTAP, { h: null }), [{ p: QQ, c: 'k', t: 'Q', arm: 'obj' }, { p: [-4, -3], c: 'fx', t: '(−4, −3)', dx: -4, dy: 20, arm: 'img' }, { p: [4, 3], c: 'fx', t: '(4, 3)', dx: -4, dy: -10, arm: 'img' }, { p: QQI, c: 'v', t: 'Q′', arm: 'img' }]), 15, [
      'Clockwise, Q goes to ' + pt([-4, -3]) + ' and then to ' + pt(QQI) + '. Anticlockwise, it goes to ' + pt([4, 3]) + ' and then to ' + pt(QQI) + '.',
      'A half turn is half of a full turn, so going round either way meets at the same place. For a quarter turn the two directions end in different places.'
    ]),
    build: choice({
      items: ['Yes: they end in different places', 'No: they end in the same place'], ans: 1,
      fb: ['Try it on the grid. Turn the arm to Q two quarter turns clockwise and see where its end is. Then start again and turn it two quarter turns anticlockwise.'],
      win: 'No. Either way, the arm ends up pointing the opposite way, so Q′ is the same point. For a quarter turn the direction does matter.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>rotation</b> turns every point about a fixed point, the <b>centre of rotation</b>, through the same angle.',
  sub: 'Each point stays the same distance from the centre. To describe a rotation, give its centre, its angle and its direction: clockwise or anticlockwise.',
  show(stage) { stage.append(h('<div class="ro-br">' + pointPic(more(PTAP, { say: 'A coordinate grid with P at (2, 4) and its image P′ at (4, −2). Dashed arms join each one to the origin and make a right angle there' }), [{ p: PP, c: 'k', t: 'P', arm: 'obj' }, { p: PPI, c: 'v', t: 'P′', dx: 10, dy: 17, arm: 'img' }], pl => pl.under(sqSvg(pl, O, PP, PPI))) + '</div>')); }
},

/* 5 */ {
  prompt: 'Rotate triangle ABC a quarter turn anticlockwise about the origin. Tap where A′, B′ and C′ go, in that order.',
  sub: 'The dashed arm joins the origin to A. Each corner turns the same way A does.',
  why: () => whyBox(shapePic({ plane: more(PTAP, { h: null }), obj: T5, img: T5I, centre: O, arm: 0, sq: true }), 15, [
    'A is 2 right and 2 up from the origin, so after a quarter turn anticlockwise A′ is 2 left and 2 up. B is 5 right and 2 up, so B′ is 2 left and 5 up.',
    'C ' + pt(T5[2]) + ' goes to C′ ' + pt(T5I[2]) + '. The triangle keeps its size and shape, and every side has turned through a right angle: AB ran across and A′B′ runs up and down.'
  ]),
  build: placeTurn({
    obj: T5, centre: O, turns: 1, ans: T5I, name: 'the origin', dir: 'anticlockwise',
    win: 'A′ ' + pt(T5I[0]) + ', B′ ' + pt(T5I[1]) + ' and C′ ' + pt(T5I[2]) + '. Every corner has made a quarter turn about the origin, so side AB, which ran across, now runs up and down.'
  })
},

/* 6 */ {
  prompt: 'Rotate triangle ABC a quarter turn clockwise about the point P. Tap where A′, B′ and C′ go, in that order.',
  sub: 'This time the centre is P, not the origin. The dashed arm joins P to C.',
  why: () => whyBox(shapePic({ plane: more(P6, { h: null }), obj: T6, img: T6I, centre: C6, clab: 'P', cdx: 10, cdy: 5, arm: 2, sq: true }), 15, [
    'Count from P, the centre. C is 3 left and 2 up from P, so after a quarter turn clockwise C′ is 2 right and 3 up from P, at ' + pt(T6I[2]) + '. The two dashed arms show this.',
    'A is 3 left and 1 down from P, so A′ is 1 left and 3 up, at ' + pt(T6I[0]) + '. B is 1 left and 1 down, so B′ is 1 left and 1 up, at ' + pt(T6I[1]) + '. No corner stays where it was: the whole triangle swings round P.'
  ]),
  build: placeTurn({
    plane: P6, obj: T6, arm: 2, centre: C6, clab: 'P', cdx: 10, cdy: 5, turns: -1, ans: T6I, name: 'P', dir: 'clockwise',
    other: ps => same(ps, rot(T6, -1)) || same(ps, rot(T6, 1)) ? 'You have turned the triangle about the origin. The centre this time is P, at ' + pt(C6) + '. Count each corner’s steps across and up from P, not from the origin.' : '',
    win: 'A′ ' + pt(T6I[0]) + ', B′ ' + pt(T6I[1]) + ' and C′ ' + pt(T6I[2]) + '. The whole triangle has swung round P, and each corner is the same distance from P as before.'
  })
},

/* 7 */ {
  prompt: 'A quarter turn about one of the marked points took the yellow triangle to its purple image. Tap the centre: P, Q or R.',
  why: () => whyBox(shapePic({ plane: more(P7, { h: null }), obj: T7, img: T7I, centre: C7, clab: 'Q', cdx: 10, cdy: 20, arm: 0, sq: true }), 16, [
    'A corner and its image are the same distance from the centre. From Q, A is 2 right and 3 up, and A′ is 3 left and 2 up: the same two steps, turned through a right angle.',
    'P fails: A is 3 across and 2 up from P, but A′ is 2 across and 1 up. R fails too: A is 2 across and 1 down from R, but A′ is 3 across and 2 down.'
  ]),
  build(stage, ctl, ctx) {
    const sh = makeShape(stage, { plane: P7, obj: T7, img: T7I, mode: 'pick', picks: K7 }, ctx);
    return {
      check() {
        const s = sh.sel();
        if (s === 1) return true;
        sh.mark('bad');
        if (s === 0) return 'The centre is not always the origin. A corner and its image are the same distance from the centre. A is 3 across and 2 up from P, but A′ is 2 across and 1 up from P.';
        return 'R lies between the two triangles, but check the distances. A is 2 across and 1 down from R, while A′ is 3 across and 2 down from R. A corner and its image are the same distance from the centre.';
      },
      win: () => 'Q. From Q, A is 2 right and 3 up, and A′ is 3 left and 2 up: the same distance, with a right angle between the two arms.',
      won() { sh.mark('good'); sh.lock(); sh.pl.under(armSvg(sh.pl, C7, T7[0], 'obj') + armSvg(sh.pl, C7, T7I[0], 'img') + sqSvg(sh.pl, C7, T7[0], T7I[0])); },
      solve() { sh.setSel(1); }
    };
  }
},

/* 8 */ {
  prompt: 'The point S is at ' + pt(SS) + '. What are the coordinates of its image after a quarter turn anticlockwise about the origin?',
  why: () => whyBox(pointPic(more(P8, { h: null }), [{ p: SS, c: 'k', t: 'S', arm: 'obj' }, { p: SQ, c: 'v', t: '(−5, 1)', dx: -4, dy: -10, arm: 'img' }], pl => pl.under(sqSvg(pl, O, SS, SQ))), 15, [
    'The arm to S goes 1 right and 5 up. A quarter turn anticlockwise swings it over the ' + yv + '-axis, so it goes 5 left and 1 up.',
    'The image is ' + pt(SQ) + '. The numbers 1 and 5 have swapped places, and the one that is now the ' + xv + '-coordinate has become negative.'
  ]),
  build: typedPoint({
    draw: stage => pointStage(stage, P8, [{ p: SS, c: 'k', t: 'S', arm: 'obj' }]),
    label: 'Its image is at', ans: SQ,
    fb: v => eq(v, [5, -1]) ? 'That is a quarter turn clockwise. Going anticlockwise from S, the arm swings over the ' + yv + '-axis to the left-hand side of the grid.'
      : eq(v, [5, 1]) ? 'The two numbers do swap places, but ' + pt([5, 1]) + ' is on the same side of the ' + yv + '-axis as S. A quarter turn anticlockwise carries S across the ' + yv + '-axis. Which number has to be negative?'
      : eq(v, [-1, 5]) || eq(v, [1, -5]) ? 'Changing one sign and leaving the numbers in place is a reflection in an axis. In a quarter turn the arm that went 1 across and 5 up goes 5 across and 1 up or down.'
      : eq(v, [-1, -5]) ? 'That is a half turn: straight through the origin. A quarter turn goes half as far round.'
      : eq(v, [-5, -1]) ? 'The numbers have swapped places, which is right, but two negative numbers put the image below the ' + xv + '-axis. Picture the arm after a quarter turn anticlockwise from S: is its end above the ' + xv + '-axis or below it?'
      : eq(v, [1, 5]) ? 'That is S itself. Its image is where S ends up after the turn.' : '',
    hint: 'Picture the arm from the origin to S: 1 across and 5 up. Turn it a quarter turn anticlockwise. Which side of the ' + yv + '-axis is its end on now, and how far across and how far up?',
    win: pt(SQ) + '. The arm that went 1 right and 5 up now goes 5 left and 1 up: the two numbers have swapped places and one has changed sign.',
    done: pl => { pl.under(armSvg(pl, O, SQ, 'img') + sqSvg(pl, O, SS, SQ)); pl.over(pl.circle(SQ, 'v', 6) + pl.lab(SQ, '(−5, 1)', '', -4, -10)); },
    recap: 'A quarter turn anticlockwise about the origin takes S ' + pt(SS) + ' to ' + pt(SQ) + '.'
  }),
  then: {
    prompt: 'Go back to S at ' + pt(SS) + '. What are the coordinates of its image after a half turn about the origin?',
    why: () => whyBox(pointPic(more(P8, { h: null }), [{ p: SS, c: 'k', t: 'S', arm: 'obj' }, { p: SH, c: 'v', t: '(−1, −5)', dx: -10, dy: 4, arm: 'img' }]), 15, [
      'A half turn sends S straight through the origin to the opposite side. The arm went 1 right and 5 up, so now it goes 1 left and 5 down.',
      'The image is ' + pt(SH) + ': both coordinates have changed sign, and each number has stayed in its own place.'
    ]),
    build: typedPoint({
      label: 'Its image is at', ans: SH,
      fb: v => eq(v, [5, -1]) ? 'That is a half turn of ' + pt(SQ) + ', the image from the first part. Start from S itself, at ' + pt(SS) + '.'
        : eq(v, [-5, 1]) ? 'That is the quarter turn again. A half turn goes twice as far round, until the arm points the opposite way.'
        : eq(v, [-1, 5]) || eq(v, [1, -5]) ? 'Only one sign has changed, which is a reflection in an axis. A half turn sends S straight through the origin, so it crosses both axes.'
        : eq(v, [-5, -1]) ? 'The numbers swap places in a quarter turn. In a half turn the arm points the opposite way: if it went 1 right and 5 up, where does it go now?'
        : eq(v, [1, 5]) ? 'That is S itself. A half turn takes it to the opposite side of the origin.' : '',
      hint: 'After a half turn the arm points the opposite way. It went 1 right and 5 up from the origin. Which way does it go now, and how far?',
      win: pt(SH) + '. A half turn sends S straight through the origin: both coordinates change sign, and the numbers stay in their places.',
      done: (pic, p1) => { const pl = p1.pic; pl.under(armSvg(pl, O, SH, 'img')); pl.over(pl.circle(SH, 'v', 6) + pl.lab(SH, '(−1, −5)', '', -10, 4)); }
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Half turn about the <b>origin</b>: both coordinates change sign. Quarter turn about the origin: the two numbers swap places and one of them changes sign.',
  sub: 'Which one changes sign depends on the direction, so check on the grid. S ' + pt(SS) + ' goes to ' + pt(SQ) + ' anticlockwise and to ' + pt([5, -1]) + ' clockwise.',
  show(stage) { stage.append(h('<div class="ro-br">' + pointPic(more(P8, { say: 'A coordinate grid with S at (1, 5) and three images: (−5, 1) after a quarter turn anticlockwise, (5, −1) after a quarter turn clockwise and (−1, −5) after a half turn. A dashed arm joins each one to the origin' }),
    [{ p: SS, c: 'k', t: 'S', arm: 'obj' }, { p: SQ, c: 'v', t: '(−5, 1)', dx: -4, dy: -10, arm: 'img' }, { p: [5, -1], c: 'v', t: '(5, −1)', dx: 4, dy: 20, arm: 'img' }, { p: SH, c: 'v', t: '(−1, −5)', dx: -10, dy: 4, arm: 'img' }]) + '</div>')); }
},

/* 10 */ {
  prompt: 'In each picture the yellow shape has been moved to the purple one. Is each move a translation, a reflection or a rotation?',
  why: () => whyBox(trio10(true), 24, [
    'In A the purple triangle is a mirror image: its point is still at the top, but left and right have swapped. That is a reflection in the ' + yv + '-axis.',
    'In B left and right have swapped and so have top and bottom, which one reflection in an axis cannot do: it is a half turn about the origin. In C the longer side ran across and now runs up and down: a quarter turn clockwise about the origin.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(trio10(false)));
    const pk = makePick(ctl, [
      { lab: 'Picture A', ans: 1, why: ['Look at picture A. A translation keeps a shape facing the same way. The yellow triangle has its upright side on the left. Which side is the upright side of the purple one on?', '',
        'Look at picture A. However you turn the yellow triangle, it will not fit on the purple one. Its point is still at the top, but left and right have swapped. Which move makes a mirror image?'] },
      { lab: 'Picture B', ans: 2, why: ['Look at picture B. A translation keeps a shape the same way up. Is the point of the purple triangle still at the top?',
        'Look at picture B. A reflection in an axis swaps left and right, or top and bottom, but not both. Here both have swapped. Which move does that?', ''] },
      { lab: 'Picture C', ans: 2, why: ['Look at picture C. The longer of the two sides at the right angle runs across in the yellow triangle. Which way does it run in the purple one? A slide cannot change that.',
        'Look at picture C. A reflection in an axis leaves a side that runs across still running across. Here the longer side at the right angle ran across, and now it runs up and down.', ''] }
    ], ['Translation', 'Reflection', 'Rotation'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'A is a reflection in the ' + yv + '-axis. B and C are rotations about the origin: B is a half turn and C is a quarter turn clockwise.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 11 */ {
  prompt: 'The yellow triangle is reflected in the ' + xv + '-axis, giving the dashed outline. The outline is reflected in the ' + yv + '-axis, giving the purple image. Which single transformation takes the yellow triangle straight to the purple one?',
  why: () => whyBox(shapePic({ plane: more(P11, { h: null }), obj: T11, ghost: T11M, img: T11I, centre: O, arm: 0 }), 15, [
    'Follow A ' + pt(T11[0]) + '. The first reflection changes the sign of its ' + yv + '-coordinate, giving ' + pt(T11M[0]) + '. The second changes the sign of its ' + xv + '-coordinate, giving A′ ' + pt(T11I[0]) + '.',
    'Changing both signs is what a half turn about the origin does: A, the origin and A′ are in one straight line. Two different routes give the same image.'
  ]),
  build: choice({
    draw: stage => makeShape(stage, { plane: P11, obj: T11, ghost: T11M, img: T11I }, null),
    items: ['A translation', 'A reflection in the ' + xv + '-axis', 'A half turn about the origin'], ans: 2, three: true,
    fb: ['A translation keeps a shape the same way up. C is at the top of the yellow triangle. Where is C′ on the purple one?',
      'A reflection in the ' + xv + '-axis gives the dashed outline, which is only the first step. Compare the coordinates of A and A′: has one sign changed, or both?'],
    win: 'A half turn about the origin. The first reflection changes the sign of ' + yv + ' and the second changes the sign of ' + xv + ', so both coordinates change sign.',
    done: sh => sh.pl.under(armSvg(sh.pl, O, T11[0], 'obj') + armSvg(sh.pl, O, T11I[0], 'img'))
  })
},

/* 12 */ {
  prompt: 'One quarter turn anticlockwise about the origin takes the yellow triangle to the purple one. What is the smallest number of quarter turns clockwise that ends in the same place?',
  why: () => whyBox(shapePic({ plane: more(P12, { h: null }), obj: T12, img: T12I, centre: O, arm: 0, sq: true }), 14, [
    'A full turn is 4 quarter turns and brings the triangle back to where it started.',
    'Going anticlockwise, the purple triangle is 1 quarter turn away. Going clockwise, it is the rest of the full turn away: ' + mx('4 − 1 = 3') + ' quarter turns.'
  ]),
  build(stage, ctl, ctx) {
    makeShape(stage, { plane: more(P12, { say: 'A coordinate grid with a yellow triangle A B C at the top right and its purple image at the top left. A dashed arm joins the origin to A and another joins it to A′' }), obj: T12, img: T12I, centre: O, arm: 0, sq: true }, null);
    const bl = makeBlanks(ctl, '{} <span>quarter turns clockwise</span>', ctx, ['Number of quarter turns clockwise']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 3) return true;
        bl.mark('bad');
        if (isNaN(v) || v < 1) return 'Type a whole number of quarter turns, 1 or more, using digits only.';
        if (v % 4 === 3) return 'That many does end in the same place, but it goes all the way round more than once. What is the smallest number?';
        if (v > 4) return 'That is more than a full turn. A full turn is 4 quarter turns, and it brings the triangle back to where it started. Going clockwise from the yellow triangle, count the quarter turns until you first reach the purple one.';
        if (v === 1) return 'One quarter turn clockwise goes the other way round and stops in a different place, below the ' + xv + '-axis. Keep turning clockwise: how many quarter turns until the triangle reaches the purple one?';
        if (v === 2) return 'Two quarter turns make a half turn, which puts the triangle straight across the origin from where it started. The purple triangle is not there.';
        return 'Four quarter turns make a full turn, which brings the triangle back on top of the yellow one. The purple triangle is somewhere else.';
      },
      win: () => '3. A full turn is 4 quarter turns, so the other way round takes ' + mx('4 − 1 = 3') + ' quarter turns.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([3]); },
      recap: () => '3 quarter turns clockwise end where 1 quarter turn anticlockwise does.'
    };
  },
  then: {
    prompt: 'Check it. Turn the triangle clockwise, a quarter turn at a time, until it lands on the dashed outline.',
    sub: 'The dashed outline is where one quarter turn anticlockwise ends.',
    why: () => whyBox(shapePic({ plane: more(P12, { h: null }), obj: T12, img: T12I, more: [rot(T12, -1), rot(T12, 2)], centre: O, arm: 0 }), 14, [
      'Clockwise, the triangle goes from the top right to the bottom right, then to the bottom left, then to the top left, where the outline is. That is 3 quarter turns.',
      'One more would bring it back to the start, because ' + mx('3 + 1 = 4') + ' quarter turns make a full turn. Different rotations can give the same image.'
    ]),
    build(stage, ctl, ctx) {
      stage.replaceChildren();
      const sh = makeShape(stage, { plane: more(P12, { say: 'A coordinate grid with a yellow triangle A B C at the top right and a dashed outline of it at the top left, a quarter turn anticlockwise away. A purple image starts on top of the yellow triangle and turns with the buttons' }), obj: T12, ghost: T12I, mode: 'turn', centre: O, arm: 0, ctl }, ctx);
      return {
        check() {
          const n = sh.turns();
          if (n === -3) return true;
          sh.mark('bad');
          if (((n % 4) + 4) % 4 !== 1) return 'The triangle is not on the dashed outline yet. Keep pressing Clockwise, and count the quarter turns as you go.';
          if (n > 0) return 'It is on the outline, but you turned it anticlockwise to get there. Press Start over, use only the Clockwise button and count your presses.';
          return 'It is on the outline, but it has been all the way round more than once. Press Start over and stop the first time it lands on the outline.';
        },
        win: () => 'Three quarter turns clockwise land on the outline, the same place as one quarter turn anticlockwise.',
        won() { sh.mark('good'); sh.lock(); },
        solve() { sh.setTurns(-3); }
      };
    }
  }
},

/* 13 */ {
  prompt: 'A shape is moved by a translation, a reflection or a rotation. Which of these are always the same for the shape and its image? Choose all that apply.',
  why: () => whyBox(shapePic({ plane: more(PTAP, { h: null }), obj: T5, img: T5I, centre: O }), 14, [
    'In this quarter turn, AB is 3 units long and so is A′B′. BC is 2 units long and so is B′C′. The right angle at B is still a right angle at B′.',
    'The area is ' + mx('3 × 2 ÷ 2 = 3') + ' square units for both triangles. What has changed is where the triangle is and which way it faces.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Its side lengths', 'Its position', 'Its angles', 'Which way it faces', 'Its area'], ctx, true);
    const right = [0, 2, 4];
    return {
      check() {
        const s = ch.sel();
        if (s.join() === right.join()) return true;
        s.filter(i => !right.includes(i)).forEach(i => ch.mark(i, 'bad'));
        if (s.includes(1)) return 'A shape that has been moved is in a new position: that is the thing all three moves change. Look for what stays the same.';
        if (s.includes(3)) return 'A translation keeps a shape facing the same way, but a reflection flips it and a rotation turns it. Choose only what all three keep.';
        if (s.includes(0) && s.includes(2)) return 'Both of those are right, and there is one more. If the side lengths and the angles do not change, can the space inside the shape change?';
        return 'What you chose is right, but there is more. Think of the triangle you rotated about the origin. Did its sides get longer or shorter? Did its corners get sharper or flatter?';
      },
      win: () => 'Side lengths, angles and area. These three moves change where a shape is or which way it faces, but never its size or its shape.',
      won() { right.forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set(right); }
    };
  }
},

/* 14 */ {
  prompt: 'This pinwheel is made from one triangle and its images. Which transformation takes blade 1 to blade 2?',
  why: () => whyBox(shapePic(pin(more(P14, { h: null })), blades), 13, [
    'Blade 1 runs 4 units along the ' + xv + '-axis from the centre, with its far corner 2 units above the axis. Blade 2 runs 4 units up the ' + yv + '-axis, with its far corner 2 units to the left: blade 1 turned a quarter turn anticlockwise about the centre.',
    'The same quarter turn takes blade 2 to the next blade, and so on. After four of them the pattern is back on blade 1, because 4 quarter turns make a full turn.'
  ]),
  build: choice({
    draw: stage => { const sh = makeShape(stage, pin(), null); sh.pl.over(blades(sh.pl)); return sh; },
    items: ['A quarter turn about the centre of the pinwheel', 'A reflection in the ' + xv + '-axis', 'A translation'], ans: 0, three: true,
    fb: [, 'Reflect blade 1 in the ' + xv + '-axis and it would hang below the axis on the right, where the pinwheel has no blade. Look at how blade 2 sits: has blade 1 been flipped, or turned?',
      'A translation would leave blade 2 pointing the same way as blade 1. Blade 1 points to the right. Which way does blade 2 point?'],
    win: 'A quarter turn about the centre. Each blade is the one before it, turned a quarter turn anticlockwise about the point where they all meet.'
  })
},

/* 15 */ {
  prompt: 'Three students talk about rotations. Agree or disagree with each one.',
  why: () => whyBox(shapePic({ plane: more(P6, { h: null }), obj: T6, img: T6I, centre: C6, clab: 'P', cdx: 10, cdy: 5, arm: 2, sq: true }), 12, [
    'Ava: a shape turns about the centre it is given. This triangle turned about P, and no part of it stayed where it was. Cam: two of its sides are 3 units and 2 units long, before the turn and after it.',
    'Ben: a half turn about the origin sends a point straight through the origin, so both coordinates change sign: ' + pt([3, -2]) + ' goes to ' + pt([-3, 2]) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“To rotate a shape about the origin, turn it about its own middle.”', agree: false,
        hint: 'Think of the triangle you turned about P. Did any part of it stay where it was?', why: 'The centre is the origin, so the whole shape swings round the origin to a new place.' },
      { who: who[1], say: '“After a half turn about the origin, ' + pt([3, -2]) + ' goes to ' + pt([-3, 2]) + '.”', agree: true,
        hint: 'A half turn sends a point straight through the origin to the other side. What does that do to each coordinate?', why: 'A half turn about the origin changes the sign of both coordinates.' },
      { who: who[2], say: '“A rotation changes the lengths of the sides.”', agree: false,
        hint: 'Think of the pinwheel. Was any blade bigger or smaller than blade 1?', why: 'A rotation turns a shape without stretching it: side lengths, angles and area stay the same.' }
    ], ctx);
    $('.claims', ctl).classList.add('ro-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. A rotation turns the whole shape about the centre it is given, and it keeps the size and the shape.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Turning about a point'], [4, 'Shapes'], [9, 'Putting transformations together']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A rotation turns a shape about a fixed point.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap ro-recap">' +
    '<li><span>A rotation needs a centre, an angle and a direction: clockwise or anticlockwise.</span></li>' +
    '<li><span>Every point stays the same distance from the centre.</span></li>' +
    '<li><span>Half turn about the origin: both coordinates change sign.</span></li>' +
    '<li><span>Translations, reflections and rotations all keep the size and the shape.</span></li></ul>'));
}
