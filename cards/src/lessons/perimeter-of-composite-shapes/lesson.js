// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['perimeter', 'composite shape'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pc-box">' +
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
const whyBox = (pic, width, lines) => '<div class="pc-wy"><div class="pc-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="pc-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- composite shapes, drawn to scale ---------- */
// compSvg(o, live): a composite shape drawn from its corner points. All lengths are in units; k is the number of
// pixels to a unit. Side i runs from corner i to corner i + 1 (the last side runs back to corner 0).
// o: { pts: [[x, y], ...] the corners in order round the shape (either way), y upwards,
//      k, pad: [top, right, bottom, left] room for the labels in pixels, s: scale on the page,
//      labs: one entry for each side: a label ('6 m'), '?' or '? m' (blue: the side to find) or null (no label).
//            A label is written outside the shape beside its side,
//      at: { 3: 0.7 } moves the label of side 3 along its side (0 = its first corner, 1 = its second; default 0.5),
//      ra: which corners get a right-angle mark: true (the default: every right-angled corner), false, or a list of
//          corner numbers. At a corner that turns outwards (a notch) the mark is drawn in the notch,
//      dash: [{ a: [x, y], b: [x, y], lab, side: 1 or -1 (which side of the line its label goes), t: place along it }]
//            dashed lines: a join between two parts, or the rectangle the shape was cut from. Its key is 'd0', 'd1', ...
//      marks: [[x, y, ux, uy, vx, vy]] extra right-angle marks at (x, y) between the directions u and v (in units),
//      fill: 'known' (yellow, the default), 'other' (purple: a second shape) or 'plain',
//      cells: true draws the unit squares inside the shape,
//      mid: [text, x, y] a label inside the shape,
//      hi: { 2: 'sel', d0: 'bad' } draws a side or a dashed line thick: 'sel' (blue: the student's own mark),
//          'good', 'bad' or 'on' (dark),
//      tap: true makes every side and every dashed line a button (makeWalk), say: the description }
// The next three lessons copy compSvg, compPic and makeComp.
const PC_PAD = [26, 52, 28, 52];
let PC_ID = 0;
function compBox(o) {
  const all = o.pts.concat((o.dash || []).flatMap(d => [d.a, d.b])), xs = all.map(p => p[0]), ys = all.map(p => p[1]), pad = o.pad || PC_PAD;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x0, x1, y0, y1, pad, W: pad[3] + (x1 - x0) * o.k + pad[1], H: pad[0] + (y1 - y0) * o.k + pad[2] };
}
function compSvg(o, live) {
  const { x0, x1, y0, y1, pad, W, H } = compBox(o), k = o.k, n = o.pts.length, labs = o.labs || [], at = o.at || {}, hi = o.hi || {}, dash = o.dash || [];
  const P = p => [pad[3] + (p[0] - x0) * k, pad[0] + (y1 - p[1]) * k];
  const n1 = v => (+v).toFixed(1), q = o.pts.map(P), nxt = i => (i + 1) % n;
  const line = (cls, a, b, more2) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"' + (more2 || '') + '/>';
  const txt = (cls, x, y, anchor, t) => '<text class="pc-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  // twice the signed area on the page: its sign says which way round the corners go
  const turn = q.reduce((t, a, i) => t + a[0] * q[nxt(i)][1] - q[nxt(i)][0] * a[1], 0) > 0 ? 1 : -1;
  // a label beside the line ab, t of the way along it, on the side of the unit normal (nx, ny)
  const beside = (a, b, t, nx, ny, label, cls) => {
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    return txt(cls, x + nx * 9, y + ny * 9 + (ny > 0.5 ? 14 : ny < -0.5 ? -2 : 6), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label);
  };
  const normal = (a, b, sign) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); return [sign * (b[1] - a[1]) / len, -sign * (b[0] - a[0]) / len]; };
  const ra = (v, u, w) => '<path class="pc-ra" d="M' + n1(v[0] + u[0] * 9) + ' ' + n1(v[1] + u[1] * 9) + 'L' + n1(v[0] + (u[0] + w[0]) * 9) + ' ' + n1(v[1] + (u[1] + w[1]) * 9) + 'L' + n1(v[0] + w[0] * 9) + ' ' + n1(v[1] + w[1] * 9) + '"/>';
  const unit = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; };
  const id = 'pc-clip' + (++PC_ID), poly = q.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
  let s = '<polygon class="pc-shape ' + (o.fill || 'known') + '" points="' + poly + '"/>';
  if (o.cells) {
    s += '<clipPath id="' + id + '"><polygon points="' + poly + '"/></clipPath><g clip-path="url(#' + id + ')">';
    for (let x = Math.ceil(x0); x <= x1; x++) s += line('pc-gl', P([x, y0]), P([x, y1]));
    for (let y = Math.ceil(y0); y <= y1; y++) s += line('pc-gl', P([x0, y]), P([x1, y]));
    s += '</g><polygon class="pc-shape plain" points="' + poly + '"/>';
  }
  dash.forEach((d, j) => { s += line('pc-dash' + (hi['d' + j] ? ' ' + hi['d' + j] : ''), P(d.a), P(d.b)); });
  if (o.ra !== false) q.forEach((v, i) => {
    if (Array.isArray(o.ra) && !o.ra.includes(i)) return;
    const u = unit(v, q[(i + n - 1) % n]), w = unit(v, q[nxt(i)]);
    if (Math.abs(u[0] * w[0] + u[1] * w[1]) < 0.001) s += ra(v, u, w);
  });
  (o.marks || []).forEach(m => { s += ra(P([m[0], m[1]]), [m[2], -m[3]], [m[4], -m[5]]); });
  q.forEach((a, i) => { if (hi[i]) s += line('pc-hl ' + hi[i], a, q[nxt(i)]); });
  q.forEach((a, i) => {
    if (labs[i] == null) return;
    const b = q[nxt(i)], nm = normal(a, b, turn);
    s += beside(a, b, at[i] == null ? 0.5 : at[i], nm[0], nm[1], labs[i], hi[i] && hi[i] !== 'on' ? hi[i] : '');
  });
  dash.forEach((d, j) => {
    if (d.lab == null) return;
    const a = P(d.a), b = P(d.b), nm = normal(a, b, d.side || 1);
    s += beside(a, b, d.t == null ? 0.5 : d.t, nm[0], nm[1], d.lab, hi['d' + j] || '');
  });
  if (o.mid) { const p = P([o.mid[1], o.mid[2]]); s += txt('in', p[0], p[1] + 6, 'middle', o.mid[0]); }
  if (live && o.tap) {
    // the middle part of each line, so that two lines that meet do not share a tap target
    const hit = (key, a, b, say) => { const m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      return line('pc-hit', m(0.2), m(0.8), ' data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + (hi[key] === 'sel') + '" aria-label="' + say + '"'); };
    q.forEach((a, i) => { s += hit(i, a, q[nxt(i)], 'Side ' + (i + 1) + ' of ' + n + (labs[i] ? ', labelled ' + labs[i] : '')); });
    dash.forEach((d, j) => { s += hit('d' + j, P(d.a), P(d.b), 'The dashed line' + (d.lab ? ', labelled ' + d.lab : '')); });
  }
  return '<svg class="pc-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A composite shape') + '">' + s + '</svg>';
}
const compWidth = o => 'width:min(100%,' + (compBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
// compPic(o): a still, labelled composite shape, as HTML (for bridges, Why? panels and rows of pictures).
const compPic = o => '<div class="pc-pic" style="' + compWidth(o) + '">' + compSvg(o, false) + '</div>';
// makeComp(host, o): the same picture on a card. update(more) redraws it with changes.
function makeComp(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="pc-pic" style="' + compWidth(o) + '">' + compSvg(o, false) + '</div>');
  host.append(box);
  return { update(more2) { Object.assign(o, more2); box.innerHTML = compSvg(o, false); } };
}

// makeWalk(host, o, ctx): the student walks around a shape by tapping its sides one after another. Each tapped side
// lights up (blue) and a running total of the lengths builds under the picture; a second tap takes a side out again.
// o: as for compSvg, with lens: the length of each side as a number, in order; each dashed line has len as well;
//    unit: 'm'. Every side and every dashed line can be tapped (or reached with Tab and pressed with Enter or Space).
// Returns { keys(): the lines chosen, in the order tapped (a side's number, or 'd0' for the first dashed line),
//           total(), set(keys), mark(cls, keys): colour the chosen lines (or only those in keys) 'good' or 'bad',
//           lock(), update(more) }.
function makeWalk(host, o, ctx) {
  o = Object.assign({}, o, { tap: true });
  const wrap = h('<div class="pc-walk"><div class="pc-pic" style="' + compWidth(o) + '"></div><p class="pc-tot" aria-live="polite"></p></div>');
  const box = $('.pc-pic', wrap), tot = $('.pc-tot', wrap);
  let order = [], locked = false, marks = {};
  const len = key => typeof key === 'number' ? o.lens[key] : o.dash[+String(key).slice(1)].len;
  const total = () => order.reduce((t, key) => t + len(key), 0);
  function draw(focus) {
    const hi = {};
    order.forEach(key => { hi[key] = marks[key] || 'sel'; });
    o.hi = hi;
    box.innerHTML = compSvg(o, !locked);
    tot.innerHTML = order.length ? '<span class="m">' + order.map(len).join(' + ') + (order.length > 1 ? ' = ' + total() : '') + ' ' + o.unit + '</span>' : 'Tap a side to start.';
    if (focus != null) { const el = box.querySelector('.pc-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(raw, byKey) {
    if (locked || raw == null) return;
    const key = /^\d+$/.test(raw) ? +raw : raw;
    order = order.includes(key) ? order.filter(x => x !== key) : order.concat([key]);
    marks = {};
    draw(byKey ? raw : null);
    ctx.touch(order.length > 0);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.pc-hit'); if (el) tap(el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.pc-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(el.dataset.k, true);
  });
  draw();
  host.append(wrap);
  return {
    keys: () => order.slice(), total,
    set(keys) { order = keys.slice(); marks = {}; draw(); },
    mark(cls, keys) { (keys || order).forEach(key => { marks[key] = cls; }); draw(); },
    lock() { locked = true; draw(); },
    update(more2) { Object.assign(o, more2); draw(); }
  };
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
// A single-choice card. q: { draw(stage), items, ans, fb, win }
const choice = q => (stage, ctl, ctx) => {
  q.draw(stage);
  const ch = makeChoices(ctl, q.items, ctx);
  ch.wrap.classList.add('pc-three');
  return {
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); },
    solve() { ch.set([q.ans]); }
  };
};
const sum = (a, tot, unit) => mx(a.join(' + ') + ' = ' + tot + (unit ? ' ' + unit : ''));

/* ---------- the shapes (the numbers are in the brief's Numbers section) ---------- */
const RIGHT = 'Every corner is a right angle. ';
// 1: an L-shaped garden bed. Four sides have a number; the sides of the step do not.
const S1 = { pts: [[0, 0], [11, 0], [11, 3], [5, 3], [5, 7], [0, 7]], k: 22, s: 1.1, labs: ['11 m', '3 m', null, null, '5 m', '7 m'],
  say: 'An L-shaped garden bed with six sides. ' + RIGHT + 'The bottom is 11 metres, the right side 3 metres, the top 5 metres and the left side 7 metres. The two sides of the step have no number.' };
const S1_ALL = ['11 m', '3 m', '6 m', '4 m', '5 m', '7 m'];
// 2: another L shape, with its step at the top left
const S2 = { pts: [[0, 0], [12, 0], [12, 9], [5, 9], [5, 6], [0, 6]], k: 20, s: 1.1, labs: ['12 cm', '9 cm', '7 cm', null, '?', '6 cm'], at: { 4: 0.7 },
  say: 'An L shape with six sides. ' + RIGHT + 'The bottom is 12 centimetres, the right side 9 centimetres, the top 7 centimetres and the left side 6 centimetres. The step has a horizontal side and a vertical side with no number. The side to find is marked with a question mark.' };
// 3: two rectangles joined along a dashed line
const S3 = { pts: [[0, 0], [9, 0], [9, 4], [4, 4], [4, 7], [0, 7]], k: 24, s: 1.1, labs: ['9 m', '4 m', '5 m', '3 m', '4 m', '7 m'], lens: [9, 4, 5, 3, 4, 7], unit: 'm',
  dash: [{ a: [4, 0], b: [4, 4], lab: '4 m', len: 4, side: -1 }],
  say: 'A shape made of two rectangles: a tall one on the left and a short one on the right, joined along a dashed line 4 metres long. The six outside sides are 9, 4, 5, 3, 4 and 7 metres.' };
const S3_OUT = { 0: 'on', 1: 'on', 2: 'on', 3: 'on', 4: 'on', 5: 'on' };
// 5: a T shape
const S5 = { pts: [[3, 0], [8, 0], [8, 7], [12, 7], [12, 9], [0, 9], [0, 7], [3, 7]], k: 20, s: 1.1, labs: ['5 cm', '7 cm', null, '2 cm', '12 cm', null, '3 cm', '7 cm'],
  say: 'A T shape with eight sides. ' + RIGHT + 'The top is 12 centimetres and the right end of the bar is 2 centimetres. The stem is 5 centimetres across the bottom and 7 centimetres up its right side. The underside of the bar on the left is 3 centimetres and the left side of the stem is 7 centimetres. Two sides have no number.' };
const S5_ALL = ['5 cm', '7 cm', '4 cm', '2 cm', '12 cm', '2 cm', '3 cm', '7 cm'];
// 6: a rectangle with a corner cut away (the corner is dashed)
const S6 = { pts: [[0, 0], [8, 0], [8, 3], [5, 3], [5, 5], [0, 5]], k: 26, s: 1.1, labs: ['8 m', null, null, null, null, '5 m'], at: { 2: 0.3, 3: 0.75 },
  dash: [{ a: [5, 5], b: [8, 5], lab: '3 m', side: 1 }, { a: [8, 5], b: [8, 3], lab: '2 m', side: 1 }],
  say: 'A rectangle 8 metres long and 5 metres high, with a rectangle 3 metres by 2 metres cut from its top right corner. The corner that was cut away is drawn dashed.' };
const S6_ALL = ['8 m', '3 m', '3 m', '2 m', '5 m', '5 m'];
// 7: an L shape inside its surrounding rectangle
const S7 = { pts: [[0, 0], [14, 0], [14, 5], [8, 5], [8, 9], [0, 9]], k: 17, s: 1.15, labs: ['14 m', null, null, null, null, '9 m'], at: { 3: 0.72 },
  dash: [{ a: [8, 9], b: [14, 9], lab: '6 m', side: 1 }, { a: [14, 9], b: [14, 5], lab: '4 m', side: 1 }],
  say: 'An L shape inside a dashed rectangle 14 metres long and 9 metres high. The corner of the rectangle that is not part of the L shape is 6 metres long and 4 metres high.' };
const S7_ALL = ['14 m', '5 m', '6 m', '4 m', '8 m', '9 m'];
// 8: a rectangle with a notch in the middle of its top side
const S8 = { pts: [[0, 0], [12, 0], [12, 7], [9, 7], [9, 4], [5, 4], [5, 7], [0, 7]], k: 22, s: 1.1, labs: ['12 m', null, null, null, '4 m', '3 m', '5 m', '7 m'], at: { 3: 0.34, 5: 0.66 },
  say: 'A rectangle 12 metres long and 7 metres high with a rectangular notch cut into its top side. The notch is 4 metres wide and 3 metres deep, and it starts 5 metres from the left end of the top side.' };
const S8_ALL = ['12 m', '7 m', '3 m', '3 m', '4 m', '3 m', '5 m', '7 m'];
// 10: a rectangle with a right-angled triangle joined to its right end
const S10 = { pts: [[0, 0], [13, 0], [7, 8], [0, 8]], k: 20, s: 1.1, labs: ['13 m', '10 m', '7 m', '8 m'],
  dash: [{ a: [7, 0], b: [7, 8], lab: '8 m', side: 1 }], marks: [[7, 0, 1, 0, 0, 1]],
  say: 'A rectangle 7 metres long and 8 metres high with a right-angled triangle joined to its right end. The bottom of the whole shape is 13 metres, the slanted side 10 metres, the top 7 metres and the left side 8 metres. The dashed join inside the shape is 8 metres.' };
// 11: an L-shaped desk top, drawn in metres, with its sides labelled in two units
const S11 = { pts: [[0, 0], [2, 0], [2, 1.5], [1.2, 1.5], [1.2, 0.9], [0, 0.9]], k: 120, s: 1.1, pad: [26, 66, 28, 62], labs: ['2 m', '150 cm', '80 cm', '60 cm', '120 cm', '90 cm'], at: { 3: 0.3 },
  say: 'An L-shaped desk top with six sides. ' + RIGHT + 'Going round: 2 metres, 150 centimetres, 80 centimetres, 60 centimetres, 120 centimetres and 90 centimetres.' };
// 12: a rectangle and a right-angled triangle; the slanted side is the one to find
const S12 = { pts: [[0, 0], [17, 0], [5, 5], [0, 5]], k: 16, s: 1.15, labs: ['17 m', '?', '5 m', '5 m'], mid: ['Perimeter 40 m', 4.6, 2.2],
  say: 'A shape with four sides and a perimeter of 40 metres. The bottom is 17 metres, the top 5 metres and the left side 5 metres, with right angles at the two left corners. The slanted side on the right is the one to find.' };
// 13: an L-shaped yard
const S13 = { pts: [[0, 0], [15, 0], [15, 6], [9, 6], [9, 10], [0, 10]], k: 16, s: 1.15, labs: ['15 m', '6 m', null, null, '9 m', '10 m'], at: { 3: 0.72 },
  say: 'An L-shaped yard with six sides. ' + RIGHT + 'The bottom is 15 metres, the right side 6 metres, the top 9 metres and the left side 10 metres. The two sides of the step have no number.' };
const S13_ALL = ['15 m', '6 m', '6 m', '4 m', '9 m', '10 m'];
// 14: two shapes of 12 unit squares
const A14 = { pts: [[0, 0], [4, 0], [4, 3], [0, 3]], k: 26, pad: [6, 6, 6, 6], cells: true, ra: false, say: 'Shape A: a rectangle 4 squares long and 3 squares high.' };
const B14 = { pts: [[0, 0], [5, 0], [5, 3], [4, 3], [4, 2], [1, 2], [1, 3], [0, 3]], k: 26, pad: [6, 6, 6, 6], cells: true, ra: false,
  say: 'Shape B: 5 squares long and 3 squares high, with a notch 3 squares wide and 1 square deep cut into the middle of its top side.' };
const fig = (pic, cap) => '<figure class="pc-fig">' + pic + '<figcaption>' + cap + '</figcaption></figure>';
const pair14 = () => '<div class="pc-row">' + fig(compPic(A14), 'Shape A') + fig(compPic(B14), 'Shape B') + '</div>';

const cards = [

/* 1: the hook, and the target misconception (adding only the sides that have a number) */ {
  prompt: 'This garden bed is L-shaped, and every corner is a right angle. How many metres of edging are needed to go all the way round it?',
  sub: 'Fencing, edging and skirting boards are bought by the metre. To order the right amount, you need the distance all the way round.',
  why: () => whyBox(compPic(more(S1, { labs: S1_ALL })), 17, [
    'Two sides have no number. Across: the top is 5 m and the bottom is 11 m, so the step is ' + mx('11 − 5 = 6 m') + ' long. Up: the left side is 7 m and the right side is 3 m, so the step is ' + mx('7 − 3 = 4 m') + ' high.',
    'All six sides: ' + sum([11, 3, 6, 4, 5, 7], 36, 'm') + '. Adding only the four numbers on the picture gives 26 m, which leaves two sides with no edging.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S1),
    label: 'Edging needed =', post: 'm', ans: 36,
    fb: v => v === 26 ? 'That is the sum of the four numbers on the picture. The bed has six sides, and the edging runs along every one of them. Which two sides have no number yet?'
      : v === 30 || v === 32 ? 'You have five of the six sides. One side without a number is still missing from your sum.'
      : v === 77 ? 'That is ' + mx('11 × 7') + ', which measures the space inside a rectangle. Edging runs along the sides: add the lengths of all six.'
      : v === 18 ? 'That is ' + mx('11 + 7') + ', two of the sides. The edging runs along all six sides.' : '',
    hint: 'Two sides have no number. Work out each one from the sides that run the same way, then add all six sides.',
    win: '36 m. The two sides without a number are 6 m and 4 m, and ' + sum([11, 3, 6, 4, 5, 7], 36) + '.',
    done: pic => pic.update({ labs: S1_ALL })
  })
},

/* 2: finding the missing sides, one at a time */ {
  prompt: 'Every corner of this shape is a right angle. How long is the side marked with a blue question mark?',
  sub: 'Compare it with the other sides that run across.',
  why: () => whyBox(compPic(more(S2, { labs: ['12 cm', '9 cm', '7 cm', null, '5 cm', '6 cm'] })), 16, [
    'The 12 cm side runs the whole way across the bottom. Across the top, the 7 cm side and the missing side cover the same distance between them.',
    'So the missing side is ' + mx('12 − 7 = 5 cm') + '.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S2),
    label: 'Missing side =', post: 'cm', ans: 5,
    fb: v => v === 19 ? 'You added the 12 cm and the 7 cm. The 12 cm side runs the whole way across. The 7 cm side and the missing side share that distance between them.'
      : v === 7 ? 'The missing side is not a copy of the 7 cm side. Together, those two sides reach as far across as the 12 cm side.'
      : v === 12 ? 'The 12 cm side runs the whole way across. The missing side covers only part of that distance.'
      : v === 3 ? 'That would come from sides that run up and down. The missing side runs across, so compare it with the 12 cm and 7 cm sides.'
      : v === 6 ? 'The 6 cm side runs up and down. The missing side runs across, so compare it with the 12 cm and 7 cm sides.' : '',
    hint: 'The 7 cm side and the missing side together reach as far across as the 12 cm side along the bottom.',
    win: '5 cm. The two sides across the top match the bottom: ' + mx('12 − 7 = 5') + '.',
    done: pic => pic.update({ labs: ['12 cm', '9 cm', '7 cm', null, '5 cm', '6 cm'] }),
    recap: 'The missing side that runs across is ' + mx('12 − 7 = 5 cm') + '.'
  }),
  then: {
    prompt: 'Now find the other missing side.',
    sub: 'Compare it with the other sides that run up and down.',
    why: () => whyBox(compPic(more(S2, { labs: ['12 cm', '9 cm', '7 cm', '3 cm', '5 cm', '6 cm'] })), 16, [
      'The 9 cm side runs the whole way up the right. On the left, the 6 cm side and the missing side cover the same distance between them.',
      'So the missing side is ' + mx('9 − 6 = 3 cm') + '. Now every side has a length, and the perimeter could be found.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.update({ labs: ['12 cm', '9 cm', '7 cm', '?', '5 cm', '6 cm'] }); return p1.pic; },
      label: 'Missing side =', post: 'cm', ans: 3,
      fb: v => v === 15 ? 'You added the 9 cm and the 6 cm. The 9 cm side runs the whole way up. The 6 cm side and the missing side share that distance between them.'
        : v === 6 ? 'The missing side is not a copy of the 6 cm side. Together, those two sides reach as far up as the 9 cm side.'
        : v === 9 ? 'The 9 cm side runs the whole way up. The missing side covers only part of that distance.'
        : v === 5 ? 'That is the side you have just found, which runs across. This one runs up and down, so compare it with the 9 cm and 6 cm sides.' : '',
      hint: 'The 6 cm side and the missing side together reach as far up as the 9 cm side on the right.',
      win: '3 cm. The two sides on the left match the right: ' + mx('9 − 6 = 3') + '.',
      done: pic => pic.update({ labs: ['12 cm', '9 cm', '7 cm', '3 cm', '5 cm', '6 cm'] })
    })
  }
},

/* 3: walking round the outside (target misconception: counting a line inside the shape) */ {
  prompt: 'This composite shape is made of two rectangles. Tap every side that is part of its perimeter.',
  sub: 'The dashed line shows where the two rectangles join.',
  why: () => whyBox(compPic(more(S3, { hi: S3_OUT })), 15, [
    'The perimeter is the distance around the outside: ' + sum([9, 4, 5, 3, 4, 7], 32, 'm') + '.',
    'The dashed line is inside the shape. A walk around the outside never goes along it, so its 4 m is not counted.'
  ]),
  build(stage, ctl, ctx) {
    const wk = makeWalk(stage, S3, ctx), out = [0, 1, 2, 3, 4, 5];
    return {
      check() {
        const s = wk.keys(), miss = out.filter(i => !s.includes(i));
        if (!s.includes('d0') && !miss.length) return true;
        if (s.includes('d0')) { wk.mark('bad', ['d0']); return 'One of the lines you tapped is the dashed join. It is inside the shape. Would a walk around the outside of the shape go along it?'; }
        return miss.length === 1 ? 'You have not gone all the way round yet: one outside side is not lit. Trace the outside of the shape with a finger to find it.'
          : 'You have not gone all the way round yet. Trace the outside of the shape with a finger: every side you pass is part of the perimeter.';
      },
      win: () => 'All six outside sides, and not the join. The perimeter is ' + sum([9, 4, 5, 3, 4, 7], 32, 'm') + '.',
      won() { wk.set(out); wk.mark('good'); wk.lock(); },
      solve() { wk.set(out); }
    };
  }
},

/* 4 (bridge) */ {
  bridge: true,
  prompt: 'The <b>perimeter</b> is the distance around the outside of a shape. Find any missing sides first. A line inside the shape is not part of it.',
  show(stage) { stage.append(h(compPic(more(S3, { hi: S3_OUT })))); }
},

/* 5: a T shape */ {
  prompt: 'Every corner of this T shape is a right angle. What is its perimeter?',
  why: () => whyBox(compPic(more(S5, { labs: S5_ALL })), 16, [
    'Two sides have no number. Across: ' + mx('3 + 5 + 4 = 12') + ', so the underside of the bar on the right is 4 cm. Up: the right of the shape is ' + mx('7 + 2 = 9 cm') + ' high, so on the left the end of the bar is ' + mx('9 − 7 = 2 cm') + '.',
    'All eight sides: ' + sum([5, 7, 4, 2, 12, 2, 3, 7], 42, 'cm') + '.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S5),
    label: 'Perimeter =', post: 'cm', ans: 42,
    fb: v => v === 36 ? 'That is the sum of the six numbers on the picture. The shape has eight sides. Find the two sides without a number first.'
      : v === 38 || v === 40 ? 'You have seven of the eight sides. One side without a number is still missing from your sum.'
      : v === 5 || v === 7 || v === 2 || v === 12 || v === 3 ? 'That is the length of one side. The perimeter is the distance around all eight sides.' : '',
    hint: 'Two sides have no number. Across: the three sides that face down together reach as far across as the 12 cm top. Up: the left of the shape is as high as the right.',
    win: '42 cm. The sides without a number are 4 cm and 2 cm, and ' + sum([5, 7, 4, 2, 12, 2, 3, 7], 42) + '.',
    done: pic => pic.update({ labs: S5_ALL })
  })
},

/* 6: a notch at a corner */ {
  prompt: 'A 3 m by 2 m rectangle is cut from one corner of an 8 m by 5 m rectangle. How does the perimeter of the yellow shape compare with the perimeter of the whole rectangle?',
  why: () => whyBox(compPic(more(S6, { labs: S6_ALL })), 16, [
    'Whole rectangle: ' + sum([8, 5, 8, 5], 26, 'm') + '. Yellow shape: ' + sum([8, 3, 3, 2, 5, 5], 26, 'm') + '.',
    'The cut takes 3 m and 2 m off the edge and puts a 3 m side and a 2 m side in their place, so the perimeter does not change. The area does: it is smaller.'
  ]),
  build: choice({
    draw: stage => makeComp(stage, S6),
    items: ['It is smaller', 'It is larger', 'It is the same'], ans: 2,
    fb: ['The area is smaller, because a piece was cut away. The perimeter is the distance around the edge. Compare the two new sides of the yellow shape with the two dashed sides they replace.',
      'The yellow shape has more sides than the rectangle, but look at how long they are. Compare the two new sides with the two dashed sides they replace.'],
    win: 'It is the same. The two new sides are 3 m and 2 m, exactly as long as the two dashed sides they replace.'
  })
},

/* 7: an L shape and its surrounding rectangle */ {
  prompt: 'The dashed lines complete a rectangle around this L shape. What is the perimeter of the whole rectangle?',
  why: () => whyBox(compPic(S7), 16, [
    'The rectangle is 14 m long and 9 m high. It has two sides of each length.',
    sum([14, 9, 14, 9], 46, 'm') + '.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S7),
    label: 'Perimeter of the rectangle =', post: 'm', ans: 46,
    fb: v => v === 23 ? 'That is one long side and one short side. A rectangle has two of each.'
      : v === 126 ? 'That is ' + mx('14 × 9') + ', the area of the rectangle. The perimeter is the distance around its four sides.'
      : v === 33 ? 'The 6 m and the 4 m are parts of the rectangle’s top and right side. The whole rectangle is 14 m long and 9 m high.' : '',
    hint: 'The rectangle is 14 m long and 9 m high. Add its four sides.',
    win: '46 m. ' + sum([14, 9, 14, 9], 46) + '.',
    recap: 'The whole rectangle has a perimeter of 46 m.'
  }),
  then: {
    prompt: 'Now find the perimeter of the yellow L shape.',
    why: () => whyBox(compPic(more(S7, { labs: S7_ALL, dash: S7.dash.map(d => more(d, { lab: null })) })), 16, [
      'The L shape’s two inner sides are 6 m and 4 m, exactly as long as the dashed sides they replace. Its other sides are ' + mx('14 − 6 = 8 m') + ' and ' + mx('9 − 4 = 5 m') + '.',
      sum([14, 5, 6, 4, 8, 9], 46, 'm') + ', the same as the rectangle. Cutting a rectangle out of a corner changes the area, not the perimeter.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Perimeter of the L shape =', post: 'm', ans: 46,
      fb: v => v === 36 ? 'You took away the 6 m and the 4 m that were cut off. The L shape has two sides of its own in their place. How long is each of them?'
        : v === 56 ? 'You added the 6 m and the 4 m. The L shape’s two inner sides replace the two dashed sides. They are not extra.'
        : v === 33 ? 'That is the sum of the numbers on the picture. Walk around the L shape: it has six sides, and four of them have no number.'
        : v === 23 ? 'That is one long side and one short side. Walk all the way round the L shape.' : '',
      hint: 'Walk around the L shape. Where the rectangle has the dashed 6 m and 4 m sides, the L shape has two sides of its own. How long is each of them?',
      win: '46 m, the same as the rectangle. The two inner sides are 6 m and 4 m, as long as the dashed sides they replace.',
      done: pic => pic.update({ labs: S7_ALL, dash: S7.dash.map(d => more(d, { lab: null })) })
    })
  }
},

/* 8: a notch in the middle of a side */ {
  prompt: 'A notch is cut into the top side of a 12 m by 7 m rectangle. What is the perimeter of the shape?',
  why: () => whyBox(compPic(more(S8, { labs: S8_ALL })), 17, [
    'The two pieces of the top and the bottom of the notch together are as long as the 12 m bottom: ' + mx('5 + 4 + 3 = 12') + '. So far that is the rectangle’s perimeter, ' + sum([12, 7, 12, 7], 38, 'm') + '.',
    'The two sides of the notch are extra, 3 m each: ' + mx('38 + 3 + 3 = 44 m') + '. Going round: ' + sum([12, 7, 3, 3, 4, 3, 5, 7], 44, 'm') + '.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S8),
    label: 'Perimeter =', post: 'm', ans: 44,
    fb: v => v === 38 ? 'That is the perimeter of the rectangle before the notch was cut. The bottom of the notch makes up for the piece of the top that was cut away. What about the two sides of the notch?'
      : v === 41 ? 'You have added one side of the notch. The notch has two sides that go down into the shape.'
      : v === 48 ? 'The bottom of the notch is not extra. It makes up for the 4 m of the top side that was cut away. Only the two sides of the notch are new.'
      : v === 31 ? 'That is the sum of the numbers on the picture. Walk around the shape: it has eight sides.'
      : v === 62 ? 'That doubles every number on the picture. Walk around the shape instead: the 4 m bottom of the notch makes up for the 4 m of the top side that was cut away.'
      : v === 34 ? 'The 4 m that was cut from the top side comes back as the bottom of the notch, so nothing is lost. The two sides of the notch add to the distance.' : '',
    hint: 'Walk around the shape. The two pieces of the top and the bottom of the notch together are as long as the 12 m bottom. The two sides of the notch are extra.',
    win: '44 m. The rectangle’s 38 m, and 3 m more for each side of the notch: ' + mx('38 + 3 + 3 = 44') + '.',
    done: pic => pic.update({ labs: S8_ALL })
  })
},

/* 9 (bridge) */ {
  bridge: true,
  prompt: 'A notch at a <b>corner</b> leaves the perimeter the same. A notch in the <b>middle of a side</b> adds two more sides.',
  show(stage) {
    stage.append(h('<div class="pc-row">' + fig(compPic(more(S6, { s: 0.8, labs: [], dash: S6.dash.map(d => more(d, { lab: null })), hi: { 2: 'on', 3: 'on' } })), 'Corner: the two new sides replace two sides of the same length.') +
      fig(compPic(more(S8, { s: 0.8, labs: [], hi: { 3: 'on', 5: 'on' } })), 'Middle of a side: the two sides of the notch are extra.') + '</div>'));
  }
},

/* 10: a slanted side, and a join that is not counted */ {
  prompt: 'A right-angled triangle is joined to one end of a rectangle. What is the perimeter of the whole shape?',
  sub: 'The dashed line shows where the two parts join.',
  why: () => whyBox(compPic(more(S10, { hi: { 0: 'on', 1: 'on', 2: 'on', 3: 'on' } })), 17, [
    'Walk around the outside: along the bottom, up the slanted side, back along the top and down the left side. ' + sum([13, 10, 7, 8], 38, 'm') + '.',
    'The dashed 8 m line is inside the shape, where the rectangle and the triangle join. The walk never goes along it, so it is not counted.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S10),
    label: 'Perimeter =', post: 'm', ans: 38,
    fb: v => v === 46 ? 'You have included the dashed 8 m line. It is inside the shape, where the two parts join. Would a walk around the outside go along it?'
      : v === 28 || v === 30 || v === 31 || v === 25 ? 'One of the four outside sides is missing from your sum. Walk all the way round: bottom, slanted side, top and left side.'
      : v === 36 || v === 54 ? 'Check which four lines are on the outside of the shape. The slanted side is one of them. The dashed line is a join inside the shape.' : '',
    hint: 'Walk around the outside: along the bottom, up the slanted side, back along the top and down the left side. Add those four lengths.',
    win: '38 m. ' + sum([13, 10, 7, 8], 38) + '. The dashed join is inside the shape, so it is not counted.'
  })
},

/* 11: two units */ {
  prompt: 'An edging strip goes all the way round this L-shaped desk top. How many metres of strip are needed?',
  sub: 'Some of the lengths are in centimetres and some are in metres.',
  why: () => whyBox(compPic(more(S11, { labs: ['200 cm', '150 cm', '80 cm', '60 cm', '120 cm', '90 cm'], pad: [26, 66, 28, 66] })), 17, [
    'Lengths can be added only when they are in the same unit. 2 m is 200 cm, so in centimetres: ' + sum([200, 150, 80, 60, 120, 90], 700, 'cm') + '.',
    '100 cm make 1 m, so 700 cm is ' + mx('700 ÷ 100 = 7 m') + '.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S11),
    label: 'Strip needed =', post: 'm', ans: 7,
    fb: v => v === 502 ? 'You added the numbers as they stand, but 2 m and 150 cm are in different units. Change every length to the same unit before you add.'
      : v === 700 ? 'That is the perimeter in centimetres. The question asks for metres.'
      : v === 70 || v === 0.7 ? 'Your sum is right, but check the change of unit: 100 cm make 1 m.'
      : v === 5 || v === 500 ? 'One side is missing from your sum. The desk top has six sides, and one of them is in metres.' : '',
    hint: 'Change every length to centimetres, or every length to metres. Then add all six sides.',
    win: '7 m. In centimetres, ' + sum([200, 150, 80, 60, 120, 90], 700) + ', and 700 cm is 7 m.'
  })
},

/* 12: working backwards from the perimeter */ {
  prompt: 'The perimeter of this shape is 40 m. How long is the slanted side?',
  why: () => whyBox(compPic(more(S12, { labs: ['17 m', '13 m', '5 m', '5 m'] })), 18, [
    'The perimeter is the sum of all four sides. The three sides with a number add to ' + mx('17 + 5 + 5 = 27 m') + '.',
    'The slanted side is what is left of the 40 m: ' + mx('40 − 27 = 13 m') + '.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S12),
    label: 'Slanted side =', post: 'm', ans: 13,
    fb: v => v === 27 ? 'That is the sum of the three sides you know. The slanted side is what is left of the 40 m.'
      : v === 67 ? 'You added the perimeter to the three sides. The perimeter is already the total of all four sides, so the slanted side is the part of the 40 m that is left.'
      : v === 40 ? 'That is the whole perimeter. The slanted side is one part of it.'
      : v === 12 ? 'That is ' + mx('17 − 5') + ', how far the slanted side reaches across. Its own length comes from the perimeter: what is left of the 40 m?'
      : v === 5 || v === 17 ? 'That is one of the sides you were given. The slanted side is what is left of the 40 m after the other three sides.' : '',
    hint: 'The four sides add to 40 m. Add the three sides you know, then find what is left.',
    win: '13 m. The three known sides add to ' + mx('17 + 5 + 5 = 27') + ', and ' + mx('40 − 27 = 13') + '.',
    done: pic => pic.update({ labs: ['17 m', '13 m', '5 m', '5 m'] })
  })
},

/* 13: a cost */ {
  prompt: 'This L-shaped yard needs a fence all the way round. Fencing costs $12 for each metre. What does the fence cost?',
  why: () => whyBox(compPic(more(S13, { labs: S13_ALL })), 17, [
    'The two sides without a number are ' + mx('15 − 9 = 6 m') + ' and ' + mx('10 − 6 = 4 m') + ', so the perimeter is ' + sum([15, 6, 6, 4, 9, 10], 50, 'm') + '.',
    'Each metre costs $12: ' + mx('50 × 12 = 600') + ', so the fence costs $600.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S13),
    label: 'Cost of the fence = $', ans: 600,
    fb: v => v === 480 ? 'You have priced 40 m of fence, the four sides that have a number. Two sides of the yard have no number yet, and they need a fence too.'
      : v === 50 ? 'That is the perimeter in metres. Each metre of fencing costs $12.'
      : v === 62 ? 'You added the price to the perimeter. Each of the 50 metres costs $12.'
      : v === 40 ? 'That is the sum of the four numbers on the picture. Find the two sides without a number, then the cost.'
      : v === 552 || v === 528 ? 'One side of the yard is still missing from your perimeter. The yard has six sides.' : '',
    hint: 'First find the perimeter: work out the two sides without a number, then add all six. Then multiply by the price of one metre.',
    win: '$600. The perimeter is ' + sum([15, 6, 6, 4, 9, 10], 50, 'm') + ', and ' + mx('50 × 12 = 600') + '.',
    done: pic => pic.update({ labs: S13_ALL })
  })
},

/* 14: the same area, a different perimeter */ {
  prompt: 'Each shape is made from 12 unit squares. Which shape has the greater perimeter?',
  why: () => whyBox(pair14(), 17, [
    'Count the unit lengths around the edge. Shape A: ' + sum([4, 3, 4, 3], 14) + ' units. Shape B: ' + sum([5, 3, 1, 1, 3, 1, 1, 3], 18) + ' units.',
    'Both shapes cover 12 squares, so they have the same area. The same area does not mean the same perimeter: the notch gives Shape B more edge.'
  ]),
  build: choice({
    draw: stage => { stage.append(h(pair14())); },
    items: ['Shape A', 'Shape B', 'They are the same'], ans: 1,
    fb: ['Count the unit lengths around the edge of each shape, one side at a time. Which total is greater?', ,
      'The two shapes have the same area: 12 squares each. That does not make their perimeters the same. Count the unit lengths around the edge of each shape.'],
    win: 'Shape B: 18 units against 14 units. The same area does not mean the same perimeter.'
  })
},

/* 15: claims */ {
  prompt: 'Three students talk about perimeter. Agree with the ones who are right.',
  why: () => whyBox(compPic(more(S1, { labs: S1_ALL })), 17, [
    'Ava’s rule fails on the garden bed: its numbers add to 26 m, but all six sides add to 36 m. A number on a dashed join must be left out as well.',
    'Ben is right: the two new sides are as long as the pieces that were cut away. Cam mixes up two measurements: the two shapes of 12 squares had perimeters of 14 and 18 units.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“To find a perimeter, add the numbers written on the shape.”', agree: false,
        hint: 'Think of the garden bed on the first card. Did every side have a number? And what about a number on a dashed join?', why: 'A side may have no number, and a number may belong to a line inside the shape. Find every outside side, then add.' },
      { who: who[1], say: '“Cutting a square out of a corner of a rectangle does not change its perimeter.”', agree: true,
        hint: 'Compare the two new sides with the two pieces of the edge that were cut away.', why: 'The two new sides are exactly as long as the two pieces of the edge that were cut away.' },
      { who: who[2], say: '“Two shapes with the same area have the same perimeter.”', agree: false,
        hint: 'Think of the two shapes made from 12 unit squares.', why: 'Both shapes covered 12 squares, but their perimeters were 14 units and 18 units.' }
    ], ctx);
    $('.claims', ctl).classList.add('pc-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Perimeter is the distance around the outside: every outside side, whether or not it has a number. It is a different measurement from area.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'All the way round'], [4, 'Notches'], [9, 'Using it']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The perimeter of a composite shape is the distance all the way round its outside.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + compSvg(Object.assign({}, o, { k: o.k2, pad: [4, 4, 4, 4], labs: [], ra: false, say: '', mid: null, marks: null, dash: (o.dash || []).map(d => more(d, { lab: null })) }), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(more(S1, { k2: 5, hi: S3_OUT })) + '<span>Perimeter is the distance around the outside.</span></li>' +
    '<li>' + art(more(S2, { k2: 5, hi: { 3: 'sel', 4: 'sel' } })) + '<span>Find the missing sides before adding.</span></li>' +
    '<li>' + art(more(S10, { k2: 4.5 })) + '<span>Lines inside the shape do not count.</span></li>' +
    '<li>' + art(more(B14, { k2: 11, cells: true })) + '<span>Area and perimeter are different measurements.</span></li></ul>'));
}
