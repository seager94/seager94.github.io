/* Repeated percentage change (Year 8, AC9M8N05) */
// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['multiplier', 'discount'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const commas = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
// Money is kept in cents so that amounts are exact.
const dollars = c => '$' + (c % 100 === 0 ? commas(c / 100) : (c / 100).toFixed(2));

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
const MONEY = 'Type the amount in dollars and cents, like 3.20.';
const WHOLE = 'Type a whole number, using digits only.';
const DEC = 'Type a decimal using digits and a point, like 2.75.';
// A typed $, % or unit and a comma in a large number are ignored.
const readWhole = s => {
  const v = s.replace(/^\$\s*/, '').replace(/\s*(%|[a-z]+)$/i, '').replace(/(\d),(?=\d{3})/g, '$1').trim().replace(/\.0+$/, '');
  return /^\d+$/.test(v) ? +v : NaN;
};

// A whole-number answer. post: a unit after the box.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="rp-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="8">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
  host.append(row);
  const a = typed(row, readWhole, WHOLE, ctx);
  a.set = v => { a.inp.value = v; };
  return a;
}

// An index typed in a small raised box after an expression.
function makeIndex(host, expr, ctx) {
  const row = h('<div class="answer"><span class="rp-pw"><span class="m">' + expr + '</span>' +
    '<input id="ans" class="rp-idx" type="text" inputmode="numeric" autocomplete="off" maxlength="3" aria-label="The index"></span></div>');
  host.append(row);
  const a = typed(row, readWhole, WHOLE, ctx);
  a.set = v => { a.inp.value = v; };
  return a;
}

// A money answer in dollars and cents. 4.5, 4.50 and $4.50 are all read as 450 cents, so no number of decimal places is demanded.
function makeMoney(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="rp-box"><span class="m">$</span>' +
    '<input id="ans" class="rp-money" type="text" inputmode="decimal" autocomplete="off" maxlength="11"></span></div>');
  host.append(row);
  const a = typed(row, s => {
    const v = s.replace(/^\$\s*/, '').replace(/(\d),(?=\d{3})/g, '$1');
    return /^(\d+(\.\d{1,2})?|\.\d{1,2})$/.test(v) ? Math.round(parseFloat(v) * 100) : NaN;
  }, MONEY, ctx);
  a.set = c => { a.inp.value = c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2); };
  return a;
}

// A typed decimal, read as a number, so 0.5 and 0.50 are the same answer.
function makeDecimal(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="rp-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="7"></span></div>');
  host.append(row);
  const a = typed(row, s => {
    const v = s.replace(/\s+/g, '').replace(/^[×x*]/i, '');
    return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? parseFloat(v) : NaN;
  }, DEC, ctx);
  a.set = v => { a.inp.value = v; };
  return a;
}

// The two-step bar. Both bars are drawn to one scale of dollars, so the end of the first bar's shaded part sits directly
// above the 100% mark of the second bar: the new amount becomes the 100% of the second change.
// Yellow is a known amount; a blue ? is the amount to find; a dashed piece is the part taken off.
// o: { max: the amount at the right-hand end of the drawing, say: the description read aloud,
//      start: an amount marked by a dotted line down from the first bar through the second (the starting amount),
//      bars: one or two of { base: the amount that is 100% for this bar,
//        pieces: [{ amt, lab, off, q }] from the left end; off = the part taken off; q = the label is the amount to find,
//        note: the change, written beside the 100% mark on the side of the changed piece ('+10%'),
//        res: the new amount, written after the end of the bar ('?' is blue) } }
// The percentages are written above the first bar and below the second, so the space between the bars is left for the link.
function twoG(o) {
  const X = a => 24 + a / o.max * 400, H = 30, ys = [22, 70];
  const f = v => v.toFixed(2);
  let s = '';
  o.bars.forEach((b, k) => {
    const y = ys[k], above = k === 0;
    let at = 0, body = '', lines = '', labs = '';
    b.pieces.forEach((pc, i) => {
      const x0 = X(at), x1 = X(at + pc.amt), w = x1 - x0;
      body += '<rect class="' + (pc.off ? 'rp-off' : 'rp-on') + '" x="' + f(x0) + '" y="' + y + '" width="' + f(w) + '" height="' + H + '"/>';
      // a label in a piece that the dotted starting line crosses sits to the right of that line
      const xs = o.start != null && k === 1 ? X(o.start) : -1, xl = xs > x0 && xs < x1 ? xs : x0;
      if (pc.lab && x1 - xl >= pc.lab.length * 6.6 + 5) labs += '<text class="rp-in' + (pc.off ? ' off' : '') + (pc.q ? ' q' : '') + '" x="' + f((xl + x1) / 2) + '" y="' + (y + H / 2 + (pc.q ? 6 : 4.5)) + '" text-anchor="middle">' + pc.lab + '</text>';
      at += pc.amt;
      if (i < b.pieces.length - 1 && !pc.off && !b.pieces[i + 1].off) lines += '<line class="rp-pb" x1="' + f(x1) + '" y1="' + y + '" x2="' + f(x1) + '" y2="' + (y + H) + '"/>';
    });
    const shaded = b.pieces.filter(pc => !pc.off).reduce((t, pc) => t + pc.amt, 0);
    // a short mark for every 10% of this bar's 100%, on the edge where its percentages are written
    let ticks = '';
    for (let n = 1; n * b.base / 10 < shaded - 1e-9; n++) {
      const x = f(X(n * b.base / 10));
      ticks += '<line class="rp-t" x1="' + x + '" y1="' + (above ? y : y + H - 6) + '" x2="' + x + '" y2="' + (above ? y + 6 : y + H) + '"/>';
    }
    s += body + ticks + lines + '<rect class="rp-o" x="24" y="' + y + '" width="' + f(X(shaded) - 24) + '" height="' + H + '" rx="2"/>' + labs;
    const ly = above ? y - 8 : y + H + 18, t0 = above ? y - 5 : y + H, t1 = above ? y : y + H + 5, xb = X(b.base), grows = at > b.base + 1e-9;
    s += '<text class="rp-pl" x="24" y="' + ly + '" text-anchor="middle">0%</text>' +
      '<line class="rp-tk" x1="' + f(xb) + '" y1="' + t0 + '" x2="' + f(xb) + '" y2="' + t1 + '"/>' +
      '<text class="rp-pl b" x="' + f(xb + (grows ? -4 : 4)) + '" y="' + ly + '" text-anchor="' + (grows ? 'end' : 'start') + '">100%</text>';
    if (b.note) s += '<text class="rp-pl" x="' + f(xb + (grows ? 4 : -4)) + '" y="' + ly + '" text-anchor="' + (grows ? 'start' : 'end') + '">' + b.note + '</text>';
    if (b.res) s += '<text class="rp-res' + (b.res === '?' ? ' q' : '') + '" x="' + f(X(at) + 7) + '" y="' + (y + H / 2 + (b.res === '?' ? 7 : 5.5)) + '">' + b.res + '</text>';
  });
  if (o.bars.length > 1) {
    const x = f(X(o.bars[1].base));
    s += '<line class="rp-link" x1="' + x + '" y1="' + (ys[0] + H + 1) + '" x2="' + x + '" y2="' + (ys[1] - 1) + '"/>';
    if (o.start != null) { const xs = f(X(o.start)); s += '<line class="rp-start" x1="' + xs + '" y1="' + (ys[0] + H + 2) + '" x2="' + xs + '" y2="' + (ys[1] + H + 6) + '"/>'; }
  }
  return { g: s, height: o.bars.length > 1 ? 124 : 58 };
}
const twoPic = o => { const b = twoG(o); return '<svg class="rp-pic" viewBox="0 0 480 ' + b.height + '" role="img" aria-label="' + o.say + '">' + b.g + '</svg>'; };
const picBox = svg => '<div class="rp-picbox">' + svg + '</div>';

// One bar of the picture. lab: [first piece, second piece] labels ('' for none, '?' for the amount to find).
const D = a => '$' + a;
const rise = (base, pct, lab, res, note) => ({
  base, note: note || '+' + pct + '%', res,
  pieces: [{ amt: base, lab: lab[0] }, { amt: base * pct / 100, lab: lab[1] }]
});
const fall = (base, pct, lab, note) => ({
  base, note: note || '−' + pct + '%',
  pieces: [{ amt: base * (100 - pct) / 100, lab: lab[0], q: lab[0] === '?' }, { amt: base * pct / 100, lab: lab[1], off: true }]
});

// The year-by-year chain: one box for each year, with the multiplier on each arrow.
// o: { labels: the name over each box, vals: the text in each box (null = empty, '?' = the number to find),
//      mult: the multiplier on each arrow (null = a plain arrow),
//      ch: a row under the boxes: [its name, then the change that produced each later box ('?' = to find)], say }
function chainPic(o) {
  const n = o.labels.length, cw = n > 3 ? 84 : 100, gap = n > 3 ? 44 : 60, x0 = (480 - n * cw - (n - 1) * gap) / 2, y = 22, H = 34;
  let s = '';
  o.labels.forEach((lab, i) => {
    const x = x0 + i * (cw + gap), v = o.vals[i], cx = x + cw / 2;
    s += '<text class="rp-pl" x="' + cx + '" y="' + (y - 7) + '" text-anchor="middle">' + lab + '</text>' +
      '<rect class="rp-cell' + (v == null ? ' blank' : v === '?' ? ' ask' : '') + '" x="' + x + '" y="' + y + '" width="' + cw + '" height="' + H + '" rx="5"/>';
    if (v != null) s += '<text class="rp-val' + (v === '?' ? ' q' : '') + '" x="' + cx + '" y="' + (y + H / 2 + (v === '?' ? 7 : 5.5)) + '" text-anchor="middle">' + v + '</text>';
    if (i) {
      const a = x - gap + 5, b = x - 5, my = y + H / 2 + (o.mult ? 6 : 0);
      s += '<path class="rp-arr" d="M' + a + ' ' + my + 'H' + (b - 5) + '"/><path class="rp-arrh" d="M' + b + ' ' + my + 'l-8 -4.5v9z"/>';
      if (o.mult) s += '<text class="rp-mu" x="' + (x - gap / 2 - 1) + '" y="' + (my - 7) + '" text-anchor="middle">' + o.mult + '</text>';
    }
    if (o.ch) s += '<text class="' + (i ? 'rp-ch' + (o.ch[i] === '?' ? ' q' : '') : 'rp-pl') + '" x="' + cx + '" y="' + (y + H + 20) + '" text-anchor="middle">' + o.ch[i] + '</text>';
  });
  return '<svg class="rp-pic" viewBox="0 0 480 ' + (o.ch ? 84 : 62) + '" role="img" aria-label="' + o.say + '">' + s + '</svg>';
}

// A picture on a card: set() replaces what it shows.
function makePic(host, svg) {
  const box = h('<div class="rp-picbox"></div>');
  box.innerHTML = svg;
  host.append(box);
  return {
    set(x) { box.innerHTML = x; },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="rp-wy"><div class="rp-wy-pic" style="width:' + width + 'rem">' + picBox(pic) + '</div><div class="rp-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
//      input(ctl, ctx): the answer component, ans: the right value, own: { wrong value: its feedback }, last: feedback for any other
//      wrong value, win, done: the picture once the answer is right, recap: part 1's line above part 2 }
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
const decimal = label => (ctl, ctx) => makeDecimal(ctl, label, ctx);

// A card with the picture above one choice from three. o: { pic, items, right, fb: feedback for each wrong choice, win }
function pickOne(o) {
  return function (stage, ctl, ctx) {
    makePic(stage, o.pic);
    const ch = makeChoices(ctl, o.items, ctx);
    ch.wrap.classList.add('rp-three');
    return {
      check() { const s = ch.sel(); if (s === o.right) return true; ch.mark(s, 'bad'); return o.fb[s]; },
      win: o.win,
      won() { ch.mark(o.right, 'good'); ch.lock(); },
      solve() { ch.set(o.right); }
    };
  };
}

/* ---------- the pictures ---------- */
// The concert ticket: $100, up 10%, up 10% again.
const T_SAY = 'Two bars drawn to one scale of dollars for the concert ticket. ';
const T1 = rise(100, 10, [D(100), D(10)], D(110));
const TICKET_ASK = twoPic({ max: 150, say: 'A bar for the $100 concert ticket with a 10 per cent rise added at its end.', bars: [rise(100, 10, [D(100), ''], '?')] });
const TICKET_110 = twoPic({ max: 150, say: 'A bar for the $100 concert ticket with a $10 rise added, making $110.', bars: [T1] });
const TICKET_2ASK = twoPic({ max: 150, say: T_SAY + 'The first is $100 with $10 added, making $110. The second starts with $110 as its 100 per cent and has 10 per cent more added at its end.', bars: [T1, rise(110, 10, [D(110), ''], '?')] });
const TICKET_DONE = twoPic({ max: 150, say: T_SAY + 'The first is $100 with $10 added, making $110. The second is $110 with $11 added, making $121.', bars: [T1, rise(110, 10, [D(110), D(11)], D(121))] });
const TICKET_X = twoPic({ max: 150, say: T_SAY + 'The first is $100 times 1.1, making $110. The second is $110 times 1.1, making $121.',
  bars: [rise(100, 10, [D(100), D(10)], D(110), '+10%: × 1.1'), rise(110, 10, [D(110), D(11)], D(121), '+10%: × 1.1')] });

// $200, up 50%, up 50% again.
const F_SAY = 'Two bars drawn to one scale of dollars. ';
const FIFTY_ASK = twoPic({ max: 480, say: F_SAY + 'The first is $200 with 50 per cent more added. The second takes that new amount as its 100 per cent and adds 50 per cent more.',
  bars: [rise(200, 50, [D(200), ''], ''), rise(300, 50, ['', ''], '?')] });
const FIFTY_DONE = twoPic({ max: 480, say: F_SAY + 'The first is $200 with $100 added, making $300. The second is $300 with $150 added, making $450.',
  bars: [rise(200, 50, [D(200), D(100)], D(300)), rise(300, 50, [D(300), D(150)], D(450))] });

// The jacket: $100, up 20%, then 20% off.
const J_SAY = 'Two bars drawn to one scale of dollars for the jacket. ';
const J1 = rise(100, 20, [D(100), D(20)], D(120));
const JACKET_ASK = twoPic({ max: 150, say: 'A bar for the $100 jacket with a 20 per cent rise added at its end.', bars: [rise(100, 20, [D(100), ''], '?')] });
const JACKET_120 = twoPic({ max: 150, say: 'A bar for the $100 jacket with a $20 rise added, making $120.', bars: [J1] });
const JACKET_2ASK = twoPic({ max: 150, say: J_SAY + 'The first is $100 with $20 added, making $120. The second starts with $120 as its 100 per cent and has 20 per cent taken off its end.', bars: [J1, fall(120, 20, ['?', '20% off'])] });
const JACKET_DONE = twoPic({ max: 150, start: 100, say: J_SAY + 'The first is $100 with $20 added, making $120. The second is $120 with $24 taken off, leaving $96, which stops short of the $100 mark.', bars: [J1, fall(120, 20, [D(96), '$24 off'])] });
const JACKET_X = twoPic({ max: 150, start: 100, say: J_SAY + 'The first is $100 times 1.2, making $120. The second is $120 times 0.8, leaving $96.',
  bars: [rise(100, 20, [D(100), D(20)], D(120), '+20%: × 1.2'), fall(120, 20, [D(96), '$24 off'], '−20%: × 0.8')] });

const JACKET_X_ASK = twoPic({ max: 150, say: J_SAY + 'The first is $100 times 1.2, making $120. The second starts with $120 as its 100 per cent and is multiplied by 0.8.',
  bars: [rise(100, 20, [D(100), D(20)], D(120), '+20%: × 1.2'), fall(120, 20, ['', '20% off'], '−20%: × 0.8')] });

// $80, down 50%, then up 50%.
const H_SAY = 'Two bars drawn to one scale of dollars. ';
const HALF_ASK = twoPic({ max: 100, say: H_SAY + 'The first is $80 with 50 per cent taken off. The second takes what is left as its 100 per cent and adds 50 per cent more.',
  bars: [fall(80, 50, ['', '50% off']), rise(40, 50, ['', ''], '?')] });
const HALF_DONE = twoPic({ max: 100, start: 80, say: H_SAY + 'The first is $80 with $40 taken off, leaving $40. The second is $40 with $20 added, making $60, which stops short of the $80 mark.',
  bars: [fall(80, 50, [D(40), '$40 off']), rise(40, 50, [D(40), D(20)], D(60))] });

// Card 17: $100, up 10%, then down 10%.
const NINETY_NINE = twoPic({ max: 150, start: 100, say: 'Two bars drawn to one scale of dollars. The first is $100 with $10 added, making $110. The second is $110 with $11 taken off, leaving $99, which stops just short of the $100 mark.',
  bars: [T1, fall(110, 10, [D(99), D(11)])] });

// The town: 10,000 people, growing 10% a year.
const YEARS = ['Start', 'Year 1', 'Year 2', 'Year 3'];
const town = (vals, ch, say) => chainPic({ labels: YEARS.slice(0, vals.length), vals, mult: '× 1.1', ch, say: 'The town year by year, multiplied by 1.1 each year. ' + say });
const TOWN2_ASK = town(['10,000', null, '?'], null, 'It starts at 10,000 people. The number after 2 years is to find.');
const TOWN2 = town(['10,000', '11,000', '12,100'], null, 'It goes from 10,000 people to 11,000 and then 12,100.');
const TOWN3_ASK = town(['10,000', '11,000', '12,100', '?'], null, 'It goes from 10,000 people to 11,000 and then 12,100. The number after 3 years is to find.');
const TOWN3 = town(['10,000', '11,000', '12,100', '13,310'], null, 'It goes from 10,000 people to 11,000, then 12,100, then 13,310.');
const TOWN_ADD_ASK = town(['10,000', '11,000', '12,100', '13,310'], ['Added:', '+1000', '+1100', '?'], 'It goes from 10,000 people to 11,000, then 12,100, then 13,310. Year 1 added 1000 people and year 2 added 1100. The number added in year 3 is to find.');
const TOWN_ADD = town(['10,000', '11,000', '12,100', '13,310'], ['Added:', '+1000', '+1100', '+1210'], 'It goes from 10,000 people to 11,000, then 12,100, then 13,310. Year 1 added 1000 people, year 2 added 1100 and year 3 added 1210.');

const CAR_ASK = chainPic({ labels: YEARS.slice(0, 3), vals: ['$20,000', null, '?'], mult: null, say: 'The car year by year. It starts at $20,000. Its value after 2 years is to find.' });
const CAR = chainPic({ labels: YEARS.slice(0, 3), vals: ['$20,000', '$18,000', '$16,200'], mult: '× 0.9', ch: ['Change:', '−$2,000', '−$1,800'], say: 'The car year by year, multiplied by 0.9 each year: $20,000, then $18,000, then $16,200. It loses $2,000 in year 1 and $1,800 in year 2.' });
const FISH = chainPic({ labels: YEARS.slice(0, 3), vals: ['4000', '3000', '2250'], mult: '× 0.75', ch: ['Change:', '−1000', '−750'], say: 'The fish year by year, multiplied by 0.75 each year: 4000, then 3000, then 2250. The lake loses 1000 fish in year 1 and 750 in year 2.' });
const HOUSE = chainPic({ labels: YEARS.slice(0, 3), vals: ['$600,000', '$630,000', '$661,500'], mult: '× 1.05', ch: ['Added:', '+$30,000', '+$31,500'], say: 'The house price year by year, multiplied by 1.05 each year: $600,000, then $630,000, then $661,500. Year 1 adds $30,000 and year 2 adds $31,500.' });
const WASTE = chainPic({ labels: YEARS, vals: ['500 t', '400 t', '320 t', '256 t'], mult: '× 0.8', ch: ['Change:', '−100 t', '−80 t', '−64 t'], say: 'The waste year by year, multiplied by 0.8 each year: 500 tonnes, then 400, then 320, then 256. The fall is 100 tonnes in year 1, 80 in year 2 and 64 in year 3.' });

/* ---------- cards ---------- */
const cards = [

/* 1 */ {
  prompt: 'A concert ticket costs $100. The price goes up by 10%. What is the new price?',
  sub: 'Prices, rents and populations often change by a percentage more than once.',
  why: () => whyBox(TICKET_110, 26, [
    '10% of $100 is $10, so the price goes up by $10.',
    mx('$100 + $10 = $110') + '. In one step: ' + mx('$100 × 1.1 = $110') + '.'
  ]),
  then: {
    prompt: 'Later, the price goes up by 10% again. What is the price now?',
    sub: 'The second bar starts from the new price.',
    why: () => whyBox(TICKET_DONE, 26, [
      'The second rise is 10% of the new price, $110. That is $11, not $10.',
      mx('$110 + $11 = $121') + '. In one step: ' + mx('$110 × 1.1 = $121') + '.'
    ]),
    build: Q({
      pic: TICKET_2ASK, input: money('Price now:'), ans: 12100,
      own: {
        12000: '$120 adds another $10, which is 10% of the first price, $100. On the second bar, 100% is $110. What is 10% of $110?',
        1100: '$11 is the second rise alone. The price now is the $110 and that rise together.',
        11000: '$110 is the price before the second rise.',
        9900: 'You took 10% off. The price goes up again, so it is more than $110.',
        2100: '$21 is the two rises together. The question asks for the price of the ticket after them.',
        1000: '$10 was the first rise. The second rise is 10% of $110, and the question asks for the price after it.',
        13000: '$130 adds $20. The second rise is 10% of $110, which is much less than $20.'
      },
      last: 'Find 10% of $110, then add it to the $110.',
      win: () => '$121. The second rise is 10% of $110, which is $11: ' + mx('$110 + $11 = $121') + '.',
      done: TICKET_DONE
    })
  },
  build: Q({
    pic: TICKET_ASK, input: money('New price:'), ans: 11000,
    own: {
      1000: '$10 is the rise alone. The new price is the $100 and the rise together.',
      12000: '$120 adds $20, which is 20% of $100. This rise is 10%.',
      12100: 'That is more than one rise of 10% gives. Find 10% of $100 and add it once.',
      10000: '$100 is the price before the rise.',
      9000: 'You took 10% off. The price goes up, so it is more than $100.',
      10100: '$101 adds $1, which is 1% of $100. The rise is 10%.',
      10010: '$100.10 adds 10 cents. 10% of $100 is one tenth of it.'
    },
    last: 'Find 10% of $100, then add it to the $100.',
    win: () => '$110. 10% of $100 is $10, and ' + mx('$100 + $10 = $110') + '.',
    done: TICKET_110,
    recap: () => 'After the first rise of 10%, the $100 ticket costs $110.'
  })
},

/* 2 */ {
  prompt: 'Two rises of 10% took the ticket from $100 to $121, not to $120. Why?',
  why: () => whyBox(TICKET_DONE, 26, [
    '10% of $100 is $10. 10% of $110 is $11.',
    'The percentage is the same both times, but the second one is a percentage of a bigger amount, so it is more dollars.'
  ]),
  build: pickOne({
    pic: TICKET_DONE, right: 1,
    items: ['There was a rounding error.', 'The second 10% is 10% of $110, not of $100.', 'The second rise was 11%.'],
    fb: [
      'Nothing was rounded: both rises are exact numbers of dollars. Look at the amount that each bar calls 100%.',
      null,
      'Each rise was 10% of the price it started from. Look at the amount that each bar calls 100%.'
    ],
    win: () => 'The first rise is 10% of $100, which is $10. The second is 10% of $110, which is $11.'
  })
},

/* 3 */ {
  prompt: '$200 is increased by 50%, then by 50% again. What is the final amount?',
  why: () => whyBox(FIFTY_DONE, 26, [
    'The first rise is 50% of $200, which is $100. The second is 50% of $300, which is $150.',
    mx('$200 × 1.5 = $300') + ', then ' + mx('$300 × 1.5 = $450') + '. Adding the percentages to make 100% would give only $400.'
  ]),
  build: Q({
    pic: FIFTY_ASK, input: money('Final amount:'), ans: 45000,
    own: {
      40000: '$400 adds 50% of $200 twice. The second 50% is 50% of the amount after the first rise, and that amount is more than $200.',
      30000: '$300 is the amount after the first rise. Increase that amount by 50% as well.',
      15000: '$150 is the second rise alone. Add it to the amount it is 50% of.',
      10000: '$100 is the first rise alone. Add it to the $200, then increase the new amount by 50%.',
      25000: '$250 adds $50. 50% does not mean $50: it means half of the amount.',
      30050: '50% does not mean 50 cents. It means half of the amount.',
      60000: '$600 is three times $200. Each rise adds half of the amount it starts from.'
    },
    last: 'Find the amount after the first rise. Then increase that amount by 50%.',
    win: () => '$450. ' + mx('$200 × 1.5 = $300') + ', then ' + mx('$300 × 1.5 = $450') + '.',
    done: FIFTY_DONE
  })
},

/* 4 */ {
  bridge: true,
  prompt: 'Each change is a percentage of the <b>new</b> amount.',
  sub: 'So multiply by the <b>multiplier</b> each time: ' + mx('$100 × 1.1 × 1.1 = $121') + '.',
  show(stage) { stage.append(h(picBox(TICKET_X))); }
},

/* 5 */ {
  prompt: 'A jacket costs $100. Its price goes up by 20%. What is the new price?',
  why: () => whyBox(JACKET_120, 26, [
    '20% of $100 is $20, so the price goes up by $20.',
    mx('$100 + $20 = $120') + '. In one step: ' + mx('$100 × 1.2 = $120') + '.'
  ]),
  then: {
    prompt: 'In a sale, the $120 jacket is discounted by 20%. What is the sale price?',
    sub: 'The second bar starts from $120.',
    why: () => whyBox(JACKET_DONE, 26, [
      'The rise was 20% of $100, which is $20. The discount is 20% of $120, which is $24.',
      mx('$120 − $24 = $96') + ', or ' + mx('$120 × 0.8 = $96') + '. That is $4 below the first price.'
    ]),
    build: Q({
      pic: JACKET_2ASK, input: money('Sale price:'), ans: 9600,
      own: {
        10000: '$100 takes off $20, the number of dollars that was added. But this 20% is taken from $120, not from $100. What is 20% of $120?',
        2400: '$24 is the discount alone. The sale price is what is left of the $120.',
        12000: '$120 is the price before the discount.',
        14400: 'You added 20%. A discount comes off, so the sale price is less than $120.',
        8000: '$80 is 20% off $100. The discount is taken from the $120 price.',
        2000: '$20 is 20% of $100. The discount is 20% of $120, and the question asks for what is left to pay.'
      },
      last: 'Find 20% of $120, then take it away from the $120.',
      win: () => '$96. The discount is 20% of $120, which is $24: ' + mx('$120 − $24 = $96') + '.',
      done: JACKET_DONE
    })
  },
  build: Q({
    pic: JACKET_ASK, input: money('New price:'), ans: 12000,
    own: {
      2000: '$20 is the rise alone. The new price is the $100 and the rise together.',
      8000: 'You took 20% off. The price goes up, so it is more than $100.',
      10000: '$100 is the price before the rise.',
      11000: '$110 adds $10, which is 10% of $100. This rise is 20%.',
      14000: '$140 adds $40, which is 40% of $100. This rise is 20%.',
      10020: '$100.20 adds 20 cents. 20% of $100 is one fifth of it.',
      10200: '$102 adds $2, which is 2% of $100. The rise is 20%.'
    },
    last: 'Find 20% of $100, then add it to the $100.',
    win: () => '$120. 20% of $100 is $20, and ' + mx('$100 + $20 = $120') + '.',
    done: JACKET_120,
    recap: () => 'After a rise of 20%, the $100 jacket costs $120.'
  })
},

/* 6 */ {
  prompt: 'The jacket went up 20% and then down 20%, and ended at $96. Why is it not back at $100?',
  why: () => whyBox(JACKET_DONE, 26, [
    '20% of $100 is $20, so the price went up by $20. 20% of $120 is $24, so it came down by $24.',
    'The fall is taken from a bigger amount, so it is more dollars: $4 more. The dotted line marks $100.'
  ]),
  build: pickOne({
    pic: JACKET_DONE, right: 2,
    items: ['The shop kept $4 as a fee.', 'A discount is always bigger than a rise.', '20% of $120 is more than 20% of $100.'],
    fb: [
      'No fee was charged. The $4 comes from the two percentages themselves. Compare the dollars added with the dollars taken off.',
      'Not always. A 20% discount on a small price is fewer dollars than a 20% rise on a large one. Look at the amount each 20% is taken from here.',
      null
    ],
    win: () => 'The rise was 20% of $100, which is $20. The discount was 20% of $120, which is $24.'
  })
},

/* 7 */ {
  prompt: '$80 goes down by 50%, then up by 50%. What is the final amount?',
  why: () => whyBox(HALF_DONE, 26, [
    'The fall is 50% of $80, which is $40. The rise is 50% of the $40 that is left, which is only $20.',
    mx('$80 × 0.5 = $40') + ', then ' + mx('$40 × 1.5 = $60') + '. Down then up by the same percentage also ends below the start.'
  ]),
  build: Q({
    pic: HALF_ASK, input: money('Final amount:'), ans: 6000,
    own: {
      8000: '$80 would be back at the start. The fall is 50% of $80, but the rise is 50% of a smaller amount. What is left after the fall?',
      4000: '$40 is the amount after the fall. Increase that amount by 50%.',
      2000: '$20 is the rise alone. Add it to the amount it is 50% of.',
      12000: '$120 is $80 increased by 50%. The fall comes first, and the rise is 50% of what is left.',
      0: 'The two changes do not cancel to nothing. Take 50% off the $80 first, then increase what is left.',
      9000: '$90 adds $50 to what was left. 50% does not mean $50: it means half of the amount.'
    },
    last: 'Find the amount after the fall. Then increase that amount by 50%.',
    win: () => '$60. ' + mx('$80 × 0.5 = $40') + ', then ' + mx('$40 × 1.5 = $60') + '.',
    done: HALF_DONE
  })
},

/* 8 */ {
  prompt: 'What single multiplier does the same as an increase of 20% followed by a decrease of 20%?',
  why: () => whyBox(JACKET_X, 26, [
    mx('$100 × 1.2 × 0.8 = $100 × 0.96 = $96') + '.',
    'The order does not matter: ' + mx('1.2 × 0.8 = 0.8 × 1.2 = 0.96') + '. Down 20% and then up 20% also ends 4% below the start.'
  ]),
  build: Q({
    pic: JACKET_X_ASK, input: decimal('Multiplier:'), ans: 0.96,
    own: {
      1: 'A multiplier of 1 leaves an amount unchanged, but the jacket ended below $100. The two changes are not added and subtracted: each one multiplies.',
      0.4: '0.4 is ' + mx('1.2 − 0.8') + '. Each change multiplies the amount, so put the two multipliers together by multiplying.',
      2: '2 is ' + mx('1.2 + 0.8') + '. Each change multiplies the amount, so put the two multipliers together by multiplying.',
      0: 'Multiplying by 0 would leave nothing. Adding and subtracting the percentages does not work here: each change multiplies the amount.',
      96: 'A multiplier of 96 would make the amount 96 times as big. Per cent means out of 100.',
      1.2: '1.2 is the rise alone. The decrease multiplies the result again.',
      0.8: '0.8 is the decrease alone. The rise came first, and its multiplier counts too.',
      1.44: '1.44 is ' + mx('1.2 × 1.2') + ', two rises. The second change is a decrease.',
      0.64: '0.64 is ' + mx('0.8 × 0.8') + ', two decreases. The first change is a rise.',
      1.5: '1.5 is ' + mx('1.2 ÷ 0.8') + '. A decrease of 20% multiplies by 0.8.',
      9.6: 'Check the decimal point. The jacket ended a little below where it began, so the multiplier is a little below 1.',
      0.2: '0.2 is 20% as a decimal. A rise of 20% multiplies by 1.2 and a fall of 20% multiplies by 0.8.'
    },
    last: 'The amount is multiplied by 1.2 and then by 0.8. Multiply those two multipliers together.',
    win: () => '0.96. ' + mx('1.2 × 0.8 = 0.96') + ', so the price ends at 96% of where it began.',
    done: JACKET_X
  })
},

/* 9 */ {
  bridge: true,
  prompt: 'A rise and then an equal fall does <b>not</b> return to the start.',
  sub: 'The two percentages are of <b>different amounts</b>: 20% of $100 is $20, but 20% of $120 is $24.',
  show(stage) { stage.append(h(picBox(JACKET_DONE))); }
},

/* 10 */ {
  prompt: 'A town of 10,000 people grows by 10% each year. How many people live there after 2 years?',
  why: () => whyBox(TOWN2, 26, [
    'Year 1 adds 10% of 10,000, which is 1000. Year 2 adds 10% of 11,000, which is 1100.',
    mx('10,000 × 1.1 = 11,000') + ', then ' + mx('11,000 × 1.1 = 12,100') + '.'
  ]),
  build: Q({
    pic: TOWN2_ASK, input: whole('After 2 years:', 'people'), ans: 12100,
    own: {
      12000: '12,000 adds 1000 people each year. In year 2 the town is bigger, so 10% of it is more than 1000 people. How many people are there after 1 year?',
      11000: '11,000 is the town after 1 year. It grows by 10% again in year 2.',
      1100: '1100 is the number added in year 2. The question asks how many people live there then.',
      2100: '2100 is the number added over the two years. The question asks how many people live there then.',
      1000: '1000 is the number added in year 1. The question asks how many people live there after 2 years.',
      13310: 'That is one year too many. The question asks about 2 years.',
      10000: '10,000 is the town at the start.',
      10200: '10,200 adds 100 people a year, which is 1%. The town grows by 10% each year.'
    },
    last: 'Find the number of people after 1 year. Then increase that number by 10%.',
    win: () => '12,100 people. ' + mx('10,000 × 1.1 = 11,000') + ', then ' + mx('11,000 × 1.1 = 12,100') + '.',
    done: TOWN2
  })
},

/* 11 */ {
  prompt: 'After 3 years the town has been multiplied by 1.1 three times. Write that as a power of 1.1.',
  sub: 'Type the index in the small box.',
  why: () => whyBox(TOWN3_ASK, 26, [
    mx('1.1 × 1.1 × 1.1') + ' has three factors of 1.1, so it is ' + mx('1.1<sup>3</sup>') + '.',
    'Each year is one more multiplication by 1.1.'
  ]),
  then: {
    prompt: 'How many people live in the town after 3 years?',
    why: () => whyBox(TOWN3, 26, [
      mx('12,100 × 1.1 = 13,310') + '. From the start: ' + mx('10,000 × 1.1 × 1.1 × 1.1 = 13,310') + '.',
      'Adding 10% three times to make 30% would give only 13,000.'
    ]),
    build: Q({
      input: whole('After 3 years:', 'people'), ans: 13310,
      own: {
        13000: '13,000 adds 1000 people each year. Each year’s 10% is 10% of the town at the start of that year. What is 10% of 12,100?',
        12100: '12,100 is the town after 2 years. It grows by 10% once more.',
        1210: '1210 is the number added in year 3. The question asks how many people live there then.',
        33000: '33,000 multiplies by 3.3, which is ' + mx('1.1 × 3') + '. The power means ' + mx('1.1 × 1.1 × 1.1') + '.',
        13200: '13,200 adds year 2’s 1100 again. Year 3 adds 10% of 12,100.',
        14641: 'That is one year too many. The question asks about 3 years.',
        3310: '3310 is the number added over the three years. The question asks how many people live there then.',
        13100: '13,100 adds 1000 to the 12,100. Year 3 adds 10% of 12,100.'
      },
      last: 'The town had 12,100 people after 2 years. Increase that number by 10%.',
      win: () => '13,310 people. ' + mx('12,100 × 1.1 = 13,310') + ', which is ' + mx('10,000 × 1.1 × 1.1 × 1.1') + '.',
      done: TOWN3
    })
  },
  build: Q({
    pic: TOWN3_ASK, input: (ctl, ctx) => makeIndex(ctl, '1.1 × 1.1 × 1.1 = 1.1', ctx), ans: 3,
    own: {
      2: 'The index counts how many 1.1s are multiplied together. Count them again: there is one for each year.',
      4: 'The index counts how many 1.1s are multiplied together. Count them again: there is one for each year.',
      1: 'An index of 1 means a single 1.1. Count how many 1.1s are multiplied together.',
      0: 'The index counts how many 1.1s are multiplied together, and there is at least one.',
      10: 'The 10% is already inside the 1.1. The index counts how many 1.1s are multiplied together.',
      30: 'The index is not a percentage. It counts how many 1.1s are multiplied together.',
      11: 'The index is a counting number: how many 1.1s are multiplied together?'
    },
    last: 'The index counts how many 1.1s are multiplied together.',
    win: () => '3. Three years of 10% growth multiply the town by ' + mx('1.1 × 1.1 × 1.1 = 1.1<sup>3</sup>') + '.',
    recap: () => 'Three years of 10% growth multiply the town by ' + mx('1.1 × 1.1 × 1.1 = 1.1<sup>3</sup>') + '.'
  })
},

/* 12 */ {
  prompt: 'The boxes show the town at the end of each year. How many people were added in year 3?',
  why: () => whyBox(TOWN_ADD, 26, [
    mx('13,310 − 12,100 = 1210') + ', which is 10% of 12,100.',
    'Each year adds 10% of the town at the start of that year. The town keeps growing, so the same 10% is more people each time: 1000, then 1100, then 1210.'
  ]),
  build: Q({
    pic: TOWN_ADD_ASK, input: whole('Added in year 3:', 'people'), ans: 1210,
    own: {
      1000: '1000 people were added in year 1, when the town had 10,000 people. In year 3 the 10% is taken from a bigger town.',
      1100: '1100 people were added in year 2. Year 3 starts from a bigger town than year 2 did.',
      13310: '13,310 is the whole town after year 3. The question asks how many of those people were added during year 3.',
      3310: '3310 is the number added over all three years. The question asks about year 3 alone.',
      1331: '1331 is 10% of 13,310, the town at the end of year 3. Year 3’s growth is 10% of the town at its start.',
      12100: '12,100 is the town at the start of year 3. How many more people are there at the end of it?',
      121: '121 is 1% of the town at the start of year 3. The town grows by 10%.'
    },
    last: 'Year 3 takes the town from 12,100 people to 13,310. How many more is that?',
    win: () => '1210 people, which is 10% of 12,100. The same percentage of a bigger town is more people.',
    done: TOWN_ADD
  })
},

/* 13 */ {
  prompt: 'A $20,000 car loses 10% of its value each year. What is it worth after 2 years?',
  why: () => whyBox(CAR, 26, [
    'Losing 10% leaves 90%, so each year multiplies by 0.9: ' + mx('$20,000 × 0.9 = $18,000') + ', then ' + mx('$18,000 × 0.9 = $16,200') + '.',
    'Year 1 takes off $2,000. Year 2 takes off only $1,800, because it is 10% of a smaller value.'
  ]),
  build: Q({
    pic: CAR_ASK, input: money('After 2 years:'), ans: 1620000,
    own: {
      1600000: '$16,000 takes off $2,000 each year. In year 2 the car is worth less, so 10% of its value is less than $2,000. What is it worth after 1 year?',
      1800000: '$18,000 is the value after 1 year. It loses 10% of that in year 2.',
      180000: '$1,800 is the loss in year 2 alone. Take it from the value at the start of year 2.',
      380000: '$3,800 is the loss over the two years. The question asks what the car is worth then.',
      200000: '$2,000 is the loss in year 1 alone. The question asks what the car is worth after 2 years.',
      2420000: 'You increased the value. The car loses 10% each year, so it is worth less than $20,000.',
      2000000: '$20,000 is the value at the start.',
      400000: '$4,000 is 20% of the starting value. The question asks what the car is worth, and year 2’s loss is 10% of a smaller value.'
    },
    last: 'Losing 10% leaves 90%. Find 90% of $20,000, then 90% of that result.',
    win: () => '$16,200. ' + mx('$20,000 × 0.9 = $18,000') + ', then ' + mx('$18,000 × 0.9 = $16,200') + '.',
    done: CAR
  })
},

/* 14 */ {
  prompt: 'A lake has 4000 fish. The number falls by 25% each year. How many fish are there after 2 years?',
  why: () => whyBox(FISH, 26, [
    'A fall of 25% leaves 75%: ' + mx('4000 × 0.75 = 3000') + ', then ' + mx('3000 × 0.75 = 2250') + '.',
    'Year 1 removes 1000 fish. Year 2 removes 750, because it is 25% of a smaller number.'
  ]),
  build: Q({
    input: whole('After 2 years:', 'fish'), ans: 2250,
    own: {
      2000: '2000 takes off 1000 fish each year. In year 2 there are fewer fish, so 25% of them is fewer than 1000. How many fish are there after 1 year?',
      3000: '3000 is the number after 1 year. It falls by 25% again in year 2.',
      750: '750 is the fall in year 2 alone. Take it from the number at the start of year 2.',
      1750: '1750 is the number lost over the two years. The question asks how many fish are left.',
      1000: '1000 is the fall in year 1 alone. The question asks how many fish are left after 2 years.',
      6250: 'You increased the number. It falls by 25% each year, so it is less than 4000.',
      250: '250 is 25% of 25% of the fish. Each year leaves 75% of the fish, and the question asks how many are left.',
      3950: '25% does not mean 25 fish. It means one quarter of the fish in the lake that year.'
    },
    last: 'A fall of 25% leaves 75%. Find 75% of 4000, then 75% of that result.',
    win: () => '2250 fish. ' + mx('4000 × 0.75 = 3000') + ', then ' + mx('3000 × 0.75 = 2250') + '.'
  })
},

/* 15 */ {
  prompt: 'The average house in a suburb costs $600,000. The price rises by 5% a year for 2 years. What is the price then?',
  why: () => whyBox(HOUSE, 26, [
    'Each year multiplies by 1.05: ' + mx('$600,000 × 1.05 = $630,000') + ', then ' + mx('$630,000 × 1.05 = $661,500') + '.',
    'Year 1 adds $30,000. Year 2 adds $31,500, because it is 5% of a higher price.'
  ]),
  build: Q({
    input: money('After 2 years:'), ans: 66150000,
    own: {
      66000000: '$660,000 adds $30,000 each year. In year 2 the 5% is 5% of the higher price. What is the price after 1 year?',
      63000000: '$630,000 is the price after 1 year. It rises by 5% again in year 2.',
      3150000: '$31,500 is the rise in year 2 alone. Add it to the price at the start of year 2.',
      6150000: '$61,500 is the rise over the two years. The question asks for the price then.',
      3000000: '$30,000 is the rise in year 1 alone. The question asks for the price after 2 years.',
      135000000: 'You multiplied by 1.5 twice, which is an increase of 50% each year. As a decimal 5% is 0.05, so what is the multiplier?',
      54150000: 'You decreased the price. It rises by 5% a year, so it is more than $600,000.',
      72600000: '$726,000 is two rises of 10%. These rises are 5% each.'
    },
    last: 'A rise of 5% multiplies the price by 1.05. Multiply $600,000 by 1.05, then multiply the result by 1.05.',
    win: () => '$661,500. ' + mx('$600,000 × 1.05 = $630,000') + ', then ' + mx('$630,000 × 1.05 = $661,500') + '.'
  })
},

/* 16 */ {
  prompt: 'A town sends 500 tonnes of waste to landfill this year. The amount falls by 20% each year. How many tonnes will it send in 3 years’ time?',
  why: () => whyBox(WASTE, 26, [
    'A fall of 20% leaves 80%: ' + mx('500 × 0.8 = 400') + ', ' + mx('400 × 0.8 = 320') + ' and ' + mx('320 × 0.8 = 256') + '.',
    'The fall shrinks each year: 100, then 80, then 64 tonnes. A decline by a fixed percentage removes less each period.'
  ]),
  build: Q({
    input: whole('In 3 years’ time:', 'tonnes'), ans: 256,
    own: {
      200: '200 takes off 100 tonnes each year. Each year’s 20% is 20% of what is left, so fewer tonnes come off each year.',
      400: '400 tonnes is the amount after 1 year. It falls by 20% twice more.',
      320: '320 tonnes is the amount after 2 years. It falls by 20% once more.',
      64: '64 tonnes is the fall in year 3 alone. Take it from the amount at the start of year 3.',
      244: '244 tonnes is the fall over the three years. The question asks how many tonnes are still sent.',
      864: 'You increased the amount. It falls by 20% each year, so it is less than 500 tonnes.',
      100: '100 tonnes is the fall in year 1 alone. The question asks how many tonnes are sent after three falls.',
      440: '20% does not mean 20 tonnes. It means one fifth of the amount sent that year.'
    },
    last: 'A fall of 20% leaves 80%, so each year multiplies by 0.8. Do that three times.',
    win: () => '256 tonnes. ' + mx('500 × 0.8 × 0.8 × 0.8 = 256') + '.'
  })
},

/* 17 */ {
  prompt: 'A price rises by 10% and then falls by 10%. How does it compare with the start?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(NINETY_NINE, 26, [
    'Try $100. The rise is 10% of $100, which is $10. The fall is 10% of $110, which is $11.',
    mx('$100 × 1.1 × 0.9 = $100 × 0.99 = $99') + ': 1% lower than the start, whatever the price.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“The same. Up 10, down 10.”', agree: false,
        hint: 'Try it with $100. What is the price after the rise, and what is 10% of that price?',
        why: 'The fall is 10% of the higher price, so it takes off more dollars than the rise added.' },
      { who: who[1], say: '“Lower. The 10% fall is taken from a bigger amount.”', agree: true,
        hint: 'After the rise the price is higher. Is 10% of that more or fewer dollars than the first 10%?',
        why: 'Right. From $100: up $10 to $110, then down $11 to $99.' },
      { who: who[2], say: '“1% lower, because ' + mx('1.1 × 0.9 = 0.99') + '.”', agree: true,
        hint: 'Each change multiplies the price. Check Cam’s multiplication, then write 0.99 as a percentage of the start.',
        why: 'Right. 0.99 is 99% of the start, which is 1% lower.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are both right. From $100 the price goes up to $110 and then down to $99, which is 1% lower. Ava added and subtracted the percentages.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Twice in a row'], [4, 'Up, then down'], [9, 'Over many periods']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Each percentage change multiplies the amount it starts from.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('× 1.1') + '<span>Each change multiplies the current amount: $100 × 1.1 × 1.1 = $121.</span></li>' +
    '<li>' + art('$10, $11') + '<span>Percentages of different amounts cannot be added: 10% of $100 is $10, but 10% of $110 is $11.</span></li>' +
    '<li>' + art('0.96') + '<span>Up then down by the same percentage ends below the start: 1.2 × 0.8 = 0.96.</span></li>' +
    '<li>' + art('+1210') + '<span>Growth by a fixed percentage adds more each period. Decline by a fixed percentage removes less each period.</span></li></ul>'));
}
