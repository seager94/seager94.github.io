// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['right prism', 'cross-section', 'volume', 'composite shape'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="rp-box">' +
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
const whyBox = (pic, width, lines) => '<div class="rp-wy"><div class="rp-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="rp-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
//              fill: 'known' (yellow, the default) or 'other' (purple: a second solid),
//              flat: true gives the ends the same shade as the sides (otherwise the cross-section is a deeper yellow),
//              plain: true draws the solid see-through, with its hidden edges dashed; shade: true then shades its
//              near end (the cross-section),
//              slices: [polygons in space], drawn in blue inside a see-through solid,
//              names: { key: words for a screen reader } for faces that can be tapped }],
//   tap: true makes each face that can be seen a button; sel: the key of the face chosen (blue),
//   lines: [{ p, q }] dashed lines between points in space (a perpendicular height),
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
  const txt = (x, y, anchor, t, cls) => '<text class="rp-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  let s = '', hits = '';
  o.solids.forEach(sol => {
    const fill = sol.fill || 'known';
    const seen = f => vDot(f.n, VIEW) > 1e-6;
    const front = sol.faces.filter(seen), back = sol.faces.filter(f => !seen(f));
    if (sol.plain) {
      back.forEach(f => { s += '<polygon class="rp-hid" points="' + ptsOf(f.pts.map(P)) + '"/>'; });
      (sol.slices || []).forEach(sl => { s += '<polygon class="rp-f q" points="' + ptsOf(sl.map(P)) + '"/>'; });
    }
    front.forEach(f => {
      const pts = ptsOf(f.pts.map(P)), on = o.sel === f.key;
      s += '<polygon class="rp-f ' + (sol.plain ? (sol.shade && f.key === 'end' ? 'known end' : 'plain') : on ? 'q sel' : fill + (f.end && !sol.flat ? ' end' : '')) + '" points="' + pts + '"/>';
      if (live && o.tap) hits += '<polygon class="rp-hit" points="' + pts + '" data-k="' + f.key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + ((sol.names || {})[f.key] || 'A face') + '"/>';
    });
  });
  (o.lines || []).forEach(l => { const p = P(l.p), q = P(l.q); s += '<line class="rp-dash" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; });
  (o.marks || []).forEach(m => {
    // each arm is 9 px long on the page, so a mark on a face that goes back (drawn shorter) is as easy to see as one on the front
    const px = w => Math.hypot(w[0] + DX * w[1], w[2] + DY * w[1]) || 1, du = 9 / k / px(m.u), dv = 9 / k / px(m.v);
    const at = (i, j) => P([0, 1, 2].map(n => m.at[n] + m.u[n] * du * i + m.v[n] * dv * j));
    const a = at(1, 0), b = at(1, 1), c = at(0, 1);
    s += '<path class="rp-ra" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'L' + n1(b[0]) + ' ' + n1(b[1]) + 'L' + n1(c[0]) + ' ' + n1(c[1]) + '"/>';
  });
  (o.labs || []).forEach(l => { const p = P(l.at); s += txt(p[0] + (l.dx || 0), p[1] + (l.dy || 0), l.a || 'middle', l.t); });
  if (o.top) s += txt(pad[3] + sw / 2, pad[0] - 10, 'middle', o.top);
  if (o.cut) {
    const c = o.cut, us = c.poly.map(p => p[0]), vs = c.poly.map(p => p[1]);
    const cx = pad[3] + sw + 34 + c.box[0] * k / 2, cy = pad[0] + 24 + (bodyH - 24) / 2;
    const mu = (Math.min(...us) + Math.max(...us)) / 2, mv = (Math.min(...vs) + Math.max(...vs)) / 2;
    s += txt(cx, pad[0] + 13, 'middle', 'The cut', 'cap') + '<polygon class="rp-f q" points="' + ptsOf(c.poly.map(p => [cx + (p[0] - mu) * k, cy - (p[1] - mv) * k])) + '"/>';
  }
  return '<svg class="rp-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A solid') + '">' + s + hits + '</svg>';
}
const sceneWidth = o => 'width:min(100%,' + (sceneBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + sceneBox(o).W.toFixed(0);
// Any scene as a still picture, as HTML.
const scenePic = o => '<div class="rp-pic" style="' + sceneWidth(o) + '">' + sceneSvg(o, false) + '</div>';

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
const RPC_PAD = [26, 52, 28, 52];
let RPC_ID = 0;
function compBox(o) {
  const all = o.pts.concat((o.dash || []).flatMap(d => [d.a, d.b])), xs = all.map(p => p[0]), ys = all.map(p => p[1]), pad = o.pad || RPC_PAD;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x0, x1, y0, y1, pad, W: pad[3] + (x1 - x0) * o.k + pad[1], H: pad[0] + (y1 - y0) * o.k + pad[2] };
}
function compSvg(o, live) {
  const { x0, x1, y0, y1, pad, W, H } = compBox(o), k = o.k, n = o.pts.length, labs = o.labs || [], at = o.at || {}, dash = o.dash || [];
  const P = p => [pad[3] + (p[0] - x0) * k, pad[0] + (y1 - p[1]) * k];
  const n1 = v => (+v).toFixed(1), q = o.pts.map(P), nxt = i => (i + 1) % n;
  const line = (cls, a, b) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
  const txt = (cls, x, y, anchor, t) => '<text class="rpc-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  // twice the signed area on the page: its sign says which way round the corners go
  const turn = q.reduce((t, a, i) => t + a[0] * q[nxt(i)][1] - q[nxt(i)][0] * a[1], 0) > 0 ? 1 : -1;
  // a label beside the line ab, t of the way along it, on the side of the unit normal (nx, ny)
  const beside = (a, b, t, nx, ny, label, cls) => {
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    return txt(cls, x + nx * 9, y + ny * 9 + (ny > 0.5 ? 14 : ny < -0.5 ? -2 : 6), nx > 0.4 ? 'start' : nx < -0.4 ? 'end' : 'middle', label);
  };
  const normal = (a, b, sign) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); return [sign * (b[1] - a[1]) / len, -sign * (b[0] - a[0]) / len]; };
  const ra = (v, u, w) => '<path class="rpc-ra" d="M' + n1(v[0] + u[0] * 9) + ' ' + n1(v[1] + u[1] * 9) + 'L' + n1(v[0] + (u[0] + w[0]) * 9) + ' ' + n1(v[1] + (u[1] + w[1]) * 9) + 'L' + n1(v[0] + w[0] * 9) + ' ' + n1(v[1] + w[1] * 9) + '"/>';
  const unit = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; };
  const pg = pts => pts.map(p => { const z = P(p); return n1(z[0]) + ',' + n1(z[1]); }).join(' ');
  const id = 'rpc-clip' + (++RPC_ID), poly = pg(o.pts), pieces = o.pieces || [];
  let s = '';
  let rim = '';
  const box4 = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  if (o.around) {
    s += '<rect class="rpc-miss" x="' + n1(pad[3]) + '" y="' + n1(pad[0]) + '" width="' + n1((x1 - x0) * k) + '" height="' + n1((y1 - y0) * k) + '"/>';
    // the sides of the surrounding rectangle, dashed wherever the shape's own outline does not run along them
    box4.forEach((a, i) => {
      const b = box4[(i + 1) % 4], ts = [0, 1].concat(o.pts.filter(p => onSeg(p, a, b)).map(p => Math.hypot(p[0] - a[0], p[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]))).sort((u, v) => u - v);
      const at2 = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      ts.forEach((t, j) => { if (j && t - ts[j - 1] > 1e-6 && !onEdge(o.pts, at2((t + ts[j - 1]) / 2))) rim += line('rpc-dash', P(at2(ts[j - 1])), P(at2(t))); });
    });
  }
  s += '<polygon class="rpc-shape ' + (o.fill || 'known') + '" points="' + poly + '"/>';
  pieces.forEach(pc => { s += '<polygon class="rpc-piece ' + pc.fill + '" points="' + pg(pc.pts) + '"/>'; });
  if (o.cells) {
    s += '<clipPath id="' + id + '"><polygon points="' + poly + '"/></clipPath><g clip-path="url(#' + id + ')">';
    for (let x = Math.ceil(x0); x <= x1; x++) s += line('rpc-gl', P([x, y0]), P([x, y1]));
    for (let y = Math.ceil(y0); y <= y1; y++) s += line('rpc-gl', P([x0, y]), P([x1, y]));
    s += '</g>';
  }
  if (pieces.length) pieces.forEach(pc => { s += '<polygon class="rpc-pline ' + pc.fill + '" points="' + pg(pc.pts) + '"/>'; });
  else if (o.cells) s += '<polygon class="rpc-shape plain" points="' + poly + '"/>';
  s += rim;
  dash.forEach(d => { if (!(rim && onEdge(box4, [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2]))) s += line('rpc-dash', P(d.a), P(d.b)); });
  (o.cuts || []).forEach(c => { s += line('rpc-cut' + (c[2] ? ' ' + c[2] : ''), P(c[0]), P(c[1])); });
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
      s += '<circle class="rpc-dot' + (d.on ? ' on' : '') + '" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + (d.on ? 6.5 : 3.5) + '"/>';
      if (live) s += '<circle class="rpc-dhit" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="' + n1(r) + '" data-i="' + i + '" tabindex="0" role="button" aria-pressed="' + !!d.on + '" aria-label="Point on the outline, ' + (d.p[0] - x0) + ' across and ' + (d.p[1] - y0) + ' up"/>';
    });
  }
  return '<svg class="rpc-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.dots ? 'group' : 'img') + '" aria-label="' + (o.say || 'A composite shape') + '">' + s + '</svg>';
}
const compWidth = o => 'width:min(100%,' + (compBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
// compPic(o): a still, labelled composite shape, as HTML (for bridges, Why? panels and rows of pictures).
const compPic = o => '<div class="rpc-pic" style="' + compWidth(o) + '">' + compSvg(o, false) + '</div>';
// makeComp(host, o): the same picture on a card. update(more) redraws it with changes.
function makeComp(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="rpc-pic" style="' + compWidth(o) + '">' + compSvg(o, false) + '</div>');
  host.append(box);
  return { update(more2) { Object.assign(o, more2); box.innerHTML = compSvg(o, false); } };
}

/* ---------- cutting a shape into pieces ---------- */
/* ---------- cards ---------- */
// A still picture (or a row of pictures) on a card: update(html) swaps it for another.
function makePic(host, html) {
  const box = h('<div class="rp-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}
// A picture with a caption under it; a row of them. The figure takes the picture's own width (a picture sized as a
// share of a figure that is sized by the picture would come out at the browser's default width).
const fig = (pic, cap) => '<figure class="rp-fig" style="' + ((/style="(width:[^;"]*)/.exec(pic) || [])[1] || '') + '">' + pic + (cap ? '<figcaption>' + cap + '</figcaption>' : '') + '</figure>';
const row = (pics, cls) => '<div class="rp-row' + (cls ? ' ' + cls : '') + '">' + pics.join('') + '</div>';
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
  const pick = rows.map(() => null), list = h('<div class="rp-pk"></div>');
  const all = rows.map((q, i) => {
    const r = h('<div class="rp-pk-row"><p>' + q + '</p><div class="rp-opts" role="group" aria-label="' + q + '"></div></div>');
    const btns = opts.map((label, j) => {
      const b = h('<button type="button" class="rp-opt" aria-pressed="false">' + label + '</button>');
      b.onclick = () => { pick[i] = j; paint(i); ctx.touch(pick.every(p => p !== null)); };
      $('.rp-opts', r).append(b);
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

// the pictures, each drawn to scale from its numbers
// 1 and 5: a pool. Its side wall is the cross-section: 12 m long, 1 m deep at the shallow end and 2 m at the deep end.
const POOL_SEC = [[0, 1], [12, 0], [12, 2], [0, 2]];
const POOL1 = { sec: POOL_SEC, len: 5, k: 24, s: 1.1, plain: true, shade: true, pad: [28, 12, 10, 12],
  labs: [{ t: 'shallow end', at: [2.2, 5, 2], dy: -8 }, { t: 'deep end', at: [10.6, 5, 2], dy: -8 }],
  say: 'A swimming pool drawn see-through. The floor slopes down from the shallow end on the left to the deep end on the right. The side wall at the front is shaded' };
const POOL5 = face => ({ sec: POOL_SEC, len: 5, k: 20, pad: [10, padR('5 m', 5, 20), 16, 10],
  labs: [lenLab('5 m', 12, 5)].concat(face ? [{ t: face, at: [6.6, 0, 1.42], dy: 5.5 }] : []),
  say: 'The pool as a solid, 5 metres wide, with its side wall at the front' + (face ? '. The side wall has an area of 18 square metres' : '') });
const POOL_FLAT = { pts: POOL_SEC, k: 20, labs: [null, '2 m', '12 m', '1 m'], dash: [{ a: [0, 1], b: [12, 1] }], marks: [[12, 1, -1, 0, 0, -1]],
  say: 'The side wall, face on: 12 metres long, 1 metre deep at the shallow end and 2 metres deep at the deep end. A dashed line splits it into a rectangle with a triangle under it' };
const POOL_CUT = { pieces: [{ pts: [[0, 1], [12, 1], [12, 2], [0, 2]], fill: 'known' }, { pts: [[0, 1], [12, 0], [12, 1]], fill: 'other' }], dash: [], cuts: [[[0, 1], [12, 1]]] };
// 2: a triangular prism with a slanted side that is not needed
const T2 = { b: 16, h: 6, len: 9, k: 17, s: 1.1, labs: { base: '16 cm', hgt: '6 cm', slant: '10 cm', len: '9 cm' },
  say: 'A triangular prism 9 centimetres long. Its triangular end has a base of 16 centimetres, a perpendicular height of 6 centimetres and slanted sides of 10 centimetres' };
// 3: a block shaped like two steps
const STEPS_SEC = [[0, 0], [9, 0], [9, 2], [4, 2], [4, 7], [0, 7]];
const STEPS = face => ({ sec: STEPS_SEC, len: 5, k: 20, pad: [10, padR('5 cm', 5, 20), 16, 10],
  labs: [lenLab('5 cm', 9, 5)].concat(face ? [{ t: face, at: [4.5, 0, 1], dy: 5.5 }] : []),
  say: 'A block shaped like two steps, 5 centimetres long. Its front is an L shape' + (face ? ' with an area of 38 square centimetres' : '') });
const STEPS_FLAT = { pts: STEPS_SEC, k: 20, labs: ['9 cm', '2 cm', null, null, '4 cm', '7 cm'],
  say: 'The L-shaped cross-section, face on. It is 9 centimetres wide at the bottom and 7 centimetres high on the left. The top is 4 centimetres wide and the right-hand side is 2 centimetres high' };
const STEPS_CUT = { pieces: [{ pts: [[0, 0], [9, 0], [9, 2], [0, 2]], fill: 'known' }, { pts: [[0, 2], [4, 2], [4, 7], [0, 7]], fill: 'other' }], cuts: [[[0, 2], [4, 2]]],
  mids: [['18 cm²', 4.5, 1], ['20 cm²', 2, 4.5]],
  say: 'The L split by a level cut into a rectangle 9 centimetres by 2 centimetres, 18 square centimetres, and a rectangle 4 centimetres by 5 centimetres, 20 square centimetres' };
const stepsRow = (face, cut) => row([fig(prismPic(STEPS(face)), 'The block'), fig(compPic(cut ? more(STEPS_FLAT, STEPS_CUT) : STEPS_FLAT), 'Its cross-section, face on')]);
// 6: a metal bar whose end is a trapezium of area 22 cm²
const BAR = { sec: [[0, 0], [7, 0], [5.5, 4], [1.5, 4]], len: 15, k: 20, pad: [10, padR('15 cm', 15, 20), 26, 10],
  labs: [{ t: '22 cm²', at: [3.5, 0, 1.7], dy: 5.5 }, { t: '7 cm', at: [3.5, 0, 0], dy: 19 }, lenLab('15 cm', 7, 15)],
  say: 'A metal bar 15 centimetres long. Its end is a trapezium 7 centimetres wide at the bottom, with an area of 22 square centimetres' };
// 7: a steel bar with an L-shaped end of area 20 cm²
const LBAR = q => ({ sec: [[0, 0], [6, 0], [6, 2], [2, 2], [2, 6], [0, 6]], len: 14, k: 16, s: 1.1, pad: [28, padR('14 cm', 14, 16), 16, 10], top: 'Volume 280 cm³',
  labs: [{ t: '20 cm²', at: [3, 0, 1], dy: 5.5 }, lenLab(q, 6, 14)],
  say: 'A steel bar with a volume of 280 cubic centimetres. Its end is an L shape with an area of 20 square centimetres. Its length is marked ' + (q === '?' ? 'with a question mark' : q) });
// 8: a triangular prism whose height is found from its volume
const T8 = hgt => ({ b: 10, h: 12, len: 4, k: 15, s: 0.95, top: 'Volume 240 cm³', labs: { base: '10 cm', slant: '13 cm', len: '4 cm' },
  more: hgt ? [{ t: hgt, at: [5, 0, 2], dx: 6, dy: 5.5, a: 'start' }] : [],
  say: 'A triangular prism with a volume of 240 cubic centimetres, 4 centimetres long. Its triangular end has a base of 10 centimetres and slanted sides of 13 centimetres. Its perpendicular height is ' + (!hgt ? 'drawn as a dashed line' : hgt === '?' ? 'marked with a question mark' : hgt) });
// 10: boxes in a carton. Every box is 6 by 5 by 4; the carton is 30 by 20 by 12.
const rect = (l, ht) => [[0, 0], [l, 0], [l, ht], [0, ht]];
const TEA = boxScene({ l: 6, w: 5, ht: 4, k: 8, fill: 'other', labs: { l: '6 cm', w: '5 cm', h: '4 cm' }, say: 'One box of tea: 6 centimetres long, 5 centimetres wide and 4 centimetres high' });
const CARTON = boxScene({ l: 30, w: 20, ht: 12, k: 8, plain: true, labs: { l: '30 cm', w: '20 cm', h: '12 cm' } });
const teaAt = (i, j, n) => ({ faces: moved(prismFaces(rect(6, 4), 5), [6 * i, 5 * j, 4 * n]), fill: 'other', flat: true });
const CARTON1 = more(CARTON, { solids: [teaAt(0, 0, 0)].concat(CARTON.solids),
  say: 'The carton, drawn see-through: 30 centimetres long, 20 centimetres wide and 12 centimetres high. One box of tea sits in a bottom corner' });
// the full carton: the boxes at the back, at the bottom and on the left are drawn first
const packed = () => { const a = []; for (let j = 3; j >= 0; j--) for (let n = 0; n < 3; n++) for (let i = 0; i < 5; i++) a.push(teaAt(i, j, n)); return a; };
const CARTON60 = more(CARTON, { solids: packed().concat(CARTON.solids),
  say: 'The carton full of boxes: 5 along, 4 back and 3 layers high' });
// 11: two cartons of 1440 cm³ and a spaghetti box
const FIT = [
  boxScene({ l: 12, w: 12, ht: 10, k: 4.5, labs: { l: '12 cm', w: '12 cm', h: '10 cm' }, say: 'Carton A: 12 centimetres long, 12 centimetres wide and 10 centimetres high' }),
  boxScene({ l: 30, w: 8, ht: 6, k: 4.5, labs: { l: '30 cm', w: '8 cm', h: '6 cm' }, say: 'Carton B: 30 centimetres long, 8 centimetres wide and 6 centimetres high' }),
  boxScene({ l: 26, w: 7, ht: 4, k: 4.5, fill: 'other', labs: { l: '26 cm', w: '7 cm', h: '4 cm' }, say: 'The spaghetti box: 26 centimetres long, 7 centimetres wide and 4 centimetres high' })];
const FIT_NAMES = ['Carton A', 'Carton B', 'Spaghetti box'];
const CARTON_B = boxScene({ l: 30, w: 8, ht: 6, k: 7, plain: true, labs: { l: '30 cm', w: '8 cm', h: '6 cm' } });
const FITS = more(CARTON_B, { solids: [{ faces: prismFaces(rect(26, 4), 7), fill: 'other', flat: true }].concat(CARTON_B.solids),
  say: 'Carton B, drawn see-through, with the spaghetti box inside it. There is room to spare along every edge' });
// 12: a fridge
const FRIDGE = boxScene({ l: 7, w: 6.5, ht: 17, k: 8, top: 'Capacity 450 L', labs: { l: '70 cm', w: '65 cm', h: '170 cm' },
  say: 'A fridge 70 centimetres wide, 65 centimetres deep and 170 centimetres high. Its label gives a capacity of 450 litres' });
// 13: a garden bed
const BED = hgt => boxScene({ l: 8, w: 3, ht: 0.5, k: 30, labs: { l: '8 m', w: '3 m', h: hgt },
  say: 'A raised garden bed: a low box 8 metres long and 3 metres wide. Its depth is marked ' + hgt });
// 14: a greenhouse. Its end is a rectangle 8 m by 2 m with a triangle 3 m high on top.
const GH_SEC = [[0, 0], [8, 0], [8, 2], [4, 5], [0, 2]];
const GH = face => ({ sec: GH_SEC, len: 6, k: 18, pad: [10, padR('6 m', 6, 18), 16, 10],
  labs: [lenLab('6 m', 8, 6)].concat(face ? [{ t: face, at: [4, 0, 1.6], dy: 5.5 }] : []),
  say: 'A greenhouse 6 metres long. Its end is a rectangle with a triangle on top' + (face ? ', with an area of 28 square metres' : '') });
const GH_FLAT = { pts: GH_SEC, k: 22, labs: ['8 m', '2 m', '5 m', null, null], dash: [{ a: [0, 2], b: [8, 2] }, { a: [4, 2], b: [4, 5], lab: '3 m', t: 0.3 }], marks: [[4, 2, 1, 0, 0, 1]],
  say: 'The end of the greenhouse, face on: a rectangle 8 metres wide and 2 metres high, with a triangle on top. The triangle is 3 metres high, measured along a dashed line at right angles to its base, and its sloping edges are 5 metres long' };
const GH_CUT = { pieces: [{ pts: [[0, 0], [8, 0], [8, 2], [0, 2]], fill: 'known' }, { pts: [[0, 2], [8, 2], [4, 5]], fill: 'other' }] };
// 15: an L-shaped prism for the claims
const L15_SEC = [[0, 0], [7, 0], [7, 3], [2, 3], [2, 8], [0, 8]];
const L15 = { sec: L15_SEC, len: 4, k: 8, pad: [4, 8, 4, 8], say: 'A prism with an L-shaped end' };
const L15_FLAT = { pts: L15_SEC, k: 12, labs: ['7 cm', '3 cm', null, null, '2 cm', '8 cm'], cuts: [[[0, 3], [2, 3]]],
  pieces: [{ pts: [[0, 0], [7, 0], [7, 3], [0, 3]], fill: 'known' }, { pts: [[0, 3], [2, 3], [2, 8], [0, 8]], fill: 'other' }],
  say: 'An L-shaped end, 7 centimetres wide at the bottom and 8 centimetres high on the left, split into a rectangle 7 centimetres by 3 centimetres and a rectangle 2 centimetres by 5 centimetres' };

const cards = [

/* 1 */ {
  prompt: 'This swimming pool has a shallow end and a deep end. Picture slicing the water from the shaded side wall straight across to the other side wall. Which face has the shape of every slice?',
  sub: 'Find that face and you can work out how much water fills the pool.',
  why: () => whyBox(prismPic(more(POOL1, { k: 18, s: 1, shade: false, slices: [0.3, 0.7], labs: [], pad: [8, 8, 8, 8], say: 'The pool with two slices across it, each the same shape as the side wall' })), 15, [
    'Every slice from one side wall to the other is the same shape as the side wall: shallow at one end and deep at the other.',
    'So the side wall is the cross-section of the pool. The floor and the end walls are rectangles, and slices parallel to them change as they move through the water.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, prismPic(POOL1)),
    items: ['The floor', 'The end wall at the deep end', 'The side wall'], right: 2, cls: 'rp-three-c',
    fb: ['The floor is a sloping rectangle. A slice that runs from one side wall to the other cuts down through the water: is each cut a rectangle like the floor?',
      'The end wall is a rectangle. A slice like it, taken nearer the shallow end, would not be as deep. Which slices stay the same?',
      ''],
    win: 'The side wall. Every slice from one side of the pool to the other has its shape, so the pool is a prism and the side wall is its cross-section.'
  })
},

/* 2 */ {
  prompt: 'Four lengths are marked on this triangular prism. What is its volume?',
  why: () => whyBox(scenePic(triPrism(more(T2, { k: 13, s: 1 }))), 16, [
    'The cross-section is the triangle: ' + mx('½ × 16 × 6 = 48 cm²') + '. The 10 cm sides are slanted, so they are not its height.',
    'Volume = area of the cross-section × length: ' + mx('48 × 9 = 432 cm³') + '. Three of the four lengths were needed.'
  ]),
  build: typed({
    draw: stage => makePic(stage, scenePic(triPrism(T2))),
    label: 'Volume =', post: 'cm³', ans: 432,
    fb: v => v === 8640 ? 'That multiplies all four lengths. A volume comes from an area × a length: find the area of the triangle first, and ask which lengths it needs.'
      : v === 864 ? 'That is ' + mx('16 × 6 × 9') + ', the volume of a box. The cross-section is a triangle: what is its area?'
      : v === 720 ? 'That uses the 10 cm slanted side as the height of the triangle. The height meets the base at a right angle.'
      : v === 1440 ? 'That uses the 10 cm slanted side, and it leaves out the half. Start with the area of the triangle: half of base × perpendicular height.'
      : v === 48 ? 'That is the area of the triangle. The prism is 9 cm long.'
      : v === 216 ? 'That halves a second time. The triangle’s area is half of ' + mx('16 × 6') + ', and that is the only half.'
      : v === 57 ? '57 is ' + mx('48 + 9') + '. The area of the cross-section is multiplied by the length.'
      : v === 41 ? 'That adds the four lengths. Find the area of the triangle, then multiply by the length of the prism.' : '',
    hint: 'Find the area of the triangular cross-section first, then multiply by the length. One of the four lengths is not needed.',
    win: 'The triangle is ' + mx('½ × 16 × 6 = 48 cm²') + ', and ' + mx('48 × 9 = 432 cm³') + '. The 10 cm slanted side is not needed.'
  })
},

/* 3 */ {
  prompt: 'This wooden block is a right prism shaped like two steps. Its cross-section is an L, which is a composite shape. What is the area of the cross-section?',
  why: () => whyBox(compPic(more(STEPS_FLAT, STEPS_CUT, { k: 18 })), 15, [
    'Cut the L level with the lower step. The bottom rectangle is ' + mx('9 × 2 = 18 cm²') + '. The part above it is 4 cm wide and ' + mx('7 − 2 = 5 cm') + ' high: ' + mx('4 × 5 = 20 cm²') + '.',
    mx('18 + 20 = 38 cm²') + '. The rectangle around the L is ' + mx('9 × 7 = 63 cm²') + ', but a corner of it is missing.'
  ]),
  build: typed({
    draw: stage => makePic(stage, stepsRow()),
    label: 'Area of the cross-section =', post: 'cm²', ans: 38,
    fb: v => v === 63 ? 'That is ' + mx('9 × 7') + ', the rectangle around the L. A corner of that rectangle is missing. Split the L into two rectangles.'
      : v === 46 ? 'That is ' + mx('9 × 2 + 4 × 7') + ', which counts the bottom left corner twice. Split the L with one cut, so that no part is in both rectangles.'
      : v === 34 ? 'That takes the upper rectangle as 4 cm high. Its height is not labelled: work it out from the 7 cm and 2 cm sides.'
      : v === 504 ? 'That multiplies the four lengths on the L. An area comes from two lengths at right angles: split the L into two rectangles and find each area.'
      : v === 22 ? 'That adds the four lengths on the L. Split the L into two rectangles, find each area, then add the areas.'
      : v === 32 ? 'That is the distance around the L. The area is the space inside it: split the L into two rectangles.'
      : v === 190 || v === 315 ? 'The 5 cm length of the block is not part of the cross-section. This question asks for the area of the L alone.' : '',
    hint: 'Split the L into two rectangles. Work out any side you need that is not labelled, find each area, then add.',
    win: 'Cut level with the lower step: ' + mx('9 × 2 = 18 cm²') + ' and ' + mx('4 × 5 = 20 cm²') + ', so the L is ' + mx('18 + 20 = 38 cm²') + '.',
    done: pic => pic.update(stepsRow('38 cm²', true)),
    recap: 'The L-shaped cross-section has an area of 38 cm².'
  }),
  then: {
    prompt: 'The block is 5 cm long. What is its volume?',
    why: () => whyBox(prismPic(more(STEPS('38 cm²'), { k: 16 })), 14, [
      'Every slice along the block is the same 38 cm² L, so volume = area of the cross-section × length.',
      mx('38 × 5 = 190 cm³') + '. A solid box 9 cm by 7 cm by 5 cm would hold 315 cm³: the missing corner is not part of the block.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Volume =', post: 'cm³', ans: 190,
      fb: v => v === 315 ? 'That is ' + mx('9 × 7 × 5') + ', a solid box with no step cut out of it. The cross-section is the 38 cm² L.'
        : v === 2520 ? 'That multiplies every length on the pictures. The four lengths on the L have already been used to find its area, 38 cm².'
        : v === 43 ? '43 is ' + mx('38 + 5') + '. The area of the cross-section is multiplied by the length.'
        : v === 38 ? 'That is the area of the cross-section. The block is 5 cm long.'
        : v === 95 ? 'A half has been taken. The L is made of rectangles, so nothing is halved.' : '',
      hint: 'Volume = area of the cross-section × length. The cross-section is the 38 cm² L.',
      win: mx('38 × 5 = 190 cm³') + ': the area of the L × the length of the block.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'For every <b>right prism</b>: volume = area of the <b>cross-section</b> × length.',
  sub: 'The cross-section can be any shape. When it is a composite shape, find its area first: split it into rectangles and triangles.',
  show(stage) { stage.append(h('<div class="rp-col">' + prismPic({ sec: STEPS_SEC, len: 5, k: 20, plain: true, slices: [0.2, 0.5, 0.8], say: 'The block of steps, see-through, with three slices along it. Every slice is the same L shape' }) + '<p class="rp-eq">' + mx('38 cm² × 5 cm = 190 cm³') + '</p></div>')); }
},

/* 5 */ {
  prompt: 'The pool is 5 m wide. Its side wall is 12 m long, 1 m deep at the shallow end and 2 m deep at the deep end. What volume of water fills the pool?',
  sub: 'The dashed line splits the side wall into a rectangle and a triangle.',
  why: () => whyBox(compPic(more(POOL_FLAT, POOL_CUT, { k: 16 })), 17, [
    'The side wall is the cross-section. Rectangle: ' + mx('12 × 1 = 12 m²') + '. Triangle: its height is ' + mx('2 − 1 = 1 m') + ', so ' + mx('½ × 12 × 1 = 6 m²') + '. Together: 18 m².',
    'The cross-section stays the same across the 5 m width, so the width is the length of this prism: ' + mx('18 × 5 = 90 m³') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, row([fig(prismPic(POOL5()), 'The water in the pool'), fig(compPic(POOL_FLAT), 'The side wall, face on')])),
    label: 'Volume =', post: 'm³', ans: 90,
    fb: v => v === 120 ? 'That is the volume of a pool 2 m deep from end to end: ' + mx('12 × 2 × 5') + '. This pool slopes up to 1 m at the shallow end, so it holds less. Find the area of the side wall first: the rectangle above the dashed line, and the triangle below it, which is half of base × height.'
      : v === 60 ? 'That is ' + mx('12 × 1 × 5') + ', the water above the dashed line. The wedge under the dashed line holds water too.'
      : v === 30 ? 'That is the wedge of water under the dashed line. The water above the line counts too.'
      : v === 180 ? 'That is too large: even a pool 2 m deep from end to end would hold only ' + mx('12 × 2 × 5 = 120 m³') + '. Find the area of the side wall: the rectangle above the dashed line, plus the triangle below it.'
      : v === 18 ? 'That is the area of the side wall. The pool is 5 m wide.'
      : v === 23 ? '23 is ' + mx('18 + 5') + '. The area of the cross-section is multiplied by the width of the pool.'
      : v === 20 ? 'That adds the four lengths. Find the area of the side wall, then multiply by the width of the pool.' : '',
    hint: 'Find the area of the side wall first: the rectangle above the dashed line, plus the triangle below it. Then multiply by the 5 m width.',
    win: 'The side wall is ' + mx('12 × 1 = 12 m²') + ' plus ' + mx('½ × 12 × 1 = 6 m²') + ', which is 18 m². Then ' + mx('18 × 5 = 90 m³') + '.',
    done: pic => pic.update(row([fig(prismPic(POOL5('18 m²')), 'The water in the pool'), fig(compPic(more(POOL_FLAT, POOL_CUT)), 'The side wall, face on')]))
  })
},

/* 6 */ {
  prompt: 'The end of this metal bar has an area of 22 cm². The end is 7 cm wide at the bottom, and the bar is 15 cm long. What is the volume of the bar?',
  why: () => whyBox(prismPic(more(BAR, { k: 15, pad: [10, padR('15 cm', 15, 15), 26, 10] })), 15, [
    'The end of the bar is its cross-section, and its area is given: 22 cm².',
    'Volume = area of the cross-section × length: ' + mx('22 × 15 = 330 cm³') + '. The 7 cm width is already counted in the 22 cm².'
  ]),
  build: typed({
    draw: stage => makePic(stage, prismPic(BAR)),
    label: 'Volume =', post: 'cm³', ans: 330,
    fb: v => v === 2310 ? 'That multiplies all three numbers. The 22 cm² already measures the whole end of the bar, so one of the numbers is not needed.'
      : v === 154 ? 'That is ' + mx('22 × 7') + '. The 7 cm width is part of the end, and the end’s area is already given. Which number is the length of the bar?'
      : v === 105 ? 'That is ' + mx('7 × 15') + ', the area of the face the bar lies on. Volume = area of the cross-section × length.'
      : v === 165 ? 'A half has been taken. The area of the end is already given, so nothing needs halving.'
      : v === 37 ? '37 is ' + mx('22 + 15') + '. The area of the cross-section is multiplied by the length.' : '',
    hint: 'Volume = area of the cross-section × length. The area of the cross-section is given.',
    win: mx('22 × 15 = 330 cm³') + '. The 7 cm width was not needed: it is already counted in the area of the end.'
  })
},

/* 7 */ {
  prompt: 'This steel bar has a volume of 280 cm³. Its L-shaped cross-section has an area of 20 cm². How long is the bar?',
  why: () => whyBox(prismPic(more(LBAR('14 cm'), { k: 13, s: 1, pad: [28, padR('14 cm', 14, 13), 16, 10] })), 14, [
    'Area of the cross-section × length = volume, so ' + mx('20 × length = 280') + '.',
    'The length is ' + mx('280 ÷ 20 = 14 cm') + '. Check: ' + mx('20 × 14 = 280') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, prismPic(LBAR('?'))),
    label: 'Length =', post: 'cm', ans: 14,
    fb: v => v === 260 ? '260 is ' + mx('280 − 20') + '. The area and the length are multiplied to make the volume, so undo a multiplication.'
      : v === 300 ? '300 is ' + mx('280 + 20') + '. The area and the length are multiplied to make the volume, so undo a multiplication.'
      : v === 5600 ? 'That is ' + mx('280 × 20') + '. Here 280 cm³ is already the volume: 20 × length makes 280.'
      : v === 7 ? 'A half has been taken. Nothing needs halving here: the area of the cross-section is already given.'
      : v === 28 ? 'Something has been doubled. Nothing needs doubling here: the area of the cross-section is already given.' : '',
    hint: '20 × length = 280. Which number times 20 makes 280?',
    win: mx('280 ÷ 20 = 14 cm') + '. Check: ' + mx('20 × 14 = 280') + '.',
    done: pic => pic.update(prismPic(LBAR('14 cm')))
  })
},

/* 8 */ {
  prompt: 'This triangular prism has a volume of 240 cm³ and is 4 cm long. What is the area of its triangular cross-section?',
  why: () => whyBox(scenePic(triPrism(T8())), 12, [
    'Area of the cross-section × length = volume, so ' + mx('area × 4 = 240') + '.',
    'The area is ' + mx('240 ÷ 4 = 60 cm²') + '. Check: ' + mx('60 × 4 = 240') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, scenePic(triPrism(T8()))),
    label: 'Area of the cross-section =', post: 'cm²', ans: 60,
    fb: v => v === 24 ? 'That is ' + mx('240 ÷ 10') + ', which divides by the base of the triangle. Volume = area of the cross-section × length: which number is the length of the prism?'
      : v === 6 ? 'That divides by the length and by the base. Volume = area of the cross-section × length, so one division undoes it.'
      : v === 960 ? 'That is ' + mx('240 × 4') + '. Here 240 cm³ is already the volume: area × 4 makes 240.'
      : v === 236 ? '236 is ' + mx('240 − 4') + '. The area and the length are multiplied to make the volume, so undo a multiplication.'
      : v === 30 ? 'A half has been taken. The question asks for the area of the whole triangle, and that area × 4 makes 240.' : '',
    hint: 'Area × 4 = 240. Which number times 4 makes 240?',
    win: mx('240 ÷ 4 = 60 cm²') + '. Check: ' + mx('60 × 4 = 240') + '.',
    done: pic => pic.update(scenePic(triPrism(T8('?')))),
    recap: 'The triangular cross-section has an area of 60 cm².'
  }),
  then: {
    prompt: 'The triangle has a base of 10 cm. What is its perpendicular height?',
    why: () => whyBox(scenePic(triPrism(T8('12 cm'))), 12, [
      'Half of base × height is the area: ' + mx('½ × 10 × height = 60') + ', so ' + mx('10 × height = 120') + '.',
      'The height is ' + mx('120 ÷ 10 = 12 cm') + '. Check: ' + mx('½ × 10 × 12 = 60') + '. The 13 cm slanted side is longer than the height.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Height of the triangle =', post: 'cm', ans: 12,
      fb: v => v === 6 ? 'That is ' + mx('60 ÷ 10') + '. Check it: ' + mx('½ × 10 × 6') + ' is only 30 cm². The area of a triangle is half of base × height.'
        : v === 13 ? 'That is the slanted side. The perpendicular height meets the base at a right angle: work it out from the area.'
        : v === 120 ? 'That is base × height, twice the area. The base is 10 cm, so there is one more step.'
        : v === 3 ? 'Check it: ' + mx('½ × 10 × 3') + ' is only 15 cm². Half of base × height has to make 60.'
        : v === 50 ? '50 is ' + mx('60 − 10') + '. Half of base × height makes the area, so undo the half and the multiplication.'
        : v === 600 ? 'That is ' + mx('60 × 10') + '. Here 60 cm² is already the area: half of 10 × height makes 60.' : '',
      hint: 'Half of 10 × height makes 60. So what does 10 × height make?',
      win: mx('½ × 10 × 12 = 60') + ', so the height is 12 cm. The 13 cm slanted side was not needed.',
      done: pic => pic.update(scenePic(triPrism(T8('12 cm'))))
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'To work <b>backwards</b>, divide: area of the cross-section = volume ÷ length.',
  sub: 'In the same way, length = volume ÷ area of the cross-section. Multiply to check.',
  show(stage) { stage.append(h('<div class="rp-col">' + scenePic(triPrism(more(T8('12 cm'), { s: 0.85 }))) + '<p class="rp-eq">' + mx('240 ÷ 4 = 60 cm²') + ', and ' + mx('60 × 4 = 240 cm³') + '</p></div>')); }
},

/* 10 */ {
  prompt: 'Boxes of tea are 6 cm long, 5 cm wide and 4 cm high. They are packed into a carton 30 cm long, 20 cm wide and 12 cm high, every box the same way up. How many boxes fill the carton?',
  why: () => whyBox(scenePic(more(CARTON60, { k: 6 })), 17, [
    mx('30 ÷ 6 = 5') + ' boxes along, ' + mx('20 ÷ 5 = 4') + ' rows back and ' + mx('12 ÷ 4 = 3') + ' layers up: ' + mx('5 × 4 × 3 = 60') + ' boxes.',
    'The volumes agree: ' + mx('7200 ÷ 120 = 60') + '. That works only because each edge of the carton is a whole number of box edges.'
  ]),
  build: typed({
    draw: stage => makePic(stage, row([fig(scenePic(TEA), 'One box of tea'), fig(scenePic(CARTON1), 'The carton')])),
    label: 'Number of boxes =', post: '', ans: 60,
    fb: v => v === 20 ? 'That is one layer: 5 boxes along and 4 rows back. How many layers fit under the lid?'
      : v === 12 ? 'That is not every box: 12 is ' + mx('4 × 3') + ', and it is also ' + mx('5 + 4 + 3') + '. Count the boxes in one row, then the rows in one layer, then the layers.'
      : v === 15 ? 'That is one upright wall of boxes: 5 along and 3 up. How many rows fit from the front to the back?'
      : v === 5 ? 'That is one row along the front. How many rows fit from the front to the back, and how many layers?'
      : v === 7200 ? 'That is the volume of the carton in cubic centimetres. The question asks how many boxes.'
      : v === 120 ? 'That is the volume of one box in cubic centimetres. The question asks how many boxes fill the carton.' : '',
    hint: 'How many boxes fit along the 30 cm edge? How many rows fit along the 20 cm edge? How many layers fit up the 12 cm edge?',
    win: mx('30 ÷ 6 = 5') + ' along, ' + mx('20 ÷ 5 = 4') + ' back and ' + mx('12 ÷ 4 = 3') + ' up: ' + mx('5 × 4 × 3 = 60') + ' boxes.',
    done: pic => pic.update(row([fig(scenePic(TEA), 'One box of tea'), fig(scenePic(CARTON60), 'The carton')]))
  })
},

/* 11 */ {
  prompt: 'Carton A and carton B each have a volume of 1440 cm³. A box of spaghetti is 26 cm long, 7 cm wide and 4 cm high. Which carton can hold it?',
  why: () => whyBox(scenePic(FITS), 19, [
    'The spaghetti box fits in carton B: 26 cm is less than 30 cm, 7 cm is less than 8 cm and 4 cm is less than 6 cm.',
    'Carton A has the same volume, but no edge of it is longer than 12 cm. Even from corner to corner it is under 20 cm, so a 26 cm box cannot go in.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, row(FIT.map((o, i) => fig(scenePic(o), FIT_NAMES[i])))),
    items: ['Carton A', 'Carton B', 'Both, because they have the same volume'], right: 1, cls: 'rp-three-c',
    fb: ['Carton A has room for 1440 cm³, but look at its edges. How long is the spaghetti box?',
      '',
      'The two cartons hold the same amount, but they are different shapes. Compare the 26 cm length of the spaghetti box with the edges of each carton.'],
    win: 'Carton B. The spaghetti box is 26 cm long, and only carton B has an edge that long. The same volume does not mean the same shape.'
  })
},

/* 12 */ {
  prompt: 'The label on a new fridge gives its dimensions and its capacity. Which measurement answers each question?',
  why: () => whyBox(scenePic(more(FRIDGE, { k: 6 })), 10, [
    'Whether the fridge fits in a gap depends on its dimensions: its width, depth and height are each compared with the gap.',
    'How much it holds is its capacity, the space inside it. Two fridges with the same capacity can be different shapes.'
  ]),
  build(stage, ctl, ctx) {
    makePic(stage, scenePic(FRIDGE));
    const qs = ['Will it fit in the gap in the kitchen?', 'How much food will it hold?'], right = [0, 1];
    const pk = makePick(ctl, qs, ['Its dimensions', 'Its capacity'], ctx);
    return {
      check() {
        const wrong = [0, 1].filter(i => pk.picks()[i] !== right[i]);
        if (!wrong.length) return true;
        wrong.forEach(i => pk.mark(i, 'bad'));
        return wrong[0] === 0 ? 'Capacity says how much the fridge holds. A fridge that holds the right amount can still be too wide or too tall for the gap.'
          : 'The dimensions say how much room the fridge takes up in the kitchen. Which measurement is about the space inside it?';
      },
      win: () => 'Dimensions say whether it fits: 70 cm wide, 65 cm deep and 170 cm high. Capacity says how much it holds: 450 L.',
      won() { [0, 1].forEach(i => pk.mark(i, 'good')); pk.lock(); },
      solve() { pk.set(right); }
    };
  }
},

/* 13 */ {
  prompt: 'A raised garden bed is 8 m long, 3 m wide and 50 cm deep. How many cubic metres of soil fill it?',
  why: () => whyBox(scenePic(more(BED('0.5 m'), { k: 22 })), 16, [
    'The answer is in cubic metres, so every length has to be in metres: ' + mx('50 cm = 0.5 m') + '.',
    mx('8 × 3 × 0.5 = 12 m³') + '. Multiplying by 50 would give 1200, which is not a number of cubic metres or of cubic centimetres.'
  ]),
  build: typed({
    draw: stage => makePic(stage, scenePic(BED('50 cm'))),
    label: 'Volume =', post: 'm³', ans: 12,
    fb: v => v === 1200 ? 'That is ' + mx('8 × 3 × 50') + ', which mixes metres and centimetres. Write the 50 cm in metres first.'
      : v === 120 ? 'That takes 50 cm as 5 m. There are 100 cm in a metre: what fraction of a metre is 50 cm?'
      : v === 24 ? 'That is ' + mx('8 × 3') + ', the area of the bed in square metres. The bed is 50 cm deep.'
      : v === 61 ? 'That adds the three numbers. Write all three lengths in metres, then multiply them.'
      : v === 1.2 || v === 0.12 ? 'Check the conversion. There are 100 cm in a metre: what is 50 cm in metres?'
      : v === 12000000 ? 'That is the volume in cubic centimetres. The question asks for cubic metres: write every length in metres, then multiply.' : '',
    hint: 'Every length has to be in metres before you multiply. What is 50 cm in metres?',
    win: mx('50 cm = 0.5 m') + ', and ' + mx('8 × 3 × 0.5 = 12 m³') + '.',
    done: pic => pic.update(scenePic(BED('0.5 m')))
  })
},

/* 14 */ {
  prompt: 'The end of this greenhouse is a rectangle with a triangle on top. The greenhouse is 6 m long. What is the volume of air inside it?',
  why: () => whyBox(compPic(more(GH_FLAT, GH_CUT, { k: 16 })), 14, [
    'The end is the cross-section. Rectangle: ' + mx('8 × 2 = 16 m²') + '. Triangle: ' + mx('½ × 8 × 3 = 12 m²') + '. Together: 28 m². The 5 m sloping edges are not needed.',
    'Volume = area of the cross-section × length: ' + mx('28 × 6 = 168 m³') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, row([fig(prismPic(GH()), 'The greenhouse'), fig(compPic(GH_FLAT), 'Its end, face on')])),
    label: 'Volume =', post: 'm³', ans: 168,
    fb: v => v === 240 ? 'That is a box 8 m wide and as high as the top of the roof, ' + mx('2 + 3 = 5 m') + '. The roof part of the end is a triangle: half of base × height.'
      : v === 216 ? 'That uses a 5 m sloping edge as the height of the triangle. The height is the dashed line that meets the base at a right angle.'
      : v === 336 ? 'That uses a 5 m sloping edge as the height of the triangle, and it leaves out the half.'
      : v === 96 ? 'That is the part of the greenhouse with the rectangular end. The space under the roof holds air too.'
      : v === 72 ? 'That is the space under the roof. The part below it, with the rectangular end, counts too.'
      : v === 28 ? 'That is the area of the end. The greenhouse is 6 m long.'
      : v === 34 ? '34 is ' + mx('28 + 6') + '. The area of the cross-section is multiplied by the length.'
      : v === 1440 ? 'That multiplies every length on the pictures. Find the area of the end first: a rectangle plus a triangle. One length is not needed at all.' : '',
    hint: 'Find the area of the end first: the rectangle, plus the triangle on top. Then multiply by the length of the greenhouse.',
    win: 'The end is ' + mx('8 × 2 = 16 m²') + ' plus ' + mx('½ × 8 × 3 = 12 m²') + ', which is 28 m². Then ' + mx('28 × 6 = 168 m³') + '.',
    done: pic => pic.update(row([fig(prismPic(GH('28 m²')), 'The greenhouse'), fig(compPic(more(GH_FLAT, GH_CUT)), 'Its end, face on')]))
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(compPic(L15_FLAT), 12, [
    'For a prism 4 cm long with this end: the L is ' + mx('7 × 3 + 2 × 5 = 31 cm²') + ', so the volume is ' + mx('31 × 4 = 124 cm³') + '. Multiplying all five lengths gives 1344, which is not its volume.',
    'Volume says how much space a box has. Whether an object fits depends on the box’s dimensions: a long, thin box and a cube can have the same volume.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(prismPic(L15)));
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“To find the volume of a prism, multiply all the lengths you are given.”', agree: false,
        hint: 'A triangular prism can have a slanted side marked on it, and an L-shaped end has four lengths or more. Are all of them multiplied?', why: 'Find the area of the cross-section, then multiply by the length. Some lengths may not be needed.' },
      { who: who[1], say: '“A prism with an L-shaped end has volume: area of the L × length.”', agree: true,
        hint: 'Is the L the same shape all the way along the prism?', why: 'The L is the cross-section, so area of the L × length is the volume.' },
      { who: who[2], say: '“Two boxes with the same volume can always hold the same objects.”', agree: false,
        hint: 'Think of a long, thin box and a cube with the same volume. Would a ruler fit in both?', why: 'Volume says how much space. Whether an object fits depends on the dimensions.' }
    ], ctx);
    $('.claims', ctl).classList.add('rp-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right: area of the cross-section × length, whatever the shape of the end. Ava’s rule fails for a triangular prism and for an L-shaped end, and Cam’s boxes can be different shapes.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Any cross-section'], [4, 'Working it out, and back'], [9, 'Packing and fitting']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The volume of a right prism is the area of its cross-section times its length.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + sceneSvg(more(o, { k: 6, pad: [3, 3, 3, 3], labs: [], top: '', say: '' }), false) + '</span>';
  const flat = o => '<span class="art">' + compSvg(more(o, { k: 7, pad: [3, 3, 3, 3], labs: [], mids: [], ra: false, say: '' }), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(prismScene({ sec: STEPS_SEC, len: 5 })) + '<span>Volume of a right prism = area of the cross-section × length.</span></li>' +
    '<li>' + flat(more(STEPS_FLAT, STEPS_CUT)) + '<span>Split a composite cross-section into rectangles and triangles to find its area.</span></li>' +
    '<li>' + art(triPrism({ b: 10, h: 12, len: 4, k: 4 })) + '<span>Working backwards: area of the cross-section = volume ÷ length.</span></li>' +
    '<li><span class="art">' + [boxScene({ l: 12, w: 12, ht: 10 }), boxScene({ l: 30, w: 8, ht: 6 })].map(o => sceneSvg(more(o, { k: 3, pad: [3, 3, 3, 3], labs: [], say: '' }), false)).join('') + '</span><span>Volume says how much space. Dimensions say whether something fits.</span></li></ul>'));
}
