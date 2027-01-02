/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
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
// "type a number"; a typed $, comma or space is ignored (9,000 is read as 9000).
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="lv-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="12">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.replace(/[\s,$]/g, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? +v : NaN; },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="lv-wy"><div class="lv-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="lv-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- solids, drawn to scale ---------- */
// Every solid is drawn in one oblique view: x runs across, y runs back (drawn up and to the right at half its
// length: DX across and DY up for each unit) and z runs up. A face can be seen when it is turned towards VIEW.
const DX = 0.4, DY = 0.3, VIEW = [DX, -1, DY];
const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const textW = t => String(t).length * 8.5;

// The faces of a right prism. sec is its cross-section, a polygon as [across, up] pairs (it need not be convex: an
// L shape or a rectangle with a triangle on it will do, with its corners in order either way round), and len is its
// length. The cross-section faces the front and the length runs back; with stand, the cross-section lies flat
// ([across, back] pairs) and the length runs up. Keys: 'side0', 'side1', ... (side i joins corner i of the
// cross-section to the next corner), then 'end' (the near or bottom end) and 'end2'. Each face carries n, the
// direction it faces, so that sceneSvg can tell which faces are seen; the ends come last so that the near end is
// drawn over the side faces behind it.
function prismFaces(sec, len, stand) {
  const at = (p, t) => stand ? [p[0], p[1], t] : [p[0], t, p[1]];
  const turn = sec.reduce((t, a, i) => { const b = sec[(i + 1) % sec.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? 1 : -1;
  const faces = sec.map((p, i) => {
    const q = sec[(i + 1) % sec.length], dx = (q[0] - p[0]) * turn, dy = (q[1] - p[1]) * turn;
    return { key: 'side' + i, n: stand ? [dy, -dx, 0] : [dy, 0, -dx], pts: [at(p, 0), at(q, 0), at(q, len), at(p, len)] };
  });
  faces.push({ key: 'end', end: true, n: stand ? [0, 0, -1] : [0, -1, 0], pts: sec.map(p => at(p, 0)) });
  faces.push({ key: 'end2', end: true, n: stand ? [0, 0, 1] : [0, 1, 0], pts: sec.map(p => at(p, len)) });
  return faces;
}
// The same faces moved by d = [across, back, up] (for a box inside a carton).
const moved = (faces, d) => faces.map(f => more(f, { pts: f.pts.map(p => [p[0] + d[0], p[1] + d[1], p[2] + d[2]]) }));
// One slice of a prism, t of the way along (0 to 1), as a polygon in space.
const prismSlice = (sec, len, t, stand) => sec.map(p => stand ? [p[0], p[1], t * len] : [p[0], t * len, p[1]]);
// A picture of one or more solids. o: { k: pixels to a unit,
//   solids: [{ faces (from prismFaces),
//              fill: 'known' (yellow, the default), 'other' (purple: a second solid), 'q' (blue: water, the amount
//              to find) or 'q new' (a deeper blue: water just poured in),
//              flat: true gives the ends the same shade as the sides (otherwise the cross-section is a deeper yellow),
//              plain: true draws the solid see-through, with its hidden edges dashed; shade: true then shades its
//              near end (the cross-section),
//              slices: [polygons in space], drawn in blue inside a see-through solid,
//              names: { key: words for a screen reader } for faces that can be tapped }],
//   tap: true makes each face that can be seen a button; sel: the key of the face chosen (blue),
//   lines: [{ p, q }] dashed lines between points in space (a perpendicular height),
//   grid: [{ p, q }] thin lines between points in space (the edges of the small cubes a solid is made of),
//   marks: [{ at, u, v }] a right-angle mark at a point, between the directions u and v,
//   labs: [{ t, at: a point in space, dx, dy: pixels to move it, a: 'start', 'middle' or 'end' }]; a label that
//         starts with ? is blue (still to find); top: a label above the picture,
//   cut: { poly: a flat polygon as [across, up] pairs, box: [width, height] in units } draws the shape of a cut
//        beside the solid, face on (makeSlice),
//   pad: [top, right, bottom, left] room for labels in pixels, s: scale on the page, say: the description }
function sceneBox(o) {
  const k = o.k, pad = o.pad || [10, 10, 10, 10];
  const raw = p => [(p[0] + DX * p[1]) * k, -(p[2] + DY * p[1]) * k];
  const all = [];
  o.solids.forEach(s => s.faces.forEach(f => f.pts.forEach(p => all.push(raw(p)))));
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const cutW = o.cut ? 34 + o.cut.box[0] * k : 0, bodyH = Math.max(y1 - y0, o.cut ? o.cut.box[1] * k + 24 : 0);
  return { pad, x0, y0, sw: x1 - x0, bodyH, W: pad[3] + (x1 - x0) + cutW + pad[1], H: pad[0] + bodyH + pad[2],
    P: p => [pad[3] + raw(p)[0] - x0, pad[0] + bodyH - (y1 - y0) + raw(p)[1] - y0] };
}
function sceneSvg(o, live) {
  const { pad, sw, bodyH, W, H, P } = sceneBox(o), k = o.k;
  const n1 = v => v.toFixed(1);
  const ptsOf = a => a.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
  const txt = (x, y, anchor, t, cls) => '<text class="lv-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  let s = '', hits = '';
  o.solids.forEach(sol => {
    const fill = sol.fill || 'known';
    const seen = f => vDot(f.n, VIEW) > 1e-6;
    const front = sol.faces.filter(seen), back = sol.faces.filter(f => !seen(f));
    if (sol.plain) {
      back.forEach(f => { s += '<polygon class="lv-hid" points="' + ptsOf(f.pts.map(P)) + '"/>'; });
      (sol.slices || []).forEach(sl => { s += '<polygon class="lv-f q" points="' + ptsOf(sl.map(P)) + '"/>'; });
    }
    front.forEach(f => {
      const pts = ptsOf(f.pts.map(P)), on = o.sel === f.key;
      s += '<polygon class="lv-f ' + (sol.plain ? (sol.shade && f.key === 'end' ? 'known end' : 'plain') : on ? 'q sel' : fill + (f.end && !sol.flat ? ' end' : '')) + '" points="' + pts + '"/>';
      if (live && o.tap) hits += '<polygon class="lv-hit" points="' + pts + '" data-k="' + f.key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + ((sol.names || {})[f.key] || 'A face') + '"/>';
    });
  });
  (o.grid || []).forEach(l => { const p = P(l.p), q = P(l.q); s += '<line class="lv-gl' + (o.fine ? ' fine' : '') + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; });
  (o.lines || []).forEach(l => { const p = P(l.p), q = P(l.q); s += '<line class="lv-dash" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; });
  (o.marks || []).forEach(m => {
    // each arm is 9 px long on the page, so a mark on a face that goes back (drawn shorter) is as easy to see as one on the front
    const px = w => Math.hypot(w[0] + DX * w[1], w[2] + DY * w[1]) || 1, du = 9 / k / px(m.u), dv = 9 / k / px(m.v);
    const at = (i, j) => P([0, 1, 2].map(n => m.at[n] + m.u[n] * du * i + m.v[n] * dv * j));
    const a = at(1, 0), b = at(1, 1), c = at(0, 1);
    s += '<path class="lv-ra" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'L' + n1(b[0]) + ' ' + n1(b[1]) + 'L' + n1(c[0]) + ' ' + n1(c[1]) + '"/>';
  });
  (o.labs || []).forEach(l => { const p = P(l.at); s += txt(p[0] + (l.dx || 0), p[1] + (l.dy || 0), l.a || 'middle', l.t); });
  if (o.top) s += txt(pad[3] + sw / 2, pad[0] - 10, 'middle', o.top);
  if (o.cut) {
    const c = o.cut, us = c.poly.map(p => p[0]), vs = c.poly.map(p => p[1]);
    const cx = pad[3] + sw + 34 + c.box[0] * k / 2, cy = pad[0] + 24 + (bodyH - 24) / 2;
    const mu = (Math.min(...us) + Math.max(...us)) / 2, mv = (Math.min(...vs) + Math.max(...vs)) / 2;
    s += txt(cx, pad[0] + 13, 'middle', 'The cut', 'cap') + '<polygon class="lv-f q" points="' + ptsOf(c.poly.map(p => [cx + (p[0] - mu) * k, cy - (p[1] - mv) * k])) + '"/>';
  }
  return '<svg class="lv-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A solid') + '">' + s + hits + '</svg>';
}
const sceneWidth = o => 'width:min(100%,' + (sceneBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + sceneBox(o).W.toFixed(0);
// Any scene as a still picture, as HTML.
const scenePic = o => '<div class="lv-pic" style="' + sceneWidth(o) + '">' + sceneSvg(o, false) + '</div>';

// A right prism as a scene, from its cross-section and its length.
// o: { sec: the cross-section, a polygon as [across, up] pairs (see prismFaces); len; stand: true stands it on its end;
//      fill, flat, plain, shade, slices: [how far along, 0 to 1] (see sceneSvg); and k, tap, sel, lines, marks, labs, top,
//      pad, s, say as for sceneSvg }
const prismScene = o => more(o, { solids: [{ faces: prismFaces(o.sec, o.len, o.stand), fill: o.fill, flat: o.flat, plain: o.plain, shade: o.shade, names: o.names,
  slices: (o.slices || []).map(t => prismSlice(o.sec, o.len, t, o.stand)) }] });
// A still right prism, to scale, with its cross-section shaded a deeper yellow, as HTML.
const prismPic = o => scenePic(prismScene(o));


// A triangular prism lying with a triangular end to the front, with the usual labels.
// o: { b: the triangle's base, h: its perpendicular height, a: how far along the base the top is (default halfway),
//      len: the length of the prism, down: true turns the triangle point down (a trough),
//      labs: { base, hgt, slant, len, face: a label on the triangle }, hgt: false leaves the dashed height out,
//      and anything prismScene takes }
function triPrism(o) {
  const b = o.b, h = o.h, a = o.a == null ? b / 2 : o.a, L = o.labs || {}, y = o.down ? h : 0;
  const labs = [];
  if (L.base) labs.push(o.down ? { t: L.base, at: [b / 2, 0, h], dy: -8 } : { t: L.base, at: [b / 2, 0, 0], dy: 19 });
  if (L.hgt) labs.push({ t: L.hgt, at: [a, 0, o.down ? h * 0.72 : h * 0.3], dx: 6, dy: 5.5, a: 'start' });
  if (L.slant) labs.push({ t: L.slant, at: [a / 2, 0, h / 2], dx: -8, dy: 2, a: 'end' });
  if (L.len) labs.push(o.down ? { t: L.len, at: [0, o.len / 2, h], dx: -8, dy: -3, a: 'end' } : { t: L.len, at: [b, o.len / 2, 0], dx: 8, dy: 15, a: 'start' });
  if (L.face) labs.push({ t: L.face, at: [(b + a) / 3 + (a < b / 2 ? 0.4 : -0.4), 0, o.down ? h * 0.72 : h * 0.3], dx: -6, dy: 5.5, a: 'end' });
  const tall = o.hgt !== false;
  return prismScene(more({
    sec: o.down ? [[0, h], [a, 0], [b, h]] : [[0, 0], [b, 0], [a, h]],
    lines: tall ? [{ p: [a, 0, 0], q: [a, 0, h] }] : [],
    marks: tall ? [{ at: [a, 0, y], u: [a >= b ? -1 : 1, 0, 0], v: [0, 0, o.down ? -1 : 1] }] : [],
    pad: [o.top ? 28 : 10, Math.max(10, L.len && !o.down ? 12 + textW(L.len) - o.len * DX * o.k / 2 : 0), L.base && !o.down ? 26 : L.len && !o.down ? 16 : 10, Math.max(10, L.slant ? 14 + textW(L.slant) : 0)]
  }, more(o, { labs: labs.concat(o.more || []) })));
}
// A rectangular prism with its three edges labelled: labs { l, w, h }.
function boxScene(o) {
  const L = o.labs || {}, labs = [];
  if (L.l) labs.push({ t: L.l, at: [o.l / 2, 0, 0], dy: 19 });
  if (L.w) labs.push({ t: L.w, at: [o.l, o.w / 2, 0], dx: 8, dy: 15, a: 'start' });
  if (L.h) labs.push({ t: L.h, at: [0, 0, o.ht / 2], dx: -8, dy: 5.5, a: 'end' });
  return prismScene(more({ sec: [[0, 0], [o.l, 0], [o.l, o.ht], [0, o.ht]], len: o.w,
    pad: [o.top ? 28 : 10, Math.max(10, L.w ? 12 + textW(L.w) - o.w * DX * o.k / 2 : 0), L.l ? 26 : 10, Math.max(10, L.h ? 12 + textW(L.h) : 0)] }, more(o, { labs })));
}

/* ---------- a cross-section, face on ---------- */
const EPS = 1e-9;
const onSeg = (p, a, b) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) < 1e-7 &&
  Math.min(a[0], b[0]) - EPS <= p[0] && p[0] <= Math.max(a[0], b[0]) + EPS && Math.min(a[1], b[1]) - EPS <= p[1] && p[1] <= Math.max(a[1], b[1]) + EPS;
const onEdge = (pts, p) => pts.some((a, i) => onSeg(p, a, pts[(i + 1) % pts.length]));
// compSvg(o, live): a composite shape drawn from its corner points, face on (copied from area-of-composite-shapes:
// here it draws the cross-section of a prism beside the solid). All lengths are in units; k is the number of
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
const LVC_PAD = [26, 52, 28, 52];
let LVC_ID = 0;
function compBox(o) {
  const all = o.pts.concat((o.dash || []).flatMap(d => [d.a, d.b])), xs = all.map(p => p[0]), ys = all.map(p => p[1]), pad = o.pad || LVC_PAD;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x0, x1, y0, y1, pad, W: pad[3] + (x1 - x0) * o.k + pad[1], H: pad[0] + (y1 - y0) * o.k + pad[2] };
}
function compSvg(o, live) {
  const { x0, x1, y0, y1, pad, W, H } = compBox(o), k = o.k, n = o.pts.length, labs = o.labs || [], at = o.at || {}, dash = o.dash || [];
  const P = p => [pad[3] + (p[0] - x0) * k, pad[0] + (y1 - p[1]) * k];
  const n1 = v => (+v).toFixed(1), q = o.pts.map(P), nxt = i => (i + 1) % n;
  const line = (cls, a, b) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
  const txt = (cls, x, y, anchor, t) => '<text class="lvc-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  // twice the signed area on the page: its sign says which way round the corners go
  const turn = q.reduce((t, a, i) => t + a[0] * q[nxt(i)][1] - q[nxt(i)][0] * a[1], 0) > 0 ? 1 : -1;
  // a label beside the line ab, t of the way along it, on the side of the unit normal (nx, ny)
  const beside = (a, b, t, nx, ny, label, cls) => {
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    return txt(cls, x + nx * 9, y + ny * 9 + (ny > 0.5 ? 14 : ny < -0.5 ? -2 : 6), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label);
  };
  const normal = (a, b, sign) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); return [sign * (b[1] - a[1]) / len, -sign * (b[0] - a[0]) / len]; };
  const ra = (v, u, w) => '<path class="lvc-ra" d="M' + n1(v[0] + u[0] * 9) + ' ' + n1(v[1] + u[1] * 9) + 'L' + n1(v[0] + (u[0] + w[0]) * 9) + ' ' + n1(v[1] + (u[1] + w[1]) * 9) + 'L' + n1(v[0] + w[0] * 9) + ' ' + n1(v[1] + w[1] * 9) + '"/>';
  const unit = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; };
  const pg = pts => pts.map(p => { const z = P(p); return n1(z[0]) + ',' + n1(z[1]); }).join(' ');
  const id = 'lvc-clip' + (++LVC_ID), poly = pg(o.pts), pieces = o.pieces || [];
  let s = '';
  let rim = '';
  const box4 = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  if (o.around) {
    s += '<rect class="lvc-miss" x="' + n1(pad[3]) + '" y="' + n1(pad[0]) + '" width="' + n1((x1 - x0) * k) + '" height="' + n1((y1 - y0) * k) + '"/>';
    // the sides of the surrounding rectangle, dashed wherever the shape's own outline does not run along them
    box4.forEach((a, i) => {
      const b = box4[(i + 1) % 4], ts = [0, 1].concat(o.pts.filter(p => onSeg(p, a, b)).map(p => Math.hypot(p[0] - a[0], p[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]))).sort((u, v) => u - v);
      const at2 = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      ts.forEach((t, j) => { if (j && t - ts[j - 1] > 1e-6 && !onEdge(o.pts, at2((t + ts[j - 1]) / 2))) rim += line('lvc-dash', P(at2(ts[j - 1])), P(at2(t))); });
    });
  }
  s += '<polygon class="lvc-shape ' + (o.fill || 'known') + '" points="' + poly + '"/>';
  pieces.forEach(pc => { s += '<polygon class="lvc-piece ' + pc.fill + '" points="' + pg(pc.pts) + '"/>'; });
  if (o.cells) {
    s += '<clipPath id="' + id + '"><polygon points="' + poly + '"/></clipPath><g clip-path="url(#' + id + ')">';
    for (let x = Math.ceil(x0); x <= x1; x++) s += line('lvc-gl', P([x, y0]), P([x, y1]));
    for (let y = Math.ceil(y0); y <= y1; y++) s += line('lvc-gl', P([x0, y]), P([x1, y]));
    s += '</g>';
  }
  if (pieces.length) pieces.forEach(pc => { s += '<polygon class="lvc-pline ' + pc.fill + '" points="' + pg(pc.pts) + '"/>'; });
  else if (o.cells) s += '<polygon class="lvc-shape plain" points="' + poly + '"/>';
  s += rim;
  dash.forEach(d => { if (!(rim && onEdge(box4, [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2]))) s += line('lvc-dash', P(d.a), P(d.b)); });
  (o.cuts || []).forEach(c => { s += line('lvc-cut' + (c[2] ? ' ' + c[2] : ''), P(c[0]), P(c[1])); });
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
      s += '<circle class="lvc-dot' + (d.on ? ' on' : '') + '" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + (d.on ? 6.5 : 3.5) + '"/>';
      if (live) s += '<circle class="lvc-dhit" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(r) + '" data-i="' + i + '" tabindex="0" role="button" aria-pressed="' + !!d.on + '" aria-label="Point on the outline, ' + (d.p[0] - x0) + ' across and ' + (d.p[1] - y0) + ' up"/>';
    });
  }
  return '<svg class="lvc-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.dots ? 'group' : 'img') + '" aria-label="' + (o.say || 'A composite shape') + '">' + s + '</svg>';
}
const compWidth = o => 'width:min(100%,' + (compBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
// compPic(o): a still, labelled composite shape, as HTML (for bridges, Why? panels and rows of pictures).
const compPic = o => '<div class="lvc-pic" style="' + compWidth(o) + '">' + compSvg(o, false) + '</div>';

/* ---------- tanks and cubes ---------- */
const rect = (l, ht) => [[0, 0], [l, 0], [l, ht], [0, ht]];
// A whole number as it is written in a sentence: a comma from five digits up (15,000 but 4500).
const num = n => n >= 10000 ? n.toLocaleString('en-AU') : String(n);

// A rectangular tank, see-through, with water in it, as a scene for sceneSvg.
// o: { l, w, ht: the tank's length, width and height in units, k: pixels to a unit,
//      depth: how deep the water is (0 or left out for an empty tank),
//      band: [from, to]: a layer of water just poured in, drawn in a deeper blue,
//      labs: { l, w, h: edge labels, gap: a label beside the empty part above the water, band: a label beside the
//              layer just poured in (a label that starts with ? is blue) }, top, s, say }
function tankScene(o) {
  const L = o.labs || {}, side = L.gap || L.band;
  const sc = boxScene({ l: o.l, w: o.w, ht: o.ht, k: o.k, s: o.s, plain: true, top: o.top, say: o.say, labs: { l: L.l, w: L.w, h: L.h } });
  // with a second label on the left-hand edge, the height label moves down to leave room for it
  const labs = sc.labs.map(b => b.a === 'end' && side ? more(b, { at: [0, 0, o.ht * 0.3] }) : b);
  const water = [];
  if (o.depth > 0) water.push({ faces: prismFaces(rect(o.l, o.depth), o.w), fill: 'q', flat: true });
  if (o.band) water.push({ faces: moved(prismFaces(rect(o.l, o.band[1] - o.band[0]), o.w), [0, 0, o.band[0]]), fill: 'q new', flat: true });
  if (L.gap) labs.push({ t: L.gap, at: [0, 0, (o.ht + o.depth) / 2], dx: -8, dy: 5.5, a: 'end' });
  if (L.band) labs.push({ t: L.band, at: [0, 0, (o.band[0] + o.band[1]) / 2], dx: -8, dy: 5.5, a: 'end' });
  const pad = sc.pad.slice(); pad[3] = Math.max(pad[3], side ? 12 + textW(side) : 0);
  return more(sc, { solids: water.concat(sc.solids), labs, pad });
}
const tankPic = o => scenePic(tankScene(o));

// metreCube(o): a cube drawn as the small cubes it is made of, as a scene for sceneSvg.
// o: { side: the length of an edge in units (default 1, for 1 m), n: how many small cubes fit along an edge,
//      k: pixels to a unit, labs: { l, w, h: edge labels }, top, s, say,
//      layers: true (use it with n: 100, for a cubic metre made of centimetre cubes) draws 100 layers: the top layer
//              in full (100 by 100 small cubes, with its cubes marked down the front and the side) and the other
//              layers as lines; without it every small cube on the three faces is drawn,
//      small: true puts a cube a tenth as long (a 10 cm cube beside a 1 m cube) to the right, for scale, in purple,
//             with the label o.smallLab under it }
function metreCube(o) {
  const a = o.side || 1, n = o.n, sc = boxScene({ l: a, w: a, ht: a, k: o.k, s: o.s, top: o.top, say: o.say, labs: o.labs || {} });
  const grid = [], z0 = o.layers ? a - a / n : 0;
  for (let i = 1; i < n; i++) {
    const t = a * i / n;
    grid.push({ p: [0, 0, t], q: [a, 0, t] }, { p: [a, 0, t], q: [a, a, t] });          // the layers, on the front and on the side
    grid.push({ p: [t, 0, z0], q: [t, 0, a] }, { p: [a, t, z0], q: [a, t, a] });        // the cubes in a layer, on the front and on the side
    grid.push({ p: [t, 0, a], q: [t, a, a] }, { p: [0, t, a], q: [a, t, a] });          // the top
  }
  const out = more(sc, { grid, fine: n > 20 });
  if (!o.small) return out;
  const b = a / 10, x = a * 1.5, pad = sc.pad.slice();
  pad[1] = Math.max(pad[1], textW(o.smallLab || '') / 2 + 4); pad[2] = 26;
  return more(out, { pad, solids: sc.solids.concat([{ faces: moved(prismFaces(rect(b, b), b), [x, 0, 0]), fill: 'other', flat: true }]),
    labs: sc.labs.concat(o.smallLab ? [{ t: o.smallLab, at: [x + b / 2, 0, 0], dy: 19 }] : []) });
}

/* ---------- cards ---------- */
// A still picture (or a row of pictures) on a card: update(html) swaps it for another.
function makePic(host, html) {
  const box = h('<div class="lv-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}
// A picture with a caption under it; a row of them. The figure takes the picture's own width (a picture sized as a
// share of a figure that is sized by the picture would come out at the browser's default width).
const fig = (pic, cap) => '<figure class="lv-fig" style="' + ((/style="(width:[^;"]*)/.exec(pic) || [])[1] || '') + '">' + pic + (cap ? '<figcaption>' + cap + '</figcaption>' : '') + '</figure>';
const row = (pics, cls) => '<div class="lv-row' + (cls ? ' ' + cls : '') + '">' + pics.join('') + '</div>';
// The label for the length of a lying prism, beside the bottom edge that runs back from x, and the room it needs.
const lenLab = (t, x, len) => ({ t, at: [x, len / 2, 0], dx: 8, dy: 15, a: 'start' });
const padR = (t, len, k) => Math.max(10, 12 + textW(t) - len * DX * k / 2);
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
// A one-choice card. q: { draw(stage), items, right: the number of the right choice, fb: feedback for each choice, win, cls }
const chosen = q => (stage, ctl, ctx) => {
  q.draw(stage);
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.cls) ch.wrap.classList.add(q.cls);
  return {
    check() { const s = ch.sel()[0]; if (s === q.right) return true; ch.mark(s, 'bad'); return q.fb[s]; },
    win: () => q.win,
    won() { ch.mark(q.right, 'good'); ch.lock(); },
    solve() { ch.set([q.right]); }
  };
};
// One choice in each row. rows: [question], opts: [label]; picks() is the choice made in each row (null for none).
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null), list = h('<div class="lv-pk"></div>');
  const all = rows.map((q, i) => {
    const r = h('<div class="lv-pk-row"><p>' + q + '</p><div class="lv-opts" role="group" aria-label="' + q + '" style="grid-template-columns:repeat(' + opts.length + ',1fr)"></div></div>');
    const btns = opts.map((label, j) => {
      const b = h('<button type="button" class="lv-opt" aria-pressed="false">' + label + '</button>');
      b.onclick = () => { pick[i] = j; paint(i); ctx.touch(pick.every(p => p !== null)); };
      $('.lv-opts', r).append(b);
      return b;
    });
    list.append(r);
    return btns;
  });
  function paint(i) { all[i].forEach((b, j) => { b.setAttribute('aria-pressed', pick[i] === j); b.classList.remove('bad', 'good'); }); }
  host.append(list);
  return {
    picks: () => pick.slice(),
    mark: (i, c) => { if (pick[i] !== null) all[i][pick[i]].classList.add(c); },
    set: arr => arr.forEach((j, i) => { pick[i] = j; paint(i); }),
    lock: () => all.forEach(btns => btns.forEach(b => { b.disabled = true; }))
  };
}

/* ---------- questions ---------- */
const VP = 'volume-of-right-prisms', CA = 'capacity';

// the pictures, each drawn to scale from its numbers
// 1: a block with an L-shaped cross-section, 7 cm long
const L_SEC = [[0, 0], [10, 0], [10, 3], [4, 3], [4, 9], [0, 9]];
const BLOCK = face => ({ sec: L_SEC, len: 7, k: 17, pad: [10, padR('7 cm', 7, 17), 16, 10],
  labs: [lenLab('7 cm', 10, 7)].concat(face ? [{ t: face, at: [5, 0, 1.5], dy: 5.5 }] : []),
  say: 'A block 7 centimetres long. Its front is an L shape' + (face ? ' with an area of 54 square centimetres' : '') });
const L_FLAT = { pts: L_SEC, k: 17, labs: ['10 cm', '3 cm', null, null, '4 cm', '9 cm'],
  say: 'The L-shaped cross-section, face on. It is 10 centimetres wide at the bottom and 9 centimetres high on the left. The top is 4 centimetres wide and the right-hand side is 3 centimetres high' };
const L_CUT = { pieces: [{ pts: [[0, 0], [10, 0], [10, 3], [0, 3]], fill: 'known' }, { pts: [[0, 3], [4, 3], [4, 9], [0, 9]], fill: 'other' }], cuts: [[[0, 3], [4, 3]]],
  mids: [['30 cm²', 5, 1.5], ['24 cm²', 2, 6]],
  say: 'The L split by a level cut into a rectangle 10 centimetres by 3 centimetres, 30 square centimetres, and a rectangle 4 centimetres by 6 centimetres, 24 square centimetres' };
const blockRow = (face, cut) => row([fig(prismPic(BLOCK(face)), 'The block'), fig(compPic(cut ? more(L_FLAT, L_CUT) : L_FLAT), 'Its cross-section, face on')]);
// 2: a fish tank
const TANK = { l: 40, w: 20, ht: 35, k: 4.4, s: 1.1, labs: { l: '40 cm', w: '20 cm', h: '35 cm' } };
const tank = (top, full) => more(TANK, { top, depth: full ? 35 : 0,
  say: 'A fish tank 40 centimetres long, 20 centimetres wide and 35 centimetres high' + (full ? ', full of water' : '') + (top ? '. ' + top.replace(/cm³/g, 'cubic centimetres').replace(/ L\b/g, ' litres') : '') });
// 3: a beam whose end is a trapezium of area 36 cm²
const BEAM = q => ({ sec: [[0, 0], [10, 0], [9, 4], [1, 4]], len: 15, k: 14, s: 1.1, pad: [28, padR('15 cm', 15, 14), 16, 10], top: 'Volume 540 cm³',
  labs: [{ t: '36 cm²', at: [5, 0, 1.7], dy: 5.5 }, lenLab(q, 10, 15)],
  say: 'A beam with a volume of 540 cubic centimetres. Its end is a trapezium with an area of 36 square centimetres. Its length is marked ' + (q[0] === '?' ? 'with a question mark' : q) });
// 4: a cubic metre as layers of centimetre cubes
const METRE = { n: 100, k: 170, s: 0.75, layers: true, small: true, smallLab: '10 cm cube', labs: { l: '1 m = 100 cm', h: '1 m' },
  say: 'A cube with edges of 1 metre, drawn as 100 layers of centimetre cubes. The top layer is 100 rows of 100 cubes. A cube with edges of 10 centimetres stands beside it and looks tiny' };
// 5: a triangular prism with a slanted side that is not needed
const T5 = { b: 8, h: 3, len: 9, k: 26, labs: { base: '8 cm', hgt: '3 cm', slant: '5 cm', len: '9 cm' },
  say: 'A triangular prism 9 centimetres long. Its triangular end has a base of 8 centimetres, a perpendicular height of 3 centimetres and slanted sides of 5 centimetres' };
// 6: the cube that holds a litre
const CUBE10 = { side: 10, n: 10, k: 14, s: 0.9, top: '1000 cm³ holds 1 L', labs: { l: '10 cm', w: '10 cm', h: '10 cm' },
  say: 'A cube with edges of 10 centimetres, drawn as centimetre cubes: 10 rows of 10 in each layer, and 10 layers. It holds 1 litre' };
// 7: a bath that holds 200 L (16 dm long, 5 dm wide and 2.5 dm deep, so it is to scale)
const bath = (top, full) => ({ l: 16, w: 5, ht: 2.5, k: 15, top, depth: full ? 2.5 : 0,
  say: 'A bath drawn as a long, low tank, ' + (full ? 'full of water' : 'empty') + '. ' + top.replace(/ L\b/g, ' litres') });
// 8: a washing machine
const washer = k => boxScene({ l: 6, w: 6, ht: 8.5, k, top: 'Drum capacity 55 L', labs: { l: '60 cm', w: '60 cm', h: '85 cm' },
  say: 'A washing machine 60 centimetres wide, 60 centimetres deep and 85 centimetres high. Its label gives a drum capacity of 55 litres' });

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Volume and capacity',
  sub: 'There are 8 questions, mixed from the lessons “Volume of right prisms” and “Capacity”. Read what each one asks for, and check its unit. After two tries, the check shows the answer and moves on.'
},

/* 1: an L-shaped cross-section (the rectangle around it) */ {
  from: VP,
  prompt: 'This block is a right prism, 7 cm long. Its cross-section is an L shape. What is the volume of the block?',
  why: () => whyBox(compPic(more(more(L_FLAT, L_CUT), { k: 14 })), 15, [
    'Cut the L level with its lower step. The bottom rectangle is ' + mx('10 × 3 = 30 cm²') + '. The part above it is 4 cm wide and ' + mx('9 − 3 = 6 cm') + ' high: ' + mx('4 × 6 = 24 cm²') + '. Together: 54 cm².',
    'Volume = area of the cross-section × length: ' + mx('54 × 7 = 378 cm³') + '. The rectangle around the L is ' + mx('10 × 9 = 90 cm²') + ', but a corner of it is missing.'
  ]),
  build: typed({
    draw: stage => makePic(stage, blockRow()),
    label: 'Volume =', post: 'cm³', ans: 378,
    fb: v => v === 630 ? 'That is ' + mx('10 × 9 × 7') + ', a solid box with no corner cut out of it. The cross-section is the L, not the rectangle around it. Split the L into two rectangles to find its area.'
      : v === 90 ? 'That is ' + mx('10 × 9') + ', the rectangle around the L. A corner of that rectangle is missing, and the block is 7 cm long.'
      : v === 462 ? 'That takes the L as ' + mx('10 × 3 + 4 × 9') + ', which counts the bottom left corner twice. Split the L with one cut, so that no part is in both rectangles.'
      : v === 294 ? 'That takes the upper rectangle as 3 cm high. Its height is not labelled: work it out from the 9 cm and 3 cm sides.'
      : v === 210 ? 'That is the part of the block that stands on the 10 cm by 3 cm rectangle. The upper part of the L counts too.'
      : v === 168 ? 'That is the upper part of the block only. The 10 cm by 3 cm rectangle at the bottom of the L counts too.'
      : v === 7560 ? 'That multiplies every length on the pictures. A volume comes from an area × a length: find the area of the L first, by splitting it into two rectangles.'
      : v === 54 ? 'That is the area of the cross-section. The block is 7 cm long.'
      : v === 61 ? 'The area of the L is right, but it has been added to the length. The area of the cross-section is multiplied by the length.'
      : v === 33 ? 'That adds the five lengths. Find the area of the L, then multiply by the length of the block.'
      : v === 189 ? 'A half has been taken. The L is made of rectangles, so nothing is halved.' : '',
    hint: 'Find the area of the L first: split it into two rectangles, and work out any side you need that is not labelled. Then multiply by the length of the block.',
    win: 'The L is ' + mx('10 × 3 = 30 cm²') + ' plus ' + mx('4 × 6 = 24 cm²') + ', which is 54 cm². Then ' + mx('54 × 7 = 378 cm³') + '.',
    done: pic => pic.update(blockRow('54 cm²', true))
  })
},

/* 2: a tank in centimetres, capacity in litres */ {
  from: CA,
  prompt: 'A fish tank is 40 cm long, 20 cm wide and 35 cm high. What is its capacity, in litres?',
  why: () => whyBox(tankPic(more(tank('28,000 cm³ holds 28 L', true), { s: 0.9 })), 15, [
    'Volume = length × width × height: ' + mx('40 × 20 × 35 = 28,000 cm³') + '.',
    'Every 1000 cm³ holds 1 L, so the tank holds ' + mx('28,000 ÷ 1000 = 28 L') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, tankPic(tank())),
    label: 'Capacity =', post: 'L', ans: 28,
    fb: v => v === 28000 ? 'That is the volume in cubic centimetres, which is also the number of millilitres. The question asks for litres.'
      : v === 280 ? 'The volume has been divided by 100. A litre is not 100 cm³: it fills a cube with 10 cm edges. How many cubic centimetres is that?'
      : v === 2800 ? 'The volume has been divided by 10. A litre fills a cube with 10 cm edges. How many cubic centimetres is that?'
      : v === 2.8 ? 'The volume has been divided by 10,000. A litre fills a cube with 10 cm edges. How many cubic centimetres is that?'
      : v === 28000000 ? 'That multiplies the volume by 1000. A litre is much bigger than a cubic centimetre, so there are fewer litres than cubic centimetres.'
      : v === 95 ? 'That adds the three lengths. Find the volume first: length × width × height. Then change it to litres.'
      : v === 800 || v === 700 || v === 1400 ? 'That multiplies two of the lengths. A volume needs all three, and then it has to be changed to litres.' : '',
    hint: 'Find the volume in cubic centimetres first. Then change it to litres: a litre fills a cube with 10 cm edges.',
    win: mx('40 × 20 × 35 = 28,000 cm³') + ', and ' + mx('28,000 ÷ 1000 = 28') + ': the tank holds 28 L.',
    done: pic => pic.update(tankPic(tank('28,000 cm³ holds 28 L', true)))
  })
},

/* 3: working back from the volume to the length */ {
  from: VP,
  prompt: 'This beam has a volume of 540 cm³. Its cross-section has an area of 36 cm². How long is the beam?',
  why: () => whyBox(prismPic(more(BEAM('15 cm'), { k: 12, s: 1, pad: [28, padR('15 cm', 15, 12), 16, 10] })), 14, [
    'Area of the cross-section × length = volume, so ' + mx('36 × length = 540') + '.',
    'The length is ' + mx('540 ÷ 36 = 15 cm') + '. Check: ' + mx('36 × 15 = 540') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, prismPic(BEAM('? cm'))),
    label: 'Length =', post: 'cm', ans: 15,
    fb: v => v === 504 ? 'That subtracts the area from the volume. The area and the length are multiplied to make the volume, so undo a multiplication.'
      : v === 576 ? 'That adds the area to the volume. The area and the length are multiplied to make the volume, so undo a multiplication.'
      : v === 19440 ? 'That is ' + mx('540 × 36') + '. Here 540 cm³ is already the volume: 36 × length makes 540.'
      : v === 7.5 ? 'A half has been taken. Nothing needs halving here: the area of the cross-section is already given.'
      : v === 30 ? 'Something has been doubled. Nothing needs doubling here: the area of the cross-section is already given.' : '',
    hint: '36 × length = 540. Which number times 36 makes 540?',
    win: mx('540 ÷ 36 = 15 cm') + '. Check: ' + mx('36 × 15 = 540') + '.',
    done: pic => pic.update(prismPic(BEAM('15 cm')))
  })
},

/* 4: cubic centimetres in a cubic metre (100, as for lengths) */ {
  from: CA,
  prompt: 'How many cubic centimetres are in 1 m³?',
  why: () => whyBox(scenePic(metreCube(METRE)), 15, [
    '1 m is 100 cm, so one row is 100 centimetre cubes. One layer is 100 rows: ' + mx('100 × 100 = 10,000') + '. There are 100 layers: ' + mx('10,000 × 100 = 1,000,000 cm³') + '.',
    'A length in metres is multiplied by 100 to change it to centimetres. A volume has three lengths, so it is multiplied by 100 three times.'
  ]),
  build: chosen({
    draw: stage => { stage.hidden = true; },
    items: [mx('100'), mx('1000'), mx('10,000'), mx('1,000,000')], right: 3, cls: 'lv-four',
    fb: ['100 is the number of centimetres along one edge of the cube, so it is one row of centimetre cubes. How many rows are in a layer, and how many layers are there?',
      '1000 is the number of litres that 1 m³ holds, and the number of cubic centimetres in 1 L. Count centimetre cubes here: one row along an edge, the rows in a layer, then the layers.',
      '10,000 is one layer: 100 rows of 100 centimetre cubes. How many layers are there?',
      ''],
    win: mx('100 × 100 × 100 = 1,000,000 cm³') + '. A length is multiplied by 100 once. A volume is multiplied by 100 for each of its three lengths.'
  })
},

/* 5: a triangular prism with four lengths (the product of all four) */ {
  from: VP,
  prompt: 'Four lengths are marked on this triangular prism. What is its volume?',
  why: () => whyBox(scenePic(triPrism(more(T5, { k: 20 }))), 16, [
    'The cross-section is the triangle: ' + mx('½ × 8 × 3 = 12 cm²') + '. The 5 cm sides are slanted, so they are not its height.',
    'Volume = area of the cross-section × length: ' + mx('12 × 9 = 108 cm³') + '. Three of the four lengths were needed.'
  ]),
  build: typed({
    draw: stage => makePic(stage, scenePic(triPrism(T5))),
    label: 'Volume =', post: 'cm³', ans: 108,
    fb: v => v === 1080 ? 'That multiplies all four lengths. A volume comes from an area × a length: find the area of the triangle first, and ask which lengths it needs.'
      : v === 216 ? 'That is ' + mx('8 × 3 × 9') + ', the volume of a box. The cross-section is a triangle: what is its area?'
      : v === 180 ? 'That uses the 5 cm slanted side as the height of the triangle. The height meets the base at a right angle.'
      : v === 360 ? 'That uses the 5 cm slanted side, and it leaves out the half. Start with the area of the triangle: half of base × perpendicular height.'
      : v === 12 ? 'That is the area of the triangle. The prism is 9 cm long.'
      : v === 54 ? 'That halves a second time. The triangle’s area is half of ' + mx('8 × 3') + ', and that is the only half.'
      : v === 21 ? 'The area of the triangle is right, but it has been added to the length. The area of the cross-section is multiplied by the length.'
      : v === 25 ? 'That adds the four lengths. Find the area of the triangle, then multiply by the length of the prism.' : '',
    hint: 'Find the area of the triangular cross-section first, then multiply by the length. One of the four lengths is not needed.',
    win: 'The triangle is ' + mx('½ × 8 × 3 = 12 cm²') + ', and ' + mx('12 × 9 = 108 cm³') + '. The 5 cm slanted side is not needed.'
  })
},

/* 6: cubic centimetres to litres (dividing by 100) */ {
  from: CA,
  prompt: 'A bucket has a volume of 8500 cm³. What is its capacity, in litres?',
  why: () => whyBox(scenePic(metreCube(CUBE10)), 13, [
    'A cube with 10 cm edges is ' + mx('10 × 10 × 10 = 1000 cm³') + ', and it holds 1 L. So divide by 1000: ' + mx('8500 ÷ 1000 = 8.5 L') + '.',
    'Dividing by 100 changes centimetres to metres. It does not change cubic centimetres to litres.'
  ]),
  build: typed({
    draw: stage => { stage.hidden = true; },
    label: 'Capacity =', post: 'L', ans: 8.5,
    fb: v => v === 85 ? 'That divides by 100, as if changing centimetres to metres. A litre fills a cube 10 cm by 10 cm by 10 cm: how many cubic centimetres is that?'
      : v === 850 ? 'That divides by 10. A litre fills a cube 10 cm by 10 cm by 10 cm: how many cubic centimetres is that?'
      : v === 8500 ? 'That is the number of cubic centimetres, which is also the number of millilitres. How many millilitres make a litre?'
      : v === 0.85 ? 'That divides by 10,000. A litre fills a cube 10 cm by 10 cm by 10 cm: how many cubic centimetres is that?'
      : v === 8500000 ? 'That multiplies by 1000. A litre is much bigger than a cubic centimetre, so there are fewer litres than cubic centimetres.' : '',
    hint: 'A litre fills a cube 10 cm by 10 cm by 10 cm. What is the volume of that cube, and how many of them make 8500 cm³?',
    win: mx('8500 ÷ 1000 = 8.5') + ': the bucket holds 8.5 L.'
  })
},

/* 7: time to fill = capacity ÷ rate */ {
  from: CA,
  prompt: 'A bath holds 200 L. The tap fills it at 8 L each minute. How many minutes does it take to fill the empty bath?',
  why: () => whyBox(tankPic(more(bath('200 L at 8 L each minute', true), { k: 12 })), 15, [
    'Each minute adds 8 L, so count the lots of 8 L in 200 L. Time = capacity ÷ rate.',
    mx('200 ÷ 8 = 25') + ' minutes. Check: ' + mx('25 × 8 = 200 L') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, tankPic(bath('Holds 200 L'))),
    label: 'Time to fill =', post: 'minutes', ans: 25,
    fb: v => v === 1600 ? 'That is ' + mx('200 × 8') + '. Each minute fills 8 L: how many lots of 8 L are in 200 L?'
      : v === 192 ? 'That subtracts 8 once, which is the water still to come after one minute. How many lots of 8 L are in 200 L?'
      : v === 208 ? 'That adds the two numbers. Each minute fills 8 L: how many lots of 8 L are in 200 L?'
      : v === 0.04 ? 'That is ' + mx('8 ÷ 200') + ', the wrong way round. It is the 200 L that is split into lots of 8 L.'
      : v === 2.5 || v === 250 ? 'Check the size of your answer by multiplying it by 8. It should make 200.' : '',
    hint: 'Each minute fills 8 L. How many lots of 8 L are in 200 L?',
    win: mx('200 ÷ 8 = 25') + ' minutes. Check: ' + mx('25 × 8 = 200 L') + '.',
    done: pic => pic.update(tankPic(bath('200 L at 8 L each minute', true)))
  })
},

/* 8: dimensions or capacity */ {
  from: VP,
  prompt: 'The label on a washing machine gives its dimensions and the capacity of its drum. Which measurement answers each question?',
  why: () => whyBox(scenePic(washer(9)), 10, [
    'How much space is inside the drum is its capacity: 55 L. Two machines with the same capacity can be different shapes.',
    'Whether the machine fits under a bench depends on its dimensions: its 85 cm height is compared with the 90 cm bench, and its width and depth with the space.'
  ]),
  build(stage, ctl, ctx) {
    makePic(stage, scenePic(washer(13)));
    const qs = ['How much space is there inside the drum?', 'Will it fit under a bench 90 cm high?'], right = [1, 0];
    const pk = makePick(ctl, qs, ['Its dimensions', 'Its capacity'], ctx);
    return {
      check() {
        const wrong = [0, 1].filter(i => pk.picks()[i] !== right[i]);
        if (!wrong.length) return true;
        wrong.forEach(i => pk.mark(i, 'bad'));
        return wrong[0] === 0 ? 'The dimensions say how much room the machine takes up in the laundry. Which measurement is about the space inside the drum?'
          : 'Capacity says how much the drum holds. A machine whose drum holds the right amount can still be too tall for the bench.';
      },
      win: () => 'Capacity says how much the drum holds: 55 L. Dimensions say whether the machine fits: it is 85 cm high, which is less than 90 cm.',
      won() { [0, 1].forEach(i => pk.mark(i, 'good')); pk.lock(); },
      solve() { pk.set(right); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
