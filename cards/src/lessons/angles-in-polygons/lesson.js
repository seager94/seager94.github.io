// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['polygon', 'angle sum', 'interior angle', 'quadrilateral', 'regular polygon'];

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

// A typed number. post: the unit shown after the box (the degree sign, or '' for a count). A decimal is read as well, so that it
// gets feedback and not "type a number"; a typed degree sign, comma or space is ignored.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="pg-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.replace(/[\s,$°º]/g, ''); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; },
    filled: () => inp.value.trim() !== '',
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number of degrees, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="pg-wy"><div class="pg-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="pg-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

const NUMW = 'Type a whole number, using digits only.';

/* ---------- a polygon drawn to scale from its interior angles ---------- */
// The vertices are numbered 0, 1, 2, ... anticlockwise. Directions are in degrees, anticlockwise from "to the right".
// o: { angs: the interior angle at each vertex, in order (they must add to (n − 2) × 180; one may be a reflex angle),
//      lens: the lengths in pixels of the first n − 2 sides (side i runs from vertex i to vertex i + 1); the last two
//            sides are worked out so that the polygon closes,
//      rot: the direction of side 0 (0), k: scale (1),
//      marks: { vertex: { fill: 'known' (yellow), 'find' (blue) or 'second' (purple); with no fill the arc is in ink,
//               lab: a label such as '95°' or '?', turn: degrees to swing the label away from the middle of the angle } },
//      ticks: true puts a tick mark on every side (equal sides),
//      start, diags: a vertex and the vertices joined to it by diagonals; the pieces that are triangles are shaded
//             (the starting vertex gets a blue dot when own is set),
//      centre: true cuts from a point inside instead: spokes lists the vertices joined to it, ring: true marks the full
//              turn around the point in blue,
//      own: true draws the diagonals or spokes in blue (the student's own marks; otherwise dashed ink),
//      tap: true makes the vertices buttons (makeSplit), s: scale on the page, say: the description for a screen reader }
const RAD = Math.PI / 180;
function polyGeo(o) {
  const n = o.angs.length, k = o.k || 1, hs = [];
  let hd = o.rot || 0;
  for (let i = 0; i < n; i++) { hs.push(hd); hd += 180 - o.angs[(i + 1) % n]; }
  const u = hs.map(a => [Math.cos(a * RAD), Math.sin(a * RAD)]);
  let sx = 0, sy = 0;
  o.lens.forEach((l, i) => { sx += l * u[i][0]; sy += l * u[i][1]; });
  const a = u[n - 2], b = u[n - 1], det = a[0] * b[1] - a[1] * b[0];
  const L = o.lens.concat([(-sx * b[1] + sy * b[0]) / det, (-a[0] * sy + a[1] * sx) / det]);
  const pts = [[0, 0]];
  for (let i = 0; i < n - 1; i++) pts.push([pts[i][0] + L[i] * k * u[i][0], pts[i][1] + L[i] * k * u[i][1]]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = 14;
  const bx = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  const mid = [xs.reduce((s, v) => s + v, 0) / n, ys.reduce((s, v) => s + v, 0) / n];
  return { n, hs, pts, bx, pad, mid, W: bx.x1 - bx.x0 + 2 * pad, H: bx.y1 - bx.y0 + 2 * pad };
}
// The pieces a polygon is cut into by diagonals from one vertex: each is a list of vertices.
function polyPieces(n, start, diags) {
  if (start == null) return [];
  const order = [], cuts = [0];
  for (let i = 1; i < n; i++) order.push((start + i) % n);
  order.forEach((v, p) => { if (p > 0 && p < n - 2 && diags.includes(v)) cuts.push(p); });
  cuts.push(n - 2);
  const out = [];
  for (let c = 0; c + 1 < cuts.length; c++) out.push([start].concat(order.slice(cuts[c], cuts[c + 1] + 1)));
  return out;
}
function polySvg(o, live) {
  const g = polyGeo(o), n = g.n, n1 = x => x.toFixed(1), marks = o.marks || {};
  const P = p => [g.pad + p[0] - g.bx.x0, g.pad + g.bx.y1 - p[1]], pt = p => n1(p[0]) + ' ' + n1(p[1]);
  const V = g.pts.map(P), M = P(g.mid), RF = 22;
  const path = vs => 'M' + vs.map(pt).join('L') + 'Z';
  const seg = (cls, p, q) => '<line class="' + cls + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>';
  let fills = '', under = '', lines = '', over = '', hits = '';
  const dg = 'pg-dg' + (o.own ? ' own' : '');
  if (o.centre) {
    const sp = o.spokes || [];
    for (let i = 0; i < n; i++) if (sp.includes(i) && sp.includes((i + 1) % n)) fills += '<path class="pg-t' + (i % 2) + (i === n - 1 && n % 2 ? ' pg-t2' : '') + '" d="' + path([M, V[i], V[(i + 1) % n]]) + '"/>';
    sp.forEach(i => { lines += seg(dg, M, V[i]); });
  } else if (o.start != null) {
    polyPieces(n, o.start, o.diags || []).forEach((pc, i) => { if (pc.length === 3) fills += '<path class="pg-t' + (i % 2) + '" d="' + path(pc.map(v => V[v])) + '"/>'; });
    (o.diags || []).forEach(v => { lines += seg(dg, V[o.start], V[v]); });
  }
  Object.keys(marks).forEach(key => {
    const i = +key, m = marks[key], from = g.hs[i], size = o.angs[i], cls = m.fill || 'plain', at = g.pts[i];
    const pol = (r, d) => P([at[0] + r * Math.cos(d * RAD), at[1] + r * Math.sin(d * RAD)]);
    const arc = 'M' + pt(pol(RF, from)) + 'A' + RF + ' ' + RF + ' 0 ' + (size > 180 ? 1 : 0) + ' 0 ' + pt(pol(RF, from + size));
    under += '<path class="pg-w ' + cls + '" d="M' + pt(V[i]) + 'L' + arc.slice(1) + 'Z"/>';
    over += '<path class="pg-arc ' + cls + '" d="' + arc + '"/>';
    if (m.lab) {
      const rl = size > 180 ? 36 : Math.max(RF + 18, Math.min(RF + 40, 17 / Math.tan(size / 2 * RAD) + 6)), p = pol(rl, from + size / 2 + (m.turn || 0));
      over += '<text class="pg-l' + (m.fill === 'find' ? ' q' : '') + '" x="' + n1(p[0]) + '" y="' + n1(p[1] + 6) + '" text-anchor="middle">' + m.lab + '</text>';
    }
  });
  lines += '<path class="pg-ln" d="' + path(V) + '"/>';
  if (o.ticks) V.forEach((p, i) => {
    const q = V[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]), v = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    lines += seg('pg-tick', [m[0] + 6 * v[1], m[1] - 6 * v[0]], [m[0] - 6 * v[1], m[1] + 6 * v[0]]);
  });
  if (o.centre) {
    if (o.ring) over += '<circle class="pg-ring" cx="' + n1(M[0]) + '" cy="' + n1(M[1]) + '" r="15"/>';
    over += '<circle class="pg-dot" cx="' + n1(M[0]) + '" cy="' + n1(M[1]) + '" r="4"/>';
  }
  if (o.start != null && !o.centre && o.own) over += '<circle class="pg-from" cx="' + n1(V[o.start][0]) + '" cy="' + n1(V[o.start][1]) + '" r="7"/>';
  if (live && o.tap) V.forEach((p, i) => {
    const on = o.centre ? (o.spokes || []).includes(i) : i === o.start || (o.diags || []).includes(i);
    over += '<circle class="pg-v" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="4"/>';
    hits += '<circle class="pg-hit" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="20" data-v="' + i + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Corner ' + (i + 1) + ' of ' + n + (i === o.start ? ', the corner the diagonals start from' : '') + '"/>';
  });
  return '<svg class="pg-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A polygon with ' + n + ' sides') + '">' + fills + under + lines + over + hits + '</svg>';
}
const polyWidth = o => 'width:min(100%,' + (polyGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
// polyPic(o, cap): a still polygon, as HTML (for cards, bridges, Why? panels and rows of pictures). cap: a caption under it.
const polyPic = (o, cap) => '<div class="pg-pic" style="' + polyWidth(o) + '">' + polySvg(o, false) + (cap ? '<p class="pg-cap">' + cap + '</p>' : '') + '</div>';
// A polygon on a card that can be redrawn: update(more).
function makePoly(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="pg-pic"></div>');
  const draw = () => { box.setAttribute('style', polyWidth(o)); box.innerHTML = polySvg(o, false); };
  draw(); host.append(box);
  return { update(o2) { Object.assign(o, o2); draw(); } };
}

// makeSplit(host, o, ctx): a polygon the student cuts into triangles. The first corner tapped becomes the starting
// corner (blue). Tapping another corner draws a diagonal to it from the starting corner, and tapping it again takes the
// diagonal away; a corner next to the starting corner is already joined to it by a side, and a note says so. Each
// piece that is a triangle is shaded as soon as it is one. Corners are reached with Tab and chosen with Enter.
// With o.centre the cut is from a point inside instead: tapping a corner joins it to that point.
// o as for polySvg, and onchange: called after each tap.
// start() is the starting corner; pieces() lists the number of sides of each piece; count() is the number of diagonals
// (or spokes); done() is true when every piece is a triangle; solve() draws every diagonal; lock() ends tapping.
function makeSplit(host, o, ctx) {
  o = Object.assign({ tap: true, own: true, diags: [], spokes: [] }, o);
  const n = o.angs.length;
  const wrap = h('<div class="pg-wrap"><div class="pg-pic"></div><p class="pg-note" aria-live="polite"></p></div>');
  const box = $('.pg-pic', wrap), note = $('.pg-note', wrap);
  let locked = false, said = '';
  const pieces = () => o.centre ? [] : polyPieces(n, o.start, o.diags).map(p => p.length);
  const done = () => o.centre ? o.spokes.length === n : o.start != null && pieces().every(p => p === 3);
  function draw(focus) {
    box.setAttribute('style', polyWidth(o));
    box.innerHTML = polySvg(o, !locked);
    note.hidden = locked;
    note.textContent = said || (o.centre ? 'Tap a corner to join it to the point inside.' : o.start == null ? 'Tap any corner to start from it.' : 'Tap another corner to draw a diagonal to it from the blue corner.');
    if (focus != null) { const el = box.querySelector('[data-v="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(v, byKey) {
    if (locked) return;
    said = '';
    if (o.centre) o.spokes = o.spokes.includes(v) ? o.spokes.filter(x => x !== v) : o.spokes.concat(v);
    else if (o.start == null) o.start = v;
    else if (v === o.start) { if (o.diags.length) said = 'That is the blue corner, where the diagonals start. Tap a different corner.'; else o.start = null; }
    else if ((v + 1) % n === o.start || (o.start + 1) % n === v) said = 'That corner is already joined to the blue corner by a side. Tap a corner that is not next to it.';
    else o.diags = o.diags.includes(v) ? o.diags.filter(x => x !== v) : o.diags.concat(v);
    draw(byKey ? v : null);
    if (o.onchange) o.onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.pg-hit'); if (el) tap(+el.dataset.v, false); });
  box.addEventListener('keydown', e => { const el = e.target.closest('.pg-hit'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); tap(+el.dataset.v, true); } });
  draw();
  host.append(wrap);
  return {
    start: () => o.start, pieces, done,
    count: () => o.centre ? o.spokes.length : o.diags.length,
    solve() {
      if (o.centre) o.spokes = o.angs.map((_, i) => i);
      else { if (o.start == null) o.start = 0; o.diags = o.angs.map((_, i) => i).filter(i => i !== o.start && (i + 1) % n !== o.start && (o.start + 1) % n !== i); }
      said = ''; draw();
    },
    update(o2) { Object.assign(o, o2); draw(); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1, ctx): draws or changes the picture and returns it, label, post: the unit after the box ('°' unless
//      given), ans, fb(v): feedback for one wrong value, hint: feedback for any other, win,
//      done(pic, p1): changes the picture once the answer is right, recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1, ctx) : null;
  const post = q.post == null ? '°' : q.post;
  const ans = makeAnswer(ctl, q.label, ctx, post);
  return Object.assign({
    pic,
    check() {
      const v = ans.value();
      if (v === q.ans) return true;
      ans.mark('bad');
      if (isNaN(v)) return post ? NUM : NUMW;
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A card where the student cuts a polygon into triangles from one corner and types how many triangles there are.
// q: { poly, ans, sides, win, recap }
const cutCard = q => (stage, ctl, ctx) => {
  let ans = null;
  const ready = () => ctx.touch(split.count() > 0 && !!ans && ans.filled());
  const split = makeSplit(stage, more(q.poly, { onchange: ready }));
  ans = makeAnswer(ctl, 'Number of triangles =', { touch: ready, submit: ctx.submit }, '');
  return Object.assign({
    split,
    check() {
      if (split.start() == null) return 'Tap a corner of the shape to start from, then draw the diagonals.';
      if (!split.done()) {
        const big = Math.max(...split.pieces());
        return 'The cutting is not finished: one piece still has ' + big + ' sides, so it is not a triangle. Draw another diagonal from the blue corner.';
      }
      const v = ans.value();
      if (v === q.ans) return true;
      ans.mark('bad');
      if (isNaN(v)) return NUMW;
      if (v === q.sides - 3) return 'That is the number of diagonals you drew. Count the shaded pieces they cut the shape into.';
      if (v === q.sides) return 'That is the number of sides. Count the shaded triangles inside the shape.';
      return 'Count the shaded pieces one at a time. Each is a triangle.';
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); split.lock(); },
    solve() { split.solve(); ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};
const known = lab => ({ fill: 'known', lab });
const find = lab => ({ fill: 'find', lab });
const small = (o, b) => more(more(o, b || {}), { s: 1 });
const row = pics => '<div class="pg-row">' + pics.join('') + '</div>';
const lines2 = a => '<div class="pg-arg">' + a.map(l => '<p>' + l + '</p>').join('') + '</div>';
const reg = (n, len, b) => more({ angs: Array.from({ length: n }, () => (n - 2) * 180 / n), lens: Array.from({ length: n - 2 }, () => len) }, b || {});
const fan = n => Array.from({ length: n - 3 }, (_, i) => i + 2);          // the corners joined to corner 0 by diagonals

// the pictures, each drawn to scale from its angles
const Q1 = { angs: [88, 97, 81, 94], lens: [190, 120], s: 1.15, start: 0, diags: [2],
  say: 'A quadrilateral. A diagonal joins two opposite corners and cuts it into two triangles' };
const Q2 = { angs: [83, 78, 104, 95], lens: [200, 130], s: 1.1, marks: { 0: find('?'), 1: known('78°'), 2: known('104°'), 3: known('95°') },
  say: 'A quadrilateral. Three of its angles are 78 degrees, 104 degrees and 95 degrees. The fourth is marked with a question mark' };
const Q2B = { marks: { 0: find('83°'), 1: known('78°'), 2: known('104°'), 3: known('95°') } };
const Q3 = { angs: [50, 30, 250, 30], lens: [170, 87.7], rot: 65, k: 1.3, s: 1, start: 2, diags: [0],
  say: 'An arrowhead: a quadrilateral with one corner pushed in, so that the angle inside the shape at that corner is a reflex angle. A diagonal from that corner to the tip cuts the arrowhead into two triangles' };
const Q3B = { marks: { 0: more(known('50°'), { turn: 11 }), 1: known('30°'), 2: more(known('250°'), { turn: 75 }), 3: known('30°') } };
const P5 = { angs: [100, 115, 95, 125, 105], lens: [130, 110, 120], s: 1.1,
  say: 'A pentagon: a polygon with 5 sides. Its corners can be tapped' };
const P5B = { start: 0, diags: fan(5), say: 'A pentagon cut into 3 triangles by 2 diagonals from one corner' };
const H7 = { angs: [120, 110, 135, 125, 100, 130], lens: [120, 100, 90, 110], k: 0.9, s: 1.1,
  say: 'A hexagon: a polygon with 6 sides. Its corners can be tapped' };
const H7B = { start: 0, diags: fan(6), say: 'A hexagon cut into 4 triangles by 3 diagonals from one corner' };
const P10 = { angs: [127, 105, 92, 130, 86], lens: [140, 120, 110], s: 1.1, marks: { 0: find('?'), 1: known('105°'), 2: known('92°'), 3: known('130°'), 4: known('86°') },
  say: 'A pentagon. Four of its angles are 105 degrees, 92 degrees, 130 degrees and 86 degrees. The fifth is marked with a question mark' };
const P10B = { marks: { 0: find('127°'), 1: known('105°'), 2: known('92°'), 3: known('130°'), 4: known('86°') } };
const R11 = reg(6, 84, { s: 1.1, ticks: true, marks: { 0: find('?'), 1: {}, 2: {}, 3: {}, 4: {}, 5: {} },
  say: 'A regular hexagon. Every side has a tick mark and every angle has an arc. One angle is marked with a question mark' });
const R11B = { marks: { 0: find('120°'), 1: {}, 2: {}, 3: {}, 4: {}, 5: {} } };
const P13 = { angs: [110, 98, 122, 104, 106], lens: [130, 115, 105], k: 0.82, s: 1.1, centre: true,
  say: 'A pentagon with a point marked inside it. Its corners can be tapped to join them to the point' };
const P13B = { spokes: [0, 1, 2, 3, 4], ring: true, say: 'A pentagon cut into 5 triangles by lines from a point inside it to each of its 5 corners. The full turn around the point is marked' };
const ROWS8 = [[3, 1, '180°'], [4, 2, '360°'], [5, 3, '540°'], [6, 4, '720°']];

const cards = [

/* 1 */ {
  prompt: 'A diagonal cuts this quadrilateral into two triangles. The angles of each triangle add to 180°. What do the four angles of the quadrilateral add to?',
  sub: 'The four corners of any four-sided tile have the same total, which is why four copies of the tile can meet at a point with no gap. Two triangles show what that total is.',
  why: () => whyBox(polyPic(small(Q1)), 14, [
    'Every angle of the two triangles lies in a corner of the quadrilateral, and together they fill all four corners exactly.',
    'So the quadrilateral’s angles add to the two triangles’ totals: ' + mx('2 × 180° = 360°') + '.'
  ]),
  build: typed({
    draw: stage => makePoly(stage, Q1),
    label: 'The four angles add to', ans: 360,
    fb: v => v === 180 ? 'That is the total for one triangle. The quadrilateral is made of both triangles.'
      : v === 720 ? 'That is ' + mx('4 × 180°') + ', one lot of 180° for each corner. Count the triangles, not the corners.'
      : v === 540 ? 'That is three lots of 180°. Count the triangles the diagonal makes.'
      : v === 90 ? 'That halves 180°. The triangles are put together, so their totals are added.' : '',
    hint: 'Every angle of the two triangles is part of a corner of the quadrilateral. Put the two triangles’ totals together.',
    win: mx('2 × 180° = 360°') + '. Two triangles fill the four corners exactly.'
  })
},

/* 2 */ {
  prompt: 'Three angles of this quadrilateral are 78°, 104° and 95°. What is the fourth angle?',
  why: () => whyBox(polyPic(small(Q2, Q2B)), 14, [
    'The four angles add to 360°, and three of them use up ' + mx('78° + 104° + 95° = 277°') + '.',
    'The fourth angle is what is left: ' + mx('360° − 277° = 83°') + '.'
  ]),
  build: typed({
    draw: stage => makePoly(stage, Q2),
    label: 'Fourth angle =', ans: 83,
    fb: v => v === 277 ? 'That is the three given angles added together. The fourth angle is what is left of the quadrilateral’s total.'
      : v === 263 ? 'That takes the three angles from 540°. A quadrilateral cuts into two triangles: what do its angles add to?'
      : v === 97 ? 'That uses 180°, the total for one triangle. A quadrilateral cuts into two triangles.' : '',
    hint: 'The four angles of a quadrilateral add to 360°. Three are known: how much is left for the fourth?',
    win: mx('360° − 78° − 104° − 95° = 83°') + '. The fourth angle is what is left of 360°.',
    done: pic => pic.update(Q2B)
  })
},

/* 3 */ {
  prompt: 'This arrowhead is a quadrilateral too, but one of its angles is a reflex angle (larger than 180°). The diagonal shown stays inside it. What is the angle sum of the arrowhead?',
  why: () => whyBox(polyPic(small(Q3, Q3B)), 13.5, [
    'The diagonal still cuts the shape into two triangles, and their angles still fill the four corners exactly: ' + mx('2 × 180° = 360°') + '.',
    'The reflex angle is large, but the other three are small: ' + mx('50° + 30° + 250° + 30° = 360°') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePoly(stage, Q3);
    const ch = makeChoices(ctl, ['180°', '360°', 'More than 360°, because of the reflex angle'], ctx);
    ch.wrap.classList.add('pg-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'That is the total for one triangle. Count the triangles the diagonal cuts the arrowhead into.';
        return 'The reflex angle is large, but look at the other three corners: they are narrow. Count the triangles the diagonal makes. Do their angles fill the four corners exactly?';
      },
      win: () => 'The diagonal cuts the arrowhead into two triangles, so its angles add to ' + mx('2 × 180° = 360°') + ', like every quadrilateral.',
      won() { ch.mark(1, 'good'); ch.lock(); pic.update(Q3B); },
      solve() { ch.set([1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Every <b>quadrilateral</b> cuts into 2 triangles, so its <b>angle sum</b> is ' + mx('2 × 180° = 360°') + '.',
  sub: 'It does not matter what shape the quadrilateral is, or whether one of its angles is a reflex angle.',
  show(stage) { stage.append(h(row([polyPic(more(Q1, { k: 0.8, s: 1 })), polyPic(more(Q3, { k: 0.85, s: 1 }))]))); }
},

/* 5 */ {
  prompt: 'A pentagon has 5 sides. Cut this one into triangles by drawing every diagonal you can from one corner. How many triangles are there?',
  sub: 'A diagonal joins two corners that are not next to each other.',
  why: () => whyBox(polyPic(small(P5, P5B)), 14, [
    'From one corner of a pentagon, two corners are next to it and are already joined to it by sides. That leaves 2 corners to draw diagonals to.',
    '2 diagonals cut the pentagon into 3 triangles. Whichever corner you start from, there are 3.'
  ]),
  build: cutCard({ poly: P5, ans: 3, sides: 5, win: '2 diagonals from one corner cut the pentagon into 3 triangles.' })
},

/* 6 */ {
  prompt: 'The pentagon cuts into 3 triangles. So what do the five angles of a pentagon add to?',
  why: () => whyBox(polyPic(small(P5, P5B)), 14, [
    'Every angle of the 3 triangles lies in a corner of the pentagon, and together they fill the five corners exactly.',
    mx('3 × 180° = 540°') + '. It is the number of triangles that counts, not the number of sides.'
  ]),
  build: typed({
    draw: stage => makePoly(stage, more(P5, P5B)),
    label: 'The five angles add to', ans: 540,
    fb: v => v === 900 ? 'That is ' + mx('5 × 180°') + ', one triangle for each side. Count the triangles in the picture.'
      : v === 360 ? 'That is the total for a quadrilateral, which cuts into 2 triangles. Count the triangles in this pentagon.'
      : v === 180 ? 'That is the total for one triangle. The pentagon is made of all the triangles in the picture.'
      : v === 720 ? 'That is four lots of 180°. Count the triangles in the picture.' : '',
    hint: 'Each triangle’s angles add to 180°, and every one of those angles is part of a corner of the pentagon.',
    win: mx('3 × 180° = 540°') + '. Three triangles fill the five corners.'
  })
},

/* 7 */ {
  prompt: 'A hexagon has 6 sides. Cut this one into triangles with diagonals from one corner. How many triangles?',
  why: () => whyBox(polyPic(small(H7, H7B)), 13, [
    'From one corner of a hexagon there are 3 corners to draw diagonals to: every corner except itself and the two next to it.',
    '3 diagonals make 4 triangles. Each extra side adds one more triangle.'
  ]),
  build: cutCard({ poly: H7, ans: 4, sides: 6, win: '3 diagonals from one corner cut the hexagon into 4 triangles.', recap: 'A hexagon cuts into 4 triangles from one corner.' }),
  then: {
    prompt: 'So what is the angle sum of a hexagon?',
    why: () => whyBox(polyPic(small(H7, H7B)), 13, [
      'The 4 triangles fill the six corners of the hexagon exactly.',
      mx('4 × 180° = 720°') + '. Not ' + mx('6 × 180°') + ': there are 6 sides but only 4 triangles.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.split,
      label: 'Angle sum =', ans: 720,
      fb: v => v === 1080 ? 'That is ' + mx('6 × 180°') + ', one triangle for each side. How many triangles did the hexagon cut into?'
        : v === 540 ? 'That is ' + mx('3 × 180°') + '. 3 is the number of diagonals, and the number of triangles in a pentagon. How many triangles did the hexagon cut into?'
        : v === 360 ? 'That is the total for a quadrilateral. A polygon with more sides cuts into more triangles, so its total is larger.' : '',
      hint: 'Each of the triangles has an angle sum of 180°, and together they fill the corners of the hexagon.',
      win: mx('4 × 180° = 720°') + '. Four triangles fill the six corners.'
    })
  }
},

/* 8 */ {
  prompt: 'The table shows what you have found so far. Fill in the row for a polygon with 8 sides.',
  sub: 'Look across each row as well as down each column.',
  why: () => whyBox(polyPic(reg(8, 58, { start: 0, diags: fan(8), say: 'A regular polygon with 8 sides, cut into 6 triangles by 5 diagonals from one corner' })), 11, [
    'In every row the number of triangles is 2 less than the number of sides, so 8 sides give ' + mx('8 − 2 = 6') + ' triangles.',
    mx('6 × 180° = 1080°') + '. The table skips 7 sides, so going one step down each column gives the wrong row.'
  ]),
  build(stage, ctl, ctx) {
    const t = h('<table class="pg-tbl"><thead><tr><th>Sides</th><th>Triangles</th><th>Angle sum</th></tr></thead><tbody>' +
      ROWS8.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>').join('') +
      '<tr><td>8</td><td><input id="tb0" type="text" inputmode="numeric" autocomplete="off" maxlength="5" aria-label="Triangles in a polygon with 8 sides"></td>' +
      '<td><span class="pg-box"><input id="tb1" type="text" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="Angle sum of a polygon with 8 sides, in degrees"><span class="m">°</span></span></td></tr></tbody></table>');
    const ins = [...t.querySelectorAll('input')];
    ins.forEach(inp => {
      inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(ins.every(x => x.value.trim() !== '')); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
    });
    stage.append(t);
    const val = i => { const v = ins[i].value.replace(/[\s,°º]/g, ''); return /^\d+$/.test(v) ? +v : NaN; };
    return {
      check() {
        const a = val(0), b = val(1);
        if (a === 6 && b === 1080) return true;
        if (a !== 6) ins[0].classList.add('bad');
        if (b !== 1080) ins[1].classList.add('bad');
        if (isNaN(a) || isNaN(b)) return NUMW;
        if (a === 5) return 'That is the next number down the column, but the table jumps from 6 sides to 8. Look across the rows: how does the number of triangles compare with the number of sides?';
        if (a === 8) return 'That is the number of sides. In each row above, compare the number of triangles with the number of sides.';
        if (a !== 6) return 'Look across each row: 3 sides and 1 triangle, 4 sides and 2 triangles. What is the link between the two numbers?';
        if (b === 1440) return 'The number of triangles is right. But ' + mx('8 × 180°') + ' counts a triangle for every side. Multiply 180° by the number of triangles.';
        if (b === 900) return 'The number of triangles is right. That angle sum is one step on from 720°, so it belongs to a row for 7 sides. Use the number of triangles in this row.';
        return 'The number of triangles is right. Each triangle adds 180° to the angle sum.';
      },
      win: () => '8 sides give ' + mx('8 − 2 = 6') + ' triangles, and ' + mx('6 × 180° = 1080°') + '.',
      won() { ins.forEach(inp => { inp.classList.remove('bad'); inp.classList.add('good'); inp.disabled = true; }); },
      solve() { ins[0].value = '6'; ins[1].value = '1080'; }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>polygon</b> with <i class="v">n</i> sides cuts into ' + mx('<i class="v">n</i> − 2') + ' triangles, so its angle sum is ' + mx('(<i class="v">n</i> − 2) × 180°') + '.',
  sub: 'In words: take 2 from the number of sides, then multiply by 180°.',
  show(stage) { stage.append(h('<div class="pg-wy">' + polyPic(more(H7, more(H7B, { k: 0.8, s: 1 }))) + lines2(['6 sides, so ' + mx('6 − 2 = 4') + ' triangles', 'Angle sum: ' + mx('4 × 180° = 720°')]) + '</div>')); }
},

/* 10 */ {
  prompt: 'Four angles of this pentagon are 105°, 92°, 130° and 86°. What is the fifth angle?',
  why: () => whyBox(polyPic(small(P10, P10B)), 15, [
    'A pentagon cuts into 3 triangles, so its angle sum is ' + mx('3 × 180° = 540°') + '.',
    'The four known angles add to 413°, so the fifth is ' + mx('540° − 413° = 127°') + '.'
  ]),
  build: typed({
    draw: stage => makePoly(stage, P10),
    label: 'Fifth angle =', ans: 127,
    fb: v => v === 413 ? 'That is the four given angles added together. The fifth angle is what is left of the pentagon’s angle sum.'
      : v === 53 ? 'That uses 360°, the angle sum of a quadrilateral. A pentagon cuts into 3 triangles.'
      : v === 307 ? 'That uses 720°, the angle sum of a hexagon. A pentagon has 5 sides: how many triangles?'
      : v === 487 ? 'That uses ' + mx('5 × 180°') + ', a triangle for each side. A pentagon cuts into 2 fewer triangles than it has sides.' : '',
    hint: 'First find the angle sum of a pentagon: take 2 from the number of sides, then multiply by 180°. Then take away the four known angles.',
    win: mx('3 × 180° = 540°') + ', and ' + mx('540° − 413° = 127°') + '.',
    done: pic => pic.update(P10B)
  })
},

/* 11 */ {
  prompt: 'A regular hexagon has six equal sides and six equal angles. How big is each interior angle?',
  why: () => whyBox(polyPic(small(R11, R11B)), 12, [
    'A hexagon cuts into 4 triangles, so its angle sum is ' + mx('4 × 180° = 720°') + '.',
    'The six angles are equal, so each is ' + mx('720° ÷ 6 = 120°') + '.'
  ]),
  build: typed({
    draw: stage => makePoly(stage, R11),
    label: 'Each angle =', ans: 120,
    fb: v => v === 60 ? 'That is ' + mx('360° ÷ 6') + '. 360° is the angle sum of a quadrilateral. What is the angle sum of a hexagon?'
      : v === 720 ? 'That is the six angles together. They are equal, so how big is one?'
      : v === 180 ? 'That is ' + mx('6 × 180° ÷ 6') + ', with a triangle for every side. A hexagon cuts into 4 triangles.'
      : v === 144 ? 'That shares the angle sum among 5 angles. A hexagon has 6.'
      : v === 90 ? 'That shares 540°, the angle sum of a pentagon. A hexagon cuts into one more triangle.' : '',
    hint: 'Find the angle sum of a hexagon first. Then share it equally among the six angles.',
    win: mx('4 × 180° = 720°') + ', and ' + mx('720° ÷ 6 = 120°') + '.',
    done: pic => pic.update(R11B)
  })
},

/* 12 */ {
  prompt: 'The angle sum of a polygon is 1260°. How many sides does it have?',
  why: () => whyBox(polyPic(reg(9, 52, { start: 0, diags: fan(9), say: 'A polygon with 9 sides, cut into 7 triangles by 6 diagonals from one corner' })), 11, [
    'Each triangle gives 180°, so the polygon cuts into ' + mx('1260° ÷ 180° = 7') + ' triangles.',
    'There are 2 fewer triangles than sides, so it has ' + mx('7 + 2 = 9') + ' sides.'
  ]),
  build: typed({
    draw: stage => { stage.hidden = true; return null; },
    label: 'Number of sides =', post: '', ans: 9,
    fb: v => v === 7 ? 'That is the number of triangles: ' + mx('1260° ÷ 180°') + '. A polygon has more sides than triangles. How many more?'
      : v === 5 ? 'That takes 2 from the number of triangles. There are 2 fewer triangles than sides, so the sides are the larger number.'
      : v === 8 ? 'Close. The polygon cuts into 7 triangles. Check the table in your head: 3 sides, 1 triangle; 4 sides, 2 triangles.' : '',
    hint: 'First find how many triangles make 1260°. Then use the link between triangles and sides: cut from one corner, there are 2 fewer triangles than sides.',
    win: mx('1260° ÷ 180° = 7') + ' triangles, and ' + mx('7 + 2 = 9') + ' sides.'
  })
},

/* 13 */ {
  sub: 'Make Zoe’s cut first: tap each corner to join it to the point.',
  prompt: 'Zoe cut a pentagon into 5 triangles from a point inside it. She said, “So the angle sum is ' + mx('5 × 180°') + '.” That is not the angle sum of a pentagon. What went wrong?',
  why: () => whyBox(polyPic(small(P13, P13B)), 13, [
    'The angle sum of the pentagon is the total of the angles at its five corners.',
    'Each of Zoe’s triangles also has an angle at the point inside. Those five angles are not at a corner of the pentagon, so they should not be counted.'
  ]),
  build(stage, ctl, ctx) {
    let ch = null;
    const ready = () => ctx.touch(pic.done() && !!ch && ch.sel().length > 0);
    const pic = makeSplit(stage, more(P13, { onchange: ready }));
    ch = makeChoices(ctl, ['The triangles overlap', 'A pentagon cannot be cut that way', 'The angles around the point inside are not angles of the pentagon'], { touch: ready, submit: ctx.submit });
    ch.wrap.classList.add('pg-three');
    return {
      pic,
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Look at the picture: the five triangles sit side by side and share only their edges. Look instead at where the angles of each triangle are.';
        return 'The cut is fine: five triangles fill the pentagon. Look at the three angles of one triangle. Are all of them at a corner of the pentagon?';
      },
      win: () => 'Each triangle has one angle at the point inside. Those angles are not at the corners of the pentagon.',
      won() { ch.mark(2, 'good'); ch.lock(); pic.lock(); pic.update({ ring: true }); },
      solve() { ch.set([2]); pic.solve(); },
      recap: () => 'The angles around the point inside are not angles of the pentagon.'
    };
  },
  then: {
    prompt: 'The angles around the point make a full turn. Take a full turn away from ' + mx('5 × 180°') + '. What is left?',
    why: () => whyBox(polyPic(small(P13, P13B)), 13, [
      'The five triangles’ angles add to ' + mx('5 × 180° = 900°') + '. The ones around the point make a full turn, 360°.',
      mx('900° − 360° = 540°') + ', the same as ' + mx('3 × 180°') + ' from cutting at one corner. Both ways of cutting agree.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: mx('5 × 180° −') + ' a full turn =', ans: 540,
      fb: v => v === 900 ? 'That is ' + mx('5 × 180°') + ' with nothing taken away. How many degrees are there in a full turn?'
        : v === 720 ? 'That takes away 180°, which is half a turn. The angles around the point go all the way around.'
        : v === 1260 ? 'That adds the full turn. The angles around the point are not part of the pentagon, so take them away.'
        : v === 810 ? 'That takes away 90°, a quarter turn. The angles around the point go all the way around.' : '',
      hint: 'Work out ' + mx('5 × 180°') + ' first. A full turn is 360°.',
      win: mx('900° − 360° = 540°') + ', the same total as 3 triangles from one corner.'
    })
  }
},

/* 14 */ {
  prompt: 'One more side is added to a polygon. What happens to its angle sum?',
  why: () => whyBox(row([polyPic(more(P5, more(P5B, { k: 0.6, s: 1 })), '5 sides: 540°'), polyPic(more(H7, more(H7B, { k: 0.6, s: 1 })), '6 sides: 720°')]), 17, [
    'One more side means one more triangle when the polygon is cut from one corner.',
    'One more triangle adds 180°: from 540° to 720°, and from 720° to 900° for 7 sides. It is the same step every time.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['It goes up by 180°', 'It goes up by 360°', 'It depends on the polygon'], ctx);
    ch.wrap.classList.add('pg-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'One more side makes one more triangle when the polygon is cut from one corner. What does one triangle add to the total?';
        return 'Think of the table: 180°, 360°, 540°, 720°. Did the step from one row to the next depend on which polygon it was?';
      },
      win: () => 'One more side makes one more triangle, and one more triangle adds 180°.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(polyPic(reg(10, 46, { start: 0, diags: fan(10), say: 'A polygon with 10 sides, cut into 8 triangles by 7 diagonals from one corner' })), 11, [
    'Count triangles, not sides: a polygon cuts into 2 fewer triangles than it has sides. Here 10 sides give 8 triangles.',
    'So a pentagon has ' + mx('3 × 180° = 540°') + ', and every quadrilateral has ' + mx('2 × 180° = 360°') + ', whatever its shape.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Dee', 'Leo', 'Mia'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“A pentagon’s angles add to ' + mx('5 × 180°') + '.”', agree: false,
        hint: 'Think of the pentagon you cut from one corner. How many triangles did it make?', why: 'A pentagon cuts into 3 triangles, not 5, so its angles add to ' + mx('3 × 180°') + '.' },
      { who: who[1], say: '“Every quadrilateral’s angles add to 360°, even one with a reflex angle.”', agree: true,
        hint: 'Think of the arrowhead. How many triangles did its diagonal make?', why: 'Any quadrilateral cuts into 2 triangles, the arrowhead included.' },
      { who: who[2], say: '“A polygon with 10 sides cuts into 8 triangles from one corner.”', agree: true,
        hint: 'Compare the number of triangles with the number of sides for the shapes you have cut: 4 sides, 5 sides, 6 sides.', why: 'There are always 2 fewer triangles than sides.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Leo and Mia are right. Dee counted a triangle for every side, but a polygon cuts into 2 fewer triangles than it has sides.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Quadrilaterals'], [4, 'More sides'], [9, 'Using the sum']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Cut a polygon into triangles to find its angle sum.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + polySvg(more(o, { say: '' }), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(more(P5, more(P5B, { k: 0.3 }))) + '<span>Cut a polygon into triangles from one corner: there are 2 fewer triangles than sides.</span></li>' +
    '<li>' + art(more(H7, more(H7B, { k: 0.28 }))) + '<span>Angle sum = (number of sides − 2) × 180°.</span></li>' +
    '<li>' + art(more(Q1, { k: 0.3 })) + '<span>A quadrilateral’s angles add to 360°.</span></li>' +
    '<li>' + art(reg(6, 25, { ticks: true })) + '<span>In a regular polygon, divide the angle sum by the number of angles.</span></li></ul>'));
}
