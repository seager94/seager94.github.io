// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['right prism', 'cross-section', 'volume'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="vp-box">' +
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
const whyBox = (pic, width, lines) => '<div class="vp-wy"><div class="vp-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="vp-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vMid = pts => pts.reduce((c, p) => [c[0] + p[0] / pts.length, c[1] + p[1] / pts.length, c[2] + p[2] / pts.length], [0, 0, 0]);
const textW = t => String(t).length * 8.5;

// The faces of a right prism. sec is its cross-section, a convex polygon as [across, up] pairs, and len is its
// length. The cross-section faces the front and the length runs back; with stand, the cross-section lies flat
// ([across, back] pairs) and the length runs up. Keys: 'end' (the near or bottom end), 'end2', 'side0', 'side1', ...
// (side i joins corner i of the cross-section to the next corner).
function prismFaces(sec, len, stand) {
  const at = (p, t) => stand ? [p[0], p[1], t] : [p[0], t, p[1]];
  const faces = [{ key: 'end', end: true, pts: sec.map(p => at(p, 0)) }, { key: 'end2', end: true, pts: sec.map(p => at(p, len)) }];
  sec.forEach((p, i) => { const q = sec[(i + 1) % sec.length]; faces.push({ key: 'side' + i, pts: [at(p, 0), at(q, 0), at(q, len), at(p, len)] }); });
  return faces;
}
// One slice of a prism, t of the way along (0 to 1), as a polygon in space.
const prismSlice = (sec, len, t, stand) => sec.map(p => stand ? [p[0], p[1], t * len] : [p[0], t * len, p[1]]);
// The faces of a square pyramid standing on its base (side by side, ht high), and one level slice of it.
function pyramidFaces(side, ht) {
  const b = [[0, 0, 0], [side, 0, 0], [side, side, 0], [0, side, 0]], top = [side / 2, side / 2, ht];
  return [{ key: 'base', pts: b }].concat(b.map((p, i) => ({ key: 'side' + i, pts: [p, b[(i + 1) % 4], top] })));
}
const pyramidSlice = (side, ht, t) => { const m = side * t / 2, n = side - m; return [[m, m, t * ht], [n, m, t * ht], [n, n, t * ht], [m, n, t * ht]]; };

// A picture of one or more solids. o: { k: pixels to a unit,
//   solids: [{ faces (from prismFaces or pyramidFaces), or cone: { r, ht } (a cone standing on its base),
//              fill: 'known' (yellow, the default) or 'other' (purple: a second solid),
//              flat: true gives the ends the same shade as the sides (otherwise the cross-section is a deeper yellow),
//              plain: true draws the solid see-through, with its hidden edges dashed,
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
const conePts = c => { const a = []; for (let i = 0; i < 48; i++) { const th = i / 48 * 2 * Math.PI; a.push([c.r + c.r * Math.cos(th), c.r + c.r * Math.sin(th), 0]); } return a; };
function sceneBox(o) {
  const k = o.k, pad = o.pad || [10, 10, 10, 10];
  const raw = p => [(p[0] + DX * p[1]) * k, -(p[2] + DY * p[1]) * k];
  const all = [];
  o.solids.forEach(s => { if (s.cone) conePts(s.cone).concat([[s.cone.r, s.cone.r, s.cone.ht]]).forEach(p => all.push(raw(p))); else s.faces.forEach(f => f.pts.forEach(p => all.push(raw(p)))); });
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
  const txt = (x, y, anchor, t, cls) => '<text class="vp-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  let s = '', hits = '';
  o.solids.forEach(sol => {
    const fill = sol.fill || 'known';
    if (sol.cone) {
      // the outline of a cone: the hull of its base circle and its top, found by walking round the points
      const pts = conePts(sol.cone).concat([[sol.cone.r, sol.cone.r, sol.cone.ht]]).map(P).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const half = list => { const hull = []; list.forEach(p => { while (hull.length > 1 && turn(hull[hull.length - 2], hull[hull.length - 1], p) <= 0) hull.pop(); hull.push(p); }); hull.pop(); return hull; };
      s += '<polygon class="vp-f ' + fill + '" points="' + ptsOf(half(pts).concat(half(pts.slice().reverse()))) + '"/>';
      return;
    }
    const centre = vMid([].concat(...sol.faces.map(f => f.pts)));
    const seen = f => { let n = vCross(vSub(f.pts[1], f.pts[0]), vSub(f.pts[2], f.pts[0])); if (vDot(n, vSub(vMid(f.pts), centre)) < 0) n = n.map(v => -v); return vDot(n, VIEW) > 1e-6; };
    const front = sol.faces.filter(seen), back = sol.faces.filter(f => !seen(f));
    if (sol.plain) {
      back.forEach(f => { s += '<polygon class="vp-hid" points="' + ptsOf(f.pts.map(P)) + '"/>'; });
      (sol.slices || []).forEach(sl => { s += '<polygon class="vp-f q" points="' + ptsOf(sl.map(P)) + '"/>'; });
    }
    front.forEach(f => {
      const pts = ptsOf(f.pts.map(P)), on = o.sel === f.key;
      s += '<polygon class="vp-f ' + (sol.plain ? 'plain' : on ? 'q sel' : fill + (f.end && !sol.flat ? ' end' : '')) + '" points="' + pts + '"/>';
      if (live && o.tap) hits += '<polygon class="vp-hit" points="' + pts + '" data-k="' + f.key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + ((sol.names || {})[f.key] || 'A face') + '"/>';
    });
  });
  (o.lines || []).forEach(l => { const p = P(l.p), q = P(l.q); s += '<line class="vp-dash" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; });
  (o.marks || []).forEach(m => {
    // each arm is 9 px long on the page, so a mark on a face that goes back (drawn shorter) is as easy to see as one on the front
    const px = w => Math.hypot(w[0] + DX * w[1], w[2] + DY * w[1]) || 1, du = 9 / k / px(m.u), dv = 9 / k / px(m.v);
    const at = (i, j) => P([0, 1, 2].map(n => m.at[n] + m.u[n] * du * i + m.v[n] * dv * j));
    const a = at(1, 0), b = at(1, 1), c = at(0, 1);
    s += '<path class="vp-ra" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'L' + n1(b[0]) + ' ' + n1(b[1]) + 'L' + n1(c[0]) + ' ' + n1(c[1]) + '"/>';
  });
  (o.labs || []).forEach(l => { const p = P(l.at); s += txt(p[0] + (l.dx || 0), p[1] + (l.dy || 0), l.a || 'middle', l.t); });
  if (o.top) s += txt(pad[3] + sw / 2, pad[0] - 10, 'middle', o.top);
  if (o.cut) {
    const c = o.cut, us = c.poly.map(p => p[0]), vs = c.poly.map(p => p[1]);
    const cx = pad[3] + sw + 34 + c.box[0] * k / 2, cy = pad[0] + 24 + (bodyH - 24) / 2;
    const mu = (Math.min(...us) + Math.max(...us)) / 2, mv = (Math.min(...vs) + Math.max(...vs)) / 2;
    s += txt(cx, pad[0] + 13, 'middle', 'The cut', 'cap') + '<polygon class="vp-f q" points="' + ptsOf(c.poly.map(p => [cx + (p[0] - mu) * k, cy - (p[1] - mv) * k])) + '"/>';
  }
  return '<svg class="vp-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A solid') + '">' + s + hits + '</svg>';
}
const sceneWidth = o => 'width:min(100%,' + (sceneBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + sceneBox(o).W.toFixed(0);
// Any scene as a still picture, as HTML.
const scenePic = o => '<div class="vp-pic" style="' + sceneWidth(o) + '">' + sceneSvg(o, false) + '</div>';

// A right prism as a scene, from its cross-section and its length.
// o: { sec: the cross-section, a convex polygon as [across, up] pairs; len; stand: true stands it on its end;
//      fill, flat, plain, slices: [how far along, 0 to 1] (see sceneSvg); and k, tap, sel, lines, marks, labs, top,
//      pad, s, say as for sceneSvg }
const prismScene = o => more(o, { solids: [{ faces: prismFaces(o.sec, o.len, o.stand), fill: o.fill, flat: o.flat, plain: o.plain, names: o.names,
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

// A picture on a card that can be redrawn. With o.tap the student taps a face: sel() is its key.
// update(more) changes the picture, set(key) chooses a face, mark('bad' or 'good') colours the choice, lock() ends tapping.
function makeScene(host, o, onchange) {
  const box = h('<div class="vp-pic" style="' + sceneWidth(o) + '"></div>');
  let locked = false;
  const draw = focus => {
    box.setAttribute('style', sceneWidth(o)); box.innerHTML = sceneSvg(o, !locked);
    if (focus) { const el = box.querySelector('.vp-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  };
  const tap = (key, byKey) => { if (locked || !key) return; o = more(o, { sel: key }); box.classList.remove('bad', 'good'); draw(byKey ? key : null); if (onchange) onchange(); };
  box.addEventListener('click', e => { const el = e.target.closest('.vp-hit'); if (el) tap(el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.vp-hit');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); tap(el.dataset.k, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel || null,
    set(key) { o = more(o, { sel: key }); draw(); },
    update(more2) { o = more(o, more2); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// A slider that moves a slice along a see-through solid and shows the shape of the cut beside it, face on.
// o: { kind: 'prism' with sec and len (the cut is the same all the way along), or 'pyramid' with side and ht (a
//      square pyramid: the cut is a square that shrinks towards the top), k, name: a label above the picture,
//      at: where the slice starts (0 to 1), pad, s, say }
// The slider only moves the slice, so it does not turn Check on. at() is how far along the slice is.
function makeSlice(host, o, ctx) {
  const pyr = o.kind === 'pyramid', lo = 0.08, hi = pyr ? 0.85 : 0.92;
  let t = o.at == null ? 0.3 : o.at;
  const scene = () => {
    const faces = pyr ? pyramidFaces(o.side, o.ht) : prismFaces(o.sec, o.len);
    const slice = pyr ? pyramidSlice(o.side, o.ht, t) : prismSlice(o.sec, o.len, t);
    const us = pyr ? [0, o.side] : o.sec.map(p => p[0]), vs = pyr ? [0, o.side] : o.sec.map(p => p[1]);
    const side = o.side * (1 - t), flat = pyr ? [[0, 0], [side, 0], [side, side], [0, side]] : o.sec;
    return { k: o.k, s: o.s, pad: o.pad || [28, 8, 8, 8], top: o.name, say: o.say, solids: [{ faces, plain: true, slices: [slice] }],
      cut: { poly: flat, box: [Math.max(...us) - Math.min(...us), Math.max(...vs) - Math.min(...vs)] } };
  };
  const wrap = h('<div class="vp-slice"><div class="vp-pic" style="' + sceneWidth(scene()) + '"></div><div class="slider vp-sl"><span class="end">' + (pyr ? 'Bottom' : 'Front') + '</span>' +
    '<input type="range" min="0" max="100" step="1" aria-label="Move the slice through ' + (o.name || 'the solid') + '"><span class="end">' + (pyr ? 'Top' : 'Back') + '</span></div></div>');
  const pic = $('.vp-pic', wrap), inp = $('input', wrap);
  const place = v => { t = lo + (hi - lo) * v / 100; inp.value = v; inp.style.setProperty('--fill', v + '%'); pic.innerHTML = sceneSvg(scene(), false); };
  inp.addEventListener('input', () => place(+inp.value));
  place(Math.round((t - lo) / (hi - lo) * 100));
  host.append(wrap);
  return { at: () => t, set: v => place(v), lock() { inp.disabled = true; } };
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
const row = pics => '<div class="vp-row">' + pics.join('') + '</div>';

// the pictures, each drawn to scale from its numbers
const WEDGES = q => ({ k: 26, s: 1.2, pad: [28, 10, 10, 10], top: 'Whole box: 96 cm³',
  solids: [{ faces: prismFaces([[0, 0], [8, 0], [8, 4]], 3), flat: true }, { faces: prismFaces([[0, 0], [8, 4], [0, 4]], 3), fill: 'other', flat: true }],
  labs: [{ t: q, at: [5.6, 0, 1.2], dy: 5.5 }],
  say: 'A box with a volume of 96 cubic centimetres, cut along a diagonal of its front into two matching wedges, one yellow and one purple' });
const RAMP = { sec: [[0, 0], [8, 0], [8, 3]], len: 5, k: 30, s: 1.2, flat: true,
  names: { end: 'The triangle at the front', side1: 'The upright rectangle at the right-hand end', side2: 'The sloping rectangle on top' },
  say: 'A ramp: a prism with a right-angled triangle at the front, an upright rectangle at its right-hand end and a sloping rectangle on top' };
const SLICES = [
  { kind: 'prism', sec: [[0, 0], [4, 0], [4, 3], [0, 3]], len: 8, k: 17, name: 'Solid A', at: 0.3, say: 'Solid A: a rectangular box, see-through, with a slice across it. The shape of the cut is shown beside it' },
  { kind: 'pyramid', side: 4, ht: 5, k: 17, name: 'Solid B', at: 0.25, say: 'Solid B: a pyramid with a square base, see-through, with a level slice through it. The shape of the cut is shown beside it' },
  { kind: 'prism', sec: [[0, 0], [4, 0], [2, 3]], len: 8, k: 17, name: 'Solid C', at: 0.3, say: 'Solid C: a prism with a triangle at each end, see-through, with a slice across it. The shape of the cut is shown beside it' }];
const CUTS = ['Always the same triangle', 'Always the same rectangle', 'Squares that change size'], CUT_ANS = [1, 2, 0];
const T4 = { b: 4, h: 3, len: 8, k: 28, plain: true, hgt: false, slices: [0.2, 0.5, 0.8], say: 'A see-through triangular prism with three slices along it. Every slice is the same triangle' };
const T5 = { b: 10, h: 7, len: 6, k: 20, s: 1.2, labs: { base: '10 cm', hgt: '7 cm' },
  say: 'A triangular prism. Its triangular end has a base of 10 centimetres and a perpendicular height of 7 centimetres' };
const T5B = { labs: { base: '10 cm', hgt: '7 cm', len: '6 cm', face: '35 cm²' },
  say: 'The triangular prism. Its triangular end has an area of 35 square centimetres and the prism is 6 centimetres long' };
const T6 = { b: 6, h: 4, len: 11, k: 28, s: 1.2, labs: { base: '6 cm', hgt: '4 cm', slant: '5 cm', len: '11 cm' },
  say: 'A triangular prism 11 centimetres long. Its triangular end has a base of 6 centimetres, a perpendicular height of 4 centimetres and slanted sides of 5 centimetres' };
const T7 = { sec: [[0, 0], [6, 0], [6, 8]], len: 9, stand: true, k: 17, s: 1.2, pad: [10, 44, 26, 46],
  marks: [{ at: [6, 0, 9], u: [-1, 0, 0], v: [0, 1, 0] }],
  labs: [{ t: '6 cm', at: [3, 0, 0], dy: 19 }, { t: '8 cm', at: [6, 4, 0], dx: 8, dy: 15, a: 'start' }, { t: '9 cm', at: [0, 0, 4.5], dx: -8, dy: 5.5, a: 'end' }],
  say: 'A prism standing on a triangular end. The triangle on top has a right angle between sides of 6 centimetres and 8 centimetres. The prism is 9 centimetres high' };
const T8 = { b: 8, h: 3, len: 6, k: 30, s: 1.2, labs: { base: '8 m', hgt: '3 m', slant: '5 m' },
  say: 'A tent shaped as a triangular prism. Its triangular front is 8 metres wide and 3 metres high, with slanted sides of 5 metres' };
const T8B = { labs: { base: '8 m', hgt: '3 m', slant: '5 m', len: '6 m', face: '12 m²' },
  say: 'The tent. Its triangular front has an area of 12 square metres and the tent is 6 metres long' };
const SHED = { sec: [[0, 0], [4, 0], [4, 3], [2, 4], [0, 3]], len: 6, k: 34, s: 1.2, pad: [10, 40, 16, 10],
  labs: [{ t: '14 m²', at: [2, 0, 1.6], dy: 5.5 }, { t: '6 m', at: [4, 3, 0], dx: 8, dy: 15, a: 'start' }],
  say: 'A shed. Its end is a rectangle with a low triangle on top, with an area of 14 square metres. The shed is 6 metres long' };
const TRAP = q => ({ sec: [[0, 0], [6, 0], [5, 5], [1, 5]], len: 6, k: 26, s: 1.2, pad: [28, 40, 16, 10], top: 'Volume 150 cm³',
  labs: [{ t: '25 cm²', at: [3, 0, 2.3], dy: 5.5 }, { t: q, at: [6, 3, 0], dx: 9, dy: 15, a: 'start' }],
  say: 'A prism with a volume of 150 cubic centimetres. Its end is a trapezium with an area of 25 square centimetres. Its length is marked ' + (q === '?' ? 'with a question mark' : q) });
const PAIR = [boxScene({ l: 8, w: 7, ht: 5, k: 16, s: 1.2, labs: { l: '8 cm', w: '7 cm', h: '5 cm' }, say: 'A box with a base of 8 centimetres, a height of 5 centimetres and a length of 7 centimetres' }),
  triPrism({ b: 8, h: 5, len: 7, k: 16, s: 1.2, fill: 'other', labs: { base: '8 cm', hgt: '5 cm', len: '7 cm' }, say: 'A triangular prism with a base of 8 centimetres, a perpendicular height of 5 centimetres and a length of 7 centimetres' })];
const hexagon = r => [0, 1, 2, 3, 4, 5].map(i => [r + r * Math.cos(i * Math.PI / 3), r * Math.sin(Math.PI / 3) + r * Math.sin(i * Math.PI / 3)]);
const KINDS = ['Triangular prism', 'Square pyramid', 'Cube', 'Cone', 'Hexagonal prism'];
const FIVE = [
  { solids: [{ faces: prismFaces([[0, 0], [4, 0], [2, 3]], 6) }] },
  { solids: [{ faces: pyramidFaces(4, 4) }] },
  { solids: [{ faces: prismFaces([[0, 0], [3, 0], [3, 3], [0, 3]], 3) }] },
  { solids: [{ cone: { r: 2, ht: 4 } }] },
  { solids: [{ faces: prismFaces(hexagon(2), 6) }] }].map((o, i) => more(o, { k: 17, pad: [8, 6, 6, 6], say: 'A ' + KINDS[i].toLowerCase() }));
const T14 = { b: 4, h: 3, len: 5, down: true, k: 38, s: 1.2, labs: { base: '4 m', hgt: '3 m', len: '5 m' },
  say: 'A water trough: a triangular prism with its point down. Its triangular end is 4 metres wide and 3 metres deep, and the trough is 5 metres long' };
const T15 = { b: 12, h: 8, len: 5, k: 8, s: 1, labs: { base: '12 cm', hgt: '8 cm', slant: '10 cm', len: '5 cm' },
  say: 'A triangular prism 5 centimetres long. Its triangular end has a base of 12 centimetres, a perpendicular height of 8 centimetres and slanted sides of 10 centimetres' };

const cards = [

/* 1 */ {
  prompt: 'A box with a volume of 96 cm³ is cut along a diagonal into two matching wedges. What is the volume of one wedge?',
  sub: 'Ramps, tents, roofs and troughs are not rectangular boxes, but their volumes are found in much the same way.',
  why: () => whyBox(scenePic(more(WEDGES('48 cm³'), { s: 1 })), 15, [
    'The two wedges are identical and together they fill the box, so each is half of it: ' + mx('96 ÷ 2 = 48 cm³') + '.',
    'The front of each wedge is a triangle, half of the box’s rectangular front. Half the front and the same length: half the volume.'
  ]),
  build: typed({
    draw: stage => makeScene(stage, WEDGES('?')),
    label: 'Volume of one wedge =', post: 'cm³', ans: 48,
    fb: v => v === 96 ? 'That is the whole box. The cut makes two matching wedges.'
      : v === 192 ? 'That is double the box. A wedge is part of the box, so it holds less than 96 cm³.'
      : v === 32 ? 'That is a third of the box. How many matching wedges does the cut make?' : '',
    hint: 'The two wedges match exactly, and together they make the box. What fraction of the box is each one?',
    win: 'Half of 96 cm³ is 48 cm³. Each wedge is a prism with a triangle at each end, and it holds half as much as the box.',
    done: pic => pic.update(WEDGES('48 cm³'))
  })
},

/* 2 */ {
  prompt: 'This ramp is lying on one of its rectangular faces. Tap the face that is its cross-section: the shape of every slice from the front to the back.',
  sub: 'Picture slicing it like a loaf of bread.',
  why: () => whyBox(prismPic(more(RAMP, { k: 24, s: 1, flat: false, plain: true, slices: [0.33, 0.67] })), 15, [
    'Slice the ramp anywhere from front to back and the cut is the same right-angled triangle as the front face.',
    'The rectangles are its side faces. A slice parallel to the sloping rectangle would get smaller as it moved down, so that face is not the cross-section.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeScene(stage, more(prismScene(RAMP), { tap: true }), () => ctx.touch(true));
    return {
      check() {
        const s = pic.sel();
        if (s === 'end') return true;
        pic.mark('bad');
        if (s === 'side2') return 'That sloping face is a rectangle. Slice the ramp like a loaf, from the front to the back: is each cut a rectangle like that one?';
        return 'That upright face is a rectangle at one side of the ramp. Slice the ramp like a loaf, from the front to the back: is each cut a rectangle like that one?';
      },
      win: () => 'The triangle. Slice the ramp anywhere from front to back and the cut is this same triangle. The rectangles are its side faces.',
      won() { pic.mark('good'); pic.lock(); },
      solve() { pic.set('end'); pic.mark(''); }
    };
  }
},

/* 3 */ {
  prompt: 'Move each slider to slice the solid from one end to the other. Then choose what the cuts look like for each solid.',
  why: () => whyBox(row([prismPic({ sec: SLICES[0].sec, len: 8, k: 13, plain: true, slices: [0.25, 0.75], say: 'Solid A with two slices, both the same rectangle' }),
    scenePic({ k: 13, say: 'Solid B with two slices, a large square low down and a small square high up', solids: [{ faces: pyramidFaces(4, 5), plain: true, slices: [pyramidSlice(4, 5, 0.2), pyramidSlice(4, 5, 0.65)] }] }),
    prismPic({ sec: SLICES[2].sec, len: 8, k: 13, plain: true, slices: [0.25, 0.75], say: 'Solid C with two slices, both the same triangle' })]), 21, [
    'Every slice of solid A is the same rectangle, and every slice of solid C is the same triangle. Solids like these are prisms.',
    'Solid B is a pyramid. Its slices are squares, but they shrink towards the top, so the cut is not the same all the way along.'
  ]),
  build(stage, ctl, ctx) {
    const grid = h('<div class="vp-three"></div>');
    const pick = [null, null, null], cols = [];
    SLICES.forEach((o, i) => {
      const col = h('<div class="vp-solid"></div>');
      const sl = makeSlice(col, o, ctx);
      const opts = h('<div class="vp-opts" role="group" aria-label="The cuts through ' + o.name + '"></div>');
      const btns = CUTS.map((label, j) => {
        const b = h('<button type="button" class="vp-opt" aria-pressed="false">' + label + '</button>');
        b.onclick = () => { pick[i] = j; paint(i); ctx.touch(pick.every(p => p !== null)); };
        opts.append(b);
        return b;
      });
      col.append(opts); grid.append(col); cols.push({ sl, btns });
    });
    function paint(i) { cols[i].btns.forEach((b, j) => { b.setAttribute('aria-pressed', pick[i] === j); b.classList.remove('bad', 'good'); }); }
    stage.append(grid);
    return {
      check() {
        const wrong = [0, 1, 2].filter(i => pick[i] !== CUT_ANS[i]);
        if (!wrong.length) return true;
        wrong.forEach(i => cols[i].btns[pick[i]].classList.add('bad'));
        const i = wrong.includes(1) ? 1 : wrong[0], name = SLICES[i].name.replace('Solid', 'solid');
        if (i === 1) return 'Move the slider for solid B all the way from the bottom to the top, and watch the cut. Does it stay the same size?';
        if (pick[i] === 2) return 'Move the slider for ' + name + ' from the front to the back, and watch the cut. Does it change at all?';
        return 'The cut through ' + name + ' does stay the same. Look at its shape: how many sides does it have?';
      },
      win: () => 'Solid A: always the same rectangle. Solid C: always the same triangle. Solid B is a pyramid, and its square slices shrink towards the top.',
      won() { cols.forEach((c, i) => { c.btns[CUT_ANS[i]].classList.add('good'); c.btns.forEach(b => { b.disabled = true; }); }); },
      solve() { CUT_ANS.forEach((j, i) => { pick[i] = j; paint(i); }); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>right prism</b> has the same <b>cross-section</b> all the way along.',
  sub: 'Every slice holds the same amount, so volume = area of the cross-section × length. A box is a prism too: its cross-section is a rectangle.',
  show(stage) { stage.append(h(scenePic(triPrism(T4)))); }
},

/* 5 */ {
  prompt: 'The triangular end of this prism has a base of 10 cm and a perpendicular height of 7 cm. What is the area of the triangle?',
  why: () => whyBox(scenePic(triPrism(more(T5, { k: 15, s: 1 }))), 13, [
    'Area of a triangle = half of base × perpendicular height.',
    mx('½ × 10 × 7 = 35 cm²') + '.'
  ]),
  build: typed({
    draw: stage => makeScene(stage, triPrism(T5)),
    label: 'Area of the triangle =', post: 'cm²', ans: 35,
    fb: v => v === 70 ? 'That is base × height, the area of a rectangle drawn around the triangle. What fraction of that rectangle is the triangle?'
      : v === 17 ? '17 is ' + mx('10 + 7') + '. The area of a triangle is half of base × perpendicular height.' : '',
    hint: 'Area of a triangle = half of base × perpendicular height.',
    win: mx('½ × 10 × 7 = 35 cm²') + '.',
    done: pic => pic.update(triPrism(more(T5, T5B))),
    recap: 'The triangular cross-section has an area of 35 cm².'
  }),
  then: {
    prompt: 'The prism is 6 cm long. What is its volume?',
    why: () => whyBox(scenePic(triPrism(more(T5, more(T5B, { k: 15, s: 1 })))), 14, [
      'Every slice along the prism is the same 35 cm² triangle, so volume = area of the cross-section × length.',
      mx('35 × 6 = 210 cm³') + '. A box 10 cm by 7 cm by 6 cm would hold twice as much, 420 cm³.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Volume =', post: 'cm³', ans: 210,
      fb: v => v === 420 ? 'That is ' + mx('10 × 7 × 6') + ', the volume of a box. The cross-section here is the triangle, 35 cm².'
        : v === 41 ? '41 is ' + mx('35 + 6') + '. The area of the cross-section is multiplied by the length.'
        : v === 35 ? 'That is the area of the cross-section. The prism is 6 cm long.'
        : v === 105 ? 'That halves a second time. The 35 cm² is already half of ' + mx('10 × 7') + '.' : '',
      hint: 'Volume = area of the cross-section × length. The cross-section is the 35 cm² triangle.',
      win: mx('35 × 6 = 210 cm³') + ': the area of the cross-section × the length.'
    })
  }
},

/* 6 */ {
  prompt: 'Four lengths are marked on this triangular prism. What is its volume?',
  why: () => whyBox(scenePic(triPrism(more(T6, { k: 20, s: 1 }))), 16, [
    'The cross-section is the triangle: ' + mx('½ × 6 × 4 = 12 cm²') + '. The 5 cm sides are slanted, so they are not its height.',
    'Volume = area of the cross-section × length: ' + mx('12 × 11 = 132 cm³') + '. Without the half you get 264 cm³, the box around it.'
  ]),
  build: typed({
    draw: stage => makeScene(stage, triPrism(T6)),
    label: 'Volume =', post: 'cm³', ans: 132,
    fb: v => v === 264 ? 'That is ' + mx('6 × 4 × 11') + ', the volume of a box. The cross-section is a triangle: what is its area?'
      : v === 165 ? 'That uses the 5 cm slanted side as the height of the triangle. The height meets the base at a right angle.'
      : v === 330 ? 'That uses the 5 cm slanted side, and it leaves out the half. Start with the area of the triangle: half of base × perpendicular height.'
      : v === 12 ? 'That is the area of the triangle. The prism is 11 cm long.'
      : v === 66 ? 'That halves a second time. The triangle’s area is half of ' + mx('6 × 4') + ', and that is the only half.'
      : v === 23 ? '23 is ' + mx('12 + 11') + '. The area of the cross-section is multiplied by the length.'
      : v === 26 ? 'That adds the four lengths. Find the area of the triangle, then multiply by the length of the prism.' : '',
    hint: 'Find the area of the triangular cross-section first, then multiply by the length. One of the four lengths is not needed.',
    win: 'The triangle is ' + mx('½ × 6 × 4 = 12 cm²') + ', and ' + mx('12 × 11 = 132 cm³') + '. The 5 cm slanted side is not needed.'
  })
},

/* 7 */ {
  prompt: 'This prism stands on a triangular end. The triangle has a right angle between its 6 cm and 8 cm sides, and the prism is 9 cm high. What is its volume?',
  why: () => whyBox(prismPic(more(T7, { k: 13, s: 1 })), 12, [
    'The cross-section is the triangle on top: ' + mx('½ × 6 × 8 = 24 cm²') + '. Its base and height are the two sides about the right angle.',
    'The prism’s length runs upwards here: ' + mx('24 × 9 = 216 cm³') + '.'
  ]),
  build: typed({
    draw: stage => makeScene(stage, prismScene(T7)),
    label: 'Volume =', post: 'cm³', ans: 216,
    fb: v => v === 432 ? 'That is ' + mx('6 × 8 × 9') + ', the volume of a box. Look at the top: the cross-section is a triangle.'
      : v === 27 || v === 36 ? 'That uses the 9 cm height of the prism as the height of the triangle. The triangle is the top face: its base and height are the 6 cm and 8 cm sides.'
      : v === 24 ? 'That is the area of the triangle. The prism is 9 cm high.'
      : v === 48 ? 'That is ' + mx('6 × 8') + '. The top is a triangle, so its area is half of that. Then the 9 cm height is still to use.'
      : v === 54 || v === 72 ? 'That is the area of one of the rectangular faces. The cross-section is the triangle on top: find its area first.'
      : v === 33 ? '33 is ' + mx('24 + 9') + '. The area of the cross-section is multiplied by the height of the prism.'
      : v === 23 ? 'That adds the three lengths. Find the area of the triangle, then multiply by the height of the prism.' : '',
    hint: 'The cross-section is the triangle on top. Find its area, then multiply by the height of the prism.',
    win: 'The triangle is ' + mx('½ × 6 × 8 = 24 cm²') + ', and ' + mx('24 × 9 = 216 cm³') + '. Here the length of the prism runs upwards.'
  })
},

/* 8 */ {
  prompt: 'A tent is a triangular prism. Its front is 8 m wide and 3 m high, with slanted sides of 5 m. What is the area of the triangular front?',
  why: () => whyBox(scenePic(triPrism(more(T8, { k: 22, s: 1 }))), 15, [
    'The base of the triangle is 8 m and its perpendicular height is 3 m: ' + mx('½ × 8 × 3 = 12 m²') + '.',
    'The 5 m sides are slanted. They are longer than the height, so they are not used.'
  ]),
  build: typed({
    draw: stage => makeScene(stage, triPrism(T8)),
    label: 'Area of the front =', post: 'm²', ans: 12,
    fb: v => v === 24 ? 'That is base × height, the area of a rectangle drawn around the triangle. What fraction of that rectangle is the triangle?'
      : v === 20 ? 'That uses a 5 m slanted side as the height. The height meets the base at a right angle.'
      : v === 40 ? 'That is ' + mx('8 × 5') + '. The 5 m side is slanted, so it is not the height, and a triangle is half of base × height.'
      : v === 11 ? '11 is ' + mx('8 + 3') + '. The area of a triangle is half of base × perpendicular height.' : '',
    hint: 'Area of a triangle = half of base × perpendicular height. The slanted sides are not needed.',
    win: mx('½ × 8 × 3 = 12 m²') + '. The 5 m slanted sides are not needed.',
    done: pic => pic.update(triPrism(more(T8, T8B))),
    recap: 'The front of the tent has an area of 12 m².'
  }),
  then: {
    prompt: 'The tent is 6 m long. What is the volume of the air inside it?',
    why: () => whyBox(scenePic(triPrism(more(T8, more(T8B, { k: 22, s: 1 })))), 16, [
      'The front is the cross-section of the tent: the same 12 m² triangle all the way to the back.',
      'Volume = area of the cross-section × length: ' + mx('12 × 6 = 72 m³') + '.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Volume =', post: 'm³', ans: 72,
      fb: v => v === 144 ? 'That is ' + mx('24 × 6') + '. 24 m² would be a rectangular front. The front of the tent is the 12 m² triangle.'
        : v === 120 ? 'That is not the front × the length. 120 is ' + mx('8 × 3 × 5') + ', the three lengths on the front, and it is also ' + mx('20 × 6') + ', which uses a slanted side. The front of the tent is 12 m².'
        : v === 36 ? 'That halves a second time. The 12 m² is already half of ' + mx('8 × 3') + '.'
        : v === 18 ? '18 is ' + mx('12 + 6') + '. The area of the cross-section is multiplied by the length.'
        : v === 12 ? 'That is the area of the front. The tent is 6 m long.' : '',
      hint: 'Volume = area of the cross-section × length. The cross-section is the 12 m² front.',
      win: mx('12 × 6 = 72 m³') + ': the area of the front × the length of the tent.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A triangular prism has two different heights. The triangle’s <b>perpendicular height</b> is inside the cross-section. The prism’s length joins the two ends.',
  sub: 'Half of base × perpendicular height gives the area of the triangle. Then multiply by the length.',
  show(stage) { stage.append(h('<div class="vp-col">' + scenePic(triPrism(more(T8, { k: 24, s: 1, labs: { base: '8 m', hgt: '3 m', len: '6 m' } }))) + '<p class="vp-eq">' + mx('½ × 8 × 3 = 12 m²') + ', then ' + mx('12 × 6 = 72 m³') + '</p></div>')); }
},

/* 10 */ {
  prompt: 'This shed is a right prism: its end is the same shape all the way along. The end has an area of 14 m² and the shed is 6 m long. What is its volume?',
  why: () => whyBox(prismPic(more(SHED, { k: 24, s: 1 })), 13, [
    'The end of the shed is its cross-section. Its area is given: 14 m².',
    'Volume = area of the cross-section × length: ' + mx('14 × 6 = 84 m³') + '. This works for a right prism with any shape of end.'
  ]),
  build: typed({
    draw: stage => makeScene(stage, prismScene(SHED)),
    label: 'Volume =', post: 'm³', ans: 84,
    fb: v => v === 42 ? 'A half has been taken. The half belongs to the area of a triangle. Here the area of the cross-section is already given.'
      : v === 20 ? '20 is ' + mx('14 + 6') + '. The area of the cross-section is multiplied by the length.'
      : v === 14 ? 'That is the area of the end. The shed is 6 m long.' : '',
    hint: 'Volume = area of the cross-section × length. The area of the cross-section is given.',
    win: mx('14 × 6 = 84 m³') + '. Area of the cross-section × length works for any right prism, whatever the shape of its end.'
  })
},

/* 11 */ {
  prompt: 'A prism has a volume of 150 cm³. Its cross-section has an area of 25 cm². How long is the prism?',
  why: () => whyBox(prismPic(more(TRAP('6 cm'), { k: 18, s: 1 })), 13, [
    'Area of the cross-section × length = volume, so ' + mx('25 × length = 150') + '.',
    'The length is ' + mx('150 ÷ 25 = 6 cm') + '. Check: ' + mx('25 × 6 = 150') + '.'
  ]),
  build: typed({
    draw: stage => makeScene(stage, prismScene(TRAP('?'))),
    label: 'Length =', post: 'cm', ans: 6,
    fb: v => v === 125 ? '125 is ' + mx('150 − 25') + '. The area and the length are multiplied to make the volume, so undo a multiplication.'
      : v === 175 ? '175 is ' + mx('150 + 25') + '. The area and the length are multiplied to make the volume, so undo a multiplication.'
      : v === 3 ? 'A half has been taken. Nothing needs halving here: the area of the cross-section is already given.'
      : v === 12 ? 'Something has been doubled. Nothing needs doubling here: the area of the cross-section is already given.'
      : v === 3750 ? 'That is ' + mx('150 × 25') + '. Here 150 cm³ is already the volume: 25 × length makes 150.' : '',
    hint: '25 × length = 150. Which number times 25 makes 150?',
    win: mx('150 ÷ 25 = 6 cm') + '. Check: ' + mx('25 × 6 = 150') + '.',
    done: pic => pic.update(prismScene(TRAP('6 cm')))
  })
},

/* 12 */ {
  prompt: 'The box and the triangular prism have the same base, the same height and the same length. How much does the box hold, compared with the triangular prism?',
  why: () => whyBox(row(PAIR.map(o => scenePic(more(o, { s: 1 })))), 22, [
    'The box: ' + mx('8 × 5 × 7 = 280 cm³') + '. The triangular prism: ' + mx('½ × 8 × 5 = 20 cm²') + ', then ' + mx('20 × 7 = 140 cm³') + '.',
    'The triangle is half of the rectangle with the same base and height, and the lengths are the same. So the box holds twice as much.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(row(PAIR.map(scenePic))));
    const ch = makeChoices(ctl, ['The same', 'Twice as much', 'Three times as much'], ctx);
    ch.wrap.classList.add('vp-three-c');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'The two solids are the same length, but compare their ends. Is the triangle as large as the rectangle?';
        return 'Compare the two ends. What fraction of the rectangle is a triangle with the same base and height?';
      },
      win: () => 'Twice as much. The triangle is half of the rectangle, so the triangular prism holds half as much: 140 cm³ against 280 cm³.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 13 */ {
  prompt: 'For which of these solids does “area of the cross-section × length” give the volume? Choose every one.',
  why: () => whyBox(row([scenePic(more(FIVE[1], { k: 14 })), scenePic(more(FIVE[3], { k: 14 }))]), 11, [
    'The triangular prism, the cube and the hexagonal prism each have the same cross-section all the way along, so the rule works. A cube is a prism with a square cross-section.',
    'A pyramid and a cone narrow to a point. Their slices get smaller, so there is no single cross-section to multiply by.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="vp-five">' + FIVE.map((o, i) => '<figure>' + scenePic(o) + '<figcaption>' + KINDS[i] + '</figcaption></figure>').join('') + '</div>'));
    const ch = makeChoices(ctl, KINDS, ctx, true);
    ch.wrap.classList.add('vp-five-c');
    return {
      check() {
        const s = ch.sel();
        if (s.length === 3 && [0, 2, 4].every(i => s.includes(i))) return true;
        if (s.includes(1)) { ch.mark(1, 'bad'); return 'A pyramid narrows to a point. Would a slice near the top be the same size as a slice near the base?'; }
        if (s.includes(3)) { ch.mark(3, 'bad'); return 'A cone narrows to a point. Would a slice near the top be the same size as a slice near the base?'; }
        return 'There are more. For each solid, ask whether a slice would be the same shape and size all the way along.';
      },
      win: () => 'The triangular prism, the cube and the hexagonal prism. Each has the same cross-section all the way along. A pyramid and a cone narrow to a point, so they are not prisms.',
      won() { [0, 2, 4].forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set([0, 2, 4]); }
    };
  }
},

/* 14 */ {
  prompt: 'A large water trough is a triangular prism. Its triangular end is 4 m wide and 3 m deep, and the trough is 5 m long. How many cubic metres of water does it hold when it is full?',
  why: () => whyBox(scenePic(triPrism(more(T14, { k: 28, s: 1 }))), 14, [
    'The end is a triangle with a base of 4 m and a perpendicular height of 3 m: ' + mx('½ × 4 × 3 = 6 m²') + '.',
    'Volume = area of the cross-section × length: ' + mx('6 × 5 = 30 m³') + '.'
  ]),
  build: typed({
    draw: stage => makeScene(stage, triPrism(T14)),
    label: 'Volume =', post: 'm³', ans: 30,
    fb: v => v === 60 ? 'That is ' + mx('4 × 3 × 5') + ', a trough shaped like a box. The end of this trough is a triangle: what is its area?'
      : v === 12 ? 'That is not the volume. 12 is ' + mx('4 × 3') + ', and it is also ' + mx('4 + 3 + 5') + '. Find the area of the triangular end, then multiply by the length.'
      : v === 6 ? 'That is the area of the triangular end. The trough is 5 m long.'
      : v === 20 ? 'That is ' + mx('4 × 5') + ', the width times the length. The depth has not been used: start with the area of the triangular end.'
      : v === 15 ? 'That is ' + mx('3 × 5') + ', the depth times the length. The width has not been used: start with the area of the triangular end.' : '',
    hint: 'Find the area of the triangular end first: half of base × perpendicular height. Then multiply by the length.',
    win: 'The end is ' + mx('½ × 4 × 3 = 6 m²') + ', and ' + mx('6 × 5 = 30 m³') + '.'
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student about this triangular prism.',
  why: () => whyBox(scenePic(triPrism(more(T15, { s: 1 }))), 15, [
    'The cross-section is the triangle: ' + mx('½ × 12 × 8 = 48 cm²') + '. Volume = ' + mx('48 × 5 = 240 cm³') + '. ' + mx('12 × 8 × 5 = 480') + ' is the box around it.',
    'A slice parallel to a slanted rectangular face gets narrower as it moves across the prism. Only the triangle stays the same all the way along.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(scenePic(triPrism(T15))));
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + mx('12 × 8 × 5 = 480') + ', so its volume is 480 cm³.”', agree: false,
        hint: 'What shape is the end of the prism? Is its area ' + mx('12 × 8') + '?', why: 'That is the box around it. The end is a triangle, so the half is missing.' },
      { who: who[1], say: '“' + mx('½ × 12 × 8 = 48') + ', then ' + mx('48 × 5 = 240 cm³') + '.”', agree: true,
        hint: 'Ben found the area of the cross-section, then multiplied by the length. Is that the rule?', why: 'Area of the cross-section × length: ' + mx('48 × 5 = 240 cm³') + '.' },
      { who: who[2], say: '“Any face can be the cross-section, even a rectangle.”', agree: false,
        hint: 'Slice the prism parallel to a slanted rectangle, further in. Is the cut the same size?', why: 'Slices parallel to a rectangle get narrower. Only the triangle stays the same.' }
    ], ctx);
    $('.claims', ctl).classList.add('vp-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right: the area of the triangle, 48 cm², times the length. Ava left out the half, and Cam’s rectangle is not the same all the way through the prism.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'The same slice all the way along'], [4, 'Triangular prisms'], [9, 'Other prisms']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The volume of a right prism is the area of its cross-section times its length.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + sceneSvg(more(o, { k: 8, pad: [3, 3, 3, 3], say: '' }), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(triPrism({ b: 4, h: 3, len: 6, plain: true, hgt: false, slices: [0.25, 0.75] })) + '<span>A right prism has the same cross-section all the way along.</span></li>' +
    '<li>' + art(prismScene({ sec: [[0, 0], [4, 0], [4, 2.5], [2, 3.5], [0, 2.5]], len: 6 })) + '<span>Volume = area of the cross-section × length.</span></li>' +
    '<li>' + art(triPrism({ b: 4, h: 3, len: 6 })) + '<span>For a triangular prism the cross-section is a triangle: half of base × perpendicular height.</span></li>' +
    '<li>' + art({ solids: [{ faces: pyramidFaces(4, 4) }] }) + '<span>A pyramid or a cone is not a prism: its slices change size.</span></li></ul>'));
}
