// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['rounding', 'decimal places', 'estimate', 'integer'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NEG = '−';
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="ro-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="ro-nw">' + f + after + '</span>' : f;
};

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


// A whole-number answer. pre: a symbol shown before the box (a typed copy of it, and commas, are ignored).
function makeAnswer(host, label, ctx, pre) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ro-in">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="8"></span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim().replace(/^\$\s*/, '').replace(/(\d),(?=\d{3})/g, '$1'); return /^\d+$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// A money answer in dollars and cents. 4.5, 4.50 and $4.50 are all read as 450 cents, so no number of decimal places is demanded.
function makeMoney(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ro-in"><span class="m">$</span>' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="9"></span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    cents: () => { const v = inp.value.trim().replace(/^\$\s*/, '').replace(/(\d),(?=\d{3})/g, '$1'); return /^(\d+(\.\d{1,2})?|\.\d{1,2})$/.test(v) ? Math.round(parseFloat(v) * 100) : NaN; },
    mark: c => inp.classList.add(c),
    set: c => { inp.value = c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2); },
    lock: () => { inp.disabled = true; }
  };
}

// Integer boxes inside a line of text: each {} in html becomes a box. A hyphen or a true minus sign makes a negative number.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer ro-blanks">' + html.replace(/\{\}/g, '<input class="ro-wide" type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = String(v).replace('-', NEG); }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
const WHOLE = 'Type a whole number in each box, using digits only.';

// A typed decimal. It is read as a number, so 0.5, .5 and 0.50 are the same answer: is(want) compares to within 0.000000001.
// When a prompt states the number of decimal places, compare text() instead: the digits as typed, with a zero before the point (4.0 stays 4.0).
// o: { pre, post: a symbol shown before or after the box (a typed copy of it is ignored), max: the most characters }
function makeDecimal(host, label, ctx, o) {
  o = o || {};
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ro-in">' + (o.pre ? '<span class="m">' + o.pre + '</span>' : '') +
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
  let s = '<line class="ro-ax" x1="' + (DX0 - 18) + '" y1="' + y + '" x2="' + (DX1 + 18) + '" y2="' + y + '"/>' +
    '<path class="ro-ar" d="M' + (DX0 - 11) + ' ' + (y - 6) + 'L' + (DX0 - 18) + ' ' + y + 'L' + (DX0 - 11) + ' ' + (y + 6) + '"/>' +
    '<path class="ro-ar" d="M' + (DX1 + 11) + ' ' + (y - 6) + 'L' + (DX1 + 18) + ' ' + y + 'L' + (DX1 + 11) + ' ' + (y + 6) + '"/>';
  const lab = o.lab || { 0: dec(o.lo, o.dp), [o.n]: dec(o.hi, o.dp) };
  for (let k = 0; k <= o.n; k++) {
    const big = o.big ? k % o.big === 0 : k === 0 || k === o.n, hf = o.half === k, t = big ? 10 : hf ? 13 : 6, xs = X(k).toFixed(1);
    s += '<line class="ro-tk' + (big ? '' : hf ? ' hf' : ' s') + '" x1="' + xs + '" y1="' + (y - t) + '" x2="' + xs + '" y2="' + (y + t) + '"/>';
    if (lab[k] != null) s += '<text class="ro-lb' + (o.hit === k ? ' hit' : hf && !big ? ' sm' : '') + '" x="' + xs + '" y="' + (y + 30) + '" text-anchor="middle">' + lab[k] + '</text>';
  }
  (o.pts || []).forEach(p => {
    const x = XV(p.v);
    s += '<circle class="ro-fx' + (p.cls ? ' ' + p.cls : '') + '" cx="' + x.toFixed(1) + '" cy="' + y + '" r="7"/>';
    if (Array.isArray(p.lab)) {
      const w = Math.max(String(p.lab[0]).length, String(p.lab[1]).length) * 4.6 + 4;
      s += '<g class="ro-sf"><text x="' + x.toFixed(1) + '" y="' + (y - 33) + '" text-anchor="middle">' + p.lab[0] + '</text><line x1="' + (x - w).toFixed(1) + '" y1="' + (y - 29) + '" x2="' + (x + w).toFixed(1) + '" y2="' + (y - 29) + '"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (y - 14) + '" text-anchor="middle">' + p.lab[1] + '</text></g>';
    } else if (p.lab) s += '<text class="ro-lb" x="' + x.toFixed(1) + '" y="' + (y - 16) + '" text-anchor="middle">' + p.lab + '</text>';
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
    s += '<path class="ro-zb" d="M' + X(z.a).toFixed(1) + ' ' + (y + 38) + 'v6H' + X(z.b).toFixed(1) + 'v-6"/>' +
      '<line class="ro-zg" x1="' + X(z.a).toFixed(1) + '" y1="' + (y + 44) + '" x2="' + DX0 + '" y2="' + (zy - 30) + '"/>' +
      '<line class="ro-zg" x1="' + X(z.b).toFixed(1) + '" y1="' + (y + 44) + '" x2="' + DX1 + '" y2="' + (zy - 30) + '"/>' + dlLine(z, zy);
    H = zy + 42;
    name += '. Underneath, the part ' + say(z);
  }
  return '<svg class="ro-svg" viewBox="0 0 480 ' + H + '" role="img" aria-label="' + name + '">' + s + '</svg>';
}
// A still line, for cards, Why? panels and bridges.
const dlPic = o => '<div class="ro-box' + (o.zoom ? ' zoomed' : '') + '">' + dlSvg(o) + '</div>';
// The line on a card: update(more) redraws it with changes.
function makeDL(host, o) {
  o = Object.assign({}, o);
  const box = h(dlPic(o));
  host.append(box);
  return { update(more) { Object.assign(o, more); box.className = 'ro-box' + (o.zoom ? ' zoomed' : ''); box.innerHTML = dlSvg(o); } };
}

const tapCtl = (rl, want, fb, win, more) => Object.assign({
  rl,
  check() { const k = rl.sel(); if (k === want) return true; rl.mark('bad'); return fb(k); },
  win,
  won() { rl.mark('good'); rl.lock(true); },
  solve() { rl.set(want); }
}, more);

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ro-wy"><div class="ro-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ro-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
// Lines used on more than one screen.
const SPRINT = { lo: 8, hi: 11, n: 30, big: 10, lab: { 0: '8', 10: '9', 20: '10', 30: '11' }, pts: [{ v: 9.58, lab: '9.58' }] };
const tenthsOf = (w, more) => Object.assign({ lo: w, hi: w + 1, n: 10, lab: { 0: String(w), 10: String(w + 1) } }, more);
const Z347 = tenthsOf(3, { lab: { 0: '3', 4: '3.4', 5: '3.5', 10: '4' }, zoom: { a: 4, b: 5, n: 10, lab: { 0: '3.4', 10: '3.5' }, pts: [{ v: 3.47, lab: '3.47' }] } });
const Z625 = tenthsOf(6, { lab: { 0: '6', 2: '6.2', 3: '6.3', 10: '7' }, zoom: { a: 2, b: 3, n: 10, lab: { 0: '6.2', 10: '6.3' }, pts: [{ v: 6.25, lab: '6.25' }] } });
const Z2449 = { lo: 2.4, hi: 2.5, n: 10, lab: { 0: '2.4', 4: '2.44', 5: '2.45', 10: '2.5' }, zoom: { a: 4, b: 5, n: 10, lab: { 0: '2.44', 10: '2.45' }, pts: [{ v: 2.449, lab: '2.449' }] } };
const L2449 = { lo: 2.4, hi: 2.5, n: 10, half: 5, lab: { 0: '2.4', 5: '2.45', 10: '2.5' }, pts: [{ v: 2.449, lab: '2.449' }] };
const withZoom = (L, more) => Object.assign({}, L, { zoom: Object.assign({}, L.zoom, more) });

const cards = [

/* 1 */ {
  prompt: 'A 100 m sprint is timed at 9.58 seconds. Which two whole numbers is 9.58 between?',
  sub: 'A stopwatch, a calculator and a price tag often show more digits than you need.',
  why: () => whyBox(dlPic(SPRINT), 26, [
    '9.58 is 9 whole ones and a bit more, so it is past 9.',
    'The bit more is less than 1, so it has not reached 10. It is between 9 and 10.'
  ]),
  then: {
    prompt: 'Which whole number is 9.58 closer to?',
    why: () => whyBox(dlPic(Object.assign({}, SPRINT, { lab: { 0: '8', 10: '9', 15: '9.5', 20: '10', 30: '11' }, half: 15, hit: 20 })), 26, [
      'Halfway between 9 and 10 is 9.5, and 9.58 is past halfway.',
      mx('10 − 9.58 = 0.42') + ' and ' + mx('9.58 − 9 = 0.58') + ', so 9.58 is closer to 10.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.dl.update({ lab: { 0: '8', 10: '9', 15: '9.5', 20: '10', 30: '11' }, half: 15 });
      const ch = makeChoices(ctl, [mx('9'), mx('10'), 'The same distance from both'], ctx);
      ch.wrap.classList.add('ro-three');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 1) return true;
          ch.mark(s, 'bad');
          if (s === 0) return '9.58 starts with a 9, but that only says it is past 9. Halfway between 9 and 10 is 9.5. Which side of halfway is the point on?';
          return 'The same distance from both would be exactly halfway, at 9.5. Is the point exactly there?';
        },
        win: () => '10. The point is past halfway, so it is closer to 10: only 0.42 away.',
        won() { ch.mark(1, 'good'); ch.lock(); p1.dl.update({ hit: 20 }); },
        solve() { ch.set([1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const dl = makeDL(stage, SPRINT);
    const bl = makeBlanks(ctl, '<span>9.58 is between</span>{}<span>and</span>{}', ctx, ['The whole number below 9.58', 'The whole number above 9.58']);
    return {
      dl,
      check() {
        const v = bl.vals(), a = Math.min(v[0], v[1]), b = Math.max(v[0], v[1]);
        if (a === 9 && b === 10) return true;
        bl.mark('bad');
        if (isNaN(a) || isNaN(b)) return WHOLE;
        if (a === 9 && b === 58) return '58 is the digits after the decimal point. They are 58 hundredths, a part of one whole, not the whole number 58.';
        if (a === 5 && b === 8) return '5 and 8 are the digits after the decimal point. Look at the whole-number part of 9.58, then at the next whole number along the line.';
        if (a === b) return 'The point is not on a whole number, so the two boxes need different numbers: one on each side of the point.';
        if (b - a > 1) return 'Those two are more than 1 apart. Choose the nearest whole number on each side of the point.';
        if (b <= 9) return 'The point is to the right of 9, so one of the numbers must be bigger than 9.58.';
        if (a >= 10) return 'The point is to the left of 10, so one of the numbers must be smaller than 9.58.';
        return 'Find the point on the line. Which labelled whole number is just to its left, and which is just to its right?';
      },
      win: () => '9 and 10. The time is more than 9 seconds and less than 10 seconds.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([9, 10]); },
      recap: () => '9.58 is between 9 and 10.'
    };
  }
},

/* 2 */ {
  prompt: 'Which two whole numbers is ' + fr(17, 5) + ' between?',
  sub: 'Each small step on the line is one fifth.',
  why: () => whyBox(dlPic({ lo: 0, hi: 5, n: 25, big: 5, lab: { 0: '0', 5: '1', 10: '2', 15: '3', 20: '4', 25: '5' }, pts: [{ v: 3.4, lab: [17, 5] }] }), 26, [
    '5 fifths make 1 whole, so 15 fifths make 3 and 20 fifths make 4.',
    '17 fifths is more than 15 fifths and less than 20 fifths: ' + fr(17, 5) + ' is between 3 and 4.'
  ]),
  build(stage, ctl, ctx) {
    const L = { lo: 0, hi: 5, n: 25, big: 5, lab: { 0: '0', 5: '1', 10: '2', 15: '3', 20: '4', 25: '5' } };
    const dl = makeDL(stage, L);
    const bl = makeBlanks(ctl, '<span>' + fr(17, 5) + ' is between</span>{}<span>and</span>{}', ctx, ['The whole number below', 'The whole number above']);
    return {
      check() {
        const v = bl.vals(), a = Math.min(v[0], v[1]), b = Math.max(v[0], v[1]);
        if (a === 3 && b === 4) return true;
        bl.mark('bad');
        if (isNaN(a) || isNaN(b)) return WHOLE;
        if (a === 17 && b === 18) return '17 is the numerator: it counts fifths, not wholes. How many fifths make 1 whole?';
        if (a === 5 && b === 17) return 'Those are the two numbers in the fraction. ' + fr(17, 5) + ' means 17 fifths. Count along the line: 5 fifths make 1, 10 fifths make 2.';
        if (a === 2 && b === 3) return '15 fifths make exactly 3, and 17 fifths is more than that.';
        if (a === 4 && b === 5) return '20 fifths make exactly 4, and 17 fifths is less than that.';
        if (a === b) return fr(17, 5) + ' is not a whole number, because 5 does not divide 17 exactly. Give the whole number on each side of it.';
        if (b - a > 1) return 'Those two are more than 1 apart. Choose the nearest whole number on each side.';
        return 'Count 17 small steps from 0. Every 5 steps reaches the next whole number.';
      },
      win: () => '3 and 4. 15 fifths make 3, with 2 fifths left over, so ' + fr(17, 5) + ' is a bit more than 3.',
      won() { bl.mark('good'); bl.lock(); dl.update({ pts: [{ v: 3.4, lab: [17, 5] }] }); },
      solve() { bl.set([3, 4]); }
    };
  }
},

/* 3 */ {
  prompt: 'Which two integers is ' + NEG + '2.3 between? Type them in the order they sit on the number line, from left to right.',
  why: () => whyBox(dlPic({ lo: -4, hi: 0, n: 40, big: 10, lab: { 0: NEG + '4', 10: NEG + '3', 20: NEG + '2', 30: NEG + '1', 40: '0' }, pts: [{ v: -2.3, lab: NEG + '2.3' }] }), 26, [
    NEG + '2.3 is 2.3 away from 0, on the left. That is 0.3 further from 0 than ' + NEG + '2.',
    'So it sits to the left of ' + NEG + '2 and to the right of ' + NEG + '3.'
  ]),
  build(stage, ctl, ctx) {
    const L = { lo: -4, hi: 0, n: 40, big: 10, lab: { 0: NEG + '4', 10: NEG + '3', 20: NEG + '2', 30: NEG + '1', 40: '0' } };
    const dl = makeDL(stage, L);
    const bl = makeBlanks(ctl, '{}<span class="m">&lt; ' + NEG + '2.3 &lt;</span>{}', ctx, ['The integer to the left of negative 2.3', 'The integer to the right of negative 2.3']);
    return {
      check() {
        const v = bl.vals(), a = v[0], b = v[1];
        if (a === -3 && b === -2) return true;
        bl.mark('bad');
        if (isNaN(a) || isNaN(b)) return 'Type an integer in each box. Use a minus sign for a negative number.';
        if (a === -2 && b === -3) return 'Those are the right two integers, but in the wrong order. Which of them is further left on the number line? Type that one first.';
        if ((a === -2 && b === -1) || (a === -1 && b === -2)) return NEG + '2.3 is 0.3 further from 0 than ' + NEG + '2. For a negative number, further from 0 means further left. Which side of ' + NEG + '2 is it on?';
        if (a >= 0 && b >= 0) return NEG + '2.3 is a negative number, so it is to the left of 0. Both integers are negative.';
        if (a === b) return NEG + '2.3 is not an integer, so the two boxes need different integers: one on each side of it.';
        if (Math.abs(b - a) > 1) return 'Those two are more than 1 apart. Choose the nearest integer on each side.';
        return 'Start at 0 and go left 2.3. Which integers do you stop between?';
      },
      win: () => NEG + '3 and ' + NEG + '2. ' + NEG + '2.3 is 0.3 to the left of ' + NEG + '2.',
      won() { bl.mark('good'); bl.lock(); dl.update({ pts: [{ v: -2.3, lab: NEG + '2.3' }] }); },
      solve() { bl.set([-3, -2]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Rounding</b> swaps a number for the nearest mark on a simpler scale.',
  sub: 'To the nearest whole number, 9.58 rounds to 10. A sprinter might say “about 10 seconds”.',
  show(stage) { stage.append(h(dlPic(Object.assign({}, SPRINT, { hit: 20 })))); }
},

/* 5 */ {
  prompt: 'Round 3.47 to 1 decimal place.',
  sub: 'The second line magnifies the part from 3.4 to 3.5.',
  why: () => whyBox(dlPic(withZoom(Z347, { half: 5, lab: { 0: '3.4', 5: '3.45', 10: '3.5' }, hit: 10 })), 22, [
    '3.47 is between 3.4 and 3.5. Halfway is 3.45, and 3.47 is past it.',
    'It is 0.03 from 3.5 and 0.07 from 3.4, so it rounds to 3.5.'
  ]),
  build(stage, ctl, ctx) {
    const dl = makeDL(stage, Z347);
    const ans = makeDecimal(ctl, '<span class="m">3.47 ≈</span>', ctx);
    return {
      check() {
        return gradeRound(ans, '3.5', 1, {
          own(t) {
            if (t === '3.4') return '3.4 keeps the first decimal digit and drops the rest. But look at the line: is 3.47 closer to 3.4 or to the next tenth?';
            if (t === '3.47') return 'That is the number you started with. It has 2 decimal places, and the answer needs 1.';
            if (t === '4') return '4 is a whole number, and 3.47 is not even past halfway to it. One decimal place means the nearest tenth: the ends of the magnified line.';
            if (t === '3.6') return '3.47 is between 3.4 and 3.5, so it cannot round to 3.6.';
          },
          hint: 'Choose between the two ends of the magnified line. Which one is the point closer to?'
        });
      },
      win: () => '3.5. The point is past halfway between 3.4 and 3.5, so 3.5 is nearer.',
      won() { ans.mark('good'); ans.lock(); dl.update(withZoom(Z347, { hit: 10 })); },
      solve() { ans.set('3.5'); }
    };
  }
},

/* 6 */ {
  prompt: 'Round 6.25 to 1 decimal place.',
  sub: 'This time the point is exactly halfway between two tenths.',
  why: () => whyBox(dlPic(withZoom(Z625, { hit: 10 })), 22, [
    '6.25 is 0.05 from 6.2 and 0.05 from 6.3, so neither is nearer.',
    'Everyone needs to get the same answer, so the agreed rule is that halfway rounds up: 6.3.'
  ]),
  build(stage, ctl, ctx) {
    const dl = makeDL(stage, Z625);
    const ans = makeDecimal(ctl, '<span class="m">6.25 ≈</span>', ctx);
    return {
      check() {
        return gradeRound(ans, '6.3', 1, {
          own(t) {
            if (t === '6.2') return 'The point is exactly halfway, so neither tenth is nearer. When that happens, the agreed rule is to round up.';
            if (t === '6.25') return 'That is the number you started with. It has 2 decimal places, and the answer needs 1.';
            if (t === '6') return '6 is the nearest whole number. One decimal place means the nearest tenth.';
            if (t === '7') return '6.25 is much closer to 6 than to 7, and the question asks for the nearest tenth, not the nearest whole number.';
          },
          hint: 'Choose between the two ends of the magnified line. The point is exactly halfway, so use the rule for halfway.'
        });
      },
      win: () => '6.3. Exactly halfway rounds up. That is why a next digit of 5 rounds up.',
      won() { ans.mark('good'); ans.lock(); dl.update(withZoom(Z625, { hit: 10 })); },
      solve() { ans.set('6.3'); }
    };
  }
},

/* 7 */ {
  prompt: 'Round 2.449 to 2 decimal places.',
  sub: 'The second line magnifies the part from 2.44 to 2.45.',
  why: () => whyBox(dlPic(withZoom(Z2449, { hit: 10 })), 22, [
    '2.449 is between 2.44 and 2.45. The next digit after the second decimal place is 9, which is 5 or more.',
    'It is 0.001 from 2.45 and 0.009 from 2.44, so it rounds to 2.45.'
  ]),
  then: {
    prompt: 'Now round 2.449 to 1 decimal place.',
    sub: 'The line shows 2.4 to 2.5, with a dashed mark halfway.',
    why: () => whyBox(dlPic(Object.assign({}, L2449, { hit: 0 })), 26, [
      'Start again from 2.449. It is just below 2.45, which is halfway between 2.4 and 2.5.',
      'It is 0.049 from 2.4 and 0.051 from 2.5, so it rounds to 2.4. Rounding 2.45 again would give 2.5, which is further away.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.dl.update(Object.assign({ zoom: null, hit: null }, L2449));
      const ans = makeDecimal(ctl, '<span class="m">2.449 ≈</span>', ctx);
      return {
        check() {
          return gradeRound(ans, '2.4', 1, {
            own(t) {
              if (t === '2.5') return 'That is what you get by rounding 2.45 again. Go back to 2.449 itself: is it past the halfway mark between 2.4 and 2.5, or just before it?';
              if (t === '2.45') return 'That is 2 decimal places, from the last question. This question asks for 1.';
              if (t === '2.449') return 'That is the number you started with. The answer needs 1 decimal place.';
              if (t === '2') return '2 is the nearest whole number. One decimal place means the nearest tenth.';
            },
            hint: 'Choose between the two ends of the line. Look at where the point is compared with the halfway mark.'
          });
        },
        win: () => '2.4. Always round from the original number. 2.449 is just below halfway, so it is nearer to 2.4.',
        won() { ans.mark('good'); ans.lock(); p1.dl.update({ hit: 0 }); },
        solve() { ans.set('2.4'); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const dl = makeDL(stage, Z2449);
    const ans = makeDecimal(ctl, '<span class="m">2.449 ≈</span>', ctx);
    return {
      dl,
      check() {
        return gradeRound(ans, '2.45', 2, {
          own(t) {
            if (t === '2.44') return '2.44 keeps two decimal digits and drops the 9. Look at the magnified line: is the point closer to 2.44 or to the next hundredth?';
            if (t === '2.449') return 'That is the number you started with. It has 3 decimal places, and the answer needs 2.';
            if (t === '2.4' || t === '2.5') return 'That has 1 decimal place. Two decimal places means the nearest hundredth: the ends of the magnified line.';
            if (t === '2.50') return '2.449 is between 2.44 and 2.45, so choose one of those two.';
          },
          hint: 'Choose between the two ends of the magnified line. Which one is the point closer to?'
        });
      },
      win: () => '2.45. The next digit is 9, so the point is almost at 2.45.',
      won() { ans.mark('good'); ans.lock(); dl.update(withZoom(Z2449, { hit: 10 })); },
      solve() { ans.set('2.45'); },
      recap: () => '2.449 rounded to 2 decimal places is 2.45.'
    };
  }
},

/* 8 */ {
  prompt: 'Round 3.96 to 1 decimal place.',
  why: () => whyBox(dlPic(tenthsOf(3, { lab: { 0: '3', 9: '3.9', 10: '4' }, zoom: { a: 9, b: 10, n: 10, lab: { 0: '3.9', 10: '4.0' }, hit: 10, pts: [{ v: 3.96, lab: '3.96' }] } })), 22, [
    '3.96 is 0.04 from 4 and 0.06 from 3.9, so it rounds up. The tenth after 3.9 is 4.0.',
    'Writing 4.0 shows the number was rounded to the nearest tenth. Writing 4 would say it was only rounded to the nearest whole number.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, '<span class="m">3.96 ≈</span>', ctx);
    return {
      check() {
        return gradeRound(ans, '4.0', 1, {
          own(t) {
            if (t === '3.9') return '3.9 keeps the first decimal digit and drops the 6. But 3.96 is past halfway between 3.9 and the next tenth.';
            if (t === '3.10' || t === '3.1') return 'The tenth after 3.9 is not 3.10. Ten tenths make a whole, so 9 tenths and 1 more tenth carries into the ones.';
            if (t === '3.96') return 'That is the number you started with. It has 2 decimal places, and the answer needs 1.';
            if (t === '3.97') return 'One decimal place means the nearest tenth. 3.96 is between 3.9 and the next tenth after it.';
          },
          hint: '3.96 is between 3.9 and the next tenth. Which is it closer to, and how do you write that with exactly 1 decimal place?'
        });
      },
      win: () => '4.0. The 9 tenths round up to 10 tenths, which is 1 whole. The 0 stays to show the answer is correct to 1 decimal place.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('4.0'); }
    };
  }
},

/* 9 */ {
  prompt: 'Round 0.0683 to 2 decimal places.',
  why: () => whyBox(dlPic({ lo: 0.06, hi: 0.07, n: 10, half: 5, hit: 10, lab: { 0: '0.06', 5: '0.065', 10: '0.07' }, pts: [{ v: 0.0683, lab: '0.0683' }] }), 26, [
    'Two decimal places is hundredths: 0.0683 is between 0.06 and 0.07.',
    'The next digit is 8, which is 5 or more, so it is past halfway (0.065) and rounds up to 0.07.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, '<span class="m">0.0683 ≈</span>', ctx);
    return {
      check() {
        return gradeRound(ans, '0.07', 2, {
          own(t) {
            if (t === '0.06') return '0.06 keeps two decimal digits and drops the rest. Look at the next digit, the third decimal place. Is it 5 or more?';
            if (t === '0.068') return '0.068 has 3 decimal places. The zero after the point counts as a decimal place too.';
            if (t === '0.1') return '0.1 has 1 decimal place. Two decimal places means the nearest hundredth.';
            if (t === '0.0683') return 'That is the number you started with. It has 4 decimal places, and the answer needs 2.';
            if (t === '0.7' || t === '0.70') return '0.7 is ten times too big. Keep the zero in the first decimal place: the number is between 0.06 and the next hundredth.';
            if (t === '0.68') return '0.68 is about ten times too big. The zero straight after the point is the first decimal place, and it stays.';
          },
          hint: '0.0683 is between 0.06 and the next hundredth. The third decimal place tells you which is closer.'
        });
      },
      win: () => '0.07. The third decimal place is 8, so the hundredths digit goes up from 6 to 7.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('0.07'); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Decimal places</b> are the digits after the decimal point. To round, look at the next digit: <b>5 or more rounds up, 4 or less stays</b>.',
  sub: '3.47 to 1 decimal place: the next digit is 7, so it rounds up to 3.5. Look at that one digit only, and always start from the original number.',
  show(stage) { stage.append(h(dlPic({ lo: 3.4, hi: 3.5, n: 10, half: 5, hit: 10, lab: { 0: '3.4', 5: '3.45', 10: '3.5' }, pts: [{ v: 3.47, lab: '3.47' }] }))); }
},

/* 11 */ {
  prompt: 'A calculator shows 12.3456 for a price in dollars. Round it to the nearest cent.',
  why: () => whyBox(dlPic({ lo: 12.34, hi: 12.35, n: 10, half: 5, hit: 10, lab: { 0: '$12.34', 5: '', 10: '$12.35' }, pts: [{ v: 12.3456, lab: '12.3456' }] }), 26, [
    'A cent is a hundredth of a dollar, so the nearest cent means 2 decimal places.',
    'The next digit is 5, so round up: 12.3456 is 0.0044 from 12.35 and 0.0056 from 12.34.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeMoney(ctl, 'To the nearest cent:', ctx);
    return {
      check() {
        const c = ans.cents();
        if (c === 1235) return true;
        ans.mark('bad');
        if (isNaN(c)) return 'Type the amount in dollars and cents, like 3.20. Cents are the first two decimal places.';
        if (c === 1234) return '$12.34 drops the extra digits. Look at the digit after the cents, the third decimal place. Is it 5 or more?';
        if (c === 1230) return '$12.30 is the nearest 10 cents. The nearest cent keeps two decimal places.';
        if (c === 1200) return '$12 is the nearest dollar. The nearest cent keeps two decimal places.';
        if (c === 1240) return '$12.40 is further away than it needs to be. The nearest cent is one of the two cents either side of 12.3456.';
        if (c === 1236) return '12.3456 is between $12.34 and the next cent. Look at one digit only: the third decimal place.';
        return '12.3456 is between $12.34 and the next cent. The third decimal place tells you which is closer.';
      },
      win: () => '$12.35. Cents are 2 decimal places, and the next digit is 5, so round up.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(1235); }
    };
  }
},

/* 12 */ {
  prompt: 'A wall needs 3.2 tins of paint. Paint is sold in whole tins. How many tins should you buy?',
  why: () => whyBox(dlPic(tenthsOf(3, { hit: 10, pts: [{ v: 3.2, lab: '3.2' }] })), 26, [
    '3.2 is closer to 3 than to 4, so by the rounding rule it would be 3.',
    'But 3 tins would leave 0.2 of a tin of wall unpainted. The context says round up: 4 tins.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Tins to buy:', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 4) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Paint is sold in whole tins, so type a whole number.';
        if (v === 3) return '3 is the nearest whole number, but 3 tins would leave part of the wall unpainted. What does the painter need?';
        if (v < 3) return 'That is less than the wall needs. The wall takes more than 3 tins.';
        return 'That is more tins than you need. The wall takes a little more than 3 tins.';
      },
      win: () => '4 tins. Rounding to the nearest would give 3, but that is not enough paint. Here the context says round up.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(4); }
    };
  }
},

/* 13 */ {
  prompt: 'Pens cost $3 each and you have $20. A calculator gives ' + mx('20 ÷ 3 = 6.67') + ' to 2 decimal places. How many pens can you buy?',
  why: () => whyBox(dlPic(tenthsOf(6, { hit: 0, pts: [{ v: 6.67, lab: '6.67' }] })), 26, [
    '6.67 is closer to 7, but 7 pens cost ' + mx('7 × $3 = $21') + ', which is more than $20.',
    '6 pens cost ' + mx('6 × $3 = $18') + '. The $2 left over is not enough for another pen, so the context says round down.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Pens:', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 6) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'You can only buy whole pens, so type a whole number.';
        if (v === 7) return '7 is the nearest whole number to 6.67, but work out what 7 pens cost at $3 each. Do you have enough?';
        if (v > 7) return 'That many pens costs much more than $20.';
        return 'You can afford more pens than that. How much do you have left after buying them?';
      },
      win: () => '6 pens. They cost $18. A seventh pen would take the total to $21, so here the context says round down.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(6); }
    };
  }
},

/* 14 */ {
  prompt: 'Quotes for a renovation add up to $18,462. For a rough budget, round this to the nearest $100.',
  why: () => whyBox(dlPic({ lo: 18400, hi: 18500, n: 10, half: 5, hit: 10, lab: { 0: '18,400', 5: '18,450', 10: '18,500' }, pts: [{ v: 18462, lab: '18,462' }] }), 26, [
    '$18,462 is between $18,400 and $18,500. Halfway is $18,450, and 18,462 is past it.',
    'The tens digit is 6, which is 5 or more, so round up to $18,500. It is $38 away, and $18,400 is $62 away.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'To the nearest $100:', ctx, '$');
    return {
      check() {
        const v = ans.value();
        if (v === 18500) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number of dollars, using digits only.';
        if (v === 18400) return '$18,400 keeps the hundreds digit and drops the rest. Look at the next digit, the tens. Is it 5 or more?';
        if (v === 18460) return '$18,460 is the nearest $10. The nearest $100 ends in two zeros.';
        if (v === 18000) return '$18,000 is the nearest $1,000. The nearest $100 keeps the hundreds digit, or moves it up by one.';
        if (v === 18462) return 'That is the amount you started with. The nearest $100 ends in two zeros.';
        if (v === 19000) return '$19,000 is too far. $18,462 is between $18,400 and the next hundred.';
        if (v === 185 || v === 184) return 'Keep the place value: the answer is still about eighteen thousand dollars, so fill the last two places with zeros.';
        if (v % 100 !== 0) return 'The nearest $100 ends in two zeros.';
        return '$18,462 is between $18,400 and the next hundred. The tens digit tells you which is closer.';
      },
      win: () => '$18,500. The tens digit is 6, so the hundreds round up. For a rough budget, the nearest $100 is accurate enough.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('18,500'); }
    };
  }
},

/* 15 */ {
  prompt: 'A calculator gives ' + mx('4.8 × 21.3 = 1022.4') + '. To check, estimate: round 4.8 to 5 and 21.3 to 20. What is ' + mx('5 × 20') + '?',
  why: () => whyBox(dlPic({ lo: 0, hi: 25, n: 25, big: 5, lab: { 0: '0', 5: '5', 10: '10', 15: '15', 20: '20', 25: '25' }, pts: [{ v: 4.8, lab: '4.8' }, { v: 21.3, lab: '21.3', cls: 'p2' }] }), 26, [
    '4.8 is close to 5 and 21.3 is close to 20. Those are easy numbers to multiply.',
    mx('5 × 20 = 100') + ', so the exact answer should be somewhere near 100.'
  ]),
  then: {
    prompt: 'Your estimate is 100. The calculator answer of 1022.4 is:',
    why: () => whyBox(dlPic({ lo: 0, hi: 1100, n: 11, lab: { 0: '0', 1: '100', 10: '1000', 11: '' }, pts: [{ v: 102.24, lab: '102.24' }, { v: 1022.4, lab: '1022.4', cls: 'p2' }] }), 26, [
      '1022.4 is about 10 times the estimate of 100, so a decimal point was put in the wrong place.',
      'The exact answer is ' + mx('4.8 × 21.3 = 102.24') + ', which is close to 100.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ch = makeChoices(ctl, ['about right', 'about 10 times too big', 'about 10 times too small'], ctx);
      ch.wrap.classList.add('ro-three');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 1) return true;
          ch.mark(s, 'bad');
          if (s === 0) return 'An estimate should be close to the exact answer. Compare the sizes: 100 is in the hundreds. What about 1022.4?';
          return 'Too small would mean the calculator answer is less than the estimate. Which is bigger, 1022.4 or 100?';
        },
        win: () => 'About 10 times too big. A decimal point was keyed in the wrong place: the exact answer is 102.24.',
        won() { ch.mark(1, 'good'); ch.lock(); },
        solve() { ch.set([1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, '<span class="m">5 × 20 =</span>', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 100) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 25) return '25 is 5 + 20. The estimate multiplies the two rounded numbers.';
        if (v === 1000) return '5 × 2 is 10, and 20 is 10 times as big as 2. So how big is 5 × 20?';
        if (v === 10) return '10 is 5 × 2. The second number is 20, which is 10 times as big as 2.';
        if (v === 1022) return 'That is the calculator answer. Work out the easy multiplication yourself: 5 lots of 20.';
        return 'Count in twenties five times: 20, 40, 60, and so on.';
      },
      win: () => '100. So 4.8 × 21.3 should be close to 100.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(100); },
      recap: () => 'Estimate: ' + mx('4.8 × 21.3 ≈ 5 × 20 = 100') + '. Calculator: 1022.4.'
    };
  }
},

/* 16 */ {
  prompt: 'Three students round 7.449 to 1 decimal place. Agree or disagree with each one.',
  why: () => whyBox(dlPic({ lo: 7.4, hi: 7.5, n: 10, half: 5, hit: 0, lab: { 0: '7.4', 5: '7.45', 10: '7.5' }, pts: [{ v: 7.449, lab: '7.449' }] }), 26, [
    '7.449 is just below 7.45, the halfway mark. It is 0.049 from 7.4 and 0.051 from 7.5, so it rounds to 7.4.',
    'Rounding twice (7.449 to 7.45 to 7.5) pushes the number past halfway. Always round once, from the original number.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“7.4. The next digit is 4, so it stays.”', agree: true,
        hint: 'For 1 decimal place, the next digit is the second decimal place. What is it in 7.449?', why: 'One digit decides: the 4 in the second decimal place.' },
      { who: who[1], say: '“7.5. 7.449 rounds to 7.45, and 7.45 rounds to 7.5.”', agree: false,
        hint: 'Is 7.449 more or less than 7.45, the halfway mark between 7.4 and 7.5?', why: 'Rounding twice moves the number past halfway. Round once, from 7.449.' },
      { who: who[2], say: '“7.4. On the number line 7.449 is closer to 7.4 than to 7.5.”', agree: true,
        hint: 'Halfway between 7.4 and 7.5 is 7.45. Which side of it is 7.449 on?', why: '7.449 is 0.049 from 7.4 and 0.051 from 7.5.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ava and Cam have it: 7.4. Look only at the next digit, and never round twice.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Between which whole numbers?'], [4, 'Decimal places'], [10, 'What suits the context?'], [14, 'Estimate to check'], [15, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Rounding swaps a number for a nearby one that is simpler to use.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('3.47') + '<span>Rounding picks the nearest mark on a simpler scale: 3.47 is nearer to 3.5 than to 3.4.</span></li>' +
    '<li>' + art('2.449') + '<span>Look only at the next digit, and never round twice: 2.449 to 1 decimal place is 2.4, not 2.5.</span></li>' +
    '<li>' + art('4.0') + '<span>Keep a final zero if the accuracy asks for it: 3.96 to 1 decimal place is 4.0.</span></li>' +
    '<li>' + art('3.2') + '<span>The context can decide: round up for 3.2 tins of paint, and round down for the pens you can afford.</span></li></ul>'));
}
