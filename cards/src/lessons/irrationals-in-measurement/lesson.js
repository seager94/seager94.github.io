// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['irrational number', 'rational number', 'square root', 'diagonal', 'area'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="im-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="im-nw">' + f + after + '</span>' : f;
};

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

// Whole-number boxes inside a line of text: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer im-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

// A typed whole number. post: a unit shown after the box. ready: a further condition before Check turns on.
function makeAnswer(host, label, ctx, post, ready) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="im-box">' +
    '<input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="6">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  const filled = () => inp.value.trim() !== '';
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(filled() && (!ready || ready())); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    filled,
    value: () => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const WHOLE = 'Type a whole number, using digits only.';

// A typed decimal. It is read as a number: is(want) compares to within 0.000000001.
// When a prompt states the number of decimal places, compare text() instead: the digits as typed, with a zero before the point.
// post: a unit shown after the box (a typed copy of it is ignored).
function makeDecimal(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="im-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="9">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const text = () => {
    let v = inp.value.replace(/\s+/g, '');
    if (post && v.toLowerCase().endsWith(post)) v = v.slice(0, -post.length);
    if (!/^(\d+(\.\d+)?|\.\d+)$/.test(v)) return null;
    return v[0] === '.' ? '0' + v : v.replace(/^0+(?=\d)/, '');
  };
  const value = () => { const t = text(); return t === null ? NaN : parseFloat(t); };
  return {
    text, value,
    is: want => Math.abs(value() - want) < 1e-9,
    places: () => { const t = text(); return t === null ? NaN : (t.split('.')[1] || '').length; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const DEC = 'Type a decimal using digits and a point, like 2.75.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="im-wy"><div class="im-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="im-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
const eqs = list => '<div class="im-eqs">' + list.map(e => '<span>' + e + '</span>').join('') + '</div>';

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

/* ---------- dot grid ---------- */
// A square grid of dots, 1 unit apart, with an upright n by n square on it and a tilted square inside that.
// o: { n, sq: the four corners of the tilted square, in order, as [across, up] counted from the bottom left dot,
//      known: true once the tilted square's area is known (yellow; blue while its area is still to find),
//      areaLab: written in the middle of the tilted square, cut: true shades the four corner triangles (known areas, yellow),
//      triLab: written in each corner triangle, sideLab: written beside the first side of the tilted square, which is drawn in blue,
//      unit: a label under the first gap ('1 cm'), tap: true (the student taps four dots), sel: the dots chosen, say: the description }
const DU = { 2: 62, 3: 50, 4: 42 }, DP = 22;
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
// four dots in order around their centre
function ring(ps) {
  const cx = ps.reduce((t, p) => t + p[0], 0) / ps.length, cy = ps.reduce((t, p) => t + p[1], 0) / ps.length;
  return ps.slice().sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
}
// room at the right for the label of a side
const dotsWide = o => o.n * DU[o.n] + 2 * DP + (o.sideLab ? 46 : 0);
function dotsSvg(o, live) {
  const n = o.n, U = DU[n], base = DP + n * U, W = dotsWide(o), H = base + (o.unit ? 31 : DP);
  const P = p => [DP + p[0] * U, DP + (n - p[1]) * U], pts = a => a.map(p => P(p).join(',')).join(' ');
  const mid = a => { const q = a.map(P); return [q.reduce((t, p) => t + p[0], 0) / q.length, q.reduce((t, p) => t + p[1], 0) / q.length]; };
  const sel = o.sel || [], sq = o.sq || (sel.length === 4 ? ring(sel) : null);
  let s = '';
  // the corner triangle between two corners of the tilted square
  const tri = i => {
    const a = sq[i], b = sq[(i + 1) % 4], on = v => v === 0 || v === n;
    const c = [[a[0], b[1]], [b[0], a[1]]].find(p => on(p[0]) && on(p[1]));
    return c ? [a, c, b] : null;
  };
  if (sq && o.cut) for (let i = 0; i < 4; i++) {
    const t = tri(i);
    if (!t) continue;
    const m = mid(t);
    s += '<polygon class="im-tri" points="' + pts(t) + '"/>' + (o.triLab ? '<text class="im-trl" x="' + m[0].toFixed(1) + '" y="' + (m[1] + 5).toFixed(1) + '" text-anchor="middle">' + o.triLab + '</text>' : '');
  }
  if (sq) s += '<polygon class="im-tsq' + (o.known ? ' known' : '') + '" points="' + pts(sq) + '"/>';
  // the lines of the small squares go over the shading, so the small squares can still be counted
  for (let k = 1; k < n; k++) {
    s += '<line class="im-gl" x1="' + (DP + k * U) + '" y1="' + DP + '" x2="' + (DP + k * U) + '" y2="' + base + '"/><line class="im-gl" x1="' + DP + '" y1="' + (DP + k * U) + '" x2="' + (DP + n * U) + '" y2="' + (DP + k * U) + '"/>';
  }
  s += '<rect class="im-bx" x="' + DP + '" y="' + DP + '" width="' + n * U + '" height="' + n * U + '"/>';
  let skip = null;
  if (sq) {
    const m = mid(sq);
    if (o.areaLab) skip = m;
    if (o.areaLab) s += '<text class="im-al' + (o.known ? ' known' : '') + '" x="' + m[0].toFixed(1) + '" y="' + (m[1] + 6).toFixed(1) + '" text-anchor="middle">' + o.areaLab + '</text>';
    if (o.sideLab) {
      const a = P(sq[0]), b = P(sq[1]);
      s += '<line class="im-side" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>' +
        '<text class="im-sdl" x="' + (DP + n * U + 9) + '" y="' + ((a[1] + b[1]) / 2 + 5).toFixed(1) + '">' + o.sideLab + '</text>';
    }
  }
  if (o.unit) {
    const y = base + 9;
    s += '<path class="im-un" d="M' + DP + ' ' + (y - 4) + 'v8M' + DP + ' ' + y + 'h' + U + 'M' + (DP + U) + ' ' + (y - 4) + 'v8"/><text class="im-unl" x="' + (DP + U / 2) + '" y="' + (y + 18) + '" text-anchor="middle">' + o.unit + '</text>';
  }
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
    const p = P([x, y]), on = sel.some(q => same(q, [x, y]));
    if (!(skip && !on && Math.abs(p[0] - skip[0]) < 1 && Math.abs(p[1] - skip[1]) < 1)) s += '<circle class="' + (on ? 'im-pick' : 'im-dot') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (on ? 7 : 3.2) + '"/>';
    if (live && o.tap) s += '<circle class="im-hit" data-x="' + x + '" data-y="' + y + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Dot ' + x + ' across and ' + y + ' up" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (U * 0.42).toFixed(1) + '"/>';
  }
  return '<svg class="im-svg" viewBox="0 0 ' + W + ' ' + H + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A square on a dot grid') + '">' + s + '</svg>';
}
const dotsW = o => (dotsWide(o) / 16 * (o.scale || 1.22)).toFixed(2);
const dotsPic = o => '<div class="im-dots" style="width:min(100%,' + dotsW(o) + 'rem)">' + dotsSvg(o, false) + '</div>';

// The dot grid on a card. update(more) redraws it with changes. With o.tap the student taps dots: four at most, and a second tap takes one away.
function makeDots(host, o, onchange) {
  o = Object.assign({ sel: [] }, o);
  const box = h('<div class="im-dots" style="width:min(100%,' + dotsW(o) + 'rem)"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = dotsSvg(o, !locked);
    if (focus) { const el = box.querySelector('.im-hit[data-x="' + focus[0] + '"][data-y="' + focus[1] + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(p, key) {
    if (locked) return;
    const at = o.sel.findIndex(q => same(q, p));
    if (at >= 0) o.sel.splice(at, 1); else if (o.sel.length < 4) o.sel.push(p); else return;
    box.classList.remove('bad', 'good');
    draw(key ? p : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.im-hit'); if (el) tap([+el.dataset.x, +el.dataset.y], false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.im-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap([+el.dataset.x, +el.dataset.y], true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel.slice(),
    set(ps) { o.sel = ps.map(p => p.slice()); draw(); },
    update(more) { Object.assign(o, more); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- still pictures ---------- */
// An upright square: a paver, a tile or a courtyard.
// o: { side: the label under it, sideQ: true while the side is still to find (blue), area: written in the middle,
//      diag: a label along the diagonal, which is drawn in blue, say }
function sqPic(o) {
  const S = 112, x0 = 30, y0 = 10, W = S + 60, H = S + 38, cx = x0 + S / 2, cy = y0 + S / 2;
  let s = '<rect class="im-tile" x="' + x0 + '" y="' + y0 + '" width="' + S + '" height="' + S + '"/>';
  if (o.diag) s += '<line class="im-dg" x1="' + x0 + '" y1="' + (y0 + S) + '" x2="' + (x0 + S) + '" y2="' + y0 + '"/>' +
    '<text class="im-dgl" x="' + (cx - 7) + '" y="' + (cy - 7) + '" text-anchor="middle" transform="rotate(-45 ' + (cx - 7) + ' ' + (cy - 7) + ')">' + o.diag + '</text>';
  if (o.area) s += '<text class="im-ta" x="' + cx + '" y="' + (cy + 6) + '" text-anchor="middle">' + o.area + '</text>';
  if (o.side) s += '<text class="im-tl' + (o.sideQ ? ' q' : '') + '" x="' + cx + '" y="' + (y0 + S + 21) + '" text-anchor="middle">' + o.side + '</text>';
  return '<div class="im-sq" style="width:min(100%,' + (W / 16 * 1.3).toFixed(2) + 'rem)"><svg class="im-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + o.say + '">' + s + '</svg></div>';
}

// A rectangle drawn to scale with its long side across.
// o: { L, S: the two sides, k: pixels to a unit, long, short: their labels, fold: the label of half the long side (the left half is then shaded), say }
function rectPic(o) {
  const w = o.L * o.k, ht = o.S * o.k, x0 = 64, y0 = o.fold ? 26 : 8, W = x0 + w + 12, H = y0 + ht + 28;
  let s = '<rect class="im-rc' + (o.fold ? ' plain' : '') + '" x="' + x0 + '" y="' + y0 + '" width="' + w.toFixed(1) + '" height="' + ht.toFixed(1) + '"/>';
  if (o.fold) s += '<rect class="im-rc" x="' + x0 + '" y="' + y0 + '" width="' + (w / 2).toFixed(1) + '" height="' + ht.toFixed(1) + '"/>' +
    '<line class="im-fold" x1="' + (x0 + w / 2).toFixed(1) + '" y1="' + (y0 - 6) + '" x2="' + (x0 + w / 2).toFixed(1) + '" y2="' + (y0 + ht + 6).toFixed(1) + '"/>' +
    '<text class="im-rl" x="' + (x0 + w / 4).toFixed(1) + '" y="' + (y0 - 9) + '" text-anchor="middle">' + o.fold + '</text>';
  s += '<text class="im-rl" x="' + (x0 + w / 2).toFixed(1) + '" y="' + (y0 + ht + 21).toFixed(1) + '" text-anchor="middle">' + o.long + '</text>' +
    '<text class="im-rl" x="' + (x0 - 8) + '" y="' + (y0 + ht / 2 + 5).toFixed(1) + '" text-anchor="end">' + o.short + '</text>';
  return '<div class="im-rect" style="width:min(100%,' + (W / 16).toFixed(2) + 'rem)"><svg class="im-svg" viewBox="0 0 ' + W.toFixed(0) + ' ' + H.toFixed(0) + '" role="img" aria-label="' + o.say + '">' + s + '</svg></div>';
}
const A4 = { L: 297, S: 210, k: 0.6, long: '297 mm', short: '210 mm', say: 'A sheet of A4 paper, 297 millimetres long and 210 millimetres wide' };
const A5 = Object.assign({}, A4, { fold: '148.5 mm', say: 'The A4 sheet folded in half across its long side. Each half is 210 millimetres by 148.5 millimetres' });
const FRAME = { L: 13, S: 8, k: 13, long: '13 cm', short: '8 cm', say: 'A photo frame 13 centimetres long and 8 centimetres wide' };

// Decimals written one under another, a digit to a column. hi: the column to ring.
// rows: [{ lab, say, d }]
function digitPic(rows, hi) {
  return '<table class="im-dt" role="img" aria-label="' + rows.map(r => r.say + ' is ' + r.d + ' and so on').join('. ') + '"><tbody>' + rows.map(r => '<tr><th>' + r.lab + '</th><td class="eq">=</td>' +
    r.d.split('').map((c, i) => '<td class="' + (c === '.' ? 'pt' : '') + (i === hi ? ' hi' : '') + '">' + c + '</td>').join('') + '<td>…</td></tr>').join('') + '</tbody></table>';
}
const ZU = [{ lab: fr(355, 113), say: '355 over 113', d: '3.1415929' }, { lab: mx('π'), say: 'pi', d: '3.1415926' }];

/* ---------- number line ---------- */
// A line from lo to hi cut into n equal gaps.
// o: { lo, hi, n, dp: decimal places in the labels, sq: { mark: its square, written small under the label },
//      band: a gap shaded blue (the gap that holds the number being found), bandLab: its label, pts: [{ v, lab }] known numbers as yellow points }
const LX0 = 28;
function lineSvg(o) {
  const LX1 = o.w || 436, LW = LX1 + 28;
  const X = k => LX0 + k / o.n * (LX1 - LX0), XV = v => LX0 + (v - o.lo) / (o.hi - o.lo) * (LX1 - LX0);
  const val = k => (o.lo + k * (o.hi - o.lo) / o.n).toFixed(o.dp), y = 34, sq = o.sq || {}, ks = Object.keys(sq).map(Number);
  let s = '';
  if (o.band != null) s += '<rect class="im-band" x="' + X(o.band).toFixed(1) + '" y="' + (y - 11) + '" width="' + (X(o.band + 1) - X(o.band)).toFixed(1) + '" height="22" rx="3"/>' +
    (o.bandLab ? '<text class="im-bl" x="' + ((X(o.band) + X(o.band + 1)) / 2).toFixed(1) + '" y="' + (y - 17) + '" text-anchor="middle">' + o.bandLab + '</text>' : '');
  s += '<line class="im-ax" x1="' + (LX0 - 16) + '" y1="' + y + '" x2="' + (LX1 + 16) + '" y2="' + y + '"/>';
  for (let k = 0; k <= o.n; k++) {
    const xs = X(k).toFixed(1);
    s += '<line class="im-tk" x1="' + xs + '" y1="' + (y - 9) + '" x2="' + xs + '" y2="' + (y + 9) + '"/><text class="im-lb" x="' + xs + '" y="' + (y + 26) + '" text-anchor="middle">' + val(k) + '</text>';
  }
  ks.forEach(k => {
    const xs = X(k).toFixed(1);
    s += '<line class="im-sl" x1="' + xs + '" y1="' + (y + 31) + '" x2="' + xs + '" y2="' + (y + 37) + '"/><text class="im-sqn" x="' + xs + '" y="' + (y + 50) + '" text-anchor="middle">' + sq[k] + '</text>';
  });
  (o.pts || []).forEach(p => {
    const x = XV(p.v).toFixed(1);
    s += '<circle class="im-pt" cx="' + x + '" cy="' + y + '" r="6"/><text class="im-pl" x="' + x + '" y="' + (y - 14) + '" text-anchor="middle">' + p.lab + '</text>';
  });
  const say = 'Number line from ' + val(0) + ' to ' + val(o.n) + ' in ' + o.n + ' equal steps' +
    (ks.length ? '. Squares: ' + ks.map(k => val(k) + ' squared is ' + sq[k]).join(', ') : '') +
    (o.band != null ? '. The gap from ' + val(o.band) + ' to ' + val(o.band + 1) + ' is shaded' + (o.bandLab ? ' and labelled ' + o.bandLab : '') : '') +
    ((o.pts || []).length ? '. Points: ' + o.pts.map(p => p.lab).join(', ') : '');
  return '<svg class="im-svg" viewBox="0 0 ' + LW + ' ' + (y + (ks.length ? 58 : 34)) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const linePic = o => '<div class="im-line">' + lineSvg(o) + '</div>';

/* ---------- cards ---------- */
const PI = mx('π');
const rt = n => mx('√' + n);
// a fraction and its decimal, kept on one line (the spaces inside must not break: batch 3 README, convention 9)
const eqn = (f, v, after) => '<span class="im-nw">' + f + mx('\u00a0=\u00a0' + v) + (after || '') + '</span>';
const pair = bl => { const v = bl.vals(); return [Math.min(v[0], v[1]), Math.max(v[0], v[1])]; };
const TWO = 'Type a whole number in each box, using digits only.';
const BOXES = '<span>Between</span>{}<span>and</span>{}';
const MID2 = [[1, 0], [2, 1], [1, 2], [0, 1]], TILT3 = [[1, 0], [3, 1], [2, 3], [0, 2]], MID4 = [[2, 0], [4, 2], [2, 4], [0, 2]];
const SAY2 = 'A 2 centimetre by 2 centimetre square on a dot grid. A tilted square joins the midpoints of its four sides, so each side of the tilted square is the diagonal of a 1 centimetre square';
const SAY3 = 'A 3 centimetre by 3 centimetre square on a dot grid. A tilted square has one corner on each side, 1 centimetre along from a corner of the outer square. Outside it are four right triangles, each 2 centimetres by 1 centimetre';
const SAY4 = 'A 4 centimetre by 4 centimetre square on a dot grid. A tilted square joins the midpoints of its four sides. Outside it are four right triangles, each 2 centimetres by 2 centimetres';
const D2 = { n: 2, sq: MID2, unit: '1 cm', say: SAY2 }, D3 = { n: 3, sq: TILT3, unit: '1 cm', say: SAY3 }, D4 = { n: 4, sq: MID4, unit: '1 cm', say: SAY4 };
const more = (a, b) => Object.assign({}, a, b);
const YARD = 'A square courtyard with an area of 20 square metres';
const ARCH = { lo: 3.14, hi: 3.143, n: 3, dp: 3, w: 340, pts: [{ v: 223 / 71, lab: '223/71' }, { v: Math.PI, lab: 'π' }, { v: 22 / 7, lab: '22/7' }] };

const cards = [

/* 1 */ {
  prompt: 'On this 1 cm dot grid, a tilted square joins the midpoints of the sides of a 2 cm by 2 cm square. It covers exactly half of that square. What is the area of the tilted square?',
  sub: 'Cut a square tile from corner to corner: is the cut the same length as a side? Each side of the tilted square is a diagonal of a small square, so it can tell us.',
  why: () => whyBox(dotsPic(more(D2, { cut: true, triLab: '½', areaLab: '2', known: true })), 13, [
    'The 2 cm by 2 cm square has an area of ' + mx('2 × 2 = 4 cm²') + '. Each yellow corner triangle is half of a small square, so the four of them make ' + mx('4 × ½ = 2 cm²') + '.',
    'That leaves ' + mx('4 − 2 = 2 cm²') + ' for the tilted square: half of the outer square.'
  ]),
  then: {
    prompt: 'The tilted square has an area of 2 cm². How long is each of its sides?',
    why: () => whyBox(dotsPic(more(D2, { areaLab: '2 cm²', known: true, sideLab: '√2 cm' })), 13, [
      'Side × side = area, so the side times itself makes 2. The number whose square is 2 is ' + mx('√2 = 1.414…'),
      'Each side of the tilted square is the diagonal of a 1 cm square. So that diagonal is ' + rt(2) + ' cm: longer than 1 cm and shorter than 2 cm.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.dots.update({ areaLab: '2 cm²', known: true, sideLab: '?' });
      const ch = makeChoices(ctl, [mx('1 cm'), mx('1.5 cm'), mx('√2 cm'), mx('2 cm')], ctx);
      ch.wrap.classList.add('im-four');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 2) return true;
          ch.mark(s, 'bad');
          if (s === 0) return 'A square with 1 cm sides has an area of ' + mx('1 × 1 = 1 cm²') + ', like each small square. The tilted square has twice that area, so its side is longer than 1 cm.';
          if (s === 1) return mx('1.5 × 1.5 = 2.25') + ', which is more than 2. The side times itself must make exactly 2.';
          return 'A square with 2 cm sides has an area of ' + mx('2 × 2 = 4 cm²') + ': that is the whole outer square. One across and one up is a walk around the corner, and the straight diagonal is shorter than that.';
        },
        win: () => 'Each side is ' + rt(2) + ' cm, because ' + mx('√2 × √2 = 2') + '. So the diagonal of a 1 cm square is ' + rt(2) + ' cm: more than 1 cm and less than 2 cm.',
        won() { ch.mark(2, 'good'); ch.lock(); p1.dots.update({ sideLab: '√2 cm' }); },
        solve() { ch.set([2]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const dots = makeDots(stage, more(D2, { areaLab: '?' }));
    const ans = makeAnswer(ctl, 'Area of the tilted square =', ctx, 'cm²');
    return {
      dots,
      check() {
        const v = ans.value();
        if (v === 2) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 4) return 'That is the area of the whole 2 cm by 2 cm square. The tilted square covers half of it.';
        if (v === 1) return 'That is the area of one small square. The outer square is made of four of them, and the tilted square covers half of each one.';
        if (v === 8) return 'That is the distance around the outer square. Its area is ' + mx('2 × 2') + ' cm², and the tilted square covers half of it.';
        return 'First find the area of the whole 2 cm by 2 cm square. The tilted square covers half of it.';
      },
      win: () => 'Half of 4 cm² is 2 cm². The tilted square covers half of each of the four small squares.',
      won() { ans.mark('good'); ans.lock(); dots.update({ areaLab: '2 cm²', known: true }); },
      solve() { ans.set('2'); },
      recap: () => 'The tilted square has an area of 2 cm².'
    };
  }
},

/* 2 */ {
  prompt: 'A square paver has sides of 1 m. About how long is its diagonal?',
  sub: mx('√2 = 1.414…'),
  why: () => whyBox(sqPic({ side: '1 m', diag: '√2 m, about 1.41 m', say: 'A square paver with 1 metre sides. Its diagonal is the square root of 2 metres, about 1.41 metres' }), 12, [
    'The diagonal of a square with 1 cm sides is ' + rt(2) + ' cm. In the same way, the diagonal of a square with 1 m sides is ' + rt(2) + ' m.',
    mx('√2 = 1.414…') + ' The third decimal place is 4, which is less than 5, so it rounds to 1.41. The diagonal is about 1.41 m.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(sqPic({ side: '1 m', diag: '?', say: 'A square paver with 1 metre sides and its diagonal, marked with a question mark' })));
    const ch = makeChoices(ctl, [mx('1 m'), mx('1.14 m'), mx('1.41 m'), mx('2 m')], ctx);
    ch.wrap.classList.add('im-four');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'The diagonal is longer than the side. It is ' + rt(2) + ' m, and ' + mx('√2 = 1.414…') + ' is more than 1.';
        if (s === 1) return 'Read the digits of 1.414… in order. Which digit is in the tenths place?';
        return '2 m is the walk along two sides of the paver. The straight diagonal is shorter: it is ' + rt(2) + ' m, and ' + mx('√2 = 1.414…');
      },
      win: () => 'About 1.41 m. The diagonal is exactly ' + rt(2) + ' m, and ' + mx('√2 = 1.414…') + ' rounds to 1.41.',
      won() { ch.mark(2, 'good'); ch.lock(); stage.replaceChildren(h(sqPic({ side: '1 m', diag: '√2 m, about 1.41 m', say: 'A square paver with 1 metre sides. Its diagonal is the square root of 2 metres, about 1.41 metres' }))); },
      solve() { ch.set([2]); }
    };
  }
},

/* 3 */ {
  prompt: 'This tilted square sits inside a 3 cm by 3 cm square. Each yellow corner triangle has an area of 1 cm². What is the area of the tilted square?',
  why: () => whyBox(dotsPic(more(D3, { cut: true, triLab: '1', areaLab: '5', known: true })), 14, [
    'The outer square has an area of ' + mx('3 × 3 = 9 cm²') + '. Each yellow triangle is half of a 2 cm by 1 cm rectangle, so its area is 1 cm².',
    'Take the four triangles away: ' + mx('9 − 4 × 1 = 5') + '. The tilted square has an area of 5 cm².'
  ]),
  build(stage, ctl, ctx) {
    const dots = makeDots(stage, more(D3, { cut: true, triLab: '1', areaLab: '?' }));
    const ans = makeAnswer(ctl, 'Area of the tilted square =', ctx, 'cm²');
    return {
      check() {
        const v = ans.value();
        if (v === 5) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 9) return 'That is the area of the whole 3 cm by 3 cm square. The tilted square is what is left when the four yellow triangles are taken away.';
        if (v === 4) return 'That is the area of the four yellow triangles together. Take it away from the area of the whole 3 cm by 3 cm square.';
        if (v === 8) return 'That takes away one triangle. There are four yellow triangles to take away from the outer square.';
        if (v === 3) return '3 cm is the side of the outer square. Its area is ' + mx('3 × 3') + ' cm². Then take away the four yellow triangles.';
        return 'Start with the area of the whole 3 cm by 3 cm square. Then take away the four yellow triangles.';
      },
      win: () => mx('9 − 4 = 5') + '. The outer square has an area of 9 cm², and the four triangles take away 4 cm².',
      won() { ans.mark('good'); ans.lock(); dots.update({ areaLab: '5 cm²', known: true }); },
      solve() { ans.set('5'); }
    };
  }
},

/* 4 */ {
  prompt: 'The tilted square has an area of 5 cm². How long is each of its sides?',
  why: () => whyBox(dotsPic(more(D3, { areaLab: '5 cm²', known: true, sideLab: '√5 cm' })), 13, [
    'The side times itself makes 5, so the side is ' + mx('√5 = 2.236…') + ' cm, which is about 2.24 cm.',
    'That fits: ' + mx('2 × 2 = 4') + ' is a little less than 5 and ' + mx('3 × 3 = 9') + ' is much more, so the side is a little more than 2 cm.'
  ]),
  build(stage, ctl, ctx) {
    const dots = makeDots(stage, more(D3, { areaLab: '5 cm²', known: true, sideLab: '?' }));
    const ch = makeChoices(ctl, [rt(3) + ' cm, about 1.73 cm', rt(5) + ' cm, about 2.24 cm', mx('2.5 cm'), mx('5 cm')], ctx);
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return '3 cm is the side of the outer square. The tilted square has an area of 5 cm², so its side times itself must make 5.';
        if (s === 2) return 'Half of 5 is 2.5, but a side is not half of the area: ' + mx('2.5 × 2.5 = 6.25') + '. Which number times itself makes 5?';
        return 'A square with 5 cm sides has an area of ' + mx('5 × 5 = 25 cm²') + '. The side times itself must make 5.';
      },
      win: () => 'Each side is ' + rt(5) + ' cm, about 2.24 cm. Check: ' + mx('2.24 × 2.24 = 5.0176') + ', very close to 5.',
      won() { ch.mark(1, 'good'); ch.lock(); dots.update({ sideLab: '√5 cm' }); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The side of a square is the <b>square root of its area</b>. When the area is a whole number that is not a perfect square, the side length is <b>irrational</b>.',
  sub: 'An area of 2 cm² gives a side of ' + rt(2) + ' cm, and an area of 5 cm² gives a side of ' + rt(5) + ' cm. Both are real lengths you can draw, and neither can be written as a fraction.',
  show(stage) {
    stage.append(h('<div class="im-pair">' + dotsPic(more(D2, { unit: null, areaLab: '2 cm²', known: true, sideLab: '√2 cm', scale: 1.15 })) + dotsPic(more(D3, { unit: null, areaLab: '5 cm²', known: true, sideLab: '√5 cm', scale: 1.15 })) + '</div>'));
  }
},

/* 6 */ {
  prompt: 'A square courtyard has an area of 20 m², so its side is ' + rt(20) + ' m. This square root is between which two whole numbers?',
  why: () => whyBox(linePic({ lo: 3, hi: 6, n: 3, dp: 0, w: 300, sq: { 0: '9', 1: '16', 2: '25', 3: '36' }, band: 1, bandLab: '√20' }), 18, [
    mx('4² = 16') + ' is less than 20, and ' + mx('5² = 25') + ' is more than 20.',
    'So ' + rt(20) + ' is between 4 and 5: the courtyard is between 4 m and 5 m along each side. The small number under a mark is its square.'
  ]),
  build(stage, ctl, ctx) {
    const pic = t => stage.replaceChildren(h(sqPic({ area: '20 m²', side: t, sideQ: true, say: YARD })));
    pic('? m');
    const bl = makeBlanks(ctl, BOXES, ctx, ['The smaller whole number', 'The greater whole number']);
    return {
      check() {
        const v = bl.vals(), [lo, hi] = pair(bl);
        if (lo === 4 && hi === 5) return true;
        bl.mark('bad');
        if (v.some(isNaN)) return TWO;
        if (lo === 16 && hi === 25) return 'Those are the two squares either side of 20. Give the two whole numbers that were squared.';
        if (lo * lo < 20 && hi * hi > 20) return 'True, but give two whole numbers that are next to each other.';
        if (v.includes(10) || (lo === 9 && hi === 11)) return 'Half of 20 is 10, but a side is not half of the area: ' + mx('10 × 10 = 100') + '. Which whole numbers have squares close to 20?';
        if (lo === 5 && hi === 6) return mx('5 × 5 = 25') + ' is already more than 20, so the side is less than 5 m.';
        if (lo === 3 && hi === 4) return mx('4 × 4 = 16') + ' is still less than 20, so the side is more than 4 m.';
        return 'Square some whole numbers: ' + mx('3 × 3 = 9') + ', and so on. Find the two next to each other whose squares sit either side of 20.';
      },
      win: () => 'Between 4 and 5. ' + mx('4² = 16') + ' is less than 20 and ' + mx('5² = 25') + ' is more than 20.',
      won() { bl.mark('good'); bl.lock(); pic('between 4 m and 5 m'); },
      solve() { bl.set(['4', '5']); }
    };
  }
},

/* 7 */ {
  prompt: 'Tap the midpoint of each side of this 4 cm by 4 cm square to draw a tilted square. What is its area?',
  sub: 'A midpoint is halfway along a side. Tap a dot again to take it away.',
  why: () => whyBox(dotsPic(more(D4, { cut: true, triLab: '2', areaLab: '8', known: true })), 13, [
    'The outer square has an area of ' + mx('4 × 4 = 16 cm²') + '. Each yellow triangle is half of a 2 cm by 2 cm square, so its area is 2 cm².',
    mx('16 − 4 × 2 = 8') + '. The tilted square has an area of 8 cm²: half of the outer square again.'
  ]),
  then: {
    prompt: 'So each side of the tilted square is ' + rt(8) + ' cm. ' + rt(8) + ' is between which two whole numbers?',
    why: () => whyBox(linePic({ lo: 1, hi: 4, n: 3, dp: 0, w: 300, sq: { 0: '1', 1: '4', 2: '9', 3: '16' }, band: 1, bandLab: '√8' }), 18, [
      mx('2² = 4') + ' is less than 8, and ' + mx('3² = 9') + ' is more than 8. So ' + rt(8) + ' is between 2 and 3.',
      '8 is much closer to 9 than to 4, so ' + rt(8) + ' is close to 3: ' + mx('√8 = 2.828…') + ', which is 2.83 to 2 decimal places.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.dots.update({ cut: false, triLab: null, sideLab: '?' });
      const bl = makeBlanks(ctl, BOXES, ctx, ['The smaller whole number', 'The greater whole number']);
      return {
        check() {
          const v = bl.vals(), [lo, hi] = pair(bl);
          if (lo === 2 && hi === 3) return true;
          bl.mark('bad');
          if (v.some(isNaN)) return TWO;
          if (lo === 4 && hi === 9) return 'Those are the two squares either side of 8. Give the two whole numbers that were squared.';
          if (lo === 3 && hi === 4) return mx('3 × 3 = 9') + ' is already more than 8, so ' + rt(8) + ' is less than 3.';
          if (lo === 1 && hi === 2) return mx('2 × 2 = 4') + ' is still less than 8, so ' + rt(8) + ' is more than 2.';
          if (lo * lo < 8 && hi * hi > 8) return 'True, but give two whole numbers that are next to each other.';
          if (v.includes(4)) return 'Half of 8 is 4, but a side is not half of the area: ' + mx('4 × 4 = 16') + '. Which whole numbers have squares close to 8?';
          return 'Square some whole numbers: ' + mx('1 × 1 = 1') + ', and so on. Find the two next to each other whose squares sit either side of 8.';
        },
        win: () => 'Between 2 and 3: ' + mx('2² = 4') + ' and ' + mx('3² = 9') + '. To 2 decimal places, ' + mx('√8 = 2.83') + '.',
        won() { bl.mark('good'); bl.lock(); p1.dots.update({ sideLab: '√8 cm' }); },
        solve() { bl.set(['2', '3']); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const isMid = s => s.length === 4 && MID4.every(m => s.some(p => same(p, m)));
    let ans = null;
    const dots = makeDots(stage, { n: 4, tap: true, unit: '1 cm', say: 'A 4 centimetre by 4 centimetre square on a dot grid, with 5 rows of 5 dots. Tap four dots to draw a square' }, () => ctx.touch(dots.sel().length === 4 && ans.filled()));
    ans = makeAnswer(ctl, 'Area of the tilted square =', ctx, 'cm²', () => dots.sel().length === 4);
    return {
      dots,
      check() {
        const s = dots.sel(), v = ans.value(), edge = p => p[0] === 0 || p[0] === 4 || p[1] === 0 || p[1] === 4;
        if (isMid(s) && v === 8) return true;
        if (!isMid(s)) {
          dots.mark('bad');
          if (s.some(p => (p[0] === 0 || p[0] === 4) && (p[1] === 0 || p[1] === 4))) return 'A corner of the outer square is the end of a side, not its middle. Each midpoint is 2 cm from both ends of its side.';
          if (s.some(p => !edge(p))) return 'One of your dots is inside the outer square. Each midpoint is on a side of it, 2 cm from both ends.';
          return 'Each side is 4 cm long, so its midpoint is 2 cm from both ends. Choose one dot on each of the four sides.';
        }
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 16) return 'That is the area of the whole 4 cm by 4 cm square. The tilted square leaves out the four corner triangles.';
        if (v === 4) return 'Count again. Each corner triangle is half of a 2 cm by 2 cm square, and the tilted square is what is left of the 4 cm by 4 cm square without the four triangles.';
        if (v === 12) return 'That takes away 1 cm² for each corner triangle. Each one is half of a 2 cm by 2 cm square, which is more than 1 cm².';
        if (v === 14) return 'That takes away one corner triangle. There are four of them.';
        if (v === 2) return 'That is the area of one corner triangle. Take the four triangles away from the area of the whole 4 cm by 4 cm square.';
        return 'Start with the area of the whole 4 cm by 4 cm square. Then take away the four corner triangles: each is half of a 2 cm by 2 cm square.';
      },
      win: () => 'Half of 16 cm² is 8 cm². Each corner triangle has an area of 2 cm², and ' + mx('16 − 4 × 2 = 8') + '.',
      won() { ans.mark('good'); ans.lock(); dots.lock(); dots.mark(''); dots.update({ tap: false, sel: [], sq: MID4, cut: true, triLab: '2', areaLab: '8 cm²', known: true, say: SAY4 }); },
      solve() { dots.set(MID4); ans.set('8'); ans.mark(''); dots.mark(''); },
      recap: () => 'The tilted square inside the 4 cm by 4 cm square has an area of 8 cm².'
    };
  }
},

/* 8 */ {
  prompt: 'Four squares have these areas. Choose every square whose side length is a rational number of metres.',
  why: () => whyBox(eqs([rt(2.25) + mx(' = 1.5'), rt(49) + mx(' = 7'), rt(12) + mx(' = 3.4641…'), rt(50) + mx(' = 7.0710…')]), 17, [
    mx('1.5² = 2.25') + ' and ' + mx('7² = 49') + ', so those two squares have sides of 1.5 m and 7 m. Both are rational: ' + mx('1.5 = ') + fr(3, 2, '.'),
    '12 and 50 are whole numbers that are not perfect squares, so ' + rt(12) + ' and ' + rt(50) + ' are irrational.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['2.25 m²', '12 m²', '49 m²', '50 m²'].map(a => 'Area ' + mx(a)), ctx, true);
    ch.wrap.classList.add('im-four');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 2 && s.includes(0) && s.includes(2)) return true;
        if (s.includes(3)) { ch.mark(3, 'bad'); return mx('7 × 7 = 49') + ' and ' + mx('8 × 8 = 64') + ', so 50 is not a perfect square. Its square root is 7.0710…, a decimal that never ends or repeats. Is that a rational number?'; }
        if (s.includes(1)) { ch.mark(1, 'bad'); return mx('3 × 3 = 9') + ' and ' + mx('4 × 4 = 16') + ', so 12 is not a perfect square. Its square root is 3.4641…, a decimal that never ends or repeats. Is that a rational number?'; }
        if (s.includes(2)) return 'There is one more. A rational side does not have to be a whole number: try squaring a decimal between 1 and 2.';
        return 'There is one more. Which whole number times itself makes 49?';
      },
      win: () => 'An area of 49 m² gives a side of 7 m, and an area of 2.25 m² gives a side of 1.5 m, because ' + mx('1.5 × 1.5 = 2.25') + '. Both are rational.',
      won() { [0, 2].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 2]); }
    };
  }
},

/* 9 */ {
  prompt: 'A calculator gives ' + mx('√20 = 4.472135…') + ' How long is the side of the 20 m² courtyard, to the nearest centimetre? Answer in metres.',
  sub: 'There are 100 centimetres in a metre, so the nearest centimetre is 2 decimal places of a metre.',
  why: () => whyBox(sqPic({ area: '20 m²', side: '√20 m, about 4.47 m', say: YARD + '. Its side is the square root of 20 metres, about 4.47 metres' }), 12, [
    mx('√20 = 4.472135…') + ' The third decimal place is 2, which is less than 5, so the 7 stays: 4.47 m.',
    'The exact side is ' + rt(20) + ' m. A tape measure can only give a rounded value such as 4.47 m.'
  ]),
  build(stage, ctl, ctx) {
    const pic = t => stage.replaceChildren(h(sqPic({ area: '20 m²', side: t, sideQ: true, say: YARD })));
    pic('? m');
    const ans = makeDecimal(ctl, 'Side =', ctx, 'm');
    return {
      check() {
        const t = ans.text(), v = ans.value();
        if (t === '4.47') return true;
        ans.mark('bad');
        if (t === null) return DEC;
        if (ans.is(4.47)) return 'That is the right length. Write it with exactly 2 decimal places.';
        if (ans.is(447)) return 'That is the length in centimetres. Give it in metres.';
        if (ans.is(4.5)) return 'That is to the nearest tenth of a metre, which is 10 cm. The nearest centimetre needs 2 decimal places.';
        if (ans.is(4.48)) return 'Look at the third decimal place of 4.472135… Is it 5 or more?';
        if (ans.is(4) || ans.is(4.4)) return 'That is not close enough. The nearest centimetre needs 2 decimal places of a metre.';
        if (v > 4.47 && v < 4.48) return 'That has more than 2 decimal places. A centimetre is a hundredth of a metre, so round 4.472135… to 2 decimal places.';
        if (ans.is(20) || ans.is(5) || ans.is(10)) return 'The side is ' + rt(20) + ' m. Round the calculator’s 4.472135… to 2 decimal places.';
        return 'Round 4.472135… to 2 decimal places. The third decimal place tells you whether the second one goes up.';
      },
      win: () => '4.47 m. The exact side is ' + rt(20) + ' m, and to the nearest centimetre that is 4.47 m.',
      won() { ans.mark('good'); ans.lock(); pic('4.47 m'); },
      solve() { ans.set('4.47'); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'An irrational length is <b>exact</b>. The decimal we measure and write down is <b>rounded</b>.',
  sub: 'The side of a 20 m² square is exactly ' + rt(20) + ' m. A builder measures it as 4.47 m.',
  show(stage) { stage.append(h(sqPic({ area: '20 m²', side: '√20 m, about 4.47 m', say: YARD + '. Its side is the square root of 20 metres, about 4.47 metres' }))); }
},

/* 11 */ {
  prompt: 'A sheet of A4 paper is 297 mm long and 210 mm wide. What is the long side divided by the short side, to 2 decimal places?',
  sub: 'Use a calculator, or test a choice by multiplying it by 210.',
  why: () => whyBox(rectPic(A4), 15.9, [
    mx('297 ÷ 210 = 1.4142857…') + ', which is 1.41 to 2 decimal places. Check: ' + mx('210 × 1.41 = 296.1') + ', very close to 297.',
    'Compare ' + mx('√2 = 1.4142135…') + ' The long side of A4 is as close to ' + rt(2) + ' times the short side as whole millimetres allow.'
  ]),
  then: {
    prompt: 'Fold the A4 sheet in half to make A5: 210 mm by 148.5 mm. What is the long side divided by the short side now, to 2 decimal places?',
    why: () => whyBox(rectPic(A5), 15.9, [
      'The long side of A5 is 210 mm and its short side is 148.5 mm. ' + mx('210 ÷ 148.5 = 1.4141…') + ', which is 1.41 to 2 decimal places.',
      'A sheet with sides in the ratio ' + rt(2) + ' to 1 keeps that ratio when it is cut in half. That is why A3, A4 and A5 all have the same shape.'
    ]),
    build(stage, ctl, ctx) {
      stage.replaceChildren(h(rectPic(A5)));
      const ch = makeChoices(ctl, ['0.71', '1.21', '1.41', '2.00'].map(mx), ctx);
      ch.wrap.classList.add('im-four');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 2) return true;
          ch.mark(s, 'bad');
          if (s === 0) return 'That is the short side divided by the long side: ' + mx('148.5 ÷ 210') + '. Divide the long side of A5 by its short side.';
          if (s === 1) return 'Test it: ' + mx('148.5 × 1.21') + ' is about 180, well short of 210.';
          return '2 is ' + mx('297 ÷ 148.5') + ', and 297 mm is the long side of A4. The long side of A5 is 210 mm.';
        },
        win: () => mx('210 ÷ 148.5 = 1.41') + ' to 2 decimal places, the same as before. Every A size has the same shape, with sides in the ratio ' + rt(2) + ' to 1.',
        won() { ch.mark(2, 'good'); ch.lock(); },
        solve() { ch.set([2]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.append(h(rectPic(A4)));
    const ch = makeChoices(ctl, ['1.21', '1.41', '1.50', '1.61'].map(mx), ctx);
    ch.wrap.classList.add('im-four');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Test it: ' + mx('210 × 1.21') + ' is about 254, well short of 297.';
        if (s === 2) return 'Test it: ' + mx('210 × 1.5 = 315') + ', which is more than 297.';
        return 'Test it: ' + mx('210 × 1.61') + ' is about 338, much more than 297.';
      },
      win: () => mx('297 ÷ 210 = 1.41') + ' to 2 decimal places. That number has come up before: ' + mx('√2 = 1.414…'),
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); },
      recap: () => 'A4: ' + mx('297 ÷ 210 = 1.41') + ' to 2 decimal places.'
    };
  }
},

/* 12 */ {
  prompt: 'The diagonal of a square is ' + rt(2) + ' times its side. A square tile has 10 cm sides. How long is its diagonal, to 1 decimal place?',
  sub: mx('√2 = 1.41421…'),
  why: () => whyBox(sqPic({ side: '10 cm', diag: '10 × √2 cm', say: 'A square tile with 10 centimetre sides. Its diagonal is 10 times the square root of 2 centimetres, about 14.1 centimetres' }), 12, [
    'A square with sides 10 times as long has a diagonal 10 times as long: ' + mx('10 × √2') + ' cm.',
    mx('10 × 1.41421… = 14.1421…') + ' The second decimal place is 4, which is less than 5, so the diagonal is 14.1 cm to 1 decimal place.'
  ]),
  build(stage, ctl, ctx) {
    const pic = t => stage.replaceChildren(h(sqPic({ side: '10 cm', diag: t, say: 'A square tile with 10 centimetre sides and its diagonal' })));
    pic('?');
    const ans = makeDecimal(ctl, 'Diagonal =', ctx, 'cm');
    return {
      check() {
        const t = ans.text(), v = ans.value();
        if (t === '14.1') return true;
        ans.mark('bad');
        if (t === null) return DEC;
        if (ans.is(14.1)) return 'That is the right length. Write it with exactly 1 decimal place.';
        if (ans.is(10)) return 'That is the side. The diagonal is longer: multiply the side by ' + rt(2) + '.';
        if (ans.is(20)) return '20 cm is the walk along two sides of the tile. The straight diagonal is shorter: multiply the side by ' + rt(2) + '.';
        if (ans.is(14.2)) return 'Work out ' + mx('10 × 1.41421') + ' and look at its second decimal place. Is it 5 or more?';
        if (v > 14.1 && v < 14.2) return 'That has more than 1 decimal place. Work out ' + mx('10 × 1.41421') + ' and round it to 1 decimal place.';
        if (ans.is(14)) return 'That is to the nearest centimetre. Give 1 decimal place.';
        if (v > 1.4 && v < 1.42) return 'That is ' + rt(2) + ' itself, the diagonal of a square with sides of 1 cm. This tile has sides of 10 cm.';
        if (v > 141 && v < 142) return 'That is ' + mx('100 × √2') + '. Multiplying by 10 moves each digit one place to the left, not two.';
        return 'Multiply 1.41421 by 10, then round to 1 decimal place.';
      },
      win: () => '14.1 cm. ' + mx('10 × √2 = 14.142…') + ', which rounds to 14.1.',
      won() { ans.mark('good'); ans.lock(); pic('about 14.1 cm'); },
      solve() { ans.set('14.1'); }
    };
  }
},

/* 13 */ {
  prompt: 'In a golden rectangle, the long side divided by the short side is about 1.618. A photo frame is 13 cm by 8 cm. What is ' + mx('13 ÷ 8') + '?',
  sub: 'The golden ratio is used in art and design.',
  why: () => whyBox(rectPic(FRAME), 15.3, [
    '8 goes into 13 once, with 5 left over. ' + mx('5 ÷ 8 = 0.625') + ', so ' + mx('13 ÷ 8 = 1.625') + '.',
    mx('1.625 − 1.618 = 0.007') + '. The frame is very close to a golden rectangle, but not exactly one.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(rectPic(FRAME)));
    const ans = makeDecimal(ctl, mx('13 ÷ 8 ='), ctx);
    return {
      check() {
        const v = ans.value();
        if (ans.is(1.625)) return true;
        ans.mark('bad');
        if (isNaN(v)) return DEC;
        if (ans.is(1.6) || ans.is(1.62) || ans.is(1.63)) return 'That has been cut short or rounded. ' + mx('13 ÷ 8') + ' stops after 3 decimal places: give all of them.';
        if (ans.is(1.618)) return 'That is the golden ratio, rounded. Work out ' + mx('13 ÷ 8') + ' for this frame: it is close, but not the same.';
        if (ans.is(5)) return '5 is ' + mx('13 − 8') + '. Divide the long side by the short side.';
        if (ans.is(104)) return '104 is ' + mx('13 × 8') + ', the area of the frame. Divide the long side by the short side.';
        if (ans.is(1.5)) return mx('8 × 1.5 = 12') + ', which is 1 short of 13. The answer is a little more than 1.5.';
        if (v < 1) return 'The long side is greater than the short side, so the answer is more than 1. Divide 13 by 8, not 8 by 13.';
        return '8 goes into 13 once, with 5 left over. Then work out ' + mx('5 ÷ 8') + ' as a decimal: one eighth is 0.125.';
      },
      win: () => mx('13 ÷ 8 = 1.625') + '. That is close to the golden ratio, 1.618…, but not exactly equal to it.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('1.625'); }
    };
  }
},

/* 14 */ {
  prompt: 'The golden ratio is exactly ' + mx('(1 + √5) ÷ 2 = 1.6180339…') + ' Is it rational or irrational?',
  why: () => whyBox(eqs([rt(5) + mx(' = 2.2360679…'), mx('1 + √5 = 3.2360679…'), mx('(1 + √5) ÷ 2 = 1.6180339…'), mx(fr(13, 8) + ' = 1.625')]), 17, [
    '5 is not a perfect square, so ' + rt(5) + ' is irrational: its decimal never ends or repeats.',
    'Adding 1 and then halving changes the digits, but they still never end or repeat. So the golden ratio is irrational, and no fraction such as ' + fr(13, 8) + ' can equal it.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Rational, because it is given by a formula.', 'Rational, because it is equal to <span class="im-nw">' + fr(13, 8) + '.</span>', 'Irrational, because it is built from <span class="im-nw">' + rt(5) + '.</span>'], ctx);
    ch.wrap.classList.add('im-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'A formula does not make a number rational. A rational number can be written as a fraction of two whole numbers. What kind of number is ' + rt(5) + '?';
        return 'Compare the decimals: ' + fr(13, 8) + mx(' = 1.625') + ' and the golden ratio is 1.6180339… Are they equal, or only close?';
      },
      win: () => 'It is irrational. ' + rt(5) + ' is irrational, and adding 1 and then halving cannot turn it into a fraction of two whole numbers.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 15 */ {
  prompt: 'Archimedes (Greece, about 250 BCE) showed that ' + PI + ' is between ' + eqn(fr(223, 71), '3.1408…') + ' and ' + eqn(fr(22, 7), '3.1428…', '.') + ' How many decimal places of ' + PI + ' does that fix?',
  sub: 'A decimal place is fixed when both values have the same digit there and in every place before it.',
  why: () => whyBox(linePic(ARCH), 19, [
    PI + ' is trapped between 3.1408… and 3.1428… Every number in that gap starts 3.14, so the first 2 decimal places are fixed.',
    'The third decimal place could still be 0, 1 or 2, so it is not fixed yet.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Number of decimal places fixed:', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 2) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 3) return 'Compare the third decimal places: 3.1408… has a 0 there and 3.1428… has a 2. Do the two values agree in that place?';
        if (v === 4) return 'Both values have an 8 in the fourth decimal place, but they already differ in an earlier place. Compare them one place at a time from the point, and stop at the first difference.';
        if (v === 1) return 'Both values have a 1 in the first decimal place, so that place is fixed. Check the next place as well.';
        if (v === 0) return 'Both values start 3.1, so at least one decimal place is fixed. Compare them one place at a time.';
        return 'Compare 3.1408… and 3.1428… one decimal place at a time. Count the places before they first differ.';
      },
      win: () => 'Two decimal places. Both values start 3.14, so ' + PI + ' must start 3.14 as well.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('2'); }
    };
  }
},

/* 16 */ {
  prompt: 'Zu Chongzhi (China, about 480 CE) used ' + fr(355, 113) + ' for ' + PI + '. In which decimal place do the two numbers first differ?',
  why: () => whyBox(digitPic(ZU, 8), 17, [
    'The first six decimal places match: 3.141592. In the seventh place ' + fr(355, 113) + ' has a 9 and ' + PI + ' has a 6.',
    'So ' + fr(355, 113) + ' is greater than ' + PI + ' by less than 0.0000003. It is still not equal to ' + PI + ', because ' + PI + ' is irrational.'
  ]),
  build(stage, ctl, ctx) {
    const pic = hi => stage.replaceChildren(h(digitPic(ZU, hi)));
    pic(null);
    const ans = makeAnswer(ctl, 'They first differ in decimal place number', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 7) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 8) return 'Decimal places are counted from the first digit after the point. Do not count the 3 in front of it.';
        if (v === 6) return 'Count again from the first digit after the point. Both numbers have a 2 in the sixth decimal place.';
        if (v === 9) return 'Count the places, not the digits: give the number of the place where the two numbers have different digits, counting from the point.';
        return 'Compare the two rows one column at a time, counting from the first digit after the point. Stop at the first column where the digits are different.';
      },
      win: () => 'The seventh decimal place: 9 against 6. Much earlier, the method in the Rhind papyrus (Egypt, about 1650 BCE) gives ' + fr(256, 81) + mx(' = 3.16…') + ', which matches ' + PI + ' in the first decimal place only.',
      won() { ans.mark('good'); ans.lock(); pic(8); },
      solve() { ans.set('7'); }
    };
  }
},

/* 17 */ {
  prompt: 'How long is the diagonal of a square with 1 cm sides? Agree or disagree with each student.',
  why: () => whyBox(dotsPic(more(D2, { areaLab: '2 cm²', known: true, sideLab: '√2 cm' })), 13, [
    'The tilted square has the diagonal of a 1 cm square as its side, and its area is 2 cm². So the diagonal is ' + rt(2) + ' cm, about 1.41 cm.',
    'A length of 1 cm would give that square an area of only 1 cm², and a length of 2 cm would give it 4 cm².'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“1 cm, the same as the side.”', agree: false,
        hint: 'The square drawn on the diagonal had an area of 2 cm². What area does a square with 1 cm sides have?', why: 'A side of 1 cm gives an area of 1 cm², but the square on the diagonal has an area of 2 cm². The diagonal is longer than the side.' },
      { who: who[1], say: '“' + rt(2) + ' cm. The square drawn on the diagonal has an area of 2 cm².”', agree: true,
        hint: 'On the first card, the tilted square was half of a 4 cm² square, so its area was 2 cm². What is the side of a square with an area of 2 cm²?', why: 'An area of 2 cm² means a side of ' + rt(2) + ' cm, which is about 1.41 cm.' },
      { who: who[2], say: '“2 cm: one across and one up.”', agree: false,
        hint: 'One across and one up is the walk around the corner. Is the straight diagonal as long as that walk?', why: 'The straight diagonal is a shortcut. It is ' + rt(2) + ' cm, about 1.41 cm, which is less than 2 cm.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben has it. The diagonal of a 1 cm square is ' + rt(2) + ' cm: more than 1 cm and less than 2 cm.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Tilted squares'], [5, 'Squares with a given area'], [9, 'Paper and screens'], [12, 'The golden ratio'], [14, 'π through history']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Irrational numbers are real lengths: the side of a square, the diagonal of a tile, the shape of a sheet of paper.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('√5') + '<span>The side of a square is the square root of its area: an area of 5 cm² gives a side of ' + rt(5) + ' cm.</span></li>' +
    '<li>' + art('× √2') + '<span>The diagonal of a square is its side × ' + rt(2) + '. For a tile with whole-number sides, that is an irrational length.</span></li>' +
    '<li>' + art('4.47') + '<span>A measured length is a rounded value of an exact length: ' + rt(20) + ' m is measured as 4.47 m.</span></li>' +
    '<li>' + art('π') + '<span>People have trapped ' + PI + ' between fractions for more than two thousand years: ' + fr(223, 71) + mx(' < π < ') + fr(22, 7, '.') + '</span></li></ul>'));
}
