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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cd-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="6">' + (unit ? '<span class="cd-unit">' + unit + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim().replace(/^\$\s*/, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    filled: () => inp.value.trim() !== '',
    lock: () => { inp.disabled = true; }
  };
}
const DIGITS = 'Type a number using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="cd-wy"><div class="cd-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cd-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

// One choice per row (from index-laws). rows: [{ lab, ans, why: [feedback for each option when it is picked and wrong] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="cd-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="cd-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
  let s = '<svg class="cd-plot" viewBox="' + -PAD + ' 0 ' + (width + 2 * PAD) + ' ' + H + '" style="max-width:calc(' + ((width + 2 * PAD) / 15).toFixed(2) + 'rem * var(--cd-z, 1))" role="img" aria-label="' + say + '">';
  if (o.gap) s += '<rect class="cd-gap" x="' + (X(o.gap[0]) - W / 2 + 2) + '" y="' + (y0 - 2 * pitch - 14) + '" width="' + ((o.gap[1] - o.gap[0]) / step * W + W - 4) + '" height="' + (2 * pitch + 12) + '" rx="5"/><text class="cd-t" x="' + (X(o.gap[0]) + X(o.gap[1])) / 2 + '" y="' + (y0 - pitch - 2) + '">gap</text>';
  s += '<line class="cd-ax" x1="2" y1="' + y0 + '" x2="' + (width - 2) + '" y2="' + y0 + '"/>';
  for (let i = 0; i < n; i++) {
    const v = min + i * step, lab = !o.every || v % o.every === 0;
    s += '<line class="cd-tk" x1="' + X(v) + '" y1="' + y0 + '" x2="' + X(v) + '" y2="' + (y0 + (lab ? 5 : 3)) + '"/>' + (lab ? '<text class="cd-n" x="' + X(v) + '" y="' + (y0 + 21) + '">' + v + '</text>' : '');
  }
  Object.keys(count).forEach(v => {
    const cl = (o.cls || 'k') + (o.hot && o.hot.includes(+v) ? ' hot' : '');
    for (let j = 0; j < count[v]; j++) s += '<circle class="cd-d ' + cl + '" cx="' + X(+v) + '" cy="' + cy(j) + '" r="' + r + '"/>';
  });
  const stack = Object.assign({}, count);
  owns.forEach((v, k) => { s += '<circle class="cd-d b own' + (o.ownSel === k ? ' sel' : '') + '" cx="' + X(v) + '" cy="' + cy(stack[v] || 0) + '" r="' + r + '"/>'; stack[v] = (stack[v] || 0) + 1; });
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
    s += '<path class="cd-ol" d="' + d + '"/>';
  }
  if (mk) {
    const x = X(mk[1]), tx = Math.max(40, Math.min(width - 40, x));
    s += '<path class="cd-mk" d="M' + x + ' ' + (y0 + 27) + 'l-6 9h12z"/><text class="cd-t" x="' + tx + '" y="' + (y0 + 52) + '">' + mk[0] + ' ' + fmt(mk[1]) + '</text>';
  }
  if (both) [['mean', o.mean], ['median', o.median]].forEach((m, row) => {
    const x = X(m[1]), y = y0 + 28 + row * 23, left = x > width - 118;
    s += '<path class="cd-mk" d="M' + x + ' ' + y + 'l-6 9h12z"/><text class="cd-t ' + (left ? 'e' : 's') + '" x="' + (x + (left ? -11 : 11)) + '" y="' + (y + 11) + '">' + m[0] + ' ' + fmt(m[1]) + '</text>';
  });
  if (o.label) s += '<text class="cd-ti" x="' + width / 2 + '" y="' + (H - 5) + '">' + o.label + '</text>';
  if (o.picked !== undefined && o.picked !== null) s += '<rect class="cd-pk" x="' + (X(o.picked) - W / 2 + 1.5) + '" y="2" width="' + (W - 3) + '" height="' + (y0 + 21) + '" rx="5"/>';
  if (o.cells) for (let i = 0; i < n; i++) {
    const v = min + i * step;
    s += '<rect class="cd-hit" data-v="' + v + '" tabindex="0" role="button" aria-pressed="' + (o.picked === v) + '" aria-label="' + (count[v] ? plural(count[v], 'dot') : 'No dots') + ' at ' + v + '" x="' + (X(v) - W / 2) + '" y="0" width="' + W + '" height="' + (y0 + 25) + '"/>';
  }
  return s + '</svg>';
}

// Several small dot plots, each with a name over it: one under another on a phone, side by side on a wider screen.
// plots: [{ name, ...dotSvg options }]. extra is merged into every plot (an outline once the question is answered).
const trioPic = (plots, extra) => '<div class="cd-trio n' + plots.length + '">' + plots.map(p => '<div class="cd-tp"><p class="cd-name">' + p.name + '</p>' + dotSvg(Object.assign({}, p, extra)) + '</div>').join('') + '</div>';


/* ---------- stem-and-leaf plots ---------- */
// The rows of an ordered plot: for each stem, the last digits of the values on it, smallest first.
// Values are whole numbers; the stem of a value is the value without its last digit (157 is 15 | 7).
// For a plot with a decimal key, give the values without the decimal point (4.2 s as 42) and say so in the key.
const rowsOf = (values, stems) => stems.map(s => asc(values.filter(v => Math.floor(v / 10) === s)).map(v => v % 10));
// The name of one leaf for hi: the k-th leaf (from 0) that stands for value v on the right ('r') or left ('l') side.
const leafKey = (stems, rows, v, side, k) => { const si = stems.indexOf(Math.floor(v / 10)); return (side || 'r') + si + '-' + (rows[si].indexOf(v % 10) + (k || 0)); };
const cdLeaf = lf => lf !== null && typeof lf === 'object' ? lf : { d: lf };
const cdKey = (pair, means) => 'Key: <span class="cd-kk">' + pair + '</span> means ' + means;

// stemHtml(o, live): the plot and its key as an HTML string. stemPic and makeStem both draw with it.
// o: { stems: [14, 15, 16],
//      rows: for each stem, its leaves in the order they are written (use rowsOf for an ordered plot). A leaf is a
//            digit, or { d: digit, cls: 'b' } for a leaf the student added (blue),
//      left, names: a second group for a back-to-back plot. left has the same shape as rows, smallest first; it is
//            drawn on the left of the stems in purple with its leaves reading outwards from the stem.
//            names: [left name, right name] are printed over the two sides,
//      key: the key under the plot, as HTML (cdKey('15 | 7', '157 cm'); a decimal key is cdKey('2 | 3', '2.3 s')),
//      hi: { 'r1-3': 'ring' | 'good' | 'bad' | 'sel' } marks one leaf: side, row and place counted from 0 in the
//            order of rows or left (leafKey gives the name for a value),
//      rowHi: { 1: 'sel' | 'good' | 'bad' } shades a whole row,
//      ghost: a row that ends with a blue ? (the leaf still to write), room: the fewest leaf places to leave room
//            for on the right, say: a description for a screen reader }
// A leaf is 1.9 units wide and its place 2.05: 28.5 px and 30.75 px on a 390 px phone, where a unit is 15 px.
function stemHtml(o, live) {
  live = live || {};
  const two = !!o.left, hi = o.hi || {}, rowHi = o.rowHi || {}, names = o.names || [];
  const ghost = typeof o.ghost === 'number' ? o.ghost : -1;
  const nR = Math.max(o.room || 1, ...o.rows.map((r, i) => r.length + (i === ghost ? 1 : 0)));
  const nL = two ? Math.max(1, ...o.left.map(r => r.length)) : 0;
  const w = n => 'calc(' + (n * 2.05 + 0.55).toFixed(2) + ' * var(--cd-u))';
  const digits = r => r.length ? r.map(l => cdLeaf(l).d).join(', ') : 'no leaves';
  const say = o.say || (two ? 'A back-to-back stem-and-leaf plot. ' : 'A stem-and-leaf plot. ') + o.stems.map((st, i) =>
    'Stem ' + st + ': ' + (two ? (names[0] || 'left') + ' ' + digits(o.left[i]) + '; ' + (names[1] || 'right') + ' ' : '') + digits(o.rows[i])).join('. ') + '.';
  const leaf = (side, si, li, lf) => {
    const L = cdLeaf(lf), mark = hi[side + si + '-' + li];
    const cls = 'cd-leaf' + (side === 'l' ? ' v' : '') + (L.cls ? ' ' + L.cls : '') + (mark ? ' ' + mark : '');
    if (live.leaf && live.leaf(side, si, li, L)) return '<button type="button" class="' + cls + '" data-s="' + si + '" data-l="' + li + '" aria-pressed="' + (mark === 'sel') + '" aria-label="Leaf ' + L.d + ' on stem ' + o.stems[si] + ', place ' + (li + 1) + '">' + L.d + '</button>';
    return '<span class="' + cls + '">' + L.d + '</span>';
  };
  let s = '<div class="cd-sl' + (two ? ' two' : '') + '" style="--cd-r:' + w(nR) + (two ? ';--cd-l:' + w(nL) : '') + '" role="' + (live.stem || live.leaf ? 'group' : 'img') + '" aria-label="' + say + '">';
  if (two && names.length) s += '<div class="cd-row cd-head" aria-hidden="true"><span class="cd-nm l">' + names[0] + '</span><span></span><span class="cd-nm">' + names[1] + '</span></div>';
  o.stems.forEach((st, si) => {
    const left = two ? '<span class="cd-lv l">' + o.left[si].map((lf, li) => leaf('l', si, li, lf)).reverse().join('') + '</span>' : '';
    const right = o.rows[si].map((lf, li) => leaf('r', si, li, lf)).join('') + (si === ghost ? '<span class="cd-leaf q">?</span>' : '');
    const stem = live.stem ? '<button type="button" class="cd-stem" data-sb="' + si + '" aria-pressed="' + (rowHi[si] === 'sel') + '" aria-label="Stem ' + st + '"><span>' + st + '</span></button>'
                           : '<span class="cd-stem"><span>' + st + '</span></span>';
    s += '<div class="cd-row' + (live.stem ? ' tap' : '') + (rowHi[si] ? ' ' + rowHi[si] : '') + '" data-s="' + si + '">' + left + stem + '<span class="cd-lv">' + right + '</span></div>';
  });
  return s + '</div>' + (o.key ? '<p class="cd-key">' + o.key + '</p>' : '');
}

// stemPic(o): a still stem-and-leaf plot, as HTML (for a Why? panel or a bridge). o is as for stemHtml, with
// cap: a line under the key.
const stemPic = o => '<div class="cd-sp">' + stemHtml(o) + (o.cap ? '<p class="cd-cap">' + o.cap + '</p>' : '') + '</div>';

/* ---------- the data (all made up; none is used in the three lessons; the numbers are in the brief's Numbers section) ---------- */
const more = (a, b) => Object.assign({}, a, b);
const SLP = 'stem-and-leaf-plots', SHP = 'shape-of-data', INV = 'investigating-with-data';
const plot = (values, stems, key) => ({ stems, rows: rowsOf(values, stems), key });
const G1 = [43, 47, 51, 52, 56, 58, 58, 60, 63, 65, 69];                              // points in 11 basketball games
const P1 = plot(G1, [4, 5, 6], cdKey('4 | 7', '47 points')), K1 = leafKey(P1.stems, P1.rows, 56);
const D2 = [4, 7, 9, 10, 10, 11, 11, 11, 11, 12, 12, 12, 12, 12, 12];                 // free throws made out of 12
const PLOT2 = { values: D2, min: 4, max: 12, W: 34, label: 'Free throws made out of 12', room: { outline: true } };
const W3 = [8, 9, 10, 10, 11, 11, 12, 12, 13, 14, 19], F3 = [10, 11, 12, 13, 13, 14, 14, 15, 15, 16, 17];   // seedling heights in cm
const PLOT3 = { values: W3, min: 8, max: 19, W: 28, cap: 2, name: 'Without fertiliser', second: { values: F3, name: 'With fertiliser', label: 'Height (cm)' } };
const L4 = [23, 26, 28, 29, 31, 34, 35, 37, 39, 40, 42];                              // laps swum by 11 students
const P4 = plot(L4, [2, 3, 4], cdKey('2 | 6', '26 laps')), K4 = leafKey(P4.stems, P4.rows, 34);
const B5 = [0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 4, 7, 11];                                  // books read in the holidays
const PLOT5 = { values: B5, min: 0, max: 11, W: 28, label: 'Books read in the holidays', room: { both: true } };
const S6 = [0, 1, 2, 3, 4], A6 = [18, 21, 24, 25, 29, 32, 36, 40, 47], B6 = [6, 13, 15, 22, 27, 28, 31, 35, 43];   // runs in nine innings
const P6 = more(plot(B6, S6, cdKey('8 | 1 | 3', '18 runs for Ava and 13 runs for Ben')), { left: rowsOf(A6, S6), names: ['Ava', 'Ben'] });
const PA = [3, 3, 3, 4, 4, 4, 4, 5, 5, 6, 8, 10], PB = [1, 2, 2, 2, 2, 3, 3, 8, 9, 9, 9, 10], PC = [2, 4, 5, 5, 6, 6, 6, 6, 7, 7, 8, 10];
const SMALL = { min: 0, max: 10, W: 17, cap: 4, room: { outline: true } };
const TRIO7 = [more(SMALL, { name: 'Plot A', values: PA }), more(SMALL, { name: 'Plot B', values: PB }), more(SMALL, { name: 'Plot C', values: PC })];
const J8 = [26, 29, 31, 34, 34, 37, 38, 40, 42, 45];                                  // long jumps in tenths of a metre
const P8 = plot(J8, [2, 3, 4], cdKey('2 | 6', '2.6 m')), K8 = leafKey(P8.stems, P8.rows, 37);
// The two plots of a pair as HTML. extra: { a: {...}, b: {...} } more options for each (a median marker).
const twoPic = (P, extra) => '<div class="cd-dp two"><p class="cd-name">' + P.name + '</p>' + dotSvg(more(P, extra && extra.a)) + '<p class="cd-name">' + P.second.name + '</p>' + dotSvg(more(more(P, { cls: 'v' }), more(P.second, extra && extra.b))) + '</div>';

/* ---------- questions ---------- */
// A still picture on the card that can be redrawn once the question is answered. draw(extra) returns its HTML.
const still = draw => stage => { const box = h('<div class="cd-pic"></div>'); box.innerHTML = draw(); stage.append(box); return { show(extra) { box.innerHTML = draw(extra); } }; };
// A single-choice question. q: { draw(stage), items, ans, fb, win, done(pic), three or one (the layout of the choices) }
const choice = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  if (!q.draw) stage.hidden = true;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('cd-three');
  if (q.one) ch.wrap.classList.add('cd-one');
  if (q.cols) ch.wrap.classList.add('cd-cols');
  return {
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.set([q.ans]); ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic); },
    solve() { ch.set([q.ans]); }
  };
};
// One typed number. q: { draw(stage), label, unit, ans, nan, fb(v), win, done(pic) }
const typed = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const an = makeAnswer(ctl, q.label, ctx, '', q.unit);
  return {
    check() {
      const v = an.value();
      if (v === q.ans) return true;
      an.mark('bad');
      return isNaN(v) ? q.nan || DIGITS : q.fb(v);
    },
    win: () => q.win,
    won() { an.mark('good'); an.lock(); if (q.done) q.done(pic); },
    solve() { an.set(q.ans); }
  };
};

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Displaying and comparing data',
  sub: 'There are 9 questions, mixed from the lessons “Stem-and-leaf plots”, “The shape of a distribution” and “A data investigation: reaction times”. Read the key of every stem-and-leaf plot. All the data is made up. After two tries, the check shows the answer and moves on.'
},

/* 1: read a leaf with its stem (the leaf on its own) */ {
  from: SLP,
  prompt: 'This stem-and-leaf plot shows the points a basketball team scored in 11 games. What score does the ringed leaf stand for?',
  why: () => whyBox(stemPic(more(P1, { hi: { [K1]: 'good' } })), 13, [
    'The key says 4 | 7 means 47 points: the stem is the tens and the leaf is the ones.',
    'The ringed leaf is a 6 on the 5 row, so it stands for 56 points. A leaf is never read on its own.'
  ]),
  build: typed({
    draw: still(x => stemPic(more(P1, { hi: { [K1]: x || 'ring' } }))),
    label: 'Score', unit: 'points', ans: 56,
    fb: v => v === 6 ? 'That is the leaf on its own. Every leaf shares the stem at the start of its row. Which stem is this leaf beside?'
      : v === 5 ? 'That is the stem on its own. The leaf gives the last digit of the score.'
      : v === 65 ? 'The stem comes first and the leaf comes last. Which of the two numbers is on the left of the line?'
      : v === 11 ? 'You added the stem and the leaf. The key shows how they go together: 4 | 7 means 47.'
      : v === 30 ? 'You multiplied the stem by the leaf. The key shows how they go together: 4 | 7 means 47.'
      : [51, 52, 58].includes(v) ? 'That is another leaf on the same row. Read the one with the ring.'
      : 'Use the key under the plot. It shows how a stem and a leaf make one score.',
    win: '56 points. The stem, 5, gives the tens and the leaf, 6, gives the ones.',
    done(p) { p.show('good'); }
  })
},

/* 2: name a skew (target misconception: naming it by where the dots bunch) */ {
  from: SHP,
  prompt: 'Fifteen players each took 12 free throws. How would you describe the shape of this distribution?',
  why: () => whyBox(dotSvg(more(PLOT2, { outline: true, W: 26 })), 17, [
    'Most of the dots are bunched at 10, 11 and 12, and the tail stretches out to the left, down to 4.',
    'A skew is named by the direction its tail points. On a number line, left is the negative direction, so this is a negative skew, even though most of the values are high.'
  ]),
  build: choice({
    draw: still(x => dotSvg(more(PLOT2, x))),
    items: ['Symmetric', 'Positively skewed', 'Negatively skewed'], ans: 2, three: true,
    fb: ['A symmetric plot looks the same on both sides of its middle. Here the dots stretch much further on one side of the bunch than on the other.',
      'Most of the dots are at the high end, but a skew is not named by where the dots bunch. It is named by the tail. Which way does the tail of this plot point?'],
    win: 'Negatively skewed. The tail points to the left, towards the smaller numbers. A skew is named by its tail, not by where the dots bunch.',
    done(p) { p.show({ outline: true }); }
  })
},

/* 3: the best-supported conclusion (target misconception: judging two groups from single values) */ {
  from: INV,
  prompt: 'Dee grew 11 seedlings without fertiliser and 11 with it, then measured their heights. Which conclusion is best supported?',
  why: () => whyBox(twoPic(PLOT3, { a: { median: 11 }, b: { median: 14 } }), 19, [
    'With 11 dots, the median is the 6th: 11 cm without fertiliser and 14 cm with it. Nine of the 11 seedlings with fertiliser are taller than the median seedling without it.',
    'The groups overlap from 10 cm to 17 cm, so “every” is wrong. The 19 cm seedling is one plant out of 11, and it does not describe its group.'
  ]),
  build: choice({
    draw: still(() => twoPic(PLOT3)),
    items: ['The tallest seedling of all, 19 cm, had no fertiliser, so fertiliser does not help seedlings to grow.',
      'Seedlings with fertiliser were typically taller (a median of 14 cm against 11 cm), but the two groups overlap.',
      'Every seedling with fertiliser grew taller than every seedling without it, so fertiliser always works.'], ans: 1, cols: true,
    fb: ['That conclusion rests on one seedling. What about the other ten in its group? Look for a conclusion that uses the whole of each group.', ,
      'Find the shortest seedling that had fertiliser, then look at the top plot. Are there seedlings without fertiliser that are taller than it?'],
    win: 'The second conclusion. It compares the centres of the two groups, 14 cm against 11 cm, and says that they overlap.'
  })
},

/* 4: the median from a stem-and-leaf plot */ {
  from: SLP,
  prompt: 'This stem-and-leaf plot shows the laps that 11 students swam in a swimathon. What is the median?',
  why: () => whyBox(stemPic(more(P4, { hi: { [K4]: 'good' } })), 14, [
    'With 11 values, the median is the 6th. Count the leaves in order: four on the 2 row, then the 5th and 6th are the first two on the 3 row.',
    'The 6th leaf is the 4 on the 3 row, so the median is 34 laps. Five students swam fewer laps and five swam more.'
  ]),
  build: typed({
    draw: still(x => stemPic(x ? more(P4, { hi: { [K4]: 'good' } }) : P4)),
    label: 'Median', unit: 'laps', ans: 34,
    fb: v => v === 4 ? 'That is a leaf on its own. Read it together with the stem at the start of its row.'
      : v === 35 ? 'That is the middle leaf of the middle row, but the rows do not all hold the same number of leaves. Count along every leaf from the start: with 11 values, the middle one has 5 on each side.'
      : v === 31 ? 'With 11 values, the middle one has 5 on each side. Count again from the first leaf on the 2 row.'
      : v === 6 ? 'The 6th value is the middle one. The median is that value: read its stem and its leaf.'
      : v === 11 ? 'That is the number of students. The median is the middle value when they are counted in order.'
      : v === 32.5 ? 'Halfway between the smallest and the largest is not the median. Count along the leaves to the middle one.'
      : v > 33 && v < 33.2 || v === 33 ? 'That is the mean. The median is the middle value: count along the leaves in order.'
      : v < 23 || v > 42 ? 'Every value on the plot is between 23 and 42, so the median must be too. Read each leaf with its stem.'
      : 'The leaves are in order already. With 11 values, the middle one has 5 on each side: count along from the first leaf on the 2 row.',
    win: '34 laps. It is the 6th of the 11 values, with five below it and five above.',
    done(p) { p.show(true); }
  })
},

/* 5: the mean and the median of a skewed distribution */ {
  from: SHP,
  prompt: 'Thirteen students counted the books they read in the holidays. How does the mean of this distribution compare with its median?',
  sub: 'Decide from the shape. You do not need to calculate.',
  why: () => whyBox(dotSvg(more(PLOT5, { mean: 3, median: 2, W: 22 })), 17, [
    'The median is the 7th of the 13 dots, at 2 books. The dots at 7 and 11 count as one dot each, however far out they are.',
    'The mean uses the size of every value: ' + mx('39 ÷ 13 = 3') + ' books. The values in the tail add a lot to the total, so they pull the mean above the median.'
  ]),
  build: choice({
    draw: still(x => dotSvg(more(PLOT5, x))),
    items: ['The mean is less', 'The mean is greater', 'They are the same'], ans: 1, three: true,
    fb: ['Most of the dots are at the low end, and that is where the median sits. The mean is worked out from the total. What do the students who read 7 and 11 books do to the total?', ,
      'They would be the same if the two sides of the plot matched. Here one side stretches much further than the other. What do the values of 7 and 11 do to the total?'],
    win: 'The mean is greater: 3 books against a median of 2. The values in the tail pull the mean towards them.',
    done(p) { p.show({ mean: 3, median: 2 }); }
  })
},

/* 6: compare the ranges on a back-to-back plot (the highest score, or the leaves without their stems) */ {
  from: SLP,
  prompt: 'This back-to-back plot shows the runs Ava and Ben scored in nine innings each. Whose scores have the greater range?',
  why: () => whyBox(stemPic(more(P6, { hi: { 'l1-0': 'good', 'l4-1': 'good', 'r0-0': 'good', 'r4-0': 'good' } })), 16, [
    'Ava’s scores go from 18 to 47: ' + mx('47 − 18 = 29') + '. On the left, the leaves are read outwards from the stems, so her lowest score is the 8 on the 1 row.',
    'Ben’s scores go from 6 to 43: ' + mx('43 − 6 = 37') + '. Ava has the highest score, but Ben’s lowest is much lower, so his scores are more spread out.'
  ]),
  build: choice({
    draw: still(x => stemPic(x ? more(P6, { hi: { 'l1-0': 'good', 'l4-1': 'good', 'r0-0': 'good', 'r4-0': 'good' } }) : P6)),
    items: ['Ava', 'Ben', 'They are the same'], ans: 1, three: true,
    fb: ['Ava has the highest score, but the range needs the lowest score as well. Find the lowest and the highest score for each player, reading every leaf with its stem.', ,
      'Each player has nine scores, but that does not make the ranges equal. Find the lowest and the highest score for each player, reading every leaf with its stem.'],
    win: 'Ben. His scores go from 6 to 43, a range of 37 runs. Ava’s go from 18 to 47, a range of 29 runs.',
    done(p) { p.show(true); }
  })
},

/* 7: match three shapes */ {
  from: SHP,
  prompt: 'Match each dot plot to the word that describes its shape.',
  why: () => whyBox(trioPic(TRIO7, { outline: true }), 34, [
    'Plot A is bunched at 3 and 4 with a tail stretching up to 10: skewed. Plot B has two peaks, at 2 and at 9, with nothing between 3 and 8: bi-modal.',
    'Plot C has one peak, at 6, and is the same on both sides of it: symmetric. Each word describes the whole plot, not any one stack.'
  ]),
  build(stage, ctl, ctx) {
    const p = still(x => trioPic(TRIO7, x))(stage);
    const sym = n => 'Look at Plot ' + n + ' again. A symmetric plot has the same shape on both sides of its middle. Does Plot ' + n + '?';
    const skew = n => 'Look at Plot ' + n + ' again. A skewed plot has one bunch, at one end, with a tail stretching out to the other. Does Plot ' + n + '?';
    const bi = n => 'Look at Plot ' + n + ' again. A bi-modal plot has two separate peaks, with a dip between them. How many peaks does Plot ' + n + ' have?';
    const pk = makePick(ctl, [
      { lab: 'Plot A', ans: 1, why: [sym('A'), , bi('A')] },
      { lab: 'Plot B', ans: 2, why: [sym('B'), skew('B')] },
      { lab: 'Plot C', ans: 0, why: [, skew('C'), bi('C')] }
    ], ['Symmetric', 'Skewed', 'Bi-modal'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'Plot A is skewed (bunched at one end, with a tail), Plot B is bi-modal (two peaks) and Plot C is symmetric (the same on both sides).',
      won() { pk.solve(); pk.won(); p.show({ outline: true }); },
      solve() { pk.solve(); }
    };
  }
},

/* 8: a key with a decimal point (target misconception: the value without the point) */ {
  from: SLP,
  prompt: 'This stem-and-leaf plot shows the long jumps of ten students. What distance does the ringed leaf stand for?',
  why: () => whyBox(stemPic(more(P8, { hi: { [K8]: 'good' } })), 13, [
    'This key says 2 | 6 means 2.6 m. Here the stem is the whole metres and the leaf is the tenths of a metre.',
    'So 3 | 7 means 3.7 m. Read as 37 m it would be longer than a basketball court. The same stem and leaf mean different values under different keys.'
  ]),
  build: typed({
    draw: still(x => stemPic(more(P8, { hi: { [K8]: x || 'ring' } }))),
    label: 'Distance', unit: 'm', ans: 3.7, nan: 'Type the distance as a number only, such as 2.5, with no letters or other marks.',
    fb: v => v === 37 ? 'Could a student jump that far? This plot has its own key, and a key is not always tens and ones. Read the key again.'
      : v === 7 ? 'That is the leaf on its own. Its stem gives the first part of the distance, and the key shows how the two go together.'
      : v === 3 ? 'That is the stem on its own. The leaf adds something to it: the key shows what.'
      : v === 0.7 ? 'That is what the leaf is worth under this key. The stem gives the whole metres that go with it.'
      : v === 7.3 ? 'The stem comes first and the leaf comes last. Which of the two numbers is on the left of the line?'
      : v === 10 ? 'You added the stem and the leaf as whole numbers. Look at the key: what does the leaf 6 do to the stem 2?'
      : [3.1, 3.4, 3.8].includes(v) ? 'That is another leaf on the same row. Read the one with the ring.'
      : 'Read the key under the plot. It shows how a stem and a leaf make one distance on this plot.',
    win: '3.7 m. On this plot the key puts a decimal point between the stem and the leaf.',
    done(p) { p.show('good'); }
  })
},

/* 9: what makes a comparison of two groups better */ {
  from: INV,
  prompt: 'Cam is comparing how far Year 7 and Year 8 students can throw a tennis ball. Which changes would improve his investigation? Choose all that apply.',
  why: () => whyBox('<ul class="cd-list"><li>More students in each year level</li><li>The same number of throws for everyone</li></ul>', 13, [
    'With more students in each group, one unusual thrower matters less, and the result is easier to trust.',
    'The same ball and the same number of throws make the comparison fair. A lighter ball for one group, or leaving some students out, could make a difference that has nothing to do with the year level.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Leaving out the students with the shortest throws', 'Measuring more students in each year level', 'Giving the Year 8 students a lighter ball', 'The same number of throws for everyone'], ctx, true);
    return {
      check() {
        const s = ch.sel();
        if (s.length === 2 && s.includes(1) && s.includes(3)) return true;
        if (s.includes(2)) { ch.mark(2, 'bad'); return 'If one group throws a lighter ball, a difference between the groups could come from the ball. Would that be a fair comparison of the two year levels?'; }
        if (s.includes(0)) { ch.mark(0, 'bad'); return 'Students with short throws are part of their group. If they are left out, the group looks better than it is, and a reader would not know.'; }
        return 'What you chose is right, but it is not everything. Go through the others one at a time: would it make the comparison fairer, or the result easier to trust?';
      },
      win: () => 'More students, and the same number of throws for everyone. More students make one unusual thrower matter less, and the same conditions make the comparison fair.',
      won() { ch.set([1, 3]); ch.mark(1, 'good'); ch.mark(3, 'good'); ch.lock(); },
      solve() { ch.set([1, 3]); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
