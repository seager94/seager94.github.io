// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['irrational number', 'rational number', 'square root', 'π', 'circumference', 'diameter'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="ir-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="ir-nw">' + f + after + '</span>' : f;
};
// A recurring decimal: a dot over the first and the last digit of the repeating block. The dot is drawn with CSS.
// rec('0.', '3') is 0.3 recurring; rec('0.8', '3') is 0.8333...; rec('0.', '45') is 0.454545...
const rec = (pre, block, after) => {
  const d = block.split('').map((c, i) => i === 0 || i === block.length - 1 ? '<span class="ir-d">' + c + '</span>' : c).join('');
  const say = pre + block + (block.length > 1 || !pre.endsWith('.') ? ' with the ' + (block.length > 1 ? 'digits ' : '') + block : '') + ' recurring';
  return '<span class="ir-rec m" role="img" aria-label="' + say + '">' + pre + d + '</span>' + (after ? '<span class="ir-nw">' + after + '</span>' : '');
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

// Number boxes inside a line of text: each {} in html becomes a box. dec: true lets a box take a decimal.
function makeBlanks(host, html, ctx, names, dec) {
  const row = h('<div class="answer ir-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="' + (dec ? 'decimal' : 'numeric') + '" autocomplete="off" spellcheck="false" maxlength="' + (dec ? 7 : 4) + '">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim(); return (dec ? /^(\d+(\.\d+)?|\.\d+)$/ : /^\d+$/).test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// A typed decimal. It is read as a number, so 0.5, .5 and 0.50 are the same answer: is(want) compares to within 0.000000001.
function makeDecimal(host, label, ctx, o) {
  o = o || {};
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ir-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="' + (o.max || 8) + '"></span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const text = () => {
    const v = inp.value.replace(/\s+/g, '');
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

// One choice per row. rows: [{ lab, ans: index of the right option, why: [feedback for each wrong option] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="ir-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="ir-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
    list,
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

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ir-wy"><div class="ir-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ir-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- number line ---------- */
// A line from lo to hi cut into n equal gaps.
// o: { lo, hi, n, dp: decimal places in the labels, labs: 'all' or the marks to label, sq: { mark: its square, written small under the label },
//      band: a gap shaded blue (the gap that holds the number still being found), bandLab: its label,
//      pts: [{ v, lab }] known numbers as yellow points, tap: true (the student taps a gap), sel: the gap chosen }
const LX0 = 28, LX1 = 436, LW = 464;
const fx = (v, dp) => v.toFixed(dp);
function lineSvg(o, live) {
  const X = k => LX0 + k / o.n * (LX1 - LX0), XV = v => LX0 + (v - o.lo) / (o.hi - o.lo) * (LX1 - LX0);
  const val = k => o.lo + k * (o.hi - o.lo) / o.n, y = o.pts || o.band != null || o.sel != null || o.tap ? 34 : 16;
  const labs = o.labs === 'all' ? [...Array(o.n + 1).keys()] : o.labs || [0, o.n], sq = o.sq || {};
  // squares: two long ones on neighbouring marks are pushed apart so they do not touch (and so are their labels, when those are long)
  const ks = Object.keys(sq).map(Number).sort((a, b) => a - b), apart = ks.length === 2 && ks[1] - ks[0] === 1 && String(sq[ks[0]]).length > 5;
  let s = '';
  const band = (k, cls) => '<rect class="' + cls + '" x="' + X(k).toFixed(1) + '" y="' + (y - 11) + '" width="' + (X(k + 1) - X(k)).toFixed(1) + '" height="22" rx="3"/>';
  if (o.band != null) s += band(o.band, 'ir-band') + (o.bandLab ? '<text class="ir-bl" x="' + ((X(o.band) + X(o.band + 1)) / 2).toFixed(1) + '" y="' + (y - 17) + '" text-anchor="middle">' + o.bandLab + '</text>' : '');
  if (o.sel != null) s += band(o.sel, 'ir-sel');
  s += '<line class="ir-ax" x1="' + (LX0 - 16) + '" y1="' + y + '" x2="' + (LX1 + 16) + '" y2="' + y + '"/>';
  for (let k = 0; k <= o.n; k++) {
    const big = k === 0 || k === o.n || labs.includes(k), t = big ? 9 : 5, xs = X(k).toFixed(1);
    s += '<line class="ir-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (y - t) + '" x2="' + xs + '" y2="' + (y + t) + '"/>';
    if (labs.includes(k)) {
      const far = apart && o.dp > 3 && ks.includes(k), right = k === ks[1];
      s += '<text class="ir-lb" x="' + (far ? (X(k) + (right ? -12 : 12)).toFixed(1) : xs) + '" y="' + (y + 26) + '" text-anchor="' + (far ? (right ? 'start' : 'end') : 'middle') + '">' + fx(val(k), o.dp) + '</text>';
    }
  }
  ks.forEach((k, i) => {
    const x = X(k), anchor = apart ? (i ? 'start' : 'end') : 'middle', tx = apart ? (i ? x - 9 : x + 9) : x;
    s += '<line class="ir-sl" x1="' + x.toFixed(1) + '" y1="' + (y + 31) + '" x2="' + x.toFixed(1) + '" y2="' + (y + 37) + '"/>' +
      '<text class="ir-sq" x="' + tx.toFixed(1) + '" y="' + (y + 50) + '" text-anchor="' + anchor + '">' + sq[k] + '</text>';
  });
  (o.pts || []).forEach(p => {
    const x = XV(p.v).toFixed(1);
    s += '<circle class="ir-pt" cx="' + x + '" cy="' + y + '" r="6"/><text class="ir-pl" x="' + x + '" y="' + (y - 14) + '" text-anchor="middle">' + p.lab + '</text>';
  });
  if (live && o.tap) {
    for (let k = 0; k < o.n; k++) {
      s += '<rect class="ir-hit" data-k="' + k + '" tabindex="0" role="button" aria-pressed="' + (o.sel === k) + '" aria-label="Between ' + fx(val(k), o.dp) + ' and ' + fx(val(k + 1), o.dp) +
        '" x="' + X(k).toFixed(1) + '" y="' + (y - 20) + '" width="' + (X(k + 1) - X(k)).toFixed(1) + '" height="40"/>';
    }
  }
  const H = y + (ks.length ? 58 : 34);
  const say = 'Number line from ' + fx(o.lo, o.dp) + ' to ' + fx(o.hi, o.dp) + ' in ' + o.n + ' equal steps' +
    (ks.length ? '. Squares: ' + ks.map(k => fx(val(k), o.dp) + ' squared is ' + sq[k]).join(', ') : '') +
    (o.band != null ? '. The gap from ' + fx(val(o.band), o.dp) + ' to ' + fx(val(o.band + 1), o.dp) + ' is shaded' + (o.bandLab ? ' and labelled ' + o.bandLab : '') : '') +
    ((o.pts || []).length ? '. Points: ' + o.pts.map(p => p.lab).join(', ') : '');
  return '<svg class="ir-svg' + (labs.length > 8 && o.dp > 2 ? ' dense' : '') + '" viewBox="0 0 ' + LW + ' ' + H + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + say + '">' + s + '</svg>';
}
const linePic = o => '<div class="ir-line">' + lineSvg(o, false) + '</div>';

// The line on a card. update(o) redraws it with a new line (a zoom) or with changes. With o.tap the student taps a gap.
function makeLine(host, o, onchange) {
  o = Object.assign({}, o);
  const box = h('<div class="ir-line"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = lineSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.ir-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(k, key) {
    if (locked) return;
    o.sel = k; box.classList.remove('bad', 'good');
    draw(key ? k : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.ir-hit'); if (el) tap(+el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ir-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(+el.dataset.k, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel == null ? null : o.sel,
    set(k) { o.sel = k; draw(); },
    update(more, replace) { o = replace ? Object.assign({}, more) : Object.assign(o, more); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// Trapping the square root of 2. Each level is the tenth of the level before that holds it; the squares of the two marks either side are shown.
const R2 = '√2';
const ZOOM = [
  { lo: 1, hi: 2, n: 10, dp: 1, labs: [0, 3, 4, 5, 6, 10], sq: { 3: '1.69', 4: '1.96', 5: '2.25', 6: '2.56' }, gap: 4 },
  { lo: 1.4, hi: 1.5, n: 10, dp: 2, labs: [0, 1, 2, 10], sq: { 1: '1.9881', 2: '2.0164' }, gap: 1 },
  { lo: 1.41, hi: 1.42, n: 10, dp: 3, labs: [0, 4, 5, 10], sq: { 4: '1.999396', 5: '2.002225' }, gap: 4 },
  { lo: 1.414, hi: 1.415, n: 10, dp: 4, labs: [0, 2, 3, 10], sq: { 2: '1.99996164', 3: '2.00024449' }, gap: 2 }
];
// A level with the gap that holds the square root of 2 shaded.
const found = i => Object.assign({}, ZOOM[i], { band: ZOOM[i].gap, bandLab: R2 });
const SQNOTE = 'The small number under a mark is its square.';

// A line with a Zoom in button: each press replaces the line with the tenth that holds the number.
// levels: the lines, in order. start: the one shown first.
function makeZoom(host, levels, start) {
  let at = start || 0;
  const box = h('<div class="ir-zoom"></div>');
  const line = makeLine(box, levels[at]);
  const btn = h('<button type="button" class="btn ghost ir-zb">Zoom in</button>');
  const cap = h('<p class="ir-cap"></p>');
  const say = () => { const L = levels[at]; cap.textContent = 'This line runs from ' + fx(L.lo, L.dp) + ' to ' + fx(L.hi, L.dp) + '.'; btn.disabled = at >= levels.length - 1; };
  btn.onclick = () => { if (at < levels.length - 1) { at++; line.update(levels[at], true); say(); } };
  box.append(cap, btn);
  say();
  host.append(box);
  return { at: () => at, last: () => at >= levels.length - 1, go(i) { at = i; line.update(levels[at], true); say(); }, line, lock() { btn.remove(); } };
}

/* ---------- circles ---------- */
// A circle with its diameter drawn across it. list: [{ name, d, c, r: radius in the drawing, q: the quotient, once it is known }]
function circlePic(list) {
  let x = 0, s = '';
  const say = [];
  list.forEach(o => {
    const w = Math.max(2 * o.r + 20, 196), cx = x + w / 2, cy = 70;
    s += '<circle class="ir-circ" cx="' + cx + '" cy="' + cy + '" r="' + o.r + '"/><line class="ir-dia" x1="' + (cx - o.r) + '" y1="' + cy + '" x2="' + (cx + o.r) + '" y2="' + cy + '"/>' +
      '<text class="ir-ct" x="' + cx + '" y="' + (cy - 6) + '" text-anchor="middle">' + o.d + ' cm</text>' +
      '<text class="ir-cn" x="' + cx + '" y="146" text-anchor="middle">' + o.name + ': about ' + o.c + ' cm around</text>' +
      (o.q ? '<text class="ir-cq" x="' + cx + '" y="166" text-anchor="middle">' + o.c + ' ÷ ' + o.d + ' = ' + o.q + '</text>' : '');
    say.push(o.name + ': a circle with diameter ' + o.d + ' cm and circumference about ' + o.c + ' cm' + (o.q ? ', and ' + o.c + ' divided by ' + o.d + ' is ' + o.q : ''));
    x += w + 16;
  });
  return '<div class="ir-circs" style="max-width:' + ((x - 16) / 16).toFixed(1) + 'rem"><svg viewBox="0 0 ' + (x - 16) + ' ' + (list.some(o => o.q) ? 172 : 152) + '" role="img" aria-label="' + say.join('. ') + '">' + s + '</svg></div>';
}
const WHEEL = { name: 'Wheel', d: 10, c: 31.4, r: 31 }, PLATE = { name: 'Plate', d: 20, c: 62.8, r: 62 };
const withQ = o => Object.assign({}, o, { q: '3.14' });

/* ---------- put in order ---------- */
// Chips go into slots from least to greatest: tap a chip to put it in the next empty slot, tap a placed chip to take it out.
// chips: [{ id, html, say }]
function makeOrder(host, chips, ctx) {
  const put = chips.map(() => null);
  let locked = false;
  const box = h('<div class="ir-ord"><div class="ir-slots"></div><div class="ir-tray" role="group" aria-label="Numbers to place"></div></div>');
  const slotsEl = box.firstElementChild, tray = box.lastElementChild;
  function draw() {
    slotsEl.replaceChildren();
    put.forEach((i, k) => {
      const cap = k === 0 ? 'least' : k === put.length - 1 ? 'greatest' : '';
      const slot = h('<div class="ir-slot"><div class="ir-hole"></div><small>' + cap + '</small></div>');
      if (i != null) {
        const b = h('<button type="button" class="ir-chip" aria-label="' + chips[i].say + ', in place ' + (k + 1) + '. Tap to take it out">' + chips[i].html + '</button>');
        b.disabled = locked;
        b.onclick = () => { if (locked) return; put[k] = null; box.classList.remove('bad', 'good'); draw(); ctx.touch(false); };
        slot.firstElementChild.append(b);
      }
      slotsEl.append(slot);
    });
    tray.replaceChildren();
    chips.forEach((c, i) => {
      if (put.includes(i)) return;
      const b = h('<button type="button" class="ir-chip" aria-label="' + c.say + '">' + c.html + '</button>');
      b.onclick = () => { if (locked) return; const k = put.indexOf(null); if (k < 0) return; put[k] = i; box.classList.remove('bad', 'good'); draw(); ctx.touch(put.every(p => p != null)); };
      tray.append(b);
    });
  }
  draw();
  host.append(box);
  return {
    order: () => put.map(i => i == null ? null : chips[i].id),
    set(ids) { ids.forEach((id, k) => { put[k] = chips.findIndex(c => c.id === id); }); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- cards ---------- */
const PI = mx('π');
const rt = n => mx('√' + n);
const between = (bl, lo, hi) => { const v = bl.vals(); return Math.abs(Math.min(v[0], v[1]) - lo) < 1e-9 && Math.abs(Math.max(v[0], v[1]) - hi) < 1e-9; };
const TWO = 'Type a number in each box, using digits and a decimal point.';
const BOXES = '<span>Between</span>{}<span>and</span>{}';
const PILINE = { lo: 3.14, hi: 3.143, n: 3, dp: 3, labs: 'all', pts: [{ v: 3.14, lab: '3.14' }, { v: Math.PI, lab: 'π' }, { v: 22 / 7, lab: '22/7' }] };
const ROOT50 = { lo: 6, hi: 9, n: 3, dp: 0, labs: 'all', sq: { 0: '36', 1: '49', 2: '64', 3: '81' } };

const cards = [

/* 1 */ {
  prompt: 'A square has an area of exactly 2 m². How long is its side? Use the squares to trap it between two marks next to each other.',
  sub: 'The side is a real length that anyone can draw, yet it turns out to be very hard to write down. ' + SQNOTE,
  why: () => whyBox(linePic(found(0)), 30, [
    'The side times itself must make 2. ' + mx('1.4 × 1.4 = 1.96') + ' is a little too small and ' + mx('1.5 × 1.5 = 2.25') + ' is too big.',
    'So the side is somewhere between 1.4 m and 1.5 m.'
  ]),
  then: {
    prompt: 'Zoom in on the gap from 1.4 to 1.5. Now the side is between which two marks?',
    sub: SQNOTE,
    why: () => whyBox(linePic(found(1)), 30, [
      mx('1.41 × 1.41 = 1.9881') + ' is just under 2, and ' + mx('1.42 × 1.42 = 2.0164') + ' is just over 2.',
      'So the side is between 1.41 m and 1.42 m. The trap is ten times as tight as before.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.line.update(ZOOM[1], true);
      const bl = makeBlanks(ctl, BOXES, ctx, ['The smaller number', 'The greater number'], true);
      return {
        check() {
          const v = bl.vals();
          if (between(bl, 1.41, 1.42)) return true;
          bl.mark('bad');
          if (v.some(isNaN)) return TWO;
          if (between(bl, 1.4, 1.5)) return 'That was the trap before the zoom, and it is still true. Use the new marks to make it tighter.';
          if (between(bl, 1.9881, 2.0164)) return 'Those are the two squares. Give the two numbers that were squared: the labels above them.';
          if (between(bl, 1.42, 1.43)) return mx('1.42 × 1.42 = 2.0164') + ' is already more than 2, so the side is less than 1.42.';
          if (between(bl, 1.4, 1.41)) return mx('1.41 × 1.41 = 1.9881') + ' is still less than 2, so the side is more than 1.41.';
          return 'Find the two marks next to each other whose squares sit either side of 2.';
        },
        win: () => 'Between 1.41 and 1.42. ' + mx('1.41² = 1.9881') + ' is just under 2 and ' + mx('1.42² = 2.0164') + ' is just over.',
        won() { bl.mark('good'); bl.lock(); p1.line.update(found(1), true); },
        solve() { bl.set(['1.41', '1.42']); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const line = makeLine(stage, ZOOM[0]);
    const bl = makeBlanks(ctl, BOXES, ctx, ['The smaller number', 'The greater number'], true);
    return {
      line,
      check() {
        const v = bl.vals();
        if (between(bl, 1.4, 1.5)) return true;
        bl.mark('bad');
        if (v.some(isNaN)) return TWO;
        if (between(bl, 1, 2)) return 'True, but the marks can trap it much more tightly. Look at the squares under the marks: which two sit either side of 2?';
        if (between(bl, 1.96, 2.25)) return 'Those are the two squares. Give the two numbers that were squared: the labels above them.';
        if (between(bl, 1.3, 1.4)) return mx('1.4 × 1.4 = 1.96') + ' is still less than 2, so the side is more than 1.4.';
        if (between(bl, 1.5, 1.6)) return mx('1.5 × 1.5 = 2.25') + ' is already more than 2, so the side is less than 1.5.';
        if (v.includes(2)) return 'The area is 2, but the side is shorter than 2 m: ' + mx('2 × 2 = 4') + '. Find two marks whose squares sit either side of 2.';
        return 'Find the two marks next to each other whose squares sit either side of 2.';
      },
      win: () => 'Between 1.4 and 1.5. ' + mx('1.4² = 1.96') + ' is less than 2 and ' + mx('1.5² = 2.25') + ' is more than 2.',
      won() { bl.mark('good'); bl.lock(); line.update(found(0), true); },
      solve() { bl.set(['1.4', '1.5']); },
      recap: () => 'The side of a square of area 2 m² is between 1.4 m and 1.5 m.'
    };
  }
},

/* 2 */ {
  prompt: 'That side length is called ' + rt(2) + '. Zoom in once more. Which statement is true?',
  sub: rt(2) + ' is the square root of 2: the number whose square is exactly 2. ' + SQNOTE,
  why: () => whyBox(linePic(found(2)), 30, [
    mx('1.414² = 1.999396') + ' is just under 2, and ' + mx('1.415² = 2.002225') + ' is just over 2.',
    'Neither square is exactly 2, so ' + rt(2) + ' is neither 1.414 nor 1.415. It lies between them.'
  ]),
  build(stage, ctl, ctx) {
    const zm = makeZoom(stage, [found(1), ZOOM[2]], 0);
    const ch = makeChoices(ctl, [rt(2) + ' is exactly 1.414.', rt(2) + ' is between 1.414 and 1.415.', rt(2) + ' is exactly 1.415.', rt(2) + ' is between 1.415 and 1.416.'], ctx);
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (!zm.last()) return 'Press Zoom in first. The new line shows the squares of 1.414 and 1.415.';
        if (s === 0) return 'Look at the square under 1.414. Is it exactly 2?';
        if (s === 2) return 'Look at the square under 1.415. Is it exactly 2?';
        return 'Look at the square under 1.415. It is already more than 2, so ' + rt(2) + ' cannot be greater than 1.415.';
      },
      win: () => 'Between 1.414 and 1.415. ' + mx('1.414² = 1.999396') + ' is under 2 and ' + mx('1.415² = 2.002225') + ' is over 2.',
      won() { ch.mark(1, 'good'); ch.lock(); zm.lock(); zm.go(1); zm.line.update(found(2), true); },
      solve() { zm.go(1); ch.set([1]); }
    };
  }
},

/* 3 */ {
  prompt: 'If you keep zooming, will the decimal for ' + rt(2) + ' ever stop, or start to repeat?',
  sub: 'Zoom in to see one more decimal place. ' + SQNOTE,
  why: () => whyBox(linePic(found(3)), 30, [
    'Each zoom gives one more digit, but no square ever comes out as exactly 2: ' + rt(2) + ' = 1.41421356…',
    'A decimal that stops or repeats can be written as a fraction. Mathematicians have proved that no fraction squares to exactly 2.'
  ]),
  build(stage, ctl, ctx) {
    const zm = makeZoom(stage, [found(2), ZOOM[3]], 0);
    const ch = makeChoices(ctl, ['Yes. It stops in the end.', 'Yes. It starts to repeat.', 'No. It never stops and never repeats.'], ctx);
    ch.wrap.classList.add('ir-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'If it stopped, ' + rt(2) + ' would be a decimal such as 1.414, and its square would be exactly 2. Has any square come out as exactly 2 so far?';
        return 'A decimal that repeats can be written as a fraction, the way ' + rec('0.', '3') + ' is ' + fr(1, 3, '.') + ' No fraction has a square of exactly 2.';
      },
      win: () => 'It never stops and never repeats: ' + rt(2) + ' = 1.41421356… Every zoom gives a new digit, and no pattern ever sets in.',
      won() { ch.mark(2, 'good'); ch.lock(); zm.lock(); zm.go(1); zm.line.update(found(3), true); },
      solve() { ch.set([2]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'An <b>irrational number</b> cannot be written as a fraction of two whole numbers. Its decimal <b>never ends and never repeats</b>.',
  sub: rt(2) + ' is irrational. A number that can be written as a fraction is called a <b>rational number</b>: its decimal stops or repeats.',
  show(stage) { stage.append(h(linePic(found(2)))); }
},

/* 5 */ {
  prompt: 'Is each number rational or irrational?',
  sub: 'A rational number can be written as a fraction. Its decimal stops or repeats.',
  why: () => whyBox('<div class="ir-eqs">' + [rt(9) + ' = 3', mx(rec('0.', '3') + ' = ' + fr(1, 3)), mx('−5 = ' + fr('−5', 1)), mx('1.25 = ' + fr(5, 4))].map(e => '<span>' + e + '</span>').join('') + '</div>', 13, [
    rt(9) + ', ' + rec('0.', '3', ',') + ' ' + fr(22, 7, ',') + ' −5 and 1.25 can each be written as a fraction, so they are rational.',
    rt(2) + ', ' + rt(10) + ' and ' + PI + ' have decimals that never end and never repeat, so they are irrational.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const R = (lab, w) => ({ lab, ans: 0, why: [null, w] }), I = (lab, w) => ({ lab, ans: 1, why: [w, null] });
    const pk = makePick(ctl, [
      R(rt(9), 'Work out ' + rt(9) + ' first. Which number times itself makes 9?'),
      I(rt(2), 'You trapped ' + rt(2) + ' between closer and closer decimals, and it never landed on one. Does its decimal stop or repeat?'),
      R(rec('0.', '3'), rec('0.', '3') + ' never ends, but look at its digits: they repeat. A decimal that repeats can be written as a fraction.'),
      I(mx('π = 3.14159…'), 'The digits of ' + PI + ' never end and never fall into a repeating block. Can a decimal like that be written as a fraction?'),
      R(mx(fr(22, 7)), fr(22, 7) + ' is already written as a fraction of two whole numbers.'),
      R(mx('−5'), '−5 can be written as a fraction too. Try writing it with a denominator of 1.'),
      I(rt(10), mx('3 × 3 = 9') + ' and ' + mx('4 × 4 = 16') + ', so no whole number has a square of 10. Does a square root like that have a decimal that stops?'),
      R(mx('1.25'), '1.25 stops after two decimal places, so it is a number of hundredths. Can a number of hundredths be written as a fraction?')
    ], ['Rational', 'Irrational'], ctx);
    pk.list.classList.add('ir-two');
    return {
      check() { return pk.judge(); },
      win: () => rt(2) + ', ' + PI + ' and ' + rt(10) + ' are irrational. The other five can each be written as a fraction: ' + rt(9) + ' is 3, and ' + rec('0.', '3') + ' is ' + fr(1, 3, '.'),
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 6 */ {
  prompt: 'Zoe says ' + rec('0.', '3') + ' is irrational “because it never ends”. Is she correct?',
  why: () => whyBox('<div class="ir-eqs one"><span>' + mx(fr(1, 3) + ' = 0.3333… = ') + rec('0.', '3') + '</span><span>' + rt(2) + mx(' = 1.41421356…') + '</span></div>', 14, [
    rec('0.', '3') + ' never ends, but it repeats, and it is exactly ' + fr(1, 3, '.') + ' A number that can be written as a fraction is rational.',
    'An irrational number needs both: a decimal that never ends and never repeats, like ' + rt(2) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Yes. A decimal that never ends is irrational.', 'No. It is rational: it repeats, and it is equal to <span class="ir-nw">' + fr(1, 3) + '.</span>', 'Yes. It is irrational because it has no last digit.'], ctx);
    ch.wrap.classList.add('ir-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Never ending is only half of it. An irrational decimal also never repeats. What do the digits of ' + rec('0.', '3') + ' do?';
        return rec('0.', '3') + ' has no last digit, but every digit after the point is the same. Which fraction did the last lesson write as ' + rec('0.', '3', '?');
      },
      win: () => 'It is rational. ' + rec('0.', '3') + ' never ends, but it repeats, and it is exactly ' + fr(1, 3, '.') + ' Irrational means never ending and never repeating.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 7 */ {
  prompt: 'Choose every square root that is a rational number.',
  why: () => whyBox('<div class="ir-eqs">' + [rt(1) + ' = 1', rt(16) + ' = 4', rt(25) + ' = 5'].map(e => '<span>' + e + '</span>').join('') + '</div>', 15, [
    '1, 16 and 25 are perfect squares: ' + mx('1 × 1 = 1') + ', ' + mx('4 × 4 = 16') + ' and ' + mx('5 × 5 = 25') + '. Their square roots are whole numbers.',
    '17 and 20 lie between ' + mx('4 × 4 = 16') + ' and ' + mx('5 × 5 = 25') + ', so they are not perfect squares. ' + rt(17) + ' and ' + rt(20) + ' are irrational.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [rt(1), rt(16), rt(17), rt(20), rt(25)], ctx, true);
    ch.wrap.classList.add('ir-five');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 3 && [0, 1, 4].every(i => s.includes(i))) return true;
        if (s.includes(2)) { ch.mark(2, 'bad'); return mx('4 × 4 = 16') + ' and ' + mx('5 × 5 = 25') + '. Is there a whole number whose square is 17?'; }
        if (s.includes(3)) { ch.mark(3, 'bad'); return '20 is a round number, but look for a whole number whose square is 20: ' + mx('4 × 4 = 16') + ' and ' + mx('5 × 5 = 25') + '.'; }
        if (!s.includes(0) && s.includes(1) && s.includes(4)) return 'There is one more. A whole number is rational too. Which number times itself makes 1?';
        return 'There are more. Look for the perfect squares: numbers made by multiplying a whole number by itself.';
      },
      win: () => rt(1) + ' = 1, ' + rt(16) + ' = 4 and ' + rt(25) + ' = 5. The square root of a perfect square is a whole number, so it is rational.',
      won() { [0, 1, 4].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 1, 4]); }
    };
  }
},

/* 8 */ {
  prompt: 'A wheel has a diameter of 10 cm and a circumference of about 31.4 cm. What is the circumference divided by the diameter?',
  sub: 'Every wheel, coin and plate hides the same number.',
  why: () => whyBox(circlePic([withQ(WHEEL)]), 12, [
    mx('31.4 ÷ 10 = 3.14') + '. Dividing by 10 moves each digit one place to the right.',
    'The distance around the wheel is a little more than 3 times the distance across it.'
  ]),
  then: {
    prompt: 'A plate has a diameter of 20 cm and a circumference of about 62.8 cm. What is its circumference divided by its diameter?',
    why: () => whyBox(circlePic([withQ(WHEEL), withQ(PLATE)]), 30, [
      mx('62.8 ÷ 20 = 3.14') + ': halve 62.8 to get 31.4, then divide by 10.',
      'The plate is twice as wide and twice as far around, so the answer is the same. Every circle gives this same number. It is called ' + PI + ', and it is about 3.14.'
    ]),
    build(stage, ctl, ctx) {
      stage.replaceChildren(h(circlePic([withQ(WHEEL), PLATE])));
      const ans = makeDecimal(ctl, mx('62.8 ÷ 20 ='), ctx);
      return {
        check() {
          const v = ans.value();
          if (ans.is(3.14)) return true;
          ans.mark('bad');
          if (isNaN(v)) return DEC;
          if (ans.is(6.28)) return '6.28 is ' + mx('62.8 ÷ 10') + '. The diameter is 20 cm, so there is still a 2 to divide by.';
          if (ans.is(1256)) return '1256 is ' + mx('62.8 × 20') + '. Divide the circumference by the diameter.';
          if (ans.is(42.8)) return '42.8 is ' + mx('62.8 − 20') + '. Divide the circumference by the diameter.';
          if (ans.is(31.4)) return '31.4 is ' + mx('62.8 ÷ 2') + '. The diameter is 20 cm, so there is still a 10 to divide by.';
          if (v < 1) return 'The circumference is greater than the diameter, so the answer is more than 1. Work out ' + mx('62.8 ÷ 20') + '.';
          return 'Divide 62.8 by 20. One way: halve 62.8, then divide by 10.';
        },
        win: () => 'About 3.14 again. For every circle, the circumference divided by the diameter is the same number. It is called ' + PI + ', and it is about 3.14.',
        won() { ans.mark('good'); ans.lock(); stage.replaceChildren(h(circlePic([withQ(WHEEL), withQ(PLATE)]))); },
        solve() { ans.set('3.14'); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.append(h(circlePic([WHEEL])));
    const ans = makeDecimal(ctl, mx('31.4 ÷ 10 ='), ctx);
    return {
      check() {
        const v = ans.value();
        if (ans.is(3.14)) return true;
        ans.mark('bad');
        if (isNaN(v)) return DEC;
        if (ans.is(314)) return '314 is ' + mx('31.4 × 10') + '. Divide the circumference by the diameter.';
        if (ans.is(21.4)) return '21.4 is ' + mx('31.4 − 10') + '. Divide the circumference by the diameter.';
        if (ans.is(41.4)) return '41.4 is ' + mx('31.4 + 10') + '. Divide the circumference by the diameter.';
        if (ans.is(31.4)) return '31.4 is the circumference. Divide it by the diameter, 10.';
        if (v < 1) return 'The circumference is greater than the diameter, so the answer is more than 1. Work out ' + mx('31.4 ÷ 10') + '.';
        return 'Divide 31.4 by 10. Dividing by 10 moves each digit one place to the right.';
      },
      win: () => mx('31.4 ÷ 10 = 3.14') + '. The wheel is a little more than 3 times as far around as it is across.',
      won() { ans.mark('good'); ans.lock(); stage.replaceChildren(h(circlePic([withQ(WHEEL)]))); },
      solve() { ans.set('3.14'); },
      recap: () => 'Wheel: ' + mx('31.4 ÷ 10 = 3.14') + '.'
    };
  }
},

/* 9 */ {
  prompt: 'Measured more exactly, ' + mx('π = 3.14159…') + ' This line runs from 3.14 to 3.15. Tap the gap that holds ' + PI + '.',
  why: () => whyBox(linePic({ lo: 3.14, hi: 3.15, n: 10, dp: 3, labs: 'all', band: 1, pts: [{ v: Math.PI, lab: 'π' }] }), 30, [
    mx('π = 3.14159…') + ' is more than 3.141 and less than 3.142.',
    'So ' + mx('3.141 < π < 3.142') + '. Its place on the line is exact, even though its decimal never ends.'
  ]),
  build(stage, ctl, ctx) {
    const line = makeLine(stage, { lo: 3.14, hi: 3.15, n: 10, dp: 3, labs: 'all', tap: true }, () => ctx.touch(true));
    return {
      check() {
        const k = line.sel();
        if (k === 1) return true;
        line.mark('bad');
        if (k === 0) return 'Every number in that gap starts 3.140. Read the first three decimal places of ' + PI + '.';
        if (k === 5) return 'The 5 in 3.14159 is in the fourth decimal place. The marks count thousandths, the third decimal place.';
        if (k === 9) return 'The 9 in 3.14159 is in the fifth decimal place. The marks count thousandths, the third decimal place.';
        return 'Every number in that gap starts 3.14' + k + '. Read the first three decimal places of ' + PI + '.';
      },
      win: () => mx('3.141 < π < 3.142') + '. ' + PI + ' starts 3.141, so it is past 3.141 and short of 3.142.',
      won() { line.lock(); line.update({ tap: false, sel: null, band: 1, pts: [{ v: Math.PI, lab: 'π' }] }); line.mark('good'); },
      solve() { line.set(1); }
    };
  }
},

/* 10 */ {
  prompt: fr(22, 7) + mx(' = 3.142857…') + ' and ' + mx('π = 3.141592…') + ' Is ' + PI + ' equal to ' + fr(22, 7, '?'),
  why: () => whyBox(linePic(PILINE), 30, [
    'The first two decimal places match. In the third place ' + fr(22, 7) + ' has a 2 and ' + PI + ' has a 1.',
    'So ' + fr(22, 7) + ' is slightly greater than ' + PI + '. It is a handy fraction that is close to ' + PI + ', not equal to it.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Yes. They are equal.', 'No. ' + fr(22, 7) + ' is slightly less than ' + PI + '.', 'No. ' + fr(22, 7) + ' is slightly greater than ' + PI + '.'], ctx);
    ch.wrap.classList.add('ir-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Compare the two decimals one place at a time. They match at first. Where do they first differ?';
        return 'They are not equal, but check which is greater. Find the first decimal place where they differ and compare those two digits.';
      },
      win: () => 'No. ' + fr(22, 7) + ' = 3.142… is slightly greater than ' + PI + ' = 3.141… Besides, ' + fr(22, 7) + ' is a fraction, and ' + PI + ' is irrational.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 11 */ {
  prompt: 'Which is closer to ' + PI + ': 3.14 or ' + fr(22, 7, '?'),
  sub: mx('π = 3.14159…') + ' and ' + fr(22, 7) + mx(' = 3.14285…'),
  why: () => whyBox(linePic(PILINE), 30, [
    'From 3.14 up to ' + PI + ' is about ' + mx('3.1416 − 3.1400 = 0.0016') + '.',
    'From ' + PI + ' up to ' + fr(22, 7) + ' is about ' + mx('3.1429 − 3.1416 = 0.0013') + '. That gap is smaller, so ' + fr(22, 7) + ' is closer.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('3.14'), mx(fr(22, 7)), 'They are equally close.'], ctx);
    ch.wrap.classList.add('ir-three', 'ir-mid');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return '3.14 is the usual short way to write ' + PI + ', but closeness is about the size of the gap. Round all three to 4 decimal places, then subtract to find each gap.';
        return 'One is below ' + PI + ' and one is above, but the gaps are not the same size. Round all three to 4 decimal places, then subtract to find each gap.';
      },
      win: () => fr(22, 7) + ' is closer. It is about 0.0013 above ' + PI + ', and 3.14 is about 0.0016 below.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>π</b> is the circumference of any circle divided by its diameter. It is <b>irrational</b>.',
  sub: '3.14 and ' + fr(22, 7) + ' are close to ' + PI + ', not equal to it: ' + mx('π = 3.14159265…') + ' never ends and never repeats.',
  show(stage) { stage.append(h(linePic(PILINE))); }
},

/* 13 */ {
  prompt: 'Tap the gap that holds ' + rt(5) + ' on this line from 2 to 3.',
  sub: SQNOTE,
  why: () => whyBox(linePic({ lo: 2, hi: 3, n: 10, dp: 1, labs: 'all', sq: { 2: '4.84', 3: '5.29' }, band: 2, bandLab: '√5' }), 30, [
    mx('2.2² = 4.84') + ' is less than 5, and ' + mx('2.3² = 5.29') + ' is more than 5.',
    'So ' + rt(5) + ' is between 2.2 and 2.3. It is irrational, but it still has its own place on the number line.'
  ]),
  build(stage, ctl, ctx) {
    const line = makeLine(stage, { lo: 2, hi: 3, n: 10, dp: 1, labs: 'all', sq: { 1: '4.41', 2: '4.84', 3: '5.29', 4: '5.76' }, tap: true }, () => ctx.touch(true));
    return {
      check() {
        const k = line.sel();
        if (k === 2) return true;
        line.mark('bad');
        if (k === 1) return mx('2.2² = 4.84') + ' is still less than 5, so ' + rt(5) + ' is more than 2.2.';
        if (k === 3) return mx('2.3² = 5.29') + ' is already more than 5, so ' + rt(5) + ' is less than 2.3.';
        if (k === 4 || k === 5) return 'Half of 5 is 2.5, but a square root is not a half: ' + mx('2.5 × 2.5 = 6.25') + '. Find two squares that sit either side of 5.';
        if (k === 0) return mx('2.1² = 4.41') + ' is less than 5, so ' + rt(5) + ' is more than 2.1. Find two squares that sit either side of 5.';
        return 'Those marks are past 2.4, and ' + mx('2.4² = 5.76') + ' is already more than 5. Find the two marks whose squares sit either side of 5.';
      },
      win: () => 'Between 2.2 and 2.3. ' + mx('2.2² = 4.84') + ' is less than 5 and ' + mx('2.3² = 5.29') + ' is more than 5.',
      won() { line.lock(); line.update({ tap: false, sel: null, band: 2, bandLab: '√5' }); line.mark('good'); },
      solve() { line.set(2); }
    };
  }
},

/* 14 */ {
  prompt: rt(50) + ' is between which two whole numbers?',
  why: () => whyBox(linePic(Object.assign({}, ROOT50, { band: 1, bandLab: '√50' })), 30, [
    mx('7² = 49') + ' is less than 50, and ' + mx('8² = 64') + ' is more than 50.',
    'So ' + rt(50) + ' is between 7 and 8.'
  ]),
  then: {
    prompt: 'Is ' + rt(50) + ' closer to 7 or to 8?',
    why: () => whyBox(linePic(Object.assign({}, ROOT50, { pts: [{ v: Math.sqrt(50), lab: '√50' }] })), 30, [
      mx('7² = 49') + ' is only 1 away from 50. ' + mx('8² = 64') + ' is 14 away.',
      'So ' + rt(50) + ' is only a little more than 7: about 7.07.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ch = makeChoices(ctl, ['7', '8', 'It is exactly halfway.'].map((s, i) => i < 2 ? mx(s) : s), ctx);
      ch.wrap.classList.add('ir-three', 'ir-mid');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 0) return true;
          ch.mark(s, 'bad');
          if (s === 1) return 'Compare 50 with the two squares under the marks. How far is 50 from 49, and how far is it from 64?';
          return 'Halfway would be 7.5, and ' + mx('7.5 × 7.5 = 56.25') + ', which is well over 50. How far is 50 from each of the two squares?';
        },
        win: () => 'Closer to 7. 50 is only 1 more than ' + mx('7² = 49') + ', but 14 less than ' + mx('8² = 64') + '.',
        won() { ch.mark(0, 'good'); ch.lock(); p1.line.update(Object.assign({}, ROOT50, { pts: [{ v: Math.sqrt(50), lab: '√50' }] }), true); },
        solve() { ch.set([0]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const line = makeLine(stage, ROOT50);
    const bl = makeBlanks(ctl, BOXES, ctx, ['The smaller whole number', 'The greater whole number'], true);
    return {
      line,
      check() {
        const v = bl.vals(), lo = Math.min(v[0], v[1]), hi = Math.max(v[0], v[1]);
        if (lo === 7 && hi === 8) return true;
        bl.mark('bad');
        if (v.some(isNaN)) return TWO;
        if (!Number.isInteger(lo) || !Number.isInteger(hi)) return 'Give two whole numbers. Which two marks have squares either side of 50?';
        if (lo === 49 && hi === 64) return 'Those are the two squares. Give the two whole numbers that were squared.';
        if (lo >= 24 && hi <= 26) return 'Half of 50 is 25, but a square root is not a half: ' + mx('25 × 25 = 625') + '. Which whole numbers have squares close to 50?';
        if (lo === 6 && hi === 7) return mx('7² = 49') + ' is still less than 50, so ' + rt(50) + ' is more than 7.';
        if (lo === 8 && hi === 9) return mx('8² = 64') + ' is already more than 50, so ' + rt(50) + ' is less than 8.';
        if (lo * lo < 50 && hi * hi > 50) return 'True, but give two whole numbers that are next to each other.';
        return 'Look at the squares under the marks. Which two sit either side of 50?';
      },
      win: () => 'Between 7 and 8. ' + mx('7² = 49') + ' is less than 50 and ' + mx('8² = 64') + ' is more than 50.',
      won() { bl.mark('good'); bl.lock(); line.update(Object.assign({}, ROOT50, { band: 1, bandLab: '√50' }), true); },
      solve() { bl.set(['7', '8']); },
      recap: () => rt(50) + ' is between 7 and 8.'
    };
  }
},

/* 15 */ {
  prompt: 'Put these four numbers in order, from least to greatest.',
  sub: mx('π = 3.14159…') + ' and ' + mx('√10 = 3.162…') + ' Tap a number to put it in the next empty place. Tap it again to take it out.',
  why: () => whyBox(linePic({ lo: 3.1, hi: 3.2, n: 10, dp: 2, labs: 'all', pts: [{ v: Math.PI, lab: 'π' }, { v: Math.sqrt(10), lab: '√10' }] }), 30, [
    'All four start with 3, so compare the decimal places: 3.000, 3.141…, 3.162… and 3.500. Only ' + PI + ' and ' + rt(10) + ' are between 3.1 and 3.2.',
    PI + ' and ' + rt(10) + ' both have 1 tenth. In the hundredths, ' + PI + ' has a 4 and ' + rt(10) + ' has a 6, so ' + PI + ' is less.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const od = makeOrder(ctl, [{ id: '3.5', html: mx('3.5'), say: '3.5' }, { id: 'pi', html: mx('π'), say: 'pi' }, { id: '3', html: mx('3'), say: '3' }, { id: 'r10', html: mx('√10'), say: 'the square root of 10' }], ctx);
    const want = ['3', 'pi', 'r10', '3.5'];
    return {
      check() {
        const o = od.order();
        if (o.every((x, i) => x === want[i])) return true;
        od.mark('bad');
        const at = id => o.indexOf(id);
        if (o.every((x, i) => x === want[3 - i])) return 'That is from greatest to least. Start with the least number.';
        if (at('3') !== 0) return '3 is the same as 3.000. Each of the other numbers is 3 and a bit more. Which is least?';
        if (at('3.5') !== 3) return '3.5 has 5 tenths. How many tenths do ' + PI + ' and ' + rt(10) + ' have?';
        return PI + ' and ' + rt(10) + ' both have 1 tenth, so compare their hundredths.';
      },
      win: () => '3, ' + PI + ', ' + rt(10) + ', 3.5. As decimals they are 3.000, 3.141…, 3.162… and 3.500.',
      won() { od.lock(); od.mark('good'); },
      solve() { od.set(want); }
    };
  }
},

/* 16 */ {
  prompt: 'Is ' + rt(7) + ' rational or irrational? Agree or disagree with each student.',
  why: () => whyBox(linePic({ lo: 2, hi: 3, n: 10, dp: 1, labs: [0, 6, 7, 10], sq: { 6: '6.76', 7: '7.29' }, band: 6, bandLab: '√7' }), 30, [
    '7 is not a perfect square: ' + mx('2² = 4') + ' and ' + mx('3² = 9') + '. So ' + rt(7) + ' is irrational, and its decimal never ends or repeats.',
    'A calculator screen shows about 10 digits and rounds the last one. ' + rt(7) + ' = 2.645751311… carries on.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Rational. My calculator shows 2.645751311 and then stops.”', agree: false,
        hint: 'Last lesson a calculator showed ' + mx('2 ÷ 3') + ' as 0.666666667. Does a screen show every digit of a number?', why: 'The screen ran out of room. The digits of ' + rt(7) + ' carry on, with no end and no repeat.' },
      { who: who[1], say: '“Irrational. 7 is not a perfect square, so its root never ends or repeats.”', agree: true,
        hint: mx('2 × 2 = 4') + ' and ' + mx('3 × 3 = 9') + '. Is there a whole number whose square is 7?', why: 'The square root of a whole number that is not a perfect square is irrational.' },
      { who: who[2], say: '“Irrational. It is between 2.6 and 2.7, but no fraction squares to exactly 7.”', agree: true,
        hint: mx('2.6² = 6.76') + ' and ' + mx('2.7² = 7.29') + '. A decimal that stops or repeats is a fraction. Can any such number have a square of exactly 7?', why: mx('2.6² = 6.76') + ' and ' + mx('2.7² = 7.29') + ', so ' + rt(7) + ' is trapped between 2.6 and 2.7, and no fraction lands on it.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam have it. ' + rt(7) + ' is irrational: a calculator shows only the first few digits of a decimal that never ends.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'A number that will not settle'], [4, 'Rational or irrational?'], [7, 'π'], [12, 'On the number line']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'An irrational number has an exact place on the number line, but its decimal never ends or repeats.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('√2') + '<span>An irrational number cannot be written as a fraction. Its decimal never ends and never repeats.</span></li>' +
    '<li>' + art(rec('0.', '3')) + '<span>A recurring decimal is rational: it repeats, and it can be written as a fraction.</span></li>' +
    '<li>' + art('√7') + '<span>The square root of a whole number that is not a perfect square is irrational.</span></li>' +
    '<li>' + art('π') + '<span>An irrational number still has an exact place on the number line. We trap it between rational numbers: ' + mx('3.141 < π < 3.142') + '.</span></li></ul>'));
}
