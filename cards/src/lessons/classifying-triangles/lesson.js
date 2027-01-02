// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['scalene triangle', 'isosceles triangle', 'equilateral triangle', 'acute angle', 'obtuse angle', 'right angle'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);
const RAD = Math.PI / 180;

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
// 38.5 can get its own feedback.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ct-box">' +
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
const whyBox = (pic, width, lines) => '<div class="ct-wy"><div class="ct-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ct-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
  const list = h('<div class="ct-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="ct-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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

// Match each name to one of the lettered pictures (after makeMatch in angles-on-parallel-lines).
// words: the names; letters: the options; want: the index of the right letter for each word.
function makeMatch(host, words, letters, want, ctx) {
  const pick = words.map(() => null);
  let locked = false;
  const wrap = h('<div class="ct-match"></div>');
  const rows = words.map((w, i) => {
    const row = h('<div class="ct-mr"><span class="ct-mw">' + w + '</span><div class="yn" role="group" aria-label="The picture for ' + w.toLowerCase() + '">' +
      letters.map(l => '<button type="button" aria-pressed="false">' + l + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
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

// Choices that are pictures. pics: HTML for each tile; letters under them. One can be chosen.
function makeTiles(host, pics, ctx) {
  const wrap = h('<div class="ct-tiles" role="group"></div>');
  const btns = pics.map((p, i) => {
    const b = h('<button type="button" class="ct-tile" aria-pressed="false" aria-label="Triangle ' + 'ABC'[i] + '">' + p + '<span class="ct-cap">' + 'ABC'[i] + '</span></button>');
    b.onclick = () => { btns.forEach(x => { x.setAttribute('aria-pressed', x === b); x.classList.remove('bad', 'good'); }); ctx.touch(true); };
    wrap.append(b);
    return b;
  });
  host.append(wrap);
  return {
    sel: () => btns.findIndex(b => b.getAttribute('aria-pressed') === 'true'),
    mark: (i, c) => btns[i].classList.add(c),
    set: i => btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i)),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

/* ---------- triangles, drawn to scale and turned any way up ---------- */
// o: { sides: [a, b, c] in units: a joins corner 0 to corner 1, b joins 1 to 2 and c joins 2 to 0;
//      or angs: [A, B] the angles in degrees at corners 0 and 1, with base: the length of side a,
//      rot: degrees the triangle is turned anticlockwise (0: side a is level, at the bottom), flip: true for the mirror image,
//      k: pixels to a unit,
//      labs: [l0, l1, l2] a label beside each side, written outside the triangle ('' for none),
//      ticks: [n0, n1, n2] tick marks on each side (matching marks show equal sides),
//      marks: [m0, m1, m2] one for each corner: null, or { lab: '40°' or '?' (a ? is blue), sq: true for a
//             right-angle square, arc: the number of arcs (default 1; 0 for none) },
//      fill: 'known' (yellow, the default) or 'find' (blue),
//      tap: 'corner' or 'side' makes those buttons, sel: the ones chosen (blue), bad: true colours the chosen ones amber,
//      pad: pixels around, s: scale on the page, say: the description }
// Side i runs from corner i to corner i + 1, so the angle at corner i is opposite side i + 1.
function triPts(o) {
  let a, b, c;
  if (o.sides) [a, b, c] = o.sides;
  else { const A = o.angs[0] * RAD, B = o.angs[1] * RAD, C = Math.PI - A - B; a = o.base; b = a * Math.sin(A) / Math.sin(C); c = a * Math.sin(B) / Math.sin(C); }
  const x = (a * a + c * c - b * b) / (2 * a), y = Math.sqrt(Math.max(0, c * c - x * x)) * (o.flip ? -1 : 1);
  const r = (o.rot || 0) * RAD, cs = Math.cos(r), sn = Math.sin(r);
  return [[0, 0], [a, 0], [x, y]].map(p => [p[0] * cs - p[1] * sn, p[0] * sn + p[1] * cs]);
}
// The three angles in degrees, at corners 0, 1 and 2.
function triAngles(o) {
  const p = triPts(o);
  return [0, 1, 2].map(i => { const u = [p[(i + 1) % 3][0] - p[i][0], p[(i + 1) % 3][1] - p[i][1]], w = [p[(i + 2) % 3][0] - p[i][0], p[(i + 2) % 3][1] - p[i][1]]; return Math.acos((u[0] * w[0] + u[1] * w[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(w[0], w[1]))) / RAD; });
}
function triGeo(o) {
  const p = triPts(o), k = o.k || 1, pad = o.pad == null ? 30 : o.pad;
  const x0 = Math.min(...p.map(q => q[0])), x1 = Math.max(...p.map(q => q[0])), y0 = Math.min(...p.map(q => q[1])), y1 = Math.max(...p.map(q => q[1]));
  return { W: pad * 2 + (x1 - x0) * k, H: pad * 2 + (y1 - y0) * k, px: p.map(q => [pad + (q[0] - x0) * k, pad + (y1 - q[1]) * k]) };
}
const n1 = v => (+v).toFixed(1);
const lab = (x, y, anchor, t, cls) => '<text class="ct-l' + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
// a label beside the line pq, at its middle, on the side away from the point `away`
const beside = (p, q, away, label, off) => {
  const x0 = (p[0] + q[0]) / 2, y0 = (p[1] + q[1]) / 2;
  let nx = -(q[1] - p[1]), ny = q[0] - p[0];
  const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
  if ((x0 - away[0]) * nx + (y0 - away[1]) * ny < 0) { nx = -nx; ny = -ny; }
  return lab(x0 + nx * off, y0 + ny * off + (ny > 0.5 ? 12 : ny < -0.5 ? -1 : 5.5), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label);
};
// The marks at one corner of a polygon: V is the corner, U and W its neighbours (pixels). m as in triSvg.
function cornerMark(V, U, W, m) {
  const un = (P) => { const d = Math.hypot(P[0] - V[0], P[1] - V[1]) || 1; return [(P[0] - V[0]) / d, (P[1] - V[1]) / d]; };
  const u = un(U), w = un(W), th = Math.acos(Math.max(-1, Math.min(1, u[0] * w[0] + u[1] * w[1])));
  let s = '';
  if (m.sq) s += '<path class="ct-ra" d="M' + n1(V[0] + u[0] * 11) + ' ' + n1(V[1] + u[1] * 11) + 'L' + n1(V[0] + (u[0] + w[0]) * 11) + ' ' + n1(V[1] + (u[1] + w[1]) * 11) + 'L' + n1(V[0] + w[0] * 11) + ' ' + n1(V[1] + w[1] * 11) + '"/>';
  else for (let j = 0; j < (m.arc == null ? 1 : m.arc); j++) {
    const r = 15 + 4 * j;
    s += '<path class="ct-arc" d="M' + n1(V[0] + u[0] * r) + ' ' + n1(V[1] + u[1] * r) + 'A' + r + ' ' + r + ' 0 0 ' + (u[0] * w[1] - u[1] * w[0] > 0 ? 1 : 0) + ' ' + n1(V[0] + w[0] * r) + ' ' + n1(V[1] + w[1] * r) + '"/>';
  }
  if (m.lab) {
    let bx = u[0] + w[0], by = u[1] + w[1]; const bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
    const d = m.d || Math.max(32, 11 / Math.sin(th / 2) + 16);
    s += lab(V[0] + bx * d, V[1] + by * d + 5.5, 'middle', m.lab, m.lab[0] === '?' ? 'ct-lq' : '');
  }
  return s;
}
// n tick marks across the middle of the line pq
function tickMarks(p, q, n) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let s = '';
  for (let j = 0; j < n; j++) {
    const c = [mid[0] + t[0] * (j - (n - 1) / 2) * 5, mid[1] + t[1] * (j - (n - 1) / 2) * 5];
    s += '<line class="ct-tick" x1="' + n1(c[0] + t[1] * 6.5) + '" y1="' + n1(c[1] - t[0] * 6.5) + '" x2="' + n1(c[0] - t[1] * 6.5) + '" y2="' + n1(c[1] + t[0] * 6.5) + '"/>';
  }
  return s;
}
const SIDE_SAY = ['first', 'second', 'third'];
function triSvg(o, live) {
  const { W, H, px } = triGeo(o), sel = o.sel || [], labs = o.labs || [], ticks = o.ticks || [], marks = o.marks || [];
  const pts = px.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
  let s = '<polygon class="ct-shape ' + (o.fill || 'known') + '" points="' + pts + '"/>';
  if (o.tap === 'corner') sel.forEach(i => {
    // the chosen corner: a blue wedge
    const V = px[i], un = P => { const d = Math.hypot(P[0] - V[0], P[1] - V[1]); return [(P[0] - V[0]) / d, (P[1] - V[1]) / d]; }, u = un(px[(i + 1) % 3]), w = un(px[(i + 2) % 3]), r = 24;
    s += '<path class="ct-wedge" d="M' + n1(V[0]) + ' ' + n1(V[1]) + 'L' + n1(V[0] + u[0] * r) + ' ' + n1(V[1] + u[1] * r) + 'A' + r + ' ' + r + ' 0 0 ' + (u[0] * w[1] - u[1] * w[0] > 0 ? 1 : 0) + ' ' + n1(V[0] + w[0] * r) + ' ' + n1(V[1] + w[1] * r) + 'Z"/>';
  });
  if (o.tap === 'side') sel.forEach(i => { const p = px[i], q = px[(i + 1) % 3]; s += '<line class="ct-pk" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; });
  [0, 1, 2].forEach(i => {
    const p = px[i], q = px[(i + 1) % 3], r = px[(i + 2) % 3];
    if (marks[i]) s += cornerMark(p, q, r, marks[i]);
    if (ticks[i]) s += tickMarks(p, q, ticks[i]);
    if (labs[i]) s += beside(p, q, r, labs[i], ticks[i] ? 16 : 11);
  });
  if (live && o.tap === 'corner') [0, 1, 2].forEach(i => {
    const V = px[i], c = [(px[0][0] + px[1][0] + px[2][0]) / 3, (px[0][1] + px[1][1] + px[2][1]) / 3], d = Math.hypot(c[0] - V[0], c[1] - V[1]);
    s += '<circle class="ct-hit" data-i="' + i + '" cx="' + n1(V[0] + (c[0] - V[0]) / d * 9) + '" cy="' + n1(V[1] + (c[1] - V[1]) / d * 9) + '" r="19" tabindex="0" role="button" aria-pressed="' + sel.includes(i) + '" aria-label="The ' + (o.names ? o.names[i] : SIDE_SAY[i]) + ' corner"/>';
  });
  if (live && o.tap === 'side') [0, 1, 2].forEach(i => {
    const p = px[i], q = px[(i + 1) % 3], m = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    s += '<line class="ct-hitl" data-i="' + i + '" x1="' + n1(m(0.2)[0]) + '" y1="' + n1(m(0.2)[1]) + '" x2="' + n1(m(0.8)[0]) + '" y2="' + n1(m(0.8)[1]) + '" tabindex="0" role="button" aria-pressed="' + sel.includes(i) + '" aria-label="The ' + (o.names ? o.names[i] : SIDE_SAY[i]) + ' side"/>';
  });
  return '<svg class="ct-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A triangle') + '">' + s + '</svg>';
}
const picW = (W, s) => 'width:min(100%,' + (W / 16 * (s || 1)).toFixed(2) + 'rem);--w:' + W.toFixed(0);
// A still triangle, as HTML. cap: a letter or name under it.
const triPic = (o, cap) => '<div class="ct-pic" style="' + picW(triGeo(o).W, o.s) + '">' + triSvg(o, false) + (cap ? '<p class="ct-cap">' + cap + '</p>' : '') + '</div>';
const row = pics => '<div class="ct-row">' + pics.join('') + '</div>';

// A triangle on a card whose corners (o.tap 'corner') or sides (o.tap 'side') are buttons. o.pick: how many can be
// chosen (default 1; one more tap replaces the oldest, and a tap on a chosen one takes it away).
function makeTri(host, o, ctx, onchange) {
  o = Object.assign({ sel: [] }, o);
  const box = h('<div class="ct-pic" style="' + picW(triGeo(o).W, o.s) + '"></div>');
  let locked = false;
  function draw(focus) {
    box.innerHTML = triSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('[data-i="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(i, byKey) {
    if (locked) return;
    const at = o.sel.indexOf(i);
    if (at >= 0) o.sel.splice(at, 1); else { o.sel.push(i); if (o.sel.length > (o.pick || 1)) o.sel.shift(); }
    box.classList.remove('bad', 'good');
    draw(byKey ? i : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('[data-i]'); if (el) tap(+el.dataset.i, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('[data-i]');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(+el.dataset.i, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel.slice().sort(),
    set(keys) { o.sel = keys.slice(); draw(); },
    update(more2) { Object.assign(o, more2); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- makeGeo: a pegboard ---------- */
// classify(points): the names of the triangle with its corners at three dots of a square grid.
// points: [[x, y], ...] whole numbers. Returns { ok: false } when the corners are in one line (or two share a dot);
// otherwise { ok: true, side: 'scalene', 'isosceles' or 'equilateral', angle: 'acute', 'right' or 'obtuse',
//   d2: the squares of the sides (side i joins corner i to corner i + 1), len: their lengths,
//   angs: the angles at the corners in whole degrees, adding to 180, eq: the sides that are equal to another side,
//   big: the corner with the largest angle }.
// The test is exact: on a grid the squares of the lengths are whole numbers, so equal sides have equal squares, and
// the largest angle is a right angle exactly when the two shorter squares add to the longest (no rounding is
// needed, and a triangle that only looks isosceles is not accepted). No triangle on a square grid is equilateral.
function classify(pts) {
  const n = pts.length, d2 = pts.map((p, i) => { const q = pts[(i + 1) % n]; return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; });
  const area2 = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]);
  if (!area2) return { ok: false };
  const eq = [0, 1, 2].filter(i => d2[i] === d2[(i + 1) % 3] || d2[i] === d2[(i + 2) % 3]);
  // the angle at corner i is opposite side i + 1
  const opp = i => d2[(i + 1) % 3], adj = i => [d2[i], d2[(i + 2) % 3]];
  const exact = [0, 1, 2].map(i => Math.acos((adj(i)[0] + adj(i)[1] - opp(i)) / (2 * Math.sqrt(adj(i)[0] * adj(i)[1]))) / RAD);
  const big = [0, 1, 2].reduce((m, i) => opp(i) > opp(m) ? i : m, 0), over = opp(big) - adj(big)[0] - adj(big)[1];
  // whole degrees that add to 180: round down, then give the spare degrees to the largest remainders. In an
  // isosceles triangle the two equal angles (opposite the equal sides) are rounded alike and the third takes the rest.
  const angs = exact.map(a => Math.floor(a + 1e-9));
  if (eq.length === 2) {
    const odd = [0, 1, 2].find(i => !eq.includes(i)), top = (odd + 2) % 3, base = [0, 1, 2].filter(i => i !== top);   // the corner opposite the odd side
    base.forEach(i => { angs[i] = Math.round(exact[i]); });
    angs[top] = 180 - angs[base[0]] - angs[base[1]];
  } else [0, 1, 2].sort((i, j) => (exact[j] - angs[j]) - (exact[i] - angs[i])).slice(0, 180 - angs[0] - angs[1] - angs[2]).forEach(i => { angs[i]++; });
  return { ok: true, side: eq.length === 3 ? 'equilateral' : eq.length ? 'isosceles' : 'scalene', angle: over === 0 ? 'right' : over > 0 ? 'obtuse' : 'acute', d2, len: d2.map(Math.sqrt), angs, eq, big };
}
const fmtLen = v => Number.isInteger(v) ? String(v) : v.toFixed(1);
const PEG = { cols: 7, rows: 5, gap: 40, pad: 24 };
const pegBox = () => ({ W: PEG.pad * 2 + (PEG.cols - 1) * PEG.gap, H: PEG.pad * 2 + (PEG.rows - 1) * PEG.gap });
const pegXY = p => [PEG.pad + p[0] * PEG.gap, PEG.pad + (PEG.rows - 1 - p[1]) * PEG.gap];
// o: { marks: true draws tick marks on equal sides and a square in a right angle, say }; sel: the corner picked up
function pegSvg(o, pts, live, sel) {
  const { W, H } = pegBox(), px = pts.map(pegXY), c = classify(pts);
  let s = '';
  for (let y = 0; y < PEG.rows; y++) for (let x = 0; x < PEG.cols; x++) { const q = pegXY([x, y]); s += '<circle class="ct-dot" cx="' + q[0] + '" cy="' + q[1] + '" r="2.6"/>'; }
  if (live) for (let y = 0; y < PEG.rows; y++) for (let x = 0; x < PEG.cols; x++) { const q = pegXY([x, y]); s += '<circle class="ct-peg" data-x="' + x + '" data-y="' + y + '" cx="' + q[0] + '" cy="' + q[1] + '" r="19"/>'; }
  s += '<polygon class="ct-shape find" points="' + px.map(p => p[0] + ',' + p[1]).join(' ') + '"/>';
  if (o.marks && c.ok) {
    c.eq.forEach(i => { s += tickMarks(px[i], px[(i + 1) % 3], 1); });
    if (c.angle === 'right') s += cornerMark(px[c.big], px[(c.big + 1) % 3], px[(c.big + 2) % 3], { sq: true });
  }
  px.forEach((p, i) => {
    s += '<circle class="ct-h' + (sel === i ? ' on' : '') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="8"/>';
    if (live) s += '<circle class="ct-hit ct-corner" data-c="' + i + '" cx="' + p[0] + '" cy="' + p[1] + '" r="19" tabindex="0" role="button" aria-pressed="' + (sel === i) +
      '" aria-label="Corner ' + (i + 1) + ', ' + pts[i][0] + ' across and ' + pts[i][1] + ' up. Arrow keys move it"/>';
  });
  return '<svg class="ct-svg" viewBox="0 0 ' + W + ' ' + H + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + (o.say || 'A triangle on a pegboard of dots') + '">' + s + '</svg>';
}
const pegPic = (pts, o) => '<div class="ct-pic" style="' + picW(pegBox().W, (o || {}).s) + '">' + pegSvg(Object.assign({ marks: true }, o), pts, false, null) + '</div>';
// The line under a pegboard: the lengths of the sides and the sizes of the angles.
function pegRead(pts) {
  const c = classify(pts);
  if (!c.ok) return 'The three corners are in one straight line.';
  return 'Sides: ' + andList(c.len.map(fmtLen)) + ' units. Angles, to the nearest degree: ' + andList(c.angs.map(a => a + '°')) + '.';
}
// A pegboard on a card: a grid of dots 40 px apart with a triangle whose corners the student moves from dot to dot.
// Drag a corner; or tap a corner and then tap a dot; or use the arrow keys on a corner. Two corners cannot share a dot.
// o: { start: [[x, y], [x, y], [x, y]] with x from 0 to 6 across and y from 0 to 4 up, show: true writes the side
//      lengths (1 unit is the gap between dots) and the angles under the board, s, say }
// onchange() after every move. points(): the corners; moved(): the student has moved one; set(points); lock().
// (The next lesson extends this to four corners: pass four points and widen classify.)
function makeGeo(host, o, ctx, onchange) {
  let pts = o.start.map(p => p.slice()), sel = null, locked = false, moved = false, drag = null;
  const wrap = h('<div class="ct-geo"><div class="ct-pic" style="' + picW(pegBox().W, o.s) + '"></div>' + (o.show ? '<p class="ct-read" aria-live="polite"></p>' : '') + '</div>');
  const pic = $('.ct-pic', wrap), read = $('.ct-read', wrap);
  function draw(focus) {
    pic.innerHTML = pegSvg({ say: o.say, marks: locked }, pts, !locked, sel);
    if (read) read.textContent = pegRead(pts);
    if (focus != null) { const el = pic.querySelector('.ct-corner[data-c="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function move(i, x, y, focus) {
    x = Math.max(0, Math.min(PEG.cols - 1, x)); y = Math.max(0, Math.min(PEG.rows - 1, y));
    if (locked || (pts[i][0] === x && pts[i][1] === y) || pts.some((p, j) => j !== i && p[0] === x && p[1] === y)) return false;
    pts[i] = [x, y]; moved = true;
    draw(focus);
    if (onchange) onchange();
    return true;
  }
  pic.addEventListener('pointerdown', e => {
    const el = e.target.closest('.ct-corner');
    if (locked || !el) return;
    drag = { c: +el.dataset.c, moved: false };
    try { pic.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });
  pic.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = $('svg', pic).getBoundingClientRect(), f = pegBox().W / r.width;
    const x = Math.round(((e.clientX - r.left) * f - PEG.pad) / PEG.gap), y = PEG.rows - 1 - Math.round(((e.clientY - r.top) * f - PEG.pad) / PEG.gap);
    if (move(drag.c, x, y)) drag.moved = true;
  });
  pic.addEventListener('pointerup', e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved) return;
    // a tap on a corner picks it up (or puts it down); a tap on a dot while a corner is picked up moves it there.
    // The pointer is captured by the picture, so find what is under it.
    const el = document.elementFromPoint(e.clientX, e.clientY), cor = el && el.closest ? el.closest('.ct-corner') : null;
    if (cor) { sel = sel === +cor.dataset.c ? null : +cor.dataset.c; draw(); }
  });
  pic.addEventListener('pointercancel', () => { drag = null; });
  pic.addEventListener('click', e => {
    const el = e.target.closest('.ct-peg');
    if (!el || locked || sel === null) return;
    move(sel, +el.dataset.x, +el.dataset.y);
  });
  pic.addEventListener('keydown', e => {
    const el = e.target.closest('.ct-corner');
    if (!el || locked) return;
    const i = +el.dataset.c, step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (step) { e.preventDefault(); e.stopPropagation(); move(i, pts[i][0] + step[0], pts[i][1] + step[1], i); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); sel = sel === i ? null : i; draw(i); }
  });
  draw();
  host.append(wrap);
  return {
    points: () => pts.map(p => p.slice()),
    moved: () => moved,
    set(p) { pts = p.map(q => q.slice()); sel = null; draw(); },
    lock() { locked = true; sel = null; draw(); }
  };
}

// For each lettered triangle, one name from its sides and one from its angles.
// items: [{ pic: HTML, side: 0 to 2, angle: 0 to 2, fbSide: [feedback for each wrong pick], fbAngle: [...] }]
const SIDE_NAMES = ['Scalene', 'Isosceles', 'Equilateral'], ANGLE_NAMES = ['Acute-angled', 'Right-angled', 'Obtuse-angled'];
function makeNames(host, items, ctx) {
  const pick = items.map(() => [null, null]);
  let locked = false;
  const wrap = h('<div class="ct-names"></div>');
  const cols = items.map((it, i) => {
    const col = h('<div class="ct-name">' + it.pic + [SIDE_NAMES, ANGLE_NAMES].map((names, g) => '<div class="yn ct-yn" role="group" aria-label="Triangle ' + 'ABC'[i] + (g ? ', by angles' : ', by sides') + '">' +
      names.map(nm => '<button type="button" aria-pressed="false">' + nm.replace('-angled', '') + '</button>').join('') + '</div>').join('') + '</div>');
    const groups = [...col.querySelectorAll('.yn')].map(g => [...g.querySelectorAll('button')]);
    groups.forEach((btns, g) => btns.forEach((b, k) => { b.onclick = () => {
      if (locked) return;
      pick[i][g] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', j === k));
      b.parentElement.classList.remove('bad');
      ctx.touch(pick.every(p => p[0] !== null && p[1] !== null));
    }; }));
    wrap.append(col);
    return { col, groups };
  });
  host.append(wrap);
  return {
    // true, or the feedback for the first name that is wrong
    judge() {
      let first = null;
      items.forEach((it, i) => [it.side, it.angle].forEach((want, g) => {
        if (pick[i][g] === want) return;
        cols[i].groups[g][0].parentElement.classList.add('bad');
        if (first === null) first = (g ? it.fbAngle : it.fbSide)[pick[i][g]];
      }));
      return first === null ? true : first;
    },
    won() { locked = true; cols.forEach(c => { c.col.classList.add('good'); c.groups.forEach(btns => { btns[0].parentElement.classList.remove('bad'); btns.forEach(b => { b.disabled = true; }); }); }); },
    solve() { items.forEach((it, i) => [it.side, it.angle].forEach((want, g) => { pick[i][g] = want; cols[i].groups[g].forEach((x, j) => x.setAttribute('aria-pressed', j === want)); })); }
  };
}

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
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

// the triangles, each drawn to scale from its numbers and turned as its card needs
const cm = a => a.map(v => v + ' cm');
const T1A = { sides: [6, 6, 6], rot: 25, k: 15, labs: cm([6, 6, 6]), pad: 34, say: 'Triangle A, turned to one side. Its sides are 6 centimetres, 6 centimetres and 6 centimetres' };
const T1B = { sides: [7, 4, 7], rot: 62, k: 15, labs: cm([7, 4, 7]), pad: 34, say: 'Triangle B, leaning over. Its sides are 7 centimetres, 4 centimetres and 7 centimetres' };
const T1C = { sides: [5, 7, 6], rot: 0, k: 15, labs: cm([5, 7, 6]), pad: 34, say: 'Triangle C, standing on a level side. Its sides are 5 centimetres, 7 centimetres and 6 centimetres' };
const T2A = { sides: [6, 6, 9], rot: 38, k: 13, ticks: [1, 1, 0], pad: 16, say: 'Triangle A. Two of its sides carry one tick mark each and the third has none' };
const T2B = { sides: [5, 7, 9], rot: -18, k: 13, ticks: [1, 2, 3], pad: 16, say: 'Triangle B. Its sides carry one, two and three tick marks' };
const T2C = { sides: [6, 6, 6], rot: 17, k: 15, ticks: [1, 1, 1], pad: 16, say: 'Triangle C. Each of its sides carries one tick mark' };
const T3 = { sides: [8, 5, 8], rot: 0, k: 22, labs: cm([8, 5, 8]), pad: 34, s: 1.1, say: 'A triangle lying on a level side of 8 centimetres. Its other sides are 5 centimetres and 8 centimetres' };
const ang = (a, b, c) => [a, b, c].map(v => v === 90 ? { sq: true } : { lab: v + '°' });
const T5A = { angs: [30, 40], base: 225, rot: 168, marks: ang(30, 40, 110), pad: 14, say: 'Triangle A, with angles of 30 degrees, 40 degrees and 110 degrees' };
const T5B = { angs: [50, 60], base: 138, rot: 100, marks: ang(50, 60, 70), pad: 14, say: 'Triangle B, with angles of 50 degrees, 60 degrees and 70 degrees' };
const T5C = { angs: [35, 55], base: 176, rot: 205, marks: ang(35, 55, 90), pad: 14, say: 'Triangle C, with angles of 35 degrees and 55 degrees. Its third corner has a small square in it' };
const T6 = { sides: [10, 6, 8], rot: 0, k: 22, pad: 22, s: 1.1, names: ['bottom left', 'bottom right', 'top'], say: 'A triangle with its longest side level at the bottom and one corner at the top. No angles are marked' };
const T7 = { angs: [38, 38], base: 200, rot: 24, pad: 16, s: 1.1, marks: [{ lab: '38°' }, { lab: '?' }, { lab: '104°' }], say: 'A tilted triangle. One angle is 104 degrees, one is 38 degrees and the third is marked with a question mark' };
const T7B = { marks: [{ lab: '38°' }, { lab: '38°' }, { lab: '104°' }] };
const T9A = { sides: [7.66, 5, 5], rot: 150, k: 20, labs: ['7.7 cm', '5 cm', '5 cm'], marks: ang(40, 40, 100), pad: 30, say: 'Triangle A: sides of 7.7 centimetres, 5 centimetres and 5 centimetres, and angles of 40 degrees, 40 degrees and 100 degrees' };
const T9B = { sides: [8, 6, 10], rot: 118, k: 15, labs: cm([8, 6, 10]), marks: [{ lab: '37°' }, { sq: true }, { lab: '53°' }], pad: 30, say: 'Triangle B: sides of 8 centimetres, 6 centimetres and 10 centimetres, and angles of 37 degrees and 53 degrees. Its third corner has a small square in it' };
const T9C = { sides: [5, 7, 7], rot: -62, k: 19, labs: cm([5, 7, 7]), marks: ang(69, 69, 42), pad: 30, say: 'Triangle C: sides of 5 centimetres, 7 centimetres and 7 centimetres, and angles of 69 degrees, 69 degrees and 42 degrees' };
const G10 = { start: [[1, 1], [5, 1], [2, 4]], show: true, s: 1.2, say: 'A pegboard of dots, 7 across and 5 up, with a triangle whose corners sit on three of the dots' };
const G10S = [[1, 2], [3, 4], [3, 0]];
const G11 = { start: [[1, 1], [5, 1], [3, 4]], show: true, s: 1.2, say: G10.say };
const G11S = [[1, 1], [4, 1], [6, 3]];
const T12 = { sides: [6, 6, 6], rot: 20, k: 22, ticks: [1, 1, 1], pad: 16, say: 'An equilateral triangle, turned to one side, with a tick mark on each side' };
const T12B = { angs: [35, 35], base: 210, rot: 20, ticks: [0, 1, 1], marks: ang(35, 35, 110), pad: 16, say: 'A triangle with two equal sides, shown by tick marks. The angle between them is 110 degrees and the other two angles are 35 degrees each' };
const T13 = { angs: [64, 52], base: 150, rot: 0, pad: 24, s: 1.15, marks: ang(64, 52, 64), names: ['bottom', 'right-hand', 'left-hand'], say: 'A triangle standing on a level side. The angles at the bottom are 64 degrees on the left and 52 degrees on the right, and the angle at the top is 64 degrees' };
const T15 = { sides: [9, 6, 9], rot: 0, k: 10, ticks: [1, 0, 1], pad: 9, say: 'A triangle lying on one of its sides. The level side and the long sloping side each carry a tick mark' };
const still = (o, b) => more(more(o, b || {}), { s: 1, tap: null, sel: [] });

const cards = [

/* 1 */ {
  prompt: 'Which of these triangles has exactly two equal sides?',
  sub: 'Give-way signs, roof trusses and sails are all triangles, and each kind has a name. Read the lengths, then tap a triangle.',
  why: () => whyBox(triPic(still(T1B, { ticks: [1, 0, 1] })), 11, [
    'Triangle B has sides of 7 cm, 4 cm and 7 cm: exactly two are equal, and tick marks now show which. It leans over, but leaning does not change its sides.',
    'A has three equal sides (6 cm each), and C has none (5 cm, 6 cm and 7 cm), even though C stands on a level base.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const t = makeTiles(ctl, [triPic(T1A), triPic(T1B), triPic(T1C)], ctx);
    return {
      check() {
        const s = t.sel();
        if (s === 1) return true;
        t.mark(s, 'bad');
        if (s === 0) return 'Read the three lengths on triangle A. How many of its sides are equal? The question asks for exactly two.';
        return 'Triangle C stands on a level base, the way triangles with two equal sides are often drawn. But read its three lengths: are any two the same?';
      },
      win: () => 'Triangle B: 7 cm, 4 cm and 7 cm. It does not matter which way up it is drawn. Only the lengths count.',
      won() { t.mark(1, 'good'); t.lock(); },
      solve() { t.set(1); }
    };
  }
},

/* 2 */ {
  prompt: 'These triangles show no lengths, only tick marks. Sides with matching marks are equal. Match each name to its triangle: scalene, isosceles or equilateral.',
  why: () => whyBox(row([triPic(T2A, 'A'), triPic(T2B, 'B'), triPic(T2C, 'C')]), 22, [
    'A has two sides with the same single mark, so two sides are equal: isosceles. C has the same mark on all three sides: equilateral.',
    'B has one, two and three marks. Different marks mean different lengths, so no sides are equal: scalene.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(row([triPic(T2A, 'A'), triPic(T2B, 'B'), triPic(T2C, 'C')])));
    const words = ['Scalene', 'Isosceles', 'Equilateral'], want = [1, 0, 2];
    const mt = makeMatch(ctl, words, ['A', 'B', 'C'], want, ctx);
    const hint = [
      'Scalene means no equal sides. Which triangle has a different mark on every side?',
      'Isosceles means two equal sides. Which triangle has the same mark on exactly two sides?',
      'Equilateral means three equal sides. Which triangle has the same mark on every side?'
    ];
    return {
      check() {
        const wrong = mt.wrong();
        if (!wrong.length) return true;
        wrong.forEach(mt.bad);
        if (mt.picks()[0] === 2 && mt.picks()[2] === 1) return 'Count the sides that share the same mark, not the number of marks on a side. Marks that match show equal sides.';
        return hint[wrong[0]];
      },
      win: () => 'A is isosceles (two matching marks), B is scalene (three different marks) and C is equilateral (three matching marks).',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* 3 */ {
  prompt: 'This triangle is lying on its side. Which name fits it?',
  why: () => whyBox(triPic(still(T3, { k: 17, ticks: [1, 0, 1] })), 13, [
    'Two of its sides are 8 cm, so it is isosceles. The tick marks show the equal pair.',
    'Turn the page until the 5 cm side is at the bottom and it looks like the usual picture. Turning a triangle does not change its sides, so the name was isosceles all along.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(triPic(T3)));
    const ch = makeChoices(ctl, ['Scalene', 'Isosceles', 'Neither: its base is not level'], ctx);
    ch.wrap.classList.add('ct-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'It looks lopsided, but a name comes from the side lengths. Read all three: are any two the same?';
        return 'No rule says which side has to be at the bottom. Every triangle is scalene, isosceles or equilateral, whichever way up it is. Read the three lengths.';
      },
      win: () => 'Isosceles: two of its sides are 8 cm. Which way up it lies makes no difference.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'By sides, a triangle is <b>scalene</b> (no equal sides), <b>isosceles</b> (exactly two equal sides) or <b>equilateral</b> (three equal sides).',
  sub: 'Matching tick marks show equal sides. The name does not depend on which way up the triangle is drawn.',
  show(stage) { stage.append(h(row([triPic(T2B, 'Scalene'), triPic(T2A, 'Isosceles'), triPic(T2C, 'Equilateral')]))); }
},

/* 5 */ {
  prompt: 'Triangles are also named by their angles. Match each name to its triangle: acute-angled, right-angled or obtuse-angled.',
  why: () => whyBox(row([triPic(T5A, 'A'), triPic(T5B, 'B'), triPic(T5C, 'C')]), 30, [
    'Look for the largest angle. In A it is 110°, which is obtuse, so A is obtuse-angled. In C it is the right angle, so C is right-angled.',
    'In B the largest angle is 70°, so all three are acute: acute-angled. Every triangle has at least two acute angles, so two of them are not enough for the name.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(row([triPic(T5A, 'A'), triPic(T5B, 'B'), triPic(T5C, 'C')])));
    const words = ['Acute-angled', 'Right-angled', 'Obtuse-angled'], want = [1, 2, 0];
    const mt = makeMatch(ctl, words, ['A', 'B', 'C'], want, ctx);
    const hint = [
      'An acute-angled triangle has all three angles smaller than 90°. Check the largest angle of each triangle.',
      'A right-angled triangle has one angle of exactly 90°. Which triangle has the small square in a corner?',
      'An obtuse-angled triangle has one angle bigger than 90°. Which triangle has one?'
    ];
    return {
      check() {
        const wrong = mt.wrong();
        if (!wrong.length) return true;
        wrong.forEach(mt.bad);
        if (mt.picks()[0] === 0) return 'Triangle A does have two acute angles, 30° and 40°. But every triangle has at least two. Look at its largest angle.';
        return hint[wrong[0]];
      },
      win: () => 'B is acute-angled (its largest angle is 70°), C is right-angled and A is obtuse-angled (110°).',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* 6 */ {
  prompt: 'This triangle has one right angle. Tap it.',
  sub: 'The triangle is drawn to scale. The corner of a sheet of paper fits exactly into a right angle.',
  why: () => whyBox(triPic(still(T6, { k: 16, marks: [{ lab: '37°' }, { lab: '53°' }, { sq: true }] })), 13, [
    'The right angle is at the top, between the two shorter sides. The corners at the bottom are about 37° and 53°, both acute.',
    'A right angle does not have to sit at the bottom left with one side level. Turned any way, it is still 90°.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeTri(stage, more(T6, { tap: 'corner' }), ctx, () => ctx.touch(pic.sel().length === 1));
    return {
      check() {
        const s = pic.sel()[0];
        if (s === 2) return true;
        pic.mark('bad');
        return 'That corner is at the bottom, where right angles are often drawn, but it is narrower than the corner of a page. A right angle can be anywhere. Compare all three corners.';
      },
      win: () => 'The right angle is at the top. Where it sits and how the triangle is turned do not matter: it is still 90°.',
      won() { pic.mark('good'); pic.lock(); pic.update({ tap: null, sel: [], marks: [null, null, { sq: true }] }); },
      solve() { pic.set([2]); }
    };
  }
},

/* 7 */ {
  prompt: 'Two angles of this triangle are 104° and 38°. What is the third angle?',
  sub: 'The angles of a triangle add to 180°.',
  why: () => whyBox(triPic(still(T7, more(T7B, { base: 170 }))), 13, [
    'The three angles add to 180°: ' + mx('104 + 38 = 142') + ', and ' + mx('180 − 142 = 38') + '.',
    'So the third angle is 38°, the same size as one of the angles you were given.'
  ]),
  build: typed({
    draw: stage => makeTri(stage, T7, null),
    label: 'Third angle =', post: '°', ans: 38,
    fb: v => v === 142 ? 'That is ' + mx('104 + 38') + ', the two angles you know. The three angles add to 180°, so what is left for the third?'
      : v === 76 ? 'That takes only the 104° away from 180°. It is what is left for the other two angles together. Take the 38° away as well.'
      : v === 66 ? 'That is ' + mx('104 − 38') + '. The three angles add to 180°: add the two you know, then see what is left.'
      : v === 218 || v === 256 ? 'That is more than 180°, and all three angles together only make 180°. Add the two you know and take the total from 180.'
      : v === 104 ? 'A triangle cannot have two angles of 104°: together they would be more than 180°.' : '',
    hint: 'The three angles add to 180°. Add 104 and 38, then take the total from 180.',
    win: mx('180 − 104 − 38 = 38°') + '. Two of the angles are equal.',
    done: pic => pic.update(T7B),
    recap: 'The angles are 104°, 38° and 38°.'
  }),
  then: {
    prompt: 'Choose both names that fit this triangle: one from its sides and one from its angles.',
    why: () => whyBox(triPic(still(T7, more(T7B, { base: 170, ticks: [0, 1, 1] }))), 13, [
      'By angles: the largest angle, 104°, is obtuse, so the triangle is obtuse-angled.',
      'By sides: the sides opposite the two equal 38° angles are equal (marked), so it is isosceles. It has both names at once.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ch = makeChoices(ctl, SIDE_NAMES.concat(ANGLE_NAMES), ctx, true);
      ch.wrap.classList.add('ct-six');
      return {
        check() {
          const s = ch.sel(), sides = s.filter(i => i < 3), angles = s.filter(i => i >= 3);
          if (s.length === 2 && s.includes(1) && s.includes(5)) return true;
          if (sides.length !== 1 || angles.length !== 1) return 'Every triangle has two names. Choose one side name (top row) and one angle name (bottom row).';
          if (angles[0] === 3) { ch.mark(3, 'bad'); return 'Two of its angles are acute, but that is true of every triangle. The name comes from the largest angle.'; }
          if (angles[0] === 4) { ch.mark(4, 'bad'); return 'A right-angled triangle has an angle of exactly 90°. Is any of 104°, 38° and 38° a right angle?'; }
          if (sides[0] === 0) { ch.mark(0, 'bad'); return 'No lengths are shown, but two of the angles are equal. What does that tell you about the two sides opposite them?'; }
          ch.mark(2, 'bad'); return 'An equilateral triangle has three equal angles as well as three equal sides. Are all three of these angles the same?';
        },
        win: () => 'Isosceles and obtuse-angled. Two equal angles mean two equal sides, and the 104° angle is obtuse. One name does not rule out the other.',
        won() { [1, 5].forEach(i => ch.mark(i, 'good')); ch.lock(); p1.pic.update({ ticks: [0, 1, 1] }); },
        solve() { ch.set([1, 5]); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Every triangle has two names: one from its sides and one from its angles.',
  sub: 'This one is a <b>right-angled isosceles</b> triangle: it has a right angle, and the two sides that meet there are equal. By angles a triangle is <b>acute-angled</b> (all three angles less than 90°), <b>right-angled</b> (one angle of 90°) or <b>obtuse-angled</b> (one angle more than 90°).',
  show(stage) { stage.append(h(triPic({ sides: [6, 8.485, 6], rot: 28, k: 19, ticks: [1, 0, 1], marks: [{ sq: true }, { lab: '45°' }, { lab: '45°' }], pad: 16, say: 'A tilted triangle with a right angle between two equal sides. Its other two angles are 45 degrees each' }))); }
},

/* 9 */ {
  prompt: 'Give each triangle two names: one from its sides and one from its angles.',
  sub: 'Lengths are rounded to one decimal place and angles to the nearest degree.',
  why: () => whyBox(row([triPic(more(T9A, { k: 13, labs: null, pad: 10 }), 'A'), triPic(more(T9B, { k: 10, labs: null, pad: 10 }), 'B'), triPic(more(T9C, { k: 12, labs: null, pad: 10 }), 'C')]), 24, [
    'A: two sides of 5 cm and a largest angle of 100°, so isosceles and obtuse-angled. C: two sides of 7 cm and a largest angle of 69°, so isosceles and acute-angled.',
    'B: sides of 6 cm, 8 cm and 10 cm and a right angle, so scalene and right-angled. The side name and the angle name answer different questions.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const nm = makeNames(ctl, [
      { pic: triPic(T9A, 'A'), side: 1, angle: 2,
        fbSide: ['Triangle A: read its three side lengths. Are any two of them the same?', '', 'Triangle A: an equilateral triangle needs three equal sides. Compare 7.7 cm with the other two.'],
        fbAngle: ['Triangle A has two acute angles, but so does every triangle. Name it from its largest angle.', 'Triangle A: is its largest angle exactly 90°, or more?', ''] },
      { pic: triPic(T9B, 'B'), side: 0, angle: 1,
        fbSide: ['', 'Triangle B: read its three side lengths. Are any two of them the same?', 'Triangle B: read its three side lengths. Are any two of them the same?'],
        fbAngle: ['Triangle B: one corner has a small square in it. What size of angle does the square show?', '', 'Triangle B: one corner has a small square in it. What size of angle does the square show?'] },
      { pic: triPic(T9C, 'C'), side: 1, angle: 0,
        fbSide: ['Triangle C points sideways, but read its three lengths. Are any two of them the same?', '', 'Triangle C: an equilateral triangle needs three equal sides. Compare 5 cm with the other two.'],
        fbAngle: ['', 'Triangle C: find its largest angle. Is it less than 90°, exactly 90° or more than 90°?', 'Triangle C: find its largest angle. Is it less than 90°, exactly 90° or more than 90°?'] }
    ], ctx);
    return {
      check: () => nm.judge(),
      win: () => 'A is isosceles and obtuse-angled, B is scalene and right-angled, and C is isosceles and acute-angled.',
      won() { nm.won(); },
      solve() { nm.solve(); }
    };
  }
},

/* 10 */ {
  prompt: 'Move the corners of this triangle to make a right-angled isosceles triangle.',
  sub: 'Drag a corner to another dot, or tap a corner and then a dot. The gap between two dots is 1 unit.',
  why: () => whyBox(pegPic(G10S, { say: 'A right-angled isosceles triangle on the pegboard, turned so that its right angle points to the left' }), 15, [
    'This is one of many that work. The two marked sides are equal, and each runs along the diagonals of the squares of dots, so they meet at a right angle.',
    'Its sides are 2.8, 2.8 and 4 units and its angles are 90°, 45° and 45°. It is right-angled and isosceles, even though neither of its equal sides is level or upright.'
  ]),
  build(stage, ctl, ctx) {
    const geo = makeGeo(stage, G10, ctx, () => ctx.touch(true));
    return {
      check() {
        const c = classify(geo.points());
        if (!c.ok) return 'Those three corners are in one straight line, so there is no triangle. Move one corner off the line.';
        if (c.angle === 'right' && c.side === 'isosceles') return true;
        if (c.angle === 'right') return 'Your triangle has a right angle, but its three sides are all different lengths. Look at the two sides that meet at the right angle, and make them the same length.';
        if (c.side === 'isosceles') return 'Your triangle is isosceles, but it is ' + c.angle + '-angled: its largest angle is ' + Math.max(...c.angs) + '°. Keep two sides equal, and move a corner until the angle between them is 90°.';
        return 'Your triangle is ' + c.angle + '-angled and scalene. It needs a right angle and two equal sides. Start with the right angle, then make the two sides that meet there the same length.';
      },
      win: () => { const c = classify(geo.points()); return 'A right angle between two equal sides of ' + fmtLen(c.len[c.eq[0]]) + ' units. The marks on the picture show both properties.'; },
      won() { geo.lock(); },
      solve() { geo.set(G10S); }
    };
  }
},

/* 11 */ {
  prompt: 'Now make an obtuse-angled scalene triangle.',
  sub: 'Drag a corner to another dot, or tap a corner and then a dot.',
  why: () => whyBox(pegPic(G11S, { say: 'An obtuse-angled scalene triangle on the pegboard: a long, low triangle with one wide angle' }), 15, [
    'This is one of many that work. Its angles are 22°, 135° and 23°: one of them is bigger than 90°, so it is obtuse-angled.',
    'Its sides are 3, 2.8 and 5.4 units, all different, so it is scalene. No tick marks appear because no two sides are equal.'
  ]),
  build(stage, ctl, ctx) {
    const geo = makeGeo(stage, G11, ctx, () => ctx.touch(true));
    return {
      check() {
        const c = classify(geo.points());
        if (!c.ok) return 'Those three corners are in one straight line, so there is no triangle. Move one corner off the line.';
        if (c.angle === 'obtuse' && c.side === 'scalene') return true;
        const big = Math.max(...c.angs);
        if (c.angle === 'obtuse') return 'Your triangle is obtuse-angled, but two of its sides are equal: both are ' + fmtLen(c.len[c.eq[0]]) + ' units. Move one corner so that all three sides are different.';
        if (c.side === 'scalene') return 'Your triangle is scalene, but its largest angle is ' + big + '°. An obtuse-angled triangle has one angle bigger than 90°. Move a corner to open one angle wider.';
        return 'Your triangle is ' + c.angle + '-angled and isosceles. It needs one angle bigger than 90° and three different side lengths.';
      },
      win: () => { const c = classify(geo.points()); return 'Its largest angle is ' + Math.max(...c.angs) + '°, which is obtuse, and its sides are ' + andList(c.len.map(fmtLen)) + ' units: all different.'; },
      won() { geo.lock(); },
      solve() { geo.set(G11S); }
    };
  }
},

/* 12 */ {
  prompt: 'Can a triangle be both right-angled and equilateral?',
  why: () => whyBox(triPic(more(T12, { k: 17, marks: ang(60, 60, 60) })), 10, [
    'An equilateral triangle has three equal angles. They add to 180°, so each one is ' + mx('180 ÷ 3 = 60°') + '.',
    'Making the triangle bigger changes its sides, not its angles. There is never room for an angle of 90°, so an equilateral triangle is always acute-angled.'
  ]),
  build(stage, ctl, ctx) {
    const box = h('<div class="ct-hold">' + triPic(T12) + '</div>');
    stage.append(box);
    const ch = makeChoices(ctl, ['No: each angle of an equilateral triangle is 60°', 'Yes', 'Only a large one'], ctx);
    ch.wrap.classList.add('ct-three');
    return {
      box,
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'The three angles of an equilateral triangle are equal, and they add to 180°. How big is each one?';
        return 'Enlarging a triangle makes its sides longer, but its angles stay the same. How big is each angle of an equilateral triangle?';
      },
      win: () => 'No. Three equal angles that add to 180° are 60° each, so an equilateral triangle is always acute-angled.',
      won() { ch.mark(0, 'good'); ch.lock(); box.innerHTML = triPic(more(T12, { marks: ang(60, 60, 60) })); },
      solve() { ch.set([0]); },
      recap: () => 'A triangle cannot be right-angled and equilateral: each angle is 60°.'
    };
  },
  then: {
    prompt: 'Can a triangle be both obtuse-angled and isosceles?',
    why: () => whyBox(triPic(more(T12B, { base: 170 })), 13, [
      'Yes. Here the angle between the two equal sides is 110°, which is obtuse. The other two angles are equal: ' + mx('(180 − 110) ÷ 2 = 35°') + ' each.',
      'Only the two equal angles have to be acute. The third angle can be acute, a right angle or obtuse.'
    ]),
    build(stage, ctl, ctx, p1) {
      stage.hidden = true;
      const ch = makeChoices(ctl, ['No: an isosceles triangle is always acute-angled', 'No: its two equal angles would both be obtuse', 'Yes'], ctx);
      ch.wrap.classList.add('ct-three');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 2) return true;
          ch.mark(s, 'bad');
          if (s === 0) return 'Isosceles triangles are often drawn tall and narrow, but think of the triangle with angles of 104°, 38° and 38°. What were its two names?';
          return 'The two equal angles cannot be obtuse: together they would be more than 180°. But an isosceles triangle has a third angle as well.';
        },
        win: () => 'Yes. The angle between the two equal sides can be obtuse, as in the triangle now shown: 110°, 35° and 35°.',
        won() { ch.mark(2, 'good'); ch.lock(); p1.box.innerHTML = triPic(T12B); stage.hidden = false; },
        solve() { ch.set([2]); }
      };
    }
  }
},

/* 13 */ {
  prompt: 'This triangle shows its three angles but no tick marks. Tap the two sides that are equal.',
  sub: 'Equal sides are opposite equal angles.',
  why: () => whyBox(triPic(still(T13, { base: 120, ticks: [1, 1, 0] })), 12, [
    'The two 64° angles are equal, so the sides opposite them are equal: the level side at the bottom (opposite the 64° at the top) and the right-hand side (opposite the 64° at the bottom left).',
    'The equal sides meet at the 52° corner. The left-hand side joins the two 64° angles and is the odd one out, though the triangle stands on a level side.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeTri(stage, more(T13, { tap: 'side', pick: 2 }), ctx, () => ctx.touch(pic.sel().length === 2));
    return {
      check() {
        const s = pic.sel();
        if (s.join() === '0,1') return true;
        pic.mark('bad');
        if (s.join() === '1,2') return 'Those are the two sloping sides, the equal pair in the usual picture of an isosceles triangle. Here, go by the angles: find the side opposite each 64° angle.';
        return 'Only one of those is opposite a 64° angle. Equal sides are opposite the equal angles, not between them.';
      },
      win: () => 'The level side and the right-hand side: each is opposite a 64° angle. The triangle is isosceles, and its equal sides are not the two sloping ones.',
      won() { pic.mark('good'); pic.lock(); pic.update({ tap: null, sel: [], ticks: [1, 1, 0] }); },
      solve() { pic.set([0, 1]); }
    };
  }
},

/* 14 */ {
  prompt: 'Is each statement always true, sometimes true or never true?',
  why: () => whyBox(row([triPic({ sides: [5, 7.07, 5], rot: 200, k: 14, ticks: [1, 0, 1], marks: [{ sq: true }, null, null], pad: 10, say: 'An isosceles triangle with a right angle between its equal sides' }), triPic({ sides: [5, 4, 5], rot: 75, k: 14, ticks: [1, 0, 1], pad: 10, say: 'An isosceles triangle with no right angle' })]), 14, [
    'Sometimes: an isosceles triangle can have a right angle between its equal sides (first picture), but most do not (second picture).',
    'Never: two equal angles would make two equal sides, and a scalene triangle has none. Always: each angle of an equilateral triangle is 60°, which is acute.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const pk = makePick(ctl, [
      { lab: 'An isosceles triangle is right-angled.', ans: 1, why: ['Think of an isosceles triangle with angles of 70°, 70° and 40°. Does it have a right angle?', '', 'Think of a triangle with angles of 90°, 45° and 45°. Two of its angles are equal. What does that make its sides?'] },
      { lab: 'A scalene triangle has two equal angles.', ans: 2, why: ['Two equal angles have equal sides opposite them. How many equal sides does a scalene triangle have?', 'Two equal angles have equal sides opposite them. How many equal sides does a scalene triangle have?', ''] },
      { lab: 'An equilateral triangle is acute-angled.', ans: 0, why: ['', 'How big is each angle of an equilateral triangle? Can that size ever change?', 'How big is each angle of an equilateral triangle? Is that less than 90°?'] }
    ], ['Always', 'Sometimes', 'Never'], ctx);
    return {
      check: () => pk.judge(),
      win: () => 'Sometimes, never, always. An isosceles triangle may or may not have a right angle, a scalene triangle has no equal angles, and every angle of an equilateral triangle is 60°.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students talk about triangles. Agree or disagree with each one.',
  why: () => whyBox(triPic(more(T15, { k: 16, pad: 14 })), 12, [
    'Ava: the tick marks show two equal sides, so the triangle is isosceles whichever way up it lies. Ben: 90° makes it right-angled, and the two equal 45° angles make it isosceles.',
    'Cam: the side name and the angle name answer different questions. A triangle with angles of 110°, 35° and 35° is isosceles and obtuse-angled.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(triPic(T15)));
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“This triangle cannot be isosceles because it is lying on its side.”', agree: false,
        hint: 'Look at the tick marks. How many sides are equal? Does turning a triangle change its sides?', why: 'The tick marks show two equal sides, so it is isosceles, whichever way up it lies.' },
      { who: who[1], say: '“A triangle with angles of 90°, 45° and 45° is right-angled and isosceles.”', agree: true,
        hint: 'One angle is 90°, and two angles are equal. What does each fact tell you?', why: 'The 90° angle makes it right-angled, and the two equal angles make it isosceles.' },
      { who: who[2], say: '“A triangle is either isosceles or obtuse-angled, not both.”', agree: false,
        hint: 'Think of the triangle with angles of 104°, 38° and 38°. What were its two names?', why: 'A triangle with angles of 104°, 38° and 38° is both: one name is from its sides, one from its angles.' }
    ], ctx);
    $('.claims', ctl).classList.add('ct-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. A triangle keeps its names however it is turned, and it has one name from its sides and one from its angles.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'By sides'], [4, 'By angles'], [8, 'Both at once']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A triangle is named from its sides and from its angles, not from the way it is drawn.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + triSvg(more(o, { pad: 9, say: '' }), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art({ sides: [5, 5, 3], rot: 40, k: 9, ticks: [1, 1, 0] }) + '<span>Side names: scalene (no equal sides), isosceles (two) and equilateral (three).</span></li>' +
    '<li>' + art({ angs: [30, 35], base: 60, rot: 10, marks: [null, null, { arc: 1 }] }) + '<span>Angle names: acute-angled, right-angled and obtuse-angled, from the largest angle.</span></li>' +
    '<li>' + art({ sides: [5, 7.07, 5], rot: 20, k: 9, ticks: [1, 0, 1], marks: [{ sq: true }, null, null] }) + '<span>Every triangle has one name of each kind.</span></li>' +
    '<li>' + art({ sides: [6, 3.5, 6], rot: 0, k: 8, ticks: [1, 0, 1] }) + '<span>The name comes from the properties, not from which way up the triangle is.</span></li></ul>'));
}
