/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "(x + 3)(x + 2) = x^2 + 5x + 6" -> maths markup. Every lower-case letter becomes a variable, so pass maths only, never words.
// ^2 becomes a raised 2.
function mx(s) {
  return '<span class="m">' + String(s).replace(/[a-z]/g, t => '<i class="v">' + t + '</i>').replace(/\^(\d)/g, '<sup>$1</sup>') + '</span>';
}
// A long equation in two pieces, so it can wrap at the equals sign on a phone.
const eq = (l, r) => mx(l) + ' ' + mx('= ' + r);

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
// A rectangle drawn to scale. One row: height a, length cut into parts (as in a(b + c)). Two rows: give each part a y and
// a height (ht) and list the side lengths in spec.rows, which makes the four-part model for (x + a)(x + b); see quad().
// Drag the bottom edge (a), the split line (p) or the right edge (q), or tap the ruler beside them (one-row models only).
// Blue parts have a side of length x, yellow parts are known numbers.
// spec: { a, aLab, total, parts: [{ x, len, y, ht, kind, area, cls }], top: [{ x, len, lab }], rows: [{ y, len, lab }], bot, ticks, split, qFrom, grid }
function makeArea(host, o) {
  const drag = o.drag || {};
  const node = h('<div class="am" style="--ml:' + o.maxLen + ';--ma:' + o.maxA + ';--ah:' + (o.h || 6.5) + 'rem">' +
    '<div class="am-top"></div><div class="am-side"></div><div class="am-rect"><div class="am-parts" role="img"></div></div><div class="am-bot"></div></div>');
  const top = $('.am-top', node), side = $('.am-side', node), rect = $('.am-rect', node), partsEl = $('.am-parts', node), bot = $('.am-bot', node);
  const NAMES = { a: 'Height', p: 'Split line', q: 'Right edge' };
  const handles = {};
  let spec = null, locked = false;
  const val = k => k === 'a' ? spec.a : k === 'p' ? spec.split : spec.total - spec.qFrom;
  function set(k, v) {
    if (locked) return;
    v = Math.max(drag[k][0], Math.min(drag[k][1], Math.round(v)));
    if (v !== val(k)) o.onDrag(k, v);
  }
  function at(k, ev) {
    const r = rect.getBoundingClientRect(), u = r.width / spec.total;
    set(k, k === 'a' ? (ev.clientY - r.top) / u : (ev.clientX - r.left) / u - (k === 'q' ? spec.qFrom : 0));
  }
  function start(k, el, e, jump) {
    if (locked || !spec || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    const move = ev => at(k, ev);
    const end = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    if (jump) at(k, e);                    // a tap on the ruler moves the edge straight there
  }
  Object.keys(drag).forEach(k => {
    const b = h('<button type="button" class="am-h am-h-' + k + '" role="slider" aria-label="' + ((o.names && o.names[k]) || NAMES[k]) + '" aria-valuemin="' + drag[k][0] + '" aria-valuemax="' + drag[k][1] + '"></button>');
    b.addEventListener('pointerdown', e => start(k, b, e, false));
    b.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: k === 'a' ? -1 : 1, ArrowDown: k === 'a' ? 1 : -1 }[e.key];
      if (d && spec) { e.preventDefault(); set(k, val(k) + d); }
    });
    rect.append(b);
    handles[k] = b;
  });
  if (drag.a) { side.classList.add('track'); side.addEventListener('pointerdown', e => start('a', side, e, true)); }
  const hk = drag.p ? 'p' : drag.q ? 'q' : null;
  if (hk) { top.classList.add('track'); top.addEventListener('pointerdown', e => start(hk, top, e, true)); }
  host.append(node);
  const U = n => 'calc(var(--u) * ' + n + ')';
  const pos = (x, len) => 'left:' + U(x) + ';width:' + U(len);
  const lens = list => (list || []).map(t => '<span class="am-len" style="' + pos(t.x, t.len) + '">' + t.lab + '</span>').join('');
  const plain = s => String(s == null ? '' : s).replace(/<sup>2<\/sup>/g, ' squared').replace(/<[^>]*>/g, '');
  return {
    draw(s) {
      spec = s;
      rect.style.width = U(s.total);
      rect.style.height = U(s.a);
      partsEl.innerHTML = s.parts.map(p => {
          const two = p.y != null;
          return '<div class="am-part ' + p.kind + (p.kind === 'var' && s.grid === false ? ' plain' : '') +
            (two ? ' eb-2d' + (p.x > 0 ? ' eb-l' : '') + (p.y > 0 ? ' eb-t' : '') : '') + (p.cls ? ' ' + p.cls : '') +
            '" style="' + pos(p.x, p.len) + (two ? ';top:' + U(p.y) + ';bottom:auto;height:' + U(p.ht) : '') + '">' +
            (p.hl ? '<div class="am-hl" style="height:' + U(p.hl) + '">' + (p.hlLab || '') + '</div>' : '') +
            '<span class="am-lab">' + (p.area == null ? '' : p.area) + '</span></div>';
        }).join('') +
        (s.ticks || []).map(t => '<div class="am-tick" style="left:' + U(t) + '"></div>').join('');
      top.innerHTML = lens(s.top);
      bot.innerHTML = lens(s.bot);
      side.innerHTML = s.rows
        ? s.rows.map(r => '<span class="am-len" style="top:' + U(r.y) + ';height:' + U(r.len) + '">' + r.lab + '</span>').join('')
        : '<span class="am-len" style="height:' + U(s.a) + '">' + s.aLab + '</span>';
      if (handles.a) { handles.a.style.top = U(s.a); handles.a.setAttribute('aria-valuenow', s.a); }
      if (handles.p) { handles.p.style.left = U(s.split); handles.p.setAttribute('aria-valuenow', s.split); }
      if (handles.q) { handles.q.style.left = U(s.total); handles.q.setAttribute('aria-valuenow', s.total - s.qFrom); }
      partsEl.setAttribute('aria-label', 'Rectangle, ' + (s.rows ? s.rows.map(r => plain(r.lab)).join(' plus ') : plain(s.aLab)) + ' tall and ' +
        s.top.map(t => plain(t.lab)).join(' plus ') + ' long. Areas inside: ' + s.parts.map(p => plain(p.area) || 'not shown').join(', ') + '.');
    },
    lock() { locked = true; node.classList.add('locked'); }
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

// Feedback for a wrong x^2 + [c]x + [k] when expanding (x + a)(x + b) with a and b positive.
function fbPos(a, b, c, k) {
  const s = a + b, p = a * b, X = mx('x');
  if (c === 0) return 'That has no ' + X + ' term. Multiplying only the first terms and the last terms misses two of the four products: ' + mx(a + ' × x') + ' and ' + mx('x × ' + b) + '.';
  if (c === p && k === s) return 'Other way round. The two ' + X + ' products are added to make the middle term. The two numbers are multiplied to make the last term.';
  if (c === p) return 'The middle term comes from adding ' + mx(a + 'x') + ' and ' + mx(b + 'x') + ', not from multiplying ' + a + ' and ' + b + '.';
  if (c === s && k === s) return 'The ' + mx(s + 'x') + ' is right. The last term is ' + a + ' × ' + b + ', not ' + a + ' + ' + b + '.';
  if (c === s) return 'The ' + mx(s + 'x') + ' is right. The last term is the product of the two numbers, ' + a + ' × ' + b + '.';
  if (c === a || c === b) return 'That is one of the ' + X + ' products. There are two, ' + mx(a + 'x') + ' and ' + mx(b + 'x') + ': add them.';
  if (k === p) return 'The ' + p + ' is right. For the middle term, add the two ' + X + ' products: ' + mx(a + 'x + ' + b + 'x') + '.';
  return 'Find all four products: ' + mx('x × x') + ', ' + mx(a + ' × x') + ', ' + mx('x × ' + b) + ' and ' + a + ' × ' + b + '. Then join the two like terms.';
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

const HALL = areas => quad([{ len: 20, kind: 'num', lab: '20' }, { len: 3, kind: 'num', lab: '3' }],
                           [{ len: 10, kind: 'num', lab: '10' }, { len: 2, kind: 'num', lab: '2' }], areas);

const cards = [

/* 1 */ {
  prompt: 'A hall has 12 rows of 23 chairs. How many chairs is that?',
  sub: 'Splitting 23 into 20 + 3 and 12 into 10 + 2 turns one hard multiplication into four easy ones.',
  why: () => whyBox(stillArea({ maxLen: 23, maxA: 12, h: 9 }, HALL([[SM('200'), SM('30')], [SM('40'), SM('6')]])), [
    'Top parts: ' + mx('20 × 10 = 200') + ' and ' + mx('3 × 10 = 30') + '. Bottom parts: ' + mx('20 × 2 = 40') + ' and ' + mx('3 × 2 = 6') + '.',
    mx('200 + 30 + 40 + 6 = 276') + '. Each part of 23 multiplies each part of 12.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, { maxLen: 23, maxA: 12, h: 10 });
    const draw = shown => am.draw(HALL(shown ? [[SM('200'), SM('30')], [SM('40'), SM('6')]] : [['', ''], ['', '']]));
    draw(false);
    const ans = makeAnswer(ctl, 'Chairs altogether', ctx);
    const short = 'You are one part short. Check you have all four: 20 × 10, 3 × 10, 20 × 2 and 3 × 2.';
    return {
      check() {
        const v = ans.value();
        if (v === 276) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 206) return 'That is 20 × 10 plus 3 × 2: only two of the four parts. The parts 3 × 10 and 20 × 2 hold chairs too.';
        if (v === 230) return 'That is the top two parts, 23 × 10. The bottom two rows of chairs still need counting.';
        if (v === 240) return 'That is the left two parts, 20 × 12. The parts that are 3 wide still need counting.';
        if (v === 270 || v === 246 || v === 236 || v === 76) return short;
        if (v === 46) return 'That is the bottom two parts, 23 × 2. The top ten rows still need counting.';
        if (v === 35) return '23 + 12 adds the side lengths. Counting the chairs means multiplying.';
        return 'Find the four parts, 20 × 10, 3 × 10, 20 × 2 and 3 × 2, then add them.';
      },
      win: () => mx('23 × 12 = 276') + '. The four parts are ' + mx('200 + 30 + 40 + 6') + '. Each part of 23 multiplied each part of 12.',
      won() { ans.mark('good'); ans.lock(); draw(true); },
      solve() { ans.set(276); }
    };
  }
},

/* 2 */ {
  prompt: 'This rectangle is ' + mx('(x + 3)') + ' long and ' + mx('(x + 2)') + ' tall. Find the area of each part.',
  sub: 'The square is ' + mx('x') + ' by ' + mx('x') + ', so its area is ' + mx('x^2') + '. Work out the other three.',
  why: () => whyBox(stillArea(modelOpt(3, 2, 7), model(3, 2, [[mx('x^2'), mx('3x')], [mx('2x'), '6']])), [
    'Right strip: 3 long and ' + mx('x') + ' tall, so ' + mx('3 × x = 3x') + '. Bottom strip: ' + mx('x') + ' long and 2 tall, so ' + mx('2x') + '.',
    'Corner: 3 long and 2 tall, so it holds ' + mx('3 × 2 = 6') + ' squares.'
  ]),
  then: {
    prompt: 'Add the four parts. Write ' + mx('(x + 3)(x + 2)') + ' without brackets.',
    sub: 'Join the parts that are like terms.',
    reset: false,
    why: () => whyBox(stillArea(modelOpt(3, 2, 7), model(3, 2, [[mx('x^2'), mx('3x')], [mx('2x'), '6']])), [
      'The two strips are both lots of ' + mx('x') + ', so they join: ' + mx('3x + 2x = 5x') + '.',
      mx('x^2') + ' and 6 are not like terms with ' + mx('5x') + ', so three terms are left: ' + mx('x^2 + 5x + 6') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx('(x + 3)(x + 2)') + ' ' + mx('= x^2 + {}x + {}'), ctx);
      return {
        check() {
          const [c, k] = bl.vals();
          if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
          if (c === 5 && k === 6) return true;
          bl.mark('bad');
          return fbPos(3, 2, c, k);
        },
        win: () => eq('(x + 3)(x + 2)', 'x^2 + 5x + 6') + '. The two strips are like terms, so ' + mx('3x + 2x = 5x') + '. The square and the corner stay as they are.',
        won() { bl.mark('good'); bl.lock(); p1.live.innerHTML = mx('x^2 + 3x + 2x + 6') + ' ' + mx('= x^2 + 5x + 6'); },
        solve() { bl.set([5, 6]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    let solved = false;
    const am = makeArea(stage, modelOpt(3, 2, 9));
    const live = h('<div class="live"></div>');
    stage.append(live);
    const bl = makeBlanks(ctl, '<span class="eb-b">Right strip ' + mx('{}x') + '</span><span class="eb-b">Bottom strip ' + mx('{}x') + '</span><span class="eb-b">Corner {}</span>', ctx, () => draw());
    function draw() {
      const v = bl ? bl.vals() : [NaN, NaN, NaN];
      const t = (n, x) => isNaN(n) ? '?' : mx(n + x);
      am.draw(model(3, 2, solved ? [[mx('x^2'), mx('3x')], [mx('2x'), '6']] : [[mx('x^2'), t(v[0], 'x')], [t(v[1], 'x'), t(v[2], '')]]));
    }
    draw();
    return {
      check() {
        const [r, b, k] = bl.vals();
        if (isNaN(r) || isNaN(b) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
        if (r === 3 && b === 2 && k === 6) return true;
        bl.mark('bad');
        if (r === 2 && b === 3) return 'The two strips are swapped. The right strip is 3 long and ' + mx('x') + ' tall. The bottom strip is ' + mx('x') + ' long and 2 tall.';
        if (r !== 3) return 'The right strip is 3 long and ' + mx('x') + ' tall, so its area is ' + mx('3 × x') + '. How many ' + mx('x') + ' is that?';
        if (b !== 2) return 'The right strip is correct. The bottom strip is ' + mx('x') + ' long and 2 tall, so its area is ' + mx('x × 2') + '. How many ' + mx('x') + ' is that?';
        if (k === 5) return '5 is 3 + 2. The corner is 3 long and 2 tall, so multiply.';
        return 'The strips are right. The yellow corner is 3 long and 2 tall. Count its squares.';
      },
      win: () => 'Four parts: ' + mx('x^2') + ', ' + mx('3x') + ', ' + mx('2x') + ' and 6. Together they fill the whole rectangle.',
      won() { solved = true; draw(); bl.mark('good'); bl.lock(); live.innerHTML = '<span class="lab">Whole area</span>' + mx('x^2 + 3x + 2x + 6'); },
      solve() { bl.set([3, 2, 6]); },
      recap: () => 'Four parts: ' + mx('x^2') + ', ' + mx('3x') + ', ' + mx('2x') + ' and 6',
      live
    };
  }
},

/* 3 */ {
  prompt: 'Kai says ' + eq('(x + 3)(x + 2)', 'x^2 + 6') + '. What is missing from Kai’s answer?',
  sub: 'Kai multiplied the first terms, ' + mx('x × x') + ', then the last terms, 3 × 2.',
  why: () => whyBox(stillArea(modelOpt(3, 2, 7), model(3, 2, [[{ area: mx('x^2'), cls: 'eb-hl' }, mx('3x')], [mx('2x'), { area: '6', cls: 'eb-hl' }]])), [
    'Kai’s ' + mx('x^2') + ' and 6 are the square and the corner (outlined). The strips ' + mx('3x') + ' and ' + mx('2x') + ' are part of the rectangle too.',
    'When ' + mx('x = 5') + ': ' + mx('25 + 15 + 10 + 6 = 56') + ', the same as 8 × 7. Without the strips Kai gets only 31.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, modelOpt(3, 2, 9));
    const draw = shown => am.draw(model(3, 2, [[{ area: mx('x^2'), cls: 'eb-hl' }, shown ? mx('3x') : { area: '', cls: 'eb-miss' }],
                                              [shown ? mx('2x') : { area: '', cls: 'eb-miss' }, { area: '6', cls: 'eb-hl' }]]));
    draw(false);
    stage.append(h('<div class="live"><span class="lab">When ' + mx('x = 5') + '</span>Rectangle: ' + mx('8 × 7 = 56') + '<small>Kai: ' + mx('25 + 6 = 31') + '</small></div>'));
    const bl = makeBlanks(ctl, '<span class="eb-b">Missing from Kai’s answer: ' + mx('{}x') + '</span>', ctx);
    return {
      check() {
        const v = bl.vals()[0];
        if (isNaN(v)) { bl.mark('bad'); return 'Type a whole number in the box.'; }
        if (v === 5) return true;
        bl.mark('bad');
        if (v === 3 || v === 2) return 'That is one of the strips. Kai left out both of them. Add their areas.';
        if (v === 6) return '6 is the corner, 3 × 2, and Kai already has that. Look at the two parts with no label.';
        if (v === 25) return 'Kai is 25 short when ' + mx('x = 5') + '. How many lots of ' + mx('x') + ' is that?';
        if (v === 0) return 'Test it: when ' + mx('x = 5') + ' the rectangle is 56, but Kai gets 31. Something is missing.';
        return 'Two parts have no label. One is 3 long and ' + mx('x') + ' tall, the other is ' + mx('x') + ' long and 2 tall. Add their areas.';
      },
      win: () => 'Kai left out the two strips, ' + mx('3x + 2x = 5x') + '. Multiplying only the first terms and the last terms finds two of the four parts.',
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([5]); }
    };
  }
},

/* 4 */ {
  bridge: true,
  prompt: 'A bracket with two terms, like ' + mx('(x + 3)') + ', is a <b>binomial</b>. To expand two binomials, <b>every term in one bracket multiplies every term in the other</b>. That makes four products, one for each part.',
  show(stage) {
    bridgeArea(stage, modelOpt(3, 2, 8), model(3, 2, [[mx('x × x'), SM(mx('3 × x'))], [SM(mx('x × 2')), SM(mx('3 × 2'))]]),
      mx('(x + 3)(x + 2)') + ' ' + mx('= x^2 + 3x + 2x + 6'));
  }
},

/* 5 */ {
  prompt: 'Expand ' + mx('(x + 4)(x + 5)') + '.',
  sub: 'Find the four parts, then join the like terms.',
  why: () => whyBox(stillArea(modelOpt(4, 5, 8, 6), model(4, 5, [[mx('x^2'), mx('4x')], [mx('5x'), '20']], 6)), [
    'Four products: ' + mx('x × x = x^2') + ', ' + mx('4 × x = 4x') + ', ' + mx('x × 5 = 5x') + ' and ' + mx('4 × 5 = 20') + '.',
    mx('4x + 5x = 9x') + ', so the area is ' + mx('x^2 + 9x + 20') + '.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, modelOpt(4, 5, 10, 6));
    const draw = shown => am.draw(model(4, 5, shown ? [[mx('x^2'), mx('4x')], [mx('5x'), '20']] : [['?', '?'], ['?', '?']], 6));
    draw(false);
    const bl = makeBlanks(ctl, mx('(x + 4)(x + 5)') + ' ' + mx('= x^2 + {}x + {}'), ctx);
    return {
      check() {
        const [c, k] = bl.vals();
        if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
        if (c === 9 && k === 20) return true;
        bl.mark('bad');
        return fbPos(4, 5, c, k);
      },
      win: () => eq('(x + 4)(x + 5)', 'x^2 + 9x + 20') + '. The strips ' + mx('4x') + ' and ' + mx('5x') + ' join to make ' + mx('9x') + ', and the corner is 4 × 5 = 20.',
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([9, 20]); }
    };
  }
},

/* 6 */ {
  prompt: 'Look at your last two answers. Predict ' + mx('(x + 1)(x + 7)') + ' without drawing it.',
  sub: 'How do the 3 and the 2 make the 5 and the 6?',
  why: () => whyBox(stillArea(modelOpt(7, 1, 7, 3), model(7, 1, [[mx('x^2'), mx('7x')], [SM(mx('1x')), SM('7')]], 3)), [
    'Drawn ' + mx('(x + 7)') + ' long and ' + mx('(x + 1)') + ' tall. The strips are ' + mx('7x') + ' and ' + mx('1x') + ', which add to ' + mx('8x') + ': that is the 1 + 7.',
    'The corner is 7 long and 1 tall, so its area is 7: that is the 1 × 7.'
  ]),
  build(stage, ctl, ctx) {
    const list = h('<div class="eb-list"><div>' + eq('(x + 3)(x + 2)', 'x^2 + 5x + 6') + '</div><div>' + eq('(x + 4)(x + 5)', 'x^2 + 9x + 20') + '</div></div>');
    stage.append(list);
    const bl = makeBlanks(ctl, mx('(x + 1)(x + 7)') + ' ' + mx('= x^2 + {}x + {}'), ctx);
    const ADD = 'The middle number comes from adding: 5 = 3 + 2 and 9 = 4 + 5.';
    const MUL = 'The last number comes from multiplying: 6 = 3 × 2 and 20 = 4 × 5.';
    return {
      check() {
        const [c, k] = bl.vals();
        if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
        if (c === 8 && k === 7) return true;
        bl.mark('bad');
        if (c === 0) return 'Both answers above have a middle term. Multiplying only the first terms and the last terms would leave it out.';
        if (c === 7 && k === 8) return 'Other way round. In the first answer, 5 is 3 + 2 and 6 is 3 × 2.';
        if (c === 8) return 'The ' + mx('8x') + ' is right. ' + MUL;
        if (k === 7) return 'The 7 at the end is right. ' + ADD;
        return 'Compare: 3 and 2 gave ' + mx('5x') + ' and 6. Then 4 and 5 gave ' + mx('9x') + ' and 20. One number comes from adding, the other from multiplying.';
      },
      win: () => eq('(x + 1)(x + 7)', 'x^2 + 8x + 7') + '. Add the two numbers for the ' + mx('x') + ' term: 1 + 7 = 8. Multiply them for the last term: 1 × 7 = 7.',
      won() { bl.mark('good'); bl.lock(); list.append(h('<div>' + eq('(x + 1)(x + 7)', 'x^2 + 8x + 7') + '</div>')); },
      solve() { bl.set([8, 7]); }
    };
  }
},

/* 7 */ {
  bridge: true,
  prompt: 'In ' + eq('(x + 1)(x + 7)', 'x^2 + 8x + 7') + ', the number in front of ' + mx('x') + ' is the <b>sum</b> 1 + 7, from the two strips. The last number is the <b>product</b> 1 × 7, from the corner.',
  show(stage) {
    bridgeArea(stage, modelOpt(7, 1, 9, 4), model(7, 1, [[mx('x^2'), mx('7x')], [SM(mx('1x')), SM('7')]], 4),
      mx('x^2 + 7x + 1x + 7') + ' ' + mx('= x^2 + 8x + 7'));
  }
},

/* 8 */ {
  prompt: 'Expand ' + mx('(x − 4)(x + 1)') + '.',
  sub: 'The four parts still work when a term is negative. The grid is now a multiplication table, not drawn to scale. A box can hold a negative number.',
  why: () => whyBox(stillArea(GRID(7), grid(-4, 1, [[mx('x^2'), mx('−4x')], [mx('1x'), '−4']])), [
    'Four products: ' + mx('x × x = x^2') + ', ' + mx('−4 × x = −4x') + ', ' + mx('x × 1 = 1x') + ' and ' + mx('−4 × 1 = −4') + '. Then ' + mx('−4x + 1x = −3x') + '.',
    'Check with ' + mx('x = 10') + ': ' + mx('6 × 11 = 66') + ' and ' + mx('100 − 30 − 4 = 66') + '.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, GRID(9));
    const draw = shown => am.draw(grid(-4, 1, shown ? [[mx('x^2'), mx('−4x')], [mx('1x'), '−4']] : [[mx('x^2'), '?'], ['?', '?']]));
    draw(false);
    const bl = makeBlanks(ctl, mx('(x − 4)(x + 1)') + ' ' + mx('= x^2 + {}x + {}'), ctx);
    return {
      check() {
        const [c, k] = bl.vals();
        if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box. Use a minus sign for a negative.'; }
        if (c === -3 && k === -4) return true;
        bl.mark('bad');
        if (c === 0) return 'That has no ' + mx('x') + ' term. Multiplying only the first terms and the last terms misses two products: ' + mx('−4 × x') + ' and ' + mx('x × 1') + '.';
        if (c === -3 && k === 4) return 'The ' + mx('−3x') + ' is right. Check the sign of the last number: it is −4 × 1.';
        if (c === -3) return 'The ' + mx('−3x') + ' is right. The last number is the product −4 × 1, not a sum.';
        if (c === 3) return 'Check the sign. The two ' + mx('x') + ' products are ' + mx('−4x') + ' and ' + mx('1x') + ': there are more negative ones than positive ones.';
        if (c === 5 || c === -5) return 'The two ' + mx('x') + ' products are ' + mx('−4x') + ' and ' + mx('1x') + '. They have different signs, so the ' + mx('1x') + ' cancels one of the ' + mx('−4x') + '.';
        if (c === -4 || c === 1) return 'That is one of the ' + mx('x') + ' products. There are two, ' + mx('−4x') + ' and ' + mx('1x') + ': add them.';
        if (k === -4) return 'The −4 at the end is right. For the middle, add ' + mx('−4x') + ' and ' + mx('1x') + ', keeping their signs.';
        return 'Fill in the grid first: ' + mx('−4 × x') + ', ' + mx('x × 1') + ' and −4 × 1. Then add the two ' + mx('x') + ' products.';
      },
      win: () => eq('(x − 4)(x + 1)', 'x^2 − 3x − 4') + '. The products ' + mx('−4x') + ' and ' + mx('1x') + ' join to make ' + mx('−3x') + ', and the corner is −4 × 1 = −4.',
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([-3, -4]); }
    };
  }
},

/* 9 */ {
  prompt: 'Expand ' + mx('(x − 3)(x − 2)') + '.',
  sub: 'Both brackets subtract this time.',
  why: () => whyBox(stillArea(GRID(7), grid(-3, -2, [[mx('x^2'), mx('−3x')], [mx('−2x'), '+6']])), [
    'Four products: ' + mx('x^2') + ', ' + mx('−3x') + ', ' + mx('−2x') + ' and ' + mx('−3 × −2 = +6') + '. A negative times a negative is positive.',
    'Check with ' + mx('x = 10') + ': ' + mx('7 × 8 = 56') + ' and ' + mx('100 − 50 + 6 = 56') + '.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, GRID(9));
    const draw = shown => am.draw(grid(-3, -2, shown ? [[mx('x^2'), mx('−3x')], [mx('−2x'), '+6']] : [[mx('x^2'), '?'], ['?', '?']]));
    draw(false);
    const bl = makeBlanks(ctl, mx('(x − 3)(x − 2)') + ' ' + mx('= x^2 + {}x + {}'), ctx);
    return {
      check() {
        const [c, k] = bl.vals();
        if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box. Use a minus sign for a negative.'; }
        if (c === -5 && k === 6) return true;
        bl.mark('bad');
        if (c === 0) return 'That has no ' + mx('x') + ' term. Multiplying only the first terms and the last terms misses two products: ' + mx('−3 × x') + ' and ' + mx('x × −2') + '.';
        if (c === -5 && k === -6) return 'The ' + mx('−5x') + ' is right. The corner is −3 × −2. What is the sign of a negative times a negative?';
        if (c === -5) return 'The ' + mx('−5x') + ' is right. The last number is the product −3 × −2, not a sum.';
        if (c === 5) return 'Check the sign. The two ' + mx('x') + ' products are ' + mx('−3x') + ' and ' + mx('−2x') + ': both are negative.';
        if (c === 1 || c === -1) return 'The two ' + mx('x') + ' products are ' + mx('−3x') + ' and ' + mx('−2x') + '. Both are negative, so together they are more negative.';
        if (c === 6 || c === -6) return 'The middle term comes from adding ' + mx('−3x') + ' and ' + mx('−2x') + ', not from multiplying 3 and 2.';
        if (c === -3 || c === -2) return 'That is one of the ' + mx('x') + ' products. There are two, ' + mx('−3x') + ' and ' + mx('−2x') + ': add them.';
        if (k === 6) return 'The 6 at the end is right. For the middle, add ' + mx('−3x') + ' and ' + mx('−2x') + ', keeping their signs.';
        return 'Fill in the grid first: ' + mx('−3 × x') + ', ' + mx('x × −2') + ' and −3 × −2. Then add the two ' + mx('x') + ' products.';
      },
      win: () => eq('(x − 3)(x − 2)', 'x^2 − 5x + 6') + '. The products ' + mx('−3x') + ' and ' + mx('−2x') + ' join to make ' + mx('−5x') + '. The corner is −3 × −2 = +6, because a negative times a negative is positive.',
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([-5, 6]); }
    };
  }
},

/* 10 */ {
  prompt: 'No diagram this time. Expand ' + mx('(x + 3)(x + 2)') + '.',
  why: () => whyBox(stillArea(modelOpt(3, 2, 7), model(3, 2, [[mx('x × x'), SM(mx('3 × x'))], [SM(mx('x × 2')), SM(mx('3 × 2'))]])), [
    'Every term in one bracket multiplies every term in the other: ' + mx('x × x') + ', ' + mx('3 × x') + ', ' + mx('x × 2') + ' and 3 × 2.',
    mx('x^2 + 3x + 2x + 6') + ' ' + mx('= x^2 + 5x + 6') + '.'
  ]),
  then: {
    prompt: 'Check it with ' + mx('x = 10') + '. What is the value of ' + mx('x^2 + 5x + 6') + '?',
    sub: 'Then compare it with ' + mx('(10 + 3)(10 + 2)') + '.',
    reset: false,
    why: () => whyBox(stillArea({ maxLen: 13, maxA: 12, h: 8 },
        quad([{ len: 10, kind: 'var', lab: mx('x = 10') }, { len: 3, kind: 'num', lab: '3' }], [{ len: 10, kind: 'var', lab: '10' }, { len: 2, kind: 'num', lab: '2' }],
          [['100', SM('30')], [SM('20'), SM('6')]])), [
      'When ' + mx('x = 10') + ' the rectangle is 13 by 12. Its parts are 100, 30, 20 and 6, which is 156 altogether.',
      'The expansion counts the same parts: ' + mx('x^2 = 100') + ', ' + mx('5x = 30 + 20') + ', and 6.'
    ]),
    build(stage, ctl, ctx) {
      const ans = makeAnswer(ctl, 'Value when ' + mx('x = 10'), ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 156) return true;
          ans.mark('bad');
          if (isNaN(v)) return 'Type a whole number, using digits only.';
          if (v === 106) return 'That is 100 + 6. The middle term is still there: ' + mx('5x') + ' means 5 × 10.';
          if (v === 150) return 'That is 100 + 50. Add the 6 as well.';
          if (v === 76) return mx('x^2') + ' means ' + mx('x × x') + ', so 10 × 10, not 2 × 10.';
          if (v === 616) return mx('5x') + ' means 5 × ' + mx('x') + ', not a 5 with 10 written after it. 5 × 10 = 50.';
          if (v === 121) return mx('5x') + ' means 5 × 10, not 5 + 10.';
          if (v === 56) return 'That is 50 + 6. Add ' + mx('x^2') + ' as well, which is 10 × 10.';
          return 'Swap each ' + mx('x') + ' for 10: work out 10 × 10, then 5 × 10, then add them and the 6.';
        },
        win: () => mx('100 + 50 + 6 = 156') + ', and ' + mx('13 × 12 = 156') + ' too. If the two sides ever disagree for a value of ' + mx('x') + ', the expansion is wrong.',
        won() { ans.mark('good'); ans.lock(); },
        solve() { ans.set(156); }
      };
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, mx('(x + 3)(x + 2)') + ' ' + mx('= x^2 + {}x + {}'), ctx);
    return {
      check() {
        const [c, k] = bl.vals();
        if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
        if (c === 5 && k === 6) return true;
        bl.mark('bad');
        return fbPos(3, 2, c, k);
      },
      win: () => eq('(x + 3)(x + 2)', 'x^2 + 5x + 6') + '. Four products, ' + mx('x^2 + 3x + 2x + 6') + ', and the two like terms join.',
      won() { bl.mark('good'); bl.lock(); },
      solve() { bl.set([5, 6]); },
      recap: () => eq('(x + 3)(x + 2)', 'x^2 + 5x + 6')
    };
  }
},

/* 11 */ {
  prompt: 'Four students expand ' + mx('(x + 5)(x − 2)') + '. Which answer is right?',
  why: () => whyBox(stillArea(GRID(7), grid(5, -2, [[mx('x^2'), mx('5x')], [mx('−2x'), '−10']])), [
    'Four products: ' + mx('x^2') + ', ' + mx('5x') + ', ' + mx('−2x') + ' and ' + mx('5 × −2 = −10') + '. Then ' + mx('5x − 2x = 3x') + '.',
    'Check with ' + mx('x = 10') + ': ' + mx('15 × 8 = 120') + ' and ' + mx('100 + 30 − 10 = 120') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [mx('x^2 − 3x − 10'), mx('x^2 + 3x + 10'), mx('x^2 + 3x − 10'), mx('x^2 − 10')], ctx);
    const why = [
      'The two ' + mx('x') + ' products are ' + mx('5x') + ' and ' + mx('−2x') + '. There are more positive ones than negative ones, so check the sign of the middle term.',
      'The last term is 5 × −2. A positive times a negative is not positive.',
      '',
      'This multiplies only the first terms and the last terms. The products ' + mx('5 × x') + ' and ' + mx('x × −2') + ' are missing.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => eq('(x + 5)(x − 2)', 'x^2 + 3x − 10') + '. The middle term is ' + mx('5x − 2x = 3x') + ' and the last term is 5 × −2 = −10.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 12 */ {
  prompt: 'Tap every expansion that is correct.',
  sub: 'Expand each one yourself to check.',
  why: () => whyBox(stillArea(modelOpt(5, 4, 7, 6), model(5, 4, [[{ area: mx('x^2'), cls: 'eb-hl' }, mx('5x')], [mx('4x'), { area: '20', cls: 'eb-hl' }]], 6)), [
    mx('x^2 + 20') + ' counts only the square and the corner of ' + mx('(x + 5)(x + 4)') + ' (outlined). The strips ' + mx('5x') + ' and ' + mx('4x') + ' make ' + mx('9x') + '.',
    'Test ' + mx('(x − 2)(x − 5)') + ' with ' + mx('x = 10') + ': ' + mx('8 × 5 = 40') + '. ' + mx('100 − 70 + 10 = 40') + ' matches, but ' + mx('100 − 70 − 10 = 20') + ' does not.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [eq('(x + 2)(x + 8)', 'x^2 + 10x + 16'), eq('(x + 5)(x + 4)', 'x^2 + 20'), eq('(x − 1)(x + 6)', 'x^2 + 5x − 6'), eq('(x − 2)(x − 5)', 'x^2 − 7x − 10')], ctx, true);
    $('.choices', ctl).classList.add('eb-one');
    return {
      check() {
        const s = ch.sel(), has = i => s.includes(i);
        const bad = [1, 3].filter(has);
        if (!bad.length && has(0) && has(2)) return true;
        bad.forEach(i => ch.mark(i, 'bad'));
        const msg = [];
        if (has(1)) msg.push(mx('x^2 + 20') + ' multiplies only the first terms and the last terms. The products ' + mx('5 × x') + ' and ' + mx('x × 4') + ' are missing.');
        if (has(3)) msg.push('In ' + mx('(x − 2)(x − 5)') + ' the last term is −2 × −5. Check its sign.');
        if (msg.length) return msg.join(' ');
        if (!has(0)) return 'Expand ' + mx('(x + 2)(x + 8)') + ' yourself: add 2 and 8 for the middle term, multiply them for the last. Does it match?';
        return 'Expand ' + mx('(x − 1)(x + 6)') + ' yourself: −1 + 6 for the middle term, −1 × 6 for the last. Does it match?';
      },
      win: () => 'Two are correct. ' + eq('(x + 5)(x + 4)', 'x^2 + 9x + 20') + ' needs its middle term, and ' + eq('(x − 2)(x − 5)', 'x^2 − 7x + 10') + ' because −2 × −5 is positive.',
      won() { ch.mark(0, 'good'); ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([0, 2]); }
    };
  }
},

/* 13 */ {
  prompt: 'Find the missing number.',
  sub: 'The grid shows the four parts. It is not drawn to scale.',
  why: () => whyBox(stillArea(GRID(7), grid('6', '4', [[mx('x^2'), mx('6x')], [mx('4x'), '24']])), [
    'The two strips add to ' + mx('10x') + '. One is ' + mx('6x') + ', so the other is ' + mx('4x') + ': the missing number is 4.',
    'The corner agrees: 6 × 4 = 24.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, GRID(9));
    const draw = shown => am.draw(grid('6', shown ? '4' : '?', [[mx('x^2'), mx('6x')], [shown ? mx('4x') : '?', '24']]));
    draw(false);
    const bl = makeBlanks(ctl, mx('(x + 6)(x + {})') + ' ' + mx('= x^2 + 10x + 24'), ctx);
    return {
      check() {
        const v = bl.vals()[0];
        if (isNaN(v)) { bl.mark('bad'); return 'Type a whole number in the box.'; }
        if (v === 4) return true;
        bl.mark('bad');
        if (v === 18) return '18 is 24 − 6. The corner is a product: 6 times the missing number makes 24.';
        if (v === 10) return '10 is the whole middle term. One strip is ' + mx('6x') + ' already, so the other strip is the rest of the ' + mx('10x') + '.';
        if (v === 24) return '24 is the corner. It is 6 times the missing number.';
        if (v === 16) return '16 is 10 + 6. The two strips add to ' + mx('10x') + ', and one of them is ' + mx('6x') + '.';
        return 'Use both clues. The strips add to ' + mx('10x') + ', and one is ' + mx('6x') + '. The corner is 24, and it is 6 times the missing number.';
      },
      win: () => eq('(x + 6)(x + 4)', 'x^2 + 10x + 24') + '. The sum 6 + 4 gives the 10 and the product 6 × 4 gives the 24.',
      won() { bl.mark('good'); bl.lock(); draw(true); },
      solve() { bl.set([4]); }
    };
  }
},

/* 14 */ {
  prompt: 'Three students expand ' + mx('(x + 2)(x + 4)') + '. Who is right?',
  why: () => whyBox(stillArea(modelOpt(4, 2, 7), model(4, 2, [[{ area: mx('x^2'), cls: 'eb-hl' }, mx('4x')], [mx('2x'), { area: '8', cls: 'eb-hl' }]])), [
    'Mia counted the square and the corner (outlined). The strips ' + mx('4x') + ' and ' + mx('2x') + ' belong to the rectangle too.',
    'Sum for the middle term, product for the last: 2 + 4 = 6 and 2 × 4 = 8.'
  ]),
  sub: 'Choose Agree or Disagree for each one.',
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const TEST = ' with ' + mx('x = 10') + '. Is it 12 × 14 = 168?';
    const claims = [
      { who: 'Mia', say: '“' + mx('x^2 + 8') + '. Multiply the first terms, then multiply the last terms.”', agree: false, hint: 'Test Mia’s answer' + TEST, why: 'Mia has two of the four products. ' + mx('2x') + ' and ' + mx('4x') + ' are missing: when ' + mx('x = 10') + ' she gets 108, not 168.' },
      { who: 'Tom', say: '“' + mx('x^2 + 6x + 8') + '. Every term multiplies every term, then the two ' + mx('x') + ' terms join.”', agree: true, hint: 'Test Tom’s answer' + TEST, why: 'Four products: ' + mx('x^2') + ', ' + mx('4x') + ', ' + mx('2x') + ' and 8. The like terms join to make ' + mx('6x') + '.' },
      { who: 'Lena', say: '“' + mx('x^2 + 8x + 6') + '. Multiply 2 and 4 for the middle, add them for the end.”', agree: false, hint: 'Test Lena’s answer' + TEST, why: 'Lena swapped the two jobs. The ' + mx('x') + ' terms are added, ' + mx('2x + 4x = 6x') + ', and the numbers are multiplied, 2 × 4 = 8.' }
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
      win: () => 'Tom has it. Mia multiplied only the first terms and the last terms, so her middle term is missing. Lena mixed up the sum and the product. ' + eq('(x + 2)(x + 4)', 'x^2 + 6x + 8') + '.',
      won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good', c.why); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
      solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
    };
  }
}
];

const SECTIONS = [[0, 'Numbers'], [1, 'Four parts'], [4, 'Expanding'], [7, 'Negatives'], [9, 'Check it'], [13, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'To expand two brackets, multiply every term in one by every term in the other.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  // Small four-part models: 'quad' all four parts, 'miss' the two strips that get forgotten.
  const mini = t => '<svg class="mini" viewBox="0 0 46 38" aria-hidden="true">' +
    '<rect class="v" x="2" y="2" width="28" height="24"/><rect class="v" x="30" y="2" width="14" height="24"/>' +
    '<rect class="v" x="2" y="26" width="28" height="10"/><rect class="n" x="30" y="26" width="14" height="10"/>' +
    '<path class="o" d="M30 2V36M2 26H44"/><rect class="o" x="2" y="2" width="42" height="34"/>' +
    (t === 'miss' ? '<rect class="c" x="32.5" y="4.5" width="9" height="19"/><rect class="c" x="4.5" y="28.5" width="23" height="5"/>' : '') + '</svg>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + mini('quad') + '</span><span>' + mx('(x + 3)(x + 2)') + ' is a rectangle in four parts: ' + mx('x^2') + ', ' + mx('3x') + ', ' + mx('2x') + ' and 6.</span></li>' +
    '<li><span class="art">' + mini('miss') + '</span><span>First terms and last terms are only two of the four products. The middle ones count too: ' + mx('x^2 + 5x + 6') + ', not ' + mx('x^2 + 6') + '.</span></li>' +
    '<li><span class="art">' + mini('quad') + '</span><span>The pattern: ' + mx('(x + a)(x + b)') + ' ' + mx('= x^2 + (a + b)x + ab') + '. Add for the middle term, multiply for the last.</span></li>' +
    '<li><span class="art">' + mini('quad') + '</span><span>Keep the signs: ' + mx('(x − 3)(x − 2)') + ' ' + mx('= x^2 − 5x + 6') + ', because −3 × −2 = +6.</span></li></ul>'));
}
