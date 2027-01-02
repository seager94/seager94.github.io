/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="cr-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="cr-nw">' + f + after + '</span>' : f;
};

// A recurring decimal: a dot over the first and the last digit of the repeating block. The dot is drawn with CSS.
const rec = (pre, block, after) => {
  const d = block.split('').map((c, i) => i === 0 || i === block.length - 1 ? '<span class="cr-d">' + c + '</span>' : c).join('');
  const say = pre + block + (block.length > 1 || !pre.endsWith('.') ? ' with the ' + (block.length > 1 ? 'digits ' : '') + block : '') + ' recurring';
  return '<span class="cr-rec m" role="img" aria-label="' + say + '">' + pre + d + '</span>' + (after ? '<span class="cr-nw">' + after + '</span>' : '');
};
const sup = (b, e) => b + '<sup>' + e + '</sup>';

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
  const row = h('<div class="answer cr-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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

// A typed decimal. It is read as a number: is(want) compares to within 0.000000001.
// When a prompt states the number of decimal places, compare text() instead: the digits as typed, with a zero before the point.
// post: a unit shown after the box (a typed copy of it is ignored).
function makeDecimal(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cr-box">' +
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
const whyBox = (pic, width, lines) => '<div class="cr-wy"><div class="cr-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cr-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
const eqs = list => '<div class="cr-eqs">' + list.map(e => '<span>' + e + '</span>').join('') + '</div>';


/* ---------- still pictures ---------- */
// The prime factors as a row of yellow tiles, grouped by prime, each group written in index notation under its brace. name: the number written in front.
function tilesPic(list, name) {
  const primes = [...new Set(list)].sort((a, b) => a - b);
  return '<div class="cr-strip" role="img" aria-label="' + name + ' = ' + list.slice().sort((a, b) => a - b).join(' × ') + '"><span class="cr-nm">' + name + ' =</span>' + primes.map((p, i) => {
    const k = list.filter(x => x === p).length;
    return (i ? '<span class="cr-op">×</span>' : '') + '<span class="cr-g"><span class="cr-row">' + ('<span class="cr-t">' + p + '</span>').repeat(k) + '</span><span class="cr-br"></span><span class="cr-lab">' + (k > 1 ? sup(p, k) : p) + '</span></span>';
  }).join('') + '</div>';
}
const stack = (...pics) => '<div class="cr-stack">' + pics.join('') + '</div>';
// An upright square: a paver, a tile or a courtyard.
// o: { side: the label under it, sideQ: true while the side is still to find (blue), area: written in the middle,
//      diag: a label along the diagonal, which is drawn in blue, say }
function sqPic(o) {
  const S = 112, x0 = 30, y0 = 10, W = S + 60, H = S + 38, cx = x0 + S / 2, cy = y0 + S / 2;
  let s = '<rect class="cr-tile" x="' + x0 + '" y="' + y0 + '" width="' + S + '" height="' + S + '"/>';
  if (o.diag) s += '<line class="cr-dg" x1="' + x0 + '" y1="' + (y0 + S) + '" x2="' + (x0 + S) + '" y2="' + y0 + '"/>' +
    '<text class="cr-dgl" x="' + (cx - 7) + '" y="' + (cy - 7) + '" text-anchor="middle" transform="rotate(-45 ' + (cx - 7) + ' ' + (cy - 7) + ')">' + o.diag + '</text>';
  if (o.area) s += '<text class="cr-ta" x="' + cx + '" y="' + (cy + 6) + '" text-anchor="middle">' + o.area + '</text>';
  if (o.side) s += '<text class="cr-tl' + (o.sideQ ? ' q' : '') + '" x="' + cx + '" y="' + (y0 + S + 21) + '" text-anchor="middle">' + o.side + '</text>';
  return '<div class="cr-sq" style="width:min(100%,' + (W / 16 * 1.3).toFixed(2) + 'rem)"><svg class="cr-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + o.say + '">' + s + '</svg></div>';
}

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
  if (o.band != null) s += '<rect class="cr-band" x="' + X(o.band).toFixed(1) + '" y="' + (y - 11) + '" width="' + (X(o.band + 1) - X(o.band)).toFixed(1) + '" height="22" rx="3"/>' +
    (o.bandLab ? '<text class="cr-bl" x="' + ((X(o.band) + X(o.band + 1)) / 2).toFixed(1) + '" y="' + (y - 17) + '" text-anchor="middle">' + o.bandLab + '</text>' : '');
  s += '<line class="cr-ax" x1="' + (LX0 - 16) + '" y1="' + y + '" x2="' + (LX1 + 16) + '" y2="' + y + '"/>';
  for (let k = 0; k <= o.n; k++) {
    const xs = X(k).toFixed(1);
    s += '<line class="cr-tk" x1="' + xs + '" y1="' + (y - 9) + '" x2="' + xs + '" y2="' + (y + 9) + '"/><text class="cr-lb" x="' + xs + '" y="' + (y + 26) + '" text-anchor="middle">' + val(k) + '</text>';
  }
  ks.forEach(k => {
    const xs = X(k).toFixed(1);
    s += '<line class="cr-sl" x1="' + xs + '" y1="' + (y + 31) + '" x2="' + xs + '" y2="' + (y + 37) + '"/><text class="cr-sqn" x="' + xs + '" y="' + (y + 50) + '" text-anchor="middle">' + sq[k] + '</text>';
  });
  (o.pts || []).forEach(p => {
    const x = XV(p.v).toFixed(1);
    s += '<circle class="cr-pt" cx="' + x + '" cy="' + y + '" r="6"/><text class="cr-pl" x="' + x + '" y="' + (y - 14) + '" text-anchor="middle">' + p.lab + '</text>';
  });
  const say = 'Number line from ' + val(0) + ' to ' + val(o.n) + ' in ' + o.n + ' equal steps' +
    (ks.length ? '. Squares: ' + ks.map(k => val(k) + ' squared is ' + sq[k]).join(', ') : '') +
    (o.band != null ? '. The gap from ' + val(o.band) + ' to ' + val(o.band + 1) + ' is shaded' + (o.bandLab ? ' and labelled ' + o.bandLab : '') : '') +
    ((o.pts || []).length ? '. Points: ' + o.pts.map(p => p.lab).join(', ') : '');
  return '<svg class="cr-svg" viewBox="0 0 ' + LW + ' ' + (y + (ks.length ? 58 : 34)) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const linePic = o => '<div class="cr-line">' + lineSvg(o) + '</div>';

/* ---------- questions ---------- */
const PI = mx('π');
const rt = n => mx('√' + n);
const TR = 'terminating-and-recurring', IR = 'irrational-numbers', IM = 'irrationals-in-measurement';
const TWO = 'Type a whole number in each box, using digits only.';
// One choice is right. fb: the feedback for each wrong choice.
function pickOne(ctl, ctx, items, right, fb, win, cls) {
  const ch = makeChoices(ctl, items, ctx);
  if (cls) ch.wrap.classList.add(cls);
  return {
    check() { const s = ch.sel()[0]; if (s === right) return true; ch.mark(s, 'bad'); return fb[s]; },
    win,
    won() { ch.mark(right, 'good'); ch.lock(); },
    solve() { ch.set([right]); }
  };
}
// A typed decimal, read as a number. own(ans, v): the feedback for a planned wrong answer, or null.
function decCtl(ans, want, own, last, win) {
  return {
    check() {
      const v = ans.value();
      if (ans.is(want)) return true;
      ans.mark('bad');
      if (isNaN(v)) return DEC;
      return own(ans, v) || last;
    },
    win,
    won() { ans.mark('good'); ans.lock(); },
    solve() { ans.set(String(want)); }
  };
}
const ROOT12 = { lo: 3.3, hi: 3.6, n: 3, dp: 1, w: 300, sq: { 1: '11.56', 2: '12.25' } };

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Real numbers',
  sub: 'There are 9 questions, mixed from the three lessons on terminating and recurring decimals, irrational numbers, and irrational numbers in measurement. After two tries, the check shows the answer and moves on.'
},

/* 1: a fraction with a denominator of 8 as a decimal */ {
  from: TR,
  prompt: 'Write ' + fr(5, 8) + ' as a decimal.',
  why: () => whyBox(stack(tilesPic([2, 2, 2], '8'), tilesPic([2, 2, 2, 5, 5, 5], '1000')), 17, [
    mx('8 = ' + sup(2, 3)) + ' divides exactly into 1000, so eighths are a whole number of thousandths: ' + fr(1, 8) + mx(' = ') + fr(125, 1000) + mx(' = 0.125') + '.',
    'Five of them make ' + mx('5 × 0.125 = 0.625') + '. The decimal terminates after 3 places.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, fr(5, 8) + ' ' + mx('='), ctx);
    return decCtl(ans, 0.625, (a, v) => {
      if (a.is(0.58) || a.is(5.8)) return 'That writes the 5 and the 8 side by side. ' + fr(5, 8) + ' means ' + mx('5 ÷ 8') + '. What is one eighth as a decimal?';
      if (a.is(0.63) || a.is(0.62) || a.is(0.6)) return 'That has been cut short or rounded. ' + mx('5 ÷ 8') + ' stops after 3 decimal places: give all of them.';
      if (a.is(1.6)) return '1.6 is ' + mx('8 ÷ 5') + '. Divide the numerator by the denominator: ' + mx('5 ÷ 8') + '.';
      if (a.is(0.125)) return 'That is one eighth. The fraction is five eighths.';
      if (v >= 1) return fr(5, 8) + ' is less than 1, so its decimal starts 0. Work out ' + mx('5 ÷ 8') + '.';
      return null;
    }, 'Work out ' + mx('5 ÷ 8') + ' one digit at a time: 50 tenths ÷ 8 is 6, with 2 left over. Carry on until nothing is left over.',
    () => fr(5, 8) + mx(' = 0.625') + '. One eighth is 0.125, and ' + mx('5 × 0.125 = 0.625') + '.');
  }
},

/* 2: picking out the irrational number */ {
  from: IR,
  prompt: 'Which of these numbers is irrational?',
  why: () => whyBox(eqs([mx(rec('0.', '4') + ' = ' + fr(4, 9)), rt(36) + mx(' = 6'), rt(40) + mx(' = 6.3245…')]), 13, [
    rec('0.', '4') + ' repeats, so it can be written as a fraction: it is ' + fr(4, 9, '.') + ' ' + fr(3, 11) + ' is a fraction already, and ' + rt(36) + ' is 6. All three are rational.',
    '40 is not a perfect square: ' + mx('6 × 6 = 36') + ' and ' + mx('7 × 7 = 49') + '. So the decimal for ' + rt(40) + ' never ends and never repeats.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    return pickOne(ctl, ctx, [mx(fr(3, 11)), rec('0.', '4'), rt(36), rt(40)], 3, [
      fr(3, 11) + ' is already written as a fraction of two whole numbers. What does that make it?',
      rec('0.', '4') + ' never ends, but its digits repeat. A decimal that repeats can be written as a fraction.',
      'Work out ' + rt(36) + ' first. Which whole number times itself makes 36?'
    ], () => rt(40) + ' is irrational: 40 is not a perfect square, so its square root has a decimal that never ends or repeats.', 'cr-four');
  }
},

/* 3: the side of a square of area 30, between two whole numbers (target: halving the area) */ {
  from: IM,
  prompt: 'A square has an area of 30 cm². Its side is between which two whole numbers of centimetres?',
  why: () => whyBox(linePic({ lo: 4, hi: 7, n: 3, dp: 0, w: 300, sq: { 0: '16', 1: '25', 2: '36', 3: '49' }, band: 1, bandLab: '√30' }), 18, [
    'The side is ' + rt(30) + ' cm, the number whose square is 30. ' + mx('5² = 25') + ' is less than 30, and ' + mx('6² = 36') + ' is more than 30.',
    'So the side is between 5 cm and 6 cm. The small number under a mark is its square.'
  ]),
  build(stage, ctl, ctx) {
    const pic = (t, say) => stage.replaceChildren(h(sqPic({ area: '30 cm²', side: t, sideQ: true, say: 'A square with an area of 30 square centimetres. ' + say })));
    pic('? cm', 'Its side is marked with a question mark');
    const bl = makeBlanks(ctl, '<span>Between</span>{}<span>and</span>{}', ctx, ['The smaller whole number', 'The greater whole number']);
    return {
      check() {
        const v = bl.vals(), lo = Math.min(v[0], v[1]), hi = Math.max(v[0], v[1]);
        if (lo === 5 && hi === 6) return true;
        bl.mark('bad');
        if (v.some(isNaN)) return TWO;
        if (lo === 25 && hi === 36) return 'Those are the two squares either side of 30. Give the two whole numbers that were squared.';
        if (lo === 6 && hi === 7) return mx('6 × 6 = 36') + ' is already more than 30, so the side is less than 6 cm.';
        if (lo === 4 && hi === 5) return mx('5 × 5 = 25') + ' is still less than 30, so the side is more than 5 cm.';
        if (lo * lo < 30 && hi * hi > 30) return 'True, but give two whole numbers that are next to each other.';
        if (v.includes(15) || (lo === 14 && hi === 16)) return 'Half of 30 is 15, but a side is not half of the area: ' + mx('15 × 15 = 225') + '. Which whole numbers have squares close to 30?';
        return 'The side times itself makes 30. Find two whole numbers next to each other whose squares sit either side of 30.';
      },
      win: () => 'Between 5 and 6. ' + mx('5² = 25') + ' is less than 30 and ' + mx('6² = 36') + ' is more than 30.',
      won() { bl.mark('good'); bl.lock(); pic('between 5 cm and 6 cm', 'Its side is between 5 centimetres and 6 centimetres'); },
      solve() { bl.set(['5', '6']); }
    };
  }
},

/* 4: terminating or not, from the prime factors of the denominator (target: an even denominator terminates) */ {
  from: TR,
  prompt: 'Does ' + fr(5, 12) + ' terminate when it is written as a decimal?',
  why: () => whyBox(stack(tilesPic([2, 2, 3], '12'), tilesPic([2, 2, 5, 5], '100')), 15, [
    fr(5, 12) + ' is in simplest form, and ' + mx('12 = ' + sup(2, 2) + ' × 3') + ' has a prime factor of 3. Powers of 10 are made of 2s and 5s only, so 12 never divides exactly into one.',
    'The decimal recurs: ' + fr(5, 12) + mx(' = 0.41666…')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    return pickOne(ctl, ctx, ['Yes, because 12 is even.', 'No, because ' + mx('12 = ' + sup(2, 2) + ' × 3') + ' has a prime factor of 3.', 'Yes, because 5 is prime.'], 1, [
      'An even denominator has a prime factor of 2, but look at all of the prime factors of 12. Powers of 10 are made of 2s and 5s only.',
      null,
      'The numerator does not decide it. Look at the prime factors of the denominator, 12, and compare them with the prime factors of 10.'
    ], () => 'It does not terminate. ' + mx('12 = ' + sup(2, 2) + ' × 3') + ', and the prime factor 3 is not a factor of any power of 10. ' + fr(5, 12) + mx(' = 0.41666…'), 'cr-three');
  }
},

/* 5: pi and 22/7 (target: pi is 22/7, or exactly 3.14) */ {
  from: IR,
  prompt: 'Is ' + PI + ' equal to ' + fr(22, 7, '?'),
  why: () => whyBox(linePic({ lo: 3.14, hi: 3.143, n: 3, dp: 3, w: 340, pts: [{ v: 3.14, lab: '3.14' }, { v: Math.PI, lab: 'π' }, { v: 22 / 7, lab: '22/7' }] }), 19, [
    fr(22, 7) + mx(' = 3.142857…') + ' and ' + mx('π = 3.141592…') + ' They differ in the third decimal place.',
    fr(22, 7) + ' is a fraction, so it is rational. ' + PI + ' is irrational: no fraction and no decimal that stops, such as 3.14, is equal to it.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    return pickOne(ctl, ctx, ['Yes. They are equal.', 'No. ' + PI + ' is exactly 3.14.', 'No. ' + fr(22, 7) + ' is a rational number that is close to <span class="cr-nw">' + PI + '.</span>'], 2, [
      'Compare the decimals one place at a time: ' + fr(22, 7) + mx(' = 3.142857…') + ' and ' + mx('π = 3.141592…'),
      'They are not equal, but check the reason. The decimal for ' + PI + ' never ends: ' + mx('π = 3.14159…') + ' What does that make 3.14?'
    ], () => 'No. ' + fr(22, 7) + mx(' = 3.1428…') + ' is a rational number close to ' + mx('π = 3.1415…') + ', and ' + PI + ' is irrational.', 'cr-three');
  }
},

/* 6: recurring decimal notation */ {
  from: TR,
  prompt: fr(4, 9) + ' ' + mx('= 0.4444…') + ' and the 4s never stop. Which is the correct way to write it?',
  why: () => whyBox(eqs([mx(fr(4, 9) + ' = 0.4444… = ') + rec('0.', '4'), mx('0.4 = ' + fr(4, 10)), mx('0.44 = ' + fr(44, 100))]), 14, [
    'The dot over the 4 says that the 4 repeats forever: ' + rec('0.', '4') + mx(' = 0.4444…'),
    '0.4 and 0.44 stop, so they are different numbers, a little less than ' + fr(4, 9, '.') + ' 0.45 is a little more.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    return pickOne(ctl, ctx, [mx('0.4'), mx('0.44'), rec('0.', '4'), mx('0.45')], 2, [
      '0.4 stops after one 4: it is ' + fr(4, 10, '.') + ' The 4s in ' + fr(4, 9) + ' never stop.',
      '0.44 stops after two 4s: it is ' + fr(44, 100, '.') + ' The 4s in ' + fr(4, 9) + ' never stop.',
      null,
      '0.45 is more than 0.4444…, and it has a 5 that never appears in it. Which choice shows that the 4 repeats forever?'
    ], () => rec('0.', '4') + ': the dot over the 4 shows that it repeats forever.', 'cr-four');
  }
},

/* 7: the diagonal of a unit square (target: the diagonal is 1 or 2) */ {
  from: IM,
  prompt: 'A square has sides of 1 m. About how long is its diagonal?',
  why: () => whyBox(sqPic({ side: '1 m', diag: '√2 m, about 1.41 m', say: 'A square with 1 metre sides. Its diagonal is the square root of 2 metres, about 1.41 metres' }), 12, [
    'The square drawn on the diagonal has twice the area of this one: 2 m². So the diagonal is ' + rt(2) + ' m.',
    mx('√2 = 1.414…') + ', so the diagonal is about 1.41 m: longer than one side, and shorter than the 2 m walk along two sides.'
  ]),
  build(stage, ctl, ctx) {
    const pic = (t, say) => stage.replaceChildren(h(sqPic({ side: '1 m', diag: t, say: 'A square with 1 metre sides. ' + say })));
    pic('?', 'Its diagonal is marked with a question mark');
    const c = pickOne(ctl, ctx, [mx('1 m'), mx('1.41 m'), mx('1.5 m'), mx('2 m')], 1, [
      'The diagonal is longer than a side. The square drawn on the diagonal has an area of 2 m², not 1 m².',
      null,
      'The square drawn on the diagonal has an area of 2 m², but ' + mx('1.5 × 1.5 = 2.25') + '. The diagonal is a little shorter than 1.5 m.',
      '2 m is the walk along two sides: one across and one up. The straight diagonal is shorter than that.'
    ], () => 'About 1.41 m. The diagonal of a 1 m square is ' + rt(2) + ' m, and ' + mx('√2 = 1.414…'), 'cr-four');
    const won = c.won;
    c.won = () => { won(); pic('√2 m, about 1.41 m', 'Its diagonal is the square root of 2 metres, about 1.41 metres'); };
    return c;
  }
},

/* 8: trapping a square root between two decimals */ {
  from: IR,
  prompt: mx('3.4² = 11.56') + ' and ' + mx('3.5² = 12.25') + '. ' + rt(12) + ' is between which two numbers?',
  why: () => whyBox(linePic(Object.assign({}, ROOT12, { band: 1, bandLab: '√12' })), 18, [
    mx('3.4² = 11.56') + ' is less than 12, and ' + mx('3.5² = 12.25') + ' is more than 12.',
    'So ' + rt(12) + ' is between 3.4 and 3.5. It is irrational, but it still has its own place on the number line.'
  ]),
  build(stage, ctl, ctx) {
    const pic = o => stage.replaceChildren(h(linePic(o)));
    pic(ROOT12);
    const c = pickOne(ctl, ctx, ['3.3 and 3.4', '3.4 and 3.5', '3.5 and 3.6', '5 and 7'].map(mx), 1, [
      mx('3.4² = 11.56') + ' is still less than 12, so ' + rt(12) + ' is more than 3.4.',
      null,
      mx('3.5² = 12.25') + ' is already more than 12, so ' + rt(12) + ' is less than 3.5.',
      'Half of 12 is 6, but a square root is not a half: ' + mx('6 × 6 = 36') + '. Use the two squares in the question.'
    ], () => 'Between 3.4 and 3.5. ' + mx('3.4² = 11.56') + ' is less than 12 and ' + mx('3.5² = 12.25') + ' is more than 12.', 'cr-four');
    const won = c.won;
    c.won = () => { won(); pic(Object.assign({}, ROOT12, { band: 1, bandLab: '√12' })); };
    return c;
  }
},

/* 9: a fraction with a denominator of 20 as a decimal */ {
  from: TR,
  prompt: 'Write ' + fr(9, 20) + ' as a decimal.',
  why: () => whyBox(stack(tilesPic([2, 2, 5], '20'), tilesPic([2, 2, 5, 5], '100')), 15, [
    mx('20 = ' + sup(2, 2) + ' × 5') + ' divides exactly into 100: ' + mx('20 × 5 = 100') + '.',
    'Multiply the numerator and the denominator by 5: ' + fr(9, 20) + mx(' = ') + fr(45, 100) + mx(' = 0.45') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, fr(9, 20) + ' ' + mx('='), ctx);
    return decCtl(ans, 0.45, (a, v) => {
      if (a.is(0.92) || a.is(9.2) || a.is(920)) return 'That writes the 9 and the 20 side by side. ' + fr(9, 20) + ' means ' + mx('9 ÷ 20') + '. Try writing it with a denominator of 100 first.';
      if (a.is(4.5)) return '4.5 is ' + mx('9 ÷ 2') + '. Dividing by 20 gives an answer ten times smaller than that.';
      if (a.is(0.9)) return '0.9 is ' + fr(9, 10, '.') + ' Twentieths are half the size of tenths.';
      if (a.is(45)) return fr(9, 20) + ' is 45 hundredths. Write 45 hundredths as a decimal.';
      if (v >= 1) return fr(9, 20) + ' is less than 1, so its decimal starts 0. Try writing it with a denominator of 100 first.';
      return null;
    }, 'Write ' + fr(9, 20) + ' with a denominator of 100: ' + mx('20 × 5 = 100') + '. Then write the hundredths as a decimal.',
    () => fr(9, 20) + mx(' = ') + fr(45, 100) + mx(' = 0.45') + '.');
  }
}
];

const SECTIONS = [[0, 'Level Check']];
