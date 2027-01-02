// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['sign', 'reciprocal', 'simplest form', 'order of operations'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NEG = '−', NB = '\u00a0';
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
// A decimal in a line of text, with a true minus sign, kept on one line with whatever follows it (a unit, a full stop).
const dn = v => (v < 0 ? NEG : '') + Math.abs(v);
const t = (v, after) => '<span class="mn-nw">' + dn(v) + (after || '') + '</span>';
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
  return '<span class="mn-nw"><span class="mn-nw" role="img" aria-label="' + sayNum(n, d, imp) + '">' + (lead ? '<span class="mn-ld">' + lead + '</span>' : '') +
    (p.r ? '<span class="mn-fr"><span>' + p.r + '</span><span>' + d + '</span></span>' : '') + '</span>' + (after || '') + '</span>';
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
  if (x.u) return '<span class="mn-do">' + Eb(x.u) + '</span>';
  if (x.p) return (x.p[0] < 0 ? '(' + dn(x.p[0]) + ')' : dn(x.p[0])) + '<sup>' + x.p[1] + '</sup>';
  if (x.b != null) return '(' + piece(x.b) + ')';
  return i && isNeg(x) && OPS.includes(tk[i - 1]) && tk[i - 1] !== '=' ? '(' + piece(x) + ')' : piece(x);
}).join('');
const E = (...tk) => '<span class="m">' + Eb(tk) + '</span>';
const B = x => ({ b: x }), U = (...tk) => ({ u: tk });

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

// Integer boxes inside a line of text: each {} in html becomes a box. A hyphen or a true minus sign makes a negative.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer mn-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="5">') + '</div>');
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

// One choice per row: use it to sort items into groups. rows: [{ lab, ans, why: [feedback for each wrong option] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="mn-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="mn-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
    btns.forEach((b, k) => { b.onclick = () => {
      if (locked) return;
      pick[i] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', j === k));
      row.classList.remove('bad', 'good');
      ctx.touch(pick.every(p => p !== null));
    }; });
    list.append(row);
    return { row, btns };
  });
  host.append(list);
  return {
    // true, or the feedback for the first row that is wrong
    judge() {
      const wrong = rows.map((r, i) => pick[i] !== r.ans ? i : -1).filter(i => i >= 0);
      if (!wrong.length) return true;
      wrong.forEach(i => els[i].row.classList.add('bad'));
      return rows[wrong[0]].why[pick[wrong[0]]] + (wrong.length > 1 ? ' Then check the other highlighted row' + (wrong.length > 2 ? 's' : '') + ' the same way.' : '');
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}

// A signed fraction typed as two boxes. The sign goes in the numerator box; the denominator stays positive.
const FBX = '<span class="mn-fbx">{}<i></i>{}</span>';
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

// A typed decimal that may be negative (a hyphen or a true minus sign). It is read as a number, so −0.5, −.5 and −0.50 are
// the same answer. o: { pre, post: a symbol shown before or after the box (a typed copy of it is ignored), max: the most characters }
function makeDecimal(host, label, ctx, o) {
  o = o || {};
  const row = h('<div class="answer mn-dec"><label for="ans">' + label + '</label><span class="mn-dbox">' + (o.pre ? '<span class="m">' + o.pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="' + (o.max || 9) + '">' + (o.post ? '<span class="m">' + o.post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const value = () => {
    let v = inp.value.replace(/\s+/g, ''), neg = false;
    const strip = () => { if (/^[-−–]/.test(v)) { neg = !neg; v = v.slice(1); } };
    strip();
    if (o.pre && v.startsWith(o.pre)) { v = v.slice(o.pre.length); strip(); }
    if (o.post && v.toLowerCase().endsWith(o.post.toLowerCase())) v = v.slice(0, -o.post.length);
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
const DEC = 'Type a number using digits, like 0.75. Put a − (or a hyphen) in front of a negative number.';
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
  const g = '<g class="mn-sf' + (cls ? ' ' + cls : '') + '">';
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
  let s = '<line class="mn-ax" x1="' + (HX0 - 18) + '" y1="' + HY + '" x2="' + (HX1 + 18) + '" y2="' + HY + '"/>' +
    '<path class="mn-ar" d="M' + (HX0 - 11) + ' ' + (HY - 6) + 'L' + (HX0 - 18) + ' ' + HY + 'L' + (HX0 - 11) + ' ' + (HY + 6) + '"/>' +
    '<path class="mn-ar" d="M' + (HX1 + 11) + ' ' + (HY - 6) + 'L' + (HX1 + 18) + ' ' + HY + 'L' + (HX1 + 11) + ' ' + (HY + 6) + '"/>';
  if (o.start != null) forced.add(o.start);
  (o.pts || []).forEach(p => forced.add(p.k));
  arcs.forEach(j => { if (j.lab !== '') { forced.add(j.from); forced.add(j.to); } });   // a row of equal jumps labels only its first one
  if (o.sel != null) forced.add(o.sel);
  for (let i = 0; i <= N; i++) {
    const k = A + i * step, x = X(k), xs = x.toFixed(1), big = k % every === 0, on = o.sel === k, tk = big ? 10 : 6;
    if (big) regular.push(k);
    s += '<g class="mn-mk' + (on ? ' on' + (o.cls ? ' ' + o.cls : '') : '') + '"' +
      (live ? ' data-k="' + k + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Mark ' + (i + 1) + ' of ' + (N + 1) + ', counting from the left end"' : '') + '>' +
      (live ? '<rect class="mn-mhit" x="' + (x - w / 2).toFixed(1) + '" y="' + (HY - 30) + '" width="' + w.toFixed(1) + '" height="80"/>' : '') +
      '<line class="mn-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (HY - tk) + '" x2="' + xs + '" y2="' + (HY + tk) + '"/>' +
      '<path class="mn-pin" d="M' + xs + ' ' + (HY + 9) + 'l9 15h-18z"/></g>';
  }
  // A label the picture needs takes the place of a regular label that would touch it. Zero always keeps its label.
  const under = new Set(forced);
  regular.forEach(r => { if (r === 0 || ![...forced].some(f => f !== r && Math.abs(X(f) - X(r)) < half(f) + half(r) + 14)) under.add(r); });
  const sm = N > 12 ? ' sm' : '';
  under.forEach(k => {
    s += frac ? svgVal(X(k), HY + 42, ...red(k)) : '<text class="mn-lb' + sm + '" x="' + X(k).toFixed(1) + '" y="' + (HY + 48) + '" text-anchor="middle">' + txt(k) + '</text>';
  });
  let labs = '';
  arcs.forEach(j => {
    const x1 = X(j.from), x2 = X(j.to), xm = (x1 + x2) / 2, ht = Math.min(26, 12 + Math.abs(x2 - x1) * 0.1) + (j.lvl ? 32 : 0), y0 = HY - 6;
    const dx = x2 - xm, dy = 2 * ht, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, bx = x2 - ux * 11, by = y0 - uy * 11;
    const c = j.me ? ' me' : '';
    s += '<path class="mn-arc' + c + '" d="M' + x1.toFixed(1) + ' ' + y0 + 'Q' + xm.toFixed(1) + ' ' + (y0 - 2 * ht).toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + '"/>' +
      '<path class="mn-hd' + c + '" d="M' + x2.toFixed(1) + ' ' + y0 + 'L' + (bx - uy * 5).toFixed(1) + ' ' + (by + ux * 5).toFixed(1) + 'L' + (bx + uy * 5).toFixed(1) + ' ' + (by - ux * 5).toFixed(1) + 'Z"/>';
    if (j.lab === '') return;
    if (j.lab != null) labs += '<text class="mn-jl" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + j.lab + '</text>';
    else if (frac) labs += svgVal(xm, y0 - ht - 21, ...red(j.to - j.from), 'j');
    else labs += '<text class="mn-jl" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + txt(j.to - j.from) + '</text>';
  });
  s += labs;                                        // after every arrow, so that no arrow is drawn over a number
  if (o.start != null) s += '<circle class="mn-fx" cx="' + X(o.start).toFixed(1) + '" cy="' + HY + '" r="7"/>';
  (o.pts || []).forEach(p => { s += '<circle class="mn-fx" cx="' + X(p.k).toFixed(1) + '" cy="' + HY + '" r="7"/>'; });
  const told = arcs.map(j => 'a jump from ' + say(j.from) + ' to ' + say(j.to)).concat((o.pts || []).map(p => 'a point at ' + say(p.k)));
  return '<svg class="mn-svg" viewBox="0 0 480 ' + (HY + (frac ? 66 : 58)) + '" role="' + (live ? 'group' : 'img') + '" aria-label="Number line from ' + say(A) + ' to ' + say(B) +
    (o.start != null ? ', with a point at ' + say(o.start) : '') + (told.length ? ', and ' + andList(told) : '') + '">' + s + '</svg>';
}
// A still picture, for Why? panels and bridges.
const hopPic = o => '<div class="mn-box">' + hopSvg(o, false) + '</div>';
// The number line on a card. With tap: true the student taps the mark where the jump ends
// (or tabs to a mark and presses Enter; the left and right arrow keys then move the end of the jump one mark at a time).
function makeHop(host, o, ctx) {
  o = Object.assign({ sel: null, cls: '' }, o);
  const box = h('<div class="mn-box"></div>');
  let locked = !o.tap;
  function draw(focus) {
    box.innerHTML = hopSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.mn-mk[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function pick(k, key) {
    if (locked) return;
    o.sel = k; o.cls = '';
    draw(key ? k : null);
    ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.mn-mk[data-k]'); if (el) pick(+el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.mn-mk[data-k]');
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
// The controller for a card where the student taps where a jump ends. fb(k) gives the feedback for a wrong mark.
const tapCtl = (hop, want, fb, win, more) => Object.assign({
  hop,
  check() { const k = hop.sel(); if (k === want) return true; hop.mark('bad'); return fb(k); },
  win,
  won() { hop.mark('good'); hop.lock(); },
  solve() { hop.set(want); }
}, more);
// A controller for one right choice out of a few. fb[i]: the feedback for wrong choice i.
function pickCtl(ch, want, fb, win, more) {
  return Object.assign({
    check() { const s = ch.sel()[0]; if (s === want) return true; ch.mark(s, 'bad'); return fb[s]; },
    win,
    won() { ch.mark(want, 'good'); ch.lock(); },
    solve() { ch.set([want]); }
  }, more);
}

// Sign first, then size: a still table with one row for each step. rows: [[label, html], ...]
const stepPic = rows => '<table class="mn-st">' + rows.map(r => '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td></tr>').join('') + '</table>';
// Lines of working, one under another. The step worked out next has a line under it (U(...) inside E).
const workPic = lines => '<div class="mn-wk">' + lines.map(l => '<div>' + l + '</div>').join('') + '</div>';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="mn-wy"><div class="mn-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="mn-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
// The lines used on more than one screen. Positions are counted in halves: on FREEZE and HALVES, −0.5 is −1 and 3 is 6.
const FREEZE = { lo: -5, hi: 3, den: 2, as: 'dec' };          // cards 1: degrees, in halves
const HALVES = { lo: -4, hi: 4, den: 2 };                     // card 2: halves as fractions
const line = (L, more) => Object.assign({}, L, more);
// k equal jumps of m units from a starting position; only the first carries its number.
const jumps = (from, k, m) => Array.from({ length: k }, (_, i) => Object.assign({ from: from + i * m, to: from + (i + 1) * m }, i ? { lab: '' } : {}));
const SIGN = 'The size is right, but check the sign.';
const POS = 'positive', NEGV = 'negative';
// The two rows of "sign first, then size".
const signRow = (a, op, b, ans) => ['Sign', a + ' ' + op + ' ' + b + ' is <b>' + ans + '</b>'];
const sizeRow = html => ['Size', html];

const cards = [

/* 1 */ {
  prompt: 'A freezer cools by ' + deg(0.5) + ' every minute. What is the change in temperature after 8 minutes?',
  sub: 'Each minute is a change of ' + deg(-0.5, ',') + ' so the change is ' + E(8, '×', -0.5) + '. The line shows the first minute.',
  why: () => whyBox(hopPic(line(FREEZE, { start: 0, jumps: jumps(0, 8, -1) })), 26, [
    E(8, '×', -0.5) + ' is 8 jumps of ' + t(-0.5) + ' from 0. Every jump goes left.',
    'Two jumps make 1 degree, so 8 jumps make 4 degrees: the change is ' + deg(-4, '.')
  ]),
  then: {
    prompt: 'The freezer started at ' + deg(3, '.') + ' Work out ' + E(3, '+', 8, '×', -0.5) + ' to find its temperature after 8 minutes.',
    why: () => whyBox(hopPic(line(FREEZE, { start: 6, jumps: jumps(6, 8, -1) })), 26, [
      'Multiply first: ' + E(8, '×', -0.5, '=', -4) + '.',
      'Then add: ' + E(3, '+', -4, '=', -1) + ', so the freezer is at ' + deg(-1, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeDecimal(ctl, E(3, '+', 8, '×', -0.5, '='), ctx, { post: '°C' });
      return decCtl(ans, -1, dn(-1), is => {
        if (is(-5.5)) return 'That works from left to right: ' + E(3, '+', 8, '=', 11) + ', then ' + E(11, '×', -0.5) + '. Multiplying comes before adding, and you have already found ' + E(8, '×', -0.5) + '.';
        if (is(7)) return 'That is ' + E(3, '+', 4) + '. The change is ' + t(-4, ',') + ' so the temperature goes down from 3.';
        if (is(-7)) return 'That is ' + E(-3, '+', -4) + '. The freezer starts at 3, above zero.';
        if (is(1)) return SIGN + ' The freezer starts at 3 and cools by 4 degrees. Which side of zero does it end on?';
        return 'You found that ' + E(8, '×', -0.5, '=', -4) + '. Now start at 3 and add ' + t(-4, '.');
      }, () => E(3, '+', 8, '×', -0.5, '=', 3, '+', -4, '=', -1) + '. The multiplication is done before the addition.',
      () => p1.hop.update({ start: 6, jumps: jumps(6, 8, -1) }));
    }
  },
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(FREEZE, { start: 0, jumps: [{ from: 0, to: -1 }] }), ctx);
    const ans = makeDecimal(ctl, E(8, '×', -0.5, '='), ctx, { post: '°C' });
    return decCtl(ans, -4, dn(-4), is => {
      if (is(4)) return SIGN + ' Every minute the temperature goes down, so every jump on the line goes left.';
      if (is(-0.4) || is(0.4) || is(-40) || is(40)) return 'Check the size. Two jumps of 0.5 already make 1 whole degree, and there are 8 jumps.';
      if (is(7.5)) return 'That adds 8 and ' + t(-0.5, '.') + ' Eight minutes of cooling is 8 lots of ' + t(-0.5, ':') + ' multiply.';
      if (is(-16) || is(16)) return 'That has the size of 8 lots of 2. Each jump is only half a degree, so two jumps make 1 degree.';
      return 'Eight minutes is 8 jumps of ' + t(-0.5) + ' from 0. Two jumps make 1 degree. Where do 8 jumps end?';
    }, () => E(8, '×', -0.5, '=', -4) + '. Eight jumps of ' + t(-0.5) + ' to the left end at ' + t(-4, '.'),
    () => hop.update({ jumps: jumps(0, 8, -1) }), {
      hop, recap: () => 'The change after 8 minutes is ' + E(8, '×', -0.5, '=', -4) + ' degrees.'
    });
  }
},

/* 2 */ {
  prompt: 'Work out ' + E(B([-1, 2]), '×', 6) + '.',
  sub: 'Think of 6 equal jumps of ' + F(-1, 2, ',') + ' starting from 0.',
  why: () => whyBox(hopPic(line(HALVES, { start: 0, jumps: jumps(0, 6, -1) })), 26, [
    'Six jumps of ' + F(-1, 2) + ' all go left. Two halves make 1, so six halves make 3.',
    'Different signs give a negative product. It does not matter that 6 is the bigger number: ' + E(B([-1, 2]), '×', 6, '=', -3) + '.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(HALVES, { start: 0 }), ctx);
    const bl = makeBlanks(ctl, E(B([-1, 2]), '×', 6, '=') + '{}', ctx, ['Negative one half times 6']);
    return intCtl(bl, -3, v => {
      if (v === 3) return 'The sign of a product does not come from the bigger number: that idea belongs to adding. Here there are 6 jumps of ' + F(-1, 2, ',') + ' and every one of them goes left.';
      if (v === -12 || v === 12) return 'That multiplies 6 by 2. Six halves make fewer than 6 wholes: two halves make 1.';
      if (v === -6 || v === 6) return 'That is 6 jumps of 1. Each jump here is only half as long.';
      return 'Picture 6 jumps of ' + F(-1, 2) + ' from 0 on the line. Two halves make 1. Where do six jumps end?';
    }, () => E(B([-1, 2]), '×', 6, '=', -3) + '. Different signs give a negative product, whichever number is bigger.',
    () => hop.update({ jumps: jumps(0, 6, -1) }));
  }
},

/* 3 */ {
  prompt: 'Work out ' + E(B([-2, 3]), '×', B([-3, 4])) + '. Give the answer in simplest form.',
  why: () => whyBox(stepPic([signRow(NEGV, '×', NEGV, POS), sizeRow(E([2, 3], '×', [3, 4], '=', [6, 12], '=', [1, 2]))]), 17, [
    'Both numbers are negative. Same signs give a positive product.',
    'The sizes multiply the way they did in Year 7: numerators together, denominators together, then simplify.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, E(B([-2, 3]), '×', B([-3, 4]), '='), ctx);
    return fracCtl(bl, [1, 2], {
      equal: 'That is equal to the answer, but it is not in simplest form. Divide the numerator and the denominator by the same number.',
      own(is) {
        if (is(-1, 2)) return SIGN + ' Both numbers are negative. What do same signs give when you multiply?';
        if (is(-17, 12)) return 'That adds the two fractions. This is a product: multiply the numerators and multiply the denominators.';
        if (is(8, 9) || is(-8, 9)) return 'That divides ' + F(2, 3) + ' by ' + F(3, 4, '.') + ' To multiply, multiply the numerators and multiply the denominators.';
        return null;
      },
      hint: 'Find the sign first. Then multiply the numerators, multiply the denominators, and simplify.'
    }, () => E(B([-2, 3]), '×', B([-3, 4]), '=', [6, 12], '=', [1, 2]) + '. Same signs, so the product is positive.');
  }
},

/* 4 */ {
  prompt: 'Sort each calculation by the sign of its answer.',
  sub: 'You do not need the size of the answer, only whether it is positive or negative.',
  why: () => whyBox(stepPic([
    [E(B(-0.2), '×', 0.5), 'different signs: <b>negative</b>'],
    [E(B([-1, 3]), '×', B(-9)), 'same signs: <b>positive</b>'],
    [E(0.4, '÷', -2), 'different signs: <b>negative</b>'],
    [E(B(-6), '÷', B([-1, 2])), 'same signs: <b>positive</b>']
  ]), 19, [
    'Same signs give a positive answer. Different signs give a negative answer.',
    'The rule is the same for multiplying and dividing, and for integers, fractions and decimals. The sizes of the numbers do not come into it.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const diff = s => 'Look again at ' + s + '. One number is negative and the other is positive. What do different signs give?';
    const same = s => 'Look again at ' + s + '. Both numbers are negative. What do same signs give?';
    const rows = [
      [E(B(-0.2), '×', 0.5), 1, diff],
      [E(B([-1, 3]), '×', B(-9)), 0, same],
      [E(0.4, '÷', -2), 1, s => diff(s) + ' Dividing follows the same sign rule as multiplying.'],
      [E(B(-6), '÷', B([-1, 2])), 0, s => same(s) + ' Dividing follows the same sign rule as multiplying.']
    ];
    const pk = makePick(ctl, rows.map(([lab, ans, fb]) => ({ lab, ans, why: [fb(lab), fb(lab)] })), ['Positive', 'Negative'], ctx);
    return {
      check() { return pk.judge(); },
      win: () => 'Same signs give a positive answer and different signs give a negative answer, for multiplying and for dividing.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Find the <b>sign</b> first: same signs give a positive answer, different signs give a negative answer. Then multiply or divide the sizes.',
  sub: 'The sign never depends on which number is bigger. The sizes are multiplied and divided exactly as they were in Year 7.',
  show(stage) { stage.append(h(stepPic([['Work out', E(B([-2, 3]), '×', B([-3, 4]))], signRow(NEGV, '×', NEGV, POS), sizeRow(E([2, 3], '×', [3, 4], '=', [1, 2])), ['Answer', E([1, 2])]]))); }
},

/* 6 */ {
  prompt: 'Work out ' + E(B([-3, 5]), '×', [2, 3]) + '. Give the answer in simplest form.',
  sub: 'Sign first, then size.',
  why: () => whyBox(stepPic([signRow(NEGV, '×', POS, NEGV), sizeRow(E([3, 5], '×', [2, 3], '=', [6, 15], '=', [2, 5]))]), 17, [
    'One number is negative and one is positive. Different signs give a negative product.',
    'The sizes give ' + F(6, 15, ',') + ' and dividing 6 and 15 by 3 gives ' + F(2, 5, '.') + ' So the answer is ' + F(-2, 5, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, E(B([-3, 5]), '×', [2, 3], '='), ctx);
    return fracCtl(bl, [-2, 5], {
      equal: 'That is equal to the answer, but it is not in simplest form. Divide the numerator and the denominator by the same number.',
      own(is) {
        if (is(2, 5)) return SIGN + ' One number is negative and the other is positive. What do different signs give?';
        if (is(1, 15)) return 'That adds the two fractions. This is a product: multiply the numerators and multiply the denominators.';
        if (is(-9, 10) || is(9, 10)) return 'That divides ' + F(3, 5) + ' by ' + F(2, 3, '.') + ' To multiply, multiply the numerators and multiply the denominators.';
        return null;
      },
      hint: 'Find the sign first. Then multiply the numerators, multiply the denominators, and simplify.'
    }, () => E(B([-3, 5]), '×', [2, 3], '=', [-6, 15], '=', [-2, 5]) + '. Different signs, so the product is negative.');
  }
},

/* 7 */ {
  prompt: 'Look at ' + E(B(-0.3), '×', B(-0.4)) + ' before you work it out. What is the sign of the product?',
  why: () => whyBox(stepPic([signRow(NEGV, '×', NEGV, POS)]), 15, [
    'Both numbers are negative.',
    'Same signs give a positive product, for decimals just as for integers.'
  ]),
  then: {
    prompt: 'Now work out ' + E(B(-0.3), '×', B(-0.4)) + '.',
    why: () => whyBox(stepPic([signRow(NEGV, '×', NEGV, POS), sizeRow(E(0.3, '×', 0.4, '=', 0.12))]), 15, [
      '3 tenths × 4 tenths is 12 hundredths, because tenths times tenths are hundredths.',
      'The product is positive, so the answer is 0.12.'
    ]),
    build(stage, ctl, ctx) {
      const ans = makeDecimal(ctl, E(B(-0.3), '×', B(-0.4), '='), ctx);
      return decCtl(ans, 0.12, '0.12', is => {
        if (is(1.2)) return 'The sign is right. Check the size: tenths times tenths are hundredths. The sizes 0.3 and 0.4 are both less than 1. Can their product be bigger than 1?';
        if (is(-0.12)) return SIGN + ' You have just said which sign the product has.';
        if (is(-1.2)) return 'Check the sign: you have just said which sign the product has. Then check the size: tenths times tenths are hundredths.';
        if (is(-0.7) || is(0.7)) return 'That adds the two numbers. This is a product: multiply 3 tenths by 4 tenths.';
        if (is(12) || is(0.012)) return 'The digits are right. Check the place value: tenths times tenths are hundredths.';
        return 'Multiply the sizes: 3 tenths × 4 tenths. Tenths times tenths are hundredths.';
      }, () => E(B(-0.3), '×', B(-0.4), '=', 0.12) + '. Same signs give a positive product, and 3 tenths × 4 tenths is 12 hundredths.');
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Positive', 'Negative'], ctx);
    ch.wrap.classList.add('mn-two');
    return pickCtl(ch, 0, [null,
      'Both numbers are negative. What do same signs give when you multiply?'
    ], () => 'Positive. Both numbers are negative, and same signs give a positive product.', {
      recap: () => 'The product ' + E(B(-0.3), '×', B(-0.4)) + ' is positive.'
    });
  }
},

/* 8 */ {
  prompt: 'Work out ' + E(-4.5, '÷', 0.5) + '.',
  sub: 'Dividing by 0.5 asks how many halves fit.',
  why: () => whyBox(stepPic([signRow(NEGV, '÷', POS, NEGV), sizeRow(E(4.5, '÷', 0.5, '=', 9))]), 15, [
    'Different signs give a negative answer.',
    'Two halves fit in every 1, so 9 halves fit in 4.5. The answer is ' + t(-9, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, E(-4.5, '÷', 0.5, '='), ctx);
    return decCtl(ans, -9, dn(-9), is => {
      if (is(9)) return SIGN + ' A negative number is divided by a positive number. What do different signs give?';
      if (is(-2.25)) return 'That is ' + E(-4.5, '×', 0.5) + ', half of ' + t(-4.5, '.') + ' Dividing by 0.5 asks how many halves fit in 4.5. Is that more than 4.5 or fewer?';
      if (is(2.25)) return 'That is half of 4.5, with a positive sign. Dividing by 0.5 asks how many halves fit in 4.5, and the two signs are different.';
      if (is(-0.9) || is(-90)) return 'The sign is right. Check the size: two halves fit in every 1, so how many fit in 4.5?';
      return 'Find the sign first: a negative number divided by a positive number. Then the size: how many halves fit in 4.5?';
    }, () => E(-4.5, '÷', 0.5, '=', -9) + '. Different signs give a negative answer, and 9 halves fit in 4.5.');
  }
},

/* 9 */ {
  prompt: 'Work out ' + E(B([-3, 4]), '÷', B([-3, 8])) + '.',
  sub: 'Dividing by a fraction is multiplying by its reciprocal. Write a whole-number answer over 1.',
  why: () => whyBox(stepPic([signRow(NEGV, '÷', NEGV, POS), sizeRow(E([3, 4], '÷', [3, 8], '=', [3, 4], '×', [8, 3], '=', 2))]), 19, [
    'Same signs give a positive answer.',
    'The reciprocal of ' + F(3, 8) + ' is ' + F(8, 3, '.') + ' An answer of 2 makes sense: ' + F(3, 4) + ' is ' + F(6, 8, ',') + ' and ' + F(3, 8) + ' fits into it twice.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, E(B([-3, 4]), '÷', B([-3, 8]), '='), ctx);
    return fracCtl(bl, [2, 1], {
      any: true,
      own(is) {
        if (is(-2, 1)) return SIGN + ' Both numbers are negative. Dividing follows the same sign rule as multiplying.';
        if (is(9, 32)) return 'That multiplies by ' + F(3, 8, '.') + ' To divide by ' + F(3, 8, ',') + ' multiply by its reciprocal: turn ' + F(3, 8) + ' upside down first.';
        if (is(-9, 32)) return 'That multiplies by ' + F(3, 8) + ' and keeps a negative sign. Multiply by the reciprocal of ' + F(3, 8, ',') + ' and check what same signs give.';
        if (is(1, 2) || is(-1, 2)) return 'That turns the first fraction upside down. Keep ' + F(3, 4) + ' as it is and use the reciprocal of ' + F(3, 8, ',') + ' the number you are dividing by.';
        return null;
      },
      hint: 'Find the sign first. Then multiply ' + F(3, 4) + ' by the reciprocal of ' + F(3, 8, '.')
    }, () => E(B([-3, 4]), '÷', B([-3, 8]), '=', [3, 4], '×', [8, 3], '=', 2) + '. Same signs, so the answer is positive.');
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Dividing by a fraction is still multiplying by its <b>reciprocal</b>. The sign rule does not change.',
  sub: 'The reciprocal of ' + F(-3, 8) + ' is ' + F(-8, 3, ':') + ' turning a fraction upside down does not change its sign.',
  show(stage) { stage.append(h(workPic([E(B([-3, 4]), '÷', B([-3, 8])), E('=', B([-3, 4]), '×', B([-8, 3])), E('=', 2)]))); }
},

/* 11 */ {
  prompt: 'Work out ' + E(-3, '+', 2, '×', -5) + '.',
  sub: 'Use the order of operations.',
  why: () => whyBox(workPic([E(-3, '+', U(2, '×', B(-5))), E('=', -3, '+', -10), E('=', -13)]), 15, [
    'Multiplying comes before adding, so ' + E(2, '×', -5, '=', -10) + ' is worked out first.',
    'Then ' + E(-3, '+', -10, '=', -13) + '. Working from left to right would give 5, which is wrong.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, E(-3, '+', 2, '×', -5, '=') + '{}', ctx, ['Negative 3 plus 2 times negative 5']);
    return intCtl(bl, -13, v => {
      if (v === 5) return 'That works from left to right: ' + E(-3, '+', 2, '=', -1) + ', then ' + E(-1, '×', -5) + '. Multiplying comes before adding, so start with ' + E(2, '×', -5) + '.';
      if (v === 7) return 'That takes ' + E(2, '×', -5) + ' as 10. Different signs give a negative product.';
      if (v === 13) return SIGN + ' Both parts of the sum are negative: ' + t(-3) + ' and the product ' + E(2, '×', -5) + '.';
      if (v === -5) return 'That is ' + E(-1, '×', 5) + ', which adds first. Multiplying comes before adding, so start with ' + E(2, '×', -5) + '.';
      return 'Multiply first: work out ' + E(2, '×', -5) + '. Then add that product to ' + t(-3, '.');
    }, () => E(-3, '+', 2, '×', -5, '=', -3, '+', -10, '=', -13) + '. The multiplication is done first.');
  }
},

/* 12 */ {
  prompt: 'Start ' + E({ p: [-2, 2] }, NEG, 10, '÷', -5) + ' with the power and the division. Fill in both boxes.',
  why: () => whyBox(workPic([E(U({ p: [-2, 2] }), NEG, U(10, '÷', B(-5))), E('=', 4, NEG, -2)]), 15, [
    E({ p: [-2, 2] }) + ' means ' + E(B(-2), '×', B(-2)) + ': same signs, so it is 4.',
    E(10, '÷', -5) + ' has different signs, so it is ' + t(-2, '.')
  ]),
  then: {
    prompt: 'Now the calculation is ' + E(4, NEG, -2) + '. Work it out.',
    why: () => whyBox(workPic([E(U({ p: [-2, 2] }), NEG, U(10, '÷', B(-5))), E('=', U(4, NEG, B(-2))), E('=', 4, '+', 2), E('=', 6)]), 15, [
      'Powers first, then the division, then the subtraction.',
      'Subtracting ' + t(-2) + ' is adding its opposite, 2.'
    ]),
    build(stage, ctl, ctx) {
      const bl = makeBlanks(ctl, E(4, NEG, -2, '=') + '{}', ctx, ['4 subtract negative 2']);
      return intCtl(bl, 6, v => {
        if (v === 2) return 'That is ' + E(4, NEG, 2) + '. Here it is ' + t(-2) + ' that is being subtracted, and subtracting a negative number is adding its opposite.';
        if (v === -6) return SIGN + ' The calculation starts at 4 and subtracting ' + t(-2) + ' moves to the right.';
        if (v === -8) return 'That multiplies 4 by ' + t(-2, '.') + ' The sign between them is a subtraction.';
        return 'Subtracting a negative number is adding its opposite. Write ' + E(4, NEG, -2) + ' as an addition.';
      }, () => E({ p: [-2, 2] }, NEG, 10, '÷', -5, '=', 4, NEG, -2, '=', 6) + '. Subtracting ' + t(-2) + ' is adding 2.');
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span class="mn-ln">' + E({ p: [-2, 2] }, '=') + '{}</span><span class="mn-ln">' + E(10, '÷', -5, '=') + '{}</span>', ctx, ['Negative 2, squared', '10 divided by negative 5']);
    return {
      check() {
        const [a, b] = bl.vals();
        if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return INT; }
        if (a === 4 && b === -2) return true;
        bl.mark('bad', [a !== 4 ? 0 : -1, b !== -2 ? 1 : -1]);
        if (a === -4) return E({ p: [-2, 2] }) + ' means ' + E(B(-2), '×', B(-2)) + ': the bracket puts the negative sign inside the power. What do same signs give?';
        if (a !== 4) return a === 0 || a === -1 || a === 1 ? 'The index 2 means that ' + t(-2) + ' is multiplied by itself: ' + E(B(-2), '×', B(-2)) + '.' : 'Look at the first box. ' + E({ p: [-2, 2] }) + ' means ' + E(B(-2), '×', B(-2)) + ', not ' + E(B(-2), '×', 2) + ' or ' + E(B(-2), '+', 2) + '.';
        if (b === 2) return 'The first box is right. In the second, the size is right, but a positive number is divided by a negative number. What do different signs give?';
        return 'The first box is right. For the second, find the sign, then work out how many 5s make 10.';
      },
      win: () => E({ p: [-2, 2] }, '=', B(-2), '×', B(-2), '=', 4) + ' and ' + E(10, '÷', -5, '=', -2) + '.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([4, -2]); },
      recap: () => E({ p: [-2, 2] }, '=', 4) + ' and ' + E(10, '÷', -5, '=', -2) + '.'
    };
  }
},

/* 13 */ {
  prompt: 'Work out ' + E(-8, '÷', 4, NEG, 3, '×', -2) + '.',
  why: () => whyBox(workPic([E(U(-8, '÷', 4), NEG, U(3, '×', B(-2))), E('=', -2, NEG, -6), E('=', -2, '+', 6), E('=', 4)]), 15, [
    'The division and the multiplication come first: ' + E(-8, '÷', 4, '=', -2) + ' and ' + E(3, '×', -2, '=', -6) + '.',
    'Then subtract: subtracting ' + t(-6) + ' is adding 6.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, E(-8, '÷', 4, NEG, 3, '×', -2, '=') + '{}', ctx, ['Negative 8 divided by 4, subtract 3 times negative 2']);
    return intCtl(bl, 4, v => {
      if (v === -8) return 'That is ' + E(-2, NEG, 6) + '. Check the second part: ' + E(3, '×', -2) + ' is a negative number, and it is being subtracted.';
      if (v === 10) return 'That works from left to right: ' + t(-2, ',') + ' then ' + t(-5, ',') + ' then ' + E('×', B(-2)) + '. Do the division and the multiplication first, then subtract.';
      if (v === -4) return SIGN + ' After the division and the multiplication, a negative number is subtracted from ' + t(-2, '.') + ' Which way does that move?';
      if (v === 8) return 'That is ' + E(2, '+', 6) + '. Check the first part: ' + E(-8, '÷', 4) + ' has different signs.';
      return 'Work out ' + E(-8, '÷', 4) + ' and ' + E(3, '×', -2) + ' first. Then subtract the second answer from the first.';
    }, () => E(-8, '÷', 4, NEG, 3, '×', -2, '=', -2, NEG, -6, '=', 4) + '. Subtracting ' + t(-6) + ' is adding 6.');
  }
},

/* 14 */ {
  prompt: 'Work out ' + E('(', 6, NEG, 10, ')', '×', -3) + '.',
  why: () => whyBox(workPic([E(U('(', 6, NEG, 10, ')'), '×', B(-3)), E('=', B(-4), '×', B(-3)), E('=', 12)]), 15, [
    'Brackets come first: ' + E(6, NEG, 10, '=', -4) + '.',
    'Then ' + E(B(-4), '×', B(-3)) + ' has same signs, so the product is positive.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, E('(', 6, NEG, 10, ')', '×', -3, '=') + '{}', ctx, ['6 subtract 10, in brackets, times negative 3']);
    return intCtl(bl, 12, v => {
      if (v === -12) return SIGN + ' The bracket comes to a negative number, and it is multiplied by ' + t(-3, '.') + ' What do same signs give?';
      if (v === 36) return 'That multiplies 10 by ' + t(-3) + ' first. Brackets come before multiplying: work out ' + E(6, NEG, 10) + ', then multiply.';
      if (v === -24) return 'That works out ' + E(6, NEG, 10, '×', 3) + ' without the brackets. Brackets come first: work out ' + E(6, NEG, 10) + ', then multiply by ' + t(-3, '.');
      if (v === -48 || v === 48) return 'That uses 16 for the bracket. Inside the bracket it is ' + E(6, NEG, 10) + ', a subtraction that goes below zero.';
      return 'Brackets first: work out ' + E(6, NEG, 10) + '. Then multiply that number by ' + t(-3, '.');
    }, () => E('(', 6, NEG, 10, ')', '×', -3, '=', B(-4), '×', B(-3), '=', 12) + '. The bracket is worked out first.');
  }
},

/* 15 */ {
  prompt: 'Work out ' + E(B(-25), '×', 7, '×', B(-4)) + '. Numbers can be multiplied in any order, so multiply ' + t(-25) + ' and ' + t(-4) + ' first.',
  why: () => whyBox(workPic([E(B(-25), '×', 7, '×', B(-4)), E('=', U(B(-25), '×', B(-4)), '×', 7), E('=', 100, '×', 7), E('=', 700)]), 16, [
    E(B(-25), '×', B(-4), '=', 100) + ': same signs, and 25 fours make a round number.',
    'Then ' + E(100, '×', 7, '=', 700) + '. In the order written it is ' + E(B(-25), '×', 7, '=', -175) + ', then ' + E(B(-175), '×', B(-4)) + ': the same answer with harder steps.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, E(B(-25), '×', 7, '×', B(-4), '=') + '{}', ctx, ['Negative 25 times 7 times negative 4']);
    return intCtl(bl, 700, v => {
      if (v === -700) return SIGN + ' Two of the three numbers are negative. What is the sign of ' + E(B(-25), '×', B(-4)) + '?';
      if (v === 100) return 'That is ' + E(B(-25), '×', B(-4)) + '. The 7 still has to be multiplied in.';
      if (v === -100) return 'That has the size of ' + E(B(-25), '×', B(-4)) + ', but check its sign. Then the 7 still has to be multiplied in.';
      if (v === -175) return 'That is ' + E(B(-25), '×', 7) + '. The ' + t(-4) + ' still has to be multiplied in.';
      if (v === 175) return 'That has the size of ' + E(B(-25), '×', 7) + ', but check its sign. Then the ' + t(-4) + ' still has to be multiplied in.';
      if (v === -22) return 'That adds the three numbers. They are multiplied.';
      return 'Multiply ' + t(-25) + ' and ' + t(-4) + ' first: they make a round number. Then multiply by 7.';
    }, () => E(B(-25), '×', B(-4), '=', 100) + ', and ' + E(100, '×', 7, '=', 700) + '. The pair that makes a round number goes first.');
  }
},

/* 16 */ {
  prompt: 'Work out ' + E(B(-0.5), '×', 18, '×', B(-2)) + '. Multiply ' + t(-0.5) + ' and ' + t(-2) + ' first.',
  why: () => whyBox(workPic([E(B(-0.5), '×', 18, '×', B(-2)), E('=', U(B(-0.5), '×', B(-2)), '×', 18), E('=', 1, '×', 18), E('=', 18)]), 16, [
    E(B(-0.5), '×', B(-2), '=', 1) + ': same signs, and two halves make 1.',
    'Multiplying by 1 leaves 18 as it is.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, E(B(-0.5), '×', 18, '×', B(-2), '='), ctx);
    return decCtl(ans, 18, '18', is => {
      if (is(-18)) return SIGN + ' Two of the three numbers are negative. What is the sign of ' + E(B(-0.5), '×', B(-2)) + '?';
      if (is(-9)) return 'That is ' + E(B(-0.5), '×', 18) + '. The ' + t(-2) + ' still has to be multiplied in.';
      if (is(9)) return 'That has the size of ' + E(B(-0.5), '×', 18) + ', but check its sign. Then the ' + t(-2) + ' still has to be multiplied in.';
      if (is(1)) return 'That is ' + E(B(-0.5), '×', B(-2)) + '. The 18 still has to be multiplied in.';
      if (is(-1)) return 'That has the size of ' + E(B(-0.5), '×', B(-2)) + ', but check its sign. Then the 18 still has to be multiplied in.';
      if (is(36) || is(-36)) return 'That is 18 lots of 2. The ' + t(-0.5) + ' still has to be multiplied in.';
      if (is(15.5)) return 'That adds the three numbers. They are multiplied.';
      return 'Multiply ' + t(-0.5) + ' and ' + t(-2) + ' first: find the sign, then the size. Then multiply by 18.';
    }, () => E(B(-0.5), '×', B(-2), '=', 1) + ', and ' + E(1, '×', 18, '=', 18) + '. The pair that makes 1 goes first.');
  }
},

/* 17 */ {
  prompt: 'What is ' + E(B([-1, 2]), '×', B(-8)) + '? Three students explain. Agree or disagree with each one.',
  why: () => whyBox(stepPic([signRow(NEGV, '×', NEGV, POS), sizeRow(E([1, 2], '×', 8, '=', 4))]), 15, [
    'Both numbers are negative, and same signs give a positive product. Having negatives in a product does not make it negative.',
    'Half of 8 is 4, so the answer is 4.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + t(-4, '.') + ' There are negatives, so the answer is negative.”', agree: false,
        hint: 'Count the negative numbers. What do same signs give when you multiply?', why: 'Two negative numbers have the same sign, so their product is positive.' },
      { who: who[1], say: '“4. Half of 8 is 4, and same signs give a positive.”', agree: true,
        hint: 'Ben finds the size and the sign in two steps. Check each step.', why: 'The size is half of 8, and same signs give a positive product.' },
      { who: who[2], say: '“4. ' + E(B([-1, 2]), '×', 8) + ' is ' + t(-4, ',') + ' and changing 8 to ' + t(-8) + ' flips the sign.”', agree: true,
        hint: E(B([-1, 2]), '×', 8) + ' has different signs. What happens to a product when one of its numbers changes to its opposite?', why: 'Changing one number to its opposite changes the product to its opposite: from ' + t(-4) + ' to 4.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam have it. ' + E(B([-1, 2]), '×', B(-8), '=', 4) + ': same signs give a positive product.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Sign first'], [5, 'Fractions and decimals'], [10, 'Order of operations'], [14, 'Quick ways']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Multiplying and dividing with negative fractions and decimals: find the sign, then the size.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art">' + s + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(E(B([-2, 3]), '×', B([-3, 4]))) + '<span>Sign first, then size. Same signs give a positive answer and different signs give a negative answer.</span></li>' +
    '<li>' + art(E(B([-1, 2]), '×', 6)) + '<span>The sign of a product never depends on which number is bigger: ' + E(B([-1, 2]), '×', 6, '=', -3) + '.</span></li>' +
    '<li>' + art(E(-3, '+', 2, '×', -5)) + '<span>Multiply and divide before adding and subtracting. Brackets and powers come first.</span></li>' +
    '<li>' + art(E(B(-25), '×', 7, '×', B(-4))) + '<span>Regroup to multiply the pair that makes a round number.</span></li></ul>'));
}
