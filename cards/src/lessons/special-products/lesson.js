/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "(x + 3)^2 = x^2 + 6x + 9" -> maths markup. Every lower-case letter becomes a variable, so pass maths only, never words.
// ^2 becomes a raised 2.
function mx(s) {
  return '<span class="m">' + String(s).replace(/[a-z]/g, t => '<i class="v">' + t + '</i>').replace(/\^(\d)/g, '<sup>$1</sup>') + '</span>';
}
// A long equation in two pieces, so it can wrap at the equals sign on a phone.
const eq = (l, r) => mx(l) + ' ' + mx('= ' + r);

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
        g = node.cloneNode(true); g.removeAttribute('id'); g.style.width = node.getBoundingClientRect().width + 'px';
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

function makeAnswer(host, label, ctx) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><input id="ans" type="text" inputmode="numeric" autocomplete="off" maxlength="5"></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim(); return /^\d+$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}

/* ---------- area model ---------- */
// A rectangle drawn to scale, in four parts: give each part a y and a height (ht) and list the side lengths in spec.rows.
// This is the two-by-two model for (x + a)(x + b); see quad(). Blue parts have a side of length x, yellow parts are known numbers.
// spec: { a, aLab, total, parts: [{ x, len, y, ht, kind, area, cls }], top: [{ x, len, lab }], rows: [{ y, len, lab }], grid }
function makeArea(host, o) {
  const node = h('<div class="am" style="--ml:' + o.maxLen + ';--ma:' + o.maxA + ';--ah:' + (o.h || 6.5) + 'rem">' +
    '<div class="am-top"></div><div class="am-side"></div><div class="am-rect"><div class="am-parts" role="img"></div></div><div class="am-bot"></div></div>');
  const top = $('.am-top', node), side = $('.am-side', node), rect = $('.am-rect', node), partsEl = $('.am-parts', node);
  host.append(node);
  const U = n => 'calc(var(--u) * ' + n + ')';
  const pos = (x, len) => 'left:' + U(x) + ';width:' + U(len);
  const lens = list => (list || []).map(t => '<span class="am-len" style="' + pos(t.x, t.len) + '">' + t.lab + '</span>').join('');
  const plain = s => String(s == null ? '' : s).replace(/<sup>2<\/sup>/g, ' squared').replace(/<[^>]*>/g, '');
  return {
    draw(s) {
      rect.style.width = U(s.total);
      rect.style.height = U(s.a);
      partsEl.innerHTML = s.parts.map(p =>
        '<div class="am-part ' + p.kind + (p.kind === 'var' && s.grid === false ? ' plain' : '') +
        ' sp-2d' + (p.x > 0 ? ' sp-l' : '') + (p.y > 0 ? ' sp-t' : '') + (p.cls ? ' ' + p.cls : '') +
        '" style="' + pos(p.x, p.len) + ';top:' + U(p.y) + ';bottom:auto;height:' + U(p.ht) + '">' +
        '<span class="am-lab">' + (p.area == null ? '' : p.area) + '</span></div>').join('');
      top.innerHTML = lens(s.top);
      side.innerHTML = s.rows.map(r => '<span class="am-len" style="top:' + U(r.y) + ';height:' + U(r.len) + '">' + r.lab + '</span>').join('');
      partsEl.setAttribute('aria-label', 'Rectangle, ' + s.rows.map(r => plain(r.lab)).join(' and ') + ' down the side, ' +
        s.top.map(t => plain(t.lab)).join(' and ') + ' along the top. Parts inside: ' + s.parts.map(p => plain(p.area) || 'not shown').join(', ') + '.');
    },
    lock() { node.classList.add('locked'); }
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
      cls: [o.cls, extra.plain && kind === 'num' ? 'sp-plain' : ''].filter(Boolean).join(' ') });
  }));
  return { a: y, aLab: '', total: x, parts: parts, grid: false,
    top: cs.map(c => ({ x: c.x, len: c.len, lab: c.lab })), rows: rs.map(r => ({ y: r.y, len: r.len, lab: r.lab })) };
}
// A square of side (x + a), drawn to scale with x drawn X units long. The blue parts carry no unit squares, so x can't be counted.
function square(a, areas, X) {
  X = X || 5;
  const side = () => [{ len: X, kind: 'var', lab: mx('x') }, { len: a, kind: 'num', lab: String(a) }];
  return quad(side(), side(), areas);
}
const squareOpt = (a, hh, X) => ({ maxLen: (X || 5) + a, maxA: (X || 5) + a, h: hh });
// The same four parts as a multiplication grid, not to scale, for negative terms. a and b: a signed number, or a ready label.
const sg = n => typeof n === 'number' ? (n < 0 ? '−' + (-n) : '+' + n) : n;
function grid(a, b, areas) {
  return quad([{ len: 5, kind: 'var', lab: mx('x') }, { len: 3, kind: 'num', lab: sg(a) }],
              [{ len: 5, kind: 'var', lab: mx('x') }, { len: 3, kind: 'num', lab: sg(b) }], areas, { plain: true });
}
// A multiplication grid of known numbers only, such as (20 − 1)(20 + 1). big: the round number; a across the top, b down the side.
function numGrid(big, a, b, areas) {
  return quad([{ len: 5, kind: 'num', lab: String(big) }, { len: 3, kind: 'num', lab: sg(a) }],
              [{ len: 5, kind: 'num', lab: String(big) }, { len: 3, kind: 'num', lab: sg(b) }], areas, { plain: true });
}
const GRID = hh => ({ maxLen: 8, maxA: 8, h: hh });
const SM = area => ({ area: area, cls: 'sp-s' });
const HL = area => ({ area: area, cls: 'sp-hl' });
const Q4 = [['?', '?'], ['?', '?']];
const signed = n => n < 0 ? '−' + (-n) : String(n);

// Answer boxes inside an expression: mx('= x^2 + {}x + {}'). Each box takes a whole number, negatives allowed.
function makeBlanks(host, html, ctx, onInput) {
  const row = h('<div class="answer blanks">' + html.replace(/\{\}/g, '<input type="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); if (onInput) onInput(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]/, '-'); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: c => inps.forEach(n => n.classList.add(c)),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); if (onInput) onInput(); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}

// Feedback for a wrong x^2 + [c]x + [k] when expanding (x + a)^2 with a positive.
function fbSq(a, c, k) {
  const X = mx('x'), strips = mx(a + 'x + ' + a + 'x');
  if (c === 0 && k === a * a) return 'That is ' + mx('x^2 + ' + a * a) + ', with no ' + X + ' term. Squaring each term finds only the blue square and the yellow corner. The two strips, each ' + mx(a + ' × x') + ', are part of the square too.';
  if (c === 0) return 'That has no ' + X + ' term. The two strips, each ' + mx(a + ' × x') + ', are part of the square too.';
  if (c === a) return 'That counts one strip. There are two, one down the right side and one along the bottom: ' + strips + '.';
  if (c === 2 * a && k === 2 * a) return 'The ' + mx(2 * a + 'x') + ' is right. The corner is ' + a + ' × ' + a + ', not ' + a + ' + ' + a + '.';
  if (c === 2 * a) return 'The ' + mx(2 * a + 'x') + ' is right. The last term is the corner, ' + a + ' × ' + a + '.';
  if (c === a * a && k === 2 * a) return 'Other way round. The two strips are added to make the middle term. The corner, ' + a + ' × ' + a + ', is the last term.';
  if (c === a * a) return 'The middle term comes from adding the two strips, ' + strips + ', not from multiplying ' + a + ' by ' + a + '.';
  if (k === a * a) return 'The ' + a * a + ' is right. For the middle term, add the two strips: ' + strips + '.';
  return 'Find all four parts: ' + mx('x × x') + ', ' + mx(a + ' × x') + ', ' + mx('x × ' + a) + ' and ' + a + ' × ' + a + '. Then join the two like terms.';
}

// Sort chips into labelled boxes: drag a chip, or tap it and then tap a box.
function sorter(cfg) {
  return function (stage, ctl, ctx) {
    const items = cfg.items, place = items.map(() => 'tray');
    let sel = null, locked = false;
    const bins = h('<div class="bins sp-three">' + cfg.bins.map(b => '<div class="bin" data-drop="' + b[0] + '"><button type="button" class="bin-h">' + b[1] + '</button><div class="bin-c"></div></div>').join('') + '</div>');
    const tray = h('<div class="chips sp-chips" data-drop="tray"></div>');
    stage.append(bins); ctl.append(tray);
    const hostOf = w => w === 'tray' ? tray : $('.bin[data-drop="' + w + '"] .bin-c', bins);
    const chips = items.map((it, i) => {
      const c = h('<button type="button" class="chip" aria-label="' + it.say + '">' + mx(it.e) + '</button>');
      c.onclick = () => { if (locked) return; sel = sel === i ? null : i; draw(); };
      draggable(c, { accept: cfg.bins.map(b => b[0]).concat('tray'), onDrop: t => move(i, t.getAttribute('data-drop')) });
      return c;
    });
    function move(i, where) {
      if (locked) return;
      place[i] = where; sel = null;
      chips.forEach(c => c.classList.remove('bad'));
      draw(); ctx.touch(place.every(p => p !== 'tray'));
    }
    function draw() {
      chips.forEach((c, i) => { const host = hostOf(place[i]); if (c.parentNode !== host) host.append(c); c.classList.toggle('sel', sel === i); });
    }
    bins.querySelectorAll('.bin').forEach(b => b.addEventListener('click', e => { if (!e.target.closest('.chip') && sel != null) move(sel, b.getAttribute('data-drop')); }));
    tray.addEventListener('click', e => { if (!e.target.closest('.chip') && sel != null) move(sel, 'tray'); });
    draw();
    return {
      check() {
        const wrong = items.map((it, i) => place[i] !== it.bin ? i : -1).filter(i => i >= 0);
        if (!wrong.length) return true;
        wrong.forEach(i => chips[i].classList.add('bad'));
        return (wrong.length === 1 ? '1 card is' : wrong.length + ' cards are') + ' in the wrong box. ' + items[wrong[0]].why;
      },
      win: cfg.win,
      won() { locked = true; chips.forEach(c => { c.classList.remove('sel'); c.classList.add('good'); }); },
      solve() { items.forEach((it, i) => { place[i] = it.bin; }); sel = null; chips.forEach(c => c.classList.remove('bad')); draw(); }
    };
  };
}

// Why? panels: the card's rectangle, small and still, beside one or two lines of working.
// o: { maxLen, maxA, h } as for makeArea (h in rem). Returns HTML.
function stillArea(o, spec) {
  const d = document.createElement('div');
  makeArea(d, o).draw(spec);
  const w = Math.min(20, 4.6 + o.maxLen * o.h / o.maxA);
  return '<div class="wy-am" style="width:' + w.toFixed(2) + 'rem">' + d.innerHTML + '</div>';
}
function whyBox(pic, lines) {
  return '<div class="wy"><div class="wy-pic">' + pic + '</div><div class="wy-txt">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';
}
// A still rectangle with one line of maths under it, for bridge screens.
function bridgeArea(stage, o, spec, line) {
  const am = makeArea(stage, o);
  am.draw(spec); am.lock();
  stage.append(h('<div class="live">' + line + '</div>'));
}

/* ---------- cards ---------- */

// 21 by 21, split 20 + 1 each way, drawn to scale.
const YARD = areas => quad([{ len: 20, kind: 'num', lab: '20' }, { len: 1, kind: 'num', lab: '1' }],
                           [{ len: 20, kind: 'num', lab: '20' }, { len: 1, kind: 'num', lab: '1' }], areas);
const YARD_DONE = [['400', SM('20')], [SM('20'), SM('1')]];
const DIGITS = 'Type a whole number, using digits only, with no spaces.';

const cards = [

/* 1 */ {
  prompt: 'Work out ' + mx('21^2') + ' in your head.',
  sub: 'A square courtyard is 21 pavers each way. Splitting 21 into 20 + 1 turns the count into four easy parts.',
  why: () => whyBox(stillArea({ maxLen: 21, maxA: 21, h: 9 }, YARD(YARD_DONE)), [
    'Big square: ' + mx('20 × 20 = 400') + '. Two thin strips: ' + mx('20 × 1 = 20') + ' each. Corner: ' + mx('1 × 1 = 1') + '.',
    mx('400 + 20 + 20 + 1 = 441') + '. Squaring only the 20 and the 1 gives 401, which misses both strips.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, { maxLen: 21, maxA: 21, h: 10 });
    const draw = shown => am.draw(YARD(shown ? YARD_DONE : [['', ''], ['', '']]));
    draw(false);
    const ans = makeAnswer(ctl, 'Pavers altogether', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 441) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 401) return 'That is 20 × 20 plus 1 × 1: only two of the four parts. The two thin strips, down the right side and along the bottom, hold pavers too.';
        if (v === 400) return 'That is the big square, 20 × 20. The two thin strips and the corner still need counting.';
        if (v === 421) return 'You are one strip short. There are two strips of 20: one down the right side and one along the bottom.';
        if (v === 440) return 'That is the big square and both strips. The corner holds one more paver.';
        if (v === 420) return 'That is 20 rows of 21. The courtyard has 21 rows.';
        if (v === 42) return '42 is 21 × 2. Squaring means 21 × 21.';
        return 'Find the four parts, 20 × 20, 1 × 20, 20 × 1 and 1 × 1, then add them.';
      },
      win: () => mx('21^2 = 441') + '. The four parts are ' + mx('400 + 20 + 20 + 1') + '. The two strips of 20 are easy to forget, and they are worth 40.',
      won() { ans.mark('good'); ans.lock(); draw(true); },
      solve() { ans.set(441); }
    };
  }
},

/* 2 */ {
  prompt: 'This square has sides of length ' + mx('x + 3') + '. Find the area of each part.',
  sub: 'The blue square is ' + mx('x') + ' by ' + mx('x') + ', so its area is ' + mx('x^2') + '. Work out the other three.',
  why: () => whyBox(stillArea(squareOpt(3, 7), square(3, [[mx('x^2'), mx('3x')], [mx('3x'), '9']])), [
    'Right strip: 3 long and ' + mx('x') + ' tall, so ' + mx('3 × x = 3x') + '. Bottom strip: ' + mx('x') + ' long and 3 tall, so ' + mx('3x') + ' again.',
    'Corner: 3 long and 3 tall, so it holds ' + mx('3 × 3 = 9') + ' squares.'
  ]),
  then: {
    prompt: 'Add the four parts. Write ' + mx('(x + 3)^2') + ' without brackets.',
    sub: 'Join the parts that are like terms.',
    reset: false,
    why: () => whyBox(stillArea(squareOpt(3, 7), square(3, [[mx('x^2'), mx('3x')], [mx('3x'), '9']])), [
      'The two strips are equal, and both are lots of ' + mx('x') + ', so they join: ' + mx('3x + 3x = 6x') + '.',
      'Check with ' + mx('x = 5') + ': the square is ' + mx('8 × 8 = 64') + ', and ' + mx('25 + 30 + 9 = 64') + '. Without the strips, ' + mx('25 + 9') + ' is only 34.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx('(x + 3)^2') + ' ' + mx('= x^2 + {}x + {}'), ctx);
      return {
        check() {
          const [c, k] = bl.vals();
          if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
          if (c === 6 && k === 9) return true;
          bl.mark('bad');
          return fbSq(3, c, k);
        },
        win: () => eq('(x + 3)^2', 'x^2 + 6x + 9') + ', not ' + mx('x^2 + 9') + '. The two strips are like terms, so ' + mx('3x + 3x = 6x') + '.',
        won() { bl.mark('good'); bl.lock(); p1.live.innerHTML = mx('x^2 + 3x + 3x + 9') + ' ' + mx('= x^2 + 6x + 9'); },
        solve() { bl.set([6, 9]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    let solved = false, bl = null;
    const am = makeArea(stage, squareOpt(3, 9));
    const live = h('<div class="live"></div>');
    stage.append(live);
    function draw() {
      const v = bl ? bl.vals() : [NaN, NaN, NaN];
      const t = (n, x) => isNaN(n) ? '?' : mx(signed(n) + x);
      am.draw(square(3, solved ? [[mx('x^2'), mx('3x')], [mx('3x'), '9']] : [[mx('x^2'), t(v[0], 'x')], [t(v[1], 'x'), t(v[2], '')]]));
    }
    bl = makeBlanks(ctl, '<span class="sp-b">Right strip ' + mx('{}x') + '</span><span class="sp-b">Bottom strip ' + mx('{}x') + '</span><span class="sp-b">Corner {}</span>', ctx, () => draw());
    draw();
    return {
      check() {
        const [r, b, k] = bl.vals();
        if (isNaN(r) || isNaN(b) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
        if (r === 3 && b === 3 && k === 9) return true;
        bl.mark('bad');
        if (r !== 3) return 'The right strip is 3 long and ' + mx('x') + ' tall, so its area is ' + mx('3 × x') + '. How many ' + mx('x') + ' is that?';
        if (b !== 3) return 'The right strip is correct. The bottom strip is ' + mx('x') + ' long and 3 tall, so its area is ' + mx('x × 3') + '. How many ' + mx('x') + ' is that?';
        if (k === 6) return '6 is 3 + 3. The corner is 3 long and 3 tall, so multiply.';
        return 'The strips are right. The yellow corner is 3 long and 3 tall. Count its squares.';
      },
      win: () => 'Four parts: ' + mx('x^2') + ', ' + mx('3x') + ', ' + mx('3x') + ' and 9. Because it is a square, the two strips are the same size.',
      won() { solved = true; draw(); bl.mark('good'); bl.lock(); live.innerHTML = '<span class="lab">Whole area</span>' + mx('x^2 + 3x + 3x + 9'); },
      solve() { bl.set([3, 3, 9]); },
      recap: () => 'Four parts: ' + mx('x^2') + ', ' + mx('3x') + ', ' + mx('3x') + ' and 9',
      live
    };
  }
},

/* 3 */ {
  prompt: 'Kai says ' + eq('(x + 3)^2', 'x^2 + 9') + '. What is missing from Kai’s answer?',
  sub: 'Kai squared the ' + mx('x') + ', then squared the 3.',
  why: () => whyBox(stillArea(squareOpt(3, 7), square(3, [[HL(mx('x^2')), mx('3x')], [mx('3x'), HL('9')]])), [
    'Kai’s ' + mx('x^2') + ' and 9 are the blue square and the corner (outlined). The two strips of ' + mx('3x') + ' are part of the square too.',
    'When ' + mx('x = 5') + ': ' + mx('25 + 15 + 15 + 9 = 64') + ', the same as 8 × 8. Without the strips Kai gets only 34.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, squareOpt(3, 9));
    const miss = { area: '', cls: 'sp-miss' };
    const draw = shown => am.draw(square(3, [[HL(mx('x^2')), shown ? mx('3x') : miss], [shown ? mx('3x') : miss, HL('9')]]));
    draw(false);
    stage.append(h('<div class="live"><span class="lab">When ' + mx('x = 5') + '</span>Square: ' + mx('8 × 8 = 64') + '<small>Kai: ' + mx('25 + 9 = 34') + '</small></div>'));
    const bl = makeBlanks(ctl, '<span class="sp-b">Missing from Kai’s answer: ' + mx('{}x') + '</span>', ctx);
    return {
      check() {
        const v = bl.vals()[0];
        if (isNaN(v)) { bl.mark('bad'); return 'Type a whole number in the box.'; }
        if (v === 6) return true;
        bl.mark('bad');
        if (v === 3) return 'That is one of the strips. Kai left out both of them. Add their areas.';
        if (v === 9) return '9 is the corner, 3 × 3, and Kai already has that. Look at the two parts with no label.';
        if (v === 30) return 'Kai is 30 short when ' + mx('x = 5') + '. How many lots of ' + mx('x') + ' is that?';
        if (v === 0) return 'Test it: when ' + mx('x = 5') + ' the square is 64, but Kai gets 34. Something is missing.';
        return 'Two parts have no label. One is 3 long and ' + mx('x') + ' tall, the other is ' + mx('x') + ' long and 3 tall. Add their areas.';
      },
      win: () => 'Kai left out the two strips, ' + mx('3x + 3x = 6x') + '. Squaring each term finds two of the four parts, so ' + mx('(x + 3)^2') + ' is never just ' + mx('x^2 + 9') + '.',
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([6]); }
    };
  }
},

/* 4 */ {
  bridge: true,
  prompt: 'Squaring a bracket gives the two squares <b>and two equal strips</b>: ' + eq('(x + a)^2', 'x^2 + 2ax + a^2') + '. An expansion like this is called a <b>perfect square</b>.',
  show(stage) {
    bridgeArea(stage, squareOpt(3, 8), square(3, [[mx('x^2'), mx('3x')], [mx('3x'), '9']]),
      mx('(x + 3)^2') + ' ' + mx('= x^2 + 2 × 3x + 3^2'));
  }
},

/* 5 */ {
  prompt: 'Expand ' + mx('(x + 5)^2') + '.',
  sub: 'Find the four parts, then join the like terms.',
  why: () => whyBox(stillArea(squareOpt(5, 8, 6), square(5, [[mx('x^2'), mx('5x')], [mx('5x'), '25']], 6)), [
    'Four parts: ' + mx('x × x = x^2') + ', two strips of ' + mx('5 × x = 5x') + ', and the corner ' + mx('5 × 5 = 25') + '.',
    mx('5x + 5x = 10x') + ', so the area is ' + mx('x^2 + 10x + 25') + '. Check with ' + mx('x = 10') + ': ' + mx('15 × 15 = 225') + ' and ' + mx('100 + 100 + 25 = 225') + '.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, squareOpt(5, 10, 6));
    const draw = shown => am.draw(square(5, shown ? [[mx('x^2'), mx('5x')], [mx('5x'), '25']] : Q4, 6));
    draw(false);
    const bl = makeBlanks(ctl, mx('(x + 5)^2') + ' ' + mx('= x^2 + {}x + {}'), ctx);
    return {
      check() {
        const [c, k] = bl.vals();
        if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
        if (c === 10 && k === 25) return true;
        bl.mark('bad');
        return fbSq(5, c, k);
      },
      win: () => eq('(x + 5)^2', 'x^2 + 10x + 25') + '. Two strips of ' + mx('5x') + ' make ' + mx('10x') + ', and the corner is 5 × 5 = 25.',
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([10, 25]); }
    };
  }
},

/* 6 */ {
  prompt: 'Find the missing number.',
  sub: 'The grid shows the four parts of a perfect square. It is not drawn to scale.',
  why: () => whyBox(stillArea(GRID(7), grid('7', '7', [[mx('x^2'), mx('7x')], [mx('7x'), '49']])), [
    'The two strips are equal and add to ' + mx('14x') + ', so each one is ' + mx('7x') + ': the missing number is 7.',
    'The corner agrees: 7 × 7 = 49.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, GRID(9));
    const draw = shown => am.draw(grid(shown ? '7' : '?', shown ? '7' : '?', [[mx('x^2'), shown ? mx('7x') : '?'], [shown ? mx('7x') : '?', '49']]));
    draw(false);
    const bl = makeBlanks(ctl, mx('(x + {})^2') + ' ' + mx('= x^2 + 14x + 49'), ctx);
    return {
      check() {
        const v = bl.vals()[0];
        if (isNaN(v)) { bl.mark('bad'); return 'Type a whole number in the box.'; }
        if (v === 7) return true;
        bl.mark('bad');
        if (v === 14) return '14 is the whole middle term. It is made of two equal strips, so each strip is half of ' + mx('14x') + '.';
        if (v === 49) return '49 is the corner. The corner is the missing number times itself.';
        if (v === 28) return '28 is 14 doubled. The two equal strips add to ' + mx('14x') + ', so halve it.';
        if (v === 2) return 'The 2 says there are two strips. The missing number is the width of each strip.';
        if (v < 0) return 'A negative number would make the two strips negative. The middle term here is ' + mx('+14x') + '.';
        return 'Use both clues. The two equal strips add to ' + mx('14x') + ', and the corner, 49, is the missing number times itself.';
      },
      win: () => eq('(x + 7)^2', 'x^2 + 14x + 49') + '. Half of 14 is 7, and 7 × 7 = 49. Both clues agree, which is what makes it a perfect square.',
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([7]); }
    };
  }
},

/* 7 */ {
  prompt: 'Expand ' + mx('(x − 4)^2') + '.',
  sub: mx('(x − 4)^2') + ' means ' + mx('(x − 4)(x − 4)') + '. The grid is a multiplication table, not drawn to scale. A box can hold a negative number.',
  why: () => whyBox(stillArea(GRID(7), grid(-4, -4, [[mx('x^2'), mx('−4x')], [mx('−4x'), '+16']])), [
    'Four products: ' + mx('x^2') + ', ' + mx('−4x') + ', ' + mx('−4x') + ' and ' + mx('−4 × −4 = +16') + '. A negative times a negative is positive.',
    'Check with ' + mx('x = 10') + ': ' + mx('6 × 6 = 36') + ' and ' + mx('100 − 80 + 16 = 36') + '.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, GRID(8.5));
    const draw = shown => am.draw(grid(-4, -4, shown ? [[mx('x^2'), mx('−4x')], [mx('−4x'), '+16']] : [[mx('x^2'), '?'], ['?', '?']]));
    draw(false);
    const bl = makeBlanks(ctl, mx('(x − 4)^2') + ' ' + mx('= x^2 + {}x + {}'), ctx);
    const X = mx('x'), two = mx('−4x') + ' and ' + mx('−4x');
    return {
      check() {
        const [c, k] = bl.vals();
        if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box. Use a minus sign for a negative.'; }
        if (c === -8 && k === 16) return true;
        bl.mark('bad');
        if (c === 0 && k === -16) return 'That is ' + mx('x^2 − 16') + ', with no ' + X + ' term. Squaring each term misses the two products ' + mx('−4 × x') + ' and ' + mx('x × −4') + '. Check the sign of −4 × −4 as well.';
        if (c === 0) return 'That has no ' + X + ' term. Squaring each term misses two products: ' + mx('−4 × x') + ' and ' + mx('x × −4') + '.';
        if (c === -8 && k === -16) return 'The ' + mx('−8x') + ' is right. The corner is −4 × −4. What is the sign of a negative times a negative?';
        if (c === -8 && Math.abs(k) === 8) return 'The ' + mx('−8x') + ' is right. The corner is −4 × −4, not −4 × 2.';
        if (c === -8) return 'The ' + mx('−8x') + ' is right. The last number is the product −4 × −4.';
        if (c === 8) return 'Check the sign. The two ' + X + ' products are ' + two + ': both are negative.';
        if (c === -4) return 'That is one of the ' + X + ' products. There are two, ' + two + ': add them.';
        if (Math.abs(c) === 16) return 'The middle term comes from adding ' + two + ', not from multiplying 4 by 4.';
        if (k === 16) return 'The 16 at the end is right. For the middle, add ' + two + ', keeping their signs.';
        return 'Fill in the grid first: ' + mx('−4 × x') + ', ' + mx('x × −4') + ' and −4 × −4. Then add the two ' + X + ' products.';
      },
      win: () => eq('(x − 4)^2', 'x^2 − 8x + 16') + '. The products ' + two + ' join to make ' + mx('−8x') + '. The corner is −4 × −4 = +16, so the last term of a perfect square is never negative.',
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([-8, 16]); }
    };
  }
},

/* 8 */ {
  prompt: 'Work out ' + mx('29^2') + ' in your head.',
  sub: '29 is 30 − 1, so ' + mx('29^2 = (30 − 1)^2') + '.',
  why: () => whyBox(stillArea(GRID(7), numGrid(30, -1, -1, [['900', '−30'], ['−30', '+1']])), [
    'Four products: ' + mx('30 × 30 = 900') + ', ' + mx('30 × −1 = −30') + ' twice, and ' + mx('−1 × −1 = +1') + '.',
    mx('900 − 30 − 30 + 1 = 841') + '. It is the perfect square pattern with 30 in place of ' + mx('x') + '.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, GRID(8.5));
    const draw = shown => am.draw(numGrid(30, -1, -1, shown ? [['900', '−30'], ['−30', '+1']] : Q4));
    draw(false);
    const ans = makeAnswer(ctl, mx('29^2') + ' =', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 841) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 899) return 'That is 900 − 1: only two of the four products. The product 30 × −1 appears twice in the grid, and the corner is −1 × −1.';
        if (v === 901) return 'That is 900 + 1, with no middle products. The product 30 × −1 appears twice in the grid.';
        if (v === 961) return 'That is ' + mx('31^2') + '. The two middle products are 30 × −1, so they are taken away, not added.';
        if (v === 839) return 'Nearly. Check the corner: −1 × −1 is not negative.';
        if (v === 871 || v === 869) return 'You took away 30 once. The product 30 × −1 appears twice in the grid.';
        if (v === 840) return 'That is 900 − 60. The corner, −1 × −1, still needs to be included.';
        if (v === 58) return '58 is 29 × 2. Squaring means 29 × 29.';
        return 'Fill in the grid: 30 × 30, then 30 × −1 twice, then −1 × −1. Add the four products.';
      },
      win: () => mx('29^2 = 900 − 60 + 1 = 841') + '. The two products of −30 make −60, and the corner is +1.',
      won() { ans.mark('good'); ans.lock(); draw(true); },
      solve() { ans.set(841); }
    };
  }
},

/* 9 */ {
  prompt: 'Find the three missing products for ' + mx('(x + 4)(x − 4)') + '.',
  sub: 'One bracket adds 4 and the other subtracts 4. A box can hold a negative number.',
  why: () => whyBox(stillArea(GRID(7), grid(4, -4, [[mx('x^2'), mx('+4x')], [mx('−4x'), '−16']])), [
    'Top right: ' + mx('+4 × x = +4x') + '. Bottom left: ' + mx('x × −4 = −4x') + '.',
    'Corner: ' + mx('+4 × −4 = −16') + '. A positive times a negative is negative.'
  ]),
  then: {
    prompt: 'Add the four products. What is ' + mx('(x + 4)(x − 4)') + ' without brackets?',
    reset: false,
    why: () => whyBox(stillArea(GRID(7), grid(4, -4, [[HL(mx('x^2')), mx('+4x')], [mx('−4x'), HL('−16')]])), [
      mx('+4x') + ' and ' + mx('−4x') + ' are opposites, so together they make zero. Only ' + mx('x^2') + ' and −16 (outlined) are left.',
      'Check with ' + mx('x = 10') + ': ' + mx('14 × 6 = 84') + ' and ' + mx('100 − 16 = 84') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ch = makeChoices(ctl, [mx('x^2 + 8x − 16'), mx('x^2 + 16'), mx('x^2 − 16'), mx('x^2 − 8x − 16')], ctx);
      const why = [
        mx('+4x') + ' and ' + mx('−4x') + ' have opposite signs. Start with 4 lots of ' + mx('x') + ' and take 4 lots away: what is left?',
        'The corner is +4 × −4. Look at the sign of the last product in your grid.',
        '',
        'Only one of the two ' + mx('x') + ' products is negative. Start with 4 lots of ' + mx('x') + ' and take 4 lots away: what is left?'
      ];
      return {
        check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
        win: () => eq('(x + 4)(x − 4)', 'x^2 − 16') + '. The middle terms ' + mx('+4x') + ' and ' + mx('−4x') + ' cancel, so only two terms are left.',
        won() { ch.mark(2, 'good'); ch.lock(); p1.live.innerHTML = mx('x^2 + 4x − 4x − 16') + ' ' + mx('= x^2 − 16'); },
        solve() { ch.set([2]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    let solved = false, bl = null;
    const am = makeArea(stage, GRID(8));
    const live = h('<div class="live"></div>');
    stage.append(live);
    function draw() {
      const v = bl ? bl.vals() : [NaN, NaN, NaN];
      const t = (n, x) => isNaN(n) ? '?' : mx(signed(n) + x);
      am.draw(grid(4, -4, solved ? [[mx('x^2'), mx('+4x')], [mx('−4x'), '−16']] : [[mx('x^2'), t(v[0], 'x')], [t(v[1], 'x'), t(v[2], '')]]));
    }
    bl = makeBlanks(ctl, '<span class="sp-b">Top right ' + mx('{}x') + '</span><span class="sp-b">Bottom left ' + mx('{}x') + '</span><span class="sp-b">Corner {}</span>', ctx, () => draw());
    draw();
    return {
      check() {
        const [r, b, k] = bl.vals();
        if (isNaN(r) || isNaN(b) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box. Use a minus sign for a negative.'; }
        if (r === 4 && b === -4 && k === -16) return true;
        bl.mark('bad');
        if (r === -4 && b === 4) return 'The two are swapped. The top right box is ' + mx('+4 × x') + '. The bottom left box is ' + mx('x × −4') + '.';
        if (r !== 4) return 'The top right box is ' + mx('+4 × x') + '. How many ' + mx('x') + ' is that, and is it positive or negative?';
        if (b === 4) return 'The top right box is correct. The bottom left box is ' + mx('x × −4') + ': check its sign.';
        if (b !== -4) return 'The top right box is correct. The bottom left box is ' + mx('x × −4') + '. How many ' + mx('x') + ' is that?';
        if (k === 16) return 'The corner is +4 × −4. A positive times a negative is not positive.';
        if (k === 0 || Math.abs(k) === 8) return 'The corner is a product, +4 × −4, not a sum.';
        return 'The two ' + mx('x') + ' products are right. The corner is +4 × −4.';
      },
      win: () => 'Four products: ' + mx('x^2') + ', ' + mx('+4x') + ', ' + mx('−4x') + ' and −16. The two ' + mx('x') + ' products are the same size with opposite signs.',
      won() { solved = true; draw(); bl.mark('good'); bl.lock(); live.innerHTML = '<span class="lab">Four products</span>' + mx('x^2 + 4x − 4x − 16'); },
      solve() { bl.set([4, -4, -16]); },
      recap: () => 'Four products: ' + mx('x^2') + ', ' + mx('+4x') + ', ' + mx('−4x') + ' and −16',
      live
    };
  }
},

/* 10 */ {
  bridge: true,
  prompt: 'When one bracket adds a number and the other subtracts it, the middle terms cancel: ' + eq('(x + a)(x − a)', 'x^2 − a^2') + '. This is called the <b>difference of two squares</b>.',
  show(stage) {
    bridgeArea(stage, GRID(8), grid(4, -4, [[HL(mx('x^2')), mx('+4x')], [mx('−4x'), HL('−16')]]),
      mx('(x + 4)(x − 4)') + ' ' + mx('= x^2 − 4^2'));
  }
},

/* 11 */ {
  prompt: 'Work out ' + mx('19 × 21') + ' in your head.',
  sub: '19 is 20 − 1 and 21 is 20 + 1.',
  why: () => whyBox(stillArea(GRID(7), numGrid(20, 1, -1, [['400', '+20'], ['−20', '−1']])), [
    'Four products: ' + mx('20 × 20 = 400') + ', ' + mx('+1 × 20 = +20') + ', ' + mx('20 × −1 = −20') + ' and ' + mx('+1 × −1 = −1') + '.',
    'The +20 and −20 cancel, leaving ' + mx('20^2 − 1^2 = 400 − 1 = 399') + '.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, GRID(8.5));
    const draw = shown => am.draw(numGrid(20, 1, -1, shown ? [['400', '+20'], ['−20', '−1']] : Q4));
    draw(false);
    const ans = makeAnswer(ctl, mx('19 × 21') + ' =', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 399) return true;
        ans.mark('bad');
        if (isNaN(v)) return DIGITS;
        if (v === 401) return 'That is 400 + 1. The corner is +1 × −1: check its sign.';
        if (v === 400) return 'That is 20 × 20. The middle products cancel, but the corner, +1 × −1, is still there.';
        if (v === 441) return 'That is ' + mx('21^2') + '. Here one bracket subtracts 1, so the two middle products do not have the same sign.';
        if (v === 361) return 'That is ' + mx('19^2') + '. Here one bracket adds 1, so the two middle products do not have the same sign.';
        if ([359, 379, 419, 439].includes(v)) return 'The two middle products are +1 × 20 and 20 × −1. They have opposite signs, so what do they add to?';
        if (v === 40) return '40 is 19 + 21. The question multiplies them.';
        return 'Fill in the grid: 20 × 20, then +1 × 20, then 20 × −1, then +1 × −1. Add the four products.';
      },
      win: () => mx('19 × 21 = 20^2 − 1^2 = 399') + '. The +20 and −20 cancel, so it is one less than ' + mx('20^2') + '.',
      won() { ans.mark('good'); ans.lock(); draw(true); },
      solve() { ans.set(399); }
    };
  }
},

/* 12 */ {
  prompt: 'Sort each expression: perfect square, difference of two squares, or neither.',
  sub: 'Drag each card into a box, or tap it and then tap a box.',
  why: () => whyBox(stillArea(squareOpt(3, 5.5), square(3, [[mx('x^2'), SM(mx('3x'))], [SM(mx('3x')), SM('9')]])) +
      stillArea(GRID(5.5), grid(5, -5, [[mx('x^2'), SM(mx('+5x'))], [SM(mx('−5x')), SM('−25')]])), [
    'Perfect squares have two equal middle products: ' + eq('(x + 3)^2', 'x^2 + 6x + 9') + ' and ' + eq('(x − 5)^2', 'x^2 − 10x + 25') + '. In ' + eq('(x + 5)(x − 5)', 'x^2 − 25') + ' they cancel.',
    mx('x^2 + 25') + ' has a plus and no middle term, so it is neither. ' + mx('x^2 + 5x + 6') + ' ends in 6, which is not a square number.'
  ]),
  build: sorter({
    items: [
      { e: 'x^2 + 6x + 9', say: 'x squared plus 6 x plus 9', bin: 'ps', why: 'Look at ' + mx('x^2 + 6x + 9') + ': 9 is 3 × 3. What do two strips of ' + mx('3x') + ' add to?' },
      { e: 'x^2 − 25', say: 'x squared minus 25', bin: 'ds', why: mx('x^2 − 25') + ' has no ' + mx('x') + ' term, and 25 is 5 × 5. Which pair of brackets makes the middle terms cancel?' },
      { e: 'x^2 + 25', say: 'x squared plus 25', bin: 'no', why: mx('x^2 + 25') + ' has no middle term, but ' + mx('(x + 5)^2') + ' has two strips of ' + mx('5x') + '. And ' + mx('(x + 5)(x − 5)') + ' ends in +5 × −5: what sign is that?' },
      { e: 'x^2 − 10x + 25', say: 'x squared minus 10 x plus 25', bin: 'ps', why: 'In ' + mx('x^2 − 10x + 25') + ', 25 is −5 × −5. What do ' + mx('−5x') + ' and ' + mx('−5x') + ' add to?' },
      { e: 'x^2 + 5x + 6', say: 'x squared plus 5 x plus 6', bin: 'no', why: 'Look at the last number in ' + mx('x^2 + 5x + 6') + '. Both special products end in a square number, such as 4, 9 or 25.' }
    ],
    bins: [['ps', 'Perfect square'], ['ds', 'Difference of two squares'], ['no', 'Neither']],
    win: () => eq('x^2 + 6x + 9', '(x + 3)^2') + ' and ' + eq('x^2 − 10x + 25', '(x − 5)^2') + '. ' + eq('x^2 − 25', '(x + 5)(x − 5)') + '. ' + mx('x^2 + 25') + ' looks special but is neither: no pair of matching brackets makes it.'
  })
},

/* 13 */ {
  prompt: 'No diagram this time. Expand ' + mx('(x − 7)(x + 7)') + '.',
  sub: 'A box can hold 0 or a negative number.',
  why: () => whyBox(stillArea(GRID(7), grid(-7, 7, [[mx('x^2'), mx('−7x')], [mx('+7x'), '−49']])), [
    'Four products: ' + mx('x^2') + ', ' + mx('−7x') + ', ' + mx('+7x') + ' and ' + mx('−7 × 7 = −49') + '.',
    mx('−7x + 7x') + ' is zero, so ' + eq('(x − 7)(x + 7)', 'x^2 − 49') + ': a difference of two squares.'
  ]),
  then: {
    prompt: 'Use your expansion to work out ' + mx('93 × 107') + '.',
    sub: '93 is 100 − 7 and 107 is 100 + 7.',
    reset: false,
    why: () => whyBox(stillArea(GRID(7), numGrid(100, -7, 7, [[SM('10000'), '−700'], ['+700', '−49']])), [
      mx('(100 − 7)(100 + 7)') + ': the products −700 and +700 cancel.',
      'That leaves ' + mx('100^2 − 7^2 = 10000 − 49 = 9951') + '.'
    ]),
    build(stage, ctl, ctx) {
      const ans = makeAnswer(ctl, mx('93 × 107') + ' =', ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 9951) return true;
          ans.mark('bad');
          if (isNaN(v)) return DIGITS;
          if (v === 10049) return 'That is ' + mx('100^2') + ' plus 49. In ' + mx('x^2 − 49') + ' the 49 is taken away.';
          if (v === 9986) return 'You took away 14, which is 7 + 7. The pattern takes away 7 × 7.';
          if (v === 10000) return 'That is ' + mx('100^2') + '. The −49 still needs to be included.';
          if (v === 951 || v === 151) return 'Check ' + mx('100^2') + ': it is 100 × 100, which is ten thousand.';
          if (v === 200) return '200 is 93 + 107. The question multiplies them.';
          if (v === 9949 || v === 9961 || v === 9851 || v === 9941) return 'The method looks right. Check the subtraction: ten thousand take away 49.';
          return 'Put 100 in place of ' + mx('x') + ' in ' + mx('x^2 − 49') + ': work out 100 × 100, then take away 49.';
        },
        win: () => mx('93 × 107 = 100^2 − 7^2') + ' ' + mx('= 9951') + '. The same pattern as ' + mx('(x − 7)(x + 7)') + ', with 100 in place of ' + mx('x') + '.',
        won() { ans.mark('good'); ans.lock(); },
        solve() { ans.set(9951); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, mx('(x − 7)(x + 7)') + ' ' + mx('= x^2 + {}x + {}'), ctx);
    const X = mx('x'), two = mx('−7x') + ' and ' + mx('+7x');
    return {
      check() {
        const [c, k] = bl.vals();
        if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box. Use a minus sign for a negative.'; }
        if (c === 0 && k === -49) return true;
        bl.mark('bad');
        if (c === 0 && k === 49) return 'No ' + X + ' term is right. The last term is −7 × 7: check its sign.';
        if (c === 0) return 'No ' + X + ' term is right. The last term is the product −7 × 7.';
        if (c === -14 && k === 49) return 'That would be ' + mx('(x − 7)^2') + '. Here the brackets are different: the two ' + X + ' products are ' + two + '.';
        if (Math.abs(c) === 14) return 'The two ' + X + ' products are ' + two + '. They have opposite signs, so they do not make ' + mx('14x') + '.';
        if (Math.abs(c) === 7) return 'That is one of the ' + X + ' products. There are two, ' + two + ': add them.';
        if (k === -49) return 'The −49 is right. For the middle, add ' + two + '.';
        return 'Find all four products: ' + mx('x × x') + ', ' + mx('x × 7') + ', ' + mx('−7 × x') + ' and −7 × 7. Then join the like terms.';
      },
      win: () => eq('(x − 7)(x + 7)', 'x^2 − 49') + '. The products ' + two + ' cancel, leaving a difference of two squares.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([0, -49]); },
      recap: () => eq('(x − 7)(x + 7)', 'x^2 − 49')
    };
  }
},

/* 14 */ {
  prompt: 'Three students expand ' + mx('(x − 6)^2') + '. Which answer is right?',
  sub: 'You can test an answer with ' + mx('x = 10') + ': the square is 4 × 4.',
  why: () => whyBox(stillArea(GRID(7), grid(-6, -6, [[mx('x^2'), mx('−6x')], [mx('−6x'), '+36']])), [
    'Four products: ' + mx('x^2') + ', ' + mx('−6x') + ', ' + mx('−6x') + ' and ' + mx('−6 × −6 = +36') + '.',
    'With ' + mx('x = 10') + ' the square is 16. ' + mx('100 − 120 + 36 = 16') + ' matches, but ' + mx('100 − 36 = 64') + ' and ' + mx('100 + 36 = 136') + ' do not.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('x^2 − 36'), mx('x^2 + 36'), mx('x^2 − 12x + 36')], ctx);
    const why = [
      mx('x^2 − 36') + ' is a difference of two squares, which comes from ' + mx('(x + 6)(x − 6)') + '. Here both brackets are ' + mx('(x − 6)') + ', so the middle products do not cancel. With ' + mx('x = 10') + ' it gives 64, not 16.',
      mx('x^2 + 36') + ' squares each term and leaves out the two middle products, ' + mx('−6 × x') + ' and ' + mx('x × −6') + '. With ' + mx('x = 10') + ' it gives 136, not 16.',
      ''
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => eq('(x − 6)^2', 'x^2 − 12x + 36') + '. Two products of ' + mx('−6x') + ' make ' + mx('−12x') + ', and −6 × −6 = +36. The other two answers have no middle term.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students explain how to expand ' + mx('(x + 4)^2') + '. Who is right?',
  why: () => whyBox(stillArea(squareOpt(4, 7), square(4, [[HL(mx('x^2')), mx('4x')], [mx('4x'), HL('16')]])), [
    'Mia counted the blue square and the corner (outlined). Lena added one strip. The square has two strips of ' + mx('4x') + '.',
    'Check with ' + mx('x = 10') + ': ' + mx('14 × 14 = 196') + ' and ' + mx('100 + 80 + 16 = 196') + '.'
  ]),
  sub: 'Choose Agree or Disagree for each one.',
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const TEST = ' with ' + mx('x = 10') + '. Is it 14 × 14 = 196?';
    const claims = [
      { who: 'Mia', say: '“' + mx('x^2 + 16') + '. Square the ' + mx('x') + ', then square the 4.”', agree: false, hint: 'Test Mia’s answer' + TEST, why: 'Mia has the blue square and the corner. The two strips of ' + mx('4x') + ' are missing: when ' + mx('x = 10') + ' she gets 116, not 196.' },
      { who: 'Tom', say: '“' + mx('x^2 + 8x + 16') + '. It means ' + mx('(x + 4)(x + 4)') + ', so there are four products.”', agree: true, hint: 'Test Tom’s answer' + TEST, why: 'Four products: ' + mx('x^2') + ', ' + mx('4x') + ', ' + mx('4x') + ' and 16. The two equal strips join to make ' + mx('8x') + '.' },
      { who: 'Lena', say: '“' + mx('x^2 + 4x + 16') + '. Square both terms and put ' + mx('4x') + ' in the middle.”', agree: false, hint: 'Test Lena’s answer' + TEST, why: 'Lena counted one strip. There are two, ' + mx('4x + 4x = 8x') + ': when ' + mx('x = 10') + ' she gets 156, not 196.' }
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
      win: () => 'Tom has it. Mia squared each term, so both strips are missing. Lena counted only one strip. ' + eq('(x + 4)^2', 'x^2 + 8x + 16') + '.',
      won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good', c.why); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  }
}
];

const SECTIONS = [[0, 'A square'], [4, 'Perfect squares'], [8, 'Difference of two squares'], [11, 'Tell them apart'], [14, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Squaring a bracket gives four parts, not two.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  // Small four-part squares: 'quad' all four parts, 'miss' the two strips that get forgotten, 'gone' the two that cancel.
  const mini = t => '<svg class="mini" viewBox="0 0 40 40" aria-hidden="true">' +
    '<rect class="v" x="2" y="2" width="24" height="24"/><rect class="v" x="26" y="2" width="12" height="24"/>' +
    '<rect class="v" x="2" y="26" width="24" height="12"/><rect class="n" x="26" y="26" width="12" height="12"/>' +
    '<path class="o" d="M26 2V38M2 26H38"/><rect class="o" x="2" y="2" width="36" height="36"/>' +
    (t === 'quad' ? '' : '<rect class="c" x="28.5" y="4.5" width="7" height="19"/><rect class="c" x="4.5" y="28.5" width="19" height="7"/>') + '</svg>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + mini('quad') + '</span><span>A perfect square: ' + mx('(x + a)^2') + ' ' + mx('= x^2 + 2ax + a^2') + '. Two squares and two equal strips.</span></li>' +
    '<li><span class="art">' + mini('miss') + '</span><span>Squaring each term misses the strips: ' + mx('(x + 3)^2') + ' is ' + mx('x^2 + 6x + 9') + ', not ' + mx('x^2 + 9') + '.</span></li>' +
    '<li><span class="art">' + mini('quad') + '</span><span>With a minus: ' + mx('(x − 4)^2') + ' ' + mx('= x^2 − 8x + 16') + '. The last term is positive, because −4 × −4 = +16.</span></li>' +
    '<li><span class="art">' + mini('gone') + '</span><span>Difference of two squares: ' + mx('(x + a)(x − a)') + ' ' + mx('= x^2 − a^2') + '. The middle terms cancel, so ' + mx('19 × 21 = 20^2 − 1 = 399') + '.</span></li></ul>'));
}
