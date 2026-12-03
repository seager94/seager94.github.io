/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "y = 2^x" -> maths markup, one token at a time (tokens are split at spaces). x is blue and y is purple.
// a^b raises b, a/b is a stacked fraction (also inside brackets, with a power), √a draws the bar over a.
const vr = s => s.replace(/[xy]/g, c => '<i class="v' + (c === 'y' ? ' y' : '') + '">' + c + '</i>');
const frac = (a, b) => '<span class="ff-fr"><span>' + a + '</span><span>' + b + '</span></span>';
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => {
    let m = /^(\(?)(\d+)\/(\w+)(\)?)(\^(.+))?$/.exec(t);
    if (m) return m[1] + frac(m[2], vr(m[3])) + m[4] + (m[6] ? '<sup>' + vr(m[6]) + '</sup>' : '');
    if (t[0] === '√') return '<span class="ff-rt">√<span class="ff-rad">' + vr(t.slice(1)) + '</span></span>';
    m = /^(.+)\^(.+)$/.exec(t);
    return m ? vr(m[1]) + '<sup>' + vr(m[2]) + '</sup>' : vr(t);
  }).join(' ') + '</span>';
}
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const num = s => { s = String(s).trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NARROW = () => window.matchMedia('(max-width:34rem)').matches;
const X = mx('x'), Y = mx('y');

/* ---------- drawn objects ---------- */
const GEAR = '<svg viewBox="-24 -24 48 48" aria-hidden="true"><g fill="#fff"><circle r="13"/>' +
  [0, 1, 2, 3, 4, 5, 6, 7].map(i => '<rect x="-4.5" y="-21" width="9" height="11" rx="2" transform="rotate(' + i * 45 + ')"/>').join('') +
  '</g><circle r="5.5" fill="#2B2D2F"/></svg>';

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
        if (opt.ghost) g = h('<div>' + opt.ghost() + '</div>');
        else { g = node.cloneNode(true); g.removeAttribute('id'); g.style.width = node.getBoundingClientRect().width + 'px'; }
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
    node: wrap,
    sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

// Integer boxes inside a line of text: each {} in html becomes a box. Negatives allowed.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer pp-blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="5">') + '</div>');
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

// The function machine (from growing-patterns). rule(n) gives the output, or null when there is none.
// feed(n, tag) runs it; tag is handed back to onFeed, so a card with several machines knows which one ran.
const numTile = n => '<span class="tile num still pop">' + nf(n) + '</span>';
const outTile = v => v == null ? '<span class="tile op still pop ff-none">no output</span>' : numTile(v);
function makeMachine(host, rule, onFeed) {
  const node = h('<div class="mach"><div class="m-slot m-in" data-drop="hopper"><span class="cap">in</span></div><div class="m-pipe"></div>' +
    '<div class="m-body">' + GEAR + '</div><div class="m-pipe"></div><div class="m-slot m-out" aria-live="polite"><span class="cap">out</span></div></div>');
  host.append(node);
  const inS = $('.m-in', node), outS = $('.m-out', node), body = $('.m-body', node);
  const fed = [];
  let busy = false, timer = 0;
  const put = (slot, html) => { const old = $('.tile', slot); if (old) old.remove(); if (html) slot.append(h(html)); };
  return {
    fed,
    feed(n, tag) {
      if (busy) return;
      busy = true;
      const v = rule(n);
      put(inS, numTile(n)); put(outS, null);
      body.classList.remove('run'); void body.offsetWidth; body.classList.add('run');
      timer = setTimeout(() => {
        put(inS, null); put(outS, outTile(v));
        fed.push(n);
        busy = false;
        if (onFeed) onFeed(n, v, tag);
      }, 600);
    },
    // Stop any run and show fixed tiles (or nothing) in the two slots.
    still(inHTML, outHTML) { clearTimeout(timer); busy = false; body.classList.remove('run'); put(inS, inHTML); put(outS, outHTML); }
  };
}
// Number tiles that feed a machine: tap one, or drag it into the "in" slot.
function feedTray(host, mc, nums, tag) {
  const tray = h('<div class="tiles"></div>');
  nums.forEach(n => {
    const b = h('<button type="button" class="tile num" aria-label="Feed in ' + n + '">' + n + '</button>');
    b.onclick = () => mc.feed(n, tag());
    draggable(b, { accept: ['hopper'], onDrop: () => mc.feed(n, tag()) });
    tray.append(b);
  });
  host.append(tray);
  return { lock: () => tray.querySelectorAll('button').forEach(b => { b.disabled = true; }) };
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
// Finished tables laid across the page. A cell is a number, or HTML; '?' marks a value being asked for; column hl is shaded.
const NONE = '<span class="ff-no">none</span>';
const cellOf = v => typeof v === 'number' ? nf(v) : v;
const rowsTable = (rows, hl) => '<table class="tbl gq-st">' + rows.map(r => '<tr><th scope="row">' + r[0] + '</th>' +
  r.slice(1).map((v, j) => '<td' + (v === '?' ? ' class="ff-ask"' : j === hl ? ' class="ff-hl"' : '') + '>' + cellOf(v) + '</td>').join('') + '</tr>').join('') + '</table>';
const stillTable = (xs, ys, hl) => rowsTable([[X].concat(xs), [Y].concat(ys)], hl);
// A table for the Why? panels: every cell is HTML, column ok is shaded.
const workTable = (heads, rows, ok) => '<table class="tbl v gq-w"><tr>' + heads.map(x => '<th>' + x + '</th>').join('') + '</tr>' +
  rows.map(r => '<tr>' + r.map((c, j) => '<td' + (j === ok ? ' class="ok"' : '') + '>' + cellOf(c) + '</td>').join('') + '</tr>').join('') + '</table>';
// A still table on the stage that a card can redraw as values are found.
function liveTable(host) {
  const box = h('<div class="ff-live" aria-live="polite"></div>');
  host.append(box);
  return html => { box.innerHTML = html; };
}

// The Cartesian plane (from plotting-points, by way of graphing-quadratics). Points snap to gridline crossings.
// Tap a crossing to place a point, drag a point to move it, tap a point to take it off (when there is more than one).
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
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
    live(s) { liveG.innerHTML = s; },
    wipe() { underG.innerHTML = ''; overG.innerHTML = ''; }
  };
}
/* Drawing helpers for a plane pl. */
// The graph of y = f(x), drawn only where it has a value inside the grid. A rule with no output for some x
// (f gives NaN or runs off to infinity) leaves a gap there, so y = 1/x comes out as two separate branches.
// Each piece ends exactly on the edge of the grid. lo and hi narrow the x-values used.
function curve(pl, f, cls, lo, hi) {
  const B = pl.box, N = 240, r = v => Math.round(v * 100) / 100;
  lo = lo == null ? B.x0 : lo; hi = hi == null ? B.x1 : hi;
  const inside = x => { const y = f(x); return isFinite(y) && y >= B.y0 && y <= B.y1; };
  const edge = (a, b) => { for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (inside(m)) a = m; else b = m; } return a; };   // a is inside, b is not
  let d = '', pen = false, prev = null;
  const add = x => { d += (pen ? 'L' : 'M') + r(pl.X(x)) + ' ' + r(pl.Y(f(x))); pen = true; };
  for (let i = 0; i <= N; i++) {
    const x = lo + (hi - lo) * i / N;
    if (inside(x)) { if (prev != null && !pen) add(edge(x, prev)); add(x); }
    else { if (pen) add(edge(prev, x)); pen = false; }
    prev = x;
  }
  return '<path class="gq-cv' + (cls ? ' ' + cls : '') + '" d="' + d + '"/>';
}
const note = (pl, x, y, text, anchor, cls) => '<text class="pp-st' + (cls ? ' ' + cls : '') + '" x="' + pl.X(x) + '" y="' + pl.Y(y) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + text + '</text>';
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

// Rows that each need one button chosen. rows: [{ html, want: index into groups, hint(pick) }];
// groups: [{ html, say }] are the buttons. o: { cls: the list, row: each row, name: what a row is called, for screen readers }.
// Used to sort tables into families and to match rules to graphs.
function makePick(host, items, groups, ctx, o) {
  const pick = items.map(() => null);
  let locked = false;
  const list = h('<div class="' + o.cls + '"></div>');
  const rows = items.map((it, i) => {
    const row = h('<div class="' + o.row + '">' + it.html + '<div class="yn" role="group" aria-label="' + o.name + ' ' + (i + 1) + '">' +
      groups.map(g => '<button type="button" aria-pressed="false" aria-label="' + g.say + '">' + g.html + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('.yn button')];
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    list.append(row);
    return { row, btns };
  });
  function paint(i) {
    rows[i].btns.forEach((b, k) => b.setAttribute('aria-pressed', pick[i] === k));
    rows[i].row.classList.remove('bad', 'good');
    const w = $('.ff-hint', rows[i].row); if (w) w.remove();
  }
  host.append(list);
  return {
    wrong: () => items.map((it, i) => pick[i] !== it.want ? i : -1).filter(i => i >= 0),
    hint(i) { const p = pick[i]; paint(i); rows[i].row.classList.add('bad'); rows[i].row.append(h('<p class="ff-hint">' + items[i].hint(p) + '</p>')); },
    lock() { locked = true; rows.forEach((r, i) => { paint(i); r.row.classList.add('good'); r.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { items.forEach((it, i) => { pick[i] = it.want; paint(i); }); }
  };
}

/* ---------- the five families ---------- */
// f gives NaN where the rule has no output. tex is the rule as mx() takes it; say is the rule in words, for screen readers.
const FN = {
  rec:  { f: x => x === 0 ? NaN : 1 / x, tex: '1/x', say: 'y = 1 over x' },
  sqrt: { f: x => x < 0 ? NaN : Math.sqrt(x), tex: '√x', say: 'y = the square root of x' },
  cube: { f: x => x * x * x, tex: 'x^3', say: 'y = x cubed' },
  exp:  { f: x => Math.pow(2, x), tex: '2^x', say: 'y = 2 to the power of x' },
  half: { f: x => Math.pow(0.5, x), tex: '(1/2)^x', say: 'y = one half to the power of x' }
};
const rule = F => mx('y = ' + F.tex);
const HEADS = [X, Y];
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const BOX4 = { x: [-4, 4], y: [-4, 4] };
// A small picture with no numbers on it, for choices and rows of graphs.
const pic = (box, label, draw, more) => stillPlane(Object.assign({ bare: true, nonum: true, ux: 16, label }, box, more), draw);
// A row of small graphs, each with its rule underneath.
const famRow = (list, box) => '<div class="ff-fam">' + list.map(F => '<figure>' + pic(box || BOX4, 'The graph of ' + F.say + '.', pl => pl.under(curve(pl, F.f))) +
  '<figcaption>' + rule(F) + '</figcaption></figure>').join('') + '</div>';

// Card 1: four machines, each hiding one rule, and the three numbers they are fed.
const INS = [0, 1, 4];
const MACH = [{ n: 'A', fn: FN.exp }, { n: 'B', fn: FN.rec }, { n: 'C', fn: FN.cube }, { n: 'D', fn: FN.sqrt }];
const STUCK = 1;                                                           // machine B has no output for 0
const outOf = (m, n) => { const v = MACH[m].fn.f(n); return isNaN(v) ? null : v; };
// res[m][n] is machine m's output for input n (null: no output; missing: not fed yet). Row `on` is the machine in use.
const resHTML = (res, on) => '<table class="tbl ff-res"><tr><th scope="col">Input</th>' + INS.map(n => '<td>' + n + '</td>').join('') + '</tr>' +
  MACH.map((M, m) => '<tr' + (m === on ? ' class="ff-on"' : '') + '><th scope="row">Machine ' + M.n + '</th>' +
    INS.map(n => '<td>' + (n in res[m] ? (res[m][n] == null ? NONE : nf(res[m][n])) : '') + '</td>').join('') + '</tr>').join('') + '</table>';
const fullRes = () => MACH.map((M, m) => { const r = {}; INS.forEach(n => { r[n] = outOf(m, n); }); return r; });

// The grids used more than once.
const ROOT = { x: [-4, 16], y: [-2, 5], ux: 14, uy: 26, xstep: 4 };          // y = √x
const CUBE = { x: [-3, 3], y: [-8, 8], ux: 30, uy: 11, yg: 2, ystep: 4 };    // y = x^3
const EXPO = { x: [-4, 4], y: [-3, 8] };                                     // y = 2^x and its look-alikes
const P_ROOT = [[0, 0], [1, 1], [4, 2], [9, 3], [16, 4]];
const P_CUBE = [[-2, -8], [-1, -1], [0, 0], [1, 1], [2, 8]];
const dots = (ps, c) => ps.map(p => ({ p, c: c || '' }));

// Card 11: four tables to sort. Each has its own x-values.
const SORT_RULES = [FN.rec, FN.sqrt, FN.cube, FN.exp];
const SORT = [
  { name: 'A', xs: [0, 1, 2, 3], ys: [1, 2, 4, 8], want: 3 },
  { name: 'B', xs: [-2, -1, 1, 3], ys: [-8, -1, 1, 27], want: 2 },
  { name: 'C', xs: [1, 2, 4, 5], ys: [1, 0.5, 0.25, 0.2], want: 0 },
  { name: 'D', xs: [0, 1, 4, 9], ys: [0, 1, 2, 3], want: 1 }
].map(it => Object.assign(it, {
  html: '<span class="av" aria-hidden="true">' + it.name + '</span><table class="tbl ff-mini"><tr><th scope="row">' + X + '</th>' + it.xs.map(v => '<td>' + nf(v) + '</td>').join('') +
    '</tr><tr><th scope="row">' + Y + '</th>' + it.ys.map(v => '<td>' + nf(v) + '</td>').join('') + '</tr></table>',
  // A test of the rule that was picked: one column of this table where that rule gives something else.
  hint(g) {
    const F = SORT_RULES[g], out = it.xs.map(F.f);
    const off = it.xs.map((x, k) => k).filter(k => !(Math.abs(out[k] - it.ys[k]) < 1e-9));
    const tidy = v => isNaN(v) || Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-9;
    const k = off.find(j => tidy(out[j])), j = k == null ? off[0] : k;
    return 'Test ' + rule(F) + ' at ' + mx('x = ' + nf(it.xs[j])) + '. ' + (isNaN(out[j]) ? 'It has no output there' : 'It gives ' + nf(+out[j].toFixed(3))) + ', but this table has ' + nf(it.ys[j]) + '.';
  }
}));

// Card 13: x^3 against 2^x, from x = 6 up to x = upto. Columns past `known` show a question mark.
const raceTable = (upto, known, hl) => {
  const xs = []; for (let x = 6; x <= upto; x++) xs.push(x);
  return rowsTable([[X].concat(xs), [mx('x^3')].concat(xs.map(x => x <= known ? x * x * x : '?')), [mx('2^x')].concat(xs.map(x => x <= known ? Math.pow(2, x) : '?'))], hl);
};
const raceBlanks = (ctl, n, ctx) => makeBlanks(ctl, '<span class="ff-b2">' + mx(n + '^3 =') + ' {}</span><span class="ff-b2">' + mx('2^' + n + ' =') + ' {}</span>', ctx,
  [n + ' cubed', '2 to the power of ' + n]);
// Feedback for the two boxes at x = n. v: what was typed; marks the wrong boxes on bl.
function raceCheck(n, v, bl) {
  const cube = n * n * n, pow = Math.pow(2, n), prev = pow / 2, okA = v[0] === cube, okB = v[1] === pow;
  if (okA && okB) return true;
  bl.mark('bad', [okA ? -1 : 0, okB ? -1 : 1]);
  if (isNaN(v[0]) || isNaN(v[1])) return 'Type a whole number in each box, using digits only.';
  if (v[0] === 3 * n) return 3 * n + ' is ' + mx(n + ' × 3') + '. But ' + mx(n + '^3') + ' means ' + mx(n + ' × ' + n + ' × ' + n) + '. Start from ' + mx(n + ' × ' + n + ' = ' + n * n) + '.';
  if (v[0] === n * n) return n * n + ' is ' + mx(n + ' × ' + n) + ', which is ' + mx(n + '^2') + '. Multiply by ' + n + ' once more.';
  if (v[1] === 2 * n) return 2 * n + ' is ' + mx('2 × ' + n) + '. But ' + mx('2^' + n) + ' is not ' + mx('2 × ' + n) + ': it is ' + n + ' twos multiplied together. The table shows ' + mx('2^' + (n - 1) + ' = ' + prev) + ', and one more 2 doubles it.';
  if (v[1] === n * n) return n * n + ' is ' + mx(n + '^2') + '. In ' + mx('2^' + n) + ' the 2 is the number being multiplied. Double ' + mx('2^' + (n - 1) + ' = ' + prev) + '.';
  if (okA) return mx(n + '^3') + ' is right. For ' + mx('2^' + n) + ', double ' + mx('2^' + (n - 1)) + ', which the table shows is ' + prev + '.';
  if (okB) return mx('2^' + n) + ' is right. For ' + mx(n + '^3') + ', work out ' + mx(n + ' × ' + n + ' = ' + n * n) + ', then multiply that by ' + n + '.';
  return 'For the first box, work out ' + mx(n + ' × ' + n) + ', then multiply the result by ' + n + '. For the second, double ' + mx('2^' + (n - 1) + ' = ' + prev) + '.';
}

// Card 14: four graphs and four rules. clue and at make the hint when a rule is matched to the wrong graph.
const MBOX = { x: [-4, 4], y: [-4, 5] };
const GRAPHS = [
  { n: 'A', fn: FN.half, pts: [{ p: [0, 1], c: '', t: '(0, 1)', dx: 10, dy: -9 }, { p: [-2, 4], c: '', t: '(−2, 4)', dx: 10, dy: -3 }], clue: 'passes through ' + pt([-2, 4]), at: -2 },
  { n: 'B', fn: FN.cube, pts: [{ p: [0, 0], c: '', t: '(0, 0)', dx: 10, dy: 17 }], clue: 'passes through ' + pt([0, 0]), at: 0 },
  { n: 'C', fn: FN.rec, pts: [{ p: [1, 1], c: '', t: '(1, 1)', dx: 10, dy: -9 }, { p: [-1, -1], c: '', t: '(−1, −1)', dx: -10, dy: 18 }], clue: 'is in two separate pieces, with no point on the ' + Y + '-axis', at: 0 },
  { n: 'D', fn: FN.exp, pts: [{ p: [0, 1], c: '', t: '(0, 1)', dx: -10, dy: -9 }, { p: [2, 4], c: '', t: '(2, 4)', dx: -10, dy: -3 }], clue: 'passes through ' + pt([2, 4]), at: 2 }
];
const graphPic = G => pic(MBOX, 'Graph ' + G.n + '.', pl => pl.under(curve(pl, G.fn.f)), { fixed: G.pts });
const MATCH = [[FN.exp, 3], [FN.rec, 2], [FN.cube, 1], [FN.half, 0]].map(r => ({
  html: '<span class="ff-rl">' + rule(r[0]) + '</span>', want: r[1],
  hint(g) { const G = GRAPHS[g]; return 'Graph ' + G.n + ' ' + G.clue + '. What does this rule give at ' + mx('x = ' + nf(G.at)) + '?'; }
}));

/* ---------- cards ---------- */
const cards = [

/* 1 */ {
  prompt: 'Four machines, four hidden rules. Feed each one 0, 1 and 4. Which machine gets stuck?',
  sub: 'Savings that double and a pizza shared between friends follow different kinds of rules. Pick a machine with A to D, then tap a number or drag it in.',
  why: () => whyBox(resHTML(fullRes(), STUCK), null, [
    'Machines A, C and D gave an output for all three inputs. Machine B gave 1 and 0.25, but nothing at all for 0.',
    'A machine does the same thing every time, so its outputs are clues to its rule. The four rows are very different: each machine hides a different kind of rule.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="ff-duo"><div class="ff-mc"></div><div class="ff-live" aria-live="polite"></div></div>');
    stage.append(duo);
    const mcBox = duo.children[0], resBox = duo.children[1];
    const res = MACH.map(() => ({}));
    let cur = 0, locked = false;
    const tabs = h('<div class="ff-tabs"><span>Machine</span><div class="yn" role="group" aria-label="Choose a machine">' +
      MACH.map(M => '<button type="button" aria-pressed="false" aria-label="Machine ' + M.n + '">' + M.n + '</button>').join('') + '</div></div>');
    mcBox.append(tabs);
    const tb = [...tabs.querySelectorAll('button')];
    const draw = () => { tb.forEach((b, m) => b.setAttribute('aria-pressed', m === cur)); resBox.innerHTML = resHTML(res, cur); };
    const mc = makeMachine(mcBox, n => outOf(cur, n), (n, v, m) => { res[m][n] = v; draw(); });
    tb.forEach((b, m) => { b.onclick = () => { if (locked || m === cur) return; cur = m; mc.still(null, null); draw(); }; });
    draw();
    const tray = feedTray(ctl, mc, INS, () => cur);
    const ch = makeChoices(ctl, MACH.map(M => 'Machine ' + M.n), ctx);
    ch.node.classList.add('ff-four');
    return {
      check() {
        const s = ch.sel()[0], M = MACH[s], miss = INS.filter(n => !(n in res[s]));
        if (s === STUCK) {
          if (0 in res[s]) return true;
          return 'You have not fed 0 into machine ' + M.n + ' yet. Test all three numbers before you decide.';
        }
        ch.mark(s, 'bad');
        if (miss.length) return 'Machine ' + M.n + ' has not been fed ' + andList(miss) + ' yet. Feed it all three numbers, then read along its row of the table.';
        return 'Machine ' + M.n + ' turned 0, 1 and 4 into ' + andList(INS.map(n => nf(res[s][n]))) + ': an output every time. Look for a row with a gap the machine could not fill.';
      },
      win: () => 'Machine B. It turned 1 into 1 and 4 into 0.25, but it had no output for 0. Each machine hides a different kind of rule, and this lesson opens all four.',
      won() { locked = true; tray.lock(); ch.mark(STUCK, 'good'); ch.lock(); },
      solve() { INS.forEach(n => { res[STUCK][n] = outOf(STUCK, n); }); cur = STUCK; mc.still(null, null); draw(); ch.set([STUCK]); }
    };
  }
},

/* 2 */ {
  prompt: 'Machine B uses the rule ' + mx('y = 1/x') + '. Which row shows its outputs for ' + mx('x = 1') + ', 2 and 4?',
  sub: 'You saw it turn 1 into 1 and 4 into 0.25.',
  why: () => whyBox(workTable([X, mx('1 ÷ x'), Y], [[1, '1 ÷ 1', 1], [2, '1 ÷ 2', 0.5], [4, '1 ÷ 4', 0.25]], 2), null, [
    'The fraction bar means divide, so ' + mx('1/x') + ' is ' + mx('1 ÷ x') + '. One half is 0.5 and one quarter is 0.25.',
    'Each time ' + X + ' doubles, ' + Y + ' halves. Sharing 1 between more gives each a smaller part.'
  ]),
  build(stage, ctl, ctx) {
    const show = liveTable(stage);
    show(stillTable([1, 2, 4], ['?', '?', '?']));
    const ch = makeChoices(ctl, ['1, 2, 4', '1, 0.5, 0.25', '1, 0.2, 0.4', '0, −1, −3'].map(t => '<span class="m">' + t + '</span>'), ctx);
    ch.node.classList.add('ff-four');
    const why = [
      'Those are the inputs again. The rule divides 1 by the input. Is ' + mx('1 ÷ 2') + ' equal to 2?',
      '',
      mx('1 ÷ 2') + ' is one half. Is one half written as 0.2? Think of half of 1.0.',
      'Those come from taking away: ' + mx('1 − 1') + ', ' + mx('1 − 2') + ' and ' + mx('1 − 4') + '. The fraction bar in the rule means divide.'
    ];
    return {
      show,
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '1, 0.5, 0.25. The fraction bar means divide: ' + mx('1 ÷ 2 = 0.5') + ' and ' + mx('1 ÷ 4 = 0.25') + '. As ' + X + ' gets bigger, ' + Y + ' gets smaller.',
      won() { ch.mark(1, 'good'); ch.lock(); show(stillTable([1, 2, 4], [1, 0.5, 0.25])); },
      solve() { ch.set([1]); },
      recap: () => 'For ' + mx('x = 1') + ', 2 and 4, the rule ' + mx('y = 1/x') + ' gives 1, 0.5 and 0.25.'
    };
  },
  then: {
    prompt: 'Why did the machine have no output for ' + mx('x = 0') + '?',
    why: () => whyBox(workTable([X, mx('1 ÷ x'), 'Check by multiplying'], [[4, 0.25, '0.25 × 4 = 1'], [2, 0.5, '0.5 × 2 = 1'], [1, 1, '1 × 1 = 1'], [0, NONE, '? × 0 = 1']], 1), null, [
      'A division can be checked by multiplying: ' + mx('1 ÷ 4 = 0.25') + ' because ' + mx('0.25 × 4 = 1') + '.',
      mx('1 ÷ 0') + ' would need a number that makes 1 when it is multiplied by 0. Every number times 0 is 0, so there is no such number and no output.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.show(stillTable([0, 1, 2, 4], ['?', 1, 0.5, 0.25]));
      const ch = makeChoices(ctl, [
        mx('1 ÷ 0') + ' is 0, and the machine does not show 0',
        'No number is the answer to ' + mx('1 ÷ 0') + ', so there is nothing to give out',
        mx('1 ÷ 0') + ' is 1, and the machine had already given out 1',
        'The answer is a number too big for the machine to show'
      ], ctx);
      ch.node.classList.add('ff-txt');
      const why = [
        'Check it by multiplying. If ' + mx('1 ÷ 0') + ' were 0, then ' + mx('0 × 0') + ' would have to be 1. Is it?',
        '',
        'Check it by multiplying. If ' + mx('1 ÷ 0') + ' were 1, then ' + mx('1 × 0') + ' would have to be 1. Is it?',
        'Inputs close to 0 do give big outputs: ' + mx('1 ÷ 0.1 = 10') + ' and ' + mx('1 ÷ 0.01 = 100') + '. But is there any number, however big, that makes 1 when it is multiplied by 0?'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => 'You cannot divide by 0: no number times 0 makes 1. So ' + mx('y = 1/x') + ' has no output, and no point on its graph, where ' + mx('x = 0') + '.',
        won() { ch.mark(1, 'good'); ch.lock(); p1.show(stillTable([0, 1, 2, 4], [NONE, 1, 0.5, 0.25], 0)); },
        solve() { ch.set([1]); }
      };
    }
  }
},

/* 3 */ {
  prompt: 'Which graph shows ' + mx('y = 1/x') + '?',
  sub: 'Use what you found: ' + mx('x = 0') + ' has no output. Try a negative input too, such as ' + mx('x = −2') + '.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [1, 1], c: '', t: '(1, 1)' }, { p: [2, 0.5], c: '' }, { p: [4, 0.25], c: '' }, { p: [-1, -1], c: '', t: '(−1, −1)', dx: -10, dy: 18 }, { p: [-2, -0.5], c: '' }, { p: [-4, -0.25], c: '' }] }, BOX4),
    pl => pl.under(curve(pl, FN.rec.f))), 13, [
    'A positive ' + X + ' gives a positive ' + Y + ', and a negative ' + X + ' gives a negative ' + Y + ': ' + mx('1 ÷ −2 = −0.5') + '. That makes two branches.',
    'There is no point where ' + mx('x = 0') + ', and ' + mx('1 ÷ x') + ' is never 0: even ' + mx('1 ÷ 100') + ' is 0.01. So the branches get close to the axes but never touch them.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const g = x => 5 / (x + 1) - 1;                       // a look-alike that ends on both axes
    const ch = makeChoices(ctl, [
      pic(BOX4, 'Two curves that each end on the two axes.', pl => pl.under(curve(pl, g, '', 0, 4) + curve(pl, x => -g(-x), '', -4, 0))) + '<span>Two curves that end on the axes</span>',
      pic(BOX4, 'One curve on the right-hand side only.', pl => pl.under(curve(pl, FN.rec.f, '', 0, 4))) + '<span>One curve, on the right-hand side only</span>',
      pic(BOX4, 'Two separate curves that do not touch the axes.', pl => pl.under(curve(pl, FN.rec.f))) + '<span>Two separate curves that never touch the axes</span>',
      pic(BOX4, 'One curve joined across the y-axis.', pl => pl.under(curve(pl, FN.rec.f) + '<path class="gq-cv" d="M' + pl.X(-0.25) + ' ' + pl.Y(-4) + 'L' + pl.X(0.25) + ' ' + pl.Y(4) + '"/>')) + '<span>One curve, joined across the ' + Y + '-axis</span>'
    ], ctx);
    ch.node.classList.add('ff-four', 'gq-pics');
    const why = [
      'This graph touches the ' + Y + '-axis, where ' + mx('x = 0') + ', and the ' + X + '-axis, where ' + mx('y = 0') + '. Does the rule have an output at ' + mx('x = 0') + '? Can 1 divided by a number ever equal 0?',
      'This graph has nothing to the left of the ' + Y + '-axis. Work out ' + mx('1 ÷ −2') + '. Is there an output? What sign does it have?',
      '',
      'This graph crosses the ' + Y + '-axis. Every point on the ' + Y + '-axis has ' + mx('x = 0') + '. What did the machine do with 0?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Two separate curves. Nothing is plotted at ' + mx('x = 0') + ', so the graph never meets the ' + Y + '-axis. And ' + mx('1 ÷ x') + ' is never 0, so it never meets the ' + X + '-axis either.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The graph of ' + mx('y = 1/x') + ' is called a <b>hyperbola</b>. Its two separate curves are its <b>branches</b>.',
  sub: 'The branches get closer and closer to the axes without ever touching them, because ' + X + ' cannot be 0 and ' + Y + ' is never 0.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillPlane(Object.assign({ fixed: dots([[1, 1], [-1, -1]]), label: 'The hyperbola y = 1 over x.' }, BOX4), pl => {
      pl.under(curve(pl, FN.rec.f));
      pl.over(note(pl, 1.5, 2.2, 'branch') + note(pl, -1.5, -2, 'branch', 'end'));
    }) + '</div>'));
  }
},

/* 4 */ {
  prompt: 'Machine D uses the rule ' + mx('y = √x') + '. Complete its table of values.',
  sub: mx('√x') + ' is the number, 0 or bigger, that makes ' + X + ' when it is multiplied by itself. So ' + mx('√4 = 2') + ', because ' + mx('2 × 2 = 4') + '.',
  why: () => whyBox(workTable([X, 'Because', Y], [[0, '0 × 0 = 0', 0], [1, '1 × 1 = 1', 1], [4, '2 × 2 = 4', 2], [9, '3 × 3 = 9', 3], [16, '4 × 4 = 16', 4]], 2), null, [
    mx('√9 = 3') + ' because ' + mx('3 × 3 = 9') + ', and ' + mx('√16 = 4') + ' because ' + mx('4 × 4 = 16') + '. A square root undoes squaring.',
    'The inputs 0, 1, 4, 9, 16 jump by more each time, while the outputs only climb by 1. The graph keeps rising, but more and more slowly.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="ff-duo"></div>');
    stage.append(duo);
    const xs = P_ROOT.map(p => p[0]);
    const tb = makeTable(duo, xs, { 0: 0, 1: 1, 2: 2 }, ctx, { heads: HEADS, name: 'y when x is' });
    const pl = makePlane(duo, Object.assign({ still: true, h: 'min(12.5rem,29vh)', fixed: dots(P_ROOT.slice(0, 3)), label: 'Points from the table of y = the square root of x.' }, ROOT));
    return {
      pl,
      check() {
        const v = tb.vals(), want = [3, 4], ask = [9, 16];
        const empty = [0, 1].filter(k => isNaN(v[k]));
        if (empty.length) { empty.forEach(k => tb.mark(k, 'bad')); return INT; }
        const bad = [0, 1].filter(k => v[k] !== want[k]);
        if (!bad.length) return true;
        bad.forEach(k => tb.mark(k, 'bad'));
        const k = bad[0], x = ask[k];
        if (v[k] === x * x) return v[k] + ' is ' + mx(x + ' × ' + x) + ': that is squaring. The square root goes the other way. Which number, multiplied by itself, makes ' + x + '?';
        if (k === 1 && v[k] === 8) return '8 is half of 16, but a square root is not a half. Test it: is ' + mx('8 × 8') + ' equal to 16?';
        if (v[k] === -want[k]) return 'It is true that ' + mx(nf(v[k]) + ' × ' + nf(v[k]) + ' = ' + x) + '. But the square root sign means the answer that is 0 or bigger.';
        return 'Check ' + mx('x = ' + x) + '. Test your answer by multiplying it by itself: ' + mx(nf(v[k]) + ' × ' + nf(v[k]) + ' = ' + v[k] * v[k]) + ', not ' + x + '.';
      },
      win: () => '3 and 4, because ' + mx('3 × 3 = 9') + ' and ' + mx('4 × 4 = 16') + '. The points are now on the grid: they rise, but more slowly each time.',
      won() { [0, 1].forEach(k => tb.mark(k, 'good')); tb.lock(); pl.fixed.push({ p: [9, 3], c: 'ok' }, { p: [16, 4], c: 'ok' }); pl.redraw(); },
      solve() { tb.set([3, 4]); },
      recap: () => mx('√9 = 3') + ' and ' + mx('√16 = 4') + ', because ' + mx('3 × 3 = 9') + ' and ' + mx('4 × 4 = 16') + '.'
    };
  },
  then: {
    prompt: 'What does the machine do with ' + mx('x = −4') + '?',
    why: () => whyBox(stillPlane(Object.assign({ fixed: dots(P_ROOT) }, ROOT), pl => { pl.under(curve(pl, FN.sqrt.f)); pl.over(note(pl, -2, 2.4, 'nothing here', 'middle')); }), 17, [
      mx('2 × 2 = 4') + ' and ' + mx('−2 × −2 = 4') + ' as well. Any number times itself is 0 or more, so no number squares to −4.',
      'So ' + mx('y = √x') + ' only takes ' + X + '-values of 0 or more. Its graph starts at ' + pt([0, 0]) + ' and has nothing to the left of the ' + Y + '-axis.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ch = makeChoices(ctl, [
        'It gives −2',
        'It gives 2',
        'No output: no number times itself makes −4',
        'It gives −16'
      ], ctx);
      const why = [
        'Test it: ' + mx('−2 × −2') + ' is a negative times a negative. Does that make −4?',
        'Test it: ' + mx('2 × 2 = 4') + ', not −4. Is there any number that makes a negative number when it is multiplied by itself?',
        '',
        '−16 is ' + mx('−4 × 4') + '. The square root asks a different question: which number, multiplied by itself, makes −4?'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => 'No output. A positive times a positive is positive, and so is a negative times a negative, so nothing squares to −4. The graph of ' + mx('y = √x') + ' starts at ' + pt([0, 0]) + ' and only goes right.',
        won() { ch.mark(2, 'good'); ch.lock(); p1.pl.under(curve(p1.pl, FN.sqrt.f)); },
        solve() { ch.set([2]); }
      };
    }
  }
},

/* 5 */ {
  prompt: 'Machine C uses the rule ' + mx('y = x^3') + '. Complete its table of values.',
  sub: mx('x^3') + ' means ' + mx('x × x × x') + ': three lots of ' + X + ' multiplied together.',
  why: () => whyBox(workTable([X, mx('x × x × x'), Y], [
      ['−2', '−2 × −2 × −2 = 4 × −2', '−8'], ['−1', '−1 × −1 × −1 = 1 × −1', '−1'], [0, '0 × 0 × 0', 0], [1, '1 × 1 × 1', 1], [2, '2 × 2 × 2 = 4 × 2', 8]], 2), null, [
    'Multiply two at a time: ' + mx('−2 × −2 = 4') + ', then ' + mx('4 × −2 = −8') + '. A positive times a negative is negative.',
    'Squaring uses two negatives, which make a positive. Cubing uses three, and the third one turns the answer negative again.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="ff-duo"></div>');
    stage.append(duo);
    const xs = P_CUBE.map(p => p[0]), ask = [0, 1, 4], want = ask.map(i => P_CUBE[i][1]);
    const tb = makeTable(duo, xs, { 2: 0, 3: 1 }, ctx, { heads: HEADS, name: 'y when x is' });
    const pl = makePlane(duo, Object.assign({ still: true, h: 'min(13rem,30vh)', fixed: dots([[0, 0], [1, 1]]), label: 'Points from the table of y = x cubed.' }, CUBE));
    return {
      check() {
        const v = tb.vals(), x = k => xs[ask[k]];
        const empty = [0, 1, 2].filter(k => isNaN(v[k]));
        if (empty.length) { empty.forEach(k => tb.mark(k, 'bad')); return INT; }
        const bad = [0, 1, 2].filter(k => v[k] !== want[k]);
        if (!bad.length) return true;
        bad.forEach(k => tb.mark(k, 'bad'));
        if (bad.length > 1 && bad.every(k => v[k] === 3 * x(k))) return 'Those are ' + mx('3 × x') + '. But ' + mx('x^3') + ' means ' + mx('x × x × x') + ': the number is multiplied by itself, not by 3.';
        if (bad.length > 1 && [0, 1, 2].every(k => v[k] === x(k) * x(k))) return 'Those are the values of ' + mx('x^2') + '. For ' + mx('x^3') + ', multiply each one by ' + X + ' once more, and watch the sign.';
        const neg = bad.find(k => x(k) < 0 && v[k] === -want[k]);
        if (neg != null) { const n = nf(x(neg)), sq = x(neg) * x(neg); return 'Look at ' + mx('x = ' + n) + '. ' + mx('(' + n + ')^3') + ' means ' + mx(n + ' × ' + n + ' × ' + n) + '. The first two make ' + sq + '. What sign does ' + mx(sq + ' × ' + n) + ' have?'; }
        const k = bad[0], n = nf(x(k));
        return 'Check ' + mx('x = ' + n) + '. Work out ' + mx(n + ' × ' + n) + ' first, then multiply the result by ' + n + (x(k) < 0 ? ', keeping track of the sign.' : '.');
      },
      win: () => '−8, −1, 0, 1, 8. Three negatives multiplied together make a negative: ' + mx('−2 × −2 × −2 = 4 × −2 = −8') + '. Unlike ' + mx('x^2') + ', a negative ' + X + ' gives a negative ' + Y + '.',
      won() {
        [0, 1, 2].forEach(k => tb.mark(k, 'good')); tb.lock();
        pl.fixed.push({ p: [-2, -8], c: 'ok' }, { p: [-1, -1], c: 'ok' }, { p: [2, 8], c: 'ok' }); pl.redraw();
        pl.under(curve(pl, FN.cube.f));
      },
      solve() { tb.set(want); }
    };
  }
},

/* 6 */ {
  prompt: 'On ' + mx('y = x^2') + ', the input ' + mx('x = −5') + ' gives 25. What does ' + mx('y = x^3') + ' give at ' + mx('x = −5') + '?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [-2, 4], c: 'v', t: '(−2, 4)', dx: 10, dy: -9 }, { p: [-2, -8], c: 'b', t: '(−2, −8)', dx: 10, dy: 5 }] }, CUBE),
    pl => pl.under(curve(pl, x => x * x, 'v') + curve(pl, FN.cube.f))), 12, [
    mx('−5 × −5 = 25') + ', then ' + mx('25 × −5 = −125') + '. The third −5 makes the answer negative.',
    'The picture shows the same thing at ' + mx('x = −2') + ': ' + mx('x^2') + ' (purple) gives 4, above the ' + X + '-axis, while ' + mx('x^3') + ' gives −8, below it.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(14.5rem,33vh)', label: 'The graphs of y = x cubed, in blue, and y = x squared, in purple.' }, CUBE));
    pl.under(curve(pl, x => x * x, 'v') + curve(pl, FN.cube.f));
    pl.over(note(pl, -1.8, 6.4, 'y = x²', 'start', 'ff-nv') + note(pl, 0.4, -6, 'y = x³', 'start', 'ff-nb'));
    const bl = makeBlanks(ctl, '<span>At</span> ' + mx('x = −5') + '<span>,</span> ' + mx('y = x^3') + ' <span>gives</span> {}', ctx, ['y-value']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === -125) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number. Start a negative number with a minus sign.';
        if (v === 125) return 'The size is right. ' + mx('(−5)^3') + ' means ' + mx('−5 × −5 × −5') + '. The first two make 25. What sign does ' + mx('25 × −5') + ' have?';
        if (Math.abs(v) === 15) return '15 is ' + mx('3 × 5') + '. But ' + mx('x^3') + ' means ' + mx('x × x × x') + ', so start with ' + mx('−5 × −5') + '.';
        if (Math.abs(v) === 25) return 'That is the size of ' + mx('(−5)^2') + '. Cubing multiplies by −5 one more time.';
        if (Math.abs(v) === 75) return '75 is ' + mx('25 × 3') + '. Multiply 25 by −5, not by 3.';
        return 'Work out ' + mx('−5 × −5') + ' first, then multiply the result by −5. Keep track of the sign.';
      },
      win: () => '−125: ' + mx('−5 × −5 = 25') + ', then ' + mx('25 × −5 = −125') + '. Left of the ' + Y + '-axis, ' + mx('y = x^3') + ' drops below the ' + X + '-axis, while ' + mx('y = x^2') + ' (purple) stays above it.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([-125]); }
    };
  }
},

/* 7 */ {
  prompt: 'Machine A uses the rule ' + mx('y = 2^x') + '. Complete its table of values.',
  sub: mx('2^x') + ' means ' + X + ' twos multiplied together, so ' + mx('2^3') + ' is ' + mx('2 × 2 × 2') + '.',
  why: () => whyBox(workTable([X, mx('2^x'), Y], [[0, 'half of 2', 1], [1, '2', 2], [2, '2 × 2', 4], [3, '2 × 2 × 2', 8], [4, '2 × 2 × 2 × 2', 16]], 2), null, [
    'The index counts the twos: ' + mx('2^4 = 2 × 2 × 2 × 2 = 16') + '. Each extra 2 doubles the output, and going back a step halves it, so ' + mx('2^0') + ' is half of 2, which is 1.',
    mx('2x') + ' is a different rule. It adds 2 at each step and would give 0, 2, 4, 6, 8.'
  ]),
  build(stage, ctl, ctx) {
    const xs = [0, 1, 2, 3, 4], want = [1, 8, 16];
    const tb = makeTable(stage, xs, { 1: 2, 2: 4 }, ctx, { heads: HEADS, name: 'y when x is' });
    return {
      check() {
        const v = tb.vals();
        const empty = [0, 1, 2].filter(k => isNaN(v[k]));
        if (empty.length) { empty.forEach(k => tb.mark(k, 'bad')); return 'Fill every box with a whole number.'; }
        const bad = [0, 1, 2].filter(k => v[k] !== want[k]);
        if (!bad.length) return true;
        bad.forEach(k => tb.mark(k, 'bad'));
        if (v[1] === 6) return '6 is ' + mx('2 × 3') + '. But ' + mx('2^x') + ' is not ' + mx('2x') + ': ' + mx('2^3') + ' means ' + mx('2 × 2 × 2') + '. The two rules happen to agree at ' + mx('x = 1') + ' and ' + mx('x = 2') + ', and nowhere else.';
        if (v[1] === 9) return '9 is ' + mx('3 × 3') + ', which is ' + mx('3^2') + '. In ' + mx('2^3') + ' the 2 is the number being multiplied, and the 3 says how many twos there are.';
        if (bad[0] === 0) return 'Look at ' + mx('x = 0') + '. Read the table from right to left: 4, then 2. What happens to ' + Y + ' at each step to the left? Do the same thing once more.';
        if (bad[0] === 1) return 'Check ' + mx('x = 3') + '. Each step to the right puts in one more 2, which doubles the output: 2, then 4, then what?';
        return 'Check ' + mx('x = 4') + '. It has one more 2 than ' + mx('2^3') + ', so double the output for ' + mx('x = 3') + '.';
      },
      win: () => '1, 2, 4, 8, 16. Each step to the right doubles ' + Y + '. Each step to the left halves it, so ' + mx('2^0') + ' is half of 2, which is 1.',
      won() { [0, 1, 2].forEach(k => tb.mark(k, 'good')); tb.lock(); },
      solve() { tb.set(want); }
    };
  }
},

/* 8 */ {
  prompt: 'Keep the pattern going to the left. What is ' + mx('2^x') + ' when ' + mx('x = −1') + '?',
  why: () => whyBox(stillTable([-3, -2, -1, 0, 1, 2], [0.125, 0.25, 0.5, 1, 2, 4], 2), null, [
    'Each step to the left halves ' + Y + ': 4, 2, 1, then 0.5, 0.25, 0.125. So ' + mx('2^−1') + ' is 0.5.',
    'Half of a positive number is still positive. So ' + mx('2^x') + ' gets closer and closer to 0 but is never 0, and never negative.'
  ]),
  build(stage, ctl, ctx) {
    const show = liveTable(stage);
    show(stillTable([-1, 0, 1, 2, 3], ['?', 1, 2, 4, 8]));
    const ch = makeChoices(ctl, ['−2', '0', '0.5', '−1'].map(t => '<span class="m">' + t + '</span>'), ctx);
    ch.node.classList.add('ff-four');
    const why = [
      '−2 is ' + mx('2 × −1') + '. But ' + mx('2^x') + ' is not ' + mx('2x') + '. Follow the table instead: what happens to ' + Y + ' at each step to the left?',
      'Each step to the left halves ' + Y + ': 4, 2, 1. Is half of 1 equal to 0?',
      '',
      'The table is not counting down by 1: from 4 to 2 is a drop of 2, and from 2 to 1 is a drop of 1. What is done to ' + Y + ' at each step to the left?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '0.5. Each step to the left halves ' + Y + ', and half of 1 is 0.5. A negative index gives a small positive number, not a negative one.',
      won() { ch.mark(2, 'good'); ch.lock(); show(stillTable([-1, 0, 1, 2, 3], [0.5, 1, 2, 4, 8], 0)); },
      solve() { ch.set([2]); }
    };
  }
},

/* 9 */ {
  prompt: 'Which graph shows ' + mx('y = 2^x') + '?',
  sub: 'Each graph has a dot where it crosses the ' + Y + '-axis.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [0, 1], c: 'b', t: '(0, 1)', dx: -10, dy: -9 }, { p: [3, 8], c: 'b', t: '(3, 8)', dx: -10, dy: 4 }, { p: [3, 6], c: 'v', t: '(3, 6)', dx: 10, dy: 5 }] }, EXPO, { x: [-4, 5] }),
    pl => pl.under(curve(pl, x => 2 * x, 'v') + curve(pl, FN.exp.f))), 12, [
    mx('y = 2^x') + ' crosses the ' + Y + '-axis at ' + pt([0, 1]) + ', because ' + mx('2^0 = 1') + '. The line ' + mx('y = 2x') + ' (purple) goes through ' + pt([0, 0]) + ' instead.',
    'The line adds 2 at each step. The curve doubles at each step, so it bends upwards. To the left it halves, flattening towards the ' + X + '-axis without ever reaching 0.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [
      pic(EXPO, 'A straight line through the origin.', pl => pl.under(curve(pl, x => 2 * x)), { fixed: dots([[0, 0]]) }) + '<span>A straight line through ' + pt([0, 0]) + '</span>',
      pic(EXPO, 'A curve through (0, 1) that stays above the x-axis and gets steeper.', pl => pl.under(curve(pl, FN.exp.f)), { fixed: dots([[0, 1]]) }) + '<span>A curve through ' + pt([0, 1]) + ' that stays above the ' + X + '-axis</span>',
      pic(EXPO, 'A curve through (0, −1) that is below the x-axis on the left.', pl => pl.under(curve(pl, x => Math.pow(2, x) - 2)), { fixed: dots([[0, -1]]) }) + '<span>A curve through ' + pt([0, -1]) + ' that dips below the ' + X + '-axis</span>'
    ], ctx);
    ch.node.classList.add('ff-three', 'gq-pics');
    const why = [
      'This straight line is ' + mx('y = 2x') + ': it passes through ' + pt([0, 0]) + ' and climbs by 2 at every step. What is ' + mx('2^0') + '? Does ' + mx('2^x') + ' climb by the same amount each step?',
      '',
      'On the left this curve is below the ' + X + '-axis, where ' + Y + ' is negative. Going left, ' + mx('2^x') + ' halves: 1, 0.5, 0.25. Can halving ever reach 0, or go below it?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'The curve through ' + pt([0, 1]) + ': its ' + Y + '-intercept is 1, because ' + mx('2^0 = 1') + '. It doubles at each step right, so it gets steeper. To the left it halves, getting close to the ' + X + '-axis without touching it: ' + mx('2^x') + ' is never 0.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A rule with ' + X + ' in the index, like ' + mx('y = 2^x') + ', is called <b>exponential</b>.',
  sub: 'Each step of 1 in ' + X + ' multiplies ' + Y + ' by the same number. Here it doubles: 1, 2, 4, 8.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillPlane({ x: [-4, 4], y: [-1, 9], label: 'The exponential curve y = 2 to the power of x.',
      fixed: [{ p: [0, 1], c: '', t: '(0, 1)', dx: -10, dy: -9 }, { p: [1, 2], c: '' }, { p: [2, 4], c: '' }, { p: [3, 8], c: '', t: '(3, 8)', dx: -10, dy: 4 }] },
      pl => pl.under(curve(pl, FN.exp.f))) + '</div>'));
  }
},

/* 10 */ {
  prompt: 'In ' + mx('y = (1/2)^x') + ' the number being multiplied is ' + mx('1/2') + '. Complete its table.',
  sub: mx('(1/2)^3') + ' means ' + mx('1/2 × 1/2 × 1/2') + '. Type the bottom number of each fraction.',
  why: () => whyBox(stillPlane({ x: [-3, 4], y: [-1, 8], fixed: [{ p: [0, 1], c: 'ok' }, { p: [1, 0.5], c: 'b' }, { p: [2, 0.25], c: 'b' }, { p: [3, 0.125], c: 'b' }] },
    pl => pl.under(curve(pl, FN.exp.f, 'v') + curve(pl, FN.half.f))), 12, [
    'Each extra ' + mx('1/2') + ' halves the output, and halving a fraction doubles its bottom number: ' + mx('1/4') + ', then ' + mx('1/8') + ', then ' + mx('1/16') + '.',
    'The graph falls towards the ' + X + '-axis but never touches it. It is the mirror image of ' + mx('y = 2^x') + ' (purple), and both pass through ' + pt([0, 1]) + '.'
  ]),
  build(stage, ctl, ctx) {
    const show = liveTable(stage);
    const xs = [0, 1, 2, 3, 4];
    show(stillTable(xs, [1, mx('1/2'), mx('1/4'), '?', '?']));
    const box = x => '<span class="ff-b2">' + mx('x = ' + x + ':') + ' ' + mx('y =') + ' <span class="ff-fr"><span>1</span><span>{}</span></span></span>';
    const bl = makeBlanks(ctl, box(3) + box(4), ctx, ['Bottom number of the fraction when x is 3', 'Bottom number of the fraction when x is 4']);
    return {
      check() {
        const v = bl.vals();
        if (v[0] === 8 && v[1] === 16) return true;
        bl.mark('bad', [v[0] === 8 ? -1 : 0, v[1] === 16 ? -1 : 1]);
        if (isNaN(v[0]) || isNaN(v[1])) return 'Type a whole number in each box, using digits only.';
        if (v[0] === 6) return '6 is ' + mx('2 × 3') + '. But the index is not multiplied: it counts how many halves are multiplied together. The table shows ' + mx('(1/2)^2') + ' is ' + mx('1/4') + '. What is half of that?';
        if (v[0] === 8) return mx('x = 3') + ' is right. For ' + mx('x = 4') + ', multiply by ' + mx('1/2') + ' once more: what is half of ' + mx('1/8') + '?';
        return 'Each step halves the output: 1, ' + mx('1/2') + ', ' + mx('1/4') + '. Halving a fraction doubles its bottom number. What is half of ' + mx('1/4') + '?';
      },
      win: () => mx('1/8') + ' and ' + mx('1/16') + '. Each step multiplies by ' + mx('1/2') + ', so the outputs halve. Like ' + mx('2^x') + ', this rule gives 1 at ' + mx('x = 0') + ' and is never 0, but it shrinks instead of growing.',
      won() { bl.mark('good'); bl.lock(); show(stillTable(xs, [1, mx('1/2'), mx('1/4'), mx('1/8'), mx('1/16')])); },
      solve() { bl.set([8, 16]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Rules of the same kind make a <b>family</b>, and each family has its own shape of graph.',
  sub: 'The shape shows how the family behaves: where it has outputs, whether it can be negative, and how quickly it grows or shrinks.',
  show(stage) { stage.append(h(famRow([FN.rec, FN.sqrt, FN.cube, FN.exp, FN.half]))); }
},

/* 11 */ {
  prompt: 'Sort each table into its family.',
  sub: 'Test a rule on one column. If the rule gives something else, that rule is out.',
  why: () => whyBox(workTable(['Table', 'A good test', 'Rule'], [
      ['A', '0 → 1, then it doubles', rule(FN.exp)], ['B', '−2 → −8 and 3 → 27', rule(FN.cube)], ['C', '2 → 0.5 and 4 → 0.25', rule(FN.rec)], ['D', '4 → 2 and 9 → 3', rule(FN.sqrt)]], 2), null, [
    'A doubles at each step and starts at 1. B keeps the sign of its input: ' + mx('−2 × −2 × −2 = −8') + '.',
    'C shrinks as ' + X + ' grows: ' + mx('1 ÷ 4 = 0.25') + '. D undoes squaring: ' + mx('3 × 3 = 9') + ', so 9 gives 3.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const so = makePick(ctl, SORT, SORT_RULES.map(F => ({ html: mx(F.tex), say: F.say })), ctx, { cls: 'ff-sort', row: 'ff-srow', name: 'Rule for table' });
    return {
      check() {
        const wrong = so.wrong();
        if (!wrong.length) return true;
        wrong.forEach(i => so.hint(i));
        return wrong.length === 1 ? 'Look again at table ' + SORT[wrong[0]].name + '. The note under it gives a test.'
                                  : 'Look again at tables ' + andList(wrong.map(i => SORT[i].name)) + '. The notes under them give tests.';
      },
      win: () => 'A starts at 1 and doubles: ' + mx('2^x') + '. B turns −2 into −8: ' + mx('x^3') + '. C shrinks as ' + X + ' grows, and ' + mx('1 ÷ 4 = 0.25') + ': ' + mx('1/x') + '. D turns 9 into 3: ' + mx('√x') + '.',
      won() { so.lock(); },
      solve() { so.solve(); }
    };
  }
},

/* 12 */ {
  prompt: 'Tap every rule whose output is never negative, whatever number goes in.',
  sub: 'Test negative inputs such as ' + mx('x = −1') + ' and ' + mx('x = −2') + '. If a rule has no output for some input, that is not a negative output.',
  why: () => whyBox(workTable(['Rule', mx('x = −2'), mx('x = −1'), mx('x = 0'), mx('x = 1')], [
      [mx('y = x^2'), 4, 1, 0, 1], [mx('y = 2^x'), 0.25, 0.5, 1, 2], [rule(FN.sqrt), NONE, NONE, 0, 1],
      [rule(FN.cube), -8, -1, 0, 1], [rule(FN.rec), -0.5, -1, NONE, 1], [mx('y = 2x'), -4, -2, 0, 2]]), null, [
    'Negative inputs are the test. ' + mx('x^3') + ', ' + mx('1/x') + ' and ' + mx('2x') + ' all give negative outputs there.',
    mx('x^2') + ' turns a negative into a positive. ' + mx('2^x') + ' only halves towards 0. ' + mx('√x') + ' has no output for a negative ' + X + ', and its other outputs are 0 or more.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('y = x^2'), rule(FN.cube), rule(FN.exp), rule(FN.sqrt), rule(FN.rec), mx('y = 2x')], ctx, true);
    ch.node.classList.add('ff-three', 'ff-mid');
    const WANT = [0, 2, 3];
    const test = {
      1: 'Test ' + rule(FN.cube) + ' at ' + mx('x = −2') + ': work out ' + mx('−2 × −2 × −2') + '. What sign does the output have?',
      4: 'Test ' + rule(FN.rec) + ' at ' + mx('x = −2') + ': work out ' + mx('1 ÷ −2') + '. What sign does the output have?',
      5: 'Test ' + mx('y = 2x') + ' at ' + mx('x = −1') + ': work out ' + mx('2 × −1') + '. What sign does the output have?'
    };
    const more = 'Everything you tapped is right, but at least one more rule belongs. ';
    return {
      check() {
        const s = ch.sel(), extra = s.filter(i => !WANT.includes(i)), miss = WANT.filter(i => !s.includes(i));
        if (!extra.length && !miss.length) return true;
        if (extra.length) { extra.forEach(i => ch.mark(i, 'bad')); return test[extra[0]]; }
        if (miss.includes(2)) return more + 'A negative index does not make a negative output. Going left, one of these rules halves: 1, 0.5, 0.25. Does halving ever get below 0?';
        if (miss.includes(0)) return more + 'What sign does a negative number times a negative number have?';
        return more + 'One rule has no output at all for negative inputs. Look only at the outputs it does give.';
      },
      win: () => mx('x^2') + ', ' + mx('2^x') + ' and ' + mx('√x') + '. A square is never negative, ' + mx('2^x') + ' halves towards 0 without reaching it, and a square root is 0 or more. The other three all turn negative when ' + X + ' is negative.',
      won() { WANT.forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set(WANT); }
    };
  }
},

/* 13 */ {
  prompt: 'Which is bigger at ' + mx('x = 9') + ': ' + mx('x^3') + ' or ' + mx('2^x') + '? Work out both.',
  sub: 'So far ' + mx('x^3') + ' is well ahead.',
  why: () => whyBox(raceTable(9, 9, 3), null, [
    mx('9 × 9 = 81') + ', and ' + mx('81 × 9 = 729') + '. ' + mx('2^9') + ' is double ' + mx('2^8') + ': ' + mx('256 × 2 = 512') + '.',
    'So ' + mx('x^3') + ' is still ahead, by ' + mx('729 − 512 = 217') + '. One step earlier it was ahead by 256, so the gap has started to close.'
  ]),
  build(stage, ctl, ctx) {
    const show = liveTable(stage);
    show(raceTable(9, 8));
    const bl = raceBlanks(ctl, 9, ctx);
    return {
      show,
      check() { return raceCheck(9, bl.vals(), bl); },
      win: () => mx('9^3 = 729') + ' and ' + mx('2^9 = 512') + ', so ' + mx('x^3') + ' is still ahead. But ' + mx('2^x') + ' doubled in that step, while ' + mx('x^3') + ' grew by less than half.',
      won() { bl.mark('good'); bl.lock(); show(raceTable(9, 9, 3)); },
      solve() { bl.set([729, 512]); },
      recap: () => 'At ' + mx('x = 9') + ': ' + mx('9^3 = 729') + ' and ' + mx('2^9 = 512') + ', so ' + mx('x^3') + ' is ahead.'
    };
  },
  then: {
    prompt: 'Now take one more step, to ' + mx('x = 10') + '. Work out both again.',
    why: () => whyBox(raceTable(11, 11, 4), null, [
      mx('10 × 10 × 10 = 1000') + '. ' + mx('2^10') + ' is double 512, which is 1024. The exponential is now ahead.',
      'It stays ahead. Every step doubles ' + mx('2^x') + ', but ' + mx('x^3') + ' grows by a smaller share each time: at ' + mx('x = 11') + ' it is 2048 against 1331.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.show(raceTable(10, 9));
      const bl = raceBlanks(ctl, 10, ctx);
      return {
        check() { return raceCheck(10, bl.vals(), bl); },
        win: () => mx('10^3 = 1000') + ' and ' + mx('2^10 = 1024') + ': ' + mx('2^x') + ' has overtaken ' + mx('x^3') + ', and it stays ahead from here. Doubling beats cubing in the end.',
        won() { bl.mark('good'); bl.lock(); p1.show(raceTable(10, 10, 4)); },
        solve() { bl.set([1000, 1024]); }
      };
    }
  }
},

/* 14 */ {
  prompt: 'Match each rule to its graph.',
  why: () => whyBox('<div class="ff-fam">' + GRAPHS.map(G => '<figure>' + graphPic(G) + '<figcaption>' + G.n + ': ' + rule(G.fn) + '</figcaption></figure>').join('') + '</div>', null, [
    'A and D both pass through ' + pt([0, 1]) + '. D doubles as ' + X + ' grows, so it is ' + mx('2^x') + '. A halves, so it is ' + mx('(1/2)^x') + '.',
    'B passes through ' + pt([0, 0]) + ' and is negative on the left: ' + mx('x^3') + '. C has two branches and no point on either axis: ' + mx('1/x') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="ff-pics">' + GRAPHS.map(G => '<div class="ff-pic"><span class="av" aria-hidden="true">' + G.n + '</span>' + graphPic(G) + '</div>').join('') + '</div>'));
    const ma = makePick(ctl, MATCH, GRAPHS.map(G => ({ html: G.n, say: 'Graph ' + G.n })), ctx, { cls: 'ff-match', row: 'ff-row', name: 'Graph for rule' });
    return {
      check() {
        const wrong = ma.wrong();
        if (!wrong.length) return true;
        wrong.forEach(i => ma.hint(i));
        return wrong.length === 1 ? 'One rule is on the wrong graph. The note under it gives a test.'
                                  : plural(wrong.length, 'rule') + ' are on the wrong graph. The notes under them give tests.';
      },
      win: () => mx('2^x') + ' climbs through ' + pt([0, 1]) + ' and ' + pt([2, 4]) + ': D. ' + mx('(1/2)^x') + ' falls through ' + pt([-2, 4]) + ' and ' + pt([0, 1]) + ': A. ' + mx('x^3') + ' passes through ' + pt([0, 0]) + ': B. ' + mx('1/x') + ' has two branches: C.',
      won() { ma.lock(); },
      solve() { ma.solve(); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students explain these rules. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(workTable([X, mx('2x'), mx('2^x')], [[1, 2, 2], [2, 4, 4], [3, 6, 8], [4, 8, 16], [5, 10, 32]], 2), null, [
    mx('2x') + ' adds 2 at each step and ' + mx('2^x') + ' doubles. They agree at ' + mx('x = 1') + ' and ' + mx('x = 2') + ', then split: at ' + mx('x = 5') + ' it is 10 against 32.',
    'For ' + mx('y = 1/x') + ', inputs near 0 give big outputs (' + mx('1 ÷ 0.01 = 100') + '), but 0 itself gives none. And ' + mx('(−2)^3') + ' is ' + mx('4 × −2 = −8') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Mia', say: '“' + mx('2^x') + ' is another way to write ' + mx('2x') + ', so at ' + mx('x = 5') + ' they both give 10.”', agree: false,
        hint: 'Write ' + mx('2^5') + ' as a multiplication. How many twos are there, and what do they make?',
        why: mx('2^5 = 2 × 2 × 2 × 2 × 2 = 32') + ', but ' + mx('2 × 5 = 10') + '. The index counts how many twos are multiplied together.' },
      { who: 'Jack', say: '“The graph of ' + mx('y = 1/x') + ' does cross the ' + Y + '-axis. You just have to draw it far enough.”', agree: false,
        hint: 'Every point on the ' + Y + '-axis has ' + mx('x = 0') + '. What does ' + mx('1 ÷ x') + ' give there?',
        why: 'At ' + mx('x = 0') + ' the rule needs ' + mx('1 ÷ 0') + ', which has no answer. The branches get closer to the axes but never touch them.' },
      { who: 'Priya', say: '“' + mx('x^2') + ' is never negative, but ' + mx('x^3') + ' can be: ' + mx('(−2)^3') + ' is −8.”', agree: true,
        hint: 'Work out ' + mx('−2 × −2 × −2') + ' two numbers at a time. Then compare it with ' + mx('−2 × −2') + '.',
        why: mx('−2 × −2 = 4') + ', then ' + mx('4 × −2 = −8') + '. Three negatives multiply to a negative, so ' + mx('y = x^3') + ' goes below the ' + X + '-axis on the left.' }
    ];
    const cl = makeClaims(ctl, claims, ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(i => cl.hint(i));
        return wrong.length === 1 ? 'Look again at what ' + claims[wrong[0]].who + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => claims[i].who)) + '. The notes under them give hints.';
      },
      win: () => 'Priya is right. Mia mixed up ' + mx('2^x') + ', which multiplies twos, with ' + mx('2x') + ', which adds them. Jack forgot that ' + mx('x = 0') + ' has no output, so there is nothing to plot on the ' + Y + '-axis.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Four machines'], [1, 'One over x'], [4, 'Square root and cube'], [7, 'Exponentials'], [13, 'Comparing families'], [17, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.innerHTML = 'Each family of functions has its own shape.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const svg = (axes, body) => '<svg viewBox="0 0 60 50" aria-hidden="true"><path d="' + axes + '" fill="none" stroke="#1C1E21" stroke-width="1.5"/>' + body + '</svg>';
  const mid = 'M4 25H56M30 4V46', low = 'M4 42H56M30 4V46';
  const hyp = svg(mid, '<path class="gq-cv" d="M34 4Q35 21 56 22"/><path class="gq-cv" d="M26 46Q25 29 4 28"/>');
  const cub = svg(mid, '<path class="gq-cv" d="M19 46C27 16 33 34 41 4"/>');
  const exp = svg(low, '<path class="gq-cv" d="M4 40Q36 40 50 4"/><circle class="pp-p ok" cx="30" cy="34" r="4"/>');
  const race = svg(low, '<path class="gq-cv v" d="M30 42C38 40 46 28 54 12"/><path class="gq-cv" d="M30 40Q48 38 53 4"/>');
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + hyp + '</span><span>' + mx('y = 1/x') + ' has no output at ' + mx('x = 0') + ', because you cannot divide by 0, and it is never 0. Its graph is a hyperbola: two branches that never meet the axes.</span></li>' +
    '<li><span class="art">' + cub + '</span><span>' + mx('x^3') + ' keeps the sign of ' + X + ': ' + mx('(−2)^3 = −8') + '. But ' + mx('x^2') + ' and ' + mx('√x') + ' are never negative, and ' + mx('√x') + ' only takes inputs of 0 or more.</span></li>' +
    '<li><span class="art">' + exp + '</span><span>' + mx('2^x') + ' is not ' + mx('2x') + '. It doubles at each step: 1, 2, 4, 8, 16. It crosses the ' + Y + '-axis at 1 and is never 0. ' + mx('(1/2)^x') + ' halves instead.</span></li>' +
    '<li><span class="art">' + race + '</span><span>Tables and graphs tell the families apart, and an exponential wins in the end: ' + mx('2^10 = 1024') + ' has overtaken ' + mx('10^3 = 1000') + '.</span></li></ul>'));
}
