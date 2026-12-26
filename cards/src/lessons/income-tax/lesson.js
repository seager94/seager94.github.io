/* Income tax (Year 8, AC9M8N05) */
// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['tax bracket', 'income tax'];

// The tax table. Australian resident rates for 2026–27, from the Australian Taxation Office, "Tax rates – Australian resident"
// (ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents), read 22 December 2026. They do not include the Medicare levy.
// to: the top of the bracket in dollars (null = no top); rate: cents for each $1 in the bracket; base: the tax on all the income
// below the bracket, as the table prints it.
// The 15c rate is legislated to drop to 14c from 1 July 2027: update this constant, and every number in the cards, then.
const TAX = {
  caption: 'ATO resident rates 2026–27',
  rows: [
    { to: 18200, rate: 0, base: 0 },
    { to: 45000, rate: 15, base: 0 },
    { to: 135000, rate: 30, base: 4020 },
    { to: 190000, rate: 37, base: 31020 },
    { to: null, rate: 45, base: 51370 }
  ]
};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const commas = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
// Money is kept in cents so that amounts are exact.
const dollars = c => '$' + (c % 100 === 0 ? commas(c / 100) : (c / 100).toFixed(2));
// A whole number of dollars: a comma in every amount over $999.
const D = n => '$' + commas(n);

// The part of an income in each bracket: [{ amt: dollars in the bracket, rate, tax: dollars of tax on them, hi: the top of the piece }]
function pieces(income) {
  const out = [];
  let lower = 0;
  for (const r of TAX.rows) {
    const top = r.to == null ? income : Math.min(income, r.to);
    if (top > lower) out.push({ amt: top - lower, rate: r.rate, tax: (top - lower) * r.rate / 100, hi: top });
    if (r.to == null || income <= r.to) break;
    lower = r.to;
  }
  return out;
}

/* ---------- components ---------- */
function makeChoices(host, items, ctx) {
  const wrap = h('<div class="choices" role="group"></div>');
  const btns = items.map(html => {
    const b = h('<button type="button" class="choice" aria-pressed="false">' + html + '</button>');
    b.onclick = () => {
      btns.forEach(x => { x.setAttribute('aria-pressed', x === b); x.classList.remove('bad', 'good'); });
      ctx.touch(true);
    };
    wrap.append(b);
    return b;
  });
  host.append(wrap);
  return {
    wrap,
    sel: () => btns.findIndex(b => b.getAttribute('aria-pressed') === 'true'),
    mark: (i, c) => btns[i].classList.add(c),
    set: k => btns.forEach((b, i) => b.setAttribute('aria-pressed', i === k)),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

// The typed answers share one shape: get() is the number typed (NaN if it cannot be read), bad is the message for NaN.
const typed = (row, get, bad, ctx) => {
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  return { get: () => get(inp.value.trim()), bad, mark: c => inp.classList.add(c), lock: () => { inp.disabled = true; }, inp };
};
const MONEY = 'Type the amount in dollars, using digits, like 250.';
const WHOLE = 'Type a whole number, using digits only.';

// A whole-number answer. post: a unit after the box. A typed $, % or unit and a comma in a large number are ignored.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="it-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="9">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
  host.append(row);
  const a = typed(row, s => {
    const v = s.replace(/^\$\s*/, '').replace(/\s*(%|[a-z]+)$/i, '').replace(/(\d),(?=\d{3})/g, '$1').trim().replace(/\.0+$/, '');
    return /^\d+$/.test(v) ? +v : NaN;
  }, WHOLE, ctx);
  a.set = v => { a.inp.value = v; };
  return a;
}

// A money answer in dollars and cents, kept as cents. 4.5, 4.50 and $4.50 are all read as 450 cents. A minus sign in front
// is read as a negative amount, so that a card can answer it.
function makeMoney(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="it-box"><span class="m">$</span>' +
    '<input id="ans" class="it-wide" type="text" inputmode="decimal" autocomplete="off" maxlength="12"></span></div>');
  host.append(row);
  const a = typed(row, s => {
    const neg = /^[-−]/.test(s);
    const v = s.replace(/^[-−]\s*/, '').replace(/^\$\s*/, '').replace(/(\d),(?=\d{3})/g, '$1');
    return /^(\d+(\.\d{1,2})?|\.\d{1,2})$/.test(v) ? (neg ? -1 : 1) * Math.round(parseFloat(v) * 100) : NaN;
  }, MONEY, ctx);
  a.set = c => { a.inp.value = c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2); };
  return a;
}

// The tax table, built from TAX.
function tableHTML() {
  let lower = 0;
  const rows = TAX.rows.map((r, i) => {
    const range = r.to == null ? D(lower + 1) + ' and over' : (i ? D(lower + 1) : '0') + ' – ' + D(r.to);
    const over = r.rate + 'c for each $1 over ' + D(lower);
    const tax = r.rate === 0 ? 'Nil' : r.base ? D(r.base) + ' plus ' + over : over;
    lower = r.to;
    return '<tr><td>' + range + '</td><td>' + tax + '</td></tr>';
  }).join('');
  return '<div class="it-tabwrap"><table class="it-tab"><thead><tr><th scope="col">Taxable income</th><th scope="col">Tax on this income</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<p class="it-cap">' + TAX.caption + '</p></div>';
}
const TABLE = tableHTML();

// The bracket bar: an income cut at the tax thresholds. Each piece holds the dollars of the income that fall in that bracket,
// with the rate on those dollars above it and the tax on them below it. Yellow is a known amount; a blue ? is the amount to find.
// A narrow piece is given a minimum width so that its labels fit, so the bar is close to scale, not exactly to scale.
// o: { ask: the index of the piece whose number of dollars is still to find,
//      tax: for each piece, true (show the tax on it), '?' (the tax is to find) or a falsy value (show nothing) }
function bracketBar(income, o) {
  o = o || {};
  const ps = pieces(income), x0 = 24, W = 472, y = 18, H = 30;
  const raw = ps.map(p => Math.max(p.amt / income, 0.17)), sum = raw.reduce((a, b) => a + b, 0);
  const f = v => v.toFixed(2), tax = o.tax || [];
  let x = x0, s = '', say = 'An income of ' + D(income) + ' cut at the tax thresholds.';
  s += '<line class="it-tk" x1="' + x0 + '" y1="' + (y + H) + '" x2="' + x0 + '" y2="' + (y + H + 5) + '"/><text class="it-cut" x="' + x0 + '" y="' + (y + H + 17) + '" text-anchor="middle">$0</text>';
  ps.forEach((p, i) => {
    const w = raw[i] / sum * W, cx = f(x + w / 2), ask = o.ask === i, rate = p.rate ? p.rate + 'c per $1' : 'tax-free';
    s += '<rect class="' + (ask ? 'it-ask' : 'it-on') + '" x="' + f(x) + '" y="' + y + '" width="' + f(w) + '" height="' + H + '"/>' +
      '<text class="it-rate" x="' + cx + '" y="' + (y - 6) + '" text-anchor="middle">' + rate + '</text>' +
      '<text class="it-in' + (ask ? ' q' : '') + '" x="' + cx + '" y="' + (y + H / 2 + (ask ? 6.5 : 4.5)) + '" text-anchor="middle">' + (ask ? '?' : D(p.amt)) + '</text>' +
      '<line class="it-tk" x1="' + f(x + w) + '" y1="' + (y + H) + '" x2="' + f(x + w) + '" y2="' + (y + H + 5) + '"/>' +
      '<text class="it-cut" x="' + f(x + w) + '" y="' + (y + H + 17) + '" text-anchor="middle">' + D(p.hi) + '</text>';
    if (tax[i]) s += '<text class="it-tax" x="' + cx + '" y="' + (y + H + 37) + '" text-anchor="middle">tax ' + (tax[i] === '?' ? '<tspan class="q">?</tspan>' : D(p.tax)) + '</text>';
    say += ' ' + (ask ? 'A number of dollars still to find' : D(p.amt)) + (p.rate ? ' at ' + p.rate + ' cents for each dollar' : ' tax-free') +
      (tax[i] === '?' ? ', tax still to find' : tax[i] ? ', tax ' + D(p.tax) : '') + '.';
    x += w;
  });
  return '<svg class="it-bar" viewBox="0 0 520 ' + (tax.some(t => t) ? 94 : 72) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const all = (income, v) => pieces(income).map(() => v);             // the same tax setting for every piece
const upTo = income => pieces(income).map((_, i, a) => i < a.length - 1 ? true : '?');   // every tax shown but the last, which is to find

// A picture on a card: set() replaces what it shows.
function makePic(host, html) {
  const box = h('<div class="it-picbox"></div>');
  box.innerHTML = html;
  host.append(box);
  return {
    set(x) { box.innerHTML = x; },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

// Why? panels: the card's picture, width in rem, above two short lines of working.
const whyBox = (pic, width, lines) => '<div class="it-wy"><div class="it-wy-pic" style="width:' + width + 'rem"><div class="it-picbox">' + pic + '</div></div><div class="it-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// A card (or one part of a two-part card) with one typed answer, with or without a picture.
// o: { pic: the picture at the start (part 2 of a card may leave it out and keep part 1's picture),
//      input(ctl, ctx): the answer component, ans: the right value, own: { wrong value: its feedback }, neg: feedback for a
//      negative amount, last: feedback for any other wrong value, win, done: the picture once the answer is right,
//      recap: part 1's line above part 2 }
function Q(o) {
  return function (stage, ctl, ctx, p1) {
    let pic = p1 && p1.pic;
    if (pic) { pic.mark(''); if (o.pic) pic.set(o.pic); }
    else if (o.pic) pic = makePic(stage, o.pic);
    else stage.hidden = true;
    const a = o.input(ctl, ctx);
    return {
      pic,
      check() {
        const v = a.get();
        if (v === o.ans) return true;
        a.mark('bad');
        if (isNaN(v)) return a.bad;
        if (v < 0) return o.neg || 'The amount is not negative. Type it without a minus sign.';
        return o.own[v] || o.last;
      },
      win: o.win,
      won() { a.mark('good'); a.lock(); if (pic && o.done) { pic.set(o.done); pic.mark('good'); } },
      solve() { a.set(o.ans); },
      recap: o.recap
    };
  };
}
const money = label => (ctl, ctx) => makeMoney(ctl, label, ctx);
const whole = (label, post) => (ctl, ctx) => makeAnswer(ctl, label, ctx, post);

// One choice from three, with or without a picture. o: { pic, items, right, fb: feedback for each wrong choice, win, long }
function pickOne(o) {
  return function (stage, ctl, ctx) {
    if (o.pic) makePic(stage, o.pic); else stage.hidden = true;
    const ch = makeChoices(ctl, o.items, ctx);
    ch.wrap.classList.add(o.long ? 'it-long' : 'it-three');
    return {
      check() { const s = ch.sel(); if (s === o.right) return true; ch.mark(s, 'bad'); return o.fb[s]; },
      win: o.win,
      won() { ch.mark(o.right, 'good'); ch.lock(); },
      solve() { ch.set(o.right); }
    };
  };
}

/* ---------- the pictures ---------- */
const BEN_ASK = bracketBar(28200, { ask: 1 });
const BEN = bracketBar(28200);
const BEN_TAX_ASK = bracketBar(28200, { tax: upTo(28200) });
const BEN_TAX = bracketBar(28200, { tax: all(28200, true) });
const B45_ASK = bracketBar(45000, { tax: upTo(45000) });
const B45 = bracketBar(45000, { tax: all(45000, true) });
const B60_ASK = bracketBar(60000, { ask: 2 });
const B60 = bracketBar(60000);
const B60_TAX_ASK = bracketBar(60000, { tax: upTo(60000) });
const B60_TAX = bracketBar(60000, { tax: all(60000, true) });
const B90 = bracketBar(90000);
const B90_TAX = bracketBar(90000, { tax: all(90000, true) });
const CAM = bracketBar(46000, { tax: all(46000, true) });
const B135_ASK = bracketBar(135000, { tax: upTo(135000) });
const B135 = bracketBar(135000, { tax: all(135000, true) });
const B150_ASK = bracketBar(150000, { ask: 3 });
const B150 = bracketBar(150000);
const B150_TAX_ASK = bracketBar(150000, { tax: upTo(150000) });
const B150_TAX = bracketBar(150000, { tax: all(150000, true) });
const B200_TAX = bracketBar(200000, { tax: all(200000, true) });
const DEE = bracketBar(79000, { tax: all(79000, true) });
const JO = bracketBar(136000, { tax: all(136000, true) });

/* ---------- cards ---------- */
const cards = [

/* 1 */ {
  prompt: 'Ava earns $18,000 a year from a weekend job. Use the tax table to find her income tax for the year.',
  sub: 'Your first job will come with a table like this one.',
  why: () => whyBox(TABLE, 26, [
    '$18,000 is between 0 and $18,200, so it is in the first row of the table.',
    'The tax in that row is nil. The first $18,200 a person earns in a year is tax-free.'
  ]),
  then: {
    prompt: 'Ben earns $28,200 a year. How many of his dollars are over $18,200?',
    sub: 'The bar shows Ben’s income, cut at $18,200.',
    why: () => whyBox(BEN, 26, [
      mx('$28,200 − $18,200 = $10,000') + '.',
      'The first $18,200 is tax-free for Ben too. Only the $10,000 over it is taxed.'
    ]),
    build: Q({
      pic: TABLE + BEN_ASK, input: whole('Over $18,200:', 'dollars'), ans: 10000,
      own: {
        28200: '$28,200 is all of Ben’s income. Some of it is under $18,200. How much is over?',
        18200: '$18,200 is the tax-free part. The question asks how many dollars Ben earns beyond it.',
        1500: 'That is an amount of tax. This question asks only how many of Ben’s dollars are over $18,200.',
        46400: 'You added. How far past $18,200 does $28,200 go?',
        9999: 'The second row starts at $18,201, but it counts each $1 over $18,200. How far past $18,200 does $28,200 go?',
        1000: 'Check the place value. $28,200 is thousands of dollars past $18,200.'
      },
      last: 'How far past $18,200 does $28,200 go? Find the difference.',
      win: () => '10,000 dollars. ' + mx('$28,200 − $18,200 = $10,000') + '. Only these dollars are taxed.',
      done: TABLE + BEN
    })
  },
  build: Q({
    pic: TABLE, input: money('Income tax:'), ans: 0,
    own: {
      270000: '$2,700 is 15c for each of her $18,000. Look at the first column: which row of the table is $18,000 in?',
      1800000: '$18,000 is all of her income. Find the row of the table that $18,000 is in, then read across.',
      3000: '$30 is 15c for each of 200 dollars. But is $18,000 over $18,200? Find the row her income is in.',
      1820000: '$18,200 is where the first row ends. Find the row that $18,000 is in, then read the tax across from it.',
      20000: '$200 is how far she is below $18,200. Find the row her income is in, then read the tax across from it.'
    },
    last: 'Find the row of the table that $18,000 is in. Then read across to the second column.',
    win: () => '$0. $18,000 is in the first row, so the tax is nil. The first $18,200 a person earns in a year is tax-free.',
    recap: () => 'Ava earns $18,000, which is under $18,200, so she pays no income tax.'
  })
},

/* 2 */ {
  prompt: 'Ben pays 15c for each of those $10,000. How much income tax does he pay?',
  why: () => whyBox(BEN_TAX, 26, [
    '15c for each $1 is 15 out of every 100, which is 15%.',
    mx('$10,000 × 0.15 = $1,500') + '. Taking 15% of all $28,200 would give $4,230, which taxes the tax-free dollars too.'
  ]),
  build: Q({
    pic: TABLE + BEN_TAX_ASK, input: money('Income tax:'), ans: 150000,
    own: {
      423000: '$4,230 is 15% of all $28,200. The table says 15c for each $1 over $18,200, and the bar shows how many dollars that is.',
      15000: 'Check the size. 15c for each $1 is 15%, and 10% of $10,000 would already be $1,000.',
      1500000: 'Check the size. $15,000 would be more than the $10,000 being taxed. 15c is a small part of each dollar.',
      273000: '$2,730 is 15% of $18,200. Those are the tax-free dollars. The 15c applies to the dollars over $18,200.',
      1000000: '$10,000 is the part of his income that is taxed. The tax is 15c out of each of those dollars.'
    },
    last: '15c for each $1 is 15%. Find 15% of $10,000.',
    win: () => '$1,500. 15% of $10,000 is $1,500. The first $18,200 is not taxed at all.',
    done: TABLE + BEN_TAX
  })
},

/* 3 */ {
  prompt: 'What is the income tax on an income of $45,000?',
  why: () => whyBox(B45, 26, [
    mx('$45,000 − $18,200 = $26,800') + ' is taxed at 15c for each $1.',
    mx('$26,800 × 0.15 = $4,020') + ': 10% is $2,680 and 5% is $1,340.'
  ]),
  build: Q({
    pic: TABLE + B45_ASK, input: money('Income tax:'), ans: 402000,
    own: {
      675000: '$6,750 is 15% of all $45,000. The first $18,200 is tax-free, so the 15c applies only to the dollars over $18,200.',
      2680000: '$26,800 is the part of the income in the 15c bracket. The tax is 15c out of each of those dollars.',
      273000: '$2,730 is 15% of $18,200. Those are the tax-free dollars. Which dollars does the 15c apply to?',
      1350000: '$13,500 is 30% of $45,000. The 30c rate is for each $1 over $45,000, and this income has none.',
      40200: 'Check the size. 10% of $26,800 is $2,680, and 15% is more than that.',
      268000: '$2,680 is 10% of $26,800. The rate is 15c for each $1, which is 15%.'
    },
    last: '15c for each $1 is 15%. Find 15% of the $26,800 that is over $18,200.',
    win: () => '$4,020. 15% of $26,800 is $4,020. That is the $4,020 at the start of the next row of the table: the tax on the first $45,000.',
    done: TABLE + B45
  })
},

/* 4 */ {
  bridge: true,
  prompt: '<b>Tax brackets</b>: each rate applies only to the dollars inside that bracket.',
  sub: 'On $45,000, the first $18,200 is <b>tax-free</b> and only the next $26,800 is taxed at 15c for each $1.',
  show(stage) { stage.append(h('<div class="it-picbox">' + B45 + '</div>')); }
},

/* 5 */ {
  prompt: 'An income of $60,000 reaches into the 30c bracket. How many of its dollars are in that bracket?',
  sub: 'The first $18,200 is tax-free and the next $26,800 is taxed at 15c for each $1.',
  why: () => whyBox(B60, 26, [
    'The 30c bracket starts at $45,000.',
    mx('$60,000 − $45,000 = $15,000') + '. Check: ' + mx('$18,200 + $26,800 + $15,000 = $60,000') + '.'
  ]),
  then: {
    prompt: 'What is the total income tax on $60,000?',
    sub: 'Each piece of the bar is taxed at its own rate.',
    why: () => whyBox(B60_TAX, 26, [
      '30% of $15,000 is $4,500. The tax on the first $45,000 is still $4,020.',
      mx('$0 + $4,020 + $4,500 = $8,520') + '. Taking 30% of the whole $60,000 would give $18,000.'
    ]),
    build: Q({
      pic: TABLE + B60_TAX_ASK, input: money('Total tax:'), ans: 852000,
      own: {
        1800000: '$18,000 is 30% of all $60,000. Only the $15,000 over $45,000 is taxed at 30c. The dollars below that keep their lower rates.',
        450000: '$4,500 is the tax on the 30c piece alone. Add the tax on the 15c piece.',
        402000: '$4,020 is the tax on the 15c piece alone. Add the tax on the 30c piece.',
        900000: '$9,000 is 15% of all $60,000. Each piece of the bar has its own rate, and the first piece is tax-free.',
        225000: '$2,250 is 15% of $15,000. The dollars over $45,000 are taxed at 30c for each $1.'
      },
      last: 'Find 30% of $15,000. Then add the tax on the other pieces of the bar.',
      win: () => '$8,520. ' + mx('$4,020 + $4,500 = $8,520') + '. The table says the same: $4,020 plus 30c for each $1 over $45,000.',
      done: TABLE + B60_TAX
    })
  },
  build: Q({
    pic: TABLE + B60_ASK, input: whole('In the 30c bracket:', 'dollars'), ans: 15000,
    own: {
      60000: '$60,000 is the whole income. Most of it is below the 30c bracket.',
      45000: '$45,000 is where the 30c bracket starts. How far past $45,000 does $60,000 go?',
      41800: '$41,800 is every dollar over $18,200. But $26,800 of those are in the 15c bracket.',
      33200: 'You took away the $26,800 only. Take away everything below $45,000.',
      18000: '$18,000 is 30% of the whole income. This question asks how many dollars of the income are over $45,000.'
    },
    last: 'The 30c bracket starts at $45,000. How far past $45,000 does $60,000 go?',
    win: () => '15,000 dollars. ' + mx('$60,000 − $45,000 = $15,000') + '.',
    done: TABLE + B60,
    recap: () => 'On an income of $60,000, $15,000 is in the 30c bracket.'
  })
},

/* 6 */ {
  prompt: 'What is the income tax on $90,000?',
  why: () => whyBox(B90_TAX, 26, [
    mx('$90,000 − $45,000 = $45,000') + ' is in the 30c bracket, and 30% of $45,000 is $13,500.',
    mx('$4,020 + $13,500 = $17,520') + '. Taking 30% of the whole $90,000 would give $27,000.'
  ]),
  build: Q({
    pic: TABLE + B90, input: money('Income tax:'), ans: 1752000,
    own: {
      2700000: '$27,000 is 30% of all $90,000. The 30c rate applies only to each $1 over $45,000. The dollars below that keep their lower rates.',
      1350000: '$13,500 is the tax on the 30c piece alone. Add the tax on the first $45,000, which the table gives.',
      402000: '$4,020 is the tax on the first $45,000. Add 30c for each $1 over $45,000.',
      2556000: 'You added $4,020 to 30c for every dollar over $18,200. The 30c rate starts at $45,000. Between $18,200 and $45,000 the rate is 15c.',
      1077000: '$10,770 is 15c for every dollar over $18,200. The dollars over $45,000 are taxed at 30c.',
      3102000: '$31,020 is the tax on $135,000, from the fourth row. $90,000 is in the third row.'
    },
    last: 'Use the third row: $4,020 plus 30c for each $1 over $45,000. How many dollars is $90,000 over $45,000?',
    win: () => '$17,520. $90,000 is $45,000 over $45,000, and 30% of $45,000 is $13,500: ' + mx('$4,020 + $13,500 = $17,520') + '.',
    done: TABLE + B90_TAX
  })
},

/* 7 */ {
  prompt: 'Cam’s pay rises from $45,000 to $46,000 a year, which reaches the 30c bracket. How much extra income tax does Cam pay?',
  why: () => whyBox(CAM, 26, [
    'Tax on $45,000: $4,020. Tax on $46,000: ' + mx('$4,020 + $300 = $4,320') + '.',
    'The extra tax is $300, which is 30c for each of the extra $1,000. Every dollar below $45,000 is taxed just as before.'
  ]),
  build: Q({
    pic: TABLE, input: money('Extra tax:'), ans: 30000,
    own: {
      978000: '$9,780 taxes all $46,000 at 30c and takes off the old tax. Read the third row again: the 30c is for each $1 over $45,000. How many of Cam’s dollars are over $45,000?',
      15000: '$150 is 15c for each extra dollar. The extra dollars are over $45,000. Which row of the table are they in?',
      432000: '$4,320 is all of the tax on $46,000. How much more is that than the tax on $45,000?',
      1380000: '$13,800 is 30% of all $46,000. The 30c is only for each $1 over $45,000, and the question asks for the extra tax.',
      100000: '$1,000 is the pay rise. The tax takes only part of each extra dollar.',
      70000: '$700 is what Cam keeps from the rise. The question asks for the extra tax.',
      402000: '$4,020 is the tax Cam paid before the rise. The question asks how much more tax there is now.'
    },
    last: 'Only the dollars over $45,000 are taxed at 30c. How many of those does Cam have now?',
    win: () => '$300. Only the extra $1,000 is in the 30c bracket, and 30% of $1,000 is $300. The tax on the first $45,000 stays at $4,020.',
    done: TABLE + CAM
  })
},

/* 8 */ {
  prompt: 'So how much more does Cam take home in the year after the pay rise?',
  sub: 'The pay rise is $1,000 and the extra tax is $300.',
  why: () => whyBox(CAM, 26, [
    'Before: ' + mx('$45,000 − $4,020 = $40,980') + '. After: ' + mx('$46,000 − $4,320 = $41,680') + '.',
    mx('$41,680 − $40,980 = $700') + ', which is ' + mx('$1,000 − $300') + '. Cam pays more tax and still takes home more.'
  ]),
  build: Q({
    pic: CAM, input: money('Extra take-home:'), ans: 70000,
    neg: 'A negative amount would mean the pay rise left Cam with less. Only the extra $1,000 is taxed at 30c, and the tax on it is less than $1,000.',
    own: {
      30000: '$300 is the extra tax. Cam keeps the rest of the pay rise.',
      100000: '$1,000 is the whole pay rise. Some of it goes in tax.',
      130000: 'You added the tax. Tax comes out of the pay rise.',
      4168000: '$41,680 is everything Cam takes home after the rise. The question asks how much more that is than before.',
      85000: '$850 takes off 15c for each extra dollar. The extra dollars are in the 30c bracket.',
      0: 'The extra tax is less than the pay rise, so some of the rise is left.'
    },
    last: 'Take the extra tax away from the pay rise.',
    win: () => '$700. ' + mx('$1,000 − $300 = $700') + '. Cam pays more tax and still takes home more.'
  })
},

/* 9 */ {
  bridge: true,
  prompt: 'A pay rise never leaves you with less.',
  sub: 'Only the <b>extra</b> dollars are taxed at the higher rate. Every dollar below them is taxed just as before.',
  show(stage) { stage.append(h('<div class="it-picbox">' + CAM + '</div>')); }
},

/* 10 */ {
  prompt: 'What is the income tax on $135,000?',
  why: () => whyBox(B135, 26, [
    mx('$135,000 − $45,000 = $90,000') + ' is in the 30c bracket, and 30% of $90,000 is $27,000.',
    mx('$4,020 + $27,000 = $31,020') + ', the amount at the start of the fourth row of the table.'
  ]),
  build: Q({
    pic: TABLE + B135_ASK, input: money('Income tax:'), ans: 3102000,
    own: {
      4050000: '$40,500 is 30% of all $135,000. The 30c rate applies only to each $1 over $45,000.',
      2700000: '$27,000 is the tax on the 30c piece alone. Add the tax on the first $45,000.',
      402000: '$4,020 is the tax on the first $45,000. Add 30c for each $1 over $45,000.',
      4995000: '$49,950 is 37% of all $135,000. The 37c rate is for each $1 over $135,000, and this income has none.',
      3906000: 'You added $4,020 to 30c for every dollar over $18,200. The 30c rate starts at $45,000. Between $18,200 and $45,000 the rate is 15c.',
      2025000: '$20,250 is 15% of all $135,000. Each piece of the bar has its own rate.',
      1752000: '$17,520 is the tax on $90,000. This income is $135,000, so $90,000 of it is in the 30c bracket.'
    },
    last: 'Find 30% of the $90,000 in the 30c bracket. Then add the tax on the first $45,000.',
    win: () => '$31,020. ' + mx('$4,020 + $27,000 = $31,020') + '. That is the base amount in the next row of the table.',
    done: TABLE + B135
  })
},

/* 11 */ {
  prompt: 'An income of $150,000 reaches into the 37c bracket. How many of its dollars are over $135,000?',
  why: () => whyBox(B150, 26, [
    'The 37c bracket starts at $135,000.',
    mx('$150,000 − $135,000 = $15,000') + '.'
  ]),
  then: {
    prompt: 'What is the income tax on $150,000?',
    sub: 'The fourth row of the table gives the tax on the first $135,000.',
    why: () => whyBox(B150_TAX, 26, [
      '37% of $15,000 is $5,550. The tax on the first $135,000 is $31,020, which is ' + mx('$4,020 + $27,000') + '.',
      mx('$31,020 + $5,550 = $36,570') + '. Taking 37% of the whole $150,000 would give $55,500.'
    ]),
    build: Q({
      pic: TABLE + B150_TAX_ASK, input: money('Income tax:'), ans: 3657000,
      own: {
        5550000: '$55,500 is 37% of all $150,000. Only the $15,000 over $135,000 is taxed at 37c.',
        555000: '$5,550 is the tax on the 37c piece alone. Add the tax on the first $135,000.',
        3102000: '$31,020 is the tax on the first $135,000. Add 37c for each $1 over $135,000.',
        3552000: 'You took 30c for each dollar over $135,000. Those dollars are in the 37c bracket.',
        4500000: '$45,000 is 30% of all $150,000. Each piece of the bar has its own rate.',
        957000: 'You added $4,020 to the tax on the last piece. The tax on the first $135,000 is in the fourth row of the table.',
        3255000: 'You left out the $4,020 from the 15c piece. The fourth row of the table gives the tax on the first $135,000.'
      },
      last: 'Find 37% of $15,000. Then add the tax on the first $135,000, from the fourth row of the table.',
      win: () => '$36,570. 37% of $15,000 is $5,550, and ' + mx('$31,020 + $5,550 = $36,570') + '.',
      done: TABLE + B150_TAX
    })
  },
  build: Q({
    pic: TABLE + B150_ASK, input: whole('Over $135,000:', 'dollars'), ans: 15000,
    own: {
      150000: '$150,000 is the whole income. Most of it is below $135,000.',
      135000: '$135,000 is where the 37c bracket starts. How far past it does $150,000 go?',
      105000: '$105,000 is every dollar over $45,000. But $90,000 of those are in the 30c bracket.',
      131800: '$131,800 is every dollar over $18,200. Only the dollars over $135,000 are wanted here.',
      5550: 'That is an amount of tax. This question asks how many dollars of the income are over $135,000.',
      55000: '$55,000 is the whole width of the 37c bracket. This income stops at $150,000. How far past $135,000 does it go?'
    },
    last: 'The 37c bracket starts at $135,000. How far past $135,000 does $150,000 go?',
    win: () => '15,000 dollars. ' + mx('$150,000 − $135,000 = $15,000') + '.',
    done: TABLE + B150,
    recap: () => 'On an income of $150,000, $15,000 is in the 37c bracket.'
  })
},

/* 12 */ {
  prompt: 'What is the income tax on $200,000?',
  why: () => whyBox(B200_TAX, 26, [
    '$200,000 is $10,000 over $190,000, and 45% of $10,000 is $4,500.',
    mx('$51,370 + $4,500 = $55,870') + '. The $51,370 is the tax on the first $190,000: ' + mx('$4,020 + $27,000 + $20,350') + '.'
  ]),
  build: Q({
    pic: TABLE, input: money('Income tax:'), ans: 5587000,
    own: {
      9000000: '$90,000 is 45% of all $200,000. The 45c rate is only for each $1 over $190,000.',
      450000: '$4,500 is the tax on the dollars over $190,000 alone. Add the tax on the first $190,000, from the last row.',
      5137000: '$51,370 is the tax on the first $190,000. Add 45c for each $1 over $190,000.',
      5507000: 'You took 37c for each dollar over $190,000. Those dollars are in the last row of the table.',
      7400000: '$74,000 is 37% of all $200,000. Use the last row of the table: it starts with the tax on the first $190,000.',
      5182000: 'Check 45% of $10,000. 10% of it is $1,000, and 45% is four and a half times that.',
      6037000: 'You took 45c for every dollar over $180,000. How far past $190,000 does $200,000 go?'
    },
    last: 'Use the last row: $51,370 plus 45c for each $1 over $190,000. How many dollars is $200,000 over $190,000?',
    win: () => '$55,870. $200,000 is $10,000 over $190,000. 45% of $10,000 is $4,500, and ' + mx('$51,370 + $4,500 = $55,870') + '.',
    done: TABLE + B200_TAX
  })
},

/* 13 */ {
  prompt: 'The income tax on $79,000 is $14,220. What percentage of the income is that?',
  why: () => whyBox(DEE, 26, [
    mx('$14,220 ÷ $79,000 = 0.18') + ', which is 18%.',
    'It is below 30% because the first $18,200 is tax-free and the next $26,800 is taxed at only 15c for each $1.'
  ]),
  build: Q({
    input: whole('Tax:', '% of the income'), ans: 18,
    own: {
      30: '30% is the rate on the dollars over $45,000 only. The question asks for all the tax as a percentage of all the income: $14,220 out of $79,000.',
      15: '15% is the rate on the dollars from $18,200 to $45,000 only. The question asks for all the tax as a percentage of all the income.',
      82: '82% is the part of the income that is left. The question asks for the part that is tax.',
      6: 'You divided the income by the tax. Divide the tax by the income, then write the result as a percentage.',
      5: 'You divided the income by the tax. Divide the tax by the income, then write the result as a percentage.',
      45: '45% adds the two rates. The question asks for all the tax as a percentage of all the income: $14,220 out of $79,000.',
      14: '14,220 is a number of dollars. Compare it with the income: $14,220 out of $79,000.',
      180: 'Check the place value: $14,220 is less than a quarter of $79,000.'
    },
    last: 'Divide the tax by the income. Then write the result as a percentage.',
    win: () => '18%. ' + mx('$14,220 ÷ $79,000 = 0.18') + '. This is the overall percentage of the income that goes in tax.'
  })
},

/* 14 */ {
  prompt: 'Dee earns $79,000 and says, “I’m in the 30% bracket, so I pay 30% tax.” Is she right?',
  sub: 'Her income tax is $14,220.',
  why: () => whyBox(DEE, 26, [
    'Only the $34,000 over $45,000 is taxed at 30c for each $1. 30% of all $79,000 would be $23,700.',
    'Overall: ' + mx('$14,220 ÷ $79,000 = 0.18') + ', which is 18%.'
  ]),
  build: pickOne({
    pic: DEE, right: 2, long: true,
    items: ['She is right.', 'She pays 15% overall.', 'She pays 18% overall, because the first $18,200 is tax-free and the next $26,800 is taxed at 15%.'],
    fb: [
      '30% of $79,000 would be $23,700, but her tax is $14,220. Which of her dollars are taxed at 30c?',
      '15% of $79,000 is $11,850, which is less than her tax of $14,220. Some of her dollars are taxed at 30c.',
      null
    ],
    win: () => 'Only the $34,000 over $45,000 is taxed at 30c. Overall she pays $14,220 out of $79,000, which is 18%.'
  })
},

/* 15 */ {
  prompt: 'Who pays the greater overall percentage of income in tax: someone on $45,000 or someone on $79,000?',
  sub: 'The tax on $45,000 is $4,020. The tax on $79,000 is $14,220.',
  why: () => whyBox(B45 + DEE, 26, [
    mx('$4,020 ÷ $45,000 ≈ 0.089') + ', about 9%. ' + mx('$14,220 ÷ $79,000 = 0.18') + ', which is 18%.',
    'On $79,000, $34,000 is taxed at 30c for each $1. On $45,000, no dollar is taxed at more than 15c.'
  ]),
  build: pickOne({
    right: 1,
    items: ['$45,000', '$79,000', 'The same'],
    fb: [
      '$4,020 out of $45,000 is less than one tenth. Compare that with $14,220 out of $79,000.',
      null,
      'Both incomes have the same tax-free part, but only one of them has dollars taxed at 30c. Work out tax ÷ income for each.'
    ],
    win: () => '$79,000. The overall percentages are about 9% and 18%. A higher income has more of its dollars in the higher brackets.'
  })
},

/* 16 */ {
  prompt: 'On $60,000 the income tax is $8,520. How much is left after tax for the year?',
  why: () => whyBox(B60_TAX, 26, [
    mx('$60,000 − $8,520 = $51,480') + '.',
    'The tax is about 14% of the income, so about 86% is left. Taking off 30% of the whole income would leave only $42,000.'
  ]),
  build: Q({
    input: money('Left after tax:'), ans: 5148000,
    own: {
      4200000: '$42,000 takes off $18,000, which is 30% of the whole income. The tax is $8,520.',
      6852000: 'You added the tax. Tax is taken out of the income.',
      852000: '$8,520 is the tax. The question asks what is left of the $60,000.',
      6000000: '$60,000 is the income before tax.',
      5248000: 'Check the subtraction in the thousands: $60,000 take away $8,000 is $52,000, and there is $520 more to take.',
      5158000: 'Check the subtraction in the hundreds: $52,000 take away $520.'
    },
    last: 'Take the tax away from the income.',
    win: () => '$51,480. ' + mx('$60,000 − $8,520 = $51,480') + '.'
  })
},

/* 17 */ {
  prompt: 'Jo’s income rises from $135,000 to $136,000. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(JO, 26, [
    'Only the extra $1,000 is over $135,000, so only it is taxed at 37c for each $1: ' + mx('$1,000 × 0.37 = $370') + '.',
    'Jo keeps ' + mx('$1,000 − $370 = $630') + ' of the rise. The tax on the first $135,000 stays at $31,020.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Now all of it is taxed at 37%, so Jo ends up with less.”', agree: false,
        hint: 'The table says 37c for each $1 over $135,000. How many of Jo’s dollars are over $135,000?',
        why: 'The 37c rate applies only to the dollars over $135,000. Every dollar below that is taxed as before.' },
      { who: who[1], say: '“Only the extra $1,000 is taxed at 37%. That is $370 more tax.”', agree: true,
        hint: 'Which of Jo’s dollars are in the 37c bracket? Then find 37% of them.',
        why: 'Right. 37% of $1,000 is $370.' },
      { who: who[2], say: '“Jo keeps $630 of the rise.”', agree: true,
        hint: 'Find the extra tax on the $1,000 rise, then see what is left of the $1,000.',
        why: 'Right. ' + mx('$1,000 − $370 = $630') + '.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are both right. Only the extra $1,000 is taxed at 37c: $370 more tax, so Jo keeps $630 of the rise. Ava taxed every dollar at the top rate.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'The tax-free part'], [4, 'Two brackets'], [9, 'Higher incomes'], [12, 'Overall percentage']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Each tax rate applies only to the dollars in its bracket.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('$0') + '<span>The first $18,200 of income in a year is tax-free.</span></li>' +
    '<li>' + art('30c') + '<span>Each rate applies only to the dollars in its bracket: on $60,000, only $15,000 is taxed at 30c for each $1.</span></li>' +
    '<li>' + art('18%') + '<span>The overall percentage is tax ÷ income. For anyone who pays tax, it is below the top rate they reach: $14,220 ÷ $79,000 is 18%.</span></li>' +
    '<li>' + art('+$700') + '<span>A pay rise always leaves you with more. Only the extra dollars are taxed at the higher rate.</span></li></ul>'));
}
