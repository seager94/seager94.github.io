// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['net', 'face', 'edge', 'prism', 'pyramid'];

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

// A typed whole number. post: the unit shown after the box.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="nt-box">' +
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

// Two or three whole numbers, each in its own box with a label. rows: [label]. values() gives the numbers (NaN for
// a box that is empty or not a whole number), mark(i, 'bad' or 'good') colours one box.
function makeCounts(host, rows, ctx) {
  const wrap = h('<div class="nt-counts"></div>');
  const inps = rows.map((label, i) => {
    const row = h('<div class="answer nt-count"><label for="nt-c' + i + '">' + label + '</label><input id="nt-c' + i + '" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="4"></div>');
    wrap.append(row);
    return $('input', row);
  });
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inps.forEach(x => x.classList.remove('bad', 'good')); ctx.touch(inps.every(x => x.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(wrap);
  return {
    values: () => inps.map(inp => { const v = inp.value.replace(/\s/g, ''); return /^\d+$/.test(v) ? +v : NaN; }),
    mark: (i, c) => inps[i].classList.add(c),
    set: a => inps.forEach((inp, i) => { inp.value = a[i]; }),
    lock: () => inps.forEach(inp => { inp.disabled = true; })
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="nt-wy"><div class="nt-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="nt-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// Match each item to one of a set of options (after makeMatch in angles-on-parallel-lines). words: HTML for each row,
// says: its name for a screen reader, letters: the options, want: the index of the right option for each row.
function makeMatch(host, words, says, letters, want, ctx) {
  const pick = words.map(() => null);
  let locked = false;
  const wrap = h('<div class="nt-match"></div>');
  const rows = words.map((w, i) => {
    const row = h('<div class="nt-mr"><span class="nt-mw">' + w + '</span><div class="nt-mo" role="group" aria-label="The picture for the ' + says[i] + '">' +
      letters.map(l => '<button type="button" class="nt-opt" aria-pressed="false">' + l + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('.nt-opt')];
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

/* ---------- a rectangular prism in an oblique view (from volume-of-prisms) ---------- */
// x runs across, y runs back (drawn up and to the right at half its length) and z runs up.
const DX = 0.4, DY = 0.3, VIEW = [DX, -1, DY];
const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vMid = pts => pts.reduce((c, p) => [c[0] + p[0] / pts.length, c[1] + p[1] / pts.length, c[2] + p[2] / pts.length], [0, 0, 0]);
const textW = t => String(t).length * 8.5;
// A still rectangular prism, to scale, as HTML. o: { l, w, ht: its length, width and height in units, k: pixels to a
// unit, labs: { l, w, h } labels beside the front bottom edge, the right-hand bottom edge and the front left edge,
// s: scale on the page, say: the description }
function boxSvg(o) {
  const L = o.labs || {}, k = o.k;
  const pad = [10, Math.max(10, L.w ? 12 + textW(L.w) - o.w * DX * k / 2 : 0), L.l ? 26 : 10, Math.max(10, L.h ? 12 + textW(L.h) : 0)];
  const W = pad[3] + (o.l + o.w * DX) * k + pad[1], H = pad[0] + (o.ht + o.w * DY) * k + pad[2];
  const P = p => [pad[3] + (p[0] + DX * p[1]) * k, pad[0] + (o.ht + o.w * DY - p[2] - DY * p[1]) * k];
  const n1 = v => v.toFixed(1), ptsOf = a => a.map(p => n1(P(p)[0]) + ',' + n1(P(p)[1])).join(' ');
  const txt = (p, dx, dy, anchor, t) => '<text class="nt-l" x="' + n1(P(p)[0] + dx) + '" y="' + n1(P(p)[1] + dy) + '" text-anchor="' + anchor + '">' + t + '</text>';
  const l = o.l, w = o.w, z = o.ht;
  let s = '<polygon class="nt-f known" points="' + ptsOf([[0, 0, z], [l, 0, z], [l, w, z], [0, w, z]]) + '"/>' +
    '<polygon class="nt-f known" points="' + ptsOf([[0, 0, 0], [l, 0, 0], [l, 0, z], [0, 0, z]]) + '"/>' +
    '<polygon class="nt-f known" points="' + ptsOf([[l, 0, 0], [l, w, 0], [l, w, z], [l, 0, z]]) + '"/>' +
    '<polygon class="nt-sh" fill-opacity="0.08" points="' + ptsOf([[l, 0, 0], [l, w, 0], [l, w, z], [l, 0, z]]) + '"/>';
  if (L.l) s += txt([l / 2, 0, 0], 0, 19, 'middle', L.l);
  if (L.w) s += txt([l, w / 2, 0], 8, 15, 'start', L.w);
  if (L.h) s += txt([0, 0, z / 2], -8, 5.5, 'end', L.h);
  return { svg: '<svg class="nt-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="img" aria-label="' + (o.say || 'A rectangular prism') + '">' + s + '</svg>', W };
}
const boxPic = o => { const b = boxSvg(o); return '<div class="nt-pic" style="width:min(100%,' + (b.W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + b.W.toFixed(0) + '">' + b.svg + '</div>'; };

/* ---------- nets that fold ---------- */
// A net is a list of faces: { pts: the corners of the face lying flat, as [across, down] pairs in units,
//   par: the index of the face it is hinged to (an earlier face in the list; the first face has none and stays on
//        the table), ang: how many degrees it turns about that hinge when the net is folded (default 90) }.
// prepNet finds each hinge (the edge a face shares with its parent) and then folds the net once to work out:
//   net.free: the edges that are not hinges, as keys 'face:edge' (edge e of a face runs from corner e to the next),
//   net.pair: the pairing table, { 'face:edge': 'face:edge' }: the two edges that meet when the net is folded,
//   net.clash: the faces that land on top of another face (none for a true net).
const RAD = Math.PI / 180;
const near2 = (p, q) => Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6;
const near3 = (p, q) => Math.abs(p[0] - q[0]) < 1e-4 && Math.abs(p[1] - q[1]) < 1e-4 && Math.abs(p[2] - q[2]) < 1e-4;
// the point p turned by th about the line through a in the direction u (a and u lie in the table)
function turn(p, a, u, th) {
  const v = [p[0] - a[0], p[1] - a[1], p[2]], c = Math.cos(th), s = Math.sin(th), d = u[0] * v[0] + u[1] * v[1];
  return [a[0] + v[0] * c + u[1] * v[2] * s + u[0] * d * (1 - c), a[1] + v[1] * c - u[0] * v[2] * s + u[1] * d * (1 - c), v[2] * c + (u[0] * v[1] - u[1] * v[0]) * s];
}
// every face of the net in space when it is folded t of the way (0 flat, 1 folded); up from the table is positive
function fold3(net, t) {
  return net.faces.map((f, i) => {
    let pts = f.pts.map(p => [p[0], p[1], 0]);
    for (let j = i; net.faces[j].par != null; j = net.faces[j].par) {
      const g = net.faces[j];
      pts = pts.map(p => turn(p, g.a, g.u, g.s * (g.ang == null ? 90 : g.ang) * RAD * t));
    }
    return pts;
  });
}
function prepNet(faces) {
  const net = { faces, free: [], pair: {}, clash: [] }, hinge = {};
  faces.forEach((f, i) => {
    if (f.par == null) return;
    const p = faces[f.par], n = f.pts.length, m = p.pts.length;
    for (let e = 0; e < n; e++) for (let j = 0; j < m; j++) {
      const a = f.pts[e], b = f.pts[(e + 1) % n], c = p.pts[j], d = p.pts[(j + 1) % m];
      if ((near2(a, c) && near2(b, d)) || (near2(a, d) && near2(b, c))) {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), mid = f.pts.reduce((q, r) => [q[0] + r[0] / n, q[1] + r[1] / n], [0, 0]);
        f.a = a; f.u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
        f.s = f.u[0] * (mid[1] - a[1]) - f.u[1] * (mid[0] - a[0]) > 0 ? 1 : -1;
        hinge[i + ':' + e] = hinge[f.par + ':' + j] = true;
      }
    }
  });
  const b0 = faces.find(f => f.par == null).pts;
  net.c = b0.reduce((q, r) => [q[0] + r[0] / b0.length, q[1] + r[1] / b0.length], [0, 0]);
  const F = fold3(net, 1), mids = F.map(vMid);
  faces.forEach((f, i) => f.pts.forEach((_, e) => { if (!hinge[i + ':' + e]) net.free.push(i + ':' + e); }));
  const ends = k => { const q = k.split(':'), pts = F[+q[0]]; return [pts[+q[1]], pts[(+q[1] + 1) % pts.length]]; };
  net.free.forEach(k => {
    const a = ends(k), same = net.free.filter(k2 => { if (k2 === k) return false; const b = ends(k2); return (near3(a[0], b[0]) && near3(a[1], b[1])) || (near3(a[0], b[1]) && near3(a[1], b[0])); });
    if (same.length === 1) net.pair[k] = same[0];
  });
  mids.forEach((c, i) => { if (mids.some((d, j) => j !== i && near3(c, d))) net.clash.push(i); });
  return net;
}
// A net of unit squares. cells: [[column, row] or [column, row, parent]], the base first; a cell is hinged to the
// first earlier cell beside it unless a parent is given (needed where the squares make a ring).
const gridNet = cells => prepNet(cells.map((c, i) => ({ pts: [[c[0], c[1]], [c[0] + 1, c[1]], [c[0] + 1, c[1] + 1], [c[0], c[1] + 1]],
  par: !i ? null : c[2] != null ? c[2] : cells.findIndex((d, j) => j < i && Math.abs(d[0] - c[0]) + Math.abs(d[1] - c[1]) === 1) })));
// A net of rectangles. rs: [[x, y, width, height, parent]], the base first (no parent).
const rectFace = r => ({ pts: [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]], par: r[4] == null ? null : r[4] });
const rectNet = rs => prepNet(rs.map(rectFace));
// A net of a prism with equilateral ends: n rectangles side by side (each s wide and len long, hinged in a chain
// from the first, or from the one numbered base, which stays on the table) and triangles on them. tris: [[rectangle, 'top' or 'bottom']]. flip: true lays the strip on its side.
function triStrip(s, len, n, tris, flip, base) {
  const th = s * Math.sqrt(3) / 2, faces = [];
  for (let i = 0; i < n; i++) faces.push({ pts: [[i * s, th], [i * s + s, th], [i * s + s, th + len], [i * s, th + len]], par: i === (base || 0) ? null : i < (base || 0) ? i + 1 : i - 1, ang: 120 });
  tris.forEach(t => { const x = t[0] * s; faces.push({ pts: t[1] === 'top' ? [[x, th], [x + s / 2, 0], [x + s, th]] : [[x, th + len], [x + s, th + len], [x + s / 2, 2 * th + len]], par: t[0] }); });
  if (flip) faces.forEach(f => { f.pts = f.pts.map(p => [p[1], p[0]]); });
  return prepNet(faces);
}

// The view. A flat net is seen from straight above. As it folds the view tips over and turns a little, so that
// the folded solid is seen from the front and above (net.yaw, in degrees, sets another turn for one net, so that an
// open side faces the front). Each point comes back as [across, down, how near it is].
const TILT = 58 * RAD, YAW = -24 * RAD;
function project(net, t) {
  const c = net.c, ti = TILT * t, ya = (net.yaw == null ? YAW : net.yaw * RAD) * t, cy = Math.cos(ya), sy = Math.sin(ya), ct = Math.cos(ti), st = Math.sin(ti);
  return fold3(net, t).map(pts => pts.map(p => {
    const x = p[0] - c[0], y = p[1] - c[1], x2 = x * cy - y * sy, y2 = x * sy + y * cy;
    return [c[0] + x2, c[1] + y2 * ct - p[2] * st, y2 * st + p[2] * ct];
  }));
}
const extent = polys => {
  const xs = [], ys = [];
  polys.forEach(a => a.forEach(p => { xs.push(p[0]); ys.push(p[1]); }));
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x0, y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
};

// A net as SVG, flat or part folded. o: { net, t: how far it is folded (0 flat, the default, to 1),
//   u: pixels to a unit (40), pad: [top, right, bottom, left] in pixels,
//   plain: true leaves the faces white, so that a marked face stands out (otherwise every face is yellow),
//   fill: { face: 'known' (yellow), 'find' (blue) or 'second' (purple) },
//   labs: { face: a label written on the face; one that starts with ? is blue },
//   edges: [{ k: 'face:edge', cls: 'known', 'find' or 'second' }] edges drawn thick in a colour,
//   tap: 'face' or 'edge' makes the faces, or the edges that are not folds, into buttons (flat net only; every
//        target is at least 32 px), can: the faces that can be tapped (default all), skip: the edges that cannot
//        (a marked edge), sel: the one chosen (blue),
//   clash: true colours the faces that land on another face amber once the net is folded,
//   places: [{ pts, lab }] dashed outlines where one more face could go (flat net only),
//   meas: { x, y0, y1, lab } a measuring line down the page at x, labelled on its left (flat net only),
//   room: true keeps room for the folded solid, so the picture is the same size at every stage of the fold,
//   box: [width, height] in units makes the picture at least that large (rows of pictures at one scale),
//   s: scale on the page, say: the description }
// netDraw returns { svg, W, H, segs: where each edge that can be tapped is, in pixels }.
function netDraw(o, live) {
  const net = o.net, t = o.t || 0, u = o.u || 40, pad = o.pad || [5, 5, 5, 5], flat = t === 0;
  const pr = project(net, t), places = flat ? (o.places || []) : [];
  let bx, sh = [0, 0];
  if (o.room || o.box) {
    const fl = extent(net.faces.map(f => f.pts).concat((o.places || []).map(p => p.pts)));
    const fo = net.fo || (net.fo = extent(project(net, 1)));
    const w = Math.max(fl.w, o.room ? fo.w : 0, o.box ? o.box[0] : 0), hh = Math.max(fl.h, o.room ? fo.h : 0, o.box ? o.box[1] : 0);
    bx = { x0: fl.cx - w / 2, y0: fl.cy - hh / 2, w, h: hh };
    sh = [t * (fl.cx - fo.cx), t * (fl.cy - fo.cy)];
  } else bx = extent(pr.concat(places.map(p => p.pts)));
  const X = p => [pad[3] + (p[0] + sh[0] - bx.x0) * u, pad[0] + (p[1] + sh[1] - bx.y0) * u];
  const W = pad[3] + bx.w * u + pad[1], H = pad[0] + bx.h * u + pad[2];
  const n1 = v => v.toFixed(1), ptsOf = a => a.map(p => n1(X(p)[0]) + ',' + n1(X(p)[1])).join(' ');
  const mid = a => a.reduce((c, p) => [c[0] + p[0] / a.length, c[1] + p[1] / a.length, c[2] + (p[2] || 0) / a.length], [0, 0, 0]);
  const txt = (p, t2, cls) => '<text class="nt-l' + (String(t2)[0] === '?' ? ' q' : '') + (cls ? ' ' + cls : '') + '" x="' + n1(p[0]) + '" y="' + n1(p[1] + 5.5) + '" text-anchor="middle">' + t2 + '</text>';
  const fills = o.fill || {}, labs = o.labs || {}, selFace = o.tap === 'face' && o.sel != null ? +o.sel : -1;
  const order = pr.map((a, i) => i).sort((i, j) => mid(pr[i])[2] - mid(pr[j])[2] || i - j);
  let s = '', hits = '';
  const segs = {};
  order.forEach(i => {
    const a = pr[i], pts = ptsOf(a);
    const cls = o.clash && t > 0.97 && net.clash.includes(i) ? 'clash' : i === selFace ? 'find sel' : fills[i] || (o.plain ? 'plain' : 'known');
    s += '<polygon class="nt-f ' + cls + '" points="' + pts + '"/>';
    if (!flat) {
      const n = vCross(vSub(a[1], a[0]), vSub(a[2], a[0])), facing = Math.abs(n[2]) / (Math.hypot(n[0], n[1], n[2]) || 1);
      s += '<polygon class="nt-sh" fill-opacity="' + (0.2 * (1 - facing)).toFixed(3) + '" points="' + pts + '"/>';
    }
    if (labs[i] != null) s += txt(X(mid(a)), labs[i]);
  });
  const seg = k => { const q = k.split(':'), a = pr[+q[0]]; return X(a[+q[1]]).concat(X(a[(+q[1] + 1) % a.length])); };
  const edges = (o.edges || []).concat(o.tap === 'edge' && o.sel ? [{ k: o.sel, cls: 'find sel' }] : []);
  edges.forEach(e => { const g = seg(e.k); s += '<line class="nt-e ' + e.cls + '" x1="' + n1(g[0]) + '" y1="' + n1(g[1]) + '" x2="' + n1(g[2]) + '" y2="' + n1(g[3]) + '"/>'; });
  places.forEach(p => { s += '<polygon class="nt-place" points="' + ptsOf(p.pts) + '"/>' + txt(X(mid(p.pts)), p.lab, 'q big'); });
  if (flat && o.meas) {
    const m = o.meas, p = X([m.x, m.y0]), q = X([m.x, m.y1]);
    s += '<path class="nt-un" d="M' + n1(p[0] - 5) + ' ' + n1(p[1]) + 'h10M' + n1(p[0]) + ' ' + n1(p[1]) + 'V' + n1(q[1]) + 'M' + n1(q[0] - 5) + ' ' + n1(q[1]) + 'h10"/>' +
      '<text class="nt-l' + (m.lab[0] === '?' ? ' q' : '') + '" x="' + n1(p[0] - 10) + '" y="' + n1((p[1] + q[1]) / 2 + 5.5) + '" text-anchor="end">' + m.lab + '</text>';
  }
  if (live && flat && o.tap === 'face') net.faces.forEach((f, i) => {
    if (o.can && !o.can.includes(i)) return;
    hits += '<polygon class="nt-hit" points="' + ptsOf(pr[i]) + '" data-k="' + i + '" tabindex="0" role="button" aria-pressed="' + (i === selFace) + '" aria-label="Square ' + (i + 1) + '"/>';
  });
  if (live && flat && o.tap === 'edge') net.free.forEach((k, n) => {
    if (o.skip && o.skip.includes(k)) return;
    const g = segs[k] = seg(k), len = Math.hypot(g[2] - g[0], g[3] - g[1]) || 1, cut = Math.min(5, len / 5), ux = (g[2] - g[0]) / len, uy = (g[3] - g[1]) / len;
    const a = [g[0] + ux * cut, g[1] + uy * cut], b = [g[2] - ux * cut, g[3] - uy * cut], nx = -uy * 18, ny = ux * 18;
    hits += '<polygon class="nt-ehit" points="' + [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]].map(q => n1(q[0]) + ',' + n1(q[1])).join(' ') + '" data-k="' + k + '" tabindex="0" role="button" aria-pressed="' + (k === o.sel) + '" aria-label="Edge ' + (n + 1) + '"/>';
  });
  return { W, H, segs, svg: '<svg class="nt-svg" viewBox="0 0 ' + n1(W) + ' ' + n1(H) + '" role="' + (hits ? 'group' : 'img') + '" aria-label="' + (o.say || 'A net') + '">' + s + hits + '</svg>' };
}
const netSvg = o => netDraw(o, false).svg;
const netWidth = o => { const W = netDraw(o, false).W; return 'width:min(100%,' + (W / 16 * (o.s || 1)).toFixed(2) + 'rem);--w:' + W.toFixed(0); };
// A still net (flat, part folded or folded), to scale, as HTML.
const netPic = o => '<div class="nt-pic" style="' + netWidth(o) + '">' + netSvg(o) + '</div>';

// Runs draw(t) from one stage of the fold to another over about a second (at once with reduced motion).
function tween(el, from, to, draw) {
  const id = el.ntRun = (el.ntRun || 0) + 1;
  const still = !window.requestAnimationFrame || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (still || from === to) { draw(to); return; }
  const t0 = performance.now(), ms = 1300 * Math.abs(to - from);
  const step = now => {
    if (el.ntRun !== id || !el.isConnected) return;
    const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
    draw(k === 1 ? to : from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// A net on a card. o is as for netDraw, and also btn: true for a Fold button under the picture (shown once
// allowFold() is called). With o.tap the student taps a face or an edge: sel() is its key (a face index, or
// 'face:edge'), and ctx.touch(true) is called. An edge is chosen by the nearest edge to the tap, so two edges that
// meet at a corner cannot be confused. While the net is folded nothing can be chosen; tapping the picture unfolds it.
// update(more) changes the picture, set(key) chooses, mark('bad' or 'good') colours the choice, fold(to, now) folds
// (1) or unfolds (0), lock() ends tapping.
function makeNet(host, o, ctx) {
  o = more({ room: true }, o);
  const wrap = h('<div class="nt-net"><div class="nt-pic"></div>' + (o.btn ? '<button type="button" class="nt-btn" hidden></button>' : '') + '</div>');
  const pic = $('.nt-pic', wrap), btn = $('.nt-btn', wrap);
  let locked = false, t = 0, can = false, segs = {};
  function draw(focus) {
    const d = netDraw(more(o, { t }), !locked);
    segs = d.segs;
    pic.setAttribute('style', netWidth(o)); pic.innerHTML = d.svg;
    pic.classList.toggle('folded', t > 0);
    if (btn) { btn.hidden = !can; btn.textContent = t > 0.5 ? 'Unfold' : 'Fold'; }
    if (focus != null) { const el = pic.querySelector('[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function fold(to, now) { const from = t; if (now) { pic.ntRun = (pic.ntRun || 0) + 1; t = to; draw(); } else tween(pic, from, to, v => { t = v; draw(); }); }
  function choose(k, focus) {
    if (locked) return;
    o.sel = k; o.edges = (o.edges || []).filter(e => !e.tmp); pic.classList.remove('bad', 'good');
    draw(focus ? k : null);
    if (ctx) ctx.touch(true);
  }
  pic.addEventListener('click', e => {
    if (t > 0) { if (!locked) fold(0); return; }
    const el = e.target.closest('[data-k]');
    if (!el) return;
    let k = el.dataset.k;
    if (o.tap === 'edge' && e.detail) {                    // a tap or click: take the edge nearest to it
      const svg = $('svg', pic), r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      const x = (e.clientX - r.left) * vb.width / r.width, y = (e.clientY - r.top) * vb.height / r.height;
      let best = Infinity;
      Object.keys(segs).forEach(k2 => {
        const g = segs[k2], dx = g[2] - g[0], dy = g[3] - g[1], f = Math.max(0, Math.min(1, ((x - g[0]) * dx + (y - g[1]) * dy) / (dx * dx + dy * dy)));
        const d = Math.hypot(x - g[0] - f * dx, y - g[1] - f * dy);
        if (d < best) { best = d; k = k2; }
      });
    }
    choose(k, true);
  });
  pic.addEventListener('keydown', e => {
    const el = e.target.closest('[data-k]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); choose(el.dataset.k, true); }
  });
  if (btn) btn.onclick = () => fold(t > 0.5 ? 0 : 1);
  draw();
  host.append(wrap);
  return {
    sel: () => o.sel,
    set(k) { o.sel = k; draw(); },
    update(m) { Object.assign(o, m); draw(); },
    mark(cls) { pic.classList.remove('bad', 'good'); if (cls) pic.classList.add(cls); },
    fold, folded: () => t > 0,
    allowFold() { can = true; draw(); },
    lock() { locked = true; draw(); }
  };
}

// Choices that are pictures of nets. items: [{ o: a net as for netDraw, cap: the letter under it, say: the
// description }]; multi: true lets more than one be chosen. A tile can fold where it stands: fold(i, 1). Choosing
// a tile lays every tile flat again. sel(), set([...]), mark(i, 'bad' or 'good') and lock() are as for makeChoices.
function makeTiles(host, items, ctx, multi, cls) {
  const wrap = h('<div class="nt-tiles ' + (cls || '') + '" role="group"></div>');
  const ts = items.map(() => 0);
  let locked = false;
  const btns = items.map((it, i) => {
    const o = more({ room: true, clash: true }, it.o);
    const b = h('<button type="button" class="nt-tile" aria-pressed="false" aria-label="' + it.say + '" style="max-width:' + (netDraw(o, false).W / 16 * (o.s || 1)).toFixed(2) + 'rem"><span class="nt-tp"></span><span class="nt-cap">' + it.cap + '</span></button>');
    const tp = $('.nt-tp', b);
    b.ntDraw = () => { tp.innerHTML = netSvg(more(o, { t: ts[i], say: '' })); };
    b.ntFold = (to, now) => { const from = ts[i]; if (now) { tp.ntRun = (tp.ntRun || 0) + 1; ts[i] = to; b.ntDraw(); } else tween(tp, from, to, v => { ts[i] = v; b.ntDraw(); }); };
    b.onclick = () => {
      if (locked) return;
      if (multi) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      else btns.forEach(x => x.setAttribute('aria-pressed', x === b));
      btns.forEach(x => { x.classList.remove('bad', 'good'); x.ntFold(0, true); });
      ctx.touch(sel().length > 0);
    };
    b.ntDraw();
    wrap.append(b);
    return b;
  });
  const sel = () => btns.map((b, i) => b.getAttribute('aria-pressed') === 'true' ? i : -1).filter(i => i >= 0);
  host.append(wrap);
  return {
    wrap, sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    fold: (i, to, now) => btns[i].ntFold(to, now),
    lock: () => { locked = true; btns.forEach(b => { b.disabled = true; }); }
  };
}

/* ---------- the nets in this lesson ---------- */
// Each one was folded by prepNet when the page loaded: N.<name>.pair is its pairing table and N.<name>.clash lists
// the faces that land on another face (empty for a true net).
const R = 1 / RAD;
const A345 = Math.acos(0.6) * R;
const fanPts = (() => { const Rr = Math.hypot(1.5, 3), al = 2 * Math.atan(0.5); return [0, 1, 2, 3, 4].map(k => [3.3 + Rr * Math.sin((k - 2) * al), 1 + Rr * Math.cos((k - 2) * al)]); })();
const O = [3.3, 1];
const N = {
  cross: gridNet([[1, 1], [1, 0], [0, 1], [2, 1], [1, 2], [1, 3]]),
  six23: gridNet([[1, 0], [0, 0], [2, 0], [1, 1], [0, 1, 3], [2, 1, 3]]),
  plus5: gridNet([[1, 1], [1, 0], [0, 1], [2, 1], [1, 2]]),
  c2: gridNet([[1, 1], [0, 1], [2, 1], [1, 0], [3, 1], [2, 2]]),
  tee: gridNet([[1, 1], [0, 1], [2, 1], [0, 0], [0, 2], [3, 1]]),
  row6: gridNet([[2, 0], [1, 0], [3, 0], [0, 0], [4, 0], [5, 0]]),
  n231: gridNet([[2, 1], [1, 1], [3, 1], [1, 0], [3, 2], [0, 0]]),
  n222: gridNet([[1, 1], [2, 1], [1, 0], [2, 2], [0, 0], [3, 2]]),
  die: gridNet([[2, 0], [1, 0], [2, 1], [0, 0], [3, 1], [4, 1]]),
  cube8: gridNet([[1, 1], [0, 1], [2, 1], [3, 1], [3, 0], [0, 2]]),
  box6: place => rectNet([[0, 3, 4, 2], [4, 3, 3, 2, 0], [7, 3, 4, 2, 1], [11, 3, 3, 2, 2], [0, 0, 4, 3, 0]].concat(place === 'A' ? [[0, 5, 4, 3, 0]] : place === 'B' ? [[4, 5, 3, 4, 1]] : place === 'C' ? [[7, 0, 4, 3, 2]] : [])),
  box8: rectNet([[2, 2, 3, 1], [2, 0, 3, 2, 0], [2, 3, 3, 2, 0], [2, 5, 3, 1, 2], [0, 2, 2, 1, 0], [5, 2, 2, 1, 0]]),
  box5: rectNet([[0, 5, 8, 3], [8, 5, 5, 3, 0], [13, 5, 8, 3, 1], [21, 5, 5, 3, 2], [0, 0, 8, 5, 0], [0, 8, 8, 5, 0]]),
  box12: rectNet([[4, 4, 12, 7], [4, 0, 12, 4, 0], [4, 11, 12, 4, 0], [4, 15, 12, 7, 2], [0, 4, 4, 7, 0], [16, 4, 4, 7, 0]]),
  tri345: prepNet([rectFace([3, 2.4, 5, 4]), more(rectFace([0, 2.4, 3, 4, 0]), { ang: 180 - A345 }), more(rectFace([8, 2.4, 4, 4, 0]), { ang: 90 + A345 }),
    { pts: [[3, 2.4], [4.8, 0], [8, 2.4]], par: 0 }, { pts: [[3, 6.4], [8, 6.4], [4.8, 8.8]], par: 0 }]),
  tri11: triStrip(3, 5, 3, [[1, 'top'], [1, 'bottom']]),
  choc4: triStrip(2, 6, 4, [[1, 'top'], [1, 'bottom']], true, 1),
  chocSame: triStrip(2, 6, 3, [[0, 'top'], [2, 'top']], true),
  choc: triStrip(2, 6, 3, [[0, 'top'], [2, 'bottom']], true),
  pyr: prepNet([{ pts: [[3, 3], [6, 3], [6, 6], [3, 6]], par: null }].concat([[[3, 3], [4.5, 0], [6, 3]], [[6, 3], [9, 4.5], [6, 6]], [[6, 6], [4.5, 9], [3, 6]], [[3, 6], [0, 4.5], [3, 3]]].map(pts => ({ pts, par: 0, ang: 120 })))),
  pyr3: prepNet([{ pts: [[3, 3], [6, 3], [6, 6], [3, 6]], par: null }].concat([[[3, 3], [4.5, 0], [6, 3]], [[6, 6], [4.5, 9], [3, 6]], [[3, 6], [0, 4.5], [3, 3]]].map(pts => ({ pts, par: 0, ang: 120 })))),
  fan: prepNet([[1, 2, null], [0, 1, 0], [2, 3, 0], [3, 4, 2]].map(q => ({ pts: [O, fanPts[q[0]], fanPts[q[1]]], par: q[2], ang: Math.acos(0.25) * R })))
};

// the turn that shows the open side, or the faces that land together, of the shapes that do not close
N.fan.yaw = 60; N.pyr3.yaw = 60; N.chocSame.yaw = 250; N.choc4.yaw = 200;

/* ---------- cards ---------- */
// A card whose choices are pictures of nets, one of them right. A wrong choice folds where it stands, and so does
// the right one once the card is answered.
// q: { tiles (as for makeTiles), cls, top: HTML drawn above the tiles, right: index, fb: [feedback for each wrong tile], win }
const pickTile = q => (stage, ctl, ctx) => {
  if (q.top) stage.append(h(q.top));
  const ts = makeTiles(stage, q.tiles, ctx, false, q.cls);
  return {
    check() {
      const s = ts.sel()[0];
      if (s === q.right) return true;
      ts.mark(s, 'bad'); ts.fold(s, 1);
      return q.fb[s];
    },
    win: () => q.win,
    won() { ts.mark(q.right, 'good'); ts.lock(); ts.fold(q.right, 1); },
    solve() { ts.set([q.right]); }
  };
};
const row = pics => '<div class="nt-row">' + pics.join('') + '</div>';
const tile = (net, cap, say, o) => ({ o: more({ net }, o), cap, say });

// the pictures
const T1 = { u: 50, box: [3, 4] };
const C2 = { net: N.c2, u: 58, plain: true, fill: { 1: 'known' }, say: 'Six squares: a row of four, with one square above the second square of the row and one below the third. The first square of the row is yellow' };
const C2E = { net: N.c2, u: 58, plain: true, edges: [{ k: '3:0', cls: 'known' }], say: 'The same six squares. The top edge of the square above the row is yellow' };
const T3 = { u: 36, box: [6, 3.3] };
const B5 = { l: 8, w: 5, ht: 3, k: 20, s: 1.15, labs: { l: '8 cm', w: '5 cm', h: '3 cm' }, say: 'A box 8 centimetres long, 5 centimetres wide and 3 centimetres high' };
const PLACES = { A: { pts: [[0, 5], [4, 5], [4, 8], [0, 8]], lab: 'A' }, B: { pts: [[4, 5], [7, 5], [7, 9], [4, 9]], lab: 'B' }, C: { pts: [[7, 0], [11, 0], [11, 3], [7, 3]], lab: 'C' } };
const P6 = { net: N.box6(''), u: 24, s: 1.1, places: [PLACES.A, PLACES.B, PLACES.C],
  say: 'A net of five rectangles: four in a row and one above the first of the row. Three dashed outlines show where a sixth could go. A is below the first rectangle of the row, B is below the second, turned so that its short edge joins, and C is above the third' };
const SOLID = { u: 15, t: 1 };
const TP7 = { net: N.tri11, t: 1, u: 36, say: 'A triangular prism lying on one of its rectangles' };
const M8 = [tile(N.pyr, 'A', 'Net A: a square with a triangle on each of its four sides', { u: 13 }), tile(N.cube8, 'B', 'Net B: six squares', { u: 30 }),
  tile(N.tri345, 'C', 'Net C: three rectangles side by side, with a triangle above and a triangle below the middle one', { u: 11 }), tile(N.box8, 'D', 'Net D: six rectangles, two large, two long and thin, and two small', { u: 18 })];
const E8 = { net: N.tri345, u: 26, s: 1.1, tap: 'edge', skip: ['3:0'], btn: true, edges: [{ k: '3:0', cls: 'known' }],
  say: 'The net of the triangular prism: three rectangles side by side, with a triangle above and a triangle below the middle one. The left side of the top triangle is yellow' };
const T10 = { u: 24, box: [9, 9] };
const P11 = { net: N.tri11, u: 23, say: 'A net: three rectangles side by side, with a triangle above and a triangle below the middle one' };
const B12 = { l: 12, w: 7, ht: 4, k: 9, s: 1.15, labs: { l: '12 cm', w: '7 cm', h: '4 cm' }, say: 'A box 12 centimetres long, 7 centimetres wide and 4 centimetres high' };
const P12 = { net: N.box12, u: 9, s: 1.15, pad: [6, 6, 6, 62], meas: { x: -1.3, y0: 0, y1: 22, lab: '?' },
  say: 'The net of the box, shaped like a cross: a column of four rectangles, with one more rectangle on each side of the second. A measuring line runs from the top of the net to the bottom' };
const D13 = { net: N.die, u: 56, labs: { 3: '2', 1: '6', 0: '5', 2: '3', 4: '?' }, fill: { 4: 'find' },
  say: 'A net of six squares in two rows of three. The top row reads 2, 6, 5. The second row starts under the 5 and reads 3, then a blue square with a question mark, then an empty square' };
const T14 = { u: 21, box: [9.5, 8] };
const tri = (net, o) => netPic(more({ net }, o));

const cards = [

/* 1 */ {
  prompt: 'One of these flat shapes folds into a closed cube. Which one?',
  sub: 'Every cardboard box starts as a flat sheet. Whoever designs it has to know which flat shapes fold up with no gaps and no overlaps.',
  why: () => whyBox(row([tri(N.cross, { u: 22 }), tri(N.cross, { u: 22, t: 0.55 }), tri(N.cross, { u: 22, t: 1 })]), 17, [
    'Take the second square of the cross as the base. The squares on its four sides fold up to make the four walls.',
    'The last square folds over to make the lid: six squares, on six different faces of the cube.'
  ]),
  build: pickTile({
    cls: 'nt-three',
    tiles: [tile(N.six23, 'A', 'Shape A: six squares in a rectangle, 3 across and 2 down', T1), tile(N.cross, 'B', 'Shape B: six squares in a cross, a column of four with one square on each side of the second', T1),
      tile(N.plus5, 'C', 'Shape C: five squares in a plus sign', T1)],
    right: 1,
    fb: ['Shape A has six squares, like a cube’s six faces. Watch it fold: even with two of its joins cut, squares land on top of each other and two sides of the cube stay open.', '',
      'Count the squares in shape C. Watch it fold: it makes a box with no lid, because five squares can cover only five of a cube’s six faces.'],
    win: 'The cross. Its second square is the base, four squares fold up as walls and the last one folds over as the lid.'
  })
},

/* 2 */ {
  prompt: 'These six squares fold into a cube. Tap the square that will be opposite the yellow face.',
  sub: 'Opposite faces of a cube do not touch each other.',
  why: () => whyBox(row([tri(N.c2, { u: 26, plain: true, fill: { 1: 'known', 2: 'find' } }), tri(N.c2, { u: 26, plain: true, fill: { 1: 'known', 2: 'find' }, t: 0.45 })]), 15, [
    'The row of four squares wraps round the cube like a belt. Going round a belt of four, the square opposite is two steps along.',
    'The square next to the yellow one shares an edge with it, and so does the square at the far end of the row once the belt closes.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeNet(stage, more(C2, { tap: 'face', can: [0, 2, 3, 4, 5], btn: true }), ctx);
    const unfold = ' The shape has folded so that you can look. Tap it to unfold it, then try another square.';
    return {
      pic,
      check() {
        const k = +pic.sel();
        if (k === 2) return true;
        pic.mark('bad'); pic.allowFold(); pic.fold(1);
        if (k === 0) return 'That square is joined to the yellow one, so on the cube the two share an edge. Opposite faces do not touch.' + unfold;
        if (k === 4) return 'Far apart on the flat shape is not the same as opposite on the cube. The row of four wraps round like a belt, and its two end squares meet along an edge.' + unfold;
        return 'That square folds across one open end of the cube. There it touches every square in the row of four, the yellow one included.' + unfold;
      },
      win: () => 'The third square of the row. The row of four wraps round the cube like a belt, and opposite faces are two steps apart on it.',
      won() { pic.mark('good'); pic.lock(); },
      solve() { pic.fold(0, true); pic.set(2); },
      recap: () => 'The square two along the row of four is opposite the yellow face.'
    };
  },
  then: {
    prompt: 'Now look at the edges. When the cube closes, which edge joins the yellow edge? Tap it.',
    sub: 'Every edge of a cube is where two faces meet.',
    why: () => whyBox(row([tri(N.c2, { u: 26, plain: true, edges: [{ k: '3:0', cls: 'known' }, { k: '4:0', cls: 'find' }] }), tri(N.c2, { u: 26, plain: true, edges: [{ k: '3:0', cls: 'known' }, { k: '4:0', cls: 'find' }], t: 0.5 })]), 15, [
      'Take the second square of the row as the base. The square above it stands up as the back wall, with the yellow edge along its top.',
      'The last square of the row folds over as the lid. Its top edge, in blue, comes down onto the yellow edge.'
    ]),
    build(stage, ctl, ctx) {
      stage.replaceChildren();
      const pic = makeNet(stage, more(C2E, { tap: 'edge', skip: ['3:0'], btn: true }), ctx);
      return {
        check() {
          const k = pic.sel();
          if (k === '4:0') return true;
          pic.mark('bad');
          pic.update({ edges: C2E.edges.concat([{ k: N.c2.pair[k], cls: 'second', tmp: true }]) });
          if (k[0] === '3') return 'That edge is on the same square as the yellow edge. Two edges of one square meet only at a corner. On the cube it joins the edge now shown in purple. Which square folds over to reach the yellow edge?';
          return 'On the cube, the edge you tapped joins the edge now shown in purple, so it is taken. The yellow edge is the far side of its square. Which square folds over to reach it?';
        },
        win: () => 'The top edge of the last square in the row. That square folds over as the lid and its edge comes down onto the yellow edge. Press Fold to watch.',
        won() { pic.mark('good'); pic.lock(); pic.allowFold(); },
        solve() { pic.set('4:0'); }
      };
    }
  }
},

/* 3 */ {
  prompt: 'Each of these shapes is made of six squares. Which ones fold into a closed cube? Choose every one that does.',
  why: () => whyBox(row([tri(N.row6, { u: 17, t: 1, clash: true }), tri(N.six23, { u: 17, t: 1, clash: true }), tri(N.n222, { u: 17, t: 0.55 })]), 17, [
    'B and D folded, with the squares that land on another square in amber. Four squares cover two faces between them, so two faces of the cube stay open.',
    'In A, C and E (E is shown part folded) each square lands on a face of its own. A cube has 11 different nets, and only some look like a cross.'
  ]),
  build(stage, ctl, ctx) {
    const ts = makeTiles(stage, [tile(N.tee, 'A', 'Shape A: a row of four squares, with one square above and one below the first square of the row', T3),
      tile(N.row6, 'B', 'Shape B: six squares in a straight row', T3),
      tile(N.n231, 'C', 'Shape C: a row of two, then a row of three that starts under the second square, then one square under the end of the three', T3),
      tile(N.six23, 'D', 'Shape D: a rectangle of squares, 3 across and 2 down', T3),
      tile(N.n222, 'E', 'Shape E: three rows of two squares, each row one square further right, like stairs', T3)], ctx, true, 'nt-five');
    const good = [0, 2, 4];
    return {
      check() {
        const s = ts.sel(), bad = s.filter(i => !good.includes(i)), left = good.filter(i => !s.includes(i)).length;
        if (!bad.length && !left) return true;
        if (bad.length) {
          bad.forEach(i => { ts.mark(i, 'bad'); ts.fold(i, 1); });
          if (bad.length === 2) return 'B and D have six squares each, but counting to six is not enough. Watch them fold: the squares in amber land on top of other squares, and two faces of the cube stay open.';
          if (bad[0] === 1) return 'Shape B has six squares, but counting to six is not enough. Watch it fold: the row wraps round and the squares in amber land on top of other squares, so two faces of the cube stay open.';
          return 'Shape D has six squares, but counting to six is not enough. Four squares meet at a point inside it, and at a corner of a cube only three do. Watch it fold: even with two joins cut, the squares in amber land on other squares.';
        }
        return 'Every shape you chose folds into a cube, but ' + (left === 1 ? 'one more does' : 'there are more') + '. It does not have to look like a cross. Pick one square as the base and picture the others folding up around it: does each one land on a face of its own?';
      },
      win: () => 'A, C and E. In each one the six squares land on six different faces. B and D have six squares too, but some of them land on top of each other.',
      won() { good.forEach(i => ts.mark(i, 'good')); ts.lock(); },
      solve() { ts.set(good); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>net</b> is a flat shape that folds into a solid.',
  sub: 'It has every <b>face</b> of the solid once, joined so that no two faces land on top of each other. Counting the faces is not enough: where each one lands matters.',
  show(stage) { stage.append(h('<div class="nt-col">' + row([tri(N.cross, { u: 40, say: 'A net of a cube: six squares in a cross' }), tri(N.cross, { u: 40, t: 0.5, say: 'The same net, part folded' }), tri(N.cross, { u: 40, t: 1, say: 'The cube it folds into' })]) + '<p class="nt-eq">6 faces, each used once</p></div>')); }
},

/* 5 */ {
  prompt: 'This box is a rectangular prism. Its net is made of six rectangles. How many rectangles of each size does the net have?',
  why: () => whyBox(tri(N.box5, { u: 8.4, say: 'The net of the box: six rectangles' }), 14, [
    'Each face of the box has a partner of the same size on the opposite side: top and bottom, front and back, left end and right end.',
    'So the net has 2 rectangles of each size, 6 in all. Only three of the faces can be seen in the drawing of the box.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(boxPic(B5)));
    const ans = makeCounts(ctl, ['8 cm by 5 cm', '8 cm by 3 cm', '5 cm by 3 cm'], ctx);
    return {
      check() {
        const v = ans.values(), sum = v[0] + v[1] + v[2];
        if (v.every(x => x === 2)) return true;
        if (v.some(isNaN)) { v.forEach((x, i) => { if (isNaN(x)) ans.mark(i, 'bad'); }); return 'Type a whole number in each box, using digits only.'; }
        v.forEach((x, i) => { if (x !== 2) ans.mark(i, 'bad'); });
        if (v.every(x => x === 1)) return 'Those are the three faces you can see in the drawing. A box has six faces. Where are the three you cannot see, and what size is each one?';
        if (sum !== 6) return 'Those add to ' + sum + ', and the net has six rectangles: one for each face of the box.';
        return 'The total is right. Look at the sizes marked in amber. Every face of a box has a partner of the same size on the opposite side.';
      },
      win: () => '2 of each: the top and the bottom are 8 cm by 5 cm, the front and the back are 8 cm by 3 cm, and the two ends are 5 cm by 3 cm.',
      won() { [0, 1, 2].forEach(i => ans.mark(i, 'good')); ans.lock(); },
      solve() { ans.set([2, 2, 2]); }
    };
  }
},

/* 6 */ {
  prompt: 'This net of a rectangular prism has one face missing. The missing rectangle could go at A, B or C. Which place does not work?',
  sub: 'Picture each one folding. Every face of the prism has to be covered once.',
  why: () => whyBox(tri(N.box6('C'), { u: 15, t: 1, clash: true, say: 'The net folded with the rectangle at C: two rectangles lie on the same face, and one face is open' }), 9, [
    'The rectangle at C folds down onto the face that the rectangle above the first one already covers (in amber). The face on the other side stays open.',
    'A and B both fold the other way and cover that open face. B is turned, but its short edge is as long as the edge it joins.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeNet(stage, more(P6, { clash: true }));
    const flat = () => { if (pic.folded()) { pic.fold(0, true); pic.update(P6); } };
    const ch = makeChoices(ctl, ['Place A', 'Place B', 'Place C'], { touch(r) { flat(); ctx.touch(r); }, submit: ctx.submit }, false);
    ch.wrap.classList.add('nt-three-c');
    const show = p => { pic.update({ net: N.box6(p), places: [] }); pic.fold(1); };
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad'); show('AB'[s]);
        if (s === 0) return 'Watch the net fold with the rectangle at A. It folds up and covers the open face, so the prism is closed: A works. Which place would put two rectangles on the same face?';
        return 'B is turned, but its short edge is as long as the edge it joins. Watch the net fold with the rectangle at B: the prism is closed, so B works. Which place would put two rectangles on the same face?';
      },
      win: () => 'Place C. A rectangle there folds onto a face that is already covered, shown in amber, and the face on the other side of the prism stays open.',
      won() { ch.mark(2, 'good'); ch.lock(); flat(); show('C'); pic.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 7 */ {
  prompt: 'This is a triangular prism. Which shapes make up its net?',
  why: () => whyBox(row([tri(N.tri11, { u: 13, t: 1 }), tri(N.tri11, { u: 13 })]), 14, [
    'The two ends of the prism are triangles. A triangle has 3 sides, and a rectangle joins each side of one end to the other end.',
    '2 triangles and 3 rectangles: 5 faces, so the net has 5 shapes.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(netPic(TP7)));
    const ch = makeChoices(ctl, ['2 triangles and 2 rectangles', '2 triangles and 3 rectangles', '3 triangles and 2 rectangles'], ctx);
    ch.wrap.classList.add('nt-three-c');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'The two triangles are right. Now the rectangles: one of them is underneath, where the drawing cannot show it. How many sides does a triangular end have?';
        return 'Look at the two ends of the prism: what shape are they? The faces that run between the ends are the other shape.';
      },
      win: () => '2 triangles and 3 rectangles. The triangles are the two ends, and one rectangle runs along each of a triangle’s 3 sides.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 8 */ {
  prompt: 'Match each solid to its net.',
  why: () => whyBox(row([tri(N.pyr, { u: 9, t: 0.5 }), tri(N.tri345, { u: 8, t: 0.5 })]), 15, [
    'Count the faces and name their shapes. A square pyramid has 1 square and 4 triangles (net A). A triangular prism has 2 triangles and 3 rectangles (net C).',
    'A cube has 6 squares (net B), and a rectangular prism has 6 rectangles in 3 matching pairs (net D).'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="nt-tiles nt-four">' + M8.map(m => '<figure class="nt-fig" style="max-width:' + (netDraw(m.o, false).W / 16).toFixed(2) + 'rem">' + netSvg(more(m.o, { say: m.say })) + '<figcaption>' + m.cap + '</figcaption></figure>').join('') + '</div>'));
    const names = ['Cube', 'Rectangular prism', 'Triangular prism', 'Square pyramid'], nets = [N.cube8, N.box8, N.tri345, N.pyr], us = [17, 9, 4.6, 6];
    const mt = makeMatch(ctl, names.map((n, i) => '<span class="nt-ms">' + netSvg({ net: nets[i], t: 1, u: us[i], pad: [2, 2, 2, 2], say: '' }) + '</span>' + n), names.map(n => n.toLowerCase()), ['A', 'B', 'C', 'D'], [1, 3, 2, 0], ctx);
    return {
      check() {
        const wrong = mt.wrong(), p = mt.picks();
        if (!wrong.length) return true;
        wrong.forEach(mt.bad);
        if (p[0] === 3 || p[1] === 1) return 'Look at the rows marked in amber. Every face of a cube is a square. The faces of the rectangular prism are rectangles of three different sizes.';
        if (p[2] === 0 || p[3] === 2) return 'Look at the rows marked in amber. Count the triangles: a pyramid has one for each side of its base, and a triangular prism has one at each end.';
        return 'Look at the rows marked in amber. Count the faces of the solid and name their shapes: its net has the same shapes, the same number of times.';
      },
      win: () => 'The cube is B (6 squares), the rectangular prism is D (6 rectangles), the triangular prism is C (2 triangles and 3 rectangles) and the square pyramid is A (1 square and 4 triangles).',
      won() { mt.lock(); },
      solve() { mt.solve(); },
      recap: () => 'Net C folds into the triangular prism: 2 triangles and 3 rectangles.'
    };
  },
  then: {
    prompt: 'Here is net C again. When it folds, which edge of a rectangle joins the yellow side of the triangle? Tap it.',
    why: () => whyBox(row([tri(N.tri345, { u: 13, edges: [{ k: '3:0', cls: 'known' }, { k: '1:0', cls: 'find' }] }), tri(N.tri345, { u: 13, t: 0.6, edges: [{ k: '3:0', cls: 'known' }, { k: '1:0', cls: 'find' }] })]), 18, [
      'The middle rectangle is the base and the top triangle stands up as one end of the prism. The left-hand rectangle folds up against the triangle’s left side.',
      'So the top edge of the left-hand rectangle, in blue, joins the yellow side. The two are the same length: edges that join always are.'
    ]),
    build(stage, ctl, ctx) {
      stage.replaceChildren();
      const pic = makeNet(stage, E8, ctx);
      return {
        check() {
          const k = pic.sel();
          if (k === '1:0') return true;
          pic.mark('bad');
          pic.update({ edges: E8.edges.concat([{ k: N.tri345.pair[k], cls: 'second', tmp: true }]) });
          if (k[0] === '3' || k[0] === '4') return 'That is a side of a triangle. When the net folds it joins the edge now shown in purple. Look for an edge of a rectangle that folds round to the yellow side.';
          if (k === '2:0') return 'That edge folds round to the other side of the same triangle: it joins the side now shown in purple. Compare its length with the yellow side’s as well.';
          return 'When the net folds, the edge you tapped joins the edge now shown in purple, not the yellow side. The yellow side is on the left of its triangle. Which rectangle folds up on that side?';
        },
        win: () => 'The top edge of the left-hand rectangle. That rectangle folds up against the left side of the triangle, and the two edges are the same length. Press Fold to watch.',
        won() { pic.mark('good'); pic.lock(); pic.allowFold(); },
        solve() { pic.set('1:0'); }
      };
    }
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A <b>prism’s</b> net has two matching ends and one rectangle for each side of the end.',
  sub: 'A triangular prism: 2 triangles and 3 rectangles. A rectangular prism: 2 rectangles for the ends and 4 more around them. Each <b>edge</b> on the outside of the net joins one other edge of the same length.',
  show(stage) { stage.append(h('<div class="nt-col">' + row([tri(N.tri345, { u: 19, say: 'A net of a triangular prism: three rectangles side by side, with a triangle above and below the middle one' }), tri(N.tri345, { u: 19, t: 0.5, say: 'The same net, part folded' }), tri(N.tri345, { u: 19, t: 1, say: 'The triangular prism it folds into' })]) + '<p class="nt-eq">2 ends + 3 rectangles = 5 faces</p></div>')); }
},

/* 10 */ {
  prompt: 'Which of these folds into a closed square pyramid?',
  why: () => whyBox(row([tri(N.pyr, { u: 12 }), tri(N.pyr, { u: 12, t: 0.55 }), tri(N.pyr, { u: 12, t: 1 })]), 18, [
    'A square pyramid has 5 faces: a square base, and a triangle standing on each of the base’s 4 sides.',
    'In net A the square is the base. The four triangles fold up and their tips meet at one point.'
  ]),
  build: pickTile({
    cls: 'nt-three',
    tiles: [tile(N.pyr, 'A', 'Net A: a square with a triangle on each of its four sides', T10), tile(N.pyr3, 'B', 'Net B: a square with a triangle on three of its sides', T10),
      tile(N.fan, 'C', 'Net C: four triangles joined side to side in a fan, with no square', T10)],
    right: 0,
    fb: ['', 'Count the triangles in B, and count the sides of the square base. Watch it fold: one side of the pyramid stays open.',
      'Watch C fold: the four triangles make the sloping sides, but the pyramid has no floor. What shape is the base of a square pyramid?'],
    win: 'Net A: a square with a triangle on each side. The square is the base, and the 4 triangles fold up until their tips meet.'
  })
},

/* 11 */ {
  prompt: 'This net folds into a triangular prism. How many faces will the prism have, and how many edges?',
  sub: 'An edge of a solid is a line where two of its faces meet.',
  why: () => whyBox(row([tri(N.tri11, { u: 13 }), tri(N.tri11, { u: 13, t: 0.6 })]), 14, [
    'Faces: the net has 5 shapes, and each one becomes a face.',
    'Edges: the 4 fold lines are edges already. The 10 edges round the outside of the net join in pairs, which makes 5 more: ' + mx('4 + 5 = 9') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(netPic(P11)));
    const ans = makeCounts(ctl, ['Faces', 'Edges'], ctx);
    return {
      check() {
        const v = ans.values();
        if (v[0] === 5 && v[1] === 9) return true;
        if (v.some(isNaN)) { v.forEach((x, i) => { if (isNaN(x)) ans.mark(i, 'bad'); }); return 'Type a whole number in each box, using digits only.'; }
        if (v[0] !== 5) {
          ans.mark(0, 'bad');
          if (v[1] !== 9) ans.mark(1, 'bad');
          return v[0] === 3 ? 'Start with the faces. 3 counts the rectangles only. The triangles become faces of the prism too.'
            : 'Start with the faces. Each shape in the net becomes one face of the prism. Count the shapes.';
        }
        ans.mark(1, 'bad');
        if (v[1] === 14) return '5 faces is right. 14 is the number of lines in the flat net. The lines round the outside are not finished edges yet: when the net folds they join in pairs, and each pair makes one edge.';
        if (v[1] === 18) return '5 faces is right. 18 counts every side of every shape. An edge of the solid is where two faces meet, so it takes two of those sides to make one edge.';
        if (v[1] === 10) return '5 faces is right. 10 is the number of lines round the outside of the flat net. They join in pairs when the net folds. The fold lines are edges too.';
        if (v[1] === 6) return '5 faces is right. 6 is the number of corners the prism has. An edge is a line where two faces meet.';
        return '5 faces is right. For the edges, the fold lines are edges already. The lines round the outside of the net join in pairs when it folds, and each pair makes one edge.';
      },
      win: () => '5 faces and 9 edges. The 4 fold lines are edges already, and the 10 lines round the outside join in pairs to make 5 more.',
      won() { [0, 1].forEach(i => ans.mark(i, 'good')); ans.lock(); },
      solve() { ans.set([5, 9]); }
    };
  }
},

/* 12 */ {
  prompt: 'A box is 12 cm long, 7 cm wide and 4 cm high. It is cut open and laid flat to make this net. How long is the net from top to bottom?',
  why: () => whyBox(tri(N.box12, more(P12, { u: 8.5, s: 1, labs: { 1: '4 cm', 0: '7 cm', 2: '4 cm', 3: '7 cm' }, meas: more(P12.meas, { lab: '22 cm' }), pad: [6, 6, 6, 76] })), 16, [
    'The column is four faces of the box, one after another: the back (4 cm), the top (7 cm), the front (4 cm) and the bottom (7 cm).',
    mx('4 + 7 + 4 + 7 = 22 cm') + '. The 12 cm length runs across the net, so it is not part of this distance.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="nt-row nt-mid">' + boxPic(B12) + '<div class="nt-pic nt-p12"></div></div>'));
    const pic = $('.nt-p12', stage);
    const draw = lab => { const o = more(P12, { meas: more(P12.meas, { lab }), pad: [6, 6, 6, lab === '?' ? 62 : 76] }); pic.setAttribute('style', netWidth(o)); pic.innerHTML = netSvg(o); };
    draw('?');
    const ans = makeAnswer(ctl, 'Top to bottom =', ctx, 'cm');
    return {
      check() {
        const v = ans.value();
        if (v === 22) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        if (v === 23) return '23 is ' + mx('12 + 7 + 4') + ', one of each edge. Follow the measuring line down the net: it passes four rectangles. How tall is each one?';
        if (v === 11) return '11 is ' + mx('7 + 4') + ', which takes you past two rectangles. The measuring line passes four.';
        if (v === 20) return '20 cm is how wide the net is: ' + mx('4 + 12 + 4') + '. The question asks for top to bottom.';
        if (v === 38 || v === 32) return 'The 12 cm edges run across the net, not down it. Follow the measuring line: which two lengths take turns down the column?';
        if (v === 28 || v === 16) return 'The four rectangles in the column are not all the same height. Two of them are faces 7 cm tall on the net, and two are 4 cm tall.';
        return 'The measuring line passes four rectangles in a column. Each one is 12 cm across. Work out how tall each of the four is on the net, then add.';
      },
      win: () => '22 cm: ' + mx('4 + 7 + 4 + 7') + '. The column is the back, top, front and bottom of the box, so the width and the height are each used twice.',
      won() { ans.mark('good'); ans.lock(); draw('22 cm'); },
      solve() { ans.set('22'); }
    };
  }
},

/* 13 */ {
  prompt: 'On a die, opposite faces add to 7. This net folds into a die. Which number goes on the blue face?',
  why: () => whyBox(row([tri(N.die, { u: 22, labs: { 3: '2', 1: '6', 0: '5', 2: '3', 4: '1', 5: '4' }, fill: { 4: 'find' } }), tri(N.die, { u: 22, t: 0.45, fill: { 4: 'find' } })]), 17, [
    'Take the 5 as the base. The 6 stands up on its left. The 3 stands up in front, and the blue face swings round from the 3 to stand on the right.',
    'Left and right are opposite, so the blue face is opposite the 6: ' + mx('7 − 6 = 1') + '. The last face is opposite the 3, so it is 4.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeNet(stage, more(D13, { btn: true }));
    const ans = makeAnswer(ctl, 'Number on the blue face =', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 1) return true;
        ans.mark('bad');
        if (isNaN(v)) return NUM;
        if (v === 4) return '4 is ' + mx('7 − 3') + '. But the 3 is joined to the blue face, so on the die the two share an edge: they are neighbours, not opposites. Which face ends up opposite the blue one?';
        if ([2, 3, 5, 6].includes(v)) return 'There is a ' + v + ' on the net already, and a die has each number once. Find the face that ends up opposite the blue one, then use the rule about 7.';
        return 'A die has the numbers 1 to 6. Find the face that ends up opposite the blue one, then use the rule about 7.';
      },
      win: () => '1. With the 5 as the base, the 6 stands up on its left and the blue face comes round to stand on its right, opposite the 6: ' + mx('7 − 6 = 1') + '. Press Fold to watch.',
      won() { ans.mark('good'); ans.lock(); pic.update({ labs: more(D13.labs, { 4: '1' }) }); pic.allowFold(); },
      solve() { ans.set('1'); }
    };
  }
},

/* 14 */ {
  prompt: 'A chocolate box is a triangular prism. It is cut along some of its edges and laid flat. Which drawing could be its net?',
  why: () => whyBox(row([tri(N.choc, { u: 11 }), tri(N.choc, { u: 11, t: 0.55 }), tri(N.choc, { u: 11, t: 1 })]), 19, [
    'The box has 5 faces: 3 long rectangles and 2 triangles. Drawing A has 4 rectangles, so one lands on another.',
    'In C the triangles are on opposite ends of the strip, so one closes each end of the box. In B both fold onto the same end.'
  ]),
  build: pickTile({
    cls: 'nt-three',
    top: netPic({ net: N.choc, t: 1, u: 15, say: 'The chocolate box: a long triangular prism' }),
    tiles: [tile(N.choc4, 'A', 'Drawing A: four long rectangles one under another, with a triangle on each end of the second', T14),
      tile(N.chocSame, 'B', 'Drawing B: three long rectangles one under another, with a triangle on the left end of the first and a triangle on the left end of the third', T14),
      tile(N.choc, 'C', 'Drawing C: three long rectangles one under another, with a triangle on the left end of the first and a triangle on the right end of the third', T14)],
    right: 2,
    fb: ['Count the rectangles in A. The box’s end is a triangle, which has 3 sides, and each side needs one rectangle. Watch it fold: one rectangle lands on another.',
      'B has the right five shapes, so look at where they land. Both triangles are on the same end of the rectangles. Watch it fold: they land on each other, and the other end of the box stays open.', ''],
    win: 'Drawing C: 3 rectangles and 2 triangles, with one triangle to close each end of the box.'
  })
},

/* 15 */ {
  prompt: 'Three students are talking about nets. Agree or disagree with each one.',
  why: () => whyBox(row([tri(N.row6, { u: 15 }), tri(N.row6, { u: 15, t: 1, clash: true })]), 14, [
    'Six squares in a row fold round like a belt. The fifth and sixth squares land on squares that are already there, and two faces of the cube stay open.',
    'A net needs every face of the solid once, and each face has to land in a place of its own.'
  ]),
  build(stage, ctl, ctx) {
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Any six squares joined edge to edge will fold into a cube.”', agree: false,
        hint: 'Think of six squares in a straight row. Where do the fifth and sixth squares land?', why: 'Six squares in a row, or in a 2 by 3 rectangle, land on top of each other when they fold.' },
      { who: who[1], say: '“A triangular prism has 5 faces, so its net has 5 shapes.”', agree: true,
        hint: 'A net shows every face of the solid once. How many faces does a triangular prism have?', why: 'A net has every face once: here, 2 triangles and 3 rectangles.' },
      { who: who[2], say: '“A square pyramid’s net has 1 square and 4 triangles.”', agree: true,
        hint: 'The base of the pyramid is a square. How many sides does it have, and what stands on each one?', why: 'The square is the base, and a triangle stands on each of its 4 sides.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are right. Ava is not: six squares are enough faces for a cube, but they also have to be joined so that no two land on the same face.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Unfolding a cube'], [4, 'Prisms'], [9, 'Pyramids and packaging']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A net is a flat shape that folds into a solid.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = (net, o) => '<span class="art">' + netSvg(Object.assign({ net, pad: [2, 2, 2, 2], say: '' }, o)) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(N.cross, { u: 11 }) + '<span>A net has every face of the solid once.</span></li>' +
    '<li>' + art(N.row6, { u: 16, t: 1, clash: true }) + '<span>The faces must be joined so that no two land on top of each other when it folds. Six squares do not always make a cube.</span></li>' +
    '<li>' + art(N.tri345, { u: 5 }) + '<span>A prism’s net: two matching ends, and a rectangle for each side of the end.</span></li>' +
    '<li>' + art(N.pyr, { u: 5 }) + '<span>A pyramid’s net: one base, and a triangle for each side of the base.</span></li></ul>'));
}
