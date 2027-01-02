// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['data set', 'median', 'range', 'outlier', 'distribution'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="iv-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="6">' + (unit ? '<span class="iv-unit">' + unit + '</span>' : '') + '</span></div>');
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
const whyBox = (pic, width, lines) => '<div class="iv-wy"><div class="iv-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="iv-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
// What is printed on one card: the value.
const cardIn = v => String(v);
// cardsPic(values, o): a still row of number cards, as HTML (a card that only shows a list, or a Why? panel).
// o: { hi: { index: 'good' | 'ring' } (a card to pick out), out: [indexes] of cards that are left out (grey, struck through),
//      per: the number of cards in a row (a long list is set out in rows of this many; default: one row),
//      names: a name under each card, cap: a line under the cards (what the values are, with their unit),
//      say: a description for a screen reader }
const perStyle = o => o.per ? ' wrap" style="--iv-per:' + o.per : '';
function cardsPic(values, o) {
  o = o || {};
  const out = o.out || [];
  const say = o.say || 'A row of number cards: ' + values.map((v, i) => (o.names ? o.names[i] + ' ' : '') + cardIn(v) + (out.includes(i) ? ' (left out)' : '')).join(', ');
  return '<div class="iv-cw"><div class="iv-cards' + perStyle(o) + '" role="img" aria-label="' + say + '">' + values.map((v, i) =>
    '<span class="iv-cell"><span class="iv-card' + (out.includes(i) ? ' x' : '') + (o.hi && o.hi[i] ? ' ' + o.hi[i] : '') + '">' + cardIn(v) + '</span>' +
    (o.names ? '<span class="iv-nm">' + o.names[i] + '</span>' : '') + '</span>').join('') + '</div>' +
    (o.cap ? '<p class="iv-cap">' + o.cap + '</p>' : '') + '</div>';
}

// makeTapCards(host, values, ctx, o): number cards that are buttons (from choosing-an-average; this lesson adds
// per, for a long list set out in rows). The student taps one to choose it (blue outline); tapping another moves
// the choice. o: { per, cap, say } as for cardsPic.
// Returns { index(): the card chosen (−1 for none), value(), set(index), mark('bad' | 'good' | ''), lock() }.
function makeTapCards(host, values, ctx, o) {
  o = o || {};
  let sel = -1, locked = false;
  const wrap = h('<div class="iv-cw"><div class="iv-cards' + perStyle(o) + '" role="group" aria-label="' + (o.say || 'Number cards. Tap one to choose it') + '"></div>' + (o.cap ? '<p class="iv-cap">' + o.cap + '</p>' : '') + '</div>');
  const row = wrap.firstElementChild;
  const btns = values.map((v, i) => {
    const b = h('<button type="button" class="iv-card" aria-pressed="false">' + cardIn(v) + '</button>');
    b.onclick = () => { if (locked) return; choose(i); ctx.touch(true); };
    const cell = h('<span class="iv-cell"></span>');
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
// number line with a tick for every step from o.min to o.max. (From median-mode-and-range, the-mean and
// choosing-an-average and shape-of-data; this lesson adds cellSay.)
// o: { values, min, max,
//      step: the gap between ticks in the data's units (default 1; 5 gives a line that counts in fives),
//      every: label only the values that divide by this (default: every tick), so a long line stays readable,
//      W: the width of one tick's column in drawing units (default 36; one unit is one px on a 390 px phone when the
//      plot is 358 units wide or less; on a wider screen the stage draws it 1.3 times as big),
//      r: the radius of a dot (default: 8, or less when the columns are narrow),
//      cap: the tallest stack to leave room for (default: the tallest there is),
//      cls: 'k' yellow (default, known data), 'b' blue (the student's own dots) or 'v' purple (a second data set),
//      outline: true: a smooth curve drawn just over the tops of the stacks, from one step before the smallest value
//      to one step after the largest, to show the shape of the distribution. A single empty step between two stacks
//      is bridged, so the curve shows the whole shape and not every dip,
//      owns: [values]: more dots, drawn in blue on top of the stacks at those values (the dots the student moves),
//      ownSel: which of them is chosen (it gets a heavier outline),
//      label: the title under the number line (the variable, with its unit),
//      median: a value: a marker under the number line, labelled "median 15" (it may be between two ticks),
//      mean: a value: the same marker, labelled "mean 6". Give BOTH and they are drawn as two rows, the mean above
//      the median, each a triangle under its place on the line with its label beside it, so the two can sit at the
//      same place without covering each other,
//      fmt: a function that writes a marker's value (default: at most one decimal place),
//      room: { median: true, both: true } leaves the space for a marker or the pair of markers added later,
//      hot: [values] whose stacks are outlined,
//      cells: true draws a clear button over every step of the line, empty ones included (keep W at 25 or more, so
//      each is at least 24 px wide on a phone), picked: the step chosen (a blue box),
//      cellSay: the start of each button's name for a screen reader ('Add a dot at '), for makeDotPlot's add mode,
//      gap: [from, to]: a dashed box over those steps, labelled "gap", say: a description for a screen reader }
const PAD = 6;   // drawing units of clear space at each end of a plot, so the end labels (100) stay inside the picture
function dotSvg(o) {
  const min = o.min, max = o.max, step = o.step || 1, n = Math.round((max - min) / step) + 1, W = o.W || 36, r = o.r || Math.min(8, W / 2 - 3), pitch = 2 * r + 2;
  const vals = asc(o.values || []), count = {}, room = o.room || {}, owns = o.owns || [];
  vals.forEach(v => { count[v] = (count[v] || 0) + 1; });
  const total = {};
  vals.concat(owns).forEach(v => { total[v] = (total[v] || 0) + 1; });
  const all = asc(vals.concat(owns));
  const cap = o.cap || Math.max(1, ...Object.keys(total).map(v => total[v]));
  const top = o.outline || room.outline ? 12 : 6, y0 = top + cap * pitch + 3, width = n * W, X = v => ((v - min) / step + 0.5) * W;
  const fmt = o.fmt || (v => String(+v.toFixed(1)));
  const both = o.mean !== undefined && o.median !== undefined;
  const mk = both ? null : o.mean !== undefined ? ['mean', o.mean] : o.median !== undefined ? ['median', o.median] : null;
  const marker = !!mk || room.median || room.mean;
  const H = y0 + 26 + (both || room.both ? 48 : marker ? 32 : 0) + (o.label ? 20 : 0);
  const say = o.say || 'A dot plot' + (o.label ? ' of ' + o.label.toLowerCase() : '') + ' on a number line from ' + min + ' to ' + max + (all.length ? '. The values are ' + all.join(', ') : ', with no dots yet') +
    (both ? '. The mean is ' + fmt(o.mean) + ' and the median is ' + fmt(o.median) : mk ? '. The ' + mk[0] + ' is ' + fmt(mk[1]) : '');
  const cy = j => y0 - 2 - r - j * pitch;
  let s = '<svg class="iv-plot" viewBox="' + -PAD + ' 0 ' + (width + 2 * PAD) + ' ' + H + '" style="max-width:calc(' + ((width + 2 * PAD) / 15).toFixed(2) + 'rem * var(--iv-z, 1))" role="img" aria-label="' + say + '">';
  if (o.gap) s += '<rect class="iv-gap" x="' + (X(o.gap[0]) - W / 2 + 2) + '" y="' + (y0 - 2 * pitch - 14) + '" width="' + ((o.gap[1] - o.gap[0]) / step * W + W - 4) + '" height="' + (2 * pitch + 12) + '" rx="5"/><text class="iv-t" x="' + (X(o.gap[0]) + X(o.gap[1])) / 2 + '" y="' + (y0 - pitch - 2) + '">gap</text>';
  s += '<line class="iv-ax" x1="2" y1="' + y0 + '" x2="' + (width - 2) + '" y2="' + y0 + '"/>';
  for (let i = 0; i < n; i++) {
    const v = min + i * step, lab = !o.every || v % o.every === 0;
    s += '<line class="iv-tk" x1="' + X(v) + '" y1="' + y0 + '" x2="' + X(v) + '" y2="' + (y0 + (lab ? 5 : 3)) + '"/>' + (lab ? '<text class="iv-n" x="' + X(v) + '" y="' + (y0 + 21) + '">' + v + '</text>' : '');
  }
  Object.keys(count).forEach(v => {
    const cl = (o.cls || 'k') + (o.hot && o.hot.includes(+v) ? ' hot' : '');
    for (let j = 0; j < count[v]; j++) s += '<circle class="iv-d ' + cl + '" cx="' + X(+v) + '" cy="' + cy(j) + '" r="' + r + '"/>';
  });
  const stack = Object.assign({}, count);
  owns.forEach((v, k) => { s += '<circle class="iv-d b own' + (o.ownSel === k ? ' sel' : '') + '" cx="' + X(v) + '" cy="' + cy(stack[v] || 0) + '" r="' + r + '"/>'; stack[v] = (stack[v] || 0) + 1; });
  if (o.outline && all.length) {
    // heights in dots at each step from one before the smallest value to one after the largest
    const a = all[0] - step, b = all[all.length - 1] + step, c = [];
    for (let v = a; v <= b + step / 2; v += step) c.push(total[v] || 0);
    const hgt = c.map((x, i) => Math.max(x, i && i < c.length - 1 ? Math.min(c[i - 1], c[i + 1]) - 0.5 : 0));
    const pts = hgt.map((x, i) => [X(a + i * step), y0 - 2 - (x ? x * pitch + 4 : 0)]);
    let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (let i = 0; i < pts.length - 1; i++) {       // a curve through every point, level at each one, so it never dips into a stack
      const p = pts[i], q = pts[i + 1], mx2 = (p[0] + q[0]) / 2;
      d += 'C' + mx2.toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + mx2.toFixed(1) + ' ' + q[1].toFixed(1) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1);
    }
    s += '<path class="iv-ol" d="' + d + '"/>';
  }
  if (mk) {
    const x = X(mk[1]), tx = Math.max(40, Math.min(width - 40, x));
    s += '<path class="iv-mk" d="M' + x + ' ' + (y0 + 27) + 'l-6 9h12z"/><text class="iv-t" x="' + tx + '" y="' + (y0 + 52) + '">' + mk[0] + ' ' + fmt(mk[1]) + '</text>';
  }
  if (both) [['mean', o.mean], ['median', o.median]].forEach((m, row) => {
    const x = X(m[1]), y = y0 + 28 + row * 23, left = x > width - 118;
    s += '<path class="iv-mk" d="M' + x + ' ' + y + 'l-6 9h12z"/><text class="iv-t ' + (left ? 'e' : 's') + '" x="' + (x + (left ? -11 : 11)) + '" y="' + (y + 11) + '">' + m[0] + ' ' + fmt(m[1]) + '</text>';
  });
  if (o.label) s += '<text class="iv-ti" x="' + width / 2 + '" y="' + (H - 5) + '">' + o.label + '</text>';
  if (o.picked !== undefined && o.picked !== null) s += '<rect class="iv-pk" x="' + (X(o.picked) - W / 2 + 1.5) + '" y="2" width="' + (W - 3) + '" height="' + (y0 + 21) + '" rx="5"/>';
  if (o.cells) for (let i = 0; i < n; i++) {
    const v = min + i * step;
    s += '<rect class="iv-hit" data-v="' + v + '" tabindex="0" role="button" ' + (o.cellSay ? '' : 'aria-pressed="' + (o.picked === v) + '" ') + 'aria-label="' + (o.cellSay ? o.cellSay + v + '. ' : '') + (total[v] ? plural(total[v], 'dot') : 'No dots') + ' at ' + v + '" x="' + (X(v) - W / 2) + '" y="0" width="' + W + '" height="' + (y0 + 25) + '"/>';
  }
  return s + '</svg>';
}

// makeDotPlot(host, o, ctx): a dot plot on the card. o is as for dotSvg, with:
//   name: a heading over the plot, second: { values, name, cls } a second plot on the same scale underneath,
//   add: { most: 3 }: the student adds dots to the plot (new in this lesson). A tap anywhere in the column over a
//        number puts a blue dot on top of the stack there (each column is a button, so the keyboard works too; keep
//        W at 25 or more so a column is at least 24 px wide on a phone). Undo takes the last blue dot off again.
//        A stack stops at o.cap dots. ctx.touch(true) is called once `most` dots have been added.
// Returns { values(): the values in order (with the added dots), owns(): the values of the added dots,
//           setOwns(values), show(more): redraw with more options (a median marker or outlined stacks once the card
//           is answered; second: {...} is merged into the second plot's options), mark('bad' | 'good' | ''), lock() }.
function makeDotPlot(host, o, ctx) {
  const step = o.step || 1, n = Math.round((o.max - o.min) / step) + 1, W = o.W || 36;
  const vals = asc(o.values || []), most = o.add ? o.add.most : 0;
  let more = {}, locked = false, owns = [], note = '';
  const wrap = h('<div class="iv-dp' + (o.second ? ' two' : '') + '" style="max-width:calc(' + ((n * W + 2 * PAD) / 15).toFixed(2) + 'rem * var(--iv-z, 1))"></div>');
  const pic = h('<div class="iv-pics"></div>');
  wrap.append(pic);
  let bar = null;
  function draw() {
    const one = Object.assign({}, o, more, { values: vals, second: null, add: null });
    if (o.add) Object.assign(one, { owns, cells: !locked, cellSay: 'Add a dot at ' });
    let html = (o.name ? '<p class="iv-name">' + o.name + '</p>' : '') + dotSvg(one);
    if (o.second) html += '<p class="iv-name">' + o.second.name + '</p>' + dotSvg(Object.assign({}, one, { label: o.label, cls: 'v', say: null }, o.second, more.second || {}));
    pic.innerHTML = html;
    if (bar) {
      bar.firstElementChild.disabled = locked || !owns.length;
      bar.lastElementChild.textContent = note || (owns.length ? 'Added: ' + owns.join(', ') + (owns.length === most ? '.' : ' (' + owns.length + ' of ' + most + ')') : 'No dots added yet.');
      bar.firstElementChild.hidden = locked;
    }
  }
  if (o.add) {
    const put = (t, key) => {
      const hit = t.closest && t.closest('.iv-hit');
      if (!hit || locked) return;
      const v = +hit.dataset.v, here = vals.concat(owns).filter(x => x === v).length;
      note = owns.length >= most ? 'You have added ' + most + ' dots. Use Undo to take one off.' : here >= (o.cap || 5) ? 'That stack is full.' : '';
      if (!note) owns.push(v);
      wrap.classList.remove('bad', 'good'); draw(); note = '';
      if (key) { const again = pic.querySelector('.iv-hit[data-v="' + v + '"]'); if (again) again.focus({ preventScroll: true }); }
      ctx.touch(owns.length === most);
    };
    pic.addEventListener('click', e => put(e.target, false));
    pic.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); put(e.target, true); } });
    bar = h('<div class="iv-bb"><button type="button" class="iv-cb">Undo</button><p class="iv-cap" aria-live="polite"></p></div>');
    bar.firstElementChild.onclick = () => { if (locked || !owns.length) return; owns.pop(); wrap.classList.remove('bad', 'good'); draw(); ctx.touch(false); };
    wrap.append(bar);
  }
  host.append(wrap);
  draw();
  return {
    values: () => asc(vals.concat(owns)), owns: () => owns.slice(),
    setOwns(v) { owns = v.slice(); draw(); if (ctx) ctx.touch(owns.length === most); },
    show(m) { more = Object.assign({}, more, m); draw(); },
    mark(c) { wrap.classList.remove('bad', 'good'); if (c) wrap.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- reaction timer (new in this lesson) ---------- */
// makeReact(host, ctx, o): a reaction timer, for interest only: nothing is marked from it and solve() does not need it.
// It draws one large panel. The student taps it to start; after a random wait of 1.5 to 4 seconds it turns blue, and
// the student taps again as fast as they can. The time between the change and the tap is shown in hundredths of a
// second. A tap before the change does not count as a try. Up to o.most tries (default 3) are kept and listed under
// the panel. ctx is not used (the timer never makes a card ready to check); it is there so the arguments match the
// other components. o: { most, onTime(times): called with the list of times after each try }.
// Returns { times(): the times so far, in hundredths of a second }.
function makeReact(host, ctx, o) {
  o = o || {};
  const most = o.most || 3, times = [];
  let state = 'idle', timer = 0, t0 = 0, early = false;
  const wrap = h('<div class="iv-rt"><button type="button" class="iv-pad"></button><p class="iv-cap" aria-live="polite"></p></div>');
  const pad = wrap.firstElementChild, read = wrap.lastElementChild;
  const secs = t => (t / 100).toFixed(2) + ' s';
  function paint() {
    const n = times.length, last = n ? times[n - 1] : 0;
    pad.className = 'iv-pad ' + state;
    pad.disabled = state === 'full';
    pad.innerHTML = state === 'wait' ? '<b>Wait for blue…</b>'
      : state === 'go' ? '<b>Tap!</b>'
      : early ? '<b>Too soon.</b><span>That one does not count. Tap to start again.</span>'
      : state === 'full' ? '<b>' + last + '</b><span>hundredths of a second (' + secs(last) + '). That was your last try.</span>'
      : n ? '<b>' + last + '</b><span>hundredths of a second (' + secs(last) + '). Tap for try ' + (n + 1) + ' of ' + most + '.</span>'
      : '<b>Tap here to start</b><span>Then tap again as soon as this panel turns blue.</span>';
    read.textContent = n ? 'Your ' + (n === 1 ? 'time' : 'times') + ' in hundredths of a second: ' + times.join(', ') : 'No times yet. You can answer without using the timer.';
  }
  function press() {
    if (state === 'full') return;
    if (state === 'idle') {
      early = false; state = 'wait';
      timer = setTimeout(() => { if (!pad.isConnected) return; state = 'go'; t0 = performance.now(); paint(); }, 1500 + Math.random() * 2500);
    } else if (state === 'wait') {
      clearTimeout(timer); early = true; state = 'idle';
    } else {
      times.push(Math.max(1, Math.round((performance.now() - t0) / 10)));
      state = times.length >= most ? 'full' : 'idle';
      if (o.onTime) o.onTime(times.slice());
    }
    paint();
  }
  // The tap is timed from the moment the finger or mouse goes down. A click with no pointer (the keyboard, or a
  // screen reader) is taken as well.
  pad.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); pad.focus({ preventScroll: true }); press(); });
  pad.addEventListener('click', e => { if (e.detail === 0) press(); });
  host.append(wrap);
  paint();
  return { times: () => times.slice() };
}

/* ---------- the data (all made up; the numbers are in the brief's Numbers section) ---------- */
const more = (a, b) => Object.assign({}, a, b);
// Reaction times in hundredths of a second: 15 Year 7 students, and 15 adults in the order collected.
const STU = [19, 19, 20, 20, 20, 21, 21, 22, 23, 24, 25, 27, 28, 30, 31];
const ADD5 = [28, 20, 23], PRE5 = [19, 19, 20, 20, 21, 21, 22, 24, 25, 27, 30, 31];   // card 5: the three to add, and the 12 already on the plot
const A = [25, 31, 22, 28, 24, 78, 26, 21, 29, 25, 34, 23, 27, 24, 28];
const AS = asc(A), A14 = AS.slice(0, 14);                                              // in order; and without the mis-timed trial
const BEFORE = [4, 5, 5, 6, 6, 6, 7, 7, 8, 8, 9], AFTER = [6, 7, 7, 8, 8, 9, 9, 9, 10, 10, 12];   // paper plane flights in metres
const UNIT = 'hundredths of a second', TLABEL = 'Reaction time (hundredths of a second)';

const PLOT5 = { values: PRE5, min: 18, max: 31, W: 24.5, r: 7, cap: 4, label: TLABEL };
const PLOTS = { values: STU, min: 18, max: 31, W: 24.5, r: 7, cap: 3, label: TLABEL };
const PAIR = { values: STU, min: 19, max: 34, W: 21, every: 2, cap: 3, name: 'Year 7 students', second: { values: A14, cap: 2, name: 'Adults (without the mis-timed trial)', label: TLABEL } };
const PLANE = { values: BEFORE, min: 4, max: 12, W: 34, r: 6.5, cap: 3, name: 'Before the change', second: { values: AFTER, name: 'After the change', label: 'Distance (m)' } };
// The two plots of a pair as a still picture (a Why? panel or a bridge). extra: { a: {...}, b: {...} } more options for each.
const twoPic = (P, extra) => '<div class="iv-dp wy"><p class="iv-name">' + P.name + '</p>' + dotSvg(more(P, extra && extra.a)) + '<p class="iv-name">' + P.second.name + '</p>' + dotSvg(more(more(P, { cls: 'v' }), more(P.second, extra && extra.b))) + '</div>';
const MED = { a: { median: 22 }, b: { median: 25.5 } };
const one = plot => stage => makeDotPlot(stage, plot, null);
const ACARDS = { per: 8, cap: 'Adults’ times in hundredths of a second, in order.' };

// The five parts of an investigation, as a numbered row. on: the parts to pick out (0 to 4).
const STEPS = ['Question', 'Plan', 'Display', 'Summary', 'Conclusion'];
const stepsPic = on => '<ol class="iv-steps">' + STEPS.map((s, i) => '<li' + (on && on.includes(i) ? ' class="on"' : '') + '><span>' + (i + 1) + '</span>' + s + '</li>').join('') + '</ol>';

let MINE = [];   // the student's own times from the timer on card 2, for its Why? panel

/* ---------- cards ---------- */
// A single-choice card, or the second part of a two-part card. q: { draw(stage, p1), keep: true (leave the stage as
// part 1 left it), items, ans, fb, win, done(pic, p1), three, one or cols (the layout of the choices) }
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  if (!q.draw && !q.keep) stage.hidden = true;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('iv-three');
  if (q.one) ch.wrap.classList.add('iv-one');
  if (q.cols) ch.wrap.classList.add('iv-cols');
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
  prompt: 'Do Year 7 students react faster than adults? Which data could answer this question?',
  sub: 'People often say that the young have the fastest reflexes, in sport and in gaming. An investigation tests a claim like that with a data set.',
  why: () => whyBox('<div class="iv-pairs">' + cardsPic([24, 22], { names: ['Student', 'Adult'], cap: 'One pair' }) + cardsPic([20, 27], { names: ['Student', 'Adult'], cap: 'Another pair' }) + '</div>', 17, [
    'With one student and one adult, the answer depends on who was picked. In one pair the adult is faster (22 hundredths of a second against 24). In another pair the student is (20 against 27).',
    'The question is about two groups, so it needs times from many people in each. A vote would show what people believe, and that is a different question.'
  ]),
  build: choice({
    items: ['One student’s time and one adult’s time', 'Reaction times for a group of students and a group of adults', 'A vote on who people think is faster'], ans: 1, one: true,
    fb: ['One student and one adult are two people, not two groups. If that student happened to be a slow one, what would the data seem to say about students?', ,
      'A vote records what people believe. The question is about how fast people react, so what would have to be measured?'],
    win: 'Reaction times for a group of students and a group of adults. The question is about two groups, so it needs measurements from many people in each.'
  })
},

/* 2 */ {
  prompt: 'Try the reaction timer, up to three times. Why does an investigation take several measurements from each person?',
  sub: 'Times are in hundredths of a second: 25 means 0.25 of a second.',
  why: () => {
    const own = MINE.length > 1 && new Set(MINE).size > 1, t = own ? MINE : [24, 21, 27], st = stats(t);
    return whyBox(cardsPic(t, { names: t.map((_, i) => 'Try ' + (i + 1)), cap: own ? 'Your own times' : 'One person’s three tries (made up)' }), 13, [
      (own ? 'Your own tries were ' : 'A person’s three tries might be ') + andList(t) + ' hundredths of a second: the same person and the same test, but times that are ' + (st.range) + ' apart.',
      'A single try could be an unusually quick one or an unusually slow one. Several tries show what is typical for that person.'
    ]);
  },
  build(stage, ctl, ctx) {
    MINE = [];
    makeReact(stage, ctx, { onTime: t => { MINE = t; } });
    const ch = makeChoices(ctl, ['To make the test take longer', 'The first try is always wrong', 'Measurements vary from try to try'], ctx);
    ch.wrap.classList.add('iv-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        return s === 0 ? 'A test is not better just because it is longer. If you tapped three times in a row, would you expect exactly the same time on each try?'
          : 'A first try can be slow, but it can also be the best of the three. Would you expect your three times to be exactly the same?';
      },
      win: () => 'Measurements vary from try to try. One try could be a lucky or an unlucky one, so several tries give a fairer picture of each person.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 3 */ {
  prompt: 'Fifteen adults took the same test. One of their times stands far from the rest. Tap it.',
  sub: 'Made-up data: each adult’s best time from three tries, in hundredths of a second, in the order collected.',
  why: () => whyBox(cardsPic(A, { per: 8, hi: { 5: 'ring' }, cap: 'Adults’ times in hundredths of a second' }), 19, [
    'Fourteen of the times are between 21 and 34 hundredths of a second, so they are all fairly close together.',
    'The other one is 78, which is 44 more than the next longest. A value far from the rest of the data is an outlier.'
  ]),
  build(stage, ctl, ctx) {
    const tc = makeTapCards(stage, A, ctx, { per: 8, cap: 'Adults’ times in hundredths of a second, in the order collected.' });
    return {
      pic: tc,
      check() {
        const v = tc.value();
        if (v === 78) return true;
        tc.mark('bad');
        return v === 34 ? '34 is the longest of the ordinary times, but 31 is only 3 less than it. Look for a time with nothing near it.'
          : v === 21 ? '21 is the shortest time, but 22 is right beside it. Look for a time that is a long way from all the others.'
          : 'That time has others close to it. Look for a time that is a long way from all the others.';
      },
      win: () => '78. The other 14 times are between 21 and 34, and 78 is more than twice the next longest.',
      won() { tc.mark('good'); tc.lock(); },
      solve() { tc.set(5); },
      recap: () => 'One adult’s time, 78, stands far from the other 14.'
    };
  },
  then: {
    prompt: 'The 78 is an outlier. What should be done with it?',
    why: () => whyBox(cardsPic(A, { per: 8, hi: { 5: 'ring' }, cap: 'Mean 29.7 with the 78, and 26.2 without it' }), 19, [
      'A best time of 78 could be a real slow reaction, or something could have gone wrong. Checking is the only way to know. With it, the adults’ mean is ' + mx('445 ÷ 15 ≈ 29.7') + '. Without it, ' + mx('367 ÷ 14 ≈ 26.2') + '.',
      'Deleting it quietly, or swapping it for another number, hides what happened. Saying what was found and giving both results lets a reader judge.'
    ]),
    build: choice({
      keep: true,
      items: ['Delete it, because it is far from the others, and say nothing', 'Change it to the mean of the other times', 'Check how it was measured, and report the results with it and without it'], ans: 2, one: true,
      fb: ['It may be a mistake, but it may be a real slow reaction, and a reader could not tell that anything had been removed. What could be done to find out which it is?',
        'A changed value is a made-up value: nobody reacted in that time. What could be done to find out whether the 78 is a mistake?'],
      win: 'Check it, then report both. Here the check found that the timer had jammed for this adult, so the trial was mis-timed. The results will be given with it and without it.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A statistical <b>investigation</b> has a <b>question</b>, a <b>plan</b> for collecting data, a <b>display</b>, a <b>summary</b>, and a <b>conclusion</b> that answers the question.',
  sub: 'So far: the question, the plan, and a check of the data. Next, display the data and summarise it.',
  show(stage) { stage.append(h(stepsPic([0, 1]))); }
},

/* 5 */ {
  prompt: 'Here are the students’ times on a dot plot. Three are still to be added: 28, 20 and 23. Add them.',
  sub: 'Made-up data: the best times of 15 Year 7 students, in hundredths of a second. Tap above a number to put a dot there.',
  why: () => whyBox(dotSvg(more(PLOTS, { W: 21, hot: [20, 23, 28] })), 19, [
    'Each dot is one student. Nobody was at 28 or 23 yet, so each of those starts a new stack. Two students were already at 20, so the third dot goes on top of them.',
    'The finished plot shows the whole group at once: 11 of the 15 students took 25 hundredths of a second or less, and a few took longer, up to 31.'
  ]),
  build(stage, ctl, ctx) {
    const p = makeDotPlot(stage, more(PLOT5, { add: { most: 3 } }), ctx);
    return {
      p,
      check() {
        const own = asc(p.owns()), need = asc(ADD5);
        if (own.join() === need.join()) return true;
        p.mark('bad');
        const twice = own.find((v, i) => i && own[i - 1] === v);
        if (twice !== undefined && need.includes(twice)) return 'You have put more than one new dot at ' + twice + ', but ' + twice + ' is in the list only once. Use Undo, then add each of the three times once.';
        const off = own.find(v => !need.includes(v));
        return 'One of your blue dots is at ' + off + ', and ' + off + ' is not one of the three times to add. Use Undo, then read the numbers under the line: each mark is one hundredth of a second.';
      },
      win: () => 'All 15 students are now on the plot. The new dot at 20 went on top of the two already there: three students with the same time make a stack of three.',
      won() { p.mark('good'); p.lock(); },
      solve() { p.setOwns(ADD5); }
    };
  }
},

/* 6 */ {
  prompt: 'All 15 students are on the plot now. What is the median of their times?',
  why: () => whyBox(dotSvg(more(PLOTS, { W: 21, median: 22 })), 19, [
    'In order, the first seven dots are 19, 19, 20, 20, 20, 21 and 21. The 8th dot is at 22, and seven more come after it.',
    'So the median is 22 hundredths of a second. Seven students were faster than that and seven were slower.'
  ]),
  build: typed({
    draw: one(more(PLOTS, { room: { median: true } })),
    label: 'Median', unit: UNIT, ans: 22,
    fb: v => v === 21 ? 'That is one dot short of the middle. With 15 dots, the middle one has 7 dots on each side. Count from the left, going up each stack before you move along.'
      : v === 23 ? 'That is one dot past the middle. With 15 dots, the middle one has 7 dots on each side. Count from the left, going up each stack before you move along.'
      : v === 20 ? 'That is the tallest stack, which is the mode. The median is the middle dot when all 15 are counted in order.'
      : v === 24.5 || v === 24 || v === 25 ? 'That is about the middle of the number line, but the dots are not spread evenly along it. Count the dots, not the marks on the line.'
      : v === 8 ? 'The 8th dot is the middle one. The median is the time that dot shows: read the number under it.'
      : v === 15 ? 'That is the number of students. The median is the time shown by the middle dot.'
      : v < 19 || v > 31 ? 'Every time on the plot is between 19 and 31, so the middle one must be too. Count along the dots to the middle one.'
      : 'With 15 dots, the middle one has 7 dots on each side. Count from the left, going up each stack before you move along.',
    win: '22 hundredths of a second. It is the 8th of the 15 dots, with seven dots before it and seven after.',
    done(p) { p.show({ median: 22 }); }
  })
},

/* 7 */ {
  prompt: 'Here are the adults’ 15 times in order, with the mis-timed trial still in. What is their median?',
  why: () => whyBox(cardsPic(AS, { per: 8, hi: { 7: 'ring' }, cap: 'The 8th of the 15 times' }), 19, [
    'With 15 times in order, the median is the 8th: seven times are shorter than 26 and seven are longer. The 78 counts as one time, however long it is.',
    'Leave the 78 out and 14 times remain. The median is then halfway between the 7th and 8th, 25 and 26, which is 25.5. The outlier moved the mean by more than 3, but it hardly moves the median.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic(AS, ACARDS))); },
    label: 'Median', unit: UNIT, ans: 26,
    fb: v => v === 25 ? 'That is one card short of the middle. With 15 cards, the middle one has 7 cards on each side.'
      : v === 27 ? 'That is one card past the middle. With 15 cards, the middle one has 7 cards on each side.'
      : v === 25.5 ? 'That is the median of 14 times. For this question the 78 is still in, so there are 15 times and one of them is in the middle.'
      : v === 8 ? 'The 8th card is the middle one. The median is the time on that card.'
      : v === 15 ? 'That is the number of adults. The median is the time on the middle card.'
      : v >= 29 && v <= 30 ? 'That is the mean, which the 78 pulls up. The median is the middle card when the 15 are in order.'
      : v === 49.5 ? 'Halfway between the shortest and the longest time is not the median. The median is the middle card when the 15 are in order.'
      : v === 78 ? 'That is the mis-timed trial, at the end of the list. The median is the middle card.'
      : 'The cards are in order already. With 15 of them, the middle one has 7 cards on each side.',
    win: '26 hundredths of a second. It is the 8th of the 15 times. The 78 is one card at the end of the list, however large it is.'
  })
},

/* 8 */ {
  prompt: 'Back to the students. What is the range of their times?',
  why: () => whyBox(dotSvg(more(PLOTS, { W: 21, hot: [19, 31] })), 19, [
    'The shortest time is 19 and the longest is 31. The range is the distance between them: ' + mx('31 − 19 = 12') + ' hundredths of a second.',
    'The median says where the middle of the group is. The range says how spread out the group is. A summary of a group needs both.'
  ]),
  build: typed({
    draw: one(PLOTS),
    label: 'Range', unit: UNIT, ans: 12,
    fb: v => v === 31 ? 'That is the longest time. The range is how far the times spread: compare the longest with the shortest.'
      : v === 19 ? 'That is the shortest time. The range is how far the times spread: compare the shortest with the longest.'
      : v === 50 ? 'You added the shortest and the longest. The range is the distance between them.'
      : v === 13 ? 'The number line starts at 18, but no student took 18. The range goes from the shortest time that has a dot to the longest.'
      : v === 14 ? 'There are 14 marks on the number line, but the range is a distance between two times: the shortest that has a dot and the longest.'
      : v === 15 ? 'That is the number of students. The range compares the shortest time with the longest.'
      : v === 22 ? 'That is the median, the middle of the group. The range measures how spread out the group is.'
      : 'Find the shortest time and the longest time on the plot. The range is the distance between them.',
    win: '12 hundredths of a second. The longest time is 31 and the shortest is 19, and ' + mx('31 − 19 = 12') + '.',
    done(p) { p.show({ hot: [19, 31] }); },
    recap: 'The students’ range is 12 hundredths of a second.'
  }),
  then: {
    prompt: 'Now the adults. Leave out the mis-timed trial. What is the range of the other 14 times?',
    why: () => whyBox(cardsPic(AS, { per: 8, out: [14], hi: { 0: 'ring', 13: 'ring' }, cap: 'Range 13 without the 78, and 57 with it' }), 19, [
      'Without the 78 the longest time is 34 and the shortest is 21: ' + mx('34 − 21 = 13') + '. The students’ range was 12, so the two groups are spread out by about the same amount.',
      'The range uses only the two end values, so one outlier changes it completely: ' + mx('78 − 21 = 57') + '. That is why the report gives it both ways.'
    ]),
    build: typed({
      draw(stage) { stage.replaceChildren(h(cardsPic(AS, { per: 8, out: [14], cap: 'Adults’ times in order, with the mis-timed trial left out.' }))); },
      label: 'Range', unit: UNIT, ans: 13,
      fb: v => v === 57 ? 'That range still includes the 78. The mis-timed trial is left out here, so which card is now the longest time?'
        : v === 34 ? 'That is the longest of the 14 times. The range is the distance from the shortest to the longest.'
        : v === 21 ? 'That is the shortest time. The range is the distance from the shortest to the longest.'
        : v === 55 ? 'You added the shortest and the longest. The range is the distance between them.'
        : v === 14 ? 'That is how many times are left. The range compares the shortest of them with the longest.'
        : v === 12 ? 'That is the students’ range. Work out the adults’ own range from the cards.'
        : 'Find the shortest and the longest of the 14 times that are left. The range is the distance between them.',
      win: '13 hundredths of a second: ' + mx('34 − 21 = 13') + '. With the mis-timed trial it would be ' + mx('78 − 21 = 57') + ', more than four times as much.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Compare two groups with a measure of <b>centre</b> (the median) and a measure of <b>spread</b> (the range), and look at how much the two plots <b>overlap</b>.',
  sub: 'The adults’ plot leaves out the mis-timed trial. Their median is 26 with it and 25.5 without it.',
  show(stage) { stage.append(h(twoPic(PAIR, MED))); }
},

/* 10 */ {
  prompt: 'Leo says: “Every student was faster than every adult.” Is he right?',
  sub: 'Look at the whole of each distribution. A shorter time is a faster reaction.',
  why: () => whyBox(twoPic(PAIR), 19, [
    'The five fastest students (19, 19, 20, 20 and 20) did beat every adult. But the other ten took 21 or more, and the fastest adult took 21.',
    'The slowest student took 31, which is longer than 12 of the 14 adults took. The two groups share most of the number line, so “every” is wrong.'
  ]),
  build: choice({
    draw: one(PAIR),
    items: ['True: the students’ plot is further left', 'False: the two plots overlap', 'A dot plot cannot show this'], ans: 1, three: true,
    fb: ['Find the slowest student on the top plot, then look at the adults’ plot. Are there adults with shorter times than that student?', ,
      'Both plots use the same number line, so any student can be compared with any adult. Find the slowest student, then look for adults with shorter times.'],
    win: 'False. The plots overlap from 21 to 31: ten of the 15 students are in that stretch, and so are 13 of the 14 adults.'
  })
},

/* 11 */ {
  prompt: 'Which conclusion is best supported by the data?',
  why: () => whyBox(twoPic(PAIR, MED), 19, [
    'The students’ median is 22 hundredths of a second. The adults’ is 26, or 25.5 without the mis-timed trial. So a typical student was about 4 hundredths of a second faster than a typical adult.',
    'That is not true of every person: four students were slower than the adults’ median, and one adult was faster than the students’ median. A good conclusion says both things.'
  ]),
  build: choice({
    draw: one(PAIR),
    items: ['The fastest time of all, 19, was a student’s, so students react faster than adults.',
      'Some adults were faster than some students, so the data shows no difference.',
      'Students were typically faster (a median of 22 against about 26), but the two groups overlap a lot.'], ans: 2, cols: true,
    fb: ['That conclusion rests on the fastest one or two people. It says nothing about the other students, and some of them were slower than most of the adults. Look for a conclusion that uses the whole of each group.',
      'The groups do overlap, but that is not the same as no difference. Compare the middle of each group: is the middle of the dots in the same place on both plots?'],
    win: 'The third one. It compares the centres of the two groups and says how much they overlap, so it claims what the data shows and no more.'
  })
},

/* 12 */ {
  prompt: 'A headline says: “This proves that all teenagers react faster than all adults.” Why is that too strong?',
  why: () => whyBox(twoPic(PAIR, MED), 19, [
    'The data is 30 people from one place, and the students were all in Year 7. Another 30 people could give different medians, so it cannot prove anything about all teenagers and all adults.',
    'Even in this data the word “all” is wrong, because the groups overlap. A fair conclusion names its data: “Among 15 Year 7 students and 15 adults we tested, the students’ median time was lower.”'
  ]),
  build: choice({
    draw: one(PAIR),
    items: ['The data is 15 students and 15 adults from one place', 'The two medians are equal, so there is no difference', 'A reaction time is too short to be measured'], ans: 0, three: true,
    fb: [, 'Compare the middle of each plot: the two medians are not the same. Look at the headline again. Who does the word “all” include?',
      'The timer measured it, to the nearest hundredth of a second. The trouble with the headline is how much it claims. Who does “all teenagers” include?'],
    win: 'The data is 15 students and 15 adults from one place. It shows what these 30 people did, and it cannot prove anything about all teenagers and all adults.'
  })
},

/* 13 */ {
  prompt: 'Which changes would make this investigation better? Choose all that apply.',
  why: () => whyBox(stepsPic([1]), 11, [
    'These are changes to the plan. With more people in each group, one unusual person matters less, and the medians are less likely to come out differently next time.',
    'The same test and the same number of tries for everyone make the comparison fair. If only the students practised, or the slowest people were dropped, a difference could come from that and not from age.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['More people in each group', 'Letting the students practise first', 'The same test and the same number of tries for everyone', 'Leaving out the slowest people'], ctx, true);
    return {
      check() {
        const s = ch.sel();
        if (s.length === 2 && s.includes(0) && s.includes(2)) return true;
        if (s.includes(1)) { ch.mark(1, 'bad'); return 'If only one group practises, a difference between the groups could come from the practice and not from age. Would that be a fair comparison?'; }
        if (s.includes(3)) { ch.mark(3, 'bad'); return 'Slow times are part of how a group reacts. If they are dropped, the group looks faster than it is. Think about the 78: it was checked first, and the results are given with it and without it.'; }
        return 'What you chose is right, but it is not everything. Go through the others one at a time: would it make the comparison fairer, or the result easier to trust?';
      },
      win: () => 'More people, and the same test for everyone. More people make one unusual person matter less. The same conditions mean a difference comes from the groups and not from the test.',
      won() { ch.mark(0, 'good'); ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([0, 2]); }
    };
  }
},

/* 14 */ {
  prompt: 'Zoe changed the wings of her paper plane so that it would fly further. Did the change improve the flights?',
  sub: 'Made-up data: 11 flights before the change and 11 after, to the nearest metre.',
  why: () => whyBox(twoPic(PLANE, { a: { median: 6 }, b: { median: 9 } }), 18, [
    'With 11 dots, the median is the 6th: 6 m before the change and 9 m after. Ten of the 11 flights after the change went further than the median flight before it.',
    'The ranges are 5 m and 6 m, so the flights vary about as much as before. The 12 m flight is one throw. The whole group moving up the line is the evidence.'
  ]),
  build: choice({
    draw: one(PLANE),
    items: ['No: some flights before the change went further than some flights after it',
      'Yes: the median is higher and the spread is about the same',
      'Yes: one flight after the change was the longest of all'], ans: 1, cols: true,
    fb: ['The two plots do overlap, as the two reaction-time plots did. But compare the middle of each one: where is the 6th of the 11 dots before the change, and after it?', ,
      'The longest flight did come after the change, but one flight could be a lucky throw. What do all 11 flights after the change show, compared with the 11 before?'],
    win: 'Yes: the median went from 6 m to 9 m, and the ranges are about the same (5 m, then 6 m).'
  })
},

/* 15 */ {
  prompt: 'Three students talk about the reaction-time investigation. Agree with the ones whose reasoning is sound.',
  why: () => whyBox(twoPic(PAIR, MED), 19, [
    'Ava: the fastest time, 19, was a student’s, but the slowest student took longer than 12 of the 14 adults on the plot. One person does not describe a group.',
    'Ben: the medians were 22 and about 26, and the plots shared the line from 21 to 31. Cam: the data was 15 Year 7 students and 15 adults from one place, and a conclusion that says so does not claim too much.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“The fastest time was a student’s, so students are faster.”', agree: false,
        hint: 'How many people is that claim about? Think about the slowest student as well.', why: 'Students were typically faster, but one time cannot show that. Compare the centre and the spread of each group.' },
      { who: who[1], say: '“The students’ median was lower, and the two groups overlapped.”', agree: true,
        hint: 'Think back to the two dot plots. Where were the medians, and did the plots share part of the line?', why: 'It compares the centres of the groups and says that they overlap.' },
      { who: who[2], say: '“A conclusion should say what the data was and who it came from.”', agree: true,
        hint: 'Think about the headline that said “all teenagers”. What did it leave out?', why: 'Then a reader can judge how far the conclusion reaches.' }
    ], ctx);
    $('.claims', ctl).classList.add('iv-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ava’s reasoning rests on one time. Ben and Cam describe a good conclusion: it compares whole groups, and it says what the data was.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'A question and some data'], [4, 'Display and summarise'], [9, 'Conclude']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'An investigation goes from a question to a conclusion that the data supports.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap iv-recap">' +
    '<li><span><b>Question, plan, display, summary, conclusion.</b></span></li>' +
    '<li><span>Compare groups by their <b>centre</b> and <b>spread</b>, and by how much they <b>overlap</b>.</span></li>' +
    '<li><span>Check unusual values, and say what you did with them.</span></li>' +
    '<li><span>A conclusion is about the data you have. Try it with your own class’s data.</span></li></ul>'));
}
