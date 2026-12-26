/* Percentage increase and decrease (Year 8, AC9M8N05) */
// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['multiplier', 'GST', 'mark-up', 'discount'];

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
  const f = '<span class="pg-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="pg-nw">' + f + after + '</span>' : f;
};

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

// The three typed answers share one shape: get() is the number typed (NaN if it cannot be read), bad is the message for NaN.
const typed = (row, get, bad, ctx) => {
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  return { get: () => get(inp.value.trim()), bad, mark: c => inp.classList.add(c), lock: () => { inp.disabled = true; }, inp };
};
const MONEY = 'Type the amount in dollars and cents, like 3.20.';
const WHOLE = 'Type a whole number, using digits only.';
const DEC = 'Type a decimal using digits and a point, like 2.75.';

// A whole-number answer. post: a unit after the box, such as %. A typed $, % or unit and a comma in a large number are ignored.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pg-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="7">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
  host.append(row);
  const a = typed(row, s => {
    const v = s.replace(/^\$\s*/, '').replace(/\s*(%|[a-z]+)$/i, '').replace(/(\d),(?=\d{3})/g, '$1').trim().replace(/\.0+$/, '');
    return /^\d+$/.test(v) ? +v : NaN;
  }, WHOLE, ctx);
  a.set = v => { a.inp.value = v; };
  return a;
}

// A money answer in dollars and cents. 4.5, 4.50 and $4.50 are all read as 450 cents, so no number of decimal places is demanded.
function makeMoney(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pg-box"><span class="m">$</span>' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="9"></span></div>');
  host.append(row);
  const a = typed(row, s => {
    const v = s.replace(/^\$\s*/, '').replace(/(\d),(?=\d{3})/g, '$1');
    return /^(\d+(\.\d{1,2})?|\.\d{1,2})$/.test(v) ? Math.round(parseFloat(v) * 100) : NaN;
  }, MONEY, ctx);
  a.set = c => { a.inp.value = c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2); };
  return a;
}

// A typed decimal, read as a number, so 1.1 and 1.10 are the same answer.
function makeDecimal(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pg-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="7"></span></div>');
  host.append(row);
  const a = typed(row, s => {
    const v = s.replace(/\s+/g, '').replace(/^[×x*]/i, '');
    return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? parseFloat(v) : NaN;
  }, DEC, ctx);
  a.set = v => { a.inp.value = v; };
  return a;
}

// A percent bar: the amount along the top, the percentage underneath. Yellow is a known amount; a blue ? is the amount to find.
// o: { total: the original amount (cents, or a count), fmt: amount -> text, hi: the percentage at the right-hand end (default 100;
//      150 makes room for an increase past 100%), step: a tick every `step` per cent (default 10),
//      pieces: [{ pct, lab, off, q }] pieces from the left end, each with a label inside; off = not shaded (a piece taken off the end);
//        q = the label is the amount still to find (blue),
//      top: text above the shaded part ('?' is blue), from: the percentage where that bracket starts (default 0),
//      ends: false hides the amount at the right-hand end, noPct: true hides the percentage at the end of the shaded part,
//      onLab: text in place of that percentage ('?%' is blue), drop: true writes it one row lower, clear of the 100% mark,
//      mult: the multiplier, written under the end of the shaded part (the new amount),
//      marks: [{ pct, bot: text below }] }
function barG(o) {
  const hi = o.hi == null ? 100 : o.hi, step = o.step || 10;
  const X = p => 30 + p / hi * 420, y = 40, H = 42, row = y + H + 19;
  let s = '<rect class="pg-bg" x="30" y="' + y + '" width="420" height="' + H + '"/>', at = 0, on = 0, lines = '';
  (o.pieces || []).forEach(pc => {
    const x0 = X(at), x1 = X(at + pc.pct);
    if (!pc.off) { s += '<rect class="pg-on" x="' + x0.toFixed(2) + '" y="' + y + '" width="' + (x1 - x0).toFixed(2) + '" height="' + H + '"/>'; on = at + pc.pct; }
    if (pc.lab && x1 - x0 >= pc.lab.length * 6.6 + 5) s += '<text class="pg-in' + (pc.off ? ' off' : '') + (pc.q ? ' q' : '') + '" x="' + ((x0 + x1) / 2).toFixed(2) + '" y="' + (y + H / 2 + (pc.q ? 6 : 4.5)) + '" text-anchor="middle">' + pc.lab + '</text>';
    at += pc.pct;
    if (at < hi && !pc.off) lines += '<line class="pg-pb" x1="' + x1.toFixed(2) + '" y1="' + y + '" x2="' + x1.toFixed(2) + '" y2="' + (y + H) + '"/>';
  });
  for (let p = step; p < hi; p += step) s += '<line class="pg-t" x1="' + X(p).toFixed(2) + '" y1="' + y + '" x2="' + X(p).toFixed(2) + '" y2="' + (y + H) + '"/>';
  s += lines + '<rect class="pg-o" x="30" y="' + y + '" width="420" height="' + H + '" rx="3"/>';
  (o.marks || []).forEach(m => {
    const x = X(m.pct).toFixed(2);
    s += '<line class="pg-tk" x1="' + x + '" y1="' + (y + H) + '" x2="' + x + '" y2="' + (y + H + 6) + '"/><text class="pg-pl" x="' + x + '" y="' + row + '" text-anchor="middle">' + m.bot + '</text>';
  });
  s += '<text class="pg-pl" x="30" y="' + row + '" text-anchor="middle">0%</text><text class="pg-pl" x="450" y="' + row + '" text-anchor="middle">' + hi + '%</text>';
  const xo = X(on).toFixed(2), showLab = on > 0 && on < hi && !o.noPct;
  const labY = o.drop ? row + 17 : row, multY = showLab ? labY + 17 : row + 17;
  let bottom = row;
  if (showLab) {
    const t = o.onLab || on + '%';
    if (o.drop) s += '<line class="pg-tk" x1="' + xo + '" y1="' + (y + H) + '" x2="' + xo + '" y2="' + (labY - 13) + '"/>';
    s += '<text class="pg-pl ' + (t.includes('?') ? 'q' : 'b') + '" x="' + xo + '" y="' + labY + '" text-anchor="middle">' + t + '</text>';
    bottom = labY;
  }
  if (o.mult) {
    if (!showLab) s += '<line class="pg-tk" x1="' + xo + '" y1="' + (y + H) + '" x2="' + xo + '" y2="' + (multY - 14) + '"/>';
    s += '<text class="pg-mu" x="' + xo + '" y="' + multY + '" text-anchor="middle">' + o.mult + '</text>';
    bottom = multY;
  }
  if (o.ends !== false) s += '<text class="pg-al" x="452" y="' + (y - 10) + '" text-anchor="end">' + o.fmt(o.total * hi / 100) + '</text>';
  if (o.top && on > 0) {
    const a = X(o.from || 0), b = X(on), cx = Math.max((a + b) / 2, 30 + String(o.top).length * 4);
    s += '<path class="pg-br" d="M' + (a + 1).toFixed(2) + ' ' + (y - 3) + 'v-4H' + (b - 1).toFixed(2) + 'v4"/>' +
      '<text class="pg-al' + (o.top === '?' ? ' q' : '') + '" x="' + cx.toFixed(2) + '" y="' + (y - 12) + '" text-anchor="middle">' + o.top + '</text>';
  }
  return { g: s, height: bottom + 7 };
}
const barSay = o => 'A percentage bar for ' + o.say + ', marked from 0 per cent to ' + (o.hi == null ? 100 : o.hi) + ' per cent' + (o.mult ? ', with the multiplier ' + o.mult.replace('× ', '') : '');
const barSvg = o => { const b = barG(o); return '<svg class="pg-bar" viewBox="0 0 480 ' + b.height + '" role="img" aria-label="' + barSay(o) + '">' + b.g + '</svg>'; };
const barPic = o => '<div class="pg-barbox">' + barSvg(o) + '</div>';

// A bar on a card: set() replaces what it shows.
function makeBar(host, o) {
  const box = h('<div class="pg-barbox"></div>');
  const draw = () => { box.innerHTML = barSvg(o); };
  draw();
  host.append(box);
  return {
    set(o2) { o = o2; draw(); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

// Match each item to one of a set of options: one row for each item, with every option as a button in the row.
// items: [{ name: HTML, want: index into opts }]; opts: HTML for each option.
function makeMatch(host, items, opts, ctx) {
  const pick = items.map(() => null);
  let locked = false;
  const wrap = h('<div class="pg-match"></div>');
  const rows = items.map((it, i) => {
    const row = h('<div class="pg-mr"><span class="pg-mn">' + it.name + '</span>' +
      '<div class="pg-opts" role="group" aria-label="Multiplier for: ' + it.name + '">' + opts.map(o => '<button type="button" class="pg-opt" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('.pg-opt')];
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

// One choice per row. rows: [{ lab, ans: index of the right option, why: [feedback for each wrong option] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="pg-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="pg-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
      return rows[wrong[0]].why[pick[wrong[0]]] + (wrong.length > 1 ? ' Then check the other highlighted row' + (wrong.length > 2 ? 's' : '') + ' the same way.' : '');
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="pg-wy"><div class="pg-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="pg-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
const eqs = list => '<div class="pg-eqs">' + list.map(e => '<p>' + mx(e) + '</p>').join('') + '</div>';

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

// A card (or one part of a two-part card) with one typed answer, with or without a bar.
// o: { bar: what the bar shows at the start (part 2 of a card may leave it out and keep part 1's bar),
//      input(ctl, ctx): the answer component, ans: the right value, own: { wrong value: its feedback }, last: feedback for any other
//      wrong value, win, done: what the bar shows once the answer is right, recap: part 1's line above part 2 }
function Q(o) {
  return function (stage, ctl, ctx, p1) {
    let bar = p1 && p1.bar;
    if (bar) { bar.mark(''); if (o.bar) bar.set(o.bar); }
    else if (o.bar) bar = makeBar(stage, o.bar);
    else stage.hidden = true;
    const a = o.input(ctl, ctx);
    return {
      bar,
      check() {
        const v = a.get();
        if (v === o.ans) return true;
        a.mark('bad');
        if (isNaN(v)) return a.bad;
        return o.own[v] || o.last;
      },
      win: o.win,
      won() { a.mark('good'); a.lock(); if (bar && o.done) { bar.set(o.done); bar.mark('good'); } },
      solve() { a.set(o.ans); },
      recap: o.recap
    };
  };
}
const money = label => (ctl, ctx) => makeMoney(ctl, label, ctx);
const whole = (label, post) => (ctl, ctx) => makeAnswer(ctl, label, ctx, post);
const decimal = label => (ctl, ctx) => makeDecimal(ctl, label, ctx);

/* ---------- the bars ---------- */
const unit = u => v => v + ' ' + u;
const NOT_DOLLARS = (p, what) => p + '% does not mean $' + p + '. It means ' + p + ' out of every 100, so it depends on ' + what + '.';
// An increase: the bar runs to 150%, the original amount is marked at 100% and the new percentage is written one row lower.
const UP = { hi: 150, ends: false, drop: true, marks: [{ pct: 100, bot: '100%' }] };
const up = (base, o) => Object.assign({}, UP, base, o);
const down = (base, o) => Object.assign({}, base, o);

const CAFE = { total: 4000, fmt: dollars, say: 'the $40 café bill' };
const CAFE_GST = up(CAFE, { pieces: [{ pct: 100, lab: '$40' }, { pct: 10, lab: '$4' }], from: 100, top: '$4', noPct: true });
const CAFE_SUM = up(CAFE, { pieces: [{ pct: 100, lab: '$40' }, { pct: 10, lab: '$4' }], top: '?', noPct: true });
const CAFE_44 = up(CAFE, { pieces: [{ pct: 100, lab: '$40' }, { pct: 10, lab: '$4' }], top: '$44' });
const CAFE_X = Object.assign({}, CAFE_44, { mult: '× 1.1' });

const RISE = { total: 8000, fmt: dollars, say: '$80', step: 25 };
const RISE_DONE = up(RISE, { pieces: [{ pct: 100, lab: '$80' }, { pct: 25, lab: '$20' }], top: '$100', mult: '× 1.25' });

const SHOES = { total: 6000, fmt: dollars, say: 'the $60 the shop paid for the shoes' };
const SHOES_X = up(SHOES, { pieces: [{ pct: 100, lab: '$60' }, { pct: 40 }], top: '?', mult: '× 1.4' });
const SHOES_DONE = up(SHOES, { pieces: [{ pct: 100, lab: '$60' }, { pct: 40, lab: '$24' }], top: '$84', mult: '× 1.4' });

const PHONES = { total: 15000, fmt: dollars, say: 'the $150 headphones' };
const PHONES_DONE = down(PHONES, { pieces: [{ pct: 80, lab: '$120' }, { pct: 20, lab: '$30 off', off: true }], top: '$120', mult: '× 0.8' });

const JACKET = down({ total: 10000, fmt: dollars, say: 'a $100 jacket' }, { pieces: [{ pct: 70, lab: '$70' }, { pct: 30, lab: '$30 off', off: true }], top: '$70', mult: '× 0.7' });

const TOWN = { total: 5000, fmt: unit('people'), say: 'the town of 5000 people', noPct: true };
const TOWN_DONE = down(TOWN, { pieces: [{ pct: 92, lab: '4600' }, { pct: 8, lab: '400', off: true }], top: '4600 people', mult: '× 0.92' });

const BIN = { total: 40, fmt: unit('kg'), say: '40 kilograms of recycling', step: 25 };
const BIN_25 = up(BIN, { pieces: [{ pct: 100, lab: '40 kg' }, { pct: 25, lab: '10 kg' }], top: '50 kg', noPct: true });
const BIN_DONE = up(BIN, { pieces: [{ pct: 100, lab: '40 kg' }, { pct: 25, lab: '10 kg' }], top: '50 kg', mult: '× 1.25' });

const BIKE = { total: 25000, fmt: dollars, say: 'the $250 bike', step: 20 };
const BIKE_DONE = down(BIKE, { pieces: [{ pct: 80, lab: '$200' }, { pct: 20, lab: '$50 off', off: true }], top: '$200', mult: '× 0.8' });

const BEFORE = { total: 6000, fmt: dollars, say: 'a price before GST, with $66 marked at 110 per cent' };
const BEFORE_DONE = up(BEFORE, { pieces: [{ pct: 100, lab: '$60' }, { pct: 10, lab: '$6' }], top: '$66', mult: '× 1.1' });

const QUOTE = up({ total: 23000, fmt: dollars, say: 'the $230 quote' }, { pieces: [{ pct: 100, lab: '$230' }, { pct: 10, lab: '$23' }], top: '$253', mult: '× 1.1' });
const NINETY = down({ total: 9000, fmt: dollars, say: '$90' }, { pieces: [{ pct: 90, lab: '$81' }, { pct: 10, lab: '$9', off: true }], top: '$81', mult: '× 0.9' });

// Card 9: each change and its multiplier. The options are in ascending order.
const MULTS = ['0.5', '0.95', '1.05', '1.5'], MPCT = [50, 95, 105, 150];
const CHANGES = [{ up: true, p: 5, want: 2 }, { up: false, p: 50, want: 0 }, { up: true, p: 50, want: 3 }, { up: false, p: 5, want: 1 }];
const changeName = c => (c.up ? 'Increase of ' : 'Decrease of ') + c.p + '%';

/* ---------- cards ---------- */
const cards = [

/* 1 */ {
  prompt: 'A café bill comes to $40 before GST. GST adds 10% of the bill. How much is the GST?',
  sub: 'Most prices you pay in Australia have had 10% added to them this way.',
  why: () => whyBox(barPic(CAFE_GST), 26, [
    'The GST is 10% of the $40 bill, and 10% is ' + fr(1, 10, '.'),
    mx('$40 ÷ 10 = $4') + '.'
  ]),
  then: {
    prompt: 'What is the total, with the GST added to the bill?',
    why: () => whyBox(barPic(Object.assign({}, CAFE_44, { noPct: true })), 26, [
      'The total is the bill and the GST together.',
      mx('$40 + $4 = $44') + '.'
    ]),
    build: Q({
      bar: CAFE_SUM, input: money('Total:'), ans: 4400,
      own: {
        400: '$4 is the GST alone, not the total. The GST is added on top of the $40, so the total is more than $40.',
        5000: '$50 adds $10. The GST is 10% of the bill, and you found that it is not $10.',
        3600: 'You took the GST off. GST is added to a bill, so the total is more than $40.',
        4000: '$40 is the bill before GST. Add the GST to it.',
        8000: '$80 is double the bill. The GST is only the small piece at the end of the bar.'
      },
      last: 'The total is the whole shaded bar: the $40 and the GST together.',
      win: () => '$44. The GST is added to the bill: ' + mx('$40 + $4 = $44') + '.',
      done: Object.assign({}, CAFE_44, { noPct: true })
    })
  },
  build: Q({
    bar: up(CAFE, { pieces: [{ pct: 100, lab: '$40' }, { pct: 10 }], from: 100, top: '?', noPct: true }),
    input: money('GST:'), ans: 400,
    own: {
      1000: NOT_DOLLARS(10, 'the bill') + ' What fraction is 10%? Find that fraction of $40.',
      40: '$0.40 is 1% of the bill: that is dividing by 100. GST is 10%, which is ten times as much.',
      4400: 'That is the bill with the GST added. This question asks for the GST alone.',
      5000: '$50 is the bill with $10 added. This question asks for the GST alone, and 10% of $40 is not $10.',
      3600: '$36 is the bill with 10% taken off. This question asks for the 10% alone.',
      40000: 'You multiplied by 10. The GST is a small part of the bill: the short piece at the end of the bar.'
    },
    last: 'What fraction is 10%? Find that fraction of $40.',
    win: () => '$4. 10% is ' + fr(1, 10, ',') + ' and ' + mx('$40 ÷ 10 = $4') + '.',
    done: CAFE_GST,
    recap: () => 'The 10% GST on the $40 bill is $4.'
  })
},

/* 2 */ {
  prompt: 'The total, $44, reaches past 100% on the bar. What percentage of the $40 bill is the total?',
  sub: 'The $40 bill is 100%.',
  why: () => whyBox(barPic(CAFE_44), 26, [
    'The $40 bill is 100% and the $4 of GST is 10% of it.',
    'Together: ' + mx('100% + 10% = 110%') + '. Check: ' + mx('$44 ÷ $40 = 1.1') + ', which is 110%.'
  ]),
  build: Q({
    bar: Object.assign({}, CAFE_44, { onLab: '?%' }), input: whole('Total:', '%'), ans: 110,
    own: {
      10: '10% is the GST alone. The total is the bill and the GST together. What percentage is the bill by itself?',
      44: '44 is the number of dollars. As a percentage, the $40 bill is 100%, and the total is more than that.',
      100: '100% is the $40 bill alone. The total has the GST as well.',
      104: '104 adds the $4 as if it were 4%. The $4 is 10% of the bill.',
      4: '4 is the number of dollars of GST. As a percentage of the bill, the GST is 10%, and the total is the bill and the GST together.',
      90: '90% would be less than the bill. GST is added, so the total is more than 100% of the bill.',
      140: 'The $4 of GST is 10% of the bill, not 40%. Add it to the 100% for the bill itself.'
    },
    last: 'The bill is 100% and the GST is another 10% of it. Put the two together.',
    win: () => '110%. The bill is 100% and the GST is 10% more: ' + mx('100% + 10% = 110%') + '.',
    done: CAFE_44
  })
},

/* 3 */ {
  prompt: 'Write 110% as a decimal.',
  sub: 'Per cent means out of 100.',
  why: () => whyBox(barPic(CAFE_X), 26, [
    '110% means 110 out of 100: ' + mx('110 ÷ 100 = 1.1') + '.',
    'So 110% of $40 is ' + mx('$40 × 1.1 = $44') + '. One multiplication finds the total, with no separate adding step.'
  ]),
  build: Q({
    bar: CAFE_44, input: decimal('110% ='), ans: 1.1,
    own: {
      110: '110 is the percentage with the % sign left off. Per cent means out of 100, so divide 110 by 100.',
      0.11: '0.11 is 11%, which is much less than the whole. 110% is more than 100%, so its decimal is more than 1.',
      11: '11 is 110 ÷ 10. Per cent means out of 100, so divide by 100.',
      0.1: '0.1 is 10%, the GST alone. 110% is more than the whole, so its decimal is more than 1.',
      1.01: '1.01 is 101%. The extra 10% is one tenth, which is 0.1 as a decimal.',
      44: '$44 is the total. The question asks for 110% as a decimal: divide 110 by 100.'
    },
    last: 'Per cent means out of 100. Divide 110 by 100.',
    win: () => '1.1. And ' + mx('$40 × 1.1 = $44') + ': the total in one step.',
    done: CAFE_X
  })
},

/* 4 */ {
  bridge: true,
  prompt: 'An increase of 10% gives <b>110%</b> of the original.',
  sub: 'Multiplying by 1.1 finds it in one step: ' + mx('$40 × 1.1 = $44') + '. The one number you multiply by is called the <b>multiplier</b>.',
  show(stage) { stage.append(h(barPic(CAFE_X))); }
},

/* 5 */ {
  prompt: 'Increase $80 by 25%.',
  sub: 'Use one step. The bar shows what percentage of $80 the new amount is.',
  why: () => whyBox(barPic(RISE_DONE), 26, [
    'An increase of 25% gives ' + mx('100% + 25% = 125%') + ' of the original, so the multiplier is 1.25.',
    mx('$80 × 1.25 = $100') + '. Check in two steps: 25% of $80 is $20, and ' + mx('$80 + $20 = $100') + '.'
  ]),
  build: Q({
    bar: up(RISE, { pieces: [{ pct: 100, lab: '$80' }, { pct: 25 }], top: '?' }), input: money('New amount:'), ans: 10000,
    own: {
      2000: '$20 is the increase alone: 25% of $80. The new amount is the $80 and the increase together.',
      10500: '$105 adds $25. ' + NOT_DOLLARS(25, 'the amount'),
      6000: 'You took the 25% off. An increase makes the amount bigger than $80.',
      8000: '$80 is the amount before the increase.',
      12000: '$120 is 150% of $80, an increase of 50%. The new amount here is 125% of $80.',
      2500: NOT_DOLLARS(25, 'the amount') + ' And the question asks for the new amount, not the increase alone.'
    },
    last: 'The new amount is 125% of $80. Write 125% as a decimal and multiply $80 by it.',
    win: () => '$100. The new amount is 125% of $80: ' + mx('$80 × 1.25 = $100') + '.',
    done: RISE_DONE
  })
},

/* 6 */ {
  prompt: 'A shop buys a pair of shoes for $60 and marks them up by 40% to set the selling price. What is the multiplier?',
  sub: 'First ask: the selling price is what percentage of $60?',
  why: () => whyBox(barPic(SHOES_X), 26, [
    'A mark-up of 40% gives ' + mx('100% + 40% = 140%') + ' of what the shop paid.',
    mx('140% = 140 ÷ 100 = 1.4') + '. Multiplying by 0.4 would find the mark-up alone.'
  ]),
  then: {
    prompt: 'What is the selling price?',
    why: () => whyBox(barPic(SHOES_DONE), 26, [
      mx('$60 × 1.4 = $84') + ' (' + mx('6 × 14 = 84') + ').',
      'Check in two steps: 40% of $60 is $24, and ' + mx('$60 + $24 = $84') + '.'
    ]),
    build: Q({
      input: money('Selling price:'), ans: 8400,
      own: {
        2400: '$24 is the mark-up alone: ' + mx('$60 × 0.4') + '. The selling price is the $60 and the mark-up together. Use the multiplier you found.',
        10000: '$100 adds $40. ' + NOT_DOLLARS(40, 'what the shop paid'),
        3600: 'You took the 40% off. A mark-up makes the price more than $60.',
        6000: '$60 is what the shop paid. The selling price has the mark-up added.',
        840: 'Check the size of your answer. The selling price is more than the $60 the shop paid.'
      },
      last: 'Multiply $60 by the multiplier you found.',
      win: () => '$84. ' + mx('$60 × 1.4 = $84') + '.',
      done: SHOES_DONE
    })
  },
  build: Q({
    bar: up(SHOES, { pieces: [{ pct: 100, lab: '$60' }, { pct: 40 }], top: '?', noPct: true }), input: decimal('Multiplier:'), ans: 1.4,
    own: {
      0.4: '0.4 is 40% as a decimal. Multiplying by 0.4 gives the mark-up alone. The selling price is the $60 and the mark-up together: what percentage of $60 is that?',
      40: '40 is the percentage of the mark-up. The multiplier is a decimal. First find what percentage of $60 the selling price is.',
      140: '140 is the percentage. Write 140% as a decimal: per cent means out of 100.',
      14: '14 is 140 ÷ 10. Per cent means out of 100, so divide by 100.',
      1.04: '1.04 is 104%, an increase of 4%. As a decimal, 40% is 0.4, not 0.04.',
      0.6: 'A multiplier below 1 makes the price smaller. A mark-up makes it more than $60, so the multiplier is more than 1.',
      84: '$84 is the selling price. This question asks for the number that $60 is multiplied by to get there.',
      24: '$24 is the mark-up in dollars. This question asks for the number that $60 is multiplied by to get the selling price.'
    },
    last: 'The selling price is 100% + 40% of the $60. Write that percentage as a decimal.',
    win: () => '1.4. The selling price is ' + mx('100% + 40% = 140%') + ' of $60, and ' + mx('140% = 1.4') + '.',
    done: SHOES_X,
    recap: () => 'A 40% mark-up on $60 has the multiplier 1.4.'
  })
},

/* 7 */ {
  prompt: 'A $150 pair of headphones has a 20% discount. What is the sale price?',
  sub: 'The shaded part of the bar is what is left to pay.',
  why: () => whyBox(barPic(PHONES_DONE), 26, [
    'Taking 20% off leaves ' + mx('100% − 20% = 80%') + ' of the price, so the multiplier is 0.8.',
    mx('$150 × 0.8 = $120') + '. Check in two steps: 20% of $150 is $30, and ' + mx('$150 − $30 = $120') + '.'
  ]),
  build: Q({
    bar: down(PHONES, { pieces: [{ pct: 80 }, { pct: 20, lab: '20% off', off: true }], top: '?' }), input: money('Sale price:'), ans: 12000,
    own: {
      3000: '$30 is the discount, the part that comes off. The sale price is what is left to pay: the shaded part of the bar.',
      13000: '$130 takes off $20. ' + NOT_DOLLARS(20, 'the price'),
      18000: 'You added the 20%. A discount comes off the price, so the sale price is less than $150.',
      15000: '$150 is the price before the discount.',
      2000: NOT_DOLLARS(20, 'the price') + ' And the question asks for what is left to pay.',
      7500: '$75 is half price, which is 50% off. This discount is 20%.'
    },
    last: 'The sale price is 80% of $150. Write 80% as a decimal and multiply $150 by it.',
    win: () => '$120. 80% is left to pay: ' + mx('$150 × 0.8 = $120') + '.',
    done: PHONES_DONE
  })
},

/* 8 */ {
  prompt: 'A jacket is 30% off. Which multiplier gives the sale price?',
  why: () => whyBox(barPic(JACKET), 26, [
    'Taking 30% off leaves ' + mx('100% − 30% = 70%') + ' of the price, and ' + mx('70% = 0.7') + '.',
    'Try a $100 jacket: ' + mx('$100 × 0.7 = $70') + ' to pay. ' + mx('$100 × 0.3 = $30') + ' is the discount, not the sale price.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['0.3', '0.7', '1.3', '30'].map(mx), ctx);
    ch.wrap.classList.add('pg-four');
    const fb = [
      '0.3 is 30% as a decimal. Multiplying by it finds the 30% that comes off, which is the discount. What percentage of the price is left to pay?',
      null,
      '1.3 is 130%, an increase of 30%. A discount leaves less than 100% of the price.',
      '30 is the percentage, not a multiplier. Multiplying a price by 30 makes it 30 times as big.'
    ];
    return {
      check() { const s = ch.sel(); if (s === 1) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => '0.7. Taking 30% off leaves ' + mx('100% − 30% = 70%') + ', and ' + mx('70% = 0.7') + '. Multiplying by 0.3 would give the discount, not the sale price.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set(1); }
    };
  }
},

/* 9 */ {
  prompt: 'Match each change to its multiplier.',
  sub: 'An increase goes above 100%. A decrease leaves less than 100%.',
  why: () => whyBox(eqs(['100% + 5% = 105% = 1.05', '100% − 5% = 95% = 0.95', '100% + 50% = 150% = 1.5', '100% − 50% = 50% = 0.5']), 15, [
    'An increase adds to 100% and a decrease takes away from 100%. Then write the percentage as a decimal.',
    '5% is 0.05, not 0.5. So an increase of 5% is 1.05, and a decrease of 5% is 0.95.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const mt = makeMatch(ctl, CHANGES.map(c => ({ name: changeName(c), want: c.want })), MULTS.map(mx), ctx);
    const hint = (c, k) => {
      const pct = MPCT[k];
      if ((pct > 100) !== c.up) return c.up
        ? 'A multiplier below 1 makes an amount smaller. An increase of ' + c.p + '% gives more than 100% of the original.'
        : 'A multiplier above 1 makes an amount bigger. A decrease of ' + c.p + '% leaves less than 100% of the original.';
      return MULTS[k] + ' is ' + pct + '%. ' +
        (c.up ? 'An increase of ' + c.p + '% gives 100% + ' + c.p + '%.' : 'A decrease of ' + c.p + '% leaves 100% − ' + c.p + '%.');
    };
    return {
      check() {
        const wrong = mt.wrong();
        if (!wrong.length) return true;
        wrong.forEach(mt.bad);
        const i = wrong[0];
        return 'Look at “' + changeName(CHANGES[i]) + '”. ' + hint(CHANGES[i], mt.picks()[i]) +
          (wrong.length > 1 ? ' Then check the other highlighted row' + (wrong.length > 2 ? 's' : '') + ' the same way.' : '');
      },
      win: () => 'Up 5% is ' + mx('105% = 1.05') + ' and down 5% is ' + mx('95% = 0.95') + '. Up 50% is ' + mx('150% = 1.5') + ' and down 50% is ' + mx('50% = 0.5') + '.',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* 10 */ {
  bridge: true,
  prompt: 'A decrease of 20% leaves <b>80%</b>: multiply by 0.8.',
  sub: 'A multiplier <b>above 1</b> is an increase. A multiplier <b>below 1</b> is a decrease.',
  show(stage) { stage.append(h(barPic(PHONES_DONE))); }
},

/* 11 */ {
  prompt: 'Is each multiplier an increase or a decrease?',
  sub: 'Compare each one with 1, which is 100%.',
  why: () => whyBox(eqs(['1.2 = 120%: up 20%', '0.92 = 92%: down 8%', '1.03 = 103%: up 3%', '0.5 = 50%: down 50%']), 13, [
    'Multiplying by 1 leaves an amount unchanged, because 1 is 100%.',
    'Above 1 is more than 100% of the original: an increase. Below 1 is less than 100%: a decrease.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ask = (m, pct) => m + ' is ' + pct + '%. Is that more or less than 100% of the original?';
    const inc = (m, pct) => ({ lab: mx('× ' + m), ans: 0, why: [null, ask(m, pct)] }), dec = (m, pct) => ({ lab: mx('× ' + m), ans: 1, why: [ask(m, pct), null] });
    const pk = makePick(ctl, [inc('1.2', 120), dec('0.92', 92), inc('1.03', 103), dec('0.5', 50)], ['Increase', 'Decrease'], ctx);
    return {
      check() { return pk.judge(); },
      win: () => '1.2 and 1.03 are above 1: increases of 20% and 3%. 0.92 and 0.5 are below 1: decreases of 8% and 50%.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 12 */ {
  prompt: 'A town of 5000 people shrinks by 8%. How many people live there now?',
  why: () => whyBox(barPic(TOWN_DONE), 26, [
    'A fall of 8% leaves ' + mx('100% − 8% = 92%') + ', so the multiplier is 0.92.',
    mx('5000 × 0.92 = 4600') + '. Check: 8% of 5000 is 400, and ' + mx('5000 − 400 = 4600') + '.'
  ]),
  build: Q({
    bar: down(TOWN, { pieces: [{ pct: 92 }, { pct: 8, lab: '8%', off: true }], top: '?' }), input: whole('People now:'), ans: 4600,
    own: {
      400: '400 is 8% of 5000: the number of people the town lost. The question asks how many still live there.',
      4992: '4992 is 5000 − 8. A fall of 8% does not mean 8 people. It means 8 out of every 100, and the town has 50 hundreds.',
      5400: 'You added the 8%. The town shrinks, so the answer is less than 5000.',
      5000: '5000 is the number of people before the change.',
      4000: '4000 is 80% of 5000, which takes off 20%. Taking off 8% leaves more than that.',
      4960: '4960 takes off 40 people, which is 0.8% of the town. 8% is ten times as much.',
      460: 'Check the size of your answer. Most of the town is still there.',
      8: '8% does not mean 8 people. It means 8 out of every 100, and the question asks how many people are left.'
    },
    last: 'Taking 8% off leaves 100% − 8% of the town. Write that percentage as a decimal and multiply 5000 by it.',
    win: () => '4600 people. 92% are left: ' + mx('5000 × 0.92 = 4600') + '.',
    done: TOWN_DONE
  })
},

/* 13 */ {
  prompt: 'A household’s recycling rises from 40 kg a month to 50 kg a month. What is the increase as a percentage of the original 40 kg?',
  why: () => whyBox(barPic(BIN_25), 26, [
    'The increase is ' + mx('50 − 40 = 10') + ' kg.',
    'As a fraction of the original: ' + fr(10, 40) + mx(' = ') + fr(1, 4) + mx(' = 25%') + '. The original amount is the 100%, so it is the denominator.'
  ]),
  then: {
    prompt: 'What multiplier takes 40 kg to 50 kg?',
    sub: 'The increase is 25% of the original.',
    why: () => whyBox(barPic(BIN_DONE), 26, [
      'The new amount is ' + mx('100% + 25% = 125%') + ' of the original, and ' + mx('125% = 1.25') + '.',
      'Check: ' + mx('40 × 1.25 = 50') + '. The multiplier is also ' + mx('50 ÷ 40') + '.'
    ]),
    build: Q({
      input: decimal('Multiplier:'), ans: 1.25,
      own: {
        0.25: '0.25 is the increase alone, 25%. ' + mx('40 × 0.25') + ' is 10 kg, not 50 kg. The new amount is the original and the increase together.',
        25: '25 is the percentage increase. The multiplier is a decimal. First find what percentage of the original the new amount is.',
        125: '125 is the percentage. Write 125% as a decimal: per cent means out of 100.',
        1.2: '1.2 is 120%, an increase of 20%. ' + mx('40 × 1.2 = 48') + ', not 50.',
        0.8: '0.8 is ' + mx('40 ÷ 50') + '. That multiplier takes 50 kg down to 40 kg. This change goes up, so the multiplier is more than 1.',
        10: '10 kg is added, but a multiplier multiplies. The new amount is what percentage of the original?',
        1.1: '1.1 is an increase of 10%. The increase is 10 kg, which is 25% of the original.'
      },
      last: 'The new amount is 100% + 25% of the original. Write that percentage as a decimal.',
      win: () => '1.25. The new amount is 125% of the original, and ' + mx('40 × 1.25 = 50') + '.',
      done: BIN_DONE
    })
  },
  build: Q({
    bar: up(BIN, { pieces: [{ pct: 100, lab: '40 kg' }, { pct: 25 }], top: '50 kg', noPct: true }), input: whole('Increase:', '%'), ans: 25,
    own: {
      10: '10 is the increase in kilograms. As a percentage, compare it with the original: 10 kg out of 40 kg.',
      20: '20% is 10 out of 50. Compare the increase with the original amount, 40 kg, not with the new amount.',
      125: '125% is the new amount as a percentage of the original. This question asks for the increase alone.',
      80: '80% is 40 out of 50. Find the increase in kilograms first, then compare it with the original 40 kg.',
      50: '50 is the new number of kilograms. Find how many kilograms were added, then compare that with the original 40 kg.',
      4: '4 is how many times the increase fits into the original. Write the increase as a fraction of the original 40 kg, then change that fraction to a percentage.',
      40: '40 is the original number of kilograms. Find how many kilograms were added, then compare that with the 40.'
    },
    last: 'Find the increase in kilograms. Then write it as a fraction of the original 40 kg and change that to a percentage.',
    win: () => '25%. The increase is 10 kg, and 10 out of 40 is one quarter.',
    done: BIN_25,
    recap: () => 'From 40 kg to 50 kg is an increase of 25%.'
  })
},

/* 14 */ {
  prompt: 'A bike was $250. It is now $200. What is the percentage decrease?',
  why: () => whyBox(barPic(BIKE_DONE), 26, [
    'The price fell by ' + mx('$250 − $200 = $50') + '. As a fraction of the original: ' + fr(50, 250) + mx(' = ') + fr(1, 5) + mx(' = 20%') + '.',
    'Check with the multiplier: 80% is left, and ' + mx('$250 × 0.8 = $200') + '.'
  ]),
  build: Q({
    bar: down(BIKE, { pieces: [{ pct: 80, lab: '$200' }, { pct: 20, off: true }], noPct: true }), input: whole('Decrease:', '%'), ans: 20,
    own: {
      50: '50 is the decrease in dollars. As a percentage, compare it with the original price: $50 out of $250.',
      25: '25% is 50 out of 200. Compare the decrease with the original price, $250, not with the new price.',
      80: '80% is what is left: $200 out of $250. The question asks for the part that came off.',
      5: '5 is how many times the decrease fits into the original price. Write the decrease as a fraction of the original $250, then change that fraction to a percentage.',
      125: '125% is 250 out of 200. Find the decrease in dollars first, then compare it with the original $250.',
      200: '200 is the new price in dollars. Find how many dollars came off, then compare that with the original $250.'
    },
    last: 'Find the decrease in dollars. Then write it as a fraction of the original $250 and change that to a percentage.',
    win: () => '20%. The price fell by $50, and 50 out of 250 is one fifth.',
    done: BIKE_DONE
  })
},

/* 15 */ {
  prompt: 'A price of $66 includes 10% GST. What was the price before GST?',
  sub: 'On the bar, $66 is the price with GST: the whole shaded part.',
  why: () => whyBox(barPic(BEFORE_DONE), 26, [
    'Adding GST multiplied the price by 1.1 to make $66. Undo it by dividing: ' + mx('$66 ÷ 1.1 = $60') + '.',
    'Check: 10% of $60 is $6, and ' + mx('$60 + $6 = $66') + '. Taking 10% of $66 off gives $59.40, which is too low.'
  ]),
  build: Q({
    bar: up(BEFORE, { pieces: [{ pct: 100, lab: '?', q: true }, { pct: 10 }], top: '$66' }), input: money('Before GST:'), ans: 6000,
    own: {
      5940: '$59.40 takes 10% of $66 off. But the GST was 10% of the price before GST, which is smaller than $66. On the bar, $66 is 110%. What undoes multiplying by 1.1?',
      660: '$6.60 is 10% of $66. The GST was 10% of the smaller price, the one before GST, and the question asks for that price.',
      7260: 'You added GST again. $66 already includes it, so the price before GST is less than $66.',
      5600: '$56 takes off $10. ' + NOT_DOLLARS(10, 'the price'),
      600: '$6 is the GST alone. The question asks for the price before it was added.',
      6600: '$66 already includes the GST. The price before GST is less.'
    },
    last: 'The price before GST was multiplied by 1.1 to make $66. Undo that multiplication.',
    win: () => '$60. $66 is 110% of the price before GST, so divide by 1.1: ' + mx('$66 ÷ 1.1 = $60') + '.',
    done: BEFORE_DONE
  })
},

/* 16 */ {
  prompt: 'A plumber quotes $230 before GST. What is the price with 10% GST added?',
  why: () => whyBox(barPic(QUOTE), 26, [
    'Adding 10% gives 110% of the quote, so multiply by 1.1.',
    mx('$230 × 1.1 = $253') + '. Check: 10% of $230 is $23, and ' + mx('$230 + $23 = $253') + '.'
  ]),
  build: Q({
    input: money('Price with GST:'), ans: 25300,
    own: {
      2300: '$23 is the GST alone. The price with GST is the $230 and the GST together.',
      24000: '$240 adds $10. The GST is 10% of the quote, and 10% of $230 is not $10.',
      20700: 'You took the 10% off. GST is added, so the price is more than $230.',
      23000: '$230 is the quote before GST.',
      2530: 'Check the size of your answer. With GST added, the price is more than $230.',
      25530: 'Check the multiplier. 110% as a decimal is 1.1, not 1.11.'
    },
    last: 'With 10% GST the price is 110% of $230. Multiply $230 by the multiplier for 110%.',
    win: () => '$253. ' + mx('$230 × 1.1 = $253') + '.'
  })
},

/* 17 */ {
  prompt: 'Three students reduce $90 by 10%. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(barPic(NINETY), 26, [
    '10% of $90 is $9, so $9 comes off: ' + mx('$90 − $9 = $81') + '.',
    'In one step: 90% is left, and ' + mx('$90 × 0.9 = $81') + '. Taking off $10 treats the percentage as a number of dollars.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“$80. 10% off means take off 10.”', agree: false,
        hint: '10% of an amount depends on the amount. What is 10% of $90?',
        why: '10% of $90 is $9, not $10. A percentage is not a number of dollars.' },
      { who: who[1], say: '“$81. 10% of 90 is 9, and ' + mx('90 − 9 = 81') + '.”', agree: true,
        hint: 'Check both of Ben’s steps: 10% of $90, then take it away from $90.',
        why: 'Right. Find the 10%, then subtract it: ' + mx('$90 − $9 = $81') + '.' },
      { who: who[2], say: '“$81. ' + mx('90 × 0.9') + '.”', agree: true,
        hint: 'Taking 10% off leaves what percentage of the $90? Is that 0.9 as a decimal?',
        why: 'Right. 90% is left, so the multiplier is 0.9: ' + mx('$90 × 0.9 = $81') + '.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are both right: $81. Ben found the 10% and subtracted it. Cam multiplied by 0.9 in one step. Ava treated 10% as $10.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'More than 100%'], [4, 'The multiplier'], [10, 'Increase or decrease?'], [14, 'GST']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'One multiplier makes a percentage change in one step.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('110%') + '<span>An increase of 10% gives 100% + 10% = 110% of the original. A decrease of 20% leaves 100% − 20% = 80%.</span></li>' +
    '<li>' + art('× 1.1') + '<span>The multiplier is that percentage as a decimal: $40 × 1.1 = $44, and $150 × 0.8 = $120.</span></li>' +
    '<li>' + art('1') + '<span>A multiplier above 1 is an increase. A multiplier below 1 is a decrease.</span></li>' +
    '<li>' + art('÷ 1.1') + '<span>GST of 10%: multiply by 1.1 to add it, and divide by 1.1 to take it off. $66 ÷ 1.1 = $60.</span></li></ul>'));
}
