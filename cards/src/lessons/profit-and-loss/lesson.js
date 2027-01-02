// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['profit', 'loss', 'credit', 'debit', 'balance'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"2": [2, 0, 1, 3], "13": [1, 0, 2]};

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
  const f = '<span class="pl-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="pl-nw">' + f + after + '</span>' : f;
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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pl-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="7">' + (post ? '<span class="pl-u">' + post + '</span>' : '') + '</span></div>');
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
const INT = 'Type an integer, using digits. Put a − (or a hyphen) in front of a negative number.';

// A money answer in dollars and cents. 4.5, 4.50 and $4.50 are all read as 450 cents, so no number of decimal places is demanded.
function makeMoney(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pl-box"><span class="m">$</span>' +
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

// Integer boxes inside a line of text: each {} in html becomes a box. A hyphen or a true minus sign makes a negative.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer pl-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]\s*/, '-').replace(/^\+/, ''); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = n(v); }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// A fraction typed as two boxes: numerator over denominator.
const FBX = '<span class="pl-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);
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
//      top: text above the shaded part ('?' is blue), from: the percentage where that bracket starts (default lo), ask: true puts ?% under the end of the shaded part in place of its percentage,
//      ends: false hides the amount at the right-hand end, noPct: true hides the shaded percentage,
//      marks: [{ pct, top: text above, bot: text below }] }
function barG(o) {
  const lo = o.lo || 0, hi = o.hi == null ? 100 : o.hi, step = o.step || 10;
  const X = p => 30 + (p - lo) / (hi - lo) * 420, y = 40, H = 42;
  let s = '<rect class="pl-bg" x="30" y="' + y + '" width="420" height="' + H + '"/>', at = lo, on = lo, lines = '';
  (o.pieces || []).forEach(pc => {
    const x0 = X(at), x1 = X(at + pc.pct);
    if (!pc.off) { s += '<rect class="pl-on" x="' + x0.toFixed(2) + '" y="' + y + '" width="' + (x1 - x0).toFixed(2) + '" height="' + H + '"/>'; on = at + pc.pct; }
    if (pc.lab && x1 - x0 >= pc.lab.length * 6.6 + 5) s += '<text class="pl-in' + (pc.off ? ' off' : '') + '" x="' + ((x0 + x1) / 2).toFixed(2) + '" y="' + (y + H / 2 + 4.5) + '" text-anchor="middle">' + pc.lab + '</text>';
    at += pc.pct;
    if (at < hi && !pc.off) lines += '<line class="pl-pb" x1="' + x1.toFixed(2) + '" y1="' + y + '" x2="' + x1.toFixed(2) + '" y2="' + (y + H) + '"/>';
  });
  for (let p = lo + step; p < hi; p += step) s += '<line class="pl-t" x1="' + X(p).toFixed(2) + '" y1="' + y + '" x2="' + X(p).toFixed(2) + '" y2="' + (y + H) + '"/>';
  s += lines + '<rect class="pl-o" x="30" y="' + y + '" width="420" height="' + H + '" rx="3"/>';
  (o.marks || []).forEach(m => {
    const x = X(m.pct).toFixed(2);
    if (m.top) s += '<line class="pl-tk" x1="' + x + '" y1="' + (y - 6) + '" x2="' + x + '" y2="' + y + '"/><text class="pl-al" x="' + x + '" y="' + (y - 10) + '" text-anchor="middle">' + m.top + '</text>';
    if (m.bot) s += '<line class="pl-tk" x1="' + x + '" y1="' + (y + H) + '" x2="' + x + '" y2="' + (y + H + 6) + '"/><text class="pl-pl" x="' + x + '" y="' + (y + H + 19) + '" text-anchor="middle">' + m.bot + '</text>';
  });
  // The percentage under the end of the shaded part. An end label that it would touch is left out.
  const shown = on > lo && on < hi && !o.noPct, xo = X(on);
  if (!(shown && xo - 30 < 36)) s += '<text class="pl-pl" x="30" y="' + (y + H + 19) + '" text-anchor="middle">' + lo + '%</text>';
  if (!(shown && 450 - xo < 40)) s += '<text class="pl-pl" x="450" y="' + (y + H + 19) + '" text-anchor="middle">' + hi + '%</text>';
  if (shown) s += '<text class="pl-pl ' + (o.ask ? 'q' : 'b') + '" x="' + xo.toFixed(2) + '" y="' + (y + H + (o.ask ? 21 : 19)) + '" text-anchor="middle">' + (o.ask ? '?%' : on + '%') + '</text>';
  if (o.ends !== false) s += '<text class="pl-al" x="452" y="' + (y - 10) + '" text-anchor="end">' + o.fmt(o.total * hi / 100) + '</text>';
  if (o.top && on > lo) {
    const a = X(o.from || lo), b = X(on), cx = Math.max((a + b) / 2, 30 + String(o.top).length * 4);
    s += '<path class="pl-br" d="M' + (a + 1).toFixed(2) + ' ' + (y - 3) + 'v-4H' + (b - 1).toFixed(2) + 'v4"/>' +
      '<text class="pl-al' + (String(o.top)[0] === '?' ? ' q' : '') + '" x="' + cx.toFixed(2) + '" y="' + (y - 12) + '" text-anchor="middle">' + o.top + '</text>';
  }
  return s;
}
const barSay = o => 'A bar for ' + (o.say || o.fmt(o.total)) + ', marked from ' + (o.lo || 0) + ' per cent to ' + (o.hi == null ? 100 : o.hi) + ' per cent';
const barSvg = o => '<svg class="pl-bar" viewBox="0 0 480 108" role="img" aria-label="' + barSay(o) + '">' + barG(o) + '</svg>';
const barPic = o => '<div class="pl-barbox">' + barSvg(o) + '</div>';

// A bar on a card: set() changes what it shows.
function makeBar(host, o) {
  const box = h('<div class="pl-barbox"></div>');
  const draw = () => { box.innerHTML = barSvg(o); };
  draw();
  host.append(box);
  return {
    set(o2) { o = Object.assign({}, o, o2); draw(); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="pl-wy"><div class="pl-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="pl-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// One choice per row: use it to sort items into groups. rows: [{ lab, ans, why: [feedback for each wrong option] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="pl-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="pl-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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

// A money sheet: one row for each item, with its amount in one of two columns. A total row has a line over it. '?' is the amount to find.
// rows: [{ what, a, b, tot: true }]; heads: the names of the two columns.
const cell = v => v === '?' ? '<td class="pl-q">?</td>' : '<td class="pl-n">' + (v == null ? '' : v) + '</td>';
const sheetPic = (heads, rows) => '<table class="pl-tb"><thead><tr><th></th>' + heads.map(x => '<th>' + x + '</th>').join('') + '</tr></thead><tbody>' +
  rows.map(r => '<tr' + (r.tot ? ' class="pl-tot"' : '') + '><td>' + r.what + '</td>' + cell(r.a) + cell(r.b) + '</tr>').join('') + '</tbody></table>';
function makeSheet(host, heads, rows) {
  const box = h('<div class="pl-tbox"></div>');
  const set = r => { rows = r; box.innerHTML = sheetPic(heads, rows); };
  set(rows);
  host.append(box);
  return { set, mark(c) { box.classList.toggle('good', c === 'good'); } };
}
const IO = ['Money out', 'Money in'];

// A statement: each line is a debit or a credit, and the last column is the running balance.
// rows: [{ what, debit, credit, bal }]. bal is a number of dollars (shown), 'box' (the student types it; it may be negative) or null (left empty).
const bal = v => (v < 0 ? '−$' : '$') + Math.abs(v);
const stRow = r => '<tr><td>' + r.what + '</td>' + cell(r.debit != null ? '$' + r.debit : null) + cell(r.credit != null ? '$' + r.credit : null) +
  (r.bal === 'box' ? '<td class="pl-n"><input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="6" aria-label="Balance after ' + r.what.toLowerCase() + ', in dollars"></td>' : cell(r.bal == null ? null : bal(r.bal))) + '</tr>';
const stPic = rows => '<table class="pl-tb"><thead><tr><th></th><th>Debit</th><th>Credit</th><th>Balance</th></tr></thead><tbody>' + rows.map(stRow).join('') + '</tbody></table>';
function makeStatement(host, rows, ctx, box) {
  box = box || h('<div class="pl-tbox"></div>');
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
  let s = '<line class="pl-ax" x1="16" y1="' + Y + '" x2="464" y2="' + Y + '"/><path class="pl-ar" d="M23 ' + (Y - 6) + 'L16 ' + Y + 'L23 ' + (Y + 6) + '"/><path class="pl-ar" d="M457 ' + (Y - 6) + 'L464 ' + Y + 'L457 ' + (Y + 6) + '"/>';
  for (let v = o.lo; v <= o.hi; v += o.step) {
    const x = X(v).toFixed(1);
    s += '<line class="pl-mk" x1="' + x + '" y1="' + (Y - 8) + '" x2="' + x + '" y2="' + (Y + 8) + '"/><text class="pl-lb" x="' + x + '" y="' + (Y + 28) + '" text-anchor="middle">' + n(v) + '</text>';
  }
  (o.jumps || []).forEach(j => {
    const x1 = X(j.from), x2 = X(j.to), xm = (x1 + x2) / 2, ht = Math.min(24, 12 + Math.abs(x2 - x1) * 0.1), y0 = Y - 7;
    const dx = x2 - xm, dy = 2 * ht, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, bx = x2 - ux * 11, by = y0 - uy * 11;
    s += '<path class="pl-arc" d="M' + x1.toFixed(1) + ' ' + y0 + 'Q' + xm.toFixed(1) + ' ' + (y0 - 2 * ht).toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + '"/>' +
      '<path class="pl-hd" d="M' + x2.toFixed(1) + ' ' + y0 + 'L' + (bx - uy * 5).toFixed(1) + ' ' + (by + ux * 5).toFixed(1) + 'L' + (bx + uy * 5).toFixed(1) + ' ' + (by - ux * 5).toFixed(1) + 'Z"/>' +
      '<text class="pl-jl" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + j.lab + '</text>';
  });
  if (o.start != null) s += '<circle class="pl-fx" cx="' + X(o.start).toFixed(1) + '" cy="' + Y + '" r="7"/>';
  return '<div class="pl-linebox"><svg class="pl-line" viewBox="0 0 480 112" role="img" aria-label="Number line from ' + say(o.lo) + ' to ' + say(o.hi) +
    (o.start != null ? ', with a point at ' + say(o.start) : '') + (o.jumps || []).map(j => ', and a jump from ' + say(j.from) + ' to ' + say(j.to)).join('') + '">' + s + '</svg></div>';
}

/* ---------- cards ---------- */
const rep = (k, pc) => Array.from({ length: k }, () => Object.assign({}, pc));
const cost = c => dollars(c) + ' cost';
const OF_COST = 'Percentage profit compares the profit with the cost, not with the money taken.';
const isDec = (raw, want) => /\./.test(raw) && Math.abs(parseFloat(raw) - want / 100) < 1e-9;
const DEC = 'That is the fraction as a decimal. A percentage is a number out of 100: how many hundredths is your decimal?';

// The first sausage sizzle.
const SIZZLE = [{ what: 'Sausages', a: '$90' }, { what: 'Bread', a: '$30' }, { what: 'Sauce and gas', a: '$30' }];
const SIZZLE2 = tot => SIZZLE.concat([{ what: 'Total cost', a: '$150', tot: true }, { what: 'Takings', b: '$240' }, { what: 'Profit', b: tot, tot: true }]);
const RAIN = res => [{ what: 'Costs', a: '$150' }, { what: 'Takings', b: '$120' }, { what: 'Takings − costs', b: res, tot: true }];
const RAIN_LINE = { lo: -60, hi: 150, step: 30, start: 120 };
const RAIN_DONE = Object.assign({}, RAIN_LINE, { jumps: [{ from: 120, to: -30, lab: '150 to the left' }] });
// The statement on card 5.
const ST = (stock, sales, hire) => [{ what: 'Opening balance', bal: 50 }, { what: 'Stock', debit: 30, bal: stock }, { what: 'Sales', credit: 80, bal: sales }, { what: 'Barbecue hire', debit: 120, bal: hire }];
const ST6 = b => [{ what: 'Balance', bal: -20 }, { what: 'Deposit', credit: 65, bal: b }];
const FOUR = [{ what: 'Sales', b: '$80' }, { what: 'Gas refill', a: '$25' }, { what: 'Donation', b: '$40' }, { what: 'Ice', a: '$10' }];
const DC = ['Debit', 'Credit'];
// Bars: the cost is the whole (100%).
const SIZ = { total: 15000, fmt: cost, step: 100, pieces: [{ pct: 60 }], top: '$90 profit' };
const SIZ_FIFTHS = { step: 20, pieces: rep(3, { pct: 20, lab: '$30' }) };
const STALL = { total: 20000, fmt: dollars, hi: 150, step: 150, ends: false, noPct: true, marks: [{ pct: 100, bot: '100%' }], from: 100 };   // room past the cost for the profit
const STALL_DONE = Object.assign({}, STALL, { pieces: [{ pct: 100, lab: '$200 cost' }, { pct: 25, lab: '$50' }], top: '25% of cost' });
const LOSS = { total: 8000, fmt: cost, step: 100, noPct: true };
const LOSS_DONE = Object.assign({}, LOSS, { pieces: [{ pct: 75, lab: '$60 takings' }, { pct: 25, lab: '$20 loss', off: true }], marks: [{ pct: 75, bot: '75%' }] });
const BIKE = { total: 5000, fmt: dollars, hi: 200, step: 200, ends: false, noPct: true, marks: [{ pct: 100, bot: '100%' }], from: 100,
  pieces: [{ pct: 100, lab: '$50 cost' }, { pct: 100, lab: '$50 profit' }], top: '100% of cost' };

const cards = [

/* 1 */ {
  prompt: 'The SRC runs a sausage sizzle. It spends $90 on sausages, $30 on bread and $30 on sauce and gas. What is the total cost?',
  sub: 'A fundraiser only raises money if more comes in than goes out.',
  why: () => whyBox(sheetPic(IO, SIZZLE.concat([{ what: 'Total cost', a: '$150', tot: true }])), 17, [
    'The costs are all money going out, so add them.',
    mx('$90 + $30 + $30 = $150') + '.'
  ]),
  then: {
    prompt: 'The sausage sizzle takes $240 from customers. What is the profit?',
    why: () => whyBox(sheetPic(IO, SIZZLE2('$90')), 17, [
      'The $240 is the takings: money in. The SRC first had to pay the $150 of costs out of it.',
      'Profit is what is left: ' + mx('$240 − $150 = $90') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const sheet = p1.sheet;
      sheet.mark('');
      sheet.set(SIZZLE2('?'));
      const ans = makeMoney(ctl, 'Profit:', ctx);
      const left = 'Profit is what is left of the takings after the costs are paid.';
      return {
        check() {
          const c = ans.cents();
          if (c === 9000) return true;
          ans.mark('bad');
          if (isNaN(c)) return MONEY;
          if (c === 24000) return '$240 is the takings: all the money that came in. Takings are not profit, because the SRC had to pay its costs first. ' + left;
          if (c === 39000) return '$390 is the takings and the costs added together. Costs are money going out, so they come off the takings. ' + left;
          if (c === 15000) return '$150 is the total cost: money out. ' + left;
          if (c === 21000) return 'Take the whole $150 of costs away from the takings, not just one of them. ' + left;
          return left + ' Use the takings and the total cost.';
        },
        win: () => '$90. ' + mx('$240 − $150 = $90') + '. More came in than went out, so the sausage sizzle made a profit.',
        won() { ans.mark('good'); ans.lock(); sheet.set(SIZZLE2('$90')); sheet.mark('good'); },
        solve() { ans.set(9000); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const sheet = makeSheet(stage, IO, SIZZLE.concat([{ what: 'Total cost', a: '?', tot: true }]));
    const ans = makeMoney(ctl, 'Total cost:', ctx);
    const add = 'Add the three amounts in the Money out column.';
    return {
      sheet,
      check() {
        const c = ans.cents();
        if (c === 15000) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 12000) return '$120 is only two of the costs. There are two different costs of $30. ' + add;
        if (c === 9000) return '$90 is the cost of the sausages alone. ' + add;
        if (c === 6000) return '$60 is the bread and the sauce and gas. The sausages are a cost too. ' + add;
        return add;
      },
      win: () => '$150. ' + mx('$90 + $30 + $30 = $150') + ' went out.',
      won() { ans.mark('good'); ans.lock(); sheet.set(SIZZLE.concat([{ what: 'Total cost', a: '$150', tot: true }])); sheet.mark('good'); },
      solve() { ans.set(15000); },
      recap: () => 'The sausage sizzle cost ' + mx('$90 + $30 + $30 = $150') + '.'
    };
  }
},

/* 2 */ {
  prompt: 'The next week it rains. The costs are $150 again, but the takings are only $120. What is the result?',
  why: () => whyBox(sheetPic(IO, RAIN('−$30')), 17, [
    '$150 went out and only $120 came in, so the SRC ends up $30 behind.',
    'More money out than in is a loss: a loss of $30.'
  ]),
  build(stage, ctl, ctx) {
    const sheet = makeSheet(stage, IO, RAIN('?').slice(0, 2));
    const ch = makeChoices(ctl, ['A loss of $30', 'A profit of $30', 'A loss of $270', 'A profit of $120'], ctx);
    ch.wrap.classList.add('pl-four');
    const cmp = 'Compare the money in with the money out: which is bigger, and by how much?';
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return '$30 is the gap between the two amounts, but look at which one is bigger. Did more come in or go out?';
        if (s === 2) return '$270 is the two amounts added together. ' + cmp;
        return '$120 is the takings: all the money that came in. Takings are not profit, because $150 had to be paid out. ' + cmp;
      },
      win: () => 'A loss of $30. $150 went out and only $120 came in.',
      won() { ch.mark(0, 'good'); ch.lock(); sheet.mark('good'); },
      solve() { ch.set([0]); }
    };
  }
},

/* 3 */ {
  prompt: 'Work out takings − costs for that rainy week.',
  sub: 'The line starts at the $120 of takings.',
  why: () => whyBox(linePic(RAIN_DONE), 26, [
    'Start at 120 and go 150 to the left. After 120 you are at zero, with 30 still to go.',
    mx('120 − 150 = −30') + '. The negative sign says it is a loss: the SRC is $30 behind.'
  ]),
  build(stage, ctl, ctx) {
    const box = h('<div class="pl-hold"></div>');
    box.innerHTML = linePic(RAIN_LINE);
    stage.append(box);
    const bl = makeBlanks(ctl, mx('120 − 150 =') + '{}', ctx, ['Takings minus costs']);
    const go = 'Start at 120 on the line and go 150 to the left. You pass zero on the way.';
    return {
      check() {
        const v = bl.vals()[0];
        if (v === -30) return true;
        bl.mark('bad');
        if (isNaN(v)) return INT;
        if (v === 30) return 'That is ' + mx('150 − 120') + ', the other way round. More went out than came in, so is the result above or below zero?';
        if (v === 270) return '270 is 120 + 150. The costs are taken away from the takings. ' + go;
        if (v === -270) return 'The result is below zero, but −270 is too far: that is 120 + 150 with a negative sign in front. The takings are above zero. ' + go;
        if (v === -150) return '−150 is the costs alone. The $120 of takings came in first. ' + go;
        return go;
      },
      win: () => '−30. ' + mx('120 − 150 = −30') + ': the result is negative, which is a loss of $30.',
      won() { bl.mark('good'); bl.lock(); box.innerHTML = linePic(RAIN_DONE); },
      solve() { bl.set([-30]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Profit</b> = money in − money out. When that is negative, it is a <b>loss</b>.',
  sub: 'First week: ' + mx('$240 − $150 = $90') + ', a profit of $90. Rainy week: ' + mx('$120 − $150 = −$30') + ', a loss of $30.',
  show(stage) { stage.append(h(linePic(RAIN_DONE))); }
},

/* 5 */ {
  prompt: 'The SRC’s bank statement opens with a balance of $50. First a debit of $30 pays for stock. Then a credit of $80 comes in from sales. What is the balance after those two lines?',
  why: () => whyBox(stPic(ST(20, 100, null).slice(0, 3)), 21, [
    'A debit is money going out, so it is subtracted: ' + mx('$50 − $30 = $20') + '.',
    'A credit is money coming in, so it is added: ' + mx('$20 + $80 = $100') + '.'
  ]),
  then: {
    prompt: 'Then a debit of $120 pays for hiring the barbecue. What is the balance after that?',
    why: () => whyBox(linePic({ lo: -40, hi: 120, step: 20, start: 100, jumps: [{ from: 100, to: -20, lab: '120 to the left' }] }), 26, [
      'A debit is subtracted: ' + mx('100 − 120') + '. Taking away 100 gets to zero, with 20 still to go.',
      mx('100 − 120 = −20') + '. The balance is ' + mx('−$20') + ': the account is $20 below zero.'
    ]),
    build(stage, ctl, ctx, p1) {
      const st = makeStatement(stage, ST(20, 100, 'box'), ctx, p1.st.box);
      const sub = 'A debit is subtracted from the balance: start from $100 and take away $120.';
      return {
        check() {
          const v = st.value();
          if (v === -20) return true;
          st.mark('bad');
          if (isNaN(v)) return BAL;
          if (v === 20) return 'That is ' + mx('120 − 100') + ', the other way round. More went out than was in the account, so is the balance above or below zero?';
          if (v === 220) return '220 is 100 + 120. A debit is money going out. ' + sub;
          if (v === -120) return mx('−$120') + ' is the debit alone. The account had $100 in it first. ' + sub;
          if (v === 100) return '$100 is the balance before the hire is paid. ' + sub;
          if (v === 0) return 'The balance reaches zero after $100 of the debit, but the debit is $120. ' + sub;
          return sub;
        },
        win: () => mx('−$20') + '. ' + mx('100 − 120 = −20') + ': a balance can go below zero.',
        won() { st.done(ST(20, 100, -20)); },
        solve() { st.set(-20); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const st = makeStatement(stage, ST(null, 'box', null).slice(0, 3), ctx);
    const two = 'Work down the statement one line at a time: take the debit away from the $50, then add the credit.';
    return {
      st,
      check() {
        const v = st.value();
        if (v === 100) return true;
        st.mark('bad');
        if (isNaN(v)) return BAL;
        if (v === 160) return '160 is 50 + 30 + 80. The $30 is a debit: money going out of the account. ' + two;
        if (v === 130) return '130 is 50 + 80. That skips the debit of $30. ' + two;
        if (v === -60) return 'That subtracts both lines. The $80 is a credit: money coming in to the account. ' + two;
        if (v === 0) return 'That adds the debit and subtracts the credit. It is the other way round: a debit goes out and a credit comes in. ' + two;
        if (v === 20) return '$20 is the balance after the debit. The credit of $80 comes next.';
        if (v === 80) return '$80 is the credit alone. The account had money in it before the credit arrived. ' + two;
        if (v === 110) return '110 is 30 + 80. The $30 is a debit, and the account opened with $50. ' + two;
        if (v === 50) return '$50 is the opening balance. ' + two;
        return two;
      },
      win: () => '$100. The debit comes off, ' + mx('$50 − $30 = $20') + ', and the credit goes on, ' + mx('$20 + $80 = $100') + '.',
      won() { st.done(ST(20, 100, null).slice(0, 3)); },
      solve() { st.set(100); },
      recap: () => 'After the debit of $30 and the credit of $80 the balance is $100.'
    };
  }
},

/* 6 */ {
  prompt: 'The balance is ' + mx('−$20') + '. Then a credit of $65 arrives. What is the new balance?',
  why: () => whyBox(linePic({ lo: -40, hi: 60, step: 20, start: -20, jumps: [{ from: -20, to: 45, lab: '65 to the right' }] }), 26, [
    'A credit is added: ' + mx('−20 + 65') + '. The first $20 brings the balance up to zero.',
    'That leaves ' + mx('65 − 20 = 45') + ' above zero, so ' + mx('−20 + 65 = 45') + '.'
  ]),
  build(stage, ctl, ctx) {
    const st = makeStatement(stage, ST6('box'), ctx);
    const up = 'A credit adds to the balance. Start at −20 and go up by 65: how much of the 65 is used to reach zero?';
    return {
      check() {
        const v = st.value();
        if (v === 45) return true;
        st.mark('bad');
        if (isNaN(v)) return BAL;
        if (v === 85) return '85 is 20 + 65. The balance starts at −20, which is below zero, so part of the credit is used just to get back to zero.';
        if (v === -85) return '−85 moves further below zero. That subtracts the 65, but a credit is money coming in. ' + up;
        if (v === -45) return 'A credit moves the balance up from −20, and this credit is bigger than the $20 owed. Where does the balance end?';
        if (v === 65) return '$65 is the credit alone. The account was $20 below zero first. ' + up;
        return up;
      },
      win: () => '$45. ' + mx('−20 + 65 = 45') + ': $20 of the credit brings the balance back to zero and $45 is left.',
      won() { st.done(ST6(45)); },
      solve() { st.set(45); }
    };
  }
},

/* 7 */ {
  prompt: 'Four more lines from the statement. Is each one a debit or a credit?',
  why: () => whyBox(sheetPic(DC, FOUR), 15, [
    'Sales and a donation bring money in, so they are credits: they add to the balance.',
    'The gas refill and the ice are paid for, so they are debits: they subtract from the balance.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const out = what => 'The SRC pays for ' + what + ', so money goes out of the account. Does that add to the balance or subtract from it?';
    const inn = what => what + ' money coming in to the account. Does that add to the balance or subtract from it?';
    const pk = makePick(ctl, [
      { lab: 'Sales, $80', ans: 1, why: [inn('Sales are')] },
      { lab: 'Gas refill, $25', ans: 0, why: [null, out('the gas refill')] },
      { lab: 'Donation, $40', ans: 1, why: [inn('A donation is')] },
      { lab: 'Ice, $10', ans: 0, why: [null, out('the ice')] }
    ], DC, ctx);
    return {
      check() { return pk.judge(); },
      win: () => 'Sales and the donation are credits: money in. The gas refill and the ice are debits: money out.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 8 */ {
  prompt: 'For those four lines, work out credits − debits.',
  why: () => whyBox(sheetPic(DC, FOUR.concat([{ what: 'Total', a: '$35', b: '$120', tot: true }])), 15, [
    'Credits: ' + mx('$80 + $40 = $120') + '. Debits: ' + mx('$25 + $10 = $35') + '.',
    mx('$120 − $35 = $85') + ', so these four lines lift the balance by $85.'
  ]),
  build(stage, ctl, ctx) {
    const sheet = makeSheet(stage, DC, FOUR);
    const ans = makeAnswer(ctl, 'Credits − debits =', ctx, '$');
    const two = 'Add up each column first. Then take the debit total away from the credit total.';
    return {
      check() {
        const v = ans.value();
        if (v === 85) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 155) return '155 is all four amounts added together. The debits are money going out, so their total is taken away. ' + two;
        if (v === 120) return '$120 is the total of the credits. The debits still have to come off.';
        if (v === 35) return '$35 is the total of the debits. Take it away from the total of the credits.';
        if (v === 55) return '55 is 80 − 25. There is another credit and another debit to include. ' + two;
        if (v === 95 || v === 110) return 'You took away only one of the two debits. ' + two;
        return two;
      },
      win: () => '$85. Credits ' + mx('$80 + $40 = $120') + ', debits ' + mx('$25 + $10 = $35') + ', and ' + mx('$120 − $35 = $85') + '.',
      won() { ans.mark('good'); ans.lock(); sheet.set(FOUR.concat([{ what: 'Total', a: '$35', b: '$120', tot: true }])); sheet.mark('good'); },
      solve() { ans.set(85); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>credit</b> adds to the balance. A <b>debit</b> subtracts from it. A <b>balance</b> can go below zero.',
  sub: 'The credit of $80 lifted the balance from $20 to $100. The debit of $120 then took it down to ' + mx('−$20') + '.',
  show(stage) { stage.append(h('<div class="pl-tbox">' + stPic(ST(20, 100, -20)) + '</div>')); }
},

/* 10 */ {
  prompt: 'The first sausage sizzle cost $150 and made a $90 profit. Write the profit as a fraction of the cost, in simplest form.',
  why: () => whyBox(barPic(Object.assign({}, SIZ, SIZ_FIFTHS, { noPct: true })), 26, [
    'Profit over cost is ' + fr(90, 150, '.') + ' 30 divides both numbers: ' + mx('90 ÷ 30 = 3') + ' and ' + mx('150 ÷ 30 = 5') + '.',
    'So the profit is ' + fr(3, 5) + ' of the cost: 3 of the 5 lots of $30.'
  ]),
  then: {
    prompt: 'So what is the percentage profit, as a percentage of the cost?',
    why: () => whyBox(barPic(Object.assign({}, SIZ, SIZ_FIFTHS)), 26, [
      mx('5 × 20 = 100') + ' and ' + mx('3 × 20 = 60') + ', so ' + fr(3, 5) + ' = ' + fr(60, 100, ',') + ' which is 60%.',
      'The $90 profit is 60% of the $150 cost. The whole (100%) is the cost.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      bar.mark('');
      bar.set({ noPct: false, ask: true });
      const ans = pct(ctl, fr(3, 5) + ' =', ctx);
      const hint = 'Make ' + fr(3, 5) + ' out of 100: what is 5 multiplied by to make 100?';
      return {
        check() {
          const v = ans.value(), near = Math.round(parseFloat(ans.raw()));
          if (v === 60) return true;
          ans.mark('bad');
          if (isDec(ans.raw(), 60)) return DEC;
          if (isNaN(v) && near !== 37 && near !== 38) return WHOLE;
          if (v === 90) return '90 is the profit in dollars. 90% would mean $90 for every $100 of cost, and the cost was $150. ' + hint;
          if (v === 3 || v === 5) return v + ' is one of the two numbers in ' + fr(3, 5, '.') + ' A percentage is out of 100. ' + hint;
          if (v === 35) return 'The digits 3 and 5 of ' + fr(3, 5) + ' do not make the percentage. ' + hint;
          if (near === 37 || near === 38) return 'That is $90 out of the $240 of takings. ' + OF_COST + ' ' + hint;
          if (v === 40) return '40% is the rest of the bar, the part of the cost that the profit does not reach. The question asks about the shaded part.';
          if (v === 160) return '160% is the takings as a percentage of the cost. The question asks for the profit alone.';
          return hint;
        },
        win: () => '60%. ' + fr(3, 5) + ' = ' + fr(60, 100, ',') + ' so the profit is 60% of the cost.',
        won() { ans.mark('good'); ans.lock(); bar.set({ ask: false }); bar.mark('good'); },
        solve() { ans.set(60); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ noPct: true }, SIZ));
    const bl = makeFrac(ctl, 'Profit over cost:', ctx);
    const F = fr(90, 150);
    return {
      bar,
      check() {
        return gradeFrac(bl, [3, 5], {
          own(a, b) {
            if (a * 8 === b * 3) return 'That is the profit over the takings ($240). ' + OF_COST + ' Put the $150 cost underneath.';
            if (a === 90 && b === 150) return F + ' is the profit over the cost, but it is not in simplest form. Divide 90 and 150 by a number that goes into both.';
            if ((a === 150 && b === 240) || (a === 5 && b === 8)) return 'That is the cost over the takings. The question asks for the profit over the cost.';
            if ((a === 150 && b === 90) || (a === 5 && b === 3)) return 'That is the cost over the profit. The part is the profit, so it goes on top, and the cost goes underneath.';
            if (a === 3) return 'The numerator is right. Check the denominator: divide 150 by the same number that you divided 90 by.';
            if (b === 5) return 'The denominator is right. Check the numerator: divide 90 by the same number that you divided 150 by.';
          },
          equal: 'That is equal to ' + F + ', but it is not in simplest form: a number bigger than 1 still divides both of your numbers.',
          hint: 'Write the $90 profit over the $150 cost. Then divide both numbers by the same number until no number bigger than 1 divides both.'
        });
      },
      win: () => fr(3, 5, '.') + ' ' + fr(90, 150) + ' simplifies by 30: ' + mx('90 ÷ 30 = 3') + ' and ' + mx('150 ÷ 30 = 5') + '.',
      won() { bl.mark('good'); bl.lock(); bar.set(SIZ_FIFTHS); bar.mark('good'); },
      solve() { bl.set([3, 5]); },
      recap: () => 'The $90 profit is ' + fr(90, 150) + ' = ' + fr(3, 5) + ' of the $150 cost.'
    };
  }
},

/* 11 */ {
  prompt: 'A stall costs $200 to run and takes $250. What is the percentage profit, as a percentage of the cost?',
  why: () => whyBox(barPic(STALL_DONE), 26, [
    'The profit is ' + mx('$250 − $200 = $50') + '. The whole is the $200 cost.',
    fr(50, 200) + ' = ' + fr(1, 4) + ' = ' + fr(25, 100, ',') + ' so the profit is 25% of the cost.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({}, STALL, { pieces: [{ pct: 100, lab: '$200 cost' }, { pct: 25, lab: 'profit' }], top: '?%' }));
    const ans = pct(ctl, 'Percentage profit:', ctx);
    const hint = 'Find the profit in dollars first. Then write it over the $200 cost and make that fraction out of 100.';
    return {
      check() {
        const v = ans.value();
        if (v === 25) return true;
        ans.mark('bad');
        if (isDec(ans.raw(), 25)) return DEC;
        if (isNaN(v)) return WHOLE;
        if (v === 50) return '$50 is the profit in dollars. A percentage profit compares those dollars with the $200 cost.';
        if (v === 20) return 'That is $50 out of the $250 taken. ' + OF_COST + ' Use the $200 as the whole.';
        if (v === 125) return '125% is the takings as a percentage of the cost. The profit is only the part past the cost.';
        if (v === 80) return '80% is the cost as a percentage of the takings. ' + hint;
        if (v === 250 || v === 200) return 'That is one of the dollar amounts. ' + hint;
        return hint;
      },
      win: () => '25%. The profit is $50, and ' + fr(50, 200) + ' = ' + fr(25, 100, '.'),
      won() { ans.mark('good'); ans.lock(); bar.set(STALL_DONE); bar.mark('good'); },
      solve() { ans.set(25); }
    };
  }
},

/* 12 */ {
  prompt: 'A stall costs $80 to run and takes only $60. What is the percentage loss, as a percentage of the cost?',
  why: () => whyBox(barPic(LOSS_DONE), 26, [
    'The loss is ' + mx('$80 − $60 = $20') + '. The whole is the $80 cost.',
    fr(20, 80) + ' = ' + fr(1, 4) + ' = ' + fr(25, 100, ',') + ' so the loss is 25% of the cost.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({}, LOSS, { pieces: [{ pct: 75, lab: '$60 takings' }, { pct: 25, lab: 'loss', off: true }] }));
    const ans = pct(ctl, 'Percentage loss:', ctx);
    const hint = 'Find the loss in dollars first. Then write it over the $80 cost and make that fraction out of 100.';
    return {
      check() {
        const v = ans.value(), near = Math.round(parseFloat(ans.raw()));
        if (v === 25) return true;
        ans.mark('bad');
        if (/^[-−–]\s*\d+$/.test(ans.raw())) return 'The word “loss” already says that money was lost, so type the percentage with no negative sign.';
        if (isDec(ans.raw(), 25)) return DEC;
        if (near === 33 || near === 34) return 'That is $20 out of the $60 taken. A percentage loss compares the loss with the cost, not with the money taken. Use the $80 as the whole.';
        if (isNaN(v)) return WHOLE;
        if (v === 20) return '$20 is the loss in dollars. A percentage loss compares those dollars with the $80 cost.';
        if (v === 75) return '75% is the takings as a percentage of the cost. The loss is the part of the cost that did not come back.';
        if (v === 60 || v === 80) return 'That is one of the dollar amounts. ' + hint;
        return hint;
      },
      win: () => '25%. The loss is $20, and ' + fr(20, 80) + ' = ' + fr(1, 4) + ' = ' + fr(25, 100, '.'),
      won() { ans.mark('good'); ans.lock(); bar.set(LOSS_DONE); bar.mark('good'); },
      solve() { ans.set(25); }
    };
  }
},

/* 13 */ {
  prompt: 'Zoe buys a bike for $50 and sells it for $100. She says: “My profit is 50%, because $50 is half of $100.” Is she right?',
  sub: 'Percentage profit is a percentage of the cost.',
  why: () => whyBox(barPic(BIKE), 26, [
    'The profit is ' + mx('$100 − $50 = $50') + '. The whole is the cost, which is also $50.',
    fr(50, 50) + ' = ' + fr(100, 100, ',') + ' so the profit is 100% of the cost. Zoe compared it with the selling price instead.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['No: the profit is 100% of the cost', 'Yes: 50% is correct', 'No: the profit is 200%'], ctx);
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'Zoe compared her $50 profit with the $100 selling price. Percentage profit compares it with the cost. What did the bike cost her?';
        return '200% would be a profit of twice the cost. The selling price is twice the cost, but the profit is only what is left after the cost is taken away.';
      },
      win: () => 'The profit is 100% of the cost: she made $50 on a bike that cost $50. Her 50% compares the profit with the selling price, which is the wrong whole.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 14 */ {
  prompt: 'Stall A costs $40 to run and makes a $20 profit. Stall B costs $200 and makes a $50 profit. Which stall made the better percentage profit on its cost?',
  why: () => whyBox('<div class="pl-two">' + barPic({ total: 4000, fmt: cost, step: 50, pieces: [{ pct: 50 }], top: 'A: $20 profit' }) +
      barPic({ total: 20000, fmt: cost, step: 25, pieces: [{ pct: 25 }], top: 'B: $50 profit' }) + '</div>', 24, [
    'Stall A: ' + fr(20, 40) + ' = ' + fr(1, 2, ',') + ' which is 50%. Stall B: ' + fr(50, 200) + ' = ' + fr(1, 4, ',') + ' which is 25%.',
    'Stall B made more dollars, but stall A made more for each dollar it spent. Percentages compare events of different sizes.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Stall A', 'Stall B', 'They are the same'], ctx);
    ch.wrap.classList.add('pl-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return '$50 is more than $20, but stall B spent much more to make it. Write each profit as a percentage of its own cost.';
        return 'Work out both. Write each profit over its own cost, simplify, then make it out of 100.';
      },
      win: () => 'Stall A. Its profit is ' + fr(20, 40, ',') + ' which is 50% of its cost. Stall B’s is ' + fr(50, 200, ',') + ' which is 25%.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 15 */ {
  prompt: 'A sausage in bread costs $1.20 to make and sells for $3. What is the profit on 100 of them?',
  why: () => whyBox(sheetPic(IO, [{ what: 'Making 100', a: '$120' }, { what: 'Selling 100', b: '$300' }, { what: 'Profit', b: '$180', tot: true }]), 17, [
    'One sausage makes ' + mx('$3 − $1.20 = $1.80') + ' profit, so 100 make ' + mx('100 × $1.80 = $180') + '.',
    'Or work with the totals: ' + mx('$300 − $120 = $180') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeMoney(ctl, 'Profit on 100:', ctx);
    const one = 'Find the profit on one sausage first: the price less what it costs to make.';
    return {
      check() {
        const c = ans.cents();
        if (c === 18000) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 30000) return '$300 is the takings for 100 sausages. Takings are not profit: each sausage cost $1.20 to make.';
        if (c === 180) return '$1.80 is the profit on one sausage. The question asks about 100 of them.';
        if (c === 12000) return '$120 is what it costs to make 100 sausages: money out. Profit is the takings less that cost.';
        if (c === 42000) return '$420 adds the cost to the takings. The cost is money out, so it is taken away. ' + one;
        if (c === 1800) return '$18 is the profit on 10 sausages. The question asks about 100.';
        return one + ' Then multiply by 100.';
      },
      win: () => '$180. Each sausage makes ' + mx('$3 − $1.20 = $1.80') + ', and ' + mx('100 × $1.80 = $180') + '.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(18000); }
    };
  }
},

/* 16 */ {
  prompt: 'The barbecue costs $90 to hire. Each sausage makes $1.80 profit. How many sausages must be sold to cover the hire?',
  why: () => whyBox(barPic({ total: 9000, fmt: c => dollars(c) + ' hire', step: 20, pieces: rep(5, { pct: 20, lab: '$18' }) }), 26, [
    '10 sausages make ' + mx('10 × $1.80 = $18') + '. Each part of the bar is 10 sausages.',
    'Five lots of $18 make $90, so it takes ' + mx('5 × 10 = 50') + ' sausages. Check: ' + mx('50 × $1.80 = $90') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'Sold:', ctx, '', 'sausages');
    const ten = 'How much profit do 10 sausages make? Build up from there to $90.';
    return {
      check() {
        const v = ans.value();
        if (v === 50) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 30) return '30 is 90 ÷ 3. The $3 is the price, but $1.20 of it pays for making each sausage. Only the $1.80 profit goes towards the hire. ' + ten;
        if (v === 75) return '75 is 90 ÷ 1.20. The $1.20 is what a sausage costs to make. Each sale puts $1.80 towards the hire. ' + ten;
        if (v === 162) return '162 is 90 × 1.80. Multiplying gives the profit on 90 sausages, in dollars. The question asks how many lots of $1.80 make $90. ' + ten;
        if (v === 88 || v === 89) return 'You took $1.80 away from $90 once. Each sausage sold takes off another $1.80. ' + ten;
        if (v === 5) return '5 sausages make only ' + mx('5 × $1.80 = $9') + '. ' + ten;
        if (v === 500) return '500 sausages would make ' + mx('500 × $1.80 = $900') + ', ten times the hire. ' + ten;
        if (v < 50) return v + ' sausages would not make $90 yet. ' + ten;
        return 'That is more than are needed to make $90. ' + ten;
      },
      win: () => '50 sausages. ' + mx('50 × $1.80 = $90') + ', which covers the hire. Every sausage sold after that is profit.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(50); }
    };
  }
},

/* 17 */ {
  prompt: '“You buy a jumper for $40 and sell it for $50. What is the percentage profit?” Agree or disagree with each student.',
  why: () => whyBox(barPic({ total: 4000, fmt: cost, step: 25, pieces: [{ pct: 25, lab: '$10' }], top: '$10 profit' }), 26, [
    'The profit is ' + mx('$50 − $40 = $10') + ', and the whole is the $40 cost: ' + fr(10, 40) + ' = ' + fr(1, 4, ',') + ' which is 25%.',
    '10% would be $10 out of $100. 20% is $10 out of the $50 selling price, which is the wrong whole.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“10%, because the profit is $10.”', agree: false,
        hint: '10% means 10 out of every 100. Did the jumper cost $100?', why: '$10 is the profit in dollars. As a percentage it has to be compared with the $40 cost.' },
      { who: who[1], say: '“25%. $10 out of the $40 cost is one quarter.”', agree: true,
        hint: 'Is the profit $10? Is the cost the right whole? Then check that ' + fr(10, 40) + ' is one quarter.', why: 'Profit over cost: ' + fr(10, 40) + ' = ' + fr(1, 4, ',') + ' which is 25%.' },
      { who: who[2], say: '“20%. $10 out of $50.”', agree: false,
        hint: 'Which amount is the $50: the cost, or the selling price?', why: '$50 is the selling price. Percentage profit is a percentage of the cost, $40.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right: $10 out of the $40 cost is 25%. Ava read the dollars as a percentage, and Cam used the selling price as the whole.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Profit or loss?'], [4, 'Credits and debits'], [9, 'Percentage profit'], [14, 'Plan ahead']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Profit is money in less money out, and percentage profit is a percentage of the cost.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('−$30') + '<span>Profit = money in − money out. A negative result is a loss: ' + mx('$120 − $150 = −$30') + '.</span></li>' +
    '<li>' + art('+ −') + '<span>A credit adds to a balance and a debit subtracts. A balance can go below zero.</span></li>' +
    '<li>' + art(fr(90, 150)) + '<span>Percentage profit or loss is a percentage of the cost: $90 on a cost of $150 is 60%.</span></li>' +
    '<li>' + art('%') + '<span>Percentages compare events of different sizes: $20 on $40 (50%) beats $50 on $200 (25%).</span></li></ul>'));
}
