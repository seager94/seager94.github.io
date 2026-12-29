// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['outlier', 'mean', 'median', 'mode', 'range'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const asc = a => a.slice().sort((x, y) => x - y);

// stats(values) (from median-mode-and-range): the measures of a list of numbers.
// Returns { n, sorted, min, max, median, modes, range, mean }. modes is a list: empty when there are two or more
// different values and each appears the same number of times (no mode), one value for one mode, more for a tie.
function stats(values) {
  const s = asc(values), n = s.length;
  if (!n) return { n: 0, sorted: s, min: NaN, max: NaN, median: NaN, modes: [], range: NaN, mean: NaN };
  const count = {};
  s.forEach(v => { count[v] = (count[v] || 0) + 1; });
  const kinds = [...new Set(s)], top = Math.max(...kinds.map(v => count[v]));
  return {
    n, sorted: s, min: s[0], max: s[n - 1],
    median: n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2,
    modes: kinds.length > 1 && kinds.every(v => count[v] === top) ? [] : kinds.filter(v => count[v] === top),
    range: s[n - 1] - s[0],
    mean: s.reduce((t, v) => t + v, 0) / n
  };
}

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
    lock: () => btns.forEach(b => { b.disabled = true; }),
    // switch every choice off or on (a card that asks the student to try something before answering)
    enable: on => btns.forEach(b => { b.disabled = !on; })
  };
}

// One typed number, 0 or more. A decimal is read as a number, so 4.5 gets its own feedback. unit is printed after the box.
function makeAnswer(host, label, ctx, pre, unit) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ca-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="6">' + (unit ? '<span class="ca-unit">' + unit + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim().replace(/^\$\s*/, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const DIGITS = 'Type a number using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ca-wy"><div class="ca-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ca-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// One choice per row (from index-laws). rows: [{ lab, ans, why: [feedback for each option when it is picked and wrong] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="ca-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="ca-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
      return rows[wrong[0]].why[pick[wrong[0]]];
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}

/* ---------- number cards ---------- */
// What is printed on one card: the value, with a dollar sign for money.
const cardIn = (v, o) => (o && o.money ? '$' : '') + v;
// cardsPic(values, o): a still row of number cards, as HTML (a card that only shows a list, a Why? panel or a bridge).
// o: { hi: { index: 'good' | 'ring' } (a card to pick out), out: [indexes] of cards that are left out (grey, struck through),
//      money: true (values are whole dollars), names: a name under each card, cap: a line under the row (what the
//      values are, with their unit), say: a description for a screen reader }
function cardsPic(values, o) {
  o = o || {};
  const out = o.out || [];
  const say = o.say || 'A row of number cards: ' + values.map((v, i) => (o.names ? o.names[i] + ' ' : '') + cardIn(v, o) + (out.includes(i) ? ' (left out)' : '')).join(', ');
  return '<div class="ca-cw"><div class="ca-cards" role="img" aria-label="' + say + '">' + values.map((v, i) =>
    '<span class="ca-cell"><span class="ca-card' + (out.includes(i) ? ' x' : '') + (o.hi && o.hi[i] ? ' ' + o.hi[i] : '') + '">' + cardIn(v, o) + '</span>' +
    (o.names ? '<span class="ca-nm">' + o.names[i] + '</span>' : '') + '</span>').join('') + '</div>' +
    (o.cap ? '<p class="ca-cap">' + o.cap + '</p>' : '') + '</div>';
}

// makeTapCards(host, values, ctx, o): a row of number cards that are buttons. The student taps one to choose it
// (blue outline); tapping another moves the choice. o: { money, cap, say } as for cardsPic.
// Returns { index(): the card chosen (−1 for none), value(), set(index), mark('bad' | 'good' | ''), lock() }.
function makeTapCards(host, values, ctx, o) {
  o = o || {};
  let sel = -1, locked = false;
  const wrap = h('<div class="ca-cw"><div class="ca-cards" role="group" aria-label="' + (o.say || 'Number cards. Tap one to choose it') + '"></div>' + (o.cap ? '<p class="ca-cap">' + o.cap + '</p>' : '') + '</div>');
  const row = wrap.firstElementChild;
  const btns = values.map((v, i) => {
    const b = h('<button type="button" class="ca-card" aria-pressed="false">' + cardIn(v, o) + '</button>');
    b.onclick = () => { if (locked) return; choose(i); ctx.touch(true); };
    const cell = h('<span class="ca-cell"></span>');
    cell.append(b); row.append(cell);
    return b;
  });
  function choose(i) { sel = i; btns.forEach((b, k) => { b.classList.remove('bad', 'good'); b.classList.toggle('sel', k === i); b.setAttribute('aria-pressed', k === i); }); }
  host.append(wrap);
  return {
    index: () => sel, value: () => sel < 0 ? NaN : values[sel],
    set: i => choose(i),
    mark(c) { btns.forEach(b => b.classList.remove('bad', 'good')); if (c && sel >= 0) { btns[sel].classList.remove('sel'); btns[sel].classList.add(c); } },
    lock() { locked = true; btns.forEach(b => { b.disabled = true; }); }
  };
}

/* ---------- dot plots ---------- */
// dotSvg(o): a dot plot as an SVG string, drawn from a list of values: one dot for each value, stacked above a
// number line with a tick for every step from o.min to o.max. (From median-mode-and-range and the-mean; this
// lesson adds step, every, own, pick, fmt and the pair of markers.)
// o: { values, min, max,
//      step: the gap between ticks in the data's units (default 1; 5 gives a line that counts in fives),
//      every: label only the values that divide by this (default: every tick), so a long line stays readable,
//      W: the width of one tick's column in drawing units (default 36; one unit is one px on a 390 px phone when the
//      plot is 358 units wide or less; on a wider screen the stage draws it 1.3 times as big),
//      cap: the tallest stack to leave room for (default: the tallest there is),
//      cls: 'k' yellow (default, known data), 'b' blue (the student's own dots) or 'v' purple (a second data set),
//      own: a value: one more dot, drawn in blue on top of the stack at that value (the dot the student moves),
//      label: the title under the number line (the variable, with its unit),
//      median: a value: a marker under the number line, labelled "median 15" (it may be between two ticks),
//      mean: a value: the same marker, labelled "mean 6". Give BOTH and they are drawn as two rows, the mean above
//      the median, each a triangle under its place on the line with its label beside it, so the two can sit at the
//      same place without covering each other,
//      fmt: a function that writes a marker's value (default: at most one decimal place),
//      range: true: a bracket over the dots from the smallest value to the largest, labelled "range 9",
//      room: { median: true, range: true, both: true } leaves the space for a marker, a bracket or the pair of markers
//      added later,
//      hot: [values] whose stacks are outlined (a mode, an outlier),
//      pick: true draws a clear button over each stack for makeDotPlot's pick mode, picked: the value chosen
//      (its stack gets a blue outline), say: a description for a screen reader }
const PAD = 6;   // drawing units of clear space at each end of a plot, so the end labels (100) stay inside the picture
function dotSvg(o) {
  const min = o.min, max = o.max, step = o.step || 1, n = Math.round((max - min) / step) + 1, W = o.W || 36, r = Math.min(8, W / 2 - 3), pitch = 2 * r + 2;
  const vals = asc(o.values || []), count = {}, room = o.room || {}, hasOwn = o.own !== undefined && o.own !== null;
  vals.forEach(v => { count[v] = (count[v] || 0) + 1; });
  const all = hasOwn ? asc(vals.concat(o.own)) : vals;
  const cap = o.cap || Math.max(1, ...Object.keys(count).map(v => count[v] + (hasOwn && +v === o.own ? 1 : 0)));
  const top = o.range || room.range ? 30 : 6, y0 = top + cap * pitch + 3, width = n * W, X = v => ((v - min) / step + 0.5) * W;
  const fmt = o.fmt || (v => String(+v.toFixed(1)));
  const both = o.mean !== undefined && o.median !== undefined;
  const mk = both ? null : o.mean !== undefined ? ['mean', o.mean] : o.median !== undefined ? ['median', o.median] : null;
  const marker = !!mk || room.median || room.mean;
  const H = y0 + 26 + (both || room.both ? 48 : marker ? 32 : 0) + (o.label ? 20 : 0);
  const say = o.say || 'A dot plot' + (o.label ? ' of ' + o.label.toLowerCase() : '') + ' on a number line from ' + min + ' to ' + max + (all.length ? '. The values are ' + all.join(', ') : ', with no dots yet') +
    (both ? '. The mean is ' + fmt(o.mean) + ' and the median is ' + fmt(o.median) : mk ? '. The ' + mk[0] + ' is ' + fmt(mk[1]) : '');
  const cy = j => y0 - 2 - r - j * pitch;
  let s = '<svg class="ca-plot" viewBox="' + -PAD + ' 0 ' + (width + 2 * PAD) + ' ' + H + '" style="max-width:calc(' + ((width + 2 * PAD) / 15).toFixed(2) + 'rem * var(--ca-z, 1))" role="img" aria-label="' + say + '">';
  s += '<line class="ca-ax" x1="2" y1="' + y0 + '" x2="' + (width - 2) + '" y2="' + y0 + '"/>';
  for (let i = 0; i < n; i++) {
    const v = min + i * step, lab = !o.every || v % o.every === 0;
    s += '<line class="ca-tk" x1="' + X(v) + '" y1="' + y0 + '" x2="' + X(v) + '" y2="' + (y0 + (lab ? 5 : 3)) + '"/>' + (lab ? '<text class="ca-n" x="' + X(v) + '" y="' + (y0 + 21) + '">' + v + '</text>' : '');
  }
  Object.keys(count).forEach(v => {
    const cl = (o.cls || 'k') + (o.hot && o.hot.includes(+v) ? ' hot' : '') + (o.picked === +v ? ' sel' : '');
    for (let j = 0; j < count[v]; j++) s += '<circle class="ca-d ' + cl + '" cx="' + X(+v) + '" cy="' + cy(j) + '" r="' + r + '"/>';
  });
  if (hasOwn) s += '<circle class="ca-d b own" cx="' + X(o.own) + '" cy="' + cy(count[o.own] || 0) + '" r="' + r + '"/>';
  if (o.range && vals.length) {
    const a = X(vals[0]), b = X(vals[vals.length - 1]), tx = Math.max(34, Math.min(width - 34, (a + b) / 2));
    s += '<path class="ca-br" d="M' + a + ' 29V22H' + b + 'V29"/><text class="ca-t" x="' + tx + '" y="16">range ' + (vals[vals.length - 1] - vals[0]) + '</text>';
  }
  if (mk) {
    const x = X(mk[1]), tx = Math.max(40, Math.min(width - 40, x));
    s += '<path class="ca-mk" d="M' + x + ' ' + (y0 + 27) + 'l-6 9h12z"/><text class="ca-t" x="' + tx + '" y="' + (y0 + 52) + '">' + mk[0] + ' ' + fmt(mk[1]) + '</text>';
  }
  if (both) [['mean', o.mean], ['median', o.median]].forEach((m, row) => {
    const x = X(m[1]), y = y0 + 28 + row * 23, left = x > width - 118;
    s += '<path class="ca-mk" d="M' + x + ' ' + y + 'l-6 9h12z"/><text class="ca-t ' + (left ? 'e' : 's') + '" x="' + (x + (left ? -11 : 11)) + '" y="' + (y + 11) + '">' + m[0] + ' ' + fmt(m[1]) + '</text>';
  });
  if (o.label) s += '<text class="ca-ti" x="' + width / 2 + '" y="' + (H - 5) + '">' + o.label + '</text>';
  if (o.pick) Object.keys(count).forEach(v => {
    s += '<rect class="ca-hit" data-v="' + v + '" tabindex="0" role="button" aria-pressed="' + (o.picked === +v) + '" aria-label="' + plural(count[v], 'dot') + ' at ' + v + '" x="' + (X(+v) - W / 2) + '" y="0" width="' + W + '" height="' + (y0 + 25) + '"/>';
  });
  return s + '</svg>';
}

// makeDotPlot(host, o, ctx): a dot plot on the card. o is as for dotSvg, with:
//   name: a heading over the plot, second: { values, name, cls } a second plot on the same scale underneath,
//   pick: true: the student taps a stack of dots to choose that value (keep W at 26 or more, so each stack's button
//         is at least 24 px wide on a phone). ctx.touch(true) is called when one is chosen,
//   drag: { value, lo, hi, onMove(value) }: one more dot, blue, that the student moves along the line between lo
//         and hi (new in choosing-an-average). It is dragged, or the line is tapped where it should go, or the two
//         buttons under the plot move it a step at a time (also the keyboard path). A marker for the mean and one
//         for the median are drawn under the line and move as the dot moves (set fmt to write their values).
//         The plot does not call ctx.touch for a move: the card decides what a move unlocks, in onMove.
// Returns { values(): the values in order (with the moved dot), own(): where the moved dot is, setOwn(value),
//           picked(): the value chosen in pick mode (null for none), pick(value),
//           show(more): redraw with more options (a marker, a bracket or outlined stacks once the card is answered;
//           second: {...} is merged into the second plot's options), mark('bad' | 'good' | ''), lock() }.
function makeDotPlot(host, o, ctx) {
  const step = o.step || 1, n = Math.round((o.max - o.min) / step) + 1, W = o.W || 36;
  const vals = asc(o.values || []);
  let more = {}, locked = false, own = o.drag ? o.drag.value : null, picked = null, dragging = false;
  const wrap = h('<div class="ca-dp' + (o.second ? ' two' : '') + (o.drag ? ' drag' : '') + '" style="max-width:calc(' + ((n * W + 2 * PAD) / 15).toFixed(2) + 'rem * var(--ca-z, 1))"></div>');
  const pic = h('<div class="ca-pics"></div>');
  wrap.append(pic);
  const all = () => own === null ? vals.slice() : asc(vals.concat(own));
  function draw() {
    const one = Object.assign({}, o, more, { values: vals, second: null, drag: null });
    if (o.drag) { const st = stats(all()); Object.assign(one, { own, mean: st.mean, median: st.median }); }
    if (o.pick) Object.assign(one, { pick: !locked, picked });
    let html = (o.name ? '<p class="ca-name">' + o.name + '</p>' : '') + dotSvg(one);
    if (o.second) html += '<p class="ca-name">' + o.second.name + '</p>' + dotSvg(Object.assign({}, one, { label: o.label, cls: 'v', say: null }, o.second, more.second || {}));
    pic.innerHTML = html;
    if (bar) { bar.children[0].disabled = locked || own <= o.drag.lo; bar.children[1].disabled = locked || own >= o.drag.hi; bar.hidden = locked; }
  }
  let bar = null;
  if (o.drag) {
    const d = o.drag;
    const move = v => {
      v = Math.max(d.lo, Math.min(d.hi, v));
      if (locked || v === own) return;
      own = v; wrap.classList.remove('bad', 'good'); draw();
      if (d.onMove) d.onMove(own);
    };
    const at = e => { const b = $('svg', pic).getBoundingClientRect(); return o.min + Math.round(((e.clientX - b.left) / b.width * (n * W + 2 * PAD) - PAD) / W - 0.5) * step; };
    pic.addEventListener('pointerdown', e => { if (locked) return; e.preventDefault(); dragging = true; try { pic.setPointerCapture(e.pointerId); } catch (_) {} move(at(e)); });
    pic.addEventListener('pointermove', e => { if (dragging) move(at(e)); });
    ['pointerup', 'pointercancel'].forEach(t => pic.addEventListener(t, () => { dragging = false; }));
    bar = h('<div class="ca-bb"><button type="button" class="ca-cb" aria-label="Move the blue dot one step left">← Dot</button><button type="button" class="ca-cb" aria-label="Move the blue dot one step right">Dot →</button></div>');
    bar.children[0].onclick = () => move(own - step);
    bar.children[1].onclick = () => move(own + step);
    wrap.append(bar);
  }
  if (o.pick) {
    const choose = (t, key) => {
      const hit = t.closest && t.closest('.ca-hit');
      if (!hit || locked) return;
      picked = +hit.dataset.v; wrap.classList.remove('bad', 'good'); draw();
      if (key) { const again = pic.querySelector('.ca-hit[data-v="' + picked + '"]'); if (again) again.focus({ preventScroll: true }); }
      ctx.touch(true);
    };
    pic.addEventListener('click', e => choose(e.target, false));
    pic.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); choose(e.target, true); } });
  }
  host.append(wrap);
  draw();
  return {
    values: all, own: () => own,
    setOwn(v) { own = v; draw(); },
    picked: () => picked,
    pick(v) { picked = v; draw(); },
    show(m) { more = Object.assign({}, more, m); draw(); },
    mark(c) { wrap.classList.remove('bad', 'good'); if (c) wrap.classList.add(c); },
    lock() { locked = true; dragging = false; draw(); }
  };
}

/* ---------- the data (all made up; the numbers are in the brief's Numbers section) ---------- */
const more = (a, b) => Object.assign({}, a, b);
const money = v => '$' + (Number.isInteger(v) ? v : v.toFixed(2));
const P1 = [5, 10, 10, 15, 15, 20], OWN1 = 30, FAR1 = 60;        // weekly pocket money in dollars; the seventh value is the dot that moves
const PLOT1 = { values: P1, min: 0, max: 100, step: 5, every: 10, W: 16.5, cap: 2, fmt: money, label: 'Weekly pocket money ($)' };
const B2 = [1, 8, 9, 9, 10, 10, 11, 12];                             // books read last term
const PLOT2 = { values: B2, min: 1, max: 13, W: 26.5, label: 'Books read last term' };
const F3 = [3, 1, 8, 2, 6, 40];                                   // photos taken on Saturday
const PAY5 = [24, 25, 26, 26, 27, 28, 96];                        // pay for an hour, in dollars
const S6 = [11, 12, 13, 14, 14, 15, 16, 16, 17, 18];              // test scores out of 20
const PLOT6 = { values: S6, min: 11, max: 18, W: 40, cap: 2, label: 'Test score out of 20' };
const D7 = [14, 31, 9], N7 = ['Small', 'Medium', 'Large'];        // drinks sold, by size
const R8 = [19, 22, 84, 20, 24, 18, 23];                          // reaction times in hundredths of a second
const A10 = [11, 11, 12, 12, 13, 13, 68];                         // ages at a party; the 68 joins last
const GA = [13, 17, 17, 18, 19, 20, 22], GB = [14, 15, 15, 16, 16, 17, 33];   // 100 m times in seconds
const PLOT11 = { values: GA, min: 13, max: 33, every: 2, W: 16.5, cap: 2, name: 'Group A', second: { values: GB, name: 'Group B' } };
const PAY12 = [50, 55, 55, 60, 60, 65, 250];                      // pay for a year, in thousands of dollars
const Q13 = [16, 18, 5, 14, 19, 18];                              // quiz scores out of 20
const H14 = [152, 148, 160, 1550, 157, 149];                      // heights in cm, as entered
const two11 = extra => '<div class="ca-dp wy"><p class="ca-name">Group A</p>' + dotSvg(more(PLOT11, extra && extra.a)) + '<p class="ca-name">Group B</p>' + dotSvg(more(more(PLOT11, { values: GB, cls: 'v' }), extra && extra.b)) + '</div>';
const fitList = '<ul class="ca-fit"><li>No extreme values: the <b>mean</b> uses every value.</li><li>An outlier: the <b>median</b> stays with the middle of the group.</li><li>The most common value, or data that is not numbers: the <b>mode</b>.</li></ul>';

/* ---------- cards ---------- */
// A single-choice card, or the second part of a two-part card. q: { draw(stage, p1), keep: true (leave the stage as
// part 1 left it), items, ans, fb, win, done(pic, p1), three or one (the layout of the choices) }
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  if (!q.draw && !q.keep) stage.hidden = true;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('ca-three');
  if (q.one) ch.wrap.classList.add('ca-one');
  return {
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic, p1); },
    solve() { ch.set([q.ans]); }
  };
};
// One typed number, or one part of a two-part card. q: { draw(stage, p1), label, unit, ans, fb(v), win, done(pic, p1), recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const an = makeAnswer(ctl, q.label, ctx, '', q.unit);
  return Object.assign({
    pic,
    check() {
      const v = an.value();
      if (v === q.ans) return true;
      an.mark('bad');
      return isNaN(v) ? DIGITS : q.fb(v);
    },
    win: () => q.win,
    won() { an.mark('good'); an.lock(); if (q.done) q.done(pic, p1); },
    solve() { an.set(q.ans); }
  }, q.recap ? { recap: () => q.recap } : {});
};

const cards = [

/* 1 */ {
  prompt: 'Seven friends get these amounts of pocket money each week. Drag the blue dot far to the right. Which marker moves with it?',
  sub: 'Made-up data. One unusual value can change what “the average” says.',
  why: () => whyBox(dotSvg(more(PLOT1, { own: 100, mean: 25, median: 15 })), 22, [
    'The mean shares the total among all seven friends. Moving one value from $30 to $100 adds $70 to the total, so the mean goes up by ' + mx('70 ÷ 7 = 10') + ' dollars: from $15 to $25.',
    'The median is the 4th of the seven dots in order. The blue dot is still the largest, so the 4th dot is still the one at $15.'
  ]),
  build(stage, ctl, ctx) {
    let open = false;
    const tip = h('<p class="ca-cap">Drag the blue dot to $' + FAR1 + ' or more. You can also tap the line, or use the two buttons.</p>');
    const unlock = () => { if (open) return; open = true; ch.enable(true); tip.textContent = 'Move the dot back and forth and watch the two markers.'; };
    const p = makeDotPlot(stage, more(PLOT1, { drag: { value: OWN1, lo: 20, hi: 100, onMove: v => { if (v >= FAR1) unlock(); } } }), ctx);
    stage.append(tip);
    const ch = makeChoices(ctl, ['The mean', 'The median', 'Both move the same amount'], ctx);
    ch.wrap.classList.add('ca-three');
    ch.enable(false);
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        return s === 1 ? 'Move the dot again and watch the median marker. The median is the middle dot: the 4th of the seven, counting from the left. Has that dot moved?'
          : 'Move the dot again and watch one marker at a time. Read the dollar amount beside each marker before you move the dot and again after.';
      },
      win: () => { const far = p.own() >= FAR1, v = far ? p.own() : 100, m = (75 + v) / 7; return 'The mean. ' + (far ? 'With the blue dot at $' + v + ', the mean is ' : 'With the blue dot at $100, the mean would be ') + money(m) + (m > 20 ? ', more than six of the seven friends get' : '') + '. The median is still $15, because the middle dot has not moved.'; },
      won() { ch.mark(0, 'good'); ch.lock(); p.mark('good'); p.lock(); tip.hidden = true; },
      solve() { p.setOwn(100); unlock(); ch.set([0]); }
    };
  }
},

/* 2 */ {
  prompt: 'Eight students counted the books they read last term. One value sits far from the rest. Tap it.',
  why: () => whyBox(dotSvg(more(PLOT2, { W: 24, hot: [1] })), 21, [
    'Seven of the eight values are between 8 and 12, and each is no more than 1 from the next.',
    'The next value below 8 is 1, a gap of ' + mx('8 − 1 = 7') + '. A value that stands this far from the rest is called an outlier. It can be far below the rest as well as far above.'
  ]),
  build(stage, ctl, ctx) {
    const p = makeDotPlot(stage, more(PLOT2, { pick: true }), ctx);
    return {
      check() {
        const v = p.picked();
        if (v === 1) return true;
        p.mark('bad');
        return v === 12 ? '12 is the largest value, but it is only 1 away from 11. Look for a dot with a wide gap between it and every other dot.'
          : v === 9 || v === 10 ? 'Two students read ' + v + ' books, so that stack is taller. A tall stack is a common value. Look for a value that is far from the others along the line.'
          : v === 8 ? '8 is the smallest value in the main group, but it is only 1 away from 9. Look for a dot with a wide gap between it and every other dot.'
          : 'That dot has others close beside it. Look for a dot with a wide gap between it and every other dot.';
      },
      win: () => '1 book. The other seven values are all between 8 and 12, and then there is a gap of 7.',
      won() { p.mark('good'); p.lock(); p.show({ hot: [1] }); },
      solve() { p.pick(1); }
    };
  }
},

/* 3 */ {
  prompt: 'Six friends counted the photos they took on Saturday: 3, 1, 8, 2, 6 and 40. What is the mean?',
  why: () => whyBox(cardsPic(F3, { cap: 'Six values that add to 60' }), 15, [
    'Add the six values: ' + mx('3 + 1 + 8 + 2 + 6 + 40 = 60') + '. Divide by how many there are: ' + mx('60 ÷ 6 = 10') + ' photos.',
    'Five of the six friends took fewer than 10 photos. The 40 is two-thirds of the whole total.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic(F3, { cap: 'Photos taken by each friend.' }))); },
    label: 'Mean', unit: 'photos', ans: 10,
    fb: v => v === 60 ? 'That is the total number of photos. The mean is the equal share: one more step.'
      : v === 12 ? 'You shared the 60 photos among 5, but there are six friends. The friend who took 40 counts as one of them.'
      : v === 4 ? 'That is the mean of the five smaller values. For this part every value counts, the large one too.'
      : v === 6 ? 'That is the number of friends. Add the six values, then share the total among the six.'
      : v === 4.5 ? 'That is the median, halfway between the two middle values. The mean uses every value: add them all, then share the total equally.'
      : 'Add the six values first. Then share that total equally among the six friends.',
    win: '10 photos. The total is 60, and ' + mx('60 ÷ 6 = 10') + '. Five of the six friends took fewer than that.',
    recap: 'The mean of 3, 1, 8, 2, 6 and 40 is 10 photos.'
  }),
  then: {
    prompt: 'Now leave out the 40. What is the mean of the other five values?',
    why: () => whyBox(cardsPic(F3, { out: [5], cap: 'Five values that add to 20' }), 15, [
      'Without the 40 the total is ' + mx('60 − 40 = 20') + ', and it is shared among 5 values: ' + mx('20 ÷ 5 = 4') + ' photos.',
      'One value out of six moved the mean from 4 to 10. The mean uses every value, so one very large value pulls it a long way.'
    ]),
    build: typed({
      draw(stage) { stage.replaceChildren(h(cardsPic(F3, { out: [5], cap: 'Photos taken by each friend, with the 40 left out.' }))); },
      label: 'Mean without the 40', unit: 'photos', ans: 4,
      fb: v => v === 20 ? 'That is the total of the five values. Share it equally among the five.'
        : v === 10 ? 'That is the mean of all six values. Take the 40 out of the total, and remember there is one fewer value to share among.'
        : v === 12 ? 'You shared all 60 photos among five friends. When the 40 is left out, its photos leave the total as well.'
        : v === 5 ? 'That is the number of values left. Add the five values, then share that total among them.'
        : v === 3 ? 'That is the median of the five values. The mean uses every one of them: add, then share.'
        : v > 3.3 && v < 3.4 ? 'The total, 20, is right, but only five values are left to share it among.'
        : 'Add the five values that are left. Then share that total equally among the five.',
      win: '4 photos: ' + mx('20 ÷ 5 = 4') + '. One value out of six moved the mean from 4 to 10.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A value far from the rest of the data is called an <b>outlier</b>. An outlier pulls the mean towards it. The median moves far less, and often not at all.',
  sub: 'With the 40, the mean of the photos is 10 and the median is 4.5. Without it, the mean is 4 and the median is 3.',
  show(stage) { stage.append(h(cardsPic(asc(F3), { hi: { 5: 'ring' }, cap: 'The photos in order. The outlier is 40.' }))); }
},

/* 5 */ {
  prompt: 'At a small bakery, six workers and the owner are paid these amounts for each hour. Which measure best describes a typical worker’s pay?',
  why: () => whyBox(cardsPic(PAY5, { money: true, hi: { 6: 'ring' }, cap: 'The owner’s $96 is an outlier' }), 17, [
    'The mean is ' + mx('252 ÷ 7 = 36') + ' dollars, which is more than any of the six workers is paid. The owner’s $96 pulls it up.',
    'The median is the 4th of the seven values in order, $26. It sits in the middle of the workers’ pay, so it describes a typical worker better.'
  ]),
  build: choice({
    draw(stage) { stage.append(h(cardsPic(PAY5, { money: true, cap: 'Pay for one hour. The last amount is the owner’s.' }))); },
    items: ['The mean, $36', 'The median, $26', 'The range, $72'], ans: 1, three: true,
    fb: ['Compare $36 with what each worker is paid. How many of the six workers earn that much? Think about what the owner’s $96 does to the total.', ,
      'The range is the gap between the highest pay and the lowest. It tells you how spread out the pay is, not what a typical worker gets.'],
    win: 'The median, $26. The mean, $36, is more than every worker is paid, because the owner’s $96 pulls it up.'
  })
},

/* 6 */ {
  prompt: 'Ten students’ test scores out of 20 have no extreme values. How do the mean and the median compare?',
  sub: 'You can judge by eye: the mean is the balance point of the dots, and the median is the middle of them.',
  why: () => whyBox(dotSvg(more(PLOT6, { W: 36, mean: 14.6, median: 14.5 })), 19, [
    'The mean is ' + mx('146 ÷ 10 = 14.6') + '. The median is halfway between the 5th and 6th scores, 14 and 15, which is 14.5.',
    'No score is far from the rest, so nothing pulls the mean away from the middle. Here the mean is a good summary, and it uses every score.'
  ]),
  build: choice({
    draw(stage) { return makeDotPlot(stage, more(PLOT6, { room: { both: true } }), null); },
    items: ['The mean is much higher', 'The median is much higher', 'They are almost the same'], ans: 2, three: true,
    fb: ['For the mean to be much higher than the median, a value far above the rest would have to pull it up. Look along the line for one.',
      'For the median to be much higher than the mean, a value far below the rest would have to pull the mean down. Look along the line for one.'],
    win: 'They are almost the same: the mean is 14.6 and the median is 14.5. With no extreme values, nothing pulls the mean away from the middle.',
    done(p) { p.show({ mean: 14.6, median: 14.5 }); }
  })
},

/* 7 */ {
  prompt: 'A canteen records the size of every drink it sells: small, medium or large. It wants to report the size it sold most often. Which measure is that?',
  why: () => whyBox(cardsPic(D7, { names: N7, hi: { 1: 'ring' }, cap: 'Drinks sold, by size' }), 12, [
    'Medium was sold 31 times, more than small (14) or large (9). The most common value is the mode, so the mode is medium.',
    'The sizes are words, not numbers. They cannot be added and shared out, so there is no mean size.'
  ]),
  build: choice({
    draw(stage) { stage.append(h(cardsPic(D7, { names: N7, cap: 'Drinks sold in one day, by size.' }))); },
    items: ['The mean', 'The median', 'The mode'], ans: 2, three: true,
    fb: ['To find a mean you add the values and divide. Small, medium and large are words, so they cannot be added. Which measure only needs you to count how often each value appears?',
      'The median is the middle value when the data is in order. The canteen is asking a different question: which size was sold more times than any other?'],
    win: 'The mode: the value that appears most often. Medium was sold 31 times, so the mode is medium.'
  })
},

/* 8 */ {
  prompt: 'In a science experiment, Mia taps a screen as soon as it flashes. She does it seven times. One trial does not fit with the others. Tap it.',
  sub: 'Made-up data: her reaction times in hundredths of a second.',
  why: () => whyBox(cardsPic(R8, { hi: { 2: 'ring' }, cap: 'Reaction times in hundredths of a second' }), 17, [
    'Six of the times are between 18 and 24 hundredths of a second.',
    'The other one is 84, which is 60 more than the next longest and four times a typical trial. It is an outlier.'
  ]),
  build(stage, ctl, ctx) {
    const tc = makeTapCards(stage, R8, ctx, { cap: 'Reaction times in hundredths of a second, in the order of the trials.' });
    return {
      pic: tc,
      check() {
        const v = tc.value();
        if (v === 84) return true;
        tc.mark('bad');
        return v === 24 ? '24 is the longest of the ordinary trials, but it is only 1 more than 23. Look for a time that is many times longer than the others.'
          : v === 18 ? '18 is the shortest time, but it is only 1 less than 19. Look for a time that is a long way from all the others.'
          : 'That time has others close to it. Look for a time that is a long way from all the others.';
      },
      win: () => '84. The other six times are between 18 and 24, and 84 is four times as long as a typical one.',
      won() { tc.mark('good'); tc.lock(); },
      solve() { tc.set(2); },
      recap: () => 'One trial, 84 hundredths of a second, is far from the other six.'
    };
  },
  then: {
    prompt: 'What should Mia do with the 84?',
    why: () => whyBox(cardsPic(R8, { hi: { 2: 'ring' }, cap: 'Mean 30 with the 84, and 21 without it' }), 17, [
      'With the 84 the mean is ' + mx('210 ÷ 7 = 30') + ', longer than six of her seven trials. Without it the mean is ' + mx('126 ÷ 6 = 21') + '.',
      'If she looked away or the screen froze, the trial was not a fair test and can be repeated. If nothing went wrong, it is real data. Either way, reporting both means lets a reader see what the 84 does.'
    ]),
    build: choice({
      keep: true,
      items: ['Always delete it', 'Check how it was measured, and report the results with and without it', 'Keep it and say nothing'], ans: 1, one: true,
      fb: ['Deleting it hides something that happened. It may be a mistake, or it may be a real slow reaction. What could Mia do to find out which?', ,
        'With the 84 the mean is 30 hundredths of a second, longer than six of her seven trials. A reader who sees only that would get the wrong idea of a typical trial.'],
      win: 'Ask where it came from first, then show both. The mean is 30 with the 84 and 21 without it, so a reader can see what one trial does.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Choose the measure that <b>fits the data and the question</b>.',
  sub: 'Before you report an average, look for values far from the rest.',
  show(stage) { stage.append(h(fitList)); }
},

/* 10 */ {
  prompt: 'Six friends aged 11 to 13 are at a party. Then a grandmother aged 68 joins them. What happens to the mean, the median and the range of the ages?',
  why: () => whyBox(cardsPic(A10, { hi: { 6: 'ring' }, cap: 'Seven ages that add to 140' }), 17, [
    'The mean goes from ' + mx('72 ÷ 6 = 12') + ' to ' + mx('140 ÷ 7 = 20') + '. The range goes from ' + mx('13 − 11 = 2') + ' to ' + mx('68 − 11 = 57') + '.',
    'The median was halfway between the 3rd and 4th ages, 12 and 12. Now it is the 4th of seven ages, which is still 12.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(cardsPic(A10, { hi: { 6: 'ring' }, cap: 'The ages at the party. The 68 is the one who joins.' })));
    const pk = makePick(ctl, [
      { lab: 'The mean', ans: 0, why: [, 'The total of the ages goes from 72 to 140, and it is shared among only one more person. Can each equal share stay about the same?',
        'The new age is larger than all the others, so it adds more to the total than an equal share would. Which way does that push the mean?'] },
      { lab: 'The median', ans: 1, why: ['Find the middle of the six ages, then the middle of the seven. Put the seven in order and count to the 4th.', ,
        'Find the middle of the six ages, then the middle of the seven. Put the seven in order and count to the 4th.'] },
      { lab: 'The range', ans: 0, why: [, 'The range is the largest value take away the smallest. What is the largest age now?',
        'The range is the largest value take away the smallest. What is the largest age now?'] }
    ], ['Goes up', 'About the same', 'Goes down'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'The mean goes up from 12 to 20 and the range goes up from 2 to 57. The median is 12 before and after.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 11 */ {
  prompt: 'Two groups of seven students ran 100 m. Group B’s times include an outlier. Using the medians, which group is typically faster?',
  sub: 'Made-up data: times in seconds. A shorter time is a faster run.',
  why: () => whyBox(two11({ a: { median: 18 }, b: { median: 16 } }), 22, [
    'The median is the 4th of the seven times: 18 seconds for Group A and 16 seconds for Group B. A typical runner in Group B is 2 seconds faster.',
    'Both groups have a mean of ' + mx('126 ÷ 7 = 18') + ' seconds. The one time of 33 seconds pulls Group B’s mean up, and that hides how fast the other six were.'
  ]),
  build: choice({
    draw(stage) { return makeDotPlot(stage, more(PLOT11, { room: { median: true } }), null); },
    items: ['Group A', 'Group B', 'They are the same'], ans: 1, three: true,
    fb: ['Group A has the fastest runner, and Group B has the slowest, but each of those is one runner out of seven. Find the 4th dot from the left in each group, and remember that a shorter time is faster.', ,
      'The two means are the same, 18 seconds each. This question asks about the medians: find the 4th dot from the left in each group.'],
    win: 'Group B. Its median is 16 seconds and Group A’s is 18 seconds. The means are both 18 seconds, because the 33 pulls Group B’s mean up.',
    done(p) { p.show({ median: 18, second: { median: 16 } }); }
  })
},

/* 12 */ {
  prompt: 'A job ad says “Our average pay is $85,000 a year.” Seven people work there. Which summary is fairest to someone reading the ad?',
  sub: '“Average” can mean the mean, the median or the mode. The ad does not say which one it used.',
  why: () => whyBox(cardsPic(PAY12, { hi: { 6: 'ring' }, cap: 'Pay in thousands of dollars' }), 17, [
    'The ad used the mean: ' + mx('595 ÷ 7 = 85') + ' thousand dollars. It is true, but six of the seven people are paid less than that.',
    'The median is the 4th of the seven values, $60,000. A new worker is far more likely to be paid about $60,000 than $85,000.'
  ]),
  build: choice({
    draw(stage) { stage.append(h(cardsPic(PAY12, { cap: 'Pay for a year, in thousands of dollars.' }))); },
    items: ['The highest value, $250,000', 'The mean, $85,000', 'The median, $60,000'], ans: 2, three: true,
    fb: ['Only one of the seven people is paid $250,000. A fair summary tells a reader what a typical person there is paid.',
      'The ad’s figure is the mean, and it is worked out correctly. But count how many of the seven people are paid $85,000 or more. What is pulling the mean up?'],
    win: 'The median, $60,000. The mean, $85,000, is higher than six of the seven pays, because one pay of $250,000 pulls it up.'
  })
},

/* 13 */ {
  prompt: 'Six students’ quiz scores out of 20 are 16, 18, 5, 14, 19 and 18. The 5 is an outlier, and it is a real score. What is the mean of all six?',
  why: () => whyBox(cardsPic(Q13, { hi: { 2: 'ring' }, cap: 'Six scores that add to 90' }), 15, [
    'Add all six scores: ' + mx('16 + 18 + 5 + 14 + 19 + 18 = 90') + '. Divide by 6: ' + mx('90 ÷ 6 = 15') + ' marks.',
    'Without the 5, the mean of the other five is ' + mx('85 ÷ 5 = 17') + '. An outlier can be a small value too, and then it pulls the mean down.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic(Q13, { cap: 'Quiz scores out of 20.' }))); },
    label: 'Mean', unit: 'marks', ans: 15,
    fb: v => v === 17 ? 'That is the mean of the five higher scores (and it is also the median of all six). The 5 is a real score, and the question asks for the mean of all six.'
      : v === 90 ? 'That is the total of the six scores. Share it equally among the six students.'
      : v === 18 ? '18 is the most common score, and it is also what you get by sharing the total among 5. The mean shares the total among all six scores: the 5 counts as one of them.'
      : v === 6 ? 'That is the number of scores. Add the six scores, then share the total among the six.'
      : v === 12 ? 'That is halfway between the lowest score and the highest. The mean uses all six scores: add them, then share the total equally.'
      : 'Add all six scores, including the 5. Then share that total equally among the six students.',
    win: '15 marks: ' + mx('90 ÷ 6 = 15') + '. Without the 5 the mean would be ' + mx('85 ÷ 5 = 17') + ', so one low score pulls the mean down by 2 marks.'
  })
},

/* 14 */ {
  prompt: 'A class types its heights into a spreadsheet, in centimetres. One entry is ten times the size of the others. What is it most likely to be?',
  why: () => whyBox(cardsPic(H14, { hi: { 3: 'ring' }, cap: 'Heights in centimetres, as entered' }), 17, [
    '1550 cm is 15.5 metres, about as tall as a five-storey building. Nobody is that tall, so the entry cannot be right.',
    'It is ten times 155, so the most likely story is a height of 155 cm typed with an extra 0. The class should check the record, or measure again, and correct it.'
  ]),
  build: choice({
    draw(stage) { stage.append(h(cardsPic(H14, { cap: 'Heights in centimetres, as entered.' }))); },
    items: ['A real outlier to report as it is', 'A recording error to check and correct', 'The mode'], ans: 1, one: true,
    fb: ['Change 1550 cm into metres. Could a student be that tall? Think about what might have happened when the height was typed in.', ,
      'The mode is the value that appears most often. Count how many times 1550 appears.'],
    win: 'A recording error. 1550 cm is 15.5 metres, which no person can be. It is most likely 155 typed with an extra 0, so the class checks and corrects it.'
  })
},

/* 15 */ {
  prompt: 'Three students talk about averages. Agree or disagree with each one.',
  why: () => whyBox(cardsPic(PAY5, { money: true, hi: { 6: 'ring' }, cap: 'The bakery: mean $36, median $26' }), 17, [
    'Ava: at the bakery the mean was $36, more than every worker was paid, and the median, $26, was the better summary. Ben: the owner’s $96 lifted the mean from $26 to $36 and left the median at $26.',
    'Cam: the 1550 cm height was an error to correct, but the quiz score of 5 was real and stayed in. Ask where an unusual value came from before deciding.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“The mean is always the best average to report.”', agree: false,
        hint: 'Think of the bakery. Was $36 an hour a good picture of a worker’s pay?', why: 'With an outlier in the data, the median describes a typical value better than the mean.' },
      { who: who[1], say: '“An outlier changes the mean more than it changes the median.”', agree: true,
        hint: 'Think of the blue dot on the pocket money plot. Which marker followed it?', why: 'The mean uses every value, so an outlier pulls it. The median only depends on the middle of the order.' },
      { who: who[2], say: '“An unusual value should always be deleted.”', agree: false,
        hint: 'Think of the quiz score of 5 and the height of 1550 cm. Were they dealt with in the same way?', why: 'An error is checked and corrected. A real value stays, and you can report the results with and without it.' }
    ], ctx);
    $('.claims', ctl).classList.add('ca-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. The best average depends on the data and the question, and an unusual value is looked into before anything is done with it.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'One unusual value'], [4, 'Which average fits?'], [9, 'What an outlier changes']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Choose the average that fits the data.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap ca-recap">' +
    '<li><span>An outlier pulls the mean towards it and hardly moves the median.</span></li>' +
    '<li><span>Use the mean for data with no extreme values, the median when there are some, and the mode for the most common value.</span></li>' +
    '<li><span>Ask where an unusual value came from before deciding what to do with it.</span></li>' +
    '<li><span>Say which average you used.</span></li></ul>'));
}
