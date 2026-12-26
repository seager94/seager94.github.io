/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const commas = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
// Money is kept in cents so that $4.50 + $2.25 is exact.
const dollars = c => '$' + (c % 100 === 0 ? commas(c / 100) : (c / 100).toFixed(2));
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="cp-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="cp-nw">' + f + after + '</span>' : f;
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
// value() is the whole number, or NaN. raw() is what was typed without a $, a % or a unit, so a question can name a decimal typed here.
function makeAnswer(host, label, ctx, pre, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cp-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="7">' + (post ? '<span class="cp-u">' + post + '</span>' : '') + '</span></div>');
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

// A money answer in dollars and cents. 4.5, 4.50 and $4.50 are all read as 450 cents, so no number of decimal places is demanded.
function makeMoney(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cp-box"><span class="m">$</span>' +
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
const pct = (host, label, ctx) => makeAnswer(host, label, ctx, '', '%');

// A percent bar: the amount along the top, the percentage underneath. Yellow is a known amount; blue is the number to find.
// The amounts can be known and the percentage asked for: ask: true puts a blue ?% under the end of the shaded part.
// o: { total: the whole amount (cents, or a count), fmt: amount -> text, lo, hi: the percentages at the two ends (default 0 and 100;
//      hi: 150 makes room for an amount bigger than the whole), step: a tick every `step` per cent (default 10; 100 draws none),
//      pieces: [{ pct, lab, off }] pieces from the left end, each with a label inside; off = not shaded,
//      top: text above the shaded part ('?' is blue), from: the percentage where that bracket starts (default lo), ask: true puts ?% under the end of the shaded part in place of its percentage,
//      ends: false hides the amount at the right-hand end, noPct: true hides the shaded percentage,
//      marks: [{ pct, top: text above, bot: text below }] }
function barG(o) {
  const lo = o.lo || 0, hi = o.hi == null ? 100 : o.hi, step = o.step || 10;
  const X = p => 30 + (p - lo) / (hi - lo) * 420, y = 40, H = 42;
  let s = '<rect class="cp-bg" x="30" y="' + y + '" width="420" height="' + H + '"/>', at = lo, on = lo, lines = '';
  (o.pieces || []).forEach(pc => {
    const x0 = X(at), x1 = X(at + pc.pct);
    if (!pc.off) { s += '<rect class="cp-on" x="' + x0.toFixed(2) + '" y="' + y + '" width="' + (x1 - x0).toFixed(2) + '" height="' + H + '"/>'; on = at + pc.pct; }
    if (pc.lab && x1 - x0 >= pc.lab.length * 6.6 + 5) s += '<text class="cp-in' + (pc.off ? ' off' : '') + '" x="' + ((x0 + x1) / 2).toFixed(2) + '" y="' + (y + H / 2 + 4.5) + '" text-anchor="middle">' + pc.lab + '</text>';
    at += pc.pct;
    if (at < hi && !pc.off) lines += '<line class="cp-pb" x1="' + x1.toFixed(2) + '" y1="' + y + '" x2="' + x1.toFixed(2) + '" y2="' + (y + H) + '"/>';
  });
  for (let p = lo + step; p < hi; p += step) s += '<line class="cp-t" x1="' + X(p).toFixed(2) + '" y1="' + y + '" x2="' + X(p).toFixed(2) + '" y2="' + (y + H) + '"/>';
  s += lines + '<rect class="cp-o" x="30" y="' + y + '" width="420" height="' + H + '" rx="3"/>';
  (o.marks || []).forEach(m => {
    const x = X(m.pct).toFixed(2);
    if (m.top) s += '<line class="cp-tk" x1="' + x + '" y1="' + (y - 6) + '" x2="' + x + '" y2="' + y + '"/><text class="cp-al" x="' + x + '" y="' + (y - 10) + '" text-anchor="middle">' + m.top + '</text>';
    if (m.bot) s += '<line class="cp-tk" x1="' + x + '" y1="' + (y + H) + '" x2="' + x + '" y2="' + (y + H + 6) + '"/><text class="cp-pl" x="' + x + '" y="' + (y + H + 19) + '" text-anchor="middle">' + m.bot + '</text>';
  });
  // The percentage under the end of the shaded part. An end label that it would touch is left out.
  const shown = on > lo && on < hi && !o.noPct, xo = X(on);
  if (!(shown && xo - 30 < 36)) s += '<text class="cp-pl" x="30" y="' + (y + H + 19) + '" text-anchor="middle">' + lo + '%</text>';
  if (!(shown && 450 - xo < 40)) s += '<text class="cp-pl" x="450" y="' + (y + H + 19) + '" text-anchor="middle">' + hi + '%</text>';
  if (shown) s += '<text class="cp-pl ' + (o.ask ? 'q' : 'b') + '" x="' + xo.toFixed(2) + '" y="' + (y + H + (o.ask ? 21 : 19)) + '" text-anchor="middle">' + (o.ask ? '?%' : on + '%') + '</text>';
  if (o.ends !== false) s += '<text class="cp-al" x="452" y="' + (y - 10) + '" text-anchor="end">' + o.fmt(o.total * hi / 100) + '</text>';
  if (o.top && on > lo) {
    const a = X(o.from || lo), b = X(on), cx = Math.max((a + b) / 2, 30 + String(o.top).length * 4);
    s += '<path class="cp-br" d="M' + (a + 1).toFixed(2) + ' ' + (y - 3) + 'v-4H' + (b - 1).toFixed(2) + 'v4"/>' +
      '<text class="cp-al' + (String(o.top)[0] === '?' ? ' q' : '') + '" x="' + cx.toFixed(2) + '" y="' + (y - 12) + '" text-anchor="middle">' + o.top + '</text>';
  }
  return s;
}
const barSay = o => 'A bar for ' + (o.say || o.fmt(o.total)) + ', marked from ' + (o.lo || 0) + ' per cent to ' + (o.hi == null ? 100 : o.hi) + ' per cent';
const barSvg = o => '<svg class="cp-bar" viewBox="0 0 480 108" role="img" aria-label="' + barSay(o) + '">' + barG(o) + '</svg>';
const barPic = o => '<div class="cp-barbox">' + barSvg(o) + '</div>';

// A bar on a question: set() changes what it shows.
function makeBar(host, o) {
  const box = h('<div class="cp-barbox"></div>');
  const draw = () => { box.innerHTML = barSvg(o); };
  draw();
  host.append(box);
  return {
    set(o2) { o = Object.assign({}, o, o2); draw(); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

// Why? panels: the question's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="cp-wy"><div class="cp-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cp-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// A statement: each line is a debit or a credit, and the last column is the running balance.
// rows: [{ what, debit, credit, bal }]. bal is a number of dollars (shown), 'box' (the student types it; it may be negative) or null (left empty).
const bal = v => (v < 0 ? '−$' : '$') + Math.abs(v);
const cell = v => v === '?' ? '<td class="cp-q">?</td>' : '<td class="cp-n">' + (v == null ? '' : v) + '</td>';
const stRow = r => '<tr><td>' + r.what + '</td>' + cell(r.debit != null ? '$' + r.debit : null) + cell(r.credit != null ? '$' + r.credit : null) +
  (r.bal === 'box' ? '<td class="cp-n"><input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="6" aria-label="Balance after ' + r.what.toLowerCase() + ', in dollars"></td>' : cell(r.bal == null ? null : bal(r.bal))) + '</tr>';
const stPic = rows => '<table class="cp-tb"><thead><tr><th></th><th>Debit</th><th>Credit</th><th>Balance</th></tr></thead><tbody>' + rows.map(stRow).join('') + '</tbody></table>';
function makeStatement(host, rows, ctx, box) {
  box = box || h('<div class="cp-tbox"></div>');
  box.classList.remove('good');
  box.innerHTML = stPic(rows);
  if (!box.isConnected) host.append(box);
  const inp = $('input', box);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  return {
    box,
    // dollars as an integer, or NaN. −20, -20, −$20 and $−20 are all read as negative 20.
    value: () => { const s = inp.value.replace(/[$\s]/g, '').replace(/^[−–]/, '-').replace(/^\+/, '').replace(/\.00?$/, ''); return /^-?\d+$/.test(s) ? +s : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v < 0 ? '−' + (-v) : String(v); },
    done(final) { box.innerHTML = stPic(final); box.classList.add('good'); }
  };
}
const BAL = 'Type the balance as a whole number of dollars. Put a − (or a hyphen) in front if it is below zero.';

// A still integer number line with jumps, for a balance that can go below zero.
// o: { lo, hi, step: the gap between marks, start: a yellow point, jumps: [{ from, to, lab }] arrows, each carrying its own label }
const n = v => v < 0 ? '−' + (-v) : String(v);
const say = v => v < 0 ? 'negative ' + (-v) : String(v);
function linePic(o) {
  const X = v => 34 + (v - o.lo) / (o.hi - o.lo) * 412, Y = 74;
  let s = '<line class="cp-ax" x1="16" y1="' + Y + '" x2="464" y2="' + Y + '"/><path class="cp-ar" d="M23 ' + (Y - 6) + 'L16 ' + Y + 'L23 ' + (Y + 6) + '"/><path class="cp-ar" d="M457 ' + (Y - 6) + 'L464 ' + Y + 'L457 ' + (Y + 6) + '"/>';
  for (let v = o.lo; v <= o.hi; v += o.step) {
    const x = X(v).toFixed(1);
    s += '<line class="cp-mk" x1="' + x + '" y1="' + (Y - 8) + '" x2="' + x + '" y2="' + (Y + 8) + '"/><text class="cp-lb" x="' + x + '" y="' + (Y + 28) + '" text-anchor="middle">' + n(v) + '</text>';
  }
  (o.jumps || []).forEach(j => {
    const x1 = X(j.from), x2 = X(j.to), xm = (x1 + x2) / 2, ht = Math.min(24, 12 + Math.abs(x2 - x1) * 0.1), y0 = Y - 7;
    const dx = x2 - xm, dy = 2 * ht, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, bx = x2 - ux * 11, by = y0 - uy * 11;
    s += '<path class="cp-arc" d="M' + x1.toFixed(1) + ' ' + y0 + 'Q' + xm.toFixed(1) + ' ' + (y0 - 2 * ht).toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + '"/>' +
      '<path class="cp-hd" d="M' + x2.toFixed(1) + ' ' + y0 + 'L' + (bx - uy * 5).toFixed(1) + ' ' + (by + ux * 5).toFixed(1) + 'L' + (bx + uy * 5).toFixed(1) + ' ' + (by - ux * 5).toFixed(1) + 'Z"/>' +
      '<text class="cp-jl" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + j.lab + '</text>';
  });
  if (o.start != null) s += '<circle class="cp-fx" cx="' + X(o.start).toFixed(1) + '" cy="' + Y + '" r="7"/>';
  return '<div class="cp-linebox"><svg class="cp-line" viewBox="0 0 480 112" role="img" aria-label="Number line from ' + say(o.lo) + ' to ' + say(o.hi) +
    (o.start != null ? ', with a point at ' + say(o.start) : '') + (o.jumps || []).map(j => ', and a jump from ' + say(j.from) + ' to ' + say(j.to)).join('') + '">' + s + '</svg></div>';
}
/* ---------- questions ---------- */
const PA = 'percentage-of-an-amount', CF = 'choosing-the-form', OA = 'one-amount-as-a-percentage', PL = 'profit-and-loss';
const rep = (k, pc) => Array.from({ length: k }, () => Object.assign({}, pc));
const unit = u => v => v + ' ' + u;
const NOT_DOLLARS = (p, what) => p + '% does not mean $' + p + '. It means ' + p + ' out of every 100, so it depends on ' + what + '.';
const isDec = (raw, want) => /\./.test(raw) && Math.abs(parseFloat(raw) - want / 100) < 1e-9;
const DEC = 'That is the part divided by the whole, as a decimal. A percentage is a number out of 100: how many hundredths is your decimal?';

const PAY = { total: 7000, fmt: dollars };                                    // Mia's $70 pay
const PAY_DONE = Object.assign({ pieces: rep(3, { pct: 10, lab: '$7' }), top: '$21' }, PAY);
const CHESS = { total: 20, fmt: unit('games'), step: 100, pieces: [{ pct: 70 }], top: '14' };
const CHESS_DONE = Object.assign({}, CHESS, { step: 5 });                     // one tick for each game
const ACC = b => [{ what: 'Balance', bal: 35 }, { what: 'Payment', debit: 50, bal: b }];
const ACC_LINE = { lo: -20, hi: 40, step: 5, start: 35, jumps: [{ from: 35, to: -15, lab: '50 to the left' }] };
const REPAIR = { total: 12000, fmt: dollars, hi: 110, ends: false, marks: [{ pct: 100, bot: '100%' }] };   // the $120 bill, with room for the fee
const REPAIR_DONE = Object.assign({}, REPAIR, { pieces: [{ pct: 100, lab: '$120' }, { pct: 10, lab: '$12' }], top: '$132' });
const DECK = { total: 4000, fmt: dollars };                                   // the $40 skateboard deck
const DECK_DONE = Object.assign({ pieces: [{ pct: 10, lab: '$4' }, { pct: 5, lab: '$2' }], top: '$6' }, DECK);
const CAKE = { total: 8000, fmt: dollars, hi: 125, step: 125, ends: false, noPct: true, marks: [{ pct: 100, bot: '100%' }], from: 100,
  pieces: [{ pct: 100, lab: '$80 cost' }, { pct: 25, lab: '$20' }], top: '25% of cost' };

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Percentages and money',
  sub: 'There are 10 questions, mixed from the four lessons in this unit. Read each one carefully: some ask for an amount, some for a percentage and one for a balance. After two tries, the check shows the answer and moves on.'
},

/* 1: a multiple of 10% */ {
  from: PA,
  prompt: 'Mia earns $70 at her weekend job. She saves 30% of it. How many dollars does she save?',
  why: () => whyBox(barPic(PAY_DONE), 26, [
    '10% of $70 is ' + mx('$70 ÷ 10 = $7') + '.',
    '30% is three lots of 10%: ' + mx('3 × $7 = $21') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 30 }], top: '?' }, PAY));
    const ans = makeMoney(ctl, 'She saves:', ctx);
    const ten = 'Find 10% of $70 first. 30% is three lots of it.';
    return {
      check() {
        const c = ans.cents();
        if (c === 2100) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 210) return '$2.10 is 3% of $70: three lots of 1%. The question asks for 30%, which is three lots of 10%.';
        if (c === 3000) return NOT_DOLLARS(30, 'the amount') + ' ' + ten;
        if (c === 700) return '$7 is 10%. 30% is three of those parts.';
        if (c === 70) return '$0.70 is 1%: that is dividing by 100. ' + ten;
        if (c === 4000) return '$40 is 70 − 30. The percentage is not taken away as dollars. ' + ten;
        if (c === 233) return 'That is 70 ÷ 30. Dividing by 30 finds one thirtieth of the amount, not 30%. ' + ten;
        if (c === 4900) return '$49 is the 70% that she does not save. The question asks for the 30% that she saves.';
        if (c === 210000) return 'You multiplied 30 by 70 but did not divide by 100. That is more than the whole $70. ' + ten;
        if (c >= 7000) return 'She saves only part of her $70, so the answer is less than $70. ' + ten;
        return ten;
      },
      win: () => '$21. 10% of $70 is $7, and 30% is ' + mx('3 × $7 = $21') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set(PAY_DONE); bar.mark('good'); },
      solve() { ans.set(2100); }
    };
  }
},

/* 2: 75% as three quarters */ {
  from: CF,
  prompt: 'A choir has 48 singers. 75% of them are at practice today. How many singers are at practice?',
  why: () => whyBox(barPic({ total: 48, fmt: unit('singers'), step: 25, pieces: rep(3, { pct: 25, lab: '12' }).concat([{ pct: 25, lab: '12', off: true }]), top: '36' }), 26, [
    '75% is ' + fr(3, 4, '.') + ' One quarter of 48 is ' + mx('48 ÷ 4 = 12') + '.',
    'Three quarters is three lots of that: ' + mx('3 × 12 = 36') + ' singers.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'At practice:', ctx, '', 'singers');
    const q = 'Which fraction is 75%? Find that fraction of 48.';
    return {
      check() {
        const v = ans.value();
        if (v === 36) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 12) return '12 singers is 25%, one quarter. 75% is more than one quarter of the choir.';
        if (v === 75) return '75% does not mean 75 singers. It means 75 out of every 100, and this choir has only 48 singers. ' + q;
        if (v === 24) return '24 singers is 50%, one half. 75% is more than that. ' + q;
        if (v === 16) return '16 is 48 ÷ 3, which is one third of the choir. 75% is three quarters, not one third. ' + q;
        if (v === 3600) return 'You multiplied 75 by 48 but did not divide by 100. That is more than the whole choir. ' + q;
        if (v === 48) return '48 is the whole choir, which is 100%. ' + q;
        if (v > 48) return 'That is more than all 48 singers. 75% is only part of the choir. ' + q;
        return q;
      },
      win: () => '36 singers. 75% is ' + fr(3, 4, ':') + ' one quarter of 48 is 12, and ' + mx('3 × 12 = 36') + '.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(36); }
    };
  }
},

/* 3: one amount as a percentage of another */ {
  from: OA,
  prompt: 'Ben plays 20 games of chess and wins 14 of them. What percentage of the games does he win?',
  why: () => whyBox(barPic(CHESS_DONE), 26, [
    'The part is 14 and the whole is 20, so the fraction is ' + fr(14, 20, '.'),
    mx('20 × 5 = 100') + ' and ' + mx('14 × 5 = 70') + ', so ' + fr(14, 20) + ' = ' + fr(70, 100, ',') + ' which is 70%.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ ask: true }, CHESS));
    const ans = pct(ctl, 'Games won:', ctx);
    const hint = 'Write the part over the whole: ' + fr(14, 20, '.') + ' Then find the equivalent fraction out of 100.';
    return {
      check() {
        const v = ans.value();
        if (v === 70) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 70)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 14) return '14 is the number of games he won. 14% would mean 14 out of 100, and he played only 20 games. ' + hint;
        if (v === 34) return '34 is 14 + 20. Adding the two amounts does not compare them. ' + hint;
        if (v === 6) return '6 is the number of games he did not win. ' + hint;
        if (v === 30) return '30% is the part of the games that he did not win: 6 out of 20. The question asks about the 14 that he won.';
        if (v === 5) return 'Each game is 5% of the 20 games, because ' + mx('100 ÷ 20 = 5') + '. How much is 14 games?';
        if (v === 7) return '7 out of 10 is equal to 14 out of 20, but a percentage is out of 100, not out of 10.';
        if (v === 28) return '28 is 14 × 2, which makes it 28 out of 40. A percentage is out of 100: what is 20 multiplied by to make 100?';
        if (v === 20) return '20 is all the games, which is 100%. ' + hint;
        if (v > 100) return 'More than 100% would be more than all 20 games. The games he won are only part of them. ' + hint;
        return hint;
      },
      win: () => '70%. ' + fr(14, 20) + ' = ' + fr(70, 100, ',') + ' because ' + mx('20 × 5 = 100') + ' and ' + mx('14 × 5 = 70') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ ask: false, step: 5 }); bar.mark('good'); },
      solve() { ans.set(70); }
    };
  }
},

/* 4: a debit that takes a balance below zero */ {
  from: PL,
  prompt: 'A bank account has a balance of $35. Then a debit of $50 goes through. What is the new balance?',
  why: () => whyBox(linePic(ACC_LINE), 26, [
    'A debit is money going out, so it is subtracted: ' + mx('35 − 50') + '. Taking away 35 gets to zero, with 15 still to go.',
    mx('35 − 50 = −15') + '. The balance is ' + mx('−$15') + ': the account is $15 below zero.'
  ]),
  build(stage, ctl, ctx) {
    const st = makeStatement(stage, ACC('box'), ctx);
    const sub = 'A debit is subtracted from the balance: start from $35 and take away $50.';
    return {
      check() {
        const v = st.value();
        if (v === -15) return true;
        st.mark('bad');
        if (isNaN(v)) return BAL;
        if (v === 15) return 'That is ' + mx('50 − 35') + ', the other way round. More went out than was in the account, so is the balance above or below zero?';
        if (v === 85) return '85 is 35 + 50. A debit is money going out of the account, not coming in. ' + sub;
        if (v === -85) return 'The balance does go below zero, but −85 is too far: that is 35 + 50 with a negative sign in front. The account had $35 in it. ' + sub;
        if (v === -50) return mx('−$50') + ' is the debit alone. The account had $35 in it first. ' + sub;
        if (v === 35) return '$35 is the balance before the debit goes through. ' + sub;
        if (v === 0) return 'The balance reaches zero after $35 of the debit, but the debit is $50. ' + sub;
        return sub;
      },
      win: () => mx('−$15') + '. ' + mx('35 − 50 = −15') + ': the debit is bigger than the balance, so the account goes $15 below zero.',
      won() { st.done(ACC(-15)); },
      solve() { st.set(-15); }
    };
  }
},

/* 5: 5% is not the amount divided by 5 */ {
  from: PA,
  prompt: 'Dee is paid $60 for mowing lawns. She gives 5% of it to charity. How many dollars does she give?',
  why: () => whyBox(barPic({ total: 6000, fmt: dollars, pieces: [{ pct: 5 }], top: '$3', marks: [{ pct: 10, top: '$6' }, { pct: 20, top: '$12', bot: '20%' }] }), 26, [
    '10% of $60 is ' + mx('$60 ÷ 10 = $6') + ', and 5% is half of 10%: ' + mx('$6 ÷ 2 = $3') + '.',
    mx('60 ÷ 5 = 12') + ' finds one fifth of the amount. One fifth is 20%, not 5%.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeMoney(ctl, 'She gives:', ctx);
    const ten = 'Find 10% of $60 first. 5% is half of 10%.';
    return {
      check() {
        const c = ans.cents();
        if (c === 300) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 1200) return '$12 is 60 ÷ 5. Dividing by 5 finds one fifth of the amount, and one fifth is 20%, not 5%. ' + ten;
        if (c === 500) return NOT_DOLLARS(5, 'the amount') + ' ' + ten;
        if (c === 600) return '$6 is 10%. 5% is half of that.';
        if (c === 60) return '$0.60 is 1%: that is dividing by 100. 5% is five of those parts.';
        if (c === 30) return '$0.30 is half of 1%. 5% is half of 10%: find 10% of $60 first.';
        if (c === 5500) return '$55 is 60 − 5. The percentage is not taken away as dollars. ' + ten;
        if (c === 5700) return '$57 is what she has left. The question asks for the 5% that she gives.';
        if (c === 3000) return '$30 is half of the whole $60, which is 50%. 5% is half of 10%.';
        if (c === 30000) return 'You multiplied 5 by 60 but did not divide by 100. That is more than the whole $60. ' + ten;
        if (c >= 6000) return 'She gives only a small part of her $60, so the answer is much less than $60. ' + ten;
        return ten;
      },
      win: () => '$3. 10% of $60 is $6, and 5% is half of that. Dividing by 5 finds one fifth of the amount, which is 20%, not 5%.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(300); }
    };
  }
},

/* 6: find the percentage, then add it */ {
  from: CF,
  prompt: 'A repair bill is $120. It is paid late, so a 10% fee is added. What is the new bill, with the fee added?',
  why: () => whyBox(barPic(REPAIR_DONE), 26, [
    'The fee is 10% of the $120 bill: ' + mx('$120 ÷ 10 = $12') + '. It is not $10.',
    'The new bill is the old bill and the fee together: ' + mx('$120 + $12 = $132') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({}, REPAIR, { pieces: [{ pct: 100, lab: '$120' }, { pct: 10 }], top: '?' }));
    const ans = makeMoney(ctl, 'New bill:', ctx);
    const two = 'Find 10% of $120 first. Then add it to the $120.';
    return {
      check() {
        const c = ans.cents();
        if (c === 13200) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 1200) return '$12 is the fee, not the bill. The fee is added on top of the $120, so the new bill is more than $120.';
        if (c === 13000) return '$130 adds $10. ' + NOT_DOLLARS(10, 'the bill') + ' What is 10% of $120?';
        if (c === 1000) return NOT_DOLLARS(10, 'the bill') + ' The question also asks for the new bill, not the fee alone. ' + two;
        if (c === 10800) return 'You took the fee off. A late fee makes the bill bigger, so add it.';
        if (c === 11000) return '$110 is 120 − 10. A fee is added, and 10% of $120 is not $10. ' + two;
        if (c === 12000) return '$120 is the bill before the fee. ' + two;
        if (c === 12120) return 'You added $1.20, which is 1% of the bill: that is dividing by 100. The fee is 10%.';
        if (c === 24000) return '$240 is double the bill. The fee is only the small piece at the end of the bar.';
        if (c < 12000) return 'A fee is added, so the new bill is more than $120. ' + two;
        return two;
      },
      win: () => '$132. The fee is ' + mx('$120 ÷ 10 = $12') + ', and it is added to the bill: ' + mx('$120 + $12 = $132') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set(REPAIR_DONE); bar.mark('good'); },
      solve() { ans.set(13200); }
    };
  }
},

/* 7: comparing amounts with different wholes */ {
  from: OA,
  prompt: 'Which is the better score: 16 out of 20, or 30 out of 40?',
  why: () => whyBox('<div class="cp-two">' + barPic({ total: 20, fmt: unit('marks'), step: 20, pieces: [{ pct: 80 }], top: '16 out of 20' }) +
      barPic({ total: 40, fmt: unit('marks'), step: 25, pieces: [{ pct: 75 }], top: '30 out of 40' }) + '</div>', 24, [
    fr(16, 20) + ' = ' + fr(80, 100, ',') + ' which is 80%. ' + fr(30, 40) + ' = ' + fr(3, 4) + ' = ' + fr(75, 100, ',') + ' which is 75%.',
    '30 marks is more than 16 marks, but it is a smaller percentage of its total. Percentages compare scores that have different totals.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['16 out of 20', '30 out of 40', 'They are the same'], ctx);
    ch.wrap.classList.add('cp-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return '30 is more than 16, but the 30 is out of a bigger total. Write each score as a percentage of its own total.';
        return 'Work out both. Write each score as a fraction of its own total, then find the equivalent fraction out of 100.';
      },
      win: () => '16 out of 20. ' + fr(16, 20) + ' is 80%, and ' + fr(30, 40) + ' is 75%. 30 is more marks, but a smaller percentage of its total.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 8: building 15% from 10% and 5% */ {
  from: PA,
  prompt: 'Cam orders a $40 skateboard deck online. Delivery costs 15% of the price. How much is the delivery?',
  why: () => whyBox(barPic(DECK_DONE), 26, [
    '10% of $40 is ' + mx('$40 ÷ 10 = $4') + ', and 5% is half of that: $2.',
    '15% is 10% and 5% together: ' + mx('$4 + $2 = $6') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 15 }], top: '?' }, DECK));
    const ans = makeMoney(ctl, 'Delivery:', ctx);
    const build = 'Build 15% from 10% and 5%. Find 10% of $40 first.';
    return {
      check() {
        const c = ans.cents();
        if (c === 600) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 400) return '$4 is 10%. The shaded part goes past 10%: there is another 5% to add.';
        if (c === 1500) return NOT_DOLLARS(15, 'the price') + ' ' + build;
        if (c === 200) return '$2 is 5%. 15% is 10% and 5% together.';
        if (c === 800) return '$8 is two lots of 10%, which is 20%. 15% is 10% and half as much again.';
        if (c === 40) return '$0.40 is 1%: that is dividing by 100. ' + build;
        if (c === 2500) return '$25 is 40 − 15. The percentage is not taken away as dollars. ' + build;
        if (c === 266 || c === 267) return 'That is 40 ÷ 15. Dividing by 15 finds one fifteenth of the price, not 15%. ' + build;
        if (c === 4600) return '$46 is the price with the delivery added. The question asks for the delivery alone.';
        if (c === 60000) return 'You multiplied 15 by 40 but did not divide by 100. That is more than the whole price. ' + build;
        if (c >= 4000) return 'Delivery is only part of the $40 price, so the answer is less than $40. ' + build;
        return build;
      },
      win: () => '$6. 10% of $40 is $4 and 5% is $2, so 15% is ' + mx('$4 + $2 = $6') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set(DECK_DONE); bar.mark('good'); },
      solve() { ans.set(600); }
    };
  }
},

/* 9: 12.5% as one eighth */ {
  from: CF,
  prompt: 'A bus has 64 seats, and 12.5% of them are empty. How many seats are empty?',
  why: () => whyBox(barPic({ total: 64, fmt: unit('seats'), step: 12.5, pieces: [{ pct: 12.5 }], top: '8 seats', marks: [{ pct: 50, top: '32', bot: '50%' }, { pct: 25, top: '16', bot: '25%' }] }), 26, [
    '50% of 64 is 32, 25% is half of that, 16, and 12.5% is half again: 8.',
    'Halving three times is dividing by 8, so 12.5% is ' + fr(1, 8) + ' of an amount: ' + mx('64 ÷ 8 = 8') + ' seats.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Empty:', ctx, '', 'seats');
    const halve = '12.5% is half of 25%. Start from 50% of 64 and keep halving.';
    return {
      check() {
        const v = ans.value(), d = parseFloat(ans.raw());
        if (v === 8) return true;
        ans.mark('bad');
        if (d === 6.4) return '6.4 is 10% of 64. 12.5% is a little more than that, and it is a whole number of seats. ' + halve;
        if (d === 12.5 || v === 12 || v === 13) return '12.5% does not mean 12.5 seats. It means 12.5 out of every 100, and this bus has only 64 seats. ' + halve;
        if (d === 51.5) return 'That is 64 − 12.5. The percentage is not taken away as seats. ' + halve;
        if (isNaN(v)) return WHOLE;
        if (v === 16) return '16 seats is 25%, one quarter of the bus. 12.5% is half of 25%.';
        if (v === 32) return '32 seats is 50%, half of the bus. 12.5% is much less: halve, and halve again.';
        if (v === 4) return '4 seats is one sixteenth of the bus, which is 6.25%. That is one halving too many. ' + halve;
        if (v === 56) return '56 is the number of seats that are not empty, which is 87.5% of the bus. The question asks for the 12.5% that are empty.';
        if (v === 5) return 'That is 64 ÷ 12.5 with the decimal part dropped. Dividing by 12.5 does not find 12.5%. ' + halve;
        if (v === 800) return 'You multiplied 12.5 by 64 but did not divide by 100. That is more than the whole bus. ' + halve;
        if (v >= 64) return 'Only part of the bus is empty, so the answer is less than 64 seats. ' + halve;
        return halve;
      },
      win: () => '8 seats. 12.5% is ' + fr(1, 8, ',') + ' and ' + mx('64 ÷ 8 = 8') + '.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(8); }
    };
  }
},

/* 10: percentage profit is a percentage of the cost */ {
  from: PL,
  prompt: 'A cake stall costs $80 to set up and takes $100 in sales. What is the percentage profit, as a percentage of the cost?',
  why: () => whyBox(barPic(CAKE), 26, [
    'The profit is ' + mx('$100 − $80 = $20') + '. The whole is the $80 cost: ' + fr(20, 80) + ' = ' + fr(1, 4) + ' = ' + fr(25, 100, ',') + ' which is 25%.',
    '20% would be $20 out of $100. The $100 is the money taken, which is the wrong whole.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = pct(ctl, 'Percentage profit:', ctx);
    const hint = 'Find the profit in dollars first. Then write it over the $80 cost and make that fraction out of 100.';
    return {
      check() {
        const v = ans.value();
        if (v === 25) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 25)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 20) return 'The profit is $20, but 20% would be $20 out of $100, and $100 is the money taken. Percentage profit compares the profit with the cost, so use the $80 as the whole.';
        if (v === 125) return '125% is the takings as a percentage of the cost. The profit is only the part past the cost.';
        if (v === 80) return '80% is the cost as a percentage of the takings. ' + hint;
        if (v === 100) return '100% would be a profit as big as the cost: $80 of profit. ' + hint;
        if (v === 180) return '180 is 80 + 100. Adding the two amounts does not find the profit. ' + hint;
        if (v === 4) return 'The cost is 4 times the profit, so the profit is one quarter of the cost. What is one quarter as a percentage?';
        return hint;
      },
      win: () => '25%. The profit is $20, and ' + fr(20, 80) + ' = ' + fr(1, 4) + ' = ' + fr(25, 100, '.') + ' The whole is the $80 cost, not the $100 taken.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(25); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
