// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['angle sum', 'interior angle', 'exterior angle'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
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

// A typed number. post: the unit shown after the box (here the degree sign). A decimal is read as well, so that it
// gets feedback and not "type a number"; a typed degree sign, comma or space is ignored.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="tr-box">' +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="8">' + (post ? '<span class="m">' + post + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.replace(/[\s,$°º]/g, ''); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; },
    mark: c => { inp.classList.remove('bad', 'good'); if (c) inp.classList.add(c); },
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const NUM = 'Type a number of degrees, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="tr-wy"><div class="tr-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="tr-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// Put the steps of an argument in order (from reasoning-with-angles). The steps stay where they are and the student
// numbers them: tap a step to give it the next number, and tap it again to take its number off. items: the steps, as HTML.
// order() lists the item in each place (null for a place not yet filled); mark(k, c) colours the item in place k.
function makeOrder(host, items, ctx) {
  let seq = [], locked = false;                       // seq: the items in the order they were tapped
  const wrap = h('<div class="tr-order"></div>');
  const btns = items.map((t, i) => {
    const b = h('<button type="button" class="tr-tile"><span class="tr-num"></span><span>' + t + '</span></button>');
    b.onclick = () => { if (locked) return; seq = seq.includes(i) ? seq.filter(x => x !== i) : seq.concat(i); draw(); };
    wrap.append(b);
    return b;
  });
  function draw() {
    btns.forEach((b, i) => {
      const k = seq.indexOf(i);
      b.classList.remove('bad', 'good'); b.classList.toggle('on', k >= 0);
      $('.tr-num', b).textContent = k >= 0 ? k + 1 : '';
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

/* ---------- a triangle drawn to scale from two of its angles ---------- */
// The base is level. Corner a is at the left end of the base, corner b at the right end and corner c at the top.
// Directions are in degrees, anticlockwise from "to the right"; points are [across, up] in pixels from corner a.
// The angles have keys:
//   'a', 'b', 'c'  the three interior angles
//   'tl', 'tr'     with par: the angles at the top between the parallel line and the left side, and the right side
//                  (tl is alternate to a, tr is alternate to b)
//   'x'            with ext: the exterior angle, between the extended base and the next side
//   'r'            with band (and ext: 'b'): the reflex angle around the outside of corner b, drawn as a band
// o: { A, B: the angles at a and b in degrees (the angle at c is what is left of 180),
//      base: the length of the base in pixels (200),
//      marks: { key: { fill: 'known' (yellow), 'find' (blue) or 'second' (purple); with no fill the arcs are drawn in ink,
//               lab: a label such as '47°' or '?', or true to write the angle's size as it is now,
//               arcs: 1, 2 or 3 arcs (equal angles carry matching arcs), sq: true for a right-angle square } },
//      ticks: { ab, bc, ca: how many tick marks on that side } (equal sides carry matching ticks),
//      ext: 'a' or 'b' extends the base past that corner, par: true draws a line through c parallel to the base
//      (both then carry an arrowhead; parLen: how far it runs each side of c, 92), band: true (see 'r'), rf: the radius of the angle wedges (24),
//      tap: true makes the angles in can (a list of keys) buttons; sel: the keys chosen, bad: chosen keys to colour amber,
//      drag: true draws a handle on corner c (makeTriAngles moves it), box: { x0, x1, y0, y1 } fixes the frame,
//      s: scale on the page, say: the description for a screen reader }
const RAD = Math.PI / 180;
function triGeo(o) {
  const base = o.base || 200, A = o.A, B = o.B, C = 180 - A - B;
  const L = base * Math.sin(B * RAD) / Math.sin(C * RAD);
  const a = [0, 0], b = [base, 0], c = [L * Math.cos(A * RAD), L * Math.sin(A * RAD)];
  const e = o.ext === 'a' ? [-(o.extLen || 78), 0] : o.ext ? [base + (o.extLen || 78), 0] : null;
  const ph = o.parLen || 92, pl = o.par ? [Math.min(-ph * 0.15, c[0] - ph), Math.max(base + ph * 0.15, c[0] + ph)] : null;
  let bx = o.box;
  if (!bx) {
    bx = { x0: Math.min(0, c[0]), x1: Math.max(base, c[0]), y0: 0, y1: c[1] };
    if (e) { bx.x0 = Math.min(bx.x0, e[0]); bx.x1 = Math.max(bx.x1, e[0]); }
    if (pl) { bx.x0 = Math.min(bx.x0, pl[0]); bx.x1 = Math.max(bx.x1, pl[1]); }
    if (o.band) bx.y0 = -60;
  }
  const pad = 10;
  return { A, B, C, base, a, b, c, e, pl, bx, pad, W: bx.x1 - bx.x0 + 2 * pad, H: bx.y1 - bx.y0 + 2 * pad };
}
// Where an angle is: its corner, the direction of its first arm and its size (anticlockwise from that arm).
function triAng(g, key, o) {
  if (key === 'a') return { at: g.a, from: 0, size: g.A };
  if (key === 'b') return { at: g.b, from: 180 - g.B, size: g.B };
  if (key === 'c') return { at: g.c, from: 180 + g.A, size: g.C };
  if (key === 'tl') return { at: g.c, from: 180, size: g.A };
  if (key === 'tr') return { at: g.c, from: -g.B, size: g.B };
  if (key === 'x') return o.ext === 'a' ? { at: g.a, from: g.A, size: 180 - g.A } : { at: g.b, from: 0, size: 180 - g.B };
  return { at: g.b, from: 180, size: 360 - g.B };
}
const triKeys = o => ['a', 'b', 'c'].concat(o.par ? ['tl', 'tr'] : [], o.ext ? ['x'] : [], o.band ? ['r'] : []);
const TRI_NAME = { a: 'The angle inside the triangle at the left corner', b: 'The angle inside the triangle at the right corner', c: 'The angle inside the triangle at the top corner',
  tl: 'The angle at the top between the parallel line and the left side of the triangle', tr: 'The angle at the top between the parallel line and the right side of the triangle',
  x: 'The angle between the extended side and the next side of the triangle', r: 'The angle that goes around the outside of the corner, from one side of the triangle to the other' };
function triSvg(o, live) {
  const g = triGeo(o), n1 = x => x.toFixed(1), marks = o.marks || {}, sel = o.sel || [], bad = o.bad || [];
  const P = p => [g.pad + p[0] - g.bx.x0, g.pad + g.bx.y1 - p[1]];
  const pt = p => n1(p[0]) + ' ' + n1(p[1]);
  const RF = o.rf || 24, RH = o.band ? 31 : 46, RB = 45;
  const can = live && o.tap ? (o.can || []) : [];
  const polar = (at, r, deg) => P([at[0] + r * Math.cos(deg * RAD), at[1] + r * Math.sin(deg * RAD)]);
  const arcD = (s, r) => 'M' + pt(polar(s.at, r, s.from)) + 'A' + n1(r) + ' ' + n1(r) + ' 0 ' + (s.size > 180 ? 1 : 0) + ' 0 ' + pt(polar(s.at, r, s.from + s.size));
  const sector = (s, r) => 'M' + pt(P(s.at)) + 'L' + arcD(s, r).slice(1) + 'Z';
  const seg = (cls, p, q) => '<line class="' + cls + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>';
  let under = '', lines = '', over = '', hits = '';
  triKeys(o).forEach(key => {
    const m = marks[key], on = sel.includes(key), s = triAng(g, key, o), tapk = can.includes(key);
    const cls = on ? 'sel' + (bad.includes(key) ? ' no' : '') : m ? (m.fill || 'plain') : tapk ? 'tapf' : '';
    const hit = d => '<path class="' + d[0] + '" d="' + d[1] + '" data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + TRI_NAME[key] + '"/>';
    if (key === 'r') {
      if (cls) under += '<path class="tr-band ' + cls + '" d="' + arcD(s, RB) + '"/>';
      if (tapk) hits += hit(['tr-hitb', arcD(s, RB)]);
      return;
    }
    if (cls && m && m.sq) {
      const q = 13, u1 = [Math.cos(s.from * RAD), Math.sin(s.from * RAD)], u2 = [Math.cos((s.from + s.size) * RAD), Math.sin((s.from + s.size) * RAD)];
      const p1 = P([s.at[0] + q * u1[0], s.at[1] + q * u1[1]]), p2 = P([s.at[0] + q * (u1[0] + u2[0]), s.at[1] + q * (u1[1] + u2[1])]), p3 = P([s.at[0] + q * u2[0], s.at[1] + q * u2[1]]);
      under += '<path class="tr-w ' + cls + '" d="M' + pt(P(s.at)) + 'L' + pt(p1) + 'L' + pt(p2) + 'L' + pt(p3) + 'Z"/>';
      over += '<path class="tr-arc ' + cls + '" d="M' + pt(p1) + 'L' + pt(p2) + 'L' + pt(p3) + '"/>';
    } else if (cls) {
      under += '<path class="tr-w ' + cls + '" d="' + sector(s, RF) + '"/>';
      for (let i = 0; i < ((m && m.arcs) || 1); i++) over += '<path class="tr-arc ' + cls + '" d="' + arcD(s, RF - 5 * i) + '"/>';
    }
    if (m && m.lab) {
      const t = m.lab === true ? Math.round(s.size) + '°' : m.lab;
      const rl = Math.max(RF + 18, Math.min(RF + 42, 17 / Math.tan(s.size / 2 * RAD) + 6)) + (m.out || 0), p = polar(s.at, rl, s.from + s.size / 2);
      over += '<text class="tr-l' + (m.fill === 'find' ? ' q' : '') + '" x="' + n1(p[0]) + '" y="' + n1(p[1] + 6) + '" text-anchor="middle">' + t + '</text>';
    }
    if (tapk) hits += hit(['tr-hit', sector(s, RH)]);
  });
  const A = P(g.a), B = P(g.b), C = P(g.c);
  const arrow = (p, dir) => '<path class="tr-arrow" d="M' + pt([p[0] - 8 * dir, p[1] - 6]) + 'L' + pt(p) + 'L' + pt([p[0] - 8 * dir, p[1] + 6]) + '"/>';
  if (g.e) lines += seg('tr-ln', o.ext === 'a' ? A : B, P(g.e));
  if (g.pl) {
    lines += seg('tr-ln', P([g.pl[0], g.c[1]]), P([g.pl[1], g.c[1]]));
    if (!o.parLen) lines += arrow(P([g.pl[1] - 20, g.c[1]]), 1) + arrow(P([g.base / 2 + 4, 0]), 1);
  }
  lines += '<path class="tr-ln" d="M' + pt(A) + 'L' + pt(B) + 'L' + pt(C) + 'Z"/>';
  const ticks = o.ticks || {};
  [['ab', A, B], ['bc', B, C], ['ca', C, A]].forEach(sd => {
    const n = ticks[sd[0]] || 0, p = sd[1], q = sd[2], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, v = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], nn = [-v[1], v[0]];
    for (let i = 0; i < n; i++) {
      const d = len / 2 + (i - (n - 1) / 2) * 5, m = [p[0] + v[0] * d, p[1] + v[1] * d];
      lines += seg('tr-tick', [m[0] - 6 * nn[0], m[1] - 6 * nn[1]], [m[0] + 6 * nn[0], m[1] + 6 * nn[1]]);
    }
  });
  let knob = '';
  if (o.drag) {
    knob = '<circle class="tr-knob" cx="' + n1(C[0]) + '" cy="' + n1(C[1]) + '" r="9"/>';
    if (live) knob += '<circle class="tr-grab" cx="' + n1(C[0]) + '" cy="' + n1(C[1]) + '" r="22" tabindex="0" role="button" aria-label="The top corner of the triangle. Move it with the arrow keys."/>';
  }
  return '<svg class="tr-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live && (o.tap || o.drag) ? 'group' : 'img') + '" aria-label="' + (o.say || 'A triangle') + '">' + under + lines + over + knob + hits + '</svg>';
}
const triWidth = o => 'width:min(100%,' + (triGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';

// triAnglePic(o, cap): a still triangle, as HTML (for bridges, Why? panels and rows of pictures). cap: a caption under it.
const triAnglePic = (o, cap) => '<div class="tr-pic" style="' + triWidth(o) + '">' + triSvg(o, false) + (cap ? '<p class="tr-cap">' + cap + '</p>' : '') + '</div>';

// The triangle on a card. With o.tap the student taps one of the angles in o.can: sel() is its key.
// set(key) chooses an angle; update(more) changes the picture; mark('bad' or 'good') colours the choice; lock() ends tapping.
function makeTri(host, o, ctx) {
  o = Object.assign({}, o);
  const box = h('<div class="tr-pic"></div>');
  let locked = false;
  function draw(focus) {
    box.setAttribute('style', triWidth(o));
    box.innerHTML = triSvg(o, !locked);
    if (focus) { const el = box.querySelector('[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tap(key, byKey) {
    if (locked || !o.tap) return;
    o.sel = [key]; o.bad = [];
    box.classList.remove('bad', 'good');
    draw(byKey ? key : null);
    if (ctx) ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('[data-k]'); if (el) tap(el.dataset.k, false); });
  box.addEventListener('keydown', e => { const el = e.target.closest('[data-k]'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); tap(el.dataset.k, true); } });
  draw();
  host.append(box);
  return {
    sel: () => (o.sel || [])[0],
    set(key) { o.sel = [key]; o.bad = []; draw(); },
    update(o2) { Object.assign(o, o2); draw(); },
    mark(c) { box.classList.remove('bad', 'good'); if (c === 'good') box.classList.add('good'); if (c === 'bad') { o.bad = (o.sel || []).slice(); draw(); } },
    lock() { locked = true; draw(); }
  };
}

// makeTriAngles(host, o, ctx): a triangle whose top corner the student moves, by dragging the blue handle, with the
// arrow keys on the handle, or with the four buttons. The three angle sizes are written on the triangle and their sum
// under it, and both follow the corner. The corner snaps so that every angle is a whole number of degrees.
// o: { A, B: the starting angles at the left and right corners, base: the base in pixels (200), onmove: called after
//      each move }. A() and B() are the angles now; moved() is true once the corner has moved; lock() ends moving.
function makeTriAngles(host, o) {
  o = Object.assign({ base: 200, box: { x0: -40, x1: 240, y0: 0, y1: 168 }, drag: true, s: 1.1,
    say: 'A triangle with a level base. Each angle shows its size. A handle on the top corner moves it' }, o);
  o.marks = { a: { fill: 'known', lab: true }, b: { fill: 'known', lab: true }, c: { fill: 'known', lab: true } };
  const wrap = h('<div class="tr-wrap"><div class="tr-pic"></div><div class="tr-foot"><p class="tr-sum" aria-live="polite"></p><div class="tr-bar"></div></div></div>');
  const box = $('.tr-pic', wrap), sum = $('.tr-sum', wrap), bar = $('.tr-bar', wrap);
  let locked = false, drag = false, moved = false;
  const LO = 20, HI = 140, YMIN = 56;
  const valid = (A, B) => {
    if (A < LO || B < LO || A > HI || B > HI || 180 - A - B < LO) return false;
    const c = triGeo(more(o, { A, B })).c;
    return c[0] >= o.box.x0 + 6 && c[0] <= o.box.x1 - 6 && c[1] >= YMIN - 4 && c[1] <= o.box.y1 - 2;
  };
  function draw(focus) {
    box.setAttribute('style', triWidth(o));
    box.innerHTML = triSvg(o, !locked);
    const C = 180 - o.A - o.B;
    sum.innerHTML = mx(o.A + '° + ' + o.B + '° + ' + C + '° = ' + (o.A + o.B + C) + '°');
    bar.hidden = locked;
    if (focus) { const el = $('.tr-grab', box); if (el) el.focus({ preventScroll: true }); }
  }
  // try to put the top corner at [x, y]; the angles are rounded to whole degrees and the corner is drawn from them
  function to(x, y, focus) {
    const A = Math.round(Math.atan2(y, x) / RAD), B = Math.round(Math.atan2(y, o.base - x) / RAD);
    if (locked || !valid(A, B) || (A === o.A && B === o.B)) return false;
    o.A = A; o.B = B; moved = true;
    draw(focus);
    if (o.onmove) o.onmove();
    return true;
  }
  function step(dx, dy, focus) {
    const c = triGeo(o).c;
    for (const m of [8, 12, 16, 22, 30]) if (to(c[0] + dx * m, c[1] + dy * m, focus)) return;
  }
  [[-1, 0, '←', 'left'], [1, 0, '→', 'right'], [0, 1, '↑', 'up'], [0, -1, '↓', 'down']].forEach(b => {
    const el = h('<button type="button" class="tr-btn tr-sq" aria-label="Move the top corner ' + b[3] + '">' + b[2] + '</button>');
    el.onclick = () => step(b[0], b[1], false);
    bar.append(el);
  });
  box.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (d && e.target.closest('.tr-grab')) { e.preventDefault(); step(d[0], d[1], true); }
  });
  box.addEventListener('pointerdown', e => { if (locked || !e.target.closest('.tr-grab')) return; drag = true; try { box.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = $('svg', box).getBoundingClientRect(), g = triGeo(o);
    const x = (e.clientX - r.left) / r.width * g.W - g.pad + g.bx.x0, y = g.bx.y1 - ((e.clientY - r.top) / r.height * g.H - g.pad);
    to(Math.max(o.box.x0 + 8, Math.min(o.box.x1 - 8, x)), Math.max(YMIN, Math.min(o.box.y1 - 4, y)), false);
  });
  const drop = () => { drag = false; };
  box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
  draw();
  host.append(wrap);
  return { A: () => o.A, B: () => o.B, moved: () => moved, lock() { locked = true; draw(); } };
}

/* ---------- tearing the corners off a paper triangle ---------- */
// The three corners are sectors of the triangle. Torn off, they sit side by side at one point on a line beside the
// triangle: the left corner and the right corner slide across, and the top corner turns half a turn.
// o: { A, B: the angles at the left and right corners, base: the base in pixels (170), s: scale on the page }
function tearGeo(o) {
  const g = triGeo({ A: o.A, B: o.B, base: o.base || 170 }), R = 36, pad = 10;
  const M = [g.base + 34 + R, Math.max(26, g.c[1] / 2 - R / 2)];                 // where the corners meet on the line
  const home = [{ at: g.a, from: 0, size: g.A }, { at: g.b, from: 180 - g.B, size: g.B }, { at: g.c, from: 180 + g.A, size: g.C }];
  const slot = [0, g.A + g.C, g.A];                                              // the direction each corner starts at, on the line
  const bx = { x0: 0, x1: M[0] + R + 8, y0: 0, y1: Math.max(g.c[1], M[1] + R + 4) };
  const P = p => [pad + p[0] - bx.x0, pad + bx.y1 - p[1]];
  // the CSS transform that puts corner i at home (plus a drag of dx, dy) or in its place on the line
  const tf = (i, placed, dx, dy) => { const p = P(placed ? M : home[i].at); return 'translate(' + (p[0] + (dx || 0)).toFixed(1) + 'px,' + (p[1] + (dy || 0)).toFixed(1) + 'px) rotate(' + (-(placed ? slot[i] : home[i].from)).toFixed(1) + 'deg)'; };
  return { g, R, M, home, slot, bx, pad, P, tf, W: bx.x1 - bx.x0 + 2 * pad, H: bx.y1 - bx.y0 + 2 * pad };
}
const TEAR_NAME = ['The left corner', 'The right corner', 'The top corner'];
function tearSvg(o, placed, live) {
  const t = tearGeo(o), n1 = x => x.toFixed(1), pt = p => n1(p[0]) + ' ' + n1(p[1]), R = t.R;
  const sec = (s, r) => 'M0 0L' + n1(r) + ' 0A' + n1(r) + ' ' + n1(r) + ' 0 0 0 ' + n1(r * Math.cos(s * RAD)) + ' ' + n1(-r * Math.sin(s * RAD)) + 'Z';
  const arc = (s, r) => 'M' + n1(r) + ' 0A' + n1(r) + ' ' + n1(r) + ' 0 0 0 ' + n1(r * Math.cos(s * RAD)) + ' ' + n1(-r * Math.sin(s * RAD));
  const A = t.P(t.g.a), B = t.P(t.g.b), C = t.P(t.g.c), M = t.P(t.M);
  let out = '<path class="tr-paper" d="M' + pt(A) + 'L' + pt(B) + 'L' + pt(C) + 'Z"/>';
  // the gap each corner leaves behind
  t.home.forEach((hm, i) => { out += '<path class="tr-hole" style="transform:' + t.tf(i, false) + '" d="' + sec(hm.size, R) + '"/>'; });
  out += '<line class="tr-ln" x1="' + n1(M[0] - R - 8) + '" y1="' + n1(M[1]) + '" x2="' + n1(M[0] + R + 8) + '" y2="' + n1(M[1]) + '"/>';
  t.home.forEach((hm, i) => {
    let arcs = '';
    for (let k = 0; k <= i; k++) arcs += '<path class="tr-arc known" d="' + arc(hm.size, R - 8 - 5 * k) + '"/>';
    out += '<g class="tr-piece" data-i="' + i + '" style="transform:' + t.tf(i, placed[i]) + '"' + (live ? ' tabindex="0" role="button" aria-pressed="' + placed[i] + '" aria-label="' + TEAR_NAME[i] + ' of the paper triangle. Tear it off."' : '') + '>' +
      '<path class="tr-corner" d="' + sec(hm.size, R) + '"/>' + arcs + '</g>';
  });
  out += '<circle class="tr-dot" cx="' + n1(M[0]) + '" cy="' + n1(M[1]) + '" r="3"/>';
  return '<svg class="tr-svg" viewBox="0 0 ' + n1(t.W) + ' ' + n1(t.H) + '" role="' + (live ? 'group' : 'img') + '" aria-label="' +
    (o.say || 'A paper triangle and a straight line beside it. The three corners of the triangle are marked with one, two and three arcs') + '">' + out + '</svg>';
}
const tearWidth = o => 'width:min(100%,' + (tearGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
// A still picture with the three corners torn off and fitted together on the line.
const tearPic = (o, cap) => '<div class="tr-pic" style="' + tearWidth(o) + '">' + tearSvg(o, [true, true, true], false) + (cap ? '<p class="tr-cap">' + cap + '</p>' : '') + '</div>';

// makeTear(host, o, ctx): the paper triangle on a card. The student tears a corner off by tapping it, by dragging it
// (it goes to its place on the line when let go), or with Enter on it; the button tears off all three.
// o as for tearGeo, and onplace: called when a corner is placed. all() is true once the three corners are on the line;
// placeAll() puts them there; lock() ends it.
function makeTear(host, o) {
  const t = tearGeo(o), placed = [false, false, false];
  const wrap = h('<div class="tr-wrap"><div class="tr-pic" style="' + tearWidth(o) + '">' + tearSvg(o, placed, true) + '</div><div class="tr-bar"><button type="button" class="tr-btn">Tear off all three corners</button></div></div>');
  const svg = $('svg', wrap), pieces = [...wrap.querySelectorAll('.tr-piece')], btn = $('.tr-btn', wrap);
  let locked = false, drag = null;
  const put = i => { pieces[i].style.transform = t.tf(i, placed[i]); pieces[i].setAttribute('aria-pressed', placed[i]); pieces[i].classList.toggle('off', placed[i]); };
  const after = () => { btn.disabled = placed.every(Boolean); if (o.onplace) o.onplace(); };
  function place(i) { if (locked || placed[i]) return; placed[i] = true; put(i); after(); }
  function placeAll() { placed.forEach((_, i) => { placed[i] = true; put(i); }); after(); }
  btn.onclick = () => { if (!locked) placeAll(); };
  svg.addEventListener('pointerdown', e => {
    const el = e.target.closest('.tr-piece');
    if (!el || locked || placed[+el.dataset.i]) return;
    drag = { i: +el.dataset.i, x: e.clientX, y: e.clientY };
    el.classList.add('drag');
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const k = t.W / svg.getBoundingClientRect().width;
    pieces[drag.i].style.transform = t.tf(drag.i, false, (e.clientX - drag.x) * k, (e.clientY - drag.y) * k);
  });
  const drop = () => { if (!drag) return; const i = drag.i; drag = null; pieces[i].classList.remove('drag'); place(i); };
  svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
  svg.addEventListener('click', e => { const el = e.target.closest('.tr-piece'); if (el) place(+el.dataset.i); });
  svg.addEventListener('keydown', e => { const el = e.target.closest('.tr-piece'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); place(+el.dataset.i); } });
  host.append(wrap);
  return { all: () => placed.every(Boolean), placeAll, lock() { locked = true; btn.parentNode.hidden = true; pieces.forEach(p => p.removeAttribute('tabindex')); } };
}

// Two obtuse angles on one base: the two sides lean apart and never meet (the Why? of card 14).
function openPic(p, q) {
  const base = 130, len = 96, pad = 10, n1 = x => x.toFixed(1);
  const e1 = [len * Math.cos(p * RAD), len * Math.sin(p * RAD)], e2 = [base + len * Math.cos((180 - q) * RAD), len * Math.sin((180 - q) * RAD)];
  const x0 = Math.min(0, e1[0]) - 4, x1 = Math.max(base, e2[0]) + 4, y1 = Math.max(e1[1], e2[1]);
  const P = v => [pad + v[0] - x0, pad + y1 - v[1]], pt = v => n1(v[0]) + ' ' + n1(v[1]);
  const wedge = (at, from, size, lab) => {
    const pol = (r, d) => P([at[0] + r * Math.cos(d * RAD), at[1] + r * Math.sin(d * RAD)]), arc = 'M' + pt(pol(24, from)) + 'A24 24 0 0 0 ' + pt(pol(24, from + size)), l = pol(44, from + size / 2);
    return '<path class="tr-w known" d="M' + pt(P(at)) + 'L' + arc.slice(1) + 'Z"/><path class="tr-arc known" d="' + arc + '"/><text class="tr-l" x="' + n1(l[0]) + '" y="' + n1(l[1] + 6) + '" text-anchor="middle">' + lab + '</text>';
  };
  const ln = (a, b) => '<line class="tr-ln" x1="' + n1(P(a)[0]) + '" y1="' + n1(P(a)[1]) + '" x2="' + n1(P(b)[0]) + '" y2="' + n1(P(b)[1]) + '"/>';
  return '<div class="tr-pic" style="width:min(100%,' + ((x1 - x0 + 2 * pad) / 16).toFixed(2) + 'rem)"><svg class="tr-svg" viewBox="0 0 ' + n1(x1 - x0 + 2 * pad) + ' ' + n1(y1 + 2 * pad) + '" role="img" aria-label="A base with a side leaving each end. The angles at the base are ' + p + ' degrees and ' + q + ' degrees, and the two sides lean away from each other">' +
    wedge([0, 0], 0, p, p + '°') + wedge([base, 0], 180 - q, q, q + '°') + ln([0, 0], [base, 0]) + ln([0, 0], e1) + ln([base, 0], e2) + '</svg></div>';
}

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1, ctx): draws or changes the picture and returns it, label, ans, fb(v): feedback for one wrong
//      value, hint: feedback for any other, big: said first when the value is 180 or more, win,
//      done(pic, p1): changes the picture once the answer is right, recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1, ctx) : null;
  const ans = makeAnswer(ctl, q.label, ctx, '°');
  return Object.assign({
    pic,
    check() {
      const v = ans.value();
      if (v === q.ans) return true;
      ans.mark('bad');
      if (isNaN(v)) return NUM;
      return (q.fb && q.fb(v)) || (v >= 180 ? (q.big || 'The three angles of a triangle make 180° together, so one of them must be less than 180°. ') : '') + q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};
const known = (lab, arcs) => ({ fill: 'known', lab, arcs });
const find = lab => ({ fill: 'find', lab });
const second = (lab, arcs) => ({ fill: 'second', lab, arcs });
const small = (o, b) => more(more(o, b || {}), { s: 1, tap: false, sel: [], bad: [] });
const row = pics => '<div class="tr-row">' + pics.join('') + '</div>';
const lines2 = a => '<div class="tr-arg">' + a.map(l => '<p>' + l + '</p>').join('') + '</div>';

// the pictures, each drawn to scale from its angles
const T1 = { A: 48, B: 62, base: 170, s: 1.3 };
const T2 = { A: 54, B: 46 };
let now2 = { A: 54, B: 46 };                                // the triangle the student left on card 2
const T3 = { A: 47, B: 64, base: 190, s: 1.1, marks: { a: known('47°'), b: known('64°'), c: find('?') },
  say: 'A triangle. The angle at the left corner is 47 degrees and the angle at the right corner is 64 degrees. The angle at the top is marked with a question mark' };
const T3B = { marks: { a: known('47°'), b: known('64°'), c: find('69°') } };
const T5 = { A: 41, B: 76, base: 190, par: true, rf: 34, s: 1.1, tap: true, can: ['tl', 'c', 'tr'], marks: { a: known('', 1) },
  say: 'A triangle with a line through its top corner, parallel to its base. The angle at the left corner of the base is yellow. Three angles sit side by side at the top: one between the parallel line and the left side, the angle of the triangle, and one between the parallel line and the right side' };
const T5B = { marks: { a: known('', 1), tl: known('', 1) }, sel: [] };
const T6 = { A: 57, B: 51, base: 180, par: true, rf: 28, s: 0.95, marks: { a: known('', 1), b: second('', 2), c: { arcs: 3 }, tl: known('', 1), tr: second('', 2) },
  say: 'A triangle with a line through its top corner, parallel to its base. The left base angle and the angle at the top on the left of the triangle are yellow, with one arc each. The right base angle and the angle at the top on the right are purple, with two arcs each. The top angle of the triangle has three arcs' };
const T7 = { A: 90, B: 37, base: 180, s: 1.1, marks: { a: { fill: 'known', sq: true }, b: known('37°'), c: find('?') },
  say: 'A right-angled triangle. The right angle is at the left corner of the base. The angle at the right corner is 37 degrees. The angle at the top is marked with a question mark' };
const T7B = { marks: { a: { fill: 'known', sq: true }, b: known('37°'), c: find('53°') } };
const T8 = { A: 68, B: 68, base: 124, s: 1.1, ticks: { bc: 1, ca: 1 }, marks: { c: known('44°'), a: find(''), b: find('') },
  say: 'A triangle with two equal sides, shown by a tick mark on each. The angle between the equal sides, at the top, is 44 degrees. The two angles at the base are blue' };
const T8B = { marks: { c: known('44°'), a: find('68°'), b: find('68°') } };
const T9 = { A: 60, B: 60, base: 150, s: 1.1, ticks: { ab: 1, bc: 1, ca: 1 }, marks: { a: find('?'), b: find('?'), c: find('?') },
  say: 'A triangle with three equal sides, shown by a tick mark on each. Each angle is marked with a question mark' };
const T9B = { marks: { a: find('60°'), b: find('60°'), c: find('60°') } };
const T10 = { A: 38, B: 63, base: 190, ext: 'b', s: 1, marks: { a: known('38°'), c: known('79°'), x: find('117°') },
  say: 'A triangle with its base extended past the right corner. The interior angles at the left corner and at the top are 38 degrees and 79 degrees. The exterior angle at the right corner is 117 degrees' };
const T11 = { A: 50, B: 55, base: 170, ext: 'b', band: true, rf: 30, s: 1.15, tap: true, can: ['b', 'x', 'r'],
  say: 'A triangle with its base extended past the right corner. Three angles at that corner can be chosen: the angle inside the triangle, the angle between the extended side and the right side of the triangle, and the angle that goes around the outside of the corner' };
const T11B = { band: false, rf: 24, marks: { x: find('') }, sel: [], box: triGeo({ A: 50, B: 55, base: 170, ext: 'b', band: true }).bx };
const T12 = { A: 43, B: 56, base: 180, ext: 'b', s: 1.1, marks: { a: known('43°'), c: known('81°'), x: find('?') },
  say: 'A triangle with its base extended past the right corner. The interior angles at the left corner and at the top are 43 degrees and 81 degrees. The exterior angle at the right corner is marked with a question mark' };
const T12B = { marks: { a: known('43°'), c: known('81°'), x: find('124°') } };
const T12C = { marks: { a: known('43°'), c: known('81°'), b: known('56°'), x: find('124°') } };
const T13 = { A: 49, B: 58, base: 180, ext: 'a', s: 1.1, marks: { x: known('131°'), b: known('58°'), c: find('?') },
  say: 'A triangle with its base extended past the left corner. The exterior angle at the left corner is 131 degrees. The interior angle at the right corner is 58 degrees. The interior angle at the top is marked with a question mark' };
const T13B = { marks: { x: known('131°'), b: known('58°'), c: find('73°') } };
const STEPS6 = ['So the three angles of the triangle add to 180° as well.',
  'The angle on each side of the top angle equals one of the base angles: alternate angles, parallel lines.',
  'Those two angles and the top angle sit side by side on a straight line, so the three of them add to 180°.'], ORDER6 = [1, 2, 0];

const cards = [

/* 1 */ {
  prompt: 'Tear the three corners off this paper triangle and fit them together on the line. What do they make?',
  sub: 'Roof trusses, bridges and bike frames are all built from triangles, and one fact about their corners helps builders cut the pieces to fit. Tap or drag each corner to tear it off.',
  why: () => whyBox(tearPic(more(T1, { s: 1 })), 17, [
    'The three corners fit side by side at one point, with no gap and no overlap, and their outer edges lie along the straight line.',
    'A straight line is half a turn, which is 180°. So the three angles of this triangle add to 180°.'
  ]),
  build(stage, ctl, ctx) {
    let ch = null;
    const ready = () => ctx.touch(tear.all() && !!ch && ch.sel().length > 0);
    const tear = makeTear(stage, more(T1, { onplace: ready }));
    ch = makeChoices(ctl, ['A right angle', 'A straight line', 'A full turn'], { touch: ready, submit: ctx.submit });
    ch.wrap.classList.add('tr-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'A right angle is a quarter turn, like the corner of a page. Look at the bottom edge of the three corners together: does it bend at the point?';
        return 'A full turn would go all the way around the point. Look below the line: do the three corners cover that side as well?';
      },
      win: () => 'The three corners fit together along a straight line: half a turn, which is 180°.',
      won() { ch.mark(1, 'good'); ch.lock(); tear.lock(); },
      solve() { ch.set([1]); tear.placeAll(); }
    };
  }
},

/* 2 */ {
  prompt: 'Was that one lucky triangle? Move the top corner to make other triangles and watch the three angles. What happens to their total?',
  sub: 'Drag the blue dot, or use the arrow buttons.',
  why: () => whyBox(triAnglePic({ A: now2.A, B: now2.B, base: 170, marks: { a: known(true), b: known(true), c: known(true) }, say: 'The triangle you made, with its three angle sizes' }), 15, [
    'Move the top corner and each angle changes, but what some angles gain the others lose, degree for degree.',
    'Your last triangle: ' + mx(now2.A + '° + ' + now2.B + '° + ' + (180 - now2.A - now2.B) + '° = 180°') + '. Flat, tall or leaning, the total was 180° every time.'
  ]),
  build(stage, ctl, ctx) {
    let ch = null;
    now2 = { A: T2.A, B: T2.B };
    const ready = () => ctx.touch(tri.moved() && !!ch && ch.sel().length > 0);
    const tri = makeTriAngles(stage, more(T2, { onmove() { now2 = { A: tri.A(), B: tri.B() }; ready(); } }));
    ch = makeChoices(ctl, ['It changes as the triangle changes', 'It is 180° for some triangles only', 'It is always 180°'], { touch: ready, submit: ctx.submit });
    ch.wrap.classList.add('tr-three');
    return {
      tri,
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Each angle changes, but the question is about the total. Read the line under the triangle as you move the corner. Does the number after the equals sign move?';
        return 'Try to find a triangle that breaks the pattern: a very flat one, a very tall one, one that leans right over. What total does each give?';
      },
      win: () => 'Whenever the triangle changes, what some angles gain the others lose. The three always add to 180°.',
      won() { ch.mark(2, 'good'); ch.lock(); tri.lock(); },
      solve() { ch.set([2]); },
      recap: () => 'The three angles of a triangle always add to 180°.'
    };
  },
  then: {
    prompt: 'The purple triangle is the same triangle drawn twice as large: every side is twice as long. What do its three angles add to?',
    why: () => whyBox(row([triAnglePic(pair2(false, true)), triAnglePic(pair2(true, true))]), 21, [
      'An angle measures how far one side is turned from the other. Making both sides longer does not turn either of them.',
      'So the larger triangle has the same three angles, and ' + mx(now2.A + '° + ' + now2.B + '° + ' + (180 - now2.A - now2.B) + '° = 180°') + ' again.'
    ]),
    build(stage, ctl, ctx) {
      const pics = h(row([triAnglePic(pair2(false, false), 'Angles add to 180°'), triAnglePic(pair2(true, false), '<b class="tr-q">Angles add to ?</b>')]));
      stage.replaceChildren(pics);
      const ch = makeChoices(ctl, ['90°', '180°', '360°'], ctx);
      ch.wrap.classList.add('tr-three');
      return {
        check() {
          const s = ch.sel()[0];
          if (s === 1) return true;
          ch.mark(s, 'bad');
          if (s === 2) return 'The sides are twice as long, but look at the corners. Compare each corner of the purple triangle with the matching corner of the yellow one. Does a longer side make a corner any wider?';
          return 'Nothing has been halved. Compare each corner of the purple triangle with the matching corner of the yellow one: is it wider, narrower or the same?';
        },
        win: () => 'Longer sides do not open or close a corner. The angles are the same, so they still add to 180°.',
        won() { ch.mark(1, 'good'); ch.lock(); stage.replaceChildren(h(row([triAnglePic(pair2(false, true), 'Angles add to 180°'), triAnglePic(pair2(true, true), 'Angles add to 180°')]))); },
        solve() { ch.set([1]); }
      };
    }
  }
},

/* 3 */ {
  prompt: 'Two angles of this triangle are 47° and 64°. What is the third angle?',
  why: () => whyBox(triAnglePic(small(T3, T3B)), 14, [
    'The three angles add to 180°, and two of them use up ' + mx('47° + 64° = 111°') + '.',
    'The third angle is what is left: ' + mx('180° − 111° = 69°') + '.'
  ]),
  build: typed({
    draw: stage => makeTri(stage, T3),
    label: 'Third angle =', ans: 69,
    fb: v => v === 111 ? 'That is the two given angles added together. The third angle is what is left of the triangle’s total.'
      : v === 249 ? 'That starts from a full turn. The three corners of a triangle made a straight line, not a full turn.'
      : v === 133 || v === 116 ? 'That takes only one of the given angles away from 180°. Both of them are part of the total.' : '',
    hint: 'The three angles add to 180°. Two of them are known: how much is left for the third?',
    win: mx('180° − 47° − 64° = 69°') + '. The third angle is what is left of 180°.',
    done: pic => pic.update(T3B)
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'The <b>angle sum</b> of every triangle is 180°.',
  sub: 'The angle sum is the total of the angles inside a shape. For a triangle it is the same whatever the triangle’s shape or size.',
  show(stage) { stage.append(h(tearPic(more(T1, { s: 1 })))); }
},

/* 5 */ {
  prompt: 'Tearing paper shows it for one triangle. Here is the start of a reason for every triangle. The line through the top is parallel to the base. Tap the angle at the top that is equal to the yellow angle.',
  why: () => whyBox(triAnglePic(small(T5, T5B)), 18, [
    'The left side of the triangle crosses two parallel lines. The yellow angle and the angle at the top on the left are between those lines, on opposite sides of that side.',
    'They are alternate angles, and alternate angles on parallel lines are equal. In the same way the angle at the top on the right equals the other base angle.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeTri(stage, T5, ctx);
    return {
      check() {
        const s = pic.sel();
        if (s === 'tl') return true;
        pic.mark('bad');
        if (s === 'c') return 'That is the triangle’s own top angle, between its two sides. Think of the left side of the triangle as a line crossing the two parallel lines. Which angle at the top is on the other side of it from the yellow angle?';
        return 'That angle is made by the right side of the triangle, so it pairs with the other base angle. The yellow angle is made by the left side: follow that side up to the top.';
      },
      win: () => 'They are alternate angles: between the two parallel lines, on opposite sides of the left side of the triangle.',
      won() { pic.mark('good'); pic.lock(); pic.update(T5B); },
      solve() { pic.set('tl'); }
    };
  }
},

/* 6 */ {
  prompt: 'These three steps show why the angle sum of any triangle is 180°, but they are mixed up. Put them in order.',
  sub: 'Tap the steps in order. Tap a step again to take its number off.',
  why: () => whyBox(triAnglePic(small(T6)), 15, [
    'First the alternate angles: the two angles beside the top angle are copies of the two base angles. Then the straight line: those copies and the top angle add to 180°.',
    'Swap the copies for the base angles they equal, and the triangle’s own three angles add to 180°. No sizes were used, so this works for every triangle.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(triAnglePic(T6)));
    const od = makeOrder(ctl, STEPS6, ctx);
    return {
      check() {
        const a = od.order();
        if (a.every((v, k) => v === ORDER6[k])) return true;
        a.forEach((v, k) => { if (v !== ORDER6[k]) od.mark(k, 'bad'); });
        if (a[0] !== ORDER6[0]) return 'The first step has to stand on the picture alone. Two of the steps point back to something said before them (“Those two angles”, “So”). Which step does not?';
        return 'The first step is right. Of the other two, one is the conclusion of the whole argument. A conclusion comes last.';
      },
      win: () => 'Alternate angles first, then the straight line, then the conclusion. Each step uses the one before it.',
      won() { od.lock(); },
      solve() { od.set(ORDER6); }
    };
  }
},

/* 7 */ {
  prompt: 'This triangle has a right angle and an angle of 37°. What is the third angle?',
  why: () => whyBox(triAnglePic(small(T7, T7B)), 13, [
    'The right angle uses 90° of the 180°, so the other two angles share the remaining 90°.',
    mx('90° − 37° = 53°') + '. In every right-angled triangle the two smaller angles add to 90°.'
  ]),
  build: typed({
    draw: stage => makeTri(stage, T7),
    label: 'Third angle =', ans: 53,
    fb: v => v === 143 ? 'That is ' + mx('180° − 37°') + '. The right angle is one of the three angles too, and it has not been taken away yet.'
      : v === 127 ? 'That is the two known angles added together. The third angle is what is left of 180°.'
      : v === 37 ? 'That makes the two smaller angles equal. Compare how wide they look, then use the angle sum.'
      : v === 90 ? 'That is the right angle, at the corner with the small square. The third angle is at the top.' : '',
    hint: 'The small square marks a right angle. Take it and the 37° angle from the angle sum of the triangle.',
    win: mx('180° − 90° − 37° = 53°') + '. The two smaller angles of a right-angled triangle add to 90°.',
    done: pic => pic.update(T7B)
  })
},

/* 8 */ {
  prompt: 'The tick marks show two equal sides, so this is an isosceles triangle. The angle between the equal sides is 44°. What do the two blue angles add to?',
  why: () => whyBox(triAnglePic(small(T8)), 10, [
    'The angle sum is 180°, and the top angle uses 44° of it.',
    'That leaves ' + mx('180° − 44° = 136°') + ' for the two blue angles together.'
  ]),
  build: typed({
    draw: stage => makeTri(stage, T8),
    label: 'The two blue angles add to', ans: 136,
    fb: v => v === 68 ? 'Read the question again: it asks for the two blue angles together. How much of the 180° is left once the 44° angle is taken away?'
      : v === 224 ? 'That adds 44° to 180°. The 44° angle is part of the triangle’s 180°, so the other two share what is left.'
      : v === 44 ? 'That is the angle at the top. The question is about the other two angles together.' : '',
    hint: 'All three angles add to 180°, and one of them is 44°. What is left for the other two together?',
    big: 'All three angles make 180° together, so two of them make less than that. ',
    win: mx('180° − 44° = 136°') + ' is left for the two blue angles.',
    recap: 'The two blue angles add to 136°.'
  }),
  then: {
    prompt: 'Equal sides give equal angles: the two blue angles, opposite the equal sides, are the same size. How big is each one?',
    why: () => whyBox(triAnglePic(small(T8, T8B)), 10, [
      'The two blue angles are equal and add to 136°, so each is ' + mx('136° ÷ 2 = 68°') + '.',
      'Check with the angle sum: ' + mx('44° + 68° + 68° = 180°') + '.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Each blue angle =', ans: 68,
      fb: v => v === 136 ? 'That is the two blue angles together. They are the same size, so how big is one?'
        : v === 92 ? 'That takes 44° away a second time. The 136° is shared equally between the two blue angles.'
        : v === 44 ? 'Three angles of 44° add to only 132°. The two blue angles share 136° equally.' : '',
      hint: 'The two blue angles are equal, and together they make 136°. Share it equally.',
      win: mx('136° ÷ 2 = 68°') + '. Check: ' + mx('44° + 68° + 68° = 180°') + '.',
      done: pic => pic.update(T8B)
    })
  }
},

/* 9 */ {
  prompt: 'All three sides of this triangle are equal (an equilateral triangle), so all three angles are equal. How big is each angle?',
  why: () => whyBox(triAnglePic(small(T9, T9B)), 12, [
    'Three equal angles share the angle sum of 180°.',
    mx('180° ÷ 3 = 60°') + '. Every equilateral triangle has three 60° angles, however long its sides are.'
  ]),
  build: typed({
    draw: stage => makeTri(stage, T9),
    label: 'Each angle =', ans: 60,
    fb: v => v === 180 ? 'That is the three angles together. They are equal, so how big is one?'
      : v === 3 ? 'There are 3 angles. The question is how many degrees each one has when they share the angle sum equally.'
      : Number.isInteger(v) && v > 3 && v < 180 ? 'Three angles of ' + v + '° would add to ' + 3 * v + '°. The three angles of a triangle add to 180°.' : '',
    hint: 'The three angles are equal and add to 180°. Share it equally.',
    win: mx('180° ÷ 3 = 60°') + '. Equal sides, equal angles.',
    done: pic => pic.update(T9B)
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'Extend one side of a triangle to make an <b>exterior angle</b>. It equals the sum of the two <b>interior angles</b> opposite it.',
  sub: 'The exterior angle makes 180° with the interior angle beside it. So do the other two interior angles. So the exterior angle equals those two added together.',
  show(stage) { stage.append(h('<div class="tr-wy">' + triAnglePic(T10) + lines2(['Interior angles opposite: ' + mx('38°') + ' and ' + mx('79°'), 'Exterior angle: ' + mx('38° + 79° = 117°')]) + '</div>')); }
},

/* 11 */ {
  prompt: 'The base of this triangle has been extended past one corner. Tap the exterior angle at that corner.',
  why: () => whyBox(triAnglePic(small(T11, T11B)), 17, [
    'An exterior angle is between a side that has been extended and the next side of the triangle. It is outside the triangle, but it stops at the extended line.',
    'It sits on a straight line with the interior angle beside it, so the two add to 180°. They are equal only when both are 90°.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeTri(stage, T11, ctx);
    return {
      check() {
        const s = pic.sel();
        if (s === 'x') return true;
        pic.mark('bad');
        if (s === 'b') return 'That angle is inside the triangle, so it is an interior angle. The exterior angle is outside the triangle, beside this one.';
        return 'That goes all the way around the outside of the corner, past the extended line. An exterior angle stops at the extended side: it lies between that line and the next side of the triangle.';
      },
      win: () => 'The exterior angle lies between the extended side and the next side of the triangle. With the interior angle beside it, it makes a straight line.',
      won() { pic.mark('good'); pic.lock(); pic.update(T11B); },
      solve() { pic.set('x'); }
    };
  }
},

/* 12 */ {
  prompt: 'Two interior angles of this triangle are 43° and 81°. What is the exterior angle at the third corner?',
  why: () => whyBox(triAnglePic(small(T12, T12C)), 17.5, [
    'The third interior angle is ' + mx('180° − 43° − 81° = 56°') + ', and the exterior angle beside it is ' + mx('180° − 56° = 124°') + '.',
    'One step does the same job: ' + mx('43° + 81° = 124°') + '. The exterior angle equals the two opposite interior angles added.'
  ]),
  build: typed({
    draw: stage => makeTri(stage, T12),
    label: 'Exterior angle =', ans: 124,
    fb: v => v === 56 ? 'That is the third interior angle, inside the triangle. The exterior angle is beside it, on the same straight line.'
      : v === 236 ? 'That is more than a straight line. The exterior angle and the interior angle beside it make only 180° together.'
      : v === 137 || v === 99 ? 'That takes one of the given angles from 180°. Neither given angle is on a straight line with the exterior angle: both are opposite it.'
      : v === 38 ? 'That is the difference between the two given angles. The exterior angle is wider than either of them: it equals the two together.' : '',
    hint: 'The exterior angle equals the two interior angles opposite it, added together. Or find the third interior angle first, then use the straight line.',
    big: 'An exterior angle is part of a straight line, so it is less than 180°. ',
    win: mx('43° + 81° = 124°') + '. The exterior angle equals the sum of the two opposite interior angles.',
    done: pic => pic.update(T12B)
  })
},

/* 13 */ {
  prompt: 'This time the exterior angle is given: 131°. One of the two interior angles opposite it is 58°. What is the other one?',
  why: () => whyBox(triAnglePic(small(T13, T13B)), 17.5, [
    'The exterior angle equals the two opposite interior angles added, so 58° and the missing angle make 131°.',
    mx('131° − 58° = 73°') + '. Check: the third interior angle is ' + mx('180° − 131° = 49°') + ', and ' + mx('49° + 58° + 73° = 180°') + '.'
  ]),
  build: typed({
    draw: stage => makeTri(stage, T13),
    label: 'Missing angle =', ans: 73,
    fb: v => v === 49 ? 'That is the interior angle beside the exterior angle, at the same corner. The missing angle is at the top, opposite the exterior angle.'
      : v === 189 ? 'That adds the two. The exterior angle is already the total of the two opposite interior angles, so the missing angle is smaller than 131°.'
      : v === 122 ? 'That is ' + mx('180° − 58°') + '. The 58° angle and the missing angle are not on a straight line. Use the exterior angle: it equals the two of them added.'
      : v === 131 || v === 58 ? 'That is one of the given angles. The missing angle and the 58° angle together make the exterior angle.' : '',
    hint: 'The exterior angle equals the two opposite interior angles added: the 58° angle and the missing angle together make 131°.',
    big: 'The missing angle is inside a triangle, so it is less than 180°. ',
    win: mx('131° − 58° = 73°') + '. The two opposite interior angles, 58° and 73°, add to the exterior angle.',
    done: pic => pic.update(T13B)
  })
},

/* 14 */ {
  prompt: 'An obtuse angle is larger than 90° and smaller than 180°. Can a triangle have two obtuse angles?',
  why: () => whyBox(openPic(100, 105), 13, [
    'Two obtuse angles add to more than 180° before the third angle is counted: here ' + mx('100° + 105° = 205°') + '.',
    'The picture shows what goes wrong. With an obtuse angle at each end of the base, the two sides lean apart and never meet.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Yes, if the triangle is large enough', 'Yes, if two of its sides are equal', 'No, because two obtuse angles already add to more than 180°'], ctx);
    ch.wrap.classList.add('tr-rows');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Size does not change the angle sum: the triangle drawn twice as large had the same angles. What would two angles of more than 90° add to?';
        return 'Two equal sides give two equal angles, but the three angles must still add to 180°. Try two equal angles of 100°. What would be left for the third?';
      },
      win: () => 'Two angles of more than 90° add to more than 180°, and the angle sum of a triangle is exactly 180°. A triangle has at most one obtuse angle.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(triAnglePic(small(T12, T12C)), 17.5, [
    'Every triangle has an angle sum of 180°, whatever its size: here ' + mx('43° + 81° + 56° = 180°') + '.',
    'The exterior angle, 124°, equals ' + mx('43° + 81°') + ', the two opposite interior angles. It makes 180° with the 56° angle beside it, so those two are not equal.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“A bigger triangle has a bigger angle sum.”', agree: false,
        hint: 'Think of the triangle drawn twice as large. Did any of its corners get wider?', why: 'Longer sides do not change the angles. The angle sum of every triangle is 180°.' },
      { who: who[1], say: '“An exterior angle of a triangle equals the two opposite interior angles added together.”', agree: true,
        hint: 'Think of the triangle with interior angles of 43° and 81°. How did those two compare with the exterior angle at the third corner?', why: 'Each is what is left of 180° once the third interior angle is taken away.' },
      { who: who[2], say: '“An exterior angle is the same size as the interior angle next to it.”', agree: false,
        hint: 'The two sit side by side on a straight line. Do two angles on a straight line have to be equal?', why: 'They add to 180°, so they are equal only when both are 90°.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. Size does not change the angle sum, and an exterior angle makes 180° with the interior angle beside it.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

// Card 2 part 2: the student's triangle (yellow) and the same triangle twice as large (purple). done: write the sizes
// on the larger one and give matching corners matching arcs.
function pair2(big, done) {
  const f = big ? 'second' : 'known', m = (n, lab) => ({ fill: f, arcs: done ? n : 1, lab: done && big ? lab : '' });
  return { A: now2.A, B: now2.B, base: big ? 190 : 95, rf: big ? 24 : 15, marks: { a: m(1, true), b: m(2, true), c: m(3, true) },
    say: big ? 'The same triangle drawn twice as large' : 'The triangle you made' };
}

const SECTIONS = [[0, 'Three corners make a straight line'], [4, 'Why it is always 180°'], [10, 'Exterior angles']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The angles of every triangle add to 180°.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + triSvg(more({ base: 62, rf: 11, say: '' }, o), false) + '</span>';
  const f = fill => ({ fill });
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art({ A: 50, B: 60, marks: { a: f('known'), b: f('known'), c: f('known') } }) + '<span>The angles of every triangle add to 180°, whatever its shape or size.</span></li>' +
    '<li>' + art({ A: 50, B: 60, par: true, parLen: 24, marks: { a: f('known'), tl: f('known'), b: f('second'), tr: f('second') } }) + '<span>The reason: a line through the top, parallel to the base, makes two pairs of alternate angles.</span></li>' +
    '<li>' + art({ A: 65, B: 65, ticks: { bc: 1, ca: 1 }, marks: { a: f('find'), b: f('find') } }) + '<span>Two equal sides give two equal angles.</span></li>' +
    '<li>' + art({ A: 50, B: 60, ext: 'b', extLen: 30, marks: { a: f('known'), c: f('known'), x: f('find') } }) + '<span>An exterior angle equals the sum of the two opposite interior angles.</span></li></ul>'));
}
