// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['unit rate', 'rate'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cp-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans"' + (wide ? ' class="cp-wide"' : '') + ' type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="10">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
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
const whyBox = (pic, width, lines) => '<div class="cp-wy"><div class="cp-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cp-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
  let s = ln('cp-ln', x0, g.y1, x1, g.y1) + ln('cp-ln', x0, g.y2, x1, g.y2) +
    '<text class="cp-u" x="' + (g.L - 12) + '" y="' + (g.y1 + 5) + '" text-anchor="end">' + o.units[0] + '</text><text class="cp-u" x="' + (g.L - 12) + '" y="' + (g.y2 + 5) + '" text-anchor="end">' + o.units[1] + '</text>';
  let dots = '';
  o.marks.forEach(m => {
    const x = dblX(o, m.at), bot = m.bot == null ? '' : String(m.bot), ask = bot === '{}' || bot[0] === '?';
    s += ln('cp-tie', x, g.y1, x, g.y2) + ln('cp-tk', x, g.y1 - 6, x, g.y1 + 6) + ln('cp-tk', x, g.y2 - 6, x, g.y2 + 6);
    if (bot) dots += '<circle class="cp-dot' + (ask ? ' q' : '') + '" cx="' + n1(x) + '" cy="' + g.y2 + '" r="4.5"/>';      // a dot where the amount is given or asked for
    const top = String(m.top == null ? m.at : m.top), askTop = top[0] === '?';
    if (askTop) dots += '<circle class="cp-dot q" cx="' + n1(x) + '" cy="' + g.y1 + '" r="4.5"/>';
    s += '<text class="cp-t' + (askTop ? ' q' : '') + '" x="' + n1(x) + '" y="' + (g.y1 - 13) + '" text-anchor="middle">' + top + '</text>';
    const t = bot === '{}' ? (live ? '' : '?') : bot;
    // the label under 0 ends at its mark, to leave room for a box at the next mark
    if (t) s += '<text class="cp-t' + (ask ? ' q' : '') + '" x="' + n1(m.at === 0 ? x + 6 : x) + '" y="' + (g.y2 + 23) + '" text-anchor="' + (m.at === 0 ? 'end' : 'middle') + '">' + t + '</text>';
  });
  return '<svg class="cp-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + (o.say || 'A double number line') + '">' + s + dots + '</svg>';
}
const dblPic = o => '<div class="cp-dbl still">' + dblSvg(o, false) + '</div>';
function makeDouble(host, o, ctx) {
  const box = h('<div class="cp-dbl"></div>');
  let inps = [];
  function draw(o2) {
    o = o2;
    let k = 0;
    box.innerHTML = dblSvg(o, true) + o.marks.filter(m => m.bot === '{}').map(m => '<span class="cp-in' + (o.wide ? ' wide' : '') + '" style="left:' + (dblX(o, m.at) / DBL.W * 100).toFixed(2) + '%">' + (o.pre ? '<span class="m">' + o.pre + '</span>' : '') +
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
  const box = h('<div class="cp-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}
// A table written across the page: rows is [[name, [cell, ...]], ...]. A cell that starts with ? is the one to find (blue).
const tblPic = rows => '<div class="cp-tb"><table class="cp-tbl">' + rows.map(r => '<tr><th>' + r[0] + '</th>' + r[1].map(v => String(v)[0] === '?' ? '<td class="ask">' + v + '</td>' : '<td>' + v + '</td>').join('') + '</tr>').join('') + '</table></div>';
// A table with boxes to type in, written across the page: rows is [[name, [cell, ...]], ...], and a cell '{}' is a box.
// names: a label for each box, in the order the boxes come (row by row), for a screen reader. pre: text in front of
// every box (a dollar sign).
// vals() lists the numbers typed (NaN for anything that is not a number); markAt(i, c) colours box i 'bad' or 'good'
// ('' clears it); set(list) fills the boxes; lock() ends typing.
function makeFill(host, rows, ctx, names, pre) {
  let k = 0;
  const box = h('<div class="cp-tb"><table class="cp-tbl cp-fill">' + rows.map(r => '<tr><th>' + r[0] + '</th>' + r[1].map(v => v === '{}'
    ? '<td class="ask">' + (pre ? '<span class="m">' + pre + '</span>' : '') + '<input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8" aria-label="' + (names[k++] || 'Box') + '"></td>'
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
const listPic = rows => '<div class="cp-list">' + tblPic(rows) + '</div>';


// Packs of the same thing in different sizes, side by side and drawn to scale: each pack is a yellow block whose
// height is in proportion to the amount in it. items: [{ amt: the amount as a number, top: its label above the block
// ('2 L'), price: the text under it ('$4.80'), note: a second line under the price ('$2.40 per L') }], say: the description.
function packPic(items, say) {
  const big = Math.max(...items.map(i => i.amt)), H = 84, bw = 64, gap = 350 / items.length, base = 26 + H;
  const notes = items.some(i => i.note);
  let s = '';
  items.forEach((it, k) => {
    const cx = gap * (k + 0.5), hh = Math.max(8, it.amt / big * H);
    s += '<rect class="cp-pack" x="' + n1(cx - bw / 2) + '" y="' + n1(base - hh) + '" width="' + bw + '" height="' + n1(hh) + '" rx="5"/>' +
      '<text class="cp-t" x="' + n1(cx) + '" y="' + n1(base - hh - 8) + '" text-anchor="middle">' + it.top + '</text>' +
      '<text class="cp-t" x="' + n1(cx) + '" y="' + (base + 21) + '" text-anchor="middle">' + it.price + '</text>' +
      (it.note ? '<text class="cp-t' + (it.note[0] === '?' ? ' q' : '') + '" x="' + n1(cx) + '" y="' + (base + 42) + '" text-anchor="middle">' + it.note + '</text>' : '');
  });
  return '<div class="cp-packs"><svg class="cp-svg" viewBox="0 0 350 ' + (base + (notes ? 50 : 29)) + '" role="img" aria-label="' + say + '">' + s + '</svg></div>';
}

/* ---------- two plans on one graph ---------- */
// The cost of two plans against the amount used, as two straight lines on one graph, each drawn from its plan's fixed
// fee and its rate (cost = fee + rate × amount). The first plan is blue and the second purple.
// o: { plans: [{ name, fee, rate }, { name, fee, rate }], xmax, ymax: the ends of the axes, xstep, ystep: a gridline and
//      a label every so many, unit: the unit of the amount ('GB'), say: the description }
// plansSvg(o, g) is the picture, with a marker at the amount g (no marker if g is null); plansPic(o, g) is a still
// graph for a bridge or a Why? panel.
// makePlans(host, o, ctx) puts the graph on a card with a slider for the amount used; both costs are read out under
// it. value() is the amount the slider is at and set(g) moves it.
const PLN = { W: 350, H: 190, L: 44, R: 286, T: 12, B: 158 };
const planCost = (p, g) => p.fee + p.rate * g;
function plansSvg(o, g) {
  const q = PLN, X = v => q.L + v / o.xmax * (q.R - q.L), Y = c => q.B - c / o.ymax * (q.B - q.T);
  let s = '';
  for (let v = 0; v <= o.xmax; v += o.xstep) s += '<line class="cp-gl" x1="' + n1(X(v)) + '" y1="' + q.T + '" x2="' + n1(X(v)) + '" y2="' + q.B + '"/><text class="cp-gt" x="' + n1(X(v)) + '" y="' + (q.B + 18) + '" text-anchor="middle">' + v + '</text>';
  for (let c = 0; c <= o.ymax; c += o.ystep) s += '<line class="cp-gl" x1="' + q.L + '" y1="' + n1(Y(c)) + '" x2="' + q.R + '" y2="' + n1(Y(c)) + '"/>' + (c ? '<text class="cp-gt" x="' + (q.L - 6) + '" y="' + n1(Y(c) + 5) + '" text-anchor="end">$' + c + '</text>' : '');
  s += '<path class="cp-ax" d="M' + q.L + ' ' + q.T + 'V' + q.B + 'H' + q.R + '"/><text class="cp-gt" x="' + (q.R + 18) + '" y="' + (q.B + 18) + '">' + o.unit + '</text>';
  o.plans.forEach((p, k) => {
    s += '<line class="cp-pl' + (k ? ' two' : '') + '" x1="' + n1(X(0)) + '" y1="' + n1(Y(planCost(p, 0))) + '" x2="' + n1(X(o.xmax)) + '" y2="' + n1(Y(planCost(p, o.xmax))) + '"/>' +
      '<text class="cp-pn' + (k ? ' two' : '') + '" x="' + (q.R + 6) + '" y="' + n1(Y(planCost(p, o.xmax)) + 5) + '">' + p.name + '</text>';
  });
  if (g != null) s += '<line class="cp-mk" x1="' + n1(X(g)) + '" y1="' + q.T + '" x2="' + n1(X(g)) + '" y2="' + q.B + '"/>' +
    o.plans.map((p, k) => '<circle class="cp-pd' + (k ? ' two' : '') + '" cx="' + n1(X(g)) + '" cy="' + n1(Y(planCost(p, g))) + '" r="5.5"/>').join('');
  return '<svg class="cp-svg" viewBox="0 0 ' + q.W + ' ' + q.H + '" role="img" aria-label="' + o.say + '">' + s + '</svg>';
}
const plansPic = (o, g) => '<div class="cp-plans">' + plansSvg(o, g == null ? null : g) + '</div>';
function makePlans(host, o, ctx, start) {
  const box = h('<div class="cp-plans"><div class="cp-graph"></div><input type="range" min="0" max="' + o.xmax + '" step="1" aria-label="Amount used, in ' + o.unit + '"><p class="cp-read" aria-live="polite"></p></div>');
  const graph = $('.cp-graph', box), inp = $('input', box), read = $('.cp-read', box);
  function draw() {
    const g = +inp.value;
    graph.innerHTML = plansSvg(o, g);
    inp.style.setProperty('--fill', (g / o.xmax * 100) + '%');
    read.innerHTML = '<span class="m">' + g + '</span> ' + o.unit + ': ' + o.plans.map((p, k) => '<span class="cp-key' + (k ? ' two' : '') + '">' + p.name + ' <span class="m">' + money(planCost(p, g)) + '</span></span>').join(' ');
  }
  inp.value = start == null ? 0 : start;
  inp.addEventListener('input', draw);
  draw();
  host.append(box);
  return { value: () => +inp.value, set(g) { inp.value = g; draw(); } };
}

// the pictures
// 1, 2: two bottles of orange juice. a, b: a line under each price
const JUICE = (a, b) => packPic([{ amt: 1.25, top: '1.25 L', price: '$3.50', note: a }, { amt: 2, top: '2 L', price: '$4.80', note: b }],
  'Two bottles of orange juice drawn to scale. The 1.25 litre bottle costs 3 dollars 50. The 2 litre bottle costs 4 dollars 80');
// 3: two boxes of dishwasher tablets
const TABS = (a, b) => packPic([{ amt: 20, top: '20 tablets', price: '$9', note: a }, { amt: 30, top: '30 tablets', price: '$14.10', note: b }],
  'Two boxes of dishwasher tablets drawn to scale. The box of 20 costs 9 dollars. The box of 30 costs 14 dollars 10');
// 5: two jobs
const JOBS = (a, b) => listPic([['Cafe', ['$208 for 8 hours' + (a || '')]], ['Bakery', ['$162 for 6 hours' + (b || '')]]]);
// 6: weekday and Saturday pay
const SAT = v => tblPic([['', ['Weekday', 'Saturday']], ['Pay for 1 hour', ['$28', v]]]);
const SATLINE = { units: ['hours', 'pay'], max: 6, marks: [{ at: 0, bot: '$0' }, { at: 1, bot: '$42' }, { at: 2 }, { at: 3 }, { at: 4 }, { at: 5 }, { at: 6, bot: '$252' }],
  say: 'A double number line. Saturday hours run from 0 to 6 along the top and pay along the bottom. 1 hour is level with 42 dollars and 6 hours with 252 dollars' };
// 8 to 11: two phone plans
const PLAN_A = { name: 'Plan A', fee: 14, rate: 3 }, PLAN_B = { name: 'Plan B', fee: 50, rate: 0 };
const PHONE = (a, b) => listPic([['Plan A', ['$14 a month + $3 per GB' + (a || '')]], ['Plan B', ['$50 a month, all data included' + (b || '')]]]);
const COSTS = tblPic([['Data (GB)', [4, 8, 16, 20]], ['Plan A', ['$26', '$38', '$62', '$74']], ['Plan B', ['$50', '$50', '$50', '$50']]]);
const GRAPH = { plans: [PLAN_A, PLAN_B], xmax: 20, ymax: 80, xstep: 5, ystep: 20, unit: 'GB',
  say: 'A graph of the monthly cost of two phone plans against the gigabytes of data used, from 0 to 20. Plan A is a straight line that starts at 14 dollars and rises by 3 dollars for each gigabyte. Plan B is a level line at 50 dollars. The lines cross at 12 gigabytes' };
// 12: two bags of rice
const RICE = packPic([{ amt: 5, top: '5 kg', price: '$12', note: '$2.40 per kg' }, { amt: 1, top: '1 kg', price: '$3.50', note: '$3.50 per kg' }],
  'Two bags of rice drawn to scale. The 5 kilogram bag costs 12 dollars, which is 2 dollars 40 per kilogram. The 1 kilogram bag costs 3 dollars 50');
// 13: yoghurt tubs
const TUBS = extra => listPic([['Each', ['$2']], ['Special', ['3 for $5']]].concat(extra ? [['5 tubs', [extra]]] : []));

const cards = [

/* 1 */ {
  prompt: 'A shop sells the same orange juice in two bottles: 1.25 L for $3.50 and 2 L for $4.80. Which bottle is the better buy?',
  sub: 'Shops sell the same thing in several sizes, and the cheaper price tag is not always the better deal. Every price in this lesson is made up.',
  why: () => whyBox(JUICE('10 L for $28', '10 L for $24'), 17, [
    'The two prices are for different amounts, so buy the same amount of each. 10 L is 8 small bottles, ' + mx('8 × 3.50 = 28') + ' dollars, or 5 big bottles, ' + mx('5 × 4.80 = 24') + ' dollars.',
    'The 2 L bottle costs more to buy, but the same amount of juice costs less that way.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, JUICE()),
    items: ['The 1.25 L bottle', 'The 2 L bottle', 'They are the same'], right: 1, cls: 'cp-three-c',
    fb: ['$3.50 is the lower price, but it buys less juice. What would 1 L from each bottle cost?', '',
      'The prices are for different amounts. Work out what 1 L from each bottle costs, then compare.'],
    win: 'The 2 L bottle. For the same 10 L of juice you need 8 small bottles, which cost $28, or 5 big bottles, which cost $24.'
  })
},

/* 2 */ {
  prompt: 'The 1.25 L bottle costs $3.50. What is its unit rate, in dollars per litre?',
  why: () => whyBox(dblPic({ units: ['L', 'cost'], max: 1.25, marks: [{ at: 0, bot: '$0' }, { at: 1, bot: '$2.80' }, { at: 1.25, bot: '$3.50' }],
    say: 'A double number line. Litres run along the top and the cost along the bottom. 1.25 litres is level with 3 dollars 50 and 1 litre with 2 dollars 80' }), 19, [
    'Dollars per litre means dollars divided by litres: ' + mx('3.50 ÷ 1.25 = 2.80') + '.',
    'Check: 1 L is less than the whole bottle, so it must cost less than $3.50. And ' + mx('1.25 × 2.80 = 3.50') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, JUICE('? per L', '')),
    label: 'Price for 1 L =', pre: '$', ans: 2.8, money: true,
    fb: v => near(v, 0.36) || near(v, 0.357) ? 'That is ' + mx('1.25 ÷ 3.50') + ', the litres you get for $1. Dollars per litre means dollars divided by litres.'
      : near(v, 4.375) || near(v, 4.38) || near(v, 4.37) ? 'That is ' + mx('3.50 × 1.25') + '. 1 L is less than the whole bottle. Would it cost more than $3.50?'
      : near(v, 2.25) || near(v, 4.75) ? 'Adding or subtracting mixes litres with dollars. Share the $3.50 equally between the 1.25 litres.'
      : near(v, 3.5) ? '$3.50 buys the whole bottle, which is 1.25 L. 1 L costs less than that.'
      : near(v, 1.75) ? 'That halves the price, but this bottle holds 1.25 L, not 2 L. Divide the price by the number of litres, 1.25.' : '',
    hint: 'Dollars per litre is the price of 1 L. Divide the dollars by the litres.',
    win: mx('3.50 ÷ 1.25 = 2.80') + ', so the juice in this bottle costs $2.80 per litre.',
    done: pic => pic.update(JUICE('$2.80 per L', '')),
    recap: 'The 1.25 L bottle: $2.80 per litre.'
  }),
  then: {
    prompt: 'The 2 L bottle costs $4.80. What is its price per litre?',
    why: () => whyBox(JUICE('$2.80 per L', '$2.40 per L'), 17, [
      mx('4.80 ÷ 2 = 2.40') + ', so the juice in the 2 L bottle costs $2.40 per litre.',
      'Now both prices are for the same amount, 1 L, and they can be compared: $2.40 is less than $2.80.'
    ]),
    build: typed({
      start: p1 => p1.pic.update(JUICE('$2.80 per L', '? per L')),
      label: 'Price for 1 L =', pre: '$', ans: 2.4, money: true,
      fb: v => near(v, 9.6) ? 'That is ' + mx('4.80 × 2') + '. 1 L is half of this bottle. Would it cost more than the whole bottle?'
        : near(v, 0.42) || near(v, 0.417) ? 'That is ' + mx('2 ÷ 4.80') + ', the litres you get for $1. Dollars per litre means dollars divided by litres.'
        : near(v, 2.8) ? 'That is the first bottle’s price per litre, and it is also ' + mx('4.80 − 2') + '. Share the $4.80 equally between the 2 litres.'
        : near(v, 6.8) ? 'Adding mixes litres with dollars. Share the $4.80 equally between the 2 litres.'
        : near(v, 4.8) ? '$4.80 buys the whole bottle, which is 2 L. What does 1 L cost?' : '',
      hint: 'Dollars per litre is the price of 1 L. Share the $4.80 equally between the 2 litres.',
      win: mx('4.80 ÷ 2 = 2.40') + ', so this juice costs $2.40 per litre: 40 cents per litre less than the smaller bottle.',
      done: pic => pic.update(JUICE('$2.80 per L', '$2.40 per L'))
    })
  }
},

/* 3 */ {
  prompt: 'Dishwasher tablets come in a box of 20 for $9 and a box of 30 for $14.10. Compare them by buying the same amount: what would 60 tablets cost using boxes of 20, and using boxes of 30?',
  why: () => whyBox(TABS('60 for $27', '60 for $28.20'), 17, [
    '60 tablets is 3 boxes of 20, ' + mx('3 × 9 = 27') + ' dollars, or 2 boxes of 30, ' + mx('2 × 14.10 = 28.20') + ' dollars.',
    'For the same 60 tablets the boxes of 20 cost $1.20 less, so the smaller box is the better buy here. No price for one tablet was needed.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, TABS());
    const Q = [{ ans: 27, price: 9, size: 20, lots: 3 }, { ans: 28.2, price: 14.1, size: 30, lots: 2 }];
    const t = makeFill(ctl, [['', ['1 box', '60 tablets']], ['Box of 20', ['$9', '{}']], ['Box of 30', ['$14.10', '{}']]], ctx,
      ['The cost of 60 tablets from boxes of 20, in dollars', 'The cost of 60 tablets from boxes of 30, in dollars'], '$');
    return {
      check() {
        const v = t.vals(), bad = Q.map((q, i) => isNaN(v[i]) || !same(v[i], q.ans) ? i : -1).filter(i => i >= 0);
        Q.forEach((q, i) => t.markAt(i, bad.includes(i) ? 'bad' : ''));
        if (!bad.length) return true;
        if (bad.some(i => isNaN(v[i]))) return MONEY;
        const i = bad[0], q = Q[i], x = v[i], box = 'the box of ' + q.size;
        if (same(x, q.price * 60)) return 'For ' + box + ': that multiplies the price by 60, as if each tablet cost ' + money(q.price) + '. How many boxes of ' + q.size + ' make 60 tablets?';
        if (same(x, q.price + 60 - q.size) || same(x, q.price + 60)) return 'For ' + box + ': adding tablets to dollars does not work. How many boxes of ' + q.size + ' make 60 tablets? Each one costs ' + money(q.price) + '.';
        if (same(x, q.price)) return 'For ' + box + ': ' + money(q.price) + ' buys only ' + q.size + ' tablets. How many boxes make 60?';
        if (same(x, q.price * (5 - q.lots))) return 'For ' + box + ': check how many boxes of ' + q.size + ' make 60 tablets. It is not the same number for both sizes.';
        return 'For ' + box + ': how many boxes of ' + q.size + ' make 60 tablets? Each box costs ' + money(q.price) + '.';
      },
      win: () => mx('3 × 9 = 27') + ' and ' + mx('2 × 14.10 = 28.20') + '. For the same 60 tablets the boxes of 20 cost less, so the smaller box is the better buy here.',
      won() { Q.forEach((q, i) => t.markAt(i, 'good')); t.lock(); pic.update(TABS('60 for $27', '60 for $28.20')); },
      solve() { t.set(['27', '28.20']); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To compare two rates, put both in the <b>same unit</b>: the price <b>for one</b>, or the price <b>for the same amount</b>.',
  sub: 'Price for one: $2.80 per litre against $2.40 per litre. Price for the same amount: 60 tablets for $27 against 60 tablets for $28.20.',
  show(stage) { stage.append(h(JUICE('$2.80 per L', '$2.40 per L'))); }
},

/* 5 */ {
  prompt: 'A cafe pays $208 for an 8-hour shift. A bakery pays $162 for a 6-hour shift. Which job has the higher rate of pay per hour?',
  why: () => whyBox(JOBS(' = $26 per hour', ' = $27 per hour'), 19, [
    'Find the pay for 1 hour at each job: ' + mx('208 ÷ 8 = 26') + ' and ' + mx('162 ÷ 6 = 27') + '.',
    'The cafe shift pays more money because it is longer. For each hour worked, the bakery pays $1 more.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, JOBS()),
    items: ['The cafe', 'The bakery', 'They are the same'], right: 1, cls: 'cp-three-c',
    fb: ['$208 is more money, but it is for more hours. What does each job pay for 1 hour?', '',
      'The two amounts are for different numbers of hours. Work out what each job pays for 1 hour, then compare.'],
    win: 'The bakery: ' + mx('162 ÷ 6 = 27') + ' dollars per hour, and the cafe pays ' + mx('208 ÷ 8 = 26') + ' dollars per hour.'
  })
},

/* 6 */ {
  prompt: 'Ben is paid $28 per hour on weekdays. On Saturdays his rate is one and a half times as much. What is he paid for a 6-hour Saturday shift?',
  why: () => whyBox(dblPic(SATLINE), 19, [
    'The Saturday rate is ' + mx('1.5 × 28 = 42') + ' dollars per hour: $28 and half as much again, $14.',
    'Then 6 hours at that rate: ' + mx('6 × 42 = 252') + ' dollars.'
  ]),
  build: typed({
    draw: stage => makePic(stage, SAT('1.5 × $28')),
    label: 'Saturday pay =', pre: '$', ans: 252, money: true,
    fb: v => v === 168 ? 'That is 6 hours at the weekday rate. On Saturday each hour pays one and a half times as much.'
      : v === 42 ? '$42 is the Saturday pay for 1 hour. How long is the shift?'
      : v === 210 ? 'That is ' + mx('28 × 7.5') + ', which adds 1.5 to the hours. The 1.5 multiplies the rate: find the Saturday pay for 1 hour first.'
      : v === 48 ? 'That adds the 6 hours to the Saturday rate. Each of the 6 hours pays that rate, so multiply.'
      : v === 174 || v === 177 || v === 169.5 ? 'The 1.5 multiplies the hourly rate; it is not an amount to add. Find the Saturday pay for 1 hour first.'
      : v === 9 || v === 14 ? 'Find the Saturday pay for 1 hour first: one and a half times $28. Then count the hours.'
      : v === 336 ? 'That is double the weekday pay. One and a half times is the rate and half as much again.' : '',
    hint: 'Work out the Saturday pay for 1 hour first: one and a half times $28. Then multiply by the hours.',
    win: 'The Saturday rate is ' + mx('1.5 × 28 = 42') + ' dollars per hour, and ' + mx('6 × 42 = 252') + ', so Ben is paid $252.',
    done: pic => pic.update(SAT('$42'))
  })
},

/* 7 */ {
  prompt: 'One job is advertised at $58,000 per year and another at $1,150 per week. Which pays more in a year of 52 weeks?',
  why: () => whyBox(listPic([['Per year', ['$58,000']], ['Per week', ['$1,150 × 52 = $59,800']]]), 19, [
    'Put both in the same unit. A year is 52 weeks, so the weekly job pays ' + mx('52 × 1,150 = 59,800') + ' dollars per year.',
    '$59,800 is more than $58,000. Comparing 58,000 with 1,150 compares dollars per year with dollars per week.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: ['$58,000 per year', '$1,150 per week', 'They pay the same'], right: 1, cls: 'cp-three-c',
    fb: ['58,000 is the bigger number, but it is for a whole year and 1,150 is for one week. What does the weekly job pay in 52 weeks?', '',
      'Put both in the same unit. What does $1,150 per week come to in 52 weeks?'],
    win: '$1,150 per week: ' + mx('52 × 1,150 = 59,800') + ', and $59,800 per year is more than $58,000 per year.'
  })
},

/* 8 */ {
  prompt: 'Phone Plan A costs $14 a month plus $3 for each gigabyte (GB) of data. Plan B costs $50 a month with all data included. Mia uses 6 GB in a month. What does Plan A cost her?',
  why: () => whyBox(PHONE(), 19, [
    'Plan A has two parts: the fee, paid whatever Mia uses, and the data, ' + mx('6 × 3 = 18') + ' dollars.',
    mx('14 + 18 = 32') + ', so Plan A costs $32 for the month. That is less than Plan B’s $50.'
  ]),
  build: typed({
    draw: stage => makePic(stage, PHONE()),
    label: 'Plan A for 6 GB =', pre: '$', ans: 32, money: true,
    fb: v => v === 18 ? '$18 pays for the data. Plan A also has a fee that Mia pays every month.'
      : v === 102 ? 'That is ' + mx('17 × 6') + ', which charges the $14 fee for every gigabyte. The fee is paid once a month.'
      : v === 23 ? 'That adds 14, 3 and 6. Each of the 6 gigabytes costs $3, so multiply first.'
      : v === 17 ? '$17 is Plan A for 1 GB. Mia uses 6 GB.'
      : v === 87 ? 'That multiplies the fee by 6. The fee is paid once; it is each gigabyte that costs $3.'
      : v === 50 ? '$50 is Plan B. The question asks about Plan A.'
      : v === 20 ? 'That adds the 6 GB to the fee. Each gigabyte costs $3.' : '',
    hint: 'Plan A has two parts: the $14 fee, paid once, and $3 for each of the 6 gigabytes.',
    win: mx('14 + 6 × 3 = 32') + ', so Plan A costs Mia $32 for the month.',
    done: pic => pic.update(PHONE(' ($32 for 6 GB)', '')),
    recap: 'For 6 GB, Plan A costs $32 and Plan B costs $50.'
  }),
  then: {
    prompt: 'Leo uses 15 GB in a month. Which plan is cheaper for him?',
    why: () => whyBox(PHONE(' ($59 for 15 GB)', ''), 19, [
      'Plan A for 15 GB: ' + mx('14 + 15 × 3 = 59') + ' dollars. Plan B is $50, so Plan B is cheaper for Leo.',
      'Without the fee, Plan A looks like $45 and seems cheaper. The fee is part of the price every month.'
    ]),
    build: (stage, ctl, ctx, p1) => {
      const ch = makeChoices(ctl, ['Plan A', 'Plan B', 'They cost the same'], ctx);
      ch.wrap.classList.add('cp-three-c');
      const fb = ['Plan A has the lower fee, and it was cheaper for 6 GB. Work out its whole cost for 15 GB: the fee, and $3 for each gigabyte.', '',
        'Work out Plan A for 15 GB: the fee, and $3 for each gigabyte. Then compare it with $50.'];
      return {
        check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return fb[s]; },
        win: () => 'Plan B. Plan A would cost ' + mx('14 + 15 × 3 = 59') + ' dollars, which is more than $50.',
        won() { ch.mark(1, 'good'); ch.lock(); p1.pic.update(PHONE(' ($59 for 15 GB)', '')); },
        solve() { ch.set([1]); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A plan with a fixed fee and a rate costs <b>fee + rate × amount</b>. Which plan is best <b>depends on how much you use</b>.',
  sub: 'Plan A was cheaper for 6 GB ($32 against $50) and dearer for 15 GB ($59 against $50).',
  show(stage) { stage.append(h(listPic([['Plan A', ['$14 + $3 × gigabytes used']], ['Plan B', ['$50']]]))); }
},

/* 10 */ {
  prompt: 'Plan A costs $14 a month plus $3 per GB. Plan B costs $50 a month. For how many gigabytes do the two plans cost the same?',
  why: () => whyBox(plansPic(GRAPH, 12), 17, [
    'Plan A starts at $14 and goes up $3 for each gigabyte. It has ' + mx('50 − 14 = 36') + ' dollars to climb, which takes ' + mx('36 ÷ 3 = 12') + ' GB.',
    'Check: ' + mx('14 + 12 × 3 = 50') + '. At 12 GB both plans cost $50.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, PHONE());
    const ans = makeAnswer(ctl, 'Same cost at', ctx, '', 'GB');
    let shown = false;
    const table = () => { if (!shown) { shown = true; pic.update('<div class="cp-col">' + PHONE() + COSTS + '</div>'); } };
    return {
      check() {
        const v = ans.value();
        if (isNaN(v)) { ans.mark('bad'); return NUM; }
        if (same(v, 12)) return true;
        ans.mark('bad'); table();
        return near(v, 16.67) || near(v, 16.7) || near(v, 16.66) ? 'That is ' + mx('50 ÷ 3') + ', which leaves out Plan A’s fee. The table shows Plan A with its fee: between which two amounts does it pass $50?'
          : v === 36 ? '$36 is the gap between the two fees, in dollars. The question asks for gigabytes: Plan A closes that gap a few dollars at a time.'
          : v === 33 ? 'That subtracts the fee and the rate from 50. The table shows Plan A’s cost: between which two amounts does it pass $50?'
          : v === 50 ? '$50 is the cost when they match. The question asks for the gigabytes. The table shows Plan A’s cost for some amounts.'
          : 'The table shows each plan’s cost for some amounts of data. Between which two amounts does Plan A pass $50?';
      },
      win: () => mx('14 + 12 × 3 = 50') + ', so at 12 GB both plans cost $50.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('12'); }
    };
  }
},

/* 11 */ {
  prompt: 'The graph shows the monthly cost of both plans. Move the slider to change the data used. For which amounts of data is Plan A cheaper?',
  why: () => whyBox(plansPic(GRAPH, 12), 17, [
    'The lower line is the cheaper plan. Left of the crossing at 12 GB, Plan A’s line is underneath, so Plan A is cheaper for fewer than 12 GB.',
    'Right of the crossing Plan B is cheaper, and at exactly 12 GB they cost the same. The best plan depends on how much data you use.'
  ]),
  build(stage, ctl, ctx) {
    const g = makePlans(stage, GRAPH, ctx, 0);
    const ch = makeChoices(ctl, ['Fewer than 12 GB', 'More than 12 GB', 'Any amount of data'], ctx);
    ch.wrap.classList.add('cp-three-c');
    const fb = ['', 'Move the slider past 12 GB and read both costs. Which line is lower there? The lower line is the cheaper plan.',
      'Plan A has the lower fee, but its cost keeps rising. Move the slider to 18 GB and read both costs.'];
    return {
      check() { const s = ch.sel()[0]; if (s === 0) return true; ch.mark(s, 'bad'); return fb[s]; },
      win: () => 'Fewer than 12 GB. Left of the crossing Plan A’s line is lower; right of it Plan B’s is.',
      won() { ch.mark(0, 'good'); ch.lock(); g.set(12); },
      solve() { ch.set([0]); }
    };
  }
},

/* 12 */ {
  prompt: 'A 5 kg bag of rice costs $12 and a 1 kg bag costs $3.50. The unit price says the 5 kg bag is the better buy. When could the 1 kg bag be the better choice?',
  why: () => whyBox(RICE, 17, [
    'The 5 kg bag is $2.40 per kilogram and the 1 kg bag is $3.50 per kilogram, so the big bag wins on unit price.',
    'But the saving is real only if you use all the rice. If much of a big bag is wasted, or you cannot carry or store it, the small bag is the better choice.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, RICE),
    items: ['Never: the lower unit price is always the better choice', 'When the 1 kg bag has a brighter label', 'When you would not use 5 kg before it spoils, or cannot carry or store it'], right: 2,
    fb: ['The unit price compares the cost of each kilogram. What happens to that saving if half of the big bag is never eaten?',
      'A label does not change what the rice costs or how much of it you can use. Think about what happens to rice that is not needed.', ''],
    win: 'A lower unit price helps only if you use what you buy. Rice that is thrown out is money spent on nothing.'
  })
},

/* 13 */ {
  prompt: 'Tubs of yoghurt cost $2 each, or 3 for $5. What is the least Zoe can pay for exactly 5 tubs?',
  why: () => whyBox(TUBS('$5 + 2 × $2 = $9'), 17, [
    'Use the special for 3 tubs, $5, and buy the other 2 at the single price: ' + mx('5 + 2 × 2 = 9') + ' dollars.',
    'Five singles cost $10. The special rate applies only to whole lots of 3, so the 2 tubs left over are $2 each.'
  ]),
  build: typed({
    draw: stage => makePic(stage, TUBS()),
    label: 'Least cost for 5 tubs =', pre: '$', ans: 9, money: true,
    fb: v => v === 10 ? 'That is 5 tubs at $2 each (or the special twice, which buys 6 tubs). Can the special make some of the 5 cheaper?'
      : near(v, 8.33) || near(v, 8.34) || near(v, 8.3) ? 'That uses the special rate for all 5 tubs. The special is only for whole lots of 3.'
      : v === 7 ? 'That is the two prices added: the special and one single, which is 4 tubs. Zoe wants 5.'
      : v === 5 ? '$5 buys 3 tubs on the special. Zoe wants 5.'
      : v === 8 ? 'Count the tubs that $8 buys. Zoe wants 5: how many can go on the special, and how many are left over?'
      : v === 2 ? '$2 buys 1 tub. Zoe wants 5.' : '',
    hint: 'The special covers whole lots of 3. How many of the 5 tubs are left over?',
    win: mx('5 + 2 × 2 = 9') + ', so the least Zoe can pay is $9: the special for 3 tubs and two more at $2 each.',
    done: pic => pic.update(TUBS('$5 + 2 × $2 = $9'))
  })
},

/* 14 */ {
  prompt: 'Dee is offered a salary of $62,000 a year, or a job at $32 an hour for 38 hours a week. Which pays more in a year, if she is paid for all 52 weeks?',
  why: () => whyBox(listPic([['Salary', ['$62,000 per year']], ['Hourly job', ['$32 × 38 × 52 = $63,232 per year']]]), 21, [
    'Change one quantity at a time. A week: ' + mx('32 × 38 = 1,216') + ' dollars. A year: ' + mx('1,216 × 52 = 63,232') + ' dollars.',
    '$63,232 is more than $62,000. An hourly rate says nothing until you know the hours.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: ['The salary', 'The hourly job', 'They pay the same'], right: 1, cls: 'cp-three-c',
    fb: ['62,000 is far bigger than 32, but one is for a year and the other for an hour. Work out the hourly job for a week of 38 hours, then for 52 weeks.', '',
      'Put both in dollars per year. Work out the hourly job for a week of 38 hours, then for 52 weeks.'],
    win: 'The hourly job: ' + mx('32 × 38 × 52 = 63,232') + ', and $63,232 per year is more than $62,000 per year.'
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(plansPic(GRAPH, 15), 17, [
    'A bigger pack is the better buy only when its unit price is lower, and a plan with a low fee can cost more once the rate is counted: at 15 GB, Plan A is $59 and Plan B is $50.',
    'Every comparison in this lesson worked the same way: put both options in the same unit, for the amount you need.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Cam', 'Mia'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“The bigger pack is always the better buy.”', agree: false,
        hint: 'Try a 1 kg bag of flour for $2.50 and a 2 kg bag for $5.20. What does 1 kg cost in each?', why: 'Not always. If 1 kg costs $2.50 and 2 kg costs $5.20, the bigger bag is ' + mx('5.20 ÷ 2 = 2.60') + ' dollars per kilogram, which is more. The box of 20 tablets was a better buy than the box of 30, too.' },
      { who: who[1], say: '“To compare two prices, find what each costs for the same amount.”', agree: true,
        hint: 'Think of the juice (the price of 1 L) and the tablets (the price of 60).', why: 'Yes. The price for one, or the price for the same amount, puts both options in the same unit.' },
      { who: who[2], say: '“The plan with the lowest monthly fee is always the cheapest.”', agree: false,
        hint: 'Plan A had a $14 fee and Plan B a $50 fee. Which was cheaper for 15 GB?', why: 'Not always. Plan A’s fee was $14, but for 15 GB it cost ' + mx('14 + 15 × 3 = 59') + ' dollars, more than Plan B’s $50. The rate counts too.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Cam is right. “Always” fails for Ava and Mia: the best buy and the best plan depend on the unit price and on how much you use.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Best buys'], [4, 'Pay'], [9, 'It depends']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'To compare two offers, put both in the same unit.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('same unit') + '<span>Put both options in the same unit before comparing.</span></li>' +
    '<li>' + art('$ ÷ L') + '<span>Unit price = price ÷ amount.</span></li>' +
    '<li>' + art('14 + 3 × 6') + '<span>A plan costs its fee plus rate × amount used.</span></li>' +
    '<li>' + art('how much?') + '<span>The best choice can depend on how much you need.</span></li></ul>'));
}
