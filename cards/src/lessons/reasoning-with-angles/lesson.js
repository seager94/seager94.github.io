// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['corresponding angles', 'alternate angles', 'co-interior angles', 'vertically opposite angles', 'supplementary angles'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ra-box">' +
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
const whyBox = (pic, width, lines) => '<div class="ra-wy"><div class="ra-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ra-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- two lines and a transversal, drawn to scale ---------- */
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
const RAD = Math.PI / 180;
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
      under += '<path class="ra-w ' + cls + '" d="' + sector(key, RF) + '"/>';
      over += '<path class="ra-arc ' + cls + '" d="' + arc(key, RF) + '"/>' + (m && m.arc === 2 ? '<path class="ra-arc ' + cls + '" d="' + arc(key, RF - 5) + '"/>' : '');
    }
    if (m && m.lab) {
      const t = m.lab === true ? Math.round(sz) + '°' : m.lab, mid = g.rays[c][key % 4] + sz / 2;
      const rl = Math.max(RF + 18, Math.min(RF + 42, 17 / Math.tan(sz / 2 * RAD) + 6)), a = at(c, rl, mid);
      over += '<text class="ra-l' + (t[0] === '?' || m.fill === 'find' ? ' q' : '') + (/^[a-z]( |$)/.test(t) ? ' it' : '') + '" x="' + n1(a[0]) + '" y="' + n1(a[1] + 6) + '" text-anchor="middle">' + t + '</text>';
    }
    if (can.includes(key)) hits += '<path class="ra-hit" d="' + sector(key, RH) + '" data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + angName(o, key) + '"/>';
  });
  if (g.lad) lines += [-1, 1].map(sd => seg('ra-rail', P([sd * g.lad, -g.hh + 3]), P([sd * g.lad, g.hh - 3]))).join('');
  g.ends.forEach((e, c) => {
    lines += seg('ra-ln', P(e[0]), P(e[1]));
    if (g.parallel && o.arrows !== false) {
      // matching arrowheads mark parallel lines
      const d = g.dirs[c] * RAD, v = [Math.cos(d), -Math.sin(d)], n = [-v[1], v[0]], f = g.lad ? 36 * g.k - g.lad : g.hw - 10 - 24 * Math.max(g.k, 0.6);
      const p = P([g.anchor[c][0] + f * Math.cos(d), g.anchor[c][1] + f * Math.sin(d)]), q = 6;
      lines += '<path class="ra-arrow" d="M' + pt([p[0] - 8 * v[0] + q * n[0], p[1] - 8 * v[1] + q * n[1]]) + 'L' + pt(p) + 'L' + pt([p[0] - 8 * v[0] - q * n[0], p[1] - 8 * v[1] - q * n[1]]) + '"/>';
    }
  });
  const e0 = P([-g.tmax * g.u[0], -g.tmax * g.u[1]]), e1 = P([g.tmax * g.u[0], g.tmax * g.u[1]]);
  lines += seg('ra-ln ra-tr', e0, e1);
  let ghost = '';
  if (o.slide && !o.one) {
    // a copy of the first crossing: a piece of its line and a piece of the transversal, which slides onto the second
    const d = g.dirs[0], L = 74 * g.k, S = 34 * g.k, a = P(g.X[0]), b = P(g.X[1]);
    let gm = '';
    if (o.ghostMarks) [0, 1, 2, 3].forEach(key => { if (marks[key] && marks[key].fill) gm += '<path class="ra-w second" d="' + sector(key, RF) + '"/><path class="ra-arc second" d="' + arc(key, RF) + '"/>'; });
    ghost = '<g class="ra-ghost" style="--dx:' + n1(b[0] - a[0]) + 'px;--dy:' + n1(b[1] - a[1]) + 'px">' + gm + seg('ra-gl', at(0, L, d + 180), at(0, L, d)) + seg('ra-gl', at(0, S, g.T + 180), at(0, S, g.T)) + '</g>';
  }
  (o.labs || []).forEach(l => { const a = P(l.at); over += '<text class="ra-l" x="' + n1(a[0]) + '" y="' + n1(a[1] + 6) + '" text-anchor="' + (l.a || 'middle') + '">' + l.t + '</text>'; });
  let knob = '';
  if (o.turn) {
    const e1 = g.ends[0][1], dv = [Math.cos(g.dirs[0] * RAD), Math.sin(g.dirs[0] * RAD)];
    const kp = o.turn === 'tilt' ? P([e1[0] - 4 * dv[0], e1[1] - 4 * dv[1]]) : P([(g.tmax - 4) * g.u[0], (g.tmax - 4) * g.u[1]]);
    knob = '<circle class="ra-knob" cx="' + n1(kp[0]) + '" cy="' + n1(kp[1]) + '" r="9"/>';
    if (live) knob += '<circle class="ra-grab" cx="' + n1(kp[0]) + '" cy="' + n1(kp[1]) + '" r="22" tabindex="0" role="slider" aria-label="' + (o.turn === 'tilt' ? 'The tilt of the top line, in degrees' : 'The direction of the transversal, in degrees') + '" aria-valuemin="' + o.min + '" aria-valuemax="' + o.max + '" aria-valuenow="' + (o.turn === 'tilt' ? o.tilt : o.a) + '"/>';
  }
  return '<svg class="ra-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live && (o.tap || o.turn) ? 'group' : 'img') + '" aria-label="' + (o.say || 'Lines crossing') + '">' + under + lines + ghost + over + knob + hits + '</svg>';
}
const angWidth = o => 'width:min(100%,' + (angGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';

// A still picture of the lines and their angles, as HTML (for bridges, Why? panels and rows of pictures).
// cap: a caption under the picture.
const anglePic = (o, cap) => '<div class="ra-pic' + (o.slid ? ' slid' : '') + '" style="' + angWidth(o) + '">' + angleSvg(o, false) + (cap ? '<p class="ra-cap">' + cap + '</p>' : '') + '</div>';

// The picture on a card. With o.tap the student taps angles: sel() is the list of keys chosen. With o.turn the
// student turns the transversal by dragging its handle, with the arrow keys on the handle, or with the two buttons
// (5° a press); the sizes written on the angles follow. With o.turn 'tilt' the handle and buttons tilt the top line, 1° a press. With o.slide a button slides a copy of the first crossing
// along the transversal onto the second, and back.
// ctx.touch(true) is called when an angle is chosen. a() is the transversal's direction; set(keys) chooses angles;
// update(more) changes the picture; mark('bad' or 'good', keys) colours the choice; slide(on) moves the copy;
// lock() ends tapping and turning.
function makeAngles(host, o, ctx) {
  o = Object.assign({ min: 35, max: 145 }, o);
  const wrap = h('<div class="ra-wrap"><div class="ra-pic" style="' + angWidth(o) + '"></div><div class="ra-bar"></div></div>');
  const box = $('.ra-pic', wrap), bar = $('.ra-bar', wrap);
  let locked = false, drag = false, slid = !!o.slid;
  const tilt = () => o.turn === 'tilt', val = () => tilt() ? o.tilt : o.a;
  function bars() {
    bar.replaceChildren();
    if (o.turn) {
      (tilt() ? [[1, 'Tilt up', 'Tilt the right end of the top line up by 1 degree', '↺'], [-1, 'Tilt down', 'Tilt the right end of the top line down by 1 degree', '↻']]
        : [[5, 'Turn left', 'Turn the transversal 5 degrees anticlockwise', '↺'], [-5, 'Turn right', 'Turn the transversal 5 degrees clockwise', '↻']]).forEach(b => {
        const el = h('<button type="button" class="ra-btn" aria-label="' + b[2] + '"><span aria-hidden="true">' + b[3] + '</span> ' + b[1] + '</button>');
        el.dataset.d = b[0];
        el.onclick = () => go(val() + b[0]);
        bar.append(el);
      });
    }
    if (o.slide) {
      const el = h('<button type="button" class="ra-btn"></button>');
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
    if (focus != null) { const el = box.querySelector(focus === 'grab' ? '.ra-grab' : '.ra-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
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
  box.addEventListener('click', e => { const el = e.target.closest('.ra-hit'); if (el) tap(+el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ra-hit');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); tap(+el.dataset.k, true); return; }
    if (e.target.closest('.ra-grab') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault(); go(val() + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? 1 : -1), true);
    }
  });
  box.addEventListener('pointerdown', e => { if (locked || !e.target.closest('.ra-grab')) return; drag = true; try { box.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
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

/* ---------- an argument in rows: a size and a reason ---------- */
const REASONS = ['Corresponding angles, parallel lines', 'Alternate angles, parallel lines', 'Co-interior angles, parallel lines', 'Vertically opposite angles', 'Angles on a straight line'];
const R = { cor: 0, alt: 1, co: 2, vo: 3, line: 4 };
// What each reason means, for feedback when it is chosen for a pair of angles it does not fit.
const MEANS = ['Corresponding angles are in the same position at each crossing.', 'Alternate angles are between the two lines, on opposite sides of the line that crosses them.',
  'Co-interior angles are between the two lines, on the same side of the line that crosses them.', 'Vertically opposite angles are across from each other at one crossing.',
  'Angles on a straight line sit side by side at one crossing.'];
// makeSteps(host, steps, ctx): one row for each step of an argument. In each row the student types the size of an
// angle and chooses its reason from the list REASONS. A row is right only when both are right.
// steps: [{ name: the angle's letter, ans: its size, reason: the index of its reason in REASONS,
//           pair: words for the two angles the reason links ('a and the 76° angle'),
//           fbV(v): feedback for one wrong size, hintV: feedback for any other wrong size }]
// result() is [{ v, r, okV, okR }] for the rows; feedback() marks the wrong parts and returns true or the feedback
// for the first row that is not right, saying which part is wrong; lock() and solve() as usual.
function makeSteps(host, steps, ctx) {
  const wrap = h('<div class="ra-steps"></div>');
  const rows = steps.map((st, i) => {
    const row = h('<div class="ra-step"><label for="st' + i + '"><i class="v">' + st.name + '</i> =</label><span class="ra-box">' +
      '<input id="st' + i + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="6"><span class="m">°</span></span>' +
      '<select aria-label="The reason for angle ' + st.name + '"><option value="">Choose a reason</option>' + REASONS.map((r, k) => '<option value="' + k + '">' + r + '</option>').join('') + '</select></div>');
    const inp = $('input', row), sel = $('select', row);
    const touch = () => ctx.touch(rows.every(r => r.inp.value.trim() !== '' && r.sel.value !== ''));
    inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); touch(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
    sel.addEventListener('change', () => { sel.classList.remove('bad', 'good'); touch(); });
    wrap.append(row);
    return { inp, sel };
  });
  host.append(wrap);
  const result = () => rows.map((r, i) => {
    const t = r.inp.value.replace(/[\s,°º]/g, ''), v = /^\d+(\.\d+)?$/.test(t) ? +t : NaN, c = r.sel.value === '' ? -1 : +r.sel.value;
    return { v, r: c, okV: v === steps[i].ans, okR: c === steps[i].reason };
  });
  return {
    result,
    feedback() {
      const res = result();
      if (res.every(x => x.okV && x.okR)) return true;
      res.forEach((x, i) => { rows[i].inp.classList.toggle('bad', !x.okV); rows[i].sel.classList.toggle('bad', !x.okR); });
      const i = res.findIndex(x => !(x.okV && x.okR)), x = res[i], s = steps[i], lead = steps.length > 1 ? 'Row ' + (i + 1) + '. ' : '';
      if (isNaN(x.v)) return lead + NUM;
      const size = (s.fbV && s.fbV(x.v)) || (x.v >= 180 ? 'Each angle here is less than a straight line, so it is less than 180°. ' : '') + s.hintV;
      if (x.okV) return lead + 'The size is right, but the reason is not. ' + MEANS[x.r] + ' Is that how ' + s.pair + ' sit?';
      if (x.okR) return lead + 'The reason is right, but the size is not. ' + size;
      return lead + 'The size and the reason both need another look. ' + size;
    },
    lock() { rows.forEach(r => { r.inp.classList.remove('bad'); r.sel.classList.remove('bad'); r.inp.classList.add('good'); r.sel.classList.add('good'); r.inp.disabled = true; r.sel.disabled = true; }); },
    solve() { rows.forEach((r, i) => { r.inp.value = String(steps[i].ans); r.sel.value = String(steps[i].reason); }); }
  };
}
// A card, or one part of a two-part card, that is a set of steps.
// q: { draw(stage, p1, ctx): draws or changes the picture and returns it, steps, win, done(pic), recap }
const stepped = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw(stage, p1, ctx), st = makeSteps(ctl, q.steps, ctx);
  return Object.assign({ pic, check: () => st.feedback(), win: () => q.win, won() { st.lock(); if (q.done) q.done(pic); }, solve() { st.solve(); } }, q.recap ? { recap: () => q.recap } : {});
};

// Put the steps of an argument in order (after makeOrder in backtracking, which drags chips into a flowchart). Here
// the steps stay where they are and the student numbers them: tap a step to give it the next number, and tap it
// again to take its number off. items: the steps, as HTML.
// order() lists the item in each place (null for a place not yet filled); mark(k, c) colours the item in place k.
function makeOrder(host, items, ctx) {
  let seq = [], locked = false;                       // seq: the items in the order they were tapped
  const wrap = h('<div class="ra-order"></div>');
  const btns = items.map((t, i) => {
    const b = h('<button type="button" class="ra-tile"><span class="ra-num"></span><span>' + t + '</span></button>');
    b.onclick = () => { if (locked) return; seq = seq.includes(i) ? seq.filter(x => x !== i) : seq.concat(i); draw(); };
    wrap.append(b);
    return b;
  });
  function draw() {
    btns.forEach((b, i) => {
      const k = seq.indexOf(i);
      b.classList.remove('bad', 'good'); b.classList.toggle('on', k >= 0);
      $('.ra-num', b).textContent = k >= 0 ? k + 1 : '';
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

/* ---------- other pictures drawn to scale: a zig-zag, a parallelogram, a folding table ---------- */
// sceneSvg(o): lines and marked angles at any points. Points are [across, up] in pixels from the middle.
// o: { hw, hh: half the width and height, k: scale of the geometry (labels stay the same size),
//      lines: [{ p, q, cls: 'dash' or 'thick', heads: how many arrowheads (parallel marks), t: where along (0 to 1) }],
//      angs: [{ at, from: the direction of its first arm in degrees, size, fill: 'known', 'find' or 'second',
//               lab, out: extra distance for the label }],
//      labs: [{ t, at, a: 'start', 'middle' or 'end', q: true for blue }], s: scale on the page, say }
function sceneSvg(o) {
  const k = o.k || 1, hw = o.hw * k, hh = o.hh * k, pad = 8, n1 = x => x.toFixed(1);
  const P = p => [pad + hw + p[0] * k, pad + hh - p[1] * k], pt = p => n1(p[0]) + ' ' + n1(p[1]);
  const RF = Math.max(15, 24 * k);
  let under = '', lines = '', over = '';
  (o.angs || []).forEach(a => {
    const c = P(a.at), at = (r, deg) => [c[0] + r * Math.cos(deg * RAD), c[1] - r * Math.sin(deg * RAD)];
    const arc = 'M' + pt(at(RF, a.from)) + 'A' + n1(RF) + ' ' + n1(RF) + ' 0 0 0 ' + pt(at(RF, a.from + a.size));
    if (a.fill) { under += '<path class="ra-w ' + a.fill + '" d="M' + pt(c) + 'L' + arc.slice(1) + 'Z"/>'; over += '<path class="ra-arc ' + a.fill + '" d="' + arc + '"/>'; }
    if (a.lab) {
      const rl = Math.max(RF + 18, Math.min(RF + 42, 17 / Math.tan(a.size / 2 * RAD) + 6)) + (a.out || 0), m = at(rl, a.from + a.size / 2);
      over += '<text class="ra-l' + (a.fill === 'find' ? ' q' : '') + (/^[a-z]$/.test(a.lab) ? ' it' : '') + '" x="' + n1(m[0]) + '" y="' + n1(m[1] + 6) + '" text-anchor="middle">' + a.lab + '</text>';
    }
  });
  (o.lines || []).forEach(l => {
    const a = P(l.p), b = P(l.q), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [-v[1], v[0]];
    lines += '<line class="' + (l.cls === 'thick' ? 'ra-rail' : 'ra-ln' + (l.cls ? ' ' + l.cls : '')) + '" x1="' + n1(a[0]) + '" y1="' + n1(a[1]) + '" x2="' + n1(b[0]) + '" y2="' + n1(b[1]) + '"/>';
    for (let i = 0; i < (l.heads || 0); i++) {
      const d = len * (l.t == null ? 0.5 : l.t) + (i - (l.heads - 1) / 2) * 9, p = [a[0] + v[0] * d, a[1] + v[1] * d];
      lines += '<path class="ra-arrow" d="M' + pt([p[0] - 8 * v[0] + 6 * n[0], p[1] - 8 * v[1] + 6 * n[1]]) + 'L' + pt(p) + 'L' + pt([p[0] - 8 * v[0] - 6 * n[0], p[1] - 8 * v[1] - 6 * n[1]]) + '"/>';
    }
  });
  (o.labs || []).forEach(l => { const a = P(l.at); over += '<text class="ra-l' + (l.q ? ' q' : '') + (l.small ? ' sm' : '') + '" x="' + n1(a[0]) + '" y="' + n1(a[1] + 6) + '" text-anchor="' + (l.a || 'middle') + '">' + l.t + '</text>'; });
  return '<svg class="ra-svg" viewBox="0 0 ' + n1(2 * hw + 2 * pad) + ' ' + n1(2 * hh + 2 * pad) + '" role="img" aria-label="' + (o.say || '') + '">' + under + lines + over + '</svg>';
}
const sceneWidth = o => 'width:min(100%,' + ((2 * o.hw * (o.k || 1) + 16) / 16 * (o.s || 1)).toFixed(2) + 'rem)';
const scenePic = (o, cap) => '<div class="ra-pic" style="' + sceneWidth(o) + '">' + sceneSvg(o) + (cap ? '<p class="ra-cap">' + cap + '</p>' : '') + '</div>';
// A scene on a card that can be redrawn: update(scene).
function makeScene(host, o) {
  const box = h('<div class="ra-pic"></div>');
  const draw = () => { box.setAttribute('style', sceneWidth(o)); box.innerHTML = sceneSvg(o); };
  draw(); host.append(box);
  return { update(o2) { o = o2; draw(); } };
}
const ang = (at, from, size, fill, lab, out) => ({ at, from, size, fill, lab, out });
// A bend between two parallel lines. al: the angle at the top line, be: the angle at the bottom line, labs: the labels
// for [the top angle, the bottom angle, the upper part of the bend, the lower part], third: draw the dashed line.
function zig(al, be, labs, third, more2) {
  const B = [70, 10], A = [B[0] - 60 / Math.tan(al * RAD), 70], C = [B[0] - 80 / Math.tan(be * RAD), -70];
  return Object.assign({ hw: 150, hh: 84, s: 1.15,
    lines: [{ p: [-140, 70], q: [140, 70], heads: 1, t: 0.2 }, { p: [-140, -70], q: [140, -70], heads: 1, t: 0.2 }, { p: A, q: B }, { p: C, q: B }].concat(third ? [{ p: [-140, 10], q: [140, 10], cls: 'dash', heads: 1, t: 0.2 }] : []),
    angs: [ang(A, -al, al, 'known', labs[0]), ang(C, 0, be, 'known', labs[1]), ang(B, 180 - al, al, 'find', labs[2]), ang(B, 180, be, 'find', labs[3])],
    say: 'Two parallel lines with a zig-zag between them. A line leaves the top line at ' + al + ' degrees, bends, and meets the bottom line at ' + be + ' degrees.' + (third ? ' A dashed line through the bend is parallel to both lines and cuts the angle at the bend into an upper part and a lower part.' : '') }, more2 || {});
}
// A parallelogram with base 170, side 120 and the angle g at its lower left corner. labs: [at the lower left, lower right, upper right].
function para(g, labs) {
  const A = [-110, -55], B = [60, -55], D = [A[0] + 120 * Math.cos(g * RAD), A[1] + 120 * Math.sin(g * RAD)], C = [B[0] + D[0] - A[0], D[1]];
  return { hw: 125, hh: 70, s: 1.15,
    lines: [{ p: A, q: B, heads: 1 }, { p: D, q: C, heads: 1 }, { p: A, q: D, heads: 2 }, { p: B, q: C, heads: 2 }],
    angs: [ang(A, 0, g, 'known', labs[0]), ang(B, g, 180 - g, 'find', labs[1]), ang(C, 180, g, 'find', labs[2])],
    say: 'A parallelogram. Matching arrowheads mark its two pairs of parallel sides. The angle at the lower left corner is ' + g + ' degrees. Angle b is at the lower right corner and angle c is at the upper right corner, opposite the given angle' };
}
// A folding table from the side: the top, the floor and two legs that cross. g: the angle between a leg and the floor.
function table(g, labs) {
  const x = 60 / Math.tan(g * RAD);
  return { hw: 150, hh: 84, s: 1.15,
    lines: [{ p: [-140, -60], q: [140, -60], heads: 1, t: 0.85 }, { p: [-100, 60], q: [100, 60], cls: 'thick' }, { p: [-100, 60], q: [100, 60], heads: 1, t: 0.85 }, { p: [-x, -60], q: [x, 60] }, { p: [x, -60], q: [-x, 60] }],
    angs: [ang([-x, -60], 0, g, 'known', labs[0]), ang([x, 60], 180, g, 'find', labs[1])],
    labs: [{ t: 'table top', at: [-98, 76], a: 'start', small: true }, { t: 'floor', at: [-138, -76], a: 'start', small: true }],
    say: 'A folding table seen from the side. The table top is parallel to the floor, and two legs cross between them. One leg makes an angle of ' + g + ' degrees with the floor, on its right. Angle a is between the same leg and the table top, on the left of the leg' };
}

/* ---------- cards ---------- */
// A typed-answer card, or one part of a two-part card.
// q: { draw(stage, p1, ctx): draws or changes the picture and returns it, label, ans, fb(v): feedback for one wrong
//      value, hint: feedback for any other, win, done(pic, p1): changes the picture once the answer is right, recap }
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
      return (q.fb && q.fb(v)) || (v >= 180 ? 'Each angle here is less than a straight line, so it is less than 180°. ' : '') + q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};
const row = (pics, big) => '<div class="ra-row' + (big ? ' big' : '') + '">' + pics.join('') + '</div>';
const known = lab => ({ fill: 'known', lab });
const find = lab => ({ fill: 'find', lab });
const small = (o, b, k) => more(more(o, b || {}), { k: k || 0.8, hw: 140, s: 1, tap: null, turn: false });
const lines2 = a => '<div class="ra-arg">' + a.map(l => '<p>' + l + '</p>').join('') + '</div>';

// the pictures, each drawn to scale from its angles (the key scheme is in the comment above angGeo)
const C1 = { a: 67, s: 1, marks: { 0: known('67°'), 4: find('67°') },
  say: 'A transversal crosses two parallel lines. The upper right angle at each crossing is marked, and both are 67 degrees' };
const C2 = { a: 76, s: 1.15, marks: { 2: known('76°'), 5: find('a') },
  say: 'A transversal crosses two parallel lines. The lower left angle at the top crossing is 76 degrees. Angle a is the upper left angle at the bottom crossing. Both are between the lines, on the left of the transversal' };
const C2B = { marks: { 2: known('76°'), 5: find('104°') } };
const C3 = { a: 62, s: 1.1, marks: { 1: known('118°'), 3: find('a'), 4: find('b') },
  say: 'A transversal crosses two parallel lines. The upper left angle at the top crossing is 118 degrees. Angle a is the lower right angle at the top crossing, across the crossing from it. Angle b is the upper right angle at the bottom crossing' };
const C3B = { marks: { 1: known('118°'), 3: find('a = 118°'), 4: find('b') } };
const C3C = { marks: { 1: known('118°'), 3: find('118°'), 4: find('62°') } };
const C5 = { a: 57, k: 0.88, s: 1, marks: { 0: known('57°'), 4: find('a'), 5: find('b') },
  say: 'A transversal crosses two parallel lines. The upper right angle at the top crossing is 57 degrees. Angle a is the upper right angle at the bottom crossing. Angle b is beside it, the upper left angle at the bottom crossing' };
const C5B = { marks: { 0: known('57°'), 4: find('57°'), 5: find('123°') } };
const C6 = { a: 53, k: 0.7, s: 1, marks: { 1: known('127°'), 3: find('y'), 7: find('z'), 4: find('x') },
  say: 'A transversal crosses two parallel lines. The upper left angle at the top crossing is 127 degrees. Angle y is the lower right angle at the top crossing. Angle z is the lower right angle at the bottom crossing. Angle x is the upper right angle at the bottom crossing' };
const C6B = { marks: { 1: known('127°'), 3: find('127°'), 7: find('127°'), 4: find('53°') } };
const STEPS6 = ['<i class="v">z</i> = 127°: it corresponds to <i class="v">y</i>, and the lines are parallel', '<i class="v">x</i> = 53°: it is on a straight line with <i class="v">z</i>', '<i class="v">y</i> = 127°: it is vertically opposite the 127° angle'], ORDER6 = [2, 0, 1];
const Z7 = zig(35, 48, ['35°', '48°', 'a', 'b'], true), Z7B = zig(35, 48, ['35°', '48°', '35°', '48°'], true);
const P8 = para(66, ['66°', 'b', 'c']), P8B = para(66, ['66°', '114°', '66°']);
const C10 = { a: 71, s: 1, arrows: false, marks: { 0: known('71°'), 4: known('71°') },
  say: 'A line crosses two other lines, which have no arrowheads. The upper right angle at each crossing is 71 degrees' };
const C11 = { a: 58, tilt2: -2, s: 1, marks: { 3: known('122°'), 4: more(known('60°'), { arc: 2 }) },
  say: 'A line crosses two other lines, which have no arrowheads and look close to parallel. Between the lines, on the right of the crossing line, the angle at the top crossing is 122 degrees and the angle at the bottom crossing is 60 degrees' };
const C12 = { a: 64, tilt: 7, tilt2: 0, s: 1.05, turn: 'tilt', min: -12, max: 12, arrows: false, marks: { 2: known(true), 4: known(true) },
  say: 'A transversal crosses two lines. The lower left angle at the top crossing and the upper right angle at the bottom crossing are marked, and each shows its size. A handle on the top line tilts it' };
const T13 = table(54, ['54°', 'a']), T13B = table(54, ['54°', '54°']);
const C14 = { a: 78, k: 0.76, s: 1, marks: { 1: known('102°'), 0: find('a'), 4: find('b'), 6: find('c') },
  say: 'A transversal crosses two parallel lines. The upper left angle at the top crossing is 102 degrees. Angle a is beside it, the upper right angle at the top crossing. Angle b is the upper right angle at the bottom crossing. Angle c is the lower left angle at the bottom crossing' };
const ROWS14 = ['Row 1: <i class="v">a</i> = 78°, angles on a straight line', 'Row 2: <i class="v">b</i> = 78°, alternate angles, parallel lines', 'Row 3: <i class="v">c</i> = 78°, vertically opposite angles'];
const C15 = { a: 64, tilt: 7, tilt2: 0, arrows: false, marks: { 2: known('57°'), 4: known('64°') },
  say: 'Two lines that are not parallel, crossed by a third. A pair of alternate angles are 57 degrees and 64 degrees' };

const cards = [

/* 1 */ {
  prompt: 'These lines are parallel, and the two marked angles are both 67°. Why are they equal?',
  sub: 'Ask a builder how they know two angles match and you get a reason, not a guess. In geometry the reason is half of the answer.',
  why: () => whyBox(anglePic(small(C1)), 15, [
    'Each angle is above its line, on the right of the transversal. That is the same position at each crossing, so they are corresponding angles.',
    'Corresponding angles are equal when the lines are parallel, and the arrowheads say that these lines are.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(anglePic(C1)));
    const ch = makeChoices(ctl, ['Vertically opposite angles', 'Alternate angles, parallel lines', 'Corresponding angles, parallel lines'], ctx);
    ch.wrap.classList.add('ra-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Vertically opposite angles are across from each other at one crossing. These two angles are at different crossings.';
        return 'Alternate angles are between the two lines, on opposite sides of the transversal. Look at where each of these angles sits at its own crossing.';
      },
      win: () => 'Both angles are in the same position at their crossing, so they are corresponding angles, and the lines are parallel.',
      won() { ch.mark(2, 'good'); ch.lock(); },
      solve() { ch.set([2]); }
    };
  }
},

/* 2 */ {
  prompt: 'The lines are parallel. Find the size of angle <i class="v">a</i> and choose the reason.',
  why: () => whyBox(anglePic(small(C2, C2B)), 15, [
    'Angle <i class="v">a</i> and the 76° angle are between the parallel lines, on the same side of the transversal, so they are co-interior angles.',
    'Co-interior angles on parallel lines add to 180°: ' + mx('180° − 76° = 104°') + '.'
  ]),
  build: stepped({
    draw: stage => makeAngles(stage, C2),
    steps: [{ name: 'a', ans: 104, reason: R.co, pair: '<i class="v">a</i> and the 76° angle',
      fbV: v => v === 76 ? 'That makes the two angles equal. Compare how wide they look: both are between the lines, on the same side of the transversal.' : v === 14 ? 'That makes 90° with the 76° angle, but nothing here is a right angle. Both angles are between the lines, on the same side of the transversal.' : '',
      hintV: 'Both angles are between the parallel lines, on the same side of the transversal. What do such a pair add to?' }],
    win: mx('180° − 76° = 104°') + ', because co-interior angles on parallel lines add to 180°.',
    done: pic => pic.update(C2B)
  })
},

/* 3 */ {
  prompt: 'No single rule links the 118° angle to angle <i class="v">b</i>. Start with angle <i class="v">a</i>, which is in between. Find its size and choose the reason.',
  why: () => whyBox(anglePic(small(C3, C3B)), 15, [
    'Angle <i class="v">a</i> is across the crossing from the 118° angle, so the two are vertically opposite.',
    'Vertically opposite angles are equal, so ' + mx('<i class="v">a</i> = 118°') + '. This rule does not need parallel lines.'
  ]),
  build: stepped({
    draw: stage => makeAngles(stage, C3),
    steps: [{ name: 'a', ans: 118, reason: R.vo, pair: '<i class="v">a</i> and the 118° angle',
      fbV: v => v === 62 ? 'That is the angle beside the 118° angle, on a straight line with it. Angle <i class="v">a</i> is across the crossing from the 118° angle.' : '',
      hintV: 'Angle <i class="v">a</i> is at the same crossing as the 118° angle, across from it. Compare how wide the two look.' }],
    win: mx('<i class="v">a</i> = 118°') + ', because vertically opposite angles are equal.',
    done: pic => pic.update(C3B),
    recap: '<i class="v">a</i> = 118° (vertically opposite angles)'
  }),
  then: {
    prompt: 'Now use angle <i class="v">a</i> to find angle <i class="v">b</i>, with its reason.',
    why: () => whyBox(anglePic(small(C3, C3C)), 15, [
      'Angles <i class="v">a</i> and <i class="v">b</i> are between the parallel lines, on the same side of the transversal: co-interior angles.',
      mx('<i class="v">b</i> = 180° − 118° = 62°') + '. Two steps, each with its own reason, link the 118° angle to <i class="v">b</i>.'
    ]),
    build: stepped({
      draw: (stage, p1) => p1.pic,
      steps: [{ name: 'b', ans: 62, reason: R.co, pair: '<i class="v">a</i> and <i class="v">b</i>',
        fbV: v => v === 118 ? 'That makes <i class="v">a</i> and <i class="v">b</i> equal. Compare how wide they look: both are between the lines, on the same side of the transversal.' : v === 28 ? 'That takes 90° away, but nothing here is a right angle. Angles <i class="v">a</i> and <i class="v">b</i> are between the lines, on the same side of the transversal.' : '',
        hintV: 'Angles <i class="v">a</i> and <i class="v">b</i> are between the parallel lines, on the same side of the transversal. What do such a pair add to?' }],
      win: mx('<i class="v">b</i> = 180° − 118° = 62°') + ', because co-interior angles on parallel lines add to 180°.',
      done: pic => pic.update(C3C)
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Every step of an argument has a size and a <b>reason</b>.',
  sub: 'Say the condition as well: “co-interior angles, parallel lines”. A rule for parallel lines is no use unless you know the lines are parallel.',
  show(stage) { stage.append(h('<div class="ra-wy">' + anglePic(small(C3, C3C, 0.85)) + lines2([mx('<i class="v">a</i> = 118°') + ' (vertically opposite angles)', mx('<i class="v">b</i> = 62°') + ' (co-interior angles, parallel lines)']) + '</div>')); }
},

/* 5 */ {
  prompt: 'Find angle <i class="v">a</i>, then angle <i class="v">b</i>. Give a reason for each.',
  sub: 'Two angles that add to 180° are called supplementary angles. Vertically opposite angles are not: they are equal.',
  why: () => whyBox(anglePic(small(C5, C5B)), 15, [
    'Angle <i class="v">a</i> is in the same position as the 57° angle, so ' + mx('<i class="v">a</i> = 57°') + ' (corresponding angles, parallel lines).',
    'Angles <i class="v">a</i> and <i class="v">b</i> sit side by side on a straight line, so ' + mx('<i class="v">b</i> = 180° − 57° = 123°') + '.'
  ]),
  build: stepped({
    draw: stage => makeAngles(stage, C5),
    steps: [
      { name: 'a', ans: 57, reason: R.cor, pair: '<i class="v">a</i> and the 57° angle',
        fbV: v => v === 123 ? 'That is ' + mx('180° − 57°') + '. Look at where <i class="v">a</i> and the 57° angle sit: each is above its line, on the right of the transversal.' : '',
        hintV: 'Angle <i class="v">a</i> and the 57° angle are each above their line, on the right of the transversal. Compare how wide they look.' },
      { name: 'b', ans: 123, reason: R.line, pair: '<i class="v">a</i> and <i class="v">b</i>',
        fbV: v => v === 57 ? 'That makes <i class="v">a</i> and <i class="v">b</i> equal. They sit side by side on a straight line, and <i class="v">b</i> is the wider one.' : v === 33 ? 'That makes 90° with <i class="v">a</i>. Angles <i class="v">a</i> and <i class="v">b</i> together make a straight line, not a right angle.' : '',
        hintV: 'Angles <i class="v">a</i> and <i class="v">b</i> sit side by side on a straight line. How many degrees do they make together?' }],
    win: mx('<i class="v">a</i> = 57°') + ' (corresponding angles, parallel lines), then ' + mx('<i class="v">b</i> = 180° − 57° = 123°') + ' (angles on a straight line).',
    done: pic => pic.update(C5B)
  })
},

/* 6 */ {
  prompt: 'This argument finds angle <i class="v">x</i> from the 127° angle in three steps, but the steps are mixed up. Put them in order.',
  sub: 'Tap the steps in order. Tap a step again to take its number off.',
  why: () => whyBox(anglePic(small(C6, C6B)), 15, [
    'Only <i class="v">y</i> can be found from the 127° angle, so that step is first. The step for <i class="v">z</i> uses <i class="v">y</i>, so it is second.',
    'The step for <i class="v">x</i> uses <i class="v">z</i>, so it is last: ' + mx('180° − 127° = 53°') + '. Each step uses the angle found just before it.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeAngles(stage, C6);
    const od = makeOrder(ctl, STEPS6, ctx);
    return {
      check() {
        const a = od.order();
        if (a.every((v, k) => v === ORDER6[k])) return true;
        a.forEach((v, k) => { if (v !== ORDER6[k]) od.mark(k, 'bad'); });
        if (a[0] !== ORDER6[0]) return 'The first step can use only the angle that is given. Which step starts from the 127° angle?';
        return 'The first step is right. Each later step uses the angle found just before it. Which step uses <i class="v">y</i>?';
      },
      win: () => 'First <i class="v">y</i>, from the given angle. Then <i class="v">z</i>, from <i class="v">y</i>. Then <i class="v">x</i>, from <i class="v">z</i>. Each step uses the angle found just before it.',
      won() { od.lock(); pic.update(C6B); },
      solve() { od.set(ORDER6); }
    };
  }
},

/* 7 */ {
  prompt: 'The two solid lines are parallel, and the dashed line through the bend is parallel to both. Find <i class="v">a</i> and <i class="v">b</i>, the two parts of the angle at the bend, with a reason for each.',
  why: () => whyBox(scenePic(more(Z7B, { k: 0.85, s: 1 })), 15, [
    'Angle <i class="v">a</i> and the 35° angle are between the top line and the dashed line, on opposite sides of the sloping line: alternate angles, so ' + mx('<i class="v">a</i> = 35°') + '.',
    'In the same way <i class="v">b</i> and the 48° angle are alternate angles between the dashed line and the bottom line, so ' + mx('<i class="v">b</i> = 48°') + '.'
  ]),
  build: stepped({
    draw: stage => makeScene(stage, Z7),
    steps: [
      { name: 'a', ans: 35, reason: R.alt, pair: '<i class="v">a</i> and the 35° angle',
        fbV: v => v === 48 ? 'That is the angle at the bottom line. Angle <i class="v">a</i> is above the dashed line. Which given angle lies between the same two parallel lines as <i class="v">a</i>?' : v === 145 ? 'That is ' + mx('180° − 35°') + '. Angle <i class="v">a</i> and the 35° angle are on opposite sides of the sloping line. Compare how wide they look.' : '',
        hintV: 'Look only at the top line, the dashed line and the sloping line between them. Angle <i class="v">a</i> and the angle at the top line are on opposite sides of the sloping line.' },
      { name: 'b', ans: 48, reason: R.alt, pair: '<i class="v">b</i> and the 48° angle',
        fbV: v => v === 35 ? 'That is the angle at the top line. Angle <i class="v">b</i> is below the dashed line. Which given angle lies between the same two parallel lines as <i class="v">b</i>?' : v === 132 ? 'That is ' + mx('180° − 48°') + '. Angle <i class="v">b</i> and the 48° angle are on opposite sides of the sloping line. Compare how wide they look.' : '',
        hintV: 'Look only at the dashed line, the bottom line and the sloping line between them. Angle <i class="v">b</i> and the angle at the bottom line are on opposite sides of the sloping line.' }],
    win: mx('<i class="v">a</i> = 35°') + ' and ' + mx('<i class="v">b</i> = 48°') + '. Each is alternate to the angle at its own parallel line.',
    done: pic => pic.update(Z7B),
    recap: '<i class="v">a</i> = 35° and <i class="v">b</i> = 48° (alternate angles, parallel lines)'
  }),
  then: {
    prompt: 'What is the size of the whole angle at the bend?',
    why: () => whyBox(scenePic(more(Z7B, { k: 0.85, s: 1 })), 15, [
      'The dashed line cuts the angle at the bend into two parts, 35° and 48°.',
      'The whole angle is ' + mx('35° + 48° = 83°') + '. One more parallel line turned a hard problem into two easy ones.'
    ]),
    build: typed({
      draw: (stage, p1) => p1.pic,
      label: 'Angle at the bend =', ans: 83,
      fb: v => v === 13 ? 'That takes one part from the other. The two parts sit side by side and together make the whole angle.'
        : v === 97 ? 'That is 180° take away the two parts. The angle at the bend is made of the two parts, side by side.'
        : v === 35 || v === 48 ? 'That is one of the two parts. The angle at the bend is both parts together.' : '',
      hint: 'The dashed line cuts the angle at the bend into the two parts you found. Put them together.',
      win: mx('35° + 48° = 83°') + '. The angle at the bend is the two alternate angles together.'
    })
  }
},

/* 8 */ {
  prompt: 'This shape is a parallelogram: both pairs of opposite sides are parallel. Find angle <i class="v">b</i>, then angle <i class="v">c</i>, with a reason for each.',
  why: () => whyBox(scenePic(more(P8B, { k: 0.85, s: 1 })), 14, [
    'The bottom side crosses the two parallel sloping sides, so <i class="v">b</i> and the 66° angle are co-interior: ' + mx('<i class="v">b</i> = 180° − 66° = 114°') + '.',
    'The right side crosses the parallel top and bottom sides, so <i class="v">c</i> and <i class="v">b</i> are co-interior: ' + mx('<i class="v">c</i> = 180° − 114° = 66°') + '. Opposite angles of a parallelogram come out equal.'
  ]),
  build: stepped({
    draw: stage => makeScene(stage, P8),
    steps: [
      { name: 'b', ans: 114, reason: R.co, pair: '<i class="v">b</i> and the 66° angle',
        fbV: v => v === 66 ? 'That makes <i class="v">b</i> equal to the 66° angle. Both are between the two sloping sides, on the same side of the bottom side. Compare how wide they look.' : v === 24 ? 'That makes 90° with the 66° angle, but the corners are not right angles. Both angles are between the two sloping sides, on the same side of the bottom side.' : '',
        hintV: 'The bottom side crosses the two parallel sloping sides. Angle <i class="v">b</i> and the 66° angle are between them, on the same side of the bottom side.' },
      { name: 'c', ans: 66, reason: R.co, pair: '<i class="v">b</i> and <i class="v">c</i>',
        fbV: v => v === 114 ? 'That is the size of <i class="v">b</i>. Angle <i class="v">c</i> and the 66° angle are in opposite corners, and no side joins them, so no rule links those two directly. Which angle shares a side with <i class="v">c</i>?' : '',
        hintV: 'The right side crosses the parallel top and bottom sides. Angles <i class="v">b</i> and <i class="v">c</i> are between them, on the same side of the right side.' }],
    win: mx('<i class="v">b</i> = 180° − 66° = 114°') + ' and ' + mx('<i class="v">c</i> = 180° − 114° = 66°') + ', each because co-interior angles on parallel lines add to 180°.',
    done: pic => pic.update(P8B)
  })
},

/* bridge */ {
  bridge: true,
  prompt: 'When no rule links two angles, go through an <b>angle in between</b>, or draw <b>one more parallel line</b>.',
  sub: 'Each step still needs its own reason.',
  show(stage) { stage.append(h('<div class="ra-wy">' + scenePic(more(Z7B, { k: 0.85, s: 1 })) + lines2([mx('35°') + ' and ' + mx('48°') + ' (alternate angles, parallel lines)', 'Angle at the bend ' + mx('= 35° + 48° = 83°')]) + '</div>')); }
},

/* 10 */ {
  prompt: 'A line crosses two other lines, and a pair of corresponding angles are both 71°. Are the two lines parallel?',
  why: () => whyBox(anglePic(small(C10, { slide: true, slid: true, ghostMarks: true, arrows: true })), 15, [
    'Slide the top crossing down the sloping line. Its 71° angle fits exactly on the 71° angle below, so the copy of the top line lies along the bottom line.',
    'The two lines point in the same direction, so they are parallel. The rule works backwards: equal corresponding angles show that lines are parallel.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeAngles(stage, C10);
    const ch = makeChoices(ctl, ['No', 'Yes, because the corresponding angles are equal', 'There is not enough to tell'], ctx);
    ch.wrap.classList.add('ra-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Picture the top crossing sliding down the sloping line until its 71° angle sits on the other 71° angle. Where does the copy of the top line lie?';
        return 'There are no arrowheads, but the angles tell you something. If the two lines pointed in different directions, could these two angles be the same size?';
      },
      win: () => 'Yes. Equal corresponding angles mean the two lines point in the same direction, so they are parallel.',
      won() { ch.mark(1, 'good'); ch.lock(); pic.update({ arrows: true }); },
      solve() { ch.set([1]); }
    };
  }
},

/* 11 */ {
  prompt: 'A line crosses two other lines, and a pair of co-interior angles are 122° and 60°. Are the two lines parallel?',
  why: () => whyBox(anglePic(small(C11)), 15, [
    'Co-interior angles on parallel lines add to exactly 180°. Here ' + mx('122° + 60° = 182°') + ', so the lines are not parallel.',
    'They are 2° apart, which is hard to see. A picture can suggest that lines are parallel, but only the sizes or the arrowheads can show it.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(anglePic(C11)));
    const ch = makeChoices(ctl, ['No, because co-interior angles on parallel lines add to 180°', 'Yes, because they look parallel', 'Yes, because the angles are close enough'], ctx);
    ch.wrap.classList.add('ra-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 0) return true;
        ch.mark(s, 'bad');
        if (s === 1) return 'Lines that are a degree or two apart look the same as parallel lines in a picture. Use the two sizes instead. What do co-interior angles on parallel lines add to?';
        return 'Close is not enough: parallel lines give an exact total. Add the two sizes and compare the result with that total.';
      },
      win: () => mx('122° + 60° = 182°') + ', not 180°, so the lines are not parallel. They only look it: they are 2° apart and would meet far off to the left.',
      won() { ch.mark(0, 'good'); ch.lock(); },
      solve() { ch.set([0]); }
    };
  }
},

/* 12 */ {
  prompt: 'Tilt the top line until the two lines are parallel. Use the two alternate angles to tell.',
  sub: 'Drag the blue handle, or use the buttons.',
  why: () => whyBox(anglePic(small(C12, { tilt: 0, arrows: true, marks: { 2: known('64°'), 4: known('64°') } })), 15, [
    'While the top line was tilted, the two alternate angles were different sizes, such as 57° and 64°.',
    'When both are 64° the lines point in the same direction. Equal alternate angles show that lines are parallel.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeAngles(stage, more(C12, { onturn: () => ctx.touch(true) }), ctx);
    return {
      check() {
        const t = pic.tilt();
        if (t === 0) return true;
        return 'The two alternate angles are ' + (64 - t) + '° and 64°. On parallel lines they would be the same size. Tilt the top line ' + (t > 0 ? 'down' : 'up') + ' until they match.';
      },
      win: () => 'Both alternate angles are 64°, so the two lines are parallel.',
      won() { pic.update({ arrows: true }); pic.lock(); },
      solve() { pic.update({ tilt: 0 }); }
    };
  }
},

/* 13 */ {
  prompt: 'A folding table: the top is parallel to the floor, and the legs cross. One leg makes an angle of 54° with the floor. Find angle <i class="v">a</i>, between that leg and the table top, with its reason.',
  why: () => whyBox(scenePic(more(T13B, { k: 0.85, s: 1 })), 15, [
    'The leg crosses two parallel lines, the floor and the table top. Angle <i class="v">a</i> and the 54° angle are between them, on opposite sides of the leg.',
    'They are alternate angles, so ' + mx('<i class="v">a</i> = 54°') + '. However far the table is opened, the top stays parallel to the floor and these two angles stay equal.'
  ]),
  build: stepped({
    draw: stage => makeScene(stage, T13),
    steps: [{ name: 'a', ans: 54, reason: R.alt, pair: '<i class="v">a</i> and the 54° angle',
      fbV: v => v === 126 ? 'That is ' + mx('180° − 54°') + ', the rule for co-interior angles. Angle <i class="v">a</i> and the 54° angle are on opposite sides of the leg. Compare how wide they look.' : v === 36 ? 'That makes 90° with the 54° angle, but the leg does not meet the floor at a right angle. Compare how wide the two angles look.' : '',
      hintV: 'The leg crosses the floor and the table top, which are parallel. Angle <i class="v">a</i> and the 54° angle are between them, on opposite sides of the leg.' }],
    win: mx('<i class="v">a</i> = 54°') + ', because alternate angles on parallel lines are equal.',
    done: pic => pic.update(T13B)
  })
},

/* 14 */ {
  prompt: 'Zoe found angle <i class="v">c</i> in three steps. One of her reasons is wrong. Tap the row with the mistake.',
  why: () => whyBox(anglePic(small(C14)), 15, [
    'Angles <i class="v">a</i> and <i class="v">b</i> are each above their line, on the right of the transversal. That is the same position, so they are corresponding angles.',
    'Alternate angles are both between the lines. Zoe’s size in row 2 is right, but a right size with the wrong reason is not a complete answer.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(anglePic(C14)));
    const ch = makeChoices(ctl, ROWS14, ctx);
    ch.wrap.classList.add('ra-rows');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Row 1 is right: <i class="v">a</i> sits beside the 102° angle on a straight line, and ' + mx('180° − 102° = 78°') + '. Check where the two angles in each of the other rows sit.';
        return 'Row 3 is right: <i class="v">c</i> is across the bottom crossing from <i class="v">b</i>. Check where the two angles in each of the other rows sit.';
      },
      win: () => 'Row 2. Angles <i class="v">a</i> and <i class="v">b</i> are in the same position at each crossing, so the reason is corresponding angles, not alternate angles.',
      won() { ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([1]); }
    };
  }
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(anglePic(small(C15)), 15, [
    'These two lines are 7° apart, so the alternate angles are 57° and 64°. Lines that are 2° or 3° apart would look parallel, and only the sizes would show that they are not.',
    'Equal alternate or corresponding angles, or co-interior angles that add to 180°, show that lines are parallel. Every step needs its reason.'
  ]),
  build(stage, ctl, ctx) {
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Two lines are parallel if they look the same distance apart in the diagram.”', agree: false,
        hint: 'Think of two lines that are only 2° apart. Could you tell them from parallel lines by looking?', why: 'Lines a few degrees apart can look parallel. Arrowheads or angle sizes show it; looking does not.' },
      { who: who[1], say: '“If a pair of alternate angles are equal, the lines are parallel.”', agree: true,
        hint: 'Think of the top line you tilted. What was true of the lines when the two alternate angles matched?', why: 'Equal alternate angles mean the two lines point in the same direction.' },
      { who: who[2], say: '“An answer of 65° is complete without a reason.”', agree: false,
        hint: 'Someone reading the answer cannot see how the 65° was found. What is missing?', why: 'Each step needs a size and a reason, such as “alternate angles, parallel lines”.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. Looking is not a reason, and a size without a reason is half an answer.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Give the reason'], [4, 'Two steps and more'], [9, 'Are the lines parallel?']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'An answer in geometry is a size and a reason.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + angleSvg(more({ k: 0.3, hw: 150, hh: 110, sep: 104, say: '' }, o), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art({ a: 65, marks: { 0: { fill: 'known' }, 4: { fill: 'find' } } }) + '<span>Each step is a size and a reason.</span></li>' +
    '<li>' + art({ a: 65, marks: { 2: { fill: 'known' }, 4: { fill: 'find' } } }) + '<span>A reason includes its condition: “alternate angles, parallel lines”.</span></li>' +
    '<li>' + art({ a: 65, marks: { 1: { fill: 'known' }, 3: { fill: 'find' }, 4: { fill: 'find' } } }) + '<span>Use an angle in between when there is no direct rule.</span></li>' +
    '<li>' + art({ a: 65, arrows: true, marks: { 3: { fill: 'known' }, 4: { fill: 'known' } } }) + '<span>Equal corresponding or alternate angles, or co-interior angles that add to 180°, show that lines are parallel.</span></li></ul>'));
}
