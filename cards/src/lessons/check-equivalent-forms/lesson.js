/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const NEG = '−';
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="ce-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="ce-nw">' + f + after + '</span>' : f;
};
// The number n over d, split for writing: a sign, a whole part (or none) and a fraction part (or none).
// It is a mixed numeral unless imp is set, which keeps it as one fraction.
function split(n, d, imp) {
  const s = n < 0, a = Math.abs(n);
  if (a % d === 0) return { s, w: a / d, r: 0 };
  if (imp || a < d) return { s, w: null, r: a };
  return { s, w: Math.floor(a / d), r: a % d };
}
// The number n over d in a line of text: −1 and a stacked half, for example.
function nm(n, d, after, imp) {
  const p = split(n, d, imp), lead = (p.s ? NEG : '') + (p.w != null ? p.w : '');
  const say = (p.s ? 'negative ' : '') + (p.r ? (p.w != null ? p.w + ' and ' : '') + p.r + ' over ' + d : p.w);
  return '<span class="ce-nw" role="img" aria-label="' + say + '">' + (lead ? '<span class="ce-ld">' + lead + '</span>' : '') +
    (p.r ? '<span class="ce-fr"><span>' + p.r + '</span><span>' + d + '</span></span>' : '') + '</span>' + (after ? '<span class="ce-nw">' + after + '</span>' : '');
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

// Whole-number boxes inside a line of text: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer ce-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
const FBX = '<span class="ce-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
// "a/b = ?/d" or "a/b = c/?" with one box. miss: 'top' or 'bot'.
const fixedFr = (a, b) => '<span class="ce-fbx"><span class="m">' + a + '</span><i></i><span class="m">' + b + '</span></span>';
const missFr = (known, miss) => '<span class="ce-fbx">' + (miss === 'top' ? '{}' : '<span class="m">' + known + '</span>') + '<i></i>' + (miss === 'bot' ? '{}' : '<span class="m">' + known + '</span>') + '</span>';
const EQ = '<span class="m">=</span>';

const WHOLE = 'Type a whole number in each box, using digits only.';
const SWAP = 'The two numbers are the wrong way round. The numerator goes on top and the denominator goes on the bottom.';

// A stacked fraction inside a drawing.
function svgFr(x, y, a, b, cls) {
  const w = Math.max(String(a).length, String(b).length) * 4.6 + 4;
  return '<g class="ce-sf' + (cls ? ' ' + cls : '') + '"><text x="' + x + '" y="' + (y - 4) + '" text-anchor="middle">' + a + '</text>' +
    '<line x1="' + (x - w) + '" y1="' + y + '" x2="' + (x + w) + '" y2="' + y + '"/><text x="' + x + '" y="' + (y + 15) + '" text-anchor="middle">' + b + '</text></g>';
}

// Fraction strips stacked in a wall, so equal amounts end at the same place.
// rows: [{ n: equal parts, k: parts shaded from the left, name: label on the left (text, or [a, b] for a fraction),
//          cuts: c (each part cut into c smaller parts, dashed), groups: g (a thick line every g parts),
//          a strip of 50 or more parts has hairlines, with a darker line every `groups` parts,
//          lab: [a, b] or '?' or '' or text such as '25%' (beside the strip; default k over n), tap: true (the student shades it), cap: text under it }]
const SW = 360, RH = 42;
function wallSvg(rows, live) {
  const L = rows.some(r => r.name) ? 50 : 8, R = 50;
  let y = 6, s = '';
  const say = [];
  rows.forEach((r, i) => {
    const c = r.cuts || 1, m = r.n * c, w = SW / m, on = r.k * c;
    if (Array.isArray(r.name)) s += svgFr(L - 24, y + RH / 2 + 1, r.name[0], r.name[1]);
    else if (r.name) s += '<text class="ce-nm" x="' + (L - 10) + '" y="' + (y + RH / 2 + 5) + '" text-anchor="end">' + r.name + '</text>';
    for (let j = 0; j < m; j++) s += '<rect class="ce-p' + (j < on ? ' on' : '') + '" x="' + (L + j * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
    for (let j = 1; j < m; j++) {
      const X = (L + j * w).toFixed(2);
      const cls = m >= 50 ? (r.groups && j % r.groups === 0 ? 'ce-b' : 'ce-b hair') : r.groups ? (j % r.groups === 0 ? 'ce-g' : 'ce-b thin') : (j % c === 0 ? 'ce-b' : 'ce-cut');
      s += '<line class="' + cls + '" x1="' + X + '" y1="' + y + '" x2="' + X + '" y2="' + (y + RH) + '"/>';
    }
    s += '<rect class="ce-o" x="' + L + '" y="' + y + '" width="' + SW + '" height="' + RH + '" rx="3"/>';
    if (live && r.tap) {
      for (let j = 1; j <= r.n; j++) {
        s += '<rect class="ce-hit" data-i="' + i + '" data-j="' + j + '" tabindex="0" role="button" aria-pressed="' + (j <= r.k) + '" aria-label="Part ' + j + ' of ' + r.n + (r.name ? ', ' + r.name : '') +
          '" x="' + (L + (j - 1) * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
      }
    }
    const lab = r.lab === undefined ? [r.k, r.n] : r.lab, lx = L + SW + R / 2 + 2;
    if (typeof lab === 'string' && lab && lab !== '?') s += '<text class="ce-rt" x="' + lx + '" y="' + (y + RH / 2 + 6) + '" text-anchor="middle">' + lab + '</text>';
    else if (lab === '?') s += '<text class="ce-q" x="' + lx + '" y="' + (y + RH / 2 + 7) + '" text-anchor="middle">?</text>';
    else if (lab) s += svgFr(lx, y + RH / 2 + 1, lab[0], lab[1], lab[0] === '?' || lab[1] === '?' ? 'q' : '');
    if (r.cap) s += '<text class="ce-cap" x="' + (L + SW / 2) + '" y="' + (y + RH + 16) + '" text-anchor="middle">' + r.cap + '</text>';
    say.push((r.name ? (Array.isArray(r.name) ? r.name.join(' over ') : r.name) + ': ' : '') + 'a strip of ' + m + ' equal parts with ' + on + ' shaded');
    y += RH + (r.cap ? 22 : 0) + 16;
  });
  return '<svg class="ce-wall" viewBox="0 0 ' + (L + SW + R) + ' ' + (y - 10) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + say.join('. ') + '">' + s + '</svg>';
}
const wallPic = rows => wallSvg(rows, false);

// The wall on a card. Tapping part j of a tap row shades parts 1 to j; tapping the last shaded part clears it.
function makeWall(host, rows, onchange) {
  rows = rows.map(r => Object.assign({}, r));
  const box = h('<div class="ce-wallbox"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = wallSvg(rows, !locked);
    if (focus) { const el = box.querySelector('.ce-hit[data-i="' + focus[0] + '"][data-j="' + focus[1] + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(el, key) {
    if (locked) return;
    const i = +el.dataset.i, j = +el.dataset.j;
    rows[i].k = rows[i].k === j ? j - 1 : j;
    box.classList.remove('bad', 'good');
    draw(key ? [i, j] : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.ce-hit'); if (el) tap(el, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ce-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(el, true);
  });
  draw();
  host.append(box);
  return {
    k: i => rows[i].k,
    set(i, o) { Object.assign(rows[i], typeof o === 'number' ? { k: o } : o); draw(); },
    setRows(rs) { rows = rs.map(r => Object.assign({}, r)); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// A hundred grid: 10 rows of 10 cells, shaded from the top left along the rows. A row is one tenth, a cell is one hundredth.
// o: { k: cells shaded (12.5 shades half of cell 13) }. live adds a tap target on every cell.
function hundredSvg(o, live, at) {
  const C = 20, full = Math.floor(o.k), half = o.k > full;
  let s = '';
  for (let j = 0; j < 100; j++) {
    const x = 2 + (j % 10) * C, y = 2 + Math.floor(j / 10) * C;
    s += '<rect class="ce-c' + (j < full ? ' on' : '') + '" x="' + x + '" y="' + y + '" width="' + C + '" height="' + C + '"/>';
    if (half && j === full) s += '<rect class="ce-hf" x="' + (x + .4) + '" y="' + (y + .4) + '" width="' + (C / 2 - .4) + '" height="' + (C - .8) + '"/>';
  }
  s += '<rect class="ce-go" x="2" y="2" width="200" height="200" rx="2"/>';
  if (live) {
    for (let j = 1; j <= 100; j++) {
      s += '<rect class="ce-ch" data-j="' + j + '" tabindex="' + (j === at ? 0 : -1) + '" role="button" aria-pressed="' + (j <= o.k) + '" aria-label="Cell ' + j + ' of 100"' +
        ' x="' + (2 + ((j - 1) % 10) * C) + '" y="' + (2 + Math.floor((j - 1) / 10) * C) + '" width="' + C + '" height="' + C + '"/>';
    }
  }
  return '<svg viewBox="0 0 204 204" role="' + (live ? 'group' : 'img') + '" aria-label="A grid of 100 equal cells with ' + o.k + ' shaded">' + s + '</svg>';
}
const hundredPic = o => '<div class="ce-grid">' + hundredSvg(o, false) + '</div>';

// A typed decimal. It is read as a number, so 0.5, .5 and 0.50 are the same answer: is(want) compares to within 0.000000001.
// When a prompt states the number of decimal places, compare text() instead: the digits as typed, with a zero before the point (4.0 stays 4.0).
// o: { pre, post: a symbol shown before or after the box (a typed copy of it is ignored), max: the most characters }
function makeDecimal(host, label, ctx, o) {
  o = o || {};
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ce-box">' + (o.pre ? '<span class="m">' + o.pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="' + (o.max || 8) + '">' + (o.post ? '<span class="m">' + o.post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const text = () => {
    let v = inp.value.replace(/\s+/g, '');
    if (o.pre && v.startsWith(o.pre)) v = v.slice(o.pre.length);
    if (o.post && v.endsWith(o.post)) v = v.slice(0, -o.post.length);
    if (!/^(\d+(\.\d+)?|\.\d+)$/.test(v)) return null;
    return v[0] === '.' ? '0' + v : v;
  };
  const value = () => { const t = text(); return t === null ? NaN : parseFloat(t); };
  return {
    text, value,
    is: want => Math.abs(value() - want) < 1e-9,
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const DEC = 'Type a decimal using digits and a point, like 0.75.';
const places = n => n + ' decimal place' + (n === 1 ? '' : 's');
// Marks a rounded decimal, digit for digit. want: the digits as text ('4.0'), n: the number of decimal places asked for.
// o: { own(text, value): this card's feedback for a wrong answer, hint: the fallback }
function gradeRound(ans, want, n, o) {
  const t = ans.text(), v = ans.value();
  if (t === want) return true;
  ans.mark('bad');
  if (t === null) return DEC;
  const dp = t.includes('.') ? t.split('.')[1].length : 0;
  if (Math.abs(v - parseFloat(want)) < 1e-9) {
    return dp < n ? 'That is the right size, but the question asks for ' + places(n) + '. Show every one of those places, even when the digit is 0.'
                  : 'That is the right size, but it shows more than ' + places(n) + '. Leave off the extra zero.';
  }
  const own = o.own && o.own(t, v);
  if (own) return own;
  if (dp !== n) return 'Your answer shows ' + places(dp) + '. The question asks for exactly ' + places(n) + '.';
  return o.hint;
}

// A number line with decimal labels, and an optional magnified part underneath. Points sit at their value, so they can fall between marks.
// o: { lo, hi: the numbers at the two ends, n: equal steps, big: a longer mark every `big` steps (default: the ends only),
//      lab: { k: text } labels under marks, counted from the left end (default: the two ends, to dp decimal places),
//      half: k (a dashed mark at the halfway point), hit: k (that label in bold green: the rounded value),
//      pts: [{ v, lab: text or [a, b] for a fraction, cls: 'p2' for a second (purple) number }],
//      zoom: { a, b: the marks at the ends of the part to magnify, then n, big, lab, half, hit, pts as above } }
const DX0 = 34, DX1 = 446;
const dec = (v, dp) => (v < 0 ? NEG : '') + Math.abs(v).toFixed(dp || 0);
function dlLine(o, y) {
  const X = k => DX0 + k / o.n * (DX1 - DX0), XV = v => DX0 + (v - o.lo) / (o.hi - o.lo) * (DX1 - DX0);
  let s = '<line class="ced-ax" x1="' + (DX0 - 18) + '" y1="' + y + '" x2="' + (DX1 + 18) + '" y2="' + y + '"/>' +
    '<path class="ced-ar" d="M' + (DX0 - 11) + ' ' + (y - 6) + 'L' + (DX0 - 18) + ' ' + y + 'L' + (DX0 - 11) + ' ' + (y + 6) + '"/>' +
    '<path class="ced-ar" d="M' + (DX1 + 11) + ' ' + (y - 6) + 'L' + (DX1 + 18) + ' ' + y + 'L' + (DX1 + 11) + ' ' + (y + 6) + '"/>';
  const lab = o.lab || { 0: dec(o.lo, o.dp), [o.n]: dec(o.hi, o.dp) };
  for (let k = 0; k <= o.n; k++) {
    const big = o.big ? k % o.big === 0 : k === 0 || k === o.n, hf = o.half === k, t = big ? 10 : hf ? 13 : 6, xs = X(k).toFixed(1);
    s += '<line class="ced-tk' + (big ? '' : hf ? ' hf' : ' s') + '" x1="' + xs + '" y1="' + (y - t) + '" x2="' + xs + '" y2="' + (y + t) + '"/>';
    if (lab[k] != null) s += '<text class="ced-lb' + (o.hit === k ? ' hit' : hf && !big ? ' sm' : '') + '" x="' + xs + '" y="' + (y + 30) + '" text-anchor="middle">' + lab[k] + '</text>';
  }
  (o.pts || []).forEach(p => {
    const x = XV(p.v);
    s += '<circle class="ced-fx' + (p.cls ? ' ' + p.cls : '') + '" cx="' + x.toFixed(1) + '" cy="' + y + '" r="7"/>';
    if (Array.isArray(p.lab)) {
      const w = Math.max(String(p.lab[0]).length, String(p.lab[1]).length) * 4.6 + 4;
      s += '<g class="ced-sf"><text x="' + x.toFixed(1) + '" y="' + (y - 33) + '" text-anchor="middle">' + p.lab[0] + '</text><line x1="' + (x - w).toFixed(1) + '" y1="' + (y - 29) + '" x2="' + (x + w).toFixed(1) + '" y2="' + (y - 29) + '"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (y - 14) + '" text-anchor="middle">' + p.lab[1] + '</text></g>';
    } else if (p.lab) s += '<text class="ced-lb" x="' + x.toFixed(1) + '" y="' + (y - 16) + '" text-anchor="middle">' + p.lab + '</text>';
  });
  return s;
}
function dlSvg(o) {
  const tall = (o.pts || []).some(p => Array.isArray(p.lab)), y = tall ? 52 : 40;
  let s = dlLine(o, y), H = y + 42;
  const say = l => 'from ' + dec(l.lo, l.dp == null ? 4 : l.dp).replace(/\.?0+$/, '') + ' to ' + dec(l.hi, l.dp == null ? 4 : l.dp).replace(/\.?0+$/, '') + ' in ' + l.n + ' equal steps' +
    ((l.pts || []).length ? ', with a point at ' + l.pts.map(p => Array.isArray(p.lab) ? p.lab.join(' over ') : p.lab || p.v).join(' and at ') : '');
  let name = 'Number line ' + say(o);
  if (o.zoom) {
    const z = Object.assign({}, o.zoom), X = k => DX0 + k / o.n * (DX1 - DX0), zy = y + 112;
    z.lo = o.lo + z.a / o.n * (o.hi - o.lo); z.hi = o.lo + z.b / o.n * (o.hi - o.lo);
    s += '<path class="ced-zb" d="M' + X(z.a).toFixed(1) + ' ' + (y + 38) + 'v6H' + X(z.b).toFixed(1) + 'v-6"/>' +
      '<line class="ced-zg" x1="' + X(z.a).toFixed(1) + '" y1="' + (y + 44) + '" x2="' + DX0 + '" y2="' + (zy - 30) + '"/>' +
      '<line class="ced-zg" x1="' + X(z.b).toFixed(1) + '" y1="' + (y + 44) + '" x2="' + DX1 + '" y2="' + (zy - 30) + '"/>' + dlLine(z, zy);
    H = zy + 42;
    name += '. Underneath, the part ' + say(z);
  }
  return '<svg class="ced-svg" viewBox="0 0 480 ' + H + '" role="img" aria-label="' + name + '">' + s + '</svg>';
}
// A still line, for cards, Why? panels and bridges.
const dlPic = o => '<div class="ced-box' + (o.zoom ? ' zoomed' : '') + '">' + dlSvg(o) + '</div>';
const tenthsOf = (w, more) => Object.assign({ lo: w, hi: w + 1, n: 10, lab: { 0: String(w), 10: String(w + 1) } }, more);

// The number n over d inside a drawing, centred on x with its fraction bar at y.
function svgVal(x, y, n, d, cls, imp) {
  const p = split(n, d, imp), lead = (p.s ? NEG : '') + (p.w != null ? p.w : '');
  const g = '<g class="cer-sf' + (cls ? ' ' + cls : '') + '">';
  if (!p.r) return g + '<text x="' + x.toFixed(1) + '" y="' + (y + 6) + '" text-anchor="middle">' + lead + '</text></g>';
  const fw = Math.max(String(p.r).length, String(d).length) * 4.6 + 4, lw = lead.length * 9.5, gap = lead ? 3 : 0;
  const x0 = x - (lw + gap + 2 * fw) / 2, fx = x0 + lw + gap + fw;
  return g + (lead ? '<text x="' + (x0 + lw).toFixed(1) + '" y="' + (y + 6) + '" text-anchor="end">' + lead + '</text>' : '') +
    '<text x="' + fx.toFixed(1) + '" y="' + (y - 4) + '" text-anchor="middle">' + p.r + '</text>' +
    '<line x1="' + (fx - fw).toFixed(1) + '" y1="' + y + '" x2="' + (fx + fw).toFixed(1) + '" y2="' + y + '"/>' +
    '<text x="' + fx.toFixed(1) + '" y="' + (y + 15) + '" text-anchor="middle">' + d + '</text></g>';
}

// A number line on any interval. Marks are counted from the left end: mark k is the number lo + k/den.
// o: { lo, hi: whole numbers at the two ends (lo may be negative),
//      den: equal jumps in one whole,
//      ints: false to leave the whole numbers unlabelled, labels: [k, ...] other marks to label under the line,
//      pts: [{ k, lab: true or '?', cls: 'p2' for a second (purple) point, imp: true to label it as one fraction,
//              as: [n, d] to label it with that fraction }]: fixed points, labelled above the line,
//      jumps: [[from k, to k], ...]: an arc over every jump between the two marks,
//      tap: true (the student taps a mark), sel: the chosen mark, cls: 'good' or 'bad', selLab: label the chosen mark,
//      zoom: { a, b: the marks at the ends of the part to magnify, cut: pieces each jump is cut into,
//              labels: [j, ...] (default: both ends), pts: [{ j, lab, cls }] } a second line underneath, with j counted from a }
const RX0 = 34, RX1 = 446, RY = 60;
function rlSvg(o, live) {
  const N = (o.hi - o.lo) * o.den, X = k => RX0 + k / N * (RX1 - RX0), base = o.lo * o.den;
  const arrows = y => '<path class="cer-ar" d="M' + (RX0 - 11) + ' ' + (y - 6) + 'L' + (RX0 - 18) + ' ' + y + 'L' + (RX0 - 11) + ' ' + (y + 6) + '"/>' +
    '<path class="cer-ar" d="M' + (RX1 + 11) + ' ' + (y - 6) + 'L' + (RX1 + 18) + ' ' + y + 'L' + (RX1 + 11) + ' ' + (y + 6) + '"/>';
  let s = '<line class="cer-ax" x1="' + (RX0 - 18) + '" y1="' + RY + '" x2="' + (RX1 + 18) + '" y2="' + RY + '"/>' + arrows(RY);
  (o.jumps || []).forEach(([a, b]) => {
    const dir = b > a ? 1 : -1;
    for (let k = a; k !== b; k += dir) {
      const xa = X(k), xb = X(k + dir);
      s += '<path class="cer-jump" d="M' + xa.toFixed(1) + ' ' + (RY - 4) + 'Q' + ((xa + xb) / 2).toFixed(1) + ' ' + (RY - 26) + ' ' + xb.toFixed(1) + ' ' + (RY - 4) + '"/>';
    }
  });
  const under = new Set(o.labels || []);
  for (let k = 0; k <= N; k++) {
    const x = X(k), xs = x.toFixed(1), big = (base + k) % o.den === 0, on = o.sel === k, t = big ? 10 : 6;
    if (big && o.ints !== false) under.add(k);
    s += '<g class="cer-mk' + (on ? ' on' + (o.cls ? ' ' + o.cls : '') : '') + '"' +
      (live ? ' data-k="' + k + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Mark ' + (k + 1) + ' of ' + (N + 1) + ', counting from the left end"' : '') + '>' +
      (live ? '<rect class="cer-mhit" x="' + (x - (RX1 - RX0) / N / 2).toFixed(1) + '" y="' + (RY - 14) + '" width="' + ((RX1 - RX0) / N).toFixed(1) + '" height="44"/>' : '') +
      '<line class="cer-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (RY - t) + '" x2="' + xs + '" y2="' + (RY + t) + '"/>' +
      '<path class="cer-pin" d="M' + xs + ' ' + (RY + 9) + 'l9 15h-18z"/></g>';
  }
  if (o.selLab && o.sel != null) under.add(o.sel);
  under.forEach(k => { s += svgVal(X(k), RY + 44, base + k, o.den); });
  (o.pts || []).forEach(p => {
    s += '<circle class="cer-fx' + (p.cls ? ' ' + p.cls : '') + '" cx="' + X(p.k).toFixed(1) + '" cy="' + RY + '" r="7"/>';
    if (p.lab === '?') s += '<text class="cer-q" x="' + X(p.k).toFixed(1) + '" y="' + (RY - 22) + '" text-anchor="middle">?</text>';
    else if (p.lab) s += p.as ? svgVal(X(p.k), RY - 36, p.as[0], p.as[1]) : svgVal(X(p.k), RY - 36, base + p.k, o.den, '', p.imp);
  });
  let H = RY + 68;
  if (o.zoom) {
    const z = o.zoom, zy = RY + 134, M = (z.b - z.a) * z.cut, ZX = j => RX0 + j / M * (RX1 - RX0), zd = o.den * z.cut, zb = (base + z.a) * z.cut;
    s += '<path class="cer-zb" d="M' + X(z.a).toFixed(1) + ' ' + (RY + 16) + 'v6H' + X(z.b).toFixed(1) + 'v-6"/>' +
      '<line class="cer-zg" x1="' + X(z.a).toFixed(1) + '" y1="' + (RY + 22) + '" x2="' + RX0 + '" y2="' + (zy - 14) + '"/>' +
      '<line class="cer-zg" x1="' + X(z.b).toFixed(1) + '" y1="' + (RY + 22) + '" x2="' + RX1 + '" y2="' + (zy - 14) + '"/>' +
      '<line class="cer-ax" x1="' + (RX0 - 18) + '" y1="' + zy + '" x2="' + (RX1 + 18) + '" y2="' + zy + '"/>' + arrows(zy);
    for (let j = 0; j <= M; j++) {
      const big = j % z.cut === 0, t = big ? 10 : 6, xs = ZX(j).toFixed(1);
      s += '<line class="cer-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (zy - t) + '" x2="' + xs + '" y2="' + (zy + t) + '"/>';
    }
    (z.labels || [0, M]).forEach(j => { s += svgVal(ZX(j), zy + 32, zb + j, zd); });
    (z.pts || []).forEach(p => {
      s += '<circle class="cer-fx' + (p.cls ? ' ' + p.cls : '') + '" cx="' + ZX(p.j).toFixed(1) + '" cy="' + zy + '" r="7"/>';
      if (p.lab === '?') s += '<text class="cer-q" x="' + ZX(p.j).toFixed(1) + '" y="' + (zy + 38) + '" text-anchor="middle">?</text>';
      else if (p.lab) s += svgVal(ZX(p.j), zy + 32, zb + p.j, zd);
    });
    H = zy + 56;
  }
  const name = v => (v < 0 ? 'negative ' : '') + Math.abs(v);
  return '<svg class="cer-svg" viewBox="0 0 480 ' + H + '" role="' + (live ? 'group' : 'img') + '" aria-label="Number line from ' + name(o.lo) + ' to ' + name(o.hi) +
    ', with ' + o.den + ' equal jumps between one whole number and the next">' + s + '</svg>';
}
// A still number line, for Why? panels and bridges.
const rlPic = o => '<div class="cer-box">' + rlSvg(o, false) + '</div>';
// The number line on a card. With tap: true the student taps a mark (or tabs to it and presses Enter).
function makeRL(host, o, ctx) {
  o = Object.assign({ sel: null, cls: '' }, o);
  o.pts = (o.pts || []).slice();
  const box = h('<div class="cer-box"></div>');
  let locked = !o.tap;
  function draw(focus) {
    box.innerHTML = rlSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.cer-mk[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function pick(el, key) {
    if (locked) return;
    o.sel = +el.dataset.k; o.cls = '';
    draw(key ? o.sel : null);
    ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.cer-mk[data-k]'); if (el) pick(el, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.cer-mk[data-k]');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); pick(el, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel,
    set(k) { o.sel = k; o.cls = ''; draw(); },
    mark(c) { o.cls = c; draw(); },
    lock(lab) { locked = true; if (lab) o.selLab = true; draw(); },
    // The chosen mark becomes a fixed, labelled point and the line opens for another tap.
    keep() { if (o.sel != null) o.pts.push({ k: o.sel, lab: true }); o.sel = null; o.cls = ''; o.selLab = false; locked = false; draw(); },
    update(more) { Object.assign(o, more); draw(); }
  };
}
// The controller for a card where the student taps one mark. fb(k) gives the feedback for a wrong mark.
const tapCtl = (rl, want, fb, win, more) => Object.assign({
  rl,
  check() { const k = rl.sel(); if (k === want) return true; rl.mark('bad'); return fb(k); },
  win,
  won() { rl.mark('good'); rl.lock(true); },
  solve() { rl.set(want); }
}, more);

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ce-wy"><div class="ce-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ce-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// Marks a fraction typed as two boxes. want: [a, b], exact. o: { own(a, b): this card's feedback, equal: feedback for an equal fraction
// that is not the one wanted, hint: the fallback }
function gradeFrac(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (a === want[0] && b === want[1]) return true;
  if (b === 0) { bl.mark('bad', [1]); return 'The denominator counts the equal parts in the whole. It cannot be 0.'; }
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0]) return SWAP;
  if (a * want[1] === b * want[0] && o.equal) return o.equal;
  return o.hint;
}

/* ---------- questions ---------- */
const EF = 'equivalent-fractions', FD = 'fractions-decimals-percentages', NL = 'fractions-on-the-number-line', RO = 'rounding';
const line = (L, more) => Object.assign({}, L, more);
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
// Mark k of line L, written in simplest form.
const at = (L, k) => { const n = L.lo * L.den + k, g = gcd(n, L.den) || 1; return nm(n / g, L.den / g); };
const LQ = { lo: -2, hi: 1, den: 4 }, LM = { lo: 2, hi: 3, den: 4 };

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Fractions, decimals and percentages',
  sub: 'There are 10 questions, mixed from Equivalent fractions, Fractions, decimals and percentages, Fractions on the number line, and Rounding and estimating. After two tries, the check shows the answer and moves on.'
},

/* 1: equivalent fractions, a missing numerator (adding 21 to both numbers gives 25) */ {
  from: EF,
  prompt: 'Find the missing numerator so that the two fractions are equivalent.',
  sub: 'The second strip is cut into 28 equal parts.',
  why: () => whyBox(wallPic([{ n: 7, k: 4, cuts: 4, lab: [4, 7] }, { n: 28, k: 16 }]), 25, [
    mx('28 ÷ 7 = 4') + ', so each seventh is cut into 4 parts.',
    '4 sevenths become ' + mx('4 × 4 = 16') + ' twenty-eighths: ' + fr(4, 7) + ' = ' + fr(16, 28, '.')
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 7, k: 4 }, { n: 28, k: 0, lab: ['?', 28] }]);
    const bl = makeBlanks(ctl, fixedFr(4, 7) + EQ + missFr(28, 'top'), ctx, ['The missing numerator']);
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 16) return true;
        bl.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 25) return '25 is 4 + 21. The denominator went up by 21, but adding the same number to the numerator does not keep the amount the same. What was 7 multiplied by to make 28?';
        if (v === 7) return '7 is 28 ÷ 4, which divides one fraction’s denominator by the other’s numerator. Compare the two denominators: 7 was multiplied by a number to make 28. Multiply the numerator by that same number.';
        if (v === 4) return 'The parts are now smaller, so the same amount needs more than 4 of them. What was 7 multiplied by to make 28?';
        if (v === 112) return '112 is 4 × 28. The denominator was not multiplied by 28: 7 was multiplied by a smaller number to make 28.';
        if (v > 28) return 'That is more than the whole strip of 28 parts. ' + fr(4, 7) + ' is less than a whole.';
        if (v === 28) return 'That is the whole strip. ' + fr(4, 7) + ' is less than a whole.';
        return '7 was multiplied by a number to make 28. Multiply the numerator by the same number.';
      },
      win: () => '16. The denominator was multiplied by 4, so the numerator is too: ' + mx('4 × 4 = 16') + '.',
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 7, k: 4, cuts: 4, lab: [4, 7] }, { n: 28, k: 16 }]); wall.mark('good'); },
      solve() { bl.set([16]); }
    };
  }
},

/* 2: a decimal as a percentage (0.6 is not 6%) */ {
  from: FD,
  prompt: 'Write 0.6 as a percentage.',
  why: () => whyBox(hundredPic({ k: 60 }), 11, [
    '0.6 is 6 tenths. One row of this grid is one tenth, so 6 rows are shaded: ' + mx('6 × 10 = 60') + ' cells.',
    '60 cells out of 100 is 60%. Only 6 cells would be 6%, which is 0.06.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, '<span class="m">0.6 =</span>', ctx, { post: '%' });
    return {
      check() {
        const v = ans.value();
        if (ans.is(60)) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a number, using digits only.';
        if (ans.is(6)) return '6% is 6 out of 100, which is 0.06. But 0.6 is 6 tenths. How many hundredths is 6 tenths?';
        if (ans.is(0.6)) return 'Per cent means out of 100, so 0.6% is less than 1 out of 100. But 0.6 is 6 tenths of a whole. How many hundredths is that?';
        if (ans.is(0.06)) return '0.06 is 6 hundredths, so it is a different number from 0.6. A percentage counts the hundredths: how many hundredths is 6 tenths?';
        if (ans.is(600)) return '600% is 6 wholes. 0.6 is less than 1 whole.';
        if (v > 100) return 'More than 100% is more than 1 whole. 0.6 is less than 1 whole.';
        return 'Per cent means out of 100. 0.6 is 6 tenths: write it as a number of hundredths.';
      },
      win: () => '60%. 0.6 is 6 tenths, which is ' + fr(60, 100, ',') + ' and 60 out of 100 is 60%.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('60'); }
    };
  }
},

/* 3: a negative mixed numeral on the line (not −1 + 3/4) */ {
  from: NL,
  prompt: 'Tap ' + nm(-7, 4, '.'),
  sub: 'Each small jump on this line is one quarter.',
  why: () => whyBox(rlPic(line(LQ, { pts: [{ k: 1, lab: true }], jumps: [[8, 1]] })), 26, [
    'Start at 0. Go left 1 whole to ' + NEG + '1, then left another ' + fr(3, 4, '.'),
    'That is 7 quarter jumps to the left of 0, between ' + NEG + '2 and ' + NEG + '1.'
  ]),
  build(stage, ctl, ctx) {
    const rl = makeRL(stage, line(LQ, { tap: true }), ctx);
    return tapCtl(rl, 1, k => {
      if (k === 7) return 'That mark is ' + nm(-1, 4, ',') + ' which is ' + NEG + '1 plus ' + fr(3, 4, '.') + ' The negative sign belongs to all of ' + nm(7, 4, ',') + ' the whole number and the fraction. From ' + NEG + '1, which way does the extra ' + fr(3, 4) + ' go?';
      if (k === 5) return 'That mark is ' + nm(-3, 4, '.') + ' The number you want also has a whole part, so it is more than 1 unit from 0.';
      if (k === 3) return 'That mark is ' + nm(-5, 4, ',') + ' one quarter past ' + NEG + '1. You may have counted 3 jumps from the left end, but the line starts at ' + NEG + '2. Count from 0.';
      if (k === 2) return 'That mark is ' + nm(-3, 2, ',') + ' two quarters past ' + NEG + '1. Count the quarter jumps again, going left from ' + NEG + '1.';
      if (k === 0) return 'That mark is ' + NEG + '2. ' + nm(-7, 4) + ' is not as far from 0 as ' + NEG + '2.';
      if (k === 4) return 'That mark is ' + NEG + '1. ' + nm(-7, 4) + ' is further from 0 than ' + NEG + '1 is.';
      if (k >= 8) return 'That mark is not to the left of 0. Negative numbers are to the left of 0.';
      return 'That mark is ' + at(LQ, k) + '. ' + nm(-7, 4) + ' is one and three quarter units to the left of 0.';
    }, () => nm(-7, 4) + ' is between ' + NEG + '2 and ' + NEG + '1: one whole unit and then three quarters more to the left of 0.',
    // the label goes above the line: under it, it would run into the −2
    { won() { rl.mark('good'); rl.update({ pts: [{ k: 1, lab: true }] }); rl.lock(); } });
  }
},

/* 4: rounding up through a 9 (the answer keeps its zero) */ {
  from: RO,
  prompt: 'Round 5.96 to 1 decimal place.',
  why: () => whyBox(dlPic(tenthsOf(5, { lab: { 0: '5', 9: '5.9', 10: '6' }, zoom: { a: 9, b: 10, n: 10, lab: { 0: '5.9', 10: '6.0' }, hit: 10, pts: [{ v: 5.96, lab: '5.96' }] } })), 22, [
    '5.96 is 0.04 from 6 and 0.06 from 5.9, so it rounds up. The tenth after 5.9 is 6.0.',
    'Writing 6.0 shows the number was rounded to the nearest tenth. Writing 6 would say it was only rounded to the nearest whole number.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, '<span class="m">5.96 ≈</span>', ctx);
    return {
      check() {
        return gradeRound(ans, '6.0', 1, {
          own(t) {
            if (t === '5.9') return '5.9 keeps the first decimal digit and drops the 6. But 5.96 is past halfway between 5.9 and the next tenth.';
            if (t === '5.10' || t === '5.1') return 'After 5.9, the next tenth is not 5.10 or 5.1. Ten tenths make a whole, so 9 tenths and 1 more tenth carries into the ones.';
            if (t === '5.96') return 'That is the number you started with. It has 2 decimal places, and the answer needs 1.';
            if (t === '5.97') return 'One decimal place means the nearest tenth. 5.96 is between 5.9 and the next tenth after it.';
          },
          hint: '5.96 is between 5.9 and the next tenth. Which is it closer to, and how do you write that with exactly 1 decimal place?'
        });
      },
      win: () => '6.0. The 9 tenths round up to 10 tenths, which is 1 whole. The 0 stays to show the answer is correct to 1 decimal place.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('6.0'); }
    };
  }
},

/* 5: simplest form (stopping at 9/12 or 6/8) */ {
  from: EF,
  prompt: 'Write ' + fr(18, 24) + ' in simplest form.',
  why: () => whyBox(wallPic([{ n: 24, k: 18, groups: 6 }, { n: 4, k: 3 }]), 25, [
    'The common factors of 18 and 24 are 1, 2, 3 and 6. Divide by the biggest: ' + mx('18 ÷ 6 = 3') + ' and ' + mx('24 ÷ 6 = 4') + '.',
    'Only 1 divides both 3 and 4, so ' + fr(3, 4) + ' is the simplest form.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, fr(18, 24) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [3, 4], {
          own(a, b) {
            if (a === 9 && b === 12) return 'You divided by 2. ' + fr(9, 12) + ' is equal to ' + fr(18, 24, ',') + ' but 9 and 12 can both still be divided by 3. Keep going.';
            if (a === 6 && b === 8) return 'You divided by 3. ' + fr(6, 8) + ' is equal to ' + fr(18, 24, ',') + ' but 6 and 8 can both still be divided by 2. Keep going.';
            if (a === 18 && b === 24) return 'That is the fraction you started with. Find a number that divides both 18 and 24.';
            if (a === 3) return 'The numerator is right. Divide the denominator by the same number you divided the numerator by.';
            if (b === 4) return 'The denominator is right. Divide the numerator by the same number you divided the denominator by.';
          },
          equal: 'That is equal to ' + fr(18, 24, ',') + ' but it is not in simplest form. Divide the numerator and the denominator by a common factor until only 1 divides both.',
          hint: 'That fraction is not equal to ' + fr(18, 24, '.') + ' Divide the numerator and the denominator by the same number: one that divides both 18 and 24.'
        });
      },
      win: () => fr(3, 4, '.') + ' The biggest number that divides both is 6: ' + mx('18 ÷ 6 = 3') + ' and ' + mx('24 ÷ 6 = 4') + '.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([3, 4]); }
    };
  }
},

/* 6: a fraction as a decimal (not the digits side by side) */ {
  from: FD,
  prompt: 'Write ' + fr(9, 25) + ' as a decimal.',
  sub: 'This strip is cut into 25 equal parts.',
  why: () => whyBox(wallPic([{ n: 25, k: 9 }, { n: 100, k: 36, groups: 4 }]), 25, [
    mx('25 × 4 = 100') + ', so multiply both numbers by 4: ' + fr(9, 25) + ' = ' + fr(36, 100, '.'),
    '36 hundredths is 3 tenths and 6 hundredths: 0.36.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 25, k: 9 }]);
    const ans = makeDecimal(ctl, fr(9, 25) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        const v = ans.value();
        if (ans.is(0.36)) return true;
        ans.mark('bad');
        if (isNaN(v)) return DEC;
        if (ans.is(0.925)) return '0.925 puts the digits of 9 and 25 side by side. A decimal counts tenths or hundredths, so first write ' + fr(9, 25) + ' with a denominator of 100.';
        if (ans.is(9.25)) return '9.25 is more than 9 wholes, but ' + fr(9, 25) + ' is less than half of one whole. First write ' + fr(9, 25) + ' with a denominator of 100.';
        if (ans.is(0.9)) return '0.9 is 9 tenths. These parts are twenty-fifths, which are smaller than tenths. Write ' + fr(9, 25) + ' with a denominator of 100.';
        if (ans.is(3.6)) return '3.6 is more than 3 wholes, but ' + fr(9, 25) + ' is less than half of one whole. Which decimal place holds hundredths?';
        if (ans.is(36)) return '36 is the number of hundredths. Now write 36 hundredths as a decimal: it is less than 1.';
        if (ans.is(0.036)) return '0.036 is 36 thousandths. ' + fr(9, 25) + ' is a number of hundredths.';
        if (v >= 1) return fr(9, 25) + ' is less than one whole, so the decimal starts with 0 and a point.';
        return 'First write ' + fr(9, 25) + ' with a denominator of 100: 25 was multiplied by a number to make 100. Then write the hundredths as a decimal.';
      },
      win: () => '0.36. ' + fr(9, 25) + ' = ' + fr(36, 100, ',') + ' and 36 hundredths is 0.36.',
      won() { ans.mark('good'); ans.lock(); wall.setRows([{ n: 25, k: 9 }, { n: 100, k: 36, groups: 4 }]); wall.mark('good'); },
      solve() { ans.set('0.36'); }
    };
  }
},

/* 7: reading a mixed numeral from a line that does not start at 0 */ {
  from: NL,
  prompt: 'This line starts at 2. Write the number at the point as a mixed numeral.',
  why: () => whyBox(rlPic(line(LM, { pts: [{ k: 3, lab: true }], jumps: [[0, 3]] })), 26, [
    'There are 4 equal jumps from 2 to 3, so each jump is ' + fr(1, 4, '.'),
    'The point is 3 jumps past 2, so it is ' + nm(11, 4, '.') + ' ' + fr(3, 4) + ' alone would be between 0 and 1.'
  ]),
  build(stage, ctl, ctx) {
    const rl = makeRL(stage, line(LM, { pts: [{ k: 3, lab: '?' }] }), ctx);
    const bl = makeBlanks(ctl, '<span>The point is at</span>{}<span class="ce-fbx">{}<i></i>{}</span>', ctx, ['Whole number', 'Numerator, the top number', 'Denominator, the bottom number']);
    return {
      check() {
        const [w, a, b] = bl.vals();
        if (isNaN(w) || isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
        if (b === 0) { bl.mark('bad', [2]); return 'The denominator counts the equal jumps in one whole. It cannot be 0.'; }
        const fracOk = a * 4 === b * 3;
        if (w === 2 && fracOk) return true;
        bl.mark('bad', w === 2 ? (b === 4 ? [1] : a === 3 ? [2] : [1, 2]) : fracOk ? [0] : null);
        if (w === 0 && a * 4 === b * 11) return 'That is the right place, but ' + fr(a, b) + ' is more than 1 whole. A mixed numeral uses the biggest whole number it can. Which labelled number is just left of the point?';
        if (w === 0 && fracOk) return fr(a, b) + ' alone is between 0 and 1, but this line starts at 2. The fraction part is right. Which labelled number is just left of the point?';
        if (w === 3 && fracOk) return 'The fraction part is right, but the whole number is not. The point is before 3, not past it.';
        if (fracOk) return 'The fraction part is right. The whole number is the labelled number just left of the point.';
        if (w === 2 && a === 1 && b === 4) return 'The whole number and the denominator are right. You may have counted back from 3: count the jumps forward from 2 to the point.';
        if (b === 5) return 'The line has 5 marks, but only 4 equal jumps from 2 to 3. The denominator counts the jumps in one whole.';
        if (w === 2 && b === 4) return 'The whole number and the denominator are right. For the numerator, count the jumps from 2 to the point.';
        if (w === 2 && a === 3) return 'The whole number and the numerator are right. For the denominator, count the equal jumps from one whole number to the next.';
        if (w === 2) return 'The whole number is right: the point is past 2. Count the jumps from 2 to the point for the numerator, and the jumps in one whole for the denominator.';
        return 'Find the labelled number just left of the point. Then count the jumps from it to the point (the numerator) and the jumps in one whole (the denominator).';
      },
      win: () => nm(11, 4, '.') + ' The point is 3 jumps of a quarter past 2.',
      won() { bl.mark('good'); bl.lock(); rl.update({ pts: [{ k: 3, lab: true }] }); },
      solve() { bl.set([2, 3, 4]); }
    };
  }
},

/* 8: rounding in context (the context says round up) */ {
  from: RO,
  prompt: '205 students are going on an excursion, and each bus seats 40. A calculator gives ' + mx('205 ÷ 40 = 5.125') + '. How many buses are needed?',
  why: () => whyBox(dlPic(tenthsOf(5, { hit: 10, pts: [{ v: 5.125, lab: '5.125' }] })), 26, [
    '5.125 is closer to 5 than to 6, so by the rounding rule it would be 5.',
    'But 5 buses seat ' + mx('5 × 40 = 200') + ', leaving ' + mx('205 − 200 = 5') + ' students behind. The context says round up: 6 buses.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Buses needed:', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 6) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'A bus cannot be split, so type a whole number.';
        if (v === 5) return '5 is the nearest whole number, but 5 buses seat ' + mx('5 × 40 = 200') + ' students. What happens to the rest?';
        if (v < 5) return 'That is not enough seats. The students fill more than 5 buses.';
        return 'That is more buses than you need. The students fill a little more than 5 buses.';
      },
      win: () => '6 buses. Rounding to the nearest would give 5, but 5 buses seat only 200 students. Here the context says round up.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(6); }
    };
  }
},

/* 9: comparing fractions (target: bigger numbers mean a bigger fraction) */ {
  from: EF,
  prompt: 'Which is greater, ' + fr(5, 8) + ' or ' + fr(3, 4, '?'),
  why: () => whyBox(wallPic([{ n: 8, k: 5 }, { n: 4, k: 3, cuts: 2, lab: [3, 4] }]), 25, [
    mx('4 × 2 = 8') + ', so each quarter is 2 eighths and ' + fr(3, 4) + ' = ' + fr(6, 8, '.'),
    '6 eighths is more than 5 eighths, so ' + fr(3, 4) + ' is greater. The numbers 5 and 8 are bigger, but the fraction is not.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [fr(5, 8), fr(3, 4), 'They are equal'], ctx);
    ch.wrap.classList.add('ce-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return '5 and 8 are bigger numbers than 3 and 4, but bigger numbers do not mean a bigger fraction: eighths are smaller parts than quarters. Write both fractions in eighths, then compare.';
        return 'Equal fractions come from multiplying the numerator and the denominator by the same number. Write ' + fr(3, 4) + ' in eighths and see whether its numerator is 5.';
      },
      win: () => fr(3, 4) + ' is greater. In eighths it is ' + fr(6, 8, ',') + ' and 6 eighths is more than 5 eighths.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 10: comparing across forms (target: the biggest digits win, and 0.4 read as 4%) */ {
  from: FD,
  prompt: 'Which is greatest: 0.4, 35% or ' + fr(3, 10, '?'),
  why: () => whyBox(wallPic([{ name: '0.4', n: 100, k: 40, groups: 10, lab: '40%' }, { name: '35%', n: 100, k: 35, groups: 10, lab: '35%' }, { name: [3, 10], n: 100, k: 30, groups: 10, lab: '30%' }]), 25, [
    'Write all three as percentages. 0.4 is 4 tenths = ' + fr(40, 100) + ' = 40%, and ' + fr(3, 10) + ' = ' + fr(30, 100) + ' = 30%.',
    '40%, 35% and 30%: the greatest is 40%, which is 0.4.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['0.4', '35%', fr(3, 10)].map(mx), ctx);
    ch.wrap.classList.add('ce-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return '35 has the biggest digits, but the three numbers are in different forms, and 0.4 is not 4%. Write all three as percentages, then compare.';
        return fr(3, 10) + ' is 30 out of 100. Write the other two as percentages as well, then compare all three.';
      },
      win: () => '0.4 is greatest. As percentages the three are 40%, 35% and 30%.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
