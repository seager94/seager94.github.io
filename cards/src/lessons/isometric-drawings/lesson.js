// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['isometric drawing', 'view', 'face'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="iso-box">' +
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
const whyBox = (pic, width, lines) => '<div class="iso-wy"><div class="iso-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="iso-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
    s += '<rect class="iso-c' + (on ? ' ' + fill : '') + '" x="' + (2 + c * u) + '" y="' + (2 + r * u) + '" width="' + u + '" height="' + u + '"/>';
    if (o.labs && o.labs[r][c]) s += '<text class="iso-n" x="' + (2 + c * u + u / 2) + '" y="' + (2 + r * u + u / 2 + 6) + '" text-anchor="middle">' + o.labs[r][c] + '</text>';
  }));
  if (o.foot) s += '<text class="iso-vl" x="' + W / 2 + '" y="' + (H - 3) + '" text-anchor="middle">' + o.foot + '</text>';
  const say = o.say || ((o.cap || 'A view') + ': ' + (o.cols ? 'columns ' + o.cols.join(', ') + ' squares tall, from the left' : cells.map((row, r) => 'row ' + (r + 1) + ' ' + row.map((on, c) => o.labs ? o.labs[r][c] : on ? 'shaded' : 'blank').join(', ')).join('; ')));
  return '<figure class="iso-fig" style="width:' + (W / 16 * (o.s || 1)).toFixed(2) + 'rem">' + (o.cap ? '<figcaption>' + o.cap + '</figcaption>' : '') +
    '<svg class="iso-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + say + '">' + s + '</svg></figure>';
}
// the three views of a building side by side, as HTML (side: the view from the right)
const threeViews = (hm, o) => { const v = views(hm), rows = Math.max(...v.front); return '<div class="iso-views">' + viewGrid(more({ cells: v.top, cap: 'Top view', foot: 'front' }, o)) + viewGrid(more({ cols: v.front, rows, cap: 'Front view' }, o)) + viewGrid(more({ cols: v.side, rows, cap: 'Side view' }, o)) + '</div>'; };

// A grid the student shades, to draw a view. o: { rows, cols, cap: the caption, foot: a word under the grid }.
// Every square is a button at least 40 px wide; tapping it shades it blue or clears it. cells() gives rows of true
// or false (the top row first), set(cells) shades, mark('bad' or 'good') colours the grid, lock() ends tapping.
function makeView(host, o, ctx) {
  const wrap = h('<figure class="iso-fig iso-shade">' + (o.cap ? '<figcaption>' + o.cap + '</figcaption>' : '') + '<div class="iso-grid" role="group" aria-label="' + (o.cap || 'Your drawing') + '" style="grid-template-columns:repeat(' + o.cols + ',auto)"></div>' + (o.foot ? '<span class="iso-foot">' + o.foot + '</span>' : '') + '</figure>');
  const grid = $('.iso-grid', wrap), btns = [];
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) {
    const b = h('<button type="button" class="iso-cell" aria-pressed="false" aria-label="Row ' + (r + 1) + ', column ' + (c + 1) + '"></button>');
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
// turn(heights, corner): the height map turned so that the corner of the building nearest the viewer becomes its
// front right corner. corner: 'FR' (front right, no turn), 'FL' (front left), 'BL' (back left) or 'BR' (back right).
function turn(hm, corner) {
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
  const corner = o.corner || 'FR', m = turn(o.h, corner), R = m.length, C = m[0].length, k = o.k;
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
        if ((i + j) % 2 === 0) s += '<circle class="iso-dot" cx="' + n1(i * sx + g.ox) + '" cy="' + n1(j * sy + g.oy) + '" r="1.3"/>';
  }
  if (o.base) for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) s += quad('iso-base', [pt(x, y, 0), pt(x + 1, y, 0), pt(x + 1, y + 1, 0), pt(x, y + 1, 0)]);
  // cubes from the back to the front, from the left to the right and from the ground up, so nearer cubes cover
  for (let y = R - 1; y >= 0; y--) for (let x = 0; x < C; x++) for (let z = 0, n = ht(x, y); z < n; z++) {
    if (ht(x, y - 1) <= z) s += quad('iso-f iso-l ' + fill, [pt(x, y, z), pt(x + 1, y, z), pt(x + 1, y, z + 1), pt(x, y, z + 1)]);
    if (ht(x + 1, y) <= z) s += quad('iso-f iso-r ' + fill, [pt(x + 1, y, z), pt(x + 1, y + 1, z), pt(x + 1, y + 1, z + 1), pt(x + 1, y, z + 1)]);
    if (z === n - 1) s += quad('iso-f iso-t ' + fill, [pt(x, y, z + 1), pt(x + 1, y, z + 1), pt(x + 1, y + 1, z + 1), pt(x, y + 1, z + 1)]);
  }
  if (o.box) {
    const H = o.box;
    s += quad('iso-boxl', [pt(0, 0, H), pt(C, 0, H), pt(C, R, H), pt(0, R, H)]) + quad('iso-boxl', [pt(0, 0, 0), pt(C, 0, 0), pt(C, 0, H), pt(0, 0, H)]) +
      quad('iso-boxl', [pt(C, 0, 0), pt(C, R, 0), pt(C, R, H), pt(C, 0, H)]);
  }
  if (g.tail) {
    const a = [g.tail[0] + g.ox, g.tail[1] + g.oy], b = [g.tip[0] + g.ox, g.tip[1] + g.oy];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const barb = sgn => n1(b[0] - 8 * ux + sgn * 5 * uy) + ' ' + n1(b[1] - 8 * uy - sgn * 5 * ux);
    s += '<path class="iso-arrow" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'L' + n1(b[0]) + ' ' + n1(b[1]) + 'M' + barb(1) + 'L' + n1(b[0]) + ' ' + n1(b[1]) + 'L' + barb(-1) + '"/>' +
      '<text class="iso-lab" x="' + n1(a[0]) + '" y="' + n1(a[1] + 16) + '" text-anchor="middle">front</text>';
  }
  return '<svg class="iso-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="img" aria-label="' + (o.say || 'An isometric drawing of a building made of cubes') + '">' + s + '</svg>';
}
const isoRem = o => (isoGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem';
const isoPic = o => o.cap ? '<figure class="iso-fig" style="width:' + isoRem(o) + '"><figcaption>' + o.cap + '</figcaption>' + isoSvg(o) + '</figure>'
  : '<div class="iso-pic" style="width:min(100%,' + isoRem(o) + ')">' + isoSvg(o) + '</div>';
// The layers of a building pulled apart, as HTML: one isometric drawing for each layer, the bottom layer first, each
// on the squares of the base. o: { k, count: true writes the number of cubes in each caption }.
const layerMaps = hm => Array.from({ length: Math.max(...hm.map(r => Math.max(...r))) }, (_, z) => hm.map(r => r.map(v => v > z ? 1 : 0)));
function layers(hm, o) {
  const ls = layerMaps(hm), name = i => i === 0 ? 'Bottom layer' : i === ls.length - 1 ? 'Top layer' : ls.length === 3 ? 'Middle layer' : 'Layer ' + (i + 1);
  return '<div class="iso-layers">' + ls.map((l, i) => isoPic({ h: l, k: o.k, base: true, front: false, cap: name(i) + (o.count ? ': ' + total(l) : ''), say: name(i) + ' of the building, pulled out' + (o.count ? ': ' + plural(total(l), 'cube') : '') })).join('') + '</div>';
}

// A building the student makes. o: { rows, cols: the base (up to 3 deep and 4 wide), max: the tallest stack allowed
// (4), h0: the height map to start from (default: empty), k: pixels to a cube edge in the drawing }.
// The base is a grid of buttons at least 44 px wide, with the height of each stack written in its square and the
// word "front" under it. Tapping a square adds a cube to its stack. To take a cube off, press "Take cubes off" and
// then tap, or hold a square down, or use the minus key on a square. Beside the base is the isometric drawing of the
// building (isoPic, from the front right corner, on the squares of the base), which forms as the student builds.
// heights() is the height map now, set(map) replaces it, lock() ends building. ctx.touch(true) is called after
// every change.
function makeBuild(host, o, ctx) {
  const max = o.max || 4;
  let hm = o.h0 ? o.h0.map(r => r.slice()) : Array.from({ length: o.rows }, () => Array(o.cols).fill(0)), off = false, locked = false, held = false;
  const wrap = h('<div class="iso-build"><div class="iso-plan"><div class="iso-grid iso-bgrid" role="group" aria-label="The base of your building, seen from above" style="grid-template-columns:repeat(' + o.cols + ',auto)"></div><span class="iso-foot">front</span></div><div class="iso-pic"></div>' +
    '<div class="iso-modes" role="group" aria-label="What a tap does"><button type="button" class="iso-btn" aria-pressed="true">Add cubes</button><button type="button" class="iso-btn" aria-pressed="false">Take cubes off</button></div></div>');
  const grid = $('.iso-bgrid', wrap), pic = $('.iso-pic', wrap), modes = [...wrap.querySelectorAll('.iso-btn')], btns = [];
  const po = () => ({ h: hm, k: o.k || 26, zh: max, base: true, say: 'Your isometric drawing. ' + sayBuild(hm) });
  function draw() {
    btns.forEach((b, i) => { const v = hm[Math.floor(i / o.cols)][i % o.cols]; b.textContent = v || ''; b.classList.toggle('on', v > 0); b.setAttribute('aria-label', 'Row ' + (Math.floor(i / o.cols) + 1) + ', column ' + (i % o.cols + 1) + ': ' + plural(v, 'cube')); b.disabled = locked; });
    modes.forEach((m, i) => { m.setAttribute('aria-pressed', (i === 1) === off); m.disabled = locked; });
    pic.setAttribute('style', 'width:min(100%,' + isoRem(po()) + ')'); pic.innerHTML = isoSvg(po());
  }
  function change(r, c, d) {
    if (locked) return;
    const v = Math.max(0, Math.min(max, hm[r][c] + d));
    if (v === hm[r][c]) return;
    hm[r][c] = v; draw();
    if (ctx) ctx.touch(true);
  }
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) {
    const b = h('<button type="button" class="iso-cell iso-stack"></button>');
    let timer = 0;
    const stop = () => { clearTimeout(timer); };
    b.addEventListener('pointerdown', () => { held = false; stop(); timer = setTimeout(() => { held = true; change(r, c, -1); }, 550); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop));
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.onclick = () => { if (held) { held = false; return; } change(r, c, off ? -1 : 1); };
    b.addEventListener('keydown', e => { if (e.key === '-' || e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); change(r, c, -1); } });
    btns.push(b); grid.append(b);
  }
  modes.forEach((m, i) => { m.onclick = () => { off = i === 1; draw(); }; });
  draw();
  host.append(wrap);
  return {
    heights: () => hm.map(r => r.slice()),
    set(map) { hm = map.map(r => r.slice()); draw(); },
    lock() { locked = true; draw(); }
  };
}

// Pairs of drawings, each with two buttons. pairs: [{ pics: HTML for the two drawings, name: 'Pair A', same: true or
// false }]. picks() is the choice for each pair (true: the same solid; null: none yet), wrong() the pairs that are
// not right, bad(i) marks a pair, lock() ends the card and solve() fills in the right choices.
function makePairs(host, pairs, ctx) {
  const pick = pairs.map(() => null);
  let locked = false;
  const wrap = h('<div class="iso-pairs"></div>');
  const rows = pairs.map((p, i) => {
    const row = h('<div class="iso-pr"><b class="iso-pn">' + p.name + '</b><div class="iso-pp">' + p.pics + '</div><div class="iso-po" role="group" aria-label="' + p.name + '">' +
      '<button type="button" class="iso-opt" aria-pressed="false">Same solid</button><button type="button" class="iso-opt" aria-pressed="false">Different solids</button></div></div>');
    const btns = [...row.querySelectorAll('.iso-opt')];
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k === 0; paint(i); ctx.touch(pick.every(v => v !== null)); }; });
    wrap.append(row);
    return { row, btns };
  });
  function paint(i) {
    rows[i].btns[0].setAttribute('aria-pressed', pick[i] === true);
    rows[i].btns[1].setAttribute('aria-pressed', pick[i] === false);
    rows[i].row.classList.remove('bad', 'good');
  }
  host.append(wrap);
  return {
    picks: () => pick.slice(),
    wrong: () => pairs.map((p, i) => pick[i] !== p.same ? i : -1).filter(i => i >= 0),
    bad: i => rows[i].row.classList.add('bad'),
    lock() { locked = true; rows.forEach((r, i) => { paint(i); r.row.classList.add('good'); r.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { pairs.forEach((p, i) => { pick[i] = p.same; paint(i); }); }
  };
}

// Choices that are pictures. items: [{ pic: HTML, cap: the letter under it, say: the description }]. sel(), set([...]),
// mark(i, 'bad' or 'good') and lock() are as for makeChoices.
function makeTiles(host, items, ctx, cls) {
  const wrap = h('<div class="iso-tiles ' + (cls || '') + '" role="group"></div>');
  const btns = items.map(it => {
    const b = h('<button type="button" class="iso-tile" aria-pressed="false" aria-label="' + it.say + '"><span class="iso-tp" aria-hidden="true">' + it.pic + '</span><span class="iso-cap">' + it.cap + '</span></button>');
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

/* ---------- cards ---------- */
// A card whose choices are pictures, one of them right. q: { top: HTML drawn above the tiles, tiles, cls, right, fb: [feedback for each wrong tile], win }
const pickTile = q => (stage, ctl, ctx) => {
  if (q.top) stage.append(h(q.top));
  const ts = makeTiles(stage, q.tiles, ctx, q.cls);
  return {
    check() { const s = ts.sel()[0]; if (s === q.right) return true; ts.mark(s, 'bad'); return q.fb[s]; },
    win: () => q.win,
    won() { ts.mark(q.right, 'good'); ts.lock(); },
    solve() { ts.set([q.right]); }
  };
};
const row = pics => '<div class="iso-row">' + pics.join('') + '</div>';
const colName = (i, n) => n === 2 ? ['left-hand', 'right-hand'][i] : n === 3 ? ['left-hand', 'middle', 'right-hand'][i] : ['first', 'second', 'third', 'fourth'][i];
// What is wrong with a building's views, compared with the views asked for: feedback, or '' if all three match.
function viewsOff(hm, want) {
  const v = views(hm), R = hm.length;
  if (!sameGrid(v.top, want.top)) {
    const missing = want.top.some((r, i) => r.some((on, j) => on && !v.top[i][j]));
    return 'Start with the top view: it shows where the stacks stand. ' + (missing ? 'Your building has no cubes on a square that the top view shades.' : 'Your building has cubes on a square that the top view leaves blank.');
  }
  let c = v.front.findIndex((x, i) => x !== want.front[i]);
  if (c >= 0) return 'Your top view matches. Now compare the front view: the ' + colName(c, v.front.length) + ' column of your building looks ' + plural(v.front[c], 'cube') + ' tall from the front. The tallest stack in a column sets its height.';
  c = v.side.findIndex((x, i) => x !== want.side[i]);
  if (c >= 0) { const r = R - 1 - c; return 'Your top and front views match. Now look from the right: the ' + (r === R - 1 ? 'front' : r === 0 ? 'back' : 'middle') + ' row of your building looks ' + plural(v.side[c], 'cube') + ' tall. Compare that with the side view.'; }
  return '';
}


// the buildings, each a height map with the back row first
const A1 = [[3, 2, 1], [2, 1, 1]];
const A2 = [[3, 3, 1], [2, 1, 1], [1, 1, 0]];
const A3 = [[3, 1, 2], [1, 1, 0]], SEEN3 = [[2, 1, 2], [1, 1, 0]], MIRROR3 = [[2, 1, 3], [0, 1, 1]];
const A5 = [[2, 1, 0], [3, 0, 0], [1, 1, 1]];
const A6 = [[0, 1, 2], [3, 1, 0], [1, 1, 0]];
const A7 = [[2, 3, 0], [2, 1, 1]], SEEN7 = [[1, 3, 0], [2, 1, 1]];
const G8 = [[3, 2, 0], [0, 0, 2]];
const H10 = [[2, 0, 0], [2, 1, 1]];
const H11 = [[2, 3, 0], [1, 2, 2]];
const H12 = [[2, 2], [2, 1]];
const P13 = { a: [[2, 0], [1, 1]], x: [[3, 0], [1, 1]], y: [[1, 0], [3, 1]], u: [[2, 1], [1, 1]], v: [[2, 1], [1, 0]] };
const A14 = [[3, 2, 2], [2, 1, 1]];
const iso = (hm, o) => isoPic(more({ h: hm, k: 30, say: 'An isometric drawing. ' + sayBuild(hm) }, o));
const topOf = (hm, o) => viewGrid(more({ cells: views(hm).top, cap: 'Top view', foot: 'front' }, o));
const mirror = hm => hm.map(r => r.slice().reverse());

const cards = [

/* 1 */ {
  prompt: 'This is an isometric drawing of a building made of cubes. How many cubes are in the building?',
  sub: 'Instructions for building-block models are drawn this way, because one drawing shows the top and two sides of the model.',
  why: () => whyBox(layers(A1, { k: 22, count: true }), 21, [
    'Pull the building apart into layers: ' + mx('6 + 3 + 1 = 10') + ' cubes.',
    'The drawing shows only 7 of them. The other 3 are in the back row, under and behind the cubes you can see: a cube above the ground always rests on another cube.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="iso-row iso-mid">' + iso(A1, { k: 32 }) + '<div class="iso-apart" hidden>' + layers(A1, { k: 20 }) + '</div></div>'));
    const apart = $('.iso-apart', stage);
    const ans = makeAnswer(ctl, 'Number of cubes =', ctx);
    const pulled = ' The building is now pulled apart into its layers. Count the cubes in each layer.';
    return {
      check() {
        const v = ans.value();
        if (v === 10) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        apart.hidden = false;
        if (v === 7) return 'You can see 7 cubes in the drawing, but more are hidden. A cube above the ground has to rest on another cube, even when that cube cannot be seen.' + pulled;
        if (v === 6) return '6 is the number of stacks: each stack shows one top face. Some of the stacks are more than 1 cube tall.' + pulled;
        if (v === 17) return '17 is the number of faces you can see. One cube can show up to three faces, and some cubes show none.' + pulled;
        if (v === 3) return '3 is the height of the tallest stack. The question asks for every cube in the building.' + pulled;
        return 'Some cubes cannot be seen in the drawing: they are under or behind other cubes.' + pulled;
      },
      win: () => '10 cubes: 6 in the bottom layer, 3 in the middle layer and 1 on top. Three of them cannot be seen in the drawing.',
      won() { ans.mark('good'); ans.lock(); apart.hidden = false; },
      solve() { ans.set('10'); }
    };
  }
},

/* 2 */ {
  prompt: 'Here is another building. How many cubes are in its bottom layer, the layer that sits on the ground?',
  why: () => whyBox(row([iso(A2, { k: 20 }), isoPic({ h: layerMaps(A2)[0], k: 20, base: true, front: false, cap: 'Bottom layer: 8' })]), 20, [
    'Every stack stands on the ground, so each stack has exactly one cube in the bottom layer.',
    'There are 8 stacks: 3 in the back row, 3 in the middle row and 2 in the front row. The square at the front right is empty.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="iso-row iso-mid">' + iso(A2, { k: 32 }) + '</div>'));
    const ans = makeAnswer(ctl, 'Cubes in the bottom layer =', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 8) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        if (v === 9) return '9 would be a full square of 3 rows of 3. Look at the corner of the building nearest to you. Is there a cube on every square of the ground?';
        if (v === 5) return '5 is the number of bottom cubes you can see. Every stack stands on the ground, so a tall stack has a bottom cube too, even when other cubes hide it.';
        if (v > 9) return 'That counts cubes in more than one layer. This question asks only for the cubes that touch the ground.';
        if (v === 3) return '3 is the number of layers. Count the cubes in the lowest layer.';
        return 'Every stack has exactly one cube on the ground, whether you can see that cube or not. Each stack shows its top face, so count the stacks.';
      },
      win: () => '8 cubes. Each of the 8 stacks has one cube on the ground, and the square at the front right is empty.',
      won() { ans.mark('good'); ans.lock(); $('.iso-row', stage).append(h(isoPic({ h: layerMaps(A2)[0], k: 24, base: true, front: false, cap: 'Bottom layer', say: 'The bottom layer, pulled out' }))); },
      solve() { ans.set('8'); },
      recap: () => 'The bottom layer has 8 cubes: one for each stack.'
    };
  },
  then: {
    prompt: 'How many cubes are in the building altogether?',
    why: () => whyBox(layers(A2, { k: 19, count: true }), 22, [
      'Layer by layer: ' + mx('8 + 3 + 2 = 13') + ' cubes.',
      'Only 9 of them show in the drawing. The other 4 are hidden under and behind taller stacks.'
    ]),
    build(stage, ctl, ctx) {
      const ans = makeAnswer(ctl, 'Number of cubes =', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 13) return true;
          ans.mark('bad');
          if (isNaN(v)) return NUM;
          if (v === 9) return '9 is the number of cubes you can see. The tall stacks at the back have cubes underneath that are hidden. Start from the 8 in the bottom layer, then count the cubes in each layer above it.';
          if (v === 8) return '8 is the bottom layer alone. Some stacks are 2 or 3 cubes tall. How many cubes are in the second layer, and in the third?';
          if (v === 11) return 'That counts the bottom layer and one more layer. The building is 3 layers tall. How many stacks reach the top layer?';
          if (v === 10) return 'That counts the bottom layer and the top layer. A stack that reaches the top layer also has a cube in the layer between.';
          if (v === 21) return '21 is the number of faces you can see. Count cubes, one layer at a time.';
          return 'Go up one layer at a time. A stack has a cube in the second layer if it is at least 2 cubes tall, and in the third if it is 3 tall. Add the layers.';
        },
        win: () => mx('8 + 3 + 2 = 13') + ' cubes: 8 in the bottom layer, 3 in the middle layer and 2 in the top layer.',
        won() { ans.mark('good'); ans.lock(); },
        solve() { ans.set('13'); }
      };
    }
  }
},

/* 3 */ {
  prompt: 'Which top view, with the height of each stack written in, matches this isometric drawing?',
  sub: 'The arrow points at the front face of the building. The front goes at the bottom of each top view.',
  why: () => whyBox(row([iso(A3, { k: 24 }), topOf(A3, { labs: A3, u: 28 })]), 17, [
    'The back row has stacks of 3, 1 and 2 cubes. The front row has two stacks of 1 cube, on the left and in the middle.',
    'Only 2 cubes of the stack of 3 can be seen. Its bottom cube is hidden by the cube in front of it and the cube beside it.'
  ]),
  build: pickTile({
    top: iso(A3, { k: 28 }),
    cls: 'iso-three',
    tiles: [SEEN3, A3, MIRROR3].map((hm, i) => ({ pic: viewGrid({ cells: views(hm).top, labs: hm, foot: 'front', u: 26 }), cap: 'ABC'[i], say: 'Top view ' + 'ABC'[i] + '. Heights, ' + hm.map((r, k) => (k === 0 ? 'back row: ' : 'front row: ') + r.join(', ')).join('; ') })),
    right: 1,
    fb: ['Top view A has every stack in the right place. Check the tall stack at the back left: A gives the number of its cubes that you can see. Is there a cube under them, behind the front stack?', '',
      'Top view C is a mirror image of the building. Stand where the arrow is and face the building. Is the tallest stack on your left or on your right?'],
    win: 'Top view B. The stack at the back left is 3 cubes tall: you can see 2 of its cubes, and the bottom one is hidden.'
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'An <b>isometric drawing</b> shows three faces of a solid at once: the top and two sides.',
  sub: 'Every cube above the bottom layer sits on another cube, even when you cannot see that cube. So count a building layer by layer, or stack by stack.',
  show(stage) { stage.append(h('<div class="iso-row iso-mid">' + iso(A1, { k: 30 }) + layers(A1, { k: 22, count: true }) + '</div>')); }
},

/* 5 */ {
  prompt: 'The arrow marks the front of this building. Which drawing is its top view?',
  sub: 'In each drawing the front of the building is at the bottom.',
  why: () => whyBox(row([iso(A5, { k: 20 }), topOf(A5, { labs: A5, u: 26 })]), 17, [
    'Seen from the arrow, the front row has 3 stacks, the middle row has 1 stack, on the left, and the back row has 2 stacks, on the left and in the middle.',
    'A is the top view with the right-hand side of the building at the bottom. B is a mirror image. The heights are written in here to show which stack is which.'
  ]),
  build: pickTile({
    top: iso(A5, { k: 25 }),
    cls: 'iso-three',
    tiles: [turn(A5, 'BR'), mirror(A5), A5].map((hm, i) => ({ pic: viewGrid({ cells: views(hm).top, foot: 'front', u: 23 }), cap: 'ABC'[i], say: 'Drawing ' + 'ABC'[i] + ': ' + views(hm).top.map((r, k) => 'row ' + (k + 1) + ' ' + r.map(on => on ? 'shaded' : 'blank').join(', ')).join('; ') })),
    right: 2,
    fb: ['Drawing A is the top view turned a quarter turn: it has the right-hand side of the building at the bottom. The arrow marks the front. Which row of stacks is nearest the arrow?',
      'Drawing B is a mirror image. Stand where the arrow is and face the building. Is the tallest stack on your left or on your right?', ''],
    win: 'Drawing C. From the arrow, the front row has 3 stacks, the middle row has 1 on the left, and the back row has 2. A top view shows where the stacks stand and not how tall they are.'
  })
},

/* 6 */ {
  prompt: 'Shade the front view of this building: what you see when you stand at the arrow and look straight at it.',
  why: () => whyBox(row([iso(A6, { k: 20 }), viewGrid({ cols: [3, 1, 2], cap: 'Front view', u: 24 })]), 16, [
    'From the arrow, the left-hand column of stacks has heights 1 and 3, the middle column has three stacks of 1, and the right-hand column has one stack of 2, at the back.',
    'Each column of the front view is as tall as its tallest stack: 3, 1 and 2. The stacks are in different rows, and a flat view does not show that.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="iso-row iso-mid">' + iso(A6, { k: 30 }) + '</div>'));
    const g = makeView($('.iso-row', stage), { rows: 4, cols: 3, cap: 'Front view' }, ctx);
    const want = colCells([3, 1, 2], 4), top = views(A6).top;
    return {
      check() {
        const c = g.cells(), cols = cellCols(c);
        if (sameGrid(c, want)) return true;
        g.mark('bad');
        if (sameGrid(c.slice(1), top) && !c[0].some(Boolean) || sameGrid(c.slice(0, 3), top) && !c[3].some(Boolean)) return 'That is the top view: it shows where the stacks stand. From the front you see heights. How tall is the tallest stack in each column?';
        if (!cols) return 'One of your columns has a gap under a shaded square. Every stack stands on the ground, so shade each column from the bottom up.';
        if (sameList(cols, [1, 3, 2])) return 'That is the view from the right-hand side. The arrow marks the front. Stand there: is the tallest stack on your left, in the middle or on your right?';
        if (sameList(cols, [2, 3, 1])) return 'That is the view from the left-hand side. The arrow marks the front. Stand there: is the tallest stack on your left, in the middle or on your right?';
        if (sameList(cols, [2, 1, 3])) return 'That is the front view back to front, as if seen from behind the building. Stand at the arrow: which stack is on your left?';
        if (sameList(cols, [1, 1, 0])) return 'That is the front row of stacks alone. Taller stacks further back show above and beside the front ones.';
        if (sameList(cols, [4, 3, 2])) return 'Those columns add the stacks in each line. From the front, one stack stands behind another, so a column is only as tall as its tallest stack.';
        const off = cols.filter((v, i) => v !== [3, 1, 2][i]).length;
        return 'Stand at the arrow and go column by column, from left to right. In each column, find the tallest stack from front to back. ' + (off === 1 ? 'One of your columns is' : off + ' of your columns are') + ' not the right height.';
      },
      win: () => 'The columns are 3, 1 and 2 squares tall: the tallest stack in each line from front to back.',
      won() { g.mark('good'); g.lock(); },
      solve() { g.set(want); }
    };
  }
},

/* 7 */ {
  prompt: 'Build the solid in this isometric drawing. Tap a square of the base to stack a cube on it.',
  sub: 'Your own drawing forms as you build.',
  why: () => whyBox(row([iso(A7, { k: 22 }), topOf(A7, { labs: A7, u: 28 })]), 16, [
    'The back row has stacks of 2 and 3 cubes, and the front row has stacks of 2, 1 and 1.',
    'The stack at the back left is 2 cubes tall, though you can see only its top cube: the stack of 2 in front and the stack of 3 beside it hide the bottom one.'
  ]),
  build(stage, ctl, ctx) {
    const b = makeBuild(stage, { rows: 2, cols: 3, max: 4, k: 24 }, ctx);
    $('.iso-build', stage).prepend(h(iso(A7, { k: 24, zh: 4, cap: 'Build this solid' })));
    const topWant = views(A7).top;
    return {
      check() {
        const hm = b.heights();
        if (sameGrid(hm, A7)) return true;
        if (sameGrid(hm, mirror(A7))) return 'Your solid is a mirror image of the one in the drawing. Both arrows mark the front. Standing there, is the empty square of the base on your left or on your right?';
        if (sameGrid(hm, A7.slice().reverse())) return 'Your solid has its front and back rows swapped. The row of the base next to the word “front” is the row nearest the arrow.';
        if (sameGrid(hm, SEEN7)) return 'Nearly. The stack at the back left is not tall enough. In the drawing you can see only its top cube, but look at how high that top face sits.';
        const top = views(hm).top;
        if (!sameGrid(top, topWant)) {
          const missing = topWant.some((r, i) => r.some((on, j) => on && !top[i][j]));
          return 'Start with where the stacks stand. ' + (missing ? 'Your building has no cubes on a square where the solid has a stack.' : 'Your building has cubes on a square that the solid leaves empty.') + ' Count the stacks in each row of the drawing.';
        }
        const off = hm.reduce((s, r, i) => s + r.filter((v, j) => v !== A7[i][j]).length, 0);
        return 'Your stacks stand on the right squares. ' + (off === 1 ? 'One of them is' : off + ' of them are') + ' not the right height. Compare your drawing with the solid, one stack at a time.';
      },
      win: () => 'Your drawing matches. The solid has 9 cubes: stacks of 2 and 3 in the back row and 2, 1 and 1 in the front row.',
      won() { b.lock(); },
      solve() { b.set(A7); }
    };
  }
},

/* 8 */ {
  prompt: 'Build a solid that has these three views.',
  sub: 'The side view is the view from the right.',
  why: () => whyBox(row([threeViews(G8, { u: 20 }), iso(G8, { k: 20 })]), 21, [
    'The top view shows 3 stacks: two in the back row, and one at the front right. Each stack is alone in its column, so the front view gives its height: 3, 2 and 2.',
    'The solid has ' + mx('3 + 2 + 2 = 7') + ' cubes. Here the three views fix the solid, because no stack stands in front of another.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(threeViews(G8, { u: 24 })));
    const b = makeBuild(stage, { rows: 2, cols: 3, max: 4, k: 26 }, ctx);
    const want = views(G8);
    return {
      b,
      check() { return viewsOff(b.heights(), want) || true; },
      win: () => 'Your solid has all three views, and it uses ' + total(b.heights()) + ' cubes.',
      won() { b.lock(); },
      solve() { b.set(G8); },
      recap: () => 'You built a solid from its top, front and side views.'
    };
  },
  then: {
    prompt: 'Your drawing shows your solid from its front right corner. Which drawing shows it from the back left corner?',
    why: () => whyBox(row([iso(G8, { k: 18, cap: 'From the front right' }), iso(G8, { k: 18, corner: 'BL', cap: 'From the back left' })]), 19, [
      'Walk round to the back left corner. The stack of 3 is now the nearest stack, so it is drawn lowest on the page, with nothing in front of it.',
      'The stack of 2 at the front right is now the furthest away. It is the same solid: only the place you look from has changed.'
    ]),
    build(stage, ctl, ctx, p1) {
      const mine = p1.b.heights();
      stage.replaceChildren(h('<div class="iso-row iso-mid">' + iso(mine, { k: 19, cap: 'Your solid' }) + '</div>'));
      const ts = makeTiles(stage, ['FL', 'BL', 'BR'].map((corner, i) => ({ pic: iso(mine, { k: 17, corner, front: false }), cap: 'ABC'[i], say: 'Drawing ' + 'ABC'[i] + ': an isometric drawing of a solid from one corner' })), ctx, 'iso-three');
      return {
        check() {
          const s = ts.sel()[0];
          if (s === 1) return true;
          ts.mark(s, 'bad');
          if (s === 0) return 'Drawing A shows your solid from the front left corner, where an empty square of the base is nearest. From the back left corner, which stack is nearest? The nearest stack is drawn lowest on the page.';
          return 'Drawing C shows your solid from the back right corner, where an empty square of the base is nearest. Which stack stands at the back left corner? From there it is the nearest, so it is drawn lowest on the page.';
        },
        win: () => 'Drawing B. From the back left corner the stack of 3 is the nearest, so it is drawn lowest, and the stack of 2 at the front right is the furthest away.',
        won() { ts.mark(1, 'good'); ts.lock(); },
        solve() { ts.set([1]); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The same solid looks different from each corner. An arrow shows which side is the <b>front</b>.',
  sub: 'To match two drawings of a solid, find a stack you can recognise in both, such as the tallest, and see where the other stacks stand around it.',
  show(stage) { stage.append(h('<div class="iso-row">' + iso(G8, { k: 26, cap: 'From the front right' }) + iso(G8, { k: 26, corner: 'FL', cap: 'From the front left' }) + iso(G8, { k: 26, corner: 'BL', cap: 'From the back left' }) + '</div>')); }
},

/* 10 */ {
  prompt: 'A builder needs the exact shape of the ground that a building covers. Which drawing shows it?',
  why: () => whyBox(row([iso(H10, { k: 20 }), topOf(H10, { u: 24 })]), 15, [
    'Looking straight down, the ground under the building keeps its true shape: every square of the base is drawn as a square.',
    'In an isometric drawing a square is drawn as a rhombus and the building covers part of the ground. A front view shows width and height, with no depth.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="iso-row">' + iso(H10, { k: 26, cap: 'Isometric drawing' }) + topOf(H10, { u: 30 }) + viewGrid({ cols: views(H10).front, cap: 'Front view', u: 30 }) + '</div>'));
    const ch = makeChoices(ctl, ['An isometric drawing', 'The top view', 'The front view'], ctx);
    ch.wrap.classList.add('iso-three-c');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'On isometric dot paper a square is drawn as a rhombus, so the square corners of the ground do not look square, and the building covers part of the ground. Which drawing shows the ground with no slant?';
        return 'The front view shows how wide and how tall the building is. It does not show how far back the building goes.';
      },
      win: () => 'The top view. Looking straight down, the ground the building covers is drawn in its true shape.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 11 */ {
  prompt: 'You can send a friend only one drawing of a building. Which one gives the best idea of the whole building at a glance?',
  why: () => whyBox(row([viewGrid({ cols: views(H11).side, cap: 'Side view', u: 22 }), iso(H11, { k: 20 })]), 15, [
    'An isometric drawing shows the top and two sides together, so the width, the depth and the height all show in one picture.',
    'A side view is flat, and a top view without heights makes a stack of 1 cube look the same as a stack of 3.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="iso-row">' + viewGrid({ cols: views(H11).side, cap: 'Side view', u: 30 }) + topOf(H11, { u: 30 }) + iso(H11, { k: 26, cap: 'Isometric drawing' }) + '</div>'));
    const ch = makeChoices(ctl, ['The side view', 'The top view without heights', 'An isometric drawing'], ctx);
    ch.wrap.classList.add('iso-three-c');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'The side view is flat. It shows how deep and how tall the building is, and nothing about how wide it is or where each stack stands.';
        return 'The top view shows where the stacks stand. Without heights, though, a stack of 1 cube and a stack of 3 cubes look the same.';
      },
      win: () => 'An isometric drawing. It shows the top and two sides together, so you see the width, the depth and the height in one picture.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 12 */ {
  prompt: 'Here are three drawings of one building. Which kind of drawing cannot hide a cube?',
  why: () => whyBox(row([topOf(H12, { labs: H12, u: 28 }), iso(H12, { k: 22 })]), 14, [
    'Every stack has its own square in the top view, and the number in it counts all of that stack’s cubes: ' + mx('2 + 2 + 2 + 1 = 7') + '.',
    'The isometric drawing shows 6 of the 7 cubes, and the front view shows only 4 squares.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="iso-row">' + topOf(H12, { labs: H12, u: 32 }) + iso(H12, { k: 28, cap: 'Isometric drawing' }) + viewGrid({ cols: views(H12).front, cap: 'Front view', u: 32 }) + '</div>'));
    const ch = makeChoices(ctl, ['A top view with the heights written in', 'An isometric drawing', 'A front view'], ctx);
    ch.wrap.classList.add('iso-three-c');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'Count the cubes you can see in the isometric drawing. The stack at the back left is 2 cubes tall, and its bottom cube is under and behind the others. So this drawing hides a cube.';
        return 'The front view has 4 squares, and each square can have more than one cube behind it. Compare that with the number of cubes in the building.';
      },
      win: () => 'A top view with the heights written in. Every stack has its own square, and the number in it counts all of that stack’s cubes.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 13 */ {
  prompt: 'Each pair has two isometric drawings. Is it the same solid seen from two corners, or two different solids?',
  why: () => whyBox(row([iso(P13.u, { k: 22, front: false }), layers(P13.u, { k: 18, count: true })]), 19, [
    'In pair C the first solid has 5 cubes: 4 in its bottom layer, one of them hidden under the top cube. The second solid has 4 cubes, so the two are different.',
    'In pair B both solids have 5 cubes, but the stack of 3 stands at the end of the L shape in one and at its corner in the other. Pair A is one solid seen from two corners.'
  ]),
  build(stage, ctl, ctx) {
    const p = (hm, corner) => iso(hm, { k: 21, corner, front: false });
    const pr = makePairs(stage, [
      { name: 'Pair A', pics: p(P13.a, 'FR') + p(P13.a, 'BR'), same: true },
      { name: 'Pair B', pics: p(P13.x, 'FR') + p(P13.y, 'BL'), same: false },
      { name: 'Pair C', pics: p(P13.u, 'FR') + p(P13.v, 'BR'), same: false }
    ], ctx);
    const hints = ['In pair A, find the stack of 2 in each drawing. Then see where the other two cubes stand around it.',
      'In pair B, find the stack of 3 in each drawing. Is it at the end of the L shape, or at its corner?',
      'In pair C, count the cubes in each solid, and remember the cubes you cannot see.'];
    return {
      check() {
        const wrong = pr.wrong();
        if (!wrong.length) return true;
        wrong.forEach(pr.bad);
        return hints[wrong[0]] + (wrong.length > 1 ? ' Then look again at the other ' + (wrong.length === 2 ? 'pair' : 'pairs') + ' marked in amber.' : '');
      },
      win: () => 'Pair A is one solid seen from two corners. In pair B the stack of 3 stands in a different place. In pair C the first solid has 5 cubes, one of them hidden, and the second has 4.',
      won() { pr.lock(); },
      solve() { pr.solve(); }
    };
  }
},

/* 14 */ {
  prompt: 'When it is finished, this building will be a solid box 3 cubes wide, 2 cubes deep and 3 cubes high. How many more cubes does it need?',
  sub: 'The dashed lines show the finished box.',
  why: () => whyBox(row([iso(A14, { k: 20, box: 3 }), topOf(A14, { labs: A14, u: 28 })]), 17, [
    'The finished box has ' + mx('3 × 2 × 3 = 18') + ' cubes. The building has ' + mx('3 + 2 + 2 + 2 + 1 + 1 = 11') + ' cubes, counted stack by stack.',
    mx('18 − 11 = 7') + ' more cubes: 1 on each of the three stacks of 2, and 2 on each of the two stacks of 1.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="iso-row iso-mid">' + iso(A14, { k: 36, box: 3 }) + '</div>'));
    const ans = makeAnswer(ctl, 'It needs', ctx, 'more cubes');
    return {
      check() {
        const v = ans.value();
        if (v === 7) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        if (v === 10) return 'Check how many cubes the building has now. You can see 8 of them, and there are more: stacks in the back row have cubes underneath that are hidden.';
        if (v === 18) return '18 is the number of cubes in the finished box. Some of them are in place already. How many are still missing?';
        if (v === 11) return '11 is the number of cubes in the building now. How many does the finished box have, and how many more is that?';
        if (v === 8) return '8 is ' + mx('3 + 2 + 3') + '. A box 3 wide, 2 deep and 3 high has 3 layers of ' + mx('3 × 2') + ' cubes. How many of those are still missing?';
        if (v === 5) return '5 stacks are not yet tall enough. Some of them need more than 1 cube to reach the top of the box.';
        return 'Every stack of the finished box is 3 cubes tall. Go stack by stack: how many cubes does each one still need?';
      },
      win: () => '7 more cubes. The box has ' + mx('3 × 2 × 3 = 18') + ' cubes and the building has 11: it needs 1 on each stack of 2, and 2 on each stack of 1.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('7'); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students are talking about drawings of buildings made from cubes. Agree or disagree with each one.',
  why: () => whyBox(row([iso(A1, { k: 20 }), viewGrid({ cols: views(A1).front, cap: 'Front view', u: 22 })]), 15, [
    'The isometric drawing shows three faces of the building, but only 7 of its 10 cubes: the others are underneath and behind.',
    'The front view is flat. It shows 6 squares, the width and the height, and nothing about how far back each cube is.'
  ]),
  build(stage, ctl, ctx) {
    const who = ['Dee', 'Leo', 'Mia'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“You can count the cubes in an isometric drawing by counting the cubes you can see.”', agree: false,
        hint: 'Think of the first building in this lesson. You could see 7 cubes. Was that all of them?', why: 'Cubes can be hidden underneath and behind. Count layer by layer, or stack by stack.' },
      { who: who[1], say: '“An isometric drawing shows three faces of a cube building at once.”', agree: true,
        hint: 'Look back at any isometric drawing. Which sides of the building does it show?', why: 'It shows the top and two sides together.' },
      { who: who[2], say: '“A front view shows how far back each cube is.”', agree: false,
        hint: 'A front view is flat. Would a stack at the back look any different from the same stack at the front?', why: 'A front view shows width and height. Depth does not show.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Leo is right. An isometric drawing shows three faces at once, but cubes can hide underneath and behind, and a front view shows no depth.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Reading an isometric drawing'], [4, 'Drawings and views'], [9, 'Which drawing for which job?']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'An isometric drawing shows a solid from one corner.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = html => '<span class="art">' + html + '</span>';
  const small = (hm, o) => isoSvg(Object.assign({ h: hm, k: 11, front: false, dots: false, say: '' }, o));
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(small(H11)) + '<span>An isometric drawing shows the top and two sides together.</span></li>' +
    '<li>' + art(small(A1)) + '<span>Cubes can be hidden underneath and behind, so count layer by layer.</span></li>' +
    '<li>' + art(viewGrid({ cols: [3, 1, 2], u: 26 })) + '<span>Views are flat and exact. An isometric drawing gives the overall picture.</span></li>' +
    '<li>' + art(viewGrid({ cells: views(H12).top, labs: H12, u: 26 }) + small(H12, { k: 10 })) + '<span>Use more than one drawing when one of them hides something.</span></li></ul>'));
}
