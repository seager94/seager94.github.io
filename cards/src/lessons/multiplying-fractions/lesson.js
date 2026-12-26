// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['numerator', 'denominator', 'simplest form'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"11b": [1, 0, 2]};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="mf-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="mf-nw">' + f + after + '</span>' : f;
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
  return '<span class="mf-nw" role="img" aria-label="' + say + '">' + (lead ? '<span class="mf-ld">' + lead + '</span>' : '') +
    (p.r ? '<span class="mf-fr"><span>' + p.r + '</span><span>' + d + '</span></span>' : '') + '</span>' + (after ? '<span class="mf-nw">' + after + '</span>' : '');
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
  const row = h('<div class="answer mf-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
const FBX = '<span class="mf-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
// A fraction that is given, set like the boxes.
const fixedFr = (a, b) => '<span class="mf-fbx"><span class="m">' + a + '</span><i></i><span class="m">' + b + '</span></span>';
const EQ = '<span class="m">=</span>';

const WHOLE = 'Type a whole number in each box, using digits only.';
const SWAP = 'The two numbers are the wrong way round. The numerator, which counts the parts, goes on top. The denominator, which names the size of the part, goes on the bottom.';

// A stacked fraction inside a drawing.
function svgFr(x, y, a, b, cls) {
  const w = Math.max(String(a).length, String(b).length) * 4.6 + 4;
  return '<g class="mf-sf' + (cls ? ' ' + cls : '') + '"><text x="' + x + '" y="' + (y - 4) + '" text-anchor="middle">' + a + '</text>' +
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
    if (r.name) s += '<text class="mf-nm" x="' + (L - 10) + '" y="' + (y + RH / 2 + 5) + '" text-anchor="end">' + r.name + '</text>';
    for (let j = 0; j < m; j++) s += '<rect class="mf-p' + (j < on ? ' on' : '') + '" x="' + (L + j * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
    for (let j = 1; j < m; j++) {
      const X = (L + j * w).toFixed(2);
      const cls = r.groups ? (j % r.groups === 0 ? 'mf-g' : 'mf-b thin') : (j % c === 0 ? 'mf-b' : 'mf-c');
      s += '<line class="' + cls + '" x1="' + X + '" y1="' + y + '" x2="' + X + '" y2="' + (y + RH) + '"/>';
    }
    s += '<rect class="mf-o" x="' + L + '" y="' + y + '" width="' + SW + '" height="' + RH + '" rx="3"/>';
    if (live && r.tap) {
      for (let j = 1; j <= r.n; j++) {
        s += '<rect class="mf-hit" data-i="' + i + '" data-j="' + j + '" tabindex="0" role="button" aria-pressed="' + (j <= r.k) + '" aria-label="Part ' + j + ' of ' + r.n + (r.name ? ', ' + r.name : '') +
          '" x="' + (L + (j - 1) * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
      }
    }
    const lab = r.lab === undefined ? [r.k, r.n] : r.lab, lx = L + SW + R / 2 + 2;
    if (lab === '?') s += '<text class="mf-q" x="' + lx + '" y="' + (y + RH / 2 + 7) + '" text-anchor="middle">?</text>';
    else if (lab) s += svgFr(lx, y + RH / 2 + 1, lab[0], lab[1], lab[0] === '?' || lab[1] === '?' ? 'q' : '');
    if (r.cap) s += '<text class="mf-cap" x="' + (L + SW / 2) + '" y="' + (y + RH + 16) + '" text-anchor="middle">' + r.cap + '</text>';
    say.push((r.name ? r.name + ': ' : '') + 'a strip of ' + m + ' equal parts with ' + on + ' shaded');
    y += RH + (r.cap ? 22 : 0) + 16;
  });
  return '<svg class="mf-wall" viewBox="0 0 ' + (L + SW + R) + ' ' + (y - 10) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + say.join('. ') + '">' + s + '</svg>';
}
const wallPic = rows => wallSvg(rows, false);

// The wall on a card. Tapping part j of a tap row shades parts 1 to j; tapping the last shaded part clears it.
function makeWall(host, rows, onchange) {
  rows = rows.map(r => Object.assign({}, r));
  const box = h('<div class="mf-wallbox"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = wallSvg(rows, !locked);
    if (focus) { const el = box.querySelector('.mf-hit[data-i="' + focus[0] + '"][data-j="' + focus[1] + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(el, key) {
    if (locked) return;
    const i = +el.dataset.i, j = +el.dataset.j;
    rows[i].k = rows[i].k === j ? j - 1 : j;
    box.classList.remove('bad', 'good');
    draw(key ? [i, j] : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.mf-hit'); if (el) tap(el, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.mf-hit');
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
const whyBox = (pic, width, lines) => '<div class="mf-wy"><div class="mf-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="mf-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
// A mixed numeral typed as three boxes: a whole number, then numerator over denominator (copied from adding-fractions).
// A card whose wrong answers are mixed numerals uses this, not makeAnswer: in a whole-number box a student can
// type only the whole part of a wrong answer, and that can match the right one.
const MNAMES = ['Whole number', 'Numerator, the top number', 'Denominator, the bottom number'];
const makeMixed = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>{}' + FBX, ctx, MNAMES);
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
const TIMES = '<span class="m">×</span>';
const ln = s => '<span class="mf-ln">' + s + '</span>';
// Two short equations that sit side by side when there is room.
const pair = s => '<span class="mf-pair">' + s + '</span>';
// A short sum that must stay on one line.
const nw = s => '<span class="mf-nw">' + s.replace(/ (?![^<]*>)/g, '\u00a0') + '</span>';   // non-breaking spaces: the balanced prompt can split a nowrap span
const ONE = 'Type a whole number, using digits only.';


// A rectangle cut into columns by one denominator and rows by the other, so every small piece is the same size.
// The first c columns are yellow (one fraction). The first r rows are striped purple (the other fraction).
// The pieces that are yellow and striped are the overlap: the product.
// o: { cols, rows, c, r,
//      within: true (the stripes stay inside the yellow columns: a fraction OF the yellow part; the row cuts are dashed outside it),
//      nocut: true (with within: no row cuts outside the yellow columns yet),
//      ov: true (a thick outline round the overlap), tap: true (the student shades the rows), cap: HTML under the rectangle }
const RW = 150, RT = 108;
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
function rectSvg(o, live) {
  const cw = RW / o.cols, ch = RT / o.rows, c = o.c || 0, r = o.r || 0;
  const yw = c * cw, hw = o.within ? yw : RW, hh = r * ch, f = v => v.toFixed(2);
  let s = '';
  for (let i = 0; i < o.cols; i++) s += '<rect class="mf-cl' + (i < c ? ' on' : '') + '" x="' + f(3 + i * cw) + '" y="3" width="' + f(cw) + '" height="' + RT + '"/>';
  if (r && hw) for (let t = -hh + 4; t < hw; t += 8) {
    const x1 = Math.max(t, 0), x2 = Math.min(hw, t + hh);
    if (x2 > x1) s += '<line class="mf-h" x1="' + f(3 + x1) + '" y1="' + f(3 + x1 - t) + '" x2="' + f(3 + x2) + '" y2="' + f(3 + x2 - t) + '"/>';
  }
  for (let i = 1; i < o.cols; i++) s += '<line class="mf-l" x1="' + f(3 + i * cw) + '" y1="3" x2="' + f(3 + i * cw) + '" y2="' + (3 + RT) + '"/>';
  for (let j = 1; j < o.rows; j++) {
    const y = f(3 + j * ch);
    if (!o.within) s += '<line class="mf-l" x1="3" y1="' + y + '" x2="' + (3 + RW) + '" y2="' + y + '"/>';
    else {
      s += '<line class="mf-l" x1="3" y1="' + y + '" x2="' + f(3 + yw) + '" y2="' + y + '"/>';
      if (!o.nocut) s += '<line class="mf-d" x1="' + f(3 + yw) + '" y1="' + y + '" x2="' + (3 + RW) + '" y2="' + y + '"/>';
    }
  }
  s += '<rect class="mf-ro" x="3" y="3" width="' + RW + '" height="' + RT + '" rx="2"/>';
  if (o.ov && c && r) s += '<rect class="mf-ov" x="3" y="3" width="' + f(yw) + '" height="' + f(hh) + '"/>';
  if (live && o.tap) for (let j = 1; j <= o.rows; j++) {
    s += '<rect class="mf-hit" data-j="' + j + '" tabindex="0" role="button" aria-pressed="' + (j <= r) + '" aria-label="Row ' + j + ' of ' + o.rows + (o.within ? ' in the yellow part' : '') +
      '" x="3" y="' + f(3 + (j - 1) * ch) + '" width="' + f(hw) + '" height="' + f(ch) + '"/>';
  }
  const say = 'A rectangle cut into ' + plural(o.cols, 'column') + (o.within && o.nocut ? '' : ' and ' + plural(o.rows, 'row')) + '. ' + plural(c, 'column') + (c === 1 ? ' is' : ' are') + ' yellow' +
    (o.within ? ', and the yellow part is cut into ' + plural(o.rows, 'row') : '') + '. ' + plural(r, 'row') + (o.within ? ' of the yellow part' : '') + (r === 1 ? ' is' : ' are') + ' striped.';
  return '<svg viewBox="0 0 ' + (RW + 6) + ' ' + (RT + 6) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + say + '">' + s + '</svg>';
}
// A row of rectangles with signs between them. A still picture, for Why? panels and bridges.
const rectHTML = (items, live) => items.map(it => typeof it === 'string' ? '<span class="mf-op m">' + it + '</span>'
  : '<figure class="mf-rect">' + rectSvg(it, live) + (it.cap ? '<figcaption>' + it.cap + '</figcaption>' : '') + '</figure>').join('');
const rectPic = (items, big) => '<div class="mf-rects' + (big ? ' mf-big' : '') + '">' + rectHTML(items, false) + '</div>';
// The same row on a card. An item with tap: true lets the student shade rows: tapping row j stripes rows 1 to j,
// and tapping the last striped row clears it. set(items) redraws; patch(o) changes the first rectangle.
function makeRect(host, items, onchange) {
  items = items.map(it => typeof it === 'string' ? it : Object.assign({}, it));
  const box = h('<div class="mf-rects mf-big"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = rectHTML(items, !locked);
    if (focus) { const el = box.querySelector('.mf-hit[data-j="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(el, key) {
    if (locked) return;
    const it = items.find(x => x.tap), j = +el.dataset.j;
    it.r = it.r === j ? j - 1 : j;
    box.classList.remove('bad', 'good');
    draw(key ? j : 0);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.mf-hit'); if (el) tap(el, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.mf-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(el, true);
  });
  draw();
  host.append(box);
  return {
    r: () => items[0].r || 0,
    set(next) { items = next.map(it => typeof it === 'string' ? it : Object.assign({}, it)); draw(); },
    patch(o) { Object.assign(items[0], o); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}
// a/b × c/d and a/b of c/d, kept on one line.
const tm = (a, b, c, d, after) => nw(fr(a, b) + ' × ' + fr(c, d) + (after || ''));
const of = (a, b, c, d, after) => nw(fr(a, b) + ' of ' + fr(c, d) + (after || ''));
const NOTSIMPLE = 'That is the right amount, but it is not in simplest form. Divide the numerator and the denominator by a common factor.';
const ADDED = 'That adds the numerators and adds the denominators, which is adding, not multiplying.';

/* ---------- cards ---------- */
const LAS = o => Object.assign({ cols: 2, rows: 3, c: 1, within: true }, o);
const HALVES = [{ n: 3, k: 1, groups: 2, lab: '', cap: 'half a lot of 20 is 10' }, { n: 3, k: 2, groups: 2, lab: '', cap: '1 lot of 20 is 20' }, { n: 3, k: 3, groups: 2, lab: '', cap: '1 and a half lots of 20 is 30' }];

const cards = [

/* 1 */ {
  prompt: 'Half a tray of lasagne is left, shown in yellow. You eat ' + fr(1, 3) + ' of what is left. Tap the tray to shade the part you eat.',
  sub: 'Recipes, sale prices and shares all ask for a fraction of a fraction.',
  why: () => whyBox(rectPic([LAS({ r: 1, nocut: true })]), 10, [
    'The yellow half is cut into 3 equal rows, so each row is ' + fr(1, 3) + ' of the half.',
    'One striped row is ' + of(1, 3, 1, 2, '.') + ' It is a part of a part, so it is smaller than the half.'
  ]),
  then: {
    prompt: 'What fraction of the whole tray did you eat?',
    sub: 'The dashed lines cut the other half the same way, so every piece is the same size.',
    why: () => whyBox(rectPic([LAS({ r: 1, ov: true })]), 10, [
      'Cut the same way, the whole tray has ' + mx('2 × 3 = 6') + ' equal pieces. You ate 1 of them.',
      of(1, 3, 1, 2) + ' = ' + fr(1, 6, '.') + ' That is less than the ' + fr(1, 2) + ' you started with.'
    ]),
    build(stage, ctl, ctx, p1) {
      const rect = p1.rect;
      rect.patch({ nocut: false });
      const bl = makeFrac(ctl, 'Fraction of the whole tray:', ctx);
      return {
        check() {
          return gradeFrac(bl, [1, 6], {
            any: true,
            own(a, b) {
              if (a === 1 && b === 3) return fr(1, 3) + ' is the fraction of the yellow half. The question is about the whole tray: count every piece, including the ones in the white half.';
              if (a === 2 && b === 5) return ADDED + ' ' + fr(2, 5) + ' is nearly half the tray, but you ate only a part of the half.';
              if (a === 1 && b === 2) return fr(1, 2) + ' is all of the lasagne that was left. You ate only the striped piece.';
              if (a === 1 && b === 5) return 'The numerator is right: 1 piece. For the denominator, count every equal piece in the whole tray, including the striped one.';
              if (a === 1) return 'The numerator is right: you ate 1 piece. For the denominator, count every equal piece in the whole tray.';
              if (b === 6) return 'The denominator is right: the pieces are sixths. How many of them are striped?';
            },
            hint: 'Count the striped pieces for the numerator. Count every equal piece in the whole tray for the denominator.'
          });
        },
        win() {
          const [a, b] = bl.vals();
          return (b === 6 ? fr(1, 6, '.') : fr(a, b) + ' is right, and it is equal to ' + fr(1, 6, '.')) + ' The tray has ' + mx('2 × 3 = 6') + ' equal pieces and you ate 1 of them: ' + of(1, 3, 1, 2) + ' is ' + fr(1, 6, '.');
        },
        won() { bl.mark('good'); bl.lock(); rect.patch({ ov: true, cap: of(1, 3, 1, 2) + ' = ' + fr(1, 6) }); rect.mark('good'); },
        solve() { bl.set([1, 6]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const rect = makeRect(stage, [LAS({ r: 0, nocut: true, tap: true })], () => ctx.touch(rect.r() > 0));
    return {
      rect,
      check() {
        const r = rect.r();
        if (r === 1) return true;
        rect.mark('bad');
        if (r === 3) return 'That is all of the half that was left. You eat only ' + fr(1, 3) + ' of it: the half is cut into 3 equal rows.';
        return 'That is 2 of the 3 rows, which is ' + fr(2, 3) + ' of the half. You eat ' + fr(1, 3) + ' of it.';
      },
      win: () => 'One of the 3 equal rows of the yellow half is ' + fr(1, 3) + ' of the half.',
      won() { rect.lock(); },
      solve() { rect.patch({ r: 1 }); },
      recap: () => 'You ate ' + fr(1, 3) + ' of the half tray that was left.'
    };
  }
},

/* 2 */ {
  prompt: 'One quarter of this rectangle is yellow. Half of the yellow part is striped. What is ' + of(1, 2, 1, 4, '?'),
  sub: 'Give the answer as a fraction of the whole rectangle.',
  why: () => whyBox(rectPic([{ cols: 4, rows: 2, c: 1, r: 1, within: true, ov: true }]), 10, [
    'Cut the same way, the whole has ' + mx('4 × 2 = 8') + ' equal pieces, and 1 is striped.',
    of(1, 2, 1, 4) + ' = ' + fr(1, 8, '.') + ' Half of a quarter is smaller than a quarter.'
  ]),
  build(stage, ctl, ctx) {
    const rect = makeRect(stage, [{ cols: 4, rows: 2, c: 1, r: 1, within: true }]);
    const bl = makeFrac(ctl, of(1, 2, 1, 4) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [1, 8], {
          any: true,
          own(a, b) {
            if (a === 1 && b === 2) return fr(1, 2) + ' is the fraction of the yellow quarter that is striped. As a fraction of the whole rectangle it is much smaller: count every equal piece.';
            if (a === 2 && b === 4) return fr(2, 4) + ' is the same amount as ' + fr(1, 2, ',') + ' which is more than the quarter you started with. Half of a quarter has to be smaller than a quarter.';
            if (a === 1 && b === 4) return fr(1, 4) + ' is the whole yellow part. Only half of it is striped.';
            if (a === 2 && b === 6) return ADDED + ' Count the striped pieces, then every equal piece in the whole rectangle.';
            if (a === 1) return 'The numerator is right: 1 piece is striped. For the denominator, count every equal piece in the whole rectangle. The dashed line cuts the white part the same way.';
            if (b === 8) return 'The denominator is right: the pieces are eighths. How many of them are striped?';
          },
          hint: 'Count the striped pieces for the numerator. Count every equal piece in the whole rectangle for the denominator.'
        });
      },
      win() {
        const [a, b] = bl.vals();
        return (b === 8 ? fr(1, 8, '.') : fr(a, b) + ' is right, and it is equal to ' + fr(1, 8, '.')) + ' The whole has ' + mx('4 × 2 = 8') + ' equal pieces and 1 is striped.';
      },
      won() { bl.mark('good'); bl.lock(); rect.patch({ ov: true }); rect.mark('good'); },
      solve() { bl.set([1, 8]); }
    };
  }
},

/* 3 */ {
  prompt: 'Half of this rectangle is yellow, and ' + fr(2, 3) + ' of the yellow part is striped. What is ' + of(2, 3, 1, 2, ',') + ' in simplest form?',
  why: () => whyBox(rectPic([{ cols: 2, rows: 3, c: 1, r: 2, within: true, ov: true, cap: of(2, 3, 1, 2) }, '=', { cols: 3, rows: 2, c: 2, r: 1, within: true, ov: true, cap: of(1, 2, 2, 3) }]), 18, [
    '2 of the ' + mx('2 × 3 = 6') + ' equal pieces are striped: ' + fr(2, 6) + ' = ' + fr(1, 3, '.'),
    'Start with ' + fr(2, 3) + ' and take half of it, and you get the same amount: 2 of 6 pieces.'
  ]),
  build(stage, ctl, ctx) {
    const rect = makeRect(stage, [{ cols: 2, rows: 3, c: 1, r: 2, within: true }]);
    const bl = makeFrac(ctl, of(2, 3, 1, 2) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [1, 3], {
          own(a, b) {
            if (a === 2 && b === 3) return fr(2, 3) + ' is the fraction of the yellow half that is striped. As a fraction of the whole rectangle it is smaller: count every equal piece.';
            if (a === 1 && b === 2) return fr(1, 2) + ' is the whole yellow part. Only some of it is striped.';
            if (a === 3 && b === 5) return ADDED + ' ' + fr(3, 5) + ' is more than the half you started with, and a part of a half is less than a half.';
            if (a === 2 && b === 6) return 'That is the right amount: 2 of the 6 pieces. Now write it in simplest form. 2 and 6 can both be divided by the same number.';
          },
          equal: NOTSIMPLE,
          hint: 'Count the striped pieces, then every equal piece in the whole rectangle. Then simplify.'
        });
      },
      win: () => fr(1, 3, '.') + ' 2 of the 6 pieces are striped, and ' + fr(2, 6) + ' = ' + fr(1, 3, '.') + ' Taking ' + of(1, 2, 2, 3) + ' gives the same amount.',
      won() { bl.mark('good'); bl.lock(); rect.patch({ ov: true }); rect.mark('good'); },
      solve() { bl.set([1, 3]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '“<b>Of</b>” means <b>multiply</b>. A fraction of a fraction is a product.',
  sub: of(1, 3, 1, 2) + ' = ' + tm(1, 3, 1, 2) + ' = ' + fr(1, 6, '.') + ' It is the part of the rectangle that is shaded both ways.',
  show(stage) { stage.append(h(rectPic([LAS({ r: 1, ov: true, cap: tm(1, 3, 1, 2) + ' = ' + fr(1, 6) })]))); }
},

/* 5 */ {
  prompt: 'This rectangle shows ' + tm(2, 3, 4, 5, '.') + ' How many small pieces is the whole rectangle cut into?',
  sub: fr(4, 5) + ' of it is yellow (4 of the 5 columns). ' + fr(2, 3) + ' of it is striped (2 of the 3 rows).',
  why: () => whyBox(rectPic([{ cols: 5, rows: 3, c: 4, r: 2 }]), 10, [
    'There are 5 columns, and each one is cut into 3 pieces: ' + mx('5 × 3 = 15') + ' pieces.',
    'The 5 and the 3 are the two denominators, so the pieces are fifteenths.'
  ]),
  then: {
    prompt: 'How many of the 15 pieces are shaded both ways: yellow and striped?',
    why: () => whyBox(rectPic([{ cols: 5, rows: 3, c: 4, r: 2, ov: true }]), 10, [
      'The overlap is 4 columns wide and 2 rows tall: ' + mx('4 × 2 = 8') + ' pieces.',
      '8 of the 15 pieces, so ' + tm(2, 3, 4, 5) + ' = ' + fr(8, 15, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const rect = p1.rect;
      const ans = makeAnswer(ctl, 'Pieces shaded both ways:', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 8) return true;
          ans.mark('bad');
          if (isNaN(v)) return ONE;
          if (v === 12) return '12 pieces are yellow. Only some of those are striped as well.';
          if (v === 10) return '10 pieces are striped. Only some of those are yellow as well.';
          if (v === 14) return '14 counts every piece with any shading on it. Count only the pieces that are yellow and striped at the same time.';
          if (v === 6) return '6 is 4 + 2. The overlap is 4 columns wide and 2 rows tall: count the pieces inside it.';
          if (v === 15) return '15 is every piece in the rectangle. Count only the pieces that are yellow and striped at the same time.';
          return 'Find the pieces that are yellow and striped at the same time. They sit in the 4 yellow columns and the 2 striped rows.';
        },
        win: () => '8 pieces, so ' + tm(2, 3, 4, 5) + ' = ' + fr(8, 15, '.') + ' The 8 is ' + mx('2 × 4') + ' and the 15 is ' + mx('3 × 5') + '.',
        won() { ans.mark('good'); ans.lock(); rect.patch({ ov: true, cap: tm(2, 3, 4, 5) + ' = ' + fr(8, 15) }); rect.mark('good'); },
        solve() { ans.set(8); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const rect = makeRect(stage, [{ cols: 5, rows: 3, c: 4, r: 2 }]);
    const ans = makeAnswer(ctl, 'Pieces in the whole:', ctx);
    return {
      rect,
      check() {
        const v = ans.value();
        if (v === 15) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 8) return 'Count every piece, shaded or not. There are 5 columns, and each one is cut into 3 pieces.';
        if (v === 5) return '5 is the number of columns. Each column is also cut across into rows. Count every piece.';
        if (v === 3) return '3 is the number of rows. Each row is also cut into columns. Count every piece.';
        if (v === 12 || v === 10) return 'That counts only shaded pieces. Count every piece in the rectangle, shaded or not.';
        return 'Count every small piece in the rectangle: there are 5 columns with 3 pieces in each.';
      },
      win: () => '15 pieces. Fifths one way and thirds the other way make ' + mx('5 × 3 = 15') + ' equal pieces.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(15); },
      recap: () => 'The whole is cut into ' + mx('5 × 3 = 15') + ' equal pieces, so each piece is ' + fr(1, 15, '.')
    };
  }
},

/* 6 */ {
  prompt: 'This rectangle shows ' + tm(3, 4, 2, 5, '.') + ' What fraction of it is shaded both ways? Give it in simplest form.',
  sub: fr(2, 5) + ' of it is yellow and ' + fr(3, 4) + ' of it is striped.',
  why: () => whyBox(rectPic([{ cols: 5, rows: 4, c: 2, r: 3, ov: true }]), 10, [
    'Overlap: ' + mx('3 × 2 = 6') + ' pieces. Whole: ' + mx('4 × 5 = 20') + ' pieces. So ' + tm(3, 4, 2, 5) + ' = ' + fr(6, 20, '.'),
    fr(6, 20) + ' simplifies to ' + fr(3, 10, ',') + ' dividing both numbers by 2.'
  ]),
  build(stage, ctl, ctx) {
    const rect = makeRect(stage, [{ cols: 5, rows: 4, c: 2, r: 3 }]);
    const bl = makeFrac(ctl, tm(3, 4, 2, 5) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [3, 10], {
          own(a, b) {
            if (a === 5 && b === 9) return ADDED + ' ' + fr(5, 9) + ' is more than ' + fr(1, 2, ',') + ' but the yellow part is less than half of the rectangle and only some of it is striped as well.';
            if (a === 6 && b === 20) return 'That is the right amount: 6 of the 20 pieces. Now write it in simplest form. 6 and 20 can both be divided by the same number.';
            if (a === 8 && b === 20) return '8 pieces are yellow. Only the yellow pieces that are also striped count.';
            if (a === 15 && b === 20) return '15 pieces are striped. Only the striped pieces that are also yellow count.';
            if (b === 20 && a !== 3) return 'The denominator works: the whole has 20 pieces. For the numerator, count only the pieces that are yellow and striped at the same time.';
            if (a === 6 && b !== 10) return 'The numerator works: 6 pieces are shaded both ways. For the denominator, count every piece in the whole rectangle.';
          },
          equal: NOTSIMPLE,
          hint: 'Count the pieces shaded both ways for the numerator and every piece in the rectangle for the denominator. Then simplify.'
        });
      },
      win: () => fr(3, 10, '.') + ' 6 of the 20 pieces are shaded both ways, and ' + fr(6, 20) + ' = ' + fr(3, 10, '.'),
      won() { bl.mark('good'); bl.lock(); rect.patch({ ov: true }); rect.mark('good'); },
      solve() { bl.set([3, 10]); }
    };
  }
},

/* 7 */ {
  prompt: 'Work out ' + tm(3, 5, 2, 3) + ' in simplest form.',
  sub: 'No picture this time. Think about how many pieces the whole rectangle would have, and how many would be shaded both ways.',
  why: () => whyBox(rectPic([{ cols: 3, rows: 5, c: 2, r: 3, ov: true }]), 10, [
    'Overlap: ' + mx('3 × 2 = 6') + ' pieces. Whole: ' + mx('5 × 3 = 15') + ' pieces. So ' + tm(3, 5, 2, 3) + ' = ' + fr(6, 15, '.'),
    fr(6, 15) + ' simplifies to ' + fr(2, 5, ',') + ' dividing both numbers by 3.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, tm(3, 5, 2, 3) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [2, 5], {
          own(a, b) {
            if (a === 5 && b === 8) return ADDED + ' Picture a rectangle with 3 columns and 5 rows: how many pieces in the whole, and how many shaded both ways?';
            if (a === 9 && b === 10) return 'That multiplies each numerator by the other fraction’s denominator. ' + fr(9, 10) + ' is more than ' + fr(2, 3, ',') + ' but a part of ' + fr(2, 3) + ' has to be less than ' + fr(2, 3, '.');
            if (a === 6 && b === 15) return 'That is the right amount: 6 of 15 pieces. Now write it in simplest form. 6 and 15 can both be divided by the same number.';
            if (b === 15 && a !== 2) return 'The denominator works: thirds one way and fifths the other way make 15 pieces. The overlap is 2 columns wide and 3 rows tall: how many pieces is that?';
            if (a === 6 && b !== 5) return 'The numerator works: the overlap has 6 pieces. How many pieces does the whole have, with 3 columns and 5 rows?';
          },
          equal: NOTSIMPLE,
          hint: 'Picture a rectangle with 3 columns and 5 rows. Count the pieces in the whole, then the pieces in an overlap 2 columns wide and 3 rows tall. Then simplify.'
        });
      },
      win: () => fr(2, 5, '.') + ' ' + mx('3 × 2 = 6') + ' pieces in the overlap and ' + mx('5 × 3 = 15') + ' in the whole: ' + fr(6, 15) + ' = ' + fr(2, 5, '.'),
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([2, 5]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Multiply the <b>numerators</b>, the top numbers: that counts the pieces in the overlap. Multiply the <b>denominators</b>, the bottom numbers: that counts the pieces in the whole.',
  sub: tm(2, 3, 4, 5) + ' = ' + fr('2 × 4', '3 × 5') + ' = ' + fr(8, 15, '.'),
  show(stage) { stage.append(h(rectPic([{ cols: 5, rows: 3, c: 4, r: 2, ov: true }]))); }
},

/* 9 */ {
  prompt: 'Before you work anything out: ' + nw('12 × ' + fr(3, 4)) + ' will be…',
  why: () => whyBox(wallPic([{ n: 4, k: 3 }]), 22, [
    nw('12 × ' + fr(3, 4)) + ' means ' + fr(3, 4) + ' of 12: three of the four equal shares of 12.',
    'That is only part of 12, so it is less than 12. Multiplying does not always make a number bigger.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['more than 12', 'less than 12', 'exactly 12'], ctx);
    ch.wrap.classList.add('mf-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Multiplying by 2 or by 10 makes 12 bigger. But ' + nw('12 × ' + fr(3, 4)) + ' means ' + fr(3, 4) + ' of 12. Is three quarters of 12 all of 12, more than all of it, or only part of it?';
        return nw('12 × 1') + ' is exactly 12, because that is one whole lot of 12. Is ' + fr(3, 4) + ' the same as 1?';
      },
      win: () => 'Less than 12. ' + fr(3, 4) + ' of 12 is only part of 12, so multiplying by ' + fr(3, 4) + ' makes 12 smaller.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 10 */ {
  prompt: 'Now work it out. What is ' + fr(3, 4) + ' of 12?',
  sub: 'The strip has 12 parts in 4 equal groups.',
  why: () => whyBox(wallPic([{ n: 12, k: 9, groups: 3, lab: '' }]), 22, [
    'Quarters: ' + mx('12 ÷ 4 = 3') + ' parts in each group.',
    'Three of the groups: ' + mx('3 × 3 = 9') + '. So ' + nw('12 × ' + fr(3, 4)) + ' = 9, which is less than 12.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 12, k: 0, groups: 3, lab: '' }]);
    const ans = makeAnswer(ctl, fr(3, 4) + ' of 12 <span class="m">=</span>', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 9) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 16) return '16 is more than 12, but ' + fr(3, 4) + ' of 12 is only part of 12. The denominator, 4, tells you how many equal groups to make. Then take 3 of them.';
        if (v === 3) return '3 is one quarter of 12: one group on the strip. You need three of the quarters.';
        if (v === 4) return '4 is 12 ÷ 3. The denominator, 4, tells you how many equal groups to split 12 into.';
        if (v === 36) return '36 is 12 × 3. That is 3 whole lots of 12. The denominator has not been used yet: share into 4 equal groups.';
        if (v >= 12) return fr(3, 4) + ' of 12 is only part of 12, so it has to be less than 12. Count the parts in three of the four groups.';
        return 'Each group on the strip is one quarter of 12. Count the parts in three of the groups.';
      },
      win: () => '9. Each quarter of 12 is 3, and three quarters is ' + mx('3 × 3 = 9') + '. That is less than 12, even though you multiplied.',
      won() { ans.mark('good'); ans.lock(); wall.setRows([{ n: 12, k: 9, groups: 3, lab: '' }]); wall.mark('good'); },
      solve() { ans.set(9); }
    };
  }
},

/* 11 */ {
  prompt: 'Work out these three products.',
  sub: 'Think of each one as a number of lots of 20.',
  why: () => whyBox(wallPic(HALVES), 20, [
    'Each part is half a lot of 20, which is 10. The thick line marks 1 whole lot.',
    'Half a lot is 10, 1 lot is 20, and 1 and a half lots is ' + mx('20 + 10 = 30') + '.'
  ]),
  then: {
    prompt: 'Look at your three answers. Multiplying 20 by a number less than 1 gives…',
    why: () => whyBox(wallPic(HALVES), 20, [
      'Multiplying by 1 gives exactly 20: one whole lot.',
      'Less than 1 lot gives less than 20. More than 1 lot gives more than 20.'
    ]),
    build(stage, ctl, ctx) {
      const ch = makeChoices(ctl, ['less than 20', 'more than 20', 'exactly 20'], ctx);
      ch.wrap.classList.add('mf-three');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 0) return true;
          ch.mark(s, 'bad');
          if (s === 1) return 'Look back at your three answers. Which multiplier was less than 1? Was its answer above 20 or below 20?';
          return 'Multiplying by exactly 1 gives exactly 20. A number less than 1 is not a whole lot of 20.';
        },
        win: () => 'Less than 20. Multiplying by a number less than 1 takes only part of the 20, so the answer is smaller.',
        won() { ch.mark(0, 'good'); ch.lock(); },
        solve() { ch.set([0]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, pair(mx('20 ×') + fixedFr(1, 2) + EQ + '{}') + pair(mx('20 × 1') + EQ + '{}') + pair(mx('20 × 1') + fixedFr(1, 2) + EQ + '{}'), ctx,
      ['20 times one half', '20 times 1', '20 times one and a half']);
    return {
      check() {
        const [x, y, z] = bl.vals();
        if (isNaN(x) || isNaN(y) || isNaN(z)) { bl.mark('bad'); return WHOLE; }
        if (x === 10 && y === 20 && z === 30) return true;
        bl.mark('bad', [x !== 10 ? 0 : -1, y !== 20 ? 1 : -1, z !== 30 ? 2 : -1].filter(i => i >= 0));
        if (x === 40) return 'Look at the first box. 40 is how many halves fit into 20, which is dividing. ' + nw('20 × ' + fr(1, 2)) + ' means half of one lot of 20.';
        if (x !== 10) return 'Look at the first box. ' + nw('20 × ' + fr(1, 2)) + ' means half of one lot of 20.';
        if (y !== 20) return 'The first box is right. For the second box: how much is one whole lot of 20?';
        if (z === 40) return 'The first two boxes are right. 40 is 2 lots of 20. The last one is 1 lot and half a lot more.';
        if (z === 10) return 'The first two boxes are right. 10 is only the half lot. The last one is 1 whole lot and half a lot more.';
        return 'The first two boxes are right. The last one is 1 whole lot of 20 and half a lot more.';
      },
      win: () => '10, 20 and 30. Half a lot of 20, one lot, and one and a half lots.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([10, 20, 30]); },
      recap: () => nw('20 × ' + fr(1, 2) + ' = 10,') + ' ' + nw('20 × 1 = 20,') + ' ' + nw('20 × ' + nm(3, 2) + ' = 30')
    };
  }
},

/* 12 */ {
  prompt: 'Work out ' + nw(fr(2, 3) + ' × 15.'),
  why: () => whyBox(wallPic([{ n: 15, k: 10, groups: 5, lab: '' }]), 22, [
    nw(fr(2, 3) + ' × 15') + ' is ' + fr(2, 3) + ' of 15. Thirds: ' + mx('15 ÷ 3 = 5') + ' parts in each group.',
    'Two of the groups: ' + mx('2 × 5 = 10') + '. That is less than 15, because ' + fr(2, 3) + ' is less than 1.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, fr(2, 3) + ' × 15 <span class="m">=</span>', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 10) return true;
        ans.mark('bad');
        if (isNaN(v)) return ONE;
        if (v === 5) return '5 is one third of 15. You need two thirds.';
        if (v === 30) return '30 is 2 × 15, which is 2 whole lots of 15. The denominator has not been used yet: 15 has to be split into 3 equal groups.';
        if (v === 45) return '45 is 3 × 15. The denominator, 3, tells you how many equal groups to split 15 into. It does not multiply the 15.';
        if (v >= 15) return fr(2, 3) + ' is less than 1, so ' + nw(fr(2, 3) + ' × 15') + ' has to be less than 15. Split 15 into 3 equal groups and take 2 of them.';
        return nw(fr(2, 3) + ' × 15') + ' is ' + fr(2, 3) + ' of 15. Split 15 into 3 equal groups, then take 2 of the groups.';
      },
      win: () => '10. One third of 15 is 5, so two thirds is ' + mx('2 × 5 = 10') + '. Less than 15, because ' + fr(2, 3) + ' is less than 1.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(10); }
    };
  }
},

/* 13 */ {
  prompt: 'Work out ' + tm(4, 9, 3, 4) + ' in simplest form.',
  sub: 'There is a 4 in a numerator and a 4 in a denominator. That can save some work.',
  why: () => whyBox(rectPic([{ cols: 4, rows: 9, c: 3, r: 4, ov: true }]), 10, [
    'The numerators can swap places, because ' + mx('4 × 3 = 3 × 4') + ': ' + tm(4, 9, 3, 4) + ' = ' + tm(3, 9, 4, 4, '.'),
    fr(4, 4) + ' is 1, so the product is ' + fr(3, 9) + ' = ' + fr(1, 3, '.') + ' The long way gives ' + fr(12, 36, ',') + ' which is the same amount.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, tm(4, 9, 3, 4) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [1, 3], {
          own(a, b) {
            if (a === 7 && b === 13) return ADDED + ' Multiply the numerators for the top and the denominators for the bottom.';
            if (a === 16 && b === 27) return 'That multiplies each numerator by the other fraction’s denominator. Multiply numerator by numerator, and denominator by denominator.';
            if (a === 12 && b === 36) return 'That is the right amount: ' + mx('4 × 3') + ' over ' + mx('9 × 4') + '. Now write it in simplest form. Both numbers are in the 12 times table.';
            if (a === 3 && b === 9) return 'That is the right amount, and the 4s have gone. It can still be simplified: 3 and 9 can both be divided by the same number.';
            if (b === 36 && a !== 1) return 'The denominator works: ' + mx('9 × 4 = 36') + '. For the numerator, multiply the two numerators.';
            if (a === 12 && b !== 3) return 'The numerator works: ' + mx('4 × 3 = 12') + '. For the denominator, multiply the two denominators.';
          },
          equal: NOTSIMPLE,
          hint: 'Multiply the numerators for the top and the denominators for the bottom. Then simplify.'
        });
      },
      win: () => fr(1, 3, '.') + ' ' + fr(12, 36) + ' simplifies to ' + fr(1, 3, '.') + ' The 4 on top and the 4 underneath divide to make 1, which leaves ' + fr(3, 9, '.'),
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([1, 3]); }
    };
  }
},

/* 14 */ {
  // The answer is typed as a mixed numeral, so a wrong mixed numeral (1 2/5, 1 3/10) is typed as worked and marked wrong.
  prompt: 'Work out ' + nw(nm(3, 2) + ' × ' + fr(4, 5, '.')),
  why: () => whyBox(wallPic([{ n: 5, k: 4, cap: '1 lot of four fifths' }, { n: 5, k: 2, cap: 'half a lot of four fifths' }]), 20, [
    nm(3, 2) + ' = ' + fr(3, 2, ',') + ' so ' + nw(nm(3, 2) + ' × ' + fr(4, 5)) + ' = ' + tm(3, 2, 4, 5) + ' = ' + fr(12, 10) + ' = ' + nm(6, 5, '.'),
    'One lot of ' + fr(4, 5) + ' is 4 fifths and half a lot is 2 fifths. Together that is 6 fifths, which is 1 whole and 1 fifth.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeMixed(ctl, nw(nm(3, 2) + ' × ' + fr(4, 5)) + ' ' + EQ, ctx);
    const FIRST = ' Write ' + nm(3, 2) + ' as one fraction with denominator 2 first, then multiply.';
    return {
      check() {
        return gradeMixed(bl, [1, 1, 5], {
          own(w, a, b) {
            if (w === 1 && a * 5 === b * 2) return 'That multiplies only the half by ' + fr(4, 5, '.') + ' A mixed numeral is one number, so the whole 1 gets multiplied by ' + fr(4, 5) + ' too.' + FIRST;
            if (w === 0 && a * 5 === b * 2) return 'That is only ' + tm(1, 2, 4, 5, '.') + ' The whole 1 in ' + nm(3, 2) + ' gets multiplied by ' + fr(4, 5) + ' too.' + FIRST;
            if (w === 1 && a * 10 === b * 3) return 'That multiplies only the whole 1 by ' + fr(4, 5) + ' and leaves the half as it is. The half gets multiplied too.' + FIRST;
            if (w === 2 && a * 10 === b * 3) return 'That is ' + nw(nm(3, 2) + ' + ' + fr(4, 5, ',')) + ' which is adding. The question multiplies.' + FIRST;
            if (2 * (w * b + a) >= 3 * b) return fr(4, 5) + ' is less than 1, so the product has to be less than ' + nm(3, 2, '.') + FIRST;
            if (w === 1) return 'The whole number part is right. For the fraction part, write ' + nm(3, 2) + ' as one fraction with denominator 2, multiply, then see what is left after 1 whole is taken out.';
          },
          regroup: 'That is the right amount, but the fraction part of a mixed numeral has to be less than 1. Take 1 whole out of it.',
          hint: 'A mixed numeral is one number: the whole and the half both get multiplied by ' + fr(4, 5, '.') + FIRST
        });
      },
      win: () => nm(6, 5, '.') + ' ' + nm(3, 2) + ' = ' + fr(3, 2, ',') + ' and ' + tm(3, 2, 4, 5) + ' = ' + fr(12, 10) + ' = ' + nm(6, 5, '.'),
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([1, 1, 5]); }
    };
  }
},

/* 15 */ {
  prompt: 'A recipe uses ' + fr(3, 4) + ' cup of rice. You make ' + fr(2, 3) + ' of the recipe. How much rice do you need, in simplest form?',
  why: () => whyBox(rectPic([{ cols: 4, rows: 3, c: 3, r: 2, ov: true }]), 10, [
    fr(2, 3) + ' of ' + fr(3, 4) + ' cup is ' + tm(2, 3, 3, 4) + ' = ' + fr(6, 12) + ' cup: 6 of the 12 pieces.',
    fr(6, 12) + ' simplifies to ' + fr(1, 2, ',') + ' dividing both numbers by 6. That is less than the ' + fr(3, 4) + ' cup in the full recipe.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, '<span>Rice:</span>' + FBX + '<span class="mf-unit">cup</span>', ctx, NAMES);
    return {
      check() {
        return gradeFrac(bl, [1, 2], {
          own(a, b) {
            if (a === 17 && b === 12) return 'That adds the two fractions. ' + fr(17, 12) + ' is more than 1 cup, but you are making less than the full recipe, so you need less than ' + fr(3, 4) + ' cup. “Of” means multiply.';
            if (a === 5 && b === 7) return ADDED + ' You need ' + of(2, 3, 3, 4) + ' cup, and “of” means multiply.';
            if (a === 6 && b === 12) return 'That is the right amount: ' + mx('2 × 3') + ' over ' + mx('3 × 4') + '. Now write it in simplest form. 6 and 12 can both be divided by the same number.';
            if (a === 8 && b === 9) return 'That multiplies each numerator by the other fraction’s denominator. ' + fr(8, 9) + ' cup is more than the full recipe uses.';
            if (a === 9 && b === 8) return 'That is more than 1 cup, but part of the recipe needs less than ' + fr(3, 4) + ' cup. Multiply numerator by numerator, and denominator by denominator.';
            if (a === 3 && b === 4) return fr(3, 4) + ' cup is the full recipe. You are making only ' + fr(2, 3) + ' of it.';
          },
          equal: NOTSIMPLE,
          hint: 'You need ' + of(2, 3, 3, 4) + ' cup. “Of” means multiply: numerators for the top, denominators for the bottom. Then simplify.'
        });
      },
      win: () => fr(1, 2) + ' cup. ' + tm(2, 3, 3, 4) + ' = ' + fr(6, 12) + ' = ' + fr(1, 2, '.') + ' Less than the full ' + fr(3, 4) + ' cup, as it should be.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([1, 2]); }
    };
  }
},

/* 16 */ {
  prompt: 'Is ' + nw('8 × ' + fr(1, 4)) + ' bigger or smaller than 8? Agree or disagree with each student.',
  why: () => whyBox(wallPic([{ n: 8, k: 2, groups: 2, lab: '' }]), 22, [
    nw('8 × ' + fr(1, 4)) + ' is a quarter of 8: ' + mx('8 ÷ 4 = 2') + '.',
    'Multiplying by a number less than 1 takes only part of what you started with, so the answer is smaller.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Bigger. Multiplying always makes a number bigger.”', agree: false,
        hint: 'Think back to ' + nw('12 × ' + fr(3, 4, '.')) + ' Was that answer more than 12?', why: 'Multiplying by a number less than 1 makes a number smaller. ' + nw('8 × ' + fr(1, 4)) + ' is only 2.' },
      { who: who[1], say: '“Smaller. It is a quarter of 8, which is 2.”', agree: true,
        hint: nw('8 × ' + fr(1, 4)) + ' means ' + fr(1, 4) + ' of 8. Split 8 into 4 equal groups and check Ben’s number.', why: mx('8 ÷ 4 = 2') + ', and 2 is less than 8.' },
      { who: who[2], say: '“Smaller. ' + fr(1, 4) + ' is less than 1, so you get less than one lot of 8.”', agree: true,
        hint: 'One lot of 8 is ' + mx('8 × 1') + '. Is ' + fr(1, 4) + ' of a lot more or less than one lot?', why: 'One lot of 8 is 8. A quarter of a lot is less. Cam can tell without working it out.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are right: ' + nw('8 × ' + fr(1, 4)) + ' = 2, which is smaller than 8. Multiplying by a number less than 1 gives less than you started with.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'A fraction of a fraction'], [4, 'Why the tops and bottoms multiply'], [8, 'Bigger or smaller?'], [12, 'Quick ways']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A fraction of a fraction is the part of the rectangle shaded both ways.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(fr(1, 3) + ' of ' + fr(1, 2)) + '<span>“Of” means multiply: ' + of(1, 3, 1, 2) + ' = ' + tm(1, 3, 1, 2) + ' = ' + fr(1, 6, '.') + '</span></li>' +
    '<li>' + art(fr('2 × 4', '3 × 5')) + '<span>Numerator times numerator, denominator times denominator: the overlap over the whole. ' + tm(2, 3, 4, 5) + ' = ' + fr(8, 15, '.') + '</span></li>' +
    '<li>' + art('12 × ' + fr(3, 4) + ' = 9') + '<span>Multiplying by a number less than 1 gives less than you started with.</span></li>' +
    '<li>' + art(fr(2, 3) + ' × ' + fr(1, 2)) + '<span>You can multiply in either order: ' + of(2, 3, 1, 2) + ' and ' + of(1, 2, 2, 3) + ' are both ' + fr(1, 3, '.') + '</span></li></ul>'));
}
