/* Level Check: Percentage change and tax (Year 8, AC9M8N05) */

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cp-box">' +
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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cp-box"><span class="m">$</span>' +
    '<input id="ans" class="cp-wide" type="text" inputmode="decimal" autocomplete="off" maxlength="12"></span></div>');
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
  return '<div class="cp-tabwrap"><table class="cp-tab"><thead><tr><th scope="col">Taxable income</th><th scope="col">Tax on this income</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<p class="cp-cap">' + TAX.caption + '</p></div>';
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
  s += '<line class="cp-tk" x1="' + x0 + '" y1="' + (y + H) + '" x2="' + x0 + '" y2="' + (y + H + 5) + '"/><text class="cp-cut" x="' + x0 + '" y="' + (y + H + 17) + '" text-anchor="middle">$0</text>';
  ps.forEach((p, i) => {
    const w = raw[i] / sum * W, cx = f(x + w / 2), ask = o.ask === i, rate = p.rate ? p.rate + 'c per $1' : 'tax-free';
    s += '<rect class="' + (ask ? 'cp-ask' : 'cp-on') + '" x="' + f(x) + '" y="' + y + '" width="' + f(w) + '" height="' + H + '"/>' +
      '<text class="cp-rate" x="' + cx + '" y="' + (y - 6) + '" text-anchor="middle">' + rate + '</text>' +
      '<text class="cp-in' + (ask ? ' q' : '') + '" x="' + cx + '" y="' + (y + H / 2 + (ask ? 6.5 : 4.5)) + '" text-anchor="middle">' + (ask ? '?' : D(p.amt)) + '</text>' +
      '<line class="cp-tk" x1="' + f(x + w) + '" y1="' + (y + H) + '" x2="' + f(x + w) + '" y2="' + (y + H + 5) + '"/>' +
      '<text class="cp-cut" x="' + f(x + w) + '" y="' + (y + H + 17) + '" text-anchor="middle">' + D(p.hi) + '</text>';
    if (tax[i]) s += '<text class="cp-tax" x="' + cx + '" y="' + (y + H + 37) + '" text-anchor="middle">tax ' + (tax[i] === '?' ? '<tspan class="q">?</tspan>' : D(p.tax)) + '</text>';
    say += ' ' + (ask ? 'A number of dollars still to find' : D(p.amt)) + (p.rate ? ' at ' + p.rate + ' cents for each dollar' : ' tax-free') +
      (tax[i] === '?' ? ', tax still to find' : tax[i] ? ', tax ' + D(p.tax) : '') + '.';
    x += w;
  });
  return '<svg class="cp-bar" viewBox="0 0 520 ' + (tax.some(t => t) ? 94 : 72) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const all = (income, v) => pieces(income).map(() => v);             // the same tax setting for every piece

// A picture on a card: set() replaces what it shows.
function makePic(host, html) {
  const box = h('<div class="cp-picbox"></div>');
  box.innerHTML = html;
  host.append(box);
  return {
    set(x) { box.innerHTML = x; },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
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
  let s = '<rect class="cp-p-bg" x="30" y="' + y + '" width="420" height="' + H + '"/>', at = 0, on = 0, lines = '';
  (o.pieces || []).forEach(pc => {
    const x0 = X(at), x1 = X(at + pc.pct);
    if (!pc.off) { s += '<rect class="cp-p-on" x="' + x0.toFixed(2) + '" y="' + y + '" width="' + (x1 - x0).toFixed(2) + '" height="' + H + '"/>'; on = at + pc.pct; }
    if (pc.lab && x1 - x0 >= pc.lab.length * 6.6 + 5) s += '<text class="cp-p-in' + (pc.off ? ' off' : '') + (pc.q ? ' q' : '') + '" x="' + ((x0 + x1) / 2).toFixed(2) + '" y="' + (y + H / 2 + (pc.q ? 6 : 4.5)) + '" text-anchor="middle">' + pc.lab + '</text>';
    at += pc.pct;
    if (at < hi && !pc.off) lines += '<line class="cp-p-pb" x1="' + x1.toFixed(2) + '" y1="' + y + '" x2="' + x1.toFixed(2) + '" y2="' + (y + H) + '"/>';
  });
  for (let p = step; p < hi; p += step) s += '<line class="cp-p-t" x1="' + X(p).toFixed(2) + '" y1="' + y + '" x2="' + X(p).toFixed(2) + '" y2="' + (y + H) + '"/>';
  s += lines + '<rect class="cp-p-o" x="30" y="' + y + '" width="420" height="' + H + '" rx="3"/>';
  (o.marks || []).forEach(m => {
    const x = X(m.pct).toFixed(2);
    s += '<line class="cp-p-tk" x1="' + x + '" y1="' + (y + H) + '" x2="' + x + '" y2="' + (y + H + 6) + '"/><text class="cp-p-pl" x="' + x + '" y="' + row + '" text-anchor="middle">' + m.bot + '</text>';
  });
  s += '<text class="cp-p-pl" x="30" y="' + row + '" text-anchor="middle">0%</text><text class="cp-p-pl" x="450" y="' + row + '" text-anchor="middle">' + hi + '%</text>';
  const xo = X(on).toFixed(2), showLab = on > 0 && on < hi && !o.noPct;
  const labY = o.drop ? row + 17 : row, multY = showLab ? labY + 17 : row + 17;
  let bottom = row;
  if (showLab) {
    const t = o.onLab || on + '%';
    if (o.drop) s += '<line class="cp-p-tk" x1="' + xo + '" y1="' + (y + H) + '" x2="' + xo + '" y2="' + (labY - 13) + '"/>';
    s += '<text class="cp-p-pl ' + (t.includes('?') ? 'q' : 'b') + '" x="' + xo + '" y="' + labY + '" text-anchor="middle">' + t + '</text>';
    bottom = labY;
  }
  if (o.mult) {
    if (!showLab) s += '<line class="cp-p-tk" x1="' + xo + '" y1="' + (y + H) + '" x2="' + xo + '" y2="' + (multY - 14) + '"/>';
    s += '<text class="cp-p-mu" x="' + xo + '" y="' + multY + '" text-anchor="middle">' + o.mult + '</text>';
    bottom = multY;
  }
  if (o.ends !== false) s += '<text class="cp-p-al" x="452" y="' + (y - 10) + '" text-anchor="end">' + o.fmt(o.total * hi / 100) + '</text>';
  if (o.top && on > 0) {
    const a = X(o.from || 0), b = X(on), cx = Math.max((a + b) / 2, 30 + String(o.top).length * 4);
    s += '<path class="cp-p-br" d="M' + (a + 1).toFixed(2) + ' ' + (y - 3) + 'v-4H' + (b - 1).toFixed(2) + 'v4"/>' +
      '<text class="cp-p-al' + (o.top === '?' ? ' q' : '') + '" x="' + cx.toFixed(2) + '" y="' + (y - 12) + '" text-anchor="middle">' + o.top + '</text>';
  }
  return { g: s, height: bottom + 7 };
}
const barSay = o => 'A percentage bar for ' + o.say + ', marked from 0 per cent to ' + (o.hi == null ? 100 : o.hi) + ' per cent' + (o.mult ? ', with the multiplier ' + o.mult.replace('× ', '') : '');
const barSvg = o => { const b = barG(o); return '<svg class="cp-p-bar" viewBox="0 0 480 ' + b.height + '" role="img" aria-label="' + barSay(o) + '">' + b.g + '</svg>'; };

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
      body += '<rect class="' + (pc.off ? 'cp-r-off' : 'cp-r-on') + '" x="' + f(x0) + '" y="' + y + '" width="' + f(w) + '" height="' + H + '"/>';
      // a label in a piece that the dotted starting line crosses sits to the right of that line
      const xs = o.start != null && k === 1 ? X(o.start) : -1, xl = xs > x0 && xs < x1 ? xs : x0;
      if (pc.lab && x1 - xl >= pc.lab.length * 6.6 + 5) labs += '<text class="cp-r-in' + (pc.off ? ' off' : '') + (pc.q ? ' q' : '') + '" x="' + f((xl + x1) / 2) + '" y="' + (y + H / 2 + (pc.q ? 6 : 4.5)) + '" text-anchor="middle">' + pc.lab + '</text>';
      at += pc.amt;
      if (i < b.pieces.length - 1 && !pc.off && !b.pieces[i + 1].off) lines += '<line class="cp-r-pb" x1="' + f(x1) + '" y1="' + y + '" x2="' + f(x1) + '" y2="' + (y + H) + '"/>';
    });
    const shaded = b.pieces.filter(pc => !pc.off).reduce((t, pc) => t + pc.amt, 0);
    // a short mark for every 10% of this bar's 100%, on the edge where its percentages are written
    let ticks = '';
    for (let n = 1; n * b.base / 10 < shaded - 1e-9; n++) {
      const x = f(X(n * b.base / 10));
      ticks += '<line class="cp-r-t" x1="' + x + '" y1="' + (above ? y : y + H - 6) + '" x2="' + x + '" y2="' + (above ? y + 6 : y + H) + '"/>';
    }
    s += body + ticks + lines + '<rect class="cp-r-o" x="24" y="' + y + '" width="' + f(X(shaded) - 24) + '" height="' + H + '" rx="2"/>' + labs;
    const ly = above ? y - 8 : y + H + 18, t0 = above ? y - 5 : y + H, t1 = above ? y : y + H + 5, xb = X(b.base), grows = at > b.base + 1e-9;
    s += '<text class="cp-r-pl" x="24" y="' + ly + '" text-anchor="middle">0%</text>' +
      '<line class="cp-r-tk" x1="' + f(xb) + '" y1="' + t0 + '" x2="' + f(xb) + '" y2="' + t1 + '"/>' +
      '<text class="cp-r-pl b" x="' + f(xb + (grows ? -4 : 4)) + '" y="' + ly + '" text-anchor="' + (grows ? 'end' : 'start') + '">100%</text>';
    if (b.note) s += '<text class="cp-r-pl" x="' + f(xb + (grows ? 4 : -4)) + '" y="' + ly + '" text-anchor="' + (grows ? 'start' : 'end') + '">' + b.note + '</text>';
    if (b.res) s += '<text class="cp-r-res' + (b.res === '?' ? ' q' : '') + '" x="' + f(X(at) + 7) + '" y="' + (y + H / 2 + (b.res === '?' ? 7 : 5.5)) + '">' + b.res + '</text>';
  });
  if (o.bars.length > 1) {
    const x = f(X(o.bars[1].base));
    s += '<line class="cp-r-link" x1="' + x + '" y1="' + (ys[0] + H + 1) + '" x2="' + x + '" y2="' + (ys[1] - 1) + '"/>';
    if (o.start != null) { const xs = f(X(o.start)); s += '<line class="cp-r-start" x1="' + xs + '" y1="' + (ys[0] + H + 2) + '" x2="' + xs + '" y2="' + (ys[1] + H + 6) + '"/>'; }
  }
  return { g: s, height: o.bars.length > 1 ? 124 : 58 };
}
const twoPic = o => { const b = twoG(o); return '<svg class="cp-r-pic" viewBox="0 0 480 ' + b.height + '" role="img" aria-label="' + o.say + '">' + b.g + '</svg>'; };

// One bar of the picture. lab: [first piece, second piece] labels ('' for none, '?' for the amount to find).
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
    s += '<text class="cp-r-pl" x="' + cx + '" y="' + (y - 7) + '" text-anchor="middle">' + lab + '</text>' +
      '<rect class="cp-r-cell' + (v == null ? ' blank' : v === '?' ? ' ask' : '') + '" x="' + x + '" y="' + y + '" width="' + cw + '" height="' + H + '" rx="5"/>';
    if (v != null) s += '<text class="cp-r-val' + (v === '?' ? ' q' : '') + '" x="' + cx + '" y="' + (y + H / 2 + (v === '?' ? 7 : 5.5)) + '" text-anchor="middle">' + v + '</text>';
    if (i) {
      const a = x - gap + 5, b = x - 5, my = y + H / 2 + (o.mult ? 6 : 0);
      s += '<path class="cp-r-arr" d="M' + a + ' ' + my + 'H' + (b - 5) + '"/><path class="cp-r-arrh" d="M' + b + ' ' + my + 'l-8 -4.5v9z"/>';
      if (o.mult) s += '<text class="cp-r-mu" x="' + (x - gap / 2 - 1) + '" y="' + (my - 7) + '" text-anchor="middle">' + o.mult + '</text>';
    }
    if (o.ch) s += '<text class="' + (i ? 'cp-r-ch' + (o.ch[i] === '?' ? ' q' : '') : 'cp-r-pl') + '" x="' + cx + '" y="' + (y + H + 20) + '" text-anchor="middle">' + o.ch[i] + '</text>';
  });
  return '<svg class="cp-r-pic" viewBox="0 0 480 ' + (o.ch ? 84 : 62) + '" role="img" aria-label="' + o.say + '">' + s + '</svg>';
}

// Why? panels: the card's picture, width in rem, above two short lines of working.
const whyBox = (pic, width, lines) => '<div class="cp-wy"><div class="cp-wy-pic" style="width:' + width + 'rem"><div class="cp-picbox">' + pic + '</div></div><div class="cp-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// A question with one typed answer, with or without a picture on the card.
// o: { pic: the picture on the card, input(ctl, ctx): the answer component, ans: the right value,
//      own: { wrong value: its feedback }, neg: feedback for a negative amount, last: feedback for any other wrong value,
//      win, done: the picture once the answer is right or has been shown }
function Q(o) {
  return function (stage, ctl, ctx) {
    let pic = null;
    if (o.pic) pic = makePic(stage, o.pic); else stage.hidden = true;
    const a = o.input(ctl, ctx);
    return {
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
      solve() { a.set(o.ans); }
    };
  };
}
const money = label => (ctl, ctx) => makeMoney(ctl, label, ctx);
const whole = (label, post) => (ctl, ctx) => makeAnswer(ctl, label, ctx, post);


/* ---------- the pictures (in the Why? panels; the tax table is also on the card, where a question needs it) ---------- */
// An increase: the bar runs to 150%, the original amount is marked at 100% and the new percentage is written one row lower.
const UP = { hi: 150, ends: false, drop: true, marks: [{ pct: 100, bot: '100%' }] };
const up = o => Object.assign({}, UP, o);
const taxBar = income => bracketBar(income, { tax: all(income, true) });
const YEARS = ['Start', 'Year 1', 'Year 2'];

const SEVENTY = barSvg(up({ total: 7000, fmt: dollars, say: '$70', pieces: [{ pct: 100, lab: '$70' }, { pct: 20, lab: '$14' }], top: '$84', mult: '× 1.2' }));
const THREE_HUNDRED = twoPic({ max: 450, say: 'Two bars drawn to one scale of dollars. The first is $300 with $30 added, making $330. The second is $330 with $33 added, making $363.',
  bars: [rise(300, 10, ['$300', '$30'], '$330'), rise(330, 10, ['$330', '$33'], '$363')] });
const B50 = taxBar(50000);
const FIFTEEN_OFF = barSvg({ total: 10000, fmt: dollars, say: 'an amount of $100', pieces: [{ pct: 85, lab: '$85' }, { pct: 15, lab: '$15 off', off: true }], top: '$85', mult: '× 0.85' });
const FORTY = twoPic({ max: 75, start: 40, say: 'Two bars drawn to one scale of dollars. The first is $40 with $20 added, making $60. The second is $60 with $30 taken off, leaving $30, which stops short of the $40 mark.',
  bars: [rise(40, 50, ['$40', '$20'], '$60'), fall(60, 50, ['$30', '$30 off'])] });
const B47 = taxBar(47000);
const GST = barSvg(up({ total: 5000, fmt: dollars, say: 'a price of $50 before GST', pieces: [{ pct: 100, lab: '$50' }, { pct: 10, lab: '$5' }], top: '$55', mult: '× 1.1' }));
const TOWN = chainPic({ labels: YEARS, vals: ['2000', '1800', '1620'], mult: '× 0.9', ch: ['Change:', '−200', '−180'],
  say: 'The population year by year, multiplied by 0.9 each year: 2000, then 1800, then 1620. It falls by 200 in year 1 and by 180 in year 2.' });
const B30 = taxBar(30000);

/* ---------- questions ---------- */
const PC = 'percentage-change', RP = 'repeated-percentage-change', IT = 'income-tax';

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Percentage change and tax',
  sub: 'There are 9 questions, mixed from the three lessons on percentage change, repeated percentage change and income tax. The tax table is shown when a question needs it. After two tries, the check shows the answer and moves on.'
},

/* 1: a percentage increase (planned: the increase alone; 20% read as $20) */ {
  from: PC,
  prompt: 'Increase $70 by 20%.',
  why: () => whyBox(SEVENTY, 26, [
    'An increase of 20% gives ' + mx('100% + 20% = 120%') + ' of the original, and 120% as a decimal is 1.2.',
    mx('$70 × 1.2 = $84') + '. $14 is only the increase, and $90 adds $20, which is 20% of $100, not of $70.'
  ]),
  build: Q({
    input: money('New amount:'), ans: 8400,
    own: {
      1400: '$14 is 20% of $70: the increase on its own. The question asks for the amount after the increase.',
      9000: '20% does not mean $20. It means 20 out of every 100, so it depends on the amount being increased. What is 20% of $70?',
      5600: 'You took 20% off. An increase adds 20% of $70 to the $70.',
      140000: '$1,400 is 70 × 20. 20% means 20 out of every 100, so 20% of $70 is only part of $70.',
      7700: '$77 adds 10% of $70. The increase is 20%.',
      7020: '$70.20 adds 20 cents. 20% means 20 out of every 100: what is 20% of $70?',
      7000: '$70 is the amount before the increase.'
    },
    last: 'An increase of 20% gives 120% of the original. Find 20% of $70 and add it on, or multiply $70 by the decimal for 120%.',
    win: () => '$84. 20% of $70 is $14, and ' + mx('$70 + $14 = $84') + '. In one step: ' + mx('$70 × 1.2 = $84') + '.'
  })
},

/* 2: two rises in a row (planned: adding the percentages, $360) */ {
  from: RP,
  prompt: 'A price of $300 goes up by 10%, then goes up by 10% again. What is the final price?',
  why: () => whyBox(THREE_HUNDRED, 26, [
    'First rise: 10% of $300 is $30, making $330. Second rise: 10% of $330 is $33, making $363.',
    '$360 would add $30 both times. In one line: ' + mx('$300 × 1.1 × 1.1 = $363') + '.'
  ]),
  build: Q({
    input: money('Final price:'), ans: 36300,
    own: {
      36000: '$360 adds $30 twice, which is 20% of $300. The second 10% is 10% of the new price, not of $300.',
      33000: '$330 is the price after the first rise. It then goes up by 10% again.',
      6300: '$63 is how much the price went up altogether. The question asks for the final price.',
      3300: '$33 is the second rise on its own. Add it to the price it was a rise on.',
      3000: '$30 is the first rise on its own. Add it on, then do the second rise.',
      32000: '10% does not mean $10. It means 10 out of every 100, so it depends on the price at the time.',
      39930: '$399.30 is three rises of 10%. There are only two.',
      30000: '$300 is the price before either rise.'
    },
    last: 'Do one rise at a time. Find the price after the first 10% rise, then take 10% of that new price and add it on.',
    win: () => '$363. ' + mx('$300 × 1.1 = $330') + ', then ' + mx('$330 × 1.1 = $363') + '. The second rise is $33, because it is 10% of $330.'
  })
},

/* 3: tax on an income in the 30c bracket (planned: 30% of the whole income, $15,000) */ {
  from: IT,
  prompt: 'Use the tax table to find the income tax on an income of $50,000.',
  why: () => whyBox(B50, 26, [
    mx('$50,000 − $45,000 = $5,000') + ' is in the 30c bracket, and 30% of $5,000 is $1,500.',
    mx('$4,020 + $1,500 = $5,520') + '. Taking 30% of the whole $50,000 would give $15,000, which taxes every dollar at the highest rate this income reaches.'
  ]),
  build: Q({
    pic: TABLE, input: money('Income tax:'), ans: 552000,
    own: {
      1500000: '$15,000 is 30% of all $50,000. The 30c rate is only for each $1 over $45,000. The dollars below that keep their lower rates.',
      150000: '$1,500 is the tax on the dollars over $45,000 alone. Add the tax on the first $45,000, which the table gives.',
      402000: '$4,020 is the tax on the first $45,000. Add 30c for each $1 over $45,000.',
      750000: '$7,500 is 15% of all $50,000. Each part of the income has its own rate, and the first $18,200 is tax-free.',
      477000: '$4,770 is 15c for every dollar over $18,200. The dollars over $45,000 are taxed at 30c.',
      1356000: 'You added $4,020 to 30c for every dollar over $18,200. The 30c rate starts at $45,000.',
      1902000: 'You added $4,020 to 30% of the whole income. The 30c is only for each $1 over $45,000.',
      500000: '$5,000 is how many dollars of the income are over $45,000. The tax on them is 30c for each $1, on top of the $4,020.'
    },
    last: 'Use the third row: $4,020 plus 30c for each $1 over $45,000. How many dollars is $50,000 over $45,000?',
    win: () => '$5,520. $50,000 is $5,000 over $45,000. 30% of $5,000 is $1,500, and ' + mx('$4,020 + $1,500 = $5,520') + '.',
    done: TABLE + B50
  })
},

/* 4: the multiplier for a decrease (target: multiplying by the percentage taken off) */ {
  from: PC,
  prompt: 'Which multiplier takes 15% off an amount?',
  why: () => whyBox(FIFTEEN_OFF, 26, [
    'Taking 15% off leaves ' + mx('100% − 15% = 85%') + ' of the amount, and 85% as a decimal is 0.85.',
    'On $100: ' + mx('$100 × 0.85 = $85') + '. Multiplying by 0.15 would give $15, the part taken off, and multiplying by 1.15 would add 15%.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['0.15', '0.85', '1.15', '15'].map(mx), ctx);
    ch.wrap.classList.add('cp-four');
    const fb = [
      'Multiplying by 0.15 gives 15% of the amount: the part that is taken off. What percentage is left after 15% comes off?',
      null,
      'Multiplying by 1.15 gives 115% of the amount, which is an increase of 15%. Taking 15% off leaves less than 100%.',
      'Multiplying by 15 makes the amount 15 times as big. Taking 15% off leaves most of the amount, but not all of it.'
    ];
    return {
      check() { const s = ch.sel(); if (s === 1) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => '0.85. Taking 15% off leaves ' + mx('100% − 15% = 85%') + ' of the amount, and 85% is 0.85.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set(1); }
    };
  }
},

/* 5: a rise, then an equal fall (target: the two changes cancel, $40) */ {
  from: RP,
  prompt: 'A price of $40 goes up by 50%, then goes down by 50%. What is the final price?',
  why: () => whyBox(FORTY, 26, [
    'Rise: 50% of $40 is $20, making $60. Fall: 50% of $60 is $30, leaving $30.',
    'The fall is bigger than the rise because it is 50% of a bigger amount. In one line: ' + mx('$40 × 1.5 × 0.5 = $30') + '.'
  ]),
  build: Q({
    input: money('Final price:'), ans: 3000,
    own: {
      4000: 'A rise of 50% and then a fall of 50% do not cancel. The fall is 50% of the price after the rise, which is more than $40.',
      6000: '$60 is the price after the rise. It then goes down by 50%.',
      2000: '$20 is 50% of $40. Do the rise first: the fall is then 50% of the price after the rise.',
      9000: '$90 is two rises of 50%. The second change is a fall.',
      1000: '$10 is two falls of 50%. The first change is a rise.',
      0: 'The fall takes off half of the price at that time, not all of it.'
    },
    last: 'Do one change at a time. Find the price after the 50% rise, then take 50% off that new price.',
    win: () => '$30. ' + mx('$40 × 1.5 = $60') + ', then ' + mx('$60 × 0.5 = $30') + '. The fall is 50% of $60, so the price does not go back to $40.'
  })
},

/* 6: a pay rise into the next bracket (target: the whole income is taxed at the new rate, $10,080) */ {
  from: IT,
  prompt: 'A salary rises from $45,000 to $47,000 a year. How much extra income tax is paid?',
  why: () => whyBox(B47, 26, [
    'Tax on $45,000: $4,020. Tax on $47,000: ' + mx('$4,020 + $600 = $4,620') + '.',
    'The extra tax is $600, which is 30c for each of the extra $2,000. Every dollar below $45,000 is taxed just as before, so $1,400 of the rise is kept.'
  ]),
  build: Q({
    pic: TABLE, input: money('Extra tax:'), ans: 60000,
    own: {
      1008000: '$10,080 taxes all $47,000 at 30c and takes off the old tax. Read the third row again: the 30c is for each $1 over $45,000. How many dollars of the new salary are over $45,000?',
      30000: '$300 is 15c for each extra dollar. The extra dollars are over $45,000. Which row of the table are they in?',
      462000: '$4,620 is all of the tax on $47,000. How much more is that than the tax on $45,000?',
      1410000: '$14,100 is 30% of all $47,000. The 30c is only for each $1 over $45,000, and the question asks for the extra tax.',
      200000: '$2,000 is the pay rise. The tax takes only part of each extra dollar.',
      140000: '$1,400 is what is kept from the rise. The question asks for the extra tax.',
      402000: '$4,020 is the tax before the rise. The question asks how much more tax there is now.'
    },
    last: 'Only the dollars over $45,000 are taxed at 30c. How many of those does the new salary have?',
    win: () => '$600. Only the extra $2,000 is in the 30c bracket, and 30% of $2,000 is $600. The tax on the first $45,000 stays at $4,020.',
    done: TABLE + B47
  })
},

/* 7: the price before GST (planned: taking 10% off the price with GST, $49.50) */ {
  from: PC,
  prompt: 'A price of $55 includes 10% GST. What was the price before GST?',
  why: () => whyBox(GST, 26, [
    'Price before GST × 1.1 = $55, so the price before GST is ' + mx('$55 ÷ 1.1 = $50') + '.',
    'Taking 10% off $55 gives $49.50, but adding 10% GST to $49.50 gives only ' + mx('$49.50 + $4.95 = $54.45') + '.'
  ]),
  build: Q({
    input: money('Before GST:'), ans: 5000,
    own: {
      4950: '$49.50 takes 10% of $55 off. The GST was 10% of the price before GST, which is a smaller amount than $55. Think of $55 as 110% of that price.',
      6050: '$60.50 adds GST again. $55 already includes it, so the price before GST is less than $55.',
      550: '$5.50 is 10% of $55. The GST was 10% of the price before GST, and $55 is 110% of that price.',
      500: '$5 is the GST. The question asks for the price before it was added.',
      4500: '$45 takes off $10. 10% means 10 out of every 100, so it depends on the price before GST.',
      5500: '$55 is the price with the GST already in it.'
    },
    last: '$55 is 110% of the price before GST, so the price before GST × 1.1 is $55. What undoes multiplying by 1.1?',
    win: () => '$50. $55 is 110% of the price before GST, and ' + mx('$55 ÷ 1.1 = $50') + '. Check: 10% of $50 is $5, and ' + mx('$50 + $5 = $55') + '.'
  })
},

/* 8: a repeated fall (planned: taking the first fall off twice, 1600) */ {
  from: RP,
  prompt: 'A town has a population of 2000. The population falls by 10% each year. What is it after 2 years?',
  why: () => whyBox(TOWN, 26, [
    'A fall of 10% leaves 90%, so each year multiplies by 0.9: ' + mx('2000 × 0.9 = 1800') + ' and ' + mx('1800 × 0.9 = 1620') + '.',
    '1600 would take 200 people off in both years. The second fall is 10% of 1800, which is 180.'
  ]),
  build: Q({
    input: whole('After 2 years:', 'people'), ans: 1620,
    own: {
      1600: '1600 takes 200 people off in both years, which is 20% of 2000. The second fall is 10% of the population after year 1.',
      1800: '1800 is the population after 1 year. It falls by 10% again in year 2.',
      380: '380 is how many people the town lost. The question asks for the population that is left.',
      180: '180 is the fall in year 2 on its own. Take it from the population after year 1.',
      200: '200 is the fall in year 1 on its own. Take it off, then do the fall for year 2.',
      400: '400 is 20% of 2000. The two falls are not the same size, and the question asks for the population that is left.',
      2420: '2420 is two rises of 10%. The population falls each year.',
      1980: '10% does not mean 10 people. It means 10 out of every 100, so it depends on the population at the time.',
      1458: '1458 is three falls of 10%. The question asks about 2 years.',
      2000: '2000 is the population at the start.'
    },
    last: 'Do one year at a time. Find the population after the first fall of 10%, then take 10% of that new population off.',
    win: () => '1620 people. ' + mx('2000 × 0.9 = 1800') + ', then ' + mx('1800 × 0.9 = 1620') + '. The second fall is 180 people, because it is 10% of 1800.'
  })
},

/* 9: tax on an income in the 15c bracket (planned: 15% of the whole income, $4,500) */ {
  from: IT,
  prompt: 'What is the income tax on an income of $30,000?',
  why: () => whyBox(B30, 26, [
    mx('$30,000 − $18,200 = $11,800') + ' is taxed at 15c for each $1.',
    mx('$11,800 × 0.15 = $1,770') + ': 10% is $1,180 and 5% is $590. Taking 15% of all $30,000 would give $4,500, which taxes the tax-free dollars too.'
  ]),
  build: Q({
    pic: TABLE, input: money('Income tax:'), ans: 177000,
    own: {
      450000: '$4,500 is 15% of all $30,000. The first $18,200 is tax-free, so the 15c applies only to the dollars over $18,200.',
      1180000: '$11,800 is the part of the income in the 15c bracket. The tax is 15c out of each of those dollars.',
      273000: '$2,730 is 15% of $18,200. Those are the tax-free dollars. Which dollars does the 15c apply to?',
      900000: '$9,000 is 30% of $30,000. The 30c rate is for each $1 over $45,000, and this income has none.',
      118000: '$1,180 is 10% of $11,800. The rate is 15c for each $1, which is 15%.',
      17700: 'Check the size. 10% of $11,800 is $1,180, and 15% is more than that.',
      579000: 'The $4,020 belongs to the row for incomes over $45,000. $30,000 is in the second row.',
      0: '$30,000 is over $18,200, so it is not in the first row. Find the row it is in.'
    },
    last: '15c for each $1 is 15%. How many dollars is $30,000 over $18,200? Find 15% of them.',
    win: () => '$1,770. ' + mx('$30,000 − $18,200 = $11,800') + ', and 15% of $11,800 is $1,770. The first $18,200 is not taxed.',
    done: TABLE + B30
  })
}
];

const SECTIONS = [[0, 'Level Check']];
