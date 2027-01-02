// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['opposite', 'sign', 'balance'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NEG = '−', NB = '\u00a0';
// An integer in a line of text, with a true minus sign, kept on one line with whatever follows it (a unit, a full stop).
const n = v => (v < 0 ? NEG : '') + Math.abs(v);
const t = (v, after) => '<span class="ai-nw">' + n(v) + (after || '') + '</span>';
const deg = (v, after) => t(v, NB + '°C' + (after || ''));
const bal = (v, after) => '<span class="ai-nw">' + (v < 0 ? NEG : '') + '$' + Math.abs(v) + (after || '') + '</span>';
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
  const row = h('<div class="answer ai-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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

// One choice per row: use it to sort items into groups. rows: [{ lab, ans, why: [feedback for each wrong option] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="ai-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="ai-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
    const btns = [...row.querySelectorAll('button')];
    btns.forEach((b, k) => { b.onclick = () => {
      if (locked) return;
      pick[i] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', j === k));
      row.classList.remove('bad', 'good');
      ctx.touch(pick.every(p => p !== null));
    }; });
    list.append(row);
    return { row, btns };
  });
  host.append(list);
  return {
    // true, or the feedback for the first row that is wrong
    judge() {
      const wrong = rows.map((r, i) => pick[i] !== r.ans ? i : -1).filter(i => i >= 0);
      if (!wrong.length) return true;
      wrong.forEach(i => els[i].row.classList.add('bad'));
      return rows[wrong[0]].why[pick[wrong[0]]];
    },
    won() { locked = true; els.forEach(e => { e.row.classList.remove('bad'); e.row.classList.add('good'); e.btns.forEach(b => { b.disabled = true; }); }); },
    solve() { rows.forEach((r, i) => { pick[i] = r.ans; els[i].btns.forEach((x, j) => x.setAttribute('aria-pressed', j === r.ans)); els[i].row.classList.remove('bad'); }); }
  };
}

// Jumps along an integer number line. A jump to the right adds a positive number; a jump to the left adds a negative number.
// o: { lo, hi: the integers at the two ends, step: the gap between marks (default 1), lab: label every lab-th integer,
//      start: a yellow point where the sum starts, pts: [{ v, cls: 'p2' }] other fixed points,
//      jumps: [{ from, to, lab, lvl }]: fixed arrows, each carrying the number it adds (lab: '' for none; lvl: 1 lifts
//             an arrow over another one on the same stretch),
//      tap: true (the student taps the mark where a jump ends), at: where that jump starts (default: start),
//      sel: the chosen mark, cls: 'good' or 'bad', showLen: write the number on the student's own arrow }
// The start, the ends of the jumps and the chosen mark are always labelled under the line.
const HX0 = 30, HX1 = 450, HY = 86;
function hopSvg(o, live) {
  const step = o.step || 1, N = (o.hi - o.lo) / step, X = v => HX0 + (v - o.lo) / (o.hi - o.lo) * (HX1 - HX0), w = (HX1 - HX0) / N;
  let s = '<line class="ai-ax" x1="' + (HX0 - 18) + '" y1="' + HY + '" x2="' + (HX1 + 18) + '" y2="' + HY + '"/>' +
    '<path class="ai-ar" d="M' + (HX0 - 11) + ' ' + (HY - 6) + 'L' + (HX0 - 18) + ' ' + HY + 'L' + (HX0 - 11) + ' ' + (HY + 6) + '"/>' +
    '<path class="ai-ar" d="M' + (HX1 + 11) + ' ' + (HY - 6) + 'L' + (HX1 + 18) + ' ' + HY + 'L' + (HX1 + 11) + ' ' + (HY + 6) + '"/>';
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
    s += '<g class="ai-mk' + (on ? ' on' + (o.cls ? ' ' + o.cls : '') : '') + '"' +
      (live ? ' data-v="' + v + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Mark ' + (k + 1) + ' of ' + (N + 1) + ', counting from the left end"' : '') + '>' +
      (live ? '<rect class="ai-mhit" x="' + (x - w / 2).toFixed(1) + '" y="' + (HY - 30) + '" width="' + w.toFixed(1) + '" height="80"/>' : '') +
      '<line class="ai-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (HY - tk) + '" x2="' + xs + '" y2="' + (HY + tk) + '"/>' +
      '<path class="ai-pin" d="M' + xs + ' ' + (HY + 9) + 'l9 15h-18z"/></g>';
  }
  // A label the picture needs takes the place of a regular label that would touch it. Zero always keeps its label.
  const wide = v => n(v).length * 5 + 5;
  const under = new Set(forced);
  regular.forEach(r => { if (r === 0 || ![...forced].some(f => f !== r && Math.abs(X(f) - X(r)) < wide(f) + wide(r))) under.add(r); });
  const sm = N > 12 ? ' sm' : '';
  under.forEach(v => { s += '<text class="ai-lb' + sm + '" x="' + X(v).toFixed(1) + '" y="' + (HY + 48) + '" text-anchor="middle">' + n(v) + '</text>'; });
  arcs.forEach(j => {
    const x1 = X(j.from), x2 = X(j.to), xm = (x1 + x2) / 2, ht = Math.min(26, 12 + Math.abs(x2 - x1) * 0.1) + (j.lvl ? 22 : 0), y0 = HY - 6;
    const dx = x2 - xm, dy = 2 * ht, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, bx = x2 - ux * 11, by = y0 - uy * 11;
    const c = j.me ? ' me' : '', lab = j.lab != null ? j.lab : n(j.to - j.from);
    s += '<path class="ai-arc' + c + '" d="M' + x1.toFixed(1) + ' ' + y0 + 'Q' + xm.toFixed(1) + ' ' + (y0 - 2 * ht).toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + '"/>' +
      '<path class="ai-hd' + c + '" d="M' + x2.toFixed(1) + ' ' + y0 + 'L' + (bx - uy * 5).toFixed(1) + ' ' + (by + ux * 5).toFixed(1) + 'L' + (bx + uy * 5).toFixed(1) + ' ' + (by - ux * 5).toFixed(1) + 'Z"/>';
    if (lab !== '') s += '<text class="ai-jl' + c + '" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + lab + '</text>';
  });
  if (o.start != null) s += '<circle class="ai-fx" cx="' + X(o.start).toFixed(1) + '" cy="' + HY + '" r="7"/>';
  (o.pts || []).forEach(p => { s += '<circle class="ai-fx' + (p.cls ? ' ' + p.cls : '') + '" cx="' + X(p.v).toFixed(1) + '" cy="' + HY + '" r="7"/>'; });
  const say = arcs.map(j => 'a jump from ' + name(j.from) + ' to ' + name(j.to)).concat((o.pts || []).map(p => 'a point at ' + name(p.v)));
  return '<svg class="ai-svg" viewBox="0 0 480 ' + (HY + 58) + '" role="' + (live ? 'group' : 'img') + '" aria-label="Number line from ' + name(o.lo) + ' to ' + name(o.hi) +
    (o.start != null ? ', with a point at ' + name(o.start) : '') + (say.length ? ', and ' + andList(say) : '') + '">' + s + '</svg>';
}
// A still picture, for Why? panels and bridges.
const hopPic = o => '<div class="ai-box">' + hopSvg(o, false) + '</div>';
// The number line on a card. With tap: true the student taps the mark where the jump ends
// (or tabs to a mark and presses Enter; the left and right arrow keys then move the end of the jump one mark at a time).
function makeHop(host, o, ctx) {
  o = Object.assign({ sel: null, cls: '' }, o);
  const box = h('<div class="ai-box"></div>');
  let locked = !o.tap;
  function draw(focus) {
    box.innerHTML = hopSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.ai-mk[data-v="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function pick(v, key) {
    if (locked) return;
    o.sel = v; o.cls = '';
    draw(key ? v : null);
    ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.ai-mk[data-v]'); if (el) pick(+el.dataset.v, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.ai-mk[data-v]');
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

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="ai-wy"><div class="ai-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="ai-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
// A sum in a line of text: a negative number after the first is put in brackets. 4 + (−6)
const ex = (...v) => v.map((x, i) => i && x < 0 ? '(' + n(x) + ')' : n(x)).join(NB + '+' + NB);
const sum = (...v) => mx(ex(...v));
const eq = (v, ans, after) => '<span class="m">' + ex(...v) + NB + '=' + NB + n(ans) + '</span>' + (after || '');
const jumpsOf = k => k + (k === 1 ? ' jump' : ' jumps');
// The lines used on more than one screen.
const L8 = { lo: -8, hi: 8, lab: 1 }, L2 = { lo: -8, hi: 10, lab: 1 }, L12 = { lo: -12, hi: 12, lab: 2 };
const line = (L, more) => Object.assign({}, L, more);
const box = '<span class="ai-q" role="img" aria-label="blank">?</span>';

const cards = [

/* 1 */ {
  prompt: 'A lift is at floor ' + t(-2, ',') + ' in the basement car park. It goes up 5 floors. Tap the floor where it stops.',
  sub: 'The ground floor is 0. Lifts, bank accounts and thermometers all need sums that cross zero.',
  why: () => whyBox(hopPic(line(L8, { start: -2, jumps: [{ from: -2, to: 3 }] })), 26, [
    'Going up is a jump to the right. Start at ' + t(-2) + ' and make 5 jumps.',
    'Two of the jumps reach the ground floor, 0. The other three go on to floor 3.'
  ]),
  then: {
    prompt: 'The same trip as an addition: start at ' + t(-2) + ' and add 5.',
    why: () => whyBox(hopPic(line(L8, { start: -2, jumps: [{ from: -2, to: 3 }] })), 26, [
      sum(-2, 5) + ' means: start at ' + t(-2) + ' and jump 5 to the right.',
      'The jump lands on 3, so ' + eq([-2, 5], 3, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx(ex(-2, 5) + NB + '=') + '{}', ctx, ['Negative 2 plus 5']);
      return typeCtl(bl, 3, v => {
        if (v === 7) return 'That is ' + sum(2, 5) + '. This sum starts at ' + t(-2, ',') + ' two below zero. Look at where the jump on the line ends.';
        if (v === -7) return 'That would be 5 floors further down. Adding 5 is a jump to the right. Look at where the jump on the line ends.';
        if (v === -3) return 'The size is right, but look at which side of zero the jump on the line ends.';
        return 'The sum ' + sum(-2, 5) + ' is the jump on the line: start at ' + t(-2) + ' and go 5 to the right. Where does it end?';
      }, () => eq([-2, 5], 3, '.') + ' Adding 5 is a jump of 5 to the right.');
    }
  },
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L8, { start: -2, tap: true, showLen: true }), ctx);
    return tapCtl(hop, 3, v => {
      if (v === 7) return 'That mark is 7, which is ' + sum(2, 5) + '. The lift starts 2 floors below the ground floor, at ' + t(-2, ',') + ' not at 2.';
      if (v === -7) return 'That mark is ' + t(-7, ',') + ' which is 5 floors further down. Going up is a jump to the right.';
      if (v === 5) return 'That mark is floor 5. The lift goes up 5 floors, but it starts at ' + t(-2, ',') + ' not at the ground floor.';
      if (v === -2) return 'That is where the lift starts. Tap where it stops after going up 5 floors.';
      if (v < -2) return 'That mark is to the left of ' + t(-2, ',') + ' which is further down. Going up is a jump to the right.';
      return 'Your jump from ' + t(-2) + ' is ' + jumpsOf(v + 2).replace('jump', 'floor') + ' long. The lift goes up 5 floors.';
    }, () => 'The lift stops at floor 3: 5 jumps to the right of ' + t(-2, '.'), {
      recap: () => 'The lift stops at floor 3.'
    });
  }
},

/* 2 */ {
  prompt: 'Work out ' + sum(4, -6) + '. Start at 4 and jump 6 to the left. Tap where the jump ends.',
  why: () => whyBox(hopPic(line(L2, { start: 4, jumps: [{ from: 4, to: -2 }] })), 26, [
    'Adding ' + t(-6) + ' is a jump of 6 to the left.',
    'Four of the jumps reach 0. The other two go past it, to ' + t(-2, '.') + ' So ' + eq([4, -6], -2, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L2, { start: 4, tap: true, showLen: true }), ctx);
    return tapCtl(hop, -2, v => {
      if (v === 10) return 'That would be ' + sum(4, 6) + '. Adding a negative number is a jump to the left.';
      if (v === 2) return 'That mark is 2. It is the right distance from zero, but your jump is only 2 long. Jump 6 to the left of 4: you will go past zero.';
      if (v === -6) return 'That mark is ' + t(-6, ',') + ' the number being added. It is the jump, not the place to land. Start at 4 and jump 6 to the left.';
      if (v === 4) return 'That is the start. Tap where a jump of 6 to the left ends.';
      if (v > 4) return 'That mark is to the right of 4. Adding a negative number is a jump to the left.';
      return 'Your jump to the left is ' + (4 - v) + ' long. It needs to be 6 long.';
    }, () => eq([4, -6], -2, '.') + ' Six jumps to the left of 4 go past zero and land on ' + t(-2, '.'));
  }
},

/* 3 */ {
  prompt: 'Work out ' + sum(-3, -4) + '. Tap where the jump ends.',
  sub: 'This time the arrow does not show its number until you are right.',
  why: () => whyBox(hopPic(line(L8, { start: -3, jumps: [{ from: -3, to: -7 }] })), 26, [
    'The sum starts at ' + t(-3, ',') + ' which is already to the left of zero. Adding ' + t(-4) + ' is a jump of 4 further left.',
    'Both parts go left, so the answer is further from zero than either number: ' + eq([-3, -4], -7, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L8, { start: -3, tap: true }), ctx);
    return tapCtl(hop, -7, v => {
      if (v === 7) return 'Two negatives do not make a positive when you add. The sum starts to the left of zero, and adding ' + t(-4) + ' jumps further left. Can that land on the right of zero?';
      if (v === 1) return 'That would be ' + sum(-3, 4) + ', a jump to the right. Adding a negative number is a jump to the left.';
      if (v === -1) return 'That mark is ' + t(-1, ',') + ' which is ' + sum(3, -4) + '. This sum starts at ' + t(-3, ',') + ' not 3, and your jump went to the right.';
      if (v === -4) return 'That mark is ' + t(-4, ',') + ' the number being added. It is the jump, not the place to land. Start at ' + t(-3) + ' and jump 4 to the left.';
      if (v === -3) return 'That is the start. Tap where a jump of 4 to the left ends.';
      if (v > -3) return 'That mark is to the right of ' + t(-3, '.') + ' Adding a negative number is a jump to the left.';
      return 'Your jump to the left is ' + (-3 - v) + ' long. It needs to be 4 long.';
    }, () => eq([-3, -4], -7, '.') + ' Both numbers are negative, so the jump goes further left.');
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Adding a <b>positive</b> number is a jump to the right. Adding a <b>negative</b> number is a jump to the left.',
  sub: eq([-6, 4], -2) + ' is a jump of 4 to the right from ' + t(-6, '.') + ' ' + eq([6, -4], 2) + ' is a jump of 4 to the left from 6.',
  show(stage) { stage.append(h(hopPic(line(L8, { pts: [{ v: -6 }, { v: 6 }], jumps: [{ from: -6, to: -2 }, { from: 6, to: 2 }] })))); }
},

/* 5 */ {
  prompt: 'Work out ' + sum(-7, 7) + '. Tap where the jump ends.',
  sub: t(-7) + ' and 7 are opposites.',
  why: () => whyBox(hopPic(line(L8, { start: -7, jumps: [{ from: -7, to: 0 }] })), 26, [
    t(-7) + ' is 7 jumps to the left of zero. Adding 7 is a jump of 7 to the right.',
    'The jump is exactly as long as the distance back to zero, so ' + eq([-7, 7], 0, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L8, { start: -7, tap: true }), ctx);
    return tapCtl(hop, 0, v => {
      if (v === 7) return 'That mark is 7. A jump from ' + t(-7) + ' to 7 would be 14 long. Adding 7 is a jump of only 7.';
      if (v === -7) return 'That is the start. Tap where a jump of 7 to the right ends.';
      if (v < -7) return 'That mark is to the left of ' + t(-7, '.') + ' Adding a positive number is a jump to the right.';
      return 'Your jump to the right is ' + (v + 7) + ' long. It needs to be 7 long.';
    }, () => eq([-7, 7], 0, '.') + ' A number and its opposite add to zero: the jump is exactly as long as the distance back to 0.');
  }
},

/* 6 */ {
  prompt: 'Work out ' + sum(-8, 3) + '.',
  sub: 'Picture the jump from the point on the line.',
  why: () => whyBox(hopPic(line(L12, { start: -8, jumps: [{ from: -8, to: -5 }] })), 26, [
    'Start at ' + t(-8) + ' and jump 3 to the right, towards zero.',
    'It is 8 jumps back to zero and this jump is only 3 long, so it stops ' + mx('8 − 3 = 5') + ' jumps short of zero, at ' + t(-5, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: -8 }), ctx);
    const bl = makeBlanks(ctl, mx(ex(-8, 3) + NB + '=') + '{}', ctx, ['Negative 8 plus 3']);
    return typeCtl(bl, -5, v => {
      if (v === -11) return 'That adds the sizes, 8 and 3, and keeps the negative sign. Adding 3 is a jump to the right, towards zero. Can the answer be further left than ' + t(-8, '?');
      if (v === 5) return 'The size is right, but check the sign. A jump of 3 to the right from ' + t(-8) + ' is not long enough to reach zero.';
      if (v === 11) return 'That is ' + sum(8, 3) + '. This sum starts at ' + t(-8, ',') + ' to the left of zero, and the jump is only 3 long.';
      return 'Start at ' + t(-8) + ' on the line and jump 3 to the right. Where does the jump end?';
    }, () => eq([-8, 3], -5, '.') + ' The jump of 3 goes towards zero but does not reach it.',
    () => hop.update({ jumps: [{ from: -8, to: -5 }] }));
  }
},

/* 7 */ {
  prompt: 'Look at ' + sum(-9, 12) + ' before you work it out. Will the answer be positive, negative or zero?',
  why: () => whyBox(hopPic(line(L12, { start: -9, jumps: [{ from: -9, to: 0, lab: '' }] })), 26, [
    'It is 9 jumps from ' + t(-9) + ' back to zero.',
    'Adding 12 is a jump of 12 to the right. That is more than 9, so it goes past zero and the answer is positive.'
  ]),
  then: {
    prompt: 'Now work out ' + sum(-9, 12) + '.',
    why: () => whyBox(hopPic(line(L12, { start: -9, jumps: [{ from: -9, to: 3 }] })), 26, [
      'The jump of 12 uses 9 jumps to reach zero.',
      'That leaves ' + mx('12 − 9 = 3') + ' jumps past zero, so ' + eq([-9, 12], 3, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx(ex(-9, 12) + NB + '=') + '{}', ctx, ['Negative 9 plus 12']);
      return typeCtl(bl, 3, v => {
        if (v === -3) return 'The size is right, but check the sign. You have just said which side of zero the answer is on.';
        if (v === 21) return 'That is ' + sum(9, 12) + '. This sum starts at ' + t(-9, ',') + ' so part of the jump of 12 is used up getting back to zero.';
        if (v === -21) return 'That adds the sizes and keeps the negative sign. Adding 12 is a jump to the right, and you have just said which side of zero it ends on.';
        return 'Start at ' + t(-9) + ' and jump 12 to the right. How many of the 12 jumps does it take to reach zero, and how many are left after that?';
      }, () => eq([-9, 12], 3, '.') + ' Nine jumps reach zero and three more go past it.',
      () => p1.hop.update({ jumps: [{ from: -9, to: 3 }] }));
    }
  },
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: -9 }), ctx);
    const ch = makeChoices(ctl, ['Positive', 'Negative', 'Zero'], ctx);
    ch.wrap.classList.add('ai-three');
    return pickCtl(ch, 0, [null,
      'The sum starts on the negative side, at ' + t(-9, '.') + ' But adding 12 is a jump to the right. Is a jump of 12 long enough to get past zero?',
      'The answer is zero only when the jump is exactly as long as the distance back to zero. How far is ' + t(-9) + ' from zero?'
    ], () => 'Positive. It is 9 jumps from ' + t(-9) + ' to zero, and the jump of 12 is longer than that.', {
      hop, recap: () => 'The answer to ' + sum(-9, 12) + ' is positive.'
    });
  }
},

/* 8 */ {
  prompt: 'Work out ' + sum(6, -10) + '.',
  why: () => whyBox(hopPic(line(L12, { start: 6, jumps: [{ from: 6, to: -4 }] })), 26, [
    'Start at 6. Adding ' + t(-10) + ' is a jump of 10 to the left.',
    'Six of the jumps reach zero and ' + mx('10 − 6 = 4') + ' more go past it, so ' + eq([6, -10], -4, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: 6 }), ctx);
    const bl = makeBlanks(ctl, mx(ex(6, -10) + NB + '=') + '{}', ctx, ['6 plus negative 10']);
    return typeCtl(bl, -4, v => {
      if (v === 4) return 'The size is right, but check the sign. The jump of 10 to the left is longer than the 6 jumps back to zero. Which side of zero does it end on?';
      if (v === 16) return 'That is ' + sum(6, 10) + '. Adding a negative number is a jump to the left.';
      if (v === -16) return 'That adds the sizes and puts a negative sign on the answer. Only the 10 is negative: the sum starts at 6, to the right of zero.';
      return 'Start at 6 on the line and jump 10 to the left. How many of the 10 jumps does it take to reach zero?';
    }, () => eq([6, -10], -4, '.') + ' The jump to the left is 4 longer than the distance back to zero.',
    () => hop.update({ jumps: [{ from: 6, to: -4 }] }));
  }
},

/* 9 */ {
  prompt: 'Sort each sum by the sign of its answer.',
  sub: 'You do not need to work the answers out. Zero is neither positive nor negative.',
  why: () => whyBox(hopPic(line(L8, { start: 5, jumps: [{ from: 5, to: -3 }] })), 26, [
    'Compare the jump with the distance back to zero. In ' + sum(5, -8) + ' the jump of 8 to the left is longer than 5, so the answer is negative. In ' + sum(-5, 8) + ' the jump of 8 to the right is longer than 5, so it is positive.',
    sum(-5, -8) + ' starts left of zero and goes further left. ' + sum(-8, 8) + ' jumps exactly back to zero.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const same = s => 'The answer is zero only when the jump is exactly as long as the distance back to zero. In ' + s + ' the two sizes are different.';
    const pk = makePick(ctl, [
      { lab: sum(-5, 8), ans: 0, why: [null, 'Look again at ' + sum(-5, 8) + '. It starts 5 to the left of zero, and then jumps 8 to the right. Is that jump long enough to get past zero?', same(sum(-5, 8))] },
      { lab: sum(5, -8), ans: 1, why: ['Look again at ' + sum(5, -8) + '. It starts 5 to the right of zero, and then jumps 8 to the left. Is that jump long enough to get past zero?', null, same(sum(5, -8))] },
      { lab: sum(-5, -8), ans: 1, why: ['Look again at ' + sum(-5, -8) + '. Two negatives do not make a positive when you add. Which side of zero does the sum start on, and which way is the jump?', null, 'Look again at ' + sum(-5, -8) + '. Zero needs a jump back towards zero. Which side of zero does this sum start on, and which way is the jump?'] },
      { lab: sum(-8, 8), ans: 2, why: ['Look again at ' + sum(-8, 8) + '. How far is ' + t(-8) + ' from zero, and how long is the jump to the right?', 'Look again at ' + sum(-8, 8) + '. It starts to the left of zero, but then it jumps 8 to the right. How far is ' + t(-8) + ' from zero?', null] }
    ], ['Positive', 'Negative', 'Zero'], ctx);
    return {
      check() { return pk.judge(); },
      win: () => 'The longer jump decides the sign. When both numbers are negative the answer is negative, and opposites add to zero.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Same signs</b>: the jumps go the same way, so add the sizes. <b>Different signs</b>: the jumps go opposite ways, so find the difference. The longer jump decides the sign.',
  sub: 'In ' + sum(6, -10) + ' the signs are different. The difference between 10 and 6 is 4, and the longer jump goes left, so the answer is ' + t(-4, '.'),
  show(stage) { stage.append(h(hopPic(line(L12, { start: 0, jumps: [{ from: 0, to: 6 }, { from: 6, to: -4, lvl: 1 }] })))); }
},

/* 11 */ {
  prompt: 'A bank balance is ' + bal(-15, '.') + ' Then $40 is deposited. What is the new balance?',
  why: () => whyBox(hopPic({ lo: -20, hi: 30, step: 5, lab: 10, start: -15, jumps: [{ from: -15, to: 25 }] }), 26, [
    'A deposit is a jump to the right: ' + sum(-15, 40) + '.',
    'The first $15 pays off what is owed. That leaves ' + mx('40 − 15 = 25') + ', so the new balance is $25.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, { lo: -20, hi: 30, step: 5, lab: 10, start: -15 }, ctx);
    const bl = makeBlanks(ctl, '<span>New balance: $</span>{}', ctx, ['New balance in dollars']);
    return typeCtl(bl, 25, v => {
      if (v === -55) return 'That adds 15 and 40 and keeps the negative sign. A deposit is a jump to the right, so the balance goes up from ' + bal(-15, '.');
      if (v === 55) return 'That is ' + sum(15, 40) + '. The account starts $15 below zero, so part of the deposit only pays off what is owed.';
      if (v === -25) return 'The size is right, but check the sign. The deposit is bigger than the amount owed. Does the balance end above zero or below it?';
      return 'Start at ' + t(-15) + ' and jump 40 to the right. How much of the $40 does it take to get the balance back to zero?';
    }, () => eq([-15, 40], 25, '.') + ' $15 of the deposit clears the debt and $25 is left.',
    () => hop.update({ jumps: [{ from: -15, to: 25 }] }));
  }
},

/* 12 */ {
  prompt: 'A balance is $20. Two payments of $18 come out. Work out the new balance.',
  why: () => whyBox(hopPic({ lo: -20, hi: 20, step: 2, lab: 4, start: 20, jumps: [{ from: 20, to: 2 }, { from: 2, to: -16 }] }), 26, [
    'Each payment is a jump of 18 to the left. The first one: ' + eq([20, -18], 2, '.'),
    'The second one: ' + eq([2, -18], -16, '.') + ' The account is now $16 overdrawn.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, { lo: -20, hi: 20, step: 2, lab: 4, start: 20 }, ctx);
    const bl = makeBlanks(ctl, mx(ex(20, -18, -18) + NB + '=') + '{}', ctx, ['20 plus negative 18 plus negative 18']);
    return typeCtl(bl, -16, v => {
      if (v === 2) return 'That is the balance after one payment. A second payment of $18 comes out as well.';
      if (v === 16) return 'The size is right, but check the sign. After the first payment only $2 is left, and the second payment is much more than that.';
      if (v === 56) return 'That is ' + sum(20, 18, 18) + '. A payment out of the account is a jump to the left.';
      if (v === -56) return 'That adds all three sizes and makes the answer negative. The balance starts at $20, to the right of zero. Only the payments are negative.';
      return 'Take one payment at a time. Work out ' + sum(20, -18) + ' first, then add ' + t(-18) + ' to that answer.';
    }, () => eq([20, -18, -18], -16, '.') + ' The first payment leaves $2 and the second takes the balance below zero.',
    () => hop.update({ jumps: [{ from: 20, to: 2 }, { from: 2, to: -16 }] }));
  }
},

/* 13 */ {
  prompt: 'The numbers in ' + sum(-4, 9, -6) + ' can be added in any order. Add the two negative numbers first: work out ' + sum(-4, -6) + '.',
  why: () => whyBox(hopPic(line(L12, { start: -4, jumps: [{ from: -4, to: -10 }] })), 26, [
    'Both numbers are negative, so both go left: start at ' + t(-4) + ' and jump 6 further left.',
    'Same signs, so add the sizes: ' + mx('4 + 6 = 10') + ', and the answer is ' + t(-10, '.')
  ]),
  then: {
    prompt: 'Now add the 9. Work out ' + sum(-10, 9) + '.',
    why: () => whyBox(hopPic(line(L12, { start: -4, jumps: [{ from: -4, to: -10 }, { from: -10, to: -1, lvl: 1 }] })), 26, [
      'From ' + t(-10, ',') + ' a jump of 9 to the right stops one short of zero: ' + eq([-10, 9], -1, '.'),
      'So ' + eq([-4, 9, -6], -1, '.') + ' Adding in the order written gives the same answer: ' + eq([-4, 9], 5, ',') + ' then ' + eq([5, -6], -1, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx(ex(-10, 9) + NB + '=') + '{}', ctx, ['Negative 10 plus 9']);
      return typeCtl(bl, -1, v => {
        if (v === 1) return 'The size is right, but check the sign. It is 10 jumps from ' + t(-10) + ' back to zero, and this jump is only 9 long.';
        if (v === -19) return 'That adds the sizes, 10 and 9, and keeps the negative sign. Adding 9 is a jump to the right, towards zero.';
        if (v === 19) return 'That is ' + sum(10, 9) + '. This sum starts at ' + t(-10, ',') + ' to the left of zero.';
        return 'Start at ' + t(-10) + ' on the line and jump 9 to the right. Does the jump reach zero?';
      }, () => eq([-10, 9], -1) + ', so ' + eq([-4, 9, -6], -1, '.'),
      () => p1.hop.update({ jumps: [{ from: -4, to: -10 }, { from: -10, to: -1, lvl: 1 }] }));
    }
  },
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: -4 }), ctx);
    const bl = makeBlanks(ctl, mx(ex(-4, -6) + NB + '=') + '{}', ctx, ['Negative 4 plus negative 6']);
    return typeCtl(bl, -10, v => {
      if (v === 10) return 'Two negatives do not make a positive when you add. The sum starts to the left of zero and jumps further left.';
      if (v === -1) return 'That is the answer to the whole sum. For now, add only the two negative numbers: ' + sum(-4, -6) + '.';
      if (v === 5) return 'That is ' + sum(-4, 9) + '. For now, add only the two negative numbers: ' + sum(-4, -6) + '.';
      if (v === 2 || v === -2) return 'That has the size of the difference between 6 and 4. Finding the difference is for numbers with different signs. These two have the same sign, so both jumps go the same way.';
      return 'Start at ' + t(-4) + ' on the line and jump 6 to the left. Where does the jump end?';
    }, () => eq([-4, -6], -10, '.') + ' Same signs: add the sizes and keep going left.',
    () => hop.update({ jumps: [{ from: -4, to: -10 }] }), {
      hop, recap: () => eq([-4, -6], -10)
    });
  }
},

/* 14 */ {
  prompt: 'Which number goes in the box? <span class="m">' + n(-2) + NB + '+' + box + '=' + NB + n(-9) + '</span>',
  sub: 'The sum starts at the yellow point and ends at the purple point.',
  why: () => whyBox(hopPic(line(L12, { start: -2, pts: [{ v: -9, cls: 'p2' }], jumps: [{ from: -2, to: -9 }] })), 26, [
    t(-9) + ' is to the left of ' + t(-2, ',') + ' so the number added is negative.',
    'It is 7 jumps from ' + t(-2) + ' to ' + t(-9, ',') + ' so the number is ' + t(-7, ':') + ' ' + eq([-2, -7], -9, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: -2, pts: [{ v: -9, cls: 'p2' }] }), ctx);
    const bl = makeBlanks(ctl, mx(n(-2) + NB + '+') + '{}' + mx('=' + NB + n(-9)), ctx, ['The number added to negative 2']);
    return typeCtl(bl, -7, v => {
      if (v === 7) return 'The size is right. But adding 7 is a jump to the right from ' + t(-2, ',') + ' and ' + t(-9) + ' is to the left of ' + t(-2, '.') + ' What kind of number makes a jump to the left?';
      if (v === -11) return 'That is ' + sum(-2, -9) + ', where you land if you add ' + t(-9, '.') + ' Here ' + t(-9) + ' is the place to land. How long is the jump from ' + t(-2) + ' to ' + t(-9, '?');
      if (v === 11) return 'That adds the sizes of the two numbers. Here ' + t(-9) + ' is the place to land. How long is the jump from ' + t(-2) + ' to ' + t(-9, ',') + ' and which way does it go?';
      if (v === -9) return t(-9) + ' is the place to land, not the jump. How long is the jump from ' + t(-2) + ' to ' + t(-9, '?');
      return 'Look at the jump from ' + t(-2) + ' to ' + t(-9) + ' on the line. Which way does it go, and how many marks long is it?';
    }, () => eq([-2, -7], -9, '.') + ' The jump from ' + t(-2) + ' to ' + t(-9) + ' goes 7 to the left.',
    () => hop.update({ jumps: [{ from: -2, to: -9 }] }));
  }
},

/* 15 */ {
  prompt: 'It is ' + deg(-6) + ' at dawn. The temperature rises ' + deg(4) + ' by 9 am, then ' + deg(5) + ' more by noon. What is the temperature at noon?',
  why: () => whyBox(hopPic(line(L8, { start: -6, jumps: [{ from: -6, to: -2 }, { from: -2, to: 3 }] })), 26, [
    'Each rise is a jump to the right: ' + eq([-6, 4], -2, ',') + ' then ' + eq([-2, 5], 3, '.'),
    'Altogether the temperature rises 9 degrees. Six of them reach zero and three more go past it.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L8, { start: -6 }), ctx);
    const bl = makeBlanks(ctl, '<span>Temperature at noon:</span>{}<span>°C</span>', ctx, ['Temperature at noon in degrees Celsius']);
    return typeCtl(bl, 3, v => {
      if (v === -15) return 'That takes both rises to the left. A rise in temperature is a jump to the right.';
      if (v === 15) return 'That is ' + sum(6, 4, 5) + '. The day starts 6 degrees below zero, at ' + t(-6, '.');
      if (v === -2) return 'That is the temperature at 9 am. It rises another ' + deg(5) + ' by noon.';
      if (v === -3) return 'The size is right, but check the sign. The two rises add up to more than the 6 degrees back to zero.';
      return 'Take one rise at a time. Work out ' + sum(-6, 4) + ' first, then add 5 to that answer.';
    }, () => eq([-6, 4, 5], 3, '.') + ' It is ' + deg(-2) + ' at 9 am and ' + deg(3) + ' at noon.',
    () => hop.update({ jumps: [{ from: -6, to: -2 }, { from: -2, to: 3 }] }));
  }
},

/* 16 */ {
  prompt: 'What is ' + sum(-5, 2) + '? Three students explain. Agree or disagree with each one.',
  why: () => whyBox(hopPic(line(L8, { start: -5, jumps: [{ from: -5, to: -3 }] })), 26, [
    'Start at ' + t(-5) + ' and jump 2 to the right: ' + eq([-5, 2], -3, '.'),
    t(-7) + ' is ' + sum(-5, -2) + ', a jump to the left. The sign of the 5 does not pass to the 2.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + t(-7, '.') + ' ' + mx('5 + 2 = 7') + ', and keep the negative sign.”', agree: false,
        hint: 'Adding 2 is a jump to the right from ' + t(-5, '.') + ' Can that land further left than ' + t(-5, '?'), why: 'Adding the sizes and keeping the sign gives ' + sum(-5, -2) + ', a different sum.' },
      { who: who[1], say: '“' + t(-3, '.') + ' Start at ' + t(-5) + ' and jump 2 to the right.”', agree: true,
        hint: 'Picture ' + t(-5) + ' on the number line. Which way is the jump when you add a positive number?', why: 'Adding a positive number is a jump to the right.' },
      { who: who[2], say: '“' + t(-3, '.') + ' You owe $5 and pay back $2, so you still owe $3.”', agree: true,
        hint: 'Owing $5 is a balance of ' + bal(-5, '.') + ' Paying back $2 adds 2 to that balance.', why: 'A balance of ' + bal(-5) + ' with $2 paid in is ' + bal(-3, '.') }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam have it. ' + eq([-5, 2], -3) + ': the jump of 2 goes right, towards zero.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Up and down'], [4, 'Signs'], [10, 'Money and temperature']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Adding an integer is a jump along the number line: the sign of the number tells you which way.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(ex(4, -6)) + '<span>Adding a positive number jumps right. Adding a negative number jumps left.</span></li>' +
    '<li>' + art(ex(-3, -4)) + '<span>Same signs: add the sizes. Different signs: find the difference.</span></li>' +
    '<li>' + art(ex(-9, 12)) + '<span>The longer jump decides the sign: ' + eq([-9, 12], 3) + ' and ' + eq([6, -10], -4, '.') + '</span></li>' +
    '<li>' + art(ex(-7, 7)) + '<span>A number and its opposite add to zero.</span></li></ul>'));
}
