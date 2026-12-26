// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['simplest form', 'common denominator', 'opposite', 'balance'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NEG = '−', NB = '\u00a0';
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
// A decimal in a line of text, with a true minus sign, kept on one line with whatever follows it (a unit, a full stop).
const dn = v => (v < 0 ? NEG : '') + Math.abs(v);
const t = (v, after) => '<span class="nf-nw">' + dn(v) + (after || '') + '</span>';
const deg = (v, after) => t(v, NB + '°C' + (after || ''));
// Money: whole dollars as $30, anything else with two decimal places, the sign in front of the dollar sign.
const cash = v => (v < 0 ? NEG : '') + '$' + (Number.isInteger(v) ? Math.abs(v) : Math.abs(v).toFixed(2));
const bal = (v, after) => '<span class="nf-nw">' + cash(v) + (after || '') + '</span>';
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
  return '<span class="nf-nw"><span class="nf-nw" role="img" aria-label="' + sayNum(n, d, imp) + '">' + (lead ? '<span class="nf-ld">' + lead + '</span>' : '') +
    (p.r ? '<span class="nf-fr"><span>' + p.r + '</span><span>' + d + '</span></span>' : '') + '</span>' + (after || '') + '</span>';
}
const F = (n, d, after) => nm(n, d, after, true);   // one fraction: −5 over 4
const M = (n, d, after) => nm(n, d, after);         // a mixed numeral: −1 and 1 over 4
// A sum in a line of text, kept on one line. Each piece is a decimal (−0.6), a fraction ([−1, 2]), a mixed numeral
// ({ m: [−3, 2] }), a number already written out ('−12.50') or one of + − =. A negative number after + or − is put in brackets.
const OPS = ['+', NEG, '='];
const E = (...tk) => '<span class="m">' + tk.map((x, i) => {
  if (OPS.includes(x)) return NB + x + NB;
  const neg = Array.isArray(x) ? x[0] < 0 : x.m ? x.m[0] < 0 : typeof x === 'string' ? x[0] === NEG : x < 0;
  const s = Array.isArray(x) ? F(x[0], x[1]) : x.m ? M(x.m[0], x.m[1]) : typeof x === 'string' ? x : dn(x);
  return i && neg && tk[i - 1] !== '=' ? '(' + s + ')' : s;
}).join('') + '</span>';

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
  const row = h('<div class="answer nf-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
// A signed fraction typed as two boxes. The sign goes in the numerator box; the denominator stays positive.
const FBX = '<span class="nf-fbx">{}<i></i>{}</span>';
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
  const row = h('<div class="answer nf-dec"><label for="ans">' + label + '</label><span class="nf-dbox">' + (o.pre ? '<span class="m">' + o.pre + '</span>' : '') +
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
  const g = '<g class="nf-sf' + (cls ? ' ' + cls : '') + '">';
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
// The start, the ends of the jumps and the chosen mark are always labelled under the line.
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
  let s = '<line class="nf-ax" x1="' + (HX0 - 18) + '" y1="' + HY + '" x2="' + (HX1 + 18) + '" y2="' + HY + '"/>' +
    '<path class="nf-ar" d="M' + (HX0 - 11) + ' ' + (HY - 6) + 'L' + (HX0 - 18) + ' ' + HY + 'L' + (HX0 - 11) + ' ' + (HY + 6) + '"/>' +
    '<path class="nf-ar" d="M' + (HX1 + 11) + ' ' + (HY - 6) + 'L' + (HX1 + 18) + ' ' + HY + 'L' + (HX1 + 11) + ' ' + (HY + 6) + '"/>';
  if (o.start != null) forced.add(o.start);
  (o.pts || []).forEach(p => forced.add(p.k));
  arcs.forEach(j => { forced.add(j.from); forced.add(j.to); });
  if (o.sel != null) forced.add(o.sel);
  for (let i = 0; i <= N; i++) {
    const k = A + i * step, x = X(k), xs = x.toFixed(1), big = k % every === 0, on = o.sel === k, tk = big ? 10 : 6;
    if (big) regular.push(k);
    s += '<g class="nf-mk' + (on ? ' on' + (o.cls ? ' ' + o.cls : '') : '') + '"' +
      (live ? ' data-k="' + k + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Mark ' + (i + 1) + ' of ' + (N + 1) + ', counting from the left end"' : '') + '>' +
      (live ? '<rect class="nf-mhit" x="' + (x - w / 2).toFixed(1) + '" y="' + (HY - 30) + '" width="' + w.toFixed(1) + '" height="80"/>' : '') +
      '<line class="nf-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (HY - tk) + '" x2="' + xs + '" y2="' + (HY + tk) + '"/>' +
      '<path class="nf-pin" d="M' + xs + ' ' + (HY + 9) + 'l9 15h-18z"/></g>';
  }
  // A label the picture needs takes the place of a regular label that would touch it. Zero always keeps its label.
  const under = new Set(forced);
  regular.forEach(r => { if (r === 0 || ![...forced].some(f => f !== r && Math.abs(X(f) - X(r)) < half(f) + half(r) + 14)) under.add(r); });
  const sm = N > 12 ? ' sm' : '';
  under.forEach(k => {
    s += frac ? svgVal(X(k), HY + 42, ...red(k)) : '<text class="nf-lb' + sm + '" x="' + X(k).toFixed(1) + '" y="' + (HY + 48) + '" text-anchor="middle">' + txt(k) + '</text>';
  });
  let labs = '';
  arcs.forEach(j => {
    const x1 = X(j.from), x2 = X(j.to), xm = (x1 + x2) / 2, ht = Math.min(26, 12 + Math.abs(x2 - x1) * 0.1) + (j.lvl ? 32 : 0), y0 = HY - 6;
    const dx = x2 - xm, dy = 2 * ht, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, bx = x2 - ux * 11, by = y0 - uy * 11;
    const c = j.me ? ' me' : '';
    s += '<path class="nf-arc' + c + '" d="M' + x1.toFixed(1) + ' ' + y0 + 'Q' + xm.toFixed(1) + ' ' + (y0 - 2 * ht).toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + '"/>' +
      '<path class="nf-hd' + c + '" d="M' + x2.toFixed(1) + ' ' + y0 + 'L' + (bx - uy * 5).toFixed(1) + ' ' + (by + ux * 5).toFixed(1) + 'L' + (bx + uy * 5).toFixed(1) + ' ' + (by - ux * 5).toFixed(1) + 'Z"/>';
    if (j.lab === '') return;
    if (j.lab != null) labs += '<text class="nf-jl" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + j.lab + '</text>';
    else if (frac) labs += svgVal(xm, y0 - ht - 21, ...red(j.to - j.from), 'j');
    else labs += '<text class="nf-jl" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + txt(j.to - j.from) + '</text>';
  });
  s += labs;                                        // after every arrow, so that no arrow is drawn over a number
  if (o.start != null) s += '<circle class="nf-fx" cx="' + X(o.start).toFixed(1) + '" cy="' + HY + '" r="7"/>';
  (o.pts || []).forEach(p => { s += '<circle class="nf-fx" cx="' + X(p.k).toFixed(1) + '" cy="' + HY + '" r="7"/>'; });
  const told = arcs.map(j => 'a jump from ' + say(j.from) + ' to ' + say(j.to)).concat((o.pts || []).map(p => 'a point at ' + say(p.k)));
  return '<svg class="nf-svg" viewBox="0 0 480 ' + (HY + (frac ? 66 : 58)) + '" role="' + (live ? 'group' : 'img') + '" aria-label="Number line from ' + say(A) + ' to ' + say(B) +
    (o.start != null ? ', with a point at ' + say(o.start) : '') + (told.length ? ', and ' + andList(told) : '') + '">' + s + '</svg>';
}
// A still picture, for Why? panels and bridges.
const hopPic = o => '<div class="nf-box">' + hopSvg(o, false) + '</div>';
// The number line on a card. With tap: true the student taps the mark where the jump ends
// (or tabs to a mark and presses Enter; the left and right arrow keys then move the end of the jump one mark at a time).
function makeHop(host, o, ctx) {
  o = Object.assign({ sel: null, cls: '' }, o);
  const box = h('<div class="nf-box"></div>');
  let locked = !o.tap;
  function draw(focus) {
    box.innerHTML = hopSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.nf-mk[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function pick(k, key) {
    if (locked) return;
    o.sel = k; o.cls = '';
    draw(key ? k : null);
    ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.nf-mk[data-k]'); if (el) pick(+el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.nf-mk[data-k]');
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

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="nf-wy"><div class="nf-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="nf-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
// The lines used on more than one screen. Positions on a line are counted in its own steps:
// on HALF, −1.5 is −3; on QUART, −1/2 is −2; on TENTH, −0.6 is −6.
const HALF = { lo: -4, hi: 4, den: 2, as: 'dec' };                              // card 1: degrees, in halves
const QUART = { lo: -2, hi: 2, den: 4 }, QUART1 = { lo: -1, hi: 1, den: 4 };        // quarters
const TENTH = { lo: -1, hi: 1, den: 10, lab: 5, as: 'dec' };                    // tenths
const SIXTH = { lo: -1, hi: 0, den: 6 }, EIGHTH = { lo: -1, hi: 1, den: 8 };
const MIXED = { lo: -2, hi: 3, den: 4 };                                        // card 9
const ONES = { lo: -4, hi: 4, den: 10, step: 10, as: 'dec' };                   // card 11: a mark at each whole number, positions in tenths
const BANK = { lo: -20, hi: 20, den: 4, step: 20, lab: 40, as: 'money' };       // card 12: a mark every $5, positions in quarters of a dollar
const QDEC = { lo: -4, hi: 2, den: 4, as: 'dec' };                              // card 13: a mark every 0.25
const line = (L, more) => Object.assign({}, L, more);
const halves = k => dn(k / 2);

const cards = [

/* 1 */ {
  prompt: 'At 6 am the temperature is ' + deg(-1.5, '.') + ' By 9 am it has risen ' + deg(2.5, '.') + ' Tap the temperature at 9 am.',
  sub: 'Temperatures and amounts of money are not always whole numbers. This line is marked in halves.',
  why: () => whyBox(hopPic(line(HALF, { start: -3, jumps: [{ from: -3, to: 2 }] })), 26, [
    'A rise is a jump to the right. Start at ' + t(-1.5) + ' and jump 2.5.',
    'The first 1.5 of the jump reaches zero. The other 1 goes past it, to ' + deg(1, '.')
  ]),
  then: {
    prompt: 'By midnight the temperature has dropped ' + deg(3.5) + ' from there. What is the temperature at midnight?',
    why: () => whyBox(hopPic(line(HALF, { start: 2, jumps: [{ from: 2, to: -5 }] })), 26, [
      'A drop is a jump to the left: ' + E(1, NEG, 3.5) + '.',
      'One degree of the drop reaches zero. That leaves ' + E(3.5, NEG, 1, '=', 2.5) + ' degrees below zero, so it is ' + deg(-2.5, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeDecimal(ctl, 'Temperature at midnight:', ctx, { post: '°C' });
      return decCtl(ans, -2.5, dn(-2.5), is => {
        if (is(2.5)) return 'The size is right, but check the sign. A drop of 3.5 from 1 goes past zero. Which side of zero does it end on?';
        if (is(4.5)) return 'That is ' + E(1, '+', 3.5) + '. A drop in temperature is a jump to the left.';
        if (is(-5)) return 'That drops 3.5 from the 6 am temperature. The drop starts from the 9 am temperature, ' + deg(1, '.');
        if (is(-3.5)) return 'That is the size of the drop with a negative sign. The drop starts at 1, not at zero.';
        return 'Start at 1 on the line and jump 3.5 to the left. How much of the jump is left once it reaches zero?';
      }, () => E(1, NEG, 3.5, '=', -2.5) + '. The drop uses 1 degree to reach zero and goes 2.5 degrees below it.',
      () => p1.hop.update({ sel: null, jumps: [{ from: -3, to: 2 }, { from: 2, to: -5, lvl: 1 }] }));
    }
  },
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(HALF, { start: -3, tap: true, showLen: true }), ctx);
    return tapCtl(hop, 2, k => {
      if (k === -8) return 'That mark is ' + t(-4, ',') + ' which is 2.5 below ' + t(-1.5, '.') + ' The temperature has risen, and a rise is a jump to the right.';
      if (k === 8) return 'That mark is 4, which is ' + E(1.5, '+', 2.5) + '. The morning starts below zero, at ' + t(-1.5, ',') + ' not at 1.5.';
      if (k === 5) return 'That mark is 2.5, the size of the rise. The rise starts at ' + t(-1.5, ',') + ' not at zero.';
      if (k === -3) return 'That is the 6 am temperature. Tap where it is after a rise of 2.5.';
      if (k < -3) return 'That mark is to the left of ' + t(-1.5, ',') + ' which is colder. A rise is a jump to the right.';
      return 'Your jump from ' + t(-1.5) + ' is ' + halves(k + 3) + ' long. The temperature rises ' + deg(2.5, '.');
    }, () => 'It is ' + deg(1) + ' at 9 am: a jump of 2.5 to the right of ' + t(-1.5, '.'), {
      recap: () => 'At 9 am it is ' + deg(1, '.')
    });
  }
},

/* 2 */ {
  prompt: 'Work out ' + E([-1, 2], '+', [3, 4]) + '. This line is marked in quarters. Tap where the jump ends.',
  why: () => whyBox(hopPic(line(QUART, { start: -2, jumps: [{ from: -2, to: 1 }] })), 26, [
    'In quarters, ' + F(-1, 2) + ' is ' + F(-2, 4, '.') + ' Adding ' + F(3, 4) + ' is a jump of 3 quarters to the right.',
    'Two of the quarters reach zero and the third goes past it, so ' + E([-1, 2], '+', [3, 4], '=', [1, 4]) + '.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(QUART, { start: -2, tap: true }), ctx);
    return tapCtl(hop, 1, k => {
      if (k === -5) return 'That mark is ' + M(-5, 4, ',') + ' which is ' + F(-5, 4, '.') + ' It adds the sizes, ' + F(1, 2) + ' and ' + F(3, 4, ',') + ' and keeps the negative sign. Adding ' + F(3, 4) + ' is a jump to the right. Can it land further left than ' + F(-1, 2, '?');
      if (k === -1) return 'That mark is ' + F(-1, 4, '.') + ' Your jump from ' + F(-1, 2) + ' is only 1 quarter long. Count the quarters in ' + F(3, 4, '.');
      if (k === 5) return 'That mark is ' + M(5, 4, ',') + ' which is ' + E([1, 2], '+', [3, 4]) + '. This sum starts at ' + F(-1, 2, ',') + ' to the left of zero.';
      if (k === 3) return 'That mark is ' + F(3, 4, ',') + ' the number being added. It is the jump, not the place to land. Start at ' + F(-1, 2) + ' and jump ' + F(3, 4) + ' to the right.';
      if (k === -2) return 'That is the start. Tap where a jump of ' + F(3, 4) + ' to the right ends.';
      if (k < -2) return 'That mark is to the left of ' + F(-1, 2, '.') + ' Adding a positive number is a jump to the right.';
      return 'Your jump to the right is ' + (k + 2) + (k + 2 === 1 ? ' quarter' : ' quarters') + ' long. Count the quarters in ' + F(3, 4, '.');
    }, () => E([-1, 2], '+', [3, 4], '=', [1, 4]) + '. Two of the three quarters reach zero and one more goes past it.');
  }
},

/* 3 */ {
  prompt: 'Work out ' + E(-0.6, '+', -0.3) + '.',
  sub: 'This line is marked in tenths. Picture the jump from the point.',
  why: () => whyBox(hopPic(line(TENTH, { start: -6, jumps: [{ from: -6, to: -9 }] })), 26, [
    'The sum starts at ' + t(-0.6, ',') + ' already to the left of zero. Adding ' + t(-0.3) + ' is a jump of 0.3 further left.',
    'Same signs, so add the sizes: ' + E(0.6, '+', 0.3, '=', 0.9) + ', and the answer is ' + t(-0.9, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(TENTH, { start: -6 }), ctx);
    const ans = makeDecimal(ctl, E(-0.6, '+', -0.3, '='), ctx);
    return decCtl(ans, -0.9, dn(-0.9), is => {
      if (is(0.9)) return 'Two negatives do not make a positive when you add. The sum starts to the left of zero, and adding ' + t(-0.3) + ' jumps further left.';
      if (is(-0.3)) return 'That is ' + E(-0.6, '+', 0.3) + ', a jump to the right. Adding a negative number is a jump to the left.';
      if (is(0.3)) return 'That is ' + E(0.6, NEG, 0.3) + '. This sum starts at ' + t(-0.6, ',') + ' to the left of zero, and jumps further left.';
      if (is(-0.09) || is(-9)) return 'The sign is right. Check the place value: both numbers are tenths, and tenths added to tenths make tenths.';
      return 'Start at ' + t(-0.6) + ' on the line and jump 0.3 to the left. Where does the jump end?';
    }, () => E(-0.6, '+', -0.3, '=', -0.9) + '. Both numbers are negative, so the jump goes further left.',
    () => hop.update({ jumps: [{ from: -6, to: -9 }] }));
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The integer rules still hold. Adding a <b>negative</b> number is a jump to the left, whatever the size of the jump.',
  sub: E(3, '+', -2, '=', 1) + ' is a jump of 2 to the left from 3. ' + E([-1, 2], '+', { m: [-3, 2] }, '=', -2) + ' is a jump of ' + M(3, 2) + ' to the left from ' + F(-1, 2, '.'),
  show(stage) { stage.append(h(hopPic({ lo: -3, hi: 4, den: 2, pts: [{ k: 6 }, { k: -1 }], jumps: [{ from: 6, to: 2 }, { from: -1, to: -4 }] }))); }
},

/* 5 */ {
  prompt: 'Work out ' + E([-2, 3], '+', [1, 6]) + '. Give the answer in simplest form.',
  sub: 'This line is marked in sixths.',
  why: () => whyBox(hopPic(line(SIXTH, { start: -4, jumps: [{ from: -4, to: -3 }] })), 26, [
    'In sixths, ' + F(-2, 3) + ' is ' + F(-4, 6, '.') + ' Adding ' + F(1, 6) + ' is a jump of one sixth to the right, to ' + F(-3, 6, '.'),
    'Dividing 3 and 6 by 3 gives ' + F(-1, 2, ',') + ' which is the simplest form.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(SIXTH, { start: -4 }), ctx);
    const bl = makeFrac(ctl, E([-2, 3], '+', [1, 6], '='), ctx);
    return fracCtl(bl, [-1, 2], {
      equal: 'That is equal to the answer, but it is not in simplest form. Divide the numerator and the denominator by the same number.',
      own(is, a, b) {
        if (is(-5, 6)) return 'That adds the sizes, ' + F(4, 6) + ' and ' + F(1, 6, ',') + ' and keeps the negative sign. Adding ' + F(1, 6) + ' is a jump to the right, towards zero. Can the answer be further left than ' + F(-2, 3, '?');
        if (is(1, 2)) return 'The size is right, but check the sign. A jump of ' + F(1, 6) + ' to the right from ' + F(-2, 3) + ' is not long enough to reach zero.';
        if (is(5, 6)) return 'That is ' + E([2, 3], '+', [1, 6]) + '. This sum starts at ' + F(-2, 3, ',') + ' to the left of zero.';
        if (b === 9 || b === 3) return 'Thirds and sixths are different sizes, so the numerators cannot be added yet. Write ' + F(-2, 3) + ' in sixths first.';
        return null;
      },
      hint: 'Write ' + F(-2, 3) + ' in sixths. Then jump ' + F(1, 6) + ' to the right on the line. Where does the jump end?'
    }, () => E([-2, 3], '+', [1, 6], '=', [-1, 2]) + '. In sixths it is ' + E([-4, 6], '+', [1, 6], '=', [-3, 6]) + ', which simplifies to ' + F(-1, 2, '.'),
    () => hop.update({ jumps: [{ from: -4, to: -3 }] }));
  }
},

/* 6 */ {
  prompt: 'Look at ' + E([1, 4], NEG, [5, 8]) + ' before you work it out. In eighths it is ' + E([2, 8], NEG, [5, 8]) + '. Will the answer be negative, positive or zero?',
  why: () => whyBox(hopPic(line(EIGHTH, { start: 2, jumps: [{ from: 2, to: 0, lab: '' }] })), 26, [
    F(1, 4) + ' is 2 eighths to the right of zero.',
    'Subtracting ' + F(5, 8) + ' is a jump of 5 eighths to the left. That is more than 2 eighths, so it goes past zero and the answer is negative.'
  ]),
  then: {
    prompt: 'Now work out ' + E([1, 4], NEG, [5, 8]) + '.',
    why: () => whyBox(hopPic(line(EIGHTH, { start: 2, jumps: [{ from: 2, to: -3 }] })), 26, [
      'Use a common denominator: ' + E([1, 4], NEG, [5, 8], '=', [2, 8], NEG, [5, 8]) + '.',
      'The jump of 5 eighths uses 2 to reach zero. That leaves ' + E(5, NEG, 2, '=', 3) + ' eighths past zero, so the answer is ' + F(-3, 8, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeFrac(ctl, E([1, 4], NEG, [5, 8], '='), ctx);
      return fracCtl(bl, [-3, 8], {
        any: true,
        own(is) {
          if (is(3, 8)) return 'The size is right, but check the sign. You have just said which side of zero the answer is on.';
          if (is(-1, 1)) return 'That subtracts the numerators, ' + E(1, NEG, 5) + ', and also finds the difference between the denominators, 8 and 4. Quarters and eighths are different sizes. Use ' + E([2, 8], NEG, [5, 8]) + ', and keep the denominator.';
          if (is(7, 8)) return 'That is ' + E([2, 8], '+', [5, 8]) + '. Subtracting ' + F(5, 8) + ' is a jump to the left.';
          if (is(-7, 8)) return 'That adds the sizes and makes the answer negative. The sum starts at ' + F(2, 8, ',') + ' to the right of zero, so only part of the jump goes past zero.';
          if (is(-4, 8)) return 'That is ' + E([1, 8], NEG, [5, 8]) + '. In eighths, ' + F(1, 4) + ' is ' + F(2, 8, ',') + ' so work out ' + E([2, 8], NEG, [5, 8]) + '.';
          return null;
        },
        hint: 'Start at ' + F(2, 8) + ' on the line and jump 5 eighths to the left. How many of the 5 are left once the jump reaches zero?'
      }, () => E([1, 4], NEG, [5, 8], '=', [-3, 8]) + '. Two of the five eighths reach zero and three more go past it.',
      () => p1.hop.update({ jumps: [{ from: 2, to: -3 }] }));
    }
  },
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(EIGHTH, { start: 2 }), ctx);
    const ch = makeChoices(ctl, ['Negative', 'Positive', 'Zero'], ctx);
    ch.wrap.classList.add('nf-three');
    return pickCtl(ch, 0, [null,
      'The sum starts 2 eighths to the right of zero. Subtracting ' + F(5, 8) + ' is a jump of 5 eighths to the left. Does that jump stop before it gets to zero?',
      'The answer is zero only when the jump is exactly as long as the distance back to zero. Compare 2 eighths with 5 eighths.'
    ], () => 'Negative. The start is 2 eighths from zero, and the jump of 5 eighths to the left is longer than that.', {
      hop, recap: () => 'The answer to ' + E([1, 4], NEG, [5, 8]) + ' is negative.'
    });
  }
},

/* 7 */ {
  prompt: 'Work out ' + E([-3, 4], NEG, [1, 2]) + '. Give the answer as one fraction.',
  sub: 'Find a common denominator first. This line is marked in quarters.',
  why: () => whyBox(hopPic(line(QUART, { start: -3, jumps: [{ from: -3, to: -5 }] })), 26, [
    F(1, 2) + ' is ' + F(2, 4, ',') + ' so the sum is ' + E([-3, 4], NEG, [2, 4]) + '.',
    'Start at ' + F(-3, 4) + ' and jump 2 quarters further left. That lands on ' + F(-5, 4, ',') + ' which is ' + M(-5, 4, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(QUART, { start: -3 }), ctx);
    const bl = makeFrac(ctl, E([-3, 4], NEG, [1, 2], '='), ctx);
    return fracCtl(bl, [-5, 4], {
      any: true,
      own(is) {
        if (is(-1, 4)) return 'That is ' + E([-3, 4], '+', [1, 2]) + ', a jump to the right. Subtracting ' + F(1, 2) + ' is a jump to the left, away from zero.';
        if (is(5, 4)) return 'The size is right, but check the sign. The sum starts to the left of zero and the jump goes further left.';
        if (is(1, 4)) return 'That is ' + E([3, 4], NEG, [1, 2]) + '. This sum starts at ' + F(-3, 4, ',') + ' to the left of zero, and then goes further left.';
        if (is(-2, 1)) return 'That subtracts the numerators and the denominators. Quarters and halves are different sizes: write ' + F(1, 2) + ' in quarters first, and keep the denominator.';
        if (is(-1, 1)) return 'That takes away only one quarter. Write ' + F(1, 2) + ' in quarters before you subtract.';
        return null;
      },
      hint: 'Write ' + F(1, 2) + ' in quarters. Then start at ' + F(-3, 4) + ' on the line and jump that far to the left.'
    }, () => E([-3, 4], NEG, [1, 2], '=', [-5, 4]) + ', which is ' + M(-5, 4) + ' as a mixed numeral. Both parts go left, so the sizes add.',
    () => hop.update({ jumps: [{ from: -3, to: -5 }] }));
  }
},

/* 8 */ {
  prompt: 'Work out ' + E([-1, 2], NEG, [-3, 4]) + '.',
  sub: 'Think about which way the jump goes before you find its length.',
  why: () => whyBox(hopPic(line(QUART1, { start: -2, jumps: [{ from: -2, to: 1 }] })), 26, [
    'Subtracting a negative number is a jump to the right: ' + E([-1, 2], NEG, [-3, 4], '=', [-1, 2], '+', [3, 4]) + '.',
    'In quarters that is ' + E([-2, 4], '+', [3, 4], '=', [1, 4]) + '.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(QUART1, { start: -2 }), ctx);
    const bl = makeFrac(ctl, E([-1, 2], NEG, [-3, 4], '='), ctx);
    return fracCtl(bl, [1, 4], {
      any: true,
      own(is) {
        if (is(-5, 4)) return 'That is ' + E([-1, 2], NEG, [3, 4]) + ', a jump of ' + F(3, 4) + ' to the left. Here it is ' + F(-3, 4) + ' that is being subtracted. Which way is the jump when you subtract a negative number?';
        if (is(-1, 4)) return 'The size is right, but check the sign. Subtracting ' + F(-3, 4) + ' is a jump of ' + F(3, 4) + ' to the right, which is longer than the distance from ' + F(-1, 2) + ' back to zero.';
        if (is(5, 4)) return 'That is ' + E([1, 2], '+', [3, 4]) + '. This sum starts at ' + F(-1, 2, ',') + ' to the left of zero.';
        return null;
      },
      hint: 'Subtracting ' + F(-3, 4) + ' does the same as adding ' + F(3, 4, '.') + ' Start at ' + F(-1, 2) + ' on the line and make that jump.'
    }, () => E([-1, 2], NEG, [-3, 4], '=', [1, 4]) + '. Subtracting ' + F(-3, 4) + ' is the same as adding ' + F(3, 4, '.'),
    () => hop.update({ jumps: [{ from: -2, to: 1 }] }));
  }
},

/* 9 */ {
  prompt: 'Work out ' + E({ m: [-3, 2] }, '+', { m: [9, 4] }) + '.',
  sub: 'This time the line does not show where the sum starts.',
  why: () => whyBox(hopPic(line(MIXED, { start: -6, jumps: [{ from: -6, to: 3 }] })), 26, [
    'In quarters, ' + M(-3, 2) + ' is ' + F(-6, 4) + ' and ' + M(9, 4) + ' is ' + F(9, 4, '.'),
    'Six of the nine quarters reach zero and three more go past it, so the answer is ' + F(3, 4, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, MIXED, ctx);
    const bl = makeFrac(ctl, E({ m: [-3, 2] }, '+', { m: [9, 4] }, '='), ctx);
    return fracCtl(bl, [3, 4], {
      any: true,
      own(is) {
        if (is(-15, 4)) return 'That adds the sizes, ' + M(3, 2) + ' and ' + M(9, 4, ',') + ' and keeps the negative sign. Adding ' + M(9, 4) + ' is a jump to the right. Can the answer be further left than ' + M(-3, 2, '?');
        if (is(15, 4)) return 'That is ' + E({ m: [3, 2] }, '+', { m: [9, 4] }) + '. This sum starts at ' + M(-3, 2, ',') + ' to the left of zero, so part of the jump is used up getting back to zero.';
        if (is(-3, 4)) return 'The size is right, but check the sign. The jump of ' + M(9, 4) + ' to the right is longer than the distance from ' + M(-3, 2) + ' back to zero.';
        if (is(7, 4)) return 'That treats only the 1 as negative. In ' + M(-3, 2) + ' the negative sign belongs to the whole mixed numeral, the ' + F(1, 2) + ' as well as the 1: it is ' + M(3, 2) + ' to the left of zero.';
        return null;
      },
      hint: 'Count in quarters: ' + M(3, 2) + ' is 6 quarters and ' + M(9, 4) + ' is 9 quarters. How many of the 9 are left once the jump reaches zero?'
    }, () => E({ m: [-3, 2] }, '+', { m: [9, 4] }, '=', [3, 4]) + '. In quarters it is ' + E([-6, 4], '+', [9, 4], '=', [3, 4]) + '.',
    () => hop.update({ start: -6, jumps: [{ from: -6, to: 3 }] }));
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Subtracting a negative number is adding its <b>opposite</b>. That is true for fractions and decimals too.',
  sub: E([-1, 2], NEG, [-3, 4], '=', [-1, 2], '+', [3, 4], '=', [1, 4]) + '. Written either way, it is a jump of ' + F(3, 4) + ' to the right from ' + F(-1, 2, '.'),
  show(stage) { stage.append(h(hopPic(line(QUART1, { start: -2, jumps: [{ from: -2, to: 1 }] })))); }
},

/* 11 */ {
  prompt: 'Work out ' + E(2.4, NEG, 5) + '.',
  sub: 'Picture the jump from the point on the line.',
  why: () => whyBox(hopPic(line(ONES, { start: 24, jumps: [{ from: 24, to: -26 }] })), 26, [
    'Start at 2.4. Subtracting 5 is a jump of 5 to the left.',
    'The first 2.4 of the jump reaches zero. That leaves ' + E(5, NEG, 2.4, '=', 2.6) + ' past zero, so the answer is ' + t(-2.6, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(ONES, { start: 24 }), ctx);
    const ans = makeDecimal(ctl, E(2.4, NEG, 5, '='), ctx);
    return decCtl(ans, -2.6, dn(-2.6), is => {
      if (is(2.6)) return 'The size is right, but check the sign. The jump of 5 to the left is longer than the 2.4 back to zero. Which side of zero does it end on?';
      if (is(-3.4)) return 'That works out ' + E(2, NEG, 5, '=', -3) + ' and then moves another 0.4 to the left. The 0.4 is part of the starting number, 2.4, which is to the right of zero. Does starting 0.4 further right end further left?';
      if (is(7.4)) return 'That is ' + E(2.4, '+', 5) + '. Subtracting 5 is a jump to the left.';
      if (is(-7.4)) return 'That adds the sizes and makes the answer negative. The sum starts at 2.4, to the right of zero, so only part of the jump goes past zero.';
      return 'Start at 2.4 on the line and jump 5 to the left. How much of the jump is left once it reaches zero?';
    }, () => E(2.4, NEG, 5, '=', -2.6) + '. The jump of 5 uses 2.4 to reach zero and the other 2.6 goes past it.',
    () => hop.update({ jumps: [{ from: 24, to: -26 }] }));
  }
},

/* 12 */ {
  prompt: 'A bank balance is ' + bal(-12.5, '.') + ' Then $30 is deposited. What is the balance after the deposit?',
  why: () => whyBox(hopPic(line(BANK, { start: -50, jumps: [{ from: -50, to: 70 }] })), 26, [
    'A deposit is a jump to the right: ' + E('−12.50', '+', 30) + '.',
    'The first $12.50 pays off what is owed. That leaves ' + E(30, NEG, '12.50', '=', '17.50') + ', so the balance is $17.50.'
  ]),
  then: {
    prompt: 'Then a payment of $21.75 comes out. What is the balance now?',
    why: () => whyBox(hopPic(line(BANK, { start: 70, jumps: [{ from: 70, to: -17 }] })), 26, [
      'A payment is a jump to the left: ' + E('17.50', NEG, '21.75') + '.',
      'The first $17.50 of the payment takes the balance to zero. The other ' + E('21.75', NEG, '17.50', '=', '4.25') + ' takes it below zero, to ' + bal(-4.25, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeDecimal(ctl, 'Balance after the payment:', ctx, { pre: '$' });
      return decCtl(ans, -4.25, '−4.25', is => {
        if (is(4.25)) return 'The size is right, but check the sign. The payment of $21.75 is more than the $17.50 in the account. Does the balance end above zero or below it?';
        if (is(-39.25)) return 'That adds 17.50 and 21.75 and makes the answer negative. The balance starts at $17.50, to the right of zero, so only part of the payment goes below zero.';
        if (is(39.25)) return 'That is ' + E('17.50', '+', '21.75') + '. A payment out of the account is a jump to the left.';
        if (is(-34.25)) return 'That takes the payment from the first balance, ' + bal(-12.5, '.') + ' The $30 deposit came first, so start from $17.50.';
        return 'Start at $17.50 and jump 21.75 to the left. How much of the payment is left once the balance reaches zero?';
      }, () => E('17.50', NEG, '21.75', '=', '−4.25') + '. The payment is $4.25 more than was in the account, so the account is overdrawn.',
      () => p1.hop.update({ jumps: [{ from: -50, to: 70 }, { from: 70, to: -17, lvl: 1 }] }));
    }
  },
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(BANK, { start: -50 }), ctx);
    const ans = makeDecimal(ctl, 'Balance after the deposit:', ctx, { pre: '$' });
    return decCtl(ans, 17.5, '17.50', is => {
      if (is(42.5)) return 'That is ' + E('12.50', '+', 30) + '. The account starts $12.50 below zero, so part of the deposit only pays off what is owed.';
      if (is(-42.5)) return 'That adds 12.50 and 30 and keeps the negative sign. A deposit is a jump to the right, so the balance goes up from ' + bal(-12.5, '.');
      if (is(-17.5)) return 'The size is right, but check the sign. The deposit is bigger than the amount owed. Does the balance end above zero or below it?';
      return 'Start at ' + bal(-12.5) + ' and jump 30 to the right. How much of the $30 is left once the balance is back to zero?';
    }, () => E('−12.50', '+', 30, '=', '17.50') + '. $12.50 of the deposit clears the debt and $17.50 is left.',
    () => hop.update({ jumps: [{ from: -50, to: 70 }] }), {
      hop, recap: () => 'After the deposit the balance is $17.50.'
    });
  }
},

/* 13 */ {
  prompt: 'Work out ' + E(-3.25, '+', 1.5) + '.',
  sub: 'Each step on this line is 0.25. The line does not show where the sum starts.',
  why: () => whyBox(hopPic(line(QDEC, { start: -13, jumps: [{ from: -13, to: -7 }] })), 26, [
    'Start at ' + t(-3.25) + ' and jump 1.5 to the right, towards zero.',
    'It is 3.25 back to zero and the jump is only 1.5 long, so it stops ' + E(3.25, NEG, 1.5, '=', 1.75) + ' short of zero, at ' + t(-1.75, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, QDEC, ctx);
    const ans = makeDecimal(ctl, E(-3.25, '+', 1.5, '='), ctx);
    return decCtl(ans, -1.75, dn(-1.75), is => {
      if (is(-4.75)) return 'That adds the sizes, 3.25 and 1.5, and keeps the negative sign. Adding 1.5 is a jump to the right, towards zero. Can the answer be further left than ' + t(-3.25, '?');
      if (is(1.75)) return 'The size is right, but check the sign. A jump of 1.5 to the right from ' + t(-3.25) + ' is not long enough to reach zero.';
      if (is(4.75)) return 'That is ' + E(3.25, '+', 1.5) + '. This sum starts at ' + t(-3.25, ',') + ' to the left of zero.';
      if (is(-3.1) || is(-3.4)) return 'Line up the place values. 1.5 is 1.50: 1 one and 5 tenths, not 15 hundredths.';
      return 'Start at ' + t(-3.25) + ' and jump 1.5 to the right, towards zero. Does the jump reach zero? Where does it end?';
    }, () => E(-3.25, '+', 1.5, '=', -1.75) + '. The jump of 1.5 goes towards zero but does not reach it.',
    () => hop.update({ start: -13, jumps: [{ from: -13, to: -7 }] }));
  }
},

/* 14 */ {
  prompt: 'Work out ' + E(-0.8, NEG, -1.3) + '.',
  sub: 'Subtracting a negative number is adding its opposite.',
  why: () => whyBox(hopPic(line(TENTH, { start: -8, jumps: [{ from: -8, to: 5 }] })), 26, [
    'The opposite of ' + t(-1.3) + ' is 1.3, so ' + E(-0.8, NEG, -1.3, '=', -0.8, '+', 1.3) + '.',
    'The jump of 1.3 to the right uses 0.8 to reach zero. That leaves ' + E(1.3, NEG, 0.8, '=', 0.5) + ' past zero.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, E(-0.8, NEG, -1.3, '='), ctx);
    return decCtl(ans, 0.5, '0.5', is => {
      if (is(-2.1)) return 'That is ' + E(-0.8, NEG, 1.3) + ', a jump of 1.3 to the left. Here it is ' + t(-1.3) + ' that is being subtracted, and that is the same as adding 1.3.';
      if (is(-0.5)) return 'The size is right, but check the sign. Adding 1.3 is a jump to the right, and it is longer than the 0.8 back to zero.';
      if (is(2.1)) return 'That is ' + E(0.8, '+', 1.3) + '. This sum starts at ' + t(-0.8, ',') + ' to the left of zero.';
      return 'Write it as an addition: ' + E(-0.8, '+', 1.3) + '. How much of the jump of 1.3 is left once it reaches zero?';
    }, () => E(-0.8, NEG, -1.3, '=', -0.8, '+', 1.3, '=', 0.5) + '.');
  }
},

/* 15 */ {
  prompt: 'The numbers in ' + E(-2.7, '+', 4.5, '+', -1.3) + ' can be added in any order. Add the two negative numbers first, then work out the whole sum.',
  why: () => whyBox(hopPic({ lo: -5, hi: 2, den: 10, step: 5, lab: 10, as: 'dec', start: -27, jumps: [{ from: -27, to: -40 }, { from: -40, to: 5, lvl: 1 }] }), 26, [
    'The two negative numbers make a whole number: ' + E(-2.7, '+', -1.3, '=', -4) + '.',
    'Then ' + E(-4, '+', 4.5, '=', 0.5) + '. In the order written it is ' + E(-2.7, '+', 4.5, '=', 1.8) + ', then ' + E(1.8, '+', -1.3, '=', 0.5) + ': the same answer with harder steps.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, E(-2.7, '+', 4.5, '+', -1.3, '='), ctx);
    return decCtl(ans, 0.5, '0.5', is => {
      if (is(8.5)) return 'That adds all three sizes. Two of the numbers are negative: ' + t(-2.7) + ' and ' + t(-1.3) + ' are jumps to the left.';
      if (is(-0.5)) return 'The size is right, but check the sign. Is the jump of 4.5 to the right longer or shorter than the two jumps to the left put together?';
      if (is(-4)) return 'That is the two negative numbers added together. Now add 4.5 to it.';
      if (is(-8.5)) return 'That adds all three sizes and makes the answer negative. The 4.5 is positive: it is a jump to the right.';
      if (is(3.1)) return 'That adds 1.3 at the end. The last number is ' + t(-1.3, ',') + ' a jump to the left.';
      return 'Add the two negative numbers first: ' + E(-2.7, '+', -1.3) + '. Their sizes make a whole number. Then add 4.5.';
    }, () => E(-2.7, '+', -1.3, '=', -4) + ', and ' + E(-4, '+', 4.5, '=', 0.5) + '. The two negative numbers make a whole number, so the last step is easy.');
  }
},

/* 16 */ {
  prompt: 'Work out ' + E([3, 5], '+', [-1, 4], '+', [2, 5]) + '. Add the fifths first.',
  why: () => whyBox(hopPic({ lo: 0, hi: 1, den: 20, start: 12, jumps: [{ from: 12, to: 20 }, { from: 20, to: 15, lvl: 1 }] }), 26, [
    'The two fractions in fifths make a whole number: ' + E([3, 5], '+', [2, 5], '=', 1) + '.',
    'Then ' + E(1, '+', [-1, 4], '=', [3, 4]) + '. Adding in a different order meant the fifths never had to be changed into twentieths.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, E([3, 5], '+', [-1, 4], '+', [2, 5], '='), ctx);
    return fracCtl(bl, [3, 4], {
      any: true,
      own(is) {
        if (is(4, 14)) return 'That adds the numerators and adds the denominators. Fifths and quarters are different sizes. Add the two fractions in fifths first, then add ' + F(-1, 4, '.');
        if (is(5, 4)) return 'That adds ' + F(1, 4, '.') + ' The middle number is ' + F(-1, 4, ',') + ' a jump to the left.';
        if (is(1, 1)) return 'That is the two fractions in fifths added together. Now add ' + F(-1, 4) + ' to it.';
        if (is(-3, 4)) return 'The size is right, but check the sign. The fifths make more than ' + F(1, 4, ',') + ' so the jump to the left does not reach zero.';
        return null;
      },
      hint: 'Add the fifths first: ' + E([3, 5], '+', [2, 5]) + ' makes a whole number. Then add ' + F(-1, 4) + ' to it.'
    }, () => E([3, 5], '+', [2, 5], '=', 1) + ', and ' + E(1, '+', [-1, 4], '=', [3, 4]) + '. The fifths make a whole number, so the last step is easy.');
  }
},

/* 17 */ {
  prompt: 'What is ' + E([-1, 4], '+', [1, 2]) + '? Three students explain. Agree or disagree with each one.',
  why: () => whyBox(hopPic(line(QUART1, { start: -1, jumps: [{ from: -1, to: 1 }] })), 26, [
    F(1, 2) + ' is 2 quarters. Start at ' + F(-1, 4) + ' and jump 2 quarters to the right: one reaches zero and the other goes past it, to ' + F(1, 4, '.'),
    F(-3, 4) + ' is ' + E([-1, 4], '+', [-1, 2]) + ', a jump to the left. The sign of the ' + F(1, 4) + ' does not pass to the ' + F(1, 2, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + F(-3, 4, '.') + ' ' + E([1, 4], '+', [1, 2], '=', [3, 4]) + ', then keep the negative.”', agree: false,
        hint: 'Adding ' + F(1, 2) + ' is a jump to the right from ' + F(-1, 4, '.') + ' Can that land further left than ' + F(-1, 4, '?'), why: 'Adding the sizes and keeping the sign gives ' + E([-1, 4], '+', [-1, 2]) + ', a different sum.' },
      { who: who[1], say: '“' + F(1, 4, '.') + ' Start at ' + F(-1, 4) + ' and jump two quarters to the right.”', agree: true,
        hint: F(1, 2) + ' is 2 quarters. Picture ' + F(-1, 4) + ' on a line marked in quarters. Which way is the jump when you add a positive number?', why: 'One quarter reaches zero and the other goes past it.' },
      { who: who[2], say: '“' + F(1, 4, '.') + ' It is the same as ' + E([1, 2], NEG, [1, 4]) + '.”', agree: true,
        hint: 'Numbers can be added in any order, so ' + E([-1, 4], '+', [1, 2]) + ' equals ' + E([1, 2], '+', [-1, 4]) + '. What does adding ' + F(-1, 4) + ' do?', why: 'In the other order it is ' + E([1, 2], '+', [-1, 4]) + ', and adding ' + F(-1, 4) + ' is subtracting ' + F(1, 4, '.') }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam have it. ' + E([-1, 4], '+', [1, 2], '=', [1, 4]) + ': only the ' + F(1, 4) + ' is negative, so the ' + F(1, 2) + ' is a jump to the right.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Same line, smaller steps'], [4, 'Fractions'], [10, 'Decimals and money'], [14, 'Quick ways']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Negative fractions and decimals follow the same number line rules as integers.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art">' + s + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(E(-0.6, '+', -0.3)) + '<span>The number line rules for integers work for every fraction and decimal: adding a negative number is a jump to the left.</span></li>' +
    '<li>' + art(E([1, 4], NEG, [5, 8])) + '<span>Find a common denominator first, then follow the signs: ' + E([2, 8], NEG, [5, 8], '=', [-3, 8]) + '.</span></li>' +
    '<li>' + art(E(-0.8, NEG, -1.3)) + '<span>Subtracting a negative number is adding its opposite: ' + E(-0.8, '+', 1.3, '=', 0.5) + '.</span></li>' +
    '<li>' + art(E(-2.7, '+', -1.3)) + '<span>Regroup to add the numbers that go together, such as two decimals that make a whole number.</span></li></ul>'));
}
