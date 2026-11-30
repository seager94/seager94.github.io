/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "y = 3x − 2" -> maths markup. A single lower-case letter, alone or after a number, becomes a variable; y gets its own colour.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => t.replace(/^([−-]?\d*)([a-z])$/, (m, c, v) => c + '<i class="v' + (v === 'y' ? ' y' : '') + '">' + v + '</i>')).join(' ') + '</span>';
}
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const key = p => p[0] + ',' + p[1];
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const sgn = d => (d < 0 ? '−' : '+') + Math.abs(d);
const diffs = a => a.slice(1).map((v, i) => sgn(v - a[i]));     // the steps between neighbours, as labels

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

const toInt = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };

// Integer boxes inside a line of maths: each {} in html becomes a box. Negatives allowed.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer lt-blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  return {
    vals: () => inps.map(n => toInt(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = nf(v); }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

// Typed linear expressions: "4x - 3" -> [{c: 4, v: 'x'}, {c: -3, v: ''}]. null if unreadable. A leading "y =" is ignored.
function parseLin(s) {
  s = String(s).replace(/[−–]/g, '-').replace(/[×*·]/g, '').replace(/\s+/g, '').toLowerCase().replace(/^y=/, '');
  if (!s) return null;
  const re = /([+-])?(\d+)?([a-z]*)/y, out = [];
  let i = 0;
  while (i < s.length) {
    re.lastIndex = i;
    const m = re.exec(s);
    if (!m || (!m[2] && !m[3]) || (!m[1] && out.length)) return null;
    out.push({ c: (m[1] === '-' ? -1 : 1) * (m[2] ? +m[2] : 1), v: m[3].split('').sort().join('') });
    i = re.lastIndex;
  }
  return out;
}
const collect = t => { const m = {}; t.forEach(z => { m[z.v] = (m[z.v] || 0) + z.c; }); return m; };
const fmtT = t => t.map((z, i) => { const a = Math.abs(z.c), body = (a === 1 && z.v ? '' : a) + z.v; return i === 0 ? (z.c < 0 ? '−' : '') + body : (z.c < 0 ? ' − ' : ' + ') + body; }).join('');
function makeExpr(host, label, ctx) {
  const row = h('<div class="answer"><label for="ex">' + label + '</label><input id="ex" class="lt-wide" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24"></div>');
  const prev = h('<div class="live"></div>');
  const inp = $('input', row);
  const paint = () => {
    const t = parseLin(inp.value);
    prev.innerHTML = !inp.value.trim() ? '<small>Type the rule with x, like 2x + 5. Use the minus key for −.</small>' : t ? '<span class="lab">You typed</span>' + mx('y = ' + fmtT(t)) : '<small>The marker can’t read that yet.</small>';
  };
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); paint(); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  paint();
  host.append(row, prev);
  return {
    terms: () => parseLin(inp.value),
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; paint(); },
    lock: () => { inp.disabled = true; }
  };
}
// Reads a typed rule as y = ax + b. Returns { a, b }, or feedback text when it can't be read that way.
function readRule(ex) {
  const t = ex.terms();
  if (!t) return 'The marker can’t read that. Type the rule using numbers and ' + mx('x') + ', like 2x + 5.';
  if (t.some(z => z.v && z.v !== 'x')) return 'Use ' + mx('x') + ' as the only letter, once in each term. The box already starts with ' + mx('y =') + '.';
  const m = collect(t);
  return { a: m.x || 0, b: m[''] || 0 };
}

// Table of values, one row per x. Cell values are HTML.
function makeTable(host, heads, rows) {
  const t = h('<table class="tov"><thead><tr>' + heads.map(x => '<th>' + x + '</th>').join('') + '</tr></thead><tbody></tbody></table>');
  const body = $('tbody', t);
  rows.forEach(r => body.append(h('<tr>' + r.map(v => '<td>' + (v == null ? '' : v) + '</td>').join('') + '</tr>')));
  host.append(t);
  return { node: t };
}
// The same table with a box to type each y-value. o: { name: x => label for the box, neg: true when answers can be negative }
function fillTable(host, heads, xs, ctx, o) {
  const tb = makeTable(host, heads, xs.map(x => [nf(x), '<input class="lt-in" type="text"' + (o.neg ? '' : ' inputmode="numeric"') + ' autocomplete="off" maxlength="3" aria-label="' + o.name(x) + '">']));
  const inps = [...tb.node.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  return {
    vals: () => inps.map(n => toInt(n.value)),
    mark: list => list.forEach(i => inps[i].classList.add('bad')),
    good() { inps.forEach(n => { n.classList.remove('bad'); n.classList.add('good'); n.disabled = true; }); },
    set(a) { a.forEach((v, i) => { inps[i].value = nf(v); }); }
  };
}
// A still copy of the table. ok: [row, column] cells to tint green.
function stillV(heads, rows, ok) {
  const d = document.createElement('div');
  makeTable(d, heads, rows);
  (ok || []).forEach(c => d.querySelector('tbody').rows[c[0]].cells[c[1]].classList.add('ok'));
  return d.innerHTML;
}

// A table laid across the page. o: { rows: [[header HTML, values], ...], top / bot: step labels drawn between the columns,
// above the first row / below the last row, ok / k: [row, column] cells to tint green (an answer) / yellow (a known number) }.
// '?' marks the cell being asked about.
function acrossT(o) {
  const n = o.rows[0][1].length;
  const has = (list, r, c) => (list || []).some(z => z[0] === r && z[1] === c);
  const cls = (v, r, c) => { const a = []; if (v === '?') a.push('ask'); if (has(o.ok, r, c)) a.push('ok'); if (has(o.k, r, c)) a.push('k'); return a.length ? ' class="' + a.join(' ') + '"' : ''; };
  const sr = list => '<tr class="lt-sr"><th></th>' + Array.from({ length: n }, (_, c) => '<td>' + (c && list[c - 1] ? '<span>' + list[c - 1] + '</span>' : '') + '</td>').join('') + '</tr>';
  return '<table class="tov across lt-ac">' + (o.top ? sr(o.top) : '') +
    o.rows.map((row, r) => '<tr><th>' + row[0] + '</th>' + row[1].map((v, c) => '<td' + cls(v, r, c) + '>' + (typeof v === 'number' ? nf(v) : v) + '</td>').join('') + '</tr>').join('') +
    (o.bot ? sr(o.bot) : '') + '</table>';
}
// A box on the stage holding an across table that a card can redraw.
function tableBox(host, o) {
  const box = h('<div class="lt-box"></div>');
  box.innerHTML = acrossT(o);
  host.append(box);
  return { set(o2) { box.innerHTML = acrossT(o2); } };
}

// The Cartesian plane, in any or all of the four quadrants (from the plotting-points lesson). Points snap to gridline crossings.
// Tap a crossing to place a point, drag a point to move it, tap a point to take it off (when there is more than one).
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
// The student's coordinates are never printed while they work: reading them off would give the answer away.
// o: { x: [min, max], y: [min, max], ux, uy (drawing units per step), xstep, ystep (label every n),
//      sy: what one step up is worth (points are still given in steps),
//      fixed: [{ p, c: point class, t: label }], max: most points,
//      h: CSS height when the card needs a smaller picture, still: true (a picture only) }
function makePlane(host, o, onChange) {
  const x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1], sy = o.sy || 1;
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
  for (let j = y0; j <= y1; j++) if (j !== ay && j % ys === 0) bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(j) + 4) + '" text-anchor="end">' + nf(j * sy) + '</text>';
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
    svg.setAttribute('aria-label', 'Coordinate grid with ' + plural(n, 'point') + (locked ? (n ? ': ' + fixed.map(f => f.p).concat(placed()).map(p => fmt([p[0], p[1] * sy])).join(', ') : '') : '. Arrow keys move a marker. Enter places or removes a point.'));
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
    placed: () => placed().map(p => p.slice()),
    set(a) { pts = Array(max).fill(null); a.forEach((p, i) => { pts[i] = p.slice(); }); msg = ''; draw(); },
    lock() { locked = true; cur = null; svg.classList.add('locked'); read.textContent = ''; draw(); },
    redraw: draw,
    under(s) { underG.insertAdjacentHTML('beforeend', s); },
    over(s) { overG.insertAdjacentHTML('beforeend', s); }
  };
}
// Drawing helpers for a plane pl. A dashed guide from the origin to a point: across, then up or down.
const route = (pl, p) => '<path class="pp-gd" d="M' + pl.X(0) + ' ' + pl.Y(0) + 'H' + pl.X(p[0]) + 'V' + pl.Y(p[1]) + '"/>';
const seg = (pl, a, b) => '<line class="pp-ln" x1="' + pl.X(a[0]) + '" y1="' + pl.Y(a[1]) + '" x2="' + pl.X(b[0]) + '" y2="' + pl.Y(b[1]) + '"/>';
// A still picture of a plane. draw(pl) may add to it with pl.under() and pl.over().
function stillPlane(o, draw) {
  const d = document.createElement('div');
  const pl = makePlane(d, Object.assign({ still: true }, o));
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}
// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
// How a plotted point sits on the grid, in words.
const desc = p => Math.abs(p[0]) + (p[0] < 0 ? ' left' : ' across') + ' and ' + Math.abs(p[1]) + (p[1] < 0 ? ' down' : ' up');

// Linear or not linear, one choice for each table. items: [{ name, xs, ys, linear, hint }]
function makeSort(host, items, ctx) {
  const pick = items.map(() => null);
  let locked = false;
  const list = h('<div class="lt-sort"></div>');
  const tab = (t, steps) => acrossT({ rows: [[mx('x'), t.xs], [mx('y'), t.ys]], bot: steps ? diffs(t.ys) : null });
  const rows = items.map((t, i) => {
    const row = h('<div class="lt-row"><b>Table ' + t.name + '</b><div class="lt-box">' + tab(t) + '</div><div class="yn" role="group" aria-label="Table ' + t.name + '">' +
      '<button type="button" aria-pressed="false">Linear</button><button type="button" aria-pressed="false">Not linear</button></div></div>');
    const btns = row.querySelectorAll('.yn button');
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k === 0; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    list.append(row);
    return { row, btns };
  });
  const clear = i => { const w = $('.lt-note', rows[i].row); if (w) w.remove(); };
  function paint(i) {
    const r = rows[i];
    r.btns[0].setAttribute('aria-pressed', pick[i] === true);
    r.btns[1].setAttribute('aria-pressed', pick[i] === false);
    r.row.classList.remove('bad', 'good');
    clear(i);
  }
  host.append(list);
  return {
    wrong: () => items.map((t, i) => pick[i] !== t.linear ? i : -1).filter(i => i >= 0),
    hint(i) { clear(i); rows[i].row.classList.add('bad'); rows[i].row.append(h('<p class="lt-note">' + items[i].hint + '</p>')); },
    // Lock the choices and write each table's differences under it.
    lock() {
      locked = true;
      items.forEach((t, i) => { clear(i); rows[i].row.classList.remove('bad'); rows[i].row.classList.add('good'); $('.lt-box', rows[i].row).innerHTML = tab(t, true); rows[i].btns.forEach(b => { b.disabled = true; }); });
    },
    solve() { items.forEach((t, i) => { pick[i] = t.linear; paint(i); }); }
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

// A point written with its coordinates named underneath, for testing a point in a rule.
const pairHTML = p => '<span class="lt-pair"><span class="m">(</span><span class="lt-co"><span class="m">' + nf(p[0]) + '</span><small><i class="v">x</i></small></span><span class="m">,</span>' +
  '<span class="lt-co"><span class="m">' + nf(p[1]) + '</span><small><i class="v y">y</i></small></span><span class="m">)</span></span>';

/* ---------- cards ---------- */
const WK = [0, 1, 2, 3, 4], SAVE = w => 10 + 5 * w;             // savings: $10 to start, $5 a week
const SV = WK.map(SAVE);                                        // 10, 15, 20, 25, 30
const SV_HEADS = ['Week ' + mx('x'), 'Savings ($) ' + mx('y')];
const SV_ROWS = [[SV_HEADS[0], WK], [SV_HEADS[1], SV]];
const SV_PTS = WK.map(w => [w, SAVE(w) / 5]);                   // on a grid where one step up is $5
const SV_PLANE = { x: [0, 5], y: [0, 7], sy: 5 };
const R1 = x => 3 * x - 2, X1 = [-1, 0, 1, 2];                  // y = 3x − 2
const P1 = X1.map(x => [x, R1(x)]);                             // (−1, −5), (0, −2), (1, 1), (2, 4)
const XY = [mx('x'), mx('y')];
const P1_PLANE = { x: [-4, 4], y: [-6, 5] };
const P1_LINE = pl => seg(pl, [-4 / 3, -6], [7 / 3, 5]);
const G_X = [0, 2, 4, 6], G_Y = [1, 7, 13, 19];                 // y = 3x + 1, with x in steps of 2
const G_ROWS = [[XY[0], G_X], [XY[1], G_Y]];
const H_X = [0, 5, 10, 15], H_Y = [4, 14, 24, 34];              // y = 2x + 4, with x in steps of 5
const I_X = [0, 1, 2, 3], I_Y = [-3, 1, 5, 9];                  // y = 4x − 3
const J_Y = [10, 8, 6, 4];                                      // y = 10 − 2x
const J_HEADS = ['Trips ' + mx('x'), 'Dollars left ' + mx('y')];
const K_X = [0, 2, 4, 6], K_Y = [5, 9, 13, 17];                 // y = 2x + 5, with x in steps of 2
const LINE_PLANE = { x: [0, 5], y: [0, 16], ux: 44, uy: 17, ystep: 2 };   // for y = 3x + 1
const NUM = 'Type a whole number, using digits only.';

const cards = [

/* 1: hook */ {
  prompt: 'Jess has $10 saved and adds $5 every week. Fill in her savings for weeks 0 to 4.',
  sub: 'Saving up for something? A table and a graph show when you will get there.',
  why: () => whyBox(stillV(SV_HEADS, WK.map(w => [w, SAVE(w)]), WK.map(w => [w, 1])), 15, [
    'Week 0 is the start: Jess has $10 before any $5 is added.',
    'Each week adds $5: ' + mx('10 + 5 = 15') + ', ' + mx('15 + 5 = 20') + ', ' + mx('20 + 5 = 25') + ' and ' + mx('25 + 5 = 30') + '.'
  ]),
  then: {
    prompt: 'Each row is a point. Plot all five rows.',
    sub: 'Go across to the week, then up to the savings. Each gridline up is $5. Tap a crossing to place a point.',
    why: () => whyBox(stillPlane(Object.assign({ fixed: SV_PTS.map((p, i) => ({ p, c: '', t: i === 2 ? '(2, 20)' : '', dx: 10, dy: 16 })) }, SV_PLANE),
      pl => pl.under(route(pl, [2, 4]) + seg(pl, [0, 2], [5, 7]))), 12, [
      'Take week 2: go 2 across, then up to 20. That is the point ' + pt([2, 20]) + '.',
      'Every point is 1 week across and $5 up from the one before. Equal steps keep the points in one straight line.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = makePlane(p1.duo, Object.assign({ max: 5 }, SV_PLANE), n => ctx.touch(n > 0));
      return {
        check() {
          const P = pl.placed(), want = SV_PTS.map(key);
          const extra = P.filter(p => !want.includes(key(p))), missing = SV_PTS.filter(r => !P.some(p => eq(p, r)));
          if (!extra.length && !missing.length) return true;
          if (extra.length) {
            const p = extra[0];
            if (p[0] > 4) return 'One of your points is ' + p[0] + ' across, but the table stops at week 4.';
            if (p[1] === p[0]) return 'Your point above week ' + p[0] + ' is at $' + (p[1] * 5) + '. That counts only the $5 payments. Jess started with $10 as well.';
            return 'Your point above week ' + p[0] + ' is at $' + (p[1] * 5) + '. Check the savings for week ' + p[0] + ' in the table. Each gridline up is $5.';
          }
          return 'Those points are right. ' + plural(missing.length, 'more row') + ' of the table still need' + (missing.length === 1 ? 's' : '') + ' a point.';
        },
        win: () => 'The five points lie on one straight line. Every week across is another $5 up.',
        won() { pl.lock(); pl.under(seg(pl, [0, 2], [5, 7])); },
        solve() { pl.set(SV_PTS); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    stage.append(duo);
    const ft = fillTable(duo, SV_HEADS, WK, ctx, { name: w => 'Savings in week ' + w });
    return {
      duo,
      check() {
        const v = ft.vals(), bad = WK.filter(w => v[w] !== SAVE(w));
        if (!bad.length) return true;
        ft.mark(bad);
        if (v.some(isNaN)) return 'Type a whole number in every box, using digits only.';
        if (WK.every(w => v[w] === 5 * w)) return 'Those are the $5 payments on their own. Jess already had $10 before the first week.';
        if (WK.every(w => v[w] === 15 + 5 * w)) return 'Your steps of $5 are right, but week 0 is the start, before any $5 has been added.';
        if (WK.every(w => v[w] === 5 + 10 * w)) return 'The two numbers have swapped jobs. Jess starts with $10 and adds $5 each week.';
        if (WK.every(w => v[w] === 10 + w)) return 'Those go up by $1 a week. Jess adds $5 every week.';
        if (bad.length === 1 && bad[0] === 0) return 'Check week 0. No weeks have passed yet, so no $5 has been added.';
        return 'Check ' + (bad.length === 1 ? 'week ' : 'weeks ') + andList(bad) + '. Start from $10 and add $5 for every week that has passed.';
      },
      win: () => 'Her savings are $10, $15, $20, $25 and $30. Each row pairs a week with an amount.',
      won() { ft.good(); },
      solve() { ft.set(SV); },
      recap: () => 'Jess starts with $10 and adds $5 a week: $10, $15, $20, $25, $30.'
    };
  }
},

/* 2: first differences */ {
  prompt: 'Look along the savings row. What is the difference between each amount and the one before it?',
  why: () => whyBox(acrossT({ rows: SV_ROWS, bot: diffs(SV) }), 21, [
    'Subtract each amount from the next one: ' + mx('15 − 10 = 5') + ', ' + mx('20 − 15 = 5') + ', ' + mx('25 − 20 = 5') + ' and ' + mx('30 − 25 = 5') + '.',
    'The difference is 5 at every step, because Jess adds the same $5 every week.'
  ]),
  build(stage, ctl, ctx) {
    const tb = tableBox(stage, { rows: SV_ROWS });
    const ans = makeAnswer(ctl, 'Each amount is bigger than the one before by $', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 5) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        if (v === 1) return 'The weeks go up by 1. Look at the savings row instead: 10, 15, 20, 25, 30.';
        if (v === 10) return '10 is the amount Jess starts with. How far is it from 10 to 15?';
        if (v === 15) return '15 is the second amount. The difference is how far it is from 10 to 15.';
        if (v === 20) return '20 is the rise over all four weeks, from 10 to 30. Find the rise for one week.';
        return 'Work out 15 − 10, then 20 − 15. Is the answer the same each time?';
      },
      win: () => 'The difference is 5 every time: 15 − 10, 20 − 15, 25 − 20 and 30 − 25 all give 5.',
      won() { tb.set({ rows: SV_ROWS, bot: diffs(SV) }); ans.mark('good'); ans.lock(); },
      solve() { ans.set(5); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The difference was 5 at every step. A <b>constant difference</b> means the relationship is <b>linear</b>: its points lie on a straight line.',
  sub: 'Equal steps in the table make equal steps up the graph.',
  show(stage) {
    stage.append(h('<div class="duo">' + acrossT({ rows: SV_ROWS, bot: diffs(SV) }) +
      stillPlane(Object.assign({ fixed: SV_PTS.map(p => ({ p, c: '' })) }, SV_PLANE), pl => pl.under(seg(pl, [0, 2], [5, 7]))) + '</div>'));
  }
},

/* 3: linear or not */ {
  prompt: 'Which of these tables are linear?',
  sub: 'Choose Linear or Not linear for each table.',
  why: () => whyBox('<div class="lt-stack">' + [['A', [1, 4, 9, 16]], ['B', [7, 4, 1, -2]], ['C', [2, 4, 8, 16]]].map(t =>
      '<figure><b>Table ' + t[0] + '</b>' + acrossT({ rows: [[XY[0], [1, 2, 3, 4]], [XY[1], t[1]]], bot: diffs(t[1]) }) + '</figure>').join('') + '</div>', 15, [
    'Table B: ' + mx('4 − 7 = −3') + ', ' + mx('1 − 4 = −3') + ' and ' + mx('−2 − 1 = −3') + '. The difference is constant, so B is linear, even though it goes down.',
    'Table A (square numbers) and table C (doubling) follow patterns too, but their differences keep changing. A pattern is linear only when the same amount is added at every step.'
  ]),
  build(stage, ctl, ctx) {
    const st = makeSort(stage, [
      { name: 'A', xs: [1, 2, 3, 4], ys: [1, 4, 9, 16], linear: false,
        hint: 'These go up every time. Now find each difference: 4 − 1, 9 − 4 and 16 − 9. Are they all the same?' },
      { name: 'B', xs: [1, 2, 3, 4], ys: [7, 4, 1, -2], linear: true,
        hint: 'A table can go down and still have a constant difference. Work out 4 − 7, 1 − 4 and −2 − 1.' },
      { name: 'C', xs: [1, 2, 3, 4], ys: [2, 4, 8, 16], linear: false,
        hint: 'Doubling is a pattern. But is the same amount added each time? Work out 4 − 2, 8 − 4 and 16 − 8.' }
    ], ctx);
    const NAME = ['A', 'B', 'C'];
    return {
      check() {
        const wrong = st.wrong();
        if (!wrong.length) return true;
        wrong.forEach(st.hint);
        return wrong.length === 1 ? 'Look again at table ' + NAME[wrong[0]] + '. The note under it gives a hint.'
                                  : 'Look again at tables ' + andList(wrong.map(i => NAME[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only table B is linear: it changes by −3 at every step. Tables A and C follow patterns, but their differences change, so their points would bend away from a straight line.',
      won() { st.lock(); },
      solve() { st.solve(); }
    };
  }
},

/* 4: rule to table */ {
  prompt: 'Complete the table for ' + mx('y = 3x − 2') + '.',
  sub: 'Multiply ' + mx('x') + ' by 3, then subtract 2. Start a negative number with a minus sign.',
  why: () => whyBox(stillV([XY[0], mx('3x − 2'), XY[1]], X1.map(x => [nf(x), '3 × ' + nf(x) + ' − 2', nf(R1(x))]), X1.map((x, i) => [i, 2])), 17, [
    'Multiply first, then subtract. For ' + mx('x = −1') + ': ' + mx('3 × −1 = −3') + ', and ' + mx('−3 − 2 = −5') + '.',
    'The ' + mx('y') + '-values are −5, −2, 1 and 4. Each is 3 more than the one before, so this relationship is linear.'
  ]),
  build(stage, ctl, ctx) {
    const ft = fillTable(stage, XY, X1, ctx, { neg: true, name: x => 'y when x is ' + x });
    return {
      check() {
        const v = ft.vals(), idx = X1.map((x, i) => i), bad = idx.filter(i => v[i] !== R1(X1[i]));
        if (!bad.length) return true;
        ft.mark(bad);
        const all = f => idx.every(i => v[i] === f(X1[i]));
        if (v.some(isNaN)) return 'Type a whole number in every box. Start a negative number with a minus sign.';
        if (all(x => 3 * x)) return 'Those are 3 × ' + mx('x') + '. The rule has one more step: subtract 2 from each.';
        if (all(x => 3 * x + 2)) return 'Those are ' + mx('3x + 2') + '. This rule subtracts 2 after multiplying.';
        if (all(x => x - 2)) return 'Those are ' + mx('x − 2') + '. Multiply ' + mx('x') + ' by 3 first, then subtract 2.';
        if (all(x => 3 * (x - 2))) return 'You subtracted 2 before multiplying. In ' + mx('3x − 2') + ', multiply ' + mx('x') + ' by 3 first.';
        if (bad.length === 1 && bad[0] === 0 && (v[0] === 1 || v[0] === 5)) return 'Check ' + mx('x = −1') + '. 3 × −1 is negative. Then subtracting 2 moves further below zero.';
        if (bad.length === 1 && bad[0] === 0 && v[0] === -1) return 'Check ' + mx('x = −1') + '. 3 × −1 = −3 is right. Subtracting 2 moves down from −3, not up.';
        if (bad.length === 1 && bad[0] === 1) return 'Check ' + mx('x = 0') + '. 3 × 0 is 0, and the rule still subtracts 2.';
        return 'Check the ' + (bad.length === 1 ? 'row for ' : 'rows for ') + mx('x') + ' = ' + andList(bad.map(i => nf(X1[i]))) + '. Multiply by 3 first, then subtract 2.';
      },
      win: () => 'The ' + mx('y') + '-values are −5, −2, 1 and 4. They go up by 3 each time, the same 3 that multiplies ' + mx('x') + '.',
      won() { ft.good(); },
      solve() { ft.set(X1.map(R1)); }
    };
  }
},

/* 5: table to graph, four quadrants */ {
  prompt: 'Plot the four rows of the table for ' + mx('y = 3x − 2') + '.',
  sub: 'Negative ' + mx('x') + ' is left of the origin. Negative ' + mx('y') + ' is below it. Tap a crossing to place a point.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: P1.map((p, i) => ({ p, c: '', t: i === 0 ? '(−1, −5)' : i === 3 ? '(2, 4)' : '', dx: i === 0 ? -10 : 10, dy: 5 })) }, P1_PLANE),
    pl => pl.under(route(pl, [-1, -5]) + P1_LINE(pl))), 11, [
    'The row ' + mx('x = −1') + ', ' + mx('y = −5') + ' is the point ' + pt([-1, -5]) + ': 1 left, then 5 down.',
    'Each point is 1 across and 3 up from the one before, so all four lie on one straight line.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    stage.append(duo);
    makeTable(duo, XY, P1.map(p => [nf(p[0]), nf(p[1])]));
    const pl = makePlane(duo, Object.assign({ max: 4 }, P1_PLANE), n => ctx.touch(n > 0));
    return {
      check() {
        const P = pl.placed(), want = P1.map(key);
        const extra = P.filter(p => !want.includes(key(p))), missing = P1.filter(r => !P.some(p => eq(p, r)));
        if (!extra.length && !missing.length) return true;
        if (extra.length) {
          const p = extra[0], me = 'Your point ' + desc(p);
          if (P1.some(r => r[0] === p[1] && r[1] === p[0])) return me + ' has its row backwards. ' + mx('x') + ' goes across or left, and ' + mx('y') + ' goes up or down. Which number in that row is ' + mx('x') + '?';
          if (p[1] && P1.some(r => r[0] === p[0] && r[1] === -p[1])) return me + ' is the right distance from the ' + mx('x') + '-axis, but on the wrong side of it. Check the sign of ' + mx('y') + ' in that row.';
          if (p[0] && P1.some(r => r[0] === -p[0] && r[1] === p[1])) return me + ' is on the wrong side of the ' + mx('y') + '-axis. Check the sign of ' + mx('x') + ' in that row.';
          if (P1.some(r => r[0] === p[0])) return me + ' has an ' + mx('x') + '-value from the table, but not the right height. Check ' + mx('y') + ' in the row for ' + mx('x = ' + nf(p[0])) + '.';
          return me + ' has ' + mx('x = ' + nf(p[0])) + ', which is not in the table.';
        }
        return 'Those points are right. ' + plural(missing.length, 'more row') + ' of the table still need' + (missing.length === 1 ? 's' : '') + ' a point.';
      },
      win: () => pt([-1, -5]) + ', ' + pt([0, -2]) + ', ' + pt([1, 1]) + ' and ' + pt([2, 4]) + ' lie on one straight line. Every 1 across goes 3 up.',
      won() { pl.lock(); pl.under(P1_LINE(pl)); },
      solve() { pl.set(P1); }
    };
  }
},

/* 6: missing value */ {
  prompt: 'This table is linear. What is the missing ' + mx('y') + '-value?',
  why: () => whyBox(acrossT({ rows: [[XY[0], WK], [XY[1], [3, 7, 11, 15, 19]]], bot: ['+4', '+4', '+4', '+4'], ok: [[1, 2]] }), 15, [
    'Linear means a constant difference. ' + mx('7 − 3 = 4') + ' and ' + mx('19 − 15 = 4') + ', so every step is 4.',
    mx('7 + 4 = 11') + '. Check the other side: ' + mx('11 + 4 = 15') + '.'
  ]),
  build(stage, ctl, ctx) {
    const rows = v => [[XY[0], WK], [XY[1], [3, 7, v, 15, 19]]];
    const tb = tableBox(stage, { rows: rows('?') });
    const ans = makeAnswer(ctl, 'The missing value is', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 11) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        if (v === 4) return '4 is the difference between neighbours. The missing value is that far past 7.';
        if (v === 10) return '10 is 7 + 3. The 3 is the first value in the row, not the difference. Work out 7 − 3.';
        if (v === 8) return '8 is the gap from 7 to 15. That gap covers two steps of the table.';
        if (v === 2) return '2 is the ' + mx('x') + '-value above the gap. The question asks for the ' + mx('y') + '-value.';
        return 'Find the difference from 3 to 7. A linear table has that same difference at every step, on both sides of the gap.';
      },
      win: () => '11. The difference is 4 at every step: 7 + 4 = 11 and 11 + 4 = 15.',
      won() { tb.set({ rows: rows(11), bot: ['+4', '+4', '+4', '+4'], ok: [[1, 2]] }); ans.mark('good'); ans.lock(); },
      solve() { ans.set(11); }
    };
  }
},

/* 7: x in steps of 2 */ {
  prompt: 'Which rule fits this table?',
  sub: 'Look at both rows before you decide.',
  why: () => whyBox(acrossT({ rows: G_ROWS, top: ['+2', '+2', '+2'], bot: ['+6', '+6', '+6'] }), 13, [
    mx('y') + ' goes up 6 while ' + mx('x') + ' goes up 2. That is ' + mx('6 ÷ 2 = 3') + ' for each 1 in ' + mx('x') + ', so the rule has ' + mx('3x') + ', not ' + mx('6x') + '.',
    'When ' + mx('x = 0') + ', ' + mx('y = 1') + ', so ' + mx('y = 3x + 1') + '. Check a column: ' + mx('3 × 4 + 1 = 13') + '.'
  ]),
  build(stage, ctl, ctx) {
    const tb = tableBox(stage, { rows: G_ROWS });
    const ch = makeChoices(ctl, [mx('y = 6x + 1'), mx('y = 3x + 1'), mx('y = x + 6'), mx('y = 2x + 1')], ctx);
    const col = 'Test the column ' + mx('x = 2') + ': ';
    const why = [
      col + '6 × 2 + 1 = 13, but the table says 7. The ' + mx('y') + '-values do go up by 6. How much does ' + mx('x') + ' go up at each step?',
      '',
      col + '2 + 6 = 8, but the table says 7. The 6 is the gap between ' + mx('y') + '-values, not a number added to ' + mx('x') + '.',
      col + '2 × 2 + 1 = 5, but the table says 7. The 2 is the step in ' + mx('x') + '. How much does ' + mx('y') + ' change for each 1 in ' + mx('x') + '?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('y = 3x + 1') + '. The difference is 6, but ' + mx('x') + ' goes up 2 at each step. So ' + mx('y') + ' goes up 6 ÷ 2 = 3 for each 1 in ' + mx('x') + '.',
      won() { ch.mark(1, 'good'); ch.lock(); tb.set({ rows: G_ROWS, top: ['+2', '+2', '+2'], bot: ['+6', '+6', '+6'] }); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'When ' + mx('x') + ' goes up in steps of 2, the difference of 6 covers 2 steps of 1. <b>Divide the difference in ' + mx('y') + ' by the step in ' + mx('x') + '</b>: 6 ÷ 2 = 3.',
  sub: 'That 3 is the number that multiplies ' + mx('x') + ' in ' + mx('y = 3x + 1') + '.',
  show(stage) { stage.append(h('<div class="br-pic">' + acrossT({ rows: G_ROWS, top: ['+2', '+2', '+2'], bot: ['+6', '+6', '+6'] }) + '</div>')); }
},

/* 8: x in steps of 5 */ {
  prompt: 'This table is linear. What number multiplies ' + mx('x') + ' in its rule?',
  why: () => whyBox(acrossT({ rows: [[XY[0], H_X], [XY[1], H_Y]], top: ['+5', '+5', '+5'], bot: ['+10', '+10', '+10'] }), 14, [
    mx('y') + ' goes up 10 while ' + mx('x') + ' goes up 5. Divide: ' + mx('10 ÷ 5 = 2') + ' for each 1 in ' + mx('x') + '.',
    'So the rule is ' + mx('y = 2x + 4') + '. Check a column: ' + mx('2 × 5 + 4 = 14') + '.'
  ]),
  build(stage, ctl, ctx) {
    const rows = [[XY[0], H_X], [XY[1], H_Y]];
    const tb = tableBox(stage, { rows });
    const bl = makeBlanks(ctl, mx('y =') + ' {} ' + mx('x + 4'), ctx, ['The number that multiplies x']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 2) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number in the box.';
        if (v === 10) return '10 is the difference in ' + mx('y') + '. But ' + mx('x') + ' goes up 5 at each step, so that 10 is shared across 5 steps of 1. Test ' + mx('x = 5') + ': 10 × 5 + 4 is far more than 14.';
        if (v === 5) return '5 is the step in ' + mx('x') + '. How much does ' + mx('y') + ' go up for each 1 of those 5?';
        if (v === 4) return '4 is ' + mx('y') + ' when ' + mx('x = 0') + ', and it is already in the rule. Find what multiplies ' + mx('x') + '.';
        if (v === 50) return 'You multiplied the two steps. ' + mx('y') + ' goes up 10 while ' + mx('x') + ' goes up 5: share the 10 across the 5.';
        return 'Test the column ' + mx('x = 5') + ': ' + nf(v) + ' × 5 + 4 = ' + nf(v * 5 + 4) + ', but the table says 14.';
      },
      win: () => mx('y = 2x + 4') + '. The difference is 10 and the step in ' + mx('x') + ' is 5, so 10 ÷ 5 = 2 multiplies ' + mx('x') + '.',
      won() { bl.mark('good'); bl.lock(); tb.set({ rows, top: ['+5', '+5', '+5'], bot: ['+10', '+10', '+10'] }); },
      solve() { bl.set([2]); }
    };
  }
},

/* 9: is the point on the line? */ {
  prompt: 'Is the point ' + pt([2, 7]) + ' on the line ' + mx('y = 3x + 1') + '?',
  sub: 'The first coordinate is ' + mx('x') + '. The second is ' + mx('y') + '.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [2, 7], c: 'ok', t: '(2, 7)', dx: 10, dy: 14 }] }, LINE_PLANE), pl => pl.under(route(pl, [2, 7]) + seg(pl, [0, 1], [5, 16]))), 11, [
    'Put ' + mx('x = 2') + ' into the rule: ' + mx('3 × 2 + 1 = 7') + '.',
    'The rule gives 7 and the point has ' + mx('y = 7') + '. They match, so ' + pt([2, 7]) + ' is on the line.'
  ]),
  then: {
    prompt: 'Now test ' + pt([4, 12]) + '. Is it on the line ' + mx('y = 3x + 1') + '?',
    why: () => whyBox(stillPlane(Object.assign({ fixed: [{ p: [4, 13], c: 'ok', t: '(4, 13)', dx: -10, dy: -6 }, { p: [4, 12], c: '', t: '(4, 12)', dx: 10, dy: 14 }] }, LINE_PLANE), pl => pl.under(seg(pl, [0, 1], [5, 16]))), 11, [
      'Put ' + mx('x = 4') + ' into the rule: ' + mx('3 × 4 + 1 = 13') + '.',
      'The line is at 13 when ' + mx('x = 4') + ', so it passes through ' + pt([4, 13]) + '. The point ' + pt([4, 12]) + ' sits 1 below the line.'
    ]),
    build(stage, ctl, ctx, p1) {
      const row = h('<div class="lt-prow">' + pairHTML([4, 12]) + '<span class="lt-work"></span></div>');
      p1.box.append(row);
      const ch = makeChoices(ctl, ['Yes, it is on the line', 'No, the line is higher there', 'No, the line is lower there'], ctx);
      ctl.lastElementChild.classList.add('lt-three');
      const why = [
        'It is close, but close is not on the line. Put ' + mx('x = 4') + ' into the rule and compare the result with 12 exactly.',
        '',
        'Put ' + mx('x = 4') + ' into the rule. Is 3 × 4 + 1 more than 12, or less than 12?'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => 'Not on the line. When ' + mx('x = 4') + ' the rule gives 3 × 4 + 1 = 13, not 12, so the line passes 1 above this point.',
        won() { ch.mark(1, 'good'); ch.lock(); $('.lt-work', row).innerHTML = mx('3 × 4 + 1 = 13') + ', not 12'; },
        solve() { ch.set([1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const box = h('<div class="lt-sub"><div class="lt-rule">' + mx('y = 3x + 1') + '</div><div class="lt-prow">' + pairHTML([2, 7]) + '<span class="lt-work"></span></div></div>');
    stage.append(box);
    const ch = makeChoices(ctl, ['Yes, it is on the line', 'No, it is not on the line'], ctx);
    return {
      box,
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        return 'Put ' + mx('x = 2') + ' into the rule and work out 3 × 2 + 1. Then compare your result with the point’s ' + mx('y') + '-coordinate.';
      },
      win: () => 'Yes. When ' + mx('x = 2') + ' the rule gives 3 × 2 + 1 = 7, which matches the ' + mx('y') + '-coordinate. A point is on the line when its coordinates fit the rule.',
      won() { ch.mark(0, 'good'); ch.lock(); $('.lt-work', box).innerHTML = mx('3 × 2 + 1 = 7') + ', a match'; },
      solve() { ch.set([0]); },
      recap: () => pt([2, 7]) + ' is on the line, because ' + mx('3 × 2 + 1 = 7') + '.'
    };
  }
},

/* 10: rule from a table */ {
  prompt: 'This table is linear. Write its rule.',
  why: () => whyBox(acrossT({ rows: [[XY[0], I_X], [mx('4x'), I_X.map(x => 4 * x)], [XY[1], I_Y]], bot: ['+4', '+4', '+4'] }), 12, [
    mx('x') + ' goes up by 1 and ' + mx('y') + ' goes up by 4, so the rule has ' + mx('4x') + ': 0, 4, 8, 12.',
    'Every ' + mx('y') + '-value is 3 less than that, so ' + mx('y = 4x − 3') + '. The column ' + mx('x = 0') + ' shows the −3 directly.'
  ]),
  build(stage, ctl, ctx) {
    const rows = [[XY[0], I_X], [XY[1], I_Y]], f = x => 4 * x - 3;
    const tb = tableBox(stage, { rows });
    const ex = makeExpr(ctl, mx('y ='), ctx);
    return {
      check() {
        const r = readRule(ex);
        if (typeof r === 'string') { ex.mark('bad'); return r; }
        const a = r.a, b = r.b;
        if (a === 4 && b === -3) return true;
        ex.mark('bad');
        if (a === 0) return 'Your rule has no ' + mx('x') + ', so it would give the same ' + mx('y') + ' in every column. The ' + mx('y') + '-values change as ' + mx('x') + ' changes.';
        if (a === 4 && b === 3) return 'Test the column ' + mx('x = 0') + ': your rule gives 3, but the table says −3. Check the sign.';
        if (a === 4 && b === 0) return mx('4x') + ' gives 0, 4, 8, 12. Compare those with the ' + mx('y') + '-row. How far apart are they, and which way?';
        if (a === 1 && b === 4) return mx('x + 4') + ' adds the difference once. But ' + mx('y') + ' goes up 4 for every 1 in ' + mx('x') + ', so the 4 multiplies ' + mx('x') + '. Test ' + mx('x = 2') + ': 2 + 4 = 6, but the table says 5.';
        if (a === -3 && b === 4) return 'The two numbers have swapped jobs. Test ' + mx('x = 0') + ': your rule gives 4, but the table says −3. Which number is the difference?';
        if (a === 4) return 'The ' + mx('4x') + ' is right: ' + mx('y') + ' goes up 4 for each 1 in ' + mx('x') + '. Now look at the column ' + mx('x = 0') + ', where ' + mx('4x') + ' is 0.';
        if (b === -3) return 'The −3 is right: it matches the column ' + mx('x = 0') + '. Now find the difference between the ' + mx('y') + '-values to see what multiplies ' + mx('x') + '.';
        const x = [1, 2, 3, 0].find(k => a * k + b !== f(k));
        return 'Test the column ' + mx('x = ' + x) + ': your rule gives ' + nf(a * x + b) + ', but the table says ' + nf(f(x)) + '.';
      },
      win: () => mx('y = 4x − 3') + '. The difference is 4 and ' + mx('x') + ' goes up by 1, so the rule has ' + mx('4x') + '. When ' + mx('x = 0') + ', ' + mx('y = −3') + ', so subtract 3.',
      won() { ex.mark('good'); ex.lock(); tb.set({ rows, bot: ['+4', '+4', '+4'], k: [[1, 0]] }); },
      solve() { ex.set('4x - 3'); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'In ' + mx('y = 4x − 3') + ', the 4 is the <b>coefficient</b> of ' + mx('x') + ': how much ' + mx('y') + ' changes for each 1 in ' + mx('x') + '. The −3 is the <b>constant term</b>: the value of ' + mx('y') + ' when ' + mx('x = 0') + '.',
  show(stage) { stage.append(h('<div class="br-pic">' + acrossT({ rows: [[XY[0], I_X], [XY[1], I_Y]], bot: ['+4', '+4', '+4'], k: [[1, 0]] }) + '</div>')); }
},

/* 11: a falling table */ {
  prompt: 'A bus card starts with $10 on it. Every trip takes off the same amount. Write the rule for the dollars left.',
  sub: mx('x') + ' is the number of trips. ' + mx('y') + ' is the dollars left on the card.',
  why: () => whyBox(acrossT({ rows: [[J_HEADS[0], I_X], [J_HEADS[1], J_Y]], bot: ['−2', '−2', '−2'], k: [[1, 0]] }), 18, [
    'Each difference is ' + mx('8 − 10 = −2') + '. The values fall, so the difference is negative and the rule has ' + mx('−2x') + '.',
    'When ' + mx('x = 0') + ', ' + mx('y = 10') + '. So ' + mx('y = 10 − 2x') + '. Check a column: ' + mx('10 − 2 × 3 = 4') + '.'
  ]),
  then: {
    prompt: 'After how many trips is the card empty?',
    sub: 'Empty means ' + mx('y = 0') + '.',
    why: () => whyBox(acrossT({ rows: [[J_HEADS[0], [0, 1, 2, 3, 4, 5]], [J_HEADS[1], [10, 8, 6, 4, 2, 0]]], bot: ['−2', '−2', '−2', '−2', '−2'], ok: [[0, 5]] }), 21, [
      'Keep taking off $2: after 4 trips there is $2 left, and after 5 trips there is $0.',
      'The rule agrees: ' + mx('10 − 2 × 5 = 0') + '. It takes five lots of $2 to use up $10.'
    ]),
    build(stage, ctl, ctx, p1) {
      const rows = v => [[J_HEADS[0], [0, 1, 2, 3, '…', v]], [J_HEADS[1], [10, 8, 6, 4, '…', 0]]];
      p1.tb.set({ rows: rows('?') });
      const ans = makeAnswer(ctl, 'The card is empty after this many trips:', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 5) return true;
          ans.mark('bad');
          if (isNaN(v)) return NUM;
          if (v === 0) return 'When ' + mx('x = 0') + ' no trips have been taken, and the card still has $10. The question is when ' + mx('y') + ' is 0.';
          if (v === 10) return '10 is the dollars at the start. Each trip takes off $2, not $1. Test 10 trips in the rule.';
          if (v === 2) return '2 is the dollars taken off per trip. After 2 trips there is 10 − 2 × 2 = 6 dollars left.';
          if (v === 4) return 'After 4 trips there is 10 − 2 × 4 = 2 dollars left. The card is not empty yet.';
          if (v === 20) return 'You multiplied 10 by 2. Each trip takes $2 away from the $10. Test a smaller number of trips in the rule.';
          return 'Test ' + plural(v, 'trip') + ': 10 − 2 × ' + v + ' = ' + nf(10 - 2 * v) + ', not 0. Try a ' + (v < 5 ? 'bigger' : 'smaller') + ' number.';
        },
        win: () => '5 trips, because 10 − 2 × 5 = 0. The rule reaches past the end of the table.',
        won() { p1.tb.set({ rows: rows(5), ok: [[0, 5]] }); ans.mark('good'); ans.lock(); },
        solve() { ans.set(5); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const rows = [[J_HEADS[0], I_X], [J_HEADS[1], J_Y]], f = x => 10 - 2 * x;
    const tb = tableBox(stage, { rows });
    const ex = makeExpr(ctl, mx('y ='), ctx);
    return {
      tb,
      check() {
        const r = readRule(ex);
        if (typeof r === 'string') { ex.mark('bad'); return r; }
        const a = r.a, b = r.b;
        if (a === -2 && b === 10) return true;
        ex.mark('bad');
        if (a === 0) return 'Your rule has no ' + mx('x') + ', so the card would hold the same amount after every trip.';
        if (a === 2 && b === 10) return 'Test 1 trip: 10 + 2 × 1 = 12, but the table says 8. The values fall. What sign does the difference have?';
        if (a === -2 && b === 0) return 'Test ' + mx('x = 0') + ': your rule gives 0, but the card starts with $10.';
        if (a === -1 && b === 10) return 'Test 1 trip: 10 − 1 = 9, but the table says 8. How much comes off at each trip?';
        if (a === 2 && b === -10) return 'Test ' + mx('x = 0') + ': your rule gives −10, but the card starts with $10. Check both signs.';
        if (a === -2) return 'The ' + mx('−2x') + ' is right: $2 comes off for each trip. Now check the column ' + mx('x = 0') + '.';
        if (b === 10) return 'The 10 is right: it is ' + mx('y') + ' when ' + mx('x = 0') + '. Now find the difference, 8 − 10, and keep its sign.';
        const x = [1, 2, 3, 0].find(k => a * k + b !== f(k));
        return 'Test the column ' + mx('x = ' + x) + ': your rule gives ' + nf(a * x + b) + ', but the table says ' + f(x) + '.';
      },
      win: () => mx('y = 10 − 2x') + '. The difference is −2, so ' + mx('x') + ' is multiplied by −2, and ' + mx('y') + ' is 10 when ' + mx('x = 0') + '. ' + mx('−2x + 10') + ' is the same rule.',
      won() { ex.mark('good'); ex.lock(); tb.set({ rows, bot: ['−2', '−2', '−2'], k: [[1, 0]] }); },
      solve() { ex.set('10 - 2x'); },
      recap: () => 'The rule is ' + mx('y = 10 − 2x') + ': $10 to start, and $2 off for each trip.'
    };
  }
},

/* 12: wrap-up */ {
  prompt: 'Three students describe this table. Agree or disagree with each one.',
  why: () => whyBox(acrossT({ rows: [[XY[0], K_X], [mx('2x'), K_X.map(x => 2 * x)], [XY[1], K_Y]], top: ['+2', '+2', '+2'], bot: ['+4', '+4', '+4'] }), 13, [
    'The difference is 4 at every step, and that constant difference is what makes the table linear. Going up is not enough: 1, 4, 9, 16 goes up too.',
    mx('x') + ' goes up in steps of 2, so divide: ' + mx('4 ÷ 2 = 2') + '. The rule is ' + mx('y = 2x + 5') + ', and ' + mx('2 × 2 + 5 = 9') + ' fits. Ben’s rule gives ' + mx('4 × 2 + 5 = 13') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const tab = h(acrossT({ rows: [[XY[0], K_X], [XY[1], K_Y]] }));
    tab.style.alignSelf = 'center';
    ctl.append(tab);
    const who = ['Ava', 'Ben', 'Lily'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“It is linear, because the ' + mx('y') + '-values go up every time.”', agree: false,
        hint: 'Check Ava’s reason on 1, 4, 9, 16. Those go up every time. Are they linear?', why: 'Right answer, wrong reason. Linear needs a constant difference, not just values that go up.' },
      { who: who[1], say: '“The difference is 4 every time, so the rule is ' + mx('y = 4x + 5') + '.”', agree: false,
        hint: 'Test Ben’s rule on the column ' + mx('x = 2') + '.', why: '4 × 2 + 5 = 13, not 9. The 4 is spread over a step of 2 in ' + mx('x') + '.' },
      { who: who[2], say: '“' + mx('y') + ' goes up 4 when ' + mx('x') + ' goes up 2. That is 2 for each 1 in ' + mx('x') + ', so ' + mx('y = 2x + 5') + '.”', agree: true,
        hint: 'Test Lily’s rule on the column ' + mx('x = 4') + '.', why: '4 ÷ 2 = 2. Check: 2 × 4 + 5 = 13.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Lily has it. A constant difference makes the table linear, and dividing that difference by the step in ' + mx('x') + ' gives the number that multiplies ' + mx('x') + '.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Savings'], [3, 'Linear or not'], [4, 'Rule to graph'], [6, 'Using the difference'], [7, 'Steps in x'], [10, 'On the line'], [11, 'Table to rule'], [14, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A constant difference means a straight line.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const dots = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 2V36H38" fill="none" stroke="#2B2D2F" stroke-width="2.5"/><path d="M8 33L34 7" fill="none" stroke="#2F6FED" stroke-width="2"/>' +
    '<circle cx="12" cy="29" r="3.5" fill="#2B2D2F"/><circle cx="21" cy="20" r="3.5" fill="#2B2D2F"/><circle cx="30" cy="11" r="3.5" fill="#2B2D2F"/></svg>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + dots + '</span><span>A table with a constant difference is linear: its points lie on a straight line. 10, 15, 20, 25, 30 goes up by 5 every time.</span></li>' +
    '<li><span class="art"><span class="m">1, 4, 9</span></span><span>Not every pattern is linear. 1, 4, 9, 16 and 2, 4, 8, 16 both go up, but their differences change.</span></li>' +
    '<li><span class="art"><span class="m">6 ÷ 2</span></span><span>If ' + mx('x') + ' goes up in steps of 2, divide the difference in ' + mx('y') + ' by 2 before you write the rule.</span></li>' +
    '<li><span class="art"><span class="m">' + '<i class="v y">y</i> = 4<i class="v">x</i> − 3</span></span><span>The coefficient 4 is the change in ' + mx('y') + ' for each 1 in ' + mx('x') + '. The constant −3 is ' + mx('y') + ' when ' + mx('x = 0') + '. Test a rule on a column.</span></li></ul>'));
}
