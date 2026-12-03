/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "C = 3g + 20" -> maths markup. A single letter (with or without a number in front) becomes a variable:
// lower case is the first variable (blue), upper case is the second variable (purple).
// first: letters to colour as the first variable whatever their case (the C in F = 1.8C + 32).
function mx(s, first) {
  return '<span class="m">' + String(s).split(' ').map(t => {
    const m = /^(\(?[−-]?[\d.]*)([a-zA-Z])(\)?)$/.exec(t);
    if (!m) return t;
    const second = m[2] === m[2].toUpperCase() && !(first || '').includes(m[2]);
    return m[1] + '<i class="v' + (second ? ' y' : '') + '">' + m[2] + '</i>' + m[3];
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

// One whole-number answer (0 and up). after: a unit printed after the box.
function makeAnswer(host, label, ctx, after) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="5">' + (after ? '<span>' + after + '</span>' : '') + '</div>');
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
    tint(i, j, cls) { trs[i].children[j].classList.add(cls); },
    steps(list) { trs.forEach((tr, i) => { tr.lastElementChild.innerHTML = i && list[i - 1] ? '<span>' + list[i - 1] + '</span>' : ''; }); }
  };
}

// A table laid across the page. rows: [header HTML, values]; '?' marks the cell being asked about.
// o.ok / o.k / o.off: [row, column] cells to tint green (the answer) / yellow (a known number) / strike out (no meaning).
function acrossHTML(rows, o) {
  o = o || {};
  const has = (list, i, j) => (list || []).some(c => c[0] === i && c[1] === j);
  return '<table class="tov across">' + rows.map((r, i) => '<tr><th>' + r[0] + '</th>' + r[1].map((v, j) => {
    const cls = v === '?' ? 'ask' : has(o.ok, i, j) ? 'ok' : has(o.k, i, j) ? 'k' : has(o.off, i, j) ? 'ml-off' : '';
    return '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + (v == null ? '' : v) + '</td>';
  }).join('') + '</tr>').join('') + '</table>';
}
function makeAcross(host, rows) {
  const t = h(acrossHTML(rows));
  host.append(t);
  return { set(i, j, v) { const c = t.rows[i].cells[j + 1]; c.className = 'pop'; c.textContent = v; } };
}

// A first-quadrant graph with its own scale on each axis, drawn as a picture (nothing to drag).
// o: { xmax, ymax, xs, ys: gap between gridlines, xn, yn: number every n-th gridline, xl, yl: axis letters,
//      pts: [[x, y]] data points, tags: print each point's coordinates beside it, line: [[x, y], [x, y]] the model (blue),
//      extra(PX, PY): more SVG, drawn under the points, label: what the picture shows }
function plotSVG(o) {
  const L = 44, T = 24, W = 270, H = 180, nx = Math.round(o.xmax / o.xs), ny = Math.round(o.ymax / o.ys);
  const PX = x => +(L + x / o.xmax * W).toFixed(1), PY = y => +(T + H - y / o.ymax * H).toFixed(1);
  let s = '<svg class="ml-plot" viewBox="0 0 ' + (L + W + 36) + ' ' + (T + H + 24) + '" role="img" aria-label="' + o.label + '">' +
    '<rect class="g-bg" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>';
  for (let i = 1; i <= nx; i++) {
    const x = i * o.xs;
    s += '<line class="g-l" x1="' + PX(x) + '" y1="' + T + '" x2="' + PX(x) + '" y2="' + (T + H) + '"/>' +
      (i % (o.xn || 1) ? '' : '<text class="g-n" x="' + PX(x) + '" y="' + (T + H + 15) + '" text-anchor="middle">' + x + '</text>');
  }
  for (let j = 1; j <= ny; j++) {
    const y = j * o.ys;
    s += '<line class="g-l" x1="' + L + '" y1="' + PY(y) + '" x2="' + (L + W) + '" y2="' + PY(y) + '"/>' +
      (j % (o.yn || 1) ? '' : '<text class="g-n" x="' + (L - 6) + '" y="' + (PY(y) + 4) + '" text-anchor="end">' + y + '</text>');
  }
  s += '<text class="g-n" x="' + (L - 6) + '" y="' + (T + H + 15) + '" text-anchor="end">0</text>' +
    '<path class="g-ax" d="M' + L + ' ' + (T - 8) + 'V' + (T + H) + 'H' + (L + W + 8) + '"/>' +
    '<text class="g-v gx" x="' + (L + W + 13) + '" y="' + (T + H + 5) + '">' + o.xl + '</text><text class="g-v gy" x="' + (L + 7) + '" y="' + (T - 5) + '">' + o.yl + '</text>';
  if (o.line) s += '<line class="ml-line" x1="' + PX(o.line[0][0]) + '" y1="' + PY(o.line[0][1]) + '" x2="' + PX(o.line[1][0]) + '" y2="' + PY(o.line[1][1]) + '"/>';
  if (o.extra) s += o.extra(PX, PY);
  (o.pts || []).forEach(p => {
    s += '<circle class="g-p" r="5.5" cx="' + PX(p[0]) + '" cy="' + PY(p[1]) + '"/>' +
      (o.tags ? '<text class="ml-tag" x="' + (PX(p[0]) - 8) + '" y="' + (PY(p[1]) - 8) + '" text-anchor="end">(' + p[0] + ', ' + p[1] + ')</text>' : '');
  });
  return s + '</svg>';
}
function makePlot(host, o) {
  const box = h('<div class="ml-plotbox"></div>');
  box.innerHTML = plotSVG(o);
  host.append(box);
  return { draw(o2) { box.innerHTML = plotSVG(o2); } };
}
// Marks for a plot's `extra`. riseRun: a dashed step from point a across, then up, to point b, each leg labelled.
// startAt: a green point where the line meets the vertical axis, with a label. both: several marks together.
const riseRun = (a, b, runL, riseL) => (PX, PY) => '<path class="wy-gd" d="M' + PX(a[0]) + ' ' + PY(a[1]) + 'H' + PX(b[0]) + 'V' + PY(b[1]) + '"/>' +
  '<text class="wy-gs" x="' + (PX(a[0]) + PX(b[0])) / 2 + '" y="' + (PY(a[1]) + 14) + '" text-anchor="middle">' + runL + '</text>' +
  '<text class="wy-gs" x="' + (PX(b[0]) + 5) + '" y="' + ((PY(a[1]) + PY(b[1])) / 2 + 4) + '">' + riseL + '</text>';
const startAt = (y, txt, dy) => (PX, PY) => '<circle class="wy-new" r="6" cx="' + PX(0) + '" cy="' + PY(y) + '"/>' +
  '<text class="wy-gs" x="' + (PX(0) + 10) + '" y="' + (PY(y) + dy) + '">' + txt + '</text>';
const both = (...f) => (PX, PY) => f.map(g => g(PX, PY)).join('');

/* ---------- drawn objects ---------- */
// A bar: one block for each part of the total. parts: [{ v: text on the block, cap: caption under it, k: 'num' | 'var' }]
// Yellow = an amount added once. Blue = an amount added for each unit of the variable.
function barHTML(parts, label) {
  return '<div class="ml-bar" role="img" aria-label="' + label + '">' + parts.map(p => '<span class="ml-seg"><span class="ml-blk ' + p.k + '">' + p.v + '</span><small>' + p.cap + '</small></span>').join('') + '</div>';
}
const ROAST_BAR = () => barHTML([{ v: '20 min', cap: 'added once', k: 'num' }, { v: '40 min', cap: 'kg 1', k: 'var' }, { v: '40 min', cap: 'kg 2', k: 'var' }], 'A 20 minute block added once, then a 40 minute block for each of 2 kilograms');

// The candle, `len` cm long out of 30. Its length is the second variable, L.
function candleSVG(len) {
  const y = v => 150 - v * 4.3;
  let s = '<svg class="ml-candle" viewBox="0 0 250 165" role="img" aria-label="A candle ' + (len > 0 ? len + ' centimetres long' : 'that has burnt out') + ', beside a ruler from 0 to 30 centimetres">';
  if (len > 0) s += '<rect class="ml-wax" x="105" y="' + y(len) + '" width="40" height="' + (150 - y(len)) + '"/><line class="ml-top" x1="105" y1="' + y(len) + '" x2="145" y2="' + y(len) + '"/>' +
    '<line class="ml-wick" x1="125" y1="' + y(len) + '" x2="125" y2="' + (y(len) - 8) + '"/>';
  for (let v = 0; v <= 30; v += 5) s += '<line class="ml-tick" x1="' + (v % 10 ? 84 : 80) + '" y1="' + y(v) + '" x2="90" y2="' + y(v) + '"/>' +
    (v % 10 ? '' : '<text class="g-n" x="75" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>');
  s += '<path class="ml-rule" d="M90 ' + y(30) + 'V150"/><path class="ml-base" d="M60 150H190"/>' +
    '<text class="ml-lv" x="153" y="' + (y(len) + 5) + '">' + (len > 0 ? len + ' cm' : 'burnt out') + '</text></svg>';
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
  (o.ok || []).forEach(c => tb.tint(c[0], c[1], 'ok'));
  (o.k || []).forEach(c => tb.tint(c[0], c[1], 'k'));
  return d.innerHTML;
}

/* ---------- this lesson's numbers ---------- */
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const DIGITS = 'Type a whole number, using digits only.';
const tf = s => mx(s, 'C');                       // temperature rule: C is the input here, so it takes the first-variable colour

// phone plan: $35 for 5 GB and $47 for 9 GB, so C = 3g + 20
const PLAN = g => 3 * g + 20;
const P_BASE = { xmax: 10, ymax: 50, xs: 1, ys: 10, xn: 2, xl: 'g', yl: 'C', pts: [[5, 35], [9, 47]], tags: true };
const P_STEP = riseRun([5, 35], [9, 47], '+4 GB', '+$12');
const P_START = startAt(20, 'starts at $20', 17);
const P_PTS = Object.assign({ label: 'A graph of cost against data with two points: 5 gigabytes costs 35 dollars and 9 gigabytes costs 47 dollars' }, P_BASE);
const P_RATE = Object.assign({}, P_BASE, { extra: P_STEP, label: 'The two points, with a step of 4 gigabytes across and 12 dollars up between them' });
const P_FULL = Object.assign({}, P_BASE, { line: [[0, 20], [10, 50]], extra: P_START, label: 'A straight line through the two points that meets the vertical axis at 20 dollars' });
const P_BOTH = Object.assign({}, P_BASE, { line: [[0, 20], [10, 50]], extra: both(P_STEP, P_START), label: 'A straight line that starts at 20 dollars and rises 12 dollars for every 4 gigabytes' });

// temperature: F = 1.8C + 32
const F_HEADS = ['Celsius ' + tf('C'), 'Fahrenheit ' + mx('F')];
const F_ROWS = [[0, 32], [1, 33.8], [2, 35.6], [3, 37.4]];
const F_STEPS = ['+1.8', '+1.8', '+1.8'];

// sunflower: H = 6w + 15, with the table starting at week 2
const S_HEADS = ['Week ' + mx('w'), 'Height ' + mx('H') + ' (cm)'];
const S_ROWS = [[2, 27], [3, 33], [4, 39], [5, 45]];

// candle: L = 30 − 2.5t
const C_PLOT = { xmax: 14, ymax: 35, xs: 1, ys: 5, xn: 2, yn: 2, xl: 't', yl: 'L', pts: [[0, 30], [12, 0]], line: [[0, 30], [12, 0]],
  extra: (PX, PY) => '<text class="wy-gs" x="' + PX(6.4) + '" y="' + PY(24) + '">valid from 0 to 12 hours</text>',
  label: 'A straight line going down from 30 centimetres at 0 hours to 0 centimetres at 12 hours, where it stops' };

// road trip: through (2, 140) and (5, 290), so D = 50t + 40
const R_BASE = { xmax: 6, ymax: 350, xs: 1, ys: 50, yn: 2, xl: 't', yl: 'D', pts: [[2, 140], [5, 290]], tags: true };
const R_STEP = riseRun([2, 140], [5, 290], '+3 h', '+150 km');
const R_START = startAt(40, 'starts at 40 km', 16);
const R_PTS = Object.assign({ label: 'A graph of distance from home against time with two points: 140 kilometres after 2 hours and 290 kilometres after 5 hours' }, R_BASE);
const R_RATE = Object.assign({}, R_BASE, { extra: R_STEP, label: 'The two points, with a step of 3 hours across and 150 kilometres up between them' });
const R_FULL = Object.assign({}, R_BASE, { line: [[0, 40], [6, 340]], extra: R_START, label: 'A straight line through the two points that meets the vertical axis at 40 kilometres' });

// ramp: D = 3t², which is not linear
const B_HEADS = ['Time ' + mx('t') + ' (s)', 'Distance ' + mx('D') + ' (cm)'];
const B_ROWS = [[0, 0], [1, 3], [2, 12], [3, 27], [4, 48]];
const B_STEPS = ['+3', '+9', '+15', '+21'];

const cards = [

/* 1: hook */ {
  prompt: 'A recipe says to roast meat for 40 minutes per kilogram, plus 20 minutes: ' + mx('T = 40m + 20') + '. How long does a 2 kg roast take?',
  sub: 'A rule like this lets you work out when to put dinner in the oven, for a roast of any size.',
  why: () => wy(ROAST_BAR(), [
    'The 20 minutes is added once. Each kilogram adds 40 minutes, so 2 kg add ' + mx('2 × 40 = 80') + ' minutes.',
    mx('80 + 20 = 100')
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(ROAST_BAR()));
    const ans = makeAnswer(ctl, 'A 2 kg roast takes', ctx, 'minutes');
    return {
      check() {
        const v = ans.value();
        if (v === 100) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 80) return '80 is 40 × 2, the minutes for the two kilograms alone. The rule adds something once as well.';
        if (v === 60) return '60 is 40 + 20, the time for a 1 kg roast. This roast is 2 kg, and each kilogram needs 40 minutes.';
        if (v === 120) return '120 is (40 + 20) × 2: that adds the extra 20 minutes twice. It is added once, whatever the size of the roast.';
        if (v === 62) return '62 is 40 + 2 + 20. ' + mx('40m') + ' means 40 × ' + mx('m') + ', so multiply 40 by 2 first.';
        if (v === 422) return mx('40m') + ' means 40 × ' + mx('m') + ', not the digits 40 and 2 side by side. Work out 40 × 2, then add 20.';
        return 'Put 2 in place of ' + mx('m') + ': work out 40 × 2, then add the 20.';
      },
      win: () => '100 minutes: 2 lots of 40 minutes, plus 20 minutes once. 80 + 20 = 100.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(100); }
    };
  }
},

/* 2: a model from two data points (two-part: the rate, then the start) */ {
  prompt: 'A phone plan cost $35 in a month with 5 GB of data and $47 in a month with 9 GB. How much does each extra gigabyte cost?',
  sub: mx('g') + ' is the data used in GB. ' + mx('C') + ' is the cost in dollars.',
  why: () => wy(plotSVG(P_RATE), [
    'From 5 GB to 9 GB is 4 more gigabytes. The cost goes from $35 to $47, which is $12 more.',
    mx('12 ÷ 4 = 3') + ', so each extra gigabyte costs $3.'
  ]),
  then: {
    prompt: 'Each gigabyte costs $3. What does the plan cost in a month when no data is used?',
    why: () => wy(plotSVG(P_FULL), [
      '5 GB at $3 each is $15 of data. That month cost $35, so ' + mx('35 − 15 = 20') + ' dollars is charged before any data is used.',
      'Check with the other month: ' + mx('47 − 9 × 3 = 47 − 27 = 20') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeAnswer(ctl, 'With 0 GB, the plan costs $', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 20) return true;
          ans.mark('bad');
          if (isNaN(v)) return DIGITS;
          if (v === 0) return 'If 0 GB cost $0, then 5 GB at $3 each would cost only $15. That month cost more than that. What is the extra for?';
          if (v === 15) return '$15 is the cost of the data in the 5 GB month (5 × 3). How much of that month’s $35 is not for data?';
          if (v === 32) return '32 is 35 − 3: that takes off one gigabyte. All 5 gigabytes have to come off to get back to 0 GB.';
          if (v === 27) return '$27 is the cost of the data in the 9 GB month (9 × 3). How much of that month’s $47 is not for data?';
          if (v === 3) return '$3 is the cost of each gigabyte. The question asks for the cost when ' + mx('g = 0') + '.';
          if (v === 35 || v === 47) return '$' + v + ' is the cost of a month from the question, with data used. Take the cost of that data off.';
          if (v === 12) return '$12 is the difference between the two months. Start from the 5 GB month instead and take off 5 gigabytes at $3 each.';
          return 'Start from the 5 GB month, which cost $35. Take off 5 gigabytes at $3 each.';
        },
        win: () => '$20. The 5 GB of data cost $15, and 35 − 15 = 20. The line through the two points meets the vertical axis at 20.',
        won() { p1.plot.draw(P_FULL); ans.mark('good'); ans.lock(); },
        solve() { ans.set(20); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const plot = makePlot(stage, P_PTS);
    const ans = makeAnswer(ctl, 'Each extra gigabyte costs $', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 3) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 12) return '$12 is the extra cost for the whole jump from 5 GB to 9 GB. How many gigabytes is that jump?';
        if (v === 4) return '4 is the number of extra gigabytes. How many extra dollars did those 4 GB cost, and how much is that for each one?';
        if (v === 7) return '7 is 35 ÷ 5. That only works if a month with 0 GB costs $0. Compare the two months instead: how much more money, for how many more gigabytes?';
        if (v === 5) return 'Dividing a whole bill by its gigabytes only works if 0 GB costs $0. Compare the two months instead: how much more money, for how many more gigabytes?';
        if (v === 8) return '8 is 12 − 4. The $12 extra is shared between the 4 extra gigabytes, so divide.';
        if (v === 48) return '48 is 12 × 4. The $12 extra is shared between the 4 extra gigabytes, so divide.';
        return 'Find how much more the second month cost (47 − 35) and how many more gigabytes it used (9 − 5). Then share the dollars between the gigabytes.';
      },
      win: () => '$3 per GB. The extra 4 GB cost an extra $12, and 12 ÷ 4 = 3.',
      won() { plot.draw(P_RATE); ans.mark('good'); ans.lock(); },
      solve() { ans.set(3); },
      plot,
      recap: () => 'Each extra gigabyte costs $3, because 4 more gigabytes cost $12 more.'
    };
  }
},

/* 3: build the model */ {
  prompt: 'Build the rule for the phone plan.',
  sub: 'It costs $20 with no data, then $3 for each gigabyte. Drag tiles into the box, or tap them. Tap a tile in the box to remove it.',
  why: () => wy(plotSVG(P_FULL), [
    'The cost starts at 20. Each gigabyte adds 3, so ' + mx('g') + ' gigabytes add ' + mx('3g') + '.',
    mx('C = 3g + 20') + '. Check ' + mx('g = 9') + ': ' + mx('27 + 20 = 47') + ', the cost of the 9 GB month.'
  ]),
  build(stage, ctl, ctx) {
    const duo = h('<div class="duo"></div>'), row = h('<div class="rule-row">' + mx('C =') + '</div>');
    stage.append(duo);
    makePlot(duo, P_FULL);
    duo.append(row);
    const bd = makeBuilder(row, ctl, ['g', '+', '×', '3', '20', '12', '7'], ctx);
    const TEST = [5, 9, 0, 1, 2];
    const same = (t, f) => TEST.every(v => evalToks(t, 'g', v) === f(v));
    return {
      check() {
        const t = bd.toks();
        if (evalToks(t, 'g', 2) == null) return 'That isn’t a complete rule yet. Put + or × between each pair of tiles.';
        if (same(t, PLAN)) return true;
        if (!t.includes('g')) return 'Your rule has no ' + mx('g') + ', so every month would cost the same. The cost has to change when the data changes.';
        if (same(t, g => 20 * g + 3)) return 'Test ' + mx('g = 5') + ': your rule gives 103, but that month cost $35. Which number is charged for each gigabyte, and which is charged once?';
        if (same(t, g => 3 * g)) return 'Test ' + mx('g = 5') + ': 3 × 5 = 15, but that month cost $35. What is charged before any data is used?';
        if (same(t, g => 7 * g)) return '7 is 35 ÷ 5, which spreads the whole $35 over the 5 GB. Test ' + mx('g = 9') + ': 7 × 9 = 63, but that month cost $47. Part of each bill is not for data.';
        if (same(t, g => 12 * g + 20)) return '$12 is the extra cost for 4 more gigabytes, not for one. Test ' + mx('g = 5') + ': 12 × 5 + 20 = 80, but that month cost $35.';
        if (same(t, g => g + 20)) return mx('g + 20') + ' adds $1 for each gigabyte. Test ' + mx('g = 5') + ': 5 + 20 = 25, but that month cost $35.';
        const v = TEST.find(k => evalToks(t, 'g', k) !== PLAN(k));
        return 'Test it with ' + mx('g = ' + v) + '. The plan costs $' + PLAN(v) + ', but your rule gives ' + evalToks(t, 'g', v) + '.';
      },
      win: () => mx('C = ' + bd.toks().join(' ')) + '. The 3 multiplies ' + mx('g') + ', because it is charged for every gigabyte. The 20 is added once. In short: ' + mx('C = 3g + 20') + '.',
      won() { bd.lock(); },
      solve() { bd.set(['3', '×', 'g', '+', '20']); }
    };
  }
},

/* 4 (bridge) */ {
  bridge: true,
  prompt: 'The $3 per GB is the <b>gradient</b>: a rate, with units. The $20 is the <b>intercept</b>: the value at the start, when ' + mx('g = 0') + '.',
  sub: 'Together they make the model ' + mx('C = 3g + 20') + '. The gradient multiplies the variable. The intercept is added once.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + plotSVG(P_BOTH) + '</div>'));
  }
},

/* 5: use the model */ {
  prompt: 'Use the model ' + mx('C = 3g + 20') + ' to find the cost of a month with 7 GB of data.',
  why: () => wy(acrossHTML([[mx('g'), [0, 5, 7, 9]], [mx('3g'), [0, 15, 21, 27]], [mx('C'), [20, 35, 41, 47]]], { ok: [[2, 2]] }), [
    'Put 7 in place of ' + mx('g') + ': ' + mx('3 × 7 + 20 = 21 + 20 = 41') + '.',
    '7 GB is halfway between 5 GB and 9 GB, and $41 is halfway between $35 and $47.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeAcross(stage, [[mx('g') + ' (GB)', [0, 5, 7, 9]], [mx('C') + ' ($)', [20, 35, '?', 47]]]);
    const ans = makeAnswer(ctl, 'A month with 7 GB costs $', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 41) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 21) return '$21 is 3 × 7, the cost of the data alone. The intercept is charged as well.';
        if (v === 143) return '143 is 20 × 7 + 3: that charges $20 for every gigabyte. The gradient, the number that multiplies ' + mx('g') + ', is the cost per gigabyte.';
        if (v === 161) return '161 is (3 + 20) × 7: that charges the $20 for every gigabyte. It is added once.';
        if (v === 49) return '49 is 7 × 7. The gradient is $3 per GB, and the plan also charges its intercept once.';
        if (v === 30) return '30 is 3 + 7 + 20. ' + mx('3g') + ' means 3 × ' + mx('g') + ', so multiply 3 by 7 first.';
        if (v === 57) return mx('3g') + ' means 3 × ' + mx('g') + ', not the digits 3 and 7 side by side. Work out 3 × 7, then add 20.';
        if (v <= 35 || v >= 47) return 'The table shows 5 GB costs $35 and 9 GB costs $47, so 7 GB must cost something in between. Work out 3 × 7, then add 20.';
        return 'Put 7 in place of ' + mx('g') + ': work out 3 × 7, then add 20.';
      },
      win: () => '$41. The data costs 3 × 7 = 21 dollars, and 21 + 20 = 41.',
      won() { tb.set(1, 2, 41); ans.mark('good'); ans.lock(); },
      solve() { ans.set(41); }
    };
  }
},

/* 6: what the gradient and the intercept mean (two-part) */ {
  prompt: 'The rule ' + tf('F = 1.8C + 32') + ' turns degrees Celsius into degrees Fahrenheit. What does the 1.8 tell you?',
  why: () => wy(stillTable(F_HEADS, F_ROWS, { steps: F_STEPS }), [
    'Each time ' + tf('C') + ' goes up by 1, ' + mx('F') + ' goes up by 1.8: ' + mx('33.8 − 32 = 1.8') + ' and ' + mx('35.6 − 33.8 = 1.8') + '.',
    '1.8 is the gradient: 1.8 °F for each 1 °C.'
  ]),
  then: {
    prompt: 'What does the 32 tell you?',
    why: () => wy(stillTable(F_HEADS, F_ROWS, { k: [[0, 1]] }), [
      'When ' + tf('C = 0') + ' the rule gives ' + mx('1.8 × 0 + 32 = 32') + '.',
      '32 is the intercept: the Fahrenheit temperature when it is 0 °C, the freezing point of water.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ch = makeChoices(ctl, [
        'Each rise of 1 °C adds 32 °F',
        '32 °C is the same as 0 °F',
        '0 °C is the same as 32 °F',
        'The rule only works up to 32 °C'
      ], ctx);
      const fb = [
        'Look down the table: each step in the Fahrenheit column is much smaller than 32. The 32 is added once, not for each degree. For which value of ' + tf('C') + ' is it the whole answer?',
        'Test ' + tf('C = 32') + ': 1.8 × 32 + 32 is far above 0. Try the value of ' + tf('C') + ' that makes ' + tf('1.8C') + ' vanish.',
        '',
        'Nothing in the rule sets a limit: at ' + tf('C = 40') + ' it gives 1.8 × 40 + 32 = 104, a very hot day. The 32 is a Fahrenheit temperature. Which Celsius temperature does it match?'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return fb[s]; },
        win: () => '0 °C is 32 °F. The 32 is the intercept: the value of ' + mx('F') + ' when ' + tf('C = 0') + '. It is added once, so it is not a rate.',
        won() { ch.mark(2, 'good'); ch.lock(); p1.tb.tint(0, 1, 'k'); },
        solve() { ch.set([2]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const tb = makeTable(stage, F_HEADS, F_ROWS);
    const ch = makeChoices(ctl, [
      'When it is 0 °C, it is 1.8 °F',
      '1 °C is the same as 1.8 °F',
      'Each rise of 1 °C adds 1.8 °F',
      'Each rise of 1 °F adds 1.8 °C'
    ], ctx);
    const fb = [
      'Put ' + tf('C = 0') + ' into the rule: 1.8 × 0 + 32. The 1.8 disappears, so it is not the value at 0. Look down the Fahrenheit column: what happens each time ' + tf('C') + ' goes up by 1?',
      'Test ' + tf('C = 1') + ': 1.8 × 1 + 32 = 33.8, not 1.8. The 1.8 multiplies ' + tf('C') + '. Compare one row of the table with the next.',
      '',
      'The 1.8 multiplies ' + tf('C') + ', and the answer comes out in °F. Check the table: which column goes up by 1, and which goes up by 1.8?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => 'Each rise of 1 °C adds 1.8 °F. The 1.8 is the gradient, a rate: 1.8 °F per °C.',
      won() { ch.mark(2, 'good'); ch.lock(); tb.steps(F_STEPS); },
      solve() { ch.set([2]); },
      tb,
      recap: () => 'In ' + tf('F = 1.8C + 32') + ', the 1.8 is the gradient: each rise of 1 °C adds 1.8 °F.'
    };
  }
},

/* 7: convert 25 °C */ {
  prompt: 'Use ' + tf('F = 1.8C + 32') + ' to change 25 °C into degrees Fahrenheit.',
  why: () => wy(acrossHTML([[tf('C'), [0, 10, 20, 25, 30]], [tf('1.8C'), [0, 18, 36, 45, 54]], [mx('F'), [32, 50, 68, 77, 86]]], { ok: [[2, 3]] }), [
    'Put 25 in place of ' + tf('C') + ': ' + mx('1.8 × 25 = 45') + '.',
    'Then add the intercept: ' + mx('45 + 32 = 77') + '.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeAcross(stage, [[tf('C') + ' (°C)', [0, 10, 20, 25, 30]], [mx('F') + ' (°F)', [32, 50, 68, '?', 86]]]);
    const ans = makeAnswer(ctl, '25 °C is', ctx, '°F');
    return {
      check() {
        const v = ans.value();
        if (v === 77) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 45) return '45 is 1.8 × 25, the first part of the rule. What does the rest of the rule tell you to do?';
        if (v === 57) return '57 is 25 + 32. The 25 has to be multiplied by the gradient, 1.8, before the 32 is added.';
        if (v === 845) return '845 is (1.8 + 32) × 25. Multiply 1.8 by 25 first, then add the 32 once.';
        if (v <= 68 || v >= 86) return 'The table shows 20 °C is 68 °F and 30 °C is 86 °F, so 25 °C must lie between them. Work out 1.8 × 25, then add 32.';
        return 'Work out 1.8 × 25 first. One way: 10 lots of 1.8 is 18, so 25 lots is 18 + 18 + 9. Then add 32.';
      },
      win: () => '77 °F. The gradient part is 1.8 × 25 = 45, and the intercept adds 32: 45 + 32 = 77.',
      won() { tb.set(1, 3, 77); ans.mark('good'); ans.lock(); },
      solve() { ans.set(77); }
    };
  }
},

/* 8: a linear model for a table with constant first differences */ {
  prompt: 'A sunflower is measured every week. Which rule models its height ' + mx('H') + ' cm in week ' + mx('w') + '?',
  why: () => wy(stillTable(S_HEADS, [[0, 15], [1, 21]].concat(S_ROWS), { steps: ['+6', '+6', '+6', '+6', '+6'], k: [[0, 1]] }), [
    'The first differences are all 6, so the model is linear with gradient 6 cm per week.',
    'The intercept is the height at ' + mx('w = 0') + '. Step back two weeks from 27: ' + mx('27 − 6 − 6 = 15') + '. So ' + mx('H = 6w + 15') + '.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeTable(stage, S_HEADS, S_ROWS);
    const ch = makeChoices(ctl, [mx('H = 6w + 27'), mx('H = 27w + 6'), mx('H = 6w + 15'), mx('H = 15w + 6')], ctx);
    const fb = [
      'The 6 is right. Now test ' + mx('w = 2') + ': 6 × 2 + 27 = 39, but the table says 27. The table starts at week 2, not week 0. What was the height at ' + mx('w = 0') + '?',
      'Test ' + mx('w = 3') + ': 27 × 3 + 6 = 87, but the table says 33. Which number is the change from one week to the next?',
      '',
      'Test ' + mx('w = 2') + ': 15 × 2 + 6 = 36, but the table says 27. The number that multiplies ' + mx('w') + ' is the change each week. What is that change in the table?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => mx('H = 6w + 15') + '. The height goes up 6 cm every week. A constant first difference means a linear model, and that difference is the gradient. Two weeks before 27 cm the height was 15 cm, the intercept.',
      won() { ch.mark(2, 'good'); ch.lock(); tb.steps(['+6', '+6', '+6']); },
      solve() { ch.set([2]); }
    };
  }
},

/* 9: the candle's model */ {
  prompt: 'A 30 cm candle burns down 2.5 cm every hour. Which rule gives its length ' + mx('L') + ' cm after ' + mx('t') + ' hours?',
  why: () => wy(acrossHTML([[mx('t'), [0, 1, 2, 3, 4]], [mx('2.5t'), [0, 2.5, 5, 7.5, 10]], [mx('L'), [30, 27.5, 25, 22.5, 20]]], { k: [[2, 0]] }), [
    'The candle starts at 30 cm: the intercept. Each hour takes off 2.5 cm, so after ' + mx('t') + ' hours ' + mx('2.5t') + ' cm has gone.',
    mx('L = 30 − 2.5t') + '. The gradient is −2.5 cm per hour. Check ' + mx('t = 4') + ': ' + mx('30 − 10 = 20') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="ml-cbox">' + candleSVG(30) + '</div>'), h('<div class="readout">Burns down 2.5 cm every hour</div>'));
    const ch = makeChoices(ctl, [mx('L = 2.5t − 30'), mx('L = 30 − 2.5t'), mx('L = 30t − 2.5'), mx('L = 30 + 2.5t')], ctx);
    const fb = [
      'Test ' + mx('t = 0') + ': 2.5 × 0 − 30 = −30, but a new candle is 30 cm long.',
      '',
      'It fits ' + mx('t = 1') + ': 30 × 1 − 2.5 = 27.5. Now test ' + mx('t = 2') + ': 30 × 2 − 2.5 = 57.5, longer than the new candle. Which number is the length at the start, and which is the change each hour?',
      'Test ' + mx('t = 1') + ': 30 + 2.5 = 32.5. Is the candle getting longer or shorter?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => mx('L = 30 − 2.5t') + '. The intercept is 30 cm, the length at the start. The length goes down 2.5 cm each hour, so ' + mx('2.5t') + ' is taken away.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 10: when it burns out */ {
  prompt: 'The candle follows ' + mx('L = 30 − 2.5t') + '. After how many hours has it burnt out?',
  why: () => wy(candleSVG(0), [
    'Burnt out means ' + mx('L = 0') + ', so ' + mx('2.5t') + ' has to take away all 30 cm.',
    mx('30 ÷ 2.5 = 12') + '. Check: ' + mx('30 − 2.5 × 12 = 30 − 30 = 0') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = h('<div class="ml-cbox">' + candleSVG(30) + '</div>');
    stage.append(pic, h('<div class="readout">' + mx('L = 30 − 2.5t') + '</div>'));
    const ans = makeAnswer(ctl, 'The candle burns out after', ctx, 'hours');
    return {
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 0) return 'At ' + mx('t = 0') + ' the candle is new: ' + mx('L = 30') + '. When does ' + mx('L') + ' reach 0?';
        if (v === 30) return '30 is the starting length in cm. How many hours of burning 2.5 cm does it take to use it all up?';
        if (v === 75) return '75 is 30 × 2.5. The candle loses 2.5 cm each hour, so ask how many lots of 2.5 there are in 30.';
        const gone = 2.5 * v;
        return 'Test ' + mx('t = ' + v) + ': 2.5 × ' + v + ' = ' + gone + ' cm would have burnt' + (gone < 30 ? ', so ' + (30 - gone) + ' cm is still left. Try a later time.' : ', which is more than the 30 cm candle. Try an earlier time.');
      },
      win: () => '12 hours. Burnt out means ' + mx('L = 0') + ', and 2.5 × 12 = 30 uses up the whole candle: 30 − 30 = 0.',
      won() { pic.innerHTML = candleSVG(0); ans.mark('good'); ans.lock(); },
      solve() { ans.set(12); }
    };
  }
},

/* 11: the rule gives a negative length */ {
  prompt: 'At ' + mx('t = 14') + ' the rule gives ' + mx('L = −5') + '. What does that mean for the candle?',
  why: () => wy(acrossHTML([[mx('t'), [10, 11, 12, 13, 14]], [mx('30 − 2.5t'), [5, 2.5, 0, '−2.5', '−5']]], { ok: [[1, 2]], off: [[1, 3], [1, 4]] }), [
    'The candle has burnt out at ' + mx('t = 12') + ', and a candle cannot be shorter than 0 cm.',
    'The rule keeps taking off 2.5 anyway. It only describes the candle from ' + mx('t = 0') + ' to ' + mx('t = 12') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(acrossHTML([[mx('t') + ' (h)', [10, 11, 12, 13, 14]], [mx('30 − 2.5t'), [5, 2.5, 0, '−2.5', '−5']]])));
    const ch = makeChoices(ctl, [
      'The candle is −5 cm long',
      'The candle is 5 cm long',
      'The rule was wrong from the start',
      'The candle burnt out earlier, so the rule no longer fits'
    ], ctx);
    const fb = [
      'A candle cannot be shorter than nothing. Look along the table: how long was the candle at ' + mx('t = 12') + '?',
      'Dropping the sign does not help. The candle was already down to 5 cm at ' + mx('t = 10') + ', and it kept burning after that. What had happened by ' + mx('t = 12') + '?',
      'Test the rule earlier on: at ' + mx('t = 4') + ' it gives 30 − 10 = 20 cm, which matches the candle. It worked while there was candle left to burn.',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 3) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => 'The candle burnt out at 12 hours and that is the end of it. The model only works from ' + mx('t = 0') + ' to ' + mx('t = 12') + '. After that, its answers mean nothing.',
      won() { ch.mark(3, 'good'); ch.lock(); },
      solve() { ch.set([3]); }
    };
  }
},

/* 12 (bridge) */ {
  bridge: true,
  prompt: 'A model is only <b>valid</b> over a limited range. The candle model works from ' + mx('t = 0') + ' to ' + mx('t = 12') + ', and its line stops there.',
  sub: 'Outside that range the rule still gives numbers, such as −5 cm at 14 hours, but they do not describe the candle.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + plotSVG(C_PLOT) + '</div>'));
  }
},

/* 13: a model from two points (two-part: gradient, then intercept) */ {
  prompt: 'Mai drives away from home at a steady speed. After 2 hours she is 140 km from home, and after 5 hours she is 290 km from home. What is the gradient of the line through these points?',
  sub: mx('t') + ' is the time in hours. ' + mx('D') + ' is the distance from home in km.',
  why: () => wy(plotSVG(R_RATE), [
    'Between the points the distance changes by ' + mx('290 − 140 = 150') + ' km, and the time changes by ' + mx('5 − 2 = 3') + ' hours.',
    mx('150 ÷ 3 = 50') + '. The gradient is 50 km for each hour: Mai’s speed, 50 km/h.'
  ]),
  then: {
    prompt: 'The gradient is 50 km/h. What is the intercept: how far from home was Mai at ' + mx('t = 0') + '?',
    why: () => wy(plotSVG(R_FULL), [
      'In the first 2 hours Mai drove ' + mx('2 × 50 = 100') + ' km. She was 140 km from home by then, so she started ' + mx('140 − 100 = 40') + ' km from home.',
      'The model is ' + mx('D = 50t + 40') + '. Check ' + mx('t = 5') + ': ' + mx('250 + 40 = 290') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeAnswer(ctl, 'Intercept:', ctx, 'km');
      return {
        check() {
          const v = ans.value();
          if (v === 40) return true;
          ans.mark('bad');
          if (isNaN(v)) return DIGITS;
          if (v === 0) return 'If Mai had started at home, 2 hours at 50 km/h would put her 100 km away. She was further away than that. Why?';
          if (v === 100) return '100 km is how far Mai drove in the first 2 hours (2 × 50). She was 140 km from home by then. How far away was she before she drove it?';
          if (v === 90) return '90 is 140 − 50: that takes off one hour of driving. Go back the full 2 hours to reach ' + mx('t = 0') + '.';
          if (v === 50) return '50 is the gradient, the speed in km/h. The intercept is a distance: how far from home Mai was when the clock started.';
          if (v === 250) return '250 km is how far Mai drove in 5 hours (5 × 50). She was 290 km from home by then. How far away was she before she drove it?';
          if (v === 140 || v === 290) return v + ' km is the distance at one of the two points, after hours of driving. Take off the distance driven in that time.';
          return 'Start from the first point: 140 km from home after 2 hours. Take off 2 hours of driving at 50 km/h.';
        },
        win: () => '40 km. Two hours at 50 km/h is 100 km, and 140 − 100 = 40. The trip started 40 km from home, so the model is ' + mx('D = 50t + 40') + '.',
        won() { p1.plot.draw(R_FULL); ans.mark('good'); ans.lock(); },
        solve() { ans.set(40); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const plot = makePlot(stage, R_PTS);
    const ans = makeAnswer(ctl, 'Gradient:', ctx, 'km for each hour');
    return {
      check() {
        const v = ans.value();
        if (v === 50) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 150) return '150 km is how far Mai drove between the two points. How many hours did that take?';
        if (v === 3) return '3 is the number of hours between the two points. How far did Mai drive in those 3 hours, and how far is that for each hour?';
        if (v === 70) return '70 is 140 ÷ 2. That only works if Mai was at home when ' + mx('t = 0') + '. Use the change between the two points instead.';
        if (v === 58) return '58 is 290 ÷ 5. That only works if Mai was at home when ' + mx('t = 0') + '. Use the change between the two points instead.';
        if (v === 450) return '450 is 150 × 3. The 150 km is shared between the 3 hours, so divide.';
        return 'Find the change in distance (290 − 140) and the change in time (5 − 2). The gradient is the first divided by the second.';
      },
      win: () => '50 km/h. Between the points Mai covers 150 km in 3 hours, and 150 ÷ 3 = 50. The gradient is her speed.',
      won() { plot.draw(R_RATE); ans.mark('good'); ans.lock(); },
      solve() { ans.set(50); },
      plot,
      recap: () => 'Through ' + mx('(2, 140)') + ' and ' + mx('(5, 290)') + ' the gradient is 50 km/h: 150 km in 3 hours.'
    };
  }
},

/* 14: error card: the intercept read as the rate */ {
  prompt: 'A plumber’s bill is modelled by ' + mx('C = 85h + 60') + ' for a job of ' + mx('h') + ' hours. Kai says, “The plumber charges $60 an hour.” What has Kai done?',
  why: () => wy(acrossHTML([[mx('h'), [0, 1, 2, 3]], [mx('85h'), [0, 85, 170, 255]], [mx('C'), [60, 145, 230, 315]]], { k: [[2, 0]] }), [
    'At ' + mx('h = 0') + ' the bill is already $60. That is the intercept: a fee charged once, before any work.',
    'Each extra hour adds $85: ' + mx('145 − 60 = 85') + ' and ' + mx('230 − 145 = 85') + '. The rate is the gradient, the number that multiplies ' + mx('h') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(acrossHTML([[mx('h') + ' (hours)', [0, 1, 2, 3]], [mx('C') + ' ($)', [60, 145, 230, 315]]])));
    const ch = makeChoices(ctl, [
      'Nothing: Kai is right',
      'Kai read the gradient as the starting value',
      'Kai read the intercept as the rate',
      'Kai should have said $145 an hour'
    ], ctx);
    const fb = [
      'Check with the table. How much does the bill go up from 1 hour to 2 hours, and from 2 hours to 3?',
      'Kai called 60 the hourly rate. Look at where 60 sits in the rule: is it the number multiplying ' + mx('h') + ', or the number on its own?',
      '',
      '$145 is the bill for the first hour, and it includes a fee that is charged only once. Compare 1 hour with 2 hours: how much does one extra hour add?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => 'Kai read the intercept as the rate. The $60 is charged once, at ' + mx('h = 0') + '. The rate is the gradient: $85 an hour, the number that multiplies ' + mx('h') + '.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 15: constant second differences are not linear */ {
  prompt: 'A ball rolls down a ramp. The table shows how far it has rolled. Can a linear model fit this table?',
  why: () => wy(stillTable(B_HEADS, B_ROWS, { steps: B_STEPS }), [
    'The first differences are 3, 9, 15 and 21. They are not constant, so no single gradient fits and the model is not linear.',
    'The differences go up by 6 each time: ' + mx('9 − 3 = 6') + ', ' + mx('15 − 9 = 6') + ', ' + mx('21 − 15 = 6') + '. A constant second difference means the graph is a curve.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeTable(stage, B_HEADS, B_ROWS);
    const ch = makeChoices(ctl, [
      'Yes: the distance goes up every second',
      'Yes: the jumps grow by 6 each time, so the gradient is 6',
      'No: a linear model cannot start at 0',
      'No: the distance does not go up by the same amount each second'
    ], ctx);
    const fb = [
      'Going up is not enough. For a line, the distance has to go up by the same amount every second. Work out each jump: 0 to 3, then 3 to 12, then 12 to 27.',
      'The jumps do grow by 6 each time. But a gradient is the jump itself, and for a line it has to stay the same. Do the jumps stay the same here?',
      'A line can start at 0: ' + mx('D = 5t') + ' does. What matters is the jump from each row to the next. Work the jumps out.',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 3) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => 'Not linear. The first differences are 3, 9, 15 and 21: the ball speeds up, so no single gradient fits. The differences themselves go up by 6 each time. A constant second difference means a curve, not a line.',
      won() { ch.mark(3, 'good'); ch.lock(); tb.steps(B_STEPS); },
      solve() { ch.set([3]); }
    };
  }
},

/* 16: wrap-up */ {
  prompt: 'A 600 L rainwater tank is used at 40 L a day, with no rain: ' + mx('V = 600 − 40d') + '. Agree or disagree with each student.',
  sub: mx('V') + ' is the volume in litres after ' + mx('d') + ' days.',
  why: () => wy(acrossHTML([[mx('d'), [0, 5, 10, 15, 20]], [mx('600 − 40d'), [600, 400, 200, 0, '−200']]], { k: [[1, 0]], off: [[1, 4]] }), [
    'The intercept is 600 L, the volume at ' + mx('d = 0') + '. The gradient is −40 L per day, the number that multiplies ' + mx('d') + '.',
    'The tank is empty when ' + mx('40d = 600') + ', at ' + mx('d = 15') + '. The model is only valid from day 0 to day 15.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Leo', say: '“The tank loses 600 L a day, because 600 is the big number at the front.”', agree: false, hint: 'Test Leo’s idea at d = 1. How much has gone after one day?', why: 'At d = 1 the rule gives 560 L, so only 40 L has gone. The 600 is the intercept, the volume at the start. The rate is the 40 that multiplies d.' },
      { who: 'Priya', say: '“After 20 days the tank holds −200 L.”', agree: false, hint: 'A tank cannot hold less than 0 L. On which day does it run dry?', why: 'The tank is empty on day 15, because 40 × 15 = 600. The model is only valid from day 0 to day 15.' },
      { who: 'Tom', say: '“It starts at 600 L and loses 40 L a day, so after 5 days it holds 400 L.”', agree: true, hint: 'Test Tom’s idea: work out 600 − 40 × 5.', why: 'Intercept 600, gradient −40 L per day. Check d = 5: 600 − 200 = 400.' }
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
      win: () => 'Tom has it. The intercept is the value at the start, the gradient is the rate that multiplies the variable, and the model is only valid while its answers make sense: here, from day 0 to day 15.',
      won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good'); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  }
}
];

const SECTIONS = [[0, 'Roast'], [1, 'Phone plan'], [5, 'Temperature'], [7, 'From a table'], [8, 'Candle'], [12, 'Road trip'], [13, 'Which is the rate?'], [14, 'Not linear'], [15, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A gradient and an intercept make a linear model.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const up = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 2V36H38" fill="none" stroke="#2B2D2F" stroke-width="2.5"/><path d="M4 26L34 6" fill="none" stroke="#2F6FED" stroke-width="3" stroke-linecap="round"/><circle cx="4" cy="26" r="4" fill="#2B2D2F"/></svg>';
  const down = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 2V36H38" fill="none" stroke="#2B2D2F" stroke-width="2.5"/><path d="M4 8L32 36" fill="none" stroke="#2F6FED" stroke-width="3" stroke-linecap="round"/></svg>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art"><span class="m">12 ÷ 4</span></span><span>The <b>gradient</b> is a rate with units: the change in one quantity for each 1 of the other. $12 more for 4 GB more is $3 per GB.</span></li>' +
    '<li><span class="art">' + up + '</span><span>The <b>intercept</b> is the value at the start, when the variable is 0. It is added once: ' + mx('C = 3g + 20') + ' starts at $20.</span></li>' +
    '<li><span class="art"><span class="m">+6</span></span><span>A table with constant first differences has a linear model, and the difference is the gradient. If the differences change, the model is not linear.</span></li>' +
    '<li><span class="art">' + down + '</span><span>A model is only <b>valid</b> over a limited range: ' + mx('L = 30 − 2.5t') + ' works from 0 to 12 hours.</span></li></ul>'));
}
