// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['congruent', 'included angle', 'hypotenuse', 'right angle'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const n1 = v => (+v).toFixed(1);
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const more = (a, b) => Object.assign({}, a, b);
// The number in a typed answer, or NaN. A unit in letters or a degree sign after it, spaces and commas are ignored.
const readNum = s => { s = String(s).trim().replace(/[\s,]/g, '').replace(/(°|[a-z]+)$/i, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? +s : NaN; };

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


// A typed number with its unit after the box. value() is the number typed (readNum), or NaN.
function makeAnswer(host, label, ctx, pre, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ca-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8">' + (post ? '<span>' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => readNum(inp.value),
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number, using digits only.';

// One choice per row (from index-laws). rows: [{ lab, ans, why: [feedback if option 0 was picked, if option 1 was] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="ca-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="ca-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ca-wy"><div class="ca-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ca-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// Put the steps of an argument in order (from angles-in-a-triangle). The steps stay where they are and the student
// numbers them: tap a step to give it the next number, and tap it again to take its number off. items: the steps, as HTML.
// order() lists the item in each place (null for a place not yet filled); mark(k, c) colours the item in place k.
function makeOrder(host, items, ctx) {
  let seq = [], locked = false;                       // seq: the items in the order they were tapped
  const wrap = h('<div class="ca-order"></div>');
  const btns = items.map((t, i) => {
    const b = h('<button type="button" class="ca-tile"><span class="ca-num"></span><span>' + t + '</span></button>');
    b.onclick = () => { if (locked) return; seq = seq.includes(i) ? seq.filter(x => x !== i) : seq.concat(i); draw(); };
    wrap.append(b);
    return b;
  });
  function draw() {
    btns.forEach((b, i) => {
      const k = seq.indexOf(i);
      b.classList.remove('bad', 'good'); b.classList.toggle('on', k >= 0);
      $('.ca-num', b).textContent = k >= 0 ? k + 1 : '';
      b.setAttribute('aria-pressed', k >= 0);
      b.setAttribute('aria-label', (k >= 0 ? 'Step ' + (k + 1) + ': ' : 'Not numbered yet: ') + b.lastChild.textContent);
      b.disabled = locked;
    });
    ctx.touch(seq.length === items.length);
  }
  draw();
  host.append(wrap);
  return {
    order: () => items.map((_, k) => k < seq.length ? seq[k] : null),
    mark: (k, c) => { if (seq[k] != null) btns[seq[k]].classList.add(c); },
    set(a) { seq = a.slice(); draw(); },
    lock() { locked = true; draw(); btns.forEach(b => b.classList.add('good')); }
  };
}

/* ---------- triangles as lists of corners ---------- */
// A shape is a list of corners [[x, y], ...] in order round the shape, in units, with y going up.
const RAD = Math.PI / 180;
const shift = (pts, dx, dy) => pts.map(p => [p[0] + dx, p[1] + dy]);
const grow = (pts, k) => pts.map(p => [p[0] * k, p[1] * k]);
const mirror = pts => pts.map(p => [-p[0] + 0, p[1]]);                                 // a flip: left and right change places
const turn = (pts, deg) => { const a = deg * RAD, c = Math.cos(a), s = Math.sin(a); return pts.map(p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]); };   // anticlockwise about (0, 0)
const box = pts => ({ x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), y1: Math.max(...pts.map(p => p[1])) });
const norm = pts => { const b = box(pts); return shift(pts, -b.x0, -b.y0); };            // moved so that it sits in the corner at (0, 0)
const inside = (q, px) => { let c = false; for (let i = 0, j = px.length - 1; i < px.length; j = i++) { const a = px[i], b = px[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const textW = t => String(t).length * 8.6;
// Three ways to give a triangle. Corner 0 is at (0, 0) and corner 1 is along the bottom from it.
// sss(s0, s1, s2): side 0 (corner 0 to 1), side 1 (corner 1 to 2) and side 2 (corner 2 to 0).
const sss = (s0, s1, s2) => { const x = (s0 * s0 + s2 * s2 - s1 * s1) / (2 * s0); return [[0, 0], [s0, 0], [x, Math.sqrt(s2 * s2 - x * x)]]; };
// sas(s0, deg, s2): sides 0 and 2 with the angle between them, at corner 0.
const sas = (s0, deg, s2) => [[0, 0], [s0, 0], [s2 * Math.cos(deg * RAD), s2 * Math.sin(deg * RAD)]];
// asa(d0, s0, d1): side 0 with the angles at its two ends, corners 0 and 1.
const asa = (d0, s0, d1) => { const s2 = s0 * Math.sin(d1 * RAD) / Math.sin((d0 + d1) * RAD); return [[0, 0], [s0, 0], [s2 * Math.cos(d0 * RAD), s2 * Math.sin(d0 * RAD)]]; };
// a copy turned over (flip) and turned deg degrees anticlockwise: the corners keep their numbers
const pose = (pts, flip, deg) => turn(flip ? mirror(pts) : pts, deg || 0);

// drawShape(P, s): one shape as SVG (from congruent-shapes, with tick marks and bare arcs added). P turns a point in
// units into a point on the page.
// s: { pts, cls: 'obj' (yellow, the first shape), 'two' (purple, a second shape) or 'ghost' (a dashed outline),
//      labs: a letter for each corner, written outside it ('' for none),
//      sides: { i: text } a label outside the side from corner i to the next corner ('6 cm'; a label that starts
//             with ? is the length to find, in blue),
//      ticks: { i: n } n tick marks across the middle of side i (sides with the same number of ticks are equal),
//      angles: { i: text } an arc in corner i with its size written inside the shape ('40°', or '?' in blue),
//      out: [i, ...] the corners whose angle size is written outside the corner (a narrow corner),
//      arcs: { i: n } n bare arcs in corner i (corners with the same number of arcs are equal), ar: the radius of the
//            first arc in pixels (default 15; a smaller one for a small picture),
//      sq: [i, ...] a small square in each of these corners (a right angle) }
function drawShape(P, s) {
  const px = s.pts.map(P), n = px.length, cls = s.cls || 'obj';
  const cx = px.reduce((t, p) => t + p[0], 0) / n, cy = px.reduce((t, p) => t + p[1], 0) / n;
  let out = '<polygon class="ca-sh ' + cls + '" points="' + px.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  const corner = i => {
    const v = px[i], a = px[(i + n - 1) % n], b = px[(i + 1) % n], la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const ua = [(a[0] - v[0]) / la, (a[1] - v[1]) / la], ub = [(b[0] - v[0]) / lb, (b[1] - v[1]) / lb];
    const th = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))), bl = Math.hypot(ua[0] + ub[0], ua[1] + ub[1]) || 1;
    return { v, ua, ub, th, bis: [(ua[0] + ub[0]) / bl, (ua[1] + ub[1]) / bl], sweep: ua[0] * ub[1] - ua[1] * ub[0] > 0 ? 1 : 0 };
  };
  const arc = (c, r, q) => '<path class="ca-arc' + q + '" d="M' + n1(c.v[0] + c.ua[0] * r) + ' ' + n1(c.v[1] + c.ua[1] * r) + 'A' + r + ' ' + r + ' 0 0 ' + c.sweep + ' ' + n1(c.v[0] + c.ub[0] * r) + ' ' + n1(c.v[1] + c.ub[1] * r) + '"/>';
  (s.sq || []).forEach(i => {
    const c = corner(i), k = 9;
    out += '<path class="ca-sq" d="M' + n1(c.v[0] + c.ua[0] * k) + ' ' + n1(c.v[1] + c.ua[1] * k) + 'l' + n1(c.ub[0] * k) + ' ' + n1(c.ub[1] * k) + 'l' + n1(-c.ua[0] * k) + ' ' + n1(-c.ua[1] * k) + '"/>';
  });
  Object.keys(s.arcs || {}).forEach(k => { const c = corner(+k); for (let j = 0; j < s.arcs[k]; j++) out += arc(c, (s.ar || 15) + (s.ar ? 4 : 5) * j, ''); });
  Object.keys(s.angles || {}).forEach(k => {
    const i = +k, t = s.angles[k], q = String(t)[0] === '?' ? ' q' : '', c = corner(i), far = (s.out || []).includes(i);
    const r = far ? -(9 + textW(t) / 2) : Math.max(29, (textW(t) / 2 + (q ? 9 : 5)) / Math.tan(c.th / 2));
    out += arc(c, 15, q) + '<text class="ca-lb' + q + '" x="' + n1(c.v[0] + c.bis[0] * r) + '" y="' + n1(c.v[1] + c.bis[1] * r + 5.5) + '" text-anchor="middle">' + t + '</text>';
  });
  Object.keys(s.ticks || {}).forEach(k => {
    const i = +k, cnt = s.ticks[k], a = px[i], b = px[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
    for (let j = 0; j < cnt; j++) {
      const t = (j - (cnt - 1) / 2) * 5.5, x = (a[0] + b[0]) / 2 + ux * t, y = (a[1] + b[1]) / 2 + uy * t;
      out += '<line class="ca-tk" x1="' + n1(x - uy * 6.5) + '" y1="' + n1(y + ux * 6.5) + '" x2="' + n1(x + uy * 6.5) + '" y2="' + n1(y - ux * 6.5) + '"/>';
    }
  });
  Object.keys(s.sides || {}).forEach(k => {
    const i = +k, t = s.sides[k], q = String(t)[0] === '?' ? ' q' : '', a = px[i], b = px[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d;
    if (inside([m[0] + nx * 3, m[1] + ny * 3], px)) { nx = -nx; ny = -ny; }                // the label goes outside the shape
    const off = ((s.ticks || {})[k] ? 12 : 8) + Math.abs(nx) * textW(t) / 2 + Math.abs(ny) * 9;
    out += '<text class="ca-lb' + q + '" x="' + n1(m[0] + nx * off) + '" y="' + n1(m[1] + ny * off + 5.5) + '" text-anchor="middle">' + t + '</text>';
  });
  if (s.labs) px.forEach((p, i) => {
    if (!s.labs[i]) return;
    const d = Math.hypot(p[0] - cx, p[1] - cy) || 1;
    out += '<text class="ca-lb nm" x="' + n1(p[0] + (p[0] - cx) / d * 14) + '" y="' + n1(p[1] + (p[1] - cy) / d * 14 + 5.5) + '" text-anchor="middle">' + s.labs[i] + '</text>';
  });
  return out;
}

/* ---------- strips and pins ---------- */
// A strip from p to q (pixels): a dark outline under a lighter face (from building-triangles). cls 'two' is purple.
const stripLine = (p, q, cls) => {
  const xy = 'x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"';
  return '<line class="ca-so' + (cls ? ' ' + cls : '') + '" ' + xy + '/><line class="ca-si' + (cls ? ' ' + cls : '') + '" ' + xy + '/>';
};
const pinDot = p => '<circle class="ca-pin" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="3"/>';
const lab = (x, y, anchor, t, cls) => '<text class="ca-lb' + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';

/* ---------- figPic: shapes drawn to scale in one picture ---------- */
// o: { w, h: the size of the picture in units, u: pixels for one unit, org: [x, y] where the point (0, 0) sits,
//      shapes: [shape, ...] as for drawShape,
//      frames: [{ pts, cls, open: true for strips that do not close up }] shapes made of pinned strips,
//      texts: [{ at: [x, y] in units, dx, dy: a shift in pixels, t, cls: 'nm' (a bold letter) or 'cap' }],
//      say: the description }
// figSvg(o, extra) is the picture (extra: more SVG, drawn on top; it gets the same P), figPic(o, cap) the same as HTML.
function figGeo(o) {
  const u = o.u || 22, pad = 8, org = o.org || [0, 0];
  return { u, pad, W: o.w * u + 2 * pad, H: o.h * u + 2 * pad, P: p => [pad + (p[0] + org[0]) * u, pad + (o.h - p[1] - org[1]) * u] };
}
function figSvg(o, extra, live) {
  const g = figGeo(o);
  let s = '';
  (o.shapes || []).forEach(sh => { s += drawShape(g.P, sh); });
  (o.frames || []).forEach(f => {
    const px = f.pts.map(g.P), n = px.length;
    for (let i = 0; i < (f.open ? n - 1 : n); i++) s += stripLine(px[i], px[(i + 1) % n], f.cls);
    px.forEach(p => { s += pinDot(p); });
  });
  (o.texts || []).forEach(t => { const p = g.P(t.at); s += lab(p[0] + (t.dx || 0), p[1] + (t.dy || 0) + 5.5, 'middle', t.t, t.cls); });
  if (extra) s += extra(g);
  return '<svg class="ca-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + (o.say || 'A picture of triangles') + '">' + s + '</svg>';
}
const figW = o => '--ca-w:' + (figGeo(o).W / 15 * (o.s || 1)).toFixed(2) + 'rem';
const figPic = (o, cap) => '<div class="ca-pic" style="' + figW(o) + '">' + figSvg(o) + (cap ? '<p class="ca-cap">' + cap + '</p>' : '') + '</div>';
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const holder = h('<div class="ca-hold">' + html + '</div>');
  host.append(holder);
  return { update(html2) { holder.innerHTML = html2; } };
}

/* ---------- pairPic: shapes side by side (from congruent-shapes) ---------- */
// Two (or more) shapes drawn side by side to the same scale. Each shape is given by its corners in units, wherever
// it is: the picture sets them out from left to right, centred top to bottom.
// o: { shapes: [shape, ...] as for drawShape, u: the most pixels for one unit (default 40; the picture is always
//      made to fit a width of 350), gap: the pixels between shapes (default 40), padX, padY: the margins, for labels,
//      say: the description }
function pairGeo(o) {
  const padX = o.padX == null ? 30 : o.padX, padY = o.padY == null ? 26 : o.padY, gap = o.gap == null ? 40 : o.gap, W = 350;
  const bs = o.shapes.map(s => box(s.pts)), sumW = bs.reduce((t, b) => t + b.x1 - b.x0, 0), maxH = Math.max(...bs.map(b => b.y1 - b.y0));
  const u = Math.min(o.u || 40, (W - 2 * padX - gap * (bs.length - 1)) / sumW);
  let x = (W - sumW * u - gap * (bs.length - 1)) / 2;
  const Ps = bs.map(b => { const x0 = x, top = padY + (maxH - (b.y1 - b.y0)) / 2 * u; x += (b.x1 - b.x0) * u + gap; return p => [x0 + (p[0] - b.x0) * u, top + (b.y1 - p[1]) * u]; });
  return { W, H: 2 * padY + maxH * u, Ps, u };
}
function pairSvg(o) {
  const g = pairGeo(o);
  return '<svg class="ca-svg" viewBox="0 0 ' + g.W + ' ' + n1(g.H) + '" role="img" aria-label="' + (o.say || 'Two triangles side by side') + '">' + o.shapes.map((sh, k) => drawShape(g.Ps[k], sh)).join('') + '</svg>';
}
const pairPic = (o, cap) => '<div class="ca-pic" style="--ca-w:' + (350 / 15 * (o.s || 1)).toFixed(2) + 'rem">' + pairSvg(o) + (cap ? '<p class="ca-cap">' + cap + '</p>' : '') + '</div>';

/* ---------- makeTwin: build a triangle from given facts beside a partner's (from congruence-sss-and-sas) ---------- */
// On the left the student builds a triangle from given facts, drawn to scale. On the right is a partner's triangle
// (purple), built from the same facts and drawn turned over and turned round. A button lays the student's triangle
// on the partner's, to show whether it fits.
// o: { mode: 'sss': three sides. c lies flat, a is hinged at its left end and b at its right end (c the longest);
//                   a slider swings each of a and b, and the free ends snap together when they come close.
//            'ssa': two sides and an angle that is not between them. c lies flat, a thin line leaves its left end
//                   at `ang` degrees, and b is hinged at the right end of c; one slider swings b (from 0 to `max`
//                   degrees up from flat), and it snaps where its free end touches the line. There are two such
//                   places, so two different triangles: the partner's is the smaller one.
//            'asa' (new in this lesson): one side with an angle at each end. c lies flat and a thin arm leaves
//                   each end; a slider turns each arm (from `min` to 90 degrees, in steps of 2). When the left arm
//                   is at A degrees and the right arm at B degrees, the arms cross and close the triangle.
//            'rhs' (new in this lesson): a right angle, the hypotenuse and one other side. The other side, c, lies
//                   flat, a thin upright line leaves its left end at a right angle, and the hypotenuse b is hinged
//                   at the right end; one slider swings b, and it snaps where its free end touches the upright
//                   line. There is one such place.
//      a, b, c, ang, A, B, arm: the length of each arm (asa), min, max, unit: 'cm', k: pixels to a unit,
//      flip, turn: how the partner's triangle is drawn (turned over, then turned `turn` degrees anticlockwise),
//      pad: [top, right, bottom, left] in pixels, gap, ppad: [left, right] room for the partner's labels,
//      angR: how far from the corner the size of the angle is written (ssa), say: the description }
// twinSvg(o, st) is the picture: st = { al, be: the angles of the swinging strips or arms up from flat, idx: which
// triangle is closed (-1 for none; 0, or in ssa 0 for the larger and 1 for the smaller), laid: true when it is
// shown on the partner's triangle }. twinPic(o, st) is a still one as HTML.
// makeTwin(host, o, ctx) returns { met(): a triangle is closed, laid(): it is lying on the partner's now,
//   fits(): and it fits, seen(): { built: [the triangles closed so far], laid: [the ones laid on the partner's] },
//   moved(), solve(i): closes triangle i (default 0) and lays it on the partner's, lock() }.
function twinGeo(o) {
  const mode = o.mode, k = o.k, line = mode === 'ssa' || mode === 'rhs', th = (mode === 'rhs' ? 90 : o.ang || 0) * RAD;
  let sols, xmax, ymax, ray = null;
  if (line) {
    const mid = o.c * Math.cos(th), root = Math.sqrt(o.b * o.b - Math.pow(o.c * Math.sin(th), 2));
    sols = (mode === 'rhs' ? [mid + root] : [mid + root, mid - root]).map(d => [d * Math.cos(th) + 0, d * Math.sin(th)]);
    ray = [(mid + root + 0.9) * Math.cos(th) + 0, (mid + root + 0.9) * Math.sin(th)];
    xmax = Math.max(ray[0], o.max > 90 ? o.c - o.b * Math.cos(o.max * RAD) : o.c); ymax = Math.max(ray[1], o.b);
  } else if (mode === 'asa') {
    sols = [asa(o.A, o.c, o.B)[2]];
    xmax = o.c; ymax = o.arm;
  } else {
    const x = (o.a * o.a + o.c * o.c - o.b * o.b) / (2 * o.c);
    sols = [[x, Math.sqrt(o.a * o.a - x * x)]];
    xmax = o.c; ymax = Math.max(o.a, o.b);
  }
  const tris = sols.map(p => pose([[0, 0], [o.c, 0], p], o.flip, o.turn)), bb = box([].concat(...tris));
  const pad = o.pad || [14, 8, 30, line || mode === 'asa' ? 22 : 46], gap = o.gap == null ? 24 : o.gap, pp = o.ppad || [40, 40];
  const Hu = Math.max(ymax, bb.y1 - bb.y0), x0 = pad[3] + xmax * k + gap + pp[0];
  return { mode, line, sols, ray, tris, pi: mode === 'ssa' ? 1 : 0, pad,
    alpha: Math.atan2(sols[0][1], sols[0][0]) / RAD, betas: sols.map(p => Math.atan2(p[1], o.c - p[0]) / RAD),
    W: x0 + (bb.x1 - bb.x0) * k + pp[1] + pad[1], H: pad[0] + Hu * k + pad[2],
    S: p => [pad[3] + p[0] * k, pad[0] + (Hu - p[1]) * k],
    Q: p => [x0 + (p[0] - bb.x0) * k, pad[0] + (Hu - (p[1] - bb.y0)) * k] };
}
function twinSvg(o, st) {
  const g = twinGeo(o), u = o.unit || 'cm', mode = g.mode, on = st.idx >= 0;
  const al = on && !g.line ? (mode === 'asa' ? o.A : g.alpha) : st.al, be = on ? (mode === 'asa' ? o.B : g.betas[st.idx]) : st.be;
  const A = g.S([0, 0]), B = g.S([o.c, 0]);
  const poly = (cls, pts) => '<polygon class="' + cls + '" points="' + pts.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  const thin = (p, q) => '<line class="ca-ray" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>';
  const arcAt = (P, r, from, to) => '<path class="ca-arc" d="M' + n1(P[0] + r * Math.cos(from * RAD)) + ' ' + n1(P[1] - r * Math.sin(from * RAD)) + 'A' + r + ' ' + r + ' 0 0 0 ' + n1(P[0] + r * Math.cos(to * RAD)) + ' ' + n1(P[1] - r * Math.sin(to * RAD)) + '"/>';
  let s = '';
  if (on) s += poly('ca-tri', [A, B, g.S(g.sols[st.idx])]);
  if (mode === 'asa') {
    // two thin arms, with the size of each angle written under its end of the side
    s += thin(A, g.S([o.arm * Math.cos(al * RAD), o.arm * Math.sin(al * RAD)])) + thin(B, g.S([o.c - o.arm * Math.cos(be * RAD), o.arm * Math.sin(be * RAD)]));
    s += arcAt(A, 20, 0, al) + arcAt(B, 20, 180 - be, 180) + stripLine(A, B) + pinDot(A) + pinDot(B);
    s += lab(A[0] + 2, A[1] + 24, 'middle', Math.round(al) + '°') + lab(B[0] - 2, B[1] + 24, 'middle', Math.round(be) + '°') + lab((A[0] + B[0]) / 2, A[1] + 24, 'middle', o.c + ' ' + u);
  } else {
    const E1 = g.S([o.c - o.b * Math.cos(be * RAD), o.b * Math.sin(be * RAD)]), E0 = g.line ? null : g.S([o.a * Math.cos(al * RAD), o.a * Math.sin(al * RAD)]);
    if (mode === 'ssa') {
      const th = o.ang * RAD, r = o.angR || 60;
      s += thin(A, g.S(g.ray)) + arcAt(A, 24, 0, o.ang) + lab(A[0] + r * Math.cos(th / 2), A[1] - r * Math.sin(th / 2) + 5.5, 'middle', o.ang + '°');
    }
    if (mode === 'rhs') s += thin(A, g.S(g.ray)) + '<path class="ca-sq" d="M' + n1(A[0] + 10) + ' ' + n1(A[1]) + 'v-10h-10"/>';
    s += stripLine(A, B) + (g.line ? '' : stripLine(A, E0)) + stripLine(B, E1);
    if (!g.line && !on) s += '<line class="ca-gap" x1="' + n1(E0[0]) + '" y1="' + n1(E0[1]) + '" x2="' + n1(E1[0]) + '" y2="' + n1(E1[1]) + '"/>';
    s += pinDot(A) + pinDot(B) + (on ? pinDot(E1) : '');
    const sa = Math.sin(al * RAD), ca = Math.cos(al * RAD), sb = Math.sin(be * RAD), cb = Math.cos(be * RAD), off = 19;
    s += lab((A[0] + B[0]) / 2, A[1] + 24, 'middle', o.c + ' ' + u);
    if (!g.line) s += lab((A[0] + E0[0]) / 2 - sa * off, (A[1] + E0[1]) / 2 - ca * off + 5, sa > 0.25 ? 'end' : 'middle', o.a + ' ' + u);
    s += lab((B[0] + E1[0]) / 2 + sb * off, (B[1] + E1[1]) / 2 - cb * off + 5, sb > 0.25 ? 'start' : 'middle', o.b + ' ' + u);
  }
  // the partner's triangle, and the student's lying on it
  // (in ssa a triangle that does not fit covers the label of the partner's shorter side, so that label is left out then)
  const cu = o.c + ' ' + u, bu = o.b + ' ' + u;
  const marks = mode === 'ssa' ? { sides: on && st.laid && st.idx !== g.pi ? { 0: cu } : { 0: cu, 1: bu }, angles: { 0: o.ang + '°' }, out: [0] }
    : mode === 'rhs' ? { sides: { 0: cu, 1: bu }, sq: [0] }
    : mode === 'asa' ? { sides: { 0: cu }, angles: { 0: o.A + '°', 1: o.B + '°' } }
    : { sides: { 0: cu, 1: bu, 2: o.a + ' ' + u } };
  s += drawShape(g.Q, more({ pts: g.tris[g.pi], cls: 'two' }, marks));
  if (on && st.laid) s += poly('ca-laid' + (st.idx === g.pi ? ' fit' : ''), g.tris[st.idx].map(g.Q));
  const said = o.say || ('On the left, strips to build a triangle. On the right, a partner’s purple triangle built from the same facts, turned over and turned round.');
  return '<svg class="ca-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="img" aria-label="' + said + (on ? ' The triangle is closed.' : ' The triangle is not closed yet.') +
    (on && st.laid ? (st.idx === g.pi ? ' Laid on the partner’s triangle, it fits exactly.' : ' Laid on the partner’s triangle, it does not fit: it is larger.') : '') + '">' + s + '</svg>';
}
const twinW = o => '--ca-w:' + (twinGeo(o).W / 15).toFixed(2) + 'rem';
const twinPic = (o, st) => '<div class="ca-pic" style="' + twinW(o) + '">' + twinSvg(o, st) + '</div>';
function makeTwin(host, o, ctx) {
  o = more({ unit: 'cm', max: 90, min: 0 }, o);
  const g = twinGeo(o), mode = g.mode, u = o.unit, tol = 0.035 * o.c + 0.1;
  const raw = g.line ? [0, o.max] : [90, 90];              // what the sliders say; the picture shows the snapped state
  let laid = false, locked = false, moved = false;
  const seen = { built: [], laid: [] };
  const sl = (i, name, say, min, max, step) => '<div class="slider ca-sl"><span class="end">' + name + '</span><input type="range" data-i="' + i + '" min="' + min + '" max="' + max + '" step="' + step + '" aria-label="' + say + '"></div>';
  const strip = len => 'Angle of the ' + len + ' ' + u + ' strip, in degrees up from flat';
  const wrap = h('<div class="ca-twin"><div class="ca-pic" style="' + twinW(o) + '"></div><p class="ca-read" aria-live="polite"></p><div class="ca-sls">' +
    (g.line ? sl(1, 'Swing the ' + o.b + ' ' + u + ' strip', strip(o.b), 0, o.max, 1)
      : mode === 'asa' ? sl(0, 'Left angle', 'The angle at the left end of the side, in degrees', o.min, 90, 2) + sl(1, 'Right angle', 'The angle at the right end of the side, in degrees', o.min, 90, 2)
      : sl(0, 'Left strip', strip(o.a), 0, 90, 1) + sl(1, 'Right strip', strip(o.b), 0, 90, 1)) +
    '<button type="button" class="ca-b" disabled>Lay my triangle on my partner’s</button></div></div>');
  const pic = $('.ca-pic', wrap), read = $('.ca-read', wrap), inps = [...wrap.querySelectorAll('input')], btn = $('.ca-b', wrap);
  const gap = () => Math.hypot(o.a * Math.cos(raw[0] * RAD) - (o.c - o.b * Math.cos(raw[1] * RAD)), o.a * Math.sin(raw[0] * RAD) - o.b * Math.sin(raw[1] * RAD));
  const idx = () => g.line ? g.betas.findIndex(b => Math.abs(raw[1] - b) <= 2.2) : mode === 'asa' ? (raw[0] === o.A && raw[1] === o.B ? 0 : -1) : (gap() < tol ? 0 : -1);
  const line = mode === 'rhs' ? 'upright line' : 'sloping line';
  function draw() {
    const i = idx();
    if (i >= 0 && !seen.built.includes(i)) seen.built.push(i);
    pic.innerHTML = twinSvg(o, { al: raw[0], be: raw[1], idx: i, laid });
    read.innerHTML = i < 0 ? (g.line ? 'Swing the ' + o.b + ' ' + u + ' strip until its free end touches the ' + line + '.'
        : mode === 'asa' ? 'The angles are ' + raw[0] + '° and ' + raw[1] + '°. Set them to ' + o.A + '° and ' + o.B + '°.' : 'Gap between the free ends: ' + gap().toFixed(1) + ' ' + u + '.')
      : !laid ? (g.line ? 'The free end touches the line: a triangle.' : mode === 'asa' ? 'The angles are ' + o.A + '° and ' + o.B + '°: the arms close a triangle.' : 'The free ends meet: a triangle.')
      : i === g.pi ? 'Turned over and turned round, your triangle is <b>an exact fit</b>.' : 'Your triangle <b>does not fit</b> on your partner’s.';
    inps.forEach(inp => { const j = +inp.dataset.i; inp.value = Math.round(raw[j]); inp.style.setProperty('--fill', ((raw[j] - +inp.min) / (+inp.max - +inp.min) * 100) + '%'); });
    btn.disabled = locked || i < 0 || laid;
  }
  inps.forEach(inp => inp.addEventListener('input', () => {
    if (locked) return;
    raw[+inp.dataset.i] = +inp.value; moved = true; laid = false;
    draw(); ctx.touch(true);
  }));
  btn.addEventListener('click', () => {
    const i = idx();
    if (locked || i < 0) return;
    laid = true; if (!seen.laid.includes(i)) seen.laid.push(i);
    draw(); ctx.touch(true);
  });
  draw();
  host.append(wrap);
  return {
    met: () => idx() >= 0, laid: () => laid && idx() >= 0, fits: () => laid && idx() === g.pi, seen: () => seen, moved: () => moved,
    solve(i) {
      i = i || 0;
      if (mode === 'asa') { raw[0] = o.A; raw[1] = o.B; } else { raw[1] = g.betas[i]; if (!g.line) raw[0] = g.alpha; }
      laid = true; if (!seen.built.includes(i)) seen.built.push(i); if (!seen.laid.includes(i)) seen.laid.push(i); draw();
    },
    lock() { locked = true; $('.ca-sls', wrap).hidden = true; draw(); }
  };
}

/* ---------- cards ---------- */
// A single-choice card, or one part of a two-part card. q: { draw(stage, p1), items, ans, fb, win, cls, done(pic, p1), recap }
const choice = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.cls) ch.wrap.classList.add(q.cls);
  return Object.assign({
    pic,
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic, p1); },
    solve() { ch.set([q.ans]); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// A card with one typed number under the picture. q: { draw(stage, p1), label, post, ans, fb(v), hint, win, done(pic) }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const ans = makeAnswer(ctl, q.label, ctx, '', q.post);
  return {
    pic,
    check() {
      const v = ans.value();
      if (isNaN(v)) { ans.mark('bad'); return NUM; }
      if (v === q.ans) return true;
      ans.mark('bad');
      return (q.fb && q.fb(v)) || q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic); },
    solve() { ans.set(String(q.ans)); }
  };
};

// One choice per row, under a picture. q: { draw(stage), rows, opts, win, recap }
const picked = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const pk = makePick(ctl, q.rows, q.opts, ctx);
  if (q.cls) ctl.lastElementChild.classList.add(q.cls);
  return Object.assign({ pic, check: () => pk.judge(), win: () => q.win, won() { pk.won(); }, solve() { pk.solve(); } }, q.recap ? { recap: () => q.recap } : {});
};

// the pictures: every triangle is drawn to scale from its numbers (card 1 says where it is not)
const cm = v => v + ' cm';
// 1: two triangles with angles of 40°, 60° and 80°. Ava's has a 4 cm side between the 40° and 60° angles, Ben's a 7 cm one
const A1 = { 0: '40°', 1: '60°', 2: '80°' }, T1 = asa(40, 6, 60);
const P1 = { gap: 60, u: 20, shapes: [{ pts: T1, angles: A1 }, { pts: T1, cls: 'two', angles: A1 }],
  say: 'Ava’s yellow triangle and Ben’s purple triangle, not drawn to scale. Each has angles of 40, 60 and 80 degrees' };
const P1T = { w: 8.6, h: 5.4, u: 26, org: [0.8, 0.6], shapes: [{ pts: asa(40, 7, 60), cls: 'two' }, { pts: asa(40, 4, 60) }],
  say: 'The two triangles drawn to scale, with Ava’s yellow triangle lying on Ben’s purple one in the same corner. Ava’s triangle covers only part of Ben’s: its sides are shorter' };
// 2: a 7 cm side with angles of 50° and 60° at its ends
const TW2 = { mode: 'asa', c: 7, A: 50, B: 60, arm: 7.2, min: 20, k: 17, flip: true, turn: 110, ppad: [36, 40], gap: 18,
  say: 'On the left, a 7 centimetre side lies flat, with a thin arm leaving each end. On the right is a partner’s purple triangle with a 7 centimetre side and angles of 50 and 60 degrees at its ends, turned over and turned round.' };
// 3 and the first bridge: two angles (one arc, two arcs) and the side between them (one tick)
const T3 = asa(50, 6, 75), M3 = { ticks: { 0: 1 }, arcs: { 0: 1, 1: 2 } };
const P3 = { gap: 56, s: 0.85, shapes: [more({ pts: T3 }, M3), more({ pts: pose(T3, true, 140), cls: 'two' }, M3)],
  say: 'Two triangles. In each, one angle is marked with one arc, another with two arcs, and the side between those two angles is marked with a tick. The purple triangle is turned over and turned round' };
// 5: angles of 35° and 100°, and a 6 cm side opposite the 35° angle, in both triangles
const T5 = asa(35, 6 * Math.sin(45 * RAD) / Math.sin(35 * RAD), 100), M5 = { angles: { 0: '35°', 1: '100°' }, sides: { 1: cm(6) }, out: [0] };
const P5 = v => ({ gap: 40, padX: 44, s: 0.88, shapes: [Object.assign({ pts: T5 }, M5, v ? { angles: { 0: '35°', 1: '100°', 2: '45°' } } : {}), Object.assign({ pts: pose(T5, true, 250), cls: 'two' }, M5, v ? { angles: { 0: '35°', 1: '100°', 2: '45°' } } : {})],
  say: 'Two triangles. Each has an angle of 35 degrees and an angle of 100 degrees, and a 6 centimetre side that is opposite the 35 degree angle' + (v ? '. The third angle of each is 45 degrees' : '') });
// 6: angles of 40° and 75° in both. The 5 cm side is opposite the 40° angle in one and opposite the 75° angle in the other
const T6A = asa(40, 5 * Math.sin(65 * RAD) / Math.sin(40 * RAD), 75), T6B = asa(40, 5 * Math.sin(65 * RAD) / Math.sin(75 * RAD), 75), A6 = { 0: '40°', 1: '75°' };
const P6 = { gap: 64, padX: 40, shapes: [{ pts: T6A, angles: A6, sides: { 1: cm(5) } }, { pts: pose(T6B, true, 180), cls: 'two', angles: A6, sides: { 2: cm(5) }, out: [0] }],
  say: 'Two triangles, each with angles of 40 and 75 degrees. In the yellow triangle the 5 centimetre side is opposite the 40 degree angle. In the purple triangle, which is smaller, the 5 centimetre side is opposite the 75 degree angle' };
// 7: a right angle, a hypotenuse of 10 cm and another side of 6 cm
const TW7 = { mode: 'rhs', c: 6, b: 10, max: 90, k: 12, flip: true, turn: 215, gap: 40, ppad: [40, 44],
  say: 'On the left, a 6 centimetre strip lies flat. A thin upright line leaves its left end at a right angle, and a 10 centimetre strip is hinged at its right end. On the right is a partner’s purple right-angled triangle with a hypotenuse of 10 centimetres and another side of 6 centimetres, turned over and turned round.' };
const R7 = [[0, 0], [6, 0], [0, 8]];
const P7W = { gap: 70, padX: 44, u: 14, shapes: [{ pts: R7, sq: [0], sides: { 0: cm(6), 1: cm(10) } }, { pts: R7.map(p => [p[0], -p[1]]), cls: 'ghost', sq: [0], sides: { 0: cm(6), 1: cm(10) } }],
  say: 'A right-angled triangle with a hypotenuse of 10 centimetres and another side of 6 centimetres, and beside it the same triangle drawn upside down as a dashed outline' };
// 8: four pairs. A: two angles and the side between them. B: a right angle, the hypotenuse and another side.
// C: three angles, in two sizes. D: two sides and the angle between them. Part 2: pair B with sides of 8 cm and 17 cm
const TA = asa(45, 3.4, 70), TB = [[0, 0], [3.4, 0], [0, 3.4 * 8 / 15]], TC = asa(50, 3.4, 60), TD = sas(3.4, 55, 2.7);
const MA = { ticks: { 0: 1 }, arcs: { 0: 1, 1: 2 }, ar: 11 }, MB = { sq: [0], ticks: { 1: 1, 2: 2 } }, MC = { arcs: { 0: 1, 1: 2, 2: 3 }, ar: 10 }, MD = { ticks: { 0: 1, 2: 2 }, arcs: { 0: 1 }, ar: 11 };
const put = (pts, cx, y0) => { const b = box(pts); return shift(pts, cx - (b.x0 + b.x1) / 2, y0 - b.y0); };
const P8 = { w: 16.4, h: 8.1, u: 20, shapes: [
  more({ pts: put(TA, 2.1, 5.3) }, MA), more({ pts: put(pose(TA, true, 180), 6.1, 5.3), cls: 'two' }, MA),
  more({ pts: put(TB, 10.3, 5.3) }, MB), more({ pts: put(pose(TB, true, 0), 14.3, 5.3), cls: 'two' }, MB),
  more({ pts: put(TC, 2.1, 1.1) }, MC), more({ pts: put(pose(grow(TC, 0.72), false, 180), 6.1, 1.1), cls: 'two' }, MC),
  more({ pts: put(TD, 10.3, 1.1) }, MD), more({ pts: put(pose(TD, true, 180), 14.3, 1.1), cls: 'two' }, MD)],
  texts: [{ at: [4.1, 4.45], t: 'Pair A', cls: 'cap' }, { at: [12.3, 4.45], t: 'Pair B', cls: 'cap' }, { at: [4.1, 0.3], t: 'Pair C', cls: 'cap' }, { at: [12.3, 0.3], t: 'Pair D', cls: 'cap' }],
  say: 'Four pairs of triangles, each a yellow triangle beside a purple one. Pair A: two angles are marked equal, and the side between them. Pair B: each triangle has a right angle; the hypotenuses are marked equal and one other side is marked equal. Pair C: all three angles are marked equal and no sides; the purple triangle is smaller. Pair D: two sides are marked equal, and the angle between them' };
const R8 = [[0, 0], [15, 0], [0, 8]];
const P8B = v => ({ gap: 56, padX: 50, shapes: [{ pts: R8, sq: [0], ticks: { 1: 1, 2: 2 }, sides: { 1: cm(17), 2: cm(8) } }, { pts: pose(R8, true, 90), cls: 'two', sq: [0], ticks: { 1: 1, 2: 2 }, sides: { 0: v } }],
  say: 'Pair B, drawn larger. In the yellow right-angled triangle the hypotenuse, with one tick, is 17 centimetres and the side with two ticks is 8 centimetres. The purple triangle is turned over and turned round. Its side with no ticks is ' + (v === '?' ? 'marked with a question mark' : '15 centimetres') });
// the second bridge: a right angle, the hypotenuse and one other side
const R9 = [[0, 0], [5.6, 0], [0, 3.4]];
const P9 = { gap: 56, shapes: [more({ pts: R9 }, MB), more({ pts: pose(R9, true, 120), cls: 'two' }, MB)],
  say: 'Two right-angled triangles. In each, the hypotenuse is marked with one tick and one of the other sides with two ticks' };
// 10: two sides and an angle that is not between them
const T10 = sss(7, 4, 5), M10 = { ticks: { 0: 1, 2: 2 }, arcs: { 1: 1 } };
const P10 = { gap: 56, shapes: [more({ pts: T10 }, M10), more({ pts: pose(T10, true, 165), cls: 'two' }, M10)],
  say: 'Two triangles. In each, two sides are marked with ticks and one angle is marked with an arc. The marked angle is at the end of the longest side, not between the two marked sides' };
// 11 and 12: triangle ABC with AB = AC = 13 cm and BC = 10 cm, and its height AD
const I = { A: [5, 12], B: [0, 0], C: [10, 0], D: [5, 0] };
const P11 = (v, u) => ({ w: 14.6, h: 15.4, u: u || 10.5, org: [2.3, 2.4], shapes: [
  { pts: [I.A, I.B, I.D], ticks: { 0: 1 }, sides: more({ 0: cm(13) }, v ? { 1: v } : {}), sq: [2] }, { pts: [I.A, I.D, I.C], cls: 'two', ticks: { 2: 1 }, sides: { 2: cm(13) }, sq: [1] }],
  texts: [{ at: I.A, dy: -13, t: 'A', cls: 'nm' }, { at: I.B, dx: -13, t: 'B', cls: 'nm' }, { at: I.C, dx: 13, t: 'C', cls: 'nm' }, { at: I.D, dx: 11, dy: 15, t: 'D', cls: 'nm' }],
  say: 'Triangle A B C with A at the top. A B and A C are each 13 centimetres. The height A D meets the bottom side B C at a right angle, making a yellow triangle A B D and a purple triangle A C D' + (v ? '. The length B D is ' + (v === '?' ? 'marked with a question mark' : '5 centimetres') : '') });
// 13: triangles ABC and DEF with angles of 50° and 60° in each, in two sizes
const T13 = asa(50, 6, 60);
const P13 = { gap: 50, padX: 34, shapes: [{ pts: T13, labs: ['A', 'B', 'C'], angles: { 0: '50°', 1: '60°' } }, { pts: grow(T13, 0.7), cls: 'two', labs: ['D', 'E', 'F'], angles: { 0: '50°', 1: '60°' } }],
  say: 'Triangle A B C and a smaller triangle D E F. The angles at A and D are 50 degrees and the angles at B and E are 60 degrees' };

const TESTS = ['SSS', 'SAS', 'ASA', 'RHS', 'Not enough'];
// feedback for a wrong test chosen for a pair: what that test would need
const need = (pair, none) => [
  'SSS needs three pairs of equal sides. How many sides are marked in each triangle of pair ' + pair + '?',
  'SAS needs two pairs of equal sides with the angle between them. Count the marked sides in each triangle of pair ' + pair + '.',
  'ASA needs two pairs of equal angles and a pair of matching sides. Count the marked angles and the marked sides in pair ' + pair + '.',
  'RHS needs a right angle in each triangle. Is one marked in pair ' + pair + '?', none];

const cards = [

/* 1 */ {
  prompt: 'Ava’s triangle and Ben’s triangle both have angles of 40°, 60° and 80°. The pictures are not drawn to scale. Must the two triangles be congruent?',
  sub: 'A house plan and the house have the same angles. They are not the same size.',
  why: () => whyBox(figPic(P1T), 15, [
    'Drawn to scale, Ava’s triangle has the same three angles as Ben’s, but every side is shorter. It covers only part of Ben’s triangle.',
    'Three angles fix the shape of a triangle. They do not fix its size, so they cannot show that two triangles are congruent.'
  ]),
  build(stage, ctl, ctx) {
    const wrap = h('<div class="ca-twin"><div class="ca-hold">' + pairPic(P1, 'Not drawn to scale') + '</div><button type="button" class="ca-b" disabled>Lay Ava’s triangle on Ben’s</button></div>');
    stage.append(wrap);
    const btn = $('.ca-b', wrap);
    const show = () => { $('.ca-hold', wrap).innerHTML = figPic(P1T, 'Drawn to scale: Ava’s triangle on Ben’s'); btn.hidden = true; };
    btn.onclick = show;
    const ch = makeChoices(ctl, ['Yes', 'No: they can be different sizes'], ctx);
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad'); btn.disabled = false;
        return 'Test it. The button under the picture lays Ava’s triangle on Ben’s, drawn to scale. Does it fit exactly?';
      },
      win: () => 'The same three angles give the same shape, but Ava’s triangle is smaller than Ben’s. Equal angles do not make triangles congruent.',
      won() { ch.mark(1, 'good'); ch.lock(); show(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 2 */ {
  prompt: 'This time one side is known as well: a 7 cm side with an angle of 50° at its left end and 60° at its right end. Build the triangle, then lay it on your partner’s. Does it fit?',
  why: () => whyBox(twinPic(TW2, { idx: 0, laid: true }), 21, [
    'With the 7 cm side flat, the arm at 50° and the arm at 60° can cross at only one point. There is no other triangle to build.',
    'Your partner’s triangle is the same one, turned over and turned round. The side fixes the size, and the two angles fix the shape.'
  ]),
  build(stage, ctl, ctx) {
    const tw = makeTwin(stage, TW2, ctx);
    return {
      check() {
        if (tw.fits()) return true;
        return tw.met() ? 'Your triangle is built. Now use the button to lay it on your partner’s triangle.'
          : 'The arms are not at the given angles yet. Set the left angle to 50° and the right angle to 60°: the sizes are written under the ends of the 7 cm side.';
      },
      win: () => 'Your triangle fits exactly on your partner’s. A 7 cm side with angles of 50° and 60° at its ends makes only one triangle.',
      won() { tw.lock(); },
      solve() { tw.solve(0); }
    };
  }
},

/* 3 */ {
  prompt: 'The marks show two pairs of equal angles, and a pair of equal sides that lie between those angles. Are the two triangles congruent?',
  why: () => whyBox(pairPic(P3), 21, [
    'Each triangle could be built from the same facts: the marked side laid flat, with an arm at each end set to the marked angles.',
    'The two arms cross at only one point, so only one triangle can be built. The purple triangle is the yellow one turned over and turned round.'
  ]),
  build: choice({
    draw: stage => makePic(stage, pairPic(P3)),
    items: ['No', 'Yes', 'There is not enough information'], ans: 1, cls: 'ca-three',
    fb: ['The purple triangle faces a different way, but a congruent shape can be turned round or turned over. Think of the triangle you built from one side and its two arms: how many different triangles were possible?', '',
      'Only one side is marked, but think of the triangle you built on the last card. How many triangles could you build from one side and the angles at its ends?'],
    win: 'A side and the angles at its two ends make only one triangle, so these two triangles are congruent.',
    recap: 'The two triangles are congruent.'
  }),
  then: {
    prompt: 'What is the reason?',
    why: () => whyBox(pairPic(P3), 21, [
      'The marks show two pairs of angles and the pair of sides between them: angle, side, angle. Only one side is marked, so SAS cannot be the reason.',
      'AAA is not a test at all. Triangles with the same three angles can be different sizes.'
    ]),
    build: choice({
      draw: (stage, p1) => p1.pic,
      items: ['SAS: two sides and the angle between them', 'AAA: all three angles', 'ASA: two angles and the side between them'], ans: 2, cls: 'ca-one',
      fb: ['SAS needs two pairs of equal sides. How many sides are marked in each triangle?',
        'Think of Ava’s and Ben’s triangles. They had the same three angles. Were they congruent?', ''],
      win: 'Two pairs of angles and the sides between them are equal. The reason is written ASA, for angle, side, angle.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>ASA</b> (angle, side, angle): if two angles and a <b>matching side</b> of one triangle are equal to two angles and the matching side of another, the triangles are <b>congruent</b>.',
  sub: 'Three angles alone fix the <b>shape</b> of a triangle but not its <b>size</b>. There is no AAA test.',
  show(stage) { stage.append(h(pairPic(P3))); }
},

/* 5 */ {
  prompt: 'Each triangle has angles of 35° and 100°, and a 6 cm side opposite the 35° angle. That side is not between the two given angles. Are the triangles congruent?',
  why: () => whyBox(pairPic(P5(true)), 21, [
    'The angles of a triangle add to 180°, so the third angle of each is ' + mx('180° − 35° − 100° = 45°') + '.',
    'Now the 6 cm side lies between the 100° and 45° angles in both triangles: two angles and the side between them. The triangles are congruent by ASA.'
  ]),
  build: choice({
    draw: stage => makePic(stage, pairPic(P5(false))),
    items: ['No: the equal side is not between the equal angles', 'Yes: the third angles are equal too, so the side is between two pairs of equal angles', 'There is not enough information'], ans: 1, cls: 'ca-one',
    fb: ['The 6 cm side is not between the 35° and 100° angles. But two angles of each triangle are known. What does that tell you about the third angle?', '',
      'Two angles of each triangle are known. What must the third angle of each be? Where does the 6 cm side lie then?'],
    win: 'The third angle of each triangle is 45°, so the 6 cm side lies between the 100° and 45° angles in both. They are congruent by ASA.'
  })
},

/* 6 */ {
  prompt: 'Both triangles have angles of 40° and 75°, and both have a 5 cm side. Must the two triangles be congruent?',
  sub: 'Look at where the 5 cm side is in each triangle.',
  why: () => whyBox(pairPic(P6), 21, [
    'In the yellow triangle the 5 cm side is opposite the 40° angle. In the purple triangle it is opposite the 75° angle.',
    'The equal sides are not in matching positions, so ASA does not apply. The triangles are the same shape, and the purple one is smaller.'
  ]),
  build: choice({
    draw: stage => makePic(stage, pairPic(P6)),
    items: ['Yes', 'No'], ans: 1,
    fb: ['In the yellow triangle the 5 cm side is opposite the 40° angle. Which angle is it opposite in the purple triangle?', ''],
    win: 'The 5 cm sides are opposite different angles, so they are not matching sides. The triangles have the same angles and different sizes.'
  })
},

/* 7 */ {
  prompt: 'The facts are a right angle, a hypotenuse of 10 cm and one other side of 6 cm. Swing the 10 cm strip to build a triangle. How many different triangles fit these facts?',
  why: () => whyBox(pairPic(P7W), 19, [
    'The 10 cm strip touches the upright line at only one point above the 6 cm side. By Pythagoras’ theorem the third side must be 8 cm, since ' + mx('10² − 6² = 64') + '.',
    'It would touch again below the 6 cm side, but that triangle is the first one turned over, so it is congruent to it.'
  ]),
  build(stage, ctl, ctx) {
    const tw = makeTwin(stage, TW7, { touch() {} });
    const ch = makeChoices(ctl, ['One', 'Two'], ctx);
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        return tw.seen().built.length ? 'Swing the 10 cm strip through its whole range again. In how many places does its free end touch the upright line?'
          : 'Build it first: swing the 10 cm strip until its free end touches the upright line. Then keep swinging. Does it touch the line anywhere else?';
      },
      win: () => 'Only one triangle fits. A right angle, the hypotenuse and one other side fix the triangle.',
      won() { ch.mark(0, 'good'); ch.lock(); if (!tw.met()) tw.solve(0); tw.lock(); },
      solve() { tw.solve(0); ch.set([0]); }
    };
  }
},

/* 8 */ {
  prompt: 'The marks show equal sides and angles. Do they prove each pair congruent? Choose a test, or not enough.',
  why: () => whyBox(figPic(P8), 22, [
    'Pair A: two angles and the side between them (ASA). Pair B: a right angle, the hypotenuse and one other side (RHS). Pair D: two sides and the angle between them (SAS).',
    'Pair C has three pairs of equal angles and no sides. That fixes the shape but not the size: the purple triangle is smaller. It is not enough.'
  ]),
  build: picked({
    draw: stage => makePic(stage, figPic(P8)),
    opts: TESTS, cls: 'ca-two',
    rows: [
      { lab: 'Pair A', ans: 2, why: need('A', 'Two angles and the side between them are marked. How many triangles could you build from a side and the angles at its ends?') },
      { lab: 'Pair B', ans: 3, why: [need('B')[0], 'Two sides are marked in pair B, but SAS needs the angle between them. Is the right angle between the two marked sides?', need('B')[2], '', 'Each triangle of pair B has a right angle, and two sides are marked. Which side is opposite the right angle?'] },
      { lab: 'Pair C', ans: 4, why: ['SSS needs three pairs of equal sides. Is any side marked in pair C?', 'SAS needs two pairs of equal sides. Is any side marked in pair C?',
        'ASA needs a pair of matching sides as well as the angles. Is any side marked in pair C?', 'RHS needs a right angle in each triangle. Is one marked in pair C?', ''] },
      { lab: 'Pair D', ans: 1, why: need('D', 'Two sides and the angle between them are marked. How many ways can the third side join their ends?') }],
    win: 'Pair A is congruent by ASA, pair B by RHS and pair D by SAS. Pair C has only equal angles, which is not enough.',
    recap: 'Pair A: ASA. Pair B: RHS. Pair C: not enough. Pair D: SAS.'
  }),
  then: {
    prompt: 'Here is pair B again. The triangles are congruent by RHS. How long is the side marked ?',
    sub: 'Use Pythagoras’ theorem.',
    why: () => whyBox(pairPic(P8B('15 cm')), 21, [
      'The side marked ? has no ticks, so it matches the side of the yellow triangle with no ticks: the third side.',
      'In the yellow triangle, ' + mx('17² − 8² = 289 − 64 = 225') + ' and ' + mx('√225 = 15') + '. Matching sides are equal, so the side marked ? is 15 cm.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.update(pairPic(P8B('?'))); return p1.pic; },
      label: 'Side marked ? =', post: 'cm', ans: 15,
      fb: v => v === 8 ? '8 cm is the side with two ticks. The side marked ? has no ticks, so it matches the side of the yellow triangle that has no ticks.'
        : v === 17 ? '17 cm is the hypotenuse, the side with one tick. The side marked ? has no ticks.'
        : v === 9 ? '9 is ' + mx('17 − 8') + '. In a right-angled triangle it is the squares of the sides that are taken away, not the sides.'
        : v === 25 ? '25 is ' + mx('17 + 8') + '. The third side of a right-angled triangle is shorter than the hypotenuse. Work with the squares of the sides.'
        : v === 225 ? '225 is the square of the side. What number squared gives 225?'
        : v === 353 || Math.abs(v - 18.8) < 0.06 || v === 19 ? 'Adding the squares gives the hypotenuse. Here the hypotenuse is already known: it is 17 cm. Which way round does the working go for a shorter side?' : '',
      hint: 'The side marked ? matches the third side of the yellow triangle. Find it from the 17 cm hypotenuse and the 8 cm side with Pythagoras’ theorem.',
      win: 'The side marked ? matches the third side of the yellow triangle, which is 15 cm.',
      done: pic => pic.update(pairPic(P8B('15 cm')))
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>RHS</b>: if two triangles each have a <b>right angle</b>, and their <b>hypotenuses</b> and one other pair of sides are equal, the triangles are <b>congruent</b>.',
  sub: 'The four tests for congruent triangles are <b>SSS</b>, <b>SAS</b>, <b>ASA</b> and <b>RHS</b>.',
  show(stage) { stage.append(h(pairPic(P9))); }
},

/* 10 */ {
  prompt: 'The marks show two pairs of equal sides and a pair of equal angles. The marked angles are not the included angles. What can you say?',
  why: () => whyBox(pairPic(P10), 21, [
    'SAS needs the included angle, the one between the two marked sides. Here the marked angle is at the far end of one of them.',
    'Two sides and an angle that is not between them can make two different triangles, so these marks are not enough. (A right angle is one exception: that is RHS.)'
  ]),
  build: choice({
    draw: stage => makePic(stage, pairPic(P10)),
    items: ['The triangles are congruent by SAS', 'The triangles are congruent by ASA', 'There is not enough information'], ans: 2, cls: 'ca-one',
    fb: ['SAS needs the angle between the two marked sides. Find the marked angle. Which two sides is it between?',
      'ASA needs two pairs of equal angles. How many angles are marked in each triangle?', ''],
    win: 'The marked angle is not between the marked sides and it is not a right angle, so no test applies. There is not enough information.'
  })
},

/* 11 */ {
  prompt: 'In triangle ABC, AB and AC are both 13 cm and BC is 10 cm. The height AD meets BC at a right angle. How long is BD?',
  why: () => whyBox(figPic(P11('5 cm')), 12, [
    'Triangles ABD and ACD each have a right angle at D. Their hypotenuses AB and AC are both 13 cm, and AD is a side of both. So they are congruent by RHS.',
    'BD and CD are matching sides, so they are equal. Together they make the 10 cm side BC, so each is 5 cm.'
  ]),
  build: typed({
    draw: stage => makePic(stage, figPic(P11('?'), 'BC = 10 cm')),
    label: 'BD =', post: 'cm', ans: 5,
    fb: v => v === 10 ? '10 cm is the whole side BC. BD is only the part from B to D. How do BD and CD compare?'
      : v === 13 ? '13 cm is AB, the hypotenuse of triangle ABD. BD is the side along the bottom.'
      : v === 12 ? '12 cm is the length of the height AD. The question asks for BD, along the bottom. How do BD and CD compare?'
      : v === 3 ? '3 is ' + mx('13 − 10') + '. Nothing is taken away here. Compare triangles ABD and ACD: what do you know about BD and CD?'
      : v === 6.5 ? '6.5 is half of 13 cm. Which side does D cut into two parts: AB, or BC?' : '',
    hint: 'Compare triangles ABD and ACD. Each has a right angle at D, a 13 cm hypotenuse and the side AD. What does that tell you about BD and CD?',
    win: 'Triangles ABD and ACD are congruent by RHS, so ' + mx('BD = CD') + '. The height cuts the 10 cm side in half: BD is 5 cm.',
    done: pic => pic.update(figPic(P11('5 cm'), 'BC = 10 cm'))
  })
},

/* 12 */ {
  prompt: 'Put the steps in order to show why the height AD cuts BC in half.',
  sub: 'The three facts can go in any order.',
  why: () => whyBox(figPic(P11('5 cm')), 12, [
    'First come the three facts: a right angle in each triangle, equal hypotenuses, and one other pair of equal sides (AD is in both).',
    'Then the test can be named (RHS). Only after the triangles are known to be congruent can their other matching sides, BD and CD, be called equal.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(figPic(P11(null, 7))));
    const od = makeOrder(ctl, ['So ' + mx('BD = CD') + ': matching sides of congruent triangles.', mx('AB = AC') + ': the hypotenuses, both 13 cm.', 'So triangle ABD is congruent to triangle ACD (RHS).', 'Angle ADB = angle ADC = 90°: AD is a height.', mx('AD = AD') + ': a side of both triangles.'], ctx);
    return {
      check() {
        const o = od.order();
        if (o[4] !== 0) { od.mark(o.indexOf(0), 'bad'); return 'BD = CD is what the argument sets out to show, and it depends on the triangles being congruent. Where must it go?'; }
        if (o[3] !== 2) { od.mark(o.indexOf(2), 'bad'); return 'The triangles can be called congruent only after every fact that RHS needs has been stated. How many facts is that?'; }
        return true;
      },
      win: () => 'Three facts, then the test, then what follows from it: the height cuts BC in half.',
      won() { od.lock(); },
      solve() { od.set([3, 1, 4, 2, 0]); }
    };
  }
},

/* 13 */ {
  prompt: 'Zoe wrote this argument about triangles ABC and DEF. Tap the step that is wrong.',
  why: () => whyBox(pairPic(P13), 21, [
    'Steps 1 to 3 are true: two pairs of angles are given as equal, and the third angles are both ' + mx('180° − 50° − 60° = 70°') + '.',
    'Step 4 does not follow. Three pairs of equal angles give the same shape, not the same size: triangle DEF is smaller. AAA is not a test for congruence.'
  ]),
  build: choice({
    draw: stage => makePic(stage, pairPic(more(P13, { s: 0.8 }))),
    items: ['1. Angle A = angle D (both 50°).', '2. Angle B = angle E (both 60°).', '3. So angle C = angle F (the angles of a triangle add to 180°).', '4. So triangle ABC is congruent to triangle DEF (AAA).'], ans: 3, cls: 'ca-one',
    fb: ['Step 1 is read straight from the picture: both angles are 50°. Which step claims more than the facts can give?',
      'Step 2 is read straight from the picture: both angles are 60°. Which step claims more than the facts can give?',
      'Step 3 is right: each third angle is ' + mx('180° − 50° − 60°') + '. Which step claims more than the facts can give?', ''],
    win: 'Step 4 is wrong. Equal angles give the same shape, but no pair of sides is known to be equal, so the triangles need not be congruent.'
  })
},

/* 14 */ {
  prompt: 'Two triangles are known to have two pairs of equal angles. Which one extra fact would prove that they are congruent?',
  why: () => whyBox(pairPic(P3), 21, [
    'Two pairs of equal angles already make the third pair equal, so knowing the third angles adds nothing: the size is still not fixed.',
    'One pair of equal matching sides fixes the size. With the angles, that is ASA.'
  ]),
  build: choice({
    draw: stage => { stage.hidden = true; return null; },
    items: ['The third angles are equal', 'They look the same size', 'A pair of matching sides are equal'], ans: 2, cls: 'ca-one',
    fb: ['The third angles are already equal: each is 180° take away the other two. Does that tell you anything about the size of the triangles?',
      'Looking is not a proof: two triangles can look alike and differ by a millimetre. Which fact would fix the size?', ''],
    win: 'A pair of equal matching sides fixes the size, and the angles fix the shape. That is ASA.'
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(figPic(P1T), 15, [
    'Equal angles give the same shape only: Ava’s triangle had the same three angles as Ben’s and was smaller. At least one pair of sides is always needed.',
    'ASA uses two angles and a matching side. RHS uses a right angle, the hypotenuse and one other side.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Dee', 'Leo', 'Mia'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Triangles with the same three angles are congruent.”', agree: false,
        hint: 'Think of Ava’s and Ben’s triangles, with angles of 40°, 60° and 80°. Did one fit exactly on the other?', why: 'The same three angles give the same shape, but the triangles can be different sizes.' },
      { who: who[1], say: '“For RHS, two right-angled triangles need equal hypotenuses and one other pair of equal sides.”', agree: true,
        hint: 'Think of the 10 cm strip and the upright line. How many triangles did a right angle, a hypotenuse and one other side make?', why: 'A right angle, the hypotenuse and one other side fix a triangle. This is RHS.' },
      { who: who[2], say: '“Two pairs of equal angles and a pair of equal matching sides are enough.”', agree: true,
        hint: 'Think of the 7 cm side with an arm at each end. How many triangles could you build?', why: 'Two angles and a matching side fix a triangle. This is ASA.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Leo and Mia are right. Dee is not: equal angles alone never prove that triangles are congruent.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Angles and a side'], [4, 'The side must match'], [9, 'Reasoning with the tests']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'There are four tests for congruent triangles.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap ca-recap">' +
    '<li><span>ASA: two angles and a matching side.</span></li>' +
    '<li><span>RHS: a right angle, the hypotenuse and one other side.</span></li>' +
    '<li><span>Three equal angles do not make triangles congruent.</span></li>' +
    '<li><span>The four tests are SSS, SAS, ASA and RHS.</span></li></ul>'));
}
