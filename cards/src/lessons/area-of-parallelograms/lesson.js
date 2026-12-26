// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['parallelogram', 'perpendicular height', 'area'];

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

// A typed number. post: the unit shown after the box. ready: a further condition before Check turns on (poke() tests it again). A decimal is read as well, so that a wrong
// answer such as 31.5 can get its own feedback; a typed $, comma or space is ignored.
function makeAnswer(host, label, ctx, post, ready) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ap-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  const poke = () => ctx.touch(inp.value.trim() !== '' && (!ready || ready()));
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); poke(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    poke,
    value: () => { const v = inp.value.replace(/[\s,$]/g, ''); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ap-wy"><div class="ap-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ap-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- parallelograms, drawn to scale ---------- */
// One parallelogram, drawn from its numbers. All lengths are in units; k is the number of pixels to a unit.
// The base runs from 0 to b along the bottom, the shape is ht units high and its top is shifted a units along
// (a = 0 is a rectangle; a > b: the height from the top left corner falls outside, past the end of the base).
// o: { b, ht, a, k,
//      grid: true draws the square grid, gx: [from, to] sets how far the picture runs across (default: just the shape),
//      bh: the height of the picture in units (default ht; makeLean keeps it fixed while the shape gets lower),
//      unit: a label under the first grid square ('1 cm'),
//      fill: 'known' (yellow, the default), 'q' (blue: the area to find), 'other' (purple: a second shape) or 'plain',
//      hgt: true draws the perpendicular height from the top left corner (dashed, with a right-angle mark at its
//      foot; when it falls outside, the base is extended to meet it),
//      h2: true draws the height that goes with the slanted sides, from the top left corner to the far slanted side,
//      cut: how far (0 to b) the right-angled triangle at the left end has been slid towards the right end (makeCut),
//      diag: true draws the diagonal from the end of the base to the top left corner and colours the triangle
//      under it blue (the area to find) unless diagKnown is set,
//      frame: true draws the sides as four strips with a hinge at each corner (makeLean, hinge mode),
//      labs: { base, side, hgt, h2, ext: length labels, written outside the shape beside their lines (side is the
//              slanted side at the left, ext the extension of the base); mid: written inside ([text, across, up] to
//              place it), tri: inside the triangle under the diagonal, top: above the picture.
//              A label that starts with ? is blue (still to find). },
//      at: { hgt: 0.3 } moves a label along its line (0 = bottom, 1 = top; default halfway), hside: 1 or -1 puts the
//      height's label on its right or left,
//      tap: true makes each labelled line a button, sel: the lines chosen (blue), as a list,
//      pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page, say: the description }
const PARA_PAD = [14, 14, 30, 14];
function paraBox(o) {
  const gx0 = o.gx ? o.gx[0] : 0, gx1 = o.gx ? o.gx[1] : o.b + o.a, pad = o.pad || PARA_PAD, bh = o.bh || o.ht;
  return { gx0, gx1, pad, bh, W: pad[3] + (gx1 - gx0) * o.k + pad[1], H: pad[0] + bh * o.k + pad[2] };
}
// The lines a label or a tap can belong to, as pairs of points in units.
const paraLines = o => ({ base: [[0, 0], [o.b, 0]], side: [[0, 0], [o.a, o.ht]], hgt: [[o.a, 0], [o.a, o.ht]] });
function paraSvg(o, live) {
  const { gx0, gx1, pad, bh, W, H } = paraBox(o), k = o.k, b = o.b, ht = o.ht, a = o.a, labs = o.labs || {}, at = o.at || {};
  const P = (x, y) => [pad[3] + (x - gx0) * k, pad[0] + (bh - y) * k];
  const A = P(0, 0), B = P(b, 0), C = P(b + a, ht), D = P(a, ht), F = P(a, 0), cen = P((b + a) / 2, ht / 2);
  const n1 = v => v.toFixed(1), pts = a2 => a2.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
  const line = (cls, p, q, more2) => '<line class="' + cls + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"' + (more2 || '') + '/>';
  const txt = (cls, x, y, anchor, t) => '<text class="ap-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  // a label beside the line pq, on the side away from the point `away`, t of the way from p to q
  const beside = (p, q, away, t, label, cls) => {
    const x0 = p[0] + (q[0] - p[0]) * t, y0 = p[1] + (q[1] - p[1]) * t;
    let nx = -(q[1] - p[1]), ny = q[0] - p[0];
    const len = Math.hypot(nx, ny); nx /= len; ny /= len;
    if ((x0 - away[0]) * nx + (y0 - away[1]) * ny < 0) { nx = -nx; ny = -ny; }
    return txt(cls, x0 + nx * 9, y0 + ny * 9 + (ny > 0.5 ? 13 : ny < -0.5 ? -2 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label);
  };
  // a small square in the corner at p, between the directions towards u and v
  const corner = (p, u, v) => {
    const d = (q, r) => { const len = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[0] - q[0]) / len * 9, (r[1] - q[1]) / len * 9]; };
    const e = d(p, u), f = d(p, v);
    return '<path class="ap-ra" d="M' + n1(p[0] + e[0]) + ' ' + n1(p[1] + e[1]) + 'L' + n1(p[0] + e[0] + f[0]) + ' ' + n1(p[1] + e[1] + f[1]) + 'L' + n1(p[0] + f[0]) + ' ' + n1(p[1] + f[1]) + '"/>';
  };
  const hs = o.hside || (a > b ? -1 : 1);
  const sel = o.sel || [], on = key => sel.includes(key) ? ' sel' : '';
  const fill = o.fill || 'known';
  let s = '';
  if (o.cut != null) {
    // the body, the place the triangle came from (dashed) and the triangle where it is now
    const t = o.cut, T = [P(t, 0), P(a + t, 0), P(a + t, ht)];
    s += '<polygon class="ap-shape ' + fill + '" points="' + pts([F, B, C, D]) + '"/>';
    if (t > 0) s += '<polygon class="ap-ghost" points="' + pts([A, F, D]) + '"/>';
    s += '<polygon class="ap-piece"' + (live && o.slides ? ' tabindex="0" role="button" aria-label="The triangle at the ' + (t >= b ? 'right' : 'left') + ' end. Press Enter to slide it to the other end"' : '') + ' points="' + pts(T) + '"/>';
  } else if (o.diag) {
    s += '<polygon class="ap-shape ' + fill + '" points="' + pts([A, B, C, D]) + '"/><polygon class="ap-shape ' + (o.diagKnown ? 'known' : 'q') + '" points="' + pts([A, B, D]) + '"/>';
  } else s += '<polygon class="ap-shape ' + fill + (o.frame ? ' frame' : '') + '" points="' + pts([A, B, C, D]) + '"/>';
  // the grid goes over the shading, so the squares inside a shape can still be counted
  if (o.grid) {
    for (let x = gx0; x <= gx1; x++) s += line('ap-gl in', P(x, 0), P(x, bh));
    for (let y = 0; y <= bh; y++) s += line('ap-gl in', P(gx0, y), P(gx1, y));
  }
  if (o.frame) s += [A, B, C, D].map(p => '<circle class="ap-pin" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="4.5"/>').join('');
  if (o.hgt && a > 0) {
    if (a > b) s += line('ap-dash', B, F);
    s += line('ap-dash' + on('hgt'), F, D) + corner(F, P(a > b ? a - 1 : a - hs, 0), D);
  }
  if (o.h2) {
    // the foot of the height on the far slanted side: move from the top left corner at a right angle to the slanted sides
    const side = Math.hypot(a, ht), d = b * ht / side, G = P(a + ht / side * d, ht - a / side * d);
    s += line('ap-dash', D, G) + corner(G, C, D);
    if (labs.h2) s += beside(D, G, A, at.h2 || 0.5, labs.h2);
  }
  const L = paraLines(o), px = key => L[key].map(p => P(p[0], p[1]));
  sel.filter(key => key !== 'hgt').forEach(key => { s += line('ap-pk', px(key)[0], px(key)[1]); });
  if (labs.base) s += beside(A, B, D, at.base || 0.5, labs.base, on('base'));
  if (labs.side) s += beside(A, D, cen, at.side || 0.5, labs.side, on('side'));
  if (labs.hgt) s += beside(F, D, P(a - hs, ht / 2), at.hgt || 0.5, labs.hgt, on('hgt'));
  if (labs.ext) s += beside(B, F, D, 0.5, labs.ext);
  const inside = (label, x, y) => { const p = P(x, y); return txt('in', p[0], p[1] + 5.5, 'middle', label); };
  if (labs.mid) s += Array.isArray(labs.mid) ? inside(labs.mid[0], labs.mid[1], labs.mid[2]) : inside(labs.mid, (b + a) / 2 + (o.cut || 0) / 2, ht / 2);
  if (labs.tri) s += Array.isArray(labs.tri) ? inside(labs.tri[0], labs.tri[1], labs.tri[2]) : inside(labs.tri, (b + a) / 3, ht / 3);
  if (labs.top) s += txt('', (P(gx0, 0)[0] + P(gx1, 0)[0]) / 2, pad[0] - 7, 'middle', labs.top);
  if (o.unit) {
    const p = P(gx0, 0), y = p[1] + 9;
    s += '<path class="ap-un" d="M' + n1(p[0]) + ' ' + (y - 4) + 'v8M' + n1(p[0]) + ' ' + y + 'h' + k + 'M' + n1(p[0] + k) + ' ' + (y - 4) + 'v8"/><text class="ap-unl" x="' + n1(p[0] + k / 2) + '" y="' + (y + 17) + '" text-anchor="middle">' + o.unit + '</text>';
  }
  if (live && o.tap) ['base', 'side', 'hgt'].filter(key => labs[key]).forEach(key => {
    // the middle of the line, so that two lines that meet do not share a tap target
    const [p, q] = px(key), m = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    s += line('ap-hit', m(0.18), m(0.82), ' data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + sel.includes(key) + '" aria-label="The line labelled ' + labs[key] + '"');
  });
  return '<svg class="ap-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && (o.tap || o.slides) ? 'group' : 'img') + '" aria-label="' + (o.say || 'A parallelogram') + '">' + s + '</svg>';
}
const paraWidth = o => 'width:min(100%,' + (paraBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + paraBox(o).W.toFixed(0);

// A still, labelled parallelogram, as HTML (for bridges, Why? panels and rows of pictures).
const paraPic = o => '<div class="ap-pic" style="' + paraWidth(o) + '">' + paraSvg(o, false) + '</div>';

// A parallelogram on a card. update(more) redraws it with changes.
// With o.tap the student taps labelled lines, o.pick of them at most (default 2: a third tap replaces the oldest,
// and a tap on a chosen line takes it away). sel() is the list chosen, from 'base', 'side' and 'hgt'.
function makePara(host, o, onchange) {
  o = Object.assign({ sel: [] }, o);
  const box = h('<div class="ap-pic" style="' + paraWidth(o) + '"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = paraSvg(o, !locked);
    if (focus) { const el = box.querySelector('.ap-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(key, byKey) {
    if (locked || !key) return;
    const i = o.sel.indexOf(key);
    if (i >= 0) o.sel.splice(i, 1); else { o.sel.push(key); if (o.sel.length > (o.pick || 2)) o.sel.shift(); }
    box.classList.remove('bad', 'good');
    draw(byKey ? key : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.ap-hit'); if (el) tap(el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ap-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(el.dataset.k, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel.slice(),
    set(keys) { o.sel = keys.slice(); draw(); },
    update(more2) { Object.assign(o, more2); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// A parallelogram on a grid whose left-hand triangle slides to the right-hand end to make a rectangle.
// Drag the triangle, tap it, press Enter on it, or use the button under the picture.
// onchange() is called when the triangle lands. slid() is true when it is at the right-hand end.
function makeCut(host, o, ctx, onchange) {
  o = Object.assign({ grid: true, cut: 0, slides: true }, o);
  const wrap = h('<div class="ap-cut"><div class="ap-pic" style="' + paraWidth(o) + '"></div><button type="button" class="ap-btn"></button></div>');
  const pic = $('.ap-pic', wrap), btn = $('.ap-btn', wrap);
  let locked = false, drag = null;
  function draw(focus) {
    pic.innerHTML = paraSvg(o, !locked);
    btn.textContent = o.cut >= o.b ? 'Slide the triangle back' : 'Slide the triangle across';
    btn.hidden = locked;
    if (focus) { const el = $('.ap-piece', pic); if (el) el.focus({ preventScroll: true }); }
  }
  function land(t, focus) {
    if (locked) return;
    o.cut = t; draw(focus);
    if (onchange) onchange();
  }
  const toggle = focus => land(o.cut >= o.b ? 0 : o.b, focus);
  btn.onclick = () => toggle(false);
  pic.addEventListener('pointerdown', e => {
    if (locked || !e.target.closest('.ap-piece')) return;
    drag = { x: e.clientX, t: o.cut, moved: false };
    try { pic.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });
  pic.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = $('svg', pic).getBoundingClientRect(), dx = (e.clientX - drag.x) / r.width * paraBox(o).W / o.k;
    if (Math.abs(e.clientX - drag.x) > 4) drag.moved = true;
    if (!drag.moved) return;
    o.cut = Math.max(0, Math.min(o.b, drag.t + dx));
    pic.innerHTML = paraSvg(o, true);
  });
  const drop = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved) land(o.cut > o.b / 2 ? o.b : 0, false); else toggle(false);
  };
  pic.addEventListener('pointerup', drop);
  pic.addEventListener('pointercancel', () => { if (drag) { const t = drag.t; drag = null; land(t, false); } });
  pic.addEventListener('keydown', e => {
    if (!e.target.closest('.ap-piece') || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); toggle(true);
  });
  draw();
  host.append(wrap);
  return {
    slid: () => o.cut >= o.b,
    set(yes) { o.cut = yes ? o.b : 0; draw(); },
    update(more2) { Object.assign(o, more2); draw(); },
    lock() { locked = true; draw(); }
  };
}

// A parallelogram that leans as a slider moves, in two modes.
// o.mode 'shear': the base and the perpendicular height stay the same and the top slides along, a whole number of
//   units from 0 to o.max (a stack of cards pushed over). Drawn on a grid.
// o.mode 'hinge': the four sides keep their lengths, o.b and o.side, and the top swings over until it is o.max units
//   along, so the perpendicular height drops (a hinged frame pushed over).
// lean() is how far along the top is; set(lean), update(more) and lock() as for makePara.
function makeLean(host, o, ctx) {
  const hinge = o.mode === 'hinge';
  o = Object.assign(hinge ? { frame: true, hgt: true, a: 0, ht: o.side, bh: o.side, gx: [0, o.b + o.max] } : { grid: true, hgt: true, a: 0, gx: [0, o.b + o.max] }, o);
  const top = hinge ? 100 : o.max;
  const wrap = h('<div class="ap-lean"><div class="ap-pic" style="' + paraWidth(o) + '"></div><div class="slider ap-sl"><span class="end">Upright</span>' +
    '<input type="range" min="0" max="' + top + '" step="1" value="0" aria-label="How far the shape leans"><span class="end">Leaning</span></div></div>');
  const pic = $('.ap-pic', wrap), inp = $('input', wrap);
  function place(a) {
    o.a = a;
    if (hinge) o.ht = Math.sqrt(o.side * o.side - a * a);
    pic.innerHTML = paraSvg(o, false);
    const v = hinge ? Math.round(a / o.max * 100) : a;
    inp.value = v; inp.style.setProperty('--fill', (v / top * 100) + '%');
  }
  inp.addEventListener('input', () => place(hinge ? +inp.value / 100 * o.max : +inp.value));
  place(o.a);
  host.append(wrap);
  return {
    lean: () => o.a,
    set: a => place(a),
    update(more2) { Object.assign(o, more2); place(o.a); },
    lock() { inp.disabled = true; $('.ap-sl', wrap).hidden = true; }
  };
}

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1, poke): draws or changes the picture and returns it (poke() tests ready again), label, post, ans,
//      ready(pic): a further condition before Check turns on, fb(v): feedback for one wrong value, hint: feedback for
//      any other, win, done(pic, p1): changes the picture once the answer is right, fix(pic): puts the picture in its
//      answered state for Show me, recap }
const typed = q => (stage, ctl, ctx, p1) => {
  let ans = null;
  const pic = q.draw ? q.draw(stage, p1, () => { if (ans) ans.poke(); }) : null;
  ans = makeAnswer(ctl, q.label, ctx, q.post, q.ready ? () => q.ready(pic) : null);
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
    solve() { if (q.fix) q.fix(pic); ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};
const LEAN = ['It gets bigger', 'It gets smaller', 'It stays the same'];

// the pictures, each drawn to scale from its numbers
const R1 = { b: 5, ht: 3, a: 0, k: 24, s: 1.25, grid: true, pad: [8, 8, 8, 8], say: 'A rectangle on a square grid, 5 squares along and 3 squares up' };
const P1 = { b: 5, ht: 3, a: 2, k: 24, s: 1.25, grid: true, fill: 'other', pad: [8, 8, 8, 8], say: 'A parallelogram on a square grid. Its base is 5 squares long, it is 3 squares high and its top is shifted 2 squares to the right' };
const P1CUT = more(P1, { cut: 5, fill: 'known', say: 'The parallelogram with the triangle at its left end cut off and slid to the right end. It is now a rectangle 5 squares along and 3 squares up' });
const P2 = { b: 6, ht: 4, a: 3, k: 28, s: 1.2, unit: '1 cm', pad: [10, 10, 32, 10],
  say: 'A parallelogram on a 1 centimetre grid. Its base is 6 centimetres, it is 4 centimetres high and its top is shifted 3 centimetres to the right. The right-angled triangle at its left end, 3 centimetres along and 4 centimetres up, can slide to the right end' };
const P3 = { b: 11, ht: 8, a: 6, k: 17, s: 1.25, hgt: true, pad: [12, 14, 30, 52], labs: { base: '11 cm', side: '10 cm', hgt: '8 cm' },
  say: 'A parallelogram with a base of 11 centimetres and slanted sides of 10 centimetres. A dashed line 8 centimetres long runs from the top to the base and meets the base at a right angle' };
const P5 = { b: 9, ht: 12, a: 5, k: 15, s: 1.25, hgt: true, pad: [12, 14, 30, 52], labs: { base: '9 cm', side: '13 cm', hgt: '12 cm' },
  say: 'A parallelogram with a base of 9 centimetres and slanted sides of 13 centimetres. A dashed line 12 centimetres long runs from the top to the base and meets the base at a right angle' };
const P6 = { b: 7, ht: 9, a: 12, k: 15, s: 1.2, hgt: true, pad: [12, 14, 30, 30], labs: { base: '7 cm', side: '15 cm', hgt: '9 cm', ext: '5 cm' }, at: { hgt: 0.68, side: 0.6 },
  say: 'A parallelogram that leans far to the right, with a base of 7 centimetres and slanted sides of 15 centimetres. Its top left corner is past the end of the base, so the base is extended by a dashed line 5 centimetres long to meet the dashed height, which is 9 centimetres long' };
const P7 = { mode: 'shear', b: 5, ht: 4, max: 7, k: 22, s: 1.15, unit: '1 cm', pad: [10, 10, 32, 10],
  say: 'A parallelogram on a 1 centimetre grid with a base of 5 centimetres and a perpendicular height of 4 centimetres. A slider pushes its top to the right, from upright to 7 centimetres along' };
const P8 = { mode: 'hinge', b: 12, side: 10, max: 8, k: 14, s: 1.15, pad: [12, 14, 30, 52], labs: { base: '12 cm', side: '10 cm' },
  say: 'A frame of four strips hinged at the corners: two of 12 centimetres and two of 10 centimetres. A slider pushes it over. A dashed line shows its perpendicular height' };
const P8B = { labs: { base: '12 cm', side: '10 cm', hgt: '6 cm' }, at: { side: 0.6 },
  say: 'The frame pushed over. Its base is 12 centimetres, its slanted sides are 10 centimetres and its perpendicular height is now 6 centimetres' };
const F8 = (a, mid) => ({ b: 12, ht: Math.sqrt(100 - a * a), a, bh: 10, gx: [0, 20], k: 9, s: 1.4, frame: true, hgt: true, pad: [8, 8, 8, 8], labs: { mid: [mid, a ? a + 3.7 : 6, a ? Math.sqrt(100 - a * a) / 2 : 5] }, say: 'The hinged frame ' + (a ? 'with its top pushed ' + a + ' centimetres along' : 'standing upright') + '. The area inside is ' + mid });
const P10 = { b: 12, ht: 7, a: 3, k: 16, s: 1.25, hgt: true, pad: [12, 14, 30, 14], labs: { base: '12 cm', hgt: '?', mid: ['84 cm²', 9.5, 3.5] },
  say: 'A parallelogram with an area of 84 square centimetres and a base of 12 centimetres. Its perpendicular height is marked with a question mark' };
const P11 = { b: 15, ht: 8, a: 6, k: 14, s: 1.25, hgt: true, h2: true, hside: -1, pad: [12, 14, 30, 50], labs: { base: '15 cm', side: '10 cm', hgt: '8 cm', h2: '12 cm' }, at: { side: 0.42, hgt: 0.36 },
  say: 'A parallelogram with a base of 15 centimetres and slanted sides of 10 centimetres. One dashed line, 8 centimetres long, meets the 15 centimetre base at a right angle. A second dashed line, 12 centimetres long, crosses the shape and meets the far 10 centimetre side at a right angle' };
const P12 = { b: 9, ht: 6, a: 3, k: 20, s: 1.2, diag: true, pad: [26, 14, 14, 14], labs: { tri: '?', top: 'Parallelogram: 54 cm²' },
  say: 'A parallelogram with an area of 54 square centimetres. A diagonal cuts it into two identical triangles, and the lower one is blue' };
const P13 = { b: 9, ht: 4, a: 3, k: 24, s: 1.2, hgt: true, pad: [12, 14, 30, 44], labs: { base: '9 m', side: '5 m', hgt: '4 m' },
  say: 'A garden bed in the shape of a parallelogram, with a base of 9 metres, slanted sides of 5 metres and a perpendicular height of 4 metres' };
const P13B = { base: '9 m', side: '5 m', hgt: '4 m', mid: ['36 m²', 8, 2] };
const P15 = { b: 14, ht: 4, a: 3, k: 15, hgt: true, pad: [8, 14, 26, 44], labs: { base: '14 cm', side: '5 cm', hgt: '4 cm' },
  say: 'A parallelogram with a base of 14 centimetres, slanted sides of 5 centimetres and a perpendicular height of 4 centimetres' };
const SAME30 = (b, ht) => ({ b, ht, a: 2, k: 7, s: 1.2, pad: [24, 6, 6, 6], labs: { top: b + ' × ' + ht }, say: 'A parallelogram with a base of ' + b + ' centimetres and a perpendicular height of ' + ht + ' centimetres' });

const cards = [

/* 1 */ {
  prompt: 'A rectangle and a parallelogram are drawn on the same grid. Each has a base of 5 squares and is 3 squares high. Which has the greater area?',
  sub: 'Paving, car parks and garden beds are often set out on a slant. A leaning shape is no harder to measure than an upright one.',
  why: () => whyBox('<div class="ap-row">' + paraPic(more(R1, { s: 1 })) + paraPic(more(P1CUT, { s: 1 })) + '</div>', 17, [
    'Cut the right-angled triangle off the left end of the parallelogram and slide it to the right end. It fills the gap exactly and makes a rectangle 5 squares long and 3 squares high.',
    'Nothing was added or taken away, so the parallelogram has the same area as the rectangle: ' + mx('5 × 3 = 15') + ' squares.'
  ]),
  build(stage, ctl, ctx) {
    const row = h('<div class="ap-row">' + paraPic(R1) + paraPic(P1) + '</div>');
    stage.append(row);
    const ch = makeChoices(ctl, ['The rectangle', 'The parallelogram', 'They are the same'], ctx);
    ch.wrap.classList.add('ap-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'The parallelogram leans, but look along one row of the grid at a time. How far across the parallelogram is each row, compared with the rectangle?';
        return 'The parallelogram reaches further to the right, but it also starts further in. Look along one row of the grid at a time: how far across is each shape?';
      },
      win: () => 'They are the same: 15 squares each. Cut the triangle off one end of the parallelogram, slide it to the other end, and it becomes the rectangle.',
      won() { ch.mark(2, 'good'); ch.lock(); row.replaceChildren(h(paraPic(R1)), h(paraPic(P1CUT))); },
      solve() { ch.set([2]); }
    };
  }
},

/* 2 */ {
  prompt: 'Slide the blue triangle to the other end of this parallelogram. What is the area of the rectangle you have made?',
  sub: 'Drag the triangle, or tap the button. Each square of the grid is 1 cm wide.',
  why: () => whyBox(paraPic(more(P2, { grid: true, cut: 6 })), 15, [
    'With the triangle at the other end, the shape is a rectangle 6 cm long and 4 cm high.',
    mx('6 × 4 = 24 cm²') + '. The dashed outline shows where the triangle came from.'
  ]),
  build: typed({
    draw: (stage, p1, poke) => makeCut(stage, P2, null, poke),
    ready: pic => pic.slid(),
    fix: pic => pic.set(true),
    label: 'Area of the rectangle =', post: 'cm²', ans: 24,
    fb: v => v === 36 ? 'That uses 9 cm, the full width of the leaning shape. The rectangle you have made is not that long: count the squares along its bottom edge.'
      : v === 20 ? 'That is the distance around the rectangle. For its area, multiply its length by its height.'
      : v === 10 ? '10 is ' + mx('6 + 4') + '. For the area of a rectangle, multiply its length by its height.'
      : v === 12 ? 'That is half of the rectangle. Halving is for a triangle: here you want the whole rectangle.' : '',
    hint: 'Look at the rectangle you have made. How many squares long is it, and how many rows high?',
    win: mx('6 × 4 = 24 cm²') + '. The rectangle is 6 cm long and 4 cm high.',
    done: pic => pic.lock(),
    recap: 'The triangle slides across to make a rectangle 6 cm by 4 cm: 24 cm².'
  }),
  then: {
    prompt: 'The triangle is back where it started. So what is the area of the parallelogram?',
    why: () => whyBox(paraPic(more(P2, { grid: true, hgt: true, labs: { base: '6 cm', hgt: '4 cm' }, unit: null })), 15, [
      'The parallelogram and the rectangle are made of the same two pieces, so they have the same area: 24 cm².',
      'The rectangle’s length is the parallelogram’s base, 6 cm, and its height is the parallelogram’s perpendicular height, 4 cm: ' + mx('6 × 4 = 24') + '.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.set(false); p1.pic.lock(); return p1.pic; },
      label: 'Area of the parallelogram =', post: 'cm²', ans: 24,
      fb: v => v === 30 ? 'That is more than the rectangle. Did sliding the triangle from one end to the other add any area?'
        : v === 18 ? 'That is less than the rectangle. Did sliding the triangle from one end to the other take any area away?'
        : v === 36 ? 'That uses 9 cm, the full width of the leaning shape. Compare the parallelogram with the rectangle you made from it: are they made of the same pieces?'
        : v === 12 ? 'That is half of the rectangle. The parallelogram is made of the same two pieces as the whole rectangle.' : '',
      hint: 'The triangle only moved from one end to the other. Was any area added, or taken away?',
      win: '24 cm², the same as the rectangle. The same two pieces make both shapes, so the parallelogram’s area is its base × its height: ' + mx('6 × 4') + '.'
    })
  }
},

/* 3 */ {
  prompt: 'Three lengths are marked on this parallelogram. Tap the two that multiply to give its area.',
  sub: 'Picture the rectangle it would make if you cut one end off and slid it across.',
  why: () => whyBox(paraPic(more(P3, { s: 1, sel: ['base', 'hgt'] })), 19, [
    'Cut and slide, and the parallelogram becomes a rectangle 11 cm long and 8 cm high. So its area is base × perpendicular height: ' + mx('11 × 8 = 88 cm²') + '.',
    'The 10 cm side is slanted. It is longer than the height, so ' + mx('11 × 10') + ' would be too much.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePara(stage, more(P3, { tap: true }), () => ctx.touch(pic.sel().length === 2));
    return {
      check() {
        const s = pic.sel();
        if (s.includes('base') && s.includes('hgt')) return true;
        pic.mark('bad');
        if (s.includes('base')) return 'Base × side works for a rectangle, where the side stands straight up. Here the side leans. After a cut and slide, how high would the rectangle be?';
        return 'The dashed height is one of the two. The other must be the side that the height meets at a right angle.';
      },
      win: () => '11 cm and 8 cm: the base and the perpendicular height. The cut-and-slide rectangle is 11 cm long and 8 cm high. The 10 cm slanted side is not used.',
      won() { pic.mark('good'); pic.lock(); },
      solve() { pic.set(['base', 'hgt']); pic.mark(''); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Area of a parallelogram = base × <b>perpendicular height</b>.',
  sub: 'Cut the triangle off one end and slide it across: the rectangle has the same base and the same perpendicular height. The slanted side is longer than the height, and it is not used.',
  show(stage) {
    stage.append(h('<div class="ap-col"><div class="ap-row">' + paraPic(more(P2, { k: 22, s: 1.1, hgt: true, unit: null, labs: { base: '6 cm', hgt: '4 cm' } })) + paraPic(more(P2, { k: 22, s: 1.1, cut: 6, unit: null, pad: [10, 10, 30, 10], labs: {} })) + '</div><p class="ap-eq">base × height = ' + mx('6 × 4 = 24 cm²') + '</p></div>'));
  }
},

/* 5 */ {
  prompt: 'What is the area of this parallelogram?',
  why: () => whyBox(paraPic(more(P5, { s: 1 })), 15, [
    'The base is 9 cm and the perpendicular height is 12 cm, the dashed line with the right-angle mark.',
    mx('9 × 12 = 108 cm²') + '. The 13 cm side is slanted, so it is not used.'
  ]),
  build: typed({
    draw: stage => makePara(stage, P5),
    label: 'Area =', post: 'cm²', ans: 108,
    fb: v => v === 117 ? 'That is base × slanted side. A slanted side is longer than the height: use the length that meets the base at a right angle.'
      : v === 54 ? 'That halves base × height. Halving is for a triangle. A parallelogram makes a whole rectangle when you cut and slide.'
      : v === 156 ? 'That multiplies the 13 cm slanted side by the height. Use the base, and the height that meets it at a right angle.' : '',
    hint: 'Area = base × perpendicular height. Choose the length that meets the base at a right angle, and leave the slanted side out.',
    win: mx('9 × 12 = 108 cm²') + '. The 13 cm slanted side is not needed.'
  })
},

/* 6 */ {
  prompt: 'This parallelogram leans so far that its height meets the line of the base outside the shape. Its base is 7 cm and the dashed extension is 5 cm. What is its area?',
  why: () => whyBox(paraPic(more(P6, { s: 1 })), 19, [
    'The base is the 7 cm side. The perpendicular height is 9 cm: it is measured straight down to the line of the base, even where that is outside the shape.',
    mx('7 × 9 = 63 cm²') + '. The 5 cm extension is not part of the base, and the 15 cm side is slanted.'
  ]),
  build: typed({
    draw: stage => makePara(stage, P6),
    label: 'Area =', post: 'cm²', ans: 63,
    fb: v => v === 105 ? 'That is base × slanted side. A slanted side is longer than the height: use the length that meets the line of the base at a right angle.'
      : v === 108 ? 'That adds the 5 cm dashed extension to the base. The base is only the side of the parallelogram itself.'
      : v === 45 ? 'That uses the 5 cm dashed extension as the base. The extension is outside the shape: the base is the solid side next to it.'
      : v === 135 ? 'That multiplies the 15 cm slanted side by the height. Use the base of the parallelogram, and the height.'
      : v === 31.5 ? 'That halves base × height. Halving is for a triangle. A parallelogram makes a whole rectangle when you cut and slide.' : '',
    hint: 'Area = base × perpendicular height. The base is the solid 7 cm side. The height is the upright dashed line.',
    win: mx('7 × 9 = 63 cm²') + '. The 5 cm extension and the 15 cm slanted side are not needed.'
  })
},

/* 7 */ {
  prompt: 'Push this parallelogram over with the slider. Its base and its perpendicular height do not change. What happens to its area?',
  sub: 'Think of a stack of cards pushed sideways.',
  why: () => whyBox('<div class="ap-row">' + [0, 5].map(a => paraPic({ b: 5, ht: 4, a, k: 14, grid: true, gx: [0, 10], hgt: true, pad: [8, 8, 8, 8], say: 'The parallelogram with its top ' + a + ' centimetres along' })).join('') + '</div>', 18, [
    'Each row of the grid still holds 5 squares’ worth of the shape. The rows have only slid sideways, like cards in a stack.',
    'The base is still 5 cm and the perpendicular height is still 4 cm, so the area is ' + mx('5 × 4 = 20 cm²') + ' at every position.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeLean(stage, P7, ctx);
    const ch = makeChoices(ctl, LEAN, ctx);
    ch.wrap.classList.add('ap-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'The slanted sides do get longer. But area is base × perpendicular height. Move the slider and watch the grid: does either of those change?';
        return 'The shape does look thinner as it leans. But area is base × perpendicular height. Move the slider and watch the grid: does either of those change?';
      },
      win: () => 'It stays the same. The base is still 5 cm and the perpendicular height is still 4 cm, so the area is ' + mx('5 × 4 = 20 cm²') + ' however far it leans.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 8 */ {
  prompt: 'This frame is made of four strips hinged at the corners: two of 12 cm and two of 10 cm. Push it over with the slider. What happens to the area inside it?',
  sub: 'The strips cannot stretch, so every side keeps its length.',
  why: () => whyBox('<div class="ap-row">' + paraPic(F8(0, '120 cm²')) + paraPic(F8(6, '96 cm²')) + '</div>', 20, [
    'The base stays 12 cm, but the dashed perpendicular height drops as the frame leans: from 10 cm upright to 8 cm when the top has moved 6 cm along.',
    'Area is base × perpendicular height, so it drops too: from ' + mx('12 × 10 = 120 cm²') + ' to ' + mx('12 × 8 = 96 cm²') + ', and further as the frame leans more.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeLean(stage, P8, ctx);
    const ch = makeChoices(ctl, LEAN, ctx);
    ch.wrap.classList.add('ap-three');
    return {
      pic,
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 2) return 'The four sides have not changed. But area is base × perpendicular height. Move the slider and watch the dashed height.';
        return 'The frame does reach further sideways. But area is base × perpendicular height. Move the slider and watch the dashed height.';
      },
      win: () => 'It gets smaller. The base is still 12 cm, but the perpendicular height drops as the frame leans, so base × height drops too.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); },
      recap: () => 'Pushing a hinged frame over makes the area inside it smaller.'
    };
  },
  then: {
    prompt: 'The frame has been pushed over until its perpendicular height is 6 cm. What is the area inside it now?',
    why: () => whyBox(paraPic(more(P8, more(P8B, { s: 1, frame: true, hgt: true, a: 8, ht: 6, bh: 10, gx: [0, 20] }))), 19, [
      'The base is 12 cm and the perpendicular height is now 6 cm: ' + mx('12 × 6 = 72 cm²') + '.',
      'Upright, the frame was a rectangle of ' + mx('12 × 10 = 120 cm²') + '. Its sides are still 12 cm and 10 cm, but its area is not the same.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.set(8); p1.pic.lock(); p1.pic.update(P8B); return p1.pic; },
      label: 'Area =', post: 'cm²', ans: 72,
      fb: v => v === 120 ? 'That is ' + mx('12 × 10') + ', the area when the frame stood upright as a rectangle. Now the 10 cm sides lean. Which length is the height?'
        : v === 60 ? 'That is not base × height. The 10 cm side is slanted, so it is not used, and nothing needs halving. Use the base, and the height that meets it at a right angle.'
        : v === 36 ? 'That halves base × height. Halving is for a triangle. A parallelogram makes a whole rectangle when you cut and slide.'
        : v === 96 ? 'That would need a perpendicular height of 8 cm. Read the height of the dashed line on the picture as it is now.' : '',
      hint: 'Area = base × perpendicular height. The base is 12 cm. The height is the dashed line, not the 10 cm side.',
      win: mx('12 × 6 = 72 cm²') + '. Upright, the frame held ' + mx('12 × 10 = 120 cm²') + '. The sides are the same, but the area is not.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The sides can stay the same length while the area changes. Only the base and the <b>perpendicular height</b> decide the area.',
  sub: 'The same four strips, upright and pushed over. The base is 12 cm both times. The height drops from 10 cm to 6 cm.',
  show(stage) { stage.append(h('<div class="ap-row">' + paraPic(F8(0, '120 cm²')) + paraPic(F8(8, '72 cm²')) + '</div>')); }
},

/* 10 */ {
  prompt: 'A parallelogram has an area of 84 cm² and a base of 12 cm. What is its perpendicular height?',
  why: () => whyBox(paraPic(more(P10, { s: 1, labs: { base: '12 cm', hgt: '7 cm', mid: ['84 cm²', 9.5, 3.5] } })), 16, [
    'Base × height = area, so ' + mx('12 × height = 84') + '.',
    'The height is ' + mx('84 ÷ 12 = 7 cm') + '. Check: ' + mx('12 × 7 = 84') + '.'
  ]),
  build: typed({
    draw: stage => makePara(stage, P10),
    label: 'Perpendicular height =', post: 'cm', ans: 7,
    fb: v => v === 14 ? 'That doubles the area first. Doubling belongs to triangles, where the area is half of base × height. For a parallelogram, base × height is the area itself.'
      : v === 72 ? '72 is ' + mx('84 − 12') + '. The base and the height are multiplied to make the area, so undo a multiplication.'
      : v === 96 ? '96 is ' + mx('84 + 12') + '. The base and the height are multiplied to make the area, so undo a multiplication.'
      : v === 1008 ? 'That is ' + mx('84 × 12') + '. Here 84 cm² is already the area: 12 × height makes 84.' : '',
    hint: '12 × height = 84. Which number times 12 makes 84?',
    win: mx('84 ÷ 12 = 7 cm') + '. Check: ' + mx('12 × 7 = 84') + '.',
    done: pic => pic.update({ labs: { base: '12 cm', hgt: '7 cm', mid: ['84 cm²', 9.5, 3.5] } })
  })
},

/* 11 */ {
  prompt: 'Any side of a parallelogram can be the base. This one is shown with two heights. Choose every calculation that gives its area.',
  sub: 'A height goes with the sides it meets at a right angle.',
  why: () => whyBox(paraPic(more(P11, { s: 1 })), 20, [
    'The 8 cm height meets the 15 cm base at a right angle: ' + mx('15 × 8 = 120 cm²') + '. The 12 cm height meets the 10 cm sides at a right angle: ' + mx('10 × 12 = 120 cm²') + '.',
    'Both give the same area, as they must. ' + mx('15 × 10') + ' multiplies two sides, and ' + mx('15 × 12') + ' pairs a base with the other base’s height.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(paraPic(P11)));
    const ch = makeChoices(ctl, [mx('15 × 8'), mx('15 × 10'), mx('15 × 12'), mx('10 × 12')], ctx, true);
    ch.wrap.classList.add('ap-four');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 2 && s.includes(0) && s.includes(3)) return true;
        if (s.includes(1)) { ch.mark(1, 'bad'); return 'That multiplies two sides of the parallelogram. The 10 cm side leans, so it is not a height for the 15 cm base.'; }
        if (s.includes(2)) { ch.mark(2, 'bad'); return 'The 12 cm line does not meet the 15 cm base at a right angle. Find the sides it does meet at a right angle: it is the height for those.'; }
        return 'There is one more. Any side can be the base, as long as you multiply it by the height that meets it at a right angle.';
      },
      win: () => mx('15 × 8') + ' and ' + mx('10 × 12') + ' both give 120 cm². Each base is multiplied by the height that is perpendicular to it.',
      won() { [0, 3].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 3]); }
    };
  }
},

/* 12 */ {
  prompt: 'This parallelogram has an area of 54 cm². A diagonal cuts it into two identical triangles. What is the area of the blue triangle?',
  why: () => whyBox(paraPic(more(P12, { s: 1, diagKnown: true, hgt: true, pad: [26, 14, 30, 14], labs: { tri: ['27 cm²', 5.4, 1.5], top: 'Parallelogram: 54 cm²', base: '9 cm', hgt: '6 cm' }, at: { hgt: 0.7 } })), 15, [
    'The two triangles are identical, so each is half of the parallelogram: ' + mx('54 ÷ 2 = 27 cm²') + '.',
    'The parallelogram is base × height, ' + mx('9 × 6 = 54') + '. That is why a triangle is half of base × height: ' + mx('½ × 9 × 6 = 27') + '.'
  ]),
  build: typed({
    draw: stage => makePara(stage, P12),
    label: 'Area of the triangle =', post: 'cm²', ans: 27,
    fb: v => v === 54 ? 'That is the whole parallelogram. The diagonal cuts it into two identical triangles.'
      : v === 108 ? 'That is double the parallelogram. The triangle is a part of the parallelogram, so its area is less than 54 cm².' : '',
    hint: 'The diagonal cuts the parallelogram into two identical triangles. What fraction of the parallelogram is each one?',
    win: 'Half of 54 cm² is 27 cm². Two identical triangles make a parallelogram with the same base and height, which is why a triangle is half of base × height.',
    done: pic => pic.update({ diagKnown: true, labs: { tri: '27 cm²', top: 'Parallelogram: 54 cm²' } })
  })
},

/* 13 */ {
  prompt: 'A garden bed is a parallelogram with a base of 9 m, a perpendicular height of 4 m and slanted sides of 5 m. What is its area?',
  why: () => whyBox(paraPic(more(P13, { s: 1, labs: P13B })), 16, [
    'Base 9 m and perpendicular height 4 m: ' + mx('9 × 4 = 36 m²') + '.',
    'The 5 m sides are slanted, so they are not used.'
  ]),
  build: typed({
    draw: stage => makePara(stage, P13),
    label: 'Area of the bed =', post: 'm²', ans: 36,
    fb: v => v === 45 ? 'That is base × slanted side. A slanted side is longer than the height: use the length that meets the base at a right angle.'
      : v === 18 ? 'That is not base × height. Nothing needs halving (that is for a triangle), and the lengths are not added. Multiply the base by the perpendicular height.'
      : v === 28 ? 'That is the distance around the bed. Area is base × perpendicular height.'
      : v === 20 ? 'That multiplies the 5 m slanted side by the height. Use the base, and the height that meets it at a right angle.'
      : v === 13 ? '13 is ' + mx('9 + 4') + '. Area multiplies the base by the height.' : '',
    hint: 'Area = base × perpendicular height. Leave the slanted sides out.',
    win: mx('9 × 4 = 36 m²') + '. The 5 m slanted sides are not needed.',
    done: pic => pic.update({ labs: P13B }),
    recap: 'The garden bed has an area of 36 m².'
  }),
  then: {
    prompt: 'Turf costs $15 for each square metre. What does the turf for this 36 m² bed cost?',
    why: () => whyBox(paraPic(more(P13, { s: 1, labs: P13B })), 16, [
      'Each square metre costs $15 and the bed is 36 m²: ' + mx('36 × 15 = $540') + '.',
      'One way to work it out: ' + mx('36 × 10 = 360') + ' and ' + mx('36 × 5 = 180') + ', and ' + mx('360 + 180 = 540') + '.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Cost = $', ans: 540,
      fb: v => v === 675 ? 'That is ' + mx('45 × 15') + ', and 45 comes from the slanted side. The bed is 36 m².'
        : v === 51 ? '51 is ' + mx('36 + 15') + '. Every one of the 36 square metres costs $15.'
        : v === 270 ? 'That is the cost of 18 m², half of the bed. The whole bed is 36 m².'
        : v === 36 || v === 15 ? 'That is one of the two numbers. Every one of the 36 square metres costs $15.' : '',
      hint: 'Every square metre costs $15 and the bed is 36 m². Multiply the two: 36 tens and 36 fives.',
      win: mx('36 × 15 = $540') + '.'
    })
  }
},

/* 14 */ {
  prompt: 'A parallelogram has an area of 30 cm². Choose every base and perpendicular height it could have.',
  why: () => whyBox('<div class="ap-row">' + paraPic(SAME30(5, 6)) + paraPic(SAME30(10, 3)) + paraPic(SAME30(15, 2)) + '</div>', 20, [
    mx('5 × 6') + ', ' + mx('10 × 3') + ' and ' + mx('15 × 2') + ' all make 30, so those three parallelograms have the same area.',
    mx('9 × 6 = 54') + ' and ' + mx('24 × 6 = 144') + '. Those pairs only reach 30 by adding (and, for 9 and 6, doubling). Area multiplies.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [[5, 6], [9, 6], [10, 3], [15, 2], [24, 6]].map(p => 'Base ' + p[0] + ' cm, height ' + p[1] + ' cm'), ctx, true);
    return {
      check() {
        const s = ch.sel();
        if (s.length === 3 && [0, 2, 3].every(i => s.includes(i))) return true;
        if (s.includes(4)) { ch.mark(4, 'bad'); return mx('24 + 6') + ' is 30, but area multiplies the base by the height. What is ' + mx('24 × 6') + '?'; }
        if (s.includes(1)) { ch.mark(1, 'bad'); return mx('9 + 6') + ' doubled is 30, but that is how to find the distance around a rectangle. Area multiplies the base by the height.'; }
        return 'There are more. Multiply each base by its height, and keep every pair that makes 30.';
      },
      win: () => mx('5 × 6') + ', ' + mx('10 × 3') + ' and ' + mx('15 × 2') + ' all make 30 cm². Parallelograms with different bases and heights can have the same area.',
      won() { [0, 2, 3].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 2, 3]); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students talk about this parallelogram. Agree or disagree with each one.',
  why: () => whyBox(paraPic(P15), 16, [
    'Area = base × perpendicular height: ' + mx('14 × 4 = 56 cm²') + '. The 5 cm side is slanted, so ' + mx('14 × 5 = 70') + ' is too much.',
    'Cam is thinking of the hinged frame. Its sides kept their lengths, but its perpendicular height dropped as it leaned, so its area got smaller.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(paraPic(P15)));
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Its area is ' + mx('14 × 5 = 70 cm²') + '.”', agree: false,
        hint: 'Which length did Ava multiply the base by? Does it meet the base at a right angle?', why: 'The 5 cm side is slanted. The height must meet the base at a right angle, so the 4 cm length is the one to use.' },
      { who: who[1], say: '“Its area is ' + mx('14 × 4 = 56 cm²') + '.”', agree: true,
        hint: 'Ben multiplied the base by the perpendicular height. Is that the rule?', why: 'Base × perpendicular height: ' + mx('14 × 4 = 56 cm²') + '.' },
      { who: who[2], say: '“Push a rectangle over and its area stays the same, as long as its sides keep their lengths.”', agree: false,
        hint: 'Think of the hinged frame. Its strips kept their lengths. What happened to its height?', why: 'The hinged frame kept its side lengths, but its perpendicular height dropped, so its area got smaller.' }
    ], ctx);
    $('.claims', ctl).classList.add('ap-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right: base × perpendicular height. Ava used a slanted side, and Cam forgot that a frame pushed over gets lower.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Cut and slide'], [4, 'Base and height'], [9, 'Using the formula']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A parallelogram has the area of a rectangle with the same base and the same perpendicular height.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + paraSvg(Object.assign({ k: 7, pad: [3, 3, 3, 3], say: '' }, o), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art({ b: 4, ht: 4, a: 2, cut: 4 }) + '<span>A parallelogram can be cut and slid into a rectangle with the same base and height.</span></li>' +
    '<li>' + art({ b: 4, ht: 4, a: 2, hgt: true }) + '<span>Area = base × perpendicular height.</span></li>' +
    '<li>' + art({ b: 3, ht: 4, a: 3, hgt: true }) + '<span>The slanted side is not used. A frame pushed over keeps its sides and loses area.</span></li>' +
    '<li>' + art({ b: 4, ht: 4, a: 3, hgt: true, h2: true }) + '<span>Any side can be the base, with the height that is perpendicular to it.</span></li></ul>'));
}
