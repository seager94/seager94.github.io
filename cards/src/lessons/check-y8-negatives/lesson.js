/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NEG = '−', NB = '\u00a0';
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
// A decimal in a line of text, with a true minus sign, kept on one line with whatever follows it (a unit, a full stop).
const dn = v => (v < 0 ? NEG : '') + Math.abs(v);
const t = (v, after) => '<span class="cy-nw">' + dn(v) + (after || '') + '</span>';
const deg = (v, after) => t(v, NB + '°C' + (after || ''));
// Money: whole dollars as $30, anything else with two decimal places, the sign in front of the dollar sign.
const cash = v => (v < 0 ? NEG : '') + '$' + (Number.isInteger(v) ? Math.abs(v) : Math.abs(v).toFixed(2));
// The number n over d, split for writing: a sign, a whole part (or none) and a fraction part (or none).
// It is a mixed numeral unless imp is set, which keeps it as one fraction.
function split(n, d, imp) {
  const s = n < 0, a = Math.abs(n);
  if (a % d === 0) return { s, w: a / d, r: 0 };
  if (imp || a < d) return { s, w: null, r: a };
  return { s, w: Math.floor(a / d), r: a % d };
}
const sayNum = (n, d, imp) => { const p = split(n, d, imp); return (p.s ? 'negative ' : '') + (p.r ? (p.w != null ? p.w + ' and ' : '') + p.r + ' over ' + d : p.w); };
// The number n over d in a line of text: −1 and a stacked half, for example.
// after: punctuation that must stay on the same line as the number.
function nm(n, d, after, imp) {
  const p = split(n, d, imp), lead = (p.s ? NEG : '') + (p.w != null ? p.w : '');
  return '<span class="cy-nw"><span class="cy-nw" role="img" aria-label="' + sayNum(n, d, imp) + '">' + (lead ? '<span class="cy-ld">' + lead + '</span>' : '') +
    (p.r ? '<span class="cy-fr"><span>' + p.r + '</span><span>' + d + '</span></span>' : '') + '</span>' + (after || '') + '</span>';
}
const F = (n, d, after) => nm(n, d, after, true);   // one fraction: −5 over 4
// A calculation in a line of text, kept on one line. Each piece is a decimal (−0.6), a fraction ([−1, 2]), a number already
// written out ('−12.50'), one of + − × ÷ =, a bracket '(' or ')', { b: x } (x in brackets whatever its sign),
// { p: [base, index] } (a power) or { u: [pieces] } (a step with a line under it: the part being worked out).
// A negative number straight after + − × ÷ is put in brackets.
const OPS = ['+', NEG, '×', '÷', '='];
const piece = x => Array.isArray(x) ? F(x[0], x[1]) : typeof x === 'string' ? x : dn(x);
const isNeg = x => Array.isArray(x) ? x[0] < 0 : typeof x === 'string' ? x[0] === NEG : x < 0;
const Eb = tk => tk.map((x, i) => {
  if (OPS.includes(x)) return NB + x + NB;
  if (x === '(' || x === ')') return x;
  if (x.u) return '<span class="cy-do">' + Eb(x.u) + '</span>';
  if (x.p) return (x.p[0] < 0 ? '(' + dn(x.p[0]) + ')' : dn(x.p[0])) + '<sup>' + x.p[1] + '</sup>';
  if (x.b != null) return '(' + piece(x.b) + ')';
  return i && isNeg(x) && OPS.includes(tk[i - 1]) && tk[i - 1] !== '=' ? '(' + piece(x) + ')' : piece(x);
}).join('');
const E = (...tk) => '<span class="m">' + Eb(tk) + '</span>';
const B = x => ({ b: x }), U = (...tk) => ({ u: tk });

/* ---------- components ---------- */
// Integer boxes inside a line of text: each {} in html becomes a box. A hyphen or a true minus sign makes a negative.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer cy-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="5">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(x => x.classList.remove('bad', 'good')); ctx.touch(inps.every(x => x.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]\s*/, '-').replace(/^\+/, ''); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(x => num(x.value)),
    mark: (c, only) => inps.forEach((x, i) => { if (!only || only.includes(i)) x.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = dn(v); }); },
    lock: () => inps.forEach(x => { x.disabled = true; })
  };
}
const INT = 'Type an integer, using digits. Put a − (or a hyphen) in front of a negative number.';
// The controller for a card with one typed integer. fb(v) gives the feedback for a wrong number; won() runs when it is right.
const intCtl = (bl, want, fb, win, won, more) => Object.assign({
  check() { const [v] = bl.vals(); if (v === want) return true; bl.mark('bad'); return isNaN(v) ? INT : fb(v); },
  win,
  won() { bl.mark('good'); bl.lock(); if (won) won(); },
  solve() { bl.set([want]); }
}, more);

// A signed fraction typed as two boxes. The sign goes in the numerator box; the denominator stays positive.
const FBX = '<span class="cy-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number. Put the negative sign here if the fraction is negative', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, label + FBX, ctx, NAMES);
const FRINT = 'Type a whole number in each box, using digits. If the fraction is negative, put a − (or a hyphen) in front of the numerator.';
// Marks a signed fraction. want: [numerator, denominator], with the sign on the numerator.
// o: { any: accept any equivalent fraction, own(is, a, b): this card's feedback, where is(p, q) is true when the typed
//      fraction equals p over q, equal: feedback for an equal fraction in the wrong form, hint: the fallback }
function gradeFrac(bl, want, o) {
  const [a, b] = bl.vals();
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return FRINT; }
  if (b === 0) { bl.mark('bad', [1]); return 'The denominator counts the equal parts in one whole. It cannot be 0.'; }
  if (b < 0) { bl.mark('bad', [1]); return 'Keep the denominator positive. If the fraction is negative, put the − sign in front of the numerator.'; }
  const is = (p, q) => a * q === b * p;
  if (a === want[0] && b === want[1]) return true;
  if (o.any && is(want[0], want[1])) return true;                       // any equivalent fraction
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  if (is(want[0], want[1]) && o.equal) return o.equal;
  return (o.own && o.own(is, a, b)) || o.hint;
}
const fracCtl = (bl, want, o, win, won, more) => Object.assign({
  check: () => gradeFrac(bl, want, o),
  win,
  won() { bl.mark('good'); bl.lock(); if (won) won(); },
  solve() { bl.set(want); }
}, more);

// A typed number that may be negative (a hyphen or a true minus sign). It is read as a number, so −2.5, −2.50 and
// −1,000 with or without its comma are all read the same way. A + in front of a positive number is allowed.
// o: { pre, post: a symbol shown before or after the box (a typed copy of it is ignored), max: the most characters }
function makeDecimal(host, label, ctx, o) {
  o = o || {};
  const row = h('<div class="answer cy-dec"><label for="ans">' + label + '</label><span class="cy-dbox">' + (o.pre ? '<span class="m">' + o.pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="' + (o.max || 10) + '">' + (o.post ? '<span class="m">' + o.post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const value = () => {
    let v = inp.value.replace(/\s+/g, ''), neg = false;
    const strip = () => { if (!neg && /^[-−–]/.test(v)) { neg = true; v = v.slice(1); } else if (!neg && v[0] === '+') v = v.slice(1); };
    strip();
    if (o.pre && v.startsWith(o.pre)) { v = v.slice(o.pre.length); strip(); }
    if (o.post && v.toLowerCase().endsWith(o.post.toLowerCase())) v = v.slice(0, -o.post.length);
    if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(v)) v = v.replace(/,/g, '');
    if (!/^(\d+(\.\d+)?|\.\d+)$/.test(v)) return NaN;
    return (neg ? -1 : 1) * parseFloat(v);
  };
  return {
    value,
    mark: c => inp.classList.add(c),
    set: s => { inp.value = s; },
    lock: () => { inp.disabled = true; }
  };
}
const DEC = 'Type a number using digits, like 2.5. Put a − (or a hyphen) in front of a negative number.';
const near = (v, x) => Math.abs(v - x) < 1e-9;
// The controller for a card with one typed decimal. fb(is, v) gives the feedback for a wrong number, where is(x) is true
// when the typed number is x; show is what Show me types; won() runs when the answer is right.
const decCtl = (ans, want, show, fb, win, won, more) => Object.assign({
  check() { const v = ans.value(); if (near(v, want)) return true; ans.mark('bad'); return isNaN(v) ? DEC : fb(x => near(v, x), v); },
  win,
  won() { ans.mark('good'); ans.lock(); if (won) won(); },
  solve() { ans.set(show); }
}, more);

// The number n over d inside a drawing, centred on x with its fraction bar at y.
function svgVal(x, y, n, d, cls) {
  const p = split(n, d), lead = (p.s ? NEG : '') + (p.w != null ? p.w : '');
  const g = '<g class="cy-sf' + (cls ? ' ' + cls : '') + '">';
  if (!p.r) return g + '<text x="' + x.toFixed(1) + '" y="' + (y + 6) + '" text-anchor="middle">' + lead + '</text></g>';
  const fw = Math.max(String(p.r).length, String(d).length) * 4.6 + 4, lw = lead.length * 9.5, gap = lead ? 3 : 0;
  const x0 = x - (lw + gap + 2 * fw) / 2, fx = x0 + lw + gap + fw;
  return g + (lead ? '<text x="' + (x0 + lw).toFixed(1) + '" y="' + (y + 6) + '" text-anchor="end">' + lead + '</text>' : '') +
    '<text x="' + fx.toFixed(1) + '" y="' + (y - 4) + '" text-anchor="middle">' + p.r + '</text>' +
    '<line x1="' + (fx - fw).toFixed(1) + '" y1="' + y + '" x2="' + (fx + fw).toFixed(1) + '" y2="' + y + '"/>' +
    '<text x="' + fx.toFixed(1) + '" y="' + (y + 15) + '" text-anchor="middle">' + d + '</text></g>';
}

// Jumps along a number line whose steps are smaller than 1. It is makeHop from adding-integers with every position
// counted in units of 1/den, so that halves, quarters, tenths and cents are all whole numbers of units:
// on a line in quarters (den: 4) the number −1/2 is −2 and a jump of 3/4 is 3.
// A jump to the right adds a positive number; a jump to the left adds a negative number.
// o: { lo, hi: the whole numbers at the two ends, den: units in 1,
//      step: units between marks (default 1), lab: units between the labels under the line (default den: each whole number),
//      as: 'dec' or 'money' to write numbers as decimals or dollars (default: fractions in simplest form and mixed numerals),
//      start: a yellow point where the sum starts, pts: [{ k }] other fixed points,
//      jumps: [{ from, to, lab, lvl }]: fixed arrows, each carrying the number it adds (lab: '' for none; lvl: 1 lifts
//             an arrow over another one on the same stretch),
//      tap: true (the student taps the mark where a jump ends), at: where that jump starts (default: start),
//      sel: the chosen mark, cls: 'good' or 'bad', showLen: write the number on the student's own arrow }
// The start, the ends of the jumps that carry a number and the chosen mark are always labelled under the line.
const HX0 = 30, HX1 = 450;
function hopSvg(o, live) {
  const frac = !o.as, step = o.step || 1, every = o.lab || o.den, A = o.lo * o.den, B = o.hi * o.den, N = (B - A) / step;
  const at = o.at != null ? o.at : o.start, forced = new Set(), regular = [];
  const arcs = (o.jumps || []).slice();
  if (o.sel != null && at != null && o.sel !== at) arcs.push({ from: at, to: o.sel, me: true, lab: o.showLen ? null : '' });
  const HY = frac ? (arcs.some(j => j.lvl) ? 112 : 90) : 86;
  const X = k => HX0 + (k - A) / (B - A) * (HX1 - HX0), w = (HX1 - HX0) / N;
  // a position or a length as it is written in this picture
  const txt = k => { const v = k / o.den; return o.as === 'money' ? cash(v) : dn(+v.toFixed(3)); };
  const red = k => { const g = gcd(k, o.den) || 1; return [k / g, o.den / g]; };
  const say = k => frac ? sayNum(...red(k)) : (k < 0 ? 'negative ' : '') + txt(Math.abs(k));
  const half = k => {
    if (!frac) return txt(k).length * 4.6 + 3;
    const [n, d] = red(k), p = split(n, d), lead = (p.s ? NEG : '') + (p.w != null ? p.w : '');
    return p.r ? (lead.length * 9.5 + (lead ? 3 : 0) + 2 * (Math.max(String(p.r).length, String(d).length) * 4.6 + 4)) / 2 : lead.length * 4.75;
  };
  let s = '<line class="cy-ax" x1="' + (HX0 - 18) + '" y1="' + HY + '" x2="' + (HX1 + 18) + '" y2="' + HY + '"/>' +
    '<path class="cy-ar" d="M' + (HX0 - 11) + ' ' + (HY - 6) + 'L' + (HX0 - 18) + ' ' + HY + 'L' + (HX0 - 11) + ' ' + (HY + 6) + '"/>' +
    '<path class="cy-ar" d="M' + (HX1 + 11) + ' ' + (HY - 6) + 'L' + (HX1 + 18) + ' ' + HY + 'L' + (HX1 + 11) + ' ' + (HY + 6) + '"/>';
  if (o.start != null) forced.add(o.start);
  (o.pts || []).forEach(p => forced.add(p.k));
  arcs.forEach(j => { if (j.lab !== '') { forced.add(j.from); forced.add(j.to); } });   // a row of equal jumps labels only its first one
  if (o.sel != null) forced.add(o.sel);
  for (let i = 0; i <= N; i++) {
    const k = A + i * step, x = X(k), xs = x.toFixed(1), big = k % every === 0, on = o.sel === k, tk = big ? 10 : 6;
    if (big) regular.push(k);
    s += '<g class="cy-mk' + (on ? ' on' + (o.cls ? ' ' + o.cls : '') : '') + '"' +
      (live ? ' data-k="' + k + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Mark ' + (i + 1) + ' of ' + (N + 1) + ', counting from the left end"' : '') + '>' +
      (live ? '<rect class="cy-mhit" x="' + (x - w / 2).toFixed(1) + '" y="' + (HY - 30) + '" width="' + w.toFixed(1) + '" height="80"/>' : '') +
      '<line class="cy-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (HY - tk) + '" x2="' + xs + '" y2="' + (HY + tk) + '"/>' +
      '<path class="cy-pin" d="M' + xs + ' ' + (HY + 9) + 'l9 15h-18z"/></g>';
  }
  // A label the picture needs takes the place of a regular label that would touch it. Zero always keeps its label.
  const under = new Set(forced);
  regular.forEach(r => { if (r === 0 || ![...forced].some(f => f !== r && Math.abs(X(f) - X(r)) < half(f) + half(r) + 14)) under.add(r); });
  const sm = N > 12 ? ' sm' : '';
  under.forEach(k => {
    s += frac ? svgVal(X(k), HY + 42, ...red(k)) : '<text class="cy-lb' + sm + '" x="' + X(k).toFixed(1) + '" y="' + (HY + 48) + '" text-anchor="middle">' + txt(k) + '</text>';
  });
  let labs = '';
  arcs.forEach(j => {
    const x1 = X(j.from), x2 = X(j.to), xm = (x1 + x2) / 2, ht = Math.min(26, 12 + Math.abs(x2 - x1) * 0.1) + (j.lvl ? 32 : 0), y0 = HY - 6;
    const dx = x2 - xm, dy = 2 * ht, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, bx = x2 - ux * 11, by = y0 - uy * 11;
    const c = j.me ? ' me' : '';
    s += '<path class="cy-arc' + c + '" d="M' + x1.toFixed(1) + ' ' + y0 + 'Q' + xm.toFixed(1) + ' ' + (y0 - 2 * ht).toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + '"/>' +
      '<path class="cy-hd' + c + '" d="M' + x2.toFixed(1) + ' ' + y0 + 'L' + (bx - uy * 5).toFixed(1) + ' ' + (by + ux * 5).toFixed(1) + 'L' + (bx + uy * 5).toFixed(1) + ' ' + (by - ux * 5).toFixed(1) + 'Z"/>';
    if (j.lab === '') return;
    if (j.lab != null) labs += '<text class="cy-jl" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + j.lab + '</text>';
    else if (frac) labs += svgVal(xm, y0 - ht - 21, ...red(j.to - j.from), 'j');
    else labs += '<text class="cy-jl" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + txt(j.to - j.from) + '</text>';
  });
  s += labs;                                        // after every arrow, so that no arrow is drawn over a number
  if (o.start != null) s += '<circle class="cy-fx" cx="' + X(o.start).toFixed(1) + '" cy="' + HY + '" r="7"/>';
  (o.pts || []).forEach(p => { s += '<circle class="cy-fx" cx="' + X(p.k).toFixed(1) + '" cy="' + HY + '" r="7"/>'; });
  const told = arcs.map(j => 'a jump from ' + say(j.from) + ' to ' + say(j.to)).concat((o.pts || []).map(p => 'a point at ' + say(p.k)));
  return '<svg class="cy-svg" viewBox="0 0 480 ' + (HY + (frac ? 66 : 58)) + '" role="' + (live ? 'group' : 'img') + '" aria-label="Number line from ' + say(A) + ' to ' + say(B) +
    (o.start != null ? ', with a point at ' + say(o.start) : '') + (told.length ? ', and ' + andList(told) : '') + '">' + s + '</svg>';
}
// A still picture, for Why? panels and bridges.
const hopPic = o => '<div class="cy-box">' + hopSvg(o, false) + '</div>';
// The number line on a card. With tap: true the student taps the mark where the jump ends
// (or tabs to a mark and presses Enter; the left and right arrow keys then move the end of the jump one mark at a time).
function makeHop(host, o, ctx) {
  o = Object.assign({ sel: null, cls: '' }, o);
  const box = h('<div class="cy-box"></div>');
  let locked = !o.tap;
  function draw(focus) {
    box.innerHTML = hopSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.cy-mk[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function pick(k, key) {
    if (locked) return;
    o.sel = k; o.cls = '';
    draw(key ? k : null);
    ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.cy-mk[data-k]'); if (el) pick(+el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.cy-mk[data-k]');
    if (!el) return;
    const step = o.step || 1, dir = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    if (dir) { e.preventDefault(); pick(Math.max(o.lo * o.den, Math.min(o.hi * o.den, +el.dataset.k + dir)), true); return; }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); e.stopPropagation(); pick(+el.dataset.k, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel,
    set(k) { o.sel = k; o.cls = ''; draw(); },
    mark(c) { o.cls = c; draw(); },
    lock() { locked = true; o.showLen = true; draw(); },
    update(more) { Object.assign(o, more); draw(); }
  };
}
// Sign first, then size: a still table with one row for each step. rows: [[label, html], ...]
const stepPic = rows => '<table class="cy-st">' + rows.map(r => '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td></tr>').join('') + '</table>';
// Lines of working, one under another. The step worked out next has a line under it (U(...) inside E).
const workPic = lines => '<div class="cy-wk">' + lines.map(l => '<div>' + l + '</div>').join('') + '</div>';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="cy-wy"><div class="cy-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cy-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// A vertical number line: a thermometer scale, a depth scale or a price scale. Up is warmer, higher or dearer.
// It comes from negatives-in-context. Numbers are written to the left of the line
// and each change is an arrow to the right of it, with the number it adds written beside the arrow.
// o: { lo, hi: the numbers at the bottom and the top, step: the gap between marks, lab: the gap between numbered marks,
//      unit: written above the numbers ('°C', 'm'), as: 'money' to write the numbers as dollars,
//      zero: a name for the zero mark ('surface', 'sea level'), drawn as a dashed line across the picture,
//      pts: [numbers] yellow points for known values, mark: [numbers] other values to write beside the line,
//      jumps: [{ from, to, lab, col, me }]: arrows (col 1 or 2 moves an arrow further right; me: true makes it blue,
//             for the number the student has just found; lab: '' for no number) }
const VW = 300, VX = 108, VY0 = 30, VY1 = 202;
function scaleSvg(o) {
  const N = Math.round((o.hi - o.lo) / o.step), Y = v => VY0 + (o.hi - v) / (o.hi - o.lo) * (VY1 - VY0);
  const txt = v => o.as === 'money' ? cash(+v.toFixed(2)) : dn(+v.toFixed(2));
  const say = v => (v < 0 ? 'negative ' : '') + txt(Math.abs(v));
  const jumps = o.jumps || [], pts = o.pts || [];
  const forced = [...new Set(pts.concat(o.mark || []).map(v => +v.toFixed(2)))];
  let s = '';
  if (o.zero) s += '<line class="cy-zl" x1="' + (VX + 9) + '" y1="' + Y(0).toFixed(1) + '" x2="' + (VW - 4) + '" y2="' + Y(0).toFixed(1) + '"/>' +
    '<text class="cy-zt" x="' + (VW - 4) + '" y="' + (Y(0) - 5).toFixed(1) + '" text-anchor="end">' + o.zero + '</text>';
  s += '<line class="cy-ax" x1="' + VX + '" y1="' + (VY0 - 16) + '" x2="' + VX + '" y2="' + (VY1 + 16) + '"/>' +
    '<path class="cy-ar" d="M' + (VX - 6) + ' ' + (VY0 - 9) + 'L' + VX + ' ' + (VY0 - 16) + 'L' + (VX + 6) + ' ' + (VY0 - 9) + '"/>' +
    '<path class="cy-ar" d="M' + (VX - 6) + ' ' + (VY1 + 9) + 'L' + VX + ' ' + (VY1 + 16) + 'L' + (VX + 6) + ' ' + (VY1 + 9) + '"/>';
  if (o.unit) s += '<text class="cy-un" x="' + (VX - 16) + '" y="' + (VY0 - 14) + '" text-anchor="end">' + o.unit + '</text>';
  const regular = [];
  for (let i = 0; i <= N; i++) {
    const v = +(o.lo + i * o.step).toFixed(4), q = v / o.lab, big = Math.abs(q - Math.round(q)) < 1e-6, tk = big ? 9 : 5, y = Y(v).toFixed(1);
    if (big) regular.push(v);
    s += '<line class="cy-tk' + (big ? '' : ' s') + '" x1="' + (VX - tk) + '" y1="' + y + '" x2="' + (VX + tk) + '" y2="' + y + '"/>';
  }
  // A number the picture needs takes the place of a regular number that would touch it. Zero always keeps its number.
  const shown = forced.slice();
  regular.forEach(r => { if (!forced.includes(r) && (r === 0 || !forced.some(f => Math.abs(Y(f) - Y(r)) < 18))) shown.push(r); });
  shown.forEach(v => { s += '<text class="cy-lb' + (forced.includes(v) ? ' k' : '') + '" x="' + (VX - 16) + '" y="' + (Y(v) + 5.5).toFixed(1) + '" text-anchor="end">' + txt(v) + '</text>'; });
  let labs = '';
  jumps.forEach(j => {
    const x = VX + 34 + (j.col || 0) * 46, y1 = Y(j.from), y2 = Y(j.to), d = y2 > y1 ? 1 : -1, c = j.me ? ' me' : '';
    s += '<line class="cy-arc' + c + '" x1="' + x + '" y1="' + (y1 + d * 2).toFixed(1) + '" x2="' + x + '" y2="' + (y2 - d * 8).toFixed(1) + '"/>' +
      '<path class="cy-hd' + c + '" d="M' + x + ' ' + y2.toFixed(1) + 'L' + (x - 5.5) + ' ' + (y2 - d * 10).toFixed(1) + 'L' + (x + 5.5) + ' ' + (y2 - d * 10).toFixed(1) + 'Z"/>';
    if (j.lab === '') return;
    labs += '<text class="cy-jl" x="' + (x + 9) + '" y="' + ((y1 + y2) / 2 + 5.5).toFixed(1) + '">' + (j.lab != null ? j.lab : txt(j.to - j.from)) + '</text>';
  });
  s += labs;                                        // after every arrow, so that no arrow is drawn over a number
  pts.forEach(v => { s += '<circle class="cy-fx" cx="' + VX + '" cy="' + Y(v).toFixed(1) + '" r="6.5"/>'; });
  const told = pts.map(v => 'a point at ' + say(v)).concat(jumps.map(j => 'an arrow from ' + say(j.from) + ' to ' + say(j.to)));
  return '<svg class="cy-svg" viewBox="0 0 ' + VW + ' ' + (VY1 + 20) + '" role="img" aria-label="Vertical number line from ' + say(o.lo) + ' at the bottom to ' + say(o.hi) + ' at the top' +
    (told.length ? ', with ' + andList(told) : '') + '">' + s + '</svg>';
}
// A still picture, for Why? panels and bridges.
const scalePic = o => '<div class="cy-box">' + scaleSvg(o) + '</div>';
// The scale on a card. update() redraws it with more on it once the card is answered.
function makeScale(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="cy-box"></div>');
  const draw = () => { box.innerHTML = scaleSvg(o); };
  draw();
  host.append(box);
  return { update(more) { Object.assign(o, more); draw(); } };
}
// n equal changes of d, one after another from a start: only the first arrow carries its number.
const chain = (from, d, n, more) => Array.from({ length: n }, (_, i) => Object.assign({ from: from + i * d, to: from + (i + 1) * d, lab: i ? '' : undefined }, more));

/* ---------- questions ---------- */
const MI = 'multiplying-integers', AF = 'adding-negative-fractions', MF = 'multiplying-negative-fractions', NC = 'negatives-in-context';
// The number lines. Positions on a line are counted in its own steps: on QUART, −3/4 is −3; on ONES, −1.4 is −14.
const QUART = { lo: -1, hi: 1, den: 4 };                                   // question 2: quarters
const ONES = { lo: -5, hi: 2, den: 10, step: 10, as: 'dec' };              // question 6: a mark at each whole number, positions in tenths
const TEMP = { lo: -4, hi: 6, step: 1, lab: 2, unit: '°C' };               // question 4
const LIST = { lo: -8, hi: 6, step: 1, lab: 2 };                           // question 8
const line = (L, more) => Object.assign({}, L, more);
const SIGN = 'The size is right, but check the sign.';
const POS = 'positive', NEGV = 'negative';
// The two rows of "sign first, then size".
const signRow = (a, op, b, ans) => ['Sign', a + ' ' + op + ' ' + b + ' is <b>' + ans + '</b>'];
const sizeRow = html => ['Size', html];

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Calculating with negatives',
  sub: 'There are 10 questions, mixed from the four lessons on multiplying, dividing, adding and subtracting with negative numbers. Additions and multiplications are mixed together, so read each sign before you start. After two tries, the check shows the answer and moves on.'
},

/* 1: a negative number times a positive number */ {
  from: MI,
  prompt: 'Work out ' + E(B(-7), '×', 6) + '.',
  why: () => whyBox(stepPic([signRow(NEGV, '×', POS, NEGV), sizeRow(E(7, '×', 6, '=', 42))]), 15, [
    'Different signs give a negative product.',
    'It is 6 lots of ' + t(-7, ':') + ' six equal jumps to the left of zero, ending at ' + t(-42, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, E(B(-7), '×', 6, '=') + '{}', ctx, ['Negative 7 times 6']);
    return intCtl(bl, -42, v => {
      if (v === 42) return SIGN + ' A negative number is multiplied by a positive number. What do different signs give?';
      if (v === -1) return 'That is ' + E(-7, '+', 6) + ', an addition. The × sign asks for 6 lots of ' + t(-7, '.');
      if (v === -13 || v === 13) return 'That adds the sizes, 7 and 6. The × sign asks for 6 lots of ' + t(-7, '.');
      return 'Find the sign first: a negative number times a positive number. Then multiply the sizes, 7 and 6.';
    }, () => E(B(-7), '×', 6, '=', -42) + '. Different signs give a negative product.');
  }
},

/* 2: adding a positive fraction to a negative fraction (adding the sizes and keeping the sign) */ {
  from: AF,
  prompt: 'Work out ' + E([-3, 4], '+', [1, 2]) + '.',
  why: () => whyBox(hopPic(line(QUART, { start: -3, jumps: [{ from: -3, to: -1 }] })), 26, [
    'In quarters, ' + F(1, 2) + ' is ' + F(2, 4, '.') + ' Adding it is a jump of 2 quarters to the right from ' + F(-3, 4, '.'),
    'It is 3 quarters back to zero and the jump is only 2 quarters long, so it stops 1 quarter short of zero, at ' + F(-1, 4, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(QUART, { start: -3 }), ctx);
    const bl = makeFrac(ctl, E([-3, 4], '+', [1, 2], '='), ctx);
    return fracCtl(bl, [-1, 4], {
      any: true,
      own(is) {
        if (is(-5, 4)) return 'That adds the sizes, ' + F(3, 4) + ' and ' + F(1, 2, ',') + ' and keeps the negative sign. Adding ' + F(1, 2) + ' is a jump to the right. Can the answer be further left than ' + F(-3, 4, '?');
        if (is(1, 4)) return SIGN + ' A jump of ' + F(1, 2) + ' to the right from ' + F(-3, 4) + ' is not long enough to reach zero.';
        if (is(5, 4)) return 'That is ' + E([3, 4], '+', [1, 2]) + '. This sum starts at ' + F(-3, 4, ',') + ' to the left of zero.';
        if (is(-2, 6)) return 'That adds the numerators and adds the denominators. Quarters and halves are different sizes: write ' + F(1, 2) + ' in quarters first, and keep the denominator.';
        if (is(-2, 4)) return 'That adds only one quarter. Write ' + F(1, 2) + ' in quarters before you add.';
        return null;
      },
      hint: 'Write ' + F(1, 2) + ' in quarters. Then start at ' + F(-3, 4) + ' on the line and jump that far to the right.'
    }, () => E([-3, 4], '+', [1, 2], '=', [-1, 4]) + '. In quarters it is ' + E([-3, 4], '+', [2, 4]) + ': the jump to the right stops short of zero.',
    () => hop.update({ jumps: [{ from: -3, to: -1 }] }));
  }
},

/* 3: a negative fraction times a negative fraction, in simplest form */ {
  from: MF,
  prompt: 'Work out ' + E(B([-2, 5]), '×', B([-5, 8])) + '. Give the answer in simplest form.',
  why: () => whyBox(stepPic([signRow(NEGV, '×', NEGV, POS), sizeRow(E([2, 5], '×', [5, 8], '=', [10, 40], '=', [1, 4]))]), 17, [
    'Same signs give a positive product.',
    'Multiply the numerators and multiply the denominators: ' + F(10, 40, '.') + ' Dividing 10 and 40 by 10 gives ' + F(1, 4, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, E(B([-2, 5]), '×', B([-5, 8]), '='), ctx);
    return fracCtl(bl, [1, 4], {
      equal: 'That is equal to the answer, but it is not in simplest form. Divide the numerator and the denominator by the same number.',
      own(is) {
        if (is(-1, 4)) return SIGN + ' Both fractions are negative. What do same signs give when you multiply?';
        if (is(-41, 40) || is(41, 40)) return 'That adds where it should multiply. The × sign asks you to multiply the numerators and multiply the denominators.';
        if (is(-16, 25) || is(16, 25)) return 'That turns the second fraction over before multiplying. Turning a fraction over is for dividing. To multiply, use the fractions as they are.';
        return null;
      },
      hint: 'Find the sign first: a negative number times a negative number. Then multiply the numerators, multiply the denominators and simplify.'
    }, () => E(B([-2, 5]), '×', B([-5, 8]), '=', [1, 4]) + '. Same signs give a positive product, and ' + F(10, 40) + ' simplifies to ' + F(1, 4, '.'));
  }
},

/* 4: a change that passes through zero */ {
  from: NC,
  prompt: 'The temperature goes from ' + deg(-2.5) + ' to ' + deg(4, '.') + ' What is the change in temperature?',
  why: () => whyBox(scalePic(line(TEMP, { pts: [-2.5, 4], jumps: [{ from: -2.5, to: 0 }, { from: 0, to: 4 }, { from: -2.5, to: 4, col: 1, me: true }] })), 17, [
    'From ' + t(-2.5) + ' it is 2.5 up to zero, then 4 more: ' + E(2.5, '+', 4, '=', 6.5) + '.',
    'Change = end − start: ' + E(4, NEG, -2.5, '=', 6.5) + '.'
  ]),
  build(stage, ctl, ctx) {
    const sc = makeScale(stage, line(TEMP, { pts: [-2.5, 4] }));
    const ans = makeDecimal(ctl, 'Change:', ctx, { post: '°C' });
    return decCtl(ans, 6.5, '6.5', is => {
      if (is(1.5)) return 'That is ' + E(4, NEG, 2.5) + ', the difference between the sizes. The start is below zero. How far is it from ' + t(-2.5) + ' up to zero, and then from zero up to 4?';
      if (is(-6.5)) return SIGN + ' The temperature went up, and a rise is a positive change.';
      if (is(-1.5)) return 'That uses the difference between the sizes, 4 and 2.5. The two temperatures are on opposite sides of zero, so the move passes through zero.';
      if (is(4)) return 'That is the temperature at the end. The change is how far the temperature moved to get there.';
      return 'Go up from ' + t(-2.5) + ' to zero, then from zero up to 4. How far is that altogether?';
    }, () => E(4, NEG, -2.5, '=', 6.5) + '. The temperature rises ' + deg(2.5) + ' to reach zero and ' + deg(4) + ' more.',
    () => sc.update({ jumps: [{ from: -2.5, to: 4, me: true }] }));
  }
},

/* 5: a negative number times a negative number (using the addition rule) */ {
  from: MI,
  prompt: 'Work out ' + E(B(-8), '×', B(-3)) + '.',
  why: () => whyBox(stepPic([signRow(NEGV, '×', NEGV, POS), sizeRow(E(8, '×', 3, '=', 24))]), 15, [
    'Same signs give a positive product.',
    E(-8, '+', -3) + ' is a different calculation: adding two negative numbers gives ' + t(-11, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, E(B(-8), '×', B(-3), '=') + '{}', ctx, ['Negative 8 times negative 3']);
    return intCtl(bl, 24, v => {
      if (v === -24) return SIGN + ' Both numbers are negative. What do same signs give when you multiply?';
      if (v === -11) return 'That is ' + E(-8, '+', -3) + ', an addition. The × sign asks for a product, and multiplying has its own rule for the sign.';
      if (v === 11) return 'That adds the sizes, 8 and 3. The × sign asks for a product.';
      return 'Find the sign first: a negative number times a negative number. Then multiply the sizes, 8 and 3.';
    }, () => E(B(-8), '×', B(-3), '=', 24) + '. Same signs give a positive product.');
  }
},

/* 6: subtracting from a negative decimal */ {
  from: AF,
  prompt: 'Work out ' + E(-1.4, NEG, 2.6) + '.',
  why: () => whyBox(hopPic(line(ONES, { start: -14, jumps: [{ from: -14, to: -40 }] })), 26, [
    'Start at ' + t(-1.4, ',') + ' to the left of zero. Subtracting 2.6 is a jump of 2.6 further left.',
    'Both parts go left, so the sizes add: ' + E(1.4, '+', 2.6, '=', 4) + ', and the answer is ' + t(-4, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(ONES, { start: -14 }), ctx);
    const ans = makeDecimal(ctl, E(-1.4, NEG, 2.6, '='), ctx);
    return decCtl(ans, -4, dn(-4), is => {
      if (is(1.2)) return 'That is ' + E(2.6, NEG, 1.4) + '. This calculation starts at ' + t(-1.4, ',') + ' to the left of zero, and subtracting 2.6 is a jump further left.';
      if (is(4)) return SIGN + ' The start is to the left of zero and the jump goes further left.';
      if (is(-1.2)) return 'That is ' + E(1.4, NEG, 2.6) + '. The first number here is ' + t(-1.4, ':') + ' the − in front of it is its sign.';
      return 'Start at ' + t(-1.4) + ' on the line and jump 2.6 to the left. Where does the jump end?';
    }, () => E(-1.4, NEG, 2.6, '=', -4) + '. The start is left of zero and subtracting 2.6 goes further left.',
    () => hop.update({ jumps: [{ from: -14, to: -40 }] }));
  }
},

/* 7: order of operations with a negative product (working from left to right) */ {
  from: MF,
  prompt: 'Work out ' + E(-2, '+', 3, '×', -4) + '.',
  why: () => whyBox(workPic([E(-2, '+', U(3, '×', B(-4))), E('=', -2, '+', -12), E('=', -14)]), 15, [
    'Multiplying comes before adding, so ' + E(3, '×', -4, '=', -12) + ' is worked out first.',
    'Then ' + E(-2, '+', -12, '=', -14) + '. Working from left to right would give ' + t(-4, ',') + ' which is wrong.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, E(-2, '+', 3, '×', -4, '=') + '{}', ctx, ['Negative 2 plus 3 times negative 4']);
    return intCtl(bl, -14, v => {
      if (v === -4) return 'That works from left to right: ' + E(-2, '+', 3, '=', 1) + ', then ' + E(1, '×', -4) + '. Multiplying comes before adding, so start with ' + E(3, '×', -4) + '.';
      if (v === 10) return 'That takes ' + E(3, '×', -4) + ' as 12. Different signs give a negative product.';
      if (v === 14) return SIGN + ' Both parts of the sum are negative: ' + t(-2) + ' and the product ' + E(3, '×', -4) + '.';
      if (v === 4) return 'That works from left to right and takes the product as positive. Multiplying comes before adding, so start with ' + E(3, '×', -4) + '.';
      return 'Multiply first: work out ' + E(3, '×', -4) + '. Then add that product to ' + t(-2, '.');
    }, () => E(-2, '+', 3, '×', -4, '=', -2, '+', -12, '=', -14) + '. The multiplication is done first.');
  }
},

/* 8: a mean with negative numbers in the list (dropping the signs) */ {
  from: NC,
  prompt: 'What is the mean of ' + t(-6, ',') + ' ' + t(-2) + ' and 5?',
  why: () => whyBox(scalePic(line(LIST, { pts: [-6, -2, 5] })), 17, [
    'Keeping the signs, the total is ' + E(-6, '+', -2, '+', 5, '=', -3) + '.',
    'The mean shares the total equally between the three numbers: ' + E(-3, '÷', 3, '=', -1) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, 'Mean:', ctx);
    return decCtl(ans, -1, dn(-1), (is, v) => {
      if (is(1)) return SIGN + ' Add the three numbers again, keeping their signs. Is the total above zero or below it?';
      if (Math.abs(Math.abs(v) - 13 / 3) < 0.05) return 'That uses ' + E(6, '+', 2, '+', 5, '=', 13) + ', the sizes added. Two of the numbers are negative. Keep their signs when you add.';
      if (is(-3)) return 'That is the total. A mean shares the total equally between the numbers.';
      if (is(3)) return 'That is the size of the total. A mean shares the total equally between the numbers, and it keeps the sign of the total.';
      if (is(-1.5) || is(1.5)) return 'That divides the total by 2. Count the numbers in the list.';
      return 'Add the three numbers, keeping their signs. Then divide the total by how many numbers there are.';
    }, () => E(-6, '+', -2, '+', 5, '=', -3) + ', and ' + E(-3, '÷', 3, '=', -1) + '. A mean can be negative.');
  }
},

/* 9: a negative number divided by a negative number */ {
  from: MI,
  prompt: 'Work out ' + E(-45, '÷', -9) + '.',
  why: () => whyBox(stepPic([signRow(NEGV, '÷', NEGV, POS), sizeRow(E(45, '÷', 9, '=', 5))]), 15, [
    'Same signs give a positive answer when you divide, as they do when you multiply.',
    'Check by multiplying back: ' + E(5, '×', -9, '=', -45) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, E(-45, '÷', -9, '=') + '{}', ctx, ['Negative 45 divided by negative 9']);
    return intCtl(bl, 5, v => {
      if (v === -5) return SIGN + ' A negative number is divided by a negative number. What do same signs give?';
      if (v === -54 || v === -36 || v === 54 || v === 36) return 'That adds or subtracts 45 and 9. The ÷ sign asks what number multiplied by ' + t(-9) + ' makes ' + t(-45, '.');
      if (v === 405 || v === -405) return 'That multiplies 45 by 9. The ÷ sign asks what number multiplied by ' + t(-9) + ' makes ' + t(-45, '.');
      return 'Find the sign first: a negative number divided by a negative number. Then the size: what number times 9 makes 45?';
    }, () => E(-45, '÷', -9, '=', 5) + '. Same signs give a positive answer, and ' + E(5, '×', -9, '=', -45) + '.');
  }
},

/* 10: a negative decimal divided by a positive decimal */ {
  from: MF,
  prompt: 'Work out ' + E(-7.2, '÷', 0.9) + '.',
  why: () => whyBox(stepPic([signRow(NEGV, '÷', POS, NEGV), sizeRow(E(7.2, '÷', 0.9, '=', 8))]), 15, [
    'Different signs give a negative answer.',
    '72 tenths divided by 9 tenths is 8. Check by multiplying back: ' + E(-8, '×', 0.9, '=', -7.2) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, E(-7.2, '÷', 0.9, '='), ctx);
    return decCtl(ans, -8, dn(-8), is => {
      if (is(8)) return SIGN + ' A negative number is divided by a positive number. What do different signs give?';
      if (is(-0.8) || is(-80)) return 'The sign is right. Check the size by multiplying back: your answer times 0.9 should make ' + t(-7.2, '.');
      if (is(0.8) || is(80)) return 'Check the sign: a negative number is divided by a positive number. Then check the size by multiplying back: your answer times 0.9 should make ' + t(-7.2, '.');
      if (is(-6.48) || is(6.48)) return 'That multiplies 7.2 by 0.9. Dividing by 0.9 asks how many lots of 0.9 fit in 7.2.';
      return 'Find the sign first: a negative number divided by a positive number. Then the size: both numbers are in tenths, so think of 72 tenths shared into lots of 9 tenths.';
    }, () => E(-7.2, '÷', 0.9, '=', -8) + '. Different signs give a negative answer, and ' + E(8, '×', 0.9, '=', 7.2) + '.');
  }
}
];

const SECTIONS = [[0, 'Level Check']];
