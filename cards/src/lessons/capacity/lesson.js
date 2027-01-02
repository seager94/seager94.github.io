// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['capacity', 'volume'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="vc-box">' +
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
const whyBox = (pic, width, lines) => '<div class="vc-wy"><div class="vc-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="vc-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
  const txt = (x, y, anchor, t, cls) => '<text class="vc-l' + (String(t)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';
  let s = '', hits = '';
  o.solids.forEach(sol => {
    const fill = sol.fill || 'known';
    const seen = f => vDot(f.n, VIEW) > 1e-6;
    const front = sol.faces.filter(seen), back = sol.faces.filter(f => !seen(f));
    if (sol.plain) {
      back.forEach(f => { s += '<polygon class="vc-hid" points="' + ptsOf(f.pts.map(P)) + '"/>'; });
      (sol.slices || []).forEach(sl => { s += '<polygon class="vc-f q" points="' + ptsOf(sl.map(P)) + '"/>'; });
    }
    front.forEach(f => {
      const pts = ptsOf(f.pts.map(P)), on = o.sel === f.key;
      s += '<polygon class="vc-f ' + (sol.plain ? (sol.shade && f.key === 'end' ? 'known end' : 'plain') : on ? 'q sel' : fill + (f.end && !sol.flat ? ' end' : '')) + '" points="' + pts + '"/>';
      if (live && o.tap) hits += '<polygon class="vc-hit" points="' + pts + '" data-k="' + f.key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + ((sol.names || {})[f.key] || 'A face') + '"/>';
    });
  });
  (o.grid || []).forEach(l => { const p = P(l.p), q = P(l.q); s += '<line class="vc-gl' + (o.fine ? ' fine' : '') + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; });
  (o.lines || []).forEach(l => { const p = P(l.p), q = P(l.q); s += '<line class="vc-dash" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>'; });
  (o.marks || []).forEach(m => {
    // each arm is 9 px long on the page, so a mark on a face that goes back (drawn shorter) is as easy to see as one on the front
    const px = w => Math.hypot(w[0] + DX * w[1], w[2] + DY * w[1]) || 1, du = 9 / k / px(m.u), dv = 9 / k / px(m.v);
    const at = (i, j) => P([0, 1, 2].map(n => m.at[n] + m.u[n] * du * i + m.v[n] * dv * j));
    const a = at(1, 0), b = at(1, 1), c = at(0, 1);
    s += '<path class="vc-ra" d="M' + n1(a[0]) + ' ' + n1(a[1]) + 'L' + n1(b[0]) + ' ' + n1(b[1]) + 'L' + n1(c[0]) + ' ' + n1(c[1]) + '"/>';
  });
  (o.labs || []).forEach(l => { const p = P(l.at); s += txt(p[0] + (l.dx || 0), p[1] + (l.dy || 0), l.a || 'middle', l.t); });
  if (o.top) s += txt(pad[3] + sw / 2, pad[0] - 10, 'middle', o.top);
  if (o.cut) {
    const c = o.cut, us = c.poly.map(p => p[0]), vs = c.poly.map(p => p[1]);
    const cx = pad[3] + sw + 34 + c.box[0] * k / 2, cy = pad[0] + 24 + (bodyH - 24) / 2;
    const mu = (Math.min(...us) + Math.max(...us)) / 2, mv = (Math.min(...vs) + Math.max(...vs)) / 2;
    s += txt(cx, pad[0] + 13, 'middle', 'The cut', 'cap') + '<polygon class="vc-f q" points="' + ptsOf(c.poly.map(p => [cx + (p[0] - mu) * k, cy - (p[1] - mv) * k])) + '"/>';
  }
  return '<svg class="vc-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A solid') + '">' + s + hits + '</svg>';
}
const sceneWidth = o => 'width:min(100%,' + (sceneBox(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + sceneBox(o).W.toFixed(0);
// Any scene as a still picture, as HTML.
const scenePic = o => '<div class="vc-pic" style="' + sceneWidth(o) + '">' + sceneSvg(o, false) + '</div>';

// A right prism as a scene, from its cross-section and its length.
// o: { sec: the cross-section, a polygon as [across, up] pairs (see prismFaces); len; stand: true stands it on its end;
//      fill, flat, plain, shade, slices: [how far along, 0 to 1] (see sceneSvg); and k, tap, sel, lines, marks, labs, top,
//      pad, s, say as for sceneSvg }
const prismScene = o => more(o, { solids: [{ faces: prismFaces(o.sec, o.len, o.stand), fill: o.fill, flat: o.flat, plain: o.plain, shade: o.shade, names: o.names,
  slices: (o.slices || []).map(t => prismSlice(o.sec, o.len, t, o.stand)) }] });
// A still right prism, to scale, with its cross-section shaded a deeper yellow, as HTML.
const prismPic = o => scenePic(prismScene(o));

// A rectangular prism with its three edges labelled: labs { l, w, h }.
function boxScene(o) {
  const L = o.labs || {}, labs = [];
  if (L.l) labs.push({ t: L.l, at: [o.l / 2, 0, 0], dy: 19 });
  if (L.w) labs.push({ t: L.w, at: [o.l, o.w / 2, 0], dx: 8, dy: 15, a: 'start' });
  if (L.h) labs.push({ t: L.h, at: [0, 0, o.ht / 2], dx: -8, dy: 5.5, a: 'end' });
  return prismScene(more({ sec: [[0, 0], [o.l, 0], [o.l, o.ht], [0, o.ht]], len: o.w,
    pad: [o.top ? 28 : 10, Math.max(10, L.w ? 12 + textW(L.w) - o.w * DX * o.k / 2 : 0), L.l ? 26 : 10, Math.max(10, L.h ? 12 + textW(L.h) : 0)] }, more(o, { labs })));
}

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

// makeTank(host, o, ctx): a rectangular tank on a card, drawn from its length, width and height (o is as for
// tankScene, with unit: 'cm'). The water starts o.depth deep. The volume of the water is hidden until reveal(), which
// writes it under the picture in cubic centimetres and in litres and gives the student a slider for the water level
// (a slider that showed the volume before the card is answered would give the answer away).
// With o.show the volume and the slider are there from the start, and moving the slider calls ctx.touch(true).
// depth() is the depth now; set(d) changes it; reveal() and lock() are as described.
function makeTank(host, o, ctx) {
  let d = o.depth || 0, open = !!o.show;
  const wrap = h('<div class="vc-tank"><div class="vc-pic"></div><p class="vc-read" hidden></p><div class="slider vc-sl" hidden><span class="end">Empty</span>' +
    '<input type="range" min="0" max="' + o.ht + '" step="1" aria-label="Depth of the water in centimetres"><span class="end">Full</span></div></div>');
  const pic = $('.vc-pic', wrap), read = $('.vc-read', wrap), sl = $('.vc-sl', wrap), inp = $('input', wrap);
  function draw() {
    const sc = tankScene(more(o, open ? { depth: d, labs: more(o.labs, { gap: null }), say: 'The tank with water ' + d + ' centimetres deep' } : { depth: d }));
    pic.setAttribute('style', sceneWidth(sc)); pic.innerHTML = sceneSvg(sc, false);
    read.hidden = sl.hidden = !open;
    const v = o.l * o.w * d;
    read.innerHTML = 'Water ' + d + ' cm deep: ' + mx(o.l + ' × ' + o.w + ' × ' + d + ' = ' + num(v) + ' cm³') + ', which is ' + mx(num(v / 1000) + ' L') + '.';
    inp.value = d; inp.style.setProperty('--fill', (d / o.ht * 100) + '%');
  }
  inp.addEventListener('input', () => { d = +inp.value; draw(); if (ctx && o.show) ctx.touch(true); });
  draw();
  host.append(wrap);
  return { depth: () => d, set(v) { d = v; draw(); }, reveal() { open = true; draw(); }, lock() { inp.disabled = true; } };
}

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
  const box = h('<div class="vc-hold">' + html + '</div>');
  host.append(box);
  return { update(html2) { box.innerHTML = html2; } };
}
// A picture with a caption under it; a row of them. The figure takes the picture's own width (a picture sized as a
// share of a figure that is sized by the picture would come out at the browser's default width).
const fig = (pic, cap) => '<figure class="vc-fig" style="' + ((/style="(width:[^;"]*)/.exec(pic) || [])[1] || '') + '">' + pic + (cap ? '<figcaption>' + cap + '</figcaption>' : '') + '</figure>';
const row = (pics, cls) => '<div class="vc-row' + (cls ? ' ' + cls : '') + '">' + pics.join('') + '</div>';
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
  const pick = rows.map(() => null), list = h('<div class="vc-pk"></div>');
  const all = rows.map((q, i) => {
    const r = h('<div class="vc-pk-row"><p>' + q + '</p><div class="vc-opts" role="group" aria-label="' + q + '" style="grid-template-columns:repeat(' + opts.length + ',1fr)"></div></div>');
    const btns = opts.map((label, j) => {
      const b = h('<button type="button" class="vc-opt" aria-pressed="false">' + label + '</button>');
      b.onclick = () => { pick[i] = j; paint(i); ctx.touch(pick.every(p => p !== null)); };
      $('.vc-opts', r).append(b);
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
const CUBE10 = top => metreCube({ side: 10, n: 10, k: 14, s: 1.1, top, labs: { l: '10 cm', w: '10 cm', h: '10 cm' },
  say: 'A cube with edges of 10 centimetres, drawn as centimetre cubes: 10 rows of 10 in each layer, and 10 layers' });
const JUICE = { l: 6, w: 3, ht: 10, k: 13, s: 1.1, top: 'Volume 180 cm³', say: 'A juice box with a volume of 180 cubic centimetres' };
const TANK3 = { l: 30, w: 20, ht: 25, k: 6, s: 1.1, labs: { l: '30 cm', w: '20 cm', h: '25 cm' } };
const tank3 = (top, full) => more(TANK3, { top, depth: full ? 25 : 0,
  say: 'A fish tank 30 centimetres long, 20 centimetres wide and 25 centimetres high' + (full ? ', full of water' : '') + (top ? '. ' + top.replace(/cm³/g, 'cubic centimetres').replace(/ L\b/g, ' litres') : '') });
const TUB = { l: 25, w: 15, ht: 12, k: 8, s: 1.1, top: 'Volume 4500 cm³', say: 'A storage tub with a volume of 4500 cubic centimetres' };
const METRE = { n: 100, k: 170, s: 1.08, layers: true, small: true, smallLab: '10 cm cube', labs: { l: '1 m = 100 cm', h: '1 m' },
  say: 'A cube with edges of 1 metre, drawn as 100 layers of centimetre cubes. The top layer is 100 rows of 100 cubes. A cube with edges of 10 centimetres stands beside it and looks tiny' };
const KILO = top => metreCube({ n: 10, k: 150, s: 1.1, top, labs: { l: '1 m', w: '1 m', h: '1 m' },
  say: 'A cube with edges of 1 metre, cut into cubes with edges of 10 centimetres: 10 rows of 10 in each layer, and 10 layers' });
const TANK8 = { l: 4, w: 2, ht: 3, k: 44, s: 1.1, labs: { l: '4 m', w: '2 m', h: '3 m' } };
const tank8 = (top, full) => more(TANK8, { top, depth: full ? 3 : 0,
  say: 'A water tank 4 metres long, 2 metres wide and 3 metres high' + (full ? ', full of water' : '') + (top ? '. ' + top.replace(/m³/g, 'cubic metres').replace(/ L\b/g, ' litres') : '') });
const TANK10 = { l: 60, w: 25, ht: 40, k: 4, s: 0.95, depth: 30, unit: 'cm', labs: { l: '60 cm', w: '25 cm', h: '40 cm', gap: '10 cm' },
  say: 'A tank 60 centimetres long, 25 centimetres wide and 40 centimetres high, with water in it. The water stops 10 centimetres below the top' };
const POOL = { l: 6, w: 3, ht: 2, k: 40, s: 1.1, labs: { l: '6 m', w: '3 m', h: '2 m' } };
const pool = (top, full) => more(POOL, { top, depth: full ? 2 : 0,
  say: 'A pool 6 metres long, 3 metres wide and 2 metres deep' + (full ? ', full of water' : ', empty') + (top ? '. ' + top.replace(/m³/g, 'cubic metres').replace(/ L\b/g, ' litres') : '') });
const RISE = q => ({ l: 50, w: 30, ht: 35, k: 4.4, s: 1.1, depth: 12, band: [12, 16], top: '6 L poured in', labs: { l: '50 cm', w: '30 cm', band: q },
  say: 'A fish tank 50 centimetres long and 30 centimetres wide, with some water in it. A layer of 6 litres has been poured in on top. The depth of that layer is marked ' + (q === '?' ? 'with a question mark' : q) });
const TUBS = [
  { l: 20, w: 10, ht: 30, k: 4.5, top: '6 L', labs: { l: '20 cm', w: '10 cm', h: '30 cm' }, say: 'Tub A: 20 centimetres long, 10 centimetres wide and 30 centimetres high. It holds 6 litres' },
  { l: 30, w: 20, ht: 10, k: 4.5, top: '6 L', labs: { l: '30 cm', w: '20 cm', h: '10 cm' }, say: 'Tub B: 30 centimetres long, 20 centimetres wide and 10 centimetres high. It holds 6 litres' }];
const tubPic = (i, k) => fig(tankPic(more(TUBS[i], { depth: TUBS[i].ht, k: k || TUBS[i].k })), 'Tub ' + 'AB'[i]);

const cards = [

/* 1 */ {
  prompt: 'This cube has edges of 10 cm. What is its volume, in cubic centimetres?',
  sub: 'Milk cartons, fuel tanks and swimming pools are all sold or filled by how much they hold. It starts with this cube.',
  why: () => whyBox(scenePic(more(CUBE10(), { s: 0.9 })), 13, [
    'One layer is 10 rows of 10 centimetre cubes, which is 100. There are 10 layers: ' + mx('10 × 10 × 10 = 1000 cm³') + '.',
    'A cube this size holds exactly 1 litre. That is where the litre comes from.'
  ]),
  build: typed({
    draw: stage => makePic(stage, scenePic(CUBE10())),
    label: 'Volume =', post: 'cm³', ans: 1000,
    fb: v => v === 30 ? 'That adds the three edges. The volume is the number of centimetre cubes: how many in one layer, and how many layers?'
      : v === 100 ? 'That is one layer: 10 rows of 10 centimetre cubes. How many layers are there?'
      : v === 600 ? 'That is the area of the six faces, in square centimetres. The volume counts the centimetre cubes inside.'
      : v === 20 ? 'The volume is the number of centimetre cubes: how many in one layer, and how many layers?'
      : v === 10000 ? 'That is one factor of 10 too many. One layer is 10 rows of 10, and there are 10 layers.' : '',
    hint: 'Volume = length × width × height. Every edge of the cube is 10 cm.',
    win: mx('10 × 10 × 10 = 1000 cm³') + '. A cube this size holds exactly 1 litre.',
    done: pic => pic.update(scenePic(CUBE10('1000 cm³ holds 1 L')))
  })
},

/* 2 */ {
  prompt: 'A full juice box has a volume of 180 cm³. Ava drinks 50 mL of the juice. How many millilitres are left?',
  sub: 'The cube with 10 cm edges, 1000 cm³, holds 1 L. That is 1000 mL.',
  why: () => whyBox(scenePic(prismScene(more(JUICE, { sec: rect(6, 10), len: 3, pad: [28, 10, 10, 10], s: 0.9 }))), 9, [
    '1000 cm³ holds 1000 mL, so each cubic centimetre holds 1 mL. The full box holds 180 mL.',
    mx('180 − 50 = 130 mL') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, scenePic(prismScene(more(JUICE, { sec: rect(6, 10), len: 3, pad: [28, 10, 10, 10] })))),
    label: 'Juice left =', post: 'mL', ans: 130,
    fb: v => v === 180 ? 'That is what the full box holds. Ava has drunk 50 mL of it.'
      : v === 230 ? 'That adds the 50 mL. Ava drank it, so there is less juice than in the full box.'
      : v === 1750 ? 'That takes each cubic centimetre as 10 mL. 1000 cm³ holds 1000 mL: how much does 1 cm³ hold?'
      : v === 17950 ? 'That takes each cubic centimetre as 100 mL. 1000 cm³ holds 1000 mL: how much does 1 cm³ hold?'
      : v === 179950 ? 'That takes each cubic centimetre as a whole litre. 1000 cm³ holds 1 L: how much does 1 cm³ hold?' : '',
    hint: '1000 cm³ holds 1000 mL. How many millilitres does the full 180 cm³ box hold?',
    win: 'Each cubic centimetre holds 1 mL, so the full box holds 180 mL, and ' + mx('180 − 50 = 130 mL') + '.'
  })
},

/* 3 */ {
  prompt: 'This fish tank is 30 cm long, 20 cm wide and 25 cm high. What is its volume, in cubic centimetres?',
  why: () => whyBox(tankPic(more(tank3('15,000 cm³'), { s: 0.9 })), 15, [
    'Volume = length × width × height.',
    mx('30 × 20 = 600') + ', and ' + mx('600 × 25 = 15,000 cm³') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, tankPic(tank3())),
    label: 'Volume =', post: 'cm³', ans: 15000,
    fb: v => v === 75 ? 'That adds the three lengths. Volume = length × width × height.'
      : v === 600 ? 'That is ' + mx('30 × 20') + ', the area of the base. The tank is 25 cm high.'
      : v === 750 || v === 500 ? 'That multiplies two of the lengths. A volume needs all three.'
      : v === 1500 || v === 150000 ? 'Check the zeros. ' + mx('30 × 20 = 600') + ', then multiply by 25.' : '',
    hint: 'Volume = length × width × height.',
    win: mx('30 × 20 × 25 = 15,000 cm³') + '.',
    done: pic => pic.update(tankPic(tank3('15,000 cm³'))),
    recap: 'The tank has a volume of 15,000 cm³.'
  }),
  then: {
    prompt: 'What is the capacity of the tank, in litres?',
    why: () => whyBox(tankPic(more(tank3('15,000 cm³ holds 15 L', true), { s: 0.9 })), 15, [
      'Every 1000 cm³ holds 1 L: that is the cube with 10 cm edges.',
      mx('15,000 ÷ 1000 = 15') + ', so the tank holds 15 L. In millilitres that is 15,000 mL.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Capacity =', post: 'L', ans: 15,
      fb: v => v === 150 ? 'That divides by 100. A litre is not 100 cm³: it fills the cube with 10 cm edges. How many cubic centimetres is that?'
        : v === 1500 ? 'That divides by 10. A litre fills the cube with 10 cm edges. How many cubic centimetres is that?'
        : v === 15000 ? 'That is the number of cubic centimetres, which is also the number of millilitres. How many millilitres make a litre?'
        : v === 1.5 ? 'That divides by 10,000. A litre fills the cube with 10 cm edges. How many cubic centimetres is that?'
        : v === 15000000 ? 'That multiplies by 1000. A litre is much bigger than a cubic centimetre, so there are fewer litres than cubic centimetres.' : '',
      hint: 'A litre fills the cube with 10 cm edges. What is the volume of that cube, and how many of them make 15,000 cm³?',
      win: mx('15,000 ÷ 1000 = 15') + ': the tank holds 15 L.',
      done: pic => pic.update(tankPic(tank3('15,000 cm³ holds 15 L', true)))
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Capacity</b> is how much a container holds. 1 cm³ holds 1 mL, and 1000 cm³ holds 1 L.',
  sub: 'To change cubic centimetres to litres, divide by 1000.',
  show(stage) { stage.append(h(scenePic(more(CUBE10('1000 cm³ holds 1 L'), { s: 0.95 })))); }
},

/* 5 */ {
  prompt: 'A storage tub has a volume of 4500 cm³. What is its capacity, in litres?',
  why: () => whyBox(scenePic(boxScene(more(TUB, { s: 0.9 }))), 14, [
    'Every 1000 cm³ holds 1 L, so divide by 1000: ' + mx('4500 ÷ 1000 = 4.5 L') + '.',
    'Dividing by 100 changes centimetres to metres. It does not change cubic centimetres to litres.'
  ]),
  build: typed({
    draw: stage => makePic(stage, scenePic(boxScene(TUB))),
    label: 'Capacity =', post: 'L', ans: 4.5,
    fb: v => v === 45 ? 'That divides by 100, as if changing centimetres to metres. A litre fills a cube 10 cm by 10 cm by 10 cm: how many cubic centimetres is that?'
      : v === 450 ? 'That divides by 10. A litre fills a cube 10 cm by 10 cm by 10 cm: how many cubic centimetres is that?'
      : v === 4500 ? 'That is the number of cubic centimetres, which is also the number of millilitres. How many millilitres make a litre?'
      : v === 0.45 ? 'That divides by 10,000. A litre fills a cube 10 cm by 10 cm by 10 cm: how many cubic centimetres is that?'
      : v === 4500000 ? 'That multiplies by 1000. A litre is much bigger than a cubic centimetre, so there are fewer litres than cubic centimetres.' : '',
    hint: 'A litre fills a cube 10 cm by 10 cm by 10 cm. What is the volume of that cube, and how many of them make 4500 cm³?',
    win: mx('4500 ÷ 1000 = 4.5') + ': the tub holds 4.5 L.',
    done: pic => pic.update(scenePic(boxScene(more(TUB, { top: '4500 cm³ holds 4.5 L' }))))
  })
},

/* 6 */ {
  prompt: 'This cube has edges of 1 m, and 1 m is 100 cm. It is drawn as layers of centimetre cubes. How many cubic centimetres are in 1 m³?',
  why: () => whyBox(scenePic(metreCube(more(METRE, { s: 0.75 }))), 15, [
    'One row is 100 centimetre cubes. One layer is 100 rows: ' + mx('100 × 100 = 10,000') + '. There are 100 layers: ' + mx('10,000 × 100 = 1,000,000 cm³') + '.',
    'A length in metres is multiplied by 100 to change it to centimetres. A volume has three lengths, so it is multiplied by 100 three times.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, scenePic(metreCube(METRE))),
    items: [mx('100'), mx('10,000'), mx('1,000,000')], right: 2, cls: 'vc-three-c',
    fb: ['100 is the number of centimetres along one edge, so it is one row of centimetre cubes. How many rows are in a layer, and how many layers are there?',
      '10,000 is one layer: 100 rows of 100. How many layers are there?',
      ''],
    win: mx('100 × 100 × 100 = 1,000,000 cm³') + '. A length is multiplied by 100 once. A volume is multiplied by 100 for each of its three lengths.'
  })
},

/* 7 */ {
  prompt: 'A cube with 1 m edges has a volume of 1,000,000 cm³. Here it is cut into cubes with 10 cm edges, and each of them holds 1 L. How many litres does 1 m³ hold?',
  why: () => whyBox(scenePic(more(KILO(), { s: 0.8 })), 13, [
    'One layer is 10 rows of 10 small cubes, which is 100 L. There are 10 layers: ' + mx('10 × 10 × 10 = 1000 L') + '.',
    'It agrees with the cubic centimetres: ' + mx('1,000,000 ÷ 1000 = 1000') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, scenePic(KILO())),
    label: '1 m³ holds', post: 'L', ans: 1000,
    fb: v => v === 100 ? '100 is the number of centimetres in a metre, and it is also one layer of small cubes: 10 rows of 10. How many layers are there?'
      : v === 10 ? 'That is one row of small cubes. How many rows are in a layer, and how many layers are there?'
      : v === 30 ? 'That adds along three edges. Count the small cubes: how many in one layer, and how many layers?'
      : v === 10000 ? 'That divides the cubic centimetres by 100. Count the small cubes instead: each one holds 1 L.'
      : v === 1000000 ? 'That is the number of cubic centimetres, which is also the number of millilitres. Each litre is one of the small cubes.' : '',
    hint: 'Each small cube holds 1 L. How many small cubes are in one layer, and how many layers are there?',
    win: mx('10 × 10 × 10 = 1000') + ': a cubic metre holds 1000 L.',
    done: pic => pic.update(scenePic(KILO('1 m³ holds 1000 L')))
  })
},

/* 8 */ {
  prompt: 'A water tank is 4 m long, 2 m wide and 3 m high. What is its volume, in cubic metres?',
  why: () => whyBox(tankPic(more(tank8('24 m³'), { s: 0.8 })), 13, [
    'Volume = length × width × height.',
    mx('4 × 2 × 3 = 24 m³') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, tankPic(tank8())),
    label: 'Volume =', post: 'm³', ans: 24,
    fb: v => v === 9 ? 'That adds the three lengths. Volume = length × width × height.'
      : v === 8 || v === 12 || v === 6 ? 'That multiplies two of the lengths. A volume needs all three.' : '',
    hint: 'Volume = length × width × height.',
    win: mx('4 × 2 × 3 = 24 m³') + '.',
    done: pic => pic.update(tankPic(tank8('24 m³'))),
    recap: 'The tank has a volume of 24 m³.'
  }),
  then: {
    prompt: 'What is the capacity of the tank, in litres?',
    why: () => whyBox(tankPic(more(tank8('24 m³ holds 24,000 L', true), { s: 0.8 })), 13, [
      'Each cubic metre holds 1000 L.',
      mx('24 × 1000 = 24,000') + ', so the tank holds 24,000 L.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Capacity =', post: 'L', ans: 24000,
      fb: v => v === 2400 ? 'That multiplies by 100. There are 100 cm in a metre, but a cubic metre holds more than 100 L: think of it cut into 10 cm cubes.'
        : v === 240 ? 'That multiplies by 10. Think of a cubic metre cut into 10 cm cubes of 1 L each: how many are there?'
        : v === 24 ? 'That is the number of cubic metres. Each cubic metre holds many litres.'
        : v === 0.024 ? 'That divides by 1000. A litre is much smaller than a cubic metre, so there are more litres than cubic metres.'
        : v === 24000000 ? 'That is the number of cubic centimetres, which is also the number of millilitres. How many litres does one cubic metre hold?' : '',
      hint: 'How many litres does 1 m³ hold? The tank is 24 of those.',
      win: mx('24 × 1000 = 24,000') + ': the tank holds 24,000 L.',
      done: pic => pic.update(tankPic(tank8('24 m³ holds 24,000 L', true)))
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: '1 m³ = 1,000,000 cm³. It holds 1000 L, which is 1 <b>kilolitre</b> (kL).',
  sub: 'To change cubic metres to litres, multiply by 1000.',
  show(stage) { stage.append(h(scenePic(more(KILO('1 m³ holds 1000 L = 1 kL'), { s: 0.9 })))); }
},

/* 10 */ {
  prompt: 'This tank is 60 cm long, 25 cm wide and 40 cm high. The water is 10 cm below the top. How many litres of water are in the tank?',
  why: () => whyBox(tankPic(more(TANK10, { s: 0.9, labs: more(TANK10.labs, { gap: null }), top: 'Water 30 cm deep' })), 16, [
    'The water is ' + mx('40 − 10 = 30 cm') + ' deep, so its volume is ' + mx('60 × 25 × 30 = 45,000 cm³') + '.',
    mx('45,000 ÷ 1000 = 45 L') + '. The full tank would hold ' + mx('60 × 25 × 40 = 60,000 cm³') + ', which is 60 L.'
  ]),
  build(stage, ctl, ctx) {
    const tank = makeTank(stage, TANK10, ctx);
    return typed({
      label: 'Water in the tank =', post: 'L', ans: 45,
      fb: v => v === 60 ? 'That is what the full tank holds. The water stops 10 cm below the top: how deep is it?'
        : v === 15 ? 'That is the empty space above the water. How deep is the water itself?'
        : v === 30 ? 'That is the depth of the water in centimetres. Find its volume next, then change it to litres.'
        : v === 45000 ? 'That is the volume of the water in cubic centimetres. How many cubic centimetres hold 1 L?'
        : v === 450 ? 'That divides the cubic centimetres by 100. A litre fills a cube with 10 cm edges: how many cubic centimetres is that?'
        : v === 4500 ? 'That divides the cubic centimetres by 10. A litre fills a cube with 10 cm edges: how many cubic centimetres is that?'
        : v === 50 ? 'That adds the 10 cm to the height. The water stops 10 cm below the top of the tank, so it is less than 40 cm deep.'
        : v === 60000 ? 'That is the volume of the whole tank in cubic centimetres. The water stops 10 cm below the top, and the question asks for litres.' : '',
      hint: 'How deep is the water? Find the volume of the water in cubic centimetres, then change it to litres.',
      win: 'The water is ' + mx('40 − 10 = 30 cm') + ' deep, and ' + mx('60 × 25 × 30 = 45,000 cm³') + ' is 45 L. The slider shows other depths.',
      done: () => tank.reveal()
    })(stage, ctl, ctx);
  }
},

/* 11 */ {
  prompt: 'A pool is 6 m long, 3 m wide and 2 m deep. What is its capacity, in litres?',
  why: () => whyBox(tankPic(more(pool('36 m³ holds 36,000 L', true), { s: 0.8 })), 15, [
    'The volume is ' + mx('6 × 3 × 2 = 36 m³') + '.',
    'Each cubic metre holds 1000 L: ' + mx('36 × 1000 = 36,000 L') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, tankPic(pool())),
    label: 'Capacity =', post: 'L', ans: 36000,
    fb: v => v === 36 ? 'That is the volume in cubic metres. How many litres does each cubic metre hold?'
      : v === 3600 ? 'That multiplies the cubic metres by 100. A cubic metre holds more than 100 L: think of it cut into 10 cm cubes.'
      : v === 360 ? 'That multiplies the cubic metres by 10. Think of a cubic metre cut into 10 cm cubes of 1 L each.'
      : v === 11 ? 'That adds the three lengths. Find the volume in cubic metres first, then change it to litres.'
      : v === 36000000 ? 'That is the number of cubic centimetres, which is also the number of millilitres. How many litres does one cubic metre hold?' : '',
    hint: 'Find the volume in cubic metres first. Then: how many litres does 1 m³ hold?',
    win: mx('6 × 3 × 2 = 36 m³') + ', and ' + mx('36 × 1000 = 36,000 L') + '.',
    done: pic => pic.update(tankPic(pool('36 m³ holds 36,000 L'))),
    recap: 'The pool holds 36,000 L.'
  }),
  then: {
    prompt: 'A pump fills the empty pool at 50 L each minute. How many hours does it take to fill the pool?',
    why: () => whyBox(tankPic(more(pool('36,000 L at 50 L each minute', true), { s: 0.8 })), 15, [
      'Time = capacity ÷ rate: ' + mx('36,000 ÷ 50 = 720') + ' minutes.',
      'There are 60 minutes in an hour: ' + mx('720 ÷ 60 = 12') + ' hours.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Time to fill =', post: 'hours', ans: 12,
      fb: v => v === 720 ? 'That is the number of minutes. The question asks for hours.'
        : v === 7.2 ? '720 minutes is not 7.2 hours. An hour is 60 minutes, not 100.'
        : v === 600 ? 'That is ' + mx('36,000 ÷ 60') + '. The pump’s rate is 50 L each minute: start with the number of minutes it runs.'
        : v === 43200 ? 'That multiplies the minutes by 60. An hour is longer than a minute, so there are fewer hours than minutes.'
        : v === 1800000 ? 'That is ' + mx('36,000 × 50') + '. Each minute fills 50 L: how many lots of 50 L are in 36,000 L?' : '',
      hint: 'How many minutes does 36,000 L take at 50 L each minute? Then change the minutes to hours.',
      win: mx('36,000 ÷ 50 = 720') + ' minutes, and ' + mx('720 ÷ 60 = 12') + ' hours.',
      done: pic => pic.update(tankPic(pool('36,000 L at 50 L each minute: 12 hours', true)))
    })
  }
},

/* 12 */ {
  prompt: 'A fish tank is 50 cm long and 30 cm wide. Leo pours in 6 L of water. By how many centimetres does the water level rise?',
  why: () => whyBox(tankPic(more(RISE('4 cm'), { s: 0.85 })), 15, [
    mx('6 L = 6000 cm³') + '. The new water is a layer over the whole base, and the base is ' + mx('50 × 30 = 1500 cm²') + '.',
    'Base area × rise = volume, so the rise is ' + mx('6000 ÷ 1500 = 4 cm') + '.'
  ]),
  build: typed({
    draw: stage => makePic(stage, tankPic(RISE('?'))),
    label: 'The level rises by', post: 'cm', ans: 4,
    fb: v => v === 0.004 ? 'That divides 6 by 1500, litres by square centimetres. Change the 6 L to cubic centimetres first.'
      : v === 250 ? 'That is ' + mx('1500 ÷ 6') + '. The 6 L has to be in cubic centimetres, and it is the volume that is divided by the area of the base.'
      : v === 6000 ? 'That is the volume of the new water in cubic centimetres. It spreads over the whole base, 50 cm by 30 cm.'
      : v === 1500 ? 'That is the area of the base in square centimetres. The new water is a layer over that base: how thick is it?'
      : v === 120 || v === 200 ? 'That divides the volume by one length. The water spreads over the whole base: divide by its area.'
      : v === 40 || v === 0.4 ? 'Check the zeros. How many cubic centimetres is 6 L, and what is the area of the base?' : '',
    hint: 'Change 6 L to cubic centimetres. That water is a layer over the 50 cm by 30 cm base: area of the base × rise = volume.',
    win: mx('6 L = 6000 cm³') + '. The base is ' + mx('50 × 30 = 1500 cm²') + ', and ' + mx('6000 ÷ 1500 = 4 cm') + '.',
    done: pic => pic.update(tankPic(RISE('4 cm')))
  })
},

/* 13 */ {
  prompt: 'Choose the unit that makes each capacity sensible.',
  why: () => whyBox(scenePic(more(KILO('1 kL = 1000 L'), { s: 0.7 })), 11, [
    'A millilitre fills a 1 cm cube: a medicine cup holds about 20 of them and a drink bottle 750. A litre fills a 10 cm cube: a fuel tank holds about 50 of them.',
    'A kilolitre fills a 1 m cube. A rainwater tank holds a few of those.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const rows = ['A medicine cup holds 20 …', 'A drink bottle holds 750 …', 'A car’s fuel tank holds 50 …', 'A rainwater tank holds 5 …'], right = [0, 0, 1, 2];
    const pk = makePick(ctl, rows, ['mL', 'L', 'kL'], ctx);
    const fb = [
      ['', '20 L would fill two buckets. A medicine cup holds a few teaspoons.', '20 kL would fill a large rainwater tank. A medicine cup holds a few teaspoons.'],
      ['', 'A litre fills a cube with 10 cm edges. Could a drink bottle hold 750 of those?', 'A kilolitre fills a cube with 1 m edges. Could a drink bottle hold 750 of those?'],
      ['A millilitre fills a 1 cm cube, so 50 mL is a few mouthfuls. A car’s fuel tank holds far more.', '', 'A kilolitre fills a cube with 1 m edges. Would 50 of those fit in a car?'],
      ['A millilitre fills a 1 cm cube, so 5 mL is one teaspoon. A rainwater tank is far bigger.', '5 L is half a bucket. A rainwater tank is taller than a person.', '']];
    return {
      check() {
        const p = pk.picks(), wrong = [0, 1, 2, 3].filter(i => p[i] !== right[i]);
        if (!wrong.length) return true;
        wrong.forEach(i => pk.mark(i, 'bad'));
        return fb[wrong[0]][p[wrong[0]]];
      },
      win: () => 'A medicine cup holds 20 mL, a drink bottle 750 mL, a car’s fuel tank 50 L and a rainwater tank 5 kL.',
      won() { [0, 1, 2, 3].forEach(i => pk.mark(i, 'good')); pk.lock(); },
      solve() { pk.set(right); }
    };
  }
},

/* 14 */ {
  prompt: 'Two open tubs each hold 6 L of water, so they have to stay upright. The space above a shelf is 25 cm high. Which tub fits on the shelf?',
  why: () => whyBox(row([tubPic(0, 3), tubPic(1, 3)]), 25, [
    'Both tubs hold 6 L: ' + mx('20 × 10 × 30 = 6000 cm³') + ' and ' + mx('30 × 20 × 10 = 6000 cm³') + '.',
    'Tub A is 30 cm high, which is more than the 25 cm space. Tub B is 10 cm high, so it fits. Capacity says how much a tub holds, not whether it fits.'
  ]),
  build: chosen({
    draw: stage => makePic(stage, row([tubPic(0), tubPic(1)])),
    items: ['Tub A', 'Tub B', 'Both, because they have the same capacity'], right: 1, cls: 'vc-three-c',
    fb: ['Tub A holds 6 L, but how high is it? Compare its height with the space above the shelf.',
      '',
      'The tubs hold the same amount, but they are different shapes. Compare the height of each tub with the space above the shelf.'],
    win: 'Tub B. It is 10 cm high. Tub A is 30 cm high, which is taller than the 25 cm space. The same capacity does not mean the same shape.'
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(scenePic(more(KILO(), { s: 0.7 })), 11, [
    '1 m is 100 cm, but 1 m³ is ' + mx('100 × 100 × 100 = 1,000,000 cm³') + '. It holds 1000 L, which is 1 kL.',
    '1000 cm³ holds 1 L, so 2000 cm³ holds ' + mx('2000 ÷ 1000 = 2 L') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“1 m³ is 100 cm³, because 1 m is 100 cm.”', agree: false,
        hint: '100 centimetre cubes make one row along an edge of a metre cube. Is one row the whole cube?', why: mx('100 × 100 × 100 = 1,000,000') + ': there are 1,000,000 cm³ in 1 m³.' },
      { who: who[1], say: '“A container with a volume of 2000 cm³ holds 2 L.”', agree: true,
        hint: 'How many cubic centimetres hold 1 L? Think of the cube with 10 cm edges.', why: '1000 cm³ holds 1 L, so 2000 cm³ holds 2 L.' },
      { who: who[2], say: '“A tank 1 m by 1 m by 1 m holds 100 L.”', agree: false,
        hint: 'Picture the tank filled with 10 cm cubes, each holding 1 L. Is one layer of them the whole tank?', why: 'It holds ' + mx('10 × 10 × 10 = 1000 L') + ', which is 1 kL.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. A cubic metre is 1,000,000 cm³ and holds 1000 L: a volume is multiplied by 100 three times, not once.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Cubic centimetres and litres'], [4, 'The cubic metre'], [9, 'Filling and emptying']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Capacity is how much a container holds. Find the volume, then change the units.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + sceneSvg(more(o, { pad: [3, 3, 3, 3], labs: [], top: '', say: '' }), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(metreCube({ side: 10, n: 10, k: 4 })) + '<span>1 cm³ holds 1 mL, and 1000 cm³ holds 1 L.</span></li>' +
    '<li>' + art(metreCube({ n: 10, k: 40 })) + '<span>1 m³ holds 1000 L, which is 1 kL.</span></li>' +
    '<li>' + art(tankScene({ l: 30, w: 20, ht: 25, depth: 25, k: 1.6 })) + '<span>Find the volume first, then change to units of capacity.</span></li>' +
    '<li>' + art(tankScene({ l: 6, w: 3, ht: 2, depth: 1, k: 8 })) + '<span>Time to fill = capacity ÷ rate of flow.</span></li></ul>'));
}
