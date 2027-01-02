// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['quadrilateral', 'diagonal'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);
const RAD = Math.PI / 180;
const REDUCE = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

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

// A typed number. post: the unit shown after the box. A decimal is read as well, so that a wrong answer such as
// 18.5 can get its own feedback.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="bt-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.replace(/[\s,]/g, ''); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="bt-wy"><div class="bt-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="bt-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// One choice per row (from index-laws). rows: [{ lab, ans, why: [feedback if option 0 was picked, if option 1 was] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="bt-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="bt-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
    btns.forEach((b, k) => { b.onclick = () => {
      if (locked) return;
      pick[i] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', j === k));
      row.classList.remove('bad', 'good');
      ctx.touch(pick.every(p => p !== null));
    }; });
    list.append(row);
    return { row, btns };
  });
  host.append(list);
  return {
    // true, or the feedback for the first row that is wrong
    judge() {
      const wrong = rows.map((r, i) => pick[i] !== r.ans ? i : -1).filter(i => i >= 0);
      if (!wrong.length) return true;
      wrong.forEach(i => els[i].row.classList.add('bad'));
      return rows[wrong[0]].why[pick[wrong[0]]];
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}

/* ---------- drawing: strips, pins and labels ---------- */
const n1 = v => (+v).toFixed(1);
// A strip from p to q (pixels): a dark outline under a lighter face. cls 'bt-br' draws it blue (a brace the student added).
const stripLine = (p, q, cls) => {
  const xy = 'x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"';
  return '<line class="bt-so' + (cls ? ' ' + cls : '') + '" ' + xy + '/><line class="bt-si' + (cls ? ' ' + cls : '') + '" ' + xy + '/>';
};
const pinDot = p => '<circle class="bt-pin" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="3.2"/>';
const lab = (x, y, anchor, t, cls) => '<text class="bt-l' + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
// a label beside the line pq, at its middle, on the side away from the point `away`
const beside = (p, q, away, label, cls) => {
  const x0 = (p[0] + q[0]) / 2, y0 = (p[1] + q[1]) / 2;
  let nx = -(q[1] - p[1]), ny = q[0] - p[0];
  const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
  if ((x0 - away[0]) * nx + (y0 - away[1]) * ny < 0) { nx = -nx; ny = -ny; }
  return lab(x0 + nx * 15, y0 + ny * 15 + (ny > 0.5 ? 12 : ny < -0.5 ? -1 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label, cls);
};
const picW = (W, s) => 'width:min(100%,' + (W / 16 * (s || 1)).toFixed(2) + 'rem);--w:' + W.toFixed(0);

/* ---------- makeStrips: three strips drawn to scale ---------- */
// o: { a, b, c: the three lengths in units; c, the longest, lies flat, a is hinged at its left end and b at its
//      right end (a + b may be less than, equal to or more than c),
//      k: pixels to a unit, unit: 'cm' (default) or 'm',
//      hk: the height of the picture in units (default: the longer of a and b; a smaller hk stops a long strip
//          from standing upright, so the picture stays low; the meeting point must still fit under it),
//      labs: false leaves the length labels off, gapLab: a label above the gap between the free ends (stills),
//      pad: [top, right, bottom, left] in pixels, s: scale on the page, say: the description }
// The angles at which the free ends meet, in degrees ([0, 0] when a + b = c), or null when they cannot.
function stripsMeet(o) {
  if (o.a + o.b < o.c) return null;
  const cl = v => Math.max(-1, Math.min(1, v));
  return [Math.acos(cl((o.a * o.a + o.c * o.c - o.b * o.b) / (2 * o.a * o.c))) / RAD, Math.acos(cl((o.b * o.b + o.c * o.c - o.a * o.a) / (2 * o.b * o.c))) / RAD];
}
function stripsBox(o) {
  const hk = o.hk || Math.max(o.a, o.b), pad = o.pad || [16, 58, 32, 58];
  return { hk, pad, W: pad[3] + o.c * o.k + pad[1], H: pad[0] + hk * o.k + pad[2], amax: [o.a, o.b].map(s => s <= hk ? 90 : Math.floor(Math.asin(hk / s) / RAD)) };
}
// The free ends, in units, with the left strip al degrees and the right strip be degrees up from flat.
const stripsEnds = (o, al, be) => [[o.a * Math.cos(al * RAD), o.a * Math.sin(al * RAD)], [o.c - o.b * Math.cos(be * RAD), o.b * Math.sin(be * RAD)]];
// st: { al, be: the two angles in degrees, met: true when the free ends touch }
function stripsSvg(o, st, live) {
  const { hk, pad, W, H, amax } = stripsBox(o), k = o.k, u = o.unit || 'cm';
  const px = p => [pad[3] + p[0] * k, pad[0] + (hk - p[1]) * k];
  const ends = stripsEnds(o, st.al, st.be), A = px([0, 0]), B = px([o.c, 0]), P = px(ends[0]), Q = px(ends[1]);
  let s = '';
  if (st.met && st.al > 0.5) s += '<polygon class="bt-tri" points="' + [A, B, P].map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  s += stripLine(A, B) + stripLine(A, P) + stripLine(B, Q);
  if (!st.met) s += '<line class="bt-gap" x1="' + n1(P[0]) + '" y1="' + n1(P[1]) + '" x2="' + n1(Q[0]) + '" y2="' + n1(Q[1]) + '"/>';
  s += pinDot(A) + pinDot(B) + (st.met ? pinDot(P) : '');
  if (o.labs !== false) {
    const sa = Math.sin(st.al * RAD), ca = Math.cos(st.al * RAD), sb = Math.sin(st.be * RAD), cb = Math.cos(st.be * RAD), off = 22;
    s += lab((A[0] + B[0]) / 2, A[1] + 25, 'middle', o.c + ' ' + u);
    s += lab((A[0] + P[0]) / 2 - sa * off, (A[1] + P[1]) / 2 - ca * off + 5, sa > 0.25 ? 'end' : 'middle', o.a + ' ' + u);
    s += lab((B[0] + Q[0]) / 2 + sb * off, (B[1] + Q[1]) / 2 - cb * off + 5, sb > 0.25 ? 'start' : 'middle', o.b + ' ' + u);
    if (o.gapLab) s += lab((P[0] + Q[0]) / 2, Math.min(P[1], Q[1]) - 17, 'middle', o.gapLab);
  }
  if (live) [[P, o.a, st.al, 'left'], [Q, o.b, st.be, 'right']].forEach((e, i) => {
    s += '<circle class="bt-h" cx="' + n1(e[0][0]) + '" cy="' + n1(e[0][1]) + '" r="8"/><circle class="bt-hit" data-i="' + i + '" cx="' + n1(e[0][0]) + '" cy="' + n1(e[0][1]) + '" r="18" tabindex="0" role="slider" aria-label="Free end of the ' + e[1] + ' ' + u + ' strip, on the ' + e[3] +
      '" aria-valuemin="0" aria-valuemax="' + amax[i] + '" aria-valuenow="' + Math.round(e[2]) + '" aria-valuetext="' + Math.round(e[2]) + ' degrees up from flat"/>';
  });
  return '<svg class="bt-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + (o.say || 'Three strips') + '">' + s + '</svg>';
}
// A still picture. pose: 'flat' (both short strips lying along the long one), 'met' (the ends touching) or [al, be].
function stripsPic(o, pose) {
  const sol = stripsMeet(o);
  const st = pose === 'met' ? { al: sol[0], be: sol[1], met: true } : pose === 'flat' ? { al: 0, be: 0, met: o.a + o.b === o.c } : { al: pose[0], be: pose[1], met: false };
  return '<div class="bt-pic" style="' + picW(stripsBox(o).W, o.s) + '">' + stripsSvg(o, st, false) + '</div>';
}
// The strips on a card. The student swings the two shorter strips: drag a free end, use the arrow keys on it, or
// move the two sliders. The line under the picture gives the gap between the free ends. When the free ends come
// within a few millimetres of each other they snap together (if the lengths allow it), and let go when moved on.
// onchange() is called after every move. met(): the ends touch. moved(): the student has moved a strip.
function makeStrips(host, o, ctx, onchange) {
  o = Object.assign({ unit: 'cm' }, o);
  const box = stripsBox(o), sol = stripsMeet(o), tol = 0.035 * o.c + 0.1;
  const raw = [box.amax[0], box.amax[1]];           // what the controls say; the picture shows the snapped state
  let locked = false, moved = false, drag = null;
  const wrap = h('<div class="bt-strips"><div class="bt-pic" style="' + picW(box.W, o.s) + '"></div><p class="bt-read" aria-live="polite"></p><div class="bt-sls">' +
    [0, 1].map(i => '<div class="slider bt-sl"><span class="end">' + (i ? 'Right' : 'Left') + ' strip</span><input type="range" min="0" max="' + box.amax[i] + '" step="1" aria-label="Angle of the ' + (i ? o.b : o.a) + ' ' + o.unit + ' strip, in degrees up from flat"></div>').join('') + '</div></div>');
  const pic = $('.bt-pic', wrap), read = $('.bt-read', wrap), inps = [...wrap.querySelectorAll('input')];
  const gap = () => { const e = stripsEnds(o, raw[0], raw[1]); return Math.hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]); };
  const met = () => !!sol && gap() < tol;
  const state = () => met() ? { al: sol[0], be: sol[1], met: true } : { al: raw[0], be: raw[1], met: false };
  // the strips cross when the free end of each has gone past the other strip
  function crossed() {
    const e = stripsEnds(o, raw[0], raw[1]), side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const A = [0, 0], B = [o.c, 0];
    return side(A, e[0], B) * side(A, e[0], e[1]) < 0 && side(B, e[1], A) * side(B, e[1], e[0]) < 0;
  }
  function draw(focus) {
    const st = state();
    pic.innerHTML = stripsSvg(o, st, !locked);
    read.textContent = st.met ? 'The free ends meet.' : (crossed() ? 'The strips cross. ' : '') + 'Gap between the free ends: ' + gap().toFixed(1) + ' ' + o.unit + '.';
    inps.forEach((inp, i) => { inp.value = Math.round(raw[i]); inp.style.setProperty('--fill', (raw[i] / box.amax[i] * 100) + '%'); });
    if (focus != null) { const el = pic.querySelector('.bt-hit[data-i="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function move(i, deg, focus) {
    if (locked) return;
    raw[i] = Math.max(0, Math.min(box.amax[i], deg));
    moved = true;
    draw(focus);
    if (onchange) onchange();
  }
  inps.forEach((inp, i) => inp.addEventListener('input', () => move(i, +inp.value)));
  pic.addEventListener('pointerdown', e => {
    const el = e.target.closest('.bt-hit');
    if (locked || !el) return;
    drag = +el.dataset.i;
    try { pic.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });
  pic.addEventListener('pointermove', e => {
    if (drag === null) return;
    const r = $('svg', pic).getBoundingClientRect(), f = box.W / r.width;
    const x = ((e.clientX - r.left) * f - box.pad[3]) / o.k, y = box.hk - ((e.clientY - r.top) * f - box.pad[0]) / o.k;
    move(drag, Math.atan2(Math.max(0, y), drag ? o.c - x : x) / RAD);
  });
  const drop = () => { drag = null; };
  pic.addEventListener('pointerup', drop);
  pic.addEventListener('pointercancel', drop);
  pic.addEventListener('keydown', e => {
    const el = e.target.closest('.bt-hit');
    if (!el) return;
    const d = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 2 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -2 : 0;
    if (!d) return;
    e.preventDefault(); e.stopPropagation();
    move(+el.dataset.i, raw[+el.dataset.i] + d, +el.dataset.i);
  });
  draw();
  host.append(wrap);
  return {
    met, moved: () => moved,
    flat: () => raw[0] < 3 && raw[1] < 3,
    gap,
    set(al, be) { raw[0] = al; raw[1] = be; draw(); },
    solve() { if (sol) { raw[0] = sol[0]; raw[1] = sol[1]; } else { raw[0] = 0; raw[1] = 0; } draw(); },
    lock() { locked = true; $('.bt-sls', wrap).hidden = true; draw(); }
  };
}

/* ---------- two sides on a hinge, and the third side still to find ---------- */
// The side of length c lies flat, the side of length a is hinged at its left end and stands at ang degrees, and
// the third side is a dashed blue line. o: { a, c, ang, k, unit, q: the label on the third side ('?' or its
// length), pad, s, say }
function hingePic(o) {
  const al = o.ang * RAD, u = o.unit || 'cm', k = o.k, pad = o.pad || [22, 34, 32, 34];
  const tip = [o.a * Math.cos(al), o.a * Math.sin(al)], x0 = Math.min(0, tip[0]);
  const W = pad[3] + (o.c - x0) * k + pad[1], H = pad[0] + tip[1] * k + pad[2];
  const px = p => [pad[3] + (p[0] - x0) * k, pad[0] + (tip[1] - p[1]) * k];
  const A = px([0, 0]), B = px([o.c, 0]), P = px(tip);
  const s = '<line class="bt-q" x1="' + n1(P[0]) + '" y1="' + n1(P[1]) + '" x2="' + n1(B[0]) + '" y2="' + n1(B[1]) + '"/>' + stripLine(A, B) + stripLine(A, P) + pinDot(A) +
    beside(A, B, P, o.c + ' ' + u) + beside(A, P, B, o.a + ' ' + u) + beside(P, B, A, o.q, 'bt-lq');
  return '<div class="bt-pic" style="' + picW(W, o.s) + '"><svg class="bt-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + o.say + '">' + s + '</svg></div>';
}

// Loose rails lying side by side, drawn to scale, each with its length at its right-hand end. o: { lens, unit, k, s, say }
function railsPic(o) {
  const k = o.k, gapY = 30, W = 12 + Math.max(...o.lens) * k + 56, H = 14 + (o.lens.length - 1) * gapY + 16;
  const s = o.lens.map((len, i) => { const y = 14 + i * gapY; return stripLine([12, y], [12 + len * k, y]) + lab(12 + len * k + 14, y + 5.5, 'start', len + ' ' + o.unit); }).join('');
  return '<div class="bt-pic" style="' + picW(W, o.s) + '"><svg class="bt-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + o.say + '">' + s + '</svg></div>';
}

/* ---------- makeFrame: a frame of hinged strips ---------- */
// o: { n: 3, 4 or 5 strips,
//      t: how far it has been pushed over, from 0 (as built) to 1,
//      braces: [[i, j], ...] extra strips between corners (blue). Corners are numbered anticlockwise from the
//              bottom left: 0 and 1 are the ends of the bottom strip.
//      dbl: [i, j] a second strip laid along a side (4 strips only: the student tapped two corners that are
//           already joined),
//      tap: true makes the corners buttons (4 strips only): the student taps two to join them with a brace,
//      sel: the corners tapped, fit: true crops the picture to the frame as it stands (stills),
//      k: pixels to a unit, pad: pixels around, s: scale on the page, say: the description }
// A frame of 3 strips never moves. One of 4 moves until it has a brace along a diagonal. One of 5 moves freely
// with no brace; with the one brace [0, 2] its right-hand part is a fixed triangle and the rest still moves
// (add that brace only at t = 0); with two braces it is rigid.
const FRAME_BOX = { 3: [0, 8, 5.2], 4: [0, 11.2, 5.5], 5: [-0.9, 9.2, 8.4] };      // [left, right, top] in units, for every position
const CORNERS = ['bottom left', 'bottom right', 'top right', 'top left'];
const hasBrace = (o, i, j) => (o.braces || []).some(b => (b[0] === i && b[1] === j) || (b[0] === j && b[1] === i));
const frameRigid = o => o.n === 3 || (o.braces || []).length >= (o.n === 4 ? 1 : 2);
// the higher of the two points that are r1 from P and r2 from Q
function meet2(P, r1, Q, r2) {
  const dx = Q[0] - P[0], dy = Q[1] - P[1], d = Math.hypot(dx, dy);
  const along = (r1 * r1 - r2 * r2 + d * d) / (2 * d), up = Math.sqrt(Math.max(0, r1 * r1 - along * along));
  const fx = P[0] + along * dx / d, fy = P[1] + along * dy / d;
  const c1 = [fx - up * dy / d, fy + up * dx / d], c2 = [fx + up * dy / d, fy - up * dx / d];
  return c1[1] >= c2[1] ? c1 : c2;
}
// The corners, in units.
function framePts(o) {
  const t = o.t || 0;
  if (o.n === 3) return [[0, 0], [8, 0], [4.8125, Math.sqrt(49 - 4.8125 * 4.8125)]];        // sides 8, 6 and 7
  if (o.n === 4) { const th = (90 - 35 * t) * RAD, D = [5.5 * Math.cos(th), 5.5 * Math.sin(th)]; return [[0, 0], [8, 0], [D[0] + 8, D[1]], D]; }
  const held = hasBrace(o, 0, 2), al = (100 - (held ? 24 : 40) * t) * RAD, be = (80 - (held ? 0 : 28 * t)) * RAD, r = 4.6;
  const E = [r * Math.cos(al), r * Math.sin(al)], C = [6 + r * Math.cos(be), r * Math.sin(be)];
  return [[0, 0], [6, 0], C, meet2(E, r, C, r), E];
}
function frameBox(o) {
  const pad = o.pad == null ? 22 : o.pad;
  let b = FRAME_BOX[o.n];
  if (o.fit) { const p = framePts(o); b = [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]; }
  return { b, pad, W: pad * 2 + (b[1] - b[0]) * o.k, H: pad * 2 + b[2] * o.k };
}
function frameSvg(o, live) {
  const { b, pad, W, H } = frameBox(o), k = o.k, n = o.n, sel = o.sel || [];
  const pts = framePts(o).map(p => [pad + (p[0] - b[0]) * k, pad + (b[2] - p[1]) * k]);
  let s = pts.map((p, i) => stripLine(p, pts[(i + 1) % n])).join('');
  if (o.dbl) s += stripLine(pts[o.dbl[0]], pts[o.dbl[1]], 'bt-br');
  (o.braces || []).forEach(br => { s += stripLine(pts[br[0]], pts[br[1]], 'bt-br'); });
  s += pts.map(pinDot).join('');
  sel.forEach(i => { s += '<circle class="bt-ring" cx="' + n1(pts[i][0]) + '" cy="' + n1(pts[i][1]) + '" r="10"/>'; });
  if (live && o.tap) pts.forEach((p, i) => {
    s += '<circle class="bt-hit" data-i="' + i + '" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="17" tabindex="0" role="button" aria-pressed="' + sel.includes(i) + '" aria-label="The ' + CORNERS[i] + ' corner"/>';
  });
  return '<svg class="bt-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A frame of ' + n + ' strips hinged at the corners') + '">' + s + '</svg>';
}
// A still frame, as HTML.
const framePic = o => '<div class="bt-pic" style="' + picW(frameBox(o).W, o.s) + '">' + frameSvg(o, false) + '</div>';
// A frame on a card, with a Push button under it. Push leans the frame over (and back, on the next press) unless
// it is rigid; then the frame stays where it is and a line under it says so.
// With o.tap (4 strips) the student taps two corners to join them: two opposite corners make a brace, two
// corners that are already joined get a second strip along that side, which holds nothing.
// onchange() is called after a push or a tap (on(fn) sets it later). pushed(): Push has been used. braced(): a brace along a diagonal is in place.
function makeFrame(host, o, ctx, onchange) {
  o = Object.assign({ t: 0, braces: [], sel: [], dbl: null }, o);
  let cb = onchange || null;
  const wrap = h('<div class="bt-frame"><div class="bt-pic" style="' + picW(frameBox(o).W, o.s) + '"></div><div class="bt-push"><button type="button" class="bt-btn">Push</button><p class="bt-read" aria-live="polite"></p></div></div>');
  const pic = $('.bt-pic', wrap), btn = $('.bt-btn', wrap), read = $('.bt-read', wrap);
  let locked = false, pushed = false, raf = 0, shake = 0;
  function draw(focus) {
    pic.innerHTML = frameSvg(o, !locked);
    if (focus != null) { const el = pic.querySelector('.bt-hit[data-i="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function push() {
    pushed = true;
    stop();
    if (frameRigid(o)) {
      read.textContent = 'It does not move.';
      pic.classList.remove('bt-shake'); void pic.offsetWidth; pic.classList.add('bt-shake');
      clearTimeout(shake); shake = setTimeout(() => pic.classList.remove('bt-shake'), 400);
    } else {
      read.textContent = '';
      const from = o.t, to = o.t > 0.5 ? 0 : 1, t0 = performance.now(), dur = REDUCE ? 0 : 450;
      const step = now => {
        const u = dur ? Math.max(0, Math.min(1, (now - t0) / dur)) : 1;
        o.t = from + (to - from) * u * u * (3 - 2 * u);
        draw();
        raf = u < 1 ? requestAnimationFrame(step) : 0;
      };
      if (dur) raf = requestAnimationFrame(step); else step(t0);
    }
    if (cb) cb();
  }
  btn.onclick = push;
  function join() {
    const s = o.sel, n = o.n;
    o.braces = []; o.dbl = null;
    if (s.length === 2) { const d = Math.abs(s[0] - s[1]); if (d === 1 || d === n - 1) o.dbl = s.slice(); else o.braces = [s.slice()]; }
  }
  function tap(i, byKey) {
    if (locked || !o.tap) return;
    stop();
    const at = o.sel.indexOf(i);
    if (at >= 0) o.sel.splice(at, 1); else if (o.sel.length === 2) o.sel = [i]; else o.sel.push(i);
    join();
    read.textContent = '';
    draw(byKey ? i : null);
    if (cb) cb();
  }
  pic.addEventListener('click', e => { const el = e.target.closest('.bt-hit'); if (el) tap(+el.dataset.i, false); });
  pic.addEventListener('keydown', e => {
    const el = e.target.closest('.bt-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(+el.dataset.i, true);
  });
  draw();
  host.append(wrap);
  return {
    pushed: () => pushed,
    on(fn) { cb = fn; },
    sel: () => o.sel.slice(),
    braced: () => frameRigid(o),
    set(pair) { stop(); o.sel = pair.slice(); join(); draw(); },
    update(more2) { stop(); Object.assign(o, more2); read.textContent = ''; draw(); },
    lock() { locked = true; o.sel = []; draw(); }
  };
}

/* ---------- cards ---------- */
// the strips on each card: left, right and long, each drawn to scale
const S1 = { a: 4, b: 5, c: 12, k: 21, say: 'Three strips: one of 12 centimetres lying flat, with a 4 centimetre strip hinged at its left end and a 5 centimetre strip hinged at its right end' };
const S2 = { a: 6, b: 7, c: 10, k: 25, hk: 5.6, say: 'Three strips: one of 10 centimetres lying flat, with a 6 centimetre strip hinged at its left end and a 7 centimetre strip hinged at its right end' };
const S3 = { a: 6, b: 8, c: 14, k: 18, hk: 5.2, say: 'Three strips: one of 14 centimetres lying flat, with a 6 centimetre strip hinged at its left end and an 8 centimetre strip hinged at its right end' };
const S9 = { a: 5, b: 7, c: 8, k: 29, hk: 5.2, say: 'Three strips: one of 8 centimetres lying flat, with a 5 centimetre strip hinged at its left end and a 7 centimetre strip hinged at its right end' };
const S8 = { a: 2, b: 5, c: 8, k: 28, hk: 1.2, unit: 'm', gapLab: '1 m', say: 'The 8 metre rail with the 2 metre rail and the 5 metre rail lying flat along it from its two ends. There is a gap of 1 metre between them' };
const S15 = { a: 4, b: 5, c: 9, k: 24, hk: 1.2, say: 'A 9 centimetre strip with a 4 centimetre strip and a 5 centimetre strip lying flat along it. Their free ends just touch' };
const small = (o, k, hk) => more(o, { k, hk, pad: [14, 44, 32, 44] });
const H6 = { a: 5, c: 9, ang: 60, k: 24, q: '?', say: 'A 9 centimetre side lying flat, with a 5 centimetre side hinged at its left end. A dashed line marked with a question mark joins their free ends: the third side' };
const H7 = { a: 7, c: 12, ang: 55, k: 19, q: '?', say: 'A 12 centimetre side lying flat, with a 7 centimetre side hinged at its left end. A dashed line marked with a question mark joins their free ends: the third side' };
const R8 = { lens: [2, 5, 8], unit: 'm', k: 30, say: 'Three fence rails lying side by side: 2 metres, 5 metres and 8 metres long' };
const F4 = { n: 4, k: 24, say: 'A frame of four strips hinged at the corners. The top and bottom strips are the same length, and so are the two side strips' };
const F5 = { n: 5, k: 19, say: 'A frame of five strips hinged at the corners' };
const F3 = { n: 3, k: 24, say: 'A frame of three strips hinged at the corners: a triangle' };

// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1): draws the picture and returns it, label, post, ans, fb(v, pic): feedback for one wrong value,
//      hint: feedback for any other, win, done(pic), recap }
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
      return (q.fb && q.fb(v, pic)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic); },
    solve() { ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};

const cards = [

/* 1 */ {
  prompt: 'Three strips are 12 cm, 4 cm and 5 cm long. Swing the two short strips and try to make a triangle. What do you find?',
  sub: 'Builders, tent makers and bridge designers all need to know which lengths will close up into a triangle. Drag the blue ends, or use the sliders.',
  why: () => whyBox(stripsPic(small(more(S1, { gapLab: '3 cm' }), 20, 1.2), 'flat'), 19, [
    'Lying flat, the two short strips reach as far along the 12 cm strip as they ever can: ' + mx('4 + 5 = 9 cm') + '.',
    'That leaves a gap of ' + mx('12 − 9 = 3 cm') + '. Lifting the strips only moves their ends further apart, so they never meet.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeStrips(stage, S1, ctx);
    const ch = makeChoices(ctl, ['They make a triangle', 'The short strips are too long', 'The two short strips cannot reach each other'], ctx);
    ch.wrap.classList.add('bt-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Three strips do not always close up. Swing both short strips down towards each other and read the gap under the picture. Do the free ends ever touch?';
        return 'Lay both short strips flat along the 12 cm strip. Is there a gap between their free ends, or do they overlap?';
      },
      win: () => 'They cannot reach each other. Even lying flat they cover only ' + mx('4 + 5 = 9 cm') + ' of the 12 cm strip, so there is always a gap.',
      won() { ch.mark(2, 'good'); ch.lock(); pic.set(0, 0); pic.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 2 */ {
  prompt: 'These strips are 10 cm, 6 cm and 7 cm long. Swing the two shorter strips until their free ends meet.',
  sub: 'The gap between the free ends is shown under the picture.',
  why: () => whyBox(stripsPic(small(S2, 20, 4.4), 'met'), 16, [
    'Together the two shorter strips are ' + mx('6 + 7 = 13 cm') + ' long. That is more than the 10 cm strip they have to reach across.',
    'With 3 cm to spare, the strips can lift off the long strip and still touch, so the three strips close up into a triangle.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeStrips(stage, S2, ctx, () => ctx.touch(true));
    return {
      check() {
        if (pic.met()) return true;
        if (pic.flat()) return 'Lying flat, the two strips overlap, so there is length to spare. Lift both strips until their free ends come together.';
        return 'The free ends are still ' + pic.gap().toFixed(1) + ' cm apart. Move one strip, then the other, and watch the gap shrink.';
      },
      win: () => 'The ends meet, and the three strips make a triangle. The two shorter strips are ' + mx('6 + 7 = 13 cm') + ' together, which is more than 10 cm.',
      won() { pic.lock(); },
      solve() { pic.solve(); }
    };
  }
},

/* 3 */ {
  prompt: 'Now the strips are 14 cm, 6 cm and 8 cm long. Swing the two shorter strips. What happens when their free ends meet?',
  why: () => whyBox(stripsPic(small(S3, 15, 1.2), 'flat'), 19, [
    mx('6 + 8 = 14 cm') + ', exactly the length of the long strip. The free ends touch only when both strips lie flat along it.',
    'Lift either strip and its end moves away from the other, so there is no room inside for a triangle. A flat line is not a triangle.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeStrips(stage, S3, ctx);
    const ch = makeChoices(ctl, ['They make a triangle', 'They lie flat along the long strip', 'They cannot reach each other'], ctx);
    ch.wrap.classList.add('bt-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'A triangle needs space inside it. Swing the strips until the free ends meet, then look at where the two strips are.';
        return 'Lower both strips all the way and read the line under the picture. Add the two shorter lengths and compare the total with 14 cm.';
      },
      win: () => 'They lie flat. ' + mx('6 + 8 = 14 cm') + ' is exactly the long strip, so the ends touch only when there is no height left for a triangle.',
      won() { ch.mark(1, 'good'); ch.lock(); pic.set(0, 0); pic.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Three lengths make a triangle only when the two shorter lengths together are <b>longer</b> than the longest.',
  sub: 'In the first picture, 6 cm + 7 cm is more than 10 cm, so the ends meet above the long strip. In the second, 4 cm + 5 cm is less than 12 cm, so they never meet. When the two add to exactly the longest, the strips lie flat.',
  show(stage) { stage.append(h('<div class="bt-row">' + stripsPic(small(S2, 17, 4.4), 'met') + stripsPic(small(S1, 15, 3.6), [40, 40]) + '</div>')); }
},

/* 5 */ {
  prompt: 'No strips this time. Decide whether each set of three lengths makes a triangle.',
  sub: 'Find the longest length, then add the other two.',
  why: () => whyBox('<div class="bt-col">' + stripsPic(more(small(more(S15, { a: 2, b: 7 }), 17, 1.2), { say: 'A 9 centimetre strip with a 2 centimetre strip and a 7 centimetre strip lying flat along it. Their free ends just touch' }), 'flat') + '</div>', 15, [
    mx('3 + 4 = 7') + ' is less than 8, and ' + mx('2 + 7 = 9') + ' is exactly 9 (the strips lie flat, as in the picture). Those two sets do not make a triangle.',
    mx('5 + 6 = 11') + ' is more than 10, and ' + mx('7 + 7 = 14') + ' is more than 13. Those two sets do.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const add = 'Not every set of three lengths closes up. ';
    const pk = makePick(ctl, [
      { lab: '8 cm, 3 cm, 4 cm', ans: 1, why: [add + 'Look at 8 cm, 3 cm, 4 cm. Add the two shorter lengths. Can they reach across the longest?', ''] },
      { lab: '6 cm, 10 cm, 5 cm', ans: 0, why: ['', 'Look at 6 cm, 10 cm, 5 cm. Add the two shorter lengths and compare the total with the longest.'] },
      { lab: '9 cm, 2 cm, 7 cm', ans: 1, why: [add + 'Look at 9 cm, 2 cm, 7 cm. The two shorter lengths add to exactly the longest. What did the strips do when that happened?', ''] },
      { lab: '7 cm, 13 cm, 7 cm', ans: 0, why: ['', 'Look at 7 cm, 13 cm, 7 cm. Two sides can be equal. Add the two shorter lengths and compare the total with 13 cm.'] }
    ], ['Makes a triangle', 'Does not'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'Two sets work: ' + mx('5 + 6') + ' is more than 10 and ' + mx('7 + 7') + ' is more than 13. Two do not: ' + mx('3 + 4') + ' is less than 8, and ' + mx('2 + 7') + ' is only equal to 9.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 6 */ {
  prompt: 'Two sides of a triangle are 5 cm and 9 cm. Choose every length that could be the third side.',
  sub: 'The third side might be the longest side, or it might not.',
  why: () => whyBox('<div class="bt-row">' + hingePic({ a: 5, c: 9, ang: 38.94, k: 11, q: '6 cm', say: 'A triangle with sides of 9 centimetres, 5 centimetres and 6 centimetres' }) + hingePic({ a: 5, c: 9, ang: 134.43, k: 11, q: '13 cm', say: 'A triangle with sides of 9 centimetres, 5 centimetres and 13 centimetres. The hinge between the two given sides is opened wide' }) + '</div>', 22, [
    '6 cm works: ' + mx('5 + 6 = 11') + ' is more than 9. So does 13 cm, which is then the longest side: ' + mx('5 + 9 = 14') + ' is more than 13.',
    '3 cm is too short (' + mx('5 + 3 = 8') + '). 4 cm and 14 cm only make flat lines: ' + mx('5 + 4 = 9') + ' and ' + mx('5 + 9 = 14') + ' are equal to the longest side, not more.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(hingePic(H6)));
    const ch = makeChoices(ctl, ['3 cm', '4 cm', '6 cm', '13 cm', '14 cm'].map(mx), ctx, true);
    ch.wrap.classList.add('bt-five');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 2 && s.includes(2) && s.includes(3)) return true;
        if (s.includes(0)) { ch.mark(0, 'bad'); return 'Try 3 cm. The longest side is then 9 cm. Can a 5 cm side and a 3 cm side reach across it?'; }
        if (s.includes(1)) { ch.mark(1, 'bad'); return 'Try 4 cm. The two shorter sides are then 5 cm and 4 cm. Compare their total with 9 cm: is it more, or only equal?'; }
        if (s.includes(4)) { ch.mark(4, 'bad'); return 'With 14 cm, the third side is the longest. Compare it with the other two sides added together: are they more, or only equal?'; }
        if (s.includes(3)) return 'There is one more. The third side does not have to be the longest: test each shorter length with the 5 cm side against 9 cm.';
        return 'There is one more. Remember that the third side could be the longest of the three.';
      },
      win: () => '6 cm and 13 cm. The third side has to be longer than ' + mx('9 − 5 = 4 cm') + ' and shorter than ' + mx('9 + 5 = 14 cm') + '.',
      won() { [2, 3].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([2, 3]); }
    };
  }
},

/* 7 */ {
  prompt: 'Two sides of a triangle are 7 cm and 12 cm. The third side must be shorter than what length?',
  sub: 'Picture the hinge between the two sides opening wider and wider.',
  why: () => whyBox(hingePic({ a: 7, c: 12, ang: 162.7, k: 11, q: '18.8 cm', say: 'The hinge opened almost flat: sides of 7 centimetres and 12 centimetres almost in a straight line, and a third side of 18.8 centimetres' }), 19, [
    'Open the hinge almost flat and the third side is almost ' + mx('7 + 12 = 19 cm') + ' long. Here it is 18.8 cm.',
    'At 19 cm the two sides would lie in one straight line, with no triangle. So the third side must be shorter than 19 cm.'
  ]),
  build: typed({
    draw: stage => { stage.append(h(hingePic(H7))); return null; },
    label: 'Shorter than', post: 'cm', ans: 19,
    fb: v => v === 12 ? 'The third side can be longer than 12 cm. Then it is the longest side, and the 7 cm and 12 cm sides together have to be longer than it.'
      : v === 18 ? '18 cm works, but so does 18.5 cm. Find the length the third side can get close to but never reach, where the other two sides lie in one straight line.'
      : v === 5 ? 'That subtracts the two sides. This question is about how long the third side can get: picture the hinge opening wide. How far do the two sides reach when they lie in one straight line?'
      : v === 84 ? 'That multiplies the two sides. Think of the strips: laid end to end in a straight line, how far do a 7 cm strip and a 12 cm strip reach?'
      : v === 7 ? 'The third side can be longer than 7 cm. If it is the longest side, the 7 cm and 12 cm sides together have to be longer than it.' : '',
    hint: 'If the third side is the longest, the other two together must be longer than it. How far do 7 cm and 12 cm reach when they lie in one straight line?',
    win: mx('7 + 12 = 19 cm') + '. If the third side were 19 cm or more, the other two sides could at best lie flat along it, with no triangle.',
    recap: 'The third side must be shorter than ' + mx('7 + 12 = 19 cm') + '.'
  }),
  then: {
    prompt: 'And the third side must be longer than what length?',
    sub: 'Now picture the hinge closing. The 12 cm side is the longest.',
    why: () => whyBox(hingePic({ a: 7, c: 12, ang: 8.9, k: 14, pad: [30, 34, 32, 34], q: '5.2 cm', say: 'The hinge almost closed: the 7 centimetre side lies almost along the 12 centimetre side, and a third side of 5.2 centimetres joins their ends' }), 16, [
      'Close the hinge and the 7 cm side lies almost along the 12 cm side. The third side only has to cover what is left: just over ' + mx('12 − 7 = 5 cm') + '. Here it is 5.2 cm.',
      'Check with the rule: ' + mx('7 + 5 = 12') + ' is only equal to the longest side, so the third side must be longer than 5 cm.'
    ]),
    build: typed({
      draw: (stage, p1) => null,
      label: 'Longer than', post: 'cm', ans: 5,
      fb: v => v === 7 ? 'The third side can be shorter than 7 cm. The 12 cm side is then the longest, and the third side and the 7 cm side together must be longer than 12 cm.'
        : v === 6 ? '6 cm works, but so does 5.5 cm. Find the length where the third side and the 7 cm side together are only equal to 12 cm.'
        : v === 19 ? 'That is the length it must be shorter than. Now the third side is one of the two shorter sides: with the 7 cm side, it has to reach across 12 cm.'
        : v === 0 || v === 1 ? 'Try a 2 cm third side. Could a 2 cm side and a 7 cm side reach across the 12 cm side?'
        : v === 12 ? 'The third side can be shorter than 12 cm. With the 7 cm side, it has to be able to reach across the 12 cm side.' : '',
      hint: 'The third side and the 7 cm side together must be longer than 12 cm. What length would make them only equal to 12 cm?',
      win: mx('12 − 7 = 5 cm') + '. A third side of 5 cm or less, with the 7 cm side, could at best lie flat along the 12 cm side. So the third side is between 5 cm and 19 cm.'
    })
  }
},

/* 8 */ {
  prompt: 'Leo has three fence rails: 2 m, 5 m and 8 m long. He wants to use them as the three sides of a triangular garden bed. Can he?',
  why: () => whyBox(stripsPic(more(S8, { k: 30, pad: [26, 40, 32, 40] }), 'flat'), 20, [
    'The two shorter rails together are ' + mx('2 + 5 = 7 m') + ', which is less than the 8 m rail.',
    'Laid along the 8 m rail from its two ends, they leave a gap of 1 m, and turning them only widens it. ' + mx('2 + 8') + ' being more than 5 does not help: the test uses the two shorter lengths.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(railsPic(R8)));
    const ch = makeChoices(ctl, ['Yes: any three rails make a triangle', 'Yes: 2 m + 8 m is more than 5 m', 'No: 2 m + 5 m is less than 8 m', 'No: the three rails are all different lengths'], ctx);
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Think back to the strips of 12 cm, 4 cm and 5 cm. Three lengths close up only if the two shorter ones can reach across the longest.';
        if (s === 1) return 'That sum uses the longest rail. The longest rail is the one the other two have to reach across, so add the two shorter rails.';
        return 'A triangle can have three different side lengths: 10 cm, 6 cm and 7 cm made one. What matters is whether the two shorter rails can reach across the longest.';
      },
      win: () => 'No. ' + mx('2 + 5 = 7 m') + ' is less than 8 m, so the two shorter rails cannot meet.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 9 */ {
  prompt: 'Strips of 8 cm, 5 cm and 7 cm do make a triangle. How many different triangles can these three strips make?',
  sub: 'Swing the strips and count the places where the free ends meet.',
  why: () => whyBox('<div class="bt-row">' + stripsPic(small(S9, 15, 4.6), 'met') + stripsPic(more(small(more(S9, { a: 7, b: 5 }), 15, 4.6), { say: 'The same triangle flipped over: the 7 centimetre strip is now on the left and the 5 centimetre strip on the right' }), 'met') + '</div>', 27, [
    'The free ends meet at one point only. Move either strip away from it and a gap opens.',
    'Swap the two shorter strips and you get the mirror image: the same triangle flipped over, with the same three sides and the same three angles.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeStrips(stage, S9, ctx);
    const ch = makeChoices(ctl, ['Exactly one, though it can be turned or flipped', 'Two', 'As many as you like'], ctx);
    ch.wrap.classList.add('bt-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'Flipping a triangle over gives its mirror image, with the same sides and the same angles. Is there a second place, with different angles, where the free ends meet?';
        return 'Swing the strips and watch the gap under the picture. At how many places does it close?';
      },
      win: () => 'Exactly one. The ends meet at a single point, so three side lengths fix the shape of the triangle. Turning it or flipping it does not make a new one.',
      won() { ch.mark(0, 'good'); ch.lock(); pic.solve(); pic.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 10 */ {
  prompt: 'This quadrilateral is a frame of four strips, hinged at the corners. Push it. What happens?',
  why: () => whyBox('<div class="bt-row">' + framePic(more(F4, { k: 13, t: 0, fit: true, pad: 10 })) + framePic(more(F4, { k: 13, t: 1, fit: true, pad: 10, say: 'The same frame pushed over. It is now a leaning parallelogram' })) + '</div>', 18, [
    'Each strip keeps its length, but every corner is a hinge, so the angles can change.',
    'The same four lengths make a rectangle, a leaning parallelogram and every shape in between. Four side lengths do not fix one quadrilateral.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeFrame(stage, F4, ctx);
    const ch = makeChoices(ctl, ['It keeps its shape', 'It changes shape'], ctx);
    return {
      pic,
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        return pic.pushed() ? 'The strips keep their lengths. Push again and watch the corners: do the angles stay the same?' : 'Tap Push under the frame and watch the corners.';
      },
      win: () => 'It changes shape. The strips keep their lengths, but the angles at the hinges change, so the same four lengths make many different quadrilaterals.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); },
      recap: () => 'A frame of four hinged strips changes shape when it is pushed.'
    };
  },
  then: {
    prompt: 'Tap two corners to join them with one more strip, a brace, so that the frame can no longer move.',
    sub: 'Push the frame to test your brace.',
    why: () => whyBox(framePic(more(F4, { k: 16, t: 0, fit: true, pad: 10, braces: [[0, 2]], say: 'The frame with a brace from the bottom left corner to the top right corner. The brace cuts it into two triangles' })), 12, [
      'A brace between opposite corners cuts the frame into two triangles. Each triangle has three fixed side lengths, so neither can change shape.',
      'A second strip along a side holds nothing: the corners at its ends can still turn.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pic = p1.pic;
      pic.update({ tap: true, sel: [], braces: [], dbl: null });
      const note = h('<p class="bt-note">Tap a corner, then another. Tap a corner again to take it away.</p>');
      ctl.append(note);
      pic.on(() => ctx.touch(pic.sel().length === 2));
      return {
        check() {
          if (pic.braced()) return true;
          return 'Those two corners already have a strip between them. Push the frame: the corners still turn. Join two corners that are not joined yet.';
        },
        win: () => 'The brace cuts the frame into two triangles, and a triangle cannot change shape. Push it: nothing moves.',
        won() { pic.on(null); pic.lock(); note.remove(); },
        solve() { pic.set([0, 2]); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Three side lengths fix one triangle, so a triangle is <b>rigid</b>: it cannot change shape. Four side lengths do not fix a quadrilateral.',
  sub: 'A brace along a <b>diagonal</b>, from one corner to the opposite corner, cuts a quadrilateral into two triangles. Then it is rigid too.',
  show(stage) { stage.append(h('<div class="bt-row">' + framePic(more(F3, { k: 20, fit: true, pad: 12 })) + framePic(more(F4, { k: 20, t: 0.6, fit: true, pad: 12, braces: [[1, 3]], say: 'A leaning frame of four strips with a brace along one diagonal, which cuts it into two triangles' })) + '</div>')); }
},

/* 12 */ {
  prompt: 'A garden gate was built as a rectangle, but it has sagged into a parallelogram. Which extra piece of timber will stop it sagging?',
  why: () => whyBox(framePic(more(F4, { k: 15, t: 0.5, fit: true, pad: 10, braces: [[0, 2]], say: 'The gate with a piece of timber from one corner to the opposite corner, which cuts it into two triangles' })), 13, [
    'A piece from corner to opposite corner cuts the gate into two triangles. Each has three fixed sides, so the gate can no longer change shape.',
    'A rail across the middle makes two smaller four-sided frames, and each of those can still lean. A taller post changes no angle.'
  ]),
  build(stage, ctl, ctx) {
    const gate = { k: 22, t: 0.5, fit: true, pad: 12, say: 'A gate made of four pieces of timber. It leans to one side: a parallelogram' };
    const box = h('<div class="bt-hold">' + framePic(more(F4, gate)) + '</div>');
    stage.append(box);
    const ch = makeChoices(ctl, ['A second rail across the middle', 'A piece from one corner to the opposite corner', 'A taller post'], ctx);
    ch.wrap.classList.add('bt-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'A rail across the middle cuts the gate into two smaller frames. Count the sides of each one. Can a frame with that many sides lean?';
        return 'A taller post does not stop the corners of the gate turning. Which piece would make triangles inside the gate?';
      },
      win: () => 'A piece from corner to opposite corner, along a diagonal. It cuts the gate into two triangles, and triangles are rigid.',
      won() { ch.mark(1, 'good'); ch.lock(); box.innerHTML = framePic(more(F4, more(gate, { braces: [[0, 2]], say: 'The gate with a piece of timber along one diagonal' }))); },
      solve() { ch.set([1]); }
    };
  }
},

/* 13 */ {
  prompt: 'This frame has five strips. A brace is an extra strip along a diagonal. What is the smallest number of braces that makes the frame rigid?',
  sub: 'Push the frame first.',
  why: () => whyBox(framePic(more(F5, { k: 14, fit: true, pad: 10, braces: [[0, 2], [0, 3]], say: 'The frame of five strips with two braces from its bottom left corner. They cut it into three triangles' })), 11, [
    'One brace cuts the frame into a triangle and a four-sided part, and the four-sided part can still lean.',
    'A second brace cuts that part into two triangles. Now the frame is three triangles with every side fixed, so 2 braces are enough.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeFrame(stage, F5, ctx);
    const ans = makeAnswer(ctl, 'Smallest number of braces =', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 2) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        if (v === 1) { pic.update({ t: 0, braces: [[0, 2]] }); return 'One brace has been added to the picture. It makes a triangle on the right, but look at the part that is left. How many sides does it have? Push the frame.'; }
        if (v === 0) { pic.update({ t: 0, braces: [] }); return 'Push the frame. With no brace, every corner turns.'; }
        if (v === 3) return 'The frame does end up cut into 3 triangles, but the question asks for the braces that do the cutting. Picture adding braces one at a time until every part is a triangle.';
        if (v === 5) return 'A frame of five strips has 5 diagonals, but it does not need a brace along every one. Add braces one at a time until every part is a triangle.';
        return 'One brace cuts a triangle off the frame. What shape is left, and can it still lean? Add braces until every part is a triangle.';
      },
      win: () => '2 braces. They cut the frame into three triangles, and a triangle cannot change shape. Push it: nothing moves.',
      won() { ans.mark('good'); ans.lock(); pic.update({ t: 0, braces: [[0, 2], [0, 3]] }); },
      solve() { ans.set('2'); }
    };
  }
},

/* 14 */ {
  prompt: 'Roof trusses and bridges are built out of triangles. Why?',
  sub: 'Push this frame of three strips.',
  why: () => whyBox(framePic(more(F3, { k: 18, fit: true, pad: 10 })), 11, [
    'Three side lengths fix one triangle. With the strips keeping their lengths, there is no other shape for the frame to move to.',
    'So a triangle holds its shape under a load. A frame with four or more sides leans unless it is braced into triangles.'
  ]),
  build(stage, ctl, ctx) {
    makeFrame(stage, F3, ctx);
    const ch = makeChoices(ctl, ['Triangles use the least material', 'Triangles have the fewest corners', 'A triangle cannot change shape unless a side changes length'], ctx);
    ch.wrap.classList.add('bt-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Bracing a frame into triangles adds material: the gate needed an extra piece. What does the triangle frame do when you push it?';
        return 'A triangle does have the fewest corners, but that is not what holds a roof up. Push the frame of three strips, and think about the frame of four.';
      },
      win: () => 'A triangle is rigid: its three side lengths fix its shape, so it cannot lean or fold unless a side bends or breaks.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students talk about strips and frames. Agree or disagree with each one.',
  why: () => whyBox(stripsPic(S15, 'flat'), 17, [
    'Ava and Ben: the two shorter lengths together must be longer than the longest. ' + mx('4 + 5 = 9') + ' is only equal to 9, so those strips lie flat, as in the picture.',
    'Cam: four hinged strips keep their lengths while the angles change. Only a brace along a diagonal, which makes two triangles, stops the frame moving.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Any three lengths make a triangle if you arrange them the right way.”', agree: false,
        hint: 'Think of the strips of 12 cm, 4 cm and 5 cm. Was there any way to arrange them so that the ends met?', why: 'If the two shorter lengths together are not longer than the longest, their ends cannot meet above it, however they are arranged.' },
      { who: who[1], say: '“Lengths of 4 cm, 5 cm and 9 cm make a triangle.”', agree: false,
        hint: 'Add the two shorter lengths. Is the total more than the longest length, or only equal to it?', why: mx('4 + 5 = 9') + ' is only equal to the longest length. The strips lie flat along it, and a flat line is not a triangle.' },
      { who: who[2], say: '“A frame of four strips can be pushed into a different shape without bending any strip.”', agree: true,
        hint: 'Think of the frame you pushed. Did any strip bend or change length?', why: 'The corners are hinges, so the angles change while every strip keeps its length. That is why a quadrilateral frame needs a brace.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Cam is right. Three lengths make a triangle only when the two shorter ones together are longer than the longest, and 4 + 5 is only equal to 9.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Do the ends meet?'], [4, 'Test without building'], [9, 'Rigid or not']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Three lengths make a triangle only when the two shorter ones can reach across the longest and still have length to spare.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const strips = (o, pose) => { const sol = stripsMeet(o); return '<span class="art">' + stripsSvg(more(o, { labs: false, pad: [8, 8, 8, 8], say: '' }), pose === 'met' ? { al: sol[0], be: sol[1], met: true } : { al: 0, be: 0, met: true }, false) + '</span>'; };
  const frame = o => '<span class="art">' + frameSvg(more(o, { fit: true, pad: 8, say: '' }), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + strips({ a: 6, b: 7, c: 10, k: 9, hk: 4.4 }, 'met') + '<span>The two shorter sides together must be longer than the longest side.</span></li>' +
    '<li>' + strips({ a: 4, b: 5, c: 9, k: 9, hk: 2 }, 'flat') + '<span>If they add to exactly the longest, the strips lie flat: no triangle.</span></li>' +
    '<li>' + frame({ n: 3, k: 10 }) + '<span>Three side lengths fix one triangle, so a triangle is rigid.</span></li>' +
    '<li>' + frame({ n: 4, k: 9, t: 0.6, braces: [[1, 3]] }) + '<span>A quadrilateral is not rigid until a brace along a diagonal cuts it into triangles.</span></li></ul>'));
}
