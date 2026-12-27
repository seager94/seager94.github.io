// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['ratio', 'equivalent ratios'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A ratio in a line of text, kept on one line: rt(2, 3) is 2 : 3.
const rt = (...p) => mx(p.join('&nbsp;:&nbsp;'));
// A stacked fraction in a line of text.
// after: punctuation that must stay on the same line as the fraction.
const fr = (a, b, after) => {
  const f = '<span class="mi-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
  return after ? '<span class="mi-nw">' + f + after + '</span>' : f;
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

// One number. before and after are the words (or the unit) on each side of the box.
// value() is the number typed (a decimal is read as well, so that it gets feedback), or NaN. A typed unit, comma or space is ignored.
function makeAnswer(host, before, ctx, after) {
  const row = h('<div class="answer"><label for="ans">' + before + '</label><input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8">' + (after ? '<span>' + after + '</span>' : '') + '</div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.replace(/[\s,]/g, '').replace(/(mL|ml|g|kg|cm|cups?|tins?)$/, ''); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// Whole-number boxes inside a line of text: each {} in html becomes a box.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer mi-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim(); return /^\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// A fraction typed as two boxes: numerator over denominator (from equivalent-fractions, by way of ratios).
const FBX = '<span class="mi-fbx">{}<i></i>{}</span>';
const NAMES = ['Numerator, the top number', 'Denominator, the bottom number'];
const makeFrac = (host, label, ctx) => makeBlanks(host, '<span>' + label + '</span>' + FBX, ctx, NAMES);

const WHOLE = 'Type a whole number in each box, using digits only.';
const ONE = 'Type a number, using digits only.';
const SWAP = 'The two numbers are the wrong way round. The part goes on top (the numerator). The whole goes on the bottom (the denominator).';

// Marks a fraction typed as two boxes. want: [a, b]. o: { any: true (every equal fraction is right), own(a, b): this card's feedback,
// hint: the fallback }
function gradeFrac(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (a === want[0] && b === want[1]) return true;
  if (b === 0) { bl.mark('bad', [1]); return 'The denominator counts the equal parts in the whole. It cannot be 0.'; }
  if (o.any && a * want[1] === b * want[0]) return true;
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a === want[1] && b === want[0]) return SWAP;
  return o.hint;
}

/* ---------- part bar (from ratios and sharing-in-a-ratio) ---------- */
// One bar cut into equal parts, each part belonging to a group.
// o: { groups: [{ name: label under the group's parts, n: parts, c: 'y' yellow (the first group) or 'p' purple (the second group),
//      amt: text on each of its parts, replacing o.amt }],
//      amt: text on every part ('?' is drawn blue; '' for none), total: text over the whole bar ('' for none) }
const PW = 360, PH = 44;
function partsSvg(o) {
  const N = o.groups.reduce((s, g) => s + g.n, 0), L = 10, w = PW / N, top = o.total ? 32 : 4;
  let s = '', x = L, j = 0;
  if (o.total) s += '<path class="mi-br" d="M' + L + ' 26v-6h' + PW + 'v6"/><text class="mi-ptot" x="' + (L + PW / 2) + '" y="13" text-anchor="middle">' + o.total + '</text>';
  o.groups.forEach(g => {
    const x0 = x, amt = g.amt !== undefined ? g.amt : o.amt;
    for (let k = 0; k < g.n; k++, j++) {
      s += '<rect class="mi-pt ' + g.c + '" x="' + x.toFixed(2) + '" y="' + top + '" width="' + w.toFixed(2) + '" height="' + PH + '"/>';
      if (amt) s += '<text class="mi-pa ' + (amt === '?' ? 'q' : g.c) + '" x="' + (x + w / 2).toFixed(2) + '" y="' + (top + PH / 2 + (amt === '?' ? 7 : 5)) + '" text-anchor="middle">' + amt + '</text>';
      x += w;
    }
    if (g.name) {
      const y = top + PH + 6;
      s += '<path class="mi-br" d="M' + (x0 + 4).toFixed(2) + ' ' + y + 'v6h' + (x - x0 - 8).toFixed(2) + 'v-6"/><text class="mi-pn" x="' + ((x0 + x) / 2).toFixed(2) + '" y="' + (y + 23) + '" text-anchor="middle">' + g.name + '</text>';
    }
  });
  x = L; j = 0;
  o.groups.forEach(g => {
    for (let k = 0; k < g.n; k++, j++) {
      if (j > 0) s += '<line class="mi-pl' + (k === 0 ? ' grp' : '') + '" x1="' + x.toFixed(2) + '" y1="' + top + '" x2="' + x.toFixed(2) + '" y2="' + (top + PH) + '"/>';
      x += w;
    }
  });
  s += '<rect class="mi-po" x="' + L + '" y="' + top + '" width="' + PW + '" height="' + PH + '" rx="3"/>';
  const say = 'A bar cut into ' + N + ' equal parts: ' + andList(o.groups.map(g => g.n + (g.n === 1 ? ' part ' : ' parts ') + g.name)) + (o.total ? '. The whole bar is ' + o.total : '');
  return '<svg class="mi-parts" viewBox="0 0 ' + (PW + 2 * L) + ' ' + (top + PH + (o.groups.some(g => g.name) ? 34 : 4)) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const partsPic = o => '<div class="mi-pbox">' + partsSvg(o) + '</div>';
// The bar on a card. set(changes) redraws it.
function makeParts(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="mi-pbox"></div>');
  box.innerHTML = partsSvg(o);
  host.append(box);
  return {
    set(x) { Object.assign(o, x); box.innerHTML = partsSvg(o); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}
const bar = (groups, total, amt) => ({ groups: groups.map(g => ({ name: g[0], n: g[1], c: g[2], amt: g[3] })), total: total || '', amt: amt || '' });

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="mi-wy"><div class="mi-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="mi-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- ratio table ---------- */
// A table of amounts (after makeTable in tables-to-rules, which has one row for each input and a step column; this one
// has a name at the start of each row and can hold boxes to type in).
// o: { heads: the column headings (the first is the heading over the row names, usually ''),
//      rows: [[name, cell, cell, ...]]: a cell is a number or text, '?' (a blue question mark) or '{}' (a box to type in),
//      unit: text after every box (such as 'g'), names: a label for each box, for a screen reader }
// rtHTML(o) is the table as HTML; rtPic(o) is a still table for a card, a bridge or a Why? panel.
function rtHTML(o) {
  let k = 0;
  const cell = v => v === '{}' ? '<td class="in"><input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="5" aria-label="' + ((o.names || [])[k++] || 'Box') + '">' + (o.unit ? '<span>' + o.unit + '</span>' : '') + '</td>'
    : v === '?' ? '<td class="ask">?</td>' : '<td>' + v + '</td>';
  return '<table class="mi-tbl"><thead><tr>' + o.heads.map(x => '<th>' + x + '</th>').join('') + '</tr></thead><tbody>' +
    o.rows.map(r => '<tr><th>' + r[0] + '</th>' + r.slice(1).map(cell).join('') + '</tr>').join('') + '</tbody></table>';
}
const rtPic = o => '<div class="mi-tb">' + rtHTML(o) + '</div>';
// The table on a card. vals() lists the numbers typed in its boxes (NaN for anything else); mark(c, only) colours the
// boxes (only: the boxes to colour); set(list) fills them; lock() ends typing; redraw(o) draws a different table.
function makeRT(host, o, ctx) {
  const box = h('<div class="mi-tb"></div>');
  let inps = [];
  function draw(o2) {
    box.innerHTML = rtHTML(o2);
    inps = [...box.querySelectorAll('input')];
    inps.forEach(inp => {
      inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); if (ctx) ctx.touch(inps.every(n => n.value.trim() !== '')); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (ctx) ctx.submit(); } });
    });
  }
  draw(o);
  host.append(box);
  const num = s => { s = s.replace(/[\s,]/g, '').replace(/(mL|ml|g|cups?)$/, ''); return /^\d+(\.\d+)?$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { n.classList.remove('bad', 'good'); if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; }),
    redraw: draw
  };
}

/* ---------- paint: tins and the colour they mix to ---------- */
// A paint is { name, low: its name inside a sentence, rgb: [r, g, b] }. A pair of paints may name the colour that equal
// amounts make (mid), so that yellow and blue mix through green and not through grey.
const RED = { name: 'Red', low: 'red', rgb: [176, 24, 32] }, WHITE = { name: 'White', low: 'white', rgb: [255, 255, 255] };
const YELLOW = { name: 'Yellow', low: 'yellow', rgb: [248, 208, 50] }, BLUE = { name: 'Blue', low: 'blue', rgb: [38, 84, 196] };
const PINK = { a: RED, b: WHITE }, ORANGE = { a: RED, b: YELLOW }, GREEN = { a: YELLOW, b: BLUE, mid: [62, 158, 84] };
const css = c => 'rgb(' + c.map(Math.round).join(',') + ')';
// The colour of na tins of the first paint mixed with nb tins of the second. It depends only on the share of the
// second paint, nb ÷ (na + nb), so equivalent ratios give exactly the same colour.
function mixCol(pair, na, nb) {
  if (na + nb === 0) return '#fff';
  const f = nb / (na + nb), A = pair.a.rgb, B = pair.b.rgb, M = pair.mid;
  const lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  return css(M ? (f < 0.5 ? lerp(A, M, f * 2) : lerp(M, B, f * 2 - 1)) : lerp(A, B, f));
}
const tins = (paint, n) => new Array(n + 1).join('<i class="mi-tin" style="background:' + css(paint.rgb) + '"></i>');
const sayMix = (pair, na, nb) => na + (na === 1 ? ' tin' : ' tins') + ' of ' + pair.a.low + ' paint and ' + nb + (nb === 1 ? ' tin' : ' tins') + ' of ' + pair.b.low + ' paint';
// A patch of the mixed colour with a caption under it. n: [tins of the first paint, tins of the second], or null for
// a patch that is not shown yet (a blue question mark).
const swatch = (pair, n, cap) => '<div class="mi-sw"><div class="mi-patch' + (n ? '' : ' q') + '"' + (n ? ' style="background:' + mixCol(pair, n[0], n[1]) + '" role="img" aria-label="The colour made by ' + sayMix(pair, n[0], n[1]) + '"' : '') + '>' + (n ? '' : '?') + '</div><p>' + cap + '</p></div>';
// A still picture of mixes side by side. items: [{ n: [a, b], cap, tins: true to draw the tins over the patch, hide: true for no patch }]
const mixPic = (pair, items) => '<div class="mi-mixes">' + items.map(it => '<div class="mi-one">' +
  (it.tins ? '<div class="mi-stack" role="img" aria-label="' + sayMix(pair, it.n[0], it.n[1]) + '"><div class="mi-trow">' + tins(pair.a, it.n[0]) + '</div><div class="mi-trow">' + tins(pair.b, it.n[1]) + '</div></div>' : '') +
  (it.hide ? '<div class="mi-sw"><p>' + it.cap + '</p></div>' : swatch(pair, it.n, it.cap)) + '</div>').join('') + '</div>';

// makeMix(host, o, ctx): two colours of paint tins that the student adds or removes with the − and + buttons, beside
// the recipe's colour. The patch for the student's batch shows the mixed colour, worked out from the ratio (mixCol),
// so an equivalent ratio gives the recipe's colour and any other ratio visibly does not. The patch stays a question
// mark until show(true) is called (the card calls it when the answer is checked), so that the colour cannot be matched
// by trial; changing the tins hides it again. A ratio table under the tins follows the counts.
// o: { pair: the two paints, recipe: [a, b], start: [a, b] tins in the batch at first, max: the most tins of one
//      colour (12), onchange: called after every tap }
// vals() is [tins of the first paint, tins of the second]; set([a, b]); show(on); mark('bad' or 'good'); lock().
function makeMix(host, o, ctx) {
  const pair = o.pair, max = o.max || 12, n = o.start.slice();
  let locked = false, shown = false;
  const wrap = h('<div class="mi-mix"><div class="mi-top">' + swatch(pair, o.recipe, 'Recipe') +
    '<div class="mi-rows" role="group" aria-label="Tins in your batch" style="--mx:' + max + '">' + [pair.a, pair.b].map((p, i) =>
      '<span class="mi-nm">' + p.name + '</span><button type="button" class="mi-pm" data-i="' + i + '" data-d="-1" aria-label="One tin fewer: ' + p.low + '">−</button>' +
      '<div class="mi-trow" role="img"></div><button type="button" class="mi-pm" data-i="' + i + '" data-d="1" aria-label="One tin more: ' + p.low + '">+</button>').join('') +
    '</div><div class="mi-mine"></div></div><div class="mi-under"></div></div>');
  const rows = [...wrap.querySelectorAll('.mi-trow')], btns = [...wrap.querySelectorAll('.mi-pm')], mine = $('.mi-mine', wrap), under = $('.mi-under', wrap);
  function draw() {
    [pair.a, pair.b].forEach((p, i) => {
      rows[i].innerHTML = tins(p, n[i]);
      rows[i].setAttribute('aria-label', n[i] + (n[i] === 1 ? ' tin' : ' tins') + ' of ' + p.low + ' paint');
      btns[2 * i].disabled = locked || n[i] <= 0;
      btns[2 * i + 1].disabled = locked || n[i] >= max;
    });
    mine.innerHTML = swatch(pair, shown ? n : null, 'Your batch');
    under.innerHTML = rtHTML({ heads: ['Tins', 'Recipe', 'Your batch'], rows: [[pair.a.name, o.recipe[0], '<b>' + n[0] + '</b>'], [pair.b.name, o.recipe[1], '<b>' + n[1] + '</b>']] });
  }
  wrap.addEventListener('click', e => {
    const b = e.target.closest('.mi-pm');
    if (!b || locked || b.disabled) return;
    const i = +b.dataset.i, d = +b.dataset.d;
    n[i] = Math.max(0, Math.min(max, n[i] + d));
    shown = false; wrap.classList.remove('bad', 'good');
    draw();
    if (b.disabled) btns[2 * i + (d < 0 ? 1 : 0)].focus({ preventScroll: true });   // keep the keyboard on this row
    if (o.onchange) o.onchange();
  });
  draw();
  host.append(wrap);
  return {
    vals: () => n.slice(),
    set(a) { n[0] = a[0]; n[1] = a[1]; draw(); },
    show(on) { shown = !!on; draw(); },
    mark(c) { wrap.classList.remove('bad', 'good'); if (c) wrap.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- a rectangle drawn to scale ---------- */
// rectPic(w, h, o): a rectangle w units wide and h units high. o: { u: pixels for one unit, wl, hl: the labels under it
// and beside it ('?' at the start of a label makes it blue), cap: a caption, cls: 'y' (yellow, a known shape),
// 'p' (purple, a second shape) or '' }
function rectPic(w, hh, o) {
  const u = o.u || 4, W = w * u, H = hh * u, pad = 4, side = o.hl ? 64 : 0, foot = o.wl ? 24 : 0;
  const lab = (t, x, y, a) => '<text class="mi-rl' + (t[0] === '?' ? ' q' : '') + '" x="' + x + '" y="' + y + '" text-anchor="' + a + '">' + t + '</text>';
  return '<div class="mi-rect" style="width:min(100%,' + ((W + side + 2 * pad) / 16).toFixed(2) + 'rem)"><svg class="mi-svg" viewBox="0 0 ' + (W + side + 2 * pad) + ' ' + (H + foot + 2 * pad) + '" role="img" aria-label="A rectangle ' + (o.say || w + ' wide and ' + hh + ' high') + '">' +
    '<rect class="mi-rc ' + (o.cls || '') + '" x="' + pad + '" y="' + pad + '" width="' + W + '" height="' + H + '"/>' +
    (o.wl ? lab(o.wl, pad + W / 2, pad + H + 19, 'middle') : '') + (o.hl ? lab(o.hl, pad + W + 8, pad + H / 2 + 6, 'start') : '') + '</svg>' + (o.cap ? '<p class="mi-cap">' + o.cap + '</p>' : '') + '</div>';
}
function makePic(host, html) {
  const box = h('<div class="mi-box"></div>');
  box.innerHTML = html;
  host.append(box);
  return { set(x) { box.innerHTML = x; } };
}

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1): draws or changes the picture and returns it, label, unit, ans, fb(v): feedback for one wrong
//      value, hint: feedback for any other, win, done(pic): changes the picture once the answer is right, recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ans = makeAnswer(ctl, q.label, ctx, q.unit);
  return Object.assign({
    pic,
    check() {
      const v = ans.value();
      if (v === q.ans) return true;
      ans.mark('bad');
      if (isNaN(v)) return ONE;
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic); },
    solve() { ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};

const DRESS1 = { heads: ['', 'Recipe', 'Double'], rows: [['Oil (tablespoons)', 3, '{}'], ['Vinegar (tablespoons)', 1, '{}']], names: ['Tablespoons of oil in double the recipe', 'Tablespoons of vinegar in double the recipe'] };
const DRESS1B = { heads: ['', 'Recipe', 'Double'], rows: [['Oil (tablespoons)', 3, 6], ['Vinegar (tablespoons)', 1, 2]] };
const DRESS2 = v => ({ heads: ['', 'Recipe', 'Double', 'Big bottle'], rows: [['Oil', '3 tbsp', '6 tbsp', '150 mL'], ['Vinegar', '1 tbsp', '2 tbsp', v]] });
const MORTAR = bar([['cement', 1, 'y'], ['sand', 5, 'p']], 'the whole mix');
const TRAIL = bar([['nuts, 1200 g', 3, 'y'], ['fruit, 800 g', 2, 'p']], '2 kg = 2000 g', '400 g');
const BATTER = v => ({ heads: ['', 'Recipe', 'Breakfast'], rows: [['Flour (cups)', 4, v], ['Milk (cups)', 3, 15]] });
const DRINKS = { heads: ['', 'Concentrate (cups)', 'Water (cups)'], rows: [['Drink A', 3, 5], ['Drink A, more of it', '{}', 15], ['Drink B', 2, 3], ['Drink B, more of it', '{}', 15]],
  names: ['Cups of concentrate in drink A with 15 cups of water', 'Cups of concentrate in drink B with 15 cups of water'] };
const DRINKS_B = { heads: ['', 'Concentrate (cups)', 'Water (cups)'], rows: [['Drink A', 3, 5], ['Drink A, more of it', 9, 15], ['Drink B', 2, 3], ['Drink B, more of it', 10, 15]] };
const BISC1 = s => ({ heads: ['', 'Recipe', 'You have', 'For all the flour'], rows: [['Flour', '4 parts', '800 g', '800 g'], ['Sugar', '1 part', '170 g', s]] });
const BISC2 = f => ({ heads: ['', 'Recipe', 'You have', 'You can use'], rows: [['Flour', '4 parts', '800 g', f], ['Sugar', '1 part', '170 g', '170 g']] });
const MUFF = { heads: ['', '12 muffins', '4 muffins'], rows: [['Flour', '240 g', '{}'], ['Sugar', '90 g', '{}']], unit: 'g', names: ['Grams of flour for 4 muffins', 'Grams of sugar for 4 muffins'] };
const MUFF_B = { heads: ['', '12 muffins', '4 muffins'], rows: [['Flour', '240 g', '80 g'], ['Sugar', '90 g', '30 g']] };
const SIZES = [[12, 18], [15, 20], [20, 25], [20, 30], [30, 45]], KEEP = [0, 3, 4];
const size = s => s[0] + ' cm by ' + s[1] + ' cm';

const cards = [

/* 1 */ {
  prompt: 'A pink paint is mixed from red and white in the ratio ' + rt(1, 2) + '. Make a bigger batch of the same pink that uses 8 tins of white. How many tins of red does it need?',
  sub: 'Run out of a mixed colour halfway along a wall and the next batch has to match it exactly. Tap + and − to set the tins.',
  why: () => whyBox(mixPic(PINK, [{ n: [1, 2], cap: 'Recipe ' + rt(1, 2), tins: true }, { n: [4, 8], cap: rt(4, 8), tins: true }, { n: [7, 8], cap: rt(7, 8), tins: true }]), 25, [
    '8 tins of white is 4 times the recipe’s 2 tins, so the red is 4 times as much as well: ' + mx('4 × 1 = 4') + ' tins. ' + rt(4, 8) + ' is the same pink.',
    'Adding 6 tins to each colour gives ' + rt(7, 8) + ', which is nearly half red: a much darker pink.'
  ]),
  build(stage, ctl, ctx) {
    const mix = makeMix(stage, { pair: PINK, recipe: [1, 2], start: [1, 2], max: 12, onchange: () => { const v = mix.vals(); ctx.touch(!(v[0] === 1 && v[1] === 2)); } }, ctx);
    const each = 'In the recipe, every tin of red goes with 2 tins of white.';
    return {
      check() {
        const v = mix.vals(), r = v[0], w = v[1];
        if (w !== 8) { mix.mark('bad'); return 'The bigger batch uses 8 tins of white. Set the white row to 8, then work out the red.'; }
        mix.show(true);
        if (r === 4) return true;
        mix.mark('bad');
        if (r === 7) return 'You added 6 tins to each colour. Compare the two patches: your batch is a darker pink than the recipe. ' + each;
        if (r === 1) return 'Only the white has changed, so your batch is paler than the recipe. ' + each;
        if (r === 8) return 'Equal amounts of red and white make a much darker pink than the recipe. ' + each;
        if (r < 4) return 'Compare the two patches: your batch is paler than the recipe, so it needs more red. ' + each;
        return 'Compare the two patches: your batch is darker than the recipe, so it has too much red. ' + each;
      },
      win: () => '4 tins of red. The white is 4 times the recipe’s amount, so the red is too, and the two patches are the same pink.',
      won() { mix.show(true); mix.mark('good'); mix.lock(); },
      solve() { mix.set([4, 8]); }
    };
  }
},

/* 2 */ {
  prompt: 'A salad dressing uses 3 tablespoons of oil for every 1 tablespoon of vinegar. Fill in the column for double the recipe.',
  why: () => whyBox(rtPic(DRESS1B), 20, [
    'Double the recipe means 2 times every ingredient: ' + mx('2 × 3 = 6') + ' tablespoons of oil and ' + mx('2 × 1 = 2') + ' of vinegar.',
    rt(6, 2) + ' is the same mix as ' + rt(3, 1) + ': there is still 3 times as much oil as vinegar.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeRT(stage, DRESS1, ctx);
    return {
      tb,
      check() {
        const v = tb.vals(), a = v[0], b = v[1];
        if (isNaN(a) || isNaN(b)) { tb.mark('bad'); return WHOLE; }
        if (a === 6 && b === 2) return true;
        tb.mark('bad', a === 6 ? [1] : b === 2 ? [0] : null);
        if (a === 4 && b === 2) return 'You added 1 tablespoon to each. Now there is only twice as much oil as vinegar, and the recipe has 3 times as much. Double means 2 times each amount.';
        if (a === 5 && b === 3) return 'You added 2 tablespoons to each. Adding the same amount to each ingredient changes the taste. Double means 2 times each amount.';
        if (a === 9 && b === 3) return 'That is 3 times the recipe. Double means 2 times each amount.';
        if (a === 3 && b === 1) return 'That is the recipe made once. Double means 2 times each amount.';
        if (a === 6) return 'The oil is right: ' + mx('2 × 3 = 6') + '. Double the vinegar in the same way.';
        if (b === 2) return 'The vinegar is right: ' + mx('2 × 1 = 2') + '. Double the oil in the same way.';
        return 'Double means 2 times each amount. Multiply the oil by 2, and the vinegar by 2.';
      },
      win: () => '6 tablespoons of oil and 2 of vinegar. Both amounts are multiplied by 2, so the dressing tastes the same.',
      won() { tb.mark('good'); tb.lock(); },
      solve() { tb.set([6, 2]); },
      recap: () => 'Double the recipe is 6 tablespoons of oil and 2 of vinegar.'
    };
  },
  then: {
    prompt: 'A big bottle of the same dressing is made with 150 mL of oil. How many millilitres of vinegar does it need?',
    sub: 'A ratio works in any unit, as long as both amounts use the same one.',
    why: () => whyBox(rtPic(DRESS2('50 mL')), 21, [
      'In every column the oil is 3 times the vinegar, so the vinegar is the oil divided by 3.',
      mx('150 ÷ 3 = 50') + ' mL of vinegar. Check: ' + mx('3 × 50 = 150') + '.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.tb.redraw(DRESS2('?')); return p1.tb; },
      label: 'Vinegar:', unit: 'mL', ans: 50,
      fb: v => v === 148 ? 'That keeps the difference: 3 is 2 more than 1, and 150 is 2 more than 148. Then the bottle would be nearly half vinegar. In every column the oil is 3 times the vinegar.'
        : v === 147 ? 'That takes 3 away. The ratio says 3 times as much oil as vinegar, not 3 more.'
        : v === 450 ? 'That multiplies by 3, which gives more vinegar than oil. The recipe has less vinegar than oil.'
        : v === 75 ? 'That halves the oil. Look at the table: how many times as much oil as vinegar is there in each column?'
        : v === 150 ? 'That is the oil. The dressing has less vinegar than oil.' : '',
      hint: 'Look across the table. In every column the oil is the same number of times the vinegar.',
      win: mx('150 ÷ 3 = 50') + ' mL. The oil is 3 times the vinegar in every batch.',
      done: pic => pic.redraw(DRESS2('50 mL'))
    })
  }
},

/* 3 */ {
  prompt: 'An orange paint is mixed from 2 tins of red and 7 tins of yellow. Which of these mixes is the same orange?',
  sub: 'Two mixes are the same colour when their amounts are in equivalent ratios.',
  why: () => whyBox(mixPic(ORANGE, [{ n: [2, 7], cap: rt(2, 7) }, { n: [5, 10], cap: rt(5, 10) }, { n: [6, 21], cap: rt(6, 21) }, { n: [7, 2], cap: rt(7, 2) }]), 20, [
    rt(6, 21) + ' multiplies both parts of ' + rt(2, 7) + ' by 3, so it is the recipe made 3 times: the same orange.',
    rt(5, 10) + ' adds 3 to each part and ' + rt(7, 2) + ' swaps the colours. Both have a larger share of red, so both are redder.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, mixPic(ORANGE, [{ n: [2, 7], cap: 'The recipe: 2 red, 7 yellow', tins: true, hide: true }]));
    const ch = makeChoices(ctl, ['5 tins of red and 10 of yellow', '6 tins of red and 21 of yellow', '7 tins of red and 2 of yellow'], ctx);
    ch.wrap.classList.add('mi-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'That adds 3 tins to each colour. The recipe has 5 more tins of yellow than red, and so does this mix, but the colour depends on how much yellow there is for each tin of red. Was each amount multiplied by the same number?';
        return 'That has the same two numbers, but the colours have swapped: now there is far more red than yellow, so the orange is much redder.';
      },
      win: () => '6 red and 21 yellow is the recipe made 3 times. Both amounts are multiplied by 3, so ' + rt(6, 21) + ' is the same orange as ' + rt(2, 7) + '.',
      won() { ch.mark(1, 'good'); ch.lock(); pic.set(mixPic(ORANGE, [{ n: [2, 7], cap: 'Recipe ' + rt(2, 7) }, { n: [5, 10], cap: rt(5, 10) }, { n: [6, 21], cap: rt(6, 21) }, { n: [7, 2], cap: rt(7, 2) }])); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To make more of the same mix, <b>multiply</b> every part by the same number.',
  sub: 'Adding the same amount to each part changes the mix: ' + rt(1, 2) + ' and ' + rt(4, 8) + ' are equivalent ratios, but ' + rt(7, 8) + ' is a different colour.',
  show(stage) { stage.append(h(mixPic(PINK, [{ n: [1, 2], cap: rt(1, 2), tins: true }, { n: [4, 8], cap: 'Each part × 4: ' + rt(4, 8), tins: true }, { n: [7, 8], cap: 'Each part + 6: ' + rt(7, 8), tins: true }]))); }
},

/* 5 */ {
  prompt: 'A bricklayer mixes mortar from 1 bucket of cement for every 5 buckets of sand. What fraction of the mortar is cement?',
  why: () => whyBox(partsPic(MORTAR), 19, [
    mx('1 + 5 = 6') + ' buckets make the whole mix, and 1 of them is cement: ' + fr(1, 6, '.'),
    'The 5 in ' + rt(1, 5) + ' is the sand, the other part. It is not the whole mix, so the fraction is not ' + fr(1, 5, '.')
  ]),
  build(stage, ctl, ctx) {
    const pb = makeParts(stage, MORTAR);
    const bl = makeFrac(ctl, 'Fraction that is cement:', ctx);
    return {
      check() {
        return gradeFrac(bl, [1, 6], {
          any: true,
          own(a, b) {
            if (a === 1 && b === 5) return 'The 5 is the buckets of sand. That is the other part, not the whole mix. The denominator counts every bucket in the mix, cement and sand together.';
            if (a === 5 && b === 6) return 'That is the fraction of the mortar that is sand. The question asks for the cement.';
            if (a === 6 && b === 1) return 'A fraction of the mortar is less than one whole, so its numerator is smaller than its denominator. Which number counts the cement, and which counts the whole mix?';
            if (a === 5 && b === 1) return 'That compares the sand with the cement. For a fraction of the mortar, put the cement over all the buckets in the mix.';
            if (a === 1) return 'The numerator is right: 1 part is cement. For the denominator, count every part of the mix, cement and sand together.';
            if (b === 6) return 'The denominator is right: the whole mix is 6 parts. For the numerator, count the parts that are cement.';
          },
          hint: 'Add the parts of the ratio to find the whole mix. Then put the cement over that total.'
        });
      },
      win: () => fr(1, 6, '.') + ' The mix is ' + mx('1 + 5 = 6') + ' parts and 1 of them is cement. The ratio compares part with part, and the fraction compares a part with the whole.',
      won() { bl.mark('good'); bl.lock(); pb.mark('good'); },
      solve() { bl.set([1, 6]); }
    };
  }
},

/* 6 */ {
  prompt: 'A 2 kg bag of trail mix has nuts and dried fruit in the ratio ' + rt(3, 2) + ' by mass. How many grams of dried fruit are in the bag?',
  why: () => whyBox(partsPic(TRAIL), 19, [
    '2 kg is 2000 g. There are ' + mx('3 + 2 = 5') + ' parts, so one part is ' + mx('2000 ÷ 5 = 400') + ' g.',
    'Fruit is 2 parts: ' + mx('2 × 400 = 800') + ' g. Nuts are ' + mx('3 × 400 = 1200') + ' g, and ' + mx('800 + 1200 = 2000') + '.'
  ]),
  build: typed({
    draw: stage => { stage.hidden = true; return null; },
    label: 'Dried fruit:', unit: 'g', ans: 800,
    fb: v => v === 0.8 ? 'Check the unit. The question asks for grams, and a bag of 2 kg holds far more than 1 gram of fruit. How many grams are in a kilogram?'
      : v === 1200 ? 'That is the nuts, which are 3 of the parts. The question asks for the dried fruit, which is 2 parts.'
      : v === 1.2 ? 'That is the nuts, in kilograms. The question asks for the dried fruit, in grams.'
      : v === 1000 ? 'That is half the bag. The 2 in the ratio is only the parts of fruit. The nuts have 3 parts as well, so the bag is not split into two equal shares.'
      : v >= 1333 && v < 1334 ? 'That is two-thirds of the bag: the fruit’s 2 parts over the nuts’ 3 parts. A share of the bag is a part over all the parts, nuts and fruit together.'
      : v === 400 || v === 0.4 ? 'That is one part' + (v === 400 ? '' : ', in kilograms') + '. The dried fruit is more than one part.'
      : v >= 666 && v < 667.5 ? 'That is 2000 ÷ 3. The 3 is only the parts of nuts. Count every part of the mix before you divide.'
      : v === 2 || v === 2000 ? 'That is the whole bag. More than half of it is nuts.' : '',
    hint: 'Change the 2 kg to grams. Add the parts of the ratio to find how many equal parts the bag holds, find one part, then take the parts that are fruit.',
    win: '800 g. The bag is 2000 g in ' + mx('3 + 2 = 5') + ' parts of 400 g, and the fruit is 2 of them.'
  })
},

/* 7 */ {
  prompt: 'Pancake batter uses 4 cups of flour for every 3 cups of milk. For a school breakfast, the batter is made with 15 cups of milk. How many cups of flour does it need?',
  why: () => whyBox(rtPic(BATTER(20)), 16, [
    'The milk has gone from 3 cups to 15 cups: ' + mx('15 ÷ 3 = 5') + ' times the recipe.',
    'So the flour is 5 times the recipe as well: ' + mx('5 × 4 = 20') + ' cups. Adding 12 cups to each would give 16 cups of flour and a thinner batter.'
  ]),
  build: typed({
    draw: stage => makeRT(stage, BATTER('?')),
    label: 'Flour:', unit: 'cups', ans: 20,
    fb: v => v === 16 ? 'That keeps the difference: the recipe has 1 more cup of flour than milk, and so does this. But the milk is now several times the recipe, so 1 extra cup is not enough flour and the batter is too thin.'
      : v === 19 ? 'That adds the 15 cups of milk to the 4 cups of flour. How many times the recipe’s milk is 15 cups?'
      : v === 18 ? 'That adds the recipe’s 3 cups of milk to the 15 cups. How many times the recipe’s milk is 15 cups?'
      : v === 12 ? 'That multiplies the two numbers in the recipe and leaves out the 15 cups of milk. How many times the recipe’s milk is 15 cups?'
      : v === 14 ? 'The recipe has more flour than milk, so the answer is more than 15 cups.'
      : v === 60 ? 'That is ' + mx('15 × 4') + '. The recipe was not made 15 times: 15 cups of milk is fewer batches than that.'
      : v === 45 ? 'That is ' + mx('15 × 3') + '. Find how many times the recipe’s 3 cups of milk go into 15 cups, then multiply the flour by that number.'
      : v === 5 ? 'That is how many times bigger the batch is. Multiply the recipe’s flour by it.' : '',
    hint: 'How many times the recipe’s milk is 15 cups? The flour is that many times the recipe’s flour.',
    win: mx('15 ÷ 3 = 5') + ' times the recipe, so ' + mx('5 × 4 = 20') + ' cups of flour.',
    done: pic => pic.redraw(BATTER('<b>20</b>'))
  })
},

/* 8 */ {
  prompt: 'Two orange drinks are made from concentrate and water. Drink A is mixed ' + rt(3, 5) + ' and drink B is mixed ' + rt(2, 3) + '. Rewrite each one so that it has 15 cups of water.',
  why: () => whyBox(rtPic(DRINKS_B), 22, [
    'Drink A: ' + mx('5 × 3 = 15') + ' cups of water, so ' + mx('3 × 3 = 9') + ' cups of concentrate.',
    'Drink B: ' + mx('3 × 5 = 15') + ' cups of water, so ' + mx('2 × 5 = 10') + ' cups of concentrate.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeRT(stage, DRINKS, ctx);
    return {
      tb,
      check() {
        const v = tb.vals(), a = v[0], b = v[1];
        if (isNaN(a) || isNaN(b)) { tb.mark('bad'); return WHOLE; }
        if (a === 9 && b === 10) return true;
        tb.mark('bad', a === 9 ? [1] : b === 10 ? [0] : null);
        if (a === 13 || b === 14) return 'You added the same amount to the concentrate as to the water. That changes how strong the drink is. Find what the water was multiplied by to make 15 cups, and multiply the concentrate by the same number.';
        if (a === 3 && b === 5) return 'Those are the numbers each drink’s water was multiplied by to make 15 cups. Now multiply each drink’s concentrate by its own number.';
        if (a === 9) return 'Drink A is right. In drink B, the 3 cups of water were multiplied by a number to make 15. Multiply the 2 cups of concentrate by that number.';
        if (b === 10) return 'Drink B is right. In drink A, the 5 cups of water were multiplied by a number to make 15. Multiply the 3 cups of concentrate by that number.';
        if (a === 15 || b === 15) return 'Each drink has less concentrate than water, so with 15 cups of water it has fewer than 15 cups of concentrate.';
        return 'In each drink, find what the water was multiplied by to make 15 cups. Multiply the concentrate by the same number.';
      },
      win: () => 'Drink A is ' + rt(9, 15) + ' and drink B is ' + rt(10, 15) + '. Each drink tastes as it did, because both of its parts were multiplied by the same number.',
      won() { tb.mark('good'); tb.lock(); },
      solve() { tb.set([9, 10]); },
      recap: () => 'With 15 cups of water, drink A has 9 cups of concentrate and drink B has 10.'
    };
  },
  then: {
    prompt: 'Which drink has the stronger orange taste?',
    why: () => whyBox(rtPic(DRINKS_B), 22, [
      'With the same 15 cups of water, drink B has 10 cups of concentrate and drink A has 9, so B is stronger.',
      'The size of the numbers in ' + rt(3, 5) + ' does not decide it. As fractions of the whole drink, A is ' + fr(3, 8) + ' concentrate and B is ' + fr(2, 5, ',') + ' which is more.'
    ]),
    build(stage, ctl, ctx, p1) {
      p1.tb.redraw(DRINKS_B);
      const ch = makeChoices(ctl, ['Drink A', 'Drink B', 'They are the same'], ctx);
      ch.wrap.classList.add('mi-three');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 1) return true;
          ch.mark(s, 'bad');
          if (s === 0) return 'Drink A has the larger numbers, but larger numbers only mean a bigger jug. Look at the two rows with 15 cups of water. Which has more concentrate for that water?';
          return 'Look at the two rows with 15 cups of water. Do they have the same amount of concentrate?';
        },
        win: () => 'Drink B. For the same 15 cups of water it has 10 cups of concentrate, and drink A has only 9.',
        won() { ch.mark(1, 'good'); ch.lock(); },
        solve() { ch.set([1]); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To <b>compare two mixes</b>, make one part the same in both. Or find each part as a fraction of the whole.',
  sub: 'Same water: ' + rt(9, 15) + ' against ' + rt(10, 15) + '. Fraction that is concentrate: ' + fr(3, 8) + ' against ' + fr(2, 5, '.') + ' Both ways show that drink B is stronger.',
  show(stage) { stage.append(h(rtPic(DRINKS_B))); }
},

/* 10 */ {
  prompt: 'A TV screen has a width to height ratio of ' + rt(16, 9) + '. A screen with this shape is 48 cm wide. How high is it?',
  why: () => whyBox(rectPic(48, 27, { u: 3.6, wl: '48 cm', hl: '27 cm', cls: 'y' }), 15.5, [
    'The width is ' + mx('48 ÷ 16 = 3') + ' times the 16 in the ratio.',
    'So the height is 3 times the 9: ' + mx('3 × 9 = 27') + ' cm. Taking 7 cm off the width would give 41 cm, a screen that is too square.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rectPic(48, 27, { u: 4.4, wl: '48 cm', hl: '? cm', cls: 'y', say: '48 centimetres wide. Its height is marked with a question mark' })),
    label: 'Height:', unit: 'cm', ans: 27,
    fb: v => v === 41 ? 'That keeps the difference: 16 is 7 more than 9, and 48 is 7 more than 41. A screen 48 cm by 41 cm is nearly square, not the shape in the picture. How many times 16 is 48?'
      : v === 3 ? 'That is how many times 16 goes into 48. Multiply the 9 in the ratio by it.'
      : v === 432 ? 'That is ' + mx('48 × 9') + '. The height is less than the width. How many times 16 is 48?'
      : v >= 85 && v < 86 ? 'That is more than the width, but in ' + rt(16, 9) + ' the height is the smaller part. How many times 16 is 48?'
      : v === 32 || v === 39 ? 'That takes a number from the ratio away from the width. The ratio multiplies: how many times 16 is 48?' : '',
    hint: 'The 16 in the ratio has been multiplied by a number to make 48. Multiply the 9 by the same number.',
    win: mx('48 ÷ 16 = 3') + ', and ' + mx('3 × 9 = 27') + ' cm. Both lengths are 3 times the numbers in the ratio.',
    done: pic => pic.set(rectPic(48, 27, { u: 4.4, wl: '48 cm', hl: '27 cm', cls: 'y' }))
  })
},

/* 11 */ {
  prompt: 'A photo is 10 cm wide and 15 cm high. Choose every print size that keeps the photo’s width to height ratio, so that nothing is stretched or cut off.',
  why: () => whyBox('<div class="mi-rects">' + rectPic(10, 15, { u: 3.2, cap: '10 by 15', cls: 'y' }) + rectPic(20, 30, { u: 3.2, cap: '20 by 30', cls: 'y' }) + rectPic(20, 25, { u: 3.2, cap: '20 by 25', cls: 'p' }) + '</div>', 17, [
    rt(10, 15) + ' is ' + rt(2, 3) + '. So are ' + rt(12, 18) + ', ' + rt(20, 30) + ' and ' + rt(30, 45) + ': both lengths are multiplied by the same number (1.2, 2 and 3).',
    '15 by 20 adds 5 cm to each length and 20 by 25 adds 10 cm to each. Both are squarer than the photo. The 20 by 25 print is shown in purple.'
  ]),
  build(stage, ctl, ctx) {
    makePic(stage, rectPic(10, 15, { u: 5.2, wl: '10 cm', hl: '15 cm', cls: 'y' }));
    const ch = makeChoices(ctl, SIZES.map(size), ctx, true);
    ch.wrap.classList.add('mi-five');
    return {
      check() {
        const s = ch.sel(), extra = s.filter(i => !KEEP.includes(i)), missing = KEEP.filter(i => !s.includes(i));
        if (!extra.length && !missing.length) return true;
        if (extra.length) {
          extra.forEach(i => ch.mark(i, 'bad'));
          const e = SIZES[extra[0]], d = e[0] - 10;
          return size(e) + ' adds ' + d + ' cm to the width and ' + d + ' cm to the height. Adding the same length to both makes the shape squarer. In the photo the height is one and a half times the width.';
        }
        if (missing.length === 1 && missing[0] === 0) return 'There is one more. A print does not have to be a whole number of times bigger. For each size, compare the height with the width.';
        return 'Each size you chose keeps the ratio, but there ' + (missing.length === 1 ? 'is one more' : 'are more') + '. For each size, ask whether the width and the height were multiplied by the same number.';
      },
      win: () => size(SIZES[0]) + ', ' + size(SIZES[3]) + ' and ' + size(SIZES[4]) + '. In each one the height is one and a half times the width, as in the photo.',
      won() { KEEP.forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set(KEEP); }
    };
  }
},

/* 12 */ {
  prompt: 'A biscuit recipe uses flour and sugar in the ratio ' + rt(4, 1) + ' by mass. You have 800 g of flour and 170 g of sugar. How much sugar would all 800 g of the flour need?',
  why: () => whyBox(rtPic(BISC1('<b>200 g</b>')), 22, [
    'The flour is 4 times the sugar, so the sugar is the flour divided by 4: ' + mx('800 ÷ 4 = 200') + ' g.',
    'You have only 170 g of sugar, which is 30 g short. So not all of the flour can be used.'
  ]),
  build: typed({
    draw: stage => makeRT(stage, BISC1('?')),
    label: 'Sugar needed:', unit: 'g', ans: 200,
    fb: v => v === 3200 ? 'That multiplies by 4, which gives more sugar than flour. In ' + rt(4, 1) + ' the sugar is the smaller part.'
      : v === 170 ? 'That is the sugar you have. The question asks how much sugar 800 g of flour would need, if you had enough.'
      : v === 630 ? 'That takes the sugar you have away from the flour. The ratio says the flour is 4 times the sugar.'
      : v === 796 || v === 799 ? 'That takes a number from the ratio away from the flour. The ratio says the flour is 4 times the sugar.'
      : v === 160 ? 'That divides the flour by 5. The 800 g is only the flour, which is the 4 parts. How much is one part?' : '',
    hint: 'The flour is 4 parts and the sugar is 1 part. If 4 parts are 800 g, how much is 1 part?',
    win: mx('800 ÷ 4 = 200') + ' g of sugar. You have only 170 g, so there is not enough sugar for all the flour.',
    recap: 'All 800 g of flour would need 200 g of sugar, and you have 170 g.',
    done: pic => pic.redraw(BISC1('<b>200 g</b>'))
  }),
  then: {
    prompt: 'So what is the most flour you can use, if you keep to the recipe?',
    why: () => whyBox(rtPic(BISC2('<b>680 g</b>')), 22, [
      'The sugar runs out first, so it sets the limit. The flour is 4 times the sugar: ' + mx('4 × 170 = 680') + ' g.',
      'That leaves ' + mx('800 − 680 = 120') + ' g of flour unused. Using all 800 g would make the biscuits less sweet than the recipe.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.redraw(BISC2('?')); return p1.pic; },
      label: 'Most flour:', unit: 'g', ans: 680,
      fb: v => v === 800 ? 'All 800 g would need 200 g of sugar, and you have 170 g. With too little sugar the mix is no longer ' + rt(4, 1) + '. Start from the sugar you have.'
        : v === 770 ? 'That takes the 30 g shortfall off the flour. Each gram of sugar goes with 4 grams of flour, so being 30 g short of sugar costs more than 30 g of flour.'
        : v === 600 ? 'That takes the 200 g of sugar away from the flour. Grams of sugar cannot be taken from grams of flour. Start from the sugar you have: the flour is 4 times as much.'
        : v === 630 ? 'That takes the sugar you have away from the flour. In ' + rt(4, 1) + ' the flour is 4 times the sugar.'
        : v === 200 ? 'That is the sugar all the flour would need. The question asks how much flour 170 g of sugar is enough for.'
        : v === 170 ? 'That is the sugar. In ' + rt(4, 1) + ' the flour is 4 times the sugar.'
        : v >= 42 && v <= 43 ? 'That divides the sugar by 4. The flour is the larger part: it is 4 times the sugar.' : '',
      hint: 'The sugar runs out first. You have 170 g of it, and the flour is 4 times the sugar.',
      win: mx('4 × 170 = 680') + ' g of flour. The limit is the sugar: it runs out first, and 120 g of flour is left over.',
      done: pic => pic.redraw(BISC2('<b>680 g</b>'))
    })
  }
},

/* 13 */ {
  prompt: 'A green paint is mixed from yellow and blue in the ratio ' + rt(1, 3) + '. One more tin of each colour is stirred in. How does the green change?',
  why: () => whyBox(mixPic(GREEN, [{ n: [1, 3], cap: 'Before: ' + rt(1, 3), tins: true }, { n: [2, 4], cap: 'After: ' + rt(2, 4), tins: true }]), 15, [
    'Before, blue was 3 of the 4 tins: ' + fr(3, 4) + ' of the mix. After, it is 4 of the 6 tins: ' + fr(4, 6) + ' = ' + fr(2, 3, '.'),
    fr(2, 3) + ' is less than ' + fr(3, 4, ',') + ' so the green is less blue. The extra tin made a bigger change to the yellow, which doubled.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, mixPic(GREEN, [{ n: [1, 3], cap: 'Before: 1 yellow, 3 blue', tins: true, hide: true }, { n: [2, 4], cap: 'After: 2 yellow, 4 blue', tins: true, hide: true }]));
    const ch = makeChoices(ctl, ['It is less blue', 'It is bluer', 'It is the same colour'], ctx);
    ch.wrap.classList.add('mi-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'There is more blue paint than before, but there is more yellow as well. What fraction of the mix was blue before, out of 4 tins? What fraction is blue now, out of 6?';
        return 'The same amount was added to each colour, but that does not keep the mix. What fraction of the mix was blue before, out of 4 tins? What fraction is blue now, out of 6?';
      },
      win: () => 'Less blue. Blue was ' + fr(3, 4) + ' of the mix and is now ' + fr(4, 6) + ' = ' + fr(2, 3, ',') + ' which is a smaller share.',
      won() { ch.mark(0, 'good'); ch.lock(); pic.set(mixPic(GREEN, [{ n: [1, 3], cap: 'Before: ' + rt(1, 3), tins: true }, { n: [2, 4], cap: 'After: ' + rt(2, 4), tins: true }])); },
      solve() { ch.set([0]); }
    };
  }
},

/* 14 */ {
  prompt: 'A recipe for 12 muffins uses 240 g of flour and 90 g of sugar. You want to make only 4 muffins. How much of each do you need?',
  why: () => whyBox(rtPic(MUFF_B), 16, [
    '4 muffins is a third of 12, because ' + mx('12 ÷ 4 = 3') + '. So divide each amount by 3, not by 4.',
    mx('240 ÷ 3 = 80') + ' g of flour and ' + mx('90 ÷ 3 = 30') + ' g of sugar. Check: 3 lots of these make the full recipe.'
  ]),
  build(stage, ctl, ctx) {
    const tb = makeRT(stage, MUFF, ctx);
    const third = 'How many lots of 4 muffins make 12 muffins? Divide each amount by that number.';
    return {
      check() {
        const v = tb.vals(), a = v[0], b = v[1];
        if (isNaN(a) || isNaN(b)) { tb.mark('bad'); return 'Type a number of grams in each box, using digits only.'; }
        if (a === 80 && b === 30) return true;
        tb.mark('bad', a === 80 ? [1] : b === 30 ? [0] : null);
        if (a === 60 || b === 22.5) return 'That divides by 4, the number of muffins you want. Dividing by 4 gives the amounts for a quarter of the recipe, which is 3 muffins. ' + third;
        if (a === 232 || b === 82) return 'That takes 8 away, because there are 8 fewer muffins. Grams and muffins are different things, so the same number cannot be taken from each. ' + third;
        if (a === 120 || b === 45) return 'That is half the recipe, which makes 6 muffins. ' + third;
        if (a === 720 || b === 270) return 'That is 3 times the recipe, which makes 36 muffins. Fewer muffins need less of everything.';
        if (a === 80) return 'The flour is right: ' + mx('240 ÷ 3 = 80') + '. Divide the sugar by 3 as well.';
        if (b === 30) return 'The sugar is right: ' + mx('90 ÷ 3 = 30') + '. Divide the flour by 3 as well.';
        return third;
      },
      win: () => '80 g of flour and 30 g of sugar. 4 muffins is a third of 12, so each amount is divided by 3.',
      won() { tb.mark('good'); tb.lock(); },
      solve() { tb.set([80, 30]); }
    };
  }
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(partsPic(bar([['cement', 1, 'y'], ['sand', 4, 'p']], 'the whole mix')), 19, [
    'Adding 2 to each part of ' + rt(2, 3) + ' gives ' + rt(4, 5) + ', a different mix. Doubling each part gives ' + rt(4, 6) + ', the same mix.',
    'In ' + rt(1, 4) + ' the whole is ' + mx('1 + 4 = 5') + ' parts, so the cement is ' + fr(1, 5) + ' of the mix, not ' + fr(1, 4, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“To make more of a ' + rt(2, 3) + ' mix, add 2 to each part.”', agree: false,
        hint: 'Think of the pink paint. What happened to the colour when the same number of tins was added to each part?', why: 'That gives ' + rt(4, 5) + ', a different mix. Multiply each part instead: ' + rt(4, 6) + '.' },
      { who: who[1], say: '“A mix that is ' + rt(1, 4) + ' cement to sand is one-fifth cement.”', agree: true,
        hint: 'Add the parts of the ratio. How many parts make the whole mix?', why: mx('1 + 4 = 5') + ' parts make the whole mix, and 1 of them is cement.' },
      { who: who[2], say: '“Doubling both parts of a recipe keeps the taste the same.”', agree: true,
        hint: 'Think of the salad dressing. Was double the recipe still 3 times as much oil as vinegar?', why: 'Multiplying every part by the same number gives an equivalent ratio: the same mix, and more of it.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are right. To make more of a mix, multiply every part by the same number. Adding the same amount changes it.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Same mix, more of it'], [4, 'Part to part, part to whole'], [9, 'Lengths, and does it make sense?']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A ratio tells you how to make more of the same mix, and what to check.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art('× 4') + '<span>More of the same mix: multiply every part by the same number. ' + rt(1, 2) + ' = ' + rt(4, 8) + '. Adding the same amount to each part changes the mix.</span></li>' +
    '<li>' + art('1 + 4') + '<span>A ratio of ' + rt(1, 4) + ' means 1 part out of 5, not 1 out of 4.</span></li>' +
    '<li>' + art('9 &lt; 10') + '<span>Compare two mixes by making one part the same: ' + rt(9, 15) + ' is weaker than ' + rt(10, 15) + '.</span></li>' +
    '<li>' + art('170 g') + '<span>Check the answer against the situation: one ingredient can run out first.</span></li></ul>'));
}
