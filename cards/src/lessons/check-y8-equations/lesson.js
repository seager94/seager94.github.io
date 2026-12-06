/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// −4 with a true minus sign, and (−4) for a negative that follows an operation.
const neg = n => n < 0 ? '−' + (-n) : String(n);
const br = n => n < 0 ? '(−' + (-n) + ')' : String(n);
const sm = t => '<small>' + t + '</small>';

// "−3x + 5 = 17" -> maths markup. A lower-case letter, with or without a coefficient or minus sign, becomes a variable.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^[−(]*\d*[a-z]\)?$/.test(t) ? t.replace(/[a-z]/, c => '<i class="v">' + c + '</i>') : t).join(' ') + '</span>';
}

/* ---------- equations with negatives: number line with hops ---------- */
// Number line from o.min to o.max with a tick every o.step (default 1). Zero is drawn heavier.
// o.dots: [{ v, kind: 't' (known number, yellow) | 'x' (the variable, blue), lab, row }] with the label under the dot.
// o.hops: [{ a, b, lab }] arrows above the line from a to b. o.rows fixes the number of label rows.
function lineSVG(o) {
  const step = o.step || 1, u = 500 / ((o.max - o.min) / step);
  const X = v => 30 + (v - o.min) / step * u;
  const dots = o.dots || [], hops = o.hops || [];
  const rows = o.rows != null ? o.rows : dots.reduce((m, d) => d.lab ? Math.max(m, (d.row || 0) + 1) : m, 0);
  let g = '<line class="en-axis" x1="14" y1="94" x2="546" y2="94"/>';
  for (let v = o.min; v <= o.max; v += step) {
    const z = v === 0;
    g += '<line class="en-tick' + (z ? ' z' : '') + '" x1="' + X(v) + '" y1="' + (z ? 82 : 88) + '" x2="' + X(v) + '" y2="' + (z ? 106 : 100) + '"/>' +
      '<text class="en-num' + (z ? ' z' : '') + '" x="' + X(v) + '" y="125" text-anchor="middle">' + neg(v) + '</text>';
  }
  hops.forEach(p => {
    const a = X(p.a), b = X(p.b), m = (a + b) / 2, c = Math.max(12, 80 - Math.abs(b - a) * 0.55);
    const len = Math.hypot(b - m, 82 - c), dx = (b - m) / len, dy = (82 - c) / len;
    const bx = b - dx * 11, by = 82 - dy * 11;
    g += '<path class="en-arc" d="M' + a + ' 80 Q' + m + ' ' + c + ' ' + (b - dx * 7).toFixed(1) + ' ' + (82 - dy * 7).toFixed(1) + '"/>' +
      '<path class="en-head" d="M' + b + ' 82 L' + (bx - dy * 5.5).toFixed(1) + ' ' + (by + dx * 5.5).toFixed(1) + ' L' + (bx + dy * 5.5).toFixed(1) + ' ' + (by - dx * 5.5).toFixed(1) + ' Z"/>' +
      '<text class="en-hl" x="' + m + '" y="' + ((80 + c) / 2 - 9).toFixed(1) + '" text-anchor="middle">' + p.lab + '</text>';
  });
  dots.forEach(d => {
    g += '<circle class="en-' + d.kind + '" cx="' + X(d.v) + '" cy="94" r="' + (d.kind === 'x' ? 10 : 9) + '"/>';
    if (d.lab) g += '<text class="en-lab" x="' + Math.max(40, Math.min(520, X(d.v))) + '" y="' + (147 + (d.row || 0) * 21) + '" text-anchor="middle">' + d.lab + '</text>';
  });
  return '<svg class="en-line" viewBox="0 0 560 ' + (132 + rows * 22) + '" role="img" aria-label="' + (o.label || 'Number line') + '">' + g + '</svg>';
}
const xLab = v => '<tspan class="en-v">x</tspan> = ' + neg(v);

// Number line the student marks: tap or drag along it, or use the arrow keys. The hop from the mark is only
// drawn by show(true), after Check, so placing the mark never gives the answer away.
function makePick(host, o, ctx) {
  let x = null, hop = false, locked = false, down = false;
  const box = h('<div class="en-pick" tabindex="0" role="slider" aria-label="' + o.name + '" aria-valuemin="' + o.min + '" aria-valuemax="' + o.max + '"></div>');
  host.append(box);
  function draw() {
    const dots = [{ v: o.target, kind: 't', lab: o.tLab, row: 0 }];
    if (x != null) dots.push({ v: x, kind: 'x', lab: locked ? xLab(x) : o.xLab, row: 1 });
    const hops = hop && x != null && x + o.hop <= o.max ? [{ a: x, b: x + o.hop, lab: '+ ' + o.hop }] : [];
    box.innerHTML = lineSVG({ min: o.min, max: o.max, dots, hops, rows: 2, label: o.name + (x == null ? ': not marked yet.' : ': ' + neg(x) + '.') });
    if (x != null) { box.setAttribute('aria-valuenow', x); box.setAttribute('aria-valuetext', neg(x)); }
  }
  const put = v => { if (locked || (v === x && !hop)) return; x = v; hop = false; draw(); ctx.touch(true); };
  const at = e => {
    const r = box.firstElementChild.getBoundingClientRect();
    const v = Math.round(o.min + ((e.clientX - r.left) / r.width * 560 - 30) / (500 / (o.max - o.min)));
    return Math.max(o.min, Math.min(o.max, v));
  };
  box.addEventListener('pointerdown', e => {
    if (locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
    down = true;
    try { box.setPointerCapture(e.pointerId); } catch (_) {}
    put(at(e));
  });
  box.addEventListener('pointermove', e => { if (down) put(at(e)); });
  const up = () => { down = false; };
  box.addEventListener('pointerup', up);
  box.addEventListener('pointercancel', up);
  box.addEventListener('keydown', e => {
    const d = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0;
    if (!d) return;
    e.preventDefault();
    put(Math.max(o.min, Math.min(o.max, (x == null ? 0 : x) + d)));
  });
  draw();
  return {
    value: () => x,
    set(v) { x = v; hop = false; draw(); },
    show(on) { hop = on; draw(); },
    lock() { locked = true; hop = true; draw(); box.removeAttribute('tabindex'); }
  };
}

// Answer boxes inside an expression: mx('x =') + '{}'. Each box takes a whole number, negatives allowed.
function makeBlanks(host, html, ctx) {
  const row = h('<div class="answer blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
const WHOLE = 'Type a whole number. Use the minus key for a negative.';

// Lines of working, lined up on the equals sign. A third entry of true makes a line the green final line.
const eqLines = rows => '<div class="work">' + rows.map(r => '<span class="l' + (r[2] ? ' fin' : '') + '">' + r[0] + '</span><span' + (r[2] ? ' class="fin"' : '') + '>=</span><span class="r' + (r[2] ? ' fin' : '') + '">' + r[1] + '</span>').join('') + '</div>';
// Working on the stage that a card adds lines to.
function workStage(stage, rows) {
  const hold = h('<div class="en-hold"></div>');
  stage.append(hold);
  const show = r => { hold.innerHTML = eqLines(r); };
  show(rows);
  return show;
}

/* ---------- inequalities: number line with a boundary circle and a shaded ray ---------- */
// A line is { min, max, step } plus an optional boundary: p (number), closed (bool), dir ('L', 'R' or null).
// Blue is the variable: the shaded ray and the boundary circle show the values x can take.
const LX0 = 40, LX1 = 520, LY = 62;
const lineX = o => v => LX0 + (v - o.min) * (LX1 - LX0) / (o.max - o.min);
function lineBase(o) {
  const X = lineX(o), step = o.step || 1, n = Math.round((o.max - o.min) / step);
  let s = '<line class="iq-axis" x1="14" y1="' + LY + '" x2="546" y2="' + LY + '"/>' +
    '<path class="iq-end" d="M8 ' + LY + ' l10 -6 v12 Z"/><path class="iq-end" d="M552 ' + LY + ' l-10 -6 v12 Z"/>';
  for (let i = 0; i <= n; i++) {
    const v = o.min + i * step;
    s += '<line class="iq-tick" x1="' + X(v) + '" y1="' + (LY - 7) + '" x2="' + X(v) + '" y2="' + (LY + 7) + '"/>' +
      '<text class="iq-num" x="' + X(v) + '" y="' + (LY + 30) + '" text-anchor="middle">' + neg(v) + '</text>';
  }
  return s;
}
function lineRay(o) {
  if (o.p == null) return '';
  const a = lineX(o)(o.p);
  let s = '';
  if (o.dir) {
    const tip = o.dir === 'R' ? 554 : 6, back = o.dir === 'R' ? -15 : 15;
    s += '<line class="iq-ray" x1="' + a + '" y1="' + LY + '" x2="' + (tip + back) + '" y2="' + LY + '"/>' +
      '<path class="iq-head" d="M' + tip + ' ' + LY + ' l' + back + ' -9 v18 Z"/>';
  }
  return s + '<circle class="iq-pt' + (o.closed ? ' closed' : '') + '" cx="' + a + '" cy="' + LY + '" r="10"/>';
}
// marks: [{ v, t (label above) }]. Yellow dots are known numbers.
function lineMarks(o, marks) {
  const X = lineX(o);
  return (marks || []).map(m => '<circle class="iq-mk" cx="' + X(m.v) + '" cy="' + LY + '" r="6"/>' +
    '<text class="iq-mkt" x="' + X(m.v) + '" y="' + (LY - 20) + '" text-anchor="middle">' + (m.t == null ? neg(m.v) : m.t) + '</text>').join('');
}
const lineSays = o => 'Number line from ' + neg(o.min) + ' to ' + neg(o.max) + '.' +
  (o.p == null ? '' : ' ' + (o.closed ? 'Closed' : 'Open') + ' circle at ' + neg(o.p) + (o.dir ? ', shaded to the ' + (o.dir === 'R' ? 'right' : 'left') : '') + '.') +
  ((o.marks || []).length ? ' Marked: ' + o.marks.map(m => neg(m.v)).join(', ') + '.' : '');
// A still number line. The boundary circle is drawn over the marks.
function stillLine(o) {
  return '<svg class="fig iq-line"' + (o.w ? ' style="max-width:' + o.w + '"' : '') + ' viewBox="0 20 560 82" role="img" aria-label="' + lineSays(o) + '">' +
    lineBase(o) + (o.dir && o.p != null ? lineRay(o).replace(/<circle[^>]*>$/, '') : '') + lineMarks(o, o.marks) +
    (o.p != null ? lineRay(Object.assign({}, o, { dir: null })) : '') + '</svg>';
}
const UNIT = { min: -6, max: 6 }, TEN = { min: 0, max: 10 };
const lineOf = (base, extra) => Object.assign({}, base, extra);

// Number line with a boundary point to drag (or tap a number, or use the arrow keys), an open or closed
// circle toggle and a shading direction. The readout under it describes the drawing in words only.
function makeLine(host, o, ctx) {
  const X = lineX(o);
  let p = o.start == null ? 0 : o.start, closed = false, dir = null, locked = false, drag = false;
  const svg = h('<svg class="iq-line iq-live" viewBox="0 20 560 82" role="group" aria-label="Number line you can draw on">' + lineBase(o) +
    '<g class="iq-dyn"></g><circle class="iq-grab" cy="' + LY + '" r="22" tabindex="0" role="slider" aria-label="Boundary point" aria-valuemin="' + o.min + '" aria-valuemax="' + o.max + '"/></svg>');
  const dyn = $('.iq-dyn', svg), grab = $('.iq-grab', svg), live = h('<div class="live"></div>');
  const ctlEl = h('<div class="iq-opts"><div class="iq-opt"><span>Circle</span><div class="yn" role="group" aria-label="Circle">' +
    '<button type="button"><svg class="iq-ic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/></svg>Open</button>' +
    '<button type="button"><svg class="iq-ic closed" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/></svg>Closed</button></div></div>' +
    '<div class="iq-opt"><span>Shade</span><div class="yn" role="group" aria-label="Shading">' +
    '<button type="button">← Left</button><button type="button">Right →</button></div></div></div>');
  const [bOpen, bClosed, bL, bR] = ctlEl.querySelectorAll('button');
  function draw() {
    dyn.innerHTML = lineRay({ min: o.min, max: o.max, p, closed, dir });
    grab.setAttribute('cx', X(p));
    grab.setAttribute('aria-valuenow', p);
    const words = 'Circle at ' + neg(p) + ', ' + (closed ? 'closed' : 'open') + ', ' + (dir ? 'shaded to the ' + (dir === 'R' ? 'right' : 'left') : 'no shading yet');
    grab.setAttribute('aria-valuetext', words);
    live.innerHTML = '<small>' + words + '</small>';
    bOpen.setAttribute('aria-pressed', !closed); bClosed.setAttribute('aria-pressed', closed);
    bL.setAttribute('aria-pressed', dir === 'L'); bR.setAttribute('aria-pressed', dir === 'R');
  }
  const changed = () => { draw(); ctx.touch(dir != null); };
  const toV = e => {
    const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 560;
    return Math.max(o.min, Math.min(o.max, Math.round(o.min + (x - LX0) / (LX1 - LX0) * (o.max - o.min))));
  };
  const moveTo = v => { if (v !== p) { p = v; changed(); } };
  svg.addEventListener('pointerdown', e => {
    if (locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = true;
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    moveTo(toV(e));
  });
  svg.addEventListener('pointermove', e => { if (drag && !locked) moveTo(toV(e)); });
  const stop = () => { drag = false; };
  svg.addEventListener('pointerup', stop);
  svg.addEventListener('pointercancel', stop);
  grab.addEventListener('keydown', e => {
    if (locked) return;
    const d = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0;
    if (!d) return;
    e.preventDefault();
    moveTo(Math.max(o.min, Math.min(o.max, p + d)));
  });
  bOpen.onclick = () => { closed = false; changed(); };
  bClosed.onclick = () => { closed = true; changed(); };
  bL.onclick = () => { dir = 'L'; changed(); };
  bR.onclick = () => { dir = 'R'; changed(); };
  host.append(svg, live);
  draw();
  return {
    ctlEl,
    state: () => ({ p, closed, dir }),
    set(np, nc, nd) { p = np; closed = nc; dir = nd; draw(); },
    lock() { locked = true; [bOpen, bClosed, bL, bR].forEach(b => { b.disabled = true; }); grab.setAttribute('tabindex', '-1'); svg.classList.remove('iq-live'); }
  };
}

// Lines of working with a sign column. The last line is the student's answer, shown live.
const blank = '<span class="blank">?</span>';
const sg = s => (s === '<' ? '&lt;' : s === '>' ? '&gt;' : s);
const wline = (l, s, r, cls) => { const c = cls ? ' ' + cls : ''; return '<span class="l' + c + '">' + l + '</span><span class="s' + c + '">' + s + '</span><span class="r' + c + '">' + r + '</span>'; };
function makeWork(host, rows, v) {
  const el = h('<div class="work"></div>');
  host.append(el);
  let all = rows;
  function draw(sign, num, fin) {
    el.innerHTML = all.map(r => wline(mx(r[0]), r[1], mx(r[2]))).join('') +
      wline(mx(v), sign ? sg(sign) : blank, num == null || num === '' ? blank : '<span class="m">' + num + '</span>', fin ? 'fin' : '');
  }
  draw();
  return { draw, rows(r) { all = r; } };
}

// Answer row for an inequality: the letter, a sign and a whole number (negatives allowed).
function makeIneq(host, v, ctx, onChange) {
  const SIGNS = ['<', '≤', '=', '≥', '>'];
  const NAMES = { '<': 'less than', '≤': 'less than or equal to', '=': 'equals', '≥': 'greater than or equal to', '>': 'greater than' };
  let sign = null, locked = false;
  const row = h('<div class="answer"><span>' + mx(v) + '</span><div class="yn iq-signs" role="group" aria-label="Sign"></div>' +
    '<input type="text" inputmode="numeric" autocomplete="off" maxlength="5" aria-label="Number">' +
    '<button type="button" class="iq-pm" aria-label="Make the number negative or positive">+/−</button></div>');
  const yn = $('.yn', row), inp = $('input', row), pm = $('.iq-pm', row);
  const btns = SIGNS.map(s => {
    const b = h('<button type="button" aria-pressed="false" aria-label="' + NAMES[s] + '">' + sg(s) + '</button>');
    b.onclick = () => { if (!locked) { sign = s; paint(); } };
    yn.append(b);
    return b;
  });
  const raw = () => inp.value.trim().replace(/−/g, '-').replace(',', '.');
  function paint() {
    btns.forEach((b, i) => b.setAttribute('aria-pressed', SIGNS[i] === sign));
    inp.classList.remove('bad', 'good');
    if (onChange) onChange(sign, raw().replace('-', '−'));
    ctx.touch(sign != null && raw() !== '' && raw() !== '-');
  }
  inp.addEventListener('input', paint);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  pm.onclick = () => { if (locked) return; const r = raw(); inp.value = r.charAt(0) === '-' ? r.slice(1) : '−' + r; paint(); inp.focus({ preventScroll: true }); };
  host.append(row);
  return {
    sign: () => sign,
    value: () => (/^-?\d+$/.test(raw()) ? +raw() : NaN),
    float: () => parseFloat(raw()),
    mark: c => inp.classList.add(c),
    set(s, n) { sign = s; inp.value = neg(n); paint(); },
    lock() { locked = true; inp.disabled = true; pm.disabled = true; btns.forEach(b => { b.disabled = true; }); }
  };
}
// Marks an inequality answer. q: { sign, n, rhs, ev, show, special: { value: feedback }, floats: [[value, feedback]],
// eq, incl, side } where eq, incl and side are the feedback for "=", the wrong circle and the wrong side.
function judgeIneq(ans, q) {
  const s = ans.sign(), v = ans.value(), f = ans.float();
  if (v !== q.n) {
    ans.mark('bad');
    const hit = (q.floats || []).find(x => Math.abs(x[0] - f) < 0.05);
    if (isNaN(v)) return hit ? hit[1] : 'Type a whole number, using digits only.';
    if (q.special && q.special[v]) return q.special[v];
    return 'Check your number: ' + q.show(v) + ' = ' + neg(q.ev(v)) + '. The boundary number should make the two sides equal, giving exactly ' + neg(q.rhs) + '.';
  }
  if (s === q.sign) return true;
  if (s === '=') return q.eq;
  const left = x => x === '<' || x === '≤';
  return left(s) === left(q.sign) ? q.incl : q.side;
}

/* ---------- unknowns on both sides: balance scale and value tiles ---------- */
function marbleG(cx, cy, r) {
  return '<g class="mb"><circle class="mb-b" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>' +
    '<ellipse class="mb-h" cx="' + (cx - r * 0.32) + '" cy="' + (cy - r * 0.36) + '" rx="' + (r * 0.28) + '" ry="' + (r * 0.18) + '"/></g>';
}
// A 62 x 70 bag with its top-left corner at (x, y). o.inside = n draws a see-through bag holding n marbles.
function bagG(x, y, o) {
  o = o || {};
  const xray = o.inside != null;
  let g = '<g class="bag' + (xray ? ' xray' : '') + '" transform="translate(' + x + ',' + y + ')">' +
    '<path class="bag-neck" d="M20 16 L15 4 Q23 9 31 4 Q39 9 47 4 L42 16 Z"/>' +
    '<path class="bag-body" d="M19 15 C8 25 3 40 5 52 C7 64 18 69 31 69 C44 69 55 64 57 52 C59 40 54 25 43 15 Z"/>' +
    '<rect class="bag-tie" x="17" y="12" width="28" height="6.5" rx="3.2"/>';
  if (xray) {
    for (let k = 0; k < o.inside; k++) {
      const row = Math.floor(k / 4), inRow = Math.min(4, o.inside - row * 4), col = k % 4;
      g += marbleG(31 + (col - (inRow - 1) / 2) * 11, 59 - row * 11, 5);
    }
  }
  return g + '</g>';
}
function makeScale(host) {
  const wrap = h('<div class="scale-wrap"><svg class="scale" viewBox="16 66 528 218" role="img" aria-label="Balance scale">' +
    '<rect class="sc-ink" x="205" y="262" width="150" height="14" rx="7"/><path class="sc-ink" d="M280 212 L310 264 L250 264 Z"/>' +
    '<g class="sc-beam"><rect class="sc-ink" x="102" y="208" width="356" height="13" rx="6.5"/></g>' +
    '<g class="sc-pan"><rect class="sc-ink" x="104" y="184" width="12" height="30" rx="3"/><rect class="sc-hit" x="20" y="62" width="180" height="140" rx="16"/><rect class="sc-plate" x="25" y="178" width="170" height="11" rx="5.5"/><g class="sc-load"></g></g>' +
    '<g class="sc-pan"><rect class="sc-ink" x="444" y="184" width="12" height="30" rx="3"/><rect class="sc-hit" x="360" y="62" width="180" height="140" rx="16"/><rect class="sc-plate" x="365" y="178" width="170" height="11" rx="5.5"/><g class="sc-load"></g></g>' +
    '<circle class="sc-pivot" cx="280" cy="214.5" r="9"/></svg>' +
    '<div class="eqbar"><div class="eq-l"></div><div class="eq-m"></div><div class="eq-r"></div></div></div>');
  const svg = $('svg', wrap), beam = $('.sc-beam', wrap), pans = wrap.querySelectorAll('.sc-pan');
  host.append(wrap);
  return {
    // lw and rw are the weights on each side; they set the tilt.
    tilt(lw, rw) {
      const diff = rw - lw;
      const a = 10 * Math.tanh(diff / 3) * Math.PI / 180;      // positive: right side goes down
      const dy = 170 * Math.sin(a), dx = 170 * (1 - Math.cos(a));
      beam.style.transform = 'rotate(' + a + 'rad)';
      pans[0].style.transform = 'translate(' + dx + 'px,' + (-dy) + 'px)';
      pans[1].style.transform = 'translate(' + (-dx) + 'px,' + dy + 'px)';
      svg.classList.toggle('level', diff === 0);
      svg.setAttribute('aria-label', 'Balance scale. ' + (diff === 0 ? 'It is balanced.' : diff > 0 ? 'The right side is heavier.' : 'The left side is heavier.'));
    },
    load(l, r) { $('.sc-load', pans[0]).innerHTML = l; $('.sc-load', pans[1]).innerHTML = r; },
    bar(l, m, r, ok, word) {
      $('.eq-l', wrap).innerHTML = l;
      const mid = $('.eq-m', wrap);
      mid.innerHTML = m; mid.classList.toggle('ok', !!ok); mid.classList.toggle('word', !!word);
      $('.eq-r', wrap).innerHTML = r;
    }
  };
}
// One pan's load: nb bags (in rows of 3 or 4) and some loose marbles beside them, shrunk to fit the pan.
// o.inside = n draws see-through bags holding n; o.nums = n writes n above each bag.
const MS = 21, MR = 9.6, BW = 44, BROW = 52;
function panLoad(cx, nb, loose, o) {
  o = o || {};
  const per = nb > 6 ? 4 : 3, rows = Math.ceil(nb / per), inRow = Math.min(nb, per);
  const pitch = BROW + (o.nums != null ? 18 : 0);
  const bw = inRow ? inRow * BW + (inRow - 1) * 4 : 0;
  const H = !loose ? 1 : nb ? (loose > 8 ? 5 : Math.min(loose, 4)) : (loose <= 7 ? 1 : loose <= 14 ? 2 : 3);
  const lw = Math.ceil(loose / H) * MS, gap = bw && lw ? 6 : 0;
  const w = bw + gap + lw, ht = Math.max(rows * pitch, loose ? H * MS : 0);
  if (!w) return '';
  const s = Math.min(1, 172 / w, 110 / ht);
  let out = '<g transform="translate(' + cx + ',177) scale(' + s + ')">';
  for (let i = 0; i < nb; i++) {
    const row = Math.floor(i / per), n = Math.min(per, nb - row * per), col = i % per;
    const x = -w / 2 + (bw - (n * BW + (n - 1) * 4)) / 2 + col * (BW + 4), y = -48.5 - row * pitch;
    out += '<g transform="translate(' + x + ',' + y + ') scale(0.7)">' + bagG(0, 0, o.inside != null ? { inside: o.inside } : {}) + '</g>';
    if (o.nums != null) out += '<text class="sc-n" x="' + (x + 21.7) + '" y="' + (y - 2) + '" text-anchor="middle">' + o.nums + '</text>';
  }
  const x0 = -w / 2 + bw + gap;
  for (let k = 0; k < loose; k++) out += marbleG(x0 + Math.floor(k / H) * MS + MS / 2, -MR - 0.4 - (k % H) * MS, MR);
  return out + '</g>';
}
// A still balance: see-through bags holding `val` (written above each bag) and loose marbles on each pan.
function stillScale(L, R, val, l, r) {
  const d = document.createElement('div'), sc = makeScale(d);
  sc.tilt(0, 0);
  sc.load(panLoad(110, L[0], L[1], { inside: val, nums: val }), panLoad(450, R[0], R[1], { inside: val, nums: val }));
  sc.bar(l, '=', r, true);
  return '<div class="still-scale">' + d.innerHTML + '</div>';
}
// Each side of an equation as a row of tiles: blue tiles carry the value of the unknown, yellow tiles the known numbers.
// rows: [label, tokens, total]; a token is ['v', value], ['n', number] or a plain string (an operation sign).
const lots = (k, val) => Array.from({ length: k }, () => ['v', val]);
function sidesFig(cap, rows) {
  return '<div class="ub-sides">' + rows.map(r => '<div class="ub-row"><span class="ub-lab">' + r[0] + '</span><span class="ub-tiles">' +
    r[1].map(t => Array.isArray(t) ? '<span class="ub-t ' + t[0] + '">' + t[1] + '</span>' : '<span class="ub-op">' + t + '</span>').join('') +
    '</span><span class="ub-tot">' + (r[2] == null ? '' : '= ' + r[2]) + '</span></div>').join('') +
    (cap ? '<div class="ub-cap">' + cap + '</div>' : '') + '</div>';
}
// Two savers after n weeks: the starting amount and one tile per week. totals adds what each has saved.
function saveFig(n, totals) {
  const each = p => Array.from({ length: n }, () => ['n', '$' + p]);
  return sidesFig(mx('w = ' + n) + ' weeks', [
    ['Ali', [['n', '$30'], '+'].concat(each(5)), totals ? '$' + (30 + 5 * n) : null],
    ['Bo', [['n', '$6'], '+'].concat(each(9)), totals ? '$' + (6 + 9 * n) : null]]);
}

/* ---------- shared components ---------- */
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
// A typed whole-number card. wrong(x) returns the feedback for the wrong value x (NaN when it isn't a whole number).
function typedCard(ctl, ctx, label, ans, wrong, win) {
  const a = makeAnswer(ctl, label, ctx);
  return {
    check() { const x = a.value(); if (x === ans) return true; a.mark('bad'); return wrong(x); },
    win,
    won() { a.mark('good'); a.lock(); },
    solve() { a.set(ans); }
  };
}

// Why? panel: the card's picture (width in rem; 0 leaves it at its own width) above two short lines of working.
const whyBox = (pic, width, lines) => '<div class="why-fig">' + (width ? '<div class="ce-fig" style="width:' + width + 'rem">' + pic + '</div>' : pic) + '</div>' +
  lines.map(l => '<p class="why-ln">' + l + '</p>').join('');

const EN = 'equations-with-negatives', IQ = 'inequalities', UB = 'unknowns-on-both-sides';

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  bridge: true,
  prompt: 'Level Check: Equations and inequalities',
  sub: 'There are 9 questions, mixed from Equations with negatives, Inequalities and Unknowns on both sides. After two tries, the check shows the answer and moves on.'
},

/* 2: undo a hop and land below zero */ {
  from: EN,
  prompt: mx('x + 8 = 3') + '. A hop of 8 to the right lands on the yellow 3. Mark where the hop started.',
  sub: 'Tap or drag on the number line.',
  why: () => whyBox(lineSVG({ min: -10, max: 10, dots: [{ v: 3, kind: 't', lab: '3' }, { v: -5, kind: 'x', lab: xLab(-5) }], hops: [{ a: 3, b: -5, lab: '− 8' }], label: 'Number line. A hop of 8 to the left from 3 lands on −5.' }), 30, [
    'The hop of 8 to the right ended at 3. Undo it by hopping 8 to the left from 3: you pass zero and land on −5.',
    mx('x = 3 − 8 = −5') + '. Check: −5 + 8 = 3.']),
  build(stage, ctl, ctx) {
    const pk = makePick(stage, { min: -10, max: 10, target: 3, hop: 8, tLab: 'lands on 3', xLab: 'start', name: 'Start of the hop' }, ctx);
    return {
      check() {
        const x = pk.value();
        if (x === -5) return true;
        pk.show(true);
        if (x === 3) return '3 is where the hop lands. It started 8 to the left of that.';
        if (x === 5) return 'From 5, a hop of 8 to the right lands on 13, not 3. To land on only 3 after hopping 8, the start has to be below zero.';
        if (x === 8) return '8 is the length of the hop, not where it starts. From 8, a hop of 8 lands on 16.';
        const land = x + 8, far = land > 3;
        return 'From ' + neg(x) + ', a hop of 8 to the right lands on ' + neg(land) + ', not 3. That is too far ' + (far ? 'right' : 'left') + ', so start further ' + (far ? 'left' : 'right') + '.';
      },
      win: () => mx('x = −5') + '. Subtracting 8 undoes the + 8: 3 − 8 = −5. Check: −5 + 8 = 3. The solution of an equation can be negative.',
      won() { pk.lock(); },
      solve() { pk.set(-5); }
    };
  }
},

/* 3: open circle and shading side (target: the boundary circle) */ {
  from: IQ,
  prompt: 'Draw ' + mx('x > −3') + ' on the number line.',
  sub: 'Drag the point or tap a number. Then choose the circle and the side to shade.',
  why: () => whyBox(stillLine(lineOf(UNIT, { p: -3, closed: false, dir: 'R', marks: [{ v: 0 }, { v: 2 }], w: '30rem' })), 0, [
    '−3 &gt; −3 is false, so −3 is not a solution and its circle is open.',
    'Numbers to the right of −3, like 0 and 2, are greater than −3, so the shading goes right.']),
  build(stage, ctl, ctx) {
    const line = makeLine(stage, UNIT, ctx);
    ctl.append(line.ctlEl);
    return {
      check() {
        const s = line.state();
        if (s.p === 3) return 'Your circle is at 3. Check the sign of the number in the inequality: negative numbers are to the left of 0.';
        if (s.p !== -3) return 'The circle goes on the number in the inequality. Yours is at ' + neg(s.p) + '.';
        if (s.dir !== 'R') return 'You shaded the numbers less than −3. Test one of them: is −5 &gt; −3? Shade the side where the numbers are greater.';
        if (s.closed) return '&gt; means “greater than”, with no “or equal to”. Is −3 &gt; −3 true? Choose the circle that shows it.';
        return true;
      },
      win: () => 'Open circle at −3, because −3 is not greater than −3, and shading to the right, where the numbers are greater than −3.',
      won() { line.lock(); },
      solve() { line.set(-3, false, 'R'); }
    };
  }
},

/* 4: bags on both pans */ {
  from: UB,
  prompt: 'The scale is balanced. How many marbles are in each bag?',
  sub: 'It shows ' + mx('4x + 2 = x + 11') + ', where ' + mx('x') + ' is the number of marbles in each bag.',
  why: () => whyBox(stillScale([4, 2], [1, 11], 3, mx('4 × 3 + 2') + sm('14 marbles'), mx('3 + 11') + sm('14 marbles')), 0, [
    'Take one bag off each side: 3 bags and 2 marbles balance 11 marbles, so the 3 bags hold 9.',
    'Each bag holds 9 ÷ 3 = 3. Check: 4 × 3 + 2 = 14 and 3 + 11 = 14.']),
  build(stage, ctl, ctx) {
    const sc = makeScale(stage);
    // n = null: the puzzle as given. Otherwise the scale with n marbles in every bag.
    function show(n) {
      if (n == null) {
        sc.tilt(0, 0);
        sc.load(panLoad(110, 4, 2), panLoad(450, 1, 11));
        sc.bar('4 bags + 2' + sm('2 loose marbles'), 'balanced', '1 bag + 11' + sm('11 loose marbles'), true, true);
        return;
      }
      const L = 4 * n + 2, R = n + 11, o = { nums: n, inside: n <= 12 ? n : null };
      sc.tilt(L, R);
      sc.load(panLoad(110, 4, 2, o), panLoad(450, 1, 11, o));
      sc.bar(mx('4 × ' + n + ' + 2') + sm(plural(L, 'marble')), L === R ? '=' : '≠', mx(n + ' + 11') + sm(plural(R, 'marble')), L === R);
    }
    show(null);
    const card = typedCard(ctl, ctx, 'Marbles in each bag', 3, n => {
      if (isNaN(n)) return 'Type a whole number, using digits only.';
      show(n);
      const L = 4 * n + 2, R = n + 11;
      const test = 'With ' + n + ' in each bag the left side has 4 × ' + n + ' + 2 = ' + L + ' but the right side has ' + n + ' + 11 = ' + R + '. ';
      if (n === 9) return test + '9 is how many more loose marbles the right side has. They make up for the extra bags on the left, and there is more than one extra bag.';
      return test + 'The ' + (L > R ? 'left' : 'right') + ' side is heavier, so try a ' + (L > R ? 'smaller' : 'larger') + ' number. Or take one bag off each side first.';
    }, () => '3 in each bag. One bag off each side leaves ' + mx('3x + 2 = 11') + ', then ' + mx('3x = 9') + '. Check: 4 × 3 + 2 = 14 and 3 + 11 = 14.');
    $('input', ctl).addEventListener('input', () => show(null));
    const won = card.won;
    card.won = () => { won(); show(3); };
    return card;
  }
},

/* 5: dividing by a negative (target: the negative sign drops off) */ {
  from: EN,
  prompt: 'Solve ' + mx('−2x = 14') + '.',
  sub: mx('−2x') + ' means −2 × ' + mx('x') + '.',
  why: () => whyBox(lineSVG({ min: -14, max: 14, step: 7, dots: [{ v: 14, kind: 't', lab: '−2<tspan class="en-v">x</tspan> = 14' }, { v: -14, kind: 't', lab: '2<tspan class="en-v">x</tspan> = −14' }],
    hops: [{ a: 0, b: -7, lab: '−7' }, { a: -7, b: -14, lab: '−7' }], label: 'Number line. −2x is at 14, so 2x is at −14: two hops of −7 from 0.' }), 30, [
    mx('−2x') + ' is the opposite of ' + mx('2x') + '. If ' + mx('−2x') + ' is 14, then ' + mx('2x') + ' is −14: two hops of −7 from 0.',
    mx('x = 14 ÷ (−2) = −7') + '. Check: −2 × (−7) = 14.']),
  build(stage, ctl, ctx) {
    const show = workStage(stage, [[mx('−2x'), '14']]);
    const ans = makeBlanks(ctl, mx('x =') + '{}', ctx);
    return {
      check() {
        const v = ans.vals()[0];
        if (v === -7) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 7) return 'Check: −2 × 7 = −14, not 14. The number multiplying ' + mx('x') + ' is −2, sign included. What sign does a positive divided by a negative have?';
        if (v === -28) return '−28 is 14 × (−2), which multiplies by −2 again. Check: −2 × (−28) = 56, not 14. What undoes multiplying by −2?';
        if (v === 28) return '28 is 14 × 2. Check: −2 × 28 = −56, not 14. What undoes multiplying by −2?';
        if (v === 16) return '16 is 14 + 2. But ' + mx('−2x') + ' means −2 × ' + mx('x') + ', and adding does not undo multiplying.';
        if (v === 12) return '12 is 14 − 2. But ' + mx('−2x') + ' means −2 × ' + mx('x') + ', and subtracting does not undo multiplying.';
        return 'Check: −2 × ' + br(v) + ' = ' + neg(-2 * v) + ', not 14. Divide both sides by −2, and watch the sign.';
      },
      win: () => mx('x = −7') + '. Divide both sides by −2: a positive divided by a negative is negative, so 14 ÷ (−2) = −7. Check: −2 × (−7) = 14.',
      won() { show([[mx('−2x'), '14'], [mx('−2x') + ' ÷ (−2)', '14 ÷ (−2)'], [mx('x'), '−7', true]]); ans.mark('good'); ans.lock(); },
      solve() { ans.set([-7]); }
    };
  }
},

/* 6: solve a two-step inequality and keep the sign (target: an inequality has one answer) */ {
  from: IQ,
  prompt: 'Solve ' + mx('3x + 4 < 22') + '.',
  sub: 'Choose a sign and type a number.',
  why: () => whyBox(stillLine(lineOf(TEN, { p: 6, closed: false, dir: 'L', w: '30rem' })), 0, [
    mx('3x + 4 − 4 < 22 − 4') + ', so ' + mx('3x < 18') + '. Divide both sides by 3: ' + mx('x < 6') + '.',
    'Check: 5 gives 3 × 5 + 4 = 19, and 19 &lt; 22 is true. The boundary 6 gives exactly 22, which is not less than 22.']),
  build(stage, ctl, ctx) {
    const work = makeWork(stage, [['3x + 4', '&lt;', '22']], 'x');
    const ans = makeIneq(ctl, 'x', ctx, (s, n) => work.draw(s, n));
    const q = {
      sign: '<', n: 6, rhs: 22, ev: v => 3 * v + 4, show: v => '3 × ' + br(v) + ' + 4',
      special: {
        18: '18 is 22 − 4, which gives ' + mx('3x < 18') + '. There are still 3 lots of ' + mx('x') + ', so there is one more step.'
      },
      floats: [[26 / 3, 'That looks like (22 + 4) ÷ 3. The + 4 is undone by subtracting 4 from both sides.'], [22 / 3, 'That is 22 ÷ 3, which skips a step. Undo the + 4 first, then divide by 3.']],
      eq: 'Test ' + mx('x = 6') + ': 3 × 6 + 4 = 22, and 22 &lt; 22 is false. 6 is only the boundary, and an inequality has many solutions. Which sign describes the numbers that do work?',
      incl: 'Test the boundary: 3 × 6 + 4 = 22. Is 22 &lt; 22 true? Check whether your sign includes 6.',
      side: 'The boundary is right. Now test a number on your side, like 10: 3 × 10 + 4 = 34. Is 34 &lt; 22? Subtracting 4 and dividing by 3 don’t turn the sign around.'
    };
    return {
      check: () => judgeIneq(ans, q),
      win: () => mx('3x < 18') + ', then ' + mx('x < 6') + '. Subtract 4 from both sides, then divide both sides by 3. The sign stays the same all the way.',
      won() {
        ans.mark('good'); ans.lock();
        work.rows([['3x + 4', '&lt;', '22'], ['3x', '&lt;', '18']]); work.draw('&lt;', '6', true);
        stage.append(h(stillLine(lineOf(TEN, { p: 6, closed: false, dir: 'L', w: '27rem' }))));
      },
      solve() { ans.set('<', 6); }
    };
  }
},

/* 7: first step with unknowns on both sides (target: adding unknowns from opposite sides) */ {
  from: UB,
  prompt: 'Which line is a correct first step for solving ' + mx('5x − 2 = 3x + 8') + '?',
  why: () => whyBox(sidesFig(mx('x = 5'), [
    [mx('5x − 2'), lots(5, 5).concat(['−', ['n', 2]]), 23],
    [mx('3x + 8'), lots(3, 5).concat(['+', ['n', 8]]), 23]]), 0, [
    'Subtracting ' + mx('3x') + ' from both sides takes three blue tiles off each row: ' + mx('2x − 2 = 8') + '. Both rows drop by 15, so they still match.',
    mx('8x − 2 = 8') + ' adds the unknowns from opposite sides. With 5 in each tile that is 8 × 5 − 2 = 38 against 8.']),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="eqbig">' + mx('5x − 2 = 3x + 8') + '</div>'));
    const ch = makeChoices(ctl, [mx('8x − 2 = 8'), mx('2x − 2 = 3x + 8'), mx('5x = 3x + 6'), mx('2x − 2 = 8')], ctx);
    const why = [
      mx('5x') + ' and ' + mx('3x') + ' are like terms, but they are on opposite sides of the equals sign, so they don’t add. This line gives the left side ' + mx('3x') + ' more and the right side ' + mx('3x') + ' less.',
      'The ' + mx('3x') + ' came off the left side only. The right side still has its ' + mx('3x') + ', so the two sides are no longer equal.',
      'The − 2 has gone from the left, so 2 was added there. But the right side went down by 2. The same thing has to happen to both sides.',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 3) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Subtract ' + mx('3x') + ' from both sides: ' + mx('5x − 3x') + ' leaves ' + mx('2x') + ' on the left and nothing but 8 on the right. Then ' + mx('2x = 10') + ', so ' + mx('x = 5') + '.',
      won() {
        ch.mark(3, 'good'); ch.lock();
        stage.replaceChildren(h(eqLines([[mx('5x − 2'), mx('3x + 8')], [mx('5x − 2 − 3x'), mx('3x + 8 − 3x')], [mx('2x − 2'), '8', true]])));
      },
      solve() { ch.set([3]); }
    };
  }
},

/* 8: two steps with a negative coefficient */ {
  from: EN,
  prompt: 'Solve ' + mx('−4x + 2 = 22') + '.',
  sub: 'Work it out on paper, one line for each step, then type the solution.',
  why: () => whyBox(eqLines([[mx('−4x + 2'), '22'], [mx('−4x'), '20'], [mx('x'), '−5', true]]), 0, [
    'Undo the + 2 first: 22 − 2 = 20, so ' + mx('−4x = 20') + '.',
    'Then divide both sides by −4. A positive divided by a negative is negative: 20 ÷ (−4) = −5. Check: −4 × (−5) + 2 = 22.']),
  build(stage, ctl, ctx) {
    const show = workStage(stage, [[mx('−4x + 2'), '22']]);
    const ans = makeBlanks(ctl, mx('x =') + '{}', ctx);
    return {
      check() {
        const v = ans.vals()[0];
        if (v === -5) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 5) return 'Check: −4 × 5 + 2 = −18, not 22. Once the 2 is gone, the left side is ' + mx('−4x') + ', not ' + mx('4x') + '. Watch the sign when you divide.';
        if (v === -6) return '−6 comes from 22 + 2 = 24. The + 2 is already on the left, so adding 2 again does not undo it.';
        if (v === 6) return 'Check: −4 × 6 + 2 = −22, not 22. Undo the + 2 by subtracting 2 from both sides, then divide by −4, sign included.';
        if (v === 20) return '20 is 22 − 2, and that is ' + mx('−4x') + ', not ' + mx('x') + '. One more step: undo the × (−4).';
        if (v === -80 || v === 80) return 'That multiplies 20 by 4. To undo × (−4), divide by −4.';
        return 'Check: −4 × ' + br(v) + ' + 2 = ' + neg(-4 * v + 2) + ', not 22. Subtract 2 from both sides, then divide by −4.';
      },
      win: () => mx('x = −5') + '. Subtract 2 from both sides: ' + mx('−4x = 20') + '. Then 20 ÷ (−4) = −5. Check: −4 × (−5) + 2 = 20 + 2 = 22.',
      won() { show([[mx('−4x + 2'), '22'], [mx('−4x'), '20'], [mx('x'), '−5', true]]); ans.mark('good'); ans.lock(); },
      solve() { ans.set([-5]); }
    };
  }
},

/* 9: every solution, boundary included (target: an inequality has one answer) */ {
  from: IQ,
  prompt: 'Tap every number that is a solution of ' + mx('2x − 1 ≥ 5') + '.',
  why: () => whyBox(stillLine(lineOf(TEN, { p: 3, closed: true, dir: 'R', marks: [{ v: 2 }, { v: 3.5 }, { v: 10 }], w: '30rem' })), 0, [
    mx('2x − 1 + 1 ≥ 5 + 1') + ', so ' + mx('2x ≥ 6') + ' and ' + mx('x ≥ 3') + ': a closed circle at 3 and every number to its right.',
    '3 gives exactly 5, and 5 ≥ 5 is true. 3.5 gives 6 and 10 gives 19. But 2 gives 3, which is less than 5.']),
  build(stage, ctl, ctx) {
    const marks = [{ v: 2 }, { v: 3 }, { v: 3.5 }, { v: 10 }];
    const show = extra => stage.replaceChildren(h(stillLine(lineOf(TEN, Object.assign({ marks }, extra)))));
    show();
    const ch = makeChoices(ctl, ['2', '3', '3.5', '10'].map(t => '<span class="m">' + t + '</span>'), ctx, true);
    return {
      check() {
        const s = ch.sel(), has = i => s.includes(i);
        if (s.length === 3 && !has(0)) return true;
        if (has(0)) { ch.mark(0, 'bad'); return 'Test 2: 2 × 2 − 1 = 3. Is 3 ≥ 5?'; }
        if (s.length === 1) return 'That number works, but an inequality has more than one solution. Test each of the others in ' + mx('2x − 1') + ' as well.';
        if (!has(1)) return 'Test 3: 2 × 3 − 1 = 5. Is 5 ≥ 5 true? Think about what “or equal to” allows.';
        if (!has(2)) return 'Solutions don’t have to be whole numbers. Test 3.5: 2 × 3.5 − 1 = 6. Is 6 ≥ 5?';
        return 'Test 10: 2 × 10 − 1 = 19. Is 19 ≥ 5? Solutions keep going past the numbers near the boundary.';
      },
      win: () => '3, 3.5 and 10 all make ' + mx('2x − 1 ≥ 5') + ' true. Solving gives ' + mx('x ≥ 3') + ': the boundary 3 is included, and so is every number greater than 3.',
      won() { [1, 2, 3].forEach(i => ch.mark(i, 'good')); ch.lock(); show({ p: 3, closed: true, dir: 'R' }); },
      solve() { ch.set([1, 2, 3]); }
    };
  }
},

/* 10: a story with the unknown on both sides */ {
  from: UB,
  prompt: 'Ali has $30 and saves $5 a week. Bo has $6 and saves $9 a week. After how many weeks do they have the same amount?',
  sub: 'If ' + mx('w') + ' is the number of weeks, then ' + mx('30 + 5w = 6 + 9w') + '.',
  why: () => whyBox(saveFig(6, true), 0, [
    'Subtract ' + mx('5w') + ' from both sides: ' + mx('30 = 6 + 4w') + '. Subtract 6 from both sides: ' + mx('24 = 4w') + ', so ' + mx('w = 6') + '.',
    'Bo starts $24 behind and gains $4 a week, so it takes 24 ÷ 4 = 6 weeks. Both then have $60.']),
  build(stage, ctl, ctx) {
    stage.append(h(sidesFig('', [
      ['Ali', [['n', '$30'], '+', ['n', '$5'], '× ' + mx('w') + ' weeks'], null],
      ['Bo', [['n', '$6'], '+', ['n', '$9'], '× ' + mx('w') + ' weeks'], null]])));
    const card = typedCard(ctl, ctx, 'Number of weeks, ' + mx('w ='), 6, x => {
      if (isNaN(x)) return 'Type a whole number of weeks, using digits only. If you got a decimal, check whether you added ' + mx('5w') + ' and ' + mx('9w') + ': they are on opposite sides.';
      if (x === 60) return '$60 is what each of them has when the amounts match. The question asks for the number of weeks.';
      if (x === 24) return mx('24 = 4w') + ' is right so far, but 24 is all 4 lots of ' + mx('w') + ' together. Divide both sides by 4.';
      if (x === 4) return '4 is how many dollars more Bo saves each week. Bo starts behind: how many weeks of $4 does it take to close that gap?';
      if (x === 9) return '9 comes from 30 + 6 = 36. The 6 is added on Bo’s side, so subtract 6 from both sides.';
      const A = 30 + 5 * x, B = 6 + 9 * x;
      return 'After ' + plural(x, 'week') + ' Ali has 30 + 5 × ' + x + ' = $' + A + ' and Bo has 6 + 9 × ' + x + ' = $' + B + '. ' + (A > B ? 'Bo is still catching up.' : 'Bo has gone past Ali.');
    }, () => 'Subtract ' + mx('5w') + ' from both sides: ' + mx('30 = 6 + 4w') + '. Subtract 6: ' + mx('24 = 4w') + ', so ' + mx('w = 6') + '. Check: 30 + 5 × 6 = 60 and 6 + 9 × 6 = 60.');
    const won = card.won;
    card.won = () => { won(); stage.replaceChildren(h(saveFig(6, true))); };
    return card;
  }
}
];

const SECTIONS = [[0, 'Level Check']];
