/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// "4a + 3 - a" -> maths markup. Every lower-case letter is a variable (y gets its own colour); "-" becomes a minus sign.
function mx(s) {
  return '<span class="m">' + String(s).replace(/-/g, '−').replace(/[a-z]/g, c => '<i class="v' + (c === 'y' ? ' y' : '') + '">' + c + '</i>') + '</span>';
}

/* ---------- drawn objects ---------- */
function marbleG(cx, cy, r, cls) {
  return '<g class="mb' + (cls ? ' ' + cls : '') + '"><circle class="mb-b" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>' +
    '<ellipse class="mb-h" cx="' + (cx - r * 0.32) + '" cy="' + (cy - r * 0.36) + '" rx="' + (r * 0.28) + '" ry="' + (r * 0.18) + '"/></g>';
}
// A 62 x 70 bag with its top-left corner at (x, y). o.inside = n draws a see-through bag holding n marbles.
function bagG(x, y, o) {
  o = o || {};
  const xray = o.inside != null;
  let g = '<g class="bag' + (o.y ? ' y' : '') + (xray ? ' xray' : '') + '" transform="translate(' + x + ',' + y + ')">' +
    '<path class="bag-neck" d="M20 16 L15 4 Q23 9 31 4 Q39 9 47 4 L42 16 Z"/>' +
    '<path class="bag-body" d="M19 15 C8 25 3 40 5 52 C7 64 18 69 31 69 C44 69 55 64 57 52 C59 40 54 25 43 15 Z"/>' +
    '<rect class="bag-tie" x="17" y="12" width="28" height="6.5" rx="3.2"/>';
  if (xray) {
    for (let k = 0; k < o.inside; k++) {
      const row = Math.floor(k / 4), inRow = Math.min(4, o.inside - row * 4), col = k % 4;
      g += marbleG(31 + (col - (inRow - 1) / 2) * 11, 59 - row * 11, 5);
    }
  } else if (o.body) {
    g += '<text class="bag-txt" x="31" y="53" text-anchor="middle">' + o.body + '</text>';
  }
  if (o.tag) g += '<g class="bag-tag"><line x1="44" y1="14" x2="52" y2="8"/><rect x="45" y="-7" width="21" height="19" rx="5"/><text x="55.5" y="7.5" text-anchor="middle">' + o.tag + '</text></g>';
  return g + '</g>';
}
const SVG_MARBLE = '<svg viewBox="0 0 30 30" aria-hidden="true">' + marbleG(15, 15, 12.5) + '</svg>';
const svgBag = o => '<svg viewBox="-5 -10 76 83" aria-hidden="true">' + bagG(0, 0, o) + '</svg>';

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

/* ---------- like terms ---------- */
// Bags for this lesson: kind 'x' is a blue bag, kind 'y' a purple bag. inside = n draws it see-through.
const bagSvg = (kind, inside) => svgBag({ tag: kind, y: kind === 'y', inside });
const marbles = n => '<div class="mbs">' + ('<div class="it smb">' + SVG_MARBLE + '</div>').repeat(n) + '</div>';
const num = n => n < 0 ? '−' + (-n) : String(n);

// Typed linear expressions: "4a + 3 - a - 5" -> [{c: 4, v: 'a'}, {c: 3, v: ''}, {c: -1, v: 'a'}, {c: -5, v: ''}]. null if unreadable.
function parseLin(s) {
  s = String(s).replace(/[−–]/g, '-').replace(/[×*·]/g, '').replace(/\s+/g, '').toLowerCase();
  if (!s) return null;
  const re = /([+-])?(\d+)?([a-z]*)/y, out = [];
  let i = 0;
  while (i < s.length) {
    re.lastIndex = i;
    const m = re.exec(s);
    if (!m || (!m[2] && !m[3]) || (!m[1] && out.length)) return null;
    out.push({ c: (m[1] === '-' ? -1 : 1) * (m[2] ? +m[2] : 1), v: m[3].split('').sort().join('') });
    i = re.lastIndex;
  }
  return out;
}
const collect = t => { const m = {}; t.forEach(z => { m[z.v] = (m[z.v] || 0) + z.c; }); Object.keys(m).forEach(k => { if (!m[k]) delete m[k]; }); return m; };
const same = (a, b) => [...new Set(Object.keys(a).concat(Object.keys(b)))].every(k => (a[k] || 0) === (b[k] || 0));
const isSimple = t => new Set(t.map(z => z.v)).size === t.length && t.every(z => z.c !== 0);
const evalT = (t, vals) => t.reduce((s, z) => s + z.c * z.v.split('').reduce((p, l) => p * (vals[l] != null ? vals[l] : 3), 1), 0);
const fmtT = t => t.map((z, i) => { const a = Math.abs(z.c), body = (a === 1 && z.v ? '' : a) + z.v; return i === 0 ? (z.c < 0 ? '−' : '') + body : (z.c < 0 ? ' − ' : ' + ') + body; }).join('');
const TESTS = [{ a: 2, x: 2, y: 3 }, { a: 5, x: 5, y: 1 }, { a: 1, x: 1, y: 4 }];
const at = (p, letters) => mx(letters.map(l => l + ' = ' + p[l]).join(', '));

function makeExpr(host, label, ctx) {
  const row = h('<div class="answer"><label for="ex">' + label + '</label><input id="ex" class="wide" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="32"></div>');
  const prev = h('<div class="live"></div>');
  const inp = $('input', row);
  const paint = () => {
    const t = parseLin(inp.value);
    prev.innerHTML = !inp.value.trim() ? '<small>Type terms like 3x or −2. Use the minus key for −.</small>' : t ? '<span class="lab">You typed</span>' + mx(fmtT(t)) : '<small>The marker can’t read that yet.</small>';
  };
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); paint(); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  paint();
  host.append(row, prev);
  return {
    terms: () => parseLin(inp.value),
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; paint(); },
    lock: () => { inp.disabled = true; }
  };
}

// "Simplify ..." card. Any equivalent answer in simplest form is accepted; wrong: [[collected terms, feedback], ...].
function simpCard(cfg) {
  return function (stage, ctl, ctx) {
    stage.append(h('<div class="live big">' + mx(cfg.expr) + '</div>'));
    const ex = makeExpr(ctl, 'Simplest form', ctx);
    const orig = parseLin(cfg.expr), want = collect(orig);
    const letters = [...new Set(cfg.expr.replace(/[^a-z]/g, ''))].sort();
    function judge() {
      const t = ex.terms();
      if (!t) return 'The marker can’t read that. Type terms like ' + mx('3x') + ' or ' + mx('-2') + ', joined by + or −.';
      const got = collect(t);
      if (same(got, want)) return isSimple(t) ? true : 'That has the right value, but it still has like terms to combine. Write each kind of term only once.';
      if (Object.keys(got).some(k => k.length > 1)) return 'Your answer has letters multiplied together, like ' + mx('xy') + '. Adding terms never multiplies their letters. Unlike terms just stay apart.';
      if (Object.keys(got).some(k => k && !letters.includes(k))) return 'Your answer uses a letter that isn’t in ' + mx(cfg.expr) + '.';
      const w = cfg.wrong.find(p => same(p[0], got));
      if (w) return w[1];
      const p = TESTS.find(q => evalT(t, q) !== evalT(orig, q));
      return 'Test it with ' + at(p, letters) + '. ' + mx(cfg.expr) + ' gives ' + num(evalT(orig, p)) + ', but your answer gives ' + num(evalT(t, p)) + '.';
    }
    return {
      check() { const r = judge(); if (r !== true) ex.mark('bad'); return r; },
      win: cfg.win,
      won() { ex.mark('good'); ex.lock(); },
      solve() { ex.set(cfg.ans); }
    };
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

/* ---------- Why? panel diagrams ---------- */
// Maths inside an SVG <text>: letters italic (y purple), "-" as a minus sign.
const st = s => String(s).replace(/-/g, '−').replace(/[a-z]/g, c => '<tspan class="sv' + (c === 'y' ? ' y' : '') + '">' + c + '</tspan>');
// A row of see-through bags and loose marbles. items: { k: 'x' | 'y' | 'm', inside: n, off: true (taken away) }
function whyBags(items) {
  let x = 0, g = '';
  items.forEach(it => {
    let s, cross;
    if (it.k === 'm') { s = marbleG(x + 12, 57, 11); cross = 'M' + (x + 2) + ' 67 L' + (x + 22) + ' 47'; x += 27; }
    else { s = bagG(x, 0, { tag: it.k, y: it.k === 'y', inside: it.inside }); cross = 'M' + (x + 4) + ' 68 L' + (x + 58) + ' 8'; x += 72; }
    g += it.off ? '<g class="w-off">' + s + '</g><path class="w-x" d="' + cross + '"/>' : s;
  });
  return '<svg class="wsvg bags" viewBox="-4 -12 ' + (x + 6) + ' 86" aria-hidden="true">' + g + '</svg>';
}
// A small area model. parts: [{ w, kind: 'v' | 'n' | 'c', top, area }], w in any unit; o.bot labels the whole length; o.W, o.H size it.
function whyArea(a, parts, o) {
  o = o || {};
  const L = 38, T = 24, W = o.W || 290, H = o.H || 64, sum = parts.reduce((s, p) => s + p.w, 0);
  let x = L, g = '';
  parts.forEach(p => {
    const w = W * p.w / sum;
    g += '<rect class="wa-' + p.kind + '" x="' + x + '" y="' + T + '" width="' + w + '" height="' + H + '"/>' +
      '<text x="' + (x + w / 2) + '" y="' + (T - 7) + '" text-anchor="middle">' + st(p.top) + '</text>' +
      '<text class="wa-a" x="' + (x + w / 2) + '" y="' + (T + H / 2 + 6) + '" text-anchor="middle">' + st(p.area) + '</text>';
    x += w;
  });
  g += '<rect class="wa-o" x="' + L + '" y="' + T + '" width="' + W + '" height="' + H + '"/>' +
    '<text x="' + (L - 9) + '" y="' + (T + H / 2 + 5) + '" text-anchor="end">' + a + '</text>';
  if (o.bot) g += '<path class="wa-b" d="M' + L + ' ' + (T + H + 5) + ' v6 h' + W + ' v-6"/><text x="' + (L + W / 2) + '" y="' + (T + H + 27) + '" text-anchor="middle">' + st(o.bot) + '</text>';
  return '<svg class="wsvg area" viewBox="0 0 340 ' + (o.bot ? 122 : 96) + '" aria-hidden="true">' + g + '</svg>';
}
// Terms sorted into their kinds: rows of [kind, [terms], total].
const whyTerms = rows => '<div class="wt">' + rows.map(r => '<div class="wt-row"><span class="wt-k">' + r[0] + '</span>' +
  r[1].map(t => '<span class="wt-c ' + r[3] + '">' + mx(t) + '</span>').join('') + '<span class="wt-eq">make</span><b>' + mx(r[2]) + '</b></div>').join('') + '</div>';
const wl = (...lines) => lines.map(l => '<p class="wl">' + l + '</p>').join('');

// A chain of equal expressions that may wrap at each equals sign on a narrow screen.
const eq = (...parts) => parts.map(mx).join(' = ');

/* ---------- factorising ---------- */
// A typed factorising card: P·v ± Q·w = [g]([p]v ± [q]w). The rectangle's height and lengths show what is typed.
// The marker checks the fully factorised form itself, not just an equivalent one.
// c: { P, Q, g, p, q, v, w, minus, fixB (no box for p: it is 1), area, spec(A, B, C, K), live, pre(a, b, k), win }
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
  return {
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
    solve() { bl.set(c.fixB ? [c.g, c.q] : [c.g, c.p, c.q]); }
  };
}

/* ---------- multiplication grid (box method) ---------- */
// One row, two cells. The row heading is the number outside the bracket, sign included; the column headings are the
// terms inside it, signs included; each cell is row heading × column heading.
// Blue heading = a term in x, yellow = a known number, purple = a term in y.
const INPUT = '\u0000input';
// A term with its sign: tm(-4, '') = '−4', tm(5, '') = '+5', tm(1, 'x', true) = 'x' (first: no plus sign).
const tm = (c, v, first) => { const a = Math.abs(c); return (c < 0 ? '−' : first ? '' : '+') + (a === 1 && v ? '' : a) + v; };
const kindOf = v => v === 'y' ? 'var2' : v ? 'var' : 'num';
const plain = s => String(s == null ? '' : s).replace(/<[^>]*>/g, '');
// A grid item. out: number (or a string such as '?'); cols: [[coefficient, letter], ...]; cells: maths strings,
// INPUT for a typing box, or left out for '?'.
function G(out, cols, cells) {
  return { out: mx(typeof out === 'string' ? out : num(out)),
    cols: cols.map((c, i) => ({ lab: mx(tm(c[0], c[1], i === 0)), kind: kindOf(c[1]) })),
    cells: cells || cols.map(() => '?') };
}
// items: grid items from G(), or { txt: html, kind } for a term that sits beside a grid. Returns HTML.
function boxHTML(items) {
  return '<div class="bx-row">' + items.map(it => {
    if (it.txt != null) return '<span class="bx-txt' + (it.kind ? ' ' + it.kind : '') + '">' + it.txt + '</span>';
    const typing = it.cells.includes(INPUT);
    const label = 'Multiplication grid. Row heading ' + plain(it.out) + '. Column headings ' + it.cols.map(c => plain(c.lab)).join(' and ') + '.' +
      (typing ? '' : ' Cells: ' + it.cells.map(c => c === '?' ? 'not shown' : plain(mx(c))).join(' and ') + '.');
    return '<div class="bx" role="' + (typing ? 'group' : 'img') + '" aria-label="' + label + '">' +
      '<span class="bx-x" aria-hidden="true">×</span>' + it.cols.map(c => '<span class="bx-ch ' + c.kind + '">' + c.lab + '</span>').join('') +
      '<span class="bx-rh">' + it.out + '</span>' +
      it.cells.map((c, i) => '<span class="bx-c">' + (c === INPUT
        ? '<input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="6" aria-label="Cell: ' + plain(it.out) + ' times ' + plain(it.cols[i].lab) + '">'
        : mx(c)) + '</span>').join('') + '</div>';
  }).join('') + '</div>';
}
const lead = n => ({ txt: mx(n), kind: 'num' });

// Feedback for one wrong cell. t is the typed term, col the column heading, out the row heading.
function cellMsg(out, col, t, i) {
  const head = tm(col.c, col.v, true), e = out * col.c;
  const prod = mx(num(out) + ' × ' + (col.c < 0 ? '(' + head + ')' : head));
  const where = i === 0 ? 'first' : 'second';
  if (t.v !== col.v) return col.v ? 'The ' + where + ' cell is ' + prod + ', so it needs the letter.' : 'The ' + where + ' cell is ' + prod + ': two numbers multiplied, so it has no letter.';
  if (t.c === -e) return out < 0 && col.c < 0
    ? 'Look at the ' + where + ' cell: ' + prod + '. Both numbers are negative. What sign does a negative times a negative give?'
    : 'Check the sign in the ' + where + ' cell. It is ' + prod + ', with both signs included.';
  if (t.c === col.c) return 'The ' + where + ' cell repeats its column heading. Multiply the heading by the ' + num(out) + ' outside: ' + prod + '.';
  if (t.c === out + col.c) return 'You added in the ' + where + ' cell. A grid multiplies: ' + prod + '.';
  return 'Check the ' + where + ' cell. It is ' + prod + '.';
}

// A card where the student types one term into each cell of the grid. cfg: { out, cols: [[c, v], [c, v]], expr, win }
function cellBuild(cfg) {
  return function (stage, ctl, ctx) {
    const cols = cfg.cols.map(c => ({ c: c[0], v: c[1] }));
    const want = cols.map(c => ({ c: cfg.out * c.c, v: c.v }));
    const hold = h('<div class="bx-hold"></div>'), live = h('<div class="live"></div>');
    stage.append(hold, live);
    hold.innerHTML = boxHTML([G(cfg.out, cfg.cols, cols.map(() => INPUT))]);
    const inps = [...hold.querySelectorAll('input')];
    const read = () => inps.map(n => { const t = parseLin(n.value); return t && t.length === 1 ? t[0] : null; });
    function paint() {
      const ts = read();
      live.innerHTML = mx(cfg.expr) + ' = ' + (ts.every(Boolean) ? mx(fmtT(ts)) : '<span class="bx-dots">…</span>');
    }
    inps.forEach(n => {
      n.addEventListener('input', () => { n.classList.remove('bad', 'good'); paint(); ctx.touch(inps.every(k => k.value.trim() !== '')); });
      n.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
    });
    paint();
    return {
      check() {
        const ts = read();
        const unread = ts.map((t, i) => t ? -1 : i).filter(i => i >= 0);
        if (unread.length) { unread.forEach(i => inps[i].classList.add('bad')); return 'Type one term in each cell, like ' + mx('4x') + ' or ' + mx('-7') + '.'; }
        const bad = ts.map((t, i) => t.c === want[i].c && t.v === want[i].v ? -1 : i).filter(i => i >= 0);
        if (!bad.length) return true;
        bad.forEach(i => inps[i].classList.add('bad'));
        const i = bad[0], t = ts[i], col = cols[i];
        // the target misconception: the negative reaches the first term only
        if (bad.length === 1 && i === 1 && t.v === col.v && t.c === -want[1].c && cfg.out < 0 && col.c > 0)
          return 'The first cell is right, but the negative stopped there. The ' + num(cfg.out) + ' multiplies <b>every</b> term in the bracket, so the second cell is ' + mx(num(cfg.out) + ' × ' + col.c) + '.';
        return cellMsg(cfg.out, col, t, i);
      },
      win: cfg.win,
      won() { inps.forEach(n => { n.classList.remove('bad'); n.classList.add('good'); n.disabled = true; }); },
      solve() { inps.forEach((n, i) => { n.value = tm(want[i].c, want[i].v, true); }); paint(); }
    };
  };
}

// A card where the grid is empty and the student types the whole answer in simplest form (any order of terms).
// cfg: { expr, want, items(solved) -> grid items, line, wrong: [['13 - x', feedback], ...], win }
function exprBuild(cfg) {
  return function (stage, ctl, ctx) {
    const hold = h('<div class="bx-hold"></div>'), live = h('<div class="live"></div>');
    stage.append(hold, live);
    hold.innerHTML = boxHTML(cfg.items(false));
    const ex = makeExpr(ctl, 'Simplest form', ctx);
    const orig = parseLin(cfg.want), want = collect(orig);
    const letters = Object.keys(want).filter(k => k).sort();
    const shown = mx(cfg.expr);
    function judge() {
      const t = ex.terms();
      if (!t) return 'The marker can’t read that. Type terms like ' + mx('3x') + ' or ' + mx('-2') + ', joined by + or −, with no brackets.';
      const got = collect(t);
      if (same(got, want)) return isSimple(t) ? true : 'That has the right value, but it still has like terms to collect. Write each kind of term only once.';
      if (Object.keys(got).some(k => k.length > 1)) return 'Your answer has letters multiplied together. Adding and subtracting terms never multiplies their letters.';
      if (Object.keys(got).some(k => k && !letters.includes(k))) return 'Your answer uses a letter that isn’t in ' + shown + '.';
      const w = cfg.wrong.find(p => same(collect(parseLin(p[0])), got));
      if (w) return w[1];
      const p = TESTS.find(q => evalT(t, q) !== evalT(orig, q)) || TESTS[0];
      return 'Test it with ' + at(p, letters) + '. ' + shown + ' gives ' + num(evalT(orig, p)) + ', but your answer gives ' + num(evalT(t, p)) + '.';
    }
    return {
      check() { const r = judge(); if (r !== true) ex.mark('bad'); return r; },
      win: cfg.win,
      won() { ex.mark('good'); ex.lock(); hold.innerHTML = boxHTML(cfg.items(true)); live.innerHTML = cfg.line; },
      solve() { ex.set(cfg.want); }
    };
  };
}

const SIGN = 'The minus is already in front of the box. Type the strip’s area with no sign.';
const LT = 'like-terms', AM = 'area-model-expansion', FZ = 'factorising', NG = 'expanding-with-negatives';

// Rectangles and grids drawn on a card and again in its Why? panel.
const R18 = (A, B, C) => lay(6, A, [{ len: 4, kind: 'var', lab: B, area: mx('12x') }, { len: 3, kind: 'num', lab: C, area: '18' }], { grid: false });
const R8 = (A, B, C) => lay(4, A, [{ len: 5, kind: 'var', lab: B, area: mx('20x') }, { len: 2, kind: 'num', lab: C, area: '8' }], { grid: false });
const R6 = (A, B, C) => lay(6, A, [{ len: 3, kind: 'var', lab: mx('x'), area: mx('6x') }, { len: 1, kind: 'num', lab: C, area: '6' }], { grid: false });
const gNeg = s => [G(-4, [[1, 'x'], [3, '']], s ? ['-4x', '-12'] : null)];
const gSub = s => [lead('12'), G(-3, [[1, 'x'], [2, '']], s ? ['-3x', '-6'] : null)];
const gTwo = s => [G(4, [[1, 'x'], [1, '']], s ? ['4x', '4'] : null), G(-1, [[1, 'x'], [-6, '']], s ? ['-x', '6'] : null)];

/* ---------- cards ---------- */

const cards = [

/* 1 */ {
  bridge: true,
  prompt: 'Level Check: Expressions in Year 8',
  sub: 'There are 10 questions, mixed from Like terms, Expanding with the area model, Factorising and Expanding with negatives. After two tries, the check shows the answer and moves on.'
},

/* 2: like terms combine, loose marbles stay apart (target: 3x + 4 + 2x = 9x) */ {
  from: LT,
  prompt: 'This mat shows ' + mx('3x + 4 + 2x') + '. What is it in simplest form?',
  sub: 'Each blue bag holds ' + mx('x') + ' marbles.',
  why: () => whyBags([{ k: 'x', inside: 2 }, { k: 'x', inside: 2 }, { k: 'x', inside: 2 }, { k: 'm' }, { k: 'm' }, { k: 'm' }, { k: 'm' }, { k: 'x', inside: 2 }, { k: 'x', inside: 2 }]) +
    wl('Try ' + mx('x = 2') + ': the mat holds 3 × 2 + 4 + 2 × 2 = 14 marbles, and ' + mx('5x + 4') + ' is 10 + 4 = 14.',
       mx('9x') + ' would be 9 × 2 = 18. The bags are like terms, so they combine. The loose marbles are a different kind.'),
  build(stage, ctl, ctx) {
    const bags = n => ('<div class="it sbag">' + bagSvg('x') + '</div>').repeat(n);
    stage.append(h('<div class="mat">' + bags(3) + marbles(4) + bags(2) + '</div>'));
    const ch = makeChoices(ctl, [mx('9x'), mx('6x + 4'), mx('5x + 4'), mx('3x + 6')], ctx);
    $('.choices', ctl).classList.add('four');
    const why = [
      'That adds the 4 loose marbles to the bags. Try ' + mx('x = 2') + ': the mat holds 3 × 2 + 4 + 2 × 2 = 14 marbles, but ' + mx('9x') + ' is 9 × 2 = 18.',
      '3 bags and 2 more bags are added together, not multiplied. Count the blue bags on the mat.',
      '',
      mx('2x') + ' means 2 blue bags, not 2 loose marbles. It joins the other blue bags, not the 4.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('3x + 2x = 5x') + ', and the 4 loose marbles stay apart: ' + mx('5x + 4') + '. Bags and loose marbles are different kinds, so ' + mx('5x') + ' and 4 are not like terms.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 3: expanding, the height multiplies both parts */ {
  from: AM,
  prompt: 'Expand ' + mx('4(3x + 5)') + '.',
  sub: 'The blue length is ' + mx('3x') + ' and the yellow length is 5.',
  why: () => whyArea(4, [{ w: 6, kind: 'v', top: '3x', area: '12x' }, { w: 5, kind: 'n', top: '5', area: '20' }]) +
    wl('Blue part: 4 × ' + mx('3x = 12x') + '. Yellow part: 4 × 5 = 20.', 'The 4 multiplies both parts, so ' + mx('4(3x + 5) = 12x + 20') + '.'),
  build(stage, ctl, ctx) {
    let solved = false;
    const am = makeArea(stage, { maxLen: 11, maxA: 4, h: 6.5 });
    const bl = makeBlanks(ctl, mx('4(3x + 5) = {}x + {}'), ctx);
    function draw() {
      am.draw(lay(4, '4', [{ len: 6, kind: 'var', lab: mx('3x'), area: solved ? mx('12x') : '?' }, { len: 5, kind: 'num', lab: '5', area: solved ? '20' : '?' }], { grid: false, ticks: [2, 4] }));
    }
    draw();
    return {
      check() {
        const [c, k] = bl.vals();
        if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
        if (c === 12 && k === 20) return true;
        bl.mark('bad');
        if (c === 12 && k === 5) return 'You multiplied the ' + mx('3x') + ' by 4 but not the 5. The yellow part is 4 tall and 5 long, so its area is 4 × 5, not 5.';
        if (c === 12 && k === 9) return '9 is 4 + 5. The yellow part is 4 by 5, so multiply.';
        if (c === 12) return 'The ' + mx('12x') + ' is right. Now the yellow part: it is 4 tall and 5 long.';
        if (c === 7) return '7 is 4 + 3. The blue part is 4 rows of ' + mx('3x') + ', so multiply: 4 × ' + mx('3x') + '.';
        if (c === 4) return 'The blue length is ' + mx('3x') + ', not ' + mx('x') + '. Four rows of ' + mx('3x') + ' make how many ' + mx('x') + '?';
        if (k === 20) return 'The 20 is right. The blue part is 4 rows of ' + mx('3x') + ', so the 4 multiplies the ' + mx('3x') + ' too.';
        return 'The 4 multiplies each part of the length: 4 × ' + mx('3x') + ', then 4 × 5.';
      },
      win: () => mx('4(3x + 5) = 12x + 20') + '. The 4 multiplies both the ' + mx('3x') + ' and the 5: the areas are now written inside the rectangle.',
      won() { solved = true; bl.mark('good'); bl.lock(); draw(); },
      solve() { bl.set([12, 20]); }
    };
  }
},

/* 4: a negative outside reaches every term (target: −4x + 12) */ {
  from: NG,
  prompt: 'Fill in the grid to expand ' + mx('-4(x + 3)') + '.',
  sub: 'Each cell is the row heading times the column heading, signs included.',
  why: () => boxHTML(gNeg(true)) +
    wl(mx('-4 × x = -4x') + ' and ' + mx('-4 × 3 = -12') + '. The −4 multiplies both terms in the bracket.',
       'Check with ' + mx('x = 1') + ': ' + mx('-4 × (1 + 3) = -16') + ' and ' + mx('-4 - 12 = -16') + '.'),
  build: cellBuild({
    out: -4, cols: [[1, 'x'], [3, '']], expr: '-4(x + 3)',
    win: () => mx('-4(x + 3) = -4x - 12') + '. The −4 multiplies the ' + mx('x') + ' <b>and</b> the 3, so both terms come out negative.'
  })
},

/* 5: factorise fully (target: stopping at a common factor that is not the highest) */ {
  from: FZ,
  prompt: 'Factorise ' + mx('12x + 18') + ' fully.',
  sub: 'The number outside the bracket is the height. The bracket holds the two lengths.',
  why: () => whyArea(6, [{ w: 4, kind: 'v', top: '2x', area: '12x' }, { w: 3, kind: 'n', top: '3', area: '18' }]) +
    wl('The common factors of 12 and 18 are 1, 2, 3 and 6. The highest, 6, is the height.',
       mx('12x ÷ 6 = 2x') + ' and 18 ÷ 6 = 3, so ' + mx('12x + 18 = 6(2x + 3)') + '. 2 and 3 share no factor except 1.'),
  build(stage, ctl, ctx) {
    return factorCard(stage, ctl, ctx, { P: 12, Q: 18, g: 6, p: 2, q: 3, v: 'x', live: true,
      area: { maxLen: 7, maxA: 6, h: 5 }, spec: R18,
      win: mx('12x + 18 = 6(2x + 3)') + '. 6 is the highest common factor of 12 and 18, and each term was divided by 6. ' + mx('2(6x + 9)') + ' and ' + mx('3(4x + 6)') + ' have the same value but stop too early.' });
  }
},

/* 6: collecting with two letters, x meaning 1x, and a term below zero */ {
  from: LT,
  prompt: 'Simplify ' + mx('x + 6y − 4x − 2y') + '.',
  sub: 'Combine the like terms. A term can end up with a negative number in front.',
  why: () => whyTerms([[mx('x') + ' terms', ['x', '-4x'], '-3x', 'v'], [mx('y') + ' terms', ['+6y', '-2y'], '4y', 'y']]) +
    wl(mx('x') + ' on its own means ' + mx('1x') + ', so ' + mx('x − 4x = -3x') + '. Also ' + mx('6y − 2y = 4y') + '.', 'So ' + mx('x + 6y − 4x − 2y = -3x + 4y') + '.'),
  build: simpCard({
    expr: 'x + 6y - 4x - 2y', ans: '-3x + 4y',
    wrong: [
      [{ x: 5, y: 4 }, 'The ' + mx('4x') + ' has a minus in front of it: ' + mx('x − 4x') + ', not ' + mx('x + 4x') + '.'],
      [{ x: 3, y: 4 }, mx('x − 4x') + ': you have 1 and take away 4. That is more than you have, so the ' + mx('x') + ' term goes below zero.'],
      [{ x: -3, y: 8 }, 'The ' + mx('2y') + ' has a minus in front of it: ' + mx('6y − 2y') + ', not ' + mx('6y + 2y') + '.'],
      [{ x: -4, y: 4 }, mx('x') + ' on its own means ' + mx('1x') + ': one blue bag. ' + mx('1x − 4x') + ' is not ' + mx('-4x') + '.'],
      [{ x: -4, y: 8 }, mx('x') + ' on its own means ' + mx('1x') + ', and the ' + mx('2y') + ' has a minus in front of it.'],
      [{ x: 5, y: 8 }, 'Both minus signs went missing. The terms are ' + mx('x, +6y, -4x') + ' and ' + mx('-2y') + '.'],
      [{ x: 3, y: 8 }, 'Look at the sign in front of each term. The terms are ' + mx('x, +6y, -4x') + ' and ' + mx('-2y') + '.'],
      [{ x: -3, y: -4 }, 'The ' + mx('6y') + ' has a plus in front of it: ' + mx('6y − 2y') + '. Take 2 away from 6. Is that below zero?'],
      [{ x: 3, y: -4 }, 'Both signs are the wrong way round. Work out ' + mx('x − 4x') + ' and ' + mx('6y − 2y') + ' again. Which one goes below zero?']
    ],
    win: () => mx('x − 4x = -3x') + ' and ' + mx('6y − 2y = 4y') + ', so the answer is ' + mx('-3x + 4y') + '. Writing ' + mx('4y − 3x') + ' is just as good: each term keeps its sign.'
  })
},

/* 7: expanding with a strip cut off */ {
  from: AM,
  prompt: 'Expand ' + mx('5(2x − 3)') + '.',
  sub: 'The blue length is ' + mx('2x') + ' with 3 cut off the end.',
  why: () => whyArea(5, [{ w: 5, kind: 'v', top: '2x - 3', area: '10x - 15' }, { w: 3, kind: 'c', top: '3', area: '15' }], { bot: '2x' }) +
    wl('Whole rectangle: 5 × ' + mx('2x = 10x') + '. Strip cut off: 5 × 3 = 15.', 'What is left is ' + mx('5(2x − 3) = 10x − 15') + '.'),
  build(stage, ctl, ctx) {
    let solved = false;
    const am = makeArea(stage, { maxLen: 8, maxA: 5, h: 6.5 });
    const bl = makeBlanks(ctl, mx('5(2x − 3) = {}x − {}'), ctx);
    function draw() {
      am.draw(layCut(5, '5', 8, 3, { lab: mx('2x'), keepLab: mx('2x − 3'), cutLab: '3', keep: solved ? mx('10x − 15') : '?', cut: solved ? '15' : '?', ticks: [4] }));
    }
    draw();
    return {
      check() {
        const [c, k] = bl.vals();
        if (isNaN(c) || isNaN(k)) { bl.mark('bad'); return 'Type a whole number in each box.'; }
        if (c === 10 && k === 15) return true;
        bl.mark('bad');
        if (c === 10 && k < 0) return SIGN;
        if (c === 10 && k === 3) return 'You multiplied the ' + mx('2x') + ' by 5 but not the 3. The strip cut off is 5 tall and 3 long, so its area is 5 × 3, not 3.';
        if (c === 10 && k === 8) return '8 is 5 + 3. The strip cut off is 5 by 3, so multiply.';
        if (c === 10) return 'The ' + mx('10x') + ' is right. Now find the area of the strip cut off: it is 5 tall and 3 long.';
        if (c === 7) return '7 is 5 + 2. The whole rectangle is 5 rows of ' + mx('2x') + ', so multiply: 5 × ' + mx('2x') + '.';
        if (c === 5) return 'The whole length is ' + mx('2x') + ', not ' + mx('x') + '. Five rows of ' + mx('2x') + ' make how many ' + mx('x') + '?';
        return 'Start with the whole rectangle, before the cut. It is 5 by ' + mx('2x') + '. How many ' + mx('x') + ' is that?';
      },
      win: () => mx('5(2x − 3) = 10x − 15') + ': the whole rectangle, 5 × ' + mx('2x = 10x') + ', minus the 5 by 3 strip.',
      won() { solved = true; bl.mark('good'); bl.lock(); draw(); },
      solve() { bl.set([10, 15]); }
    };
  }
},

/* 8: subtracting a bracket with a number in front (target: 18 − 3x) */ {
  from: NG,
  prompt: 'Write ' + mx('12 - 3(x + 2)') + ' without brackets, as simply as you can.',
  sub: 'The grid is for the bracket. Its row heading is −3, sign included.',
  why: () => boxHTML(gSub(true)) +
    wl(mx('-3 × x = -3x') + ' and ' + mx('-3 × 2 = -6') + ', so ' + mx('12 - 3x - 6 = 6 - 3x') + '.',
       'Check with ' + mx('x = 1') + ': ' + mx('12 - 3 × (1 + 2) = 3') + ' and ' + mx('6 - 3 × 1 = 3') + '.'),
  build: exprBuild({
    expr: '12 - 3(x + 2)', want: '6 - 3x', items: gSub, line: mx('12 - 3x - 6 = 6 - 3x'),
    wrong: [
      ['18 - 3x', 'You multiplied the ' + mx('x') + ' by −3 but the 2 by +3. The row heading is −3 for <b>both</b> cells.'],
      ['10 - 3x', 'The 2 was not multiplied. The second cell is ' + mx('-3 × 2') + '.'],
      ['14 - 3x', 'The second cell is ' + mx('-3 × 2') + '. Multiply, and keep the sign.'],
      ['6 - x', 'The first cell is ' + mx('-3 × x') + ', not ' + mx('-x') + '.'],
      ['9x + 18', 'You worked out ' + mx('12 - 3') + ' first. Multiplying comes before subtracting, so the 3 belongs to the bracket. Expand ' + mx('-3(x + 2)') + ' first.'],
      ['-3x - 6', 'That expands the bracket. The 12 in front is still there: collect it with the number from the grid.']
    ],
    win: () => eq('12 - 3(x + 2)', '12 - 3x - 6', '6 - 3x') + '. The number in front of the bracket is −3, sign included.'
  })
},

/* 9: recognising the fully factorised form */ {
  from: FZ,
  prompt: 'Which of these is ' + mx('20x + 8') + ' fully factorised?',
  why: () => whyArea(4, [{ w: 5, kind: 'v', top: '5x', area: '20x' }, { w: 2, kind: 'n', top: '2', area: '8' }]) +
    wl('The common factors of 20 and 8 are 1, 2 and 4. The highest, 4, is the height.',
       mx('20x ÷ 4 = 5x') + ' and 8 ÷ 4 = 2. 5 and 2 share no factor except 1, so nothing more comes out.'),
  build(stage, ctl, ctx) {
    const am = makeArea(stage, { maxLen: 7, maxA: 4, h: 4.5 });
    am.draw(R8('?', '?', '?')); am.lock();
    const ch = makeChoices(ctl, [mx('2(10x + 4)'), mx('4(5x + 8)'), mx('4(5x + 2)'), mx('4(5x + 4)')], ctx);
    $('.choices', ctl).classList.add('four');
    const why = [
      mx('2(10x + 4)') + ' does equal ' + mx('20x + 8') + ', but look inside the bracket: 10 and 4 still share a factor, so a bigger number can come out.',
      'Expand to check: 4 × 8 = 32, not 8. The ' + mx('20x') + ' was divided by 4, but the 8 was not.',
      '',
      'Expand to check: 4 × 4 = 16, not 8. Taking 4 away from 8 gives 4, but taking out a factor divides each term.'
    ];
    return {
      check() { const s = ch.sel()[0]; if (s === 2) return true; ch.mark(s, 'bad'); return why[s]; },
      win: () => mx('20x + 8 = 4(5x + 2)') + '. 4 is the highest common factor of 20 and 8, and both terms were divided by it.',
      won() { ch.mark(2, 'good'); ch.lock(); am.draw(R8('4', mx('5x'), '2')); },
      solve() { ch.set([2]); }
    };
  }
},

/* 10: two brackets, the hidden −1 meets a negative term */ {
  from: NG,
  prompt: 'Expand and simplify ' + mx('4(x + 1) - (x - 6)') + '.',
  sub: 'One grid for each bracket. The minus sign in front of the second bracket is a hidden −1.',
  why: () => boxHTML(gTwo(true)) +
    wl('The four cells are ' + mx('4x') + ', 4, ' + mx('-x') + ' and ' + mx('-1 × (-6) = 6') + '.',
       'Collect like terms: ' + mx('4x - x = 3x') + ' and 4 + 6 = 10. Check with ' + mx('x = 1') + ': ' + mx('4 × 2 - (-5) = 13') + ' and 3 + 10 = 13.'),
  build: exprBuild({
    expr: '4(x + 1) - (x - 6)', want: '3x + 10', items: gTwo, line: eq('4x + 4 - x + 6', '3x + 10'),
    wrong: [
      ['3x - 2', 'The hidden −1 multiplies the −6 as well. Look at the last cell: ' + mx('-1 × (-6)') + '. What sign does a negative times a negative give?'],
      ['5x + 10', 'The second bracket is subtracted, so its first cell is ' + mx('-1 × x') + ', not ' + mx('+x') + '.'],
      ['5x - 2', 'The second bracket is subtracted. Its row heading is −1, so both of its terms change sign.'],
      ['3x + 7', 'The 4 multiplies both terms of the first bracket. Its second cell is ' + mx('4 × 1') + '.'],
      ['3x - 5', 'The 4 multiplies both terms of the first bracket, and the hidden −1 multiplies both terms of the second.'],
      ['4x + 4', 'That expands the first bracket. Now expand ' + mx('-(x - 6)') + ' and collect like terms.']
    ],
    win: () => eq('4(x + 1) - (x - 6)', '4x + 4 - x + 6', '3x + 10') + '. The hidden −1 turned the −6 into +6.'
  })
},

/* 11: the 1 that stays in the bracket (target: 6x + 6 = 6(x)) */ {
  from: FZ,
  prompt: 'Factorise ' + mx('6x + 6') + ' fully.',
  sub: 'Both parts of the rectangle share one height.',
  why: () => whyArea(6, [{ w: 3, kind: 'v', top: 'x', area: '6x' }, { w: 1, kind: 'n', top: '1', area: '6' }], { W: 200 }) +
    wl('Both areas are 6 times something: ' + mx('6x = 6 × x') + ' and 6 = 6 × 1.',
       'The yellow part is 6 tall and 1 long. Leave out the 1 and that part is gone: ' + mx('6(x)') + ' is only ' + mx('6x') + '.'),
  build(stage, ctl, ctx) {
    return factorCard(stage, ctl, ctx, { P: 6, Q: 6, g: 6, p: 1, q: 1, v: 'x', fixB: true,
      area: { maxLen: 4, maxA: 6, h: 6 }, spec: R6,
      pre: (a, b, k) => a === 6 && k === 0 ? mx('6(x + 0)') + ' is just ' + mx('6x') + ': the second 6 has vanished. The yellow part is still in the rectangle, so it needs a length. 6 ÷ 6 is not 0.' : null,
      win: mx('6x + 6 = 6(x + 1)') + '. 6 ÷ 6 = 1, so a 1 stays in the bracket. Without it you would have ' + mx('6(x) = 6x') + ', and the yellow part would be lost.' });
  }
}
];

const SECTIONS = [[0, 'Level Check']];
