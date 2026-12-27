/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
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

// A typed number. post: the unit shown after the box (the degree sign, or '' for a count). A decimal is read as well, so that it
// gets feedback and not "type a number"; a typed degree sign, comma or space is ignored.
function makeAnswer(host, label, ctx, post) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ka-box">' +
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
const NUMW = 'Type a whole number, using digits only.';

// Why? panels: the question's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ka-wy"><div class="ka-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ka-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

const RAD = Math.PI / 180;

/* ---------- two lines and a transversal, drawn to scale (from angles-on-parallel-lines and reasoning-with-angles) ---------- */
// The picture is drawn from its angles, so every angle on it is the size its label says.
// Directions are in degrees, anticlockwise from "to the right". The transversal turns about the middle of the
// picture. Crossing 0 is on the first (top) line and crossing 1 on the second (bottom) line.
// The eight angles have keys 0 to 7: key = 4 × crossing + position, and the positions run anticlockwise from the
// line's right-hand end: 0 upper right, 1 upper left, 2 lower left, 3 lower right. So on parallel lines
//   corresponding angles are k and k + 4; alternate angles are 2 and 4, or 3 and 5; co-interior angles are 2 and 5,
//   or 3 and 4; vertically opposite angles are k and k + 2 at one crossing.
// o: { a: the direction of the transversal (with level lines, the size of angle 0),
//      tilt: the direction of the first line (default 0), tilt2: the direction of the second line (default: the same,
//      so the lines are parallel and carry arrowheads), one: true for a single line and crossing (keys 0 to 3),
//      k: scale of the geometry (default 1; the labels stay the same size), hw, hh: half the width and height in
//      pixels before scaling (165, 118), sep: how far apart the lines are (104),
//      marks: { key: { fill: 'known' (yellow), 'find' (blue) or 'second' (purple), lab: a label such as '65°' or '?',
//               or true to write the angle's size as it is now, arc: 2 for a double arc } },
//      tap: 'one' or 'many' makes the angles buttons, can: the keys that can be tapped (default: every angle that is
//      not marked), sel: the keys chosen (blue), bad: chosen keys to colour amber,
//      turn: true gives the transversal a handle (min and max limit a: 35 to 145); turn: 'tilt' puts the handle on
//      the first line and turns that line about its middle instead (min and max limit tilt),
//      slide: true draws a purple copy of the first crossing that can slide along the transversal onto the second
//      (slid: true puts it there; ghostMarks: true makes the copy carry the first crossing's marked angles),
//      ladder: half the width of a ladder in pixels (the lines become rungs between two rails),
//      labs: [{ t, at: [x, y] from the middle in pixels (y up), a: 'start', 'middle' or 'end' }] other labels,
//      s: scale on the page, say: the description for a screen reader }
const POS = ['upper right', 'upper left', 'lower left', 'lower right'];
function angGeo(o) {
  const k = o.k || 1, hw = (o.hw || 165) * k, hh = (o.hh || 118) * k, pad = 8, T = o.a;
  const dirs = o.one ? [o.tilt || 0] : [o.tilt || 0, o.tilt2 == null ? (o.tilt || 0) : o.tilt2];
  const sep = (o.sep || 104) * k, lad = o.ladder ? o.ladder * k : 0;
  const anchor = o.one ? [[0, 0]] : [[0, sep / 2], [0, -sep / 2]];
  const u = [Math.cos(T * RAD), Math.sin(T * RAD)];
  // where the transversal (through the middle, along u) meets each line (through its anchor, along v)
  const X = dirs.map((d, c) => {
    const A = anchor[c], v = [Math.cos(d * RAD), Math.sin(d * RAD)];
    const t = (A[0] * v[1] - A[1] * v[0]) / (u[0] * v[1] - u[1] * v[0]);
    return [t * u[0], t * u[1]];
  });
  const half = lad || hw - 10;
  const ends = dirs.map((d, c) => { const A = anchor[c], v = [Math.cos(d * RAD), Math.sin(d * RAD)], s = half / Math.abs(v[0]); return [[A[0] - s * v[0], A[1] - s * v[1]], [A[0] + s * v[0], A[1] + s * v[1]]]; });
  const tmax = Math.min((hh - 6) / Math.abs(u[1]), (hw - 10) / Math.max(Math.abs(u[0]), 1e-6));
  const rays = dirs.map(d => [d, T, d + 180, T + 180]);
  const size = key => { const c = key >> 2, base = T - dirs[c]; return key % 2 ? 180 - base : base; };
  return { k, hw, hh, pad, T, dirs, sep, lad, anchor, X, ends, tmax, u, rays, size, W: 2 * hw + 2 * pad, H: 2 * hh + 2 * pad, parallel: dirs.length === 2 && dirs[0] === dirs[1] };
}
const angKeys = o => o.one ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5, 6, 7];
const angCan = o => o.can || angKeys(o).filter(k => !(o.marks && o.marks[k]));
const angName = (o, key) => 'The ' + POS[key % 4] + ' angle' + (o.one ? '' : ' at the ' + (key < 4 ? 'top' : 'bottom') + ' crossing');
function angleSvg(o, live) {
  const g = angGeo(o), n1 = x => x.toFixed(1), marks = o.marks || {}, sel = o.sel || [], bad = o.bad || [];
  const P = p => [g.pad + g.hw + p[0], g.pad + g.hh - p[1]];
  const pt = p => n1(p[0]) + ' ' + n1(p[1]);
  const at = (c, r, deg) => P([g.X[c][0] + r * Math.cos(deg * RAD), g.X[c][1] + r * Math.sin(deg * RAD)]);
  const seg = (cls, a, b) => '<line class="' + cls + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
  const arc = (key, r) => { const c = key >> 2, r0 = g.rays[c][key % 4]; return 'M' + pt(at(c, r, r0)) + 'A' + n1(r) + ' ' + n1(r) + ' 0 0 0 ' + pt(at(c, r, r0 + g.size(key))); };
  const sector = (key, r) => 'M' + pt(P(g.X[key >> 2])) + 'L' + arc(key, r).slice(1) + 'Z';
  const RF = Math.max(15, 24 * g.k), RH = Math.min(48, g.sep / 2 - 2);
  const can = live && o.tap ? angCan(o) : [];
  let under = '', lines = '', over = '', hits = '';
  angKeys(o).forEach(key => {
    const m = marks[key], on = sel.includes(key), c = key >> 2, sz = g.size(key);
    const cls = on ? 'sel' + (bad.includes(key) ? ' no' : '') : m && m.fill ? m.fill : can.includes(key) ? 'tapf' : '';
    if (cls) {
      under += '<path class="ka-w ' + cls + '" d="' + sector(key, RF) + '"/>';
      over += '<path class="ka-arc ' + cls + '" d="' + arc(key, RF) + '"/>' + (m && m.arc === 2 ? '<path class="ka-arc ' + cls + '" d="' + arc(key, RF - 5) + '"/>' : '');
    }
    if (m && m.lab) {
      const t = m.lab === true ? Math.round(sz) + '°' : m.lab, mid = g.rays[c][key % 4] + sz / 2;
      const rl = Math.max(RF + 18, Math.min(RF + 42, 17 / Math.tan(sz / 2 * RAD) + 6)), a = at(c, rl, mid);
      over += '<text class="ka-l' + (t[0] === '?' || m.fill === 'find' ? ' q' : '') + (/^[a-z]( |$)/.test(t) ? ' it' : '') + '" x="' + n1(a[0]) + '" y="' + n1(a[1] + 6) + '" text-anchor="middle">' + t + '</text>';
    }
    if (can.includes(key)) hits += '<path class="ka-hit" d="' + sector(key, RH) + '" data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + angName(o, key) + '"/>';
  });
  if (g.lad) lines += [-1, 1].map(sd => seg('ka-rail', P([sd * g.lad, -g.hh + 3]), P([sd * g.lad, g.hh - 3]))).join('');
  g.ends.forEach((e, c) => {
    lines += seg('ka-ln', P(e[0]), P(e[1]));
    if (g.parallel && o.arrows !== false) {
      // matching arrowheads mark parallel lines
      const d = g.dirs[c] * RAD, v = [Math.cos(d), -Math.sin(d)], n = [-v[1], v[0]], f = g.lad ? 36 * g.k - g.lad : g.hw - 10 - 24 * Math.max(g.k, 0.6);
      const p = P([g.anchor[c][0] + f * Math.cos(d), g.anchor[c][1] + f * Math.sin(d)]), q = 6;
      lines += '<path class="ka-arrow" d="M' + pt([p[0] - 8 * v[0] + q * n[0], p[1] - 8 * v[1] + q * n[1]]) + 'L' + pt(p) + 'L' + pt([p[0] - 8 * v[0] - q * n[0], p[1] - 8 * v[1] - q * n[1]]) + '"/>';
    }
  });
  const e0 = P([-g.tmax * g.u[0], -g.tmax * g.u[1]]), e1 = P([g.tmax * g.u[0], g.tmax * g.u[1]]);
  lines += seg('ka-ln ka-tr', e0, e1);
  let ghost = '';
  if (o.slide && !o.one) {
    // a copy of the first crossing: a piece of its line and a piece of the transversal, which slides onto the second
    const d = g.dirs[0], L = 74 * g.k, S = 34 * g.k, a = P(g.X[0]), b = P(g.X[1]);
    let gm = '';
    if (o.ghostMarks) [0, 1, 2, 3].forEach(key => { if (marks[key] && marks[key].fill) gm += '<path class="ka-w second" d="' + sector(key, RF) + '"/><path class="ka-arc second" d="' + arc(key, RF) + '"/>'; });
    ghost = '<g class="ka-ghost" style="--dx:' + n1(b[0] - a[0]) + 'px;--dy:' + n1(b[1] - a[1]) + 'px">' + gm + seg('ka-gl', at(0, L, d + 180), at(0, L, d)) + seg('ka-gl', at(0, S, g.T + 180), at(0, S, g.T)) + '</g>';
  }
  (o.labs || []).forEach(l => { const a = P(l.at); over += '<text class="ka-l" x="' + n1(a[0]) + '" y="' + n1(a[1] + 6) + '" text-anchor="' + (l.a || 'middle') + '">' + l.t + '</text>'; });
  let knob = '';
  if (o.turn) {
    const e1 = g.ends[0][1], dv = [Math.cos(g.dirs[0] * RAD), Math.sin(g.dirs[0] * RAD)];
    const kp = o.turn === 'tilt' ? P([e1[0] - 4 * dv[0], e1[1] - 4 * dv[1]]) : P([(g.tmax - 4) * g.u[0], (g.tmax - 4) * g.u[1]]);
    knob = '<circle class="ka-knob" cx="' + n1(kp[0]) + '" cy="' + n1(kp[1]) + '" r="9"/>';
    if (live) knob += '<circle class="ka-grab" cx="' + n1(kp[0]) + '" cy="' + n1(kp[1]) + '" r="22" tabindex="0" role="slider" aria-label="' + (o.turn === 'tilt' ? 'The tilt of the top line, in degrees' : 'The direction of the transversal, in degrees') + '" aria-valuemin="' + o.min + '" aria-valuemax="' + o.max + '" aria-valuenow="' + (o.turn === 'tilt' ? o.tilt : o.a) + '"/>';
  }
  return '<svg class="ka-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live && (o.tap || o.turn) ? 'group' : 'img') + '" aria-label="' + (o.say || 'Lines crossing') + '">' + under + lines + ghost + over + knob + hits + '</svg>';
}
const angWidth = o => 'width:min(100%,' + (angGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';

// A still picture of the lines and their angles, as HTML (for bridges, Why? panels and rows of pictures).
// cap: a caption under the picture.
const anglePic = (o, cap) => '<div class="ka-pic' + (o.slid ? ' slid' : '') + '" style="' + angWidth(o) + '">' + angleSvg(o, false) + (cap ? '<p class="ka-cap">' + cap + '</p>' : '') + '</div>';

// The picture on a card. With o.tap the student taps angles: sel() is the list of keys chosen. With o.turn the
// student turns the transversal by dragging its handle, with the arrow keys on the handle, or with the two buttons
// (5° a press); the sizes written on the angles follow. With o.turn 'tilt' the handle and buttons tilt the top line, 1° a press. With o.slide a button slides a copy of the first crossing
// along the transversal onto the second, and back.
// ctx.touch(true) is called when an angle is chosen. a() is the transversal's direction; set(keys) chooses angles;
// update(more) changes the picture; mark('bad' or 'good', keys) colours the choice; slide(on) moves the copy;
// lock() ends tapping and turning.
function makeAngles(host, o, ctx) {
  o = Object.assign({ min: 35, max: 145 }, o);
  const wrap = h('<div class="ka-wrap"><div class="ka-pic" style="' + angWidth(o) + '"></div><div class="ka-bar"></div></div>');
  const box = $('.ka-pic', wrap), bar = $('.ka-bar', wrap);
  let locked = false, drag = false, slid = !!o.slid;
  const tilt = () => o.turn === 'tilt', val = () => tilt() ? o.tilt : o.a;
  function bars() {
    bar.replaceChildren();
    if (o.turn) {
      (tilt() ? [[1, 'Tilt up', 'Tilt the right end of the top line up by 1 degree', '↺'], [-1, 'Tilt down', 'Tilt the right end of the top line down by 1 degree', '↻']]
        : [[5, 'Turn left', 'Turn the transversal 5 degrees anticlockwise', '↺'], [-5, 'Turn right', 'Turn the transversal 5 degrees clockwise', '↻']]).forEach(b => {
        const el = h('<button type="button" class="ka-btn" aria-label="' + b[2] + '"><span aria-hidden="true">' + b[3] + '</span> ' + b[1] + '</button>');
        el.dataset.d = b[0];
        el.onclick = () => go(val() + b[0]);
        bar.append(el);
      });
    }
    if (o.slide) {
      const el = h('<button type="button" class="ka-btn"></button>');
      el.onclick = () => api.slide(!slid);
      bar.append(el);
    }
  }
  function draw(focus) {
    box.setAttribute('style', angWidth(o));
    box.innerHTML = angleSvg(o, !locked);
    bar.hidden = locked || !(o.turn || o.slide);
    [...bar.children].forEach(b => {
      if (b.dataset.d) b.disabled = +b.dataset.d > 0 ? val() >= o.max : val() <= o.min;
      else b.textContent = slid ? 'Slide it back' : 'Slide the top crossing down';
    });
    if (focus != null) { const el = box.querySelector(focus === 'grab' ? '.ka-grab' : '.ka-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function go(a, focus) {
    a = Math.max(o.min, Math.min(o.max, Math.round(a)));
    if (locked || !o.turn || a === val()) return;
    if (tilt()) o.tilt = a; else o.a = a;
    draw(focus ? 'grab' : null);
    if (o.onturn) o.onturn(a);
  }
  function tap(key, byKey) {
    if (locked || !o.tap) return;
    const s = o.sel || [];
    o.sel = o.tap === 'many' ? (s.includes(key) ? s.filter(x => x !== key) : s.concat(key)) : [key];
    o.bad = [];
    box.classList.remove('bad', 'good');
    draw(byKey ? key : null);
    if (ctx) ctx.touch(o.sel.length > 0);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.ka-hit'); if (el) tap(+el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ka-hit');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); tap(+el.dataset.k, true); return; }
    if (e.target.closest('.ka-grab') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault(); go(val() + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? 1 : -1), true);
    }
  });
  box.addEventListener('pointerdown', e => { if (locked || !e.target.closest('.ka-grab')) return; drag = true; try { box.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = $('svg', box).getBoundingClientRect(), g = angGeo(o);
    const x = (e.clientX - r.left) / r.width * g.W - g.pad - g.hw, y = g.pad + g.hh - (e.clientY - r.top) / r.height * g.H;
    if (tilt()) { if (x > 20) go(Math.atan2(y - g.sep / 2, x) / RAD); } else if (y > 4) go(Math.atan2(y, x) / RAD);
  });
  const drop = () => { drag = false; };
  box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
  const api = {
    a: () => o.a,
    tilt: () => o.tilt || 0,
    sel: () => (o.sel || []).slice().sort((p, q) => p - q),
    set(keys) { o.sel = keys.slice(); o.bad = []; draw(); },
    update(more2) { Object.assign(o, more2); if (more2.slid != null) { slid = !!more2.slid; box.classList.toggle('slid', slid); } bars(); draw(); },
    mark(c, keys) { box.classList.remove('bad', 'good'); if (c) box.classList.add(c); if (c === 'bad' && keys) { o.bad = keys.slice(); draw(); } },
    slide(on) { slid = !!on; box.classList.toggle('slid', slid); draw(); },
    lock() { locked = true; draw(); }
  };
  box.classList.toggle('slid', slid);
  bars(); draw();
  host.append(wrap);
  return api;
}

/* ---------- a triangle drawn to scale from two of its angles (from angles-in-a-triangle) ---------- */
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
      if (cls) under += '<path class="ka-band ' + cls + '" d="' + arcD(s, RB) + '"/>';
      if (tapk) hits += hit(['ka-hitb', arcD(s, RB)]);
      return;
    }
    if (cls && m && m.sq) {
      const q = 13, u1 = [Math.cos(s.from * RAD), Math.sin(s.from * RAD)], u2 = [Math.cos((s.from + s.size) * RAD), Math.sin((s.from + s.size) * RAD)];
      const p1 = P([s.at[0] + q * u1[0], s.at[1] + q * u1[1]]), p2 = P([s.at[0] + q * (u1[0] + u2[0]), s.at[1] + q * (u1[1] + u2[1])]), p3 = P([s.at[0] + q * u2[0], s.at[1] + q * u2[1]]);
      under += '<path class="ka-w ' + cls + '" d="M' + pt(P(s.at)) + 'L' + pt(p1) + 'L' + pt(p2) + 'L' + pt(p3) + 'Z"/>';
      over += '<path class="ka-arc ' + cls + '" d="M' + pt(p1) + 'L' + pt(p2) + 'L' + pt(p3) + '"/>';
    } else if (cls) {
      under += '<path class="ka-w ' + cls + '" d="' + sector(s, RF) + '"/>';
      for (let i = 0; i < ((m && m.arcs) || 1); i++) over += '<path class="ka-arc ' + cls + '" d="' + arcD(s, RF - 5 * i) + '"/>';
    }
    if (m && m.lab) {
      const t = m.lab === true ? Math.round(s.size) + '°' : m.lab;
      const rl = Math.max(RF + 18, Math.min(RF + 42, 17 / Math.tan(s.size / 2 * RAD) + 6)) + (m.out || 0), p = polar(s.at, rl, s.from + s.size / 2);
      over += '<text class="ka-l' + (m.fill === 'find' ? ' q' : '') + '" x="' + n1(p[0]) + '" y="' + n1(p[1] + 6) + '" text-anchor="middle">' + t + '</text>';
    }
    if (tapk) hits += hit(['ka-hit', sector(s, RH)]);
  });
  const A = P(g.a), B = P(g.b), C = P(g.c);
  const arrow = (p, dir) => '<path class="ka-arrow" d="M' + pt([p[0] - 8 * dir, p[1] - 6]) + 'L' + pt(p) + 'L' + pt([p[0] - 8 * dir, p[1] + 6]) + '"/>';
  if (g.e) lines += seg('ka-ln', o.ext === 'a' ? A : B, P(g.e));
  if (g.pl) {
    lines += seg('ka-ln', P([g.pl[0], g.c[1]]), P([g.pl[1], g.c[1]]));
    if (!o.parLen) lines += arrow(P([g.pl[1] - 20, g.c[1]]), 1) + arrow(P([g.base / 2 + 4, 0]), 1);
  }
  lines += '<path class="ka-ln" d="M' + pt(A) + 'L' + pt(B) + 'L' + pt(C) + 'Z"/>';
  const ticks = o.ticks || {};
  [['ab', A, B], ['bc', B, C], ['ca', C, A]].forEach(sd => {
    const n = ticks[sd[0]] || 0, p = sd[1], q = sd[2], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, v = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], nn = [-v[1], v[0]];
    for (let i = 0; i < n; i++) {
      const d = len / 2 + (i - (n - 1) / 2) * 5, m = [p[0] + v[0] * d, p[1] + v[1] * d];
      lines += seg('ka-tick', [m[0] - 6 * nn[0], m[1] - 6 * nn[1]], [m[0] + 6 * nn[0], m[1] + 6 * nn[1]]);
    }
  });
  let knob = '';
  if (o.drag) {
    knob = '<circle class="ka-knob" cx="' + n1(C[0]) + '" cy="' + n1(C[1]) + '" r="9"/>';
    if (live) knob += '<circle class="ka-grab" cx="' + n1(C[0]) + '" cy="' + n1(C[1]) + '" r="22" tabindex="0" role="button" aria-label="The top corner of the triangle. Move it with the arrow keys."/>';
  }
  return '<svg class="ka-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live && (o.tap || o.drag) ? 'group' : 'img') + '" aria-label="' + (o.say || 'A triangle') + '">' + under + lines + over + knob + hits + '</svg>';
}
const triWidth = o => 'width:min(100%,' + (triGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';

// triAnglePic(o, cap): a still triangle, as HTML (for bridges, Why? panels and rows of pictures). cap: a caption under it.
const triAnglePic = (o, cap) => '<div class="ka-pic" style="' + triWidth(o) + '">' + triSvg(o, false) + (cap ? '<p class="ka-cap">' + cap + '</p>' : '') + '</div>';

// The triangle on a card. With o.tap the student taps one of the angles in o.can: sel() is its key.
// set(key) chooses an angle; update(more) changes the picture; mark('bad' or 'good') colours the choice; lock() ends tapping.
function makeTri(host, o, ctx) {
  o = Object.assign({}, o);
  const box = h('<div class="ka-pic"></div>');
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

/* ---------- a polygon drawn to scale from its interior angles (from angles-in-polygons) ---------- */
// The vertices are numbered 0, 1, 2, ... anticlockwise. Directions are in degrees, anticlockwise from "to the right".
// o: { angs: the interior angle at each vertex, in order (they must add to (n − 2) × 180; one may be a reflex angle),
//      lens: the lengths in pixels of the first n − 2 sides (side i runs from vertex i to vertex i + 1); the last two
//            sides are worked out so that the polygon closes,
//      rot: the direction of side 0 (0), k: scale (1),
//      marks: { vertex: { fill: 'known' (yellow), 'find' (blue) or 'second' (purple); with no fill the arc is in ink,
//               lab: a label such as '95°' or '?', turn: degrees to swing the label away from the middle of the angle } },
//      ticks: true puts a tick mark on every side (equal sides),
//      start, diags: a vertex and the vertices joined to it by diagonals; the pieces that are triangles are shaded
//             (the starting vertex gets a blue dot when own is set),
//      centre: true cuts from a point inside instead: spokes lists the vertices joined to it, ring: true marks the full
//              turn around the point in blue,
//      own: true draws the diagonals or spokes in blue (the student's own marks; otherwise dashed ink),
//      tap: true makes the vertices buttons (makeSplit), s: scale on the page, say: the description for a screen reader }
function polyGeo(o) {
  const n = o.angs.length, k = o.k || 1, hs = [];
  let hd = o.rot || 0;
  for (let i = 0; i < n; i++) { hs.push(hd); hd += 180 - o.angs[(i + 1) % n]; }
  const u = hs.map(a => [Math.cos(a * RAD), Math.sin(a * RAD)]);
  let sx = 0, sy = 0;
  o.lens.forEach((l, i) => { sx += l * u[i][0]; sy += l * u[i][1]; });
  const a = u[n - 2], b = u[n - 1], det = a[0] * b[1] - a[1] * b[0];
  const L = o.lens.concat([(-sx * b[1] + sy * b[0]) / det, (-a[0] * sy + a[1] * sx) / det]);
  const pts = [[0, 0]];
  for (let i = 0; i < n - 1; i++) pts.push([pts[i][0] + L[i] * k * u[i][0], pts[i][1] + L[i] * k * u[i][1]]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = 14;
  const bx = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  const mid = [xs.reduce((s, v) => s + v, 0) / n, ys.reduce((s, v) => s + v, 0) / n];
  return { n, hs, pts, bx, pad, mid, W: bx.x1 - bx.x0 + 2 * pad, H: bx.y1 - bx.y0 + 2 * pad };
}
// The pieces a polygon is cut into by diagonals from one vertex: each is a list of vertices.
function polyPieces(n, start, diags) {
  if (start == null) return [];
  const order = [], cuts = [0];
  for (let i = 1; i < n; i++) order.push((start + i) % n);
  order.forEach((v, p) => { if (p > 0 && p < n - 2 && diags.includes(v)) cuts.push(p); });
  cuts.push(n - 2);
  const out = [];
  for (let c = 0; c + 1 < cuts.length; c++) out.push([start].concat(order.slice(cuts[c], cuts[c + 1] + 1)));
  return out;
}
function polySvg(o, live) {
  const g = polyGeo(o), n = g.n, n1 = x => x.toFixed(1), marks = o.marks || {};
  const P = p => [g.pad + p[0] - g.bx.x0, g.pad + g.bx.y1 - p[1]], pt = p => n1(p[0]) + ' ' + n1(p[1]);
  const V = g.pts.map(P), M = P(g.mid), RF = 22;
  const path = vs => 'M' + vs.map(pt).join('L') + 'Z';
  const seg = (cls, p, q) => '<line class="' + cls + '" x1="' + n1(p[0]) + '" y1="' + n1(p[1]) + '" x2="' + n1(q[0]) + '" y2="' + n1(q[1]) + '"/>';
  let fills = '', under = '', lines = '', over = '', hits = '';
  const dg = 'ka-dg' + (o.own ? ' own' : '');
  if (o.centre) {
    const sp = o.spokes || [];
    for (let i = 0; i < n; i++) if (sp.includes(i) && sp.includes((i + 1) % n)) fills += '<path class="ka-t' + (i % 2) + (i === n - 1 && n % 2 ? ' ka-t2' : '') + '" d="' + path([M, V[i], V[(i + 1) % n]]) + '"/>';
    sp.forEach(i => { lines += seg(dg, M, V[i]); });
  } else if (o.start != null) {
    polyPieces(n, o.start, o.diags || []).forEach((pc, i) => { if (pc.length === 3) fills += '<path class="ka-t' + (i % 2) + '" d="' + path(pc.map(v => V[v])) + '"/>'; });
    (o.diags || []).forEach(v => { lines += seg(dg, V[o.start], V[v]); });
  }
  Object.keys(marks).forEach(key => {
    const i = +key, m = marks[key], from = g.hs[i], size = o.angs[i], cls = m.fill || 'plain', at = g.pts[i];
    const pol = (r, d) => P([at[0] + r * Math.cos(d * RAD), at[1] + r * Math.sin(d * RAD)]);
    const arc = 'M' + pt(pol(RF, from)) + 'A' + RF + ' ' + RF + ' 0 ' + (size > 180 ? 1 : 0) + ' 0 ' + pt(pol(RF, from + size));
    under += '<path class="ka-w ' + cls + '" d="M' + pt(V[i]) + 'L' + arc.slice(1) + 'Z"/>';
    over += '<path class="ka-arc ' + cls + '" d="' + arc + '"/>';
    if (m.lab) {
      const rl = size > 180 ? 36 : Math.max(RF + 18, Math.min(RF + 40, 17 / Math.tan(size / 2 * RAD) + 6)), p = pol(rl, from + size / 2 + (m.turn || 0));
      over += '<text class="ka-l' + (m.fill === 'find' ? ' q' : '') + '" x="' + n1(p[0]) + '" y="' + n1(p[1] + 6) + '" text-anchor="middle">' + m.lab + '</text>';
    }
  });
  lines += '<path class="ka-ln" d="' + path(V) + '"/>';
  if (o.ticks) V.forEach((p, i) => {
    const q = V[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]), v = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    lines += seg('ka-tick', [m[0] + 6 * v[1], m[1] - 6 * v[0]], [m[0] - 6 * v[1], m[1] + 6 * v[0]]);
  });
  if (o.centre) {
    if (o.ring) over += '<circle class="ka-ring" cx="' + n1(M[0]) + '" cy="' + n1(M[1]) + '" r="15"/>';
    over += '<circle class="ka-dot" cx="' + n1(M[0]) + '" cy="' + n1(M[1]) + '" r="4"/>';
  }
  if (o.start != null && !o.centre && o.own) over += '<circle class="ka-from" cx="' + n1(V[o.start][0]) + '" cy="' + n1(V[o.start][1]) + '" r="7"/>';
  if (live && o.tap) V.forEach((p, i) => {
    const on = o.centre ? (o.spokes || []).includes(i) : i === o.start || (o.diags || []).includes(i);
    over += '<circle class="ka-v" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="4"/>';
    hits += '<circle class="ka-hit" cx="' + n1(p[0]) + '" cy="' + n1(p[1]) + '" r="20" data-v="' + i + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Corner ' + (i + 1) + ' of ' + n + (i === o.start ? ', the corner the diagonals start from' : '') + '"/>';
  });
  return '<svg class="ka-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live && o.tap ? 'group' : 'img') + '" aria-label="' + (o.say || 'A polygon with ' + n + ' sides') + '">' + fills + under + lines + over + hits + '</svg>';
}
const polyWidth = o => 'width:min(100%,' + (polyGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';
// polyPic(o, cap): a still polygon, as HTML (for cards, bridges, Why? panels and rows of pictures). cap: a caption under it.
const polyPic = (o, cap) => '<div class="ka-pic" style="' + polyWidth(o) + '">' + polySvg(o, false) + (cap ? '<p class="ka-cap">' + cap + '</p>' : '') + '</div>';
// A polygon on a card that can be redrawn: update(more).
function makePoly(host, o) {
  o = Object.assign({}, o);
  const box = h('<div class="ka-pic"></div>');
  const draw = () => { box.setAttribute('style', polyWidth(o)); box.innerHTML = polySvg(o, false); };
  draw(); host.append(box);
  return { update(o2) { Object.assign(o, o2); draw(); } };
}

/* ---------- questions ---------- */
// A typed-answer question.
// q: { draw(stage): draws the picture and returns it, label, post: the unit after the box ('°' unless given), ans,
//      fb(v): feedback for one wrong value, hint: feedback for any other, big: said first when the value is 180 or more,
//      win, done(pic): changes the picture once the question is answered or shown }
const typed = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  const post = q.post == null ? '°' : q.post;
  const ans = makeAnswer(ctl, q.label, ctx, post);
  return {
    pic,
    check() {
      const v = ans.value();
      if (v === q.ans) return true;
      ans.mark('bad');
      if (isNaN(v)) return post ? NUM : NUMW;
      return (q.fb && q.fb(v)) || (q.big && v >= 180 ? q.big : '') + q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic); },
    solve() { ans.set(String(q.ans)); }
  };
};
const known = lab => ({ fill: 'known', lab });
const find = lab => ({ fill: 'find', lab });
const second = lab => ({ fill: 'second', lab });
// wide: keep the full width, for a shallow transversal whose crossings are far apart
const smallA = (o, b, k, wide) => more(more(o, b || {}), { k: k || 0.8, hw: wide ? 165 : 140, s: 1, tap: null, sel: [], bad: [] });
const smallT = (o, b) => more(more(o, b || {}), { s: 1 });
const reg = (n, len, b) => more({ angs: Array.from({ length: n }, () => (n - 2) * 180 / n), lens: Array.from({ length: n - 2 }, () => len) }, b || {});
const fan = n => Array.from({ length: n - 3 }, (_, i) => i + 2);          // the corners joined to corner 0 by diagonals

const PL = 'angles-on-parallel-lines', RE = 'reasoning-with-angles', TR = 'angles-in-a-triangle', PO = 'angles-in-polygons';

// the pictures, each drawn to scale from its angles (the key scheme for crossings is in the comment above angGeo)
const T1 = { A: 39, B: 59, base: 190, s: 1.1, marks: { a: known('39°'), c: known('82°'), b: find('?') },
  say: 'A triangle. The angle at the left corner is 39 degrees and the angle at the top is 82 degrees. The angle at the right corner is blue and marked with a question mark' };
const T1B = { marks: { a: known('39°'), c: known('82°'), b: find('59°') } };
const C2 = { a: 32, s: 1.22, marks: { 5: known('148°'), 2: find('?') },
  say: 'A transversal crosses two parallel lines, which are marked with arrowheads. The upper left angle at the bottom crossing is 148 degrees. The lower left angle at the top crossing is blue and marked with a question mark. Both are between the lines, on the left of the transversal' };
const C2B = { marks: { 5: known('148°'), 2: find('32°') } };
const C2W = { marks: { 5: known('148°'), 1: second('148°'), 2: find('32°') },
  say: 'The 148 degree angle at the bottom crossing, its corresponding angle of 148 degrees above the top line in purple, and beside that the blue angle of 32 degrees' };
const H3 = { angs: [118, 128, 112, 131, 109, 122], lens: [120, 100, 95, 105], k: 0.9, s: 1.1, say: 'A hexagon: a polygon with 6 sides' };
const H3B = { start: 0, diags: fan(6), say: 'A hexagon cut into 4 triangles by 3 diagonals from one corner' };
const C4 = { a: 119, s: 1, marks: { 3: known('61°'), 5: known('61°') },
  say: 'A transversal crosses two parallel lines, which are marked with arrowheads. The lower right angle at the top crossing and the upper left angle at the bottom crossing are marked, and both are 61 degrees' };
const T5 = { A: 46, B: 45, base: 180, ext: 'a', s: 1.1, marks: { b: known('45°'), c: known('89°'), x: find('?') },
  say: 'A triangle with its base extended past the left corner. The interior angles at the right corner and at the top are 45 degrees and 89 degrees. The exterior angle at the left corner is blue and marked with a question mark' };
const T5B = { marks: { b: known('45°'), c: known('89°'), x: find('134°') } };
const T5W = { marks: { b: known('45°'), c: known('89°'), a: { lab: '46°' }, x: find('134°') } };
const C6 = { a: 42, s: 1.22, marks: { 7: known('138°') }, tap: 'many',
  say: 'A transversal crosses two parallel lines, which are marked with arrowheads. The lower right angle at the bottom crossing is 138 degrees. The other seven angles can be tapped' };
const C6B = { marks: { 0: { lab: '42°' }, 1: find('138°'), 2: { lab: '42°' }, 3: find('138°'), 4: { lab: '42°' }, 5: find('138°'), 6: { lab: '42°' }, 7: known('138°') }, tap: null, sel: [],
  say: 'All eight angles with their sizes. At each crossing the upper left and lower right angles are 138 degrees, and the upper right and lower left angles are 42 degrees' };
const C7 = { a: 38, tilt2: -2, s: 1, marks: { 3: known('142°'), 4: more(known('40°'), { arc: 2 }) },
  say: 'A line crosses two other lines, which have no arrowheads and look close to parallel. Between the lines, on the right of the crossing line, the angle at the top crossing is 142 degrees and the angle at the bottom crossing is 40 degrees' };
const Q8 = { angs: [87, 74, 98, 101], lens: [190, 130], s: 1.1, marks: { 0: known('87°'), 1: known('74°'), 2: find('?'), 3: known('101°') },
  say: 'A quadrilateral. Three of its angles are 74 degrees, 101 degrees and 87 degrees. The fourth is blue and marked with a question mark' };
const Q8B = { marks: { 0: known('87°'), 1: known('74°'), 2: find('98°'), 3: known('101°') } };
const T10 = { A: 33, B: 33, base: 240, s: 1.1, ticks: { bc: 1, ca: 1 }, marks: { c: known('114°'), a: find('?') },
  say: 'A triangle with two equal sides, shown by a tick mark on each. The angle between the equal sides, at the top, is 114 degrees. The angle at the left end of the base is blue and marked with a question mark' };
const T10B = { marks: { c: known('114°'), a: find('33°'), b: find('33°') } };

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Angles',
  sub: 'There are 10 questions, mixed from the four lessons on angles: parallel lines, reasons, triangles and polygons. Some ask for a size and some ask for a reason. After two tries, the check shows the answer and moves on.'
},

/* 1: the third angle of a triangle */ {
  from: TR,
  prompt: 'Two angles of this triangle are 39° and 82°. What is the third angle?',
  why: () => whyBox(triAnglePic(smallT(T1, T1B)), 13.5, [
    'The three angles of a triangle add to 180°, and two of them use up ' + mx('39° + 82° = 121°') + '.',
    'The third angle is what is left: ' + mx('180° − 121° = 59°') + '.'
  ]),
  build: typed({
    draw: stage => makeTri(stage, T1),
    label: 'Third angle =', ans: 59,
    fb: v => v === 121 ? 'That is the two given angles added together. The third angle is what is left of the triangle’s angle sum.'
      : v === 141 || v === 98 ? 'That takes only one of the given angles away from 180°. Both of them are part of the angle sum.'
      : v === 239 ? 'That starts from 360°, a full turn. What do the three angles of a triangle add to?'
      : v === 43 ? 'That is the difference between the two given angles. All three angles together make the triangle’s angle sum. How much is left for the third?' : '',
    hint: 'Think of the angle sum of a triangle. Two of the three angles are known: how much is left for the third?',
    big: 'The three angles of a triangle make 180° together, so each of them must be less than 180°. ',
    win: mx('180° − 39° − 82° = 59°') + '. The third angle is what is left of the angle sum, 180°.',
    done: pic => pic.update(T1B)
  })
},

/* 2: co-interior angles (read as equal) */ {
  from: PL,
  prompt: 'A transversal crosses two parallel lines, and one angle is 148°. What size is the blue angle, which is co-interior with it?',
  why: () => whyBox(anglePic(smallA(C2, C2W, 0.8, true)), 17.5, [
    'The angle that corresponds to the 148° angle is above the top line, in purple. It sits beside the blue angle on a straight line.',
    'So the blue angle is ' + mx('180° − 148° = 32°') + '. Co-interior angles on parallel lines add to 180°. They are equal only when both are 90°.'
  ]),
  build: typed({
    draw: stage => makeAngles(stage, C2),
    label: 'Blue angle =', ans: 32,
    fb: v => v === 148 ? 'That makes the two angles equal. Compare how wide they look in the picture. Both are between the parallel lines, on the same side of the transversal. What do such a pair make together?'
      : v === 212 ? 'That is ' + mx('360° − 148°') + ', which is more than a straight line. The two angles do not make a full turn together. Picture the 148° angle sliding up the transversal to the top crossing. What is beside it there?'
      : v === 58 ? 'That takes 90° away, but nothing here is a right angle. Picture the 148° angle sliding up the transversal to the top crossing. What is beside it there?' : '',
    hint: 'The two angles are between the parallel lines, on the same side of the transversal. What do such a pair make together?',
    big: 'An angle at a crossing is less than a straight line, so it is less than 180°. ',
    win: mx('180° − 148° = 32°') + '. Co-interior angles on parallel lines add to 180°. Here they are not equal.',
    done: pic => pic.update(C2B)
  })
},

/* 3: the angle sum of a hexagon (a triangle for every side) */ {
  from: PO,
  prompt: 'A hexagon is a polygon with 6 sides. What is the angle sum of a hexagon?',
  why: () => whyBox(polyPic(more(H3, more(H3B, { s: 1 }))), 13, [
    'Diagonals from one corner cut a hexagon into ' + mx('6 − 2 = 4') + ' triangles, and their angles fill the six corners exactly.',
    mx('4 × 180° = 720°') + '. Not ' + mx('6 × 180°') + ': there are 6 sides but only 4 triangles.'
  ]),
  build: typed({
    draw: stage => makePoly(stage, H3),
    label: 'Angle sum =', ans: 720,
    fb: v => v === 1080 ? 'That is ' + mx('6 × 180°') + ', a triangle for every side. Picture the diagonals from one corner of the hexagon. How many triangles do they make?'
      : v === 900 ? 'That is ' + mx('5 × 180°') + '. Picture the diagonals from one corner of the hexagon: there are fewer than 5 triangles.'
      : v === 540 ? 'That is ' + mx('3 × 180°') + ', the angle sum of a pentagon. 3 is also the number of diagonals from one corner of a hexagon. How many triangles do they make?'
      : v === 360 ? 'That is the angle sum of a quadrilateral, which cuts into 2 triangles. A hexagon cuts into more.'
      : v === 180 ? 'That is the angle sum of one triangle. A hexagon cuts into several triangles.'
      : v === 120 ? 'That would be one angle of a hexagon whose six angles are all equal. The angle sum is all six angles together.'
      : v === 6 || v === 4 ? 'That is a count, not a number of degrees. The angle sum is the total of the six angles inside the hexagon.' : '',
    hint: 'Picture the diagonals from one corner of the hexagon. They cut it into triangles, and each triangle has an angle sum of 180°.',
    win: mx('4 × 180° = 720°') + '. A hexagon cuts into 4 triangles from one corner, 2 fewer than its 6 sides.',
    done: pic => pic.update(H3B)
  })
},

/* 4: the reason two angles are equal */ {
  from: RE,
  prompt: 'These lines are parallel, and the two marked angles are both 61°. Why are they equal?',
  why: () => whyBox(anglePic(smallA(C4)), 15, [
    'Both angles are between the parallel lines, and they are on opposite sides of the transversal. That makes them alternate angles.',
    'Alternate angles are equal when the lines are parallel. Corresponding angles would sit in the same position at each crossing, and co-interior angles would be on the same side of the transversal.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(anglePic(C4)));
    const ch = makeChoices(ctl, ['Corresponding angles on parallel lines', 'Alternate angles on parallel lines', 'Co-interior angles on parallel lines'], ctx);
    ch.wrap.classList.add('ka-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Corresponding angles are in the same position at each crossing. Is each of these angles above its line, or below it?';
        return 'Co-interior angles are on the same side of the transversal, and on parallel lines they add to 180°. Which side of the transversal is each of these angles on?';
      },
      win: () => 'Both angles are between the lines, on opposite sides of the transversal. They are alternate angles, and the lines are parallel.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 5: an exterior angle (the third interior angle given instead) */ {
  from: TR,
  prompt: 'Two interior angles of this triangle are 45° and 89°. What is the exterior angle at the third vertex, marked in blue?',
  why: () => whyBox(triAnglePic(smallT(T5, T5W)), 16.5, [
    'The third interior angle is ' + mx('180° − 45° − 89° = 46°') + '. The exterior angle is beside it on a straight line: ' + mx('180° − 46° = 134°') + '.',
    'One step does the same job: ' + mx('45° + 89° = 134°') + '. An exterior angle equals the two opposite interior angles added.'
  ]),
  build: typed({
    draw: stage => makeTri(stage, T5),
    label: 'Exterior angle =', ans: 134,
    fb: v => v === 46 ? 'That is the third interior angle, inside the triangle. The exterior angle is beside it, on the same straight line.'
      : v === 135 || v === 91 ? 'That takes one of the given angles from 180°. Neither given angle is on a straight line with the exterior angle: both are opposite it.'
      : v === 44 ? 'That is the difference between the two given angles. Look at the picture: the exterior angle is wider than either of them.'
      : v === 226 ? 'That is more than a straight line. The exterior angle and the interior angle beside it make only 180° together.' : '',
    hint: 'The exterior angle sits on a straight line with the interior angle beside it. Find that interior angle first, or use the two interior angles opposite the exterior angle.',
    big: 'An exterior angle is part of a straight line, so it is less than 180°. ',
    win: mx('45° + 89° = 134°') + '. The exterior angle equals the sum of the two opposite interior angles.',
    done: pic => pic.update(T5B)
  })
},

/* 6: every angle equal to the one given */ {
  from: PL,
  prompt: 'One angle on these parallel lines is 138°. Tap every other angle in the diagram that is also 138°.',
  sub: 'Tap an angle again to take it off.',
  why: () => whyBox(anglePic(smallA(C6, C6B, 0.86, true)), 18.5, [
    'The angle vertically opposite the 138° angle is equal to it. So is its corresponding angle at the top crossing, and the angle vertically opposite that one.',
    'Each of the other four sits beside a 138° angle on a straight line, so it is ' + mx('180° − 138° = 42°') + '.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeAngles(stage, C6, ctx), right = [1, 3, 5];
    return {
      check() {
        const s = pic.sel(), extra = s.filter(k => !right.includes(k)), missing = right.filter(k => !s.includes(k));
        if (!extra.length && !missing.length) return true;
        if (extra.length) pic.mark('bad', extra);
        if (extra.includes(4) || extra.includes(6)) return 'At least one angle you tapped sits beside the 138° angle on a straight line. Those two add to 180°, so that one is not 138°.';
        if (extra.length) return 'At least one angle you tapped is narrower than a right angle, so it cannot be 138°. Compare each angle you tapped with the 138° angle.';
        return 'Every angle you tapped is 138°, but there ' + (missing.length === 1 ? 'is one more' : 'are more') + '. Look at both crossings: which rules give an equal angle?';
      },
      win: () => 'Three angles: the vertically opposite angle, the corresponding angle at the top crossing, and the angle vertically opposite that one. The other four are each ' + mx('180° − 138° = 42°') + '.',
      won() { pic.update(C6B); pic.lock(); },
      solve() { pic.set(right); }
    };
  }
},

/* 7: lines that only look parallel */ {
  from: RE,
  prompt: 'A line crosses two other lines, and a pair of co-interior angles are 142° and 40°. Are the two lines parallel?',
  why: () => whyBox(anglePic(smallA(C7)), 15, [
    'Co-interior angles on parallel lines add to exactly 180°. Here ' + mx('142° + 40° = 182°') + ', so the lines are not parallel.',
    'They are 2° apart, which is hard to see. A picture can suggest that lines are parallel, but only the sizes or the arrowheads can show it.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(anglePic(C7)));
    const ch = makeChoices(ctl, ['Yes, because they look parallel', 'There is not enough to tell', 'No, because the two angles do not add to 180°'], ctx);
    ch.wrap.classList.add('ka-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Lines that are a degree or two apart look the same as parallel lines in a picture. Use the two sizes instead. What would a pair of co-interior angles make together if the lines were parallel?';
        return 'There are no arrowheads, but the two sizes are enough. What would a pair of co-interior angles make together if the lines were parallel?';
      },
      win: () => mx('142° + 40° = 182°') + ', not 180°, so the lines are not parallel. They only look it: they are 2° apart and would meet far off to the left.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 8: the fourth angle of a quadrilateral */ {
  from: PO,
  prompt: 'Three angles of this quadrilateral are 74°, 101° and 87°. What is the fourth angle?',
  why: () => whyBox(polyPic(more(Q8, more(Q8B, { s: 1 }))), 14, [
    'A quadrilateral cuts into 2 triangles, so its four angles add to ' + mx('2 × 180° = 360°') + '.',
    'Three of them use up ' + mx('74° + 101° + 87° = 262°') + ', so the fourth is ' + mx('360° − 262° = 98°') + '.'
  ]),
  build: typed({
    draw: stage => makePoly(stage, Q8),
    label: 'Fourth angle =', ans: 98,
    fb: v => v === 262 ? 'That is the three given angles added together. The fourth angle is what is left of the quadrilateral’s angle sum.'
      : v === 278 ? 'That takes the three angles from 540°, the angle sum of a pentagon. How many triangles does a quadrilateral cut into?'
      : v === 82 ? 'That uses 180°, the angle sum of one triangle. How many triangles does a quadrilateral cut into?'
      : v === 458 ? 'That uses ' + mx('4 × 180°') + ', a triangle for every side. How many triangles does a quadrilateral cut into?' : '',
    hint: 'First find the angle sum of a quadrilateral: a diagonal cuts it into triangles. Then take away the three known angles.',
    win: mx('360° − 74° − 101° − 87° = 98°') + '. The fourth angle is what is left of 360°.',
    done: pic => pic.update(Q8B)
  })
},

/* 9: sides from an angle sum (the number of triangles given instead) */ {
  from: PO,
  prompt: 'The angle sum of a polygon is 1800°. How many sides does it have?',
  why: () => whyBox(polyPic(reg(12, 40, { start: 0, diags: fan(12), say: 'A polygon with 12 sides, cut into 10 triangles by 9 diagonals from one corner' })), 11, [
    'Each triangle gives 180°, so the polygon cuts into ' + mx('1800° ÷ 180° = 10') + ' triangles.',
    'There are 2 fewer triangles than sides, so it has ' + mx('10 + 2 = 12') + ' sides.'
  ]),
  build: typed({
    draw: stage => { stage.hidden = true; return null; },
    label: 'Number of sides =', post: '', ans: 12,
    fb: v => v === 10 ? 'That is the number of triangles: ' + mx('1800° ÷ 180°') + '. A polygon has more sides than triangles. How many more?'
      : v === 8 ? 'That takes 2 from the number of triangles. There are 2 fewer triangles than sides, so the number of sides is the larger one.'
      : v === 11 ? 'Close. The polygon cuts into 10 triangles. Compare shapes you know: a triangle is 1 triangle with 3 sides, and a quadrilateral cuts into 2 triangles and has 4 sides.'
      : v === 5 ? 'That divides by 360°. Each triangle adds 180° to the angle sum. How many triangles make 1800°?'
      : v === 1800 || v === 180 ? 'That is a number of degrees. The question asks for the number of sides. Start with how many triangles make 1800°.' : '',
    hint: 'First find how many triangles make 1800°. Then use the link between triangles and sides when a polygon is cut from one corner.',
    win: mx('1800° ÷ 180° = 10') + ' triangles, and ' + mx('10 + 2 = 12') + ' sides.'
  })
},

/* 10: an isosceles triangle (what is left, not halved) */ {
  from: TR,
  prompt: 'The tick marks show two equal sides, and the angle between them is 114°. What size is the blue angle?',
  why: () => whyBox(triAnglePic(smallT(T10, T10B)), 16, [
    'The angle sum is 180°, so the other two angles share ' + mx('180° − 114° = 66°') + '.',
    'They are opposite the equal sides, so they are equal: each is ' + mx('66° ÷ 2 = 33°') + '. Check: ' + mx('114° + 33° + 33° = 180°') + '.'
  ]),
  build: typed({
    draw: stage => makeTri(stage, T10),
    label: 'Blue angle =', ans: 33,
    fb: v => v === 66 ? 'That is what is left for the two other angles together. They are opposite the equal sides, so they are the same size. How big is one of them?'
      : v === 57 ? 'That halves the 114° angle. Take the 114° from the angle sum first. What is left is shared by the two angles opposite the equal sides.'
      : v === 114 ? 'Two angles of 114° already add to more than 180°. The equal angles are the two opposite the equal sides, not the one between them.'
      : v === 246 ? 'That starts from 360°, a full turn. What do the three angles of a triangle add to?' : '',
    hint: 'The two angles opposite the equal sides are the same size. Take the 114° from the angle sum, then share what is left.',
    big: 'The three angles of a triangle make 180° together, so each of them must be less than 180°. ',
    win: mx('180° − 114° = 66°') + ' is left for two equal angles, and ' + mx('66° ÷ 2 = 33°') + '.',
    done: pic => pic.update(T10B)
  })
}
];

const SECTIONS = [[0, 'Level Check']];
