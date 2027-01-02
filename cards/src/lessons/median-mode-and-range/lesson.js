// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['median', 'mode', 'range', 'data set', 'dot plot'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const asc = a => a.slice().sort((x, y) => x - y);

// stats(values): the measures of a list of numbers.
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
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

// One typed number, 0 or more. A decimal is read as a number, so 4.5 gets its own feedback. unit is printed after the box.
function makeAnswer(host, label, ctx, pre, unit) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="mm-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="6">' + (unit ? '<span class="mm-unit">' + unit + '</span>' : '') + '</span></div>');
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

// One choice per row (from index-laws). rows: [{ lab, ans, why: [feedback for each option when it is picked and wrong] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="mm-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="mm-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="mm-wy"><div class="mm-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="mm-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- number cards ---------- */
// What is printed on one card: the value, with a dollar sign for money. null is the unknown, a blue ?.
const cardIn = (v, o) => v === null ? '?' : (o && o.money ? '$' : '') + v;
// A still row of number cards, as HTML (for a card that only shows a list, a Why? panel or a bridge).
// o: { k: the number of cards crossed off at each end, hi: { index: 'good' | 'ring' } (a card to pick out),
//      money: true (values are whole dollars), cap: a line under the row (what the values are, with their unit),
//      say: a description for a screen reader }
function cardsPic(values, o) {
  o = o || {};
  const n = values.length, k = o.k || 0;
  const say = o.say || 'A row of number cards: ' + values.map(v => v === null ? 'a missing value' : cardIn(v, o)).join(', ') + (k ? '. ' + plural(k, 'card') + ' crossed off at each end' : '');
  return '<div class="mm-cw"><div class="mm-cards" role="img" aria-label="' + say + '">' + values.map((v, i) =>
    '<span class="mm-card' + (v === null ? ' q' : '') + (i < k || i >= n - k ? ' x' : '') + (o.hi && o.hi[i] ? ' ' + o.hi[i] : '') + '">' + cardIn(v, o) + '</span>').join('') + '</div>' +
    (o.cap ? '<p class="mm-cap">' + o.cap + '</p>' : '') + '</div>';
}

// makeCards(host, values, ctx, o): a row of number cards. The student puts them in order by tapping two cards to
// swap them, and crosses them off from both ends, a pair at a time, to find the middle.
// o: { swap: true (cards can be swapped), cross: true (the Cross off both ends and Put them back buttons show),
//      ready(api): returns true when there is something to check. Leave it out when the card is answered some
//      other way (a typed median) and the row is only a tool, money, cap, say: as for cardsPic }
// Swapping two cards puts every crossed-off card back, so a student cannot cross off first and order afterwards.
// Returns { order(): the values as they now stand, left(): the cards not crossed off, crossed(): pairs crossed off,
//           dir(): 'asc', 'desc' or null (not in order), moved(): true once any two cards have been swapped,
//           set(values, k): put the cards in this order with k pairs crossed off, tool(on): show or hide the
//           cross-off buttons, swaps(on), setReady(f), mark({ index: 'good' | 'bad' }), lock() }.
function makeCards(host, values, ctx, o) {
  o = o || {};
  const n = values.length;
  let order = values.slice(), k = 0, sel = -1, locked = false, swap = !!o.swap, cross = !!o.cross, moved = false, hi = {}, ready = o.ready || null;
  const wrap = h('<div class="mm-cw"></div>');
  const row = h('<div class="mm-cards" role="group" aria-label="' + (o.say || 'The values, as a row of number cards') + '"></div>');
  const bar = h('<div class="mm-cbar"><button type="button" class="mm-cb">Cross off both ends</button><button type="button" class="mm-cb">Put them back</button></div>');
  const bx = bar.children[0], bu = bar.children[1];
  const cap = h('<p class="mm-cap"></p>');
  wrap.append(row, bar, cap);
  host.append(wrap);
  const dir = () => order.every((v, i) => !i || order[i - 1] <= v) ? 'asc' : order.every((v, i) => !i || order[i - 1] >= v) ? 'desc' : null;
  function draw(focus) {
    row.replaceChildren(...order.map((v, i) => {
      const x = i < k || i >= n - k;
      const b = h('<button type="button" class="mm-card' + (x ? ' x' : '') + (i === sel ? ' sel' : '') + (hi[i] ? ' ' + hi[i] : '') + '" aria-pressed="' + (i === sel) + '" aria-label="' + cardIn(v, o) + ', card ' + (i + 1) + ' of ' + n + (x ? ', crossed off' : '') + '">' + cardIn(v, o) + '</button>');
      if (!swap || locked) b.disabled = true;
      b.onclick = () => tap(i);
      return b;
    }));
    bar.hidden = !cross;
    bx.disabled = locked || n - 2 * (k + 1) < 1;
    bu.disabled = locked || k === 0;
    cap.innerHTML = [o.cap, swap && !locked ? 'Tap two cards to swap them.' : ''].filter(Boolean).join(' ');
    cap.hidden = !cap.innerHTML;
    if (focus !== undefined && row.children[focus] && !row.children[focus].disabled) row.children[focus].focus({ preventScroll: true });
  }
  function changed(focus) { hi = {}; draw(focus); if (ready && ctx) ctx.touch(ready(api)); }
  function tap(i) {
    if (locked || !swap) return;
    if (sel < 0) { sel = i; hi = {}; draw(i); return; }
    if (sel === i) { sel = -1; draw(i); return; }
    const t = order[sel]; order[sel] = order[i]; order[i] = t;
    sel = -1; k = 0; moved = true;
    changed(i);
  }
  bx.onclick = () => { if (!locked && n - 2 * (k + 1) >= 1) { k++; sel = -1; changed(); } };
  bu.onclick = () => { if (!locked) { k = 0; changed(); } };
  const api = {
    order: () => order.slice(), left: () => order.slice(k, n - k), crossed: () => k, dir, moved: () => moved,
    set(vals, kk) { order = vals.slice(); k = kk || 0; sel = -1; changed(); },
    tool(on) { cross = on; draw(); }, swaps(on) { swap = on; sel = -1; draw(); }, setReady(f) { ready = f; },
    mark(m) { hi = m || {}; draw(); },
    lock() { locked = true; sel = -1; draw(); }
  };
  draw();
  return api;
}
// lock() ends every change, the cross-off buttons included. To stop the swapping only, use swaps(false).
// The first card that is smaller than the card on its left, as [left, right], for feedback on a row not yet in order.
const firstDrop = a => { const i = a.findIndex((v, j) => j && a[j - 1] > v); return i < 0 ? null : [a[i - 1], a[i]]; };

/* ---------- dot plots ---------- */
// dotSvg(o): a dot plot as an SVG string, drawn from a list of values: one dot for each value, stacked above a
// number line that shows every whole number from o.min to o.max.
// o: { values, min, max, W: the width of one column in drawing units (default 36; one unit is one px on a 390 px
//      phone when the plot is 358 units wide or less; on a wider screen the stage draws it 1.3 times as big), cap: the tallest stack to leave room for (default: the tallest
//      there is), cls: 'k' yellow (default, known data), 'b' blue (the student's own dots) or 'v' purple (a second
//      data set), label: the title under the number line (the variable, with its unit),
//      median: a value: a marker under the number line, labelled "median 15" (it may be halfway between two numbers),
//      range: true: a bracket over the dots from the smallest value to the largest, labelled "range 9",
//      room: { median: true, range: true } leaves the space for a marker or bracket that is added later,
//      hot: [values] whose stacks are outlined (a mode), say: a description for a screen reader }
function dotSvg(o) {
  const min = o.min, max = o.max, n = max - min + 1, W = o.W || 36, r = Math.min(8, W / 2 - 3), pitch = 2 * r + 2;
  const vals = asc(o.values || []), count = {}, room = o.room || {};
  vals.forEach(v => { count[v] = (count[v] || 0) + 1; });
  const cap = o.cap || Math.max(1, ...Object.keys(count).map(v => count[v]));
  const top = o.range || room.range ? 30 : 6, y0 = top + cap * pitch + 3, width = n * W, X = v => (v - min + 0.5) * W;
  const marker = o.median !== undefined || room.median;
  const H = y0 + 26 + (marker ? 32 : 0) + (o.label ? 20 : 0);
  const say = o.say || 'A dot plot' + (o.label ? ' of ' + o.label.toLowerCase() : '') + ' on a number line from ' + min + ' to ' + max + (vals.length ? '. The values are ' + vals.join(', ') : ', with no dots yet');
  let s = '<svg class="mm-plot" viewBox="0 0 ' + width + ' ' + H + '" style="max-width:calc(' + (width / 15).toFixed(2) + 'rem * var(--mm-z, 1))" role="img" aria-label="' + say + '">';
  s += '<line class="mm-ax" x1="2" y1="' + y0 + '" x2="' + (width - 2) + '" y2="' + y0 + '"/>';
  for (let v = min; v <= max; v++) s += '<line class="mm-tk" x1="' + X(v) + '" y1="' + y0 + '" x2="' + X(v) + '" y2="' + (y0 + 5) + '"/><text class="mm-n" x="' + X(v) + '" y="' + (y0 + 21) + '">' + v + '</text>';
  Object.keys(count).forEach(v => {
    for (let j = 0; j < count[v]; j++) s += '<circle class="mm-d ' + (o.cls || 'k') + (o.hot && o.hot.includes(+v) ? ' hot' : '') + '" cx="' + X(+v) + '" cy="' + (y0 - 2 - r - j * pitch) + '" r="' + r + '"/>';
  });
  if (o.range && vals.length) {
    const a = X(vals[0]), b = X(vals[vals.length - 1]), tx = Math.max(34, Math.min(width - 34, (a + b) / 2));
    s += '<path class="mm-br" d="M' + a + ' 29V22H' + b + 'V29"/><text class="mm-t" x="' + tx + '" y="16">range ' + (vals[vals.length - 1] - vals[0]) + '</text>';
  }
  if (o.median !== undefined) {
    const x = X(o.median), tx = Math.max(40, Math.min(width - 40, x));
    s += '<path class="mm-mk" d="M' + x + ' ' + (y0 + 27) + 'l-6 9h12z"/><text class="mm-t" x="' + tx + '" y="' + (y0 + 52) + '">median ' + o.median + '</text>';
  }
  if (o.label) s += '<text class="mm-ti" x="' + width / 2 + '" y="' + (H - 5) + '">' + o.label + '</text>';
  return s + '</svg>';
}

// makeDotPlot(host, o, ctx): a dot plot on the card. o is as for dotSvg, with:
//   build: true: the student makes the data set. Under each number are a + button (add a dot) and a − button
//          (take one away), each one column wide: keep W at 35 or more so they are at least 32 px wide on a phone.
//          The student's dots are blue. A line under the plot lists their values. most: the most dots allowed
//          (default 8), cap: the most in one stack (default 5),
//   name: a heading over the plot, second: { values, name, cls } a second plot on the same scale underneath.
// Returns { values(): the values in order, set(values), show(more): redraw with more options (a median marker or
//           a range bracket once the card is answered; second: {...} is merged into the second plot's options),
//           mark('bad' | 'good' | ''), lock() }.
function makeDotPlot(host, o, ctx) {
  const n = o.max - o.min + 1, W = o.W || 36;
  let vals = asc(o.values || []), more = {}, locked = false;
  const most = o.most || 8, cap = o.build ? o.cap || 5 : o.cap;
  const wrap = h('<div class="mm-dp' + (o.second ? ' two' : '') + '" style="max-width:calc(' + (n * W / 15).toFixed(2) + 'rem * var(--mm-z, 1))"></div>');
  const pic = h('<div class="mm-pics"></div>');
  wrap.append(pic);
  let pm = null, read = null;
  if (o.build) {
    pm = h('<div class="mm-pm" style="grid-template-columns:repeat(' + n + ',1fr)"></div>');
    ['+', '−'].forEach((sign, row) => {
      for (let v = o.min; v <= o.max; v++) {
        const b = h('<button type="button" aria-label="' + (row ? 'Take away a dot at ' : 'Add a dot at ') + v + '">' + sign + '</button>');
        b.onclick = () => {
          if (locked) return;
          if (!row) { if (vals.length >= most || vals.filter(x => x === v).length >= cap) return; vals.push(v); }
          else { const i = vals.indexOf(v); if (i < 0) return; vals.splice(i, 1); }
          vals = asc(vals); wrap.classList.remove('bad', 'good');
          draw(); ctx.touch(vals.length > 0);
        };
        pm.append(b);
      }
    });
    read = h('<p class="mm-cap" aria-live="polite"></p>');
    wrap.append(pm, read);
  }
  function draw() {
    const one = Object.assign({}, o, more, { values: vals, cap, cls: o.build ? 'b' : o.cls, second: null });
    let html = (o.name ? '<p class="mm-name">' + o.name + '</p>' : '') + dotSvg(one);
    if (o.second) html += '<p class="mm-name">' + o.second.name + '</p>' + dotSvg(Object.assign({}, one, { label: o.label, cls: 'v', say: null }, o.second, more.second || {}));
    pic.innerHTML = html;
    if (pm) {
      [...pm.children].forEach((b, i) => {
        const v = o.min + i % n, c = vals.filter(x => x === v).length;
        b.disabled = locked || (i < n ? vals.length >= most || c >= cap : c === 0);
      });
      read.textContent = vals.length ? 'Your values: ' + vals.join(', ') : 'No values yet.';
    }
  }
  host.append(wrap);
  draw();
  return {
    values: () => vals.slice(),
    set(v) { vals = asc(v); draw(); if (ctx) ctx.touch(vals.length > 0); },
    show(m) { more = Object.assign({}, more, m); draw(); },
    mark(c) { wrap.classList.remove('bad', 'good'); if (c) wrap.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- the data (all made up; the numbers are in the brief's Numbers section) ---------- */
const H1 = [161, 149, 170, 152, 158, 163, 155];                 // heights in cm, as given
const T2 = [9, 22, 14, 31, 27, 18, 12, 25, 16];                 // trip times in minutes, as given
const P3 = [3, 5, 8, 10, 14, 15, 19, 27];                       // pages read, in order
const S5 = [4, 5, 5, 6, 7, 7, 7, 8, 8, 9, 9, 9, 9, 9, 9, 10];   // shoe sizes
const D6 = [3, 5, 5, 7, 8, 8, 10];                              // hours of sport
const T7 = [24, 31, 19, 27, 35, 22, 29];                        // top temperatures in °C, as given
const Q8 = [12, 12, 12, 13, 13, 15, 18, 19, 19, 20, 21];        // quiz scores out of 25
const A10 = [6, 9, 11, 12, 13, 15, 16, 18, 20], B10 = [10, 11, 12, 12, 13, 14, 14, 15, 16];   // two classes' quiz scores
const M12 = [4, 6, 7, 9, 12], N12 = [4, 6, 7, 9, 40];           // pocket money in dollars, before and after
const V14 = [6, 9, 11, 14, null];                               // quiz scores with the largest missing; the range is 12
const SOLVE11 = [3, 5, 7, 8, 9];                                // one data set with median 7 and range 6

const PLOT5 = { values: S5, min: 4, max: 10, W: 44, label: 'Shoe size' };
const PLOT6 = { values: D6, min: 3, max: 10, W: 40, label: 'Hours of sport' };
const PLOT8 = { values: Q8, min: 12, max: 21, W: 35, label: 'Quiz score' };
const PLOT10 = { values: A10, min: 6, max: 20, W: 24, cap: 2, name: 'Class A', second: { values: B10, name: 'Class B', label: 'Quiz score' } };
const PLOT11 = { min: 1, max: 10, W: 35, build: true, most: 8, cap: 4 };
const more = (a, b) => Object.assign({}, a, b);
const two10 = (extra, cls) => '<div class="mm-dp' + (cls || '') + '"><p class="mm-name">Class A</p>' + dotSvg(more(PLOT10, extra)) + '<p class="mm-name">Class B</p>' + dotSvg(more(PLOT10, more({ values: B10, cls: 'v' }, extra))) + '</div>';
const money12 = (mark) => '<div class="mm-two"><div class="mm-rowl"><span>Before</span>' + cardsPic(M12, { money: true }) + '</div><div class="mm-rowl"><span>After</span>' + cardsPic(N12, { money: true, hi: mark ? { 2: 'good', 4: 'ring' } : { 4: 'ring' } }) + '</div></div>';

/* ---------- cards ---------- */
// A single-choice card. q: { draw(stage), items, ans, fb, win, done(pic) }
const choice = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  if (!q.draw) stage.hidden = true;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('mm-three');
  return {
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic); },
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
  prompt: 'Put these seven heights in order. Then cross off from both ends until one card is left in the middle.',
  sub: 'Made-up data: the heights of seven Year 7 students. The height in the middle tells you what is typical for the group.',
  why: () => whyBox(cardsPic(asc(H1), { k: 3, hi: { 3: 'good' }, cap: 'Heights in cm, in order' }), 22, [
    'In order the heights are 149, 152, 155, 158, 161, 163 and 170. Crossing off one card from each end, three times, leaves 158 cm.',
    'In the list as it was given, 152 cm sat in the middle. But only one student is shorter than 152 cm, so it is nowhere near the middle of the group. The middle is found after the data is put in order.'
  ]),
  build(stage, ctl, ctx) {
    const cs = makeCards(stage, H1, ctx, { swap: true, cross: true, cap: 'Heights in cm.', ready: c => c.left().length === 1 });
    return {
      check() {
        const left = cs.left();
        if (left.length !== 1) return 'Keep crossing off from both ends until one card is left.';
        if (cs.dir()) return true;
        cs.mark({ [cs.crossed()]: 'bad' });
        if (!cs.moved()) return left[0] + ' cm is the middle card of the list as it was given. But that list is in no order. How many of the seven students are shorter than ' + left[0] + ' cm? Put the heights in order first, then cross off again.';
        const d = firstDrop(cs.order());
        return 'The cards are not in order yet: ' + d[0] + ' is to the left of ' + d[1] + '. Swap cards until the heights are in order from one end of the row to the other, then cross off again.';
      },
      win: () => '158 cm. Three students are shorter and three are taller, so 158 cm is the middle height.',
      won() { cs.mark({ [cs.crossed()]: 'good' }); cs.lock(); },
      solve() { cs.set(asc(H1), 3); }
    };
  }
},

/* 2 */ {
  prompt: 'Nine students timed their trip to school. Put the times in order, from shortest to longest.',
  sub: 'Made-up data.',
  why: () => whyBox(cardsPic(asc(T2), { cap: 'Times in minutes, in order' }), 22, [
    'From shortest to longest: 9, 12, 14, 16, 18, 22, 25, 27, 31. Each time is longer than the one on its left.',
    'The order a list happens to be written in does not tell you which values are small and which are large. Once it is in order, a card’s place in the row means something: how many times are below it and how many are above.'
  ]),
  build(stage, ctl, ctx) {
    const cs = makeCards(stage, T2, ctx, { swap: true, cap: 'Times in minutes.', ready: c => c.moved() });
    return {
      cs,
      check() {
        const d = cs.dir();
        if (d === 'asc') return true;
        if (d === 'desc') return 'That is longest to shortest. This card asks for the shortest time first, on the left.';
        const p = firstDrop(cs.order());
        return 'Not in order yet: ' + p[0] + ' is to the left of ' + p[1] + '. Read along the row from the left. Every time should be longer than the one before it.';
      },
      win: () => 'In order: 9, 12, 14, 16, 18, 22, 25, 27, 31.',
      won() { cs.swaps(false); },      // not lock(): part 2 uses the row to cross off

      solve() { cs.set(asc(T2), 0); },
      recap: () => 'The nine times are in order, from shortest to longest.'
    };
  },
  then: {
    prompt: 'Now find the middle value of the nine times.',
    sub: 'You can cross off from both ends to find it.',
    why: () => whyBox(cardsPic(asc(T2), { k: 4, hi: { 4: 'good' }, cap: 'Times in minutes, in order' }), 22, [
      'With nine cards, crossing off four from each end leaves the 5th card, which is 18.',
      'Four times are shorter than 18 minutes and four are longer. Before the cards were put in order, the 5th card was 27, and seven of the times are shorter than that.'
    ]),
    build: typed({
      draw(stage, p1) { p1.cs.setReady(null); p1.cs.tool(true); return p1.cs; },
      label: 'Middle value', unit: 'minutes', ans: 18,
      fb: v => v === 27 ? 'That was the middle card before the times were put in order. Use the row as it is now, and cross off from both ends until one card is left.'
        : v === 5 ? 'The middle card is the 5th one in the row. The answer is the time written on that card, not its place in the row.'
        : v === 9 ? 'There are 9 times, and 9 minutes is the shortest of them. The middle value has four times below it and four above it.'
        : v === 16 || v === 22 ? 'Close: that card is next to the middle one. With nine cards, four are crossed off at each end. Count again.'
        : v === 20 ? 'That is halfway between the shortest and the longest time. The middle value is one of the nine cards: the one with as many times below it as above it.'
        : !T2.includes(v) ? 'With nine values, the middle value is one of the nine cards. Cross off from both ends until one card is left.'
        : 'That time is on a card, but not the middle card. The middle value has four times below it and four above it.',
      win: '18 minutes. Four times are shorter and four are longer.',
      done(cs) { cs.set(asc(T2), 4); cs.mark({ 4: 'good' }); cs.lock(); }
    })
  }
},

/* 3 */ {
  prompt: 'These eight values are already in order. What is the middle value?',
  sub: 'Made-up data: the number of pages eight students read last night. Cross off from both ends and see what is left.',
  why: () => whyBox(cardsPic(P3, { k: 3, hi: { 3: 'ring', 4: 'ring' }, cap: 'Pages read, in order' }), 22, [
    'With eight cards, crossing off three from each end leaves two cards, 10 and 14. Neither is the middle on its own.',
    'The middle value is halfway between them: ' + mx('(10 + 14) ÷ 2 = 12') + '. Four of the values are less than 12 and four are more, even though nobody read exactly 12 pages.'
  ]),
  build(stage, ctl, ctx) {
    const cs = makeCards(stage, P3, ctx, { cross: true, cap: 'Pages read.' });
    return typed({
      label: 'Middle value', unit: 'pages', ans: 12,
      fb: v => v === 10 || v === 14 ? 'Two cards are left in the middle, and ' + v + ' is only one of them. Neither has a better claim than the other, so the middle value is the number halfway between the two.'
        : v === 24 ? 'You added the two middle cards, 10 and 14. That is the first step. The number halfway between them is half of that total.'
        : v === 4 ? 'That is the gap between the two middle cards. The middle value is the number halfway between 10 and 14, not how far apart they are.'
        : v === 2 ? 'That is how far the middle is from each of the two middle cards. Step that far up from the smaller card to find the value itself.'
        : v === 4.5 ? 'That is the place of the middle: between the 4th and 5th cards. Which values are on those two cards, and what number is halfway between them?'
        : v === 15 ? 'That is a card next to the middle pair, and it is also halfway between the smallest value and the largest. Use the two cards left in the middle after crossing off.'
        : v === 11 || v === 13 ? 'Close. The number halfway between two values is the same distance from each of them. Check yours.'
        : 'Cross off from both ends until two cards are left. The middle value is the number halfway between those two.',
      win: '12. It is halfway between the two middle cards, 10 and 14. Four values are below 12 and four are above.',
      done() { cs.set(P3, 3); cs.mark({ 3: 'good', 4: 'good' }); cs.lock(); }
    })(stage, ctl, ctx);
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The <b>median</b> is the middle value when the data is in order.',
  sub: 'With an odd number of values, it is the middle one. With two middle values, it is halfway between them. Either way, put the data in order first.',
  show(stage) { stage.append(h(cardsPic(P3, { k: 3, hi: { 3: 'ring', 4: 'ring' }, cap: 'Two middle values, 10 and 14: the median is 12.', say: 'The eight values in order, 3, 5, 8, 10, 14, 15, 19, 27, with three crossed off at each end. The two left in the middle are 10 and 14' }))); }
},

/* 5 */ {
  prompt: 'This dot plot shows the shoe sizes of the 16 players at a basketball club. Which shoe size appears most often?',
  sub: 'Made-up data. Each dot is one player.',
  why: () => whyBox(dotSvg(more(PLOT5, { hot: [9] })), 20, [
    'The tallest stack is above 9. It has 6 dots, so 6 players wear size 9, more than wear any other size.',
    'The value that appears most often is 9. The 6 is how many times it appears, not the value itself.'
  ]),
  build: typed({
    draw(stage) { return makeDotPlot(stage, PLOT5, null); },
    label: 'Shoe size', ans: 9,
    fb: v => v === 6 ? 'The tallest stack has 6 dots, so 6 players share a size. The question asks which size they wear. Read the number under that stack.'
      : v === 10 ? 'Size 10 is the largest size, but only one player wears it. Look for the size with the most dots above it.'
      : v === 16 ? 'That is the number of players. Look for the size that the most players wear.'
      : v === 7 ? 'Size 7 is in the middle of the number line, and 3 players wear it. Another size has a taller stack.'
      : v === 8 ? 'Size 8 has 2 dots above it. Look for the tallest stack.'
      : 'Look for the tallest stack of dots, then read the shoe size on the number line under it.',
    win: 'Size 9. Six players wear it, more than any other size. The value that appears most often is called the mode.',
    done(p) { p.show({ hot: [9] }); }
  })
},

/* 6 */ {
  prompt: 'What is the mode of this data set?',
  sub: 'Made-up data: the hours of sport that seven students played last week.',
  why: () => whyBox(dotSvg(more(PLOT6, { hot: [5, 8] })), 20, [
    'Two students played 5 hours and two played 8 hours. Every other value appears once.',
    '5 and 8 are tied for most often, so both are modes. Nobody played 6.5 hours, so it cannot be the value that appears most often.'
  ]),
  build: choice({
    draw(stage) { return makeDotPlot(stage, PLOT6, null); },
    items: ['The mode is 6.5', 'It has no mode', 'It has two modes, 5 and 8'], ans: 2, three: true,
    fb: ['Going halfway is how two middle values are settled for the median. The mode is about which value appears most often, and nobody played 6.5 hours. Which stacks are the tallest?',
      'A data set has no mode only when no value appears more often than the rest. Here some stacks are taller than others. Which ones?'],
    win: 'Two modes, 5 and 8. Each appears twice, more often than any other value. A data set can have more than one mode.',
    done(p) { p.show({ hot: [5, 8] }); }
  })
},

/* 7 */ {
  prompt: 'These are the top temperatures on seven days. How many degrees are there between the coolest day and the hottest day?',
  sub: 'Made-up data, in the order the days came.',
  why: () => whyBox(cardsPic(T7, { hi: { 2: 'ring', 4: 'ring' }, cap: 'Top temperatures in °C' }), 22, [
    'The hottest day was 35 °C and the coolest was 19 °C. They can sit anywhere in the list.',
    'The gap between them is ' + mx('35 − 19 = 16') + ' degrees. This gap from the smallest value to the largest is called the range.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic(T7, { cap: 'Top temperatures in °C.' }))); },
    label: 'Coolest to hottest', unit: '°C', ans: 16,
    fb: v => v === 35 ? 'That is the temperature on the hottest day. The question is how far it is above the coolest day.'
      : v === 19 ? 'That is the temperature on the coolest day. The question is how far the hottest day is above it.'
      : v === 54 ? 'You added the hottest and the coolest. A gap between two numbers is found by taking one away from the other.'
      : v === 5 ? 'That is the last card take away the first. The list is not in order, so the hottest and coolest days could be anywhere in it. Find them first.'
      : v === 27 ? 'That is the middle temperature. This question is about the two ends: the hottest day and the coolest day.'
      : v === 7 ? 'That is the number of days. Find the hottest and the coolest temperature, then the gap between them.'
      : v >= 13 && v <= 19 ? 'Close. Check which day was hottest and which was coolest, then take the coolest away from the hottest again.'
      : 'Find the highest temperature and the lowest temperature. The answer is the gap between them.',
    win: '16 °C. The hottest day was 35 °C and the coolest was 19 °C, and ' + mx('35 − 19 = 16') + '. This gap is called the range.'
  })
},

/* 8 */ {
  prompt: 'This dot plot shows eleven quiz scores. What is the median?',
  sub: 'Made-up data: scores out of 25. On a dot plot the values are already in order along the number line.',
  why: () => whyBox(dotSvg(more(PLOT8, { median: 15 })), 20, [
    'Count the dots from the left: three at 12, two at 13, then the 6th dot is at 15. Five dots are before it and five are after it.',
    'Every dot counts. A stack of three is three values, so the median is the middle dot, not the middle column.'
  ]),
  build: typed({
    draw(stage) { return makeDotPlot(stage, more(PLOT8, { room: { median: true, range: true } }), null); },
    label: 'Median', ans: 15,
    fb: v => v === 18 ? 'That is the middle of the seven different scores. But every dot is a value: 12 appears three times, so it counts three times. Count dots, not columns.'
      : v === 12 ? 'That is the score with the tallest stack, which is the mode. The median is the middle value: count along the dots from the left.'
      : v === 16 || v === 17 || v === 16.5 ? 'That is near the middle of the number line. The median is the middle of the dots. With eleven dots, find the one that has five dots on each side of it.'
      : v === 6 ? 'The median is the 6th dot. The answer is the score that dot sits above.'
      : v === 11 ? 'That is the number of scores. The median is the score in the middle: the one with five dots before it and five after.'
      : v === 13 ? 'Close. Count again from the left: the three dots at 12 are the 1st, 2nd and 3rd values.'
      : 'With eleven values, the median has five dots before it and five after it. Count along from the left, one dot at a time.',
    win: '15. Five scores are below it and five are above it.',
    done(p) { p.show({ median: 15 }); },
    recap: 'The median of the eleven scores is 15.'
  }),
  then: {
    prompt: 'Now find the range of the eleven scores.',
    why: () => whyBox(dotSvg(more(PLOT8, { median: 15, range: true })), 20, [
      'The largest score is 21 and the smallest is 12. The range is ' + mx('21 − 12 = 9') + '.',
      'The number line shows ten numbers from 12 to 21, but the distance from the first to the last is 9 steps. The range is that distance.'
    ]),
    build: typed({
      draw(stage, p1) { return p1.pic; },
      label: 'Range', unit: 'marks', ans: 9,
      fb: v => v === 21 ? 'That is the largest score. The range is how far the largest score is above the smallest one.'
        : v === 12 ? 'That is the smallest score. The range is how far the largest score is above it.'
        : v === 10 ? 'There are 10 numbers on the line from 12 to 21, but the range is the gap between the two ends: the largest score take away the smallest.'
        : v === 33 ? 'You added the largest and smallest scores. The range is the gap between them, so take one away from the other.'
        : v === 7 ? 'That is how many different scores there are. The range uses only two of them: the largest and the smallest.'
        : v === 6 || v === 3 ? 'That is the gap between the median and one end. The range goes all the way from the smallest score to the largest.'
        : 'Find the largest score and the smallest score on the dot plot. The range is the largest take away the smallest.',
      win: '9. The largest score is 21 and the smallest is 12, and ' + mx('21 − 12 = 9') + '.',
      done(p) { p.show({ median: 15, range: true }); }
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The <b>mode</b> is the value that appears most often. The <b>range</b> is the largest value minus the smallest.',
  sub: 'The mode is a value from the data, not the number of times it appears. The range measures how spread out the data is.',
  show(stage) { stage.append(h('<div class="mm-dp">' + dotSvg(more(PLOT8, { range: true, hot: [12], say: 'The dot plot of eleven quiz scores. The stack of three dots at 12 is outlined, and a bracket from 12 to 21 is labelled range 9' })) + '<p class="mm-cap">Mode 12, the tallest stack. Range ' + mx('21 − 12 = 9') + '.</p></div>')); }
},

/* 10 */ {
  prompt: 'Two classes sat the same quiz. Which class has scores that are more spread out?',
  sub: 'Made-up data. Both classes have a median of 13.',
  why: () => whyBox(two10({ range: true }, ' wy'), 21, [
    'Class A’s scores go from 6 to 20, a range of ' + mx('20 − 6 = 14') + '. Class B’s go from 10 to 16, a range of ' + mx('16 − 10 = 6') + '.',
    'Both medians are 13, so the middle of each class is the same. The range shows what the median cannot: Class A’s scores are much further apart.'
  ]),
  build: choice({
    draw(stage) { return makeDotPlot(stage, more(PLOT10, { room: { range: true } }), null); },
    items: ['Class A', 'Class B', 'They are the same'], ans: 0, three: true,
    fb: [, 'Class B has the taller stacks, but a stack is made of scores that are the same, so they are bunched together. Spread is about how far the scores reach along the number line. Compare the lowest and highest dot in each class.',
      'The medians are the same, so the middle of each class is the same. Spread is a different question: how far apart are the lowest and highest scores in each class?'],
    win: 'Class A. Its scores go from 6 to 20, a range of 14. Class B’s go from 10 to 16, a range of 6. The median is the same, but the spread is not.',
    done(p) { p.show({ range: true }); }
  })
},

/* 11 */ {
  prompt: 'Build a data set of five values with a median of 7 and a range of 6.',
  sub: 'Use the + and − buttons under the dot plot. There is more than one right answer.',
  why: () => whyBox(dotSvg({ values: SOLVE11, min: 1, max: 10, W: 35, cls: 'b', median: 7, range: true }), 20, [
    'One answer is 3, 5, 7, 8, 9. In order, the 3rd of the five values is the median, so the 3rd dot goes on 7.',
    'The range is ' + mx('9 − 3 = 6') + ', so the first and last dots are 6 apart. The 2nd dot can go anywhere from the 1st dot up to 7, and the 4th anywhere from 7 up to the last dot, which is why many data sets share the same median and range.'
  ]),
  build(stage, ctl, ctx) {
    const p = makeDotPlot(stage, more(PLOT11, { room: { median: true, range: true } }), ctx);
    const st = () => stats(p.values());
    return {
      check() {
        const s = st();
        if (s.n === 5 && s.median === 7 && s.range === 6) return true;
        p.mark('bad');
        if (s.n !== 5) return 'Your data set has ' + plural(s.n, 'value') + '. It needs exactly five.';
        if (s.median !== 7 && s.range !== 6) return s.max === 6 ? 'A range of 6 does not mean the largest value is 6. The range is the gap between your smallest and largest dots. And with five values, the median is the 3rd dot counting from the left.'
          : 'Neither is right yet. Start with the median: with five values it is the 3rd dot counting from the left, so put that dot in place first. Then set how far apart the first and last dots are.';
        if (s.median !== 7) return 'The range is right: your smallest and largest dots are 6 apart. Now the median. With five values it is the 3rd dot counting from the left, and yours is on ' + s.median + '.';
        return 'The median is right: your 3rd dot is on 7. Now the range. Your smallest and largest dots are ' + s.range + ' apart. Move one of them, keeping two dots on each side of the middle one.';
      },
      win: () => { const s = st(); return 'In order your values are ' + andList(s.sorted) + '. The middle one is 7, and ' + mx(s.max + ' − ' + s.min + ' = 6') + '.'; },
      won() { p.mark('good'); p.lock(); p.show({ median: 7, range: true }); },
      solve() { p.set(SOLVE11); }
    };
  }
},

/* 12 */ {
  prompt: 'Five friends get $4, $6, $7, $9 and $12 pocket money a week. Then the $12 goes up to $40. What happens to the median and to the range?',
  why: () => whyBox(money12(true), 19, [
    'The median is the middle card, $7, before and after. Changing the largest value does not change which card is in the middle.',
    'The range uses the largest value. It goes from ' + mx('12 − 4 = 8') + ' dollars to ' + mx('40 − 4 = 36') + ' dollars.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(money12(false)));
    const pk = makePick(ctl, [
      { lab: 'The median', ans: 1, why: ['The median is the middle card when the amounts are in order. Find the middle card before the change and after it. Is it a different card?', ,
        'The median is the middle card when the amounts are in order. Find the middle card before the change and after it. Is it a different card?'] },
      { lab: 'The range', ans: 0, why: [, 'The range is the largest amount take away the smallest, and the largest amount is the one that changed. Work the range out before and after.',
        'The range is the largest amount take away the smallest. The largest amount got bigger and the smallest did not move. What does that do to the gap?'] }
    ], ['Goes up', 'Stays the same', 'Goes down'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'The median stays at $7, because the middle card has not changed. The range jumps from $8 to $36, because it uses the largest value.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 13 */ {
  prompt: 'A shoe shop records the size of every pair it sells in a week. Which measure tells the shop which size to order the most of?',
  why: () => whyBox(dotSvg(more(PLOT5, { hot: [9] })), 20, [
    'Think of the basketball club. The mode was size 9: more players wear it than any other size, so a shop would sell the most of it.',
    'The median was 8, a size only two players wear. The range, ' + mx('10 − 4 = 6') + ', says how far apart the sizes are, not which is popular.'
  ]),
  build: choice({
    items: ['The median', 'The mode', 'The range'], ans: 1, three: true,
    fb: ['The median is the middle size when all the sales are put in order. It could even be a size that hardly anyone bought. The shop wants the size that most people buy.', ,
      'The range tells the shop how far apart the smallest and largest sizes it sold are. It says nothing about which size is popular.'],
    win: 'The mode. It is the size that was sold most often, so it is the one to order the most of.'
  })
},

/* 14 */ {
  prompt: 'Five quiz scores are in order, and the largest one is missing. The range is 12. What is the missing score?',
  why: () => whyBox(cardsPic([6, 9, 11, 14, 18], { hi: { 0: 'ring', 4: 'good' }, cap: 'The five scores, in order' }), 18, [
    'The range is the largest score minus the smallest. The smallest is 6, so the largest is 12 more than 6: ' + mx('6 + 12 = 18') + '.',
    'Check: ' + mx('18 − 6 = 12') + '. The scores in between, 9, 11 and 14, do not affect the range.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic(V14, { cap: 'The range is 12.' }))); },
    label: 'Missing score', ans: 18,
    fb: v => v === 12 ? 'The range is not the largest value. It is the gap between the smallest value and the largest. Start from the smallest score.'
      : v === 26 ? 'You added 12 to 14. The range is measured from the smallest score, not from the card next to the missing one.'
      : v === 23 ? 'You added 12 to the middle score. The range is measured from the smallest score to the largest.'
      : v === 6 ? 'That is the range take away the smallest score, and it is the smallest score again. The range is what is left when the smallest score is taken away from the largest, so the largest score is bigger than the range.'
      : v === 2 ? 'That is 14 take away the range. The range is the gap between the smallest score and the largest, and the missing score is the largest of the five.'
      : v <= 14 ? 'The missing score is the largest of the five, so it must be more than 14.'
      : 'Try your number: the largest score take away the smallest would be ' + mx(v + ' − 6 = ' + +(v - 6).toFixed(2)) + '. The range needs to be 12.',
    win: '18. The smallest score is 6, and ' + mx('6 + 12 = 18') + '. Check: ' + mx('18 − 6 = 12') + '.'
  })
},

/* 15 */ {
  prompt: 'Three students talk about the median, the mode and the range. Agree or disagree with each one.',
  why: () => whyBox(cardsPic([2, 7, 9], { hi: { 1: 'good' }, cap: 'Ava’s list, in order' }), 9, [
    'Ava: in order her list is 2, 7, 9, so the median is 7. Ben: the largest value is 15 and the smallest is 4, and ' + mx('15 − 4 = 11') + '.',
    'Cam: at the basketball club six players wore size 9. The mode was 9, the value, not 6, the number of times it appeared.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“The median of 9, 2, 7 is 2, because 2 is in the middle of the list.”', agree: false,
        hint: 'Is the list in order? Think back to the seven heights.', why: 'In order the list is 2, 7, 9, so the median is 7.' },
      { who: who[1], say: '“The range of 4, 6 and 15 is 11.”', agree: true,
        hint: 'Find the largest value and the smallest value, then the gap between them.', why: 'The largest minus the smallest is ' + mx('15 − 4 = 11') + '.' },
      { who: who[2], say: '“The mode is the number of times the most common value appears.”', agree: false,
        hint: 'Six basketball players wore size 9. Which of those two numbers was the mode?', why: 'The mode is the value itself, not how many times it appears.' }
    ], ctx);
    $('.claims', ctl).classList.add('mm-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. Put the data in order before finding the median, and remember that the mode is a value, not a count.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'The middle value'], [4, 'Most often, and spread'], [9, 'What they tell you']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Three numbers that sum up a data set.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap mm-recap">' +
    '<li><span><b>Median:</b> the middle value of the data in order. With two middle values, go halfway between them.</span></li>' +
    '<li><span><b>Mode:</b> the value that appears most often. There can be more than one.</span></li>' +
    '<li><span><b>Range:</b> the largest value minus the smallest. It measures spread.</span></li>' +
    '<li><span>Put the data in order first.</span></li></ul>'));
}
