/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const times = a => a.join(' × ');
// Commas in whole numbers of five or more digits: 6300, 60,300.
const fmt = n => n >= 10000 ? String(n).replace(/\B(?=(\d{3})+$)/g, ',') : String(n);
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const lcm = (a, b) => a / gcd(a, b) * b;
const isPrime = n => { if (typeof n !== 'number' || n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
// The prime factors of n in order: primeFactors(18) is [2, 3, 3].
const primeFactors = n => { const out = []; for (let d = 2; n > 1; d++) while (n % d === 0) { out.push(d); n /= d; } return out; };
// The prime factors two numbers share (sh), and what is left over in each (ra, rb).
function splitShared(a, b) {
  const sh = [], ra = [], rb = primeFactors(b);
  primeFactors(a).forEach(p => { const j = rb.indexOf(p); if (j >= 0) { rb.splice(j, 1); sh.push(p); } else ra.push(p); });
  return { sh, ra, rb };
}
// 7 squared, the square root of 49 and 10 to the power 5, set in the maths font.
const sq = n => '<span class="m cs-nw">' + n + '<sup>2</sup></span>';
const rt = n => '<span class="m cs-rt">√<span>' + n + '</span></span>';
const p10 = n => '10<sup>' + n + '</sup>';
const pw = n => '<span class="m">' + p10(n) + '</span>';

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

// A whole number typed in a box. Commas and spaces between groups of three digits are accepted: 60300, 60,300 and 60 300.
const wholeNum = s => { s = s.trim(); return /^\d+$/.test(s) || /^\d{1,3}([, ]\d{3})+$/.test(s) ? +s.replace(/[, ]/g, '') : NaN; };
function makeAnswer(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="12"></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    row,
    value: () => wholeNum(inp.value),
    has: () => inp.value.trim() !== '',
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// Whole-number boxes inside a line of text or maths: each {} in html becomes a box, and ^{} becomes a small raised box for an index.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer cs-blanks">' + html.replace(/\^\{\}/g, '<sup class="cs-bx">{}</sup>')
    .replace(/\{\}/g, '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : inp.closest('sup') ? 'Index' : 'Answer');
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  return {
    vals: () => inps.map(n => wholeNum(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
const WHOLE = 'Type a whole number, using digits only.';
const WHOLES = 'Type a whole number in each box, using digits only.';

// Why? panels: the question's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="cs-wy"><div class="cs-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cs-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- the square of tiles (square-numbers) ---------- */
// An n by n square of tiles: one filled rectangle with grid lines over it. Yellow tiles are known; a blue ? is a side still to find.
// o: { n, side: the label on the top and left edges (default n; '?' is blue), plain: true hides the grid lines, count: text in the middle }
const SQS = 180, SQX = 38, SQY = 34;
function sqSvg(o) {
  const t = SQS / o.n, f = v => (+v.toFixed(2));
  let s = '<rect class="cs-q-y" x="' + SQX + '" y="' + SQY + '" width="' + SQS + '" height="' + SQS + '"/>';
  if (!o.plain) {
    let d = '';
    for (let i = 1; i < o.n; i++) d += 'M' + f(SQX + i * t) + ' ' + SQY + 'v' + SQS + 'M' + SQX + ' ' + f(SQY + i * t) + 'h' + SQS;
    s += '<path class="cs-q-g" d="' + d + '"/>';
  }
  s += '<rect class="cs-q-o" x="' + SQX + '" y="' + SQY + '" width="' + SQS + '" height="' + SQS + '"/>';
  const lab = o.side == null ? String(o.n) : o.side, q = lab === '?' ? ' q' : '';
  if (lab) {
    s += '<path class="cs-q-br" d="M' + (SQX + 1) + ' ' + (SQY - 5) + 'v-5h' + (SQS - 2) + 'v5"/><text class="cs-q-sl' + q + '" x="' + (SQX + SQS / 2) + '" y="' + (SQY - 15) + '" text-anchor="middle">' + lab + '</text>' +
      '<path class="cs-q-br" d="M' + (SQX - 5) + ' ' + (SQY + 1) + 'h-5v' + (SQS - 2) + 'h5"/><text class="cs-q-sl' + q + '" x="' + (SQX - 15) + '" y="' + (SQY + SQS / 2 + 6) + '" text-anchor="end">' + lab + '</text>';
  }
  if (o.count) {
    const cx = SQX + SQS / 2, cy = SQY + SQS / 2, w = String(o.count).length * 9.6 + 18;
    s += '<rect class="cs-q-pill" x="' + f(cx - w / 2) + '" y="' + f(cy - 15) + '" width="' + f(w) + '" height="30" rx="15"/><text class="cs-q-ct" x="' + cx + '" y="' + (cy + 6) + '" text-anchor="middle">' + o.count + '</text>';
  }
  const say = (o.plain ? 'A square of tiles with no grid lines' : 'A square with ' + o.n + ' rows of ' + o.n + ' tiles') +
    (lab ? ', its sides labelled ' + (lab === '?' ? 'with a question mark' : lab) : '') + (o.count ? ', marked ' + o.count : '');
  return '<svg class="cs-q-svg" viewBox="0 0 ' + (SQX + SQS + 8) + ' ' + (SQY + SQS + 6) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const sqPic = o => '<div class="cs-q-box">' + sqSvg(o) + '</div>';
function makeSquare(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="cs-q-box"></div>');
  box.innerHTML = sqSvg(o);
  host.append(box);
  return {
    set(x) { Object.assign(o, x); box.innerHTML = sqSvg(o); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}

/* ---------- number line of square roots (square-numbers) ---------- */
// A still number line of whole numbers, each with its square underneath.
// o: { lo, hi, vals: true shows each square's value (7² = 49); false shows only 7², pt: { v, lab } a blue point for a root still to place }
const RLX = (o, v) => 50 + (v - o.lo) / (o.hi - o.lo) * 380;
function rootSvg(o) {
  const Y = 44;
  let s = '<line class="cs-r-ax" x1="16" y1="' + Y + '" x2="464" y2="' + Y + '"/><path class="cs-r-ar" d="M23 ' + (Y - 6) + 'L16 ' + Y + 'L23 ' + (Y + 6) + '"/><path class="cs-r-ar" d="M457 ' + (Y - 6) + 'L464 ' + Y + 'L457 ' + (Y + 6) + '"/>';
  for (let v = o.lo; v <= o.hi; v++) {
    const x = RLX(o, v).toFixed(1);
    s += '<line class="cs-r-mk" x1="' + x + '" y1="' + (Y - 8) + '" x2="' + x + '" y2="' + (Y + 8) + '"/><text class="cs-r-lb" x="' + x + '" y="' + (Y + 28) + '" text-anchor="middle">' + v + '</text>' +
      '<text class="cs-r-sv" x="' + x + '" y="' + (Y + 50) + '" text-anchor="middle">' + v + '<tspan dy="-5" font-size="10">2</tspan>' + (o.vals ? '<tspan dy="5"> = ' + v * v + '</tspan>' : '') + '</text>';
  }
  if (o.pt) {
    const x = RLX(o, o.pt.v).toFixed(1);
    s += '<circle class="cs-r-pt" cx="' + x + '" cy="' + Y + '" r="7"/><text class="cs-r-ptl" x="' + x + '" y="' + (Y - 16) + '" text-anchor="middle">' + o.pt.lab + '</text>';
  }
  return '<svg class="cs-r-line" viewBox="0 0 480 104" role="img" aria-label="Number line from ' + o.lo + ' to ' + o.hi + ', with the square of each whole number written under it' +
    (o.pt ? ', and a point between ' + Math.floor(o.pt.v) + ' and ' + Math.ceil(o.pt.v) : '') + '">' + s + '</svg>';
}
const rootPic = o => '<div class="cs-r-linebox">' + rootSvg(o) + '</div>';
function makeRoot(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="cs-r-linebox"></div>');
  box.innerHTML = rootSvg(o);
  host.append(box);
  return { set(x) { Object.assign(o, x); box.innerHTML = rootSvg(o); } };
}

/* ---------- area model (squaring-with-area) ---------- */
// A square with side t + u, split into tens (t) and ones (u) on both sides: a large square, two equal rectangles and a small square.
// The ones strip is drawn wide enough to hold a number, so a model with 20 or more tens carries a "Not to scale" note.
// o: { t, u, cells: [large square, right rectangle, lower rectangle, small square] as text ('' for empty),
//      plain: true draws the square with no split and its whole side length on each side }
function areaHTML(o) {
  const n = o.t + o.u;
  const b = Math.round(Math.max(0.28, Math.min(0.36, o.u / n)) * 100), a = 100 - b;
  const tr = o.plain ? 'minmax(0,1fr)' : 'minmax(0,' + a + 'fr) minmax(0,' + b + 'fr)';
  const lens = (o.plain ? [n] : [o.t, o.u]).map(v => '<span class="cs-a-len">' + v + '</span>').join('');
  const dims = o.plain ? [[n, n]] : [[o.t, o.t], [o.u, o.t], [o.t, o.u], [o.u, o.u]];
  const cells = o.cells || [];
  const parts = dims.map((d, i) => '<div class="cs-a-part' + (i === 1 || i === 3 ? ' sm' : '') + '">' + (cells[i] ? '<span class="cs-a-lab">' + cells[i] + '</span>' : '') + '</div>').join('');
  const say = o.plain ? 'A square with sides of ' + n + ', not split into parts'
    : 'A square with sides of ' + n + ', split into ' + o.t + ' and ' + o.u + ' on both sides. It has four parts: a large square ' + o.t + ' by ' + o.t +
      ', two rectangles ' + o.t + ' by ' + o.u + ' and a small square ' + o.u + ' by ' + o.u + '.' +
      ' Written in the parts: ' + dims.map((d, i) => cells[i] || 'nothing').join(', ') + '.' + (o.t >= 20 ? ' Not drawn to scale.' : '');
  return '<div class="cs-a-am"><div class="cs-a-top" aria-hidden="true" style="grid-template-columns:' + tr + '">' + lens + '</div>' +
    '<div class="cs-a-side" aria-hidden="true" style="grid-template-rows:' + tr + '">' + lens + '</div>' +
    '<div class="cs-a-sq" style="grid-template-columns:' + tr + ';grid-template-rows:' + tr + '" role="img" aria-label="' + say + '">' + parts + '</div>' +
    (o.t >= 20 && !o.plain ? '<p class="cs-a-note" aria-hidden="true">Not to scale</p>' : '') + '</div>';
}
const areaPic = o => '<div class="cs-a-box">' + areaHTML(o) + '</div>';
function makeArea(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="cs-a-box"></div>');
  box.innerHTML = areaHTML(o);
  host.append(box);
  return {
    set(x) { Object.assign(o, x); box.innerHTML = areaHTML(o); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}
const areas = (t, u) => [t * t, t * u, t * u, u * u].map(String);
const sumLine = (t, u) => mx(t * t + ' + ' + t * u + ' + ' + t * u + ' + ' + u * u + ' = ' + (t + u) * (t + u));
// Feedback for a wrong total when (t + u) is squared with the area model.
function squareHint(v, t, u) {
  const n = t + u;
  if (v === t * t + u * u) return v + ' is ' + mx(t + ' × ' + t) + ' and ' + mx(u + ' × ' + u) + ' added together: only the two squares. A ' + n + ' by ' + n + ' square split into ' + t + ' + ' + u + ' each way has four parts. Find the two rectangles as well.';
  if (v === 2 * n) return v + ' is ' + n + ' × 2, which doubles ' + n + '. ' + sq(n) + ' is ' + n + ' × ' + n + ': the area of the whole square.';
  if (v === t * t + t * u + u * u) return 'That total has only one ' + t + ' by ' + u + ' rectangle in it. The square has two of them: one beside the large square and one below it.';
  if (v === t * t + 2 * t * u) return 'That total leaves out the small ' + u + ' by ' + u + ' square in the corner.';
  if (v === 2 * t * u + u * u) return 'That total leaves out the large ' + t + ' by ' + t + ' square.';
  if (v === t * t) return v + ' is the large ' + t + ' by ' + t + ' square alone. Three more parts make up the ' + n + ' by ' + n + ' square.';
  if (v === 4 * n) return v + ' is 4 × ' + n + ', the distance around the square. ' + sq(n) + ' is the area inside it.';
  return 'Split ' + n + ' into ' + t + ' + ' + u + ' each way. Work out the four parts, ' + t + ' × ' + t + ', ' + t + ' × ' + u + ', ' + u + ' × ' + t + ' and ' + u + ' × ' + u + ', then add them.';
}
// A question that asks for (t + u) squared as one typed number.
// o: { prompt, sub, model: what the model shows before the answer, hint(v): feedback for a planned wrong answer, why: second line of the Why? panel }
function squareCard(t, u, o) {
  const n = t + u;
  return {
    from: o.from, prompt: o.prompt, sub: o.sub,
    why: () => whyBox(areaPic({ t, u, cells: areas(t, u) }), 12, [
      'Split ' + n + ' into ' + t + ' + ' + u + ' each way. The four parts are ' + mx(t + ' × ' + t + ' = ' + t * t) + ', ' + mx(t + ' × ' + u + ' = ' + t * u) + ' twice, and ' + mx(u + ' × ' + u + ' = ' + u * u) + '.',
      sumLine(t, u) + '. ' + o.why
    ]),
    build(stage, ctl, ctx) {
      const am = makeArea(stage, Object.assign({ t, u }, o.model));
      const ans = makeAnswer(ctl, sq(n) + ' <span class="m">=</span>', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === n * n) return true;
          ans.mark('bad');
          if (isNaN(v)) return WHOLE;
          return (o.hint && o.hint(v)) || squareHint(v, t, u);
        },
        win: () => n * n + '. ' + sumLine(t, u) + '.',
        won() { ans.mark('good'); ans.lock(); am.set({ plain: false, cells: areas(t, u) }); am.mark('good'); },
        solve() { ans.set(n * n); }
      };
    }
  };
}

/* ---------- factor tree and prime tiles (prime-factors) ---------- */
// A tree is { v, kids: null or [tree, tree] }. T(90, T(9, 3, 3), T(10, 2, 5)) writes one. Yellow ends are prime.
const T = (v, a, b) => ({ v, kids: a == null ? null : [typeof a === 'object' ? a : T(a), typeof b === 'object' ? b : T(b)] });
const leavesOf = t => t.kids ? leavesOf(t.kids[0]).concat(leavesOf(t.kids[1])) : [t];
const TROW = 50, TR = 17;
// rows: the number of rows in the tree; tight: true crops the picture to a small tree
function treeSvg(root, rows, tight) {
  const leaves = leavesOf(root), W = tight ? Math.max(130, 60 * leaves.length) : 250, slot = Math.min(W / leaves.length, 60), x0 = (W - slot * leaves.length) / 2;
  leaves.forEach((l, i) => { l.x = x0 + slot * (i + 0.5); });
  let lines = '', nodes = '';
  const said = [];
  (function place(t, d) {
    t.y = 22 + d * TROW;
    if (t.kids) {
      t.kids.forEach(k => place(k, d + 1));
      t.x = (t.kids[0].x + t.kids[1].x) / 2;
      t.kids.forEach(k => { lines += '<line class="cs-p-ln" x1="' + t.x.toFixed(1) + '" y1="' + t.y + '" x2="' + k.x.toFixed(1) + '" y2="' + k.y + '"/>'; });
      said.push(t.v + ' splits into ' + t.kids.map(k => k.v).join(' and '));
    }
  })(root, 0);
  (function draw(t) {
    nodes += '<g class="cs-p-nd' + (!t.kids && isPrime(t.v) ? ' p' : '') + '"><circle cx="' + t.x.toFixed(1) + '" cy="' + t.y + '" r="' + TR + '"/><text x="' + t.x.toFixed(1) + '" y="' + (t.y + 6) + '" text-anchor="middle">' + t.v + '</text></g>';
    if (t.kids) t.kids.forEach(draw);
  })(root);
  return '<svg class="cs-p-svg" viewBox="0 0 ' + W + ' ' + (22 + (rows - 1) * TROW + 22) + '" role="img" aria-label="Factor tree for ' + root.v + '. ' +
    said.reverse().join('. ') + '. The branches end in ' + leaves.map(l => l.v).join(', ') + '.">' + lines + nodes + '</svg>';
}
const treePic = (t, rows, tight) => '<div class="cs-p-treebox">' + treeSvg(t, rows, tight) + '</div>';
// Small finished trees side by side, each with a caption.
const treeRow = list => '<div class="cs-p-row3">' + list.map(x => '<figure><figcaption>' + x.cap + '</figcaption>' + treePic(x.tree, 3, true) + '</figure>').join('') + '</div>';
// The prime factors as a row of yellow tiles, in order and grouped by prime. Tiles in a group touch: they are multiplied together.
// labs: true writes each group in index notation under its brace (a prime that appears once is written with no index).
function tilesPic(list, labs) {
  const primes = [...new Set(list)].sort((a, b) => a - b);
  return '<div class="cs-p-strip" role="img" aria-label="Prime tiles: ' + times(list.slice().sort((a, b) => a - b)) + '">' + primes.map((p, i) => {
    const n = list.filter(x => x === p).length;
    return (i ? '<span class="cs-p-op">×</span>' : '') + '<span class="cs-p-g"><span class="cs-p-tr">' + ('<span class="cs-p-t">' + p + '</span>').repeat(n) + '</span>' +
      (labs ? '<span class="cs-p-br"></span><span class="cs-p-lab">' + (n > 1 ? p + '<sup>' + n + '</sup>' : p) + '</span>' : '') + '</span>';
  }).join('') + '</div>';
}

/* ---------- paired prime tiles (hcf-and-lcm) ---------- */
// Two rows of prime tiles, one row for each number: yellow for the first number, purple for the second.
// A tile in the top row paired with an equal tile in the bottom row sits in the Shared column, the two joined by a blue ring.
// A tile is { row: 0 or 1, p: the prime, mate: the tile it is paired with, or null }.
const tilesOf = (a, b) => primeFactors(a).map(p => ({ row: 0, p, mate: null })).concat(primeFactors(b).map(p => ({ row: 1, p, mate: null })));
// Pair every tile that has an equal tile in the other row.
function pairAll(tiles) {
  tiles.forEach(t => { t.mate = null; });
  tiles.filter(t => t.row === 0).forEach(t => {
    const m = tiles.find(x => x.row === 1 && x.p === t.p && !x.mate);
    if (m) { t.mate = m; m.mate = t; }
  });
  return tiles;
}
// o: { live: true makes tiles and pairs buttons, sel: the chosen tile, once: true fades the second tile of each pair (used once in the LCM),
//      open: true heads the last column Not paired, cap: a line of working under the tiles, note: a line for messages while pairing }
function shareHTML(tiles, nums, o) {
  const cls = ['a', 'b'];
  const tile = (t, extra) => {
    const i = tiles.indexOf(t), c = 'cs-h-t ' + cls[t.row] + (extra || '');
    if (!o.live) return '<span class="' + c + '">' + t.p + '</span>';
    return '<button type="button" class="' + c + (o.sel === t ? ' sel' : '') + '" data-i="' + i + '" aria-pressed="' + (o.sel === t || !!t.mate) + '" aria-label="' + t.p + ', a prime factor of ' + nums[t.row] + (t.mate ? ', paired with the other ' + t.p + ' in ' + nums[t.row] + '. Tap to undo' : '') + '">' + t.p + '</button>';
  };
  const pairs = tiles.filter(t => t.row === 0 && t.mate && t.mate.row === 1).sort((x, y) => x.p - y.p);
  const rest = r => tiles.filter(t => t.row === r && !(t.mate && t.mate.row !== r));
  const mid = pairs.map(t => {
    const inner = '<span class="cs-h-t a">' + t.p + '</span><span class="cs-h-t b' + (o.once ? ' off' : '') + '">' + t.p + '</span>';
    return o.live ? '<button type="button" class="cs-h-pair" data-i="' + tiles.indexOf(t) + '" data-j="' + tiles.indexOf(t.mate) + '" aria-label="A pair of ' + t.p + 's, one from each number. Tap to undo">' + inner + '</button>'
                  : '<span class="cs-h-pair">' + inner + '</span>';
  }).join('');
  const say = 'Prime tiles. ' + [0, 1].map(r => nums[r] + ': ' + tiles.filter(t => t.row === r).map(t => t.p).join(', ')).join('. ') + '. ' +
    (pairs.length ? 'Paired: ' + pairs.map(t => t.p).join(', ') + '.' : 'No tiles are paired.');
  return '<div class="cs-h-share"' + (o.live ? ' role="group"' : ' role="img"') + ' aria-label="' + say + '">' +
    '<div class="cs-h-grid"><span class="cs-h-hd s">Shared</span><span class="cs-h-hd r">' + (o.live || o.open ? 'Not paired' : 'Left over') + '</span>' +
    [0, 1].map(r => '<span class="cs-h-nm r' + r + '">' + nums[r] + ' =</span>').join('') +
    '<div class="cs-h-mid">' + mid + '</div>' +
    [0, 1].map(r => '<div class="cs-h-rest r' + r + '">' + rest(r).map(t => tile(t, t.mate ? ' self' : '')).join('') + '</div>').join('') + '</div>' +
    (o.live ? '<p class="cs-h-note" aria-live="polite">' + (o.note || '') + '</p>' : '') +
    (o.cap ? '<p class="cs-h-cap">' + o.cap + '</p>' : '') + '</div>';
}
// The working under a finished picture.
function capH(a, b) { const s = splitShared(a, b).sh; return 'HCF ' + mx('= ' + times(s) + (s.length > 1 ? ' = ' + gcd(a, b) : '')); }
function capL(a, b) { const s = splitShared(a, b); return 'LCM ' + mx('= ' + times(s.sh.concat(s.ra, s.rb)) + ' = ' + lcm(a, b)); }
// A still picture. o: { open: true leaves every tile unpaired, once, cap }
const sharePic = (a, b, o) => { o = o || {}; const t = tilesOf(a, b); if (!o.open) pairAll(t); return shareHTML(t, [a, b], o); };
// The tiles on a card. The student taps a tile, then an equal tile in the other row; a tap on a pair undoes it.
function makeShare(host, o, ctx) {
  const tiles = tilesOf(o.a, o.b), nums = [o.a, o.b];
  const view = { live: true, sel: null, note: '' };
  const box = h('<div class="cs-h-sharebox"></div>');
  function draw(focus) {
    box.innerHTML = shareHTML(tiles, nums, view);
    if (focus != null) { const el = box.querySelector('[data-i="' + focus + '"], [data-j="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(t, key) {
    if (!view.live) return;
    view.note = '';
    let changed = false;
    if (t.mate) { t.mate.mate = null; t.mate = null; view.sel = null; changed = true; }
    else if (!view.sel) view.sel = t;
    else if (view.sel === t) view.sel = null;
    else if (view.sel.p === t.p) { t.mate = view.sel; view.sel.mate = t; view.sel = null; changed = true; }
    else if (view.sel.row === t.row) view.sel = t;
    else { view.note = view.sel.p + ' and ' + t.p + ' are different primes, so they do not make a pair.'; view.sel = null; }
    draw(key ? tiles.indexOf(t) : null);
    if (changed) ctx.touch();
  }
  box.addEventListener('click', e => {
    const el = e.target.closest('[data-i]');
    if (el) tap(tiles[+el.dataset.i], e.detail === 0);
  });
  draw();
  host.append(box);
  return {
    solve() { pairAll(tiles); view.sel = null; view.note = ''; draw(); },
    lock(more) { Object.assign(view, { live: false, sel: null, note: '' }, more); draw(); },
    mark(c) { box.classList.remove('good'); if (c) box.classList.add(c); }
  };
}
// Feedback for a wrong HCF or LCM.
function hcfFb(v, a, b) {
  const lo = Math.min(a, b);
  const big = ' A common factor divides into both numbers, so it cannot be bigger than ' + lo + '.';
  if (v === 0) return '0 is not a factor of ' + a + ' or of ' + b + '. Multiply the prime factors that the two numbers share.';
  if (v === lcm(a, b) || v === a * b) return v + (v === a * b ? ' is ' + mx(a + ' × ' + b) + ', which is a common multiple of ' + a + ' and ' + b : ' is a common multiple of ' + a + ' and ' + b) + ': both divide into ' + fmt(v) + '.' + big;
  if (v > lo) return fmt(v) + ' is bigger than ' + lo + '.' + big;
  const da = a % v === 0, db = b % v === 0;
  if (da && db) return v + ' is a common factor of ' + a + ' and ' + b + ', but it is not the highest. Multiply every prime factor that the two numbers share.';
  if (da || db) { const y = da ? a : b, n = da ? b : a; return v + ' divides into ' + y + ' (' + mx(y + ' ÷ ' + v + ' = ' + y / v) + '), but not into ' + n + '. A common factor has to divide into both.'; }
  return v + ' does not divide into ' + a + ' or into ' + b + '. Multiply the prime factors that the two numbers share.';
}
function lcmFb(v, a, b) {
  const g = gcd(a, b), l = lcm(a, b), hi = Math.max(a, b);
  const small = ' Both numbers divide into a common multiple, so it cannot be smaller than ' + hi + '.';
  if (v === 0) return '0 is a multiple of every number, so it is left out. Look for the lowest number above 0 that both divide into.';
  if (v === g) return v + ' is the highest common factor of ' + a + ' and ' + b + ': it divides into both.' + small;
  if (v === a * b && v !== l) return mx(a + ' × ' + b + ' = ' + fmt(v)) + ' is a common multiple, but it is not the lowest. ' + a + ' and ' + b + ' share a factor of ' + g + ', and ' + mx(a + ' × ' + b) + ' uses it twice. Use the shared prime factor once.';
  if (v === a + b) return v + ' is ' + mx(a + ' + ' + b) + '. A common multiple is in the ' + a + ' times table and in the ' + b + ' times table.';
  if (v < hi) return v + ' is smaller than ' + hi + '.' + small;
  const ma = v % a === 0, mb = v % b === 0;
  if (ma && mb) return fmt(v) + ' is a common multiple of ' + a + ' and ' + b + ', but there is a lower one. Use each shared prime factor once.';
  if (ma || mb) { const y = ma ? a : b, n = ma ? b : a; return fmt(v) + ' is a multiple of ' + y + ' (' + mx(y + ' × ' + fmt(v / y) + ' = ' + fmt(v)) + '), but ' + n + ' does not divide into it. A common multiple is a multiple of both.'; }
  return fmt(v) + ' is not a multiple of ' + a + ' or of ' + b + '. Use every prime factor of both numbers, with each shared one used once.';
}

/* ---------- powers of 10 (powers-of-ten) ---------- */
// n yellow tiles, each showing 10. The tiles touch because they are multiplied together. lab: true writes the power and its value under a brace.
function tensPic(n, lab) {
  return '<div class="cs-t-strip" role="img" aria-label="' + n + ' tiles, each showing 10, multiplied together' + (lab ? ': 10 to the power ' + n + ', which is ' + fmt(Math.pow(10, n)) : '') + '"><span class="cs-t-g"><span class="cs-t-row">' +
    '<span class="cs-t-t">10</span>'.repeat(n) + '</span>' + (lab ? '<span class="cs-t-br"></span><span class="cs-t-lab">' + p10(n) + ' = ' + fmt(Math.pow(10, n)) + '</span>' : '') + '</span></div>';
}
// A place value chart for one number, built as a small table: a row of powers of 10 (the ones column is headed 1), then the digits in yellow.
function pvHTML(num) {
  const d = String(num).split('').reverse().map(Number), cols = d.length, ks = Array.from({ length: cols }, (_, i) => cols - 1 - i);
  return '<div class="cs-t-pvbox" style="--cols:' + cols + '"><table class="cs-t-pv" aria-label="Place value chart showing ' + fmt(num) + '">' +
    '<tr class="cs-t-pw">' + ks.map(k => '<th scope="col">' + (k === 0 ? '1' : p10(k)) + '</th>').join('') + '</tr>' +
    '<tr class="cs-t-dg">' + ks.map(k => '<td><span class="cs-t-d">' + d[k] + '</span></td>').join('') + '</tr></table></div>';
}

/* ---------- questions ---------- */
const SN = 'square-numbers', SA = 'squaring-with-area', PF = 'prime-factors', HL = 'hcf-and-lcm', PT = 'powers-of-ten';
// Marks a side length typed for a square of `tiles` tiles: a side that is too short or too long is told what its own square would hold.
const sideHint = (v, tiles) => v === 1 ? 'A square with 1 tile along each side is a single tile. Try a longer side.' : v * v < tiles
  ? 'A square with ' + v + ' tiles along each side has ' + mx(v + ' × ' + v + ' = ' + v * v) + ' tiles, which is fewer than ' + tiles + '. Try a longer side.'
  : 'A square with ' + v + ' tiles along each side has ' + mx(v + ' × ' + v + ' = ' + fmt(v * v)) + ' tiles, which is more than ' + tiles + '. Try a shorter side.';
const L59 = { lo: 5, hi: 9 };
const SQ50 = 7.071;                                    // the square root of 50 to 3 decimal places, used only to place a point on a line
const T90 = () => T(90, T(9, 3, 3), T(10, 2, 5));
const PRIMES = [27, 29, 33, 39];

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Squares, primes and powers',
  sub: 'There are 10 questions, mixed from the five lessons on square numbers, squaring with an area model, prime factors, HCF and LCM, and powers of 10. The topic changes from one question to the next, so read each one carefully. After two tries, the check shows the answer and moves on.'
},

/* 1: a square root between two whole numbers */ {
  from: SN,
  prompt: rt(50) + ' is between which two whole numbers that are next to each other?',
  sub: 'The line shows 5 to 9. Under each number is its square, still to be worked out.',
  why: () => whyBox(rootPic(Object.assign({ vals: true, pt: { v: SQ50, lab: '√50' } }, L59)), 24, [
    mx('7<sup>2</sup> = 49') + ' and ' + mx('8<sup>2</sup> = 64') + ', and 50 is between 49 and 64.',
    'So ' + rt(50) + ' is between 7 and 8. Half of 50 is 25, but ' + mx('25 × 25 = 625') + ', which is far more than 50.'
  ]),
  build(stage, ctl, ctx) {
    const line = makeRoot(stage, Object.assign({ vals: false }, L59));
    const bl = makeBlanks(ctl, '<span>' + rt(50) + ' is between</span>{}<span>and</span>{}', ctx, ['The smaller whole number', 'The larger whole number']);
    const find = 'Find the two square numbers on each side of 50. Their square roots are the two whole numbers.';
    return {
      check() {
        const v = bl.vals(), a = Math.min(v[0], v[1]), b = Math.max(v[0], v[1]);
        if (a === 7 && b === 8) return true;
        bl.mark('bad');
        if (isNaN(a) || isNaN(b)) return WHOLES;
        if (a >= 24 && b <= 26) return 'Half of 50 is 25. But a square root is not a half: 25 × 25 is 625, far more than 50. ' + find;
        if (a === 49 && b === 64) return '49 and 64 are the square numbers on each side of 50. ' + rt(50) + ' is between their square roots.';
        if (a === 49 && b === 51) return '49 and 51 are on each side of 50 itself. ' + rt(50) + ' is much smaller than 50. ' + find;
        if (a === 12 && b === 13) return '12.5 is 50 ÷ 4. Dividing by 4 does not find a square root: 12 × 12 is 144, far more than 50. ' + find;
        if (a === b) return 'Type two different whole numbers, one on each side of ' + rt(50) + '. ' + find;
        if (a * a > 50) return 'Square your smaller number: ' + mx(a + ' × ' + a + ' = ' + fmt(a * a)) + ', which is already more than 50. Both of your numbers are too big.';
        if (b * b < 50) return 'Square your larger number: ' + mx(b + ' × ' + b + ' = ' + b * b) + ', which is still less than 50. Both of your numbers are too small.';
        return 'True, but those two numbers are not next to each other. ' + find;
      },
      win: () => 'Between 7 and 8. ' + mx('7<sup>2</sup> = 49') + ' and ' + mx('8<sup>2</sup> = 64') + ', and 50 is between 49 and 64.',
      won() { bl.mark('good'); bl.lock(); line.set({ vals: true, pt: { v: SQ50, lab: '√50' } }); },
      solve() { bl.set([7, 8]); }
    };
  }
},

/* 2: a two-digit square with the split shown */ squareCard(30, 2, {
  from: SA,
  prompt: 'What is ' + sq(32) + '?',
  sub: 'The 32 by 32 square is split into 30 + 2 each way.',
  model: {},
  hint: v => v === 214 || v === 94 ? v + ' uses 90 for the large square, but 30 × 30 is not 90: 3 × 3 = 9, and each 30 brings a zero.'
    : v === 9124 ? 'The large square is 30 × 30. 3 × 3 = 9, and each 30 brings one zero, so there are two zeros, not three.' : '',
  why: 'The two squares alone are only ' + mx('900 + 4 = 904') + ', and doubling gives only ' + mx('32 × 2 = 64') + '.'
}),

/* 3: the index on a repeated prime */ {
  from: PF,
  prompt: 'Here is a finished factor tree for 90. Which index goes in the box?',
  why: () => whyBox(tilesPic([2, 3, 3, 5], true), 12, [
    'The branches end in 3, 3, 2 and 5. Two 3s are multiplied, so the index on 3 is 2.',
    mx('90 = 2 × 3<sup>2</sup> × 5 = 2 × 9 × 5') + '. With an index of 3 it would be ' + mx('2 × 27 × 5 = 270') + '.'
  ]),
  build(stage, ctl, ctx) {
    const box = h(treePic(T90(), 3));
    stage.append(box);
    const bl = makeBlanks(ctl, '<span class="m">90 = 2 × 3^{} × 5</span>', ctx, ['The index on 3']);
    const count = 'The index counts how many 3s are multiplied. Count the 3s at the ends of the branches.';
    return {
      check() {
        const v = bl.vals()[0];
        if (v === 2) return true;
        bl.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 3) return '3 is the prime that is multiplied, and also the number of different primes. But ' + mx('2 × 3<sup>3</sup> × 5 = 2 × 27 × 5 = 270') + ', not 90. ' + count;
        if (v === 9) return '9 is the value of the 3s multiplied together. ' + count;
        if (v === 6) return '6 is 3 + 3, or 3 × 2. The index is not a total. ' + count;
        if (v === 1) return mx('2 × 3 × 5 = 30') + ', which is only a third of 90. ' + count;
        if (v === 4) return mx('2 × 3<sup>4</sup> × 5 = 2 × 81 × 5 = 810') + ', not 90. ' + count;
        if (v === 0) return 'The tree has 3s at the ends of its branches, so 3 is one of the prime factors. ' + count;
        return count;
      },
      win: () => mx('90 = 2 × 3<sup>2</sup> × 5') + ': one 2, two 3s and one 5.',
      won() { bl.mark('good'); bl.lock(); box.classList.add('good'); },
      solve() { bl.set([2]); }
    };
  }
},

/* 4: highest common factor */ {
  from: HL,
  prompt: 'Find the highest common factor (HCF) of 18 and 24. Pair the tiles if it helps.',
  sub: 'The tiles show the prime factors of each number. Tap a tile, then an equal tile in the other row.',
  why: () => whyBox(sharePic(18, 24, { cap: capH(18, 24) }), 16, [
    mx('18 = 2 × 3 × 3') + ' and ' + mx('24 = 2 × 2 × 2 × 3') + ' share one 2 and one 3, so the HCF is ' + mx('2 × 3 = 6') + '.',
    '2 and 3 are common factors too, but each leaves out a shared prime. 72 is a number both divide into, which is a multiple, not a factor.'
  ]),
  build(stage, ctl, ctx) {
    let ans = null;
    const sh = makeShare(stage, { a: 18, b: 24 }, { touch: () => ctx.touch(!!ans && ans.has()) });
    ans = makeAnswer(ctl, 'HCF of 18 and 24', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 6) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 2 || v === 3) return v + ' is a common factor of 18 and 24, but it is not the highest. The two numbers share another prime factor as well as the ' + v + '. Multiply all the shared ones.';
        if (v === 4 || v === 8) return v + ' is ' + mx(v === 4 ? '2 × 2' : '2 × 2 × 2') + '. It divides into 24, but 18 has only one 2 in its tiles, so the other 2s are not shared.';
        if (v === 9) return '9 is ' + mx('3 × 3') + '. It divides into 18, but 24 has only one 3 in its tiles, so the second 3 is not shared.';
        if (v === 12) return '12 divides into 24, but ' + mx('18 ÷ 12') + ' leaves a remainder. A common factor has to divide into both. Which tiles are in both rows?';
        return hcfFb(v, 18, 24);
      },
      win: () => '6. 18 and 24 share a 2 and a 3, and ' + mx('2 × 3 = 6') + '.',
      won() { ans.mark('good'); ans.lock(); sh.solve(); sh.lock({ cap: capH(18, 24) }); sh.mark('good'); },
      solve() { ans.set(6); }
    };
  }
},

/* 5: expanded notation back to one number */ {
  from: PT,
  prompt: 'Write ' + mx('6 × ' + p10(4) + ' + 3 × ' + p10(2)) + ' as one number.',
  why: () => whyBox(pvHTML(60300), 16, [
    mx('6 × 10,000 + 3 × 100 = 60,000 + 300 = 60,300') + '.',
    'There is no ' + pw(3) + ' part, no ' + pw(1) + ' part and no ones part, so those columns hold a 0. Without the zeros the 6 and the 3 would slide into the wrong columns.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, 'The number', ctx);
    ans.row.classList.add('cs-wide');
    const parts = 'Work out the two parts one at a time, ' + mx('6 × ' + p10(4)) + ' and ' + mx('3 × ' + p10(2)) + ', then add them.';
    return {
      check() {
        const v = ans.value();
        if (v === 60300) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 6300) return '6300 puts the 6 in the thousands column, which is ' + pw(3) + '. The 6 belongs in the ' + pw(4) + ' column, and a column with no digit still needs a 0 to hold its place.';
        if (v === 63) return '63 is the two digits with nothing to hold their places. ' + mx('3 × ' + p10(2)) + ' is 300, and ' + mx('6 × ' + p10(4)) + ' is much more. Give every column from ' + pw(4) + ' down to the ones a digit, using 0 where a power is missing.';
        if (v === 603) return '603 keeps the 3 in the ones column and the 6 in the hundreds. ' + mx('3 × ' + p10(2)) + ' is 300, so the 3 is in the hundreds column. Which column is the 6 in?';
        if (v === 300) return '300 is ' + mx('6 × 40 + 3 × 20') + '. The index is not a multiplier: ' + pw(4) + ' is four 10s multiplied together, not ' + mx('10 × 4') + '.';
        if (v === 60030 || v === 60003) return 'The 6 is in the right column. Check the second part: ' + mx('3 × ' + p10(2)) + ' is 3 times ' + mx('10 × 10') + '.';
        if (v === 63000) return 'The 6 is in the right column. Check the second part: 63,000 puts the 3 in the thousands column. What is ' + pw(2) + ' worth?';
        if (v === 600300 || v === 603000) return 'That number has 6 digits, so its 6 is in the ' + pw(5) + ' column. ' + mx('6 × ' + p10(4)) + ' has 5 digits.';
        if (v === 9) return '9 is ' + mx('6 + 3') + '. ' + parts;
        return parts;
      },
      win: () => mx('60,000 + 300 = 60,300') + '. The zeros hold the thousands, tens and ones places.',
      won() { ans.mark('good'); ans.lock(); stage.hidden = false; stage.append(h(pvHTML(60300))); },
      solve() { ans.set('60,300'); }
    };
  }
},

/* 6: a square root is not a half */ {
  from: SN,
  prompt: 'What is ' + rt(64) + '?',
  sub: 'The square is made from 64 tiles.',
  why: () => whyBox(sqPic({ n: 8, count: '64' }), 11, [
    rt(64) + ' is the side length of a square made from 64 tiles: the number that multiplies by itself to make 64.',
    mx('8 × 8 = 64') + ', so ' + rt(64) + mx(' = 8') + '. Half of 64 is 32, but ' + mx('32 × 32 = 1024') + ', which is far more than 64.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeSquare(stage, { n: 8, plain: true, side: '?', count: '64 tiles' });
    const ans = makeAnswer(ctl, rt(64) + ' <span class="m">=</span>', ctx);
    const which = 'Look for the number that multiplies by itself to make 64.';
    return {
      check() {
        const v = ans.value();
        if (v === 8) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 32) return 'Half of 64 is 32, but 32 × 32 is far more than 64. The side of the square is not half of its tiles. ' + which;
        if (v === 16) return '16 is 64 ÷ 4, which shares the tiles between the four sides. But the tiles fill the whole square, and 16 × 16 is far more than 64. ' + which;
        if (v === 64) return '64 is all the tiles. ' + rt(64) + ' is the number of tiles along one side. ' + which;
        if (v === 128) return '128 is 64 × 2. The side of the square is much smaller than the number of tiles. ' + which;
        if (v === 4096) return '4096 is 64 × 64, which is ' + sq(64) + '. A square root goes the other way: ' + which.toLowerCase();
        if (v === 0) return which;
        return sideHint(v, 64);
      },
      win: () => '8. ' + mx('8 × 8 = 64') + ', so ' + rt(64) + mx(' = 8') + '.',
      won() { ans.mark('good'); ans.lock(); pic.set({ plain: false, side: '8', count: '64' }); pic.mark('good'); },
      solve() { ans.set(8); }
    };
  }
},

/* 7: squaring a sum is more than squaring each part */ squareCard(20, 4, {
  from: SA,
  prompt: 'What is ' + sq(24) + '?',
  sub: 'This square is not split yet. Choose the split yourself.',
  model: { plain: true },
  hint: v => v === 216 || v === 56 ? v + ' uses 40 for the large square. 20 × 2 is 40, but the large square is 20 × 20: 2 × 2 = 4, and each 20 brings a zero.'
    : v === 20 ? '20 is ' + mx('2 × 2') + ' and ' + mx('4 × 4') + ' added together, which squares the digits one at a time. The 2 in 24 is worth 20, and the square has two rectangles as well.' : '',
  why: 'The two squares alone are only ' + mx('400 + 16 = 416') + '. The two rectangles add ' + mx('80 + 80 = 160') + ' more.'
}),

/* 8: recognising a prime */ {
  from: PF,
  prompt: 'Which of these is a prime number?',
  why: () => whyBox(treeRow([{ cap: mx('27 = 3 × 3 × 3'), tree: T(27, 3, T(9, 3, 3)) }, { cap: mx('33 = 3 × 11'), tree: T(33, 3, 11) }, { cap: mx('39 = 3 × 13'), tree: T(39, 3, 13) }]), 22, [
    '27, 33 and 39 are odd, but each one can be split: 3 divides into all three. An odd number is not always prime.',
    '29 is not in the 2, 3, 4 or 5 times table, and ' + mx('6 × 6 = 36') + ' is already more than 29, so no larger number needs trying. 29 has exactly two factors: 1 and 29.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, PRIMES.map(String), ctx);
    ch.wrap.classList.add('cs-four');
    const want = PRIMES.indexOf(29);
    return {
      check() {
        const s = ch.sel()[0];
        if (s === want) return true;
        ch.mark(s, 'bad');
        const n = PRIMES[s];
        if (n === 27) return '27 is odd, but an odd number is not always prime. 27 has a factor other than 1 and 27: think of the 3 times table, or the 9 times table.';
        if (n === 33) return '33 is odd, but an odd number is not always prime. 33 has factors other than 1 and 33: try dividing it by 3.';
        return '39 is odd, but an odd number is not always prime. 39 has factors other than 1 and 39: try dividing it by 3.';
      },
      win: () => '29. Its only factors are 1 and 29. The others can be split: ' + mx('27 = 3 × 9') + ', ' + mx('33 = 3 × 11') + ' and ' + mx('39 = 3 × 13') + '.',
      won() { ch.mark(want, 'good'); ch.lock(); },
      solve() { ch.set([want]); }
    };
  }
},

/* 9: the lowest common multiple is not always the product */ {
  from: HL,
  prompt: 'Find the lowest common multiple (LCM) of 6 and 10.',
  sub: 'The tiles show the prime factors of each number.',
  why: () => whyBox(sharePic(6, 10, { once: true, cap: capL(6, 10) }), 14, [
    mx('6 = 2 × 3') + ' and ' + mx('10 = 2 × 5') + ' share a 2. Used once, with the 3 and the 5 left over, it gives ' + mx('2 × 3 × 5 = 30') + '.',
    mx('6 × 10 = 60') + ' is a common multiple, but it uses the shared 2 twice, so it is double the lowest one.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(sharePic(6, 10, { open: true })));
    const ans = makeAnswer(ctl, 'LCM of 6 and 10', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 30) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 60) return '60 is a common multiple of 6 and 10, but it is not the lowest. ' + mx('6 = 2 × 3') + ' and ' + mx('10 = 2 × 5') + ' share a 2, and ' + mx('6 × 10') + ' uses it twice. Use the shared 2 once.';
        if (v === 2) return '2 is the highest common factor of 6 and 10: it divides into both. A common multiple goes the other way: both numbers divide into it, so it cannot be smaller than 10.';
        if (v === 15) return '15 is ' + mx('3 × 5') + '. 3 and 5 divide into it, but 6 and 10 do not. Look at the tiles: what does each number need that 15 does not have?';
        return lcmFb(v, 6, 10);
      },
      win: () => '30. The shared 2 once, times the 3 and the 5 left over: ' + mx('2 × 3 × 5 = 30') + '.',
      won() { ans.mark('good'); ans.lock(); stage.replaceChildren(h(sharePic(6, 10, { once: true, cap: capL(6, 10) }))); },
      solve() { ans.set(30); }
    };
  }
},

/* 10: the index is not a multiplier */ {
  from: PT,
  prompt: 'What is ' + pw(5) + '?',
  why: () => whyBox(tensPic(5, true), 13, [
    pw(5) + ' is five 10s multiplied: ' + mx('10 × 10 × 10 × 10 × 10 = 100,000') + ', a 1 followed by five zeros.',
    'It is not ' + mx('10 × 5 = 50') + '. The index counts the 10s; it does not multiply the 10.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ans = makeAnswer(ctl, pw(5) + ' <span class="m">=</span>', ctx);
    ans.row.classList.add('cs-wide');
    const five = pw(5) + ' is five 10s multiplied: ' + mx('10 × 10 × 10 × 10 × 10') + '.';
    return {
      check() {
        const v = ans.value();
        if (v === 100000) return true;
        ans.mark('bad');
        if (isNaN(v)) return WHOLE;
        if (v === 50) return '50 is ' + mx('10 × 5') + '. The index is not a multiplier. ' + five;
        if (v === 15) return '15 is ' + mx('10 + 5') + '. The index is not added on. ' + five;
        if (v === 105) return 'The small 5 is not a digit of the number. ' + five;
        if (v === 10000 || v === 1000000) return fmt(v) + ' is a power of 10, but not this one. Each 10 that is multiplied puts one zero after the 1. Count the 10s again. ' + five;
        if (v === 500000 || v === 500) return 'There is no 5 in the multiplication: the 5 only counts the 10s. ' + five;
        return five + ' Multiply them one at a time.';
      },
      win: () => mx(p10(5) + ' = 100,000') + ': five 10s multiplied, not ' + mx('10 × 5') + '.',
      won() { ans.mark('good'); ans.lock(); stage.hidden = false; stage.append(h(tensPic(5, true))); },
      solve() { ans.set('100,000'); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
