/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "y = x + 2" -> maths markup. Single lower-case letters become variables; y gets its own colour.
function mx(s) {
  return '<span class="m">' + String(s).split(' ').map(t => /^[a-z]$/.test(t) ? '<i class="v' + (t === 'y' ? ' y' : '') + '">' + t + '</i>' : t).join(' ') + '</span>';
}
const nf = v => v < 0 ? '−' + (-v) : String(v);                 // negative numbers with a proper minus sign
const fmt = p => '(' + nf(p[0]) + ', ' + nf(p[1]) + ')';
const pt = p => '<span class="m">' + fmt(p) + '</span>';
const eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// A square root with a bar over what it covers, a stacked fraction, and x1, y2 with their subscripts.
const rt = s => '<span class="m dm-rt">√<span>' + s + '</span></span>';
const fr = (a, b) => '<span class="dm-fr"><span>' + a + '</span><span>' + b + '</span></span>';
const vx = n => '<i class="v">x</i><sub>' + n + '</sub>', vy = n => '<i class="v y">y</i><sub>' + n + '</sub>';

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
    sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

function makeAnswer(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="5"></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

// Integer boxes inside a line of text: each {} in html becomes a box. Negatives allowed.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer pp-blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = nf(v); }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

// The Cartesian plane, in any or all of the four quadrants (from plotting-points). Points snap to gridline crossings.
// Tap a crossing to place a point, drag a point to move it, tap a point to take it off (when there is more than one).
// Keyboard: arrow keys move a marker, Enter or Space does what a tap does.
// The student's coordinates are never printed while they work: reading them off would give the answer away.
// o: { x: [min, max], y: [min, max], ux, uy (drawing units per step), xstep, ystep (label every n),
//      fixed: [{ p, c: point class, t: label, dx, dy }], max: most points, names: ['A', 'B'] (one named point per slot),
//      ndx, ndy: where a name sits beside its point, what: the word for an unnamed point in the hint line,
//      h: CSS height when the card needs a smaller picture, still: true (a picture only) }
function makePlane(host, o, onChange) {
  const x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
  const ux = o.ux || Math.max(20, Math.min(44, Math.round(290 / Math.max(x1 - x0, y1 - y0)))), uy = o.uy || ux;
  const L = 24, T = 22, R = 24, B = 20, W = (x1 - x0) * ux, H = (y1 - y0) * uy;
  const X = v => L + (v - x0) * ux, Y = v => T + (y1 - v) * uy;
  const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);       // where the axes sit
  const xs = o.xstep || 1, ys = o.ystep || 1;
  const names = o.names || null, max = names ? names.length : (o.max || 1);
  const fixed = (o.fixed || []).map(f => Array.isArray(f) ? { p: f } : f);
  let pts = Array(max).fill(null), locked = !!o.still, drag = null, cur = null, msg = '';

  let bg = '<rect class="pp-bg" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>';
  for (let i = x0; i <= x1; i++) bg += '<line class="pp-l" x1="' + X(i) + '" y1="' + T + '" x2="' + X(i) + '" y2="' + (T + H) + '"/>';
  for (let j = y0; j <= y1; j++) bg += '<line class="pp-l" x1="' + L + '" y1="' + Y(j) + '" x2="' + (L + W) + '" y2="' + Y(j) + '"/>';
  bg += '<path class="pp-ax" d="M' + (X(x0) - (x0 < 0 ? 8 : 0)) + ' ' + Y(ay) + 'H' + (X(x1) + 8) + 'M' + X(ax) + ' ' + (Y(y0) + (y0 < 0 ? 8 : 0)) + 'V' + (Y(y1) - 8) + '"/>';
  for (let i = x0; i <= x1; i++) if (i !== ax && i % xs === 0) bg += '<text class="pp-n" x="' + X(i) + '" y="' + (Y(ay) + 14) + '" text-anchor="middle">' + nf(i) + '</text>';
  for (let j = y0; j <= y1; j++) if (j !== ay && j % ys === 0) bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(j) + 4) + '" text-anchor="end">' + nf(j) + '</text>';
  bg += '<text class="pp-n" x="' + (X(ax) - 6) + '" y="' + (Y(ay) + 14) + '" text-anchor="end">0</text>';
  bg += '<text class="pp-v pp-vx" x="' + (X(x1) + 12) + '" y="' + (Y(ay) + 5) + '">x</text><text class="pp-v pp-vy" x="' + X(ax) + '" y="' + (Y(y1) - 11) + '" text-anchor="middle">y</text>';
  const vw = L + W + R, vh = T + H + B;
  const svg = h('<svg class="pp-grid' + (locked ? ' locked' : '') + '" viewBox="0 0 ' + vw + ' ' + vh + '" style="--pp-ar:' + (vw / vh).toFixed(4) + (o.h ? ';--pp-h:' + o.h : '') + '" role="img"' + (o.still ? '' : ' tabindex="0"') + '>' +
    bg + '<g class="pp-under"></g><g class="pp-pts"></g><g class="pp-over"></g></svg>');
  const layer = $('.pp-pts', svg), underG = $('.pp-under', svg), overG = $('.pp-over', svg);
  const wrap = h('<div class="pp-wrap"></div>'), read = h('<div class="pp-read" aria-live="polite"></div>');
  wrap.append(svg);
  if (!o.still) wrap.append(read);
  host.append(wrap);

  // A label beside a point. It flips to the left of points near the right-hand edge.
  const lab = (p, text, cls, dx, dy) => {
    const left = dx != null ? dx < 0 : p[0] > x1 - 1.4;
    return '<text class="pp-lb' + (cls ? ' ' + cls : '') + '" x="' + (X(p[0]) + (dx != null ? dx : left ? -10 : 10)) + '" y="' + (Y(p[1]) + (dy != null ? dy : -9)) + '"' + (left ? ' text-anchor="end"' : '') + '>' + text + '</text>';
  };
  const circle = (p, cls, r) => '<circle class="pp-p' + (cls ? ' ' + cls : '') + '" r="' + r + '" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '"/>';
  const placed = () => pts.filter(p => p);
  const what = names ? names[0] : (o.what || 'the point');
  function status() {
    if (msg) return msg;
    const n = placed().length, f = pts.findIndex(p => !p);
    if (max === 1) return n ? 'Drag the point, or tap another crossing, to move it' : 'Tap a crossing to place ' + what;
    if (names) return f >= 0 ? 'Tap a crossing to place ' + names[f] : 'Drag a point to move it, or tap it to take it off';
    return n ? n + ' of ' + max + ' placed' + (n === max ? '. Drag a point to move it, or tap it to take it off' : '') : 'Tap a crossing to place a point';
  }
  function draw() {
    layer.innerHTML = fixed.map(f => circle(f.p, f.c == null ? 'fx' : f.c, 6) + (f.t ? lab(f.p, f.t, '', f.dx, f.dy) : '')).join('') +
      pts.map((p, i) => p ? circle(p, o.cls || '', 7) + (names ? lab(p, names[i], 'nm', o.ndx, o.ndy) : '') : '').join('') +
      (cur && !locked ? '<circle class="pp-cur" r="11" cx="' + X(cur[0]) + '" cy="' + Y(cur[1]) + '"/>' : '');
    if (!locked) read.textContent = status();
    const n = fixed.length + placed().length;
    svg.setAttribute('aria-label', 'Coordinate grid with ' + plural(n, 'point') + (locked ? (n ? ': ' + fixed.map(f => f.p).concat(placed()).map(fmt).join(', ') : '') : '. Arrow keys move a marker. Enter places or removes a point.'));
  }
  const change = () => { msg = ''; draw(); if (onChange) onChange(placed().length, pts); };
  const note = t => { msg = t; draw(); };
  const loc = e => {
    const m = svg.getScreenCTM(); if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [(p.x - L) / ux + x0, (T + H - p.y) / uy + y0];
  };
  const snap = g => { if (!g) return null; const a = Math.round(g[0]) + 0, b = Math.round(g[1]) + 0; return a >= x0 && a <= x1 && b >= y0 && b <= y1 ? [a, b] : null; };
  // A tap in the middle of a square: the student may be treating the numbers as names for squares, not gridlines.
  const inSquare = g => Math.abs(g[0] - Math.round(g[0])) > 0.32 && Math.abs(g[1] - Math.round(g[1])) > 0.32;
  const at = s => pts.findIndex(p => eq(p, s));
  const isFixed = s => fixed.some(f => eq(f.p, s));
  // Put a point in the first empty slot. Returns the slot, or -1.
  function place(s) {
    const f = pts.findIndex(p => !p);
    if (f >= 0) { pts[f] = s; change(); return f; }
    if (max === 1) { pts[0] = s; change(); return 0; }
    note('Every point is placed. Drag one to move it, or tap it to take it off.');
    return -1;
  }
  if (!o.still) {
    svg.addEventListener('pointerdown', e => {
      if (locked || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const g = loc(e), s = snap(g); if (!s) return;
      e.preventDefault();
      const k = at(s);
      if (k >= 0 && !inSquare(g)) drag = { k, moved: false };
      else if (inSquare(g)) { note('A point sits where two gridlines cross, not inside a square.'); return; }
      else if (isFixed(s)) return;
      else { const f = place(s); if (f < 0) return; drag = { k: f, moved: true }; }
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    });
    svg.addEventListener('pointermove', e => {
      if (!drag || locked) return;
      const s = snap(loc(e)); if (!s || at(s) >= 0 || isFixed(s)) return;
      pts[drag.k] = s; drag.moved = true; change();
    });
    const end = e => {
      if (!drag) return;
      if (e.type === 'pointerup' && !drag.moved && max > 1 && !locked) { pts[drag.k] = null; change(); }
      drag = null;
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    svg.addEventListener('keydown', e => {
      if (locked) return;
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (step) {
        e.preventDefault();
        cur = cur ? [Math.min(x1, Math.max(x0, cur[0] + step[0])), Math.min(y1, Math.max(y0, cur[1] + step[1]))] : [ax, ay];
        draw();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); e.stopPropagation();          // Enter here places a point; it must not press Check
        if (!cur) { cur = [ax, ay]; draw(); return; }
        const k = at(cur);
        if (k >= 0) { if (max > 1) { pts[k] = null; change(); } }
        else if (!isFixed(cur)) place(cur.slice());
      }
    });
    svg.addEventListener('blur', () => { if (cur) { cur = null; draw(); } });
  }
  draw();
  return {
    svg, X, Y, fixed, lab, circle,
    pts: () => pts.map(p => p ? p.slice() : null),
    placed: () => placed().map(p => p.slice()),
    set(a) { pts = Array(max).fill(null); a.forEach((p, i) => { pts[i] = p.slice(); }); msg = ''; draw(); },
    lock() { locked = true; cur = null; svg.classList.add('locked'); read.textContent = ''; draw(); },
    redraw: draw,
    under(s) { underG.insertAdjacentHTML('beforeend', s); },
    over(s) { overG.insertAdjacentHTML('beforeend', s); }
  };
}

/* ---------- drawing helpers for a plane pl ---------- */
// The straight segment being studied (blue).
const seg = (pl, a, b) => '<line class="dm-seg" x1="' + pl.X(a[0]) + '" y1="' + pl.Y(a[1]) + '" x2="' + pl.X(b[0]) + '" y2="' + pl.Y(b[1]) + '"/>';
// A length written beside the middle of a segment. side: -1 puts it to the left, 1 to the right. dy: how far below the middle (default: just above).
const segLab = (pl, a, b, text, side, dy) => '<text class="dm-len" x="' + (pl.X((a[0] + b[0]) / 2) + (side || -1) * 9) + '" y="' + (pl.Y((a[1] + b[1]) / 2) + (dy || -7)) + '" text-anchor=""' + ((side || -1) < 0 ? 'end' : 'start') + '">' + text + '</text>';
// The two short sides of the right-angled triangle on a and b: across from a, then up or down to b.
// la, lu: labels for the across side and the up side. The across label sits inside the triangle, the up label outside it.
// o.hBelow / o.vRight override which side each label sits on. o.big: larger labels.
function legs(pl, a, b, la, lu, o) {
  o = o || {};
  const c = [b[0], a[1]], k = 9;
  const below = o.hBelow != null ? o.hBelow : b[1] < a[1], right = o.vRight != null ? o.vRight : b[0] > a[0];
  const sx = a[0] < b[0] ? -1 : 1, sy = b[1] > a[1] ? -1 : 1;
  let s = '<path class="pp-gd" d="M' + pl.X(a[0]) + ' ' + pl.Y(a[1]) + 'H' + pl.X(c[0]) + 'V' + pl.Y(b[1]) + '"/>' +
    '<path class="dm-ra" d="M' + (pl.X(c[0]) + sx * k) + ' ' + pl.Y(c[1]) + 'v' + (sy * k) + 'h' + (-sx * k) + '"/>';
  const tc = o.big ? 'pp-st dm-big' : 'pp-st';
  if (la) s += '<text class="' + tc + '" x="' + pl.X((a[0] + c[0]) / 2) + '" y="' + (pl.Y(a[1]) + (below ? 16 : -7)) + '" text-anchor="middle">' + la + '</text>';
  if (lu) s += '<text class="' + tc + '" x="' + (pl.X(c[0]) + (right ? 7 : -7)) + '" y="' + (pl.Y((a[1] + b[1]) / 2) + 4) + '"' + (right ? '' : ' text-anchor="end"') + '>' + lu + '</text>';
  return s;
}
// A labelled fixed point. side: where the label sits ('tr' top right, 'tl', 'br', 'bl'). cls: '' ink, 'ok' green, 'fx' grey.
const side4 = { tr: [10, -9], tl: [-10, -9], br: [10, 18], bl: [-10, 18] };
const lbl = (p, t, side, cls) => ({ p, c: cls || '', t, dx: side4[side || 'tr'][0], dy: side4[side || 'tr'][1] });
// A still picture of a plane. draw(pl) may add to it with pl.under() and pl.over().
function stillPlane(o, draw) {
  const d = document.createElement('div');
  const pl = makePlane(d, Object.assign({ still: true }, o));
  if (draw) draw(pl);
  return pl.svg.outerHTML;
}
// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="wy"><div class="wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
// "3 across and 4 up" from a to b.
const steps = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return Math.abs(dx) + (dx < 0 ? ' left' : ' across') + ' and ' + Math.abs(dy) + (dy < 0 ? ' down' : ' up'); };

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

/* ---------- cards ---------- */
const INT = 'Type a whole number in each box. Start a negative number with a minus sign.';
const BOXES = '<span class="m">(</span>{}<span class="m">,</span>{}<span class="m">)</span>';
// The drone's flight: A (1, 2) to B (4, 6). Across 3, up 4, distance 5.
const DA = [1, 2], DB = [4, 6];
const DRONE = { x: [0, 6], y: [0, 7] };
const droneFixed = () => [lbl(DA, 'A (1, 2)', 'br'), lbl(DB, 'B (4, 6)', 'tr')];
// The relay: A (2, 3) to B (8, 7). Midpoint (5, 5).
const RA = [2, 3], RB = [8, 7], RM = [5, 5];
const RELAY = { x: [0, 9], y: [0, 8] };
const relayFixed = () => [lbl(RA, 'A (2, 3)', 'bl'), lbl(RB, 'B (8, 7)', 'tl')];
// Leg labels that carry the formula's names (SVG text).
const TX = n => '<tspan class="dm-tx">x</tspan>' + n, TY = n => '<tspan class="dm-ty">y</tspan>' + n;

const cards = [

/* 1 */ {
  prompt: 'A drone flies straight from A ' + pt(DA) + ' to B ' + pt(DB) + '. Place the third corner of a right-angled triangle that has AB as its longest side.',
  sub: 'A drone’s battery depends on the straight-line distance, and a triangle is the way to find it. Tap a crossing to place the corner.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: droneFixed().concat([{ p: [4, 2], c: 'ok' }]) }, DRONE), pl => pl.under(seg(pl, DA, DB) + legs(pl, DA, DB, '3 across', '4 up'))), 13, [
    'Go straight across from A until you are directly under B. That is from 1 to 4 on the ' + mx('x') + '-axis: 3 across.',
    'Then go straight up to B, from 2 to 6: 4 up. Across and up meet at a right angle, so AB is the longest side of a right-angled triangle.'
  ]),
  then: {
    prompt: 'The short sides are 3 and 4. How long is the drone’s straight path from A to B?',
    why: () => whyBox(stillPlane(Object.assign({ fixed: droneFixed() }, DRONE), pl => pl.under(seg(pl, DA, DB) + legs(pl, DA, DB, '3', '4') + segLab(pl, DA, DB, '5'))), 13, [
      'Pythagoras: ' + mx('3² + 4² = 9 + 16 = 25') + '.',
      mx('√25 = 5') + ', so the drone flies 5 units. That is less than ' + mx('3 + 4 = 7') + ', because the straight path cuts the corner.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const ans = makeAnswer(ctl, 'Distance from A to B:', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 5) return true;
          ans.mark('bad');
          if (isNaN(v)) return 'Type a whole number, using digits only.';
          if (v === 7) return '7 is 3 + 4. That is how far it is across and then up, around the corner. The drone flies straight, which is shorter. Which rule links the three sides of a right-angled triangle?';
          if (v === 25) return '25 is 3² + 4². That is the square of the distance. Which number, squared, makes 25?';
          if (v === 12) return '12 is 3 × 4. Pythagoras squares each short side, then adds: 3² + 4².';
          if (v === 14) return '14 is 2 × 3 + 2 × 4. Squaring is not doubling: 3² means 3 × 3.';
          if (v === 49) return '49 is (3 + 4)². Square each short side on its own first, then add the squares.';
          if (v === 1) return '1 is 4 − 3. The long side of a right-angled triangle is longer than either short side.';
          if (v < 5) return 'The longest side has to be longer than 4. Use Pythagoras: square each short side, add, then take the square root.';
          return 'Use Pythagoras on the triangle: square the 3, square the 4, add them, then take the square root.';
        },
        win: () => mx('3² + 4² = 25') + ' and ' + mx('√25 = 5') + '. The straight flight is 5 units, shorter than going 3 across and then 4 up.',
        won() { ans.mark('good'); ans.lock(); pl.under(segLab(pl, DA, DB, '5')); },
        solve() { ans.set(5); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ fixed: droneFixed(), what: 'the corner', h: 'min(18rem,38vh)' }, DRONE), n => ctx.touch(n === 1));
    pl.under(seg(pl, DA, DB));
    const C1 = [4, 2], C2 = [1, 6];
    return {
      pl,
      check() {
        const p = pl.pts()[0];
        if (eq(p, C1) || eq(p, C2)) return true;
        if (p[1] === 2) return 'Your corner is level with A, so the side from A runs straight across. The other side has to run straight up to B. Which gridline is B on?';
        if (p[0] === 4) return 'Your corner is directly ' + (p[1] > 6 ? 'above' : 'below') + ' B, so the side to B runs straight up. The other side has to run straight across to A. Which gridline is A on?';
        if (p[0] === 1) return 'Your corner is directly ' + (p[1] > 2 ? 'above' : 'below') + ' A, so the side to A runs straight up. The other side has to run straight across to B. Which gridline is B on?';
        if (p[1] === 6) return 'Your corner is level with B, so the side from B runs straight across. The other side has to run straight down to A. Which gridline is A on?';
        return 'A right angle needs one side running straight across and one running straight up. Put the corner where a line across from one point meets a line up or down from the other.';
      },
      win: () => 'The triangle has one side straight across (3 units) and one straight up (4 units). The drone’s path AB is its longest side.',
      won() { const p = pl.pts()[0]; pl.lock(); pl.under(eq(p, C2) ? legs(pl, DB, DA, '3 across', '4 up') : legs(pl, DA, DB, '3 across', '4 up')); },
      solve() { pl.set([C1]); },
      recap: () => 'The right-angled triangle on AB is 3 across and 4 up.'
    };
  }
},

/* 2 */ {
  prompt: 'How far is it from A ' + pt([-2, 1]) + ' to B ' + pt([4, 9]) + '?',
  sub: 'Find the across and the up first. All three answers are whole numbers.',
  why: () => whyBox(stillPlane({ x: [-3, 5], y: [0, 10], fixed: [lbl([-2, 1], 'A (−2, 1)', 'br'), lbl([4, 9], 'B (4, 9)', 'tl')] },
    pl => pl.under(seg(pl, [-2, 1], [4, 9]) + legs(pl, [-2, 1], [4, 9], '6', '8') + segLab(pl, [-2, 1], [4, 9], '10', 1, 16))), 11, [
    'Across: from −2 to 4 is ' + mx('4 − (−2) = 6') + '. Up: from 1 to 9 is ' + mx('9 − 1 = 8') + '.',
    'Pythagoras: ' + mx('6² + 8² = 36 + 64 = 100') + ', and ' + mx('√100 = 10') + '.'
  ]),
  build(stage, ctl, ctx) {
    const A = [-2, 1], B = [4, 9];
    const pl = makePlane(stage, { x: [-3, 5], y: [0, 10], still: true, h: 'min(18rem,38vh)', fixed: [lbl(A, 'A (−2, 1)', 'br'), lbl(B, 'B (4, 9)', 'tl')] });
    pl.under(seg(pl, A, B));
    const bl = makeBlanks(ctl, '<span class="dm-w">across {}</span><span class="dm-w">up {}</span><span class="dm-w">distance {}</span>', ctx, ['Across', 'Up', 'Distance']);
    return {
      check() {
        const v = bl.vals();
        if (v[0] === 6 && v[1] === 8 && v[2] === 10) return true;
        if (v.some(isNaN)) { bl.mark('bad'); return INT; }
        if (Math.abs(v[0]) !== 6) {
          bl.mark('bad', [0]);
          if (v[0] === 2) return '2 is 4 − 2. But A is at −2, on the other side of zero. Count the steps from −2 to 4 on the grid, or work out 4 − (−2).';
          return 'Check the across. Count the steps along the ' + mx('x') + '-axis from −2 to 4.';
        }
        if (Math.abs(v[1]) !== 8) {
          bl.mark('bad', [1]);
          if (v[1] === 10) return '10 is 9 + 1. The up is the gap between the ' + mx('y') + '-coordinates, so subtract them.';
          return 'Check the up. Count the steps from 1 to 9 on the ' + mx('y') + '-axis.';
        }
        if (v[0] < 0 || v[1] < 0) { bl.mark('bad', [v[0] < 0 ? 0 : 1]); return 'From A to B you move right and up, so write both differences as positive numbers here.'; }
        bl.mark('bad', [2]);
        if (v[2] === 14) return '14 is 6 + 8: the trip across and then up, around the corner. The straight line cuts the corner, so it is shorter. Use Pythagoras: 6² + 8².';
        if (v[2] === 100) return '100 is 6² + 8², the square of the distance. Which number, squared, makes 100?';
        if (v[2] === 48) return '48 is 6 × 8. Pythagoras squares each side, then adds: 6² + 8².';
        if (v[2] === 28) return '28 is 2 × 6 + 2 × 8. Squaring is not doubling: 6² means 6 × 6.';
        if (v[2] <= 8) return 'The straight line is the longest side of the triangle, so it must be longer than 8.';
        return 'The across and the up are right. Now square each one, add the squares, and take the square root.';
      },
      win: () => mx('6² + 8² = 36 + 64 = 100') + ' and ' + mx('√100 = 10') + '. Adding 6 + 8 = 14 would measure the trip around the corner.',
      won() { bl.mark('good'); bl.lock(); pl.under(legs(pl, A, B, '6', '8') + segLab(pl, A, B, '10', 1, 16)); },
      solve() { bl.set([6, 8, 10]); }
    };
  }
},

/* 3 */ {
  prompt: 'Riley says the drone’s flight from ' + pt(DA) + ' to ' + pt(DB) + ' is ' + mx('3 + 4 = 7') + ' units. What does 7 really measure?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: droneFixed() }, DRONE), pl => pl.under(seg(pl, DA, DB) + legs(pl, DA, DB, '3', '4') + segLab(pl, DA, DB, '5'))), 13, [
    'Lengths add only when they lie along the same line. Here 3 and 4 meet at a right angle, so ' + mx('3 + 4 = 7') + ' is the trip around the corner.',
    'The straight side is shorter than the other two put together: ' + mx('√(3² + 4²) = √25 = 5') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(15rem,30vh)', fixed: droneFixed() }, DRONE));
    pl.under(seg(pl, DA, DB) + legs(pl, DA, DB, '3', '4'));
    const ch = makeChoices(ctl, ['The straight path from A to B', 'The trip across and then up, around the corner', 'The area of the triangle', 'The straight path, squared'], ctx);
    const why = [
      'The straight path is one side of the triangle. Can one side of a triangle be as long as the other two put together?',
      '',
      'Area would multiply: half of 3 × 4. Riley added. Trace 3 across and then 4 up on the picture: what journey is that?',
      'Squaring would give 3² + 4², which is 9 + 16. Riley added 3 and 4 without squaring. What journey is 3 across and then 4 up?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '7 is the walk along the two short sides. The straight flight cuts the corner, so it is shorter: ' + mx('3² + 4² = 25') + ', which makes it 5.',
      won() { ch.mark(1, 'good'); ch.lock(); pl.under(segLab(pl, DA, DB, '5')); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'You subtracted the coordinates to get the across and the up, then used Pythagoras. Written with letters, that is the <b>distance formula</b>.',
  sub: 'For A ' + pt(DA) + ' and B ' + pt(DB) + ': ' + mx('√(3² + 4²) = √25 = 5') + '.',
  show(stage) {
    stage.append(h('<div class="dm-f"><span class="m">distance =</span> ' + rt('(' + vx(2) + ' − ' + vx(1) + ')² + (' + vy(2) + ' − ' + vy(1) + ')²') + '</div>'));
    stage.append(h('<div class="br-pic">' + stillPlane({ x: [0, 7], y: [0, 7], fixed: [lbl(DA, 'A', 'bl'), lbl(DB, 'B', 'tr')] },
      pl => pl.under(seg(pl, DA, DB) + legs(pl, DA, DB, TX('₂') + ' − ' + TX('₁') + ' = 3', TY('₂') + ' − ' + TY('₁') + ' = 4', { hBelow: true, big: true }) + segLab(pl, DA, DB, '5'))) + '</div>'));
  }
},

/* 4 */ {
  prompt: 'The drone flies home, from ' + pt(DB) + ' back to ' + pt(DA) + '. Finish the working with the points in this order.',
  sub: 'The differences are now ' + mx('1 − 4') + ' and ' + mx('2 − 6') + '.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: droneFixed() }, DRONE), pl => pl.under(seg(pl, DA, DB) + legs(pl, DB, DA, '−3', '−4') + segLab(pl, DA, DB, '5', 1, 16))), 13, [
    'Flying home, the drone goes 3 left and 4 down: ' + mx('1 − 4 = −3') + ' and ' + mx('2 − 6 = −4') + '.',
    'A negative number times itself is positive: ' + mx('(−3)² + (−4)² = 9 + 16 = 25') + ', and ' + mx('√25 = 5') + '. Same triangle, same distance.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(15rem,31vh)', fixed: droneFixed() }, DRONE));
    pl.under(seg(pl, DA, DB));
    const bl = makeBlanks(ctl, '<span class="dm-w"><span class="m">1 − 4 =</span> {}</span><span class="dm-w"><span class="m">2 − 6 =</span> {}</span><span class="dm-w">distance = {}</span>', ctx, ['1 minus 4', '2 minus 6', 'Distance']);
    return {
      check() {
        const v = bl.vals();
        if (v[0] === -3 && v[1] === -4 && v[2] === 5) return true;
        if (v.some(isNaN)) { bl.mark('bad'); return INT; }
        const badD = [0, 1].filter(i => v[i] !== [-3, -4][i]);
        if (badD.length) {
          bl.mark('bad', badD);
          if (badD.every(i => v[i] === [3, 4][i])) return 'In this order each subtraction goes below zero. Taking 4 away from 1 does not leave a positive number.';
          return 'Check ' + (badD.length === 2 ? 'both subtractions' : badD[0] === 0 ? '1 − 4' : '2 − 6') + '. Start at the first number and count down past zero.';
        }
        bl.mark('bad', [2]);
        if (v[2] === -5) return 'A distance is never negative. Square each difference first: a negative number times itself is positive.';
        if (v[2] === 7 || v[2] === -7) return 'You added the two differences. Square each one first, then add: (−3)² + (−4)².';
        if (v[2] === 25) return '25 is (−3)² + (−4)², the square of the distance. Which number, squared, makes 25?';
        if (v[2] === 1 || v[2] === -1) return 'Square each difference before you combine them. What is (−3) × (−3)?';
        return 'The differences are right. Now square each one, add the squares, and take the square root. What is (−3) × (−3)?';
      },
      win: () => mx('(−3)² + (−4)² = 9 + 16 = 25') + ', so the distance is 5 again. Squaring removes the signs, so the order of the points does not matter.',
      won() { bl.mark('good'); bl.lock(); pl.under(legs(pl, DB, DA, '−3', '−4') + segLab(pl, DA, DB, '5', 1, 16)); },
      solve() { bl.set([-3, -4, 5]); }
    };
  }
},

/* 5 */ {
  prompt: 'A relay drone must hover exactly halfway between A ' + pt(RA) + ' and B ' + pt(RB) + '. Place it.',
  sub: 'Tap a crossing to place the point M, or drag it.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: relayFixed().concat([lbl(RM, 'M (5, 5)', 'tl', 'ok')]) }, RELAY),
    pl => pl.under(seg(pl, RA, RB) + legs(pl, RA, RM, '3', '2') + legs(pl, RM, RB, '3', '2'))), 15, [
    'From A to B is 6 across and 4 up. Half of that is 3 across and 2 up. Start at A: ' + mx('2 + 3 = 5') + ' and ' + mx('3 + 2 = 5') + '.',
    'A shortcut: 5 is halfway between the ' + mx('x') + '-coordinates 2 and 8, and 5 is halfway between the ' + mx('y') + '-coordinates 3 and 7.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ names: ['M'], ndx: -10, ndy: -9, fixed: relayFixed() }, RELAY), n => ctx.touch(n === 1));
    pl.under(seg(pl, RA, RB));
    return {
      check() {
        const p = pl.pts()[0];
        if (eq(p, RM)) return true;
        if (eq(p, [3, 2])) return 'M is 3 across and 2 up from the origin. Half the gap between A and B is 3 across and 2 up, but where should those steps start?';
        if (eq(p, [6, 4])) return 'M is 6 across and 4 up from the origin. Those numbers are the size of the gap between A and B, not a place halfway along it.';
        if (p[0] === 5) return 'M is the right distance across: 3 from A and 3 from B. Now check its height. How far up is it from A, and how far below B?';
        if (p[1] === 5) return 'M is at the right height: 2 above A and 2 below B. Now check how far across it is from A, and from B.';
        return 'From A to M is ' + steps(RA, p) + '. From M to B is ' + steps(p, RB) + '. Halfway means those two match.';
      },
      win: () => 'M is ' + pt(RM) + ': 3 across and 2 up from A, then the same again to B. Look at the coordinates: 5 is halfway between 2 and 8, and 5 is halfway between 3 and 7.',
      won() { pl.lock(); pl.under(legs(pl, RA, RM, '3', '2') + legs(pl, RM, RB, '3', '2')); },
      solve() { pl.set([RM]); }
    };
  }
},

/* 6 */ {
  prompt: 'Kai says the midpoint of ' + pt(RA) + ' and ' + pt(RB) + ' is ' + pt([3, 2]) + '. What do Kai’s numbers 3 and 2 really tell you?',
  sub: 'Kai’s working: ' + mx('(8 − 2) ÷ 2 = 3') + ' and ' + mx('(7 − 3) ÷ 2 = 2') + '.',
  why: () => whyBox(stillPlane(Object.assign({ fixed: relayFixed().concat([lbl(RM, '(5, 5)', 'tl', 'ok'), lbl([3, 2], 'Kai’s (3, 2)', 'br', 'fx')]) }, RELAY),
    pl => pl.under(seg(pl, RA, RB) + legs(pl, RA, RM, '3', '2'))), 15, [
    'Half the difference is a step, not a place: 3 across and 2 up. Taken from A it lands on the midpoint: ' + mx('(2 + 3, 3 + 2) = (5, 5)') + '.',
    'Averaging gives the place in one go: ' + mx('(2 + 8) ÷ 2 = 5') + ' and ' + mx('(3 + 7) ÷ 2 = 5') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(15rem,29vh)', fixed: relayFixed().concat([lbl([3, 2], 'Kai’s (3, 2)', 'br', 'fx')]) }, RELAY));
    pl.under(seg(pl, RA, RB));
    const ch = makeChoices(ctl, ['Where the midpoint is', 'How far the midpoint is from A: 3 across and 2 up', 'How far it is from A to B', 'The midpoint, with its coordinates swapped'], ctx);
    const why = [
      'Find Kai’s point on the grid. Is it on the line between A and B at all?',
      '',
      'From A to B is 6 across and 4 up. Kai halved those. So where do the halved steps start from?',
      'Swapping ' + pt([3, 2]) + ' gives ' + pt([2, 3]) + ', which is A itself. Kai halved the gap between the points. What still has to be done with half a gap?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Half the difference is the step from A to the midpoint, not the midpoint. Add it to A: ' + mx('(2 + 3, 3 + 2) = (5, 5)') + '.',
      won() { ch.mark(1, 'good'); ch.lock(); pl.fixed.push(lbl(RM, '(5, 5)', 'tl', 'ok')); pl.redraw(); pl.under(legs(pl, RA, RM, '3', '2')); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The point halfway between two points is their <b>midpoint</b>. Its coordinates are the <b>average</b> of the two ' + mx('x') + '-coordinates and the average of the two ' + mx('y') + '-coordinates.',
  sub: 'For ' + pt(RA) + ' and ' + pt(RB) + ': ' + mx('(2 + 8) ÷ 2 = 5') + ' and ' + mx('(3 + 7) ÷ 2 = 5') + '.',
  show(stage) {
    stage.append(h('<div class="dm-f"><span class="m">midpoint = (</span>' + fr(vx(1) + ' + ' + vx(2), '2') + '<span class="m">,</span> ' + fr(vy(1) + ' + ' + vy(2), '2') + '<span class="m">)</span></div>'));
    stage.append(h('<div class="br-pic">' + stillPlane(Object.assign({ fixed: relayFixed().concat([lbl(RM, 'M (5, 5)', 'tl', 'ok')]) }, RELAY), pl => pl.under(seg(pl, RA, RB))) + '</div>'));
  }
},

/* 7 */ {
  prompt: 'Find the midpoint of A ' + pt([-4, 1]) + ' and B ' + pt([2, 9]) + '.',
  why: () => whyBox(stillPlane({ x: [-5, 4], y: [0, 10], fixed: [lbl([-4, 1], 'A (−4, 1)', 'br'), lbl([2, 9], 'B (2, 9)', 'tr'), lbl([-1, 5], '(−1, 5)', 'tl', 'ok')] },
    pl => pl.under(seg(pl, [-4, 1], [2, 9]))), 11, [
    'Average the ' + mx('x') + '-coordinates: ' + mx('(−4 + 2) ÷ 2 = −2 ÷ 2 = −1') + '.',
    'Average the ' + mx('y') + '-coordinates: ' + mx('(1 + 9) ÷ 2 = 10 ÷ 2 = 5') + '. The midpoint is ' + pt([-1, 5]) + '.'
  ]),
  build(stage, ctl, ctx) {
    const A = [-4, 1], B = [2, 9], M = [-1, 5];
    const pl = makePlane(stage, { x: [-5, 4], y: [0, 10], still: true, h: 'min(18rem,38vh)', fixed: [lbl(A, 'A (−4, 1)', 'br'), lbl(B, 'B (2, 9)', 'tr')] });
    pl.under(seg(pl, A, B));
    const bl = makeBlanks(ctl, '<span>The midpoint is</span> ' + BOXES, ctx, ['x-coordinate', 'y-coordinate']);
    return {
      check() {
        const v = bl.vals();
        if (eq(v, M)) return true;
        if (v.some(isNaN)) { bl.mark('bad'); return INT; }
        if (Math.abs(v[0]) === 3 && Math.abs(v[1]) === 4) { bl.mark('bad'); return 'You halved the differences: 6 ÷ 2 and 8 ÷ 2. Those are the steps from A to the midpoint, not its coordinates. What do you do to two numbers to find their average?'; }
        if (v[0] === -2 && v[1] === 10) { bl.mark('bad'); return 'Those are the sums −4 + 2 and 1 + 9. An average has one more step.'; }
        if (v[0] !== M[0]) {
          bl.mark('bad', [0]);
          if (Math.abs(v[0]) === 3) return 'The first number is half the difference between −4 and 2. For an average, add the two ' + mx('x') + '-coordinates, then halve.';
          if (v[0] === 1) return 'Check the sign of the first number. −4 + 2 is below zero, and so is half of it.';
          if (v[0] === -2) return 'The first number is −4 + 2. Halve it to finish the average.';
          if (Math.abs(v[0]) === 6) return 'The first number is the gap between −4 and 2. The midpoint’s ' + mx('x') + '-coordinate is the number halfway between them.';
          return 'Check the first number. Add the ' + mx('x') + '-coordinates −4 and 2, then halve.';
        }
        bl.mark('bad', [1]);
        if (Math.abs(v[1]) === 4) return 'The second number is half the difference between 1 and 9. For an average, add the two ' + mx('y') + '-coordinates, then halve.';
        if (v[1] === 10) return 'The second number is 1 + 9. Halve it to finish the average.';
        if (v[1] === 8) return 'The second number is the gap between 1 and 9. The midpoint’s ' + mx('y') + '-coordinate is the number halfway between them.';
        return 'The first number is right. For the second, add the ' + mx('y') + '-coordinates 1 and 9, then halve.';
      },
      win: () => mx('(−4 + 2) ÷ 2 = −1') + ' and ' + mx('(1 + 9) ÷ 2 = 5') + ', so the midpoint is ' + pt(M) + '. It is 3 across and 4 up from A, and the same again to B.',
      won() { bl.mark('good'); bl.lock(); pl.fixed.push(lbl(M, '(−1, 5)', 'tl', 'ok')); pl.redraw(); },
      solve() { bl.set(M); }
    };
  }
},

/* 8 */ {
  prompt: 'Back to the drone’s flight from ' + pt(DA) + ' to ' + pt(DB) + '. Where is its midpoint?',
  why: () => whyBox(stillPlane(Object.assign({ fixed: droneFixed() }, DRONE), pl => { pl.under(seg(pl, DA, DB)); pl.over(pl.circle([2.5, 4], 'ok', 6) + pl.lab([2.5, 4], '(2.5, 4)', '', -10, -9)); }), 13, [
    'Average the ' + mx('x') + '-coordinates: ' + mx('(1 + 4) ÷ 2 = 5 ÷ 2 = 2.5') + '. Average the ' + mx('y') + '-coordinates: ' + mx('(2 + 6) ÷ 2 = 4') + '.',
    'The midpoint ' + mx('(2.5, 4)') + ' sits between two gridlines. Coordinates do not have to be whole numbers.'
  ]),
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(15rem,30vh)', fixed: droneFixed() }, DRONE));
    pl.under(seg(pl, DA, DB));
    const ch = makeChoices(ctl, [mx('(1.5, 2)'), mx('(2.5, 4)'), mx('(3, 4)'), mx('(5, 8)')], ctx);
    const why = [
      '1.5 and 2 are half of the differences, 3 and 4. Those are steps from A, not coordinates. What do you average instead?',
      '',
      'The second number is right. For the first, 1 + 4 = 5, and half of 5 is not a whole number. A midpoint does not have to sit on a crossing.',
      '5 and 8 are the sums 1 + 4 and 2 + 6. An average has one more step.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('(1 + 4) ÷ 2 = 2.5') + ' and ' + mx('(2 + 6) ÷ 2 = 4') + '. The midpoint ' + mx('(2.5, 4)') + ' sits between two gridlines, and that is fine.',
      won() { ch.mark(1, 'good'); ch.lock(); pl.over(pl.circle([2.5, 4], 'ok', 6) + pl.lab([2.5, 4], '(2.5, 4)', '', -10, -9)); },
      solve() { ch.set([1]); }
    };
  }
},

/* 9 */ {
  prompt: 'M ' + pt([3, 4]) + ' is the midpoint of AB, and A is ' + pt([1, 1]) + '. Place B.',
  sub: 'Tap a crossing to place B, or drag it.',
  why: () => whyBox(stillPlane({ x: [0, 7], y: [0, 8], fixed: [lbl([1, 1], 'A (1, 1)', 'br'), lbl([3, 4], 'M (3, 4)', 'tl'), lbl([5, 7], 'B (5, 7)', 'tl', 'ok')] },
    pl => pl.under(seg(pl, [1, 1], [5, 7]) + legs(pl, [1, 1], [3, 4], '2', '3') + legs(pl, [3, 4], [5, 7], '2', '3'))), 13, [
    'From A to M is 2 across and 3 up. M is the middle, so the same step again from M reaches B: ' + mx('(3 + 2, 4 + 3) = (5, 7)') + '.',
    'Check with the average: ' + mx('(1 + 5) ÷ 2 = 3') + ' and ' + mx('(1 + 7) ÷ 2 = 4') + '.'
  ]),
  build(stage, ctl, ctx) {
    const A = [1, 1], M = [3, 4], B = [5, 7];
    const pl = makePlane(stage, { x: [0, 7], y: [0, 8], names: ['B'], fixed: [lbl(A, 'A (1, 1)', 'br'), lbl(M, 'M (3, 4)', 'tl')] }, n => ctx.touch(n === 1));
    pl.under(seg(pl, A, M));
    return {
      check() {
        const p = pl.pts()[0];
        if (eq(p, B)) return true;
        if (eq(p, [4, 5])) return 'Your B adds A’s coordinates to M’s: 1 + 3 and 1 + 4. Test it: is M halfway between A and your point? From A to M is 2 across and 3 up.';
        if (eq(p, [2, 3])) return 'Your B is 2 across and 3 up from the origin. That is the step from A to M. Where must that step start so that M ends up in the middle?';
        if (eq(p, [6, 8])) return 'Your B doubles M’s coordinates. That would work only if A were at the origin, but A is ' + pt(A) + '.';
        if (eq(p, [2, 2])) return 'Your B is between A and M. M has to be the point in the middle, so B is on the far side of M.';
        if (p[0] !== B[0]) return 'Test your B. Its ' + mx('x') + '-coordinate is ' + nf(p[0]) + ', and halfway between 1 and ' + nf(p[0]) + ' is ' + nf((1 + p[0]) / 2) + '. For M to be the midpoint, that has to be 3.';
        return 'B is the right distance across. Now test its height: halfway between 1 and ' + nf(p[1]) + ' is ' + nf((1 + p[1]) / 2) + ', and for M to be the midpoint that has to be 4.';
      },
      win: () => 'From A to M is 2 across and 3 up, so the same step again lands on B ' + pt(B) + '. Check: ' + mx('(1 + 5) ÷ 2 = 3') + ' and ' + mx('(1 + 7) ÷ 2 = 4') + '.',
      won() { pl.lock(); pl.under(seg(pl, M, B) + legs(pl, A, M, '2', '3') + legs(pl, M, B, '2', '3')); },
      solve() { pl.set([B]); }
    };
  }
},

/* 10 */ {
  prompt: 'What is the exact distance from ' + pt([0, 0]) + ' to ' + pt([2, 3]) + '?',
  sub: 'This one does not come out as a whole number.',
  why: () => whyBox(stillPlane({ x: [-1, 4], y: [-1, 4], fixed: [lbl([0, 0], '(0, 0)', 'tl'), lbl([2, 3], '(2, 3)', 'tr')] },
    pl => pl.under(seg(pl, [0, 0], [2, 3]) + legs(pl, [0, 0], [2, 3], '2', '3') + segLab(pl, [0, 0], [2, 3], '√13'))), 12, [
    'Across 2 and up 3: ' + mx('2² + 3² = 4 + 9 = 13') + '.',
    'No whole number squares to 13, so the exact distance is written ' + rt('13') + '. It is a little more than 3.6 units.'
  ]),
  build(stage, ctl, ctx) {
    const O = [0, 0], P = [2, 3];
    const pl = makePlane(stage, { x: [-1, 4], y: [-1, 4], still: true, h: 'min(15rem,30vh)', fixed: [lbl(O, '(0, 0)', 'tl'), lbl(P, '(2, 3)', 'tr')] });
    pl.under(seg(pl, O, P));
    const ch = makeChoices(ctl, [rt('5'), mx('5'), rt('13'), mx('13')], ctx);
    const why = [
      rt('5') + ' adds 2 + 3 under the root. Each side has to be squared before you add.',
      '5 is 2 + 3, the trip across and then up. The straight line is shorter than that. Use Pythagoras.',
      '',
      '13 is 2² + 3², the square of the distance. One more step undoes the squaring.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('2² + 3² = 4 + 9 = 13') + ', so the distance is ' + rt('13') + '. 13 is not a square number, so the root stays in the exact answer.',
      won() { ch.mark(2, 'good'); ch.lock(); pl.under(legs(pl, O, P, '2', '3') + segLab(pl, O, P, '√13')); },
      solve() { ch.set([2]); }
    };
  }
},

/* 11 */ {
  prompt: 'Triangle ABC has corners A ' + pt([0, 0]) + ', B ' + pt([6, 0]) + ' and C ' + pt([3, 4]) + '. How long are the sides AC and BC?',
  why: () => whyBox(stillPlane(TRI.o(), pl => pl.under(TRI.sides(pl) + TRI.height(pl) + segLab(pl, TRI.A, TRI.C, '5') + segLab(pl, TRI.B, TRI.C, '5', 1))), 15, [
    'AC: from A to C is 3 across and 4 up. ' + mx('3² + 4² = 25') + ', so AC is 5.',
    'BC: from B to C is ' + mx('3 − 6 = −3') + ' across and 4 up. ' + mx('(−3)² + 4² = 25') + ', so BC is 5 as well.'
  ]),
  then: {
    prompt: 'AC and BC are both 5. What kind of triangle is ABC?',
    sub: 'The third side, AB, lies along the ' + mx('x') + '-axis.',
    why: () => whyBox(stillPlane(TRI.o(), pl => pl.under(TRI.sides(pl) + segLab(pl, TRI.A, TRI.C, '5') + segLab(pl, TRI.B, TRI.C, '5', 1) + TRI.base(pl))), 15, [
      'AB runs along the ' + mx('x') + '-axis from 0 to 6, so it is 6 units long.',
      'Two sides are 5 and the third is 6. Exactly two equal sides make the triangle isosceles.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pl = p1.pl;
      const ch = makeChoices(ctl, ['Equilateral: all three sides equal', 'Isosceles: exactly two sides equal', 'Scalene: no sides equal'], ctx);
      ctl.lastElementChild.classList.add('pp-three');
      const why = [
        'AC and BC match. Now find AB: it runs along the axis from A to B, so you can count it. Is it the same length as the other two?',
        '',
        'Compare the two lengths you just found, AC and BC.'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => 'AC = BC = 5, but AB = 6. Exactly two equal sides: ABC is isosceles. C sits straight above ' + pt([3, 0]) + ', the midpoint of AB.',
        won() { ch.mark(1, 'good'); ch.lock(); pl.under(TRI.base(pl)); },
        solve() { ch.set([1]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const pl = makePlane(stage, Object.assign({ still: true, h: 'min(16rem,32vh)' }, TRI.o()));
    pl.under(TRI.sides(pl));
    const bl = makeBlanks(ctl, '<span class="dm-w">AC = {}</span><span class="dm-w">BC = {}</span>', ctx, ['Length of AC', 'Length of BC']);
    return {
      pl,
      check() {
        const v = bl.vals();
        if (v[0] === 5 && v[1] === 5) return true;
        if (v.some(isNaN)) { bl.mark('bad'); return 'Type a whole number in each box, using digits only.'; }
        if (v[0] !== 5) {
          bl.mark('bad', [0]);
          if (v[0] === 7) return '7 is 3 + 4, the trip across and then up from A to C. The side AC is the straight line, which is shorter.';
          if (v[0] === 25) return '25 is 3² + 4², the square of AC. Which number, squared, makes 25?';
          if (v[0] === 4) return '4 is how far up C is. AC slopes, so it is longer than that. Use the across as well.';
          return 'Check AC. From A to C is 3 across and 4 up, so use Pythagoras on those two numbers.';
        }
        bl.mark('bad', [1]);
        if (v[1] === 7) return '7 adds the across and the up from B to C. The side BC is the straight line, which is shorter.';
        if (v[1] === 10) return '10 is 6 + 4. The across for BC is the gap between the ' + mx('x') + '-coordinates 6 and 3, not 6 itself. Then use Pythagoras.';
        if (v[1] === 25) return '25 is the square of BC. Which number, squared, makes 25?';
        return 'AC is right. For BC, the across is the gap between the ' + mx('x') + '-coordinates 6 and 3. Going left makes the difference negative, but squaring removes the sign.';
      },
      win: () => 'AC: ' + mx('3² + 4² = 25') + ', so AC = 5. BC: ' + mx('(−3)² + 4² = 25') + ', so BC = 5 as well.',
      won() { bl.mark('good'); bl.lock(); pl.under(TRI.height(pl) + segLab(pl, TRI.A, TRI.C, '5') + segLab(pl, TRI.B, TRI.C, '5', 1)); },
      solve() { bl.set([5, 5]); },
      recap: () => 'AC = 5 and BC = 5, each from ' + mx('3² + 4² = 25') + '.'
    };
  }
},

/* 12 */ {
  prompt: 'Three students work with the points ' + pt([1, 1]) + ' and ' + pt([7, 9]) + '. Agree or disagree with each one.',
  why: () => whyBox(stillPlane({ x: [0, 8], y: [0, 10], fixed: [lbl([1, 1], '(1, 1)', 'br'), lbl([7, 9], '(7, 9)', 'tl'), lbl([4, 5], '(4, 5)', 'tl', 'ok')] },
    pl => pl.under(seg(pl, [1, 1], [7, 9]) + legs(pl, [1, 1], [7, 9], '6', '8') + segLab(pl, [4, 5], [7, 9], '10'))), 11, [
    'Distance: the across is 6 and the up is 8. ' + mx('6² + 8² = 100') + ', so the distance is 10. Leo’s 14 is the trip around the corner.',
    'Midpoint: average each coordinate. ' + mx('(1 + 7) ÷ 2 = 4') + ' and ' + mx('(1 + 9) ÷ 2 = 5') + ', so it is ' + pt([4, 5]) + '. Tom’s 3 and 4 are the steps to it from ' + pt([1, 1]) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Leo', 'Priya', 'Tom'];
    const cl = makeClaims(ctl, [
      { who: 'Leo', say: '“It is 6 across and 8 up, so the distance is ' + mx('6 + 8 = 14') + '.”', agree: false,
        hint: 'Is 6 across and then 8 up a straight path between the points?', why: '14 is the trip around the corner. The straight distance needs Pythagoras.' },
      { who: 'Priya', say: '“' + mx('6² + 8² = 100') + ', so the distance is 10.”', agree: true,
        hint: 'Check Priya’s steps: square each difference, add, then take the square root.', why: 'Pythagoras on the across and the up: ' + mx('√100 = 10') + '.' },
      { who: 'Tom', say: '“Half of 6 is 3 and half of 8 is 4, so the midpoint is ' + pt([3, 4]) + '.”', agree: false,
        hint: 'Where do Tom’s steps of 3 across and 4 up start from?', why: 'Those are steps from ' + pt([1, 1]) + ', not coordinates. The midpoint is the average: ' + pt([4, 5]) + '.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Priya has it. For a distance, use Pythagoras on the two differences. For a midpoint, average each coordinate.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

// The triangle on card 11: A (0, 0), B (6, 0), C (3, 4).
const TRI = {
  A: [0, 0], B: [6, 0], C: [3, 4],
  o: () => ({ x: [-1, 7], y: [-1, 5], fixed: [lbl([0, 0], 'A (0, 0)', 'tl'), lbl([6, 0], 'B (6, 0)', 'tr'), lbl([3, 4], 'C (3, 4)', 'tr')] }),
  sides: pl => seg(pl, TRI.A, TRI.C) + seg(pl, TRI.B, TRI.C) + seg(pl, TRI.A, TRI.B),
  base: pl => '<text class="dm-len" x="' + pl.X(3) + '" y="' + (pl.Y(0) + 31) + '" text-anchor="middle">AB = 6</text>',
  // The height from C, with the two halves of AB marked 3 and 3.
  height: pl => '<path class="pp-gd" d="M' + pl.X(3) + ' ' + pl.Y(0) + 'V' + pl.Y(4) + '"/><text class="pp-st" x="' + (pl.X(3) + 6) + '" y="' + (pl.Y(1.6) + 4) + '">4</text>' +
    '<text class="pp-st" x="' + pl.X(1.5) + '" y="' + (pl.Y(0) - 7) + '" text-anchor="middle">3</text><text class="pp-st" x="' + pl.X(4.5) + '" y="' + (pl.Y(0) - 7) + '" text-anchor="middle">3</text>'
};

const SECTIONS = [[0, 'Straight-line distance'], [4, 'Either order'], [5, 'Midpoint'], [10, 'Working backwards'], [11, 'Exact distances and triangles'], [13, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Pythagoras gives the distance. The average gives the midpoint.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const ico = inner => '<svg viewBox="0 0 40 40" aria-hidden="true">' + inner + '</svg>';
  const tri = '<path d="M5 34H33V6" fill="none" stroke="#2B2D2F" stroke-width="2" stroke-dasharray="3 3"/><path d="M5 34L33 6" fill="none" stroke="#2F6FED" stroke-width="3" stroke-linecap="round"/>';
  const dot = (x, y, c) => '<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="' + (c || '#2B2D2F') + '"/>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + ico(tri) + '</span><span>The distance between two points is the longest side of a right-angled triangle. Across 3 and up 4 gives ' + mx('√(3² + 4²) = 5') + '.</span></li>' +
    '<li><span class="art"><span class="m">3 + 4</span></span><span>Adding the across and the up measures the trip around the corner, not the straight line. Square, add, then take the square root.</span></li>' +
    '<li><span class="art"><span class="m">(−3)²</span></span><span>Squaring removes the sign, so the order of the points never changes the distance. A distance like ' + rt('13') + ' is left as an exact root.</span></li>' +
    '<li><span class="art">' + ico('<path d="M6 32L34 8" fill="none" stroke="#2F6FED" stroke-width="3" stroke-linecap="round"/>' + dot(6, 32) + dot(34, 8) + dot(20, 20, '#2EAD5B')) + '</span><span>The midpoint is the average of each coordinate: ' + pt(RA) + ' and ' + pt(RB) + ' give ' + pt(RM) + '. Half the difference, ' + pt([3, 2]) + ', is only the step from one end.</span></li></ul>'));
}
