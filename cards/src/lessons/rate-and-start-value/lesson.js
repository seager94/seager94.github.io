/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "C = 2d + 4" -> maths markup. A single letter (with or without a number in front) becomes a variable:
// lower case is the first variable (blue), upper case is the second variable (purple).
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => {
    const m = /^(\(?[−-]?\d*)([a-zA-Z])(\)?)$/.exec(t);
    return m ? m[1] + '<i class="v' + (m[2] === m[2].toUpperCase() ? ' y' : '') + '">' + m[2] + '</i>' + m[3] : t;
  }).join(' ') + '</span>';
}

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
    sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

// One whole-number answer (0 and up).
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

// Two whole-number answers side by side. items: [{ label, after }]. Check switches on once both boxes are filled.
function makePair(host, items, ctx) {
  const row = h('<div class="answer rs-pair">' + items.map((it, i) => '<span class="rs-f"><label for="ans' + i + '">' + it.label + '</label>' +
    '<input id="ans' + i + '" type="text" inputmode="numeric" autocomplete="off" maxlength="5">' + (it.after ? '<span>' + it.after + '</span>' : '') + '</span>').join('') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inps.forEach(x => x.classList.remove('bad', 'good')); ctx.touch(inps.every(x => x.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  return {
    values: () => inps.map(inp => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; }),
    mark: (i, c) => inps[i].classList.add(c),
    set: a => inps.forEach((inp, i) => { inp.value = a[i]; }),
    lock: () => inps.forEach(inp => { inp.disabled = true; })
  };
}

// Tile expression builder. Tiles alternate operand, operator, operand ...
const tileKind = t => /^[a-z]$/.test(t) ? 'var' : /^\d+$/.test(t) ? 'num' : 'op';
const tileName = t => t === '+' ? 'plus' : t === '×' ? 'times' : t;
function evalToks(toks, v, val) {
  if (!toks.length || toks.length % 2 === 0) return null;
  const a = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (i % 2 === 0) { if (t === v) a.push(val); else if (/^\d+$/.test(t)) a.push(+t); else return null; }
    else { if (t !== '+' && t !== '×') return null; a.push(t); }
  }
  let sum = 0, cur = a[0];
  for (let i = 1; i < a.length; i += 2) { if (a[i] === '×') cur *= a[i + 1]; else { sum += cur; cur = a[i + 1]; } }
  return sum + cur;
}
function makeBuilder(stripHost, trayHost, tiles, ctx) {
  const MAX = 9;
  const strip = h('<div class="strip" data-drop="strip"></div>');
  const tray = h('<div class="tiles"></div>');
  let toks = [], locked = false;
  function insert(t, at) {
    if (locked || toks.length >= MAX) return;
    toks.splice(at == null ? toks.length : at, 0, t);
    draw(); ctx.touch(true);
  }
  function draw() {
    strip.replaceChildren();
    if (!toks.length) strip.append(h('<span class="ph">Your rule goes here</span>'));
    toks.forEach((t, i) => {
      const b = h('<button type="button" class="tile ' + tileKind(t) + '" aria-label="' + tileName(t) + ', tap to remove">' + t + '</button>');
      b.onclick = () => { if (locked) return; toks.splice(i, 1); draw(); ctx.touch(toks.length > 0); };
      strip.append(b);
    });
  }
  tiles.forEach(t => {
    const b = h('<button type="button" class="tile ' + tileKind(t) + '" aria-label="Add ' + tileName(t) + '">' + t + '</button>');
    b.onclick = () => insert(t);
    draggable(b, { accept: ['strip'], onDrop(target, ev) {
      const at = [...strip.querySelectorAll('.tile')].findIndex(k => { const r = k.getBoundingClientRect(); return ev.clientX < r.left + r.width / 2; });
      insert(t, at < 0 ? null : at);
    } });
    tray.append(b);
  });
  draw();
  stripHost.append(strip);
  trayHost.append(tray);
  return { toks: () => toks.slice(), set(a) { toks = a.slice(); draw(); }, lock() { locked = true; } };
}

// Table of values, one row per input. heads: header HTML for each column. rows: arrays of cell values; '?' marks the cell being asked about.
// The extra last column holds the step between values, drawn on the line between two rows.
function makeTable(host, heads, rows) {
  const t = h('<table class="tov"><thead><tr>' + heads.map(x => '<th>' + x + '</th>').join('') + '<th class="step"></th></tr></thead><tbody></tbody></table>');
  const body = $('tbody', t);
  const cell = v => v === '?' ? '<td class="ask">?</td>' : '<td>' + (v == null ? '' : v) + '</td>';
  const trs = rows.map(r => { const tr = h('<tr>' + r.map(cell).join('') + '<td class="step"></td></tr>'); body.append(tr); return tr; });
  host.append(t);
  return {
    set(i, j, v) { const c = trs[i].children[j]; c.className = 'pop'; c.textContent = v; },
    insert(at, r) { const tr = h('<tr class="pop">' + r.map(cell).join('') + '<td class="step"></td></tr>'); body.insertBefore(tr, trs[at] || null); trs.splice(at, 0, tr); },
    steps(list) { trs.forEach((tr, i) => { tr.lastElementChild.innerHTML = i && list[i - 1] ? '<span>' + list[i - 1] + '</span>' : ''; }); }
  };
}

// A table laid across the page. rows: [header HTML, values]; '?' marks the cell being asked about.
// o.ok / o.k / o.off: [row, column] cells to tint green (the answer) / yellow (a known number) / strike out (no meaning).
function acrossHTML(rows, o) {
  o = o || {};
  const has = (list, i, j) => (list || []).some(c => c[0] === i && c[1] === j);
  return '<table class="tov across">' + rows.map((r, i) => '<tr><th>' + r[0] + '</th>' + r[1].map((v, j) => {
    const cls = v === '?' ? 'ask' : has(o.ok, i, j) ? 'ok' : has(o.k, i, j) ? 'k' : has(o.off, i, j) ? 'rs-off' : '';
    return '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + (v == null ? '' : v) + '</td>';
  }).join('') + '</tr>').join('') + '</table>';
}
function makeAcross(host, rows) {
  const t = h(acrossHTML(rows));
  host.append(t);
  return { set(i, j, v) { const c = t.rows[i].cells[j + 1]; c.className = 'pop'; c.textContent = v; } };
}

// Small first-quadrant grid. Tap a crossing to place a point, tap a point to remove it, drag a point to move it,
// or use the arrow keys to move the last point.
// o: { xmax, ymax, xl, yl: axis letters, fixed: points already drawn, line: [[x, y], [x, y]] a line to draw,
//      max: most points the student may place, still: a picture only, label: what the picture shows }
function makeGrid(host, o, onChange) {
  const X = o.xmax, Y = o.ymax || 14, ux = 30, uy = 15, L = 30, T = 24, W = X * ux, H = Y * uy, max = o.max || 1;
  const fixed = o.fixed || [];
  let pts = [], locked = !!o.still, drag = null;
  const px = x => L + x * ux, py = y => T + H - y * uy;
  let bg = '<rect class="g-bg" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>';
  for (let i = 1; i <= X; i++) bg += '<line class="g-l" x1="' + px(i) + '" y1="' + T + '" x2="' + px(i) + '" y2="' + (T + H) + '"/>' +
    '<text class="g-n" x="' + px(i) + '" y="' + (T + H + 15) + '" text-anchor="middle">' + i + '</text>';
  for (let j = 1; j <= Y; j++) bg += '<line class="g-l" x1="' + L + '" y1="' + py(j) + '" x2="' + (L + W) + '" y2="' + py(j) + '"/>' +
    (j % 2 ? '' : '<text class="g-n" x="' + (L - 6) + '" y="' + (py(j) + 4) + '" text-anchor="end">' + j + '</text>');
  bg += '<text class="g-n" x="' + (L - 6) + '" y="' + (T + H + 15) + '" text-anchor="end">0</text>' +
    '<path class="g-ax" d="M' + L + ' ' + (T - 8) + 'V' + (T + H) + 'H' + (L + W + 8) + '"/>' +
    '<text class="g-v gx" x="' + (L + W + 12) + '" y="' + (T + H + 5) + '">' + (o.xl || 'x') + '</text><text class="g-v gy" x="' + (L + 7) + '" y="' + (T - 5) + '">' + (o.yl || 'y') + '</text>';
  if (o.line) bg += '<line class="rs-line" x1="' + px(o.line[0][0]) + '" y1="' + py(o.line[0][1]) + '" x2="' + px(o.line[1][0]) + '" y2="' + py(o.line[1][1]) + '"/>';
  const svg = h('<svg class="grid' + (o.still ? ' locked' : '') + '" viewBox="0 0 ' + (L + W + 24) + ' ' + (T + H + 22) + '" role="img"' + (o.still ? '' : ' tabindex="0"') + '>' + bg + '<g class="g-pts"></g></svg>');
  const layer = $('.g-pts', svg), read = h('<div class="readout"></div>'), wrap = h('<div class="gwrap"></div>');
  wrap.append(svg);
  if (!o.still) wrap.append(read);
  host.append(wrap);
  const cxy = p => 'cx="' + px(p[0]) + '" cy="' + py(p[1]) + '"';
  const fmt = p => '(' + p[0] + ', ' + p[1] + ')';
  function draw() {
    const mine = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    layer.innerHTML = fixed.map(p => '<circle class="g-p fx" r="5.5" ' + cxy(p) + '/>').join('') + pts.map(p => '<circle class="g-p" r="6.5" ' + cxy(p) + '/>').join('');
    read.innerHTML = mine.length ? (mine.length === 1 ? 'Your point: ' : 'Your points: ') + '<span class="m">' + mine.map(fmt).join('&nbsp; ') + '</span>' : 'Tap a crossing to place a point';
    svg.setAttribute('aria-label', o.label || ('Grid with ' + plural(fixed.length + pts.length, 'point') + (mine.length ? '. Yours: ' + mine.map(fmt).join(', ') : '')));
  }
  const change = () => { draw(); if (onChange) onChange(pts.length); };
  const snap = e => {
    const m = svg.getScreenCTM(); if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const a = Math.round((p.x - L) / ux), b = Math.round((T + H - p.y) / uy);
    return a >= 0 && a <= X && b >= 0 && b <= Y ? [a, b] : null;
  };
  const at = (a, b) => pts.findIndex(p => p[0] === a && p[1] === b);
  const isFixed = s => fixed.some(p => p[0] === s[0] && p[1] === s[1]);
  svg.addEventListener('pointerdown', e => {
    if (locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const s = snap(e); if (!s || isFixed(s)) return;
    e.preventDefault();
    const k = at(s[0], s[1]);
    if (k >= 0) drag = { k, moved: false };
    else { if (pts.length >= max) pts.pop(); pts.push(s); drag = { k: pts.length - 1, moved: true }; change(); }
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const s = snap(e); if (!s || at(s[0], s[1]) >= 0 || isFixed(s)) return;
    pts[drag.k] = s; drag.moved = true; change();
  });
  const end = e => {
    if (!drag) return;
    if (e.type === 'pointerup' && !drag.moved) { pts.splice(drag.k, 1); change(); }
    drag = null;
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  svg.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (locked || !d) return;
    e.preventDefault();
    if (!pts.length) { pts.push([0, 0]); change(); return; }
    const p = pts[pts.length - 1], s = [p[0] + d[0], p[1] + d[1]];
    if (s[0] < 0 || s[0] > X || s[1] < 0 || s[1] > Y || isFixed(s) || at(s[0], s[1]) >= 0) return;
    pts[pts.length - 1] = s; change();
  });
  draw();
  return { pts: () => pts.map(p => p.slice()), set(a) { pts = a.map(p => p.slice()); draw(); }, lock() { locked = true; svg.classList.add('locked'); svg.removeAttribute('tabindex'); } };
}

/* ---------- drawn objects ---------- */
// A cost bar: one block for each part of the total. parts: [{ v: text on the block, cap: caption under it, k: 'num' | 'var', wide }]
// Yellow = an amount charged once. Blue = an amount charged for each unit of the variable.
function barHTML(parts, label) {
  return '<div class="rs-bar" role="img" aria-label="' + label + '">' + parts.map(p => '<span class="rs-seg"><span class="rs-blk ' + p.k + (p.wide ? ' wide' : '') + '">' + p.v + '</span><small>' + p.cap + '</small></span>').join('') + '</div>';
}
const TAXI_BAR = () => barHTML([{ v: '$4', cap: 'flag fall', k: 'num' }, { v: '$2', cap: 'km 1', k: 'var' }, { v: '$2', cap: 'km 2', k: 'var' }, { v: '$2', cap: 'km 3', k: 'var' }], 'A $4 block for the flag fall, then a $2 block for each of 3 kilometres');
const PAY_BAR = () => barHTML([{ v: '38 hours × $24', cap: 'normal hours', k: 'var', wide: true }], 'One block: 38 hours at $24 an hour');
const OT_BAR = () => barHTML([{ v: '$912', cap: 'first 38 hours', k: 'num', wide: true }, { v: '$36', cap: 'hour 39', k: 'var' }, { v: '$36', cap: 'hour 40', k: 'var' }], 'A $912 block for the first 38 hours, then a $36 block for hour 39 and for hour 40');

// The tank, holding `level` litres out of 200. The water is the second variable, V.
function tankSVG(level) {
  const y = v => 150 - v * 0.65;
  let s = '<svg class="rs-tank" viewBox="0 0 250 165" role="img" aria-label="A 200 litre tank holding ' + level + ' litres">';
  if (level > 0) s += '<rect class="rs-water" x="70" y="' + y(level) + '" width="100" height="' + (150 - y(level)) + '"/><line class="rs-top" x1="70" y1="' + y(level) + '" x2="170" y2="' + y(level) + '"/>';
  for (let v = 0; v <= 200; v += 40) s += '<line class="rs-tick" x1="62" y1="' + y(v) + '" x2="70" y2="' + y(v) + '"/><text class="g-n" x="57" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
  s += '<path class="rs-wall" d="M70 12V150H170V12"/>' +
    '<text class="rs-lv" x="178" y="' + (y(level) + 5) + '">' + (level > 0 ? level + ' L' : 'empty') + '</text></svg>';
  return s;
}

/* ---------- still pictures for Why? panels and bridges ---------- */
// A picture beside one or two lines of working.
const wy = (pic, lines) => '<div class="wy"><div class="wy-pic">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
// The table of values, still. o.steps: labels between rows; o.ok / o.k: [row, column] cells to tint green (the answer) / yellow (a known number).
function stillTable(heads, rows, o) {
  o = o || {};
  const d = document.createElement('div');
  const tb = makeTable(d, heads, rows);
  if (o.steps) tb.steps(o.steps);
  const tint = (list, cls) => (list || []).forEach(c => d.querySelector('tbody').rows[c[0]].cells[c[1]].classList.add(cls));
  tint(o.ok, 'ok'); tint(o.k, 'k');
  return d.innerHTML;
}
// A grid as a picture. extra: SVG drawn on top. GX and GY turn grid numbers into SVG units (for ymax 14).
const GX = x => 30 + x * 30, GY = y => 234 - y * 15;
function stillGrid(o, extra) {
  const d = document.createElement('div');
  makeGrid(d, Object.assign({ still: true }, o));
  return $('svg', d).outerHTML.slice(0, -6) + (extra || '') + '</svg>';
}
// A dashed step on a grid from point a: 1 across, then `rise` up or down, each leg labelled.
function stepMark(a, rise) {
  const b = [a[0] + 1, a[1] + rise];
  return '<path class="wy-gd" d="M' + GX(a[0]) + ' ' + GY(a[1]) + 'H' + GX(b[0]) + 'V' + GY(b[1]) + '"/>' +
    '<text class="wy-gs" x="' + GX(a[0] + 0.5) + '" y="' + (GY(a[1]) + (rise > 0 ? 14 : -6)) + '" text-anchor="middle">+1</text>' +
    '<text class="wy-gs" x="' + (GX(b[0]) + 5) + '" y="' + (GY(a[1] + rise / 2) + 4) + '">' + (rise > 0 ? '+' : '−') + Math.abs(rise) + '</text>';
}
const startMark = (y, dy) => '<text class="wy-gs" x="' + (GX(0) + 9) + '" y="' + (GY(y) + dy) + '">starts at ' + y + '</text>';
const newPoint = p => '<circle class="wy-new" r="6.5" cx="' + GX(p[0]) + '" cy="' + GY(p[1]) + '"/>';

/* ---------- this lesson's numbers ---------- */
const FARE = d => 2 * d + 4;                     // taxi: $4 flag fall plus $2 per km
const JO = d => 4 * d + 2;                       // Jo's rule, with the rate and the starting value swapped
const D6 = [0, 1, 2, 3, 4, 5];
const T_HEADS = ['Distance ' + mx('d') + ' (km)', 'Fare ' + mx('C') + ' ($)'];
const T_ROWS = D6.map(d => [d, FARE(d)]);
const T_STEPS = ['+2', '+2', '+2', '+2', '+2'];
const TAXI_GRID = { xmax: 5, xl: 'd', yl: 'C' };
const KAYAK = { xmax: 5, xl: 'h', yl: 'C', fixed: [[0, 5], [1, 8], [2, 11], [3, 14]], line: [[0, 5], [3, 14]], label: 'A straight line through (0, 5), (1, 8), (2, 11) and (3, 14)' };
const CANDLE = { xmax: 6, xl: 't', yl: 'H', fixed: [0, 1, 2, 3, 4, 5, 6].map(t => [t, 12 - 2 * t]), line: [[0, 12], [6, 0]], label: 'A straight line going down through (0, 12), (1, 10), (2, 8) and on to (6, 0)' };
const P_HEADS = ['Hours ' + mx('h'), 'A ($)', 'B ($)'];
const PA = x => 60 + 40 * x, PB = x => 90 + 25 * x;
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const pt = p => '<span class="m">(' + p[0] + ', ' + p[1] + ')</span>';
const DIGITS = 'Type a whole number, using digits only.';

const cards = [

/* 1: hook */ {
  prompt: 'A taxi charges a $4 flag fall, then $2 for each kilometre. What does a 3 km trip cost?',
  sub: 'Know how a fare is built and you can check the price of a trip before you get in.',
  why: () => wy(TAXI_BAR(), [
    'The flag fall is charged once: $4. Each kilometre adds $2, so 3 km add ' + mx('3 × 2 = 6') + ' dollars.',
    mx('4 + 6 = 10')
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(TAXI_BAR()));
    const ans = makeAnswer(ctl, 'A 3 km trip costs $', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 10) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 6) return '$6 is 3 × 2, the three kilometres alone. The flag fall is charged as well.';
        if (v === 14) return '14 is 4 × 3 + 2: that charges $4 for every kilometre. The $4 flag fall is paid once. It is the $2 that is paid for each kilometre.';
        if (v === 18) return '18 is (4 + 2) × 3: that pays the flag fall three times. It is charged once, at the start.';
        if (v === 12) return '12 is 4 × 3. The flag fall is charged once, not for each kilometre. Each kilometre costs $2.';
        if (v === 9) return '9 is 4 + 2 + 3. Each of the 3 km costs $2, so multiply before you add the flag fall.';
        if (v === 8) return '$8 covers the flag fall and 2 km. This trip is 3 km.';
        return 'Start with the $4 flag fall. Then add $2 for each of the 3 km.';
      },
      win: () => '$10: the $4 flag fall, plus 3 lots of $2. 4 + 6 = 10.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(10); }
    };
  }
},

/* 2: the table (two-part: starting value, then rate) */ {
  prompt: 'This table shows the taxi fare for 1 to 5 km. What is the fare when ' + mx('d = 0') + ', before the taxi has moved?',
  sub: mx('d') + ' is the distance in km. ' + mx('C') + ' is the fare in dollars.',
  why: () => wy(stillTable(T_HEADS, T_ROWS, { ok: [[0, 1]] }), [
    'When ' + mx('d = 0') + ' no kilometres have been charged, so the fare is the flag fall alone: $4.',
    'The table agrees. Going back one kilometre from $6 takes off $2: ' + mx('6 − 2 = 4') + '.'
  ]),
  then: {
    prompt: 'How much does the fare go up for each extra kilometre?',
    why: () => wy(stillTable(T_HEADS, T_ROWS, { steps: T_STEPS }), [
      'Take each fare from the one below it: ' + mx('6 − 4 = 2') + ', ' + mx('8 − 6 = 2') + ', ' + mx('10 − 8 = 2') + ' and so on.',
      'Every jump is 2. Each extra kilometre adds the same $2 to the fare.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeAnswer(ctl, 'Each extra kilometre adds $', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 2) return true;
          ans.mark('bad');
          if (isNaN(v)) return DIGITS;
          if (v === 4) return '$4 is the flag fall, which is charged once. Compare one row with the next: 4 to 6, then 6 to 8.';
          if (v === 1) return 'The distance goes up by 1 each row. Look at the fare column: how much does it go up?';
          if (v === 10) return '$10 is the rise over all 5 km (14 − 4). How much is that for each single kilometre?';
          if (v === 6) return '$6 is the fare for 1 km, and it includes the flag fall. Find the jump from one fare to the next.';
          return 'Work out 6 − 4, then 8 − 6. Is the jump the same each time?';
        },
        win: () => 'Up $2 for every extra kilometre: 4, 6, 8, 10, 12, 14. The fare changes by the same amount each time.',
        won() { p1.tb.steps(T_STEPS); ans.mark('good'); ans.lock(); },
        solve() { ans.set(2); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const tb = makeTable(stage, T_HEADS, [[0, '?']].concat(T_ROWS.slice(1)));
    const ans = makeAnswer(ctl, 'When ' + mx('d = 0') + ', the fare is $', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 4) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 0) return 'No distance does not mean no fare. What does the taxi charge as soon as you get in?';
        if (v === 2) return '$2 is what each kilometre adds. Go back one row from 1 km: the fare there is $6, and 0 km is one kilometre less.';
        if (v === 6) return '$6 is the fare for 1 km. With 0 km you have paid for one kilometre less.';
        return 'Read up the fare column: 14, 12, 10, 8, 6. What comes next as you go back one more kilometre?';
      },
      win: () => '$4. Before the taxi moves you have paid only the flag fall. This is where the fare starts.',
      won() { tb.set(0, 1, 4); ans.mark('good'); ans.lock(); },
      solve() { ans.set(4); },
      tb,
      recap: () => 'When ' + mx('d = 0') + ' the fare is $4, the flag fall.'
    };
  }
},

/* 3: the graph */ {
  prompt: 'Five rows of the table are plotted. Plot the point for ' + mx('d = 0') + '.',
  sub: 'Distance goes across and fare goes up. Tap the grid to place your point, or use the arrow keys.',
  why: () => wy(stillGrid(Object.assign({ fixed: T_ROWS.slice(1) }, TAXI_GRID), newPoint([0, 4]) + startMark(4, 18) + stepMark([2, 8], 2)), [
    'The row 0 → 4 is the point ' + pt([0, 4]) + ': 0 across, so it sits on the vertical axis, and 4 up.',
    'From there every step of 1 across goes 2 up, so the points make a straight line.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>');
    stage.append(duo);
    makeTable(duo, T_HEADS, T_ROWS);
    const gr = makeGrid(duo, Object.assign({ fixed: T_ROWS.slice(1), max: 1 }, TAXI_GRID), n => ctx.touch(n > 0));
    return {
      check() {
        const p = gr.pts()[0];
        if (p[0] === 0 && p[1] === 4) return true;
        if (p[0] === 0 && p[1] === 0) return pt(p) + ' says 0 km costs $0. But the flag fall is charged before the taxi moves.';
        if (p[0] === 4 && p[1] === 0) return pt(p) + ' is 4 across and 0 up: a 4 km trip for $0. Distance goes across and fare goes up.';
        if (p[0] !== 0) return 'Your point is ' + p[0] + ' across, which is a ' + p[0] + ' km trip. For ' + mx('d = 0') + ' the point sits on the vertical axis.';
        if (p[1] === 2) return '$2 is what each kilometre adds, not the fare at the start. Find the row for 0 km in the table.';
        if (p[1] === 6) return 'That is level with ' + pt([1, 6]) + '. The points drop as you step back to the left. How far does each step drop?';
        return 'You are on the vertical axis, which is right. Now check the height: read the fare for 0 km from the table.';
      },
      win: () => pt([0, 4]) + '. The graph starts on the vertical axis at 4, the flag fall. From there, each step of 1 across goes 2 up.',
      won() { gr.lock(); },
      solve() { gr.set([[0, 4]]); }
    };
  }
},

/* 4 (bridge) */ {
  bridge: true,
  prompt: 'The fare starts at $4 and goes up $2 for each kilometre. 4 is the <b>starting value</b> and 2 is the <b>rate</b>, so the rule is ' + mx('C = 2d + 4') + '.',
  sub: 'The rate multiplies ' + mx('d') + ', because it is charged for every kilometre. The starting value is added once.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillGrid(Object.assign({ fixed: T_ROWS, line: [[0, 4], [5, 14]], label: 'The taxi graph: a line starting at (0, 4) and rising 2 for each 1 across' }, TAXI_GRID), startMark(4, 18) + stepMark([2, 8], 2)) + '</div>'));
  }
},

/* 5: Jo swaps the rate and the starting value (two-part) */ {
  prompt: 'Jo writes the taxi rule as ' + mx('C = 4d + 2') + '. What fare does Jo’s rule give for 3 km?',
  why: () => wy(acrossHTML([[mx('d'), D6], ['Jo’s rule', ['', '', '', 14, '', '']]], { ok: [[1, 3]] }), [
    'Put 3 in place of ' + mx('d') + ': ' + mx('4 × 3 + 2') + '.',
    'Multiply first, then add: ' + mx('12 + 2 = 14') + '.'
  ]),
  then: {
    prompt: 'Jo’s rule gives $14, but 3 km really costs $10. What did Jo get wrong?',
    why: () => wy(acrossHTML([[mx('d'), D6], ['Fare ' + mx('C'), D6.map(FARE)], [mx('4d + 2'), D6.map(JO)]], { k: [[1, 3]], off: [[2, 3]] }), [
      'Jo’s rule charges $4 for every kilometre and adds $2 once. The taxi does the opposite, so the rule is ' + mx('C = 2d + 4') + '.',
      'The two rules agree at ' + mx('d = 1') + ' (both give 6), but only by luck. Testing ' + mx('d = 3') + ' shows the difference: 10 against 14.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ch = makeChoices(ctl, [
        'Jo should add before multiplying',
        'Jo swapped the rate and the starting value',
        'Nothing: the table is wrong and 3 km costs $14',
        'Jo should have written ' + mx('C = 6d')
      ], ctx);
      const fb = [
        'Adding first gives 4 × (3 + 2) = 20, which is even further from $10. Look at what each number in Jo’s rule is doing. Which one is the price for each kilometre?',
        '',
        'The table comes from the taxi itself: a $4 flag fall plus 3 lots of $2 is $10. The rule has to match the taxi, not the other way round.',
        'Test it: 6 × 3 = 18, not 10. That rule pays the flag fall again for every kilometre.'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return fb[s]; },
        win: () => 'Jo’s rule charges $4 for every kilometre and adds $2 once. The taxi charges $2 for every kilometre and $4 once. The rate is the number that multiplies ' + mx('d') + ': ' + mx('C = 2d + 4') + '.',
        won() { ch.mark(1, 'good'); ch.lock(); D6.forEach(d => p1.tb.set(2, d, JO(d))); },
        solve() { ch.set([1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const tb = makeAcross(stage, [[mx('d') + ' (km)', D6], ['Fare ' + mx('C') + ' ($)', D6.map(FARE)], ['Jo’s rule', ['', '', '', '?', '', '']]]);
    const ans = makeAnswer(ctl, 'For 3 km, Jo’s rule gives $', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 14) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 10) return '$10 is the taxi’s real fare for 3 km. Work out what Jo’s rule gives: put 3 in place of ' + mx('d') + ' in ' + mx('4d + 2') + '.';
        if (v === 12) return '12 is 4 × 3, the first part of Jo’s rule. What does the rest of the rule tell you to do?';
        if (v === 18 || v === 20) return 'Multiply before you add: work out 4 × 3 first, then add the 2.';
        if (v === 9) return '9 is 4 + 3 + 2. ' + mx('4d') + ' means 4 × ' + mx('d') + ', so multiply 4 by 3 first.';
        if (v === 45) return mx('4d') + ' means 4 × ' + mx('d') + ', not the digits 4 and 3 side by side. Work out 4 × 3, then add 2.';
        return 'Put 3 in place of ' + mx('d') + ': work out 4 × 3, then add 2.';
      },
      win: () => 'Jo’s rule gives $14, because 4 × 3 + 2 = 14. But the table says 3 km costs $10, so something is wrong.',
      won() { tb.set(2, 3, 14); ans.mark('good'); ans.lock(); },
      solve() { ans.set(14); },
      tb,
      recap: () => 'Jo’s rule ' + mx('C = 4d + 2') + ' gives $14 for 3 km. The taxi charges $10.'
    };
  }
},

/* 6: tank after 4 minutes */ {
  prompt: 'A full 200 L tank drains at 20 L each minute. How much water is left after 4 minutes?',
  why: () => wy(tankSVG(120), [
    'Each minute takes 20 L, so 4 minutes take ' + mx('4 × 20 = 80') + ' litres.',
    'Take that from the 200 L it started with: ' + mx('200 − 80 = 120') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = h('<div class="rs-tankbox">' + tankSVG(200) + '</div>');
    stage.append(pic, h('<div class="readout">Drains 20 L each minute</div>'));
    const ans = makeAnswer(ctl, 'Litres left after 4 minutes:', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 120) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 80) return '80 L is how much has drained out (4 × 20). The question asks how much is left in the tank.';
        if (v === 180) return '180 L is what is left after 1 minute. Four minutes have passed.';
        if (v === 196) return '196 is 200 − 4. Each minute drains 20 L, not 1 L.';
        if (v === 280) return '280 is 200 + 80. The tank is draining, so the volume goes down.';
        if (v === 176) return '176 is 200 − 20 − 4. The tank loses 20 L in each of the 4 minutes.';
        return 'Work out how much drains in 4 minutes, at 20 L each minute. Then take that from 200.';
      },
      win: () => '120 L. In 4 minutes, 4 × 20 = 80 L drains out, and 200 − 80 = 120.',
      won() { pic.innerHTML = tankSVG(120); ans.mark('good'); ans.lock(); },
      solve() { ans.set(120); }
    };
  }
},

/* 7: the tank's rule */ {
  prompt: 'Which rule gives the volume ' + mx('V') + ' litres left in the tank after ' + mx('t') + ' minutes?',
  why: () => wy(acrossHTML([[mx('t'), [0, 1, 2, 3, 4]], [mx('20t'), [0, 20, 40, 60, 80]], [mx('V'), [200, 180, 160, 140, 120]]], { k: [[2, 0]] }), [
    'The tank starts at 200. Each minute takes off 20, so after ' + mx('t') + ' minutes ' + mx('20t') + ' litres have gone.',
    mx('V = 200 − 20t') + '. Check ' + mx('t = 4') + ': ' + mx('200 − 80 = 120') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(acrossHTML([[mx('t') + ' (min)', [0, 1, 2, 3, 4]], [mx('V') + ' (L)', [200, 180, 160, 140, 120]]])));
    const ch = makeChoices(ctl, [mx('V = 200t − 20'), mx('V = 200 + 20t'), mx('V = 200 − 20t'), mx('V = 20t − 200')], ctx);
    const fb = [
      'It fits ' + mx('t = 1') + ': 200 × 1 − 20 = 180. Now test ' + mx('t = 2') + ': 200 × 2 − 20 = 380, but the table says 160. Which number is there at the start, and which one goes with each minute?',
      'Test ' + mx('t = 1') + ': 200 + 20 = 220, but the table says 180. Is the volume going up or down?',
      '',
      'Test ' + mx('t = 0') + ': 20 × 0 − 200 = −200, but the tank starts with 200 L in it.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => mx('V = 200 − 20t') + '. The starting value is 200. The rate is 20 L down each minute, so ' + mx('20t') + ' is taken away.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 8: when is it empty */ {
  prompt: 'The tank follows ' + mx('V = 200 − 20t') + '. After how many minutes is it empty?',
  why: () => wy(tankSVG(0), [
    'Empty means ' + mx('V = 0') + ', so ' + mx('20t') + ' has to take away all 200 litres.',
    mx('200 ÷ 20 = 10') + '. Check: ' + mx('200 − 20 × 10 = 0') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = h('<div class="rs-tankbox">' + tankSVG(200) + '</div>');
    stage.append(pic, h('<div class="readout">' + mx('V = 200 − 20t') + '</div>'));
    const ans = makeAnswer(ctl, 'Minutes until the tank is empty:', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 10) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 0) return 'At ' + mx('t = 0') + ' the tank is full: ' + mx('V = 200') + '. When does ' + mx('V') + ' reach 0?';
        if (v === 180) return '180 is 200 − 20, the litres left after 1 minute. The question asks for a time: when does ' + mx('V') + ' reach 0?';
        if (v === 200) return '200 is the starting volume in litres. How many minutes of draining 20 L does it take to use it all up?';
        if (v === 4000) return '4000 is 200 × 20. The tank loses 20 L each minute, so ask how many lots of 20 there are in 200.';
        const gone = 20 * v;
        return 'Test ' + mx('t = ' + v) + ': 20 × ' + v + ' = ' + gone + ' L would have drained' + (gone < 200 ? ', so ' + (200 - gone) + ' L is still left. Try a later time.' : ', which is more than the 200 L in the tank. Try an earlier time.');
      },
      win: () => '10 minutes. Empty means ' + mx('V = 0') + ', and 20 × 10 = 200 takes away the whole tank: 200 − 200 = 0.',
      won() { pic.innerHTML = tankSVG(0); ans.mark('good'); ans.lock(); },
      solve() { ans.set(10); }
    };
  }
},

/* 9: the rule gives a negative volume */ {
  prompt: 'At ' + mx('t = 12') + ' the rule gives ' + mx('V = −40') + '. What does that mean for the tank?',
  why: () => wy(acrossHTML([[mx('t'), [8, 9, 10, 11, 12]], [mx('200 − 20t'), [40, 20, 0, '−20', '−40']]], { ok: [[1, 2]], off: [[1, 3], [1, 4]] }), [
    'The tank is empty at ' + mx('t = 10') + ', and a tank cannot hold less than 0 L.',
    'The rule keeps taking off 20 anyway. It only describes the tank from ' + mx('t = 0') + ' to ' + mx('t = 10') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(acrossHTML([[mx('t') + ' (min)', [8, 9, 10, 11, 12]], [mx('200 − 20t'), [40, 20, 0, '−20', '−40']]])));
    const ch = makeChoices(ctl, [
      'The tank holds −40 L of water',
      'The rule was wrong from the start',
      'The tank has started to fill again',
      'The tank ran dry earlier, so the rule no longer fits'
    ], ctx);
    const fb = [
      'A tank cannot hold less than nothing. Look along the table: what was in the tank at ' + mx('t = 10') + '?',
      'Test the rule earlier on: at ' + mx('t = 4') + ' it gives 200 − 80 = 120, which matches the tank. It worked while there was water to drain.',
      'Nothing is filling the tank, and the numbers in the table are still going down. What happened at ' + mx('t = 10') + '?',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 3) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => 'The tank is empty at 10 minutes and stays empty. The rule only describes the tank from ' + mx('t = 0') + ' to ' + mx('t = 10') + '. After that, its answers mean nothing.',
      won() { ch.mark(3, 'good'); ch.lock(); },
      solve() { ch.set([3]); }
    };
  }
},

/* 10 (bridge) */ {
  bridge: true,
  prompt: 'A rule that describes a real situation is called a <b>model</b>. A model only fits while its values make sense: for the tank, from 0 to 10 minutes.',
  sub: 'The tank’s rate is 20 L down each minute, so its rule takes ' + mx('20t') + ' away from the starting value.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + acrossHTML([[mx('t') + ' (min)', [0, 2, 4, 6, 8, 10, 11, 12]], [mx('200 − 20t'), [200, 160, 120, 80, 40, 0, '−20', '−40']]], { k: [[1, 0]], off: [[1, 6], [1, 7]] }) + '</div>'));
  }
},

/* 11: pay */ {
  prompt: 'Ava earns $24 an hour. What is the pay for 38 hours of work?',
  why: () => wy(PAY_BAR(), [
    'Every hour earns $24, so 38 hours earn ' + mx('24 × 38') + '. One way: ' + mx('24 × 40 = 960') + ', then take off 2 lots of 24.',
    mx('960 − 48 = 912')
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(PAY_BAR()));
    const ans = makeAnswer(ctl, 'Pay for 38 hours: $', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 912) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 62) return '62 is 24 + 38. Each of the 38 hours earns $24, so multiply.';
        if (v === 960) return '$960 is 24 × 40. Ava worked 38 hours, which is 2 hours fewer.';
        if (v === 936 || v === 888) return 'You are one hour out: that is the pay for ' + (v / 24) + ' hours. Ava worked 38.';
        return 'Work out 38 lots of $24. One way: find 24 × 40, then take off 2 lots of 24.';
      },
      win: () => '$912. The pay starts at $0 and goes up $24 for every hour worked: ' + mx('P = 24h') + ', and 24 × 38 = 912.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(912); }
    };
  }
},

/* 12: overtime */ {
  prompt: 'After 38 hours, Ava is paid time and a half: $36 an hour. What is the pay for a 40-hour week?',
  sub: 'The first 38 hours still pay $24 an hour, which is $912.',
  why: () => wy(OT_BAR(), [
    'The first 38 hours pay $912. The overtime is ' + mx('40 − 38 = 2') + ' hours at $36: ' + mx('2 × 36 = 72') + '.',
    mx('912 + 72 = 984')
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(OT_BAR()));
    const ans = makeAnswer(ctl, 'Pay for 40 hours: $', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 984) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 960) return '$960 is 24 × 40: that pays all 40 hours at the normal rate. The last 2 hours are paid at $36.';
        if (v === 1440) return '$1440 is 36 × 40: that pays every hour at the overtime rate. Only the hours after 38 earn $36.';
        if (v === 948) return '$948 is 912 + 36, which covers one overtime hour. How many hours past 38 is a 40-hour week?';
        if (v === 72) return '$72 is the overtime pay alone. Add it to the pay for the first 38 hours.';
        if (v === 912) return '$912 is the pay for the first 38 hours. Hours 39 and 40 are paid as well, at $36 each.';
        return 'Start from $912 for the first 38 hours. How many overtime hours are there, and what is each one worth?';
      },
      win: () => '$984. The first 38 hours pay $912, then 2 overtime hours pay 2 × 36 = 72. A new rate starts from a new starting value: 912 + 72 = 984.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(984); }
    };
  }
},

/* 13: two plumbers (two-part) */ {
  prompt: 'Plumber A charges a $60 call-out fee plus $40 an hour. Plumber B charges $90 plus $25 an hour. What does a 3-hour job cost with each?',
  why: () => wy(stillTable(P_HEADS, [[0, 60, 90], [3, '60 + 40 × 3', '90 + 25 × 3']], { k: [[0, 1], [0, 2]] }), [
    'Plumber A: ' + mx('60 + 40 × 3 = 60 + 120 = 180') + '.',
    'Plumber B: ' + mx('90 + 25 × 3 = 90 + 75 = 165') + '.'
  ]),
  then: {
    prompt: 'A is cheaper to call out, but dearer for 3 hours. For how many hours do the two plumbers cost the same?',
    why: () => wy(stillTable(P_HEADS, [0, 1, 2, 3].map(x => [x, PA(x), PB(x)]), { ok: [[2, 1], [2, 2]] }), [
      'At the start B is $30 dearer. Each hour A goes up $40 and B goes up $25, so A closes the gap by $15 an hour.',
      mx('30 ÷ 15 = 2') + ' hours. Check: ' + mx('60 + 80 = 140') + ' and ' + mx('90 + 50 = 140') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const tb = p1.tb;
      tb.insert(1, ['?', '', '']);
      const ans = makeAnswer(ctl, 'They cost the same when the hours are', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 2) return true;
          ans.mark('bad');
          if (isNaN(v)) return DIGITS;
          if (v === 0) return 'At 0 hours you pay only the call-out fees: $60 for A and $90 for B, so A is $30 cheaper. How does that gap change with each hour?';
          if (v === 3) return 'That is the job you just costed: A is $180 and B is $165, so A is already dearer. They matched earlier than that.';
          if (v === 30) return '$30 is the gap between the call-out fees, not a number of hours. How much of that gap closes each hour?';
          if (v === 15) return '$15 is how much faster A’s cost grows each hour (40 − 25). How many hours does it take to close the $30 gap in call-out fees?';
          const a = PA(v), b = PB(v);
          return 'Test ' + plural(v, 'hour') + ': A costs 60 + 40 × ' + v + ' = $' + a + ' and B costs 90 + 25 × ' + v + ' = $' + b + '. ' + (a < b ? 'A is still cheaper, so try more hours.' : 'A is already dearer, so try fewer hours.');
        },
        win: () => 'At 2 hours both cost $140: 60 + 80 = 140 and 90 + 50 = 140. For shorter jobs A is cheaper. For longer jobs B is cheaper.',
        won() { tb.set(1, 0, 2); tb.set(1, 1, 140); tb.set(1, 2, 140); ans.mark('good'); ans.lock(); },
        solve() { ans.set(2); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const tb = makeTable(stage, P_HEADS, [[0, 60, 90], [3, '?', '?']]);
    const pr = makePair(ctl, [{ label: 'Plumber A: $' }, { label: 'Plumber B: $' }], ctx);
    const hintA = v => v === 120 ? '$120 is 40 × 3, Plumber A’s hours alone. The call-out fee is charged too.'
      : v === 300 ? '300 is (60 + 40) × 3: that pays A’s call-out fee three times. It is charged once.'
      : v === 220 ? '220 is 60 × 3 + 40: that pays A’s call-out fee every hour. The $40 is the hourly rate, so it is the 40 that multiplies the 3.'
      : v === 100 ? '$100 is Plumber A’s cost for 1 hour. This job takes 3 hours.'
      : 'For Plumber A, start with the $60 call-out fee, then add 3 hours at $40.';
    const hintB = v => v === 75 ? '$75 is 25 × 3, Plumber B’s hours alone. The call-out fee is charged too.'
      : v === 345 ? '345 is (90 + 25) × 3: that pays B’s call-out fee three times. It is charged once.'
      : v === 295 ? '295 is 90 × 3 + 25: that pays B’s call-out fee every hour. The $25 is the hourly rate, so it is the 25 that multiplies the 3.'
      : v === 115 ? '$115 is Plumber B’s cost for 1 hour. This job takes 3 hours.'
      : 'For Plumber B, start with the $90 call-out fee, then add 3 hours at $25.';
    return {
      check() {
        const [a, b] = pr.values();
        if (a === 180 && b === 165) return true;
        if (isNaN(a) || isNaN(b)) { pr.mark(isNaN(a) ? 0 : 1, 'bad'); return 'Type a whole number in both boxes, using digits only.'; }
        if (a === 165 && b === 180) { pr.mark(0, 'bad'); pr.mark(1, 'bad'); return 'Check which plumber is which. A is the one with the $60 call-out fee and $40 an hour.'; }
        if (a !== 180) { pr.mark(0, 'bad'); if (b !== 165) pr.mark(1, 'bad'); return (b === 165 ? 'Plumber B is right. ' : '') + hintA(a); }
        pr.mark(1, 'bad');
        return 'Plumber A is right. ' + hintB(b);
      },
      win: () => 'A costs 60 + 40 × 3 = $180 and B costs 90 + 25 × 3 = $165. B has the bigger starting value but the smaller rate, so B is cheaper for this job.',
      won() { tb.set(1, 1, 180); tb.set(1, 2, 165); pr.mark(0, 'good'); pr.mark(1, 'good'); pr.lock(); },
      solve() { pr.set([180, 165]); },
      tb,
      recap: () => 'For 3 hours, Plumber A ($60 plus $40 an hour) costs $180 and Plumber B ($90 plus $25 an hour) costs $165.'
    };
  }
},

/* 14: read the starting value and the rate from a graph */ {
  prompt: 'This graph shows the cost ' + mx('C') + ' dollars of hiring a kayak for ' + mx('h') + ' hours. Read off the starting value and the rate.',
  why: () => wy(stillGrid(KAYAK, startMark(5, 18) + stepMark([1, 8], 3)), [
    'The starting value is the cost when ' + mx('h = 0') + ', where the line meets the vertical axis: 5.',
    'The rate is the climb for each step of 1 across. From ' + pt([1, 8]) + ' to ' + pt([2, 11]) + ' is ' + mx('11 − 8 = 3') + '.'
  ]),
  build(stage, ctl, ctx) {
    makeGrid(stage, Object.assign({ still: true }, KAYAK));
    const pr = makePair(ctl, [{ label: 'Starting value: $' }, { label: 'Rate: $', after: 'an hour' }], ctx);
    return {
      check() {
        const [s, r] = pr.values();
        if (s === 5 && r === 3) return true;
        if (isNaN(s) || isNaN(r)) { pr.mark(isNaN(s) ? 0 : 1, 'bad'); return 'Type a whole number in both boxes, using digits only.'; }
        if (s === 3 && r === 5) { pr.mark(0, 'bad'); pr.mark(1, 'bad'); return 'You have found both numbers, but they are in the wrong boxes. The starting value is the cost at ' + mx('h = 0') + '. The rate is the climb for each extra hour.'; }
        if (s !== 5) {
          pr.mark(0, 'bad'); if (r !== 3) pr.mark(1, 'bad');
          const pre = r === 3 ? 'The rate is right. ' : '';
          if (s === 0) return pre + 'The line does not start at 0. Look at where it meets the vertical axis, at ' + mx('h = 0') + '.';
          if (s === 8) return pre + '$8 is the cost for 1 hour. The starting value is the cost at ' + mx('h = 0') + '.';
          if (s === 14) return pre + '$14 is the cost at the last point, after 3 hours. The starting value is the cost at ' + mx('h = 0') + '.';
          return pre + 'For the starting value, find the point where ' + mx('h = 0') + ', on the vertical axis. How high is it?';
        }
        pr.mark(1, 'bad');
        if (r === 8) return 'The starting value is right. $8 is the whole cost for 1 hour, and it includes the starting value. How much does the cost climb from one point to the next?';
        if (r === 1) return 'The starting value is right. 1 is the step across, one hour. How far does the line climb for that step?';
        if (r === 9) return 'The starting value is right. $9 is the climb over all 3 hours (14 − 5). How much is that for each hour?';
        return 'The starting value is right. For the rate, pick two points next to each other, such as ' + pt([1, 8]) + ' and ' + pt([2, 11]) + '. How far up is the second from the first?';
      },
      win: () => 'The line starts at 5 on the vertical axis, so the starting value is $5. It climbs 3 for each step of 1 across, so the rate is $3 an hour.',
      won() { pr.mark(0, 'good'); pr.mark(1, 'good'); pr.lock(); },
      solve() { pr.set([5, 3]); }
    };
  }
},

/* 15: build the rule from the graph */ {
  prompt: 'Build the rule for the kayak graph.',
  sub: 'Use the starting value and the rate. Drag tiles into the box, or tap them. Tap a tile in the box to remove it.',
  why: () => wy(stillGrid(KAYAK, startMark(5, 18) + stepMark([1, 8], 3)), [
    'The cost starts at 5. Each hour adds 3, so ' + mx('h') + ' hours add ' + mx('3h') + '.',
    mx('C = 3h + 5') + '. Check ' + mx('h = 2') + ': ' + mx('6 + 5 = 11') + ', and ' + pt([2, 11]) + ' is on the line.'
  ]),
  build(stage, ctl, ctx) {
    const f = x => 3 * x + 5;
    const duo = h('<div class="duo"></div>'), row = h('<div class="rule-row">' + mx('C =') + '</div>');
    stage.append(duo);
    makeGrid(duo, Object.assign({ still: true }, KAYAK));
    duo.append(row);
    const bd = makeBuilder(row, ctl, ['h', '+', '×', '3', '5', '8'], ctx);
    const same = (t, g) => [0, 1, 2, 3, 7].every(v => evalToks(t, 'h', v) === g(v));
    return {
      check() {
        const t = bd.toks();
        if (evalToks(t, 'h', 2) == null) return 'That isn’t a complete rule yet. Put + or × between each pair of tiles.';
        if (same(t, f)) return true;
        if (!t.includes('h')) return 'Your rule has no ' + mx('h') + ', so every hire would cost the same. The cost has to change when the hours change.';
        if (same(t, x => 5 * x + 3)) return 'Test ' + mx('h = 0') + ': your rule gives 3, but the graph starts at 5. Which number is there before any hours pass, and which one is added for each hour?';
        if (same(t, x => 3 * x)) return mx('3 × h') + ' gives 0 when ' + mx('h = 0') + ', but the graph starts above 0. What has to be added?';
        if (same(t, x => x + 5)) return mx('h + 5') + ' climbs 1 for each hour. Test ' + mx('h = 1') + ': 1 + 5 = 6, but the graph shows 8.';
        if (same(t, x => 8 * x)) return '8 is the cost for 1 hour, which already includes the starting value. Test ' + mx('h = 2') + ': 8 × 2 = 16, but the graph shows 11.';
        const v = [0, 1, 2, 3, 7].find(k => evalToks(t, 'h', k) !== f(k));
        return 'Test it with ' + mx('h = ' + v) + '. The graph shows ' + f(v) + ', but your rule gives ' + evalToks(t, 'h', v) + '.';
      },
      win: () => mx('C = ' + bd.toks().join(' ')) + '. The rate, 3, multiplies ' + mx('h') + '. The starting value, 5, is added once. In short: ' + mx('C = 3h + 5') + '.',
      won() { bd.lock(); },
      solve() { bd.set(['3', '×', 'h', '+', '5']); }
    };
  }
},

/* 16: a graph that goes down */ {
  prompt: 'A candle burns down steadily. The graph shows its height ' + mx('H') + ' cm after ' + mx('t') + ' hours. Which rule matches the graph?',
  why: () => wy(stillGrid(CANDLE, startMark(12, -8) + stepMark([2, 8], -2)), [
    'The line starts at 12 on the vertical axis. For each step of 1 across it drops 2, so ' + mx('2t') + ' is taken away.',
    mx('H = 12 − 2t') + '. Check ' + mx('t = 6') + ': ' + mx('12 − 12 = 0') + ', where the candle has burnt out.'
  ]),
  build(stage, ctl, ctx) {
    makeGrid(stage, Object.assign({ still: true }, CANDLE));
    const ch = makeChoices(ctl, [mx('H = 12t − 2'), mx('H = 12 + 2t'), mx('H = 2 − 12t'), mx('H = 12 − 2t')], ctx);
    const fb = [
      'It fits ' + mx('t = 1') + ': 12 × 1 − 2 = 10. Now test ' + mx('t = 0') + ': it gives −2, but the candle starts well above 0. The starting value stands alone. The rate goes with ' + mx('t') + '.',
      'Test ' + mx('t = 1') + ': 12 + 2 = 14, but the graph shows 10. Is the line going up or down?',
      'Test ' + mx('t = 0') + ': it gives 2, but look at where the line meets the vertical axis. Which number is the starting value, and which is the change each hour?',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 3) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => mx('H = 12 − 2t') + '. The starting value is 12 cm. The rate is 2 cm down each hour, so ' + mx('2t') + ' is taken away. The candle is gone at ' + mx('t = 6') + '.',
      won() { ch.mark(3, 'good'); ch.lock(); },
      solve() { ch.set([3]); }
    };
  }
},

/* 17: wrap-up */ {
  prompt: 'A gym charges a $30 joining fee plus $12 a week. Agree or disagree with each student’s rule.',
  sub: mx('C') + ' is the total cost in dollars after ' + mx('w') + ' weeks.',
  why: () => wy(acrossHTML([[mx('w'), [0, 1, 2, 3]], [mx('12w'), [0, 12, 24, 36]], [mx('C'), [30, 42, 54, 66]]], { k: [[2, 0]] }), [
    'The starting value is the cost at ' + mx('w = 0') + ': the $30 joining fee. The rate is $12 a week, so ' + mx('w') + ' weeks add ' + mx('12w') + '.',
    mx('C = 12w + 30') + ' gives 30, 42, 54 and 66. Leo’s rule gives 12 at ' + mx('w = 0') + ', and Priya’s gives 84 at ' + mx('w = 2') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Leo', say: '“The 30 comes first, so ' + mx('C = 30w + 12') + '.”', agree: false, hint: 'Test Leo’s rule at w = 0, before any weeks have passed.', why: 'At w = 0 it gives $12, but joining costs $30. Leo swapped the rate and the starting value.' },
      { who: 'Priya', say: '“The first week costs $42, so ' + mx('C = 42w') + '.”', agree: false, hint: 'Test Priya’s rule for 2 weeks. Is the joining fee paid again?', why: 'Two weeks cost 30 + 12 + 12 = $54, not $84. The joining fee is paid once.' },
      { who: 'Tom', say: '“It starts at 30 and goes up 12 each week, so ' + mx('C = 12w + 30') + '.”', agree: true, hint: 'Test Tom’s rule at w = 0 and at w = 1.', why: 'Starting value 30, rate 12. Check w = 2: 24 + 30 = 54.' }
    ];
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
    const explain = (i, cls, txt) => { rows[i].row.classList.add(cls); const w = $('.why', rows[i].row); if (w) w.remove(); rows[i].row.append(h('<p class="why">' + (txt || claims[i].why) + '</p>')); };
    ctl.append(list);
    return {
      check() {
        const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => explain(i, 'bad', claims[i].hint));
        return wrong.length === 1 ? 'Look again at what ' + claims[wrong[0]].who + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => claims[i].who)) + '. The notes under them give hints.';
      },
      win: () => 'Tom has it. The starting value is what you pay at w = 0, and the rate multiplies the weeks. After 10 weeks: 12 × 10 + 30 = $150.',
      won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good'); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  }
}
];

const SECTIONS = [[0, 'Taxi fare'], [4, 'Testing a rule'], [5, 'Draining tank'], [10, 'Pay'], [12, 'Two plumbers'], [13, 'From a graph'], [16, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A starting value and a rate make a rule.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const up = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 2V36H38" fill="none" stroke="#2B2D2F" stroke-width="2.5"/><path d="M4 26L34 6" fill="none" stroke="#2F6FED" stroke-width="3" stroke-linecap="round"/><circle cx="4" cy="26" r="4" fill="#2B2D2F"/></svg>';
  const down = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 2V36H38" fill="none" stroke="#2B2D2F" stroke-width="2.5"/><path d="M4 8L32 36" fill="none" stroke="#2F6FED" stroke-width="3" stroke-linecap="round"/></svg>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + up + '</span><span>The <b>starting value</b> is the amount when the variable is 0. On a graph it is where the line meets the vertical axis.</span></li>' +
    '<li><span class="art"><span class="m">+2</span></span><span>The <b>rate</b> is the change for each extra 1. It multiplies the variable: $4 to start and $2 a kilometre is ' + mx('C = 2d + 4') + '.</span></li>' +
    '<li><span class="art"><span class="m">10 ≠ 14</span></span><span>Swapping the two numbers gives a different rule. Test a value to check: at ' + mx('d = 3') + ', ' + mx('4d + 2') + ' gives 14, not 10.</span></li>' +
    '<li><span class="art">' + down + '</span><span>A rate can go down: ' + mx('V = 200 − 20t') + '. A model only fits while its values make sense.</span></li></ul>'));
}
