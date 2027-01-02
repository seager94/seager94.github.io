// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['parallel lines', 'transversal', 'corresponding angles', 'alternate angles', 'co-interior angles'];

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
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="ap-box">' +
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
const whyBox = (pic, width, lines) => '<div class="ap-wy"><div class="ap-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ap-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

// Match each name to one of a set of letters on the card's pictures (after makeMatch in factorised-form and
// parts-of-a-circle). words: the items; letters: the options; want: the index of the right letter for each word.
function makeMatch(host, words, letters, want, ctx) {
  const pick = words.map(() => null);
  let locked = false;
  const wrap = h('<div class="ap-match"></div>');
  const rows = words.map((w, i) => {
    const row = h('<div class="ap-mr"><span class="ap-mw">' + w + '</span><div class="ap-mo" role="group" aria-label="The picture for ' + w.toLowerCase() + '">' +
      letters.map(l => '<button type="button" class="ap-opt" aria-pressed="false">' + l + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('.ap-opt')];
    btns.forEach((b, k) => { b.onclick = () => { if (locked) return; pick[i] = k; paint(i); ctx.touch(pick.every(p => p !== null)); }; });
    wrap.append(row);
    return { row, btns };
  });
  function paint(i) {
    rows[i].btns.forEach((b, k) => b.setAttribute('aria-pressed', pick[i] === k));
    rows[i].row.classList.remove('bad', 'good');
  }
  host.append(wrap);
  return {
    picks: () => pick.slice(),
    wrong: () => words.map((w, i) => pick[i] !== want[i] ? i : -1).filter(i => i >= 0),
    bad: i => rows[i].row.classList.add('bad'),
    lock() { locked = true; rows.forEach((r, i) => { paint(i); r.row.classList.add('good'); r.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { words.forEach((w, i) => { pick[i] = want[i]; paint(i); }); }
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
//      turn: true gives the transversal a handle (min and max limit a: 35 to 145),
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
      under += '<path class="ap-w ' + cls + '" d="' + sector(key, RF) + '"/>';
      over += '<path class="ap-arc ' + cls + '" d="' + arc(key, RF) + '"/>' + (m && m.arc === 2 ? '<path class="ap-arc ' + cls + '" d="' + arc(key, RF - 5) + '"/>' : '');
    }
    if (m && m.lab) {
      const t = m.lab === true ? Math.round(sz) + '°' : m.lab, mid = g.rays[c][key % 4] + sz / 2;
      const rl = Math.max(RF + 18, Math.min(RF + 42, 17 / Math.tan(sz / 2 * RAD) + 6)), a = at(c, rl, mid);
      over += '<text class="ap-l' + (t[0] === '?' || m.fill === 'find' ? ' q' : '') + '" x="' + n1(a[0]) + '" y="' + n1(a[1] + 6) + '" text-anchor="middle">' + t + '</text>';
    }
    if (can.includes(key)) hits += '<path class="ap-hit" d="' + sector(key, RH) + '" data-k="' + key + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + angName(o, key) + '"/>';
  });
  if (g.lad) lines += [-1, 1].map(sd => seg('ap-rail', P([sd * g.lad, -g.hh + 3]), P([sd * g.lad, g.hh - 3]))).join('');
  g.ends.forEach((e, c) => {
    lines += seg('ap-ln', P(e[0]), P(e[1]));
    if (g.parallel && o.arrows !== false) {
      // matching arrowheads mark parallel lines
      const d = g.dirs[c] * RAD, v = [Math.cos(d), -Math.sin(d)], n = [-v[1], v[0]], f = g.lad ? 36 * g.k - g.lad : g.hw - 10 - 24 * Math.max(g.k, 0.6);
      const p = P([g.anchor[c][0] + f * Math.cos(d), g.anchor[c][1] + f * Math.sin(d)]), q = 6;
      lines += '<path class="ap-arrow" d="M' + pt([p[0] - 8 * v[0] + q * n[0], p[1] - 8 * v[1] + q * n[1]]) + 'L' + pt(p) + 'L' + pt([p[0] - 8 * v[0] - q * n[0], p[1] - 8 * v[1] - q * n[1]]) + '"/>';
    }
  });
  const e0 = P([-g.tmax * g.u[0], -g.tmax * g.u[1]]), e1 = P([g.tmax * g.u[0], g.tmax * g.u[1]]);
  lines += seg('ap-ln ap-tr', e0, e1);
  let ghost = '';
  if (o.slide && !o.one) {
    // a copy of the first crossing: a piece of its line and a piece of the transversal, which slides onto the second
    const d = g.dirs[0], L = 74 * g.k, S = 34 * g.k, a = P(g.X[0]), b = P(g.X[1]);
    let gm = '';
    if (o.ghostMarks) [0, 1, 2, 3].forEach(key => { if (marks[key] && marks[key].fill) gm += '<path class="ap-w second" d="' + sector(key, RF) + '"/><path class="ap-arc second" d="' + arc(key, RF) + '"/>'; });
    ghost = '<g class="ap-ghost" style="--dx:' + n1(b[0] - a[0]) + 'px;--dy:' + n1(b[1] - a[1]) + 'px">' + gm + seg('ap-gl', at(0, L, d + 180), at(0, L, d)) + seg('ap-gl', at(0, S, g.T + 180), at(0, S, g.T)) + '</g>';
  }
  (o.labs || []).forEach(l => { const a = P(l.at); over += '<text class="ap-l" x="' + n1(a[0]) + '" y="' + n1(a[1] + 6) + '" text-anchor="' + (l.a || 'middle') + '">' + l.t + '</text>'; });
  let knob = '';
  if (o.turn) {
    const kp = P([(g.tmax - 4) * g.u[0], (g.tmax - 4) * g.u[1]]);
    knob = '<circle class="ap-knob" cx="' + n1(kp[0]) + '" cy="' + n1(kp[1]) + '" r="9"/>';
    if (live) knob += '<circle class="ap-grab" cx="' + n1(kp[0]) + '" cy="' + n1(kp[1]) + '" r="22" tabindex="0" role="slider" aria-label="The direction of the transversal, in degrees" aria-valuemin="' + (o.min || 35) + '" aria-valuemax="' + (o.max || 145) + '" aria-valuenow="' + o.a + '"/>';
  }
  return '<svg class="ap-svg" viewBox="0 0 ' + n1(g.W) + ' ' + n1(g.H) + '" role="' + (live && (o.tap || o.turn) ? 'group' : 'img') + '" aria-label="' + (o.say || 'Lines crossing') + '">' + under + lines + ghost + over + knob + hits + '</svg>';
}
const angWidth = o => 'width:min(100%,' + (angGeo(o).W / 16 * (o.s || 1)).toFixed(2) + 'rem)';

// A still picture of the lines and their angles, as HTML (for bridges, Why? panels and rows of pictures).
// cap: a caption under the picture.
const anglePic = (o, cap) => '<div class="ap-pic' + (o.slid ? ' slid' : '') + '" style="' + angWidth(o) + '">' + angleSvg(o, false) + (cap ? '<p class="ap-cap">' + cap + '</p>' : '') + '</div>';

// The picture on a card. With o.tap the student taps angles: sel() is the list of keys chosen. With o.turn the
// student turns the transversal by dragging its handle, with the arrow keys on the handle, or with the two buttons
// (5° a press); the sizes written on the angles follow. With o.slide a button slides a copy of the first crossing
// along the transversal onto the second, and back.
// ctx.touch(true) is called when an angle is chosen. a() is the transversal's direction; set(keys) chooses angles;
// update(more) changes the picture; mark('bad' or 'good', keys) colours the choice; slide(on) moves the copy;
// lock() ends tapping and turning.
function makeAngles(host, o, ctx) {
  o = Object.assign({ min: 35, max: 145 }, o);
  const wrap = h('<div class="ap-wrap"><div class="ap-pic" style="' + angWidth(o) + '"></div><div class="ap-bar"></div></div>');
  const box = $('.ap-pic', wrap), bar = $('.ap-bar', wrap);
  let locked = false, drag = false, slid = !!o.slid;
  function bars() {
    bar.replaceChildren();
    if (o.turn) {
      [[5, 'Turn left', 'Turn the transversal 5 degrees anticlockwise', '↺'], [-5, 'Turn right', 'Turn the transversal 5 degrees clockwise', '↻']].forEach(b => {
        const el = h('<button type="button" class="ap-btn" aria-label="' + b[2] + '"><span aria-hidden="true">' + b[3] + '</span> ' + b[1] + '</button>');
        el.dataset.d = b[0];
        el.onclick = () => go(o.a + b[0]);
        bar.append(el);
      });
    }
    if (o.slide) {
      const el = h('<button type="button" class="ap-btn"></button>');
      el.onclick = () => api.slide(!slid);
      bar.append(el);
    }
  }
  function draw(focus) {
    box.setAttribute('style', angWidth(o));
    box.innerHTML = angleSvg(o, !locked);
    bar.hidden = locked || !(o.turn || o.slide);
    [...bar.children].forEach(b => {
      if (b.dataset.d) b.disabled = +b.dataset.d > 0 ? o.a >= o.max : o.a <= o.min;
      else b.textContent = slid ? 'Slide it back' : 'Slide the top crossing down';
    });
    if (focus != null) { const el = box.querySelector(focus === 'grab' ? '.ap-grab' : '.ap-hit[data-k="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function go(a, focus) {
    a = Math.max(o.min, Math.min(o.max, Math.round(a)));
    if (locked || !o.turn || a === o.a) return;
    o.a = a; draw(focus ? 'grab' : null);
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
  box.addEventListener('click', e => { const el = e.target.closest('.ap-hit'); if (el) tap(+el.dataset.k, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ap-hit');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); tap(+el.dataset.k, true); return; }
    if (e.target.closest('.ap-grab') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault(); go(o.a + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? 1 : -1), true);
    }
  });
  box.addEventListener('pointerdown', e => { if (locked || !e.target.closest('.ap-grab')) return; drag = true; try { box.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    const r = $('svg', box).getBoundingClientRect(), g = angGeo(o);
    const x = (e.clientX - r.left) / r.width * g.W - g.pad - g.hw, y = g.pad + g.hh - (e.clientY - r.top) / r.height * g.H;
    if (y > 4) go(Math.atan2(y, x) / RAD);
  });
  const drop = () => { drag = false; };
  box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
  const api = {
    a: () => o.a,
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
      return (q.fb && q.fb(v)) || (v >= 180 ? 'An angle at a crossing is less than a straight line, so it is less than 180°. ' : '') + q.hint;
    },
    win: () => q.win,
    won() { ans.mark('good'); ans.lock(); if (q.done) q.done(pic, p1); },
    solve() { ans.set(String(q.ans)); }
  }, q.recap ? { recap: () => q.recap } : {});
};
// big: the pictures carry labels, so on a phone they stack rather than shrink
const row = (pics, big) => '<div class="ap-row' + (big ? ' big' : '') + '">' + pics.join('') + '</div>';
const known = lab => ({ fill: 'known', lab });
const find = lab => ({ fill: 'find', lab });

// the pictures, each drawn to scale from its angles
const ONE = { one: true, hw: 150, hh: 86, s: 1.3, arrows: false };
const C1 = more(ONE, { a: 65, marks: { 0: known('65°'), 1: find('?') },
  say: 'Two straight lines cross. The angle on the upper right is 65 degrees. The angle beside it, on the upper left, is blue and marked with a question mark' });
const C1B = { marks: { 0: known('65°'), 1: find('115°') }, say: 'Two straight lines cross. The angle on the upper right is 65 degrees and the angle beside it is 115 degrees' };
const C2 = more(ONE, { a: 50, marks: { 1: known('130°'), 3: find('?') },
  say: 'Two straight lines cross. The angle on the upper left is 130 degrees. The angle across the crossing from it, on the lower right, is blue and marked with a question mark' });
const C2B = { marks: { 1: known('130°'), 3: find('130°') }, say: 'Two straight lines cross. The upper left angle and the lower right angle are both 130 degrees' };
const C2C = { marks: { 1: known('130°') }, tap: 'many', can: [0, 2, 3], sel: [], say: 'Two straight lines cross. The angle on the upper left is 130 degrees. The other three angles can be tapped' };
const C2D = { marks: { 0: { lab: '50°' }, 1: known('130°'), 2: { lab: '50°' }, 3: known('130°') }, tap: null, sel: [], say: 'Two straight lines cross. The upper left and lower right angles are 130 degrees. The upper right and lower left angles are 50 degrees' };
const C3 = { a: 70, s: 1.08, marks: { 1: known('110°') }, tap: 'one', can: [4, 5, 6, 7], slide: true,
  say: 'A sloping line crosses two parallel lines, which are marked with arrowheads. At the top crossing the upper left angle is 110 degrees. The four angles at the bottom crossing can be tapped' };
const C3B = { marks: { 1: known('110°'), 5: find('110°') }, tap: null, sel: [], ghostMarks: true, slid: true,
  say: 'A purple copy of the top crossing has slid down the sloping line onto the bottom crossing. Its 110 degree angle lies on the upper left angle at the bottom crossing, which is also 110 degrees' };
const C4 = { a: 60, s: 1.02, marks: { 0: known('60°'), 4: known('60°') }, labs: [{ t: 'transversal', at: [70, 100], a: 'start' }],
  say: 'A transversal crosses two parallel lines, which are marked with arrowheads. The upper right angle at each crossing is 60 degrees: a pair of corresponding angles' };
const C5 = { a: 55, s: 1.22, marks: { 2: { fill: 'known' } }, tap: 'one',
  say: 'A transversal crosses two parallel lines. The lower left angle at the top crossing is yellow. The other seven angles can be tapped' };
const C5B = { marks: { 2: { fill: 'known' }, 4: { fill: 'find' } }, tap: null, sel: [],
  say: 'A transversal crosses two parallel lines. The lower left angle at the top crossing and the upper right angle at the bottom crossing are marked: a pair of alternate angles' };
const C6 = { a: 128, s: 1.22, marks: { 3: known('52°'), 5: find('?') },
  say: 'A transversal crosses two parallel lines. The lower right angle at the top crossing is 52 degrees. The upper left angle at the bottom crossing is blue and marked with a question mark' };
const C6B = { marks: { 3: known('52°'), 5: find('52°') }, say: 'A transversal crosses two parallel lines. The lower right angle at the top crossing and the upper left angle at the bottom crossing are both 52 degrees' };
const C6W = { marks: { 3: known('52°'), 7: { fill: 'second', lab: '52°' }, 5: find('52°') },
  say: 'The 52 degree angle at the top crossing, its corresponding angle below the bottom line in purple, and the blue angle vertically opposite that one. All three are 52 degrees' };
const C7 = { a: 112, s: 1.22, marks: { 3: known('68°'), 4: find('?') },
  say: 'A transversal crosses two parallel lines. The lower right angle at the top crossing is 68 degrees. The upper right angle at the bottom crossing is blue and marked with a question mark. Both are between the lines, on the right of the transversal' };
const C7B = { marks: { 3: known('68°'), 7: { fill: 'second', lab: '68°' }, 4: find('112°') },
  say: 'The 68 degree angle at the top crossing, its corresponding angle of 68 degrees below the bottom line in purple, and beside that the blue angle of 112 degrees' };
const C8 = { a: 75, s: 1.02, turn: true, marks: { 3: known(true), 4: known(true) },
  say: 'A transversal crosses two parallel lines. The two angles between the lines on the right of the transversal are marked, and each shows its size. A handle turns the transversal' };
const C8W = a => ({ a, k: 0.8, hw: 140, marks: { 3: known(true), 4: known(true) }, say: 'The transversal at ' + a + ' degrees. The co-interior angles are ' + (180 - a) + ' degrees and ' + a + ' degrees' });
const C8B = { a: 124, turn: false, marks: { 3: known('56°'), 4: find('?') },
  say: 'A transversal crosses two parallel lines. Between the lines, on the right of the transversal, the angle at the top crossing is 56 degrees and the angle at the bottom crossing is blue and marked with a question mark' };
const C8C = { marks: { 3: known('56°'), 4: find('124°') }, say: 'The two co-interior angles are 56 degrees and 124 degrees' };
const C9A = { a: 58, k: 0.8, hw: 140, marks: { 2: known('58°'), 4: known('58°') }, say: 'A pair of alternate angles on parallel lines, both 58 degrees' };
const C9B = { a: 58, k: 0.8, hw: 140, marks: { 3: known('122°'), 4: more(known('58°'), { arc: 2 }) }, say: 'A pair of co-interior angles on parallel lines, 122 degrees and 58 degrees' };
const P10 = k => [
  { a: 65, k, hw: 130, hh: 112, marks: { 3: { fill: 'known' }, 5: { fill: 'known' } }, say: 'Picture A. The marked angles are between the lines, on opposite sides of the transversal' },
  { a: 115, k, hw: 130, hh: 112, marks: { 2: { fill: 'known' }, 5: { fill: 'known' } }, say: 'Picture B. The marked angles are between the lines, on the same side of the transversal' },
  { a: 75, k, hw: 130, hh: 112, marks: { 0: { fill: 'known' }, 4: { fill: 'known' } }, say: 'Picture C. The marked angles are both above their line, on the right of the transversal' }];
const LETTERS = ['A', 'B', 'C'], WORDS = ['Corresponding angles', 'Alternate angles', 'Co-interior angles'], WANT = [2, 0, 1];
const C11 = { a: 77, s: 1.22, marks: { 7: known('103°'), 3: find('?') },
  say: 'A transversal crosses two parallel lines. The lower right angle at the bottom crossing is 103 degrees. The lower right angle at the top crossing is blue and marked with a question mark' };
const C11B = { marks: { 7: known('103°'), 3: find('103°') }, say: 'The lower right angle at each crossing is 103 degrees' };
const C12 = { a: 62, s: 1.22, marks: { 2: known('62°') }, tap: 'many',
  say: 'A transversal crosses two parallel lines. The lower left angle at the top crossing is 62 degrees. The other seven angles can be tapped' };
const C12B = { marks: { 0: find('62°'), 1: { lab: '118°' }, 2: known('62°'), 3: { lab: '118°' }, 4: find('62°'), 5: { lab: '118°' }, 6: find('62°'), 7: { lab: '118°' } }, tap: null, sel: [],
  say: 'All eight angles with their sizes. At each crossing the upper right and lower left angles are 62 degrees, and the upper left and lower right angles are 118 degrees' };
const C13 = { a: 72, tilt2: -13, s: 1.15, marks: { 0: known('72°'), 4: find('?') },
  say: 'A line crosses two lines that are not parallel: they have no arrowheads, and they get closer together towards the left. The upper right angle at the top crossing is 72 degrees. The upper right angle at the bottom crossing is blue and marked with a question mark' };
const C13B = { marks: { 0: known('72°'), 4: find('85°') }, say: 'The two lines are not parallel. The upper right angle is 72 degrees at the top crossing and 85 degrees at the bottom crossing' };
const C14 = { a: 64, ladder: 80, hw: 100, hh: 118, s: 1, marks: { 4: known('64°'), 3: find('?') },
  say: 'Part of a ladder: two upright rails and two level rungs, which are marked parallel. A sloping brace crosses both rungs. Between the rungs, on the right of the brace, the angle at the lower rung is 64 degrees and the angle at the upper rung is blue and marked with a question mark' };
const C14B = { marks: { 4: known('64°'), 3: find('116°') }, say: 'The ladder. The angle at the lower rung is 64 degrees and its co-interior angle at the upper rung is 116 degrees' };
const C15 = { a: 75, k: 0.8, hw: 140, marks: { 3: known('105°'), 4: more(known('75°'), { arc: 2 }), 5: known('105°') },
  say: 'A transversal crosses two parallel lines. Between the lines, the lower right angle at the top crossing is 105 degrees, and at the bottom crossing the upper right angle is 75 degrees and the upper left angle is 105 degrees' };
const small = (o, b, k) => more(more(o, b || {}), { k: k || 0.8, hw: o.one ? 130 : 140, s: 1, tap: null, turn: false });

const cards = [

/* 1 */ {
  prompt: 'Two straight lines cross, and one of the angles is 65°. The blue angle sits beside it on the same straight line. What size is the blue angle?',
  sub: 'Roof frames, fences and road markings are full of lines that cross. Know one angle at a crossing and you can work out the rest.',
  why: () => whyBox(anglePic(small(C1, C1B)), 14, [
    'The 65° angle and the blue angle sit side by side on one straight line. A straight line is a half turn, which is 180°.',
    'So the blue angle is ' + mx('180° − 65° = 115°') + '.'
  ]),
  build: typed({
    draw: stage => makeAngles(stage, C1),
    label: 'Blue angle =', ans: 115,
    fb: v => v === 65 ? 'That makes the two angles equal. Look at the picture: the blue angle is wider than the 65° angle. Together the two make a straight line.'
      : v === 25 ? 'That makes 90° with the 65° angle. Together the two angles make a straight line, not a right angle. How many degrees is a straight line?'
      : v === 295 ? 'That is ' + mx('360° − 65°') + ', what is left of a full turn. The two angles together make a straight line, which is only half a turn.'
      : v === 180 ? 'That is the whole straight line. The 65° angle takes up part of it. How much is left for the blue angle?' : '',
    hint: 'The two angles sit side by side on a straight line. How many degrees do they make together?',
    win: mx('180° − 65° = 115°') + '. Angles side by side on a straight line add to 180°.',
    done: pic => pic.update(C1B)
  })
},

/* 2 */ {
  prompt: 'Here is another crossing. One angle is 130°. What size is the blue angle, which is vertically opposite it?',
  why: () => whyBox(anglePic(small(C2, more(C2D, { marks: { 0: { lab: '50°' }, 1: known('130°'), 3: find('130°') } }))), 14, [
    'The 130° angle and the blue angle each sit beside the same 50° angle on a straight line.',
    'So each of them is ' + mx('180° − 50° = 130°') + '. Vertically opposite angles are equal.'
  ]),
  build: typed({
    draw: (stage, p1, ctx) => makeAngles(stage, C2, ctx),   // part 2 taps this picture, so it needs ctx
    label: 'Blue angle =', ans: 130,
    fb: v => v === 50 ? 'That is the angle beside the 130° angle, on a straight line with it. The blue angle is across the crossing. Compare how wide the two look.'
      : v === 230 ? 'That is ' + mx('360° − 130°') + ', which is more than a straight line. The blue angle is across the crossing from the 130° angle. Compare how wide the two look.'
      : v === 65 ? 'That halves the 130°. The blue angle is across the crossing from the 130° angle. Compare how wide the two look.' : '',
    hint: 'The blue angle is across the crossing from the 130° angle. Each of them sits beside the same small angle on a straight line.',
    win: '130°. Vertically opposite angles are equal, because each one makes a straight line with the same angle beside it.',
    done: pic => pic.update(C2B),
    recap: 'Vertically opposite angles are equal.'
  }),
  then: {
    prompt: 'Now look at all three of the other angles. Tap every one that is 130°.',
    sub: 'Tap an angle again to take it off.',
    why: () => whyBox(anglePic(small(C2, C2D)), 14, [
      'Only the angle across the crossing is vertically opposite the 130° angle, so only that one is also 130°.',
      'The two angles beside it each make a straight line with it: ' + mx('180° − 130° = 50°') + '. A crossing makes two pairs of equal angles.'
    ]),
    build(stage, ctl, ctx, p1) {
      const pic = p1.pic;
      pic.update(C2C);
      return {
        check() {
          const s = pic.sel(), extra = s.filter(k => k !== 3);
          if (s.length === 1 && s[0] === 3) return true;
          pic.mark('bad', extra.length ? extra : s);
          return 'An angle beside the 130° angle makes a straight line with it, so those two add to 180°. Can an angle like that also be 130°?';
        },
        win: () => 'Only the angle across the crossing. The two beside it are each ' + mx('180° − 130° = 50°') + ', so a crossing has two pairs of equal angles.',
        won() { pic.update(C2D); pic.lock(); },
        solve() { pic.set([3]); }
      };
    }
  }
},

/* 3 */ {
  prompt: 'This sloping line crosses two lines that are parallel. Tap the angle at the bottom crossing that sits in the same position as the 110° angle.',
  sub: 'The button slides a copy of the top crossing down the sloping line.',
  why: () => whyBox(anglePic(small(C3, C3B)), 15, [
    'The two lines are parallel, so they point the same way. Slide the top crossing down the sloping line and it fits exactly on the bottom crossing.',
    'Each angle lands on the angle in the same position. The 110° angle lands above the line, on the left, so that angle is 110° as well.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeAngles(stage, C3, ctx);
    return {
      check() {
        const s = pic.sel()[0];
        if (s === 5) return true;
        pic.mark('bad', [s]);
        if (s === 7) return 'That angle is the same size, but it is not in the same position. Is the 110° angle above or below its own line?';
        if (s === 4) return 'That angle is above its line, like the 110° angle. Now check which side of the sloping line each one is on.';
        return 'That angle is on the same side of the sloping line as the 110° angle. Now check whether each one is above or below its own line.';
      },
      win: () => 'Above the line, on the left: the same position. The copy of the top crossing fits exactly on the bottom one, so this angle is 110° as well.',
      won() { pic.update(C3B); pic.mark('good'); pic.lock(); },
      solve() { pic.set([5]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A line that crosses two other lines is a <b>transversal</b>. Angles in the same position at each crossing are <b>corresponding angles</b>.',
  sub: 'When the two lines are parallel, corresponding angles are equal. Matching arrowheads mark parallel lines.',
  show(stage) { stage.append(h(anglePic(C4))); }
},

/* 5 */ {
  prompt: 'A transversal crosses two parallel lines. Tap the alternate angle of the yellow one: it is between the two lines, on the other side of the transversal.',
  why: () => whyBox(anglePic(small(C5, C5B)), 15, [
    'Both angles are between the two parallel lines. The yellow one is on the left of the transversal and the blue one is on the right, at the other crossing.',
    'Follow the top line, the transversal and the bottom line: they make a Z, with the two alternate angles in its corners.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeAngles(stage, C5, ctx);
    return {
      check() {
        const s = pic.sel()[0];
        if (s === 4) return true;
        pic.mark('bad', [s]);
        if (s === 5) return 'That angle is between the lines, but it is on the same side of the transversal as the yellow one. An alternate angle is on the other side.';
        if (s === 6) return 'That angle is in the same position as the yellow one, so it is below both lines. An alternate angle is between the two lines.';
        if (s === 7) return 'That angle is on the other side of the transversal, but it is below both lines. An alternate angle is between the two lines.';
        return 'That angle is at the same crossing as the yellow one. Its alternate angle is at the other crossing.';
      },
      win: () => 'This angle is between the lines, on the other side of the transversal, at the other crossing. The two angles sit in the corners of a Z.',
      won() { pic.update(C5B); pic.mark('good'); pic.lock(); },
      solve() { pic.set([4]); }
    };
  }
},

/* 6 */ {
  prompt: 'The blue angle is alternate to the 52° angle, and the lines are parallel. What size is the blue angle?',
  why: () => whyBox(anglePic(small(C6, C6W)), 15, [
    'Picture the 52° angle sliding down the transversal. Its corresponding angle, in purple, is below the bottom line, and it is 52°.',
    'The blue angle is vertically opposite the purple one, so it is 52° as well. Alternate angles on parallel lines are equal.'
  ]),
  build: typed({
    draw: stage => makeAngles(stage, C6),
    label: 'Blue angle =', ans: 52,
    fb: v => v === 128 ? 'That is ' + mx('180° − 52°') + ', for two angles side by side on a straight line. These two are not side by side. Compare how wide they look.'
      : v === 38 ? 'That makes 90° with the 52° angle, but nothing here makes a right angle. Compare how wide the two angles look.'
      : v === 308 ? 'That is ' + mx('360° − 52°') + ', which is more than a straight line. Compare how wide the two angles look.' : '',
    hint: 'Picture the 52° angle sliding down the transversal to the bottom crossing. Where does it land, and how is that angle related to the blue one?',
    win: '52°. Alternate angles on parallel lines are equal.',
    done: pic => pic.update(C6B)
  })
},

/* 7 */ {
  prompt: 'The blue angle is co-interior with the 68° angle: both are between the parallel lines, on the same side of the transversal. What size is the blue angle?',
  why: () => whyBox(anglePic(small(C7, C7B)), 15, [
    'Picture the 68° angle sliding down the transversal. Its corresponding angle, in purple, is below the bottom line, and it is 68°.',
    'The purple angle sits beside the blue one on a straight line, so the blue angle is ' + mx('180° − 68° = 112°') + '. Co-interior angles are not equal: they add to 180°.'
  ]),
  build: typed({
    draw: stage => makeAngles(stage, C7),
    label: 'Blue angle =', ans: 112,
    fb: v => v === 68 ? 'That makes the two angles equal. Look at the picture: the blue angle is wider than the 68° angle. Picture the 68° angle sliding down the transversal. Where does it land, and what is beside it?'
      : v === 22 ? 'That makes 90° with the 68° angle, but nothing here makes a right angle. Picture the 68° angle sliding down the transversal. Where does it land?'
      : v === 292 ? 'That is ' + mx('360° − 68°') + ', which is more than a straight line. Picture the 68° angle sliding down the transversal. Where does it land?' : '',
    hint: 'The angle that corresponds to the 68° angle is at the bottom crossing, right beside the blue angle on a straight line.',
    win: mx('180° − 68° = 112°') + '. The 68° angle slides down to sit beside the blue angle on a straight line, so the two add to 180°.',
    done: pic => pic.update(C7B)
  })
},

/* 8 */ {
  prompt: 'Turn the transversal and watch the two co-interior angles. What is always true about them?',
  sub: 'Drag the blue handle, or use the buttons.',
  why: () => whyBox(row([60, 130].map(a => anglePic(C8W(a))), true), 27, [
    'In the first picture the angles are 120° and 60°. In the second they are 50° and 130°. Each pair adds to 180°.',
    'As the transversal turns, one angle gains exactly what the other loses. The two are equal only when both are 90°.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeAngles(stage, C8, ctx);
    const ch = makeChoices(ctl, ['They are always equal', 'They always add to 180°', 'There is no pattern'], ctx);
    ch.wrap.classList.add('ap-three');
    return {
      pic,
      check() {
        const s = ch.sel()[0];
        if (s === 1) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Turn the transversal and read both sizes. They match only when the transversal stands straight up. Look for something that stays true in every position.';
        return 'One angle grows as the other shrinks. Note both sizes in two or three positions, and try putting each pair together.';
      },
      win: () => 'In every position the two sizes add to 180°. As the transversal turns, one angle gains exactly what the other loses.',
      won() { ch.mark(1, 'good'); ch.lock(); pic.lock(); },
      solve() { ch.set([1]); },
      recap: () => 'Co-interior angles on parallel lines always add to 180°.'
    };
  },
  then: {
    prompt: 'The transversal has stopped in a new position, and one of the co-interior angles is 56°. What size is the blue one?',
    why: () => whyBox(anglePic(small(more(C8, C8B), C8C)), 15, [
      'Co-interior angles on parallel lines add to 180°, so the blue angle is ' + mx('180° − 56° = 124°') + '.',
      'Check by eye: the blue angle is wider than a right angle and the 56° angle is narrower.'
    ]),
    build: typed({
      draw: (stage, p1) => { p1.pic.update(C8B); return p1.pic; },
      label: 'Blue angle =', ans: 124,
      fb: v => v === 56 ? 'That makes the two angles equal. You have just found the pattern for this pair: what do the two sizes always make together?'
        : v === 34 ? 'That makes 90° with the 56° angle. What did the two sizes make together in every position you tried?'
        : v === 304 ? 'That is ' + mx('360° − 56°') + ', which is more than a straight line. What did the two sizes make together in every position you tried?' : '',
      hint: 'These are the same two angles you watched. Whatever the position, what did their sizes add to?',
      win: mx('180° − 56° = 124°') + '. Co-interior angles on parallel lines add to 180°.',
      done: pic => pic.update(C8C)
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Alternate angles</b> are equal. <b>Co-interior angles</b> add to 180°.',
  sub: 'Both rules need parallel lines, and so does the rule that corresponding angles are equal.',
  show(stage) { stage.append(h(row([anglePic(C9A, 'Alternate: ' + mx('58° = 58°')), anglePic(C9B, 'Co-interior: ' + mx('122° + 58° = 180°'))], true))); }
},

/* 10 */ {
  prompt: 'Each picture marks one pair of angles where a transversal crosses parallel lines. Match each name to its picture.',
  why: () => whyBox(row(P10(0.36).map((o, i) => anglePic(o, LETTERS[i]))), 21, [
    'In A the angles are between the lines, on opposite sides of the transversal: alternate. In B they are between the lines on the same side: co-interior.',
    'In C each angle is above its line, on the right of the transversal. That is the same position at each crossing, so they are corresponding.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(row(P10(0.66).map((o, i) => anglePic(o, LETTERS[i])))));
    const mt = makeMatch(ctl, WORDS, LETTERS, WANT, ctx);
    return {
      check() {
        const wrong = mt.wrong(), p = mt.picks();
        if (!wrong.length) return true;
        wrong.forEach(mt.bad);
        if (p[1] === 1 && p[2] === 0) return 'Alternate and co-interior are the wrong way round. Both pairs are between the lines. Which pair is on opposite sides of the transversal, and which is on the same side?';
        if (wrong.includes(0)) return 'Look again at corresponding angles. They sit in the same position at each crossing, so one of them is outside the two lines.';
        return 'Look again at ' + andList(wrong.map(i => WORDS[i].toLowerCase())) + '. Alternate angles and co-interior angles are all between the lines: alternate angles are on opposite sides of the transversal, and co-interior angles are on the same side.';
      },
      win: () => 'Corresponding angles in C (the same position), alternate angles in A (between the lines, on opposite sides) and co-interior angles in B (between the lines, on the same side).',
      won() { mt.lock(); },
      solve() { mt.solve(); }
    };
  }
},

/* 11 */ {
  prompt: 'One angle on these parallel lines is 103°. What size is the blue angle?',
  sub: 'First decide how the two angles are related.',
  why: () => whyBox(anglePic(small(C11, C11B)), 15, [
    'The blue angle is below the top line, on the right of the transversal. The 103° angle is in the same position at the bottom crossing.',
    'They are corresponding angles on parallel lines, so the blue angle is 103° as well.'
  ]),
  build: typed({
    draw: stage => makeAngles(stage, C11),
    label: 'Blue angle =', ans: 103,
    fb: v => v === 77 ? 'That is ' + mx('180° − 103°') + ', the rule for co-interior angles. Are these two angles both between the lines? Look at where each one sits at its own crossing.'
      : v === 257 ? 'That is ' + mx('360° − 103°') + ', which is more than a straight line. Look at where each angle sits at its own crossing.'
      : v === 13 ? 'That takes 90° away, but nothing here makes a right angle. Look at where each angle sits at its own crossing.' : '',
    hint: 'Look at where each angle sits at its own crossing: above or below its line, and left or right of the transversal.',
    win: '103°. Both angles are below their line, on the right of the transversal. They are corresponding angles on parallel lines, so they are equal.',
    done: pic => pic.update(C11B)
  })
},

/* 12 */ {
  prompt: 'One angle on these parallel lines is 62°. Tap every other angle that is also 62°.',
  sub: 'Tap an angle again to take it off.',
  why: () => whyBox(anglePic(small(C12, C12B, 0.86)), 16, [
    'The vertically opposite angle, the alternate angle and the corresponding angle are each equal to the 62° angle.',
    'Each of the other four sits beside a 62° angle on a straight line, so it is ' + mx('180° − 62° = 118°') + '. That includes the co-interior angle.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeAngles(stage, C12, ctx), right = [0, 4, 6];
    return {
      check() {
        const s = pic.sel(), extra = s.filter(k => !right.includes(k)), missing = right.filter(k => !s.includes(k));
        if (!extra.length && !missing.length) return true;
        pic.mark('bad', extra.length ? extra : []);
        if (extra.includes(5)) return 'One angle you tapped is co-interior with the 62° angle: between the lines, on the same side of the transversal. Co-interior angles add to 180°, so that one is not 62°.';
        if (extra.includes(1) || extra.includes(3)) return 'One angle you tapped sits beside the 62° angle on a straight line. Those two add to 180°, so that one is not 62°.';
        if (extra.length) return 'One angle you tapped is wider than a right angle, so it cannot be 62°. Compare each angle you tapped with the 62° angle.';
        return 'Every angle you tapped is 62°, but there ' + (missing.length === 1 ? 'is one more' : 'are more') + '. Which of the rules you have met give an equal angle?';
      },
      win: () => 'Three angles: the vertically opposite angle, the alternate angle and the corresponding angle. The other four are each ' + mx('180° − 62° = 118°') + '.',
      won() { pic.update(C12B); pic.lock(); },
      solve() { pic.set(right); }
    };
  }
},

/* 13 */ {
  prompt: 'These two lines are not parallel, and one angle is 72°. What do the angle rules tell you about its corresponding angle, marked in blue?',
  why: () => whyBox(anglePic(small(C13, more(C13B, { slide: true, slid: true }))), 15, [
    'Slide the top crossing down the transversal. The purple copy does not fit on the bottom line, because the two lines point in different directions.',
    'So the angles at the two crossings are different: here 72° and 85°. All three rules need parallel lines.'
  ]),
  build(stage, ctl, ctx) {
    const pic = makeAngles(stage, C13, ctx);
    const ch = makeChoices(ctl, ['It is 72°', 'It is 108°', 'They cannot tell you its size'], ctx);
    ch.wrap.classList.add('ap-three');
    return {
      check() {
        const s = ch.sel()[0];
        if (s === 2) return true;
        ch.mark(s, 'bad');
        if (s === 0) return 'Corresponding angles are equal when the lines are parallel. Matching arrowheads mark parallel lines. Are there any here?';
        return mx('180° − 72°') + ' is the rule for co-interior angles, and the blue angle is not co-interior with the 72° angle. Every one of the rules needs something about the two lines. Is it true here?';
      },
      win: () => 'The rules need parallel lines. These two lines get closer together towards the left, and the blue angle measures 85°, not 72°.',
      won() { ch.mark(2, 'good'); ch.lock(); pic.update(C13B); },
      solve() { ch.set([2]); }
    };
  }
},

/* 14 */ {
  prompt: 'The rungs of a ladder are parallel. A brace crosses two rungs and makes an angle of 64° with the lower one. What size is the co-interior angle at the upper rung, marked in blue?',
  why: () => whyBox(anglePic(more(C14, more(C14B, { k: 0.85, s: 1 }))), 11.5, [
    'Both angles are between the parallel rungs, on the same side of the brace, so they are co-interior.',
    'Co-interior angles on parallel lines add to 180°: ' + mx('180° − 64° = 116°') + '.'
  ]),
  build: typed({
    draw: stage => makeAngles(stage, C14),
    label: 'Blue angle =', ans: 116,
    fb: v => v === 64 ? 'That makes the two angles equal. Look at the picture: the blue angle is wider than the 64° angle. Both are between the rungs, on the same side of the brace. Which rule is that?'
      : v === 26 ? 'That makes 90° with the 64° angle. The brace does not meet the rungs at a right angle. Which rule fits two angles between parallel lines, on the same side?'
      : v === 296 ? 'That is ' + mx('360° − 64°') + ', which is more than a straight line. Which rule fits two angles between parallel lines, on the same side?' : '',
    hint: 'The two angles are between the parallel rungs, on the same side of the brace. Which rule fits that pair?',
    win: mx('180° − 64° = 116°') + '. Co-interior angles on parallel lines add to 180°.',
    done: pic => pic.update(C14B)
  })
},

/* 15 */ {
  prompt: 'Agree or disagree with each student.',
  why: () => whyBox(anglePic(C15), 15, [
    'The 105° angle on the right and the 75° angle are co-interior: they add to 180° and are not equal. The two 105° angles are alternate, and they are equal.',
    'Each rule comes from sliding one crossing onto the other, and that only fits when the lines are parallel.'
  ]),
  build(stage, ctl, ctx) {
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“Co-interior angles are equal when the lines are parallel.”', agree: false,
        hint: 'Think of the pair you watched as the transversal turned. Were the two sizes equal in every position?', why: 'Co-interior angles on parallel lines add to 180°. They are equal only when both are 90°.' },
      { who: who[1], say: '“Alternate angles are equal when the lines are parallel.”', agree: true,
        hint: 'Slide one of the angles along the transversal to the other crossing. How is the angle it lands on related to the other one?', why: 'An alternate angle is vertically opposite the corresponding angle, so it is the same size.' },
      { who: who[2], say: '“Corresponding angles are equal for any two lines.”', agree: false,
        hint: 'What if the two lines lean towards each other? Would a copy of one crossing fit exactly on the other?', why: 'The rule needs parallel lines. If the lines point in different directions, the angles at the two crossings are different.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Ben is right. Co-interior angles add to 180°, and all three rules need parallel lines.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'One crossing, copied'], [4, 'Alternate and co-interior'], [9, 'Name it, then use it']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'A transversal makes the same four angles at each crossing when the lines are parallel.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = o => '<span class="art">' + angleSvg(more({ k: 0.3, hw: 150, hh: 110, sep: 104, say: '' }, o), false) + '</span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art({ a: 65 }) + '<span>A transversal crossing two parallel lines makes the same four angles at each crossing.</span></li>' +
    '<li>' + art({ a: 65, marks: { 2: { fill: 'known' }, 4: { fill: 'known' }, 6: { fill: 'known' } } }) + '<span>Corresponding angles are equal. Alternate angles are equal.</span></li>' +
    '<li>' + art({ a: 65, marks: { 3: { fill: 'known' }, 4: { fill: 'known' } } }) + '<span>Co-interior angles add to 180°.</span></li>' +
    '<li>' + art({ a: 72, tilt2: -13 }) + '<span>The rules only hold when the lines are parallel.</span></li></ul>'));
}
