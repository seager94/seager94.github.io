// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['percentage', 'discount'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"1": [1, 3, 0, 2], "15": [1, 2, 0]};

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
  const f = '<span class="cf-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="cf-nw">' + f + after + '</span>' : f;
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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cf-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="7">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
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

// A money answer in dollars and cents. 4.5, 4.50 and $4.50 are all read as 450 cents, so no number of decimal places is demanded.
function makeMoney(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cf-box"><span class="m">$</span>' +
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
const MONEY = 'Type the amount in dollars and cents, like 3.20.';
const WHOLE = 'Type a whole number, using digits only.';

// A percent bar: the amount along the top, the percentage underneath. Yellow is a known amount; a blue ? is the amount to find.
// o: { total: the whole amount (cents, or a count), fmt: amount -> text, lo, hi: the percentages at the two ends (default 0 and 100;
//      hi: 110 makes room for a piece added past 100%), step: a tick every `step` per cent (default 10),
//      pieces: [{ pct, lab, off }] pieces from the left end, each with a label inside; off = not shaded (a piece taken off the end),
//      top: text above the shaded part ('?' is blue), from: the percentage where that bracket starts (default lo),
//      ends: false hides the amount at the right-hand end, noPct: true hides the shaded percentage,
//      marks: [{ pct, top: text above, bot: text below }] }
function barG(o) {
  const lo = o.lo || 0, hi = o.hi == null ? 100 : o.hi, step = o.step || 10;
  const X = p => 30 + (p - lo) / (hi - lo) * 420, y = 40, H = 42;
  let s = '<rect class="cf-bg" x="30" y="' + y + '" width="420" height="' + H + '"/>', at = lo, on = lo, lines = '';
  (o.pieces || []).forEach(pc => {
    const x0 = X(at), x1 = X(at + pc.pct);
    if (!pc.off) { s += '<rect class="cf-on" x="' + x0.toFixed(2) + '" y="' + y + '" width="' + (x1 - x0).toFixed(2) + '" height="' + H + '"/>'; on = at + pc.pct; }
    if (pc.lab && x1 - x0 >= pc.lab.length * 6.6 + 5) s += '<text class="cf-in' + (pc.off ? ' off' : '') + '" x="' + ((x0 + x1) / 2).toFixed(2) + '" y="' + (y + H / 2 + 4.5) + '" text-anchor="middle">' + pc.lab + '</text>';
    at += pc.pct;
    if (at < hi && !pc.off) lines += '<line class="cf-pb" x1="' + x1.toFixed(2) + '" y1="' + y + '" x2="' + x1.toFixed(2) + '" y2="' + (y + H) + '"/>';
  });
  for (let p = lo + step; p < hi; p += step) s += '<line class="cf-t" x1="' + X(p).toFixed(2) + '" y1="' + y + '" x2="' + X(p).toFixed(2) + '" y2="' + (y + H) + '"/>';
  s += lines + '<rect class="cf-o" x="30" y="' + y + '" width="420" height="' + H + '" rx="3"/>';
  (o.marks || []).forEach(m => {
    const x = X(m.pct).toFixed(2);
    if (m.top) s += '<line class="cf-tk" x1="' + x + '" y1="' + (y - 6) + '" x2="' + x + '" y2="' + y + '"/><text class="cf-al g" x="' + x + '" y="' + (y - 10) + '" text-anchor="middle">' + m.top + '</text>';
    if (m.bot) s += '<line class="cf-tk" x1="' + x + '" y1="' + (y + H) + '" x2="' + x + '" y2="' + (y + H + 6) + '"/><text class="cf-pl" x="' + x + '" y="' + (y + H + 19) + '" text-anchor="middle">' + m.bot + '</text>';
  });
  s += '<text class="cf-pl" x="30" y="' + (y + H + 19) + '" text-anchor="middle">' + lo + '%</text><text class="cf-pl" x="450" y="' + (y + H + 19) + '" text-anchor="middle">' + hi + '%</text>';
  if (on > lo && on < hi && !o.noPct) s += '<text class="cf-pl b" x="' + X(on).toFixed(2) + '" y="' + (y + H + 19) + '" text-anchor="middle">' + on + '%</text>';
  if (o.ends !== false) s += '<text class="cf-al" x="452" y="' + (y - 10) + '" text-anchor="end">' + o.fmt(o.total * hi / 100) + '</text>';
  if (o.top && on > lo) {
    const a = X(o.from || lo), b = X(on), cx = Math.max((a + b) / 2, 30 + String(o.top).length * 4);
    s += '<path class="cf-br" d="M' + (a + 1).toFixed(2) + ' ' + (y - 3) + 'v-4H' + (b - 1).toFixed(2) + 'v4"/>' +
      '<text class="cf-al' + (o.top === '?' ? ' q' : '') + '" x="' + cx.toFixed(2) + '" y="' + (y - 12) + '" text-anchor="middle">' + o.top + '</text>';
  }
  return s;
}
const barSay = o => 'A bar for ' + (o.say || o.fmt(o.total)) + ', marked from ' + (o.lo || 0) + ' per cent to ' + (o.hi == null ? 100 : o.hi) + ' per cent';
const barSvg = o => '<svg class="cf-bar" viewBox="0 0 480 108" role="img" aria-label="' + barSay(o) + '">' + barG(o) + '</svg>';
const barPic = o => '<div class="cf-barbox">' + barSvg(o) + '</div>';

// A bar on a card: set() changes what it shows.
function makeBar(host, o) {
  const box = h('<div class="cf-barbox"></div>');
  const draw = () => { box.innerHTML = barSvg(o); };
  draw();
  host.append(box);
  return {
    set(o2) { o = Object.assign({}, o, o2); draw(); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

// Match each item to one of a set of options: one row for each item, with every option as a button in the row.
// items: [{ name: HTML, say: its name for a screen reader, want: index into opts }]; opts: HTML for each option.
function makeMatch(host, items, opts, ctx) {
  const pick = items.map(() => null);
  let locked = false;
  const wrap = h('<div class="cf-match"></div>');
  const rows = items.map((it, i) => {
    const row = h('<div class="cf-mr"><span class="m cf-mn">' + it.name + ' =</span>' +
      '<div class="cf-opts" role="group" aria-label="Fraction equal to ' + it.say + '">' + opts.map(o => '<button type="button" class="cf-opt" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('.cf-opt')];
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    wrap.append(row);
    return { row, btns };
  });
  function paint(i) {
    rows[i].btns.forEach((b, k) => b.setAttribute('aria-pressed', pick[i] === k));
    rows[i].row.classList.remove('bad', 'good');
  }
  host.append(wrap);
  return {
    picks: () => pick.slice(),
    wrong: () => items.map((it, i) => pick[i] !== it.want ? i : -1).filter(i => i >= 0),
    bad: i => rows[i].row.classList.add('bad'),
    lock() { locked = true; rows.forEach((r, i) => { paint(i); r.row.classList.add('good'); r.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { items.forEach((it, i) => { pick[i] = it.want; paint(i); }); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="cf-wy"><div class="cf-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cf-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
const NOT_DOLLARS = (p, what) => p + '% does not mean $' + p + '. It means ' + p + ' out of every 100, so it depends on ' + what + '.';
const JKT = { total: 9600, fmt: dollars, step: 25 };                       // the $96 jacket, cut into quarters
const JKT_DONE = Object.assign({ pieces: [{ pct: 25, lab: '$24' }].concat(rep(3, { pct: 25, lab: '$24', off: true })), top: '$24' }, JKT);
const FARM = { total: 96, fmt: unit('ha'), step: 12.5 };                   // the 96 ha farm, cut into eighths
const CLUB = { total: 45, fmt: unit('players'), step: 20 };
const QUIZ = { total: 80, fmt: unit('questions'), step: 25 };
const DEC = { total: 1, fmt: String, say: 'the number 1' };                // the top of the bar counts in decimals
const N250 = { total: 250, fmt: String, say: 'the number 250' };
const BOX = { total: 240, fmt: unit('g'), lo: 0, hi: 10, step: 5 };          // the first 10% of the 240 g box, with one tick at 5%
const BOOK = { total: 300, fmt: unit('pages') };
const BILL = { total: 18000, fmt: dollars, hi: 110, ends: false, marks: [{ pct: 100, bot: '100%' }] };   // the $180 bill, with room for the fee
const BILL_DONE = Object.assign({}, BILL, { pieces: [{ pct: 100, lab: '$180' }, { pct: 10, lab: '$18' }], top: '$198' });
const SHOES = { total: 6000, fmt: dollars, step: 25, noPct: true };
const SHOES_DONE = Object.assign({}, SHOES, { pieces: [{ pct: 75, lab: '$45' }, { pct: 25, lab: '$15 off', off: true }], top: '$45' });
const SOLAR = { total: 24000, fmt: dollars, step: 12.5, noPct: true };
const PCTS = [20, 25, 75, 12.5], FRS = [[1, 8], [1, 5], [1, 4], [3, 4]], WANT = [1, 2, 3, 0];

const cards = [

/* 1 */ {
  prompt: 'A store takes 25% off a $96 jacket. 25% is the same as which fraction?',
  sub: 'A sale sign gives a percentage, but another form of the same number can be quicker to work with.',
  why: () => whyBox(barPic(Object.assign({ pieces: [{ pct: 25, lab: '25%' }].concat(rep(3, { pct: 25, lab: '25%', off: true })) }, JKT)), 26, [
    '25% means 25 out of 100: ' + fr(25, 100, '.') + ' Four lots of 25% make the whole 100%.',
    'So 25% is one of 4 equal parts: ' + fr(25, 100) + ' = ' + fr(1, 4, '.')
  ]),
  then: {
    prompt: 'So how much is taken off the $96 jacket?',
    why: () => whyBox(barPic(JKT_DONE), 26, [
      '25% is ' + fr(1, 4, ',') + ' so divide the price by 4.',
      mx('$96 ÷ 4 = $24') + ': half of $96 is $48, and half of $48 is $24.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      bar.set({ top: '?' });
      const ans = makeMoney(ctl, 'Taken off:', ctx);
      const quarter = 'One quarter of the price is the price divided by 4.';
      return {
        check() {
          const c = ans.cents();
          if (c === 2400) return true;
          ans.mark('bad');
          if (isNaN(c)) return MONEY;
          if (c === 2500) return NOT_DOLLARS(25, 'the price') + ' ' + quarter;
          if (c === 240) return '$2.40 is too small: even 10% of $96 is $9.60, and 25% is more than 10%. ' + quarter;
          if (c === 7200) return '$72 is the price after the saving. The question asks how much is taken off.';
          if (c === 7100) return '$71 is 96 − 25. The percentage is not taken away as dollars. ' + quarter;
          if (c === 4800) return '$48 is half of $96, which is 50%. A quarter is half of that again.';
          if (c === 384) return 'You divided 96 by 25. Dividing by the percentage does not find it. ' + quarter;
          return quarter + ' The bar shows the $96 cut into 4 equal parts.';
        },
        win: () => '$24. 25% is ' + fr(1, 4, ',') + ' and ' + mx('$96 ÷ 4 = $24') + '.',
        won() { ans.mark('good'); ans.lock(); bar.set(JKT_DONE); bar.mark('good'); },
        solve() { ans.set(2400); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 25 }] }, JKT));
    const ch = makeChoices(ctl, [fr(1, 4), fr(1, 25), fr(2, 5), fr(1, 5)], ctx);
    ch.wrap.classList.add('cf-four');
    const lots = 'How many lots of 25% make the whole 100%?';
    return {
      bar,
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return fr(1, 25) + ' is one of 25 equal parts, which is only 4%. 25% is 25 out of 100. ' + lots;
        if (s === 2) return 'The digits 2 and 5 do not make the fraction. ' + fr(2, 5) + ' is 40%, because ' + fr(1, 5) + ' is 20%. ' + lots;
        return fr(1, 5) + ' is 20%, because five lots of 20% make 100%. ' + lots;
      },
      win: () => fr(1, 4, '.') + ' 25% is 25 out of 100, and four lots of 25% make 100%.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); },
      recap: () => '25% is the same as ' + fr(1, 4, '.')
    };
  }
},

/* 2 */ {
  prompt: 'A $37 game is 50% off. How much comes off the price?',
  sub: 'Type dollars and cents, like 3.20.',
  why: () => whyBox(barPic({ total: 3700, fmt: dollars, step: 50, pieces: [{ pct: 50, lab: '$18.50' }, { pct: 50, lab: '$18.50', off: true }], top: '$18.50' }), 26, [
    '50% is 50 out of 100, which is ' + fr(1, 2, '.') + ' Finding 50% is halving.',
    mx('$37 ÷ 2 = $18.50') + ': half of $36 is $18, and half of the last $1 is $0.50.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, { total: 3700, fmt: dollars, step: 50, pieces: [{ pct: 50 }], top: '?' });
    const ans = makeMoney(ctl, 'Taken off:', ctx);
    const half = 'What fraction is 50%? The bar shows it.';
    return {
      check() {
        const c = ans.cents();
        if (c === 1850) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 1800 || c === 1900) return 'Close, but keep the cents. $37 is an odd number of dollars, so half of it is not a whole number of dollars.';
        if (c === 1300) return '13 is 50 − 37. The 50 is a percentage, not dollars to take away. ' + half;
        if (c === 5000) return NOT_DOLLARS(50, 'the price') + ' ' + half;
        if (c === 370) return '$3.70 is 10% of $37. 50% is much more than that. ' + half;
        if (c === 7400) return '$74 is double the price. 50% of an amount is less than the amount. ' + half;
        if (c === 3700) return '$37 is the whole price, which is 100%. ' + half;
        return half + ' Then find that fraction of $37.';
      },
      win: () => '$18.50. 50% is ' + fr(1, 2, ',') + ' and half of $37 is $18.50.',
      won() { ans.mark('good'); ans.lock(); bar.set({ pieces: [{ pct: 50, lab: '$18.50' }, { pct: 50, lab: '$18.50', off: true }], top: '$18.50' }); bar.mark('good'); },
      solve() { ans.set(1850); }
    };
  }
},

/* 3 */ {
  prompt: 'A farm covers 96 hectares (ha). 12.5% of it is bushland. How many hectares is that?',
  sub: 'Half of 50% is 25%, and half of 25% is 12.5%.',
  why: () => whyBox(barPic(Object.assign({ pieces: [{ pct: 12.5, lab: '12' }].concat(rep(7, { pct: 12.5, lab: '12', off: true })), top: '12 ha' }, FARM)), 26, [
    'Halve three times: 50% is 48 ha, 25% is 24 ha and 12.5% is 12 ha.',
    'Halving three times cuts the farm into 8 equal parts, so 12.5% is ' + fr(1, 8) + ' and ' + mx('96 ÷ 8 = 12') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 12.5 }], top: '?', marks: [{ pct: 50, top: '48 ha', bot: '50%' }, { pct: 25, bot: '25%' }] }, FARM));
    const ans = makeAnswer(ctl, 'Bushland:', ctx, '', 'ha');
    const halve = 'Start from 50%, which is 48 ha, and keep halving until you reach 12.5%.';
    return {
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return /^12\.50?$/.test(ans.raw()) ? '12.5 is the percentage, not the hectares. ' + halve : WHOLE;
        if (v === 24) return '24 ha is 25% of the farm, one quarter. 12.5% is half of 25%, so halve once more.';
        if (v === 8) return '8 is the number of equal parts that three halvings make. The question asks how many hectares are in one of those parts. ' + halve;
        if (v === 48) return '48 ha is 50% of the farm. 12.5% is much less. ' + halve;
        if (v === 13) return '12.5% does not mean about 12.5 ha. It is a fraction of the 96 ha. ' + halve;
        if (v === 6) return '6 ha is less than 12.5% of the farm: you halved too many times. Count the halvings as you go: 50%, 25%, 12.5%.';
        return halve;
      },
      win: () => '12 ha. Halve 96 three times: 48, 24, 12. That is one eighth of the farm, so 12.5% = ' + fr(1, 8, '.'),
      won() { ans.mark('good'); ans.lock(); bar.set({ top: '12 ha', marks: [{ pct: 50, top: '48 ha', bot: '50%' }, { pct: 25, top: '24 ha', bot: '25%' }] }); bar.mark('good'); },
      solve() { ans.set(12); }
    };
  }
},

/* 4 */ {
  prompt: 'A netball club has 45 players. 20% of them are new this year. How many players are new?',
  why: () => whyBox(barPic(Object.assign({ pieces: [{ pct: 20, lab: '9' }].concat(rep(4, { pct: 20, lab: '9', off: true })), top: '9' }, CLUB)), 26, [
    'Five lots of 20% make 100%, so 20% is ' + fr(1, 5, '.'),
    fr(1, 5) + ' of 45 is ' + mx('45 ÷ 5 = 9') + ' players.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 20 }], top: '?' }, CLUB));
    const ans = makeAnswer(ctl, 'New players:', ctx);
    const lots = 'How many lots of 20% make 100%? Divide the 45 players into that many equal parts.';
    return {
      check() {
        const v = ans.value(), raw = ans.raw();
        if (v === 9) return true;
        ans.mark('bad');
        if (parseFloat(raw) === 2.25) return '2.25 is 45 ÷ 20. Dividing by 20 finds one twentieth of the club, which is 5%, not 20%. ' + lots;
        if (parseFloat(raw) === 4.5) return '4.5 is 10% of 45. 20% is two lots of that.';
        if (isNaN(v)) return WHOLE;
        if (v === 20) return '20% does not mean 20 players. It means 20 out of every 100, and this club has only 45 players. ' + lots;
        if (v === 25) return '25 is 45 − 20. The percentage is not taken away as players. ' + lots;
        if (v === 5) return '5 is the number of equal parts. How many players are in one part?';
        if (v === 36) return '36 is the players who are not new, the other 80%. The question asks for the new players.';
        return lots;
      },
      win: () => '9 players. 20% is ' + fr(1, 5, ',') + ' and ' + mx('45 ÷ 5 = 9') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ pieces: [{ pct: 20, lab: '9' }].concat(rep(4, { pct: 20, lab: '9', off: true })), top: '9' }); bar.mark('good'); },
      solve() { ans.set(9); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Pick the <b>form</b> that makes the calculation short. 25% = ' + fr(1, 4) + ' = 0.25: the same number each time.',
  sub: '25% of $96 is quickest as ' + fr(1, 4) + ' of $96: divide by 4. In the same way, 50% is ' + fr(1, 2, ',') + ' 20% is ' + fr(1, 5) + ' and 12.5% is ' + fr(1, 8, '.'),
  show(stage) { stage.append(h(barPic(JKT_DONE))); }
},

/* 6 */ {
  prompt: 'Match each percentage to its fraction.',
  why: () => whyBox('<div class="cf-eqs">' +
      '<p>20% = ' + fr(20, 100) + ' = ' + fr(1, 5) + '</p><p>25% = ' + fr(25, 100) + ' = ' + fr(1, 4) + '</p>' +
      '<p>75% = ' + fr(75, 100) + ' = ' + fr(3, 4) + '</p><p>12.5% = ' + fr(1, 8) + '</p></div>', 11, [
    'Write each percentage over 100, then simplify. 75% is three lots of 25%, so it is ' + fr(3, 4, '.'),
    '12.5% is half of 25%, so it is half of ' + fr(1, 4, ',') + ' which is ' + fr(1, 8, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const mt = makeMatch(ctl, PCTS.map((p, i) => ({ name: p + '%', say: p + ' per cent', want: WANT[i] })), FRS.map(f => fr(f[0], f[1])), ctx);
    const next = { 20: 'How many lots of 20% make 100%? That number is the denominator.', 25: 'How many lots of 25% make 100%? That number is the denominator.',
      75: '75% is three lots of 25%. Start from the fraction for 25%.', 12.5: '12.5% is half of 25%. Start from the fraction for 25%.' };
    return {
      check() {
        const wrong = mt.wrong();
        if (!wrong.length) return true;
        wrong.forEach(i => mt.bad(i));
        const i = wrong[0], p = PCTS[i], f = FRS[mt.picks()[i]], F = fr(f[0], f[1]);
        const test = f[0] === 3 ? F + ' is more than one half, and ' + p + '% is less than 50%.'
          : p === 75 ? F + ' is less than one half, and 75% is more than 50%.'
          : f[1] + ' lots of ' + p + '% make ' + f[1] * p + '%, not 100%, so ' + p + '% is not ' + F + '.';
        return 'Look at ' + p + '%. ' + test + ' ' + next[p] + (wrong.length > 1 ? ' Then check the other highlighted row' + (wrong.length > 2 ? 's' : '') + ' the same way.' : '');
      },
      win: () => '20% = ' + fr(1, 5, ',') + ' 25% = ' + fr(1, 4, ',') + ' 75% = ' + fr(3, 4) + ' and 12.5% = ' + fr(1, 8, '.') + ' Each pair is one number written in two forms.',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* 7 */ {
  prompt: 'A quiz has 80 questions. Zoe gets 75% of them right. How many questions does she get right?',
  why: () => whyBox(barPic(Object.assign({ pieces: rep(3, { pct: 25, lab: '20' }).concat([{ pct: 25, lab: '20', off: true }]), top: '60' }, QUIZ)), 26, [
    '75% is ' + fr(3, 4, '.') + ' One quarter of 80 is ' + mx('80 ÷ 4 = 20') + '.',
    'Three quarters is three lots of that: ' + mx('3 × 20 = 60') + ' questions.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 75 }], top: '?' }, QUIZ));
    const ans = makeAnswer(ctl, 'Questions right:', ctx);
    const q = 'Find one quarter of 80 first.';
    return {
      check() {
        const v = ans.value();
        if (v === 60) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 20) return '20 questions is 25%, one quarter. 75% is more than one quarter: count the quarters in the shaded part of the bar.';
        if (v === 75) return '75% does not mean 75 questions. It means 75 out of every 100, and this quiz has only 80 questions. ' + q;
        if (v === 5) return '5 is 80 − 75. The percentage is not taken away as questions. ' + q;
        if (v === 40) return '40 questions is 50%, one half. 75% is more than that. ' + q;
        if (v === 6000) return 'You multiplied 75 by 80 but did not divide by 100. That is more than the whole quiz. ' + q;
        return '75% is three quarters. ' + q;
      },
      win: () => '60 questions. 75% is ' + fr(3, 4, ':') + ' one quarter of 80 is 20, and ' + mx('3 × 20 = 60') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ pieces: rep(3, { pct: 25, lab: '20' }).concat([{ pct: 25, lab: '20', off: true }]), top: '60' }); bar.mark('good'); },
      solve() { ans.set(60); }
    };
  }
},

/* 8 */ {
  prompt: 'A calculation reads ' + mx('0.3 × 250') + '. First write 0.3 as a percentage.',
  sub: 'This bar is 1 whole. It is labelled in decimals along the top and in percentages along the bottom.',
  why: () => whyBox(barPic(Object.assign({ pieces: rep(3, { pct: 10, lab: '0.1' }), top: '0.3' }, DEC)), 26, [
    '0.3 is 3 tenths, and each tenth of the bar is 10%.',
    '3 tenths is ' + fr(3, 10) + ' = ' + fr(30, 100, ',') + ' which is 30%. (3% would be 0.03.)'
  ]),
  then: {
    prompt: 'So ' + mx('0.3 × 250') + ' is 30% of 250. Work it out.',
    why: () => whyBox(barPic(Object.assign({ pieces: rep(3, { pct: 10, lab: '25' }), top: '75' }, N250)), 26, [
      '10% of 250 is ' + mx('250 ÷ 10 = 25') + '.',
      '30% is three lots of 10%: ' + mx('3 × 25 = 75') + ', so ' + mx('0.3 × 250 = 75') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      bar.mark('');
      bar.set(Object.assign({ pieces: rep(3, { pct: 10 }), top: '?' }, N250));
      const ans = makeAnswer(ctl, '30% of 250:', ctx);
      const ten = 'Find 10% of 250 first. 30% is three lots of it.';
      return {
        check() {
          const v = ans.value();
          if (v === 75) return true;
          ans.mark('bad');
          if (parseFloat(ans.raw()) === 7.5) return '7.5 is 3% of 250. 0.3 is 3 tenths, which is 30%. ' + ten;
          if (isNaN(v)) return WHOLE;
          if (v === 25) return '25 is 10% of 250. 30% is three of those parts.';
          if (v === 30) return '30% does not mean 30. It means 30 out of every 100, and 250 is more than 100. ' + ten;
          if (v === 750) return '750 is 3 × 250. That is more than the whole 250, and 30% is less than the whole. ' + ten;
          if (v === 83 || v === 84) return 'You divided 250 by 3. That finds one third, which is a little more than 30%. ' + ten;
          if (v === 220) return '220 is 250 − 30. The percentage is not taken away as a number. ' + ten;
          return ten;
        },
        win: () => '75. 10% of 250 is 25, and ' + mx('3 × 25 = 75') + '. Reading 0.3 as 30% turned a decimal multiplication into three lots of 10%.',
        won() { ans.mark('good'); ans.lock(); bar.set({ pieces: rep(3, { pct: 10, lab: '25' }), top: '75' }); bar.mark('good'); },
        solve() { ans.set(75); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 30 }], top: '0.3', noPct: true }, DEC));
    const ans = makeAnswer(ctl, '0.3 =', ctx, '', '%');
    const tenths = 'The shaded part is 0.3 of the bar. Each tick is one tenth of the bar: what percentage is one tenth?';
    return {
      bar,
      check() {
        const v = ans.value(), raw = ans.raw();
        if (v === 30) return true;
        ans.mark('bad');
        if (/^0?\.30*$/.test(raw)) return '0.3 is the decimal. A percentage is a number out of 100. ' + tenths;
        if (isNaN(v)) return WHOLE;
        if (v === 3) return '3% is 3 hundredths, which is 0.03. The digit 3 in 0.3 is in the tenths place. ' + tenths;
        if (v === 300) return '300% is 3 wholes. 0.3 is less than 1 whole, so it is less than 100%. ' + tenths;
        if (v === 33) return '33% is close to one third. 0.3 is exactly 3 tenths. ' + tenths;
        return tenths;
      },
      win: () => '30%. 0.3 is 3 tenths, and each tenth is 10%.',
      won() { ans.mark('good'); ans.lock(); bar.set({ noPct: false, pieces: rep(3, { pct: 10, lab: '0.1' }) }); bar.mark('good'); },
      solve() { ans.set(30); },
      recap: () => '0.3 is the same as 30%.'
    };
  }
},

/* 9 */ {
  prompt: 'A 240 g box of cereal is 5% sugar. How many grams of sugar is that?',
  sub: 'This bar is only the first 10% of the box.',
  why: () => whyBox(barPic(Object.assign({ pieces: [{ pct: 5, lab: '12 g' }, { pct: 5, lab: '12 g', off: true }], top: '12 g' }, BOX)), 26, [
    '10% is ' + fr(1, 10, ':') + ' ' + mx('240 ÷ 10 = 24') + ' g.',
    '5% is half of 10%: ' + mx('24 ÷ 2 = 12') + ' g.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 5 }], top: '?', ends: false }, BOX));
    const ans = makeAnswer(ctl, 'Sugar:', ctx, '', 'g');
    const ten = 'Find 10% of 240 g first. 5% is half of it.';
    return {
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 24) return '24 g is 10% of the box. 5% is half of that.';
        if (v === 48) return '48 is 240 ÷ 5. Dividing by 5 finds one fifth of the box, which is 20%, not 5%. ' + ten;
        if (v === 5) return '5% does not mean 5 g. It means 5 out of every 100, and this box is 240 g. ' + ten;
        if (v === 235) return '235 is 240 − 5. The percentage is not taken away as grams. ' + ten;
        if (v === 120) return '120 g is half of the box, which is 50%. 5% is half of 10%.';
        if (v === 1200) return 'You multiplied 5 by 240 but did not divide by 100. That is more than the whole box. ' + ten;
        return ten;
      },
      win: () => '12 g. 10% of 240 g is 24 g, and 5% is half of that.',
      won() { ans.mark('good'); ans.lock(); bar.set({ pieces: [{ pct: 5, lab: '12 g' }, { pct: 5, lab: '12 g', off: true }], top: '12 g', ends: true }); bar.mark('good'); },
      solve() { ans.set(12); }
    };
  }
},

/* 10 */ {
  prompt: 'A book has 300 pages. Dee has read 11% of it. How many pages has she read?',
  sub: '11% does not simplify to an easy fraction, so find 1% first.',
  why: () => whyBox(barPic(Object.assign({ pieces: [{ pct: 10, lab: '30' }, { pct: 1 }], top: '33' }, BOOK)), 26, [
    '1% is ' + fr(1, 100, ':') + ' ' + mx('300 ÷ 100 = 3') + ' pages. 11% is 11 lots of it: ' + mx('11 × 3 = 33') + '.',
    'Check with 10% + 1%: ' + mx('30 + 3 = 33') + ' pages.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 10 }, { pct: 1 }], top: '?' }, BOOK));
    const ans = makeAnswer(ctl, 'Pages read:', ctx);
    const one = 'Find 1% of 300 by dividing by 100. Then take 11 lots of it.';
    return {
      check() {
        const v = ans.value();
        if (v === 33) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 30) return '30 pages is 10% of the book. Dee has read 1% more than that.';
        if (v === 3) return '3 pages is 1% of the book. 11% is 11 lots of that.';
        if (v === 11) return '11% does not mean 11 pages. It means 11 out of every 100, and this book has 3 hundreds.';
        if (v === 27) return 'You divided 300 by 11. Dividing by the percentage does not find it. ' + one;
        if (v === 289) return '289 is 300 − 11. The percentage is not taken away as pages. ' + one;
        if (v === 330) return '330 is more than the whole book. It is 11 lots of 30 pages, and 30 pages is 10%. You need 11 lots of 1%.';
        if (v === 31) return '31 is 30 + 1. The last piece is 1% of 300 pages, which is not 1 page.';
        return one;
      },
      win: () => '33 pages. 1% of 300 is 3, and ' + mx('11 × 3 = 33') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ pieces: [{ pct: 10, lab: '30' }, { pct: 1 }], top: '33' }); bar.mark('good'); },
      solve() { ans.set(33); }
    };
  }
},

/* 11 */ {
  prompt: 'An energy bill is $180. It is paid late, so a 10% late fee is added. How much is the fee?',
  why: () => whyBox(barPic(Object.assign({}, BILL, { pieces: [{ pct: 100, lab: '$180' }, { pct: 10, lab: '$18' }], from: 100, top: '$18' })), 26, [
    'The fee is 10% of the $180 bill, and 10% is ' + fr(1, 10, '.'),
    mx('$180 ÷ 10 = $18') + '.'
  ]),
  then: {
    prompt: 'What is the new bill, with the late fee added?',
    why: () => whyBox(barPic(BILL_DONE), 26, [
      'The new bill is the old bill and the fee together: 100% + 10%.',
      mx('$180 + $18 = $198') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      bar.mark('');
      bar.set({ pieces: [{ pct: 100, lab: '$180' }, { pct: 10, lab: '$18' }], from: 0, top: '?' });
      const ans = makeMoney(ctl, 'New bill:', ctx);
      return {
        check() {
          const c = ans.cents();
          if (c === 19800) return true;
          ans.mark('bad');
          if (isNaN(c)) return MONEY;
          if (c === 1800) return '$18 is the fee, not the bill. The fee is added on top of the $180, so the new bill is more than $180.';
          if (c === 19000) return '$190 adds $10. The fee is 10% of the bill, and you found that it is not $10.';
          if (c === 16200) return 'You took the fee off. A late fee makes the bill bigger, so add it.';
          if (c === 18000) return '$180 is the bill before the fee. Add the fee to it.';
          if (c === 36000) return '$360 is double the bill. The fee is only the small piece at the end of the bar.';
          return 'The new bill is the whole bar: the $180 and the fee together.';
        },
        win: () => '$198. The fee is added to the bill: ' + mx('$180 + $18 = $198') + '.',
        won() { ans.mark('good'); ans.lock(); bar.set(BILL_DONE); bar.mark('good'); },
        solve() { ans.set(19800); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({}, BILL, { pieces: [{ pct: 100, lab: '$180' }, { pct: 10 }], from: 100, top: '?' }));
    const ans = makeMoney(ctl, 'Late fee:', ctx);
    const tenth = 'What fraction is 10%? Find that fraction of $180.';
    return {
      bar,
      check() {
        const c = ans.cents();
        if (c === 1800) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 1000) return NOT_DOLLARS(10, 'the bill') + ' ' + tenth;
        if (c === 180) return '$1.80 is 1% of the bill: that is dividing by 100. ' + tenth;
        if (c === 19800) return 'That is the bill with the fee added. This question asks for the fee alone.';
        if (c === 19000) return '$190 is the bill with $10 added. This question asks for the fee alone, and 10% of $180 is not $10.';
        if (c === 17000) return '$170 is 180 − 10. The percentage is not taken away as dollars. ' + tenth;
        if (c === 180000) return 'You multiplied by 10. The fee is a small part of the bill. ' + tenth;
        return tenth;
      },
      win: () => '$18. 10% is ' + fr(1, 10, ',') + ' and ' + mx('$180 ÷ 10 = $18') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ pieces: [{ pct: 100, lab: '$180' }, { pct: 10, lab: '$18' }], top: '$18' }); bar.mark('good'); },
      solve() { ans.set(1800); },
      recap: () => 'The 10% late fee on the $180 bill is $18.'
    };
  }
},

/* 12 */ {
  prompt: 'A $60 pair of shoes has a 25% discount. What is the sale price?',
  why: () => whyBox(barPic(SHOES_DONE), 26, [
    'Find the discount first. 25% is ' + fr(1, 4, ',') + ' and ' + mx('$60 ÷ 4 = $15') + '.',
    'Then take it off the price: ' + mx('$60 − $15 = $45') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({}, SHOES, { pieces: [{ pct: 75 }, { pct: 25, lab: '25% off', off: true }], top: '?' }));
    const ans = makeMoney(ctl, 'Sale price:', ctx);
    return {
      check() {
        const c = ans.cents();
        if (c === 4500) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 1500) return '$15 is the discount, the part that comes off. The sale price is what is left to pay: the shaded part of the bar.';
        if (c === 3500) return '$35 is 60 − 25. 25% off does not mean $25 off: find 25% of $60 first, then take that away.';
        if (c === 7500) return 'You added the discount. A discount comes off the price, so the sale price is less than $60.';
        if (c === 6000) return '$60 is the price before the discount.';
        if (c === 3000) return '$30 would be half price, which is 50% off. This discount is 25%.';
        if (c === 2500) return NOT_DOLLARS(25, 'the price') + ' Find 25% of $60, then take it away from $60.';
        return 'Two steps: find 25% of $60, then take it away from $60.';
      },
      win: () => '$45. The discount is ' + mx('$60 ÷ 4 = $15') + ', and ' + mx('$60 − $15 = $45') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set(SHOES_DONE); bar.mark('good'); },
      solve() { ans.set(4500); }
    };
  }
},

/* 13 */ {
  prompt: 'Solar panels cut a $240 power bill by 12.5%. What is the new bill?',
  why: () => whyBox(barPic(Object.assign({}, SOLAR, { pieces: [{ pct: 87.5, lab: '$210' }, { pct: 12.5, lab: '$30', off: true }], top: '$210' })), 26, [
    '12.5% is ' + fr(1, 8, ',') + ' and ' + mx('$240 ÷ 8 = $30') + ' (halve three times: $120, $60, $30).',
    'The bill is cut by $30: ' + mx('$240 − $30 = $210') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({}, SOLAR, { pieces: [{ pct: 87.5 }, { pct: 12.5, lab: '12.5%', off: true }], top: '?' }));
    const ans = makeMoney(ctl, 'New bill:', ctx);
    const two = 'Find 12.5% of $240, which is one eighth of it, then take that away from $240.';
    return {
      check() {
        const c = ans.cents();
        if (c === 21000) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 3000) return '$30 is the amount the bill is cut by. The new bill is what is left to pay: the shaded part of the bar.';
        if (c === 22750) return '$227.50 is 240 − 12.50. A cut of 12.5% does not mean $12.50 off. ' + two;
        if (c === 27000) return 'You added the 12.5%. The panels cut the bill, so the new bill is less than $240.';
        if (c === 18000) return '$180 takes off $60, which is one quarter, 25%. 12.5% is half of that.';
        if (c === 24000) return '$240 is the bill before the cut.';
        if (c === 22800) return '$228 takes off $12. 12.5% does not mean about $12. ' + two;
        if (c === 6000) return '$60 is one quarter of the bill, 25%. The cut is 12.5%, which is half of that, and the question asks for what is left to pay.';
        return 'Two steps. ' + two;
      },
      win: () => '$210. The cut is ' + mx('$240 ÷ 8 = $30') + ', and ' + mx('$240 − $30 = $210') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ pieces: [{ pct: 87.5, lab: '$210' }, { pct: 12.5, lab: '$30', off: true }], top: '$210' }); bar.mark('good'); },
      solve() { ans.set(21000); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Find the percentage first. Then <b>add</b> it for an increase or <b>subtract</b> it for a discount.',
  sub: 'A 10% fee on $180 is $18, so the new bill is ' + mx('$180 + $18 = $198') + '. A 25% discount on $60 is $15, so the sale price is ' + mx('$60 − $15 = $45') + '.',
  show(stage) { stage.append(h(barPic(BILL_DONE))); }
},

/* 15 */ {
  prompt: 'Which is more: 30% of 50, or 50% of 30?',
  why: () => whyBox('<div class="cf-two">' + barPic({ total: 50, fmt: String, say: 'the number 50', pieces: rep(3, { pct: 10, lab: '5' }), top: '15' }) +
      barPic({ total: 30, fmt: String, say: 'the number 30', step: 50, pieces: [{ pct: 50, lab: '15' }], top: '15' }) + '</div>', 24, [
    '30% of 50 is three lots of 10%: ' + mx('3 × 5 = 15') + '. 50% of 30 is half of 30, which is also 15.',
    'Both are ' + mx('30 × 50 ÷ 100') + ', so you can swap the two numbers and use whichever is quicker.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['They are equal', '30% of 50', '50% of 30'], ctx);
    ch.wrap.classList.add('cf-three');
    const both = 'Work out both: 10% of 50 gives you 30% of 50, and 50% of 30 is a half.';
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return '50 is the bigger amount, but 30% is the smaller percentage. ' + both;
        return '50% is the bigger percentage, but 30 is the smaller amount. ' + both;
      },
      win: () => 'They are equal: both are 15. 50% of 30 is the quicker one to find, because it is just a half.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 16 */ {
  prompt: 'An $80 jacket is 20% off. What is the sale price? Agree or disagree with each student.',
  why: () => whyBox(barPic({ total: 8000, fmt: dollars, step: 20, noPct: true, pieces: [{ pct: 80, lab: '$64' }, { pct: 20, lab: '$16 off', off: true }], top: '$64' }), 26, [
    '20% is ' + fr(1, 5, ',') + ' so the discount is ' + mx('$80 ÷ 5 = $16') + '. It is also two lots of 10%: ' + mx('2 × $8 = $16') + '.',
    'The sale price is ' + mx('$80 − $16 = $64') + '. $20 off would be 20% of $100, not of $80.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“$60. 20% off means $20 off.”', agree: false,
        hint: '20% means 20 out of every 100. Is the jacket $100?', why: '20% of $80 is $16, not $20. The amount depends on the price.' },
      { who: who[1], say: '“$64. One fifth of 80 is 16.”', agree: true,
        hint: 'Is 20% the same as one fifth? Find one fifth of $80, then take it off the price.', why: '20% is one fifth: ' + mx('80 ÷ 5 = 16') + ', and ' + mx('80 − 16 = 64') + '.' },
      { who: who[2], say: '“$64. 10% is $8, so 20% is $16, and ' + mx('80 − 16 = 64') + '.”', agree: true,
        hint: 'Is 20% two lots of 10%? Check each of Cam’s steps.', why: 'Two lots of 10% is $16, and ' + mx('80 − 16 = 64') + '.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam both get $64. Ben uses the fraction and Cam builds from 10%: two forms, one answer. Then both subtract the discount.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'One number, three forms'], [5, 'Which is quickest?'], [10, 'Add it on, take it off'], [14, 'Compare']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A fraction, a decimal and a percentage can be the same number.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(fr(1, 8)) + '<span>50%, 25%, 12.5%, 20% and 10% are ' + fr(1, 2, ',') + ' ' + fr(1, 4, ',') + ' ' + fr(1, 8, ',') + ' ' + fr(1, 5) + ' and ' + fr(1, 10, '.') + '</span></li>' +
    '<li>' + art('0.25') + '<span>Choose the form that makes the calculation short: 25% of $96 is $96 ÷ 4.</span></li>' +
    '<li>' + art('+') + '<span>An increase: find the percentage, then add it. $180 + $18 = $198.</span></li>' +
    '<li>' + art('−') + '<span>A discount: find the percentage, then subtract it. $60 − $15 = $45.</span></li></ul>'));
}
