/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "x^2 + 5x + 6 = (x + 2)(x + 3)" -> maths markup. Every lower-case letter becomes a variable, so pass maths only, never words.
// ^2 becomes a raised 2.
function mx(s) {
  return '<span class="m">' + String(s).replace(/[a-z]/g, t => '<i class="v">' + t + '</i>').replace(/\^(\d)/g, '<sup>$1</sup>') + '</span>';
}
// A long equation in two pieces, so it can wrap at the equals sign on a phone.
const eq = (l, r) => mx(l) + ' ' + mx('= ' + r);
// Signed numbers with a proper minus sign.
const fmt = n => n < 0 ? '−' + (-n) : String(n);

/* ---------- drag engine (pointer events: mouse, touch, pen) ---------- */
function dropAt(x, y, accept) {
  for (const n of document.elementsFromPoint(x, y)) {
    const t = n.closest ? n.closest('[data-drop]') : null;
    if (t && accept.includes(t.getAttribute('data-drop'))) return t;
  }
  return null;
}
function draggable(node, opt) {
  node.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (node.disabled) return;
    const sx = e.clientX, sy = e.clientY;
    let g = null, hot = null;
    const move = ev => {
      if (!g) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return;
        g = h('<div>' + opt.ghost() + '</div>');
        g.classList.add('drag-ghost');
        document.body.append(g);
        node.classList.add('dragging');
      }
      g.style.left = ev.clientX + 'px';
      g.style.top = ev.clientY + 'px';
      const t = dropAt(ev.clientX, ev.clientY, opt.accept);
      if (t !== hot) { if (hot) hot.classList.remove('drop-hot'); hot = t; if (hot) hot.classList.add('drop-hot'); }
    };
    const end = ev => {
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', end);
      node.removeEventListener('pointercancel', end);
      if (!g) return;                       // it was a tap: the click handler deals with it
      g.remove();
      node.classList.remove('dragging');
      if (hot) hot.classList.remove('drop-hot');
      const stop = c => { c.stopImmediatePropagation(); c.preventDefault(); };
      node.addEventListener('click', stop, true);
      setTimeout(() => node.removeEventListener('click', stop, true), 60);
      if (ev.type === 'pointerup' && hot) opt.onDrop(hot, ev);
    };
    try { node.setPointerCapture(e.pointerId); } catch (_) {}
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
  });
}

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
    sel,
    mark: (i, c) => btns[i].classList.add(c),
    set: arr => btns.forEach((b, i) => b.setAttribute('aria-pressed', arr.includes(i))),
    lock: () => btns.forEach(b => { b.disabled = true; })
  };
}

/* ---------- algebra tiles ---------- */
// One square tile (x by x), n strips (x by 1) and some unit tiles (1 by 1). The square stays in the top-left corner.
// r strips stand beside it and the other n - r lie under it; the unit tiles fill the corner between the two groups of strips.
// Tap a strip to move it to the other side, or drag it there. No tile carries a letter: the side lengths are on the rulers.
// o: { n, units, r, still, cap (largest unit in rem), onChange(r) }
function makeTiles(host, o) {
  const X = 3.4, n = o.n, units = o.units;       // x is drawn 3.4 units long, so it can't be counted off against the unit tiles
  let r = o.r || 0, locked = !!o.still, compact = !!o.still;
  const node = h('<div class="fq-tb"><div class="fq-top"></div><div class="fq-side"></div><div class="fq-board"></div><div class="fq-spare"></div></div>');
  const top = $('.fq-top', node), side = $('.fq-side', node), board = $('.fq-board', node), spare = $('.fq-spare', node);
  node.style.setProperty('--fq-cap', (o.cap || 1.5) + 'rem');
  const U = v => 'calc(var(--fq-u) * ' + v + ')';
  const box = (x, y, w, hh) => 'left:' + U(x) + ';top:' + U(y) + ';width:' + U(w) + ';height:' + U(hh);
  host.append(node);
  function move(to, focus) {                      // to: 'r' beside the square, 'b' under it
    if (locked) return;
    const v = r + (to === 'r' ? 1 : -1);
    if (v < 0 || v > n) return;
    r = v;
    draw();
    if (focus) { const f = board.querySelectorAll('button[data-side="' + to + '"]'); if (f.length) f[f.length - 1].focus({ preventScroll: true }); }
    if (o.onChange) o.onChange(r);
  }
  function draw() {
    const b = n - r, room = r * b, placed = Math.min(units, room);
    node.style.setProperty('--fq-w', X + (compact ? r : n));
    node.style.setProperty('--fq-h', X + (compact ? b : n));
    node.classList.toggle('fq-still', compact);
    let out = '';
    if (!locked) out += '<div class="fq-zone" data-drop="fq-r" style="' + box(X, 0, n, X) + '"></div><div class="fq-zone" data-drop="fq-b" style="' + box(0, X, X, n) + '"></div>';
    out += '<div class="fq-t fq-sq" style="' + box(0, 0, X, X) + '"></div>';
    const strip = (sd, style) => locked ? '<div class="fq-t fq-st" style="' + style + '"></div>'
      : '<button type="button" class="fq-t fq-st" data-side="' + sd + '" style="' + style + '" aria-label="Strip ' +
        (sd === 'r' ? 'beside the square. Press to move it under the square.' : 'under the square. Press to move it beside the square.') + '"></button>';
    for (let i = 0; i < r; i++) out += strip('r', box(X + i, 0, 1, X));
    for (let j = 0; j < b; j++) out += strip('b', box(0, X + j, X, 1));
    let k = 0;
    for (let j = 0; j < b; j++) for (let i = 0; i < r; i++) out += '<div class="' + (k++ < units ? 'fq-t fq-un' : 'fq-gap') + '" style="' + box(X + i, X + j, 1, 1) + '"></div>';
    board.innerHTML = out;
    board.setAttribute('role', locked ? 'img' : 'group');
    board.setAttribute('aria-label', 'Tiles: one square, ' + plural(r, 'strip') + ' beside it, ' + plural(b, 'strip') + ' under it, and ' + plural(placed, 'unit tile') + ' in the corner.');
    board.querySelectorAll('button').forEach(bt => {
      const to = bt.getAttribute('data-side') === 'r' ? 'b' : 'r';
      bt.onclick = () => move(to, true);
      draggable(bt, { accept: ['fq-' + to], onDrop: () => move(to, false),
        ghost: () => { const q = bt.getBoundingClientRect(); return '<div class="fq-ghost" style="width:' + q.width + 'px;height:' + q.height + 'px"></div>'; } });
    });
    top.innerHTML = '<span class="fq-len" style="left:0;width:' + U(X) + '">' + mx('x') + '</span>' + (r ? '<span class="fq-len" style="left:' + U(X) + ';width:' + U(r) + '">' + r + '</span>' : '');
    side.innerHTML = '<span class="fq-len" style="top:0;height:' + U(X) + '">' + mx('x') + '</span>' + (b ? '<span class="fq-len" style="top:' + U(X) + ';height:' + U(b) + '">' + b + '</span>' : '');
    const left = units - placed;
    spare.innerHTML = left ? '<span class="fq-sp"></span>'.repeat(left) + '<span>' + plural(left, 'unit tile') + ' left over</span>'
      : room > units ? '<span>The corner has ' + plural(room - units, 'empty space') + '.</span>'
      : '<span>All ' + units + ' unit tiles fit in the corner.</span>';
  }
  draw();
  return {
    r: () => r,
    set(v) { r = v; draw(); },
    lock() { locked = true; compact = true; draw(); }   // once answered, the board shrinks to the finished rectangle
  };
}
function stillTiles(r, n, units) {
  const d = document.createElement('div');
  makeTiles(d, { n: n, units: units, r: r, still: true, cap: 1.2 });
  return '<div class="wy-am fq-pic" style="width:' + (3.2 + (3.4 + r) * 1.2).toFixed(2) + 'rem">' + d.innerHTML + '</div>';
}

/* ---------- area model (the two-by-two model from Expanding binomials) ---------- */
// A rectangle drawn to scale. Two rows: each part has a y and a height (ht), and the side lengths are listed in spec.rows,
// which makes the four-part model for (x + a)(x + b); see quad(). Blue parts have a side of length x, yellow parts are known numbers.
// spec: { a, aLab, total, parts: [{ x, len, y, ht, kind, area, cls }], top: [{ x, len, lab }], rows: [{ y, len, lab }], grid }
function makeArea(host, o) {
  const node = h('<div class="am" style="--ml:' + o.maxLen + ';--ma:' + o.maxA + ';--ah:' + (o.h || 6.5) + 'rem">' +
    '<div class="am-top"></div><div class="am-side"></div><div class="am-rect"><div class="am-parts" role="img"></div></div><div class="am-bot"></div></div>');
  const top = $('.am-top', node), side = $('.am-side', node), rect = $('.am-rect', node), partsEl = $('.am-parts', node);
  host.append(node);
  const U = n => 'calc(var(--u) * ' + n + ')';
  const pos = (x, len) => 'left:' + U(x) + ';width:' + U(len);
  const plain = s => String(s == null ? '' : s).replace(/<sup>2<\/sup>/g, ' squared').replace(/<[^>]*>/g, '');
  return {
    draw(s) {
      rect.style.width = U(s.total);
      rect.style.height = U(s.a);
      partsEl.innerHTML = s.parts.map(p =>
        '<div class="am-part ' + p.kind + (p.kind === 'var' && s.grid === false ? ' plain' : '') +
        ' eb-2d' + (p.x > 0 ? ' eb-l' : '') + (p.y > 0 ? ' eb-t' : '') + (p.cls ? ' ' + p.cls : '') +
        '" style="' + pos(p.x, p.len) + ';top:' + U(p.y) + ';bottom:auto;height:' + U(p.ht) + '">' +
        '<span class="am-lab">' + (p.area == null ? '' : p.area) + '</span></div>').join('');
      top.innerHTML = s.top.map(t => '<span class="am-len" style="' + pos(t.x, t.len) + '">' + t.lab + '</span>').join('');
      side.innerHTML = s.rows.map(r => '<span class="am-len" style="top:' + U(r.y) + ';height:' + U(r.len) + '">' + r.lab + '</span>').join('');
      partsEl.setAttribute('aria-label', 'Rectangle, ' + s.rows.map(r => plain(r.lab)).join(' plus ') + ' tall and ' +
        s.top.map(t => plain(t.lab)).join(' plus ') + ' long. Areas inside: ' + s.parts.map(p => plain(p.area) || 'not shown').join(', ') + '.');
    }
  };
}

// The two-by-two model. cols and rows: [{ len, kind, lab }] across the top and down the side.
// areas: [[top-left, top-right], [bottom-left, bottom-right]], each a label or { area, cls }.
// A part is yellow only when both of its sides are known numbers. extra.plain: no unit squares (a grid not drawn to scale).
function quad(cols, rows, areas, extra) {
  extra = extra || {};
  let x = 0, y = 0;
  const cs = cols.map(c => { const q = Object.assign({ x: x }, c); x += c.len; return q; });
  const rs = rows.map(r => { const q = Object.assign({ y: y }, r); y += r.len; return q; });
  const parts = [];
  rs.forEach((r, i) => cs.forEach((c, j) => {
    const a = areas[i][j], o = a && typeof a === 'object' ? a : { area: a };
    const kind = c.kind === 'var' || r.kind === 'var' ? 'var' : 'num';
    parts.push({ x: c.x, len: c.len, y: r.y, ht: r.len, kind: kind, area: o.area,
      cls: [o.cls, extra.plain && kind === 'num' ? 'eb-plain' : ''].filter(Boolean).join(' ') });
  }));
  return { a: y, aLab: '', total: x, parts: parts, grid: false,
    top: cs.map(c => ({ x: c.x, len: c.len, lab: c.lab })), rows: rs.map(r => ({ y: r.y, len: r.len, lab: r.lab })) };
}
// (x + a) long and (x + b) tall, drawn to scale with x drawn X units long. The blue parts carry no unit squares, so x can't be counted.
function model(a, b, areas, X) {
  X = X || 5;
  return quad([{ len: X, kind: 'var', lab: mx('x') }, { len: a, kind: 'num', lab: String(a) }],
              [{ len: X, kind: 'var', lab: mx('x') }, { len: b, kind: 'num', lab: String(b) }], areas);
}
const modelOpt = (a, b, hh, X) => ({ maxLen: (X || 5) + a, maxA: (X || 5) + b, h: hh });
// The same four parts as a multiplication grid, not to scale, for negative terms. a and b: a signed number, or a ready label.
const sg = n => typeof n === 'number' ? (n < 0 ? '−' + (-n) : '+' + n) : n;
function grid(a, b, areas) {
  return quad([{ len: 5, kind: 'var', lab: mx('x') }, { len: 3, kind: 'num', lab: sg(a) }],
              [{ len: 5, kind: 'var', lab: mx('x') }, { len: 3, kind: 'num', lab: sg(b) }], areas, { plain: true });
}
const GRID = hh => ({ maxLen: 8, maxA: 8, h: hh });
const SM = area => ({ area: area, cls: 'eb-s' });
// The grid for (x + a)(x + b) with all four parts filled in.
const gridOf = (a, b) => grid(a, b, [[mx('x^2'), mx(fmt(a) + 'x')], [mx(fmt(b) + 'x'), fmt(a * b)]]);

// Answer boxes inside an expression: mx('= (x + {})(x + {})'). Each box takes a whole number, negatives allowed.
function makeBlanks(host, html, ctx, onInput) {
  const row = h('<div class="answer blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); if (onInput) onInput(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-').replace(/^\+/, ''); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); if (onInput) onInput(); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

/* ---------- factorising x^2 + Bx + C ---------- */
const BOXES = 'Type a whole number in each box.';
const NEGBOX = ' Use a minus sign for a negative.';
// The two factors may be typed in either order.
const pairOK = (p, q, a, b) => (p === a && q === b) || (p === b && q === a);
// Feedback for a wrong pair p, q. The pair should multiply to C and add to B. None of these messages gives the pair away.
function fbPair(B, C, p, q) {
  const s = p + q, m = p * q, X = mx('x');
  if (s === C && m === B) return 'Other way round. Your numbers add to ' + fmt(C) + ' and multiply to ' + fmt(B) + '. The pair must <b>multiply</b> to the last term and <b>add</b> to the number in front of ' + X + '.';
  if ((p === B && q === C) || (p === C && q === B)) return 'Those are the two numbers from the expression. The brackets need a new pair: one that multiplies to ' + fmt(C) + ' and adds to ' + fmt(B) + '.';
  if (m === C && s === -B && B !== 0) return 'Your numbers multiply to ' + fmt(C) + ', which is right. But they add to ' + fmt(s) + ', and you need ' + fmt(B) + '. ' +
    (C < 0 ? 'Check which number carries the minus sign.' : 'Think about which other signs give a positive product.');
  if (m === -C && C !== 0) return 'Your numbers multiply to ' + fmt(m) + ', but the last term is ' + fmt(C) + '. ' +
    (C < 0 ? 'A negative product needs one positive number and one negative number.' : 'A positive product needs two numbers with the same sign.');
  if (m === C) return 'Your numbers multiply to ' + fmt(C) + ', which is right. But they add to ' + fmt(s) + ', and you need ' + fmt(B) + '. Try another pair that multiplies to ' + fmt(C) + '.';
  if (s === B) return 'Your numbers add to ' + fmt(B) + ', which is right. But they multiply to ' + fmt(m) + ', and you need ' + fmt(C) + '. Start from the pairs that multiply to ' + fmt(C) + '.';
  if (s === C) return 'Your numbers add to ' + fmt(C) + '. That is the last term, so the pair has to <b>multiply</b> to it. The pair adds to the number in front of ' + X + '.';
  if (m === B && B !== 0) return 'Your numbers multiply to ' + fmt(B) + '. That is the number in front of ' + X + ', so the pair has to <b>add</b> to it. The pair multiplies to the last term.';
  return 'List the pairs of whole numbers that multiply to ' + fmt(C) + '. Then pick the pair that adds to ' + fmt(B) + '.';
}
// A card that asks for expr = (x + [])(x + []). o: { expr, B, C, a, b, win, recap, neg, show: 'grid', live }
// With show: 'grid', the four parts made by the student's two numbers appear in the grid as they type.
function facBuild(o) {
  return function (stage, ctl, ctx) {
    let am = null;
    if (o.show === 'grid') {
      am = makeArea(stage, GRID(8));
      if (o.live) stage.append(h('<div class="live">' + o.live + '</div>'));
    } else stage.hidden = true;
    const bl = makeBlanks(ctl, mx(o.expr) + ' ' + mx('= (x + {})(x + {})'), ctx, () => draw());
    function draw() {
      if (!am) return;
      const [p, q] = bl.vals(), T = n => isNaN(n) ? '?' : mx(fmt(n) + 'x');
      am.draw(grid(isNaN(p) ? '?' : p, isNaN(q) ? '?' : q, [[mx('x^2'), T(p)], [T(q), isNaN(p) || isNaN(q) ? '?' : fmt(p * q)]]));
    }
    draw();
    return {
      check() {
        const [p, q] = bl.vals();
        if (isNaN(p) || isNaN(q)) { bl.mark('bad'); return BOXES + (o.neg ? NEGBOX : ''); }
        if (pairOK(p, q, o.a, o.b)) return true;
        bl.mark('bad');
        return fbPair(o.B, o.C, p, q);
      },
      win: o.win,
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([o.a, o.b]); },
      recap: o.recap
    };
  };
}

// Why? panels: the card's diagram, small and still, beside one or two lines of working.
// o: { maxLen, maxA, h } as for makeArea (h in rem). Returns HTML.
function stillArea(o, spec) {
  const d = document.createElement('div');
  makeArea(d, o).draw(spec);
  const w = Math.min(20, 4.6 + o.maxLen * o.h / o.maxA);
  return '<div class="wy-am fq-pic" style="width:' + w.toFixed(2) + 'rem">' + d.innerHTML + '</div>';
}
function whyBox(pic, lines) {
  return '<div class="wy"><div class="wy-pic">' + pic + '</div><div class="wy-txt">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
}
// A still rectangle with one line of maths under it, for bridge screens.
function bridgeArea(stage, o, spec, line) {
  makeArea(stage, o).draw(spec);
  stage.append(h('<div class="live">' + line + '</div>'));
}

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  prompt: 'Arrange 1 square tile, 5 strips and 6 unit tiles into one rectangle.',
  sub: 'A paver who knows the area to cover still has to find the side lengths. The square is ' + mx('x') + ' by ' + mx('x') + ', a strip is ' + mx('x') + ' by 1 and a unit tile is 1 by 1. Tap a strip to move it to the other side of the square, or drag it.',
  why: () => whyBox(stillTiles(2, 5, 6), [
    'With 2 strips beside the square and 3 under it, the corner is 2 by 3. That is room for exactly 6 unit tiles.',
    'A 1 and 4 split leaves a 1 by 4 corner, with room for only 4 unit tiles, so 2 are left over.'
  ]),
  then: {
    prompt: 'The tiles have area ' + mx('x^2 + 5x + 6') + '. Write that area as length × height.',
    sub: 'Read the two side lengths from your rectangle.',
    reset: false,
    why: () => whyBox(stillTiles(2, 5, 6), [
      'One side is ' + mx('x + 2') + ' and the other is ' + mx('x + 3') + '. The area of a rectangle is length × height: ' + mx('(x + 2)(x + 3)') + '.',
      'They are the same tiles, so it is the same area: ' + eq('x^2 + 5x + 6', '(x + 2)(x + 3)') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx('x^2 + 5x + 6') + ' ' + mx('= (x + {})(x + {})'), ctx);
      return {
        check() {
          const [p, q] = bl.vals();
          if (isNaN(p) || isNaN(q)) { bl.mark('bad'); return BOXES; }
          if (pairOK(p, q, 2, 3)) return true;
          bl.mark('bad');
          if (pairOK(p, q, 5, 6)) return 'Those count the strips and the unit tiles. Each bracket is one side of the rectangle: ' + mx('x') + ' plus the number of strips along that side.';
          if (p * q === 6) return 'Those multiply to 6, but look at your rectangle. How many strips stand beside the square, and how many lie under it?';
          return 'Each bracket is one side of your rectangle. Read the number next to ' + mx('x') + ' along the top, then the number next to ' + mx('x') + ' down the side.';
        },
        win: () => eq('x^2 + 5x + 6', '(x + 2)(x + 3)') + '. It is the same area, now written as length × height. The 5 strips split into 2 and 3, and the 6 unit tiles fill the 2 by 3 corner.',
        won() { bl.mark('good'); bl.lock(); p1.live.innerHTML = eq('x^2 + 5x + 6', '(x + 2)(x + 3)'); },
        solve() { bl.set([2, 3]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const live = h('<div class="live"></div>');
    const side = k => mx(k ? 'x + ' + k : 'x');
    const show = r => { live.innerHTML = '<span class="lab">Sides</span>' + side(r) + ' by ' + side(5 - r); };
    const tb = makeTiles(stage, { n: 5, units: 6, cap: 1.35, onChange(r) { show(r); ctx.touch(true); } });
    stage.append(live);
    show(0);
    return {
      check() {
        const r = tb.r(), b = 5 - r;
        if (r === 2 || r === 3) return true;
        if (r === 0 || b === 0) return 'All 5 strips are on one side of the square, so there is no corner for the unit tiles to fill. Put some strips beside the square and some under it.';
        return 'The corner is ' + r + ' by ' + b + ', so it has room for 4 unit tiles. You have 6, so 2 are left over. Try a different split of the 5 strips.';
      },
      win: () => 'A rectangle with no gaps and no tiles left over. Its sides are ' + mx('x + ' + tb.r()) + ' and ' + mx('x + ' + (5 - tb.r())) + '. The 5 strips split into 2 and 3, and the corner between them holds 2 × 3 = 6 unit tiles.',
      won() { tb.lock(); show(tb.r()); },
      solve() { tb.set(2); show(2); },
      recap: () => 'The tiles make a rectangle with sides ' + mx('x + 2') + ' and ' + mx('x + 3'),
      live
    };
  }
},

/* 2 */ {
  prompt: 'Find the two brackets for ' + mx('x^2 + 7x + 10') + '.',
  sub: 'The rectangle is drawn from the numbers you type. Compare its parts with the target.',
  why: () => whyBox(stillArea(modelOpt(2, 5, 7, 3), model(2, 5, [[mx('x^2'), SM(mx('2x'))], [mx('5x'), SM('10')]], 3)), [
    'The corner holds 10, and a corner is length × height. Pairs that multiply to 10: 1 and 10, or 2 and 5.',
    'The strips for 1 and 10 add to ' + mx('11x') + '. The strips for 2 and 5 add to ' + mx('2x + 5x = 7x') + ', which matches.'
  ]),
  build(stage, ctl, ctx) {
    // The rectangle is redrawn at a scale that fits the larger of the two numbers, inside a holder of fixed height.
    const hold = h('<div class="fq-hold"></div>');
    const live = h('<div class="live"></div>');
    stage.append(hold, live);
    const area = n => { hold.replaceChildren(); return makeArea(hold, { maxLen: n, maxA: n, h: 9.5 }); };
    const TARGET = mx('x^2 + 7x + 10');
    const bl = makeBlanks(ctl, TARGET + ' ' + mx('= (x + {})(x + {})'), ctx, () => draw());
    const ok = n => n >= 1 && n <= 10;
    function draw() {
      const [a, b] = bl.vals();
      if (ok(a) && ok(b)) {
        area(3 + Math.max(a, b, 5)).draw(model(a, b, [[mx('x^2'), SM(mx(a + 'x'))], [SM(mx(b + 'x')), SM(String(a * b))]], 3));
        live.innerHTML = '<span class="lab">Your rectangle</span>' + mx('x^2 + ' + a + 'x + ' + b + 'x + ' + a * b) + '<small>Target: ' + TARGET + '</small>';
      } else {
        const Q = { len: 3, kind: 'num', lab: '?' }, V = { len: 3, kind: 'var', lab: mx('x') };
        area(8).draw(quad([V, Q], [V, Q], [[mx('x^2'), '?'], ['?', '?']], { plain: true }));
        live.innerHTML = '<span class="lab">Target</span>' + TARGET + '<small>' + (isNaN(a) || isNaN(b) ? 'Type two numbers to draw the rectangle.' : 'Use whole numbers from 1 to 10 to draw the rectangle.') + '</small>';
      }
    }
    draw();
    return {
      check() {
        const [a, b] = bl.vals();
        if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return BOXES; }
        if (pairOK(a, b, 2, 5)) return true;
        bl.mark('bad');
        if (a < 1 || b < 1) return 'Every term in ' + mx('x^2 + 7x + 10') + ' is positive, so both side lengths are ' + mx('x') + ' plus a positive whole number.';
        if (pairOK(a, b, 7, 10)) return 'Those are the numbers from the expression. The 7 counts both strips added together, and the 10 is the corner. Split them into the two side lengths.';
        if (a * b === 10) return 'The corner is right: ' + a + ' × ' + b + ' = 10. But the strips make ' + mx(a + 'x + ' + b + 'x = ' + (a + b) + 'x') + ', and you need ' + mx('7x') + '. Try another pair that multiplies to 10.';
        if (a + b === 7) return 'The strips are right: ' + mx(a + 'x + ' + b + 'x = 7x') + '. But the corner is ' + a + ' × ' + b + ' = ' + a * b + ', and you need 10. Try another pair that adds to 7.';
        if (a + b === 10) return 'Your numbers add to 10, but the 10 is the corner, and a corner is length × height. The numbers must multiply to 10. It is the strips that add, to ' + mx('7x') + '.';
        return 'Start with the corner. It holds 10, so the two numbers multiply to 10. Then check that the two strips add to ' + mx('7x') + '.';
      },
      win: () => eq('x^2 + 7x + 10', '(x + 2)(x + 5)') + '. The corner is 2 × 5 = 10 and the strips are ' + mx('2x + 5x = 7x') + '.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([2, 5]); }
    };
  }
},

/* 3 */ {
  bridge: true,
  prompt: 'You turned the sum ' + mx('x^2 + 7x + 10') + ' into the product ' + mx('(x + 2)(x + 5)') + '. This is <b>factorising</b>. The pair of numbers <b>multiplies to the last term</b> (the corner) and <b>adds to the number in front of ' + mx('x') + '</b> (the two strips).',
  show(stage) {
    bridgeArea(stage, modelOpt(2, 5, 10, 3), model(2, 5, [[mx('x^2'), SM(mx('2x'))], [mx('5x'), SM('10')]], 3),
      mx('2 × 5 = 10') + ' &nbsp; ' + mx('2 + 5 = 7'));
  }
},

/* 4 */ {
  prompt: 'To factorise ' + mx('x^2 + 8x + 12') + ', which pair of numbers do you need?',
  sub: 'The grid shows the four parts. It is not drawn to scale.',
  why: () => whyBox(stillArea(GRID(7), gridOf(2, 6)), [
    'Start with the product, because 12 has only three pairs: 1 and 12, 2 and 6, 3 and 4.',
    'Their sums are 13, 8 and 7. Only 2 and 6 add to 8.'
  ]),
  then: {
    prompt: 'Use the pair to write ' + mx('x^2 + 8x + 12') + ' in factorised form.',
    reset: false,
    why: () => whyBox(stillArea(GRID(7), gridOf(2, 6)), [
      'Each number of the pair is the extra length on one side, so one goes in each bracket.',
      'Expand to check: ' + mx('x^2 + 2x + 6x + 12') + ' ' + mx('= x^2 + 8x + 12') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx('x^2 + 8x + 12') + ' ' + mx('= (x + {})(x + {})'), ctx);
      return {
        check() {
          const [p, q] = bl.vals();
          if (isNaN(p) || isNaN(q)) { bl.mark('bad'); return BOXES; }
          if (pairOK(p, q, 2, 6)) return true;
          bl.mark('bad');
          return fbPair(8, 12, p, q);
        },
        win: () => eq('x^2 + 8x + 12', '(x + 2)(x + 6)') + '. One number of the pair goes in each bracket. The order of the brackets does not matter.',
        won() { bl.mark('good'); bl.lock(); p1.live.innerHTML = eq('x^2 + 8x + 12', '(x + 2)(x + 6)'); },
        solve() { bl.set([2, 6]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const am = makeArea(stage, GRID(7.5));
    const draw = shown => am.draw(shown ? gridOf(2, 6) : grid('?', '?', [[mx('x^2'), '?'], ['?', '12']]));
    draw(false);
    const live = h('<div class="live">The two strips add to ' + mx('8x') + '. The corner is 12.</div>');
    stage.append(live);
    const ch = makeChoices(ctl, ['1 and 12', '2 and 6', '3 and 4', '4 and 4'], ctx);
    const why = [
      '1 × 12 = 12, so the corner works. But the strips would be ' + mx('1x + 12x = 13x') + ', not ' + mx('8x') + '.',
      '',
      '3 × 4 = 12, so the corner works. But the strips would be ' + mx('3x + 4x = 7x') + ', not ' + mx('8x') + '.',
      '4 + 4 = 8, so the strips work. But the corner would be 4 × 4 = 16, not 12.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '2 × 6 = 12 and 2 + 6 = 8. Three pairs multiply to 12 (1 and 12, 2 and 6, 3 and 4), and this is the only one that adds to 8.',
      won() { ch.mark(1, 'good'); ch.lock(); draw(true); live.innerHTML = mx('2 × 6 = 12') + ' &nbsp; ' + mx('2 + 6 = 8'); },
      solve() { ch.set([1]); },
      recap: () => 'The pair 2 and 6 multiplies to 12 and adds to 8',
      live
    };
  }
},

/* 5 */ {
  prompt: 'Kai says ' + mx('x^2 + 8x + 12') + ' cannot be factorised. What went wrong in Kai’s working?',
  why: () => whyBox(stillArea(GRID(7), gridOf(2, 6)), [
    'The last term, 12, is the corner. A corner is length × height, so the pair <b>multiplies</b> to 12.',
    'The ' + mx('8x') + ' is the two strips added together, so the pair <b>adds</b> to 8. Kai gave each number the other one’s job.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h('<div class="fq-work"><p class="fq-cap">Kai’s working for ' + mx('x^2 + 8x + 12') + '</p>' +
      '<p>“I need a pair that adds to 12 and multiplies to 8.”</p>' +
      '<div class="fq-rows"><span>' + mx('1 × 8 = 8') + '</span><span>' + mx('1 + 8 = 9') + '</span><span>' + mx('2 × 4 = 8') + '</span><span>' + mx('2 + 4 = 6') + '</span></div>' +
      '<p>“No pair adds to 12, so it can’t be done.”</p></div>'));
    const ch = makeChoices(ctl, [
      'Kai missed a pair that multiplies to 8.',
      'Kai swapped the jobs. The pair multiplies to 12 and adds to 8.',
      'Nothing. It cannot be factorised.',
      'Kai should add the 8 and the 12 first.'
    ], ctx);
    const why = [
      '1 and 8, and 2 and 4, are the only pairs of positive whole numbers that multiply to 8, so Kai’s list is complete. Look at which job Kai gave the 8 and which job Kai gave the 12.',
      '',
      'You factorised this same expression on the last card, so something in Kai’s working must be wrong. Which number is the corner of the rectangle: the 8 or the 12?',
      'The 8 and the 12 are never combined with each other. One is the sum of the pair and the other is its product. Which is which?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Kai swapped the two jobs. The last term, 12, is the corner, so the pair multiplies to 12. The 8 counts the strips, so the pair adds to 8. That pair is 2 and 6: ' + eq('x^2 + 8x + 12', '(x + 2)(x + 6)') + '.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 6 */ {
  prompt: 'Factorise ' + mx('x^2 − x − 12') + '.',
  sub: 'The last term is negative this time, and ' + mx('−x') + ' means ' + mx('−1x') + '. A box can hold a negative number. The grid shows the four parts your brackets make.',
  why: () => whyBox(stillArea(GRID(7), gridOf(-4, 3)), [
    'A product of −12 needs one negative number and one positive number: 1 and 12, 2 and 6, or 3 and 4, with one sign changed.',
    'Only −4 and 3 add to −1. Check: ' + mx('x^2 − 4x + 3x − 12') + ' ' + mx('= x^2 − x − 12') + '.'
  ]),
  build: facBuild({ expr: 'x^2 − x − 12', B: -1, C: -12, a: -4, b: 3, neg: true, show: 'grid',
    live: 'The strips must add to ' + mx('−1x') + '. The corner must be −12.',
    win: () => eq('x^2 − x − 12', '(x − 4)(x + 3)') + '. −4 × 3 = −12 and −4 + 3 = −1. The signs are different, and the 4 takes the minus because the sum is negative.' })
},

/* 7 */ {
  prompt: 'Factorise ' + mx('x^2 − 8x + 15') + '.',
  sub: 'Now the last term is positive but the middle term is negative.',
  why: () => whyBox(stillArea(GRID(7), gridOf(-3, -5)), [
    'A product of +15 needs two numbers with the same sign. A sum of −8 means both are negative.',
    '−3 × −5 = 15 and −3 + −5 = −8. Check with ' + mx('x = 10') + ': ' + mx('7 × 5 = 35') + ' and ' + mx('100 − 80 + 15 = 35') + '.'
  ]),
  build: facBuild({ expr: 'x^2 − 8x + 15', B: -8, C: 15, a: -3, b: -5, neg: true, show: 'grid',
    live: 'The strips must add to ' + mx('−8x') + '. The corner must be 15.',
    win: () => eq('x^2 − 8x + 15', '(x − 3)(x − 5)') + '. −3 × −5 = 15 and −3 + −5 = −8. Two negatives multiply to a positive and add to a negative.' })
},

/* 8 */ {
  bridge: true,
  prompt: 'The sign of the last term tells you about the pair. A <b>positive</b> last term means the two numbers have the <b>same sign</b>, the sign of the middle term. A <b>negative</b> last term means they have <b>different signs</b>.',
  show(stage) {
    const fig = (spec, cap) => '<div class="fq-fig">' + stillArea(GRID(7.5), spec) + '<div class="live">' + cap + '</div></div>';
    stage.append(h('<div class="fq-two">' +
      fig(gridOf(-3, -5), mx('x^2 − 8x + 15') + '<small>+15: same signs</small>') +
      fig(gridOf(-4, 3), mx('x^2 − x − 12') + '<small>−12: different signs</small>') + '</div>'));
  }
},

/* 9 */ {
  prompt: 'No grid this time. Factorise ' + mx('x^2 + 2x − 15') + '.',
  sub: 'Use the sign of the last term to decide the signs of the pair first.',
  why: () => whyBox(stillArea(GRID(7), gridOf(5, -3)), [
    'A product of −15 needs different signs: 1 and 15, or 3 and 5, with one of them negative.',
    'The sum is +2, so the bigger number is the positive one: 5 + −3 = 2. Check with ' + mx('x = 10') + ': ' + mx('15 × 7 = 105') + ' and ' + mx('100 + 20 − 15 = 105') + '.'
  ]),
  build: facBuild({ expr: 'x^2 + 2x − 15', B: 2, C: -15, a: 5, b: -3, neg: true,
    win: () => eq('x^2 + 2x − 15', '(x + 5)(x − 3)') + '. 5 × −3 = −15 and 5 + −3 = 2. The signs are different, and the 5 is the positive one because the sum is positive.' })
},

/* 10 */ {
  prompt: 'Factorise ' + mx('x^2 + 9x + 20') + '.',
  why: () => whyBox(stillArea(GRID(7), gridOf(4, 5)), [
    'Pairs that multiply to 20: 1 and 20, 2 and 10, 4 and 5. Their sums are 21, 12 and 9.',
    'Only 4 and 5 add to 9, so the brackets are ' + mx('(x + 4)') + ' and ' + mx('(x + 5)') + '.'
  ]),
  then: {
    prompt: 'Check it by expanding. Find the parts of ' + mx('(x + 4)(x + 5)') + '.',
    sub: 'If the four parts add back to ' + mx('x^2 + 9x + 20') + ', the factorising is right.',
    reset: false,
    why: () => whyBox(stillArea(modelOpt(4, 5, 7, 5), model(4, 5, [[mx('x^2'), mx('4x')], [mx('5x'), '20']], 5)), [
      'Four parts: ' + mx('x × x = x^2') + ', ' + mx('4 × x = 4x') + ', ' + mx('x × 5 = 5x') + ' and ' + mx('4 × 5 = 20') + '.',
      mx('x^2 + 4x + 5x + 20') + ' ' + mx('= x^2 + 9x + 20') + '. Expanding undoes factorising, so it works as a check every time.'
    ]),
    build(stage, ctl, ctx) {
      let solved = false;
      stage.hidden = false;
      const am = makeArea(stage, modelOpt(4, 5, 9, 5));
      const live = h('<div class="live"></div>');
      stage.append(live);
      const bl = makeBlanks(ctl, '<span class="eb-b">Right strip ' + mx('{}x') + '</span><span class="eb-b">Bottom strip ' + mx('{}x') + '</span><span class="eb-b">Corner {}</span>', ctx, () => draw());
      function draw() {
        const v = bl.vals(), t = (n, x) => isNaN(n) ? '?' : mx(fmt(n) + x);
        am.draw(model(4, 5, solved ? [[mx('x^2'), mx('4x')], [mx('5x'), '20']] : [[mx('x^2'), t(v[0], 'x')], [t(v[1], 'x'), t(v[2], '')]], 5));
      }
      draw();
      return {
        check() {
          const [r, b, k] = bl.vals();
          if (isNaN(r) || isNaN(b) || isNaN(k)) { bl.mark('bad'); return BOXES; }
          if (r === 4 && b === 5 && k === 20) return true;
          bl.mark('bad');
          if (r === 5 && b === 4) return 'The two strips are swapped. The right strip is 4 long and ' + mx('x') + ' tall. The bottom strip is ' + mx('x') + ' long and 5 tall.';
          if (r !== 4) return 'The right strip is 4 long and ' + mx('x') + ' tall, so its area is ' + mx('4 × x') + '. How many ' + mx('x') + ' is that?';
          if (b !== 5) return 'The right strip is correct. The bottom strip is ' + mx('x') + ' long and 5 tall, so its area is ' + mx('x × 5') + '. How many ' + mx('x') + ' is that?';
          if (k === 9) return '9 is 4 + 5. The corner is 4 long and 5 tall, so multiply.';
          return 'The strips are right. The yellow corner is 4 long and 5 tall. Count its squares.';
        },
        win: () => mx('x^2 + 4x + 5x + 20') + ' ' + mx('= x^2 + 9x + 20') + ', the expression you started with. Expanding undoes factorising, so you can always use it to check.',
        won() { solved = true; draw(); bl.mark('good'); bl.lock(); live.innerHTML = mx('(x + 4)(x + 5)') + ' ' + mx('= x^2 + 4x + 5x + 20'); },
        solve() { bl.set([4, 5, 20]); }
      };
    }
  },
  build: facBuild({ expr: 'x^2 + 9x + 20', B: 9, C: 20, a: 4, b: 5,
    win: () => eq('x^2 + 9x + 20', '(x + 4)(x + 5)') + '. 4 × 5 = 20 and 4 + 5 = 9.',
    recap: () => eq('x^2 + 9x + 20', '(x + 4)(x + 5)') })
},

/* 11 */ {
  prompt: 'Factorise ' + mx('x^2 − 25') + '.',
  sub: 'There is no ' + mx('x') + ' term. Think of it as ' + mx('x^2 + 0x − 25') + '.',
  why: () => whyBox(stillArea(GRID(7), gridOf(5, -5)), [
    'The pair multiplies to −25 and adds to 0, so the two numbers are the same size with different signs.',
    'The strips ' + mx('5x') + ' and ' + mx('−5x') + ' cancel, so no ' + mx('x') + ' term is left. Check with ' + mx('x = 10') + ': ' + mx('15 × 5 = 75') + ' and ' + mx('100 − 25 = 75') + '.'
  ]),
  build: facBuild({ expr: 'x^2 − 25', B: 0, C: -25, a: 5, b: -5, neg: true,
    win: () => eq('x^2 − 25', '(x + 5)(x − 5)') + '. 5 × −5 = −25 and 5 + −5 = 0, so the two strips cancel and no ' + mx('x') + ' term is left.' })
},

/* 12 */ {
  prompt: 'Find the missing number.',
  sub: 'A box can hold a negative number. The grid is not drawn to scale.',
  why: () => whyBox(stillArea(GRID(7), gridOf(7, -2)), [
    'The corner is −14, and it is 7 times the missing number: 7 × −2 = −14.',
    'The strips agree: ' + mx('7x − 2x = 5x') + '. Check with ' + mx('x = 10') + ': ' + mx('17 × 8 = 136') + ' and ' + mx('100 + 50 − 14 = 136') + '.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, GRID(8));
    const draw = shown => am.draw(shown ? gridOf(7, -2) : grid(7, '?', [[mx('x^2'), mx('7x')], ['?', '−14']]));
    draw(false);
    const bl = makeBlanks(ctl, mx('x^2 + 5x − 14') + ' ' + mx('= (x + 7)(x + {})'), ctx);
    return {
      check() {
        const v = bl.vals()[0];
        if (isNaN(v)) { bl.mark('bad'); return 'Type a whole number in the box.' + NEGBOX; }
        if (v === -2) return true;
        bl.mark('bad');
        if (v === 2) return '7 × 2 = 14, but the corner is −14. Check the sign of your number.';
        if (v === -7) return 'With −7 the two strips would cancel: ' + mx('7x − 7x = 0x') + '. You need ' + mx('5x') + '.';
        if (v === 5) return '5 is the whole middle term. One strip is ' + mx('7x') + ' already, so the other strip has to bring ' + mx('7x') + ' down to ' + mx('5x') + '.';
        if (v === -14 || v === 14) return 'That is the size of the corner. The corner is 7 times the missing number.';
        if (v === 12 || v === -21) return 'The corner is a product, not a sum: 7 times the missing number makes −14.';
        return 'Use both clues. The corner is −14, and it is 7 times the missing number. The strips add to ' + mx('5x') + ', and one of them is ' + mx('7x') + '.';
      },
      win: () => eq('x^2 + 5x − 14', '(x + 7)(x − 2)') + '. The product 7 × −2 gives the −14 and the sum 7 + −2 gives the 5.',
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([-2]); }
    };
  }
},

/* 13 */ {
  prompt: 'Three students factorise ' + mx('x^2 + x − 6') + '. Whose answer is right?',
  sub: 'Expand each one to check.',
  why: () => whyBox(stillArea(GRID(7), gridOf(3, -2)), [
    'All three pairs multiply to −6, so the corner is not enough to tell them apart. Add the strips.',
    mx('3x − 2x = x') + ' matches. ' + mx('−3x + 2x = −x') + ' has the wrong sign, and ' + mx('6x − x = 5x') + ' is the wrong size.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Ava: ' + mx('(x − 3)(x + 2)'), 'Ben: ' + mx('(x + 3)(x − 2)'), 'Zoe: ' + mx('(x + 6)(x − 1)')], ctx);
    const why = [
      'Ava’s corner works: −3 × 2 = −6. Now add her strips, ' + mx('−3x') + ' and ' + mx('2x') + '. Is the result ' + mx('+x') + ' or ' + mx('−x') + '?',
      '',
      'Zoe’s corner works: 6 × −1 = −6. Now add her strips, ' + mx('6x') + ' and ' + mx('−1x') + '. Is that ' + mx('1x') + '?'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => 'Ben: 3 × −2 = −6 and 3 + −2 = 1. Ava’s brackets give ' + mx('x^2 − x − 6') + ', with the signs the wrong way round. Zoe’s give ' + mx('x^2 + 5x − 6') + ': the right product but the wrong sum.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 14 */ {
  prompt: 'Three students explain how to factorise ' + mx('x^2 − 2x − 8') + '. Who is right?',
  why: () => whyBox(stillArea(GRID(7), gridOf(-4, 2)), [
    'The corner is the product of the pair, −4 × 2 = −8. The strips give its sum, ' + mx('−4x + 2x = −2x') + '.',
    'Lena’s 4 and −2 also multiply to −8, but her strips add to ' + mx('+2x') + '. Both jobs have to work.'
  ]),
  sub: 'Choose Agree or Disagree for each one.',
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const claims = [
      { who: 'Mia', say: '“I need two numbers that add to −8 and multiply to −2.”', agree: false, hint: 'Picture the rectangle. Which number is its corner: the −8 or the −2?', why: 'Mia swapped the two jobs. The pair multiplies to the last term, −8, and adds to the number in front of ' + mx('x') + ', −2.' },
      { who: 'Tom', say: '“−4 and 2 multiply to −8 and add to −2, so it’s ' + mx('(x − 4)(x + 2)') + '.”', agree: true, hint: 'Expand Tom’s brackets. Do the four parts add to ' + mx('x^2 − 2x − 8') + '?', why: 'Expanding gives ' + mx('x^2 − 4x + 2x − 8') + ' ' + mx('= x^2 − 2x − 8') + '.' },
      { who: 'Lena', say: '“4 × −2 = −8, so it’s ' + mx('(x + 4)(x − 2)') + '.”', agree: false, hint: 'Lena checked the product. Now add her two numbers.', why: '4 + −2 = 2, so Lena’s brackets give ' + mx('+2x') + '. The sum must be −2, so the 4 is the one that takes the minus sign.' }
    ];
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
    ctl.append(list);
    return {
      check() {
        const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => explain(i, 'bad', claims[i].hint));
        return wrong.length === 1 ? 'Look again at what ' + claims[wrong[0]].who + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + wrong.map(i => claims[i].who).join(' and ') + '. The notes under them give hints.';
      },
      win: () => 'Tom has it. Mia swapped the sum and the product, and Lena checked the product but not the sum. Multiply to the last term, add to the middle one, then expand to check.',
      won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good', c.why); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  }
}
];

const SECTIONS = [[0, 'Tiles'], [1, 'Rectangle'], [3, 'Pair hunt'], [5, 'Negatives'], [8, 'No diagram'], [12, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'To factorise, find the pair that multiplies to the last term and adds to the middle one.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  // Small four-part models: 'quad' all four parts, 'jobs' the corner and the two strips outlined.
  const mini = t => '<svg class="mini" viewBox="0 0 46 38" aria-hidden="true">' +
    '<rect class="v" x="2" y="2" width="28" height="24"/><rect class="v" x="30" y="2" width="14" height="24"/>' +
    '<rect class="v" x="2" y="26" width="28" height="10"/><rect class="n" x="30" y="26" width="14" height="10"/>' +
    '<path class="o" d="M30 2V36M2 26H44"/><rect class="o" x="2" y="2" width="42" height="34"/>' +
    (t === 'jobs' ? '<rect class="c" x="32.5" y="4.5" width="9" height="19"/><rect class="c" x="4.5" y="28.5" width="23" height="5"/>' : '') + '</svg>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + mini('quad') + '</span><span>Factorising writes a sum as a product, the two sides of a rectangle: ' + eq('x^2 + 5x + 6', '(x + 2)(x + 3)') + '.</span></li>' +
    '<li><span class="art">' + mini('jobs') + '</span><span>The pair <b>multiplies</b> to the last term (the corner) and <b>adds</b> to the number in front of ' + mx('x') + ' (the strips). Not the other way round.</span></li>' +
    '<li><span class="art">' + mini('quad') + '</span><span>A positive last term means the same signs. A negative last term means different signs: ' + eq('x^2 − x − 12', '(x − 4)(x + 3)') + '.</span></li>' +
    '<li><span class="art">' + mini('quad') + '</span><span>Expand your brackets to check. You should get back the expression you started with.</span></li></ul>'));
}
