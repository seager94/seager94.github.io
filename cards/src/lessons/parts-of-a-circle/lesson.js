// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['radius', 'diameter', 'circumference'];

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

// A typed number. post: the unit shown after the box. A decimal is read as well, so that it gets feedback and not
// "type a number"; a typed $, comma or space is ignored.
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

// Match each word to one of a set of letters on the card's picture (after makeMatch in factorised-form).
// words: the items; letters: the options; want: the index of the right letter for each word.
function makeMatch(host, words, letters, want, ctx) {
  const pick = words.map(() => null);
  let locked = false;
  const wrap = h('<div class="pc-match"></div>');
  const rows = words.map((w, i) => {
    const row = h('<div class="pc-mr"><span class="pc-mw">' + w + '</span><div class="pc-mo" role="group" aria-label="The letter for ' + w + '">' +
      letters.map(l => '<button type="button" class="pc-opt" aria-pressed="false">' + l + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('.pc-opt')];
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    wrap.append(row);
    return { row, btns };
  });
  function paint(i) {
    rows[i].btns.forEach((b, k) => b.setAttribute('aria-pressed', pick[i] === k));
    rows[i].row.classList.remove('bad', 'good');
  }
  host.append(wrap);
  return {
    picks: () => pick.slice(),
    wrong: () => words.map((w, i) => pick[i] !== want[i] ? i : -1).filter(i => i >= 0),
    bad: i => rows[i].row.classList.add('bad'),
    lock() { locked = true; rows.forEach((r, i) => { paint(i); r.row.classList.add('good'); r.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { words.forEach((w, i) => { pick[i] = want[i]; paint(i); }); }
  };
}

// Put tiles in order (after makeOrder in backtracking, without its flowchart). Tap a tile to put it in the next
// empty place; tap a placed tile to send it back. names: the tiles; ends: the words at each end of the row.
// order() is the list of tile numbers placed so far (null for an empty place).
function makeOrder(host, names, ends, ctx) {
  const put = names.map(() => null);
  let locked = false;
  const wrap = h('<div class="pc-order"><div class="pc-slots"><span class="pc-end">' + ends[0] + '</span>' + names.map((_, k) => '<span class="pc-slot" data-k="' + k + '"></span>').join('') +
    '<span class="pc-end">' + ends[1] + '</span></div><div class="pc-tray"></div></div>');
  const slots = [...wrap.querySelectorAll('.pc-slot')], tray = $('.pc-tray', wrap);
  const btns = names.map((n, i) => {
    const b = h('<button type="button" class="pc-tile">' + n + '</button>');
    b.onclick = () => { const k = put.indexOf(null); if (!locked && k >= 0) { put[k] = i; draw(); } };
    tray.append(b);
    return b;
  });
  function draw() {
    slots.forEach((s, k) => {
      s.replaceChildren(); s.classList.remove('bad', 'good');
      if (put[k] == null) return;
      const b = h('<button type="button" class="pc-tile" aria-label="' + names[put[k]] + ', in place ' + (k + 1) + '. Tap to take it out">' + names[put[k]] + '</button>');
      b.disabled = locked;
      b.onclick = () => { if (locked) return; put[k] = null; draw(); };
      s.append(b);
    });
    btns.forEach((b, i) => { b.disabled = locked || put.includes(i); });
    ctx.touch(put.every(p => p != null));
  }
  draw();
  host.append(wrap);
  return {
    order: () => put.slice(),
    mark: (k, c) => slots[k].classList.add(c),
    set(a) { a.forEach((i, k) => { put[k] = i; }); draw(); },
    lock() { locked = true; draw(); slots.forEach(s => s.classList.add('good')); }
  };
}

/* ---------- circles, drawn to scale ---------- */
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
  const txt = (x, y, anchor, t, cls) => '<text class="pc-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const seg = (cls, a, b, extra) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"' + (extra || '') + '/>';
  const on = key => o.sel != null && o.sel === key;
  let s = '', hits = '';
  (o.rects || []).forEach(r => { const a = P([r.x, r.y + r.h]); s += '<rect class="pc-rect" x="' + n1(a[0]) + '" y="' + n1(a[1]) + '" width="' + n1(r.w * k) + '" height="' + n1(r.h * k) + '"/>'; });
  (o.circles || []).forEach(c => { const a = P(c.c); s += '<circle class="pc-c ' + (c.fill || 'known') + '" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="' + n1(c.r * k) + '"/>'; });
  (o.spokes || []).forEach(l => { s += seg('pc-spoke', P(l.p), P(l.q)); });
  if (o.ring) {
    // an arrow all the way around, just outside the circle, starting and ending either side of the top
    const c = P(o.ring.c), R = o.ring.r * k + 9, at = deg => [c[0] + R * Math.cos(deg * Math.PI / 180), c[1] - R * Math.sin(deg * Math.PI / 180)];
    const a = at(70), b = at(110), th = 110 * Math.PI / 180, d = [Math.sin(th), Math.cos(th)], w = [-d[1], d[0]];
    s += '<path class="pc-ring" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'A' + n1(R) + ' ' + n1(R) + ' 0 1 1 ' + n1(b[0]) + ' ' + n1(b[1]) + '"/>' +
      '<path class="pc-head" d="M' + n1(b[0] + d[0] * 3) + ' ' + n1(b[1] + d[1] * 3) + 'L' + n1(b[0] - d[0] * 8 + w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 + w[1] * 5) + 'L' + n1(b[0] - d[0] * 8 - w[0] * 5) + ' ' + n1(b[1] - d[1] * 8 - w[1] * 5) + 'z"/>';
    if (o.ring.lab) s += txt(c[0], c[1] - R - (String(o.ring.lab).length > 2 ? 9 : -5), 'middle', o.ring.lab);
  }
  (o.lines || []).forEach(l => {
    const a = P(l.p), b = P(l.q), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    s += seg('pc-ln' + (l.dash ? ' dash' : '') + (l.find ? ' q' : '') + (on(l.key) ? ' sel' : ''), a, b);
    if (l.lab) {
      const t = l.t == null ? 0.5 : l.t, sd = l.side || 1, nx = -d[1] * sd, ny = d[0] * sd;
      s += txt(a[0] + (b[0] - a[0]) * t + nx * 11, a[1] + (b[1] - a[1]) * t + ny * 11 + (ny > 0.5 ? 12 : ny < -0.5 ? -2 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', l.lab, on(l.key) ? 'sel' : '');
    }
    if (l.end) s += txt(b[0] + d[0] * 13, b[1] + d[1] * 13 + 5.5, 'middle', l.end);
    if (live && o.tap === 'lines') {
      const m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      hits += seg('pc-hit', m(0.2), m(0.84), ' data-k="' + l.key + '" tabindex="0" role="button" aria-pressed="' + on(l.key) + '" aria-label="' + (l.name || 'A line') + '"');
    }
  });
  (o.measure || []).forEach(m => {
    const a = P(m.p), b = P(m.q);
    s += '<path class="pc-un" d="M' + n1(a[0]) + ' ' + n1(a[1] - 5) + 'v10M' + n1(a[0]) + ' ' + n1(a[1]) + 'H' + n1(b[0]) + 'M' + n1(b[0]) + ' ' + n1(b[1] - 5) + 'v10"/>' + txt((a[0] + b[0]) / 2, a[1] + 19, 'middle', m.lab);
  });
  (o.dots || []).forEach(d => { const a = P(d.at); s += '<circle class="pc-dot" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="3.5"/>' + (d.lab ? txt(a[0] + (d.dx == null ? -9 : d.dx), a[1] + (d.dy == null ? 16 : d.dy), 'middle', d.lab) : ''); });
  (o.pts || []).forEach(p => {
    const a = P(p.at), out = Math.hypot(p.at[0], p.at[1]) || 1;
    s += '<circle class="pc-pt' + (on(p.key) ? ' sel' : '') + '" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="' + (on(p.key) ? 8 : 6) + '"/>' +
      txt(a[0] + p.at[0] / out * 19, a[1] - p.at[1] / out * 19 + 5.5, 'middle', p.lab, on(p.key) ? 'sel' : '');
    if (live && o.tap === 'pts') hits += '<circle class="pc-hit pt" cx="' + n1(a[0]) + '" cy="' + n1(a[1]) + '" r="17" data-k="' + p.key + '" tabindex="0" role="button" aria-pressed="' + on(p.key) + '" aria-label="' + (p.name || 'Point ' + p.lab) + '"/>';
  });
  (o.labs || []).forEach(l => { const a = P(l.at); s += txt(a[0] + (l.dx || 0), a[1] + (l.dy || 0) + 5.5, l.a || 'middle', l.t); });
  return '<svg class="pc-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A circle') + '">' + s + hits + '</svg>';
}
const circWidth = o => 'width:min(100%,' + (circBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + circBox(o).W.toFixed(0);

// A still circle picture, to scale, as HTML (for cards, bridges, Why? panels and rows of pictures).
const circlePic = o => '<div class="pc-pic" style="' + circWidth(o) + '">' + circleSvg(o, false) + '</div>';

// A circle picture on a card that can be redrawn. With o.tap the student taps a line or a point: sel() is its key.
// update(more) changes the picture, set(key) chooses, mark('bad' or 'good') colours the choice, lock() ends tapping.
function makeCircle(host, o, onchange) {
  const box = h('<div class="pc-pic" style="' + circWidth(o) + '"></div>');
  let locked = false;
  const draw = focus => {
    box.setAttribute('style', circWidth(o)); box.innerHTML = circleSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.pc-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  };
  const tap = (key, byKey) => { if (locked || key == null) return; o = more(o, { sel: key }); box.classList.remove('bad', 'good'); draw(byKey ? key : null); if (onchange) onchange(); };
  box.addEventListener('click', e => { const el = e.target.closest('.pc-hit'); if (el) tap(el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.pc-hit');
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

// A compass. The student sets the radius: drag the pencil point along the ruler, use the arrow keys on it, or use
// the buttons. The circle through every point at that distance from the centre O is drawn as the pencil moves.
// o: { r: the radius to start with, max: the longest radius (the ruler runs from 0 to max), k: pixels to a unit,
//      unit: 'cm', across: a label for a dashed line right across the circle (drawn once the radius is locked),
//      s: scale on the page }
// ctx.touch(true) is called when the radius changes. r() is the radius; set(r), update(more) and lock() change it.
function compassSvg(o, live) {
  const k = o.k, m = o.max, pad = 14, W = 2 * m * k + 2 * pad, C = pad + m * k, n1 = x => x.toFixed(1);
  let s = '<circle class="pc-c known" cx="' + C + '" cy="' + C + '" r="' + o.r * k + '"/>';
  if (o.across) {
    const a = pol(o.r * k, 125), b = pol(o.r * k, 305);
    s += '<line class="pc-ln dash" x1="' + n1(C + a[0]) + '" y1="' + n1(C - a[1]) + '" x2="' + n1(C + b[0]) + '" y2="' + n1(C - b[1]) + '"/>' +
      '<text class="pc-l' + (o.across[0] === '?' ? ' q' : '') + '" x="' + n1(C + a[0] / 2 + 12) + '" y="' + n1(C - a[1] / 2 + 2) + '" text-anchor="start">' + o.across + '</text>';
  }
  s += '<line class="pc-rule" x1="' + C + '" y1="' + C + '" x2="' + (C + m * k) + '" y2="' + C + '"/>';
  for (let i = 0; i <= m; i++) s += '<path class="pc-rule" d="M' + (C + i * k) + ' ' + C + 'v7"/><text class="pc-tick" x="' + (C + i * k) + '" y="' + (C + 22) + '" text-anchor="middle">' + i + '</text>';
  s += '<text class="pc-tick" x="' + (C + m * k) + '" y="' + (C + 38) + '" text-anchor="middle">' + (o.unit || 'cm') + '</text>';
  s += '<line class="pc-arm" x1="' + C + '" y1="' + C + '" x2="' + (C + o.r * k) + '" y2="' + C + '"/><circle class="pc-dot" cx="' + C + '" cy="' + C + '" r="3.5"/><text class="pc-l" x="' + (C - 10) + '" y="' + (C - 7) + '" text-anchor="middle">O</text>';
  if (!o.across) s += '<circle class="pc-knob" cx="' + (C + o.r * k) + '" cy="' + C + '" r="8"/>';
  if (live) s += '<circle class="pc-grab" cx="' + (C + o.r * k) + '" cy="' + C + '" r="17" tabindex="0" role="slider" aria-label="Pencil point: its distance from the centre, in centimetres" aria-valuemin="1" aria-valuemax="' + m + '" aria-valuenow="' + o.r + '"/>';
  return '<svg class="pc-svg" viewBox="0 0 ' + W + ' ' + W + '" role="' + (live ? 'group' : 'img') + '" aria-label="A compass with its point at the centre O and its pencil ' + o.r + ' centimetres away along a ruler. It has drawn a circle through every point ' + o.r + ' centimetres from O' + (o.across ? '. A dashed line crosses the circle through the centre, labelled ' + (o.across[0] === '?' ? 'with a question mark' : o.across) : '') + '">' + s + '</svg>';
}
const compassWidth = o => 'width:min(100%,' + ((2 * o.max * o.k + 28) / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const compassPic = o => '<div class="pc-pic" style="' + compassWidth(o) + '">' + compassSvg(o, false) + '</div>';
function makeCompass(host, o, ctx) {
  o = Object.assign({ unit: 'cm' }, o);
  const wrap = h('<div class="pc-compass"><div class="pc-pic" style="' + compassWidth(o) + '"></div><div class="pc-bar"><button type="button" class="pc-btn" data-d="-1" aria-label="Make the radius 1 centimetre shorter">− 1 cm</button>' +
    '<button type="button" class="pc-btn" data-d="1" aria-label="Make the radius 1 centimetre longer">+ 1 cm</button></div></div>');
  const pic = $('.pc-pic', wrap), steps = [...wrap.querySelectorAll('.pc-btn')], bar = $('.pc-bar', wrap);
  let locked = false, drag = false;
  function draw(focus) {
    pic.innerHTML = compassSvg(o, !locked);
    steps.forEach(b => { b.disabled = locked || (+b.dataset.d < 0 ? o.r <= 1 : o.r >= o.max); });
    bar.hidden = locked;
    if (focus) { const g = $('.pc-grab', pic); if (g) g.focus({ preventScroll: true }); }
  }
  function go(r, focus) {
    r = Math.max(1, Math.min(o.max, Math.round(r)));
    if (locked || r === o.r) return;
    o.r = r; draw(focus);
    if (ctx) ctx.touch(true);
  }
  steps.forEach(b => { b.onclick = () => go(o.r + +b.dataset.d); });
  pic.addEventListener('pointerdown', e => { if (locked || !e.target.closest('.pc-grab')) return; drag = true; try { pic.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
  pic.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = $('svg', pic).getBoundingClientRect(), W = 2 * o.max * o.k + 28;
    go(((e.clientX - r.left) / r.width * W - 14 - o.max * o.k) / o.k);
  });
  const drop = () => { drag = false; };
  pic.addEventListener('pointerup', drop); pic.addEventListener('pointercancel', drop);
  pic.addEventListener('keydown', e => {
    if (!e.target.closest('.pc-grab') || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault(); go(o.r + (e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1), true);
  });
  draw();
  host.append(wrap);
  return {
    r: () => o.r,
    set(r) { o.r = r; draw(); },
    update(more2) { Object.assign(o, more2); draw(); },
    lock() { locked = true; draw(); }
  };
}

// A line across a circle that the student slides from one edge, through the centre, to the other edge. Its length
// is written above it, to one decimal place, and changes as it moves. The slider only moves the line, so it does
// not turn Check on.
// o: { r: the radius, k: pixels to a unit, at: where the line starts (how far it is from the centre: below 0 is to
//      the left), step: how far one step of the slider moves it, unit: 'cm', s: scale on the page }
// chordScene(o, d) is the picture with the line d from the centre, for circlePic. at() is where the line is now.
const chordLen = (r, d) => 2 * Math.sqrt(r * r - d * d);
function chordScene(o, d) {
  const hl = chordLen(o.r, d) / 2, len = (2 * hl).toFixed(1) + ' ' + (o.unit || 'cm');
  return { k: o.k, s: o.s, pad: [30, 26, 12, 26], circles: [{ c: [0, 0], r: o.r }], lines: [{ key: 'ln', p: [d, -hl], q: [d, hl] }],
    dots: [{ at: [0, 0], lab: 'O', dx: 0, dy: 19 }], labs: [{ t: len, at: [d, o.r], dy: -17 }],
    say: 'A circle with centre O. A line across it, ' + (d === 0 ? 'through the centre' : Math.abs(d) + ' ' + (o.unit || 'cm') + ' to the ' + (d < 0 ? 'left' : 'right') + ' of the centre') + ', is ' + len + ' long' };
}
function makeChord(host, o, ctx) {
  const lim = o.r - o.step, n = Math.round(2 * lim / o.step);
  let d = o.at == null ? -lim : o.at;
  const wrap = h('<div class="pc-chord"><div class="pc-pic" style="' + circWidth(chordScene(o, d)) + '"></div><div class="slider pc-sl"><span class="end">Left edge</span>' +
    '<input type="range" min="0" max="' + n + '" step="1" aria-label="Slide the line across the circle"><span class="end">Right edge</span></div></div>');
  const pic = $('.pc-pic', wrap), inp = $('input', wrap);
  const place = v => { d = Math.round((-lim + v * o.step) * 100) / 100; inp.value = v; inp.style.setProperty('--fill', (v / n * 100) + '%'); inp.setAttribute('aria-valuetext', chordScene(o, d).labs[0].t); pic.innerHTML = circleSvg(chordScene(o, d), false); };
  inp.addEventListener('input', () => place(+inp.value));
  place(Math.round((d + lim) / o.step));
  host.append(wrap);
  return { at: () => d, set: dd => place(Math.round((dd + lim) / o.step)), lock() { inp.disabled = true; } };
}

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1): draws or changes the picture and returns it, label, post, ans, fb(v): feedback for one wrong
//      value, hint: feedback for any other, win, done(pic, p1): changes the picture once the answer is right, recap }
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
const row = pics => '<div class="pc-row">' + pics.join('') + '</div>';
const O = { at: [0, 0], lab: 'O' };
const one = r => [{ c: [0, 0], r }];

// the pictures, each drawn to scale from its numbers
const FIVE = [['A', 5, 25], ['B', 5, 100], ['C', 5, 165], ['D', 3.8, 235], ['E', 5, 300]];
const C1 = { k: 22, s: 1.1, view: [-6, -6, 6, 6], pad: [6, 6, 6, 6], dots: [O], pts: FIVE.map((p, i) => ({ key: String(i), at: pol(p[1], p[2]), lab: p[0] })),
  say: 'A centre marked O and five points around it, labelled A to E. Four of them are the same distance from O. Point D, at the lower left, is closer to O' };
const C1B = { circles: [{ c: [0, 0], r: 5, fill: 'plain' }], spokes: FIVE.map(p => ({ p: [0, 0], q: pol(p[1], p[2]) })),
  say: 'A circle with centre O that passes through points A, B, C and E. Point D is inside the circle, closer to O' };
const C2 = { r: 1, max: 6, k: 20, s: 1.05 };
const L3 = [more(radiusLine(5, 20), { key: 'rad', name: 'A line from the centre to the edge, on the right' }),
  more(diameterLine(5, 135), { key: 'dia', name: 'A line from edge to edge that passes through the centre' }),
  more(acrossLine(5, 215, 3.2), { key: 'acr', name: 'A line from edge to edge at the lower left, which misses the centre' })];
const C3 = { k: 22, s: 1.1, circles: one(5), lines: L3, dots: [more(O, { dx: 2, dy: 19 })],
  say: 'A circle with its centre marked O and three lines: one from the centre to the edge, one from edge to edge through the centre, and one from edge to edge that misses the centre' };
const C4 = { k: 20, s: 1.1, pad: [36, 22, 22, 22], circles: one(5), ring: { c: [0, 0], r: 5, lab: 'circumference' }, dots: [more(O, { lab: 'centre', dx: -24, dy: 19 })],
  lines: [more(radiusLine(5, 55), { lab: 'radius', side: -1 }), more(diameterLine(5, -20), { lab: 'diameter', t: 0.7 })],
  say: 'A circle with its parts named: the centre, a radius from the centre to the edge, a diameter from edge to edge through the centre, and the circumference, shown by an arrow all the way around the edge' };
const C5 = { k: 14, s: 1.15, circles: one(7), dots: [more(O, { dx: -10, dy: 6 })], lines: [more(radiusLine(7, 30), { lab: '7 cm', side: -1 })],
  say: 'A circle with centre O. A line from the centre to the edge is labelled 7 centimetres' };
const C5B = { lines: [more(diameterLine(7, 30), { lab: '14 cm', dash: true, t: 0.22 }), more(radiusLine(7, 30), { lab: '7 cm', side: -1 })],
  say: 'The circle with its 7 centimetre radius and a dashed diameter of 14 centimetres' };
const C6 = { k: 11, s: 1.15, circles: one(9), dots: [more(O, { dx: 4, dy: 19 })], lines: [more(diameterLine(9, 20), { lab: '18 cm', side: -1, t: 0.72 })],
  say: 'A circle with centre O. A line from edge to edge through the centre is labelled 18 centimetres' };
const C6B = { lines: [more(diameterLine(9, 20), { lab: '18 cm', side: -1, t: 0.72 }), more(radiusLine(9, 285), { lab: '9 cm', dash: true })],
  say: 'The circle with its 18 centimetre diameter and a dashed radius of 9 centimetres' };
const C7 = { k: 22, s: 1.1, pad: [14, 26, 26, 26], circles: one(5), dots: [more(O, { dx: -13, dy: 15 })],
  lines: [more(acrossLine(5, 90, 1.2), { key: 0, end: 'A' }), more(acrossLine(5, 215, 3.6), { key: 1, end: 'B' }), more(diameterLine(5, -60), { key: 2, end: 'C' })],
  say: 'A circle with its centre marked O and three lines from edge to edge. Line A is level and passes a little above the centre. Line B is short and at the lower left. Line C slopes and passes through the centre' };
const SQ8 = { k: 14, s: 1.15, pad: [12, 12, 30, 12], rects: [{ x: -6, y: -6, w: 12, h: 12 }], circles: one(6), dots: [more(O, { dx: -10, dy: -8 })], measure: [{ p: [-6, -6.55], q: [6, -6.55], lab: '12 cm' }],
  say: 'A circle that just fits inside a square with sides of 12 centimetres. The circle touches all four sides of the square' };
const SQ8B = { lines: [more(diameterLine(6, 0), { lab: '12 cm', dash: true, side: -1, t: 0.75 })], say: 'The circle in its square. A dashed diameter of 12 centimetres runs from one side of the square to the other' };
const SQ8C = { lines: [more(diameterLine(6, 0), { dash: true }), more(radiusLine(6, 0), { lab: '6 cm', side: -1 })], say: 'The circle in its square, with a radius of 6 centimetres' };
const C9 = { r: 5, k: 20, s: 1.05, step: 0.5, unit: 'cm' };
const C10 = { k: 20, s: 1.1, pad: [14, 14, 14, 14], circles: one(5), dots: [O],
  lines: [more(radiusLine(5, 115), { lab: '5 cm', t: 0.6 }), more(radiusLine(5, 40), { lab: '5 cm', t: 0.65 }), more(diameterLine(5, -30), { lab: '10 cm', t: 0.25 })],
  say: 'A circle with two radii, each 5 centimetres, and a diameter of 10 centimetres' };
// The distance is labelled on a measuring line under the circles: a label on the dashed line itself sits on the
// point where the two outlines touch.
const C11 = q => ({ k: 6, s: 1.1, pad: [12, 12, 34, 12], circles: [{ c: [-11, 0], r: 11 }, { c: [11, 0], r: 11 }], dots: [{ at: [-11, 0] }, { at: [11, 0] }],
  lines: [{ p: [-11, 0], q: [-11 + pol(11, 125)[0], pol(11, 125)[1]], lab: '11 cm' }, { p: [11, 0], q: [11 + pol(11, 55)[0], pol(11, 55)[1]], lab: '11 cm', side: -1 },
    { p: [-11, 0], q: [11, 0], dash: true, find: true }],
  measure: [{ p: [-11, -13], q: [11, -13], lab: q }],
  say: 'Two circles of the same size that touch at one point. A radius of 11 centimetres is marked in each. A dashed line joins the two centres. A measuring line under the circles, from one centre to the other, is labelled ' + (q === '?' ? 'with a question mark' : q) });
const SPOKES = [0, 45, 90, 135, 180, 225, 270, 315];
const C12 = q => ({ k: 3, s: 1.15, pad: [12, 12, 34, 12], circles: [{ c: [0, 0], r: 33, fill: 'plain' }], dots: [{ at: [0, 0] }], spokes: SPOKES.filter(a => a !== 45).map(a => radiusLine(33, a)),
  lines: [more(radiusLine(33, 45), { lab: q, find: true, t: 0.55 })], measure: [{ p: [-33, -36], q: [33, -36], lab: '66 cm' }],
  say: 'A bike wheel with eight spokes from its centre to its rim. A measuring line under the wheel shows that it is 66 centimetres across. One spoke is labelled ' + (q === '?' ? 'with a question mark' : q) });
const C13 = { k: 10, s: 1.1, pad: [12, 12, 30, 12], rects: [{ x: 0, y: 0, w: 30, h: 10 }], circles: [5, 15, 25].map(x => ({ c: [x, 5], r: 5 })), dots: [5, 15, 25].map(x => ({ at: [x, 5] })), measure: [{ p: [0, -0.8], q: [30, -0.8], lab: '30 cm' }],
  say: 'A box seen from above, 30 centimetres long, with three round tins of the same size side by side. The tins touch each other and the ends of the box' };
const C13B = { lines: [{ p: [0, 5], q: [10, 5], dash: true, lab: '10 cm', side: -1, t: 0.3 }, { p: [15, 5], q: [20, 5], lab: '5 cm', side: -1 }],
  say: 'The three tins in their box. The first tin is 10 centimetres across, and a radius of 5 centimetres is marked on the second' };
const LETTERS = ['P', 'Q', 'R', 'S'], WORDS = ['Centre', 'Radius', 'Diameter', 'Circumference'], WANT = [1, 3, 0, 2];
const C14 = { k: 17, s: 1.1, pad: [30, 22, 22, 22], circles: one(5), ring: { c: [0, 0], r: 5, lab: 'R' }, dots: [{ at: [0, 0], lab: 'Q', dx: -11, dy: 17 }],
  lines: [more(diameterLine(5, -25), { lab: 'P', t: 0.25 }), more(radiusLine(5, 70), { lab: 'S', side: -1 })],
  say: 'A circle with four parts marked. P is a line from edge to edge through the middle. Q is the point in the middle. R is an arrow all the way around the edge. S is a line from the middle to the edge' };
const C15 = { k: 17, s: 1.1, pad: [34, 22, 22, 22], circles: one(5), ring: { c: [0, 0], r: 5, lab: 'circumference' }, dots: [{ at: [0, 0] }],
  lines: [more(radiusLine(5, 60), { lab: 'radius', side: -1 }), more(diameterLine(5, -15), { lab: 'diameter', t: 0.7 })],
  say: 'A circle with a radius, a diameter and its circumference marked' };
const ORDER = ['Diameter', 'Circumference', 'Radius'], RIGHT = [2, 0, 1];

const cards = [

/* 1 */ {
  prompt: 'A circle with its centre at O passes through four of these five points. Tap the point that is not on the circle.',
  sub: 'A sprinkler throws water the same distance in every direction, so the edge of the wet patch it leaves is a circle.',
  why: () => whyBox(circlePic(more(C1, more(C1B, { k: 15, s: 1, sel: '3' }))), 12, [
    'A circle is every point at the same distance from its centre. A, B, C and E are all the same distance from O.',
    'D is closer to O than the others, so the circle through the other four passes outside it.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeCircle(stage, more(C1, { tap: 'pts' }), () => ctx.touch(true));
    return {
      check() {
        const s = pic.sel();
        if (s === '3') return true;
        pic.mark('bad');
        return 'Point ' + FIVE[+s][0] + ' is on the circle. Compare how far each point is from O: four of the distances are the same, and one is different.';
      },
      win: () => 'Point D. It is closer to O than the other four. A circle is every point at the same distance from its centre.',
      won() { pic.update(C1B); pic.mark('good'); pic.lock(); },
      solve() { pic.set('3'); pic.mark(''); }
    };
  }
},

/* 2 */ {
  prompt: 'The point of this compass is at O. Move the pencil to draw a circle with a radius of 4 cm.',
  sub: 'Drag the blue pencil point along the ruler, or use the buttons.',
  why: () => whyBox(compassPic(more(C2, { r: 4, k: 16, s: 1 })), 13, [
    'The radius is the distance from the centre to the edge of the circle. With the pencil 4 cm from O, every point it draws is 4 cm from O.',
    'With the pencil 2 cm from O, the circle would be only 4 cm wide.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeCompass(stage, C2, ctx);
    return {
      pic,
      check() {
        const r = pic.r();
        if (r === 4) return true;
        if (r === 2) return 'That circle is 4 cm wide, from edge to edge. The radius is measured from the centre O to the edge.';
        return 'The pencil is ' + r + ' cm from O, so every point of this circle is ' + r + ' cm from O. The radius is that distance: make it ' + (r < 4 ? 'longer' : 'shorter') + '.';
      },
      win: () => 'The pencil is 4 cm from O, so every point of the circle is 4 cm from the centre. That distance is the radius.',
      won() { pic.lock(); },
      solve() { pic.set(4); },
      recap: () => 'A circle with a radius of 4 cm: every point on it is 4 cm from O.'
    };
  },
  then: {
    prompt: 'The dashed line crosses your circle through its centre, where the circle is widest. How long is the dashed line?',
    why: () => whyBox(compassPic(more(C2, { r: 4, k: 16, s: 1, across: '8 cm' })), 13, [
      'From O it is 4 cm to the edge in one direction, and 4 cm to the edge in the opposite direction.',
      'So the line across, through the centre, is ' + mx('4 + 4 = 8 cm') + ': twice the radius.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.set(4); p1.pic.lock(); p1.pic.update({ across: '?' }); return p1.pic; },
      label: 'Length of the dashed line =', post: 'cm', ans: 8,
      fb: v => v === 4 ? 'That is the distance from O to the edge, on one side only. The dashed line goes from edge to edge.'
        : v === 16 || v === 12 ? 'That is too long. From O it is 4 cm to the edge on one side, and the same on the other side.'
        : v === 2 ? 'That halves the 4 cm. The dashed line is longer than the radius: it passes O and carries on to the far edge.'
        : v === 6 ? 'The ruler stops at 6 cm, but the circle does not reach that far. Its edge is 4 cm from O on each side.' : '',
      hint: 'From O it is 4 cm to the edge on one side. How far is it from O to the edge on the opposite side?',
      win: mx('4 + 4 = 8 cm') + '. The line across a circle through its centre is twice the radius.',
      done: pic => pic.update({ across: '8 cm' })
    })
  }
},

/* 3 */ {
  prompt: 'Three lines are drawn on this circle, and its centre is marked O. Tap the radius.',
  sub: 'Tap a line. You can change your mind before you check.',
  why: () => whyBox(circlePic(more(C3, { k: 15, s: 1, sel: 'rad' })), 11, [
    'A radius runs from the centre to the edge. Only the blue line starts at O and stops at the edge.',
    'The other two lines run from edge to edge. One of them passes through the centre and the other misses it.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeCircle(stage, more(C3, { tap: 'lines' }), () => ctx.touch(true));
    return {
      check() {
        const s = pic.sel();
        if (s === 'rad') return true;
        pic.mark('bad');
        if (s === 'dia') return 'That line passes through the centre and carries on to the far edge. A radius stops at the centre.';
        return 'That line runs from edge to edge and misses the centre. A radius starts at the centre.';
      },
      win: () => 'This line runs from the centre to the edge, so it is a radius. The other two lines run from edge to edge.',
      won() { pic.mark('good'); pic.lock(); },
      solve() { pic.set('rad'); pic.mark(''); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>radius</b> runs from the centre to the edge. A <b>diameter</b> runs from edge to edge through the centre. The <b>circumference</b> is the distance around.',
  sub: 'A circle is every point at the same distance from its centre, and that distance is the radius.',
  show(stage) { stage.append(h(circlePic(C4))); }
},

/* 5 */ {
  prompt: 'The radius of this circle is 7 cm. What is its diameter?',
  why: () => whyBox(circlePic(more(C5, more(C5B, { k: 10, s: 1 }))), 11, [
    'A diameter goes from edge to edge through the centre: one radius to reach the centre, and one more to reach the far edge.',
    mx('2 × 7 = 14 cm') + '.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C5),
    label: 'Diameter =', post: 'cm', ans: 14,
    fb: v => v === 7 ? 'That is the radius, from the centre to the edge. The diameter goes all the way across, through the centre.'
      : v === 3.5 ? 'That halves the radius. The diameter is the longer of the two: it reaches from edge to edge.'
      : v === 21 || v === 28 ? 'That is too many radii. Start at one edge and go through the centre to the other edge: how many radii is that?'
      : v === 49 ? '49 is ' + mx('7 × 7') + '. Start at one edge and go through the centre to the other edge: how many radii is that?' : '',
    hint: 'A diameter goes from edge to edge through the centre. How many radii is that?',
    win: mx('2 × 7 = 14 cm') + '. The diameter is two radii, end to end.',
    done: pic => pic.update(C5B)
  })
},

/* 6 */ {
  prompt: 'The diameter of this circle is 18 cm. What is its radius?',
  why: () => whyBox(circlePic(more(C6, more(C6B, { k: 8, s: 1 }))), 11, [
    'The centre is halfway along a diameter, so the radius is half of the diameter.',
    mx('18 ÷ 2 = 9 cm') + '. Doubling gives 36 cm, which is longer than the whole circle is wide.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C6),
    label: 'Radius =', post: 'cm', ans: 9,
    fb: v => v === 36 ? 'That doubles. Doubling a radius gives a diameter. Here the diameter is given, and the radius is the shorter of the two. Could a line from the centre to the edge be longer than the whole circle is wide?'
      : v === 18 ? 'That is the diameter, the whole way across. The radius stops at the centre.'
      : v === 4.5 ? 'That halves twice. The centre is halfway along the diameter, so one halving reaches it.'
      : v === 6 ? 'That is a third of the diameter. Where along the diameter is the centre?' : '',
    hint: 'The radius goes from the centre to the edge. How far along the diameter is the centre?',
    win: mx('18 ÷ 2 = 9 cm') + '. The radius is half of the diameter.',
    done: pic => pic.update(C6B)
  })
},

/* 7 */ {
  prompt: 'Three lines cross this circle from edge to edge. Its centre is marked O. Which line is a diameter?',
  why: () => whyBox(circlePic(more(C7, { k: 15, s: 1, sel: 2 })), 11, [
    'A diameter runs from edge to edge through the centre. Only line C passes through O.',
    'Lines A and B also run from edge to edge, but they miss the centre, so they are shorter than a diameter.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeCircle(stage, C7);
    const ch = makeChoices(ctl, ['Line A', 'Line B', 'Line C'], ctx);
    ch.wrap.classList.add('pc-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Line A is level and it is close to the middle, but look at O. Line A does not pass through the centre, so it is not a diameter.';
        return 'Line B runs from edge to edge, but it does not pass through the centre, so it is not a diameter.';
      },
      win: () => 'Line C. It is the only line that passes through the centre. A line from edge to edge is a diameter only when it goes through the centre.',
      won() { ch.mark(2, 'good'); ch.lock(); pic.update({ sel: 2 }); },
      solve() { ch.set([2]); }
    };
  }
},

/* 8 */ {
  prompt: 'A circle just fits inside a square with sides of 12 cm. What is the diameter of the circle?',
  why: () => whyBox(circlePic(more(SQ8, more(SQ8B, { k: 10, s: 1 }))), 10, [
    'The circle touches the left side and the right side of the square. A line between those two points passes through the centre, so it is a diameter.',
    'That line is as long as a side of the square: 12 cm.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, SQ8),
    label: 'Diameter =', post: 'cm', ans: 12,
    fb: v => v === 6 ? 'That is from the centre to one side of the square. A diameter goes from edge to edge, through the centre.'
      : v === 24 ? 'That is two sides of the square. The circle is only as wide as the square is.'
      : v === 48 ? 'That is the distance around the square. How wide is the circle, from the left side of the square to the right side?'
      : v === 144 ? 'That is the area of the square. How wide is the circle, from the left side of the square to the right side?' : '',
    hint: 'The circle touches the left side of the square and the right side. How far apart are those two sides?',
    win: 'The circle is exactly as wide as the square, so its diameter is 12 cm.',
    done: pic => pic.update(SQ8B),
    recap: 'A circle that just fits in a 12 cm square has a diameter of 12 cm.'
  }),
  then: {
    prompt: 'What is the radius of the circle?',
    why: () => whyBox(circlePic(more(SQ8, more(SQ8C, { k: 10, s: 1 }))), 10, [
      'The radius is half of the diameter: ' + mx('12 ÷ 2 = 6 cm') + '.',
      'The centre of the circle is also the centre of the square, 6 cm from each side.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Radius =', post: 'cm', ans: 6,
      fb: v => v === 12 ? 'That is the diameter, the whole way across. The radius stops at the centre.'
        : v === 24 ? 'That doubles. Doubling a radius gives a diameter. Here you have the diameter, and the radius is the shorter of the two.'
        : v === 3 ? 'That halves twice. The centre is halfway along the diameter, so one halving reaches it.' : '',
      hint: 'The radius goes from the centre to the edge. How far along the 12 cm diameter is the centre?',
      win: mx('12 ÷ 2 = 6 cm') + '. The radius is half of the diameter.',
      done: pic => pic.update(SQ8C)
    })
  }
},

/* 9 */ {
  prompt: 'Slide the line across the circle and watch its length. When is the line longest?',
  why: () => whyBox(row([-4, 0, 3].map(d => circlePic(chordScene(more(C9, { k: 11, s: 1 }), d)))), 24, [
    'Near the edge the line is short. It is 6.0 cm long when it is 4 cm from the centre, and it grows to 10.0 cm when it passes through O.',
    'Through the centre the line is a diameter, twice the 5 cm radius. Past the centre it gets shorter again (8.0 cm in the third picture), so a diameter is the longest line across a circle.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeChord(stage, C9, ctx);
    const ch = makeChoices(ctl, ['When it is near the edge', 'When it passes through the centre', 'It is the same length everywhere'], ctx);
    ch.wrap.classList.add('pc-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Slide the line right to one edge and read its length. Then slide it to the centre and read its length again.';
        return 'Slide the line from one edge to the other and watch the number above it. Does the number stay the same?';
      },
      win: () => 'When it passes through the centre. There the line is a diameter, 10.0 cm long, and no line across this circle is longer.',
      won() { ch.mark(1, 'good'); ch.lock(); pic.set(0); pic.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Diameter = 2 × radius</b>, and <b>radius = diameter ÷ 2</b>.',
  sub: 'Every radius of one circle is the same length. A diameter is two of them in a straight line, and it is the longest line across the circle.',
  show(stage) { stage.append(h(circlePic(C10))); }
},

/* 11 */ {
  prompt: 'Two circles, each with a radius of 11 cm, just touch. How far apart are their centres?',
  why: () => whyBox(circlePic(more(C11('22 cm'), { k: 4.5, s: 1 })), 14, [
    'The line between the centres passes through the point where the circles touch. Each part of it runs from a centre to an edge, so each part is a radius.',
    mx('11 + 11 = 22 cm') + '.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C11('?')),
    label: 'Distance between the centres =', post: 'cm', ans: 22,
    fb: v => v === 11 ? 'That is from one centre to the point where the circles touch. Carry on to the other centre.'
      : v === 44 ? 'That is the whole way across both circles, from the far edge of one to the far edge of the other. Measure from centre to centre.'
      : v === 5.5 ? 'That halves the radius. The line between the centres is longer than one radius: it runs from one centre to the touching point, and on to the other centre.'
      : v === 33 ? 'That is three radii. Follow the dashed line: from one centre to the point where the circles touch, then on to the other centre.' : '',
    hint: 'The dashed line passes through the point where the circles touch. What is each part of it: from a centre to an edge?',
    win: mx('11 + 11 = 22 cm') + ': one radius of each circle.',
    done: pic => pic.update(C11('22 cm'))
  })
},

/* 12 */ {
  prompt: 'A bike wheel has a diameter of 66 cm. A spoke runs from the centre of the wheel to the rim. How long is a spoke?',
  why: () => whyBox(circlePic(more(C12('33 cm'), { k: 2.2, s: 1 })), 11, [
    'A spoke runs from the centre to the rim, so it is a radius of the wheel.',
    'The radius is half of the diameter: ' + mx('66 ÷ 2 = 33 cm') + '.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C12('?')),
    label: 'Length of a spoke =', post: 'cm', ans: 33,
    fb: v => v === 66 ? 'That is the whole way across the wheel. A spoke stops at the centre.'
      : v === 132 ? 'That doubles. A spoke is shorter than the wheel is wide: it runs only from the centre to the rim.'
      : v === 16.5 ? 'That halves twice. The centre is halfway across the wheel, so one halving reaches it.'
      : v === 22 ? 'That is a third of the way across. Where is the centre of the wheel, along a line right across it?' : '',
    hint: 'A spoke runs from the centre to the rim. Which part of a circle is that, and how does it compare with the diameter?',
    win: mx('66 ÷ 2 = 33 cm') + '. A spoke is a radius of the wheel, half of its diameter.',
    done: pic => pic.update(C12('33 cm'))
  })
},

/* 13 */ {
  prompt: 'Three tins of the same size sit side by side in a box and just fit along it. The box is 30 cm long. What is the radius of one tin?',
  sub: 'The picture shows the box from above.',
  why: () => whyBox(circlePic(more(C13, more(C13B, { k: 9, s: 1 }))), 19, [
    'Three tins fill the 30 cm, so each tin is ' + mx('30 ÷ 3 = 10 cm') + ' across. That is its diameter.',
    'The radius is half of the diameter: ' + mx('10 ÷ 2 = 5 cm') + '.'
  ]),
  build: typed({
    draw: stage => makeCircle(stage, C13),
    label: 'Radius of one tin =', post: 'cm', ans: 5,
    fb: v => v === 10 ? 'That is how wide one tin is, from edge to edge: its diameter. The radius runs from the centre of the tin to its edge.'
      : v === 15 ? 'That is ' + mx('30 ÷ 2') + '. There are three tins along the box: first find how wide one tin is.'
      : v === 2.5 ? 'That halves twice. Find how wide one tin is. Its centre is halfway across it.'
      : v === 20 ? 'That is two tins. Find how wide one tin is, then think about where its centre is.'
      : v === 30 ? 'That is the length of the whole box. Three tins fit along it: first find how wide one tin is.' : '',
    hint: 'First find how wide one tin is. That is its diameter. Then find its radius.',
    win: 'Each tin is ' + mx('30 ÷ 3 = 10 cm') + ' across, so its radius is ' + mx('10 ÷ 2 = 5 cm') + '.',
    done: pic => pic.update(C13B)
  })
},

/* 14 */ {
  prompt: 'Four parts of this circle are marked with letters. Match each word to its letter.',
  why: () => whyBox(circlePic(more(C14, { k: 14, s: 1 })), 11, [
    'Q is the centre. S runs from the centre to the edge, so it is a radius. P runs from edge to edge through the centre, so it is a diameter.',
    'R goes all the way around the edge: the circumference.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(circlePic(C14)));
    const mt = makeMatch(ctl, WORDS, LETTERS, WANT, ctx);
    return {
      check() {
        const wrong = mt.wrong(), p = mt.picks();
        if (!wrong.length) return true;
        wrong.forEach(mt.bad);
        if (p[1] === 0 && p[2] === 3) return 'The radius and the diameter are the wrong way round. One of the two lines stops at the centre and the other carries on to the far edge. Which is which?';
        if (wrong.includes(3)) return 'Look again at the circumference. It is the distance all the way around the circle.';
        if (wrong.includes(0)) return 'Look again at the centre. It is the single point in the middle, the same distance from every part of the edge.';
        return 'Look again at ' + andList(wrong.map(i => 'the ' + WORDS[i].toLowerCase())) + '. A radius stops at the centre. A diameter passes through it and reaches the far edge.';
      },
      win: () => 'Centre Q, radius S, diameter P and circumference R.',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* 15 */ {
  prompt: 'Put these in order from shortest to longest for one circle: its circumference, its radius and its diameter.',
  sub: 'Tap a name to put it in the next empty place. Tap it again to take it out.',
  why: () => whyBox(circlePic(more(C15, { k: 12, s: 1 })), 11, [
    'The diameter is two radii, so it is longer than the radius.',
    'The circumference goes around the circle. From one end of a diameter to the other, going around the edge is longer than going straight across, and the circumference is the whole way around.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(circlePic(C15)));
    const od = makeOrder(ctl, ORDER, ['Shortest', 'Longest'], ctx);
    return {
      check() {
        const a = od.order();
        if (a.every((v, k) => v === RIGHT[k])) return true;
        a.forEach((v, k) => { if (v !== RIGHT[k]) od.mark(k, 'bad'); });
        if (a[2] !== RIGHT[2]) return 'Look at the circumference. It goes all the way around the circle. To get from one end of a diameter to the other, is it further to go straight across or around the edge?';
        return 'The circumference is in the right place. Now compare the other two: which one stops at the centre, and which one carries on to the far edge?';
      },
      win: () => 'Radius, diameter, circumference. The diameter is two radii, and the way around a circle is longer than the way straight across.',
      won() { od.lock(); },
      solve() { od.set(RIGHT); }
    };
  }
},

/* 16 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(circlePic(more(C7, { k: 15, s: 1, sel: 2 })), 11, [
    'A line from one side of a circle to the other is a diameter only when it passes through the centre, like the blue line. Every radius of one circle is the same length.',
    'The diameter is twice the radius: a radius of 5 cm gives a diameter of ' + mx('2 × 5 = 10 cm') + '. Halving gives 2.5 cm, which is shorter than the radius.'
  ]),
  build(stage, ctl, ctx) {
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“A diameter is any line from one side of a circle to the other.”', agree: false,
        hint: 'Picture a short line across a circle, close to its edge. Is that line a diameter?', why: 'A diameter must pass through the centre. Other lines across the circle are shorter.' },
      { who: who[1], say: '“Every radius of a circle is the same length.”', agree: true,
        hint: 'A circle is every point at the same distance from its centre. What does that say about each radius?', why: 'Every point of the circle is the same distance from the centre, and that distance is the radius.' },
      { who: who[2], say: '“If the radius is 5 cm, the diameter is 2.5 cm.”', agree: false,
        hint: 'Which is longer: a radius or a diameter? Is 2.5 cm longer than 5 cm?', why: 'Cam halved. The diameter is twice the radius: ' + mx('2 × 5 = 10 cm') + '.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. A diameter must pass through the centre, and it is twice the radius, not half of it.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Every point the same distance'], [4, 'Radius and diameter'], [10, 'Circles in use']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A circle is every point at the same distance from its centre.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + circleSvg(more({ k: 4, pad: [3, 3, 3, 3], circles: one(5), say: '' }, o), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art({ dots: [{ at: [0, 0] }], spokes: [20, 140, 260].map(a => radiusLine(5, a)) }) + '<span>A circle is every point at the same distance from its centre.</span></li>' +
    '<li>' + art({ dots: [{ at: [0, 0] }], lines: [radiusLine(5, 30)] }) + '<span>A radius runs from the centre to the edge. A diameter runs from edge to edge through the centre.</span></li>' +
    '<li>' + art({ dots: [{ at: [0, 0] }], lines: [diameterLine(5, 30)] }) + '<span>Diameter = 2 × radius, and radius = diameter ÷ 2.</span></li>' +
    '<li>' + art({ pad: [10, 10, 10, 10], ring: { c: [0, 0], r: 5 } }) + '<span>The circumference is the distance around, and it is longer than the diameter.</span></li></ul>'));
}
