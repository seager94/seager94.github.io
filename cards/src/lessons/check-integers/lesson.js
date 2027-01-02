// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"10": [0, 2, 1]};
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NEG = '−', NB = '\u00a0';
// An integer in a line of text, with a true minus sign, kept on one line with whatever follows it (a unit, a full stop).
const n = v => (v < 0 ? NEG : '') + Math.abs(v);
const t = (v, after) => '<span class="ki-nw">' + n(v) + (after || '') + '</span>';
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

// Integer boxes inside a line of text: each {} in html becomes a box. A hyphen or a true minus sign makes a negative.
function makeBlanks(host, html, ctx, names) {
  const row = h('<div class="answer ki-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="6">') + '</div>');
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
const INT = 'Type an integer in the box, using digits. Put a − (or a hyphen) in front of a negative number.';

// Jumps along an integer number line. Subtracting a positive number is a jump to the left.
// The difference view of a − b: the first number is the yellow start, the second is a purple point (pts), and one arrow
// (jumps) runs from the second number to the first, labelled with its length and direction.
// o: { lo, hi: the integers at the two ends, step: the gap between marks (default 1), lab: label every lab-th integer,
//      start: a yellow point where the sum starts, pts: [{ v, cls: 'p2' }] other fixed points,
//      jumps: [{ from, to, lab, lvl }]: fixed arrows, each carrying its length and direction (lab: '' for none; lvl: 1 lifts
//             an arrow over another one on the same stretch),
//      tap: true (the student taps the mark where a jump ends), at: where that jump starts (default: start),
//      sel: the chosen mark, cls: 'good' or 'bad', showLen: write the length on the student's own arrow }
// The start, the ends of the jumps and the chosen mark are always labelled under the line.
const HX0 = 30, HX1 = 450, HY = 86;
const dirLab = d => Math.abs(d) + ' to the ' + (d < 0 ? 'left' : 'right');
function hopSvg(o, live) {
  const step = o.step || 1, N = (o.hi - o.lo) / step, X = v => HX0 + (v - o.lo) / (o.hi - o.lo) * (HX1 - HX0), w = (HX1 - HX0) / N;
  let s = '<line class="ki-ax" x1="' + (HX0 - 18) + '" y1="' + HY + '" x2="' + (HX1 + 18) + '" y2="' + HY + '"/>' +
    '<path class="ki-ar" d="M' + (HX0 - 11) + ' ' + (HY - 6) + 'L' + (HX0 - 18) + ' ' + HY + 'L' + (HX0 - 11) + ' ' + (HY + 6) + '"/>' +
    '<path class="ki-ar" d="M' + (HX1 + 11) + ' ' + (HY - 6) + 'L' + (HX1 + 18) + ' ' + HY + 'L' + (HX1 + 11) + ' ' + (HY + 6) + '"/>';
  const at = o.at != null ? o.at : o.start, forced = new Set(), regular = [];
  const arcs = (o.jumps || []).slice();
  if (o.sel != null && at != null && o.sel !== at) arcs.push({ from: at, to: o.sel, me: true, lab: o.showLen ? null : '', lvl: o.lvl });
  if (o.start != null) forced.add(o.start);
  (o.pts || []).forEach(p => forced.add(p.v));
  arcs.forEach(j => { forced.add(j.from); forced.add(j.to); });
  if (o.sel != null) forced.add(o.sel);
  for (let k = 0; k <= N; k++) {
    const v = o.lo + k * step, x = X(v), xs = x.toFixed(1), big = v % o.lab === 0, on = o.sel === v, tk = big ? 10 : 6;
    if (big) regular.push(v);
    s += '<g class="ki-mk' + (on ? ' on' + (o.cls ? ' ' + o.cls : '') : '') + '"' +
      (live ? ' data-v="' + v + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Mark ' + (k + 1) + ' of ' + (N + 1) + ', counting from the left end"' : '') + '>' +
      (live ? '<rect class="ki-mhit" x="' + (x - w / 2).toFixed(1) + '" y="' + (HY - 30) + '" width="' + w.toFixed(1) + '" height="80"/>' : '') +
      '<line class="ki-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (HY - tk) + '" x2="' + xs + '" y2="' + (HY + tk) + '"/>' +
      '<path class="ki-pin" d="M' + xs + ' ' + (HY + 9) + 'l9 15h-18z"/></g>';
  }
  // A label the picture needs takes the place of a regular label that would touch it. Zero always keeps its label.
  const wide = v => n(v).length * 5 + 5;
  const under = new Set(forced);
  regular.forEach(r => { if (r === 0 || ![...forced].some(f => f !== r && Math.abs(X(f) - X(r)) < wide(f) + wide(r))) under.add(r); });
  const sm = N > 12 ? ' sm' : '';
  under.forEach(v => { s += '<text class="ki-lb' + sm + '" x="' + X(v).toFixed(1) + '" y="' + (HY + 48) + '" text-anchor="middle">' + n(v) + '</text>'; });
  arcs.forEach(j => {
    const x1 = X(j.from), x2 = X(j.to), xm = (x1 + x2) / 2, ht = Math.min(26, 12 + Math.abs(x2 - x1) * 0.1) + (j.lvl ? 22 : 0), y0 = HY - 6;
    const dx = x2 - xm, dy = 2 * ht, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, bx = x2 - ux * 11, by = y0 - uy * 11;
    const c = j.me ? ' me' : '', lab = j.lab != null ? j.lab : dirLab(j.to - j.from);
    s += '<path class="ki-arc' + c + '" d="M' + x1.toFixed(1) + ' ' + y0 + 'Q' + xm.toFixed(1) + ' ' + (y0 - 2 * ht).toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + '"/>' +
      '<path class="ki-hd' + c + '" d="M' + x2.toFixed(1) + ' ' + y0 + 'L' + (bx - uy * 5).toFixed(1) + ' ' + (by + ux * 5).toFixed(1) + 'L' + (bx + uy * 5).toFixed(1) + ' ' + (by - ux * 5).toFixed(1) + 'Z"/>';
    if (lab !== '') s += '<text class="ki-jl' + c + '" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + lab + '</text>';
  });
  if (o.start != null) s += '<circle class="ki-fx" cx="' + X(o.start).toFixed(1) + '" cy="' + HY + '" r="7"/>';
  (o.pts || []).forEach(p => { s += '<circle class="ki-fx' + (p.cls ? ' ' + p.cls : '') + '" cx="' + X(p.v).toFixed(1) + '" cy="' + HY + '" r="7"/>'; });
  const say = arcs.map(j => 'a jump from ' + name(j.from) + ' to ' + name(j.to)).concat((o.pts || []).map(p => 'a point at ' + name(p.v)));
  return '<svg class="ki-svg" viewBox="0 0 480 ' + (HY + 58) + '" role="' + (live ? 'group' : 'img') + '" aria-label="Number line from ' + name(o.lo) + ' to ' + name(o.hi) +
    (o.start != null ? ', with a point at ' + name(o.start) : '') + (say.length ? ', and ' + andList(say) : '') + '">' + s + '</svg>';
}
// A still picture, for Why? panels and bridges.
const hopPic = o => '<div class="ki-box">' + hopSvg(o, false) + '</div>';
// The number line on a card. With tap: true the student taps the mark where the jump ends
// (or tabs to a mark and presses Enter; the left and right arrow keys then move the end of the jump one mark at a time).
function makeHop(host, o, ctx) {
  o = Object.assign({ sel: null, cls: '' }, o);
  const box = h('<div class="ki-box"></div>');
  let locked = !o.tap;
  function draw(focus) {
    box.innerHTML = hopSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.ki-mk[data-v="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function pick(v, key) {
    if (locked) return;
    o.sel = v; o.cls = '';
    draw(key ? v : null);
    ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.ki-mk[data-v]'); if (el) pick(+el.dataset.v, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ki-mk[data-v]');
    if (!el) return;
    const step = o.step || 1, dir = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    if (dir) { e.preventDefault(); pick(Math.max(o.lo, Math.min(o.hi, +el.dataset.v + dir)), true); return; }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); e.stopPropagation(); pick(+el.dataset.v, true);
  });
  draw();
  host.append(box);
  return {
    sel: () => o.sel,
    set(v) { o.sel = v; o.cls = ''; draw(); },
    mark(c) { o.cls = c; draw(); },
    lock() { locked = true; o.showLen = true; draw(); },
    update(more) { Object.assign(o, more); draw(); }
  };
}
// The controller for a card where the student taps where a jump ends. fb(v) gives the feedback for a wrong mark.
const tapCtl = (hop, want, fb, win, more) => Object.assign({
  hop,
  check() { const v = hop.sel(); if (v === want) return true; hop.mark('bad'); return fb(v); },
  win,
  won() { hop.mark('good'); hop.lock(); },
  solve() { hop.set(want); }
}, more);
// The controller for a card with one typed integer. fb(v) gives the feedback for a wrong number; won() runs when it is right.
const typeCtl = (bl, want, fb, win, won, more) => Object.assign({
  check() { const [v] = bl.vals(); if (v === want) return true; bl.mark('bad'); return isNaN(v) ? INT : fb(v); },
  win,
  won() { bl.mark('good'); bl.lock(); if (won) won(); },
  solve() { bl.set([want]); }
}, more);
// A controller for one right choice out of a few. fb[i]: the feedback for wrong choice i.
function pickCtl(ch, want, fb, win, more) {
  return Object.assign({
    check() { const s = ch.sel()[0]; if (s === want) return true; ch.mark(s, 'bad'); return fb[s]; },
    win,
    won() { ch.mark(want, 'good'); ch.lock(); },
    solve() { ch.set([want]); }
  }, more);
}

// Put chips in order: tap a chip to drop it in the next empty place, tap a filled place to take it out again.
function makeOrder(stage, trayHost, vals, ctx) {
  const put = vals.map(() => null);
  let locked = false;
  const row = h('<div class="ki-ord"><span>least</span><div class="ki-slots"></div><span>greatest</span></div>');
  const slots = vals.map((_, k) => {
    const b = h('<button type="button" class="ki-slot"></button>');
    b.onclick = () => { if (locked || put[k] == null) return; put[k] = null; draw(); ctx.touch(false); };
    $('.ki-slots', row).append(b);
    return b;
  });
  const tray = h('<div class="ki-tray"></div>');
  const chips = vals.map((v, i) => {
    const b = h('<button type="button" class="ki-chip" aria-label="' + name(v) + '">' + n(v) + '</button>');
    b.onclick = () => { const k = put.indexOf(null); if (locked || k < 0) return; put[k] = i; draw(); ctx.touch(put.every(p => p != null)); };
    tray.append(b);
    return b;
  });
  function draw() {
    slots.forEach((b, k) => {
      const full = put[k] != null;
      b.className = 'ki-slot' + (full ? ' full' : '');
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
const whyBox = (pic, width, lines) => '<div class="ki-wy"><div class="ki-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ki-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- questions ---------- */
const CI = 'comparing-integers', AI = 'adding-integers', SI = 'subtracting-integers';
// A subtraction and an addition in a line of text: a negative second number is put in brackets. 3 − (−4), −4 + (−5)
const sx = (a, b) => n(a) + NB + NEG + NB + (b < 0 ? '(' + n(b) + ')' : n(b));
const dif = (a, b) => mx(sx(a, b));
const seq = (a, b, ans, after) => '<span class="m">' + sx(a, b) + NB + '=' + NB + n(ans) + '</span>' + (after || '');
const ex = (...v) => v.map((x, i) => i && x < 0 ? '(' + n(x) + ')' : n(x)).join(NB + '+' + NB);
const sum = (...v) => mx(ex(...v));
const eq = (v, ans, after) => '<span class="m">' + ex(...v) + NB + '=' + NB + n(ans) + '</span>' + (after || '');
const LT = '&lt;', GT = '&gt;';
const rel = (a, s, b, after) => '<span class="m">' + n(a) + NB + s + NB + n(b) + '</span>' + (after || '');
const L12 = { lo: -12, hi: 12, lab: 2 }, L14 = { lo: -14, hi: 14, lab: 2 };
const line = (L, more) => Object.assign({}, L, more);
const SIGN = 'The size is right, but check the sign.';

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Integers',
  sub: 'There are 9 questions, mixed from Comparing and ordering integers, Adding integers and Subtracting integers. Some are additions and some are subtractions, so read each sign before you start. After two tries, the check shows the answer and moves on.'
},

/* 1: comparing two negative numbers (the bigger digits look greater) */ {
  from: CI,
  prompt: 'Which sign makes this true? <span class="m">' + n(-12) + '<span class="ki-q" role="img" aria-label="blank">?</span>' + n(-7) + '</span>',
  why: () => whyBox(hopPic(line(L14, { pts: [{ v: -12 }, { v: -7, cls: 'p2' }] })), 26, [
    t(-12) + ' is to the left of ' + t(-7) + ' on the number line, so it is the lesser number.',
    rel(-12, LT, -7) + ' even though 12 is greater than 7. On the left of zero, the number further from zero is less.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, L14, ctx);
    const ch = makeChoices(ctl, ['<span class="m ki-sg">' + LT + '</span> is less than', '<span class="m ki-sg">' + GT + '</span> is greater than'], ctx);
    ch.wrap.classList.add('ki-two');
    return pickCtl(ch, 0, [null,
      '12 is greater than 7, but these two numbers are negative. Picture them on the number line. Which one is further to the left?'
    ], () => rel(-12, LT, -7, '.') + ' ' + t(-12) + ' is further left on the number line, so it is less.', {
      won() { ch.mark(0, 'good'); ch.lock(); hop.update({ pts: [{ v: -12 }, { v: -7, cls: 'p2' }] }); }
    });
  }
},

/* 2: adding a positive number to a negative number */ {
  from: AI,
  prompt: 'Work out ' + sum(-6, 9) + '.',
  why: () => whyBox(hopPic(line(L12, { start: -6, jumps: [{ from: -6, to: 3 }] })), 26, [
    'Start at ' + t(-6, '.') + ' Adding 9 is a jump of 9 to the right.',
    'Six of the jumps reach zero and ' + mx('9 − 6 = 3') + ' more go past it, so ' + eq([-6, 9], 3, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: -6 }), ctx);
    const bl = makeBlanks(ctl, mx(ex(-6, 9) + NB + '=') + '{}', ctx, ['Negative 6 plus 9']);
    return typeCtl(bl, 3, v => {
      if (v === -15) return 'That adds the sizes, 6 and 9, and keeps the negative sign. Adding 9 is a jump to the right, towards zero.';
      if (v === -3) return SIGN + ' The jump of 9 to the right is longer than the 6 jumps back to zero. Which side of zero does it end on?';
      if (v === 15) return 'That is ' + sum(6, 9) + '. This sum starts at ' + t(-6, ',') + ' to the left of zero.';
      return 'Start at ' + t(-6) + ' on the line and jump 9 to the right. How many of the 9 jumps does it take to reach zero?';
    }, () => eq([-6, 9], 3, '.') + ' Six jumps reach zero and three more go past it.',
    () => hop.update({ jumps: [{ from: -6, to: 3 }] }));
  }
},

/* 3: subtracting a larger number from a smaller one */ {
  from: SI,
  prompt: 'Work out ' + dif(2, 8) + '.',
  why: () => whyBox(hopPic(line(L12, { start: 2, jumps: [{ from: 2, to: -6 }] })), 26, [
    'Start at 2. Subtracting 8 is a jump of 8 to the left.',
    'Two of the jumps reach zero and ' + mx('8 − 2 = 6') + ' more go past it, so ' + seq(2, 8, -6, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: 2 }), ctx);
    const bl = makeBlanks(ctl, mx(sx(2, 8) + NB + '=') + '{}', ctx, ['2 subtract 8']);
    return typeCtl(bl, -6, v => {
      if (v === 6) return 'That is ' + dif(8, 2) + '. ' + SIGN + ' The order matters in a subtraction: this one starts at 2 and jumps 8 to the left.';
      if (v === 10) return 'That is ' + sum(2, 8) + '. Subtracting 8 is a jump to the left.';
      if (v === -10) return 'That adds the sizes and makes the answer negative. The jump of 8 starts at 2, to the right of zero, so part of it is used up reaching zero.';
      return 'Start at 2 on the line and jump 8 to the left. How many of the 8 jumps does it take to reach zero?';
    }, () => seq(2, 8, -6, '.') + ' Two jumps reach zero and six more go past it.',
    () => hop.update({ jumps: [{ from: 2, to: -6 }] }));
  }
},

/* 4: ordering integers */ {
  from: CI,
  prompt: 'Put these integers in order from least to greatest.',
  sub: 'Tap a number to put it in the next empty place. Tap a place to take the number out again.',
  why: () => whyBox(hopPic(line(L12, { pts: [{ v: -10 }, { v: -1 }, { v: 0 }, { v: 4 }] })), 26, [
    'Least to greatest is the order from left to right along the number line.',
    t(-10) + ' is furthest left, then ' + t(-1, ',') + ' then 0, then 4.'
  ]),
  build(stage, ctl, ctx) {
    const want = [-10, -1, 0, 4];
    const od = makeOrder(stage, ctl, [-1, -10, 4, 0], ctx);
    return {
      check() {
        const a = od.order(), at = v => a.indexOf(v);
        if (a.every((v, k) => v === want[k])) return true;
        od.mark('bad', a.map((v, k) => v !== want[k] ? k : -1).filter(k => k >= 0));
        if (a.every((v, k) => v === want[3 - k])) return 'That order goes from greatest to least. Least means furthest left on the number line: start with that number.';
        if (at(-1) < at(-10)) return '1 is less than 10, but ' + t(-1) + ' and ' + t(-10) + ' are negative. Which of them is further from zero on the left side of the number line? That one is the lesser number.';
        if (at(0) < at(-1) || at(0) < at(-10)) return 'Zero is to the right of every negative number, so it is greater than both of the negative numbers here.';
        return 'The two negative numbers are in the right order. 4 is the only positive number, so it is the greatest. Where does the greatest number go?';
      },
      win: () => want.map(v => t(v)).join(', ') + ': the order from left to right along the number line.',
      won() { od.mark('good'); od.lock(); },
      solve() { od.set(want); }
    };
  }
},

/* 5: adding two negative numbers (two negatives make a positive) */ {
  from: AI,
  prompt: 'Work out ' + sum(-4, -5) + '.',
  why: () => whyBox(hopPic(line(L12, { start: -4, jumps: [{ from: -4, to: -9 }] })), 26, [
    'Start at ' + t(-4, ',') + ' which is already to the left of zero. Adding ' + t(-5) + ' is a jump of 5 further left.',
    'Same signs, so add the sizes: ' + mx('4 + 5 = 9') + ', and the answer is ' + t(-9, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: -4 }), ctx);
    const bl = makeBlanks(ctl, mx(ex(-4, -5) + NB + '=') + '{}', ctx, ['Negative 4 plus negative 5']);
    return typeCtl(bl, -9, v => {
      if (v === 9) return 'Two negatives do not make a positive when you add. The sum starts to the left of zero, and adding ' + t(-5) + ' jumps further left.';
      if (v === 1) return 'That is ' + sum(-4, 5) + ', a jump to the right. Adding a negative number is a jump to the left.';
      if (v === -1) return 'That is ' + sum(4, -5) + '. This sum starts at ' + t(-4, ',') + ' to the left of zero.';
      return 'Start at ' + t(-4) + ' on the line and jump 5 to the left. Where does the jump end?';
    }, () => eq([-4, -5], -9, '.') + ' Both numbers are negative, so the jump goes further left.',
    () => hop.update({ jumps: [{ from: -4, to: -9 }] }));
  }
},

/* 6: subtracting a negative number (the minus sign read only one way) */ {
  from: SI,
  prompt: 'Work out ' + dif(3, -4) + '.',
  why: () => whyBox(hopPic(line(L12, { start: 3, pts: [{ v: -4, cls: 'p2' }], jumps: [{ from: -4, to: 3 }] })), 26, [
    'Subtracting finds the difference: from ' + t(-4) + ' to 3 is 7 to the right, so ' + seq(3, -4, 7, '.'),
    'Subtracting ' + t(-4) + ' is the same as adding its opposite: <span class="m">' + sx(3, -4) + NB + '=' + NB + ex(3, 4) + '</span>.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: 3 }), ctx);
    const bl = makeBlanks(ctl, mx(sx(3, -4) + NB + '=') + '{}', ctx, ['3 subtract negative 4']);
    return typeCtl(bl, 7, v => {
      if (v === -1) return 'That is ' + dif(3, 4) + '. The number subtracted here is ' + t(-4, ',') + ' not 4. Is taking away ' + t(-4) + ' the same as taking away 4?';
      if (v === -7) return SIGN + ' Which way do you move to go from ' + t(-4) + ' to 3?';
      if (v === 1) return 'That is ' + dif(4, 3) + '. Subtracting finds how far it is, and which way, from the second number to the first. ' + t(-4) + ' and 3 are on opposite sides of zero.';
      return 'How far is it, and which way, from ' + t(-4) + ' to 3 on the line? Or change the subtraction to adding the opposite.';
    }, () => seq(3, -4, 7, '.') + ' Subtracting ' + t(-4) + ' is the same as adding 4.',
    () => hop.update({ pts: [{ v: -4, cls: 'p2' }], jumps: [{ from: -4, to: 3 }] }));
  }
},

/* 7: a context that crosses zero */ {
  from: AI,
  prompt: 'A lift is at floor 6. It goes down 9 floors. Which floor does it reach?',
  sub: 'The ground floor is 0.',
  why: () => whyBox(hopPic(line(L12, { start: 6, jumps: [{ from: 6, to: -3 }] })), 26, [
    'Going down is a jump to the left: ' + eq([6, -9], -3, '.'),
    'Six of the floors reach the ground floor, 0. The other three go below it, to floor ' + t(-3, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: 6 }), ctx);
    const bl = makeBlanks(ctl, '<span>Floor</span>{}', ctx, ['The floor the lift reaches']);
    return typeCtl(bl, -3, v => {
      if (v === 3) return SIGN + ' It is only 6 floors down to the ground floor, and the lift goes down 9.';
      if (v === 15) return 'That is ' + sum(6, 9) + ', which is 9 floors up. Going down is a jump to the left.';
      if (v === -15) return 'That adds the sizes and makes the answer negative. The lift starts at floor 6, above the ground floor.';
      return 'Start at 6 on the line and jump 9 to the left. How many of the 9 floors does it take to reach the ground floor?';
    }, () => 'Floor ' + t(-3, '.') + ' ' + eq([6, -9], -3, ':') + ' six floors down to the ground floor and three more below it.',
    () => hop.update({ jumps: [{ from: 6, to: -3 }] }));
  }
},

/* 8: subtracting from a negative number (a sign and an operation) */ {
  from: SI,
  prompt: 'Work out ' + dif(-7, 2) + '.',
  why: () => whyBox(hopPic(line(L12, { start: -7, jumps: [{ from: -7, to: -9 }] })), 26, [
    'The first ' + mx(NEG) + ' is the sign of the 7: start at ' + t(-7, '.') + ' The second ' + mx(NEG) + ' is the operation: jump 2 to the left.',
    'As an addition: <span class="m">' + sx(-7, 2) + NB + '=' + NB + ex(-7, -2) + '</span>. Same signs, so add the sizes, ' + mx('7 + 2 = 9') + ', and keep the negative sign: ' + t(-9, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: -7 }), ctx);
    const bl = makeBlanks(ctl, mx(sx(-7, 2) + NB + '=') + '{}', ctx, ['Negative 7 subtract 2']);
    return typeCtl(bl, -9, v => {
      if (v === -5) return 'That is ' + sum(-7, 2) + ', a jump to the right. Subtracting 2 is a jump to the left.';
      if (v === 5) return 'That is ' + dif(7, 2) + '. The first number here is ' + t(-7, ':') + ' the ' + mx(NEG) + ' in front of it is its sign.';
      if (v === 9) return SIGN + ' The start is left of zero and the jump goes further left.';
      return 'Start at ' + t(-7) + ' on the line and jump 2 to the left. Where does the jump end?';
    }, () => seq(-7, 2, -9, '.') + ' The start is left of zero and subtracting 2 goes further left.',
    () => hop.update({ jumps: [{ from: -7, to: -9 }] }));
  }
},

/* 9: distance from zero */ {
  from: CI,
  prompt: 'Which of these numbers is furthest from zero?',
  why: () => whyBox(hopPic(line(L12, { pts: [{ v: -11 }, { v: 9 }, { v: -3 }] })), 26, [
    t(-11) + ' is 11 from zero, 9 is 9 from zero and ' + t(-3) + ' is 3 from zero.',
    '9 is the greatest of the three numbers, but ' + t(-11) + ' has the greatest distance from zero. The sign tells you the side, not the distance.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, L12, ctx);
    const ch = makeChoices(ctl, [-11, 9, -3].map(v => mx(n(v))), ctx);
    ch.wrap.classList.add('ki-three');
    return pickCtl(ch, 0, [null,
      '9 is the greatest of the three numbers. The question asks about distance from zero, which can be on either side. How far from zero is each number?',
      'That is the number closest to zero. Count how many jumps each number is from zero, on either side.'
    ], () => t(-11) + ' is 11 jumps from zero, further than 9 or ' + t(-3, '.'), {
      won() { ch.mark(0, 'good'); ch.lock(); hop.update({ pts: [{ v: -11 }, { v: 9 }, { v: -3 }] }); }
    });
  }
}
];

const SECTIONS = [[0, 'Level Check']];
