/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "3(x + 4)" -> maths markup. Every lower-case letter becomes a variable (y is the second variable, purple), so pass maths only, never words.
function mx(s) {
  return '<span class="m">' + String(s).replace(/-/g, '−').replace(/[a-z]/g, t => '<i class="' + (t === 'y' ? 'v2' : 'v') + '">' + t + '</i>') + '</span>';
}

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
        if (opt.ghost) g = h('<div>' + opt.ghost() + '</div>');
        else { g = node.cloneNode(true); g.removeAttribute('id'); g.style.width = node.getBoundingClientRect().width + 'px'; }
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
// A rectangle drawn to scale: height a, length cut into parts. Drag the bottom edge (a), the split line (p) or the right edge (q),
// or tap the ruler beside them. Blue parts are lengths in x, yellow parts are known numbers, a hatched part has been cut off.
// spec: { a, aLab, total, parts: [{ x, len, kind, area, hl, hlLab }], top: [{ x, len, lab }], bot, ticks, split, qFrom, grid }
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
  const pos = (x, len) => 'left:calc(var(--u) * ' + x + ');width:calc(var(--u) * ' + len + ')';
  const lens = list => (list || []).map(t => '<span class="am-len" style="' + pos(t.x, t.len) + '">' + t.lab + '</span>').join('');
  const plain = s => String(s == null ? '' : s).replace(/<[^>]*>/g, '');
  return {
    draw(s) {
      spec = s;
      rect.style.width = 'calc(var(--u) * ' + s.total + ')';
      rect.style.height = 'calc(var(--u) * ' + s.a + ')';
      partsEl.innerHTML = s.parts.map(p => '<div class="am-part ' + p.kind + (s.grid === false ? ' plain' : '') + '" style="' + pos(p.x, p.len) + '">' +
          (p.hl ? '<div class="am-hl" style="height:calc(var(--u) * ' + p.hl + ')">' + (p.hlLab || '') + '</div>' : '') +
          '<span class="am-lab">' + (p.area == null ? '' : p.area) + '</span></div>').join('') +
        (s.ticks || []).map(t => '<div class="am-tick" style="left:calc(var(--u) * ' + t + ')"></div>').join('');
      top.innerHTML = lens(s.top);
      bot.innerHTML = lens(s.bot);
      side.innerHTML = '<span class="am-len" style="height:calc(var(--u) * ' + s.a + ')">' + s.aLab + '</span>';
      if (handles.a) { handles.a.style.top = 'calc(var(--u) * ' + s.a + ')'; handles.a.setAttribute('aria-valuenow', s.a); }
      if (handles.p) { handles.p.style.left = 'calc(var(--u) * ' + s.split + ')'; handles.p.setAttribute('aria-valuenow', s.split); }
      if (handles.q) { handles.q.style.left = 'calc(var(--u) * ' + s.total + ')'; handles.q.setAttribute('aria-valuenow', s.total - s.qFrom); }
      partsEl.setAttribute('aria-label', 'Rectangle, ' + plain(s.aLab) + ' tall and ' + s.top.map(t => plain(t.lab)).join(' plus ') + ' long. Areas inside: ' +
        s.parts.map(p => plain(p.area) || 'not shown').join(', ') + '.');
    },
    lock() { locked = true; node.classList.add('locked'); }
  };
}

// Parts laid end to end along the length, as in a(b + c).
function lay(a, aLab, parts, extra) {
  let x = 0;
  const ps = parts.map(p => { const q = Object.assign({ x: x }, p); x += p.len; return q; });
  return Object.assign({ a: a, aLab: aLab, total: x, parts: ps, top: ps.map(p => ({ x: p.x, len: p.len, lab: p.lab })), split: ps[0].len, qFrom: ps[0].len }, extra);
}
// A strip cut off the end of the length, as in a(b − c). o: { lab, keepLab, cutLab, keep, cut, ticks }
function layCut(a, aLab, len, cut, o) {
  return { a: a, aLab: aLab, total: len, ticks: o.ticks,
    parts: [{ x: 0, len: len - cut, kind: 'var', area: o.keep }, { x: len - cut, len: cut, kind: 'cut', area: o.cut }],
    top: [{ x: 0, len: len - cut, lab: o.keepLab }, { x: len - cut, len: cut, lab: o.cutLab }],
    bot: [{ x: 0, len: len, lab: o.lab }] };
}

// Answer boxes inside an expression: mx('3(x + 4) = {}x + {}'). Each box takes a whole number, negatives allowed.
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

const dec = v => String(+v.toFixed(2));
const term = c => (c === 1 ? '' : dec(c)) + 'x';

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


/* ---------- factorising components ---------- */
// A typed factorising card: P·v ± Q·w = [g]([p]v ± [q]w). The rectangle's height and lengths show what is typed.
// The marker checks the fully factorised form itself, not just an equivalent one.
// c: { P, Q, g, p, q, v, w, minus, fixB (no box for p: it is 1), area, spec(A, B, C, K), live, pre(a, b, k), win, recap }
function factorCard(stage, ctl, ctx, c) {
  const op = c.minus ? ' − ' : ' + ', w = c.w || '';
  const t1 = n => (n === 1 ? '' : n) + c.v, t2 = n => n + w;
  const target = c.P + c.v + op + c.Q + w;
  let live = null;
  const am = makeArea(stage, c.area);
  if (c.live) { live = h('<div class="live"></div>'); stage.append(live); }
  const bl = makeBlanks(ctl, mx(target + ' = {}(' + (c.fixB ? '' : '{}') + c.v + op + '{}' + w + ')'), ctx, () => draw());
  const read = () => { const v = bl.vals(); return c.fixB ? [v[0], 1, v[1]] : v; };
  function draw() {
    const [a, b, k] = read();
    am.draw(c.spec(isNaN(a) ? '?' : String(a), isNaN(b) ? '?' : mx(t1(b)), isNaN(k) ? '?' : mx(t2(k)), isNaN(b) || isNaN(k) ? '?' : mx(t1(b) + op + t2(k))));
    if (live) live.innerHTML = [a, b, k].some(isNaN) ? '<span class="lab">Fill the boxes to see your answer expanded.</span>'
      : '<span class="lab">Your answer expands to</span>' + mx(t1(a * b) + op + t2(a * k)) + '<small>You need ' + mx(target) + '</small>';
  }
  draw();
  const ctrl = {
    check() {
      const [a, b, k] = read();
      if ([a, b, k].some(isNaN)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
      if (a === c.g && b === c.p && k === c.q) return true;
      bl.mark('bad');
      const mine = mx(a + '(' + t1(b) + op + t2(k) + ')'), both = c.P + ' and ' + c.Q;
      if (a < 0 || b < 0 || k < 0) return 'Type each number without a sign.' + (c.minus ? ' The minus is already in the bracket.' : '');
      if (c.pre) { const m = c.pre(a, b, k); if (m) return m; }
      if (a === 0) return 'A height of 0 leaves no rectangle at all. Choose a number that divides both ' + both + '.';
      if (b === 0 || k === 0) return 'A 0 in the bracket makes that term vanish, because ' + a + ' × 0 = 0. Both terms of ' + mx(target) + ' have to come back when you expand.';
      if (a * b === c.P && a * k === c.Q) {
        if (a === 1) return mine + ' is the expression you started with: taking out 1 changes nothing. Find a number bigger than 1 that divides both ' + both + '.';
        return mine + ' does equal ' + mx(target) + ', but it is not fully factorised: ' + b + ' and ' + k + ' still share a common factor. Look for a bigger number that divides both ' + both + '.';
      }
      if (c.P % a || c.Q % a) {
        const n = c.P % a ? c.P : c.Q;
        return (a > n ? a + ' is bigger than ' + n + ', so it cannot be a factor of ' + n + '.' : a + ' does not divide ' + n + ' exactly: ' + n + ' ÷ ' + a + ' = ' + dec(n / a) + '.') +
          ' The number outside the bracket has to divide both ' + both + '.';
      }
      if (c.fixB && a !== c.g) return 'Expand to check: ' + a + ' × ' + mx(c.v) + ' is ' + mx(t1(a)) + '. You need ' + mx(c.P + c.v) + ', so what must the number outside be?';
      if (a * b === c.P && k === c.Q) return 'You divided the ' + mx(c.P + c.v) + ' by ' + a + ' but not the ' + mx(c.Q + w) + '. Expand to check: ' + a + ' × ' + c.Q + ' = ' + a * c.Q + ', not ' + c.Q + '. Divide every term by ' + a + '.';
      if (b === c.P && a * k === c.Q) return 'You divided the ' + mx(c.Q + w) + ' by ' + a + ' but not the ' + mx(c.P + c.v) + '. Expand to check: ' + a + ' × ' + c.P + ' = ' + a * c.P + ', not ' + c.P + '. Divide every term by ' + a + '.';
      if (b === c.P && k === c.Q) return 'The bracket still holds the terms you started with. With ' + a + ' outside, ' + a + ' × ' + c.P + ' = ' + a * c.P + ', not ' + c.P + '. Divide each term by ' + a + '.';
      if (a * b === c.P) return 'The first term in the bracket is right. For the second one, what times ' + a + ' makes ' + c.Q + '?';
      if (a * k === c.Q) return 'The second term in the bracket is right. For the first one, what times ' + a + ' makes ' + c.P + '?';
      return 'Expand your answer to test it: ' + a + ' × ' + b + ' = ' + a * b + ' and ' + a + ' × ' + k + ' = ' + a * k + '. You need ' + both + '.';
    },
    win: () => c.win,
    won() { bl.mark('good'); bl.lock(); draw(); am.lock(); },
    solve() { bl.set(c.fixB ? [c.g, c.q] : [c.g, c.p, c.q]); },
    am, live
  };
  if (c.recap) ctrl.recap = () => c.recap;
  return ctrl;
}

// Agree / Disagree for each student's claim. claims: [{ who, say, agree, hint, why }]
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
    check() {
      const wrong = claims.map((c, i) => pick[i] !== c.agree ? i : -1).filter(i => i >= 0);
      if (!wrong.length) return true;
      wrong.forEach(i => explain(i, 'bad', claims[i].hint));
      return wrong.length === 1 ? 'Look again at what ' + claims[wrong[0]].who + ' said. The note under it gives a hint.'
                                : 'Look again at ' + wrong.map(i => claims[i].who).join(' and ') + '. The notes under them give hints.';
    },
    won() { locked = true; claims.forEach((c, i) => { rows[i].row.classList.remove('bad'); explain(i, 'good', c.why); rows[i].btns.forEach(b => { b.disabled = true; }); }); },
    solve() { claims.forEach((c, i) => { pick[i] = c.agree; paint(i); }); }
  };
}

// Rectangles used in more than one place. A, B, C, K are the labels for the height, the first length, the second length
// and (strip cards) the length that is left.
const R = {
  six: a => lay(a, String(a), [{ len: 12 / a, kind: 'var', lab: mx(term(6 / a)), area: mx('6x') }, { len: 12 / a, kind: 'num', lab: String(12 / a), area: '12' }], { grid: false }),
  e12: (A, B, C) => lay(4, A, [{ len: 4, kind: 'var', lab: B, area: mx('8x') }, { len: 3, kind: 'num', lab: C, area: '12' }], { grid: false }),
  a9: (A, B, C, K) => Object.assign(layCut(3, A, 8, 3, { lab: B, keepLab: K, cutLab: C, keep: mx('6a − 9'), cut: '9' }), { grid: false }),
  five: (A, B, C) => lay(5, A, [{ len: 3, kind: 'var', lab: mx('x'), area: mx('5x') }, { len: 1, kind: 'num', lab: C, area: '5' }], { grid: false }),
  xy: A => lay(4, A, [{ len: 4, kind: 'var', lab: mx('x'), area: mx('4x') }, { len: 3, kind: 'fz-y', lab: mx('y'), area: mx('4y') }], { grid: false }),
  cutY: (A, B, C, K) => ({ a: 5, aLab: A, total: 10, grid: false,
    parts: [{ x: 0, len: 7, kind: 'var', area: mx('10x − 15y') }, { x: 7, len: 3, kind: 'cut fz-y', area: mx('15y') }],
    top: [{ x: 0, len: 7, lab: K }, { x: 7, len: 3, lab: C }], bot: [{ x: 0, len: 10, lab: B }] }),
  f21: (A, B, C) => lay(7, A, [{ len: 4, kind: 'var', lab: B, area: mx('14x') }, { len: 3, kind: 'num', lab: C, area: '21' }], { grid: false }),
  sub: (l, r) => lay(6, '6', [{ len: 2, kind: 'var', lab: mx('x'), area: l }, { len: 2, kind: 'num', lab: '2', area: r }]),
  t8: () => lay(4, '4', [{ len: 3, kind: 'var', lab: mx('3x'), area: mx('12x') }, { len: 2, kind: 'num', lab: '2', area: '8' }], { grid: false })
};

/* ---------- cards ---------- */

const cards = [

/* 1: hook. One area, several heights */ {
  prompt: 'This rectangle always has area ' + mx('6x + 12') + '. Drag its height. Which heights give whole-number lengths?',
  sub: 'Laying pavers in equal rows only works if the number of rows divides every part. Tap every height that works.',
  why: () => whyBox(stillArea({ maxLen: 8, maxA: 3, h: 3.6 }, R.six(3)), [
    'A height works when it divides both areas. Height 3: ' + mx('6x ÷ 3 = 2x') + ' and ' + mx('12 ÷ 3 = 4') + ', both whole.',
    'Height 4 fails: ' + mx('12 ÷ 4 = 3') + ', but ' + mx('6x ÷ 4 = 1.5x') + '. So 4 is not a factor of both 6 and 12.'
  ]),
  build(stage, ctl, ctx) {
    let a = 1;
    const am = makeArea(stage, { maxLen: 24, maxA: 6, h: 7.5, drag: { a: [1, 6] }, onDrag(k, v) { a = v; draw(); } });
    const live = h('<div class="live"></div>');
    stage.append(live);
    const HS = [2, 3, 4, 6];
    const ch = makeChoices(ctl, HS.map(n => 'Height ' + n), ctx, true);
    ctl.lastElementChild.classList.add('fz-four');
    function draw() {
      const c = 6 / a, k = 12 / a;
      am.draw(lay(a, String(a), [{ len: c * 2, kind: 'var', lab: mx(term(c)), area: mx('6x') }, { len: k, kind: 'num', lab: dec(k), area: '12' }], { grid: false }));
      live.innerHTML = mx('6x + 12 = ' + a + '(' + term(c) + ' + ' + dec(k) + ')');
    }
    draw();
    return {
      check() {
        const s = ch.sel(), has = i => s.includes(i);
        if (has(2)) { ch.mark(2, 'bad'); return 'Drag the height to 4: the blue length becomes ' + mx('1.5x') + '. 4 divides 12 but not 6, and a height has to divide both areas.'; }
        const miss = [0, 1, 3].filter(i => !has(i));
        if (!miss.length) return true;
        return 'There are more. Drag the height to ' + HS[miss[0]] + ' and read the two lengths. Are both whole numbers?';
      },
      win: () => 'Heights 2, 3 and 6 all work, so ' + mx('2(3x + 6)') + ', ' + mx('3(2x + 4)') + ' and ' + mx('6(x + 2)') + ' all equal ' + mx('6x + 12') + '. The numbers 2, 3 and 6 divide both 6 and 12: they are common factors.',
      won() { [0, 1, 3].forEach(i => ch.mark(i, 'good')); ch.lock(); am.lock(); },
      solve() { ch.set([0, 1, 3]); }
    };
  }
},

/* 2 */ {
  bridge: true,
  prompt: '2, 3 and 6 are all common factors of 6 and 12. The biggest one, 6, is the <b>highest common factor</b>. Taking it out leaves nothing more to take: ' + mx('6(x + 2)') + ' is <b>fully factorised</b>.',
  show(stage) {
    stage.append(h('<div class="fz-trio">' + [2, 3, 6].map(a => stillArea({ maxLen: 24 / a, maxA: a, h: a * 0.8 }, R.six(a))).join('') + '</div>'));
    stage.append(h('<div class="live">' + mx('6x + 12') + ' = ' + mx('2(3x + 6)') + ' = ' + mx('3(2x + 4)') + ' = ' + mx('6(x + 2)') + '</div>'));
  }
},

/* 3: is 2(3x + 6) fully factorised? Then finish it */ {
  prompt: 'Is ' + mx('2(3x + 6)') + ' fully factorised?',
  why: () => whyBox(stillArea({ maxLen: 12, maxA: 2, h: 2 }, R.six(2)), [
    'Look inside the bracket: ' + mx('3x = 3 × x') + ' and ' + mx('6 = 3 × 2') + '. Both lengths still divide by 3.',
    'Fully factorised means the terms inside the bracket share no factor except 1.'
  ]),
  then: {
    prompt: 'Finish the job: take the 3 out of the bracket as well.',
    sub: 'The bracket factorises too: ' + mx('3x + 6 = 3(x + 2)') + '.',
    reset: false,
    why: () => whyBox(stillArea({ maxLen: 4, maxA: 6, h: 5.4 }, R.six(6)), [
      'The same area, rearranged: 2 rows of ' + mx('3x + 6') + ' become 6 rows of ' + mx('x + 2') + '. The rectangle is 3 times as tall and a third as long.',
      'Expand to check: ' + mx('6 × x = 6x') + ' and ' + mx('6 × 2 = 12') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx('2 × 3(x + 2) = {}(x + 2)'), ctx);
      return {
        check() {
          const v = bl.vals()[0];
          if (isNaN(v)) { bl.mark('bad'); return 'Type a whole number in the box.'; }
          if (v === 6) return true;
          bl.mark('bad');
          if (v === 5) return '5 is 2 + 3. The rectangle was 2 tall and becomes 3 times as tall, so the two numbers multiply.';
          if (v === 3) return 'The 2 that was already outside the bracket still counts. It multiplies the 3 that came out.';
          if (v === 2) return 'The 3 has come out of the bracket to join the 2. Both numbers are outside now, and they multiply.';
          return 'Two numbers now sit outside the bracket, the 2 from before and the 3 that came out. Combine them into one.';
        },
        win: () => mx('2 × 3 = 6') + ', so ' + mx('2(3x + 6) = 6(x + 2)') + '. Taking out 2 and then 3 ends in the same place as taking out the highest common factor, 6, in one step.',
        won() { bl.mark('good'); bl.lock(); p1.tall(); },
        solve() { bl.set([6]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const am = makeArea(stage, { maxLen: 12, maxA: 2, h: 2.6 });
    am.draw(R.six(2)); am.lock();
    stage.append(h('<div class="live">' + mx('6x + 12 = 2(3x + 6)') + '</div>'));
    const ch = makeChoices(ctl, [
      'Yes. It has a bracket and it expands to ' + mx('6x + 12') + '.',
      'No. ' + mx('3x') + ' and 6 still share a common factor.',
      'No. It does not equal ' + mx('6x + 12') + '.',
      'Yes. 2 is a common factor of 6 and 12.'], ctx);
    const why = [
      'It does expand to ' + mx('6x + 12') + ', so it is a correct factorisation. Fully factorised asks for more. Look at the two lengths, ' + mx('3x') + ' and 6: could the rectangle be taller?',
      '',
      'Expand it: ' + mx('2 × 3x = 6x') + ' and ' + mx('2 × 6 = 12') + '. It does equal ' + mx('6x + 12') + ', so the problem is somewhere else.',
      '2 is a common factor, but is it the biggest number that divides both 6 and 12? Think back to the heights that worked.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('2(3x + 6)') + ' is correct, but ' + mx('3x') + ' and 6 both divide by 3, so more can come out. 2 is a common factor of 6 and 12, not the highest.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); },
      recap: () => mx('2(3x + 6)') + ' is not fully factorised',
      tall() {
        stage.replaceChildren();
        const t = makeArea(stage, { maxLen: 4, maxA: 6, h: 6 });
        t.draw(R.six(6)); t.lock();
        stage.append(h('<div class="live">' + mx('6x + 12 = 6(x + 2)') + '</div>'));
      }
    };
  }
},

/* 4: the highest common factor of 8 and 12 */ {
  prompt: 'What is the highest common factor of 8 and 12?',
  sub: 'It is the tallest height that fits both parts of a rectangle with area ' + mx('8x + 12') + '.',
  why: () => whyBox(stillArea({ maxLen: 7, maxA: 4, h: 4.4 }, R.e12('4', mx('2x'), '3')), [
    'Factors of 8: 1, 2, 4, 8. Factors of 12: 1, 2, 3, 4, 6, 12. The biggest number in both lists is 4.',
    'At height 4 both lengths are whole: ' + mx('8x ÷ 4 = 2x') + ' and ' + mx('12 ÷ 4 = 3') + '.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, { maxLen: 7, maxA: 4, h: 5 });
    am.draw(R.e12('?', '?', '?')); am.lock();
    const ch = makeChoices(ctl, ['2', '4', '8', '24'], ctx);
    ctl.lastElementChild.classList.add('fz-four');
    const why = [
      '2 divides both 8 and 12, so it is a common factor. Is there a bigger number that also divides both?',
      '',
      '8 divides 8, but ' + mx('12 ÷ 8 = 1.5') + '. A common factor has to divide both numbers exactly.',
      '24 is a multiple of 8 and 12: they both go into it. A factor goes into them, so it cannot be bigger than 8.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 1) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => '4 is the biggest number that divides both 8 and 12. The common factors are 1, 2 and 4, and 4 is the highest.',
      won() { ch.mark(1, 'good'); ch.lock(); am.draw(R.e12('4', '?', '?')); },
      solve() { ch.set([1]); }
    };
  }
},

/* 5: factorise 8x + 12 */ {
  prompt: 'Factorise ' + mx('8x + 12') + ' fully.',
  sub: 'The number outside the bracket is the height. The bracket holds the two lengths.',
  why: () => whyBox(stillArea({ maxLen: 7, maxA: 4, h: 4.4 }, R.e12('4', mx('2x'), '3')), [
    'The height is the highest common factor of 8 and 12, which is 4.',
    'Divide each area by the height to get its length: ' + mx('8x ÷ 4 = 2x') + ' and ' + mx('12 ÷ 4 = 3') + '. 2 and 3 share no factor, so nothing more comes out.'
  ]),
  build(stage, ctl, ctx) {
    return factorCard(stage, ctl, ctx, { P: 8, Q: 12, g: 4, p: 2, q: 3, v: 'x', live: true,
      area: { maxLen: 7, maxA: 4, h: 5 }, spec: R.e12,
      win: mx('8x + 12 = 4(2x + 3)') + '. 4 is the highest common factor of 8 and 12, and each term was divided by 4. ' + mx('2(4x + 6)') + ' has the same value but stops too early.' });
  }
},

/* 6: with subtraction */ {
  prompt: 'Factorise ' + mx('6a − 9') + ' fully.',
  sub: 'A rectangle of area ' + mx('6a') + ' has a strip of area 9 cut off the end. Both share one height.',
  why: () => whyBox(stillArea({ maxLen: 8, maxA: 3, h: 3.6 }, R.a9('3', mx('2a'), '3', mx('2a − 3'))), [
    'The highest common factor of 6 and 9 is 3. Whole length: ' + mx('6a ÷ 3 = 2a') + '. Strip: ' + mx('9 ÷ 3 = 3') + '.',
    'The strip is still cut off, so the minus stays: the length left is ' + mx('2a − 3') + '. Check: ' + mx('3 × 2a − 3 × 3 = 6a − 9') + '.'
  ]),
  build(stage, ctl, ctx) {
    return factorCard(stage, ctl, ctx, { P: 6, Q: 9, g: 3, p: 2, q: 3, v: 'a', minus: true, live: true,
      area: { maxLen: 8, maxA: 3, h: 4.2 }, spec: R.a9,
      win: mx('6a − 9 = 3(2a − 3)') + '. The height 3 divides the whole rectangle and the strip, and the minus sign stays where it was.' });
  }
},

/* 7: the missing 1 */ {
  prompt: 'Factorise ' + mx('5x + 5') + ' fully.',
  why: () => whyBox(stillArea({ maxLen: 4, maxA: 5, h: 5 }, R.five('5', '', '1')), [
    'Both areas are 5 times something: ' + mx('5x = 5 × x') + ' and ' + mx('5 = 5 × 1') + '.',
    'The yellow part is 5 tall and 1 long. Leave out the 1 and that part is gone: ' + mx('5(x)') + ' is only ' + mx('5x') + '.'
  ]),
  build(stage, ctl, ctx) {
    return factorCard(stage, ctl, ctx, { P: 5, Q: 5, g: 5, p: 1, q: 1, v: 'x', fixB: true,
      area: { maxLen: 4, maxA: 5, h: 6.5 }, spec: R.five,
      pre: (a, b, k) => a === 5 && k === 0 ? mx('5(x + 0)') + ' is just ' + mx('5x') + ': the second 5 has vanished. The yellow part is still in the rectangle, so it needs a length. 5 ÷ 5 is not 0.' : null,
      win: mx('5x + 5 = 5(x + 1)') + '. 5 ÷ 5 = 1, so a 1 stays in the bracket. Without it you would have ' + mx('5(x) = 5x') + ', and the yellow part would be lost.' });
  }
},

/* 8 */ {
  bridge: true,
  prompt: 'Each time, the highest common factor went outside and you <b>divided every term</b> by it to fill the bracket. A term never divides away to nothing: ' + mx('5 ÷ 5 = 1') + '.',
  show(stage) {
    bridgeArea(stage, { maxLen: 4, maxA: 5, h: 5.5 }, R.five('5', '', '1'), mx('5x + 5 = 5(x + 1)'));
  }
},

/* 9: two letters, addition */ {
  prompt: 'Factorise ' + mx('4x + 4y') + ' fully.',
  sub: 'The blue length is ' + mx('x') + ' and the purple length is ' + mx('y') + '.',
  why: () => whyBox(stillArea({ maxLen: 7, maxA: 4, h: 4.4 }, R.xy('4')), [
    mx('4x') + ' is 4 rows of ' + mx('x') + ' and ' + mx('4y') + ' is 4 rows of ' + mx('y') + '. Both parts are 4 tall, so 4 is the common factor.',
    'The lengths ' + mx('x') + ' and ' + mx('y') + ' can be different numbers, so they stay as separate terms inside the bracket.'
  ]),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, { maxLen: 7, maxA: 4, h: 5.5 });
    const bl = makeBlanks(ctl, mx('4x + 4y = {}(x + y)'), ctx, () => draw());
    function draw() { const a = bl.vals()[0]; am.draw(R.xy(isNaN(a) ? '?' : String(a))); }
    draw();
    return {
      check() {
        const a = bl.vals()[0];
        if (isNaN(a)) { bl.mark('bad'); return 'Type a whole number in the box.'; }
        if (a === 4) return true;
        bl.mark('bad');
        if (a === 8) return '8 is 4 + 4. The two parts sit side by side and share one height, so the height is not added.';
        if (a === 16) return '16 is 4 × 4. Expand to check: 16 × ' + mx('x') + ' is ' + mx('16x') + ', not ' + mx('4x') + '.';
        if (a === 1) return mx('1(x + y)') + ' is just ' + mx('x + y') + '. Each part of this rectangle holds more than that.';
        if (a === 2) return mx('2(x + y)') + ' expands to ' + mx('2x + 2y') + ', which is half of what you need.';
        if (a <= 0) return 'The height is a positive whole number. What do ' + mx('4x') + ' and ' + mx('4y') + ' have in common?';
        return 'Expand to check: ' + a + ' × ' + mx('x') + ' is ' + mx(a + 'x') + '. You need ' + mx('4x') + '.';
      },
      win: () => mx('4x + 4y = 4(x + y)') + '. The letters are different, but both terms have 4 as a factor, and that is all a common factor needs.',
      won() { bl.mark('good'); bl.lock(); am.lock(); },
      solve() { bl.set([4]); }
    };
  }
},

/* 10: two letters, subtraction */ {
  prompt: 'Factorise ' + mx('10x − 15y') + ' fully.',
  sub: 'A rectangle of area ' + mx('10x') + ' has a strip of area ' + mx('15y') + ' cut off. Both share one height.',
  why: () => whyBox(stillArea({ maxLen: 10, maxA: 5, h: 4.5 }, R.cutY('5', mx('2x'), mx('3y'), mx('2x − 3y'))), [
    'The highest common factor of 10 and 15 is 5: ' + mx('10x ÷ 5 = 2x') + ' and ' + mx('15y ÷ 5 = 3y') + '.',
    'Each letter stays with its own term. Check: ' + mx('5 × 2x = 10x') + ' and ' + mx('5 × 3y = 15y') + '.'
  ]),
  build(stage, ctl, ctx) {
    return factorCard(stage, ctl, ctx, { P: 10, Q: 15, g: 5, p: 2, q: 3, v: 'x', w: 'y', minus: true,
      area: { maxLen: 10, maxA: 5, h: 5.5 }, spec: R.cutY,
      win: mx('10x − 15y = 5(2x − 3y)') + '. 5 is the highest common factor of 10 and 15. The letters and the minus sign stay where they were.' });
  }
},

/* 11: factorise, then expand to check */ {
  prompt: 'Factorise ' + mx('14x + 21') + ' fully.',
  why: () => whyBox(stillArea({ maxLen: 7, maxA: 7, h: 5.6 }, R.f21('7', mx('2x'), '3')), [
    'Factors of 14: 1, 2, 7, 14. Factors of 21: 1, 3, 7, 21. The biggest number in both lists is 7.',
    mx('14x ÷ 7 = 2x') + ' and ' + mx('21 ÷ 7 = 3') + ', so the lengths are ' + mx('2x') + ' and 3.'
  ]),
  then: {
    prompt: 'Now check it. Expand ' + mx('7(2x + 3)') + '.',
    reset: false,
    why: () => whyBox(stillArea({ maxLen: 7, maxA: 7, h: 5.6 }, R.f21('7', mx('2x'), '3')), [
      'Seven rows of ' + mx('2x') + ' make ' + mx('14x') + ', and seven rows of 3 make 21.',
      'Expanding undoes factorising. If you do not get back the expression you started with, the factorising has a mistake in it.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx('7(2x + 3) = {}x + {}'), ctx);
      return {
        check() {
          const [c, k] = bl.vals();
          if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
          if (c === 14 && k === 21) return true;
          bl.mark('bad');
          if (c === 14 && k === 3) return 'You multiplied the ' + mx('2x') + ' by 7 but not the 3. The yellow part is 7 tall and 3 long.';
          if (c === 9 || k === 10) return '7 + 2 is 9 and 7 + 3 is 10, but each part is a rectangle 7 tall. Multiply, don’t add.';
          if (c === 14) return 'The ' + mx('14x') + ' is right. Now the yellow part: 7 tall and 3 long.';
          if (k === 21) return 'The 21 is right. Now the blue part: 7 rows of ' + mx('2x') + '.';
          return 'The 7 multiplies each term in the bracket: 7 × ' + mx('2x') + ', then 7 × 3.';
        },
        win: () => mx('7 × 2x = 14x') + ' and ' + mx('7 × 3 = 21') + '. You are back at ' + mx('14x + 21') + ', so the factorising is right.',
        won() { bl.mark('good'); bl.lock(); },
        solve() { bl.set([14, 21]); }
      };
    }
  },
  build(stage, ctl, ctx) {
    return factorCard(stage, ctl, ctx, { P: 14, Q: 21, g: 7, p: 2, q: 3, v: 'x',
      area: { maxLen: 7, maxA: 7, h: 7 }, spec: R.f21,
      win: mx('14x + 21 = 7(2x + 3)') + '. 7 is the only number bigger than 1 that divides both 14 and 21.',
      recap: mx('14x + 21 = 7(2x + 3)') });
  }
},

/* 12: check by substituting */ {
  prompt: 'Another way to check is to substitute a number. When ' + mx('x = 2') + ', what is the value of ' + mx('6x + 12') + '?',
  why: () => whyBox(stillArea({ maxLen: 4, maxA: 6, h: 5.4 }, R.sub('12', '12')), [
    'Blue part: 6 rows of 2 is ' + mx('6 × 2 = 12') + '. Yellow part: 6 rows of 2 is 12.',
    mx('12 + 12 = 24') + ' squares altogether.'
  ]),
  then: {
    prompt: 'Now the factorised form. When ' + mx('x = 2') + ', what is the value of ' + mx('6(x + 2)') + '?',
    reset: false,
    why: () => whyBox(stillArea({ maxLen: 4, maxA: 6, h: 5.4 }, R.sub('12', '12')), [
      'The whole rectangle is 6 tall and ' + mx('2 + 2 = 4') + ' long: ' + mx('6 × 4 = 24') + '.',
      'These are the same 24 squares, counted as one block this time. A wrong answer such as ' + mx('6(x + 12)') + ' would give ' + mx('6 × 14 = 84') + '.'
    ]),
    build(stage, ctl, ctx, p1) {
      const ans = makeAnswer(ctl, 'Value of ' + mx('6(x + 2)'), ctx);
      return {
        check() {
          const v = ans.value();
          if (v === 24) return true;
          ans.mark('bad');
          if (isNaN(v)) return 'Type a whole number, using digits only.';
          if (v === 14) return '6 × 2 + 2 multiplies only the ' + mx('x') + ' by 6. Work out the bracket first, then multiply all of it.';
          if (v === 10) return '6 + 2 + 2 adds the 6. A number written in front of a bracket multiplies it.';
          if (v === 4) return 'That is the bracket, 2 + 2. Now multiply it by the 6 outside.';
          if (v === 12) return 'That is 6 × 2, one part only. The length is the whole bracket, 2 + 2.';
          return 'Work out the bracket first, ' + mx('x + 2') + ' with ' + mx('x = 2') + '. Then multiply by 6.';
        },
        win: () => 'Both forms give 24, as they should. Substituting catches a wrong factorisation, but not an unfinished one: ' + mx('2(3x + 6)') + ' also gives 24.',
        won() { ans.mark('good'); ans.lock(); p1.live.innerHTML = '<span class="lab">When ' + mx('x = 2') + '</span>' + mx('6 × 2 + 12 = 24') + ' &nbsp; ' + mx('6 × (2 + 2) = 24'); },
        solve() { ans.set(24); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const am = makeArea(stage, { maxLen: 4, maxA: 6, h: 6 });
    am.draw(R.sub(mx('6x'), '12')); am.lock();
    const live = h('<div class="live">' + mx('6x + 12 = 6(x + 2)') + '</div>');
    stage.append(live);
    const ans = makeAnswer(ctl, 'Value of ' + mx('6x + 12'), ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 24) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 74) return mx('6x') + ' means 6 × ' + mx('x') + ', not a 6 with a 2 written after it. Work out 6 × 2, then add 12.';
        if (v === 12) return 'That is one part only. The blue part and the yellow part both count.';
        if (v === 20) return '6 + 2 + 12 adds the 6 and the 2. ' + mx('6x') + ' means 6 × ' + mx('x') + '.';
        if (v === 14) return '2 + 12 counts one row of the blue part. It has 6 rows.';
        return 'Swap the ' + mx('x') + ' for 2: work out 6 × 2, then add 12.';
      },
      win: () => mx('6 × 2 + 12 = 12 + 12 = 24') + '. If ' + mx('6(x + 2)') + ' is the same expression, it has to give 24 as well.',
      won() { ans.mark('good'); ans.lock(); am.draw(R.sub('12', '12')); live.innerHTML = '<span class="lab">When ' + mx('x = 2') + '</span>' + mx('6 × 2 + 12 = 24'); },
      solve() { ans.set(24); },
      recap: () => 'When ' + mx('x = 2') + ', ' + mx('6x + 12 = 24'),
      live
    };
  }
},

/* 13: error analysis */ {
  prompt: 'Three students factorise ' + mx('12x + 8') + ' fully. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(stillArea({ maxLen: 5, maxA: 4, h: 4.4 }, R.t8()), [
    'Jess’s bracket would make the yellow part ' + mx('4 × 8 = 32') + ', not 8. Every term has to be divided by 4: ' + mx('8 ÷ 4 = 2') + '.',
    'Ruby’s ' + mx('2(6x + 4)') + ' has the right area, but ' + mx('6x + 4 = 2(3x + 2)') + ', so another 2 comes out: ' + mx('2 × 2 = 4') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const cl = makeClaims(ctl, [
      { who: 'Ruby', say: '“' + mx('12x + 8 = 2(6x + 4)') + '. 2 goes into both 12 and 8.”', agree: false,
        hint: 'It expands correctly. Now look inside the bracket: do 6 and 4 share a factor bigger than 1?',
        why: 'Correct, but not fully factorised: ' + mx('6x') + ' and 4 still share a factor of 2. Ruby took out a common factor, not the highest.' },
      { who: 'Noah', say: '“' + mx('12x + 8 = 4(3x + 2)') + '. 4 is the biggest number that goes into both.”', agree: true,
        hint: 'Expand Noah’s answer. Then check whether 3 and 2 share a factor bigger than 1.',
        why: mx('4 × 3x = 12x') + ' and ' + mx('4 × 2 = 8') + ', and 3 and 2 share no factor except 1.' },
      { who: 'Jess', say: '“' + mx('12x + 8 = 4(3x + 8)') + '. I divided by 4 and put the 4 out the front.”', agree: false,
        hint: 'Expand Jess’s answer. What is 4 × 8?',
        why: 'Jess divided only the first term. ' + mx('4(3x + 8)') + ' expands to ' + mx('12x + 32') + '. The 8 needs dividing by 4 as well.' }
    ], ctx);
    return Object.assign(cl, { win: () => 'Noah has it: ' + mx('12x + 8 = 4(3x + 2)') + '. Ruby took out a common factor that was not the highest, and Jess divided only the first term.' });
  }
},

/* 14: sort, fully factorised or not */ {
  prompt: 'Sort the expressions. Is each one fully factorised?',
  sub: 'Drag each one into a box, or tap one, then tap a box.',
  why: () => whyBox(
    stillArea({ maxLen: 10, maxA: 2, h: 1.8 }, lay(2, '2', [{ len: 4, kind: 'var', lab: mx('2x'), area: mx('4x') }, { len: 6, kind: 'num', lab: '6', area: '12' }], { grid: false })) +
    stillArea({ maxLen: 5, maxA: 4, h: 3.6 }, lay(4, '4', [{ len: 2, kind: 'var', lab: mx('x'), area: mx('4x') }, { len: 3, kind: 'num', lab: '3', area: '12' }], { grid: false })), [
    'To test a factorised expression, look only inside the bracket. In ' + mx('2(2x + 6)') + ', both lengths divide by 2, so the rectangle can be twice as tall: ' + mx('4(x + 3)') + '.',
    mx('6(2x + 3)') + ' is fully factorised, because 2 and 3 share no factor except 1. The 6 outside does not come into it.'
  ]),
  build(stage, ctl, ctx) {
    const items = [
      { e: '3(x + 4)', bin: 'yes', say: 'Inside the bracket the numbers are 1 and 4. Do they share a factor bigger than 1?' },
      { e: '2(2x + 6)', bin: 'no', say: 'Look inside the bracket, at 2 and 6. Is there a number bigger than 1 that divides both?' },
      { e: '5(x + 1)', bin: 'yes', say: 'Inside the bracket the numbers are 1 and 1. Can anything more come out?' },
      { e: '4(3x − 6)', bin: 'no', say: 'Look inside the bracket, at 3 and 6. Is there a number bigger than 1 that divides both?' },
      { e: '6(2x + 3)', bin: 'yes', say: 'Only the terms inside the bracket matter. Do 2 and 3 share a factor bigger than 1?' }
    ];
    const place = items.map(() => 'tray');
    let sel = null, locked = false;
    const bins = h('<div class="bins"><div class="bin" data-drop="yes"><button type="button" class="bin-h">Fully factorised</button><div class="bin-c"></div></div>' +
      '<div class="bin" data-drop="no"><button type="button" class="bin-h">More can come out</button><div class="bin-c"></div></div></div>');
    const tray = h('<div class="chips" data-drop="tray"></div>');
    stage.append(bins); ctl.append(tray);
    const hostOf = w => w === 'tray' ? tray : $('.bin[data-drop=' + w + '] .bin-c', bins);
    const chips = items.map((it, i) => {
      const c = h('<button type="button" class="chip">' + mx(it.e) + '</button>');
      c.onclick = () => { if (locked) return; sel = sel === i ? null : i; draw(); };
      draggable(c, { accept: ['yes', 'no', 'tray'], onDrop: t => move(i, t.getAttribute('data-drop')) });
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
        const w = items[wrong[0]];
        return plural(wrong.length, 'expression') + (wrong.length === 1 ? ' is' : ' are') + ' in the wrong box. ' + mx(w.e) + ': ' + w.say;
      },
      win: () => mx('2(2x + 6)') + ' still hides a 2 and ' + mx('4(3x − 6)') + ' still hides a 3. Fully factorised, they are ' + mx('4(x + 3)') + ' and ' + mx('12(x − 2)') + '. In the other three, the terms inside the bracket share no factor except 1.',
      won() { locked = true; chips.forEach(c => { c.classList.remove('sel', 'bad'); c.classList.add('good'); }); },
      solve() { items.forEach((it, i) => { place[i] = it.bin; }); sel = null; chips.forEach(c => c.classList.remove('bad')); draw(); }
    };
  }
},

/* 15: wrap-up. Student explanations against the standard method */ {
  prompt: 'Three students explain how to factorise fully. Who is right?',
  sub: 'Choose Agree or Disagree for each one.',
  why: () => whyBox(stillArea({ maxLen: 4, maxA: 5, h: 5 }, R.five('5', '', '1')), [
    'Jess lost the yellow part. It is 5 tall and 1 long, so it still holds 5 squares: ' + mx('5x + 5 = 5(x + 1)') + '.',
    'Ruby’s method can stop too early, at ' + mx('2(3x + 6)') + '. The highest common factor reaches ' + mx('6(x + 2)') + ' in one step.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const cl = makeClaims(ctl, [
      { who: 'Ruby', say: '“Find any number that goes into both terms and put it outside the bracket. Then you’re finished.”', agree: false,
        hint: 'Try Ruby’s method on ' + mx('6x + 12') + ', taking out 2. Is the result finished?',
        why: 'Any common factor gives a correct answer, but only the highest gives a fully factorised one: ' + mx('6x + 12 = 6(x + 2)') + ', not ' + mx('2(3x + 6)') + '.' },
      { who: 'Noah', say: '“Put the highest common factor outside, then divide every term by it to fill the bracket.”', agree: true,
        hint: 'Try Noah’s method on ' + mx('8x + 12') + ', then expand to check.',
        why: 'This is the standard method: ' + mx('8x + 12 = 4(2x + 3)') + ', because ' + mx('8x ÷ 4 = 2x') + ' and ' + mx('12 ÷ 4 = 3') + '.' },
      { who: 'Jess', say: '“In ' + mx('5x + 5') + ' the 5 comes out the front, so nothing is left of the second term. It’s ' + mx('5x') + '.”', agree: false,
        hint: 'Test Jess’s answer with ' + mx('x = 1') + '. Do ' + mx('5x + 5') + ' and ' + mx('5x') + ' give the same value?',
        why: '5 ÷ 5 is 1, not nothing: ' + mx('5x + 5 = 5(x + 1)') + '. When ' + mx('x = 1') + ', ' + mx('5x + 5') + ' is 10 but ' + mx('5x') + ' is 5.' }
    ], ctx);
    return Object.assign(cl, { win: () => 'Noah has the standard method: take out the highest common factor, divide every term by it, then expand to check.' });
  }
}
];

const SECTIONS = [[0, 'Many heights'], [2, 'Fully factorised'], [5, 'Subtraction'], [6, 'The 1'], [8, 'Two letters'], [10, 'Checking'], [12, 'Spot the error'], [14, 'Wrap-up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'To factorise fully, take out the highest common factor.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  // Small area models: 'split' a(b + c), 'tall' the tallest height, 'one' a part 1 long, 'cut' a strip removed.
  const mini = t => '<svg class="mini" viewBox="0 0 46 30" aria-hidden="true">' +
    (t === 'cut' ? '<rect class="v" x="2" y="2" width="30" height="26"/><rect class="c" x="32" y="2" width="12" height="26"/><rect class="o" x="2" y="2" width="42" height="26"/>'
     : t === 'tall' ? '<rect class="v" x="11" y="2" width="12" height="26"/><rect class="n" x="23" y="2" width="12" height="26"/><rect class="o" x="11" y="2" width="24" height="26"/>'
     : t === 'one' ? '<rect class="v" x="6" y="2" width="26" height="26"/><rect class="n" x="32" y="2" width="8" height="26"/><rect class="o" x="6" y="2" width="34" height="26"/>'
     : '<rect class="v" x="2" y="8" width="24" height="14"/><rect class="n" x="26" y="8" width="18" height="14"/><rect class="o" x="2" y="8" width="42" height="14"/>') + '</svg>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li><span class="art">' + mini('split') + '</span><span>Factorising turns a sum into a product: the areas ' + mx('8x + 12') + ' become height × length, ' + mx('4(2x + 3)') + '.</span></li>' +
    '<li><span class="art">' + mini('tall') + '</span><span>Use the <b>highest</b> common factor: ' + mx('6x + 12 = 6(x + 2)') + ', not ' + mx('2(3x + 6)') + '.</span></li>' +
    '<li><span class="art">' + mini('one') + '</span><span>Divide <b>every</b> term, and keep the 1: ' + mx('5x + 5 = 5(x + 1)') + '.</span></li>' +
    '<li><span class="art">' + mini('cut') + '</span><span>Check by expanding or by substituting a number. A minus sign stays where it was: ' + mx('6a − 9 = 3(2a − 3)') + '.</span></li></ul>'));
}
