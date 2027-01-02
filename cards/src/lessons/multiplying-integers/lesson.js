// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['product', 'sign', 'integer'];
// The order each card shows its choices in (card number, b for part 2; choices numbered from 0 as written below).
const CHOICE_ORDER = {"16": [1, 0, 2]};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NEG = '−', NB = '\u00a0';
// An integer in a line of text, with a true minus sign, kept on one line with whatever follows it (a unit, a full stop).
const n = v => (v < 0 ? NEG : '') + Math.abs(v);
const t = (v, after) => '<span class="mi-nw">' + n(v) + (after || '') + '</span>';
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
  const row = h('<div class="answer mi-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="4">') + '</div>');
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
const INT = 'Type an integer, using digits. Put a − (or a hyphen) in front of a negative number.';

// One choice per row: use it to sort items into groups. rows: [{ lab, ans, why: [feedback for each wrong option] }]
function makePick(host, rows, opts, ctx) {
  const pick = rows.map(() => null);
  let locked = false;
  const list = h('<div class="mi-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="mi-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
      return rows[wrong[0]].why[pick[wrong[0]]] + (wrong.length > 1 ? ' Then check the other highlighted row' + (wrong.length > 2 ? 's' : '') + ' the same way.' : '');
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
  let s = '<line class="mi-ax" x1="' + (HX0 - 18) + '" y1="' + HY + '" x2="' + (HX1 + 18) + '" y2="' + HY + '"/>' +
    '<path class="mi-ar" d="M' + (HX0 - 11) + ' ' + (HY - 6) + 'L' + (HX0 - 18) + ' ' + HY + 'L' + (HX0 - 11) + ' ' + (HY + 6) + '"/>' +
    '<path class="mi-ar" d="M' + (HX1 + 11) + ' ' + (HY - 6) + 'L' + (HX1 + 18) + ' ' + HY + 'L' + (HX1 + 11) + ' ' + (HY + 6) + '"/>';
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
    s += '<g class="mi-mk' + (on ? ' on' + (o.cls ? ' ' + o.cls : '') : '') + '"' +
      (live ? ' data-v="' + v + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Mark ' + (k + 1) + ' of ' + (N + 1) + ', counting from the left end"' : '') + '>' +
      (live ? '<rect class="mi-mhit" x="' + (x - w / 2).toFixed(1) + '" y="' + (HY - 30) + '" width="' + w.toFixed(1) + '" height="80"/>' : '') +
      '<line class="mi-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (HY - tk) + '" x2="' + xs + '" y2="' + (HY + tk) + '"/>' +
      '<path class="mi-pin" d="M' + xs + ' ' + (HY + 9) + 'l9 15h-18z"/></g>';
  }
  // A label the picture needs takes the place of a regular label that would touch it. Zero always keeps its label.
  const wide = v => n(v).length * 5 + 5;
  const under = new Set(forced);
  regular.forEach(r => { if (r === 0 || ![...forced].some(f => f !== r && Math.abs(X(f) - X(r)) < wide(f) + wide(r))) under.add(r); });
  const sm = N > 12 ? ' sm' : '';
  under.forEach(v => { s += '<text class="mi-lb' + sm + '" x="' + X(v).toFixed(1) + '" y="' + (HY + 48) + '" text-anchor="middle">' + n(v) + '</text>'; });
  arcs.forEach(j => {
    const x1 = X(j.from), x2 = X(j.to), xm = (x1 + x2) / 2, ht = Math.min(26, 12 + Math.abs(x2 - x1) * 0.1) + (j.lvl ? 22 : 0), y0 = HY - 6;
    const dx = x2 - xm, dy = 2 * ht, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, bx = x2 - ux * 11, by = y0 - uy * 11;
    const c = j.me ? ' me' : '', lab = j.lab != null ? j.lab : n(j.to - j.from);
    s += '<path class="mi-arc' + c + '" d="M' + x1.toFixed(1) + ' ' + y0 + 'Q' + xm.toFixed(1) + ' ' + (y0 - 2 * ht).toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + '"/>' +
      '<path class="mi-hd' + c + '" d="M' + x2.toFixed(1) + ' ' + y0 + 'L' + (bx - uy * 5).toFixed(1) + ' ' + (by + ux * 5).toFixed(1) + 'L' + (bx + uy * 5).toFixed(1) + ' ' + (by - ux * 5).toFixed(1) + 'Z"/>';
    if (lab !== '') s += '<text class="mi-jl' + c + '" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + lab + '</text>';
  });
  if (o.start != null) s += '<circle class="mi-fx" cx="' + X(o.start).toFixed(1) + '" cy="' + HY + '" r="7"/>';
  (o.pts || []).forEach(p => { s += '<circle class="mi-fx' + (p.cls ? ' ' + p.cls : '') + '" cx="' + X(p.v).toFixed(1) + '" cy="' + HY + '" r="7"/>'; });
  const say = arcs.map(j => 'a jump from ' + name(j.from) + ' to ' + name(j.to)).concat((o.pts || []).map(p => 'a point at ' + name(p.v)));
  return '<svg class="mi-svg" viewBox="0 0 480 ' + (HY + 58) + '" role="' + (live ? 'group' : 'img') + '" aria-label="Number line from ' + name(o.lo) + ' to ' + name(o.hi) +
    (o.start != null ? ', with a point at ' + name(o.start) : '') + (say.length ? ', and ' + andList(say) : '') + '">' + s + '</svg>';
}
// A still picture, for Why? panels and bridges.
const hopPic = o => '<div class="mi-box">' + hopSvg(o, false) + '</div>';
// The number line on a card. With tap: true the student taps the mark where the jump ends
// (or tabs to a mark and presses Enter; the left and right arrow keys then move the end of the jump one mark at a time).
function makeHop(host, o, ctx) {
  o = Object.assign({ sel: null, cls: '' }, o);
  const box = h('<div class="mi-box"></div>');
  let locked = !o.tap;
  function draw(focus) {
    box.innerHTML = hopSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.mi-mk[data-v="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function pick(v, key) {
    if (locked) return;
    o.sel = v; o.cls = '';
    draw(key ? v : null);
    ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.mi-mk[data-v]'); if (el) pick(+el.dataset.v, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.mi-mk[data-v]');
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
const whyBox = (pic, width, lines) => '<div class="mi-wy"><div class="mi-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="mi-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- pattern table ---------- */
// Products of one number, one under another, with the first number going down by 1 each line: 3 × (−4), 2 × (−4), 1 × (−4) and so on.
// The step between one answer and the next is written at the side, between the two lines.
// m: the number multiplied each time; ks: the first number on each line; ask: the first number of the line whose answer is a box
// (its step is left out until the card is answered).
function patHTML(m, ks, ask) {
  const step = '+ ' + Math.abs(m);
  return '<table class="mi-pat"' + (ask == null ? ' role="img" aria-label="' + ks.map(k => name(k) + ' times ' + name(m) + ' is ' + name(k * m)).join('. ') + '. Each answer is ' + Math.abs(m) + ' more than the one before."' : '') + '>' +
    ks.map((k, i) => '<tr><td class="e"><span class="m">' + prx(k, m) + '</span></td><td><span class="m">=</span></td><td class="a">' + (k === ask ? '{}' : '<span class="m">' + n(k * m) + '</span>') + '</td>' +
      '<td class="st">' + (i && k !== ask ? '<span>' + step + '</span>' : '') + '</td></tr>').join('') + '</table>';
}
const patPic = (m, ks) => '<div class="mi-patbox">' + patHTML(m, ks) + '</div>';

/* ---------- a power as a chain of products ---------- */
// (−2)³ one factor at a time: −2, then × (−2) = 4, then × (−2) = −8. Each box is a known number (yellow); the power is written under it.
function chainPic(b, e) {
  let s = '', v = 1;
  for (let k = 1; k <= e; k++) {
    v *= b;
    s += (k > 1 ? '<span class="mi-cx">× ' + br(b) + '</span>' : '') + '<span class="mi-cd"><b>' + n(v) + '</b><small>' + (k > 1 ? br(b) + '<sup>' + k + '</sup>' : '') + '</small></span>';
  }
  return '<div class="mi-chain" role="img" aria-label="' + name(b) + ' multiplied by itself, one factor at a time: ' + Array.from({ length: e }, (_, k) => name(Math.pow(b, k + 1))).join(', ') + '">' + s + '</div>';
}

/* ---------- cards ---------- */
// A product, a division and a power in a line of text. A negative number is put in brackets, except at the start of a division.
const br = v => v < 0 ? '(' + n(v) + ')' : n(v);
const prx = (a, b) => br(a) + NB + '×' + NB + br(b);
const pr = (a, b) => mx(prx(a, b));
const peq = (a, b, after) => '<span class="m">' + prx(a, b) + NB + '=' + NB + n(a * b) + '</span>' + (after || '');
const dvx = (a, b) => n(a) + NB + '÷' + NB + br(b);
const dv = (a, b) => mx(dvx(a, b));
const deq = (a, b, after) => '<span class="m">' + dvx(a, b) + NB + '=' + NB + n(a / b) + '</span>' + (after || '');
const pwx = (b, e) => br(b) + '<sup>' + e + '</sup>';
const pw = (b, e) => mx(pwx(b, e));
const ex = (...v) => v.map((x, i) => i && x < 0 ? '(' + n(x) + ')' : n(x)).join(NB + '+' + NB);
const sum = (...v) => mx(ex(...v));
const reps = (b, k) => Array(k).fill(br(b)).join(NB + '×' + NB);
// k equal jumps of m, starting from 0.
const jumps = (k, m) => Array.from({ length: k }, (_, i) => ({ from: i * m, to: (i + 1) * m }));
const WORD = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six' };
// The lines used on more than one screen.
const L8 = { lo: -8, hi: 8, lab: 1 }, L12 = { lo: -12, hi: 12, lab: 2 }, DIVE = { lo: -20, hi: 4, lab: 2 }, L22 = { lo: -22, hi: 2, lab: 2 };
const line = (L, more) => Object.assign({}, L, more);
const SIGN = 'The size is right, but check the sign.';
const PAT5 = [3, 2, 1, 0, -1], PAT6 = [1, 0, -1, -2], PAT6B = [1, 0, -1, -2, -3];
// Marks two typed integers. want: the two answers; plan(v): feedback for a planned pair, or ''; each(i, x): feedback for box i holding x.
function twoCtl(bl, want, plan, each, win, won) {
  return {
    check() {
      const v = bl.vals(), bad = [0, 1].filter(i => v[i] !== want[i]);
      if (!bad.length) return true;
      bl.mark('bad', bad);
      if (isNaN(v[0]) || isNaN(v[1])) return INT;
      return plan(v) || each(bad[0], v[bad[0]]) + (bad.length > 1 ? ' Then check the other box the same way.' : '');
    },
    win,
    won() { bl.mark('good'); bl.lock(); if (won) won(); },
    solve() { bl.set(want); }
  };
}

const cards = [

/* 1 */ {
  prompt: 'A diver starts at the surface and goes down 3 m every minute. Where is the diver after 4 minutes?',
  sub: 'The surface is 0, and below the surface is negative. The line shows the first minute: one jump of ' + t(-3, '.') + ' Divers, lifts and bank balances all repeat a change like this.',
  why: () => whyBox(hopPic(line(DIVE, { start: 0, jumps: jumps(4, -3) })), 26, [
    'Each minute is a jump of 3 to the left. Four minutes is four equal jumps from 0.',
    mx(ex(-3, -3, -3, -3) + NB + '=' + NB + n(-12)) + ', so ' + peq(4, -3, '.') + ' The diver is 12 m below the surface.'
  ]),
  then: {
    prompt: 'Where is the diver after 6 minutes?',
    why: () => whyBox(hopPic(line(DIVE, { start: 0, jumps: jumps(6, -3) })), 26, [
      'Six minutes is six equal jumps of 3 to the left of zero.',
      mx('6 × 3 = 18') + ', and every jump goes left, so ' + peq(6, -3, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx(prx(6, -3) + NB + '=') + '{}<span>m</span>', ctx, ['6 times negative 3']);
      return typeCtl(bl, -18, v => {
        if (v === 18) return SIGN + ' The diver keeps going down, to the left of zero.';
        if (v === -9) return 'That adds the sizes, 6 and 3. ' + pr(6, -3) + ' is six equal jumps of 3 to the left, not one jump.';
        if (v === 3) return 'That is ' + sum(6, -3) + '. Multiplying by 6 means six equal jumps of ' + t(-3, ',') + ' starting from 0.';
        if (v === -12) return 'That is where the diver was after 4 minutes. This question asks about 6 minutes.';
        if (v < 0 && v % 3 === 0 && v >= -30) return 'That is where the diver is after ' + (-v / 3) + ' minute' + (v === -3 ? '' : 's') + '. Count 6 jumps of 3 to the left.';
        return 'Carry on from ' + t(-12, ':') + ' the diver goes down 3 m in each extra minute. Or make six jumps of 3 to the left from 0.';
      }, () => peq(6, -3, '.') + ' Six jumps of 3 to the left: the diver is 18 m below the surface.',
      () => p1.hop.update({ jumps: jumps(6, -3) }));
    }
  },
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(DIVE, { start: 0, jumps: jumps(1, -3) }), ctx);
    const bl = makeBlanks(ctl, mx(prx(4, -3) + NB + '=') + '{}<span>m</span>', ctx, ['4 times negative 3']);
    return typeCtl(bl, -12, v => {
      if (v === 12) return SIGN + ' The diver goes down, and below the surface is to the left of zero.';
      if (v === -7) return 'That adds the sizes, 4 and 3. ' + pr(4, -3) + ' is four equal jumps of 3 to the left: ' + mx(ex(-3, -3, -3, -3)) + '.';
      if (v === 1) return 'That is ' + sum(4, -3) + '. Multiplying by 4 means four equal jumps of ' + t(-3, ',') + ' starting from 0.';
      if (v === 7) return 'That is ' + mx('4 + 3') + '. Multiplying by 4 means four equal jumps of ' + t(-3, ',') + ' starting from 0.';
      if (v === -3) return 'That is where the diver is after 1 minute. Make four jumps of 3 to the left.';
      if (v < 0 && v % 3 === 0 && v >= -30) return 'That is where the diver is after ' + (-v / 3) + ' minutes. Count 4 jumps of 3 to the left.';
      return 'Start at 0 and make four jumps of 3 to the left. Where does the fourth jump end?';
    }, () => peq(4, -3, '.') + ' Four jumps of 3 to the left: the diver is 12 m below the surface.',
    () => hop.update({ jumps: jumps(4, -3) }), {
      hop,
      recap: () => 'After 4 minutes: ' + peq(4, -3) + ', so the diver is 12 m below the surface.'
    });
  }
},

/* 2 */ {
  prompt: 'Work out ' + pr(5, -2) + '.',
  sub: 'Think of five equal jumps of ' + t(-2, ',') + ' starting from 0.',
  why: () => whyBox(hopPic(line(L12, { start: 0, jumps: jumps(5, -2) })), 26, [
    pr(5, -2) + ' is five jumps of 2 to the left of zero: ' + mx(ex(-2, -2, -2, -2, -2)) + '.',
    mx('5 × 2 = 10') + ', and every jump goes left, so ' + peq(5, -2, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: 0 }), ctx);
    const bl = makeBlanks(ctl, mx(prx(5, -2) + NB + '=') + '{}', ctx, ['5 times negative 2']);
    return typeCtl(bl, -10, v => {
      if (v === 10) return SIGN + ' Each of the five jumps goes to the left of zero. Which side does the last one land on?';
      if (v === 3) return 'That is ' + sum(5, -2) + ', one jump of 2 to the left of 5. ' + pr(5, -2) + ' is five jumps of 2 to the left of 0.';
      if (v === -7) return 'That adds the sizes, 5 and 2. ' + pr(5, -2) + ' is five equal jumps of 2 to the left, not one jump.';
      if (v === 7) return 'That is ' + mx('5 + 2') + '. ' + pr(5, -2) + ' is five equal jumps of 2 to the left of 0.';
      if (v < 0 && v % 2 === 0 && v >= -20) return 'That is ' + (-v / 2) + ' jump' + (v === -2 ? '' : 's') + ' of 2 to the left. Make five jumps.';
      return 'Start at 0 and make five jumps of 2 to the left. Where does the fifth jump end?';
    }, () => peq(5, -2, '.') + ' Five jumps of 2 to the left of zero.',
    () => hop.update({ jumps: jumps(5, -2) }));
  }
},

/* 3 */ {
  prompt: 'Now the numbers are the other way around. Work out ' + pr(-2, 5) + '.',
  sub: 'Multiplying two numbers in either order gives the same product: ' + mx('3 × 4 = 4 × 3') + '.',
  why: () => whyBox(hopPic(line(L12, { start: 0, jumps: jumps(5, -2) })), 26, [
    'The order does not matter when you multiply, so ' + pr(-2, 5) + ' is the same as ' + pr(5, -2) + '.',
    'That is five jumps of 2 to the left of zero: ' + peq(-2, 5, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, mx(prx(-2, 5) + NB + '=') + '{}', ctx, ['Negative 2 times 5']);
    return typeCtl(bl, -10, v => {
      if (v === 10) return SIGN + ' Swap the order: ' + pr(5, -2) + ' is five jumps of 2 to the left of zero.';
      if (v === 3) return 'That is ' + sum(-2, 5) + '. This is a multiplication: swap the order and think of five jumps of ' + t(-2, '.');
      if (v === -7 || v === 7) return 'That adds the sizes, 2 and 5. This is a multiplication: swap the order and think of five jumps of ' + t(-2, '.');
      return 'Multiplying in either order gives the same product. Swap the order and think of five jumps of 2 to the left of zero.';
    }, () => peq(-2, 5, '.') + ' The order does not matter, so this is ' + pr(5, -2) + ' again.',
    () => { stage.hidden = false; stage.append(h(hopPic(line(L12, { start: 0, jumps: jumps(5, -2) })))); });
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'A positive number times a negative number is <b>negative</b>: equal jumps to the left of zero.',
  sub: peq(5, -2) + ' and ' + peq(-2, 5, '.') + ' The <b>product</b> is the answer to a multiplication, and the order of the two numbers does not change it.',
  show(stage) { stage.append(h(hopPic(line(L12, { start: 0, jumps: jumps(5, -2) })))); }
},

/* 5 */ {
  prompt: 'Read down the answers. What goes in the last line?',
  sub: 'The first integer goes down by 1 each line, and each answer is 4 more than the one before.',
  why: () => whyBox(patPic(-4, PAT5), 13, [
    'Each line has one fewer jump of ' + t(-4, ',') + ' so the answer goes up by 4: ' + t(-12, ',') + ' ' + t(-8, ',') + ' ' + t(-4, ',') + ' 0.',
    'The pattern does not stop at zero. One more step up is 4, so ' + peq(-1, -4, '.')
  ]),
  build(stage, ctl, ctx) {
    const bl = makeBlanks(stage, patHTML(-4, PAT5, -1), ctx, ['Negative 1 times negative 4']);
    return typeCtl(bl, 4, v => {
      if (v === -4) return 'That would make the answers go ' + t(-12, ',') + ' ' + t(-8, ',') + ' ' + t(-4, ',') + ' 0 and then back down to ' + t(-4, '.') + ' The answers are going up each line. What comes after 0?';
      if (v === 0) return 'That repeats the line above. ' + pr(-1, -4) + ' is not the same as ' + pr(0, -4) + ': the pattern keeps moving.';
      if (v === -16) return 'That goes down from ' + t(-12, '.') + ' Read down the answers: they go up each line, and the last line comes after 0.';
      if (v === -5 || v === 5 || v === 3 || v === -3) return 'That adds or subtracts the two numbers. Follow the pattern in the answers: what do they go up by each line?';
      return 'Read down the answers: ' + t(-12, ',') + ' ' + t(-8, ',') + ' ' + t(-4, ',') + ' 0. What do they go up by each line? Take one more step.';
    }, () => peq(-1, -4, '.') + ' The answers go up by 4 each line, so the line after 0 is 4.',
    () => { stage.replaceChildren(h(patPic(-4, PAT5))); });
  }
},

/* 6 */ {
  prompt: 'Carry the pattern on. What is ' + pr(-2, -4) + '?',
  why: () => whyBox(patPic(-4, PAT6), 13, [
    'The answers go up by 4 each line: ' + t(-4, ',') + ' 0, 4, and then 8.',
    peq(-2, -4, '.') + ' A negative times a negative has come out positive.'
  ]),
  then: {
    prompt: 'One more line. What is ' + pr(-3, -4) + '?',
    why: () => whyBox(patPic(-4, PAT6B), 13, [
      'One more step of 4 after 8 is 12, so ' + peq(-3, -4, '.'),
      'The size is ' + mx('3 × 4 = 12') + ', and the pattern makes the sign positive.'
    ]),
    build(stage, ctl, ctx) {
      stage.replaceChildren();
      const bl = makeBlanks(stage, patHTML(-4, PAT6B, -3), ctx, ['Negative 3 times negative 4']);
      return typeCtl(bl, 12, v => {
        if (v === -12) return SIGN + ' The line above is 8, and the answers go up each line. Can the next one be below zero?';
        if (v === -7 || v === 7 || v === 1 || v === -1) return 'That adds or subtracts the two numbers. Follow the pattern in the answers: what do they go up by each line?';
        if (v === 8) return 'That repeats the line above. The pattern keeps moving.';
        if (v === 4) return 'That goes back down. The answers go up each line.';
        return 'Read down the answers: ' + t(-4, ',') + ' 0, 4, 8. What do they go up by each line? Take one more step.';
      }, () => peq(-3, -4, '.') + ' The size is 3 × 4, and the sign is positive.',
      () => { stage.replaceChildren(h(patPic(-4, PAT6B))); });
    }
  },
  build(stage, ctl, ctx) {
    const bl = makeBlanks(stage, patHTML(-4, PAT6, -2), ctx, ['Negative 2 times negative 4']);
    return typeCtl(bl, 8, v => {
      if (v === -8) return SIGN + ' The line above is 4, and the answers go up each line. Can the next one be below zero?';
      if (v === -6 || v === 6 || v === 2 || v === -2) return 'That adds or subtracts the two numbers. Follow the pattern in the answers: what do they go up by each line?';
      if (v === 4) return 'That repeats the line above. The pattern keeps moving.';
      if (v === 0) return 'That goes back down. The answers go up each line.';
      return 'Read down the answers: ' + t(-4, ',') + ' 0, 4. What do they go up by each line? Take one more step.';
    }, () => peq(-2, -4, '.') + ' The answers went up by 4 again.',
    () => { stage.replaceChildren(h(patPic(-4, PAT6))); }, {
      recap: () => 'The pattern gives ' + peq(-2, -4, '.')
    });
  }
},

/* 7 */ {
  prompt: 'Work out ' + pr(-6, -5) + '.',
  why: () => whyBox(patPic(-5, [1, 0, -1, -2]), 13, [
    'The same pattern with ' + t(-5, ':') + ' the answers go up by 5 each line, through 0 and on to 5, 10, 15, 20, 25, 30.',
    'The size is ' + mx('6 × 5 = 30') + ', and a negative times a negative is positive: ' + peq(-6, -5, '.')
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, mx(prx(-6, -5) + NB + '=') + '{}', ctx, ['Negative 6 times negative 5']);
    return typeCtl(bl, 30, v => {
      if (v === -30) return SIGN + ' Negatives do not always stay negative. Think of the pattern: ' + peq(1, -5, ',') + ' ' + peq(0, -5, ',') + ' and the answers keep going up by 5.';
      if (v === -11) return 'That adds ' + t(-6) + ' and ' + t(-5, '.') + ' This is a multiplication: find the size first, then use the pattern to decide the sign.';
      if (v === 11) return 'That adds the sizes, 6 and 5. This is a multiplication: the size of the product is 6 times 5.';
      if (v === -1 || v === 1) return 'That subtracts. This is a multiplication: the size of the product is 6 times 5.';
      return 'Find the size first: 6 times 5. Then decide the sign from the pattern: after ' + peq(0, -5, ',') + ' do the answers go up or down?';
    }, () => peq(-6, -5, '.') + ' The size is 6 × 5, and a negative times a negative is positive.',
    () => { stage.hidden = false; stage.append(h(patPic(-5, [1, 0, -1, -2]))); });
  }
},

/* 8 */ {
  prompt: 'Sort each product by its sign.',
  sub: 'You do not need the size of the product, only whether it is positive or negative.',
  why: () => whyBox('<div class="mi-eqs">' + [[3, 7], [-3, -7], [-3, 7], [3, -7]].map(p => '<p>' + peq(p[0], p[1]) + '</p>').join('') + '</div>', 11, [
    pr(-3, 7) + ' and ' + pr(3, -7) + ' are equal jumps to the left of zero, so they are negative.',
    pr(-3, -7) + ' follows the pattern past zero, so it is positive, like ' + pr(3, 7) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const pk = makePick(ctl, [
      { lab: pr(-3, 7), ans: 1, why: ['Look at ' + pr(-3, 7) + '. It is the same as ' + pr(7, -3) + ': seven jumps of 3 to the left of zero. Which side of zero do they land on?', null] },
      { lab: pr(-3, -7), ans: 0, why: [null, 'Look at ' + pr(-3, -7) + '. Think of the pattern: ' + peq(1, -7, ',') + ' ' + peq(0, -7, ',') + ' and the answers keep going up. Which side of zero is the next one?'] },
      { lab: pr(3, -7), ans: 1, why: ['Look at ' + pr(3, -7) + '. It is three jumps of 7 to the left of zero. Which side of zero do they land on?', null] },
      { lab: pr(3, 7), ans: 0, why: [null, 'Look at ' + pr(3, 7) + '. Neither number is negative: it is three jumps of 7 to the right of zero.'] }
    ], ['Positive', 'Negative'], ctx);
    return {
      check() { return pk.judge(); },
      win: () => 'One negative number makes the product negative: ' + peq(-3, 7) + ' and ' + peq(3, -7, '.') + ' Two negatives, or none, make it positive.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* bridge */ {
  bridge: true,
  prompt: '<b>Same signs</b> give a positive product. <b>Different signs</b> give a negative product.',
  sub: 'The <b>sign</b> of a number says whether it is positive or negative. Find the size of the product first, then use the two signs to decide its sign.',
  show(stage) {
    stage.append(h('<div class="mi-rule"><div><p class="mi-rh">Same signs</p><p>' + peq(3, 7) + '</p><p>' + peq(-3, -7) + '</p></div>' +
      '<div><p class="mi-rh">Different signs</p><p>' + peq(-3, 7) + '</p><p>' + peq(3, -7) + '</p></div></div>'));
  }
},

/* 10 */ {
  prompt: peq(-4, 5, ',') + ' so what is ' + dv(-20, 5) + '?',
  sub: 'Dividing undoes multiplying. The line shows 0 and ' + t(-20, '.'),
  why: () => whyBox(hopPic(line(L22, { start: 0, jumps: jumps(5, -4) })), 26, [
    'Five equal jumps from 0 reach ' + t(-20, ',') + ' and each jump is ' + t(-4, '.'),
    peq(-4, 5, ',') + ' so ' + deq(-20, 5, '.') + ' With 4 the product would be 20, not ' + t(-20, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L22, { start: 0, pts: [{ v: -20, cls: 'p2' }] }), ctx);
    const bl = makeBlanks(ctl, mx(dvx(-20, 5) + NB + '=') + '{}', ctx, ['Negative 20 divided by 5']);
    return typeCtl(bl, -4, v => {
      if (v === 4) return SIGN + ' Test it by multiplying: ' + peq(4, 5, ',') + ' not ' + t(-20, '.') + ' Which number times 5 gives ' + t(-20, '?');
      if (v === -100 || v === 100) return 'That multiplies 20 by 5. Dividing asks: which number times 5 gives ' + t(-20, '?') + ' The first part of the question tells you.';
      if (v === -15 || v === -25) return 'That adds or subtracts 5. Dividing asks: which number times 5 gives ' + t(-20, '?');
      if (v === 5) return 'That is the number you are dividing by. Which number times 5 gives ' + t(-20, '?');
      return 'Test it by multiplying: ' + mx(prx(v, 5) + NB + '=' + NB + n(v * 5)) + ', not ' + t(-20, '.') + ' Which number times 5 gives ' + t(-20, '?');
    }, () => deq(-20, 5, ',') + ' because ' + peq(-4, 5, '.'),
    () => hop.update({ pts: [], jumps: jumps(5, -4) }));
  }
},

/* 11 */ {
  prompt: 'Work out ' + dv(-20, -4) + '.',
  sub: 'Which number times ' + t(-4) + ' gives ' + t(-20, '?'),
  why: () => whyBox('<div class="mi-eqs"><p>' + peq(5, -4) + '</p><p>' + deq(-20, -4) + '</p></div>', 11, [
    'Five jumps of ' + t(-4) + ' reach ' + t(-20, ':') + ' ' + peq(5, -4, ',') + ' so ' + deq(-20, -4, '.'),
    t(-5) + ' does not work, because ' + peq(-5, -4, ',') + ' which is positive.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, mx(dvx(-20, -4) + NB + '=') + '{}', ctx, ['Negative 20 divided by negative 4']);
    return typeCtl(bl, 5, v => {
      if (v === -5) return SIGN + ' Test it by multiplying: ' + peq(-5, -4, ',') + ' not ' + t(-20, '.') + ' Which number times ' + t(-4) + ' gives ' + t(-20, '?');
      if (v === 80 || v === -80) return 'That multiplies 20 by 4. Dividing asks: which number times ' + t(-4) + ' gives ' + t(-20, '?');
      if (v === -24 || v === -16 || v === 16 || v === 24) return 'That adds or subtracts. Dividing asks: which number times ' + t(-4) + ' gives ' + t(-20, '?');
      if (Math.abs(v) <= 30) return 'Test it by multiplying: ' + peq(v, -4, ',') + ' not ' + t(-20, '.') + ' Which number times ' + t(-4) + ' gives ' + t(-20, '?');
      return 'Dividing undoes multiplying. Which number times ' + t(-4) + ' gives ' + t(-20, '?');
    }, () => deq(-20, -4, ',') + ' because ' + peq(5, -4, '.') + ' Same signs give a positive answer.',
    () => { stage.hidden = false; stage.append(h('<div class="mi-eqs big"><p>' + peq(5, -4) + '</p><p>' + deq(-20, -4) + '</p></div>')); });
  }
},

/* 12 */ {
  prompt: 'Think about ' + dv(36, -9) + '. What is the sign of the answer?',
  why: () => whyBox('<div class="mi-eqs"><p>' + mx('? × ' + br(-9) + ' = 36') + '</p></div>', 9, [
    'The answer times ' + t(-9) + ' has to give 36, which is positive.',
    'A positive number times ' + t(-9) + ' would be negative, so the answer is negative. Different signs give a negative answer in division too.'
  ]),
  then: {
    prompt: 'The answer is negative. Now work out ' + dv(36, -9) + '.',
    why: () => whyBox('<div class="mi-eqs"><p>' + peq(-4, -9) + '</p><p>' + deq(36, -9) + '</p></div>', 11, [
      'The size is ' + mx('36 ÷ 9 = 4') + ', and the signs are different, so the answer is ' + t(-4, '.'),
      'Check by multiplying: ' + peq(-4, -9, '.')
    ]),
    build(stage, ctl, ctx) {
      const bl = makeBlanks(ctl, mx(dvx(36, -9) + NB + '=') + '{}', ctx, ['36 divided by negative 9']);
      return typeCtl(bl, -4, v => {
        if (v === 4) return 'Part 1 showed that the answer is negative. Test your number: ' + peq(4, -9, ',') + ' not 36.';
        if (v === 27 || v === -27 || v === 45 || v === -45) return 'That adds or subtracts 9. Dividing asks: which number times ' + t(-9) + ' gives 36?';
        if (v === -324 || v === 324) return 'That multiplies 36 by 9. Dividing asks: which number times ' + t(-9) + ' gives 36?';
        if (v < 0 && v >= -12) return 'The sign is right. Check the size: ' + peq(v, -9, ',') + ' not 36.';
        return 'Find the size first: how many 9s make 36? Then give the answer the sign from part 1.';
      }, () => deq(36, -9, ',') + ' because ' + peq(-4, -9, '.'),
      () => { stage.hidden = false; stage.append(h('<div class="mi-eqs big"><p>' + peq(-4, -9) + '</p><p>' + deq(36, -9) + '</p></div>')); });
    }
  },
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['Negative', 'Positive'], ctx);
    ch.wrap.classList.add('mi-two');
    return pickCtl(ch, 0, [null,
      'Test it by multiplying. A positive answer times ' + t(-9) + ' would give a negative number, but 36 is positive.'
    ], () => 'Negative. The answer times ' + t(-9) + ' has to give 36, and only a negative number times ' + t(-9) + ' is positive.', {
      recap: () => 'The answer to ' + dv(36, -9) + ' is negative.'
    });
  }
},

/* 13 */ {
  prompt: 'Work out ' + dv(-42, -6) + '.',
  why: () => whyBox('<div class="mi-eqs"><p>' + peq(7, -6) + '</p><p>' + deq(-42, -6) + '</p></div>', 11, [
    'The size is ' + mx('42 ÷ 6 = 7') + '. The signs are the same, so the answer is positive.',
    'Check by multiplying: ' + peq(7, -6, '.') + ' With ' + t(-7) + ' the product would be 42.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, mx(dvx(-42, -6) + NB + '=') + '{}', ctx, ['Negative 42 divided by negative 6']);
    return typeCtl(bl, 7, v => {
      if (v === -7) return SIGN + ' Test it by multiplying: ' + peq(-7, -6, ',') + ' not ' + t(-42, '.');
      if (v === -36) return 'That is ' + mx(n(-42) + NB + NEG + NB + br(-6)) + ', a subtraction. Dividing asks: which number times ' + t(-6) + ' gives ' + t(-42, '?');
      if (v === -48) return 'That is ' + sum(-42, -6) + ', an addition. Dividing asks: which number times ' + t(-6) + ' gives ' + t(-42, '?');
      if (v === 252 || v === -252) return 'That multiplies 42 by 6. Dividing asks: which number times ' + t(-6) + ' gives ' + t(-42, '?');
      if (v > 0 && v <= 12) return 'The sign is right. Check the size: ' + peq(v, -6, ',') + ' not ' + t(-42, '.');
      return 'Find the size first: how many 6s make 42? Then use the two signs to decide the sign of the answer.';
    }, () => deq(-42, -6, ',') + ' because ' + peq(7, -6, '.') + ' Same signs give a positive answer.',
    () => { stage.hidden = false; stage.append(h('<div class="mi-eqs big"><p>' + peq(7, -6) + '</p><p>' + deq(-42, -6) + '</p></div>')); });
  }
},

/* 14 */ {
  prompt: 'Work out ' + pw(-1, 4) + ' and ' + pw(-1, 5) + '.',
  sub: pw(-1, 4) + ' means ' + mx(reps(-1, 4)) + ': four lots of ' + t(-1) + ' multiplied.',
  why: () => whyBox(chainPic(-1, 5), 20, [
    'Each time you multiply by ' + t(-1, ',') + ' the sign changes: ' + t(-1, ',') + ' 1, ' + t(-1, ',') + ' 1, ' + t(-1, '.'),
    'An even number of negative factors gives a positive product, so ' + mx(pwx(-1, 4) + ' = 1') + '. An odd number gives a negative product, so ' + mx(pwx(-1, 5) + ' = ' + n(-1)) + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, mx(pwx(-1, 4) + NB + '=') + '{}' + mx(pwx(-1, 5) + NB + '=') + '{}', ctx, ['Negative 1 to the power 4', 'Negative 1 to the power 5']);
    const pairs = 'Multiply two at a time: ' + peq(-1, -1, ',') + ' then multiply that by the next ' + t(-1, '.');
    return twoCtl(bl, [1, -1], v => {
      if (v[0] === -4 && v[1] === -5) return 'Those are ' + pr(-1, 4) + ' and ' + pr(-1, 5) + '. The index is not a multiplier: it counts how many lots of ' + t(-1) + ' are multiplied. ' + pairs;
      if (v[0] === 1 && v[1] === 1) return 'The first one is right. ' + pw(-1, 5) + ' has one more ' + t(-1) + ' multiplied in. What does multiplying by ' + t(-1) + ' do to the sign?';
      if (v[0] === -1 && v[1] === -1) return 'The second one is right. For ' + pw(-1, 4) + ', pair up the four factors: each pair is ' + peq(-1, -1, '.');
      if (v[0] === -1 && v[1] === 1) return 'Those two are the wrong way around. ' + pairs;
      if (v[0] === 4 && v[1] === 5) return 'Those are the indices. The index counts how many lots of ' + t(-1) + ' are multiplied. ' + pairs;
      return '';
    }, (i, x) => (i === 0 ? pw(-1, 4) + ' is four' : pw(-1, 5) + ' is five') + ' lots of ' + t(-1) + ' multiplied. ' + pairs,
    () => mx(pwx(-1, 4) + ' = 1') + ' and ' + mx(pwx(-1, 5) + ' = ' + n(-1)) + '. Four negative factors pair up; five leave one over.',
    () => { stage.hidden = false; stage.append(h(chainPic(-1, 5))); });
  }
},

/* 15 */ {
  prompt: 'Work out ' + pw(-2, 3) + ' and ' + pw(-3, 2) + '.',
  why: () => whyBox('<div class="mi-two-chains">' + chainPic(-2, 3) + chainPic(-3, 2) + '</div>', 14, [
    mx(pwx(-2, 3) + ' = ' + reps(-2, 3)) + '. ' + peq(-2, -2, ',') + ' and ' + peq(4, -2, '.') + ' Three negative factors: negative.',
    mx(pwx(-3, 2) + ' = ' + prx(-3, -3) + ' = 9') + '. Two negative factors: positive.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const bl = makeBlanks(ctl, mx(pwx(-2, 3) + NB + '=') + '{}' + mx(pwx(-3, 2) + NB + '=') + '{}', ctx, ['Negative 2 to the power 3', 'Negative 3 to the power 2']);
    return twoCtl(bl, [-8, 9], v => {
      if (v[0] === 9 && v[1] === -8) return 'Those two answers are in the wrong boxes. ' + pw(-2, 3) + ' is three lots of ' + t(-2) + ' multiplied, and ' + pw(-3, 2) + ' is two lots of ' + t(-3) + ' multiplied.';
      if (v[0] === -6 && v[1] === -6) return 'Those are ' + pr(-2, 3) + ' and ' + pr(-3, 2) + '. The index is not a multiplier: ' + pw(-2, 3) + ' is three lots of ' + t(-2) + ' multiplied, ' + mx(reps(-2, 3)) + '.';
      if (v[0] === 8 && v[1] === -9) return 'Check both signs. Count the negative factors: ' + pw(-2, 3) + ' has three and ' + pw(-3, 2) + ' has two. Each pair of negatives makes a positive.';
      if (v[0] === 8 && v[1] === 9) return 'The second one is right. Check the sign of the first: ' + pw(-2, 3) + ' has three negative factors: two of them make a positive pair, and one is left over.';
      if (v[0] === -8 && v[1] === -9) return 'The first one is right. Check the sign of the second: ' + pw(-3, 2) + ' is ' + pr(-3, -3) + ': two negative factors.';
      return '';
    }, (i, x) => {
      const b = i ? -3 : -2, e = i ? 2 : 3;
      if (x === b * e) return 'That is ' + pr(b, e) + '. The index is not a multiplier: ' + pw(b, e) + ' is ' + WORD[e] + ' lots of ' + t(b) + ' multiplied, ' + mx(reps(b, e)) + '.';
      if (x === -(b * e)) return 'That is ' + mx(-b + ' × ' + e) + '. The index is not a multiplier: ' + pw(b, e) + ' is ' + WORD[e] + ' lots of ' + t(b) + ' multiplied, ' + mx(reps(b, e)) + '.';
      if (x === Math.pow(e, -b) || x === -Math.pow(e, -b)) return 'That swaps the two numbers. ' + pw(b, e) + ' is ' + WORD[e] + ' lots of ' + t(b) + ' multiplied, ' + mx(reps(b, e)) + '.';
      return pw(b, e) + ' is ' + WORD[e] + ' lots of ' + t(b) + ' multiplied: ' + mx(reps(b, e)) + '. Multiply two of them first, and watch the sign.';
    },
    () => mx(pwx(-2, 3) + ' = ' + n(-8)) + ' and ' + mx(pwx(-3, 2) + ' = 9') + '. Three negative factors give a negative product; two give a positive one.',
    () => { stage.hidden = false; stage.append(h('<div class="mi-two-chains">' + chainPic(-2, 3) + chainPic(-3, 2) + '</div>')); });
  }
},

/* 16 */ {
  prompt: 'Leo says ' + mx(ex(-3, -4) + NB + '=' + NB + '7') + ', “because two negatives make a positive”. What would you tell him?',
  why: () => whyBox(hopPic(line(L8, { start: -3, jumps: [{ from: -3, to: -7 }] })), 26, [
    'Adding ' + t(-4) + ' is a jump of 4 to the left of ' + t(-3, ',') + ' so ' + mx(ex(-3, -4) + NB + '=' + NB + n(-7)) + '.',
    'The sign rule is for multiplying and dividing: ' + peq(-3, -4, ',') + ' but the sum of two negative numbers is negative.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L8, { start: -3 }), ctx);
    const ch = makeChoices(ctl, [
      'That rule is for multiplying and dividing. Adding ' + t(-3) + ' and ' + t(-4) + ' gives ' + t(-7, '.'),
      'Leo is correct.',
      'The answer is ' + t(-1, '.')
    ], ctx);
    ch.wrap.classList.add('mi-leo');
    return pickCtl(ch, 0, [null,
      'This is an addition. Start at ' + t(-3) + ' on the line: adding ' + t(-4) + ' is a jump of 4 to the left. Can that land on 7?',
      t(-1) + ' is ' + sum(3, -4) + '. This sum starts at ' + t(-3, ',') + ' to the left of zero, and the jump goes further left.'
    ], () => mx(ex(-3, -4) + NB + '=' + NB + n(-7)) + '. “Two negatives make a positive” is a rule for multiplying and dividing, not for adding.', {
      won() { ch.mark(0, 'good'); ch.lock(); hop.update({ jumps: [{ from: -3, to: -7 }] }); }
    });
  }
},

/* 17 */ {
  prompt: '“What is ' + pr(-5, -2) + '?” Agree or disagree with each student.',
  why: () => whyBox(patPic(-2, [1, 0, -1, -2]), 13, [
    'Ben’s pattern goes up by 2 each line: ' + t(-2, ',') + ' 0, 2, 4, and on to 10 at ' + pr(-5, -2) + '.',
    'Cam uses the rule the pattern gives: the signs are the same, so the product is positive. The size is ' + mx('5 × 2 = 10') + '.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“' + t(-10, '.') + ' Negatives stay negative.”', agree: false,
        hint: 'Carry the pattern ' + peq(1, -2, ',') + ' ' + peq(0, -2) + ' on for one more line. Does the answer go back below zero?', why: 'Two negative numbers stay negative when you add them, not when you multiply them. ' + pr(-5, -2) + ' is positive.' },
      { who: who[1], say: '“10. Follow the pattern: ' + peq(1, -2, ',') + ' ' + peq(0, -2, ',') + ' ' + peq(-1, -2, ',') + ' and keep going.”', agree: true,
        hint: 'Check Ben’s pattern: what do the answers go up by each line? Carry it on to ' + pr(-5, -2) + '.', why: 'The answers go up by 2 each line: 2, 4, 6, 8, and 10 at ' + pr(-5, -2) + '.' },
      { who: who[2], say: '“10. The signs are the same, so the product is positive.”', agree: true,
        hint: 'Both numbers are negative. What does the sign rule say about a product of two numbers with the same sign?', why: 'Same signs give a positive product, and the size is ' + mx('5 × 2 = 10') + '.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam are right: ' + peq(-5, -2, '.') + ' Ava’s rule belongs to adding, not multiplying.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Repeated jumps'], [4, 'Follow the pattern'], [9, 'Dividing'], [13, 'Lots of signs']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'When you multiply or divide two integers, find the size, then use the two signs to decide the sign.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(prx(5, -2)) + '<span>Positive × negative is negative: repeated jumps to the left. ' + peq(5, -2, '.') + '</span></li>' +
    '<li>' + art(prx(-6, -5)) + '<span>Negative × negative is positive: the pattern forces it. ' + peq(-6, -5, '.') + '</span></li>' +
    '<li>' + art(dvx(-20, -4)) + '<span>Division follows the same sign rule, because it undoes multiplication: ' + deq(-20, -4, '.') + '</span></li>' +
    '<li>' + art(ex(-3, -4)) + '<span>The sign rule is for × and ÷ only, not for + and −: ' + mx(ex(-3, -4) + NB + '=' + NB + n(-7)) + '.</span></li></ul>'));
}
