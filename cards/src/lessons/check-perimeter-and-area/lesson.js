/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (...a) => Object.assign({}, ...a);
// is(v, 28.26, 28.27): v is one of these numbers.
const is = (v, ...xs) => xs.some(x => Math.abs(v - x) < 1e-6);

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

// A typed number, whole or decimal. post: the unit shown after the box. text() is what was typed (digits and a point,
// or null), so that an answer asked for to one decimal place can be marked digit for digit; value() is its number.
// A typed $, comma or space is ignored.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pa-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="9">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  const text = () => { const v = inp.value.replace(/[\s,$]/g, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? (v[0] === '.' ? '0' + v : v) : null; };
  return {
    text,
    value: () => { const t = text(); return t === null ? NaN : parseFloat(t); },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits and a decimal point only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="pa-wy"><div class="pa-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="pa-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- circles, drawn to scale (circlePic, from pi-and-circumference) ---------- */
// Points are [across, up] in units, measured from wherever the card likes (usually the centre of the circle).
// pol(r, deg) is the point r from the centre in the direction deg (0 is to the right, 90 is up).
const pol = (r, deg) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)];
// A radius towards deg and a diameter along deg, on a circle of radius r centred at c (default [0, 0]), as { p, q }.
const radiusLine = (r, deg, c) => { c = c || [0, 0]; const e = pol(r, deg); return { p: c, q: [c[0] + e[0], c[1] + e[1]] }; };
const diameterLine = (r, deg, c) => { c = c || [0, 0]; const e = pol(r, deg); return { p: [c[0] - e[0], c[1] - e[1]], q: [c[0] + e[0], c[1] + e[1]] }; };

// A picture of one or more circles with lines on them. o: { k: pixels to a unit,
//   circles: [{ c: centre, r, fill: 'known' (yellow, the default), 'plain' or 'second' (purple) }],
//   view: [left, bottom, right, top] in units (default: just the circles),
//   spokes: [{ p, q }] thin lines (the spokes of a wheel),
//   lines: [{ p, q, lab: a label beside the line, t: how far along the label sits (0 to 1), side: 1 or -1 for
//            which side, dash: true, find: true (blue: the length to find) }],
//   dots: [{ at, lab, dx, dy }] small marks such as a centre, with a label moved dx, dy pixels from the dot,
//   rings: [{ c, r, lab }] an arrow that runs around the outside of a circle (its circumference), with a label in its gap,
//   measure: [{ p, q, lab }] a level measuring line with a tick at each end and a label under it,
//   labs: [{ t, at, a: 'start', 'middle' or 'end', dx, dy }] other labels,
//   a label that starts with ? is blue (the thing to find),
//   pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page, say: the description }
function circBox(o) {
  const cs = o.circles || [];
  const v = o.view || [Math.min(...cs.map(c => c.c[0] - c.r)), Math.min(...cs.map(c => c.c[1] - c.r)), Math.max(...cs.map(c => c.c[0] + c.r)), Math.max(...cs.map(c => c.c[1] + c.r))];
  const pad = o.pad || [12, 12, 12, 12];
  return { v, pad, W: pad[3] + (v[2] - v[0]) * o.k + pad[1], H: pad[0] + (v[3] - v[1]) * o.k + pad[2] };
}
function circleSvg(o) {
  const { v, pad, W, H } = circBox(o), k = o.k;
  const P = p => [pad[3] + (p[0] - v[0]) * k, pad[0] + (v[3] - p[1]) * k];
  const n1 = x => x.toFixed(1);
  const txt = (x, y, anchor, t) => '<text class="pa-l' + (String(t)[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const seg = (cls, a, b) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
  let s = '';
  (o.circles || []).forEach(c => { const a = P(c.c); s += '<circle class="pa-c ' + (c.fill || 'known') + '" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="' + n1(c.r * k) + '"/>'; });
  (o.spokes || []).forEach(l => { s += seg('pa-spoke', P(l.p), P(l.q)); });
  (o.rings || []).forEach(g => {
    // an arrow all the way around, just outside the circle, starting and ending either side of the top
    const c = P(g.c), R = g.r * k + 9, at = deg => [c[0] + R * Math.cos(deg * Math.PI / 180), c[1] - R * Math.sin(deg * Math.PI / 180)];
    const a = at(70), b = at(110), th = 110 * Math.PI / 180, d = [Math.sin(th), Math.cos(th)], w = [-d[1], d[0]];
    s += '<path class="pa-ring" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'A' + n1(R) + ' ' + n1(R) + ' 0 1 1 ' + n1(b[0]) + ' ' + n1(b[1]) + '"/>' +
      '<path class="pa-head" d="M' + n1(b[0] + d[0] * 3) + ' ' + n1(b[1] + d[1] * 3) + 'L' + n1(b[0] - d[0] * 8 + w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 + w[1] * 5) + 'L' + n1(b[0] - d[0] * 8 - w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 - w[1] * 5) + 'z"/>';
    if (g.lab) s += txt(c[0], c[1] - R - (String(g.lab).length > 2 ? 9 : -5), 'middle', g.lab);
  });
  (o.lines || []).forEach(l => {
    const a = P(l.p), b = P(l.q), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    s += seg('pa-ln' + (l.dash ? ' dash' : '') + (l.find ? ' q' : ''), a, b);
    if (l.lab) {
      const t = l.t == null ? 0.5 : l.t, sd = l.side || 1, nx = -d[1] * sd, ny = d[0] * sd;
      s += txt(a[0] + (b[0] - a[0]) * t + nx * 11, a[1] + (b[1] - a[1]) * t + ny * 11 + (ny > 0.5 ? 12 : ny < -0.5 ? -2 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', l.lab);
    }
  });
  (o.measure || []).forEach(m => {
    const a = P(m.p), b = P(m.q);
    s += '<path class="pa-un" d="M' + n1(a[0]) + ' ' + n1(a[1] - 5) + 'v10M' + n1(a[0]) + ' ' + n1(a[1]) + 'H' + n1(b[0]) + 'M' + n1(b[0]) + ' ' + n1(b[1] - 5) + 'v10"/>' + txt((a[0] + b[0]) / 2, a[1] + 19, 'middle', m.lab);
  });
  (o.dots || []).forEach(d => { const a = P(d.at); s += '<circle class="pa-dot" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="3.5"/>' + (d.lab ? txt(a[0] + (d.dx == null ? -9 : d.dx), a[1] + (d.dy == null ? 16 : d.dy), 'middle', d.lab) : ''); });
  (o.labs || []).forEach(l => { const a = P(l.at); s += txt(a[0] + (l.dx || 0), a[1] + (l.dy || 0) + 5.5, l.a || 'middle', l.t); });
  return '<svg class="pa-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A circle') + '">' + s + '</svg>';
}
const circWidth = o => 'width:min(100%,' + (circBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';

// A still circle picture, to scale, as HTML (for cards, bridges and Why? panels).
const circlePic = o => '<div class="pa-pic" style="' + circWidth(o) + '">' + circleSvg(o) + '</div>';

// A still picture on a card that can be redrawn: update(more) changes its options. picFn(o) returns the picture as HTML.
function makePic(host, picFn, o) {
  let box = h(picFn(o));
  host.append(box);
  return { update(more2) { o = more(o, more2); const nb = h(picFn(o)); box.replaceWith(nb); box = nb; } };
}


/* ---------- parts of circles (arcPic, from circumference, with a rectangle that has a semicircle on its end) ---------- */
// arcSvg(o): a semicircle, a quarter circle, or a "bullet" (a rectangle with a semicircle on its right-hand end),
// drawn to scale. All lengths are in units; k is the number of pixels to a unit.
// o: { kind: 'semi' (d: its diameter; the straight edge is at the bottom), 'quarter' (r: its radius; the two straight
//            edges run right and up from the corner) or 'bullet' (len: the length of the rectangle, d: its width,
//            which is the diameter of the semicircle),
//      k, pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page,
//      labs: a label for each edge by its name, written outside the shape beside the edge. The edges are
//            semi: curve, straight; quarter: curve, across, up; bullet: top, bottom, left, curve.
//      radius: a label for a dashed radius drawn inside a semicircle (from the middle of the straight edge),
//      join: true draws the dashed line where a bullet's rectangle meets its semicircle,
//      mids: [[text, x, y]] labels inside the shape, at x, y in units from its bottom left corner (an area);
//            a label that starts with ? is blue (the thing to find),
//      say: the description }
// arcPic(o) is a still picture, as HTML.
const ARC_PAD = [20, 44, 28, 44];
function arcGeom(o) {
  if (o.kind === 'semi') {
    const r = o.d / 2;
    return { box: [0, 0, o.d, r], marks: o.radius ? [[r, 0, 1, -1]] : [], edges: [
      { key: 'curve', d: [['M', o.d, 0], ['A', r, 0, 0]], at: [r, r], out: [0, 1] },
      { key: 'straight', d: [['M', 0, 0], ['L', o.d, 0]], at: [r, 0], out: [0, -1] }],
      fill: [['M', o.d, 0], ['A', r, 0, 0]],
      dash: o.radius ? [{ a: [r, 0], b: [r, r], lab: o.radius }] : [] };
  }
  if (o.kind === 'quarter') {
    const r = o.r, m = r * Math.SQRT1_2;
    return { box: [0, 0, r, r], marks: [[0, 0, 1, -1]], edges: [
      { key: 'curve', d: [['M', r, 0], ['A', r, 0, r]], at: [m, m], out: [Math.SQRT1_2, Math.SQRT1_2] },
      { key: 'across', d: [['M', 0, 0], ['L', r, 0]], at: [r / 2, 0], out: [0, -1] },
      { key: 'up', d: [['M', 0, 0], ['L', 0, r]], at: [0, r / 2], out: [-1, 0] }],
      fill: [['M', 0, 0], ['L', r, 0], ['A', r, 0, r]], dash: [] };
  }
  const r = o.d / 2, L = o.len;
  return { box: [0, 0, L + r, o.d], marks: [[0, 0, 1, -1], [0, o.d, 1, 1]], edges: [
    { key: 'top', d: [['M', 0, o.d], ['L', L, o.d]], at: [L / 2, o.d], out: [0, 1] },
    { key: 'bottom', d: [['M', 0, 0], ['L', L, 0]], at: [L / 2, 0], out: [0, -1] },
    { key: 'left', d: [['M', 0, 0], ['L', 0, o.d]], at: [0, r], out: [-1, 0] },
    { key: 'curve', d: [['M', L, 0], ['A', r, L, o.d]], at: [L + r, r], out: [1, 0] }],
    fill: [['M', 0, 0], ['L', L, 0], ['A', r, L, o.d], ['L', 0, o.d]],
    dash: o.join ? [{ a: [L, 0], b: [L, o.d] }] : [] };
}
function arcBox(o) { const g = arcGeom(o), pad = o.pad || ARC_PAD; return { g, pad, W: pad[3] + (g.box[2] - g.box[0]) * o.k + pad[1], H: pad[0] + (g.box[3] - g.box[1]) * o.k + pad[2] }; }
function arcSvg(o) {
  const { g, pad, W, H } = arcBox(o), k = o.k, labs = o.labs || {}, n1 = x => (+x).toFixed(1);
  const P = p => [pad[3] + p[0] * k, pad[0] + (g.box[3] - p[1]) * k];
  // steps: M x y, L x y, or A r x y (an arc of radius r, anticlockwise as drawn, to the point x, y)
  const path = d => d.map(st => { const p = P([st[st.length - 2], st[st.length - 1]]); return st[0] === 'A' ? 'A' + n1(st[1] * k) + ' ' + n1(st[1] * k) + ' 0 0 0 ' + n1(p[0]) + ' ' + n1(p[1]) : st[0] + n1(p[0]) + ' ' + n1(p[1]); }).join('');
  const txt = (x, y, anchor, t) => '<text class="pa-l' + (String(t)[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const beside = (p, out, t) => txt(p[0] + out[0] * 10, p[1] - out[1] * 10 + (out[1] < -0.5 ? 13 : out[1] > 0.5 ? -2 : 5.5), out[0] > 0.4 ? 'start' : out[0] < -0.4 ? 'end' : 'middle', t);
  let s = '<path class="pa-arcfill" d="' + path(g.fill) + 'Z"/>';
  g.dash.forEach(d => { s += '<path class="pa-ln dash" d="' + path([['M', d.a[0], d.a[1]], ['L', d.b[0], d.b[1]]]) + '"/>'; });
  // a right-angle mark at x, y: its arms run ux across and uy down the page (1 or -1)
  g.marks.forEach(m => { const c = P([m[0], m[1]]); s += '<path class="pa-ra" d="M' + n1(c[0] + 10 * m[2]) + ' ' + n1(c[1]) + 'v' + (10 * m[3]) + 'h' + (-10 * m[2]) + '"/>'; });
  g.edges.forEach(e => { s += '<path class="pa-edge" d="' + path(e.d) + '"/>'; });
  g.edges.forEach(e => { if (labs[e.key] != null) s += beside(P(e.at), e.out, labs[e.key]); });
  g.dash.forEach(d => { if (d.lab) { const m = P([(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2]); s += beside(m, [1, 0], d.lab); } });
  (o.mids || []).forEach(m => { const p = P([m[1], m[2]]); s += txt(p[0], p[1] + 5.5, 'middle', m[0]); });
  return '<svg class="pa-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'Part of a circle') + '">' + s + '</svg>';
}
const arcPic = o => '<div class="pa-pic" style="width:min(100%,' + (arcBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)">' + arcSvg(o) + '</div>';

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1): draws or changes the picture and returns it, label, post, ans, dp: the number of decimal
//      places the prompt asks for (the typed digits must then match), alt: a second value that is also right (the
//      answer worked out with the π key where it differs from the 3.14 answer at that rounding),
//      near: values before rounding, so that a right answer with too many places is told to round,
//      round: for a whole-number answer, how far from it an unrounded right answer can be,
//      fb(v): feedback for one wrong value, hint: feedback for any other, win,
//      done(pic, p1): changes the picture once the answer is right, recap }
const places = dp => dp == null || dp === 0 ? 'the nearest whole number' : dp === 1 ? 'one decimal place' : dp + ' decimal places';
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ans = makeAnswer(ctl, q.label, ctx, q.post);
  const want = (q.dp == null ? [String(q.ans)] : [q.ans.toFixed(q.dp)]).concat(q.alt == null ? [] : [q.alt.toFixed(q.dp)]);
  return Object.assign({
    pic,
    check() {
      const v = ans.value(), t = ans.text();
      if (q.dp == null ? v === q.ans : want.includes(t)) return true;
      ans.mark('bad');
      if (isNaN(v)) return NUM;
      if (v === q.ans || (q.alt != null && v === q.alt)) return 'That is the right size. Write it to ' + places(q.dp) + ', no more and no fewer.';
      if ((q.near || []).some(x => Math.abs(v - x) < 0.0051) || (q.round && Math.abs(v - q.ans) < q.round)) return 'That is the right size. Round it to ' + places(q.dp) + '.';
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { ans.set(want[0]); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A single-choice card (or part). q: { draw(stage, p1): returns the picture, items, ans, fb, win, recap, done(pic),
//   wide: true stacks the choices (long sentences) in place of three across }
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ch = makeChoices(ctl, q.items, ctx);
  if (!q.wide) ch.wrap.classList.add('pa-three');
  return Object.assign({
    pic,
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic); },
    solve() { ch.set([q.ans]); }
  }, q.recap ? { recap: () => q.recap } : {});
};
const one = r => [{ c: [0, 0], r }];
const C0 = { at: [0, 0] };
const USE = 'Use π ≈ 3.14 and give your answer to one decimal place.';
const asQ = q => String(q)[0] === '?' ? 'a question mark' : q;


const EPS = 1e-9;
const same = (a, b) => Math.abs(a[0] - b[0]) < EPS && Math.abs(a[1] - b[1]) < EPS;
const onSeg = (p, a, b) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) < 1e-7 &&
  Math.min(a[0], b[0]) - EPS <= p[0] && p[0] <= Math.max(a[0], b[0]) + EPS && Math.min(a[1], b[1]) - EPS <= p[1] && p[1] <= Math.max(a[1], b[1]) + EPS;
const onEdge = (pts, p) => pts.some((a, i) => onSeg(p, a, pts[(i + 1) % pts.length]));
const inPoly = (pts, p) => { let c = false; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) c = !c; }); return c; };

/* ---------- composite shapes, drawn to scale ---------- */
// compSvg(o, live): a composite shape drawn from its corner points (copied from perimeter-of-composite-shapes, with
// pieces, cuts, the surrounding rectangle and tappable points added). All lengths are in units; k is the number of
// pixels to a unit. Side i runs from corner i to corner i + 1 (the last side runs back to corner 0).
// o: { pts: [[x, y], ...] the corners in order round the shape (either way), y upwards,
//      k, pad: [top, right, bottom, left] room for the labels in pixels, s: scale on the page,
//      labs: one entry for each side: a label ('6 m'), '?' or '? m' (blue: the side to find) or null (no label).
//            A label is written outside the shape beside its side,
//      at: { 3: 0.7 } moves the label of side 3 along its side (0 = its first corner, 1 = its second; default 0.5),
//      ra: which corners get a right-angle mark: true (the default: every right-angled corner), false, or a list of
//          corner numbers. At a corner that turns outwards (a notch) the mark is drawn in the notch,
//      dash: [{ a: [x, y], b: [x, y], lab, side: 1 or -1 (which side of the line its label goes), t: place along it }]
//            dashed lines: a join between two parts, a height, or the corner a shape was cut from,
//      marks: [[x, y, ux, uy, vx, vy]] extra right-angle marks at (x, y) between the directions u and v (in units),
//      fill: 'known' (yellow, the default), 'other' (purple: a second shape) or 'plain',
//      cells: true draws the unit squares inside the shape,
//      mid: [text, x, y] a label inside the shape; mids: a list of them,
//      around: true draws the surrounding rectangle dashed, with the part that is missing from it in grey,
//      pieces: [{ pts, fill: 'known' or 'other' }] the pieces a cut makes, shaded over the shape,
//      cuts: [[a, b, cls]] cut lines from a to b: dashed, or solid blue with cls 'sel' (the student's own line),
//      segs: [{ a, b, lab, out: [x, y], t }] a label beside the line from a to b, on the side that out points to,
//      dots: [{ p: [x, y], on }] points on the outline that can be tapped (makeCutShape), say: the description }
const PA_PAD = [26, 52, 28, 52];
let PA_ID = 0;
function compBox(o) {
  const all = o.pts.concat((o.dash || []).flatMap(d => [d.a, d.b])), xs = all.map(p => p[0]), ys = all.map(p => p[1]), pad = o.pad || PA_PAD;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x0, x1, y0, y1, pad, W: pad[3] + (x1 - x0) * o.k + pad[1], H: pad[0] + (y1 - y0) * o.k + pad[2] };
}
function compSvg(o, live) {
  const { x0, x1, y0, y1, pad, W, H } = compBox(o), k = o.k, n = o.pts.length, labs = o.labs || [], at = o.at || {}, dash = o.dash || [];
  const P = p => [pad[3] + (p[0] - x0) * k, pad[0] + (y1 - p[1]) * k];
  const n1 = v => (+v).toFixed(1), q = o.pts.map(P), nxt = i => (i + 1) % n;
  const line = (cls, a, b) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
  const txt = (cls, x, y, anchor, t) => '<text class="pa-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  // twice the signed area on the page: its sign says which way round the corners go
  const turn = q.reduce((t, a, i) => t + a[0] * q[nxt(i)][1] - q[nxt(i)][0] * a[1], 0) > 0 ? 1 : -1;
  // a label beside the line ab, t of the way along it, on the side of the unit normal (nx, ny)
  const beside = (a, b, t, nx, ny, label, cls) => {
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    return txt(cls, x + nx * 9, y + ny * 9 + (ny > 0.5 ? 14 : ny < -0.5 ? -2 : 6), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label);
  };
  const normal = (a, b, sign) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); return [sign * (b[1] - a[1]) / len, -sign * (b[0] - a[0]) / len]; };
  const ra = (v, u, w) => '<path class="pa-ra" d="M' + n1(v[0] + u[0] * 9) + ' ' + n1(v[1] + u[1] * 9) + 'L' + n1(v[0] + (u[0] + w[0]) * 9) + ' ' + n1(v[1] + (u[1] + w[1]) * 9) + 'L' + n1(v[0] + w[0] * 9) + ' ' + n1(v[1] + w[1] * 9) + '"/>';
  const unit = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; };
  const pg = pts => pts.map(p => { const z = P(p); return n1(z[0]) + ',' + n1(z[1]); }).join(' ');
  const id = 'pa-clip' + (++PA_ID), poly = pg(o.pts), pieces = o.pieces || [];
  let s = '';
  let rim = '';
  const box4 = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  if (o.around) {
    s += '<rect class="pa-miss" x="' + n1(pad[3]) + '" y="' + n1(pad[0]) + '" width="' + n1((x1 - x0) * k) + '" height="' + n1((y1 - y0) * k) + '"/>';
    // the sides of the surrounding rectangle, dashed wherever the shape's own outline does not run along them
    box4.forEach((a, i) => {
      const b = box4[(i + 1) % 4], ts = [0, 1].concat(o.pts.filter(p => onSeg(p, a, b)).map(p => Math.hypot(p[0] - a[0], p[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]))).sort((u, v) => u - v);
      const at2 = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      ts.forEach((t, j) => { if (j && t - ts[j - 1] > 1e-6 && !onEdge(o.pts, at2((t + ts[j - 1]) / 2))) rim += line('pa-dash', P(at2(ts[j - 1])), P(at2(t))); });
    });
  }
  s += '<polygon class="pa-shape ' + (o.fill || 'known') + '" points="' + poly + '"/>';
  pieces.forEach(pc => { s += '<polygon class="pa-piece ' + pc.fill + '" points="' + pg(pc.pts) + '"/>'; });
  if (o.cells) {
    s += '<clipPath id="' + id + '"><polygon points="' + poly + '"/></clipPath><g clip-path="url(#' + id + ')">';
    for (let x = Math.ceil(x0); x <= x1; x++) s += line('pa-gl', P([x, y0]), P([x, y1]));
    for (let y = Math.ceil(y0); y <= y1; y++) s += line('pa-gl', P([x0, y]), P([x1, y]));
    s += '</g>';
  }
  if (pieces.length) pieces.forEach(pc => { s += '<polygon class="pa-pline ' + pc.fill + '" points="' + pg(pc.pts) + '"/>'; });
  else if (o.cells) s += '<polygon class="pa-shape plain" points="' + poly + '"/>';
  s += rim;
  dash.forEach(d => { if (!(rim && onEdge(box4, [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2]))) s += line('pa-dash', P(d.a), P(d.b)); });
  (o.cuts || []).forEach(c => { s += line('pa-cut' + (c[2] ? ' ' + c[2] : ''), P(c[0]), P(c[1])); });
  if (o.ra !== false) q.forEach((v, i) => {
    if (Array.isArray(o.ra) && !o.ra.includes(i)) return;
    const u = unit(v, q[(i + n - 1) % n]), w = unit(v, q[nxt(i)]);
    if (Math.abs(u[0] * w[0] + u[1] * w[1]) < 0.001) s += ra(v, u, w);
  });
  (o.marks || []).forEach(m => { s += ra(P([m[0], m[1]]), [m[2], -m[3]], [m[4], -m[5]]); });
  q.forEach((a, i) => {
    if (labs[i] == null) return;
    const b = q[nxt(i)], nm = normal(a, b, turn);
    s += beside(a, b, at[i] == null ? 0.5 : at[i], nm[0], nm[1], labs[i], '');
  });
  dash.forEach(d => {
    if (d.lab == null) return;
    const a = P(d.a), b = P(d.b), nm = normal(a, b, d.side || 1);
    s += beside(a, b, d.t == null ? 0.5 : d.t, nm[0], nm[1], d.lab, '');
  });
  (o.segs || []).forEach(g => { s += beside(P(g.a), P(g.b), g.t == null ? 0.5 : g.t, g.out[0], -g.out[1], g.lab, ''); });
  (o.mids || (o.mid ? [o.mid] : [])).forEach(m => { const p = P([m[1], m[2]]); s += txt('in', p[0], p[1] + 6, 'middle', m[0]); });
  if (o.dots) {
    const r = Math.min(k / 2, 17);
    o.dots.forEach((d, i) => {
      const p = P(d.p);
      s += '<circle class="pa-dot' + (d.on ? ' on' : '') + '" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + (d.on ? 6.5 : 3.5) + '"/>';
      if (live) s += '<circle class="pa-dhit" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(r) + '" data-i="' + i + '" tabindex="0" role="button" aria-pressed="' + !!d.on + '" aria-label="Point on the outline, ' + (d.p[0] - x0) + ' across and ' + (d.p[1] - y0) + ' up"/>';
    });
  }
  return '<svg class="pa-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.dots ? 'group' : 'img') + '" aria-label="' + (o.say || 'A composite shape') + '">' + s + '</svg>';
}
const compWidth = o => 'width:min(100%,' + (compBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
// compPic(o): a still, labelled composite shape, as HTML (for bridges, Why? panels and rows of pictures).
const compPic = o => '<div class="pa-pic" style="' + compWidth(o) + '">' + compSvg(o, false) + '</div>';

/* ---------- an irregular shape over a square grid ---------- */
// The outline is a smooth closed curve through o.pts (a Catmull-Rom spline, drawn as cubic Bezier curves).
// pondCtl: the two control points of the curve from point i to point i + 1.
function pondCtl(pts, i) {
  const m = pts.length, p0 = pts[(i + m - 1) % m], p1 = pts[i], p2 = pts[(i + 1) % m], p3 = pts[(i + 2) % m];
  return [p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2];
}
// the curve as a polygon with n points on each span (for counting squares and for the area)
function pondPoly(pts, n) {
  const out = [];
  pts.forEach((_, i) => {
    const c = pondCtl(pts, i);
    for (let j = 0; j < n; j++) {
      const t = j / n, u = 1 - t;
      out.push([u * u * u * c[0][0] + 3 * u * u * t * c[1][0] + 3 * u * t * t * c[2][0] + t * t * t * c[3][0], u * u * u * c[0][1] + 3 * u * u * t * c[1][1] + 3 * u * t * t * c[2][1] + t * t * t * c[3][1]]);
    }
  });
  return out;
}
// coverCells(o, fine): every grid square as { c, r, v }: column and row from the bottom left, and v: 0 if none of
// it is inside the outline, 1 if all of it is (a whole square), 2 if part of it is. A square is tested at a grid of
// points inside it (20 by 20 on the 1-unit grid, 10 by 10 on the half-unit grid).
function coverCells(o, fine) {
  const poly = pondPoly(o.pts, 24), size = fine ? 0.5 : 1, S = fine ? 10 : 20, out = [];
  for (let c = 0; c < o.cols / size; c++) for (let r = 0; r < o.rows / size; r++) {
    let cnt = 0;
    for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) if (inPoly(poly, [(c + (i + 0.5) / S) * size, (r + (j + 0.5) / S) * size])) cnt++;
    out.push({ c, r, v: cnt === S * S ? 1 : cnt ? 2 : 0 });
  }
  return out;
}
const coverCount = cells => ({ whole: cells.filter(x => x.v === 1).length, part: cells.filter(x => x.v === 2).length });
// coverSvg(o, st): the picture. st: { fine: the half-unit grid, marks: { 'c,r': 1 (whole) or 2 (part) }, live: squares
// can be tapped, bare: no scale label (for the finish screen) }
const COVER_PAD = [6, 6, 26, 6];
function coverSvg(o, st) {
  const k = o.k, pad = st.bare ? [2, 2, 2, 2] : COVER_PAD, W = pad[3] + o.cols * k + pad[1], H = pad[0] + o.rows * k + pad[2], size = st.fine ? 0.5 : 1;
  const n1 = v => (+v).toFixed(1), P = p => [pad[3] + p[0] * k, pad[0] + (o.rows - p[1]) * k], id = 'pa-hatch' + (++PA_ID);
  let d = '';
  o.pts.forEach((_, i) => { const c = pondCtl(o.pts, i).map(P); d += (i ? '' : 'M' + n1(c[0][0]) + ' ' + n1(c[0][1])) + 'C' + c.slice(1).map(p => n1(p[0]) + ' ' + n1(p[1])).join(' '); });
  d += 'Z';
  let s = '<defs><pattern id="' + id + '" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="pa-hbg" width="7" height="7"/><line class="pa-hln" x1="0" y1="0" x2="0" y2="7"/></pattern></defs>';
  s += '<path class="pa-pond" d="' + d + '"/>';
  const cell = (c, r) => 'x="' + n1(pad[3] + c * size * k) + '" y="' + n1(pad[0] + (o.rows - (r + 1) * size) * k) + '" width="' + n1(size * k) + '" height="' + n1(size * k) + '"';
  Object.keys(st.marks || {}).forEach(key => {
    const cr = key.split(',');
    s += st.marks[key] === 1 ? '<rect class="pa-cw" ' + cell(+cr[0], +cr[1]) + '/>' : '<rect class="pa-cp" fill="url(#' + id + ')" ' + cell(+cr[0], +cr[1]) + '/>';
  });
  for (let x = 0; x <= o.cols / size; x++) s += '<line class="pa-cg" x1="' + n1(pad[3] + x * size * k) + '" y1="' + n1(pad[0]) + '" x2="' + n1(pad[3] + x * size * k) + '" y2="' + n1(pad[0] + o.rows * k) + '"/>';
  for (let y = 0; y <= o.rows / size; y++) s += '<line class="pa-cg" x1="' + n1(pad[3]) + '" y1="' + n1(pad[0] + y * size * k) + '" x2="' + n1(pad[3] + o.cols * k) + '" y2="' + n1(pad[0] + y * size * k) + '"/>';
  s += '<path class="pa-pondline" d="' + d + '"/>';
  if (!st.bare) {
    const y = pad[0] + o.rows * k + 6, x2 = pad[3] + size * k;
    s += '<path class="pa-scale" d="M' + n1(pad[3]) + ' ' + n1(y - 3) + 'v6M' + n1(pad[3]) + ' ' + n1(y) + 'H' + n1(x2) + 'M' + n1(x2) + ' ' + n1(y - 3) + 'v6"/>';
    s += '<text class="pa-l" x="' + n1(x2 + 7) + '" y="' + n1(y + 6) + '" text-anchor="start">' + (st.fine ? '0.5' : '1') + ' ' + o.unit + '</text>';
  }
  if (st.live) for (let c = 0; c < o.cols; c++) for (let r = 0; r < o.rows; r++) {
    const m = (st.marks || {})[c + ',' + r];
    s += '<rect class="pa-chit" ' + cell(c, r) + ' data-k="' + c + ',' + r + '" tabindex="0" role="button" aria-label="Square in column ' + (c + 1) + ', row ' + (o.rows - r) + ': ' + (m === 1 ? 'marked whole' : m === 2 ? 'marked part' : 'not marked') + '"/>';
  }
  return '<svg class="pa-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (st.live ? 'group' : 'img') + '" aria-label="' + (o.say || 'An irregular shape on a square grid') + '">' + s + '</svg>';
}

/* ---------- the pictures, each drawn to scale from its numbers (the numbers are in the brief's Numbers section) ---------- */
const PERI = 'perimeter-of-composite-shapes', AREA = 'area-of-composite-shapes', CIRC = 'circumference', AOC = 'area-of-a-circle';
const M2 = 'm²';
const RIGHT = 'Every corner is a right angle. ';
const USE1 = 'Use π ≈ 3.14 and give your answer to one decimal place.';
// 1: an L shape, 10 m by 7 m, with four of its six sides labelled
const L1 = all => ({ pts: [[0, 0], [10, 0], [10, 4], [6, 4], [6, 7], [0, 7]], k: 22, s: 1.1, labs: all ? ['10 m', '4 m', '4 m', '3 m', '6 m', '7 m'] : ['10 m', '4 m', null, null, '6 m', '7 m'], at: { 2: 0.3, 3: 0.75 },
  say: 'An L shape. ' + RIGHT + 'Going round from the bottom: the bottom side is 10 metres, the right side 4 metres, then a side running back to the left ' + (all ? 'of 4 metres' : 'with no label') + ', a side running up ' + (all ? 'of 3 metres' : 'with no label') + ', the top side 6 metres and the left side 7 metres.' });
// 3: an L shape, 12 m by 9 m, with all six sides labelled
const L3 = cut => ({ pts: [[0, 0], [12, 0], [12, 5], [5, 5], [5, 9], [0, 9]], k: 18, s: 1.1, labs: ['12 m', '5 m', '7 m', '4 m', '5 m', '9 m'], at: { 2: 0.35, 3: 0.7 },
  dash: cut ? [{ a: [0, 5], b: [5, 5] }] : [], mids: cut ? [['60 ' + M2, 6, 2.5], ['20 ' + M2, 2.5, 7]] : [],
  say: 'An L shape. ' + RIGHT + 'Going round from the bottom: 12 metres, 5 metres, 7 metres, 4 metres, 5 metres and 9 metres.' + (cut ? ' A dashed line cuts it into a 12 metre by 5 metre rectangle marked 60 square metres and a 5 metre by 4 metre rectangle marked 20 square metres.' : '') });
// 5: a 9 m by 6 m rectangle with a 4 m by 2 m rectangle cut from one corner
const N5 = all => ({ pts: [[0, 0], [9, 0], [9, 4], [5, 4], [5, 6], [0, 6]], k: 24, s: 1.1, around: true, labs: all ? ['9 m', '4 m', null, null, '5 m', '6 m'] : ['9 m', null, null, null, null, '6 m'],
  segs: [{ a: [5, 6], b: [9, 6], lab: '4 m', out: [0, 1] }, { a: [9, 6], b: [9, 4], lab: '2 m', out: [1, 0] }],
  say: 'A rectangle 9 metres long and 6 metres high. A piece 4 metres long and 2 metres high has been cut from its top right corner, leaving a yellow L shape. The cut-off corner is shown with dashed lines.' });
// 7: a rectangle 16 m by 5 m with a triangle 6 m high on top
const H7 = done => ({ pts: [[0, 0], [16, 0], [16, 5], [8, 11], [0, 5]], k: 12, s: 1.15, labs: ['16 m', '5 m', '10 m', '10 m', '5 m'],
  dash: [{ a: [0, 5], b: [16, 5] }, { a: [8, 5], b: [8, 11], lab: '6 m', side: -1, t: 0.4 }], marks: [[8, 5, 1, 0, 0, 1]],
  mids: done ? [['80 ' + M2, 8, 2.5], ['48 ' + M2, 4.9, 6.2]] : [],
  say: 'A rectangle with a triangle on top. The rectangle is 16 metres long and 5 metres high. The two sloping sides of the triangle are 10 metres each. A dashed line from the top point straight down to the top of the rectangle is labelled 6 metres.' +
    (done ? ' The rectangle is marked 80 square metres and the triangle 48 square metres.' : '') });
// 9: a made-up pond on a grid of 1 m squares
const POND = { pts: [[0.4, 2.1], [1.1, 0.6], [2.7, 0.3], [4.4, 0.8], [4.7, 2.3], [3.9, 3.6], [2.3, 3.7], [0.9, 3.3]], cols: 5, rows: 4, k: 40, unit: 'm',
  say: 'A pond with a curved edge drawn on a grid of squares, 5 squares across and 4 squares up. Every square that is all water is shaded, and every square that is part water is striped.' };
const G9 = coverCount(coverCells(POND, false)), E9 = G9.whole + G9.part / 2;
const pondMarks = () => { const m = {}; coverCells(POND, false).forEach(x => { if (x.v) m[x.c + ',' + x.r] = x.v; }); return m; };
const pondPic = w => '<div class="pa-pic" style="width:min(100%,' + w + 'rem)">' + coverSvg(POND, { marks: pondMarks() }) + '</div>';
// 2: a circle with a radius of 13 cm
const C2 = q => ({ k: 4.6, s: 1.3, circles: one(13), dots: [C0], lines: [more(radiusLine(13, 30), { lab: '13 cm', side: -1 })], labs: [{ t: q, at: [0, -6.8] }],
  say: 'A circle. A line from its centre to its edge is labelled 13 centimetres. Its area is marked ' + asQ(q) });
// 4: a tree trunk 157 cm around
const C4 = q => ({ k: 2.4, s: 1.3, pad: [36, 24, 12, 24], circles: one(25), dots: [C0], rings: [{ c: [0, 0], r: 25, lab: '157 cm' }], lines: [more(diameterLine(25, 0), { lab: q, dash: true, find: q === '?', side: -1 })],
  say: 'The round end of a tree trunk. An arrow all the way around its edge is labelled 157 centimetres. A dashed line across it through the centre is labelled ' + asQ(q) });
// 6: a circle with a diameter of 24 cm
const C6 = (q, rad) => ({ k: 5.6, s: 1.2, circles: one(12), dots: [C0],
  lines: [more(diameterLine(12, 0), { lab: '24 cm', side: -1, t: 0.27 })].concat(rad ? [more(radiusLine(12, 90), { lab: '12 cm', t: 0.3 })] : []), labs: [{ t: q, at: [0, -6.3] }],
  say: 'A circle. A line right across it through the centre is labelled 24 centimetres. ' + (rad ? 'A line from the centre to the edge is labelled 12 centimetres. ' : '') + 'Its area is marked ' + asQ(q) });
// 8: a semicircle with a diameter of 20 m
const A8 = curve => ({ kind: 'semi', d: 20, k: 10, s: 1.2, pad: [24, 44, 28, 44], labs: { curve, straight: '20 m' },
  say: 'A semicircle. Its straight edge is labelled 20 metres.' + (curve ? ' Its curved edge is labelled ' + curve + '.' : ' Its curved edge has no label.') });
// 10: a circle with a radius of 16 cm
const C10 = q => ({ k: 3.75, s: 1.3, pad: [36, 24, 12, 24], circles: one(16), dots: [C0], rings: [{ c: [0, 0], r: 16, lab: q }], lines: [more(radiusLine(16, 30), { lab: '16 cm', side: -1 })],
  say: 'A circle. A line from its centre to its edge is labelled 16 centimetres. An arrow all the way around its edge is labelled ' + asQ(q) });

const cards = [

/* 1: the perimeter of an L shape with two sides unlabelled (adding only the labelled sides) */ {
  from: PERI,
  prompt: 'Every corner of this L shape is a right angle. What is its perimeter?',
  why: () => whyBox(compPic(more(L1(true), { k: 17, s: 1 })), 17, [
    'Find the two missing sides first: ' + mx('10 − 6 = 4 m') + ' across and ' + mx('7 − 4 = 3 m') + ' up.',
    'Then add all six sides: ' + mx('10 + 4 + 4 + 3 + 6 + 7 = 34 m') + '. Adding only the four labelled sides gives 27 m, which leaves two sides out.'
  ]),
  build: typed({
    draw: stage => makePic(stage, compPic, L1(false)),
    label: 'Perimeter =', post: 'm', ans: 34,
    fb: v => is(v, 27) ? 'That adds the four sides that have labels. The shape has six sides. Find the two missing lengths first.'
      : is(v, 31, 30) ? 'One side is still missing from your sum. The shape has six sides.'
      : is(v, 70, 58) ? 'That is an area. The perimeter is the distance around the outside: add the lengths of the sides.'
      : is(v, 17) ? 'That is the length and the height. The perimeter goes all the way round.' : '',
    hint: 'The shape has six sides. Find the two lengths that are not labelled, then add all six.',
    win: 'The missing sides are ' + mx('10 − 6 = 4 m') + ' and ' + mx('7 − 4 = 3 m') + ', so the perimeter is ' + mx('10 + 4 + 4 + 3 + 6 + 7 = 34 m') + '.',
    done: pic => pic.update(L1(true))
  })
},

/* 2: the area of a circle from its radius */ {
  from: AOC,
  prompt: 'This circle has a radius of 13 cm. What is its area?',
  sub: USE1,
  why: () => whyBox(circlePic(more(C2('530.7 cm²'), { s: 1 })), 10, [
    'Area = π × r². Square the radius first: ' + mx('13² = 13 × 13 = 169') + '.',
    mx('3.14 × 169 = 530.66') + ', which is 530.7 cm². (The π key on a calculator gives 530.9 cm².)'
  ]),
  build: typed({
    draw: stage => makePic(stage, circlePic, C2('? cm²')),
    label: 'Area =', post: 'cm²', ans: 530.7, alt: 530.9, dp: 1, near: [530.66, 530.93],
    fb: v => is(v, 81.6, 81.64, 81.7, 81.68) ? 'That is ' + mx('2 × π × 13') + ', the circumference: the distance around the edge. For the area, the radius is multiplied by itself, not by 2.'
      : is(v, 40.8, 40.82, 40.84) ? 'That is ' + mx('π × 13') + ', with the radius used once. Area = π × r × r.'
      : is(v, 2122.6, 2122.64, 2123.7, 2123.72) ? 'That squares 26 cm, the diameter. The area formula squares the radius.'
      : is(v, 132.7, 132.67, 132.73) ? 'That halves the 13 cm first. The 13 cm is already the radius.'
      : is(v, 507) ? mx('3 × 13²') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 169) ? 'That is ' + mx('13²') + ', one radius square. The circle covers π of them.'
      : is(v, 531, 530.8, 530.6) ? 'Close. Use 3.14 for π and round once, to one decimal place.' : '',
    hint: 'Area = π × r². Square the radius, then multiply by 3.14.',
    win: mx('13² = 169') + ' and ' + mx('3.14 × 169 = 530.66') + ', so the area is 530.7 cm². (The π key on a calculator gives 530.9 cm², which is marked right as well.)',
    done: pic => pic.update(C2('530.7 cm²'))
  })
},

/* 3: the area of an L shape (the surrounding rectangle) */ {
  from: AREA,
  prompt: 'Every corner of this L shape is a right angle. What is its area?',
  why: () => whyBox(compPic(more(L3(true), { k: 13, s: 1 })), 16, [
    'Cut the L into two rectangles: ' + mx('12 × 5 = 60 ' + M2) + ' and ' + mx('5 × 4 = 20 ' + M2) + '.',
    'Add them: ' + mx('60 + 20 = 80 ' + M2) + '. ' + mx('12 × 9 = 108 ' + M2) + ' is the whole rectangle around the L, which includes the 7 m by 4 m corner that is not there.'
  ]),
  build: typed({
    draw: stage => makePic(stage, compPic, L3(false)),
    label: 'Area =', post: M2, ans: 80,
    fb: v => is(v, 108) ? 'That is the area of the whole rectangle around the L. One corner of that rectangle is missing from the shape.'
      : is(v, 42) ? 'That is the perimeter, the distance around the outside. The area is the space inside: split the L into two rectangles.'
      : is(v, 105) ? 'Your two rectangles overlap, so part of the shape has been counted twice. Draw one cut, and use only the lengths that belong to each piece.'
      : is(v, 60, 45, 20, 35) ? 'That is one of the two rectangles. Add the other one.'
      : is(v, 28) ? 'That is the corner that is missing. Take it away from the rectangle around the L, or add the two rectangles that make the L.' : '',
    hint: 'Split the L into two rectangles with one cut. Find the area of each, then add.',
    win: mx('12 × 5 = 60 ' + M2) + ' and ' + mx('5 × 4 = 20 ' + M2) + ', so the area is ' + mx('60 + 20 = 80 ' + M2) + '.',
    done: pic => pic.update(L3(true))
  })
},

/* 4: the diameter from the circumference */ {
  from: CIRC,
  prompt: 'A tape measure wrapped once around a tree trunk reads 157 cm. What is the diameter of the trunk, to the nearest centimetre?',
  sub: 'Use π ≈ 3.14.',
  why: () => whyBox(circlePic(more(C4('50 cm'), { s: 1 })), 11, [
    'The tape measures the circumference. The circumference is π × the diameter, so the diameter is the circumference ÷ π.',
    mx('157 ÷ 3.14 = 50 cm') + '. Check: ' + mx('3.14 × 50 = 157') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, circlePic, C4('?')),
    label: 'Diameter =', post: 'cm', ans: 50, round: 0.05,
    fb: v => is(v, 493, 492.98, 493.2, 493.23) ? 'That multiplies by π, which goes from a diameter to a circumference. You have the circumference, so go the other way.'
      : Math.abs(v - 25) < 0.06 ? 'That is the radius, half of the way across. The question asks for the diameter.'
      : is(v, 78.5, 79, 78) ? 'That halves the circumference. The circumference is π diameters long, a little more than 3 of them.'
      : is(v, 52, 52.3, 52.33) ? mx('157 ÷ 3') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 153.86, 153.9, 154) ? 'That takes 3.14 away. The circumference is 3.14 times the diameter, so divide.'
      : Math.abs(v - 100) < 0.11 ? 'That doubles the diameter. Dividing the circumference by π gives the diameter itself.' : '',
    hint: 'The circumference is π × the diameter. To go back from the circumference to the diameter, divide by π.',
    win: mx('157 ÷ 3.14 = 50') + ', so the trunk is 50 cm across.',
    done: pic => pic.update(C4('50 cm'))
  })
},

/* 5: a notch cut from a corner */ {
  from: PERI,
  prompt: 'A 4 m by 2 m rectangle is cut from one corner of a 9 m by 6 m rectangle. How does the perimeter of the yellow shape compare with the perimeter of the whole rectangle?',
  why: () => whyBox(compPic(more(N5(true), { k: 16, s: 1 })), 14, [
    'The two new sides, 4 m and 2 m, are exactly as long as the two pieces of the rectangle that were cut away.',
    'Going round the yellow shape: ' + mx('9 + 4 + 4 + 2 + 5 + 6 = 30 m') + '. The whole rectangle: ' + mx('2 × (9 + 6) = 30 m') + '. The area is smaller, but the distance around is the same.'
  ]),
  build: choice({
    draw: stage => makePic(stage, compPic, N5(false)),
    items: ['It is smaller', 'It is larger', 'It is the same'], ans: 2,
    fb: ['The area is smaller, because a piece has been cut away. The perimeter is the distance around. Compare the two new sides of the yellow shape with the two dashed sides they replace.',
      'The yellow shape has more sides than the rectangle, but look at their lengths. Compare the two new sides with the two dashed sides they replace.'],
    win: 'The same. The two new sides are 4 m and 2 m, the same lengths as the dashed sides they replace, so both perimeters are 30 m.',
    done: pic => pic.update(N5(true))
  })
},

/* 6: the area of a circle from its diameter (π × diameter squared) */ {
  from: AOC,
  prompt: 'This circle has a diameter of 24 cm. What is its area?',
  sub: USE1,
  why: () => whyBox(circlePic(more(C6('452.2 cm²', true), { s: 1 })), 10, [
    'The area formula uses the radius, and the radius is half of the diameter: ' + mx('24 ÷ 2 = 12 cm') + '.',
    mx('3.14 × 12² = 3.14 × 144 = 452.16') + ', which is 452.2 cm². Squaring 24 gives 4 times as much. (The π key gives 452.4 cm².)'
  ]),
  build: typed({
    draw: stage => makePic(stage, circlePic, C6('? cm²')),
    label: 'Area =', post: 'cm²', ans: 452.2, alt: 452.4, dp: 1, near: [452.16, 452.39],
    fb: v => is(v, 1808.6, 1808.64, 1809.6, 1809.56) ? 'That squares the 24 cm. The 24 cm runs all the way across the circle. Which length does the area formula square?'
      : is(v, 75.4, 75.36, 75.40) ? 'That is ' + mx('π × 24') + ', the circumference: the distance around the edge. The area is ' + mx('π × r²') + '.'
      : is(v, 37.7, 37.68, 37.70) ? 'That is ' + mx('π × 12') + ', with the radius used once. Area = π × r × r.'
      : is(v, 904.3, 904.32, 904.8, 904.78) ? 'That is ' + mx('2 × π × 12²') + '. The 2 belongs to the circumference, ' + mx('2 × π × r') + '. The area is ' + mx('π × r²') + '.'
      : is(v, 150.7, 150.72, 150.8) ? 'That is ' + mx('2 × π × 24') + ', which is not the area. Area = π × r², and r is half of the 24 cm.'
      : is(v, 113, 113.04, 113.1) ? 'That halves twice. The radius is half of 24 cm, and it is the radius that is squared.'
      : is(v, 1728) ? 'That squares the 24 cm, and uses 3 for π. The area formula squares the radius, and π ≈ 3.14.'
      : is(v, 576) ? 'That is ' + mx('24²') + ': it squares the diameter and leaves out π. Area = π × r², with the radius.'
      : is(v, 144) ? 'That is ' + mx('12²') + ', one radius square. The circle covers π of them.'
      : is(v, 432) ? mx('3 × 12²') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 452, 452.3, 452.1) ? 'Close. Use 3.14 for π and round once, to one decimal place.' : '',
    hint: 'Area = π × r². The picture gives the diameter, so find the radius first.',
    win: 'The radius is ' + mx('24 ÷ 2 = 12 cm') + ', and ' + mx('3.14 × 12² = 452.16') + ', or 452.2 cm². (The π key on a calculator gives 452.4 cm², which is marked right as well.)',
    done: pic => pic.update(C6('452.2 cm²', true))
  })
},

/* 7: a rectangle with a triangle on top */ {
  from: AREA,
  prompt: 'The end wall of a barn is a rectangle with a triangle on top. What is the total area of the wall?',
  why: () => whyBox(compPic(more(H7(true), { k: 11, s: 1 })), 15, [
    'The rectangle is ' + mx('16 × 5 = 80 ' + M2) + '. The triangle has a base of 16 m and a height of 6 m: ' + mx('16 × 6 ÷ 2 = 48 ' + M2) + '.',
    'Together: ' + mx('80 + 48 = 128 ' + M2) + '. The 10 m sides slope, so they are not the height of the triangle.'
  ]),
  build: typed({
    draw: stage => makePic(stage, compPic, H7(false)),
    label: 'Total area =', post: M2, ans: 128,
    fb: v => is(v, 176) ? 'That counts the triangle as a whole 16 m by 6 m rectangle. A triangle is half of the rectangle around it.'
      : is(v, 160) ? 'That uses a 10 m sloping side as the height of the triangle. The height is the dashed line that meets the base at a right angle.'
      : is(v, 240) ? 'Two things to check in the triangle: its height is the dashed line, not a sloping side, and its area is half of base × height.'
      : is(v, 80) ? 'That is the rectangle alone. Add the triangle on top.'
      : is(v, 48) ? 'That is the triangle alone. Add the rectangle under it.'
      : is(v, 46) ? 'That is the perimeter, the distance around the outside. The area is the space inside: a rectangle and a triangle.'
      : is(v, 104) ? 'Check the base of the triangle. It runs the whole way along the top of the rectangle.' : '',
    hint: 'Split the wall into a rectangle and a triangle. Find the area of each, then add.',
    win: 'Rectangle ' + mx('16 × 5 = 80 ' + M2) + ', triangle ' + mx('16 × 6 ÷ 2 = 48 ' + M2) + ': ' + mx('80 + 48 = 128 ' + M2) + '.',
    done: pic => pic.update(H7(true))
  })
},

/* 8: the perimeter of a semicircle (the curved edge only) */ {
  from: CIRC,
  prompt: 'A garden bed is a semicircle with a diameter of 20 m. What is its perimeter?',
  sub: USE1,
  why: () => whyBox(arcPic(more(A8('31.4 m'), { s: 1 })), 15, [
    'The perimeter goes all the way round, so it has two edges. The curved edge is half of a circumference: ' + mx('3.14 × 20 ÷ 2 = 31.4 m') + '.',
    'The straight edge is the diameter, 20 m. Together: ' + mx('31.4 + 20 = 51.4 m') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, arcPic, A8(null)),
    label: 'Perimeter =', post: 'm', ans: 51.4, dp: 1, near: [51.42],
    fb: v => is(v, 31.4, 31.42, 31.416) ? 'That is the curved edge alone. The perimeter goes all the way round the bed. Trace the outline with a finger: is every edge in your sum?'
      : is(v, 82.8, 82.83) ? 'You have a whole circumference and the straight edge. The curved edge of a semicircle is half of a circumference.'
      : is(v, 62.8, 62.83) ? 'That is the circumference of a whole circle 20 m across. A semicircle has half of that as its curved edge, and a straight edge as well.'
      : is(v, 41.4, 41.42) ? 'You added 10 m for the straight edge. The straight edge runs the whole way across the semicircle.'
      : is(v, 35.7, 35.71) ? 'Check the curved edge. It is half of π × the diameter, and the diameter is 20 m.'
      : is(v, 157, 157.1, 157.08) ? 'That is the area of the bed. The perimeter is a length: the curved edge and the straight edge.'
      : is(v, 314, 314.2, 314.16) ? 'That is the area of a whole circle. The perimeter is a length: the curved edge and the straight edge.'
      : is(v, 20) ? 'That is the straight edge alone. Add the curved edge.'
      : is(v, 50) ? 'Close. π is a little more than 3: use 3.14 for the curved edge.' : '',
    hint: 'The bed has a curved edge and a straight edge. Find the length of each, then add.',
    win: 'Curved edge ' + mx('3.14 × 20 ÷ 2 = 31.4 m') + ', straight edge 20 m: ' + mx('31.4 + 20 = 51.4 m') + '.',
    done: pic => pic.update(A8('31.4 m'))
  })
},

/* 9: an irregular shape on a grid */ {
  from: AREA,
  prompt: 'This pond is drawn on a grid of 1 m squares. It covers ' + G9.whole + ' whole squares and ' + G9.part + ' part squares. Which is the best estimate of its area?',
  sub: 'A made-up pond. The whole squares are shaded and the part squares are striped.',
  why: () => whyBox(pondPic(13), 13, [
    'Some part squares are nearly full and some are nearly empty, so on average a part square is about half a square.',
    mx(G9.whole + ' + ' + G9.part + ' ÷ 2 = ' + E9 + ' ' + M2) + '. ' + G9.whole + ' ' + M2 + ' leaves out all the water in the part squares, and ' + (G9.whole + G9.part) + ' ' + M2 + ' counts each of them as full.'
  ]),
  build: choice({
    draw: stage => { const box = h(pondPic(13.5)); stage.append(box); return box; },
    items: [G9.whole, E9, G9.whole + G9.part].map(v => mx(v + ' ' + M2)), ans: 1,
    fb: ['That counts only the squares that are all water. The part squares hold water too, so this estimate is too small.', ,
      'That counts every part square as a whole square. Some of them are nearly empty, so this estimate is too large. What is a fair amount to count for a part square?'],
    win: E9 + ' ' + M2 + '. ' + G9.whole + ' whole squares, and ' + G9.part + ' part squares counted as half a square each: ' + mx(G9.whole + ' + ' + G9.part / 2 + ' = ' + E9) + '.'
  })
},

/* 10: the exact circumference from a radius */ {
  from: CIRC,
  prompt: 'This circle has a radius of 16 cm. What is its circumference, written exactly as a multiple of π?',
  why: () => whyBox(circlePic(more(C10('32π cm'), { s: 1 })), 11, [
    'The diameter is twice the radius: ' + mx('2 × 16 = 32 cm') + '. The circumference is π × the diameter, which is 32π cm.',
    '16π cm is π × the radius, only half of the way round. 256π is ' + mx('π × 16²') + ', which is the area in square centimetres.'
  ]),
  build: choice({
    draw: stage => makePic(stage, circlePic, C10('?')),
    items: [mx('16π cm'), mx('32π cm'), mx('256π cm')], ans: 1,
    fb: ['That is π × the radius. The circumference is π × the diameter, and the diameter is twice as long as the radius.', ,
      'That is ' + mx('π × 16 × 16') + ', which squares the radius. Squaring belongs to the area. For the circumference, double the radius, then multiply by π.'],
    win: '32π cm. The diameter is ' + mx('2 × 16 = 32 cm') + ', and the circumference is π × 32.',
    done: pic => pic.update(C10('32π cm'))
  })
}
];

const SECTIONS = [[0, 'Level Check']];
