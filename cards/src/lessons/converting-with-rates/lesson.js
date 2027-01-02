// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['exchange rate', 'rate', 'unit rate'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);
const n1 = v => (+v).toFixed(1);
// Money from a number of dollars: $14, $3.50, $1,250.
const money = v => '$' + (Math.round(v * 100) % 100 === 0 ? String(Math.round(v)) : (+v).toFixed(2)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
// The number in a typed answer, or NaN. A currency sign in front ($, A$, € or £), a unit in letters after it, spaces and commas
// are ignored, so A$3.50, $3.50, 3.5 and 3.50 are all read as 3.5, and money is not held to a number of decimal places.
const readNum = s => { s = String(s).trim().replace(/^(a?\$|€|£|¥)\s*/i, '').replace(/[\s,]/g, '').replace(/[a-z²\/]+$/i, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? +s : NaN; };
const same = (v, x) => Math.abs(v - x) < 1e-9;
const near = (v, x) => Math.abs(v - x) < 0.006;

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

// A typed number. pre: text before the box (a dollar sign), post: the unit after it, wide: true for a box that holds a
// seven-digit answer. value() is the number typed (readNum), or NaN.
function makeAnswer(host, label, ctx, pre, post, wide) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cv-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans"' + (wide ? ' class="cv-wide"' : '') + ' type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="10">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => readNum(inp.value),
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';
const MONEY = 'Type the amount as a number, like 3.20.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="cv-wy"><div class="cv-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cv-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- the double number line ---------- */
// Two scales drawn one under the other and kept in step: the first quantity (kilograms, hours) along the top and the
// second (dollars, kilometres) along the bottom. A mark is one place on both scales, joined by a dashed line, so the
// mark at 1 on the top scale shows the unit rate underneath it. Both scales start at 0 and are drawn to scale.
// o: { units: [top, bottom]: a short word at the left-hand end of each scale ('kg', 'cost'),
//      max: the value at the right-hand end of the top scale,
//      marks: [{ at: the value on the top scale, top: its label (at, if not given; a label that starts with ? is an
//                amount still to find on the top scale, drawn blue, and is answered in a box under the picture),
//                bot: the label on the bottom scale: text ('$14'), '' for none, a label that starts with ? for an
//                     amount still to find (blue), or '{}' for a box the student types in }],
//      pre, post: text before and after every box ('$', or a unit), names: a label for each box, for a screen reader,
//      wide: true for boxes that hold five or six digits, say: the description }
// In this lesson the top scale is Australian dollars (or miles) and the bottom scale is the other currency (or kilometres),
// on every card, so that one line is read in both directions: down to multiply, up to divide.
// dblSvg(o) is the picture; dblPic(o) is a still line for a card, a bridge or a Why? panel (a '{}' mark is then drawn
// as a blue ?).
// makeDouble(host, o, ctx) puts the line on a card. vals() lists the numbers typed in its boxes, left to right (NaN for
// anything that is not a number); mark(c) colours the boxes 'bad' or 'good'; set(list) fills them; lock() ends typing;
// update(o2) draws a different line (for example with a box turned into its value, or a new box further along).
const DBL = { W: 350, H: 102, L: 52, R: 312, y1: 32, y2: 72 };
const dblX = (o, at) => DBL.L + at / o.max * (DBL.R - DBL.L);
function dblSvg(o, live) {
  const g = DBL, x0 = dblX(o, 0), x1 = dblX(o, o.max);
  const ln = (cls, xa, ya, xb, yb) => '<line class="' + cls + '" x1="' + n1(xa) + '" y1="' + ya + '" x2="' + n1(xb) + '" y2="' + yb + '"/>';
  let s = ln('cv-ln', x0, g.y1, x1, g.y1) + ln('cv-ln', x0, g.y2, x1, g.y2) +
    '<text class="cv-u" x="' + (g.L - 12) + '" y="' + (g.y1 + 5) + '" text-anchor="end">' + o.units[0] + '</text><text class="cv-u" x="' + (g.L - 12) + '" y="' + (g.y2 + 5) + '" text-anchor="end">' + o.units[1] + '</text>';
  let dots = '';
  o.marks.forEach(m => {
    const x = dblX(o, m.at), bot = m.bot == null ? '' : String(m.bot), ask = bot === '{}' || bot[0] === '?';
    s += ln('cv-tie', x, g.y1, x, g.y2) + ln('cv-tk', x, g.y1 - 6, x, g.y1 + 6) + ln('cv-tk', x, g.y2 - 6, x, g.y2 + 6);
    if (bot) dots += '<circle class="cv-dot' + (ask ? ' q' : '') + '" cx="' + n1(x) + '" cy="' + g.y2 + '" r="4.5"/>';      // a dot where the amount is given or asked for
    const top = String(m.top == null ? m.at : m.top), askTop = top[0] === '?';
    if (askTop) dots += '<circle class="cv-dot q" cx="' + n1(x) + '" cy="' + g.y1 + '" r="4.5"/>';
    s += '<text class="cv-t' + (askTop ? ' q' : '') + '" x="' + n1(x) + '" y="' + (g.y1 - 13) + '" text-anchor="middle">' + top + '</text>';
    const t = bot === '{}' ? (live ? '' : '?') : bot;
    // the label under 0 ends at its mark, to leave room for a box at the next mark
    if (t) s += '<text class="cv-t' + (ask ? ' q' : '') + '" x="' + n1(m.at === 0 ? x + 6 : x) + '" y="' + (g.y2 + 23) + '" text-anchor="' + (m.at === 0 ? 'end' : 'middle') + '">' + t + '</text>';
  });
  return '<svg class="cv-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + (o.say || 'A double number line') + '">' + s + dots + '</svg>';
}
const dblPic = o => '<div class="cv-dbl still">' + dblSvg(o, false) + '</div>';
function makeDouble(host, o, ctx) {
  const box = h('<div class="cv-dbl"></div>');
  let inps = [];
  function draw(o2) {
    o = o2;
    let k = 0;
    box.innerHTML = dblSvg(o, true) + o.marks.filter(m => m.bot === '{}').map(m => '<span class="cv-in' + (o.wide ? ' wide' : '') + '" style="left:' + (dblX(o, m.at) / DBL.W * 100).toFixed(2) + '%">' + (o.pre ? '<span class="m">' + o.pre + '</span>' : '') +
      '<input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8" aria-label="' + ((o.names || [])[k++] || 'Box') + '">' + (o.post ? '<span>' + o.post + '</span>' : '') + '</span>').join('');
    box.classList.toggle('still', !o.marks.some(m => m.bot === '{}'));
    inps = [...box.querySelectorAll('input')];
    inps.forEach(inp => {
      inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
    });
  }
  draw(o);
  host.append(box);
  return {
    vals: () => inps.map(n => readNum(n.value)),
    mark: c => inps.forEach(n => { n.classList.remove('bad', 'good'); if (c) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; }),
    update: draw
  };
}

/* ---------- other pictures ---------- */
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const box = h('<div class="cv-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}
// A table written across the page: rows is [[name, [cell, ...]], ...]. A cell that starts with ? is the one to find (blue).
const tblPic = rows => '<div class="cv-tb"><table class="cv-tbl">' + rows.map(r => '<tr><th>' + r[0] + '</th>' + r[1].map(v => String(v)[0] === '?' ? '<td class="ask">' + v + '</td>' : '<td>' + v + '</td>').join('') + '</tr>').join('') + '</table></div>';
// A table with boxes to type in, written across the page: rows is [[name, [cell, ...]], ...], and a cell '{}' is a box.
// names: a label for each box, in the order the boxes come (row by row), for a screen reader.
// vals() lists the numbers typed (NaN for anything that is not a number); markAt(i, c) colours box i 'bad' or 'good'
// ('' clears it); set(list) fills the boxes; lock() ends typing.
function makeFill(host, rows, ctx, names) {
  let k = 0;
  const box = h('<div class="cv-tb"><table class="cv-tbl cv-fill">' + rows.map(r => '<tr><th>' + r[0] + '</th>' + r[1].map(v => v === '{}'
    ? '<td class="ask"><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8" aria-label="' + (names[k++] || 'Box') + '"></td>'
    : '<td>' + v + '</td>').join('') + '</tr>').join('') + '</table></div>');
  const inps = [...box.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(box);
  return {
    vals: () => inps.map(n => readNum(n.value)),
    markAt(i, c) { inps[i].classList.remove('bad', 'good'); if (c) inps[i].classList.add(c); },
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

/* ---------- cards ---------- */
// A card answered in a box on the double number line, or one part of a two-part card (part 2 redraws part 1's line).
// q: { o: the line, with one '{}' mark, ans, money: true for a dollar amount, fb(v): feedback for one wrong value,
//      hint: feedback for any other, win, done: the line to show once the answer is right, recap }
const lined = q => (stage, ctl, ctx, p1) => {
  const dl = p1 ? p1.dl : makeDouble(stage, q.o, ctx);
  if (p1) dl.update(q.o);
  return Object.assign({
    dl,
    check() {
      const v = dl.vals()[0];
      if (isNaN(v)) { dl.mark('bad'); return q.money ? MONEY : NUM; }
      if (same(v, q.ans)) return true;
      dl.mark('bad');
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { dl.mark('good'); dl.lock(); if (q.done) dl.update(q.done); },
    solve() { dl.set([q.money && Math.round(q.ans * 100) % 100 ? q.ans.toFixed(2) : String(q.ans)]); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A card with a box under the picture, or one part of a two-part card. q: { draw(stage): draws the picture and returns
//      it, start(p1): part 2 only, changes part 1's picture or line (p1 is part 1's controller), label, pre, post, wide,
//      ans, money, fb(v), hint, win, done(pic, p1): changes the picture once the answer is right, recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = p1 ? p1.pic : q.draw ? q.draw(stage) : null;
  if (p1 && q.start) q.start(p1);
  const ans = makeAnswer(ctl, q.label, ctx, q.pre, q.post, q.wide);
  return Object.assign({
    pic,
    check() {
      const v = ans.value();
      if (isNaN(v)) { ans.mark('bad'); return q.money ? MONEY : NUM; }
      if (same(v, q.ans)) return true;
      ans.mark('bad');
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A one-choice card. q: { draw(stage), items, right: the number of the right choice, fb: feedback for each choice, win, cls }
const chosen = q => (stage, ctl, ctx) => {
  if (q.draw) q.draw(stage);
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.cls) ch.wrap.classList.add(q.cls);
  return {
    check() { const s = ch.sel()[0]; if (s === q.right) return true; ch.mark(s, 'bad'); return q.fb[s]; },
    win: () => q.win,
    won() { ch.mark(q.right, 'good'); ch.lock(); },
    solve() { ch.set([q.right]); }
  };
};
// A list down the page (a budget, two price tags): rows is [[name, [text]], ...], as for tblPic.
const listPic = rows => '<div class="cv-list">' + tblPic(rows) + '</div>';

// the lines, each drawn to scale from its numbers. Every exchange rate in this lesson is made up.
// 1: a meal for 1,800 yen at A$1 = 100 yen (top: the dollars, '?' until the card is answered)
const MEAL = top => ({ units: ['A$', 'yen'], max: 18, marks: [{ at: 0, bot: '' }, { at: 1, bot: '100' }, { at: 18, top, bot: '1,800' }],
  say: 'A double number line. Australian dollars run along the top and yen along the bottom. 1 dollar is level with 100 yen. 1,800 yen is level with ' + (top === '?' ? 'a question mark on the dollar scale' : top + ' dollars') });
// 2: A$12.50 into yen
const SPEND = bot => ({ units: ['A$', 'yen'], max: 12.5, wide: true, names: ['The number of yen for 12 dollars 50'], marks: [{ at: 0, bot: '' }, { at: 1, bot: '100' }, { at: 12.5, top: '12.50', bot }],
  say: 'A double number line. Australian dollars run along the top and yen along the bottom. 1 dollar is level with 100 yen. ' + (bot === '{}' ? 'The number of yen level with 12 dollars 50 is to be found' : '12 dollars 50 is level with ' + bot + ' yen') });
// 3: A$1 = 0.6 euros. ten: the euros level with A$10; five: the dollars level with 3 euros (left out in part 1)
const EURO = (ten, five) => ({ units: ['A$', 'euros'], max: 10, names: ['The number of euros for 10 dollars'],
  marks: [{ at: 0, bot: '' }, { at: 1, bot: '0.6' }].concat(five ? [{ at: 5, top: five, bot: '3' }] : [], [{ at: 10, bot: ten }]),
  say: 'A double number line. Australian dollars run along the top and euros along the bottom. 1 dollar is level with 0.6 euros. ' + (ten === '{}' ? 'The number of euros level with 10 dollars is to be found' : '10 dollars is level with ' + ten + ' euros') +
    (five ? '. 3 euros is level with ' + (five === '?' ? 'a question mark on the dollar scale' : five + ' dollars') : '') });
// 6: 15 miles in kilometres
const RIDE = bot => ({ units: ['miles', 'km'], max: 15, names: ['The number of kilometres for 15 miles'], marks: [{ at: 0, bot: '' }, { at: 1, bot: '1.6' }, { at: 15, bot }],
  say: 'A double number line. Miles run along the top and kilometres along the bottom. 1 mile is level with 1.6 kilometres. ' + (bot === '{}' ? 'The number of kilometres level with 15 miles is to be found' : '15 miles is level with ' + bot + ' kilometres') });
// 7: 32 km in miles
const SIGN = top => ({ units: ['miles', 'km'], max: 20, marks: [{ at: 0, bot: '' }, { at: 1, bot: '1.6' }, { at: 20, top, bot: '32' }],
  say: 'A double number line. Miles run along the top and kilometres along the bottom. 1 mile is level with 1.6 kilometres. 32 kilometres is level with ' + (top === '?' ? 'a question mark on the mile scale' : top + ' miles') });
// 8: a travel budget in yen
const BUDGET = (total, aud) => listPic([['Hotel', ['3 nights at 8,500 yen a night']], ['Rail pass', ['12,500 yen']], ['Total', [total]]].concat(aud ? [['In Australian dollars', [aud]]] : []));
// 10: 90 km/h in kilometres per minute
const TRAIN = v => tblPic([['Distance', ['90 km', '90 km', v]], ['Time', ['1 hour', '60 minutes', '1 minute']]]);
// 11: 108 km/h in metres per second
const CAR = (m, sec) => tblPic([['Distance', ['108 km', m]], ['Time', ['1 hour', sec]]]);
// 12: 500 g of strawberries for $4.30
const PUNNET = bot => ({ units: ['', 'cost'], max: 1000, pre: '$', names: ['The cost of 1 kilogram, in dollars'], marks: [{ at: 0, top: '0', bot: '$0' }, { at: 500, top: '500 g', bot: '$4.30' }, { at: 1000, top: '1 kg', bot }],
  say: 'A double number line. The weight runs along the top and the cost along the bottom. 500 grams is level with 4 dollars 30. ' + (bot === '{}' ? 'The cost level with 1 kilogram is to be found' : '1 kilogram is level with ' + bot) });
// 14: the same headphones at home and in London
const TAGS = extra => listPic([['At home', ['A$90']], ['In London', ['50 pounds' + (extra || '')]]]);

const cards = [

/* 1 */ {
  prompt: 'In Japan, a meal costs 1,800 yen. The exchange rate is A$1 = 100 yen. What is the price in Australian dollars?',
  sub: 'Overseas, every price is in another currency. This rate is made up: real rates change every day.',
  why: () => whyBox(dblPic(MEAL('18')), 19, [
    'Every 100 yen is worth A$1, so count the lots of 100 yen in 1,800 yen: ' + mx('1,800 ÷ 100 = 18') + '.',
    'Check by going back: A$18 buys ' + mx('18 × 100 = 1,800') + ' yen. A yen is worth much less than a dollar, so the dollar number is the smaller one.'
  ]),
  build: typed({
    draw: stage => makePic(stage, dblPic(MEAL('?'))),
    label: 'Price =', pre: 'A$', ans: 18, money: true,
    fb: v => v === 180000 ? 'That is ' + mx('1,800 × 100') + '. Multiplying by 100 changes dollars into yen. This price is already in yen: how many lots of 100 yen are in it?'
      : v === 1800 ? 'That treats 1 yen as A$1. Look at the line: A$1 is level with 100 yen, so a yen is worth much less than a dollar.'
      : v === 1700 || v === 1900 ? 'The 100 is a rate, not an amount to add or take off. Every 100 yen is worth A$1: how many lots of 100 yen are in 1,800 yen?'
      : v === 180 ? 'That divides by 10. A$1 buys 100 yen, so count the lots of 100 yen in 1,800 yen.'
      : v === 1.8 ? 'That divides by 1000. A$1 buys 100 yen, so count the lots of 100 yen in 1,800 yen.'
      : near(v, 0.06) ? 'That is ' + mx('100 ÷ 1,800') + '. Divide the yen in the price by the yen in A$1, not the other way round.' : '',
    hint: 'Every 100 yen is worth A$1. How many lots of 100 yen are in 1,800 yen?',
    win: mx('1,800 ÷ 100 = 18') + ', so the meal costs A$18.',
    done: pic => pic.update(dblPic(MEAL('18')))
  })
},

/* 2 */ {
  prompt: 'Mia changes A$12.50 into yen at the same rate, A$1 = 100 yen. How many yen does she get? Type it under the A$12.50 mark.',
  why: () => whyBox(dblPic(SPEND('1,250')), 19, [
    'Each dollar buys 100 yen, so A$12.50 buys ' + mx('12.50 × 100 = 1,250') + ' yen.',
    'Dollars to yen is multiply by 100. Yen back to dollars is divide by 100: ' + mx('1,250 ÷ 100 = 12.50') + '.'
  ]),
  build: lined({
    o: SPEND('{}'), ans: 1250,
    fb: v => near(v, 0.125) || near(v, 0.13) ? 'That is ' + mx('12.50 ÷ 100') + '. Dividing by 100 changes yen into dollars. Mia starts with dollars, and each dollar buys 100 yen.'
      : v === 12.5 ? 'That treats 1 yen as A$1. Each dollar buys 100 yen, so Mia gets many more yen than she had dollars.'
      : v === 112.5 ? 'That adds 100 yen once. Each of the 12.50 dollars buys 100 yen.'
      : v === 125 ? 'That multiplies by 10. Each dollar buys 100 yen.'
      : v === 12500 ? 'That multiplies by 1000. Each dollar buys 100 yen.'
      : v === 1200 || v === 1300 ? 'Close. Mia has A$12.50, not a whole number of dollars. What does the 50 cents buy?' : '',
    hint: 'A$1 is level with 100 yen. Each of Mia’s dollars buys that many.',
    win: mx('12.50 × 100 = 1,250') + ', so Mia gets 1,250 yen.',
    done: SPEND('1,250')
  })
},

/* 3 */ {
  prompt: 'In France the money is euros. At a made-up rate, A$1 = 0.6 euros. Zoe changes A$10 into euros. How many euros does she get?',
  why: () => whyBox(dblPic(EURO('6')), 19, [
    'Each dollar buys 0.6 euros, so A$10 buys ' + mx('10 × 0.6 = 6') + ' euros.',
    'A$1 buys less than 1 euro, so Zoe gets fewer euros than she had dollars. Dividing, ' + mx('10 ÷ 0.6') + ', gives about 16.67, which is more.'
  ]),
  build: lined({
    o: EURO('{}'), ans: 6,
    fb: v => near(v, 16.67) || near(v, 16.7) || near(v, 16.66) || v === 17 ? 'That is ' + mx('10 ÷ 0.6') + '. A$1 buys less than 1 euro, so would A$10 buy more than 10 euros?'
      : v === 10 ? 'That treats 1 euro as A$1. Look at the line: A$1 is level with only 0.6 euros.'
      : near(v, 10.6) || near(v, 9.4) ? 'Adding or subtracting 0.6 does not convert. The rate is for each dollar: each of the 10 dollars buys 0.6 euros.'
      : v === 60 ? 'Check the decimal point: each dollar buys 0.6 euros, which is less than 1 euro.'
      : near(v, 0.6) ? '0.6 euros is what A$1 buys. Zoe has A$10.' : '',
    hint: 'A$1 is level with 0.6 euros. Each of Zoe’s 10 dollars buys that much.',
    win: mx('10 × 0.6 = 6') + ', so Zoe gets 6 euros.',
    done: EURO('6'),
    recap: 'At A$1 = 0.6 euros, A$10 buys 6 euros.'
  }),
  then: {
    prompt: 'An ice cream in Paris costs 3 euros. What is that in Australian dollars?',
    why: () => whyBox(dblPic(EURO('6', '5')), 19, [
      'The price is already in euros, so go back the other way and divide: ' + mx('3 ÷ 0.6 = 5') + '. The ice cream costs A$5.',
      'Multiplying again, ' + mx('3 × 0.6 = 1.8') + ', would make 3 euros worth less than A$2. But a euro is worth more than a dollar, so 3 euros must be more than A$3.'
    ]),
    build: typed({
      start: p1 => p1.dl.update(EURO('6', '?')),
      label: 'Price =', pre: 'A$', ans: 5, money: true,
      fb: v => near(v, 1.8) ? 'That is ' + mx('3 × 0.6') + '. Multiplying by 0.6 changes dollars into euros, and this price is already in euros. A$1 buys less than 1 euro, so is 3 euros worth more than A$3, or less?'
        : v === 3 ? 'That treats 1 euro as A$1. A$1 buys only 0.6 euros, so a euro is worth more than a dollar.'
        : near(v, 3.6) || near(v, 2.4) ? 'Adding or subtracting 0.6 does not convert. How many lots of 0.6 euros are in 3 euros? Each lot is worth A$1.'
        : near(v, 0.2) ? 'That is ' + mx('0.6 ÷ 3') + '. Divide the euros in the price by the euros in A$1, not the other way round.'
        : v === 50 || v === 0.5 ? 'Check the decimal point. How many lots of 0.6 euros are in 3 euros?' : '',
      hint: 'A$1 is 0.6 euros. How many lots of 0.6 euros are in 3 euros? Each lot is worth A$1.',
      win: mx('3 ÷ 0.6 = 5') + ', so the ice cream costs A$5. Dollars to euros was multiply by 0.6, so euros to dollars is divide by 0.6.',
      done: (pic, p1) => p1.dl.update(EURO('6', '5'))
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'An <b>exchange rate</b> is a rate: so many of one currency for 1 of another. <b>Multiply</b> to go one way and <b>divide</b> to go back.',
  sub: 'At A$1 = 0.6 euros, dollars to euros is × 0.6 and euros to dollars is ÷ 0.6.',
  show(stage) { stage.append(h('<div class="cv-col">' + dblPic(EURO('6', '5')) + '<p class="cv-note">down the line: ' + mx('10 × 0.6 = 6') + ' &nbsp; back up: ' + mx('3 ÷ 0.6 = 5') + '</p></div>')); }
},

/* 5 */ {
  prompt: 'At the same rate, A$1 = 0.6 euros, a concert ticket is priced at 60 euros. Without working it out: is the number of Australian dollars more than 60, fewer than 60 or exactly 60?',
  why: () => whyBox(dblPic(EURO('6', '5')), 19, [
    'A$1 buys less than 1 euro, so each euro costs more than A$1. 60 euros must cost more than A$60.',
    'The working agrees: ' + mx('60 ÷ 0.6 = 100') + ', so the ticket costs A$100. Multiplying gives 36, which is too small to make sense.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, dblPic(EURO('6', '5'))),
    items: ['Fewer than 60', 'More than 60', 'Exactly 60'], right: 1, cls: 'cv-three-c',
    fb: ['Multiplying 60 by 0.6 gives a smaller number, but that changes dollars into euros. Look at the line: is a euro worth more than a dollar, or less?', '',
      'That treats 1 euro as A$1. Look at the line: does A$1 buy a whole euro?'],
    win: 'More than 60. A$1 buys less than 1 euro, so each euro costs more than A$1: the ticket is ' + mx('60 ÷ 0.6 = 100') + ' dollars.'
  })
},

/* 6 */ {
  prompt: 'In the United States, road signs use miles. 1 mile is about 1.6 km. A sign says 15 miles to the next town. About how far is that in kilometres?',
  why: () => whyBox(dblPic(RIDE('24')), 19, [
    'Each mile is about 1.6 km, so 15 miles is about ' + mx('15 × 1.6 = 24') + ' km.',
    'A kilometre is shorter than a mile, so it takes more of them to cover the same road: 24 is more than 15.'
  ]),
  build: lined({
    o: RIDE('{}'), ans: 24,
    fb: v => near(v, 9.375) || near(v, 9.38) || near(v, 9.4) ? 'That is ' + mx('15 ÷ 1.6') + '. A kilometre is shorter than a mile. Does the same road need more kilometres than miles, or fewer?'
      : v === 15 ? 'That treats 1 km as 1 mile. Look at the line: 1 mile is level with 1.6 km.'
      : near(v, 16.6) || near(v, 13.4) ? 'Adding or subtracting 1.6 does not convert. The rate is for each mile: each of the 15 miles is 1.6 km.'
      : v === 240 || v === 2.4 ? 'Check the decimal point: each mile is 1.6 km.' : '',
    hint: '1 mile is level with 1.6 km. Each of the 15 miles is that long.',
    win: mx('15 × 1.6 = 24') + ', so the town is about 24 km away.',
    done: RIDE('24')
  })
},

/* 7 */ {
  prompt: 'A charity bike ride in Adelaide is 32 km long. A visitor from the United States asks how far that is in miles. Use 1 mile ≈ 1.6 km.',
  why: () => whyBox(dblPic(SIGN('20')), 19, [
    'Miles to kilometres is multiply by 1.6, so kilometres to miles goes back: ' + mx('32 ÷ 1.6 = 20') + ' miles.',
    'A mile is longer than a kilometre, so it takes fewer of them: 20 is less than 32. Multiplying gives 51.2, which is more.'
  ]),
  build: typed({
    draw: stage => makePic(stage, dblPic(SIGN('?'))),
    label: 'Distance ≈', post: 'miles', ans: 20,
    fb: v => near(v, 51.2) ? 'That is ' + mx('32 × 1.6') + '. Multiplying by 1.6 changes miles into kilometres, and 32 is already in kilometres. A mile is longer than a kilometre: does the ride need more miles than kilometres, or fewer?'
      : v === 32 ? 'That treats 1 mile as 1 km. Look at the line: 1 mile is level with 1.6 km.'
      : near(v, 30.4) || near(v, 33.6) ? 'Adding or subtracting 1.6 does not convert. How many lots of 1.6 km are in 32 km? Each lot is 1 mile.'
      : near(v, 0.05) ? 'That is ' + mx('1.6 ÷ 32') + '. Divide the kilometres in the ride by the kilometres in 1 mile, not the other way round.'
      : v === 2 || v === 200 ? 'Check the decimal point: each mile is 1.6 km.' : '',
    hint: 'Each 1.6 km is 1 mile. How many lots of 1.6 km are in 32 km?',
    win: mx('32 ÷ 1.6 = 20') + ', so the ride is about 20 miles.',
    done: pic => pic.update(dblPic(SIGN('20')))
  })
},

/* 8 */ {
  prompt: 'Leo plans a trip to Japan: 3 nights in a hotel at 8,500 yen a night, and a rail pass for 12,500 yen. What is the total in yen?',
  why: () => whyBox(BUDGET('38,000 yen'), 19, [
    'The hotel: ' + mx('3 × 8,500 = 25,500') + ' yen. Leo buys one rail pass: ' + mx('25,500 + 12,500 = 38,000') + ' yen.',
    'Add up in one currency first. There is then only one amount to convert.'
  ]),
  build: typed({
    draw: stage => makePic(stage, BUDGET('?')),
    label: 'Total =', post: 'yen', wide: true, ans: 38000,
    fb: v => v === 21000 ? 'That counts 1 night. Leo stays for 3 nights at 8,500 yen a night.'
      : v === 25500 ? 'That is the hotel for 3 nights. Leo buys a rail pass as well.'
      : v === 63000 ? 'That counts the rail pass 3 times. Leo pays for 3 nights, and for 1 rail pass.'
      : v === 46000 ? 'That counts 3 rail passes and 1 night. It is the hotel that Leo pays for 3 times.' : '',
    hint: 'Work out the hotel for 3 nights first. Then add the rail pass once.',
    win: mx('3 × 8,500 + 12,500 = 38,000') + ', so the trip costs 38,000 yen.',
    done: pic => pic.update(BUDGET('38,000 yen')),
    recap: 'Leo’s hotel and rail pass cost 38,000 yen.'
  }),
  then: {
    prompt: 'The exchange rate is A$1 = 100 yen. What is Leo’s total in Australian dollars?',
    why: () => whyBox(BUDGET('38,000 yen', 'A$380'), 19, [
      'Every 100 yen is worth A$1, so divide: ' + mx('38,000 ÷ 100 = 380') + '. Leo needs A$380.',
      'Check with sense: a yen is worth much less than a dollar, so the dollar number must be much smaller than the yen number.'
    ]),
    build: typed({
      label: 'Total =', pre: 'A$', wide: true, ans: 380, money: true,
      fb: v => v === 3800000 ? 'That is ' + mx('38,000 × 100') + '. Multiplying by 100 changes dollars into yen, and this total is already in yen. Should the dollar number be bigger than 38,000 or smaller?'
        : v === 38000 ? 'That treats 1 yen as A$1. A$1 buys 100 yen, so a yen is worth much less than a dollar.'
        : v === 3800 ? 'That divides by 10. A$1 buys 100 yen: how many lots of 100 yen are in 38,000 yen?'
        : v === 38 ? 'That divides by 1000. A$1 buys 100 yen: how many lots of 100 yen are in 38,000 yen?'
        : v === 255 ? 'That is the hotel only. Convert the whole total, 38,000 yen.'
        : v === 37900 || v === 38100 ? 'The 100 is a rate, not an amount to add or take off. How many lots of 100 yen are in 38,000 yen?' : '',
      hint: 'Every 100 yen is worth A$1. How many lots of 100 yen are in 38,000 yen?',
      win: mx('38,000 ÷ 100 = 380') + ', so Leo needs A$380.',
      done: pic => pic.update(BUDGET('38,000 yen', 'A$380'))
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Check a conversion with sense: when one unit is <b>worth less</b>, you need <b>more of them</b>.',
  sub: 'A kilometre is shorter than a mile, so 15 miles is 24 km. A yen is worth less than a dollar, so A$18 is 1,800 yen.',
  show(stage) { stage.append(h(dblPic(RIDE('24')))); }
},

/* 10 */ {
  prompt: 'A speed is a rate, and its units can be changed too. A train travels at 90 km/h. What is its speed in kilometres per minute?',
  why: () => whyBox(TRAIN('1.5 km'), 19, [
    'The distance stays in kilometres. Only the time changes: 1 hour is 60 minutes, so the train covers 90 km in 60 minutes.',
    'In 1 minute it covers a sixtieth of that: ' + mx('90 ÷ 60 = 1.5') + ' km per minute.'
  ]),
  build: typed({
    draw: stage => makePic(stage, TRAIN('? km')),
    label: 'Speed =', post: 'km per minute', ans: 1.5,
    fb: v => v === 5400 ? 'That is ' + mx('90 × 60') + '. A minute is shorter than an hour. Does the train go further in 1 minute than in 1 hour?'
      : v === 30 || v === 150 ? 'Adding or subtracting mixes kilometres with minutes. The train covers 90 km in 60 minutes: share the 90 km equally between the 60 minutes.'
      : near(v, 0.67) || near(v, 0.66) || near(v, 0.7) ? 'That is ' + mx('60 ÷ 90') + ', the minutes for each kilometre. Kilometres per minute means kilometres divided by minutes.'
      : v === 90 ? '90 km is the distance for the whole hour. How far does the train go in 1 of the 60 minutes?'
      : near(v, 0.025) || near(v, 0.03) ? 'That is the distance in 1 second. The question asks for 1 minute, and 1 hour is 60 minutes.'
      : v === 15 || v === 0.15 ? 'Check the decimal point: share 90 km equally between 60 minutes.' : '',
    hint: 'The train covers 90 km in 60 minutes. Share the 90 km equally between the 60 minutes.',
    win: mx('90 ÷ 60 = 1.5') + ', so the train travels at 1.5 km per minute.',
    done: pic => pic.update(TRAIN('1.5 km'))
  })
},

/* 11 */ {
  prompt: 'A car on a freeway travels at 108 km/h. What is its speed in metres per second?',
  why: () => whyBox(CAR('108,000 m', '3600 s'), 19, [
    'Change one quantity at a time. Distance: ' + mx('108 × 1000 = 108,000') + ' m. Time: 1 hour is ' + mx('60 × 60 = 3600') + ' s.',
    'Then divide the metres by the seconds: ' + mx('108,000 ÷ 3600 = 30') + ' m/s.'
  ]),
  build: typed({
    draw: stage => makePic(stage, CAR('? m', '? s')),
    label: 'Speed =', post: 'm/s', wide: true, ans: 30,
    fb: v => v === 108000 ? 'That is the number of metres the car covers in 1 hour. Now change the time: how many seconds are in 1 hour?'
      : v === 1800 ? 'That is metres per minute. There are 60 seconds in each of those minutes.'
      : near(v, 388.8) ? 'That is ' + mx('108 × 3.6') + '. Change one quantity at a time: the metres in 108 km first, then the seconds in 1 hour.'
      : near(v, 0.03) ? 'That is kilometres per second. The question asks for metres: how many metres are in 108 km?'
      : near(v, 1.8) ? 'That is kilometres per minute. Change the kilometres to metres, and the hour to seconds.'
      : v === 388800 ? 'That multiplies by 3600. A second is much shorter than an hour, so the car covers far fewer metres in 1 second than in 1 hour: divide by the seconds in 1 hour.'
      : v === 6480 ? 'That multiplies by 60. A second is much shorter than an hour, so the car covers far less in 1 second. Change the kilometres to metres, then divide by the seconds in 1 hour.'
      : v === 108 ? 'That treats 1 m/s as 1 km/h. Change the kilometres to metres, and the hour to seconds.'
      : v === 3600 ? '3600 is the number of seconds in 1 hour. Divide the metres the car covers in 1 hour by it.' : '',
    hint: 'Change one quantity at a time. How many metres are in 108 km? How many seconds are in 1 hour? Then divide the metres by the seconds.',
    win: mx('108,000 ÷ 3600 = 30') + ', so the car travels at 30 m/s.',
    done: pic => pic.update(CAR('108,000 m', '3600 s'))
  })
},

/* 12 */ {
  prompt: 'A 500 g punnet of strawberries costs $4.30. What is the unit rate, in dollars per kilogram? Type it under the 1 kg mark.',
  why: () => whyBox(dblPic(PUNNET('$8.60')), 19, [
    '1 kg is 1000 g, which is 2 lots of 500 g. So 1 kg costs ' + mx('2 × 4.30 = 8.60') + ' dollars.',
    'The price did not change, only the amount it is quoted for. Shops print the price per kilogram so that packs of different sizes can be compared.'
  ]),
  build: lined({
    o: PUNNET('{}'), ans: 8.6, money: true,
    fb: v => near(v, 2.15) ? 'That halves the price. 1 kg is more strawberries than 500 g. Would it cost less?'
      : near(v, 4.3) ? '$4.30 is the cost of 500 g. How many grams are in 1 kg?'
      : v === 2150 ? 'That is ' + mx('4.30 × 500') + '. How many lots of 500 g make 1 kg? It is far fewer than 500.'
      : v === 4300 ? 'That is ' + mx('4.30 × 1000') + ', which would be right if 1 g cost $4.30. The $4.30 buys 500 g.'
      : Math.abs(v - 0.0086) < 0.0005 || v === 0.01 ? 'That is the cost of 1 g. The question asks for 1 kg.'
      : near(v, 0.86) || v === 86 ? 'Check the decimal point: 1 kg is 2 lots of 500 g.' : '',
    hint: 'How many grams are in 1 kg? How many lots of 500 g is that?',
    win: mx('2 × 4.30 = 8.60') + ', so the strawberries cost $8.60 per kilogram.',
    done: PUNNET('$8.60')
  })
},

/* 13 */ {
  prompt: 'Fill in the table, using A$1 = 0.6 euros.',
  why: () => whyBox(tblPic([['A$', ['1', '35', '45', '120']], ['euros', ['0.6', '21', '27', '72']]]), 19, [
    'Dollars to euros, multiply by 0.6: ' + mx('35 × 0.6 = 21') + ' and ' + mx('120 × 0.6 = 72') + '. Euros to dollars, divide by 0.6: ' + mx('27 ÷ 0.6 = 45') + '.',
    'Check with sense: in every column the dollar number is the bigger one, because A$1 buys less than 1 euro.'
  ]),
  build(stage, ctl, ctx) {
    // boxes in the order they come: the dollars for 27 euros, the euros for A$35, the euros for A$120
    const Q = [{ ans: 45, given: 27, other: 16.2, up: true }, { ans: 21, given: 35, other: 58.33 }, { ans: 72, given: 120, other: 200 }];
    const t = makeFill(stage, [['A$', ['1', '35', '{}', '120']], ['euros', ['0.6', '{}', '27', '{}']]], ctx,
      ['The dollars for 27 euros', 'The euros for 35 dollars', 'The euros for 120 dollars']);
    return {
      check() {
        const v = t.vals(), bad = Q.map((q, i) => isNaN(v[i]) || !same(v[i], q.ans) ? i : -1).filter(i => i >= 0);
        Q.forEach((q, i) => t.markAt(i, bad.includes(i) ? 'bad' : ''));
        if (!bad.length) return true;
        if (bad.some(i => isNaN(v[i]))) return NUM;
        const i = bad[0], q = Q[i], x = v[i];
        if (Math.abs(x - q.other) < 0.35) return q.up
          ? 'Look at the 27 euro column. Multiplying by 0.6 changes dollars into euros, and 27 is already in euros. A$1 buys less than 1 euro, so which number in a column has to be bigger?'
          : 'Look at the A$' + q.given + ' column. Dividing by 0.6 changes euros into dollars, and ' + q.given + ' is in dollars. A$1 buys less than 1 euro, so which number in a column has to be bigger?';
        if (x === q.given) return 'One box treats 1 euro as A$1. Look at the first column: A$1 is only 0.6 euros.';
        return bad.length === 1 ? 'One box is not right yet. Dollars to euros: multiply by 0.6. Euros to dollars: divide by 0.6.'
          : 'Some boxes are not right yet. Check which currency each column starts in. Dollars to euros: multiply by 0.6. Euros to dollars: divide by 0.6.';
      },
      win: () => mx('35 × 0.6 = 21') + ', ' + mx('27 ÷ 0.6 = 45') + ' and ' + mx('120 × 0.6 = 72') + '. In every column the dollar number is the bigger one.',
      won() { Q.forEach((q, i) => t.markAt(i, 'good')); t.lock(); },
      solve() { t.set(Q.map(q => String(q.ans))); }
    };
  }
},

/* 14 */ {
  prompt: 'Ava can buy the same headphones at home for A$90 or in London for 50 pounds. At a made-up exchange rate, A$1 = 0.5 pounds. Where are they cheaper?',
  why: () => whyBox(TAGS(' = A$100'), 17, [
    'Convert first, so that both prices are in one currency. Pounds to dollars: ' + mx('50 ÷ 0.5 = 100') + ', so the London price is A$100.',
    'A$90 is less than A$100. Comparing 50 with 90 compares pounds with dollars, and a pound is worth more than a dollar.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, TAGS()),
    items: ['At home', 'In London', 'They cost the same'], right: 0, cls: 'cv-three-c',
    fb: ['', '50 is less than 90, but one is in pounds and the other in dollars. Change the 50 pounds into dollars first. If you multiplied by 0.5, check the direction: A$1 buys only 0.5 pounds, so is a pound worth more than a dollar, or less?',
      'Put both prices in one currency, then compare. At A$1 = 0.5 pounds, how many dollars does it take to buy 50 pounds?'],
    win: 'At home. ' + mx('50 ÷ 0.5 = 100') + ', so the London price is A$100, which is more than A$90.'
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(tblPic([['A$', ['1', '18', '50']], ['euros', ['0.6', '10.8', '30']]]), 17, [
    'At A$1 = 0.6 euros, A$18 buys only ' + mx('18 × 0.6 = 10.8') + ' euros. A 30 euro ticket needs ' + mx('30 ÷ 0.6 = 50') + ' dollars.',
    'Multiply one way and divide to go back. Then check with sense: the unit that is worth less needs the bigger number.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ben', 'Dee', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“To change kilometres to miles, multiply by 1.6.”', agree: false,
        hint: 'Try it with 8 km. A mile is longer than a kilometre, so should the number of miles be more than 8 or less?', why: 'Miles to kilometres is multiply by 1.6, so kilometres to miles is divide by 1.6: 8 km is ' + mx('8 ÷ 1.6 = 5') + ' miles.' },
      { who: who[1], say: '“If A$1 buys 100 yen, then 2,500 yen is A$25.”', agree: true,
        hint: 'How many lots of 100 yen are in 2,500 yen? Each lot is worth A$1.', why: mx('2,500 ÷ 100 = 25') + '. A yen is worth less than a dollar, so the dollar number is the smaller one.' },
      { who: who[2], say: '“If A$1 buys 0.6 of a euro, a 30 euro ticket costs A$18.”', agree: false,
        hint: 'A$1 buys less than 1 euro. Should 30 euros cost more than A$30 or less?', why: 'Cam multiplied, ' + mx('30 × 0.6 = 18') + ', but the price is already in euros. Divide: ' + mx('30 ÷ 0.6 = 50') + ', so the ticket costs A$50.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Dee is right. Ben and Cam each multiplied where the conversion goes back the other way and needs dividing.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Exchange rates'], [4, 'Does the answer make sense?'], [9, 'Changing the units of a rate']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A conversion is a rate: so many of one unit for 1 of another.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('for 1') + '<span>An exchange rate or a conversion rate gives so many of one unit for 1 of another.</span></li>' +
    '<li>' + art('× then ÷') + '<span>Multiply to go one way, and divide to go back.</span></li>' +
    '<li>' + art('more?') + '<span>Check with sense: the unit that is worth less needs the bigger number.</span></li>' +
    '<li>' + art('km/h') + '<span>To change the units of a rate, change one quantity at a time.</span></li></ul>'));
}
