// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['reciprocal', 'mixed numeral'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"1": [1, 0, 2], "15": [1, 2, 3, 0]};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="df-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="df-nw">' + f + after + '</span>' : f;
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
  return '<span class="df-nw" role="img" aria-label="' + say + '">' + (lead ? '<span class="df-ld">' + lead + '</span>' : '') +
    (p.r ? '<span class="df-fr"><span>' + p.r + '</span><span>' + d + '</span></span>' : '') + '</span>' + (after ? '<span class="df-nw">' + after + '</span>' : '');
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
    raw: () => inp.value.trim().replace(/\s+/g, ' '),   // what was typed, to spot a fraction or a decimal in a whole-number box
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// Whole-number boxes inside a line of text: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer df-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
const FBX = '<span class="df-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
// A fraction that is given, set like the boxes.
const fixedFr = (a, b) => '<span class="df-fbx"><span class="m">' + a + '</span><i></i><span class="m">' + b + '</span></span>';
const EQ = '<span class="m">=</span>';

const WHOLE = 'Type a whole number in each box, using digits only.';
const SWAP = 'The two numbers are the wrong way round. The numerator, which counts the parts, goes on top. The denominator, which names the size of the part, goes on the bottom.';

// A stacked fraction inside a drawing.
function svgFr(x, y, a, b, cls) {
  const w = Math.max(String(a).length, String(b).length) * 4.6 + 4;
  return '<g class="df-sf' + (cls ? ' ' + cls : '') + '"><text x="' + x + '" y="' + (y - 4) + '" text-anchor="middle">' + a + '</text>' +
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
    if (r.name) s += '<text class="df-nm" x="' + (L - 10) + '" y="' + (y + RH / 2 + 5) + '" text-anchor="end">' + r.name + '</text>';
    for (let j = 0; j < m; j++) s += '<rect class="df-p' + (j < on ? ' on' : '') + '" x="' + (L + j * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
    for (let j = 1; j < m; j++) {
      const X = (L + j * w).toFixed(2);
      const cls = r.groups ? (j % r.groups === 0 ? 'df-g' : 'df-b thin') : (j % c === 0 ? 'df-b' : 'df-c');
      s += '<line class="' + cls + '" x1="' + X + '" y1="' + y + '" x2="' + X + '" y2="' + (y + RH) + '"/>';
    }
    s += '<rect class="df-o" x="' + L + '" y="' + y + '" width="' + SW + '" height="' + RH + '" rx="3"/>';
    if (live && r.tap) {
      for (let j = 1; j <= r.n; j++) {
        s += '<rect class="df-hit" data-i="' + i + '" data-j="' + j + '" tabindex="0" role="button" aria-pressed="' + (j <= r.k) + '" aria-label="Part ' + j + ' of ' + r.n + (r.name ? ', ' + r.name : '') +
          '" x="' + (L + (j - 1) * w).toFixed(2) + '" y="' + y + '" width="' + w.toFixed(2) + '" height="' + RH + '"/>';
      }
    }
    const lab = r.lab === undefined ? [r.k, r.n] : r.lab, lx = L + SW + R / 2 + 2;
    if (lab === '?') s += '<text class="df-q" x="' + lx + '" y="' + (y + RH / 2 + 7) + '" text-anchor="middle">?</text>';
    else if (lab) s += svgFr(lx, y + RH / 2 + 1, lab[0], lab[1], lab[0] === '?' || lab[1] === '?' ? 'q' : '');
    if (r.cap) s += '<text class="df-cap" x="' + (L + SW / 2) + '" y="' + (y + RH + 16) + '" text-anchor="middle">' + r.cap + '</text>';
    say.push((r.name ? r.name + ': ' : '') + 'a strip of ' + m + ' equal parts with ' + on + ' shaded');
    y += RH + (r.cap ? 22 : 0) + 16;
  });
  return '<svg class="df-wall" viewBox="0 0 ' + (L + SW + R) + ' ' + (y - 10) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + say.join('. ') + '">' + s + '</svg>';
}
const wallPic = rows => wallSvg(rows, false);

// The wall on a card. Tapping part j of a tap row shades parts 1 to j; tapping the last shaded part clears it.
function makeWall(host, rows, onchange) {
  rows = rows.map(r => Object.assign({}, r));
  const box = h('<div class="df-wallbox"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = wallSvg(rows, !locked);
    if (focus) { const el = box.querySelector('.df-hit[data-i="' + focus[0] + '"][data-j="' + focus[1] + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(el, key) {
    if (locked) return;
    const i = +el.dataset.i, j = +el.dataset.j;
    rows[i].k = rows[i].k === j ? j - 1 : j;
    box.classList.remove('bad', 'good');
    draw(key ? [i, j] : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.df-hit'); if (el) tap(el, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.df-hit');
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
const whyBox = (pic, width, lines) => '<div class="df-wy"><div class="df-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="df-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
const ln = s => '<span class="df-ln">' + s + '</span>';
// Two short equations that sit side by side when there is room.
const pair = s => '<span class="df-pair">' + s + '</span>';
// A short sum that must stay on one line.
const nw = s => '<span class="df-nw">' + s.replace(/ (?![^<]*>)/g, '\u00a0') + '</span>';   // non-breaking spaces: the balanced prompt can split a nowrap span
const ONE = 'Type a whole number, using digits only.';


// "How many fit" on a number line from 0: a yellow strip for the amount, cut by equal jumps of a fraction.
// Each tap adds the next jump from the left, and every jump carries its number, so the count grows as the student taps.
// o: { hi: the whole number at the right end, den: marks in one whole, step: marks in one jump,
//      amt: marks in the amount (default: the whole line), n: jumps drawn, tap: true (the student adds the jumps), nonum: true (no numbers on the jumps) }
const FX0 = 30, FX1 = 450, FY = 64;
const fitMax = o => Math.floor((o.amt || o.hi * o.den) / o.step);
function fitSvg(o, live) {
  const N = o.hi * o.den, X = k => FX0 + k / N * (FX1 - FX0), amt = o.amt || N, n = o.n || 0, f = v => v.toFixed(1);
  let s = '<rect class="df-amt" x="' + FX0 + '" y="' + (FY - 16) + '" width="' + f(X(amt) - FX0) + '" height="16"/>';
  s += '<line class="df-ax" x1="' + FX0 + '" y1="' + FY + '" x2="' + (FX1 + 14) + '" y2="' + FY + '"/>';
  for (let k = 0; k <= N; k++) {
    const big = k % o.den === 0, t = big ? 10 : 6;
    s += '<line class="df-tk' + (big ? '' : ' s') + '" x1="' + f(X(k)) + '" y1="' + (FY - (big ? 16 : 0)) + '" x2="' + f(X(k)) + '" y2="' + (FY + t) + '"/>';
    if (big) s += '<text class="df-int" x="' + f(X(k)) + '" y="' + (FY + 29) + '" text-anchor="middle">' + k / o.den + '</text>';
  }
  for (let j = 0; j < n; j++) {
    const xa = X(j * o.step), xb = X((j + 1) * o.step), xm = (xa + xb) / 2;
    s += '<path class="df-jump" d="M' + f(xa) + ' ' + (FY - 18) + 'Q' + f(xm) + ' ' + (FY - 50) + ' ' + f(xb) + ' ' + (FY - 18) + '"/>' +
      '<line class="df-cut" x1="' + f(xb) + '" y1="' + (FY - 18) + '" x2="' + f(xb) + '" y2="' + FY + '"/>';
    if (!o.nonum) s += '<text class="df-num" x="' + f(xm) + '" y="' + (FY - 40) + '" text-anchor="middle">' + (j + 1) + '</text>';
  }
  if (live && o.tap) s += '<rect class="df-hit" tabindex="0" role="button" aria-label="Add a jump. ' + plural(n, 'jump') + ' so far." x="0" y="0" width="480" height="' + (FY + 36) + '"/>';
  return '<svg class="df-fit" viewBox="0 0 480 ' + (FY + 36) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="A number line from 0 to ' + o.hi + ' with ' + o.den +
    ' equal parts in each whole. ' + plural(n, 'jump') + ' drawn from 0, each ' + o.step + ' of those parts long.">' + s + '</svg>';
}
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const fitPic = o => '<div class="df-fitbox">' + fitSvg(o, false) + '</div>';
function makeFit(host, o, onchange) {
  o = Object.assign({ n: 0 }, o);
  const box = h('<div class="df-fitbox"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = fitSvg(o, !locked) + (o.tap && !locked ? '<p class="df-tip">' + (o.n < fitMax(o) ? 'Tap the line to add a jump.' : 'No more jumps fit.') + '</p>' : '');
    if (focus) { const el = box.querySelector('.df-hit'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(key) {
    if (locked || o.n >= fitMax(o)) return;
    o.n++; draw(key);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { if (e.target.closest('.df-hit')) tap(false); });
  box.addEventListener('keydown', e => {
    if (!e.target.closest('.df-hit') || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(true);
  });
  draw();
  host.append(box);
  return {
    n: () => o.n,
    full() { o.n = fitMax(o); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// One choice per row: sorts items into groups. rows: [{ lab, ans: index of the right option, why: [feedback for each wrong option] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="df-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="df-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
      return rows[wrong[0]].why[pick[wrong[0]]];
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}

// a ÷ b/c and a/b ÷ c/d, kept on one line. w may be a whole number or HTML.
const dv = (w, c, d, after) => nw(w + ' ÷ ' + fr(c, d) + (after || ''));
const dd = (a, b, c, d, after) => nw(fr(a, b) + ' ÷ ' + fr(c, d) + (after || ''));
const tw = (w, c, d, after) => nw(w + ' × ' + fr(c, d) + (after || ''));
const COUNT = 'The answer is a count of how many fit, so type a whole number using digits only.';
// A whole-number card. o: { ans, label, wrong(v, raw): feedback for this wrong answer, hint, win, onwin() }
function countCtl(ctl, ctx, o) {
  const ans = makeAnswer(ctl, o.label, ctx);
  return {
    check() {
      const v = ans.value();
      if (v === o.ans) return true;
      ans.mark('bad');
      const own = o.wrong && o.wrong(v, ans.raw());
      if (own) return own;
      return isNaN(v) ? COUNT : o.hint;
    },
    win: o.win,
    won() { ans.mark('good'); ans.lock(); if (o.onwin) o.onwin(); },
    solve() { ans.set(o.ans); }
  };
}
const RIB = n => ({ hi: 3, den: 2, step: 1, n });
const TWO3 = n => ({ hi: 4, den: 3, step: 2, n });
const W56 = [{ n: 6, k: 5 }, { n: 3, k: 1, cuts: 2 }];

/* ---------- cards ---------- */
const cards = [

/* 1 */ {
  prompt: 'A 3 m ribbon is cut into pieces ' + fr(1, 2) + ' m long. Before you count: the number of pieces will be…',
  sub: 'Cutting ribbon, pouring drinks and sharing pizza all ask how many pieces fit.',
  why: () => whyBox(fitPic(RIB(0)), 22, [
    'Each piece is only half a metre, so more than one piece comes out of every metre.',
    'There are 3 metres, so there are more than 3 pieces. Dividing does not always make a number smaller.'
  ]),
  then: {
    prompt: 'Now count. How many pieces ' + fr(1, 2) + ' m long are cut from the 3 m ribbon?',
    sub: 'The yellow strip is the ribbon. Each jump is one piece.',
    why: () => whyBox(fitPic(RIB(6)), 22, [
      '2 pieces fit in each metre, and there are 3 metres: ' + mx('3 × 2 = 6') + ' pieces.',
      dv(3, 1, 2) + ' = 6. The answer is bigger than 3, because the pieces are smaller than 1 m.'
    ]),
    build(stage, ctl, ctx) {
      stage.hidden = false; stage.replaceChildren();
      const fit = makeFit(stage, Object.assign(RIB(0), { tap: true }));
      return countCtl(ctl, ctx, {
        ans: 6, label: 'Pieces:',
        wrong(v, raw) {
          if (['1 1/2', '1.5', '3/2'].includes(raw)) return 'That is ' + tw(3, 1, 2, ',') + ' which is half of the ribbon’s length. The question asks how many half-metre pieces fit along the ribbon.';
          if (v === 3) return '3 is the number of metres. Each metre is cut into more than one piece: add jumps along the whole ribbon and count them.';
          if (v < 3) return 'Each piece is shorter than 1 m, so every metre gives more than one piece. Add jumps along the whole ribbon and count them.';
        },
        hint: 'Tap the line until no more jumps fit, then read the number on the last jump.',
        win: () => '6 pieces. Two fit in every metre, so ' + dv(3, 1, 2) + ' = 6: more than 3, as the pieces are smaller than 1 m.',
        onwin() { fit.full(); fit.lock(); fit.mark('good'); }
      });
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['more than 3', 'fewer than 3', 'exactly 3'], ctx);
    ch.wrap.classList.add('df-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'Cutting 3 m into pieces 2 m long would give fewer than 3 pieces. These pieces are only ' + fr(1, 2) + ' m long. How many of them come out of just one metre?';
        return 'There would be exactly 3 pieces if each piece was 1 m long. These pieces are shorter than that.';
      },
      win: () => 'More than 3. Each piece is shorter than 1 m, so every metre of ribbon gives more than one piece.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); },
      recap: () => 'Pieces ' + fr(1, 2) + ' m long cut from a 3 m ribbon: more than 3 pieces.'
    };
  }
},

/* 2 */ {
  prompt: 'How many quarters fit in 2 wholes? That is ' + dv(2, 1, 4, '.'),
  sub: 'Each strip is 1 whole, cut into quarters.',
  why: () => whyBox(wallPic([{ n: 4, k: 4, lab: '' }, { n: 4, k: 4, lab: '' }]), 22, [
    'Each whole holds 4 quarters, and there are 2 wholes: ' + mx('2 × 4 = 8') + ' quarters.',
    dv(2, 1, 4) + ' = 8. That is more than 2, because a quarter is smaller than 1.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 4, k: 4, lab: '' }, { n: 4, k: 4, lab: '' }]);
    return countCtl(ctl, ctx, {
      ans: 8, label: dv(2, 1, 4) + ' <span class="m">=</span>',
      wrong(v, raw) {
        if (raw === '1/2' || raw === '0.5' || raw === '.5') return 'That is ' + tw(2, 1, 4, ',') + ' a quarter of 2. Dividing asks a different question: how many quarters fit in the 2 wholes?';
        if (raw === '1/8') return 'That is a quarter cut into 2. This question is the other way round: how many quarters fit in 2 wholes?';
        if (v === 4) return '4 quarters fit in one whole strip. There are 2 whole strips.';
        if (v <= 2) return 'A quarter is smaller than 1, so more than one fits in each whole. Count the quarters in both strips.';
      },
      hint: 'Count the quarters in both strips.',
      win: () => '8. Four quarters fit in each whole, so ' + dv(2, 1, 4) + ' = ' + mx('2 × 4 = 8') + '.',
      onwin() { wall.mark('good'); }
    });
  }
},

/* 3 */ {
  prompt: 'Work out ' + dv(4, 2, 3, '.') + ' How many jumps of ' + fr(2, 3) + ' fit in 4?',
  sub: 'The line is marked in thirds. Each jump is 2 thirds long.',
  why: () => whyBox(fitPic(TWO3(6)), 22, [
    '4 wholes are ' + mx('4 × 3 = 12') + ' thirds. Each jump uses 2 of them.',
    mx('12 ÷ 2 = 6') + ' jumps, so ' + dv(4, 2, 3) + ' = 6.'
  ]),
  build(stage, ctl, ctx) {
    const fit = makeFit(stage, Object.assign(TWO3(0), { tap: true }));
    return countCtl(ctl, ctx, {
      ans: 6, label: dv(4, 2, 3) + ' <span class="m">=</span>',
      wrong(v, raw) {
        if (raw === '8/3' || raw === '2 2/3') return 'That is ' + tw(4, 2, 3, ',') + ' which is multiplying. Dividing asks how many jumps of ' + fr(2, 3) + ' fit in 4.';
        if (v === 12) return '12 is the number of thirds in 4. Each jump is 2 thirds long, so count the jumps, not the marks.';
        if (v <= 4) return 'Each jump is shorter than 1, so more than 4 of them fit in 4. Add jumps along the whole line and count them.';
      },
      hint: 'Tap the line until no more jumps fit, then read the number on the last jump.',
      win: () => '6. Six jumps of ' + fr(2, 3) + ' reach exactly 4, so ' + dv(4, 2, 3) + ' = 6.',
      onwin() { fit.full(); fit.lock(); fit.mark('good'); }
    });
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Dividing</b> asks “how many of these fit?” Pieces smaller than 1 fit more than once in each whole, so the answer is <b>bigger</b> than the number you started with.',
  sub: dv(3, 1, 2) + ' = 6, because 6 halves fit in 3.',
  show(stage) { stage.append(h(fitPic(RIB(6)))); }
},

/* 5 */ {
  prompt: 'How many eighths fit in ' + fr(3, 4, '?') + ' Work out ' + dd(3, 4, 1, 8, '.'),
  why: () => whyBox(wallPic([{ n: 4, k: 3, cuts: 2, lab: [6, 8] }, { n: 8, k: 1 }]), 25, [
    'Each quarter is 2 eighths, so ' + fr(3, 4) + ' = ' + fr(6, 8, '.'),
    '6 eighths ÷ 1 eighth = 6. Six of the small pieces fit.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 4, k: 3 }, { n: 8, k: 1 }]);
    return countCtl(ctl, ctx, {
      ans: 6, label: dd(3, 4, 1, 8) + ' <span class="m">=</span>',
      wrong(v, raw) {
        if (raw === '3/32') return 'That is ' + nw(fr(3, 4) + ' × ' + fr(1, 8, ',')) + ' which is multiplying. Dividing asks how many of the ' + fr(1, 8) + ' pieces fit in ' + fr(3, 4, '.');
        if (v === 3) return '3 counts the quarters. An eighth is smaller than a quarter, so more than one eighth fits in each quarter.';
        if (v === 4) return 'Line the eighth up under the quarters: how many eighths fit under one quarter? Then count along all 3 shaded quarters.';
        if (v === 8) return '8 eighths fit in the whole strip. Only ' + fr(3, 4) + ' of it is shaded.';
        if (v === 0 || v === 1) return 'One eighth is much smaller than ' + fr(3, 4, ',') + ' so it fits in more than once. Count how many eighths line up with the shaded quarters.';
      },
      hint: 'Count how many pieces the size of the shaded eighth line up with the 3 shaded quarters.',
      win: () => '6. ' + fr(3, 4) + ' is 6 eighths, so six pieces of ' + fr(1, 8) + ' fit: ' + dd(3, 4, 1, 8) + ' = 6.',
      onwin() { wall.setRows([{ n: 4, k: 3, cuts: 2, lab: [6, 8] }, { n: 8, k: 1 }]); wall.mark('good'); }
    });
  }
},

/* 6 */ {
  prompt: 'Work out ' + dd(1, 2, 1, 6, '.'),
  sub: 'How many sixths fit in one half?',
  why: () => whyBox(wallPic([{ n: 2, k: 1, cuts: 3, lab: [3, 6] }, { n: 6, k: 1 }]), 25, [
    'Each half is 3 sixths, so ' + fr(1, 2) + ' = ' + fr(3, 6, '.'),
    '3 sixths ÷ 1 sixth = 3. Three of the small pieces fit.'
  ]),
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, [{ n: 2, k: 1 }, { n: 6, k: 1 }]);
    return countCtl(ctl, ctx, {
      ans: 3, label: dd(1, 2, 1, 6) + ' <span class="m">=</span>',
      wrong(v, raw) {
        if (raw === '1/12') return 'That is ' + nw(fr(1, 2) + ' × ' + fr(1, 6, ',')) + ' which is multiplying. Dividing asks how many of the ' + fr(1, 6) + ' pieces fit in ' + fr(1, 2, '.');
        if (raw === '1/3') return 'That is ' + dd(1, 6, 1, 2, ',') + ' the other way round: the fraction of a half that one sixth covers. Here the half is being cut into sixths.';
        if (v === 6) return '6 sixths fit in the whole strip. Only half of it is shaded.';
        if (v === 0 || v === 1) return 'One sixth is smaller than a half, so it fits in more than once. Count how many sixths line up with the shaded half.';
      },
      hint: 'Count how many pieces the size of the shaded sixth line up with the shaded half.',
      win: () => '3. ' + fr(1, 2) + ' is 3 sixths, so three pieces of ' + fr(1, 6) + ' fit: ' + dd(1, 2, 1, 6) + ' = 3.',
      onwin() { wall.setRows([{ n: 2, k: 1, cuts: 3, lab: [3, 6] }, { n: 6, k: 1 }]); wall.mark('good'); }
    });
  }
},

/* 7 */ {
  prompt: 'This is the start of ' + dd(5, 6, 1, 3, '.') + ' How many whole thirds fit in ' + fr(5, 6, '?'),
  sub: 'The dashed lines show that each third is 2 sixths.',
  why: () => whyBox(wallPic(W56), 25, [
    'One third is 2 sixths. Two thirds use 4 of the 5 shaded sixths.',
    'A third lot of 2 sixths does not fit: only 1 sixth is left over.'
  ]),
  then: {
    prompt: 'One sixth is left over. What fraction of one third is that leftover sixth?',
    why: () => whyBox(wallPic(W56), 25, [
      'One third is 2 sixths, so 1 sixth is half of a third.',
      '2 whole thirds and half a third fit: ' + dd(5, 6, 1, 3) + ' = ' + nm(5, 2, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeFrac(ctl, 'Fraction of one third:', ctx);
      return {
        check() {
          return gradeFrac(bl, [1, 2], {
            any: true,
            own(a, b) {
              if (a === 1 && b === 6) return fr(1, 6) + ' is the leftover as a fraction of the whole strip. Compare it with one third instead: a third is 2 sixths.';
              if (a === 1 && b === 3) return 'A whole third is 2 sixths. The leftover is only 1 sixth, so it is just part of a third.';
              if (a === 2 && b === 1) return 'The leftover sixth is smaller than a third, so the fraction is less than 1. Compare the 1 leftover sixth with the 2 sixths in a third.';
            },
            hint: 'One third is 2 sixths. Compare the leftover sixth with those 2 sixths.'
          });
        },
        win() { const [a, b] = bl.vals(); return (b === 2 ? fr(1, 2, '.') : fr(a, b) + ' is right, and it is equal to ' + fr(1, 2, '.')) + ' So 2 whole thirds and half a third fit in ' + fr(5, 6, ':') + ' ' + dd(5, 6, 1, 3) + ' = ' + nm(5, 2, '.'); },
        won() { bl.mark('good'); bl.lock(); p1.wall.mark('good'); },
        solve() { bl.set([1, 2]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const wall = makeWall(stage, W56);
    return Object.assign(countCtl(ctl, ctx, {
      ans: 2, label: 'Whole thirds that fit:',
      wrong(v, raw) {
        if (v === 5) return '5 is the number of shaded sixths. A third is bigger than a sixth: each third uses up 2 of those sixths.';
        if (v === 3) return '3 thirds make 1 whole strip, and ' + fr(5, 6) + ' is less than 1 whole. Count only the thirds that fit completely.';
        if (v === 1) return 'One third uses 2 of the 5 shaded sixths. Is there room for another whole third?';
        if (raw === '5/18') return 'That is ' + nw(fr(5, 6) + ' × ' + fr(1, 3, ',')) + ' which is multiplying. Count how many pieces the size of the shaded third fit in ' + fr(5, 6, '.');
      },
      hint: 'Each third is 2 sixths. Count how many lots of 2 sixths fit completely in the 5 shaded sixths.',
      win: () => '2 whole thirds fit. They use 4 of the 5 sixths, so 1 sixth is left over.'
    }), { wall, recap: () => '2 whole thirds fit in ' + fr(5, 6, ',') + ' with 1 sixth left over.' });
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Write both fractions in <b>same-size parts</b>, then divide the counts.',
  sub: dd(5, 6, 1, 3) + ' is 5 sixths ÷ 2 sixths = ' + fr(5, 2) + ' = ' + nm(5, 2, '.'),
  show(stage) { stage.append(h('<div class="df-wallbox">' + wallPic([{ n: 6, k: 5 }, { n: 6, k: 2, groups: 2 }]) + '</div>')); }
},

/* 9 */ {
  prompt: tw(6, 1, 2) + ' = 3. So what is ' + dv(3, 1, 2, '?'),
  sub: 'Division undoes multiplication.',
  why: () => whyBox(fitPic(RIB(6)), 22, [
    '6 halves make 3: that is ' + tw(6, 1, 2) + ' = 3.',
    'Read the same picture the other way: 6 halves fit in 3, so ' + dv(3, 1, 2) + ' = 6.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    return countCtl(ctl, ctx, {
      ans: 6, label: dv(3, 1, 2) + ' <span class="m">=</span>',
      wrong(v, raw) {
        if (['1 1/2', '1.5', '3/2'].includes(raw)) return 'Half of 3 is ' + tw(3, 1, 2, ',') + ' which is multiplying. ' + dv(3, 1, 2) + ' asks which number times ' + fr(1, 2) + ' makes 3. The first fact tells you.';
        if (v === 3) return nw('3 ÷ 1') + ' is 3. Halves are smaller than 1, so more than 3 of them fit in 3.';
      },
      hint: dv(3, 1, 2) + ' asks which number times ' + fr(1, 2) + ' makes 3. Look at the multiplication fact in the question.',
      win: () => '6. ' + tw(6, 1, 2) + ' = 3, so ' + dv(3, 1, 2) + ' = 6. A division can always be checked with a multiplication.'
    });
  }
},

/* 10 */ {
  prompt: dv(3, 1, 2) + ' has the same answer as 3 × what number?',
  why: () => whyBox(fitPic(RIB(6)), 22, [
    'Each whole holds 2 halves, so 3 wholes hold ' + mx('3 × 2 = 6') + ' halves.',
    'Dividing by ' + fr(1, 2) + ' gives the same answer as multiplying by 2.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    return countCtl(ctl, ctx, {
      ans: 2, label: dv(3, 1, 2) + ' <span class="m">= 3 ×</span>',
      wrong(v, raw) {
        if (raw === '1/2' || raw === '0.5' || raw === '.5') return tw(3, 1, 2) + ' is only ' + nm(3, 2, ',') + ' but ' + dv(3, 1, 2) + ' is 6. Dividing by ' + fr(1, 2) + ' and multiplying by ' + fr(1, 2) + ' are different. How many halves does each whole hold?';
        if (v === 6) return '6 is the answer to ' + dv(3, 1, 2, '.') + ' The question asks what 3 is multiplied by to make that 6.';
        if (v === 3) return mx('3 × 3') + ' is 9, but ' + dv(3, 1, 2) + ' is 6. How many halves does each whole hold?';
      },
      hint: dv(3, 1, 2) + ' is 6. What is 3 multiplied by to make 6? It is the number of halves in each whole.',
      win: () => '2. Each whole holds 2 halves, so ' + dv(3, 1, 2) + ' = ' + mx('3 × 2') + ' = 6.'
    });
  }
},

/* 11 */ {
  prompt: 'Work out ' + dv(4, 2, 3) + ' again, this time without the line. First: how many thirds are there in 4?',
  why: () => whyBox(fitPic({ hi: 4, den: 3, step: 1, n: 0 }), 22, [
    'Each whole is 3 thirds.',
    '4 wholes are ' + mx('4 × 3 = 12') + ' thirds.'
  ]),
  then: {
    prompt: 'Each jump of ' + fr(2, 3) + ' uses 2 of the 12 thirds. How many jumps fit?',
    why: () => whyBox(fitPic(TWO3(6)), 22, [
      mx('12 ÷ 2 = 6') + ' jumps. Multiply by 3 to count the thirds, then divide by 2 because each jump takes 2 of them.',
      'Multiplying by 3 and dividing by 2 is multiplying by ' + fr(3, 2, ':') + ' ' + dv(4, 2, 3) + ' = ' + tw(4, 3, 2) + ' = 6.'
    ]),
    build(stage, ctl, ctx) {
      return countCtl(ctl, ctx, {
        ans: 6, label: 'Jumps of ' + fr(2, 3) + ' in 4:',
        wrong(v) {
          if (v === 24) return '24 is 12 × 2. Each jump uses up 2 thirds, so there are fewer jumps than thirds.';
          if (v === 12) return '12 is the number of thirds. Each jump takes 2 of them, so there are fewer jumps than thirds.';
          if (v === 10) return '10 is 12 − 2. Taking away removes one jump. To find how many jumps fit, share the 12 thirds into groups of 2.';
        },
        hint: 'Share the 12 thirds into groups of 2. Each group is one jump.',
        win: () => '6. ' + mx('4 × 3 = 12') + ' thirds, then ' + mx('12 ÷ 2 = 6') + ' jumps. In one line: ' + dv(4, 2, 3) + ' = ' + tw(4, 3, 2) + ' = 6.'
      });
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    return Object.assign(countCtl(ctl, ctx, {
      ans: 12, label: 'Thirds in 4:',
      wrong(v, raw) {
        if (raw === '4/3' || raw === '1 1/3') return 'That is 4 thirds: a third of 4. The question asks how many thirds it takes to make 4 wholes.';
        if (v === 3) return '3 thirds make 1 whole. There are 4 wholes.';
        if (v === 7) return '7 is 4 + 3. Each of the 4 wholes is cut into 3 thirds.';
        if (v === 6) return 'Count single thirds here, not jumps of ' + fr(2, 3, '.') + ' Each whole holds 3 thirds.';
        if (v === 4) return 'There are 4 wholes, and each whole holds more than one third.';
      },
      hint: 'Each whole is 3 thirds. Count the thirds in 4 wholes.',
      win: () => '12. Each whole is 3 thirds, so 4 wholes are ' + mx('4 × 3 = 12') + ' thirds.'
    }), { recap: () => '4 is ' + mx('4 × 3 = 12') + ' thirds.' });
  }
},

/* 12 */ {
  prompt: 'Work out ' + dd(2, 5, 3, 4, '.'),
  sub: dv(4, 2, 3) + ' turned out to be ' + tw(4, 3, 2, '.') + ' Use the same idea here.',
  why: () => whyBox(wallPic([{ n: 5, k: 2, cuts: 4, lab: [8, 20] }, { n: 4, k: 3, cuts: 5, lab: [15, 20] }]), 25, [
    'In twentieths, ' + fr(2, 5) + ' = ' + fr(8, 20) + ' and ' + fr(3, 4) + ' = ' + fr(15, 20, '.') + ' 8 twentieths ÷ 15 twentieths = ' + fr(8, 15, '.'),
    'The quick way gives the same: ' + dd(2, 5, 3, 4) + ' = ' + nw(fr(2, 5) + ' × ' + fr(4, 3)) + ' = ' + fr(8, 15, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeFrac(ctl, dd(2, 5, 3, 4) + ' <span class="m">=</span>', ctx);
    return {
      check() {
        return gradeFrac(bl, [8, 15], {
          any: true,
          own(a, b) {
            if (a * 10 === b * 3) return 'That is ' + nw(fr(2, 5) + ' × ' + fr(3, 4, ',')) + ' multiplied with nothing turned over. ' + fr(3, 4) + ' is less than 1, so dividing by it has to give more than the ' + fr(2, 5) + ' you started with.';
            if (a * 8 === b * 15) return 'The wrong fraction was turned upside down. That answer is more than 1, but ' + fr(2, 5) + ' is smaller than ' + fr(3, 4, ',') + ' so not even one whole ' + fr(3, 4) + ' fits in it. Turn over the fraction you are dividing by.';
            if (a === 5 && b === 9) return 'That adds the numerators and adds the denominators. Turn the fraction you are dividing by upside down, then multiply.';
            if (b === 15 && a !== 8) return 'The denominator works: ' + mx('5 × 3 = 15') + '. For the numerator, multiply 2 by the number that is on top once ' + fr(3, 4) + ' is turned upside down.';
            if (a === 8 && b !== 15) return 'The numerator works: ' + mx('2 × 4 = 8') + '. For the denominator, multiply 5 by the number that is underneath once ' + fr(3, 4) + ' is turned upside down.';
          },
          hint: 'Turn the fraction you are dividing by upside down, then multiply: numerators for the top, denominators for the bottom.'
        });
      },
      win() {
        const [a, b] = bl.vals();
        return (b === 15 ? fr(8, 15, '.') : fr(a, b) + ' is right, and it is equal to ' + fr(8, 15, '.')) + ' ' + dd(2, 5, 3, 4) + ' = ' + nw(fr(2, 5) + ' × ' + fr(4, 3)) + ' = ' + fr(8, 15, '.') + ' More than ' + fr(2, 5, ',') + ' because ' + fr(3, 4) + ' is less than 1.';
      },
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([8, 15]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Dividing by a fraction is the same as multiplying by its <b>reciprocal</b>: the fraction turned upside down.',
  sub: '÷ ' + fr(2, 3) + ' is × ' + fr(3, 2, '.') + ' So ' + dv(4, 2, 3) + ' = ' + tw(4, 3, 2) + ' = 6.',
  show(stage) { stage.append(h(fitPic(TWO3(6)))); }
},

/* 14 */ {
  prompt: 'Without working them out exactly, sort each one: is it less than 8 or more than 8?',
  sub: 'Dividing by a fraction multiplies by its reciprocal. Or ask how many fit.',
  why: () => whyBox(fitPic({ hi: 2, den: 2, step: 1, n: 4 }), 20, [
    'Halves fit twice in each whole, as on this line. Pieces smaller than 1 always fit more than once in each whole: ' + dv(8, 1, 2) + ' = 16 and ' + dv(8, 4, 5) + ' = 10.',
    mx('8 ÷ 2 = 4') + ' and ' + tw(8, 1, 2) + ' = 4. Halving is dividing by 2, or multiplying by ' + fr(1, 2, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const pk = makePick(ctl, [
      { lab: nw('8 ÷ 2'), ans: 0, why: [null, mx('8 ÷ 2') + ' asks how many 2s fit in 8. Is a 2 bigger or smaller than 1? What does that do to how many fit?'] },
      { lab: dv(8, 1, 2), ans: 1, why: [dv(8, 1, 2) + ' is not halving. It asks how many halves fit in 8, and more than one half fits in every whole.', null] },
      { lab: tw(8, 1, 2), ans: 0, why: [null, tw(8, 1, 2) + ' means half of 8. Is half of 8 more than 8?'] },
      { lab: dv(8, 4, 5), ans: 1, why: [fr(4, 5) + ' is a little less than 1. Do pieces that size fit into 8 more than 8 times, or fewer?', null] }
    ], ['less than 8', 'more than 8'], ctx);
    return {
      check: () => pk.judge(),
      win: () => mx('8 ÷ 2') + ' and ' + tw(8, 1, 2) + ' are both 4. ' + dv(8, 1, 2) + ' is 16 and ' + dv(8, 4, 5) + ' is 10. Dividing by a number less than 1 gives more than you started with.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 15 */ {
  prompt: 'Leo says ' + dv(6, 3, 4) + ' = 8. Which multiplication checks his answer?',
  why: () => whyBox(fitPic({ hi: 6, den: 4, step: 3, n: 8 }), 22, [
    '8 jumps of ' + fr(3, 4) + ' reach exactly 6: ' + tw(8, 3, 4) + ' = ' + fr(24, 4) + ' = 6.',
    'A division is checked by multiplying the answer by the number you divided by.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [tw(8, 3, 4) + ' = 6', tw(6, 3, 4) + ' = 8', tw(8, 4, 3) + ' = 6', nw('6 × 8 = 48')], ctx);
    ch.wrap.classList.add('df-four');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'That statement is not true: ' + tw(6, 3, 4) + ' is only part of 6, so it cannot be 8. The check multiplies the answer by the number you divided by.';
        if (s === 2) return 'That statement is not true: ' + fr(4, 3) + ' is more than 1, so ' + tw(8, 4, 3) + ' is more than 8. The check uses the number you divided by, not its reciprocal.';
        return mx('6 × 8 = 48') + ' is true, but it does not use ' + fr(3, 4) + ' at all. The check multiplies the answer by the number you divided by.';
      },
      win: () => tw(8, 3, 4) + ' = 6. Eight lots of ' + fr(3, 4) + ' make 6, so 8 of them fit in 6 and Leo is right.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 16 */ {
  prompt: 'A jug holds ' + nm(5, 2) + ' litres. A glass holds ' + fr(1, 4) + ' litre. How many glasses can be filled?',
  sub: 'The jug’s amount is a mixed numeral. It helps to think of it in quarters.',
  why: () => whyBox(fitPic({ hi: 3, den: 4, step: 1, amt: 10, n: 10 }), 22, [
    nm(5, 2) + ' litres is ' + mx('2 × 4 + 2 = 10') + ' quarters of a litre. Each glass takes 1 quarter.',
    nw(nm(5, 2) + ' ÷ ' + fr(1, 4)) + ' = ' + tw(fr(5, 2), 4, 1) + ' = 10 glasses.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    return countCtl(ctl, ctx, {
      ans: 10, label: 'Glasses:',
      wrong(v, raw) {
        if (raw === '5/8') return 'That is ' + nw(nm(5, 2) + ' × ' + fr(1, 4, ',')) + ' which is multiplying. The question asks how many quarter-litre glasses fit in the jug, so divide.';
        if (v === 8) return '8 glasses come from the 2 whole litres. The half litre fills some glasses too.';
        if (v === 2 || v === 1) return 'A glass holds only a quarter of a litre, so each litre fills more than one glass. How many quarters are there in 1 litre?';
        if (v === 9) return 'Check the half litre: how many quarter-litre glasses does half a litre fill?';
        if (v === 6) return '6 is 4 + 2. There are 2 whole litres with 4 glasses in each, and then the half litre.';
      },
      hint: 'Count quarters of a litre: how many in each whole litre, and how many in the half litre?',
      win: () => '10 glasses. ' + nm(5, 2) + ' litres is 10 quarters: ' + nw(nm(5, 2) + ' ÷ ' + fr(1, 4)) + ' = 10.'
    });
  }
},

/* 17 */ {
  prompt: 'What is ' + dv(10, 1, 2, '?') + ' Agree or disagree with each student.',
  why: () => whyBox(fitPic({ hi: 10, den: 2, step: 1, n: 20, nonum: true }), 22, [
    '2 halves fit in each whole, so ' + mx('10 × 2 = 20') + ' halves fit in 10.',
    'Check with a multiplication: ' + tw(20, 1, 2) + ' = 10. Halving would be ' + mx('10 ÷ 2') + ', which is a different question.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“5. Dividing by a half is halving.”', agree: false,
        hint: 'Halving is dividing by 2. Dividing by ' + fr(1, 2) + ' asks how many halves fit in 10. Is that fewer than 10?', why: 'Halving is ' + mx('10 ÷ 2') + '. Dividing by ' + fr(1, 2) + ' asks how many halves fit, which is more than 10.' },
      { who: who[1], say: '“20. Twenty halves fit in 10.”', agree: true,
        hint: 'How many halves fit in 1 whole? Then think about 10 wholes.', why: '2 halves fit in each whole, so 20 fit in 10.' },
      { who: who[2], say: '“20, because ' + tw(20, 1, 2) + ' = 10.”', agree: true,
        hint: 'Division undoes multiplication. Is Cam’s multiplication true, and does it use the answer and the number divided by?', why: 'The answer times the number you divided by gives the number you started with.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are right: ' + dv(10, 1, 2) + ' = 20. Ben counts how many fit, and Cam checks with a multiplication.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'How many fit?'], [4, 'A fraction divided by a fraction'], [8, 'The link with multiplying'], [13, 'Does the answer make sense?']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Dividing by a fraction asks how many of that fraction fit.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('3 ÷ ' + fr(1, 2) + ' = 6') + '<span>Dividing asks how many fit: 6 halves fit in 3.</span></li>' +
    '<li>' + art('8 ÷ ' + fr(1, 2) + ' = 16') + '<span>Dividing by a number less than 1 gives more than you started with.</span></li>' +
    '<li>' + art('8 × ' + fr(3, 4) + ' = 6') + '<span>Division undoes multiplication, so check with a multiplication: ' + dv(6, 3, 4) + ' = 8.</span></li>' +
    '<li>' + art('÷ ' + fr(2, 3) + ' is × ' + fr(3, 2)) + '<span>Dividing by a fraction is multiplying by its reciprocal: ' + dv(4, 2, 3) + ' = ' + tw(4, 3, 2) + ' = 6.</span></li></ul>'));
}
