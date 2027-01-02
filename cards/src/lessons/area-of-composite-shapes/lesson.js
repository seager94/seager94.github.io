// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['composite shape', 'area'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (...a) => Object.assign({}, ...a);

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ac-box">' +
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
const whyBox = (pic, width, lines) => '<div class="ac-wy"><div class="ac-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ac-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
const AC_PAD = [26, 52, 28, 52];
let AC_ID = 0;
function compBox(o) {
  const all = o.pts.concat((o.dash || []).flatMap(d => [d.a, d.b])), xs = all.map(p => p[0]), ys = all.map(p => p[1]), pad = o.pad || AC_PAD;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x0, x1, y0, y1, pad, W: pad[3] + (x1 - x0) * o.k + pad[1], H: pad[0] + (y1 - y0) * o.k + pad[2] };
}
function compSvg(o, live) {
  const { x0, x1, y0, y1, pad, W, H } = compBox(o), k = o.k, n = o.pts.length, labs = o.labs || [], at = o.at || {}, dash = o.dash || [];
  const P = p => [pad[3] + (p[0] - x0) * k, pad[0] + (y1 - p[1]) * k];
  const n1 = v => (+v).toFixed(1), q = o.pts.map(P), nxt = i => (i + 1) % n;
  const line = (cls, a, b) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
  const txt = (cls, x, y, anchor, t) => '<text class="ac-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  // twice the signed area on the page: its sign says which way round the corners go
  const turn = q.reduce((t, a, i) => t + a[0] * q[nxt(i)][1] - q[nxt(i)][0] * a[1], 0) > 0 ? 1 : -1;
  // a label beside the line ab, t of the way along it, on the side of the unit normal (nx, ny)
  const beside = (a, b, t, nx, ny, label, cls) => {
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    return txt(cls, x + nx * 9, y + ny * 9 + (ny > 0.5 ? 14 : ny < -0.5 ? -2 : 6), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label);
  };
  const normal = (a, b, sign) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); return [sign * (b[1] - a[1]) / len, -sign * (b[0] - a[0]) / len]; };
  const ra = (v, u, w) => '<path class="ac-ra" d="M' + n1(v[0] + u[0] * 9) + ' ' + n1(v[1] + u[1] * 9) + 'L' + n1(v[0] + (u[0] + w[0]) * 9) + ' ' + n1(v[1] + (u[1] + w[1]) * 9) + 'L' + n1(v[0] + w[0] * 9) + ' ' + n1(v[1] + w[1] * 9) + '"/>';
  const unit = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; };
  const pg = pts => pts.map(p => { const z = P(p); return n1(z[0]) + ',' + n1(z[1]); }).join(' ');
  const id = 'ac-clip' + (++AC_ID), poly = pg(o.pts), pieces = o.pieces || [];
  let s = '';
  let rim = '';
  const box4 = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  if (o.around) {
    s += '<rect class="ac-miss" x="' + n1(pad[3]) + '" y="' + n1(pad[0]) + '" width="' + n1((x1 - x0) * k) + '" height="' + n1((y1 - y0) * k) + '"/>';
    // the sides of the surrounding rectangle, dashed wherever the shape's own outline does not run along them
    box4.forEach((a, i) => {
      const b = box4[(i + 1) % 4], ts = [0, 1].concat(o.pts.filter(p => onSeg(p, a, b)).map(p => Math.hypot(p[0] - a[0], p[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]))).sort((u, v) => u - v);
      const at2 = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      ts.forEach((t, j) => { if (j && t - ts[j - 1] > 1e-6 && !onEdge(o.pts, at2((t + ts[j - 1]) / 2))) rim += line('ac-dash', P(at2(ts[j - 1])), P(at2(t))); });
    });
  }
  s += '<polygon class="ac-shape ' + (o.fill || 'known') + '" points="' + poly + '"/>';
  pieces.forEach(pc => { s += '<polygon class="ac-piece ' + pc.fill + '" points="' + pg(pc.pts) + '"/>'; });
  if (o.cells) {
    s += '<clipPath id="' + id + '"><polygon points="' + poly + '"/></clipPath><g clip-path="url(#' + id + ')">';
    for (let x = Math.ceil(x0); x <= x1; x++) s += line('ac-gl', P([x, y0]), P([x, y1]));
    for (let y = Math.ceil(y0); y <= y1; y++) s += line('ac-gl', P([x0, y]), P([x1, y]));
    s += '</g>';
  }
  if (pieces.length) pieces.forEach(pc => { s += '<polygon class="ac-pline ' + pc.fill + '" points="' + pg(pc.pts) + '"/>'; });
  else if (o.cells) s += '<polygon class="ac-shape plain" points="' + poly + '"/>';
  s += rim;
  dash.forEach(d => { if (!(rim && onEdge(box4, [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2]))) s += line('ac-dash', P(d.a), P(d.b)); });
  (o.cuts || []).forEach(c => { s += line('ac-cut' + (c[2] ? ' ' + c[2] : ''), P(c[0]), P(c[1])); });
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
      s += '<circle class="ac-dot' + (d.on ? ' on' : '') + '" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + (d.on ? 6.5 : 3.5) + '"/>';
      if (live) s += '<circle class="ac-dhit" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(r) + '" data-i="' + i + '" tabindex="0" role="button" aria-pressed="' + !!d.on + '" aria-label="Point on the outline, ' + (d.p[0] - x0) + ' across and ' + (d.p[1] - y0) + ' up"/>';
    });
  }
  return '<svg class="ac-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.dots ? 'group' : 'img') + '" aria-label="' + (o.say || 'A composite shape') + '">' + s + '</svg>';
}
const compWidth = o => 'width:min(100%,' + (compBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
// compPic(o): a still, labelled composite shape, as HTML (for bridges, Why? panels and rows of pictures).
const compPic = o => '<div class="ac-pic" style="' + compWidth(o) + '">' + compSvg(o, false) + '</div>';
// makeComp(host, o): the same picture on a card. update(more) redraws it with changes.
function makeComp(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="ac-pic" style="' + compWidth(o) + '">' + compSvg(o, false) + '</div>');
  host.append(box);
  return { update(more2) { Object.assign(o, more2); box.innerHTML = compSvg(o, false); } };
}

/* ---------- cutting a shape into pieces ---------- */
const EPS = 1e-9;
const same = (a, b) => Math.abs(a[0] - b[0]) < EPS && Math.abs(a[1] - b[1]) < EPS;
const onSeg = (p, a, b) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) < 1e-7 &&
  Math.min(a[0], b[0]) - EPS <= p[0] && p[0] <= Math.max(a[0], b[0]) + EPS && Math.min(a[1], b[1]) - EPS <= p[1] && p[1] <= Math.max(a[1], b[1]) + EPS;
const onEdge = (pts, p) => pts.some((a, i) => onSeg(p, a, pts[(i + 1) % pts.length]));
const inPoly = (pts, p) => { let c = false; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) c = !c; }); return c; };
// the signed area of a polygon (positive when its corners go anticlockwise, y upwards)
const polyArea = pts => pts.reduce((t, a, i) => { const b = pts[(i + 1) % pts.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
// a polygon without the points that lie on a straight side
const tidy = pts => pts.filter((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-7; });
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
// every whole-number point on the outline, in order round the shape
function outlineDots(pts) {
  const out = [];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], g = gcd(Math.round(Math.abs(b[0] - a[0])), Math.round(Math.abs(b[1] - a[1]))) || 1;
    for (let j = 0; j < g; j++) out.push([a[0] + (b[0] - a[0]) * j / g, a[1] + (b[1] - a[1]) * j / g]);
  });
  return out;
}
// cutParts(pts, a, b, unit): what one straight cut from a to b (two points on the outline) does to the shape.
// Returns { kind: 'none' (no cut), 'edge' (the line runs along the outline or touches it on the way),
//           'outside' (part of the line is outside the shape) or 'split',
//           and for a split: a, b, big and small: the two pieces, each { pts, area, rect: is it a rectangle, w, ht: the
//           width and height of its box, cx, cy: the middle of its box }, and
//           segs: a label for every side of a piece that lies on the outline, for compSvg }.
function cutParts(pts, a, b, unit) {
  const ring = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    ring.push(p);
    [a, b].filter(c => !same(c, p) && !same(c, q) && onSeg(c, p, q)).sort((c, d) => Math.hypot(c[0] - p[0], c[1] - p[1]) - Math.hypot(d[0] - p[0], d[1] - p[1])).forEach(c => ring.push(c));
  });
  const ia = ring.findIndex(p => same(p, a)), ib = ring.findIndex(p => same(p, b));
  if (ia < 0 || ib < 0 || ia === ib) return { kind: 'none' };
  let edge = 0, out = 0;
  for (let j = 1; j < 40; j++) {
    const s = [a[0] + (b[0] - a[0]) * j / 40, a[1] + (b[1] - a[1]) * j / 40];
    if (onEdge(pts, s)) edge++; else if (!inPoly(pts, s)) out++;
  }
  if (pts.some(p => !same(p, a) && !same(p, b) && onSeg(p, a, b))) edge++;
  if (out) return { kind: 'outside' };
  if (edge) {
    // a line that carries on along the outline past a corner: the part of it inside the shape is the cut
    for (const v of pts.filter(p => !same(p, a) && !same(p, b) && onSeg(p, a, b))) {
      for (const c of [cutParts(pts, a, v, unit), cutParts(pts, v, b, unit)]) if (c.kind === 'split') return c;
    }
    return { kind: 'edge' };
  }
  const lo = Math.min(ia, ib), hi = Math.max(ia, ib);
  const piece = raw => {
    const p = tidy(raw), A = polyArea(p), xs = p.map(v => v[0]), ys = p.map(v => v[1]);
    const w = Math.max(...xs) - Math.min(...xs), ht = Math.max(...ys) - Math.min(...ys);
    return { pts: p, area: Math.abs(A), sign: A > 0 ? 1 : -1, w, ht, cx: Math.min(...xs) + w / 2, cy: Math.min(...ys) + ht / 2,
      rect: p.length === 4 && p.every((v, i) => { const u = p[(i + 1) % 4]; return Math.abs(v[0] - u[0]) < EPS || Math.abs(v[1] - u[1]) < EPS; }) };
  };
  const ps = [piece(ring.slice(lo, hi + 1)), piece(ring.slice(hi).concat(ring.slice(0, lo + 1)))].sort((u, v) => v.area - u.area);
  const segs = [];
  ps.forEach(pc => pc.pts.forEach((v, i) => {
    const w = pc.pts[(i + 1) % pc.pts.length], dx = w[0] - v[0], dy = w[1] - v[1], len = Math.hypot(dx, dy);
    if (![0.1, 0.3, 0.5, 0.7, 0.9].every(t => onEdge(pts, [v[0] + dx * t, v[1] + dy * t]))) return;
    segs.push({ a: v, b: w, lab: (Math.abs(len - Math.round(len)) < 1e-6 ? Math.round(len) : len.toFixed(1)) + (unit ? ' ' + unit : ''), out: [pc.sign * dy / len, -pc.sign * dx / len] });
  }));
  return { kind: 'split', a, b, big: ps[0], small: ps[1], segs };
}
// cutView(o, c, more): the picture of a shape after the cut c (from cutParts): the larger piece yellow, the smaller
// purple, each piece's own sides labelled, the cut dashed. more: changes, such as { labs: o.labs, segs: [] } to keep
// the whole shape's labels.
const cutView = (o, c, more2) => Object.assign({}, o, { labs: [], pieces: [{ pts: c.big.pts, fill: 'known' }, { pts: c.small.pts, fill: 'other' }], segs: c.segs, cuts: [[c.a, c.b]] }, more2);
const cutPic = (o, a, b, more2) => compPic(cutView(o, cutParts(o.pts, a, b, o.unit), more2));

// makeCutShape(host, o, ctx, onchange): a composite shape that the student cuts with one straight line. Every
// whole-number point on the outline is a button; a tap on two of them draws the cut between them (in blue). If the line
// splits the shape, the two pieces are shaded (the larger yellow, the smaller purple) and each piece's own sides are
// labelled in place of the whole shape's. A third tap starts a new cut.
// o: as for compSvg (give labs for the uncut shape), with unit: 'm'. Use cells: true to show the grid.
// For the surrounding rectangle and the piece missing from it, pass around: true (to makeCutShape or to compSvg).
// Returns { cut(): null until two points are chosen, then what cutParts gives, set(a, b): draw the cut from a to b,
//           lock(): no more taps, and the cut turns into a dashed line, update(more): redraw with changes }.
function makeCutShape(host, o, ctx, onchange) {
  o = Object.assign({}, o);
  const dots = outlineDots(o.pts), wrap = h('<div class="ac-walk"><div class="ac-pic" style="' + compWidth(o) + '"></div><p class="ac-tot" aria-live="polite"></p></div>');
  const box = $('.ac-pic', wrap), tot = $('.ac-tot', wrap);
  let sel = [], locked = false, extra = {};
  const cut = () => sel.length === 2 ? cutParts(o.pts, dots[sel[0]], dots[sel[1]], o.unit) : null;
  function draw(focus) {
    const c = cut(), split = c && c.kind === 'split';
    let v = split ? cutView(o, c, locked ? {} : { cuts: [[c.a, c.b, 'sel']] }) : Object.assign({}, o, sel.length === 2 ? { cuts: [[dots[sel[0]], dots[sel[1]], 'sel']] } : {});
    v = Object.assign(v, extra);
    if (!locked) v.dots = dots.map((p, i) => ({ p, on: sel.includes(i) }));
    box.innerHTML = compSvg(v, !locked);
    tot.textContent = locked ? '' : sel.length === 0 ? 'Tap a point on the outline to start a cut.' : sel.length === 1 ? 'Now tap a second point to finish the cut.'
      : split ? 'One cut, two pieces. Tap another point to start a new cut.' : 'This line does not cut the shape in two. Tap another point to start again.';
    tot.hidden = locked;
    if (focus != null) { const el = box.querySelector('.ac-dhit[data-i="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(i, byKey) {
    if (locked || isNaN(i)) return;
    sel = sel.includes(i) ? sel.filter(x => x !== i) : sel.length === 2 ? [i] : sel.concat([i]);
    draw(byKey ? i : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.ac-dhit'); if (el) tap(+el.dataset.i, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ac-dhit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(+el.dataset.i, true);
  });
  draw();
  host.append(wrap);
  return {
    cut,
    set(a, b) { sel = [a, b].map(p => dots.findIndex(d => same(d, p))); draw(); },
    lock() { locked = true; draw(); },
    update(more2) { Object.assign(extra, more2); draw(); }
  };
}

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
  const n1 = v => (+v).toFixed(1), P = p => [pad[3] + p[0] * k, pad[0] + (o.rows - p[1]) * k], id = 'ac-hatch' + (++AC_ID);
  let d = '';
  o.pts.forEach((_, i) => { const c = pondCtl(o.pts, i).map(P); d += (i ? '' : 'M' + n1(c[0][0]) + ' ' + n1(c[0][1])) + 'C' + c.slice(1).map(p => n1(p[0]) + ' ' + n1(p[1])).join(' '); });
  d += 'Z';
  let s = '<defs><pattern id="' + id + '" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="ac-hbg" width="7" height="7"/><line class="ac-hln" x1="0" y1="0" x2="0" y2="7"/></pattern></defs>';
  s += '<path class="ac-pond" d="' + d + '"/>';
  const cell = (c, r) => 'x="' + n1(pad[3] + c * size * k) + '" y="' + n1(pad[0] + (o.rows - (r + 1) * size) * k) + '" width="' + n1(size * k) + '" height="' + n1(size * k) + '"';
  Object.keys(st.marks || {}).forEach(key => {
    const cr = key.split(',');
    s += st.marks[key] === 1 ? '<rect class="ac-cw" ' + cell(+cr[0], +cr[1]) + '/>' : '<rect class="ac-cp" fill="url(#' + id + ')" ' + cell(+cr[0], +cr[1]) + '/>';
  });
  for (let x = 0; x <= o.cols / size; x++) s += '<line class="ac-cg" x1="' + n1(pad[3] + x * size * k) + '" y1="' + n1(pad[0]) + '" x2="' + n1(pad[3] + x * size * k) + '" y2="' + n1(pad[0] + o.rows * k) + '"/>';
  for (let y = 0; y <= o.rows / size; y++) s += '<line class="ac-cg" x1="' + n1(pad[3]) + '" y1="' + n1(pad[0] + y * size * k) + '" x2="' + n1(pad[3] + o.cols * k) + '" y2="' + n1(pad[0] + y * size * k) + '"/>';
  s += '<path class="ac-pondline" d="' + d + '"/>';
  if (!st.bare) {
    const y = pad[0] + o.rows * k + 6, x2 = pad[3] + size * k;
    s += '<path class="ac-scale" d="M' + n1(pad[3]) + ' ' + n1(y - 3) + 'v6M' + n1(pad[3]) + ' ' + n1(y) + 'H' + n1(x2) + 'M' + n1(x2) + ' ' + n1(y - 3) + 'v6"/>';
    s += '<text class="ac-l" x="' + n1(x2 + 7) + '" y="' + n1(y + 6) + '" text-anchor="start">' + (st.fine ? '0.5' : '1') + ' ' + o.unit + '</text>';
  }
  if (st.live) for (let c = 0; c < o.cols; c++) for (let r = 0; r < o.rows; r++) {
    const m = (st.marks || {})[c + ',' + r];
    s += '<rect class="ac-chit" ' + cell(c, r) + ' data-k="' + c + ',' + r + '" tabindex="0" role="button" aria-label="Square in column ' + (c + 1) + ', row ' + (o.rows - r) + ': ' + (m === 1 ? 'marked whole' : m === 2 ? 'marked part' : 'not marked') + '"/>';
  }
  return '<svg class="ac-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (st.live ? 'group' : 'img') + '" aria-label="' + (o.say || 'An irregular shape on a square grid') + '">' + s + '</svg>';
}
// makeCover(host, o, ctx, onchange): an irregular outline (a pond) over a square grid.
// o: { pts: the points the smooth outline passes through, in grid units (y upwards), cols, rows: the size of the grid,
//      k: pixels to a unit, unit: 'm', given: true shows every square already marked (nothing to tap),
//      toggle: true shows the buttons that switch between the 1-unit grid and the half-unit grid, say }
// The student taps a square to mark it: once for a whole square (solid blue), twice for a part square (striped), a
// third time to clear it. The counts show under the picture. On the half-unit grid the squares are too small to tap
// on a phone, so they are always shown marked.
// Returns { counts(): { whole, part } as shown, truth(fine): the right counts, setFine(yes), fine(), showAll(): mark
//           every square and stop taps, toggle(show), lock() }.
function makeCover(host, o, ctx, onchange) {
  o = Object.assign({}, o);
  const truth = { coarse: coverCells(o, false), fine: coverCells(o, true) };
  const asMarks = cells => { const m = {}; cells.forEach(x => { if (x.v) m[x.c + ',' + x.r] = x.v; }); return m; };
  const wrap = h('<div class="ac-cover"><div class="ac-tog" role="group" aria-label="Size of the grid squares"><button type="button">1 ' + o.unit + ' squares</button><button type="button">0.5 ' + o.unit + ' squares</button></div>' +
    '<div class="ac-pic" style="width:min(100%,' + ((COVER_PAD[3] + o.cols * o.k + COVER_PAD[1]) / 16 * (o.s || 1)).toFixed(2) + 'rem)"></div><p class="ac-tot" aria-live="polite"></p></div>');
  const tog = $('.ac-tog', wrap), box = $('.ac-pic', wrap), tot = $('.ac-tot', wrap), tbs = tog.querySelectorAll('button');
  let fine = false, marks = {}, given = !!o.given, locked = !!o.given;
  tog.hidden = !o.toggle;
  const shown = () => fine ? asMarks(truth.fine) : given ? asMarks(truth.coarse) : marks;
  const counts = () => { const v = Object.values(shown()); return { whole: v.filter(x => x === 1).length, part: v.filter(x => x === 2).length }; };
  function draw(focus) {
    const live = !locked && !fine, n = counts();
    box.innerHTML = coverSvg(o, { fine, marks: shown(), live });
    tot.innerHTML = '<span class="ac-key w" aria-hidden="true"></span>Whole squares: ' + n.whole + ' <span class="ac-key p" aria-hidden="true"></span>Part squares: ' + n.part;
    tbs.forEach((b, i) => b.setAttribute('aria-pressed', (i === 1) === fine));
    if (focus != null) { const el = box.querySelector('.ac-chit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(key, byKey) {
    if (locked || fine || !key) return;
    const v = ((marks[key] || 0) + 1) % 3;
    if (v) marks[key] = v; else delete marks[key];
    draw(byKey ? key : null);
    if (onchange) onchange();
  }
  box.addEventListener('click', e => { const el = e.target.closest('.ac-chit'); if (el) tap(el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ac-chit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(el.dataset.k, true);
  });
  tbs.forEach((b, i) => { b.onclick = () => { fine = i === 1; draw(); }; });
  draw();
  host.append(wrap);
  return {
    counts, fine: () => fine,
    truth: f => coverCount(f ? truth.fine : truth.coarse),
    setFine(yes) { fine = !!yes; draw(); },
    showAll() { given = true; locked = true; draw(); },
    toggle(show) { tog.hidden = !show; },
    lock() { locked = true; draw(); }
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
// A single-choice card. q: { draw(stage): returns the picture, items, ans, fb, win, cols: 'ac-three', done(pic) }
const choice = q => (stage, ctl, ctx) => {
  const pic = q.draw(stage);
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.cols) ch.wrap.classList.add(q.cols);
  return {
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic); },
    solve() { ch.set([q.ans]); }
  };
};
const M2 = 'm²';
const fig = (pic, cap) => '<figure class="ac-fig">' + pic + '<figcaption>' + cap + '</figcaption></figure>';

/* ---------- the shapes (the numbers are in the brief's Numbers section) ---------- */
const RIGHT = 'Every corner is a right angle. ';
// 1: an L-shaped floor on a grid of 1 m squares
const S1 = { pts: [[0, 0], [7, 0], [7, 3], [4, 3], [4, 5], [0, 5]], k: 34, pad: [8, 10, 28, 10], cells: true, ra: false,
  segs: [{ a: [0, 0], b: [1, 0], lab: '1 m', out: [0, -1] }],
  say: 'An L-shaped floor on a grid of 1 metre squares. The bottom three rows are 7 squares long and the top two rows are 4 squares long.' };
// 2, 3 and 4: an L shape on a grid, to cut into two rectangles
const S2 = { pts: [[0, 0], [9, 0], [9, 3], [5, 3], [5, 7], [0, 7]], k: 30, pad: [26, 44, 28, 44], cells: true, ra: false, unit: 'm',
  labs: ['9 m', '3 m', '4 m', '4 m', '5 m', '7 m'],
  say: 'An L shape on a grid of 1 metre squares, with six sides. ' + RIGHT + 'Going round from the bottom: 9 metres, 3 metres, 4 metres, 4 metres, 5 metres and 7 metres. The inside corner is 5 metres across and 3 metres up.' };
const S2_DOWN = [[5, 0], [5, 3]], S2_ACROSS = [[0, 3], [5, 3]];
const S2_SMALL = more(S2, { k: 20, cells: false, ra: true });
// the student's own cut on card 2, kept for that card's Why? panels (a cut straight down until there is one)
let CUT2 = null;
const cut2 = () => CUT2 || cutParts(S2.pts, S2_DOWN[0], S2_DOWN[1], 'm');
const areaMid = pc => [pc.area + ' ' + M2, pc.cx, pc.cy];
const times = pc => pc.w + ' × ' + pc.ht + ' = ' + pc.area;
// 5: an L-shaped courtyard with no grid
const S5 = { pts: [[0, 0], [13, 0], [13, 4], [6, 4], [6, 9], [0, 9]], k: 20, s: 1.1, unit: 'm', labs: ['13 m', '4 m', '7 m', '5 m', '6 m', '9 m'], at: { 3: 0.6 },
  say: 'An L-shaped courtyard with six sides. ' + RIGHT + 'Going round from the bottom: 13 metres, 4 metres, 7 metres, 5 metres, 6 metres and 9 metres.' };
const S5_CUT = [[0, 4], [6, 4]];
// 6: a rectangle with a corner cut away (the corner is dashed and grey)
const S6 = { pts: [[0, 0], [15, 0], [15, 5], [9, 5], [9, 8], [0, 8]], k: 18, s: 1.1, around: true, labs: ['15 m', null, null, null, null, '8 m'],
  dash: [{ a: [9, 8], b: [15, 8], lab: '6 m', side: 1 }, { a: [15, 8], b: [15, 5], lab: '3 m', side: 1 }],
  say: 'A rectangle 15 metres long and 8 metres high, with a rectangle 6 metres long and 3 metres high cut from its top right corner. The corner that was cut away is drawn dashed.' };
// 7: a rectangle with a triangle on top
const S7 = { pts: [[0, 0], [8, 0], [8, 6], [4, 9], [0, 6]], k: 24, s: 1.1, labs: ['8 m', '6 m', '5 m', '5 m', '6 m'],
  dash: [{ a: [0, 6], b: [8, 6] }, { a: [4, 6], b: [4, 9], lab: '3 m', side: -1, t: 0.3 }], marks: [[4, 6, 1, 0, 0, 1]],
  say: 'The end wall of a shed: a rectangle 8 metres wide and 6 metres high with a triangle on top. A dashed line shows where they join. The two slanted sides of the triangle are 5 metres each, and a dashed line from the join straight up to the top point is 3 metres.' };
// 8: a trapezium with two right angles, cut into a rectangle and a triangle
const S8 = { pts: [[0, 0], [13, 0], [5, 6], [0, 6]], k: 22, s: 1.1, labs: ['13 m', '10 m', '5 m', '6 m'],
  dash: [{ a: [5, 0], b: [5, 6] }], marks: [[5, 0, 1, 0, 0, 1]],
  say: 'A trapezium with right angles at its two left corners. The bottom is 13 metres, the top 5 metres, the left side 6 metres and the slanted right side 10 metres. A dashed line straight down from the right end of the top cuts it into a rectangle and a right-angled triangle.' };
const S8_PARTS = { labs: [null, '10 m', '5 m', '6 m'], segs: [{ a: [0, 0], b: [5, 0], lab: '5 m', out: [0, -1] }, { a: [5, 0], b: [13, 0], lab: '8 m', out: [0, -1] }] };
// 12: a paddock: a rectangle with one corner cut off on a slant
const S12 = { pts: [[0, 0], [30, 0], [30, 12], [15, 20], [0, 20]], k: 9, s: 1.1, labs: ['30 m', '12 m', '17 m', '15 m', '20 m'],
  say: 'A paddock with five sides. The bottom is 30 metres, the right side 12 metres, a slanted side 17 metres, the top 15 metres and the left side 20 metres. The corners at the bottom and at the top left are right angles.' };
const S12_CORNER = { around: true, dash: [{ a: [15, 20], b: [30, 20], lab: '15 m', side: 1 }, { a: [30, 20], b: [30, 12], lab: '8 m', side: 1 }], marks: [[30, 20, -1, 0, 0, -1]] };
// 13: an L shape with its area given and one side to find
const S13 = { pts: [[0, 0], [13, 0], [13, 3], [6, 3], [6, 8], [0, 8]], k: 20, s: 1.1, labs: [null, '3 m', '?', '5 m', '6 m', '8 m'], at: { 3: 0.6 }, mid: ['Area 69 ' + M2, 3, 5],
  say: 'An L shape with an area of 69 square metres. ' + RIGHT + 'The left side is 8 metres, the top 6 metres, the side going down from the top 5 metres, and the right side 3 metres. The side that runs across to the right side is marked with a question mark. The bottom has no number.' };
// 14: one shape, three students' workings
const S14 = { pts: [[0, 0], [10, 0], [10, 3], [4, 3], [4, 8], [0, 8]], k: 12, pad: [22, 46, 24, 46], unit: 'cm', labs: ['10 cm', '3 cm', '6 cm', '5 cm', '4 cm', '8 cm'], at: { 2: 0.4, 3: 0.72 } };
const KEEP = { labs: S14.labs, segs: [] };
const S14_SAY = 'An L shape. ' + RIGHT + 'Going round from the bottom: 10, 3, 6, 5, 4 and 8 centimetres. ';
const three14 = () => [
  fig(cutPic(more(S14, { say: S14_SAY + 'Dee cuts straight down from the inside corner.' }), [4, 0], [4, 3], KEEP), 'Dee: ' + mx('4 × 8 + 6 × 3')),
  fig(compPic(more(S14, { around: true, say: S14_SAY + 'Leo draws the rectangle around it.' })), 'Leo: ' + mx('10 × 8 − 6 × 5')),
  fig(cutPic(more(S14, { say: S14_SAY + 'Mia cuts straight across from the inside corner.' }), [0, 3], [4, 3], KEEP), 'Mia: ' + mx('10 × 3 + 4 × 8'))];

// 10 and 11: a made-up pond on a 7 m by 5 m grid. The counts come from the outline itself (coverCells).
const POND = { pts: [[0.4, 2.5], [0.7, 0.9], [2.5, 0.5], [3.7, 0.7], [4.5, 0.2], [5.8, 0.8], [6.6, 2.2], [5.3, 3.5], [4.3, 3.2], [3.2, 4.7], [1.8, 4.3], [0.9, 3.5]], cols: 7, rows: 5, k: 36, unit: 'm',
  say: 'A pond with a curved, irregular outline, drawn over a grid 7 squares wide and 5 squares high.' };
const G1 = coverCount(coverCells(POND, false)), G2 = coverCount(coverCells(POND, true));
const E1 = G1.whole + G1.part / 2, N2 = G2.whole + G2.part / 2, E2 = N2 / 4;
const POND_AREA = Math.abs(polyArea(pondPoly(POND.pts, 24)));
const coverPic = (st, w) => '<div class="ac-pic" style="width:min(100%,' + w + 'rem)">' + coverSvg(POND, st) + '</div>';
const allMarks = fine => { const m = {}; coverCells(POND, fine).forEach(x => { if (x.v) m[x.c + ',' + x.r] = x.v; }); return m; };

const cards = [

/* 1: the hook (plan for the surrounding rectangle) */ {
  prompt: 'This L-shaped floor is drawn on a grid of 1 m squares. One tile covers one square. How many tiles are needed to cover the floor?',
  sub: 'Tiles, turf, paint and seed are all bought by area, and floors and yards are often not plain rectangles.',
  why: () => whyBox(compPic(more(S1, { cuts: [[[0, 3], [4, 3]]], mids: [['21', 3.5, 1.5], ['8', 2, 4]] })), 15, [
    'Split the floor into two rectangles. The bottom one is 7 squares by 3 squares: ' + mx('7 × 3 = 21') + '. The top one is 4 squares by 2 squares: ' + mx('4 × 2 = 8') + '.',
    mx('21 + 8 = 29') + ' squares, so 29 tiles. ' + mx('7 × 5 = 35') + ' would cover the whole rectangle around the floor, and 6 of those squares are not floor.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S1),
    label: 'Tiles needed =', ans: 29,
    fb: v => v === 35 ? 'That is ' + mx('7 × 5') + ', the longest side times the widest side. It gives the rectangle around the floor, and one corner of that rectangle is not floor. Count only the squares inside the yellow shape.'
      : v === 24 ? 'That is the distance around the floor. Tiles cover the inside: count the squares.'
      : v === 21 || v === 20 || v === 8 || v === 9 ? 'That is one part of the floor. Count the squares in the rest of it as well.'
      : v === 6 ? 'That is the corner that is missing from the rectangle around the floor. Count the squares that are floor.'
      : v > 29 && v < 35 ? 'Too many. Count only the squares inside the yellow shape: the top two rows are shorter than the bottom three.' : '',
    hint: 'Count the squares row by row. The bottom three rows are the same length, and the top two rows are shorter.',
    win: '29 tiles. Three rows of 7 and two rows of 4: ' + mx('21 + 8 = 29') + '.'
  })
},

/* 2: cut into two rectangles (makeCutShape); part 2: the total */ {
  prompt: 'Cut this L shape into two rectangles: tap two points on its outline. Then find the area of the smaller rectangle, shown in purple.',
  why: () => { const c = cut2(); return whyBox(compPic(cutView(more(S2, { k: 24 }), c, { mids: [areaMid(c.small)] })), 16, [
    'After the cut, the purple rectangle is ' + c.small.w + ' m by ' + c.small.ht + ' m. Those are its own lengths, read from its own sides.',
    mx(times(c.small) + ' ' + M2) + '.'
  ]); },
  build(stage, ctl, ctx) {
    const ans = makeAnswer(ctl, 'Area of the purple rectangle =', ctx, M2);
    const cs = makeCutShape(stage, S2, ctx);
    const good = () => { const c = cs.cut(); return c && c.kind === 'split' && c.big.rect && c.small.rect ? c : null; };
    return {
      cs, good,
      check() {
        const c = cs.cut(), v = ans.value();
        if (!c) return 'Make the cut first. Tap one point on the outline, then a second point: a straight line joins them.';
        if (c.kind === 'edge') return 'Your line runs along the outline, so it does not cut the shape. A cut goes across the inside of the shape, from one side to another.';
        if (c.kind === 'outside') return 'Part of your line is outside the shape. A cut stays inside the shape all the way.';
        if (c.kind !== 'split' || !c.big.rect || !c.small.rect) return 'Your cut makes two pieces, but they are not both rectangles. Start at the inside corner of the L and cut straight across or straight down, along a grid line.';
        if (v === c.small.area) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        const down = c.small.area === 12;
        return v === c.big.area ? 'That is the larger rectangle, the yellow one. The question asks for the purple one.'
          : v === (down ? 27 : 35) ? 'You used the whole ' + (down ? '9 m' : '7 m') + ' side. The purple rectangle has only part of that side. Read its own lengths from the picture.'
          : v === 47 ? 'That is the whole L shape. This part asks for the purple rectangle only.'
          : v === c.small.w + c.small.ht || v === 2 * (c.small.w + c.small.ht) ? 'You added side lengths. The area of a rectangle is its length times its width.'
          : 'The cut gives the purple rectangle its own sides, and each one is labelled. Multiply its length by its width.';
      },
      win: () => { const c = good(); return c.small.area + ' ' + M2 + '. The purple rectangle is ' + c.small.w + ' m by ' + c.small.ht + ' m: ' + mx(times(c.small)) + '.'; },
      won() { CUT2 = good(); ans.mark('good'); ans.lock(); cs.lock(); cs.update({ mids: [areaMid(CUT2.small)] }); },
      solve() { cs.set(S2_DOWN[0], S2_DOWN[1]); ans.set('12'); },
      recap: () => { const c = good() || cut2(); return 'The purple rectangle has an area of ' + mx(times(c.small) + ' ' + M2) + '.'; }
    };
  },
  then: {
    prompt: 'Now find the area of the whole L shape.',
    why: () => { const c = cut2(); return whyBox(compPic(cutView(more(S2, { k: 24 }), c, { mids: [areaMid(c.big), areaMid(c.small)] })), 16, [
      'Yellow rectangle: ' + mx(times(c.big) + ' ' + M2) + '. Purple rectangle: ' + mx(times(c.small) + ' ' + M2) + '.',
      'The L shape is the two rectangles together: ' + mx(c.big.area + ' + ' + c.small.area + ' = 47 ' + M2) + '. ' + mx('9 × 7 = 63') + ' would be the rectangle around the L shape, which has a corner the L shape does not have.'
    ]); },
    build: typed({
      draw: (stage, p1) => p1.cs,
      label: 'Area of the L shape =', post: M2, ans: 47,
      fb: v => { const c = cut2();
        return v === 63 ? 'That is ' + mx('9 × 7') + ', the longest side times the widest side. It gives the rectangle around the L shape, and one corner of that rectangle is not part of the shape.'
          : v === c.big.area ? 'That is the yellow rectangle alone. The L shape is the yellow rectangle and the purple rectangle together.'
          : v === c.small.area ? 'That is the purple rectangle alone. The L shape is the yellow rectangle and the purple rectangle together.'
          : v === 62 ? 'You have used a whole side of the L shape for one of the rectangles, so your two rectangles overlap and a corner is counted twice. Use the lengths written on each piece.'
          : v === 32 ? 'That is the distance around the L shape. The area is the space inside: find the area of each rectangle, then add.' : ''; },
      hint: 'Find the area of the yellow rectangle from its own sides. Then add the area of the purple rectangle.',
      win: '47 ' + M2 + '. The two rectangles together make the L shape, so their areas add.',
      done: pic => { const c = cut2(); pic.update({ mids: [areaMid(c.big), areaMid(c.small)] }); }
    })
  }
},

/* 3: the other cut gives the same total */ {
  prompt: 'Ava and Ben cut the same L shape in different ways. Do they get the same total area?',
  why: () => whyBox('<div class="ac-row">' + fig(cutPic(more(S2_SMALL, { k: 13 }), S2_DOWN[0], S2_DOWN[1], { mids: [['35', 2.5, 3.5], ['12', 7, 1.5]] }), 'Ava') + fig(cutPic(more(S2_SMALL, { k: 13 }), S2_ACROSS[0], S2_ACROSS[1], { mids: [['27', 4.5, 1.5], ['20', 2.5, 5]] }), 'Ben') + '</div>', 26, [
    'Ava: ' + mx('5 × 7 = 35') + ' and ' + mx('4 × 3 = 12') + ', and ' + mx('35 + 12 = 47 ' + M2) + '. Ben: ' + mx('9 × 3 = 27') + ' and ' + mx('5 × 4 = 20') + ', and ' + mx('27 + 20 = 47 ' + M2) + '.',
    'A cut changes how the shape is split up. It does not change how much space the shape covers.'
  ]),
  build: choice({
    draw: stage => { stage.append(h('<div class="ac-row">' + fig(cutPic(more(S2_SMALL, { say: S2.say + ' Ava cuts it straight down from the inside corner.' }), S2_DOWN[0], S2_DOWN[1]), 'Ava’s cut') + fig(cutPic(more(S2_SMALL, { say: S2.say + ' Ben cuts it straight across from the inside corner.' }), S2_ACROSS[0], S2_ACROSS[1]), 'Ben’s cut') + '</div>')); },
    items: ['Yes: both cuts give the same total', 'No: the total depends on the cut'], ans: 0,
    fb: [, 'Work out both totals. Ava has a 5 m by 7 m rectangle and a 4 m by 3 m rectangle. Ben has a 9 m by 3 m rectangle and a 5 m by 4 m rectangle. Compare the two sums.'],
    win: 'Yes. Ava: ' + mx('35 + 12 = 47 ' + M2) + '. Ben: ' + mx('27 + 20 = 47 ' + M2) + '. The shape covers the same space however it is cut.'
  })
},

/* 4 (bridge) */ {
  bridge: true,
  prompt: 'A <b>composite shape</b> is made of simpler shapes. Split it into shapes you know, find each area, then add.',
  show(stage) { stage.append(h(fig(cutPic(more(S2_SMALL, { k: 22 }), S2_DOWN[0], S2_DOWN[1], { mids: [['35 ' + M2, 2.5, 3.5], ['12 ' + M2, 7, 1.5]] }), mx('35 + 12 = 47 ' + M2)))); }
},

/* 5: no grid (the target misconception: the two longest sides, or a whole side for a piece) */ {
  prompt: 'This courtyard is a composite shape, and every corner is a right angle. What is its area?',
  why: () => whyBox(cutPic(more(S5, { k: 17 }), S5_CUT[0], S5_CUT[1], { mids: [['52 ' + M2, 6.5, 2], ['30 ' + M2, 3, 6.5]] }), 17, [
    'Cut straight across from the inside corner. The bottom rectangle is 13 m by 4 m: ' + mx('13 × 4 = 52 ' + M2) + '. The top rectangle is 6 m wide and only ' + mx('9 − 4 = 5 m') + ' high: ' + mx('6 × 5 = 30 ' + M2) + '.',
    mx('52 + 30 = 82 ' + M2) + '. ' + mx('13 × 9 = 117') + ' is the rectangle around the courtyard, and ' + mx('13 × 4 + 6 × 9 = 106') + ' gives the top piece the whole 9 m.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S5),
    label: 'Area =', post: M2, ans: 82,
    fb: v => v === 117 ? 'That is ' + mx('13 × 9') + ', the two longest sides multiplied. It gives the rectangle around the courtyard, and one corner of that rectangle is not courtyard. Split the courtyard into two rectangles instead.'
      : v === 106 ? 'You multiplied ' + mx('13 × 4') + ' and ' + mx('6 × 9') + '. Those two rectangles overlap, so one corner is counted twice. After a cut, one piece has only part of the 13 m side or part of the 9 m side.'
      : v === 87 ? 'One piece has a wrong length. The piece above the 13 m by 4 m rectangle is as wide as the top of the courtyard. Which label is that?'
      : v === 89 ? 'One piece has a wrong length. The piece to the right of the 6 m by 9 m rectangle is as high as the right side of the courtyard. Which label is that?'
      : v === 44 ? 'That is the sum of the six sides, the distance around the courtyard. Area is the space inside: split the shape into two rectangles.'
      : v === 52 || v === 54 || v === 30 || v === 28 ? 'That is one rectangle. The courtyard is made of two: add the other one.' : '',
    hint: 'Split the courtyard into two rectangles with one straight cut. Before you multiply, write down the length and width of each piece: one piece has only part of a long side.',
    win: '82 ' + M2 + '. One way: ' + mx('13 × 4 = 52') + ' and ' + mx('6 × 5 = 30') + ', and ' + mx('52 + 30 = 82') + '.',
    done: pic => pic.update(cutView(S5, cutParts(S5.pts, S5_CUT[0], S5_CUT[1], 'm'), { labs: S5.labs, segs: [], mids: [['52 ' + M2, 6.5, 2], ['30 ' + M2, 3, 6.5]] }))
  })
},

/* 6: the surrounding rectangle minus the missing piece */ {
  prompt: 'A rectangle has been cut from one corner of a rectangular sheet of turf. What is the area of the yellow piece that is left?',
  sub: 'The dashed lines show the corner that was cut away.',
  why: () => whyBox(compPic(more(S6, { mids: [['18 ' + M2, 12, 6.5]] })), 17, [
    'The whole sheet was ' + mx('15 × 8 = 120 ' + M2) + '. The corner that was cut away is ' + mx('6 × 3 = 18 ' + M2) + '.',
    'What is left: ' + mx('120 − 18 = 102 ' + M2) + '. Adding the parts agrees: ' + mx('15 × 5 = 75') + ' and ' + mx('9 × 3 = 27') + ', and ' + mx('75 + 27 = 102') + '.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S6),
    label: 'Area left =', post: M2, ans: 102,
    fb: v => v === 120 ? 'That is the whole sheet, ' + mx('15 × 8') + '. The dashed corner has been cut away, so the yellow piece is smaller.'
      : v === 138 ? 'You added the corner. It was cut away from the sheet, so its area comes off.'
      : v === 18 ? 'That is the corner that was cut away. Take it from the area of the whole sheet.'
      : v === 111 ? 'You took away ' + mx('6 + 3') + '. The corner that was cut away is a rectangle, so its area is its length times its width.'
      : v === 46 ? 'That is the distance around the sheet. Find the area of the whole sheet, then take away the area of the corner.' : '',
    hint: 'Find the area of the whole 15 m by 8 m sheet. Then take away the area of the dashed corner.',
    win: '102 ' + M2 + '. ' + mx('15 × 8 = 120') + ', ' + mx('6 × 3 = 18') + ' and ' + mx('120 − 18 = 102') + '.',
    done: pic => pic.update({ mids: [['18 ' + M2, 12, 6.5]] })
  })
},

/* 7: a rectangle and a triangle; part 2: the total */ {
  prompt: 'The end wall of this shed is a rectangle with a triangle on top. What is the area of the triangle?',
  why: () => whyBox(compPic(more(S7, { mids: [['12 ' + M2, 2.55, 6.5]] })), 14, [
    'A triangle is half of the rectangle with the same base and the same perpendicular height. The base is the dashed join, 8 m long. The height is the dashed 3 m.',
    mx('½ × 8 × 3 = 12 ' + M2) + '. The 5 m sides are slanted, so neither of them is the height.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S7),
    label: 'Area of the triangle =', post: M2, ans: 12,
    fb: v => v === 24 ? 'That is ' + mx('8 × 3') + ', a rectangle as wide and as high as the triangle. The triangle fills half of it.'
      : v === 20 || v === 40 ? 'The 5 m is a slanted side. The height of a triangle is measured straight up from its base, at a right angle.'
      : v === 7.5 || v === 15 ? 'The 5 m is a slanted side. Use the base, which is as long as the join, and the height that meets it at a right angle.'
      : v === 6 ? 'That uses half of the base. The base of the triangle is the whole dashed join, which is as long as the 8 m side below it.'
      : v === 48 ? 'That is the rectangle. This part asks for the triangle on top.' : '',
    hint: 'Area of a triangle = ½ × base × perpendicular height. The base is the dashed join, as long as the 8 m side below it.',
    win: '12 ' + M2 + '. ' + mx('½ × 8 × 3 = 12') + '.',
    recap: 'The triangle has an area of ' + mx('½ × 8 × 3 = 12 ' + M2) + '.',
    done: pic => pic.update({ mids: [['12 ' + M2, 2.55, 6.5]] })
  }),
  then: {
    prompt: 'Now find the area of the whole wall.',
    why: () => whyBox(compPic(more(S7, { mids: [['12 ' + M2, 2.55, 6.5], ['48 ' + M2, 4, 3]] })), 14, [
      'The rectangle is ' + mx('8 × 6 = 48 ' + M2) + ', and the triangle is 12 ' + M2 + '.',
      mx('48 + 12 = 60 ' + M2) + '. ' + mx('8 × 9 = 72') + ' would be the rectangle around the whole wall. The triangle fills only half of its top part.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Area of the wall =', post: M2, ans: 60,
      fb: v => v === 72 ? 'That is the rectangle around the whole wall, 8 m wide and 9 m high. The triangle fills only half of the top part of that rectangle.'
        : v === 48 ? 'That is the rectangle alone. Add the triangle.'
        : v === 12 ? 'That is the triangle alone. Add the rectangle under it.'
        : v === 68 || v === 88 ? 'Check the triangle: its area was 12 ' + M2 + '. Add that to the rectangle.'
        : v === 30 ? 'That is the distance around the wall. Find the area of the rectangle, then add the triangle.' : '',
      hint: 'Find the area of the 8 m by 6 m rectangle. Then add the area of the triangle.',
      win: '60 ' + M2 + '. ' + mx('8 × 6 = 48') + ' and ' + mx('48 + 12 = 60') + '.',
      done: pic => pic.update({ mids: [['12 ' + M2, 2.55, 6.5], ['48 ' + M2, 4, 3]] })
    })
  }
},

/* 8: a trapezium as a rectangle and a triangle (the triangle has only part of the long side) */ {
  prompt: 'The dashed line cuts this trapezium into a rectangle and a right-angled triangle. What is the area of the trapezium?',
  why: () => whyBox(compPic(more(S8, S8_PARTS, { mids: [['30 ' + M2, 2.5, 3], ['24 ' + M2, 7.4, 1.9]] })), 17, [
    'The rectangle is ' + mx('5 × 6 = 30 ' + M2) + '. The triangle has what is left of the 13 m side as its base, ' + mx('13 − 5 = 8 m') + ', and its height is 6 m: ' + mx('½ × 8 × 6 = 24 ' + M2) + '.',
    mx('30 + 24 = 54 ' + M2) + '. The 10 m side is slanted, so it is not used.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S8),
    label: 'Area =', post: M2, ans: 54,
    fb: v => v === 78 ? 'That is ' + mx('13 × 6') + ', the rectangle around the trapezium. To the right of the dashed line the shape is a triangle, which fills only half of that part.'
      : v === 69 ? 'You gave the triangle the whole 13 m as its base. The triangle starts at the dashed line. How much of the 13 m is left for it?'
      : v === 70 || v === 60 || v === 55 ? 'The 10 m is the slanted side of the triangle. Its base and its height are the two sides that meet at the right angle.'
      : v === 30 ? 'That is the rectangle alone. Add the triangle.'
      : v === 24 ? 'That is the triangle alone. Add the rectangle.'
      : v === 108 ? 'That adds the top and the bottom and multiplies by the height, which counts the shape twice. Find the rectangle and the triangle one at a time.'
      : v === 34 ? 'That is the distance around the trapezium. Find the area of the rectangle and of the triangle, then add.' : '',
    hint: 'The rectangle is 5 m by 6 m. The base of the triangle is the part of the 13 m side to the right of the dashed line, and its height is 6 m.',
    win: '54 ' + M2 + '. Rectangle ' + mx('5 × 6 = 30') + ', triangle ' + mx('½ × 8 × 6 = 24') + ', and ' + mx('30 + 24 = 54') + '.',
    done: pic => pic.update(more(S8_PARTS, { mids: [['30 ' + M2, 2.5, 3], ['24 ' + M2, 7.4, 1.9]] }))
  })
},

/* 9 (bridge) */ {
  bridge: true,
  prompt: 'Two ways to find the area of a composite shape: <b>add the parts</b>, or take the rectangle around it and <b>subtract what is missing</b>.',
  show(stage) {
    const o = more(S5, { k: 13, s: 1, pad: [24, 46, 26, 46] });
    stage.append(h('<div class="ac-row">' + fig(cutPic(o, S5_CUT[0], S5_CUT[1], { labs: o.labs, segs: [], mids: [['52', 6.5, 2], ['30', 3, 6.5]] }), 'Add: ' + mx('52 + 30 = 82 ' + M2)) +
      fig(compPic(more(o, { around: true, labs: ['13 m', '4 m', null, null, '6 m', '9 m'], segs: [{ a: [6, 9], b: [13, 9], lab: '7 m', out: [0, 1] }, { a: [13, 9], b: [13, 4], lab: '5 m', out: [1, 0] }], mids: [['35', 9.5, 6.5]] })), 'Subtract: ' + mx('13 × 9 − 35 = 82 ' + M2)) + '</div>'));
  }
},

/* 10: an irregular shape on a grid (makeCover) */ {
  prompt: 'This pond is drawn on a grid of 1 m squares. Count the whole squares and the part squares. Which is the best estimate of the area of the pond?',
  sub: 'Tap a square once for a whole square and twice for a part square. (A made-up pond.)',
  why: () => whyBox(coverPic({ marks: allMarks(false) }, 17), 17, [
    'There are ' + G1.whole + ' whole squares and ' + G1.part + ' part squares. Some part squares are nearly full and some are nearly empty, so on average a part square is about half a square.',
    mx(G1.whole + ' + ' + G1.part + ' ÷ 2 = ' + E1 + ' ' + M2) + '. ' + G1.whole + ' ' + M2 + ' leaves out all the water in the part squares, and ' + (G1.whole + G1.part) + ' ' + M2 + ' counts each of them as full.'
  ]),
  build(stage, ctl, ctx) {
    const cv = makeCover(stage, POND, ctx);
    const ch = makeChoices(ctl, [G1.whole, E1, G1.whole + G1.part].map(v => mx(v + ' ' + M2)), ctx);
    ch.wrap.classList.add('ac-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        return s === 0 ? 'That counts only the squares that are all water. The part squares hold water too, so this estimate is too small.'
          : 'That counts every part square as a whole square. Some of them are nearly empty, so this estimate is too large. What is a fair amount to count for a part square?';
      },
      win: () => E1 + ' ' + M2 + '. ' + G1.whole + ' whole squares, and ' + G1.part + ' part squares counted as half a square each: ' + mx(G1.whole + ' + ' + G1.part / 2 + ' = ' + E1) + '.',
      won() { ch.mark(1, 'good'); ch.lock(); cv.showAll(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 11: the same pond; part 2: a finer grid */ {
  prompt: 'The same pond, with every square marked: ' + G1.whole + ' whole squares and ' + G1.part + ' part squares. What is the estimate of its area from this 1 m grid?',
  why: () => whyBox(coverPic({ marks: allMarks(false) }, 17), 17, [
    'Each whole square is 1 ' + M2 + '. Each part square is counted as half a square.',
    mx(G1.whole + ' + ' + G1.part + ' ÷ 2 = ' + G1.whole + ' + ' + G1.part / 2 + ' = ' + E1 + ' ' + M2) + '.'
  ]),
  build(stage, ctl, ctx) {
    const cv = makeCover(stage, more(POND, { given: true, k: 30 }), ctx);
    const t = typed({
      label: 'Estimate =', post: M2, ans: E1,
      fb: v => v === G1.whole ? 'That counts only the whole squares. The part squares hold water too.'
        : v === G1.whole + G1.part ? 'That counts every part square as a whole square. Count each part square as half a square.'
        : v === G1.part / 2 ? 'That is the part squares, counted as halves. Add the whole squares.'
        : v === (G1.whole + G1.part) / 2 ? 'Only the part squares are halved. A whole square counts as a whole square.' : '',
      hint: 'Count each whole square as 1 ' + M2 + ' and each part square as half of 1 ' + M2 + '.',
      win: E1 + ' ' + M2 + '. ' + mx(G1.whole + ' + ' + G1.part / 2 + ' = ' + E1) + '.',
      recap: 'On the 1 m grid the estimate is ' + mx(G1.whole + ' + ' + G1.part / 2 + ' = ' + E1 + ' ' + M2) + '.'
    })(stage, ctl, ctx);
    t.cv = cv;
    return t;
  },
  then: {
    prompt: 'Now the squares are half as wide: 0.5 m. There are ' + G2.whole + ' whole squares and ' + G2.part + ' part squares. What is the estimate of the area now, in square metres?',
    why: () => whyBox(coverPic({ fine: true, marks: allMarks(true) }, 17), 17, [
      'Count as before: ' + mx(G2.whole + ' + ' + G2.part + ' ÷ 2 = ' + N2) + ' small squares. A small square is 0.5 m by 0.5 m, so four of them cover 1 ' + M2 + ': ' + mx(N2 + ' ÷ 4 = ' + E2 + ' ' + M2) + '.',
      'The small squares follow the edge more closely, so less of the estimate is guessed. This pond was drawn with an area of about ' + POND_AREA.toFixed(1) + ' ' + M2 + ': the 1 m grid gave ' + E1 + ' ' + M2 + ' and the finer grid gives ' + E2 + ' ' + M2 + '.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.cv.toggle(true); p1.cv.setFine(true); return p1.cv; },
      label: 'Estimate =', post: M2, ans: E2,
      fb: v => v === N2 ? 'That is the number of small squares. A small square is 0.5 m by 0.5 m, so it covers less than 1 ' + M2 + '. How many small squares fit in one 1 m square?'
        : v === N2 / 2 ? 'A small square is half as wide and half as high as a 1 m square, so it is not half of its area. How many small squares fit in one 1 m square?'
        : v === G2.whole / 4 ? 'That uses only the whole squares. The part squares hold water too: count each one as half a square.'
        : v === (G2.whole + G2.part) / 4 ? 'That counts every part square as a whole square. Count each part square as half a square.'
        : v === G2.whole + G2.part ? 'That is the number of marked squares. Count each part square as half a square, then change small squares to square metres.' : '',
      hint: 'Count each part square as half a square, as before. Then change small squares to square metres: tap “1 m squares” and “0.5 m squares” to see how many small squares fit in one large one.',
      win: E2 + ' ' + M2 + '. ' + mx(G2.whole + ' + ' + G2.part / 2 + ' = ' + N2) + ' small squares, and four of them cover 1 ' + M2 + ': ' + mx(N2 + ' ÷ 4 = ' + E2) + '. A finer grid follows the edge more closely, so it gives a closer estimate.'
    })
  }
},

/* 12: a paddock and seed */ {
  prompt: 'This paddock is to be sown with grass seed. Every 100 m² needs 5 kg of seed. How many kilograms of seed are needed?',
  why: () => whyBox(compPic(more(S12, S12_CORNER, { k: 8 })), 17, [
    'The paddock is a 30 m by 20 m rectangle with a triangle missing from one corner. The triangle’s two short sides are ' + mx('30 − 15 = 15 m') + ' and ' + mx('20 − 12 = 8 m') + ', so the area is ' + mx('30 × 20 − ½ × 15 × 8 = 600 − 60 = 540 ' + M2) + '.',
    '540 ' + M2 + ' is ' + mx('540 ÷ 100 = 5.4') + ' lots of 100 ' + M2 + ', and each lot needs 5 kg: ' + mx('5.4 × 5 = 27 kg') + '. The 17 m side is slanted, so it is not used.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S12),
    label: 'Seed needed =', post: 'kg', ans: 27,
    fb: v => v === 30 ? 'That is the seed for a whole 30 m by 20 m rectangle. One corner of that rectangle is not paddock. Take its area away first.'
      : v === 540 ? 'That is the area in square metres. Every 100 ' + M2 + ' needs 5 kg of seed.'
      : v === 5.4 ? 'That is the number of lots of 100 ' + M2 + '. Each lot needs 5 kg.'
      : v === 2700 ? 'You multiplied the area by 5. The 5 kg is for 100 ' + M2 + ', not for 1 ' + M2 + '.'
      : v === 108 ? 'You divided the area by 5. Find how many lots of 100 ' + M2 + ' there are, then allow 5 kg for each.'
      : v === 33 ? 'You added the corner triangle. It is missing from the rectangle, so its area is taken away.'
      : v === 24 ? 'The missing corner is a triangle. It is half of a 15 m by 8 m rectangle.'
      : v === 600 || v === 660 || v === 480 ? 'That is an area. Check it, then work out the seed: every 100 ' + M2 + ' needs 5 kg.' : '',
    hint: 'Find the area first. The paddock is a 30 m by 20 m rectangle with a right-angled triangle missing from one corner: work out the triangle’s two short sides from the labels. Then count the lots of 100 ' + M2 + '.',
    win: '27 kg. The area is ' + mx('600 − 60 = 540 ' + M2) + ', which is 5.4 lots of 100 ' + M2 + ', and ' + mx('5.4 × 5 = 27') + '.',
    done: pic => pic.update(S12_CORNER)
  })
},

/* 13: working backwards from the area */ {
  prompt: 'The area of this L shape is 69 m². How long is the side marked with a blue question mark?',
  why: () => whyBox(compPic(more(S13, { k: 17, labs: ['13 m', '3 m', '7 m', '5 m', '6 m', '8 m'], mid: null, cuts: [[[6, 0], [6, 3]]], mids: [['48 ' + M2, 3, 4], ['21 ' + M2, 9.5, 1.5]] })), 17, [
    'Cut straight down from the inside corner. The left rectangle is ' + mx('6 × 8 = 48 ' + M2) + ', so the right rectangle has what is left: ' + mx('69 − 48 = 21 ' + M2) + '.',
    'The right rectangle is 3 m high, so its length is ' + mx('21 ÷ 3 = 7 m') + '.'
  ]),
  build: typed({
    draw: stage => makeComp(stage, S13),
    label: 'Missing side =', post: 'm', ans: 7,
    fb: v => v === 21 ? 'That is the area left for the right-hand rectangle, in square metres. That rectangle is 3 m high. How long must it be?'
      : v === 48 ? 'That is the area of the 6 m by 8 m rectangle on the left. Take it from 69 ' + M2 + ' to find the area of the other rectangle.'
      : v === 47 ? 'You took the side lengths away from the area. An area is not a sum of lengths. Take away the area of the 6 m by 8 m rectangle instead.'
      : v === 23 ? mx('69 ÷ 3') + ' would be right if the whole shape were 3 m high. Only the right-hand rectangle is. Take away the 6 m by 8 m rectangle first.'
      : v === 13 ? 'That is the whole bottom side. The question mark is on the shorter side above it, to the right of the inside corner.' : '',
    hint: 'Cut straight down from the inside corner. The left rectangle is 6 m by 8 m. What area is left for the right rectangle, which is 3 m high?',
    win: '7 m. ' + mx('6 × 8 = 48') + ', ' + mx('69 − 48 = 21') + ' and ' + mx('21 ÷ 3 = 7') + '.',
    done: pic => pic.update({ labs: ['13 m', '3 m', '7 m', '5 m', '6 m', '8 m'] })
  })
},

/* 14: find the working that gives a piece the wrong length */ {
  prompt: 'Three students find the area of the same shape. One of them gives a piece a length that belongs to the whole shape. Tap the working that is wrong.',
  why: () => whyBox(cutPic(more(S14, { k: 16 }), [0, 3], [4, 3], { mids: [['30', 5, 1.5], ['20', 2, 5.5]] }), 15, [
    'Mia cut straight across, so her top piece is 4 cm wide and only ' + mx('8 − 3 = 5 cm') + ' high. The 8 cm is the height of the whole shape. Her working should be ' + mx('10 × 3 + 4 × 5 = 50 cm²') + '.',
    'Dee: ' + mx('4 × 8 + 6 × 3 = 32 + 18 = 50 cm²') + '. Leo: ' + mx('10 × 8 − 6 × 5 = 80 − 30 = 50 cm²') + '. Mia’s own working gives 62 cm².'
  ]),
  build: choice({
    draw: stage => { stage.hidden = true; },
    items: three14(), ans: 2, cols: 'ac-pics',
    fb: ['Dee cut straight down. Her left piece is 4 cm wide and runs the full 8 cm from bottom to top, and her right piece is 6 cm by 3 cm. Each piece has its own lengths. Check the other two the same way.',
      'Leo took the 10 cm by 8 cm rectangle around the shape and subtracted the grey corner, which is 6 cm by 5 cm. Those lengths are right. Check the other two the same way.'],
    win: 'Mia. Her top piece is 4 cm wide but only 5 cm high: the 8 cm is the height of the whole shape. After a cut, each piece has its own lengths.'
  })
},

/* 15: claims */ {
  prompt: 'Three students talk about the area of shapes. Agree with the ones who are right.',
  why: () => whyBox(compPic(more(S5, { k: 15, around: true, mids: [['82 ' + M2, 3, 4.5]] })), 16, [
    'Ava’s rule gave ' + mx('13 × 9 = 117 ' + M2) + ' for the courtyard, the rectangle around it. The courtyard itself was 82 ' + M2 + '.',
    'Ben’s way works: ' + mx('117 − 7 × 5 = 82 ' + M2) + '. Cam is right as well: the pond’s estimate moved from ' + E1 + ' ' + M2 + ' to ' + E2 + ' ' + M2 + ' on the finer grid, closer to its area of about ' + POND_AREA.toFixed(1) + ' ' + M2 + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“The area of an L shape is its longest side times its widest side.”', agree: false,
        hint: 'Think of the courtyard. Its longest side times its widest side gave the rectangle around it. Did the courtyard fill that rectangle?', why: 'That gives the rectangle around the L shape, which includes a corner the L shape does not have.' },
      { who: who[1], say: '“You can find the area of a composite shape by subtracting from the rectangle around it.”', agree: true,
        hint: 'Think of the sheet of turf with one corner cut away.', why: 'The rectangle around the shape, minus the pieces that are missing, leaves the shape.' },
      { who: who[2], say: '“A finer grid gives a closer estimate of an irregular area.”', agree: true,
        hint: 'Think of the pond on the 1 m grid and on the 0.5 m grid.', why: 'Smaller squares follow the edge more closely, so less of the estimate is guessed.' }
    ], ctx);
    $('.claims', ctl).classList.add('ac-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Split a composite shape into shapes you know and add, or subtract what is missing from the rectangle around it. Each piece has its own lengths.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Split and add'], [4, 'Other ways'], [9, 'Irregular shapes']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The area of a composite shape is the sum of the areas of its parts.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const bare = { pad: [4, 4, 4, 4], labs: [], segs: [], ra: false, say: '', mid: null, mids: null, marks: null, dash: [], at: {} };
  const art = svg => '<span class="art">' + svg + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(compSvg(cutView(more(S2, { k: 5, cells: false }), cutParts(S2.pts, S2_DOWN[0], S2_DOWN[1]), bare), false)) + '<span>Split a composite shape into rectangles and triangles, and add their areas.</span></li>' +
    '<li>' + art(compSvg(more(S6, bare, { k: 3.2 }), false)) + '<span>Or subtract the missing piece from the rectangle around it.</span></li>' +
    '<li>' + art(compSvg(cutView(more(S14, { k: 4.6 }), cutParts(S14.pts, [0, 3], [4, 3]), bare), false)) + '<span>Check that each piece has its own lengths.</span></li>' +
    '<li>' + art(coverSvg(more(POND, { k: 7.4, say: '' }), { fine: true, bare: true })) + '<span>Estimate an irregular area with a grid. A finer grid is closer.</span></li></ul>'));
}
