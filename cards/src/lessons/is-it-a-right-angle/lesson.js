// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['Pythagorean triple', 'hypotenuse', 'Pythagoras’ theorem', 'acute angle', 'obtuse angle'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ra-box">' +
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
const whyBox = (pic, width, lines) => '<div class="ra-wy"><div class="ra-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ra-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
//      rect: true draws the rectangle that has AB as its diagonal (a screen with its diagonal; the diagonal is
//          blue only when its label starts with ?),
//      ext: n draws a wall and the ground: the two sides from C, each carried on n units past its end,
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
  const ext = o.ext ? [o.A, o.B].map(p => add2(p, unit2(sub2(p, o.C)).map(z => z * o.ext))) : [];
  all = all.concat(ext);
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { k, pad, sides, squares, D, ext, W: pad[3] + (x1 - x0) * k + pad[1], H: pad[0] + (y1 - y0) * k + pad[2],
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
  if (o.rect) s += '<polygon class="ra-rect" points="' + pg([o.C, o.B, g.D, o.A]) + '"/>';
  Object.keys(g.squares).forEach(key => { s += '<polygon class="ra-sq' + (blue(sq[key]) ? ' q' : '') + '" points="' + pg(g.squares[key]) + '"/>'; });
  if (!o.rect) s += '<polygon class="ra-tri" points="' + pg([o.A, o.B, o.C]) + '"/>';
  g.ext.forEach(p => { const z = P(p), c0 = P(o.C); s += '<line class="ra-wall" x1="' + n1(c0[0]) + '" y1="' + n1(c0[1]) + '" x2="' + n1(z[0]) + '" y2="' + n1(z[1]) + '"/>'; });
  const c = P(o.C);
  const back = s; s = '';
  if (o.ra !== false) {
    const u = unit2(sub2(P(o.A), c)), v = unit2(sub2(P(o.B), c)), m = 10;
    s += '<path class="ra-ra" d="M' + n1(c[0] + u[0] * m) + ' ' + n1(c[1] + u[1] * m) + 'L' + n1(c[0] + (u[0] + v[0]) * m) + ' ' + n1(c[1] + (u[1] + v[1]) * m) + 'L' + n1(c[0] + v[0] * m) + ' ' + n1(c[1] + v[1] * m) + '"/>';
  }
  if (o.ang) {
    const u = unit2(sub2(P(o.B), c)), v = unit2(sub2(P(o.A), c)), r = 20, w = unit2(add2(u, v));
    s += '<path class="ra-ra" d="M' + n1(c[0] + u[0] * r) + ' ' + n1(c[1] + u[1] * r) + 'A' + r + ' ' + r + ' 0 0 0 ' + n1(c[0] + v[0] * r) + ' ' + n1(c[1] + v[1] * r) + '"/>' +
      '<text class="ra-l" x="' + n1(c[0] + w[0] * 40) + '" y="' + n1(c[1] + w[1] * 40 + 6) + '" text-anchor="middle">' + o.ang + '</text>';
    room(c[0] + w[0] * 40, c[1] + w[1] * 40 + 6, 'middle', o.ang);
  }
  Object.keys(g.sides).forEach(key => {
    const a = P(g.sides[key][0]), b = P(g.sides[key][1]), r = P(g.sides[key][2]), on = o.sel === key;
    const isBlue = on || blue(labs[key] || '');
    if (isBlue || (o.rect && key === 'c')) s += '<line class="' + (isBlue ? 'ra-side' : 'ra-diag') + (on ? ' sel' : '') + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
    if (labs[key] != null) {
      // beside the side, on the side away from the opposite corner
      const d = unit2(sub2(b, a)); let n = [d[1], -d[0]];
      if (n[0] * (r[0] - a[0]) + n[1] * (r[1] - a[1]) > 0) n = [-n[0], -n[1]];
      const m = off[key] == null ? 9 : off[key], x = (a[0] + b[0]) / 2 + n[0] * m, y = (a[1] + b[1]) / 2 + n[1] * m + (n[1] > 0.5 ? 14 : n[1] < -0.5 ? -2 : 6);
      const anchor = n[0] > 0.4 ? 'start' : n[0] < -0.4 ? 'end' : 'middle';
      s += '<text class="ra-l' + (blue(labs[key]) ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + labs[key] + '</text>';
      room(x, y, anchor, labs[key]);
    }
    if (live && o.tap) hits += '<line class="ra-hit" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '" data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + ((o.names || {})[key] || 'A side') + '"/>';
  });
  Object.keys(g.squares).forEach(key => {
    if (!sq[key]) return;
    const q = g.squares[key].map(P), x = (q[0][0] + q[2][0]) / 2, y = (q[0][1] + q[2][1]) / 2;
    s += '<text class="ra-al' + (blue(sq[key]) ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y + 5.5) + '" text-anchor="middle">' + sq[key] + '</text>';
    room(x, y + 5.5, 'middle', sq[key]);
  });
  (o.pts || []).forEach(p => {
    const z = P(p.at);
    s += '<circle class="ra-pt" cx="' + n1(z[0]) + '" cy="' + n1(z[1]) + '" r="4.5"/><text class="ra-l" x="' + n1(z[0] + (p.dx || 0)) + '" y="' + n1(z[1] + (p.dy || 0)) + '" text-anchor="middle">' + p.t + '</text>';
    room(z[0] + (p.dx || 0), z[1] + (p.dy || 0), 'middle', p.t);
  });
  let dots = '';
  if (o.grid) for (let y = 0; y <= o.grid[1]; y++) for (let x = 0; x <= o.grid[0]; x++) {
    const p = P([x, y]);
    if (!boxes.some(b => p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3])) dots += '<circle class="ra-dot" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="1.9"/>';
  }
  s = back + dots + s;
  return '<svg class="ra-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A right-angled triangle') + '">' + s + hits + '</svg>';
}
const triWidth = o => 'width:min(100%,' + (triGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const triPic = o => '<div class="ra-pic" style="' + triWidth(o) + '">' + triSvg(o, false) + '</div>';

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
  const box = h('<div class="ra-pic" style="' + triWidth(o) + '"></div>');
  let locked = false;
  const draw = focus => {
    box.innerHTML = triSvg(o, !locked);
    if (focus) { const el = box.querySelector('.ra-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  };
  const pick = (key, byKey) => { if (locked) return; o.sel = key; box.classList.remove('bad', 'good'); draw(byKey ? key : null); ctx.touch(true); };
  box.addEventListener('click', e => { const el = e.target.closest('.ra-hit'); if (el) pick(el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ra-hit');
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

/* ---------- cards ---------- */
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const box = h('<div class="ra-hold">' + html + '</div>');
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
      if (q.dp != null && v === q.ans) return 'That is the right number. Write it with exactly ' + plural(q.dp, 'decimal place') + '.';
      if (q.dp != null && (t.split('.')[1] || '').length > q.dp && Math.abs(v - q.exact) < 0.006) return 'That is the right number, to more decimal places than the question asks for. Round it to ' + plural(q.dp, 'decimal place') + '.';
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
const fmt = x => String(+(+x).toFixed(2));
const near = (v, x) => Math.abs(v - x) < 0.06;

// One choice in each row. rows: [question], opts: [label]; picks() is the choice made in each row (null for none).
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null), list = h('<div class="ra-pk list"></div>');
  const all = rows.map((q, i) => {
    const r = h('<div class="ra-pk-row"><p>' + q + '</p><div class="ra-opts" role="group" aria-label="' + q.replace(/<[^>]*>/g, '') + '"></div></div>');
    const btns = opts.map((label, j) => {
      const b = h('<button type="button" class="ra-opt" aria-pressed="false">' + label + '</button>');
      b.onclick = () => { pick[i] = j; paint(i); ctx.touch(pick.every(p => p !== null)); };
      $('.ra-opts', r).append(b);
      return b;
    });
    list.append(r);
    return btns;
  });
  function paint(i) { all[i].forEach((b, j) => { b.setAttribute('aria-pressed', pick[i] === j); b.classList.remove('bad', 'good'); }); }
  host.append(list);
  return {
    picks: () => pick.slice(),
    mark: (i, c) => { if (pick[i] !== null) all[i][pick[i]].classList.add(c); },
    set: arr => arr.forEach((j, i) => { pick[i] = j; paint(i); }),
    lock: () => all.forEach(btns => btns.forEach(b => { b.disabled = true; }))
  };
}

/* ---------- two sides that open and close ---------- */
// openSvg(o, deg): two sides of fixed length, a (level, from the corner to the right) and b, joined at a corner and
// opened to deg degrees. The third side joins their ends and is blue. Drawn to scale; the frame of the picture is
// the same at every angle from 30 to 150 degrees, so nothing jumps as the corner moves.
// o: { a, b: the lengths, k: pixels to a unit, unit: 'cm',
//      show: { c: the length of the third side is written beside it, to one decimal place },
//      mark: true draws the right-angle mark when the corner is at 90 degrees, bare: true leaves out every label }
const OPEN_PAD = [30, 64, 30, 50];
const thirdSide = (o, deg) => Math.sqrt(o.a * o.a + o.b * o.b - 2 * o.a * o.b * Math.cos(deg * Math.PI / 180));
const thirdSq = (o, deg) => +(o.a * o.a + o.b * o.b - 2 * o.a * o.b * Math.cos(deg * Math.PI / 180)).toFixed(1);
function openGeo(o) {
  const pad = o.bare ? [6, 6, 6, 6] : OPEN_PAD, left = o.b * Math.cos(Math.PI / 6), right = Math.max(o.a, left);
  return { pad, left, W: pad[3] + (left + right) * o.k + pad[1], H: pad[0] + o.b * o.k + pad[2] };
}
function openSvg(o, deg) {
  const g = openGeo(o), k = o.k, t = deg * Math.PI / 180, u = o.unit || 'cm', show = o.show || {};
  const P = p => [g.pad[3] + (g.left + p[0]) * k, g.pad[0] + (o.b - p[1]) * k];
  const C = P([0, 0]), B = P([o.a, 0]), A = P([o.b * Math.cos(t), o.b * Math.sin(t)]);
  const line = (cls, p, q) => '<line class="' + cls + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>';
  const txt = (cls, x, y, anchor, s) => '<text class="' + cls + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + s + '</text>';
  let s = '<polygon class="ra-fill" points="' + [A, B, C].map(z => n1(z[0]) + ',' + n1(z[1])).join(' ') + '"/>';
  if (o.mark && deg === 90) s += '<path class="ra-ra" d="M' + n1(C[0]) + ' ' + n1(C[1] - 11) + 'L' + n1(C[0] + 11) + ' ' + n1(C[1] - 11) + 'L' + n1(C[0] + 11) + ' ' + n1(C[1]) + '"/>';
  s += line('ra-side', A, B) + line('ra-arm', C, B) + line('ra-arm', C, A) + '<circle class="ra-hinge" cx="' + n1(C[0]) + '" cy="' + n1(C[1]) + '" r="4.5"/>';
  if (!o.bare) {
    s += txt('ra-l', (C[0] + B[0]) / 2, C[1] + 22, 'middle', o.a + ' ' + u);
    // beside the moving side, on the side away from the third side
    const m = [(C[0] + A[0]) / 2, (C[1] + A[1]) / 2];
    s += txt('ra-l', m[0] - Math.sin(t) * 11, m[1] - Math.cos(t) * 11 + 5, 'end', o.b + ' ' + u);
    if (show.c) {
      const d = unit2(sub2(B, A)), mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      let n = [d[1], -d[0]];
      if (n[0] * (mid[0] - C[0]) + n[1] * (mid[1] - C[1]) < 0) n = [-n[0], -n[1]];
      s += txt('ra-l q', mid[0] + n[0] * 11, mid[1] + n[1] * 11 + (n[1] > 0.5 ? 12 : n[1] < -0.5 ? 0 : 5), 'start', thirdSide(o, deg).toFixed(1) + ' ' + u);
    }
  }
  return '<svg class="ra-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="img" aria-label="' + (o.say || ('Two sides, ' + o.a + ' and ' + o.b + ' ' + (u === 'cm' ? 'centimetres' : u) + ' long, joined at a corner. ' +
    (show.c ? 'The third side, which joins their ends, is ' + thirdSide(o, deg).toFixed(1) + ' ' + (u === 'cm' ? 'centimetres' : u) + ' long' : 'A third side joins their ends'))) + '">' + s + '</svg>';
}
const openPic = (o, deg) => '<div class="ra-pic" style="width:min(100%,' + (openGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)">' + openSvg(o, deg) + '</div>';
const openRead = (o, deg) => '<span class="q">' + mx('c² = ' + thirdSq(o, deg)) + '</span><span>' + mx('a² + b² = ' + (o.a * o.a + o.b * o.b)) + '</span>';
// makeOpen(host, o, ctx): openSvg on a card with a slider that opens and closes the corner in steps of 2 degrees, from
// o.min (30 if not given) to 150. o is as for openSvg, with start: the angle to begin at, and show: { c, sq }: with sq, the square of the
// third side (c²) and a² + b² are written under the picture, and they match at a right angle. onmove() is called
// after each move. deg() is the angle now; third() is the third side as shown (one decimal place); set(deg) moves
// the corner; update(more) redraws with changes (for example mark: true); lock() stops the slider.
function makeOpen(host, o, onmove) {
  o = more({ start: 60, min: 30, show: { c: true } }, o);
  let deg = o.start;
  const wrap = h('<div class="ra-open"><div class="ra-pic" style="width:min(100%,' + (openGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)"></div>' +
    (o.show.sq ? '<p class="ra-read" aria-live="polite"></p>' : '') +
    '<label class="ra-sl"><span>Close</span><input type="range" min="' + o.min + '" max="150" step="2" value="' + deg + '" aria-label="The angle between the two sides"><span>Open</span></label></div>');
  const pic = $('.ra-pic', wrap), read = $('.ra-read', wrap), inp = $('input', wrap);
  const draw = () => {
    pic.innerHTML = openSvg(o, deg);
    if (read) read.innerHTML = openRead(o, deg);
    inp.style.setProperty('--fill', ((deg - o.min) / (150 - o.min) * 100).toFixed(1) + '%');
    inp.setAttribute('aria-valuetext', o.show.c ? 'The third side is ' + thirdSide(o, deg).toFixed(1) : 'Angle ' + deg);
  };
  inp.addEventListener('input', () => { deg = +inp.value; draw(); if (onmove) onmove(); });
  draw();
  host.append(wrap);
  return {
    deg: () => deg,
    third: () => thirdSide(o, deg).toFixed(1),
    set(d) { deg = d; inp.value = d; draw(); },
    update(m) { Object.assign(o, m); draw(); },
    lock() { inp.disabled = true; }
  };
}

// A triangle from its three sides, with no right-angle mark: side a is along the bottom (CB), b is CA and c is AB.
const tri3 = (a, b, c) => { const cs = (a * a + b * b - c * c) / (2 * a * b); return { C: [0, 0], B: [a, 0], A: [b * cs, b * Math.sqrt(1 - cs * cs)], ra: false }; };

// the pictures, each drawn to scale from its numbers
const OPEN1 = { a: 4, b: 3, k: 34, start: 50, show: { c: true } };
const T345 = more(triAt(4, 3, 0), { k: 26, labs: { a: '4 cm', b: '3 cm', c: '5 cm' }, say: 'A right-angled triangle with sides of 3, 4 and 5 centimetres' });
const T2 = ra => more(triAt(24, 10, 0), { k: 8, s: 1.1, ra, labs: { a: '24 cm', b: '10 cm', c: '26 cm' },
  say: 'A triangle with sides of 10, 24 and 26 centimetres' + (ra ? '. The angle between the 10 and 24 centimetre sides is marked as a right angle' : '') });
const T3 = more(tri3(12, 8, 9), { k: 15, s: 1.1, labs: { a: '12 cm', b: '8 cm', c: '9 cm' }, say: 'A triangle with sides of 8, 9 and 12 centimetres. The angle opposite the 12 centimetre side looks close to a right angle' });
const T5 = more(triFlat(8, 15), { k: 13, s: 1.1, ra: false, pad: [26, 50, 28, 50], labs: { a: '8 cm', b: '15 cm', c: '17 cm' },
  names: { a: 'The 8 centimetre side', b: 'The 15 centimetre side', c: 'The 17 centimetre side, along the bottom' },
  say: 'A triangle with sides of 17, 8 and 15 centimetres. The 17 centimetre side is along the bottom' });
// the slider stops at 70 degrees, so that the third side is always the longest side (it is 8.2 cm there)
const OPEN7 = { a: 8, b: 6, k: 16, start: 90, min: 70, mark: true, show: { c: true, sq: true } };
const T8 = more(tri3(10, 5, 7), { k: 21, s: 1.1, pad: [24, 50, 26, 50], labs: { a: '10 cm', b: '5 cm', c: '7 cm' }, say: 'A wide, flat triangle with sides of 5, 7 and 10 centimetres. The angle opposite the 10 centimetre side is wide' });
const CORNER = q => more(triAt(2, 1.5, 0), { k: 70, s: 1, ext: 0.5, pad: [8, 40, 26, 62], labs: { a: '2 m', b: '1.5 m', c: q },
  say: 'Two walls meet at a corner. One mark is 1.5 metres from the corner along one wall and the other is 2 metres from it along the other wall. The straight line between the marks is ' + (q[0] === '?' ? 'marked with a question mark' : q) });
const T14 = ra => more(triFlat(21, 20), { k: 8, s: 1.1, ra, pad: [26, 50, 28, 50], labs: { a: '21 cm', b: '20 cm', c: '29 cm' },
  say: 'A triangle with sides of 29, 20 and 21 centimetres. The 29 centimetre side is along the bottom' + (ra ? ', and the angle opposite it is marked as a right angle' : '') });
const T15 = more(tri3(8, 5, 6), { k: 18, pad: [24, 40, 26, 40], labs: { a: '8', b: '5', c: '6' }, say: 'A triangle with sides 5, 6 and 8. The angle opposite the side of 8 is a little more than a right angle' });
const fig = (pic, cap) => '<figure>' + pic + '<figcaption>' + cap + '</figcaption></figure>';

const cards = [

/* 1 */ {
  prompt: 'Two sides, 3 cm and 4 cm long, are joined at a corner. Move the slider until the third side is exactly 5 cm long. What kind of angle have you made at the corner?',
  sub: 'Builders use a 3, 4, 5 triangle to set out a square corner. It is Pythagoras’ theorem used in reverse.',
  reset: false,
  why: () => whyBox(openPic(more(OPEN1, { k: 20, mark: true }), 90), 15.5, [
    mx('3² + 4² = 9 + 16 = 25') + ', and ' + mx('5² = 25') + '. The squares on the sides fit ' + mx('a² + b² = c²') + '.',
    'When the third side is shorter than 5 cm the corner is closed to less than a right angle. When it is longer, the corner is open wider. Only a right angle gives exactly 5 cm.'
  ]),
  build(stage, ctl, ctx) {
    let ch = null;
    const op = makeOpen(stage, OPEN1, () => ctx.touch(!!ch && ch.sel().length > 0));
    ch = makeChoices(ctl, ['Less than a right angle', 'A right angle', 'More than a right angle'], ctx);
    ch.wrap.classList.add('ra-three-c');
    return {
      check() {
        const s = ch.sel()[0];
        if (op.third() !== '5.0') { return 'The third side is ' + op.third() + ' cm long now. Move the slider until it is 5.0 cm, then look at the corner.'; }
        if (s === 1) return true;
        ch.mark(s, 'bad');
        return s === 0 ? 'Close the corner a little and watch: the third side gets shorter than 5 cm. Put it back to 5.0 cm and compare the corner with the corner of a page.'
          : 'Open the corner a little more and watch: the third side gets longer than 5 cm. Put it back to 5.0 cm and compare the corner with the corner of a page.';
      },
      win: () => 'A right angle. With sides of 3 cm and 4 cm, the third side is 5 cm only when the corner is square: ' + mx('3² + 4² = 25 = 5²') + '.',
      won() { ch.mark(1, 'good'); ch.lock(); op.update({ mark: true }); op.lock(); },
      solve() { op.set(90); ch.set([1]); }
    };
  }
},

/* 2 */ {
  prompt: 'A triangle has sides of 10 cm, 24 cm and 26 cm. Work out ' + mx('a² + b²') + ' for its two shorter sides.',
  why: () => whyBox(rightTri(more(T2(false), { k: 7, s: 1 })), 15, [
    'The two shorter sides are 10 cm and 24 cm.',
    mx('10² + 24² = 100 + 576 = 676') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(T2(false))),
    label: 'a² + b² =', ans: 676,
    fb: v => v === 34 ? '34 is ' + mx('10 + 24') + ', the two lengths added. Square each length first, then add the squares.'
      : v === 1156 ? 'That adds the lengths and then squares. Do it the other way round: square each length first, then add the squares.'
      : v === 68 ? 'That doubles each length. Squaring multiplies a number by itself: ' + mx('24²') + ' is ' + mx('24 × 24') + '.'
      : v === 240 ? '240 is ' + mx('10 × 24') + '. Each length is multiplied by itself, not by the other length.'
      : v === 776 || v === 1252 ? 'That uses the 26 cm side. The question asks for the two shorter sides; the longest side is kept to compare with.'
      : v === 476 ? 'That subtracts the squares. This time the two squares are added.'
      : v === 100 || v === 576 ? 'That is the square of one of the shorter sides. Add the squares of both.' : '',
    hint: 'The two shorter sides are 10 cm and 24 cm. Square each one, then add the two squares.',
    win: mx('10² + 24² = 100 + 576 = 676') + '.',
    recap: 'For the two shorter sides, ' + mx('a² + b² = 676') + '.'
  }),
  then: {
    prompt: 'The longest side is 26 cm. Is this triangle right-angled?',
    why: () => whyBox(rightTri(more(T2(true), { k: 7, s: 1 })), 15, [
      mx('26² = 676') + ', the same number as ' + mx('10² + 24²') + '.',
      'The squares fit ' + mx('a² + b² = c²') + ', so the triangle is right-angled. The right angle is opposite the longest side, which is the hypotenuse.'
    ]),
    build: chosen({
      draw: (stage, p1) => p1.pic,
      items: ['No, because ' + mx('26²') + ' is a different number', 'Yes, because ' + mx('26²') + ' is also 676'], right: 1,
      fb: ['Work out ' + mx('26 × 26') + ' and compare it with 676.', ''],
      win: 'Yes. ' + mx('26² = 676') + ', which equals ' + mx('10² + 24²') + ', so the angle opposite the 26 cm side is a right angle.',
      done: pic => pic.update(rightTri(T2(true)))
    })
  }
},

/* 3 */ {
  prompt: 'A triangle has sides of 8 cm, 9 cm and 12 cm. Is it right-angled?',
  why: () => whyBox(triPic(more(T3, { k: 12, s: 1, pad: RT_PAD })), 15, [
    mx('8² + 9² = 64 + 81 = 145') + ', and ' + mx('12² = 144') + '.',
    '145 and 144 are not equal, so there is no right angle. The angle opposite the 12 cm side is a little less than a right angle, too close to tell by eye.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, triPic(more(T3, { pad: RT_PAD }))),
    items: ['Yes: ' + mx('8² + 9²') + ' is 145 and ' + mx('12²') + ' is 144, which is close enough', 'It cannot be told from the side lengths',
      'No: ' + mx('8² + 9²') + ' is 145 and ' + mx('12²') + ' is 144, which are different'], right: 2,
    fb: ['Close is not equal. With sides of 3 cm and 4 cm, the third side was 5 cm only at a right angle. A slightly different angle gives a slightly different number.',
      'The three side lengths fix the shape of a triangle, so they do decide its angles. Compare ' + mx('8² + 9²') + ' with ' + mx('12²') + '.', ''],
    win: 'No. ' + mx('8² + 9² = 145') + ' and ' + mx('12² = 144') + '. They are close, but a right angle needs them to be equal.'
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'If ' + mx('a² + b² = c²') + ', with c the <b>longest side</b>, the triangle has a <b>right angle</b> opposite c.',
  sub: 'If the two numbers are not equal, the triangle has no right angle. This is Pythagoras’ theorem used in reverse.',
  show(stage) { stage.append(h('<div class="ra-col">' + rightTri(more(T2(true), { s: 0.95 })) + '<p class="ra-eq">' + mx('10² + 24² = 676') + ' and ' + mx('26² = 676') + '</p></div>')); }
},

/* 5 */ {
  prompt: 'A triangle has sides of 17 cm, 8 cm and 15 cm. To test it with ' + mx('a² + b² = c²') + ', which side must be c? Tap it.',
  why: () => whyBox(rightTri(more(T5, { k: 10, s: 1, ra: true, sel: 'c' })), 15, [
    'c is the longest side, 17 cm, wherever it is written in the list: ' + mx('8² + 15² = 64 + 225 = 289') + ', and ' + mx('17² = 289') + ', so this triangle is right-angled.',
    'With 15 as c the test fails: ' + mx('17² + 8² = 353') + ', which is not ' + mx('15² = 225') + '.'
  ]),
  build(stage, ctl, ctx) {
    const tri = makeTri(stage, T5, ctx);
    return {
      check() {
        const s = tri.sel();
        if (s === 'c') return true;
        tri.mark('bad');
        return s === 'b' ? '15 cm is the last length in the list, but the order the sides are written in does not matter. If this triangle has a right angle, which side would be opposite it?'
          : '8 cm is the shortest side, so the smallest angle is opposite it. If this triangle has a right angle, which side would be opposite it?';
      },
      win: () => 'The 17 cm side. c is always the longest side: ' + mx('8² + 15² = 289 = 17²') + ', so this triangle is right-angled.',
      won() { tri.mark('good'); tri.lock(); tri.update({ ra: true }); },
      solve() { tri.set('c'); }
    };
  }
},

/* 6 */ {
  prompt: 'Each row gives the three sides of a triangle, in centimetres. Is the triangle right-angled?',
  why: () => whyBox(rightTri(more(triAt(16, 12, 0), { k: 8, labs: { a: '16 cm', b: '12 cm', c: '20 cm' }, say: 'A right-angled triangle with sides of 12, 16 and 20 centimetres' })), 15, [
    mx('7² + 24² = 625 = 25²') + ' and ' + mx('12² + 16² = 400 = 20²') + ', so those two are right-angled. In 20, 12, 16 the longest side is written first.',
    mx('6² + 7² = 85') + ', not ' + mx('9² = 81') + '. ' + mx('5² + 11² = 146') + ', not ' + mx('12² = 144') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const rows = ['7, 24, 25', '6, 7, 9', '5, 11, 12', '20, 12, 16'], right = [0, 1, 1, 0];
    const pk = makePick(ctl, rows.map(r => mx(r)), ['Right-angled', 'Not right-angled'], ctx);
    const fb = [
      'For 7, 24, 25: work out ' + mx('7² + 24²') + ' and compare it with ' + mx('25²') + '.',
      'For 6, 7, 9: work out ' + mx('6² + 7²') + ' and compare it with ' + mx('9²') + '. Close is not equal.',
      'For 5, 11, 12: work out ' + mx('5² + 11²') + ' and compare it with ' + mx('12²') + '. Close is not equal.',
      'For 20, 12, 16: which side is the longest? That side is c, wherever it is written.'];
    return {
      check() {
        const p = pk.picks(), wrong = [0, 1, 2, 3].filter(i => p[i] !== right[i]);
        if (!wrong.length) return true;
        wrong.forEach(i => pk.mark(i, 'bad'));
        return fb[wrong[0]];
      },
      win: () => '7, 24, 25 and 20, 12, 16 are right-angled: ' + mx('49 + 576 = 625') + ' and ' + mx('144 + 256 = 400') + '. The other two miss: 85 is not 81, and 146 is not 144.',
      won() { [0, 1, 2, 3].forEach(i => pk.mark(i, 'good')); pk.lock(); },
      solve() { pk.set(right); }
    };
  }
},

/* 7 */ {
  prompt: 'These sides are 6 cm and 8 cm, and c is the third side. Close the corner so that its angle is less than a right angle. Now ' + mx('c²') + ' is …',
  reset: false,
  why: () => whyBox(openPic(more(OPEN7, { k: 13 }), 76), 14, [
    'At a right angle the third side is 10 cm and ' + mx('c² = 100') + ', the same as ' + mx('6² + 8²') + '.',
    'Closing the corner brings the ends of the two sides together, so the third side gets shorter and ' + mx('c²') + ' drops below 100. At this angle ' + mx('c²') + ' is 76.8.'
  ]),
  build(stage, ctl, ctx) {
    let ch = null;
    const op = makeOpen(stage, OPEN7, () => ctx.touch(!!ch && ch.sel().length > 0));
    ch = makeChoices(ctl, ['less than ' + mx('a² + b²'), 'equal to ' + mx('a² + b²'), 'more than ' + mx('a² + b²')], ctx);
    ch.wrap.classList.add('ra-three-c');
    return {
      check() {
        const s = ch.sel()[0];
        if (op.deg() >= 90) { return op.deg() === 90 ? 'The corner is still a right angle. Move the slider towards Close, then compare the two numbers under the picture.' : 'The corner is open wider than a right angle. Move the slider towards Close until the angle is less than a right angle, then compare the two numbers.'; }
        if (s === 0) return true;
        ch.mark(s, 'bad');
        return 'Read the two numbers under the picture: ' + mx('c²') + ' is in blue and ' + mx('a² + b²') + ' stays at 100. Which is bigger now?';
      },
      win: () => 'Less. When the angle is less than a right angle, the third side is shorter than 10 cm, so ' + mx('c²') + ' is less than ' + mx('a² + b² = 100') + '.',
      won() { ch.mark(0, 'good'); ch.lock(); op.lock(); },
      solve() { op.set(76); ch.set([0]); }
    };
  }
},

/* 8 */ {
  prompt: 'A triangle has sides of 5 cm, 7 cm and 10 cm. Work out ' + mx('a² + b²') + ' for its two shorter sides.',
  why: () => whyBox(triPic(more(T8, { k: 15, s: 1 })), 15, [
    'The two shorter sides are 5 cm and 7 cm.',
    mx('5² + 7² = 25 + 49 = 74') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, triPic(T8)),
    label: 'a² + b² =', ans: 74,
    fb: v => v === 12 ? '12 is ' + mx('5 + 7') + ', the two lengths added. Square each length first, then add the squares.'
      : v === 144 ? 'That adds the lengths and then squares. Do it the other way round: square each length first, then add the squares.'
      : v === 24 ? 'Check two things. Squaring multiplies a number by itself, so ' + mx('7²') + ' is ' + mx('7 × 7') + '. And the two squares are added, not subtracted.'
      : v === 35 ? '35 is ' + mx('5 × 7') + '. Each length is multiplied by itself, not by the other length.'
      : v === 125 || v === 149 ? 'That uses the 10 cm side. The question asks for the two shorter sides; the longest side is kept to compare with.'
      : v === 100 ? 'That is the square of the longest side. This part asks for the squares of the two shorter sides, added.'
      : v === 25 || v === 49 ? 'That is the square of one of the shorter sides. Add the squares of both.' : '',
    hint: 'The two shorter sides are 5 cm and 7 cm. Square each one, then add the two squares.',
    win: mx('5² + 7² = 25 + 49 = 74') + '.',
    recap: 'For the two shorter sides, ' + mx('a² + b² = 74') + '.'
  }),
  then: {
    prompt: 'The longest side is 10 cm, so ' + mx('c² = 100') + '. That is more than 74. What kind of triangle is it?',
    sub: 'An acute angle is smaller than a right angle. An obtuse angle is bigger than one.',
    why: () => whyBox(triPic(more(T8, { k: 15, s: 1 })), 15, [
      mx('c² = 100') + ' is more than ' + mx('a² + b² = 74') + ', so the longest side is longer than it would be at a right angle.',
      'The corner opposite it is open wider than a right angle. That angle is obtuse, so the triangle is obtuse-angled.'
    ]),
    build: chosen({
      draw: (stage, p1) => p1.pic,
      items: ['Acute-angled', 'Right-angled', 'Obtuse-angled'], right: 2, cls: 'ra-three-c',
      fb: ['When you closed the corner to less than a right angle, the third side got shorter and ' + mx('c²') + ' fell below ' + mx('a² + b²') + '. Here ' + mx('c²') + ' is above it.',
        'For a right angle the two numbers are equal. 100 and 74 are not equal.', ''],
      win: 'Obtuse-angled. ' + mx('c²') + ' is more than ' + mx('a² + b²') + ', so the angle opposite the longest side is wider than a right angle.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: mx('c² = a² + b²') + ': <b>right-angled</b>. ' + mx('c²') + ' less: <b>acute-angled</b>. ' + mx('c²') + ' more: <b>obtuse-angled</b>.',
  sub: 'c is the longest side. Here the other two sides are 6 cm and 8 cm, so ' + mx('a² + b²') + ' is always 100.',
  show(stage) {
    const o = more(OPEN7, { k: 9, bare: true, mark: true });
    const say = (d, w) => more(o, { say: 'Sides of 6 and 8 centimetres joined at ' + w });
    stage.append(h('<div class="ra-trio">' + fig(openPic(say(76, 'an acute angle'), 76), mx('c² = 76.8') + '<br>acute-angled') + fig(openPic(say(90, 'a right angle'), 90), mx('c² = 100') + '<br>right-angled') +
      fig(openPic(say(120, 'an obtuse angle'), 120), mx('c² = 148') + '<br>obtuse-angled') + '</div>'));
  }
},

/* 10 */ {
  prompt: 'A Pythagorean triple is three whole numbers that fit ' + mx('a² + b² = c²') + '. Which of these are Pythagorean triples? Choose all that are.',
  why: () => whyBox(rightTri(more(triAt(12, 5, 0), { k: 12, labs: { a: '12', b: '5', c: '13' }, say: 'A right-angled triangle with sides 5, 12 and 13' })), 14, [
    mx('5² + 12² = 169 = 13²') + ', ' + mx('15² + 20² = 625 = 25²') + ' and ' + mx('16² + 30² = 1156 = 34²') + '.',
    mx('6² + 9² = 117') + ', not ' + mx('12² = 144') + '. ' + mx('10² + 15² = 325') + ', not ' + mx('20² = 400') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const items = ['(5, 12, 13)', '(6, 9, 12)', '(15, 20, 25)', '(10, 15, 20)', '(16, 30, 34)'], right = [0, 2, 4];
    const ch = makeChoices(ctl, items.map(t => mx(t)), ctx, true);
    return {
      check() {
        const s = ch.sel(), extra = s.filter(i => !right.includes(i)), missed = right.filter(i => !s.includes(i));
        if (!extra.length && !missed.length) return true;
        extra.forEach(i => ch.mark(i, 'bad'));
        if (extra.includes(1)) return 'Check (6, 9, 12): work out ' + mx('6² + 9²') + ' and compare it with ' + mx('12²') + '. Numbers that go up in equal steps are not enough.';
        if (extra.includes(3)) return 'Check (10, 15, 20): work out ' + mx('10² + 15²') + ' and compare it with ' + mx('20²') + '. Numbers that go up in equal steps are not enough.';
        return missed.length === 1 ? 'Those are triples, and there is one more. Test each of the others: square the two smaller numbers, add, and compare with the square of the largest.'
          : 'There are more triples than that. Test each set: square the two smaller numbers, add, and compare with the square of the largest.';
      },
      win: () => '(5, 12, 13), (15, 20, 25) and (16, 30, 34) are triples. (15, 20, 25) is 5 times (3, 4, 5), and (16, 30, 34) is 2 times (8, 15, 17).',
      won() { right.forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set(right); }
    };
  }
},

/* 11 */ {
  prompt: '(5, 12, 13) is a Pythagorean triple. Every number in it is multiplied by the same whole number to make another triple: (20, 48, ?). What is the missing number?',
  why: () => whyBox(rightTri(more(triAt(48, 20, 0), { k: 3.2, labs: { a: '48', b: '20', c: '52' }, say: 'A right-angled triangle with sides 20, 48 and 52' })), 15, [
    mx('5 × 4 = 20') + ' and ' + mx('12 × 4 = 48') + ', so the multiplier is 4 and the missing number is ' + mx('13 × 4 = 52') + '.',
    'Check: ' + mx('20² + 48² = 400 + 2304 = 2704') + ', and ' + mx('52² = 2704') + '. The triangle is the same shape, 4 times the size.'
  ]),
  build: typed({
    draw: stage => { stage.hidden = true; },
    label: 'Missing number =', ans: 52,
    fb: v => v === 68 ? '68 is ' + mx('20 + 48') + '. The largest number of a triple is not the other two added. What was each number of (5, 12, 13) multiplied by?'
      : v === 2704 ? '2704 is ' + mx('20² + 48²') + ', the square of the missing number. Take its square root.'
      : v === 28 || v === 49 ? 'Adding or subtracting does not keep a triple. The new triple is 5, 12 and 13, each multiplied by the same number: what is 20 divided by 5, and 48 divided by 12?'
      : v === 4 ? '4 is what each number was multiplied by. The question asks for the third number of the new triple.'
      : near(v, 43.6) || v === 44 ? 'That subtracts the squares. The missing number is the largest of the three, so the squares of the other two are added.'
      : v === 13 || v === 17 ? 'Every number in the triple is multiplied by the same number. What is 20 divided by 5, and 48 divided by 12?'
      : v < 48 ? 'The missing number is the largest of the three, so it is more than 48.' : '',
    hint: 'Find what 5 was multiplied by to make 20, and check it with 12 and 48. Multiply 13 by the same number.',
    win: 'The multiplier is 4, so the missing number is ' + mx('13 × 4 = 52') + '. Check: ' + mx('20² + 48² = 2704 = 52²') + '.'
  })
},

/* 12 */ {
  prompt: '(3, 4, 5) is a Pythagorean triple. Adding 1 to each number gives (4, 5, 6). Is (4, 5, 6) a Pythagorean triple?',
  why: () => whyBox(triPic(more(tri3(6, 4, 5), { k: 22, pad: [24, 40, 26, 40], labs: { a: '6', b: '4', c: '5' }, say: 'A triangle with sides 4, 5 and 6. Its largest angle is less than a right angle' })), 13, [
    mx('4² + 5² = 16 + 25 = 41') + ', and ' + mx('6² = 36') + '. They are not equal, so (4, 5, 6) is not a triple.',
    'Multiplying keeps the shape of the triangle, so (6, 8, 10) is a triple. Adding changes the shape, so the right angle is lost.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: ['Yes, because each number grew by the same amount', 'No, because ' + mx('4² + 5²') + ' is 41 and ' + mx('6²') + ' is 36', 'Yes, because any three numbers in a row work'], right: 1,
    fb: ['Adding the same amount to each side changes the shape of the triangle. Test it: work out ' + mx('4² + 5²') + ' and compare it with ' + mx('6²') + '.', '',
      'Test another three in a row, such as (1, 2, 3): ' + mx('1² + 2²') + ' is 5, and ' + mx('3²') + ' is 9. Now test (4, 5, 6) the same way.'],
    win: 'No. ' + mx('4² + 5² = 41') + ' and ' + mx('6² = 36') + '. Multiplying a triple gives a triple; adding the same number to each does not.'
  })
},

/* 13 */ {
  prompt: 'A builder checks that two walls meet at a right angle. She marks one wall 1.5 m from the corner and the other wall 2 m from the corner. How far apart should the marks be if the corner is square?',
  sub: 'If the corner is square, the line between the marks is the hypotenuse of a right-angled triangle.',
  why: () => whyBox(rightTri(more(CORNER('2.5 m'), { k: 50 })), 13, [
    'If the corner is a right angle, the line between the marks is the hypotenuse: ' + mx('1.5² + 2² = 2.25 + 4 = 6.25') + ', and ' + rt('6.25') + mx(' = 2.5') + '.',
    'It is half of (3, 4, 5): 1.5, 2 and 2.5. If the marks are not 2.5 m apart, the corner is not square.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(CORNER('? m'))),
    label: 'Distance between the marks =', post: 'm', ans: 2.5,
    fb: v => v === 3.5 ? '3.5 is ' + mx('1.5 + 2') + ', the distance along the two walls. The straight line between the marks is shorter than that.'
      : v === 6.25 ? '6.25 is ' + mx('1.5² + 2²') + ', the square of the distance. Take its square root.'
      : v === 0.5 ? '0.5 is ' + mx('2 − 1.5') + '. The line between the marks is the longest side of the triangle, so it is more than 2 m.'
      : near(v, 1.32) ? 'That subtracts the squares. The line between the marks is opposite the right angle, so it is the longest side: add the squares.'
      : v === 5 ? '5 goes with 3 and 4. These marks are at 1.5 m and 2 m, which are half of 3 and 4.'
      : v === 3.125 || near(v, 3.13) ? 'That halves 6.25. Undoing a square is not halving: take the square root.'
      : v <= 2 ? 'The line between the marks is opposite the right angle, so it is the longest side of the triangle. It is more than 2 m.' : '',
    hint: 'If the corner is square, the marks and the corner make a right-angled triangle. Square 1.5 and 2, add, then take the square root.',
    win: mx('1.5² + 2² = 2.25 + 4 = 6.25') + ', and ' + rt('6.25') + mx(' = 2.5') + '. The marks should be 2.5 m apart.',
    done: pic => pic.update(rightTri(CORNER('2.5 m')))
  })
},

/* 14 */ {
  prompt: 'A triangle has sides of 29 cm, 20 cm and 21 cm. What kind of triangle is it?',
  why: () => whyBox(rightTri(more(T14(true), { k: 6, s: 1 })), 15, [
    'The longest side is 29 cm, so c is 29: ' + mx('20² + 21² = 400 + 441 = 841') + ', and ' + mx('29² = 841') + '.',
    'The two numbers are equal, so the triangle is right-angled. Using 21 as c gives ' + mx('29² + 20² = 1241') + ' against 441, which says nothing about the largest angle.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, rightTri(T14(false))),
    items: ['Acute-angled', 'Right-angled', 'Obtuse-angled'], right: 1, cls: 'ra-three-c',
    fb: ['Which side did you use as c? It must be the longest side, 29 cm, wherever it is written. Compare ' + mx('20² + 21²') + ' with ' + mx('29²') + '.', '',
      'For an obtuse-angled triangle, ' + mx('c²') + ' is more than ' + mx('a² + b²') + '. Work out ' + mx('20² + 21²') + ' and ' + mx('29²') + ' and compare them.'],
    win: 'Right-angled. ' + mx('20² + 21² = 400 + 441 = 841') + ', and ' + mx('29² = 841') + '.',
    done: pic => pic.update(rightTri(T14(true)))
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(triPic(T15), 12, [
    mx('5² + 6² = 61') + ' and ' + mx('8² = 64') + '. They are not equal, so a triangle with sides 5, 6 and 8 has no right angle, however close the numbers are.',
    mx('9² + 12² = 81 + 144 = 225 = 15²') + ', so (9, 12, 15) is a triple: it is 3 times (3, 4, 5).'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“A triangle with sides 5, 6 and 8 is right-angled, because the numbers are close to a triple.”', agree: false,
        hint: 'Work out ' + mx('5² + 6²') + ' and ' + mx('8²') + '. Are they equal?', why: mx('5² + 6² = 61') + ' and ' + mx('8² = 64') + '. Close is not equal, so there is no right angle.' },
      { who: who[1], say: '“(9, 12, 15) is a Pythagorean triple.”', agree: true,
        hint: 'Work out ' + mx('9² + 12²') + ' and compare it with ' + mx('15²') + '.', why: mx('9² + 12² = 81 + 144 = 225') + ', and ' + mx('15² = 225') + '. It is 3 times (3, 4, 5).' },
      { who: who[2], say: '“To test for a right angle, c must be the longest side.”', agree: true,
        hint: 'Where in a triangle is the right angle, compared with the longest side?', why: 'A right angle is the largest angle a triangle with one can have, and the largest angle is opposite the longest side.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are right. Ava’s triangle comes close, but 61 is not 64, so it has no right angle.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'The theorem in reverse'], [4, 'Acute, right or obtuse'], [9, 'Triples']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The squares of the three sides tell you whether a triangle has a right angle.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = d => '<span class="art">' + openSvg(more(OPEN7, { k: 5, bare: true, mark: true, say: '' }), d) + '</span>';
  const word = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(90) + '<span>If ' + mx('a² + b² = c²') + ', with c the longest side, the angle opposite c is a right angle.</span></li>' +
    '<li>' + art(130) + '<span>With c the longest side: ' + mx('c²') + ' less than ' + mx('a² + b²') + ' is acute-angled, and more than is obtuse-angled.</span></li>' +
    '<li>' + word('3, 4, 5') + '<span>A Pythagorean triple is three whole numbers that fit.</span></li>' +
    '<li>' + word('× 2') + '<span>Multiples of a triple are triples. Adding the same number to each does not make one.</span></li></ul>'));
}
