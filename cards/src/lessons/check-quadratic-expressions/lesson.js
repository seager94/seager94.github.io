/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "(x + 3)(x + 2) = x^2 + 5x + 6" -> maths markup. Every lower-case letter becomes a variable, so pass maths only, never words.
// ^2 becomes a raised 2.
function mx(s) {
  return '<span class="m">' + String(s).replace(/[a-z]/g, t => '<i class="v">' + t + '</i>').replace(/\^(\d)/g, '<sup>$1</sup>') + '</span>';
}
// A long equation in two pieces, so it can wrap at the equals sign on a phone.
const eq = (l, r) => mx(l) + ' ' + mx('= ' + r);
// Signed numbers with a proper minus sign.
const fmt = n => n < 0 ? '−' + (-n) : String(n);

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
    sel,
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

/* ---------- area model (the two-by-two model from the unit's lessons) ---------- */
// A still rectangle in four parts: each part has a y and a height (ht), and the side lengths are listed in spec.rows.
// Blue parts have a side of length x, yellow parts are known numbers.
// spec: { a, total, parts: [{ x, len, y, ht, kind, area, cls }], top: [{ x, len, lab }], rows: [{ y, len, lab }], grid }
function makeArea(host, o) {
  const node = h('<div class="am" style="--ml:' + o.maxLen + ';--ma:' + o.maxA + ';--ah:' + (o.h || 6.5) + 'rem">' +
    '<div class="am-top"></div><div class="am-side"></div><div class="am-rect"><div class="am-parts" role="img"></div></div><div class="am-bot"></div></div>');
  const top = $('.am-top', node), side = $('.am-side', node), rect = $('.am-rect', node), partsEl = $('.am-parts', node);
  host.append(node);
  const U = n => 'calc(var(--u) * ' + n + ')';
  const pos = (x, len) => 'left:' + U(x) + ';width:' + U(len);
  const plain = s => String(s == null ? '' : s).replace(/<sup>2<\/sup>/g, ' squared').replace(/<[^>]*>/g, '');
  return {
    draw(s) {
      rect.style.width = U(s.total);
      rect.style.height = U(s.a);
      partsEl.innerHTML = s.parts.map(p =>
        '<div class="am-part ' + p.kind + (p.kind === 'var' && s.grid === false ? ' plain' : '') +
        ' eb-2d' + (p.x > 0 ? ' eb-l' : '') + (p.y > 0 ? ' eb-t' : '') + (p.cls ? ' ' + p.cls : '') +
        '" style="' + pos(p.x, p.len) + ';top:' + U(p.y) + ';bottom:auto;height:' + U(p.ht) + '">' +
        '<span class="am-lab">' + (p.area == null ? '' : p.area) + '</span></div>').join('');
      top.innerHTML = s.top.map(t => '<span class="am-len" style="' + pos(t.x, t.len) + '">' + t.lab + '</span>').join('');
      side.innerHTML = s.rows.map(r => '<span class="am-len" style="top:' + U(r.y) + ';height:' + U(r.len) + '">' + r.lab + '</span>').join('');
      partsEl.setAttribute('aria-label', 'Rectangle, ' + s.rows.map(r => plain(r.lab)).join(' and ') + ' down the side, ' +
        s.top.map(t => plain(t.lab)).join(' and ') + ' along the top. Parts inside: ' + s.parts.map(p => plain(p.area) || 'not shown').join(', ') + '.');
    }
  };
}

// The two-by-two model. cols and rows: [{ len, kind, lab }] across the top and down the side.
// areas: [[top-left, top-right], [bottom-left, bottom-right]], each a label or { area, cls }.
// A part is yellow only when both of its sides are known numbers. extra.plain: no unit squares (a grid not drawn to scale).
function quad(cols, rows, areas, extra) {
  extra = extra || {};
  let x = 0, y = 0;
  const cs = cols.map(c => { const q = Object.assign({ x: x }, c); x += c.len; return q; });
  const rs = rows.map(r => { const q = Object.assign({ y: y }, r); y += r.len; return q; });
  const parts = [];
  rs.forEach((r, i) => cs.forEach((c, j) => {
    const a = areas[i][j], o = a && typeof a === 'object' ? a : { area: a };
    const kind = c.kind === 'var' || r.kind === 'var' ? 'var' : 'num';
    parts.push({ x: c.x, len: c.len, y: r.y, ht: r.len, kind: kind, area: o.area,
      cls: [o.cls, extra.plain && kind === 'num' ? 'eb-plain' : ''].filter(Boolean).join(' ') });
  }));
  return { a: y, aLab: '', total: x, parts: parts, grid: false,
    top: cs.map(c => ({ x: c.x, len: c.len, lab: c.lab })), rows: rs.map(r => ({ y: r.y, len: r.len, lab: r.lab })) };
}
// (x + a) long and (x + b) tall, drawn to scale with x drawn X units long. The blue parts carry no unit squares, so x can't be counted.
function model(a, b, areas, X) {
  X = X || 5;
  return quad([{ len: X, kind: 'var', lab: mx('x') }, { len: a, kind: 'num', lab: String(a) }],
              [{ len: X, kind: 'var', lab: mx('x') }, { len: b, kind: 'num', lab: String(b) }], areas);
}
const modelOpt = (a, b, hh, X) => ({ maxLen: (X || 5) + a, maxA: (X || 5) + b, h: hh });
// The same four parts as a multiplication grid, not to scale, for negative terms. a and b: a signed number, or a ready label.
const sg = n => typeof n === 'number' ? (n < 0 ? '−' + (-n) : '+' + n) : n;
function grid(a, b, areas) {
  return quad([{ len: 5, kind: 'var', lab: mx('x') }, { len: 3, kind: 'num', lab: sg(a) }],
              [{ len: 5, kind: 'var', lab: mx('x') }, { len: 3, kind: 'num', lab: sg(b) }], areas, { plain: true });
}
// A multiplication grid of known numbers only, such as (40 + 1)(40 − 1). big: the round number; a across the top, b down the side.
function numGrid(big, a, b, areas) {
  return quad([{ len: 5, kind: 'num', lab: String(big) }, { len: 3, kind: 'num', lab: sg(a) }],
              [{ len: 5, kind: 'num', lab: String(big) }, { len: 3, kind: 'num', lab: sg(b) }], areas, { plain: true });
}
const GRID = hh => ({ maxLen: 8, maxA: 8, h: hh });
const SM = area => ({ area: area, cls: 'eb-s' });
const HL = area => ({ area: area, cls: 'eb-hl' });
const Q4 = [['?', '?'], ['?', '?']];
const Q3 = [[mx('x^2'), '?'], ['?', '?']];
// The grid for (x + a)(x + b) with all four parts filled in.
const gridOf = (a, b) => grid(a, b, [[mx('x^2'), mx(fmt(a) + 'x')], [mx(fmt(b) + 'x'), fmt(a * b)]]);

// Answer boxes inside an expression: mx('= x^2 + {}x + {}'). Each box takes a whole number, negatives allowed.
function makeBlanks(host, html, ctx, onInput) {
  const row = h('<div class="answer blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); if (onInput) onInput(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-').replace(/^\+/, ''); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); if (onInput) onInput(); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

const BOXES = 'Type a whole number in each box.';
const NEGBOX = ' Use a minus sign for a negative.';
const DIGITS = 'Type a whole number, using digits only, with no spaces.';

/* ---------- expanding (x + a)(x + b) ---------- */
// Feedback for a wrong x^2 + [c]x + [k]. a and b carry their signs. None of these messages gives the answer away.
function fbExp(a, b, c, k) {
  const s = a + b, p = a * b, X = mx('x');
  const two = mx(fmt(a) + 'x') + ' and ' + mx(fmt(b) + 'x'), prod = fmt(a) + ' × ' + fmt(b);
  if (c === 0) return 'That has no ' + X + ' term. Multiplying only the first terms and the last terms misses two of the four products: ' + mx(fmt(a) + ' × x') + ' and ' + mx('x × ' + fmt(b)) + '.';
  if (c === p && k === s) return 'Other way round. The two ' + X + ' products are added to make the middle term. The two numbers are multiplied to make the last term.';
  if (c === s && k === -p) return 'The ' + mx(fmt(s) + 'x') + ' is right. Check the sign of the last number: it is ' + prod + '.';
  if (c === s) return 'The ' + mx(fmt(s) + 'x') + ' is right. The last number is the product ' + prod + ', not a sum.';
  if (c === -s) return 'Check the sign of the middle term. The two ' + X + ' products are ' + two + '. ' +
    (p < 0 ? 'Are there more negative ones or more positive ones?' : a < 0 ? 'Both are negative.' : 'Both are positive.');
  if (p < 0 && Math.abs(c) === Math.abs(a) + Math.abs(b)) return 'The two ' + X + ' products are ' + two + '. They have different signs, so one cancels part of the other.';
  if (Math.abs(c) === Math.abs(p)) return 'The middle term comes from adding ' + two + ', not from multiplying ' + Math.abs(a) + ' and ' + Math.abs(b) + '.';
  if (c === a || c === b) return 'That is one of the ' + X + ' products. There are two, ' + two + ': add them.';
  if (k === p) return 'The ' + fmt(p) + ' at the end is right. For the middle, add ' + two + ', keeping their signs.';
  return 'Find all four products: ' + mx('x × x') + ', ' + mx(fmt(a) + ' × x') + ', ' + mx('x × ' + fmt(b)) + ' and ' + prod + '. Then join the two like terms.';
}
// A card that asks for expr = x^2 + []x + []. o: { expr, a, b, pic(shown) -> spec, opt, neg, pre(c, k), win }
function expBuild(o) {
  return function (stage, ctl, ctx) {
    const am = makeArea(stage, o.opt);
    const draw = shown => am.draw(o.pic(shown));
    draw(false);
    const bl = makeBlanks(ctl, mx(o.expr) + ' ' + mx('= x^2 + {}x + {}'), ctx);
    return {
      check() {
        const [c, k] = bl.vals();
        if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return BOXES + (o.neg ? NEGBOX : ''); }
        if (c === o.a + o.b && k === o.a * o.b) return true;
        bl.mark('bad');
        return (o.pre && o.pre(c, k)) || fbExp(o.a, o.b, c, k);
      },
      win: o.win,
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([o.a + o.b, o.a * o.b]); }
    };
  };
}

/* ---------- factorising x^2 + Bx + C ---------- */
// The two factors may be typed in either order.
const pairOK = (p, q, a, b) => (p === a && q === b) || (p === b && q === a);
// Feedback for a wrong pair p, q. The pair should multiply to C and add to B. None of these messages gives the pair away.
function fbPair(B, C, p, q) {
  const s = p + q, m = p * q, X = mx('x');
  if (s === C && m === B) return 'Other way round. Your numbers add to ' + fmt(C) + ' and multiply to ' + fmt(B) + '. The pair must <b>multiply</b> to the last term and <b>add</b> to the number in front of ' + X + '.';
  if ((p === B && q === C) || (p === C && q === B)) return 'Those are the two numbers from the expression. The brackets need a new pair: one that multiplies to ' + fmt(C) + ' and adds to ' + fmt(B) + '.';
  if (m === C && s === -B && B !== 0) return 'Your numbers multiply to ' + fmt(C) + ', which is right. But they add to ' + fmt(s) + ', and you need ' + fmt(B) + '. ' +
    (C < 0 ? 'Check which number carries the minus sign.' : 'Think about which other signs give a positive product.');
  if (m === -C && C !== 0) return 'Your numbers multiply to ' + fmt(m) + ', but the last term is ' + fmt(C) + '. ' +
    (C < 0 ? 'A negative product needs one positive number and one negative number.' : 'A positive product needs two numbers with the same sign.');
  if (m === C) return 'Your numbers multiply to ' + fmt(C) + ', which is right. But they add to ' + fmt(s) + ', and you need ' + fmt(B) + '. Try another pair that multiplies to ' + fmt(C) + '.';
  if (s === B) return 'Your numbers add to ' + fmt(B) + ', which is right. But they multiply to ' + fmt(m) + ', and you need ' + fmt(C) + '. Start from the pairs that multiply to ' + fmt(C) + '.';
  if (s === C) return 'Your numbers add to ' + fmt(C) + '. That is the last term, so the pair has to <b>multiply</b> to it. The pair adds to the number in front of ' + X + '.';
  if (m === B && B !== 0) return 'Your numbers multiply to ' + fmt(B) + '. That is the number in front of ' + X + ', so the pair has to <b>add</b> to it. The pair multiplies to the last term.';
  return 'List the pairs of whole numbers that multiply to ' + fmt(C) + '. Then pick the pair that adds to ' + fmt(B) + '.';
}
// A card that asks for expr = (x + [])(x + []). o: { expr, B, C, a, b, win, neg, show: 'grid', live }
// With show: 'grid', the four parts made by the student's two numbers appear in the grid as they type.
function facBuild(o) {
  return function (stage, ctl, ctx) {
    let am = null;
    if (o.show === 'grid') {
      am = makeArea(stage, GRID(8));
      if (o.live) stage.append(h('<div class="live">' + o.live + '</div>'));
    } else stage.hidden = true;
    const bl = makeBlanks(ctl, mx(o.expr) + ' ' + mx('= (x + {})(x + {})'), ctx, () => draw());
    function draw() {
      if (!am) return;
      const [p, q] = bl.vals(), T = n => isNaN(n) ? '?' : mx(fmt(n) + 'x');
      am.draw(grid(isNaN(p) ? '?' : p, isNaN(q) ? '?' : q, [[mx('x^2'), T(p)], [T(q), isNaN(p) || isNaN(q) ? '?' : fmt(p * q)]]));
    }
    draw();
    return {
      check() {
        const [p, q] = bl.vals();
        if (isNaN(p) || isNaN(q)) { bl.mark('bad'); return BOXES + (o.neg ? NEGBOX : ''); }
        if (pairOK(p, q, o.a, o.b)) return true;
        bl.mark('bad');
        return fbPair(o.B, o.C, p, q);
      },
      win: o.win,
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([o.a, o.b]); }
    };
  };
}

// Why? panels: the card's diagram, small and still, beside one or two lines of working.
// o: { maxLen, maxA, h } as for makeArea (h in rem). Returns HTML.
function stillArea(o, spec) {
  const d = document.createElement('div');
  makeArea(d, o).draw(spec);
  const w = Math.min(20, 4.6 + o.maxLen * o.h / o.maxA);
  return '<div class="wy-am" style="width:' + w.toFixed(2) + 'rem">' + d.innerHTML + '</div>';
}
function whyBox(pic, lines) {
  return '<div class="wy"><div class="wy-pic">' + pic + '</div><div class="wy-txt">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
}

const EB = 'expanding-binomials', SP = 'special-products', FQ = 'factorising-quadratics';

// Diagrams drawn on a card and again in its Why? panel.
const DECK = [[mx('x^2'), mx('7x')], [mx('3x'), '21']];
const SQ8 = hl => [[hl ? HL(mx('x^2')) : mx('x^2'), mx('8x')], [mx('8x'), hl ? HL('64') : '64']];
const sq8 = areas => model(8, 8, areas, 6);
const N41 = [['1600', '+40'], ['−40', '−1']];

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  bridge: true,
  prompt: 'Level Check: Expanding and factorising',
  sub: 'There are 9 questions, mixed from Expanding binomials, Special products and Factorising quadratics. After two tries, the check shows the answer and moves on.'
},

/* 2: four parts, not two (target: (x + 7)(x + 3) = x^2 + 21) */ {
  from: EB,
  prompt: 'Expand ' + mx('(x + 7)(x + 3)') + '.',
  sub: 'The rectangle is ' + mx('(x + 7)') + ' long and ' + mx('(x + 3)') + ' tall.',
  why: () => whyBox(stillArea(modelOpt(7, 3, 6.5), model(7, 3, DECK)), [
    'Four products: ' + mx('x × x = x^2') + ', ' + mx('7 × x = 7x') + ', ' + mx('x × 3 = 3x') + ' and ' + mx('7 × 3 = 21') + '.',
    mx('7x + 3x = 10x') + ', so the area is ' + mx('x^2 + 10x + 21') + '. Check with ' + mx('x = 10') + ': ' + mx('17 × 13 = 221') + ' and ' + mx('100 + 100 + 21 = 221') + '.'
  ]),
  build: expBuild({
    expr: '(x + 7)(x + 3)', a: 7, b: 3, opt: modelOpt(7, 3, 8.5), pic: shown => model(7, 3, shown ? DECK : Q4),
    win: () => eq('(x + 7)(x + 3)', 'x^2 + 10x + 21') + '. The strips ' + mx('7x') + ' and ' + mx('3x') + ' join to make ' + mx('10x') + ', and the corner is 7 × 3 = 21.'
  })
},

/* 3: squaring a bracket is not squaring each term (target: (x + 8)^2 = x^2 + 64) */ {
  from: SP,
  prompt: 'Which of these is ' + mx('(x + 8)^2') + ' expanded?',
  sub: 'The square has sides of length ' + mx('x + 8') + '.',
  why: () => whyBox(stillArea(modelOpt(8, 8, 7, 6), sq8(SQ8(true))), [
    'Squaring each term finds the blue square and the corner (outlined). The two strips, each ' + mx('8 × x = 8x') + ', are part of the square too.',
    mx('8x + 8x = 16x') + '. Check with ' + mx('x = 2') + ': ' + mx('10 × 10 = 100') + ' and ' + mx('4 + 32 + 64 = 100') + ', but ' + mx('4 + 64') + ' is only 68.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, modelOpt(8, 8, 8.5, 6));
    am.draw(sq8(Q4));
    const ch = makeChoices(ctl, [mx('x^2 + 64'), mx('x^2 + 8x + 64'), mx('x^2 + 16x + 16'), mx('x^2 + 16x + 64')], ctx);
    $('.choices', ctl).classList.add('four');
    const why = [
      'That squares the ' + mx('x') + ' and squares the 8, which finds two of the four parts. Look at the two strips, down the right side and along the bottom.',
      'That counts one strip. There are two, one down the right side and one along the bottom.',
      'The middle term is right. The corner is 8 long and 8 tall, so multiply 8 by 8. Adding them gives 16.',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 3) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => eq('(x + 8)^2', 'x^2 + 16x + 64') + ', not ' + mx('x^2 + 64') + '. Two strips of ' + mx('8x') + ' make ' + mx('16x') + ', and the corner is 8 × 8 = 64.',
      won() { ch.mark(3, 'good'); ch.lock(); am.draw(sq8(SQ8(false))); },
      solve() { ch.set([3]); }
    };
  }
},

/* 4: multiply to the last term, add to the middle (target: the two jobs swapped) */ {
  from: FQ,
  prompt: 'Factorise ' + mx('x^2 + 11x + 18') + '.',
  sub: 'The grid shows the four parts your brackets make. It is not drawn to scale.',
  why: () => whyBox(stillArea(GRID(7), gridOf(2, 9)), [
    'The corner is the product of the pair. Pairs that multiply to 18: 1 and 18, 2 and 9, 3 and 6.',
    'Their sums are 19, 11 and 9. Only 2 and 9 add to 11, so the strips are ' + mx('2x + 9x = 11x') + '.'
  ]),
  build: facBuild({ expr: 'x^2 + 11x + 18', B: 11, C: 18, a: 2, b: 9, show: 'grid',
    live: 'The strips must add to ' + mx('11x') + '. The corner must be 18.',
    win: () => eq('x^2 + 11x + 18', '(x + 2)(x + 9)') + '. 2 × 9 = 18 and 2 + 9 = 11. The pair multiplies to the last term and adds to the number in front of ' + mx('x') + '.' })
},

/* 5: one negative term */ {
  from: EB,
  prompt: 'Expand ' + mx('(x − 6)(x + 2)') + '.',
  sub: 'The grid is a multiplication table, not drawn to scale. A box can hold a negative number.',
  why: () => whyBox(stillArea(GRID(7), gridOf(-6, 2)), [
    'Four products: ' + mx('x × x = x^2') + ', ' + mx('−6 × x = −6x') + ', ' + mx('x × 2 = 2x') + ' and ' + mx('−6 × 2 = −12') + '. Then ' + mx('−6x + 2x = −4x') + '.',
    'Check with ' + mx('x = 10') + ': ' + mx('4 × 12 = 48') + ' and ' + mx('100 − 40 − 12 = 48') + '.'
  ]),
  build: expBuild({
    expr: '(x − 6)(x + 2)', a: -6, b: 2, neg: true, opt: GRID(8), pic: shown => shown ? gridOf(-6, 2) : grid(-6, 2, Q3),
    win: () => eq('(x − 6)(x + 2)', 'x^2 − 4x − 12') + '. The products ' + mx('−6x') + ' and ' + mx('2x') + ' join to make ' + mx('−4x') + ', and the corner is −6 × 2 = −12.'
  })
},

/* 6: difference of two squares with numbers */ {
  from: SP,
  prompt: 'Work out ' + mx('41 × 39') + ' in your head.',
  sub: '41 is 40 + 1 and 39 is 40 − 1.',
  why: () => whyBox(stillArea(GRID(7), numGrid(40, 1, -1, N41)), [
    'Four products: ' + mx('40 × 40 = 1600') + ', ' + mx('+1 × 40 = +40') + ', ' + mx('40 × −1 = −40') + ' and ' + mx('+1 × −1 = −1') + '.',
    'The +40 and −40 cancel, leaving ' + mx('40^2 − 1^2 = 1600 − 1 = 1599') + ': a difference of two squares.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, GRID(8));
    const draw = shown => am.draw(numGrid(40, 1, -1, shown ? N41 : Q4));
    draw(false);
    const ans = makeAnswer(ctl, mx('41 × 39') + ' =', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 1599) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 1601) return 'That is 1600 + 1. The corner is +1 × −1: check its sign.';
        if (v === 1600) return 'That is 40 × 40. The middle products cancel, but the corner, +1 × −1, is still there.';
        if (v === 1681) return 'That is ' + mx('41^2') + '. Here one bracket subtracts 1, so the two middle products do not have the same sign.';
        if (v === 1521) return 'That is ' + mx('39^2') + '. Here one bracket adds 1, so the two middle products do not have the same sign.';
        if ([1519, 1559, 1639, 1679].includes(v)) return 'The two middle products are +1 × 40 and 40 × −1. They have opposite signs, so what do they add to?';
        if (v === 80) return '80 is 41 + 39. The question multiplies them.';
        if (v === 159 || v === 15) return 'Check ' + mx('40^2') + ': it is 40 × 40, which is 4 × 4 with two zeros after it.';
        return 'Fill in the grid: 40 × 40, then +1 × 40, then 40 × −1, then +1 × −1. Add the four products.';
      },
      win: () => mx('41 × 39 = 40^2 − 1^2 = 1599') + '. The +40 and −40 cancel, so it is one less than ' + mx('40^2') + '.',
      won() { ans.mark('good'); ans.lock(); draw(true); },
      solve() { ans.set(1599); }
    };
  }
},

/* 7: a negative last term means different signs (target: the minus on the wrong number) */ {
  from: FQ,
  prompt: 'Factorise ' + mx('x^2 − 5x − 24') + '.',
  sub: 'A box can hold a negative number. The grid shows the four parts your brackets make.',
  why: () => whyBox(stillArea(GRID(7), gridOf(-8, 3)), [
    'A product of −24 needs one negative number and one positive number: 1 and 24, 2 and 12, 3 and 8, or 4 and 6, with one sign changed.',
    'Only −8 and 3 add to −5. Check: ' + mx('x^2 − 8x + 3x − 24') + ' ' + mx('= x^2 − 5x − 24') + '.'
  ]),
  build: facBuild({ expr: 'x^2 − 5x − 24', B: -5, C: -24, a: -8, b: 3, neg: true, show: 'grid',
    live: 'The strips must add to ' + mx('−5x') + '. The corner must be −24.',
    win: () => eq('x^2 − 5x − 24', '(x − 8)(x + 3)') + '. −8 × 3 = −24 and −8 + 3 = −5. The signs are different, and the 8 takes the minus because the sum is negative.' })
},

/* 8: two negative terms (target: a negative times a negative) */ {
  from: EB,
  prompt: 'Four students expand ' + mx('(x − 4)(x − 5)') + '. Which answer is right?',
  sub: 'Both brackets subtract. The grid is not drawn to scale.',
  why: () => whyBox(stillArea(GRID(7), grid(-4, -5, [[mx('x^2'), mx('−4x')], [mx('−5x'), '+20']])), [
    'Four products: ' + mx('x^2') + ', ' + mx('−4x') + ', ' + mx('−5x') + ' and ' + mx('−4 × −5 = +20') + '. A negative times a negative is positive.',
    'Check with ' + mx('x = 10') + ': ' + mx('6 × 5 = 30') + ' and ' + mx('100 − 90 + 20 = 30') + '.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, GRID(7));
    am.draw(grid(-4, -5, Q3));
    const ch = makeChoices(ctl, [mx('x^2 − 9x − 20'), mx('x^2 − 9x + 20'), mx('x^2 + 20'), mx('x^2 + 9x + 20')], ctx);
    $('.choices', ctl).classList.add('four');
    const why = [
      'The middle term is right. The corner is −4 × −5. What is the sign of a negative times a negative?',
      '',
      'This multiplies only the first terms and the last terms. The products ' + mx('−4 × x') + ' and ' + mx('x × −5') + ' are missing.',
      'The corner is right. The two ' + mx('x') + ' products are ' + mx('−4 × x') + ' and ' + mx('x × −5') + ': check their signs.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => eq('(x − 4)(x − 5)', 'x^2 − 9x + 20') + '. The products ' + mx('−4x') + ' and ' + mx('−5x') + ' join to make ' + mx('−9x') + ', and −4 × −5 = +20.',
      won() { ch.mark(1, 'good'); ch.lock(); am.draw(grid(-4, -5, [[mx('x^2'), mx('−4x')], [mx('−5x'), '+20']])); },
      solve() { ch.set([1]); }
    };
  }
},

/* 9: a perfect square with a minus (target: (x − 9)^2 = x^2 − 81) */ {
  from: SP,
  prompt: 'Expand ' + mx('(x − 9)^2') + '.',
  sub: mx('(x − 9)^2') + ' means ' + mx('(x − 9)(x − 9)') + '. A box can hold 0 or a negative number.',
  why: () => whyBox(stillArea(GRID(7), grid(-9, -9, [[mx('x^2'), mx('−9x')], [mx('−9x'), '+81']])), [
    'Four products: ' + mx('x^2') + ', ' + mx('−9x') + ', ' + mx('−9x') + ' and ' + mx('−9 × −9 = +81') + '. The two equal products make ' + mx('−18x') + '.',
    'Check with ' + mx('x = 10') + ': ' + mx('1 × 1 = 1') + ' and ' + mx('100 − 180 + 81 = 1') + '. But ' + mx('100 − 81') + ' is 19.'
  ]),
  build: expBuild({
    expr: '(x − 9)^2', a: -9, b: -9, neg: true, opt: GRID(8), pic: shown => grid(-9, -9, shown ? [[mx('x^2'), mx('−9x')], [mx('−9x'), '+81']] : Q3),
    pre: (c, k) => c === 0 && k === -81 ? 'That is ' + mx('x^2 − 81') + ', a difference of two squares, which comes from ' + mx('(x + 9)(x − 9)') + '. Here both brackets are ' + mx('(x − 9)') + ', so the two ' + mx('x') + ' products do not cancel.'
      : c === 0 && k === 81 ? 'That is ' + mx('x^2 + 81') + ', with no ' + mx('x') + ' term. Squaring each term misses two of the four products: ' + mx('−9 × x') + ' and ' + mx('x × −9') + '.' : null,
    win: () => eq('(x − 9)^2', 'x^2 − 18x + 81') + '. Two products of ' + mx('−9x') + ' make ' + mx('−18x') + ', and −9 × −9 = +81. The last term of a perfect square is never negative.'
  })
},

/* 10: no diagram; a positive last term with a negative middle term */ {
  from: FQ,
  prompt: 'No grid this time. Factorise ' + mx('x^2 − 12x + 36') + '.',
  sub: 'Use the sign of the last term to decide the signs of the pair first. A box can hold a negative number.',
  why: () => whyBox(stillArea(GRID(7), gridOf(-6, -6)), [
    'A product of +36 needs two numbers with the same sign. A sum of −12 means both are negative.',
    '−6 × −6 = 36 and −6 + −6 = −12. The two brackets match, so this is a perfect square: ' + mx('(x − 6)^2') + '.'
  ]),
  build: facBuild({ expr: 'x^2 − 12x + 36', B: -12, C: 36, a: -6, b: -6, neg: true,
    win: () => eq('x^2 − 12x + 36', '(x − 6)(x − 6)') + '. −6 × −6 = 36 and −6 + −6 = −12. Both brackets are the same, so it is the perfect square ' + mx('(x − 6)^2') + '.' })
}
];

const SECTIONS = [[0, 'Level Check']];
