/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const n1 = v => (+v).toFixed(1);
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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cc-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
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
  const list = h('<div class="cc-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="cc-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
const whyBox = (pic, width, lines) => '<div class="cc-wy"><div class="cc-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cc-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
/* ---------- shapes as lists of corners ---------- */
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

// drawShape(P, s): one shape as SVG (from congruence-asa-and-rhs, with the shape's name from congruent-shapes). P turns a point in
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
//      sq: [i, ...] a small square in each of these corners (a right angle),
//      name: a letter for the whole shape, written at `at` (in units; default: the middle of the corners) }
function drawShape(P, s) {
  const px = s.pts.map(P), n = px.length, cls = s.cls || 'obj';
  const cx = px.reduce((t, p) => t + p[0], 0) / n, cy = px.reduce((t, p) => t + p[1], 0) / n;
  let out = '<polygon class="cc-sh ' + cls + '" points="' + px.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  const corner = i => {
    const v = px[i], a = px[(i + n - 1) % n], b = px[(i + 1) % n], la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const ua = [(a[0] - v[0]) / la, (a[1] - v[1]) / la], ub = [(b[0] - v[0]) / lb, (b[1] - v[1]) / lb];
    const th = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))), bl = Math.hypot(ua[0] + ub[0], ua[1] + ub[1]) || 1;
    return { v, ua, ub, th, bis: [(ua[0] + ub[0]) / bl, (ua[1] + ub[1]) / bl], sweep: ua[0] * ub[1] - ua[1] * ub[0] > 0 ? 1 : 0 };
  };
  const arc = (c, r, q) => '<path class="cc-arc' + q + '" d="M' + n1(c.v[0] + c.ua[0] * r) + ' ' + n1(c.v[1] + c.ua[1] * r) + 'A' + r + ' ' + r + ' 0 0 ' + c.sweep + ' ' + n1(c.v[0] + c.ub[0] * r) + ' ' + n1(c.v[1] + c.ub[1] * r) + '"/>';
  (s.sq || []).forEach(i => {
    const c = corner(i), k = 9;
    out += '<path class="cc-sq" d="M' + n1(c.v[0] + c.ua[0] * k) + ' ' + n1(c.v[1] + c.ua[1] * k) + 'l' + n1(c.ub[0] * k) + ' ' + n1(c.ub[1] * k) + 'l' + n1(-c.ua[0] * k) + ' ' + n1(-c.ua[1] * k) + '"/>';
  });
  Object.keys(s.arcs || {}).forEach(k => { const c = corner(+k); for (let j = 0; j < s.arcs[k]; j++) out += arc(c, (s.ar || 15) + (s.ar ? 4 : 5) * j, ''); });
  Object.keys(s.angles || {}).forEach(k => {
    const i = +k, t = s.angles[k], q = String(t)[0] === '?' ? ' q' : '', c = corner(i), far = (s.out || []).includes(i);
    const r = far ? -(9 + textW(t) / 2) : Math.max(29, (textW(t) / 2 + (q ? 9 : 5)) / Math.tan(c.th / 2));
    out += arc(c, 15, q) + '<text class="cc-lb' + q + '" x="' + n1(c.v[0] + c.bis[0] * r) + '" y="' + n1(c.v[1] + c.bis[1] * r + 5.5) + '" text-anchor="middle">' + t + '</text>';
  });
  Object.keys(s.ticks || {}).forEach(k => {
    const i = +k, cnt = s.ticks[k], a = px[i], b = px[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d;
    for (let j = 0; j < cnt; j++) {
      const t = (j - (cnt - 1) / 2) * 5.5, x = (a[0] + b[0]) / 2 + ux * t, y = (a[1] + b[1]) / 2 + uy * t;
      out += '<line class="cc-tk" x1="' + n1(x - uy * 6.5) + '" y1="' + n1(y + ux * 6.5) + '" x2="' + n1(x + uy * 6.5) + '" y2="' + n1(y - ux * 6.5) + '"/>';
    }
  });
  Object.keys(s.sides || {}).forEach(k => {
    const i = +k, t = s.sides[k], q = String(t)[0] === '?' ? ' q' : '', a = px[i], b = px[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d;
    if (inside([m[0] + nx * 3, m[1] + ny * 3], px)) { nx = -nx; ny = -ny; }                // the label goes outside the shape
    const off = ((s.ticks || {})[k] ? 12 : 8) + Math.abs(nx) * textW(t) / 2 + Math.abs(ny) * 9;
    out += '<text class="cc-lb' + q + '" x="' + n1(m[0] + nx * off) + '" y="' + n1(m[1] + ny * off + 5.5) + '" text-anchor="middle">' + t + '</text>';
  });
  if (s.labs) px.forEach((p, i) => {
    if (!s.labs[i]) return;
    const d = Math.hypot(p[0] - cx, p[1] - cy) || 1;
    out += '<text class="cc-lb nm" x="' + n1(p[0] + (p[0] - cx) / d * 14) + '" y="' + n1(p[1] + (p[1] - cy) / d * 14 + 5.5) + '" text-anchor="middle">' + s.labs[i] + '</text>';
  });
  if (s.name) { const c = s.at ? P(s.at) : [cx, cy]; out += '<text class="cc-lb nm" x="' + n1(c[0]) + '" y="' + n1(c[1] + 5.5) + '" text-anchor="middle">' + s.name + '</text>'; }
  return out;
}

// a line of text in a picture
const lab = (x, y, anchor, t, cls) => '<text class="cc-lb' + (cls ? ' ' + cls : '') + '" x="' + n1(x) + '" y="' + n1(y) + '" text-anchor="' + anchor + '">' + t + '</text>';

/* ---------- figPic: shapes drawn to scale in one picture ---------- */
// o: { w, h: the size of the picture in units, u: pixels for one unit, org: [x, y] where the point (0, 0) sits,
//      shapes: [shape, ...] as for drawShape,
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
  (o.texts || []).forEach(t => { const p = g.P(t.at); s += lab(p[0] + (t.dx || 0), p[1] + (t.dy || 0) + 5.5, 'middle', t.t, t.cls); });
  if (extra) s += extra(g);
  return '<svg class="cc-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + (o.say || 'A picture of shapes') + '">' + s + '</svg>';
}
const figW = o => '--cc-w:' + (figGeo(o).W / 15 * (o.s || 1)).toFixed(2) + 'rem';
const figPic = (o, cap) => '<div class="cc-pic" style="' + figW(o) + '">' + figSvg(o) + (cap ? '<p class="cc-cap">' + cap + '</p>' : '') + '</div>';
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const holder = h('<div class="cc-hold">' + html + '</div>');
  host.append(holder);
  return { update(html2) { holder.innerHTML = html2; } };
}

/* ---------- pairPic: shapes side by side (from congruence-asa-and-rhs) ---------- */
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
  return '<svg class="cc-svg" viewBox="0 0 ' + g.W + ' ' + n1(g.H) + '" role="img" aria-label="' + (o.say || 'Two shapes side by side') + '">' + o.shapes.map((sh, k) => drawShape(g.Ps[k], sh)).join('') + '</svg>';
}
const pairPic = (o, cap) => '<div class="cc-pic" style="--cc-w:' + (350 / 15 * (o.s || 1)).toFixed(2) + 'rem">' + pairSvg(o) + (cap ? '<p class="cc-cap">' + cap + '</p>' : '') + '</div>';

/* ---------- shapes on a grid (from congruent-shapes) ---------- */
// gridSvg(o): shapes drawn to scale on a grid of unit squares. gridPic(o, cap) is the same as HTML.
// o: { w, h: the size of the grid in units, u: pixels for one unit (default: as large as fits, up to 30),
//      shapes: [shape, ...] as for drawShape, say: the description }
function gridGeo(o) {
  const u = o.u || Math.min(30, Math.floor(334 / o.w)), pad = 8;
  return { u, pad, W: o.w * u + 2 * pad, H: o.h * u + 2 * pad, P: p => [pad + p[0] * u, pad + (o.h - p[1]) * u] };
}
function gridSvg(o) {
  const g = gridGeo(o), u = g.u, pad = g.pad;
  let s = '<rect class="cc-bg" x="' + pad + '" y="' + pad + '" width="' + o.w * u + '" height="' + o.h * u + '"/>';
  for (let i = 0; i <= o.w; i++) s += '<line class="cc-gl" x1="' + (pad + i * u) + '" y1="' + pad + '" x2="' + (pad + i * u) + '" y2="' + (pad + o.h * u) + '"/>';
  for (let j = 0; j <= o.h; j++) s += '<line class="cc-gl" x1="' + pad + '" y1="' + (pad + j * u) + '" x2="' + (pad + o.w * u) + '" y2="' + (pad + j * u) + '"/>';
  (o.shapes || []).forEach(sh => { s += drawShape(g.P, sh); });
  return '<svg class="cc-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + (o.say || 'Shapes on a grid') + '">' + s + '</svg>';
}
const gridPic = (o, cap) => '<div class="cc-pic" style="--cc-w:' + (gridGeo(o).W / 15 * (o.s || 1)).toFixed(2) + 'rem">' + gridSvg(o) + (cap ? '<p class="cc-cap">' + cap + '</p>' : '') + '</div>';

/* ---------- makeCorner: tap a corner of a triangle (from congruence-sss-and-sas) ---------- */
// A figPic with one triangle whose corners are buttons (40 px across; Tab reaches each and Enter or Space picks it).
// o: as for figPic, with tap: { shape: the number of the shape, names: what to call each corner }.
// Returns { sel(), setSel(i), mark(c), lock() }.
function makeCorner(host, o, ctx) {
  const wrap = h('<div class="cc-pic cc-tap" style="' + figW(o) + '"></div>');
  let sel = null, mark = '', locked = false;
  const paint = () => {
    wrap.innerHTML = figSvg(o, g => {
      const px = o.shapes[o.tap.shape].pts.map(g.P), n = px.length;
      let s = '';
      if (sel != null) {
        const v = px[sel], a = px[(sel + n - 1) % n], b = px[(sel + 1) % n], la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]), r = 26;
        const p = [v[0] + (a[0] - v[0]) / la * r, v[1] + (a[1] - v[1]) / la * r], q = [v[0] + (b[0] - v[0]) / lb * r, v[1] + (b[1] - v[1]) / lb * r];
        const sweep = (a[0] - v[0]) * (b[1] - v[1]) - (a[1] - v[1]) * (b[0] - v[0]) > 0 ? 1 : 0;
        s += '<path class="cc-wedge' + (mark ? ' ' + mark : '') + '" d="M' + n1(v[0]) + ' ' + n1(v[1]) + 'L' + n1(p[0]) + ' ' + n1(p[1]) + 'A' + r + ' ' + r + ' 0 0 ' + sweep + ' ' + n1(q[0]) + ' ' + n1(q[1]) + 'Z"/>';
      }
      if (!locked) px.forEach((p, i) => { s += '<circle class="cc-hit" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="20" data-i="' + i + '" tabindex="0" role="button" aria-pressed="' + (sel === i) + '" aria-label="' + o.tap.names[i] + '"/>'; });
      return s;
    }, !locked);
  };
  const choose = t => {
    const c = t.closest && t.closest('.cc-hit');
    if (!c || locked) return false;
    sel = +c.dataset.i; mark = ''; paint();
    const again = wrap.querySelector('.cc-hit[data-i="' + sel + '"]'); if (again) again.focus({ preventScroll: true });
    ctx.touch(true); return true;
  };
  wrap.addEventListener('click', e => { choose(e.target); });
  wrap.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && choose(e.target)) { e.preventDefault(); e.stopPropagation(); } });
  paint();
  host.append(wrap);
  return { sel: () => sel, setSel(i) { sel = i; mark = ''; paint(); }, mark(c) { mark = c || ''; paint(); }, lock() { locked = true; paint(); } };
}

/* ---------- questions ---------- */
// A single-choice question. q: { draw(stage), items, ans, fb, win, cls, done(pic) }
const choice = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.cls) ch.wrap.classList.add(q.cls);
  return {
    pic,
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
// A question with one typed number under the picture. q: { draw(stage), label, post, ans, fb(v), hint, win, done(pic) }
const typed = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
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

// the pictures: every shape is drawn to scale from its numbers
const cm = v => v + ' cm';
const CS = 'congruent-shapes', SS = 'congruence-sss-and-sas', AR = 'congruence-asa-and-rhs';
const quarter = pts => norm(pts.map(p => [p[1], -p[0] + 0]));                    // a quarter turn clockwise
// 1: a parallelogram 2 squares along the bottom and 2 squares high, its top 1 square to the right, and five others
const PA = [[0, 0], [2, 0], [3, 2], [1, 2]];
const PB = quarter(PA);                                                          // turned
const PC = grow(PA, 1.5);                                                        // every side one and a half times as long
const PD = norm(mirror(PA));                                                     // turned over
const PE = [[0, 0], [2, 0], [4, 2], [2, 2]];                                     // the same base and height, leaning further
const PF = quarter(PD);                                                          // turned over, then turned
const SIX = { w: 15, h: 9, u: 22, shapes: [
  { pts: shift(PA, 1, 5), name: 'A' }, { pts: shift(PB, 6, 5), cls: 'two', name: 'B' }, { pts: shift(PC, 10, 5), cls: 'two', name: 'C' },
  { pts: shift(PD, 1, 1), cls: 'two', name: 'D' }, { pts: shift(PE, 6, 1), cls: 'two', name: 'E' }, { pts: shift(PF, 12, 1), cls: 'two', name: 'F' }],
  say: 'Six shapes on a grid of squares, each with two pairs of parallel sides. A is 2 squares along the bottom and 2 squares high, and its top is 1 square to the right of its bottom. B is A turned a quarter turn. C is the same shape as A, 3 squares along the bottom and 3 squares high. D is A turned over: its top is 1 square to the left of its bottom. E is 2 squares along the bottom and 2 squares high, and its top is 2 squares to the right of its bottom. F is A turned over and turned a quarter turn' };
// 2: Cam's triangle, with angles of 35°, 65° and 80°, and (in the Why? panel) a larger triangle with the same angles
const A2 = { 0: '35°', 1: '65°', 2: '80°' };
const P2 = { u: 30, padY: 18, shapes: [{ pts: asa(35, 6, 65), angles: A2 }],
  say: 'Cam’s triangle, with angles of 35, 65 and 80 degrees. No side lengths are given' };
const P2W = { w: 8.6, h: 4.7, u: 26, org: [0.8, 0.5], shapes: [{ pts: asa(35, 7, 65), cls: 'two' }, { pts: asa(35, 4, 65) }],
  say: 'Two triangles with the same three angles, drawn in the same corner. The yellow one covers only part of the purple one: its sides are shorter' };
// 3: a triangle with sides in the ratio 10 : 7 : 5, marked with one, two and three ticks, and a copy turned over and turned
const T3 = sss(10, 7, 5), K3 = { 0: 1, 1: 2, 2: 3 };
const P3 = { gap: 56, shapes: [{ pts: T3, ticks: K3 }, { pts: pose(T3, true, 150), cls: 'two', ticks: K3 }],
  say: 'Two triangles. In each, one side is marked with one tick, one with two ticks and one with three ticks. No angles are marked. The purple triangle is turned over and turned round' };
// 4: a quadrilateral ABCD with AB = 8 cm, BC = 4 cm, CD = 7 cm and DA = 6 cm and a right angle at A, and a copy turned
// so that the side that matches CD lies along the bottom
const meet = (p, rp, q, rq) => {                                                 // where a circle round p meets a circle round q (the point on the right going from p to q)
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), a = (rp * rp - rq * rq + L * L) / (2 * L), ht = Math.sqrt(rp * rp - a * a), u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
  return [p[0] + u[0] * a + u[1] * ht, p[1] + u[1] * a - u[0] * ht];
};
const QC = meet([8, 0], 4, [0, 6], 7);
const QUAD = [[0, 0], [8, 0], QC, [0, 6]];
const QUAD2 = turn(QUAD, -Math.atan2(6 - QC[1], 0 - QC[0]) / RAD);
const P4 = v => ({ padX: 34, shapes: [{ pts: QUAD, labs: ['A', 'B', 'C', 'D'], sides: { 0: cm(8), 1: cm(4), 2: cm(7), 3: cm(6) }, sq: [0] }, { pts: QUAD2, cls: 'two', sides: { 2: v }, sq: [0] }],
  say: 'Two shapes with four sides, of the same shape and size. In A B C D, A B along the bottom is 8 centimetres, B C on the right is 4 centimetres, the sloping side C D along the top is 7 centimetres and D A on the left is 6 centimetres, with a right angle at A, bottom left. The purple shape is A B C D turned about half a turn, so that its right angle is at the top right. Its bottom side is ' + (v === '?' ? 'marked with a question mark' : '7 centimetres') });
// 5: four pairs. A: two sides and the angle between them. B: a right angle, the hypotenuse and another side.
// C: a right angle and the hypotenuse only, on two different triangles. D: two angles and the side between them
const TA = sas(3, 110, 1.8), TB = [[0, 0], [3.2, 0], [0, 2.4]], TC = [[0, 0], [3, 0], [0, 2]], TC2 = [[0, 0], [3.4, 0], [0, 1.2]], TD = asa(40, 3.4, 65);
const MA = { ticks: { 0: 1, 2: 2 }, arcs: { 0: 1 }, ar: 11 }, MB = { sq: [0], ticks: { 1: 1, 0: 2 } }, MC = { sq: [0], ticks: { 1: 1 } }, MD = { ticks: { 0: 1 }, arcs: { 0: 1, 1: 2 }, ar: 11 };
const put = (pts, cx, y0) => { const b = box(pts); return shift(pts, cx - (b.x0 + b.x1) / 2, y0 - b.y0); };
const P5 = { w: 16.4, h: 7.9, u: 20, shapes: [
  more({ pts: put(TA, 2.1, 5.1) }, MA), more({ pts: put(pose(TA, true, 180), 6.1, 5.1), cls: 'two' }, MA),
  more({ pts: put(TB, 10.3, 5.1) }, MB), more({ pts: put(pose(TB, true, 0), 14.3, 5.1), cls: 'two' }, MB),
  more({ pts: put(TC, 2.1, 1.1) }, MC), more({ pts: put(pose(TC2, true, 0), 6.1, 1.1), cls: 'two' }, MC),
  more({ pts: put(TD, 10.3, 1.1) }, MD), more({ pts: put(pose(TD, true, 180), 14.3, 1.1), cls: 'two' }, MD)],
  texts: [{ at: [4.1, 4.3], t: 'Pair A', cls: 'cap' }, { at: [12.3, 4.3], t: 'Pair B', cls: 'cap' }, { at: [4.1, 0.3], t: 'Pair C', cls: 'cap' }, { at: [12.3, 0.3], t: 'Pair D', cls: 'cap' }],
  say: 'Four pairs of triangles, each a yellow triangle beside a purple one. Pair A: two sides are marked equal, and the angle between them. Pair B: each triangle has a right angle; the hypotenuses are marked equal and one other side is marked equal. Pair C: each triangle has a right angle and the hypotenuses are marked equal; no other side is marked, and the purple triangle is longer and lower. Pair D: two angles are marked equal, and the side between them' };
// 6: a 10 cm side, a 6 cm side and a 25° angle opposite the 6 cm side: two triangles fit
const MID6 = 10 * Math.cos(25 * RAD), ROOT6 = Math.sqrt(36 - Math.pow(10 * Math.sin(25 * RAD), 2));
const tri6 = d => [[0, 0], [10, 0], [d * Math.cos(25 * RAD), d * Math.sin(25 * RAD)]];
const M6 = { sides: { 0: cm(10), 1: cm(6) }, angles: { 0: '25°' } };
const P6 = { u: 14, padY: 16, shapes: [more({ pts: tri6(MID6 + ROOT6) }, M6)],
  say: 'Leo’s triangle. A 10 centimetre side lies along the bottom. The angle at its left end is 25 degrees. A 6 centimetre side leans out to the right from its right end to meet the third side, which slopes up from the left end' };
// the Why? picture: both triangles on the same 10 cm side, the purple one lying on the yellow one
const P6W = { w: 14.8, h: 7.5, u: 22, org: [1, 1], shapes: [more({ pts: tri6(MID6 + ROOT6) }, M6), { pts: tri6(MID6 - ROOT6), cls: 'two', sides: { 1: cm(6) } }],
  say: 'Two triangles drawn on the same 10 centimetre side, with the same 25 degree angle at its left end. In the yellow triangle the 6 centimetre side leans out to the right from the right end, and the third side is ' + (MID6 + ROOT6).toFixed(1) + ' centimetres. In the purple triangle, which lies inside the yellow one, the 6 centimetre side leans back towards the angle and the third side is ' + (MID6 - ROOT6).toFixed(1) + ' centimetres' };
// 7: triangle DEF and triangle XYZ, congruent, with the angles at E and Y marked (Why? panel only)
const T7 = sss(6, 4.5, 5.5);
const P7 = { gap: 64, shapes: [{ pts: T7, labs: ['D', 'E', 'F'], arcs: { 1: 1 } }, { pts: pose(T7, false, 115), cls: 'two', labs: ['X', 'Y', 'Z'], arcs: { 1: 1 } }],
  say: 'Triangle D E F and triangle X Y Z, which is D E F turned. The angle at E and the angle at Y are marked with matching arcs' };
// 8: triangle KLM with KL = 7 cm and KM = 5 cm (and LM = 6 cm, not labelled). The corners are L, K, M
const T8 = sss(7, 5, 6);
const P8 = { w: 9.8, h: 6.5, u: 24, org: [1.4, 1.2], shapes: [{ pts: T8, labs: ['L', 'K', 'M'], sides: { 0: cm(7), 1: cm(5) } }], tap: { shape: 0, names: ['The angle at L', 'The angle at K', 'The angle at M'] },
  say: 'Triangle K L M. L is at the bottom left, K at the bottom right and M at the top. Side K L, along the bottom, is 7 centimetres and side K M, on the right, is 5 centimetres' };
// 9: right-angled triangles with sides of 9 cm, 12 cm and 15 cm. The hypotenuse has one tick and the 9 cm side two ticks
const R9 = [[0, 0], [9, 0], [0, 12]], K9 = { 1: 1, 0: 2 };
const P9 = v => ({ gap: 64, padX: 46, shapes: [{ pts: R9, sq: [0], ticks: K9, sides: { 0: cm(9), 1: cm(15), 2: cm(12) } }, { pts: pose(R9, true, 270), cls: 'two', sq: [0], ticks: K9, sides: { 2: v } }],
  say: 'Two right-angled triangles. The yellow one stands upright: its side along the bottom, with two ticks, is 9 centimetres, its upright side, with no ticks, is 12 centimetres and its hypotenuse, with one tick, is 15 centimetres. The purple one is turned over and lies on its side: its hypotenuse has one tick, its upright side has two ticks, and its side along the bottom, with no ticks, is ' + (v === '?' ? 'marked with a question mark' : '12 centimetres') });

const TESTS = ['SSS', 'SAS', 'ASA', 'RHS', 'Not enough'];
// feedback for a wrong test chosen for a pair: what that test would need
const need = (pair, none) => [
  'SSS needs three pairs of equal sides. How many sides are marked in each triangle of pair ' + pair + '?',
  'SAS needs two pairs of equal sides with the angle between them. Count the marked sides in each triangle of pair ' + pair + '.',
  'ASA needs two pairs of equal angles and a pair of matching sides. Count the marked angles in each triangle of pair ' + pair + '.',
  'RHS needs a right angle in each triangle. Is one marked in pair ' + pair + '?', none];

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Congruence',
  sub: 'There are 9 questions, mixed from the three lessons on congruence: congruent shapes and the four tests for congruent triangles. Read what each one asks for. After two tries, the check shows the answer and moves on.'
},

/* 1: which shapes are congruent to A */ {
  from: CS,
  prompt: 'Which of these shapes are congruent to shape A? Choose all of them.',
  why: () => whyBox(gridPic(SIX), 21, [
    'Cut A out of paper. Turn it and it lies exactly on B. Turn it over and it lies on D. Turn it over and turn it, and it lies on F.',
    'C is the same shape as A with every side one and a half times as long. E has the same base and height as A, but it leans further, so its sloping sides are longer.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, gridPic(SIX));
    const ch = makeChoices(ctl, ['B', 'C', 'D', 'E', 'F'], ctx, true);
    ch.wrap.classList.add('cc-five');
    const want = [0, 2, 4];
    return {
      pic,
      check() {
        const s = ch.sel();
        if (s.length === 3 && want.every(i => s.includes(i))) return true;
        s.filter(i => !want.includes(i)).forEach(i => ch.mark(i, 'bad'));
        return s.includes(1) ? 'C is the same shape as A, but count the squares along the bottom of each. Could A cover C exactly?'
          : s.includes(3) ? 'E is as long along the bottom as A and as high, but compare how far each one leans. Could A cover E exactly?'
          : !s.includes(0) && s.includes(2) && s.includes(4) ? 'You have left out a shape that A can be laid on exactly. A shape cut out of paper can be turned round.'
          : 'You have left out at least one shape that A can be laid on exactly. A shape cut out of paper can be turned round, and it can be turned over.';
      },
      win: () => 'B is A turned, D is A turned over, and F is A turned over and turned. C is larger than A, and E is a different shape.',
      won() { want.forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set(want); }
    };
  }
},

/* 2: the same three angles */ {
  from: AR,
  prompt: 'Cam’s triangle has angles of 35°, 65° and 80°. Dee draws a triangle with the same three angles. Must Dee’s triangle be congruent to Cam’s?',
  why: () => whyBox(figPic(P2W), 15, [
    'These two triangles both have angles of 35°, 65° and 80°, and the yellow one covers only part of the purple one: every side is shorter.',
    'Three angles fix the shape of a triangle. They do not fix its size, so at least one pair of sides must be known to be equal.'
  ]),
  build: choice({
    draw: stage => makePic(stage, pairPic(P2, 'Cam’s triangle')),
    items: ['Yes', 'No'], ans: 1,
    fb: ['Picture Cam’s triangle on a photocopier that is set to enlarge. What happens to its angles? What happens to its sides?', ''],
    win: 'The same three angles give the same shape, but Dee’s triangle can be larger or smaller than Cam’s. Equal angles do not make triangles congruent.'
  })
},

/* 3: three pairs of equal sides */ {
  from: SS,
  prompt: 'Sides with the same number of ticks are equal. Which test shows that these two triangles are congruent?',
  why: () => whyBox(pairPic(P3), 21, [
    'The ticks show three pairs of equal sides: side, side, side. No angle is marked, so a test that uses an angle cannot be the one.',
    'Three side lengths make only one triangle, so the purple triangle is the yellow one turned over and turned round.'
  ]),
  build: choice({
    draw: stage => makePic(stage, pairPic(P3)),
    items: ['SSS', 'SAS', 'ASA', 'RHS'], ans: 0, cls: 'cc-four',
    fb: ['', 'SAS uses two pairs of sides and the angle between them. Is any angle marked? Count the pairs of marked sides.',
      'ASA needs two pairs of equal angles. Is any angle marked in these triangles?',
      'RHS needs a right angle in each triangle. Is one marked here?'],
    win: 'Three pairs of sides are equal, and no angle is needed. The test is SSS.'
  })
},

/* 4: a matching side of a turned shape */ {
  from: CS,
  prompt: 'These two shapes are congruent: the purple one is ABCD turned. How long is the side marked ?',
  why: () => whyBox(pairPic(P4('7 cm')), 21, [
    'Start from the right angle. In ABCD it sits between the 8 cm side and the 6 cm side. In the purple shape the right angle is at the top right: the long side that slopes down from it to the left is the 8 cm side, and the side that goes down from it on the right is the 6 cm side.',
    'The side marked ? joins the far end of that 6 cm side, as CD joins the far end of DA. So it matches CD, which is 7 cm, not the bottom side of ABCD.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pairPic(P4('?'))),
    label: 'Side marked ? =', post: 'cm', ans: 7,
    fb: v => v === 8 ? '8 cm is the bottom side of ABCD, and the side marked ? is at the bottom of the purple shape. But the purple shape has been turned, so its sides are in new places. Where has the right angle gone?'
      : v === 6 ? '6 cm is the side DA, which touches the right angle. Find the right angle in the purple shape. Does the side marked ? touch it?'
      : v === 4 ? '4 cm is the side BC, which joins the far end of the longest side. Find the right angle in the purple shape and the longest side beside it. Does the side marked ? join the far end of that side?'
      : v === 25 ? '25 cm is the distance all the way round ABCD. The question asks for one side.' : '',
    hint: 'Find the right angle in each shape and the longest side beside it. Then go round both shapes the same way until you reach the side marked ?',
    win: 'Going round from the right angle, the side marked ? joins the far end of the 6 cm side, so it matches CD and is 7 cm.',
    done: pic => pic.update(pairPic(P4('7 cm')))
  })
},

/* 5: a test for each pair, or not enough */ {
  from: AR,
  prompt: 'The marks show equal sides and angles. Do they prove each pair congruent? Choose a test, or not enough.',
  why: () => whyBox(figPic(P5), 22, [
    'Pair A: two sides and the angle between them (SAS). Pair B: a right angle, the hypotenuse and one other side (RHS). Pair D: two angles and the side between them (ASA).',
    'Pair C has a right angle and the hypotenuse, but no second side. That is one fact short of RHS: the purple triangle is longer and lower than the yellow one.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, figPic(P5));
    const pk = makePick(ctl, [
      { lab: 'Pair A', ans: 1, why: [need('A')[0], '', need('A')[2], need('A')[3], 'Two sides and an angle are marked in pair A. Where is the marked angle: between the two marked sides, or somewhere else?'] },
      { lab: 'Pair B', ans: 3, why: [need('B')[0], 'Two sides are marked in pair B, but SAS needs the angle between them. Is the right angle between the two marked sides?', need('B')[2], '', 'Each triangle of pair B has a right angle, and two sides are marked. Which side is opposite the right angle?'] },
      { lab: 'Pair C', ans: 4, why: [need('C')[0], need('C')[1], 'ASA needs two pairs of equal angles. The right angles are one pair. Is another angle marked in pair C?',
        'Each triangle of pair C has a right angle, and the hypotenuses are marked. RHS needs one more pair of equal sides. Is another side marked?', ''] },
      { lab: 'Pair D', ans: 2, why: need('D', 'Two angles and a side are marked in pair D. Where is the marked side: between the two marked angles, or somewhere else?') }
    ], TESTS, ctx);
    ctl.lastElementChild.classList.add('cc-two');
    return { pic, check: () => pk.judge(), win: () => 'Pair A is congruent by SAS, pair B by RHS and pair D by ASA. Pair C has only a right angle and the hypotenuse, which is not enough.', won() { pk.won(); }, solve() { pk.solve(); } };
  }
},

/* 6: two sides and an angle that is not between them */ {
  from: SS,
  prompt: 'Leo’s triangle has a 10 cm side, a 6 cm side and a 25° angle, as shown. Mia draws a triangle with the same facts in the same places. Must it be congruent to Leo’s?',
  why: () => whyBox(figPic(P6W), 17, [
    'Both triangles have the 10 cm side, a 6 cm side and the 25° angle, which is not between them. The third side of the yellow triangle is ' + (MID6 + ROOT6).toFixed(1) + ' cm and the third side of the purple one is ' + (MID6 - ROOT6).toFixed(1) + ' cm.',
    'The 25° angle does not hold the 6 cm side still: it can swing to touch the sloping side in two places. SAS needs the included angle, the one between the two sides.'
  ]),
  build: choice({
    draw: stage => makePic(stage, pairPic(P6)),
    items: ['Yes: two sides and an angle make SAS', 'Yes: any three measurements fix a triangle', 'No: the 25° angle is not the included angle'], ans: 2, cls: 'cc-one',
    fb: ['SAS needs the angle between the two sides. Find the 25° angle in Leo’s triangle. Which two sides is it between?',
      'Think of Cam’s triangle: knowing its three angles did not fix its size. Here, picture the 6 cm side as a strip hinged at the right-hand end of the 10 cm side. As it swings, in how many places can its free end touch the sloping side?', ''],
    win: 'The 25° angle is not between the 10 cm and 6 cm sides, so these facts fit two different triangles. Mia’s triangle need not be congruent to Leo’s.'
  })
},

/* 7: matching angles from the order of the letters */ {
  from: CS,
  prompt: 'Triangle DEF is congruent to triangle XYZ. Which angle of triangle XYZ is equal to angle E?',
  why: () => whyBox(pairPic(P7), 21, [
    'The letters are in matching order: D matches X, E matches Y and F matches Z.',
    'E is the second letter of DEF, so it matches the second letter of XYZ. Angle E = angle Y, whichever way the triangles are turned.'
  ]),
  build: choice({
    draw: stage => { stage.hidden = true; return null; },
    items: ['Angle X', 'Angle Y', 'Angle Z'], ans: 1, cls: 'cc-three',
    fb: ['X is the first letter of XYZ, so it matches the first letter of DEF. Where does E come in the name DEF?', '',
      'Z is the third letter of XYZ, so it matches the third letter of DEF. Where does E come in the name DEF?'],
    win: 'E is the second letter of DEF and Y is the second letter of XYZ, so angle E = angle Y.'
  })
},

/* 8: the included angle */ {
  from: SS,
  prompt: 'In triangle KLM, side KL is 7 cm and side KM is 5 cm. Tap the included angle of these two sides.',
  why: () => whyBox(figPic(more(P8, { shapes: [more(P8.shapes[0], { arcs: { 1: 1 } })] })), 17, [
    'KL and KM both end at K: the letter K is in both names. The included angle is where the two sides meet, so it is the angle at K.',
    'The angle at L is between KL and LM, and the angle at M is between KM and LM. Each of those touches only one of the two sides.'
  ]),
  build(stage, ctl, ctx) {
    const cr = makeCorner(stage, P8, ctx);
    return {
      check() {
        const s = cr.sel();
        if (s === 1) return true;
        cr.mark('bad');
        return s === 0 ? 'The angle at L is between KL and LM. LM is not one of the two sides named. Which corner do both named sides touch?'
          : 'The angle at M is between KM and LM. LM is not one of the two sides named. Which corner do both named sides touch?';
      },
      win: () => 'KL and KM meet at K, so the angle at K is their included angle.',
      won() { cr.mark('good'); cr.lock(); },
      solve() { cr.setSel(1); }
    };
  }
},

/* 9: the third side of a triangle congruent by RHS */ {
  from: AR,
  prompt: 'Each triangle has a right angle. The hypotenuses are equal (one tick) and one other pair of sides is equal (two ticks). How long is the side marked ?',
  why: () => whyBox(pairPic(P9('12 cm')), 21, [
    'A right angle, equal hypotenuses and one other pair of equal sides: the triangles are congruent by RHS, so their third sides are equal too.',
    'The side marked ? has no ticks, so it matches the side of the yellow triangle with no ticks, which is 12 cm. It does not match the 9 cm side, although both lie along the bottom.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pairPic(P9('?'))),
    label: 'Side marked ? =', post: 'cm', ans: 12,
    fb: v => v === 9 ? '9 cm is the side with two ticks, along the bottom of the yellow triangle. The purple triangle has been turned over and turned. Where is its side with two ticks?'
      : v === 15 ? '15 cm is the hypotenuse, the side with one tick. The side marked ? touches the right angle, so it is not the hypotenuse.'
      : v === 6 ? '6 is ' + mx('15 − 9') + '. Nothing needs taking away. The triangles are congruent, so the side marked ? is equal to the side that matches it.'
      : v === 24 ? '24 is ' + mx('15 + 9') + '. Nothing needs adding. The triangles are congruent, so the side marked ? is equal to the side that matches it.'
      : v === 36 ? '36 cm is the distance all the way round the yellow triangle. The question asks for one side.' : '',
    hint: 'Use the tick marks to match the sides. The side marked ? has no ticks. Which side of the yellow triangle has no ticks?',
    win: 'The triangles are congruent by RHS. The side marked ? matches the side with no ticks in the yellow triangle, which is 12 cm.',
    done: pic => pic.update(pairPic(P9('12 cm')))
  })
}
];

const SECTIONS = [[0, 'Level Check']];
