// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['mean', 'difference'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NEG = '−', NB = '\u00a0';
const commas = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
// A number in a line of text, with a true minus sign, kept on one line with whatever follows it (a unit, a full stop).
const dn = v => (v < 0 ? NEG : '') + Math.abs(v);
const t = (v, after) => '<span class="nc-nw">' + dn(v) + (after || '') + '</span>';
const deg = (v, after) => t(v, NB + '°C' + (after || ''));
const met = (v, after) => t(v, NB + 'm' + (after || ''));
// Money: whole dollars as $1,100, anything else with two decimal places, the sign in front of the dollar sign.
const cash = v => (v < 0 ? NEG : '') + '$' + (Number.isInteger(v) ? commas(Math.abs(v)) : Math.abs(v).toFixed(2));
const bal = (v, after) => '<span class="nc-nw">' + cash(v) + (after || '') + '</span>';
// A calculation in a line of text, kept on one line. Each piece is a number (−6.5), a number already written out
// ('−$700') or one of + − × ÷ =. A negative number after an operation sign is put in brackets.
const OPS = ['+', NEG, '×', '÷', '='];
const E = (...tk) => '<span class="m">' + tk.map((x, i) => {
  if (OPS.includes(x)) return NB + x + NB;
  const neg = typeof x === 'string' ? x[0] === NEG : x < 0;
  const s = typeof x === 'string' ? x : dn(x);
  return i && neg && tk[i - 1] !== '=' ? '(' + s + ')' : s;
}).join('') + '</span>';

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

// A typed number that may be negative (a hyphen or a true minus sign). It is read as a number, so −2.5, −2.50 and
// −1,000 with or without its comma are all read the same way. A + in front of a positive number is allowed.
// o: { pre, post: a symbol shown before or after the box (a typed copy of it is ignored), max: the most characters }
function makeDecimal(host, label, ctx, o) {
  o = o || {};
  const row = h('<div class="answer nc-dec"><label for="ans">' + label + '</label><span class="nc-dbox">' + (o.pre ? '<span class="m">' + o.pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="' + (o.max || 10) + '">' + (o.post ? '<span class="m">' + o.post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const value = () => {
    let v = inp.value.replace(/\s+/g, ''), neg = false;
    const strip = () => { if (!neg && /^[-−–]/.test(v)) { neg = true; v = v.slice(1); } else if (!neg && v[0] === '+') v = v.slice(1); };
    strip();
    if (o.pre && v.startsWith(o.pre)) { v = v.slice(o.pre.length); strip(); }
    if (o.post && v.toLowerCase().endsWith(o.post.toLowerCase())) v = v.slice(0, -o.post.length);
    if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(v)) v = v.replace(/,/g, '');
    if (!/^(\d+(\.\d+)?|\.\d+)$/.test(v)) return NaN;
    return (neg ? -1 : 1) * parseFloat(v);
  };
  return {
    value,
    mark: c => inp.classList.add(c),
    set: s => { inp.value = s; },
    lock: () => { inp.disabled = true; }
  };
}
const DEC = 'Type a number using digits, like 2.5. Put a − (or a hyphen) in front of a negative number.';
const near = (v, x) => Math.abs(v - x) < 1e-9;
// The controller for a card with one typed number. fb(is, v) gives the feedback for a wrong number, where is(x) is true
// when the typed number is x; show is what Show me types; won() runs when the answer is right.
const decCtl = (ans, want, show, fb, win, won, more) => Object.assign({
  check() { const v = ans.value(); if (near(v, want)) return true; ans.mark('bad'); return isNaN(v) ? DEC : fb(x => near(v, x), v); },
  win,
  won() { ans.mark('good'); ans.lock(); if (won) won(); },
  solve() { ans.set(show); }
}, more);

// Dollars and cents, kept as cents so that the marking is exact. 11.2, 11.20 and $11.20 are all accepted.
function makeMoney(host, label, ctx) {
  const row = h('<div class="answer nc-dec"><label for="ans">' + label + '</label><span class="nc-dbox"><span class="m">$</span>' +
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

// A vertical number line: a thermometer scale, a depth scale or a price scale. Up is warmer, higher or dearer.
// It is the number line of adding-negative-fractions stood on its end. Numbers are written to the left of the line
// and each change is an arrow to the right of it, with the number it adds written beside the arrow.
// o: { lo, hi: the numbers at the bottom and the top, step: the gap between marks, lab: the gap between numbered marks,
//      unit: written above the numbers ('°C', 'm'), as: 'money' to write the numbers as dollars,
//      zero: a name for the zero mark ('surface', 'sea level'), drawn as a dashed line across the picture,
//      pts: [numbers] yellow points for known values, mark: [numbers] other values to write beside the line,
//      jumps: [{ from, to, lab, col, me }]: arrows (col 1 or 2 moves an arrow further right; me: true makes it blue,
//             for the number the student has just found; lab: '' for no number) }
const VW = 300, VX = 108, VY0 = 30, VY1 = 202;
function scaleSvg(o) {
  const N = Math.round((o.hi - o.lo) / o.step), Y = v => VY0 + (o.hi - v) / (o.hi - o.lo) * (VY1 - VY0);
  const txt = v => o.as === 'money' ? cash(+v.toFixed(2)) : dn(+v.toFixed(2));
  const say = v => (v < 0 ? 'negative ' : '') + txt(Math.abs(v));
  const jumps = o.jumps || [], pts = o.pts || [];
  const forced = [...new Set(pts.concat(o.mark || []).map(v => +v.toFixed(2)))];
  let s = '';
  if (o.zero) s += '<line class="nc-zl" x1="' + (VX + 9) + '" y1="' + Y(0).toFixed(1) + '" x2="' + (VW - 4) + '" y2="' + Y(0).toFixed(1) + '"/>' +
    '<text class="nc-zt" x="' + (VW - 4) + '" y="' + (Y(0) - 5).toFixed(1) + '" text-anchor="end">' + o.zero + '</text>';
  s += '<line class="nc-ax" x1="' + VX + '" y1="' + (VY0 - 16) + '" x2="' + VX + '" y2="' + (VY1 + 16) + '"/>' +
    '<path class="nc-ar" d="M' + (VX - 6) + ' ' + (VY0 - 9) + 'L' + VX + ' ' + (VY0 - 16) + 'L' + (VX + 6) + ' ' + (VY0 - 9) + '"/>' +
    '<path class="nc-ar" d="M' + (VX - 6) + ' ' + (VY1 + 9) + 'L' + VX + ' ' + (VY1 + 16) + 'L' + (VX + 6) + ' ' + (VY1 + 9) + '"/>';
  if (o.unit) s += '<text class="nc-un" x="' + (VX - 16) + '" y="' + (VY0 - 14) + '" text-anchor="end">' + o.unit + '</text>';
  const regular = [];
  for (let i = 0; i <= N; i++) {
    const v = +(o.lo + i * o.step).toFixed(4), q = v / o.lab, big = Math.abs(q - Math.round(q)) < 1e-6, tk = big ? 9 : 5, y = Y(v).toFixed(1);
    if (big) regular.push(v);
    s += '<line class="nc-tk' + (big ? '' : ' s') + '" x1="' + (VX - tk) + '" y1="' + y + '" x2="' + (VX + tk) + '" y2="' + y + '"/>';
  }
  // A number the picture needs takes the place of a regular number that would touch it. Zero always keeps its number.
  const shown = forced.slice();
  regular.forEach(r => { if (!forced.includes(r) && (r === 0 || !forced.some(f => Math.abs(Y(f) - Y(r)) < 18))) shown.push(r); });
  shown.forEach(v => { s += '<text class="nc-lb' + (forced.includes(v) ? ' k' : '') + '" x="' + (VX - 16) + '" y="' + (Y(v) + 5.5).toFixed(1) + '" text-anchor="end">' + txt(v) + '</text>'; });
  let labs = '';
  jumps.forEach(j => {
    const x = VX + 34 + (j.col || 0) * 46, y1 = Y(j.from), y2 = Y(j.to), d = y2 > y1 ? 1 : -1, c = j.me ? ' me' : '';
    s += '<line class="nc-arc' + c + '" x1="' + x + '" y1="' + (y1 + d * 2).toFixed(1) + '" x2="' + x + '" y2="' + (y2 - d * 8).toFixed(1) + '"/>' +
      '<path class="nc-hd' + c + '" d="M' + x + ' ' + y2.toFixed(1) + 'L' + (x - 5.5) + ' ' + (y2 - d * 10).toFixed(1) + 'L' + (x + 5.5) + ' ' + (y2 - d * 10).toFixed(1) + 'Z"/>';
    if (j.lab === '') return;
    labs += '<text class="nc-jl" x="' + (x + 9) + '" y="' + ((y1 + y2) / 2 + 5.5).toFixed(1) + '">' + (j.lab != null ? j.lab : txt(j.to - j.from)) + '</text>';
  });
  s += labs;                                        // after every arrow, so that no arrow is drawn over a number
  pts.forEach(v => { s += '<circle class="nc-fx" cx="' + VX + '" cy="' + Y(v).toFixed(1) + '" r="6.5"/>'; });
  const told = pts.map(v => 'a point at ' + say(v)).concat(jumps.map(j => 'an arrow from ' + say(j.from) + ' to ' + say(j.to)));
  return '<svg class="nc-svg" viewBox="0 0 ' + VW + ' ' + (VY1 + 20) + '" role="img" aria-label="Vertical number line from ' + say(o.lo) + ' at the bottom to ' + say(o.hi) + ' at the top' +
    (told.length ? ', with ' + andList(told) : '') + '">' + s + '</svg>';
}
// A still picture, for Why? panels and bridges.
const scalePic = o => '<div class="nc-box">' + scaleSvg(o) + '</div>';
// The scale on a card. update() redraws it with more on it once the card is answered.
function makeScale(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="nc-box"></div>');
  const draw = () => { box.innerHTML = scaleSvg(o); };
  draw();
  host.append(box);
  return { update(more) { Object.assign(o, more); draw(); } };
}
// n equal changes of d, one after another from a start: only the first arrow carries its number.
const chain = (from, d, n, more) => Array.from({ length: n }, (_, i) => Object.assign({ from: from + i * d, to: from + (i + 1) * d, lab: i ? '' : undefined }, more));

// A table of readings, one reading to a row (makeTable in tables-to-rules has typed cells; nothing is typed here).
// rows: [[label, number]], foot: [[label, number or '?']]: totals under the readings; a '?' is the number still to find.
const tblHTML = (heads, rows, foot) => '<table class="nc-tb"><thead><tr><th scope="col">' + heads[0] + '</th><th scope="col">' + heads[1] + '</th></tr></thead><tbody>' +
  rows.map(r => '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td></tr>').join('') +
  (foot || []).map((r, i) => '<tr class="nc-ft' + (i ? '' : ' first') + '"><th scope="row">' + r[0] + '</th><td' + (r[1] === '?' ? ' class="nc-q"' : '') + '>' + r[1] + '</td></tr>').join('') + '</tbody></table>';
const tblPic = (heads, rows, foot) => '<div class="nc-box">' + tblHTML(heads, rows, foot) + '</div>';
function makeTbl(host, heads, rows, foot) {
  const box = h('<div class="nc-box"></div>');
  const draw = f => { box.innerHTML = tblHTML(heads, rows, f); };
  draw(foot);
  host.append(box);
  return { update: draw };
}

// A controller for one right choice out of a few. fb[i]: the feedback for wrong choice i.
function pickCtl(ch, want, fb, win, more) {
  return Object.assign({
    check() { const s = ch.sel()[0]; if (s === want) return true; ch.mark(s, 'bad'); return fb[s]; },
    win,
    won() { ch.mark(want, 'good'); ch.lock(); },
    solve() { ch.set([want]); }
  }, more);
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="nc-wy"><div class="nc-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="nc-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
// The scales used on more than one screen.
const LOWS = { lo: -6, hi: 3, step: 1, lab: 1, unit: '°C' };                        // card 1 and card 12: three overnight lows
const DAWN = { lo: -8, hi: 4, step: 1, lab: 2, unit: '°C' };                        // card 2 and the first bridge
const HOURS = { lo: -4, hi: 4, step: 0.5, lab: 1, unit: '°C' };                     // card 3
const SUB = { lo: -150, hi: 0, step: 10, lab: 50, unit: 'm', zero: 'surface' };     // card 5
const DIVER = { lo: -20, hi: 0, step: 1, lab: 5, unit: 'm', zero: 'surface' };      // card 6
const DRONE = { lo: -20, hi: 40, step: 5, lab: 10, unit: 'm', zero: 'sea level' };  // card 7
const DIVES = { lo: -24, hi: 0, step: 2, lab: 4, unit: 'm', zero: 'surface' };      // card 8
const NIGHT = { lo: -10, hi: 6, step: 1, lab: 2, unit: '°C' };                      // card 11
const SHARE = { lo: 11, hi: 13, step: 0.1, lab: 1, as: 'money' };                   // card 16
const LAST = { lo: -4, hi: 6, step: 1, lab: 2, unit: '°C' };                        // card 17
const on = (L, more) => Object.assign({}, L, more);
// The two tables of readings.
const GL_HEAD = ['Year', 'Change (m)'], GL_ROWS = [[1, dn(-12)], [2, dn(-8)], [3, '+3'], [4, dn(-15)], [5, dn(-8)]];
const ST_HEAD = ['Month', 'Result'], ST_ROWS = [[1, cash(-2400)], [2, cash(1100)], [3, cash(-700)], [4, cash(3000)]];
const SIGN = 'The size is right, but check the sign. ';

const cards = [

/* 1 */ {
  prompt: 'An alpine weather station records three overnight lows: ' + deg(-4, ',') + ' ' + deg(-1) + ' and ' + deg(2, '.') + ' What is the total of the three readings?',
  sub: 'Weather reports often give an average temperature, and an average starts with a total. Two of these readings are below zero.',
  why: () => whyBox(scalePic(on(LOWS, { jumps: [{ from: 0, to: -4 }, { from: -4, to: -5, col: 1 }, { from: -5, to: -3, col: 2 }], mark: [-3] })), 17, [
    'Start at zero. Adding ' + t(-4) + ' goes down 4 and adding ' + t(-1) + ' goes down 1 more, to ' + t(-5, '.'),
    'Adding 2 goes up 2, so the total is ' + E(-5, '+', 2, '=', -3) + '.'
  ]),
  then: {
    prompt: 'The total of the three readings is ' + t(-3, '.') + ' What is the mean low?',
    why: () => whyBox(scalePic(on(LOWS, { jumps: chain(0, -1, 3), mark: [-3] })), 17, [
      'A mean shares the total equally between the readings: ' + E(-3, '÷', 3, '=', -1) + '.',
      'Three readings of ' + deg(-1) + ' would give the same total, ' + t(-3, '.')
    ]),
    build(stage, ctl, ctx) {
      const ans = makeDecimal(ctl, 'Mean low:', ctx, { post: '°C' });
      return decCtl(ans, -1, dn(-1), (is, v) => {
        if (is(1)) return SIGN + 'The total is negative. Sharing it into 3 equal parts does not move it to the other side of zero.';
        if (Math.abs(v - 7 / 3) < 0.05) return 'That is ' + E(7, '÷', 3) + ', which uses ' + E(4, '+', 1, '+', 2, '=', 7) + '. Two of the readings are below zero, so the total is ' + t(-3, ',') + ' not 7.';
        if (is(-3)) return 'That is the total. A mean shares the total equally between the readings.';
        if (is(3)) return 'That is the size of the total. A mean shares the total equally between the readings, and it keeps the sign of the total.';
        if (is(-1.5)) return 'That divides the total by 2. Count the readings.';
        return 'The mean is the total divided by the number of readings. How many readings are there?';
      }, () => E(-3, '÷', 3, '=', -1) + ', so the mean low is ' + deg(-1, '.') + ' A mean can be negative.');
    }
  },
  build(stage, ctl, ctx) {
    const sc = makeScale(stage, on(LOWS, { pts: [-4, -1, 2] }));
    const ans = makeDecimal(ctl, E(-4, '+', -1, '+', 2, '='), ctx);
    return decCtl(ans, -3, dn(-3), is => {
      if (is(7)) return 'That is ' + E(4, '+', 1, '+', 2) + ', the sizes of the readings. Two of the readings are below zero. Keep their negative signs when you add.';
      if (is(3)) return SIGN + 'The two readings below zero go down 5 altogether. Does adding 2 bring the total back above zero?';
      if (is(-7)) return 'That makes all three readings negative. The 2 is above zero, so adding it moves the total up.';
      if (is(-5)) return 'That is ' + E(-4, '+', -1) + ', the two readings below zero. One reading is still to be added.';
      if (is(5)) return 'That is ' + E(4, '+', 1) + '. Both of those readings are below zero, and the third reading, 2, still has to be added.';
      return 'Start at zero. Go down 4, then down 1 more, then up 2. Where does that end?';
    }, () => E(-4, '+', -1, '+', 2, '=', -3) + '. The two readings below zero make ' + t(-5, ',') + ' and adding 2 brings the total up to ' + t(-3, '.'),
    () => sc.update({ pts: [], jumps: [{ from: 0, to: -4 }, { from: -4, to: -5, col: 1 }, { from: -5, to: -3, col: 2 }], mark: [-3] }), {
      recap: () => 'The lows are ' + deg(-4, ',') + ' ' + deg(-1) + ' and ' + deg(2, '.')
    });
  }
},

/* 2 */ {
  prompt: 'At dawn the temperature is ' + deg(-6.5, '.') + ' By midday it is ' + deg(2, '.') + ' What is the change in temperature?',
  sub: 'A rise is a positive change. A fall is a negative change.',
  why: () => whyBox(scalePic(on(DAWN, { pts: [-6.5, 2], jumps: [{ from: -6.5, to: 0 }, { from: 0, to: 2 }, { from: -6.5, to: 2, col: 1, me: true }] })), 17, [
    'From ' + t(-6.5) + ' it is 6.5 up to zero, then 2 more: ' + E(6.5, '+', 2, '=', 8.5) + '.',
    'As a subtraction, the change is the end take away the start: ' + E(2, NEG, -6.5, '=', 8.5) + '.'
  ]),
  build(stage, ctl, ctx) {
    const sc = makeScale(stage, on(DAWN, { pts: [-6.5, 2] }));
    const ans = makeDecimal(ctl, 'Change:', ctx, { post: '°C' });
    return decCtl(ans, 8.5, '8.5', is => {
      if (is(4.5)) return 'That is ' + E(6.5, NEG, 2) + ', the difference between the sizes. The start is below zero. How far is it from ' + t(-6.5) + ' up to zero, and then from zero up to 2?';
      if (is(-8.5)) return SIGN + 'The temperature went up, and a rise is a positive change.';
      if (is(-4.5)) return 'That is ' + E(-6.5, '+', 2) + ', which adds the two temperatures. The change is how far the temperature moved between them.';
      if (is(2)) return 'That is the temperature at midday. The change is how far the temperature moved to get there.';
      if (is(-6.5) || is(6.5)) return 'That uses only the dawn temperature. From there the temperature climbs to zero and then keeps going to 2.';
      return 'Go up from ' + t(-6.5) + ' to zero, then from zero up to 2. How far is that altogether?';
    }, () => E(2, NEG, -6.5, '=', 8.5) + '. The temperature rises ' + deg(6.5) + ' to reach zero and ' + deg(2) + ' more, so the change is ' + deg(8.5, '.'),
    () => sc.update({ jumps: [{ from: -6.5, to: 2, me: true }] }));
  }
},

/* 3 */ {
  prompt: 'At 6 pm it is ' + deg(3.5, '.') + ' The temperature then falls ' + deg(1.5) + ' each hour for 4 hours. What is the temperature at 10 pm?',
  why: () => whyBox(scalePic(on(HOURS, { pts: [3.5], jumps: chain(3.5, -1.5, 4), mark: [-2.5] })), 17, [
    'Four falls of ' + deg(1.5) + ' make a change of ' + E(4, '×', -1.5, '=', -6) + '.',
    'From 3.5, the first 3.5 of the fall reaches zero. That leaves ' + E(6, NEG, 3.5, '=', 2.5) + ' below zero, so it is ' + deg(-2.5, '.')
  ]),
  build(stage, ctl, ctx) {
    const sc = makeScale(stage, on(HOURS, { pts: [3.5] }));
    const ans = makeDecimal(ctl, 'Temperature at 10 pm:', ctx, { post: '°C' });
    return decCtl(ans, -2.5, dn(-2.5), is => {
      if (is(2)) return 'That is the temperature after one hour. It falls ' + deg(1.5) + ' each hour, for 4 hours.';
      if (is(9.5)) return 'That adds 6 to 3.5. The temperature falls, so the ' + deg(6) + ' is a move down.';
      if (is(2.5)) return SIGN + 'The total fall is ' + deg(6, ',') + ' which is more than the 3.5 down to zero. Which side of zero does it end on?';
      if (is(-6) || is(6)) return 'That is the total fall over the 4 hours. The fall starts at ' + deg(3.5, ',') + ' not at zero.';
      if (is(-9.5)) return 'That adds the sizes, 3.5 and 6, and makes the answer negative. The start is above zero, so only part of the fall goes below zero.';
      return 'Work out the total fall over the 4 hours first. Then go down that far from 3.5.';
    }, () => E(4, '×', -1.5, '=', -6) + ', and ' + E(3.5, '+', -6, '=', -2.5) + '. The first ' + deg(3.5) + ' of the fall reaches zero and the other ' + deg(2.5) + ' goes below it.',
    () => sc.update({ jumps: chain(3.5, -1.5, 4), mark: [-2.5] }));
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Change</b> = end − start. A negative change is a decrease.',
  sub: 'From ' + deg(-6.5) + ' to ' + deg(2) + ' the change is ' + E(2, NEG, -6.5, '=', 8.5) + ', a rise. From ' + deg(3.5) + ' to ' + deg(-2.5) + ' it is ' + E(-2.5, NEG, 3.5, '=', -6) + ', a fall.',
  show(stage) { stage.append(h(scalePic(on(DAWN, { pts: [-6.5, 2, 3.5, -2.5], jumps: [{ from: -6.5, to: 2 }, { from: 3.5, to: -2.5, col: 1 }] })))); }
},

/* 5 */ {
  prompt: 'A submarine has a depth reading of ' + met(-120, ':') + ' it is 120 m below the surface. It rises 45 m. What is its new depth reading?',
  why: () => whyBox(scalePic(on(SUB, { pts: [-120], jumps: [{ from: -120, to: -75 }], mark: [-75] })), 17, [
    'Rising is a move up the scale, towards the surface: ' + E(-120, '+', 45) + '.',
    'It is 120 m up to the surface and the rise is only 45 m, so the submarine stops ' + E(120, NEG, 45, '=', 75) + ' metres short, at ' + met(-75, '.')
  ]),
  build(stage, ctl, ctx) {
    const sc = makeScale(stage, on(SUB, { pts: [-120] }));
    const ans = makeDecimal(ctl, 'New depth reading:', ctx, { post: 'm' });
    return decCtl(ans, -75, dn(-75), is => {
      if (is(-165)) return 'That goes 45 m further down. The submarine rises, and rising moves it up, towards the surface.';
      if (is(75)) return SIGN + 'A rise of 45 m is not enough to reach the surface from 120 m down.';
      if (is(165)) return 'That is ' + E(120, '+', 45) + '. The submarine starts below the surface, at ' + met(-120, '.');
      if (is(45) || is(-45)) return 'That uses only the rise. The rise starts at ' + met(-120, ',') + ' not at the surface.';
      return 'Start at ' + t(-120) + ' on the scale and go up 45. Does the rise reach the surface?';
    }, () => E(-120, '+', 45, '=', -75) + '. The submarine is still below the surface, 75 m down.',
    () => sc.update({ jumps: [{ from: -120, to: -75 }], mark: [-75] }));
  }
},

/* 6 */ {
  prompt: 'A diver leaves the surface and descends 0.5 m each second for 30 seconds. What is the diver’s position?',
  sub: 'The surface is 0 m. Positions below the surface are negative.',
  why: () => whyBox(scalePic(on(DIVER, { pts: [0], jumps: [{ from: 0, to: -15, lab: '30 × (−0.5)' }], mark: [-15] })), 17, [
    'Each second is a change of ' + met(-0.5, '.') + ' Thirty of them make ' + E(30, '×', -0.5, '=', -15) + '.',
    'Half of 30 is 15, and every move is down, so the position is ' + met(-15, '.')
  ]),
  then: {
    prompt: 'The diver then rises one third of the way back to the surface. What is the diver’s new position?',
    why: () => whyBox(scalePic(on(DIVER, { pts: [0], jumps: [{ from: 0, to: -15, lab: '' }, { from: -15, to: -10, col: 1 }], mark: [-15, -10] })), 17, [
      'The surface is 15 m above the diver. One third of that is ' + E(15, '÷', 3, '=', 5) + ' metres.',
      'A rise is a move up: ' + E(-15, '+', 5, '=', -10) + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeDecimal(ctl, 'New position:', ctx, { post: 'm' });
      return decCtl(ans, -10, dn(-10), is => {
        if (is(-5)) return 'That is one third of ' + t(-15, '.') + ' One third of the way is how far the diver rises, and the rise starts at ' + met(-15, '.');
        if (is(5)) return 'That is how far the diver rises. Where does the rise start?';
        if (is(-20)) return 'That goes 5 m further down. The diver rises, towards the surface.';
        if (is(10)) return SIGN + 'The diver has come only one third of the way back, so is still below the surface.';
        if (is(0)) return 'That is all the way back to the surface. The diver rises only one third of the way.';
        return 'The surface is 15 m above the diver. Find one third of that distance, then go up that far from ' + t(-15, '.');
      }, () => 'One third of 15 m is 5 m, and ' + E(-15, '+', 5, '=', -10) + '. The diver is now 10 m below the surface.',
      () => p1.sc.update({ jumps: [{ from: 0, to: -15, lab: '' }, { from: -15, to: -10, col: 1 }], mark: [-15, -10] }));
    }
  },
  build(stage, ctl, ctx) {
    const sc = makeScale(stage, on(DIVER, { pts: [0] }));
    const ans = makeDecimal(ctl, 'Position:', ctx, { post: 'm' });
    return decCtl(ans, -15, dn(-15), is => {
      if (is(15)) return SIGN + 'The diver is below the surface, and positions below the surface are negative.';
      if (is(-60) || is(60)) return 'That divides 30 by 0.5. The diver goes down 0.5 m in each of the 30 seconds, so multiply.';
      if (is(-30) || is(30)) return 'That would be 1 m each second. Each second is only half a metre.';
      if (is(-1.5) || is(-150) || is(1.5) || is(150)) return 'Check the place value. 0.5 m is half a metre: what do 30 halves make?';
      if (is(-0.5)) return 'That is the position after 1 second. The diver keeps going for 30 seconds.';
      return 'Each second moves the diver 0.5 m down. What do 30 moves of ' + t(-0.5) + ' make?';
    }, () => E(30, '×', -0.5, '=', -15) + '. The diver is 15 m below the surface.',
    () => sc.update({ jumps: [{ from: 0, to: -15, lab: '30 × (−0.5)' }], mark: [-15] }), {
      sc, recap: () => 'After 30 seconds the diver is at ' + met(-15, '.')
    });
  }
},

/* 7 */ {
  prompt: 'A drone hovers at 35.5 m above sea level. A wreck lies at ' + met(-18, '.') + ' How far apart are they?',
  sub: 'Find the difference between the two heights.',
  why: () => whyBox(scalePic(on(DRONE, { pts: [35.5, -18], jumps: [{ from: 35.5, to: 0, lab: '35.5' }, { from: 0, to: -18, lab: '18' }, { from: 35.5, to: -18, col: 1, me: true, lab: '53.5' }] })), 17, [
    'It is 35.5 m from the drone down to sea level, then 18 m more down to the wreck: ' + E(35.5, '+', 18, '=', 53.5) + '.',
    'As a subtraction it is ' + E(35.5, NEG, -18, '=', 53.5) + '. Subtracting ' + t(-18) + ' is adding 18.'
  ]),
  build(stage, ctl, ctx) {
    const sc = makeScale(stage, on(DRONE, { pts: [35.5, -18] }));
    const ans = makeDecimal(ctl, 'Distance apart:', ctx, { post: 'm' });
    return decCtl(ans, 53.5, '53.5', is => {
      if (is(17.5) || is(-17.5)) return 'That uses ' + E(35.5, NEG, 18) + ', which is the gap if the wreck were 18 m above sea level. The wreck is below it. How far is the drone above sea level, and how far is the wreck below it?';
      if (is(-53.5)) return 'The size is right. A distance apart is never negative, whichever one you start from.';
      if (is(35.5) || is(18) || is(-18)) return 'That is how far one of them is from sea level. The drone is above sea level and the wreck is below it, so the gap takes in both distances.';
      return 'Go from the drone down to sea level, then from sea level down to the wreck. How far is that altogether?';
    }, () => E(35.5, NEG, -18, '=', 53.5) + '. It is 35.5 m down to sea level and 18 m more to the wreck.',
    () => sc.update({ jumps: [{ from: 35.5, to: -18, me: true, lab: '53.5' }] }));
  }
},

/* 8 */ {
  prompt: 'Three dives reach ' + met(-12, ',') + ' ' + met(-20) + ' and ' + met(-16, '.') + ' What is the mean of the three depths?',
  why: () => whyBox(scalePic(on(DIVES, { pts: [-12, -20, -16] })), 17, [
    'All three depths are negative, so the total is negative: ' + E(-12, '+', -20, '+', -16, '=', -48) + '.',
    E(-48, '÷', 3, '=', -16) + '. The mean sits between the shallowest dive and the deepest one.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeDecimal(ctl, 'Mean depth:', ctx, { post: 'm' });
    return decCtl(ans, -16, dn(-16), is => {
      if (is(16)) return SIGN + 'All three dives are below the surface. Can their mean be above it?';
      if (is(-48)) return 'That is the total of the three depths. A mean shares the total equally between the dives.';
      if (is(48)) return 'That is ' + E(12, '+', 20, '+', 16) + ', the sizes added. Every depth is negative, so the total is negative too. Then share the total between the dives.';
      if (is(-24) || is(24)) return 'That divides the total by 2. Count the dives.';
      return 'Add the three depths, keeping the signs. Then divide the total by the number of dives.';
    }, () => E(-12, '+', -20, '+', -16, '=', -48) + ', and ' + E(-48, '÷', 3, '=', -16) + '. The mean depth is ' + met(-16, '.'));
  }
},

/* 9 */ {
  prompt: 'Over 5 years the length of a glacier changes by ' + met(-12, ',') + ' ' + met(-8, ',') + ' <span class="nc-nw">+3' + NB + 'm,</span> ' + met(-15) + ' and ' + met(-8, '.') + ' What is the total change?',
  sub: 'A negative change means the glacier got shorter that year.',
  why: () => whyBox(tblPic(GL_HEAD, GL_ROWS, [['Total', dn(-40)]]), 11, [
    'The four negative changes make ' + E(-12, '+', -8, '+', -15, '+', -8, '=', -43) + '.',
    'The one positive change brings that up by 3: ' + E(-43, '+', 3, '=', -40) + '.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeTbl(stage, GL_HEAD, GL_ROWS, [['Total', '?']]);
    const ans = makeDecimal(ctl, 'Total change:', ctx, { post: 'm' });
    return decCtl(ans, -40, dn(-40), is => {
      if (is(-46)) return 'That takes the 3 away as well. In year 3 the change is +3: the glacier grew that year.';
      if (is(46)) return 'That adds all five sizes. Four of the changes are negative and one is positive. Keep the signs when you add.';
      if (is(40)) return SIGN + 'Four of the five changes are decreases, and together they are much bigger than the one increase.';
      if (is(-43)) return 'That is the four negative changes added together. One change is still to be added.';
      if (is(43)) return 'That is the sizes of the four negative changes added together. Keep their signs, and add the +3 as well.';
      return 'Add the four negative changes first. Then add the +3 to that total.';
    }, () => 'The four negative changes make ' + t(-43, ',') + ' and ' + E(-43, '+', 3, '=', -40) + '. Over the 5 years the glacier gets 40 m shorter.',
    () => tb.update([['Total', dn(-40)]]));
  }
},

/* 10 */ {
  prompt: 'The glacier’s total change over the 5 years is ' + met(-40, '.') + ' What is the mean change per year?',
  why: () => whyBox(tblPic(GL_HEAD, GL_ROWS, [['Total', dn(-40)], ['Mean', dn(-8)]]), 11, [
    'A mean change is the total change shared equally between the years: ' + E(-40, '÷', 5, '=', -8) + '.',
    'Five changes of ' + met(-8) + ' would give the same total: ' + E(5, '×', -8, '=', -40) + '.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeTbl(stage, GL_HEAD, GL_ROWS, [['Total', dn(-40)], ['Mean', '?']]);
    const ans = makeDecimal(ctl, 'Mean change per year:', ctx, { post: 'm' });
    return decCtl(ans, -8, dn(-8), is => {
      if (is(8)) return SIGN + 'The total change is negative. Shared equally between the years, each share is negative too.';
      if (is(-10) || is(10)) return 'That divides by 4. The year with the +3 still counts as a year: count the changes in the table.';
      if (is(-40)) return 'That is the total change. A mean change shares the total equally between the years.';
      if (is(-200) || is(200)) return 'That multiplies by 5. A mean shares the total equally between the years, so divide.';
      if (is(-9.2) || is(9.2)) return 'That uses a total of 46, the sizes of all five changes added. The total change is ' + met(-40, '.');
      return 'A mean change is the total change shared equally between the years. How many years are there?';
    }, () => E(-40, '÷', 5, '=', -8) + '. On average the glacier gets 8 m shorter each year.',
    () => tb.update([['Total', dn(-40)], ['Mean', dn(-8)]]));
  }
},

/* 11 */ {
  prompt: 'The temperature goes from ' + deg(4) + ' to ' + deg(-8) + ' over 6 hours. What is the change in temperature?',
  why: () => whyBox(scalePic(on(NIGHT, { pts: [4, -8], jumps: [{ from: 4, to: 0 }, { from: 0, to: -8 }, { from: 4, to: -8, col: 1, me: true }] })), 17, [
    'From 4 it is 4 down to zero, then 8 more down to ' + t(-8, ':') + ' a fall of 12.',
    'Change = end − start: ' + E(-8, NEG, 4, '=', -12) + '. The negative sign says it is a fall.'
  ]),
  then: {
    prompt: 'What is the mean change per hour?',
    why: () => whyBox(scalePic(on(NIGHT, { pts: [4, -8], jumps: chain(4, -2, 6) })), 17, [
      'The change of ' + deg(-12) + ' is shared equally between the 6 hours: ' + E(-12, '÷', 6, '=', -2) + '.',
      'Six falls of ' + deg(2) + ' take the temperature from 4 down to ' + t(-8, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeDecimal(ctl, 'Mean change per hour:', ctx, { post: '°C' });
      return decCtl(ans, -2, dn(-2), (is, v) => {
        if (is(2)) return SIGN + 'The temperature is falling, so each hour’s share of the change is negative too.';
        if (is(-72) || is(72)) return 'That multiplies by 6. A mean change shares the total change equally between the hours, so divide.';
        if (is(-0.5) || is(0.5)) return 'That divides the number of hours by the size of the change. Divide the change by the number of hours, not the other way round.';
        if (Math.abs(Math.abs(v) - 4 / 3) < 0.01) return 'That uses the end temperature, ' + t(-8, ',') + ' with the 6 hours. Share the change in temperature, not the end temperature.';
        if (is(-12)) return 'That is the whole change. Share it equally between the 6 hours.';
        return 'A mean change is the total change shared equally. Share the change of ' + deg(-12) + ' between the hours.';
      }, () => E(-12, '÷', 6, '=', -2) + '. On average the temperature falls ' + deg(2) + ' each hour.',
      () => p1.sc.update({ jumps: [{ from: 4, to: -8, me: true }].concat(chain(4, -2, 6, { col: 1 })) }));
    }
  },
  build(stage, ctl, ctx) {
    const sc = makeScale(stage, on(NIGHT, { pts: [4, -8] }));
    const ans = makeDecimal(ctl, 'Change:', ctx, { post: '°C' });
    return decCtl(ans, -12, dn(-12), is => {
      if (is(-4)) return 'That is ' + E(4, '+', -8) + ', which adds the two temperatures. The change is how far the temperature moved. How far is it from 4 down to zero, and then from zero down to ' + t(-8, '?');
      if (is(12)) return SIGN + 'The temperature fell, and a fall is a negative change.';
      if (is(4)) return 'That is ' + E(8, NEG, 4) + ', the difference between the sizes. The two temperatures are on opposite sides of zero, so the move passes through zero.';
      if (is(-8)) return 'That is the temperature at the end. The change is how far the temperature moved to get there.';
      return 'Change = end − start. Go down from 4 to zero, then from zero down to ' + t(-8, '.') + ' How far is that, and which way?';
    }, () => E(-8, NEG, 4, '=', -12) + '. The temperature falls ' + deg(4) + ' to reach zero and ' + deg(8) + ' more, so the change is ' + deg(-12, '.'),
    () => sc.update({ jumps: [{ from: 4, to: -8, me: true }] }), {
      sc, recap: () => 'From ' + deg(4) + ' to ' + deg(-8) + ' is a change of ' + deg(-12) + ' in 6 hours.'
    });
  }
},

/* 12 */ {
  prompt: 'Leo wants the mean of ' + t(-4, ',') + ' 2 and ' + t(-1, '.') + ' He works out ' + E(4, '+', 2, '+', 1, '=', 7) + ', then divides 7 by 3. Is Leo right?',
  why: () => whyBox(scalePic(on(LOWS, { pts: [-4, 2, -1] })), 17, [
    'Keeping the signs, the total is ' + E(-4, '+', 2, '+', -1, '=', -3) + ', and ' + E(-3, '÷', 3, '=', -1) + '.',
    'Leo’s ' + E(7, '÷', 3) + ' is more than 2, the highest number in the list. A mean is never above every number in its list.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [
      'Yes. Leo is correct.',
      'No. He dropped the signs. The total is ' + t(-3, ',') + ' so the mean is ' + t(-1, '.'),
      'No. The mean is 7.'
    ], ctx);
    return pickCtl(ch, 1, [
      'Leo’s ' + E(7, '÷', 3) + ' is a little more than 2. Look at the three numbers. Can their mean be higher than every one of them?',
      null,
      '7 is what Leo gets by adding, before he divides, and he added the sizes. Two of the numbers are negative. What is the total when their signs are kept?'
    ], () => 'Leo dropped the signs. ' + E(-4, '+', 2, '+', -1, '=', -3) + ', and ' + E(-3, '÷', 3, '=', -1) + '.');
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>mean change</b> is the total change divided by the number of periods. Keep every sign when you add.',
  sub: 'The glacier’s changes add to ' + met(-40) + ' over 5 years, so its mean change is ' + E(-40, '÷', 5, '=', -8) + ' metres per year.',
  show(stage) { stage.append(h(tblPic(GL_HEAD, GL_ROWS, [['Total', dn(-40)], ['Mean', dn(-8)]]))); }
},

/* 14 */ {
  prompt: 'A market stall’s results for four months are ' + bal(-2400, ',') + ' ' + bal(1100, ',') + ' ' + bal(-700) + ' and ' + bal(3000, '.') + ' What is the total for the four months?',
  sub: 'A negative result is a loss for that month.',
  why: () => whyBox(tblPic(ST_HEAD, ST_ROWS, [['Total', cash(1000)]]), 11, [
    'The two profits make ' + E('$1,100', '+', '$3,000', '=', '$4,100') + '. The two losses make ' + E('−$2,400', '+', '−$700', '=', '−$3,100') + '.',
    'Together: ' + E('$4,100', '+', '−$3,100', '=', '$1,000') + '.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeTbl(stage, ST_HEAD, ST_ROWS, [['Total', '?']]);
    const ans = makeDecimal(ctl, 'Total:', ctx, { pre: '$' });
    return decCtl(ans, 1000, '1000', is => {
      if (is(7200)) return 'That adds all four sizes. Two of the months are losses. Keep their negative signs when you add.';
      if (is(-1000)) return SIGN + 'Are the two profits together bigger or smaller than the two losses together?';
      if (is(-7200)) return 'That adds all four sizes and makes the total negative. Two of the months are profits, and only two are losses.';
      if (is(4100)) return 'That is the two profits added together. Now add the two losses, keeping their signs.';
      if (is(-3100) || is(3100)) return 'That uses only the two losses. Now put the two profits with them.';
      return 'Add the two profits. Add the two losses. Then put the two totals together.';
    }, () => 'The profits make $4,100 and the losses make ' + bal(-3100, '.') + ' ' + E('$4,100', '+', '−$3,100', '=', '$1,000') + ', so the stall is $1,000 ahead.',
    () => tb.update([['Total', cash(1000)]]));
  }
},

/* 15 */ {
  prompt: 'The stall’s total for the four months is $1,000. What is the mean result per month?',
  why: () => whyBox(tblPic(ST_HEAD, ST_ROWS, [['Total', cash(1000)], ['Mean', cash(250)]]), 11, [
    'The mean shares the total equally between the months: ' + E('$1,000', '÷', 4, '=', '$250') + '.',
    'Four months of $250 would give the same total. The two losses are already counted in the $1,000.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeTbl(stage, ST_HEAD, ST_ROWS, [['Total', cash(1000)], ['Mean', '?']]);
    const ans = makeDecimal(ctl, 'Mean result per month:', ctx, { pre: '$' });
    return decCtl(ans, 250, '250', (is, v) => {
      if (is(1800)) return 'That is ' + E('$7,200', '÷', 4) + ', which uses the sizes of all four results. Two of the months are losses, so the total is $1,000.';
      if (is(-250)) return SIGN + 'The total is a profit, so each month’s equal share is a profit too.';
      if (is(1000)) return 'That is the total. A mean shares the total equally between the months.';
      if (is(4000)) return 'That multiplies by 4. A mean shares the total equally between the months, so divide.';
      if (is(500)) return 'That divides by 2. The months with a loss still count as months. Count the rows in the table.';
      if (Math.abs(v - 1000 / 3) < 0.01) return 'That divides by 3. Count the months in the table.';
      return 'Share the total of $1,000 equally between the months. How many months are there?';
    }, () => E('$1,000', '÷', 4, '=', '$250') + '. The mean result is a profit of $250 a month, even though two of the months were losses.',
    () => tb.update([['Total', cash(1000)], ['Mean', cash(250)]]));
  }
},

/* 16 */ {
  prompt: 'A share price starts at $12.60. It falls $0.35 a day for 4 days. What is the price then?',
  why: () => whyBox(scalePic(on(SHARE, { pts: [12.6], jumps: chain(12.6, -0.35, 4, { lab: '' }).map((j, i) => i ? j : Object.assign(j, { lab: cash(-0.35) })), mark: [11.2] })), 17, [
    'Four falls of $0.35 make a change of ' + E(4, '×', '−$0.35', '=', '−$1.40') + '.',
    'The price ends $1.40 lower: ' + E('$12.60', NEG, '$1.40', '=', '$11.20') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeMoney(ctl, 'Price after 4 days:', ctx);
    return {
      check() {
        const c = ans.cents();
        if (c === 1120) return true;
        ans.mark('bad');
        if (isNaN(c)) return 'Type the price as dollars and cents, like 9.75.';
        if (c === 1225) return 'That is the price after one day. It falls $0.35 a day, for 4 days.';
        if (c === 1400) return 'That adds $1.40 to the price. The price falls, so the change each day is negative.';
        if (c === 140) return 'That is the total fall over the 4 days. Take it from the starting price.';
        if (c === 860) return 'That takes $4 from the price. The fall each day is 35 cents, not a dollar.';
        return 'Work out the total fall over the 4 days first. Then take it from $12.60.';
      },
      win: () => E(4, '×', '−$0.35', '=', '−$1.40') + ', and ' + E('$12.60', NEG, '$1.40', '=', '$11.20') + '.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(1120); }
    };
  }
},

/* 17 */ {
  prompt: 'The temperature went from ' + deg(-3) + ' to ' + deg(5, '.') + ' What was the change? Three students explain. Agree or disagree with each one.',
  why: () => whyBox(scalePic(on(LAST, { pts: [-3, 5], jumps: [{ from: -3, to: 0 }, { from: 0, to: 5 }, { from: -3, to: 5, col: 1, me: true }] })), 17, [
    'From ' + t(-3) + ' it is 3 up to zero and 5 more up to 5: ' + E(3, '+', 5, '=', 8) + '.',
    'Change = end − start gives the same number: ' + E(5, NEG, -3, '=', 5, '+', 3, '=', 8) + '. Ava’s ' + E(5, NEG, 3) + ' drops the sign of the start.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + deg(2, ',') + ' because ' + E(5, NEG, 3, '=', 2) + '.”', agree: false,
        hint: 'The start is ' + t(-3, ',') + ' below zero. How far does the temperature climb before it even reaches zero?', why: E(5, NEG, 3) + ' drops the sign of the start. It is the change from 3 to 5, not from ' + t(-3) + ' to 5.' },
      { who: who[1], say: '“' + deg(8, ',') + ' because ' + E(5, NEG, -3, '=', 8) + '.”', agree: true,
        hint: 'Change = end − start, and the start is ' + t(-3, '.') + ' What does subtracting ' + t(-3) + ' do?', why: 'Subtracting ' + t(-3) + ' is adding 3, so ' + E(5, NEG, -3, '=', 5, '+', 3) + '.' },
      { who: who[2], say: '“' + deg(8, '.') + ' It is 3 up to zero, then 5 more.”', agree: true,
        hint: 'Picture ' + t(-3) + ' and 5 on a thermometer. Count up from ' + t(-3) + ' to zero, then from zero to 5.', why: 'Going by way of zero gives the same change as Ben’s subtraction.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam have it. The change is ' + E(5, NEG, -3, '=', 8) + ' degrees: 3 up to zero and 5 more.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Temperature'], [4, 'Sea depths'], [8, 'Average change'], [13, 'Money']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Negative numbers describe temperatures, depths, changes and losses.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art">' + s + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(E(2, NEG, -6.5)) + '<span>Change = end − start. The sign of the change tells you whether it went up or down.</span></li>' +
    '<li>' + art(E(-43, '+', 3)) + '<span>Keep every sign when you add a list: ' + E(-43, '+', 3, '=', -40) + ', not ' + t(-46, '.') + '</span></li>' +
    '<li>' + art(E(-40, '÷', 5)) + '<span>A mean can be negative. It is the total shared equally: ' + E(-40, '÷', 5, '=', -8) + '.</span></li>' +
    '<li>' + art(met(-75)) + '<span>Check the answer against the story: colder, deeper and owing are all further below zero.</span></li></ul>'));
}
