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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cv-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="6">' + (unit ? '<span class="cv-unit">' + unit + '</span>' : '') + '</span></div>');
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
const whyBox = (pic, width, lines) => '<div class="cv-wy"><div class="cv-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cv-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// One choice per row (from index-laws). rows: [{ lab, ans, why: [feedback for each option when it is picked and wrong] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="cv-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="cv-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
  return '<div class="cv-cw"><div class="cv-cards" role="img" aria-label="' + say + '">' + values.map((v, i) =>
    '<span class="cv-cell"><span class="cv-card' + (out.includes(i) ? ' x' : '') + (o.hi && o.hi[i] ? ' ' + o.hi[i] : '') + '">' + cardIn(v, o) + '</span>' +
    (o.names ? '<span class="cv-nm">' + o.names[i] + '</span>' : '') + '</span>').join('') + '</div>' +
    (o.cap ? '<p class="cv-cap">' + o.cap + '</p>' : '') + '</div>';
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
  let s = '<svg class="cv-plot" viewBox="' + -PAD + ' 0 ' + (width + 2 * PAD) + ' ' + H + '" style="max-width:calc(' + ((width + 2 * PAD) / 15).toFixed(2) + 'rem * var(--cv-z, 1))" role="img" aria-label="' + say + '">';
  s += '<line class="cv-ax" x1="2" y1="' + y0 + '" x2="' + (width - 2) + '" y2="' + y0 + '"/>';
  for (let i = 0; i < n; i++) {
    const v = min + i * step, lab = !o.every || v % o.every === 0;
    s += '<line class="cv-tk" x1="' + X(v) + '" y1="' + y0 + '" x2="' + X(v) + '" y2="' + (y0 + (lab ? 5 : 3)) + '"/>' + (lab ? '<text class="cv-n" x="' + X(v) + '" y="' + (y0 + 21) + '">' + v + '</text>' : '');
  }
  Object.keys(count).forEach(v => {
    const cl = (o.cls || 'k') + (o.hot && o.hot.includes(+v) ? ' hot' : '') + (o.picked === +v ? ' sel' : '');
    for (let j = 0; j < count[v]; j++) s += '<circle class="cv-d ' + cl + '" cx="' + X(+v) + '" cy="' + cy(j) + '" r="' + r + '"/>';
  });
  if (hasOwn) s += '<circle class="cv-d b own" cx="' + X(o.own) + '" cy="' + cy(count[o.own] || 0) + '" r="' + r + '"/>';
  if (o.range && vals.length) {
    const a = X(vals[0]), b = X(vals[vals.length - 1]), tx = Math.max(34, Math.min(width - 34, (a + b) / 2));
    s += '<path class="cv-br" d="M' + a + ' 29V22H' + b + 'V29"/><text class="cv-t" x="' + tx + '" y="16">range ' + (vals[vals.length - 1] - vals[0]) + '</text>';
  }
  if (mk) {
    const x = X(mk[1]), tx = Math.max(40, Math.min(width - 40, x));
    s += '<path class="cv-mk" d="M' + x + ' ' + (y0 + 27) + 'l-6 9h12z"/><text class="cv-t" x="' + tx + '" y="' + (y0 + 52) + '">' + mk[0] + ' ' + fmt(mk[1]) + '</text>';
  }
  if (both) [['mean', o.mean], ['median', o.median]].forEach((m, row) => {
    const x = X(m[1]), y = y0 + 28 + row * 23, left = x > width - 118;
    s += '<path class="cv-mk" d="M' + x + ' ' + y + 'l-6 9h12z"/><text class="cv-t ' + (left ? 'e' : 's') + '" x="' + (x + (left ? -11 : 11)) + '" y="' + (y + 11) + '">' + m[0] + ' ' + fmt(m[1]) + '</text>';
  });
  if (o.label) s += '<text class="cv-ti" x="' + width / 2 + '" y="' + (H - 5) + '">' + o.label + '</text>';
  if (o.pick) Object.keys(count).forEach(v => {
    s += '<rect class="cv-hit" data-v="' + v + '" tabindex="0" role="button" aria-pressed="' + (o.picked === +v) + '" aria-label="' + plural(count[v], 'dot') + ' at ' + v + '" x="' + (X(+v) - W / 2) + '" y="0" width="' + W + '" height="' + (y0 + 25) + '"/>';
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
  const wrap = h('<div class="cv-dp' + (o.second ? ' two' : '') + (o.drag ? ' drag' : '') + '" style="max-width:calc(' + ((n * W + 2 * PAD) / 15).toFixed(2) + 'rem * var(--cv-z, 1))"></div>');
  const pic = h('<div class="cv-pics"></div>');
  wrap.append(pic);
  const all = () => own === null ? vals.slice() : asc(vals.concat(own));
  function draw() {
    const one = Object.assign({}, o, more, { values: vals, second: null, drag: null });
    if (o.drag) { const st = stats(all()); Object.assign(one, { own, mean: st.mean, median: st.median }); }
    if (o.pick) Object.assign(one, { pick: !locked, picked });
    let html = (o.name ? '<p class="cv-name">' + o.name + '</p>' : '') + dotSvg(one);
    if (o.second) html += '<p class="cv-name">' + o.second.name + '</p>' + dotSvg(Object.assign({}, one, { label: o.label, cls: 'v', say: null }, o.second, more.second || {}));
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
    bar = h('<div class="cv-bb"><button type="button" class="cv-cb" aria-label="Move the blue dot one step left">← Dot</button><button type="button" class="cv-cb" aria-label="Move the blue dot one step right">Dot →</button></div>');
    bar.children[0].onclick = () => move(own - step);
    bar.children[1].onclick = () => move(own + step);
    wrap.append(bar);
  }
  if (o.pick) {
    const choose = (t, key) => {
      const hit = t.closest && t.closest('.cv-hit');
      if (!hit || locked) return;
      picked = +hit.dataset.v; wrap.classList.remove('bad', 'good'); draw();
      if (key) { const again = pic.querySelector('.cv-hit[data-v="' + picked + '"]'); if (again) again.focus({ preventScroll: true }); }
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

// Two or more typed numbers, one under the other. rows: [{ label, unit }]
function makeBoxes(host, rows, ctx) {
  const grid = h('<div class="answer cv-boxes">' + rows.map((r, i) => '<label for="ans' + i + '">' + r.label + '</label><span class="cv-box"><input id="ans' + i + '" type="text" inputmode="decimal" autocomplete="off" maxlength="6">' +
    (r.unit ? '<span class="cv-unit">' + r.unit + '</span>' : '') + '</span>').join('') + '</div>');
  const inps = [...grid.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inps.forEach(x => x.classList.remove('bad', 'good')); ctx.touch(inps.every(x => x.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(grid);
  return {
    values: () => inps.map(inp => { const v = inp.value.trim(); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? +v : NaN; }),
    mark: (i, c) => inps[i].classList.add(c),
    set: a => a.forEach((v, i) => { inps[i].value = v; }),
    lock: () => inps.forEach(inp => { inp.disabled = true; })
  };
}


/* ---------- the data (all made up; none is used in the three lessons; the numbers are in the brief's Numbers section) ---------- */
const more = (a, b) => Object.assign({}, a, b);
const MMR = 'median-mode-and-range', MEAN = 'the-mean', CHO = 'choosing-an-average';
const R1 = [34, 21, 59, 38, 30, 12, 27];                          // minutes of reading, as given
const K2 = [12, 5, 16, 8, 4];                                     // kilometres cycled
const W3 = [4, 5, 5, 6, 7, 7, 7, 16];                             // glasses of water
const PLOT3 = { values: W3, min: 4, max: 16, W: 26.5, label: 'Glasses of water yesterday' };
const G4 = [5, 0, 2, 9, 1, 7];                                    // goals in six futsal games
const B5 = [2, 3, 3, 5, 6, 8, 8, 8, 8, 11];                       // points scored by ten players
const PLOT5 = { values: B5, min: 2, max: 11, W: 34, label: 'Points scored' };
const H6 = [420, 450, 460, 480, 500, 510, 960];                   // house prices in thousands of dollars
const P7 = [4, 7, 11, 13, 19, 21, 26, 38];                        // runs in eight innings, in order
const M8 = [6, 15, 8];                                            // parcels in kg; the fourth makes the mean 10
const D9 = [8, 9, 10, 10, 11, 12, 66];                            // dogs in kg; the 66 joins last
const num = v => String(+v.toFixed(2));

/* ---------- questions ---------- */
// One typed number. q: { draw(stage), label, unit, ans, fb(v), win, done(pic) }
const typed = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const an = makeAnswer(ctl, q.label, ctx, '', q.unit);
  return {
    check() {
      const v = an.value();
      if (v === q.ans) return true;
      an.mark('bad');
      return isNaN(v) ? DIGITS : q.fb(v);
    },
    win: () => q.win,
    won() { an.mark('good'); an.lock(); if (q.done) q.done(pic); },
    solve() { an.set(q.ans); }
  };
};

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Averages and spread',
  sub: 'There are 9 questions, mixed from the lessons “Median, mode and range”, “The mean” and “Outliers and choosing an average”. Read which measure each one asks for. All the data is made up. After two tries, the check shows the answer and moves on.'
},

/* 1: the median of seven values that are not in order (the middle of the list as given) */ {
  from: MMR,
  prompt: 'Seven students wrote down how many minutes they read for last night: 34, 21, 59, 38, 30, 12 and 27. What is the median?',
  why: () => whyBox(cardsPic(asc(R1), { hi: { 3: 'ring' }, cap: 'The seven times in order' }), 17, [
    'Put the values in order first: 12, 21, 27, 30, 34, 38, 59.',
    'The median is the 4th of the seven, 30. Three values are below it and three are above. In the list as it was given, the 4th value was 38, which is not the middle of the data.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic(R1, { cap: 'Minutes of reading, in the order they were written down.' }))); },
    label: 'Median', unit: 'minutes', ans: 30,
    fb: v => v === 38 ? 'That is the middle card of the row as it was written down. The median is the middle value of the data, so what has to be done to the values first?'
      : v === 27 || v === 34 ? 'Close: that value is next to the middle one. With seven values in order, three are below the median and three are above it.'
      : v === 4 ? 'The median is the 4th value once they are in order. The answer is that value, not its place.'
      : v === 7 ? 'That is the number of values. The median is the value in the middle when they are in order.'
      : v === 35.5 ? 'That is halfway between the smallest value and the largest. The median is the middle one of the seven values in order.'
      : v === 47 ? 'That is the range: the largest value take away the smallest. The median is the middle value when the seven are in order.'
      : 'Put the seven values in order, from smallest to largest. Then find the one with as many values below it as above it.',
    win: '30 minutes. In order the values are 12, 21, 27, 30, 34, 38 and 59, and 30 is the 4th of the seven.'
  })
},

/* 2: the mean of five values */ {
  from: MEAN,
  prompt: 'Zoe cycled 12, 5, 16, 8 and 4 kilometres on five days. What is the mean distance per day?',
  why: () => whyBox(cardsPic([9, 9, 9, 9, 9], { cap: 'The 45 km, shared equally over five days' }), 15, [
    'Add the values: ' + mx('12 + 5 + 16 + 8 + 4 = 45') + ' kilometres.',
    'Divide by how many values there are: ' + mx('45 ÷ 5 = 9') + ' kilometres. She did not ride 9 km on any day: the mean need not be one of the values.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic(K2, { cap: 'Kilometres cycled on each day.' }))); },
    label: 'Mean', unit: 'km', ans: 9,
    fb: v => v === 45 ? 'That is the total distance. The mean is the equal share for each day.'
      : v === 8 ? 'That is the median, the middle value when the five are in order. The mean uses every value: add them all, then share the total equally.'
      : v === 5 ? 'That is the number of days, and one of the distances. Add the five distances, then share the total among the five days.'
      : v === 10 ? 'That is halfway between the shortest ride and the longest. The mean uses all five rides: add them, then share the total equally.'
      : v === 11.25 ? 'The total, 45, is right, but it is shared among five days, not four.'
      : 'Add the five distances first. Then share that total equally among the five days.',
    win: '9 kilometres. The total is 45 km, and ' + mx('45 ÷ 5 = 9') + '.'
  })
},

/* 3: tap the outlier on a dot plot (the tallest stack is the mode, not the outlier) */ {
  from: CHO,
  prompt: 'Eight students counted the glasses of water they drank yesterday. Tap the outlier.',
  why: () => whyBox(dotSvg(more(PLOT3, { W: 24, hot: [16] })), 21, [
    'Seven of the eight values are between 4 and 7, and each is no more than 1 from the next.',
    'The next value after 7 is 16, a gap of ' + mx('16 − 7 = 9') + '. An outlier is a value far from the rest. The tall stack at 7 is the most common value, the mode.'
  ]),
  build(stage, ctl, ctx) {
    const p = makeDotPlot(stage, more(PLOT3, { pick: true }), ctx);
    return {
      check() {
        const v = p.picked();
        if (v === 16) return true;
        p.mark('bad');
        return v === 7 ? 'Three students drank 7 glasses, so that stack is the tallest. A tall stack is a common value. An outlier is a value that is far from the others along the line.'
          : v === 4 ? '4 is the smallest value, but it is only 1 away from 5. An outlier has a wide gap between it and every other value.'
          : 'That value has others close beside it. An outlier has a wide gap between it and every other value.';
      },
      win: () => '16 glasses. The other seven values are all between 4 and 7, and then there is a gap of 9.',
      won() { p.mark('good'); p.lock(); p.show({ hot: [16] }); },
      solve() { p.pick(16); }
    };
  }
},

/* 4: the mean when one value is 0 (dividing by 5) */ {
  from: MEAN,
  prompt: 'A futsal team scored 5, 0, 2, 9, 1 and 7 goals in its six games. What is the mean number of goals in a game?',
  why: () => whyBox(cardsPic(G4, { hi: { 1: 'ring' }, cap: 'Six games, 24 goals' }), 15, [
    'The team scored ' + mx('5 + 0 + 2 + 9 + 1 + 7 = 24') + ' goals in 6 games, so the mean is ' + mx('24 ÷ 6 = 4') + ' goals.',
    'The game with 0 goals adds nothing to the total, but it is still a game. Leaving it out gives ' + mx('24 ÷ 5 = 4.8') + ', the mean of only five of the games.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic(G4, { cap: 'Goals in each game.' }))); },
    label: 'Mean', unit: 'goals', ans: 4,
    fb: v => v === 4.8 ? 'You shared the goals among 5 games, but the team played 6. Is a game with no goals still a game?'
      : v === 24 ? 'That is the total number of goals. The mean is the equal share for each game.'
      : v === 6 ? 'That is the number of games. Add the goals, then share them equally among the games.'
      : v === 3.5 ? 'That is the median, halfway between the two middle values. The mean is the equal share: add the goals, then divide by the number of games.'
      : v === 4.5 ? 'That is halfway between the lowest score and the highest. The mean uses all six games: add the goals, then share them equally.'
      : 'Add the goals, then share them equally among all the games the team played.',
    win: '4 goals. The team scored 24 goals in 6 games, and ' + mx('24 ÷ 6 = 4') + '. The game with 0 goals counts as one of the six.'
  })
},

/* 5: the mode and the range from a dot plot (the mode is a value, not the height of the stack) */ {
  from: MMR,
  prompt: 'This dot plot shows the points that ten players scored in a basketball game. Find the mode and the range.',
  why: () => whyBox(dotSvg(more(PLOT5, { W: 30, hot: [8], range: true })), 20, [
    'The tallest stack is above 8: four players scored 8 points. The mode is the value, 8, not the number of dots in the stack.',
    'The largest value is 11 and the smallest is 2, so the range is ' + mx('11 − 2 = 9') + '.'
  ]),
  build(stage, ctl, ctx) {
    const p = makeDotPlot(stage, more(PLOT5, { room: { range: true } }), null);
    const bx = makeBoxes(ctl, [{ label: 'Mode', unit: 'points' }, { label: 'Range', unit: 'points' }], ctx);
    return {
      check() {
        const v = bx.values(), okM = v[0] === 8, okR = v[1] === 9;
        if (okM && okR) return true;
        if (!okM) bx.mark(0, 'bad');
        if (!okR) bx.mark(1, 'bad');
        if (isNaN(v[0]) || isNaN(v[1])) return DIGITS;
        if (v[0] === 9 && v[1] === 8) return 'Check which measure is which. The mode is the value that appears most often. The range is the largest value take away the smallest.';
        const mode = v[0] === 4 ? 'For the mode, 4 is the number of dots in the tallest stack. The mode is the value those dots sit above.'
          : v[0] === 7 ? 'For the mode, 7 is the median, halfway between the two middle dots. The mode is the value that appears most often.'
          : v[0] === 11 ? 'For the mode, 11 is the largest value, and only one player scored it. The mode is the value with the most dots above it.'
          : 'For the mode, look for the value with the most dots above it.';
        const range = v[1] === 11 ? 'For the range, 11 is the largest value. The range is how far the largest value is above the smallest.'
          : v[1] === 10 ? 'For the range, 10 is how many numbers are on the line, and how many players there are. The range is the largest value take away the smallest.'
          : v[1] === 13 ? 'For the range, you added the largest and smallest values. The range is the gap between them, so take one away from the other.'
          : 'For the range, find the largest value and the smallest value, then the gap between them.';
        return okM ? 'The mode is right. ' + range : okR ? 'The range is right. ' + mode : mode + ' ' + range;
      },
      win: () => 'The mode is 8, because four players scored 8 points. The range is ' + mx('11 − 2 = 9') + '.',
      won() { bx.mark(0, 'good'); bx.mark(1, 'good'); bx.lock(); p.show({ hot: [8], range: true }); },
      solve() { bx.set([8, 9]); }
    };
  }
},

/* 6: which average for data with an outlier (the mean is not always the best average) */ {
  from: CHO,
  prompt: 'Seven houses in a street sold for these prices. Which of these best describes the price of a typical house in the street?',
  why: () => whyBox(cardsPic(H6, { hi: { 6: 'ring' }, cap: 'Prices in thousands of dollars' }), 17, [
    'The mean is ' + mx('3780 ÷ 7 = 540') + ' thousand dollars, which is more than six of the seven houses sold for. The one price of $960,000 pulls it up.',
    'The median is the 4th of the seven prices, $480,000. It sits among the six similar prices, so it describes a typical house better.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(cardsPic(H6, { cap: 'Prices in thousands of dollars.' })));
    const ch = makeChoices(ctl, ['The mean, $540,000', 'The median, $480,000', 'The highest price, $960,000'], ctx);
    ch.wrap.classList.add('cv-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        return s === 0 ? 'Compare $540,000 with each price. How many of the seven houses sold for that much or more? Think about what one very high price does to the total.'
          : 'Only one of the seven houses sold for $960,000. A typical house is one from the middle of the group.';
      },
      win: () => 'The median, $480,000. The mean, $540,000, is more than six of the seven houses sold for, because the price of $960,000 pulls it up.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 7: the median of eight values (one of the two middle values) */ {
  from: MMR,
  prompt: 'A cricketer’s runs in eight innings are in order: 4, 7, 11, 13, 19, 21, 26 and 38. What is the median?',
  why: () => whyBox(cardsPic(P7, { hi: { 3: 'ring', 4: 'ring' }, cap: 'The two middle values are 13 and 19' }), 18, [
    'With eight values there are two in the middle: the 4th and the 5th, 13 and 19.',
    'The median is halfway between them: ' + mx('(13 + 19) ÷ 2 = 16') + '. Four values are below 16 and four are above it.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic(P7, { cap: 'Runs in each innings, in order.' }))); },
    label: 'Median', unit: 'runs', ans: 16,
    fb: v => v === 13 || v === 19 ? 'There are two values in the middle, and ' + v + ' is only one of them. Neither has a better claim than the other. What number treats them both the same?'
      : v === 32 ? 'You added the two middle values. That is the first step: the number halfway between them is half of that total.'
      : v === 6 ? 'That is the gap between the two middle values. The median is the number halfway between them, not how far apart they are.'
      : v === 3 ? 'That is how far the median is from each of the two middle values. Step that far up from the smaller one.'
      : v === 4.5 ? 'That is the place of the median: between the 4th and 5th values. What number is halfway between those two values?'
      : v === 21 ? 'That is halfway between the smallest value and the largest, and it is one of the values. Use the two values in the middle of the row.'
      : 'With eight values, two are left in the middle. Find them, then find the number halfway between the two.',
    win: '16 runs. It is halfway between the two middle values, 13 and 19.'
  })
},

/* 8: a missing value from the mean */ {
  from: MEAN,
  prompt: 'Four parcels have a mean mass of 10 kg. Three of them have masses of 6 kg, 15 kg and 8 kg. What is the mass of the fourth parcel?',
  why: () => whyBox(cardsPic([6, 15, 8, 11], { hi: { 3: 'good' }, cap: 'Four masses that add to 40 kg' }), 13, [
    'Four parcels with a mean of 10 kg must have ' + mx('4 × 10 = 40') + ' kg altogether, because the mean is the total shared among 4.',
    'The three known parcels have ' + mx('6 + 15 + 8 = 29') + ' kg, so the fourth has ' + mx('40 − 29 = 11') + ' kg.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic([6, 15, 8, '?'], { hi: { 3: 'q' }, cap: 'Masses in kilograms. The mean of the four is 10 kg.', say: 'A row of number cards: 6, 15, 8 and a missing value' }))); },
    label: 'Fourth parcel', unit: 'kg', ans: 11,
    fb: v => v === 10 ? 'With a fourth parcel of 10 kg, the four would have 39 kg altogether, and ' + mx('39 ÷ 4 = 9.75') + '. The mean needs to be 10 kg.'
      : v === 40 ? 'That is the mass the four parcels must have altogether. How much of that do the three known parcels make up?'
      : v === 29 ? 'That is the total of the three known parcels. What total do four parcels with a mean of 10 kg need?'
      : v === 1 ? 'You used three lots of 10. There are four parcels, so think about what four parcels with a mean of 10 kg add to.'
      : v > 9.6 && v < 9.7 ? 'That is the mean of the three known parcels. The question is what fourth mass makes the mean of all four 10 kg.'
      : 'With a fourth parcel of ' + num(v) + ' kg, the four would have ' + num(29 + v) + ' kg altogether, and ' + mx(num(29 + v) + ' ÷ 4 = ' + num((29 + v) / 4)) + '. The mean needs to be 10 kg. What total would give that?',
    win: '11 kg. Four parcels with a mean of 10 kg have ' + mx('4 × 10 = 40') + ' kg altogether. The three known ones have 29 kg, and ' + mx('40 − 29 = 11') + '.'
  })
},

/* 9: what an outlier changes */ {
  from: CHO,
  prompt: 'Six dogs at a park weigh 8, 9, 10, 10, 11 and 12 kg. Then a dog that weighs 66 kg joins them. What happens to the mean, the median and the range of the masses?',
  why: () => whyBox(cardsPic(D9, { hi: { 6: 'ring' }, cap: 'Seven masses that add to 126 kg' }), 17, [
    'The mean goes from ' + mx('60 ÷ 6 = 10') + ' to ' + mx('126 ÷ 7 = 18') + ' kg. The range goes from ' + mx('12 − 8 = 4') + ' to ' + mx('66 − 8 = 58') + ' kg.',
    'The median was halfway between the 3rd and 4th masses, 10 and 10. Now it is the 4th of seven, which is still 10 kg. An outlier pulls the mean and the range, but not the middle of the order.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(cardsPic(D9, { hi: { 6: 'ring' }, cap: 'Masses in kilograms. The 66 is the dog that joins.' })));
    const pk = makePick(ctl, [
      { lab: 'The mean', ans: 0, why: [, 'The total mass goes from 60 kg to 126 kg, and it is shared among only one more dog. Can each equal share stay about the same?',
        'The new dog is heavier than all the others, so it adds more to the total than an equal share would. Which way does that push the mean?'] },
      { lab: 'The median', ans: 1, why: ['Find the middle of the six masses, then the middle of the seven. Put the seven in order and count to the 4th.', ,
        'Find the middle of the six masses, then the middle of the seven. Put the seven in order and count to the 4th.'] },
      { lab: 'The range', ans: 0, why: [, 'The range is the largest value take away the smallest. What is the largest mass now?',
        'The range is the largest value take away the smallest. What is the largest mass now?'] }
    ], ['Goes up', 'About the same', 'Goes down'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'The mean goes up from 10 kg to 18 kg and the range goes up from 4 kg to 58 kg. The median is 10 kg before and after.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
