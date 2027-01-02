// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['congruent', 'corresponding sides', 'transformation'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cg-abox">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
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
  const list = h('<div class="cg-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="cg-prow"><p>' + r.lab + '</p><div class="yn" role="group" aria-label="' + r.lab + '">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
const whyBox = (pic, width, lines) => '<div class="cg-wy"><div class="cg-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cg-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// apply(points, t): the image of a list of points [[x, y], ...] under the transformation t:
//   { type: 'translate', dx, dy } (right and up are positive),
//   { type: 'reflect', axis: 'x' or 'y' } (the mirror line is that axis),
//   { type: 'rotate', turns: quarter turns anticlockwise (negative for clockwise), about: [x, y] (default the origin) }.
function apply(pts, t) {
  return pts.map(p => {
    if (t.type === 'translate') return [p[0] + t.dx, p[1] + t.dy];
    if (t.type === 'reflect') return t.axis === 'x' ? [p[0], -p[1] + 0] : [-p[0] + 0, p[1]];
    const c = t.about || [0, 0], n = (((t.turns || 0) % 4) + 4) % 4;
    let x = p[0] - c[0], y = p[1] - c[1];
    for (let i = 0; i < n; i++) { const nx = -y; y = x; x = nx; }
    return [x + c[0] + 0, y + c[1] + 0];
  });
}

/* ---------- shapes as lists of corners ---------- */
// A shape is a list of corners [[x, y], ...] in order round the shape, in units, with y going up.
const shift = (pts, dx, dy) => pts.map(p => [p[0] + dx, p[1] + dy]);
const grow = (pts, k) => pts.map(p => [p[0] * k, p[1] * k]);
const mirror = pts => pts.map(p => [-p[0] + 0, p[1]]);                                 // a flip: left and right change places
const turn = (pts, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]); };   // anticlockwise about (0, 0)
const box = pts => ({ x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), y1: Math.max(...pts.map(p => p[1])) });
const norm = pts => { const b = box(pts); return shift(pts, -b.x0, -b.y0); };            // moved so that it sits in the corner at (0, 0)
const key = pts => pts.map(p => Math.round(p[0] * 100) + ',' + Math.round(p[1] * 100)).sort().join(' ');   // the same for two shapes with the same corners
const inside = (q, px) => { let c = false; for (let i = 0, j = px.length - 1; i < px.length; j = i++) { const a = px[i], b = px[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const textW = t => String(t).length * 8.6;

// drawShape(P, s): one shape as SVG. P turns a point in units into a point on the page.
// s: { pts, cls: 'obj' (yellow, the first shape), 'two' (purple, a second shape) or 'ghost' (a dashed outline),
//      labs: a letter for each corner, written outside it,
//      sides: { i: text } a label outside the side from corner i to the next corner ('6 cm'; a label that starts
//             with ? is the length to find, in blue),
//      angles: { i: text } an arc in corner i with its size written inside the shape ('40°', or '?' in blue),
//      sq: [i, ...] a small square in each of these corners (a right angle),
//      name: a letter for the whole shape, written at `at` (in units; default: the middle of the corners) }
function drawShape(P, s) {
  const px = s.pts.map(P), n = px.length, cls = s.cls || 'obj';
  const cx = px.reduce((t, p) => t + p[0], 0) / n, cy = px.reduce((t, p) => t + p[1], 0) / n;
  let out = '<polygon class="cg-sh ' + cls + '" points="' + px.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ') + '"/>';
  (s.sq || []).forEach(i => {
    const v = px[i], a = px[(i + n - 1) % n], b = px[(i + 1) % n], la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]), k = 9;
    const ua = [(a[0] - v[0]) / la * k, (a[1] - v[1]) / la * k], ub = [(b[0] - v[0]) / lb * k, (b[1] - v[1]) / lb * k];
    out += '<path class="cg-sq" d="M' + n1(v[0] + ua[0]) + ' ' + n1(v[1] + ua[1]) + 'l' + n1(ub[0]) + ' ' + n1(ub[1]) + 'l' + n1(-ua[0]) + ' ' + n1(-ua[1]) + '"/>';
  });
  Object.keys(s.angles || {}).forEach(k => {
    const i = +k, t = s.angles[k], q = String(t)[0] === '?' ? ' q' : '', v = px[i], a = px[(i + n - 1) % n], b = px[(i + 1) % n];
    const la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const ua = [(a[0] - v[0]) / la, (a[1] - v[1]) / la], ub = [(b[0] - v[0]) / lb, (b[1] - v[1]) / lb];
    const th = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))), bl = Math.hypot(ua[0] + ub[0], ua[1] + ub[1]) || 1, bis = [(ua[0] + ub[0]) / bl, (ua[1] + ub[1]) / bl];
    const r0 = 15, r = Math.max(29, (textW(t) / 2 + 5) / Math.tan(th / 2)), sweep = ua[0] * ub[1] - ua[1] * ub[0] > 0 ? 1 : 0;
    out += '<path class="cg-arc' + q + '" d="M' + n1(v[0] + ua[0] * r0) + ' ' + n1(v[1] + ua[1] * r0) + 'A' + r0 + ' ' + r0 + ' 0 0 ' + sweep + ' ' + n1(v[0] + ub[0] * r0) + ' ' + n1(v[1] + ub[1] * r0) + '"/>' +
      '<text class="cg-lb' + q + '" x="' + n1(v[0] + bis[0] * r) + '" y="' + n1(v[1] + bis[1] * r + 5.5) + '" text-anchor="middle">' + t + '</text>';
  });
  Object.keys(s.sides || {}).forEach(k => {
    const i = +k, t = s.sides[k], q = String(t)[0] === '?' ? ' q' : '', a = px[i], b = px[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d;
    if (inside([m[0] + nx * 3, m[1] + ny * 3], px)) { nx = -nx; ny = -ny; }                // the label goes outside the shape
    const off = 8 + Math.abs(nx) * textW(t) / 2 + Math.abs(ny) * 9;
    out += '<text class="cg-lb' + q + '" x="' + n1(m[0] + nx * off) + '" y="' + n1(m[1] + ny * off + 5.5) + '" text-anchor="middle">' + t + '</text>';
  });
  if (s.labs) px.forEach((p, i) => {
    const d = Math.hypot(p[0] - cx, p[1] - cy) || 1;
    out += '<text class="cg-lb nm" x="' + n1(p[0] + (p[0] - cx) / d * 14) + '" y="' + n1(p[1] + (p[1] - cy) / d * 14 + 5.5) + '" text-anchor="middle">' + s.labs[i] + '</text>';
  });
  if (s.name) { const c = s.at ? P(s.at) : [cx, cy]; out += '<text class="cg-lb nm" x="' + n1(c[0]) + '" y="' + n1(c[1] + 5.5) + '" text-anchor="middle">' + s.name + '</text>'; }
  return out;
}

/* ---------- shapes on a grid ---------- */
// gridSvg(o): shapes drawn to scale on a grid of unit squares. gridPic(o, cap) is the same as HTML, with an
// optional caption under it.
// o: { w, h: the size of the grid in units, u: pixels for one unit (default: as large as fits, up to 30),
//      grid: false to leave the grid lines out (the shapes are still to scale),
//      org: [x, y] where the point (0, 0) of the shapes sits on the grid (default the bottom left-hand corner),
//      axes: true to draw an x-axis and a y-axis through org,
//      shapes: [shape, ...] as for drawShape,
//      lines: [{ pts, cls: 'cut' (a cut through a shape) or 'mir' (a mirror line) }],
//      say: the description }
function gridGeo(o) {
  const u = o.u || Math.min(30, Math.floor(334 / o.w)), pad = 8, org = o.org || [0, 0];
  return { u, pad, W: o.w * u + 2 * pad, H: o.h * u + 2 * pad, P: p => [pad + (p[0] + org[0]) * u, pad + (o.h - p[1] - org[1]) * u] };
}
function gridSvg(o) {
  const g = gridGeo(o), u = g.u, pad = g.pad, org = o.org || [0, 0];
  let s = '';
  if (o.grid !== false) {
    s += '<rect class="cg-bg" x="' + pad + '" y="' + pad + '" width="' + o.w * u + '" height="' + o.h * u + '"/>';
    for (let i = 0; i <= o.w; i++) s += '<line class="cg-gl" x1="' + (pad + i * u) + '" y1="' + pad + '" x2="' + (pad + i * u) + '" y2="' + (pad + o.h * u) + '"/>';
    for (let j = 0; j <= o.h; j++) s += '<line class="cg-gl" x1="' + pad + '" y1="' + (pad + j * u) + '" x2="' + (pad + o.w * u) + '" y2="' + (pad + j * u) + '"/>';
  }
  if (o.axes) {
    const c = g.P([0, 0]);
    s += '<path class="cg-ax" d="M' + pad + ' ' + c[1] + 'H' + (pad + o.w * u) + 'M' + c[0] + ' ' + (pad + o.h * u) + 'V' + pad + '"/>' +
      '<text class="cg-v" x="' + (pad + o.w * u - 4) + '" y="' + (c[1] - 7) + '" text-anchor="end">x</text><text class="cg-v" x="' + (c[0] + 8) + '" y="' + (pad + 14) + '">y</text>';
  }
  (o.shapes || []).forEach(sh => { s += drawShape(g.P, sh); });
  (o.lines || []).forEach(l => { s += '<polyline class="cg-ln ' + l.cls + '" points="' + l.pts.map(p => { const q = g.P(p); return n1(q[0]) + ',' + n1(q[1]); }).join(' ') + '"/>'; });
  return '<svg class="cg-svg" viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-label="' + (o.say || 'Shapes on a grid') + '">' + s + '</svg>';
}
const gridPic = (o, cap) => '<div class="cg-pic" style="--cg-w:' + (gridGeo(o).W / 15).toFixed(2) + 'rem">' + gridSvg(o) + (cap ? '<p class="cg-cap">' + cap + '</p>' : '') + '</div>';
// A still picture on a card: update(html) swaps it for another.
function makePic(host, html) {
  const holder = h('<div class="cg-hold">' + html + '</div>');
  host.append(holder);
  return { update(html2) { holder.innerHTML = html2; } };
}

/* ---------- makeFit: lay one shape on another (new in this lesson) ---------- */
// Two shapes on a grid. The yellow one moves: four buttons slide it one square, Flip turns it over (left and right
// change places) and Turn gives it a quarter turn clockwise. The purple one stays where it is. Under the grid the
// moves made so far are listed, and a line says so when the yellow shape lies exactly on the purple one.
// o: { w, h: the size of the grid in units, u,
//      base: the corners of the shape, on grid points, with its bottom left-hand corner at (0, 0),
//      start: [x, y] where the yellow shape starts,
//      target: { flip: true if the purple shape is the base turned over, turns: the quarter turns clockwise after
//                that, at: [x, y] its bottom left-hand corner },
//      name: what to call the shapes in the description ('L shape') }
// Returns { fits(): the yellow shape lies exactly on the purple one, sameWay(): it faces the same way as the purple
//           one (a slide would finish the job), mirrored(): it is still the other way over, so no slide or turn can
//           make it fit, count(): the number of moves made, solve(): lays it on the purple shape, lock() }.
function makeFit(host, o, ctx) {
  const cw = pts => norm(pts.map(p => [p[1], -p[0] + 0])), fl = pts => norm(mirror(pts));
  let tn = norm(o.base);
  if (o.target.flip) tn = fl(tn);
  for (let i = 0; i < (o.target.turns || 0); i++) tn = cw(tn);
  const goal = shift(tn, o.target.at[0], o.target.at[1]);
  let cur = norm(o.base), pos = o.start.slice(), over = false, moves = [], locked = false, note = '';
  const wrap = h('<div class="cg-fit"><div class="cg-hold"></div><div class="cg-bar" role="group" aria-label="Move the yellow shape">' +
    [['left', '←', 'Slide left'], ['right', '→', 'Slide right'], ['up', '↑', 'Slide up'], ['down', '↓', 'Slide down']].map(b => '<button type="button" class="cg-b ar" data-k="' + b[0] + '" aria-label="' + b[2] + '">' + b[1] + '</button>').join('') +
    '<button type="button" class="cg-b" data-k="flip">Flip</button><button type="button" class="cg-b" data-k="turn" aria-label="Quarter turn clockwise">Turn ↻</button></div><p class="cg-moves" aria-live="polite"></p></div>');
  const hold = $('.cg-hold', wrap), list = $('.cg-moves', wrap), bar = $('.cg-bar', wrap);
  const here = () => shift(cur, pos[0], pos[1]);
  const fits = () => key(here()) === key(goal), sameWay = () => key(cur) === key(tn), mirrored = () => over !== !!o.target.flip;
  const words = m => m.k === 'flip' ? (m.n > 1 ? m.n + ' flips' : 'flip') : m.k === 'turn' ? (m.n > 1 ? m.n + ' quarter turns' : 'quarter turn') : 'slide ' + m.n + ' ' + m.k;
  function paint() {
    const name = o.name || 'shape';
    hold.innerHTML = '<div class="cg-pic" style="--cg-w:' + (gridGeo(o).W / 15).toFixed(2) + 'rem">' + gridSvg(more(o, { shapes: [{ pts: goal, cls: 'two' }, { pts: here(), cls: 'obj' + (fits() ? ' fit' : '') }],
      say: 'A grid with a yellow ' + name + ' and a purple ' + name + '. ' + (fits() ? 'The yellow one lies exactly on the purple one.' : sameWay() ? 'The yellow one faces the same way as the purple one, in a different place.' : 'The yellow one faces a different way from the purple one.') })) + '</div>';
    list.innerHTML = note || (moves.length ? 'Moves: ' + moves.map(words).join(', ') + '.' + (fits() ? ' <b>An exact fit.</b>' : '') : 'Use the buttons to move the yellow shape.');
  }
  function add(k) { const last = moves[moves.length - 1]; if (last && last.k === k) last.n++; else moves.push({ k, n: 1 }); }
  bar.addEventListener('click', e => {
    const b = e.target.closest('.cg-b');
    if (!b || locked) return;
    const k = b.dataset.k, d = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] }[k];
    note = '';
    if (d) {
      const bx = box(shift(cur, pos[0] + d[0], pos[1] + d[1]));
      if (bx.x0 < 0 || bx.y0 < 0 || bx.x1 > o.w || bx.y1 > o.h) { note = 'The shape cannot leave the grid.'; paint(); return; }
      pos = [pos[0] + d[0], pos[1] + d[1]];
    } else {
      cur = k === 'flip' ? fl(cur) : cw(cur);
      if (k === 'flip') over = !over;
      const bx = box(cur);                                  // a turned shape is kept on the grid
      pos = [Math.min(pos[0], o.w - bx.x1), Math.min(pos[1], o.h - bx.y1)];
    }
    add(k); paint(); ctx.touch(true);
  });
  paint();
  host.append(wrap);
  return {
    fits, sameWay, mirrored, count: () => moves.length,
    solve() {
      cur = norm(o.base); pos = o.start.slice(); over = false; moves = []; note = '';
      if (o.target.flip) { cur = fl(cur); over = true; add('flip'); }
      for (let i = 0; i < (o.target.turns || 0); i++) { cur = cw(cur); add('turn'); }
      const dx = o.target.at[0] - pos[0], dy = o.target.at[1] - pos[1];
      for (let i = 0; i < Math.abs(dx); i++) add(dx > 0 ? 'right' : 'left');
      for (let i = 0; i < Math.abs(dy); i++) add(dy > 0 ? 'up' : 'down');
      pos = o.target.at.slice(); paint();
    },
    lock() { locked = true; bar.querySelectorAll('button').forEach(b => { b.disabled = true; }); bar.hidden = true; }
  };
}

/* ---------- pairPic: shapes side by side (new in this lesson) ---------- */
// Two (or more) shapes drawn side by side to the same scale, with their corners lettered and any sides or angles
// labelled. Each shape is given by its corners in units, wherever it is: the picture sets them out from left to
// right, centred top to bottom.
// o: { shapes: [shape, ...] as for drawShape, u: the most pixels for one unit (default 40; the picture is always
//      made to fit a width of 350), gap: the pixels between shapes (default 40), padX, padY: the margins, for labels,
//      tap: { shape: the number of the shape whose sides can be tapped, names: what to call each of its sides },
//      say: the description }
// pairSvg(o, sel, mark, live) is the picture (sel: the side picked; mark: 'bad' or 'good'; live: the sides are
// buttons) and pairPic(o) a still one as HTML.
// makePair(host, o, ctx) puts it on a card with the sides of o.tap.shape as buttons (32 px wide on a phone; Tab
// reaches each side and Enter or Space picks it). Returns { sel(), setSel(i), mark(c), lock(), update(o) }.
function pairGeo(o) {
  const padX = o.padX == null ? 30 : o.padX, padY = o.padY == null ? 26 : o.padY, gap = o.gap == null ? 40 : o.gap, W = 350;
  const bs = o.shapes.map(s => box(s.pts)), sumW = bs.reduce((t, b) => t + b.x1 - b.x0, 0), maxH = Math.max(...bs.map(b => b.y1 - b.y0));
  const u = Math.min(o.u || 40, (W - 2 * padX - gap * (bs.length - 1)) / sumW);
  let x = (W - sumW * u - gap * (bs.length - 1)) / 2;
  const Ps = bs.map(b => { const x0 = x, top = padY + (maxH - (b.y1 - b.y0)) / 2 * u; x += (b.x1 - b.x0) * u + gap; return p => [x0 + (p[0] - b.x0) * u, top + (b.y1 - p[1]) * u]; });
  return { W, H: 2 * padY + maxH * u, Ps, u };
}
function pairSvg(o, sel, mark, live) {
  const g = pairGeo(o);
  let s = o.shapes.map((sh, k) => drawShape(g.Ps[k], sh)).join('');
  if (o.tap) {
    const px = o.shapes[o.tap.shape].pts.map(g.Ps[o.tap.shape]), n = px.length;
    const ln = (cls, i, extra) => '<line class="' + cls + '" x1="' + n1(px[i][0]) + '" y1="' + n1(px[i][1]) + '" x2="' + n1(px[(i + 1) % n][0]) + '" y2="' + n1(px[(i + 1) % n][1]) + '"' + (extra || '') + '/>';
    if (sel != null) s += ln('cg-sel' + (mark ? ' ' + mark : ''), sel);
    if (live) for (let i = 0; i < n; i++) s += ln('cg-hit', i, ' data-i="' + i + '" tabindex="0" role="button" aria-pressed="' + (sel === i) + '" aria-label="' + (o.tap.names ? o.tap.names[i] : 'Side ' + (i + 1) + ' of ' + n) + '"');
  }
  return '<svg class="cg-svg" viewBox="0 0 ' + g.W + ' ' + n1(g.H) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' + (o.say || 'Two shapes side by side') + '">' + s + '</svg>';
}
const pairPic = (o, cap) => '<div class="cg-pic" style="--cg-w:' + (350 / 15).toFixed(2) + 'rem">' + pairSvg(o) + (cap ? '<p class="cg-cap">' + cap + '</p>' : '') + '</div>';
function makePair(host, o, ctx) {
  const wrap = h('<div class="cg-pic cg-tap" style="--cg-w:' + (350 / 15).toFixed(2) + 'rem"></div>');
  let sel = null, mark = '', locked = false;
  const paint = () => { wrap.innerHTML = pairSvg(o, sel, mark, !locked); };
  const choose = t => {
    const c = t.closest && t.closest('.cg-hit');
    if (!c || locked) return false;
    sel = +c.dataset.i; mark = ''; paint();
    const again = wrap.querySelector('.cg-hit[data-i="' + sel + '"]'); if (again) again.focus({ preventScroll: true });
    ctx.touch(true); return true;
  };
  wrap.addEventListener('click', e => { choose(e.target); });
  wrap.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && choose(e.target)) { e.preventDefault(); e.stopPropagation(); } });
  paint();
  host.append(wrap);
  return {
    sel: () => sel,
    setSel(i) { sel = i; mark = ''; paint(); },
    mark(c) { mark = c || ''; paint(); },
    lock() { locked = true; paint(); },
    update(o2) { o = o2; paint(); }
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
// A card with one typed number under the picture. q: { draw(stage), label, post, ans, fb(v), hint, win, done(pic) }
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
// One choice per row, or one part of a two-part card. q: { draw(stage, p1), rows, opts, win, done(pic, p1), recap }
const picked = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const pk = makePick(ctl, q.rows, q.opts, ctx);
  return Object.assign({ pic, check: () => pk.judge(), win: () => q.win, won() { pk.won(); if (q.done) q.done(pic, p1); }, solve() { pk.solve(); } }, q.recap ? { recap: () => q.recap } : {});
};

// the shapes: apart from triangle F on card 3 and the rectangles, none has a line of symmetry, so a flipped copy never
// looks the same as a turned one
const cm = v => v + ' cm';
// 1, 8 and 15: an L shape, 2 units along the bottom and 3 units up the side
const L = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 3], [0, 3]];
const FIT = { w: 10, h: 6, base: L, start: [1, 1], target: { flip: true, turns: 1, at: [6, 3] }, name: 'L shape' };
const FIT_GOAL = norm(mirror(L)).map(p => [p[1], -p[0] + 0]);                     // the purple L: turned over, then a quarter turn clockwise
const FIT_PIC = { w: 10, h: 6, shapes: [{ pts: shift(norm(FIT_GOAL), 6, 3), cls: 'two' }, { pts: shift(L, 1, 1) }],
  say: 'A grid with a yellow L shape standing upright on the left and a purple L shape on the right, turned over and lying on its side. Both are 4 squares in area' };
// 2: a trapezium and a copy twice as long and twice as high
const TRAP = [[0, 0], [3, 0], [2, 2], [0, 2]];
const BIG = { w: 12, h: 6, u: 22, shapes: [{ pts: shift(TRAP, 1, 1), name: 'A' }, { pts: shift(grow(TRAP, 2), 5, 1), cls: 'two', name: 'B' }],
  say: 'A grid with two shapes with four sides. Shape A is 3 squares along the bottom, 2 along the top and 2 squares high. Shape B is the same shape, 6 squares along the bottom, 4 along the top and 4 squares high' };
// 3 and the first bridge: a right-angled triangle, 2 units along the bottom and 3 units high, and five others
const T3 = [[0, 0], [2, 0], [0, 3]];
const T3B = norm(T3.map(p => [p[1], -p[0] + 0]));                               // a quarter turn clockwise
const T3C = norm(mirror(T3));                                                   // turned over
const T3D = norm(T3C.map(p => [-p[1] + 0, p[0]]));                              // turned over, then a quarter turn anticlockwise
const T3E = grow(T3, 1.5), T3F = [[0, 0], [3, 0], [0, 3]];
const under = (pts, x, y) => { const b = box(pts); return { pts: shift(pts, x, y), at: [x + (b.x1 - b.x0) / 2, y - 0.55], sq: [pts.findIndex((p, i) => { const a = pts[(i + 2) % 3], c = pts[(i + 1) % 3]; return (a[0] - p[0]) * (c[0] - p[0]) + (a[1] - p[1]) * (c[1] - p[1]) === 0; })] }; };
const SIX = () => ({ w: 15, h: 10, u: 22, grid: false, shapes: [
  more(under(T3, 0.6, 6.6), { name: 'A' }), more(under(T3B, 3.9, 7.1), { name: 'B', cls: 'two' }), more(under(T3C, 8.2, 6.6), { name: 'C', cls: 'two' }), more(under(T3D, 11.5, 7.1), { name: 'D', cls: 'two' }),
  more(under(T3E, 3.4, 1), { name: 'E', cls: 'two' }), more(under(T3F, 9, 1), { name: 'F', cls: 'two' })],
  say: 'Six right-angled triangles. A stands upright with its right angle at the bottom left. B is A turned to lie on its side. C is A turned over, with its right angle at the bottom right. D is A turned over and lying on its side. E is the same shape as A with every side one and a half times as long. F is as high as A and wider' });
const AD = { w: 11.7, h: 4.4, u: 22, grid: false, shapes: [more(under(T3, 0.6, 1), { name: 'A' }), more(under(T3B, 3.9, 1.5), { name: 'B', cls: 'ghost' }), more(under(T3D, 8.2, 1.5), { name: 'D', cls: 'two' })],
  say: 'Three right-angled triangles of the same size. A stands upright with its right angle at the bottom left. B, drawn as an outline, is A turned on its side, with its right angle at the top left. D lies on its side with its right angle at the top right' };
const FOUR = { w: 15, h: 4.4, u: 22, grid: false, shapes: [more(under(T3, 0.6, 1), { name: 'A' }), more(under(T3B, 3.9, 1.5), { name: 'B', cls: 'two' }), more(under(T3C, 8.2, 1), { name: 'C', cls: 'two' }), more(under(T3D, 11.5, 1.5), { name: 'D', cls: 'two' })],
  say: 'Four right-angled triangles of the same shape and size: A upright, B turned on its side, C turned over and D turned over and on its side' };
// 5: a triangle with sides 7 cm, 6 cm and 4 cm, and a copy turned so that its shortest side is at the bottom
const TRI = [[0, 0], [7, 0], [29 / 14, Math.sqrt(16 - 29 * 29 / 196)]];
const TRI2 = turn(TRI, 180 - Math.atan2(TRI[2][1], TRI[2][0]) * 180 / Math.PI);
const P5 = { shapes: [{ pts: TRI, labs: ['A', 'B', 'C'], sides: { 0: cm(7), 1: cm(6), 2: cm(4) } }, { pts: TRI2, cls: 'two' }], tap: { shape: 1, names: ['The sloping side on the right', 'The side on the left', 'The side along the bottom'] },
  say: 'Two triangles of the same shape and size. Triangle A B C has A B, 7 centimetres, along the bottom, B C, 6 centimetres, on the right and A C, 4 centimetres, on the left. The purple triangle is turned: its shortest side is along the bottom, its middle side is upright on the left and its longest side slopes on the right' };
// 6: a triangle with angles of 40°, 60° and 80°, and the same triangle turned over
const A6 = 6 * Math.sin(Math.PI / 3) / Math.sin(Math.PI * 4 / 9);
const ANG = [[0, 0], [6, 0], [A6 * Math.cos(Math.PI * 2 / 9), A6 * Math.sin(Math.PI * 2 / 9)]];
const P6 = v => ({ shapes: [{ pts: ANG, labs: ['A', 'B', 'C'], angles: { 0: '40°', 1: '60°', 2: '80°' } }, { pts: mirror(ANG), cls: 'two', angles: { 1: v } }],
  say: 'Two triangles of the same shape and size. In triangle A B C the angle at A, bottom left, is 40 degrees, the angle at B, bottom right, is 60 degrees and the angle at C, at the top, is 80 degrees. The purple triangle is A B C turned over, so its wider bottom angle is on the left. That angle is ' + (v === '?' ? 'marked with a question mark' : '60 degrees') });
// 7: a quadrilateral with sides 6 cm, 4 cm, 5 cm and 3 cm and a right angle at A, and a copy turned clockwise
const QX = (36 + Math.sqrt(36 * 36 - 4 * 5 * 56)) / 10;
const QUAD = [[0, 0], [6, 0], [QX, 2 * QX - 6], [0, 3]];
const QUAD2 = turn(QUAD, -Math.atan2(QUAD[2][1] - QUAD[1][1], QUAD[2][0] - QUAD[1][0]) * 180 / Math.PI);
const P7 = v => ({ u: 26, shapes: [{ pts: QUAD, labs: ['A', 'B', 'C', 'D'], sides: { 0: cm(6), 1: cm(4), 2: cm(5), 3: cm(3) }, sq: [0] }, { pts: QUAD2, cls: 'two', sides: { 1: v }, sq: [0] }],
  say: 'Two shapes with four sides, of the same shape and size. In A B C D, A B along the bottom is 6 centimetres, B C on the right is 4 centimetres, C D along the top is 5 centimetres and D A on the left is 3 centimetres, with a right angle at A. The purple shape is A B C D turned clockwise, so that its right angle is at the top left and its longest side is on the left. Its bottom side is ' + (v === '?' ? 'marked with a question mark' : '4 centimetres') });
// 8: a reflection and an enlargement of the L
const REFL = { w: 10, h: 5, u: 20, shapes: [{ pts: shift(L, 1, 1) }, { pts: shift(norm(mirror(L)), 7, 1), cls: 'two' }], lines: [{ pts: [[5, 0], [5, 5]], cls: 'mir' }],
  say: 'A grid with a dashed mirror line down the middle. On the left is a yellow L shape, 3 squares high, with its foot pointing right. On the right is its purple mirror image, the same size, with its foot pointing left' };
const ENL = { w: 10, h: 8, u: 19, shapes: [{ pts: shift(L, 1, 1) }, { pts: shift(grow(L, 2), 5, 1), cls: 'two' }],
  say: 'A grid with a yellow L shape, 2 squares along the bottom and 3 squares high, and a purple L shape facing the same way, 4 squares along the bottom and 6 squares high' };
const P5W = { gap: 64, shapes: [{ pts: TRI, labs: ['A', 'B', 'C'], sides: { 0: cm(7), 1: cm(6), 2: cm(4) } }, { pts: TRI2, cls: 'two', sides: { 0: cm(7), 1: cm(6), 2: cm(4) } }],
  say: 'Triangle A B C and the purple triangle, with the sides of both labelled. In the purple triangle the 4 centimetre side is along the bottom, the 6 centimetre side is on the left and the 7 centimetre side slopes on the right' };
// the second bridge: triangle ABC and triangle PQR. 10: the same pair named DEF and XYZ
const P9 = { gap: 64, shapes: [{ pts: TRI, labs: ['A', 'B', 'C'], sides: { 0: cm(7), 1: cm(6), 2: cm(4) } }, { pts: TRI2, cls: 'two', labs: ['P', 'Q', 'R'], sides: { 0: cm(7), 1: cm(6), 2: cm(4) } }],
  say: 'Triangle A B C and triangle P Q R, which is A B C turned. A B and P Q are 7 centimetres, B C and Q R are 6 centimetres, and A C and P R are 4 centimetres' };
const P10 = { gap: 64, shapes: [{ pts: TRI, labs: ['D', 'E', 'F'], sides: { 2: cm(4) } }, { pts: TRI2, cls: 'two', labs: ['X', 'Y', 'Z'], sides: { 2: cm(4) } }],
  say: 'Triangle D E F and triangle X Y Z, which is D E F turned. D F and X Z are both 4 centimetres' };
// 11 and 12: rectangles
const rect = (w, ht) => [[0, 0], [w, 0], [w, ht], [0, ht]];
const P11 = { u: 18, gap: 76, shapes: [{ pts: rect(3, 8), sides: { 0: cm(3), 1: cm(8) } }, { pts: rect(8, 3), cls: 'two', sides: { 0: cm(8), 1: cm(3) } }],
  say: 'A rectangle 3 centimetres wide and 8 centimetres high, and a rectangle 8 centimetres wide and 3 centimetres high' };
const P12 = { u: 22, gap: 76, shapes: [{ pts: rect(6, 2), sides: { 0: cm(6), 1: cm(2) } }, { pts: rect(4, 4), cls: 'two', sides: { 0: cm(4), 1: cm(4) } }],
  say: 'A rectangle 6 centimetres by 2 centimetres and a square with sides of 4 centimetres' };
// 13: three ways to cut a rectangle 6 units by 4 units
const CUTS = [
  { a: [[0, 0], [6, 0], [6, 1], [2, 1], [2, 4], [0, 4]], b: [[2, 1], [6, 1], [6, 4], [2, 4]], cut: [[2, 4], [2, 1], [6, 1]], say: 'Cut 1 goes down from the top edge, 2 squares from the left, to 1 square above the bottom, then across to the right edge. It makes an L shape and a rectangle' },
  { a: [[0, 0], [4, 0], [4, 2], [2, 2], [2, 4], [0, 4]], b: [[4, 0], [6, 0], [6, 4], [2, 4], [2, 2], [4, 2]], cut: [[2, 4], [2, 2], [4, 2], [4, 0]], say: 'Cut 2 goes down from the top edge, 2 squares from the left, to the middle, across 2 squares, then down to the bottom edge. It makes two L shapes' },
  { a: [[0, 0], [2, 0], [2, 4], [0, 4]], b: [[2, 0], [6, 0], [6, 4], [2, 4]], cut: [[2, 4], [2, 0]], say: 'Cut 3 goes straight down, 2 squares from the left. It makes a rectangle 2 squares wide and a square 4 squares wide' }];
const cutPic = (k, split) => gridSvg({ w: 6, h: 4, u: 30, shapes: split ? [{ pts: CUTS[k].a }, { pts: CUTS[k].b, cls: 'two' }] : [{ pts: rect(6, 4) }], lines: [{ pts: CUTS[k].cut, cls: 'cut' }], say: 'A rectangle 6 squares by 4 squares. ' + CUTS[k].say });
// 14: a right-angled triangle on a Cartesian plane, and its image
const T14 = [[1, 2], [5, 2], [5, 5]], T14I = shift(mirror(T14), 0, -6);
const P14 = v => ({ w: 12, h: 11, u: 21, org: [6, 5], axes: true, shapes: [{ pts: T14, labs: ['A', 'B', 'C'], sides: { 0: '4', 1: '3', 2: '5' }, sq: [1] }, { pts: T14I, cls: 'two', sides: { 2: v }, sq: [1] }],
  say: 'A Cartesian plane. Triangle A B C is at the top right: A B along the bottom is 4 units, B C up the right-hand side is 3 units and the sloping side A C is 5 units. Its purple image is at the bottom left, turned over so that its upright side is on the left. Its sloping side is ' + (v === '?' ? 'marked with a question mark' : '5 units') });

const cards = [

/* 1 */ {
  prompt: 'Can the yellow L be laid exactly on the purple L? Slide it, flip it and turn it until it fits.',
  sub: 'Tiles, jigsaw pieces and spare parts all have to match exactly.',
  why: () => whyBox(gridPic(FIT_PIC), 19, [
    'A slide, a flip and a turn each move the whole L. None of them stretches it, so its six sides keep their lengths and its corners stay square.',
    'The purple L is the yellow L turned over and turned round. Shapes that fit exactly like this are called <b>congruent</b>.'
  ]),
  build(stage, ctl, ctx) {
    const fit = makeFit(stage, FIT, ctx);
    return {
      check() {
        if (fit.fits()) return true;
        return fit.mirrored() ? 'Slides and turns will never make this fit: the purple L is the other way over. Which button turns a shape over?'
          : !fit.sameWay() ? 'The yellow L is now the same way over as the purple one, but it points a different way. Turn it until the two face the same way.'
          : 'The two shapes face the same way now. Slide the yellow one until every corner sits on a corner of the purple one.';
      },
      win: () => 'The yellow L lies exactly on the purple L. Flipping, turning and sliding it did not change its size or its shape.',
      won() { fit.lock(); },
      solve() { fit.solve(); }
    };
  }
},

/* 2 */ {
  prompt: 'Two shapes are congruent if one can be laid exactly on the other. Shape B is a larger copy of shape A. Are A and B congruent?',
  why: () => whyBox(gridPic(BIG), 19, [
    'A and B have the same angles and every side of B is twice as long, so they are the same shape. But the bottom of A is 3 squares and the bottom of B is 6.',
    'Laid on B, shape A covers only part of it. Congruent shapes need the same shape and the same size.'
  ]),
  build: choice({
    draw: stage => makePic(stage, gridPic(BIG)),
    items: ['No, they are the same shape but a different size', 'Yes, they are the same shape', 'Yes, the angles match'], ans: 0, cls: 'cg-one',
    fb: ['', 'They are the same shape. Now picture sliding A on top of B. Does A cover B exactly?',
      'The angles do match. Now count the squares along the bottom of each shape. Would A cover B exactly?'],
    win: 'A and B are the same shape, but B is bigger, so A cannot be laid exactly on it. They are not congruent.'
  })
},

/* 3 */ {
  prompt: 'Which of these triangles are congruent to triangle A? Choose all of them.',
  why: () => whyBox(gridPic(SIX()), 21, [
    'Cut A out of paper. Turn it and it lies on B. Turn it over and it lies on C. Turn it over and turn it, and it lies on D.',
    'E is the same shape but larger, and F is wider with the same height, so A cannot be laid exactly on either of them.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makePic(stage, gridPic(SIX()));
    const ch = makeChoices(ctl, ['B', 'C', 'D', 'E', 'F'], ctx, true);
    ch.wrap.classList.add('cg-five');
    const want = [0, 1, 2];
    return {
      pic,
      check() {
        const s = ch.sel();
        if (s.length === 3 && want.every(i => s.includes(i))) return true;
        s.filter(i => i > 2).forEach(i => ch.mark(i, 'bad'));
        return s.includes(3) ? 'E is the same shape as A, but every one of its sides is longer. Could A cover E exactly?'
          : s.includes(4) ? 'F has a right angle, like A, but it has been stretched: it is wider than A and no higher. Could A cover F exactly?'
          : 'You have left out at least one triangle that A can be laid on exactly. A shape cut out of paper can be turned round, and it can be turned over.';
      },
      win: () => 'B is A turned, C is A flipped, and D is A flipped and turned. E is larger than A, and F is a different shape.',
      won() { want.forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set(want); },
      recap: () => 'Triangles B, C and D are congruent to triangle A.'
    };
  },
  then: {
    prompt: 'Triangle D is congruent to triangle A. Which transformations lay A exactly on D?',
    why: () => whyBox(gridPic(AD), 21, [
      'Turn A to lie on its side and you get B, with its right angle at the top left. D’s right angle is at the top right: D is the mirror image of B, so a reflection is needed.',
      'One way to do it: reflect A, rotate it to lie on its side, then translate it across. No turn of A without a reflection gives D.'
    ]),
    build: choice({
      draw: (stage, p1) => { p1.pic.update(gridPic(AD)); return p1.pic; },
      items: ['A translation only', 'A rotation and a translation', 'A reflection, a rotation and a translation'], ans: 2, cls: 'cg-one',
      fb: ['A translation slides a shape without turning it. A stands upright and D lies on its side.',
        'Turning A to lie on its side gives triangle B. Compare B with D: where is the right angle in each? Could any turn of B give D?', ''],
      win: 'D is the other way over from A, so a reflection is needed. One way: reflect A, rotate it to lie on its side, then translate it across.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Congruent</b> shapes have the <b>same shape</b> and the <b>same size</b>.',
  sub: 'One fits exactly on the other after <b>translations</b> (slides), <b>reflections</b> (flips) and <b>rotations</b> (turns). These four triangles are all congruent.',
  show(stage) { stage.append(h(gridPic(FOUR))); }
},

/* 5 */ {
  prompt: 'These two triangles are congruent: the purple one is triangle ABC turned. Tap the side of the purple triangle that matches side AC.',
  sub: 'Sides that match like this are called corresponding sides.',
  why: () => whyBox(pairPic(P5W), 21, [
    'AC is the shortest side of triangle ABC, 4 cm. In the purple triangle the shortest side is the one along the bottom.',
    'The turn moved every side to a new place on the page. Matching sides are found by their place in the shape, not their place on the page.'
  ]),
  build(stage, ctl, ctx) {
    const pr = makePair(stage, P5, ctx);
    return {
      check() {
        const s = pr.sel();
        if (s === 2) return true;
        pr.mark('bad');
        return s === 1 ? 'That side is on the left, where AC is in triangle ABC. But the purple triangle has been turned, so its sides have moved round. How long is AC compared with the other two sides?'
          : 'That is the longest side of the purple triangle, so it matches the longest side of triangle ABC. How long is AC compared with the other two sides?';
      },
      win: () => 'AC is the shortest side of triangle ABC, and the side along the bottom is the shortest side of the purple triangle. Both are 4 cm.',
      won() { pr.mark('good'); pr.lock(); },
      solve() { pr.setSel(2); }
    };
  }
},

/* 6 */ {
  prompt: 'These two triangles are congruent: the purple one is triangle ABC flipped over. What is the size of the angle marked ?',
  why: () => whyBox(pairPic(P6('60°')), 21, [
    'A flip swaps left and right. The angle at B, on the right of triangle ABC, matches the angle on the left of the purple triangle.',
    'Matching angles of congruent shapes are equal, so the angle marked ? is 60°.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pairPic(P6('?'))),
    label: 'Angle =', post: '°', ans: 60,
    fb: v => v === 40 ? '40° is the angle in the same place on the page, at the bottom left of triangle ABC. But the purple triangle has been flipped over. Which corner of ABC lands on the corner marked ?'
      : v === 80 ? '80° is the angle at the top of triangle ABC, and the top corner stays at the top in a flip like this one. The angle marked ? is at the bottom.'
      : v === 180 ? '180° is the sum of all three angles of a triangle. The angle marked ? is equal to the one angle of triangle ABC that matches it.'
      : v === 120 || v === 100 || v === 140 ? 'Nothing needs adding or taking away. The angle marked ? is equal to the angle of triangle ABC that matches it.' : '',
    hint: 'Picture turning triangle ABC over, like a page of a book. Which corner of ABC lands on the corner marked ?',
    win: 'The flip takes the angle at B to the bottom left of the purple triangle, so the angle marked ? is 60°.',
    done: pic => pic.update(pairPic(P6('60°')))
  })
},

/* 7 */ {
  prompt: 'These two shapes are congruent: the purple one is ABCD turned. How long is the side marked ?',
  why: () => whyBox(pairPic(P7('4 cm')), 21, [
    'Start from the right angle. In ABCD it sits between the 6 cm side and the 3 cm side. In the purple shape the right angle is at the top left, so the long side on the left is the 6 cm side.',
    'Going round from there, the side along the bottom is the one that follows the 6 cm side, as BC follows AB. So it matches BC, which is 4 cm, not the bottom side of ABCD.'
  ]),
  build: typed({
    draw: stage => makePic(stage, pairPic(P7('?'))),
    label: 'Side marked ? =', post: 'cm', ans: 4,
    fb: v => v === 6 ? '6 cm is the bottom side of ABCD, and the side marked ? is at the bottom of the purple shape. But the purple shape has been turned, so its sides are in new places. Where has the right angle gone?'
      : v === 3 ? '3 cm is the side DA, which touches the right angle. Find the right angle in the purple shape. Does the side marked ? touch it?'
      : v === 5 ? '5 cm is the side CD. Find the right angle in the purple shape and the long side beside it, then work round to the side marked ?'
      : v === 18 ? '18 cm is the distance all the way round ABCD. The question asks for one side.' : '',
    hint: 'Find the right angle in each shape and the longest side beside it. Then go round both shapes the same way until you reach the side marked ?',
    win: 'The side marked ? comes straight after the 6 cm side, going round from the right angle, so it matches BC and is 4 cm.',
    done: pic => pic.update(pairPic(P7('4 cm')))
  })
},

/* 8 */ {
  prompt: 'The yellow shape is reflected in the dashed line to make the purple shape. What changes, and what stays the same?',
  why: () => whyBox(gridPic(REFL), 17, [
    'Count the squares: each L is 2 along the bottom and 3 high, with an area of 4 squares, and every corner is still a square corner.',
    'Only the way it faces has changed: the foot of the yellow L points right and the foot of the purple L points left. A reflection gives a congruent shape.'
  ]),
  build: picked({
    draw: stage => makePic(stage, gridPic(REFL)),
    opts: ['Changes', 'Stays the same'],
    rows: [
      { lab: 'The side lengths', ans: 1, why: ['Count the squares along one side of the yellow shape. Then count along the matching side of the purple shape.', ''] },
      { lab: 'The angles', ans: 1, why: ['Look at the corners of both shapes. Has the reflection opened or closed any of them?', ''] },
      { lab: 'The area', ans: 1, why: ['Count the squares inside the yellow shape, then inside the purple shape.', ''] },
      { lab: 'Which way it faces', ans: 0, why: ['', 'Look at the foot of the yellow L, then the foot of the purple L. Do they point the same way?'] }],
    win: 'A reflection keeps every side length, every angle and the area. Only the way the shape faces changes.',
    recap: 'A reflection changes only which way the shape faces.'
  }),
  then: {
    prompt: 'Now the yellow shape is enlarged instead, to make the purple shape. What changes, and what stays the same?',
    why: () => whyBox(gridPic(ENL), 17, [
      'The bottom of the yellow L is 2 squares and the bottom of the purple L is 4 squares: every side has doubled. Every corner is still a square corner.',
      'The side lengths have changed, so the yellow L cannot be laid exactly on the purple one. An enlargement does not give a congruent shape.'
    ]),
    build: picked({
      draw: (stage, p1) => { p1.pic.update(gridPic(ENL)); return p1.pic; },
      opts: ['Changes', 'Stays the same'],
      rows: [
        { lab: 'The side lengths', ans: 0, why: ['', 'Count the squares along the bottom of the yellow shape, then along the bottom of the purple shape.'] },
        { lab: 'The angles', ans: 1, why: ['Look at the corners of both shapes. Is any corner of the purple shape wider or narrower than a square corner?', ''] }],
      win: 'An enlargement keeps the angles and changes the side lengths, so the two shapes are not congruent.'
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'In congruent shapes, <b>matching sides are equal</b> and <b>matching angles are equal</b>.',
  sub: 'Name the corners in matching order: “triangle ABC is congruent to triangle PQR” means A matches P, B matches Q and C matches R. So <span class="cg-nw">AB = PQ,</span> <span class="cg-nw">BC = QR</span> and <span class="cg-nw">AC = PR.</span>',
  show(stage) { stage.append(h(pairPic(P9))); }
},

/* 10 */ {
  prompt: 'Triangle DEF is congruent to triangle XYZ. Which side of triangle XYZ is equal to DF?',
  why: () => whyBox(pairPic(P10), 21, [
    'The letters are in matching order: D matches X, E matches Y and F matches Z.',
    'DF joins the first and third letters of DEF, so it matches the side that joins the first and third letters of XYZ, which is XZ. No picture is needed.'
  ]),
  build: choice({
    draw: stage => { stage.hidden = true; return null; },
    items: ['XY', 'YZ', 'XZ'], ans: 2, cls: 'cg-three',
    fb: ['XY joins the first and second letters of XYZ, so it matches the side that joins the first and second letters of DEF. Where do D and F come in the name DEF?',
      'YZ joins the second and third letters of XYZ, so it matches the side that joins the second and third letters of DEF. Where do D and F come in the name DEF?', ''],
    win: 'D and F are the first and third letters of DEF, and X and Z are the first and third letters of XYZ, so DF = XZ.'
  })
},

/* 11 */ {
  prompt: 'Each row gives the side lengths of two rectangles. Is each pair congruent or not?',
  why: () => whyBox(pairPic(P11), 19, [
    'Give the 8 cm by 3 cm rectangle a quarter turn and it is 3 cm by 8 cm: the first pair is congruent.',
    '4 cm by 6 cm and 3 cm by 8 cm both have an area of 24 cm², but their sides differ. 3 cm by 5 cm is the same shape as 6 cm by 10 cm at half the size. Neither pair is congruent.'
  ]),
  build: picked({
    draw: stage => { stage.hidden = true; return null; },
    opts: ['Congruent', 'Not congruent'],
    rows: [
      { lab: '3 cm by 8 cm, and 8 cm by 3 cm', ans: 0, why: ['', 'Picture giving the second rectangle a quarter turn. How wide and how high is it then?'] },
      { lab: '4 cm by 6 cm, and 3 cm by 8 cm', ans: 1, why: ['The two areas are equal. But does the first rectangle have a side of 3 cm or a side of 8 cm?', ''] },
      { lab: '6 cm by 10 cm, and 3 cm by 5 cm', ans: 1, why: ['These are the same shape: each side of the second is half as long. Is that the same size?', ''] }],
    win: 'Only the first pair is congruent: it is the same rectangle turned. The second pair has equal areas and different sides, and the third pair is the same shape in two sizes.'
  })
},

/* 12 */ {
  prompt: 'Two shapes have the same perimeter. What can you say about them?',
  why: () => whyBox(pairPic(P12), 19, [
    'A 6 cm by 2 cm rectangle and a square with sides of 4 cm both have a perimeter of 16 cm, and they are not congruent.',
    'Two copies of the same rectangle also have equal perimeters, and they are congruent. So the perimeter alone cannot decide it.'
  ]),
  build: choice({
    draw: stage => { stage.hidden = true; return null; },
    items: ['They must be congruent', 'They might or might not be congruent', 'They cannot be congruent'], ans: 1, cls: 'cg-one',
    fb: ['Try a 6 cm by 2 cm rectangle and a square with sides of 4 cm. Find the perimeter of each. Could one be laid exactly on the other?', '',
      'Think of two copies of the same shape. What can you say about their perimeters? Are they congruent?'],
    win: 'Equal perimeters are not enough. A 6 cm by 2 cm rectangle and a 4 cm square both have a perimeter of 16 cm and are not congruent, but two copies of one shape also have equal perimeters.'
  })
},

/* 13 */ {
  prompt: 'A rectangle is to be cut into two pieces along the dashed line. Which cut makes two congruent pieces?',
  why: () => whyBox('<div class="cg-trio">' + [0, 1, 2].map(k => '<div class="cg-fig">' + cutPic(k, true) + '<p class="cg-cap">Cut ' + (k + 1) + '</p></div>').join('') + '</div>', 23, [
    'Cut 2 makes two L shapes of 12 squares each. Give one a half turn and it lies exactly on the other.',
    'Cut 1 also makes two pieces of 12 squares, but one is an L shape and the other a rectangle. Cut 3 makes pieces of 8 squares and 16 squares.'
  ]),
  build: choice({
    draw: stage => { stage.hidden = true; return null; },
    items: [0, 1, 2].map(k => cutPic(k, false) + '<span class="cg-cap">Cut ' + (k + 1) + '</span>'), ans: 1, cls: 'cg-pics',
    fb: ['Count the squares: both pieces have 12. But one piece is an L shape and the other is a rectangle. Is the same area enough to make them congruent?', '',
      'One piece is 2 squares wide and the other is 4 squares wide. Could one be laid exactly on the other?'],
    win: 'Cut 2 makes two L shapes of the same size. One is the other after a half turn.'
  })
},

/* 14 */ {
  prompt: 'Triangle ABC is reflected in the y-axis and then translated 6 units down. How long is the side of its image marked ?',
  sub: 'The side lengths are in grid units.',
  why: () => whyBox(gridPic(P14('5')), 17, [
    'A reflection and a translation do not change any length, so the image is congruent to triangle ABC.',
    'The side marked ? is the image of the sloping side AC, so it is 5 units long. There is no need to measure it.'
  ]),
  build: typed({
    draw: stage => makePic(stage, gridPic(P14('?'))),
    label: 'Side marked ? =', post: 'units', ans: 5,
    fb: v => v === 4 ? '4 units is the length of AB, the side that runs across. The side marked ? slopes. Which side of triangle ABC does it match?'
      : v === 3 ? '3 units is the length of BC, the upright side. The side marked ? slopes. Which side of triangle ABC does it match?'
      : v === 7 ? '7 is ' + mx('4 + 3') + ', the distance along and then up. The sloping side is a short cut. Which side of triangle ABC does it match?'
      : v === 6 ? '6 units is how far the triangle was moved down. Moving a shape does not change the lengths of its sides.'
      : v === 12 ? '12 units is the distance all the way round the triangle. The question asks for one side.' : '',
    hint: 'A reflection and a translation keep every length. Find the side of triangle ABC that matches the side marked ?',
    win: 'The image is congruent to triangle ABC, and the side marked ? matches AC, so it is 5 units long.',
    done: pic => pic.update(gridPic(P14('5')))
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(gridPic(REFL), 17, [
    'The yellow L and its mirror image have the same side lengths, angles and area. Turn one over and it lies exactly on the other, so they are congruent.',
    'Equal areas are not enough: a 4 cm by 6 cm rectangle and a 3 cm by 8 cm rectangle both have an area of 24 cm², and neither can be laid exactly on the other.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Mia', 'Leo', 'Zoe'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“A shape and its mirror image are not congruent, because one is back to front.”', agree: false,
        hint: 'Picture cutting the shape out of paper and turning it over. Would it lie exactly on its mirror image?', why: 'A reflection keeps every side length and every angle. Turned over, the shape lies exactly on its mirror image.' },
      { who: who[1], say: '“Congruent shapes have equal matching sides and equal matching angles.”', agree: true,
        hint: 'If one shape lies exactly on the other, what is true of the sides and angles that lie on each other?', why: 'One shape lies exactly on the other, so each side and each angle lies on one that is equal to it.' },
      { who: who[2], say: '“Two shapes with the same area are congruent.”', agree: false,
        hint: 'Think of a 4 cm by 6 cm rectangle and a 3 cm by 8 cm rectangle. What is the area of each?', why: 'A 4 cm by 6 cm rectangle and a 3 cm by 8 cm rectangle both have an area of 24 cm², but their sides are different.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Leo is right. A mirror image is congruent to its shape, and an equal area is not enough to make two shapes congruent.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'An exact fit'], [4, 'Matching parts'], [9, 'Congruent or not?']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Congruent shapes fit exactly on each other.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap cg-recap">' +
    '<li><span>Congruent means the same shape and the same size.</span></li>' +
    '<li><span>Slides, flips and turns do not change the size or the shape.</span></li>' +
    '<li><span>Matching sides are equal, and matching angles are equal.</span></li>' +
    '<li><span>The order of the letters tells you which parts match.</span></li></ul>'));
}
