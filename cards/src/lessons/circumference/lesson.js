// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['circumference', 'radius', 'diameter', 'π', 'semicircle'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cf-box">' +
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
const whyBox = (pic, width, lines) => '<div class="cf-wy"><div class="cf-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cf-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
  const txt = (x, y, anchor, t) => '<text class="cf-l' + (String(t)[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const seg = (cls, a, b) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
  let s = '';
  (o.circles || []).forEach(c => { const a = P(c.c); s += '<circle class="cf-c ' + (c.fill || 'known') + '" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="' + n1(c.r * k) + '"/>'; });
  (o.spokes || []).forEach(l => { s += seg('cf-spoke', P(l.p), P(l.q)); });
  (o.rings || []).forEach(g => {
    // an arrow all the way around, just outside the circle, starting and ending either side of the top
    const c = P(g.c), R = g.r * k + 9, at = deg => [c[0] + R * Math.cos(deg * Math.PI / 180), c[1] - R * Math.sin(deg * Math.PI / 180)];
    const a = at(70), b = at(110), th = 110 * Math.PI / 180, d = [Math.sin(th), Math.cos(th)], w = [-d[1], d[0]];
    s += '<path class="cf-ring" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'A' + n1(R) + ' ' + n1(R) + ' 0 1 1 ' + n1(b[0]) + ' ' + n1(b[1]) + '"/>' +
      '<path class="cf-head" d="M' + n1(b[0] + d[0] * 3) + ' ' + n1(b[1] + d[1] * 3) + 'L' + n1(b[0] - d[0] * 8 + w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 + w[1] * 5) + 'L' + n1(b[0] - d[0] * 8 - w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 - w[1] * 5) + 'z"/>';
    if (g.lab) s += txt(c[0], c[1] - R - (String(g.lab).length > 2 ? 9 : -5), 'middle', g.lab);
  });
  (o.lines || []).forEach(l => {
    const a = P(l.p), b = P(l.q), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    s += seg('cf-ln' + (l.dash ? ' dash' : '') + (l.find ? ' q' : ''), a, b);
    if (l.lab) {
      const t = l.t == null ? 0.5 : l.t, sd = l.side || 1, nx = -d[1] * sd, ny = d[0] * sd;
      s += txt(a[0] + (b[0] - a[0]) * t + nx * 11, a[1] + (b[1] - a[1]) * t + ny * 11 + (ny > 0.5 ? 12 : ny < -0.5 ? -2 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', l.lab);
    }
  });
  (o.measure || []).forEach(m => {
    const a = P(m.p), b = P(m.q);
    s += '<path class="cf-un" d="M' + n1(a[0]) + ' ' + n1(a[1] - 5) + 'v10M' + n1(a[0]) + ' ' + n1(a[1]) + 'H' + n1(b[0]) + 'M' + n1(b[0]) + ' ' + n1(b[1] - 5) + 'v10"/>' + txt((a[0] + b[0]) / 2, a[1] + 19, 'middle', m.lab);
  });
  (o.dots || []).forEach(d => { const a = P(d.at); s += '<circle class="cf-dot" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="3.5"/>' + (d.lab ? txt(a[0] + (d.dx == null ? -9 : d.dx), a[1] + (d.dy == null ? 16 : d.dy), 'middle', d.lab) : ''); });
  (o.labs || []).forEach(l => { const a = P(l.at); s += txt(a[0] + (l.dx || 0), a[1] + (l.dy || 0) + 5.5, l.a || 'middle', l.t); });
  return '<svg class="cf-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A circle') + '">' + s + '</svg>';
}
const circWidth = o => 'width:min(100%,' + (circBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';

// A still circle picture, to scale, as HTML (for cards, bridges and Why? panels).
const circlePic = o => '<div class="cf-pic" style="' + circWidth(o) + '">' + circleSvg(o) + '</div>';

// A circle picture on a card that can be redrawn: update(more) changes the picture.
function makeCircle(host, o) {
  const box = h('<div class="cf-pic"></div>');
  const draw = () => { box.setAttribute('style', circWidth(o)); box.innerHTML = circleSvg(o); };
  draw();
  host.append(box);
  return { update(more2) { o = more(o, more2); draw(); } };
}

/* ---------- the rolling wheel (from pi-and-circumference) ---------- */
// A wheel that rolls one full turn to the right along a track, leaving its circumference on the track as a blue
// strip. The rim starts blue; as the wheel turns, the blue leaves the rim and lies on the track, so after one turn
// the strip is exactly as long as the wheel is around. The track is marked in wheel-widths (diameters).
// rollSvg(o, t) is the picture after the fraction t of a turn (0 to 1). o: {
//   w: the diameter of the wheel in pixels (one wheel-width), so a larger wheel is the same code with a larger w,
//   span: how far the track runs to the right of the 0 mark, in wheel-widths (default 4.22),
//   marks: the last number marked on the track (default 4), or false for an unmarked track,
//   cap: the words under the numbers (default 'wheel-widths'), or false,
//   wheel: false leaves the wheel out, so only the track and the strip are drawn,
//   ghosts: n draws n dashed wheels standing side by side from the 0 mark (to count wheel-widths along the strip),
//   endLab: a label under the end of the strip, with a blue line down to it,
//   dia: a label over the wheel for its diameter, with a measuring line (for example '50 cm'),
//   under: a label for a measuring line under the strip (its length; a label that starts with ? is blue),
//   beside: { f: its width as a fraction of w, lab: [lines of a label] } a second, smaller wheel standing at the far
//           end of the track, to the same scale,
//   name: what the wheel is called in the description (default 'A wheel'), s: scale on the page }
// rollPic(o, t) is a still picture. (makeRoll, the wheel with a Roll button, is in pi-and-circumference; this lesson
// shows the wheel after its turn and does not need it.)
function rollBox(o) {
  const w = o.w, span = o.span || 4.22, x0 = w / 2 + 8, top = o.dia ? 30 : 8, G = top + w;
  const below = o.marks === false ? (o.under ? 40 : 10) : (o.cap === false && !o.endLab ? 34 : 52);
  return { w, span, x0, top, G, W: x0 + span * w + 8, H: G + below };
}
function rollSvg(o, t) {
  const { w, span, x0, G, W, H } = rollBox(o), r = w / 2, n1 = x => x.toFixed(1), marks = o.marks === false ? -1 : (o.marks || 4);
  const txt = (x, y, anchor, s2, cls) => '<text class="cf-l' + (cls ? ' ' + cls : '') + (String(s2)[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + s2 + '</text>';
  const cx = x0 + t * Math.PI * w, cy = G - r, th = 2 * Math.PI * t, end = x0 + t * Math.PI * w;
  let s = '';
  for (let i = 0; i < (o.ghosts || 0); i++) s += '<circle class="cf-ghost" cx="' + n1(x0 + (i + 0.5) * w) + '" cy="' + n1(cy) + '" r="' + n1(r - 1) + '"/>';
  s += '<path class="cf-track" d="M' + n1(x0 - r) + ' ' + (G + 3) + 'H' + n1(x0 + span * w) + '"/>';
  for (let i = 0; i <= marks; i++) s += '<path class="cf-track" d="M' + n1(x0 + i * w) + ' ' + (G + 3) + 'v9"/>' + txt(x0 + i * w, G + 28, 'middle', i);
  if (marks >= 0 && o.cap !== false) s += txt(x0 + 1.1 * w, G + 47, 'middle', o.cap || 'wheel-widths', 'sm');
  if (o.beside) {
    const br = o.beside.f * r, bx = x0 + (span - 0.22) * w;
    s += '<circle class="cf-c known" cx="' + n1(bx) + '" cy="' + n1(G + 2 - br) + '" r="' + n1(br) + '"/>';
    o.beside.lab.forEach((line, i, a) => { s += txt(W - 2, G - 2 * br - 8 - (a.length - 1 - i) * 17, 'end', line, 'sm'); });
  }
  if (t > 0) s += '<path class="cf-strip" d="M' + n1(x0) + ' ' + (G + 3) + 'H' + n1(end) + '"/>';
  if (o.wheel !== false) {
    s += '<circle class="cf-c known" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(r) + '"/>';
    for (let j = 0; j < 3; j++) { const a = th + j * Math.PI / 3, dx = -r * Math.sin(a), dy = r * Math.cos(a); s += '<line class="cf-spoke" x1="' + n1(cx - dx) + '" y1="' + n1(cy - dy) + '" x2="' + n1(cx + dx) + '" y2="' + n1(cy + dy) + '"/>'; }
    const mxp = cx - r * Math.sin(th), myp = cy + r * Math.cos(th);
    // the part of the rim that has not touched the track yet: from the point on the track, up the front of the wheel, round to the paint mark
    if (t <= 0) s += '<circle class="cf-rim" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(r) + '"/>';
    else if (t < 1) s += '<path class="cf-rim" d="M' + n1(cx) + ' ' + n1(cy + r) + 'A' + n1(r) + ' ' + n1(r) + ' 0 ' + (1 - t > 0.5 ? 1 : 0) + ' 0 ' + n1(mxp) + ' ' + n1(myp) + '"/>';
    s += '<circle class="cf-dot" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="3"/><circle class="cf-mark" cx="' + n1(mxp) + '" cy="' + n1(myp) + '" r="4.5"/>';
    if (o.dia) s += '<path class="cf-un" d="M' + n1(cx - r) + ' 15v10M' + n1(cx - r) + ' 20H' + n1(cx + r) + 'M' + n1(cx + r) + ' 15v10"/>' + txt(cx, 13, 'middle', o.dia);
  }
  if (o.endLab && t > 0) s += '<path class="cf-end" d="M' + n1(end) + ' ' + (G + 6) + 'V' + (G + 14) + '"/>' + txt(end, G + 48, 'middle', o.endLab, 'q');
  if (o.under && t > 0) s += '<path class="cf-un" d="M' + n1(x0) + ' ' + (G + 11) + 'v10M' + n1(x0) + ' ' + (G + 16) + 'H' + n1(end) + 'M' + n1(end) + ' ' + (G + 11) + 'v10"/>' + txt((x0 + end) / 2, G + 35, 'middle', o.under);
  const name = o.name || 'A wheel', on = marks >= 0 ? ' on a track marked from 0 to ' + marks + ' in widths of the wheel' : ' on a track';
  const say = o.say || (o.wheel === false ? 'A track marked from 0 to ' + marks + ' in wheel-widths. A blue strip as long as the wheel is around lies along it from the 0 mark. It passes the 3 mark and ends a little after it, well short of the 4 mark'
    : t <= 0 ? name + on + '. It stands at the 0 mark with a blue rim and has not rolled yet'
    : t < 1 ? name + on + ', part of the way through one turn. Its blue rim is being laid along the track as a strip'
    : name + on + '. It has rolled one full turn and its blue rim now lies along the track as a strip from the 0 mark' + (marks >= 0 ? '. The strip passes the 3 mark and ends a little after it, well short of the 4 mark' : ''));
  return '<svg class="cf-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const rollWidth = o => 'width:min(100%,' + (rollBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const rollPic = (o, t) => '<div class="cf-pic" style="' + rollWidth(o) + '">' + rollSvg(o, t == null ? 1 : t) + '</div>';

/* ---------- parts of circles (new in this lesson) ---------- */
// arcSvg(o, live): a semicircle, a quarter circle, or a track (two straights joined by two semicircular ends), drawn
// to scale. All lengths are in units; k is the number of pixels to a unit.
// o: { kind: 'semi' (d: its diameter; the straight edge is at the bottom), 'quarter' (r: its radius; the two straight
//            edges run right and up from the corner) or 'track' (len: the length of each straight, d: the width, which
//            is the diameter of each end),
//      k, pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page,
//      labs: a label for each edge by its name, written outside the shape beside the edge. The edges are
//            semi: curve, straight; quarter: curve, across, up; track: top, bottom, left, right (left and right are
//            the curved ends). A label that starts with ? is blue (the length to find).
//      width: a label for the dashed line across a track at the start of its left end (the diameter of the end),
//      radius: a label for a dashed radius drawn inside a semicircle (from the middle of the straight edge),
//      hi: { curve: 'sel' } draws an edge thick: 'sel' (blue: the student's own mark), 'good' or 'on' (dark),
//      tap: true makes every edge a button (makeArc), say: the description }
// arcPic(o) is a still picture; makeArc(host, o, ctx, onchange) puts it on a card.
const ARC_PAD = [26, 44, 28, 44];
function arcGeom(o) {
  // each edge: its name, its path in units (a list of drawing steps) and where its label goes
  if (o.kind === 'semi') {
    const r = o.d / 2;
    return { box: [0, 0, o.d, r], edges: [
      { key: 'curve', d: [['M', o.d, 0], ['A', r, 0, 0]], at: [r, r], out: [0, 1], name: 'The curved edge' },
      { key: 'straight', d: [['M', 0, 0], ['L', o.d, 0]], at: [r, 0], out: [0, -1], name: 'The straight edge' }],
      dash: o.radius ? [{ a: [r, 0], b: [r, r], lab: o.radius }] : [] };
  }
  if (o.kind === 'quarter') {
    const r = o.r, m = r * Math.SQRT1_2;
    return { box: [0, 0, r, r], corner: [0, 0], edges: [
      { key: 'curve', d: [['M', r, 0], ['A', r, 0, r]], at: [m, m], out: [Math.SQRT1_2, Math.SQRT1_2], name: 'The curved edge' },
      { key: 'across', d: [['M', 0, 0], ['L', r, 0]], at: [r / 2, 0], out: [0, -1], name: 'The straight edge along the bottom' },
      { key: 'up', d: [['M', 0, 0], ['L', 0, r]], at: [0, r / 2], out: [-1, 0], name: 'The straight edge up the side' }], dash: [] };
  }
  const r = o.d / 2, L = o.len;
  return { box: [0, 0, L + o.d, o.d], edges: [
    { key: 'top', d: [['M', r, o.d], ['L', r + L, o.d]], at: [r + L / 2, o.d], out: [0, 1], name: 'The top straight' },
    { key: 'bottom', d: [['M', r, 0], ['L', r + L, 0]], at: [r + L / 2, 0], out: [0, -1], name: 'The bottom straight' },
    { key: 'left', d: [['M', r, o.d], ['A', r, r, 0]], at: [0, r], out: [-1, 0], name: 'The curved end on the left' },
    { key: 'right', d: [['M', r + L, 0], ['A', r, r + L, o.d]], at: [L + o.d, r], out: [1, 0], name: 'The curved end on the right' }],
    dash: [{ a: [r, 0], b: [r, o.d], lab: o.width }, { a: [r + L, 0], b: [r + L, o.d] }] };
}
function arcBox(o) { const g = arcGeom(o), pad = o.pad || ARC_PAD; return { g, pad, W: pad[3] + (g.box[2] - g.box[0]) * o.k + pad[1], H: pad[0] + (g.box[3] - g.box[1]) * o.k + pad[2] }; }
function arcSvg(o, live) {
  const { g, pad, W, H } = arcBox(o), k = o.k, hi = o.hi || {}, labs = o.labs || {}, n1 = x => (+x).toFixed(1);
  const P = p => [pad[3] + p[0] * k, pad[0] + (g.box[3] - p[1]) * k];
  // steps: M x y, L x y, or A r x y (an arc of radius r, anticlockwise as drawn, to the point x, y)
  const path = d => d.map(st => { const p = P([st[st.length - 2], st[st.length - 1]]); return st[0] === 'A' ? 'A' + n1(st[1] * k) + ' ' + n1(st[1] * k) + ' 0 0 0 ' + n1(p[0]) + ' ' + n1(p[1]) : st[0] + n1(p[0]) + ' ' + n1(p[1]); }).join('');
  const txt = (x, y, anchor, t, cls) => '<text class="cf-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const beside = (p, out, t, cls) => txt(p[0] + out[0] * 10, p[1] - out[1] * 10 + (out[1] < -0.5 ? 13 : out[1] > 0.5 ? -2 : 5.5), out[0] > 0.4 ? 'start' : out[0] < -0.4 ? 'end' : 'middle', t, cls);
  // the outline as one closed shape, for the fill: every edge joined end to end
  const fill = o.kind === 'semi' ? path(g.edges[0].d) + 'Z'
    : o.kind === 'quarter' ? path([['M', 0, 0], ['L', o.r, 0], ['A', o.r, 0, o.r]]) + 'Z'
    : path([['M', o.d / 2, 0], ['L', o.d / 2 + o.len, 0], ['A', o.d / 2, o.d / 2 + o.len, o.d], ['L', o.d / 2, o.d], ['A', o.d / 2, o.d / 2, 0]]) + 'Z';
  let s = '<path class="cf-arcfill" d="' + fill + '"/>';
  g.dash.forEach(d => { s += '<path class="cf-ln dash" d="' + path([['M', d.a[0], d.a[1]], ['L', d.b[0], d.b[1]]]) + '"/>'; });
  if (g.corner) { const c = P(g.corner); s += '<path class="cf-ra" d="M' + n1(c[0] + 10) + ' ' + n1(c[1]) + 'v-10h-10"/>'; }
  if (o.kind === 'semi' && o.radius) { const c = P([o.d / 2, 0]); s += '<path class="cf-ra" d="M' + n1(c[0] + 10) + ' ' + n1(c[1]) + 'v-10h-10"/>'; }
  g.edges.forEach(e => { s += '<path class="cf-edge' + (hi[e.key] ? ' ' + hi[e.key] : '') + '" d="' + path(e.d) + '"/>'; });
  g.edges.forEach(e => { if (labs[e.key] != null) s += beside(P(e.at), e.out, labs[e.key], hi[e.key] === 'sel' || hi[e.key] === 'good' ? hi[e.key] : ''); });
  g.dash.forEach(d => { if (d.lab) { const m = P([(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2]); s += beside(m, [1, 0], d.lab, ''); } });
  if (live && o.tap) g.edges.forEach(e => { s += '<path class="cf-ehit" d="' + path(e.d) + '" data-k="' + e.key + '" tabindex="0" role="button" aria-pressed="' + (hi[e.key] === 'sel') + '" aria-label="' + e.name + (labs[e.key] ? ', labelled ' + labs[e.key] : '') + '"/>'; });
  return '<svg class="cf-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'Part of a circle') + '">' + s + '</svg>';
}
const arcWidth = o => 'width:min(100%,' + (arcBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const arcPic = o => '<div class="cf-pic" style="' + arcWidth(o) + '">' + arcSvg(o, false) + '</div>';
// makeArc(host, o, ctx, onchange): the picture on a card. With tap: true the student can tap an edge to mark it (blue)
// while counting round the shape, and tap it again to clear it; the marks are a help and are not checked.
// Returns { keys(): the edges marked, all(): the names of every edge, mark(cls): show every edge as 'good' or 'on',
//           lock(), update(more) }.
function makeArc(host, o, ctx, onchange) {
  o = Object.assign({}, o);
  const box = h('<div class="cf-pic" style="' + arcWidth(o) + '"></div>');
  let sel = [], locked = false, shown = null;
  const all = () => arcGeom(o).edges.map(e => e.key);
  function draw(focus) {
    const hi = {};
    if (shown) all().forEach(key => { hi[key] = shown; }); else sel.forEach(key => { hi[key] = 'sel'; });
    box.innerHTML = arcSvg(Object.assign({}, o, { hi }), !locked);
    if (focus) { const el = box.querySelector('.cf-ehit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(key, byKey) {
    if (locked || !key) return;
    sel = sel.includes(key) ? sel.filter(x => x !== key) : sel.concat([key]);
    draw(byKey ? key : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.cf-ehit'); if (el) tap(el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.cf-ehit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(el.dataset.k, true);
  });
  draw();
  host.append(box);
  return { keys: () => sel.slice(), all, mark(cls) { shown = cls; draw(); }, lock() { locked = true; draw(); }, update(more2) { Object.assign(o, more2); draw(); } };
}

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1): draws or changes the picture and returns it, label, post, ans, dp: the number of decimal
//      places the prompt asks for (the typed digits must then match), alt: a second value that is also right (the
//      answer worked out with the π key where it differs from the 3.14 answer at that rounding),
//      near: values before rounding, so that a right answer with too many places is told to round,
//      round: for a whole-number answer, how far from it an unrounded right answer can be,
//      over: values that come from rounding twice (56.548 to 56.55 to 56.6),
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
      if ((q.over || []).some(x => Math.abs(v - x) < 1e-6)) return 'Very close. Round once, from the full value on your calculator, not from a value that has already been rounded.';
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { ans.set(want[0]); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A single-choice card (or part). q: { draw(stage, p1): returns the picture, items, ans, fb, win, recap, done(pic) }
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ch = makeChoices(ctl, q.items, ctx);
  ch.wrap.classList.add('cf-three');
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
const ring = (r, lab) => [{ c: [0, 0], r, lab }];
const USE = 'Use π ≈ 3.14 and give your answer to one decimal place.';
const PIKEY = v => ' (The π key on a calculator gives ' + v + ', which is marked right as well.)';

/* ---------- the pictures, each drawn to scale from its numbers (the numbers are in the brief's Numbers section) ---------- */
const tall = q => String(q).length > 2 ? 36 : 22;
// 1: a bike wheel 70 cm across, rolled one full turn
const R1 = q => ({ w: 68, s: 1.4, span: 3.72, marks: false, dia: '70 cm', under: q, name: 'A bike wheel 70 centimetres across',
  say: 'A bike wheel 70 centimetres across has rolled one full turn along the ground. Its blue rim lies along the ground as a strip, and a measuring line under the strip is labelled ' + (q === '?' ? 'with a question mark' : q) });
// 2: a plate with a radius of 9 cm
const C2 = (q, dia) => ({ k: 9, s: 1.4, pad: [tall(q), 24, 12, 24], circles: one(9), dots: [C0], rings: ring(9, q),
  lines: (dia ? [more(diameterLine(9, 30), { lab: '18 cm', dash: true, t: 0.2 })] : []).concat([more(radiusLine(9, 30), { lab: '9 cm', side: -1 })]),
  say: 'A round plate. A line from its centre to its edge is labelled 9 centimetres. ' + (dia ? 'A dashed line right across it through the centre is labelled 18 centimetres. ' : '') + 'An arrow all the way around its edge is labelled ' + (q === '?' ? 'with a question mark' : q) });
// 3: a garden bed with a radius of 3 m
const C3 = (q, dia) => ({ k: 26, s: 1.4, pad: [tall(q), 24, 12, 24], circles: one(3), dots: [C0], rings: ring(3, q),
  lines: (dia ? [more(diameterLine(3, 20), { lab: '6 m', dash: true, t: 0.2 })] : []).concat([more(radiusLine(3, 20), { lab: '3 m', side: -1 })]),
  say: 'A round garden bed seen from above. A line from its centre to its edge is labelled 3 metres. ' + (dia ? 'A dashed line right across it is labelled 6 metres. ' : '') + 'An arrow all the way around its edge is labelled ' + (q === '?' ? 'with a question mark' : q) });
// 4 (bridge): both forms on one circle
const C4 = { k: 14, s: 1.3, pad: [36, 24, 12, 24], circles: one(5), dots: [C0], rings: ring(5, 'C = π × d'),
  lines: [more(diameterLine(5, 30), { lab: 'd', dash: true, t: 0.2 }), more(radiusLine(5, 30), { lab: 'r', side: -1 })],
  say: 'A circle with a radius marked r and a dashed diameter marked d. An arrow all the way around it is labelled C equals π times d' };
// 5: a circle with a diameter of 14 cm
const C5 = q => ({ k: 9.5, s: 1.4, pad: [tall(q), 24, 12, 24], circles: one(7), dots: [C0], rings: ring(7, q), lines: [more(diameterLine(7, 0), { lab: '14 cm', side: -1 })],
  say: 'A circle. A line across it through the centre is labelled 14 centimetres. An arrow all the way around its edge is labelled ' + (q === '?' ? 'with a question mark' : q) });
// 6: a hula hoop made from 250 cm of tube
const C6 = q => ({ k: 1.45, s: 1.4, pad: [36, 24, 12, 24], circles: [{ c: [0, 0], r: 39.8, fill: 'plain' }], rings: ring(39.8, '250 cm'), lines: [more(diameterLine(39.8, 0), { lab: q, dash: true, find: true, side: -1 })],
  say: 'A hula hoop. An arrow all the way around it is labelled 250 centimetres. A dashed line across it through the centre is labelled ' + (q === '?' ? 'with a question mark' : q) });
// 7: a circle with a circumference of 18π cm
const C7 = (q, dia) => ({ k: 7, s: 1.4, pad: [36, 24, 12, 24], circles: one(9), dots: [C0], rings: ring(9, '18π cm'),
  lines: (dia ? [more(diameterLine(9, 25), { lab: '18 cm', dash: true, t: 0.2 })] : []).concat([more(radiusLine(9, 25), { lab: q, find: true, side: -1 })]),
  say: 'A circle. An arrow all the way around its edge is labelled 18 π centimetres. A line from its centre to its edge is labelled ' + (q === '?' ? 'with a question mark' : q) + (dia ? '. A dashed line right across it is labelled 18 centimetres' : '') });
// 8: a round pool with an edge 53.4 m long
const C8 = (d, r) => ({ k: 7.6, s: 1.4, pad: [36, 24, 12, 24], circles: one(8.5), dots: [C0], rings: ring(8.5, '53.4 m'),
  lines: [more(diameterLine(8.5, 20), { lab: d, dash: true, find: d === '?', t: 0.27 })].concat(r ? [more(radiusLine(8.5, 20), { lab: r, find: r === '?', side: -1 })] : []),
  say: 'A round pool seen from above. An arrow all the way around its edge is labelled 53.4 metres. A dashed line across it through the centre is labelled ' + (d === '?' ? 'with a question mark' : d) + (r ? '. A line from the centre to the edge is labelled ' + (r === '?' ? 'with a question mark' : r) : '') });
// 9 (bridge)
const C9 = { k: 14, s: 1.3, pad: [36, 24, 12, 24], circles: one(5), dots: [C0], rings: ring(5, 'C'),
  lines: [more(diameterLine(5, 0), { lab: 'd = C ÷ π', dash: true })],
  say: 'A circle with its circumference marked C and a dashed diameter labelled d equals C divided by π' };
// 10 and 11: semicircles
const A10 = q => ({ kind: 'semi', d: 10, k: 22, s: 1.2, labs: { curve: q, straight: '10 m' },
  say: 'A semicircle. Its straight edge is labelled 10 metres. Its curved edge is labelled ' + (q === '?' ? 'with a question mark' : q) });
const A11 = curve => ({ kind: 'semi', d: 8, k: 27, s: 1.2, labs: { curve, straight: '8 m' },
  say: 'A semicircle. Its straight edge is labelled 8 metres.' + (curve ? ' Its curved edge is labelled ' + curve + '.' : ' Its curved edge has no label.') });
// 12: a track
const A12 = ends => ({ kind: 'track', len: 30, d: 20, k: 3.9, s: 1.2, pad: [26, 62, 28, 62], labs: ends ? { top: '30 m', bottom: '30 m', left: ends, right: ends } : { top: '30 m' }, width: '20 m',
  say: 'A track seen from above: two straight sides, each 30 metres long, joined by a semicircular end at the left and at the right. Dashed lines mark where each end starts. The dashed line across the track is labelled 20 metres.' });
// 13: a quarter circle
const A13 = (curve, up) => ({ kind: 'quarter', r: 12, k: 13, s: 1.2, pad: [20, 62, 28, 56], labs: { curve, across: '12 cm', up },
  say: 'A quarter circle with a right angle at its corner. The straight edge along the bottom is labelled 12 centimetres.' + (up ? ' The other straight edge is labelled ' + up + '.' : ' The other straight edge has no label.') + ' The curved edge is labelled ' + (curve === '?' ? 'with a question mark' : curve) });
// 14: a wheelbarrow wheel 40 cm across
const R14 = q => ({ w: 60, s: 1.4, span: 3.72, marks: false, dia: '40 cm', under: q, name: 'A wheelbarrow wheel 40 centimetres across',
  say: 'A wheelbarrow wheel 40 centimetres across has rolled one full turn along a path. Its blue rim lies along the path as a strip' + (q ? ', labelled ' + q : '') });
const rollStill = o => { const box = h(rollPic(o)); return box; };
const reRoll = (box, o) => { box.innerHTML = $('svg', h(rollPic(o))).outerHTML; };

const cards = [

/* 1: the hook */ {
  prompt: 'A bike wheel has a diameter of 70 cm. How far does the bike move forward in one full turn of the wheel?',
  sub: 'A bike computer counts the turns of a wheel to work out how far you have ridden. ' + USE,
  why: () => whyBox(rollPic(more(R1('219.8 cm'), { w: 52, s: 1 })), 13, [
    'In one full turn the wheel lays its whole rim along the ground, so the bike moves forward by the circumference of the wheel.',
    'Circumference = π × diameter: ' + mx('3.14 × 70 = 219.8 cm') + '.'
  ]),
  build: typed({
    draw: stage => { const box = rollStill(R1('?')); stage.append(box); return box; },
    label: 'Distance in one turn =', post: 'cm', ans: 219.8, alt: 219.9, dp: 1, near: [219.91],
    fb: v => is(v, 109.9, 110) ? 'That is ' + mx('π × 35') + ', using the radius. One turn lays the whole circumference along the ground, and the circumference is π × the diameter.'
      : is(v, 439.6, 439.8) ? 'That doubles the 70 cm first. Doubling turns a radius into a diameter, and 70 cm is already the diameter.'
      : is(v, 210) ? mx('3 × 70') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 70) ? 'That is one wheel-width. In one full turn the whole rim is laid along the ground, and the rim is longer than the wheel is wide.'
      : is(v, 73.1, 73.14) ? 'That adds 3.14 to the diameter. The circumference is about 3.14 diameters long, so multiply.'
      : is(v, 22.3, 22.29) ? 'That divides. Dividing by π goes back from a circumference to a diameter. Here you have the diameter.'
      : is(v, 220) ? 'Close. Use 3.14 for π and keep one decimal place.' : '',
    hint: 'In one full turn the wheel lays its circumference along the ground. Work out π × the diameter.',
    win: 'In one turn the bike moves forward by the circumference of the wheel: ' + mx('3.14 × 70 = 219.8 cm') + '.' + PIKEY('219.9 cm'),
    done: box => reRoll(box, R1('219.8 cm'))
  })
},

/* 2: from a radius (the target misconception: π × radius) */ {
  prompt: 'This plate has a radius of 9 cm. What is its circumference?',
  sub: USE,
  why: () => whyBox(circlePic(more(C2('56.5 cm', true), { s: 1 })), 13, [
    'The circumference is π × the diameter. The radius reaches only from the centre to the edge, so the diameter is ' + mx('2 × 9 = 18 cm') + '.',
    mx('3.14 × 18 = 56.52') + ', which is 56.5 cm to one decimal place. ' + mx('3.14 × 9') + ' gives only half of the way round.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C2('?')),
    label: 'Circumference =', post: 'cm', ans: 56.5, dp: 1, near: [56.52, 56.55], over: [56.6],
    fb: v => is(v, 28.3, 28.26, 28.27) ? 'That is ' + mx('π × 9') + ', with the radius used as it stands. π × the diameter gives the circumference, and the 9 cm reaches only from the centre to the edge.'
      : is(v, 113, 113.1, 113.04) ? 'That doubles twice. Double the radius once to get the diameter, then multiply by π.'
      : is(v, 254.3, 254.5, 254.34, 254.47) ? 'That multiplies the radius by itself. For the circumference, double the radius to get the diameter, then multiply by π.'
      : is(v, 18) ? 'That is the diameter. The circumference is π times as long.'
      : is(v, 54) ? mx('3 × 18') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 27) ? 'Two things to check: the circumference is π × the diameter, not the radius, and π is 3.14, a little more than 3.' : '',
    hint: 'The circumference is π × the diameter. You are given the radius, so find the diameter first.',
    win: 'The diameter is ' + mx('2 × 9 = 18 cm') + ', so the circumference is ' + mx('3.14 × 18 = 56.52') + ', or 56.5 cm.',
    done: pic => pic.update(C2('56.5 cm', true))
  })
},

/* 3: as a multiple of π, then as a decimal */ {
  prompt: 'A round garden bed has a radius of 3 m. What is its circumference, written exactly as a multiple of π?',
  why: () => whyBox(circlePic(more(C3('6π m', true), { s: 1 })), 12, [
    'The diameter is twice the radius: ' + mx('2 × 3 = 6 m') + '. The circumference is π × the diameter, ' + mx('π × 6') + ', which is written 6π m.',
    'In one step: ' + mx('C = 2 × π × r = 2 × π × 3 = 6π') + '. 6π m is exact, because π has not been rounded.'
  ]),
  build: choice({
    draw: stage => makeCircle(stage, C3('?')),
    items: [mx('3π m'), mx('6π m'), mx('9π m')], ans: 1,
    fb: ['That is π × the radius. The circumference is π × the diameter, and the diameter is twice as long as the radius.', ,
      'That is ' + mx('3 × 3 × π') + ', the radius multiplied by itself. For the circumference, double the radius, then multiply by π.'],
    win: '6π m. The diameter is ' + mx('2 × 3 = 6 m') + ', and the circumference is π × 6.',
    recap: 'The circumference is exactly ' + mx('2 × π × 3 = 6π m') + '.',
    done: pic => pic.update(C3('6π m', true))
  }),
  then: {
    prompt: 'Now write that circumference as a decimal.',
    sub: USE,
    why: () => whyBox(circlePic(more(C3('18.8 m', true), { s: 1 })), 12, [
      '6π means 6 × π. With π ≈ 3.14: ' + mx('6 × 3.14 = 18.84') + '.',
      'To one decimal place that is 18.8 m. The decimal is rounded, so 6π m is the exact answer and 18.8 m is close to it.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Circumference ≈', post: 'm', ans: 18.8, dp: 1, near: [18.84, 18.85], over: [18.9],
      fb: v => is(v, 9.4, 9.42) ? 'That is ' + mx('3 × 3.14') + ', which is 3π. The circumference is 6π.'
        : is(v, 28.3, 28.26, 28.27) ? 'That is ' + mx('9 × 3.14') + ', which is 9π. The circumference is 6π.'
        : is(v, 18) ? mx('6 × 3') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
        : is(v, 6) ? '6π means 6 × π. Multiply 6 by 3.14.'
        : is(v, 9.14, 9.1) ? '6π means 6 × π, not 6 + π. Multiply 6 by 3.14.' : '',
      hint: '6π means 6 × π. Use 3.14 for π.',
      win: mx('6 × 3.14 = 18.84') + ', so the circumference is about 18.8 m.',
      done: pic => pic.update(C3('18.8 m', true))
    })
  }
},

/* 4 (bridge) */ {
  bridge: true,
  prompt: 'Circumference = <b>π × d</b> = <b>2 × π × r</b>. Leave π in the answer for an exact value, or use 3.14 for a decimal.',
  show(stage) { stage.append(h(circlePic(C4))); }
},

/* 5: which calculation (the target misconception: 2 × π × diameter) */ {
  prompt: 'This circle has a diameter of 14 cm. Which calculation gives its circumference?',
  why: () => whyBox(circlePic(more(C5('π × 14 cm'), { s: 1 })), 12, [
    'The circumference is π × the diameter, and 14 cm is the diameter: ' + mx('π × 14') + '.',
    'The 2 in ' + mx('2 × π × r') + ' turns a radius into a diameter. Here the radius is 7 cm, and ' + mx('2 × π × 7') + ' is the same as ' + mx('π × 14') + '.'
  ]),
  build: choice({
    draw: stage => makeCircle(stage, C5('?')),
    items: [mx('2 × π × 14'), mx('π × 14 ÷ 2'), mx('π × 14')], ans: 2,
    fb: ['The 2 in ' + mx('2 × π × r') + ' turns a radius into a diameter. 14 cm is already the diameter, so doubling it gives the circumference of a circle twice as wide.',
      'Halving the 14 cm gives the radius, and π × the radius is only half of the way round. Which length does π multiply to give the circumference?'],
    win: mx('π × 14') + '. The 14 cm is already the diameter, so there is nothing to double.',
    done: pic => pic.update(C5('π × 14 cm'))
  })
},

/* 6: from a circumference to a diameter */ {
  prompt: 'A hula hoop is made from a tube 250 cm long, bent into a circle. What is the diameter of the hoop?',
  sub: USE,
  why: () => whyBox(circlePic(more(C6('79.6 cm'), { s: 1 })), 12, [
    'The tube is the circumference. The circumference is π × the diameter, so the diameter is the circumference ÷ π.',
    mx('250 ÷ 3.14 = 79.61…') + ', which is 79.6 cm to one decimal place. Check: ' + mx('3.14 × 79.6') + ' is about 250.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C6('?')),
    label: 'Diameter =', post: 'cm', ans: 79.6, dp: 1, near: [79.62, 79.61, 79.58, 79.57],
    fb: v => is(v, 785, 785.4) ? 'That multiplies by π, which goes from a diameter to a circumference. You have the circumference, so go the other way.'
      : is(v, 39.8, 39.81, 39.79) ? 'That is the radius, half of the way across. The question asks for the diameter.'
      : is(v, 125) ? 'That halves the circumference. The circumference is π diameters long, a little more than 3 of them.'
      : is(v, 83.3, 83.33) ? mx('250 ÷ 3') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 246.9, 246.86) ? 'That takes 3.14 away. The circumference is 3.14 times the diameter, so divide.'
      : is(v, 80) ? 'Close. Use 3.14 for π and keep one decimal place.' : '',
    hint: 'The circumference is π × the diameter. To go back from the circumference to the diameter, divide by π.',
    win: mx('250 ÷ 3.14') + ' is about 79.6, so the hoop is 79.6 cm across.',
    done: pic => pic.update(C6('79.6 cm'))
  })
},

/* 7: from an exact circumference to a radius */ {
  prompt: 'The circumference of this circle is exactly 18π cm. What is its radius?',
  why: () => whyBox(circlePic(more(C7('9 cm', true), { s: 1 })), 12, [
    '18π means π × 18, and the circumference is π × the diameter. So the diameter is 18 cm.',
    'The radius is half of the diameter: ' + mx('18 ÷ 2 = 9 cm') + '. Check: ' + mx('2 × π × 9 = 18π') + '.'
  ]),
  build: choice({
    draw: stage => makeCircle(stage, C7('?')),
    items: [mx('9 cm'), mx('18 cm'), mx('36 cm')], ans: 0,
    fb: [, '18π is π × 18, and the circumference is π × the diameter. So 18 cm is the diameter. How does the radius compare with the diameter?',
      'That doubles the 18. The circumference is π × the diameter, so the 18 cm is already the diameter, and the radius is shorter than the diameter.'],
    win: '9 cm. 18π is π × 18, so the diameter is 18 cm, and the radius is half of it.',
    done: pic => pic.update(C7('9 cm', true))
  })
},

/* 8: from a decimal circumference to the diameter, then the radius */ {
  prompt: 'The edge of a round pool is 53.4 m long. What is the diameter of the pool, to the nearest metre?',
  sub: 'Use π ≈ 3.14.',
  why: () => whyBox(circlePic(more(C8('17 m'), { s: 1 })), 12, [
    'The edge is the circumference. The diameter is the circumference ÷ π.',
    mx('53.4 ÷ 3.14 = 17.006…') + ', which is 17 m to the nearest metre.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C8('?')),
    label: 'Diameter ≈', post: 'm', ans: 17, round: 0.05,
    fb: v => is(v, 168, 167.7, 167.68, 167.8) ? 'That multiplies by π, which goes from a diameter to a circumference. You have the circumference, so go the other way.'
      : is(v, 8.5, 8, 9) ? 'That is the radius, or close to it. This part asks for the diameter, the whole way across.'
      : is(v, 26.7, 27) ? 'That halves the circumference. The circumference is π diameters long, a little more than 3 of them.'
      : is(v, 17.8, 18) ? mx('53.4 ÷ 3') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 50, 50.3, 50.26) ? 'That takes 3.14 away. The circumference is 3.14 times the diameter, so divide.' : '',
    hint: 'The circumference is π × the diameter. To go back from the circumference to the diameter, divide by π.',
    win: mx('53.4 ÷ 3.14') + ' is about 17, so the pool is 17 m across.',
    recap: 'The pool has a diameter of about ' + mx('53.4 ÷ 3.14 ≈ 17 m') + '.',
    done: pic => pic.update(C8('17 m'))
  }),
  then: {
    prompt: 'Now find the radius of the pool.',
    sub: 'Give your answer to one decimal place.',
    why: () => whyBox(circlePic(more(C8('17 m', '8.5 m'), { s: 1 })), 12, [
      'The radius runs from the centre to the edge, half of the way across.',
      mx('17 ÷ 2 = 8.5 m') + '. From a circumference, divide by π for the diameter, then halve for the radius.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.update(C8('17 m', '?')); return p1.pic; },
      label: 'Radius ≈', post: 'm', ans: 8.5, dp: 1, near: [8.503, 8.499],
      fb: v => is(v, 34) ? 'That doubles the diameter. The radius reaches from the centre to the edge, so it is shorter than the diameter.'
        : is(v, 17) ? 'That is the diameter. The radius reaches only from the centre to the edge.'
        : is(v, 5.4, 5.41, 5) ? 'That divides by π again. You already have the diameter: the radius is half of it.'
        : is(v, 26.7) ? 'That halves the circumference. Halve the diameter instead.'
        : is(v, 8, 9) ? 'Close. Give the radius to one decimal place.' : '',
      hint: 'The radius is half of the diameter.',
      win: mx('17 ÷ 2 = 8.5') + ', so the radius is about 8.5 m.',
      done: pic => pic.update(C8('17 m', '8.5 m'))
    })
  }
},

/* 9 (bridge) */ {
  bridge: true,
  prompt: 'To go back from a circumference: <b>d = C ÷ π</b>. Then halve it for the radius.',
  show(stage) { stage.append(h(circlePic(C9))); }
},

/* 10: the curved edge of a semicircle */ {
  prompt: 'This garden bed is a semicircle with a diameter of 10 m. How long is its curved edge?',
  sub: USE,
  why: () => whyBox(arcPic(more(A10('15.7 m'), { s: 1 })), 15, [
    'A whole circle 10 m across has a circumference of ' + mx('3.14 × 10 = 31.4 m') + '.',
    'The curved edge of the semicircle is half of that: ' + mx('31.4 ÷ 2 = 15.7 m') + '.'
  ]),
  build: typed({
    draw: stage => makeArc(stage, A10('?')),
    label: 'Curved edge =', post: 'm', ans: 15.7, dp: 1, near: [15.71],
    fb: v => is(v, 31.4) ? 'That is the circumference of the whole circle. The curved edge of a semicircle is half of it.'
      : is(v, 7.9, 7.85) ? 'That is half of ' + mx('π × 5') + ', using the radius. Half of the circumference is half of π × the diameter.'
      : is(v, 25.7) ? 'That is the curved edge and the straight edge together. This question asks for the curved edge alone.'
      : is(v, 5) ? 'That is the radius. The curved edge is half of the circumference of a circle 10 m across.'
      : is(v, 15) ? mx('3 × 10 ÷ 2') + ' is a good estimate, but π is a little more than 3. Use 3.14.' : '',
    hint: 'Find the circumference of a whole circle 10 m across, then take half of it.',
    win: 'Half of ' + mx('3.14 × 10 = 31.4') + ' is 15.7, so the curved edge is 15.7 m long.',
    done: pic => pic.update(A10('15.7 m'))
  })
},

/* 11: the perimeter of a semicircle (the target misconception: leaving out the straight edge) */ {
  prompt: 'A paved area is a semicircle with a diameter of 8 m. Edging goes all the way round it. What is the perimeter of the paved area?',
  sub: 'You can tap each edge as you count it. ' + USE,
  why: () => whyBox(arcPic(more(A11('12.56 m'), { s: 1, hi: { curve: 'on', straight: 'on' } })), 14, [
    'The perimeter goes all the way round, so it has two edges. The curved edge is half of a circumference: ' + mx('3.14 × 8 ÷ 2 = 12.56 m') + '.',
    'The straight edge is the diameter, 8 m. Together: ' + mx('12.56 + 8 = 20.56') + ', which is 20.6 m to one decimal place.'
  ]),
  build(stage, ctl, ctx) {
    const t = typed({
      draw: st => makeArc(st, more(A11(null), { tap: true })),
      label: 'Perimeter =', post: 'm', ans: 20.6, dp: 1, near: [20.56, 20.57],
      fb: v => is(v, 12.6, 12.56, 12.57) ? 'That is the curved edge alone. Edging goes all the way round the paved area. Trace the outline with a finger: is every edge in your sum?'
        : is(v, 33.1, 33.12, 33.13) ? 'You have a whole circumference and the straight edge. The curved edge of a semicircle is half of a circumference.'
        : is(v, 25.1, 25.12, 25.13) ? 'That is the circumference of a whole circle 8 m across. A semicircle has half of that as its curved edge, and a straight edge as well.'
        : is(v, 16.6, 16.56, 16.57) ? 'You added 4 m for the straight edge. The straight edge runs the whole way across the semicircle.'
        : is(v, 14.3, 14.28) ? 'Check the curved edge. It is half of π × the diameter, and the diameter is 8 m.'
        : is(v, 8) ? 'That is the straight edge alone. Add the curved edge.' : '',
      hint: 'The paved area has a curved edge and a straight edge. Find the length of each, then add.',
      win: 'Curved edge ' + mx('3.14 × 8 ÷ 2 = 12.56 m') + ', straight edge 8 m: ' + mx('12.56 + 8 = 20.56') + ', or 20.6 m.',
      done: pic => { pic.update({ labs: A11('12.56 m').labs }); pic.mark('good'); pic.lock(); }
    })(stage, ctl, ctx);
    return t;
  }
},

/* 12: a track */ {
  prompt: 'A bike track has two straights, each 30 m long, and two semicircular ends that are 20 m across. How far is one lap of the track?',
  sub: USE,
  why: () => whyBox(arcPic(more(A12('31.4 m'), { s: 1 })), 17, [
    'The two semicircular ends together make one whole circle 20 m across: ' + mx('3.14 × 20 = 62.8 m') + '.',
    'The two straights are ' + mx('2 × 30 = 60 m') + '. One lap: ' + mx('62.8 + 60 = 122.8 m') + '. The dashed lines are inside the track, so they are not part of the lap.'
  ]),
  build: typed({
    draw: stage => makeArc(stage, A12(null)),
    label: 'One lap =', post: 'm', ans: 122.8, dp: 1, near: [122.83],
    fb: v => is(v, 62.8) ? 'That is the two curved ends. A lap goes along the two straights as well.'
      : is(v, 91.4) ? 'Check the ends. Each end is half of a circle that is 20 m across, and there are two ends.'
      : is(v, 185.6, 185.7) ? 'Each end is a semicircle, which is half of a circle. You have counted a whole circle at each end.'
      : is(v, 100) ? 'The ends are curved. A curved end is longer than the 20 m straight across it.'
      : is(v, 60) ? 'That is the two straights. A lap goes round the two curved ends as well.'
      : is(v, 92.8) ? 'A lap has two straights. One of them is missing from your sum.'
      : is(v, 162.8, 142.8) ? 'The dashed lines are inside the track. A lap goes round the outside: two straights and two curved ends.' : '',
    hint: 'A lap is two straights and two curved ends. What do the two semicircular ends make when they are put together?',
    win: 'The two ends make one whole circle: ' + mx('3.14 × 20 = 62.8 m') + '. With the two straights: ' + mx('62.8 + 60 = 122.8 m') + '.',
    done: pic => pic.update(A12('31.4 m'))
  })
},

/* 13: a quarter circle */ {
  prompt: 'A corner shelf is a quarter of a circle with a radius of 12 cm. What is its perimeter?',
  sub: USE,
  why: () => whyBox(arcPic(more(A13('18.84 cm', '12 cm'), { s: 1 })), 13, [
    'A whole circle with a radius of 12 cm has a circumference of ' + mx('2 × 3.14 × 12 = 75.36 cm') + '. The curved edge is a quarter of it: ' + mx('75.36 ÷ 4 = 18.84 cm') + '.',
    'The two straight edges are both radii, 12 cm each: ' + mx('18.84 + 12 + 12 = 42.84') + ', which is 42.8 cm to one decimal place.'
  ]),
  build: typed({
    draw: stage => makeArc(stage, A13('?', null)),
    label: 'Perimeter =', post: 'cm', ans: 42.8, dp: 1, near: [42.84, 42.85], over: [42.9],
    fb: v => is(v, 18.8, 18.84, 18.85) ? 'That is the curved edge alone. The perimeter goes all the way round the shelf: it has straight edges as well.'
      : is(v, 30.8, 30.84, 30.85) ? 'You have the curved edge and one straight edge. The shelf has two straight edges.'
      : is(v, 33.4, 33.42) ? 'Check the curved edge. A whole circle with a radius of 12 cm has a diameter of 24 cm.'
      : is(v, 99.4, 99.36) ? 'You have a whole circumference. The curved edge of the shelf is a quarter of a circle.'
      : is(v, 61.7, 61.68) ? 'You have half of a circumference. The curved edge of the shelf is a quarter of a circle.'
      : is(v, 75.4, 75.36) ? 'That is the circumference of the whole circle. The shelf has a quarter of it as its curved edge, and two straight edges.'
      : is(v, 24) ? 'That is the two straight edges. Add the curved edge.' : '',
    hint: 'The shelf has one curved edge, a quarter of a whole circumference, and two straight edges, which are both radii.',
    win: 'Curved edge ' + mx('2 × 3.14 × 12 ÷ 4 = 18.84 cm') + ', and two radii: ' + mx('18.84 + 12 + 12 = 42.84') + ', or 42.8 cm.',
    done: pic => pic.update(A13('18.84 cm', '12 cm'))
  })
},

/* 14: how many turns */ {
  prompt: 'A wheelbarrow wheel has a diameter of 40 cm. About how many full turns does it make along a 200 m path?',
  sub: 'Use π ≈ 3.14 and give your answer to the nearest whole number.',
  why: () => whyBox(rollPic(more(R14('125.6 cm'), { w: 52, s: 1 })), 13, [
    'In one turn the wheel moves forward by its circumference: ' + mx('3.14 × 40 = 125.6 cm') + ', which is 1.256 m.',
    'The number of turns is the length of the path ÷ the distance in one turn: ' + mx('200 ÷ 1.256 = 159.2…') + ', about 159 turns.'
  ]),
  build: typed({
    draw: stage => { const box = rollStill(R14(null)); stage.append(box); return box; },
    label: 'Number of turns ≈', ans: 159, round: 0.3,
    fb: v => is(v, 500) ? 'That is how many wheel-widths fit along the path. In one turn the wheel moves forward by its circumference, which is longer than its width.'
      : is(v, 318, 318.5, 319) ? 'That uses the radius. In one turn the wheel moves forward π × its diameter.'
      : is(v, 80, 79.6) ? 'That doubles the 40 cm first. 40 cm is already the diameter.'
      : is(v, 2, 1.6, 1.59, 1) ? 'Check the units. The wheel is measured in centimetres and the path in metres. Change one of them before you divide.'
      : is(v, 16, 15.9, 1592, 15924) ? 'Check the change of units: there are 100 cm in 1 m.'
      : is(v, 126, 125.6, 1.256, 1.3) ? 'That is the distance for one turn. How many of those fit along 200 m?'
      : is(v, 160) ? 'Close. Use 3.14 for π, and round only at the end.'
      : is(v, 167, 166.7) ? 'Use 3.14 for π. With 3 the answer comes out too large.' : '',
    hint: 'First find how far the wheel moves in one turn: its circumference. Then find how many of those fit along the path, with both lengths in the same unit.',
    win: 'One turn is ' + mx('3.14 × 40 = 125.6 cm') + ', or 1.256 m, and ' + mx('200 ÷ 1.256') + ' is about 159 turns.',
    done: box => reRoll(box, R14('125.6 cm'))
  })
},

/* 15: claims */ {
  prompt: 'Three students talk about circles. Agree with the ones who are right.',
  why: () => whyBox(arcPic(more(A11('12.56 m'), { k: 20, s: 1, hi: { curve: 'on', straight: 'on' } })), 12, [
    'Ava used π × the radius. With a radius of 6 cm the diameter is 12 cm, so the circumference is 12π cm.',
    'Ben is right: the paved semicircle was ' + mx('12.56 + 8 = 20.56 m') + ' round. Cam is right: divide the circumference by π for the diameter, then halve it.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“With a radius of 6 cm, the circumference is 6π cm.”', agree: false,
        hint: 'Which length does π multiply to give the circumference: the radius or the diameter?', why: 'The circumference is π × the diameter, and the diameter is 12 cm. So it is 12π cm.' },
      { who: who[1], say: '“The perimeter of a semicircle is half the circumference plus the diameter.”', agree: true,
        hint: 'Think of the edging round the paved area. How many edges did it have?', why: 'A semicircle has a curved edge, half of a circumference, and a straight edge, the diameter.' },
      { who: who[2], say: '“If you know the circumference, you can find the radius.”', agree: true,
        hint: 'Think of the pool. Its edge was 53.4 m long.', why: 'Divide the circumference by π for the diameter, then halve it for the radius.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'The circumference is π × the diameter, or 2 × π × the radius. Divide by π to go back, and count every edge of a perimeter.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Two forms of one formula'], [4, 'Working backwards'], [9, 'Parts of circles']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The circumference of a circle is π × its diameter.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = svg => '<span class="art">' + svg + '</span>';
  const circ = lines => circleSvg({ k: 4, pad: [3, 3, 3, 3], circles: one(5), dots: [C0], lines, say: '' });
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(circ([diameterLine(5, 0)])) + '<span>' + mx('C = π × d = 2 × π × r') + '.</span></li>' +
    '<li>' + art(circ([radiusLine(5, 0)])) + '<span>From a radius, double first.</span></li>' +
    '<li>' + art(circ([more(diameterLine(5, 0), { dash: true, find: true })])) + '<span>To go back, ' + mx('d = C ÷ π') + '.</span></li>' +
    '<li>' + art(arcSvg({ kind: 'semi', d: 10, k: 5, pad: [4, 4, 4, 4], hi: { curve: 'on', straight: 'on' }, say: '' }, false)) + '<span>A perimeter with a curved edge still includes its straight edges.</span></li></ul>'));
}
