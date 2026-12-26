// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['percentage', 'simplest form'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"10b": [1, 2, 0], "12": [1, 0, 2]};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const commas = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
// Money is kept in cents so that $4.50 + $2.25 is exact.
const dollars = c => '$' + (c % 100 === 0 ? commas(c / 100) : (c / 100).toFixed(2));
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="oa-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="oa-nw">' + f + after + '</span>' : f;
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

// A whole-number answer. pre: a symbol shown in front of the box, such as $. post: a unit after it, such as %.
// value() is the whole number, or NaN. raw() is what was typed without a $, a % or a unit, so a card can name a decimal typed here.
function makeAnswer(host, label, ctx, pre, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="oa-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="7">' + (post ? '<span class="oa-u">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const raw = () => inp.value.trim().replace(/^\$\s*/, '').replace(/\s*(%|[a-z]+)$/i, '').replace(/(\d),(?=\d{3})/g, '$1').trim();
  return {
    raw,
    value: () => { const v = raw().replace(/\.0+$/, ''); return /^\d+$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const WHOLE = 'Type a whole number, using digits only.';
const pct = (host, label, ctx) => makeAnswer(host, label, ctx, '', '%');

// Whole-number boxes inside a line of text: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer oa-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
// A fraction typed as two boxes: numerator over denominator.
const FBX = '<span class="oa-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
// "a/b = ?/d" with one box. miss: 'top' or 'bot'.
const fixedFr = (a, b) => '<span class="oa-fbx"><span class="m">' + a + '</span><i></i><span class="m">' + b + '</span></span>';
const missFr = (known, miss) => '<span class="oa-fbx">' + (miss === 'top' ? '{}' : '<span class="m">' + known + '</span>') + '<i></i>' + (miss === 'bot' ? '{}' : '<span class="m">' + known + '</span>') + '</span>';
const EQ = '<span class="m">=</span>';
const SWAP = 'The two numbers are the wrong way round. The part goes on top, as the numerator, and the whole goes underneath.';

// Marks a fraction typed as two boxes. want: [a, b], exact. o: { own(a, b): this card's feedback, equal: feedback for an equal fraction
// that is not the one wanted, hint: the fallback }
function gradeFrac(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (a === want[0] && b === want[1]) return true;
  if (b === 0) { bl.mark('bad', [1]); return 'The denominator counts the equal parts in the whole. It cannot be 0.'; }
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0]) return SWAP;
  if (a * want[1] === b * want[0] && o.equal) return o.equal;
  return o.hint;
}

// A percent bar: the amount along the top, the percentage underneath. Yellow is a known amount; blue is the number to find.
// In this lesson the bar is mostly used the other way round from percentage-of-an-amount: the amounts are known and the
// percentage under the end of the shaded part is a blue ?% (ask: true).
// o: { total: the whole amount (cents, or a count), fmt: amount -> text, lo, hi: the percentages at the two ends (default 0 and 100;
//      hi: 150 makes room for an amount bigger than the whole), step: a tick every `step` per cent (default 10; 100 draws none),
//      pieces: [{ pct, lab, off }] pieces from the left end, each with a label inside; off = not shaded,
//      top: text above the shaded part ('?' is blue), ask: true puts ?% under the end of the shaded part in place of its percentage,
//      ends: false hides the amount at the right-hand end, noPct: true hides the shaded percentage,
//      marks: [{ pct, top: text above, bot: text below }] }
function barG(o) {
  const lo = o.lo || 0, hi = o.hi == null ? 100 : o.hi, step = o.step || 10;
  const X = p => 30 + (p - lo) / (hi - lo) * 420, y = 40, H = 42;
  let s = '<rect class="oa-bg" x="30" y="' + y + '" width="420" height="' + H + '"/>', at = lo, on = lo, lines = '';
  (o.pieces || []).forEach(pc => {
    const x0 = X(at), x1 = X(at + pc.pct);
    if (!pc.off) { s += '<rect class="oa-on" x="' + x0.toFixed(2) + '" y="' + y + '" width="' + (x1 - x0).toFixed(2) + '" height="' + H + '"/>'; on = at + pc.pct; }
    if (pc.lab && x1 - x0 >= pc.lab.length * 6.6 + 5) s += '<text class="oa-in' + (pc.off ? ' off' : '') + '" x="' + ((x0 + x1) / 2).toFixed(2) + '" y="' + (y + H / 2 + 4.5) + '" text-anchor="middle">' + pc.lab + '</text>';
    at += pc.pct;
    if (at < hi && !pc.off) lines += '<line class="oa-pb" x1="' + x1.toFixed(2) + '" y1="' + y + '" x2="' + x1.toFixed(2) + '" y2="' + (y + H) + '"/>';
  });
  for (let p = lo + step; p < hi; p += step) s += '<line class="oa-t" x1="' + X(p).toFixed(2) + '" y1="' + y + '" x2="' + X(p).toFixed(2) + '" y2="' + (y + H) + '"/>';
  s += lines + '<rect class="oa-o" x="30" y="' + y + '" width="420" height="' + H + '" rx="3"/>';
  (o.marks || []).forEach(m => {
    const x = X(m.pct).toFixed(2);
    if (m.top) s += '<line class="oa-tk" x1="' + x + '" y1="' + (y - 6) + '" x2="' + x + '" y2="' + y + '"/><text class="oa-al" x="' + x + '" y="' + (y - 10) + '" text-anchor="middle">' + m.top + '</text>';
    if (m.bot) s += '<line class="oa-tk" x1="' + x + '" y1="' + (y + H) + '" x2="' + x + '" y2="' + (y + H + 6) + '"/><text class="oa-pl" x="' + x + '" y="' + (y + H + 19) + '" text-anchor="middle">' + m.bot + '</text>';
  });
  // The percentage under the end of the shaded part. An end label that it would touch is left out.
  const shown = on > lo && on < hi && !o.noPct, xo = X(on);
  if (!(shown && xo - 30 < 36)) s += '<text class="oa-pl" x="30" y="' + (y + H + 19) + '" text-anchor="middle">' + lo + '%</text>';
  if (!(shown && 450 - xo < 40)) s += '<text class="oa-pl" x="450" y="' + (y + H + 19) + '" text-anchor="middle">' + hi + '%</text>';
  if (shown) s += '<text class="oa-pl ' + (o.ask ? 'q' : 'b') + '" x="' + xo.toFixed(2) + '" y="' + (y + H + (o.ask ? 21 : 19)) + '" text-anchor="middle">' + (o.ask ? '?%' : on + '%') + '</text>';
  if (o.ends !== false) s += '<text class="oa-al" x="452" y="' + (y - 10) + '" text-anchor="end">' + o.fmt(o.total * hi / 100) + '</text>';
  if (o.top && on > lo) {
    const a = X(lo), b = X(on), cx = Math.max((a + b) / 2, 30 + String(o.top).length * 4);
    s += '<path class="oa-br" d="M' + (a + 1).toFixed(2) + ' ' + (y - 3) + 'v-4H' + (b - 1).toFixed(2) + 'v4"/>' +
      '<text class="oa-al' + (o.top === '?' ? ' q' : '') + '" x="' + cx.toFixed(2) + '" y="' + (y - 12) + '" text-anchor="middle">' + o.top + '</text>';
  }
  return s;
}
const barSay = o => 'A bar for ' + (o.say || o.fmt(o.total)) + ', marked from ' + (o.lo || 0) + ' per cent to ' + (o.hi == null ? 100 : o.hi) + ' per cent';
const barSvg = o => '<svg class="oa-bar" viewBox="0 0 480 108" role="img" aria-label="' + barSay(o) + '">' + barG(o) + '</svg>';
const barPic = o => '<div class="oa-barbox">' + barSvg(o) + '</div>';

// A bar on a card: set() changes what it shows.
function makeBar(host, o) {
  const box = h('<div class="oa-barbox"></div>');
  const draw = () => { box.innerHTML = barSvg(o); };
  draw();
  host.append(box);
  return {
    set(o2) { o = Object.assign({}, o, o2); draw(); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="oa-wy"><div class="oa-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="oa-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
const rep = (n, pc) => Array.from({ length: n }, () => Object.assign({}, pc));
const unit = u => v => v + ' ' + u;
// A decimal typed in a percentage box: part ÷ whole, not yet out of 100.
const isDec = (raw, want) => /\./.test(raw) && Math.abs(parseFloat(raw) - want / 100) < 1e-9;
const DEC = 'That is the part divided by the whole, as a decimal. A percentage is a number out of 100: how many hundredths is your decimal?';
const NOT_PCT = (n, things, whole) => n + ' is the number of ' + things + '. ' + n + '% would mean ' + n + ' out of 100, and ' + whole + '.';
const OVER = whole => 'More than 100% would be more than the whole ' + whole + '. This amount is only part of it.';

// The total is in the label over the shaded part: an amount at the right-hand end would sit on top of the bracket.
const MIA = { total: 20, fmt: unit('questions'), step: 5, ends: false };    // one tick for each question
const MIA_ASK = Object.assign({ pieces: [{ pct: 90 }], top: 'Mia: 18 out of 20', ask: true }, MIA);
const MIA_DONE = Object.assign({}, MIA_ASK, { ask: false });
const LEO = { total: 50, fmt: unit('questions'), step: 2, ends: false };
const LEO_ASK = Object.assign({ pieces: [{ pct: 80 }], top: 'Leo: 40 out of 50', ask: true }, LEO);
const LEO_DONE = Object.assign({}, LEO_ASK, { ask: false });
const DISCO = { total: 20, fmt: unit('students'), step: 5, pieces: [{ pct: 55 }], top: '11' };
const BOOK = { total: 25, fmt: unit('chapters'), step: 4, pieces: [{ pct: 48 }], top: '12' };   // one tick for each chapter
const PARK = { total: 40, fmt: unit('spaces'), step: 25, pieces: [{ pct: 75 }], top: '30' };     // cut into quarters
const PARK_DONE = Object.assign({}, PARK, { pieces: rep(3, { pct: 25, lab: '10' }).concat([{ pct: 25, lab: '10', off: true }]) });
const BUS = { total: 150, fmt: unit('students'), step: 100, pieces: [{ pct: 30 }], top: '45' };
const BUS_TENTHS = { step: 10, pieces: rep(3, { pct: 10, lab: '15' }) };                         // 150 students in tenths of 15
const SAVE = { total: 8000, fmt: dollars, step: 100, pieces: [{ pct: 60 }], top: '$48' };
const HIKE = { total: 300, fmt: () => '5 hours', say: 'the 5-hour hike', step: 100, pieces: [{ pct: 15 }], top: '45 min' };
const HIKE_DONE = Object.assign({}, HIKE, { fmt: () => '300 min' });
const WALK = { total: 25, fmt: unit('students'), step: 100, pieces: [{ pct: 40, lab: '10 walk' }, { pct: 60, lab: '15 do not walk', off: true }] };
const SITE = { total: 5, fmt: unit('ha'), step: 20, pieces: [{ pct: 40 }], top: '2 ha' };       // one part for each hectare
const VOTE = { total: 300, fmt: unit('students'), step: 100 };
const FUND = { total: 20000, fmt: dollars, hi: 150, step: 150, ends: false, marks: [{ pct: 100, bot: '100%' }] };   // room past the $200 target
const SHOTS = { total: 28, fmt: unit('shots'), step: 100, pieces: [{ pct: 75 }], top: '21 goals' };
const QUARTERS = lab => rep(3, { pct: 25, lab }).concat([{ pct: 25, lab, off: true }]);

const cards = [

/* 1 */ {
  prompt: 'Mia scores 18 out of 20 on a quiz. Leo scores 40 out of 50 on a longer quiz. Who did better? Start with Mia: 18 out of 20 is how many out of 100?',
  sub: 'Scores out of different totals are hard to compare. Out of 100, they are easy.',
  why: () => whyBox(barPic(MIA_DONE), 26, [
    'Mia’s score is ' + fr(18, 20, '.') + ' Each question is ' + mx('100 ÷ 20 = 5') + ' hundredths of the quiz.',
    mx('18 × 5 = 90') + ', so ' + fr(18, 20) + ' = ' + fr(90, 100, ',') + ' which is 90%.'
  ]),
  then: {
    prompt: 'Now Leo: 40 out of 50 is how many out of 100?',
    why: () => whyBox('<div class="oa-two">' + barPic(MIA_DONE) + barPic(LEO_DONE) + '</div>', 24, [
      mx('50 × 2 = 100') + ', so ' + fr(40, 50) + ' = ' + fr(80, 100, ',') + ' which is 80%.',
      'Out of 100 the two scores can be compared: 90 is more than 80. Counting marks alone (40 against 18) ignores how long each quiz was.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = makeBar(p1.two, LEO_ASK);
      const bl = makeBlanks(ctl, fixedFr(40, 50) + EQ + missFr(100, 'top'), ctx, ['The missing numerator']);
      const mult = 'What was 50 multiplied by to make 100? Multiply the numerator by the same number.';
      return {
        check() {
          const v = bl.vals()[0];
          if (v === 80) return true;
          bl.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 90) return '90 is 40 + 50. The denominator went up by 50, but adding 50 to the numerator does not keep the fraction equal. ' + mult;
          if (v === 40) return 'The parts are now smaller, so the same score needs more than 40 of them. ' + mult;
          if (v === 50) return '50 is how much the denominator went up, from 50 to 100. Think of multiplying instead. ' + mult;
          if (v === 2) return '2 is what 50 is multiplied by to make 100. Multiply the numerator by 2 as well.';
          if (v > 100) return 'That is more than 100 out of 100. Leo’s 40 out of 50 is less than the whole quiz.';
          return mult;
        },
        win: () => '80. Leo has 80 out of 100, which is 80%, and Mia has 90%. Mia did better: 90% beats 80%, even though 40 is more than 18.',
        won() { bl.mark('good'); bl.lock(); bar.set({ ask: false }); bar.mark('good'); },
        solve() { bl.set([80]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const two = h('<div class="oa-two"></div>');
    stage.append(two);
    const bar = makeBar(two, MIA_ASK);
    const bl = makeBlanks(ctl, fixedFr(18, 20) + EQ + missFr(100, 'top'), ctx, ['The missing numerator']);
    const mult = 'What was 20 multiplied by to make 100? Multiply the numerator by the same number.';
    return {
      two,
      check() {
        const v = bl.vals()[0];
        if (v === 90) return true;
        bl.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 98) return '98 is 18 + 80. The denominator went up by 80, but adding 80 to the numerator does not keep the fraction equal. ' + mult;
        if (v === 18) return 'The parts are now smaller, so the same score needs more than 18 of them. ' + mult;
        if (v === 5) return '5 is what 20 is multiplied by to make 100. Multiply the numerator by 5 as well.';
        if (v === 80) return '80 is how much the denominator went up, from 20 to 100. Think of multiplying instead. ' + mult;
        if (v > 100) return 'That is more than 100 out of 100. Mia’s 18 out of 20 is less than the whole quiz.';
        return mult;
      },
      win: () => '90. ' + mx('20 × 5 = 100') + ', so ' + mx('18 × 5 = 90') + '. 90 out of 100 is 90%.',
      won() { bl.mark('good'); bl.lock(); bar.set({ ask: false }); bar.mark('good'); },
      solve() { bl.set([90]); },
      recap: () => 'Mia: ' + fr(18, 20) + ' = ' + fr(90, 100, ',') + ' which is 90%.'
    };
  }
},

/* 2 */ {
  prompt: '11 of the 20 students in a class went to the school disco. What percentage of the class is that?',
  why: () => whyBox(barPic(DISCO), 26, [
    'The part is 11 and the whole is 20, so the fraction is ' + fr(11, 20, '.'),
    'Each student is ' + mx('100 ÷ 20 = 5') + ' per cent of the class, so 11 students are ' + mx('11 × 5 = 55') + ' per cent: ' + fr(11, 20) + ' = ' + fr(55, 100, '.')
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ ask: true }, DISCO));
    const ans = pct(ctl, fr(11, 20) + ' =', ctx);
    const hint = 'The part over the whole is ' + fr(11, 20, '.') + ' Find the equivalent fraction out of 100.';
    return {
      check() {
        const v = ans.value();
        if (v === 55) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 55)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 11) return NOT_PCT(11, 'students who went', 'this class has only 20 students') + ' ' + hint;
        if (v === 31) return '31 is 11 + 20. Adding the two amounts does not compare them. ' + hint;
        if (v === 9) return '9 is the number of students who did not go. ' + hint;
        if (v === 45) return '45% is the part of the class that did not go: 9 out of 20. The question asks about the 11 who went.';
        if (v === 5) return 'Each student is 5% of the class, because ' + mx('100 ÷ 20 = 5') + '. How much of the class is 11 students?';
        if (v === 20) return '20 is the whole class, which is 100%. ' + hint;
        if (v > 100) return OVER('class');
        return hint;
      },
      win: () => '55%. ' + fr(11, 20) + ' = ' + fr(55, 100, ',') + ' because ' + mx('20 × 5 = 100') + ' and ' + mx('11 × 5 = 55') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ ask: false }); bar.mark('good'); },
      solve() { ans.set(55); }
    };
  }
},

/* 3 */ {
  prompt: 'Leo has read 12 of the 25 chapters in a book. What percentage of the chapters has he read?',
  why: () => whyBox(barPic(BOOK), 26, [
    'The part is 12 and the whole is 25, so the fraction is ' + fr(12, 25, '.'),
    mx('25 × 4 = 100') + ' and ' + mx('12 × 4 = 48') + ', so ' + fr(12, 25) + ' = ' + fr(48, 100, ',') + ' which is 48%.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ ask: true }, BOOK));
    const ans = pct(ctl, 'Chapters read:', ctx);
    const hint = 'Write the part over the whole, ' + fr(12, 25, ',') + ' then find the equivalent fraction out of 100.';
    return {
      check() {
        const v = ans.value();
        if (v === 48) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 48)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 12) return NOT_PCT(12, 'chapters read', 'this book has only 25 chapters') + ' ' + hint;
        if (v === 37) return '37 is 12 + 25. Adding the two amounts does not compare them. ' + hint;
        if (v === 13) return '13 is the number of chapters still to read. ' + hint;
        if (v === 52) return '52% is the part of the book still to read: 13 out of 25. The question asks about the 12 chapters Leo has read.';
        if (v === 4) return 'Each chapter is 4% of the book, because ' + mx('100 ÷ 25 = 4') + '. How much of the book is 12 chapters?';
        if (v === 25) return '25 is the whole book, which is 100%. ' + hint;
        if (v > 100) return OVER('book');
        return hint;
      },
      win: () => '48%. ' + fr(12, 25) + ' = ' + fr(48, 100, ',') + ' because ' + mx('25 × 4 = 100') + ' and ' + mx('12 × 4 = 48') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ ask: false }); bar.mark('good'); },
      solve() { ans.set(48); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To write one amount as a <b>percentage of another</b>, write the part over the whole, then make it out of 100.',
  sub: '11 students out of 20 is ' + fr(11, 20) + ' = ' + fr(55, 100, ',') + ' which is 55% of the class.',
  show(stage) { stage.append(h(barPic(DISCO))); }
},

/* 5 */ {
  prompt: 'A car park has 40 spaces, and 30 of them are full. What percentage of the spaces are full?',
  sub: '40 does not go into 100 a whole number of times, so simplify ' + fr(30, 40) + ' first.',
  why: () => whyBox(barPic(PARK_DONE), 26, [
    'Divide 30 and 40 by 10: ' + fr(30, 40) + ' = ' + fr(3, 4, '.') + ' The car park is 4 lots of 10 spaces, and 3 of them are full.',
    'Each quarter is 25%, so ' + fr(3, 4) + ' = ' + fr(75, 100, ',') + ' which is 75%.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ ask: true }, PARK));
    const ans = pct(ctl, 'Full:', ctx);
    const hint = 'Divide 30 and 40 by the same number to get a simpler fraction. Then make that fraction out of 100.';
    return {
      check() {
        const v = ans.value();
        if (v === 75) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 75)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 30) return NOT_PCT(30, 'full spaces', 'this car park has only 40 spaces') + ' ' + hint;
        if (v === 70) return '70 is 30 + 40. Adding the two amounts does not compare them. ' + hint;
        if (v === 10) return '10 is the number of empty spaces. ' + hint;
        if (v === 40) return '40 is the whole car park, which is 100%. ' + hint;
        if (v === 25) return '25% is the empty part of the car park: 10 spaces out of 40. The question asks about the 30 full spaces.';
        if (v === 60) return '60 is 2 × 30, but 2 × 40 is 80, not 100. No whole number takes 40 to 100, so simplify first. ' + hint;
        if (v === 3 || v === 4) return 'The simpler fraction is ' + fr(3, 4, ',') + ' and ' + v + ' is one of its two numbers. A percentage is out of 100: what is ' + fr(3, 4) + ' out of 100?';
        if (v === 34) return 'The digits 3 and 4 of ' + fr(3, 4) + ' do not make the percentage. What is ' + fr(3, 4) + ' out of 100?';
        if (v > 100) return OVER('car park');
        return hint;
      },
      win: () => '75%. ' + fr(30, 40) + ' = ' + fr(3, 4, ',') + ' and ' + fr(3, 4) + ' = ' + fr(75, 100, '.'),
      won() { ans.mark('good'); ans.lock(); bar.set(Object.assign({}, PARK_DONE, { ask: false })); bar.mark('good'); },
      solve() { ans.set(75); }
    };
  }
},

/* 6 */ {
  prompt: 'A school has 150 Year 7 students, and 45 of them catch a bus to school. Write 45 out of 150 as a fraction in simplest form.',
  why: () => whyBox(barPic(Object.assign({}, BUS, BUS_TENTHS, { noPct: true })), 26, [
    '15 divides both numbers: ' + mx('45 ÷ 15 = 3') + ' and ' + mx('150 ÷ 15 = 10') + '. (Dividing by 5 and then by 3 gets there too.)',
    'So ' + fr(45, 150) + ' = ' + fr(3, 10, ':') + ' 3 of the 10 groups of 15 students.'
  ]),
  then: {
    prompt: 'So what percentage of the Year 7 students catch a bus?',
    why: () => whyBox(barPic(Object.assign({}, BUS, BUS_TENTHS)), 26, [
      mx('10 × 10 = 100') + ', so ' + fr(3, 10) + ' = ' + fr(30, 100, ',') + ' which is 30%.',
      'Simplifying first made it easy: 150 does not go into 100, but 10 does.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      bar.mark('');
      bar.set({ noPct: false, ask: true });
      const ans = pct(ctl, fr(3, 10) + ' =', ctx);
      const hint = 'Make ' + fr(3, 10) + ' out of 100: what is 10 multiplied by to make 100?';
      return {
        check() {
          const v = ans.value();
          if (v === 30) return true;
          ans.mark('bad');
          if (isDec(ans.raw(), 30)) return DEC;
          if (isNaN(v)) return WHOLE;
          if (v === 45) return NOT_PCT(45, 'students who catch a bus', 'there are 150 students here') + ' ' + hint;
          if (v === 3) return '3 is the numerator of ' + fr(3, 10, ':') + ' 3 out of 10. A percentage is out of 100. ' + hint;
          if (v === 10) return '10 is the denominator of ' + fr(3, 10, '.') + ' ' + hint;
          if (v === 13) return '13 is 3 + 10. Adding the two numbers of a fraction does not make a percentage. ' + hint;
          if (v === 33) return '33% is close to one third. ' + fr(3, 10) + ' is three tenths. ' + hint;
          if (v === 70) return '70% is the part that does not catch a bus. The question asks about the students who do.';
          if (v > 100) return OVER('year level');
          return hint;
        },
        win: () => '30%. ' + fr(3, 10) + ' = ' + fr(30, 100, '.') + ' Each tenth of the bar is 10%.',
        won() { ans.mark('good'); ans.lock(); bar.set({ ask: false }); bar.mark('good'); },
        solve() { ans.set(30); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ noPct: true }, BUS));
    const bl = makeFrac(ctl, fr(45, 150) + ' <span class="m">=</span>', ctx);
    const F = fr(45, 150);
    return {
      bar,
      check() {
        return gradeFrac(bl, [3, 10], {
          own(a, b) {
            if (a === 9 && b === 30) return 'You divided by 5. ' + fr(9, 30) + ' is equal to ' + F + ', but 9 and 30 can both still be divided by 3.';
            if (a === 15 && b === 50) return 'You divided by 3. ' + fr(15, 50) + ' is equal to ' + F + ', but 15 and 50 can both still be divided by 5.';
            if (a === 45 && b === 150) return 'That is the fraction you started with. Divide the numerator and the denominator by a number that goes into both.';
            if (a === 30 && b === 100) return fr(30, 100) + ' is equal to ' + F + ', but it is not in simplest form: 30 and 100 can both be divided by 10.';
            if (a === 3) return 'The numerator is right. Divide the denominator by the same number that you divided 45 by.';
            if (b === 10) return 'The denominator is right. Divide the numerator by the same number that you divided 150 by.';
          },
          equal: 'That is equal to ' + F + ', but it is not in simplest form: a number bigger than 1 still divides both of your numbers.',
          hint: 'That fraction is not equal to ' + F + '. Divide 45 and 150 by the same number, and keep going until no number bigger than 1 divides both.'
        });
      },
      win: () => fr(3, 10, '.') + ' ' + mx('45 ÷ 15 = 3') + ' and ' + mx('150 ÷ 15 = 10') + '. No number bigger than 1 divides both 3 and 10.',
      won() { bl.mark('good'); bl.lock(); bar.set(BUS_TENTHS); bar.mark('good'); },
      solve() { bl.set([3, 10]); },
      recap: () => '45 out of 150 students is ' + fr(45, 150) + ' = ' + fr(3, 10, '.')
    };
  }
},

/* 7 */ {
  prompt: 'Cam has saved $48 towards an $80 pair of headphones. What percentage of the price has he saved?',
  why: () => whyBox(barPic(Object.assign({}, SAVE, { step: 20, pieces: rep(3, { pct: 20, lab: '$16' }) })), 26, [
    '16 divides both numbers: ' + fr(48, 80) + ' = ' + fr(3, 5, '.') + ' The price is 5 lots of $16, and Cam has 3 of them.',
    mx('5 × 20 = 100') + ' and ' + mx('3 × 20 = 60') + ', so ' + fr(3, 5) + ' = ' + fr(60, 100, ',') + ' which is 60%.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ ask: true }, SAVE));
    const ans = pct(ctl, 'Saved:', ctx);
    const hint = 'Write ' + fr(48, 80) + ' and simplify it: both numbers are in the 8 times table. Then make the simpler fraction out of 100.';
    return {
      check() {
        const v = ans.value();
        if (v === 60) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 60)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 48) return '48 is the dollars saved. 48% would mean $48 out of $100, and the headphones cost only $80. ' + hint;
        if (v === 80) return '80 is the price in dollars. The price is the whole, which is 100%. ' + hint;
        if (v === 32) return '$32 is what Cam still has to save. The question asks for the $48 as a percentage of the $80.';
        if (v === 40) return '40% is the part still to save: $32 out of $80. The question asks about the $48 already saved.';
        if (v === 128) return '128 is 48 + 80. Adding the two amounts does not compare them. ' + hint;
        if (v === 6) return '6 is the numerator of ' + fr(6, 10, ':') + ' 6 out of 10. A percentage is out of 100.';
        if (v === 3 || v === 5) return fr(48, 80) + ' simplifies to ' + fr(3, 5, ',') + ' and ' + v + ' is one of its two numbers. A percentage is out of 100: what is ' + fr(3, 5) + ' out of 100?';
        if (v === 35) return 'The digits 3 and 5 of ' + fr(3, 5) + ' do not make the percentage. What is ' + fr(3, 5) + ' out of 100?';
        if (v > 100) return OVER('price');
        return hint;
      },
      win: () => '60%. ' + fr(48, 80) + ' = ' + fr(3, 5) + ' = ' + fr(60, 100, '.'),
      won() { ans.mark('good'); ans.lock(); bar.set({ ask: false, step: 20, pieces: rep(3, { pct: 20, lab: '$16' }) }); bar.mark('good'); },
      solve() { ans.set(60); }
    };
  }
},

/* 8 */ {
  prompt: 'A hike takes 5 hours, and 45 minutes of that is the lunch stop. What percentage of the hike is the lunch stop?',
  why: () => whyBox(barPic(HIKE_DONE), 26, [
    'Put both amounts in minutes: 5 hours is ' + mx('5 × 60 = 300') + ' minutes. The lunch stop is ' + fr(45, 300) + ' of the hike.',
    fr(45, 300) + ' = ' + fr(3, 20) + ' = ' + fr(15, 100, ',') + ' which is 15%.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ ask: true }, HIKE));
    const ans = pct(ctl, 'Lunch stop:', ctx);
    const mins = 'Write both amounts in minutes first. Then write the part over the whole and simplify.';
    return {
      check() {
        const v = ans.value();
        if (v === 15) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 15)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 9) return 'That uses the 5 without changing hours to minutes, or counts 100 minutes in an hour. An hour is 60 minutes. ' + mins;
        if (v === 45) return '45 is the lunch stop in minutes. 45% would mean 45 minutes out of every 100 minutes, and the hike is longer than 100 minutes. ' + mins;
        if (v === 75) return '75% is 45 minutes out of one hour. The whole is the 5-hour hike. ' + mins;
        if (v === 900) return 'You divided 45 by 5, which mixes minutes with hours. The lunch stop is much shorter than the hike, so it is far less than 100% of it. ' + mins;
        if (v === 300) return '300 is the hike in minutes, which is the whole. What fraction of it is the 45-minute lunch stop?';
        if (v === 3 || v === 20) return fr(45, 300) + ' simplifies to ' + fr(3, 20, ',') + ' and ' + v + ' is one of its two numbers. A percentage is out of 100: what is ' + fr(3, 20) + ' out of 100?';
        if (v > 100) return OVER('hike') + ' ' + mins;
        return mins;
      },
      win: () => '15%. 5 hours is 300 minutes, and ' + fr(45, 300) + ' = ' + fr(3, 20) + ' = ' + fr(15, 100, '.'),
      won() { ans.mark('good'); ans.lock(); bar.set({ ask: false, fmt: HIKE_DONE.fmt }); bar.mark('good'); },
      solve() { ans.set(15); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Use the <b>same units</b> for both amounts. Then write the part over the whole: part ÷ whole.',
  sub: '45 minutes out of 5 hours is 45 minutes out of 300 minutes: ' + fr(45, 300) + ' = ' + fr(15, 100, ',') + ' which is 15%.',
  show(stage) { stage.append(h(barPic(HIKE_DONE))); }
},

/* 10 */ {
  prompt: 'In a class of 25 students, 10 walk to school and 15 do not. What percentage of the class walk to school?',
  why: () => whyBox(barPic(WALK), 26, [
    'The whole is the class of 25, so the fraction is ' + fr(10, 25, '.'),
    mx('25 × 4 = 100') + ' and ' + mx('10 × 4 = 40') + ', so ' + fr(10, 25) + ' = ' + fr(40, 100, ',') + ' which is 40%.'
  ]),
  then: {
    prompt: 'Zoe says: “10 out of 15, so about 67%.” Which whole did she use by mistake?',
    why: () => whyBox(barPic(WALK), 26, [
      'A percentage of the class needs the whole class underneath: ' + fr(10, 25, ',') + ' not ' + fr(10, 15, '.'),
      fr(10, 15) + ' compares the walkers with the students who do not walk. That answers a different question.'
    ]),
    build(stage, ctl, ctx) {
      const ch = makeChoices(ctl, ['Only the students who do not walk', 'The whole class', 'The students who walk'], ctx);
      const which = 'Zoe put 15 under the 10. Which group has 15 students?';
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 0) return true;
          ch.mark(s, 'bad');
          if (s === 1) return 'The whole class is 25 students, and that is the whole she should have used. ' + which;
          return 'The students who walk are the 10. That is the part, and Zoe has it right. ' + which;
        },
        win: () => 'She used the 15 students who do not walk. The whole is everyone in the class: ' + mx('10 + 15 = 25') + '.',
        won() { ch.mark(0, 'good'); ch.lock(); },
        solve() { ch.set([0]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ ask: true }, WALK));
    const ans = pct(ctl, 'Walk to school:', ctx);
    const hint = 'The whole is the class of 25. Write 10 over 25, then make it out of 100.';
    return {
      check() {
        const v = ans.value();
        if (v === 40) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 40)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 66 || v === 67) return 'That is 10 out of 15. Check which number is the whole: the question asks for a percentage of the class.';
        if (v === 25) return '25 is the whole class, which is 100%. ' + hint;
        if (v === 10) return NOT_PCT(10, 'students who walk', 'this class has only 25 students') + ' ' + hint;
        if (v === 15) return '15 is the number of students who do not walk. ' + hint;
        if (v === 60) return '60% is the part of the class that does not walk: 15 out of 25. The question asks about the 10 who walk.';
        if (v === 35) return '35 is 10 + 25. Adding the two amounts does not compare them. ' + hint;
        if (v === 4) return 'Each student is 4% of the class, because ' + mx('100 ÷ 25 = 4') + '. How much of the class is 10 students?';
        if (v === 150) return 'That is 15 out of 10: the students who do not walk compared with those who do. ' + hint;
        if (v > 100) return OVER('class');
        return hint;
      },
      win: () => '40%. ' + fr(10, 25) + ' = ' + fr(40, 100, ',') + ' because ' + mx('25 × 4 = 100') + ' and ' + mx('10 × 4 = 40') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ ask: false }); bar.mark('good'); },
      solve() { ans.set(40); },
      recap: () => '10 of the 25 students walk to school: 40% of the class.'
    };
  }
},

/* 11 */ {
  prompt: 'A school site covers 5 hectares (ha), and 2 hectares of it is green space. What percentage of the site is green space?',
  why: () => whyBox(barPic(Object.assign({}, SITE, { pieces: rep(2, { pct: 20, lab: '1 ha' }) })), 26, [
    'The part is 2 ha and the whole is 5 ha, so the fraction is ' + fr(2, 5, '.'),
    'Each hectare is ' + mx('100 ÷ 5 = 20') + ' per cent of the site, so ' + fr(2, 5) + ' = ' + fr(40, 100, ',') + ' which is 40%.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ ask: true }, SITE));
    const ans = pct(ctl, 'Green space:', ctx);
    const hint = 'Write the part over the whole, ' + fr(2, 5, ',') + ' then find the equivalent fraction out of 100.';
    return {
      check() {
        const v = ans.value();
        if (v === 40) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 40)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 2) return '2 is the hectares of green space. 2% would mean 2 out of 100, and the site is only 5 hectares. ' + hint;
        if (v === 25) return 'The digits 2 and 5 of ' + fr(2, 5) + ' do not make the percentage. ' + hint;
        if (v === 20) return '20% is 1 hectare, because ' + mx('100 ÷ 5 = 20') + '. The green space is 2 hectares.';
        if (v === 7) return '7 is 2 + 5. Adding the two amounts does not compare them. ' + hint;
        if (v === 3) return '3 is the hectares that are not green space. ' + hint;
        if (v === 60) return '60% is the part of the site that is not green space: 3 ha out of 5 ha. The question asks about the 2 ha that is.';
        if (v === 4) return '4 is the numerator of ' + fr(4, 10, ':') + ' 4 out of 10. A percentage is out of 100.';
        if (v === 250) return 'That is 5 out of 2: the whole over the part. ' + hint;
        if (v > 100) return OVER('site');
        return hint;
      },
      win: () => '40%. ' + fr(2, 5) + ' = ' + fr(40, 100, ',') + ' because ' + mx('5 × 20 = 100') + ' and ' + mx('2 × 20 = 40') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ ask: false, pieces: rep(2, { pct: 20, lab: '1 ha' }) }); bar.mark('good'); },
      solve() { ans.set(40); }
    };
  }
},

/* 12 */ {
  prompt: 'In Year 7, 60 of the 150 students voted yes. In Year 8, 50 of the 100 students voted yes. Which year had the greater percentage voting yes?',
  why: () => whyBox('<div class="oa-two">' + barPic({ total: 150, fmt: unit('students'), step: 20, pieces: [{ pct: 40 }], top: 'Year 7: 60' }) +
      barPic({ total: 100, fmt: unit('students'), step: 50, pieces: [{ pct: 50 }], top: 'Year 8: 50' }) + '</div>', 24, [
    'Year 8: 50 out of 100 is 50%. Year 7: ' + fr(60, 150) + ' = ' + fr(2, 5) + ' = ' + fr(40, 100, ',') + ' which is 40%.',
    'More students voted yes in Year 7 (60 against 50), but they came from a bigger group. Percentages compare the two groups fairly.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Year 8', 'Year 7', 'They are the same'], ctx);
    ch.wrap.classList.add('oa-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return '60 is more than 50, but the 60 are out of a bigger group. Write each count as a percentage of its own year level.';
        return 'Work out both. Year 8 is already out of 100. For Year 7, simplify ' + fr(60, 150) + ' first, then make it out of 100.';
      },
      win: () => 'Year 8. 50 out of 100 is 50%, and ' + fr(60, 150) + ' = ' + fr(2, 5, ',') + ' which is 40%. More students voted yes in Year 7, but a smaller percentage of the year level.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 13 */ {
  prompt: '23% of a school’s 300 students voted yes. How many students is that?',
  why: () => whyBox(barPic(Object.assign({ pieces: [{ pct: 20, lab: '60' }, { pct: 3 }], top: '69' }, VOTE)), 26, [
    'This time the percentage is known and the amount is missing. 1% of 300 is ' + mx('300 ÷ 100 = 3') + ' students.',
    '23% is 23 lots of that: ' + mx('23 × 3 = 69') + '. Check with 20% + 3%: ' + mx('60 + 9 = 69') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 23 }], top: '?' }, VOTE));
    const ans = makeAnswer(ctl, 'Voted yes:', ctx, '', 'students');
    const one = 'Find 1% of 300 by dividing by 100. Then take 23 lots of it.';
    return {
      check() {
        const v = ans.value();
        if (v === 69) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 23) return '23% does not mean 23 students. It means 23 out of every 100, and this school has 3 hundreds.';
        if (v === 13) return 'You divided 300 by 23. Dividing an amount by 23 does not find 23% of it. ' + one;
        if (v === 8 || v === 7) return 'That is about 23 written as a percentage of 300. Here the percentage is already known: it is 23%. The question asks for the number of students. ' + one;
        if (v === 277) return '277 is 300 − 23. The percentage is not taken away as students. ' + one;
        if (v === 3) return '3 students is 1% of the school. 23% is 23 lots of that.';
        if (v === 60) return '60 students is 20% of the school. There is 3% more to add.';
        if (v === 30) return '30 students is 10% of the school. 23% is more than twice that. ' + one;
        if (v === 6900) return 'You multiplied 23 by 300 but did not divide by 100. That is more than the whole school. ' + one;
        if (v > 300) return 'That is more than the whole school. 23% is less than a quarter of it. ' + one;
        return one;
      },
      win: () => '69 students. 1% of 300 is 3, and ' + mx('23 × 3 = 69') + '. This time the percentage was known and the amount was missing.',
      won() { ans.mark('good'); ans.lock(); bar.set({ pieces: [{ pct: 20, lab: '60' }, { pct: 3 }], top: '69' }); bar.mark('good'); },
      solve() { ans.set(69); }
    };
  }
},

/* 14 */ {
  prompt: 'A fundraiser had a target of $200. It raised $250. What percentage of the target was raised?',
  why: () => whyBox(barPic(Object.assign({}, FUND, { pieces: [{ pct: 100, lab: '$200' }, { pct: 25, lab: '$50' }], top: '$250' })), 26, [
    'The whole is the target: $200 is 100%. The extra $50 is a quarter of $200, which is another 25%.',
    'Together that is 125%. As a fraction: ' + fr(250, 200) + ' = ' + fr(125, 100, '.')
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({}, FUND, { pieces: [{ pct: 100, lab: '$200 target' }, { pct: 25 }], top: '$250', ask: true }));
    const ans = pct(ctl, 'Raised:', ctx);
    const hint = 'The whole is the $200 target. Write 250 over 200, then make it out of 100.';
    return {
      check() {
        const v = ans.value();
        if (v === 125) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 125)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 80) return 'That is 200 out of 250: the target as a percentage of the amount raised. The question says “of the target”, so the target is the whole.';
        if (v === 50) return '$50 is how far past the target the fundraiser went, in dollars. The question asks for all $250 as a percentage of the $200 target.';
        if (v === 25) return '25% is only the piece past the target. The amount raised includes the whole target as well.';
        if (v === 250) return '250 is the dollars raised. 250% would be two and a half times the target. ' + hint;
        if (v === 100) return '100% would be exactly the target. More than the target was raised.';
        if (v < 100) return 'More than the target was raised, so the answer is more than 100%. ' + hint;
        return hint;
      },
      win: () => '125%. ' + fr(250, 200) + ' = ' + fr(125, 100, '.') + ' A percentage over 100% means more than the whole: here, more than the target.',
      won() { ans.mark('good'); ans.lock(); bar.set({ ask: false, pieces: [{ pct: 100, lab: '$200' }, { pct: 25, lab: '$50' }] }); bar.mark('good'); },
      solve() { ans.set(125); }
    };
  }
},

/* 15 */ {
  prompt: 'A netball shooter scores 21 goals from 28 shots. What percentage of the shots were goals?',
  why: () => whyBox(barPic(Object.assign({}, SHOTS, { step: 25, pieces: QUARTERS('7'), top: '21 goals' })), 26, [
    '7 divides both numbers: ' + fr(21, 28) + ' = ' + fr(3, 4, '.') + ' The 28 shots are 4 lots of 7, and 3 of them scored.',
    'Each quarter is 25%, so ' + fr(3, 4) + ' = ' + fr(75, 100, ',') + ' which is 75%.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ ask: true }, SHOTS));
    const ans = pct(ctl, 'Goals:', ctx);
    const hint = 'Write ' + fr(21, 28) + ' and simplify it: both numbers are in the 7 times table. Then make the simpler fraction out of 100.';
    return {
      check() {
        const v = ans.value();
        if (v === 75) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 75)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 21) return NOT_PCT(21, 'goals', 'there were only 28 shots') + ' ' + hint;
        if (v === 7) return '7 is the number of shots that missed. ' + hint;
        if (v === 25) return '25% is the part that missed: 7 shots out of 28. The question asks about the 21 goals.';
        if (v === 49) return '49 is 21 + 28. Adding the two amounts does not compare them. ' + hint;
        if (v === 3 || v === 4) return fr(21, 28) + ' simplifies to ' + fr(3, 4, ',') + ' and ' + v + ' is one of its two numbers. A percentage is out of 100: what is ' + fr(3, 4) + ' out of 100?';
        if (v === 34) return 'The digits 3 and 4 of ' + fr(3, 4) + ' do not make the percentage. What is ' + fr(3, 4) + ' out of 100?';
        if (v > 100) return 'More than 100% would mean more goals than shots. The 21 goals are only part of the 28 shots.';
        return hint;
      },
      win: () => '75%. ' + fr(21, 28) + ' = ' + fr(3, 4) + ' = ' + fr(75, 100, '.'),
      won() { ans.mark('good'); ans.lock(); bar.set({ ask: false, step: 25, pieces: QUARTERS('7') }); bar.mark('good'); },
      solve() { ans.set(75); }
    };
  }
},

/* 16 */ {
  prompt: '“Write 9 out of 12 as a percentage.” Agree or disagree with each student.',
  why: () => whyBox(barPic({ total: 12, fmt: String, say: 'the number 12', step: 25, pieces: QUARTERS('3'), top: '9' }), 26, [
    'The part is 9 and the whole is 12: ' + fr(9, 12) + ' = ' + fr(3, 4, '.') + ' A quarter of 12 is 3, and 9 is three of those.',
    'Each quarter is 25%, so ' + fr(3, 4) + ' = ' + fr(75, 100, ',') + ' which is 75%. 9% would be 9 out of 100.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“9%. Nine is the part.”', agree: false,
        hint: '9% means 9 out of 100. What is the whole in this question?', why: '9 is the part, but the whole is 12, not 100.' },
      { who: who[1], say: '“' + fr(9, 12) + ' is ' + fr(3, 4, ',') + ' and ' + fr(3, 4) + ' is 75%.”', agree: true,
        hint: 'Divide 9 and 12 by 3. Then make the simpler fraction out of 100.', why: fr(9, 12) + ' = ' + fr(3, 4) + ' = ' + fr(75, 100, '.') },
      { who: who[2], say: '“A quarter of 12 is 3, so 9 is three quarters. That is 75%.”', agree: true,
        hint: 'How many lots of 3 make 9? What percentage is one quarter?', why: 'Three quarters is ' + mx('3 × 25% = 75%') + '.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam both get 75%. Ben simplifies the fraction and Cam counts quarters of the whole. Ava forgot the whole: the 9 is out of 12, not out of 100.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Part out of whole'], [4, 'Awkward wholes'], [9, 'Which whole?'], [13, 'More than the whole']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'One amount as a percentage of another: part over whole, then out of 100.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(fr(11, 20)) + '<span>Part over whole, then out of 100: ' + fr(11, 20) + ' = ' + fr(55, 100, ',') + ' which is 55%.</span></li>' +
    '<li>' + art(fr(3, 4)) + '<span>Simplify first when the whole does not go into 100: ' + fr(30, 40) + ' = ' + fr(3, 4, ',') + ' which is 75%.</span></li>' +
    '<li>' + art('%') + '<span>Percentages compare groups of different sizes fairly: 18 out of 20 (90%) beats 40 out of 50 (80%).</span></li>' +
    '<li>' + art('?') + '<span>Check which amount is the whole, and put both amounts in the same units.</span></li></ul>'));
}
