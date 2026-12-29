// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['distribution', 'symmetric', 'skewed', 'bi-modal', 'outlier', 'median', 'mean'];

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

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="sd-wy"><div class="sd-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="sd-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
  const list = h('<div class="sd-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="sd-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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

/* ---------- dot plots ---------- */
// dotSvg(o): a dot plot as an SVG string, drawn from a list of values: one dot for each value, stacked above a
// number line with a tick for every step from o.min to o.max. (From median-mode-and-range, the-mean and
// choosing-an-average; this lesson adds outline, owns, cells and gap.)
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
//      cells: true draws a clear button over every step of the line, empty ones included, for makeDotPlot's pick
//      mode (keep W at 25 or more, so each is at least 24 px wide on a phone), picked: the step chosen (a blue box),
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
  let s = '<svg class="sd-plot" viewBox="' + -PAD + ' 0 ' + (width + 2 * PAD) + ' ' + H + '" style="max-width:calc(' + ((width + 2 * PAD) / 15).toFixed(2) + 'rem * var(--sd-z, 1))" role="img" aria-label="' + say + '">';
  if (o.gap) s += '<rect class="sd-gap" x="' + (X(o.gap[0]) - W / 2 + 2) + '" y="' + (y0 - 2 * pitch - 14) + '" width="' + ((o.gap[1] - o.gap[0]) / step * W + W - 4) + '" height="' + (2 * pitch + 12) + '" rx="5"/><text class="sd-t" x="' + (X(o.gap[0]) + X(o.gap[1])) / 2 + '" y="' + (y0 - pitch - 2) + '">gap</text>';
  s += '<line class="sd-ax" x1="2" y1="' + y0 + '" x2="' + (width - 2) + '" y2="' + y0 + '"/>';
  for (let i = 0; i < n; i++) {
    const v = min + i * step, lab = !o.every || v % o.every === 0;
    s += '<line class="sd-tk" x1="' + X(v) + '" y1="' + y0 + '" x2="' + X(v) + '" y2="' + (y0 + (lab ? 5 : 3)) + '"/>' + (lab ? '<text class="sd-n" x="' + X(v) + '" y="' + (y0 + 21) + '">' + v + '</text>' : '');
  }
  Object.keys(count).forEach(v => {
    const cl = (o.cls || 'k') + (o.hot && o.hot.includes(+v) ? ' hot' : '');
    for (let j = 0; j < count[v]; j++) s += '<circle class="sd-d ' + cl + '" cx="' + X(+v) + '" cy="' + cy(j) + '" r="' + r + '"/>';
  });
  const stack = Object.assign({}, count);
  owns.forEach((v, k) => { s += '<circle class="sd-d b own' + (o.ownSel === k ? ' sel' : '') + '" cx="' + X(v) + '" cy="' + cy(stack[v] || 0) + '" r="' + r + '"/>'; stack[v] = (stack[v] || 0) + 1; });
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
    s += '<path class="sd-ol" d="' + d + '"/>';
  }
  if (mk) {
    const x = X(mk[1]), tx = Math.max(40, Math.min(width - 40, x));
    s += '<path class="sd-mk" d="M' + x + ' ' + (y0 + 27) + 'l-6 9h12z"/><text class="sd-t" x="' + tx + '" y="' + (y0 + 52) + '">' + mk[0] + ' ' + fmt(mk[1]) + '</text>';
  }
  if (both) [['mean', o.mean], ['median', o.median]].forEach((m, row) => {
    const x = X(m[1]), y = y0 + 28 + row * 23, left = x > width - 118;
    s += '<path class="sd-mk" d="M' + x + ' ' + y + 'l-6 9h12z"/><text class="sd-t ' + (left ? 'e' : 's') + '" x="' + (x + (left ? -11 : 11)) + '" y="' + (y + 11) + '">' + m[0] + ' ' + fmt(m[1]) + '</text>';
  });
  if (o.label) s += '<text class="sd-ti" x="' + width / 2 + '" y="' + (H - 5) + '">' + o.label + '</text>';
  if (o.picked !== undefined && o.picked !== null) s += '<rect class="sd-pk" x="' + (X(o.picked) - W / 2 + 1.5) + '" y="2" width="' + (W - 3) + '" height="' + (y0 + 21) + '" rx="5"/>';
  if (o.cells) for (let i = 0; i < n; i++) {
    const v = min + i * step;
    s += '<rect class="sd-hit" data-v="' + v + '" tabindex="0" role="button" aria-pressed="' + (o.picked === v) + '" aria-label="' + (count[v] ? plural(count[v], 'dot') : 'No dots') + ' at ' + v + '" x="' + (X(v) - W / 2) + '" y="0" width="' + W + '" height="' + (y0 + 25) + '"/>';
  }
  return s + '</svg>';
}

// makeDotPlot(host, o, ctx): a dot plot on the card. o is as for dotSvg, with:
//   name: a heading over the plot, second: { values, name, cls } a second plot on the same scale underneath,
//   pick: true: the student taps a step of the number line to choose it, with or without dots there (the whole
//         column over the step takes the tap). ctx.touch(true) is called when one is chosen,
//   drag: { values: [..], lo, hi, onMove(values) }: more dots, blue, that the student moves along the line between
//         lo and hi (choosing-an-average moved one dot; here several can be moved). A dot is dragged; or the line is
//         tapped away from the blue dots and the blue dot furthest left goes there; or a blue dot is tapped to choose
//         it and the two buttons under the plot move it a step at a time, with Next dot to change which one (also
//         the keyboard path). A marker for the mean and one for the median are drawn under the line and move as the
//         dots move. The plot does not call ctx.touch for a move: the card decides what a move unlocks, in onMove.
// Returns { values(): the values in order (with the moved dots), owns(): where the moved dots are, setOwns(values),
//           picked(): the step chosen in pick mode (null for none), pick(value),
//           show(more): redraw with more options (markers, an outline or a gap box once the card is answered;
//           second: {...} is merged into the second plot's options), mark('bad' | 'good' | ''), lock() }.
function makeDotPlot(host, o, ctx) {
  const step = o.step || 1, n = Math.round((o.max - o.min) / step) + 1, W = o.W || 36;
  const vals = asc(o.values || []);
  let more = {}, locked = false, owns = o.drag ? o.drag.values.slice() : [], sel = 0, picked = null, dragging = false;
  const wrap = h('<div class="sd-dp' + (o.second ? ' two' : '') + (o.drag ? ' drag' : '') + '" style="max-width:calc(' + ((n * W + 2 * PAD) / 15).toFixed(2) + 'rem * var(--sd-z, 1))"></div>');
  const pic = h('<div class="sd-pics"></div>');
  wrap.append(pic);
  const all = () => asc(vals.concat(owns));
  let bar = null;
  function draw() {
    const one = Object.assign({}, o, more, { values: vals, second: null, drag: null });
    if (o.drag) { const st = stats(all()); Object.assign(one, { owns, ownSel: locked ? -1 : sel, mean: st.mean, median: st.median }); }
    if (o.pick) Object.assign(one, { cells: !locked, picked });
    let html = (o.name ? '<p class="sd-name">' + o.name + '</p>' : '') + dotSvg(one);
    if (o.second) html += '<p class="sd-name">' + o.second.name + '</p>' + dotSvg(Object.assign({}, one, { label: o.label, cls: 'v', say: null }, o.second, more.second || {}));
    pic.innerHTML = html;
    if (bar) { bar.children[0].disabled = locked || owns[sel] <= o.drag.lo; bar.children[2].disabled = locked || owns[sel] >= o.drag.hi; bar.hidden = locked; }
  }
  if (o.drag) {
    const d = o.drag;
    const move = v => {
      v = Math.max(d.lo, Math.min(d.hi, v));
      if (locked || v === owns[sel]) return;
      owns[sel] = v; wrap.classList.remove('bad', 'good'); draw();
      if (d.onMove) d.onMove(owns.slice());
    };
    const at = e => { const b = $('svg', pic).getBoundingClientRect(); return o.min + Math.round(((e.clientX - b.left) / b.width * (n * W + 2 * PAD) - PAD) / W - 0.5) * step; };
    pic.addEventListener('pointerdown', e => {
      if (locked) return;
      e.preventDefault(); dragging = true;
      try { pic.setPointerCapture(e.pointerId); } catch (_) {}
      const v = at(e), near = owns.map((x, k) => [Math.abs(x - v), k]).sort((p, q) => p[0] - q[0] || q[1] - p[1])[0];
      if (near[0] <= step) { sel = near[1]; draw(); }                        // on or beside a blue dot: pick it up
      else { sel = owns.indexOf(Math.min(...owns)); move(v); }               // on the line: the blue dot furthest left goes there
    });
    pic.addEventListener('pointermove', e => { if (dragging) move(at(e)); });
    ['pointerup', 'pointercancel'].forEach(t => pic.addEventListener(t, () => { dragging = false; }));
    bar = h('<div class="sd-bb"><button type="button" class="sd-cb" aria-label="Move the chosen blue dot one step left">← Dot</button><button type="button" class="sd-cb" aria-label="Choose the next blue dot">Next dot</button><button type="button" class="sd-cb" aria-label="Move the chosen blue dot one step right">Dot →</button></div>');
    bar.children[0].onclick = () => move(owns[sel] - step);
    bar.children[1].onclick = () => { if (!locked) { sel = (sel + 1) % owns.length; draw(); } };
    bar.children[2].onclick = () => move(owns[sel] + step);
    wrap.append(bar);
  }
  if (o.pick) {
    const choose = (t, key) => {
      const hit = t.closest && t.closest('.sd-hit');
      if (!hit || locked) return;
      picked = +hit.dataset.v; wrap.classList.remove('bad', 'good'); draw();
      if (key) { const again = pic.querySelector('.sd-hit[data-v="' + picked + '"]'); if (again) again.focus({ preventScroll: true }); }
      ctx.touch(true);
    };
    pic.addEventListener('click', e => choose(e.target, false));
    pic.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); choose(e.target, true); } });
  }
  host.append(wrap);
  draw();
  return {
    values: all, owns: () => owns.slice(),
    setOwns(v) { owns = v.slice(); draw(); },
    picked: () => picked,
    pick(v) { picked = v; draw(); },
    show(m) { more = Object.assign({}, more, m); draw(); },
    mark(c) { wrap.classList.remove('bad', 'good'); if (c) wrap.classList.add(c); },
    lock() { locked = true; dragging = false; draw(); }
  };
}

// Several small dot plots, each with a name over it: one under another on a phone, side by side on a wider screen.
// plots: [{ name, ...dotSvg options }]. extra is merged into every plot (an outline once the card is answered).
const trioPic = (plots, extra) => '<div class="sd-trio n' + plots.length + '">' + plots.map(p => '<div class="sd-tp"><p class="sd-name">' + p.name + '</p>' + dotSvg(Object.assign({}, p, extra)) + '</div>').join('') + '</div>';

/* ---------- stem-and-leaf plot (the still picture from stem-and-leaf-plots) ---------- */
// rowsOf: for each stem, the last digits of the values on it, smallest first.
const rowsOf = (values, stems) => stems.map(s => asc(values.filter(v => Math.floor(v / 10) === s)).map(v => v % 10));
// stemPic(o): o: { stems, rows (use rowsOf), key: the key under the plot as HTML, cap: a line under the key }
function stemPic(o) {
  const nR = Math.max(1, ...o.rows.map(r => r.length));
  const say = 'A stem-and-leaf plot. ' + o.stems.map((st, i) => 'Stem ' + st + ': ' + (o.rows[i].length ? o.rows[i].join(', ') : 'no leaves')).join('. ') + '.';
  return '<div class="sd-sp"><div class="sd-sl" style="--sd-r:calc(' + (nR * 2.05 + 0.55).toFixed(2) + ' * var(--sd-u))" role="img" aria-label="' + say + '">' +
    o.stems.map((st, si) => '<div class="sd-row"><span class="sd-stem">' + st + '</span><span class="sd-lv">' + o.rows[si].map(d => '<span class="sd-leaf">' + d + '</span>').join('') + '</span></div>').join('') +
    '</div>' + (o.key ? '<p class="sd-key">' + o.key + '</p>' : '') + (o.cap ? '<p class="sd-cap">' + o.cap + '</p>' : '') + '</div>';
}

/* ---------- the data (all made up; the numbers are in the brief's Numbers section) ---------- */
const more = (a, b) => Object.assign({}, a, b);
const A1 = [2, 3, 4, 4, 5, 5, 5, 5, 6, 6, 7, 8], B1 = [1, 4, 6, 7, 8, 8, 8, 9, 9, 9, 9, 10], C1 = [0, 1, 1, 1, 1, 2, 2, 2, 3, 4, 6, 9];   // goals in a season
const A2 = [1, 2, 2, 2, 2, 3, 3, 7, 8, 8, 8, 9], B2 = [3, 4, 5, 5, 6, 6, 6, 6, 7, 7, 8, 9], C2 = [2, 5, 7, 8, 8, 9, 9, 9, 10, 10, 10, 10];  // quiz scores out of 10
const D3 = [0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 6, 9];                    // pets in the home
const D5 = [5, 6, 6, 7, 7, 7, 8, 8, 8, 8, 9, 9, 9, 10, 10, 11];                 // hours of sleep
const D6 = [1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 6, 9, 14];                            // hours of video games
const F7 = [3, 4, 4, 5, 5, 5], OWN7 = [6, 6, 7], FAR7 = [10, 12, 14], TAIL7 = 9;   // card 7: fixed dots, the dots that move, the shown answer
const KIDS8 = [110, 115, 115, 120, 120, 120, 125, 125, 130], PARENTS8 = [155, 160, 165, 165, 170, 170, 170, 175, 180, 185];   // heights in cm
const BIKE = [5, 10, 10, 15, 15, 15, 20, 20, 25, 35, 40], BUS = [20, 25, 25, 25, 30, 30, 30, 30, 35, 35, 35];                  // minutes to school
const RUN = [9, 10, 10, 11, 11, 11, 12, 12, 12, 12, 13, 13, 14, 20, 21, 21, 22];   // minutes to finish a 2 km fun run
const Q14 = [12, 15, 18, 21, 23, 24, 24, 26, 27, 29, 33, 38];                   // quiz scores out of 40

let LAST7 = FAR7;   // where the student left the three blue dots on card 7, for its Why? panels
const tot7 = () => 26 + LAST7.reduce((s, v) => s + v, 0);
const SMALL = { min: 0, max: 10, W: 17, cap: 4, room: { outline: true } };
const TRIO1 = [more(SMALL, { name: 'Team A', values: A1 }), more(SMALL, { name: 'Team B', values: B1 }), more(SMALL, { name: 'Team C', values: C1 })];
const TRIO2 = [more(SMALL, { name: 'Plot A', values: A2 }), more(SMALL, { name: 'Plot B', values: B2 }), more(SMALL, { name: 'Plot C', values: C2 })];
const PLOT3 = { values: D3, min: 0, max: 9, W: 32, label: 'Pets in the home', room: { outline: true } };
const PLOT5 = { values: D5, min: 4, max: 12, W: 34, label: 'Hours of sleep', room: { both: true } };
const PLOT6 = { values: D6, min: 1, max: 14, W: 24, label: 'Hours of video games last week', room: { both: true } };
const PLOT7 = { values: F7, min: 1, max: 15, W: 23, cap: 3 };
const PLOT8 = { values: KIDS8.concat(PARENTS8), min: 100, max: 190, step: 5, every: 10, W: 18, label: 'Height (cm)', room: { outline: true } };
const PLOT10 = { values: BIKE, min: 5, max: 40, step: 5, W: 40, r: 5, cap: 4, name: 'Bike', second: { values: BUS, name: 'Bus', label: 'Minutes to get to school' } };
const PLOT12 = { values: RUN, min: 9, max: 22, W: 25, label: 'Minutes to finish' };
const PAIR13 = [{ name: 'Bike', values: BIKE, min: 5, max: 40, step: 5, W: 26, r: 4, cap: 4, median: 15 }, { name: 'Bus', values: BUS, cls: 'v', min: 5, max: 40, step: 5, W: 26, r: 4, cap: 4, median: 30 }];
const two10 = extra => '<div class="sd-dp wy"><p class="sd-name">Bike</p>' + dotSvg(more(PLOT10, extra && extra.a)) + '<p class="sd-name">Bus</p>' + dotSvg(more(PLOT10, more({ values: BUS, cls: 'v', label: 'Minutes to get to school' }, extra && extra.b))) + '</div>';
// A group of small plots on the card that can be redrawn once the card is answered.
const trio = plots => stage => { const box = h('<div class="sd-box"></div>'); box.innerHTML = trioPic(plots); stage.append(box); return { show(extra) { box.innerHTML = trioPic(plots, extra); } }; };
const one = (plot, w) => stage => makeDotPlot(stage, plot, null);

/* ---------- cards ---------- */
// A single-choice card, or the second part of a two-part card. q: { draw(stage, p1), keep: true (leave the stage as
// part 1 left it), items, ans, fb, win, done(pic, p1), three or one (the layout of the choices) }
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  if (!q.draw && !q.keep) stage.hidden = true;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('sd-three');
  if (q.one) ch.wrap.classList.add('sd-one');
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
const cards = [

/* 1 */ {
  prompt: 'One of these dot plots fits this description: “Most values are low, and a few are much higher.” Which one?',
  sub: 'Made-up data: the goals each player scored in a season, for three teams of 12. A plot shows things about a group that no single number can.',
  why: () => whyBox(dotSvg(more(SMALL, { values: C1, outline: true, W: 22 })), 16, [
    'On Team C’s plot, 8 of the 12 players scored 2 goals or fewer, so most of the dots are bunched at the low end. Two players scored far more: 6 and 9 goals.',
    'The description is about the whole team at once: where most of the dots sit and how far the rest stretch. Team B’s plot is the mirror image: most values are high, and a few are much lower.'
  ]),
  build: choice({
    draw: trio(TRIO1),
    items: ['Team A', 'Team B', 'Team C'], ans: 2, three: true,
    fb: ['On Team A’s plot the dots are bunched in the middle of the line, with the same number on each side. Look for a plot with most of its dots near the low end of the line.',
      'Team B does have a few values far from the rest, but which end of the number line are they at? Read the description again: where should most of the dots be?'],
    win: 'Team C. Most of its players scored 0, 1 or 2 goals, and a few scored many more: the dots bunch on the left and trail off to the right.',
    done(p) { p.show({ outline: true }); }
  })
},

/* 2 */ {
  prompt: 'Match each dot plot to the word that describes its shape: symmetric, skewed or bi-modal.',
  sub: 'Made-up data: quiz scores out of 10 for three classes. Tap an underlined word to see what it means.',
  why: () => whyBox(trioPic(TRIO2, { outline: true }), 34, [
    'Plot A has two peaks, at 2 and at 8, with nothing between them: bi-modal. Plot B has one peak, at 6, and is the same on both sides of it: symmetric.',
    'Plot C is bunched at the high end with a tail stretching down to 2: skewed. Each word describes the whole plot, not any one stack.'
  ]),
  build(stage, ctl, ctx) {
    const p = trio(TRIO2)(stage);
    const sym = n => 'Look at Plot ' + n + ' again. A symmetric plot has the same shape on both sides of its middle. Does Plot ' + n + '?';
    const skew = n => 'Look at Plot ' + n + ' again. A skewed plot has one bunch, at one end, with a tail stretching out to the other. Does Plot ' + n + '?';
    const bi = n => 'Look at Plot ' + n + ' again. A bi-modal plot has two separate peaks, with a dip between them. How many peaks does Plot ' + n + ' have?';
    const pk = makePick(ctl, [
      { lab: 'Plot A', ans: 2, why: [sym('A'), skew('A')] },
      { lab: 'Plot B', ans: 0, why: [, skew('B'), bi('B')] },
      { lab: 'Plot C', ans: 1, why: [sym('C'), , bi('C')] }
    ], ['Symmetric', 'Skewed', 'Bi-modal'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'Plot A is bi-modal (two peaks), Plot B is symmetric (the same on both sides) and Plot C is skewed (bunched at one end, with a tail).',
      won() { pk.won(); p.show({ outline: true }); },
      solve() { pk.solve(); }
    };
  }
},

/* 3 */ {
  prompt: 'This dot plot is skewed. A skew is called positive or negative, and on a number line positive means to the right. Which is this one?',
  sub: 'Made-up data: the number of pets in the homes of 16 students.',
  why: () => whyBox(dotSvg(more(PLOT3, { outline: true, W: 26 })), 18, [
    'Most of the dots are bunched at 0, 1 and 2, and the tail stretches out to the right, as far as 9.',
    'A skew is named by the direction its tail points. The tail points to the right, towards the larger numbers, so this is a positive skew, even though most of the values are small.'
  ]),
  build: choice({
    draw: one(PLOT3),
    items: ['Symmetric', 'Positively skewed', 'Negatively skewed'], ans: 1, three: true,
    fb: ['A symmetric plot looks the same on both sides of its middle. Here the dots stretch much further on one side of the bunch than on the other.', ,
      'Most of the dots are at the low end, but a skew is not named by where the dots bunch. It is named by the tail. Which way does the tail of this plot point?'],
    win: 'Positively skewed. The tail points to the right, towards the larger numbers. The skew is named by the tail, not by where the dots bunch.',
    done(p) { p.show({ outline: true }); }
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'Look at the whole <b>distribution</b>: where the values bunch, how far they spread, and whether there is a tail.',
  sub: 'A tail to the right is a <b>positive skew</b>. A tail to the left is a <b>negative skew</b>.',
  show(stage) { stage.append(h(trioPic([more(SMALL, { name: 'Positive skew', values: C1, W: 20 }), more(SMALL, { name: 'Negative skew', values: B1, W: 20 })], { outline: true }))); }
},

/* 5 */ {
  prompt: 'This distribution is symmetric, with no outlier. How do its mean and median compare?',
  sub: 'Made-up data: the hours 16 students slept last night, to the nearest hour. Decide from the shape before you calculate.',
  why: () => whyBox(dotSvg(more(PLOT5, { mean: 8, median: 8, W: 28 })), 18, [
    'The median is the middle of the dots in order. With 16 dots it is between the 8th and the 9th, and both are at 8 hours.',
    'The mean is the balance point. Every dot on the left of 8 is matched by a dot the same distance to the right, so the plot balances at 8 as well: ' + mx('128 ÷ 16 = 8') + '.'
  ]),
  build: choice({
    draw: one(PLOT5),
    items: ['The mean is much greater', 'The median is much greater', 'They are about the same'], ans: 2, three: true,
    fb: ['The mean is pulled up by values far above the rest. Is there anything on the right of this plot that is not matched on the left?',
      'The mean is pulled down by values far below the rest. Is there anything on the left of this plot that is not matched on the right?'],
    win: 'About the same: here both are exactly 8 hours. In a symmetric distribution the two sides match, so the middle dot and the balance point are in the same place.',
    done(p) { p.show({ mean: 8, median: 8 }); }
  })
},

/* 6 */ {
  prompt: 'This distribution is positively skewed. How does its mean compare with its median?',
  sub: 'Made-up data: the hours 13 students played video games last week. Predict from the shape.',
  why: () => whyBox(dotSvg(more(PLOT6, { mean: 4, median: 3, W: 20 })), 19, [
    'The median is the 7th of the 13 dots, at 3 hours. The dots at 9 and 14 count as one dot each, however far out they are.',
    'The mean uses the size of every value: ' + mx('52 ÷ 13 = 4') + ' hours. The values in the tail add a lot to the total, so they pull the mean towards the tail, above the median.'
  ]),
  build: choice({
    draw: one(PLOT6),
    items: ['The mean is less', 'The mean is greater', 'They are the same'], ans: 1, three: true,
    fb: ['Most of the dots are at the low end, and that is where the median sits. The mean is worked out from the total, so think about what the values of 9 and 14 hours do to the total.', ,
      'They would be the same if the two sides of the plot matched. Here one side stretches much further than the other. What do the values of 9 and 14 hours do to the total?'],
    win: 'The mean is greater: 4 hours against a median of 3. The values in the tail pull the mean towards them.',
    done(p) { p.show({ mean: 4, median: 3 }); }
  })
},

/* 7 */ {
  prompt: 'This distribution is symmetric. Drag the three blue dots to the right to make a tail. Which marker moves further?',
  why: () => whyBox(dotSvg(more(PLOT7, { owns: LAST7, mean: tot7() / 9, median: 5, W: 21 })), 21, [
    'The median is the 5th of the nine dots in order. The blue dots were already to the right of it, so however far they go, the 5th dot is still the one at 5.',
    'The mean uses the total. With the blue dots at ' + andList(LAST7) + ' the total goes from 45 to ' + tot7() + ', so the mean goes from 5 to ' + mx(tot7() + ' ÷ 9 ' + (tot7() % 9 ? '≈' : '=') + ' ' + +(tot7() / 9).toFixed(1)) + '.'
  ]),
  build(stage, ctl, ctx) {
    let open = false;
    const tip = h('<p class="sd-cap">Drag the blue dots to three different places, all at ' + TAIL7 + ' or more. You can also tap the line, or use the buttons.</p>');
    const tail = v => v.every(x => x >= TAIL7) && new Set(v).size === v.length;
    const unlock = () => { if (open) return; open = true; ch.enable(true); tip.textContent = 'Move the dots again and watch the two markers.'; };
    const p = makeDotPlot(stage, more(PLOT7, { drag: { values: OWN7, lo: 6, hi: 15, onMove: v => { if (tail(v)) unlock(); } } }), ctx);
    stage.append(tip);
    const ch = makeChoices(ctl, ['The median', 'The mean'], ctx);
    ch.wrap.classList.add('sd-three');
    ch.enable(false);
    return {
      p,
      check() {
        if (!tail(p.owns())) return 'The blue dots do not make a tail at the moment. Put them at three different places, all at ' + TAIL7 + ' or more, then look at the two markers and choose again.';
        if (ch.sel()[0] === 1) return true;
        ch.mark(0, 'bad');
        return 'Move a blue dot again and watch the median marker. The median is the middle dot: the 5th of the nine, counting from the left. Has that dot moved?';
      },
      win: () => { const st = stats(F7.concat(p.owns())); return 'The mean. With the blue dots at ' + andList(asc(p.owns())) + ', the mean is ' + +st.mean.toFixed(1) + '. The median is still 5, because the middle dot has not moved.'; },
      won() { ch.mark(1, 'good'); ch.lock(); if (!tail(p.owns())) p.setOwns(FAR7); LAST7 = asc(p.owns()); p.lock(); tip.hidden = true; },
      solve() { p.setOwns(FAR7); unlock(); ch.set([1]); },
      recap: () => 'Making a tail on the right moved the mean and left the median where it was.'
    };
  },
  then: {
    prompt: 'The distribution now has a tail to the right. So in a positively skewed distribution, the mean is usually:',
    why: () => whyBox(dotSvg(more(PLOT7, { owns: LAST7, mean: tot7() / 9, median: 5, W: 21 })), 21, [
      'A tail to the right is a positive skew. The values in the tail are large, so they pull the mean up towards them. The median only counts dots, so it stays with the bunch.',
      'A tail to the left does the opposite: it pulls the mean below the median. Either way, the mean is usually on the tail side of the median.'
    ]),
    build: choice({
      keep: true,
      items: ['less than the median', 'greater than the median', 'the same as the median'], ans: 1, three: true,
      fb: ['Read the two markers under the plot. Which is further to the right, the mean or the median? The tail is made of large values.', ,
        'They were the same while the plot was symmetric. Read the two markers under the plot now that it has a tail.'],
      win: 'Greater than the median. That is the usual pattern: the mean is pulled towards the tail, and in a positive skew the tail is on the side of the larger values.'
    })
  }
},

/* 8 */ {
  prompt: 'Nine Year 1 students and ten of their parents measured their heights, and every height went on one dot plot. Why does the plot have two peaks?',
  sub: 'Made-up data, to the nearest 5 cm.',
  why: () => whyBox(dotSvg(more(PLOT8, { outline: true, W: 16 })), 20, [
    'The nine dots from 110 cm to 130 cm are the Year 1 students, with a peak at 120 cm. The ten from 155 cm to 185 cm are their parents, with a peak at 170 cm.',
    'Each group on its own has one peak. Putting two groups with different typical values on one plot gives two peaks, with a gap between them where neither group has anyone.'
  ]),
  build: choice({
    draw: one(PLOT8),
    items: ['The heights were measured wrongly', 'The distribution is skewed', 'Two different groups are mixed together'], ans: 2,
    fb: ['Nothing on the plot looks impossible: about 120 cm is a usual height for a six-year-old and about 170 cm is a usual height for an adult. Think about who was measured.',
      'A skewed distribution has one bunch and a tail on one side. This plot has two separate bunches of about the same size. Think about who was measured.'],
    win: 'Two different groups are mixed together: the children, around 120 cm, and the adults, around 170 cm. Two peaks often mean two groups.',
    done(p) { p.show({ outline: true }); }
  })
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Symmetric</b>: the mean and median are close. <b>Skewed</b>: the mean is pulled towards the tail.',
  sub: 'Two peaks (<b>bi-modal</b>) often mean that two groups are mixed.',
  show(stage) { stage.append(h(trioPic([{ name: 'Symmetric', values: F7.concat(OWN7), min: 1, max: 15, W: 15, every: 2, cap: 3, mean: 5, median: 5 }, { name: 'Positively skewed', values: F7.concat(FAR7), min: 1, max: 15, W: 15, every: 2, cap: 3, mean: 62 / 9, median: 5 }]))); }
},

/* 10 */ {
  prompt: 'Two groups of students timed their trip to school. Which group has the greater median?',
  sub: 'Made-up data, to the nearest 5 minutes: 11 students who ride a bike and 11 who catch the bus.',
  why: () => whyBox(two10({ a: { median: 15 }, b: { median: 30 } }), 19, [
    'With 11 dots in each group, the median is the 6th dot. For the bike group that is 15 minutes; for the bus group it is 30 minutes.',
    'The longest trip of all, 40 minutes, is by bike. But one long trip says nothing about the other ten riders, and most of them take 20 minutes or less.'
  ]),
  build: choice({
    draw: one(PLOT10),
    items: ['Bike', 'Bus', 'They are the same'], ans: 1, three: true,
    fb: ['The longest single trip is by bike, but the median is about the middle of the group, not its largest value. Count along each plot to the 6th of the 11 dots.', ,
      'Each group has 11 students, but that does not make the medians the same. Count along each plot to the 6th of the 11 dots and read the time under it.'],
    win: 'Bus. Its median is 30 minutes and the bike group’s median is 15 minutes. A typical bus trip takes twice as long.',
    done(p) { p.show({ median: 15, second: { median: 30 } }); }
  })
},

/* 11 */ {
  prompt: 'Here are the two groups again. Which group’s times are more spread out?',
  sub: 'The medians are marked: 15 minutes by bike and 30 minutes by bus.',
  why: () => whyBox(two10({ a: { median: 15 }, b: { median: 30 } }), 19, [
    'Bike trips go from 5 minutes to 40 minutes, a range of ' + mx('40 − 5 = 35') + ' minutes. Bus trips go from 20 to 35 minutes, a range of ' + mx('35 − 20 = 15') + ' minutes.',
    'The bus plot has taller stacks, but a tall stack is many students with the same time, which is the opposite of spread out.'
  ]),
  build: choice({
    draw: one(more(PLOT10, { median: 15, second: more(PLOT10.second, { median: 30 }) })),
    items: ['Bike', 'Bus', 'They are the same'], ans: 0, three: true,
    fb: [, 'The bus plot has the taller stacks, but a stack is made of times that are the same, so they are bunched together. Spread is about how far the times reach along the line. Compare the shortest and longest trip in each group.',
      'Both groups have 11 students, but spread is about how far apart the times are. Compare the shortest and longest trip in each group.'],
    win: 'Bike. Its times reach from 5 to 40 minutes, a range of 35 minutes. The bus times reach from 20 to 35 minutes, a range of 15 minutes.'
  })
},

/* 12 */ {
  prompt: 'This dot plot has a gap in it. Tap the gap.',
  sub: 'Made-up data: the minutes 17 students took to finish a 2 km fun run.',
  why: () => whyBox(dotSvg(more(PLOT12, { gap: [15, 19], W: 23 })), 22, [
    'Thirteen students finished in 9 to 14 minutes, and four finished in 20 to 22 minutes. Those are two clusters: places where the values bunch.',
    'Nobody finished in 15, 16, 17, 18 or 19 minutes. A stretch of the number line with no values, between values on both sides, is a gap.'
  ]),
  build(stage, ctl, ctx) {
    const p = makeDotPlot(stage, more(PLOT12, { pick: true }), ctx);
    return {
      p,
      check() {
        const v = p.picked();
        if (v >= 15 && v <= 19) return true;
        p.mark('bad');
        return v < 15 ? 'That is inside the big cluster, where most of the times are. A gap is a stretch of the number line where there are no values at all.'
          : 'That is inside the small cluster on the right: there are dots there. A gap is a stretch of the number line where there are no values at all.';
      },
      win: () => 'Nobody finished in 15 to 19 minutes. That empty stretch, with a cluster of times on each side, is the gap.',
      won() { p.pick(null); p.show({ gap: [15, 19] }); p.mark(''); p.lock(); },
      solve() { p.pick(17); },
      recap: () => 'The gap is from 15 to 19 minutes.'
    };
  },
  then: {
    prompt: 'Which story could explain the gap?',
    why: () => whyBox(dotSvg(more(PLOT12, { gap: [15, 19], W: 23 })), 22, [
      'Running 2 km takes most Year 7 students somewhere around 9 to 14 minutes, and walking it takes 20 minutes or more. If thirteen ran and four walked, there would be two clusters with a gap between them, as there are here.',
      'A gap is a reason to ask what is different about the values on each side of it. The plot shows that something is different. It takes knowing the context to say what.'
    ]),
    build: choice({
      keep: true,
      items: ['Everyone ran at about the same pace', 'Half the students ran and half walked', 'Most students ran, and a few walked'], ans: 2, one: true,
      fb: ['If everyone ran at about the same pace, the times would be in one cluster. This plot has two clusters, and a stretch of five minutes between them when nobody finished.',
        'There are two clusters, so two different things are going on. But count the dots: are the two clusters the same size?'],
      win: 'Most students ran, and a few walked. Thirteen finished in 14 minutes or less, and four took 20 minutes or more.'
    })
  }
},

/* 13 */ {
  prompt: 'Which sentence is the best summary of how the bike group and the bus group compare?',
  why: () => whyBox(two10({ a: { median: 15 }, b: { median: 30 } }), 19, [
    'A good comparison uses the whole of each group: where its centre is (the medians, 15 and 30 minutes) and how spread out it is (the ranges, 35 and 15 minutes).',
    'The 40-minute trip is one student out of 11, and the stack at 30 minutes is four bus students out of 11. Each is true, but neither describes a group.'
  ]),
  build: choice({
    draw: trio(PAIR13),
    items: ['The longest trip, 40 minutes, was by bike, so riding a bike takes longer.',
      'Bus trips are typically longer (a median of 30 minutes against 15), and bike trips vary more (a range of 35 minutes against 15).',
      'The tallest stack is at 30 minutes on the bus plot, so the bus takes 30 minutes.'], ans: 1, one: true,
    fb: ['That sentence rests on one student. Ten of the 11 riders took less time than that, and six of them took less time than every bus student. Look for a sentence that uses the whole of each group.', ,
      'That sentence rests on one stack: four of the 11 bus students. It says nothing about the other seven, or about the bike group at all. Look for a sentence that uses the whole of each group.'],
    win: 'The second sentence. It compares the centres (the medians) and the spreads (the ranges), so it describes each group as a whole.'
  })
},

/* 14 */ {
  prompt: 'Which of these show the shape of a distribution and keep every value? Choose all that apply.',
  why: () => whyBox(stemPic({ stems: [1, 2, 3], rows: rowsOf(Q14, [1, 2, 3]), key: 'Key: <span class="sd-kk">2 | 6</span> means 26 marks' }), 16, [
    'Here are 12 quiz scores as a stem-and-leaf plot. You can see where they bunch (the twenties) and read every score. Turn it on its side and its rows of leaves stand up like the stacks of a dot plot.',
    'The mean of these scores, about 24.2, and the range, 26, are one number each. Many different data sets share them, so neither can show a shape or give the 12 scores back.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['A dot plot', 'The mean', 'A stem-and-leaf plot', 'The range'], ctx, true);
    return {
      check() {
        const s = ch.sel();
        if (s.length === 2 && s.includes(0) && s.includes(2)) return true;
        if (s.includes(1)) { ch.mark(1, 'bad'); return 'The mean is a single number: the total shared equally. Could you tell from a mean alone where the values bunch, or what each value was?'; }
        if (s.includes(3)) { ch.mark(3, 'bad'); return 'The range is a single number: the gap between the largest and smallest values. It tells you how far the data spreads, but could you draw the shape from it?'; }
        return 'What you chose is right, but it is not everything. Go through the others one at a time: could you get every value back from it?';
      },
      win: () => 'A dot plot and a stem-and-leaf plot. Each has one dot or one leaf for every value, so you can see the shape and still read the data. The mean and the range are single numbers.',
      won() { ch.mark(0, 'good'); ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([0, 2]); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students talk about the shape of a distribution. Agree or disagree with each one.',
  why: () => whyBox(dotSvg(more(SMALL, { values: C1, outline: true, W: 22 })), 16, [
    'Ava: Team C’s goals were bunched on the left with a tail to the right, and that is a positive skew. The name comes from the tail. Ben: in the symmetric sleep data, the mean and the median were both 8 hours.',
    'Cam: the longest trip to school, 40 minutes, was by bike, but the bus group had the greater median, 30 minutes against 15. One largest value does not describe a group.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“A plot with a long tail to the right is negatively skewed, because most of the dots are on the left.”', agree: false,
        hint: 'Think back to the plot of pets. Is a skew named by where the dots bunch, or by something else?', why: 'A skew is named by its tail. A tail to the right is a positive skew.' },
      { who: who[1], say: '“In a symmetric distribution, the mean and the median are close.”', agree: true,
        hint: 'Think back to the hours of sleep. Where were the two markers?', why: 'The two sides match, so the middle value and the balance point are in the same place.' },
      { who: who[2], say: '“To compare two groups, compare their largest values.”', agree: false,
        hint: 'The longest trip to school was by bike. Did that make bike trips longer than bus trips?', why: 'Compare the centre and the spread of each group, not one value from each.' }
    ], ctx);
    $('.claims', ctl).classList.add('sd-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. A skew is named by its tail, and groups are compared by their centre and spread, not by one value.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Seeing the whole shape'], [4, 'Shape and the averages'], [9, 'Comparing two groups']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Read a data display as a whole, not one value at a time.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap sd-recap">' +
    '<li><span>Describe a distribution by its <b>shape</b>, its <b>centre</b> and its <b>spread</b>.</span></li>' +
    '<li><span>Shapes: symmetric, positively skewed, negatively skewed, bi-modal.</span></li>' +
    '<li><span>The mean is pulled towards a tail; the median is not.</span></li>' +
    '<li><span>Compare two groups by centre and spread, not by single values.</span></li></ul>'));
}
