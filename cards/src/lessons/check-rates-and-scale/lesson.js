/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const n1 = v => (+v).toFixed(1);
// The number in a typed answer, or NaN. A dollar sign in front (with A or S), a unit in letters after it, spaces and
// commas are ignored, so $45, 45.00 and A$45 are all read as 45, and money is not held to a number of decimal places.
const readNum = s => { s = String(s).trim().replace(/^[as]?\$\s*/i, '').replace(/[\s,]/g, '').replace(/[a-z²\/]+$/i, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? +s : NaN; };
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

// A typed number. pre: text before the box ('1 :'), post: the unit after it. value() is the number typed (readNum),
// or NaN. strip: a pattern taken off what was typed before it is read (a scale typed in full, 1:40, in a box that
// already has "1 :" in front of it).
function makeAnswer(host, label, ctx, pre, post, strip) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="rs-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="9">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => readNum(strip ? inp.value.trim().replace(strip, '') : inp.value),
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="rs-wy"><div class="rs-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="rs-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- the double number line (from rates) ---------- */
// Two scales drawn one under the other and kept in step: centimetres on the plan along the top and the real length
// along the bottom. A mark is one place on both scales, joined by a dashed line. Both scales start at 0 and are
// drawn to scale.
// o: { units: [top, bottom]: a short label at the left-hand end of each scale ('plan (cm)', 'real (m)'),
//      max: the value at the right-hand end of the top scale,
//      marks: [{ at: the value on the top scale, top: its label (at, if not given), bot: the label on the bottom
//                scale ('' for none) }]: a label that starts with ? is an amount still to find (blue),
//      say: the description }
// dblPic(o) is a still line for a card, a bridge or a Why? panel.
const DBL = { W: 350, H: 102, L: 90, R: 326, y1: 32, y2: 72 };
const dblX = (o, at) => DBL.L + at / o.max * (DBL.R - DBL.L);
function dblSvg(o) {
  const g = DBL, x0 = dblX(o, 0), x1 = dblX(o, o.max);
  const ln = (cls, xa, ya, xb, yb) => '<line class="' + cls + '" x1="' + n1(xa) + '" y1="' + ya + '" x2="' + n1(xb) + '" y2="' + yb + '"/>';
  let s = ln('rs-ln', x0, g.y1, x1, g.y1) + ln('rs-ln', x0, g.y2, x1, g.y2) +
    '<text class="rs-u" x="' + (g.L - 14) + '" y="' + (g.y1 + 5) + '" text-anchor="end">' + o.units[0] + '</text><text class="rs-u" x="' + (g.L - 14) + '" y="' + (g.y2 + 5) + '" text-anchor="end">' + o.units[1] + '</text>';
  let dots = '';
  o.marks.forEach(m => {
    const x = dblX(o, m.at), top = String(m.top == null ? m.at : m.top), bot = m.bot == null ? '' : String(m.bot);
    s += ln('rs-tie', x, g.y1, x, g.y2) + ln('rs-tk', x, g.y1 - 6, x, g.y1 + 6) + ln('rs-tk', x, g.y2 - 6, x, g.y2 + 6);
    if (top[0] === '?') dots += '<circle class="rs-dot q" cx="' + n1(x) + '" cy="' + g.y1 + '" r="4.5"/>';
    if (bot && m.at) dots += '<circle class="rs-dot' + (bot[0] === '?' ? ' q' : '') + '" cx="' + n1(x) + '" cy="' + g.y2 + '" r="4.5"/>';
    s += '<text class="rs-t' + (top[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + (g.y1 - 13) + '" text-anchor="middle">' + top + '</text>';
    if (bot) s += '<text class="rs-t' + (bot[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + (g.y2 + 23) + '" text-anchor="middle">' + bot + '</text>';
  });
  return '<svg class="rs-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + (o.say || 'A double number line') + '">' + s + dots + '</svg>';
}
const dblPic = o => '<div class="rs-dbl">' + dblSvg(o) + '</div>';

/* ---------- a map or plan on a centimetre grid (from scale-on-maps-and-plans) ---------- */
// A made-up map or floor plan drawn on a grid of 1 cm squares, to scale from its numbers. Each grid square stands
// for 1 cm on the page. All positions are in centimetres from the top left-hand corner of the grid.
// o: { cols, rows: the size of the grid in centimetres, cell: the pixels for 1 cm (40 where places are tapped),
//      shapes: [{ x, y, w, h, name: a word written in the middle, two: true for a second shape (purple), rx }]:
//              yellow rectangles (rooms on a plan),
//      route: [[x, y], ...]: a path drawn through these points,
//      labels: [{ x, y, text, anchor, name: true for a place name, q: true for blue }]: length labels and names,
//      places: [{ x, y, name, below: true to write the name under the dot, anchor }]: the places a student can tap,
//      bar: { cm, text }: a scale bar under the grid, cm centimetres long, with 0 at one end and text ('4 km') at
//           the other,
//      read: false to leave the number of centimetres off the ruler's read-out, so that the student counts the
//            ruler's marks,
//      say: the description }
// mapSvg(o) is the picture and mapPic(o) a still one for a card, a bridge or a Why? panel.
// (makeMap, the map with a ruler to tap, is in scale-on-maps-and-plans; this Level Check uses still pictures only.)
const MAP_PAD = 14;
const mapGeom = o => { const c = o.cell || 40; return { c, W: o.cols * c + 2 * MAP_PAD, H: o.rows * c + 2 * MAP_PAD + (o.bar ? 46 : 0), X: x => MAP_PAD + x * c, Y: y => MAP_PAD + y * c }; };
const mapDist = (o, a, b) => Math.hypot(o.places[a].x - o.places[b].x, o.places[a].y - o.places[b].y);
const cmText = d => same(d, Math.round(d)) ? Math.round(d) + ' cm' : 'about ' + n1(d) + ' cm';
// the ruler between two places: a line with a mark at every centimetre
function rulerSvg(o, a, b) {
  const g = mapGeom(o), p = o.places[a], q = o.places[b], d = mapDist(o, a, b), ux = (q.x - p.x) / d, uy = (q.y - p.y) / d;
  let s = '<line class="rs-rline" x1="' + n1(g.X(p.x)) + '" y1="' + n1(g.Y(p.y)) + '" x2="' + n1(g.X(q.x)) + '" y2="' + n1(g.Y(q.y)) + '"/>';
  for (let k = 0; k <= d + 1e-9; k++) {
    const x = g.X(p.x + ux * k), y = g.Y(p.y + uy * k);
    s += '<line class="rs-rtick" x1="' + n1(x - uy * 8) + '" y1="' + n1(y + ux * 8) + '" x2="' + n1(x + uy * 8) + '" y2="' + n1(y - ux * 8) + '"/>';
  }
  return s;
}
function mapSvg(o, ruler) {
  const g = mapGeom(o), gw = o.cols * g.c, gh = o.rows * g.c;
  const txt = (l, cls) => '<text class="rs-lab' + cls + '" x="' + n1(g.X(l.x)) + '" y="' + n1(g.Y(l.y) + 5) + '" text-anchor="' + (l.anchor || 'middle') + '">' + (l.text || l.name) + '</text>';
  let s = '<rect class="rs-bg" x="' + MAP_PAD + '" y="' + MAP_PAD + '" width="' + gw + '" height="' + gh + '"/>';
  for (let i = 0; i <= o.cols; i++) s += '<line class="rs-g" x1="' + g.X(i) + '" y1="' + MAP_PAD + '" x2="' + g.X(i) + '" y2="' + (MAP_PAD + gh) + '"/>';
  for (let j = 0; j <= o.rows; j++) s += '<line class="rs-g" x1="' + MAP_PAD + '" y1="' + g.Y(j) + '" x2="' + (MAP_PAD + gw) + '" y2="' + g.Y(j) + '"/>';
  (o.shapes || []).forEach(r => {
    s += '<rect class="rs-room' + (r.two ? ' two' : '') + '" x="' + n1(g.X(r.x)) + '" y="' + n1(g.Y(r.y)) + '" width="' + n1(r.w * g.c) + '" height="' + n1(r.h * g.c) + '"' + (r.rx ? ' rx="' + r.rx + '"' : '') + '/>';
    if (r.name) s += txt({ x: r.x + r.w / 2, y: r.y + r.h / 2, text: r.name }, ' name in');
  });
  if (o.route) {
    s += '<polyline class="rs-route" points="' + o.route.map(p => n1(g.X(p[0])) + ',' + n1(g.Y(p[1]))).join(' ') + '"/>';
    o.route.forEach(p => { s += '<circle class="rs-pdot" cx="' + n1(g.X(p[0])) + '" cy="' + n1(g.Y(p[1])) + '" r="6"/>'; });
  }
  if (o.bar) {
    const y = MAP_PAD + gh + 16, xa = MAP_PAD + 12, xb = xa + o.bar.cm * g.c;
    s += '<line class="rs-bar" x1="' + xa + '" y1="' + y + '" x2="' + xb + '" y2="' + y + '"/><line class="rs-bar" x1="' + xa + '" y1="' + (y - 6) + '" x2="' + xa + '" y2="' + (y + 6) + '"/><line class="rs-bar" x1="' + xb + '" y1="' + (y - 6) + '" x2="' + xb + '" y2="' + (y + 6) + '"/>' +
      '<text class="rs-lab in" x="' + xa + '" y="' + (y + 25) + '" text-anchor="middle">0</text><text class="rs-lab in" x="' + xb + '" y="' + (y + 25) + '" text-anchor="middle">' + o.bar.text + '</text>';
  }
  s += '<g class="rs-rul">' + (ruler ? rulerSvg(o, ruler[0], ruler[1]) : '') + '</g>';
  (o.labels || []).forEach(l => { s += txt(l, (l.name ? ' name' : '') + (l.q ? ' q' : '')); });
  (o.places || []).forEach((p, i) => {
    const on = ruler && ruler.includes(i);
    s += '<g class="rs-pl' + (on ? ' on' : '') + '" data-i="' + i + '" tabindex="0" role="button" aria-pressed="' + !!on + '" aria-label="' + p.name + '"><circle class="rs-hit" cx="' + n1(g.X(p.x)) + '" cy="' + n1(g.Y(p.y)) + '" r="17"/>' +
      '<circle class="rs-pdot" cx="' + n1(g.X(p.x)) + '" cy="' + n1(g.Y(p.y)) + '" r="6.5"/>' + txt({ x: p.x, y: p.y + (p.below ? 0.5 : -0.5) + (p.below ? 0.05 : -0.1), text: p.name, anchor: p.anchor }, ' name') + '</g>';
  });
  return '<svg class="rs-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="' + (o.places ? 'group' : 'img') + '" aria-label="' + (o.say || 'A map on a centimetre grid') + '">' + s + '</svg>';
}
const mapWidth = o => (mapGeom(o).W / 16).toFixed(2) + 'rem';
const mapPic = (o, ruler, note) => '<div class="rs-map" style="--rs-mw:' + mapWidth(o) + '">' + mapSvg(o, ruler) + (note ? '<p class="rs-key">' + note + '</p>' : '') + '</div>';

/* ---------- other pictures ---------- */
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const box = h('<div class="rs-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}
// A table written across the page: rows is [[name, [cell, ...]], ...]. A cell that starts with ? is the one to find (blue).
const tblPic = rows => '<div class="rs-tb"><table class="rs-tbl">' + rows.map(r => '<tr><th>' + r[0] + '</th>' + r[1].map(v => String(v)[0] === '?' ? '<td class="ask">' + v + '</td>' : '<td>' + v + '</td>').join('') + '</tr>').join('') + '</table></div>';

/* ---------- cards ---------- */
// A card with a box under the picture, or part 2 of a two-part card (the picture stays).
// q: { draw(stage): draws the picture and returns it, label, pre, post, strip, ans, fb(v): feedback for one wrong
//      value, hint: feedback for any other, nan: feedback for an answer that is not one number, win, done(pic): changes the picture once the answer is right, recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = p1 ? p1.pic : q.draw ? q.draw(stage) : null;
  const ans = makeAnswer(ctl, q.label, ctx, q.pre, q.post, q.strip);
  return Object.assign({
    pic,
    check() {
      const v = ans.value();
      if (isNaN(v)) { ans.mark('bad'); return q.nan || NUM; }
      if (same(v, q.ans)) return true;
      ans.mark('bad');
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic); },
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

// A list written down the page: rows is [[name, [text]], ...].
const listPic = rows => '<div class="rs-list">' + tblPic(rows) + '</div>';
const MONEY = 'Type the amount as a number, like 3.20.';

// the lessons the questions come from
const RT = 'rates', CV = 'converting-with-rates', CP = 'comparing-rates-and-plans', SC = 'scale-on-maps-and-plans';

// the pictures, each drawn to scale from its numbers
// 1: 6 muffins for $27
const MUFFINS = (one, ten) => ({ units: ['muffins', 'cost'], max: 10, marks: [{ at: 0, bot: one ? '' : '$0' }].concat(one ? [{ at: 1, bot: one }] : [], [{ at: 6, bot: '$27' }, { at: 10, bot: ten }]),   // the mark for 1 muffin is drawn only once the question is answered, and the $0 label then makes way for it
  say: 'A double number line. Muffins run from 0 to 10 along the top and the cost runs along the bottom. 6 muffins are level with 27 dollars. The cost level with 10 muffins is ' + (ten[0] === '?' ? 'marked with a question mark' : ten) });
// 2: a car park 8 cm long on a 1 : 400 plan
const PARK = { cols: 10, rows: 4, cell: 30, shapes: [{ x: 1, y: 1, w: 8, h: 2, name: 'Car park' }], labels: [{ x: 5, y: 3.5, text: '8 cm' }],
  say: 'A plan on a grid of 1 centimetre squares. The car park is a rectangle 8 centimetres long' };
const PARK_TBL = tblPic([['On the plan', ['1 cm', '8 cm']], ['In real life', ['400 cm', '3200 cm']]]);
// 3: two jars of pasta sauce
const JARS = (a, b) => listPic([['500 g jar', ['$3.20' + (a || '')]], ['750 g jar', ['$4.50' + (b || '')]]]);
// 4: Australian dollars to baht
const BAHT = v => tblPic([['Australian dollars', ['A$1', 'A$36']], ['Thai baht', ['25 baht', v]]]);
// 5: 234 km in 3 hours
const DRIVE = one => ({ units: ['hours', 'km'], max: 3, marks: [{ at: 0, bot: '0' }, { at: 1, bot: one }, { at: 2 }, { at: 3, bot: '234' }],
  say: 'A double number line. Hours run from 0 to 3 along the top and kilometres run along the bottom. 3 hours is level with 234 kilometres. The distance level with 1 hour is ' + (one[0] === '?' ? 'marked with a question mark' : one + ' kilometres') });
// 6: Singapore dollars to Australian dollars
const SING = v => tblPic([['Australian dollars', ['A$1', v]], ['Singapore dollars', ['S$0.80', 'S$60']]]);
// 7: two phone plans
const PLANS = (a, b) => listPic([['Plan A', ['$18 a month + $2 per GB' + (a || '')]], ['Plan B', ['$40 a month, all data included' + (b || '')]]]);
// 8: a 1 : 20 plan
const TWENTY = { units: ['plan (cm)', 'real (cm)'], max: 4, marks: [{ at: 0, bot: '0' }, { at: 1, bot: '20' }, { at: 2, bot: '40' }, { at: 3, bot: '60' }, { at: 4, bot: '80' }],
  say: 'A double number line. Centimetres on the plan run from 0 to 4 along the top and centimetres in real life run from 0 to 80 along the bottom. Each centimetre on the plan is level with 20 more centimetres in real life' };
// 9: 27 L for 360 km
const FUEL = hundred => ({ units: ['km', 'litres'], max: 360, marks: [{ at: 0, bot: '0' }, { at: 100, bot: hundred }, { at: 200 }, { at: 300 }, { at: 360, bot: '27' }],
  say: 'A double number line. Kilometres run from 0 to 360 along the top and litres run along the bottom. 360 kilometres is level with 27 litres. The number of litres level with 100 kilometres is ' + (hundred[0] === '?' ? 'marked with a question mark' : hundred) });
// 10: a 12 m fence drawn 4 cm long
const FENCE = v => tblPic([['On the plan', ['4 cm', '1 cm']], ['In real life', ['12 m', v]]]);

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Rates and scale',
  sub: 'There are 10 questions, mixed from the four lessons on rates, conversions, best buys and scale. Read what each one asks for, and its unit. After two tries, the check shows the answer and moves on.'
},

/* 1: a cost for a different number of items */ {
  from: RT,
  prompt: '6 muffins cost $27. At the same price for each muffin, what do 10 muffins cost?',
  why: () => whyBox(dblPic(MUFFINS('$4.50', '$45')), 19, [
    'Find the cost of one first: ' + mx('27 ÷ 6 = 4.50') + ' dollars for each muffin.',
    'Then multiply: ' + mx('10 × 4.50 = 45') + ' dollars. The 4 extra muffins cost ' + mx('4 × 4.50 = 18') + ' dollars more, not $4 more.'
  ]),
  build: typed({
    draw: stage => makePic(stage, dblPic(MUFFINS('', '?'))),
    label: 'Cost of 10 muffins =', pre: '$', ans: 45, nan: MONEY,
    fb: v => v === 31 ? 'That adds $4 for the 4 extra muffins, as if a muffin cost $1. What does one muffin cost?'
      : v === 270 ? '270 is ' + mx('27 × 10') + '. $27 is the cost of 6 muffins, not of 1 muffin.'
      : v === 4.5 ? '$4.50 is the cost of 1 muffin. How many lots of that make 10 muffins?'
      : v === 18 ? '$18 is the cost of the 4 extra muffins. The question asks for the cost of all 10.'
      : near(v, 16.2) ? 'Would 10 muffins cost less than 6 muffins? Find the cost of 1 muffin, then multiply by 10.'
      : v === 54 ? '$54 is double $27, so it is the cost of 12 muffins. The question asks for 10.' : '',
    hint: 'Find the cost of 1 muffin first. Then each of the 10 muffins costs that much.',
    win: mx('27 ÷ 6 = 4.50') + ' for one muffin, and ' + mx('10 × 4.50 = 45') + ', so 10 muffins cost $45.',
    done: pic => pic.update(dblPic(MUFFINS('$4.50', '$45')))
  })
},

/* 2: plan to real, in metres */ {
  from: SC,
  prompt: 'A plan of a school is drawn at a scale of 1 : 400. The car park is 8 cm long on the plan. How long is the real car park, in metres?',
  why: () => whyBox(PARK_TBL, 17, [
    'Use the scale first: each centimetre on the plan stands for 400 cm, so ' + mx('8 × 400 = 3200') + ' cm.',
    'Then change the units. 100 cm make 1 m, so ' + mx('3200 ÷ 100 = 32') + ' m.'
  ]),
  build: typed({
    draw: stage => makePic(stage, mapPic(PARK, null, 'Scale ' + mx('1 : 400'))),
    label: 'Real length =', post: 'm', ans: 32,
    fb: v => v === 3200 ? '3200 is the real length in centimetres. The box asks for metres.'
      : v === 408 ? '408 is ' + mx('400 + 8') + '. A scale does not add. Each of the 8 centimetres on the plan stands for 400 cm.'
      : v === 8 ? '8 m would be right at a scale of 1 : 100. On this plan each centimetre stands for 400 cm.'
      : v === 320 || near(v, 3.2) ? 'The real length is 3200 cm. Check the change of units: how many centimetres make 1 m?'
      : v === 50 || near(v, 0.02) ? 'That divides. The real car park is bigger than its plan: each centimetre stands for 400 cm.' : '',
    hint: 'Multiply by the scale first: each centimetre on the plan stands for 400 cm. Then change centimetres to metres.',
    win: mx('8 × 400 = 3200') + ' cm, which is 32 m.'
  })
},

/* 3: the better buy */ {
  from: CP,
  prompt: 'The same pasta sauce comes in a 500 g jar for $3.20 and a 750 g jar for $4.50. Which jar is the better buy?',
  why: () => whyBox(JARS(', which is 64c per 100 g', ', which is 60c per 100 g'), 19, [
    'Compare the price for the same amount. For 100 g: ' + mx('3.20 ÷ 5 = 0.64') + ' and ' + mx('4.50 ÷ 7.5 = 0.60') + ' dollars.',
    'Or buy 1500 g each way: three small jars cost ' + mx('3 × 3.20 = 9.60') + ' and two big jars cost ' + mx('2 × 4.50 = 9') + ' dollars.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, JARS()),
    items: ['The 500 g jar', 'The 750 g jar', 'They are the same'], right: 1, cls: 'rs-three-c',
    fb: ['The 500 g jar has the lower price, but it also holds less sauce. Compare the price for the same amount, such as 100 g, or 1500 g of each.', '',
      'Work out the price of the same amount of each, such as 100 g, or 1500 g of each. Are the two prices equal?'],
    win: 'The 750 g jar: 60c per 100 g, against 64c per 100 g for the 500 g jar. The lower price tag is not the better buy here.'
  })
},

/* 4: dollars to another currency */ {
  from: CV,
  prompt: 'At a made-up exchange rate, A$1 = 25 Thai baht. Leo changes A$36 into baht. How many baht does he get?',
  why: () => whyBox(BAHT('900 baht'), 19, [
    'Each Australian dollar buys 25 baht, so A$36 buys ' + mx('36 × 25 = 900') + ' baht.',
    'A baht is worth less than a dollar, so the number of baht is bigger than the number of dollars.'
  ]),
  build: typed({
    draw: stage => makePic(stage, BAHT('? baht')),
    label: 'Leo gets', post: 'baht', ans: 900,
    fb: v => v === 1.44 ? '1.44 is ' + mx('36 ÷ 25') + '. A baht is worth less than a dollar, so Leo gets more baht than he had dollars.'
      : v === 61 ? '61 is ' + mx('36 + 25') + '. An exchange rate does not add: every one of the 36 dollars buys 25 baht.'
      : v === 36 ? '36 is the number of dollars. Each of those dollars buys 25 baht.'
      : v === 25 ? '25 baht is what A$1 buys. Leo changes A$36.' : '',
    hint: 'Each Australian dollar buys 25 baht. Leo has 36 of them.',
    win: mx('36 × 25 = 900') + ', so Leo gets 900 baht.',
    done: pic => pic.update(BAHT('900 baht'))
  })
},

/* 5: a speed */ {
  from: RT,
  prompt: 'A car travels 234 km in 3 hours at a steady speed. What is its speed?',
  why: () => whyBox(dblPic(DRIVE('78')), 19, [
    'Speed is a unit rate: the distance for 1 hour. ' + mx('234 ÷ 3 = 78') + ', so the speed is 78 km/h.',
    'Check: ' + mx('3 × 78 = 234') + '. Kilometres per hour means kilometres divided by hours.'
  ]),
  build: typed({
    draw: stage => makePic(stage, dblPic(DRIVE('?'))),
    label: 'Speed =', post: 'km/h', ans: 78,
    fb: v => v === 702 ? '702 is ' + mx('234 × 3') + '. In 1 hour the car goes less far than in 3 hours.'
      : v === 231 || v === 237 ? 'Adding or subtracting mixes hours with kilometres. Share the 234 km equally between the 3 hours.'
      : v === 117 ? '117 km is half of 234 km. There are 3 hours, so share the distance into 3 equal parts, not 2.'
      : v === 234 ? '234 km is the distance for all 3 hours. How far does the car go in 1 hour?'
      : near(v, 0.01) ? 'That is ' + mx('3 ÷ 234') + ', the time in hours for 1 km. Kilometres per hour means kilometres divided by hours.' : '',
    hint: 'Kilometres per hour is the distance travelled in 1 hour. Share the 234 km equally between the 3 hours.',
    win: mx('234 ÷ 3 = 78') + ', so the speed is 78 km/h.',
    done: pic => pic.update(dblPic(DRIVE('78')))
  })
},

/* 6: another currency back to dollars */ {
  from: CV,
  prompt: 'At a made-up exchange rate, A$1 = 0.80 Singapore dollars (S$0.80). Headphones in Singapore cost S$60. What is that in Australian dollars?',
  why: () => whyBox(SING('A$75'), 19, [
    'Each Australian dollar buys S$0.80, so count the lots of 0.80 in 60: ' + mx('60 ÷ 0.80 = 75') + ' Australian dollars.',
    'Check: ' + mx('75 × 0.80 = 60') + '. Multiplying 60 by 0.80 gives 48, which is what A$60 would be in Singapore dollars.'
  ]),
  build: typed({
    draw: stage => makePic(stage, SING('?')),
    label: 'Price =', pre: 'A$', ans: 75, nan: MONEY,
    fb: v => v === 48 ? '48 is ' + mx('60 × 0.80') + '. Multiplying by 0.80 changes Australian dollars into Singapore dollars. This price is already in Singapore dollars, so go back the other way.'
      : v === 60 ? '60 is the price in Singapore dollars. A$1 buys only S$0.80, so the two numbers cannot be the same.'
      : near(v, 60.8) || near(v, 59.2) ? 'An exchange rate does not add or subtract. How many lots of S$0.80 are there in S$60?'
      : v === 12 ? '12 is the gap between 60 and 48. How many lots of S$0.80 are there in S$60?'
      : v === 750 || v === 7.5 ? 'Check the place value: how many lots of 0.80 are there in 60?' : '',
    hint: 'Each Australian dollar buys S$0.80. How many lots of S$0.80 are there in S$60?',
    win: mx('60 ÷ 0.80 = 75') + ', so the headphones cost A$75.',
    done: pic => pic.update(SING('A$75'))
  })
},

/* 7: where two plans cost the same */ {
  from: CP,
  prompt: 'Phone Plan A costs $18 a month plus $2 for each gigabyte (GB) of data. Plan B costs $40 a month with all data included. For how many gigabytes do the two plans cost the same?',
  why: () => whyBox(PLANS(), 19, [
    'Plan A reaches $40 when its data costs ' + mx('40 − 18 = 22') + ' dollars. At $2 per GB that is ' + mx('22 ÷ 2 = 11') + ' GB.',
    'Check: ' + mx('18 + 2 × 11 = 40') + '. Below 11 GB Plan A is cheaper, and above 11 GB Plan B is cheaper.'
  ]),
  build: typed({
    draw: stage => makePic(stage, PLANS()),
    label: 'The plans cost the same at', post: 'GB', ans: 11,
    fb: v => v === 20 ? '20 is ' + mx('40 ÷ 2') + ', which leaves out Plan A’s fee. With the $18 fee, 20 GB on Plan A costs $58.'
      : v === 22 ? '22 is the number of dollars left after Plan A’s fee. Each gigabyte costs $2, so how many gigabytes does that buy?'
      : v === 29 ? 'That adds the fee to $40. Plan A’s fee is part of its $40, so take it away before sharing out the rest.'
      : v === 40 ? '$40 is what both plans cost at that point. The question asks how many gigabytes that is on Plan A.'
      : v === 9 ? 'Check with Plan A: the fee plus $2 for each gigabyte. Does that come to $40?' : '',
    hint: 'Plan A starts at its $18 fee and goes up $2 for each gigabyte. How many gigabytes take it up to $40?',
    win: mx('40 − 18 = 22') + ' and ' + mx('22 ÷ 2 = 11') + ', so the plans cost the same at 11 GB.'
  })
},

/* 8: what a scale means */ {
  from: SC,
  prompt: 'A drawing of a bike has a scale of 1 : 20. What does that mean?',
  why: () => whyBox(dblPic(TWENTY), 19, [
    'Both numbers in a scale are in the same unit: 1 cm on the drawing stands for 20 cm in real life, 2 cm for 40 cm, and so on.',
    'A scale multiplies every length. Adding 20 cm to each length would change the shape of the bike.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: ['Every real length is 20 cm more than its length on the drawing', '1 cm on the drawing stands for 20 m in real life', '1 cm on the drawing stands for 20 cm in real life'], right: 2,
    fb: ['A scale does not add. Think of a 1 cm line and a 3 cm line on the drawing: is the real length of each one just 20 cm more?',
      'Both numbers in a scale are in the same unit. If the 1 is a centimetre, what unit does the 20 have?', ''],
    win: '1 : 20 means 1 cm on the drawing stands for 20 cm in real life. Every real length is 20 times its length on the drawing.'
  })
},

/* 9: fuel use */ {
  from: RT,
  prompt: 'A car uses 27 L of petrol to travel 360 km. What is its fuel use in litres per 100 km?',
  why: () => whyBox(dblPic(FUEL('7.5')), 19, [
    '360 km is 3.6 lots of 100 km, so share the petrol between them: ' + mx('27 ÷ 3.6 = 7.5') + ' L per 100 km.',
    'Or find the amount for 1 km first, ' + mx('27 ÷ 360 = 0.075') + ' L, then multiply by 100.'
  ]),
  build: typed({
    draw: stage => makePic(stage, dblPic(FUEL('?'))),
    label: 'Fuel use =', post: 'L per 100 km', ans: 7.5, strip: /\s*(l|litres)?\s*(\/|per)?\s*(100\s*k?m?)?$/i,
    fb: v => near(v, 0.075) || near(v, 0.08) ? 'That is the petrol for 1 km. The question asks for the petrol for 100 km.'
      : near(v, 13.33) || near(v, 13.3) ? 'That is ' + mx('360 ÷ 27') + ', the kilometres travelled on 1 L. The question asks for litres, so the litres are the amount to share out.'
      : v === 9 ? 'That divides 27 by 3. How many lots of 100 km are there in 360 km? It is more than 3.'
      : v === 6.75 ? 'That divides 27 by 4. How many lots of 100 km are there in 360 km? It is fewer than 4.'
      : v === 3.6 ? '3.6 is the number of lots of 100 km in 360 km. Share the 27 L between them.'
      : v === 27 ? '27 L is the petrol for all 360 km. The car uses less than that for 100 km.'
      : v === 9720 ? 'That is ' + mx('27 × 360') + '. The car uses less petrol for 100 km than for 360 km.' : '',
    hint: 'How many lots of 100 km are there in 360 km? Share the 27 L equally between them.',
    win: mx('27 ÷ 3.6 = 7.5') + ', so the car uses 7.5 L per 100 km.',
    done: pic => pic.update(dblPic(FUEL('7.5')))
  })
},

/* 10: finding a scale */ {
  from: SC,
  prompt: 'A real fence is 12 m long. On a plan it is drawn 4 cm long. What is the scale of the plan, as 1 : n?',
  why: () => whyBox(FENCE('300 cm'), 17, [
    'A scale compares the two lengths in the same unit: 4 cm on the plan to 1200 cm in real life, which is ' + mx('4 : 1200') + '.',
    'Divide both numbers by 4 to make the plan’s number 1: ' + mx('4 : 1200 = 1 : 300') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, FENCE('? cm')),
    label: 'Scale =', pre: '1 :', ans: 300, strip: /^1\s*:\s*/, nan: 'Type one number, using digits only: the n in 1 : n.',
    fb: v => v === 3 ? '3 is ' + mx('12 ÷ 4') + ', so 1 cm on the plan stands for 3 m. In a scale both numbers are in the same unit, and the 1 is a centimetre.'
      : v === 48 || v === 4800 ? 'Multiplying the two lengths does not compare them. How many centimetres of real fence does each 1 cm of the plan stand for?'
      : v === 1200 ? '1200 cm is the length of the real fence. That is what 4 cm on the plan stands for. What does 1 cm stand for?'
      : v === 30 || v === 3000 ? 'Check the fence in centimetres: 100 cm make 1 m, so how many centimetres is 12 m?'
      : near(v, 0.33) ? 'That divides the plan by the fence, with the units mixed. Write both lengths in centimetres, then ask what 1 cm on the plan stands for.' : '',
    hint: 'Write both lengths in centimetres. Then ask what 1 cm on the plan stands for.',
    win: mx('4 : 1200 = 1 : 300') + ', so the scale is 1 : 300. Each centimetre on the plan stands for 300 cm, which is 3 m.',
    done: pic => pic.update(FENCE('300 cm'))
  })
}
];

const SECTIONS = [[0, 'Level Check']];
