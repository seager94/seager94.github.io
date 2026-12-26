// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['circumference', 'diameter', 'radius', 'π'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);
// A stacked fraction in text.
const fr = (a, b) => '<span class="pi-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pi-box">' +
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
const whyBox = (pic, width, lines) => '<div class="pi-wy"><div class="pi-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="pi-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- circles, drawn to scale (circlePic, from parts-of-a-circle) ---------- */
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
  const txt = (x, y, anchor, t) => '<text class="pi-l' + (String(t)[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const seg = (cls, a, b) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
  let s = '';
  (o.circles || []).forEach(c => { const a = P(c.c); s += '<circle class="pi-c ' + (c.fill || 'known') + '" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="' + n1(c.r * k) + '"/>'; });
  (o.spokes || []).forEach(l => { s += seg('pi-spoke', P(l.p), P(l.q)); });
  (o.rings || []).forEach(g => {
    // an arrow all the way around, just outside the circle, starting and ending either side of the top
    const c = P(g.c), R = g.r * k + 9, at = deg => [c[0] + R * Math.cos(deg * Math.PI / 180), c[1] - R * Math.sin(deg * Math.PI / 180)];
    const a = at(70), b = at(110), th = 110 * Math.PI / 180, d = [Math.sin(th), Math.cos(th)], w = [-d[1], d[0]];
    s += '<path class="pi-ring" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'A' + n1(R) + ' ' + n1(R) + ' 0 1 1 ' + n1(b[0]) + ' ' + n1(b[1]) + '"/>' +
      '<path class="pi-head" d="M' + n1(b[0] + d[0] * 3) + ' ' + n1(b[1] + d[1] * 3) + 'L' + n1(b[0] - d[0] * 8 + w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 + w[1] * 5) + 'L' + n1(b[0] - d[0] * 8 - w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 - w[1] * 5) + 'z"/>';
    if (g.lab) s += txt(c[0], c[1] - R - (String(g.lab).length > 2 ? 9 : -5), 'middle', g.lab);
  });
  (o.lines || []).forEach(l => {
    const a = P(l.p), b = P(l.q), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    s += seg('pi-ln' + (l.dash ? ' dash' : '') + (l.find ? ' q' : ''), a, b);
    if (l.lab) {
      const t = l.t == null ? 0.5 : l.t, sd = l.side || 1, nx = -d[1] * sd, ny = d[0] * sd;
      s += txt(a[0] + (b[0] - a[0]) * t + nx * 11, a[1] + (b[1] - a[1]) * t + ny * 11 + (ny > 0.5 ? 12 : ny < -0.5 ? -2 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', l.lab);
    }
  });
  (o.measure || []).forEach(m => {
    const a = P(m.p), b = P(m.q);
    s += '<path class="pi-un" d="M' + n1(a[0]) + ' ' + n1(a[1] - 5) + 'v10M' + n1(a[0]) + ' ' + n1(a[1]) + 'H' + n1(b[0]) + 'M' + n1(b[0]) + ' ' + n1(b[1] - 5) + 'v10"/>' + txt((a[0] + b[0]) / 2, a[1] + 19, 'middle', m.lab);
  });
  (o.dots || []).forEach(d => { const a = P(d.at); s += '<circle class="pi-dot" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="3.5"/>' + (d.lab ? txt(a[0] + (d.dx == null ? -9 : d.dx), a[1] + (d.dy == null ? 16 : d.dy), 'middle', d.lab) : ''); });
  (o.labs || []).forEach(l => { const a = P(l.at); s += txt(a[0] + (l.dx || 0), a[1] + (l.dy || 0) + 5.5, l.a || 'middle', l.t); });
  return '<svg class="pi-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A circle') + '">' + s + '</svg>';
}
const circWidth = o => 'width:min(100%,' + (circBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';

// A still circle picture, to scale, as HTML (for cards, bridges and Why? panels).
const circlePic = o => '<div class="pi-pic" style="' + circWidth(o) + '">' + circleSvg(o) + '</div>';

// A circle picture on a card that can be redrawn: update(more) changes the picture.
function makeCircle(host, o) {
  const box = h('<div class="pi-pic"></div>');
  const draw = () => { box.setAttribute('style', circWidth(o)); box.innerHTML = circleSvg(o); };
  draw();
  host.append(box);
  return { update(more2) { o = more(o, more2); draw(); } };
}

/* ---------- the rolling wheel (new in this lesson) ---------- */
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
// rollPic(o, t) is a still picture. makeRoll(host, o, onchange) puts the wheel on a card with a Roll button:
// rolled() is true once a full turn has finished, set(t) jumps to a position, lock() ends rolling.
function rollBox(o) {
  const w = o.w, span = o.span || 4.22, x0 = w / 2 + 8, top = o.dia ? 30 : 8, G = top + w;
  const below = o.marks === false ? (o.under ? 40 : 10) : (o.cap === false && !o.endLab ? 34 : 52);
  return { w, span, x0, top, G, W: x0 + span * w + 8, H: G + below };
}
function rollSvg(o, t) {
  const { w, span, x0, G, W, H } = rollBox(o), r = w / 2, n1 = x => x.toFixed(1), marks = o.marks === false ? -1 : (o.marks || 4);
  const txt = (x, y, anchor, s2, cls) => '<text class="pi-l' + (cls ? ' ' + cls : '') + (String(s2)[0] === '?' ? ' q' : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + s2 + '</text>';
  const cx = x0 + t * Math.PI * w, cy = G - r, th = 2 * Math.PI * t, end = x0 + t * Math.PI * w;
  let s = '';
  for (let i = 0; i < (o.ghosts || 0); i++) s += '<circle class="pi-ghost" cx="' + n1(x0 + (i + 0.5) * w) + '" cy="' + n1(cy) + '" r="' + n1(r - 1) + '"/>';
  s += '<path class="pi-track" d="M' + n1(x0 - r) + ' ' + (G + 3) + 'H' + n1(x0 + span * w) + '"/>';
  for (let i = 0; i <= marks; i++) s += '<path class="pi-track" d="M' + n1(x0 + i * w) + ' ' + (G + 3) + 'v9"/>' + txt(x0 + i * w, G + 28, 'middle', i);
  if (marks >= 0 && o.cap !== false) s += txt(x0 + 1.1 * w, G + 47, 'middle', o.cap || 'wheel-widths', 'sm');
  if (o.beside) {
    const br = o.beside.f * r, bx = x0 + (span - 0.22) * w;
    s += '<circle class="pi-c known" cx="' + n1(bx) + '" cy="' + n1(G + 2 - br) + '" r="' + n1(br) + '"/>';
    o.beside.lab.forEach((line, i, a) => { s += txt(W - 2, G - 2 * br - 8 - (a.length - 1 - i) * 17, 'end', line, 'sm'); });
  }
  if (t > 0) s += '<path class="pi-strip" d="M' + n1(x0) + ' ' + (G + 3) + 'H' + n1(end) + '"/>';
  if (o.wheel !== false) {
    s += '<circle class="pi-c known" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(r) + '"/>';
    for (let j = 0; j < 3; j++) { const a = th + j * Math.PI / 3, dx = -r * Math.sin(a), dy = r * Math.cos(a); s += '<line class="pi-spoke" x1="' + n1(cx - dx) + '" y1="' + n1(cy - dy) + '" x2="' + n1(cx + dx) + '" y2="' + n1(cy + dy) + '"/>'; }
    const mxp = cx - r * Math.sin(th), myp = cy + r * Math.cos(th);
    // the part of the rim that has not touched the track yet: from the point on the track, up the front of the wheel, round to the paint mark
    if (t <= 0) s += '<circle class="pi-rim" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(r) + '"/>';
    else if (t < 1) s += '<path class="pi-rim" d="M' + n1(cx) + ' ' + n1(cy + r) + 'A' + n1(r) + ' ' + n1(r) + ' 0 ' + (1 - t > 0.5 ? 1 : 0) + ' 0 ' + n1(mxp) + ' ' + n1(myp) + '"/>';
    s += '<circle class="pi-dot" cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="3"/><circle class="pi-mark" cx="' + n1(mxp) + '" cy="' + n1(myp) + '" r="4.5"/>';
    if (o.dia) s += '<path class="pi-un" d="M' + n1(cx - r) + ' 15v10M' + n1(cx - r) + ' 20H' + n1(cx + r) + 'M' + n1(cx + r) + ' 15v10"/>' + txt(cx, 13, 'middle', o.dia);
  }
  if (o.endLab && t > 0) s += '<path class="pi-end" d="M' + n1(end) + ' ' + (G + 6) + 'V' + (G + 14) + '"/>' + txt(end, G + 48, 'middle', o.endLab, 'q');
  if (o.under && t > 0) s += '<path class="pi-un" d="M' + n1(x0) + ' ' + (G + 11) + 'v10M' + n1(x0) + ' ' + (G + 16) + 'H' + n1(end) + 'M' + n1(end) + ' ' + (G + 11) + 'v10"/>' + txt((x0 + end) / 2, G + 35, 'middle', o.under);
  const name = o.name || 'A wheel', on = marks >= 0 ? ' on a track marked from 0 to ' + marks + ' in widths of the wheel' : ' on a track';
  const say = o.say || (o.wheel === false ? 'A track marked from 0 to ' + marks + ' in wheel-widths. A blue strip as long as the wheel is around lies along it from the 0 mark. It passes the 3 mark and ends a little after it, well short of the 4 mark'
    : t <= 0 ? name + on + '. It stands at the 0 mark with a blue rim and has not rolled yet'
    : t < 1 ? name + on + ', part of the way through one turn. Its blue rim is being laid along the track as a strip'
    : name + on + '. It has rolled one full turn and its blue rim now lies along the track as a strip from the 0 mark' + (marks >= 0 ? '. The strip passes the 3 mark and ends a little after it, well short of the 4 mark' : ''));
  return '<svg class="pi-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + say + '">' + s + '</svg>';
}
const rollWidth = o => 'width:min(100%,' + (rollBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const rollPic = (o, t) => '<div class="pi-pic" style="' + rollWidth(o) + '">' + rollSvg(o, t == null ? 1 : t) + '</div>';
function makeRoll(host, o, onchange) {
  const wrap = h('<div class="pi-roll"><div class="pi-pic" style="' + rollWidth(o) + '"></div><div class="pi-bar"><button type="button" class="pi-btn">Roll one full turn</button></div></div>');
  const pic = $('.pi-pic', wrap), btn = $('.pi-btn', wrap), bar = $('.pi-bar', wrap);
  let t = 0, done = false, locked = false, raf = 0;
  const draw = () => { pic.innerHTML = rollSvg(o, t); };
  const still = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  function finish() { raf = 0; t = 1; done = true; draw(); btn.disabled = locked; btn.textContent = 'Roll it again'; if (onchange) onchange(); }
  btn.onclick = () => {
    if (locked || raf) return;
    done = false; if (onchange) onchange();
    if (still()) return finish();
    t = 0; draw(); btn.disabled = true;
    const t0 = performance.now(), DUR = 2600;
    const step = now => {
      if (!wrap.isConnected || locked) { raf = 0; return; }       // the card was left while the wheel was rolling
      const u = Math.min(1, (now - t0) / DUR);
      t = u * u * (3 - 2 * u);                                     // starts and stops gently
      if (u < 1) { draw(); raf = requestAnimationFrame(step); } else finish();
    };
    raf = requestAnimationFrame(step);
  };
  draw();
  host.append(wrap);
  return {
    rolled: () => done,
    set(tt) { t = tt; done = tt >= 1; draw(); if (done) btn.textContent = 'Roll it again'; },
    update(more2) { o = more(o, more2); pic.setAttribute('style', rollWidth(o)); draw(); },
    lock() { locked = true; t = 1; done = true; draw(); bar.hidden = true; }
  };
}

/* ---------- other pictures ---------- */
// The table of measurements for card 3. state: 'ask' (the last ratio is a blue ?, the others are empty) or 'done'.
const ROWS = [['Jar lid', '25.0', '8.0'], ['Dinner plate', '65.8', '21.0'], ['Wall clock', '93.9', '30.0']];
const tableHtml = state => '<table class="pi-tbl"><thead><tr><th>Object</th><th>Circumference</th><th>Diameter</th><th>Circumference ÷ diameter</th></tr></thead><tbody>' +
  ROWS.map((r, i) => '<tr><td>' + r[0] + '</td><td>' + r[1] + ' cm</td><td>' + r[2] + ' cm</td>' +
    (state === 'done' ? '<td class="got">3.1</td>' : i === 2 ? '<td class="ask" aria-label="to find">?</td>' : '<td></td>') + '</tr>').join('') +
  '</tbody><caption>Tape-measure readings, made up for this lesson.</caption></table>';

// A number line from 3.12 to 3.145 with π and three of the old values on it (the Why? of card 12).
function nearPi() {
  const X = v => 24 + (v - 3.12) / 0.025 * 270, y = 62, n1 = x => x.toFixed(1);
  const t = (x, yy, a, s2, cls) => '<text class="pi-l' + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + yy + '" text-anchor="' + a + '">' + s2 + '</text>';
  let s = '<path class="pi-track" d="M12 ' + y + 'H306"/>';
  for (let i = 0; i <= 5; i++) { const v = 3.12 + i * 0.005; s += '<path class="pi-track" d="M' + n1(X(v)) + ' ' + y + 'v' + (i % 2 ? 6 : 10) + '"/>' + (i % 2 ? '' : t(X(v), y + 27, 'middle', v.toFixed(2), 'sm')); }
  const p = Math.PI, a = 25 / 8, b = 22 / 7;
  s += '<circle class="pi-dot" cx="' + n1(X(a)) + '" cy="' + y + '" r="4"/>' + t(X(a), y - 12, 'middle', '25/8');
  s += '<path class="pi-end" d="M' + n1(X(p)) + ' ' + (y - 4) + 'V' + (y - 30) + '"/><circle class="pi-mark" cx="' + n1(X(p)) + '" cy="' + y + '" r="4.5"/>' + t(X(p) + 4, y - 36, 'end', 'π and 355/113', 'q');
  s += '<circle class="pi-dot" cx="' + n1(X(b)) + '" cy="' + y + '" r="4"/>' + t(X(b) + 6, y - 10, 'start', '22/7');
  s += '<path class="pi-un" d="M30 ' + (y - 17) + 'H13m5 -4l-5 4l5 4"/>' + t(35, y - 12, 'start', '3', 'sm');
  return '<div class="pi-pic" style="width:min(100%,21rem)"><svg class="pi-svg" viewBox="0 0 330 96" role="img" aria-label="A number line from 3.12 to 3.145. 25 over 8 is at 3.125. π and 355 over 113 are at the same place, a little past 3.14. 22 over 7 is just to the right of them. 3 is off the left end of the line">' + s + '</svg></div>';
}

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1): draws or changes the picture and returns it, label, post, ans, dp: the number of decimal
//      places the prompt asks for (the typed digits must then match), fb(v): feedback for one wrong value,
//      hint: feedback for any other, win, done(pic, p1): changes the picture once the answer is right, recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ans = makeAnswer(ctl, q.label, ctx, q.post);
  const want = q.dp == null ? String(q.ans) : q.ans.toFixed(q.dp);
  return Object.assign({
    pic,
    check() {
      const v = ans.value(), t = ans.text();
      if (q.dp == null ? v === q.ans : t === want) return true;
      ans.mark('bad');
      if (isNaN(v)) return NUM;
      if (v === q.ans) return 'That is the right size. Write it with ' + (q.dp === 1 ? 'one decimal place' : q.dp + ' decimal places') + ', no more and no fewer.';
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { ans.set(want); }
  }, q.recap ? { recap: () => q.recap } : {});
};
const one = r => [{ c: [0, 0], r }];
const C0 = { at: [0, 0] };
const ring = (r, lab) => [{ c: [0, 0], r, lab }];

// the pictures, each drawn to scale from its numbers
const R1 = { w: 62, s: 1.5, name: 'A scooter wheel' };
const R2 = { w: 66, s: 1.5, span: 4.62, name: 'A tractor wheel', beside: { f: 1 / 8, lab: ['scooter', 'wheel'] } };
const ROLL_CH = ['Exactly 2', 'Exactly 3', 'A little more than 3', 'Exactly 4'];
const twoRolls = w => '<div class="pi-two"><div class="pi-one"><p class="pi-cap">Scooter wheel</p>' + rollPic({ w, name: 'The scooter wheel' }) + '</div>' +
  '<div class="pi-one"><p class="pi-cap">Tractor wheel, 8 times as wide</p>' + rollPic({ w, name: 'The tractor wheel' }) + '</div></div>';
const TWO_NOTE = '<p class="pi-note">Each track is marked in widths of its own wheel, so the two pictures are not to the same scale.</p>';
const C5 = q => ({ k: 24, s: 1.4, pad: [q.length > 2 ? 36 : 22, 28, 12, 28], circles: one(2.5), dots: [C0], lines: [more(diameterLine(2.5, 0), { lab: '5 m' })], rings: ring(2.5, q),
  say: 'A round trampoline seen from above. A line across it through the centre is labelled 5 metres. An arrow all the way around its edge is labelled ' + (q === '?' ? 'with a question mark' : q) });
const C6 = q => ({ k: 13, s: 1.4, pad: [q.length > 2 ? 36 : 22, 24, 12, 24], circles: one(4.5), dots: [C0], lines: [more(diameterLine(4.5, 20), { lab: '9 cm', side: -1, t: 0.72 })], rings: ring(4.5, q),
  say: 'A round coaster. A line across it through the centre is labelled 9 centimetres. An arrow all the way around its edge is labelled ' + (q === '?' ? 'with a question mark' : q) });
const C7 = q => ({ k: 10, s: 1.4, pad: [q.length > 2 ? 36 : 22, 24, 12, 24], circles: one(6), dots: [C0], rings: ring(6, q),
  lines: (q === '?' ? [] : [more(diameterLine(6, 30), { lab: '12 cm', dash: true, t: 0.2 })]).concat([more(radiusLine(6, 30), { lab: '6 cm', side: -1 })]),
  say: 'A CD. A line from its centre to its edge is labelled 6 centimetres. ' + (q === '?' ? '' : 'A dashed line right across it through the centre is labelled 12 centimetres. ') + 'An arrow all the way around its edge is labelled ' + (q === '?' ? 'with a question mark' : q) });
const R8 = q => ({ w: 68, s: 1.4, span: 3.72, marks: false, dia: '50 cm', under: q, name: 'A BMX wheel 50 centimetres across',
  say: 'A BMX wheel 50 centimetres across has rolled one full turn along the ground. Its blue rim lies along the ground as a strip, and a measuring line under the strip is labelled ' + (q === '?' ? 'with a question mark' : q) });
const C10 = q => ({ k: 2.7, s: 1.4, pad: [36, 24, 12, 24], circles: one(22.5), dots: [C0], rings: ring(22.5, '141.3 cm'), lines: [more(diameterLine(22.5, 15), { lab: q, dash: true, find: true, side: -1, t: 0.7 })],
  say: 'A circle. An arrow all the way around its edge is labelled 141.3 centimetres. A dashed line across it through the centre is labelled ' + (q === '?' ? 'with a question mark' : q) });
const C11 = q => ({ k: 3.1, s: 1.4, pad: [36, 24, 12, 24], circles: one(19.1), rings: ring(19.1, '120 cm'), lines: [more(diameterLine(19.1, 0), { lab: q, dash: true, find: true, side: -1 })],
  say: 'The trunk of a tree seen from above, as a circle. An arrow all the way around it, where the tape goes, is labelled 120 centimetres. A dashed line across it through the centre is labelled ' + (q === '?' ? 'with a question mark' : q) });
const C13 = labs => ({ k: 13, s: 1.4, pad: [labs ? 36 : 12, labs ? 30 : 12, labs ? 36 : 30, labs ? 30 : 12], view: [-2, 0, 14, 8],
  circles: [{ c: [0, 2], r: 2 }, { c: [10, 4], r: 4, fill: 'second' }], lines: [diameterLine(2, 0, [0, 2]), diameterLine(4, 0, [10, 4])], labs: [{ t: '4 cm', at: [0, 0], dy: labs ? 22 : 14 }, { t: '8 cm', at: [10, 0], dy: labs ? 22 : 14 }],
  rings: labs ? [{ c: [0, 2], r: 2, lab: labs[0] }, { c: [10, 4], r: 4, lab: labs[1] }] : [],
  say: 'Two circles side by side. The yellow circle is 4 centimetres across. The purple circle is 8 centimetres across' + (labs ? '. Their circumferences are labelled ' + labs[0] + ' and ' + labs[1] : '') });
const C14 = q => ({ k: 5.6, s: 1.4, pad: [q.length > 2 ? 36 : 22, 24, 12, 24], circles: one(10), dots: [C0], lines: [more(diameterLine(10, 15), { lab: '20 cm', side: -1, t: 0.72 })], rings: ring(10, q),
  say: 'A circle. A line across it through the centre is labelled 20 centimetres. An arrow all the way around its edge is labelled ' + (q === '?' ? 'with a question mark' : q) });
const C15 = { k: 10, s: 1, pad: [36, 24, 12, 24], circles: one(5), dots: [C0], rings: ring(5, 'π × 10 cm'),
  lines: [more(diameterLine(5, 30), { lab: '10 cm', dash: true, t: 0.2 }), more(radiusLine(5, 30), { lab: '5 cm', side: -1 })],
  say: 'A circle with a radius of 5 centimetres and a dashed diameter of 10 centimetres. Its circumference is labelled π times 10 centimetres' };

// Cards 1 and 2 (part 1): roll the wheel, then say how many wheel-widths it travelled. Check stays off until the
// wheel has made its turn. o: the wheel, q: { fb: [feedback for choices 0, 1 and 3], win, recap }
const rollCard = (o, q) => (stage, ctl, ctx) => {
  let ch = null;
  const ready = () => ctx.touch(!!ch && roll.rolled() && ch.sel().length > 0);
  const roll = makeRoll(stage, o, ready);
  ch = makeChoices(ctl, ROLL_CH, { touch: ready, submit: ctx.submit });
  ch.wrap.classList.add('pi-four');
  return Object.assign({
    roll,
    check() {
      const s = ch.sel()[0];
      if (s === 2) return true;
      ch.mark(s, 'bad');
      return q.fb[s === 3 ? 2 : s];
    },
    win: () => q.win,
    won() { ch.mark(2, 'good'); ch.lock(); roll.lock(); },
    solve() { roll.set(1); ch.set([2]); }
  }, q.recap ? { recap: () => q.recap } : {});
};

const cards = [

/* 1 */ {
  prompt: 'Roll this scooter wheel one full turn. How many wheel-widths does it travel?',
  sub: 'A bike computer counts the turns of a wheel to work out how far you have ridden. The marks on this track are one wheel-width apart.',
  why: () => whyBox(rollPic({ w: 46, wheel: false, ghosts: 3 }), 14.5, [
    'In one full turn every part of the rim touches the track once, so the blue strip is as long as the wheel is around.',
    'Three wheels side by side reach the 3 mark. The strip goes a little further, and stops well short of the 4 mark.'
  ]),
  build: rollCard(R1, {
    fb: ['Look at the blue strip the wheel left on the track. Find the mark where it ends, or the two marks it ends between.',
      'Close. Look carefully at the end of the blue strip. Does it stop exactly on the 3 mark?',
      'The wheel stopped before the 4 mark. Look at where the blue strip ends.'],
    win: 'A little more than 3. One full turn lays the whole rim along the track, and the rim is a little more than 3 wheel-widths long.'
  })
},

/* 2 */ {
  prompt: 'A tractor wheel is 8 times as wide as the scooter wheel. Roll it one full turn. How many of its own widths does it travel?',
  sub: 'The marks on this track are one tractor-wheel width apart. The scooter wheel is drawn at the end of the track, to the same scale.',
  why: () => whyBox(rollPic({ w: 46, wheel: false, ghosts: 3 }), 14.5, [
    'The tractor wheel’s rim is 8 times as long as the scooter wheel’s, so it travels 8 times as far in one turn.',
    'Its width is 8 times as long as well, so the distance is still a little more than 3 of its own widths.'
  ]),
  build: rollCard(R2, {
    fb: ['Look at the blue strip the tractor wheel left on its track. Find the two marks it ends between.',
      'Close. Look carefully at the end of the blue strip. Does it stop exactly on the 3 mark?',
      'The wheel stopped before the 4 mark. Look at where the blue strip ends.'],
    win: 'A little more than 3 again. The tractor wheel travels much further than the scooter wheel, but the distance is measured in its own, much longer, widths.',
    recap: 'In one full turn the tractor wheel also travels a little more than 3 of its own widths.'
  }),
  then: {
    prompt: 'The distance a wheel rolls in one turn is its circumference, and its width is its diameter. For every circle, circumference ÷ diameter is:',
    why: () => whyBox(twoRolls(40), 13.5, [
      'Each wheel rolled a little more than 3 of its own widths, so for each wheel circumference ÷ diameter is a little more than 3.',
      'A larger circle has a longer circumference and a longer diameter, and the two grow together. Dividing one by the other gives the same number every time.'
    ]),
    build(stage, ctl, ctx) {
      stage.replaceChildren(h(twoRolls(44)), h(TWO_NOTE));
      const ch = makeChoices(ctl, ['larger for larger circles', 'the same number', 'smaller for larger circles'], ctx);
      ch.wrap.classList.add('pi-three');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 1) return true;
          ch.mark(s, 'bad');
          if (s === 0) return 'The tractor wheel’s circumference is much longer, but so is its diameter. Compare where the two blue strips end, each on its own track.';
          return 'A larger wheel has a longer diameter, but it also rolls further in one turn. Compare where the two blue strips end, each on its own track.';
        },
        win: () => 'The same number. Both wheels rolled a little more than 3 of their own widths, so circumference ÷ diameter did not change with the size of the wheel.',
        won() { ch.mark(1, 'good'); ch.lock(); },
        solve() { ch.set([1]); }
      };
    }
  }
},

/* 3 */ {
  prompt: 'Ben measured three round objects. Work out circumference ÷ diameter for the wall clock, to one decimal place.',
  why: () => whyBox(tableHtml('done'), 24, [
    'Wall clock: ' + mx('93.9 ÷ 30.0 = 3.13') + ', which is 3.1 to one decimal place.',
    'Jar lid: ' + mx('25.0 ÷ 8.0 = 3.125') + '. Dinner plate: ' + mx('65.8 ÷ 21.0 = 3.133…') + ' Both are 3.1 to one decimal place too. Three sizes, and the same ratio each time.'
  ]),
  build: typed({
    draw: stage => { const box = h('<div class="pi-pic">' + tableHtml('ask') + '</div>'); stage.append(box); return box; },
    label: 'Circumference ÷ diameter =', ans: 3.1, dp: 1,
    fb: v => is(v, 3.13) ? 'That is the division to two decimal places. Round it to one decimal place.'
      : is(v, 3) ? 'That is the whole-number part. Keep one decimal place.'
      : is(v, 3.2) ? 'Check the rounding. Look at the second decimal place: is it 5 or more?'
      : is(v, 3.14) ? 'You may have met that number before. Here, use Ben’s measurements for the clock: divide its circumference by its diameter, and round to one decimal place.'
      : is(v, 0.3, 0.32, 0.31) ? 'That is diameter ÷ circumference. Divide the other way round: the circumference by the diameter.'
      : is(v, 63.9) ? 'That subtracts. The question asks how many times the diameter fits into the circumference, so divide.'
      : is(v, 123.9) ? 'That adds the two measurements. Divide the circumference by the diameter.'
      : is(v, 2817) ? 'That multiplies the two measurements. Divide the circumference by the diameter.'
      : is(v, 3.125, 3.133) || is(v, 3.12) ? 'Use the wall clock’s row: its circumference divided by its diameter, to one decimal place.' : '',
    hint: 'Use the wall clock’s row. Divide its circumference by its diameter, then round to one decimal place.',
    win: mx('93.9 ÷ 30.0 = 3.13') + ', which is 3.1 to one decimal place. The lid and the plate give 3.1 as well.',
    done: box => { box.innerHTML = tableHtml('done'); }
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'For every circle, circumference ÷ diameter is the same number. It is called <b>π</b> (“pi”), and it is about 3.14.',
  sub: 'The decimal for π goes on for ever: 3.14159… Any wheel rolls π of its own widths in one full turn.',
  show(stage) { stage.append(h(rollPic({ w: 58, s: 1.4, endLab: 'π ≈ 3.14', say: 'A wheel has rolled one full turn along a track marked in wheel-widths. The blue strip it left ends a little after the 3 mark, at a point labelled π, about 3.14' }))); }
},

/* 5 */ {
  prompt: 'A round trampoline is 5 m across. Without working it out exactly, about how long is its circumference?',
  why: () => whyBox(circlePic(more(C5('about 15.7 m'), { k: 18, s: 1 })), 10, [
    'The circumference is π diameters long, and π is a little more than 3.',
    mx('3 × 5 = 15 m') + ', so the circumference is a little more than 15 m. With π ≈ 3.14 it is ' + mx('3.14 × 5 = 15.7 m') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeCircle(stage, C5('?'));
    const ch = makeChoices(ctl, ['About 10 m', 'About 15 m', 'About 20 m'], ctx);
    ch.wrap.classList.add('pi-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return '10 m is ' + mx('2 × 5') + ': across the trampoline and back. The wheels rolled further than 2 of their own widths in one turn. About how many was it?';
        return '20 m is ' + mx('4 × 5') + '. The wheels stopped well short of 4 of their own widths in one turn. About how many was it?';
      },
      win: () => 'About 15 m. The circumference is π diameters, and π is a little more than 3, so it is a little more than ' + mx('3 × 5 = 15 m') + '.',
      won() { ch.mark(1, 'good'); ch.lock(); pic.update(C5('about 15.7 m')); },
      solve() { ch.set([1]); }
    };
  }
},

/* 6 */ {
  prompt: 'A round drink coaster has a diameter of 9 cm. What is its circumference, to one decimal place?',
  sub: 'Use π ≈ 3.14.',
  why: () => whyBox(circlePic(more(C6('28.3 cm'), { k: 10, s: 1 })), 9.5, [
    'The circumference is π diameters long, so multiply the diameter by π.',
    mx('3.14 × 9 = 28.26') + ', which is 28.3 cm to one decimal place. That is a little more than ' + mx('3 × 9 = 27') + ', as it should be.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C6('?')),
    label: 'Circumference =', post: 'cm', ans: 28.3, dp: 1,
    fb: v => is(v, 28.26, 28.27) ? 'That is the multiplication. Now round it to one decimal place.'
      : is(v, 28) ? 'That is rounded to a whole number. Keep one decimal place.'
      : is(v, 28.2) ? 'Check the rounding. Look at the second decimal place before you drop it: is it 5 or more?'
      : is(v, 27) ? mx('3 × 9') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 14.1, 14.13, 14.2) ? 'That uses 4.5 cm, half of the diameter. π multiplies the whole diameter, and 9 cm is the diameter.'
      : is(v, 56.5, 56.52) ? 'That doubles the 9 cm first. Doubling turns a radius into a diameter, and 9 cm is already the diameter.'
      : is(v, 12.1, 12.14) ? 'That adds 3.14 to the diameter. The circumference is about 3.14 diameters laid end to end, so multiply.'
      : is(v, 2.9, 2.87) ? 'That divides. Dividing by π goes back from a circumference to a diameter. Here you have the diameter.'
      : is(v, 9) ? 'That is the diameter, straight across. The circumference goes all the way around, which is further.' : '',
    hint: 'The circumference is π diameters long. Work out ' + mx('3.14 × 9') + ', then round to one decimal place.',
    win: mx('3.14 × 9 = 28.26') + ', which is 28.3 cm to one decimal place.',
    done: pic => pic.update(C6('28.3 cm'))
  })
},

/* 7 */ {
  prompt: 'A CD has a radius of 6 cm. What is its circumference, to one decimal place?',
  sub: 'Use π ≈ 3.14.',
  why: () => whyBox(circlePic(more(C7('37.7 cm'), { k: 8.5, s: 1 })), 10, [
    'π multiplies the diameter, so find the diameter first: ' + mx('2 × 6 = 12 cm') + '.',
    mx('3.14 × 12 = 37.68') + ', which is 37.7 cm to one decimal place. ' + mx('3.14 × 6') + ' gives only 18.84 cm: less than 2 diameters, which is too short to go around.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C7('?')),
    label: 'Circumference =', post: 'cm', ans: 37.7, dp: 1,
    fb: v => is(v, 18.8, 18.84, 18.85, 18.9) ? 'That is ' + mx('π × 6') + ', and 6 cm is the radius. π multiplies the diameter. How far is it all the way across the CD?'
      : is(v, 12) ? 'That is the diameter. Now multiply it by π.'
      : is(v, 36) ? 'If you worked out ' + mx('3 × 12') + ', that is a good estimate, but use 3.14. If you worked out ' + mx('6 × 6') + ', remember that the circumference is π × the diameter.'
      : is(v, 15.1, 15.14) ? 'That adds 3.14 to the diameter. The circumference is about 3.14 diameters laid end to end, so multiply.'
      : is(v, 37.68, 37.69) ? 'That is the multiplication. Now round it to one decimal place.'
      : is(v, 38) ? 'That is rounded to a whole number. Keep one decimal place.'
      : is(v, 37.6) ? 'Check the rounding. Look at the second decimal place before you drop it: is it 5 or more?'
      : is(v, 75.4, 75.36) ? 'That doubles twice. Double the radius once to get the diameter, then multiply by π.'
      : is(v, 113, 113.04, 113.1) ? 'That is ' + mx('π × 6 × 6') + '. The circumference is π multiplied by the diameter, and nothing else.'
      : is(v, 6) ? 'That is the radius, from the centre to the edge. The circumference goes all the way around.' : '',
    hint: 'π multiplies the diameter. Find the diameter of the CD from its radius first, then multiply by 3.14.',
    win: 'The diameter is ' + mx('2 × 6 = 12 cm') + ', so the circumference is ' + mx('3.14 × 12 = 37.68') + ', which is 37.7 cm to one decimal place.',
    done: pic => pic.update(C7('37.7 cm'))
  })
},

/* 8 */ {
  prompt: 'A BMX wheel has a diameter of 50 cm. How far does the bike move forward in one full turn of the wheel, to the nearest centimetre?',
  sub: 'Use π ≈ 3.14.',
  why: () => whyBox(rollPic(more(R8('157 cm'), { w: 52, s: 1 })), 13, [
    'In one full turn the wheel lays its whole rim along the ground, so the bike moves forward by the circumference of the wheel.',
    mx('3.14 × 50 = 157 cm') + '.'
  ]),
  build: typed({
    draw: stage => { const box = h(rollPic(R8('?'))); stage.append(box); return box; },
    label: 'Distance in one turn =', post: 'cm', ans: 157,
    fb: v => is(v, 50) ? 'That is one wheel-width. In one full turn the whole rim is laid along the ground, and the rim is longer than the wheel is wide.'
      : is(v, 78.5, 78, 79) ? 'That is ' + mx('π × 25') + ', using the radius. The strip is π wheel-widths long, and the wheel is 50 cm wide.'
      : is(v, 150) ? mx('3 × 50') + ' is a good estimate, but π is a little more than 3. Use 3.14.'
      : is(v, 314) ? 'That doubles the 50 cm first. Doubling turns a radius into a diameter, and 50 cm is already the diameter.'
      : is(v, 157.1, 157.08) ? 'Round to the nearest centimetre.'
      : is(v, 53, 53.14) ? 'That adds 3.14 to the diameter. The strip is about 3.14 wheel-widths long, so multiply.'
      : is(v, 100) ? 'That is 2 wheel-widths, and 50 cm is already the diameter. The wheels you rolled went further than 2 of their own widths in one turn.'
      : is(v, 16, 15.9, 15.92) ? 'That divides. Dividing by π goes back from a circumference to a diameter. Here you have the diameter.' : '',
    hint: 'In one full turn the wheel lays its circumference along the ground. Work out π × the diameter.',
    win: 'In one turn the bike moves forward by the circumference of the wheel: ' + mx('3.14 × 50 = 157 cm') + '.',
    done: box => { box.innerHTML = $('svg', h(rollPic(R8('157 cm')))).outerHTML; },
    recap: 'One full turn of the 50 cm wheel moves the bike forward 157 cm.'
  }),
  then: {
    prompt: 'On the way to the shops the wheel makes 300 full turns. How far is that, to the nearest metre?',
    why: () => whyBox(rollPic(more(R8('157 cm'), { w: 52, s: 1 })), 13, [
      'Each turn moves the bike 157 cm, so 300 turns move it ' + mx('300 × 157 = 47,100 cm') + '.',
      'There are 100 cm in 1 m: ' + mx('47,100 ÷ 100 = 471 m') + '.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Distance in 300 turns =', post: 'm', ans: 471,
      fb: v => is(v, 47100) ? 'That is the distance in centimetres. Change it to metres: there are 100 cm in 1 m.'
        : is(v, 471.2, 471.24) ? 'Round to the nearest metre.'
        : is(v, 157) ? 'That is one turn, in centimetres. The wheel makes 300 turns, and the answer is in metres.'
        : is(v, 4710) ? 'That divides by 10. There are 100 cm in 1 m.'
        : is(v, 4.71, 47.1) ? 'Check the change to metres. First find the distance in centimetres, then divide by the number of centimetres in 1 m.'
        : is(v, 1.57) ? 'That is one turn, changed to metres. The wheel makes 300 turns.'
        : is(v, 457) ? 'That adds 300 and 157. Each of the 300 turns moves the bike 157 cm, so multiply.'
        : is(v, 15700) ? 'That is 100 turns, in centimetres. The wheel makes 300 turns, and the answer is in metres.'
        : is(v, 15000, 150) ? 'Use the 157 cm for one turn, not the 50 cm width of the wheel.' : '',
      hint: 'Each turn moves the bike 157 cm. Find the distance for 300 turns in centimetres, then change it to metres.',
      win: mx('300 × 157 = 47,100 cm') + ', and ' + mx('47,100 ÷ 100 = 471 m') + '.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Circumference = π × diameter</b>. From a radius, double it first to find the diameter.',
  sub: 'With π ≈ 3.14, a circle 2 cm across is about 6.28 cm around.',
  show(stage) {
    stage.append(h(circlePic({ k: 20, s: 1.4, pad: [36, 62, 14, 62], circles: one(3), dots: [C0], rings: ring(3, 'circumference = π × diameter'),
      lines: [more(diameterLine(3, 15), { lab: 'diameter', side: -1, t: 0.5 }), more(radiusLine(3, 250), { lab: 'radius', dash: true, side: -1 })],
      say: 'A circle with a diameter and a dashed radius marked. An arrow all the way around its edge is labelled circumference equals π times diameter' })));
  }
},

/* 10 */ {
  prompt: 'The circumference of this circle is 141.3 cm. What is its diameter, to the nearest centimetre?',
  sub: 'Use π ≈ 3.14.',
  why: () => whyBox(circlePic(more(C10('45 cm'), { k: 2.2, s: 1 })), 10, [
    'Circumference = π × diameter, so ' + mx('141.3 = 3.14 × diameter') + '. Dividing undoes multiplying.',
    mx('141.3 ÷ 3.14 = 45 cm') + '. Check: ' + mx('3.14 × 45 = 141.3') + '.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C10('?')),
    label: 'Diameter =', post: 'cm', ans: 45,
    fb: v => is(v, 443.7, 443.68, 444, 443) ? 'That multiplies by π, which gives a length longer than the circumference. A diameter is shorter: about 3 of them fit around the circle. Which operation undoes multiplying by π?'
      : is(v, 22.5, 22, 23) ? 'That is the radius. The question asks for the diameter, the whole way across.'
      : is(v, 70.65, 70, 71, 70.7) ? 'That halves the circumference. About 3.14 diameters fit around a circle, not 2.'
      : is(v, 47.1, 47) ? 'Dividing by 3 gives a good estimate, but π is a little more than 3. Divide by 3.14.'
      : is(v, 138.16, 138, 138.2) ? 'That subtracts 3.14. The circumference is 3.14 times the diameter, so which operation goes back to the diameter?'
      : is(v, 44.98, 44.97, 44.9, 45.02) ? 'That is the division. Round it to the nearest centimetre.'
      : is(v, 90) ? 'That doubles the diameter. Dividing the circumference by π gives the diameter straight away.'
      : is(v, 141.3, 141) ? 'That is the circumference, the distance around. The diameter is the distance straight across, and it is shorter.' : '',
    hint: 'Circumference = π × diameter, so ' + mx('141.3 = 3.14 × diameter') + '. Which operation finds the missing number?',
    win: mx('141.3 ÷ 3.14 = 45 cm') + '. Dividing by π undoes multiplying by π.',
    done: pic => pic.update(C10('45 cm'))
  })
},

/* 11 */ {
  prompt: 'Mia wraps a tape measure once around a tree trunk and reads 120 cm. About how wide is the trunk, to the nearest centimetre?',
  sub: 'Use π ≈ 3.14.',
  why: () => whyBox(circlePic(more(C11('about 38 cm'), { k: 3.1, s: 1 })), 10.5, [
    'The tape goes around the trunk, so 120 cm is its circumference. The width of the trunk is its diameter.',
    mx('120 ÷ 3.14 = 38.2…') + ', so the trunk is about 38 cm wide. Mia found the width without cutting the tree down.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C11('?')),
    label: 'Width of the trunk ≈', post: 'cm', ans: 38,
    fb: v => is(v, 376.8, 377, 376) ? 'That multiplies by π, which makes the trunk wider than the tape is long. The width is a diameter, and the tape gave the circumference. Which operation goes from a circumference back to a diameter?'
      : is(v, 19, 19.1) ? 'That is the radius of the trunk, from its centre to the bark. The width is the whole way across.'
      : is(v, 60) ? 'That halves the 120 cm. About 3.14 diameters fit around a circle, not 2.'
      : is(v, 40) ? 'Dividing by 3 gives a good estimate, but π is a little more than 3. Divide by 3.14.'
      : is(v, 38.2, 38.22, 38.21, 38.217) ? 'That is the division. Round it to the nearest centimetre.'
      : is(v, 39) ? 'Check the rounding. Look at the first decimal place of your division: is it 5 or more?'
      : is(v, 117, 116.86, 116.9) ? 'That subtracts 3.14. The circumference is 3.14 times the diameter, so which operation goes back to the diameter?'
      : is(v, 76) ? 'That doubles the width. Dividing the circumference by π gives the diameter, which is the width, straight away.'
      : is(v, 120) ? 'That is the distance around the trunk. The width is the distance straight across, which is shorter.' : '',
    hint: 'The tape gives the circumference, and the width of the trunk is its diameter. Circumference = π × diameter: which operation goes back?',
    win: mx('120 ÷ 3.14 = 38.2…') + ', so the trunk is about 38 cm wide. The tape gave the circumference, and dividing by π gave the diameter.',
    done: pic => pic.update(C11('about 38 cm'))
  })
},

/* 12 */ {
  prompt: 'π = 3.1415926… Long before calculators, people used these values for π. Which one is closest to π?',
  why: () => whyBox(nearPi(), 21, [
    '25/8 is a Babylonian value. Archimedes (Greece, about 250 BCE) showed that π lies between 223/71 and 22/7. Aryabhata (India, 499 CE) used 3.1416.',
    '355/113 is from Zu Chongzhi (China, 5th century CE). On this line it sits on top of π: the two agree for six decimal places.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('3'), mx(fr(25, 8) + ' = 3.125'), mx(fr(355, 113) + ' ≈ 3.1415929'), mx(fr(22, 7) + ' ≈ 3.1429')], ctx);
    ch.wrap.classList.add('pi-four');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Write 3 as 3.0000 under 3.1415926. They differ in the first decimal place. Look for a value that matches π for more places.';
        if (s === 1) return '3.125 matches π for one decimal place (3.1) and then differs. Look for a value that matches π for more places.';
        return '3.1429 matches π for two decimal places (3.14), then it has a 2 where π has a 1. One of the other values matches π for more places.';
      },
      win: () => mx(fr(355, 113)) + ' matches π for six decimal places: 3.141592. Zu Chongzhi found it in China in the 5th century CE.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 13 */ {
  prompt: 'The yellow circle has a diameter of 4 cm. The purple circle has a diameter of 8 cm. How does the purple circle’s circumference compare with the yellow circle’s?',
  why: () => whyBox(circlePic(more(C13(['12.56 cm', '25.12 cm']), { k: 9, s: 1 })), 12, [
    'Yellow: ' + mx('3.14 × 4 = 12.56 cm') + '. Purple: ' + mx('3.14 × 8 = 25.12 cm') + '.',
    mx('25.12 = 2 × 12.56') + '. Every circumference is the same number, π, times its diameter, so doubling the diameter doubles the circumference.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeCircle(stage, C13());
    const ch = makeChoices(ctl, ['It is 2 cm longer', 'It is twice as long', 'It is 4 times as long'], ctx);
    ch.wrap.classList.add('pi-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Compare the two diameters first: how many times does 4 cm fit into 8 cm? Each circumference is π × its diameter. Try it with π ≈ 3.14 for both circles.';
        return 'Each circumference is π × its diameter. Work out ' + mx('3.14 × 4') + ' and ' + mx('3.14 × 8') + ', then compare them.';
      },
      win: () => 'Twice as long. 8 cm is twice 4 cm, and each circumference is π × its diameter, so doubling the diameter doubles the circumference.',
      won() { ch.mark(1, 'good'); ch.lock(); pic.update(C13(['12.56 cm', '25.12 cm'])); },
      solve() { ch.set([1]); }
    };
  }
},

/* 14 */ {
  prompt: 'This circle has a diameter of 20 cm. Which of these are correct ways to give its circumference? Choose all that apply.',
  sub: '20π means 20 × π. A decimal answer is rounded to one decimal place.',
  why: () => whyBox(circlePic(more(C14('20π cm'), { k: 4.6, s: 1 })), 9.5, [
    'Circumference = π × diameter = ' + mx('π × 20') + ', written 20π cm. Nothing has been rounded, so it is exact.',
    'With π ≈ 3.14, ' + mx('3.14 × 20 = 62.8 cm') + ', correct to one decimal place. 60 cm is only an estimate, and 628 cm has the decimal point in the wrong place.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeCircle(stage, C14('?'));
    const ch = makeChoices(ctl, [mx('60 cm'), mx('62.8 cm'), mx('20π cm'), mx('628 cm')], ctx, true);
    ch.wrap.classList.add('pi-four');
    return {
      check() {
        const s = ch.sel(), has = i => s.includes(i);
        if (s.length === 2 && has(1) && has(2)) return true;
        if (has(3)) { ch.mark(3, 'bad'); return '628 cm is more than 30 times the diameter. A circumference is only a little more than 3 diameters. Check where the decimal point goes in ' + mx('3.14 × 20') + '.'; }
        if (has(0)) { ch.mark(0, 'bad'); return '60 cm is ' + mx('3 × 20') + ', a quick estimate. π is a little more than 3. Is the real circumference 60 cm, or longer?'; }
        if (!has(2)) return 'There is one more. Look again at each of the others: is any of them exact?';
        return 'There is one more. Work out ' + mx('3.14 × 20') + '.';
      },
      win: () => '62.8 cm and 20π cm. 20π cm is exact, and 62.8 cm is the same length rounded to one decimal place.',
      won() { ch.mark(1, 'good'); ch.mark(2, 'good'); ch.lock(); pic.update(C14('20π cm')); },
      solve() { ch.set([1, 2]); }
    };
  }
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(circlePic(C15), 10, [
    'π is circumference ÷ diameter, and it is the same number for every circle: about 3.14, a bit more than 3.',
    'π multiplies the diameter. A radius of 5 cm gives a diameter of ' + mx('2 × 5 = 10 cm') + ', so the circumference is ' + mx('π × 10 cm') + ', about 31.4 cm.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“π is larger for larger circles.”', agree: false,
        hint: 'Think of the scooter wheel and the tractor wheel. Where did each blue strip end on its own track?', why: 'π is circumference ÷ diameter, and it is the same number, about 3.14, for every circle.' },
      { who: who[1], say: '“The circumference is always a bit more than 3 times the diameter.”', agree: true,
        hint: 'π is about 3.14. How does that compare with 3?', why: 'Circumference = π × diameter, and π ≈ 3.14 is a bit more than 3.' },
      { who: who[2], say: '“With a radius of 5 cm, the circumference is π × 5 cm.”', agree: false,
        hint: 'π multiplies the diameter. Cam has the radius. How wide is the circle?', why: 'The diameter is ' + mx('2 × 5 = 10 cm') + ', so the circumference is ' + mx('π × 10 cm') + ', about 31.4 cm.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. π is the same for every circle, and it multiplies the diameter, not the radius.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'A little more than three'], [4, 'C = π × d'], [9, 'Working backwards and looking back']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Every circle is π diameters around.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + circleSvg(more({ k: 4, pad: [10, 10, 10, 10], circles: one(5), say: '' }, o)) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art({ rings: ring(5), lines: [diameterLine(5, 0)] }) + '<span>Circumference ÷ diameter is the same for every circle: π, about 3.14.</span></li>' +
    '<li>' + art({ rings: ring(5) }) + '<span>Circumference = π × diameter.</span></li>' +
    '<li>' + art({ dots: [C0], lines: [more(diameterLine(5, 30), { dash: true }), radiusLine(5, 30)] }) + '<span>From a radius, double it first.</span></li>' +
    '<li>' + art({ lines: [more(diameterLine(5, 0), { find: true })] }) + '<span>To go back from a circumference to a diameter, divide by π.</span></li></ul>'));
}
