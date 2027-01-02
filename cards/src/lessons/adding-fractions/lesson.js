// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['common denominator', 'simplest form', 'mixed numeral', 'denominator'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="af-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="af-nw">' + f + after + '</span>' : f;
};

const NEG = '−';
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
  return '<span class="af-nw" role="img" aria-label="' + say + '">' + (lead ? '<span class="af-ld">' + lead + '</span>' : '') +
    (p.r ? '<span class="af-fr"><span>' + p.r + '</span><span>' + d + '</span></span>' : '') + '</span>' + (after ? '<span class="af-nw">' + after + '</span>' : '');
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
  const row = h('<div class="answer af-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim(); return /^\d+$/.test(s) ? +s : NaN; };
  return {
    row,
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// A fraction typed as two boxes: numerator over denominator.
const FBX = '<span class="af-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
// "a/b = ?/d" or "a/b = c/?" with one box. miss: 'top' or 'bot'.
const fixedFr = (a, b) => '<span class="af-fbx"><span class="m">' + a + '</span><i></i><span class="m">' + b + '</span></span>';
const missFr = (known, miss) => '<span class="af-fbx">' + (miss === 'top' ? '{}' : '<span class="m">' + known + '</span>') + '<i></i>' + (miss === 'bot' ? '{}' : '<span class="m">' + known + '</span>') + '</span>';
const EQ = '<span class="m">=</span>';

const WHOLE = 'Type a whole number in each box, using digits only.';
const SWAP = 'The two numbers are the wrong way round. The numerator, which counts the parts, goes on top. The denominator, which names the size of the part, goes on the bottom.';

// A stacked fraction inside a drawing.
function svgFr(x, y, a, b, cls) {
  const w = Math.max(String(a).length, String(b).length) * 4.6 + 4;
  return '<g class="af-sf' + (cls ? ' ' + cls : '') + '"><text x="' + x + '" y="' + (y - 4) + '" text-anchor="middle">' + a + '</text>' +
    '<line x1="' + (x - w) + '" y1="' + y + '" x2="' + (x + w) + '" y2="' + y + '"/><text x="' + x + '" y="' + (y + 15) + '" text-anchor="middle">' + b + '</text></g>';
}

// Fraction strips stacked in a wall, so equal amounts end at the same place.
// rows: [{ n: equal parts, k: parts shaded from the left, name: label on the left,
//          cuts: c (each part cut into c smaller parts, dashed), groups: g (a thick line every g parts),
//          lab: [a, b] or '?' or '' (the fraction beside the strip; default k over n), tap: true (the student shades it), cap: text under it }]
const SW = 360, RH = 42;
function wallSvg(rows, live) {
  const L = rows.some(r => r.name) ? 50 : 8, R = 50;
  let y = 6, s = '';
  const say = [];
  rows.forEach((r, i) => {
    const c = r.cuts || 1, m = r.n * c, w = SW / m, on = r.k * c;
    if (r.name) s += '<text class="af-nm" x="' + (L - 10) + '" y="' + (y + RH / 2 + 5) + '" text-anchor="end">' + r.name + '</text>';
    for (let j = 0; j < m; j++) s += '<rect class="af-p' + (j < on ? ' on' : '') + '" x="' + (L + j * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
    for (let j = 1; j < m; j++) {
      const X = (L + j * w).toFixed(2);
      const cls = r.groups ? (j % r.groups === 0 ? 'af-g' : 'af-b thin') : (j % c === 0 ? 'af-b' : 'af-c');
      s += '<line class="' + cls + '" x1="' + X + '" y1="' + y + '" x2="' + X + '" y2="' + (y + RH) + '"/>';
    }
    s += '<rect class="af-o" x="' + L + '" y="' + y + '" width="' + SW + '" height="' + RH + '" rx="3"/>';
    if (live && r.tap) {
      for (let j = 1; j <= r.n; j++) {
        s += '<rect class="af-hit" data-i="' + i + '" data-j="' + j + '" tabindex="0" role="button" aria-pressed="' + (j <= r.k) + '" aria-label="Part ' + j + ' of ' + r.n + (r.name ? ', ' + r.name : '') +
          '" x="' + (L + (j - 1) * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
      }
    }
    const lab = r.lab === undefined ? [r.k, r.n] : r.lab, lx = L + SW + R / 2 + 2;
    if (lab === '?') s += '<text class="af-q" x="' + lx + '" y="' + (y + RH / 2 + 7) + '" text-anchor="middle">?</text>';
    else if (lab) s += svgFr(lx, y + RH / 2 + 1, lab[0], lab[1], lab[0] === '?' || lab[1] === '?' ? 'q' : '');
    if (r.cap) s += '<text class="af-cap" x="' + (L + SW / 2) + '" y="' + (y + RH + 16) + '" text-anchor="middle">' + r.cap + '</text>';
    say.push((r.name ? r.name + ': ' : '') + 'a strip of ' + m + ' equal parts with ' + on + ' shaded');
    y += RH + (r.cap ? 22 : 0) + 16;
  });
  return '<svg class="af-wall" viewBox="0 0 ' + (L + SW + R) + ' ' + (y - 10) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + say.join('. ') + '">' + s + '</svg>';
}
const wallPic = rows => wallSvg(rows, false);

// The wall on a card. Tapping part j of a tap row shades parts 1 to j; tapping the last shaded part clears it.
function makeWall(host, rows, onchange) {
  rows = rows.map(r => Object.assign({}, r));
  const box = h('<div class="af-wallbox"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = wallSvg(rows, !locked);
    if (focus) { const el = box.querySelector('.af-hit[data-i="' + focus[0] + '"][data-j="' + focus[1] + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(el, key) {
    if (locked) return;
    const i = +el.dataset.i, j = +el.dataset.j;
    rows[i].k = rows[i].k === j ? j - 1 : j;
    box.classList.remove('bad', 'good');
    draw(key ? [i, j] : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.af-hit'); if (el) tap(el, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.af-hit');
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

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="af-wy"><div class="af-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="af-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// Marks a fraction typed as two boxes. want: [a, b], exact. o: { own(a, b): this card's feedback, equal: feedback for an equal fraction
// that is not the one wanted, hint: the fallback, any: true to accept every equivalent fraction }
function gradeFrac(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (a === want[0] && b === want[1]) return true;
  if (o.any && b !== 0 && a * want[1] === b * want[0]) return true;                  // any equivalent fraction
  if (b === 0) { bl.mark('bad', [1]); return 'The denominator counts the equal parts in the whole. It cannot be 0.'; }
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0]) return SWAP;
  if (a * want[1] === b * want[0] && o.equal) return o.equal;
  return o.hint;
}
const PLUS = '<span class="m">+</span>', MINUS = '<span class="m">−</span>';
const ln = s => '<span class="af-ln">' + s + '</span>';
// Two short equations that sit side by side when there is room.
const pair = s => '<span class="af-pair">' + s + '</span>';
// A short sum that must stay on one line.
const nw = s => '<span class="af-nw">' + s.replace(/ (?![^<]*>)/g, '\u00a0') + '</span>';   // non-breaking spaces: the balanced prompt can split a nowrap span
const ONE = 'Type a whole number, using digits only.';

// A rectangle cut into columns by one denominator and rows by the other, so every small part is the same size.
// o: { cols, rows,
//      parts: [{ by: 'col' (the first k columns), 'row' (the first k rows) or 'cell' (k small parts, counted down each column in turn, after the first `from`),
//                k, from, cls: 'p2' for the second amount (purple) }],
//      dash: 'row' or 'col' (draw those cuts dashed: the cuts added to make same-size parts), cap: HTML under the rectangle }
// Shading by 'cell' is the "slide together" state: both amounts as small parts side by side in one rectangle.
const RW = 150, RT = 108;
function rectSvg(o) {
  const cw = RW / o.cols, ch = RT / o.rows, parts = o.parts || [];
  let s = '';
  for (let c = 0; c < o.cols; c++) for (let r = 0; r < o.rows; r++) {
    const idx = c * o.rows + r;
    let cls = '';
    parts.forEach(p => {
      const from = p.from || 0;
      if (p.by === 'col' ? c < p.k : p.by === 'row' ? r < p.k : idx >= from && idx < from + p.k) cls = p.cls ? ' ' + p.cls : ' on';
    });
    s += '<rect class="af-c' + cls + '" x="' + (3 + c * cw).toFixed(2) + '" y="' + (3 + r * ch).toFixed(2) + '" width="' + cw.toFixed(2) + '" height="' + ch.toFixed(2) + '"/>';
  }
  for (let c = 1; c < o.cols; c++) s += '<line class="' + (o.dash === 'col' ? 'af-d' : 'af-l') + '" x1="' + (3 + c * cw).toFixed(2) + '" y1="3" x2="' + (3 + c * cw).toFixed(2) + '" y2="' + (3 + RT) + '"/>';
  for (let r = 1; r < o.rows; r++) s += '<line class="' + (o.dash === 'row' ? 'af-d' : 'af-l') + '" x1="3" y1="' + (3 + r * ch).toFixed(2) + '" x2="' + (3 + RW) + '" y2="' + (3 + r * ch).toFixed(2) + '"/>';
  s += '<rect class="af-ro" x="3" y="3" width="' + RW + '" height="' + RT + '" rx="2"/>';
  const say = parts.map(p => (p.by === 'col' ? plural(p.k, 'column') : p.by === 'row' ? plural(p.k, 'row') : plural(p.k, 'small part')) + ' shaded ' + (p.cls ? 'purple' : 'yellow')).join(', ');
  return '<svg viewBox="0 0 ' + (RW + 6) + ' ' + (RT + 6) + '" role="img" aria-label="A rectangle cut into ' + o.cols + ' columns and ' + o.rows + ' rows, making ' + o.cols * o.rows + ' equal parts' + (say ? ': ' + say : '') + '">' + s + '</svg>';
}
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// A row of rectangles with signs between them: [rectangle, '+', rectangle, '=', rectangle]. A still picture, for Why? panels and bridges.
const rectPic = items => '<div class="af-rects">' + items.map(it => typeof it === 'string' ? '<span class="af-op m">' + it + '</span>'
  : '<figure class="af-rect">' + rectSvg(it) + (it.cap ? '<figcaption>' + it.cap + '</figcaption>' : '') + '</figure>').join('') + '</div>';
// The same row on a card. set(items) redraws it.
function makeRect(host, items) {
  const box = h(rectPic(items));
  host.append(box);
  return {
    set(next) { box.innerHTML = h(rectPic(next)).innerHTML; },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); }
  };
}
// The two amounts of a sum a/cols + b/rows: the first shades columns, the second shades rows, and `both` slides them into one rectangle.
const first = (cols, rows, k, cap) => ({ cols, rows, parts: [{ by: 'col', k }], dash: 'row', cap });
const second = (cols, rows, k, cap) => ({ cols, rows, parts: [{ by: 'row', k, cls: 'p2' }], dash: 'col', cap });
const both = (cols, rows, a, b, cap) => ({ cols, rows, parts: [{ by: 'cell', from: 0, k: a }, { by: 'cell', from: a, k: b, cls: 'p2' }], cap });

// A mixed numeral typed as a whole-number box and two fraction boxes.
const MNAMES = ['Whole number', 'Numerator, the top number', 'Denominator, the bottom number'];
const makeMixed = (host, label, ctx, unit) => makeBlanks(host, '<span>' + label + '</span>{}' + FBX + (unit ? '<span class="af-unit">' + unit + '</span>' : ''), ctx, MNAMES);
// Marks it. want: [whole, a, b]. Any equivalent fraction part is right, as long as it is less than 1.
// o: { own(w, a, b): this card's feedback, regroup: feedback for the right amount with a fraction part of 1 or more, hint: the fallback }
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

/* ---------- cards ---------- */
const ZOE = cap => first(2, 3, 1, cap), LEO = cap => second(2, 3, 1, cap);
const TRAY = [ZOE('Zoe: ' + fr(1, 2)), '+', LEO('Leo: ' + fr(1, 3)), '=', both(2, 3, 3, 2, 'Together')];

const cards = [

/* 1 */ {
  prompt: 'A tray of brownies is cut into halves one way and thirds the other way. How many equal pieces is that?',
  sub: 'Zoe eats ' + fr(1, 2) + ' of the tray and Leo eats ' + fr(1, 3) + ' of it. To say how much is gone, you need pieces of the same size.',
  why: () => whyBox(rectPic([{ cols: 2, rows: 3 }]), 10, [
    'There are 2 columns, and each one is cut into 3 pieces: ' + mx('2 × 3 = 6') + ' pieces.',
    'The pieces are all the same size, so each one is ' + fr(1, 6) + ' of the tray.'
  ]),
  then: {
    prompt: 'Zoe’s ' + fr(1, 2) + ' is one column of the tray. Leo’s ' + fr(1, 3) + ' is one row. Write each amount in sixths.',
    why: () => whyBox(rectPic([ZOE(fr(1, 2) + ' = ' + fr(3, 6)), LEO(fr(1, 3) + ' = ' + fr(2, 6))]), 20, [
      'One column holds 3 of the 6 pieces, so ' + fr(1, 2) + ' = ' + fr(3, 6, '.'),
      'One row holds 2 of the 6 pieces, so ' + fr(1, 3) + ' = ' + fr(2, 6, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const rect = p1.rect;
      rect.set([ZOE('Zoe: ' + fr(1, 2)), LEO('Leo: ' + fr(1, 3))]);
      const bl = makeBlanks(ctl, ln(fixedFr(1, 2) + EQ + missFr(6, 'top')) + ln(fixedFr(1, 3) + EQ + missFr(6, 'top')), ctx, ['Sixths in one half', 'Sixths in one third']);
      return {
        check() {
          const [z, l] = bl.vals();
          if (isNaN(z) || isNaN(l)) { bl.mark('bad'); return WHOLE; }
          if (z === 3 && l === 2) return true;
          bl.mark('bad', z === 3 ? [1] : l === 2 ? [0] : null);
          if (z === 2 && l === 3) return 'Those are the other way round. Zoe’s half is one column: count the pieces in the yellow column.';
          if (z === 1 || l === 1) return 'The pieces are smaller than a half or a third, so it takes more than 1 of them. Count the small pieces inside the shaded part.';
          if (z === 3) return 'Zoe’s is right. For Leo, count the small pieces in the purple row.';
          if (l === 2) return 'Leo’s is right. For Zoe, count the small pieces in the yellow column.';
          return 'Count the small pieces inside each shaded part: the yellow column for Zoe and the purple row for Leo.';
        },
        win: () => fr(1, 2) + ' = ' + fr(3, 6) + ' and ' + fr(1, 3) + ' = ' + fr(2, 6, '.') + ' Now both amounts are counted in pieces of the same size.',
        won() { bl.mark('good'); bl.lock(); rect.set([ZOE('Zoe: ' + fr(1, 2) + ' = ' + fr(3, 6)), LEO('Leo: ' + fr(1, 3) + ' = ' + fr(2, 6))]); },
        solve() { bl.set([3, 2]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const rect = makeRect(stage, [{ cols: 2, rows: 3 }]);
    const ans = makeAnswer(ctl, 'Equal pieces:', ctx);
    return {
      rect,
      check() {
        const v = ans.value();
        if (v === 6) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 5) return '5 is 2 + 3. The cuts cross each other, so each of the 2 columns is cut into 3 pieces. Count the pieces on the tray.';
        if (v === 2) return '2 is the number of columns. Each column is also cut across. Count every piece on the tray.';
        if (v === 3) return '3 is the number of rows. Each row is also cut down the middle. Count every piece on the tray.';
        return 'Count every small piece on the tray: there are 2 columns with 3 pieces in each.';
      },
      win: () => '6 pieces. Halves one way and thirds the other way make ' + mx('2 × 3 = 6') + ' equal pieces.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(6); },
      recap: () => 'The tray is cut into ' + mx('2 × 3 = 6') + ' equal pieces. Each piece is ' + fr(1, 6) + ' of the tray.'
    };
  }
},

/* 2 */ {
  prompt: 'Zoe’s pieces and Leo’s pieces are put together on one tray. What is ' + nw(fr(1, 2) + ' + ' + fr(1, 3) + '?'),
  sub: 'Every piece on the tray is one sixth.',
  why: () => whyBox(rectPic(TRAY), 24, [
    fr(1, 2) + ' = ' + fr(3, 6) + ' and ' + fr(1, 3) + ' = ' + fr(2, 6, '.') + ' Now every piece is the same size.',
    '3 sixths + 2 sixths = 5 sixths, so ' + fr(1, 2) + ' + ' + fr(1, 3) + ' = ' + fr(5, 6, '.')
  ]),
  build(stage, ctl, ctx) {
    const rect = makeRect(stage, TRAY);
    const bl = makeFrac(ctl, fr(1, 2) + ' + ' + fr(1, 3) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [5, 6], {
          any: true,
          own(a, b) {
            if (a === 2 && b === 5) return fr(2, 5) + ' is less than ' + fr(1, 2, ',') + ' and adding cannot make less than you started with. Count the shaded sixths on the last tray.';
            if (a === 2 && b === 6) return 'The denominator is right: the pieces are sixths. But 2 is 1 + 1, the numerators of a half and a third. In sixths, Zoe has 3 pieces and Leo has 2.';
            if (a === 5) return 'The numerator is right: 5 pieces are shaded. For the denominator, count all the pieces on the tray, shaded or not.';
            if (b === 6) return 'The denominator is right: the pieces are sixths. For the numerator, count the shaded pieces on the last tray.';
          },
          hint: 'Count the shaded pieces on the last tray for the numerator, and all its pieces for the denominator.'
        });
      },
      win: () => fr(5, 6, '.') + ' 3 sixths and 2 sixths make 5 sixths. The pieces are still sixths, so the denominator stays 6.',
      won() { bl.mark('good'); bl.lock(); rect.mark('good'); },
      solve() { bl.set([5, 6]); }
    };
  }
},

/* 3 */ {
  prompt: 'Each strip shows ' + fr(1, 4, '.') + ' What is ' + fr(1, 4) + ' + ' + fr(1, 4, ',') + ' in simplest form?',
  why: () => whyBox(wallPic([{ n: 4, k: 2, lab: [2, 4] }, { n: 2, k: 1 }]), 25, [
    '1 quarter + 1 quarter = 2 quarters. The parts are still quarters: only the count changes.',
    fr(2, 4) + ' simplifies to ' + fr(1, 2, ',') + ' dividing both numbers by 2.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 4, k: 1 }, { n: 4, k: 1 }]);
    const bl = makeFrac(ctl, fr(1, 4) + ' + ' + fr(1, 4) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [1, 2], {
          own(a, b) {
            if (a === 2 && b === 8) return 'The pieces are still quarters. Adding them changes how many there are, not how big each one is. ' + fr(2, 8) + ' would be the same amount as just one of these strips.';
            if (a === 2 && b === 4) return 'That is the right amount: 2 quarters. Now write it in simplest form.';
            if (a === 1 && b === 4) return 'That is one of the strips. Put the two shaded quarters together.';
            if (a === 1 && b === 8) return 'Adding cannot make less than you started with, and ' + fr(1, 8) + ' is less than ' + fr(1, 4, '.') + ' Count the shaded quarters.';
          },
          equal: 'That is the right amount, but it is not in simplest form. Divide the numerator and the denominator by a common factor.',
          hint: 'Count the shaded quarters in the two strips together. Then simplify.'
        });
      },
      win: () => fr(1, 2, '.') + ' 1 quarter + 1 quarter = 2 quarters, and ' + fr(2, 4) + ' = ' + fr(1, 2, '.'),
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 4, k: 2, lab: [2, 4] }, { n: 2, k: 1 }]); wall.mark('good'); },
      solve() { bl.set([1, 2]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>common denominator</b> cuts both fractions into parts of the same size. Then count the parts.',
  sub: fr(1, 2) + ' + ' + fr(1, 3) + ' = ' + fr(3, 6) + ' + ' + fr(2, 6) + ' = ' + fr(5, 6, '.') + ' The bottom number, the denominator, names the size of the part, so it is not added.',
  show(stage) { stage.append(h(rectPic([ZOE(fr(3, 6)), '+', LEO(fr(2, 6)), '=', both(2, 3, 3, 2, fr(5, 6))]))); }
},

/* 5 */ {
  prompt: 'Add ' + fr(2, 3) + ' + ' + fr(1, 4, '.') + ' Fill in the three numerators.',
  sub: 'Thirds one way and quarters the other way give a common denominator of 12.',
  why: () => whyBox(rectPic([first(3, 4, 2, fr(8, 12)), '+', second(3, 4, 1, fr(3, 12)), '=', both(3, 4, 8, 3, fr(11, 12))]), 24, [
    'Each third is 4 twelfths, so ' + fr(2, 3) + ' = ' + fr(8, 12, '.') + ' Each quarter is 3 twelfths, so ' + fr(1, 4) + ' = ' + fr(3, 12, '.'),
    '8 twelfths + 3 twelfths = 11 twelfths.'
  ]),
  build(stage, ctl, ctx) {
    const rect = makeRect(stage, [first(3, 4, 2, fr(2, 3)), '+', second(3, 4, 1, fr(1, 4))]);
    const bl = makeBlanks(ctl, ln(fixedFr(2, 3) + PLUS + fixedFr(1, 4)) + ln(EQ + missFr(12, 'top') + PLUS + missFr(12, 'top') + EQ + missFr(12, 'top')), ctx,
      ['Twelfths in two thirds', 'Twelfths in one quarter', 'Twelfths in the sum']);
    bl.row.classList.add('af-tight');
    return {
      check() {
        const [x, y, z] = bl.vals();
        if (isNaN(x) || isNaN(y) || isNaN(z)) { bl.mark('bad'); return WHOLE; }
        if (x === 8 && y === 3 && z === 11) return true;
        bl.mark('bad', [x !== 8 ? 0 : -1, y !== 3 ? 1 : -1, z !== 11 ? 2 : -1].filter(i => i >= 0));
        if (x === 2 || y === 1) return 'Twelfths are smaller than thirds and quarters, so the numerators cannot stay the same. Count the small parts inside each shaded amount.';
        if (x === 4) return '4 twelfths is one third. The yellow amount is 2 thirds: count all its small parts.';
        if (x !== 8) return 'Look at the first box. Count the small parts in the yellow columns.';
        if (y !== 3) return 'The first box is right. For the second box, count the small parts in the purple row.';
        if (z === 3) return '3 is 2 + 1, the numerators before the fractions were written in twelfths. Add the two numerators you just found.';
        if (z > 12) return 'Both amounts fit inside one rectangle of 12 parts with room to spare. Add the two numerators you just found.';
        return 'The first two boxes are right. Now add those two numerators: the parts are all twelfths.';
      },
      win: () => fr(8, 12) + ' + ' + fr(3, 12) + ' = ' + fr(11, 12, '.') + ' Once both fractions are in twelfths, add the numerators.',
      won() { bl.mark('good'); bl.lock(); rect.set([first(3, 4, 2, fr(8, 12)), '+', second(3, 4, 1, fr(3, 12)), '=', both(3, 4, 8, 3, fr(11, 12))]); rect.mark('good'); },
      solve() { bl.set([8, 3, 11]); }
    };
  }
},

/* 6 */ {
  prompt: 'Add ' + fr(1, 2) + ' + ' + fr(3, 8, '.'),
  sub: 'One denominator is already enough for both. Use the strips to write ' + fr(1, 2) + ' in eighths.',
  why: () => whyBox(wallPic([{ n: 2, k: 1, cuts: 4, lab: [4, 8] }, { n: 8, k: 3 }, { n: 8, k: 7 }]), 25, [
    'Each half is 4 eighths, so ' + fr(1, 2) + ' = ' + fr(4, 8, '.'),
    '4 eighths + 3 eighths = 7 eighths. The 8 names the size of the part, so it is not added.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 2, k: 1 }, { n: 8, k: 3 }]);
    const bl = makeFrac(ctl, fr(1, 2) + ' + ' + fr(3, 8) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [7, 8], {
          any: true,
          own(a, b) {
            if (a === 4 && b === 10) return 'That adds the numerators and adds the denominators. But ' + fr(4, 10) + ' is less than ' + fr(1, 2, ',') + ' and adding cannot make less. Write ' + fr(1, 2) + ' in eighths, then count eighths.';
            if (a === 4 && b === 8) return 'The denominator is right. But ' + fr(1, 2) + ' is more than 1 eighth: how many eighths line up with the half strip?';
            if (a === 4 && b === 16) return 'The parts in the second strip are eighths, and a half can be written in eighths too. The denominators are not multiplied or added.';
            if (b === 8) return 'The denominator is right: count in eighths. How many eighths line up with the half strip? Add them to the 3 eighths.';
            if (a === 7) return 'Check the denominator. It names the size of the parts you are counting, once the half is cut to match the second strip.';
          },
          hint: 'Write ' + fr(1, 2) + ' in eighths first. Then add the eighths.'
        });
      },
      win() {
        const [a, b] = bl.vals();
        return (b === 8 ? fr(7, 8, '.') : fr(a, b) + ' is right, and it is equal to ' + fr(7, 8, '.') + ' Eighths were enough:') + ' ' + fr(1, 2) + ' = ' + fr(4, 8, ',') + ' and 4 eighths + 3 eighths = 7 eighths.';
      },
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 2, k: 1, cuts: 4, lab: [4, 8] }, { n: 8, k: 3 }, { n: 8, k: 7 }]); wall.mark('good'); },
      solve() { bl.set([7, 8]); }
    };
  }
},

/* 7 */ {
  prompt: 'Add ' + fr(3, 4) + ' + ' + fr(2, 5, ',') + ' using twentieths.',
  sub: 'Quarters one way and fifths the other way make 20 small parts.',
  why: () => whyBox(rectPic([first(4, 5, 3, fr(15, 20)), '+', second(4, 5, 2, fr(8, 20))]), 17, [
    'Each quarter is 5 twentieths, so ' + fr(3, 4) + ' = ' + fr(15, 20, '.') + ' Each fifth is 4 twentieths, so ' + fr(2, 5) + ' = ' + fr(8, 20, '.'),
    '15 twentieths + 8 twentieths = 23 twentieths. That is more than the 20 parts in one whole.'
  ]),
  then: {
    prompt: 'Write ' + fr(23, 20) + ' as a mixed numeral.',
    sub: 'The sum does not fit in one rectangle. 20 twentieths make 1 whole.',
    why: () => whyBox(rectPic([both(4, 5, 15, 5, '1 whole'), { cols: 4, rows: 5, parts: [{ by: 'cell', k: 3, cls: 'p2' }], cap: fr(3, 20) }]), 17, [
      'The first 20 twentieths fill one whole rectangle: ' + fr(20, 20) + ' = 1.',
      mx('23 − 20 = 3') + ' twentieths are left over, so ' + fr(23, 20) + ' = ' + nm(23, 20, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const rect = p1.rect;
      const bl = makeMixed(ctl, fr(23, 20) + ' <span class="m">=</span>', ctx);
      return {
        check() {
          return gradeMixed(bl, [1, 3, 20], {
            own(w, a, b) {
              if (w === 0 && a === 23 && b === 20) return 'That is the fraction you started with. Take 20 of the twentieths out as 1 whole. How many twentieths are left?';
              if (w === 1 && a === 23) return 'The whole is right. But the 20 twentieths inside that whole are no longer part of the fraction. How many of the 23 are left over?';
              if (w === 2 && a * 20 === b * 3) return 'The fraction part is right. But 23 twentieths hold only one lot of 20 twentieths, so how many wholes is that?';
              if (w === 1 && b === 20) return 'The whole and the denominator are right. For the numerator, take 20 twentieths away from 23 twentieths.';
              if (w === 1) return 'The whole is right. The parts left over are still twentieths: how many of the 23 are left after 20 make the whole?';
            },
            regroup: 'That is the right amount, but the fraction part of a mixed numeral is less than 1. Take 20 twentieths out as 1 whole.',
            hint: '20 twentieths make 1 whole. Take them out of the 23 twentieths, and write what is left as the fraction part.'
          });
        },
        win: () => nm(23, 20, '.') + ' 20 twentieths make 1 whole, and 3 twentieths are left over.',
        won() { bl.mark('good'); bl.lock(); rect.set([both(4, 5, 15, 5, '1 whole'), { cols: 4, rows: 5, parts: [{ by: 'cell', k: 3, cls: 'p2' }], cap: fr(3, 20) }]); rect.mark('good'); },
        solve() { bl.set([1, 3, 20]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const rect = makeRect(stage, [first(4, 5, 3, fr(3, 4)), '+', second(4, 5, 2, fr(2, 5))]);
    const bl = makeBlanks(ctl, ln(fixedFr(3, 4) + PLUS + fixedFr(2, 5)) + ln(EQ + missFr(20, 'top') + PLUS + missFr(20, 'top') + EQ + missFr(20, 'top')), ctx,
      ['Twentieths in three quarters', 'Twentieths in two fifths', 'Twentieths in the sum']);
    bl.row.classList.add('af-tight');
    return {
      rect,
      check() {
        const [x, y, z] = bl.vals();
        if (isNaN(x) || isNaN(y) || isNaN(z)) { bl.mark('bad'); return WHOLE; }
        if (x === 15 && y === 8 && z === 23) return true;
        bl.mark('bad', [x !== 15 ? 0 : -1, y !== 8 ? 1 : -1, z !== 23 ? 2 : -1].filter(i => i >= 0));
        if (x === 3 || y === 2) return 'Twentieths are much smaller than quarters and fifths, so the numerators cannot stay the same. Count the small parts inside each shaded amount.';
        if (x === 5) return '5 twentieths is one quarter. The yellow amount is 3 quarters.';
        if (x !== 15) return 'Look at the first box. Each quarter is one column of 5 small parts, and 3 columns are shaded.';
        if (y === 4) return '4 twentieths is one fifth. The purple amount is 2 fifths.';
        if (y !== 8) return 'The first box is right. For the second box: each fifth is one row of 4 small parts, and 2 rows are shaded.';
        if (z === 5) return '5 is 3 + 2, the numerators before the fractions were written in twentieths. Add the two numerators you just found.';
        if (z === 20) return 'The sum can be more than 20 twentieths: these two amounts do not fit in one rectangle. Add the two numerators you just found.';
        return 'The first two boxes are right. Now add those two numerators: the parts are all twentieths.';
      },
      win: () => fr(15, 20) + ' + ' + fr(8, 20) + ' = ' + fr(23, 20, '.') + ' The numerator is bigger than the denominator, so the sum is more than 1 whole.',
      won() { bl.mark('good'); bl.lock(); rect.set([first(4, 5, 3, fr(15, 20)), '+', second(4, 5, 2, fr(8, 20))]); },
      solve() { bl.set([15, 8, 23]); },
      recap: () => fr(3, 4) + ' + ' + fr(2, 5) + ' = ' + fr(15, 20) + ' + ' + fr(8, 20) + ' = ' + fr(23, 20)
    };
  }
},

/* 8 */ {
  prompt: 'Zoe says ' + fr(1, 2) + ' + ' + fr(1, 3) + ' = ' + fr(2, 5, ',') + ' because she added the numerators and added the denominators. The strips show ' + fr(1, 2) + ' and ' + fr(2, 5, '.') + ' What do they tell you?',
  why: () => whyBox(wallPic([{ n: 2, k: 1 }, { n: 5, k: 2 }, { n: 6, k: 5 }]), 25, [
    'The shading for ' + fr(2, 5) + ' ends before the shading for ' + fr(1, 2, '.') + ' A sum is bigger than each of its parts, so ' + fr(2, 5) + ' cannot be right.',
    'In sixths, ' + fr(3, 6) + ' + ' + fr(2, 6) + ' = ' + fr(5, 6, '.') + ' The denominator names the size of the part. It is not added.'
  ]),
  build(stage, ctl, ctx) {
    makeWall(stage, [{ n: 2, k: 1 }, { n: 5, k: 2 }]);
    const ch = makeChoices(ctl, [fr(2, 5) + ' is correct', fr(2, 5) + ' is less than ' + fr(1, 2, ',') + ' so it cannot be the sum', fr(2, 5) + ' is too big to be the sum'], ctx);
    ch.wrap.classList.add('af-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Compare where the shading ends on each strip. Zoe started with ' + fr(1, 2) + ' and added more. Can the total end before ' + fr(1, 2) + ' does?';
        return 'Compare where the shading ends on each strip. Which reaches further along, ' + fr(1, 2) + ' or ' + fr(2, 5, '?');
      },
      win: () => fr(2, 5) + ' is less than ' + fr(1, 2, '.') + ' Adding ' + fr(1, 3) + ' to ' + fr(1, 2) + ' must give more than ' + fr(1, 2, ',') + ' so adding numerators and adding denominators does not work.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 9 */ {
  prompt: 'Work out ' + fr(5, 6) + ' − ' + fr(1, 2, '.') + ' Give the answer in simplest form.',
  why: () => whyBox(wallPic([{ n: 6, k: 5 }, { n: 2, k: 1, cuts: 3, lab: [3, 6] }, { n: 6, k: 2, groups: 2, lab: [1, 3] }]), 25, [
    fr(1, 2) + ' = ' + fr(3, 6, ',') + ' so ' + fr(5, 6) + ' − ' + fr(3, 6) + ' = ' + fr(2, 6, '.'),
    fr(2, 6) + ' simplifies to ' + fr(1, 3, ',') + ' dividing both numbers by 2.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 6, k: 5 }, { n: 2, k: 1 }]);
    const bl = makeFrac(ctl, fr(5, 6) + ' − ' + fr(1, 2) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [1, 3], {
          own(a, b) {
            if (a === 4 && b === 4) return 'That subtracts the numerators and subtracts the denominators. But ' + fr(4, 4) + ' is 1 whole, which is more than the ' + fr(5, 6) + ' you started with. Write ' + fr(1, 2) + ' in sixths first.';
            if (a === 2 && b === 6) return 'That is the right amount: 2 sixths. Now write it in simplest form. 2 and 6 can both be divided by the same number.';
            if (a === 4 && b === 6) return 'You took away 1 sixth, but ' + fr(1, 2) + ' is more than 1 sixth. How many sixths line up with the half strip?';
            if (a === 3 && b === 6) return 'That is ' + fr(1, 2) + ' written in sixths. Now take it away from 5 sixths.';
          },
          equal: 'That is the right amount, but it is not in simplest form. Divide the numerator and the denominator by a common factor.',
          hint: 'Write ' + fr(1, 2) + ' in sixths. Take those sixths away from 5 sixths, then simplify.'
        });
      },
      win: () => fr(1, 3, '.') + ' ' + fr(5, 6) + ' − ' + fr(3, 6) + ' = ' + fr(2, 6, ',') + ' and ' + fr(2, 6) + ' = ' + fr(1, 3, '.'),
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 6, k: 5 }, { n: 2, k: 1, cuts: 3, lab: [3, 6] }, { n: 6, k: 2, groups: 2, lab: [1, 3] }]); wall.mark('good'); },
      solve() { bl.set([1, 3]); }
    };
  }
},

/* 10 */ {
  prompt: 'Work out ' + fr(3, 4) + ' − ' + fr(2, 3, '.'),
  sub: 'The two strips are cut into different parts. Choose a common denominator first.',
  why: () => whyBox(wallPic([{ n: 4, k: 3, cuts: 3, lab: [9, 12] }, { n: 3, k: 2, cuts: 4, lab: [8, 12] }, { n: 12, k: 1 }]), 25, [
    'In twelfths, ' + fr(3, 4) + ' = ' + fr(9, 12) + ' and ' + fr(2, 3) + ' = ' + fr(8, 12, '.'),
    '9 twelfths − 8 twelfths = 1 twelfth.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 4, k: 3 }, { n: 3, k: 2 }]);
    const bl = makeFrac(ctl, fr(3, 4) + ' − ' + fr(2, 3) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [1, 12], {
          any: true,
          own(a, b) {
            if (a === 1 && b === 1) return 'That subtracts the numerators and subtracts the denominators. But ' + fr(1, 1) + ' is 1 whole, which is more than the ' + fr(3, 4) + ' you started with. Write both fractions with the same denominator first.';
            if (a === 1 && b === 7) return '7 is 4 + 3, but denominators are not added: quarters and thirds are different sizes of part. Write both fractions with the same denominator first.';
            if ((a === 9 || a === 8) && b === 12) return 'That is one of the two fractions written in twelfths. Now take the smaller number of twelfths from the bigger.';
            if (b === 12) return 'The denominator is right. Write ' + fr(3, 4) + ' and ' + fr(2, 3) + ' in twelfths, then subtract the numerators.';
            if (a === 1) return 'The numerator is right if the parts are the right size. What size are the parts when quarters and thirds are both cut to match?';
          },
          hint: 'Find a number that both 4 and 3 divide into. Write both fractions with that denominator, then subtract the numerators.'
        });
      },
      win() {
        const [a, b] = bl.vals();
        return (b === 12 ? fr(1, 12, '.') : fr(a, b) + ' is right, and it is equal to ' + fr(1, 12, '.')) + ' ' + fr(9, 12) + ' − ' + fr(8, 12) + ' = ' + fr(1, 12, '.');
      },
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 4, k: 3, cuts: 3, lab: [9, 12] }, { n: 3, k: 2, cuts: 4, lab: [8, 12] }, { n: 12, k: 1 }]); wall.mark('good'); },
      solve() { bl.set([1, 12]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Subtracting works the same way: <b>same-size parts first</b>, then take away.',
  sub: fr(5, 6) + ' − ' + fr(1, 2) + ' = ' + fr(5, 6) + ' − ' + fr(3, 6) + ' = ' + fr(2, 6) + ' = ' + fr(1, 3, '.'),
  show(stage) { stage.append(h('<div class="af-wallbox">' + wallPic([{ n: 6, k: 5 }, { n: 2, k: 1, cuts: 3, lab: [3, 6] }, { n: 6, k: 2, lab: [2, 6] }]) + '</div>')); }
},

/* 12 */ {
  prompt: 'Mia has ' + nm(9, 4) + ' m of ribbon and cuts off ' + fr(1, 2) + ' m. To subtract, write both lengths in quarters.',
  sub: 'Each strip is 1 m of ribbon.',
  why: () => whyBox(wallPic([{ n: 4, k: 4, lab: '' }, { n: 4, k: 4, lab: '' }, { n: 4, k: 1, lab: '' }]), 22, [
    'Each whole metre is 4 quarters, so 2 m is 8 quarters. With 1 more quarter, ' + nm(9, 4) + ' = ' + fr(9, 4, '.'),
    'Each half is 2 quarters, so ' + fr(1, 2) + ' = ' + fr(2, 4, '.')
  ]),
  then: {
    prompt: 'How much ribbon is left? Write it as a mixed numeral.',
    why: () => whyBox(wallPic([{ n: 4, k: 4, lab: '' }, { n: 4, k: 3, lab: '' }, { n: 4, k: 0, lab: '' }]), 22, [
      fr(9, 4) + ' − ' + fr(2, 4) + ' = ' + fr(7, 4, '.'),
      '4 of the 7 quarters make 1 whole metre, and 3 quarters are left: ' + nm(7, 4) + ' m.'
    ]),
    build(stage, ctl, ctx, p1) {
      const wall = p1.wall;
      const bl = makeMixed(ctl, fr(9, 4) + ' − ' + fr(2, 4) + ' <span class="m">=</span>', ctx, 'm');
      return {
        check() {
          return gradeMixed(bl, [1, 3, 4], {
            own(w, a, b) {
              if (w === 2 && a * 4 === b * 3) return 'The fraction part is right. But ' + nm(11, 4) + ' m is more ribbon than Mia started with. One of the whole metres had to be cut into.';
              if (w === 2 && a === 1 && b === 4) return 'That is the length Mia started with. Take 2 quarters away from the 9 quarters.';
              if (w === 0 && a === 11 && b === 4) return 'That adds the two lengths. Mia cuts ribbon off, so take 2 quarters away from 9 quarters.';
              if (w === 1 && b === 4) return 'The whole and the denominator are right. 9 quarters take away 2 quarters leaves how many quarters? Then 4 of them make the whole.';
              if (w === 1) return 'The whole is right. For the fraction part, work in quarters: 9 quarters take away 2 quarters, then 4 of what is left make the whole.';
            },
            regroup: 'That is the right amount, but the fraction part of a mixed numeral is less than 1. Regroup 4 quarters as 1 whole metre.',
            hint: 'Take 2 quarters away from 9 quarters. Then regroup 4 of the quarters that are left as 1 whole metre.'
          });
        },
        win: () => nm(7, 4) + ' m. ' + fr(9, 4) + ' − ' + fr(2, 4) + ' = ' + fr(7, 4, ',') + ' and 7 quarters is 1 whole and 3 quarters.',
        won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 4, k: 4, lab: '' }, { n: 4, k: 3, lab: '' }, { n: 4, k: 0, lab: '', cap: '2 quarters cut off: 7 quarters are left' }]); wall.mark('good'); },
        solve() { bl.set([1, 3, 4]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 4, k: 4, lab: '' }, { n: 4, k: 4, lab: '' }, { n: 4, k: 1, lab: '' }]);
    const bl = makeBlanks(ctl, pair('<span class="m">2</span>' + fixedFr(1, 4) + EQ + missFr(4, 'top')) + pair(fixedFr(1, 2) + EQ + missFr(4, 'top')), ctx, ['Quarters in two and a quarter', 'Quarters in one half']);
    return {
      wall,
      check() {
        const [x, y] = bl.vals();
        if (isNaN(x) || isNaN(y)) { bl.mark('bad'); return WHOLE; }
        if (x === 9 && y === 2) return true;
        bl.mark('bad', x === 9 ? [1] : y === 2 ? [0] : null);
        if (x === 8) return '8 quarters is exactly 2 m. Mia has a little more than 2 m: count the shaded quarters in all three strips.';
        if (x === 3) return '3 is 2 + 1. But each whole metre is 4 quarters, not 1. Count the shaded quarters in all three strips.';
        if (x === 1) return '1 is only the extra quarter. The 2 whole metres are made of quarters too: count them all.';
        if (x === 21) return '21 puts the digits 2 and 1 side by side. Count the shaded quarters in the strips: each whole metre is 4 of them.';
        if (x !== 9) return 'Look at the first box. Each whole metre is 4 quarters, and there is 1 more quarter. Count the shaded quarters.';
        if (y === 1) return 'The first box is right. But 1 quarter is less than ' + fr(1, 2, '.') + ' How many quarters make a half?';
        return 'The first box is right. For the second box, think of half a strip: how many quarters is that?';
      },
      win: () => nm(9, 4) + ' = ' + fr(9, 4) + ' and ' + fr(1, 2) + ' = ' + fr(2, 4, '.') + ' Both lengths are now counted in quarters.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([9, 2]); },
      recap: () => nm(9, 4) + ' = ' + fr(9, 4) + ' and ' + fr(1, 2) + ' = ' + fr(2, 4, ',') + ' so the ribbon left is ' + fr(9, 4) + ' − ' + fr(2, 4, '.')
    };
  }
},

/* 13 */ {
  prompt: 'Add ' + fr(1, 4) + ' + ' + fr(2, 3) + ' + ' + fr(3, 4, '.') + ' Look for two fractions that make a whole first. Write the answer as a mixed numeral.',
  why: () => whyBox(wallPic([{ n: 4, k: 1 }, { n: 4, k: 3 }, { n: 3, k: 2 }]), 25, [
    'Add the quarters first: ' + fr(1, 4) + ' + ' + fr(3, 4) + ' = ' + fr(4, 4) + ' = 1 whole.',
    'Then add ' + fr(2, 3, ':') + ' the sum is ' + nm(5, 3, '.') + ' Adding in a different order does not change the sum.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeMixed(ctl, fr(1, 4) + ' + ' + fr(2, 3) + ' + ' + fr(3, 4) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeMixed(bl, [1, 2, 3], {
          own(w, a, b) {
            if (w === 0 && a === 6 && b === 11) return 'That adds the numerators and adds the denominators. But ' + fr(6, 11) + ' is less than ' + fr(3, 4, ',') + ' one of the fractions being added. Add the two fractions with the same denominator first.';
            if (w === 1 && a === 0) return 'That is only two of the three fractions added. One fraction has not been added yet.';
            if (w === 1) return 'The whole is right: ' + fr(1, 4) + ' + ' + fr(3, 4) + ' = 1. Now check the fraction part: it is what the third fraction adds to that whole.';
            if (w === 2) return 'The three fractions add to less than 2: two of them make exactly 1, and the third is less than 1.';
          },
          regroup: 'That is the right amount, but the fraction part of a mixed numeral is less than 1. Regroup the parts that make a whole.',
          hint: 'Add the two fractions with the same denominator first. They make a whole number. Then add the third fraction.'
        });
      },
      win: () => nm(5, 3, '.') + ' ' + fr(1, 4) + ' + ' + fr(3, 4) + ' = 1, and then ' + fr(2, 3) + ' more.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([1, 2, 3]); }
    };
  }
},

/* 14 */ {
  prompt: 'Add ' + nm(3, 2) + ' + ' + nm(11, 4, '.') + ' Add the wholes, then the fractions.',
  why: () => whyBox(wallPic([{ n: 2, k: 1, cuts: 2, lab: [2, 4] }, { n: 4, k: 3 }]), 25, [
    'Wholes: ' + mx('1 + 2 = 3') + '. Fractions: ' + fr(1, 2) + ' + ' + fr(3, 4) + ' = ' + fr(2, 4) + ' + ' + fr(3, 4) + ' = ' + fr(5, 4, '.'),
    fr(5, 4) + ' is ' + nm(5, 4, ',') + ' so the sum is 3 + ' + nm(5, 4) + ' = ' + nm(17, 4, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeMixed(ctl, nm(3, 2) + ' + ' + nm(11, 4) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeMixed(bl, [4, 1, 4], {
          own(w, a, b) {
            if (w === 3 && a === 4 && b === 6) return 'The wholes are added correctly, but ' + fr(1, 2) + ' + ' + fr(3, 4) + ' is not ' + fr(4, 6, '.') + ' That adds the numerators and adds the denominators. Write ' + fr(1, 2) + ' in quarters first.';
            if (w === 3 && a * 4 === b * 5) return 'That is the right amount. But ' + fr(a, b) + ' is more than 1 whole, so regroup: take 4 quarters out as 1 more whole.';
            if (w === 3 && a * 4 === b) return 'The fraction part is right. But the fractions added to more than 1 whole, and that whole has to join the other wholes.';
            if (w === 4) return 'The whole number is right. For the fraction part: ' + fr(1, 2) + ' + ' + fr(3, 4) + ' is more than 1 whole. What is left after the whole is taken out?';
            if (w === 3) return 'The wholes are added correctly: ' + mx('1 + 2 = 3') + '. Now add ' + fr(1, 2) + ' + ' + fr(3, 4) + ' in quarters. If they make more than 1 whole, regroup.';
          },
          regroup: 'That is the right amount, but the fraction part of a mixed numeral is less than 1. Regroup 4 quarters as 1 more whole.',
          hint: 'Add the wholes: ' + mx('1 + 2') + '. Then add ' + fr(1, 2) + ' + ' + fr(3, 4) + ' in quarters, and regroup if the fractions make more than 1 whole.'
        });
      },
      win: () => nm(17, 4, '.') + ' The wholes make 3, the fractions make ' + fr(5, 4) + ' = ' + nm(5, 4, ',') + ' and 3 + ' + nm(5, 4) + ' = ' + nm(17, 4, '.'),
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([4, 1, 4]); }
    };
  }
},

/* 15 */ {
  prompt: 'A water tank is ' + fr(3, 5) + ' full. Then ' + fr(1, 4) + ' of the whole tank is used. What fraction of the tank is left?',
  why: () => whyBox(wallPic([{ n: 5, k: 3, cuts: 4, lab: [12, 20] }, { n: 4, k: 1, cuts: 5, lab: [5, 20] }, { n: 20, k: 7 }]), 25, [
    'In twentieths, ' + fr(3, 5) + ' = ' + fr(12, 20) + ' and ' + fr(1, 4) + ' = ' + fr(5, 20, '.'),
    '12 twentieths − 5 twentieths = 7 twentieths.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 5, k: 3 }, { n: 4, k: 1 }]);
    const bl = makeFrac(ctl, 'Fraction of the tank left:', ctx);
    return {
      check() {
        return gradeFrac(bl, [7, 20], {
          any: true,
          own(a, b) {
            if (a === 2 && b === 1) return 'That subtracts the numerators and subtracts the denominators. But ' + fr(2, 1) + ' is 2 whole tanks. Write both fractions with the same denominator first.';
            if (a === 3 && b === 20) return 'That is ' + fr(1, 4) + ' of ' + fr(3, 5, ',') + ' which answers a different question. Here ' + fr(1, 4) + ' of the whole tank is taken away, so subtract.';
            if (a === 17 && b === 20) return 'That adds the two fractions. Water was used, so the tank has less in it than before.';
            if ((a === 12 || a === 5) && b === 20) return 'That is one of the two fractions written in twentieths. Now subtract.';
            if (b === 20) return 'The denominator is right. Write ' + fr(3, 5) + ' and ' + fr(1, 4) + ' in twentieths, then subtract the numerators.';
            if (a === 7) return 'The numerator is right if the parts are the right size. What size are the parts when fifths and quarters are both cut to match?';
          },
          hint: 'Find a number that both 5 and 4 divide into. Write both fractions with that denominator, then subtract the numerators.'
        });
      },
      win() {
        const [a, b] = bl.vals();
        return (b === 20 ? fr(7, 20, '.') : fr(a, b) + ' is right, and it is equal to ' + fr(7, 20, '.')) + ' ' + fr(12, 20) + ' − ' + fr(5, 20) + ' = ' + fr(7, 20, '.');
      },
      won() { bl.mark('good'); bl.lock(); wall.setRows([{ n: 5, k: 3, cuts: 4, lab: [12, 20] }, { n: 4, k: 1, cuts: 5, lab: [5, 20] }, { n: 20, k: 7 }]); wall.mark('good'); },
      solve() { bl.set([7, 20]); }
    };
  }
},

/* 16 */ {
  prompt: 'Three students work out ' + nw(fr(1, 3) + ' + ' + fr(1, 6) + '.') + ' Agree or disagree with each one.',
  why: () => whyBox(wallPic([{ n: 3, k: 1, cuts: 2, lab: [2, 6] }, { n: 6, k: 1 }, { n: 6, k: 3, lab: [3, 6] }]), 25, [
    fr(1, 3) + ' = ' + fr(2, 6, ',') + ' so ' + fr(1, 3) + ' + ' + fr(1, 6) + ' = ' + fr(3, 6) + ' = ' + fr(1, 2, '.'),
    fr(2, 9) + ' is less than ' + fr(1, 3, ',') + ' so it cannot be the sum. The denominators name the parts. They are not added.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + fr(2, 9, '.') + ' Add the tops, add the bottoms.”', agree: false,
        hint: 'Is ' + fr(2, 9) + ' more or less than ' + fr(1, 3, '?') + ' Can adding make less?', why: fr(2, 9) + ' is less than ' + fr(1, 3) + ' = ' + fr(3, 9, '.') + ' A sum cannot be less than one of its parts.' },
      { who: who[1], say: '“' + fr(1, 3) + ' is ' + fr(2, 6, ',') + ' so it is ' + fr(3, 6, ',') + ' which is ' + fr(1, 2, '.') + '”', agree: true,
        hint: 'Check each step. Is ' + fr(1, 3) + ' the same amount as ' + fr(2, 6, '?') + ' Then count the sixths.', why: 'Same-size parts first: ' + fr(2, 6) + ' + ' + fr(1, 6) + ' = ' + fr(3, 6) + ' = ' + fr(1, 2, '.') },
      { who: who[2], say: '“' + fr(1, 6) + ' is half of ' + fr(1, 3, ',') + ' so it is one and a half thirds. That is ' + fr(1, 2, '.') + '”', agree: true,
        hint: 'Two sixths make one third, so one sixth is half of a third. How many sixths is one and a half thirds?', why: 'One and a half thirds is 3 sixths, which is ' + fr(1, 2, '.') + ' A different way to the same sum.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam both have it: ' + fr(1, 3) + ' + ' + fr(1, 6) + ' = ' + fr(1, 2, '.') + ' Add parts of the same size, and never add the denominators.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Same-size parts'], [4, 'Add'], [8, 'Subtract'], [12, 'Quick ways']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'To add or subtract fractions, make the parts the same size first.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(fr(3, 6) + ' + ' + fr(2, 6)) + '<span>Add or subtract only parts of the same size. Then the numerators count the parts.</span></li>' +
    '<li>' + art(fr(1, 2) + ' = ' + fr(3, 6)) + '<span>A common denominator comes from equivalent fractions: ' + nw(fr(1, 2) + ' + ' + fr(1, 3)) + ' = ' + nw(fr(3, 6) + ' + ' + fr(2, 6) + '.') + '</span></li>' +
    '<li>' + art(fr(5, 6)) + '<span>The denominator names the part. It does not get added: ' + nw(fr(1, 2) + ' + ' + fr(1, 3)) + ' is ' + fr(5, 6, ',') + ' not ' + fr(2, 5, '.') + '</span></li>' +
    '<li>' + art(fr(2, 5) + ' &lt; ' + fr(1, 2)) + '<span>Check the size: a sum is bigger than each of its parts, so ' + fr(2, 5) + ' could not be ' + nw(fr(1, 2) + ' + ' + fr(1, 3) + '.') + '</span></li></ul>'));
}
