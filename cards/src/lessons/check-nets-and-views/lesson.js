/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);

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

// A typed whole number. post: the unit shown after the box.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="kv-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.replace(/[\s,$]/g, ''); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="kv-wy"><div class="kv-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="kv-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
const whyNet = (pic, width, lines) => '<div class="kn-wy"><div class="kn-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="kn-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- buildings of cubes and their views ---------- */
// A building is a height map: rows of numbers, the back row first, each number the cubes stacked on that square of
// the base. Every cube sits on the ground or on another cube, so the map leaves nothing out.
// views(heights) returns the three views of a building:
//   top:   rows of true or false (the back row first): is there a stack on that square?
//   front: the height of each column of the front view, from left to right (the tallest stack in that column),
//   side:  the height of each column of the view from the right, from left to right. Seen from the right the front
//          of the building is on the left, so this runs from the front row to the back row.
function views(hm) {
  const cols = hm[0].length;
  return {
    top: hm.map(r => r.map(v => v > 0)),
    front: Array.from({ length: cols }, (_, c) => Math.max(...hm.map(r => r[c]))),
    side: hm.map(r => Math.max(...r)).reverse()
  };
}
const total = hm => hm.reduce((s, r) => s + r.reduce((a, b) => a + b, 0), 0);
const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const sameGrid = (a, b) => a.length === b.length && a.every((r, i) => sameList(r, b[i]));
// the squares shaded in a view that is `rows` squares high, from the height of each of its columns
const colCells = (hts, rows) => Array.from({ length: rows }, (_, r) => hts.map(v => rows - 1 - r < v));
// the height of each column of a shaded grid, or null if a column has a gap under a shaded square
const cellCols = cells => {
  const rows = cells.length, out = [];
  for (let c = 0; c < cells[0].length; c++) {
    let n = 0;
    while (n < rows && cells[rows - 1 - n][c]) n++;
    for (let r = 0; r < rows - n; r++) if (cells[r][c]) return null;
    out.push(n);
  }
  return out;
};


// A building drawn from its height map in an oblique view (after makeCubes in volume-of-rectangular-prisms): across
// is across, back is drawn up and to the right at DX and DY for each cube, and up is up. The front, the top and the
// right-hand side of each cube can be seen.
// o: { h: the height map, k: pixels to a cube, zh: the height of the picture in cubes (default: the tallest stack),
//      fill: 'known' (yellow, the default) or 'other' (purple: a second building),
//      front: false leaves out the arrow and the word "front" under the front edge, s: scale on the page, say }
const DX = 0.4, DY = 0.3;
function buildBox(o) {
  const R = o.h.length, C = o.h[0].length, zh = o.zh || Math.max(1, ...o.h.map(r => Math.max(...r))), k = o.k;
  const pad = [6, 6, o.front === false ? 6 : 30, 6];
  return { R, C, zh, pad, W: pad[3] + (C + R * DX) * k + pad[1], H: pad[0] + (zh + R * DY) * k + pad[2] };
}
function buildSvg(o) {
  const { R, C, zh, pad, W, H } = buildBox(o), k = o.k, fill = o.fill || 'known';
  const n1 = v => v.toFixed(1);
  const P = (x, y, z) => [pad[3] + (x + y * DX) * k, pad[0] + (zh + R * DY - z - y * DY) * k];
  const poly = (cls, a) => '<polygon class="' + cls + '" points="' + a.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  let s = '';
  // the base: one square for each place a stack can stand
  for (let i = 0; i <= C; i++) { const p = P(i, 0, 0), q = P(i, R, 0); s += '<line class="kv-obase" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; }
  for (let j = 0; j <= R; j++) { const p = P(0, j, 0), q = P(C, j, 0); s += '<line class="kv-obase" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; }
  // cubes from the back row to the front, from the left to the right and from the ground up, so nearer cubes cover
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (let z = 0; z < o.h[r][c]; z++) {
    const y = R - 1 - r;
    const side = [P(c + 1, y, z), P(c + 1, y + 1, z), P(c + 1, y + 1, z + 1), P(c + 1, y, z + 1)];
    s += poly('kv-of ' + fill, [P(c, y, z + 1), P(c + 1, y, z + 1), P(c + 1, y + 1, z + 1), P(c, y + 1, z + 1)]) +
      poly('kv-of ' + fill, [P(c, y, z), P(c + 1, y, z), P(c + 1, y, z + 1), P(c, y, z + 1)]) + poly('kv-of ' + fill, side) + poly('kv-osh', side);
  }
  if (o.front !== false) {
    const m = P(C / 2, 0, 0);
    s += '<path class="kv-oarrow" d="M' + n1(m[0] - 34) + ' ' + n1(m[1] + 24) + 'v-14m-5 6l5 -7l5 7"/><text class="kv-ol" x="' + n1(m[0] - 24) + '" y="' + n1(m[1] + 23) + '">front</text>';
  }
  return '<svg class="kv-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A building made of cubes') + '">' + s + '</svg>';
}
const buildWidth = o => 'width:min(100%,' + (buildBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + buildBox(o).W.toFixed(0);
// A still building, as HTML.
const buildPic = o => '<div class="kv-pic" style="' + buildWidth(o) + '">' + buildSvg(o) + '</div>';
const sayBuild = hm => 'A building of cubes on a base ' + hm[0].length + ' squares wide and ' + hm.length + ' deep. Heights of the stacks, ' + hm.map((r, i) => (i === 0 ? 'back row' : i === hm.length - 1 ? 'front row' : 'next row') + ' from the left: ' + r.join(', ')).join('; ');

// One view on a square grid, as HTML: a caption above a grid with the squares of the view shaded.
// o: { cells: rows of true or false (the top row first), or cols: the height of each column with rows: the height of
//      the grid in squares (default: the tallest column), labs: rows of numbers written in the squares (a top view
//      with its heights; 0 is left blank), cap: the caption ('Front view'), u: pixels to a square (26),
//      fill: 'known' (yellow, the default), 'find' (blue) or 'other' (purple), foot: a word under the grid ('front'),
//      s: scale on the page, say }
function viewGrid(o) {
  const cells = o.cells || colCells(o.cols, o.rows || Math.max(1, ...o.cols)), R = cells.length, C = cells[0].length, u = o.u || 26, fill = o.fill || 'known';
  const foot = o.foot ? 17 : 0, W = C * u + 4, H = R * u + 4 + foot;
  let s = '';
  cells.forEach((row, r) => row.forEach((on, c) => {
    s += '<rect class="kv-c' + (on ? ' ' + fill : '') + '" x="' + (2 + c * u) + '" y="' + (2 + r * u) + '" width="' + u + '" height="' + u + '"/>';
    if (o.labs && o.labs[r][c]) s += '<text class="kv-n" x="' + (2 + c * u + u / 2) + '" y="' + (2 + r * u + u / 2 + 6) + '" text-anchor="middle">' + o.labs[r][c] + '</text>';
  }));
  if (o.foot) s += '<text class="kv-vl" x="' + W / 2 + '" y="' + (H - 3) + '" text-anchor="middle">' + o.foot + '</text>';
  const say = o.say || ((o.cap || 'A view') + ': ' + (o.cols ? 'columns ' + o.cols.join(', ') + ' squares tall, from the left' : cells.map((row, r) => 'row ' + (r + 1) + ' ' + row.map((on, c) => o.labs ? o.labs[r][c] : on ? 'shaded' : 'blank').join(', ')).join('; ')));
  return '<figure class="kv-fig" style="width:' + (W / 16 * (o.s || 1)).toFixed(2) + 'rem">' + (o.cap ? '<figcaption>' + o.cap + '</figcaption>' : '') +
    '<svg class="kv-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + say + '">' + s + '</svg></figure>';
}
// the three views of a building side by side, as HTML (side: the view from the right)
const threeViews = (hm, o) => { const v = views(hm), rows = Math.max(...v.front); return '<div class="kv-views">' + viewGrid(more({ cells: v.top, cap: 'Top view', foot: 'front' }, o)) + viewGrid(more({ cols: v.front, rows, cap: 'Front view' }, o)) + viewGrid(more({ cols: v.side, rows, cap: 'Side view' }, o)) + '</div>'; };

// A grid the student shades, to draw a view. o: { rows, cols, cap: the caption, foot: a word under the grid }.
// Every square is a button at least 40 px wide; tapping it shades it blue or clears it. cells() gives rows of true
// or false (the top row first), set(cells) shades, mark('bad' or 'good') colours the grid, lock() ends tapping.
function makeView(host, o, ctx) {
  const wrap = h('<figure class="kv-fig kv-shade">' + (o.cap ? '<figcaption>' + o.cap + '</figcaption>' : '') + '<div class="kv-grid" role="group" aria-label="' + (o.cap || 'Your drawing') + '" style="grid-template-columns:repeat(' + o.cols + ',auto)"></div>' + (o.foot ? '<span class="kv-foot">' + o.foot + '</span>' : '') + '</figure>');
  const grid = $('.kv-grid', wrap), btns = [];
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) {
    const b = h('<button type="button" class="kv-cell" aria-pressed="false" aria-label="Row ' + (r + 1) + ', column ' + (c + 1) + '"></button>');
    b.onclick = () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); grid.classList.remove('bad', 'good'); ctx.touch(btns.some(x => x.getAttribute('aria-pressed') === 'true')); };
    btns.push(b); grid.append(b);
  }
  host.append(wrap);
  return {
    cells: () => Array.from({ length: o.rows }, (_, r) => Array.from({ length: o.cols }, (_, c) => btns[r * o.cols + c].getAttribute('aria-pressed') === 'true')),
    set: cells => btns.forEach((b, i) => b.setAttribute('aria-pressed', !!cells[Math.floor(i / o.cols)][i % o.cols])),
    mark: cls => { grid.classList.remove('bad', 'good'); if (cls) grid.classList.add(cls); },
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

/* ---------- isometric drawings ---------- */
// turnMap(heights, corner): the height map turned so that the corner of the building nearest the viewer becomes its
// front right corner. corner: 'FR' (front right, no turn), 'FL' (front left), 'BL' (back left) or 'BR' (back right).
function turnMap(hm, corner) {
  const R = hm.length, C = hm[0].length;
  if (corner === 'BL') return hm.map((r, i) => r.map((_, j) => hm[R - 1 - i][C - 1 - j]));
  if (corner === 'FL') return Array.from({ length: C }, (_, i) => Array.from({ length: R }, (_, j) => hm[j][C - 1 - i]));
  if (corner === 'BR') return Array.from({ length: C }, (_, i) => Array.from({ length: R }, (_, j) => hm[R - 1 - j][i]));
  return hm;
}
// isoPic(o): an isometric drawing of a cube building, as HTML, made from its height map and a viewing corner, on a
// grid of dots. The viewer stands at one corner of the building and looks down on it, so the top of each cube and
// two of its sides can be seen: the top is the lightest tone, the side on the left is darker and the side on the
// right is the darkest. Every corner of every cube lands on a dot. Cubes are drawn from the furthest to the nearest,
// and a face that touches another cube is left out, so a hidden cube is not drawn.
// o: { h: the height map (rows of stack heights, the back row first), corner: the corner nearest the viewer, 'FR'
//      (front right, the default), 'FL', 'BL' or 'BR', k: pixels to a cube edge, zh: the height of the picture in
//      cubes (default: the tallest stack), fill: 'known' (yellow, the default), 'other' (purple) or 'find' (blue),
//      front: false leaves out the arrow and the word "front" (they are drawn only from 'FR' and 'FL', where the
//      front of the building can be seen), base: true draws the squares of the base on the ground,
//      box: n draws the dashed outline of a full box n cubes high on the same base, dots: false leaves out the dots,
//      cap: a caption above the drawing, s: scale on the page, say: the description for a screen reader }
const ISO = Math.sqrt(3) / 2;
function isoGeo(o) {
  const corner = o.corner || 'FR', m = turnMap(o.h, corner), R = m.length, C = m[0].length, k = o.k;
  const zh = Math.max(o.zh || 0, o.box || 0) || Math.max(1, ...m.map(r => Math.max(...r)));
  // across (x) is drawn down and to the right, back (y) up and to the right, and up (z) straight up
  const raw = (x, y, z) => [(x + y) * ISO * k, ((x - y) / 2 - z) * k];
  let x0 = 0, x1 = (C + R) * ISO * k, y1 = C / 2 * k, tail = null, tip = null;
  const y0 = (-R / 2 - zh) * k;
  if (o.front !== false && (corner === 'FR' || corner === 'FL')) {
    tail = corner === 'FR' ? raw(C / 2, -1.5, 0) : raw(C + 1.5, R / 2, 0);
    tip = corner === 'FR' ? raw(C / 2, -0.4, 0) : raw(C + 0.4, R / 2, 0);
    x0 = Math.min(x0, tail[0] - 22); x1 = Math.max(x1, tail[0] + 22); y1 = Math.max(y1, tail[1] + 20);
  }
  const pad = 7;
  return { m, R, C, k, zh, raw, tail, tip, x0, x1, y0, y1, ox: pad - x0, oy: pad - y0, W: x1 - x0 + 2 * pad, H: y1 - y0 + 2 * pad };
}
function isoSvg(o) {
  const g = isoGeo(o), { m, R, C, k, zh } = g, fill = o.fill || 'known';
  const n1 = v => v.toFixed(1);
  const xy = (x, y, z) => { const p = g.raw(x, y, z); return [p[0] + g.ox, p[1] + g.oy]; };
  const pt = (x, y, z) => { const p = xy(x, y, z); return n1(p[0]) + ',' + n1(p[1]); };
  const quad = (cls, a) => '<polygon class="' + cls + '" points="' + a.join(' ') + '"/>';
  const ht = (x, y) => x < 0 || x >= C || y < 0 || y >= R ? 0 : m[R - 1 - y][x];
  let s = '';
  // the dot paper: one dot wherever a corner of a cube could be
  if (o.dots !== false) {
    const sx = ISO * k, sy = k / 2;
    for (let i = Math.ceil((g.x0 - 3) / sx); i <= Math.floor((g.x1 + 3) / sx); i++)
      for (let j = Math.ceil((g.y0 - 3) / sy); j <= Math.floor((g.y1 + 3) / sy); j++)
        if ((i + j) % 2 === 0) s += '<circle class="kv-dot" cx="' + n1(i * sx + g.ox) + '" cy="' + n1(j * sy + g.oy) + '" r="1.3"/>';
  }
  if (o.base) for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) s += quad('kv-base', [pt(x, y, 0), pt(x + 1, y, 0), pt(x + 1, y + 1, 0), pt(x, y + 1, 0)]);
  // cubes from the back to the front, from the left to the right and from the ground up, so nearer cubes cover
  for (let y = R - 1; y >= 0; y--) for (let x = 0; x < C; x++) for (let z = 0, n = ht(x, y); z < n; z++) {
    if (ht(x, y - 1) <= z) s += quad('kv-f kv-l ' + fill, [pt(x, y, z), pt(x + 1, y, z), pt(x + 1, y, z + 1), pt(x, y, z + 1)]);
    if (ht(x + 1, y) <= z) s += quad('kv-f kv-r ' + fill, [pt(x + 1, y, z), pt(x + 1, y + 1, z), pt(x + 1, y + 1, z + 1), pt(x + 1, y, z + 1)]);
    if (z === n - 1) s += quad('kv-f kv-t ' + fill, [pt(x, y, z + 1), pt(x + 1, y, z + 1), pt(x + 1, y + 1, z + 1), pt(x, y + 1, z + 1)]);
  }
  if (o.box) {
    const H = o.box;
    s += quad('kv-boxl', [pt(0, 0, H), pt(C, 0, H), pt(C, R, H), pt(0, R, H)]) + quad('kv-boxl', [pt(0, 0, 0), pt(C, 0, 0), pt(C, 0, H), pt(0, 0, H)]) +
      quad('kv-boxl', [pt(C, 0, 0), pt(C, R, 0), pt(C, R, H), pt(C, 0, H)]);
  }
  if (g.tail) {
    const a = [g.tail[0] + g.ox, g.tail[1] + g.oy], b = [g.tip[0] + g.ox, g.tip[1] + g.oy];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const barb = sgn => n1(b[0] - 8 * ux + sgn * 5 * uy) + ' ' + n1(b[1] - 8 * uy - sgn * 5 * ux);
    s += '<path class="kv-arrow" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'L' + n1(b[0]) + ' ' + n1(b[1]) + 'M' + barb(1) + 'L' + n1(b[0]) + ' ' + n1(b[1]) + 'L' + barb(-1) + '"/>' +
      '<text class="kv-lab" x="' + n1(a[0]) + '" y="' + n1(a[1] + 16) + '" text-anchor="middle">front</text>';
  }
  return '<svg class="kv-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="img" aria-label="' + (o.say || 'An isometric drawing of a building made of cubes') + '">' + s + '</svg>';
}
const isoRem = o => (isoGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem';
const isoPic = o => o.cap ? '<figure class="kv-fig" style="width:' + isoRem(o) + '"><figcaption>' + o.cap + '</figcaption>' + isoSvg(o) + '</figure>'
  : '<div class="kv-pic" style="width:min(100%,' + isoRem(o) + ')">' + isoSvg(o) + '</div>';
// The layers of a building pulled apart, as HTML: one isometric drawing for each layer, the bottom layer first, each
// on the squares of the base. o: { k, count: true writes the number of cubes in each caption }.
const layerMaps = hm => Array.from({ length: Math.max(...hm.map(r => Math.max(...r))) }, (_, z) => hm.map(r => r.map(v => v > z ? 1 : 0)));
function layers(hm, o) {
  const ls = layerMaps(hm), name = i => i === 0 ? 'Bottom layer' : i === ls.length - 1 ? 'Top layer' : ls.length === 3 ? 'Middle layer' : 'Layer ' + (i + 1);
  return '<div class="kv-layers">' + ls.map((l, i) => isoPic({ h: l, k: o.k, base: true, front: false, cap: name(i) + (o.count ? ': ' + total(l) : ''), say: name(i) + ' of the building, pulled out' + (o.count ? ': ' + plural(total(l), 'cube') : '') })).join('') + '</div>';
}

// Choices that are pictures. items: [{ pic: HTML, cap: the letter under it, say: the description }]. sel(), set([...]),
// mark(i, 'bad' or 'good') and lock() are as for makeChoices.
function makePicTiles(host, items, ctx, cls) {
  const wrap = h('<div class="kv-tiles ' + (cls || '') + '" role="group"></div>');
  const btns = items.map(it => {
    const b = h('<button type="button" class="kv-tile" aria-pressed="false" aria-label="' + it.say + '"><span class="kv-tp" aria-hidden="true">' + it.pic + '</span><span class="kv-cap">' + it.cap + '</span></button>');
    b.onclick = () => { btns.forEach(x => { x.setAttribute('aria-pressed', x === b); x.classList.remove('bad', 'good'); }); ctx.touch(true); };
    wrap.append(b);
    return b;
  });
  host.append(wrap);
  return {
    wrap,
    sel: () => btns.map((b, i) => b.getAttribute('aria-pressed') === 'true' ? i : -1).filter(i => i >= 0),
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}


/* ---------- nets that fold (from nets) ---------- */
const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vMid = pts => pts.reduce((c, p) => [c[0] + p[0] / pts.length, c[1] + p[1] / pts.length, c[2] + p[2] / pts.length], [0, 0, 0]);
// A net is a list of faces: { pts: the corners of the face lying flat, as [across, down] pairs in units,
//   par: the index of the face it is hinged to (an earlier face in the list; the first face has none and stays on
//        the table), ang: how many degrees it turns about that hinge when the net is folded (default 90) }.
// prepNet finds each hinge (the edge a face shares with its parent) and then folds the net once to work out:
//   net.free: the edges that are not hinges, as keys 'face:edge' (edge e of a face runs from corner e to the next),
//   net.pair: the pairing table, { 'face:edge': 'face:edge' }: the two edges that meet when the net is folded,
//   net.clash: the faces that land on top of another face (none for a true net).
const RAD = Math.PI / 180;
const near2 = (p, q) => Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;
const near3 = (p, q) => Math.abs(p[0] - q[0]) < 1e-4 && Math.abs(p[1] - q[1]) < 1e-4 && Math.abs(p[2] - q[2]) < 1e-4;
// the point p turned by th about the line through a in the direction u (a and u lie in the table)
function turn(p, a, u, th) {
  const v = [p[0] - a[0], p[1] - a[1], p[2]], c = Math.cos(th), s = Math.sin(th), d = u[0] * v[0] + u[1] * v[1];
  return [a[0] + v[0] * c + u[1] * v[2] * s + u[0] * d * (1 - c), a[1] + v[1] * c - u[0] * v[2] * s + u[1] * d * (1 - c), v[2] * c + (u[0] * v[1] - u[1] * v[0]) * s];
}
// every face of the net in space when it is folded t of the way (0 flat, 1 folded); up from the table is positive
function fold3(net, t) {
  return net.faces.map((f, i) => {
    let pts = f.pts.map(p => [p[0], p[1], 0]);
    for (let j = i; net.faces[j].par != null; j = net.faces[j].par) {
      const g = net.faces[j];
      pts = pts.map(p => turn(p, g.a, g.u, g.s * (g.ang == null ? 90 : g.ang) * RAD * t));
    }
    return pts;
  });
}
function prepNet(faces) {
  const net = { faces, free: [], pair: {}, clash: [] }, hinge = {};
  faces.forEach((f, i) => {
    if (f.par == null) return;
    const p = faces[f.par], n = f.pts.length, m = p.pts.length;
    for (let e = 0; e < n; e++) for (let j = 0; j < m; j++) {
      const a = f.pts[e], b = f.pts[(e + 1) % n], c = p.pts[j], d = p.pts[(j + 1) % m];
      if ((near2(a, c) && near2(b, d)) || (near2(a, d) && near2(b, c))) {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), mid = f.pts.reduce((q, r) => [q[0] + r[0] / n, q[1] + r[1] / n], [0, 0]);
        f.a = a; f.u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
        f.s = f.u[0] * (mid[1] - a[1]) - f.u[1] * (mid[0] - a[0]) > 0 ? 1 : -1;
        hinge[i + ':' + e] = hinge[f.par + ':' + j] = true;
      }
    }
  });
  const b0 = faces.find(f => f.par == null).pts;
  net.c = b0.reduce((q, r) => [q[0] + r[0] / b0.length, q[1] + r[1] / b0.length], [0, 0]);
  const F = fold3(net, 1), mids = F.map(vMid);
  faces.forEach((f, i) => f.pts.forEach((_, e) => { if (!hinge[i + ':' + e]) net.free.push(i + ':' + e); }));
  const ends = k => { const q = k.split(':'), pts = F[+q[0]]; return [pts[+q[1]], pts[(+q[1] + 1) % pts.length]]; };
  net.free.forEach(k => {
    const a = ends(k), same = net.free.filter(k2 => { if (k2 === k) return false; const b = ends(k2); return (near3(a[0], b[0]) && near3(a[1], b[1])) || (near3(a[0], b[1]) && near3(a[1], b[0])); });
    if (same.length === 1) net.pair[k] = same[0];
  });
  mids.forEach((c, i) => { if (mids.some((d, j) => j !== i && near3(c, d))) net.clash.push(i); });
  return net;
}
// A net of unit squares. cells: [[column, row] or [column, row, parent]], the base first; a cell is hinged to the
// first earlier cell beside it unless a parent is given (needed where the squares make a ring).
const gridNet = cells => prepNet(cells.map((c, i) => ({ pts: [[c[0], c[1]], [c[0] + 1, c[1]], [c[0] + 1, c[1] + 1], [c[0], c[1] + 1]],
  par: !i ? null : c[2] != null ? c[2] : cells.findIndex((d, j) => j < i && Math.abs(d[0] - c[0]) + Math.abs(d[1] - c[1]) === 1) })));
// A net of rectangles. rs: [[x, y, width, height, parent]], the base first (no parent).
const rectFace = r => ({ pts: [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]], par: r[4] == null ? null : r[4] });
const rectNet = rs => prepNet(rs.map(rectFace));
// A net of a prism with equilateral ends: n rectangles side by side (each s wide and len long, hinged in a chain
// from the first, or from the one numbered base, which stays on the table) and triangles on them. tris: [[rectangle, 'top' or 'bottom']]. flip: true lays the strip on its side.
function triStrip(s, len, n, tris, flip, base) {
  const th = s * Math.sqrt(3) / 2, faces = [];
  for (let i = 0; i < n; i++) faces.push({ pts: [[i * s, th], [i * s + s, th], [i * s + s, th + len], [i * s, th + len]], par: i === (base || 0) ? null : i < (base || 0) ? i + 1 : i - 1, ang: 120 });
  tris.forEach(t => { const x = t[0] * s; faces.push({ pts: t[1] === 'top' ? [[x, th], [x + s / 2, 0], [x + s, th]] : [[x, th + len], [x + s, th + len], [x + s / 2, 2 * th + len]], par: t[0] }); });
  if (flip) faces.forEach(f => { f.pts = f.pts.map(p => [p[1], p[0]]); });
  return prepNet(faces);
}

// The view. A flat net is seen from straight above. As it folds the view tips over and turns a little, so that
// the folded solid is seen from the front and above (net.yaw, in degrees, sets another turn for one net, so that an
// open side faces the front). Each point comes back as [across, down, how near it is].
const TILT = 58 * RAD, YAW = -24 * RAD;
function project(net, t) {
  const c = net.c, ti = TILT * t, ya = (net.yaw == null ? YAW : net.yaw * RAD) * t, cy = Math.cos(ya), sy = Math.sin(ya), ct = Math.cos(ti), st = Math.sin(ti);
  return fold3(net, t).map(pts => pts.map(p => {
    const x = p[0] - c[0], y = p[1] - c[1], x2 = x * cy - y * sy, y2 = x * sy + y * cy;
    return [c[0] + x2, c[1] + y2 * ct - p[2] * st, y2 * st + p[2] * ct];
  }));
}
const extent = polys => {
  const xs = [], ys = [];
  polys.forEach(a => a.forEach(p => { xs.push(p[0]); ys.push(p[1]); }));
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x0, y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
};

// A net as SVG, flat or part folded. o: { net, t: how far it is folded (0 flat, the default, to 1),
//   u: pixels to a unit (40), pad: [top, right, bottom, left] in pixels,
//   plain: true leaves the faces white, so that a marked face stands out (otherwise every face is yellow),
//   fill: { face: 'known' (yellow), 'find' (blue) or 'second' (purple) },
//   labs: { face: a label written on the face; one that starts with ? is blue },
//   edges: [{ k: 'face:edge', cls: 'known', 'find' or 'second' }] edges drawn thick in a colour,
//   tap: 'face' or 'edge' makes the faces, or the edges that are not folds, into buttons (flat net only; every
//        target is at least 32 px), can: the faces that can be tapped (default all), skip: the edges that cannot
//        (a marked edge), sel: the one chosen (blue),
//   clash: true colours the faces that land on another face amber once the net is folded,
//   places: [{ pts, lab }] dashed outlines where one more face could go (flat net only),
//   meas: { x, y0, y1, lab } a measuring line down the page at x, labelled on its left (flat net only),
//   room: true keeps room for the folded solid, so the picture is the same size at every stage of the fold,
//   box: [width, height] in units makes the picture at least that large (rows of pictures at one scale),
//   s: scale on the page, say: the description }
// netDraw returns { svg, W, H, segs: where each edge that can be tapped is, in pixels }.
function netDraw(o, live) {
  const net = o.net, t = o.t || 0, u = o.u || 40, pad = o.pad || [5, 5, 5, 5], flat = t === 0;
  const pr = project(net, t), places = flat ? (o.places || []) : [];
  let bx, sh = [0, 0];
  if (o.room || o.box) {
    const fl = extent(net.faces.map(f => f.pts).concat((o.places || []).map(p => p.pts)));
    const fo = net.fo || (net.fo = extent(project(net, 1)));
    const w = Math.max(fl.w, o.room ? fo.w : 0, o.box ? o.box[0] : 0), hh = Math.max(fl.h, o.room ? fo.h : 0, o.box ? o.box[1] : 0);
    bx = { x0: fl.cx - w / 2, y0: fl.cy - hh / 2, w, h: hh };
    sh = [t * (fl.cx - fo.cx), t * (fl.cy - fo.cy)];
  } else bx = extent(pr.concat(places.map(p => p.pts)));
  const X = p => [pad[3] + (p[0] + sh[0] - bx.x0) * u, pad[0] + (p[1] + sh[1] - bx.y0) * u];
  const W = pad[3] + bx.w * u + pad[1], H = pad[0] + bx.h * u + pad[2];
  const n1 = v => v.toFixed(1), ptsOf = a => a.map(p => n1(X(p)[0]) + ',' + n1(X(p)[1])).join(' ');
  const mid = a => a.reduce((c, p) => [c[0] + p[0] / a.length, c[1] + p[1] / a.length, c[2] + (p[2] || 0) / a.length], [0, 0, 0]);
  const txt = (p, t2, cls) => '<text class="kn-l' + (String(t2)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(p[0]) + '" y="' + n1(p[1] + 5.5) + '" text-anchor="middle">' + t2 + '</text>';
  const fills = o.fill || {}, labs = o.labs || {}, selFace = o.tap === 'face' && o.sel != null ? +o.sel : -1;
  const order = pr.map((a, i) => i).sort((i, j) => mid(pr[i])[2] - mid(pr[j])[2] || i - j);
  let s = '', hits = '';
  const segs = {};
  order.forEach(i => {
    const a = pr[i], pts = ptsOf(a);
    const cls = o.clash && t > 0.97 && net.clash.includes(i) ? 'clash' : i === selFace ? 'find sel' : fills[i] || (o.plain ? 'plain' : 'known');
    s += '<polygon class="kn-f ' + cls + '" points="' + pts + '"/>';
    if (!flat) {
      const n = vCross(vSub(a[1], a[0]), vSub(a[2], a[0])), facing = Math.abs(n[2]) / (Math.hypot(n[0], n[1], n[2]) || 1);
      s += '<polygon class="kn-sh" fill-opacity="' + (0.2 * (1 - facing)).toFixed(3) + '" points="' + pts + '"/>';
    }
    if (labs[i] != null) s += txt(X(mid(a)), labs[i]);
  });
  const seg = k => { const q = k.split(':'), a = pr[+q[0]]; return X(a[+q[1]]).concat(X(a[(+q[1] + 1) % a.length])); };
  const edges = (o.edges || []).concat(o.tap === 'edge' && o.sel ? [{ k: o.sel, cls: 'find sel' }] : []);
  edges.forEach(e => { const g = seg(e.k); s += '<line class="kn-e ' + e.cls + '" x1="' + n1(g[0]) + '" y1="' + n1(g[1]) + '" x2="' + n1(g[2]) + '" y2="' + n1(g[3]) + '"/>'; });
  places.forEach(p => { s += '<polygon class="kn-place" points="' + ptsOf(p.pts) + '"/>' + txt(X(mid(p.pts)), p.lab, 'q big'); });
  if (flat && o.meas) {
    const m = o.meas, p = X([m.x, m.y0]), q = X([m.x, m.y1]);
    s += '<path class="kn-un" d="M' + n1(p[0] - 5) + ' ' + n1(p[1]) + 'h10M' + n1(p[0]) + ' ' + n1(p[1]) + 'V' + n1(q[1]) + 'M' + n1(q[0] - 5) + ' ' + n1(q[1]) + 'h10"/>' +
      '<text class="kn-l' + (m.lab[0] === '?' ? ' q' : '') + '" x="' + n1(p[0] - 10) + '" y="' + n1((p[1] + q[1]) / 2 + 5.5) + '" text-anchor="end">' + m.lab + '</text>';
  }
  if (live && flat && o.tap === 'face') net.faces.forEach((f, i) => {
    if (o.can && !o.can.includes(i)) return;
    hits += '<polygon class="kn-hit" points="' + ptsOf(pr[i]) + '" data-k="' + i + '" tabindex="0" role="button" aria-pressed="' + (i === selFace) + '" aria-label="Square ' + (i + 1) + '"/>';
  });
  if (live && flat && o.tap === 'edge') net.free.forEach((k, n) => {
    if (o.skip && o.skip.includes(k)) return;
    const g = segs[k] = seg(k), len = Math.hypot(g[2] - g[0], g[3] - g[1]) || 1, cut = Math.min(5, len / 5), ux = (g[2] - g[0]) / len, uy = (g[3] - g[1]) / len;
    const a = [g[0] + ux * cut, g[1] + uy * cut], b = [g[2] - ux * cut, g[3] - uy * cut], nx = -uy * 18, ny = ux * 18;
    hits += '<polygon class="kn-ehit" points="' + [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]].map(q => n1(q[0]) + ',' + n1(q[1])).join(' ') + '" data-k="' + k + '" tabindex="0" role="button" aria-pressed="' + (k === o.sel) + '" aria-label="Edge ' + (n + 1) + '"/>';
  });
  return { W, H, segs, svg: '<svg class="kn-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (hits ? 'group' : 'img') + '" aria-label="' + (o.say || 'A net') + '">' + s + hits + '</svg>' };
}
const netSvg = o => netDraw(o, false).svg;
const netWidth = o => { const W = netDraw(o, false).W; return 'width:min(100%,' + (W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + W.toFixed(0); };
// A still net (flat, part folded or folded), to scale, as HTML.
const netPic = o => '<div class="kn-pic" style="' + netWidth(o) + '">' + netSvg(o) + '</div>';

// Runs draw(t) from one stage of the fold to another over about a second (at once with reduced motion).
function tween(el, from, to, draw) {
  const id = el.ntRun = (el.ntRun || 0) + 1;
  const still = !window.requestAnimationFrame || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (still || from === to) { draw(to); return; }
  const t0 = performance.now(), ms = 1300 * Math.abs(to - from);
  const step = now => {
    if (el.ntRun !== id || !el.isConnected) return;
    const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
    draw(k === 1 ? to : from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// A net on a card. o is as for netDraw, and also btn: true for a Fold button under the picture (shown once
// allowFold() is called). With o.tap the student taps a face or an edge: sel() is its key (a face index, or
// 'face:edge'), and ctx.touch(true) is called. An edge is chosen by the nearest edge to the tap, so two edges that
// meet at a corner cannot be confused. While the net is folded nothing can be chosen; tapping the picture unfolds it.
// update(more) changes the picture, set(key) chooses, mark('bad' or 'good') colours the choice, fold(to, now) folds
// (1) or unfolds (0), lock() ends tapping.
function makeNet(host, o, ctx) {
  o = more({ room: true }, o);
  const wrap = h('<div class="kn-net"><div class="kn-pic"></div>' + (o.btn ? '<button type="button" class="kn-btn" hidden></button>' : '') + '</div>');
  const pic = $('.kn-pic', wrap), btn = $('.kn-btn', wrap);
  let locked = false, t = 0, can = false, segs = {};
  function draw(focus) {
    const d = netDraw(more(o, { t }), !locked);
    segs = d.segs;
    pic.setAttribute('style', netWidth(o)); pic.innerHTML = d.svg;
    pic.classList.toggle('folded', t > 0);
    if (btn) { btn.hidden = !can; btn.textContent = t > 0.5 ? 'Unfold' : 'Fold'; }
    if (focus != null) { const el = pic.querySelector('[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function fold(to, now) { const from = t; if (now) { pic.ntRun = (pic.ntRun || 0) + 1; t = to; draw(); } else tween(pic, from, to, v => { t = v; draw(); }); }
  function choose(k, focus) {
    if (locked) return;
    o.sel = k; o.edges = (o.edges || []).filter(e => !e.tmp); pic.classList.remove('bad', 'good');
    draw(focus ? k : null);
    if (ctx) ctx.touch(true);
  }
  pic.addEventListener('click', e => {
    if (t > 0) { if (!locked) fold(0); return; }
    const el = e.target.closest('[data-k]');
    if (!el) return;
    let k = el.dataset.k;
    if (o.tap === 'edge' && e.detail) {                    // a tap or click: take the edge nearest to it
      const svg = $('svg', pic), r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      const x = (e.clientX - r.left) * vb.width / r.width, y = (e.clientY - r.top) * vb.height / r.height;
      let best = Infinity;
      Object.keys(segs).forEach(k2 => {
        const g = segs[k2], dx = g[2] - g[0], dy = g[3] - g[1], f = Math.max(0, Math.min(1, ((x - g[0]) * dx + (y - g[1]) * dy) / (dx * dx + dy * dy)));
        const d = Math.hypot(x - g[0] - f * dx, y - g[1] - f * dy);
        if (d < best) { best = d; k = k2; }
      });
    }
    choose(k, true);
  });
  pic.addEventListener('keydown', e => {
    const el = e.target.closest('[data-k]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); choose(el.dataset.k, true); }
  });
  if (btn) btn.onclick = () => fold(t > 0.5 ? 0 : 1);
  draw();
  host.append(wrap);
  return {
    sel: () => o.sel,
    set(k) { o.sel = k; draw(); },
    update(m) { Object.assign(o, m); draw(); },
    mark(cls) { pic.classList.remove('bad', 'good'); if (cls) pic.classList.add(cls); },
    fold, folded: () => t > 0,
    allowFold() { can = true; draw(); },
    lock() { locked = true; draw(); }
  };
}

// Choices that are pictures of nets. items: [{ o: a net as for netDraw, cap: the letter under it, say: the
// description }]; multi: true lets more than one be chosen. A tile can fold where it stands: fold(i, 1). Choosing
// a tile lays every tile flat again. sel(), set([...]), mark(i, 'bad' or 'good') and lock() are as for makeChoices.
function makeTiles(host, items, ctx, multi, cls) {
  const wrap = h('<div class="kn-tiles ' + (cls || '') + '" role="group"></div>');
  const ts = items.map(() => 0);
  let locked = false;
  const btns = items.map((it, i) => {
    const o = more({ room: true, clash: true }, it.o);
    const b = h('<button type="button" class="kn-tile" aria-pressed="false" aria-label="' + it.say + '" style="max-width:' + (netDraw(o, false).W / 16 * (o.s || 1)).toFixed(2) + 'rem"><span class="kn-tp"></span><span class="kn-cap">' + it.cap + '</span></button>');
    const tp = $('.kn-tp', b);
    b.ntDraw = () => { tp.innerHTML = netSvg(more(o, { t: ts[i], say: '' })); };
    b.ntFold = (to, now) => { const from = ts[i]; if (now) { tp.ntRun = (tp.ntRun || 0) + 1; ts[i] = to; b.ntDraw(); } else tween(tp, from, to, v => { ts[i] = v; b.ntDraw(); }); };
    b.onclick = () => {
      if (locked) return;
      if (multi) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      else btns.forEach(x => x.setAttribute('aria-pressed', x === b));
      btns.forEach(x => { x.classList.remove('bad', 'good'); x.ntFold(0, true); });
      ctx.touch(sel().length > 0);
    };
    b.ntDraw();
    wrap.append(b);
    return b;
  });
  const sel = () => btns.map((b, i) => b.getAttribute('aria-pressed') === 'true' ? i : -1).filter(i => i >= 0);
  host.append(wrap);
  return {
    wrap, sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    fold: (i, to, now) => btns[i].ntFold(to, now),
    lock: () => { locked = true; btns.forEach(b => { b.disabled = true; }); }
  };
}

/* ---------- questions ---------- */
const NT = 'nets', TV = 'top-front-and-side-views', IS = 'isometric-drawings';
const row = pics => '<div class="kv-row kv-mid">' + pics.join('') + '</div>';
const nrow = pics => '<div class="kn-row">' + pics.join('') + '</div>';
const tile = (net, cap, say, o) => ({ o: more({ net }, o), cap, say });
const net = (n, o) => netPic(more({ net: n }, o));
const iso = (hm, o) => isoPic(more({ h: hm, k: 30, say: 'An isometric drawing. ' + sayBuild(hm) }, o));
const topOf = (hm, o) => viewGrid(more({ cells: views(hm).top, cap: 'Top view', foot: 'front' }, o));
const mirror = hm => hm.map(r => r.slice().reverse());
// A typed whole number under a picture. q: { pic: HTML, label, post, ans, fb: v => feedback or '', hint, win }
const typed = q => (stage, ctl, ctx) => {
  stage.append(h(q.pic));
  const ans = makeAnswer(ctl, q.label, ctx, q.post);
  return {
    check() {
      const v = ans.value();
      if (v === q.ans) return true;
      ans.mark('bad');
      if (isNaN(v)) return NUM;
      return q.fb(v) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); },
    solve() { ans.set(String(q.ans)); }
  };
};
// Text choices under a picture. q: { pic, items, right, fb: [feedback for each wrong choice], win }
const pick = q => (stage, ctl, ctx) => {
  stage.append(h(q.pic));
  const ch = makeChoices(ctl, q.items, ctx);
  ch.wrap.classList.add('kv-three-c');
  return {
    check() { const s = ch.sel()[0]; if (s === q.right) return true; ch.mark(s, 'bad'); return q.fb[s]; },
    win: () => q.win,
    won() { ch.mark(q.right, 'good'); ch.lock(); },
    solve() { ch.set([q.right]); }
  };
};

// the nets: none of them is a net from the lesson, apart from the straight row
const N = {
  a13: gridNet([[1, 1], [0, 1], [2, 1], [3, 1], [0, 0], [2, 2]]),
  row6: gridNet([[2, 0], [1, 0], [3, 0], [0, 0], [4, 0], [5, 0]]),
  c231: gridNet([[2, 1], [1, 1], [3, 1], [1, 0], [0, 0], [2, 2]]),
  same: gridNet([[1, 1], [0, 1], [2, 1], [3, 1], [0, 0], [2, 0]]),
  a12: gridNet([[1, 1], [0, 1], [2, 1], [3, 1], [0, 0], [1, 2]]),
  triOK: triStrip(3, 4, 3, [[0, 'top'], [1, 'bottom']]),
  tri2: triStrip(3, 4, 2, [[0, 'top'], [1, 'bottom']]),
  tri1: triStrip(3, 4, 3, [[1, 'top']])
};
N.tri2.yaw = 200; N.tri1.yaw = 60;
// the buildings, each a height map with the back row first
const B2 = [[3, 2, 1], [1, 1, 2]];
const B3 = [[1, 3, 2], [1, 1, 3]];
const B4 = [[2, 1], [1, 2]];
const B6 = [[1, 2, 3], [1, 1, 1]], SEEN6 = [[1, 1, 3], [1, 1, 1]];
const B8 = [[2, 1, 1], [3, 0, 1], [1, 2, 1]];
const B9 = [[3, 2], [2, 1]];
const T1 = { u: 30, box: [6, 3] }, T5 = { u: 17, box: [9, 9.3] };
const P7 = { net: N.a12, u: 52, plain: true, fill: { 4: 'known' }, say: 'Six squares: a row of four, with one square above the first square of the row and one below the second. The square above the row is yellow' };

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Nets and views',
  sub: 'There are 9 questions, mixed from the three lessons: nets, top, front and side views, and isometric drawings. After two tries, the check shows the answer and moves on.'
},

/* 1: six squares are not always a net of a cube */ {
  from: NT,
  prompt: 'Each of these shapes is made of six squares. Which ones fold into a closed cube? Choose every one that does.',
  why: () => whyNet(nrow([net(N.row6, { u: 15, t: 1, clash: true }), net(N.same, { u: 15, t: 1, clash: true }), net(N.a13, { u: 15, t: 0.55 })]), 17, [
    'B and D folded, with the squares that land on another square in amber. In B the row wraps round and covers four faces. In D the two squares above the row both fold onto the same face.',
    'In A (shown part folded) and C, each of the six squares lands on a face of its own, so the cube closes.'
  ]),
  build(stage, ctl, ctx) {
    const ts = makeTiles(stage, [tile(N.a13, 'A', 'Shape A: a row of four squares, with one square above the first square of the row and one below the third', T1),
      tile(N.row6, 'B', 'Shape B: six squares in a straight row', T1),
      tile(N.c231, 'C', 'Shape C: a row of two, then a row of three that starts under the second square, then one square under the middle of the three', T1),
      tile(N.same, 'D', 'Shape D: a row of four squares, with a square above the first and a square above the third', T1)], ctx, true, 'kn-fourt');
    const good = [0, 2];
    return {
      check() {
        const s = ts.sel(), bad = s.filter(i => !good.includes(i)), left = good.filter(i => !s.includes(i)).length;
        if (!bad.length && !left) return true;
        if (bad.length) {
          bad.forEach(i => { ts.mark(i, 'bad'); ts.fold(i, 1); });
          if (bad.length === 2) return 'B and D have six squares each, but counting to six is not enough. Watch them fold: the squares in amber land on top of other squares, so some faces of the cube stay open.';
          if (bad[0] === 1) return 'Shape B has six squares, but counting to six is not enough. Watch it fold: the row wraps round, and the squares in amber land on top of other squares.';
          return 'Shape D has six squares, but counting to six is not enough. Watch it fold: the two squares above the row are on the same side of it. Where does each one land?';
        }
        return 'Every shape you chose folds into a cube, but there is one more. Pick one square as the base and picture the others folding up around it: does each one land on a face of its own?';
      },
      win: () => 'A and C. In each one the six squares land on six different faces. B and D have six squares too, but some of them land on top of each other.',
      won() { good.forEach(i => ts.mark(i, 'good')); ts.lock(); },
      solve() { ts.set(good); }
    };
  }
},

/* 2: the tallest stack in a column is at the back */ {
  from: TV,
  prompt: 'Shade the front view of this building: what you see when you look straight at it from the front.',
  why: () => whyBox(row([buildPic({ h: B2, k: 22, say: sayBuild(B2) }), viewGrid({ cols: [3, 2, 2], cap: 'Front view', u: 24 })]), 15, [
    'Left column: 1 cube in front and 3 behind, so 3 squares. Middle: 1 in front and 2 behind, so 2 squares. Right: 2 in front and 1 behind, so 2 squares.',
    'Each column of a view is as tall as the tallest stack in that line, whether that stack is at the front or the back.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="kv-row kv-mid">' + buildPic({ h: B2, k: 34, say: sayBuild(B2) }) + '</div>'));
    const g = makeView($('.kv-row', stage), { rows: 4, cols: 3, cap: 'Front view' }, ctx);
    const want = colCells([3, 2, 2], 4);
    return {
      check() {
        const c = g.cells(), cols = cellCols(c);
        if (sameGrid(c, want)) return true;
        g.mark('bad');
        if (!cols) return 'One of your columns has a gap under a shaded square. Every stack stands on the ground, so shade each column from the bottom up.';
        if (sameList(cols, [1, 1, 2])) return 'That is the front row of stacks alone. A taller stack behind shows above the cubes in front of it, so it is part of the front view too.';
        if (sameList(cols, [3, 2, 1])) return 'That is the back row of stacks alone. In one column the taller stack is the one at the front.';
        if (sameList(cols, [4, 3, 3])) return 'Those columns add the two stacks in each line. From the front, one stack stands behind the other, so they overlap.';
        if (sameList(cols, [2, 2, 2])) return 'That looks like the top view: 2 rows of 3 squares. From the front you see heights. How tall is the tallest stack in each column?';
        if (sameList(cols, [2, 2, 3])) return 'That is what you would see from behind the building. The question asks for the view from the front.';
        return 'Go column by column, and in each one find the tallest stack from front to back.';
      },
      win: () => 'The columns are 3, 2 and 2 squares tall: the tallest stack in each line, wherever it stands.',
      won() { g.mark('good'); g.lock(); },
      solve() { g.set(want); }
    };
  }
},

/* 3: cubes that an isometric drawing hides */ {
  from: IS,
  prompt: 'This isometric drawing shows a building made of cubes. How many cubes are in the building?',
  why: () => whyBox(layers(B3, { k: 20, count: true }), 21, [
    'Layer by layer: ' + mx('6 + 3 + 2 = 11') + ' cubes.',
    'The drawing shows only 9 of them. The stack of 3 in the back row has two cubes under its top cube that are hidden by the stacks in front of it and beside it.'
  ]),
  build: typed({
    pic: row([iso(B3, { k: 34 })]),
    label: 'Number of cubes =', ans: 11,
    fb: v => v === 9 ? 'You can see 9 cubes in the drawing, but more are hidden. A cube above the ground has to rest on another cube, even when that cube cannot be seen.'
      : v === 6 ? '6 is the number of stacks. Some of the stacks are more than 1 cube tall.'
      : v === 18 ? '18 is the number of faces you can see. One cube can show up to three faces, and some cubes show none.'
      : v === 10 ? 'One stack is taller than you have counted. Look at how high each top face sits above the cubes around it.' : '',
    hint: 'Some cubes are hidden under and behind others. Work out how tall each stack is from the height of its top face, then add the stacks.',
    win: '11 cubes: 6 in the bottom layer, 3 in the middle layer and 2 in the top layer. Two of them cannot be seen in the drawing.'
  })
},

/* 4: views do not always fix the building */ {
  from: TV,
  prompt: 'Here are the top, front and side views of a building made of cubes. Do the three views of a building always fix exactly one building?',
  why: () => whyBox(row([buildPic({ h: B4, k: 24, front: false, say: sayBuild(B4) }), buildPic({ h: [[2, 2], [1, 2]], k: 24, front: false, fill: 'other', say: sayBuild([[2, 2], [1, 2]]) })]), 11, [
    'These two buildings are different: the purple one has an extra cube on its back right stack. Their top, front and side views are the same.',
    'A view shows only the tallest stack in each line. A shorter stack in the same line can sometimes gain or lose a cube, and no view changes.'
  ]),
  build: pick({
    pic: threeViews(B4, { u: 30 }),
    items: ['Yes', 'No', 'Yes, as long as the top view has no gaps'],
    right: 1,
    fb: ['A view shows the tallest stack in each line. Look at these views: is there a stack that could be 1 cube tall or 2 cubes tall without changing any of them?', '',
      'This top view has no gaps. Look at the back right square: its column and its row are both 2 squares tall in the views. Does that stack have to be 2 cubes tall?'],
    win: 'No. A view shows only the tallest stack in each line, so a shorter stack in that line can change without changing any view. More than one building has these three views.'
  })
},

/* 5: the net of a triangular prism */ {
  from: NT,
  prompt: 'Which of these folds into a closed triangular prism?',
  why: () => whyNet(nrow([net(N.triOK, { u: 12 }), net(N.triOK, { u: 12, t: 0.55 }), net(N.triOK, { u: 12, t: 1 })]), 18, [
    'A triangular prism has 5 faces: 3 rectangles round its sides and a triangle at each end.',
    'In A the three rectangles fold round, and the two triangles close the two ends. B has only 2 rectangles and C has only 1 triangle, so each leaves a face open.'
  ]),
  build(stage, ctl, ctx) {
    const ts = makeTiles(stage, [tile(N.triOK, 'A', 'Net A: three rectangles side by side, with a triangle above the first and a triangle below the second', T5),
      tile(N.tri2, 'B', 'Net B: two rectangles side by side, with a triangle above the first and a triangle below the second', T5),
      tile(N.tri1, 'C', 'Net C: three rectangles side by side, with one triangle above the middle one', T5)], ctx, false, 'kn-three');
    const fb = ['', 'Count the rectangles in B, and count the sides of a triangle. Watch it fold: how many rectangles does a triangular prism need round its sides?',
      'Count the triangles in C. Watch it fold: a triangular prism has two ends. Is each one closed?'];
    return {
      check() { const s = ts.sel()[0]; if (s === 0) return true; ts.mark(s, 'bad'); ts.fold(s, 1); return fb[s]; },
      win: () => 'Net A: 3 rectangles for the sides and 2 triangles, one for each end. The triangles are on opposite ends of the rectangles.',
      won() { ts.mark(0, 'good'); ts.lock(); ts.fold(0, 1); },
      solve() { ts.set([0]); }
    };
  }
},

/* 6: a stack that is partly hidden */ {
  from: IS,
  prompt: 'Which top view, with the height of each stack written in, matches this isometric drawing?',
  sub: 'The arrow marks the front of the building. The front goes at the bottom of each top view.',
  why: () => whyBox(row([iso(B6, { k: 24 }), topOf(B6, { labs: B6, u: 28 })]), 17, [
    'The back row has stacks of 1, 2 and 3 cubes, from left to right. The front row has three stacks of 1 cube.',
    'Only the top cube of the stack of 2 can be seen. Its bottom cube is hidden by the cube in front of it and the stack of 3 beside it.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(iso(B6, { k: 28 })));
    const maps = [mirror(B6), SEEN6, B6];
    const ts = makePicTiles(stage, maps.map((hm, i) => ({ pic: viewGrid({ cells: views(hm).top, labs: hm, foot: 'front', u: 26 }), cap: 'ABC'[i], say: 'Top view ' + 'ABC'[i] + '. Heights, ' + hm.map((r, k) => (k === 0 ? 'back row: ' : 'front row: ') + r.join(', ')).join('; ') })), ctx, 'kv-three');
    const fb = ['Top view A is a mirror image of the building. Stand where the arrow is and face the building. Is the tallest stack on your left or on your right?',
      'Top view B has every stack in the right place. Check the middle stack of the back row: B gives the number of its cubes that you can see. Is there a cube under it?', ''];
    return {
      check() { const s = ts.sel()[0]; if (s === 2) return true; ts.mark(s, 'bad'); return fb[s]; },
      win: () => 'Top view C. The middle stack of the back row is 2 cubes tall: you can see its top cube, and the bottom one is hidden.',
      won() { ts.mark(2, 'good'); ts.lock(); },
      solve() { ts.set([2]); }
    };
  }
},

/* 7: opposite faces on a net */ {
  from: NT,
  prompt: 'These six squares fold into a cube. Tap the square that will be opposite the yellow face.',
  why: () => whyNet(nrow([net(N.a12, { u: 24, plain: true, fill: { 4: 'known', 5: 'find' } }), net(N.a12, { u: 24, plain: true, fill: { 4: 'known', 5: 'find' }, t: 0.5 })]), 15, [
    'The row of four squares wraps round the cube like a belt. That leaves two open ends.',
    'The yellow square folds over one end and the square below the row folds over the other, so those two are opposite. Every square of the belt touches the yellow one.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeNet(stage, more(P7, { tap: 'face', can: [0, 1, 2, 3, 5], btn: true }), ctx);
    return {
      check() {
        const k = +pic.sel();
        if (k === 5) return true;
        pic.mark('bad');
        if (k === 3) return 'Far apart on the flat shape is not the same as opposite on the cube. The row of four wraps round like a belt. Which faces of the cube does the belt leave open?';
        if (k === 1) return 'That square is joined to the yellow one, so on the cube the two share an edge. Opposite faces do not touch.';
        return 'That square is in the row of four, which wraps round the cube like a belt. The yellow square folds over one open end, where it touches every square of the belt.';
      },
      win: () => 'The square below the row. The row of four wraps round like a belt, and the two other squares close its two ends, opposite each other.',
      won() { pic.mark('good'); pic.lock(); pic.allowFold(); },
      solve() { pic.set(5); }
    };
  }
},

/* 8: a top view with heights shows every cube */ {
  from: TV,
  prompt: 'This top view has the height of each stack written on it. How many cubes are in the building?',
  why: () => whyBox(row([topOf(B8, { labs: B8, u: 28 }), buildPic({ h: B8, k: 19, say: sayBuild(B8) })]), 17, [
    'Each number is the number of cubes in that stack, so add the numbers: ' + mx('2 + 1 + 1 + 3 + 1 + 1 + 2 + 1 = 12') + '.',
    'Nothing is hidden: every stack has its own square, and its height is written on it.'
  ]),
  build: typed({
    pic: topOf(B8, { labs: B8, u: 44 }),
    label: 'Number of cubes =', ans: 12,
    fb: v => v === 8 ? '8 is the number of stacks. Some of the stacks have more than one cube: the number in a square says how many.'
      : v === 6 ? '6 is ' + mx('3 + 2 + 1') + ', the tallest stack in each column. That is the number of squares in the front view. The shorter stacks are made of cubes too.'
      : v === 3 ? '3 is the tallest stack. The question asks for all the cubes in the building.'
      : v === 9 ? '9 is the number of squares in the grid. One square is empty, and the number in each of the others says how many cubes stand there.' : '',
    hint: 'Each number is the number of cubes in that stack. Add all eight numbers.',
    win: mx('2 + 1 + 1 + 3 + 1 + 1 + 2 + 1 = 12') + ' cubes. With the heights written in, the top view shows every cube.'
  })
},

/* 9: which drawing cannot hide a cube */ {
  from: IS,
  prompt: 'Here are three drawings of one building. Which kind of drawing cannot hide a cube?',
  why: () => whyBox(row([iso(B9, { k: 22 }), topOf(B9, { labs: B9, u: 28 })]), 14, [
    'Every stack has its own square in the top view, and the number in it counts all of that stack’s cubes: ' + mx('3 + 2 + 2 + 1 = 8') + '.',
    'The isometric drawing shows 6 of the 8 cubes, and the side view shows only 5 squares.'
  ]),
  build: pick({
    pic: '<div class="kv-row">' + iso(B9, { k: 26, cap: 'Isometric drawing' }) + viewGrid({ cols: views(B9).side, cap: 'Side view', u: 30 }) + topOf(B9, { labs: B9, u: 32 }) + '</div>',
    items: ['An isometric drawing', 'A side view', 'A top view with the heights written in'],
    right: 2,
    fb: ['Count the cubes you can see in the isometric drawing. The stack at the back left is 3 cubes tall, and only its top cube shows. So this drawing hides cubes.',
      'The side view has 5 squares, and each square can have more than one cube in line with it. Compare that with the number of cubes in the building.', ''],
    win: 'A top view with the heights written in. Every stack has its own square, and the number in it counts all of that stack’s cubes.'
  })
}
];

const SECTIONS = [[0, 'Level Check']];
