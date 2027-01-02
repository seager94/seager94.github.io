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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cp-box">' +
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
const whyBox = (pic, width, lines) => '<div class="cp-wy"><div class="cp-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cp-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
  if (o.rect) s += '<polygon class="cp-rect" points="' + pg([o.C, o.B, g.D, o.A]) + '"/>';
  Object.keys(g.squares).forEach(key => { s += '<polygon class="cp-sq' + (blue(sq[key]) ? ' q' : '') + '" points="' + pg(g.squares[key]) + '"/>'; });
  if (!o.rect) s += '<polygon class="cp-tri" points="' + pg([o.A, o.B, o.C]) + '"/>';
  g.ext.forEach(p => { const z = P(p), c0 = P(o.C); s += '<line class="cp-wall" x1="' + n1(c0[0]) + '" y1="' + n1(c0[1]) + '" x2="' + n1(z[0]) + '" y2="' + n1(z[1]) + '"/>'; });
  const c = P(o.C);
  const back = s; s = '';
  if (o.ra !== false) {
    const u = unit2(sub2(P(o.A), c)), v = unit2(sub2(P(o.B), c)), m = 10;
    s += '<path class="cp-ra" d="M' + n1(c[0] + u[0] * m) + ' ' + n1(c[1] + u[1] * m) + 'L' + n1(c[0] + (u[0] + v[0]) * m) + ' ' + n1(c[1] + (u[1] + v[1]) * m) + 'L' + n1(c[0] + v[0] * m) + ' ' + n1(c[1] + v[1] * m) + '"/>';
  }
  if (o.ang) {
    const u = unit2(sub2(P(o.B), c)), v = unit2(sub2(P(o.A), c)), r = 20, w = unit2(add2(u, v));
    s += '<path class="cp-ra" d="M' + n1(c[0] + u[0] * r) + ' ' + n1(c[1] + u[1] * r) + 'A' + r + ' ' + r + ' 0 0 0 ' + n1(c[0] + v[0] * r) + ' ' + n1(c[1] + v[1] * r) + '"/>' +
      '<text class="cp-l" x="' + n1(c[0] + w[0] * 40) + '" y="' + n1(c[1] + w[1] * 40 + 6) + '" text-anchor="middle">' + o.ang + '</text>';
    room(c[0] + w[0] * 40, c[1] + w[1] * 40 + 6, 'middle', o.ang);
  }
  Object.keys(g.sides).forEach(key => {
    const a = P(g.sides[key][0]), b = P(g.sides[key][1]), r = P(g.sides[key][2]), on = o.sel === key;
    const isBlue = on || blue(labs[key] || '');
    if (isBlue || (o.rect && key === 'c')) s += '<line class="' + (isBlue ? 'cp-side' : 'cp-diag') + (on ? ' sel' : '') + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
    if (labs[key] != null) {
      // beside the side, on the side away from the opposite corner
      const d = unit2(sub2(b, a)); let n = [d[1], -d[0]];
      if (n[0] * (r[0] - a[0]) + n[1] * (r[1] - a[1]) > 0) n = [-n[0], -n[1]];
      const m = off[key] == null ? 9 : off[key], x = (a[0] + b[0]) / 2 + n[0] * m, y = (a[1] + b[1]) / 2 + n[1] * m + (n[1] > 0.5 ? 14 : n[1] < -0.5 ? -2 : 6);
      const anchor = n[0] > 0.4 ? 'start' : n[0] < -0.4 ? 'end' : 'middle';
      s += '<text class="cp-l' + (blue(labs[key]) ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + labs[key] + '</text>';
      room(x, y, anchor, labs[key]);
    }
    if (live && o.tap) hits += '<line class="cp-hit" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '" data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + ((o.names || {})[key] || 'A side') + '"/>';
  });
  Object.keys(g.squares).forEach(key => {
    if (!sq[key]) return;
    const q = g.squares[key].map(P), x = (q[0][0] + q[2][0]) / 2, y = (q[0][1] + q[2][1]) / 2;
    s += '<text class="cp-al' + (blue(sq[key]) ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y + 5.5) + '" text-anchor="middle">' + sq[key] + '</text>';
    room(x, y + 5.5, 'middle', sq[key]);
  });
  (o.pts || []).forEach(p => {
    const z = P(p.at);
    s += '<circle class="cp-pt" cx="' + n1(z[0]) + '" cy="' + n1(z[1]) + '" r="4.5"/><text class="cp-l" x="' + n1(z[0] + (p.dx || 0)) + '" y="' + n1(z[1] + (p.dy || 0)) + '" text-anchor="middle">' + p.t + '</text>';
    room(z[0] + (p.dx || 0), z[1] + (p.dy || 0), 'middle', p.t);
  });
  let dots = '';
  if (o.grid) for (let y = 0; y <= o.grid[1]; y++) for (let x = 0; x <= o.grid[0]; x++) {
    const p = P([x, y]);
    if (!boxes.some(b => p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3])) dots += '<circle class="cp-dot" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="1.9"/>';
  }
  s = back + dots + s;
  return '<svg class="cp-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A right-angled triangle') + '">' + s + hits + '</svg>';
}
const triWidth = o => 'width:min(100%,' + (triGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const triPic = o => '<div class="cp-pic" style="' + triWidth(o) + '">' + triSvg(o, false) + '</div>';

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
  const box = h('<div class="cp-pic" style="' + triWidth(o) + '"></div>');
  let locked = false;
  const draw = focus => {
    box.innerHTML = triSvg(o, !locked);
    if (focus) { const el = box.querySelector('.cp-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  };
  const pick = (key, byKey) => { if (locked) return; o.sel = key; box.classList.remove('bad', 'good'); draw(byKey ? key : null); ctx.touch(true); };
  box.addEventListener('click', e => { const el = e.target.closest('.cp-hit'); if (el) pick(el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.cp-hit');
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
  const box = h('<div class="cp-hold">' + html + '</div>');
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


// One choice for each picture. rows: [{ q: its name, pic: HTML }], opts: [label]. The pictures sit side by side on a
// wide screen and one under another on a phone. picks() is the choice made for each (null for none).
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null), list = h('<div class="cp-pk"></div>');
  const all = rows.map((row, i) => {
    const r = h('<div class="cp-pk-row"><p>' + row.q + '</p><div class="cp-pk-pic">' + row.pic + '</div><div class="cp-opts" role="group" aria-label="' + row.q + '"></div></div>');
    const btns = opts.map((label, j) => {
      const b = h('<button type="button" class="cp-opt" aria-pressed="false">' + label + '</button>');
      b.onclick = () => { pick[i] = j; paint(i); ctx.touch(pick.every(p => p !== null)); };
      $('.cp-opts', r).append(b);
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

// A triangle from its three sides, with no right-angle mark: side a is along the bottom (CB), b is CA and c is AB.
const tri3 = (a, b, c) => { const cs = (a * a + b * b - c * c) / (2 * a * b); return { C: [0, 0], B: [a, 0], A: [b * cs, b * Math.sqrt(1 - cs * cs)], ra: false }; };

/* ---------- the questions ---------- */
const PT = 'pythagoras-theorem', FS = 'finding-a-shorter-side', RA = 'is-it-a-right-angle';
const Q = q => q[0] === '?' ? 'marked with a question mark' : q;

// the pictures, each drawn to scale from its numbers
// 1: shorter sides 28 m and 45 m
const T1 = c => more(triAt(45, 28, 0), { k: 4.8, s: 1.1, labs: { a: '45 m', b: '28 m', c },
  say: 'A right-angled triangle. The two sides that make the right angle are 28 metres and 45 metres. Its hypotenuse is ' + Q(c) });
// 2: hypotenuse 65 cm, shorter side 33 cm, turned
const T2 = q => more(triAt(56, 33, 25), { k: 3.7, s: 1.1, labs: { a: q, b: '33 cm', c: '65 cm' },
  say: 'A right-angled triangle turned so that no side is level. Its hypotenuse is 65 centimetres and one shorter side is 33 centimetres. Its other shorter side is ' + Q(q) });
// 3: sides 30, 18 and 24 cm, the 30 cm side along the bottom
const T3 = more(triFlat(18, 24), { k: 7, pad: [26, 50, 28, 50], labs: { a: '18 cm', b: '24 cm', c: '30 cm' },
  say: 'A triangle with sides of 30, 18 and 24 centimetres. The 30 centimetre side is along the bottom, and the angle opposite it is marked as a right angle' });
// 4: shorter sides in the ratio 5 to 8, hypotenuse upright on the left, no labels
const HY = Math.sqrt(89);
const T4 = { A: [0, 0], B: [0, HY], C: [40 / HY, 64 / HY], k: 21, pad: [14, 16, 16, 16],
  names: { a: 'The shorter sloping side, at the top', b: 'The longer sloping side, at the bottom', c: 'The upright side, on the left' },
  say: 'A right-angled triangle with its right angle on the right. Two sides slope away from the right angle to the left, one up and one down. The third side stands upright on the left' };
// 5: three triangles, each with one side to find
const PK_PAD = [24, 50, 26, 50];
const TA = more(triAt(9, Math.sqrt(115), 90), { k: 9.5, pad: PK_PAD, labs: { a: '9 cm', b: '?', c: '14 cm' },
  say: 'Triangle A. The right angle is at the bottom right. The side opposite the right angle is 14 centimetres, the upright side beside the right angle is 9 centimetres, and the side along the bottom is marked with a question mark' });
const TB = more(triFlat(6, 13), { k: 9.5, pad: PK_PAD, labs: { a: '6 cm', b: '13 cm', c: '?' },
  say: 'Triangle B. The right angle is at the top. The two sloping sides that make it are 6 centimetres and 13 centimetres. The side along the bottom, opposite the right angle, is marked with a question mark' });
const TC = more(triAt(Math.sqrt(156), 10, 180), { k: 9.5, pad: PK_PAD, labs: { a: '?', b: '10 cm', c: '16 cm' },
  say: 'Triangle C. The right angle is at the top right. The side opposite the right angle is 16 centimetres, the upright side beside the right angle is 10 centimetres, and the side along the top is marked with a question mark' });
// 6: shorter sides 8 cm and 11 cm
const T6 = c => more(triAt(8, 11, 180), { k: 14, s: 1.05, labs: { a: '8 cm', b: '11 cm', c },
  say: 'A right-angled triangle with its right angle at the top right. The two sides that make the right angle are 8 centimetres and 11 centimetres. Its hypotenuse is ' + Q(c) });
// 7: sides 6, 13 and 10 cm (the longest is written in the middle)
const T7 = more(tri3(13, 6, 10), { k: 14, pad: [24, 50, 26, 50], labs: { a: '13 cm', b: '6 cm', c: '10 cm' },
  say: 'A wide, flat triangle with sides of 13, 6 and 10 centimetres. The angle opposite the 13 centimetre side is wider than a right angle' });
// 8: a ladder 4.1 m long that reaches 4 m up a wall
const LADDER = q => more(triAt(0.9, 4, 0), { k: 44, s: 1, ext: 0.4, pad: [8, 70, 26, 62], labs: { a: q, b: '4 m', c: '4.1 m' },
  say: 'A ladder 4.1 metres long leans against a wall and touches it 4 metres above the ground. The distance along the ground from the wall to the foot of the ladder is ' + Q(q) });
const LADDER_HINT = 'The ladder is the hypotenuse, because it is opposite the right angle between the wall and the ground. Square 4.1, subtract the square of 4, then take the square root.';
// 9: the triangle with sides 21, 28 and 35
const T9 = more(triAt(28, 21, 0), { k: 6, labs: { a: '28', b: '21', c: '35' }, say: 'A right-angled triangle with sides 21, 28 and 35' });

const cards = [

/* 1 */ {
  from: PT,
  prompt: 'The two shorter sides of this right-angled triangle are 28 m and 45 m. How long is its hypotenuse?',
  why: () => whyBox(rightTri(more(T1('53 m'), { k: 3.6, s: 1 })), 15, [
    'The hypotenuse is opposite the right angle, so add the squares of the other two sides: ' + mx('28² + 45² = 784 + 2025 = 2809') + '.',
    'That is the square of the hypotenuse. ' + rt('2809') + mx(' = 53') + ', so the hypotenuse is 53 m. It is longer than 45 m and shorter than ' + mx('28 + 45 = 73') + ' m.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(T1('? m'))),
    label: 'Hypotenuse =', post: 'm', ans: 53,
    fb: v => v === 73 ? '73 is ' + mx('28 + 45') + ', the two lengths added. The theorem is about the squares on the sides: square each length first, then add the squares.'
      : v === 2809 ? '2809 is ' + mx('28² + 45²') + ', which is the square of the hypotenuse. The hypotenuse is the number that multiplied by itself makes 2809.'
      : near(v, 1404.5) || v === 1405 ? 'That halves 2809. Undoing a square is not halving: take the square root.'
      : near(v, 35.2) || v === 35 ? 'That subtracts the squares. Subtracting finds a shorter side. The side to find here is opposite the right angle, so it is the longest side.'
      : v === 17 ? '17 is ' + mx('45 − 28') + '. The hypotenuse is the longest side of the triangle, so it is more than 45 m.'
      : v === 146 ? 'That doubles each length. Squaring multiplies a number by itself: ' + mx('45²') + ' is ' + mx('45 × 45') + '.'
      : v === 1260 ? '1260 is ' + mx('28 × 45') + '. Each length is multiplied by itself, not by the other length.'
      : v === 5329 ? 'That adds the lengths and then squares. Do it the other way round: square each length first, then add the squares.'
      : v === 784 || v === 2025 ? 'That is the square of one of the shorter sides. Add the squares of both, then take the square root.'
      : v <= 45 ? 'The hypotenuse is opposite the right angle, so it is the longest side of the triangle. It is more than 45 m.' : '',
    hint: 'Square each of the two shorter sides, add the two squares, then take the square root.',
    win: mx('28² + 45² = 784 + 2025 = 2809') + ', and ' + rt('2809') + mx(' = 53') + '. The hypotenuse is 53 m.',
    done: pic => pic.update(rightTri(T1('53 m')))
  })
},

/* 2 */ {
  from: FS,
  prompt: 'The hypotenuse of this right-angled triangle is 65 cm and one shorter side is 33 cm. How long is the other shorter side?',
  why: () => whyBox(rightTri(more(T2('56 cm'), { k: 2.9, s: 1 })), 15, [
    'The hypotenuse is known, so the side to find is a shorter side. Subtract: ' + mx('65² − 33² = 4225 − 1089 = 3136') + '.',
    rt('3136') + mx(' = 56') + ', so the side is 56 cm. Adding the squares gives about 72.9 cm, which is longer than the hypotenuse, so it cannot be right.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(T2('? cm'))),
    label: 'Shorter side =', post: 'cm', ans: 56,
    fb: shortFb(65, 33, 'cm', v => v === 4225 || v === 1089 ? 'That is the square of one of the lengths. Subtract the two squares, then take the square root.' : ''),
    hint: SHORT_HINT,
    win: mx('65² − 33² = 4225 − 1089 = 3136') + ', and ' + rt('3136') + mx(' = 56') + '. The side is 56 cm, shorter than the hypotenuse.',
    done: pic => pic.update(rightTri(T2('56 cm')))
  })
},

/* 3 */ {
  from: RA,
  prompt: 'A triangle has sides of 30 cm, 18 cm and 24 cm. Is it right-angled?',
  why: () => whyBox(rightTri(T3), 15, [
    'c is the longest side, 30 cm, wherever it is written: ' + mx('18² + 24² = 324 + 576 = 900') + ', and ' + mx('30² = 900') + '.',
    'The two numbers are equal, so the angle opposite the 30 cm side is a right angle. With 24 as c the test gives ' + mx('30² + 18² = 1224') + ' against ' + mx('24² = 576') + ', which tests nothing.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: ['No, because ' + mx('30² + 18²') + ' does not equal ' + mx('24²'), 'Yes, because ' + mx('18² + 24²') + ' equals ' + mx('30²'), 'It cannot be told from the side lengths'], right: 1,
    fb: ['That uses 24 cm, the last side in the list, as c. c must be the longest side, wherever it is written. ' + mx('18² + 24²') + ' is ' + mx('324 + 576') + ', and ' + mx('30²') + ' is 900. Compare them.', '',
      'The three side lengths fix the shape of a triangle, so they do decide its angles. ' + mx('18² + 24²') + ' is ' + mx('324 + 576') + ', and ' + mx('30²') + ' is 900. Compare them.'],
    win: 'Yes. ' + mx('18² + 24² = 324 + 576 = 900') + ', and ' + mx('30² = 900') + '. The right angle is opposite the 30 cm side.'
  })
},

/* 4 */ {
  from: PT,
  prompt: 'Tap the hypotenuse of this right-angled triangle.',
  why: () => whyBox(triPic(more(T4, { k: 17, sel: 'c' })), 8, [
    'Find the right angle first. The two sloping sides meet there, so neither of them is the hypotenuse.',
    'The hypotenuse is the third side, opposite the right angle, and it is the longest. Here it stands upright. It can also lie flat or slope.'
  ]),
  build(stage, ctl, ctx) {
    const tri = makeTri(stage, T4, ctx);
    return {
      check() {
        const s = tri.sel();
        if (s === 'c') return true;
        tri.mark('bad');
        return s === 'b' ? 'That side is long and it slopes, but it is one of the two sides that make the right angle. The hypotenuse does not touch the right angle.'
          : 'That side slopes, but it is one of the two sides that make the right angle, and it is the shortest side. The hypotenuse does not touch the right angle.';
      },
      win: () => 'The upright side is the hypotenuse. It is opposite the right angle and it is the longest side, even though it does not slope.',
      won() { tri.mark('good'); tri.lock(); },
      solve() { tri.set('c'); }
    };
  }
},

/* 5 */ {
  from: FS,
  prompt: 'Each of these right-angled triangles has one side to find. For each triangle, do you add the squares of the two sides you know, or subtract them?',
  why: () => whyBox(triPic(more(TB, { s: 1.05 })), 13, [
    'Find the right angle first. The side opposite it is the hypotenuse. In triangle B that is the side to find, so add: ' + mx('6² + 13²') + '.',
    'In A and C the hypotenuse is known (14 cm and 16 cm), so the side to find is a shorter side. Subtract: ' + mx('14² − 9²') + ' and ' + mx('16² − 10²') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const right = [1, 0, 1];
    const pk = makePick(ctl, [{ q: 'Triangle A', pic: triPic(TA) }, { q: 'Triangle B', pic: triPic(TB) }, { q: 'Triangle C', pic: triPic(TC) }], ['Add', 'Subtract'], ctx);
    const fb = [
      'In triangle A, the 14 cm side is opposite the right angle, so the hypotenuse is already known. Is the square on the side to find bigger or smaller than the square on the hypotenuse?',
      'In triangle B, the right angle is at the top, so the side along the bottom is opposite it. That makes the side to find the hypotenuse. How do the squares on the other two sides make the square on the hypotenuse?',
      'In triangle C, the 16 cm side is opposite the right angle, so the hypotenuse is already known. Is the square on the side to find bigger or smaller than the square on the hypotenuse?'];
    return {
      check() {
        const p = pk.picks(), wrong = [0, 1, 2].filter(i => p[i] !== right[i]);
        if (!wrong.length) return true;
        wrong.forEach(i => pk.mark(i, 'bad'));
        return fb[wrong[0]];
      },
      win: () => 'Add only when the side to find is the hypotenuse, as in triangle B. In A and C the hypotenuse is known, so subtract.',
      won() { [0, 1, 2].forEach(i => pk.mark(i, 'good')); pk.lock(); },
      solve() { pk.set(right); }
    };
  }
},

/* 6 */ {
  from: PT,
  prompt: 'Find the length of the hypotenuse of this right-angled triangle, to one decimal place.',
  sub: 'Use a calculator.',
  why: () => whyBox(rightTri(more(T6('13.6 cm'), { k: 11, s: 1 })), 14, [
    mx('8² + 11² = 64 + 121 = 185') + ', which is the square of the hypotenuse.',
    '185 is not a square number, so its square root is not a whole number: ' + rt('185') + mx(' = 13.601…') + ', which is 13.6 cm to one decimal place.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(T6('? cm'))),
    label: 'Hypotenuse =', post: 'cm', ans: 13.6, dp: 1, exact: Math.sqrt(185),
    fb: v => v === 19 ? '19 is ' + mx('8 + 11') + ', the two lengths added. The theorem is about the squares on the sides: square each length first, then add the squares.'
      : v === 185 ? '185 is ' + mx('8² + 11²') + ', which is the square of the hypotenuse. Take its square root.'
      : near(v, 92.5) || v === 93 ? 'That halves 185. Undoing a square is not halving: take the square root.'
      : near(v, 7.55) ? 'That subtracts the squares. Subtracting finds a shorter side. The side to find here is opposite the right angle, so it is the longest side.'
      : v === 88 ? '88 is ' + mx('8 × 11') + '. Each length is multiplied by itself, not by the other length.'
      : v === 38 ? 'That doubles each length. Squaring multiplies a number by itself: ' + mx('11²') + ' is ' + mx('11 × 11') + '.'
      : v === 361 ? 'That adds the lengths and then squares. Do it the other way round: square each length first, then add the squares.'
      : v === 14 || v === 13 ? 'The question asks for one decimal place. Keep the first digit after the decimal point, and use the next digit to decide whether it rounds up.'
      : v === 13.7 ? 'Look at the second digit after the decimal point of the square root. Is it 5 or more?'
      : v <= 11 ? 'The hypotenuse is opposite the right angle, so it is the longest side of the triangle. It is more than 11 cm.' : '',
    hint: 'Square each of the two shorter sides, add the two squares, then take the square root and round it to one decimal place.',
    win: mx('8² + 11² = 64 + 121 = 185') + ', and ' + rt('185') + ' is 13.6 to one decimal place. The hypotenuse is about 13.6 cm.',
    done: pic => pic.update(rightTri(T6('13.6 cm')))
  })
},

/* 7 */ {
  from: RA,
  prompt: 'A triangle has sides of 6 cm, 13 cm and 10 cm. What kind of triangle is it?',
  why: () => whyBox(triPic(more(T7, { k: 12 })), 15, [
    'The longest side is 13 cm, so c is 13: ' + mx('6² + 10² = 36 + 100 = 136') + ', and ' + mx('13² = 169') + '.',
    mx('c²') + ' is more than ' + mx('a² + b²') + ', so the longest side is longer than it would be at a right angle. The angle opposite it is obtuse.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: ['Acute-angled', 'Right-angled', 'Obtuse-angled'], right: 2, cls: 'cp-three-c',
    fb: ['Two things to check. c must be the longest side, 13 cm, wherever it is written. And think of a corner opening: the wider the angle, the longer the side opposite it, so the bigger ' + mx('c²') + ' is beside ' + mx('a² + b²') + '.',
      'For a right angle the two numbers are equal. Work out ' + mx('6² + 10²') + ' and ' + mx('13²') + ' and compare them.', ''],
    win: 'Obtuse-angled. ' + mx('6² + 10² = 136') + ' and ' + mx('13² = 169') + '. ' + mx('c²') + ' is more than ' + mx('a² + b²') + ', so the angle opposite the 13 cm side is wider than a right angle.'
  })
},

/* 8 */ {
  from: FS,
  prompt: 'A ladder 4.1 m long leans against a wall and reaches 4 m up the wall. How far is the foot of the ladder from the wall?',
  sub: 'The wall meets the ground at a right angle. Use a calculator.',
  why: () => whyBox(rightTri(more(LADDER('0.9 m'), { k: 36 })), 10, [
    'The ladder is opposite the right angle, so it is the hypotenuse. Subtract: ' + mx('4.1² − 4² = 16.81 − 16 = 0.81') + '.',
    rt('0.81') + mx(' = 0.9') + ', because ' + mx('0.9 × 0.9 = 0.81') + '. The foot of the ladder is 0.9 m from the wall.'
  ]),
  build: typed({
    draw: stage => makePic(stage, rightTri(LADDER('? m'))),
    label: 'Distance from the wall =', post: 'm', ans: 0.9,
    fb: shortFb(4.1, 4, 'm', v => v === 9 || v === 81 || v === 90 ? 'Check the decimal points. ' + mx('4.1²') + ' is ' + mx('4.1 × 4.1') + ', which is a little more than 16.'
      : v === 0.09 ? 'Check the square root: ' + mx('0.09 × 0.09') + ' is 0.0081, not 0.81.'
      : v === 16.81 || v === 16 ? 'That is the square of one of the lengths. Subtract the two squares, then take the square root.'
      : v < 1 && ![0.1, 0.81, 0.8, 0.405, 0.41, 0.4, 0.2, 0.01].includes(v) ? LADDER_HINT : ''),
    hint: LADDER_HINT,
    win: mx('4.1² − 4² = 16.81 − 16 = 0.81') + ', and ' + rt('0.81') + mx(' = 0.9') + '. The foot of the ladder is 0.9 m from the wall.',
    done: pic => pic.update(rightTri(LADDER('0.9 m')))
  })
},

/* 9 */ {
  from: RA,
  prompt: 'Which of these are Pythagorean triples? Choose all that are.',
  why: () => whyBox(rightTri(T9), 14, [
    mx('21² + 28² = 441 + 784 = 1225 = 35²') + ', ' + mx('11² + 60² = 3721 = 61²') + ' and ' + mx('14² + 48² = 2500 = 50²') + '.',
    mx('7² + 11² = 170') + ', not ' + mx('13² = 169') + '. ' + mx('8² + 10² = 164') + ', not ' + mx('12² = 144') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const items = ['(7, 11, 13)', '(21, 28, 35)', '(8, 10, 12)', '(11, 60, 61)', '(14, 48, 50)'], right = [1, 3, 4];
    const ch = makeChoices(ctl, items.map(t => mx(t)), ctx, true);
    return {
      check() {
        const s = ch.sel(), extra = s.filter(i => !right.includes(i)), missed = right.filter(i => !s.includes(i));
        if (!extra.length && !missed.length) return true;
        extra.forEach(i => ch.mark(i, 'bad'));
        if (extra.includes(0)) return 'Check (7, 11, 13): work out ' + mx('7² + 11²') + ' and compare it with ' + mx('13²') + '. Close is not equal.';
        if (extra.includes(2)) return 'Check (8, 10, 12): work out ' + mx('8² + 10²') + ' and compare it with ' + mx('12²') + '. Numbers that go up in equal steps are not enough.';
        return missed.length === 1 ? 'Those are triples, and there is one more. Test each of the others: square the two smaller numbers, add, and compare with the square of the largest.'
          : 'There are more triples than that. Test each set: square the two smaller numbers, add, and compare with the square of the largest.';
      },
      win: () => '(21, 28, 35), (11, 60, 61) and (14, 48, 50) are triples. (21, 28, 35) is 7 times (3, 4, 5), and (14, 48, 50) is 2 times (7, 24, 25).',
      won() { right.forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set(right); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
