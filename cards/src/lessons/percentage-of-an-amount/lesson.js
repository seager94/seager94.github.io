// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['percentage', 'estimate'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const commas = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
// Money is kept in cents so that $4.50 + $2.25 is exact.
const dollars = c => '$' + (c % 100 === 0 ? commas(c / 100) : (c / 100).toFixed(2));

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

// A whole-number answer. pre: a symbol shown in front of the box, such as $.
function makeAnswer(host, label, ctx, pre) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pc-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="6"></span></div>');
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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pc-box"><span class="m">$</span>' +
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
// o: { total: the whole amount (cents, or a count), fmt: amount -> text, lo, hi: the percentages at the two ends (default 0 and 100),
//      step: a tick every `step` per cent (default 10),
//      pieces: [{ pct, lab, off }] pieces from the left end, each with a label inside; off = not shaded,
//      top: text above the shaded part ('?' is blue), ends: false hides the amount at the right-hand end, noPct: true hides the shaded percentage,
//      marks: [{ pct, lab: text inside the bar beside a heavy line, top: text above, bot: text below }] }
function barG(o, y0) {
  const lo = o.lo || 0, hi = o.hi == null ? 100 : o.hi, step = o.step || 10;
  const X = p => 30 + (p - lo) / (hi - lo) * 420, y = y0 + 40, H = 42;
  let s = '<rect class="pc-bg" x="30" y="' + y + '" width="420" height="' + H + '"/>', at = lo, on = lo, lines = '';
  (o.pieces || []).forEach(pc => {
    const x0 = X(at), x1 = X(at + pc.pct);
    if (!pc.off) { s += '<rect class="pc-on" x="' + x0.toFixed(2) + '" y="' + y + '" width="' + (x1 - x0).toFixed(2) + '" height="' + H + '"/>'; on = at + pc.pct; }
    if (pc.lab && x1 - x0 >= pc.lab.length * 6.6 + 5) s += '<text class="pc-in' + (pc.off ? ' off' : '') + '" x="' + ((x0 + x1) / 2).toFixed(2) + '" y="' + (y + H / 2 + 4.5) + '" text-anchor="middle">' + pc.lab + '</text>';
    at += pc.pct;
    if (at < hi && !pc.off) lines += '<line class="pc-pb" x1="' + x1.toFixed(2) + '" y1="' + y + '" x2="' + x1.toFixed(2) + '" y2="' + (y + H) + '"/>';
  });
  for (let p = lo + step; p < hi; p += step) s += '<line class="pc-t" x1="' + X(p).toFixed(2) + '" y1="' + y + '" x2="' + X(p).toFixed(2) + '" y2="' + (y + H) + '"/>';
  s += lines + '<rect class="pc-o" x="30" y="' + y + '" width="420" height="' + H + '" rx="3"/>';
  (o.marks || []).forEach(m => {
    const x = X(m.pct).toFixed(2);
    if (m.lab != null) s += '<line class="pc-mk" x1="' + x + '" y1="' + (y - 3) + '" x2="' + x + '" y2="' + (y + H + 3) + '"/>' + (m.lab ? '<text class="pc-in mk" x="' + (+x + 4) + '" y="' + (y + H / 2 + 4.5) + '">' + m.lab + '</text>' : '');
    if (m.top) s += '<line class="pc-tk" x1="' + x + '" y1="' + (y - 6) + '" x2="' + x + '" y2="' + y + '"/><text class="pc-al g" x="' + x + '" y="' + (y - 10) + '" text-anchor="middle">' + m.top + '</text>';
    if (m.bot) s += '<line class="pc-tk" x1="' + x + '" y1="' + (y + H) + '" x2="' + x + '" y2="' + (y + H + 6) + '"/><text class="pc-pl" x="' + x + '" y="' + (y + H + 19) + '" text-anchor="middle">' + m.bot + '</text>';
  });
  s += '<text class="pc-pl" x="30" y="' + (y + H + 19) + '" text-anchor="middle">' + lo + '%</text><text class="pc-pl" x="450" y="' + (y + H + 19) + '" text-anchor="middle">' + hi + '%</text>';
  if (on > lo && on < hi && !o.noPct) s += '<text class="pc-pl b" x="' + X(on).toFixed(2) + '" y="' + (y + H + 19) + '" text-anchor="middle">' + on + '%</text>';
  if (o.ends !== false) s += '<text class="pc-al" x="452" y="' + (y - 10) + '" text-anchor="end">' + o.fmt(o.total * hi / 100) + '</text>';
  if (o.top && on > lo) {
    const a = X(lo), b = X(on), cx = Math.max((a + b) / 2, 30 + String(o.top).length * 4);
    s += '<path class="pc-br" d="M' + (a + 1).toFixed(2) + ' ' + (y - 3) + 'v-4H' + (b - 1).toFixed(2) + 'v4"/>' +
      '<text class="pc-al' + (o.top === '?' ? ' q' : '') + '" x="' + cx.toFixed(2) + '" y="' + (y - 12) + '" text-anchor="middle">' + o.top + '</text>';
  }
  return s;
}
const barSay = o => 'A bar for ' + (o.total ? o.fmt(o.total) : 'an amount') + ', marked from ' + (o.lo || 0) + ' per cent to ' + (o.hi == null ? 100 : o.hi) + ' per cent';
const barSvg = o => '<svg class="pc-bar" viewBox="0 0 480 108" role="img" aria-label="' + barSay(o) + '">' + barG(o, 0) + '</svg>';
// Two bars: the whole amount, and its first 10% zoomed in underneath.
const zoomSvg = (m, z) => '<svg class="pc-bar pc-zoom" viewBox="0 0 480 226" role="img" aria-label="' + barSay(m) + '. A second bar zooms in on the first 10 per cent.">' + barG(m, 0) +
  '<path class="pc-zl" d="M30 106V130M72 106L450 130"/>' + barG(z, 118) + '</svg>';
const barPic = o => '<div class="pc-barbox">' + barSvg(o) + '</div>';
const zoomPic = (m, z) => '<div class="pc-barbox">' + zoomSvg(m, z) + '</div>';

// A bar (or a bar with its zoom) on a card: set() changes what it shows.
function makeBar(host, o, z) {
  const box = h('<div class="pc-barbox"></div>');
  const draw = () => { box.innerHTML = z ? zoomSvg(o, z) : barSvg(o); };
  draw();
  host.append(box);
  return {
    set(o2, z2) { o = Object.assign({}, o, o2); if (z2) z = Object.assign({}, z, z2); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); }
  };
}

// A bar the student builds: each tap on a piece button adds that percentage to the shaded part. Only percentages show until the card is answered.
// o: bar options plus build: [10, 5, 1]
function makeBuilder(host, o, onchange) {
  const box = h('<div class="pc-build"><div class="pc-barbox"></div><div class="pc-btns" role="group" aria-label="Pieces to add"></div></div>');
  const barBox = $('.pc-barbox', box), row = $('.pc-btns', box);
  let pieces = [], locked = false, shown = null;
  const sum = () => pieces.reduce((a, b) => a + b, 0);
  const adds = o.build.map(p => {
    const b = h('<button type="button" class="pc-add">+ ' + p + '%</button>');
    b.onclick = () => { if (locked || sum() + p > 100) return; pieces.push(p); change(); };
    row.append(b);
    return b;
  });
  const undo = h('<button type="button" class="pc-undo">Undo</button>');
  undo.onclick = () => { if (locked || !pieces.length) return; pieces.pop(); change(); };
  row.append(undo);
  function draw() {
    barBox.innerHTML = barSvg(Object.assign({}, o, {
      pieces: pieces.map(p => ({ pct: p, lab: shown ? shown.lab(p) : p + '%' })),
      top: shown ? shown.top : (pieces.length ? '?' : '')
    }));
    adds.forEach((b, i) => { b.disabled = locked || sum() + o.build[i] > 100; });
    undo.disabled = locked || !pieces.length;
  }
  function change() { box.classList.remove('bad', 'good'); draw(); if (onchange) onchange(); }
  draw();
  host.append(box);
  return {
    pct: sum,
    set(arr) { pieces = arr.slice(); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    // After the answer: lab(pct) gives the amount written on each piece, top the total above them.
    reveal(lab, top) { locked = true; shown = { lab, top }; draw(); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
const B80 = { total: 8000, fmt: dollars };                         // the $80 hoodie, jacket and order
const B45 = { total: 4500, fmt: dollars };                         // the $45 café bill
const STU = { total: 300, fmt: v => v + ' students' };
const Z10 = { lo: 0, hi: 10, step: 1 };                            // the zoomed bar: the first 10%, one tick for each 1%
const HALF = { lo: 0, hi: 10, step: 5 };                           // the first 10% only, with one tick at 5%
const TKT = { total: 15000, fmt: dollars };                        // the $150 ticket
const NOT_DOLLARS = (p, what) => p + '% does not mean $' + p + '. It means ' + p + ' out of every 100, so it depends on ' + what + '.';

const cards = [

/* 1 */ {
  prompt: 'A hoodie costs $80. The sign says 10% off. How many dollars come off the price?',
  sub: 'Sale signs, deposits and surcharges are all a percentage of an amount.',
  why: () => whyBox(barPic(Object.assign({ pieces: [{ pct: 10, lab: '$8' }].concat(rep(9, { pct: 10, lab: '$8', off: true })) }, B80)), 26, [
    '100% is the whole $80. The bar is cut into 10 equal parts, and each part is 10%.',
    mx('$80 ÷ 10 = $8') + ', so 10% of $80 is $8.'
  ]),
  then: {
    prompt: 'On the next rack, an $80 jacket is 30% off. How many dollars come off its price?',
    why: () => whyBox(barPic(Object.assign({ pieces: rep(3, { pct: 10, lab: '$8' }), top: '$24' }, B80)), 26, [
      '30% is 10% + 10% + 10%.',
      'Each 10% of $80 is $8, so 30% of $80 is ' + mx('3 × $8 = $24') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      bar.mark('');
      bar.set({ pieces: [{ pct: 10, lab: '$8' }, { pct: 10 }, { pct: 10 }], top: '?' });
      const ans = makeAnswer(ctl, 'Dollars off:', ctx, '$');
      return {
        check() {
          const v = ans.value();
          if (v === 24) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 30) return NOT_DOLLARS(30, 'the price');
          if (v === 8) return '$8 is 10%. 30% is three of those parts.';
          if (v === 11) return '11 is 8 + 3. 30% is three lots of 10%, so it is three lots of $8.';
          if (v === 56) return '$56 is the price after the saving. The question asks how many dollars come off.';
          if (v === 240) return 'That is more than the jacket costs. 30% is three lots of 10%, not three lots of $80.';
          if (v === 50) return '$50 is 80 − 30. The percentage is not taken away as dollars.';
          return '30% is three lots of 10%, and you know 10% of $80.';
        },
        win: () => '$24. 30% is three lots of 10%: ' + mx('3 × $8 = $24') + '.',
        won() { ans.mark('good'); ans.lock(); bar.set({ pieces: rep(3, { pct: 10, lab: '$8' }), top: '$24' }); bar.mark('good'); },
        solve() { ans.set(24); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 10 }], top: '?' }, B80));
    const ans = makeAnswer(ctl, 'Dollars off:', ctx, '$');
    return {
      bar,
      check() {
        const v = ans.value();
        if (v === 8) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 10) return '10% does not mean $10. It means 10 out of every 100, which is one tenth of the price. The bar is cut into 10 equal parts.';
        if (v === 70) return '$70 is 80 − 10. The percentage is not taken away as dollars: 10% is one of the 10 equal parts of the bar.';
        if (v === 72) return '$72 is the price after the saving. The question asks how many dollars come off.';
        if (v === 800) return 'You multiplied by 10. 10% is one of ten equal parts, so the amount is smaller than $80.';
        return 'The bar is the whole $80, cut into 10 equal parts. How many dollars is one part?';
      },
      win: () => '$8. 10% is one tenth of the amount: ' + mx('$80 ÷ 10 = $8') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ top: '$8' }); bar.mark('good'); },
      solve() { ans.set(8); },
      recap: () => '10% of $80 is $8.'
    };
  }
},

/* 2 */ {
  prompt: 'A shop asks for a 5% deposit on an $80 order. How many dollars is the deposit?',
  sub: 'This bar is only the first 10% of the $80, which you found was $8.',
  why: () => whyBox(barPic(Object.assign({ pieces: [{ pct: 5, lab: '$4' }, { pct: 5, lab: '$4', off: true }], top: '$4' }, B80, HALF)), 26, [
    '10% of $80 is ' + mx('$80 ÷ 10 = $8') + '.',
    '5% is half of 10%, so 5% of $80 is ' + mx('$8 ÷ 2 = $4') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 5 }], top: '?' }, B80, HALF));
    const ans = makeAnswer(ctl, 'Deposit:', ctx, '$');
    return {
      check() {
        const v = ans.value();
        if (v === 4) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 16) return 'You divided by 5. One fifth of the amount is 20%, not 5%. Look at the bar: 5% is half of 10%.';
        if (v === 8) return '$8 is 10%. 5% is half of that.';
        if (v === 5) return NOT_DOLLARS(5, 'the order');
        if (v === 40) return '$40 is half of the whole $80, which is 50%. 5% is half of 10%.';
        if (v === 75) return '$75 is 80 − 5. The percentage is not taken away as dollars.';
        return '5% is half of 10%, and 10% of $80 is $8.';
      },
      win: () => '$4. 5% is half of 10%: ' + mx('$8 ÷ 2 = $4') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ top: '$4' }); bar.mark('good'); },
      solve() { ans.set(4); }
    };
  }
},

/* 3 */ {
  prompt: 'Another shop asks for a 15% deposit on the same $80 order. Build 15% on the bar, then type the deposit.',
  sub: 'Tap a piece to add it to the bar.',
  why: () => whyBox(barPic(Object.assign({ pieces: [{ pct: 10, lab: '$8' }, { pct: 5, lab: '$4' }], top: '$12' }, B80)), 26, [
    '15% is 10% + 5%.',
    '10% of $80 is $8 and 5% is $4. ' + mx('$8 + $4 = $12') + ', so 15% of $80 is $12.'
  ]),
  build(stage, ctl, ctx) {
    let ans = null;
    const bar = makeBuilder(stage, Object.assign({ build: [10, 5] }, B80), () => ctx.touch(!isNaN(ans.value())));
    ans = makeAnswer(ctl, 'Deposit:', ctx, '$');
    return {
      check() {
        if (bar.pct() !== 15) { bar.mark('bad'); return 'First build 15% on the bar. Use the 10% and 5% pieces until the bar shows 15%.'; }
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 15) return NOT_DOLLARS(15, 'the order');
        if (v === 8) return '$8 is only the 10% piece. Add the amount for the 5% piece.';
        if (v === 4) return '$4 is only the 5% piece. Add the amount for the 10% piece.';
        if (v === 13) return '13 is 8 + 5. The second piece is 5% of $80, which is not $5.';
        if (v === 95 || v === 65) return 'The deposit is part of the $80, not $15 more or less than it. Add the amounts for the pieces you built.';
        if (v === 5 || v === 6) return 'Dividing 80 by 15 does not find 15%. Add the amounts for the pieces you built.';
        return 'Add the amounts for your pieces: 10% of $80, and 5% of $80.';
      },
      win: () => '$12. 10% is $8 and 5% is $4: ' + mx('$8 + $4 = $12') + '.',
      won() { ans.mark('good'); ans.lock(); bar.reveal(p => dollars(80 * p), '$12'); bar.mark('good'); },
      solve() { bar.set([10, 5]); ans.set(12); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Per cent</b> means out of 100. <b>10%</b> is one tenth of an amount: divide by 10.',
  sub: 'Other percentages can be built from 10%. 5% is half of it, and 30% is three lots of it.',
  show(stage) { stage.append(h(barPic(Object.assign({ pieces: [{ pct: 10, lab: '$8' }].concat(rep(9, { pct: 10, lab: '$8', off: true })) }, B80)))); }
},

/* 4 */ {
  prompt: 'A school has 300 students. 1% of them are away today. How many students is that?',
  sub: 'The second bar zooms in on the first 10% of the school.',
  why: () => whyBox(zoomPic(Object.assign({ pieces: [{ pct: 10 }] }, STU), Object.assign({ pieces: [{ pct: 1, lab: '3' }].concat(rep(9, { pct: 1, lab: '3', off: true })) }, STU, Z10)), 23, [
    '10% of 300 is ' + mx('300 ÷ 10 = 30') + '. Cut that into 10 equal parts to get 1%: ' + mx('30 ÷ 10 = 3') + '.',
    'Dividing by 10 twice is the same as dividing by 100: ' + mx('300 ÷ 100 = 3') + '.'
  ]),
  then: {
    prompt: '7% of the 300 students ride a bike to school. How many students is that?',
    why: () => whyBox(zoomPic(Object.assign({ pieces: [{ pct: 10 }] }, STU), Object.assign({ pieces: rep(7, { pct: 1, lab: '3' }), top: '21' }, STU, Z10)), 23, [
      '1% of 300 is 3 students.',
      '7% is seven lots of 1%: ' + mx('7 × 3 = 21') + ' students.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      bar.mark('');
      bar.set({}, { pieces: [{ pct: 1, lab: '3' }].concat(rep(6, { pct: 1 })), top: '?' });
      const ans = makeAnswer(ctl, 'Students who ride:', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 21) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          if (v === 7) return '7% does not mean 7 students. It means 7 out of every 100, and this school has 3 hundreds.';
          if (v === 3) return '3 students is 1%. 7% is seven of those parts.';
          if (v === 210) return '210 students is 70%: seven lots of 10%. You need seven lots of 1%.';
          if (v === 10) return '10 is 7 + 3. 7% is seven lots of 1%, so multiply.';
          if (v === 42 || v === 43) return 'You divided 300 by 7. That finds how many 7s fit in 300. 7% means 7 hundredths: seven lots of 1%.';
          if (v === 30) return '30 students is 10%. 7% is less than that.';
          return '7% is seven lots of 1%, and 1% of 300 is 3.';
        },
        win: () => '21 students. 7% is seven lots of 1%: ' + mx('7 × 3 = 21') + '.',
        won() { ans.mark('good'); ans.lock(); bar.set({}, { pieces: rep(7, { pct: 1, lab: '3' }), top: '21' }); bar.mark('good'); },
        solve() { ans.set(21); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 10 }] }, STU), Object.assign({ pieces: [{ pct: 1 }], top: '?' }, STU, Z10));
    const ans = makeAnswer(ctl, 'Students away:', ctx);
    return {
      bar,
      check() {
        const v = ans.value();
        if (v === 3) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 30) return '30 students is 10%. 1% is one tenth of that: look at the zoomed bar.';
        if (v === 300) return 'That is every student, which is 100%.';
        if (v === 299) return '299 is 300 − 1. 1% is not 1 student: it is 1 out of every 100.';
        if (v === 1) return '1% does not mean 1 student. It means 1 out of every 100 students, and this school has 300.';
        if (v === 100) return '100 is 300 ÷ 3. 1% means one hundredth, so divide by 100.';
        return '1% is one hundredth of the amount. Divide the 300 students into 100 equal parts.';
      },
      win: () => '3 students. 1% is one hundredth of the amount: ' + mx('300 ÷ 100 = 3') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({}, { top: '3' }); bar.mark('good'); },
      solve() { ans.set(3); },
      recap: () => '1% of 300 students is 3 students.'
    };
  }
},

/* 5 */ {
  prompt: 'A phone plan costs $200 a year, and 23% of that pays for data. How many dollars is that?',
  why: () => whyBox(barPic({ total: 20000, fmt: dollars, pieces: [{ pct: 10, lab: '$20' }, { pct: 10, lab: '$20' }, { pct: 1 }, { pct: 1 }, { pct: 1 }], top: '$46', marks: [{ pct: 50, top: '$100' }] }), 26, [
    '1% of $200 is ' + mx('$200 ÷ 100 = $2') + '.',
    '23% is 23 lots of 1%: ' + mx('23 × $2 = $46') + '. Check with the pieces: ' + mx('$20 + $20 + $6 = $46') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, { total: 20000, fmt: dollars, pieces: [{ pct: 23 }], top: '?', marks: [{ pct: 50, top: '$100' }] });
    const ans = makeAnswer(ctl, 'Data:', ctx, '$');
    return {
      check() {
        const v = ans.value();
        if (v === 46) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 23) return '23% of $100 would be $23. This plan costs $200, which is two lots of $100.';
        if (v === 2) return '$2 is 1%. 23% is 23 of those.';
        if (v === 20) return '$20 is 10%. Build 23% from 10% amounts and 1% amounts.';
        if (v === 177) return '$177 is 200 − 23. The percentage is not taken away as dollars.';
        if (v === 8 || v === 9) return 'You divided 200 by 23. That finds how many 23s fit in 200. Find 1% first, then take 23 lots of it.';
        if (v === 4600) return 'You multiplied 23 by 200 but did not divide by 100. That is more than the whole plan costs.';
        if (v === 43) return '43 is 20 + 23. 23% is two lots of 10% and three lots of 1%.';
        return 'Find 1% of $200 first, then take 23 lots of it.';
      },
      win: () => '$46. 1% of $200 is $2, so 23% is ' + mx('23 × $2 = $46') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ pieces: [{ pct: 10, lab: '$20' }, { pct: 10, lab: '$20' }, { pct: 1 }, { pct: 1 }, { pct: 1 }], top: '$46' }); bar.mark('good'); },
      solve() { ans.set(46); }
    };
  }
},

/* 6 */ {
  prompt: 'A café adds a 10% surcharge on Sundays. Your bill is $45. How much is the surcharge?',
  sub: 'Type dollars and cents, like 3.20.',
  why: () => whyBox(barPic(Object.assign({ pieces: [{ pct: 10, lab: '$4.50' }].concat(rep(9, { pct: 10, lab: '$4.50', off: true })) }, B45)), 26, [
    'The whole $45 is cut into 10 equal parts, and each part is 10%.',
    mx('$45 ÷ 10 = $4.50') + '. Dividing by 10 moves each digit one place to the right.'
  ]),
  then: {
    prompt: 'On public holidays the surcharge is 15%. How much is that on the same $45 bill?',
    why: () => whyBox(barPic(Object.assign({ pieces: [{ pct: 10, lab: '$4.50' }, { pct: 5 }], top: '$6.75' }, B45)), 26, [
      '5% is half of 10%: ' + mx('$4.50 ÷ 2 = $2.25') + '.',
      mx('$4.50 + $2.25 = $6.75') + ', so 15% of $45 is $6.75.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bar = p1.bar;
      bar.mark('');
      bar.set({ pieces: [{ pct: 10, lab: '$4.50' }, { pct: 5 }], top: '?' });
      const ans = makeMoney(ctl, 'Surcharge:', ctx);
      return {
        check() {
          const c = ans.cents();
          if (c === 675) return true;
          ans.mark('bad');
          if (isNaN(c)) return MONEY;
          if (c === 450) return '$4.50 is 10%. Add 5% more to make 15%.';
          if (c === 225) return '$2.25 is the 5% part. Add it to the 10% part.';
          if (c === 1500) return NOT_DOLLARS(15, 'the bill');
          if (c === 300) return 'You divided 45 by 15. That finds how many 15s fit in 45. 15% is 10% plus 5%.';
          if (c === 900) return '$9 is 45 ÷ 5, which is 20% of the bill. 15% is 10% plus 5%.';
          if (c === 650 || c === 700) return 'Close. 5% is exactly half of $4.50, so keep the cents.';
          if (c === 5175) return '$51.75 is the bill with the surcharge added. The question asks for the surcharge alone.';
          return '15% is 10% plus 5%. Halve the 10% amount to get 5%, then add the two.';
        },
        win: () => '$6.75. 10% is $4.50 and 5% is half of that, $2.25: ' + mx('$4.50 + $2.25 = $6.75') + '.',
        won() { ans.mark('good'); ans.lock(); bar.set({ top: '$6.75' }); bar.mark('good'); },
        solve() { ans.set(675); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 10 }], top: '?' }, B45));
    const ans = makeMoney(ctl, 'Surcharge:', ctx);
    return {
      bar,
      check() {
        const c = ans.cents();
        if (c === 450) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 4500) return '$45 is the whole bill. 10% is one tenth of it.';
        if (c === 1000) return NOT_DOLLARS(10, 'the bill');
        if (c === 45) return '$0.45 is 1% of the bill: that is dividing by 100. For 10%, divide by 10.';
        if (c === 400 || c === 500) return 'Close, but keep the cents. $45 ÷ 10 is not a whole number of dollars.';
        if (c === 3500) return '$35 is 45 − 10. The percentage is not taken away as dollars.';
        if (c === 45000) return 'You multiplied by 10. The surcharge is one tenth of the bill, so divide.';
        if (c === 4950) return '$49.50 is the bill with the surcharge added. The question asks for the surcharge alone.';
        return 'The bar is the whole $45, cut into 10 equal parts. How much is one part?';
      },
      win: () => '$4.50. 10% is one tenth of the amount: ' + mx('$45 ÷ 10 = $4.50') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({ top: '$4.50' }); bar.mark('good'); },
      solve() { ans.set(450); },
      recap: () => '10% of $45 is $4.50.'
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To find any percentage of an amount, find <b>1%</b> by dividing by 100, then multiply. Or build it from 10%, 5% and 1%.',
  sub: '23% of $200: 1% is $2, so 23% is 23 × $2 = $46.',
  show(stage) { stage.append(h(barPic({ total: 20000, fmt: dollars, pieces: [{ pct: 10, lab: '$20' }, { pct: 10, lab: '$20' }, { pct: 1 }, { pct: 1 }, { pct: 1 }], top: '$46' }))); }
},

/* 7 */ {
  prompt: 'Leo says 20% of $60 is $3, because 60 ÷ 20 = 3. What is 20% of $60?',
  sub: 'The dark line on the bar shows where Leo’s $3 reaches.',
  why: () => whyBox(barPic({ total: 6000, fmt: dollars, pieces: [{ pct: 5, lab: '$3' }, { pct: 5, lab: '$3' }, { pct: 10, lab: '$6' }], top: '$12', marks: [{ pct: 5, lab: '' }] }), 26, [
    mx('60 ÷ 20 = 3') + ' splits $60 into 20 equal parts. One of those parts is 5% of the bar, not 20%.',
    '20% is two lots of 10%: ' + mx('2 × $6 = $12') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, { total: 6000, fmt: dollars, pieces: [{ pct: 20 }], top: '?', marks: [{ pct: 5, lab: '$3' }] });
    const ans = makeAnswer(ctl, '20% of $60:', ctx, '$');
    return {
      check() {
        const v = ans.value();
        if (v === 12) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 3) return 'Look at the bar. $3 only reaches the dark line, a small part of the shaded 20%. Find 10% of $60 first.';
        if (v === 6) return '$6 is 10%. 20% is two of those parts.';
        if (v === 20) return NOT_DOLLARS(20, 'the amount');
        if (v === 40) return '$40 is 60 − 20. The percentage is not taken away as dollars.';
        if (v === 30) return '$30 is half of $60, which is 50%.';
        if (v === 1200) return 'You multiplied 20 by 60 but did not divide by 100. That is more than the whole $60.';
        return 'Find 10% of $60 first. 20% is two lots of it.';
      },
      win: () => '$12. 10% of $60 is $6, so 20% is $12. Dividing by 20 finds one twentieth of the amount, which is 5%, not 20%.',
      won() { ans.mark('good'); ans.lock(); bar.set({ pieces: [{ pct: 5, lab: '$3' }, { pct: 5, lab: '$3' }, { pct: 10, lab: '$6' }], top: '$12', marks: [{ pct: 5, lab: '' }] }); bar.mark('good'); },
      solve() { ans.set(12); }
    };
  }
},

/* 8 */ {
  prompt: 'Without working it out exactly, which is the best estimate for 48% of $612?',
  why: () => whyBox(barPic({ total: 61200, fmt: dollars, pieces: [{ pct: 48 }], top: 'about $300', noPct: true, marks: [{ pct: 50, bot: '50%' }] }), 26, [
    '48% is just under 50%, and 50% is one half.',
    'Half of $612 is $306, so 48% of $612 is a little less: about $300. The exact answer is $293.76.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, { total: 61200, fmt: dollars, pieces: [{ pct: 48 }], top: '?', noPct: true, marks: [{ pct: 50, bot: '50%' }] });
    const ch = makeChoices(ctl, ['About $30', 'About $300', 'About $480', 'About $3,000'], ctx);
    ch.wrap.classList.add('pc-four');
    const why = [
      'About $30 would be 5% of $612. The bar shows that 48% is nearly half of it.',
      '',
      '48 is the percentage, not the dollars. The bar shows that 48% is nearly half of $612.',
      '$3,000 is more than the whole $612. 48% is less than 100%, so the answer must be less than $612.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'About $300. 48% is close to 50%, which is one half, and half of $612 is $306.',
      won() { ch.mark(1, 'good'); ch.lock(); bar.set({ top: 'about $300' }); },
      solve() { ch.set([1]); }
    };
  }
},

/* 9 */ {
  prompt: 'In a survey of 1,200 people, 35% cycle each week. Build 35% on the bar, then type the number of people.',
  why: () => whyBox(barPic({ total: 1200, fmt: v => commas(v) + ' people', pieces: rep(3, { pct: 10, lab: '120' }).concat([{ pct: 5, lab: '60' }]), top: '420' }), 26, [
    '10% of 1,200 is 120, and 5% is half of that, 60.',
    mx('120 + 120 + 120 + 60 = 420') + ' people.'
  ]),
  build(stage, ctl, ctx) {
    let ans = null;
    const bar = makeBuilder(stage, { total: 1200, fmt: v => commas(v) + ' people', build: [10, 5, 1] }, () => ctx.touch(!isNaN(ans.value())));
    ans = makeAnswer(ctl, 'People who cycle:', ctx);
    return {
      check() {
        if (bar.pct() !== 35) { bar.mark('bad'); return 'First build 35% on the bar. Add pieces until the bar shows 35%.'; }
        const v = ans.value();
        if (v === 420) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 35) return '35% does not mean 35 people. It means 35 out of every 100, and the survey has 1,200 people.';
        if (v === 120) return '120 people is one 10% piece. You built more than that.';
        if (v === 360) return '360 people is 30%. Add the amount for the last 5%.';
        if (v === 60) return '60 people is 5% only. Add the amounts for the 10% pieces.';
        if (v === 42) return '42 is 35% of 120. The survey has 1,200 people, so each 10% piece is 120 people.';
        if (v === 34) return 'You divided 1,200 by 35. That finds how many 35s fit in 1,200. Add the amounts for the pieces you built.';
        if (v === 365) return '365 is 360 + 5. The last piece is 5% of 1,200 people, which is not 5 people.';
        if (v === 1165) return '1,165 is 1,200 − 35. The percentage is not taken away as people.';
        return 'Add the amounts for your pieces. Each 10% piece is 1,200 ÷ 10.';
      },
      win: () => '420 people. Three lots of 10% is ' + mx('3 × 120 = 360') + ', and 5% is 60: ' + mx('360 + 60 = 420') + '.',
      won() { ans.mark('good'); ans.lock(); bar.reveal(p => String(12 * p), '420'); bar.mark('good'); },
      solve() { bar.set([10, 10, 10, 5]); ans.set(420); }
    };
  }
},

/* 10 */ {
  prompt: 'A ticket site adds a 6% booking fee to a $150 concert ticket. How much is the fee?',
  sub: 'Type dollars and cents if you need them.',
  why: () => whyBox(zoomPic(Object.assign({ pieces: [{ pct: 10 }] }, TKT), Object.assign({ pieces: rep(6, { pct: 1, lab: '$1.50' }), top: '$9' }, TKT, Z10)), 23, [
    '1% of $150 is ' + mx('$150 ÷ 100 = $1.50') + '.',
    '6% is six lots of 1%: ' + mx('6 × $1.50 = $9') + '.'
  ]),
  build(stage, ctl, ctx) {
    const bar = makeBar(stage, Object.assign({ pieces: [{ pct: 10 }] }, TKT), Object.assign({ pieces: [{ pct: 6 }], top: '?', ends: false }, TKT, Z10));
    const ans = makeMoney(ctl, 'Booking fee:', ctx);
    return {
      check() {
        const c = ans.cents();
        if (c === 900) return true;
        ans.mark('bad');
        if (isNaN(c)) return MONEY;
        if (c === 600) return NOT_DOLLARS(6, 'the ticket price');
        if (c === 1500) return '$15 is 10%. 6% is less than that.';
        if (c === 150) return '$1.50 is 1%. 6% is six lots of that.';
        if (c === 2500) return 'You divided 150 by 6. That finds one sixth of the price. 6% means 6 hundredths: find 1% first.';
        if (c === 9000) return '$90 is 60%: six lots of 10%. You need six lots of 1%.';
        if (c === 14400) return '$144 is 150 − 6. The percentage is not taken away as dollars.';
        if (c === 15900) return '$159 is the ticket with the fee added. The question asks for the fee alone.';
        if (c === 750) return '$7.50 is 5%. Add 1% more.';
        return 'Find 1% of $150 by dividing by 100. Then take six lots of it.';
      },
      win: () => '$9. 1% of $150 is $1.50, and ' + mx('6 × $1.50 = $9') + '.',
      won() { ans.mark('good'); ans.lock(); bar.set({}, { pieces: rep(6, { pct: 1, lab: '$1.50' }), top: '$9', ends: true }); bar.mark('good'); },
      solve() { ans.set(900); }
    };
  }
},

/* 11 */ {
  prompt: 'Which of these always find 25% of an amount? Choose every one that works.',
  why: () => whyBox(barPic({ total: 10000, fmt: dollars, pieces: [{ pct: 10, lab: '$10' }, { pct: 10, lab: '$10' }, { pct: 5, lab: '$5' }], top: '$25' }), 26, [
    'Test each one on $100, where 25% is $25: ' + mx('100 ÷ 4 = 25') + ', ' + mx('100 ÷ 100 × 25 = 25') + ' and ' + mx('10 + 10 + 5 = 25') + '.',
    mx('100 ÷ 25 = 4') + ' gives $4, which is 4% of $100. Dividing by the percentage does not find the percentage.'
  ]),
  build(stage, ctl, ctx) {
    makeBar(stage, { total: 0, fmt: () => '', ends: false, pieces: [{ pct: 25 }], top: '?' });
    const ch = makeChoices(ctl, ['Divide by 4', 'Divide by 25', 'Divide by 100, then multiply by 25', 'Find 10%, double it, then add 5%'], ctx, true);
    return {
      check() {
        const s = ch.sel();
        if (s.length === 3 && !s.includes(1)) return true;
        if (s.includes(1)) { ch.mark(1, 'bad'); return 'Dividing by 25 finds one twenty-fifth of the amount. Test it on $100, where 25% is $25: what is 100 ÷ 25?'; }
        return 'There is another one that works. Test each method on $100, where 25% is $25.';
      },
      win: () => 'Three of them work. 25% is one quarter, it is 25 lots of 1%, and it is 10% + 10% + 5%.',
      won() { [0, 2, 3].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 2, 3]); }
    };
  }
},

/* 12 */ {
  prompt: 'Three students find 20% of $45. Agree or disagree with each one.',
  why: () => whyBox(barPic(Object.assign({ pieces: rep(2, { pct: 10, lab: '$4.50' }), top: '$9' }, B45)), 26, [
    '20% is two lots of 10%: ' + mx('2 × $4.50 = $9') + '. It is also 20 lots of 1%: ' + mx('20 × $0.45 = $9') + '.',
    mx('45 ÷ 20 = 2.25') + ' is one twentieth of $45, which is 5% of it.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“10% of $45 is $4.50, so 20% is $9.”', agree: true,
        hint: 'Is 20% the same as two lots of 10%?', why: 'Two lots of 10%: 2 × $4.50 = $9.' },
      { who: who[1], say: '“45 ÷ 20 = 2.25, so 20% is $2.25.”', agree: false,
        hint: 'Dividing by 20 splits $45 into 20 equal parts. What percentage is one of those parts?', why: 'Dividing by 20 finds one twentieth, which is 5%, not 20%.' },
      { who: who[2], say: '“1% of $45 is $0.45, and 20 × $0.45 = $9.”', agree: true,
        hint: 'Is 20% the same as 20 lots of 1%?', why: '20 lots of 1%: 20 × $0.45 = $9.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ava and Cam both get $9: build from 10%, or from 1%. Ben divided by the percentage, which finds 5% here.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, '10% first'], [4, '1% and any percentage'], [8, 'Does it make sense?'], [13, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A percentage of an amount is that many hundredths of it.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('10%') + '<span>10% is one tenth: divide by 10. 10% of $80 is $8.</span></li>' +
    '<li>' + art('1%') + '<span>1% is one hundredth: divide by 100. 1% of 300 is 3.</span></li>' +
    '<li>' + art('15%') + '<span>Build other percentages from these: 15% is 10% + 5%, and 7% is seven lots of 1%.</span></li>' +
    '<li>' + art('÷ 20') + '<span>Dividing by the percentage does not work. 60 ÷ 20 finds 5% of 60, not 20%. Estimate first to catch it.</span></li></ul>'));
}
