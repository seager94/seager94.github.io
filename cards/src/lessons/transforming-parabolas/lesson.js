/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "y = (x − 3)^2 + 1" -> maths markup. x is blue, y is purple, any other letter (a, h, k) stays ink. ^2 becomes a raised 2.
// Plain text only: do not pass HTML in.
function mx(s) {
  return '<span class="m">' + String(s).replace(/[a-z]/g, c => '<i class="v' + (c === 'y' ? ' y' : c === 'x' ? '' : ' p') + '">' + c + '</i>').replace(/\^(\d)/g, '<sup>$1</sup>') + '</span>';
}
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const num = s => { s = String(s).trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
const NARROW = () => window.matchMedia('(max-width:34rem)').matches;
// The rule y = a(x − h)^2 + k written the way a textbook would: no 1 in front, x + 2 for h = −2, nothing added when k = 0.
function ruleS(a, hv, k) {
  const front = a === 1 ? '' : a === -1 ? '−' : nf(a);
  const core = hv === 0 ? 'x^2' : '(x ' + (hv > 0 ? '− ' + hv : '+ ' + (-hv)) + ')^2';
  return 'y = ' + front + core + (k === 0 ? '' : k > 0 ? ' + ' + k : ' − ' + (-k));
}
const rule = (a, hv, k) => mx(ruleS(a, hv, k));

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

// A rule with gaps. In tpl, each {s} is a sign button (tap to switch between + and −) and each {n} a whole-number box.
// vals() gives, in order, 1, −1 or 0 (not chosen) for a sign and the number (or NaN) for a box.
function makeRule(host, tpl, ctx, names) {
  let n = 0;
  const row = h('<div class="answer tp-rule">' + tpl.replace(/\{([sn])\}/g, (_, t) => t === 's'
    ? '<button type="button" class="tp-sg" data-i="' + (n++) + '">±</button>'
    : '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="2" data-i="' + (n++) + '">') + '</div>');
  const parts = [...row.querySelectorAll('[data-i]')];
  const isSign = p => p.tagName === 'BUTTON';
  const sign = parts.map(() => 0);
  const ready = () => parts.every((p, i) => isSign(p) ? sign[i] !== 0 : p.value.trim() !== '');
  const clear = () => parts.forEach(p => p.classList.remove('bad', 'good'));
  const paint = i => {
    parts[i].textContent = sign[i] > 0 ? '+' : sign[i] < 0 ? '−' : '±';
    parts[i].setAttribute('aria-label', names[i] + ': ' + (sign[i] > 0 ? 'plus' : sign[i] < 0 ? 'minus' : 'not chosen') + '. Press to change.');
  };
  parts.forEach((p, i) => {
    if (isSign(p)) { paint(i); p.onclick = () => { sign[i] = sign[i] > 0 ? -1 : 1; paint(i); clear(); ctx.touch(ready()); }; return; }
    p.setAttribute('aria-label', names[i]);
    p.addEventListener('input', () => { clear(); ctx.touch(ready()); });
    p.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  return {
    vals: () => parts.map((p, i) => isSign(p) ? sign[i] : (/^\d+$/.test(p.value.trim()) ? +p.value.trim() : NaN)),
    mark: (c, only) => parts.forEach((p, i) => { if (!only || only.includes(i)) p.classList.add(c); }),
    set(a) { a.forEach((v, i) => { if (isSign(parts[i])) { sign[i] = v; paint(i); } else parts[i].value = v; }); clear(); },
    lock: () => parts.forEach(p => { p.disabled = true; })
  };
}

// Slider for a number the student chooses (a or c in a rule). The letter stays ink: blue is kept for x.
function makeParam(host, name, min, max, value, onInput) {
  const row = h('<div class="slider"><label for="sl-' + name + '"><span class="m"><i class="v p">' + name + '</i> = <span class="val"></span></span></label>' +
    '<span class="end">' + nf(min) + '</span><input id="sl-' + name + '" type="range" min="' + min + '" max="' + max + '" step="1" value="' + value + '"><span class="end">' + max + '</span></div>');
  const inp = $('input', row), out = $('.val', row);
  const paint = () => { out.textContent = nf(+inp.value); inp.style.setProperty('--fill', ((inp.value - min) / (max - min) * 100) + '%'); };
  inp.addEventListener('input', () => { paint(); onInput(+inp.value); });
  paint();
  host.append(row);
  return { value: () => +inp.value, set(v) { inp.value = v; paint(); onInput(+v); }, lock() { inp.disabled = true; } };
}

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
// The parabola y = a(x − h)^2 + k.
const vpar = (pl, a, hv, k, cls) => parab(pl, a, -2 * a * hv, a * hv * hv + k, cls);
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
// A dashed line from p to q with a label beside its middle: how far a point has moved.
const shift = (pl, p, q, text, dx, dy, anchor) => '<path class="pp-gd" d="M' + pl.X(p[0]) + ' ' + pl.Y(p[1]) + 'L' + pl.X(q[0]) + ' ' + pl.Y(q[1]) + '"/>' +
  note(pl, (p[0] + q[0]) / 2 + (dx || 0), (p[1] + q[1]) / 2 + (dy == null ? 0.35 : dy), text, anchor || 'middle');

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

// Match each row to one of the lettered graphs. items: [{ html, want: index into groups, hint(pick) }]
function makeMatch(host, items, groups, ctx) {
  const pick = items.map(() => null);
  let locked = false;
  const list = h('<div class="tp-match"></div>');
  const rows = items.map((it, i) => {
    const row = h('<div class="tp-row"><span class="tp-rl">' + it.html + '</span><div class="yn" role="group" aria-label="Graph for rule ' + (i + 1) + '">' +
      groups.map(g => '<button type="button" aria-pressed="false" aria-label="Graph ' + g + '">' + g + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('.yn button')];
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    list.append(row);
    return { row, btns };
  });
  function paint(i) {
    rows[i].btns.forEach((b, k) => b.setAttribute('aria-pressed', pick[i] === k));
    rows[i].row.classList.remove('bad', 'good');
    const w = $('.tp-hint', rows[i].row); if (w) w.remove();
  }
  host.append(list);
  return {
    wrong: () => items.map((it, i) => pick[i] !== it.want ? i : -1).filter(i => i >= 0),
    hint(i) { paint(i); rows[i].row.classList.add('bad'); rows[i].row.append(h('<p class="tp-hint">' + items[i].hint(pick[i]) + '</p>')); },
    lock() { locked = true; rows.forEach((r, i) => { paint(i); r.row.classList.add('good'); r.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { items.forEach((it, i) => { pick[i] = it.want; paint(i); }); }
  };
}

/* ---------- cards ---------- */
const BOXES = '<span class="m">(</span>{}<span class="m">,</span>{}<span class="m">)</span>';
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const INTR = 'Type a whole number in each box, and use the ± buttons for the signs.';
const TAP = 'Tap each ± to choose + or −, then type the numbers.';
const X = mx('x'), Y = mx('y');
const SIDE = { x: [-6, 6], y: [-2, 6] };                                  // the grid for sideways moves
const SQUARE = { x: [-5, 5], y: [-5, 5] };
const tp = (p, o) => Object.assign({ p, c: 'ok', t: fmt(p), dx: 10, dy: -9 }, o);     // a labelled turning point
const ARCH = [-1, 2, 3];                                                  // card 1: a, h, k of the target arch

// Card 3's picture, also used by the bridge after it and the wrap-up: y = x^2 (purple) and y = (x − 3)^2.
const moved3 = () => stillPlane(Object.assign({ fixed: [{ p: [0, 0], c: 'v', t: '(0, 0)', dx: -10, dy: -9 }, tp([3, 0])] }, SIDE),
  pl => pl.under(vpar(pl, 1, 0, 0, 'v') + vpar(pl, 1, 3, 0) + shift(pl, [2, 4], [5, 4], '3 right')));
// Card 7's picture: y = x^2 (purple) and y = 2(x + 1)^2 − 3.
const narrow7 = () => stillPlane(Object.assign({ fixed: [tp([-1, -3], { dx: -10, dy: 5 }), { p: [0, -1], c: 'b', t: '(0, −1)', dx: 10, dy: 5 }] }, SQUARE),
  pl => pl.under(vpar(pl, 1, 0, 0, 'v') + vpar(pl, 2, -1, -3)));

// Card 11: four graphs and four rules.
const GRAPHS = [{ n: 'A', a: 1, h: -2, k: 3 }, { n: 'B', a: -1, h: 2, k: 3 }, { n: 'C', a: 1, h: 3, k: 2 }, { n: 'D', a: 1, h: 2, k: 3 }];
const MATCH = [[1, 2, 3, 3], [-1, 2, 3, 1], [1, -2, 3, 0], [1, 3, 2, 2]].map(r => ({
  a: r[0], h: r[1], k: r[2], want: r[3], html: rule(r[0], r[1], r[2]),
  hint(g) {
    const G = GRAPHS[g], at = pt([G.h, G.k]);
    if (G.a !== this.a) return G.a < 0 ? 'Graph ' + G.n + ' opens downwards. Is there a negative sign in front of the bracket in this rule?'
                                       : 'Graph ' + G.n + ' opens upwards. This rule has a negative sign in front of the bracket. What does that do to the parabola?';
    if (G.h === -this.h && G.k === this.k) return 'Graph ' + G.n + ' has its turning point at ' + mx('x = ' + nf(G.h)) + '. In this rule, which value of ' + X + ' makes the bracket equal 0?';
    if (G.h === this.k && G.k === this.h) return 'Graph ' + G.n + ' has its turning point at ' + at + '. In this rule, the number in the bracket goes with ' + X + ' and the number at the end goes with ' + Y + '.';
    return 'Graph ' + G.n + ' has its turning point at ' + at + '. Find this rule’s turning point: which ' + X + ' makes the bracket 0, and what is added at the end?';
  }
}));

// Feedback for a turning point typed in two boxes. T: the answer; br: the bracket as text, like 'x − 2'; end: the last term, like '+ 1'.
function tpFeedback(v, T, br, end) {
  const up = T[1] > 0;
  if (isNaN(v[0]) || isNaN(v[1])) return INT;
  if (eq(v, [-T[0], T[1]])) {
    const b = br.replace('x', nf(-T[0]));
    return 'Test ' + mx('x = ' + nf(-T[0])) + ': the bracket is ' + mx(b + ' = ' + nf(-2 * T[0])) + ', not 0, so that is not the lowest point. Which ' + X + ' makes ' + mx(br) + ' equal 0?';
  }
  if (eq(v, [T[0], -T[1]])) return 'The ' + X + '-coordinate is right. The ' + mx(end) + ' comes after the squaring. Does it move the parabola up or down?';
  if (eq(v, [-T[0], -T[1]])) return 'Both signs need another look. Which ' + X + ' makes ' + mx(br) + ' equal 0? And does ' + mx(end) + ' move the parabola up or down?';
  if (eq(v, [T[1], T[0]])) return 'Those are the right two numbers, in the other order. The number from the bracket goes with ' + X + ', which comes first.';
  if (eq(v, [T[0], 0])) return 'The ' + X + '-coordinate is right. At that ' + X + ' the bracket is 0. What does the ' + mx(end) + ' do to the height there?';
  if (eq(v, [0, T[1]])) return 'The ' + Y + '-coordinate is right. The bracket moves the parabola sideways: which ' + X + ' makes ' + mx(br) + ' equal 0?';
  if (v[0] === T[0]) return 'The ' + X + '-coordinate is right. At that ' + X + ' the bracket is 0, so only the ' + mx(end) + ' is left. Is the turning point ' + (up ? 'above' : 'below') + ' the ' + X + '-axis, and how far?';
  if (v[1] === T[1]) return 'The ' + Y + '-coordinate is right. For the ' + X + '-coordinate, find the value of ' + X + ' that makes ' + mx(br) + ' equal 0.';
  return 'The turning point is where the bracket equals 0. Which ' + X + ' makes ' + mx(br) + ' equal 0? Then work out ' + Y + ' there.';
}

const cards = [

/* 1 */ {
  prompt: 'Move the sliders until the blue parabola sits exactly on the purple arch.',
  sub: 'A thrown ball and the arch of a bridge both follow a parabola. The rule ' + mx('y = a(x − h)^2 + k') + ' can draw any of them.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [tp([2, 3])] }, SQUARE), pl => pl.under(vpar(pl, -1, 2, 3))), 12, [
    mx('h = 2') + ' slides the parabola 2 to the right and ' + mx('k = 3') + ' lifts it 3, so its turning point is at ' + pt([2, 3]) + '.',
    mx('a = −1') + ' flips it to open downwards. Together they make the rule ' + rule(-1, 2, 3) + '.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="tp-duo"></div>'), side = h('<div class="tp-side"></div>');
    stage.append(duo);
    const pl = makePlane(duo, Object.assign({ still: true, h: 'min(19rem,44vh)' }, SQUARE));
    pl.under(vpar(pl, ARCH[0], ARCH[1], ARCH[2], 'v'));
    const rd = h('<div class="readout" aria-live="polite"></div>');
    duo.append(side); side.append(rd);
    const v = [1, 0, 0];
    let ready = false;
    const show = () => {
      pl.live(vpar(pl, v[0], v[1], v[2]));
      rd.innerHTML = rule(v[0], v[1], v[2]);
      pl.svg.setAttribute('aria-label', 'A purple arch that opens downwards with its top at (2, 3), and the blue graph of ' + ruleS(v[0], v[1], v[2]).replace('^2', ' squared') + '.');
      if (ready) ctx.touch(true);
    };
    const sl = [['a', -2, 2], ['h', -4, 4], ['k', -4, 4]].map((s, i) => makeParam(side, s[0], s[1], s[2], v[i], x => { v[i] = x; show(); }));
    show();
    ready = true;
    return {
      check() {
        const a = v[0], hv = v[1], k = v[2];
        if (a === ARCH[0] && hv === ARCH[1] && k === ARCH[2]) return true;
        if (a === 0) return 'With ' + mx('a = 0') + ' the squared part is multiplied by 0, so the graph is a flat line. Try other values of ' + mx('a') + '.';
        if (a > 0) return 'Your parabola opens upwards, but the arch opens downwards. Which slider flips it over?';
        if (hv !== ARCH[1]) return 'The top of your parabola is at ' + pt([hv, k]) + '. The top of the arch is further ' + (hv < ARCH[1] ? 'right' : 'left') + '. Which slider moves the parabola sideways?';
        if (k !== ARCH[2]) return 'The top of your parabola is at ' + pt([hv, k]) + '. The top of the arch is ' + (k < ARCH[2] ? 'higher' : 'lower') + '. Which slider moves the parabola up and down?';
        return 'The top is in the right place, but your parabola is narrower than the arch. Which slider changes the width?';
      },
      win: () => 'It fits with ' + mx('a = −1') + ', ' + mx('h = 2') + ' and ' + mx('k = 3') + ': the rule is ' + rule(-1, 2, 3) + '. The top of the arch is at ' + pt([2, 3]) + '.',
      won() { sl.forEach(s => s.lock()); pl.fixed.push(tp([2, 3])); pl.redraw(); },
      solve() { sl.forEach((s, i) => s.set(ARCH[i])); }
    };
  }
},

/* 2 */ {
  prompt: 'The purple parabola is ' + mx('y = x^2') + '. The blue parabola is the same shape, moved. Complete the rule for the blue parabola.',
  sub: 'Tap ± to choose + or −, then type the number.',
  why: () => whyBox(stillPlane({ x: [-4, 4], y: [-5, 6], fixed: [{ p: [2, 4], c: 'v', t: '(2, 4)' }, { p: [2, 1], c: 'b', t: '(2, 1)', dx: 10, dy: 16 }, { p: [0, 0], c: 'v' }, tp([0, -3], { dy: 18 })] },
    pl => pl.under(vpar(pl, 1, 0, 0, 'v') + vpar(pl, 1, 0, -3))), 13, [
    'At ' + mx('x = 0') + ' the purple rule gives 0 and the blue rule gives ' + mx('0 − 3 = −3') + '. At ' + mx('x = 2') + ' purple gives 4 and blue gives ' + mx('4 − 3 = 1') + '.',
    'Every blue point is 3 below the purple one. A number added or taken away after squaring moves the parabola up or down.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, { x: [-4, 4], y: [-5, 6], still: true, h: 'min(17rem,39vh)', label: 'The parabola y = x squared in purple, and the same parabola in blue with its turning point at (0, −3).' });
    pl.under(vpar(pl, 1, 0, 0, 'v') + vpar(pl, 1, 0, -3));
    const ru = makeRule(ctl, mx('y = x^2') + '{s}{n}', ctx, ['Sign', 'Number']);
    return {
      check() {
        const v = ru.vals();
        if (isNaN(v[1])) { ru.mark('bad', [1]); return INTR; }
        if (v[0] === -1 && v[1] === 3) return true;
        if (v[1] === 0) { ru.mark('bad', [1]); return 'Adding or taking away 0 leaves the purple parabola where it is. How far apart are the two turning points?'; }
        if (v[0] === 1 && v[1] === 3) { ru.mark('bad', [0]); return 'Adding 3 makes every ' + Y + '-value 3 bigger, which lifts the parabola. Has the blue parabola moved up or down?'; }
        if (v[0] === -1) { ru.mark('bad', [1]); return 'The direction is right. Count the squares between the two turning points on the ' + Y + '-axis.'; }
        ru.mark('bad');
        return 'Compare the turning points. Purple is at ' + pt([0, 0]) + '. Is the blue one above or below it, and by how many squares?';
      },
      win: () => mx('y = x^2 − 3') + '. Every ' + Y + '-value is 3 less than for ' + mx('y = x^2') + ', so every point moves down 3. In ' + mx('y = x^2 + k') + ' this is ' + mx('k = −3') + '.',
      won() { ru.mark('good'); ru.lock(); pl.fixed.push(tp([0, -3], { dy: 18 })); pl.redraw(); },
      solve() { ru.set([-1, 3]); }
    };
  }
},

/* 3 */ {
  prompt: 'The purple parabola is ' + mx('y = x^2') + '. Predict: where will ' + mx('y = (x − 3)^2') + ' sit?',
  why: () => whyBox(workTable([X, mx('(x − 3)^2'), Y], [1, 2, 3, 4, 5].map(x => [x, mx('(' + nf(x - 3) + ')^2'), (x - 3) * (x - 3)]), 2), null, [
    'A square is never less than 0. Here ' + Y + ' is 0 at ' + mx('x = 3') + ', where the bracket is ' + mx('3 − 3 = 0') + '.',
    'So the lowest point is ' + pt([3, 0]) + ', not ' + pt([-3, 0]) + ': the parabola sits 3 to the right of ' + mx('y = x^2') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(15rem,34vh)', label: 'The parabola y = x squared, in purple.' }, SIDE));
    pl.under(vpar(pl, 1, 0, 0, 'v'));
    const ch = makeChoices(ctl, ['3 to the left', '3 to the right', '3 lower', '3 higher'], ctx);
    ch.node.classList.add('gq-four');
    const why = [
      'A minus sign often means left on a number line, but test it here. The lowest point is where the bracket equals 0, because a square is never less than 0. Which ' + X + ' makes ' + mx('x − 3') + ' equal 0?',
      '',
      '3 lower would be ' + mx('y = x^2 − 3') + ', with the 3 taken away after squaring. Here the 3 is inside the bracket, so it changes ' + X + ' before squaring. That moves the parabola sideways. Which way?',
      '3 higher would be ' + mx('y = x^2 + 3') + ', with the 3 added after squaring. Here the 3 is inside the bracket, so it changes ' + X + ' before squaring. That moves the parabola sideways. Which way?'
    ];
    return {
      pl,
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '3 to the right. The lowest point is where the bracket is 0, and ' + mx('x − 3 = 0') + ' when ' + mx('x = 3') + '. Next, test it.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); },
      recap: () => 'Prediction: ' + mx('y = (x − 3)^2') + ' is ' + mx('y = x^2') + ' moved 3 to the right.'
    };
  },
  then: {
    prompt: 'Now test it. Use the slider to make ' + mx('y = (x − 3)^2') + '.',
    sub: 'The rule under the graph shows what the slider has made.',
    why: () => whyBox(moved3(), 16, [
      'Every point of the purple parabola has moved 3 to the right: ' + pt([0, 0]) + ' to ' + pt([3, 0]) + ', and ' + pt([2, 4]) + ' to ' + pt([5, 4]) + '.',
      'Check ' + pt([5, 4]) + ': ' + mx('(5 − 3)^2 = 2^2 = 4') + '. Taking 3 away inside the bracket means ' + X + ' has to be 3 bigger to reach the same height.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const rd = h('<div class="readout" aria-live="polite"></div>');
      stage.append(rd);
      let ready = false;
      const show = hv => { pl.live(vpar(pl, 1, hv, 0)); rd.innerHTML = rule(1, hv, 0); pl.svg.setAttribute('aria-label', 'The parabola y = x squared in purple, and a blue parabola with its turning point at (' + hv + ', 0).'); if (ready) ctx.touch(true); };
      const sl = makeParam(ctl, 'h', -4, 4, 0, show);
      show(0);
      ready = true;
      return {
        check() {
          const hv = sl.value();
          if (hv === 3) return true;
          if (hv === -3) return 'The rule now reads ' + rule(1, -3, 0) + ', and that parabola sits 3 to the left. Keep going until the bracket reads ' + mx('x − 3') + '.';
          if (hv === 0) return 'The rule is still ' + mx('y = x^2') + '. Move the slider until the bracket reads ' + mx('x − 3') + '.';
          return 'The rule now reads ' + rule(1, hv, 0) + '. Move the slider until the bracket reads ' + mx('x − 3') + '.';
        },
        win: () => 'With ' + mx('h = 3') + ' the rule reads ' + mx('y = (x − 3)^2') + ', and the turning point lands on ' + pt([3, 0]) + ': 3 to the right of ' + mx('y = x^2') + '.',
        won() { sl.lock(); pl.fixed.push(tp([3, 0])); pl.redraw(); pl.under(shift(pl, [2, 4], [5, 4], '3 right')); },
        solve() { sl.set(3); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'In ' + mx('y = (x − h)^2 + k') + ', the bracket moves the parabola <b>right by ' + mx('h') + '</b> and the ' + mx('+ k') + ' moves it <b>up by ' + mx('k') + '</b>. So the <b>turning point is ' + mx('(h, k)') + '</b>.',
  sub: 'The bracket is 0 when ' + mx('x = h') + ', and 0 is the smallest a square can be. For ' + mx('y = (x − 3)^2') + ' that is at ' + mx('x = 3') + ', so its turning point is ' + pt([3, 0]) + '.',
  show(stage) { stage.append(h('<div class="br-pic">' + moved3() + '</div>')); }
},

/* 4 */ {
  prompt: 'Where is the turning point of ' + mx('y = (x + 2)^2') + '?',
  sub: 'The purple parabola is ' + mx('y = x^2') + '.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [0, 0], c: 'v' }, tp([-2, 0], { dx: -10 })] }, SIDE),
    pl => pl.under(vpar(pl, 1, 0, 0, 'v') + vpar(pl, 1, -2, 0) + shift(pl, [2, 4], [0, 4], '2 left'))), 16, [
    mx('x + 2 = 0') + ' when ' + mx('x = −2') + ', so the lowest point is ' + pt([-2, 0]) + '. Check: ' + mx('(−2 + 2)^2 = 0^2 = 0') + '.',
    'A plus in the bracket moves the parabola left and a minus moves it right. The turning point always goes to the ' + X + ' that makes the bracket 0.'
  ]),
  build(stage, ctl, ctx) {
    const T = [-2, 0];
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(15rem,34vh)', label: 'The parabola y = x squared, in purple.' }, SIDE));
    pl.under(vpar(pl, 1, 0, 0, 'v'));
    const bl = makeBlanks(ctl, '<span>The turning point is</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
    return {
      check() {
        const v = bl.vals();
        if (eq(v, T)) return true;
        bl.mark('bad');
        if (isNaN(v[0]) || isNaN(v[1])) return INT;
        if (eq(v, [2, 0])) return 'Test ' + mx('x = 2') + ': the bracket is ' + mx('2 + 2 = 4') + ', so ' + mx('y = 16') + '. That is not the lowest point. Which ' + X + ' makes ' + mx('x + 2') + ' equal 0?';
        if (eq(v, [0, 2])) return pt([0, 2]) + ' is the turning point of ' + mx('y = x^2 + 2') + ', where the 2 is added after squaring. Here the + 2 is inside the bracket, so the parabola moves sideways.';
        if (eq(v, [0, -2])) return pt([0, -2]) + ' is the turning point of ' + mx('y = x^2 − 2') + '. Here the 2 is added inside the bracket, before squaring, so the parabola moves sideways.';
        if (eq(v, [0, 0])) return pt([0, 0]) + ' is the turning point of ' + mx('y = x^2') + '. The + 2 in the bracket moves it. Which ' + X + ' makes the bracket equal 0?';
        if (v[0] === -2) return 'The ' + X + '-coordinate is right. At that ' + X + ' the bracket is 0. What is ' + mx('0^2') + '?';
        if (v[1] === 0) return 'The ' + Y + '-coordinate is right. For the ' + X + '-coordinate, find the value of ' + X + ' that makes ' + mx('x + 2') + ' equal 0.';
        return 'The lowest point is where the bracket equals 0. Which ' + X + ' makes ' + mx('x + 2') + ' equal 0? Then work out ' + Y + ' there.';
      },
      win: () => pt(T) + ': 2 to the left. ' + mx('x + 2 = 0') + ' when ' + mx('x = −2') + '. Writing ' + mx('x + 2') + ' as ' + mx('x − (−2)') + ' shows that ' + mx('h = −2') + '.',
      won() { bl.mark('good'); bl.lock(); pl.live(vpar(pl, 1, -2, 0)); pl.fixed.push(tp(T, { dx: -10 })); pl.redraw(); },
      solve() { bl.set(T); }
    };
  }
},

/* 5 */ {
  prompt: 'What is the turning point of ' + mx('y = (x − 2)^2 + 1') + '?',
  sub: 'No graph this time: read it from the rule.',
  why: () => whyBox(stillPlane({ x: [-3, 6], y: [-2, 6], fixed: [{ p: [0, 0], c: 'v' }, tp([2, 1], { dy: 18 })] },
    pl => pl.under(vpar(pl, 1, 0, 0, 'v') + vpar(pl, 1, 2, 1) + '<path class="pp-gd" d="M' + pl.X(0) + ' ' + pl.Y(0) + 'H' + pl.X(2) + 'V' + pl.Y(1) + '"/>' + note(pl, 1, -0.75, '2 right', 'middle') + note(pl, 2.25, 0.3, '1 up'))), 14, [
    'The bracket moves ' + mx('y = x^2') + ' (purple) 2 to the right, and the ' + mx('+ 1') + ' lifts it 1. So ' + pt([0, 0]) + ' goes to ' + pt([2, 1]) + '.',
    'Check: at ' + mx('x = 2') + ', ' + mx('y = (2 − 2)^2 + 1 = 0 + 1 = 1') + '. Any other ' + X + ' makes the square bigger than 0.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const T = [2, 1];
    const bl = makeBlanks(ctl, '<span>The turning point is</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
    return {
      check() {
        const v = bl.vals();
        if (eq(v, T)) return true;
        bl.mark('bad');
        return tpFeedback(v, T, 'x − 2', '+ 1');
      },
      win: () => pt(T) + '. The bracket is 0 at ' + mx('x = 2') + ', and there ' + mx('y = 0 + 1 = 1') + '. It is ' + mx('y = x^2') + ' moved 2 right and 1 up: ' + mx('h = 2') + ' and ' + mx('k = 1') + '.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set(T); }
    };
  }
},

/* 6 */ {
  prompt: 'Which graph is ' + mx('y = −x^2') + '?',
  sub: mx('−x^2') + ' means ' + mx('−(x × x)') + ': square first, then make the result negative.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [2, 4], c: 'v', t: '(2, 4)' }, { p: [2, -4], c: 'b', t: '(2, −4)', dy: 18 }] }, SQUARE),
    pl => pl.under(vpar(pl, 1, 0, 0, 'v') + vpar(pl, -1, 0, 0))), 12, [
    'At ' + mx('x = 2') + ', ' + mx('y = x^2') + ' gives 4 and ' + mx('y = −x^2') + ' gives ' + mx('−(2 × 2) = −4') + '. Every height keeps its size but changes sign.',
    'So each point of ' + mx('y = x^2') + ' (purple) flips to the other side of the ' + X + '-axis. The parabola opens downwards, and ' + pt([0, 0]) + ' is now its highest point.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const pic = (label, a, k) => stillPlane(Object.assign({ bare: true, xstep: 2, ystep: 2, label }, SQUARE), pl => pl.under(vpar(pl, a, 0, k)));
    const ch = makeChoices(ctl, [
      pic('A parabola that opens upwards from (0, 0).', 1, 0) + '<span>Opens upwards from ' + pt([0, 0]) + '</span>',
      pic('A parabola that opens downwards from (0, 0).', -1, 0) + '<span>Opens downwards from ' + pt([0, 0]) + '</span>',
      pic('A parabola that opens upwards from (0, −1).', 1, -1) + '<span>Opens upwards from ' + pt([0, -1]) + '</span>'
    ], ctx);
    ch.node.classList.add('gq-three', 'gq-pics');
    const why = [
      'That is ' + mx('y = x^2') + '. In ' + mx('−x^2') + ' the squaring comes first, then the negative. At ' + mx('x = 2') + ' it is ' + mx('−(2 × 2)') + '. Is that above or below the ' + X + '-axis?',
      '',
      'That is ' + mx('y = x^2 − 1') + ', moved down 1. In ' + mx('y = −x^2') + ' every height is made negative instead. Where does the point ' + pt([2, 4]) + ' go?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'It opens downwards. Every height changes sign, so ' + pt([2, 4]) + ' becomes ' + pt([2, -4]) + '. The turning point ' + pt([0, 0]) + ' is now the highest point.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 7 */ {
  prompt: 'What is the turning point of ' + mx('y = 2(x + 1)^2 − 3') + '?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [0, 0], c: 'v' }, tp([-1, -3], { dy: 18 })] }, SQUARE),
    pl => pl.under(vpar(pl, 1, 0, 0, 'v') + '<path class="pp-gd" d="M' + pl.X(0) + ' ' + pl.Y(0) + 'H' + pl.X(-1) + 'V' + pl.Y(-3) + '"/>' + note(pl, -1.3, 0.4, '1 left', 'end') + note(pl, -1.3, -1.6, '3 down', 'end'))), 12, [
    mx('x + 1 = 0') + ' when ' + mx('x = −1') + ', so the turning point is 1 to the left. The ' + mx('− 3') + ' moves it 3 down.',
    'At ' + mx('x = −1') + ': ' + mx('y = 2 × 0^2 − 3 = −3') + '. Doubling 0 still gives 0, so the 2 in front does not move the turning point.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const T = [-1, -3];
    let pl = null;
    const bl = makeBlanks(ctl, '<span>The turning point is</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
    return {
      plane: () => pl,
      check() {
        const v = bl.vals();
        if (eq(v, T)) return true;
        bl.mark('bad');
        if (Math.abs(v[0]) === 2 || Math.abs(v[1]) === 2) return 'The 2 in front multiplies the square. It changes the shape of the parabola, not where the turning point is. Use the bracket and the ' + mx('− 3') + '.';
        return tpFeedback(v, T, 'x + 1', '− 3');
      },
      win: () => pt(T) + '. The bracket is 0 at ' + mx('x = −1') + ', and there ' + mx('y = 2 × 0 − 3 = −3') + '. The 2 in front does not move the turning point.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        pl = makePlane(stage, Object.assign({ still: true, h: 'min(16rem,34vh)', label: 'The parabola y = x squared in purple, and the turning point of the new parabola.', fixed: [tp(T, { dx: -10, dy: 5 })] }, SQUARE));
        pl.under(vpar(pl, 1, 0, 0, 'v'));
      },
      solve() { bl.set(T); },
      recap: () => 'The turning point of ' + mx('y = 2(x + 1)^2 − 3') + ' is ' + pt(T) + '.'
    };
  },
  then: {
    prompt: 'How does ' + mx('y = 2(x + 1)^2 − 3') + ' compare with ' + mx('y = x^2') + ' (purple)?',
    why: () => whyBox(narrow7(), 12, [
      'One step across from its turning point, ' + mx('y = x^2') + ' rises ' + mx('1^2 = 1') + '. This parabola rises ' + mx('2 × 1^2 = 2') + ': from ' + pt([-1, -3]) + ' up to ' + pt([0, -1]) + '.',
      'Double the rise at every step makes it narrower. It opens upwards because ' + mx('a = 2') + ' is positive.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.plane();
      const ch = makeChoices(ctl, ['Opens upwards, wider', 'Opens upwards, narrower', 'Opens downwards, wider', 'Opens downwards, narrower'], ctx);
      const down = 'The number in front of the bracket is 2, which is positive. The ' + mx('− 3') + ' moves the parabola down; it does not flip it. Which sign in front flips a parabola?';
      const why = [
        'Upwards is right. Take one step across from the turning point: ' + mx('y = x^2') + ' rises 1. Here the square is multiplied by 2, so the rise is bigger. Does a faster rise make the parabola wider or narrower?',
        '', down, down
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => 'Upwards and narrower. ' + mx('a = 2') + ' is positive, so it opens upwards. Every rise from the turning point is doubled, so it climbs faster than ' + mx('y = x^2') + '.',
        won() { ch.mark(1, 'good'); ch.lock(); pl.live(vpar(pl, 2, -1, -3)); },
        solve() { ch.set([1]); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'In ' + mx('y = a(x − h)^2 + k') + ', the number ' + mx('a') + ' sets the <b>shape</b>. A negative ' + mx('a') + ' <b>opens the parabola downwards</b>, and a bigger size of ' + mx('a') + ' makes it <b>narrower</b>.',
  sub: mx('a') + ' does not move the turning point: it is still ' + mx('(h, k)') + '. For ' + mx('y = 2(x + 1)^2 − 3') + ' that is ' + pt([-1, -3]) + '.',
  show(stage) { stage.append(h('<div class="br-pic">' + narrow7() + '</div>')); }
},

/* 8 */ {
  prompt: 'A parabola has ' + mx('a = 1') + ' and its turning point at ' + pt([4, -2]) + '. Complete its rule.',
  sub: TAP,
  why: () => whyBox(stillPlane({ x: [-1, 8], y: [-4, 5], fixed: [tp([4, -2], { dy: 18 })] }, pl => pl.under(vpar(pl, 1, 4, -2))), 12, [
    mx('h = 4') + ' goes in the bracket as ' + mx('x − 4') + ', because ' + mx('x − 4') + ' is 0 when ' + mx('x = 4') + '.',
    mx('k = −2') + ' goes at the end as ' + mx('− 2') + '. With ' + mx('a = 1') + ' nothing is written in front: ' + rule(1, 4, -2) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ru = makeRule(ctl, mx('y = (x') + '{s}{n}' + mx(')^2') + '{s}{n}', ctx, ['Sign in the bracket', 'Number in the bracket', 'Sign at the end', 'Number at the end']);
    return {
      check() {
        const v = ru.vals();
        if (isNaN(v[1]) || isNaN(v[3])) { ru.mark('bad', [1, 3].filter(i => isNaN(v[i]))); return INTR; }
        const hv = -v[0] * v[1], k = v[2] * v[3];
        if (hv === 4 && k === -2) return true;
        ru.mark('bad', (hv === 4 ? [] : [0, 1]).concat(k === -2 ? [] : [2, 3]));
        if (v[1] === 2 && v[3] === 4) return 'The 4 and the 2 have swapped places. The number in the bracket sets the ' + X + '-coordinate of the turning point; the number at the end sets the ' + Y + '-coordinate.';
        if (hv === -4) return 'Your bracket is ' + mx('x + 4') + ', which is 0 when ' + mx('x = −4') + '. That puts the turning point 4 to the left of the ' + Y + '-axis. This one is 4 to the right.';
        if (hv === 4 && k === 2) return 'The bracket is right. Adding 2 lifts the turning point above the ' + X + '-axis, but ' + pt([4, -2]) + ' is below it.';
        if (hv === 4) return 'The bracket is right. The number at the end is the ' + Y + '-coordinate of the turning point.';
        if (k === -2) return 'The end is right. The bracket has to equal 0 at the ' + X + '-coordinate of the turning point. Check its number.';
        return 'Find the turning point of your rule: which ' + X + ' makes your bracket 0, and what is left then? It has to come out as ' + pt([4, -2]) + '.';
      },
      win: () => rule(1, 4, -2) + '. The bracket ' + mx('x − 4') + ' is 0 at ' + mx('x = 4') + ', and there ' + mx('y = 0 − 2 = −2') + '.',
      won() { ru.mark('good'); ru.lock(); },
      solve() { ru.set([-1, 4, -1, 2]); }
    };
  }
},

/* 9 */ {
  prompt: 'This parabola has ' + mx('a = 1') + '. Write its rule.',
  sub: TAP,
  why: () => whyBox(stillPlane({ x: [-6, 2], y: [-1, 7], fixed: [tp([-3, 2], { dy: 18 })] }, pl => pl.under(vpar(pl, 1, -3, 2))), 12, [
    'The turning point is ' + pt([-3, 2]) + ', so ' + mx('h = −3') + ' and ' + mx('k = 2') + '. The bracket ' + mx('x − (−3)') + ' is written ' + mx('x + 3') + '.',
    'Check: at ' + mx('x = −3') + ', ' + mx('y = (−3 + 3)^2 + 2 = 0 + 2 = 2') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, { x: [-6, 2], y: [-1, 7], still: true, h: 'min(16rem,36vh)', label: 'A parabola that opens upwards with its turning point at (−3, 2).' });
    pl.under(vpar(pl, 1, -3, 2));
    const ru = makeRule(ctl, mx('y = (x') + '{s}{n}' + mx(')^2') + '{s}{n}', ctx, ['Sign in the bracket', 'Number in the bracket', 'Sign at the end', 'Number at the end']);
    return {
      check() {
        const v = ru.vals();
        if (isNaN(v[1]) || isNaN(v[3])) { ru.mark('bad', [1, 3].filter(i => isNaN(v[i]))); return INTR; }
        const hv = -v[0] * v[1], k = v[2] * v[3];
        if (hv === -3 && k === 2) return true;
        ru.mark('bad', (hv === -3 ? [] : [0, 1]).concat(k === 2 ? [] : [2, 3]));
        if (v[1] === 2 && v[3] === 3) return 'The 3 and the 2 have swapped places. The number in the bracket sets how far across the turning point is; the number at the end sets how far up.';
        if (hv === 3) return 'Your bracket is ' + mx('x − 3') + ', which is 0 when ' + mx('x = 3') + '. That puts the turning point to the right of the ' + Y + '-axis. Which side is this one on?';
        if (hv === -3 && k === -2) return 'The bracket is right. Taking away 2 puts the turning point below the ' + X + '-axis. Where is it on the graph?';
        if (hv === -3) return 'The bracket is right. Read the height of the turning point from the ' + Y + '-axis.';
        if (k === 2) return 'The end is right. Read the ' + X + '-coordinate of the turning point: the bracket has to equal 0 there.';
        return 'Read the turning point from the graph first. Then build the bracket so that it is 0 at that ' + X + '-coordinate, and put the ' + Y + '-coordinate at the end.';
      },
      win: () => rule(1, -3, 2) + '. The turning point is ' + pt([-3, 2]) + '. The bracket ' + mx('x + 3') + ' is 0 at ' + mx('x = −3') + ', and the ' + mx('+ 2') + ' lifts it 2.',
      won() { ru.mark('good'); ru.lock(); pl.fixed.push(tp([-3, 2], { dy: 18 })); pl.redraw(); },
      solve() { ru.set([1, 3, 1, 2]); }
    };
  }
},

/* 10 */ {
  prompt: 'Match each rule to its graph.',
  why: () => whyBox(workTable(['Rule', 'Turning point', 'Graph'], MATCH.map(r => [r.html, pt([r.h, r.k]), GRAPHS[r.want].n]), 2), null, [
    'For each rule, find the ' + X + ' that makes the bracket 0, then read the number at the end. That gives the turning point ' + mx('(h, k)') + '.',
    'Graphs B and D share the turning point ' + pt([2, 3]) + '. The negative sign in front of the bracket tells them apart: it opens B downwards.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="tp-pics">' + GRAPHS.map(g => '<div class="tp-pic"><span class="av" aria-hidden="true">' + g.n + '</span>' +
      stillPlane({ x: [-4, 5], y: [-2, 6], ux: 20, bare: true, nonum: true, label: 'Graph ' + g.n + ': opens ' + (g.a > 0 ? 'upwards' : 'downwards') + '.', fixed: [{ p: [g.h, g.k], c: '' }] },
        pl => { pl.under(vpar(pl, g.a, g.h, g.k)); pl.over('<text class="pp-lb" text-anchor="middle" x="' + pl.X(g.h) + '" y="' + (pl.Y(g.k) + (g.a > 0 ? 22 : -11)) + '">' + fmt([g.h, g.k]) + '</text>'); }) + '</div>').join('') + '</div>'));
    const ma = makeMatch(ctl, MATCH, GRAPHS.map(g => g.n), ctx);
    return {
      check() {
        const wrong = ma.wrong();
        if (!wrong.length) return true;
        wrong.forEach(i => ma.hint(i));
        return wrong.length === 1 ? 'One rule is on the wrong graph. The note under it gives a hint.' : plural(wrong.length, 'rule') + ' are on the wrong graph. The notes under them give hints.';
      },
      win: () => 'All four match. The bracket and the end give the turning point ' + mx('(h, k)') + ', and a negative sign in front opens the parabola downwards.',
      won() { ma.lock(); },
      solve() { ma.solve(); }
    };
  }
},

/* 11 */ {
  prompt: 'What is the turning point of ' + mx('y = (x − 1)^2 − 4') + '?',
  why: () => whyBox(stillPlane({ x: [-3, 5], y: [-5, 5], fixed: [{ p: [0, 0], c: 'v' }, tp([1, -4], { dy: 18 })] },
    pl => pl.under(vpar(pl, 1, 0, 0, 'v') + '<path class="pp-gd" d="M' + pl.X(0) + ' ' + pl.Y(0) + 'H' + pl.X(1) + 'V' + pl.Y(-4) + '"/>' + note(pl, 1.3, 0.4, '1 right') + note(pl, 1.3, -2.1, '4 down'))), 11, [
    mx('x − 1 = 0') + ' when ' + mx('x = 1') + ', so the turning point is 1 to the right of the one for ' + mx('y = x^2') + ' (purple). The ' + mx('− 4') + ' moves it 4 down.',
    'Check: at ' + mx('x = 1') + ', ' + mx('y = (1 − 1)^2 − 4 = 0 − 4 = −4') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const T = [1, -4];
    let pl = null;
    const bl = makeBlanks(ctl, '<span>The turning point is</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
    return {
      plane: () => pl,
      check() {
        const v = bl.vals();
        if (eq(v, T)) return true;
        bl.mark('bad');
        return tpFeedback(v, T, 'x − 1', '− 4');
      },
      win: () => pt(T) + '. The bracket is 0 at ' + mx('x = 1') + ', and there ' + mx('y = 0 − 4 = −4') + '.',
      won() {
        bl.mark('good'); bl.lock();
        stage.hidden = false;
        pl = makePlane(stage, { x: [-3, 5], y: [-5, 5], still: true, h: 'min(15rem,33vh)', label: 'A grid with the turning point marked.', fixed: [tp(T, { dy: 18 })] });
      },
      solve() { bl.set(T); },
      recap: () => 'The turning point of ' + mx('y = (x − 1)^2 − 4') + ' is ' + pt(T) + '.'
    };
  },
  then: {
    prompt: 'Where does ' + mx('y = (x − 1)^2 − 4') + ' cross the ' + Y + '-axis?',
    sub: 'Think about what ' + X + ' is at every point on the ' + Y + '-axis.',
    why: () => whyBox(stillPlane({ x: [-3, 5], y: [-5, 5], fixed: [tp([1, -4], { dy: 18 }), { p: [0, -3], c: 'b', t: '(0, −3)', dx: -10, dy: 5 }] }, pl => pl.under(vpar(pl, 1, 1, -4))), 11, [
      'Every point on the ' + Y + '-axis has ' + mx('x = 0') + '. The bracket is ' + mx('0 − 1 = −1') + ', and ' + mx('(−1)^2') + ' is ' + mx('−1 × −1 = 1') + '.',
      'So ' + mx('y = 1 − 4 = −3') + '. The ' + Y + '-axis is one step across from the turning point, so the crossing is ' + mx('1^2 = 1') + ' above it.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.plane();
      const bl = makeBlanks(ctl, '<span>It crosses the ' + Y + '-axis at</span> ' + mx('y =') + ' {}', ctx, ['y-intercept']);
      return {
        check(attempt) {
          const v = bl.vals()[0];
          if (v === -3) return true;
          bl.mark('bad');
          if (isNaN(v)) return 'Type a whole number. Start a negative number with a minus sign.';
          if (v === -4) return '−4 is the height of the turning point, where ' + mx('x = 1') + '. On the ' + Y + '-axis ' + X + ' has a different value. Put that value into the rule.';
          if (v === -5) return 'Check the square. At ' + mx('x = 0') + ' the bracket is ' + mx('0 − 1 = −1') + ', and ' + mx('(−1)^2') + ' means ' + mx('−1 × −1') + '. What sign does that have?';
          if (v === 3) return 'The size is right, but check the sign. After squaring the bracket you take away 4 from a smaller number.';
          if (v === 5) return 'Squaring the bracket gives 1. The rule then takes away 4; it does not add it.';
          if (v === 0) return pt([0, 0]) + ' is where ' + mx('y = x^2') + ' crosses. Put ' + mx('x = 0') + ' into this rule, starting with the bracket: ' + mx('0 − 1') + '.';
          if (v === -1) return 'At ' + mx('x = 0') + ' the bracket is ' + mx('0 − 1 = −1') + '. That is not the answer yet: square it, then take away 4.';
          return attempt < 2 ? 'Every point on the ' + Y + '-axis has the same ' + X + '-coordinate. Put that value into the rule.'
                             : 'On the ' + Y + '-axis ' + mx('x = 0') + ', so the bracket is ' + mx('0 − 1 = −1') + '. Square it, then take away 4.';
        },
        win: () => mx('y = −3') + '. At ' + mx('x = 0') + ': ' + mx('y = (0 − 1)^2 − 4 = 1 − 4 = −3') + '. The parabola crosses the ' + Y + '-axis at ' + pt([0, -3]) + ', which is not its turning point.',
        won() { bl.mark('good'); bl.lock(); pl.live(vpar(pl, 1, 1, -4)); pl.fixed.push({ p: [0, -3], c: 'b', t: '(0, −3)', dx: -10, dy: 5 }); pl.redraw(); },
        solve() { bl.set([-3]); }
      };
    }
  }
},

/* 12 */ {
  prompt: 'Three students explain parabolas. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(moved3(), 15, [
    mx('x − 3') + ' is 0 when ' + mx('x = 3') + ', so ' + mx('y = (x − 3)^2') + ' has its turning point at ' + pt([3, 0]) + ': 3 to the right of ' + mx('y = x^2') + ' (purple), not 3 to the left.',
    'In ' + mx('y = a(x − h)^2 + k') + ' the turning point is ' + mx('(h, k)') + '. Only the sign of ' + mx('a') + ' decides whether the parabola opens upwards or downwards.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Mia', say: '“' + mx('y = (x − 3)^2') + ' is ' + mx('y = x^2') + ' moved 3 to the left, because of the minus sign.”', agree: false,
        hint: 'Find the lowest point of ' + mx('y = (x − 3)^2') + '. Which ' + X + ' makes the bracket equal 0?',
        why: mx('x − 3') + ' is 0 when ' + mx('x = 3') + ', so the turning point is ' + pt([3, 0]) + ': 3 to the right. A minus in the bracket moves the parabola right.' },
      { who: 'Jack', say: '“The turning point of ' + mx('y = (x + 1)^2 − 5') + ' is ' + pt([-1, -5]) + '.”', agree: true,
        hint: 'Which ' + X + ' makes ' + mx('x + 1') + ' equal 0? What is ' + Y + ' there?',
        why: mx('x + 1') + ' is 0 when ' + mx('x = −1') + ', and there ' + mx('y = 0 − 5 = −5') + '.' },
      { who: 'Priya', say: '“In ' + mx('y = (x − 2)^2 − 3') + ', the ' + mx('− 3') + ' makes the parabola open downwards.”', agree: false,
        hint: 'The 3 is taken away after squaring. What does that do to every point? Which number in a rule decides the way a parabola opens?',
        why: 'The ' + mx('− 3') + ' moves the parabola down 3. Only a negative number in front of the bracket flips it, and here ' + mx('a = 1') + '.' }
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
      win: () => 'Jack is right. Mia has the direction backwards: the bracket is 0 at ' + mx('x = 3') + ', so the move is to the right. Priya mixed up ' + mx('k') + ', which moves the parabola, with ' + mx('a') + ', which flips it.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Fit the arch'], [1, 'Up, down and sideways'], [4, 'The turning point'], [6, 'What a does'], [9, 'Rules and graphs'], [13, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.innerHTML = 'You can read a parabola straight from ' + mx('y = a(x − h)^2 + k') + '.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const svg = body => '<svg viewBox="0 0 60 50" aria-hidden="true"><path d="M4 30H56M22 4V48" fill="none" stroke="#1C1E21" stroke-width="1.5"/>' + body + '</svg>';
  const upDown = svg('<path class="gq-cv v" d="M10 6Q22 54 34 6"/><path class="gq-cv" d="M10 20Q22 68 34 20"/>');
  const right = svg('<path class="gq-cv v" d="M10 6Q22 54 34 6"/><path class="gq-cv" d="M28 6Q40 54 52 6"/>');
  const flip = svg('<path class="gq-cv" d="M14 4Q22 56 30 4"/><path class="gq-cv v" d="M6 48Q22 12 38 48"/>');
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + upDown + '</span><span>The number added at the end, ' + mx('k') + ', moves the parabola up or down: ' + mx('y = x^2 − 3') + ' is ' + mx('y = x^2') + ' moved down 3.</span></li>' +
    '<li><span class="art">' + right + '</span><span>The bracket moves it sideways, to the ' + X + ' that makes the bracket 0. So ' + mx('y = (x − 3)^2') + ' is 3 to the <b>right</b>, and ' + mx('y = (x + 2)^2') + ' is 2 to the left.</span></li>' +
    '<li><span class="art">' + mx('(h, k)') + '</span><span>The turning point of ' + mx('y = a(x − h)^2 + k') + ' is ' + mx('(h, k)') + '. For ' + mx('y = (x − 1)^2 − 4') + ' it is ' + pt([1, -4]) + '.</span></li>' +
    '<li><span class="art">' + flip + '</span><span>' + mx('a') + ' sets the shape, not the position. A negative ' + mx('a') + ' opens the parabola downwards, and a bigger size of ' + mx('a') + ' makes it narrower.</span></li></ul>'));
}
