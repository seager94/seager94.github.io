// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['area', 'perpendicular height'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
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

// A typed number. post: the unit shown after the box. A decimal is read as well, so that a wrong
// answer such as 58.5 can get its own feedback; a typed $, comma or space is ignored.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="at-box">' +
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
const whyBox = (pic, width, lines) => '<div class="at-wy"><div class="at-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="at-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
// One triangle, drawn from its numbers. All lengths are in units; k is the number of pixels to a unit.
// The base runs from 0 to b along the bottom and the top is a units along and ht units up
// (a < 0 or a > b: the top is past the end of the base, so the height falls outside the triangle).
// o: { b, ht, a, k,
//      turn: true draws the base down the left side, with the height running across,
//      grid: true draws the square grid, gx: [from, to] sets how far the grid runs across (default: just the triangle),
//      unit: a label under the first grid square ('1 cm'),
//      rect: true draws the surrounding rectangle (dashed), hgt: true draws the perpendicular height (dashed, with a
//      right-angle mark at its foot; when it falls outside, the base is extended to meet it),
//      fill: 'known' (yellow, the default), 'q' (blue: the area to find) or 'plain',
//      halves: [left, right] shades the two right-angled triangles either side of the height ('known', 'q' or 'plain'),
//      rail: true draws the line through the top parallel to the base, with matching arrowheads on the two,
//      knob: true draws a handle on the top (makeSlide),
//      labs: { base, left, right, hgt, ext: length labels, written outside the shape beside their lines (left is the
//              side from the start of the base to the top, right the side from its end, ext the extension of the base);
//              inL, inR, mid: written inside the left half, the right half and the whole triangle; top: above the picture.
//              A label that starts with ? is blue (still to find). mid may be [text, across, up] to place it. },
//      at: { left: 0.3 } moves a side's label along its side (0 = bottom, 1 = top; default halfway),
//      tap: true makes each labelled line a button, sel: the line chosen (blue),
//      pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page, say: the description }
const TRI_PAD = [14, 14, 30, 14];
function triBox(o) {
  const gx0 = o.gx ? o.gx[0] : Math.min(0, o.a), gx1 = o.gx ? o.gx[1] : Math.max(o.b, o.a), pad = o.pad || TRI_PAD;
  const uw = o.turn ? o.ht : gx1 - gx0, uh = o.turn ? gx1 - gx0 : o.ht;
  return { gx0, gx1, pad, W: pad[3] + uw * o.k + pad[1], H: pad[0] + uh * o.k + pad[2] };
}
// The four lines a label or a tap can belong to, as pairs of points in units.
const triLines = o => ({ base: [[0, 0], [o.b, 0]], left: [[0, 0], [o.a, o.ht]], right: [[o.b, 0], [o.a, o.ht]], hgt: [[o.a, 0], [o.a, o.ht]] });
function triSvg(o, live) {
  const { gx0, gx1, pad, W, H } = triBox(o), k = o.k, b = o.b, ht = o.ht, a = o.a, labs = o.labs || {}, at = o.at || {};
  const P = (x, y) => o.turn ? [pad[3] + y * k, pad[0] + (x - gx0) * k] : [pad[3] + (x - gx0) * k, pad[0] + (ht - y) * k];
  const A = P(0, 0), B = P(b, 0), C = P(a, ht), F = P(a, 0);
  const cen = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
  const n1 = v => v.toFixed(1), pts = a2 => a2.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
  const line = (cls, p, q, more2) => '<line class="' + cls + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"' + (more2 || '') + '/>';
  const txt = (cls, x, y, anchor, t) => '<text class="at-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  // a label beside the line pq, on the side away from the point `away`, t of the way from p to q
  const beside = (p, q, away, t, label, cls) => {
    const x0 = p[0] + (q[0] - p[0]) * t, y0 = p[1] + (q[1] - p[1]) * t;
    let nx = -(q[1] - p[1]), ny = q[0] - p[0];
    const len = Math.hypot(nx, ny); nx /= len; ny /= len;
    if ((x0 - away[0]) * nx + (y0 - away[1]) * ny < 0) { nx = -nx; ny = -ny; }
    return txt(cls, x0 + nx * 9, y0 + ny * 9 + (ny > 0.5 ? 13 : ny < -0.5 ? -2 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label);
  };
  // which side of the height its label goes: outside when the height is outside, otherwise in the wider part
  const hs = o.hside || (a > b ? 1 : a < 0 ? -1 : a === 0 ? -1 : a === b ? 1 : a >= b / 2 ? -1 : 1);
  const sel = o.sel || null, on = key => sel === key ? ' sel' : '';
  let s = '';
  if (o.grid) {
    for (let x = gx0; x <= gx1; x++) s += line('at-gl', P(x, 0), P(x, ht));
    for (let y = 0; y <= ht; y++) s += line('at-gl', P(gx0, y), P(gx1, y));
  }
  const fill = o.halves ? 'plain' : o.fill || 'known';
  if (o.halves) s += '<polygon class="at-half ' + o.halves[0] + '" points="' + pts([A, F, C]) + '"/><polygon class="at-half ' + o.halves[1] + '" points="' + pts([F, B, C]) + '"/>';
  if (o.rect) s += '<polygon class="at-rect" points="' + pts([P(Math.min(0, a), 0), P(Math.max(b, a), 0), P(Math.max(b, a), ht), P(Math.min(0, a), ht)]) + '"/>';
  if (o.rail) {
    const chev = p => '<path class="at-chev" d="M' + n1(p[0] - 5) + ' ' + n1(p[1] - 5) + 'l5 5l-5 5"/>';
    s += line('at-rail', P(gx0, ht), P(gx1, ht)) + chev(P(b - 0.5, 0)) + chev(P(gx1 - 0.5, ht));
  }
  s += '<polygon class="at-tri ' + fill + '" points="' + pts([A, B, C]) + '"/>';
  if (o.hgt) {
    if (a > b) s += line('at-dash', B, F); else if (a < 0) s += line('at-dash', A, F);
    s += line('at-dash' + on('hgt'), F, C);
    const ux = P(a - hs, 0), u = [(ux[0] - F[0]) / k * 9, (ux[1] - F[1]) / k * 9], v = [(C[0] - F[0]) / (ht * k) * 9, (C[1] - F[1]) / (ht * k) * 9];
    s += '<path class="at-ra" d="M' + n1(F[0] + u[0]) + ' ' + n1(F[1] + u[1]) + 'L' + n1(F[0] + u[0] + v[0]) + ' ' + n1(F[1] + u[1] + v[1]) + 'L' + n1(F[0] + v[0]) + ' ' + n1(F[1] + v[1]) + '"/>';
  }
  const L = triLines(o), px = key => L[key].map(p => P(p[0], p[1]));
  if (sel && sel !== 'hgt') s += line('at-pk', px(sel)[0], px(sel)[1]);
  if (labs.base) s += beside(A, B, C, at.base || 0.5, labs.base, on('base'));
  if (labs.left) s += beside(A, C, cen, at.left || 0.5, labs.left, on('left'));
  if (labs.right) s += beside(B, C, cen, at.right || 0.5, labs.right, on('right'));
  if (labs.hgt) s += beside(F, C, P(a - hs, ht / 2), at.hgt || 0.5, labs.hgt, on('hgt'));
  if (labs.ext) s += beside(a > b ? B : A, F, C, 0.5, labs.ext);
  const inside = (label, x, y) => { const p = P(x, y); return txt('in', p[0], p[1] + 5.5, 'middle', label); };
  if (labs.inL) s += inside(labs.inL, a * 2 / 3, ht / 3);
  if (labs.inR) s += inside(labs.inR, (2 * a + b) / 3, ht / 3);
  if (labs.mid) s += Array.isArray(labs.mid) ? inside(labs.mid[0], labs.mid[1], labs.mid[2]) : inside(labs.mid, (a + b) / 3, ht / 3);
  if (labs.top) s += txt('', (P(Math.min(0, a), ht)[0] + P(Math.max(b, a), ht)[0]) / 2, pad[0] - 7, 'middle', labs.top);
  if (o.unit && !o.turn) {
    const p = P(gx0, 0), y = p[1] + 9;
    s += '<path class="at-un" d="M' + n1(p[0]) + ' ' + (y - 4) + 'v8M' + n1(p[0]) + ' ' + y + 'h' + k + 'M' + n1(p[0] + k) + ' ' + (y - 4) + 'v8"/><text class="at-unl" x="' + n1(p[0] + k / 2) + '" y="' + (y + 17) + '" text-anchor="middle">' + o.unit + '</text>';
  }
  if (live && o.tap) ['base', 'left', 'right', 'hgt'].filter(key => labs[key]).forEach(key => {
    // the middle of the line, so that two lines that meet do not share a tap target
    const [p, q] = px(key), m = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    s += line('at-hit', m(0.18), m(0.82), ' data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + (sel === key) + '" aria-label="The line labelled ' + labs[key] + '"');
  });
  if (o.knob) {
    s += '<circle class="at-knob" cx="' + n1(C[0]) + '" cy="' + n1(C[1]) + '" r="9"/>';
    if (live) s += '<circle class="at-grab" cx="' + n1(C[0]) + '" cy="' + n1(C[1]) + '" r="17" tabindex="0" role="slider" aria-label="Top of the triangle, in centimetres along the line" aria-valuemin="' + o.lo + '" aria-valuemax="' + o.hi + '" aria-valuenow="' + a + '"/>';
  }
  return '<svg class="at-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && (o.tap || o.knob) ? 'group' : 'img') + '" aria-label="' + (o.say || 'A triangle') + '">' + s + '</svg>';
}
const triWidth = o => 'width:min(100%,' + (triBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';

// A still, labelled triangle, as HTML (for bridges, Why? panels and rows of pictures).
const triPic = o => '<div class="at-pic" style="' + triWidth(o) + '">' + triSvg(o, false) + '</div>';

// A triangle on a square grid inside its surrounding rectangle. update(more) redraws it with changes.
// With o.tap the student taps one labelled line; sel() is the line chosen ('base', 'left', 'right' or 'hgt').
function triGrid(host, o, onchange) {
  o = Object.assign({}, o);
  const box = h('<div class="at-pic" style="' + triWidth(o) + '"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = triSvg(o, !locked);
    if (focus) { const el = box.querySelector('.at-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(key, byKey) {
    if (locked || !key) return;
    o.sel = key; box.classList.remove('bad', 'good');
    draw(byKey ? key : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.at-hit'); if (el) tap(el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.at-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(el.dataset.k, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel || null,
    set(key) { o.sel = key; draw(); },
    update(more2) { Object.assign(o, more2); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// The same triangle with a top the student slides along a line parallel to the base. The top snaps to grid points
// from o.lo to o.hi; drag the handle, use the arrow keys on it, or tap the buttons either side of the picture.
// onmove(a) is called after each move. a() is where the top is; set(a), update(more) and lock() as for triGrid.
function makeSlide(host, o, ctx, onmove) {
  o = Object.assign({ grid: true, rail: true, knob: true, hgt: true, gx: [Math.min(0, o.lo), Math.max(o.b, o.hi)] }, o);
  const wrap = h('<div class="at-slide"><button type="button" class="at-step" aria-label="Slide the top 1 centimetre to the left">◀</button>' +
    '<div class="at-pic" style="' + triWidth(o) + '"></div><button type="button" class="at-step" aria-label="Slide the top 1 centimetre to the right">▶</button></div>');
  const pic = $('.at-pic', wrap), steps = wrap.querySelectorAll('.at-step');
  let locked = false, drag = false;
  function draw(focus) {
    pic.innerHTML = triSvg(o, !locked);
    steps[0].disabled = locked || o.a <= o.lo; steps[1].disabled = locked || o.a >= o.hi;
    if (focus) { const g = $('.at-grab', pic); if (g) g.focus({ preventScroll: true }); }
  }
  function go(a, focus) {
    a = Math.max(o.lo, Math.min(o.hi, Math.round(a)));
    if (locked || a === o.a) return;
    o.a = a; draw(focus);
    if (onmove) onmove(a);
  }
  steps[0].onclick = () => go(o.a - 1); steps[1].onclick = () => go(o.a + 1);
  pic.addEventListener('pointerdown', e => { if (locked || !e.target.closest('.at-grab')) return; drag = true; try { pic.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
  pic.addEventListener('pointermove', e => {
    if (!drag) return;
    const svg = $('svg', pic), r = svg.getBoundingClientRect(), bx = triBox(o);
    go(bx.gx0 + ((e.clientX - r.left) / r.width * bx.W - bx.pad[3]) / o.k);
  });
  const drop = () => { drag = false; };
  pic.addEventListener('pointerup', drop); pic.addEventListener('pointercancel', drop);
  pic.addEventListener('keydown', e => {
    if (!e.target.closest('.at-grab') || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault(); go(o.a + (e.key === 'ArrowLeft' ? -1 : 1), true);
  });
  draw();
  host.append(wrap);
  return {
    a: () => o.a,
    set(a) { o.a = a; draw(); },
    update(more2) { Object.assign(o, more2); draw(); },
    lock() { locked = true; steps.forEach(b => { b.hidden = true; }); draw(); }
  };
}

// Four triangles on one 1 cm grid (card 14). A is yellow; B, C and D are the ones to compare with it (purple).
// Each is [name, the two ends of its base, its top], in grid units from the bottom left.
const FOUR = [['A', [0, 4], [4, 4], [1, 8]], ['B', [5, 4], [9, 4], [12, 8]], ['C', [0, 0], [8, 0], [3, 2]], ['D', [9, 0], [14, 0], [11, 3]]];
function fourPic() {
  const k = 24, p0 = 8, W = 14 * k + 2 * p0, H = 8 * k + 2 * p0, P = p => [p0 + p[0] * k, p0 + (8 - p[1]) * k];
  let s = '';
  for (let x = 0; x <= 14; x++) s += '<line class="at-gl" x1="' + (p0 + x * k) + '" y1="' + p0 + '" x2="' + (p0 + x * k) + '" y2="' + (p0 + 8 * k) + '"/>';
  for (let y = 0; y <= 8; y++) s += '<line class="at-gl" x1="' + p0 + '" y1="' + (p0 + y * k) + '" x2="' + (p0 + 14 * k) + '" y2="' + (p0 + y * k) + '"/>';
  FOUR.forEach(t => {
    const q = t.slice(1).map(P), cx = (q[0][0] + q[1][0] + q[2][0]) / 3, cy = (q[0][1] + q[1][1] + q[2][1]) / 3;
    s += '<polygon class="at-tri ' + (t[0] === 'A' ? 'known' : 'other') + '" points="' + q.map(p => p.join(',')).join(' ') + '"/>' +
      '<text class="at-l in" x="' + cx.toFixed(1) + '" y="' + (cy + 5.5).toFixed(1) + '" text-anchor="middle">' + t[0] + '</text>';
  });
  return '<div class="at-pic" style="width:min(100%,' + (W / 16).toFixed(2) + 'rem)"><svg class="at-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Four triangles on a 1 centimetre grid. ' +
    'A: base 4, height 4, top above the base. B: base 4, height 4, leaning so its top is 3 past the end of the base. C: base 8, height 2. D: base 5, height 3.">' + s + '</svg></div>';
}

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1): draws or changes the picture and returns it, label, post, ans, fb(v): feedback for one wrong value,
//      hint: feedback for any other, win, done(pic, p1): changes the picture once the answer is right, recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ans = makeAnswer(ctl, q.label, ctx, q.post);
  return Object.assign({
    pic,
    check() {
      const v = ans.value();
      if (v === q.ans) return true;
      ans.mark('bad');
      if (isNaN(v)) return NUM;
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};
const half = (b, ht) => mx('½ × ' + b + ' × ' + ht);

// the pictures, each drawn to scale from its numbers
const T1 = { b: 5, ht: 4, a: 0, k: 30, s: 1.3, grid: true, rect: true, unit: '1 cm', pad: [26, 14, 32, 14],
  say: 'A right-angled triangle on a 1 centimetre grid, 5 centimetres along the bottom and 4 centimetres up the left side. A dashed rectangle 5 centimetres by 4 centimetres surrounds it, and the triangle’s longest side is the rectangle’s diagonal' };
const T2 = { b: 7, ht: 4, a: 3, k: 30, s: 1.3, grid: true, rect: true, hgt: true, unit: '1 cm', pad: [10, 14, 32, 14],
  say: 'A triangle on a 1 centimetre grid inside a dashed rectangle 7 centimetres by 4 centimetres. Its base is the bottom of the rectangle and its top is on the far side, 3 centimetres from the left. A dashed height from the top cuts it into two right-angled triangles: 3 centimetres by 4 centimetres on the left, 4 centimetres by 4 centimetres on the right' };
const T3 = a => ({ b: 4, ht: 3, a, k: 24, s: 1.4, grid: true, rect: true, pad: [8, 8, 8, 8], say: 'A triangle inside a dashed rectangle 4 squares by 3 squares. Its base is the bottom of the rectangle and its top is on the far side, ' + a + (a === 1 ? ' square' : ' squares') + ' from the left' });
const T5 = { b: 14, ht: 12, a: 5, k: 15, s: 1.25, hgt: true, pad: [12, 56, 30, 56], labs: { base: '14 cm', left: '13 cm', right: '15 cm', hgt: '12 cm' },
  say: 'A triangle sitting on a 14 centimetre base. Its other two sides are 13 centimetres and 15 centimetres and both are slanted. A dashed line 12 centimetres long runs from the top to the base and meets the base at a right angle' };
const T6 = { b: 11, ht: 8, a: 6, k: 18, s: 1.3, hgt: true, pad: [12, 20, 30, 52], labs: { base: '11 cm', left: '10 cm', hgt: '8 cm' },
  say: 'A triangle with a base of 11 centimetres and a slanted side of 10 centimetres. A dashed line 8 centimetres long runs from the top to the base and meets the base at a right angle' };
const T7 = { b: 9, ht: 12, a: 5, k: 16, s: 1.3, turn: true, hgt: true, pad: [26, 20, 14, 52], labs: { base: '9 cm', left: '13 cm', hgt: '12 cm' },
  say: 'A triangle turned on its side. Its base is the vertical side on the left, 9 centimetres long. One slanted side is 13 centimetres. A dashed line 12 centimetres long runs across from the right-hand corner to the base and meets the base at a right angle' };
const T8 = { b: 7, ht: 8, a: 13, k: 17, s: 1.3, hgt: true, pad: [12, 52, 30, 14], labs: { base: '7 cm', right: '10 cm', hgt: '8 cm', ext: '6 cm' }, at: { right: 0.24 },
  say: 'A triangle that leans to the right. Its base is 7 centimetres. The top is past the end of the base, so the base is extended by a dashed line 6 centimetres long to meet the dashed height, which is 8 centimetres long and outside the triangle. The slanted side nearest the height is 10 centimetres' };
const T9 = { b: 4, ht: 12, a: 2, lo: 0, hi: 9, k: 17, s: 1.04, unit: '1 cm', pad: [14, 52, 32, 14],
  say: 'A triangle on a 1 centimetre grid with a base of 4 centimetres. Its top is on a line 12 centimetres above the base and parallel to it, and can slide along that line' };
const T9B = { a: 9, unit: null, labs: { base: '4 cm', left: '15 cm', right: '13 cm', hgt: '12 cm' }, at: { right: 0.2, left: 0.55 },
  say: 'The triangle leaning to the right: base 4 centimetres, slanted sides 15 centimetres and 13 centimetres. Its top is 5 centimetres past the end of the base, and the dashed height outside it is 12 centimetres' };
const T11 = { b: 10, ht: 6, a: 4, k: 18, s: 1.3, hgt: true, pad: [12, 20, 30, 20], labs: { base: '10 m', hgt: '6 m' }, say: 'A triangle with a base of 10 metres and a perpendicular height of 6 metres' };
const T12 = { b: 9, ht: 8, a: 3, k: 18, s: 1.3, hgt: true, pad: [12, 20, 30, 20], labs: { base: '9 cm', hgt: '?', mid: ['36 cm²', 5.5, 1.5] },
  say: 'A triangle with an area of 36 square centimetres and a base of 9 centimetres. Its perpendicular height is marked with a question mark' };
const T13 = { b: 6, ht: 5, a: 2, k: 26, s: 1.2, hgt: true, pad: [12, 20, 30, 20], labs: { base: '6 m', hgt: '5 m' }, say: 'A triangular shade sail with a base of 6 metres and a perpendicular height of 5 metres' };
const T15 = { b: 15, ht: 8, a: 6, k: 9, hgt: true, pad: [8, 20, 26, 52], labs: { base: '15 cm', left: '10 cm', hgt: '8 cm' }, at: { hgt: 0.3 },
  say: 'A triangle with a base of 15 centimetres, a slanted side of 10 centimetres and a perpendicular height of 8 centimetres' };
const SAME = a => ({ b: 4, ht: 4, a, k: 16, s: 1.5, hgt: true, grid: true, gx: [0, 7], rail: true, pad: [10, 8, 10, 8], say: 'A triangle with a base of 4 and a perpendicular height of 4. Its top is ' + a + ' along' });

const cards = [

/* 1 */ {
  prompt: 'On this 1 cm grid, the dashed rectangle has an area of 20 cm². What is the area of the blue triangle?',
  sub: 'Shade sails, roof gables and garden beds are often triangles. To buy the cloth or the paint for one, you need its area.',
  why: () => whyBox(triPic(more(T1, { labs: { mid: '10 cm²', top: 'Rectangle: 20 cm²' } })), 12, [
    'The rectangle is 5 cm by 4 cm, so its area is ' + mx('5 × 4 = 20 cm²') + '. Its diagonal cuts it into two triangles that are exactly the same.',
    'So the triangle is half of the rectangle: ' + mx('20 ÷ 2 = 10 cm²') + '.'
  ]),
  build: typed({
    draw: stage => triGrid(stage, more(T1, { fill: 'q', labs: { mid: '?', top: 'Rectangle: 20 cm²' } })),
    label: 'Area of the triangle =', post: 'cm²', ans: 10,
    fb: v => v === 20 ? 'That is the area of the whole rectangle. The triangle covers only part of it: how much?'
      : v === 9 ? '9 is ' + mx('5 + 4') + ', the two sides added. Start from the rectangle’s area: the triangle is part of it.'
      : v === 18 ? 'That is the distance around the rectangle. Start from its area: the triangle is part of it.' : '',
    hint: 'The triangle’s longest side is a diagonal of the rectangle. It cuts the rectangle into two equal triangles. What fraction of the rectangle is each one?',
    win: 'The triangle is half of the rectangle, and half of 20 cm² is 10 cm².',
    done: pic => pic.update({ fill: 'known', labs: { mid: '10 cm²', top: 'Rectangle: 20 cm²' } })
  })
},

/* 2 */ {
  prompt: 'The dashed height cuts this triangle into two right-angled triangles. What is the area of the blue one, on the left?',
  sub: 'Each square of the grid is 1 cm wide.',
  why: () => whyBox(triPic(more(T2, { halves: ['known', 'plain'], labs: { inL: '6 cm²' } })), 14, [
    'The left triangle sits in its own rectangle, 3 cm wide and 4 cm high: ' + mx('3 × 4 = 12 cm²') + '.',
    'The slanted side is that rectangle’s diagonal, so the triangle is half of it: ' + mx('12 ÷ 2 = 6 cm²') + '.'
  ]),
  build: typed({
    draw: stage => triGrid(stage, more(T2, { halves: ['q', 'plain'], labs: { inL: '?' } })),
    label: 'Area of the left triangle =', post: 'cm²', ans: 6,
    fb: v => v === 12 ? 'That is the whole 3 cm by 4 cm rectangle to the left of the height. The slanted side cuts that rectangle in two.'
      : v === 7 || v === 3 || v === 4 ? 'That comes from the lengths of the sides. For the area, start with the 3 cm by 4 cm rectangle to the left of the height.'
      : v === 5 ? 'That is the length of the slanted side. For the area, start with the 3 cm by 4 cm rectangle to the left of the height.' : '',
    hint: 'Look at the rectangle to the left of the dashed height: 3 cm wide and 4 cm high. The blue triangle’s slanted side is its diagonal.',
    win: 'Half of the 3 cm by 4 cm rectangle: half of 12 cm² is 6 cm².',
    done: pic => pic.update({ halves: ['known', 'plain'], labs: { inL: '6 cm²' } }),
    recap: 'The left triangle is half of a 3 cm by 4 cm rectangle: 6 cm².'
  }),
  then: {
    prompt: 'Now find the area of the whole triangle.',
    sub: 'The part on the right is half of its own rectangle too.',
    why: () => whyBox(triPic(more(T2, { halves: ['known', 'known'], labs: { inL: '6 cm²', inR: '8 cm²' } })), 14, [
      'Left: half of ' + mx('3 × 4 = 12') + ' is 6 cm². Right: half of ' + mx('4 × 4 = 16') + ' is 8 cm². Together: ' + mx('6 + 8 = 14 cm²') + '.',
      'The whole dashed rectangle is ' + mx('7 × 4 = 28 cm²') + '. The triangle is half of each piece, so it is half of the whole rectangle.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.update({ halves: ['known', 'q'], labs: { inL: '6 cm²' } }); return p1.pic; },
      label: 'Area of the whole triangle =', post: 'cm²', ans: 14,
      fb: v => v === 28 ? 'That is the whole 7 cm by 4 cm rectangle. The triangle leaves two corners of it uncovered.'
        : v === 8 ? 'That is the part on the right alone. The whole triangle is both parts together.'
        : v === 6 ? 'That is the part on the left alone. Find the part on the right in the same way and put the two together.'
        : v === 16 ? 'That is the 4 cm by 4 cm rectangle to the right of the height. The triangle on the right is half of it. Then add the left part.'
        : v === 22 ? 'That adds the whole 4 cm by 4 cm rectangle on the right. Only half of that rectangle is inside the triangle.' : '',
      hint: 'Find the right-hand triangle in the same way: it is half of the 4 cm by 4 cm rectangle to the right of the height. Then add the two parts.',
      win: mx('6 + 8 = 14 cm²') + '. That is half of the whole 7 cm by 4 cm rectangle, which is 28 cm².',
      done: pic => pic.update({ halves: ['known', 'known'], labs: { inL: '6 cm²', inR: '8 cm²' } })
    })
  }
},

/* 3 */ {
  prompt: 'Each triangle has its base along the bottom of its rectangle and its top on the far side. What fraction of its rectangle does a triangle like this cover?',
  why: () => whyBox('<div class="at-row">' + [1, 2].map(a => triPic(more(T3(a), { hgt: true, halves: ['known', 'known'] }))).join('') + '</div>', 15, [
    'Draw the height from the top. It cuts the rectangle into two smaller rectangles, and the triangle covers exactly half of each one.',
    'Half of one piece and half of the other make half of the whole rectangle, wherever the top is. Here every triangle covers 6 of the 12 squares.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="at-row">' + [1, 2, 4].map(a => triPic(T3(a))).join('') + '</div>'));
    const ch = makeChoices(ctl, ['One third', 'One half', 'It depends where the top is'], ctx);
    ch.wrap.classList.add('at-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Each rectangle has 12 squares. Look at the last picture, where the triangle’s slanted side is the rectangle’s diagonal. How many of the 12 squares does that triangle cover?';
        return 'On the last card the height cut the triangle into two parts, and each part was half of its own rectangle. Would that change if the height were further along?';
      },
      win: () => 'One half, wherever the top is. The height cuts the rectangle into two pieces, and the triangle covers half of each piece.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Area of a triangle = <b>half</b> of base × <b>perpendicular height</b>.',
  sub: 'The perpendicular height runs from the top to the base and meets the base at a right angle. Base × height is the rectangle around the triangle, and the triangle is half of it.',
  show(stage) {
    stage.append(h('<div class="at-col">' + triPic(more(T2, { grid: false, unit: null, pad: [10, 14, 30, 14], labs: { base: '7 cm', hgt: '4 cm' } })) + '<p class="at-eq">half of base × height = ' + half(7, 4) + mx(' = 14 cm²') + '</p></div>'));
  }
},

/* 5 */ {
  prompt: 'This triangle sits on its 14 cm base. Tap its perpendicular height.',
  sub: 'Tap a line. You can change your mind before you check.',
  why: () => whyBox(triPic(more(T5, { sel: 'hgt' })), 14, [
    'The perpendicular height is the 12 cm dashed line. It runs from the top to the base and meets the base at a right angle, shown by the small square.',
    'The 13 cm and 15 cm sides are slanted. They are both longer than the height, and neither meets the base at a right angle.'
  ]),
  build(stage, ctl, ctx) {
    const pic = triGrid(stage, more(T5, { tap: true }), () => ctx.touch(true));
    return {
      check() {
        const s = pic.sel();
        if (s === 'hgt') return true;
        pic.mark('bad');
        if (s === 'base') return 'That is the base itself. The height is measured from the base to the top, at a right angle to the base.';
        return 'That side is slanted, so it is longer than the height. The perpendicular height meets the base at a right angle: look for the small square that marks one.';
      },
      win: () => 'The 12 cm dashed line meets the base at a right angle, so it is the perpendicular height. The slanted sides are not heights.',
      won() { pic.mark('good'); pic.lock(); },
      solve() { pic.set('hgt'); pic.mark(''); }
    };
  }
},

/* 6 */ {
  prompt: 'Three lengths are marked on this triangle. What is its area?',
  why: () => whyBox(triPic(T6), 13, [
    'The base is 11 cm and the perpendicular height is 8 cm, the dashed line with the right-angle mark.',
    half(11, 8) + mx(' = ½ × 88 = 44 cm²') + '. The 10 cm side is slanted, so it is not used.'
  ]),
  build: typed({
    draw: stage => triGrid(stage, T6),
    label: 'Area =', post: 'cm²', ans: 44,
    fb: v => v === 55 ? 'That uses the 10 cm side as the height, but that side is slanted. The height must meet the base at a right angle.'
      : v === 88 ? 'That is base × height, the area of the whole rectangle around the triangle. How much of that rectangle does the triangle cover?'
      : v === 40 ? 'That pairs the 10 cm slanted side with the height. Use the base, and the length that meets the base at a right angle.'
      : v === 110 ? 'That multiplies the base by the 10 cm slanted side. Use the length that meets the base at a right angle, and remember that the triangle is half of its rectangle.' : '',
    hint: 'Area = half of base × perpendicular height. Choose the length that meets the base at a right angle, and leave the slanted side out.',
    win: 'Half of ' + mx('11 × 8 = 88') + ' is 44 cm². The 10 cm slanted side is not needed.'
  })
},

/* 7 */ {
  prompt: 'This triangle has been turned. Its base is the 9 cm side on the left. What is its area?',
  sub: 'A base does not have to be at the bottom. The height still meets it at a right angle.',
  why: () => whyBox(triPic(T7), 13, [
    'The base is the 9 cm side. The 12 cm dashed line meets it at a right angle, so that is the perpendicular height, even though it runs across the page.',
    half(9, 12) + mx(' = ½ × 108 = 54 cm²') + '. The 13 cm side is slanted, so it is not used.'
  ]),
  build: typed({
    draw: stage => triGrid(stage, T7),
    label: 'Area =', post: 'cm²', ans: 54,
    fb: v => v === 58.5 ? 'That pairs the base with the 13 cm side, which is slanted. Which length meets the 9 cm base at a right angle?'
      : v === 78 ? 'That pairs the 12 cm height with the 13 cm slanted side. The height goes with the side it meets at a right angle.'
      : v === 108 ? 'That is base × height, the area of the whole rectangle around the triangle. How much of that rectangle does the triangle cover?'
      : v === 117 ? 'That multiplies the base by the 13 cm slanted side. Use the length that meets the base at a right angle, and remember that the triangle is half of its rectangle.' : '',
    hint: 'Turn your head, or the screen, so the 9 cm base is at the bottom. Then use half of base × perpendicular height.',
    win: 'Half of ' + mx('9 × 12 = 108') + ' is 54 cm². The height ran across the page, and the 13 cm slanted side was not needed.'
  })
},

/* 8 */ {
  prompt: 'This triangle leans so far that its height falls outside it. Its base is 7 cm, and the dashed line past the base is 6 cm. What is its area?',
  why: () => whyBox(triPic(T8), 14, [
    'The base is the 7 cm side of the triangle. The perpendicular height is 8 cm: it is measured to the line of the base, outside the triangle.',
    half(7, 8) + mx(' = ½ × 56 = 28 cm²') + '. The 6 cm dashed part is not part of the base, and the 10 cm side is slanted.'
  ]),
  build: typed({
    draw: stage => triGrid(stage, T8),
    label: 'Area =', post: 'cm²', ans: 28,
    fb: v => v === 35 ? 'That uses the 10 cm side as the height, but that side is slanted. The height must meet the line of the base at a right angle.'
      : v === 52 ? 'That adds the 6 cm dashed part to the base. The base is only the side of the triangle itself.'
      : v === 56 ? 'That is base × height, the area of a whole rectangle. How much of that rectangle does a triangle cover?'
      : v === 24 ? 'That uses the 6 cm dashed part as the base. The dashed part is outside the triangle: the base is the solid side next to it.'
      : v === 104 ? 'That adds the 6 cm dashed part to the base, and it does not halve. The base is only the side of the triangle itself.'
      : v === 40 ? 'That pairs the 10 cm slanted side with the height. Use the base of the triangle and the height.' : '',
    hint: 'Area = half of base × perpendicular height. The base is the solid 7 cm side. The height is the dashed line with the right-angle mark.',
    win: 'Half of ' + mx('7 × 8 = 56') + ' is 28 cm². The 6 cm dashed part and the 10 cm slanted side are not needed.'
  })
},

/* 9 */ {
  prompt: 'Slide the top of this triangle along the line, which is parallel to the base. As the triangle leans, what happens to its area?',
  sub: 'Drag the blue dot or tap the arrows.',
  why: () => whyBox('<div class="at-row">' + [2, 7].map(a => triPic(SAME(a))).join('') + '</div>', 16, [
    'Area is half of base × perpendicular height. Sliding the top along a line parallel to the base changes neither of them.',
    'The slanted sides get longer and the triangle gets thinner, and the two changes balance. In this smaller example both triangles are ' + half(4, 4) + mx(' = 8') + ' squares.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeSlide(stage, T9, ctx);
    const ch = makeChoices(ctl, ['It gets bigger', 'It gets smaller', 'It stays the same'], ctx);
    ch.wrap.classList.add('at-three');
    return {
      pic,
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'The slanted sides do get longer. But area comes from the base and the perpendicular height. Slide the top and watch the dashed height: does it change? Does the base?';
        return 'The triangle does look thinner as it leans. But area comes from the base and the perpendicular height. Slide the top and watch the dashed height: does it change? Does the base?';
      },
      win: () => 'It stays the same. The base is still 4 cm and the perpendicular height is still 12 cm, so half of base × height does not change.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); },
      recap: () => 'Sliding the top along a line parallel to the base does not change the area.'
    };
  },
  then: {
    prompt: 'The top is now 5 cm past the end of the base. What is the area of this leaning triangle?',
    why: () => whyBox(triPic(more(T9, more(T9B, { hgt: true, grid: true, rail: true, gx: [0, 9] }))), 11, [
      'The base is 4 cm and the perpendicular height is 12 cm: ' + half(4, 12) + mx(' = ½ × 48 = 24 cm²') + '.',
      'That is the same area as the upright triangle. The 15 cm and 13 cm sides are slanted, so they are not used.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.set(9); p1.pic.lock(); p1.pic.update(more(T9B, { knob: false })); return p1.pic; },
      label: 'Area =', post: 'cm²', ans: 24,
      fb: v => v === 48 ? 'That is base × height, the area of a whole rectangle. How much of that rectangle does a triangle cover?'
        : v === 26 ? 'That uses a slanted side as the height. The height must meet the line of the base at a right angle.'
        : v === 30 || v === 60 ? 'That pairs two lengths that do not go together. A slanted side is not the height, and the 5 cm past the end of the base is not the base. Use the side of the triangle that lies along the bottom, and the dashed height.'
        : v === 97.5 ? 'That multiplies the two slanted sides. Area needs the base and the length that meets the line of the base at a right angle.'
        : v === 54 ? 'That adds the 5 cm past the end of the base to the base. The base is only the side of the triangle itself.'
        : v === 52 || v === 195 ? 'That uses a slanted side. Area needs the base and the length that meets the line of the base at a right angle.' : '',
      hint: 'Leaning did not change the area. Use half of base × perpendicular height, with the base of the triangle and the dashed height.',
      win: 'Half of ' + mx('4 × 12 = 48') + ' is 24 cm², the same as when the triangle stood upright. The 13 cm and 15 cm sides are not needed.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Same base and same perpendicular height: <b>same area</b>, however far the triangle leans.',
  sub: 'Each of these triangles has a base of 4 and a perpendicular height of 4, so each has an area of ' + half(4, 4) + mx(' = 8') + ' squares.',
  show(stage) { stage.append(h('<div class="at-row">' + [2, 4, 7].map(a => triPic(SAME(a))).join('') + '</div>')); }
},

/* 11 */ {
  prompt: 'This triangle has a base of 10 m and a perpendicular height of 6 m. Half of ' + mx('10 × 6') + ' is 30. Which is its area?',
  why: () => whyBox(triPic(T11), 12, [
    'Two lengths are multiplied: ' + mx('m × m = m²') + '. A square metre is a square with 1 m sides, and area counts how many of them fit.',
    'So the area is 30 m². Metres (m) measure a length and cubic metres (m³) measure the space inside a solid.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(triPic(T11)));
    const ch = makeChoices(ctl, [mx('30 m'), mx('30 m²'), mx('30 m³')], ctx);
    ch.wrap.classList.add('at-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Metres measure a length, such as one side. Here two lengths were multiplied: metres × metres.';
        return 'Cubic metres measure the space inside a solid, where three lengths are multiplied. Here only two lengths were multiplied.';
      },
      win: () => '30 m². Two lengths in metres are multiplied, so the area is in square metres.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 12 */ {
  prompt: 'A triangle has an area of 36 cm² and a base of 9 cm. What is its perpendicular height?',
  why: () => whyBox(triPic(more(T12, { labs: { base: '9 cm', hgt: '8 cm', mid: ['36 cm²', 5.5, 1.5] } })), 11, [
    'The area is half of base × height, so base × height is double the area: ' + mx('2 × 36 = 72') + '.',
    mx('9 × height = 72') + ', so the height is ' + mx('72 ÷ 9 = 8 cm') + '. Check: ' + half(9, 8) + mx(' = 36') + '.'
  ]),
  build: typed({
    draw: stage => triGrid(stage, T12),
    label: 'Perpendicular height =', post: 'cm', ans: 8,
    fb: v => v === 4 ? 'That is ' + mx('36 ÷ 9') + '. But 36 cm² is only half of base × height. What is the whole of base × height?'
      : v === 2 ? 'That halves 36 first. The area is already half of base × height, so base × height is double the area, not half of it.'
      : v === 72 ? 'That is base × height, double the area. Now use the 9 cm base to find the height.'
      : v === 18 ? 'That is half of the area. The area is already half of base × height, so go the other way: double it.'
      : v === 162 ? 'That is half of ' + mx('9 × 36') + '. Here 36 cm² is the area, not the height: half of 9 × height makes 36.' : '',
    hint: 'Half of base × height is 36, so base × height is double that. Then divide by the 9 cm base.',
    win: 'Base × height is double the area: 72. Then ' + mx('72 ÷ 9 = 8 cm') + '. Check: half of ' + mx('9 × 8') + ' is 36.',
    done: pic => pic.update({ labs: { base: '9 cm', hgt: '8 cm', mid: ['36 cm²', 5.5, 1.5] } })
  })
},

/* 13 */ {
  prompt: 'A triangular shade sail has a base of 6 m and a perpendicular height of 5 m. What is its area?',
  why: () => whyBox(triPic(more(T13, { labs: { base: '6 m', hgt: '5 m', mid: ['15 m²', 3.4, 1.1] } })), 11, [
    'Base 6 m and perpendicular height 5 m: ' + half(6, 5) + mx(' = ½ × 30 = 15 m²') + '.',
    'A 6 m by 5 m rectangle is 30 m². The sail is half of that rectangle.'
  ]),
  build: typed({
    draw: stage => triGrid(stage, T13),
    label: 'Area of the sail =', post: 'm²', ans: 15,
    fb: v => v === 30 ? 'That is base × height, the area of a 6 m by 5 m rectangle. How much of that rectangle is the sail?'
      : v === 11 ? '11 is ' + mx('6 + 5') + '. Area multiplies the base and the height, then halves.' : '',
    hint: 'Area = half of base × perpendicular height. Multiply 6 by 5, then halve.',
    win: 'Half of ' + mx('6 × 5 = 30') + ' is 15 m².',
    done: pic => pic.update({ labs: { base: '6 m', hgt: '5 m', mid: ['15 m²', 3.4, 1.1] } }),
    recap: 'The shade sail has an area of 15 m².'
  }),
  then: {
    prompt: 'Shade cloth costs $40 for each square metre. What does the cloth for this 15 m² sail cost?',
    why: () => whyBox(triPic(more(T13, { labs: { base: '6 m', hgt: '5 m', mid: ['15 m²', 3.4, 1.1] } })), 11, [
      'Each square metre costs $40 and the sail is 15 m²: ' + mx('15 × 40 = $600') + '.',
      'A whole 6 m by 5 m rectangle of cloth would be 30 m² and cost $1,200. The sail is half of it, at half the cost.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Cost = $', ans: 600,
      fb: v => v === 1200 ? 'That is the cost of a whole 6 m by 5 m rectangle of cloth. The sail is a triangle: use its own area.'
        : v === 55 ? '55 is ' + mx('15 + 40') + '. Every one of the 15 square metres costs $40.'
        : v === 440 ? 'That uses ' + mx('6 + 5') + ' in place of the area. The sail is 15 m², and every square metre costs $40.'
        : v === 15 || v === 40 ? 'That is one of the two numbers. Every one of the 15 square metres costs $40.' : '',
      hint: 'Every square metre costs $40 and the sail is 15 m². Multiply the two.',
      win: mx('15 × 40 = $600') + '. A whole 6 m by 5 m rectangle of cloth would cost twice as much.'
    })
  }
},

/* 14 */ {
  prompt: 'Choose every triangle that has the same area as triangle A.',
  sub: 'Each square of the grid is 1 cm wide. Count each base and each perpendicular height.',
  why: () => whyBox(fourPic(), 16, [
    'A: ' + half(4, 4) + mx(' = 8 cm²') + '. B leans, but its base is still 4 cm and its height 4 cm: 8 cm². C has double the base and half the height: ' + half(8, 2) + mx(' = 8 cm²') + '.',
    'D is ' + half(5, 3) + mx(' = 7.5 cm²') + ', a little less. Looking about the same size is not enough: count the base and the height.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(fourPic()));
    const ch = makeChoices(ctl, ['Triangle B', 'Triangle C', 'Triangle D'], ctx, true);
    ch.wrap.classList.add('at-three');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 2 && s.includes(0) && s.includes(1)) return true;
        if (s.includes(2)) { ch.mark(2, 'bad'); return 'Triangle D looks about the same size as A, but count: its base is 5 cm and its height is 3 cm. Is half of ' + mx('5 × 3') + ' the same as half of ' + mx('4 × 4') + '?'; }
        if (!s.includes(0)) return 'There is one more. A triangle can lean and still have the same base and the same perpendicular height. Count each height from the line of the base up to the top.';
        return 'There is one more. Two triangles can look quite different and still match: count each base and each height, then compare half of base × height with A’s.';
      },
      win: () => 'B and C. A, B and C each have an area of 8 cm²: half of ' + mx('4 × 4') + ', half of ' + mx('4 × 4') + ' and half of ' + mx('8 × 2') + '. D is half of ' + mx('5 × 3') + ', which is 7.5 cm².',
      won() { [0, 1].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 1]); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students find the area of this triangle. Agree or disagree with each one.',
  why: () => whyBox(triPic(T15), 14, [
    'Area = half of base × perpendicular height: ' + half(15, 8) + mx(' = ½ × 120 = 60 cm²') + '. Multiplying first and then dividing by 2 gives the same: ' + mx('120 ÷ 2 = 60') + '.',
    'The 10 cm side is slanted. It does not meet the base at a right angle, so it is not the height, and 75 cm² is too much.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(triPic(T15)));
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Half of ' + mx('15 × 10') + ' is 75 cm².”', agree: false,
        hint: 'Which length did Ava pair with the base? Does it meet the base at a right angle?', why: 'The 10 cm side is slanted. The height must meet the base at a right angle, so the 8 cm length is the one to use.' },
      { who: who[1], say: '“Half of ' + mx('15 × 8') + ' is 60 cm².”', agree: true,
        hint: 'Ben used the base and the perpendicular height, then halved. Is that the rule?', why: 'Half of base × perpendicular height: half of 120 is 60 cm².' },
      { who: who[2], say: '“' + mx('15 × 8 ÷ 2 = 60 cm²') + '. It is the same thing.”', agree: true,
        hint: 'Try it: ' + mx('15 × 8') + ' is 120. Is ' + mx('120 ÷ 2') + ' the same as half of 120?', why: 'Dividing by 2 is the same as finding half, so both ways give 60 cm².' }
    ], ctx);
    $('.claims', ctl).classList.add('at-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are both right: half of base × perpendicular height, worked out in either order. Ava used a slanted side as the height.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Half a rectangle'], [4, 'Which length is the height?'], [10, 'Using the formula']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A triangle is half of a rectangle, so its area is half of base × perpendicular height.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + triSvg(Object.assign({ k: 9, pad: [3, 3, 3, 3], say: '' }, o), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art({ b: 5, ht: 4, a: 2, rect: true }) + '<span>A triangle is half of the rectangle around it.</span></li>' +
    '<li>' + art({ b: 5, ht: 4, a: 2, hgt: true }) + '<span>Area = half of base × perpendicular height.</span></li>' +
    '<li>' + art({ b: 3, ht: 4, a: 5, hgt: true }) + '<span>The height meets the base at a right angle. It can be inside the triangle, along a side, or outside it.</span></li>' +
    '<li>' + art({ b: 3, ht: 4, a: 5, rail: true, gx: [0, 5] }) + '<span>Same base and same perpendicular height: same area, however far the triangle leans.</span></li></ul>'));
}
