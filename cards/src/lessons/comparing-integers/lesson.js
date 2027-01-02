// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['integer', 'magnitude', 'opposite'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"2": [1, 0, 2], "11": [1, 0, 2], "13": [1, 0, 2]};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NEG = '−', NB = '\u00a0';
// An integer in a line of text, with a true minus sign, kept on one line with whatever follows it (a unit, a full stop).
const n = v => (v < 0 ? NEG : '') + Math.abs(v);
const t = (v, after) => '<span class="ci-nw">' + n(v) + (after || '') + '</span>';
const deg = (v, after) => t(v, NB + '°C' + (after || ''));
const met = (v, after) => t(v, NB + 'm' + (after || ''));
const bal = (v, after) => '<span class="ci-nw">' + (v < 0 ? NEG : '') + '$' + Math.abs(v) + (after || '') + '</span>';
const LT = '&lt;', GT = '&gt;';
// a < b written out, on one line
const rel = (a, s, b, after) => '<span class="m">' + n(a) + NB + s + NB + n(b) + '</span>' + (after || '');
const name = v => (v < 0 ? 'negative ' : '') + Math.abs(v);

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

// Integer boxes inside a line of text: each {} in html becomes a box. A hyphen or a true minus sign makes a negative.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer ci-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach((inp, i) => {
    inp.setAttribute('aria-label', names ? names[i] : 'Box ' + (i + 1) + ' of ' + inps.length);
    inp.addEventListener('input', () => { inps.forEach(x => x.classList.remove('bad', 'good')); ctx.touch(inps.every(x => x.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim().replace(/^[−–]\s*/, '-').replace(/^\+/, ''); return /^-?\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(x => num(x.value)),
    mark: (c, only) => inps.forEach((x, i) => { if (!only || only.includes(i)) x.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = n(v); }); },
    lock: () => inps.forEach(x => { x.disabled = true; })
  };
}
const INT = 'Type an integer in each box, using digits. Put a − (or a hyphen) in front of a negative number.';

// An integer number line. Every mark is an integer (or every o.step-th integer).
// o: { lo, hi: the integers at the two ends, step: the gap between marks (default 1), lab: label every lab-th integer,
//      pts: [{ v, lab: true to write the number above the point, cls: 'p2' for a second (purple) point }],
//      jumps: [[from, to], ...]: an arc over every jump of one mark between the two numbers,
//      tap: true (the student taps a mark), sel: the chosen number, cls: 'good' or 'bad', selLab: label the chosen mark }
const IX0 = 34, IX1 = 446, IY = 58;
function ilSvg(o, live) {
  const step = o.step || 1, N = (o.hi - o.lo) / step, X = v => IX0 + (v - o.lo) / (o.hi - o.lo) * (IX1 - IX0), w = (IX1 - IX0) / N;
  let s = '<line class="ci-ax" x1="' + (IX0 - 18) + '" y1="' + IY + '" x2="' + (IX1 + 18) + '" y2="' + IY + '"/>' +
    '<path class="ci-ar" d="M' + (IX0 - 11) + ' ' + (IY - 6) + 'L' + (IX0 - 18) + ' ' + IY + 'L' + (IX0 - 11) + ' ' + (IY + 6) + '"/>' +
    '<path class="ci-ar" d="M' + (IX1 + 11) + ' ' + (IY - 6) + 'L' + (IX1 + 18) + ' ' + IY + 'L' + (IX1 + 11) + ' ' + (IY + 6) + '"/>';
  (o.jumps || []).forEach(([a, b]) => {
    const dir = b > a ? step : -step;
    for (let v = a; v !== b; v += dir) {
      const xa = X(v), xb = X(v + dir);
      s += '<path class="ci-jump" d="M' + xa.toFixed(1) + ' ' + (IY - 4) + 'Q' + ((xa + xb) / 2).toFixed(1) + ' ' + (IY - 24) + ' ' + xb.toFixed(1) + ' ' + (IY - 4) + '"/>';
    }
  });
  const under = new Set();
  for (let k = 0; k <= N; k++) {
    const v = o.lo + k * step, x = X(v), xs = x.toFixed(1), big = v % o.lab === 0, on = o.sel === v, tk = big ? 10 : 6;
    if (big) under.add(v);
    s += '<g class="ci-mk' + (on ? ' on' + (o.cls ? ' ' + o.cls : '') : '') + '"' +
      (live ? ' data-v="' + v + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Mark ' + (k + 1) + ' of ' + (N + 1) + ', counting from the left end"' : '') + '>' +
      (live ? '<rect class="ci-mhit" x="' + (x - w / 2).toFixed(1) + '" y="' + (IY - 26) + '" width="' + w.toFixed(1) + '" height="76"/>' : '') +
      '<line class="ci-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (IY - tk) + '" x2="' + xs + '" y2="' + (IY + tk) + '"/>' +
      '<path class="ci-pin" d="M' + xs + ' ' + (IY + 9) + 'l9 15h-18z"/></g>';
  }
  // On a crowded line the chosen mark's label takes the place of its two neighbours' labels.
  if (o.selLab && o.sel != null && !under.has(o.sel)) { if (N > 12) { under.delete(o.sel - step); under.delete(o.sel + step); } under.add(o.sel); }
  const sm = N > 12 ? ' sm' : '';
  under.forEach(v => { s += '<text class="ci-lb' + sm + '" x="' + X(v).toFixed(1) + '" y="' + (IY + 48) + '" text-anchor="middle">' + n(v) + '</text>'; });
  (o.pts || []).forEach(p => {
    s += '<circle class="ci-fx' + (p.cls ? ' ' + p.cls : '') + '" cx="' + X(p.v).toFixed(1) + '" cy="' + IY + '" r="7"/>';
    if (p.lab) s += '<text class="ci-lb" x="' + X(p.v).toFixed(1) + '" y="' + (IY - 30) + '" text-anchor="middle">' + n(p.v) + '</text>';
  });
  return '<svg class="ci-svg" viewBox="0 0 480 ' + (IY + 60) + '" role="' + (live ? 'group' : 'img') + '" aria-label="Number line from ' + name(o.lo) + ' to ' + name(o.hi) +
    (o.pts && o.pts.length ? ', with a point at ' + andList(o.pts.map(p => name(p.v))) : '') + '">' + s + '</svg>';
}
// A still number line, for Why? panels and bridges.
const ilPic = o => '<div class="ci-box">' + ilSvg(o, false) + '</div>';
// The number line on a card. With tap: true the student taps a mark (or tabs to it and presses Enter).
function makeIL(host, o, ctx) {
  o = Object.assign({ sel: null, cls: '' }, o);
  o.pts = (o.pts || []).slice();
  const box = h('<div class="ci-box"></div>');
  let locked = !o.tap;
  function draw(focus) {
    box.innerHTML = ilSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.ci-mk[data-v="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function pick(el, key) {
    if (locked) return;
    o.sel = +el.dataset.v; o.cls = '';
    draw(key ? o.sel : null);
    ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.ci-mk[data-v]'); if (el) pick(el, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ci-mk[data-v]');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); e.stopPropagation(); pick(el, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel,
    set(v) { o.sel = v; o.cls = ''; draw(); },
    mark(c) { o.cls = c; draw(); },
    lock(lab) { locked = true; if (lab) o.selLab = true; draw(); },
    // The chosen mark becomes a fixed, labelled point and the line opens for another tap.
    keep() { if (o.sel != null) o.pts.push({ v: o.sel, lab: true }); o.sel = null; o.cls = ''; o.selLab = false; locked = false; draw(); },
    update(more) { Object.assign(o, more); draw(); }
  };
}
// The controller for a card where the student taps one mark. fb(v) gives the feedback for a wrong mark.
const tapCtl = (il, want, fb, win, more) => Object.assign({
  il,
  check() { const v = il.sel(); if (v === want) return true; il.mark('bad'); return fb(v); },
  win,
  won() { il.mark('good'); il.lock(true); },
  solve() { il.set(want); }
}, more);

// Put chips in order: tap a chip to drop it in the next empty place, tap a filled place to take it out again.
function makeOrder(stage, trayHost, vals, ctx) {
  const put = vals.map(() => null);
  let locked = false;
  const row = h('<div class="ci-ord"><span>least</span><div class="ci-slots"></div><span>greatest</span></div>');
  const slots = vals.map((_, k) => {
    const b = h('<button type="button" class="ci-slot"></button>');
    b.onclick = () => { if (locked || put[k] == null) return; put[k] = null; draw(); ctx.touch(false); };
    $('.ci-slots', row).append(b);
    return b;
  });
  const tray = h('<div class="ci-tray"></div>');
  const chips = vals.map((v, i) => {
    const b = h('<button type="button" class="ci-chip" aria-label="' + name(v) + '">' + n(v) + '</button>');
    b.onclick = () => { const k = put.indexOf(null); if (locked || k < 0) return; put[k] = i; draw(); ctx.touch(put.every(p => p != null)); };
    tray.append(b);
    return b;
  });
  function draw() {
    slots.forEach((b, k) => {
      const full = put[k] != null;
      b.className = 'ci-slot' + (full ? ' full' : '');
      b.textContent = full ? n(vals[put[k]]) : '';
      b.disabled = locked || !full;
      b.setAttribute('aria-label', 'Place ' + (k + 1) + ' of ' + vals.length + ': ' + (full ? name(vals[put[k]]) + ', tap to take it out' : 'empty'));
    });
    chips.forEach((b, i) => { b.disabled = locked || put.includes(i); });
  }
  draw();
  stage.append(row); trayHost.append(tray);
  return {
    order: () => put.map(i => i == null ? null : vals[i]),
    mark: (c, only) => slots.forEach((b, k) => { if (!only || only.includes(k)) b.classList.add(c); }),
    set(a) { a.forEach((v, k) => { put[k] = vals.indexOf(v); }); draw(); },
    lock() { locked = true; draw(); }
  };
}

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ci-wy"><div class="ci-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ci-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- cards ---------- */
// The lines used on more than one screen.
const L20 = { lo: -10, hi: 10, lab: 2 }, L10 = { lo: -5, hi: 5, lab: 1 };
const LSEA = { lo: -30, hi: 20, step: 5, lab: 10 }, LBAL = { lo: -20, hi: 10, step: 5, lab: 5 };
const line = (L, more) => Object.assign({}, L, more);
const two = (a, b) => [{ v: a, lab: true }, { v: b, lab: true, cls: 'p2' }];

// The two signs as choices, and the question a ☐ b.
const SIGNS = ['<span class="m ci-sg">' + LT + '</span> is less than', '<span class="m ci-sg">' + GT + '</span> is greater than'];
const ask = (a, b) => '<span class="m">' + n(a) + '<span class="ci-q" role="img" aria-label="blank">?</span>' + n(b) + '</span>';
// A controller for choosing < or > between a and b. bad: the feedback for the wrong sign. il and pts: the line to update when it is right.
function signCtl(ctl, ctx, a, b, bad, win, il, pts) {
  const ch = makeChoices(ctl, SIGNS, ctx), want = a < b ? 0 : 1;
  ch.wrap.classList.add('ci-two');
  return {
    il,
    check() { const s = ch.sel()[0]; if (s === want) return true; ch.mark(s, 'bad'); return bad; },
    win,
    won() { ch.mark(want, 'good'); ch.lock(); if (pts) il.update({ pts }); },
    solve() { ch.set([want]); },
    recap: () => rel(a, want ? GT : LT, b)
  };
}
// A controller for one right choice out of a few. fb[i]: the feedback for wrong choice i.
function pickCtl(ch, want, fb, win, won) {
  return {
    check() { const s = ch.sel()[0]; if (s === want) return true; ch.mark(s, 'bad'); return fb[s]; },
    win,
    won() { ch.mark(want, 'good'); ch.lock(); if (won) won(); },
    solve() { ch.set([want]); }
  };
}

const cards = [

/* 1 */ {
  prompt: 'Overnight it was ' + deg(-4) + ' at Thredbo and ' + deg(9) + ' in Adelaide. Tap ' + t(-4) + ' on the number line.',
  sub: 'Winter forecasts, bank balances and depths under the sea all use numbers below zero.',
  why: () => whyBox(ilPic(line(L20, { pts: [{ v: -4, lab: true }], jumps: [[0, -4]] })), 26, [
    'Numbers below zero are to the left of 0 on the number line.',
    t(-4) + ' is 4 jumps to the left of 0. The mark 4 jumps to the right is 4, which is 4 degrees above zero.'
  ]),
  then: {
    prompt: 'Now tap any temperature that is colder than ' + deg(-4, '.'),
    why: () => whyBox(ilPic(line(L20, { pts: [{ v: -4, lab: true }, { v: -7, lab: true, cls: 'p2' }] })), 26, [
      'Colder means further below zero, so further to the left.',
      'Every mark to the left of ' + t(-4) + ' is colder: ' + t(-5, ',') + ' ' + t(-6, ',') + ' ' + t(-7) + ' and so on.'
    ]),
    build(stage, ctl, ctx, p1) {
      const il = p1.il;
      il.keep();
      return {
        check() {
          const v = il.sel();
          if (v < -4) return true;
          il.mark('bad');
          if (v === -4) return 'That is ' + deg(-4) + ' itself. Tap a temperature that is colder than that.';
          if (v > 0) return 'That mark is above zero, so it is warmer than any temperature below zero. Colder than ' + deg(-4) + ' is further below zero.';
          if (v === 0) return 'That mark is 0. ' + deg(0) + ' is warmer than ' + deg(-4, ',') + ' which is 4 degrees below it. Colder means further below zero.';
          return 'That mark is ' + t(v, ',') + ' which is ' + (-v) + ' ' + (v === -1 ? 'degree' : 'degrees') + ' below zero. ' + deg(-4) + ' is 4 degrees below zero. Colder means further below zero, not closer to it.';
        },
        win: () => deg(il.sel()) + ' is colder than ' + deg(-4, ':') + ' it is further below zero, so it is further left on the line.',
        won() { il.mark('good'); il.lock(true); },
        solve() { il.set(-7); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const il = makeIL(stage, line(L20, { tap: true }), ctx);
    return tapCtl(il, -4, v => {
      if (v === 4) return 'That mark is 4, which is 4 degrees above zero. Thredbo was below zero. Which side of 0 are the negative numbers on?';
      if (v === 0) return 'That mark is 0. Thredbo was 4 degrees colder than that.';
      if (v === 9) return 'That mark is 9, the Adelaide temperature. Tap the Thredbo temperature.';
      if (v > 0) return 'That mark is to the right of 0, so it is above zero. Thredbo was below zero.';
      return 'That mark is ' + t(v, '.') + ' It is on the correct side of 0. Count the jumps from 0: Thredbo was 4 degrees below zero.';
    }, () => t(-4) + ' is 4 jumps to the left of 0.', {
      recap: () => t(-4) + ' is 4 jumps to the left of 0.'
    });
  }
},

/* 2 */ {
  prompt: 'Which is colder, ' + deg(-2) + ' or ' + deg(-7, '?'),
  why: () => whyBox(ilPic(line(L20, { pts: two(-7, -2) })), 26, [
    t(-7) + ' is 7 degrees below zero. ' + t(-2) + ' is only 2 degrees below zero.',
    'Further below zero is colder, and it is further left on the line.'
  ]),
  build(stage, ctl, ctx) {
    const il = makeIL(stage, L20, ctx);
    const ch = makeChoices(ctl, [mx(n(-7) + NB + '°C'), mx(n(-2) + NB + '°C'), 'They are the same'], ctx);
    ch.wrap.classList.add('ci-three');
    return pickCtl(ch, 0, [null,
      '2 is less than 7, but both temperatures are below zero. Picture each one on the line. Colder means further below zero.',
      'They are at different marks on the line, so they are different temperatures. Which one is further below zero?'
    ], () => deg(-7) + ' is colder. It is further below zero, so it is further left.', () => il.update({ pts: two(-7, -2) }));
  }
},

/* 3 */ {
  prompt: 'Tap the number that is 3 less than 1.',
  why: () => whyBox(ilPic(line(L10, { pts: two(1, -2), jumps: [[1, -2]] })), 26, [
    'Less means to the left. Start at 1 and make 3 jumps to the left.',
    'The jumps land on 0, then ' + t(-1, ',') + ' then ' + t(-2, '.') + ' Counting down does not stop at zero.'
  ]),
  build(stage, ctl, ctx) {
    const il = makeIL(stage, line(L10, { tap: true }), ctx);
    return tapCtl(il, -2, v => {
      if (v === 2) return 'That mark is 2, which is 1 less than 3. This time start at 1 and go down by 3. You will need to go past zero.';
      if (v === -3) return 'That mark is ' + t(-3, ',') + ' which is 3 less than 0. Start at 1, not at 0.';
      if (v === 4) return 'That mark is 4, which is 3 more than 1. Less means to the left.';
      if (v === -1) return 'That mark is ' + t(-1, ',') + ' only 2 jumps to the left of 1. Count the jumps, not the marks: the first jump from 1 lands on 0.';
      if (v === 1) return 'That mark is 1 itself. Make 3 jumps to the left from there.';
      if (v > 1) return 'That mark is to the right of 1, so it is more than 1. Less means to the left.';
      return 'That mark is ' + t(v, '.') + ' Start at 1 and make exactly 3 jumps to the left, going past zero.';
    }, () => '3 jumps to the left of 1 is ' + t(-2, ':') + ' past 0 and on into the negative numbers.');
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The <b>integers</b> are the whole numbers, their negatives and zero: … ' + t(-3, ',') + ' ' + t(-2, ',') + ' ' + t(-1, ',') + ' 0, 1, 2, 3 …',
  sub: 'On the number line, further left is less and further right is greater. ' + t(-2) + ' is less than 1 because it is to the left of 1.',
  show(stage) { stage.append(h(ilPic(line(L10, { pts: two(-2, 1) })))); }
},

/* 5 */ {
  prompt: 'Which sign makes this true? ' + ask(-5, 2),
  sub: 'The pointed end of the sign faces the lesser number.',
  why: () => whyBox(ilPic(line(L20, { pts: two(-5, 2) })), 26, [
    t(-5) + ' is to the left of 2 on the number line, so it is the lesser number.',
    rel(-5, LT, 2) + ' says “' + name(-5) + ' is less than 2”. Every negative number is less than every positive number.'
  ]),
  build(stage, ctl, ctx) {
    const il = makeIL(stage, line(L20, { pts: two(-5, 2) }), ctx);
    return signCtl(ctl, ctx, -5, 2,
      '5 is greater than 2, but this is ' + name(-5) + ', on the left of zero. Look at the two points: the number further left is the lesser one.',
      () => rel(-5, LT, 2, '.') + ' ' + t(-5) + ' is further left, so it is less.', il);
  }
},

/* 6 */ {
  prompt: 'Which sign makes this true? ' + ask(-3, -6),
  why: () => whyBox(ilPic(line(L20, { pts: two(-3, -6) })), 26, [
    t(-3) + ' is to the right of ' + t(-6) + ' on the number line, so it is the greater number.',
    rel(-3, GT, -6) + ' even though 3 is less than 6. On the left of zero, the number closer to zero is greater.'
  ]),
  build(stage, ctl, ctx) {
    const il = makeIL(stage, line(L20, { pts: two(-3, -6) }), ctx);
    return signCtl(ctl, ctx, -3, -6,
      '3 is less than 6, but these numbers are negative. Find the two points on the line: ' + t(-3) + ' is to the right of ' + t(-6, '.') + ' Which side is the greater number on?',
      () => rel(-3, GT, -6, '.') + ' ' + t(-3) + ' is further right, so it is greater.', il);
  }
},

/* 7 */ {
  prompt: 'No points this time. Which sign makes this true? ' + ask(-8, -1),
  why: () => whyBox(ilPic(line(L20, { pts: two(-8, -1) })), 26, [
    t(-8) + ' is 8 jumps to the left of zero. ' + t(-1) + ' is only 1 jump to the left of zero.',
    t(-8) + ' is further left, so ' + rel(-8, LT, -1, '.')
  ]),
  then: {
    prompt: 'Now take away the negative signs. Which sign makes this true? ' + ask(8, 1),
    why: () => whyBox(ilPic(line(L20, { pts: [{ v: -8, lab: true }, { v: -1, lab: true, cls: 'p2' }, { v: 8, lab: true }, { v: 1, lab: true, cls: 'p2' }] })), 26, [
      'To the right of zero, 8 is further right than 1, so ' + rel(8, GT, 1, '.'),
      'To the left of zero, ' + t(-8) + ' is further left than ' + t(-1, ',') + ' so ' + rel(-8, LT, -1, '.') + ' The order flips.'
    ]),
    build(stage, ctl, ctx, p1) {
      return signCtl(ctl, ctx, 8, 1,
        'Both numbers are positive now, to the right of zero. Which of 8 and 1 is further right on the line?',
        () => rel(8, GT, 1) + ' but ' + rel(-8, LT, -1, '.') + ' The order flips on the other side of zero.', p1.il,
        [{ v: -8, lab: true }, { v: -1, lab: true, cls: 'p2' }, { v: 8, lab: true }, { v: 1, lab: true, cls: 'p2' }]);
    }
  },
  build(stage, ctl, ctx) {
    const il = makeIL(stage, L20, ctx);
    return signCtl(ctl, ctx, -8, -1,
      '8 is greater than 1, but these numbers are negative. Picture them on the line. Which one is further left?',
      () => rel(-8, LT, -1, '.') + ' ' + t(-8) + ' is further left, so it is less.', il, two(-8, -1));
  }
},

/* 8 */ {
  prompt: 'Choose every true statement.',
  sub: 'There may be more than one.',
  why: () => whyBox(ilPic({ lo: -10, hi: 0, lab: 1 }), 26, [
    'Read each statement against the line. ' + t(-4) + ' is left of ' + t(-1, ',') + ' and 0 is right of ' + t(-5, ',') + ' so those two are true.',
    t(-10) + ' is left of ' + t(-2, ',') + ' so it is less, not greater. ' + t(-7) + ' is right of ' + t(-9, ',') + ' so it is greater, not less.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, [rel(-4, LT, -1), rel(0, GT, -5), rel(-10, GT, -2), rel(-7, LT, -9)], ctx, true);
    return {
      check() {
        const s = ch.sel(), has = i => s.includes(i);
        if (s.length === 2 && has(0) && has(1)) return true;
        if (has(2)) { ch.mark(2, 'bad'); return 'Look again at ' + rel(-10, GT, -2, '.') + ' 10 is greater than 2, but ' + t(-10) + ' is 10 jumps to the left of zero. Is that further left or further right than ' + t(-2, '?'); }
        if (has(3)) { ch.mark(3, 'bad'); return 'Look again at ' + rel(-7, LT, -9, '.') + ' 7 is less than 9, but ' + t(-7) + ' is closer to zero than ' + t(-9) + ' is. Which of the two is further left?'; }
        return 'What you have chosen is true, but there is one more true statement. Picture each pair on the number line: the number further right is the greater one.';
      },
      win: () => rel(-4, LT, -1) + ' and ' + rel(0, GT, -5) + ' are true. In the other two, the number with more jumps from zero is the lesser one.',
      won() { ch.mark(0, 'good'); ch.mark(1, 'good'); ch.lock(); },
      solve() { ch.set([0, 1]); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The <b>magnitude</b> of a number is its distance from zero. ' + t(-8) + ' has a greater magnitude than ' + t(-3, ',') + ' but ' + t(-8) + ' is less than ' + t(-3, '.'),
  sub: t(-8) + ' is 8 jumps from zero and ' + t(-3) + ' is 3 jumps from zero. The number 8 has the same magnitude as ' + t(-8) + ' on the other side of zero: 8 and ' + t(-8) + ' are <b>opposites</b>.',
  show(stage) { stage.append(h(ilPic(line(L20, { pts: [{ v: -8, lab: true }, { v: -3, lab: true, cls: 'p2' }, { v: 8, lab: true }], jumps: [[0, -8], [0, 8]] })))); }
},

/* 10 */ {
  prompt: 'Put these integers in order from least to greatest.',
  sub: 'Tap a number to put it in the next empty place. Tap a place to take the number out again.',
  why: () => whyBox(ilPic(line(L20, { pts: [{ v: -8, lab: true }, { v: -3, lab: true }, { v: 0, lab: true }, { v: 5, lab: true }] })), 26, [
    'Least to greatest is the order from left to right along the number line.',
    t(-8) + ' is furthest left, then ' + t(-3, ',') + ' then 0, then 5.'
  ]),
  build(stage, ctl, ctx) {
    const want = [-8, -3, 0, 5];
    const od = makeOrder(stage, ctl, [-3, 5, -8, 0], ctx);
    return {
      check() {
        const a = od.order(), at = v => a.indexOf(v);
        if (a.every((v, k) => v === want[k])) return true;
        od.mark('bad', a.map((v, k) => v !== want[k] ? k : -1).filter(k => k >= 0));
        if (a.every((v, k) => v === want[3 - k])) return 'That order goes from greatest to least. Least means furthest left on the number line: start with that number.';
        if (at(-3) < at(-8)) return '3 is less than 8, but ' + t(-3) + ' and ' + t(-8) + ' are negative. Which of them is further from zero on the left side of the number line? That one is the lesser number.';
        if (at(0) < at(-3) || at(0) < at(-8)) return 'Zero is to the right of every negative number, so it is greater than both of the negative numbers here.';
        return 'The two negative numbers are in the right order. 5 is the only positive number, so it is the greatest. Where does the greatest number go?';
      },
      win: () => [-8, -3, 0, 5].map(v => t(v)).join(', ') + ': the order from left to right along the number line.',
      won() { od.mark('good'); od.lock(); },
      solve() { od.set(want); }
    };
  }
},

/* 11 */ {
  prompt: 'Which number has the greater magnitude, 4 or ' + t(-9, '?'),
  why: () => whyBox(ilPic(line(L20, { pts: two(-9, 4), jumps: [[0, -9], [0, 4]] })), 26, [
    t(-9) + ' is 9 jumps from zero. 4 is 4 jumps from zero.',
    'Magnitude is the distance from zero, whichever side the number is on, so ' + t(-9) + ' has the greater magnitude. 4 is still the greater number.'
  ]),
  build(stage, ctl, ctx) {
    const il = makeIL(stage, L20, ctx);
    const ch = makeChoices(ctl, [mx(n(-9)), mx('4'), 'They are the same'], ctx);
    ch.wrap.classList.add('ci-three');
    return pickCtl(ch, 0, [null,
      '4 is the greater number, but magnitude is not about left and right. It is the distance from zero, and it ignores the sign. How many jumps from zero is each number?',
      'Count the jumps from zero to each number. Are the two distances equal?'
    ], () => t(-9) + ' is 9 jumps from zero and 4 is only 4 jumps from zero, so ' + t(-9) + ' has the greater magnitude.',
    () => il.update({ pts: two(-9, 4), jumps: [[0, -9], [0, 4]] }));
  }
},

/* 12 */ {
  prompt: 'What is the opposite of ' + t(-6, '?'),
  why: () => whyBox(ilPic(line(L20, { pts: two(-6, 6), jumps: [[0, -6], [0, 6]] })), 26, [
    t(-6) + ' is 6 jumps to the left of zero.',
    'Its opposite is 6 jumps to the right of zero: the same magnitude, the other sign.'
  ]),
  build(stage, ctl, ctx) {
    const il = makeIL(stage, line(L20, { pts: [{ v: -6, lab: true }] }), ctx);
    const bl = makeBlanks(ctl, '<span>The opposite of ' + t(-6) + ' is</span>{}', ctx, ['The opposite of negative 6']);
    return {
      check() {
        const [v] = bl.vals();
        if (v === 6) return true;
        bl.mark('bad');
        if (isNaN(v)) return INT;
        if (v === -6) return 'That is the number itself. Its opposite is on the other side of zero.';
        if (v === 0) return 'Zero is halfway between a number and its opposite. The opposite is as far from zero as ' + t(-6) + ' is, on the other side.';
        if (v < 0) return 'That number is on the same side of zero as ' + t(-6, '.') + ' The opposite is on the other side of zero.';
        return 'That is on the correct side of zero. The opposite is the same distance from zero as ' + t(-6) + ' is. How many jumps is ' + t(-6) + ' from zero?';
      },
      win: () => 'The opposite of ' + t(-6) + ' is 6. Both are 6 jumps from zero, on opposite sides.',
      won() { bl.mark('good'); bl.lock(); il.update({ pts: two(-6, 6), jumps: [[0, -6], [0, 6]] }); },
      solve() { bl.set([6]); }
    };
  }
},

/* 13 */ {
  prompt: 'Heights are measured from sea level. A diver is at ' + met(-12, ',') + ' a fish is at ' + met(-30) + ' and a bird is at ' + met(15, '.') + ' Which is lowest?',
  why: () => whyBox(ilPic(line(LSEA, { pts: [{ v: -30, lab: true }, { v: -12, lab: true }, { v: 15, lab: true }] })), 26, [
    'Sea level is 0. The diver and the fish are below it, and the bird is above it.',
    t(-30) + ' is further below zero than ' + t(-12, ',') + ' so the fish is the lowest.'
  ]),
  then: {
    prompt: 'Write the three heights in order, using ' + mx(LT) + '.',
    why: () => whyBox(ilPic(line(LSEA, { pts: [{ v: -30, lab: true }, { v: -12, lab: true }, { v: 15, lab: true }] })), 26, [
      'Read the points from left to right: ' + t(-30, ',') + ' ' + t(-12, ',') + ' 15.',
      '<span class="m">' + n(-30) + NB + LT + NB + n(-12) + NB + LT + NB + '15</span>. Each number is less than the one after it.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, '{}' + mx(LT) + '{}' + mx(LT) + '{}', ctx, ['The least height', 'The middle height', 'The greatest height']);
      const want = [-30, -12, 15];
      return {
        check() {
          const a = bl.vals();
          if (a.some(isNaN)) { bl.mark('bad'); return INT; }
          if (a.every((v, k) => v === want[k])) return true;
          bl.mark('bad', a.map((v, k) => v !== want[k] ? k : -1).filter(k => k >= 0));
          const same = a.slice().sort((x, y) => x - y).every((v, k) => v === want[k]);
          if (!same && (a.includes(12) || a.includes(30))) return 'The diver and the fish are below sea level, so their heights are negative. Check that both of those numbers have a − in front.';
          if (!same && a.includes(-15)) return 'The bird is above sea level, so its height is positive.';
          if (!same) return 'Use the three heights from the question, once each: the diver, the fish and the bird.';
          if (a[0] === 15 && a[2] === -30) return 'That order goes from greatest to least. With ' + mx(LT) + ' between them, the least number goes on the left.';
          if (a.indexOf(-12) < a.indexOf(-30)) return '12 is less than 30, but both of these heights are below sea level. The fish is lower than the diver. Which of their two heights is the lesser number?';
          return 'The bird is the only one above sea level, so its height is the greatest. Where does the greatest number go?';
        },
        win: () => '<span class="m">' + n(-30) + NB + LT + NB + n(-12) + NB + LT + NB + '15</span>: lowest to highest is left to right on the number line.',
        won() { bl.mark('good'); bl.lock(); },
        solve() { bl.set(want); }
      };
    }
  },
  build(stage, ctl, ctx) {
    const il = makeIL(stage, LSEA, ctx);
    const ch = makeChoices(ctl, ['The fish', 'The diver', 'The bird'], ctx);
    ch.wrap.classList.add('ci-three');
    return Object.assign(pickCtl(ch, 0, [null,
      'The diver is below sea level, but so is the fish. Lower means further below zero. Compare how far below zero each of them is.',
      'The bird is the only one above sea level, so it is the highest. Which of the other two is further below zero?'
    ], () => 'The fish is lowest. ' + met(-30) + ' is further below zero than ' + met(-12, '.'),
    () => il.update({ pts: [{ v: -30, lab: true }, { v: -12, lab: true }, { v: 15, lab: true }] })), {
      recap: () => 'The fish is lowest, at ' + met(-30, '.')
    });
  }
},

/* 14 */ {
  prompt: 'Three bank balances: Ava ' + bal(-20, ',') + ' Ben ' + bal(-5) + ' and Cam ' + bal(10, '.') + ' Whose balance is the least?',
  sub: 'A negative balance is money owed to the bank.',
  why: () => whyBox(ilPic(line(LBAL, { pts: [{ v: -20, lab: true }, { v: -5, lab: true }, { v: 10, lab: true }] })), 26, [
    'Ava owes $20 and Ben owes $5. Cam has $10.',
    'Owing more puts a balance further below zero. ' + t(-20) + ' is furthest left, so Ava’s balance is the least.'
  ]),
  build(stage, ctl, ctx) {
    const il = makeIL(stage, LBAL, ctx);
    const ch = makeChoices(ctl, ['Ava', 'Ben', 'Cam'], ctx);
    ch.wrap.classList.add('ci-three');
    return pickCtl(ch, 0, [null,
      '5 is less than 20, but these are amounts owed. Owing $5 is better than owing $20, so Ben’s balance is not the lowest. Which balance is furthest below zero?',
      'Cam is the only one with money in the bank. That balance is above zero, so it is the greatest. Which balance is furthest below zero?'
    ], () => 'Ava’s. ' + bal(-20) + ' is the furthest below zero. Ava owes the most, so Ava has the least.',
    () => il.update({ pts: [{ v: -20, lab: true }, { v: -5, lab: true }, { v: 10, lab: true }] }));
  }
},

/* 15 */ {
  prompt: 'How many integers are between ' + t(-3) + ' and 2? Do not count ' + t(-3) + ' or 2.',
  why: () => whyBox(ilPic(line(L10, { pts: [{ v: -3 }, { v: 2, cls: 'p2' }] })), 26, [
    'The integers between the two points are ' + t(-2, ',') + ' ' + t(-1, ',') + ' 0 and 1.',
    'That is 4 integers. Zero is an integer, so it is counted.'
  ]),
  build(stage, ctl, ctx) {
    makeIL(stage, line(L10, { pts: [{ v: -3 }, { v: 2, cls: 'p2' }] }), ctx);
    const ans = makeAnswer(ctl, 'Integers between ' + t(-3) + ' and 2:', ctx);
    return {
      check() {
        const v = ans.value();
        if (v === 4) return true;
        ans.mark('bad');
        if (isNaN(v)) return 'Type a whole number, using digits only.';
        if (v === 5) return 'It is 5 jumps from ' + t(-3) + ' to 2, but the question asks for the integers between them. Count the marks that lie between the two points.';
        if (v === 6) return 'That counts ' + t(-3) + ' and 2 as well. Count only the integers between them.';
        if (v === 3) return 'Check that you counted zero. Zero is an integer too.';
        return 'Find ' + t(-3) + ' and 2 on the line, then count every mark that lies between the two points.';
      },
      win: () => '4 integers: ' + t(-2, ',') + ' ' + t(-1, ',') + ' 0 and 1.',
      won() { ans.mark('good'); ans.lock(); },
      solve() { ans.set(4); }
    };
  }
},

/* 16 */ {
  prompt: 'Which is greater, ' + t(-15) + ' or ' + t(-4, '?') + ' Three students explain. Agree or disagree with each one.',
  why: () => whyBox(ilPic({ lo: -20, hi: 5, step: 5, lab: 5, pts: two(-15, -4) }), 26, [
    t(-15) + ' has the greater magnitude: it is 15 from zero. That puts it further left, so it is the lesser number.',
    t(-4) + ' is further right, so ' + rel(-4, GT, -15, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + t(-15, ',') + ' because 15 is bigger than 4.”', agree: false,
        hint: '15 is bigger than 4, and that is the magnitude. Which side of zero are these two numbers on, and which one is further left?', why: 'On the left of zero, the bigger magnitude is the lesser number.' },
      { who: who[1], say: '“' + t(-4, '.') + ' It is further right on the number line.”', agree: true,
        hint: 'Picture both numbers on a number line. Which one is closer to zero, and which side of the other is it on?', why: 'Further right is greater, on both sides of zero.' },
      { who: who[2], say: '“' + t(-4, '.') + ' Owing $4 is better than owing $15.”', agree: true,
        hint: 'Think of the two numbers as bank balances. Who has more: the person who owes $4 or the person who owes $15?', why: 'A balance of ' + bal(-4) + ' is higher than a balance of ' + bal(-15, '.') }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam have it. ' + rel(-4, GT, -15) + ' because ' + t(-4) + ' is further right, even though ' + t(-15) + ' has the bigger magnitude.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Below zero'], [4, 'Less than, greater than'], [9, 'Order']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Integers are ordered by where they sit on the number line, not by how big their digits look.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(n(-5) + NB + LT + NB + '2') + '<span>Further left on the number line is less. Further right is greater.</span></li>' +
    '<li>' + art(n(-9)) + '<span>Magnitude is the distance from zero. It is not the same as size order: ' + t(-9) + ' has a greater magnitude than 4, but it is less than 4.</span></li>' +
    '<li>' + art(n(-8) + NB + LT + NB + n(-3)) + '<span>For negative numbers, the bigger the magnitude, the smaller the number.</span></li>' +
    '<li>' + art(n(-6) + ', 6') + '<span>Opposites are the same distance from zero, on opposite sides.</span></li></ul>'));
}
