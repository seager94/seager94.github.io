// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['improper fraction', 'mixed numeral'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"12": [3, 2, 0, 1]};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NEG = '−';
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="rl-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="rl-nw">' + f + after + '</span>' : f;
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
  return '<span class="rl-nw" role="img" aria-label="' + say + '">' + (lead ? '<span class="rl-ld">' + lead + '</span>' : '') +
    (p.r ? '<span class="rl-fr"><span>' + p.r + '</span><span>' + d + '</span></span>' : '') + '</span>' + (after ? '<span class="rl-nw">' + after + '</span>' : '');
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
  const row = h('<div class="answer rl-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
const WHOLE = 'Type a whole number in each box, using digits only.';

// The number n over d inside a drawing, centred on x with its fraction bar at y.
function svgVal(x, y, n, d, cls, imp) {
  const p = split(n, d, imp), lead = (p.s ? NEG : '') + (p.w != null ? p.w : '');
  const g = '<g class="rl-sf' + (cls ? ' ' + cls : '') + '">';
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
  const arrows = y => '<path class="rl-ar" d="M' + (RX0 - 11) + ' ' + (y - 6) + 'L' + (RX0 - 18) + ' ' + y + 'L' + (RX0 - 11) + ' ' + (y + 6) + '"/>' +
    '<path class="rl-ar" d="M' + (RX1 + 11) + ' ' + (y - 6) + 'L' + (RX1 + 18) + ' ' + y + 'L' + (RX1 + 11) + ' ' + (y + 6) + '"/>';
  let s = '<line class="rl-ax" x1="' + (RX0 - 18) + '" y1="' + RY + '" x2="' + (RX1 + 18) + '" y2="' + RY + '"/>' + arrows(RY);
  (o.jumps || []).forEach(([a, b]) => {
    const dir = b > a ? 1 : -1;
    for (let k = a; k !== b; k += dir) {
      const xa = X(k), xb = X(k + dir);
      s += '<path class="rl-jump" d="M' + xa.toFixed(1) + ' ' + (RY - 4) + 'Q' + ((xa + xb) / 2).toFixed(1) + ' ' + (RY - 26) + ' ' + xb.toFixed(1) + ' ' + (RY - 4) + '"/>';
    }
  });
  const under = new Set(o.labels || []);
  for (let k = 0; k <= N; k++) {
    const x = X(k), xs = x.toFixed(1), big = (base + k) % o.den === 0, on = o.sel === k, t = big ? 10 : 6;
    if (big && o.ints !== false) under.add(k);
    s += '<g class="rl-mk' + (on ? ' on' + (o.cls ? ' ' + o.cls : '') : '') + '"' +
      (live ? ' data-k="' + k + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Mark ' + (k + 1) + ' of ' + (N + 1) + ', counting from the left end"' : '') + '>' +
      (live ? '<rect class="rl-mhit" x="' + (x - (RX1 - RX0) / N / 2).toFixed(1) + '" y="' + (RY - 14) + '" width="' + ((RX1 - RX0) / N).toFixed(1) + '" height="44"/>' : '') +
      '<line class="rl-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (RY - t) + '" x2="' + xs + '" y2="' + (RY + t) + '"/>' +
      '<path class="rl-pin" d="M' + xs + ' ' + (RY + 9) + 'l9 15h-18z"/></g>';
  }
  if (o.selLab && o.sel != null) under.add(o.sel);
  under.forEach(k => { s += svgVal(X(k), RY + 44, base + k, o.den); });
  (o.pts || []).forEach(p => {
    s += '<circle class="rl-fx' + (p.cls ? ' ' + p.cls : '') + '" cx="' + X(p.k).toFixed(1) + '" cy="' + RY + '" r="7"/>';
    if (p.lab === '?') s += '<text class="rl-q" x="' + X(p.k).toFixed(1) + '" y="' + (RY - 22) + '" text-anchor="middle">?</text>';
    else if (p.lab) s += p.as ? svgVal(X(p.k), RY - 36, p.as[0], p.as[1]) : svgVal(X(p.k), RY - 36, base + p.k, o.den, '', p.imp);
  });
  let H = RY + 68;
  if (o.zoom) {
    const z = o.zoom, zy = RY + 134, M = (z.b - z.a) * z.cut, ZX = j => RX0 + j / M * (RX1 - RX0), zd = o.den * z.cut, zb = (base + z.a) * z.cut;
    s += '<path class="rl-zb" d="M' + X(z.a).toFixed(1) + ' ' + (RY + 16) + 'v6H' + X(z.b).toFixed(1) + 'v-6"/>' +
      '<line class="rl-zg" x1="' + X(z.a).toFixed(1) + '" y1="' + (RY + 22) + '" x2="' + RX0 + '" y2="' + (zy - 14) + '"/>' +
      '<line class="rl-zg" x1="' + X(z.b).toFixed(1) + '" y1="' + (RY + 22) + '" x2="' + RX1 + '" y2="' + (zy - 14) + '"/>' +
      '<line class="rl-ax" x1="' + (RX0 - 18) + '" y1="' + zy + '" x2="' + (RX1 + 18) + '" y2="' + zy + '"/>' + arrows(zy);
    for (let j = 0; j <= M; j++) {
      const big = j % z.cut === 0, t = big ? 10 : 6, xs = ZX(j).toFixed(1);
      s += '<line class="rl-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (zy - t) + '" x2="' + xs + '" y2="' + (zy + t) + '"/>';
    }
    (z.labels || [0, M]).forEach(j => { s += svgVal(ZX(j), zy + 32, zb + j, zd); });
    (z.pts || []).forEach(p => {
      s += '<circle class="rl-fx' + (p.cls ? ' ' + p.cls : '') + '" cx="' + ZX(p.j).toFixed(1) + '" cy="' + zy + '" r="7"/>';
      if (p.lab === '?') s += '<text class="rl-q" x="' + ZX(p.j).toFixed(1) + '" y="' + (zy + 38) + '" text-anchor="middle">?</text>';
      else if (p.lab) s += svgVal(ZX(p.j), zy + 32, zb + p.j, zd);
    });
    H = zy + 56;
  }
  const name = v => (v < 0 ? 'negative ' : '') + Math.abs(v);
  return '<svg class="rl-svg" viewBox="0 0 480 ' + H + '" role="' + (live ? 'group' : 'img') + '" aria-label="Number line from ' + name(o.lo) + ' to ' + name(o.hi) +
    ', with ' + o.den + ' equal jumps between one whole number and the next">' + s + '</svg>';
}
// A still number line, for Why? panels and bridges.
const rlPic = o => '<div class="rl-box">' + rlSvg(o, false) + '</div>';
// The number line on a card. With tap: true the student taps a mark (or tabs to it and presses Enter).
function makeRL(host, o, ctx) {
  o = Object.assign({ sel: null, cls: '' }, o);
  o.pts = (o.pts || []).slice();
  const box = h('<div class="rl-box"></div>');
  let locked = !o.tap;
  function draw(focus) {
    box.innerHTML = rlSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.rl-mk[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function pick(el, key) {
    if (locked) return;
    o.sel = +el.dataset.k; o.cls = '';
    draw(key ? o.sel : null);
    ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.rl-mk[data-k]'); if (el) pick(el, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.rl-mk[data-k]');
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
const whyBox = (pic, width, lines) => '<div class="rl-wy"><div class="rl-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="rl-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
// The lines used on more than one screen. at(L, k) names mark k of line L.
const at = (L, k) => nm(L.lo * L.den + k, L.den);
const L1 = { lo: 0, hi: 2, den: 4 }, L8 = { lo: -2, hi: 2, den: 2 }, L13 = { lo: -1, hi: 2, den: 4 }, L15 = { lo: -2, hi: 1, den: 4 };
const line = (L, more) => Object.assign({}, L, more);

const cards = [

/* 1 */ {
  prompt: 'A pancake recipe needs ' + nm(7, 4) + ' cups of flour. Tap ' + nm(7, 4) + ' on the number line.',
  sub: 'A measuring jug is a number line: the marks between the whole numbers are where most amounts fall.',
  why: () => whyBox(rlPic(line(L1, { pts: [{ k: 7, lab: true }], jumps: [[4, 7]] })), 26, [
    'There are 4 equal jumps from 0 to 1, so each jump is ' + fr(1, 4, '.'),
    nm(7, 4) + ' is 1 whole, then 3 more quarter jumps past 1.'
  ]),
  then: {
    prompt: 'Now start from 0. How many quarter jumps is it from 0 to ' + nm(7, 4, '?'),
    why: () => whyBox(rlPic(line(L1, { pts: [{ k: 7, lab: true, imp: true }], labels: [7], jumps: [[0, 7]] })), 26, [
      '4 quarter jumps reach 1 and 3 more reach the point: ' + mx('4 + 3 = 7') + '.',
      '7 jumps of ' + fr(1, 4) + ' is ' + fr(7, 4, ',') + ' so ' + nm(7, 4) + ' = ' + fr(7, 4, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const rl = p1.rl;
      const ans = makeAnswer(ctl, 'Quarter jumps from 0:', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 7) return true;
          ans.mark('bad');
          if (isNaN(v)) return 'Type a whole number, using digits only.';
          if (v === 3) return 'That is the number of jumps from 1 to the point. Start from 0 this time: how many quarter jumps does it take to get from 0 to 1?';
          if (v === 8) return 'You may have counted the marks, including the one at 0. Count the jumps between the marks.';
          if (v === 4) return 'That many quarter jumps gets you from 0 to 1. Keep counting until you reach the point.';
          if (v < 4) return 'Count the small jumps, each one a quarter. It takes 4 of them just to get from 0 to 1.';
          return 'Count every quarter jump from 0 to the point. The first jump ends at the first mark after 0.';
        },
        win: () => '7 quarter jumps from 0, so ' + nm(7, 4) + ' = ' + fr(7, 4, '.'),
        won() { ans.mark('good'); ans.lock(); rl.update({ jumps: [[0, 7]] }); },
        solve() { ans.set(7); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const rl = makeRL(stage, line(L1, { tap: true }), ctx);
    return tapCtl(rl, 7, k => {
      if (k === 3) return 'That mark is ' + fr(3, 4, ',') + ' which is less than 1 cup. ' + nm(7, 4) + ' is 1 whole and then 3 quarters more, so start counting the quarters from 1.';
      if (k === 6) return 'You may have counted the mark at 1 as the first quarter. Count jumps, not marks: the first jump after 1 ends at the next mark.';
      if (k === 4) return 'That mark is 1. The recipe needs 3 quarters more than 1.';
      if (k === 8) return 'That mark is 2. ' + nm(7, 4) + ' is less than 2.';
      if (k === 5) return 'That mark is ' + nm(5, 4, ',') + ' one quarter jump past 1. The numerator of ' + fr(3, 4) + ' tells you how many quarter jumps to make past 1.';
      return 'That mark is less than 1. ' + nm(7, 4) + ' is more than 1 whole cup, so it sits between 1 and 2.';
    }, () => nm(7, 4) + ' is 3 quarter jumps past 1.', {
      recap: () => nm(7, 4) + ' is 3 quarter jumps past 1.'
    });
  }
},

/* 2 */ {
  prompt: 'Write the number at the point as a mixed numeral.',
  sub: 'The line from 0 to 3 is cut into thirds.',
  why: () => whyBox(rlPic({ lo: 0, hi: 3, den: 3, pts: [{ k: 7, lab: true }], jumps: [[6, 7]] }), 26, [
    'There are 3 equal jumps from 0 to 1, so each jump is ' + fr(1, 3, '.'),
    'The point is 1 jump past 2, so it is ' + nm(7, 3, '.') + ' Counting from 0 it is 7 jumps: ' + fr(7, 3, '.')
  ]),
  build(stage, ctl, ctx) {
    const rl = makeRL(stage, { lo: 0, hi: 3, den: 3, pts: [{ k: 7, lab: '?' }] }, ctx);
    const bl = makeBlanks(ctl, '<span>The point is at</span>{}<span class="rl-fbx">{}<i></i><span class="m">3</span></span>', ctx, ['Whole number', 'Numerator, the top number']);
    return {
      check() {
        const [w, a] = bl.vals();
        if (isNaN(w) || isNaN(a)) { bl.mark('bad'); return WHOLE; }
        if (w === 2 && a === 1) return true;
        bl.mark('bad', w === 2 ? [1] : a === 1 ? [0] : null);
        if (w === 0 && a === 7) return fr(7, 3) + ' is the same point: 7 jumps of a third from 0. A mixed numeral puts the whole number first. How many wholes fit into 7 thirds, and how many thirds are left over?';
        if (w === 7) return 'There are 7 jumps from 0 to the point, but each jump is a third, not a whole. The whole number is the labelled number just left of the point.';
        if (w === 2 && a === 3) return '3 thirds make another whole, and that would be the mark at 3. Count the jumps from 2 to the point.';
        if (w === 2 && a === 2) return 'The whole number is right. You may have counted the mark at 2 as the first third: count the jumps from 2 to the point, not the marks.';
        if (w === 2) return 'The whole number is right: the point is past 2. For the numerator, count the third-sized jumps from 2 to the point.';
        if (a === 1) return 'The numerator is right: the point is 1 jump past a whole number. Which labelled number is just left of the point?';
        if (w === 1 && a === 4) return 'That is the right place, but ' + fr(4, 3) + ' is more than 1 whole. A mixed numeral uses the biggest whole number it can. Which labelled number is just left of the point?';
        if (w >= 3) return 'The point is before 3, so the whole number is smaller than 3.';
        return 'The whole number is the labelled number just left of the point. The numerator counts the jumps from there to the point.';
      },
      win: () => nm(7, 3, '.') + ' The point is 1 third past 2. Counting all 7 jumps from 0 names the same point: ' + fr(7, 3, '.'),
      won() { bl.mark('good'); bl.lock(); rl.update({ pts: [{ k: 7, lab: true }] }); },
      solve() { bl.set([2, 1]); }
    };
  }
},

/* 3 */ {
  prompt: 'Tap the improper fraction ' + fr(6, 5) + ' on the number line.',
  why: () => whyBox(rlPic({ lo: 0, hi: 2, den: 5, pts: [{ k: 6, lab: true, imp: true }], jumps: [[0, 6]] }), 26, [
    'There are 5 equal jumps from 0 to 1, so each jump is ' + fr(1, 5, '.'),
    fr(6, 5) + ' is 6 of those jumps from 0. The first 5 reach 1, so ' + fr(6, 5) + ' is one jump past 1.'
  ]),
  build(stage, ctl, ctx) {
    const L = { lo: 0, hi: 2, den: 5 };
    const rl = makeRL(stage, line(L, { tap: true }), ctx);
    const each = 'Each jump is one fifth, and the numerator of ' + fr(6, 5) + ' tells you how many jumps to make from 0.';
    return tapCtl(rl, 6, k => {
      if (k === 5) return 'That mark is 1, which is ' + fr(5, 5, '.') + ' You may have counted the mark at 0 as “one”. Count the jumps, not the marks.';
      if (k === 0) return 'That mark is 0. ' + each;
      if (k === 10) return 'That mark is 2, which is 10 fifths. ' + each;
      if (k === 7) return 'That mark is 7 jumps from 0. ' + each;
      return 'That mark is ' + at(L, k) + '. ' + each;
    }, () => fr(6, 5) + ' is 6 jumps of one fifth from 0. That is one jump past 1, so ' + fr(6, 5) + ' = ' + nm(6, 5, '.'));
  }
},

/* bridge */ {
  bridge: true,
  prompt: fr(7, 4) + ' is an <b>improper fraction</b>: its numerator (the top number) is not less than its denominator (the bottom number). ' + nm(7, 4) + ' is a <b>mixed numeral</b>: a whole number and a fraction together.',
  sub: 'They can name the same point. 7 quarter jumps from 0 end 3 quarters past 1, so ' + fr(7, 4) + ' = ' + nm(7, 4, '.'),
  show(stage) { stage.append(h(rlPic(line(L1, { pts: [{ k: 7, lab: true, imp: true }], labels: [7], jumps: [[0, 7]] })))); }
},

/* 5 */ {
  prompt: 'Tap ' + fr(1, 2) + ' on this number line.',
  why: () => whyBox(rlPic({ lo: 0, hi: 2, den: 2, pts: [{ k: 1, lab: true }], jumps: [[0, 1]] }), 26, [
    'The whole is the distance from 0 to 1. Half of that distance ends at the first mark after 0.',
    'The middle of this line is 1, because the line is 2 units long.'
  ]),
  build(stage, ctl, ctx) {
    const rl = makeRL(stage, { lo: 0, hi: 2, den: 2, tap: true }, ctx);
    return tapCtl(rl, 1, k => {
      if (k === 2) return 'That mark is 1. It is halfway along this line, but the line is 2 units long. The whole is the distance from 0 to 1: find half of that.';
      if (k === 3) return 'That mark is more than 1. ' + fr(1, 2) + ' is less than 1.';
      if (k === 4) return 'That mark is 2, the end of the line. ' + fr(1, 2) + ' is less than 1.';
      return 'That mark is 0. ' + fr(1, 2) + ' is half of the distance from 0 to 1.';
    }, () => fr(1, 2) + ' is halfway from 0 to 1. The whole is the distance from 0 to 1, however long the line is.');
  }
},

/* 6 */ {
  prompt: 'Tap ' + nm(13, 4) + ' on this number line.',
  why: () => whyBox(rlPic({ lo: 2, hi: 4, den: 4, pts: [{ k: 5, lab: true }], jumps: [[4, 5]] }), 26, [
    'This line starts at 2. There are 4 equal jumps from 3 to 4, so each jump is ' + fr(1, 4, '.'),
    nm(13, 4) + ' is 1 quarter jump past 3.'
  ]),
  build(stage, ctl, ctx) {
    const L = { lo: 2, hi: 4, den: 4 };
    const rl = makeRL(stage, line(L, { tap: true }), ctx);
    return tapCtl(rl, 5, k => {
      if (k === 1) return 'That mark is ' + nm(9, 4, '.') + ' This line starts at 2, not 0. Find 3 first, then count on from there.';
      if (k === 7) return 'That mark is ' + nm(15, 4, ',') + ' one quarter jump before 4. ' + nm(13, 4) + ' is counted on from 3, not back from 4.';
      if (k === 4) return 'That mark is 3. ' + nm(13, 4) + ' is a little more than 3.';
      if (k === 3) return 'That mark is ' + nm(11, 4, ',') + ' one quarter jump before 3. ' + nm(13, 4) + ' is more than 3.';
      return 'That mark is ' + at(L, k) + '. Find 3 on the line, then count quarter jumps to the right.';
    }, () => nm(13, 4) + ' is 1 quarter jump past 3. The line starts at 2, so it is the fifth mark after the left end.');
  }
},

/* 7 */ {
  prompt: 'Write the number at the point as a mixed numeral.',
  sub: 'Look at where this line starts.',
  why: () => whyBox(rlPic({ lo: 3, hi: 5, den: 3, pts: [{ k: 5, lab: true }], jumps: [[3, 5]] }), 26, [
    'There are 3 equal jumps from 4 to 5, so each jump is ' + fr(1, 3, '.'),
    'The point is 2 jumps past 4, so it is ' + nm(14, 3, '.') + ' The line starts at 3, so counting from the left end does not work.'
  ]),
  build(stage, ctl, ctx) {
    const rl = makeRL(stage, { lo: 3, hi: 5, den: 3, pts: [{ k: 5, lab: '?' }] }, ctx);
    const bl = makeBlanks(ctl, '<span>The point is at</span>{}<span class="rl-fbx">{}<i></i>{}</span>', ctx, ['Whole number', 'Numerator, the top number', 'Denominator, the bottom number']);
    return {
      check() {
        const [w, a, b] = bl.vals();
        if (isNaN(w) || isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
        if (b === 0) { bl.mark('bad', [2]); return 'The denominator counts the equal jumps in one whole. It cannot be 0.'; }
        const fracOk = a * 3 === b * 2;
        if (w === 4 && fracOk) return true;
        bl.mark('bad', w === 4 ? (b === 3 ? [1] : a === 2 ? [2] : [1, 2]) : fracOk ? [0] : null);
        if (w === 3 && a * 3 === b * 5) return 'That is the right place, but ' + fr(a, b) + ' is more than 1 whole. A mixed numeral uses the biggest whole number it can. Which labelled number is just left of the point?';
        if (fracOk && w === 3) return 'The fraction part is right, but the whole number is not. This line starts at 3, and the point is past the next whole number.';
        if (fracOk) return 'The fraction part is right. The whole number is the labelled number just left of the point.';
        if (a === 5) return 'You may have counted 5 jumps from the left end. That end is 3, not 0. Count the jumps from the whole number just left of the point.';
        if (b === 6) return 'The line has 6 jumps altogether, but it is 2 units long. The denominator counts the jumps in one whole, from one whole number to the next.';
        if (w === 4 && b === 3) return 'The whole number and the denominator are right. For the numerator, count the jumps from 4 to the point.';
        if (w === 4 && a === 2) return 'The whole number and the numerator are right. For the denominator, count the equal jumps from one whole number to the next.';
        if (w === 4) return 'The whole number is right: the point is past 4. Count the jumps from 4 to the point for the numerator, and the jumps in one whole for the denominator.';
        return 'Find the labelled number just left of the point. Then count the jumps from it to the point (the numerator) and the jumps in one whole (the denominator).';
      },
      win: () => nm(14, 3, '.') + ' The point is 2 jumps of a third past 4.',
      won() { bl.mark('good'); bl.lock(); rl.update({ pts: [{ k: 5, lab: true }] }); },
      solve() { bl.set([4, 2, 3]); }
    };
  }
},

/* 8 */ {
  prompt: 'This line goes to the left of 0. Tap ' + nm(-1, 2) + ' on it.',
  why: () => whyBox(rlPic(line(L8, { pts: [{ k: 3, lab: true }, { k: 5, lab: true, cls: 'p2' }], jumps: [[4, 3], [4, 5]] })), 26, [
    fr(1, 2) + ' is half a unit to the right of 0.',
    nm(-1, 2) + ' is the same distance from 0, to the left.'
  ]),
  then: {
    prompt: 'Now tap ' + nm(-3, 2) + ' on the same line.',
    why: () => whyBox(rlPic(line(L8, { pts: [{ k: 1, lab: true }, { k: 7, lab: true, cls: 'p2' }], jumps: [[4, 1], [4, 7]] })), 26, [
      nm(3, 2) + ' is 3 half jumps to the right of 0, past 1. ' + nm(-3, 2) + ' is 3 half jumps to the left of 0, past ' + NEG + '1.',
      'The negative sign belongs to all of ' + nm(3, 2) + ': go left 1, then left another ' + fr(1, 2, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const rl = p1.rl;
      rl.keep();
      return tapCtl(rl, 1, k => {
        if (k === 3) return 'That is ' + nm(-1, 2) + ' again, only half a unit from 0. ' + nm(-3, 2) + ' is one and a half units to the left of 0, so it is further left than ' + NEG + '1.';
        if (k === 7) return 'That mark is ' + nm(3, 2, ',') + ' to the right of 0. Negative numbers are to the left of 0.';
        if (k === 2) return 'That mark is ' + NEG + '1. ' + nm(-3, 2) + ' is further from 0 than ' + NEG + '1 is.';
        if (k === 0) return 'That mark is ' + NEG + '2. ' + nm(-3, 2) + ' is not as far from 0 as ' + NEG + '2.';
        if (k >= 4) return 'That mark is not to the left of 0. Negative numbers are to the left of 0.';
        return 'That mark is ' + at(L8, k) + '. ' + nm(-3, 2) + ' is one and a half units to the left of 0.';
      }, () => nm(-3, 2) + ' is between ' + NEG + '2 and ' + NEG + '1: go left 1, then left another half.');
    }
  },
  build(stage, ctl, ctx) {
    const rl = makeRL(stage, line(L8, { tap: true }), ctx);
    return tapCtl(rl, 3, k => {
      if (k === 5) return 'That mark is ' + fr(1, 2, ',') + ' to the right of 0. Negative numbers are to the left of 0.';
      if (k === 2) return 'That mark is ' + NEG + '1, a whole unit to the left of 0. ' + nm(-1, 2) + ' is not that far from 0.';
      if (k === 4) return 'That mark is 0. ' + nm(-1, 2) + ' is less than 0, so it is to the left.';
      if (k < 2) return 'That mark is further left than ' + NEG + '1. ' + nm(-1, 2) + ' is the same distance from 0 as ' + fr(1, 2, ',') + ' on the other side.';
      return 'That mark is ' + at(L8, k) + ', to the right of 0. Negative numbers are to the left of 0.';
    }, () => nm(-1, 2) + ' is half a unit to the left of 0.', {
      recap: () => nm(-1, 2) + ' is half a unit to the left of 0.'
    });
  }
},

/* 9 */ {
  prompt: 'The two points are ' + nm(-3, 4) + ' and ' + nm(-1, 4, '.') + ' Which number is greater?',
  why: () => whyBox(rlPic({ lo: -1, hi: 0, den: 4, pts: [{ k: 1, lab: true }, { k: 3, lab: true, cls: 'p2' }], jumps: [[4, 1]] }), 26, [
    nm(-1, 4) + ' is 1 quarter jump left of 0. ' + nm(-3, 4) + ' is 3 quarter jumps left of 0.',
    'Numbers get greater as you move right, so ' + nm(-1, 4) + ' is greater than ' + nm(-3, 4, '.')
  ]),
  build(stage, ctl, ctx) {
    makeRL(stage, { lo: -1, hi: 0, den: 4, pts: [{ k: 1, lab: true }, { k: 3, lab: true, cls: 'p2' }] }, ctx);
    const ch = makeChoices(ctl, [nm(-3, 4), nm(-1, 4), 'They are equal'], ctx);
    ch.wrap.classList.add('rl-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return fr(3, 4) + ' is more than ' + fr(1, 4, ',') + ' but these numbers are to the left of 0. On a number line, the number further to the right is the greater one.';
        return 'The two points are at different places on the line, so they are different numbers. Which one is further to the right?';
      },
      win: () => nm(-1, 4) + ' is greater. It is further to the right, closer to 0.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 10 */ {
  prompt: 'This line has more room on the left of 0 than on the right. Tap ' + nm(-5, 2, '.'),
  why: () => whyBox(rlPic({ lo: -3, hi: 1, den: 2, pts: [{ k: 1, lab: true }], jumps: [[6, 1]] }), 26, [
    'Start at 0, wherever it is on the line. Go left 2, then left another ' + fr(1, 2, '.'),
    'That is 5 half jumps to the left of 0, between ' + NEG + '3 and ' + NEG + '2.'
  ]),
  build(stage, ctl, ctx) {
    const L = { lo: -3, hi: 1, den: 2 };
    const rl = makeRL(stage, line(L, { tap: true }), ctx);
    return tapCtl(rl, 1, k => {
      if (k === 3) return 'That mark is between ' + NEG + '2 and ' + NEG + '1, as if ' + nm(-5, 2) + ' meant ' + NEG + '2 plus ' + fr(1, 2, '.') + ' The negative sign belongs to all of ' + nm(5, 2, '.') + ' Which way from ' + NEG + '2 does the extra half go?';
      if (k === 5) return 'That mark is ' + nm(-1, 2, '.') + ' You may have counted ' + nm(5, 2) + ' units from the left end, but the line starts at ' + NEG + '3. Count from 0.';
      if (k === 0) return 'That mark is ' + NEG + '3. ' + nm(-5, 2) + ' is not as far from 0 as ' + NEG + '3.';
      if (k === 2) return 'That mark is ' + NEG + '2. ' + nm(-5, 2) + ' is further from 0 than ' + NEG + '2 is.';
      if (k >= 6) return 'That mark is not to the left of 0. Negative numbers are to the left of 0.';
      return 'That mark is ' + at(L, k) + '. ' + nm(-5, 2) + ' is two and a half units to the left of 0.';
    }, () => nm(-5, 2) + ' is between ' + NEG + '3 and ' + NEG + '2: two and a half units to the left of 0.');
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>negative fraction</b> is the same distance from 0 as its positive partner, on the other side of 0.',
  sub: nm(-3, 2) + ' is as far to the left of 0 as ' + nm(3, 2) + ' is to the right, so it lies between ' + NEG + '2 and ' + NEG + '1.',
  show(stage) { stage.append(h(rlPic(line(L8, { pts: [{ k: 1, lab: true }, { k: 7, lab: true, cls: 'p2' }], jumps: [[4, 1], [4, 7]] })))); }
},

/* 12 */ {
  prompt: 'Which number is at the point?',
  why: () => whyBox(rlPic({ lo: -1, hi: 0, den: 5, pts: [{ k: 2, lab: true }], jumps: [[5, 2]] }), 26, [
    'There are 5 equal jumps from ' + NEG + '1 to 0, so each jump is ' + fr(1, 5, '.'),
    'The point is 3 jumps to the left of 0, so it is ' + nm(-3, 5, '.')
  ]),
  build(stage, ctl, ctx) {
    const rl = makeRL(stage, { lo: -1, hi: 0, den: 5, pts: [{ k: 2, lab: '?' }] }, ctx);
    const ch = makeChoices(ctl, [nm(-2, 5), fr(3, 5), nm(-3, 5), nm(-8, 5)], ctx);
    ch.wrap.classList.add('rl-four');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'The point is 2 jumps from ' + NEG + '1, the left end. Fractions are counted from 0: count the jumps from 0 back to the point.';
        if (s === 1) return 'The distance from 0 is right, but ' + fr(3, 5) + ' is to the right of 0. This point is to the left of 0.';
        return nm(-8, 5) + ' is further left than ' + NEG + '1, off this line. The point is between ' + NEG + '1 and 0.';
      },
      win: () => nm(-3, 5) + ': 3 jumps of one fifth to the left of 0.',
      won() { ch.mark(2, 'good'); ch.lock(); rl.update({ pts: [{ k: 2, lab: true }] }); },
      solve() { ch.set([2]); }
    };
  }
},

/* 13 */ {
  prompt: 'Tap ' + fr(3, 4) + ' on this number line.',
  why: () => whyBox(rlPic(line(L13, { pts: [{ k: 7, lab: true }], jumps: [[4, 7]] })), 26, [
    'The line starts at ' + NEG + '1, so find 0 first.',
    fr(3, 4) + ' is 3 quarter jumps to the right of 0.'
  ]),
  then: {
    prompt: 'Now tap ' + nm(-3, 4) + ' on the same line.',
    why: () => whyBox(rlPic(line(L13, { pts: [{ k: 7, lab: true }, { k: 1, lab: true, cls: 'p2' }], jumps: [[4, 7], [4, 1]] })), 26, [
      fr(3, 4) + ' is 3 quarter jumps to the right of 0. ' + nm(-3, 4) + ' is 3 quarter jumps to the left of 0.',
      'They are opposites: the same distance from 0, on opposite sides.'
    ]),
    build(stage, ctl, ctx, p1) {
      const rl = p1.rl;
      rl.keep();
      return tapCtl(rl, 1, k => {
        if (k === 3) return 'That mark is ' + nm(-1, 4, ',') + ' only 1 quarter jump from 0. You may have counted 3 jumps from ' + NEG + '1. Count from 0.';
        if (k === 7) return 'That is ' + fr(3, 4) + ' again, to the right of 0. Negative numbers are to the left of 0.';
        if (k === 0) return 'That mark is ' + NEG + '1, a whole unit to the left of 0. ' + nm(-3, 4) + ' is not that far from 0.';
        if (k === 2) return 'That mark is ' + nm(-2, 4, ',') + ' 2 quarter jumps to the left of 0. Check the numerator of ' + nm(-3, 4, '.');
        if (k >= 4) return 'That mark is not to the left of 0. Negative numbers are to the left of 0.';
        return 'That mark is ' + at(L13, k) + '. ' + nm(-3, 4) + ' is the same distance from 0 as ' + fr(3, 4, ',') + ' on the other side.';
      }, () => fr(3, 4) + ' and ' + nm(-3, 4) + ' are opposites: the same distance from 0, on opposite sides.');
    }
  },
  build(stage, ctl, ctx) {
    const rl = makeRL(stage, line(L13, { tap: true }), ctx);
    return tapCtl(rl, 7, k => {
      if (k === 3) return 'You may have counted 3 jumps from the left end, but this line starts at ' + NEG + '1. Count from 0.';
      if (k === 4) return 'That mark is 0. ' + fr(3, 4) + ' is more than 0, so it is to the right.';
      if (k === 8) return 'That mark is 1. ' + fr(3, 4) + ' is less than 1.';
      if (k === 11) return 'That mark is ' + nm(7, 4, '.') + ' ' + fr(3, 4) + ' is less than 1.';
      if (k < 4) return 'That mark is to the left of 0, so it is a negative number. ' + fr(3, 4) + ' is positive.';
      return 'That mark is ' + at(L13, k) + '. Count quarter jumps from 0, and check the numerator of ' + fr(3, 4, '.');
    }, () => fr(3, 4) + ' is 3 quarter jumps to the right of 0.', {
      recap: () => fr(3, 4) + ' is 3 quarter jumps to the right of 0.'
    });
  }
},

/* 14 */ {
  prompt: 'Tap ' + nm(-4, 3, '', true) + ' on this number line.',
  why: () => whyBox(rlPic({ lo: -2, hi: 0, den: 3, pts: [{ k: 2, lab: true, imp: true }], labels: [2], jumps: [[6, 2]] }), 26, [
    'There are 3 equal jumps from ' + NEG + '1 to 0, so each jump is ' + fr(1, 3, '.'),
    nm(-4, 3, '', true) + ' is 4 of those jumps to the left of 0. The first 3 reach ' + NEG + '1, so it is one jump past ' + NEG + '1: ' + nm(-4, 3, '.')
  ]),
  build(stage, ctl, ctx) {
    const L = { lo: -2, hi: 0, den: 3 };
    const rl = makeRL(stage, line(L, { tap: true }), ctx);
    const w = nm(-4, 3, '', true);
    return tapCtl(rl, 2, k => {
      if (k === 4) return 'You may have counted 4 jumps from ' + NEG + '2, the left end. Fractions are counted from 0: count your jumps from 0, going left.';
      if (k === 1) return 'That mark is ' + nm(-5, 3, ',') + ' which is 5 thirds to the left of 0. Check the numerator of ' + w + '.';
      if (k === 3) return 'That mark is ' + NEG + '1, which is only 3 thirds to the left of 0. Check the numerator of ' + w + '.';
      if (k === 0) return 'That mark is ' + NEG + '2, which is 6 thirds to the left of 0. Check the numerator of ' + w + '.';
      if (k === 6) return 'That mark is 0. ' + w + ' is less than 0, so it is to the left.';
      return 'That mark is ' + at(L, k) + ', only 1 third to the left of 0. Check the numerator of ' + w + '.';
    }, () => w + ' is 4 thirds to the left of 0, one third past ' + NEG + '1. As a mixed numeral it is ' + nm(-4, 3, '.'));
  }
},

/* 15 */ {
  prompt: 'Which list is in order from least to greatest?',
  sub: 'Picture where each number sits on the line.',
  why: () => whyBox(rlPic(line(L15, { pts: [{ k: 3, lab: true }, { k: 6, lab: true, as: [-1, 2] }, { k: 11, lab: true }] })), 26, [
    'Least means furthest left. ' + nm(-5, 4) + ' is left of ' + NEG + '1, and ' + nm(-1, 2) + ' is between ' + NEG + '1 and 0.',
    fr(3, 4) + ' is the only positive number, so it is the greatest.'
  ]),
  build(stage, ctl, ctx) {
    const rl = makeRL(stage, L15, ctx);
    const list = a => a.map(v => nm(v[0], v[1])).join(', ');
    const A = [-5, 4], B = [-1, 2], C = [3, 4];
    const ch = makeChoices(ctl, [list([B, A, C]), list([C, B, A]), list([A, B, C]), list([B, C, A])], ctx);
    ch.wrap.classList.add('rl-two');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return fr(1, 2) + ' is less than ' + nm(5, 4, ',') + ' but these two are negative. Which of ' + nm(-1, 2) + ' and ' + nm(-5, 4) + ' is further left on the line?';
        if (s === 1) return 'That list goes from greatest to least. The least number is the one furthest left on the number line.';
        return 'A positive number is greater than every negative number. Where must ' + fr(3, 4) + ' go in the list?';
      },
      win: () => list([A, B, C]) + ': the order from left to right along the number line.',
      won() { ch.mark(2, 'good'); ch.lock(); rl.update({ pts: [{ k: 3, lab: true }, { k: 6, lab: true, as: [-1, 2] }, { k: 11, lab: true }] }); },
      solve() { ch.set([2]); }
    };
  }
},

/* 16 */ {
  prompt: 'Where is ' + nm(-7, 3) + ' on the number line? Three students explain. Agree or disagree with each one.',
  why: () => whyBox(rlPic({ lo: -3, hi: 0, den: 3, pts: [{ k: 2, lab: true }], jumps: [[9, 2]] }), 26, [
    'Go left 2 from 0, then left another third. That lands between ' + NEG + '3 and ' + NEG + '2.',
    NEG + '2 plus ' + fr(1, 3) + ' would move right from ' + NEG + '2 instead. That point is ' + nm(-5, 3, ',') + ' a different number.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Between ' + NEG + '2 and ' + NEG + '1, because it is ' + NEG + '2 plus ' + fr(1, 3, '.”'), agree: false,
        hint: 'Adding ' + fr(1, 3) + ' moves to the right. Does the negative sign belong to the 2 only, or to all of ' + nm(7, 3, '?'), why: nm(-7, 3) + ' is further from 0 than ' + NEG + '2, so it is to the left of ' + NEG + '2.' },
      { who: who[1], say: '“Between ' + NEG + '3 and ' + NEG + '2. Go left 2, then another third.”', agree: true,
        hint: 'Think of ' + nm(7, 3) + ' first: right 2, then another third. Now do the same to the left of 0.', why: 'Left 2, then left another third, lands between ' + NEG + '3 and ' + NEG + '2.' },
      { who: who[2], say: '“It is the opposite of ' + nm(7, 3, ',') + ' so it is the same distance from 0, on the left.”', agree: true,
        hint: 'Think of ' + fr(3, 4) + ' and ' + nm(-3, 4, '.') + ' How far is each one from 0?', why: 'Opposites are the same distance from 0, on opposite sides.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam have it. ' + nm(-7, 3) + ' is ' + nm(7, 3) + ' units to the left of 0, between ' + NEG + '3 and ' + NEG + '2.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Past 1'], [4, 'What is the whole?'], [7, 'Left of zero'], [11, 'Any interval'], [15, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Every fraction has one place on the number line, counted in equal jumps from 0.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(fr(6, 5)) + '<span>Count equal jumps from 0, not marks. ' + fr(6, 5) + ' is 6 jumps of one fifth.</span></li>' +
    '<li>' + art('0 to 1') + '<span>The whole is the distance from 0 to 1, whatever the line shows. Check where the line starts.</span></li>' +
    '<li>' + art(fr(7, 4)) + '<span>A mixed numeral and an improper fraction can name the same point: ' + nm(7, 4) + ' = ' + fr(7, 4, '.') + '</span></li>' +
    '<li>' + art(nm(-3, 2)) + '<span>Negative fractions mirror the positive ones: ' + nm(-3, 2) + ' is between ' + NEG + '2 and ' + NEG + '1. Further left is less.</span></li></ul>'));
}
