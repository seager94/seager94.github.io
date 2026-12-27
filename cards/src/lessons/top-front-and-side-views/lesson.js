// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['view', 'face'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="tv-box">' +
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
const whyBox = (pic, width, lines) => '<div class="tv-wy"><div class="tv-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="tv-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// Match each item to one of a set of options (after makeMatch in angles-on-parallel-lines). words: HTML for each row,
// says: its name for a screen reader, letters: the options, want: the index of the right option for each row.
function makeMatch(host, words, says, letters, want, ctx) {
  const pick = words.map(() => null);
  let locked = false;
  const wrap = h('<div class="tv-match"></div>');
  const rows = words.map((w, i) => {
    const row = h('<div class="tv-mr"><span class="tv-mw">' + w + '</span><div class="tv-mo" role="group" aria-label="The picture for the ' + says[i] + '">' +
      letters.map(l => '<button type="button" class="tv-opt" aria-pressed="false">' + l + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('.tv-opt')];
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    wrap.append(row);
    return { row, btns };
  });
  function paint(i) {
    rows[i].btns.forEach((b, k) => b.setAttribute('aria-pressed', pick[i] === k));
    rows[i].row.classList.remove('bad', 'good');
  }
  host.append(wrap);
  return {
    picks: () => pick.slice(),
    wrong: () => words.map((w, i) => pick[i] !== want[i] ? i : -1).filter(i => i >= 0),
    bad: i => rows[i].row.classList.add('bad'),
    lock() { locked = true; rows.forEach((r, i) => { paint(i); r.row.classList.add('good'); r.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { words.forEach((w, i) => { pick[i] = want[i]; paint(i); }); }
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
  for (let i = 0; i <= C; i++) { const p = P(i, 0, 0), q = P(i, R, 0); s += '<line class="tv-base" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; }
  for (let j = 0; j <= R; j++) { const p = P(0, j, 0), q = P(C, j, 0); s += '<line class="tv-base" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; }
  // cubes from the back row to the front, from the left to the right and from the ground up, so nearer cubes cover
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (let z = 0; z < o.h[r][c]; z++) {
    const y = R - 1 - r;
    const side = [P(c + 1, y, z), P(c + 1, y + 1, z), P(c + 1, y + 1, z + 1), P(c + 1, y, z + 1)];
    s += poly('tv-f ' + fill, [P(c, y, z + 1), P(c + 1, y, z + 1), P(c + 1, y + 1, z + 1), P(c, y + 1, z + 1)]) +
      poly('tv-f ' + fill, [P(c, y, z), P(c + 1, y, z), P(c + 1, y, z + 1), P(c, y, z + 1)]) + poly('tv-f ' + fill, side) + poly('tv-sh', side);
  }
  if (o.front !== false) {
    const m = P(C / 2, 0, 0);
    s += '<path class="tv-arrow" d="M' + n1(m[0] - 34) + ' ' + n1(m[1] + 24) + 'v-14m-5 6l5 -7l5 7"/><text class="tv-l" x="' + n1(m[0] - 24) + '" y="' + n1(m[1] + 23) + '">front</text>';
  }
  return '<svg class="tv-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A building made of cubes') + '">' + s + '</svg>';
}
const buildWidth = o => 'width:min(100%,' + (buildBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + buildBox(o).W.toFixed(0);
// A still building, as HTML.
const buildPic = o => '<div class="tv-pic" style="' + buildWidth(o) + '">' + buildSvg(o) + '</div>';
// what a screen reader says for a building: its stacks row by row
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
    s += '<rect class="tv-c' + (on ? ' ' + fill : '') + '" x="' + (2 + c * u) + '" y="' + (2 + r * u) + '" width="' + u + '" height="' + u + '"/>';
    if (o.labs && o.labs[r][c]) s += '<text class="tv-n" x="' + (2 + c * u + u / 2) + '" y="' + (2 + r * u + u / 2 + 6) + '" text-anchor="middle">' + o.labs[r][c] + '</text>';
  }));
  if (o.foot) s += '<text class="tv-l small" x="' + W / 2 + '" y="' + (H - 3) + '" text-anchor="middle">' + o.foot + '</text>';
  const say = o.say || ((o.cap || 'A view') + ': ' + (o.cols ? 'columns ' + o.cols.join(', ') + ' squares tall, from the left' : cells.map((row, r) => 'row ' + (r + 1) + ' ' + row.map((on, c) => o.labs ? o.labs[r][c] : on ? 'shaded' : 'blank').join(', ')).join('; ')));
  return '<figure class="tv-fig" style="width:' + (W / 16 * (o.s || 1)).toFixed(2) + 'rem">' + (o.cap ? '<figcaption>' + o.cap + '</figcaption>' : '') +
    '<svg class="tv-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + say + '">' + s + '</svg></figure>';
}
// the three views of a building side by side, as HTML (side: the view from the right)
const threeViews = (hm, o) => { const v = views(hm), rows = Math.max(...v.front); return '<div class="tv-views">' + viewGrid(more({ cells: v.top, cap: 'Top view', foot: 'front' }, o)) + viewGrid(more({ cols: v.front, rows, cap: 'Front view' }, o)) + viewGrid(more({ cols: v.side, rows, cap: 'Side view' }, o)) + '</div>'; };

// A grid the student shades, to draw a view. o: { rows, cols, cap: the caption, foot: a word under the grid }.
// Every square is a button at least 40 px wide; tapping it shades it blue or clears it. cells() gives rows of true
// or false (the top row first), set(cells) shades, mark('bad' or 'good') colours the grid, lock() ends tapping.
function makeView(host, o, ctx) {
  const wrap = h('<figure class="tv-fig tv-shade">' + (o.cap ? '<figcaption>' + o.cap + '</figcaption>' : '') + '<div class="tv-grid" role="group" aria-label="' + (o.cap || 'Your drawing') + '" style="grid-template-columns:repeat(' + o.cols + ',auto)"></div>' + (o.foot ? '<span class="tv-foot">' + o.foot + '</span>' : '') + '</figure>');
  const grid = $('.tv-grid', wrap), btns = [];
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) {
    const b = h('<button type="button" class="tv-cell" aria-pressed="false" aria-label="Row ' + (r + 1) + ', column ' + (c + 1) + '"></button>');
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

// A building the student makes. o: { rows, cols: the base (up to 3 deep and 4 wide), max: the tallest stack allowed
// (4), h0: the height map to start from (default: empty), k: pixels to a cube in the picture }.
// The base is a grid of buttons at least 44 px wide, with the height of each stack written in its square and the
// word "front" under it. Tapping a square adds a cube to its stack. To take a cube off, press "Take cubes off" and
// then tap, or hold a square down, or use the minus key on a square. The building is drawn beside the base and
// changes as the student builds. heights() is the height map now, set(map) replaces it, lock() ends building.
// ctx.touch(true) is called after every change.
function makeBuild(host, o, ctx) {
  const max = o.max || 4;
  let hm = o.h0 ? o.h0.map(r => r.slice()) : Array.from({ length: o.rows }, () => Array(o.cols).fill(0)), off = false, locked = false, held = false;
  const wrap = h('<div class="tv-build"><div class="tv-plan"><div class="tv-grid tv-bgrid" role="group" aria-label="The base of your building, seen from above" style="grid-template-columns:repeat(' + o.cols + ',auto)"></div><span class="tv-foot">front</span></div><div class="tv-pic"></div>' +
    '<div class="tv-modes" role="group" aria-label="What a tap does"><button type="button" class="tv-btn" aria-pressed="true">Add cubes</button><button type="button" class="tv-btn" aria-pressed="false">Take cubes off</button></div></div>');
  const grid = $('.tv-bgrid', wrap), pic = $('.tv-pic', wrap), modes = [...wrap.querySelectorAll('.tv-btn')], btns = [];
  const po = () => ({ h: hm, k: o.k || 30, zh: max, say: sayBuild(hm) });
  function draw() {
    btns.forEach((b, i) => { const v = hm[Math.floor(i / o.cols)][i % o.cols]; b.textContent = v || ''; b.classList.toggle('on', v > 0); b.setAttribute('aria-label', 'Row ' + (Math.floor(i / o.cols) + 1) + ', column ' + (i % o.cols + 1) + ': ' + plural(v, 'cube')); b.disabled = locked; });
    modes.forEach((m, i) => { m.setAttribute('aria-pressed', (i === 1) === off); m.disabled = locked; });
    pic.setAttribute('style', buildWidth(po())); pic.innerHTML = buildSvg(po());
  }
  function change(r, c, d) {
    if (locked) return;
    const v = Math.max(0, Math.min(max, hm[r][c] + d));
    if (v === hm[r][c]) return;
    hm[r][c] = v; draw();
    if (ctx) ctx.touch(true);
  }
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) {
    const b = h('<button type="button" class="tv-cell tv-stack"></button>');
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

// Choices that are pictures. items: [{ pic: HTML, cap: the letter under it, say: the description }]. sel(), set([...]),
// mark(i, 'bad' or 'good') and lock() are as for makeChoices.
function makeTiles(host, items, ctx, cls) {
  const wrap = h('<div class="tv-tiles ' + (cls || '') + '" role="group"></div>');
  const btns = items.map(it => {
    const b = h('<button type="button" class="tv-tile" aria-pressed="false" aria-label="' + it.say + '"><span class="tv-tp" aria-hidden="true">' + it.pic + '</span><span class="tv-cap">' + it.cap + '</span></button>');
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
const row = pics => '<div class="tv-row">' + pics.join('') + '</div>';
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
const B1 = [[0, 1, 0], [3, 1, 2]];
const B2 = [[2, 2, 1], [1, 0, 0], [1, 0, 0]];
const B3 = [[1, 3, 1], [1, 1, 2]];
const T5 = [[1, 0, 3], [2, 1, 0], [1, 1, 1]];
const W6 = { top: [[true, true, true], [true, true, true]], front: [3, 2, 1], side: [2, 3] };
const MOST6 = [[3, 2, 1], [2, 2, 1]], LEAST6 = [[3, 1, 1], [1, 2, 1]];
const G8 = [[2, 1], [1, 1], [1, 2]], ALT8 = [[2, 2], [1, 1], [1, 2]];
const F10 = [[[3, 3, 1, 1], [3, 3, 0, 0], [3, 3, 0, 0]], [[3, 3, 0, 0], [3, 3, 1, 1], [3, 3, 1, 1]], [[3, 3, 0, 0], [3, 3, 0, 0], [3, 3, 1, 1]]];
const R11 = [1, 3, 2, 2], L11 = [2, 2, 3, 1];
const T12 = [[2, 3, 0], [1, 2, 1], [0, 1, 4]];
const T13 = [[true, false, true, true], [true, false, false, true]];
const B14 = [[0, 1, 2], [1, 1, 1]];
const views6 = o => '<div class="tv-views">' + viewGrid(more({ cells: W6.top, cap: 'Top view', foot: 'front' }, o)) + viewGrid(more({ cols: W6.front, rows: 3, cap: 'Front view' }, o)) + viewGrid(more({ cols: W6.side, rows: 3, cap: 'Side view' }, o)) + '</div>';
const pic = (hm, o) => buildPic(more({ h: hm, k: 30, say: sayBuild(hm) }, o));

const cards = [

/* 1 */ {
  prompt: 'This building is made of cubes. Which drawing shows what you see when you look straight at it from the front?',
  sub: 'House plans show a building from the top, the front and the side, because lengths can be read straight off a flat drawing.',
  why: () => whyBox(row([pic(B1, { k: 24 }), viewGrid({ cols: [3, 1, 2], cap: 'Front view', u: 24 })]), 16, [
    'From the front the building is 3 cubes wide. Its stacks reach 3, 1 and 2 cubes high.',
    'A view is flat. The cubes at the back are behind the front ones, so depth does not show. Drawing A is the view from above and C is the view from the right.'
  ]),
  build: pickTile({
    top: pic(B1, { k: 34 }),
    cls: 'tv-three',
    tiles: [{ pic: viewGrid({ cells: views(B1).top, rows: 3 }), cap: 'A', say: 'Drawing A: two rows of squares. The top row has 1 square, in the middle, and the bottom row has 3' },
      { pic: viewGrid({ cols: [3, 1, 2] }), cap: 'B', say: 'Drawing B: three columns, 3, 1 and 2 squares tall' },
      { pic: viewGrid({ cols: [3, 1] }), cap: 'C', say: 'Drawing C: two columns, 3 squares and 1 square tall' }],
    right: 1,
    fb: ['Drawing A has one square for each stack and shows no heights. That is what a bird sees from above. From the front, how tall does the left-hand stack look?', '',
      'Drawing C is only 2 squares wide, and from the front the building is 3 cubes wide. C is what you see from the right-hand side.'],
    win: 'Drawing B. From the front the building is 3 cubes wide, and its columns look 3, 1 and 2 cubes tall. How far back a cube sits does not show.'
  })
},

/* 2 */ {
  prompt: 'Shade the top view of this building: what you see when you look straight down on it.',
  sub: 'From above you see the top face of each stack. The front of the building goes at the bottom of the grid.',
  why: () => whyBox(row([pic(B2, { k: 22 }), viewGrid({ cells: views(B2).top, labs: B2, cap: 'Top view', foot: 'front', u: 26 })]), 16, [
    'Looking straight down, every stack shows as one square, whether it is 1 cube tall or 2. The heights are written in here to show which stack is which.',
    'The back row has 3 stacks. The other two rows have a stack on the left only, so 5 squares are shaded, though the building has 7 cubes.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="tv-row tv-mid"></div>'));
    const rw = $('.tv-row', stage);
    rw.append(h(pic(B2, { k: 34 })));
    const g = makeView(rw, { rows: 3, cols: 3, cap: 'Top view', foot: 'front' }, ctx);
    const want = views(B2).top;
    return {
      check() {
        const c = g.cells();
        if (sameGrid(c, want)) return true;
        g.mark('bad');
        if (sameGrid(c, colCells(views(B2).front, 3))) return 'That is how the building looks from the front, with its heights. Looking straight down, height does not show: each stack is one square, and a place with no stack is blank.';
        if (sameGrid(c, want.slice().reverse())) return 'You have the right squares, with the front of the building at the top of your grid. On this grid the front goes at the bottom.';
        const n = c.reduce((s, r) => s + r.filter(Boolean).length, 0);
        if (n === 7) return 'You shaded 7 squares, one for each cube. From above, the cubes in one stack are under each other, so a stack shows as one square however tall it is.';
        return 'Look straight down on the building, one row at a time. Every stack shows as one square and every gap stays blank. How many stacks stand in the back row?';
      },
      win: () => 'The back row has 3 stacks, and the other two rows have a stack on the left only. A stack shows as one square from above, however tall it is.',
      won() { g.mark('good'); g.lock(); },
      solve() { g.set(want); }
    };
  }
},

/* 3 */ {
  prompt: 'Think about the front view of this building. How many squares tall is its middle column?',
  why: () => whyBox(row([pic(B3, { k: 24 }), viewGrid({ cols: [1, 3, 2], cap: 'Front view', u: 24 })]), 15, [
    'The middle column has a stack of 1 cube at the front and a stack of 3 behind it. Looking from the front, the 3 shows above the 1.',
    'They are in the same line of sight, so the view shows one column, 3 squares tall: the height of the tallest stack in that line.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="tv-row tv-mid">' + pic(B3, { k: 36 }) + '</div>'));
    const ans = makeAnswer(ctl, 'The middle column is', ctx, 'squares tall');
    return {
      check() {
        const v = ans.value();
        if (v === 3) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        if (v === 1) return '1 is the stack at the front of the middle column. Look past it: the stack behind is taller. Would you see its top cubes from the front?';
        if (v === 4) return '4 is ' + mx('1 + 3') + ', the two stacks of the middle column added. From the front, one stands behind the other, so they overlap. How high does the column reach?';
        if (v === 2) return 'The middle column has 2 stacks, one behind the other, and 2 cubes of the back stack show above the front one. The back stack stands on the ground, so one of its cubes is hidden behind the front cube. How tall is it from the ground up?';
        return 'Find the two stacks in the middle column, one behind the other. From the front you see them in the same place. How high does the taller one reach?';
      },
      win: () => '3 squares. The stack at the back is 3 cubes tall and shows above the single cube in front of it.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('3'); },
      recap: () => 'The middle column of the front view is 3 squares tall: the height of its tallest stack.'
    };
  },
  then: {
    prompt: 'Now shade the whole front view of the building.',
    why: () => whyBox(row([pic(B3, { k: 24 }), viewGrid({ cols: [1, 3, 2], rows: 4, cap: 'Front view', u: 24 })]), 15, [
      'Left column: both stacks are 1 cube tall, so 1 square. Middle: 1 in front and 3 behind, so 3 squares. Right: 2 in front and 1 behind, so 2 squares.',
      'Each column of a view is as tall as the tallest stack in that line, whether that stack is at the front or the back.'
    ]),
    build(stage, ctl, ctx) {
      const g = makeView($('.tv-row', stage), { rows: 4, cols: 3, cap: 'Front view' }, ctx);
      const want = colCells([1, 3, 2], 4);
      return {
        check() {
          const c = g.cells(), cols = cellCols(c);
          if (sameGrid(c, want)) return true;
          g.mark('bad');
          if (!cols) return 'One of your columns has a gap under a shaded square. Every stack stands on the ground, so shade each column from the bottom up.';
          if (sameList(cols, [1, 1, 2])) return 'That is the front row of stacks alone. The stack of 3 at the back shows above the cube in front of it, so it is part of the front view too.';
          if (sameList(cols, [2, 2, 2])) return 'That looks like the top view: 2 rows of 3 squares. From the front you see heights. How tall is the tallest stack in each column?';
          if (sameList(cols, [2, 4, 3])) return 'Those columns add the two stacks in each line. From the front one stack stands behind the other, so the column is only as tall as the taller one.';
          const off = cols.filter((v, i) => v !== [1, 3, 2][i]).length;
          return 'Go column by column, and in each one find the tallest stack from front to back. ' + (off === 1 ? 'One of your columns is' : off + ' of your columns are') + ' not the right height.';
        },
        win: () => 'The columns are 1, 3 and 2 squares tall: the tallest stack in each line, wherever it stands.',
        won() { g.mark('good'); g.lock(); },
        solve() { g.set(want); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>view</b> is what you see looking straight at one side of an object. It is flat: it shows no depth.',
  sub: 'Each column of a view is as tall as the tallest stack in that line, however far back the stack is. The top view has one square for each stack.',
  show(stage) { stage.append(h(row([pic(B3, { k: 30 }), threeViews(B3, { u: 26 })]))); }
},

/* 5 */ {
  prompt: 'This top view has the height of each stack written on it. Which drawing is the front view of the building?',
  why: () => whyBox(row([viewGrid({ cells: views(T5).top, labs: T5, cap: 'Top view', foot: 'front', u: 28 }), pic(T5, { k: 22 })]), 17, [
    'Read down each column of the top view and take the largest number: 2 in the left column, 1 in the middle, 3 on the right.',
    'So the front view has columns 2, 1 and 3 squares tall. The front row alone would give 1, 1, 1.'
  ]),
  build: pickTile({
    top: viewGrid({ cells: views(T5).top, labs: T5, cap: 'Top view', foot: 'front', u: 38 }),
    cls: 'tv-three',
    tiles: [{ pic: viewGrid({ cols: [1, 1, 1], rows: 3 }), cap: 'A', say: 'Drawing A: three columns, each 1 square tall' },
      { pic: viewGrid({ cols: [1, 2, 3], rows: 3 }), cap: 'B', say: 'Drawing B: three columns, 1, 2 and 3 squares tall' },
      { pic: viewGrid({ cols: [2, 1, 3], rows: 3 }), cap: 'C', say: 'Drawing C: three columns, 2, 1 and 3 squares tall' }],
    right: 2,
    fb: ['Drawing A shows the front row alone: 1, 1, 1. Taller stacks further back show above the front row. What is the tallest stack in each column?',
      'Drawing B is the view from the right-hand side: it takes the tallest stack in each row. The front view goes column by column.', ''],
    win: 'Drawing C. The tallest stack in each column is 2, 1 and 3 cubes high, and that is what shows from the front.'
  })
},

/* 6 */ {
  prompt: 'Make a building that has all three of these views. Tap a square of the base to stack a cube on it.',
  sub: 'The side view is the view from the right.',
  why: () => whyBox(row([pic(MOST6, { k: 22 }), viewGrid({ cells: W6.top, labs: MOST6, cap: 'One answer', foot: 'front', u: 28 })]), 16, [
    'The top view shades all 6 squares, so every square needs a stack. The front view sets the tallest stack in each column: 3, 2 and 1. The side view sets the tallest in each row: 3 at the back, 2 at the front.',
    'This building has 11 cubes. It is not the only one that fits: some stacks can be shorter without changing any view.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(views6({ u: 24 })));
    const b = makeBuild(stage, { rows: 2, cols: 3, max: 4, k: 28 }, ctx);
    return {
      check() { return viewsOff(b.heights(), W6) || true; },
      win: () => 'Your building has all three views, and it uses ' + total(b.heights()) + ' cubes. It is not the only building that fits these views.',
      won() { b.lock(); },
      solve() { b.set(MOST6); }
    };
  }
},

/* 7 */ {
  prompt: 'Here are the same three views. What is the smallest number of cubes a building with these views can have?',
  why: () => whyBox(row([pic(LEAST6, { k: 22 }), viewGrid({ cells: W6.top, labs: LEAST6, cap: 'Fewest cubes', foot: 'front', u: 28 })]), 16, [
    'Every one of the 6 squares needs at least 1 cube. A stack of 3 at the back left makes the left column and the back row tall enough: 2 more cubes.',
    'A stack of 2 at the front of the middle column does the same for that column and the front row: 1 more cube. ' + mx('6 + 2 + 1 = 9') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(views6({ u: 30 })));
    const ans = makeAnswer(ctl, 'Smallest number of cubes =', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 9) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        if (v === 11) return '11 cubes do fit, but that is the largest building with these views, and the question asks for the smallest. (11 is also the squares of the front and side views added, which counts some cubes twice.) Can a stack lose a cube without changing any of the three views?';
        if (v === 10) return '10 cubes can fit these views, but so can fewer. Which stacks could be only 1 cube tall without changing a view?';
        if (v === 6) return '6 is the number of squares in the top view, which is one cube on every square. The front view needs a column 3 tall and a column 2 tall. How many more cubes is that?';
        if (v === 17) return '17 adds the squares in all three views. A cube can show in more than one view. Start with one cube on each square of the top view, then add only what the other views need.';
        if (v < 9) return 'That is too few. The 6 squares of the top view need a cube each, and the front and side views need some stacks to be taller.';
        return 'That is more than these views can hold. Start with one cube on each square of the top view, then add only the cubes the front and side views need.';
      },
      win: () => '9 cubes: one on each of the 6 squares, 2 more to make one stack 3 tall, and 1 more to make one stack 2 tall.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('9'); }
    };
  }
},

/* 8 */ {
  prompt: 'The yellow building is a copy of the purple one. Change it into a different building with the same three views.',
  why: () => whyBox(row([pic(G8, { k: 20, fill: 'other' }), pic(ALT8, { k: 20 })]), 14, [
    'A cube added to the back right stack makes it 2 tall. The right column was already 2 tall at the front, and the back row was already 2 tall on the left.',
    'So no view changes: from the front and from the side, the new cube is in line with a stack that is just as tall.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="tv-row tv-mid">' + pic(G8, { k: 22, fill: 'other', front: false }) + threeViews(G8, { u: 20, fill: 'other' }) + '</div>'));
    const b = makeBuild(stage, { rows: 3, cols: 2, max: 3, h0: G8, k: 26 }, ctx);
    const want = views(G8);
    return {
      b,
      check() {
        const hm = b.heights();
        if (sameGrid(hm, G8)) return 'Your building is the same as the purple one again. Find a stack that could gain a cube without any of the three views changing.';
        const off = viewsOff(hm, want);
        return off ? off.replace('Start with the top view: it shows where the stacks stand. ', 'That changes the top view. ') : true;
      },
      win: () => 'Your building has ' + total(b.heights()) + ' cubes and the purple one has 8. The two are different, and all three views are the same.',
      won() { b.lock(); },
      solve() { b.set(ALT8); },
      recap: () => 'Two different buildings can have the same top, front and side views.'
    };
  },
  then: {
    prompt: 'Do the top, front and side views of a building always fix exactly one building?',
    why: () => whyBox(row([pic(G8, { k: 20, fill: 'other' }), pic(ALT8, { k: 20 })]), 14, [
      'These two buildings are different, and their top, front and side views are the same.',
      'A view shows only the tallest stack in each line. A shorter stack in the same line can gain or lose a cube and nothing in the view changes.'
    ]),
    build(stage, ctl, ctx, p1) {
      const mine = p1.b.heights();
      stage.replaceChildren(h(row([pic(G8, { k: 24, fill: 'other' }), pic(mine, { k: 24, zh: 3 }), threeViews(G8, { u: 20 })])));
      const ch = makeChoices(ctl, ['Yes', 'No', 'Only when the building is small'], ctx);
      ch.wrap.classList.add('tv-three-c');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 1) return true;
          ch.mark(s, 'bad');
          if (s === 0) return 'Look at what you have just made: a building that is different from the purple one, with the same three views.';
          return 'The purple building has only 8 cubes, and you still found a different building with its three views.';
        },
        win: () => 'No. A view shows the tallest stack in each line, so a shorter stack in that line can change without changing the view.',
        won() { ch.mark(1, 'good'); ch.lock(); },
        solve() { ch.set([1]); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Different buildings can have the same top, front and side views, because a cube can <b>hide</b> behind a taller stack.',
  sub: 'The three views describe a building well, but they do not always fix it. A top view with the height of every stack written in does.',
  show(stage) { stage.append(h(row([pic(G8, { k: 24, fill: 'other' }), pic(ALT8, { k: 24 }), threeViews(G8, { u: 22 })]))); }
},

/* 10 */ {
  prompt: 'A building is made from two box shapes, one tall and one low. This is its top view, called its footprint. Which building is it?',
  why: () => whyBox(row([viewGrid({ cells: views(F10[2]).top, cap: 'Footprint', foot: 'front', u: 24 }), pic(F10[2], { k: 17 })]), 17, [
    'The footprint is 2 squares wide all the way back on the left: the tall box. On the right it has 2 squares in the front row only: the low box.',
    'In A the low box is in the back row. In B it covers 4 squares, in two rows.'
  ]),
  build: pickTile({
    top: viewGrid({ cells: views(F10[2]).top, cap: 'Top view', foot: 'front', u: 30 }),
    cls: 'tv-three',
    tiles: F10.map((hm, i) => ({ pic: pic(hm, { k: 19 }), cap: 'ABC'[i], say: 'Building ' + 'ABC'[i] + '. ' + sayBuild(hm) })),
    right: 2,
    fb: ['In building A the low box is at the back. The front of the building is at the bottom of the top view. Where is the low part of the footprint?',
      'Count the squares the low box covers in building B, and count the squares it has in the footprint.', ''],
    win: 'Building C. The tall box covers the 6 squares on the left, and the low box covers 2 squares at the front right.'
  })
},

/* 11 */ {
  prompt: 'This is the view of a building from the right. Shade the view of the same building from the left.',
  sub: 'Seen from the right, the front of the building is on your left.',
  why: () => whyBox(row([viewGrid({ cols: R11, rows: 3, cap: 'From the right', u: 24 }), viewGrid({ cols: L11, rows: 3, cap: 'From the left', u: 24, fill: 'find' })]), 15, [
    'From the right, the front of the building is on your left and the back is on your right. Walk round to the left side and they swap over.',
    'The columns keep their heights and come in the opposite order: 1, 3, 2, 2 becomes 2, 2, 3, 1. The two views are mirror images.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="tv-row tv-mid">' + viewGrid({ cols: R11, rows: 3, cap: 'From the right', u: 40 }) + '</div>'));
    const g = makeView($('.tv-row', stage), { rows: 3, cols: 4, cap: 'From the left' }, ctx);
    const want = colCells(L11, 3);
    return {
      check() {
        const c = g.cells(), cols = cellCols(c);
        if (sameGrid(c, want)) return true;
        g.mark('bad');
        if (cols && sameList(cols, R11)) return 'That is the same drawing again. From the left, the front of the building is on your right, so what was at the left of the drawing is now at its right.';
        if (!cols) return 'One of your columns has a gap under a shaded square. Every stack stands on the ground, so shade each column from the bottom up.';
        if (sameList(cols.slice().sort(), R11.slice().sort())) return 'You have the right four heights. Think about their order: from the left, which end of the building is nearest your left hand?';
        return 'Each column keeps its height when you walk round to the other side. Only the order changes. Which end of the building is on your left now?';
      },
      win: () => 'The columns are 2, 2, 3 and 1 squares tall: the same heights in the opposite order. The view from the left is the mirror image of the view from the right.',
      won() { g.mark('good'); g.lock(); },
      solve() { g.set(want); }
    };
  }
},

/* 12 */ {
  prompt: 'This top view has the height of each stack written on it. How many cubes are in the building?',
  why: () => whyBox(row([viewGrid({ cells: views(T12).top, labs: T12, cap: 'Top view', foot: 'front', u: 28 }), pic(T12, { k: 19 })]), 17, [
    'Each number is the number of cubes in that stack, so add the numbers: ' + mx('2 + 3 + 1 + 2 + 1 + 1 + 4 = 14') + '.',
    'Nothing is hidden: every stack has its own square, and its height is written on it.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(viewGrid({ cells: views(T12).top, labs: T12, cap: 'Top view', foot: 'front', u: 44 })));
    const ans = makeAnswer(ctl, 'Number of cubes =', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 14) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        if (v === 7) return '7 is the number of stacks. Most of the stacks have more than one cube: the number in a square says how many.';
        if (v === 9) return '9 is ' + mx('2 + 3 + 4') + ', the tallest stack in each line. That is the number of squares in the front view. The shorter stacks are made of cubes too.';
        if (v === 4) return '4 is the tallest stack. The question asks for all the cubes in the building.';
        return 'Each number is the number of cubes in that stack. Add all seven numbers.';
      },
      win: () => mx('2 + 3 + 1 + 2 + 1 + 1 + 4 = 14') + ' cubes. With the heights written in, the top view shows every cube.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set('14'); }
    };
  }
},

/* 13 */ {
  prompt: 'This is the top view of a building. The heights of its stacks are not given. Which drawing cannot be its front view?',
  why: () => whyBox(row([viewGrid({ cells: T13, cap: 'Top view', foot: 'front', u: 24 }), viewGrid({ cols: [2, 1, 0, 1], cap: 'Drawing A', u: 24 })]), 15, [
    'The top view has no stack anywhere in its second column, so the front view must be empty there. It has a stack in the third column, so the front view cannot be empty there.',
    'Drawing A has both of these the wrong way round. B and C differ only in heights, which the top view does not show.'
  ]),
  build: pickTile({
    top: viewGrid({ cells: T13, cap: 'Top view', foot: 'front', u: 34 }),
    cls: 'tv-three',
    tiles: [{ pic: viewGrid({ cols: [2, 1, 0, 1], rows: 3, u: 22 }), cap: 'A', say: 'Drawing A: four columns, 2, 1, 0 and 1 squares tall' },
      { pic: viewGrid({ cols: [1, 0, 2, 3], rows: 3, u: 22 }), cap: 'B', say: 'Drawing B: four columns, 1, 0, 2 and 3 squares tall' },
      { pic: viewGrid({ cols: [1, 0, 1, 1], rows: 3, u: 22 }), cap: 'C', say: 'Drawing C: four columns, 1, 0, 1 and 1 squares tall' }],
    right: 0,
    fb: ['', 'Drawing B has tall columns, and that is allowed: the top view does not show how tall a stack is. Look at where each drawing has a column and where it has a gap.',
      'Drawing C is what you would see if every stack were 1 cube tall, so it can be the front view. Look at where each drawing has a column and where it has a gap.'],
    win: 'Drawing A. The top view has no stack in its second column and it does have a stack in its third. Drawing A shows the opposite.'
  })
},

/* 14 */ {
  prompt: 'Drawings A, B and C are three views of this building. Match each view to its drawing.',
  why: () => whyBox(row([pic(B14, { k: 20 }), threeViews(B14, { u: 22 })]), 23, [
    'The building is 3 cubes wide and 2 deep, so the top and front views are 3 squares wide and the side view is 2.',
    'From above there are 5 stacks, so the top view has 5 squares (B). From the front the columns are 1, 1 and 2 tall, which is 4 squares (C).'
  ]),
  build(stage, ctl, ctx) {
    const v = views(B14), ds = [viewGrid({ cols: v.side, rows: 2, u: 26 }), viewGrid({ cells: v.top, u: 26 }), viewGrid({ cols: v.front, rows: 2, u: 26 })];
    stage.append(h('<div class="tv-row tv-mid">' + pic(B14, { k: 28 }) + '<div class="tv-views">' + ds.map((d, i) => '<div class="tv-let">' + d + '<b>' + 'ABC'[i] + '</b></div>').join('') + '</div></div>'));
    const names = ['Top view', 'Front view', 'Side view (from the right)'];
    const mt = makeMatch(ctl, names, names.map(n => n.toLowerCase()), ['A', 'B', 'C'], [1, 2, 0], ctx);
    return {
      check() {
        const wrong = mt.wrong(), p = mt.picks();
        if (!wrong.length) return true;
        wrong.forEach(mt.bad);
        if (p[2] !== 0 && wrong.includes(2)) return 'Look at the rows marked in amber. Start with the side view: from the right, how many cubes wide does the building look?';
        return 'Look at the rows marked in amber. B and C are both 3 squares wide. One of them has a square for every stack, and the other shows how tall the columns are.';
      },
      win: () => 'Top view B: 5 squares, one for each stack. Front view C: columns 1, 1 and 2 tall. Side view A: 2 squares wide, because the building is 2 cubes deep.',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students are talking about views of buildings made from cubes. Agree or disagree with each one.',
  why: () => whyBox(row([pic(B3, { k: 22 }), viewGrid({ cols: [1, 3, 2], cap: 'Front view', u: 22 })]), 15, [
    'A view shows the tallest stack in each line, wherever it stands. Here the middle column is 3 squares tall because of the stack at the back.',
    'A shorter stack in the same line does not show, so it can change without the view changing. Heights written on the top view leave nothing hidden.'
  ]),
  build(stage, ctl, ctx) {
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“The front view only shows the cubes in the front row.”', agree: false,
        hint: 'Think of a stack of 3 standing behind a stack of 1. What do you see from the front?', why: 'A taller stack further back shows above the ones in front of it.' },
      { who: who[1], say: '“A top view with the heights written in tells you exactly how many cubes there are.”', agree: true,
        hint: 'Each number is the cubes in one stack. Is any stack left out of the top view?', why: 'Every stack has its own square, so adding the numbers counts every cube.' },
      { who: who[2], say: '“Two buildings with the same top, front and side views must be the same building.”', agree: false,
        hint: 'Think of the purple building and the one you changed. Were their views different?', why: 'A cube can hide behind a taller stack, so different buildings can share all three views.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. A view shows the tallest stack in each line, wherever it stands, and shorter stacks in that line can differ without any view changing.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Looking straight on'], [4, 'From views to a building'], [9, 'Buildings and footprints']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A view is what you see looking straight at one side of an object.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = html => '<span class="art">' + html + '</span>';
  const small = (hm, o) => buildSvg(Object.assign({ h: hm, k: 11, front: false, say: '' }, o));
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(viewGrid({ cols: [1, 3, 2], u: 26 })) + '<span>A view is flat: it shows no depth.</span></li>' +
    '<li>' + art(small(B3)) + '<span>Each column of a view is as tall as the tallest stack in that line.</span></li>' +
    '<li>' + art(small(G8, { fill: 'other', k: 9 }) + small(ALT8, { k: 9 })) + '<span>Top, front and side views together describe a building, but cubes can still hide behind taller stacks.</span></li>' +
    '<li>' + art(viewGrid({ cells: views(B14).top, labs: B14, u: 26 })) + '<span>A top view with the heights written in leaves nothing hidden.</span></li></ul>'));
}
