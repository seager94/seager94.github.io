/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="cf-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="cf-nw">' + f + after + '</span>' : f;
};
// A mixed numeral in a line of text: w and a over b.
const mixed = (w, a, b, after) => '<span class="cf-nw" role="img" aria-label="' + w + ' and ' + a + ' over ' + b + '"><span class="cf-ld">' + w + '</span>' +
  '<span class="cf-fr"><span>' + a + '</span><span>' + b + '</span></span>' + (after || '') + '</span>';
// A short calculation that must stay on one line: non-breaking spaces as well as nowrap, because the balanced prompt can split a nowrap span.
const nw = s => '<span class="cf-nw">' + s.replace(/ (?![^<]*>)/g, '\u00a0') + '</span>';
// k tenths as a decimal: 3 is 0.3, 12 is 1.2, 10 is 1.
const tenths = k => k % 10 === 0 ? String(k / 10) : (k / 10).toFixed(1);

/* ---------- components (from the four lessons of the unit) ---------- */
function makeChoices(host, items, ctx) {
  const wrap = h('<div class="choices" role="group"></div>');
  const btns = items.map(html => {
    const b = h('<button type="button" class="choice" aria-pressed="false">' + html + '</button>');
    b.onclick = () => {
      btns.forEach(x => x.setAttribute('aria-pressed', x === b));
      btns.forEach(x => x.classList.remove('bad', 'good'));
      ctx.touch(true);
    };
    wrap.append(b);
    return b;
  });
  host.append(wrap);
  return {
    wrap,
    sel: () => btns.map((b, i) => b.getAttribute('aria-pressed') === 'true' ? i : -1).filter(i => i >= 0),
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

// A whole-number answer. raw() is what was typed, to spot a fraction or a decimal in a whole-number box.
function makeAnswer(host, label, ctx, unit) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="7">' +
    (unit ? '<span class="cf-unit">' + unit + '</span>' : '') + '</div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; },
    raw: () => inp.value.trim().replace(/\s+/g, ' '),
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const COUNT = 'Type a whole number, using digits only.';

// A typed decimal. It is read as a number, so 0.5, .5 and 0.50 are the same answer: is(want) compares to within 0.000000001.
function makeDecimal(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cf-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8"></span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const value = () => { const v = inp.value.replace(/\s+/g, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? parseFloat(v) : NaN; };
  return {
    value,
    is: want => Math.abs(value() - want) < 1e-9,
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const DEC = 'Type a number using digits, with a decimal point if it needs one, like 0.75.';
// The controller for a question with one typed decimal.
// o: { want, wrong(v, is): this question's feedback for a wrong number (is(x) tests v against x), hint: the fallback, win, onwin }
function decCtl(ans, o) {
  return {
    check() {
      if (ans.is(o.want)) return true;
      ans.mark('bad');
      const v = ans.value();
      if (isNaN(v)) return DEC;
      return (o.wrong && o.wrong(v, x => Math.abs(v - x) < 1e-9)) || o.hint;
    },
    win: o.win,
    won() { ans.mark('good'); ans.lock(); if (o.onwin) o.onwin(); },
    solve() { ans.set(String(o.want)); }
  };
}

// Whole-number boxes inside a line of text: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer cf-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim(); return /^\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// A fraction typed as two boxes: numerator over denominator.
const FBX = '<span class="cf-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
const WHOLE = 'Type a whole number in each box, using digits only.';
const SWAP = 'The two numbers are the wrong way round. The numerator, which counts the parts, goes on top. The denominator, which names the size of the part, goes on the bottom.';

// Marks a fraction typed as two boxes. want: [a, b], exact. o: { own(a, b): this question's feedback, equal: feedback for an equal fraction
// that is not the one wanted, hint: the fallback, any: true to accept every equivalent fraction }
function gradeFrac(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (a === want[0] && b === want[1]) return true;
  if (o.any && b !== 0 && a * want[1] === b * want[0]) return true;
  if (b === 0) { bl.mark('bad', [1]); return 'The denominator counts the equal parts in the whole. It cannot be 0.'; }
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0]) return SWAP;
  if (a * want[1] === b * want[0] && o.equal) return o.equal;
  return o.hint;
}

// A mixed numeral typed as a whole-number box and two fraction boxes.
const MNAMES = ['Whole number', 'Numerator, the top number', 'Denominator, the bottom number'];
const makeMixed = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>{}' + FBX, ctx, MNAMES);
// Marks it. want: [whole, a, b]. Any equivalent fraction part is right, as long as it is less than 1.
// o: { own(w, a, b): this question's feedback, regroup: feedback for the right amount with a fraction part of 1 or more, hint: the fallback }
function gradeMixed(bl, want, o) {
  const [w, a, b] = bl.vals();
  if (isNaN(w) || isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (b === 0) { bl.mark('bad', [2]); return 'The denominator counts the equal parts in one whole. It cannot be 0.'; }
  const fracOk = a * want[2] === b * want[1];
  if (w === want[0] && fracOk) return true;
  bl.mark('bad', w === want[0] ? [1, 2] : fracOk ? [0] : null);
  const own = o.own && o.own(w, a, b);
  if (own) return own;
  if ((w * b + a) * want[2] === (want[0] * want[2] + want[1]) * b) return o.regroup;
  return o.hint;
}

// A stacked fraction inside a drawing.
function svgFr(x, y, a, b) {
  const w = Math.max(String(a).length, String(b).length) * 4.6 + 4;
  return '<g class="cf-sf"><text x="' + x + '" y="' + (y - 4) + '" text-anchor="middle">' + a + '</text>' +
    '<line x1="' + (x - w) + '" y1="' + y + '" x2="' + (x + w) + '" y2="' + y + '"/><text x="' + x + '" y="' + (y + 15) + '" text-anchor="middle">' + b + '</text></g>';
}

// Fraction strips stacked in a wall, so equal amounts end at the same place.
// rows: [{ n: equal parts, k: parts shaded from the left, cuts: c (each part cut into c smaller parts, dashed),
//          lab: [a, b] or '' (the fraction beside the strip; default k over n), cap: text under it }]
const SW = 360, RH = 42;
function wallSvg(rows) {
  const L = 8, R = 50;
  let y = 6, s = '';
  const say = [];
  rows.forEach(r => {
    const c = r.cuts || 1, m = r.n * c, w = SW / m, on = r.k * c;
    for (let j = 0; j < m; j++) s += '<rect class="cf-p' + (j < on ? ' on' : '') + '" x="' + (L + j * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
    for (let j = 1; j < m; j++) {
      const X = (L + j * w).toFixed(2);
      s += '<line class="' + (j % c === 0 ? 'cf-b' : 'cf-cut') + '" x1="' + X + '" y1="' + y + '" x2="' + X + '" y2="' + (y + RH) + '"/>';
    }
    s += '<rect class="cf-o" x="' + L + '" y="' + y + '" width="' + SW + '" height="' + RH + '" rx="3"/>';
    const lab = r.lab === undefined ? [r.k, r.n] : r.lab;
    if (lab) s += svgFr(L + SW + R / 2 + 2, y + RH / 2 + 1, lab[0], lab[1]);
    if (r.cap) s += '<text class="cf-cap" x="' + (L + SW / 2) + '" y="' + (y + RH + 16) + '" text-anchor="middle">' + r.cap + '</text>';
    say.push('a strip of ' + m + ' equal parts with ' + on + ' shaded' + (r.cap ? ', ' + r.cap : ''));
    y += RH + (r.cap ? 22 : 0) + 16;
  });
  return '<svg class="cf-wall" viewBox="0 0 ' + (L + SW + R) + ' ' + (y - 10) + '" role="img" aria-label="' + say.join('. ') + '">' + s + '</svg>';
}
const wallPic = rows => '<div class="cf-wallbox">' + wallSvg(rows) + '</div>';

// adding-fractions: a rectangle cut into columns by one denominator and rows by the other, so every small part is the same size.
// o: { cols, rows, parts: [{ by: 'col' (the first k columns), 'row' (the first k rows) or 'cell' (k small parts, counted down each column in turn, after the first `from`),
//      k, from, cls: 'p2' for the second amount (purple) }], dash: 'row' or 'col' (those cuts drawn dashed), cap: HTML under the rectangle }
const RW = 150, RT = 108;
function sumSvg(o) {
  const cw = RW / o.cols, ch = RT / o.rows, parts = o.parts || [];
  let s = '';
  for (let c = 0; c < o.cols; c++) for (let r = 0; r < o.rows; r++) {
    const idx = c * o.rows + r;
    let cls = '';
    parts.forEach(p => {
      const from = p.from || 0;
      if (p.by === 'col' ? c < p.k : p.by === 'row' ? r < p.k : idx >= from && idx < from + p.k) cls = p.cls ? ' ' + p.cls : ' on';
    });
    s += '<rect class="cf-rc' + cls + '" x="' + (3 + c * cw).toFixed(2) + '" y="' + (3 + r * ch).toFixed(2) + '" width="' + cw.toFixed(2) + '" height="' + ch.toFixed(2) + '"/>';
  }
  for (let c = 1; c < o.cols; c++) s += '<line class="' + (o.dash === 'col' ? 'cf-rd' : 'cf-rl') + '" x1="' + (3 + c * cw).toFixed(2) + '" y1="3" x2="' + (3 + c * cw).toFixed(2) + '" y2="' + (3 + RT) + '"/>';
  for (let r = 1; r < o.rows; r++) s += '<line class="' + (o.dash === 'row' ? 'cf-rd' : 'cf-rl') + '" x1="3" y1="' + (3 + r * ch).toFixed(2) + '" x2="' + (3 + RW) + '" y2="' + (3 + r * ch).toFixed(2) + '"/>';
  s += '<rect class="cf-ro" x="3" y="3" width="' + RW + '" height="' + RT + '" rx="2"/>';
  const say = parts.map(p => (p.by === 'col' ? plural(p.k, 'column') : p.by === 'row' ? plural(p.k, 'row') : plural(p.k, 'small part')) + ' shaded ' + (p.cls ? 'purple' : 'yellow')).join(', ');
  return '<svg viewBox="0 0 ' + (RW + 6) + ' ' + (RT + 6) + '" role="img" aria-label="A rectangle cut into ' + o.cols + ' columns and ' + o.rows + ' rows, making ' + o.cols * o.rows + ' equal parts' + (say ? ': ' + say : '') + '">' + s + '</svg>';
}
// multiplying-fractions: the first c columns are yellow (one fraction), the first r rows are striped purple (the other), and a thick outline goes round the overlap.
function ovSvg(o) {
  const cw = RW / o.cols, ch = RT / o.rows, yw = o.c * cw, hh = o.r * ch, f = v => v.toFixed(2);
  let s = '';
  for (let i = 0; i < o.cols; i++) s += '<rect class="cf-rc' + (i < o.c ? ' on' : '') + '" x="' + f(3 + i * cw) + '" y="3" width="' + f(cw) + '" height="' + RT + '"/>';
  for (let t = -hh + 4; t < RW; t += 8) {
    const x1 = Math.max(t, 0), x2 = Math.min(RW, t + hh);
    if (x2 > x1) s += '<line class="cf-rh" x1="' + f(3 + x1) + '" y1="' + f(3 + x1 - t) + '" x2="' + f(3 + x2) + '" y2="' + f(3 + x2 - t) + '"/>';
  }
  for (let i = 1; i < o.cols; i++) s += '<line class="cf-rl" x1="' + f(3 + i * cw) + '" y1="3" x2="' + f(3 + i * cw) + '" y2="' + (3 + RT) + '"/>';
  for (let j = 1; j < o.rows; j++) s += '<line class="cf-rl" x1="3" y1="' + f(3 + j * ch) + '" x2="' + (3 + RW) + '" y2="' + f(3 + j * ch) + '"/>';
  s += '<rect class="cf-ro" x="3" y="3" width="' + RW + '" height="' + RT + '" rx="2"/><rect class="cf-rov" x="3" y="3" width="' + f(yw) + '" height="' + f(hh) + '"/>';
  return '<svg viewBox="0 0 ' + (RW + 6) + ' ' + (RT + 6) + '" role="img" aria-label="A rectangle cut into ' + plural(o.cols, 'column') + ' and ' + plural(o.rows, 'row') + '. ' +
    plural(o.c, 'column') + ' are yellow and ' + plural(o.r, 'row') + ' are striped. ' + o.c * o.r + ' of the ' + o.cols * o.rows + ' pieces are both.">' + s + '</svg>';
}
// A row of rectangles with signs between them: [rectangle, '+', rectangle, '=', rectangle]. An item with ov: true is drawn as an overlap rectangle.
const rectHTML = items => items.map(it => typeof it === 'string' ? '<span class="cf-op m">' + it + '</span>'
  : '<figure class="cf-rect">' + (it.ov ? ovSvg(it) : sumSvg(it)) + (it.cap ? '<figcaption>' + it.cap + '</figcaption>' : '') + '</figure>').join('');
const rectPic = items => '<div class="cf-rects">' + rectHTML(items) + '</div>';
const first = (cols, rows, k, cap) => ({ cols, rows, parts: [{ by: 'col', k }], dash: 'row', cap });
const second = (cols, rows, k, cap) => ({ cols, rows, parts: [{ by: 'row', k, cls: 'p2' }], dash: 'col', cap });
const both = (cols, rows, a, b, cap) => ({ cols, rows, parts: [{ by: 'cell', from: 0, k: a }, { by: 'cell', from: a, k: b, cls: 'p2' }], cap });

// multiplying-and-dividing-decimals: the hundred grid as a square 1 wide and 1 high, with a block w columns wide and h rows high shaded from the top left corner.
const GC = 20, GL = 38, GT = 24;
function gridPic(o) {
  let s = '';
  for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
    s += '<rect class="cf-gc' + (c < o.w && r < o.h ? ' on' : '') + '" x="' + (GL + c * GC) + '" y="' + (GT + r * GC) + '" width="' + GC + '" height="' + GC + '"/>';
  }
  const xe = GL + o.w * GC, ye = GT + o.h * GC;
  s += '<rect class="cf-go" x="' + GL + '" y="' + GT + '" width="200" height="200" rx="2"/><rect class="cf-blk" x="' + GL + '" y="' + GT + '" width="' + o.w * GC + '" height="' + o.h * GC + '"/>' +
    '<path class="cf-dim" d="M' + GL + ' ' + (GT - 4) + 'v-4H' + xe + 'v4M' + (GL - 4) + ' ' + GT + 'h-4V' + ye + 'h4"/>' +
    '<text class="cf-dt" x="' + (GL + xe) / 2 + '" y="' + (GT - 11) + '" text-anchor="middle">' + tenths(o.w) + '</text>' +
    '<text class="cf-dt" x="' + (GL - 11) + '" y="' + ((GT + ye) / 2 + 5) + '" text-anchor="end">' + tenths(o.h) + '</text>';
  return '<div class="cf-grid"><svg viewBox="0 0 ' + (GL + 204) + ' ' + (GT + 204) + '" role="img" aria-label="A square cut into 10 columns and 10 rows. A block ' + plural(o.w, 'column') + ' wide and ' +
    plural(o.h, 'row') + ' high is shaded from the top left corner.">' + s + '</svg></div>';
}

// dividing-fractions and the decimals lesson: "how many fit" on a number line from 0. A yellow strip for the amount, cut by equal numbered jumps.
// o: { hi: the whole number at the right end, den: steps in one whole, step: steps in one jump, amt: steps in the amount (default: the whole line),
//      n: jumps drawn, end: a label under the end of the amount }
const FX0 = 30, FX1 = 450, FY = 64;
function fitPic(o) {
  const N = o.hi * o.den, X = k => FX0 + k / N * (FX1 - FX0), amt = o.amt || N, n = o.n || 0, f = v => v.toFixed(1), H = FY + (o.end ? 56 : 36);
  let s = '<rect class="cf-amt" x="' + FX0 + '" y="' + (FY - 16) + '" width="' + f(X(amt) - FX0) + '" height="16"/>';
  s += '<line class="cf-ax" x1="' + FX0 + '" y1="' + FY + '" x2="' + (FX1 + 14) + '" y2="' + FY + '"/>';
  for (let k = 0; k <= N; k++) {
    const big = k % o.den === 0;
    s += '<line class="cf-tk' + (big ? '' : ' s') + '" x1="' + f(X(k)) + '" y1="' + (FY - (big ? 16 : 0)) + '" x2="' + f(X(k)) + '" y2="' + (FY + (big ? 10 : 6)) + '"/>';
    if (big) s += '<text class="cf-int" x="' + f(X(k)) + '" y="' + (FY + 29) + '" text-anchor="middle">' + k / o.den + '</text>';
  }
  if (o.end) {
    s += '<line class="cf-el" x1="' + f(X(amt)) + '" y1="' + (FY + 6) + '" x2="' + f(X(amt)) + '" y2="' + (FY + 36) + '"/>' +
      '<text class="cf-int" x="' + f(X(amt)) + '" y="' + (FY + 52) + '" text-anchor="middle">' + o.end + '</text>';
  }
  for (let j = 0; j < n; j++) {
    const xa = X(j * o.step), xb = X((j + 1) * o.step), xm = (xa + xb) / 2;
    s += '<path class="cf-jump" d="M' + f(xa) + ' ' + (FY - 18) + 'Q' + f(xm) + ' ' + (FY - 50) + ' ' + f(xb) + ' ' + (FY - 18) + '"/>' +
      '<line class="cf-jc" x1="' + f(xb) + '" y1="' + (FY - 18) + '" x2="' + f(xb) + '" y2="' + FY + '"/>' +
      '<text class="cf-num" x="' + f(xm) + '" y="' + (FY - 40) + '" text-anchor="middle">' + (j + 1) + '</text>';
  }
  return '<div class="cf-fitbox"><svg class="cf-fit" viewBox="0 0 480 ' + H + '" role="img" aria-label="A number line from 0 to ' + o.hi + ' with ' + o.den +
    ' equal steps in each whole. A strip from 0 covers ' + amt + ' steps. ' + plural(n, 'jump') + ' drawn from 0, each ' + plural(o.step, 'step') + ' long.">' + s + '</svg></div>';
}

// A picture on a card that can be redrawn when the question is answered.
function makePic(stage, html) {
  const box = h('<div class="cf-pic">' + html + '</div>');
  stage.append(box);
  return { set(next) { box.innerHTML = next; }, mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); } };
}

// Why? panels: the question's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="cf-wy"><div class="cf-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cf-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- questions ---------- */
const AF = 'adding-fractions', MF = 'multiplying-fractions', DF = 'dividing-fractions', MD = 'multiplying-and-dividing-decimals';
const THIRD = cap => first(3, 4, 1, cap), QUARTER = cap => second(3, 4, 1, cap);
const SUM = [THIRD(fr(1, 3)), '+', QUARTER(fr(1, 4)), '=', both(3, 4, 4, 3, fr(7, 12))];
const QUARTERS = n => ({ hi: 3, den: 4, step: 1, n });
const ROPE = cap => [{ n: 4, k: 3, lab: '', cap }];

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Calculating with fractions and decimals',
  sub: 'There are 10 questions, mixed from Adding and subtracting fractions, Multiplying fractions, Dividing fractions, and Multiplying and dividing decimals. For each one, decide which operation it needs. After two tries, the check shows the answer and moves on.'
},

/* 1: adding with different denominators (adding tops and bottoms gives 2/7) */ {
  from: AF,
  prompt: 'Add ' + nw(fr(1, 3) + ' + ' + fr(1, 4) + '.'),
  sub: 'The first rectangle shows one third. The second shows one quarter.',
  why: () => whyBox(rectPic(SUM), 22, [
    'Cut both ways, the rectangle has 12 equal parts. ' + fr(1, 3) + ' is 4 of them and ' + fr(1, 4) + ' is 3 of them.',
    nw(fr(4, 12) + ' + ' + fr(3, 12) + ' = ' + fr(7, 12) + '.') + ' The parts stay twelfths, so only the numerators are added.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, rectPic([THIRD(fr(1, 3)), '+', QUARTER(fr(1, 4))]));
    const bl = makeFrac(ctl, nw(fr(1, 3) + ' + ' + fr(1, 4) + ' ='), ctx);
    return {
      check() {
        return gradeFrac(bl, [7, 12], {
          any: true,
          own(a, b) {
            if (a === 2 && b === 7) return 'That adds the numerators and adds the denominators. But ' + fr(2, 7) + ' is less than ' + fr(1, 3, ',') + ' and adding ' + fr(1, 4) + ' cannot make ' + fr(1, 3) + ' smaller. Write both fractions in same-size parts first.';
            if (a === 1 && b === 12) return 'That is ' + nw(fr(1, 3) + ' × ' + fr(1, 4) + ',') + ' which multiplies. To add, write both fractions in twelfths, then add the numerators.';
            if (a === 2 && b === 12) return 'Twelfths are the right size of part. But ' + fr(1, 3) + ' is more than 1 twelfth, and so is ' + fr(1, 4, '.') + ' How many twelfths is each one?';
            if (b === 12) return 'Twelfths are the right size of part. Write ' + fr(1, 3) + ' and ' + fr(1, 4) + ' in twelfths, then add the two numerators.';
            if (a === 7) return 'Check the denominator. When thirds and quarters are cut into parts of the same size, how many parts make one whole?';
          },
          hint: 'Thirds and quarters are different sizes. Write both fractions with a common denominator, then add the numerators.'
        });
      },
      win: () => fr(7, 12, '.') + ' In twelfths, ' + nw(fr(4, 12) + ' + ' + fr(3, 12) + ' = ' + fr(7, 12) + '.'),
      won() { bl.mark('good'); bl.lock(); pic.set(rectPic(SUM)); },
      solve() { bl.set([7, 12]); }
    };
  }
},

/* 2: multiplying two fractions, in simplest form */ {
  from: MF,
  prompt: 'Work out ' + nw(fr(2, 5) + ' × ' + fr(3, 4)) + ' in simplest form.',
  why: () => whyBox(rectPic([{ ov: true, cols: 5, rows: 4, c: 2, r: 3 }]), 10, [
    'The overlap has ' + mx('2 × 3 = 6') + ' pieces, and the whole rectangle has ' + mx('5 × 4 = 20') + ' pieces: ' + fr(6, 20, '.'),
    'Divide both numbers by 2: ' + nw(fr(6, 20) + ' = ' + fr(3, 10) + '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, nw(fr(2, 5) + ' × ' + fr(3, 4) + ' ='), ctx);
    return {
      check() {
        return gradeFrac(bl, [3, 10], {
          own(a, b) {
            if (a === 23 && b === 20) return 'That is ' + nw(fr(2, 5) + ' + ' + fr(3, 4) + ',') + ' which adds. Multiplying does not need a common denominator: multiply the numerators, and multiply the denominators.';
            if (a === 5 && b === 9) return 'That adds the numerators and adds the denominators. To multiply, multiply the numerators, and multiply the denominators.';
            if (a === 8 && b === 15) return 'That is ' + nw(fr(2, 5) + ' ÷ ' + fr(3, 4) + ',') + ' which divides. To multiply, do not turn either fraction upside down.';
            if (a === 6 && b === 9) return 'The numerator is ' + mx('2 × 3') + ', which multiplies. Do the same to the denominators: do not add them.';
            if (a === 5 && b === 20) return 'The denominator is ' + mx('5 × 4') + ', which multiplies. Do the same to the numerators: do not add them.';
          },
          equal: 'That is the right amount, but it is not in simplest form. Divide the numerator and the denominator by a common factor.',
          hint: 'To multiply fractions, multiply the numerators, and multiply the denominators. Then simplify.'
        });
      },
      win: () => fr(3, 10, '.') + ' ' + nw(fr(2, 5) + ' × ' + fr(3, 4) + ' = ' + fr(6, 20) + ',') + ' and dividing both numbers by 2 gives ' + fr(3, 10, '.'),
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([3, 10]); }
    };
  }
},

/* 3: a whole number divided by a unit fraction (multiplying gives 3/4) */ {
  from: DF,
  prompt: 'Work out ' + nw('3 ÷ ' + fr(1, 4) + '.'),
  sub: 'The yellow strip is 3. Each small step on the line is one quarter.',
  why: () => whyBox(fitPic(QUARTERS(12)), 22, [
    'Dividing asks how many quarters fit in 3. Four quarters fit in each whole, and there are 3 wholes.',
    mx('3 × 4 = 12') + ', so ' + nw('3 ÷ ' + fr(1, 4) + ' = 12.') + ' The answer is bigger than 3, because a quarter is smaller than 1.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, fitPic(QUARTERS(0)));
    const ans = makeAnswer(ctl, nw('3 ÷ ' + fr(1, 4) + ' ='), ctx);
    return {
      check() {
        const v = ans.value(), raw = ans.raw();
        if (v === 12) return true;
        ans.mark('bad');
        if (['3/4', '0.75', '.75'].includes(raw)) return 'That is ' + nw('3 × ' + fr(1, 4) + ',') + ' a quarter of 3. Dividing asks a different question: how many quarters fit in 3?';
        if (['1/12', '4/3', '1 1/3'].includes(raw)) return 'The answer is a count of how many quarters fit in 3, and more than one quarter fits in every whole.';
        if (isNaN(v)) return COUNT;
        if (v === 4) return '4 quarters fit in one whole. The strip is 3 wholes long.';
        if (v === 7) return '7 is ' + mx('3 + 4') + ', which adds. Four quarters fit in each whole, and there are 3 wholes.';
        if (v <= 3) return 'A quarter is smaller than 1, so more than one fits in each whole. The count must be more than 3.';
        return 'Count the quarters along the strip: how many fit in one whole, and how many wholes are there?';
      },
      win: () => '12. Four quarters fit in each whole, so ' + nw('3 ÷ ' + fr(1, 4) + ' = ') + mx('3 × 4 = 12') + '.',
      won() { ans.mark('good'); ans.lock(); pic.set(fitPic(QUARTERS(12))); },
      solve() { ans.set('12'); }
    };
  }
},

/* 4: tenths times tenths (one decimal place gives 1.8) */ {
  from: MD,
  prompt: 'What is ' + nw('0.6 × 0.3?'),
  why: () => whyBox(gridPic({ w: 6, h: 3 }), 11, [
    'A block 6 columns wide and 3 rows high covers ' + mx('6 × 3 = 18') + ' cells of the hundred grid.',
    'Each cell is 1 hundredth, so ' + mx('0.6 × 0.3 = 0.18') + '. Tenths times tenths are hundredths, and the answer is smaller than 0.6.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, mx('0.6 × 0.3 ='), ctx);
    return decCtl(ans, {
      want: 0.18,
      wrong(v, is) {
        if (is(1.8)) return '1.8 is bigger than 0.6. Multiplying 0.6 by a number less than 1 gives less than 0.6. Picture the block on a hundred grid: what is each cell worth?';
        if (is(0.9)) return '0.9 is ' + mx('0.6 + 0.3') + ', which adds. Multiplying gives the block of cells where 6 columns and 3 rows cross on a hundred grid.';
        if (is(18)) return '18 is ' + mx('6 × 3') + '. Both numbers here are less than 1, so the answer is less than 1.';
        if (is(0.018)) return '0.018 is 18 thousandths. Tenths times tenths are not thousandths: picture the block on a hundred grid.';
        if (is(2)) return '2 is ' + mx('0.6 ÷ 0.3') + ', which divides. This question multiplies.';
        if (v >= 0.6) return 'Multiplying 0.6 by a number less than 1 gives less than 0.6.';
      },
      hint: 'Picture a block 0.6 wide and 0.3 high on a hundred grid. Count its cells: each one is 1 hundredth.',
      win: () => '0.18. ' + mx('6 × 3 = 18') + ', and tenths times tenths are hundredths.'
    });
  }
},

/* 5: subtracting with different denominators (subtracting tops and bottoms gives 6/6) */ {
  from: AF,
  prompt: 'Work out ' + nw(fr(7, 8) + ' − ' + fr(1, 2) + '.'),
  why: () => whyBox(wallPic([{ n: 8, k: 7 }, { n: 2, k: 1, cuts: 4, lab: [4, 8] }]), 22, [
    'One half is 4 eighths: ' + nw(fr(1, 2) + ' = ' + fr(4, 8) + '.'),
    'Now the parts are the same size: ' + nw(fr(7, 8) + ' − ' + fr(4, 8) + ' = ' + fr(3, 8) + '.')
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, wallPic([{ n: 8, k: 7 }, { n: 2, k: 1 }]));
    const bl = makeFrac(ctl, nw(fr(7, 8) + ' − ' + fr(1, 2) + ' ='), ctx);
    return {
      check() {
        return gradeFrac(bl, [3, 8], {
          any: true,
          own(a, b) {
            if (a === 6 && b === 6) return 'That subtracts the numerators and subtracts the denominators. ' + fr(6, 6) + ' is one whole, but you started with less than one whole and took some away.';
            if (a === 6 && b === 8) return fr(6, 8) + ' takes away only 1 eighth. One half is more than 1 eighth: write ' + fr(1, 2) + ' in eighths first.';
            if (a === 11 && b === 8) return 'That is ' + nw(fr(7, 8) + ' + ' + fr(1, 2) + ',') + ' which adds. This question takes ' + fr(1, 2) + ' away.';
            if (a === 7 && b === 16) return 'That is ' + nw(fr(7, 8) + ' × ' + fr(1, 2) + ',') + ' which multiplies. To subtract, write ' + fr(1, 2) + ' in eighths, then take away.';
            if (b === 8) return 'Eighths are the right size of part. Write ' + fr(1, 2) + ' in eighths, then subtract the numerators.';
          },
          hint: 'Eighths and halves are different sizes. Write ' + fr(1, 2) + ' in eighths, then subtract the numerators.'
        });
      },
      win: () => fr(3, 8, '.') + ' One half is 4 eighths, and ' + nw(fr(7, 8) + ' − ' + fr(4, 8) + ' = ' + fr(3, 8) + '.'),
      won() { bl.mark('good'); bl.lock(); pic.set(wallPic([{ n: 8, k: 7 }, { n: 2, k: 1, cuts: 4, lab: [4, 8] }])); },
      solve() { bl.set([3, 8]); }
    };
  }
},

/* 6: bigger or smaller without calculating (multiplication makes bigger, division makes smaller) */ {
  from: MF,
  prompt: 'Without working them out exactly: which of these is less than 10?',
  why: () => whyBox(wallPic([{ n: 5, k: 4, lab: '', cap: 'The strip is 10. Four fifths of it is 8.' }]), 22, [
    fr(4, 5) + ' is less than 1, so ' + nw('10 × ' + fr(4, 5)) + ' is only part of 10: it is 8. ' + fr(5, 4) + ' is more than 1, so ' + nw('10 × ' + fr(5, 4)) + ' is more than 10.',
    'Dividing by a number less than 1 gives more than 10, because more than one fits in each whole: ' + nw('10 ÷ ' + fr(1, 2) + ' = 20') + ' and ' + nw('10 ÷ ' + fr(4, 5) + ' = ' + mixed(12, 1, 2, '.'))
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [nw('10 × ' + fr(4, 5)), nw('10 × ' + fr(5, 4)), nw('10 ÷ ' + fr(1, 2)), nw('10 ÷ ' + fr(4, 5))].map(mx), ctx);
    ch.wrap.classList.add('cf-four');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return fr(5, 4) + ' is more than 1. Multiplying 10 by a number more than 1 gives more than 10.';
        if (s === 2) return nw('10 ÷ ' + fr(1, 2)) + ' asks how many halves fit in 10. More than one half fits in every whole, so the answer is more than 10.';
        return nw('10 ÷ ' + fr(4, 5)) + ' asks how many lots of ' + fr(4, 5) + ' fit in 10. Each lot is smaller than 1, so more than 10 of them fit.';
      },
      win: () => nw('10 × ' + fr(4, 5) + '.') + ' Multiplying by a number less than 1 gives less than you started with.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 7: a fraction divided by a fraction (multiplying gives 1/9) */ {
  from: DF,
  prompt: 'Work out ' + nw(fr(2, 3) + ' ÷ ' + fr(1, 6) + '.'),
  why: () => whyBox(wallPic([{ n: 3, k: 2, cuts: 2, lab: [4, 6] }, { n: 6, k: 1 }]), 22, [
    'Write both in sixths: ' + nw(fr(2, 3) + ' = ' + fr(4, 6) + '.'),
    'How many lots of 1 sixth fit in 4 sixths? ' + mx('4 ÷ 1 = 4') + ', so ' + nw(fr(2, 3) + ' ÷ ' + fr(1, 6) + ' = 4.')
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, wallPic([{ n: 3, k: 2 }, { n: 6, k: 1 }]));
    const ans = makeAnswer(ctl, nw(fr(2, 3) + ' ÷ ' + fr(1, 6) + ' ='), ctx);
    return {
      check() {
        const v = ans.value(), raw = ans.raw();
        if (v === 4) return true;
        ans.mark('bad');
        if (raw === '1/9' || raw === '2/18') return 'That is ' + nw(fr(2, 3) + ' × ' + fr(1, 6) + ',') + ' which multiplies. Dividing asks how many sixths fit in ' + fr(2, 3, '.');
        if (raw === '1/4') return 'That is upside down: it is the fraction of ' + fr(2, 3) + ' that one sixth takes up. The question asks how many sixths fit in ' + fr(2, 3, '.');
        if (isNaN(v)) return 'The answer is a count of how many sixths fit, so type a whole number using digits only.';
        if (v === 12) return '12 is the number of sixths in 2 wholes. ' + fr(2, 3) + ' is less than 1 whole.';
        if (v === 2) return 'Each third holds 2 sixths, and 2 thirds are shaded.';
        if (v === 6) return '6 sixths fit in one whole. ' + fr(2, 3) + ' is less than 1 whole.';
        return 'Write ' + fr(2, 3) + ' in sixths. Then count how many lots of 1 sixth fit in it.';
      },
      win: () => '4. ' + fr(2, 3) + ' is 4 sixths, and 4 lots of 1 sixth fit in 4 sixths.',
      won() { ans.mark('good'); ans.lock(); pic.set(wallPic([{ n: 3, k: 2, cuts: 2, lab: [4, 6] }, { n: 6, k: 1 }])); },
      solve() { ans.set('4'); }
    };
  }
},

/* 8: dividing by a decimal (the misplaced point gives 0.8 or 80) */ {
  from: MD,
  prompt: 'What is ' + nw('4.8 ÷ 0.6?'),
  why: () => whyBox(fitPic({ hi: 5, den: 10, step: 6, amt: 48, end: '4.8', n: 8 }), 22, [
    'Make both numbers 10 times bigger: ' + mx('4.8 ÷ 0.6 = 48 ÷ 6 = 8') + '.',
    'On the line, 8 jumps of 0.6 reach 4.8. Check by multiplying: ' + mx('8 × 0.6 = 4.8') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, mx('4.8 ÷ 0.6 ='), ctx);
    return decCtl(ans, {
      want: 8,
      wrong(v, is) {
        if (is(0.8)) return '0.8 is less than 1, which would mean that 0.6 does not fit into 4.8 even once. 0.6 fits into 4.8 many times.';
        if (is(80)) return '80 lots of 0.6 would be 48, which is ten times too much. Make both numbers 10 times bigger, then divide.';
        if (is(2.88)) return '2.88 is ' + mx('4.8 × 0.6') + ', which multiplies. Dividing asks how many lots of 0.6 fit in 4.8.';
        if (is(4.2) || is(5.4)) return 'Adding or subtracting 0.6 is a different question. How many lots of 0.6 fit in 4.8?';
        if (v <= 4.8) return '0.6 is less than 1, so more than one lot fits in every 1. The answer must be more than 4.8.';
      },
      hint: 'Make both numbers 10 times bigger: 4.8 becomes 48. What does 0.6 become? Then divide.',
      win: () => '8. Making both numbers 10 times bigger keeps the answer the same: ' + mx('4.8 ÷ 0.6 = 48 ÷ 6 = 8') + '.'
    });
  }
},

/* 9: adding a mixed numeral and a fraction, with regrouping (adding tops and bottoms gives 1 3/5) */ {
  from: AF,
  prompt: 'Add ' + nw(mixed(1, 2, 3) + ' + ' + fr(1, 2) + '.') + ' Write the answer as a mixed numeral.',
  why: () => whyBox(wallPic([{ n: 3, k: 2, cuts: 2, lab: [4, 6] }, { n: 2, k: 1, cuts: 3, lab: [3, 6] }]), 22, [
    'In sixths, ' + nw(fr(2, 3) + ' + ' + fr(1, 2) + ' = ' + fr(4, 6) + ' + ' + fr(3, 6) + ' = ' + fr(7, 6) + ',') + ' which is ' + mixed(1, 1, 6, '.'),
    'Add the whole from the first number: ' + nw('1 + ' + mixed(1, 1, 6) + ' = ' + mixed(2, 1, 6, '.'))
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeMixed(ctl, nw(mixed(1, 2, 3) + ' + ' + fr(1, 2) + ' ='), ctx);
    return {
      check() {
        return gradeMixed(bl, [2, 1, 6], {
          own(w, a, b) {
            if (w === 1 && a === 3 && b === 5) return 'That adds the numerators and adds the denominators. But ' + fr(3, 5) + ' is less than ' + fr(2, 3, ',') + ' and adding ' + fr(1, 2) + ' cannot make the fraction part smaller. Write both fractions in same-size parts first.';
            if (w === 1 && a === 1 && b === 6) return 'The fraction part is right, but the two fractions together made more than one whole. Add that whole to the whole number.';
            if (w === 1 && a === 2 && b === 6) return 'The fraction part is ' + nw(fr(2, 3) + ' × ' + fr(1, 2) + ',') + ' which multiplies. To add, write both fractions in sixths, then add the numerators.';
            if (w === 2 && a === 7 && b === 6) return 'You counted the extra whole, so take it out of the fraction part as well: ' + fr(7, 6) + ' is more than one whole.';
            if (w === 2) return 'The whole number is right. In sixths, the two fractions make more than one whole. What fraction is left over after that whole?';
          },
          regroup: 'That is the right amount, but it is not written as a mixed numeral: the fraction part is 1 whole or more. Move each whole into the whole-number box.',
          hint: 'Write ' + fr(2, 3) + ' and ' + fr(1, 2) + ' in sixths and add them. If the sixths make more than one whole, move that whole to the whole number.'
        });
      },
      win: () => mixed(2, 1, 6, '.') + ' The fractions make ' + nw(fr(7, 6) + ' = ' + mixed(1, 1, 6, ',')) + ' and the whole from ' + mixed(1, 2, 3) + ' makes 2 wholes.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([2, 1, 6]); }
    };
  }
},

/* 10: a fraction of an amount in context (choosing the operation) */ {
  from: MF,
  prompt: 'A rope is 20 m long, and ' + fr(3, 4) + ' of it is used. How many metres of rope are used?',
  sub: 'The strip is the whole rope, cut into quarters.',
  why: () => whyBox(wallPic(ROPE('The rope is 20 m, so each quarter is 5 m.')), 22, [
    '“Of” means multiply: ' + nw(fr(3, 4) + ' × 20.') + ' One quarter of 20 m is ' + mx('20 ÷ 4 = 5') + ' m.',
    'Three quarters are ' + mx('3 × 5 = 15') + ' m. That is less than 20 m, because ' + fr(3, 4) + ' is less than 1.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, wallPic(ROPE('The rope: 20 m')));
    const ans = makeAnswer(ctl, 'Rope used:', ctx, 'm');
    return {
      check() {
        const v = ans.value(), raw = ans.raw();
        if (v === 15) return true;
        ans.mark('bad');
        if (['26 2/3', '80/3', '26.6', '26.7', '26.67', '26.66'].includes(raw) || v === 26 || v === 27) return 'That comes from ' + nw('20 ÷ ' + fr(3, 4) + ',') + ' which gives more than 20 m. The part that is used cannot be longer than the whole rope.';
        if (isNaN(v)) return 'Type the number of metres as a whole number, using digits only.';
        if (v === 5) return '5 m is one quarter of the rope, which is the part that is left. Three quarters are used.';
        if (v === 60) return '60 is ' + mx('20 × 3') + '. Three quarters means 3 of the 4 equal parts, so the 4 has a job to do as well.';
        if (v === 80) return '80 is ' + mx('20 × 4') + '. The 4 cuts the rope into 4 equal parts: it does not make the rope longer.';
        if (v >= 20) return 'The part that is used cannot be as long as the whole rope or longer. ' + fr(3, 4) + ' of 20 m is less than 20 m.';
        return 'Find one quarter of 20 m first. Then take 3 of those quarters.';
      },
      win: () => '15 m. One quarter of 20 m is 5 m, and three quarters are ' + mx('3 × 5 = 15') + ' m.',
      won() { ans.mark('good'); ans.lock(); pic.set(wallPic(ROPE('The rope is 20 m, so each quarter is 5 m.'))); },
      solve() { ans.set('15'); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
