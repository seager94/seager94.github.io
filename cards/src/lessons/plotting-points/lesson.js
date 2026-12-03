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
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = nf(v); }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

// Table of values, one row per input. Cell values are HTML; '?' marks the cell being asked about.
function makeTable(host, heads, rows) {
  const t = h('<table class="tov"><thead><tr>' + heads.map(x => '<th>' + x + '</th>').join('') + '</tr></thead><tbody></tbody></table>');
  const body = $('tbody', t);
  const cell = v => v === '?' ? '<td class="ask">?</td>' : '<td>' + (v == null ? '' : v) + '</td>';
  const trs = rows.map(r => { const tr = h('<tr>' + r.map(cell).join('') + '</tr>'); body.append(tr); return tr; });
  host.append(t);
  return { node: t, set(i, j, v, cls) { const c = trs[i].children[j]; c.className = 'pop' + (cls ? ' ' + cls : ''); c.textContent = v; } };
}
// The same table laid across the page.
const rowTable = (xs, ys) => '<table class="tov across"><tr><th>Input</th>' + xs.map(v => '<td>' + v + '</td>').join('') +
  '</tr><tr><th>Output</th>' + ys.map(v => '<td>' + nf(v) + '</td>').join('') + '</tr></table>';

// The Cartesian plane, in any or all of the four quadrants. Points snap to gridline crossings.
// Tap a crossing to place a point, drag a point to move it, tap a point to take it off (when there is more than one).
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
// The student's coordinates are never printed while they work: reading them off would give the answer away.
// o: { x: [min, max], y: [min, max], ux, uy (drawing units per step), xstep, ystep (label every n),
//      fixed: [{ p, c: point class, t: label }], max: most points, names: ['A', 'B'] (one named point per slot),
//      h: CSS height when the card needs a smaller picture,
//      start: points already in the student's slots, still: true (a picture only), bare: true (no axis letters),
//      plain: true (axis letters in ink, for pictures where blue and purple mean two graphs) }
function makePlane(host, o, onChange) {
  const x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
  const ux = o.ux || Math.max(20, Math.min(44, Math.round(290 / Math.max(x1 - x0, y1 - y0)))), uy = o.uy || ux;
  const L = 24, T = 22, R = 24, B = 20, W = (x1 - x0) * ux, H = (y1 - y0) * uy;
  const X = v => L + (v - x0) * ux, Y = v => T + (y1 - v) * uy;
  const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);       // where the axes sit
  const xs = o.xstep || 1, ys = o.ystep || 1;
  const names = o.names || null, max = names ? names.length : (o.max || 1);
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
  if (!o.bare) bg += '<text class="pp-v pp-vx" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">x</text><text class="pp-v pp-vy" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">y</text>';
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
    const n = placed().length, f = pts.findIndex(p => !p);
    if (names) return f >= 0 ? 'Tap a crossing to place ' + names[f] : 'Drag a point to move it, or tap it to take it off';
    if (!n) return 'Tap a crossing to place ' + (max === 1 ? 'the point' : 'a point');
    if (max === 1) return 'Drag the point, or tap another crossing, to move it';
    return n + ' of ' + max + ' placed' + (n === max ? '. Drag a point to move it, or tap it to take it off' : '');
  }
  function draw() {
    layer.innerHTML = fixed.map(f => circle(f.p, f.c == null ? 'fx' : f.c, 6) + (f.t ? lab(f.p, f.t, '', f.dx, f.dy) : '')).join('') +
      pts.map((p, i) => p ? circle(p, o.cls || '', 7) + (names ? lab(p, names[i], 'nm') : '') : '').join('') +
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
    svg, X, Y, fixed, lab, circle,
    pts: () => pts.map(p => p ? p.slice() : null),
    placed: () => placed().map(p => p.slice()),
    set(a) { pts = Array(max).fill(null); a.forEach((p, i) => { pts[i] = p.slice(); }); msg = ''; draw(); },
    lock() { locked = true; cur = null; svg.classList.add('locked'); read.textContent = ''; draw(); },
    say(html) { read.innerHTML = html; },
    redraw: draw,
    under(s) { underG.insertAdjacentHTML('beforeend', s); },
    over(s) { overG.insertAdjacentHTML('beforeend', s); }
  };
}
// Drawing helpers for a plane pl.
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
const seg = (pl, a, b, cls) => '<line class="pp-ln' + (cls ? ' ' + cls : '') + '" x1="' + pl.X(a[0]) + '" y1="' + pl.Y(a[1]) + '" x2="' + pl.X(b[0]) + '" y2="' + pl.Y(b[1]) + '"/>';
const poly = (pl, ps, cls) => '<polyline class="pp-ln' + (cls ? ' ' + cls : '') + '" points="' + ps.map(p => pl.X(p[0]) + ',' + pl.Y(p[1])).join(' ') + '"/>';
// A still picture of a plane. draw(pl) may add to it with pl.under() and pl.over().
function stillPlane(o, draw) {
  const d = document.createElement('div');
  const pl = makePlane(d, Object.assign({ still: true }, o));
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}
// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// Feedback for a point p plotted where t was wanted. who: 'A', or '' for "Your point". Never names the answer.
function diag(who, p, t) {
  const me = who ? who : 'Your point', sx = p[0] < 0 ? ' left' : ' across', sy = p[1] < 0 ? ' down' : ' up';
  const where = me + ' is ' + Math.abs(p[0]) + sx + ' and ' + Math.abs(p[1]) + sy + '.';
  if (p[0] === t[1] && p[1] === t[0]) return where + ' That is the two numbers in the other order. In ' + pt(t) + ', which number says how far to go across?';
  if (p[0] === -t[0] && p[1] === -t[1] && t[0] && t[1]) return where + ' Check both signs: a negative first number goes left of the vertical axis, and a negative second number goes below the horizontal axis.';
  if (p[0] === -t[0] && p[1] === t[1]) return me + ' is the right distance from each axis, but on the wrong side of the vertical axis. Look at the sign of the first number in ' + pt(t) + '.';
  if (p[1] === -t[1] && p[0] === t[0]) return me + ' is the right distance from each axis, but on the wrong side of the horizontal axis. Look at the sign of the second number in ' + pt(t) + '.';
  if (Math.abs(p[0]) === Math.abs(t[1]) && Math.abs(p[1]) === Math.abs(t[0])) return where + ' The first number in ' + pt(t) + ' is the one that goes across (or left). Then check each sign.';
  if (Math.abs(t[0]) - Math.abs(p[0]) === 1 && Math.abs(t[1]) - Math.abs(p[1]) === 1) return where + ' Both counts are one short. The axis you start on is 0, so the first gridline you reach is 1.';
  if (p[0] === t[0]) return me + ' is the right distance ' + (t[0] < 0 ? 'to the left' : 'across') + '. Now count the gridlines ' + (t[1] < 0 ? 'down' : 'up') + ' again, starting from 0 on the axis.';
  if (p[1] === t[1]) return me + ' is at the right height. Now check the first number in ' + pt(t) + (t[0] < 0 ? ': how far is that, and on which side of the vertical axis?' : ': count the gridlines across again, starting from 0 on the axis.');
  return where + ' Start at the origin. The first number in ' + pt(t) + ' says how far across, the second how far up or down.';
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
const MAP = { x: [0, 6], y: [0, 5], bare: true };              // the first grid: a map, before the axes have names
const FULL = { x: [-6, 6], y: [-6, 6] };                        // all four quadrants
const HEADS = ['Input ' + mx('x'), 'Output ' + mx('y')];
const IN = [0, 1, 2, 3, 4];
const ADD2 = x => x + 2, DBL = x => 2 * x, DBLM1 = x => 2 * x - 1, SQ = x => x * x;
const pairs = f => IN.map(x => [x, f(x)]);
const P_ADD = pairs(ADD2), P_DBL = pairs(DBL), P_M1 = pairs(DBLM1), P_SQ = pairs(SQ);
const key = p => p[0] + ',' + p[1];
const BOXES = '<span class="m">(</span>{}<span class="m">,</span>{}<span class="m">)</span>';
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const QUADS = [[3.5, 4.8, '1st quadrant'], [-3.5, 4.8, '2nd quadrant'], [-3.5, -5.2, '3rd quadrant'], [3.5, -5.2, '4th quadrant']];
const quadText = pl => QUADS.map(q => '<text class="pp-q" x="' + pl.X(q[0]) + '" y="' + pl.Y(q[1]) + '" text-anchor="middle">' + q[2] + '</text>').join('');

const cards = [

/* 1 */ {
  prompt: 'A delivery drone waits at the corner marked 0. Send it to ' + pt([3, 2]) + ': across 3, then up 2.',
  sub: '“Near the park” is no use to a drone. Two numbers pin down one exact spot. Drag the point, or tap where it should go.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [3, 2], c: '', t: '(3, 2)' }] }, MAP), pl => pl.under(route(pl, [3, 2], true))), 15, [
    'Start at 0. Count 3 gridlines across, then 2 gridlines up. Each gridline you reach is 1 more.',
    'The drone stops where the line for 3 across meets the line for 2 up. That crossing is ' + pt([3, 2]) + '.'
  ]),
  build(stage, ctl, ctx) {
    const T = [3, 2];
    const pl = makePlane(stage, Object.assign({ start: [[0, 0]] }, MAP), (n, pts) => ctx.touch(!eq(pts[0], [0, 0])));
    return {
      check() {
        const p = pl.pts()[0];
        if (eq(p, T)) return true;
        if (eq(p, [3, 0])) return 'The drone has gone 3 across. It still has to go up.';
        if (eq(p, [0, 2])) return 'The drone has only gone up. Go across first, then up.';
        if (eq(p, [0, 3])) return 'The drone went 3 up. The first number, 3, is how far to go across.';
        if (eq(p, [4, 3])) return 'Your point is 4 across and 3 up, one too many each way. The line you start on is 0, so the first gridline you reach is 1.';
        return diag('', p, T);
      },
      win: () => 'The drone is at ' + pt(T) + ': 3 across, then 2 up. The numbers count gridlines, so the spot is where two gridlines cross.',
      won() { pl.lock(); pl.under(route(pl, T, true)); pl.over(pl.lab(T, '(3, 2)')); },
      solve() { pl.set([T]); }
    };
  }
},

/* 2 */ {
  prompt: 'Plot A at ' + pt([2, 3]) + ' and B at ' + pt([3, 2]) + '.',
  sub: 'Tap a crossing to place A, then another to place B. Drag a point to move it.',
  why: () => whyBox(stillPlane({ x: [0, 5], y: [0, 5], bare: true, fixed: [{ p: [2, 3], c: '', t: 'A (2, 3)' }, { p: [3, 2], c: '', t: 'B (3, 2)' }] },
    pl => pl.under(route(pl, [2, 3]) + route(pl, [3, 2]))), 14, [
    'A is ' + pt([2, 3]) + ': 2 across, then 3 up. B is ' + pt([3, 2]) + ': 3 across, then 2 up.',
    'Both use a 2 and a 3, but the first number always goes across. Swap the order and you land somewhere else.'
  ]),
  build(stage, ctl, ctx) {
    const TA = [2, 3], TB = [3, 2];
    const pl = makePlane(stage, { x: [0, 5], y: [0, 5], bare: true, names: ['A', 'B'] }, n => ctx.touch(n === 2));
    return {
      check() {
        const P = pl.pts(), A = P[0], B = P[1];
        if (eq(A, TA) && eq(B, TB)) return true;
        if (eq(A, TB) && eq(B, TA)) return 'A and B have swapped places. A is ' + pt(TA) + ', and the first number says how far across. Which of your points is 2 across?';
        if (!eq(A, TA)) return diag('A', A, TA);
        return diag('B', B, TB);
      },
      win: () => 'A is 2 across and 3 up. B is 3 across and 2 up. Same two numbers, different order, different places.',
      won() { pl.lock(); pl.under(route(pl, TA) + route(pl, TB)); },
      solve() { pl.set([TA, TB]); }
    };
  }
},

/* 3 */ {
  prompt: 'Where is the marked point? Type its two numbers.',
  sub: 'Across first, then up.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [5, 2], c: '', t: '(5, 2)' }] }, MAP), pl => pl.under(route(pl, [5, 2], true))), 15, [
    'Drop straight down from the point to the bottom edge: it is in line with 5. So it is 5 across.',
    'Go straight left to the side edge: it is level with 2. So it is 2 up, and the point is ' + pt([5, 2]) + '.'
  ]),
  build(stage, ctl, ctx) {
    const T = [5, 2];
    const pl = makePlane(stage, Object.assign({ still: true, fixed: [{ p: T, c: '', t: '?' }] }, MAP));
    const bl = makeBlanks(ctl, '<span>The point is at</span> ' + BOXES, ctx, ['First number', 'Second number']);
    return {
      check() {
        const v = bl.vals();
        if (eq(v, T)) return true;
        if (isNaN(v[0]) || isNaN(v[1])) { bl.mark('bad'); return 'Type a whole number in each box.'; }
        if (v[0] === T[1] && v[1] === T[0]) { bl.mark('bad'); return 'You have both numbers, in the other order. Which do you count first: across, or up?'; }
        if (v[0] === T[0] + 1 && v[1] === T[1] + 1) { bl.mark('bad'); return 'Both numbers are one too big. The edge lines are 0, not 1. Count the steps you take, not the lines you touch.'; }
        if (v[0] === T[0] - 1 && v[1] === T[1] - 1) { bl.mark('bad'); return 'Both numbers are one too small. Count every gridline you reach, right up to the one the point sits on.'; }
        if (v[0] === T[0]) { bl.mark('bad', [1]); return 'The first number is right. For the second, look straight left from the point: which number on the side edge is it level with?'; }
        if (v[1] === T[1]) { bl.mark('bad', [0]); return 'The second number is right. For the first, look straight down from the point: which number on the bottom edge is it in line with?'; }
        bl.mark('bad');
        return 'Look straight down from the point to read how far across it is. Then look straight left to read how far up.';
      },
      win: () => pt(T) + ': 5 across, then 2 up. Writing ' + pt([2, 5]) + ' would name a different spot.',
      won() { pl.fixed[0].t = '(5, 2)'; pl.redraw(); pl.under(route(pl, T, true)); bl.mark('good'); bl.lock(); },
      solve() { bl.set(T); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Two numbers in a fixed order, like ' + pt([5, 2]) + ', are an <b>ordered pair</b>. The first is the <b><i class="v">x</i>-coordinate</b> (across). The second is the <b><i class="v y">y</i>-coordinate</b> (up).',
  sub: 'Both counts start from ' + pt([0, 0]) + ', a point called the <b>origin</b>.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillPlane({ x: [0, 6], y: [0, 5], fixed: [{ p: [5, 2], c: '', t: '(5, 2)' }, { p: [0, 0], c: 'fx', t: 'origin (0, 0)', dx: 10, dy: -9 }] },
      pl => pl.under(route(pl, [5, 2]))) + '</div>'));
  }
},

/* 4 */ {
  prompt: 'The axes now carry on past the origin, into negative numbers. Plot ' + pt([-3, 2]) + '.',
  sub: 'Tap a crossing to place the point, or drag it.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [-3, 2], c: '', t: '(−3, 2)', dx: -10, dy: -9 }] }, FULL), pl => pl.under(route(pl, [-3, 2], true))), 16, [
    'The ' + mx('x') + '-coordinate is −3. Negative numbers on the ' + mx('x') + '-axis are to the left of the origin, so go 3 left.',
    'The ' + mx('y') + '-coordinate is 2, which is positive, so go 2 up from there.'
  ]),
  then: {
    prompt: 'A new point is marked. What are its coordinates?',
    sub: mx('x') + '-coordinate first, then ' + mx('y') + '-coordinate.',
    why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [4, -1], c: '', t: '(4, −1)', dx: 10, dy: 18 }] }, FULL), pl => pl.under(route(pl, [4, -1]))), 16, [
      'The point is in line with 4 on the ' + mx('x') + '-axis, so its ' + mx('x') + '-coordinate is 4.',
      'It is 1 below the ' + mx('x') + '-axis, level with −1 on the ' + mx('y') + '-axis. So its ' + mx('y') + '-coordinate is −1.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl, T = [4, -1];
      pl.fixed.push({ p: T, c: '', t: '?', dx: 10, dy: 18 });
      pl.redraw();
      const bl = makeBlanks(ctl, '<span>The new point is at</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
      return {
        check() {
          const v = bl.vals();
          if (eq(v, T)) return true;
          bl.mark('bad');
          if (isNaN(v[0]) || isNaN(v[1])) return INT;
          if (v[0] === T[1] && v[1] === T[0]) return 'You have both numbers, in the other order. The ' + mx('x') + '-coordinate comes first: which axis runs across?';
          if (v[0] === T[0] && v[1] === -T[1]) return 'The first number is right. The point is below the ' + mx('x') + '-axis. What sign do the numbers on the ' + mx('y') + '-axis have down there?';
          if (v[0] === -T[0] && Math.abs(v[1]) === 1) return 'The point is to the right of the ' + mx('y') + '-axis, where the ' + mx('x') + '-axis numbers are positive. Then check which side of the ' + mx('x') + '-axis it is on.';
          if (Math.abs(v[0]) === 1 && Math.abs(v[1]) === 4) return 'Those are the right two distances, but the ' + mx('x') + '-coordinate (across) comes first. Then check the sign of each number.';
          if (v[0] === T[0]) return 'The first number is right. Look straight across from the point to the ' + mx('y') + '-axis: which number is it level with?';
          if (v[1] === T[1]) return 'The second number is right. Look straight up from the point to the ' + mx('x') + '-axis: which number is it in line with?';
          return 'Look from the point straight to the ' + mx('x') + '-axis to read the first number. Then look straight to the ' + mx('y') + '-axis to read the second.';
        },
        win: () => pt(T) + ': 4 to the right, then 1 down. A negative ' + mx('y') + '-coordinate puts a point below the ' + mx('x') + '-axis.',
        won() { pl.fixed[0].t = '(4, −1)'; pl.redraw(); pl.under(route(pl, T)); bl.mark('good'); bl.lock(); },
        solve() { bl.set(T); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const T = [-3, 2];
    const pl = makePlane(stage, Object.assign({ h: 'min(20rem,43vh)' }, FULL), n => ctx.touch(n === 1));
    return {
      pl,
      check() { const p = pl.pts()[0]; return eq(p, T) || diag('', p, T); },
      win: () => pt(T) + ' is 3 to the left of the origin, then 2 up. A negative ' + mx('x') + '-coordinate means left.',
      won() { pl.lock(); pl.under(route(pl, T)); pl.over(pl.lab(T, '(−3, 2)', '', -10, -9)); },
      solve() { pl.set([T]); },
      recap: () => 'You plotted ' + pt(T) + ': 3 left, then 2 up.'
    };
  }
},

/* 5 */ {
  prompt: 'The axes cut the plane into four quadrants. Which quadrant is ' + pt([-4, 3]) + ' in?',
  sub: 'The point is not drawn. Use its coordinates.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [-4, 3], c: 'ok', t: '(−4, 3)', dx: 10, dy: -9 }] }, FULL), pl => { pl.under(route(pl, [-4, 3])); pl.over(quadText(pl)); }), 16, [
    'The ' + mx('x') + '-coordinate is −4, so go 4 left. The ' + mx('y') + '-coordinate is 3, so go 3 up.',
    'Left and up is the 2nd quadrant. The quadrants are numbered anticlockwise, starting from the top right.'
  ]),
  build(stage, ctl, ctx) {
    const T = [-4, 3];
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(17rem,35vh)' }, FULL));
    pl.over(quadText(pl));
    const ch = makeChoices(ctl, ['1st quadrant', '2nd quadrant', '3rd quadrant', '4th quadrant'], ctx);
    const why = [
      'Every point in the 1st quadrant has two positive coordinates. Look at the sign of the first number in ' + pt(T) + '.',
      '',
      'Every point in the 3rd quadrant has two negative coordinates. Only one number in ' + pt(T) + ' is negative. Which one?',
      'The 4th quadrant is right and down: a positive ' + mx('x') + '-coordinate and a negative ' + mx('y') + '-coordinate. In ' + pt(T) + ', which number comes first, and what is its sign?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'The 2nd quadrant: −4 means 4 left, and 3 means 3 up. Reading the pair backwards would put it in the 4th.',
      won() { ch.mark(1, 'good'); ch.lock(); pl.fixed.push({ p: T, c: 'ok', t: '(−4, 3)', dx: 10, dy: -9 }); pl.redraw(); pl.under(route(pl, T)); },
      solve() { ch.set([1]); }
    };
  }
},

/* 6 */ {
  prompt: 'Plot A at ' + pt([0, 4]) + ' and B at ' + pt([4, 0]) + '.',
  sub: 'One of the coordinates is 0 each time. Tap a crossing to place A, then B.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [0, 4], c: '', t: 'A (0, 4)' }, { p: [4, 0], c: '', t: 'B (4, 0)', dx: -8, dy: -11 }] }, FULL)), 16, [
    'A is ' + pt([0, 4]) + ': 0 across, so it stays on the ' + mx('y') + '-axis, then 4 up.',
    'B is ' + pt([4, 0]) + ': 4 across, then 0 up, so it stays on the ' + mx('x') + '-axis. A point on an axis is not in any quadrant.'
  ]),
  build(stage, ctl, ctx) {
    const TA = [0, 4], TB = [4, 0];
    const pl = makePlane(stage, Object.assign({ names: ['A', 'B'] }, FULL), n => ctx.touch(n === 2));
    return {
      check() {
        const P = pl.pts(), A = P[0], B = P[1];
        if (eq(A, TA) && eq(B, TB)) return true;
        if (eq(A, TB) && eq(B, TA)) return 'A and B have swapped places. A is ' + pt(TA) + ': its first number is 0, so how far across does A go?';
        const bad = !eq(A, TA) ? ['A', A, TA] : ['B', B, TB];
        if (eq(bad[1], [4, 4])) return bad[0] + ' moved 4 across and 4 up. A coordinate of 0 means no steps in that direction.';
        if (eq(bad[1], [0, 0])) return bad[0] + ' is at the origin, ' + pt([0, 0]) + '. Only one coordinate of ' + pt(bad[2]) + ' is 0. The other tells you to move.';
        if (bad[1][0] !== 0 && bad[1][1] !== 0) return bad[0] + ' is off both axes. A coordinate of 0 means no steps in that direction, so the point stays on an axis.';
        return diag(bad[0], bad[1], bad[2]);
      },
      win: () => 'A is on the ' + mx('y') + '-axis, because it goes 0 across. B is on the ' + mx('x') + '-axis, because it goes 0 up.',
      won() { pl.lock(); },
      solve() { pl.set([TA, TB]); }
    };
  }
},

/* 7 */ {
  prompt: 'This machine adds 2 to every input. Fill in the outputs.',
  sub: 'The rule is ' + mx('output = input + 2') + '.',
  why: () => whyBox('<table class="tov"><thead><tr><th>' + HEADS[0] + '</th><th>' + mx('x + 2') + '</th><th>' + HEADS[1] + '</th></tr></thead><tbody>' +
    IN.map(x => '<tr><td>' + x + '</td><td>' + x + ' + 2</td><td class="ok">' + ADD2(x) + '</td></tr>').join('') + '</tbody></table>', 17, [
    'Add 2 to each input: ' + mx('0 + 2 = 2') + ', ' + mx('1 + 2 = 3') + ', ' + mx('2 + 2 = 4') + ', ' + mx('3 + 2 = 5') + ' and ' + mx('4 + 2 = 6') + '.',
    'Input 0 still gives an output: adding 2 to 0 makes 2.'
  ]),
  then: {
    prompt: 'Each row is an ordered pair. Plot all five rows as points.',
    sub: 'The input is the ' + mx('x') + '-coordinate and the output is the ' + mx('y') + '-coordinate.',
    why: () => whyBox(stillPlane({ x: [0, 7], y: [0, 7], fixed: P_ADD.map((p, i) => ({ p, c: '', t: i === 2 ? '(2, 4)' : '', dx: 10, dy: 16 })) },
      pl => pl.under(route(pl, [2, 4]) + seg(pl, [0, 2], [5, 7]))), 14, [
      'Take the row 2 → 4. Go 2 across for the input, then 4 up for the output. That is the point ' + pt([2, 4]) + '.',
      'Each input is 1 more than the last, and so is each output. So every point is 1 across and 1 up from the one before, and they line up.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.mach.hidden = true;
      const pl = makePlane(p1.duo, { x: [0, 7], y: [0, 7], max: 5 }, n => ctx.touch(n > 0));
      return {
        check() {
          const P = pl.placed(), want = P_ADD.map(key);
          const extra = P.filter(p => !want.includes(key(p))), missing = P_ADD.filter(r => !P.some(p => eq(p, r)));
          if (!extra.length && !missing.length) return true;
          const sw = extra.find(p => P_ADD.some(r => r[0] === p[1] && r[1] === p[0]));
          if (sw) return 'Your point ' + sw[0] + ' across and ' + sw[1] + ' up has its row backwards. The input is the ' + mx('x') + '-coordinate, so it goes across. Which number in that row is the input?';
          if (extra.length) {
            const p = extra[0], r = P_ADD.find(q => q[0] === p[0]);
            return r ? 'Your point above input ' + p[0] + ' is ' + p[1] + ' up. Check the output for ' + p[0] + ' in the table.'
                     : 'One of your points is ' + p[0] + ' across, but the inputs in the table stop at 4.';
          }
          return 'Those points are right. ' + plural(missing.length, 'more row') + ' of the table still need' + (missing.length === 1 ? 's' : '') + ' a point.';
        },
        win: () => pt([0, 2]) + ', ' + pt([1, 3]) + ', ' + pt([2, 4]) + ', ' + pt([3, 5]) + ' and ' + pt([4, 6]) + ' line up: every step of 1 across goes 1 up.',
        won() { pl.lock(); pl.under(seg(pl, [0, 2], [5, 7])); },
        solve() { pl.set(P_ADD); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    const mach = h('<div class="mach pp-mach" role="img" aria-label="A machine that adds 2"><div class="m-slot"><span class="cap">input</span></div><div class="m-pipe"></div>' +
      '<div class="m-body"><span class="pp-rule">+ 2</span></div><div class="m-pipe"></div><div class="m-slot"><span class="cap">output</span></div></div>');
    duo.append(mach);
    stage.append(duo);
    const tb = makeTable(duo, HEADS, IN.map(x => [x, '<input class="pp-in" type="text" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="Output for input ' + x + '">']));
    const inps = [...tb.node.querySelectorAll('input')];
    inps.forEach(inp => {
      inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
    });
    const vals = () => inps.map(n => /^\d+$/.test(n.value.trim()) ? +n.value.trim() : NaN);
    return {
      duo, mach,
      check() {
        const v = vals(), bad = IN.filter(x => v[x] !== ADD2(x));
        if (!bad.length) return true;
        bad.forEach(x => inps[x].classList.add('bad'));
        if (v.some(isNaN)) return 'Type a whole number in every box, using digits only.';
        if (IN.every(x => v[x] === 2 * x)) return 'Those are 2 × the input. This machine adds 2: it does not multiply.';
        if (IN.every(x => v[x] === 2 * x + 2)) return 'The first output is right. After that you added 2 to the output above. Add 2 to each row’s own input instead.';
        if (IN.every(x => v[x] === x)) return 'Those are the inputs again. The machine changes each one: it adds 2.';
        if (bad.length === 1 && bad[0] === 0) return 'Check the first row. The machine still adds 2 when the input is 0.';
        return 'Check the ' + (bad.length === 1 ? 'row for input ' : 'rows for inputs ') + andList(bad) + '. Add 2 to ' + (bad.length === 1 ? 'that input.' : 'each of those inputs.');
      },
      win: () => 'The outputs are 2, 3, 4, 5 and 6. Each row now pairs an input with its output.',
      won() { inps.forEach(n => { n.classList.remove('bad'); n.classList.add('good'); n.disabled = true; }); },
      solve() { inps.forEach((n, x) => { n.value = ADD2(x); }); },
      recap: () => 'With ' + mx('output = input + 2') + ', the inputs 0 to 4 give the outputs 2, 3, 4, 5 and 6.'
    };
  }
},

/* 8 */ {
  prompt: 'Same rule: ' + mx('output = input + 2') + '. Predict the output for input 10.',
  why: () => whyBox('<table class="tov"><thead><tr><th>' + HEADS[0] + '</th><th>' + mx('x + 2') + '</th><th>' + HEADS[1] + '</th></tr></thead><tbody>' +
    [3, 4, 10].map(x => '<tr><td>' + x + '</td><td>' + x + ' + 2</td><td' + (x === 10 ? ' class="ok"' : '') + '>' + ADD2(x) + '</td></tr>').join('') + '</tbody></table>', 17, [
    'Put 10 into the rule: ' + mx('10 + 2 = 12') + '.',
    'The rule works on any input directly, so there is no need to fill in the rows for 5 to 9 first.'
  ]),
  then: {
    prompt: 'So the next point is ' + pt([10, 12]) + '. Does it lie on the same straight line as the other five?',
    sub: 'It is not drawn yet. Look at how the points step up.',
    why: () => whyBox(stillPlane({ x: [0, 12], y: [0, 14], xstep: 2, ystep: 2, fixed: P_ADD.map(p => ({ p, c: '' })).concat([{ p: [10, 12], c: 'ok', t: '(10, 12)', dx: -10, dy: -9 }]) },
      pl => pl.under(seg(pl, [0, 2], [12, 14]) + '<path class="pp-gd" d="M' + pl.X(4) + ' ' + pl.Y(6) + 'H' + pl.X(10) + 'V' + pl.Y(12) + '"/>' +
        '<text class="pp-st" x="' + pl.X(7) + '" y="' + (pl.Y(6) + 14) + '" text-anchor="middle">6 across</text><text class="pp-st" x="' + (pl.X(10) + 5) + '" y="' + (pl.Y(9) + 4) + '">6 up</text>')), 14, [
      'On this line every step of 1 across goes 1 up. From ' + pt([4, 6]) + ' to input 10 is 6 across, so the line climbs 6: ' + mx('6 + 6 = 12') + '.',
      'The line reaches ' + pt([10, 12]) + ', exactly where the rule puts the point.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const ch = makeChoices(ctl, ['Yes, it is on the line', 'No, it is above the line', 'No, it is below the line'], ctx);
      ctl.lastElementChild.classList.add('pp-three');
      const why = ['',
        'Follow the line from ' + pt([4, 6]) + '. Getting to 10 across takes 6 more steps across. How far up does the line go in 6 steps?',
        'The line keeps climbing 1 for every 1 across. Starting from ' + pt([4, 6]) + ', how high is it by the time it is 10 across?'];
      return {
        check() { const s = ch.sel()[0]; if (s === 0) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => 'Yes. From ' + pt([4, 6]) + ', 6 more across means 6 more up, which lands on ' + pt([10, 12]) + '. The line shows every pair the rule makes.',
        won() { ch.mark(0, 'good'); ch.lock(); pl.under(seg(pl, [0, 2], [12, 14])); pl.fixed.push({ p: [10, 12], c: 'ok', t: '(10, 12)', dx: -10, dy: -9 }); pl.redraw(); },
        solve() { ch.set([0]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    stage.append(duo);
    const tb = makeTable(duo, HEADS, P_ADD.concat([[10, '?']]));
    const pl = makePlane(duo, { x: [0, 12], y: [0, 14], xstep: 2, ystep: 2, still: true, h: 'min(17rem,36vh)', fixed: P_ADD.map(p => ({ p, c: '' })) });
    const ans = makeAnswer(ctl, 'When 10 goes in, out comes', ctx);
    return {
      pl,
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 20) return '20 is 2 × 10. This rule adds 2: it does not multiply.';
        if (v === 8) return '8 is 10 − 2. The rule adds 2 to the input.';
        if (v === 7) return '7 is the output for input 5, the next row. Input 10 is further on. Use the rule on 10 itself.';
        if (v === 10) return '10 is the input. What does the machine do to it?';
        if (v === 6) return '6 is the output for input 4. Use the rule on 10.';
        return 'Put 10 in place of the input in ' + mx('output = input + 2') + '.';
      },
      win: () => '12, because 10 + 2 = 12. The rule jumped straight there, without the rows for 5 to 9.',
      won() { tb.set(5, 1, 12); ans.mark('good'); ans.lock(); },
      solve() { ans.set(12); },
      recap: () => 'Input 10 gives output 12, because ' + mx('10 + 2 = 12') + '.'
    };
  }
},

/* 9 */ {
  prompt: 'Two rules, two lines of points. Which table made the blue points?',
  why: () => whyBox(stillPlane({ x: [0, 5], y: [0, 8], plain: true, fixed: P_DBL.map(p => ({ p, c: 'b' })).concat(P_ADD.map(p => ({ p, c: 'v' }))) },
    pl => { pl.under(seg(pl, [0, 0], [4, 8], 'b') + seg(pl, [0, 2], [5, 7], 'v')); pl.over(pl.circle([2, 4], 'b', 6) + pl.circle([2, 4], 'v in', 3) + pl.lab([2, 4], '(2, 4)', '', 12, 5)); }), 12, [
    'Table A starts with 0 → 0 and 1 → 2, the points ' + pt([0, 0]) + ' and ' + pt([1, 2]) + '. Both are blue, so table A made the blue points.',
    'Input 2 gives output 4 in both tables (' + mx('2 × 2 = 4') + ' and ' + mx('2 + 2 = 4') + '), so both lines pass through ' + pt([2, 4]) + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, { x: [0, 5], y: [0, 8], plain: true, still: true, h: 'min(17rem,37vh)', fixed: P_DBL.map(p => ({ p, c: 'b' })).concat(P_ADD.map(p => ({ p, c: 'v' }))) });
    pl.over(pl.circle([2, 4], 'b', 6) + pl.circle([2, 4], 'v in', 3));          // the shared point: blue with a purple centre
    const tab = (name, rule, f) => '<span class="pp-ch"><b>Table ' + name + '</b> ' + mx(rule) + '</span>' + rowTable(IN, IN.map(f));
    const ch = makeChoices(ctl, [tab('A', 'output = 2 × input', DBL), tab('B', 'output = input + 2', ADD2)], ctx);
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        return 'Test a row of table B. Input 0 gives output 2, which is the point ' + pt([0, 2]) + '. What colour is the point there?';
      },
      win: () => 'Blue is ' + mx('output = 2 × input') + ': it has ' + pt([0, 0]) + ' and ' + pt([1, 2]) + '. Both tables turn input 2 into output 4, so the lines meet at ' + pt([2, 4]) + '.',
      won() {
        ch.mark(0, 'good'); ch.lock();
        pl.under(seg(pl, [0, 0], [4, 8], 'b') + seg(pl, [0, 2], [5, 7], 'v'));
      },
      solve() { ch.set([0]); }
    };
  }
},

/* 10 */ {
  prompt: 'These points come from ' + mx('output = 2 × input − 1') + '. Does ' + pt([5, 9]) + ' fit the same rule?',
  why: () => whyBox(stillPlane({ x: [0, 6], y: [-2, 10], ystep: 2, fixed: P_M1.map(p => ({ p, c: '' })).concat([{ p: [5, 9], c: 'ok', t: '(5, 9)', dx: -10, dy: -9 }]) },
    pl => pl.under(seg(pl, [0, -1], [5.5, 10]))), 10, [
    'In ' + pt([5, 9]) + ' the input is 5. The rule gives ' + mx('2 × 5 − 1 = 10 − 1 = 9') + ', which matches the second number.',
    'On the grid, every step of 1 across climbs 2. From ' + pt([4, 7]) + ' that lands on ' + pt([5, 9]) + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, { x: [0, 6], y: [-2, 10], ystep: 2, still: true, h: 'min(18rem,40vh)', fixed: P_M1.map(p => ({ p, c: '' })) });
    const ch = makeChoices(ctl, ['Yes, it fits', 'No, the output for 5 is more than 9', 'No, the output for 5 is less than 9', 'No, because 2 × 9 − 1 is not 5'], ctx);
    const why = ['',
      'Work it through for input 5: multiply by 2, then take 1 away. Did you do both steps?',
      'Multiply first: 2 × 5. Then take 1 away. Taking 1 from the 5 first gives a different number.',
      'You used 9 as the input. In ' + pt([5, 9]) + ' the first number is the ' + mx('x') + '-coordinate, and that is the input.'];
    return {
      check() { const s = ch.sel()[0]; if (s === 0) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'It fits: 2 × 5 − 1 = 10 − 1 = 9. The first number, 5, is the input, and the rule gives the second number, 9.',
      won() { ch.mark(0, 'good'); ch.lock(); pl.under(seg(pl, [0, -1], [5.5, 10])); pl.fixed.push({ p: [5, 9], c: 'ok', t: '(5, 9)', dx: -10, dy: -9 }); pl.redraw(); },
      solve() { ch.set([0]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Each rule added a fixed number, or multiplied by a fixed number. So every step of 1 across climbed by the same amount, and the points made a <b>straight line</b>.',
  sub: mx('output = input + 2') + ' climbs 1 each step. ' + mx('output = 2 × input') + ' climbs 2 each step.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillPlane({ x: [0, 5], y: [0, 8], plain: true, fixed: P_DBL.map(p => ({ p, c: 'b' })).concat(P_ADD.map(p => ({ p, c: 'v' }))) },
      pl => { pl.under(seg(pl, [0, 0], [4, 8], 'b') + seg(pl, [0, 2], [5, 7], 'v')); pl.over(pl.circle([2, 4], 'b', 6) + pl.circle([2, 4], 'v in', 3)); }) + '</div>'));
  }
},

/* 11 */ {
  prompt: 'This rule multiplies the input by itself: ' + mx('output = input × input') + '. Plot the points for inputs 3 and 4.',
  sub: 'The first three points are plotted. Tap a crossing to place each new point.',
  why: () => whyBox(stillPlane({ x: [0, 5], y: [0, 16], ux: 44, uy: 17, ystep: 2, fixed: P_SQ.map(p => ({ p, c: '' })) },
    pl => pl.under(poly(pl, P_SQ) + [[1, 0.5, '+1'], [2, 2.5, '+3'], [3, 6.5, '+5'], [4, 12.5, '+7']].map(s => '<text class="pp-st" x="' + (pl.X(s[0]) + 10) + '" y="' + (pl.Y(s[1]) + 4) + '">' + s[2] + '</text>').join(''))), 12, [
    mx('3 × 3 = 9') + ' and ' + mx('4 × 4 = 16') + ', so the new points are ' + pt([3, 9]) + ' and ' + pt([4, 16]) + '.',
    'The steps up are 1, 3, 5 and 7. They are not equal, so the points bend upwards and no straight line passes through them all.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    stage.append(duo);
    duo.append(h('<div>' + rowTable(IN, [0, 1, 4, '?', '?']) + '</div>'));
    const pl = makePlane(duo, { x: [0, 5], y: [0, 16], ux: 44, uy: 17, ystep: 2, max: 2, fixed: P_SQ.slice(0, 3).map(p => ({ p, c: 'fx' })) }, n => ctx.touch(n === 2));
    const want = [[3, 9], [4, 16]];
    return {
      check() {
        const P = pl.placed();
        if (want.every(w => P.some(p => eq(p, w)))) return true;
        if (P.some(p => eq(p, [3, 7])) || P.some(p => eq(p, [4, 10]))) return 'You carried on in a straight line, climbing 3 each time. Don’t trust the pattern: work out the output for input 3 from the rule.';
        if (P.some(p => eq(p, [3, 6])) || P.some(p => eq(p, [4, 8]))) return 'That is 2 × the input. This rule multiplies the input by itself, so input 3 gives 3 × 3.';
        const off = P.find(p => p[0] !== 3 && p[0] !== 4);
        if (off) return 'One of your points is ' + off[0] + ' across. The new points are for inputs 3 and 4, so one goes 3 across and the other 4 across.';
        if (P[0][0] === P[1][0]) return 'Both of your points are ' + P[0][0] + ' across. Each input gets one point: one for input 3 and one for input 4.';
        const bad = P.find(p => !want.some(w => eq(p, w)));
        return 'Your point for input ' + bad[0] + ' is ' + bad[1] + ' up. Work out ' + bad[0] + ' × ' + bad[0] + ', then find that height on the ' + mx('y') + '-axis. The gridlines between the labels count too.';
      },
      win: () => 'The steps up are 1, 3, 5 and 7. They keep growing, so the points bend away from a straight line.',
      won() { pl.lock(); pl.under(poly(pl, P_SQ)); const td = duo.querySelectorAll('td'); td[8].textContent = 9; td[9].textContent = 16; },
      solve() { pl.set(want); }
    };
  }
},

/* 12 */ {
  prompt: 'Are ' + pt([2, 5]) + ' and ' + pt([5, 2]) + ' the same point? Agree or disagree with each student.',
  why: () => whyBox(stillPlane({ x: [0, 6], y: [0, 6], fixed: [{ p: [2, 5], c: '', t: '(2, 5)' }, { p: [5, 2], c: '', t: '(5, 2)' }] },
    pl => pl.under(route(pl, [2, 5]) + route(pl, [5, 2]))), 13, [
    'An ordered pair is read in order: the ' + mx('x') + '-coordinate (across) first, then the ' + mx('y') + '-coordinate (up).',
    pt([2, 5]) + ' is 2 across and 5 up. ' + pt([5, 2]) + ' is 5 across and 2 up. Kai gives the right reason. Zoe’s answer is right, but her reason has the order backwards.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const cl = makeClaims(ctl, [
      { who: 'Mia', say: '“They are the same point, because both use a 2 and a 5.”', agree: false,
        hint: 'Would 2 across then 5 up end in the same place as 5 across then 2 up?', why: 'The order matters. The same two numbers in a different order give a different place.' },
      { who: 'Kai', say: '“They are different. The first number goes across, so ' + pt([2, 5]) + ' is 2 across and 5 up, but ' + pt([5, 2]) + ' is 5 across and 2 up.”', agree: true,
        hint: 'Check Kai’s reason: which direction does the first number give?', why: 'The ' + mx('x') + '-coordinate comes first, and it goes across.' },
      { who: 'Zoe', say: '“They are different, because for ' + pt([2, 5]) + ' you go up 2 and then across 5.”', agree: false,
        hint: 'Zoe is right that they are different. Now check her reason: which direction does the first number give?', why: 'Right answer, wrong reason. The first number goes across: ' + pt([2, 5]) + ' is 2 across, then 5 up.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        const who = ['Mia', 'Kai', 'Zoe'];
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Kai has it: across first, then up. ' + pt([2, 5]) + ' and ' + pt([5, 2]) + ' use the same numbers but are different points.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Across, then up'], [4, 'Four quadrants'], [7, 'Rules make points'], [12, 'Not every rule'], [13, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'An ordered pair names one exact point.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const ico = inner => '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3V37M3 20H37" fill="none" stroke="#2B2D2F" stroke-width="2"/>' + inner + '</svg>';
  const dot = (x, y, c) => '<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="' + (c || '#2B2D2F') + '"/>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art"><span class="m">(' + '<i class="v">x</i>, <i class="v y">y</i>)</span></span><span>The ' + mx('x') + '-coordinate comes first: ' + pt([3, 2]) + ' is 3 across, then 2 up. ' + pt([2, 3]) + ' is a different point.</span></li>' +
    '<li><span class="art">' + ico(dot(9, 12)) + '</span><span>Negative ' + mx('x') + ' means left of the origin and negative ' + mx('y') + ' means below it: ' + pt([-3, 2]) + ' is 3 left, then 2 up.</span></li>' +
    '<li><span class="art">' + ico(dot(20, 9) + dot(31, 20)) + '</span><span>Coordinates count gridlines from 0, so points sit where gridlines cross. A coordinate of 0 keeps the point on an axis.</span></li>' +
    '<li><span class="art">' + ico(dot(9, 31, '#2F6FED') + dot(20, 20, '#2F6FED') + dot(31, 9, '#2F6FED')) + '</span><span>Each row of a table is a point (input, output). A rule that adds or multiplies by a fixed number puts its points in a straight line.</span></li></ul>'));
}
