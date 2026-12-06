/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "5x^3 × 2x^4 = {}x^{}" -> maths markup. Every lower-case letter is a variable (y gets its own colour);
// ^3, ^-2, ^(2 + 3), ^? and ^{} (an answer box) become raised indices; "-" becomes a minus sign. Pass maths only, never words.
function mi(s) {
  return String(s).replace(/-/g, '−')
    .replace(/[a-z]/g, c => '<i class="v' + (c === 'y' ? ' y' : '') + '">' + c + '</i>')
    .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>')
    .replace(/\^\{\}/g, '<sup class="ci-bx">{}</sup>')
    .replace(/\^(−?\d+|\?)/g, '<sup>$1</sup>');
}
const M = html => '<span class="m">' + html + '</span>';
const mx = s => M(mi(s));
// A stacked fraction. t and b are HTML (a number, or mi('x^2')).
const fr = (t, b) => '<span class="ci-fr"><span>' + t + '</span><span>' + b + '</span></span>';
// Two answer boxes stacked as a fraction, for makeBlanks.
const FRBOX = '<span class="ci-fr ci-box"><span>{}</span><span>{}</span></span>';
// Is n/d the same value as N/D? Equivalent fractions count.
const same = (n, d, N, D) => d !== 0 && n * D === N * d;

/* ---------- answer components ---------- */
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

// Answer boxes inside an expression: mx('3^4 × 3^5 = {}^{}') or mx('3^-2 =') + FRBOX.
// Each box takes a whole number, negatives allowed. labels names the boxes for screen readers.
function makeBlanks(host, html, ctx, labels) {
  const row = h('<div class="answer blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="5">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', labels ? labels[i] : (inp.closest('sup') ? 'Index, box ' : 'Number, box ') + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

/* ---------- factor tiles ---------- */
// One tile is one factor. A yellow tile shows a known number. A blue tile is one factor of x, a purple tile one factor
// of y: letter tiles are blank, and the letter is written in the label underneath.
// Tokens: '3' yellow 3; 'x' blue; 'y' purple; a leading '!' crosses the tile out (cancelled).
function tile(t) {
  const off = t[0] === '!';
  if (off) t = t.slice(1);
  const k = /^\d/.test(t) ? 'n' : t === 'y' ? 'y' : 'v';
  return '<span class="ci-t ' + k + (off ? ' off' : '') + '">' + (k === 'n' ? t : '') + '</span>';
}
const trow = s => '<span class="ci-row">' + s.split(' ').map(tile).join('') + '</span>';
const grp = (s, lab) => '<span class="ci-g">' + trow(s) + '<span class="ci-br"></span><span class="ci-lab">' + (lab || '') + '</span></span>';
const op = t => '<span class="ci-op">' + t + '</span>';
// A still strip: groups [tokens, label] with a × between them. say is the screen-reader description.
const strip = (groups, say) => '<div class="ci-strip" role="img" aria-label="' + say + '">' + groups.map((g, i) => (i ? op('×') : '') + grp(g[0], g[1])).join('') + '</div>';
// A division: top tiles over bottom tiles. after is HTML drawn to the right (the result).
const fracT = (top, bot, say, after) => '<div class="ci-strip ci-mid" role="img" aria-label="' + say + '"><span class="ci-frac">' + trow(top) + '<span class="ci-bar"></span>' + trow(bot) + '</span>' + (after || '') + '</div>';
const put = (stage, html) => { stage.replaceChildren(h('<div class="ci-pic">' + html + '</div>')); };
const res = html => op('=') + '<span class="ci-res">' + html + '</span>';

/* ---------- pattern ladder ---------- */
// Rows of "power = value", read downwards, with the step between rows written beside the values.
// A value is a number, [top, bottom] for a fraction, or null for a row still to be worked out.
const val = v => v == null ? '<span class="ci-n ci-q">?</span>'
  : '<span class="ci-n">' + (Array.isArray(v) ? fr(v[0], v[1]) : String(v).replace('-', '−')) + '</span>';
const R = (b, n, v) => [mx(b + '^' + n), v];
function ladHTML(rows, step) {
  return '<div class="ci-lad">' + rows.map((r, i) => (i && step ? '<div class="ci-st">' + step + '</div>' : '') +
    '<div class="ci-r"><span class="ci-p">' + r[0] + '</span><span class="ci-e">=</span><span class="ci-v">' + val(r[1]) + '</span></div>').join('') + '</div>';
}

// Why? panels: the card's picture, small and still, beside two lines of working. width (rem) is optional.
function whyBox(pic, width, lines) {
  return '<div class="ci-wy"><div class="ci-wy-pic"' + (width ? ' style="width:' + width + 'rem"' : '') + '>' + pic + '</div><div class="ci-wy-txt">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
}

const WHOLE = 'Type a whole number in each box. Use the minus key for a negative number.';
const NOZERO = 'The bottom number of a fraction can’t be 0.';

// A card answered by boxes inside an expression.
// cfg: { stage(stage), html, labels, ans: [..], ok(vals) (optional: replaces the exact match), wrong(vals) -> feedback, win, after(stage) }
function blanksCard(cfg) {
  return function (stage, ctl, ctx) {
    cfg.stage(stage);
    const bl = makeBlanks(ctl, cfg.html, ctx, cfg.labels);
    return {
      check() {
        const v = bl.vals();
        if (v.some(isNaN)) { bl.mark('bad'); return WHOLE; }
        if (cfg.ok ? cfg.ok(v) : v.every((x, i) => x === cfg.ans[i])) return true;
        bl.mark('bad');
        return cfg.wrong(v);
      },
      win: cfg.win,
      won() { bl.mark('good'); bl.lock(); if (cfg.after) cfg.after(stage); },
      solve() { bl.set(cfg.ans); }
    };
  };
}

const IL = 'index-laws', ZN = 'zero-and-negative-indices', XL = 'index-laws-with-letters';

/* ---------- pictures drawn on a card and again in its Why? panel ---------- */
const S_39 = () => strip([['3 3 3 3 3 3 3 3 3', '9 threes: ' + mx('3^9')]], 'One strip of nine 3s');
const F_60 = cut => fracT(cut ? '!6 !6 !6' : '6 6 6', cut ? '!6 !6 !6' : '6 6 6', 'Three 6s over three 6s' + (cut ? ', with all 3 pairs cancelled' : ''), cut ? res(M('1')) : '');
const S_107 = () => strip([['5 2', mx('5 × 2 = 10')], ['x x x x x x x', mx('x^3 × x^4 = x^7')]], 'The numbers 5 and 2 together, then 7 factors of x');
const L_3 = v => ladHTML([R(3, 1, 3), R(3, 0, 1), R(3, -1, [1, 3]), R(3, -2, v)], '↓ ÷ 3');
const S_38 = () => strip([['3 3 3 3', mx('3^4')], ['3 3 3 3', mx('3^4')]], 'Two groups, each four 3s');
const S_166 = () => strip([['4 4', mx('4 × 4 = 16')], ['x x x x x x', mx('x^6')]], 'Two 4s together, then 6 factors of x');
const F_56 = cut => fracT(cut ? '!5 !5 5 5 5 5 5 5' : '5 5 5 5 5 5 5 5', cut ? '!5 !5' : '5 5', 'Eight 5s over two 5s' + (cut ? ', with 2 pairs cancelled' : ''));
const F_XY = cut => fracT(cut ? '12 !x !x !y !y y y y' : '12 x x y y y y y', cut ? '4 !x !x x !y !y' : '4 x x x y y',
  '12, 2 factors of x and 5 factors of y, over 4, 3 factors of x and 2 factors of y' + (cut ? ', with pairs cancelled' : ''));
const F_10 = (cut, after) => fracT(cut ? '!10 !10' : '10 10', cut ? '!10 !10 10 10 10' : '10 10 10 10 10', 'Two 10s over five 10s' + (cut ? ', with 2 pairs cancelled' : ''), after);

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  bridge: true,
  prompt: 'Level Check: Indices',
  sub: 'There are 9 questions, mixed from Index laws, Zero and negative indices and Index laws with letters. After two tries, the check shows the answer and moves on.'
},

/* 2: multiplying adds the indices (target: 3^20, multiplying the indices; 9^9, multiplying the bases) */ {
  from: IL,
  prompt: 'Write ' + mx('3^4 × 3^5') + ' as one power.',
  sub: 'Each tile is one factor of 3. Type the base in the big box and the index in the small box.',
  why: () => whyBox(S_39(), 0, [
    'Multiplying joins the two groups into one strip: ' + mx('4 + 5 = 9') + ' threes, so ' + mx('3^4 × 3^5 = 3^9') + '. Every tile is still a 3.',
    'Check: ' + mx('81 × 243') + ' is 19 683, which is ' + mx('3^9') + '. ' + mx('3^20') + ' is more than 3 billion, so the indices are not multiplied.']),
  build: blanksCard({
    stage(stage) { put(stage, strip([['3 3 3 3', mx('3^4')], ['3 3 3 3 3', mx('3^5')]], 'Four 3s, times five 3s')); },
    html: mx('3^4 × 3^5 = {}^{}'),
    labels: ['Base', 'Index'],
    ans: [3, 9],
    wrong(v) {
      const b = v[0], n = v[1];
      if (b === 3 && n === 20) return '20 is 4 × 5. Multiplying joins the two groups into one strip. Would that strip have 20 tiles? Count them.';
      if (b === 9 && n === 9) return 'The index is right. But the base 9 is 3 × 3, and no tile shows 9. Joining two groups doesn’t change the number on any tile.';
      if (b === 9) return 'Every tile shows 3, and joining the groups doesn’t change that. Then count the tiles in both groups for the index.';
      if (b === 6) return '6 is 3 + 3. The base is the number on each tile, and joining the groups doesn’t change it.';
      if (b === 3 && n === 1) return 'Multiplying joins the groups, so no tiles are taken away. Count the 3s in both groups together.';
      if (b === 3) return 'The base is right. The index counts the 3s in both groups together.';
      if (n === 9) return 'The index is right. The base is the number shown on every tile.';
      return 'The base is the number on each tile. The index is how many tiles the two groups have altogether.';
    },
    win: () => mx('3^4 × 3^5 = 3^9') + '. Four 3s joined to five 3s make nine 3s. The base stays 3, and the indices are added: ' + mx('4 + 5') + '.',
    after(stage) { put(stage, S_39()); }
  })
},

/* 3: an index of 0 gives 1 (target: 6^0 = 0) */ {
  from: ZN,
  prompt: 'The index law for dividing gives ' + mx('6^3 ÷ 6^3 = 6^0') + '. What is the value of ' + mx('6^0') + '?',
  sub: 'The strip shows ' + mx('6^3 ÷ 6^3') + ', with the 6s you divide by under the line.',
  why: () => whyBox(F_60(true), 0, [
    'Each 6 on top cancels with a 6 underneath, and each pair is ' + mx('6 ÷ 6 = 1') + '. So the value is ' + mx('1 × 1 × 1 = 1') + '. Check: ' + mx('216 ÷ 216 = 1') + '.',
    'The law says ' + mx('6^0') + ' and dividing says 1, for the same calculation. So ' + mx('6^0 = 1') + '. An index of 0 does not mean “nothing”.']),
  build(stage, ctl, ctx) {
    put(stage, F_60(false));
    const ch = makeChoices(ctl, [mx('0'), mx('1'), mx('6'), mx('3')], ctx);
    $('.choices', ctl).classList.add('ci-four');
    const why = [
      'An index of 0 doesn’t make the value 0. Each 6 on top pairs with a 6 underneath, and each pair is ' + mx('6 ÷ 6') + '. What is a number divided by itself?',
      '',
      'A 6 on its own is ' + mx('6^1') + ': one factor of 6. Here every 6 on top cancels with one underneath, so no 6 is left over. What is each pair worth?',
      '3 is how many pairs cancel. Each pair is ' + mx('6 ÷ 6') + '. Work out what one pair is worth, then multiply the three results.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '1. ' + mx('6^3 ÷ 6^3') + ' is ' + mx('216 ÷ 216') + ', a number divided by itself. So ' + mx('6^0 = 1') + ', not 0.',
      won() { ch.mark(1, 'good'); ch.lock(); put(stage, F_60(true)); },
      solve() { ch.set([1]); }
    };
  }
},

/* 4: coefficients multiply, indices add (target: 7x^7, the index law used on the coefficients) */ {
  from: XL,
  prompt: 'Simplify ' + mx('5x^3 × 2x^4') + '.',
  sub: 'Each yellow tile is a number. Each blue tile is one factor of ' + mx('x') + '.',
  why: () => whyBox(S_107(), 0, [
    mx('5x^3') + ' is ' + mx('5 × x × x × x') + ' and ' + mx('2x^4') + ' is ' + mx('2 × x × x × x × x') + '. Put the numbers together: ' + mx('5 × 2 = 10') + '. That leaves ' + mx('3 + 4 = 7') + ' factors of ' + mx('x') + '.',
    'Check with ' + mx('x = 2') + ': ' + mx('5x^3') + ' is 40 and ' + mx('2x^4') + ' is 32, and ' + mx('40 × 32 = 1280') + '. ' + mx('10x^7') + ' is ' + mx('10 × 128 = 1280') + ' too.']),
  build: blanksCard({
    stage(stage) { put(stage, strip([['5 x x x', mx('5x^3')], ['2 x x x x', mx('2x^4')]], '5 times 3 factors of x, times 2 times 4 factors of x')); },
    html: mx('5x^3 × 2x^4 = {}x^{}'),
    ans: [10, 7],
    wrong(v) {
      const c = v[0], n = v[1];
      if (c === 7 && n === 7) return 'The index is right. But the 7 in front is 5 + 2, and nothing here is added. The 5 and the 2 are ordinary numbers being multiplied.';
      if (c === 10 && n === 12) return 'The number is right. But 12 is 3 × 4. Each blue tile is one factor of ' + mx('x') + ': count the blue tiles in both groups.';
      if (c === 7) return 'Adding is only for the indices. The 5 and the 2 are ordinary numbers being multiplied. Then count the blue tiles for the index.';
      if (c === 10) return 'The number is right. The index counts the factors of ' + mx('x') + ': count the blue tiles in both groups together.';
      if (n === 7) return 'The index is right. Now the yellow tiles: the 5 and the 2 are multiplied together.';
      return 'Do it in two parts. The yellow numbers are multiplied. Then count the blue tiles for the index.';
    },
    win: () => mx('5x^3 × 2x^4 = 10x^7') + '. The coefficients multiply: ' + mx('5 × 2 = 10') + '. The blue tiles join: 3 and 4 make 7 factors of ' + mx('x') + '.',
    after(stage) { put(stage, S_107()); }
  })
},

/* 5: a negative index gives a small positive value (target: 3^-2 = −9) */ {
  from: ZN,
  prompt: 'Each step down this pattern divides by 3. What is ' + mx('3^-2') + '?',
  sub: 'Type your answer as a fraction: top number, then bottom number.',
  why: () => whyBox(L_3([1, 9]), 0, [
    'Two steps down from ' + mx('3^0 = 1') + ', dividing by 3 each time: ' + fr(1, 3) + ', then ' + fr(1, 9) + '. So ' + mx('3^-2') + ' is 1 over ' + mx('3^2') + '.',
    mx('-9') + ' is ' + mx('-(3^2)') + ', which is a different thing. The minus sign in ' + mx('3^-2') + ' is on the index, so it says “divide”, not “below zero”.']),
  build(stage, ctl, ctx) {
    const box = h('<div>' + L_3(null) + '</div>');
    stage.append(box);
    const bl = makeBlanks(ctl, mx('3^-2 =') + FRBOX, ctx, ['Top number', 'Bottom number']);
    return {
      check() {
        const [n, d] = bl.vals();
        if (isNaN(n) || isNaN(d)) { bl.mark('bad'); return WHOLE; }
        if (same(n, d, 1, 9)) return true;
        bl.mark('bad');
        if (d === 0) return NOZERO;
        if (n / d < 0) return 'A negative index doesn’t make the value negative. The row above is a third, and dividing it by 3 gives something smaller, but still above zero.';
        if (n === 0) return 'Dividing by 3 never reaches 0. The row above is a third: what is a third of a third?';
        if (same(n, d, 1, 3)) return 'That is ' + mx('3^-1') + ', the row above. Divide by 3 once more.';
        if (same(n, d, 1, 6)) return 'A fraction is the right idea. But the bottom is ' + mx('3^2') + ', which means ' + mx('3 × 3') + ', not ' + mx('3 × 2') + '.';
        if (same(n, d, 9, 1)) return '9 is ' + mx('3^2') + '. Going down the pattern the values get smaller: the row above is a third.';
        if (same(n, d, 1, 1)) return '1 is ' + mx('3^0') + ', two rows up. Each step down divides by 3.';
        return 'The row above is a third. Divide it by 3: what is a third of a third?';
      },
      win: () => mx('3^-2 =') + ' ' + M(fr(1, mi('3^2'))) + ' ' + mx('=') + ' ' + fr(1, 9) + '. The negative index means 1 over the power, so the value is small and positive. It is not ' + mx('-9') + '.',
      won() { bl.mark('good'); bl.lock(); box.innerHTML = L_3([1, 9]); },
      solve() { bl.set([1, 9]); }
    };
  }
},

/* 6: a power of a power multiplies the indices */ {
  from: IL,
  prompt: 'Write ' + mx('(3^4)^2') + ' as one power of 3.',
  sub: mx('(3^4)^2') + ' means two groups of ' + mx('3^4') + ' multiplied together.',
  why: () => whyBox(S_38(), 0, [
    mx('(3^4)^2') + ' means ' + mx('3^4 × 3^4') + ': 2 groups with four 3s in each. ' + mx('2 × 4 = 8') + ' threes, so ' + mx('3^8') + '.',
    'Check: ' + mx('3^4 = 81') + ' and ' + mx('81 × 81 = 6561') + ', which is ' + mx('3^8') + '. ' + mx('3^6') + ' is only 729.']),
  build: blanksCard({
    stage(stage) { put(stage, S_38()); },
    html: mx('(3^4)^2 = 3^{}'),
    ans: [8],
    wrong(v) {
      const n = v[0];
      if (n === 6) return '6 is 4 + 2. That would be ' + mx('3^4 × 3^2') + ': a group of four 3s and a group of two. Here the 2 says how many groups of ' + mx('3^4') + ' there are. Count the tiles.';
      if (n === 16) return '16 is 4 × 4. The 4 is how many 3s are in each group, and the 2 is how many groups there are.';
      if (n === 4) return 'That is one group. The index outside the brackets says there are two groups of ' + mx('3^4') + '.';
      if (n === 42) return 'The 4 and the 2 are two separate indices, not the number 42. Count the 3s on the strip.';
      return 'The index counts the 3s. Count the tiles in both groups.';
    },
    win: () => mx('(3^4)^2 = 3^8') + '. Two groups of four 3s is ' + mx('2 × 4 = 8') + ' threes. It is not ' + mx('3^6') + ': the groups repeat, so the indices multiply.'
  })
},

/* 7: the power applies to the coefficient too (target: 4x^6 and 8x^6) */ {
  from: XL,
  prompt: 'Write ' + mx('(4x^3)^2') + ' without brackets.',
  sub: mx('(4x^3)^2') + ' means two lots of ' + mx('4x^3') + ' multiplied together. Count each kind of tile.',
  why: () => whyBox(S_166(), 0, [
    mx('(4x^3)^2 = 4x^3 × 4x^3') + '. The two 4s multiply: ' + mx('4 × 4 = 16') + '. Two groups of three factors make ' + mx('2 × 3 = 6') + ' factors of ' + mx('x') + '.',
    'Check with ' + mx('x = 1') + ': ' + mx('(4 × 1)^2 = 16') + '. But ' + mx('4x^6') + ' gives 4 and ' + mx('8x^6') + ' gives 8.']),
  build: blanksCard({
    stage(stage) { put(stage, strip([['4 x x x', mx('4x^3')], ['4 x x x', mx('4x^3')]], 'Two groups, each 4 times 3 factors of x')); },
    html: mx('(4x^3)^2 = {}x^{}'),
    ans: [16, 6],
    wrong(v) {
      const c = v[0], n = v[1];
      if (c === 4) return 'That raises only the letter. The 4 is inside the brackets too, so each group has a yellow 4, and the two 4s are multiplied together.';
      if (c === 8) return '8 is 4 × 2, or 4 + 4. The two yellow 4s are multiplied together, not added.';
      if (c === 16 && n === 5) return 'The number is right. But 5 is 3 + 2. There are two groups with three blue tiles in each. Count them.';
      if (c === 16 && n === 9) return 'The number is right. But 9 is 3 × 3. The 2 outside says how many groups there are: two groups with three blue tiles in each.';
      if (c === 16) return 'The number is right. The index counts the blue tiles on the strip.';
      if (n === 6) return 'The index is right. Now the number: the strip has two yellow 4s, multiplied together.';
      return 'Count each kind of tile. The yellow 4s are multiplied together. The blue tiles give the index.';
    },
    win: () => mx('(4x^3)^2 = 16x^6') + '. The power applies to the 4 as well as the ' + mx('x^3') + ': ' + mx('4 × 4 = 16') + ' and ' + mx('3 × 2 = 6') + '. It is not ' + mx('4x^6') + ' or ' + mx('8x^6') + '.',
    after(stage) { put(stage, S_166()); }
  })
},

/* 8: dividing subtracts the indices (target: 5^4, dividing the indices) */ {
  from: IL,
  prompt: 'Write ' + mx('5^8 ÷ 5^2') + ' as one power of 5.',
  sub: 'The strip shows the 5s you divide by under the line.',
  why: () => whyBox(F_56(true), 0, [
    'Each 5 underneath cancels one on top, because ' + mx('5 ÷ 5 = 1') + '. Two cancel, so ' + mx('8 − 2 = 6') + ' are left: ' + mx('5^6') + '.',
    'Check: ' + mx('5^8') + ' is 390 625 and ' + mx('5^2') + ' is 25. ' + mx('390 625 ÷ 25') + ' is 15 625, which is ' + mx('5^6') + '. ' + mx('5^4') + ' is only 625.']),
  build: blanksCard({
    stage(stage) { put(stage, F_56(false)); },
    html: mx('5^8 ÷ 5^2 = 5^{}'),
    ans: [6],
    wrong(v) {
      const n = v[0];
      if (n === 4) return '4 is 8 ÷ 2. No index law divides the indices. Each 5 underneath cancels one 5 on top: how many are left on top?';
      if (n === 10) return '10 is 8 + 2. Adding is for multiplying, when strips join. Dividing cancels 5s in pairs.';
      if (n === 16) return '16 is 8 × 2. That is for a power of a power. Dividing cancels 5s in pairs.';
      if (n === 2) return '2 is how many 5s cancel. The answer is how many are left on top.';
      if (n === -6) return 'There are more 5s on top than underneath, so the index is above zero. It is the top index minus the bottom index.';
      return 'Each 5 under the line cancels one 5 on top. Count the 5s left on top.';
    },
    win: () => mx('5^8 ÷ 5^2 = 5^6') + '. Two of the eight 5s cancel, so ' + mx('8 − 2 = 6') + ' are left. Dividing subtracts the indices. It does not divide them.',
    after(stage) { put(stage, F_56(true)); }
  })
},

/* 9: dividing terms, each letter on its own, with a negative index */ {
  from: XL,
  prompt: 'Simplify ' + mx('12x^2y^5 ÷ 4x^3y^2') + '.',
  sub: 'Blue tiles are factors of ' + mx('x') + ' and purple tiles are factors of ' + mx('y') + '. An index can be negative.',
  why: () => whyBox(F_XY(true), 0, [
    'Coefficients: ' + mx('12 ÷ 4 = 3') + '. Two pairs of blue tiles cancel, leaving one underneath: ' + mx('2 − 3 = -1') + '. Two pairs of purple tiles cancel, leaving three on top: ' + mx('5 − 2 = 3') + '.',
    'So the answer is ' + mx('3x^-1y^3') + '. Each letter keeps its own index, and the negative index means that factor is left underneath: ' + M(fr(mi('3y^3'), mi('x'))) + '.']),
  build: blanksCard({
    stage(stage) { put(stage, F_XY(false)); },
    html: mx('12x^2y^5 ÷ 4x^3y^2') + mx('= {}x^{}y^{}'),
    labels: ['Number in front', 'Index of x', 'Index of y'],
    ans: [3, -1, 3],
    wrong(v) {
      const c = v[0], a = v[1], b = v[2];
      if (c === 8) return '8 is 12 − 4. Subtracting is only for indices. The 12 and the 4 are ordinary numbers being divided.';
      if (c === 48) return '48 is 12 × 4. This is a division, so the coefficients are divided.';
      if (c !== 3) return 'Start with the yellow tiles. The coefficients 12 and 4 are divided.';
      if (a === 5 || b === 7) return 'Those indices are added. Dividing cancels tiles in pairs, so subtract: top index minus bottom index, one letter at a time.';
      if (a === 1) return 'For ' + mx('x') + ' there are 2 factors on top and 3 underneath. It is top index minus bottom index, so the answer is below zero.';
      if (a === 3 && b === -1) return 'Your two indices are the wrong way round. Blue tiles are factors of ' + mx('x') + ' and purple tiles are factors of ' + mx('y') + '.';
      if (a === -1 && b === -3) return 'The index of ' + mx('x') + ' is right. For ' + mx('y') + ' there are more factors on top than underneath, so its index is above zero.';
      if (a === -1) return 'The number and the index of ' + mx('x') + ' are right. For ' + mx('y') + ': 5 factors on top and 2 underneath. Cancel the pairs and count what is left on top.';
      if (b === 3) return 'The number and the index of ' + mx('y') + ' are right. For ' + mx('x') + ': 2 factors on top and 3 underneath. Top index minus bottom index.';
      return 'The number is right. Take one letter at a time: top index minus bottom index.';
    },
    win: () => mx('3x^-1y^3') + '. Coefficients: ' + mx('12 ÷ 4 = 3') + '. For ' + mx('x') + ': ' + mx('2 − 3 = -1') + '. For ' + mx('y') + ': ' + mx('5 − 2 = 3') + '. One ' + mx('x') + ' is left underneath, so this is also ' + M(fr(mi('3y^3'), mi('x'))) + '.',
    after(stage) { put(stage, F_XY(true)); }
  })
},

/* 10: the dividing law reaches a negative index, then its value */ {
  from: ZN,
  prompt: 'Write ' + mx('10^2 ÷ 10^5') + ' as one power of 10, then as a fraction.',
  sub: 'The strip shows the five 10s you divide by under the line.',
  why: () => whyBox(F_10(true), 0, [
    'Dividing subtracts the indices: ' + mx('2 − 5 = -3') + ', so ' + mx('10^2 ÷ 10^5 = 10^-3') + '. On the strip, both 10s on top cancel and three are left underneath.',
    'That is 1 over ' + mx('10 × 10 × 10') + ', which is ' + fr(1, 1000) + '. Check: ' + mx('100 ÷ 100 000 = 0.001') + ', small and still positive.']),
  build: blanksCard({
    stage(stage) { put(stage, F_10(false)); },
    html: mx('10^2 ÷ 10^5 = 10^{} =') + FRBOX,
    labels: ['Index', 'Top number', 'Bottom number'],
    ans: [-3, 1, 1000],
    ok: v => v[0] === -3 && same(v[1], v[2], 1, 1000),
    wrong(v) {
      const k = v[0], n = v[1], d = v[2];
      if (k !== -3) {
        if (k === 3) return '3 is 5 − 2. The law takes the index underneath away from the index on top, in that order. There are more 10s underneath than on top.';
        if (k === 7) return '7 is 2 + 5. Adding is for multiplying powers. What does dividing do to the indices?';
        if (k === 10) return '10 is 2 × 5. That is for a power of a power. What does dividing do to the indices?';
        if (k === -7) return 'Only the 5 is taken away. Start at 2 and take away 5.';
        return 'Start with the index. Dividing subtracts: the index on top minus the index underneath. The answer can be below zero.';
      }
      if (d === 0) return 'The index is right. ' + NOZERO;
      if (n / d < 0) return 'The index is right. But a negative index doesn’t make the value negative: it means 1 over the power.';
      if (same(n, d, 1000, 1)) return 'The index is right. 1000 is ' + mx('10^3') + ', but the index here is negative. Look at the strip: where are the 10s that are left?';
      if (same(n, d, 1, 30)) return 'The index is right. The bottom of the fraction is ' + mx('10^3') + ', which means ' + mx('10 × 10 × 10') + ', not ' + mx('10 × 3') + '.';
      if (same(n, d, 1, 100)) return 'The index is right. 100 is ' + mx('10 × 10') + '. Count the 10s left underneath once the pairs cancel.';
      return 'The index is right. Now the fraction: both 10s on top cancel, which leaves 1 on top. Multiply the 10s left underneath.';
    },
    win: () => mx('10^2 ÷ 10^5 = 10^-3 =') + ' ' + fr(1, 1000) + '. Subtracting the indices gives ' + mx('2 − 5 = -3') + ', and the three 10s left under the line make 1000. The value is small, not negative.',
    after(stage) { put(stage, F_10(true, res(M(fr(1, 1000))))); }
  })
}
];

const SECTIONS = [[0, 'Level Check']];
