// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['hypotenuse', 'Pythagoras’ theorem', 'square root', 'right angle'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);
const n1 = v => (+v).toFixed(1);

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

// A typed number. post: the unit shown after the box. A decimal is read as well as a whole number; a typed comma or
// space is ignored (62,500 is read as 62500). text() is the number as typed, with a zero before a leading point, or
// null when it is not a number; value() is that number, or NaN.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="py-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="9">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const text = () => { const v = inp.value.replace(/[\s,]/g, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? (v[0] === '.' ? '0' + v : v.replace(/^0+(?=\d)/, '')) : null; };
  return {
    text,
    value: () => { const t = text(); return t === null ? NaN : +t; },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="py-wy"><div class="py-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="py-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- triangles, drawn to scale ---------- */
// Points are [across, up] in units; k is the number of pixels to a unit.
const add2 = (p, q) => [p[0] + q[0], p[1] + q[1]], sub2 = (p, q) => [p[0] - q[0], p[1] - q[1]];
const unit2 = v => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
// A right-angled triangle with its right angle at C: side a (CB) points along deg degrees (anticlockwise from
// "across") and side b (CA) is a quarter turn on from it. Use it for a triangle in any orientation.
const triAt = (a, b, deg) => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return { C: [0, 0], B: [a * c, a * s], A: [-b * s, b * c] }; };
// The same triangle with its hypotenuse flat along the bottom and its right angle at the top.
const triFlat = (a, b) => { const c = Math.hypot(a, b); return { A: [0, 0], B: [c, 0], C: [b * b / c, a * b / c] }; };

// triSvg(o, live): a triangle ABC with its right angle at C. Side a is CB, side b is CA and side c (the hypotenuse)
// is AB. pythPic and rightTri below are the two ways it is used.
// o: { A, B, C: the corners, k,
//      sq: { a, b, c } draws a square on a side, outside the triangle: '' for an empty square, a label for its
//          area, or a label that starts with ? for an area still to find (the square is then blue),
//      labs: { a, b, c } a label beside a side, outside the triangle; a side whose label starts with ? is blue,
//      off: { c: 16 } moves a side's label that many pixels from its side (default 9),
//      grid: [w, h] draws dots 1 unit apart from (0, 0) to (w, h),
//      pts: [{ at, t, dx, dy }] named points (a dot and a letter beside it),
//      rect: true draws the rectangle that has AB as its diagonal (a park with a path across it),
//      ra: false leaves out the right-angle mark (for a triangle that has no right angle), ang: a label for the
//          angle at C, drawn with an arc,
//      tap: true makes each side a button (makeTri); sel: the side chosen (blue), names: { a, b, c } words for a
//          screen reader,
//      pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page, say: the description }
function triGeo(o) {
  const k = o.k, pad = o.pad || [12, 12, 12, 12], sq = o.sq || {};
  const sides = { a: [o.C, o.B, o.A], b: [o.C, o.A, o.B], c: [o.A, o.B, o.C] };      // [from, to, the corner opposite]
  const squares = {};
  Object.keys(sides).forEach(key => {
    if (sq[key] == null) return;
    const p = sides[key][0], q = sides[key][1], r = sides[key][2], d = sub2(q, p);
    let n = [-d[1], d[0]];
    if (n[0] * (r[0] - p[0]) + n[1] * (r[1] - p[1]) > 0) n = [-n[0], -n[1]];
    squares[key] = [p, q, add2(q, n), add2(p, n)];
  });
  const D = add2(o.A, sub2(o.B, o.C));
  let all = [o.A, o.B, o.C].concat(o.rect ? [D] : [], (o.pts || []).map(p => p.at), o.grid ? [[0, 0], o.grid] : []);
  Object.keys(squares).forEach(key => { all = all.concat(squares[key]); });
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { k, pad, sides, squares, D, W: pad[3] + (x1 - x0) * k + pad[1], H: pad[0] + (y1 - y0) * k + pad[2],
    P: p => [pad[3] + (p[0] - x0) * k, pad[0] + (y1 - p[1]) * k] };
}
function triSvg(o, live) {
  const g = triGeo(o), P = g.P, sq = o.sq || {}, labs = o.labs || {}, off = o.off || {};
  const pg = a => a.map(p => { const z = P(p); return n1(z[0]) + ',' + n1(z[1]); }).join(' ');
  const blue = t => String(t)[0] === '?';
  let s = '', hits = '';
  // the room each label takes, so that no dot of the grid is drawn under one
  const boxes = [];
  const room = (x, y, anchor, t) => { const w = String(t).replace(/<[^>]*>/g, '').length * 8.4 + 6, l = anchor === 'start' ? x - 3 : anchor === 'end' ? x - w + 3 : x - w / 2; boxes.push([l, y - 16, l + w, y + 6]); };
  if (o.rect) s += '<polygon class="py-rect" points="' + pg([o.C, o.B, g.D, o.A]) + '"/>';
  Object.keys(g.squares).forEach(key => { s += '<polygon class="py-sq' + (blue(sq[key]) ? ' q' : '') + '" points="' + pg(g.squares[key]) + '"/>'; });
  if (!o.rect) s += '<polygon class="py-tri" points="' + pg([o.A, o.B, o.C]) + '"/>';
  const c = P(o.C);
  const back = s; s = '';
  if (o.ra !== false) {
    const u = unit2(sub2(P(o.A), c)), v = unit2(sub2(P(o.B), c)), m = 10;
    s += '<path class="py-ra" d="M' + n1(c[0] + u[0] * m) + ' ' + n1(c[1] + u[1] * m) + 'L' + n1(c[0] + (u[0] + v[0]) * m) + ' ' + n1(c[1] + (u[1] + v[1]) * m) + 'L' + n1(c[0] + v[0] * m) + ' ' + n1(c[1] + v[1] * m) + '"/>';
  }
  if (o.ang) {
    const u = unit2(sub2(P(o.B), c)), v = unit2(sub2(P(o.A), c)), r = 20, w = unit2(add2(u, v));
    s += '<path class="py-ra" d="M' + n1(c[0] + u[0] * r) + ' ' + n1(c[1] + u[1] * r) + 'A' + r + ' ' + r + ' 0 0 0 ' + n1(c[0] + v[0] * r) + ' ' + n1(c[1] + v[1] * r) + '"/>' +
      '<text class="py-l" x="' + n1(c[0] + w[0] * 40) + '" y="' + n1(c[1] + w[1] * 40 + 6) + '" text-anchor="middle">' + o.ang + '</text>';
    room(c[0] + w[0] * 40, c[1] + w[1] * 40 + 6, 'middle', o.ang);
  }
  Object.keys(g.sides).forEach(key => {
    const a = P(g.sides[key][0]), b = P(g.sides[key][1]), r = P(g.sides[key][2]), on = o.sel === key;
    if (on || blue(labs[key] || '') || (o.rect && key === 'c')) s += '<line class="py-side' + (on ? ' sel' : '') + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
    if (labs[key] != null) {
      // beside the side, on the side away from the opposite corner
      const d = unit2(sub2(b, a)); let n = [d[1], -d[0]];
      if (n[0] * (r[0] - a[0]) + n[1] * (r[1] - a[1]) > 0) n = [-n[0], -n[1]];
      const m = off[key] == null ? 9 : off[key], x = (a[0] + b[0]) / 2 + n[0] * m, y = (a[1] + b[1]) / 2 + n[1] * m + (n[1] > 0.5 ? 14 : n[1] < -0.5 ? -2 : 6);
      const anchor = n[0] > 0.4 ? 'start' : n[0] < -0.4 ? 'end' : 'middle';
      s += '<text class="py-l' + (blue(labs[key]) ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + labs[key] + '</text>';
      room(x, y, anchor, labs[key]);
    }
    if (live && o.tap) hits += '<line class="py-hit" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '" data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + ((o.names || {})[key] || 'A side') + '"/>';
  });
  Object.keys(g.squares).forEach(key => {
    if (!sq[key]) return;
    const q = g.squares[key].map(P), x = (q[0][0] + q[2][0]) / 2, y = (q[0][1] + q[2][1]) / 2;
    s += '<text class="py-al' + (blue(sq[key]) ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y + 5.5) + '" text-anchor="middle">' + sq[key] + '</text>';
    room(x, y + 5.5, 'middle', sq[key]);
  });
  (o.pts || []).forEach(p => {
    const z = P(p.at);
    s += '<circle class="py-pt" cx="' + n1(z[0]) + '" cy="' + n1(z[1]) + '" r="4.5"/><text class="py-l" x="' + n1(z[0] + (p.dx || 0)) + '" y="' + n1(z[1] + (p.dy || 0)) + '" text-anchor="middle">' + p.t + '</text>';
    room(z[0] + (p.dx || 0), z[1] + (p.dy || 0), 'middle', p.t);
  });
  let dots = '';
  if (o.grid) for (let y = 0; y <= o.grid[1]; y++) for (let x = 0; x <= o.grid[0]; x++) {
    const p = P([x, y]);
    if (!boxes.some(b => p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3])) dots += '<circle class="py-dot" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="1.9"/>';
  }
  s = back + dots + s;
  return '<svg class="py-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A right-angled triangle') + '">' + s + hits + '</svg>';
}
const triWidth = o => 'width:min(100%,' + (triGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const triPic = o => '<div class="py-pic" style="' + triWidth(o) + '">' + triSvg(o, false) + '</div>';

// pythPic(o): a right-angled triangle drawn to scale with a square on each side, as HTML. o is as for triSvg; give
// sq: { a, b, c } with '' (an empty square), an area ('9 cm²') or a label that starts with ? (blue, still to find),
// and grid: [w, h] to put it on a dot grid (then give the corners as whole numbers, so that every square's corners
// are on dots).
const pythPic = o => triPic(more({ pad: [10, 10, 10, 10] }, o));
// rightTri(o): a labelled right-angled triangle in any orientation, as HTML. o is as for triSvg; give the corners
// with triAt(a, b, deg) or triFlat(a, b), and labs: { a, b, c }.
const RT_PAD = [24, 60, 26, 60];
const rightTri = o => triPic(more({ pad: RT_PAD }, o));
// makeTri(host, o, ctx): rightTri on a card with sides that can be tapped (o.tap is set for you). A tap, or Enter or
// the space bar on a side, chooses it. sel() is the side chosen ('a', 'b', 'c' or null); set(key) chooses one;
// update(more) redraws the picture with changes; mark('bad' or 'good'); lock() stops the taps.
function makeTri(host, o, ctx) {
  o = more({ pad: RT_PAD, tap: true, sel: null }, o);
  const box = h('<div class="py-pic" style="' + triWidth(o) + '"></div>');
  let locked = false;
  const draw = focus => {
    box.innerHTML = triSvg(o, !locked);
    if (focus) { const el = box.querySelector('.py-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  };
  const pick = (key, byKey) => { if (locked) return; o.sel = key; box.classList.remove('bad', 'good'); draw(byKey ? key : null); ctx.touch(true); };
  box.addEventListener('click', e => { const el = e.target.closest('.py-hit'); if (el) pick(el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.py-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); pick(el.dataset.k, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel,
    set(key) { o.sel = key; draw(); },
    update(m) { Object.assign(o, m); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- four triangles in a square ---------- */
// proofSvg(o): a large square of side a + b with four copies of one right-angled triangle (shorter sides a and b)
// inside it. In arrangement 0 a triangle sits in each corner and the space left is one tilted square, the square on
// the hypotenuse. In arrangement 1 the triangles make two rectangles and the space left is two squares, one on each
// shorter side. Each triangle only slides: none of them turns.
// o: { a, b, k, state: 0 or 1, letters: true writes a and b beside the edges and c², a², b² in the spaces,
//      mid: a label in the tilted square and tri: a label on each triangle (arrangement 0, for a Why? panel), say }
const PF_PAD = 26;
function proofSvg(o) {
  const a = o.a, b = o.b, S = a + b, k = o.k, pad = PF_PAD, W = S * k + 2 * pad;
  const P = p => [pad + p[0] * k, pad + (S - p[1]) * k];
  const pg = pts => pts.map(p => { const z = P(p); return n1(z[0]) + ',' + n1(z[1]); }).join(' ');
  const tris = [[[0, 0], [a, 0], [0, b]], [[a, 0], [S, 0], [S, a]], [[S, a], [S, S], [b, S]], [[b, S], [0, S], [0, b]]];
  const move = [[b, 0], [-a, b], [0, -a], [0, 0]];
  const txt = (cls, p, t, dx, dy) => { const z = P(p); return '<text class="' + cls + '" x="' + n1(z[0] + (dx || 0)) + '" y="' + n1(z[1] + (dy || 0) + 5.5) + '" text-anchor="middle">' + t + '</text>'; };
  let s = '<rect class="py-pf-bg" x="' + pad + '" y="' + pad + '" width="' + n1(S * k) + '" height="' + n1(S * k) + '"/>';
  tris.forEach((t, i) => {
    s += '<polygon class="py-pf-t" points="' + pg(t) + '" style="transform:translate(' + n1(o.state ? move[i][0] * k : 0) + 'px,' + n1(o.state ? -move[i][1] * k : 0) + 'px)"/>';
    if (o.tri && !o.state) s += txt('py-al', [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3], o.tri);
  });
  s += '<rect class="py-pf-out" x="' + pad + '" y="' + pad + '" width="' + n1(S * k) + '" height="' + n1(S * k) + '"/>';
  if (o.mid && !o.state) s += txt('py-al', [S / 2, S / 2], o.mid);
  if (o.letters) {
    s += '<g class="py-s0">' + txt('py-al q', [S / 2, S / 2], 'c²') + txt('py-l', [a / 2, 0], 'a', 0, 14) + txt('py-l', [a + b / 2, 0], 'b', 0, 14) + '</g>' +
      '<g class="py-s1">' + txt('py-al q', [b / 2, b / 2], 'b²') + txt('py-al q', [b + a / 2, b + a / 2], 'a²') + txt('py-l', [b / 2, 0], 'b', 0, 14) + txt('py-l', [b + a / 2, 0], 'a', 0, 14) + '</g>' +
      txt('py-l', [0, b / 2], 'b', -13, 0) + txt('py-l', [0, b + a / 2], 'a', -13, 0);
  }
  return '<svg class="py-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(W) + '" role="img" aria-label="' + (o.say || 'Four right-angled triangles inside a large square') + '">' + s + '</svg>';
}
const proofWidth = o => 'width:min(100%,' + (((o.a + o.b) * o.k + 2 * PF_PAD) / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const proofPic = o => '<div class="py-pic py-proof' + (o.state ? ' s1' : '') + '" style="' + proofWidth(o) + '">' + proofSvg(o) + '</div>';
// makeSlideProof(host, o, ctx): the picture on a card (o is as for proofSvg, with letters), with a button that
// slides the four triangles between the two arrangements. onslide() is called after each slide.
// slid() is true once the student has slid them; state() is the arrangement now; set(state) shows one; lock().
function makeSlideProof(host, o, onslide) {
  o = more({ letters: true, state: 0 }, o);
  let slid = false;
  const SAY = ['The four triangles sit in the corners of the large square. The space left is one tilted square, the square on side c',
    'The four triangles make two rectangles. The space left is two squares, one on side a and one on side b'];
  const wrap = h('<div class="py-slide"><div class="py-pic py-proof" style="' + proofWidth(o) + '">' + proofSvg(more(o, { state: 0, say: SAY[0] })) + '</div>' +
    '<button type="button" class="btn ghost py-go">Slide the triangles</button></div>');
  const pic = $('.py-proof', wrap), btn = $('.py-go', wrap), k = o.k, a = o.a, b = o.b;
  const move = [[b, 0], [-a, b], [0, -a], [0, 0]];
  function show() {
    pic.classList.toggle('s1', !!o.state);
    [...pic.querySelectorAll('.py-pf-t')].forEach((t, i) => { t.style.transform = 'translate(' + n1(o.state ? move[i][0] * k : 0) + 'px,' + n1(o.state ? -move[i][1] * k : 0) + 'px)'; });
    $('svg', pic).setAttribute('aria-label', SAY[o.state]);
    btn.textContent = o.state ? 'Slide them back' : 'Slide the triangles';
  }
  btn.onclick = () => { o.state = o.state ? 0 : 1; slid = true; show(); if (onslide) onslide(); };
  host.append(wrap);
  return { slid: () => slid, state: () => o.state, set(st) { o.state = st; slid = true; show(); }, lock() { btn.disabled = true; } };
}

/* ---------- cards ---------- */
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const box = h('<div class="py-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1): draws or changes the picture and returns it, label, post, ans,
//      dp: the number of decimal places the prompt asks for (the digits typed must then match), exact: the value
//      before rounding, fb(v): feedback for one wrong value, hint: feedback for any other, win,
//      done(pic, p1): changes the picture once the answer is right, recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ans = makeAnswer(ctl, q.label, ctx, q.post);
  const want = q.dp == null ? String(q.ans) : q.ans.toFixed(q.dp);
  return Object.assign({
    pic,
    check() {
      const t = ans.text(), v = ans.value();
      if (t === null) { ans.mark('bad'); return NUM; }
      if (q.dp == null ? v === q.ans : t === want) return true;
      ans.mark('bad');
      if (q.dp != null && v === q.ans) return 'That is the right length. Write it with exactly ' + plural(q.dp, 'decimal place') + '.';
      if (q.dp != null && (t.split('.')[1] || '').length > q.dp && Math.abs(v - q.exact) < 0.006) return 'That is the right length, to more decimal places than the question asks for. Round it to ' + plural(q.dp, 'decimal place') + '.';
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { ans.set(want); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A one-choice card. q: { draw(stage, p1), items, right: the number of the right choice, fb: feedback for each choice, win, cls, done(pic) }
const chosen = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.cls) ch.wrap.classList.add(q.cls);
  return {
    check() { const s = ch.sel()[0]; if (s === q.right) return true; ch.mark(s, 'bad'); return q.fb[s]; },
    win: () => q.win,
    won() { ch.mark(q.right, 'good'); ch.lock(); if (q.done) q.done(pic, p1); },
    solve() { ch.set([q.right]); }
  };
};
const rt = n => mx('√' + n);

// the pictures, each drawn to scale from its numbers
// 1: shorter sides 3 cm and 4 cm on a dot grid
const G345 = c => ({ C: [3, 4], B: [7, 4], A: [3, 7], grid: [10, 11], k: 17, s: 1.12, sq: { a: '16 cm²', b: '9 cm²', c },
  say: 'A right-angled triangle on a grid of dots, with a square on each side. The squares on the two shorter sides are upright, with areas of 9 and 16 square centimetres. The square on the longest side is tilted, and its area is ' + (c[0] === '?' ? 'marked with a question mark' : c) });
// 2: shorter sides 2 cm and 3 cm on a dot grid
const G23 = c => ({ C: [2, 3], B: [5, 3], A: [2, 5], grid: [7, 8], k: 26, s: 1, sq: { a: '9 cm²', b: '4 cm²', c },
  say: 'A right-angled triangle on a grid of dots, with a square on each side. The squares on the two shorter sides are upright, with areas of 4 and 9 square centimetres. The square on the longest side is tilted, and its area is ' + (c[0] === '?' ? 'marked with a question mark' : c) });
// the square around a tilted square, with a triangle in each corner (Why? panels of 1 and 2)
const around = (a, b, k) => proofPic({ a, b, k, state: 0, tri: String(a * b / 2), mid: (a * a + b * b) + ' cm²',
  say: 'A ' + (a + b) + ' centimetre by ' + (a + b) + ' centimetre square around the tilted square. Each of its four corners is a right-angled triangle of ' + (a * b / 2) + ' square centimetres, and the tilted square in the middle is ' + (a * a + b * b) + ' square centimetres' });
// 3: shorter sides 3 and 6, with the hypotenuse flat along the bottom
const T3 = more(triFlat(6, 3), { k: 38, pad: [14, 16, 16, 16],
  names: { a: 'The longer sloping side, on the right', b: 'The shorter sloping side, on the left', c: 'The side along the bottom' },
  say: 'A right-angled triangle with its right angle at the top. Two sides slope down from the right angle, one twice as long as the other. The third side lies flat along the bottom' });
// 4: the bridge
const T4 = { C: [3, 4], B: [7, 4], A: [3, 7], k: 17, s: 1.1, sq: { a: 'b²', b: 'a²', c: 'c²' },
  say: 'A right-angled triangle with a square on each side. The squares on the two shorter sides are labelled a squared and b squared, and the square on the hypotenuse is labelled c squared' };
// 6: 5 cm and 12 cm
const T6 = c => more(triAt(12, 5, 0), { k: 15, s: 1.1, labs: { a: '12 cm', b: '5 cm', c },
  say: 'A right-angled triangle with shorter sides of 5 centimetres and 12 centimetres. Its hypotenuse is marked ' + c });
// 7: 20 m and 21 m, turned
const T7 = c => more(triAt(21, 20, 60), { k: 8, s: 1.1, pad: [26, 60, 26, 60], labs: { a: '21 m', b: '20 m', c },
  say: 'A right-angled triangle turned so that no side is level. Its shorter sides are 20 metres and 21 metres, and its hypotenuse is marked ' + (c[0] === '?' ? 'with a question mark' : c) });
// 8: 4 cm and 7 cm, turned the other way
const T8 = c => more(triAt(4, 7, 90), { k: 24, s: 1.05, labs: { a: '4 cm', b: '7 cm', c },
  say: 'A right-angled triangle with its right angle at the bottom right. Its shorter sides are 4 centimetres and 7 centimetres, and its hypotenuse is marked ' + (c[0] === '?' ? 'with a question mark' : c) });
// 10: 9 cm and 12 cm
const T10 = c => more(triAt(9, 12, 0), { k: 11, s: 1.1, labs: { a: '9 cm', b: '12 cm', c },
  say: 'A right-angled triangle with shorter sides of 9 centimetres and 12 centimetres. Its hypotenuse is marked ' + (c[0] === '?' ? 'with a question mark' : c) });
// 11: a park 240 m by 70 m with a path from corner to corner
const PARK = c => ({ C: [0, 0], B: [240, 0], A: [0, 70], rect: true, k: 1, s: 1.25, pad: [12, 14, 26, 56], off: { c: 13 }, labs: { a: '240 m', b: '70 m', c },
  say: 'A rectangular park 240 metres long and 70 metres wide. A straight path runs from one corner to the opposite corner. Its length is marked ' + (c[0] === '?' ? 'with a question mark' : c) });
// 12: two points on a dot grid
const GRID12 = (labs, c) => ({ C: [7, 1], B: [1, 1], A: [7, 6], grid: [8, 7], k: 24, s: 1.05, pad: [12, 30, 12, 12], labs: more(labs, { c }), off: { c: 11 },
  pts: [{ at: [1, 1], t: 'P', dx: -13, dy: 5 }, { at: [7, 6], t: 'Q', dx: 14, dy: 5 }],
  say: 'A grid of dots 1 unit apart. Point P is 1 across and 1 up. Point Q is 7 across and 6 up. A right-angled triangle is drawn with the line from P to Q as its longest side' + (c[0] === '?' ? '' : ', which is ' + c + ' long') });
// 14: a triangle with no right angle
const T14 = { C: [0, 0], B: [9, 0], A: [7 * Math.cos(70 * Math.PI / 180), 7 * Math.sin(70 * Math.PI / 180)], ra: false, ang: '70°', k: 17, s: 1.1, pad: [24, 46, 26, 50],
  labs: { a: '9 cm', b: '7 cm', c: '?' },
  say: 'A triangle with sides of 7 centimetres and 9 centimetres that meet at an angle of 70 degrees. Its third side is marked with a question mark. It has no right angle' };
// 15: 6 and 8
const T15 = more(triAt(8, 6, 0), { k: 15, labs: { a: '8', b: '6', c: '10' }, say: 'A right-angled triangle with shorter sides 6 and 8 and a hypotenuse of 10' });

const cards = [

/* 1 */ {
  prompt: 'This triangle has a right angle, and a square is drawn on each of its sides. The dots are 1 cm apart. What is the area of the tilted square?',
  sub: 'The pattern in these three squares lets a builder work out the length of a sloping beam without measuring it.',
  why: () => whyBox(around(3, 4, 22), 13, [
    'The tilted square fits inside a 7 cm by 7 cm square, which is ' + mx('7 × 7 = 49 cm²') + '. Each corner left over is a right-angled triangle of ' + mx('½ × 3 × 4 = 6 cm²') + '.',
    mx('49 − 4 × 6 = 49 − 24 = 25 cm²') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pythPic(G345('?'))),
    label: 'Area of the tilted square =', post: 'cm²', ans: 25,
    fb: v => v === 49 ? 'That is the 7 cm by 7 cm square around the tilted square. Its four corners are triangles that are not part of the tilted square.'
      : v === 24 ? 'That is the four triangles in the corners of the square around the tilted square. Take them away from that square.'
      : v === 7 ? '7 is ' + mx('3 + 4') + ', the two shorter sides added. The question asks for an area, and the tilted square is bigger than the 16 cm² square.'
      : v === 12 ? '12 is ' + mx('3 × 4') + ', the area of a 3 cm by 4 cm rectangle. The tilted square is bigger than the 16 cm² square.'
      : v === 5 ? 'The question asks for the area of the tilted square, and it is bigger than the 16 cm² square beside it.'
      : v === 9 || v === 16 ? 'That is one of the two upright squares. The tilted square is bigger than both of them.' : '',
    hint: 'Picture a 7 cm by 7 cm square drawn around the tilted square. Its four corners are right-angled triangles with sides of 3 cm and 4 cm. Take their areas away.',
    win: '25 cm². The 7 cm by 7 cm square around it is 49 cm², and the four triangles in its corners take away ' + mx('4 × 6 = 24 cm²') + '.',
    done: pic => pic.update(pythPic(G345('25 cm²')))
  })
},

/* 2 */ {
  prompt: 'Here is a different triangle with a right angle. Its two shorter sides are 2 cm and 3 cm. What is the area of the tilted square this time?',
  why: () => whyBox(around(2, 3, 30), 13, [
    'The tilted square fits inside a 5 cm by 5 cm square, which is 25 cm². Each corner left over is a triangle of ' + mx('½ × 2 × 3 = 3 cm²') + '.',
    mx('25 − 4 × 3 = 25 − 12 = 13 cm²') + '. Its side is not a whole number of centimetres, because 13 is not a square number.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pythPic(G23('?'))),
    label: 'Area of the tilted square =', post: 'cm²', ans: 13,
    fb: v => v === 25 ? 'That is the 5 cm by 5 cm square around the tilted square. Its four corners are triangles that are not part of the tilted square.'
      : v === 12 ? 'That is the four triangles in the corners of the square around the tilted square. Take them away from that square.'
      : v === 5 ? '5 is ' + mx('2 + 3') + ', the two shorter sides added. The tilted square is bigger than the 9 cm² square.'
      : v === 6 ? '6 is ' + mx('2 × 3') + ', the area of a 2 cm by 3 cm rectangle. The tilted square is bigger than the 9 cm² square.'
      : v === 4 || v === 9 ? 'That is one of the two upright squares. The tilted square is bigger than both of them.' : '',
    hint: 'Picture a 5 cm by 5 cm square drawn around the tilted square. Its four corners are right-angled triangles with sides of 2 cm and 3 cm. Take their areas away.',
    win: '13 cm²: the 5 cm by 5 cm square around it is 25 cm², and the four corner triangles take away ' + mx('4 × 3 = 12 cm²') + '.',
    done: pic => pic.update(pythPic(G23('13 cm²'))),
    recap: 'The tilted square has an area of 13 cm².'
  }),
  then: {
    prompt: 'Compare the three areas. The two smaller squares together are … the tilted square.',
    why: () => whyBox(pythPic(more(G23('13 cm²'), { s: 0.85 })), 10, [
      mx('4 + 9 = 13') + ': the two smaller squares together have the same area as the tilted square.',
      'It was the same for the first triangle: ' + mx('9 + 16 = 25') + '.'
    ]),
    build: chosen({
      draw: (stage, p1) => p1.pic,
      items: ['less than', 'equal to', 'more than'], right: 1, cls: 'py-three-c',
      fb: ['Add the areas of the two smaller squares, then compare the total with the area you found for the tilted square.', '',
        'Add the areas of the two smaller squares, then compare the total with the area you found for the tilted square.'],
      win: 'Equal: ' + mx('4 + 9 = 13') + '. It was the same for the first triangle, where ' + mx('9 + 16 = 25') + '.'
    })
  }
},

/* 3 */ {
  prompt: 'The longest side of a right-angled triangle is called its hypotenuse. Tap the hypotenuse of this triangle.',
  why: () => whyBox(rightTri(more(T3, { k: 26, pad: [14, 16, 26, 16], labs: { c: 'hypotenuse' }, sel: 'c' })), 12, [
    'The two sloping sides meet at the right angle. The hypotenuse is the third side, opposite the right angle, and it is the longest.',
    'It can lie flat, stand upright or slope. Find the right angle first, then look across the triangle from it.'
  ]),
  build(stage, ctl, ctx) {
    const tri = makeTri(stage, T3, ctx);
    return {
      check() {
        const s = tri.sel();
        if (s === 'c') return true;
        tri.mark('bad');
        return s === 'a' ? 'That side is long and it slopes, but it is one of the two sides that make the right angle. The hypotenuse does not touch the right angle.'
          : 'That side slopes, but it is one of the two sides that make the right angle, and it is the shortest side. The hypotenuse does not touch the right angle.';
      },
      win: () => 'The side along the bottom is the hypotenuse. It is opposite the right angle and it is the longest side, even though it does not slope.',
      won() { tri.mark('good'); tri.lock(); },
      solve() { tri.set('c'); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'In a right-angled triangle, the square on the <b>hypotenuse</b> equals the sum of the squares on the other two sides: ' + mx('a² + b² = c²') + '.',
  sub: 'This is <b>Pythagoras’ theorem</b>. The hypotenuse, c, is the side opposite the right angle; a and b are the two shorter sides.',
  show(stage) { stage.append(h(pythPic(T4))); }
},

/* 5 */ {
  prompt: 'Four copies of one right-angled triangle sit inside a large square. Each has shorter sides a and b and hypotenuse c. Slide the triangles. What happens to the area of the empty space?',
  why: () => whyBox('<div class="py-two">' + proofPic({ a: 3, b: 5, k: 11, state: 0, letters: true, say: 'The four triangles in the corners, leaving one tilted square, c squared' }) +
    proofPic({ a: 3, b: 5, k: 11, state: 1, letters: true, say: 'The four triangles as two rectangles, leaving two squares, a squared and b squared' }) + '</div>', 17, [
    'The large square does not change, and the same four triangles are inside it both times. So the space left over has the same area.',
    'First that space is the square on the hypotenuse, ' + mx('c²') + '. After the slide it is the squares on the two shorter sides, ' + mx('a² + b²') + '. So ' + mx('c² = a² + b²') + ', for any right-angled triangle.'
  ]),
  build(stage, ctl, ctx) {
    let ch = null;
    const pf = makeSlideProof(stage, { a: 3, b: 5, k: 19 }, () => ctx.touch(!!ch && ch.sel().length > 0));
    ch = makeChoices(ctl, ['It gets larger', 'It gets smaller', 'It stays the same, so ' + mx('c² = a² + b²')], { touch: r => ctx.touch(r && pf.slid()), submit: ctx.submit });
    ch.wrap.classList.add('py-three-c');
    const same = 'The large square has not changed, and the same four triangles are still inside it. What does that say about the space that is left?';
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        return s === 0 ? 'Two squares can look like more than one. ' + same : 'The two squares can look smaller than the tilted one. ' + same;
      },
      win: () => 'It stays the same. The tilted square, ' + mx('c²') + ', has the same area as the two upright squares together, ' + mx('a² + b²') + '.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { pf.set(1); ch.set([2]); }
    };
  }
},

/* 6 */ {
  prompt: 'The two shorter sides of this right-angled triangle are 5 cm and 12 cm. What is c², the area of the square on its hypotenuse?',
  why: () => whyBox(rightTri(more(T6('c'), { s: 0.9 })), 15, [
    mx('a² + b² = c²') + ', so square each shorter side and add.',
    mx('5² + 12² = 25 + 144 = 169') + ', so c² is 169 cm².'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(T6('c'))),
    label: 'c² =', post: 'cm²', ans: 169,
    fb: v => v === 17 ? '17 is ' + mx('5 + 12') + '. The theorem adds the squares on the sides, not the sides: square each side first.'
      : v === 289 ? 'That adds the sides and then squares: ' + mx('17²') + '. Square each side first, then add the two squares.'
      : v === 60 ? '60 is ' + mx('5 × 12') + '. Each side is multiplied by itself, not by the other side.'
      : v === 34 ? 'That doubles each side. Squaring a number multiplies it by itself: 5² is ' + mx('5 × 5') + '.'
      : v === 13 ? 'That is a length. This part asks for c², which is an area: the two smaller squares added together.'
      : v === 119 ? 'That subtracts the squares. The square on the hypotenuse is the two smaller squares added together.' : '',
    hint: 'Square each of the shorter sides, then add the two squares.',
    win: mx('5² + 12² = 25 + 144 = 169') + ', so c² is 169 cm².',
    recap: 'The square on the hypotenuse has an area of 169 cm².'
  }),
  then: {
    prompt: 'So how long is the hypotenuse?',
    why: () => whyBox(rightTri(more(T6('13 cm'), { s: 0.9 })), 15, [
      'c² is 169, so c is the number that multiplies by itself to make 169: its square root.',
      rt(169) + mx(' = 13') + ', because ' + mx('13 × 13 = 169') + '. The hypotenuse is 13 cm: longer than 12 cm, and shorter than ' + mx('5 + 12 = 17 cm') + '.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'c =', post: 'cm', ans: 13,
      fb: v => v === 169 ? '169 is c², the area of the square on the hypotenuse. The hypotenuse is the side of that square: which number multiplied by itself makes 169?'
        : v === 84.5 ? 'That halves 169. Undoing a square is not halving: look for the number that multiplied by itself makes 169.'
        : v === 17 ? '17 is ' + mx('5 + 12') + '. Check it: ' + mx('17 × 17') + ' is 289, not 169. The hypotenuse is shorter than the two sides put end to end.' : '',
      hint: 'The square on the hypotenuse is 169 cm². The hypotenuse is the side of that square: which number multiplied by itself makes 169?',
      win: rt(169) + mx(' = 13') + ', so the hypotenuse is 13 cm. It is longer than 12 cm and shorter than ' + mx('5 + 12 = 17 cm') + '.',
      done: pic => pic.update(rightTri(T6('13 cm')))
    })
  }
},

/* 7 */ {
  prompt: 'Use Pythagoras’ theorem to find the length of the hypotenuse of this triangle.',
  why: () => whyBox(rightTri(more(T7('29 m'), { k: 6, s: 1 })), 15, [
    'The right angle is between the 20 m and 21 m sides, so the third side is the hypotenuse: ' + mx('20² + 21² = 400 + 441 = 841') + '.',
    rt(841) + mx(' = 29') + ', because ' + mx('29 × 29 = 841') + '. The hypotenuse is 29 m.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(T7('? m'))),
    label: 'Hypotenuse =', post: 'm', ans: 29,
    fb: v => v === 41 ? '41 is ' + mx('20 + 21') + '. The hypotenuse is a straight line, so it is shorter than the two sides put end to end. Square each side, add, then take the square root.'
      : v === 841 ? '841 is the square on the hypotenuse. The hypotenuse is the side of that square.'
      : v === 420.5 ? 'That halves 841. Undoing a square is not halving: look for the number that multiplied by itself makes 841.'
      : v === 420 ? '420 is ' + mx('20 × 21') + '. Each side is multiplied by itself, and then the two squares are added.'
      : v === 6.4 ? 'That subtracts the squares. The square on the hypotenuse is the two smaller squares added together.' : '',
    hint: 'Square the two shorter sides and add them. The hypotenuse is the square root of the total.',
    win: mx('20² + 21² = 400 + 441 = 841') + ', and ' + rt(841) + mx(' = 29') + '. The hypotenuse is 29 m.',
    done: pic => pic.update(rightTri(T7('29 m')))
  })
},

/* 8 */ {
  prompt: 'Find the length of the hypotenuse of this triangle, to one decimal place.',
  sub: 'This time the square root is not a whole number, so use a calculator.',
  why: () => whyBox(rightTri(more(T8('8.1 cm'), { k: 18, s: 1 })), 12, [
    mx('4² + 7² = 16 + 49 = 65') + ', and 65 is not a square number.',
    rt(65) + mx(' = 8.06…') + ', which is 8.1 cm to one decimal place. It is a little more than 8, because ' + mx('8² = 64') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(T8('? cm'))),
    label: 'Hypotenuse =', post: 'cm', ans: 8.1, dp: 1, exact: Math.sqrt(65),
    fb: v => v === 11 ? '11 is ' + mx('4 + 7') + '. The hypotenuse is shorter than the two sides put end to end. Square each side, add, then take the square root.'
      : v === 65 ? '65 is the square on the hypotenuse. The hypotenuse is the side of that square, so take the square root.'
      : v === 32.5 ? 'That halves 65. Undoing a square is not halving: use the square root key.'
      : v === 8 ? mx('8 × 8') + ' is 64, not 65, so the hypotenuse is not exactly 8 cm. Find the square root of 65 on a calculator and round it to one decimal place.'
      : v === 28 ? '28 is ' + mx('4 × 7') + '. Each side is multiplied by itself, and then the two squares are added.'
      : v === 5.7 || v === 33 ? 'That subtracts the squares. The square on the hypotenuse is the two smaller squares added together.' : '',
    hint: 'Square the two shorter sides and add them. Then take the square root of the total and round it to one decimal place.',
    win: mx('4² + 7² = 65') + ', and ' + rt(65) + mx(' = 8.06…') + ', which is 8.1 cm to one decimal place.',
    done: pic => pic.update(rightTri(T8('8.1 cm')))
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'To find a hypotenuse: square the two shorter sides, add, then take the <b>square root</b>.',
  sub: 'The hypotenuse is the longest side. Check that your answer is longer than each of the other two sides and shorter than their sum.',
  show(stage) { stage.append(h('<div class="py-col">' + rightTri(more(T6('13 cm'), { s: 0.95 })) + '<p class="py-eq">' + mx('5² + 12² = 169') + ', and ' + rt(169) + mx(' = 13') + '</p></div>')); }
},

/* 10 */ {
  prompt: 'The two shorter sides of a right-angled triangle are 9 cm and 12 cm. Which of these could be the length of its hypotenuse?',
  why: () => whyBox(rightTri(more(T10('15 cm'), { s: 0.9 })), 11, [
    'The hypotenuse is the longest side, so it is more than 12 cm. It is a straight line between the ends of the other two sides, so it is less than ' + mx('9 + 12 = 21 cm') + '.',
    'Only 15 cm is between them, and it fits: ' + mx('9² + 12² = 81 + 144 = 225') + ', and ' + mx('15² = 225') + '.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, rightTri(T10('?'))),
    items: [mx('10 cm'), mx('15 cm'), mx('21 cm')], right: 1, cls: 'py-three-c',
    fb: ['The hypotenuse is the longest side of a right-angled triangle. Compare 10 cm with the other two sides.', '',
      '21 is ' + mx('9 + 12') + '. A side that long would have to lie flat along the other two, with no triangle left. The hypotenuse is a straight line, so it is shorter than that.'],
    win: '15 cm. It is longer than 12 cm and shorter than ' + mx('9 + 12 = 21 cm') + ', and ' + mx('9² + 12² = 225 = 15²') + '.',
    done: pic => pic.update(rightTri(T10('15 cm')))
  })
},

/* 11 */ {
  prompt: 'A rectangular park is 240 m long and 70 m wide. A straight path runs from one corner to the opposite corner. How long is the path?',
  why: () => whyBox(triPic(more(PARK('250 m'), { s: 0.95 })), 18, [
    'The path is the hypotenuse of a right-angled triangle whose shorter sides are two sides of the park: ' + mx('240² + 70² = 57,600 + 4,900 = 62,500') + '.',
    rt('62,500') + mx(' = 250') + ', so the path is 250 m long. Walking along two sides is ' + mx('240 + 70 = 310 m') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, triPic(PARK('? m'))),
    label: 'Length of the path =', post: 'm', ans: 250,
    fb: v => v === 310 ? '310 m is the walk along two sides of the park. The path cuts straight across, so it is shorter. It is the hypotenuse of a right-angled triangle.'
      : v === 62500 ? '62,500 is the square on the path. The path is the side of that square, so take the square root.'
      : v === 31250 ? 'That halves 62,500. Undoing a square is not halving: use the square root key.'
      : v === 16800 ? 'That is ' + mx('240 × 70') + ', the area of the park. Square each side, add the squares, then take the square root.'
      : v === 229.6 || v === 230 || v === 52700 ? 'That subtracts the squares. The path is the hypotenuse, so the two squares are added.' : '',
    hint: 'The path and two sides of the park make a right-angled triangle, and the path is its hypotenuse. Square 240 and 70, add, then take the square root.',
    win: mx('240² + 70² = 62,500') + ', and ' + rt('62,500') + mx(' = 250') + '. The path is 250 m, which is 60 m shorter than walking along two sides (310 m).',
    done: pic => pic.update(triPic(PARK('250 m')))
  })
},

/* 12 */ {
  prompt: 'The dots are 1 unit apart. How far is it in a straight line from P to Q? Give your answer to one decimal place.',
  why: () => whyBox(triPic(more(GRID12({ a: '6', b: '5' }, '7.8'), { k: 20, s: 1 })), 12, [
    'Count along the two shorter sides of the triangle: 6 units across and 5 units up.',
    mx('6² + 5² = 36 + 25 = 61') + ', and ' + rt(61) + mx(' = 7.81…') + ', which is 7.8 units to one decimal place.'
  ]),
  build: typed({
    draw: stage => makePic(stage, triPic(GRID12({}, '?'))),
    label: 'Distance from P to Q =', post: 'units', ans: 7.8, dp: 1, exact: Math.sqrt(61),
    fb: v => v === 11 ? '11 is ' + mx('6 + 5') + ', the distance going across and then up. The straight line is shorter: it is the hypotenuse of the triangle.'
      : v === 61 ? '61 is the square on the line from P to Q. The distance is the side of that square, so take the square root.'
      : v === 30.5 ? 'That halves 61. Undoing a square is not halving: use the square root key.'
      : v === 8 ? mx('8 × 8') + ' is 64, not 61, so the distance is not 8 units. Find the square root of 61 on a calculator and round it to one decimal place.'
      : v === 6 || v === 5 ? 'That is one of the two shorter sides of the triangle. The line from P to Q is the hypotenuse, so it is longer than both.'
      : v === 7 ? 'A sloping line cannot be measured by counting dots. Count the gaps along the two shorter sides of the triangle, then use the theorem and round to one decimal place.'
      : v === 3.3 ? 'That subtracts the squares. The line from P to Q is the hypotenuse, so the two squares are added.' : '',
    hint: 'Count how far the triangle goes across and how far it goes up. Those are its two shorter sides: square them, add, and take the square root.',
    win: 'The triangle is 6 across and 5 up. ' + mx('6² + 5² = 61') + ', and ' + rt(61) + mx(' = 7.81…') + ', which is 7.8 units to one decimal place.',
    done: pic => pic.update(triPic(GRID12({ a: '6', b: '5' }, '7.8')))
  })
},

/* 13 */ {
  prompt: 'The theorem is named after Pythagoras, a Greek mathematician who lived about 500 BCE. Which statement about its history is true?',
  why: () => whyBox(pythPic(more(G345('25'), { grid: null, k: 14, s: 1, sq: { a: '16', b: '9', c: '25' }, say: 'A right-angled triangle with sides 3, 4 and 5, and a square on each side. The squares have areas of 9, 16 and 25' })), 10, [
    'A clay tablet from Mesopotamia (Plimpton 322, about 1800 BCE) lists whole-number side lengths that fit the relationship. Indian texts (the Sulbasutras, about 800 to 500 BCE) state it for building altars.',
    'A Chinese text (the Zhoubi Suanjing) proves the 3, 4, 5 case with a diagram. Greek mathematicians, including Pythagoras (about 500 BCE) and Euclid (about 300 BCE), gave proofs.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: ['It was known in Mesopotamia, India and China, as well as in Greece.', 'Pythagoras was the first person to use it.', 'It was first found in the 1600s.'], right: 0,
    fb: ['', 'A clay tablet from Mesopotamia, made about 1800 BCE, lists whole-number side lengths that fit the relationship. How long before Pythagoras is that?',
      'Pythagoras lived about 500 BCE, which is more than 2000 years before the 1600s, and the relationship was in use before him.'],
    win: 'The relationship was used long before Pythagoras: on a clay tablet from Mesopotamia (about 1800 BCE), in Indian texts on building altars (about 800 to 500 BCE) and in a Chinese text that proves the 3, 4, 5 case.'
  })
},

/* 14 */ {
  prompt: 'This triangle has no right angle. Two of its sides are 7 cm and 9 cm. Can ' + mx('a² + b² = c²') + ' give the length of its third side?',
  why: () => whyBox(triPic(more(T14, { s: 0.9, labs: { a: '9 cm', b: '7 cm', c: '9.3 cm' } })), 13, [
    'The theorem comes from the squares on the sides of a right-angled triangle. With a right angle between these sides, the third side would be ' + rt(130) + ', about 11.4 cm.',
    'Here the angle is 70°, so the two sides close in and the third side is shorter: about 9.3 cm when measured.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, triPic(T14)),
    items: ['Yes', 'Yes, if c is the longest side', 'No, the theorem is only for right-angled triangles'], right: 2, cls: 'py-three-c',
    fb: ['The squares on the sides only add up this way when two sides meet at a right angle. Look at the angle between the 7 cm and 9 cm sides.',
      'Calling the longest side c is not enough. The squares on the sides only add up this way when the other two sides meet at a right angle. Look at the angle between them.', ''],
    win: 'No. Pythagoras’ theorem needs a right angle. These sides meet at 70°, so the third side is shorter than ' + rt(130) + ' cm.'
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(rightTri(more(T15, { pad: [24, 40, 26, 30] })), 11, [
    mx('6² + 8² = 36 + 64 = 100') + ', and ' + rt(100) + mx(' = 10') + '. The hypotenuse is 10, not ' + mx('6 + 8 = 14') + '.',
    'If ' + mx('a² + b²') + ' is 50, then c² is 50 and c is ' + rt(50) + ', which is about 7.1.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“The hypotenuse of a right-angled triangle with shorter sides 6 and 8 is 14.”', agree: false,
        hint: '14 is the two sides put end to end. Is a straight line between their ends that long?', why: mx('6² + 8² = 100') + ', and ' + rt(100) + mx(' = 10') + '. The sides are squared before they are added.' },
      { who: who[1], say: '“The hypotenuse is always opposite the right angle.”', agree: true,
        hint: 'Which side of a right-angled triangle does not touch the right angle?', why: 'It is the one side that does not touch the right angle, and it is the longest side.' },
      { who: who[2], say: '“If ' + mx('a² + b²') + ' is 50, then c is 50.”', agree: false,
        hint: mx('a² + b²') + ' gives the square on the hypotenuse. Is that the same as the hypotenuse?', why: 'c² is 50, so c is ' + rt(50) + ', which is about 7.1.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. Ava added the sides without squaring them, and Cam stopped at c² without taking the square root.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Squares on the sides'], [4, 'Finding the hypotenuse'], [9, 'Using it']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'In a right-angled triangle, the squares on the two shorter sides add up to the square on the hypotenuse.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + triSvg(more(o, { labs: {}, pad: [3, 3, 3, 3], say: '' }), false) + '</span>';
  const word = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(more(triFlat(6, 3), { k: 10, sel: 'c' })) + '<span>The hypotenuse is opposite the right angle and is the longest side.</span></li>' +
    '<li>' + art({ C: [3, 4], B: [7, 4], A: [3, 7], k: 5, sq: { a: '', b: '', c: '' } }) + '<span>' + mx('a² + b² = c²') + ': the two smaller squares together equal the square on the hypotenuse.</span></li>' +
    '<li>' + word('√') + '<span>To find the hypotenuse: square, add, then take the square root.</span></li>' +
    '<li>' + art({ C: [0, 0], B: [9, 0], A: [2.4, 6.6], ra: false, k: 5 }) + '<span>The theorem is only for right-angled triangles.</span></li></ul>'));
}
