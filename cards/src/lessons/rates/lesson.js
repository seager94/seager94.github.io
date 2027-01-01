// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['rate', 'unit rate'];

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
// The number in a typed answer, or NaN. A dollar sign in front, a unit in letters after it, spaces and commas are ignored, so
// $3.50, 3.5 and 3.50 are all read as 3.5, and money is not held to a number of decimal places.
const readNum = s => { s = String(s).trim().replace(/^\$\s*/, '').replace(/[\s,]/g, '').replace(/[a-z²\/]+$/i, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? +s : NaN; };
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

// A typed number. pre: text before the box (a dollar sign), post: the unit after it. value() is the number typed
// (readNum), or NaN.
function makeAnswer(host, label, ctx, pre, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="rt-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="9">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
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
const MONEY = 'Type the amount in dollars and cents, like 3.20.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="rt-wy"><div class="rt-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="rt-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
//      marks: [{ at: the value on the top scale, top: its label (at, if not given),
//                bot: the label on the bottom scale: text ('$14'), '' for none, a label that starts with ? for an
//                     amount still to find (blue), or '{}' for a box the student types in }],
//      pre, post: text before and after every box ('$', or a unit), names: a label for each box, for a screen reader,
//      say: the description }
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
  let s = ln('rt-ln', x0, g.y1, x1, g.y1) + ln('rt-ln', x0, g.y2, x1, g.y2) +
    '<text class="rt-u" x="' + (g.L - 12) + '" y="' + (g.y1 + 5) + '" text-anchor="end">' + o.units[0] + '</text><text class="rt-u" x="' + (g.L - 12) + '" y="' + (g.y2 + 5) + '" text-anchor="end">' + o.units[1] + '</text>';
  let dots = '';
  o.marks.forEach(m => {
    const x = dblX(o, m.at), bot = m.bot == null ? '' : String(m.bot), ask = bot === '{}' || bot[0] === '?';
    s += ln('rt-tie', x, g.y1, x, g.y2) + ln('rt-tk', x, g.y1 - 6, x, g.y1 + 6) + ln('rt-tk', x, g.y2 - 6, x, g.y2 + 6);
    if (bot) dots += '<circle class="rt-dot' + (ask ? ' q' : '') + '" cx="' + n1(x) + '" cy="' + g.y2 + '" r="4.5"/>';      // a dot where the amount is given or asked for
    s += '<text class="rt-t" x="' + n1(x) + '" y="' + (g.y1 - 13) + '" text-anchor="middle">' + (m.top == null ? m.at : m.top) + '</text>';
    const t = bot === '{}' ? (live ? '' : '?') : bot;
    // the label under 0 ends at its mark, to leave room for a box at the next mark
    if (t) s += '<text class="rt-t' + (ask ? ' q' : '') + '" x="' + n1(m.at === 0 ? x + 6 : x) + '" y="' + (g.y2 + 23) + '" text-anchor="' + (m.at === 0 ? 'end' : 'middle') + '">' + t + '</text>';
  });
  return '<svg class="rt-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + (o.say || 'A double number line') + '">' + s + dots + '</svg>';
}
const dblPic = o => '<div class="rt-dbl still">' + dblSvg(o, false) + '</div>';
function makeDouble(host, o, ctx) {
  const box = h('<div class="rt-dbl"></div>');
  let inps = [];
  function draw(o2) {
    o = o2;
    let k = 0;
    box.innerHTML = dblSvg(o, true) + o.marks.filter(m => m.bot === '{}').map(m => '<span class="rt-in" style="left:' + (dblX(o, m.at) / DBL.W * 100).toFixed(2) + '%">' + (o.pre ? '<span class="m">' + o.pre + '</span>' : '') +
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
  const box = h('<div class="rt-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}
// A table written across the page: rows is [[name, [cell, ...]], ...]. A cell that starts with ? is the one to find (blue).
const tblPic = rows => '<div class="rt-tb"><table class="rt-tbl">' + rows.map(r => '<tr><th>' + r[0] + '</th>' + r[1].map(v => String(v)[0] === '?' ? '<td class="ask">' + v + '</td>' : '<td>' + v + '</td>').join('') + '</tr>').join('') + '</table></div>';
// A trip as a strip of time, drawn to scale: legs is [{ t: hours, d: the text inside ('150 km'), stop: true for a stop,
// lab: the text underneath ('2 hours') }].
function tripPic(legs, say) {
  const total = legs.reduce((a, l) => a + l.t, 0), L = 10, W = 330;
  let x = L, s = '';
  legs.forEach(l => {
    const w = l.t / total * W;
    s += '<rect class="rt-seg' + (l.stop ? ' stop' : '') + '" x="' + n1(x) + '" y="10" width="' + n1(w) + '" height="40" rx="4"/><text class="rt-t" x="' + n1(x + w / 2) + '" y="36" text-anchor="middle">' + l.d + '</text>' +
      '<text class="rt-t" x="' + n1(x + w / 2) + '" y="70" text-anchor="middle">' + l.lab + '</text>';
    x += w;
  });
  return '<div class="rt-trip"><svg class="rt-svg" viewBox="0 0 350 78" role="img" aria-label="' + say + '">' + s + '</svg></div>';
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
// A card with a box under the picture. q: { draw(stage): draws the picture and returns it, label, pre, post, ans,
//      money, fb(v), hint, win, done(pic): changes the picture once the answer is right }
const typed = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const ans = makeAnswer(ctl, q.label, ctx, q.pre, q.post);
  return {
    pic,
    check() {
      const v = ans.value();
      if (isNaN(v)) { ans.mark('bad'); return q.money ? MONEY : NUM; }
      if (same(v, q.ans)) return true;
      ans.mark('bad');
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic); },
    solve() { ans.set(String(q.ans)); }
  };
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

// the lines, each drawn to scale from its numbers
// 1: 4 kg of oranges for $14
const ORANGE = one => ({ units: ['kg', 'cost'], max: 4, pre: '$', names: ['The cost of 1 kilogram, in dollars'],
  marks: [{ at: 0, bot: '$0' }, { at: 1, bot: one }, { at: 2 }, { at: 3 }, { at: 4, bot: '$14' }],
  say: 'A double number line. Kilograms run from 0 to 4 along the top and the cost runs along the bottom. 4 kilograms is level with 14 dollars. ' + (one[0] === '$' ? '1 kilogram is level with ' + one : 'The cost level with 1 kilogram is to be found') });
// 2: 3 kg of apples for $11.40, then 5 kg
const APPLE = (one, five) => ({ units: ['kg', 'cost'], max: 5, pre: '$', names: [five === '{}' ? 'The cost of 5 kilograms, in dollars' : 'The cost of 1 kilogram, in dollars'],
  marks: [{ at: 0, bot: '$0' }, { at: 1, bot: one }, { at: 2 }, { at: 3, bot: '$11.40' }, { at: 4 }, { at: 5, bot: five }],
  say: 'A double number line. Kilograms run from 0 to 5 along the top and the cost runs along the bottom. 3 kilograms is level with 11 dollars 40' + (one[0] === '$' ? ', and 1 kilogram is level with ' + one : '. The cost level with 1 kilogram is to be found') + (five && five[0] === '$' ? ', and 5 kilograms is level with ' + five : five === '{}' ? '. The cost level with 5 kilograms is to be found' : '') });
// 5: $102 for 6 hours
const PAY = one => ({ units: ['hours', 'pay'], max: 6, marks: [{ at: 0, bot: '$0' }, { at: 1, bot: one }, { at: 2 }, { at: 3 }, { at: 4 }, { at: 5 }, { at: 6, bot: '$102' }],
  say: 'A double number line. Hours run from 0 to 6 along the top and pay runs along the bottom. 6 hours is level with 102 dollars. The pay level with 1 hour is ' + (one[0] === '?' ? 'marked with a question mark' : one) });
// 6: 210 km in 3 hours, then 5 hours
const CAR = (one, five) => ({ units: ['hours', 'km'], max: 5, marks: [{ at: 0, bot: '0' }, { at: 1, bot: one }, { at: 2 }, { at: 3, bot: '210' }, { at: 4 }, { at: 5, bot: five }],
  say: 'A double number line. Hours run from 0 to 5 along the top and kilometres run along the bottom. 3 hours is level with 210 kilometres. The distance level with 1 hour is ' + (one[0] === '?' ? 'marked with a question mark' : one + ' kilometres') + (five ? ', and 5 hours is level with ' + five + ' kilometres' : '') });
// 7: 4 L of paint for 48 square metres
const PAINT = { units: ['L', 'm²'], max: 4, marks: [{ at: 0, bot: '0' }, { at: 1, bot: '12' }, { at: 2 }, { at: 3 }, { at: 4, bot: '48' }],
  say: 'A double number line. Litres run from 0 to 4 along the top and square metres run along the bottom. 4 litres is level with 48 square metres, and 1 litre is level with 12 square metres' };
// 8: 4 pens for $10, then 6 pens
const PENS = (one, six) => ({ units: ['pens', 'cost'], max: 6, pre: '$', names: [six === '{}' ? 'The cost of 6 pens, in dollars' : 'The cost of 1 pen, in dollars'],
  marks: [{ at: 0, bot: '$0' }, { at: 1, bot: one }, { at: 2 }, { at: 3 }, { at: 4, bot: '$10' }, { at: 5 }, { at: 6, bot: six }],
  say: 'A double number line. Pens run from 0 to 6 along the top and the cost runs along the bottom. 4 pens are level with 10 dollars' + (one[0] === '$' ? ', and 1 pen is level with ' + one : '. The cost level with 1 pen is to be found') + (six && six[0] === '$' ? ', and 6 pens are level with ' + six : six === '{}' ? '. The cost level with 6 pens is to be found' : '') });
// 10: 170 km in 2 hours, a stop of 1 hour, 70 km in 1 hour
const TRIP = tripPic([{ t: 2, d: '170 km', lab: '2 hours' }, { t: 1, d: 'stop', stop: true, lab: '1 hour' }, { t: 1, d: '70 km', lab: '1 hour' }],
  'A strip of time for the trip. First 170 kilometres in 2 hours, then a stop of 1 hour, then 70 kilometres in 1 hour');
// 11: 126 runs from 18 overs
const RUNS = one => ({ units: ['overs', 'runs'], max: 18, marks: [{ at: 0, bot: '0' }, { at: 1, bot: one }, { at: 6 }, { at: 12 }, { at: 18, bot: '126' }],
  say: 'A double number line. Overs run from 0 to 18 along the top and runs along the bottom. 18 overs is level with 126 runs. The number of runs level with 1 over is ' + (one[0] === '?' ? 'marked with a question mark' : one) });
// 12: 36 L for 450 km
const FUEL = hundred => ({ units: ['km', 'L'], max: 450, marks: [{ at: 0, bot: '0' }, { at: 100, bot: hundred }, { at: 200 }, { at: 300 }, { at: 450, bot: '36' }],
  say: 'A double number line. Kilometres run from 0 to 450 along the top and litres run along the bottom. 450 kilometres is level with 36 litres. The number of litres level with 100 kilometres is ' + (hundred[0] === '?' ? 'marked with a question mark' : hundred) });
// 13: a tap that runs at 9 L each minute
const TAP = v => tblPic([['Time (minutes)', [2, 5, 9, 15]], ['Water (litres)', [18, 45, v, 135]]]);
// 14: three tables of time and distance
const TABLES = [[[1, 2, 3, 4], [60, 120, 180, 240]], [[1, 2, 3, 4], [50, 100, 130, 160]], [[2, 3, 5, 6], [90, 135, 225, 270]]];
const trio = () => '<div class="rt-trio">' + TABLES.map((t, i) => '<figure><figcaption>Table ' + 'ABC'[i] + '</figcaption>' + tblPic([['Time (hours)', t[0]], ['Distance (km)', t[1]]]) + '</figure>').join('') + '</div>';

const cards = [

/* 1 */ {
  prompt: 'At a market, 4 kg of oranges cost $14. What does 1 kg cost? Type it under the 1 kg mark.',
  sub: 'Shops sell fruit in bags and boxes of different sizes. The price for 1 kg lets you compare them.',
  why: () => whyBox(dblPic(ORANGE('$3.50')), 19, [
    '4 kg cost $14, so 1 kg costs a quarter of that: ' + mx('14 ÷ 4 = 3.5') + ', which is $3.50.',
    'Check by building back up: ' + mx('4 × 3.50 = 14') + '. Each kilogram along the top is another $3.50 along the bottom.'
  ]),
  build: lined({
    o: ORANGE('{}'), ans: 3.5, money: true,
    fb: v => v === 56 ? '56 is ' + mx('4 × 14') + '. Would 1 kg cost more than 4 kg? Share the $14 between the 4 kilograms.'
      : v === 10 ? '10 is ' + mx('14 − 4') + '. Taking 4 away from 14 mixes kilograms with dollars. Share the $14 equally between the 4 kilograms.'
      : v === 18 ? '18 is ' + mx('14 + 4') + '. Would 1 kg cost more than 4 kg? Share the $14 between the 4 kilograms.'
      : v === 7 ? '$7 is half of $14, so it is the cost of 2 kg. Halve once more for 1 kg.'
      : near(v, 0.29) || near(v, 0.28) ? 'That is ' + mx('4 ÷ 14') + ', the number of kilograms you get for $1. The question asks for dollars for 1 kg, so divide the dollars by the kilograms.'
      : v === 14 ? '$14 is the cost of all 4 kg. The 1 kg mark is a quarter of the way along, so the cost under it is a quarter of $14.'
      : v === 4 ? '4 is the number of kilograms. Share the $14 equally between the 4 kilograms.' : '',
    hint: 'The 1 kg mark is a quarter of the way to 4 kg, so the cost under it is a quarter of the way to $14.',
    win: mx('14 ÷ 4 = 3.5') + ', so 1 kg costs $3.50.',
    done: ORANGE('$3.50')
  })
},

/* 2 */ {
  prompt: 'At another stall, 3 kg of apples cost $11.40. What does 1 kg cost?',
  why: () => whyBox(dblPic(APPLE('$3.80', '')), 19, [
    '3 kg cost $11.40, so 1 kg costs a third of that: ' + mx('11.40 ÷ 3 = 3.80') + '.',
    'Check: ' + mx('3 × 3.80 = 11.40') + '.'
  ]),
  build: lined({
    o: APPLE('{}', ''), ans: 3.8, money: true,
    fb: v => near(v, 34.2) ? 'That is ' + mx('11.40 × 3') + '. Would 1 kg cost more than 3 kg? Share the $11.40 between the 3 kilograms.'
      : near(v, 8.4) ? 'That is ' + mx('11.40 − 3') + '. Taking 3 away mixes kilograms with dollars. Share the $11.40 equally between the 3 kilograms.'
      : near(v, 5.7) ? '$5.70 is half of $11.40. There are 3 kilograms, so share the cost into 3 equal parts, not 2.'
      : near(v, 0.26) ? 'That is ' + mx('3 ÷ 11.40') + ', the number of kilograms you get for $1. The question asks for dollars for 1 kg, so divide the dollars by the kilograms.'
      : near(v, 11.4) ? '$11.40 is the cost of all 3 kg. The 1 kg mark is a third of the way there.' : '',
    hint: 'The 1 kg mark is a third of the way to 3 kg, so the cost under it is a third of $11.40.',
    win: mx('11.40 ÷ 3 = 3.80') + ', so 1 kg costs $3.80.',
    done: APPLE('$3.80', ''),
    recap: '3 kg of apples cost $11.40, so 1 kg costs $3.80.'
  }),
  then: {
    prompt: 'What do 5 kg of these apples cost? Type it under the 5 kg mark.',
    why: () => whyBox(dblPic(APPLE('$3.80', '$19')), 19, [
      'Every kilogram costs $3.80, so 5 kg cost ' + mx('5 × 3.80 = 19') + ' dollars.',
      '5 kg is 2 kg more than 3 kg, and those 2 kg cost ' + mx('2 × 3.80 = 7.60') + ', not $2: ' + mx('11.40 + 7.60 = 19') + '.'
    ]),
    build: lined({
      o: APPLE('$3.80', '{}'), ans: 19, money: true,
      fb: v => near(v, 13.4) ? 'That adds $2 for the 2 extra kilograms. Each extra kilogram costs what 1 kg costs, and that is more than $1.'
        : v === 57 ? '57 is ' + mx('11.40 × 5') + '. $11.40 is the cost of 3 kg, not of 1 kg. Multiply the cost of 1 kg by 5.'
        : near(v, 22.8) ? '$22.80 is double $11.40, so it is the cost of 6 kg. The question asks for 5 kg.'
        : near(v, 7.6) ? '$7.60 is the cost of the 2 extra kilograms. The question asks for the cost of all 5 kg.'
        : near(v, 3.8) ? '$3.80 is the cost of 1 kg. How many lots of that make 5 kg?'
        : near(v, 8.8) ? 'That adds 5 to $3.80. Each of the 5 kilograms costs $3.80, so multiply.' : '',
      hint: 'You know the cost of 1 kg. Each of the 5 kilograms costs that much.',
      win: mx('5 × 3.80 = 19') + ', so 5 kg cost $19.',
      done: APPLE('$3.80', '$19')
    })
  }
},

/* 3 */ {
  prompt: 'A rate compares two quantities that have different units, such as dollars and kilograms. Which of these are rates? Choose all that are.',
  why: () => whyBox(dblPic(ORANGE('$3.50')), 17, [
    'Kilometres per hour, dollars per kilogram and litres per 100 km each compare two different units, so they are rates.',
    'The fence compares a length with a length, and a percentage compares a part with its whole. The units are the same, so those are ratios, not rates.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const items = ['A fence is 3 times as long as it is high', 'A train travels at 90 kilometres per hour', 'Grapes cost $6 per kilogram', '25% of a class walk to school', 'A car uses 7 litres of petrol per 100 km'], right = [1, 2, 4];
    const ch = makeChoices(ctl, items, ctx, true);
    return {
      check() {
        const s = ch.sel(), extra = s.filter(i => !right.includes(i)), missed = right.filter(i => !s.includes(i));
        if (!extra.length && !missed.length) return true;
        extra.forEach(i => ch.mark(i, 'bad'));
        if (extra.includes(0)) return 'The fence compares its length with its height. What unit is each of those measured in? A rate needs two different units.';
        if (extra.includes(3)) return '25% compares the students who walk with all the students in the class. Both are numbers of students, so the units are the same.';
        return missed.length === 1 ? 'Those are rates, and there is one more. Look for two different units joined by “per”.'
          : 'There are more rates than that. Look for two different units joined by “per”.';
      },
      win: () => 'Kilometres per hour, dollars per kilogram and litres per 100 km are rates: each compares two different units.',
      won() { right.forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set(right); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>rate</b> compares two quantities with different units. A <b>unit rate</b> is the amount for one.',
  sub: 'The oranges cost $3.50 per kilogram. “Per” means “for each”: dollars per kilogram, kilometres per hour.',
  show(stage) { stage.append(h(dblPic(ORANGE('$3.50')))); }
},

/* 5 */ {
  prompt: 'Mia is paid $102 for 6 hours of work. What is her rate of pay per hour?',
  why: () => whyBox(dblPic(PAY('$17')), 19, [
    'The unit rate is the pay for 1 hour: ' + mx('102 ÷ 6 = 17') + ', so Mia is paid $17 per hour.',
    'Check: ' + mx('6 × 17 = 102') + '. Dollars per hour means dollars divided by hours.'
  ]),
  build: typed({
    draw: stage => makePic(stage, dblPic(PAY('?'))),
    label: 'Pay for 1 hour =', pre: '$', post: 'per hour', ans: 17, money: true,
    fb: v => v === 612 ? '612 is ' + mx('102 × 6') + '. Would 1 hour pay more than 6 hours? Share the $102 between the 6 hours.'
      : v === 96 || v === 108 ? 'Adding or subtracting mixes hours with dollars. Share the $102 equally between the 6 hours.'
      : v === 51 ? '$51 is half of $102, so it is the pay for 3 hours. What is the pay for 1 hour?'
      : near(v, 0.06) ? 'That is ' + mx('6 ÷ 102') + ', the fraction of an hour worked for each dollar. The question asks for dollars per hour, so divide the dollars by the hours.'
      : v === 102 ? '$102 is the pay for all 6 hours. The pay for 1 hour is a sixth of that.' : '',
    hint: 'The 1 hour mark is a sixth of the way to 6 hours, so the pay under it is a sixth of $102.',
    win: mx('102 ÷ 6 = 17') + ', so Mia is paid $17 per hour.',
    done: pic => pic.update(dblPic(PAY('$17')))
  })
},

/* 6 */ {
  prompt: 'A car travels 210 km in 3 hours at a steady speed. What is its speed in kilometres per hour?',
  why: () => whyBox(dblPic(CAR('70', '350')), 19, [
    'Speed is a unit rate: the distance for 1 hour. ' + mx('210 ÷ 3 = 70') + ', so the speed is 70 km/h.',
    'At the same speed the car covers ' + mx('5 × 70 = 350') + ' km in 5 hours. Find the amount for one, then multiply.'
  ]),
  build: typed({
    draw: stage => makePic(stage, dblPic(CAR('?', ''))),
    label: 'Speed =', post: 'km/h', ans: 70,
    fb: v => v === 630 ? '630 is ' + mx('210 × 3') + '. In 1 hour the car goes less far than in 3 hours. Share the 210 km between the 3 hours.'
      : v === 207 || v === 213 ? 'Adding or subtracting mixes hours with kilometres. Share the 210 km equally between the 3 hours.'
      : v === 105 ? '105 km is half of 210 km. There are 3 hours, so share the distance into 3 equal parts, not 2.'
      : near(v, 0.01) || near(v, 0.014) ? 'That is ' + mx('3 ÷ 210') + ', the time in hours for 1 km. Kilometres per hour means kilometres divided by hours.'
      : v === 210 ? '210 km is the distance for all 3 hours. How far does the car go in 1 hour?' : '',
    hint: 'Kilometres per hour is the distance travelled in 1 hour. Share the 210 km equally between the 3 hours.',
    win: mx('210 ÷ 3 = 70') + ', so the speed is 70 km/h. At that speed the car goes ' + mx('5 × 70 = 350') + ' km in 5 hours.',
    done: pic => pic.update(dblPic(CAR('70', '350')))
  })
},

/* 7 */ {
  prompt: '4 L of paint covers 48 m² of wall. Which unit rate tells you the area that 1 L covers?',
  why: () => whyBox(dblPic(PAINT), 19, [
    'The area for 1 L is the area shared between the litres: ' + mx('48 ÷ 4 = 12') + ' m² per L. The unit says what was divided by what.',
    mx('4 ÷ 48') + ' is about 0.08 L per m²: the paint needed for 1 m². It is a unit rate too, but it answers a different question.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: [mx('4 × 48') + ', which is 192', mx('4 ÷ 48') + ', in litres per square metre', mx('48 ÷ 4') + ', in square metres per litre'], right: 2,
    fb: ['Multiplying gives a number bigger than the whole wall. Would 1 L cover more than 4 L does?',
      'Litres per square metre is the paint needed for 1 m² of wall. The question asks for the area that 1 L covers, so which quantity has to be the “one”?', ''],
    win: mx('48 ÷ 4 = 12') + ', so 1 L covers 12 m². The unit, square metres per litre, matches the question.'
  })
},

/* 8 */ {
  prompt: '4 pens cost $10. What does 1 pen cost?',
  why: () => whyBox(dblPic(PENS('$2.50', '')), 19, [
    '4 pens cost $10, so 1 pen costs a quarter of that: ' + mx('10 ÷ 4 = 2.5') + ', which is $2.50.',
    mx('4 ÷ 10 = 0.4') + ' is the number of pens for each dollar. The question asks for dollars per pen, so the dollars are divided by the pens.'
  ]),
  build: lined({
    o: PENS('{}', ''), ans: 2.5, money: true,
    fb: v => v === 40 ? '40 is ' + mx('10 × 4') + '. Would 1 pen cost more than 4 pens? Share the $10 between the 4 pens.'
      : v === 6 || v === 14 ? 'Adding or subtracting mixes pens with dollars. Share the $10 equally between the 4 pens.'
      : near(v, 0.4) ? '0.4 is ' + mx('4 ÷ 10') + ', the number of pens you get for $1. The question asks for dollars for 1 pen, so divide the dollars by the pens.'
      : v === 5 ? '$5 is half of $10, so it is the cost of 2 pens. Halve once more for 1 pen.'
      : v === 10 ? '$10 is the cost of all 4 pens. The cost of 1 pen is a quarter of that.' : '',
    hint: 'The mark for 1 pen is a quarter of the way to 4 pens, so the cost under it is a quarter of $10.',
    win: mx('10 ÷ 4 = 2.5') + ', so 1 pen costs $2.50.',
    done: PENS('$2.50', ''),
    recap: '4 pens cost $10, so 1 pen costs $2.50.'
  }),
  then: {
    prompt: 'Zoe buys 6 of these pens, which is 2 more than 4. What do 6 pens cost?',
    why: () => whyBox(dblPic(PENS('$2.50', '$15')), 19, [
      'Each pen costs $2.50, so 6 pens cost ' + mx('6 × 2.50 = 15') + ' dollars.',
      '2 more pens do not cost $2 more. They cost ' + mx('2 × 2.50 = 5') + ' dollars more. Adding the same number to the pens and to the dollars changes the price of a pen.'
    ]),
    build: lined({
      o: PENS('$2.50', '{}'), ans: 15, money: true,
      fb: v => v === 12 ? 'That adds $2 for the 2 extra pens, as if a pen cost $1. Look at the line: what does each pen cost?'
        : v === 5 ? '$5 is the cost of 2 pens. The question asks for the cost of all 6 pens.'
        : v === 20 ? '$20 is double $10, so it is the cost of 8 pens. Zoe buys 6.'
        : v === 60 ? '60 is ' + mx('10 × 6') + '. $10 is the cost of 4 pens, not of 1 pen. Multiply the cost of 1 pen by 6.'
        : near(v, 2.5) ? '$2.50 is the cost of 1 pen. How many lots of that make 6 pens?'
        : near(v, 8.5) ? 'That adds 6 to $2.50. Each of the 6 pens costs $2.50, so multiply.' : '',
      hint: 'You know the cost of 1 pen. Each of the 6 pens costs that much.',
      win: mx('6 × 2.50 = 15') + ', so 6 pens cost $15. The 2 extra pens cost $5, not $2.',
      done: PENS('$2.50', '$15')
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To use a rate: <b>find the amount for one, then multiply</b>.',
  sub: 'Adding the same number to both quantities does not keep the rate: 2 more pens cost $5 more, not $2 more.',
  show(stage) { stage.append(h('<div class="rt-col">' + dblPic(PENS('$2.50', '$15')) + '<p class="rt-note">' + mx('10 ÷ 4 = 2.50') + ' for one, then ' + mx('6 × 2.50 = 15') + '</p></div>')); }
},

/* 10 */ {
  prompt: 'Ben’s family drives 170 km in 2 hours, stops for 1 hour, then drives 70 km in 1 hour. What is their average speed for the whole trip, including the stop?',
  why: () => whyBox(TRIP, 19, [
    'Average speed is the total distance divided by the total time. Distance: ' + mx('170 + 70 = 240') + ' km. Time: ' + mx('2 + 1 + 1 = 4') + ' hours.',
    mx('240 ÷ 4 = 60') + ' km/h. The two driving speeds are 85 km/h and 70 km/h, but their mean, 77.5, ignores the stop and treats the two parts as equally long.'
  ]),
  build: typed({
    draw: stage => makePic(stage, TRIP),
    label: 'Average speed =', post: 'km/h', ans: 60,
    fb: v => v === 77.5 ? '77.5 is halfway between the two driving speeds, 85 km/h and 70 km/h. An average speed is not the mean of the speeds: divide the total distance by the total time.'
      : v === 80 ? '80 is ' + mx('240 ÷ 3') + ', which leaves out the stop. The clock keeps running while the car is stopped, so count that hour too.'
      : v === 240 ? '240 km is the total distance. A speed is a distance for each hour: divide by the total time.'
      : v === 155 ? 'That adds the two driving speeds. Work from the whole trip: the total distance divided by the total time.'
      : v === 85 || v === 70 ? 'That belongs to one part of the trip. The question asks about the whole trip, stop included.'
      : v === 100 ? 'That subtracts the two distances. Add them: the family travels both.'
      : v === 120 ? 'That divides by 2. How many hours pass from the start of the trip to the end?'
      : v === 4 ? '4 hours is the total time. Divide the total distance by it.' : '',
    hint: 'Add up all the kilometres. Add up all the hours, with the stop. Then divide the distance by the time.',
    win: mx('240 ÷ 4 = 60') + ', so the average speed is 60 km/h: 240 km in 4 hours, stop included.'
  })
},

/* 11 */ {
  prompt: 'A cricket team needs 126 runs from its last 18 overs to win. What run rate does it need, in runs per over?',
  why: () => whyBox(dblPic(RUNS('7')), 19, [
    'Runs per over is the number of runs for 1 over: ' + mx('126 ÷ 18 = 7') + '.',
    'Check: ' + mx('18 × 7 = 126') + '. If the team scores fewer than 7 in an over, the rate it needs for the rest goes up.'
  ]),
  build: typed({
    draw: stage => makePic(stage, dblPic(RUNS('?'))),
    label: 'Run rate needed =', post: 'runs per over', ans: 7,
    fb: v => v === 2268 ? 'That is ' + mx('126 × 18') + '. The team needs fewer runs in 1 over than in 18. Share the 126 runs between the 18 overs.'
      : v === 108 || v === 144 ? 'Adding or subtracting mixes runs with overs. Share the 126 runs equally between the 18 overs.'
      : near(v, 0.14) ? 'That is ' + mx('18 ÷ 126') + ', the number of overs for each run. Runs per over means runs divided by overs.'
      : v === 126 ? '126 is the number of runs for all 18 overs. How many is that for each over?' : '',
    hint: 'Runs per over is the number of runs for 1 over. Share the 126 runs equally between the 18 overs.',
    win: mx('126 ÷ 18 = 7') + ', so the team needs 7 runs per over.',
    done: pic => pic.update(dblPic(RUNS('7')))
  })
},

/* 12 */ {
  prompt: 'A car uses 36 L of petrol to travel 450 km. What is its fuel use in litres per 100 km?',
  sub: 'In Australia, fuel use is given for 100 km, not for 1 km, so that the number is easy to read.',
  why: () => whyBox(dblPic(FUEL('8')), 19, [
    '450 km is 4.5 lots of 100 km, so share the petrol between them: ' + mx('36 ÷ 4.5 = 8') + ' L per 100 km.',
    'Or find the amount for 1 km first, ' + mx('36 ÷ 450 = 0.08') + ' L, then multiply by 100.'
  ]),
  build: typed({
    draw: stage => makePic(stage, dblPic(FUEL('?'))),
    label: 'Fuel use =', post: 'L per 100 km', ans: 8,
    fb: v => near(v, 0.08) ? '0.08 L is the petrol for 1 km. The question asks for the petrol for 100 km.'
      : v === 12.5 ? '12.5 is ' + mx('450 ÷ 36') + ', the kilometres travelled on 1 L. The question asks for litres, so the litres are the amount to share out.'
      : v === 16200 ? 'That is ' + mx('36 × 450') + '. The car uses less petrol for 100 km than for 450 km.'
      : v === 414 || v === 486 ? 'Adding or subtracting mixes litres with kilometres. How many lots of 100 km are there in 450 km?'
      : v === 36 ? '36 L is the petrol for all 450 km. The car uses less than that for 100 km.'
      : v === 9 ? 'That divides 36 by 4. How many lots of 100 km are there in 450 km? It is more than 4.'
      : v === 4.5 ? '4.5 is the number of lots of 100 km in 450 km. Share the 36 L between them.' : '',
    hint: 'How many lots of 100 km are there in 450 km? Share the 36 L equally between them.',
    win: mx('36 ÷ 4.5 = 8') + ', so the car uses 8 L per 100 km.',
    done: pic => pic.update(dblPic(FUEL('8')))
  })
},

/* 13 */ {
  prompt: 'A tap fills a tank at a constant rate. What is the missing number of litres?',
  why: () => whyBox(TAP('81'), 19, [
    'Every pair gives the same unit rate: ' + mx('18 ÷ 2 = 9') + ', ' + mx('45 ÷ 5 = 9') + ' and ' + mx('135 ÷ 15 = 9') + ' L per minute.',
    'So after 9 minutes there are ' + mx('9 × 9 = 81') + ' L. The times do not go up in equal steps, so the litres do not either.'
  ]),
  build: typed({
    draw: stage => makePic(stage, TAP('?')),
    label: 'Water after 9 minutes =', post: 'L', ans: 81,
    fb: v => v === 72 ? '72 is ' + mx('45 + 27') + ', the same step as from 18 to 45. That step was for 3 minutes, and from 5 to 9 minutes is 4 minutes.'
      : v === 49 ? 'That adds 4 L for the 4 extra minutes. How many litres run in each minute? It is more than 1.'
      : v === 90 ? '90 is halfway between 45 and 135. Is 9 minutes halfway between 5 minutes and 15 minutes?'
      : v === 63 || v === 108 || v === 117 ? 'Adding or subtracting numbers from the table does not keep the rate. Find the litres for 1 minute, then multiply by 9.'
      : v === 9 ? '9 is the number of minutes, and it is also the litres for 1 minute. The question asks for the water after 9 minutes.' : '',
    hint: 'Use a pair you know to find the litres for 1 minute. Then multiply by 9.',
    win: 'The tap runs at ' + mx('18 ÷ 2 = 9') + ' L per minute, so after 9 minutes there are ' + mx('9 × 9 = 81') + ' L.',
    done: pic => pic.update(TAP('81'))
  })
},

/* 14 */ {
  prompt: 'Each table shows the time and distance for a trip. Which trip is not at a constant rate?',
  why: () => whyBox(tblPic([['Time (hours)', TABLES[1][0]], ['Distance (km)', TABLES[1][1]]]), 19, [
    'In table B, ' + mx('50 ÷ 1 = 50') + ' and ' + mx('100 ÷ 2 = 50') + ', but ' + mx('130 ÷ 3') + ' is about 43 and ' + mx('160 ÷ 4 = 40') + '. The kilometres per hour change.',
    'Table A is 60 km/h all the way. Table C is 45 km/h all the way: its distances jump by different amounts only because its times do.'
  ]),
  build: chosen({
    draw: stage => { stage.append(h(trio())); },
    items: ['Table A', 'Table B', 'Table C'], right: 1, cls: 'rt-three-c',
    fb: ['In table A, divide each distance by its time: ' + mx('60 ÷ 1') + ', ' + mx('120 ÷ 2') + ', ' + mx('180 ÷ 3') + '. Do the kilometres per hour change?', '',
      'Table C’s distances go up by different amounts, but so do its times. Divide each distance by its time: ' + mx('90 ÷ 2') + ', ' + mx('135 ÷ 3') + ', ' + mx('225 ÷ 5') + '.'],
    win: 'Table B. Its first two pairs give 50 km/h, but ' + mx('160 ÷ 4') + ' is 40 km/h. Tables A and C keep one rate: 60 km/h and 45 km/h.'
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(dblPic({ units: ['pens', 'cost'], max: 5, marks: [{ at: 0, bot: '$0' }, { at: 1, bot: '$1.50' }, { at: 2 }, { at: 3, bot: '$4.50' }, { at: 4 }, { at: 5, bot: '$7.50' }],
    say: 'A double number line. 1 pen is level with 1 dollar 50, 3 pens with 4 dollars 50 and 5 pens with 7 dollars 50' }), 19, [
    mx('4.50 ÷ 3 = 1.50') + ' for one pen, so 5 pens cost ' + mx('5 × 1.50 = 7.50') + ' dollars. Adding 2 to both gives $6.50, which is too little.',
    '$4 per kilogram means 1 kg for $4. Turned round it is ' + mx('1 ÷ 4 = 0.25') + ' kg per dollar: a different number with a different unit.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Leo', 'Dee'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“3 pens cost $4.50, so 5 pens cost $6.50.”', agree: false,
        hint: 'What does 1 pen cost? Use that to price the 2 extra pens.', why: 'One pen costs ' + mx('4.50 ÷ 3 = 1.50') + ', so 5 pens cost ' + mx('5 × 1.50 = 7.50') + ' dollars. Ava added 2 to both numbers.' },
      { who: who[1], say: '“At a steady 60 km/h, a car travels 60 kilometres in each hour.”', agree: true,
        hint: '“Per” means “for each”. What is the “one” in kilometres per hour?', why: 'Kilometres per hour is the distance for 1 hour, so at a steady 60 km/h a car covers 60 km in each hour.' },
      { who: who[2], say: '“Dollars per kilogram and kilograms per dollar are the same rate.”', agree: false,
        hint: 'Try it with $4 per kilogram. How many kilograms do you get for $1?', why: '$4 per kilogram is ' + mx('1 ÷ 4 = 0.25') + ' kg per dollar. The division is the other way round, so it is a different rate with a different unit.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Leo is right. Ava added the same number to both quantities, and Dee mixed up which quantity is the “one”.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'For one'], [4, 'Using a unit rate'], [9, 'Rates in context']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A rate tells you how much of one quantity goes with each unit of another.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('km/h') + '<span>A rate compares two quantities with different units.</span></li>' +
    '<li>' + art('for 1') + '<span>A unit rate is the amount for one.</span></li>' +
    '<li>' + art('÷ then ×') + '<span>Find the amount for one, then multiply. Adding the same number to both does not keep the rate.</span></li>' +
    '<li>' + art('per') + '<span>Say the units: per hour, per kilogram, per 100 km.</span></li></ul>'));
}
