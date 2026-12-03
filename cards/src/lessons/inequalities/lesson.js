/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "2x + 1 ≥ 9" -> maths markup. Single lower-case letters become variables, and so does the letter in "3b".
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^[a-z]$/.test(t) ? '<i class="v">' + t + '</i>'
    : /^\d+[a-z]$/.test(t) ? t.slice(0, -1) + '<i class="v">' + t.slice(-1) + '</i>' : t).join(' ') + '</span>';
}
// Numbers for display: a real minus sign, and brackets round a negative inside a product.
const neg = n => (n < 0 ? '−' + (-n) : '' + n);
const negp = n => (n < 0 ? '(−' + (-n) + ')' : '' + n);

/* ---------- number line (drawing helpers) ---------- */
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
// marks: [{ v, t (label above), c ('ok' or 'no'), dot: false for a label with no dot }]. Yellow dots are known numbers.
function lineMarks(o, marks) {
  const X = lineX(o);
  return (marks || []).map(m => (m.dot === false ? '' : '<circle class="iq-mk" cx="' + X(m.v) + '" cy="' + LY + '" r="6"/>') +
    '<text class="iq-mkt' + (m.c ? ' ' + m.c : '') + '" x="' + X(m.v) + '" y="' + (LY - 20) + '" text-anchor="middle">' + (m.t == null ? neg(m.v) : m.t) + '</text>').join('');
}
const lineSays = o => 'Number line from ' + neg(o.min) + ' to ' + neg(o.max) + '.' +
  (o.p == null ? '' : ' ' + (o.closed ? 'Closed' : 'Open') + ' circle at ' + neg(o.p) + (o.dir ? ', shaded to the ' + (o.dir === 'R' ? 'right' : 'left') : '') + '.') +
  ((o.marks || []).filter(m => m.dot !== false).length ? ' Marked: ' + o.marks.filter(m => m.dot !== false).map(m => neg(m.v)).join(', ') + '.' : '');
// A still number line. The boundary circle is drawn over the marks.
function stillLine(o) {
  return '<svg class="fig iq-line"' + (o.w ? ' style="max-width:' + o.w + '"' : '') + ' viewBox="0 20 560 82" role="img" aria-label="' + lineSays(o) + '">' +
    lineBase(o) + (o.dir && o.p != null ? lineRay(o).replace(/<circle[^>]*>$/, '') : '') + lineMarks(o, o.marks) +
    (o.p != null ? lineRay(Object.assign({}, o, { dir: null })) : '') + '</svg>';
}
const UNIT = { min: -6, max: 6 }, LOW = { min: -3, max: 7 }, TEN = { min: 0, max: 10 }, RIDE = { min: 115, max: 140, step: 5 };
const lineOf = (base, extra) => Object.assign({}, base, extra);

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
  const setLock = v => { locked = v; [bOpen, bClosed, bL, bR].forEach(b => { b.disabled = v; }); grab.setAttribute('tabindex', v ? '-1' : '0'); svg.classList.toggle('iq-live', !v); };
  host.append(svg, live);
  draw();
  return {
    ctlEl,
    state: () => ({ p, closed, dir }),
    set(np, nc, nd) { p = np; closed = nc; dir = nd; draw(); },
    lock() { setLock(true); },
    unlock() { setLock(false); }
  };
}

// Number line where each whole number can be tapped (or reached with Tab and pressed) to test it.
function makeTester(host, o, onPick) {
  const X = lineX(o), w = (LX1 - LX0) / (o.max - o.min);
  let hits = '';
  for (let v = o.min; v <= o.max; v++) hits += '<rect class="iq-hit" x="' + (X(v) - w / 2) + '" y="22" width="' + w + '" height="78" rx="8" tabindex="0" role="button" aria-label="Test ' + neg(v) + '" data-v="' + v + '"/>';
  const svg = h('<svg class="iq-line" viewBox="0 20 560 82" role="group" aria-label="Number line: choose a number to test">' + lineBase(o) + '<g class="iq-dyn"></g>' + hits + '</svg>');
  const dyn = $('.iq-dyn', svg);
  let locked = false;
  const pick = t => { if (!locked && t && t.dataset && t.dataset.v != null) onPick(+t.dataset.v); };
  svg.addEventListener('click', e => pick(e.target.closest('.iq-hit')));
  svg.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target.closest('.iq-hit');
    if (!t) return;
    e.preventDefault(); e.stopPropagation();
    pick(t);
  });
  host.append(svg);
  return {
    // ray: { p, closed, dir } or null
    draw(marks, ray) {
      const full = Object.assign({}, o, ray || {});
      dyn.innerHTML = (ray ? lineRay(full).replace(/<circle[^>]*>$/, '') : '') + lineMarks(o, marks) + (ray ? lineRay(Object.assign({}, full, { dir: null })) : '');
    },
    lock() { locked = true; svg.querySelectorAll('.iq-hit').forEach(r => r.remove()); }
  };
}

// Lines of working with a sign column. The last line is the student's answer, shown live.
const blank = '<span class="blank">?</span>';
const sg = s => (s === '<' ? '&lt;' : s === '>' ? '&gt;' : s);
const wline = (l, s, r, cls) => { const c = cls ? ' ' + cls : ''; return '<span class="l' + c + '">' + l + '</span><span class="s' + c + '">' + s + '</span><span class="r' + c + '">' + r + '</span>'; };
const workLines = rows => '<div class="work">' + rows.map(r => wline(mx(r[0]), r[1], mx(r[2]), r[3] ? 'fin' : '')).join('') + '</div>';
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

// Statements with a two-way choice each. With `who`, a student's claim; without, a plain question row.
function makeClaims(host, claims, ctx, labels) {
  labels = labels || ['Agree', 'Disagree'];
  const pick = claims.map(() => null);
  let locked = false;
  const list = h('<div class="claims"></div>');
  const rows = claims.map((c, i) => {
    const row = h('<div class="claim' + (c.who ? '' : ' iq-q') + '">' + (c.who ? '<span class="av" aria-hidden="true">' + c.who[0] + '</span>' : '') +
      '<p>' + (c.who ? '<span class="who">' + c.who + ':</span> ' : '') + c.say + '</p><div class="yn" role="group" aria-label="' + (c.who || c.label) + '">' +
      '<button type="button" aria-pressed="false">' + labels[0] + '</button><button type="button" aria-pressed="false">' + labels[1] + '</button></div></div>');
    const btns = row.querySelectorAll('.yn button');
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k === 0; paint(i); ctx.touch(pick.every(x => x !== null)); }; });
    list.append(row);
    return { row, btns };
  });
  function paint(i) {
    const r = rows[i];
    r.btns[0].setAttribute('aria-pressed', pick[i] === true);
    r.btns[1].setAttribute('aria-pressed', pick[i] === false);
    r.row.classList.remove('bad', 'good');
  }
  host.append(list);
  return {
    check() {
      const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
      if (!wrong.length) return true;
      return (wrong.length === 1 ? '1 choice needs another look. ' : wrong.length + ' choices need another look. ') + wrong.map(i => claims[i].hint).join(' ');
    },
    won() {
      locked = true;
      claims.forEach((c, i) => {
        rows[i].row.classList.add('good');
        if (c.why && !$('.why', rows[i].row)) rows[i].row.append(h('<p class="why">' + c.why + '</p>'));
        rows[i].btns.forEach(b => { b.disabled = true; });
      });
    },
    solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
  };
}

/* ---------- still diagrams for Why? panels and bridges ---------- */
const whyBox = (fig, lines) => '<div class="why-fig">' + fig + '</div>' + lines.map(l => '<p class="why-ln">' + l + '</p>').join('');
const capLine = (cap, o) => '<div class="iq-pair"><div class="iq-cap">' + cap + '</div>' + stillLine(o) + '</div>';
// Phone plan as a bar: one yellow $15, then a blue $2 for each GB. done: all 5 GB shown with the total.
function stillPlan(n, done) {
  const w = 46, x0 = 72, end = x0 + n * w + (done ? 0 : 38), W = Math.max(end + 4, 200);
  let g = '<rect class="fig-num" x="2" y="2" width="64" height="40" rx="8"/><text class="fig-nt" x="34" y="29" text-anchor="middle">$15</text>';
  for (let i = 0; i < n; i++) g += '<rect class="fig-var" x="' + (x0 + i * w + 2) + '" y="2" width="' + (w - 4) + '" height="40" rx="8"/><text class="fig-vt" x="' + (x0 + i * w + w / 2) + '" y="29" text-anchor="middle">$2</text>';
  if (!done) g += '<text class="fig-eq" x="' + (x0 + n * w + 18) + '" y="28" text-anchor="middle">…</text>';
  g += '<path class="fig-br" d="M' + (x0 + 4) + ' 48 V56 H' + (end - 4) + ' V48"/>' +
    '<text class="fig-n" x="' + (x0 + end) / 2 + '" y="76" text-anchor="middle">' + (done ? n + ' GB' : '$2 for each GB') + '</text>' +
    '<text class="fig-n" x="34" y="76" text-anchor="middle">plan</text>' +
    '<text class="fig-n" x="' + W / 2 + '" y="102" text-anchor="middle">' + (done ? '15 + 2 × ' + n + ' = ' + (15 + 2 * n) : 'Budget: at most $25') + '</text>';
  return '<svg class="fig" style="max-width:' + W * 1.15 + 'px" viewBox="0 0 ' + W + ' 108" role="img" aria-label="' +
    (done ? 'A 15 dollar plan and ' + n + ' GB at 2 dollars each make ' + (15 + 2 * n) + ' dollars' : 'A 15 dollar plan, then 2 dollars for each GB. The budget is at most 25 dollars.') + '">' + g + '</svg>';
}

const cards = [

/* 1 */ {
  prompt: 'A ride’s sign says riders must be at least 120 cm tall. Tap every height that is allowed on.',
  sub: 'Height rules, speed limits and budgets all set a limit like this one.',
  why: () => whyBox(stillLine(lineOf(RIDE, { p: 120, closed: true, dir: 'R', marks: [{ v: 118 }, { v: 120 }, { v: 125 }, { v: 135 }], w: '30rem' })), [
    '“At least 120” means 120 or more. 120, 125 and 135 are all on or to the right of the 120 mark.',
    '118 is 2 short of 120, so it is left of the mark and not allowed.']),
  build(stage, ctl, ctx) {
    const marks = [{ v: 118 }, { v: 120 }, { v: 125 }, { v: 135 }];
    const show = extra => stage.replaceChildren(h(stillLine(lineOf(RIDE, Object.assign({ marks }, extra)))), h('<div class="live"><small>height in cm</small></div>'));
    show();
    const ch = makeChoices(ctl, ['118 cm', '120 cm', '125 cm', '135 cm'], ctx, true);
    return {
      check() {
        const s = ch.sel(), has = i => s.includes(i);
        if (s.length === 3 && !has(0)) return true;
        if (has(0)) { ch.mark(0, 'bad'); return '118 cm is 2 cm short of the mark. “At least 120” means 120 or more.'; }
        if (!has(1) && s.length === 2) return 'Look at the rider who is exactly 120 cm. Does “at least 120” let them on?';
        if (s.length === 1) return 'More than one height is allowed. Check every height against 120 cm.';
        return 'Every height that reaches the 120 cm mark is allowed. Check each one again.';
      },
      win: () => '120, 125 and 135 are all allowed. The rule lets on a whole range of heights: 120 cm and everything above it.',
      won() { [1, 2, 3].forEach(i => ch.mark(i, 'good')); ch.lock(); show({ p: 120, closed: true, dir: 'R' }); },
      solve() { ch.set([1, 2, 3]); }
    };
  }
},

/* 2 */ {
  prompt: 'Tap every number that makes ' + mx('x < 5') + ' true.',
  sub: mx('x < 5') + ' says “' + mx('x') + ' is less than 5”.',
  why: () => whyBox(stillLine(lineOf(LOW, { p: 5, closed: false, dir: 'L', marks: [{ v: -2 }, { v: 3 }, { v: 4.5 }, { v: 6 }], w: '30rem' })), [
    '−2, 3 and 4.5 all sit to the left of 5, so each one is less than 5.',
    '5 is equal to 5, not less than it, and 6 is to the right. Only numbers left of 5 work.']),
  build(stage, ctl, ctx) {
    const show = extra => stage.replaceChildren(h(stillLine(lineOf(LOW, extra))));
    show();
    const ch = makeChoices(ctl, ['3', '4.5', '5', '6', '−2'].map(t => '<span class="m">' + t + '</span>'), ctx, true);
    return {
      check() {
        const s = ch.sel(), has = i => s.includes(i);
        if (s.length === 3 && has(0) && has(1) && has(4)) return true;
        if (has(2)) { ch.mark(2, 'bad'); return '5 is equal to 5, not less than 5. The sign < leaves out the number itself.'; }
        if (has(3)) { ch.mark(3, 'bad'); return '6 is more than 5, so 6 < 5 is false.'; }
        if (s.length === 1) return 'More than one number works. Test each one: is it less than 5?';
        if (!has(4)) return 'Look again at the negative number. Where does −2 sit on the number line compared with 5?';
        if (!has(1)) return 'The numbers don’t have to be whole. Is 4.5 less than 5?';
        return 'Test each number again: is it less than 5?';
      },
      win: () => '3, 4.5 and −2 are all less than 5, so all three make ' + mx('x < 5') + ' true. 5 itself does not: 5 is not less than 5.',
      won() { [0, 1, 4].forEach(i => ch.mark(i, 'good')); ch.lock(); show({ p: 5, closed: false, dir: 'L', marks: [{ v: -2 }, { v: 3 }, { v: 4.5 }] }); },
      solve() { ch.set([0, 1, 4]); }
    };
  }
},

/* 3 */ {
  bridge: true,
  prompt: 'More than one number worked each time. A statement like ' + mx('x < 5') + ' is an <b>inequality</b>, and every number that makes it true is a <b>solution</b>.',
  sub: 'On a number line, an open circle means the end number is not a solution (&lt; and &gt;). A closed circle means it is (≤ and ≥).',
  show(stage) {
    stage.append(h(capLine(mx('x < 5') + ': open circle, 5 is left out', lineOf(LOW, { p: 5, closed: false, dir: 'L', w: '27rem' }))),
      h(capLine('height ≥ 120: closed circle, 120 is allowed', lineOf(RIDE, { p: 120, closed: true, dir: 'R', w: '27rem' }))));
  }
},

/* 4 */ {
  prompt: 'Draw ' + mx('x ≥ −2') + ' on the number line.',
  sub: 'Drag the point or tap a number. Then choose the circle and the side to shade.',
  why: () => whyBox(stillLine(lineOf(UNIT, { p: -2, closed: true, dir: 'R', marks: [{ v: 0 }, { v: 3 }], w: '30rem' })), [
    '−2 ≥ −2 is true, because ≥ allows “equal to”. So −2 is a solution and its circle is closed.',
    'Numbers to the right of −2, like 0 and 3, are greater than −2, so the shading goes right.']),
  build(stage, ctl, ctx) {
    const line = makeLine(stage, UNIT, ctx);
    ctl.append(line.ctlEl);
    return {
      check() {
        const s = line.state();
        if (s.p === 2) return 'Your circle is at 2. Check the sign of the number in the inequality: negative numbers are to the left of 0.';
        if (s.p !== -2) return 'The circle goes on the number in the inequality. Yours is at ' + neg(s.p) + '.';
        if (s.dir !== 'R') return 'You shaded the numbers less than −2. Test one of them: is −4 ≥ −2? Shade the side where the numbers are greater.';
        if (!s.closed) return '≥ means “greater than or equal to”. Is −2 itself a solution? Choose the circle that shows it.';
        return true;
      },
      win: () => 'Closed circle at −2, because −2 is a solution, and shading to the right, where the numbers are greater than −2.',
      won() { line.lock(); },
      solve() { line.set(-2, true, 'R'); },
      recap: () => mx('x ≥ −2') + ': closed circle at −2, shaded to the right.',
      line
    };
  },
  then: {
    prompt: 'Now change your drawing to show ' + mx('x < 3') + '.',
    why: () => whyBox(stillLine(lineOf(UNIT, { p: 3, closed: false, dir: 'L', marks: [{ v: -4 }, { v: 0 }], w: '30rem' })), [
      '3 &lt; 3 is false, so 3 is not a solution and its circle is open.',
      'Numbers to the left of 3, like 0 and −4, are less than 3, so the shading goes left.']),
    build(stage, ctl, ctx, p1) {
      const line = p1.line;
      line.unlock();
      ctl.append(line.ctlEl);
      return {
        check() {
          const s = line.state();
          if (s.p === -3) return 'Your circle is at −3. Check the sign of the number in the inequality.';
          if (s.p !== 3) return 'The circle goes on the number in the inequality. Yours is at ' + neg(s.p) + '.';
          if (s.dir !== 'L') return 'You shaded the numbers greater than 3. Test one of them: is 5 &lt; 3? Shade the side where the numbers are less.';
          if (s.closed) return '&lt; means “less than”, with no “or equal to”. Is 3 &lt; 3 true? Choose the circle that shows it.';
          return true;
        },
        win: () => 'Open circle at 3, because 3 is not less than 3, and shading to the left, where the numbers are less than 3.',
        won() { line.lock(); },
        solve() { line.set(3, false, 'L'); }
      };
    }
  }
},

/* 5 */ {
  prompt: 'Which inequality does this number line show?',
  why: () => whyBox(stillLine(lineOf(UNIT, { p: 1, closed: false, dir: 'R', marks: [{ v: 2 }, { v: 4.5 }], w: '30rem' })), [
    'The shaded numbers, like 2 and 4.5, are all greater than 1.',
    'The circle at 1 is open, so 1 itself is left out. That is &gt;, not ≥.']),
  build(stage, ctl, ctx) {
    stage.append(h(stillLine(lineOf(UNIT, { p: 1, closed: false, dir: 'R' }))));
    const ch = makeChoices(ctl, [mx('x ≥ 1'), mx('x < 1'), mx('x > 1'), mx('x ≤ 1')], ctx);
    const why = [
      'The shading is on the correct side for that. Now look at the circle: is 1 itself included?',
      'An open circle does go with &lt;. But which side of 1 is shaded: the smaller numbers or the bigger ones?',
      '',
      'Check both parts: which side of 1 is shaded, and is the circle open or filled in?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Shaded to the right: numbers greater than 1. Open circle: 1 is not included. So it shows ' + mx('x > 1') + '.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 6 */ {
  prompt: 'Tap every number that is a solution of the inequality drawn here.',
  why: () => whyBox(stillLine({ min: 2, max: 4, step: 0.5, p: 3, closed: true, dir: 'L', marks: [{ v: 2.9 }, { v: 3.1 }], w: '30rem' }), [
    'Zoomed in near 3: 2.9 is on the shading, 3.1 is just past the end of it, and −4 is further along the shading to the left.',
    'The circle at 3 is closed, so 3 is a solution too. The line shows ' + mx('x ≤ 3') + '.']),
  build(stage, ctl, ctx) {
    stage.append(h(stillLine(lineOf(UNIT, { p: 3, closed: true, dir: 'L' }))));
    const ch = makeChoices(ctl, ['−4', '2.9', '3', '3.1'].map(t => '<span class="m">' + t + '</span>'), ctx, true);
    return {
      check() {
        const s = ch.sel(), has = i => s.includes(i);
        if (s.length === 3 && !has(3)) return true;
        if (has(3)) { ch.mark(3, 'bad'); return '3.1 is just to the right of 3. Does the shading reach it?'; }
        if (!has(2)) return 'Look at the circle at 3. What does a closed circle say about the end number?';
        if (!has(1)) return 'Solutions don’t have to be whole numbers. Every point on the shaded part counts, including the ones between the marks.';
        return 'The arrow means the shading keeps going to the left. Is −4 on the shaded part?';
      },
      win: () => '−4, 2.9 and 3 are all on the shaded part, so they are all solutions of ' + mx('x ≤ 3') + '. 3.1 is just past the end.',
      won() { [0, 1, 2].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 1, 2]); }
    };
  }
},

/* 7 */ {
  prompt: 'Subtracting 3 from both sides of ' + mx('x + 3 < 8') + ' gives ' + mx('x < 5') + '. Test a number on each side of 5.',
  sub: 'Tap a number to put it in place of ' + mx('x') + '. Find one that makes ' + mx('x + 3 < 8') + ' true and one that makes it false.',
  why: () => whyBox(stillLine(lineOf(TEN, { p: 5, closed: false, dir: 'L', marks: [{ v: 4, t: '✓', c: 'ok' }, { v: 6, t: '✗', c: 'no' }], w: '30rem' })), [
    '4 + 3 = 7, and 7 &lt; 8 is true. 6 + 3 = 9, and 9 &lt; 8 is false.',
    '5 + 3 = 8 is exactly equal, and 8 &lt; 8 is false. So 5 is where the solutions stop, with an open circle.']),
  build(stage, ctl, ctx) {
    const tested = [];
    const ok = v => v + 3 < 8;
    const marks = () => tested.map(v => ({ v, t: ok(v) ? '✓' : '✗', c: ok(v) ? 'ok' : 'no' }));
    const live = h('<div class="live"><small>No numbers tested yet</small></div>');
    const nl = makeTester(stage, TEN, v => {
      if (!tested.includes(v)) tested.push(v);
      nl.draw(marks());
      live.innerHTML = mx(v + ' + 3 = ' + (v + 3)) + '<small>' + (v + 3) + ' &lt; 8 is ' + (ok(v) ? 'true' : 'false') + '</small>';
      ctx.touch(true);
    });
    stage.append(live);
    return {
      check() {
        const t = tested.some(ok), f = tested.some(v => !ok(v));
        if (t && f) return true;
        if (t) return 'Every number you tested made it true, and they are all less than 5. Now test a number that ' + mx('x < 5') + ' says should fail.';
        if (tested.length === 1 && tested[0] === 5) return '5 + 3 = 8, and 8 &lt; 8 is false, so 5 itself is not a solution. Now find a number that does work.';
        return 'Every number you tested made it false. Now test a number that ' + mx('x < 5') + ' says should work.';
      },
      win: () => 'Numbers below 5 make ' + mx('x + 3 < 8') + ' true, and 5 and above make it false. So ' + mx('x < 5') + ' describes every solution.',
      won() {
        nl.lock(); nl.draw(marks(), { p: 5, closed: false, dir: 'L' });
        const t = tested.find(ok), f = tested.find(v => !ok(v));
        live.innerHTML = '<small>' + t + ' + 3 = ' + (t + 3) + ', and ' + (t + 3) + ' &lt; 8 is true. ' + f + ' + 3 = ' + (f + 3) + ', and ' + (f + 3) + ' &lt; 8 is false.</small>';
      },
      solve() { [4, 6].forEach(v => { if (!tested.includes(v)) tested.push(v); }); nl.draw(marks()); }
    };
  }
},

/* 8 */ {
  bridge: true,
  prompt: 'The solutions stopped at 5. That end number is the <b>boundary</b>. Solve like an equation to find it, and keep the sign: it tells you which side works.',
  show(stage) {
    stage.append(h(workLines([['x + 3', '&lt;', '8'], ['x + 3 − 3', '&lt;', '8 − 3'], ['x', '&lt;', '5', true]])),
      h(stillLine(lineOf(TEN, { p: 5, closed: false, dir: 'L', marks: [{ v: 5, t: 'boundary', dot: false }], w: '27rem' }))));
  }
},

/* 9 */ {
  prompt: 'Solve ' + mx('2x + 1 ≥ 9') + '.',
  sub: 'Do the same thing to both sides, as you would for ' + mx('2x + 1 = 9') + '. Then choose a sign and type a number.',
  why: () => whyBox(stillLine(lineOf(TEN, { p: 4, closed: true, dir: 'R', w: '30rem' })), [
    mx('2x + 1 − 1 ≥ 9 − 1') + ', so ' + mx('2x ≥ 8') + '. Divide both sides by 2: ' + mx('x ≥ 4') + '.',
    'Check a value: 6 gives 2 × 6 + 1 = 13, and 13 ≥ 9 is true.']),
  build(stage, ctl, ctx) {
    const work = makeWork(stage, [['2x + 1', '≥', '9'], ['2x + 1 − 1', '≥', '9 − 1']], 'x');
    const ans = makeIneq(ctl, 'x', ctx, (s, n) => work.draw(s, n));
    const q = {
      sign: '≥', n: 4, rhs: 9, ev: v => 2 * v + 1, show: v => '2 × ' + negp(v) + ' + 1',
      special: {
        8: '8 is 9 − 1, which gives ' + mx('2x ≥ 8') + '. There are still 2 lots of ' + mx('x') + ', so there is one more step.',
        5: '5 is (9 + 1) ÷ 2. The + 1 is undone by subtracting 1 from both sides, not adding 1.'
      },
      floats: [[4.5, '4.5 is 9 ÷ 2, which skips a step. Undo the + 1 first, then divide by 2.']],
      eq: mx('x = 4') + ' names only the boundary. Test 6: 2 × 6 + 1 = 13, and 13 ≥ 9 is true, so 6 is a solution too. Which sign covers every solution?',
      incl: 'Test the boundary: 2 × 4 + 1 = 9. Is 9 ≥ 9 true? Check whether your sign includes 4.',
      side: 'The boundary is right. Now test a number on your side, like 0: 2 × 0 + 1 = 1. Is 1 ≥ 9? Subtracting 1 and dividing by 2 don’t turn the sign around.'
    };
    return {
      check: () => judgeIneq(ans, q),
      win: () => mx('2x ≥ 8') + ', then ' + mx('x ≥ 4') + '. Subtract 1 from both sides, then divide both sides by 2. The sign stays the same all the way.',
      won() { ans.mark('good'); ans.lock(); work.rows([['2x + 1', '≥', '9'], ['2x', '≥', '8']]); work.draw('≥', '4', true); },
      solve() { ans.set('≥', 4); },
      recap: () => mx('2x + 1 ≥ 9') + ' gives ' + mx('x ≥ 4') + '.'
    };
  },
  then: {
    prompt: 'Is 4 itself a solution? Decide for each inequality.',
    reset: false,
    why: () => whyBox('<div class="iq-two">' + capLine(mx('2x + 1 ≥ 9') + ' gives ' + mx('x ≥ 4'), lineOf(TEN, { p: 4, closed: true, dir: 'R', w: '24rem' })) +
      capLine(mx('2x + 1 > 9') + ' gives ' + mx('x > 4'), lineOf(TEN, { p: 4, closed: false, dir: 'R', w: '24rem' })) + '</div>', [
      'With 4 in place of ' + mx('x') + ', both left sides come to 2 × 4 + 1 = 9.',
      '9 ≥ 9 is true (equal is allowed), so the circle is closed. 9 &gt; 9 is false, so the circle is open.']),
    build(stage, ctl, ctx) {
      const cl = makeClaims(ctl, [
        { label: 'First inequality', say: 'Is 4 a solution of ' + mx('2x + 1 ≥ 9') + '?', agree: true, hint: 'First one: put 4 in place of ' + mx('x') + '. 2 × 4 + 1 = 9. Is 9 ≥ 9 true?', why: '2 × 4 + 1 = 9, and 9 ≥ 9 is true: “or equal to” lets 4 in.' },
        { label: 'Second inequality', say: 'Is 4 a solution of ' + mx('2x + 1 > 9') + '?', agree: false, hint: 'Second one: 2 × 4 + 1 = 9. Is 9 greater than 9?', why: '2 × 4 + 1 = 9, and 9 &gt; 9 is false: 9 is not greater than itself.' }
      ], ctx, ['Yes', 'No']);
      return {
        check: cl.check,
        win: () => 'Yes for ≥ and no for &gt;. The boundary is a solution only when the sign includes “or equal to”. That is the closed circle.',
        won: cl.won,
        solve: cl.solve
      };
    }
  }
},

/* 10 */ {
  prompt: 'Solve ' + mx('3x − 4 > 11') + '.',
  why: () => whyBox(stillLine(lineOf(TEN, { p: 5, closed: false, dir: 'R', w: '30rem' })), [
    mx('3x − 4 + 4 > 11 + 4') + ', so ' + mx('3x > 15') + '. Divide both sides by 3: ' + mx('x > 5') + '.',
    'Check: 6 gives 3 × 6 − 4 = 14, and 14 &gt; 11 is true. The boundary 5 gives exactly 11, which is not greater than 11.']),
  build(stage, ctl, ctx) {
    const work = makeWork(stage, [['3x − 4', '&gt;', '11']], 'x');
    const ans = makeIneq(ctl, 'x', ctx, (s, n) => work.draw(s, n));
    const q = {
      sign: '>', n: 5, rhs: 11, ev: v => 3 * v - 4, show: v => '3 × ' + negp(v) + ' − 4',
      special: {
        15: '15 is 11 + 4, which gives ' + mx('3x > 15') + '. There are still 3 lots of ' + mx('x') + ', so there is one more step.',
        7: '7 is 11 − 4. The − 4 is undone by adding 4 to both sides, not subtracting again.'
      },
      floats: [[7 / 3, 'That looks like (11 − 4) ÷ 3. The − 4 is undone by adding 4 to both sides.'], [11 / 3, 'That is 11 ÷ 3, which skips a step. Undo the − 4 first, then divide by 3.']],
      eq: 'Test ' + mx('x = 5') + ': 3 × 5 − 4 = 11, and 11 &gt; 11 is false. 5 is only the boundary. Which sign describes the numbers that do work?',
      incl: 'Test the boundary: 3 × 5 − 4 = 11. Is 11 &gt; 11 true? Check whether your sign includes 5.',
      side: 'The boundary is right. Now test a number on your side, like 0: 3 × 0 − 4 = −4. Is −4 &gt; 11? Adding 4 and dividing by 3 don’t turn the sign around.'
    };
    return {
      check: () => judgeIneq(ans, q),
      win: () => mx('3x > 15') + ', then ' + mx('x > 5') + '. Add 4 to both sides, then divide both sides by 3.',
      won() {
        ans.mark('good'); ans.lock();
        work.rows([['3x − 4', '&gt;', '11'], ['3x', '&gt;', '15']]); work.draw('&gt;', '5', true);
        stage.append(h(stillLine(lineOf(TEN, { p: 5, closed: false, dir: 'R', w: '27rem' }))));
      },
      solve() { ans.set('>', 5); }
    };
  }
},

/* 11 */ {
  prompt: 'A phone plan costs $15 a month plus $2 for each GB of data. Your budget is at most $25 a month. Which inequality fits, for ' + mx('g') + ' GB?',
  why: () => whyBox(stillPlan(3, false), [
    '$15 is paid once. Each GB adds $2, so ' + mx('g') + ' GB adds ' + mx('2g') + ' and the cost is ' + mx('15 + 2g') + '.',
    '“At most $25” allows exactly $25 and anything less, so the sign is ≤.']),
  build(stage, ctl, ctx) {
    stage.append(h(stillPlan(3, false)));
    const ch = makeChoices(ctl, [mx('15 + 2g < 25'), mx('15 + 2g ≤ 25'), mx('15 + 2g ≥ 25'), mx('2 + 15g ≤ 25')], ctx);
    const why = [
      'The cost is right. Now think about “at most $25”: would a bill of exactly $25 be inside the budget?',
      '',
      'This says the cost is $25 or more. “At most” sets a top limit, not a bottom one.',
      'Check which number goes with each GB. One amount is paid once and the other is paid for every GB.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('15 + 2g') + ' is the monthly cost, and “at most $25” means $25 or less: ' + mx('15 + 2g ≤ 25') + '.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); },
      recap: () => 'The plan fits the budget when ' + mx('15 + 2g ≤ 25') + '.'
    };
  },
  then: {
    prompt: 'Solve ' + mx('15 + 2g ≤ 25') + '. How many GB can you use?',
    why: () => whyBox(stillPlan(5, true), [
      'Take off the $15: 25 − 15 = 10, so ' + mx('2g ≤ 10') + '. That is $10 left for data.',
      '$10 buys 10 ÷ 2 = 5 GB at most. Using less costs less, so every amount up to 5 GB fits: ' + mx('g ≤ 5') + '.']),
    build(stage, ctl, ctx) {
      const ans = makeIneq(ctl, 'g', ctx);
      const q = {
        sign: '≤', n: 5, rhs: 25, ev: v => 15 + 2 * v, show: v => '15 + 2 × ' + negp(v),
        special: {
          10: '10 is 25 − 15, the dollars left after the $15. Each GB costs $2, so there is one more step.',
          20: '20 is (25 + 15) ÷ 2. The 15 is added on the left, so subtract 15 from both sides.'
        },
        floats: [[12.5, '12.5 is 25 ÷ 2, which skips a step. Take off the $15 first, then divide by 2.']],
        eq: '5 GB uses the whole budget, but it is not the only amount that fits. 3 GB costs 15 + 2 × 3 = $21. Which sign covers every amount that fits?',
        incl: 'Test the boundary: 15 + 2 × 5 = 25. Is a $25 bill inside a budget of at most $25? Check whether your sign includes 5.',
        side: 'The boundary is right. Now test a number on your side, like 10 GB: 15 + 2 × 10 = 35. Is $35 inside the budget?'
      };
      return {
        check: () => judgeIneq(ans, q),
        win: () => mx('2g ≤ 10') + ', so ' + mx('g ≤ 5') + '. You can use up to 5 GB: 5 GB costs 15 + 2 × 5 = $25, right on the budget.',
        won() { ans.mark('good'); ans.lock(); stage.replaceChildren(h(stillPlan(5, true))); },
        solve() { ans.set('≤', 5); }
      };
    }
  }
},

/* 12 */ {
  prompt: 'Ava says: “' + mx('x + 3 < 8') + ' means ' + mx('x = 4') + '.” Do you agree?',
  why: () => whyBox(stillLine(lineOf(LOW, { p: 5, closed: false, dir: 'L', marks: [{ v: 0 }, { v: 2 }, { v: 4 }], w: '30rem' })), [
    '4 + 3 = 7, 2 + 3 = 5 and 0 + 3 = 3 are all less than 8, so 4, 2 and 0 are all solutions.',
    'Subtract 3 from both sides: ' + mx('x < 5') + '. The answer to an inequality is a whole set of numbers, not one number.']),
  build(stage, ctl, ctx) {
    const show = o => stage.replaceChildren(h(stillLine(lineOf(LOW, o))));
    show({ marks: [{ v: 4, t: 'Ava: 4' }] });
    const ch = makeChoices(ctl, [
      'Agree. 4 + 3 = 7, and 7 is less than 8.',
      'Disagree. 4 is not a solution.',
      'Disagree. 4 is one solution, but so is every other number less than 5.',
      'Agree. An inequality is solved like an equation, so it has one answer.'
    ], ctx);
    const why = [
      '4 does work. Now try 2, or 0, or 4.9 in place of ' + mx('x') + '. Is 4 the only number that works?',
      'Check: 4 + 3 = 7, and 7 &lt; 8 is true, so 4 is a solution. Look for what is wrong with writing ' + mx('x = 4') + '.',
      '',
      'The steps are the same as for an equation, but the sign is kept. Subtract 3 from both sides and see what you get.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '4 is just one solution. ' + mx('x + 3 < 8') + ' gives ' + mx('x < 5') + ', which covers every number below 5: 4, 2, 0, 4.9, −10 and all the rest.',
      won() { ch.mark(2, 'good'); ch.lock(); show({ p: 5, closed: false, dir: 'L', marks: [{ v: 0 }, { v: 2 }, { v: 4 }] }); },
      solve() { ch.set([2]); }
    };
  }
},

/* 13 */ {
  prompt: 'Solve ' + mx('5x + 2 ≤ −8') + '.',
  why: () => whyBox(stillLine(lineOf(UNIT, { p: -2, closed: true, dir: 'L', w: '30rem' })), [
    mx('5x + 2 − 2 ≤ −8 − 2') + ', so ' + mx('5x ≤ −10') + '. Divide both sides by 5: ' + mx('x ≤ −2') + '.',
    'Check: −2 gives 5 × (−2) + 2 = −8, which is equal, so it is allowed. −3 gives −13, which is less than −8.']),
  build(stage, ctl, ctx) {
    const work = makeWork(stage, [['5x + 2', '≤', '−8']], 'x');
    const ans = makeIneq(ctl, 'x', ctx, (s, n) => work.draw(s, n));
    const q = {
      sign: '≤', n: -2, rhs: -8, ev: v => 5 * v + 2, show: v => '5 × ' + negp(v) + ' + 2',
      special: {
        2: 'Check: 5 × 2 + 2 = 12, not −8. Keep the negative sign: −8 − 2 is 10 below zero.',
        '-10': '−10 is −8 − 2, which gives ' + mx('5x ≤ −10') + '. There are still 5 lots of ' + mx('x') + ', so there is one more step.'
      },
      floats: [[-1.2, 'That looks like −6 ÷ 5. Subtracting 2 from −8 moves further left on the number line, past −8.'], [-1.6, '−1.6 is −8 ÷ 5, which skips a step. Undo the + 2 first, then divide by 5.']],
      eq: '−2 is one solution, but test −3: 5 × (−3) + 2 = −13, and −13 ≤ −8 is true too. Which sign covers every solution?',
      incl: 'Test the boundary: 5 × (−2) + 2 = −8. Is −8 ≤ −8 true? Check whether your sign includes −2.',
      side: 'The boundary is right. Now test a number on your side, like 0: 5 × 0 + 2 = 2. Is 2 ≤ −8? Subtracting 2 and dividing by 5 don’t turn the sign around.'
    };
    return {
      check: () => judgeIneq(ans, q),
      win: () => mx('5x ≤ −10') + ', then ' + mx('x ≤ −2') + '. Subtract 2 from both sides, then divide both sides by 5.',
      won() {
        ans.mark('good'); ans.lock();
        work.rows([['5x + 2', '≤', '−8'], ['5x', '≤', '−10']]); work.draw('≤', '−2', true);
        stage.append(h(stillLine(lineOf(UNIT, { p: -2, closed: true, dir: 'L', w: '27rem' }))));
      },
      solve() { ans.set('≤', -2); }
    };
  }
},

/* 14 */ {
  prompt: 'Three students talk about ' + mx('4x − 3 ≤ 9') + '. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(stillLine(lineOf(UNIT, { p: 3, closed: true, dir: 'L', w: '30rem' })), [
    mx('4x − 3 + 3 ≤ 9 + 3') + ', so ' + mx('4x ≤ 12') + ' and ' + mx('x ≤ 3') + '.',
    '3 gives exactly 9, so it is included: closed circle. Every number to the left of 3 gives less than 9, so they are all solutions.']),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const cl = makeClaims(ctl, [
      { who: 'Mia', say: '“Add 3, then divide by 4: ' + mx('x = 3') + '. So 3 is the only answer.”', agree: false, hint: 'Mia: test another number, like 0. Does it make ' + mx('4x − 3 ≤ 9') + ' true?', why: '0 works too: 4 × 0 − 3 = −3, and −3 ≤ 9. 3 is the boundary, not the only solution.' },
      { who: 'Jai', say: '“' + mx('x ≤ 3') + '. So 3 works, and so does every number below 3, like 0 and −10.”', agree: true, hint: 'Jai: put 3, then 0, in place of ' + mx('x') + ' in ' + mx('4x − 3') + '. Are the results 9 or less?', why: '4 × 3 − 3 = 9 and 4 × 0 − 3 = −3. Both are 9 or less. An inequality has many solutions.' },
      { who: 'Zoe', say: '“On a number line, ' + mx('x ≤ 3') + ' gets an open circle at 3.”', agree: false, hint: 'Zoe: is 3 itself a solution? Think about what that means for the circle.', why: '4 × 3 − 3 = 9, and 9 ≤ 9 is true, so 3 is included. Included means a closed circle.' }
    ], ctx);
    return {
      check: cl.check,
      win: () => 'Jai is right. Solving finds the boundary, 3, and the sign says the rest: ' + mx('x ≤ 3') + ' is a closed circle at 3 and every number to its left.',
      won: cl.won,
      solve: cl.solve
    };
  }
}
];

const SECTIONS = [[0, 'Many answers'], [3, 'Number line'], [6, 'Solve it'], [10, 'Use it'], [13, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'An inequality has a whole set of solutions.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const mini = inner => '<svg viewBox="0 0 64 30" aria-hidden="true"><line class="iq-axis" x1="2" y1="15" x2="62" y2="15"/>' + inner + '</svg>';
  const ray = (x, right) => '<line class="iq-ray" x1="' + x + '" y1="15" x2="' + (right ? 54 : 10) + '" y2="15"/><path class="iq-head" d="M' + (right ? 63 : 1) + ' 15 l' + (right ? -11 : 11) + ' -7 v14 Z"/>';
  const dot = (x, closed) => '<circle class="iq-pt' + (closed ? ' closed' : '') + '" cx="' + x + '" cy="15" r="6.5" style="stroke-width:3"/>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + mini(ray(40, false) + dot(40, false)) + '</span><span>An inequality has many solutions. ' + mx('x < 5') + ' is true for 4, 2, 0, 4.9, −10 and every other number below 5.</span></li>' +
    '<li><span class="art">' + mini(dot(18, false) + dot(46, true)) + '</span><span>Open circle: the boundary is not a solution (&lt; and &gt;). Closed circle: it is (≤ and ≥).</span></li>' +
    '<li><span class="art"><span class="tile var still">x</span><span class="tile op still">≥</span><span class="tile num still">4</span></span><span>Solve it like an equation: do the same to both sides and keep the sign. ' + mx('2x + 1 ≥ 9') + ' gives ' + mx('2x ≥ 8') + ', then ' + mx('x ≥ 4') + '.</span></li>' +
    '<li><span class="art">' + mini(ray(24, true) + dot(24, true)) + '</span><span>Test a number on each side of the boundary, and the boundary itself, to check your answer.</span></li></ul>'));
}
