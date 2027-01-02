// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['hypotenuse', 'Pythagoras’ theorem', 'square root'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="fs-box">' +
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
const whyBox = (pic, width, lines) => '<div class="fs-wy"><div class="fs-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="fs-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
  if (o.rect) s += '<polygon class="fs-rect" points="' + pg([o.C, o.B, g.D, o.A]) + '"/>';
  Object.keys(g.squares).forEach(key => { s += '<polygon class="fs-sq' + (blue(sq[key]) ? ' q' : '') + '" points="' + pg(g.squares[key]) + '"/>'; });
  if (!o.rect) s += '<polygon class="fs-tri" points="' + pg([o.A, o.B, o.C]) + '"/>';
  g.ext.forEach(p => { const z = P(p), c0 = P(o.C); s += '<line class="fs-wall" x1="' + n1(c0[0]) + '" y1="' + n1(c0[1]) + '" x2="' + n1(z[0]) + '" y2="' + n1(z[1]) + '"/>'; });
  const c = P(o.C);
  const back = s; s = '';
  if (o.ra !== false) {
    const u = unit2(sub2(P(o.A), c)), v = unit2(sub2(P(o.B), c)), m = 10;
    s += '<path class="fs-ra" d="M' + n1(c[0] + u[0] * m) + ' ' + n1(c[1] + u[1] * m) + 'L' + n1(c[0] + (u[0] + v[0]) * m) + ' ' + n1(c[1] + (u[1] + v[1]) * m) + 'L' + n1(c[0] + v[0] * m) + ' ' + n1(c[1] + v[1] * m) + '"/>';
  }
  if (o.ang) {
    const u = unit2(sub2(P(o.B), c)), v = unit2(sub2(P(o.A), c)), r = 20, w = unit2(add2(u, v));
    s += '<path class="fs-ra" d="M' + n1(c[0] + u[0] * r) + ' ' + n1(c[1] + u[1] * r) + 'A' + r + ' ' + r + ' 0 0 0 ' + n1(c[0] + v[0] * r) + ' ' + n1(c[1] + v[1] * r) + '"/>' +
      '<text class="fs-l" x="' + n1(c[0] + w[0] * 40) + '" y="' + n1(c[1] + w[1] * 40 + 6) + '" text-anchor="middle">' + o.ang + '</text>';
    room(c[0] + w[0] * 40, c[1] + w[1] * 40 + 6, 'middle', o.ang);
  }
  Object.keys(g.sides).forEach(key => {
    const a = P(g.sides[key][0]), b = P(g.sides[key][1]), r = P(g.sides[key][2]), on = o.sel === key;
    const isBlue = on || blue(labs[key] || '');
    if (isBlue || (o.rect && key === 'c')) s += '<line class="' + (isBlue ? 'fs-side' : 'fs-diag') + (on ? ' sel' : '') + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
    if (labs[key] != null) {
      // beside the side, on the side away from the opposite corner
      const d = unit2(sub2(b, a)); let n = [d[1], -d[0]];
      if (n[0] * (r[0] - a[0]) + n[1] * (r[1] - a[1]) > 0) n = [-n[0], -n[1]];
      const m = off[key] == null ? 9 : off[key], x = (a[0] + b[0]) / 2 + n[0] * m, y = (a[1] + b[1]) / 2 + n[1] * m + (n[1] > 0.5 ? 14 : n[1] < -0.5 ? -2 : 6);
      const anchor = n[0] > 0.4 ? 'start' : n[0] < -0.4 ? 'end' : 'middle';
      s += '<text class="fs-l' + (blue(labs[key]) ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + labs[key] + '</text>';
      room(x, y, anchor, labs[key]);
    }
    if (live && o.tap) hits += '<line class="fs-hit" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '" data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + ((o.names || {})[key] || 'A side') + '"/>';
  });
  Object.keys(g.squares).forEach(key => {
    if (!sq[key]) return;
    const q = g.squares[key].map(P), x = (q[0][0] + q[2][0]) / 2, y = (q[0][1] + q[2][1]) / 2;
    s += '<text class="fs-al' + (blue(sq[key]) ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y + 5.5) + '" text-anchor="middle">' + sq[key] + '</text>';
    room(x, y + 5.5, 'middle', sq[key]);
  });
  (o.pts || []).forEach(p => {
    const z = P(p.at);
    s += '<circle class="fs-pt" cx="' + n1(z[0]) + '" cy="' + n1(z[1]) + '" r="4.5"/><text class="fs-l" x="' + n1(z[0] + (p.dx || 0)) + '" y="' + n1(z[1] + (p.dy || 0)) + '" text-anchor="middle">' + p.t + '</text>';
    room(z[0] + (p.dx || 0), z[1] + (p.dy || 0), 'middle', p.t);
  });
  let dots = '';
  if (o.grid) for (let y = 0; y <= o.grid[1]; y++) for (let x = 0; x <= o.grid[0]; x++) {
    const p = P([x, y]);
    if (!boxes.some(b => p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3])) dots += '<circle class="fs-dot" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="1.9"/>';
  }
  s = back + dots + s;
  return '<svg class="fs-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A right-angled triangle') + '">' + s + hits + '</svg>';
}
const triWidth = o => 'width:min(100%,' + (triGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const triPic = o => '<div class="fs-pic" style="' + triWidth(o) + '">' + triSvg(o, false) + '</div>';

// pythPic(o): a right-angled triangle drawn to scale with a square on each side, as HTML. o is as for triSvg; give
// sq: { a, b, c } with '' (an empty square), an area ('9 cm²') or a label that starts with ? (blue, still to find),
// and grid: [w, h] to put it on a dot grid (then give the corners as whole numbers, so that every square's corners
// are on dots).
const pythPic = o => triPic(more({ pad: [10, 10, 10, 10] }, o));
// rightTri(o): a labelled right-angled triangle in any orientation, as HTML. o is as for triSvg; give the corners
// with triAt(a, b, deg) or triFlat(a, b), and labs: { a, b, c }.
const RT_PAD = [24, 60, 26, 60];
const rightTri = o => triPic(more({ pad: RT_PAD }, o));
/* ---------- cards ---------- */
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const box = h('<div class="fs-hold">' + html + '</div>');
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
const fmt = x => String(+(+x).toFixed(2));
const near = (v, x) => Math.abs(v - x) < 0.06;

// One choice for each picture. rows: [{ q: its name, pic: HTML }], opts: [label]. The pictures sit side by side on a
// wide screen and one under another on a phone. picks() is the choice made for each (null for none).
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null), list = h('<div class="fs-pk"></div>');
  const all = rows.map((row, i) => {
    const r = h('<div class="fs-pk-row"><p>' + row.q + '</p><div class="fs-pk-pic">' + row.pic + '</div><div class="fs-opts" role="group" aria-label="' + row.q + '"></div></div>');
    const btns = opts.map((label, j) => {
      const b = h('<button type="button" class="fs-opt" aria-pressed="false">' + label + '</button>');
      b.onclick = () => { pick[i] = j; paint(i); ctx.touch(pick.every(p => p !== null)); };
      $('.fs-opts', r).append(b);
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

// isoTri(o): a triangle with two equal sides, drawn to scale from its base and one equal side, as HTML. The equal
// sides carry matching tick marks, and the height is a dashed line from the top to the middle of the base, with a
// right-angle mark at its foot.
// o: { base, side: the lengths, k: pixels to a unit,
//      labs: { side: beside the right-hand equal side, base: under the base, half: under the right-hand half of the
//              base, h: beside the height; a label that starts with ? is blue },
//      half: true shades the right-angled triangle on the right of the height, s: scale on the page, say }
const ISO_PAD = [12, 70, 30, 16];
const isoHeight = o => Math.sqrt(o.side * o.side - o.base * o.base / 4);
function isoSvg(o) {
  const k = o.k, pad = ISO_PAD, hb = o.base / 2, ht = isoHeight(o), labs = o.labs || {};
  const W = pad[3] + o.base * k + pad[1], H = pad[0] + ht * k + pad[2];
  const P = p => [pad[3] + p[0] * k, pad[0] + (ht - p[1]) * k];
  const L = P([0, 0]), R = P([o.base, 0]), T = P([hb, ht]), F = P([hb, 0]);
  const pg = a => a.map(z => n1(z[0]) + ',' + n1(z[1])).join(' ');
  const blue = t => String(t)[0] === '?';
  let s = '<polygon class="fs-tri" points="' + pg([L, R, T]) + '"/>';
  if (o.half) s += '<polygon class="fs-rect" points="' + pg([F, R, T]) + '"/>';
  [L, R].forEach(Q => {                                    // a tick across each equal side
    const m = [Q[0] + (T[0] - Q[0]) * 0.4, Q[1] + (T[1] - Q[1]) * 0.4], d = unit2(sub2(T, Q));
    s += '<line class="fs-tick" x1="' + n1(m[0] + d[1] * 6) + '" y1="' + n1(m[1] - d[0] * 6) + '" x2="' + n1(m[0] - d[1] * 6) + '" y2="' + n1(m[1] + d[0] * 6) + '"/>';
  });
  s += '<line class="fs-dash' + (blue(labs.h || '') ? ' q' : '') + '" x1="' + n1(T[0]) + '" y1="' + n1(T[1]) + '" x2="' + n1(F[0]) + '" y2="' + n1(F[1]) + '"/>' +
    '<path class="fs-ra" d="M' + n1(F[0] - 10) + ' ' + n1(F[1]) + 'L' + n1(F[0] - 10) + ' ' + n1(F[1] - 10) + 'L' + n1(F[0]) + ' ' + n1(F[1] - 10) + '"/>';
  const txt = (x, y, anchor, t) => '<text class="fs-l' + (blue(t) ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  if (labs.base) s += txt((L[0] + R[0]) / 2, L[1] + 21, 'middle', labs.base);
  if (labs.half) s += txt((F[0] + R[0]) / 2, L[1] + 21, 'middle', labs.half);
  if (labs.side) { const d = unit2(sub2(T, R)), m = [R[0] + (T[0] - R[0]) * 0.62, R[1] + (T[1] - R[1]) * 0.62]; s += txt(m[0] - d[1] * 10, m[1] + d[0] * 10 + 6, 'start', labs.side); }
  if (labs.h) s += txt(F[0] + 7, F[1] - ht * k * 0.14, 'start', labs.h);
  return '<svg class="fs-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A triangle with two equal sides') + '">' + s + '</svg>';
}
const isoTri = o => '<div class="fs-pic" style="width:min(100%,' + ((ISO_PAD[3] + o.base * o.k + ISO_PAD[1]) / 16 * (o.s || 1)).toFixed(2) + 'rem)">' + isoSvg(o) + '</div>';

// Feedback for a typed shorter side: hypotenuse c, known side b, unit u. Each wrong method gets its own message.
// first(v), if given, is tried before these.
const shortFb = (c, b, u, first) => v => {
  const a2 = c * c - b * b, sum = c * c + b * b, d = c - b, C = fmt(c), B = fmt(b);
  const e = first && first(v);
  if (e) return e;
  if (near(v, sum)) return fmt(sum) + ' is ' + mx(C + '² + ' + B + '²') + ', the two squares added. Adding gives the square on a hypotenuse, and this triangle’s hypotenuse is already given. Subtract the squares, then take the square root.';
  if (near(v, Math.sqrt(sum))) return 'That adds the squares: ' + mx(C + '² + ' + B + '²') + '. Adding finds a hypotenuse, but the hypotenuse here is already given as ' + C + ' ' + u + '. Can a shorter side be longer than that?';
  if (near(v, d)) return fmt(d) + ' is ' + mx(C + ' − ' + B) + ', the two lengths subtracted. The theorem is about the squares on the sides: square each length first, then subtract.';
  if (near(v, a2)) return fmt(a2) + ' is the square on the missing side. The side is the number that multiplied by itself makes ' + fmt(a2) + ': take the square root.';
  if (near(v, a2 / 2)) return 'That halves ' + fmt(a2) + '. Undoing a square is not halving: take the square root.';
  if (near(v, 2 * d)) return 'That doubles each length. Squaring multiplies a number by itself: ' + mx(C + '²') + ' is ' + mx(C + ' × ' + C) + '.';
  if (near(v, c + b)) return fmt(c + b) + ' is ' + mx(C + ' + ' + B) + ', the two lengths added. A shorter side cannot be longer than the hypotenuse. Square each length, subtract, then take the square root.';
  if (near(v, d * d)) return 'That subtracts the lengths and then squares. Do it the other way round: square each length first, then subtract the squares.';
  if (near(v, c) || near(v, b)) return 'That length is already on the picture. Square the hypotenuse, subtract the square of the other side you know, then take the square root.';
  if (v > c) return 'The hypotenuse is the longest side, and here it is ' + C + ' ' + u + '. A shorter side cannot be longer than that: check whether you added where you needed to subtract.';
  return '';
};
const SHORT_HINT = 'Square the hypotenuse, subtract the square of the side you know, then take the square root.';
const Q = q => q[0] === '?' ? 'marked with a question mark' : q;

// the pictures, each drawn to scale from its numbers
// 1: shorter sides 4 cm and 3 cm, with a square on each side
const T1 = q => ({ C: [0, 0], B: [4, 0], A: [0, 3], k: 19, s: 1.05, sq: { a: '16 cm²', b: q, c: '25 cm²' },
  say: 'A right-angled triangle with a square on each side. The square on the hypotenuse has an area of 25 square centimetres. The square on one shorter side has an area of 16 square centimetres. The area of the square on the other shorter side is ' + Q(q) });
// 2: hypotenuse 17 cm, shorter side 8 cm, with a square on each side
const T2 = (q, a) => ({ C: [0, 0], B: [15, 0], A: [0, 8], k: 6.4, s: 1, sq: { a: q, b: '', c: '' }, labs: more({ b: '8 cm', c: '17 cm' }, a ? { a } : {}),
  say: 'A right-angled triangle with a square on each side. The hypotenuse is 17 centimetres and one shorter side is 8 centimetres. The area of the square on the other shorter side is ' + Q(q) + (a ? ', and that side is ' + a : '') });
const R2 = more(triAt(15, 8, 0), { k: 10, labs: { a: '15 cm', b: '8 cm', c: '17 cm' }, say: 'A right-angled triangle with a hypotenuse of 17 centimetres and shorter sides of 8 centimetres and 15 centimetres' });
// 3: hypotenuse 25 cm, shorter side 24 cm
const T3 = q => more(triAt(24, 7, 0), { k: 9, s: 1.1, labs: { a: '24 cm', b: q, c: '25 cm' },
  say: 'A right-angled triangle with a hypotenuse of 25 centimetres and a shorter side of 24 centimetres. Its other shorter side is ' + Q(q) });
// 5: hypotenuse 20 cm, shorter side 16 cm
const T5 = q => more(triAt(12, 16, 90), { k: 9.5, s: 1.1, labs: { a: q, b: '16 cm', c: '20 cm' },
  say: 'A right-angled triangle with its right angle at the bottom right. Its hypotenuse is 20 centimetres and the side along the bottom is 16 centimetres. The upright side is ' + Q(q) });
// 6: three triangles, each with a different side to find
const PK_PAD = [24, 50, 26, 50];
const TA = more(triAt(8, 5, 0), { k: 11, pad: PK_PAD, labs: { a: '8 cm', b: '5 cm', c: '?' },
  say: 'Triangle A. The two sides that make the right angle are 8 centimetres and 5 centimetres. The side opposite the right angle is marked with a question mark' });
const TB = more(triAt(Math.sqrt(95), 7, 180), { k: 9, pad: PK_PAD, labs: { a: '?', b: '7 cm', c: '12 cm' },
  say: 'Triangle B. The right angle is at the top right. The side opposite the right angle is 12 centimetres, one side beside the right angle is 7 centimetres, and the other side beside it, along the top, is marked with a question mark' });
const TC = more(triFlat(6, Math.sqrt(85)), { k: 10, pad: PK_PAD, labs: { a: '6 cm', b: '?', c: '11 cm' },
  say: 'Triangle C. The right angle is at the top. The side along the bottom, opposite the right angle, is 11 centimetres. One sloping side is 6 centimetres and the other sloping side is marked with a question mark' });
// 7: hypotenuse 29 m, shorter side 21 m, turned
const T7 = q => more(triAt(21, 20, 35), { k: 7, s: 1.1, labs: { a: '21 m', b: q, c: '29 m' },
  say: 'A right-angled triangle turned so that no side is level. Its hypotenuse is 29 metres and one shorter side is 21 metres. Its other shorter side is ' + Q(q) });
// 8: hypotenuse 9 cm along the bottom, shorter side 5 cm
const T8 = q => more(triFlat(5, Math.sqrt(56)), { k: 24, s: 1.05, pad: [24, 40, 26, 40], labs: { a: '5 cm', b: q, c: '9 cm' },
  say: 'A right-angled triangle with its right angle at the top. Its hypotenuse, along the bottom, is 9 centimetres. One sloping side is 5 centimetres and the other sloping side is ' + Q(q) });
// 10: a ladder 3.7 m long with its foot 1.2 m from a wall
const LADDER = q => more(triAt(1.2, 3.5, 0), { k: 50, s: 1, ext: 0.45, pad: [8, 66, 26, 62], labs: { a: '1.2 m', b: q, c: '3.7 m' },
  say: 'A ladder 3.7 metres long leans against a wall. Its foot is on the ground, 1.2 metres from the wall. The height where it touches the wall is ' + Q(q) });
// 11: a screen 36 cm wide with a diagonal of 39 cm
const SCREEN = q => ({ C: [0, 0], B: [36, 0], A: [0, 15], rect: true, k: 6, s: 1.2, pad: [12, 14, 26, 62], off: { c: 13 }, labs: { a: '36 cm', b: q, c: '39 cm' },
  say: 'A rectangular screen 36 centimetres wide. Its diagonal, from corner to corner, is 39 centimetres. Its height is ' + Q(q) });
// 12: equal sides 26 cm, base 20 cm
const ISO12 = (hl, o) => more({ base: 20, side: 26, k: 7.5, labs: { side: '26 cm', base: '20 cm', h: hl },
  say: 'A triangle with two equal sides of 26 centimetres and a base of 20 centimetres. A dashed line from the top to the middle of the base is its height, which is ' + Q(hl) }, o);
// 13: shorter sides 35 m and 12 m
const T13 = q => more(triAt(35, 12, 180), { k: 6, s: 1.15, labs: { a: '35 m', b: '12 m', c: q },
  say: 'A right-angled triangle with its right angle at the top right. The side along the top is 35 metres and the upright side is 12 metres. The sloping side, opposite the right angle, is ' + Q(q) });
// 14: equal sides 25 cm, base 30 cm
const ISO14 = (labs, o) => more({ base: 30, side: 25, k: 6.5, labs: more({ side: '25 cm', base: '30 cm' }, labs),
  say: 'A triangle with two equal sides of 25 centimetres and a base of 30 centimetres. A dashed line from the top to the middle of the base is its height' + (labs && labs.h ? ', which is ' + labs.h : '') }, o);
// 15: 10, 6 and 8
const T15 = more(triAt(8, 6, 0), { k: 14, pad: [24, 40, 26, 30], labs: { a: '8', b: '6', c: '10' }, say: 'A right-angled triangle with a hypotenuse of 10 and shorter sides of 6 and 8' });

const cards = [

/* 1 */ {
  prompt: 'A square is drawn on each side of this right-angled triangle. The square on the hypotenuse is 25 cm². What is the area of the third square?',
  sub: 'Taking one square away from another is how you find how high a ladder reaches up a wall.',
  why: () => whyBox(pythPic(more(T1('9 cm²'), { k: 17, s: 1 })), 12.5, [
    'The two smaller squares together have the same area as the square on the hypotenuse, so ' + mx('16 + ? = 25') + '.',
    mx('25 − 16 = 9') + ', so the third square has an area of 9 cm².'
  ]),
  build: typed({
    draw: stage => makePic(stage, pythPic(T1('?'))),
    label: 'Area of the third square =', post: 'cm²', ans: 9,
    fb: v => v === 41 ? '41 is ' + mx('25 + 16') + '. The 25 cm² square is on the hypotenuse, so it is already the two smaller squares added together. The third square is smaller than 25 cm².'
      : v === 3 || v === 4 || v === 5 ? 'That is the length of a side. The question asks for the area of the third square.'
      : v === 25 || v === 16 ? 'That is one of the two squares you were given. The third square is the one marked with a question mark.'
      : v === 1 ? 'That subtracts the side lengths. The question is about areas: take one given square away from the other.'
      : v > 25 ? 'The square on the hypotenuse is the largest of the three, and it is 25 cm². The third square is smaller than that.' : '',
    hint: 'The two smaller squares add up to the square on the hypotenuse: ' + mx('16 + ? = 25') + '.',
    win: mx('25 − 16 = 9') + ', so the third square has an area of 9 cm². Together the two smaller squares make the 25 cm² square: ' + mx('16 + 9 = 25') + '.',
    done: pic => pic.update(pythPic(T1('9 cm²')))
  })
},

/* 2 */ {
  prompt: 'The hypotenuse of this right-angled triangle is 17 cm and one shorter side is 8 cm. What is the area of the square on the missing side?',
  why: () => whyBox(pythPic(more(T2('225 cm²'), { k: 5, s: 1 })), 12, [
    'The squares on the two sides you know are ' + mx('17² = 289') + ' and ' + mx('8² = 64') + '.',
    'The square on the hypotenuse is the other two added together, so the missing square is ' + mx('289 − 64 = 225 cm²') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pythPic(T2('?'))),
    label: 'Area of the square on the missing side =', post: 'cm²', ans: 225,
    fb: v => v === 353 ? '353 is ' + mx('17² + 8²') + ', the two squares added. The square on the hypotenuse is already the largest of the three, so the missing square is smaller than it.'
      : v === 9 ? '9 is ' + mx('17 − 8') + ', the two lengths subtracted. The theorem is about the squares on the sides: square each length first, then subtract.'
      : v === 81 ? 'That subtracts the lengths and then squares. Do it the other way round: square each length first, then subtract the squares.'
      : v === 18 ? 'That doubles each length. Squaring multiplies a number by itself: ' + mx('17²') + ' is ' + mx('17 × 17') + '.'
      : v === 25 ? '25 is ' + mx('17 + 8') + '. Square each length, then take the smaller square away from the larger one.'
      : v === 136 ? '136 is ' + mx('17 × 8') + '. Each length is multiplied by itself, not by the other length.'
      : v === 289 || v === 64 ? 'That is the square on one of the sides you know. Take the smaller of those two squares away from the larger.'
      : v === 15 ? 'This part asks for an area: the square on the hypotenuse, take away the square on the 8 cm side.' : '',
    hint: 'Square 17 and square 8. The square on the missing side is the difference between those two squares.',
    win: mx('17² − 8² = 289 − 64 = 225') + ', so the square on the missing side has an area of 225 cm².',
    done: pic => pic.update(pythPic(T2('225 cm²'))),
    recap: 'The square on the missing side has an area of 225 cm².'
  }),
  then: {
    prompt: 'So how long is the missing side?',
    why: () => whyBox(rightTri(more(R2, { k: 8 })), 15, [
      'The missing side is the side of a square with an area of 225 cm², so it is the square root of 225.',
      rt(225) + mx(' = 15') + ', because ' + mx('15 × 15 = 225') + '. The side is 15 cm, which is shorter than the 17 cm hypotenuse.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Missing side =', post: 'cm', ans: 15,
      fb: shortFb(17, 8, 'cm', v => v === 225 ? '225 cm² is the area of the square. The side of that square is the number that multiplied by itself makes 225.' : ''),
      hint: 'The square on the missing side is 225 cm². Its side is the square root of 225: which number multiplied by itself makes 225?',
      win: rt(225) + mx(' = 15') + ', so the missing side is 15 cm. It is shorter than the hypotenuse, 17 cm.',
      done: pic => pic.update(pythPic(T2('225 cm²', '15 cm')))
    })
  }
},

/* 3 */ {
  prompt: 'The hypotenuse of this triangle is 25 cm and one shorter side is 24 cm. Which working finds the other shorter side?',
  why: () => whyBox(rightTri(more(T3('7 cm'), { k: 5, s: 1 })), 15, [
    'The square on the missing side is the square on the hypotenuse take away the square on the side you know: ' + mx('25² − 24² = 625 − 576 = 49') + '.',
    rt(49) + mx(' = 7') + ', so the side is 7 cm. Adding the squares gives about 34.7 cm, which is longer than the hypotenuse.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, rightTri(T3('?'))),
    items: [mx('25 − 24'), mx('25² + 24²') + ', then take the square root', mx('25² − 24²') + ', then take the square root'], right: 2, cls: 'fs-three-c',
    fb: ['The theorem is about the squares on the sides, not the sides themselves. ' + mx('25 − 24') + ' is 1, and a 1 cm side would be far too short for this picture.',
      'Adding the squares finds a hypotenuse, and the hypotenuse is already given as 25 cm. That working gives about 34.7 cm. Can a shorter side be longer than the hypotenuse?', ''],
    win: mx('25² − 24² = 625 − 576 = 49') + ', and ' + rt(49) + mx(' = 7') + '. The other shorter side is 7 cm.',
    done: pic => pic.update(rightTri(T3('7 cm')))
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'To find a shorter side: square the <b>hypotenuse</b>, subtract the square of the side you know, then take the <b>square root</b>.',
  sub: 'Pythagoras’ theorem says ' + mx('a² + b² = c²') + '. Taking b² away from both sides leaves ' + mx('a² = c² − b²') + '.',
  show(stage) { stage.append(h('<div class="fs-col">' + rightTri(more(R2, { s: 0.95 })) + '<p class="fs-eq">' + mx('17² − 8² = 225') + ', and ' + rt(225) + mx(' = 15') + '</p></div>')); }
},

/* 5 */ {
  prompt: 'The hypotenuse of this right-angled triangle is 20 cm and one shorter side is 16 cm. How long is the other shorter side?',
  why: () => whyBox(rightTri(more(T5('12 cm'), { k: 7.5, s: 1 })), 15, [
    'The hypotenuse is known, so subtract: ' + mx('20² − 16² = 400 − 256 = 144') + '.',
    rt(144) + mx(' = 12') + ', so the side is 12 cm. Adding the squares gives about 25.6 cm, which cannot be right: it is longer than the hypotenuse.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(T5('? cm'))),
    label: 'Other shorter side =', post: 'cm', ans: 12,
    fb: shortFb(20, 16, 'cm', v => v === 16 ? 'That length is already on the picture. Square the hypotenuse, subtract the square of the side you know, then take the square root.' : ''), hint: SHORT_HINT,
    win: mx('20² − 16² = 400 − 256 = 144') + ', and ' + rt(144) + mx(' = 12') + '. The side is 12 cm, shorter than the 20 cm hypotenuse.',
    done: pic => pic.update(rightTri(T5('12 cm')))
  })
},

/* 6 */ {
  prompt: 'Each of these right-angled triangles has one side to find. For each triangle, do you add the squares of the two sides you know, or subtract them?',
  why: () => whyBox(triPic(more(TB, { s: 1.05 })), 13, [
    'Find the right angle first. The side opposite it is the hypotenuse. In triangle A that is the side to find, so add: ' + mx('8² + 5²') + '.',
    'In B and C the hypotenuse is known (12 cm and 11 cm), so the side to find is a shorter side. Subtract: ' + mx('12² − 7²') + ' and ' + mx('11² − 6²') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const right = [0, 1, 1];
    const pk = makePick(ctl, [{ q: 'Triangle A', pic: triPic(TA) }, { q: 'Triangle B', pic: triPic(TB) }, { q: 'Triangle C', pic: triPic(TC) }], ['Add', 'Subtract'], ctx);
    const fb = [
      'In triangle A, the side to find is opposite the right angle, so it is the hypotenuse. How do the squares on the other two sides make the square on the hypotenuse?',
      'In triangle B, the 12 cm side is opposite the right angle, so the hypotenuse is already known. The side to find is a shorter side, and its square is smaller than the square on the hypotenuse.',
      'In triangle C, the right angle is at the top, so the 11 cm side along the bottom is the hypotenuse. The side to find is a shorter side, and its square is smaller than the square on the hypotenuse.'];
    return {
      check() {
        const p = pk.picks(), wrong = [0, 1, 2].filter(i => p[i] !== right[i]);
        if (!wrong.length) return true;
        wrong.forEach(i => pk.mark(i, 'bad'));
        return fb[wrong[0]];
      },
      win: () => 'Add only when the side to find is the hypotenuse, as in triangle A. In B and C the hypotenuse is known, so subtract.',
      won() { [0, 1, 2].forEach(i => pk.mark(i, 'good')); pk.lock(); },
      solve() { pk.set(right); }
    };
  }
},

/* 7 */ {
  prompt: 'Use Pythagoras’ theorem to find the missing side of this triangle.',
  why: () => whyBox(rightTri(more(T7('20 m'), { k: 4.2, s: 1 })), 15, [
    'The 29 m side is opposite the right angle, so it is the hypotenuse. Subtract: ' + mx('29² − 21² = 841 − 441 = 400') + '.',
    rt(400) + mx(' = 20') + ', so the missing side is 20 m, which is shorter than 29 m.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(T7('? m'))),
    label: 'Missing side =', post: 'm', ans: 20,
    fb: shortFb(29, 21, 'm'), hint: 'The 29 m side is opposite the right angle, so it is the hypotenuse. ' + SHORT_HINT,
    win: mx('29² − 21² = 841 − 441 = 400') + ', and ' + rt(400) + mx(' = 20') + '. The missing side is 20 m.',
    done: pic => pic.update(rightTri(T7('20 m')))
  })
},

/* 8 */ {
  prompt: 'The hypotenuse of this triangle is 9 cm and one shorter side is 5 cm. What is the square of the missing side?',
  why: () => whyBox(rightTri(more(T8('?'), { k: 18, s: 1 })), 15.2, [
    'The squares on the sides you know are ' + mx('9² = 81') + ' and ' + mx('5² = 25') + '.',
    'The hypotenuse is known, so subtract: ' + mx('81 − 25 = 56') + '. The square of the missing side is 56 cm².'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(T8('? cm'))),
    label: 'Square of the missing side =', post: 'cm²', ans: 56,
    fb: v => v === 106 ? '106 is ' + mx('9² + 5²') + ', the two squares added. Adding gives the square on a hypotenuse, and this triangle’s hypotenuse is already given.'
      : v === 4 ? '4 is ' + mx('9 − 5') + ', the two lengths subtracted. Square each length first, then subtract.'
      : v === 16 ? 'That subtracts the lengths and then squares. Do it the other way round: square each length first, then subtract the squares.'
      : v === 8 ? 'That doubles each length. Squaring multiplies a number by itself: ' + mx('9²') + ' is ' + mx('9 × 9') + '.'
      : v === 14 ? '14 is ' + mx('9 + 5') + '. Square each length, then take the smaller square away from the larger one.'
      : v === 45 ? '45 is ' + mx('9 × 5') + '. Each length is multiplied by itself, not by the other length.'
      : v === 81 || v === 25 ? 'That is the square of one of the sides you know. Take the smaller of those two squares away from the larger.'
      : v > 7 && v < 8 ? 'This part asks for the square of the missing side, before any square root is taken.' : '',
    hint: 'Square 9 and square 5. The square of the missing side is the difference between those two squares.',
    win: mx('9² − 5² = 81 − 25 = 56') + ', so the square of the missing side is 56 cm².',
    recap: 'The square of the missing side is 56 cm².'
  }),
  then: {
    prompt: 'So how long is the missing side, to one decimal place?',
    sub: '56 is not a square number, so its square root is not a whole number. Use a calculator.',
    why: () => whyBox(rightTri(more(T8('7.5 cm'), { k: 18, s: 1 })), 15.2, [
      'The missing side is the square root of 56. It is between 7 and 8, because ' + mx('7² = 49') + ' and ' + mx('8² = 64') + '.',
      rt(56) + mx(' = 7.48…') + ', which is 7.5 cm to one decimal place. It is shorter than the 9 cm hypotenuse.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Missing side =', post: 'cm', ans: 7.5, dp: 1, exact: Math.sqrt(56),
      fb: shortFb(9, 5, 'cm', v => v === 7 ? mx('7 × 7') + ' is 49, not 56, so the side is a little more than 7 cm. Find the square root of 56 on a calculator and round it to one decimal place.'
        : v === 8 ? mx('8 × 8') + ' is 64, not 56, so the side is less than 8 cm. Find the square root of 56 on a calculator and round it to one decimal place.'
        : v === 7.4 ? 'That cuts the decimal off after one place. To round, look at the digit in the second decimal place.' : ''),
      hint: 'Find the square root of 56 on a calculator, then round it to one decimal place.',
      win: rt(56) + mx(' = 7.48…') + ', which is 7.5 cm to one decimal place.',
      done: pic => pic.update(rightTri(T8('7.5 cm')))
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Check: a shorter side must be <b>shorter than the hypotenuse</b>.',
  sub: 'If your answer is longer than the hypotenuse, you added when you needed to subtract.',
  show(stage) { stage.append(h('<div class="fs-col">' + rightTri(more(T5('12 cm'), { s: 0.9 })) + '<p class="fs-eq">' + mx('20² − 16² = 144') + ', and ' + rt(144) + mx(' = 12') + '. 12 cm is shorter than 20 cm.</p></div>')); }
},

/* 10 */ {
  prompt: 'A ladder 3.7 m long leans against a wall. Its foot is 1.2 m from the wall. How high up the wall does the ladder reach?',
  sub: 'The wall meets the ground at a right angle. Use a calculator.',
  why: () => whyBox(rightTri(more(LADDER('3.5 m'), { k: 38 })), 11, [
    'The ladder is opposite the right angle, so it is the hypotenuse. Subtract: ' + mx('3.7² − 1.2² = 13.69 − 1.44 = 12.25') + '.',
    rt('12.25') + mx(' = 3.5') + ', so the ladder reaches 3.5 m up the wall. That is less than the length of the ladder.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(LADDER('? m'))),
    label: 'Height up the wall =', post: 'm', ans: 3.5,
    fb: shortFb(3.7, 1.2, 'm'),
    hint: 'The ladder is the hypotenuse, because it is opposite the right angle between the wall and the ground. Square 3.7, subtract the square of 1.2, then take the square root.',
    win: mx('3.7² − 1.2² = 13.69 − 1.44 = 12.25') + ', and ' + rt('12.25') + mx(' = 3.5') + '. The ladder reaches 3.5 m up the wall.',
    done: pic => pic.update(rightTri(LADDER('3.5 m')))
  })
},

/* 11 */ {
  prompt: 'A laptop screen is a rectangle 36 cm wide. Its diagonal, from corner to corner, is 39 cm. How high is the screen?',
  why: () => whyBox(triPic(more(SCREEN('15 cm'), { k: 5, s: 1 })), 16, [
    'The diagonal cuts the screen into two right-angled triangles. It is opposite the right angle, so it is the hypotenuse.',
    mx('39² − 36² = 1521 − 1296 = 225') + ', and ' + rt(225) + mx(' = 15') + '. The screen is 15 cm high.'
  ]),
  build: typed({
    draw: stage => makePic(stage, triPic(SCREEN('? cm'))),
    label: 'Height of the screen =', post: 'cm', ans: 15,
    fb: shortFb(39, 36, 'cm', v => v === 1404 ? '1404 is ' + mx('36 × 39') + '. Each length is multiplied by itself, and then the squares are subtracted.' : ''),
    hint: 'The diagonal and two edges of the screen make a right-angled triangle, and the diagonal is its hypotenuse. ' + SHORT_HINT,
    win: mx('39² − 36² = 1521 − 1296 = 225') + ', and ' + rt(225) + mx(' = 15') + '. The screen is 15 cm high.',
    done: pic => pic.update(triPic(SCREEN('15 cm')))
  })
},

/* 12 */ {
  prompt: 'This triangle has two equal sides of 26 cm and a base of 20 cm. The dashed line is its height, and it cuts the base in half. What is the height of the triangle?',
  why: () => whyBox(isoTri(ISO12('24 cm', { half: true, labs: { side: '26 cm', half: '10 cm', h: '24 cm' } })), 14.8, [
    'The height makes a right-angled triangle with a hypotenuse of 26 cm and a bottom side of ' + mx('20 ÷ 2 = 10 cm') + '.',
    mx('26² − 10² = 676 − 100 = 576') + ', and ' + rt(576) + mx(' = 24') + '. The height is 24 cm.'
  ]),
  build: typed({
    draw: stage => makePic(stage, isoTri(ISO12('? cm'))),
    label: 'Height =', post: 'cm', ans: 24,
    fb: shortFb(26, 10, 'cm', v => near(v, Math.sqrt(276)) || v === 17 || v === 276 ? 'That uses the whole 20 cm base. The height and the base do not make a right-angled triangle with a 26 cm side: look at one of the two triangles the dashed line makes. How long is its bottom side?'
      : near(v, Math.sqrt(1076)) || v === 1076 ? 'That adds the squares, and it uses the whole 20 cm base. Look at one of the two right-angled triangles the dashed line makes: its hypotenuse is 26 cm and its bottom side is half the base.'
      : v === 6 ? '6 is ' + mx('26 − 20') + ', the lengths subtracted. Look at one of the two right-angled triangles the dashed line makes, and use the squares on its sides.'
      : v === 20 ? 'That is the base. The height is the dashed line from the top to the middle of the base.'
      : v === 10 ? '10 cm is half the base, the bottom side of one of the two right-angled triangles. The height is the dashed line: use the squares on the sides of that triangle.' : ''),
    hint: 'The dashed line makes a right-angled triangle with a hypotenuse of 26 cm and a bottom side that is half the base. Square, subtract, then take the square root.',
    win: 'Half the base is 10 cm. ' + mx('26² − 10² = 676 − 100 = 576') + ', and ' + rt(576) + mx(' = 24') + '. The height is 24 cm.',
    done: pic => pic.update(isoTri(ISO12('24 cm')))
  })
},

/* 13 */ {
  prompt: 'Find the length of the missing side of this right-angled triangle.',
  why: () => whyBox(rightTri(more(T13('37 m'), { k: 3.5, s: 1 })), 15.2, [
    'The missing side is opposite the right angle, so this time it is the hypotenuse. Add the squares: ' + mx('35² + 12² = 1225 + 144 = 1369') + '.',
    rt(1369) + mx(' = 37') + ', so the side is 37 m. It is longer than both of the other sides, as a hypotenuse must be.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(T13('? m'))),
    label: 'Missing side =', post: 'm', ans: 37,
    fb: v => near(v, Math.sqrt(1081)) || v === 33 || v === 1081 ? 'That subtracts the squares. Look at where the right angle is: the missing side is opposite it. Which side of a right-angled triangle is that, and is it longer or shorter than the other two?'
      : v === 23 ? '23 is ' + mx('35 − 12') + ', the lengths subtracted. The missing side is opposite the right angle, so it is the longest side of this triangle.'
      : v === 47 ? '47 is ' + mx('35 + 12') + ', the two sides put end to end. The missing side is a straight line between their ends, so it is shorter than that. Square each side first.'
      : v === 1369 ? '1369 is the square on the missing side. The side is the number that multiplied by itself makes 1369: take the square root.'
      : v === 684.5 ? 'That halves 1369. Undoing a square is not halving: take the square root.'
      : v === 94 ? 'That doubles each length. Squaring multiplies a number by itself: ' + mx('35²') + ' is ' + mx('35 × 35') + '.'
      : v < 35 ? 'The missing side is opposite the right angle, so it is the hypotenuse. It has to be longer than the 35 m side.' : '',
    hint: 'Find the right angle. The missing side is opposite it, so it is the hypotenuse: this time the two squares are added.',
    win: 'The missing side is the hypotenuse, so add: ' + mx('35² + 12² = 1225 + 144 = 1369') + ', and ' + rt(1369) + mx(' = 37') + '. The side is 37 m.',
    done: pic => pic.update(rightTri(T13('37 m')))
  })
},

/* 14 */ {
  prompt: 'This triangle has two equal sides of 25 cm and a base of 30 cm. What is its area?',
  sub: 'Find its height first. The height cuts the base in half.',
  why: () => whyBox(isoTri(ISO14({ side: '25 cm', base: '', half: '15 cm', h: '20 cm' }, { k: 5, half: true })), 14.8, [
    'Half the base is 15 cm, so the height is ' + rt('(25² − 15²)') + mx(' = ') + rt('(625 − 225)') + mx(' = ') + rt(400) + mx(' = 20 cm') + '.',
    'Area ' + mx('= ½ × base × height = ½ × 30 × 20 = 300 cm²') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, isoTri(ISO14({}))),
    label: 'Area =', post: 'cm²', ans: 300,
    fb: v => v === 600 ? '600 is the base times the height. A triangle is half of the rectangle around it.'
      : v === 150 ? 'Check two things. The height comes from the squares on the sides, not from subtracting the lengths. And the base is halved only once: the area is half of the whole base times the height.'
      : v === 20 ? 'That is the height of the triangle. Now use it to find the area.'
      : v === 375 || v === 750 || v === 187.5 ? 'That uses the 25 cm side as the height. The height is the dashed line, which is at right angles to the base. Find its length first.'
      : v > 248 && v < 249.5 ? 'That uses the whole 30 cm base to find the height. Look at one of the two right-angled triangles the dashed line makes: its hypotenuse is 25 cm and its bottom side is half the base.'
      : v === 400 ? '400 is the square of the height. Take the square root to get the height, then find the area.'
      : v === 80 ? 'That is the distance around the triangle. The area is half of the base times the height.' : '',
    hint: 'The dashed line makes a right-angled triangle with a hypotenuse of 25 cm and a bottom side of 15 cm. Find the height, then use area = ½ × base × height.',
    win: 'The height is ' + rt('(25² − 15²)') + mx(' = ') + rt(400) + mx(' = 20 cm') + ', so the area is ' + mx('½ × 30 × 20 = 300 cm²') + '.',
    done: pic => pic.update(isoTri(ISO14({ h: '20 cm' })))
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(rightTri(T15), 11.5, [
    'With a hypotenuse of 10 and one side of 6, the other side is ' + rt('(10² − 6²)') + mx(' = ') + rt(64) + mx(' = 8') + ', not ' + mx('10 − 6 = 4') + '.',
    'Add the squares to find a hypotenuse. Subtract them to find a shorter side: ' + mx('13² − 5² = 169 − 25 = 144') + ', and ' + rt(144) + mx(' = 12') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“With Pythagoras’ theorem you always add the two squares.”', agree: false,
        hint: 'What if the hypotenuse is one of the sides you already know?', why: 'Add the squares to find a hypotenuse. To find a shorter side, subtract from the square of the hypotenuse.' },
      { who: who[1], say: '“With a hypotenuse of 13 and one side of 5, the other side is 12.”', agree: true,
        hint: 'Work out ' + mx('13² − 5²') + ', then take its square root.', why: mx('13² − 5² = 169 − 25 = 144') + ', and ' + rt(144) + mx(' = 12') + '.' },
      { who: who[2], say: '“With a hypotenuse of 10 and one side of 6, the other side is 4.”', agree: false,
        hint: '4 is ' + mx('10 − 6') + '. Does the theorem subtract the lengths, or their squares?', why: mx('10² − 6² = 100 − 36 = 64') + ', and ' + rt(64) + mx(' = 8') + '. The squares are subtracted, not the lengths.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. Ava forgot that a shorter side is found by subtracting, and Cam subtracted the lengths without squaring them.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Take a square away'], [4, 'Add or subtract?'], [9, 'Using it']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Pythagoras’ theorem finds any side of a right-angled triangle when you know the other two.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + triSvg(more(o, { pad: [3, 3, 3, 3], say: '' }), false) + '</span>';
  const word = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(more(triAt(8, 5, 0), { k: 6, sel: 'c' })) + '<span>Unknown hypotenuse: add the squares.</span></li>' +
    '<li>' + art(more(triAt(8, 5, 0), { k: 6, sel: 'a' })) + '<span>Unknown shorter side: subtract from the square of the hypotenuse.</span></li>' +
    '<li>' + word('√') + '<span>Then take the square root.</span></li>' +
    '<li>' + word('&lt;') + '<span>A shorter side is shorter than the hypotenuse.</span></li></ul>'));
}
