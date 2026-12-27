/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);
// A stacked fraction in text.
const fr = (a, b) => '<span class="cc-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cc-box">' +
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
const whyBox = (pic, width, lines) => '<div class="cc-wy"><div class="cc-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cc-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- circles, drawn to scale (from parts-of-a-circle) ---------- */
// Points are [across, up] in units, measured from wherever the card likes (usually the centre of the circle).
// pol(r, deg) is the point r from the centre in the direction deg (0 is to the right, 90 is up).
const pol = (r, deg) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)];
// Three kinds of line on a circle of radius r centred at [0, 0], as { p, q }:
// a radius towards deg; a diameter along deg; a line across that misses the centre by d (its middle is towards deg).
const radiusLine = (r, deg) => ({ p: [0, 0], q: pol(r, deg) });
const diameterLine = (r, deg) => ({ p: pol(r, deg + 180), q: pol(r, deg) });
const acrossLine = (r, deg, d) => { const m = pol(d, deg), u = pol(Math.sqrt(r * r - d * d), deg + 90); return { p: [m[0] - u[0], m[1] - u[1]], q: [m[0] + u[0], m[1] + u[1]] }; };

// A picture of one or more circles with lines and points on them. o: { k: pixels to a unit,
//   circles: [{ c: centre, r, fill: 'known' (yellow, the default) or 'plain' }],
//   rects: [{ x, y, w, h }] outlines (a box around the circles), view: [left, bottom, right, top] in units (default:
//   just the circles),
//   spokes: [{ p, q }] thin lines (the spokes of a wheel),
//   lines: [{ key, p, q, lab: a label beside the line, t: how far along the label sits (0 to 1), side: 1 or -1 for
//            which side, end: a letter written past the q end, dash: true, find: true (blue: the length to find),
//            name: words for a screen reader }],
//   dots: [{ at, lab, dx, dy }] small marks such as a centre, with a label moved dx, dy pixels from the dot,
//   pts: [{ key, at, lab, name }] larger points that can be tapped,
//   ring: { c, r, lab } an arrow that runs around the outside of a circle (the circumference), with a label in its gap,
//   measure: [{ p, q, lab }] a level measuring line with a tick at each end and a label under it,
//   labs: [{ t, at, a: 'start', 'middle' or 'end', dx, dy }] other labels; a label that starts with ? is blue,
//   tap: 'lines' or 'pts' makes those buttons, sel: the key chosen (blue),
//   pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page, say: the description }
function circBox(o) {
  const cs = o.circles || [];
  const v = o.view || [Math.min(...cs.map(c => c.c[0] - c.r)), Math.min(...cs.map(c => c.c[1] - c.r)), Math.max(...cs.map(c => c.c[0] + c.r)), Math.max(...cs.map(c => c.c[1] + c.r))];
  const pad = o.pad || [12, 12, 12, 12];
  return { v, pad, W: pad[3] + (v[2] - v[0]) * o.k + pad[1], H: pad[0] + (v[3] - v[1]) * o.k + pad[2] };
}
function circleSvg(o, live) {
  const { v, pad, W, H } = circBox(o), k = o.k;
  const P = p => [pad[3] + (p[0] - v[0]) * k, pad[0] + (v[3] - p[1]) * k];
  const n1 = x => x.toFixed(1);
  const txt = (x, y, anchor, t, cls) => '<text class="cc-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const seg = (cls, a, b, extra) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"' + (extra || '') + '/>';
  const on = key => o.sel != null && o.sel === key;
  let s = '', hits = '';
  (o.rects || []).forEach(r => { const a = P([r.x, r.y + r.h]); s += '<rect class="cc-rect" x="' + n1(a[0]) + '" y="' + n1(a[1]) + '" width="' + n1(r.w * k) + '" height="' + n1(r.h * k) + '"/>'; });
  (o.circles || []).forEach(c => { const a = P(c.c); s += '<circle class="cc-c ' + (c.fill || 'known') + '" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="' + n1(c.r * k) + '"/>'; });
  (o.spokes || []).forEach(l => { s += seg('cc-spoke', P(l.p), P(l.q)); });
  if (o.ring) {
    // an arrow all the way around, just outside the circle, starting and ending either side of the top
    const c = P(o.ring.c), R = o.ring.r * k + 9, at = deg => [c[0] + R * Math.cos(deg * Math.PI / 180), c[1] - R * Math.sin(deg * Math.PI / 180)];
    const a = at(70), b = at(110), th = 110 * Math.PI / 180, d = [Math.sin(th), Math.cos(th)], w = [-d[1], d[0]];
    s += '<path class="cc-ring" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'A' + n1(R) + ' ' + n1(R) + ' 0 1 1 ' + n1(b[0]) + ' ' + n1(b[1]) + '"/>' +
      '<path class="cc-head" d="M' + n1(b[0] + d[0] * 3) + ' ' + n1(b[1] + d[1] * 3) + 'L' + n1(b[0] - d[0] * 8 + w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 + w[1] * 5) + 'L' + n1(b[0] - d[0] * 8 - w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 - w[1] * 5) + 'z"/>';
    if (o.ring.lab) s += txt(c[0], c[1] - R - (String(o.ring.lab).length > 2 ? 9 : -5), 'middle', o.ring.lab);
  }
  (o.lines || []).forEach(l => {
    const a = P(l.p), b = P(l.q), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    s += seg('cc-ln' + (l.dash ? ' dash' : '') + (l.find ? ' q' : '') + (on(l.key) ? ' sel' : ''), a, b);
    if (l.lab) {
      const t = l.t == null ? 0.5 : l.t, sd = l.side || 1, nx = -d[1] * sd, ny = d[0] * sd;
      s += txt(a[0] + (b[0] - a[0]) * t + nx * 11, a[1] + (b[1] - a[1]) * t + ny * 11 + (ny > 0.5 ? 12 : ny < -0.5 ? -2 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', l.lab, on(l.key) ? 'sel' : '');
    }
    if (l.end) s += txt(b[0] + d[0] * 13, b[1] + d[1] * 13 + 5.5, 'middle', l.end);
    if (live && o.tap === 'lines') {
      const m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      hits += seg('cc-hit', m(0.2), m(0.84), ' data-k="' + l.key + '" tabindex="0" role="button" aria-pressed="' + on(l.key) + '" aria-label="' + (l.name || 'A line') + '"');
    }
  });
  (o.measure || []).forEach(m => {
    const a = P(m.p), b = P(m.q);
    s += '<path class="cc-un" d="M' + n1(a[0]) + ' ' + n1(a[1] - 5) + 'v10M' + n1(a[0]) + ' ' + n1(a[1]) + 'H' + n1(b[0]) + 'M' + n1(b[0]) + ' ' + n1(b[1] - 5) + 'v10"/>' + txt((a[0] + b[0]) / 2, a[1] + 19, 'middle', m.lab);
  });
  (o.dots || []).forEach(d => { const a = P(d.at); s += '<circle class="cc-dot" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="3.5"/>' + (d.lab ? txt(a[0] + (d.dx == null ? -9 : d.dx), a[1] + (d.dy == null ? 16 : d.dy), 'middle', d.lab) : ''); });
  (o.pts || []).forEach(p => {
    const a = P(p.at), out = Math.hypot(p.at[0], p.at[1]) || 1;
    s += '<circle class="cc-pt' + (on(p.key) ? ' sel' : '') + '" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="' + (on(p.key) ? 8 : 6) + '"/>' +
      txt(a[0] + p.at[0] / out * 19, a[1] - p.at[1] / out * 19 + 5.5, 'middle', p.lab, on(p.key) ? 'sel' : '');
    if (live && o.tap === 'pts') hits += '<circle class="cc-hit pt" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="17" data-k="' + p.key + '" tabindex="0" role="button" aria-pressed="' + on(p.key) + '" aria-label="' + (p.name || 'Point ' + p.lab) + '"/>';
  });
  (o.labs || []).forEach(l => { const a = P(l.at); s += txt(a[0] + (l.dx || 0), a[1] + (l.dy || 0) + 5.5, l.a || 'middle', l.t); });
  return '<svg class="cc-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A circle') + '">' + s + hits + '</svg>';
}
const circWidth = o => 'width:min(100%,' + (circBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + circBox(o).W.toFixed(0);

// A still circle picture, to scale, as HTML (for cards, bridges, Why? panels and rows of pictures).
const circlePic = o => '<div class="cc-pic" style="' + circWidth(o) + '">' + circleSvg(o, false) + '</div>';

// A circle picture on a card that can be redrawn. With o.tap the student taps a line or a point: sel() is its key.
// update(more) changes the picture, set(key) chooses, mark('bad' or 'good') colours the choice, lock() ends tapping.
function makeCircle(host, o, onchange) {
  const box = h('<div class="cc-pic" style="' + circWidth(o) + '"></div>');
  let locked = false;
  const draw = focus => {
    box.setAttribute('style', circWidth(o)); box.innerHTML = circleSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.cc-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  };
  const tap = (key, byKey) => { if (locked || key == null) return; o = more(o, { sel: key }); box.classList.remove('bad', 'good'); draw(byKey ? key : null); if (onchange) onchange(); };
  box.addEventListener('click', e => { const el = e.target.closest('.cc-hit'); if (el) tap(el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.cc-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(el.dataset.k, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel == null ? null : o.sel,
    set(key) { o = more(o, { sel: key }); draw(); },
    update(more2) { o = more(o, more2); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- the rolling wheel (rollPic, from pi-and-circumference; still pictures only) ---------- */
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
// rollPic(o, t) is a still picture.
function rollBox(o) {
  const w = o.w, span = o.span || 4.22, x0 = w / 2 + 8, top = o.dia ? 30 : 8, G = top + w;
  const below = o.marks === false ? (o.under ? 40 : 10) : (o.cap === false && !o.endLab ? 34 : 52);
  return { w, span, x0, top, G, W: x0 + span * w + 8, H: G + below };
}
function rollSvg(o, t) {
  const { w, span, x0, G, W, H } = rollBox(o), r = w / 2, n1 = x => x.toFixed(1), marks = o.marks === false ? -1 : (o.marks || 4);
  const txt = (x, y, anchor, s2, cls) => '<text class="cc-l' + (cls ? ' ' + cls : '') + (String(s2)[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + s2 + '</text>';
  const cx = x0 + t * Math.PI * w, cy = G - r, th = 2 * Math.PI * t, end = x0 + t * Math.PI * w;
  let s = '';
  for (let i = 0; i < (o.ghosts || 0); i++) s += '<circle class="cc-ghost" cx="' + n1(x0 + (i + 0.5) * w) + '" cy="' + n1(cy) + '" r="' + n1(r - 1) + '"/>';
  s += '<path class="cc-track" d="M' + n1(x0 - r) + ' ' + (G + 3) + 'H' + n1(x0 + span * w) + '"/>';
  for (let i = 0; i <= marks; i++) s += '<path class="cc-track" d="M' + n1(x0 + i * w) + ' ' + (G + 3) + 'v9"/>' + txt(x0 + i * w, G + 28, 'middle', i);
  if (marks >= 0 && o.cap !== false) s += txt(x0 + 1.1 * w, G + 47, 'middle', o.cap || 'wheel-widths', 'sm');
  if (o.beside) {
    const br = o.beside.f * r, bx = x0 + (span - 0.22) * w;
    s += '<circle class="cc-c known" cx="' + n1(bx) + '" cy="' + n1(G + 2 - br) + '" r="' + n1(br) + '"/>';
    o.beside.lab.forEach((line, i, a) => { s += txt(W - 2, G - 2 * br - 8 - (a.length - 1 - i) * 17, 'end', line, 'sm'); });
  }
  if (t > 0) s += '<path class="cc-strip" d="M' + n1(x0) + ' ' + (G + 3) + 'H' + n1(end) + '"/>';
  if (o.wheel !== false) {
    s += '<circle class="cc-c known" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(r) + '"/>';
    for (let j = 0; j < 3; j++) { const a = th + j * Math.PI / 3, dx = -r * Math.sin(a), dy = r * Math.cos(a); s += '<line class="cc-spoke" x1="' + n1(cx - dx) + '" y1="' + n1(cy - dy) + '" x2="' + n1(cx + dx) + '" y2="' + n1(cy + dy) + '"/>'; }
    const mxp = cx - r * Math.sin(th), myp = cy + r * Math.cos(th);
    // the part of the rim that has not touched the track yet: from the point on the track, up the front of the wheel, round to the paint mark
    if (t <= 0) s += '<circle class="cc-rim" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(r) + '"/>';
    else if (t < 1) s += '<path class="cc-rim" d="M' + n1(cx) + ' ' + n1(cy + r) + 'A' + n1(r) + ' ' + n1(r) + ' 0 ' + (1 - t > 0.5 ? 1 : 0) + ' 0 ' + n1(mxp) + ' ' + n1(myp) + '"/>';
    s += '<circle class="cc-dot" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="3"/><circle class="cc-mark" cx="' + n1(mxp) + '" cy="' + n1(myp) + '" r="4.5"/>';
    if (o.dia) s += '<path class="cc-un" d="M' + n1(cx - r) + ' 15v10M' + n1(cx - r) + ' 20H' + n1(cx + r) + 'M' + n1(cx + r) + ' 15v10"/>' + txt(cx, 13, 'middle', o.dia);
  }
  if (o.endLab && t > 0) s += '<path class="cc-end" d="M' + n1(end) + ' ' + (G + 6) + 'V' + (G + 14) + '"/>' + txt(end, G + 48, 'middle', o.endLab, 'q');
  if (o.under && t > 0) s += '<path class="cc-un" d="M' + n1(x0) + ' ' + (G + 11) + 'v10M' + n1(x0) + ' ' + (G + 16) + 'H' + n1(end) + 'M' + n1(end) + ' ' + (G + 11) + 'v10"/>' + txt((x0 + end) / 2, G + 35, 'middle', o.under);
  const name = o.name || 'A wheel', on = marks >= 0 ? ' on a track marked from 0 to ' + marks + ' in widths of the wheel' : ' on a track';
  const say = o.say || (o.wheel === false ? 'A track marked from 0 to ' + marks + ' in wheel-widths. A blue strip as long as the wheel is around lies along it from the 0 mark. It passes the 3 mark and ends a little after it, well short of the 4 mark'
    : t <= 0 ? name + on + '. It stands at the 0 mark with a blue rim and has not rolled yet'
    : t < 1 ? name + on + ', part of the way through one turn. Its blue rim is being laid along the track as a strip'
    : name + on + '. It has rolled one full turn and its blue rim now lies along the track as a strip from the 0 mark' + (marks >= 0 ? '. The strip passes the 3 mark and ends a little after it, well short of the 4 mark' : ''));
  return '<svg class="cc-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const rollWidth = o => 'width:min(100%,' + (rollBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const rollPic = (o, t) => '<div class="cc-pic" style="' + rollWidth(o) + '">' + rollSvg(o, t == null ? 1 : t) + '</div>';

/* ---------- questions ---------- */
// A picture that can be swapped once a question is answered.
function makePic(host, html) {
  const box = h('<div class="cc-hold">' + html + '</div>');
  host.append(box);
  return { set(html2) { box.innerHTML = html2; } };
}
// A typed-answer question.
// q: { pic: the picture as HTML, label, post, ans, dp: the number of decimal places the question asks for (the typed
//      digits must then match), fb(v): feedback for one wrong value, hint: feedback for any other, win,
//      done: the picture once the answer is right or has been shown }
const typed = q => (stage, ctl, ctx) => {
  const pic = makePic(stage, q.pic);
  const ans = makeAnswer(ctl, q.label, ctx, q.post);
  const want = q.dp == null ? String(q.ans) : q.ans.toFixed(q.dp);
  return {
    check() {
      const v = ans.value(), t = ans.text();
      if (q.dp == null ? v === q.ans : t === want) return true;
      ans.mark('bad');
      if (isNaN(v)) return NUM;
      if (v === q.ans) return 'That is the right size. Write it with one decimal place, no more and no fewer.';
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) pic.set(q.done); },
    solve() { ans.set(want); }
  };
};
const PC = 'parts-of-a-circle', PI = 'pi-and-circumference';
const O = { at: [0, 0] };
const one = r => [{ c: [0, 0], r }];
const qm = q => q === '?' ? 'with a question mark' : q;

// the pictures, each drawn to scale from its numbers
const P1 = extra => ({ k: 6.1, s: 1.15, pad: [14, 14, 14, 14], circles: one(13), dots: [more(O, { lab: 'O', dx: -11, dy: 19 })],
  lines: (extra ? [more(radiusLine(13, 290), { lab: '13 cm', dash: true, side: -1, t: 0.35 })] : []).concat([more(diameterLine(13, 25), { lab: '26 cm', side: -1, t: 0.72 })]),
  say: 'A circle with centre O. A line from edge to edge through the centre is labelled 26 centimetres' + (extra ? '. A dashed line from the centre to the edge is labelled 13 centimetres' : '') });
const P2 = q => ({ k: 4.2, s: 1.4, pad: [q.length > 2 ? 36 : 22, 24, 12, 24], circles: one(15), dots: [O], ring: { c: [0, 0], r: 15, lab: q },
  lines: (q === '?' ? [] : [more(diameterLine(15, 325), { lab: '30 cm', dash: true, t: 0.72 })]).concat([more(radiusLine(15, 35), { lab: '15 cm', side: -1 })]),
  say: 'A circle. A line from its centre to its edge is labelled 15 centimetres. ' + (q === '?' ? '' : 'A dashed line right across it through the centre, in another direction, is labelled 30 centimetres. ') + 'An arrow all the way around its edge is labelled ' + qm(q) });
const L3 = [more(acrossLine(5, 300, 2.8), { key: 'acr', name: 'A line from edge to edge at the lower right, which misses the centre' }),
  more(radiusLine(5, 160), { key: 'rad', name: 'A line from the centre to the edge, on the left' }),
  more(diameterLine(5, 50), { key: 'dia', name: 'A line from edge to edge that passes through the centre' })];
const P3 = { k: 20, s: 1.2, circles: one(5), lines: L3, dots: [more(O, { lab: 'O', dx: 12, dy: 14 })],
  say: 'A circle with its centre marked O and three lines: one from edge to edge that misses the centre, one from the centre to the edge, and one from edge to edge through the centre' };
const P4 = q => ({ k: 1.9, s: 1.4, pad: [36, 24, 12, 24], circles: one(32.5), dots: [O], ring: { c: [0, 0], r: 32.5, lab: '204.1 cm' },
  lines: [more(diameterLine(32.5, 15), { lab: q, dash: true, find: true, side: -1, t: 0.7 })],
  say: 'A circle. An arrow all the way around its edge is labelled 204.1 centimetres. A dashed line across it through the centre is labelled ' + qm(q) });
const P5 = { k: 5, s: 1.3, pad: [12, 12, 30, 12], view: [-3, 0, 31, 25], circles: [{ c: [0, 1.25], r: 1.25 }, { c: [18.5, 12.5], r: 12.5, fill: 'plain' }],
  labs: [{ t: 'coin', at: [0, 0], dy: 14 }, { t: 'plate', at: [18.5, 0], dy: 14 }],
  say: 'A small coin beside a large plate, both seen from above. The plate is ten times as wide as the coin' };
const P6 = { k: 17, s: 1, pad: [14, 14, 14, 14], circles: one(5), dots: [more(O, { lab: 'O', dx: 11, dy: -7 })],
  lines: [more(diameterLine(5, 0), { lab: 'diameter', t: 0.72 }), more(acrossLine(5, 90, 3.2), { lab: 'not a diameter', side: -1 }), more(radiusLine(5, 250), { lab: 'radius' })],
  say: 'A circle with centre O. A diameter passes through O. A shorter line from edge to edge misses O and is labelled not a diameter. A radius runs from O to the edge' };
const R7 = q => ({ w: 68, s: 1.4, span: 3.72, marks: false, dia: '40 cm', under: q,
  say: 'A wheel 40 centimetres across has rolled one full turn along the ground. Its blue rim lies along the ground as a strip, and a measuring line under the strip is labelled ' + q });
const XS = [17, 51, 85, 119];
const P8 = extra => ({ k: 2.3, s: 1.2, pad: [12, 12, 30, 12], rects: [{ x: 0, y: 0, w: 136, h: 34 }], circles: XS.map(x => ({ c: [x, 17], r: 17 })), dots: XS.map(x => ({ at: [x, 17] })),
  measure: [{ p: [0, -3], q: [136, -3], lab: '136 cm' }],
  lines: extra ? [{ p: [0, 17], q: [34, 17], dash: true, lab: '34 cm', side: -1 }, { p: [51, 17], q: [68, 17], lab: '17 cm', side: -1, t: 0.15 }] : [],
  say: 'A strip 136 centimetres long with four circles of the same size side by side along it. The circles touch each other and the ends of the strip' +
    (extra ? '. The first circle is 34 centimetres across, and a radius of 17 centimetres is marked on the second' : '') });

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Circles',
  sub: 'There are 8 questions, mixed from the two lessons on the parts of a circle and on π and the circumference. Where a question needs π, use 3.14. After two tries, the check shows the answer and moves on.'
},

/* 1: the radius from the diameter (doubling) */ {
  from: PC,
  prompt: 'The diameter of this circle is 26 cm. What is its radius?',
  why: () => whyBox(circlePic(more(P1(true), { k: 4, s: 1 })), 9, [
    'The centre is halfway along a diameter, so the radius is half of the diameter.',
    mx('26 ÷ 2 = 13 cm') + '. Doubling gives 52 cm, which is longer than the whole circle is wide.'
  ]),
  build: typed({
    pic: circlePic(P1(false)), done: circlePic(P1(true)),
    label: 'Radius =', post: 'cm', ans: 13,
    fb: v => is(v, 52) ? 'That doubles. Doubling a radius gives a diameter. Here the diameter is given, and the radius is the shorter of the two.'
      : is(v, 26) ? 'That is the diameter, the whole way across. The radius stops at the centre.'
      : is(v, 6.5) ? 'That halves twice. The centre is halfway along the diameter, so one halving reaches it.'
      : is(v, 81.6, 81.64, 82) ? 'That multiplies by π, which gives the distance around the circle. The radius runs from the centre to the edge.' : '',
    hint: 'The radius goes from the centre to the edge. How far along the 26 cm diameter is the centre?',
    win: mx('26 ÷ 2 = 13 cm') + '. The radius is half of the diameter.'
  })
},

/* 2: the circumference from a radius (π × radius) */ {
  from: PI,
  prompt: 'The radius of this circle is 15 cm. What is its circumference, to one decimal place? Use π ≈ 3.14.',
  why: () => whyBox(circlePic(more(P2('94.2 cm'), { k: 3.4, s: 1 })), 10, [
    'π multiplies the diameter, so find the diameter first: ' + mx('2 × 15 = 30 cm') + '.',
    mx('3.14 × 30 = 94.2 cm') + '. ' + mx('3.14 × 15') + ' gives only 47.1 cm, which is less than 2 diameters and too short to go around.'
  ]),
  build: typed({
    pic: circlePic(P2('?')), done: circlePic(P2('94.2 cm')),
    label: 'Circumference =', post: 'cm', ans: 94.2, dp: 1,
    fb: v => is(v, 47.1, 47.12) ? 'That is ' + mx('π × 15') + ', and 15 cm is the radius. π multiplies the diameter. How far is it all the way across the circle?'
      : is(v, 30) ? 'That is the diameter. Now multiply it by π.'
      : is(v, 90) ? mx('3 × 30') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 94, 94.25, 94.3, 94.248) ? 'Use ' + mx('3.14 × 30') + ', and give one decimal place.'
      : is(v, 188.4) ? 'That doubles twice. Double the radius once to get the diameter, then multiply by π.'
      : is(v, 706.5) ? 'That is ' + mx('π × 15 × 15') + '. The circumference is π multiplied by the diameter, and nothing else.'
      : is(v, 33.1, 33.14, 18.1, 18.14) ? 'That adds 3.14. The circumference is about 3.14 diameters laid end to end, so multiply.'
      : is(v, 15) ? 'That is the radius, from the centre to the edge. The circumference goes all the way around.' : '',
    hint: 'Circumference = π × diameter. Find the diameter from the radius first, then multiply by 3.14.',
    win: 'The diameter is ' + mx('2 × 15 = 30 cm') + ', so the circumference is ' + mx('3.14 × 30 = 94.2 cm') + '.'
  })
},

/* 3: tap the diameter */ {
  from: PC,
  prompt: 'Three lines are drawn on this circle, and its centre is marked O. Tap the diameter.',
  why: () => whyBox(circlePic(more(P3, { k: 15, s: 1, sel: 'dia' })), 11, [
    'A diameter runs from edge to edge through the centre. Only the blue line does both.',
    'One of the other lines stops at the centre, so it is a radius. The other runs from edge to edge but misses the centre.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeCircle(stage, more(P3, { tap: 'lines' }), () => ctx.touch(true));
    return {
      check() {
        const s = pic.sel();
        if (s === 'dia') return true;
        pic.mark('bad');
        if (s === 'rad') return 'That line starts at the centre and stops at the edge, so it is a radius. A diameter carries on through the centre to the far edge.';
        return 'That line runs from edge to edge, but it misses the centre. A diameter must pass through the centre.';
      },
      win: () => 'This line runs from edge to edge through the centre, so it is a diameter.',
      won() { pic.mark('good'); pic.lock(); },
      solve() { pic.set('dia'); pic.mark(''); }
    };
  }
},

/* 4: the diameter from the circumference (multiplying by π) */ {
  from: PI,
  prompt: 'The circumference of this circle is 204.1 cm. What is its diameter, to the nearest whole number? Use π ≈ 3.14.',
  why: () => whyBox(circlePic(more(P4('65 cm'), { k: 1.5, s: 1 })), 10, [
    'Circumference = π × diameter, so ' + mx('204.1 = 3.14 × diameter') + '. Dividing undoes multiplying.',
    mx('204.1 ÷ 3.14 = 65 cm') + '. Check: ' + mx('3.14 × 65 = 204.1') + '.'
  ]),
  build: typed({
    pic: circlePic(P4('?')), done: circlePic(P4('65 cm')),
    label: 'Diameter =', post: 'cm', ans: 65,
    fb: v => is(v, 641, 640.9, 640.87, 640) ? 'That multiplies by π, which gives a length longer than the circumference. A diameter is shorter: about 3 of them fit around the circle. Which operation undoes multiplying by π?'
      : is(v, 32.5, 32, 33) ? 'That is the radius. The question asks for the diameter, the whole way across.'
      : is(v, 102, 102.05, 102.1) ? 'That halves the circumference. About 3.14 diameters fit around a circle, not 2.'
      : is(v, 68, 68.03, 68.0) ? 'Dividing by 3 gives a good estimate, but π is a little more than 3. Divide by 3.14.'
      : is(v, 130) ? 'That doubles the diameter. Dividing the circumference by π gives the diameter straight away.'
      : is(v, 64.97, 64.96, 64.9, 64) ? 'That is the division. Round it to the nearest whole number.'
      : is(v, 207, 207.24, 207.2) ? 'That adds 3.14. The circumference is 3.14 times the diameter, so which operation goes back to the diameter?'
      : is(v, 201, 200.96, 201.0) ? 'That subtracts 3.14. The circumference is 3.14 times the diameter, so which operation goes back to the diameter?' : '',
    hint: 'Circumference = π × diameter, so ' + mx('204.1 = 3.14 × diameter') + '. Which operation finds the missing number?',
    win: mx('204.1 ÷ 3.14 = 65 cm') + '. Dividing by π undoes multiplying by π.'
  })
},

/* 5: circumference ÷ diameter for a coin and a plate (larger for the larger circle) */ {
  from: PI,
  prompt: 'A small coin and a large plate are both circles. Circumference ÷ diameter is:',
  why: () => whyBox(circlePic(more(P5, { k: 3.6, s: 1 })), 9, [
    'Say the coin is 2.5 cm across and the plate 25 cm. Their circumferences are ' + mx('3.14 × 2.5 = 7.85 cm') + ' and ' + mx('3.14 × 25 = 78.5 cm') + '.',
    mx('7.85 ÷ 2.5 = 3.14') + ' and ' + mx('78.5 ÷ 25 = 3.14') + '. The plate’s circumference and its diameter are both 10 times as long, so the ratio is the same: π.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(circlePic(P5)));
    const ch = makeChoices(ctl, ['larger for the plate', 'the same for both', 'larger for the coin'], ctx);
    ch.wrap.classList.add('cc-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'The plate has the longer circumference, but it has the longer diameter as well. What happens when one is divided by the other?';
        return 'The coin has the shorter diameter, but its circumference is shorter as well. What happens when one is divided by the other?';
      },
      win: () => 'The same for both. Circumference ÷ diameter is π, about 3.14, for every circle, whatever its size.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 6: which statement is true (any line across is a diameter; radius and diameter the wrong way round) */ {
  from: PC,
  prompt: 'Which statement is true for every circle?',
  why: () => whyBox(circlePic(P6), 12.5, [
    'A diameter runs from edge to edge through the centre, so every diameter passes through the centre. A line across that misses the centre is shorter, and is not a diameter.',
    'A diameter is two radii end to end, so the diameter is twice the radius, not the other way round.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Every line across a circle is a diameter.', 'A radius is twice as long as a diameter.', 'Every diameter passes through the centre.'], ctx);
    ch.wrap.classList.add('cc-one');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Picture a short line across a circle, close to its edge. It runs from edge to edge. Is it a diameter?';
        return 'A radius runs from the centre to the edge, and a diameter runs right across. Which of the two is longer?';
      },
      win: () => 'Every diameter passes through the centre. A line across that misses the centre is not a diameter, and a radius is half of a diameter.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 7: how far a wheel rolls in 10 turns, in metres */ {
  from: PI,
  prompt: 'A wheelbarrow wheel has a diameter of 40 cm. How far does it roll in 10 full turns? Answer in metres, to one decimal place. Use π ≈ 3.14.',
  why: () => whyBox(rollPic(more(R7('125.6 cm'), { w: 52, s: 1 })), 13, [
    'In one full turn the wheel rolls its circumference: ' + mx('3.14 × 40 = 125.6 cm') + '.',
    'Ten turns: ' + mx('10 × 125.6 = 1256 cm') + '. There are 100 cm in 1 m, so that is 12.56 m, which is 12.6 m to one decimal place.'
  ]),
  build: typed({
    pic: rollPic(R7('one turn')), done: rollPic(R7('125.6 cm')),
    label: 'Distance in 10 turns =', post: 'm', ans: 12.6, dp: 1,
    fb: v => is(v, 12.56, 12.57, 12.566) ? 'That is the distance. Round it to one decimal place.'
      : is(v, 12.5) ? 'Check the rounding. Look at the second decimal place before you drop it: is it 5 or more?'
      : is(v, 1256, 1256.6, 1257) ? 'That is the distance in centimetres. Change it to metres: there are 100 cm in 1 m.'
      : is(v, 125.6, 125.7) ? 'That is one turn in centimetres, or 10 turns with the decimal point in the wrong place. Find 10 turns in centimetres, then divide by the number of centimetres in 1 m.'
      : is(v, 1.3, 1.26, 1.256, 1.2) ? 'That is one turn in metres, or 10 turns divided by 1000. Find 10 turns in centimetres, and remember there are 100 cm in 1 m.'
      : is(v, 6.3, 6.28, 628) ? 'That uses 20 cm, the radius. In one turn the wheel rolls π × its diameter, and 40 cm is the diameter.'
      : is(v, 25.1, 25.12, 25.2) ? 'That doubles the 40 cm first. Doubling turns a radius into a diameter, and 40 cm is already the diameter.'
      : is(v, 4, 400) ? 'That is 10 wheel-widths. In one turn a wheel rolls further than its own width: it rolls its circumference.'
      : is(v, 12, 1200) ? 'If you used ' + mx('3 × 40') + ' for one turn, that is an estimate: use 3.14. If you cut the decimals off, keep one decimal place.'
      : is(v, 13) ? 'That is to the nearest metre. Give one decimal place.' : '',
    hint: 'In one full turn the wheel rolls its circumference, π × the diameter. Find 10 turns in centimetres, then change to metres.',
    win: 'One turn is ' + mx('3.14 × 40 = 125.6 cm') + ', so 10 turns are 1256 cm, which is 12.56 m: 12.6 m to one decimal place.'
  })
},

/* 8: four equal circles along a strip */ {
  from: PC,
  prompt: 'Four circles of the same size sit side by side and just fit along a strip 136 cm long. What is the radius of one circle?',
  why: () => whyBox(circlePic(more(P8(true), { k: 2, s: 1 })), 18.5, [
    'Four circles fill the 136 cm, so each circle is ' + mx('136 ÷ 4 = 34 cm') + ' across. That is its diameter.',
    'The radius is half of the diameter: ' + mx('34 ÷ 2 = 17 cm') + '.'
  ]),
  build: typed({
    pic: circlePic(P8(false)), done: circlePic(P8(true)),
    label: 'Radius of one circle =', post: 'cm', ans: 17,
    fb: v => is(v, 34) ? 'That is how wide one circle is, from edge to edge: its diameter. The radius runs from the centre of the circle to its edge.'
      : is(v, 68) ? '68 cm is as wide as two circles. Find how wide one circle is, and remember that a radius is shorter than a diameter.'
      : is(v, 8.5) ? 'That halves once too often. Find how wide one circle is. Its centre is halfway across it.'
      : is(v, 136) ? 'That is the length of the whole strip. Four circles fit along it: first find how wide one circle is.'
      : is(v, 45.3, 45, 45.33) ? 'That divides by 3. Count the circles along the strip.' : '',
    hint: 'First find how wide one circle is. That is its diameter. Then find its radius.',
    win: 'Each circle is ' + mx('136 ÷ 4 = 34 cm') + ' across, so its radius is ' + mx('34 ÷ 2 = 17 cm') + '.'
  })
}
];

const SECTIONS = [[0, 'Level Check']];
