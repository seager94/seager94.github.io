// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['congruent', 'included angle', 'corresponding sides'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cn-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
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
  const list = h('<div class="cn-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="cn-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
const whyBox = (pic, width, lines) => '<div class="cn-wy"><div class="cn-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cn-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
  const wrap = h('<div class="cn-order"></div>');
  const btns = items.map((t, i) => {
    const b = h('<button type="button" class="cn-tile"><span class="cn-num"></span><span>' + t + '</span></button>');
    b.onclick = () => { if (locked) return; seq = seq.includes(i) ? seq.filter(x => x !== i) : seq.concat(i); draw(); };
    wrap.append(b);
    return b;
  });
  function draw() {
    btns.forEach((b, i) => {
      const k = seq.indexOf(i);
      b.classList.remove('bad', 'good'); b.classList.toggle('on', k >= 0);
      $('.cn-num', b).textContent = k >= 0 ? k + 1 : '';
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
//      arcs: { i: n } n bare arcs in corner i (corners with the same number of arcs are equal),
//      sq: [i, ...] a small square in each of these corners (a right angle) }
function drawShape(P, s) {
  const px = s.pts.map(P), n = px.length, cls = s.cls || 'obj';
  const cx = px.reduce((t, p) => t + p[0], 0) / n, cy = px.reduce((t, p) => t + p[1], 0) / n;
  let out = '<polygon class="cn-sh ' + cls + '" points="' + px.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  const corner = i => {
    const v = px[i], a = px[(i + n - 1) % n], b = px[(i + 1) % n], la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const ua = [(a[0] - v[0]) / la, (a[1] - v[1]) / la], ub = [(b[0] - v[0]) / lb, (b[1] - v[1]) / lb];
    const th = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))), bl = Math.hypot(ua[0] + ub[0], ua[1] + ub[1]) || 1;
    return { v, ua, ub, th, bis: [(ua[0] + ub[0]) / bl, (ua[1] + ub[1]) / bl], sweep: ua[0] * ub[1] - ua[1] * ub[0] > 0 ? 1 : 0 };
  };
  const arc = (c, r, q) => '<path class="cn-arc' + q + '" d="M' + n1(c.v[0] + c.ua[0] * r) + ' ' + n1(c.v[1] + c.ua[1] * r) + 'A' + r + ' ' + r + ' 0 0 ' + c.sweep + ' ' + n1(c.v[0] + c.ub[0] * r) + ' ' + n1(c.v[1] + c.ub[1] * r) + '"/>';
  (s.sq || []).forEach(i => {
    const c = corner(i), k = 9;
    out += '<path class="cn-sq" d="M' + n1(c.v[0] + c.ua[0] * k) + ' ' + n1(c.v[1] + c.ua[1] * k) + 'l' + n1(c.ub[0] * k) + ' ' + n1(c.ub[1] * k) + 'l' + n1(-c.ua[0] * k) + ' ' + n1(-c.ua[1] * k) + '"/>';
  });
  Object.keys(s.arcs || {}).forEach(k => { const c = corner(+k); for (let j = 0; j < s.arcs[k]; j++) out += arc(c, 15 + 5 * j, ''); });
  Object.keys(s.angles || {}).forEach(k => {
    const i = +k, t = s.angles[k], q = String(t)[0] === '?' ? ' q' : '', c = corner(i), far = (s.out || []).includes(i);
    const r = far ? -(9 + textW(t) / 2) : Math.max(29, (textW(t) / 2 + (q ? 9 : 5)) / Math.tan(c.th / 2));
    out += arc(c, 15, q) + '<text class="cn-lb' + q + '" x="' + n1(c.v[0] + c.bis[0] * r) + '" y="' + n1(c.v[1] + c.bis[1] * r + 5.5) + '" text-anchor="middle">' + t + '</text>';
  });
  Object.keys(s.ticks || {}).forEach(k => {
    const i = +k, cnt = s.ticks[k], a = px[i], b = px[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
    for (let j = 0; j < cnt; j++) {
      const t = (j - (cnt - 1) / 2) * 5.5, x = (a[0] + b[0]) / 2 + ux * t, y = (a[1] + b[1]) / 2 + uy * t;
      out += '<line class="cn-tk" x1="' + n1(x - uy * 6.5) + '" y1="' + n1(y + ux * 6.5) + '" x2="' + n1(x + uy * 6.5) + '" y2="' + n1(y - ux * 6.5) + '"/>';
    }
  });
  Object.keys(s.sides || {}).forEach(k => {
    const i = +k, t = s.sides[k], q = String(t)[0] === '?' ? ' q' : '', a = px[i], b = px[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d;
    if (inside([m[0] + nx * 3, m[1] + ny * 3], px)) { nx = -nx; ny = -ny; }                // the label goes outside the shape
    const off = ((s.ticks || {})[k] ? 12 : 8) + Math.abs(nx) * textW(t) / 2 + Math.abs(ny) * 9;
    out += '<text class="cn-lb' + q + '" x="' + n1(m[0] + nx * off) + '" y="' + n1(m[1] + ny * off + 5.5) + '" text-anchor="middle">' + t + '</text>';
  });
  if (s.labs) px.forEach((p, i) => {
    if (!s.labs[i]) return;
    const d = Math.hypot(p[0] - cx, p[1] - cy) || 1;
    out += '<text class="cn-lb nm" x="' + n1(p[0] + (p[0] - cx) / d * 14) + '" y="' + n1(p[1] + (p[1] - cy) / d * 14 + 5.5) + '" text-anchor="middle">' + s.labs[i] + '</text>';
  });
  return out;
}

/* ---------- strips and pins ---------- */
// A strip from p to q (pixels): a dark outline under a lighter face (from building-triangles). cls 'two' is purple.
const stripLine = (p, q, cls) => {
  const xy = 'x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"';
  return '<line class="cn-so' + (cls ? ' ' + cls : '') + '" ' + xy + '/><line class="cn-si' + (cls ? ' ' + cls : '') + '" ' + xy + '/>';
};
const pinDot = p => '<circle class="cn-pin" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="3"/>';
const lab = (x, y, anchor, t, cls) => '<text class="cn-lb' + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';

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
  return '<svg class="cn-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + (o.say || 'A picture of triangles') + '">' + s + '</svg>';
}
const figW = o => '--cn-w:' + (figGeo(o).W / 15 * (o.s || 1)).toFixed(2) + 'rem';
const figPic = (o, cap) => '<div class="cn-pic" style="' + figW(o) + '">' + figSvg(o) + (cap ? '<p class="cn-cap">' + cap + '</p>' : '') + '</div>';
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const holder = h('<div class="cn-hold">' + html + '</div>');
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
  return '<svg class="cn-svg" viewBox="0 0 ' + g.W + ' ' + n1(g.H) + '" role="img" aria-label="' + (o.say || 'Two triangles side by side') + '">' + o.shapes.map((sh, k) => drawShape(g.Ps[k], sh)).join('') + '</svg>';
}
const pairPic = (o, cap) => '<div class="cn-pic" style="--cn-w:' + (350 / 15 * (o.s || 1)).toFixed(2) + 'rem">' + pairSvg(o) + (cap ? '<p class="cn-cap">' + cap + '</p>' : '') + '</div>';

/* ---------- makeTwin: build a triangle from given facts beside a partner's (new in this lesson) ---------- */
// On the left the student builds a triangle from given facts, with strips drawn to scale. On the right is a
// partner's triangle (purple), built from the same facts and drawn turned over and turned round. A button lays the
// student's triangle on the partner's, to show whether it fits.
// o: { mode: 'sss': three sides. c lies flat, a is hinged at its left end and b at its right end (c the longest);
//                   a slider swings each of a and b, and the free ends snap together when they come close.
//            'ssa': two sides and an angle that is not between them. c lies flat, a thin line leaves its left end
//                   at `ang` degrees, and b is hinged at the right end of c; one slider swings b (from 0 to `max`
//                   degrees up from flat), and it snaps where its free end touches the line. There are two such
//                   places, so two different triangles: the partner's is the smaller one.
//      a, b, c, ang, max, unit: 'cm', k: pixels to a unit,
//      flip, turn: how the partner's triangle is drawn (turned over, then turned `turn` degrees anticlockwise),
//      pad: [top, right, bottom, left] in pixels, gap, ppad: [left, right] room for the partner's labels,
//      angR: how far from the corner the size of the angle is written (ssa), say: the description }
// twinSvg(o, st) is the picture: st = { al, be: the angles of the swinging strips up from flat, idx: which
// triangle is closed (-1 for none; 0, or in ssa 0 for the larger and 1 for the smaller), laid: true when it is
// shown on the partner's triangle }. twinPic(o, st) is a still one as HTML.
// makeTwin(host, o, ctx) returns { met(): a triangle is closed, laid(): it is lying on the partner's now,
//   fits(): and it fits, seen(): { built: [the triangles closed so far], laid: [the ones laid on the partner's] },
//   moved(), solve(i): closes triangle i (default 0) and lays it on the partner's, lock() }.
function twinGeo(o) {
  const ssa = o.mode === 'ssa', k = o.k, th = (o.ang || 0) * RAD;
  let sols, xmax, ymax, ray = null;
  if (ssa) {
    const mid = o.c * Math.cos(th), root = Math.sqrt(o.b * o.b - Math.pow(o.c * Math.sin(th), 2));
    sols = [mid + root, mid - root].map(d => [d * Math.cos(th), d * Math.sin(th)]);
    ray = [(mid + root + 0.9) * Math.cos(th), (mid + root + 0.9) * Math.sin(th)];
    xmax = Math.max(ray[0], o.max > 90 ? o.c - o.b * Math.cos(o.max * RAD) : o.c); ymax = Math.max(ray[1], o.b);
  } else {
    const x = (o.a * o.a + o.c * o.c - o.b * o.b) / (2 * o.c);
    sols = [[x, Math.sqrt(o.a * o.a - x * x)]];
    xmax = o.c; ymax = Math.max(o.a, o.b);
  }
  const tris = sols.map(p => pose([[0, 0], [o.c, 0], p], o.flip, o.turn)), bb = box([].concat(...tris));
  const pad = o.pad || [14, 8, 30, ssa ? 22 : 46], gap = o.gap == null ? 24 : o.gap, pp = o.ppad || [40, 40];
  const Hu = Math.max(ymax, bb.y1 - bb.y0), x0 = pad[3] + xmax * k + gap + pp[0];
  return { ssa, sols, ray, tris, pi: ssa ? 1 : 0, pad,
    alpha: Math.atan2(sols[0][1], sols[0][0]) / RAD, betas: sols.map(p => Math.atan2(p[1], o.c - p[0]) / RAD),
    W: x0 + (bb.x1 - bb.x0) * k + pp[1] + pad[1], H: pad[0] + Hu * k + pad[2],
    S: p => [pad[3] + p[0] * k, pad[0] + (Hu - p[1]) * k],
    Q: p => [x0 + (p[0] - bb.x0) * k, pad[0] + (Hu - (p[1] - bb.y0)) * k] };
}
function twinSvg(o, st) {
  const g = twinGeo(o), u = o.unit || 'cm', ssa = g.ssa, on = st.idx >= 0;
  const al = on && !ssa ? g.alpha : st.al, be = on ? g.betas[st.idx] : st.be;
  const A = g.S([0, 0]), B = g.S([o.c, 0]), E1 = g.S([o.c - o.b * Math.cos(be * RAD), o.b * Math.sin(be * RAD)]);
  const E0 = ssa ? null : g.S([o.a * Math.cos(al * RAD), o.a * Math.sin(al * RAD)]);
  const poly = (cls, pts) => '<polygon class="' + cls + '" points="' + pts.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  let s = '';
  if (on) s += poly('cn-tri', [A, B, g.S(g.sols[st.idx])]);
  if (ssa) {
    const R = g.S(g.ray), th = o.ang * RAD, r = o.angR || 60;
    s += '<line class="cn-ray" x1="' + n1(A[0]) + '" y1="' + n1(A[1]) + '" x2="' + n1(R[0]) + '" y2="' + n1(R[1]) + '"/>' +
      '<path class="cn-arc" d="M' + n1(A[0] + 24) + ' ' + n1(A[1]) + 'A24 24 0 0 0 ' + n1(A[0] + 24 * Math.cos(th)) + ' ' + n1(A[1] - 24 * Math.sin(th)) + '"/>' +
      lab(A[0] + r * Math.cos(th / 2), A[1] - r * Math.sin(th / 2) + 5.5, 'middle', o.ang + '°');
  }
  s += stripLine(A, B) + (ssa ? '' : stripLine(A, E0)) + stripLine(B, E1);
  if (!ssa && !on) s += '<line class="cn-gap" x1="' + n1(E0[0]) + '" y1="' + n1(E0[1]) + '" x2="' + n1(E1[0]) + '" y2="' + n1(E1[1]) + '"/>';
  s += pinDot(A) + pinDot(B) + (on ? pinDot(E1) : '');
  const sa = Math.sin(al * RAD), ca = Math.cos(al * RAD), sb = Math.sin(be * RAD), cb = Math.cos(be * RAD), off = 19;
  s += lab((A[0] + B[0]) / 2, A[1] + 24, 'middle', o.c + ' ' + u);
  if (!ssa) s += lab((A[0] + E0[0]) / 2 - sa * off, (A[1] + E0[1]) / 2 - ca * off + 5, sa > 0.25 ? 'end' : 'middle', o.a + ' ' + u);
  s += lab((B[0] + E1[0]) / 2 + sb * off, (B[1] + E1[1]) / 2 - cb * off + 5, sb > 0.25 ? 'start' : 'middle', o.b + ' ' + u);
  // the partner's triangle, and the student's lying on it
  // (a triangle that does not fit covers the label of the partner's shorter side, so that label is left out then)
  const sides = ssa ? (on && st.laid && st.idx !== g.pi ? { 0: o.c + ' ' + u } : { 0: o.c + ' ' + u, 1: o.b + ' ' + u }) : { 0: o.c + ' ' + u, 1: o.b + ' ' + u, 2: o.a + ' ' + u };
  s += drawShape(g.Q, more({ pts: g.tris[g.pi], cls: 'two', sides }, ssa ? { angles: { 0: o.ang + '°' }, out: [0] } : {}));
  if (on && st.laid) s += poly('cn-laid' + (st.idx === g.pi ? ' fit' : ''), g.tris[st.idx].map(g.Q));
  const said = o.say || ('On the left, strips to build a triangle. On the right, a partner’s purple triangle built from the same facts, turned over and turned round.');
  return '<svg class="cn-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="img" aria-label="' + said + (on ? ' The strips make a triangle.' : ' The strips do not make a triangle yet.') +
    (on && st.laid ? (st.idx === g.pi ? ' Laid on the partner’s triangle, it fits exactly.' : ' Laid on the partner’s triangle, it does not fit: it is larger.') : '') + '">' + s + '</svg>';
}
const twinW = o => '--cn-w:' + (twinGeo(o).W / 15).toFixed(2) + 'rem';
const twinPic = (o, st) => '<div class="cn-pic" style="' + twinW(o) + '">' + twinSvg(o, st) + '</div>';
function makeTwin(host, o, ctx) {
  o = more({ unit: 'cm', max: 90 }, o);
  const g = twinGeo(o), ssa = g.ssa, u = o.unit, tol = 0.035 * o.c + 0.1;
  const raw = ssa ? [0, o.max] : [90, 90];                 // what the sliders say; the picture shows the snapped state
  let laid = false, locked = false, moved = false;
  const seen = { built: [], laid: [] };
  const sl = (i, name, len, max) => '<div class="slider cn-sl"><span class="end">' + name + '</span><input type="range" data-i="' + i + '" min="0" max="' + max + '" step="1" aria-label="Angle of the ' + len + ' ' + u + ' strip, in degrees up from flat"></div>';
  const wrap = h('<div class="cn-twin"><div class="cn-pic" style="' + twinW(o) + '"></div><p class="cn-read" aria-live="polite"></p><div class="cn-sls">' +
    (ssa ? sl(1, 'Swing the ' + o.b + ' ' + u + ' strip', o.b, o.max) : sl(0, 'Left strip', o.a, 90) + sl(1, 'Right strip', o.b, 90)) +
    '<button type="button" class="cn-b" disabled>Lay my triangle on my partner’s</button></div></div>');
  const pic = $('.cn-pic', wrap), read = $('.cn-read', wrap), inps = [...wrap.querySelectorAll('input')], btn = $('.cn-b', wrap);
  const gap = () => Math.hypot(o.a * Math.cos(raw[0] * RAD) - (o.c - o.b * Math.cos(raw[1] * RAD)), o.a * Math.sin(raw[0] * RAD) - o.b * Math.sin(raw[1] * RAD));
  const idx = () => ssa ? g.betas.findIndex(b => Math.abs(raw[1] - b) <= 2.2) : (gap() < tol ? 0 : -1);
  function draw() {
    const i = idx();
    if (i >= 0 && !seen.built.includes(i)) seen.built.push(i);
    pic.innerHTML = twinSvg(o, { al: raw[0], be: raw[1], idx: i, laid });
    read.innerHTML = i < 0 ? (ssa ? 'Swing the ' + o.b + ' ' + u + ' strip until its free end touches the sloping line.' : 'Gap between the free ends: ' + gap().toFixed(1) + ' ' + u + '.')
      : !laid ? (ssa ? 'The free end touches the line: a triangle.' : 'The free ends meet: a triangle.')
      : i === g.pi ? 'Turned over and turned round, your triangle is <b>an exact fit</b>.' : 'Your triangle <b>does not fit</b> on your partner’s.';
    inps.forEach(inp => { const j = +inp.dataset.i; inp.value = Math.round(raw[j]); inp.style.setProperty('--fill', (raw[j] / +inp.max * 100) + '%'); });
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
    solve(i) { i = i || 0; raw[1] = g.betas[i]; if (!ssa) raw[0] = g.alpha; laid = true; if (!seen.built.includes(i)) seen.built.push(i); if (!seen.laid.includes(i)) seen.laid.push(i); draw(); },
    lock() { locked = true; $('.cn-sls', wrap).hidden = true; draw(); }
  };
}

/* ---------- makeOpen: two sides on a hinge (from is-it-a-right-angle, with the angle shown) ---------- */
// Two sides of fixed length, a (level, from the hinge to the right) and b, opened to deg degrees. The third side
// joins their ends and is blue: it is the thing to find. Drawn to scale; the frame of the picture is the same at
// every angle, so nothing jumps as the hinge moves.
// o: { a, b, k: pixels to a unit, unit, min, max: the least and greatest angle, start, third: false hides the length
//      of the third side }
function openGeo(o) {
  const pad = [26, 62, 30, 44], left = Math.max(0, -o.b * Math.cos(o.max * RAD));
  return { pad, left, W: pad[3] + (left + o.a) * o.k + pad[1], H: pad[0] + o.b * o.k + pad[2] };
}
const thirdSide = (o, deg) => Math.sqrt(o.a * o.a + o.b * o.b - 2 * o.a * o.b * Math.cos(deg * RAD));
function openSvg(o, deg) {
  const g = openGeo(o), k = o.k, t = deg * RAD, u = o.unit || 'cm';
  const P = p => [g.pad[3] + (g.left + p[0]) * k, g.pad[0] + (o.b - p[1]) * k];
  const C = P([0, 0]), B = P([o.a, 0]), A = P([o.b * Math.cos(t), o.b * Math.sin(t)]);
  let s = '<polygon class="cn-tri" points="' + [A, B, C].map(z => n1(z[0]) + ',' + n1(z[1])).join(' ') + '"/>';
  s += '<line class="cn-third" x1="' + n1(A[0]) + '" y1="' + n1(A[1]) + '" x2="' + n1(B[0]) + '" y2="' + n1(B[1]) + '"/>' + stripLine(C, B) + stripLine(C, A) + pinDot(C);
  s += '<path class="cn-arc" d="M' + n1(C[0] + 22) + ' ' + n1(C[1]) + 'A22 22 0 0 0 ' + n1(C[0] + 22 * Math.cos(t)) + ' ' + n1(C[1] - 22 * Math.sin(t)) + '"/>';
  const r = Math.max(38, 24 / Math.tan(t / 2));
  s += deg >= 40 ? lab(C[0] + r * Math.cos(t / 2), C[1] - r * Math.sin(t / 2) + 5.5, 'middle', deg + '°') : lab(C[0] - 8, C[1] + 22, 'end', deg + '°');
  s += lab((C[0] + B[0]) / 2, C[1] + 24, 'middle', o.a + ' ' + u);
  const m = [(C[0] + A[0]) / 2, (C[1] + A[1]) / 2];
  s += lab(m[0] - Math.sin(t) * 13, m[1] - Math.cos(t) * 13 + 5, 'end', o.b + ' ' + u);
  if (o.third !== false) {
    const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], d = Math.hypot(B[0] - A[0], B[1] - A[1]);
    let n = [(B[1] - A[1]) / d, -(B[0] - A[0]) / d];
    if (n[0] * (mid[0] - C[0]) + n[1] * (mid[1] - C[1]) < 0) n = [-n[0], -n[1]];
    s += lab(mid[0] + n[0] * 10, mid[1] + n[1] * 10 + (n[1] > 0.5 ? 12 : n[1] < -0.5 ? 0 : 5), 'start', thirdSide(o, deg).toFixed(1) + ' ' + u, 'q');
  }
  return '<svg class="cn-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="img" aria-label="Two strips, ' + o.a + ' and ' + o.b + ' centimetres long, joined at a hinge and opened to ' + deg + ' degrees. ' +
    (o.third !== false ? 'The third side, which joins their ends, is ' + thirdSide(o, deg).toFixed(1) + ' centimetres long' : 'A third side joins their ends') + '">' + s + '</svg>';
}
const openPic = (o, deg) => '<div class="cn-pic" style="--cn-w:' + (openGeo(o).W / 15).toFixed(2) + 'rem">' + openSvg(o, deg) + '</div>';
// makeOpen(host, o, onmove): openSvg on a card, with a slider that opens and closes the hinge in steps of 2 degrees.
// deg() is the angle now; been(d): the hinge has been at d degrees, moved away and brought back; set(d); lock().
function makeOpen(host, o, onmove) {
  let deg = o.start;
  const wrap = h('<div class="cn-twin"><div class="cn-pic" style="--cn-w:' + (openGeo(o).W / 15).toFixed(2) + 'rem"></div><p class="cn-read" aria-live="polite"></p>' +
    '<div class="slider cn-sl"><span class="end">Close</span><input type="range" min="' + o.min + '" max="' + o.max + '" step="2" value="' + deg + '" aria-label="The angle between the two strips, in degrees"><span class="end">Open</span></div></div>');
  const pic = $('.cn-pic', wrap), inp = $('input', wrap), read = $('.cn-read', wrap);
  const draw = () => {
    pic.innerHTML = openSvg(o, deg);
    read.textContent = o.goal == null ? '' : deg === o.goal ? 'The angle is ' + o.goal + '°. Now choose your answer.' : 'The angle is ' + deg + '°. Set it to ' + o.goal + '°.';
    inp.style.setProperty('--fill', ((deg - o.min) / (o.max - o.min) * 100).toFixed(1) + '%');
    inp.setAttribute('aria-valuetext', deg + ' degrees. The third side is ' + thirdSide(o, deg).toFixed(1) + ' centimetres');
  };
  inp.addEventListener('input', () => { deg = +inp.value; draw(); if (onmove) onmove(); });
  draw();
  host.append(wrap);
  return {
    deg: () => deg,
    set(d) { deg = d; inp.value = d; draw(); },
    lock() { inp.disabled = true; $('.slider', wrap).hidden = true; }
  };
}

/* ---------- makeCorner: tap a corner of a triangle ---------- */
// A figPic with one triangle whose corners are buttons (40 px across; Tab reaches each and Enter or Space picks it).
// o: as for figPic, with tap: { shape: the number of the shape, names: what to call each corner }.
// Returns { sel(), setSel(i), mark(c), lock() }.
function makeCorner(host, o, ctx) {
  const wrap = h('<div class="cn-pic cn-tap" style="' + figW(o) + '"></div>');
  let sel = null, mark = '', locked = false;
  const paint = () => {
    wrap.innerHTML = figSvg(o, g => {
      const px = o.shapes[o.tap.shape].pts.map(g.P), n = px.length;
      let s = '';
      if (sel != null) {
        const v = px[sel], a = px[(sel + n - 1) % n], b = px[(sel + 1) % n], la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]), r = 26;
        const p = [v[0] + (a[0] - v[0]) / la * r, v[1] + (a[1] - v[1]) / la * r], q = [v[0] + (b[0] - v[0]) / lb * r, v[1] + (b[1] - v[1]) / lb * r];
        const sweep = (a[0] - v[0]) * (b[1] - v[1]) - (a[1] - v[1]) * (b[0] - v[0]) > 0 ? 1 : 0;
        s += '<path class="cn-wedge' + (mark ? ' ' + mark : '') + '" d="M' + n1(v[0]) + ' ' + n1(v[1]) + 'L' + n1(p[0]) + ' ' + n1(p[1]) + 'A' + r + ' ' + r + ' 0 0 ' + sweep + ' ' + n1(q[0]) + ' ' + n1(q[1]) + 'Z"/>';
      }
      if (!locked) px.forEach((p, i) => { s += '<circle class="cn-hit" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="20" data-i="' + i + '" tabindex="0" role="button" aria-pressed="' + (sel === i) + '" aria-label="' + o.tap.names[i] + '"/>'; });
      return s;
    }, !locked);
  };
  const choose = t => {
    const c = t.closest && t.closest('.cn-hit');
    if (!c || locked) return false;
    sel = +c.dataset.i; mark = ''; paint();
    const again = wrap.querySelector('.cn-hit[data-i="' + sel + '"]'); if (again) again.focus({ preventScroll: true });
    ctx.touch(true); return true;
  };
  wrap.addEventListener('click', e => { choose(e.target); });
  wrap.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && choose(e.target)) { e.preventDefault(); e.stopPropagation(); } });
  paint();
  host.append(wrap);
  return { sel: () => sel, setSel(i) { sel = i; mark = ''; paint(); }, mark(c) { mark = c || ''; paint(); }, lock() { locked = true; paint(); } };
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

// the pictures: every triangle is drawn to scale from its numbers, and none has two equal sides
const cm = v => v + ' cm';
// 1: strips of 5 cm, 7 cm and 9 cm, for Ava and for Ben
const S1 = [5, 7, 9];
const STRIPS1 = { w: 25.6, h: 5.2, u: 13, frames: [].concat(...[0, 1].map(j => S1.map((len, i) => ({ pts: [[j * 13 + 0.4, 4.4 - i * 1.45], [j * 13 + 0.4 + len, 4.4 - i * 1.45]], cls: j ? 'two' : '', open: true })))),
  texts: [].concat(...[0, 1].map(j => S1.map((len, i) => ({ at: [j * 13 + 0.4 + len, 4.4 - i * 1.45], dx: 26, t: cm(len) })))).concat([{ at: [4.9, 0], dy: -6, t: 'Ava’s strips', cls: 'cap' }, { at: [17.9, 0], dy: -6, t: 'Ben’s strips', cls: 'cap' }]),
  say: 'Two sets of three strips. Ava’s strips are 5, 7 and 9 centimetres long. Ben’s strips are also 5, 7 and 9 centimetres long' };
const T1 = sss(9, 7, 5), L1 = { 0: cm(9), 1: cm(7), 2: cm(5) };
const P1W = { gap: 50, padX: 36, shapes: [{ pts: T1, sides: L1 }, { pts: pose(T1, true, 128), cls: 'two', sides: L1 }],
  say: 'Two triangles with sides of 5, 7 and 9 centimetres. The purple one is the yellow one turned over and turned round' };
// 2: strips of 4 cm, 6 cm and 8 cm
const TW2 = { mode: 'sss', a: 4, b: 6, c: 8, k: 15, flip: true, turn: 104, ppad: [44, 44],
  say: 'On the left, an 8 centimetre strip lies flat, with a 4 centimetre strip hinged at its left end and a 6 centimetre strip hinged at its right end. On the right is a partner’s purple triangle with sides of 4, 6 and 8 centimetres, turned over and turned round.' };
// 3 and the first bridge: a triangle with sides in the ratio 8 : 7 : 5, its sides marked with one, two and three ticks
const T3 = sss(8, 7, 5), K3 = { 0: 1, 1: 2, 2: 3 };
const P3 = { gap: 56, shapes: [{ pts: T3, ticks: K3 }, { pts: pose(T3, true, 215), cls: 'two', ticks: K3 }],
  say: 'Two triangles. Each has one side marked with one tick, one with two ticks and one with three ticks. The purple triangle is turned over and turned round compared with the yellow one' };
// 5: strips of 6 cm and 4 cm on a hinge
const OPEN5 = { a: 6, b: 4, k: 24, min: 20, max: 150, start: 110, goal: 50 };
// 6: sides of 7 cm and 5 cm with 40° between them
const T6 = sas(7, 40, 5), M6 = { sides: { 0: cm(7), 2: cm(5) }, angles: { 0: '40°' } };
const P6 = { gap: 50, padX: 34, s: 0.86, shapes: [more({ pts: T6 }, M6), more({ pts: pose(T6, true, 250), cls: 'two' }, M6)],
  say: 'Two triangles. In each, a 7 centimetre side and a 5 centimetre side meet at an angle of 40 degrees. The purple triangle is turned over and turned round' };
// 7: an 8 cm side, a 30° angle at its left end and a 5 cm side from its right end
const TW7 = { mode: 'ssa', c: 8, b: 5, ang: 30, max: 110, k: 17, flip: true, turn: 270, angR: 60, gap: 14, ppad: [46, 40], pad: [12, 4, 30, 18],
  say: 'On the left, an 8 centimetre strip lies flat. A thin line leaves its left end at 30 degrees, and a 5 centimetre strip is hinged at its right end. On the right is a partner’s purple triangle with an 8 centimetre side, a 5 centimetre side and a 30 degree angle that is not between them, turned over and turned round.' };
const G7 = twinGeo(TW7), FAR7 = [[0, 0], [8, 0], G7.sols[0]], NEAR7 = [[0, 0], [8, 0], G7.sols[1]];
const third7 = i => Math.hypot(G7.sols[i][0], G7.sols[i][1]).toFixed(1);
const P7W = { gap: 46, padX: 40, shapes: [{ pts: NEAR7, cls: 'two', sides: { 0: cm(8), 1: cm(5), 2: cm(third7(1)) }, angles: { 0: '30°' }, out: [0] }, { pts: FAR7, sides: { 0: cm(8), 1: cm(5), 2: cm(third7(0)) }, angles: { 0: '30°' } }],
  say: 'Two triangles, each with an 8 centimetre side along the bottom, a 30 degree angle at its left end and a 5 centimetre side from its right end. In the purple triangle the 5 centimetre side leans back towards the angle and the third side is ' + third7(1) + ' centimetres. In the yellow triangle the 5 centimetre side stands nearly upright and the third side is ' + third7(0) + ' centimetres' };
// 8: three pairs. A: two sides and the angle between them. B: two sides and an angle that is not between them.
// C: three sides. Part 2: pair A with angles of 80° (between the marked sides), 35° and 65°
const TA = asa(80, 3.7, 35), TB = sss(3.85, 2.2, 2.75), TC = sss(3.6, 3.3, 2.1);
const MA = { ticks: { 0: 1, 2: 2 }, arcs: { 0: 1 } }, MB = { ticks: { 0: 1, 2: 2 }, arcs: { 1: 1 } }, MC = { ticks: { 0: 1, 1: 2, 2: 3 } };
const TA2 = pose(TA, true, 180), TB2 = pose(TB, false, 180), TC2 = pose(TC, true, 0);
const put = (pts, cx, y0) => { const b = box(pts); return shift(pts, cx - (b.x0 + b.x1) / 2, y0 - b.y0); };
const P8 = { w: 15, h: 7.3, u: 19, shapes: [
  more({ pts: put(TA, 2.5, 4.7) }, MA), more({ pts: put(TA2, 2.5, 1.3), cls: 'two' }, MA),
  more({ pts: put(TB, 7.5, 5) }, MB), more({ pts: put(TB2, 7.5, 1.6), cls: 'two' }, MB),
  more({ pts: put(TC, 12.5, 4.8) }, MC), more({ pts: put(TC2, 12.5, 1.3), cls: 'two' }, MC)],
  texts: [{ at: [2.5, 0.35], t: 'Pair A', cls: 'cap' }, { at: [7.5, 0.35], t: 'Pair B', cls: 'cap' }, { at: [12.5, 0.35], t: 'Pair C', cls: 'cap' }],
  say: 'Three pairs of triangles, each a yellow triangle above a purple one. Pair A: two sides are marked equal in both, and the angle between those two sides is marked equal. Pair B: two sides are marked equal in both, and an angle is marked equal that is not between those two sides. Pair C: all three sides are marked equal in both' };
const P8B = v => ({ gap: 50, u: 36, shapes: [{ pts: TA, ticks: MA.ticks, angles: { 0: '80°', 1: '35°' } }, { pts: pose(TA, true, 270), cls: 'two', ticks: MA.ticks, arcs: { 0: 1 }, angles: { 1: v } }],
  say: 'Pair A, drawn larger. In the yellow triangle the angle between the two marked sides is 80 degrees, and the angle at the other end of the side with one tick is 35 degrees. The purple triangle is turned over and turned round, so that its side with one tick stands upright. Its angle at the top, at the other end of the side with one tick, is ' + (v === '?' ? 'marked with a question mark' : '35 degrees') });
// the second bridge: two sides and the included angle
const T9 = sas(6.5, 55, 4.2);
const P9 = { gap: 56, shapes: [more({ pts: T9 }, MA), more({ pts: pose(T9, true, 160), cls: 'two' }, MA)],
  say: 'Two triangles. In each, two sides are marked with ticks and the angle between those two sides is marked with an arc' };
// 10: a kite ABCD cut by its long diagonal AC. Angle BAC is 40° and angle BCA is 25°, so the angles at B and D are 115°
const KB = asa(40, 10, 25)[2], KD = [KB[0], -KB[1]];
const P10 = v => ({ w: 11.6, h: 7.4, u: 24, org: [0.8, 3.7], shapes: [
  { pts: [[0, 0], KB, [10, 0]], ticks: { 0: 1, 1: 2 }, angles: { 0: '40°', 1: '115°' } },
  { pts: [[0, 0], KD, [10, 0]], cls: 'two', ticks: { 0: 1, 1: 2 }, angles: { 1: v } }],
  texts: [{ at: [0, 0], dx: -13, t: 'A', cls: 'nm' }, { at: KB, dy: -14, t: 'B', cls: 'nm' }, { at: [10, 0], dx: 13, t: 'C', cls: 'nm' }, { at: KD, dy: 14, t: 'D', cls: 'nm' }],
  say: 'A kite A B C D cut into two triangles by its long diagonal A C. A B and A D are marked equal, and C B and C D are marked equal. In the top triangle the angle at A is 40 degrees and the angle at B is 115 degrees. In the bottom triangle the angle at D is ' + (v === '?' ? 'marked with a question mark' : '115 degrees') });
// 11: triangle PQR with PR = 6 cm and QR = 9 cm (and PQ = 8 cm, not labelled)
const T11 = sss(8, 9, 6);   // corners P, Q, R
const P11 = { w: 12.4, h: 7.2, u: 24, org: [2.2, 1], shapes: [{ pts: T11, labs: ['P', 'Q', 'R'], sides: { 1: cm(9), 2: cm(6) } }], tap: { shape: 0, names: ['The angle at P', 'The angle at Q', 'The angle at R'] },
  say: 'Triangle P Q R. P is at the bottom left, Q at the bottom right and R at the top. Side P R is 6 centimetres and side Q R is 9 centimetres' };
// 12: two triangles, ABC and ADC, on the same side AC
const Q12 = { A: [0, 0], B: [2.6, 2.7], C: [8, 0.9], D: [5.2, -2.2] };
const P12 = { w: 9.6, h: 6.1, u: 24, org: [0.8, 2.7], shapes: [{ pts: [Q12.A, Q12.B, Q12.C] }, { pts: [Q12.A, Q12.D, Q12.C], cls: 'two' }],
  texts: [{ at: Q12.A, dx: -13, t: 'A', cls: 'nm' }, { at: Q12.B, dy: -14, t: 'B', cls: 'nm' }, { at: Q12.C, dx: 13, t: 'C', cls: 'nm' }, { at: Q12.D, dy: 14, t: 'D', cls: 'nm' }],
  say: 'Two triangles of different shapes, A B C above and A D C below, that share the side A C' };
// 13: AB and CD cross at M, the midpoint of both
const X13 = { A: [-5, 0.9], B: [5, -0.9], C: [-2.6, -2], D: [2.6, 2], M: [0, 0] };
const P13 = { w: 11.6, h: 5.4, u: 20, org: [5.8, 2.7], shapes: [
  { pts: [X13.A, X13.M, X13.C], ticks: { 0: 1, 1: 2 }, arcs: { 1: 1 } }, { pts: [X13.B, X13.M, X13.D], cls: 'two', ticks: { 0: 1, 1: 2 }, arcs: { 1: 1 } }],
  texts: [{ at: X13.A, dx: -11, dy: -9, t: 'A', cls: 'nm' }, { at: X13.B, dx: 11, dy: 9, t: 'B', cls: 'nm' }, { at: X13.C, dx: -8, dy: 13, t: 'C', cls: 'nm' }, { at: X13.D, dx: 8, dy: -13, t: 'D', cls: 'nm' }, { at: X13.M, dx: -3, dy: -17, t: 'M', cls: 'nm' }],
  say: 'Two straight lines, A B and C D, cross at M. Triangle A M C is on the left and triangle B M D is on the right. A M and B M are marked equal, C M and D M are marked equal, and the angles at M in the two triangles are marked equal' };
// 14: a frame of three rods, and a frame of four rods that leans
const F3 = [[0, 0], [5, 0], [1.8, 3.2]], F4 = [[7.4, 0], [11.4, 0], [11.4, 3], [7.4, 3]], F4L = [[7.4, 0], [11.4, 0], [12.9, 2.6], [8.9, 2.6]];
const P14 = { w: 6, h: 4.2, u: 26, org: [0.5, 0.5], frames: [{ pts: F3 }], say: 'A triangle made of three rods, pinned together at the corners' };
const P14W = { w: 14.4, h: 4.4, u: 20, org: [0.5, 0.5], shapes: [{ pts: F4, cls: 'ghost' }], frames: [{ pts: F3 }, { pts: F4L, cls: 'two' }],
  say: 'A triangle of three rods, and a frame of four rods that has leaned over from a rectangle into a parallelogram' };

const cards = [

/* 1 */ {
  prompt: 'Ava and Ben each pin three strips together at their ends to make a triangle. Both use strips of 5 cm, 7 cm and 9 cm. Must their two triangles be congruent?',
  sub: 'Roof trusses and bike frames are built from triangles. This lesson shows why.',
  why: () => whyBox(pairPic(P1W), 21, [
    'Lay the 9 cm strip flat and hinge the other two at its ends. Their free ends can meet at only one point above it, so only one triangle can be made.',
    'Starting with a different strip, or building it the other way up, gives the same triangle turned round or turned over. It still fits exactly.'
  ]),
  build: choice({
    draw: stage => makePic(stage, figPic(STRIPS1)),
    items: ['No: the same strips can make triangles of different shapes', 'Only if they both start with the same strip', 'Yes: the two triangles must be congruent'], ans: 2, cls: 'cn-one',
    fb: ['Picture the 9 cm strip lying flat, with the other two hinged at its ends. In how many places above it can their free ends meet?',
      'Starting with a different strip puts the triangle in a different position. Is that a different triangle, or the same one turned round?', ''],
    win: 'Three strips can be pinned into only one triangle. Ava’s and Ben’s may be turned round or turned over, but one fits exactly on the other.'
  })
},

/* 2 */ {
  prompt: 'Build a triangle from strips of 4 cm, 6 cm and 8 cm. Your partner has built one from the same three lengths. Then lay yours on theirs. Does it fit?',
  why: () => whyBox(twinPic(TW2, { idx: 0, laid: true }), 21, [
    'With the 8 cm strip flat, the free ends of the 4 cm and 6 cm strips meet at only one point above it. There is no other triangle to build.',
    'Your partner’s triangle is the same one, turned over and turned round. The three side lengths were enough: no angle was measured.'
  ]),
  build(stage, ctl, ctx) {
    const tw = makeTwin(stage, TW2, ctx);
    return {
      check() {
        if (tw.fits()) return true;
        return tw.met() ? 'Your triangle is built. Now use the button to lay it on your partner’s triangle.'
          : 'The free ends of the 4 cm and 6 cm strips do not meet yet. Swing both strips until the gap between the ends closes.';
      },
      win: () => 'Your triangle fits exactly on your partner’s. Strips of 4 cm, 6 cm and 8 cm make only one triangle.',
      won() { tw.lock(); },
      solve() { tw.solve(0); }
    };
  }
},

/* 3 */ {
  prompt: 'The tick marks show three pairs of equal corresponding sides: sides with the same number of ticks are equal. Are the two triangles congruent?',
  why: () => whyBox(pairPic(P3), 21, [
    'Each triangle could be built from the same three strips: one with one tick, one with two ticks and one with three.',
    'Three strips make only one triangle, so the purple triangle is the yellow one turned over and turned round.'
  ]),
  build: choice({
    draw: stage => makePic(stage, pairPic(P3)),
    items: ['No', 'Yes', 'There is not enough information'], ans: 1, cls: 'cn-three',
    fb: ['The purple triangle faces a different way, but a congruent shape can be turned round or turned over. Think of the strips: how many triangles can be built from three given lengths?', '',
      'No angles are marked, but think of the strips. How many different triangles can be built from three given lengths?'],
    win: 'All three pairs of sides are equal, and three side lengths make only one triangle. The triangles are congruent.',
    recap: 'The two triangles are congruent.'
  }),
  then: {
    prompt: 'What is the reason?',
    why: () => whyBox(pairPic(P3), 21, [
      'The ticks show three pairs of equal sides: side, side, side. No angle is marked, so a reason that uses an angle cannot be the one.',
      '“They look the same” is not a reason: a drawing can mislead. The marks are the facts you are given.'
    ]),
    build: choice({
      draw: (stage, p1) => p1.pic,
      items: ['They look the same', 'Two pairs of sides and a pair of angles are equal: side, angle, side', 'Three pairs of sides are equal: side, side, side'], ans: 2, cls: 'cn-one',
      fb: ['Looking is not a reason: two triangles can look alike and differ by a millimetre. Which marked facts tell you they must be congruent?',
        'Look at the marks on the picture again. Is any angle marked?', ''],
      win: 'Three pairs of equal sides are enough. The reason is written SSS, for side, side, side.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>SSS</b> (side, side, side): if the three sides of one triangle are equal to the three sides of another, the triangles are <b>congruent</b>.',
  sub: 'You do not need to measure any angles. Three side lengths fix the whole triangle.',
  show(stage) { stage.append(h(pairPic(P3))); }
},

/* 5 */ {
  prompt: 'A 6 cm strip and a 4 cm strip are joined by a hinge. Set the angle between them to 50°. With the angle held at 50°, how many different lengths can the third side have?',
  why: () => whyBox(openPic(OPEN5, 50), 17, [
    'As the hinge opens and closes, the third side changes. Every time the angle is back at 50°, the third side is 4.6 cm again.',
    'Two sides and the angle between them leave only one way to join the ends, so they fix the triangle.'
  ]),
  build(stage, ctl, ctx) {
    let op = null;
    const ready = () => ctx.touch(ch.sel().length > 0 && op.deg() === 50);
    const ch = makeChoices(ctl, ['One', 'Two', 'Any length'], { touch: () => ready() });
    ch.wrap.classList.add('cn-three');
    op = makeOpen(stage, OPEN5, ready);
    return {
      check() {
        const s = ch.sel()[0];
        if (op.deg() !== 50) return 'First set the angle between the strips to 50°, then read the length of the blue third side.';
        if (s === 0) return true;
        ch.mark(s, 'bad');
        return s === 1 ? 'Move the hinge away from 50° and bring it back. Does the blue side ever come back with a different length?'
          : 'The third side does change while the hinge moves. But here the angle is held at 50°. Move the hinge away and back: what does the blue side measure each time the angle is 50°?';
      },
      win: () => 'With 6 cm and 4 cm strips held at 50°, the third side can only be 4.6 cm. The two sides and the angle between them fix the triangle.',
      won() { ch.mark(0, 'good'); ch.lock(); op.lock(); },
      solve() { op.set(50); ch.set([0]); }
    };
  }
},

/* 6 */ {
  prompt: 'In each triangle, a 7 cm side and a 5 cm side meet at an angle of 40°. What can you say about the two triangles?',
  why: () => whyBox(pairPic(P6), 21, [
    'Picture a 7 cm strip and a 5 cm strip on a hinge held at 40°. The third side can join their ends in only one way.',
    'So both triangles are that one triangle. Only two sides are given, so SSS does not apply: the reason is the two sides and the angle between them.'
  ]),
  build: choice({
    draw: stage => makePic(stage, pairPic(P6)),
    items: ['Congruent: three pairs of sides are equal (SSS)', 'Congruent: two pairs of sides and the angles between them are equal', 'There is not enough information to decide'], ans: 1, cls: 'cn-one',
    fb: ['Count the sides whose lengths are given in each triangle. Are there three?', '',
      'Think of the two strips on a hinge. Once the angle between them is held at 40°, how many ways can the third side join their ends?'],
    win: 'Two sides and the angle between them fix a triangle, so these two are congruent. The reason is written SAS, for side, angle, side.'
  })
},

/* 7 */ {
  prompt: 'Now the facts are an 8 cm side, a 5 cm side and a 30° angle that is not between them. Build a triangle and lay it on your partner’s. Must two triangles with these facts be congruent?',
  why: () => whyBox(pairPic(P7W), 21, [
    'The 5 cm strip can touch the sloping line in two places. Both triangles have the 8 cm side, the 5 cm side and the 30° angle, but their third sides are ' + third7(0) + ' cm and ' + third7(1) + ' cm.',
    'The 30° angle is not between the 8 cm and 5 cm sides, so it does not hold the 5 cm side still. Two sides and an angle like this are not enough.'
  ]),
  build(stage, ctl, ctx) {
    const tw = makeTwin(stage, TW7, { touch() {} });
    const ch = makeChoices(ctl, ['Yes', 'No'], ctx);
    return {
      check() {
        const s = ch.sel()[0], seen = tw.seen();
        if (s === 1) return true;
        ch.mark(s, 'bad');
        return !seen.built.length ? 'Build a triangle first: swing the 5 cm strip until its free end touches the sloping line. Then lay your triangle on your partner’s.'
          : !seen.built.includes(0) ? 'That triangle does match your partner’s. Now swing the 5 cm strip further up. Is there a second place where its free end touches the sloping line?'
          : !seen.laid.includes(0) ? 'Your larger triangle has the 8 cm side, the 5 cm side and the 30° angle. Build it again and lay it on your partner’s. Does it fit?'
          : 'Your larger triangle has the 8 cm side, the 5 cm side and the 30° angle, and so does your partner’s. What happened when you laid it on?';
      },
      win: () => 'These facts fit two different triangles, so two triangles that share them need not be congruent.',
      won() { ch.mark(1, 'good'); ch.lock(); tw.lock(); stage.replaceChildren(h('<div class="cn-hold">' + pairPic(P7W) + '</div>')); },
      solve() { tw.solve(0); ch.set([1]); }
    };
  }
},

/* 8 */ {
  prompt: 'The marks show which sides and angles are equal. Are they enough to be sure each pair is congruent? Choose SSS, SAS or not enough.',
  why: () => whyBox(figPic(P8), 21, [
    'Pair A has two pairs of equal sides and the angles between them: SAS. Pair C has three pairs of equal sides: SSS.',
    'In pair B the marked angle is not between the two marked sides. As with the swinging 5 cm strip, that leaves two possible triangles, so you cannot be sure.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, figPic(P8));
    const pk = makePick(ctl, [
      { lab: 'Pair A', ans: 1, why: ['SSS needs three pairs of equal sides. How many sides are marked in each triangle of pair A?', '', 'Two sides and one angle are marked. Where is the marked angle: between the two marked sides, or somewhere else?'] },
      { lab: 'Pair B', ans: 2, why: ['SSS needs three pairs of equal sides. How many sides are marked in each triangle of pair B?', 'Two sides and an angle are marked in pair B. Look closely at where the marked angle is. Is it between the two marked sides?', ''] },
      { lab: 'Pair C', ans: 0, why: ['', 'No angle is marked in pair C. Count the pairs of marked sides.', 'Count the marked sides in each triangle of pair C. What do three side lengths do to a triangle?'] }
    ], ['SSS', 'SAS', 'Not enough'], ctx);
    return {
      pic, check: () => pk.judge(),
      win: () => 'Pair A is congruent by SAS and pair C by SSS. In pair B the angle is not between the marked sides, so the marks are not enough.',
      won() { pk.won(); },
      solve() { pk.solve(); },
      recap: () => 'Pair A: SAS. Pair B: not enough. Pair C: SSS.'
    };
  },
  then: {
    prompt: 'Here is pair A again. The triangles are congruent, so their matching angles are equal. What is the size of the angle marked ?',
    why: () => whyBox(pairPic(P8B('35°')), 21, [
      'In the yellow triangle the 35° angle is at the far end of the side with one tick, away from the angle between the marked sides.',
      'The angle marked ? is at the far end of the one-tick side of the purple triangle, so it matches the 35° angle. Matching angles of congruent triangles are equal.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.update(pairPic(P8B('?'))); return p1.pic; },
      label: 'Angle =', post: '°', ans: 35,
      fb: v => v === 80 ? '80° is the angle between the two marked sides. In the purple triangle that angle has the plain arc. The angle marked ? is at the other end of the side with one tick.'
        : v === 65 ? '65° is the third angle of the yellow triangle (' + mx('180 − 80 − 35') + '), at the far end of the side with two ticks. Which side does the corner marked ? sit at the end of?'
        : v === 115 || v === 100 || v === 145 || v === 180 ? 'Nothing needs adding or taking away. The angle marked ? is equal to the angle of the yellow triangle that matches it.' : '',
      hint: 'Use the tick marks to match the corners. The corner marked ? is at the far end of the side with one tick. Find the same corner in the yellow triangle.',
      win: 'The corner marked ? matches the 35° corner of the yellow triangle: both are at the far end of the side with one tick.',
      done: pic => pic.update(pairPic(P8B('35°')))
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>SAS</b> (side, angle, side): if two sides and the <b>included angle</b> of one triangle are equal to two sides and the included angle of another, the triangles are <b>congruent</b>.',
  sub: 'The included angle is the angle between those two sides. An angle anywhere else may not be enough.',
  show(stage) { stage.append(h(pairPic(P9))); }
},

/* 10 */ {
  prompt: 'The long diagonal AC cuts this kite into two triangles, and AC is a side of both. The marks show the other equal sides. What is the size of the angle marked ?',
  why: () => whyBox(figPic(P10('115°')), 18, [
    mx('AB = AD') + ', ' + mx('CB = CD') + ' and AC is a side of both triangles. That is three pairs of equal sides, so the triangles are congruent by SSS.',
    'The angle at D lies between the one-tick side and the two-tick side, as the angle at B does. Matching angles are equal, so it is 115°.'
  ]),
  build: typed({
    draw: stage => makePic(stage, figPic(P10('?'))),
    label: 'Angle =', post: '°', ans: 115,
    fb: v => v === 40 ? '40° is the angle at A in the top triangle. The angle marked ? is at D, between the side with one tick and the side with two ticks. Which corner of the top triangle lies between those two sides?'
      : v === 25 ? '25° is the third angle of the top triangle (' + mx('180 − 115 − 40') + '), at C. The angle marked ? is at D. Which corner of the top triangle matches D?'
      : v === 65 || v === 140 || v === 155 ? 'Nothing needs adding or taking away. The two triangles are congruent, so the angle marked ? is equal to the angle that matches it.'
      : v === 80 ? '80° is the whole angle of the kite at A. The angle marked ? is at D.'
      : v === 230 ? 'The angles at B and D are not added. The angle marked ? is one angle of the bottom triangle.' : '',
    hint: 'The two triangles have three pairs of equal sides. Which corner of the top triangle lies between the one-tick side and the two-tick side, as D does?',
    win: 'The triangles are congruent by SSS, and D matches B: each lies between the one-tick side and the two-tick side. So the angle marked ? is 115°.',
    done: pic => pic.update(figPic(P10('115°')))
  })
},

/* 11 */ {
  prompt: 'In triangle PQR, side PR is 6 cm and side QR is 9 cm. Tap the included angle of these two sides.',
  why: () => whyBox(figPic(more(P11, { shapes: [more(P11.shapes[0], { arcs: { 2: 1 } })] })), 17, [
    'PR and QR both end at R: the letter R is in both names. The included angle is where the two sides meet, so it is the angle at R.',
    'The angle at P is between PR and PQ, and the angle at Q is between QR and PQ. Each of those touches only one of the two sides.'
  ]),
  build(stage, ctl, ctx) {
    const cr = makeCorner(stage, P11, ctx);
    return {
      check() {
        const s = cr.sel();
        if (s === 2) return true;
        cr.mark('bad');
        return s === 0 ? 'The angle at P is between PR and PQ. PQ is not one of the two sides named. Which corner do both named sides touch?'
          : 'The angle at Q is between QR and PQ. PQ is not one of the two sides named. Which corner do both named sides touch?';
      },
      win: () => 'PR and QR meet at R, so the angle at R is their included angle.',
      won() { cr.mark('good'); cr.lock(); },
      solve() { cr.setSel(2); }
    };
  }
},

/* 12 */ {
  prompt: 'Triangles ABC and ADC share the side AC. Nothing has been measured. Which fact can you use straight away?',
  why: () => whyBox(figPic(P12), 16, [
    'AC belongs to both triangles, so it is one pair of equal sides that needs no measuring: ' + mx('AC = AC') + '.',
    'A shared side gives one of the three facts that SSS or SAS needs. The other two still have to be given or measured.'
  ]),
  build: choice({
    draw: stage => makePic(stage, figPic(P12)),
    items: ['The two triangles have equal areas', 'All the angles of the two triangles are equal', 'AC is the same length in both triangles'], ans: 2, cls: 'cn-one',
    fb: ['Look at the picture: triangle ABC and triangle ADC are different sizes here. Sharing a side does not make the areas equal. What is certainly the same in both?',
      'Nothing in the picture says that any angles are equal. What do the two triangles certainly have in common?', ''],
    win: 'A shared side is the same length in both triangles. It counts as one pair of equal sides.'
  })
},

/* 13 */ {
  prompt: 'AB and CD cross at M. The marks show the equal parts. Put the steps in order to show that triangle AMC is congruent to triangle BMD.',
  sub: 'The three facts can go in any order.',
  why: () => whyBox(figPic(P13), 16, [
    'First come the three facts read from the marks: two pairs of equal sides, and the angles at M between them.',
    'Only then can the test be named (SAS), and the conclusion comes last: the triangles are congruent.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(figPic(P13)));
    const od = makeOrder(ctl, ['So triangle AMC is congruent to triangle BMD.', mx('CM = DM') + ' (two ticks)', 'Two sides and the included angle are equal: SAS.', mx('AM = BM') + ' (one tick)', 'Angle AMC = angle BMD (marked arcs)'], ctx);
    return {
      check() {
        const o = od.order();
        if (o[4] !== 0) { od.mark(o.indexOf(0), 'bad'); return 'The conclusion is what the argument proves, so it comes last. Which step says what has been proved?'; }
        if (o[3] !== 2) { od.mark(o.indexOf(2), 'bad'); return 'The test can be named only after all the facts it needs have been stated. How many facts does SAS need before it?'; }
        return true;
      },
      win: () => 'Three facts, then the test, then the conclusion: the triangles are congruent by SAS.',
      won() { od.lock(); },
      solve() { od.set([3, 4, 1, 2, 0]); }
    };
  }
},

/* 14 */ {
  prompt: 'Three rods are pinned together at their ends to make a triangular frame. The pins turn freely, yet the frame never changes shape. Why?',
  why: () => whyBox(figPic(P14W), 19, [
    'The three rods have fixed lengths, and three side lengths make only one triangle (SSS). There is no other shape for the frame to move into.',
    'Four rods do not fix a shape: a rectangle of four pinned rods leans over into a parallelogram. That is why frames are braced with triangles.'
  ]),
  build: choice({
    draw: stage => makePic(stage, figPic(P14)),
    items: ['A triangle has the fewest sides of any polygon', 'Three side lengths fix one triangle (SSS)', 'The rods are stiff'], ans: 1, cls: 'cn-one',
    fb: ['That is true of triangles, but it does not explain why the frame holds its shape. Think back to the strips: how many triangles can three given lengths make?', '',
      'The rods of a four-sided frame are just as stiff, and that frame leans over. What is special about three side lengths?'],
    win: 'Three side lengths fix one triangle, so a frame of three rods has no other shape to move into.'
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(pairPic(P7W), 21, [
    'Three pairs of sides (SSS), or two pairs of sides and the included angles (SAS), are enough: three facts, not six.',
    'The angle must be the included one. These two triangles share an 8 cm side, a 5 cm side and a 30° angle that is not between them, and they are not congruent.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“To know two triangles are congruent, you must check all three sides and all three angles.”', agree: false,
        hint: 'Think of the strips of 4 cm, 6 cm and 8 cm. Did you measure any angle before your triangle fitted your partner’s?', why: 'Three pairs of equal sides are enough (SSS), and so are two pairs of sides with the included angles (SAS).' },
      { who: who[1], say: '“Two pairs of equal sides and any pair of equal angles are enough.”', agree: false,
        hint: 'Think of the 8 cm side, the 5 cm strip and the 30° angle. How many triangles did those facts make?', why: 'The angle must be the included angle. With an angle that is not between the two sides, two different triangles are possible.' },
      { who: who[2], say: '“Three pairs of equal sides are enough.”', agree: true,
        hint: 'How many different triangles can be built from three given strips?', why: 'Three side lengths make only one triangle. This is SSS.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Cam is right. Three facts can be enough, but if an angle is used it must be the included angle.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Three sides'], [4, 'Two sides and the angle between'], [9, 'Using congruence']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Three facts can be enough to know two triangles are congruent.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap cn-recap">' +
    '<li><span>SSS: three pairs of equal sides.</span></li>' +
    '<li><span>SAS: two pairs of equal sides and the included angles.</span></li>' +
    '<li><span>The angle in SAS must be between the two sides.</span></li>' +
    '<li><span>Once triangles are congruent, all their matching parts are equal.</span></li></ul>'));
}
