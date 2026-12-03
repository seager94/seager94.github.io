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
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A stacked fraction. w = true for a fraction made of words.
const fr = (a, b, w) => '<span class="gr-fr' + (w ? ' w' : '') + '"><span>' + a + '</span><span>' + b + '</span></span>';
const RR = fr('rise', 'run', true);
const neg = f => '<span class="gr-nw">−' + f + '</span>';        // a negative fraction: the minus sign stays with it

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
  const row = h('<div class="answer gr-blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
// A fraction typed as two boxes: the rise over the run.
const FBX = '<span class="gr-fbx">{}<i></i>{}</span>';
const makeFrac = (host, label, ctx, names) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, names || ['Rise, the top number', 'Run, the bottom number']);

const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const RUN_TOP = 'You have divided the run by the rise. Gradient is rise over run: the change up or down goes on top.';
// Marks a gradient typed as two boxes against rise / run. Any equivalent fraction is right.
// o: { zero(a): feedback when the bottom box is 0, extra(a, b): feedback for this card's own wrong answers, hint: the fallback }
function gradeFrac(bl, rise, run, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return INT; }
  if (b === 0) { bl.mark('bad', [1]); return (o.zero && o.zero(a)) || 'The bottom number is the run, the distance across. These two points are not one above the other, so the run is not 0.'; }
  if (a * run === b * rise) return true;
  bl.mark('bad');
  const own = o.extra && o.extra(a, b);
  if (own) return own;
  if (rise && a * rise === b * run) return RUN_TOP;
  if (rise && a * rise === -b * run) return 'That has the run on top. Gradient is rise over run: the change up or down goes on top. Then check the sign.';
  if (a * run === -b * rise) return rise * run > 0
    ? 'Reading from left to right, this line goes uphill, so its gradient is positive. Subtract in the same order on the top and on the bottom.'
    : 'Reading from left to right, this line goes downhill, so its gradient cannot be positive. Subtract in the same order on the top and on the bottom.';
  return o.hint;
}

// The Cartesian plane as a picture, in any or all of the four quadrants (the grid from plotting-points, without the plotting).
// o: { x: [min, max], y: [min, max], u: drawing units per step, ystep: label every n, ymul: what one step up is worth,
//      xname, yname: axis names in place of the letters, L, R: side margins, h: CSS height,
//      fixed: [{ p, c: point class, t: label, dx, dy }], alt: text for screen readers }
function makePlane(host, o) {
  const x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
  const ux = o.u || 24, uy = ux, ym = o.ymul || 1, ys = o.ystep || 1;
  const L = o.L || 24, T = 22, R = o.R || 24, B = o.xname ? 36 : 20, W = (x1 - x0) * ux, H = (y1 - y0) * uy;
  const X = v => L + (v - x0) * ux, Y = v => T + (y1 - v) * uy;
  const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);       // where the axes sit
  const fixed = (o.fixed || []).slice();

  let bg = '<rect class="pp-bg" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>';
  for (let i = x0; i <= x1; i++) bg += '<line class="pp-l" x1="' + X(i) + '" y1="' + T + '" x2="' + X(i) + '" y2="' + (T + H) + '"/>';
  for (let j = y0; j <= y1; j++) bg += '<line class="pp-l" x1="' + L + '" y1="' + Y(j) + '" x2="' + (L + W) + '" y2="' + Y(j) + '"/>';
  bg += '<path class="pp-ax" d="M' + (X(x0) - (x0 < 0 ? 8 : 0)) + ' ' + Y(ay) + 'H' + (X(x1) + 8) + 'M' + X(ax) + ' ' + (Y(y0) + (y0 < 0 ? 8 : 0)) + 'V' + (Y(y1) - 8) + '"/>';
  for (let i = x0; i <= x1; i++) if (i !== ax) bg += '<text class="pp-n" x="' + X(i) + '" y="' + (Y(ay) + 14) + '" text-anchor="middle">' + nf(i) + '</text>';
  for (let j = y0; j <= y1; j++) if (j !== ay && j % ys === 0) bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(j) + 4) + '" text-anchor="end">' + nf(j * ym) + '</text>';
  bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';
  if (o.xname) bg += '<text class="gr-nm" x="' + (X(x1) + 8) + '" y="' + (Y(ay) + 31) + '" text-anchor="end">' + o.xname + '</text><text class="gr-nm" x="' + (X(ax) + 8) + '" y="' + (Y(y1) - 9) + '">' + o.yname + '</text>';
  else bg += '<text class="pp-v pp-vx" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">x</text><text class="pp-v pp-vy" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">y</text>';
  const vw = L + W + R, vh = T + H + B;
  const svg = h('<svg class="pp-grid" viewBox="0 0 ' + vw + ' ' + vh + '" style="--pp-ar:' + (vw / vh).toFixed(4) + (o.h ? ';--pp-h:' + o.h : '') + '" role="img">' +
    bg + '<g class="pp-under"></g><g class="pp-pts"></g><g class="pp-over"></g></svg>');
  const layer = $('.pp-pts', svg), underG = $('.pp-under', svg), overG = $('.pp-over', svg);
  const wrap = h('<div class="pp-wrap"></div>');
  wrap.append(svg);
  host.append(wrap);

  // A label beside a point. It flips to the left of points near the right-hand edge.
  const lab = (p, text, cls, dx, dy) => {
    const left = dx != null ? dx < 0 : p[0] > x1 - 1.4;
    return '<text class="pp-lb' + (cls ? ' ' + cls : '') + '" x="' + (X(p[0]) + (dx != null ? dx : left ? -10 : 10)) + '" y="' + (Y(p[1]) + (dy != null ? dy : -9)) + '"' + (left ? ' text-anchor="end"' : '') + '>' + text + '</text>';
  };
  const circle = (p, cls, r) => '<circle class="pp-p' + (cls ? ' ' + cls : '') + '" r="' + r + '" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '"/>';
  function draw() {
    layer.innerHTML = fixed.map(f => circle(f.p, f.c == null ? 'b' : f.c, 6) + (f.t ? lab(f.p, f.t, '', f.dx, f.dy) : '')).join('');
    svg.setAttribute('aria-label', o.alt || ('Coordinate grid with a line' + (fixed.length ? ' through ' + andList(fixed.map(f => fmt([f.p[0], f.p[1] * ym]))) : '')));
  }
  draw();
  return {
    svg, X, Y, fixed, lab, circle, box: { x0, x1, y0, y1 },
    redraw: draw,
    clear() { underG.innerHTML = ''; overG.innerHTML = ''; },
    under(s) { underG.insertAdjacentHTML('beforeend', s); },
    over(s) { overG.insertAdjacentHTML('beforeend', s); }
  };
}
// Drawing helpers for a plane pl.
const seg = (pl, a, b, cls) => '<line class="gr-ln' + (cls ? ' ' + cls : '') + '" x1="' + pl.X(a[0]) + '" y1="' + pl.Y(a[1]) + '" x2="' + pl.X(b[0]) + '" y2="' + pl.Y(b[1]) + '"/>';
// The whole line through A and B, cut off at the edges of the grid.
function fullLine(pl, A, B, cls) {
  const b = pl.box, dx = B[0] - A[0], dy = B[1] - A[1];
  let t0 = -1e9, t1 = 1e9;
  const cut = (p, d, lo, hi) => { if (!d) return; const m = (lo - p) / d, n = (hi - p) / d; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); };
  cut(A[0], dx, b.x0, b.x1); cut(A[1], dy, b.y0, b.y1);
  return seg(pl, [A[0] + t0 * dx, A[1] + t0 * dy], [A[0] + t1 * dx, A[1] + t1 * dy], cls);
}
// The rise-and-run triangle from A to B: across first, then up or down. t: [label for the run, label for the rise].
// above = true puts the run label above its side (for downhill lines, where the triangle sits above the line).
// shift moves the run label sideways (drawing units), clear of the line, when the triangle is narrow.
function tri(pl, A, B, t, above, shift) {
  let s = '<path class="pp-gd" d="M' + pl.X(A[0]) + ' ' + pl.Y(A[1]) + 'H' + pl.X(B[0]) + 'V' + pl.Y(B[1]) + '"/>';
  if (t && t[0]) s += '<text class="pp-st" x="' + (pl.X((A[0] + B[0]) / 2) + (shift || 0)) + '" y="' + (pl.Y(A[1]) + (above ? -7 : 16)) + '" text-anchor="middle">' + t[0] + '</text>';
  if (t && t[1]) s += '<text class="pp-st" x="' + (pl.X(B[0]) + 6) + '" y="' + (pl.Y((A[1] + B[1]) / 2) + 4) + '">' + t[1] + '</text>';
  return s;
}
// n equal steps from A, each 1 across and r up, with the numbers on the steps.
function stairs(pl, A, n, r) {
  let s = '';
  for (let k = 0; k < n; k++) s += tri(pl, [A[0] + k, A[1] + k * r], [A[0] + k + 1, A[1] + (k + 1) * r], ['1', String(r)]);
  return s;
}
// A still picture of a plane. draw(pl) may add to it with pl.under() and pl.over().
function stillPlane(o, draw) {
  const d = document.createElement('div');
  const pl = makePlane(d, o);
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}
// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
// A labelled point for a plane. Labels sit up and to the left on uphill lines, up and to the right on downhill lines.
const UL = { dx: -10, dy: -9 }, UR = { dx: 10, dy: -9 }, RT = { dx: 11, dy: 5 }, LT = { dx: -11, dy: 5 }, DR = { dx: 10, dy: 19 };
const dot = (p, t, pos, c) => Object.assign({ p, t, c: c == null ? 'b' : c }, pos || UL);

// Two ramps drawn to the same scale: A runs 8 m and climbs 2 m, B runs 9 m and climbs 3 m.
function ramps(done) {
  const u = 22, base = 90;
  const one = (name, run, rise, note) => {
    const x = 10, x2 = x + run * u, top = base - rise * u;
    return '<svg class="gr-ramp" viewBox="0 0 268 134" role="img" aria-label="Ramp ' + name + ': ' + rise + ' metres up over ' + run + ' metres along">' +
      '<path class="gr-rf" d="M' + x + ' ' + base + 'H' + x2 + 'V' + top + 'Z"/><path class="gr-rl" d="M' + x + ' ' + base + 'H' + x2 + 'V' + top + '"/>' +
      '<path class="gr-rs" d="M' + x + ' ' + base + 'L' + x2 + ' ' + top + '"/>' +
      '<text class="gr-rn" x="' + x + '" y="16">Ramp ' + name + '</text>' +
      '<text class="gr-rt" x="' + (x + x2) / 2 + '" y="' + (base + 17) + '" text-anchor="middle">' + run + ' m along</text>' +
      '<text class="gr-rt" x="' + (x2 + 6) + '" y="' + ((base + top) / 2 + 5) + '">' + rise + ' m</text>' +
      (done ? '<text class="gr-ro" x="' + (x + x2) / 2 + '" y="' + (base + 37) + '" text-anchor="middle">' + note + '</text>' : '') + '</svg>';
  };
  return '<div class="gr-ramps">' + one('A', 8, 2, '1 m up for every 4 m along') + one('B', 9, 3, '1 m up for every 3 m along') + '</div>';
}

// The two points as a table, with the change in each coordinate underneath.
// o: { ask: true (a row of ? for the changes), ch: true (the changes, worked out) }
function ptsTable(A, B, o) {
  o = o || {};
  const sg = v => (v > 0 ? '+' : '') + nf(v);
  const row = (name, p) => '<tr><th>' + name + '</th><td>' + nf(p[0]) + '</td><td>' + nf(p[1]) + '</td></tr>';
  const ch = o.ch ? '<tr><th>Change</th><td class="ok">' + sg(B[0] - A[0]) + '<small>run</small></td><td class="ok">' + sg(B[1] - A[1]) + '<small>rise</small></td></tr>'
    : o.ask ? '<tr><th>Change</th><td class="ask">?</td><td class="ask">?</td></tr>' : '';
  return '<table class="tov gr-pt"><thead><tr><th></th><th>' + mx('x') + '</th><th>' + mx('y') + '</th></tr></thead><tbody>' + row('First point', A) + row('Second point', B) + ch + '</tbody></table>';
}
// The table on a card: draw(o) redraws it.
function tableStage(stage, A, B, o) {
  const box = h('<div class="gr-box"></div>');
  stage.append(box);
  const draw = q => { box.innerHTML = ptsTable(A, B, q); };
  draw(o);
  return { draw };
}

// A small picture of one kind of line.
const mini = k => '<svg class="gr-mini" viewBox="0 0 60 60" aria-hidden="true"><rect x="1" y="1" width="58" height="58" rx="6" fill="#fff" stroke="#D8DCE3"/><path d="M30 6V54M6 30H54" stroke="#C9CED8" stroke-width="1.5"/>' +
  '<path d="' + { up: 'M10 50L50 10', down: 'M10 10L50 50', flat: 'M8 20H52', vert: 'M42 8V52' }[k] + '" stroke="#2F6FED" stroke-width="3.5" stroke-linecap="round" fill="none"/></svg>';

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
const P1 = { x: [-2, 6], y: [-2, 8] };                          // cards 2 and 3: the line through A, B, C and D
const A1 = [1, 1], B1 = [3, 5], C1 = [0, -1], D1 = [4, 7];
const AB1 = c => [dot(A1, 'A', UL, c), dot(B1, 'B', RT, c)];
const P4 = { x: [-2, 5], y: [-2, 6] }, A4 = [0, 4], B4 = [2, 0];                 // the downhill line
const P5 = { x: [-4, 5], y: [-2, 4], u: 30 }, H1 = [-3, 2], H2 = [1, 2], V1 = [3, -1], V2 = [3, 3];   // horizontal and vertical
const flatT = pl => '<text class="pp-st" x="' + pl.X(-1.5) + '" y="' + (pl.Y(2) + 18) + '" text-anchor="middle">run 4</text><text class="pp-st" x="' + (pl.X(1) + 9) + '" y="' + (pl.Y(2) + 18) + '">rise 0</text>';
const vertT = pl => '<text class="pp-st" x="' + (pl.X(3) + 8) + '" y="' + (pl.Y(1.25) + 4) + '">rise 4</text><text class="pp-st" x="' + (pl.X(3) + 8) + '" y="' + (pl.Y(0.6) + 4) + '">run 0</text>';
const P6 = { x: [-1, 6], y: [-1, 5] }, A6 = [3, 1], B6 = [4, 4];                 // Jai's line
const P7 = { x: [-1, 7], y: [-1, 5] }, A7 = [3, 4], B7 = [5, 0];                 // Zara's line
const A8 = [2, 3], B8 = [6, 11], A10 = [-1, 4], B10 = [3, -4], A11 = [0, 1], B11 = [3, 3];
const A13 = [1, 5], B13 = [4, -1];
const COST = { x: [0, 6], y: [0, 6], u: 26, ymul: 50, xname: 'Hours', yname: 'Cost ($)', L: 40, R: 46 };
const K1 = [0, 1], K2 = [4, 4.2], K3 = [6, 5.8];                                 // (0, 50), (4, 210) and (6, 290) on the cost graph
const costDots = () => [dot(K1, ''), dot(K2, '(4, 210)')];
const G_FULL = '<span class="m">gradient =</span> ' + RR + ' <span class="m">=</span>';
const G_ONLY = '<span class="m">gradient =</span>';

const cards = [

/* 1 */ {
  prompt: 'Two wheelchair ramps. Ramp A climbs 2 m over 8 m along the ground. Ramp B climbs 3 m over 9 m. Which ramp is steeper?',
  sub: 'A ramp that is too steep is hard work in a wheelchair, so builders need a way to measure steepness.',
  why: () => whyBox(ramps(true), 25, [
    'Share each climb over the distance along. Ramp A: 2 m up over 8 m is ' + fr(2, 8) + ' = ' + fr(1, 4) + ' of a metre up for each metre along.',
    'Ramp B: ' + fr(3, 9) + ' = ' + fr(1, 3) + ' of a metre up for each metre along. A third is more than a quarter, so ramp B is steeper.'
  ]),
  build(stage, ctl, ctx) {
    const box = h('<div class="gr-box"></div>');
    stage.append(box);
    box.innerHTML = ramps(false);
    const ch = makeChoices(ctl, ['Ramp A', 'Ramp B', 'They are equally steep'], ctx);
    ch.wrap.classList.add('gr-three');
    const why = [
      'Ramp A is the longer-looking slope, but it only climbs 2 m in its 8 m. How many metres along does each ramp need for 1 m of climb?',
      '',
      'Ramp B is 1 m higher and 1 m longer than ramp A, but adding the same amount to both does not keep the steepness. How many metres along does each ramp need for 1 m of climb?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Ramp B. It climbs 1 m for every 3 m along, and ramp A climbs 1 m for every 4 m along. ' + fr(1, 3) + ' is more than ' + fr(1, 4) + ', so B is steeper.',
      won() { ch.mark(1, 'good'); ch.lock(); box.innerHTML = ramps(true); },
      solve() { ch.set([1]); }
    };
  }
},

/* 2 */ {
  prompt: 'This line passes through A ' + pt(A1) + ' and B ' + pt(B1) + '. Going from A to B, how far up and how far across is it?',
  sub: 'Count the steps along the gridlines, starting at A.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: AB1() }, P1), pl => pl.under(fullLine(pl, A1, B1) + tri(pl, A1, B1, ['2 across', '4 up']))), 13, [
    'Up: A is at height 1 and B is at height 5, so the line goes up ' + mx('5 − 1 = 4') + '.',
    'Across: A is 1 across and B is 3 across, so the line goes across ' + mx('3 − 1 = 2') + '.'
  ]),
  then: {
    prompt: 'The line goes 4 up for every 2 across. At that rate, how far up does it go for every 1 across?',
    why: () => whyBox(stillPlane(Object.assign({ fixed: AB1() }, P1), pl => pl.under(fullLine(pl, A1, B1) + stairs(pl, A1, 2, 2))), 13, [
      'Split the 2 across into two steps of 1. The 4 up splits into two equal climbs: ' + mx('4 ÷ 2 = 2') + '.',
      'So every 1 across goes 2 up. That one number, 2, measures how steep the line is.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const ans = makeAnswer(ctl, 'For every 1 across, the line goes up', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 2) return true;
          ans.mark('bad');
          if (isNaN(v)) return 'Type a whole number, using digits only.';
          if (v === 8) return '8 is 4 × 2. Going 1 across is half as far as going 2 across, so the line climbs less than 4, not more.';
          if (v === 6) return '6 is 4 + 2. The two distances are not added: share the 4 up equally between the 2 steps across.';
          if (v === 4) return '4 up is for the whole 2 across. For just 1 across, the line climbs less than that.';
          if (v === 3) return '3 is 4 − 1. Taking 1 off both distances changes the steepness. Share the 4 up equally between the 2 steps across.';
          return 'Going 1 across is half of going 2 across. So the line climbs half as far as it did from A to B.';
        },
        win: () => '2 up for every 1 across, because ' + mx('4 ÷ 2 = 2') + '. That number measures how steep the line is.',
        won() { ans.mark('good'); ans.lock(); pl.clear(); pl.under(fullLine(pl, A1, B1) + stairs(pl, A1, 2, 2)); },
        solve() { ans.set(2); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(19rem,42vh)', fixed: AB1() }, P1));
    pl.under(fullLine(pl, A1, B1));
    const bl = makeBlanks(ctl, '<span>From A to B the line goes up</span>{}<span>and across</span>{}', ctx, ['How far up', 'How far across']);
    return {
      pl,
      check() {
        const v = bl.vals(), up = v[0], ac = v[1];
        if (up === 4 && ac === 2) return true;
        if (isNaN(up) || isNaN(ac)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
        if (up === 2 && ac === 4) { bl.mark('bad'); return 'You have the right two distances in the wrong boxes. The first box is how far up the line goes.'; }
        if ((up === 5 && ac === 3) || (up === 3 && ac === 5)) { bl.mark('bad'); return 'Those are B’s coordinates, which are measured from the origin. Start at A instead, and count the steps from A to B.'; }
        if (up === 4) { bl.mark('bad', [1]); return 'The distance up is right. For the distance across, count the steps from 1 to 3 on the ' + mx('x') + '-axis.'; }
        if (ac === 2) { bl.mark('bad', [0]); return 'The distance across is right. For the distance up, count the steps from height 1 to height 5.'; }
        bl.mark('bad');
        return 'Start at A. Count the steps across until you are under B, then count the steps up to B.';
      },
      win: () => 'From A to B the line goes 4 up and 2 across.',
      won() { bl.mark('good'); bl.lock(); pl.under(tri(pl, A1, B1, ['2 across', '4 up'])); },
      solve() { bl.set([4, 2]); },
      recap: () => 'From A ' + pt(A1) + ' to B ' + pt(B1) + ' the line goes 4 up and 2 across.'
    };
  }
},

/* 3 */ {
  prompt: 'Same line, two different points: C ' + pt(C1) + ' and D ' + pt(D1) + '. From C to D, write the distance up over the distance across.',
  sub: 'From A to B it was 4 up over 2 across.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: AB1('fx').concat([dot(C1, 'C', { dx: 9, dy: 18 }), dot(D1, 'D')]) }, P1),
    pl => pl.under(fullLine(pl, A1, B1) + tri(pl, A1, B1, ['2', '4']) + tri(pl, C1, D1, ['4 across', '8 up'], false, 12))), 13, [
    'From C to D the line goes across ' + mx('4 − 0 = 4') + '. It goes up from −1 to 7, which is ' + mx('7 − (−1) = 8') + '.',
    fr(8, 4) + ' = 2 and ' + fr(4, 2) + ' = 2. A straight line climbs at the same rate everywhere, so any two points on it give the same number.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(18rem,39vh)', fixed: AB1('fx').concat([dot(C1, 'C', { dx: 9, dy: 18 }), dot(D1, 'D')]) }, P1));
    pl.under(fullLine(pl, A1, B1) + tri(pl, A1, B1, ['2', '4']));
    const bl = makeFrac(ctl, fr('up', 'across', true) + ' <span class="m">=</span>', ctx, ['Distance up, the top number', 'Distance across, the bottom number']);
    return {
      check() {
        return gradeFrac(bl, 8, 4, {
          zero: () => 'The bottom number is the distance across from C to D. Count the steps from 0 to 4 on the ' + mx('x') + '-axis.',
          extra(a, b) {
            if (a * 8 === b * 4 || a * 8 === -b * 4) return 'You have the distance across on top. Write the distance up on top and the distance across on the bottom.';
            if (a * 4 === -b * 8) return 'From C to D the line goes up and to the right. Count both distances as positive numbers.';
            if (a === 7 && b === 4) return '7 and 4 are D’s coordinates, which are measured from the origin. Start at C instead, and count the steps from C to D.';
            if (a === 6) return '6 is 7 − 1. But C is at −1, below the ' + mx('x') + '-axis. Count every step from −1 up to 7, including the step from −1 to 0.';
            if (a === 8) return 'The distance up is right. For the distance across, count the steps from 0 to 4 on the ' + mx('x') + '-axis.';
            if (b === 4) return 'The distance across is right. For the distance up, count every step from −1 up to 7.';
          },
          hint: 'Start at C. Count the steps across until you are under D, then count the steps up to D.'
        });
      },
      win: () => fr(8, 4) + ' = 2, the same as ' + fr(4, 2) + ' = 2. The triangle is twice as big, but the line still goes 2 up for every 1 across.',
      won() { bl.mark('good'); bl.lock(); pl.under(tri(pl, C1, D1, ['4 across', '8 up'], false, 12)); },
      solve() { bl.set([8, 4]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The number you found is the <b>gradient</b> of the line. The distance up is the <b>rise</b>, the distance across is the <b>run</b>, and gradient = ' + RR + '.',
  sub: 'Any two points on a line give the same gradient: ' + fr(4, 2) + ' = ' + fr(8, 4) + ' = 2.',
  show(stage) {
    stage.append(h('<div class="br-pic">' + stillPlane(Object.assign({ fixed: [dot(A1, ''), dot(B1, ''), dot(C1, ''), dot(D1, '')] }, P1),
      pl => pl.under(fullLine(pl, A1, B1) + tri(pl, A1, B1, ['2', '4']) + tri(pl, C1, D1, ['run 4', 'rise 8'], false, 8))) + '</div>'));
  }
},

/* 4 */ {
  prompt: 'This line goes downhill. Find its gradient from ' + pt(A4) + ' to ' + pt(B4) + '.',
  sub: 'Read the line from left to right, the way you read a sentence.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [dot(A4, ''), dot(B4, '')] }, P4), pl => pl.under(fullLine(pl, A4, B4) + tri(pl, A4, B4, ['run 2', 'rise −4'], true))), 13, [
    'Reading from left to right, the run is ' + mx('2 − 0 = 2') + '. The height drops from 4 to 0, so the rise is ' + mx('0 − 4 = −4') + '.',
    'Gradient = ' + fr('−4', 2) + ' = −2. The line goes 2 down for every 1 across.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(17rem,38vh)', fixed: [dot(A4, ''), dot(B4, '')] }, P4));
    pl.under(fullLine(pl, A4, B4));
    const bl = makeFrac(ctl, G_FULL, ctx);
    return {
      check() {
        return gradeFrac(bl, -4, 2, {
          extra(a, b) {
            if (a * 2 === b * 4) return a < 0
              ? 'A negative over a negative makes a positive gradient. Reading from left to right, the run goes to the right, so it is positive. Only one of your numbers should be negative.'
              : 'The steepness is right, but this line goes down as you read it from left to right. Going down 4 is not a rise of 4. What sign should the rise have?';
            if (Math.abs(a) === 4) return 'The size of the rise is right. For the run, count the steps across from 0 to 2. Then check the sign of the rise: the line goes down.';
            if (b === 2) return 'The run is right. For the rise, count how far the line drops from height 4 to height 0. Going down counts as a negative rise.';
          },
          hint: 'From ' + pt(A4) + ' to ' + pt(B4) + ': how far across, and how far down? Going down counts as a negative rise.'
        });
      },
      win: () => 'Gradient = ' + fr('−4', 2) + ' = −2. The line drops 4 while it runs 2, so the rise is −4. A downhill line has a negative gradient.',
      won() { bl.mark('good'); bl.lock(); pl.under(tri(pl, A4, B4, ['run 2', 'rise −4'], true)); },
      solve() { bl.set([-4, 2]); }
    };
  }
},

/* 5 */ {
  prompt: 'This line is horizontal. Find its gradient from ' + pt(H1) + ' to ' + pt(H2) + '.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [dot(H1, '(−3, 2)', UR), dot(H2, '(1, 2)', UR)] }, P5),
    pl => pl.under(fullLine(pl, H1, H2) + flatT(pl))), 16, [
    'The run is ' + mx('1 − (−3) = 4') + '. Both points are at height 2, so the rise is ' + mx('2 − 2 = 0') + '.',
    'Gradient = ' + fr(0, 4) + ' = 0. Zero shared between 4 is still zero: the line does not climb at all.'
  ]),
  then: {
    prompt: 'Now a vertical line, through ' + pt(V1) + ' and ' + pt(V2) + '. Its rise is 4 and its run is 0. What is its gradient?',
    why: () => whyBox(stillPlane(Object.assign({ fixed: [dot(V1, '(3, −1)', DR, 'v'), dot(V2, '(3, 3)', UR, 'v')] }, P5),
      pl => pl.under(fullLine(pl, V1, V2, 'v') + vertT(pl))), 16, [
      'Dividing asks a multiplying question. ' + fr(4, 0) + ' asks: what number times 0 makes 4?',
      'Any number times 0 is 0, never 4. So ' + fr(4, 0) + ' has no answer, and the gradient of a vertical line is undefined.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      pl.fixed.push(dot(V1, '(3, −1)', DR, 'v'), dot(V2, '(3, 3)', UR, 'v'));
      pl.redraw();
      pl.under(fullLine(pl, V1, V2, 'v'));
      const ch = makeChoices(ctl, ['0', '4', 'It has no gradient'], ctx);
      ch.wrap.classList.add('gr-three');
      const why = [
        fr(0, 4) + ' = 0 was the horizontal line, where the rise was 0. Here the 0 is the run, on the bottom: ' + fr(4, 0) + '. Test your answer: does 0 × 0 make 4?',
        '4 is the rise on its own. The gradient is ' + fr(4, 0) + '. Test your answer: does 4 × 0 make 4?',
        ''
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => 'A vertical line has no gradient. ' + fr(4, 0) + ' asks “what number times 0 makes 4?”, and no number does. We say its gradient is <b>undefined</b>.',
        won() {
          ch.mark(2, 'good'); ch.lock();
          pl.under(vertT(pl));
        },
        solve() { ch.set([2]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(15rem,33vh)', fixed: [dot(H1, '(−3, 2)', UR), dot(H2, '(1, 2)', UR)] }, P5));
    pl.under(fullLine(pl, H1, H2));
    const bl = makeFrac(ctl, G_FULL, ctx);
    return {
      pl,
      check() {
        return gradeFrac(bl, 0, 4, {
          zero: a => Math.abs(a) === 4 ? 'The 4 steps across are the run, and the run goes on the bottom. The rise goes on top: how far does the line go up or down between the two points?'
            : 'The run is the distance across, from −3 to 1. It is not 0.',
          extra(a, b) {
            if (a === 2) return '2 is the height of the line, the ' + mx('y') + '-coordinate of both points. The rise is how much the height changes from one point to the other.';
            if (Math.abs(b) === 4) return 'The run is right. For the rise, look at the heights of the two points. How much does the height change?';
          },
          hint: 'The rise is the change in height. Both points are at height 2. How much does the height change between them?'
        });
      },
      win: () => 'Gradient = ' + fr(0, 4) + ' = 0. A horizontal line does not go up or down, so its rise is 0 and its gradient is 0.',
      won() { bl.mark('good'); bl.lock(); pl.under(flatT(pl)); },
      solve() { bl.set([0, 4]); },
      recap: () => 'The horizontal line has rise 0 and run 4, so its gradient is 0.'
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Read every line from left to right. An uphill line has a <b>positive</b> gradient and a downhill line has a <b>negative</b> gradient.',
  sub: 'A horizontal line has a gradient of <b>0</b>. A vertical line has no gradient: it is <b>undefined</b>.',
  show(stage) {
    stage.append(h('<div class="gr-kinds">' + [['up', 'Uphill', 'positive'], ['down', 'Downhill', 'negative'], ['flat', 'Horizontal', '0'], ['vert', 'Vertical', 'undefined']]
      .map(k => '<figure>' + mini(k[0]) + '<figcaption>' + k[1] + '<b>' + k[2] + '</b></figcaption></figure>').join('') + '</div>'));
  }
},

/* 6 */ {
  prompt: 'Jai finds the gradient of this line from ' + pt(A6) + ' to ' + pt(B6) + '. He writes ' + fr(1, 3) + '. What is his mistake?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [dot(A6, '(3, 1)'), dot(B6, '(4, 4)')] }, P6),
    pl => pl.under(fullLine(pl, A6, [6, 2], 'v') + fullLine(pl, A6, B6) + tri(pl, A6, B6, ['run 1', 'rise 3'], false, 14))), 12, [
    'Rise = ' + mx('4 − 1 = 3') + ' and run = ' + mx('4 − 3 = 1') + ', so the gradient is ' + fr(3, 1) + ' = 3. The blue line goes 3 up for every 1 across.',
    'A gradient of ' + fr(1, 3) + ' goes only 1 up for every 3 across, like the purple line. Swapping rise and run gives a different line.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(13.5rem,30vh)', fixed: [dot(A6, '(3, 1)'), dot(B6, '(4, 4)')] }, P6));
    pl.under(fullLine(pl, A6, B6) + tri(pl, A6, B6, ['1', '3'], false, 4));
    const ch = makeChoices(ctl, ['He counted the rise wrongly', 'He divided the run by the rise', 'He left out a negative sign', 'Nothing. The gradient is ' + fr(1, 3)], ctx);
    ch.wrap.classList.add('gr-tight');
    const why = [
      'Count again: from height 1 to height 4 is 3 up, and Jai used a 3. His two numbers are right. What did he do with them?',
      '',
      'Reading from left to right, this line goes uphill, so its gradient is positive. Look at which number Jai put on top.',
      'A gradient of ' + fr(1, 3) + ' climbs only 1 for every 3 across: a gentle slope. This line climbs much faster than that. Which of Jai’s numbers is the rise?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Jai wrote run over rise. The rise goes on top: ' + fr(3, 1) + ' = 3. A quick check: this line climbs faster than it runs, so its gradient must be more than 1.',
      won() { ch.mark(1, 'good'); ch.lock(); pl.clear(); pl.under(fullLine(pl, A6, B6) + tri(pl, A6, B6, ['run 1', 'rise 3'], false, 14)); },
      solve() { ch.set([1]); }
    };
  }
},

/* 7 */ {
  prompt: 'Zara starts at ' + pt(B7) + ' and reads to the left: “Up 4 and across 2, so the gradient is ' + fr(4, 2) + ' = 2.” What is the gradient really?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: [dot(A7, '(3, 4)', LT), dot(B7, '(5, 0)', UR)] }, P7), pl => pl.under(fullLine(pl, A7, B7) + tri(pl, A7, B7, ['run 2', 'rise −4'], true))), 13, [
    'Reading from left to right, from ' + pt(A7) + ' to ' + pt(B7) + ': run = ' + mx('5 − 3 = 2') + ' and rise = ' + mx('0 − 4 = −4') + ', so the gradient is ' + fr('−4', 2) + ' = −2.',
    'Zara’s direction works too, as long as moving left counts as a negative run: ' + fr(4, '−2') + ' = −2. Either way, a downhill line has a negative gradient.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(15rem,33vh)', fixed: [dot(A7, '(3, 4)', LT), dot(B7, '(5, 0)', UR)] }, P7));
    // Zara's route: up from (5, 0), then across to the left.
    const routeZ = (up, ac) => '<path class="pp-gd" d="M' + pl.X(5) + ' ' + pl.Y(0) + 'V' + pl.Y(4) + 'H' + (pl.X(3) + 9) + '"/><path class="gr-arr" d="M' + (pl.X(3) + 8) + ' ' + pl.Y(4) + 'l9 -5v10z"/>' +
      '<text class="pp-st" x="' + (pl.X(5) + 6) + '" y="' + (pl.Y(2) + 4) + '">' + up + '</text><text class="pp-st" x="' + (pl.X(4) + 8) + '" y="' + (pl.Y(4) - 7) + '" text-anchor="middle">' + ac + '</text>';
    pl.under(fullLine(pl, A7, B7) + routeZ('up 4', 'across 2'));
    const bl = makeFrac(ctl, G_ONLY, ctx);
    return {
      check() {
        return gradeFrac(bl, -4, 2, {
          extra(a, b) {
            if (a * 2 === b * 4) return 'That is Zara’s answer. But this line goes downhill when you read it from left to right, so its gradient cannot be positive. Zara’s 2 across went to the left: what sign should that run have?';
          },
          hint: 'Zara’s distances, 4 and 2, are right. Now decide the sign of each one: up is positive, but which way did she go across?'
        });
      },
      win: () => 'The gradient is −2. Zara moved to the left, which is a run of −2: ' + fr(4, '−2') + ' = −2. Reading from left to right gives ' + fr('−4', 2) + ' = −2 as well.',
      won() { bl.mark('good'); bl.lock(); pl.clear(); pl.under(fullLine(pl, A7, B7) + routeZ('rise 4', 'run −2')); },
      solve() { bl.set([-4, 2]); }
    };
  }
},

/* 8 */ {
  prompt: 'No grid this time. A line passes through ' + pt(A8) + ' and ' + pt(B8) + '. What is its gradient?',
  sub: 'The rise is the change in ' + mx('y') + '. The run is the change in ' + mx('x') + '.',
  why: () => whyBox(stillPlane({ x: [0, 7], y: [0, 12], u: 20, ystep: 2, fixed: [dot(A8, '(2, 3)'), dot(B8, '(6, 11)')] }, pl => pl.under(fullLine(pl, A8, B8) + tri(pl, A8, B8, ['run 4', 'rise 8']))), 10.5, [
    'Rise = change in ' + mx('y') + ' = ' + mx('11 − 3 = 8') + '. Run = change in ' + mx('x') + ' = ' + mx('6 − 2 = 4') + '.',
    'Gradient = ' + fr(8, 4) + ' = 2. The subtractions give the two sides of the triangle you would draw on a grid.'
  ]),
  build(stage, ctl, ctx) {
    const tb = tableStage(stage, A8, B8, { ask: true });
    const bl = makeFrac(ctl, G_FULL, ctx);
    return {
      check() {
        return gradeFrac(bl, 8, 4, {
          extra(a, b) {
            if ((a === 11 && b === 6) || (a === 3 && b === 2)) return 'Those are the coordinates of one point. The gradient uses changes: how much does ' + mx('y') + ' change, and how much does ' + mx('x') + ' change, from one point to the other?';
            if (a === 14 && b === 8) return 'You added the coordinates. A change is a difference, so subtract: from 3 to 11, and from 2 to 6.';
            if (a === 8) return 'The rise is right. The run is the change in ' + mx('x') + ', from 2 to 6.';
            if (b === 4) return 'The run is right. The rise is the change in ' + mx('y') + ', from 3 to 11.';
          },
          hint: 'Subtract to find each change: ' + mx('y') + ' goes from 3 to 11, and ' + mx('x') + ' goes from 2 to 6. Then put the rise over the run.'
        });
      },
      win: () => 'Gradient = ' + fr(8, 4) + ' = 2. The rise is ' + mx('11 − 3 = 8') + ' and the run is ' + mx('6 − 2 = 4') + '. The coordinates are enough: you do not need a grid.',
      won() { bl.mark('good'); bl.lock(); tb.draw({ ch: true }); },
      solve() { bl.set([8, 4]); }
    };
  }
},

/* 9 */ {
  prompt: 'Kai uses the same two points, but starts from ' + pt(B8) + '. He works out ' + fr('3 − 11', '2 − 6') + '. What gradient does he get?',
  why: () => whyBox(ptsTable(B8, A8, { ch: true }), 17, [
    mx('3 − 11 = −8') + ' and ' + mx('2 − 6 = −4') + '. A negative divided by a negative is positive: ' + fr('−8', '−4') + ' = 2.',
    'Starting from the other point changes the sign of both the rise and the run, so the gradient stays the same.'
  ]),
  build(stage, ctl, ctx) {
    const tb = tableStage(stage, B8, A8, { ask: true });
    const ch = makeChoices(ctl, ['2', '−2', fr(1, 2), neg(fr(1, 2))], ctx);
    ch.wrap.classList.add('gr-four');
    const why = [
      '',
      'Work out the top and the bottom separately: 3 − 11, then 2 − 6. What sign does each one have? Then divide.',
      'The top is 3 − 11 and the bottom is 2 − 6. Work each one out, then divide the top by the bottom, not the bottom by the top.',
      'Work out 3 − 11 and 2 − 6: both are negative. Divide the top by the bottom, and think about the sign of a negative divided by a negative.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 0) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Still 2: ' + fr('−8', '−4') + ' = 2. Either point can go first, as long as it goes first on the top and on the bottom. Mixing the order, like ' + fr('11 − 3', '2 − 6') + ', gives −2: the wrong sign.',
      won() { ch.mark(0, 'good'); ch.lock(); tb.draw({ ch: true }); },
      solve() { ch.set([0]); }
    };
  }
},

/* 10 */ {
  prompt: 'A line passes through ' + pt(A10) + ' and ' + pt(B10) + '. What is its gradient?',
  why: () => whyBox(stillPlane({ x: [-4, 5], y: [-5, 5], u: 20, fixed: [dot(A10, '(−1, 4)', LT), dot(B10, '(3, −4)', UR)] }, pl => pl.under(fullLine(pl, A10, B10) + tri(pl, A10, B10, ['run 4', ''], true, 12) +
    '<text class="pp-st" x="' + (pl.X(3) + 6) + '" y="' + (pl.Y(-2) + 4) + '">rise −8</text>')), 11, [
    'Rise = ' + mx('−4 − 4 = −8') + '. Run = ' + mx('3 − (−1) = 3 + 1 = 4') + '.',
    'Gradient = ' + fr('−8', 4) + ' = −2. The line goes downhill from left to right, which matches the negative sign.'
  ]),
  build(stage, ctl, ctx) {
    const tb = tableStage(stage, A10, B10, {});
    const bl = makeFrac(ctl, G_ONLY, ctx);
    return {
      check() {
        return gradeFrac(bl, -8, 4, {
          extra(a, b) {
            if (a * 4 === b * 8) return a < 0
              ? 'Both of your changes are negative, which makes the gradient positive. From the first point to the second, ' + mx('x') + ' goes from −1 to 3. Is that change negative?'
              : 'Check the sign. From the first point to the second, ' + mx('y') + ' goes from 4 to −4. Is that change positive or negative?';
            if (a === 0) return '4 and −4 are different numbers, so the rise is not 0. How far is it from 4 down to −4?';
            if (Math.abs(b) === 2) return 'From −1 to 3 is more than 2 steps: you pass 0 on the way. Work out ' + mx('3 − (−1)') + '.';
            if (a === -8) return 'The rise is right. The run is ' + mx('3 − (−1)') + '.';
            if (b === 4) return 'The run is right. The rise is the change in ' + mx('y') + ': ' + mx('−4 − 4') + '.';
          },
          hint: 'The rise is ' + mx('−4 − 4') + ' and the run is ' + mx('3 − (−1)') + '. Work out each one, keeping its sign, then put the rise over the run.'
        });
      },
      win: () => 'Gradient = ' + fr('−8', 4) + ' = −2. The rise is ' + mx('−4 − 4 = −8') + ' and the run is ' + mx('3 − (−1) = 4') + '.',
      won() { bl.mark('good'); bl.lock(); tb.draw({ ch: true }); },
      solve() { bl.set([-8, 4]); }
    };
  }
},

/* 11 */ {
  prompt: 'A line passes through ' + pt(A11) + ' and ' + pt(B11) + '. What is its gradient?',
  sub: 'Leave your answer as a fraction.',
  why: () => whyBox(stillPlane({ x: [-1, 5], y: [-1, 4], fixed: [dot(A11, '(0, 1)'), dot(B11, '(3, 3)')] }, pl => pl.under(fullLine(pl, A11, B11) + tri(pl, A11, B11, ['run 3', 'rise 2']))), 15, [
    'Rise = ' + mx('3 − 1 = 2') + ' and run = ' + mx('3 − 0 = 3') + ', so the gradient is ' + fr(2, 3) + '.',
    fr(2, 3) + ' is less than 1: the line goes up less than it goes across, so it is a gentle slope.'
  ]),
  build(stage, ctl, ctx) {
    const tb = tableStage(stage, A11, B11, {});
    const bl = makeFrac(ctl, G_ONLY, ctx);
    return {
      check() {
        return gradeFrac(bl, 2, 3, {
          extra(a, b) {
            if (a === 3 && b === 3) return 'Those are the coordinates of the second point. The gradient uses changes: how much does ' + mx('y') + ' change, and how much does ' + mx('x') + ' change?';
            if (a === 4 && b === 3) return 'You added the ' + mx('y') + '-coordinates. The rise is a change, so subtract: from 1 to 3.';
            if (a === 2) return 'The rise is right. The run is the change in ' + mx('x') + ', from 0 to 3.';
            if (b === 3) return 'The run is right. The rise is the change in ' + mx('y') + ', from 1 to 3.';
          },
          hint: 'Subtract to find each change: ' + mx('y') + ' goes from 1 to 3, and ' + mx('x') + ' goes from 0 to 3. Then put the rise over the run.'
        });
      },
      win: () => 'Gradient = ' + fr(2, 3) + ': the line goes 2 up for every 3 across. A gradient does not have to be a whole number.',
      won() { bl.mark('good'); bl.lock(); tb.draw({ ch: true }); },
      solve() { bl.set([2, 3]); }
    };
  }
},

/* 12 */ {
  prompt: 'An electrician’s bill depends on the hours worked. The graph of cost against hours passes through ' + pt([0, 50]) + ' and ' + pt([4, 210]) + '. What is its gradient?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: costDots() }, COST), pl => pl.under(seg(pl, K1, K3) + tri(pl, K1, K2, ['run 4 hours', 'rise $160']))), 14, [
    'Rise = ' + mx('210 − 50 = 160') + ' dollars. Run = ' + mx('4 − 0 = 4') + ' hours.',
    'Gradient = ' + fr(160, 4) + ' = 40 dollars per hour. On a graph of real quantities, the gradient is a rate.'
  ]),
  then: {
    prompt: 'The gradient is the same all the way along the line. What is the cost for 6 hours?',
    why: () => whyBox(stillPlane(Object.assign({ fixed: costDots().concat([dot(K3, '(6, 290)', UL, 'ok')]) }, COST), pl => pl.under(seg(pl, K1, K3) + tri(pl, K2, K3, ['2 hours', '$80']))), 14, [
      'From 4 hours to 6 hours the run is 2. At $40 per hour the rise is ' + mx('2 × 40 = 80') + ', so the cost is ' + mx('210 + 80 = 290') + ' dollars.',
      'Starting from 0 hours gives the same: $50, plus 6 hours at $40, is ' + mx('50 + 240 = 290') + ' dollars.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const ans = makeAnswer(ctl, 'Cost for 6 hours: $', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 290) return true;
          ans.mark('bad');
          if (isNaN(v)) return 'Type a whole number, using digits only.';
          if (v === 240) return '$240 is 6 hours at $40 an hour. But the graph starts at $50 when the hours are 0. What happens to that $50?';
          if (v === 250) return '$250 is one more hour after ' + pt([4, 210]) + '. From 4 hours to 6 hours is 2 more hours.';
          if (v === 300) return '$300 is 6 × $50. The $50 is the cost at 0 hours, and it is paid once. The cost of each hour is the gradient.';
          if (v === 315) return 'You scaled $210 up from 4 hours to 6 hours. That only works when a graph starts at ' + pt([0, 0]) + '. This one starts at $50.';
          if (v === 370) return '$370 adds another $160, which is 4 more hours. From 4 hours to 6 hours is only 2 more hours.';
          return 'Start from ' + pt([4, 210]) + '. Each extra hour adds $40. How many extra hours is it from 4 hours to 6 hours?';
        },
        win: () => '$290. Two more hours add ' + mx('2 × 40 = 80') + ' dollars, and ' + mx('210 + 80 = 290') + '. Starting from 0 hours agrees: ' + mx('50 + 6 × 40 = 290') + '.',
        won() { ans.mark('good'); ans.lock(); pl.fixed.push(dot(K3, '(6, 290)', UL, 'ok')); pl.redraw(); pl.under(tri(pl, K2, K3, ['2 hours', '$80'])); },
        solve() { ans.set(290); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ h: 'min(16rem,36vh)', fixed: costDots(), alt: 'Graph of cost in dollars against hours: a straight line through (0, 50) and (4, 210)' }, COST));
    pl.under(seg(pl, K1, K3));
    const ans = makeAnswer(ctl, '<span class="m">gradient =</span>', ctx);
    return {
      pl,
      check() {
        const v = ans.value();
        if (v === 40) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 160) return '160 is the rise: 210 − 50. Now divide it by the run, the change in hours.';
        if (v === 4) return '4 is the run, the change in hours. The gradient is the rise over the run.';
        if (v === 52 || v === 53) return 'You divided 210 by 4. The rise is the change in cost, from $50 to $210, not the whole $210.';
        if (v === 65) return 'You added the two costs. The rise is a change, so subtract: from 50 to 210.';
        if (v === 210) return '210 is the cost at 4 hours. The rise is how much the cost changes between 0 hours and 4 hours. Then divide by the run.';
        if (v === 50) return '50 is the cost at 0 hours, where the graph starts. The gradient is how fast the cost climbs after that.';
        return 'The rise is 210 − 50, in dollars. The run is 4 − 0, in hours. Divide the rise by the run.';
      },
      win: () => 'Gradient = ' + fr(160, 4) + ' = 40. The cost goes up $40 for every extra hour: the gradient is the electrician’s hourly rate.',
      won() { ans.mark('good'); ans.lock(); pl.under(tri(pl, K1, K2, ['run 4 hours', 'rise $160'])); },
      solve() { ans.set(40); },
      recap: () => 'The gradient is ' + fr(160, 4) + ' = 40: the cost goes up $40 for each hour.'
    };
  }
},

/* 13 */ {
  prompt: 'Three students find the gradient of the line through ' + pt(A13) + ' and ' + pt(B13) + '. Agree or disagree with each one.',
  why: () => whyBox(stillPlane({ x: [-2, 6], y: [-2, 6], fixed: [dot(A13, '(1, 5)', LT), dot(B13, '(4, −1)', DR)] }, pl => pl.under(fullLine(pl, A13, B13) + tri(pl, A13, B13, ['run 3', 'rise −6'], true))), 12, [
    'Gradient is rise over run, in that order: ' + fr('−6', 3) + ' = −2. Leo’s ' + fr(3, '−6') + ' is run over rise.',
    'Reading from right to left, as Priya does, only works if moving left counts as a negative run: ' + fr(6, '−3') + ' = −2. Every correct method gives the same gradient.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Leo', 'Priya', 'Tom'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“The line goes 3 across and 6 down, so the gradient is ' + fr(3, '−6') + ' = ' + neg(fr(1, 2)) + '.”', agree: false,
        hint: 'Which change goes on top: the change across, or the change up and down?', why: 'That is run over rise. Gradient is rise over run: ' + fr('−6', 3) + '.' },
      { who: who[1], say: '“From ' + pt(B13) + ' back to ' + pt(A13) + ' it goes up 6 and across 3, so the gradient is ' + fr(6, 3) + ' = 2.”', agree: false,
        hint: 'Priya reads from right to left. Which way does her 3 across go?', why: 'Going left is a run of −3, so the gradient is ' + fr(6, '−3') + ' = −2. A downhill line has a negative gradient.' },
      { who: who[2], say: '“Rise = ' + mx('−1 − 5 = −6') + ' and run = ' + mx('4 − 1 = 3') + ', so the gradient is ' + fr('−6', 3) + ' = −2.”', agree: true,
        hint: 'Check Tom’s subtractions. Does he start from the same point both times?', why: 'Rise over run, with both changes taken in the same order.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Tom has it: gradient = ' + RR + ', with both changes measured in the same direction. The line falls 6 over a run of 3, so its gradient is −2.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'How steep?'], [4, 'Downhill, flat and vertical'], [7, 'Spot the mistake'], [9, 'From coordinates'], [13, 'A cost graph'], [14, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Gradient measures how steep a line is.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const two = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 36H26V0M14 24H20V12" fill="none" stroke="#2B2D2F" stroke-width="1.6"/><path d="M7 38L27 -2" stroke="#2F6FED" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art"><span class="m">' + RR + '</span></span><span>Gradient = rise ÷ run. The change up or down goes on top, and the change across goes on the bottom.</span></li>' +
    '<li><span class="art">' + two + '</span><span>Any two points on a line give the same gradient: ' + fr(4, 2) + ' = ' + fr(8, 4) + ' = 2.</span></li>' +
    '<li><span class="art">' + mini('down') + '</span><span>Read from left to right. Uphill is positive, downhill is negative, horizontal is 0 and vertical is undefined.</span></li>' +
    '<li><span class="art"><span class="m">$40/h</span></span><span>On a graph of real quantities, the gradient is a rate, like $40 for each hour.</span></li></ul>'));
}
