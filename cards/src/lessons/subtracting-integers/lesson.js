// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['difference', 'opposite', 'balance'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const NEG = '−', NB = '\u00a0';
// An integer in a line of text, with a true minus sign, kept on one line with whatever follows it (a unit, a full stop).
const n = v => (v < 0 ? NEG : '') + Math.abs(v);
const t = (v, after) => '<span class="si-nw">' + n(v) + (after || '') + '</span>';
const deg = (v, after) => t(v, NB + '°C' + (after || ''));
const bal = (v, after) => '<span class="si-nw">' + (v < 0 ? NEG : '') + '$' + Math.abs(v) + (after || '') + '</span>';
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
  const row = h('<div class="answer si-blanks">' + html.replace(/\{\}/g, '<input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="6">') + '</div>');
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
  const list = h('<div class="si-pr"></div>');
  const els = rows.map((r, i) => {
    const row = h('<div class="si-prow"><p>' + r.lab + '</p><div class="yn" role="group">' + opts.map(o => '<button type="button" aria-pressed="false">' + o + '</button>').join('') + '</div></div>');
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
  let s = '<line class="si-ax" x1="' + (HX0 - 18) + '" y1="' + HY + '" x2="' + (HX1 + 18) + '" y2="' + HY + '"/>' +
    '<path class="si-ar" d="M' + (HX0 - 11) + ' ' + (HY - 6) + 'L' + (HX0 - 18) + ' ' + HY + 'L' + (HX0 - 11) + ' ' + (HY + 6) + '"/>' +
    '<path class="si-ar" d="M' + (HX1 + 11) + ' ' + (HY - 6) + 'L' + (HX1 + 18) + ' ' + HY + 'L' + (HX1 + 11) + ' ' + (HY + 6) + '"/>';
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
    s += '<g class="si-mk' + (on ? ' on' + (o.cls ? ' ' + o.cls : '') : '') + '"' +
      (live ? ' data-v="' + v + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="Mark ' + (k + 1) + ' of ' + (N + 1) + ', counting from the left end"' : '') + '>' +
      (live ? '<rect class="si-mhit" x="' + (x - w / 2).toFixed(1) + '" y="' + (HY - 30) + '" width="' + w.toFixed(1) + '" height="80"/>' : '') +
      '<line class="si-tk' + (big ? '' : ' s') + '" x1="' + xs + '" y1="' + (HY - tk) + '" x2="' + xs + '" y2="' + (HY + tk) + '"/>' +
      '<path class="si-pin" d="M' + xs + ' ' + (HY + 9) + 'l9 15h-18z"/></g>';
  }
  // A label the picture needs takes the place of a regular label that would touch it. Zero always keeps its label.
  const wide = v => n(v).length * 5 + 5;
  const under = new Set(forced);
  regular.forEach(r => { if (r === 0 || ![...forced].some(f => f !== r && Math.abs(X(f) - X(r)) < wide(f) + wide(r))) under.add(r); });
  const sm = N > 12 ? ' sm' : '';
  under.forEach(v => { s += '<text class="si-lb' + sm + '" x="' + X(v).toFixed(1) + '" y="' + (HY + 48) + '" text-anchor="middle">' + n(v) + '</text>'; });
  arcs.forEach(j => {
    const x1 = X(j.from), x2 = X(j.to), xm = (x1 + x2) / 2, ht = Math.min(26, 12 + Math.abs(x2 - x1) * 0.1) + (j.lvl ? 22 : 0), y0 = HY - 6;
    const dx = x2 - xm, dy = 2 * ht, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, bx = x2 - ux * 11, by = y0 - uy * 11;
    const c = j.me ? ' me' : '', lab = j.lab != null ? j.lab : dirLab(j.to - j.from);
    s += '<path class="si-arc' + c + '" d="M' + x1.toFixed(1) + ' ' + y0 + 'Q' + xm.toFixed(1) + ' ' + (y0 - 2 * ht).toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + '"/>' +
      '<path class="si-hd' + c + '" d="M' + x2.toFixed(1) + ' ' + y0 + 'L' + (bx - uy * 5).toFixed(1) + ' ' + (by + ux * 5).toFixed(1) + 'L' + (bx + uy * 5).toFixed(1) + ' ' + (by - ux * 5).toFixed(1) + 'Z"/>';
    if (lab !== '') s += '<text class="si-jl' + c + '" x="' + xm.toFixed(1) + '" y="' + (y0 - ht - 7).toFixed(1) + '" text-anchor="middle">' + lab + '</text>';
  });
  if (o.start != null) s += '<circle class="si-fx" cx="' + X(o.start).toFixed(1) + '" cy="' + HY + '" r="7"/>';
  (o.pts || []).forEach(p => { s += '<circle class="si-fx' + (p.cls ? ' ' + p.cls : '') + '" cx="' + X(p.v).toFixed(1) + '" cy="' + HY + '" r="7"/>'; });
  const say = arcs.map(j => 'a jump from ' + name(j.from) + ' to ' + name(j.to)).concat((o.pts || []).map(p => 'a point at ' + name(p.v)));
  return '<svg class="si-svg" viewBox="0 0 480 ' + (HY + 58) + '" role="' + (live ? 'group' : 'img') + '" aria-label="Number line from ' + name(o.lo) + ' to ' + name(o.hi) +
    (o.start != null ? ', with a point at ' + name(o.start) : '') + (say.length ? ', and ' + andList(say) : '') + '">' + s + '</svg>';
}
// A still picture, for Why? panels and bridges.
const hopPic = o => '<div class="si-box">' + hopSvg(o, false) + '</div>';
// The number line on a card. With tap: true the student taps the mark where the jump ends
// (or tabs to a mark and presses Enter; the left and right arrow keys then move the end of the jump one mark at a time).
function makeHop(host, o, ctx) {
  o = Object.assign({ sel: null, cls: '' }, o);
  const box = h('<div class="si-box"></div>');
  let locked = !o.tap;
  function draw(focus) {
    box.innerHTML = hopSvg(o, !locked);
    if (focus != null) { const el = box.querySelector('.si-mk[data-v="' + focus + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function pick(v, key) {
    if (locked) return;
    o.sel = v; o.cls = '';
    draw(key ? v : null);
    ctx.touch(true);
  }
  box.addEventListener('click', e => { const el = e.target.closest('.si-mk[data-v]'); if (el) pick(+el.dataset.v, false); });
  box.addEventListener('keydown', e => {
    const el = e.target.closest('.si-mk[data-v]');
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
const whyBox = (pic, width, lines) => '<div class="si-wy"><div class="si-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="si-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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
// A subtraction in a line of text: a negative second number is put in brackets. 4 − (−2)
const sx = (a, b) => n(a) + NB + NEG + NB + (b < 0 ? '(' + n(b) + ')' : n(b));
const dif = (a, b) => mx(sx(a, b));
const seq = (a, b, ans, after) => '<span class="m">' + sx(a, b) + NB + '=' + NB + n(ans) + '</span>' + (after || '');
// An addition, written the same way. 3 + (−7)
const ex = (...v) => v.map((x, i) => i && x < 0 ? '(' + n(x) + ')' : n(x)).join(NB + '+' + NB);
const sum = (...v) => mx(ex(...v));
const eq = (v, ans, after) => '<span class="m">' + ex(...v) + NB + '=' + NB + n(ans) + '</span>' + (after || '');
// The lines used on more than one screen.
const L8 = { lo: -8, hi: 8, lab: 1 }, L12 = { lo: -12, hi: 12, lab: 2 }, LM = { lo: -20, hi: 4, lab: 4 };
const line = (L, more) => Object.assign({}, L, more);
// The difference view: a − b as two points, the first number yellow and the second purple.
// With arrow: true, one arrow runs from the second number to the first, carrying its length and direction.
const two = (a, b, arrow, L) => line(L || L8, { start: a, pts: [{ v: b, cls: 'p2' }], jumps: arrow ? [{ from: b, to: a }] : [] });
const DIST = 'How far apart two things are is a distance. Can a distance be negative?';

// A pattern of subtractions, one under another. rows: [[a, b, answer]]; the last answer is a box when ask is true.
const patRows = (rows, ask) => '<div class="si-pat">' + rows.map((r, i) => mx(sx(r[0], r[1])) + mx('=') +
  (ask && i === rows.length - 1 ? '{}' : mx(n(r[2])))).join('') + '</div>';
const PAT = [[4, 2, 2], [4, 1, 3], [4, 0, 4], [4, -1, 5]];

// Two heights either side of sea level, on a line that is not to scale (the break in the line shows that).
// mode: 'q' (one bracket with a blue ?), 'ans' (the bracket carries the answer) or 'parts' (a bracket on each side of zero).
function gapSvg(lowV, highV, mode) {
  const Y = 52, xl = 70, x0 = 132, xh = 420, by = Y + 44;
  const br = (a, b, y, cls) => '<path class="si-br' + cls + '" d="M' + a + ' ' + (y - 7) + 'V' + y + 'H' + b + 'V' + (y - 7) + '"/>';
  const tx = (x, y, cls, s) => '<text class="' + cls + '" x="' + x + '" y="' + y + '" text-anchor="middle">' + s + '</text>';
  let s = '<line class="si-ax" x1="' + (xl - 40) + '" y1="' + Y + '" x2="' + (xh + 40) + '" y2="' + Y + '"/>' +
    '<path class="si-ar" d="M' + (xl - 33) + ' ' + (Y - 6) + 'L' + (xl - 40) + ' ' + Y + 'L' + (xl - 33) + ' ' + (Y + 6) + '"/>' +
    '<path class="si-ar" d="M' + (xh + 33) + ' ' + (Y - 6) + 'L' + (xh + 40) + ' ' + Y + 'L' + (xh + 33) + ' ' + (Y + 6) + '"/>' +
    '<path class="si-gapm" d="M268 ' + (Y + 9) + 'l8 -18M280 ' + (Y + 9) + 'l8 -18"/>' +
    [xl, x0, xh].map(x => '<line class="si-tk" x1="' + x + '" y1="' + (Y - 10) + '" x2="' + x + '" y2="' + (Y + 10) + '"/>').join('') +
    tx(xl, Y - 20, 'si-cap', 'lake') + tx(x0, Y - 20, 'si-cap', 'sea level') + tx(xh, Y - 20, 'si-cap', 'summit') +
    tx(xl, Y + 30, 'si-lb', n(lowV)) + tx(x0, Y + 30, 'si-lb', '0') + tx(xh, Y + 30, 'si-lb', highV) +
    '<circle class="si-fx" cx="' + xh + '" cy="' + Y + '" r="7"/><circle class="si-fx p2" cx="' + xl + '" cy="' + Y + '" r="7"/>';
  if (mode === 'parts') s += br(xl, x0 - 3, by, '') + br(x0 + 3, xh, by, '') + tx((xl + x0) / 2, by + 20, 'si-lb', -lowV) + tx((x0 + xh) / 2, by + 20, 'si-lb', highV);
  else s += br(xl, xh, by, mode === 'q' ? ' q' : '') + tx((xl + xh) / 2, by + 21, mode === 'q' ? 'si-lb q' : 'si-lb', mode === 'q' ? '?' : (highV - lowV) + ' m');
  return '<svg class="si-svg" viewBox="0 0 480 ' + (by + 30) + '" role="img" aria-label="A line that is not to scale, with the lake at ' + name(lowV) +
    ', sea level at 0 and the summit at ' + highV + (mode === 'ans' ? '. They are ' + (highV - lowV) + ' metres apart' : '') + '">' + s + '</svg>';
}
const gapPic = (lowV, highV, mode) => '<div class="si-box">' + gapSvg(lowV, highV, mode) + '</div>';

const cards = [

/* 1 */ {
  prompt: 'It is ' + deg(3) + ' at sunset. Overnight the temperature drops by ' + deg(5, '.') + ' Tap the temperature at dawn.',
  sub: 'Thermometers, bank accounts and heights below sea level all need subtractions that cross zero.',
  why: () => whyBox(hopPic(line(L8, { start: 3, jumps: [{ from: 3, to: -2 }] })), 26, [
    'A drop in temperature is a jump to the left. Start at 3 and make 5 jumps: ' + seq(3, 5, -2, '.'),
    'Three of the jumps reach zero. The other two go past it, to ' + t(-2, '.')
  ]),
  then: {
    prompt: 'What is the difference between ' + deg(3) + ' and ' + deg(-2, '?'),
    sub: 'It is how far apart the two temperatures are.',
    why: () => whyBox(hopPic(two(3, -2, true)), 26, [
      'From ' + t(-2) + ' up to zero is 2 jumps. From zero up to 3 is 3 more: ' + mx('2 + 3 = 5') + '.',
      'That is the same 5 the temperature dropped. Taking 5 away from 3 gives ' + t(-2, ',') + ' so 3 and ' + t(-2) + ' are 5 apart.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, '<span>Difference:</span>{}<span>°C</span>', ctx, ['Difference in degrees Celsius']);
      return typeCtl(bl, 5, v => {
        if (v === 1) return 'That is the difference between 3 and 2. This temperature is ' + t(-2, ',') + ' on the other side of zero. Count the jumps on the line between ' + t(-2) + ' and 3.';
        if (v === -5) return DIST;
        if (v === 2 || v === 3) return 'That is how far one of the temperatures is from zero. The difference is the whole distance between ' + t(-2) + ' and 3.';
        return 'Count the jumps on the line between ' + t(-2) + ' and 3. You will cross zero on the way.';
      }, () => 'The two temperatures are ' + deg(5) + ' apart: 3 jumps from 3 down to zero, then 2 more down to ' + t(-2, '.'));
    }
  },
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L8, { start: 3, tap: true, showLen: true }), ctx);
    return tapCtl(hop, -2, v => {
      if (v === 2) return 'That mark is 2, which is ' + dif(5, 3) + '. The temperature starts at 3 and drops by 5, so the jump starts at 3 and is 5 long.';
      if (v === 8) return 'That mark is 8, which is ' + sum(3, 5) + '. A drop in temperature is a jump to the left.';
      if (v === -5) return 'That mark is ' + t(-5, '.') + ' The drop is 5 long, but it starts at 3, not at zero.';
      if (v === 3) return 'That is the temperature at sunset. Tap where a drop of 5 ends.';
      if (v > 3) return 'That mark is to the right of 3, which is warmer. A drop in temperature is a jump to the left.';
      return 'Your jump to the left of 3 is ' + (3 - v) + ' long. The temperature drops by 5 degrees.';
    }, () => seq(3, 5, -2, '.') + ' Three of the jumps reach zero and two more go past it.', {
      recap: () => seq(3, 5, -2, ':') + ' it is ' + deg(-2) + ' at dawn.'
    });
  }
},

/* 2 */ {
  prompt: 'Work out ' + dif(-1, 4) + '. Start at ' + t(-1) + ' and jump 4 to the left. Tap where the jump ends.',
  sub: 'This time the arrow does not show its length until you are right.',
  why: () => whyBox(hopPic(line(L8, { start: -1, jumps: [{ from: -1, to: -5 }] })), 26, [
    'The first ' + mx(NEG) + ' belongs to the 1: the start is ' + t(-1, '.') + ' The second ' + mx(NEG) + ' says subtract 4, a jump of 4 to the left.',
    'The start is already left of zero and the jump goes further left: ' + seq(-1, 4, -5, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L8, { start: -1, tap: true }), ctx);
    return tapCtl(hop, -5, v => {
      if (v === 3) return 'That mark is 3, which is ' + sum(-1, 4) + '. Subtracting 4 is a jump to the left.';
      if (v === -3) return 'That mark is ' + t(-3, ',') + ' which is ' + dif(1, 4) + '. This subtraction starts at ' + t(-1, ',') + ' to the left of zero.';
      if (v === 5) return 'That mark is 5, to the right of zero. The jump starts at ' + t(-1) + ' and goes to the left.';
      if (v === -4) return 'That mark is ' + t(-4, '.') + ' The jump is 4 long, but it starts at ' + t(-1, ',') + ' not at zero.';
      if (v === -1) return 'That is the start. Tap where a jump of 4 to the left ends.';
      if (v > -1) return 'That mark is to the right of ' + t(-1, '.') + ' Subtracting 4 is a jump to the left.';
      return 'Your jump to the left is ' + (-1 - v) + ' long. It needs to be 4 long.';
    }, () => seq(-1, 4, -5, '.') + ' The start is left of zero and the jump goes further left.');
  }
},

/* 3 */ {
  prompt: 'A bird is 6 m above sea level. A fish is at ' + t(-3, NB + 'm,') + ' below sea level. How far apart are they?',
  sub: 'Sea level is 0. The bird is the yellow point and the fish is the purple point.',
  why: () => whyBox(hopPic(two(6, -3, true)), 26, [
    'From ' + t(-3) + ' up to sea level is 3 m. From sea level up to the bird is 6 m more: ' + mx('3 + 6 = 9') + '.',
    'A subtraction gives how far it is from the second number to the first: ' + seq(6, -3, 9, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, two(6, -3), ctx);
    const bl = makeBlanks(ctl, '<span>They are</span>{}<span>m apart</span>', ctx, ['Distance apart in metres']);
    return typeCtl(bl, 9, v => {
      if (v === 3) return 'That is ' + dif(6, 3) + ', the gap between 6 and 3. The fish is below sea level, at ' + t(-3, '.') + ' Count the jumps on the line from ' + t(-3) + ' up to 6.';
      if (v === -9) return DIST;
      if (v === 6) return 'That is how far the bird is above sea level. The fish is further down, below sea level.';
      if (v === -3) return 'That is where the fish is. How many jumps is it from the fish up to the bird?';
      return 'Count the jumps on the line from ' + t(-3) + ' up to 6: first up to sea level, then on up to the bird.';
    }, () => 'They are 9 m apart. As a subtraction: ' + seq(6, -3, 9, '.'),
    () => hop.update({ jumps: [{ from: -3, to: 6 }] }));
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Subtracting finds the <b>difference</b>: how far, and which way, to go from the second number to the first.',
  sub: seq(6, -3, 9, ':') + ' from ' + t(-3) + ' to 6 is 9 to the right. ' + seq(0, 3, -3, ':') + ' from 3 to 0 is 3 to the left, so the answer is negative.',
  show(stage) { stage.append(h(hopPic(line(L8, { pts: [{ v: 6 }, { v: -3, cls: 'p2' }, { v: 0 }, { v: 3, cls: 'p2' }], jumps: [{ from: -3, to: 6, lvl: 1 }, { from: 3, to: 0 }] })))); }
},

/* 5 */ {
  prompt: 'Read down the answers. What goes in the last line?',
  sub: 'Each line takes away 1 less than the line above.',
  why: () => whyBox('<div class="si-patbox">' + patRows(PAT, false) + '</div>', 13, [
    'The number taken away goes down by 1 each line: 2, 1, 0, then ' + t(-1, '.'),
    'Each time, the answer goes up by 1: 2, 3, 4, then 5. So ' + dif(4, -1) + ' is more than 4.'
  ]),
  build(stage, ctl, ctx) {
    const bl = makeBlanks(stage, patRows(PAT, true), ctx, ['4 subtract negative 1']);
    return typeCtl(bl, 5, v => {
      if (v === 3) return 'That would make the answers go 2, 3, 4 and then back to 3. Each time the number taken away goes down by 1, what happens to the answer?';
      if (v === 4) return 'That repeats the line above. Taking away ' + t(-1) + ' is not the same as taking away 0: the pattern keeps moving.';
      if (v < 0) return 'Look at the answers so far: 2, 3, 4. They are going up, so the next one is not negative.';
      return 'Read down the answers: 2, 3, 4. What does the pattern do each time the number taken away goes down by 1?';
    }, () => seq(4, -1, 5, '.') + ' The number taken away went down by 1, so the answer went up by 1.');
  }
},

/* 6 */ {
  prompt: 'Work out ' + dif(4, -2) + '.',
  sub: 'How far is it, and which way, from ' + t(-2) + ' (purple) to 4 (yellow)?',
  why: () => whyBox(hopPic(two(4, -2, true)), 26, [
    'From ' + t(-2) + ' up to zero is 2 jumps, and from zero to 4 is 4 more. That is 6 to the right.',
    'It carries on the pattern: ' + seq(4, 0, 4, ',') + ' ' + seq(4, -1, 5, ',') + ' ' + seq(4, -2, 6, '.')
  ]),
  then: {
    prompt: mx('4 + 2') + ' is also 6. So subtracting ' + t(-2) + ' is the same as adding which number?',
    why: () => whyBox(hopPic(line(L8, { start: 4, pts: [{ v: -2, cls: 'p2' }], jumps: [{ from: -2, to: 4 }] })), 26, [
      seq(4, -2, 6) + ' and ' + eq([4, 2], 6, '.') + ' Both give 6.',
      t(-2) + ' and 2 are the same distance from zero, on opposite sides. Subtracting one does the same as adding the other.'
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx(sx(4, -2) + NB + '=' + NB + '4' + NB + '+') + '{}', ctx, ['The number added to 4']);
      return typeCtl(bl, 2, v => {
        if (v === -2) return sum(4, -2) + ' is 2, not 6. Adding ' + t(-2) + ' is a jump to the left. Which number added to 4 gives 6?';
        if (v === 6) return '6 is the answer on both sides. The box is for the number you add to 4 to get there.';
        return 'Both sides must come to 6. Which number added to 4 gives 6?';
      }, () => seq(4, -2, 6) + ' and ' + eq([4, 2], 6, '.') + ' Subtracting ' + t(-2) + ' gives the same answer as adding 2.');
    }
  },
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, two(4, -2), ctx);
    const bl = makeBlanks(ctl, mx(sx(4, -2) + NB + '=') + '{}', ctx, ['4 subtract negative 2']);
    return typeCtl(bl, 6, v => {
      if (v === 2) return 'That is ' + dif(4, 2) + '. Here the number subtracted is ' + t(-2, ',') + ' on the other side of zero. How far is it from ' + t(-2) + ' to 4?';
      if (v === -6) return 'The size is right, but check the sign. Which way do you move to go from ' + t(-2) + ' to 4?';
      if (v === -2) return 'That is the number being subtracted. How far is it from ' + t(-2) + ' to 4?';
      return 'Count the jumps on the line from ' + t(-2) + ' up to 4. You will cross zero on the way.';
    }, () => seq(4, -2, 6, '.') + ' From ' + t(-2) + ' to 4 is 6 to the right.',
    () => hop.update({ jumps: [{ from: -2, to: 4 }] }), {
      hop, recap: () => seq(4, -2, 6)
    });
  }
},

/* 7 */ {
  prompt: 'One number goes in both boxes. Which number is it?',
  sub: 'A subtraction can be checked with an addition. Type in the first box and the second box copies it.',
  why: () => whyBox(hopPic(two(5, -3, true)), 26, [
    'From ' + t(-3) + ' to 5 is 8 to the right, so ' + seq(5, -3, 8, '.'),
    'Check by adding back: ' + sum(8, -3) + ' is a jump of 3 to the left from 8, and it lands on 5.'
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, two(5, -3), ctx);
    const bl = makeBlanks(ctl, '<div class="si-two"><div>{}' + mx('+' + NB + '(' + n(-3) + ')' + NB + '=' + NB + '5') + '</div><div><span>so</span>' +
      mx(sx(5, -3) + NB + '=') + '<span class="si-q" aria-label="the same number">?</span></div></div>', ctx, ['The number that goes in both boxes']);
    const inp = $('input', ctl), mir = $('.si-q', ctl);
    const sync = () => { mir.textContent = inp.value.trim() || '?'; };
    inp.addEventListener('input', sync);
    return typeCtl(bl, 8, v => {
      const test = 'Test it in the first line: ' + eq([v, -3], v - 3, ',') + ' not 5.';
      if (v === 2) return 'That is ' + dif(5, 3) + '. ' + test + ' Adding ' + t(-3) + ' jumps 3 to the left, so the start has to be to the right of 5.';
      if (v === -8) return 'The size is right, but check the sign. ' + test;
      return test + ' Adding ' + t(-3) + ' jumps 3 to the left and has to land on 5. Where must the jump start?';
    }, () => eq([8, -3], 5) + ', so ' + seq(5, -3, 8, '.') + ' The addition checks the subtraction.',
    () => { sync(); hop.update({ jumps: [{ from: -3, to: 5 }] }); }, { solve() { bl.set([8]); sync(); } });
  }
},

/* 8 */ {
  prompt: 'Work out ' + dif(-2, -6) + '.',
  sub: 'Both numbers are negative this time. Go from the second number to the first.',
  why: () => whyBox(hopPic(two(-2, -6, true)), 26, [
    t(-2) + ' is to the right of ' + t(-6, ',') + ' so going from ' + t(-6) + ' to ' + t(-2) + ' is a move of 4 to the right. The answer is positive.',
    'Check with an addition: ' + eq([4, -6], -2, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, two(-2, -6), ctx);
    const bl = makeBlanks(ctl, mx(sx(-2, -6) + NB + '=') + '{}', ctx, ['Negative 2 subtract negative 6']);
    return typeCtl(bl, 4, v => {
      if (v === -8) return 'That is ' + dif(-2, 6) + ', a jump of 6 to the left. The number subtracted here is ' + t(-6, '.') + ' How far is it, and which way, from ' + t(-6) + ' to ' + t(-2, '?');
      if (v === -4) return 'The size is right, but check the sign. Which way do you move to go from ' + t(-6) + ' to ' + t(-2, '?');
      if (v === 8) return 'That adds the sizes. Both points are on the same side of zero, so they are closer together than that.';
      return 'Find ' + t(-6) + ' and ' + t(-2) + ' on the line. How far is it, and which way, from ' + t(-6) + ' to ' + t(-2, '?');
    }, () => seq(-2, -6, 4, '.') + ' From ' + t(-6) + ' to ' + t(-2) + ' is 4 to the right, so the answer is positive.',
    () => hop.update({ jumps: [{ from: -6, to: -2 }] }));
  }
},

/* 9 */ {
  prompt: 'Work out ' + dif(-5, -1) + '.',
  sub: 'Check which way you go from the second number to the first.',
  why: () => whyBox(hopPic(two(-5, -1, true)), 26, [
    t(-5) + ' is to the left of ' + t(-1, ',') + ' so going from ' + t(-1) + ' to ' + t(-5) + ' is a move of 4 to the left. The answer is negative.',
    'Check with an addition: ' + eq([-4, -1], -5, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, two(-5, -1), ctx);
    const bl = makeBlanks(ctl, mx(sx(-5, -1) + NB + '=') + '{}', ctx, ['Negative 5 subtract negative 1']);
    return typeCtl(bl, -4, v => {
      if (v === -6) return 'That is ' + dif(-5, 1) + ', a jump of 1 to the left. The number subtracted here is ' + t(-1, '.') + ' How far is it, and which way, from ' + t(-1) + ' to ' + t(-5, '?');
      if (v === 4) return 'The size is right, but check the sign. Which way do you move to go from ' + t(-1) + ' to ' + t(-5, '?');
      if (v === 6) return 'That adds the sizes. Both points are on the same side of zero, so they are closer together than that.';
      return 'Find ' + t(-1) + ' and ' + t(-5) + ' on the line. How far is it, and which way, from ' + t(-1) + ' to ' + t(-5, '?');
    }, () => seq(-5, -1, -4, '.') + ' From ' + t(-1) + ' to ' + t(-5) + ' is 4 to the left, so the answer is negative.',
    () => hop.update({ jumps: [{ from: -1, to: -5 }] }));
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'Subtracting a number is the same as adding its <b>opposite</b>: <span class="m">' + sx(4, -2) + NB + '=' + NB + '4' + NB + '+' + NB + '2</span>.',
  sub: 'The opposite of ' + t(-2) + ' is 2. From ' + t(-2) + ' to 4 is 6 to the right, and ' + mx('4 + 2') + ' is 6 as well. It works for every integer: <span class="m">' + sx(3, 7) + NB + '=' + NB + ex(3, -7) + '</span>.',
  show(stage) { stage.append(h(hopPic(two(4, -2, true)))); }
},

/* 11 */ {
  prompt: 'Subtracting a number is the same as adding its opposite. Match each subtraction to the addition with the same answer.',
  sub: 'Tap one addition in each row. You do not need to work the answers out.',
  why: () => whyBox(hopPic(line(L8, { start: 3, jumps: [{ from: 3, to: -4 }] })), 26, [
    dif(3, 7) + ' and ' + sum(3, -7) + ' are the same jump: 7 to the left from 3. Both land on ' + t(-4, '.'),
    'The first number never changes: <span class="m">' + sx(3, -7) + NB + '=' + NB + ex(3, 7) + '</span> and <span class="m">' + sx(-3, 7) + NB + '=' + NB + ex(-3, -7) + '</span>.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const first = s => 'Look again at ' + s + '. The first number stays as it is. Change subtract to add, and the second number to its opposite.';
    const pk = makePick(ctl, [
      { lab: dif(3, 7), ans: 2, why: ['Look again at ' + dif(3, 7) + '. Changing subtract to add is half the job: the number being subtracted has to change to its opposite as well.', first(dif(3, 7)), null] },
      { lab: dif(3, -7), ans: 0, why: [null, first(dif(3, -7)), 'Look again at ' + dif(3, -7) + '. Subtracting ' + t(-7) + ' and adding ' + t(-7) + ' go opposite ways. Add the opposite of ' + t(-7) + ' instead.'] },
      { lab: dif(-3, 7), ans: 1, why: ['Look again at ' + dif(-3, 7) + '. The first ' + mx(NEG) + ' is the sign of the 3, so the first number is ' + t(-3) + ' and it stays ' + t(-3, '.') + ' The second ' + mx(NEG) + ' is the operation.', null,
        'Look again at ' + dif(-3, 7) + '. The first number is ' + t(-3, ',') + ' not 3: the ' + mx(NEG) + ' in front belongs to it.'] }
    ], [sum(3, 7), sum(-3, -7), sum(3, -7)], ctx);
    return {
      check() { return pk.judge(); },
      win: () => 'Keep the first number, change subtract to add, and change the second number to its opposite.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 12 */ {
  prompt: 'Work out ' + dif(-3, 7) + '.',
  sub: 'Picture the jump from the point on the line.',
  why: () => whyBox(hopPic(line(L12, { start: -3, jumps: [{ from: -3, to: -10 }] })), 26, [
    'The first ' + mx(NEG) + ' is the sign of the 3: start at ' + t(-3, '.') + ' The second ' + mx(NEG) + ' is the operation: jump 7 to the left.',
    'As an addition: <span class="m">' + sx(-3, 7) + NB + '=' + NB + ex(-3, -7) + '</span>. Same signs, so add the sizes: ' + t(-10, '.')
  ]),
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(L12, { start: -3 }), ctx);
    const bl = makeBlanks(ctl, mx(sx(-3, 7) + NB + '=') + '{}', ctx, ['Negative 3 subtract 7']);
    return typeCtl(bl, -10, v => {
      if (v === 4) return 'That is ' + sum(-3, 7) + ', a jump to the right. Subtracting 7 is a jump of 7 to the left, and it starts at ' + t(-3, '.');
      if (v === -4) return 'That is ' + dif(3, 7) + '. The first number here is ' + t(-3, ':') + ' the ' + mx(NEG) + ' in front of it is its sign.';
      if (v === 10) return 'The size is right, but check the sign. The start is left of zero and the jump goes further left.';
      return 'Start at ' + t(-3) + ' on the line and jump 7 to the left. Where does the jump end?';
    }, () => seq(-3, 7, -10, '.') + ' The first ' + mx(NEG) + ' is the sign of the 3. The second ' + mx(NEG) + ' is the operation: subtract 7.',
    () => hop.update({ jumps: [{ from: -3, to: -10 }] }));
  }
},

/* 13 */ {
  prompt: 'A bank balance is ' + bal(-12, '.') + ' The bank cancels a $5 fee that it charged by mistake. Is the balance better or worse once the fee is cancelled?',
  why: () => whyBox(hopPic(line(LM, { start: -12 })), 26, [
    'The fee moved the balance 5 to the left. Cancelling the fee undoes that, so the balance moves back to the right.',
    'Money is still owed, but less of it. That is better.'
  ]),
  then: {
    prompt: 'The fee went on the account as ' + t(-5, '.') + ' Cancelling it subtracts that ' + t(-5, '.') + ' Work out ' + dif(-12, -5) + '.',
    sub: 'The answer is the new balance in dollars.',
    why: () => whyBox(hopPic(line(LM, { start: -12, jumps: [{ from: -12, to: -7 }] })), 26, [
      'Subtracting ' + t(-5) + ' is the same as adding its opposite: <span class="m">' + sx(-12, -5) + NB + '=' + NB + ex(-12, 5) + '</span>.',
      'A jump of 5 to the right from ' + t(-12) + ' stops at ' + t(-7, '.') + ' The new balance is ' + bal(-7, '.')
    ]),
    build(stage, ctl, ctx, p1) {
      const bl = makeBlanks(ctl, mx(sx(-12, -5) + NB + '=') + '{}', ctx, ['Negative 12 subtract negative 5']);
      return typeCtl(bl, -7, v => {
        if (v === -17) return 'That is ' + dif(-12, 5) + ', which charges the fee a second time. Cancelling a fee makes the balance better. Subtracting ' + t(-5) + ' is the same as adding its opposite.';
        if (v === 7) return 'The size is right, but check the sign. Getting $5 back is not enough to clear a debt of $12.';
        if (v === 17) return 'That adds the sizes. The account owes $12 and gets $5 back. Is it still below zero?';
        if (v === -5) return 'That is the fee. The balance starts at ' + t(-12) + ' and the ' + t(-5) + ' is subtracted from it.';
        return 'Subtracting ' + t(-5) + ' is the same as adding its opposite. Start at ' + t(-12) + ' on the line. Which way is the jump, and how long?';
      }, () => seq(-12, -5, -7, '.') + ' The new balance is ' + bal(-7, ',') + ' which is $5 better than ' + bal(-12, '.'),
      () => p1.hop.update({ jumps: [{ from: -12, to: -7 }] }));
    }
  },
  build(stage, ctl, ctx) {
    const hop = makeHop(stage, line(LM, { start: -12 }), ctx);
    const ch = makeChoices(ctl, ['Better', 'Worse', 'The same'], ctx);
    ch.wrap.classList.add('si-three');
    return pickCtl(ch, 0, [null,
      'The fee made the balance $5 lower. Cancelling the fee undoes that. Which way does the balance move?',
      'A fee changes the balance, so taking the fee away changes it as well. Which way does the balance move?'
    ], () => 'Better. Taking a fee away moves the balance up, towards zero.', {
      hop, recap: () => 'Cancelling the fee makes the balance better.'
    });
  }
},

/* 14 */ {
  prompt: 'Kati Thanda-Lake Eyre is Australia’s lowest point, 15 m below sea level. Mount Kosciuszko is 2228 m above sea level. What is the difference in height?',
  sub: 'Heights from Geoscience Australia. The picture is not to scale.',
  why: () => whyBox(gapPic(-15, 2228, 'parts'), 26, [
    'From ' + t(-15) + ' up to sea level is 15 m. From sea level up to the summit is 2228 m more.',
    '<span class="m">' + sx(2228, -15) + NB + '=' + NB + '2228' + NB + '+' + NB + '15' + NB + '=' + NB + '2243</span>, so the difference is 2243 m.'
  ]),
  build(stage, ctl, ctx) {
    const box = h(gapPic(-15, 2228, 'q'));
    stage.append(box);
    const bl = makeBlanks(ctl, '<span>Difference:</span>{}<span>m</span>', ctx, ['Difference in height in metres']);
    return typeCtl(bl, 2243, v => {
      if (v === 2213) return 'That is ' + dif(2228, 15) + ', as if the lake were 15 m above sea level. It is below sea level, at ' + t(-15, '.') + ' Go from ' + t(-15) + ' up to sea level, then on up to the summit.';
      if (v === -2243) return DIST;
      if (v === 2228) return 'That is the height of the summit above sea level. The lake is below sea level, so the difference is more than that.';
      return 'Go from ' + t(-15) + ' up to sea level, then from sea level up to 2228. How far is that altogether?';
    }, () => seq(2228, -15, 2243, '.') + ' The lake is below sea level, so the difference is more than the height of the mountain.',
    () => { box.innerHTML = gapSvg(-15, 2228, 'ans'); });
  }
},

/* 15 */ {
  prompt: 'Sort each subtraction by the sign of its answer.',
  sub: 'You do not need to work the answers out.',
  why: () => whyBox(hopPic(two(-2, -9, true, L12)), 26, [
    'Go from the second number to the first. In ' + dif(-2, -9) + ' that is from ' + t(-9) + ' to ' + t(-2, ',') + ' a move to the right, so the answer is positive. So is ' + dif(2, -9) + ': from ' + t(-9) + ' to 2.',
    dif(2, 9) + ' goes from 9 to 2 and ' + dif(-9, 2) + ' goes from 2 to ' + t(-9, '.') + ' Both moves are to the left, so both answers are negative.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const pk = makePick(ctl, [
      { lab: dif(2, 9), ans: 1, why: ['Look again at ' + dif(2, 9) + '. Start at 2 and jump 9 to the left. Is that jump long enough to get past zero?', null] },
      { lab: dif(-2, -9), ans: 0, why: [null, 'Look again at ' + dif(-2, -9) + '. Two negative numbers do not always give a negative answer. Which way do you move to go from the second number, ' + t(-9, ',') + ' to the first, ' + t(-2, '?')] },
      { lab: dif(-9, 2), ans: 1, why: ['Look again at ' + dif(-9, 2) + '. It starts to the left of zero. Which way does subtracting 2 jump?', null] },
      { lab: dif(2, -9), ans: 0, why: [null, 'Look again at ' + dif(2, -9) + '. Subtracting ' + t(-9) + ' is the same as adding its opposite. Which way is that jump from 2?'] }
    ], ['Positive', 'Negative'], ctx);
    return {
      check() { return pk.judge(); },
      win: () => 'Go from the second number to the first. A move to the right gives a positive answer and a move to the left gives a negative one.',
      won() { pk.won(); },
      solve() { pk.solve(); }
    };
  }
},

/* 16 */ {
  prompt: 'What is ' + dif(5, -3) + '? Three students explain. Agree or disagree with each one.',
  why: () => whyBox(hopPic(two(5, -3, true)), 26, [
    'From ' + t(-3) + ' to 5 is 8 to the right, so ' + seq(5, -3, 8, '.'),
    'As an addition: <span class="m">' + sx(5, -3) + NB + '=' + NB + ex(5, 3) + '</span>. Ava’s 2 is the answer to ' + dif(5, 3) + ', a different subtraction.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“2. It is 5 take away 3.”', agree: false,
        hint: 'The number being subtracted is ' + t(-3, ',') + ' not 3. Is taking away ' + t(-3) + ' the same as taking away 3?', why: '5 take away 3 is ' + dif(5, 3) + '. The second number here is ' + t(-3, '.') },
      { who: who[1], say: '“8. From ' + t(-3) + ' up to 5 is 8 jumps.”', agree: true,
        hint: 'Picture ' + t(-3) + ' and 5 on a number line. How far is it from the second number to the first?', why: 'Subtracting finds the difference: from ' + t(-3) + ' to 5 is 8 to the right.' },
      { who: who[2], say: '“8. Taking away a debt of $3 is like gaining $3.”', agree: true,
        hint: 'A debt of $3 is ' + t(-3, '.') + ' If the debt is taken away, are you better off or worse off?', why: 'Subtracting ' + t(-3) + ' is the same as adding 3.' }
    ], ctx);
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Ben and Cam have it. ' + seq(5, -3, 8, ':') + ' subtracting ' + t(-3) + ' is the same as adding 3.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Take away, and difference'], [4, 'Subtracting a negative'], [10, 'All mixed up']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'Subtracting finds the difference between two numbers: how far, and which way, from the second to the first.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  const art = s => '<span class="art"><span class="m">' + s + '</span></span>';
  stage.replaceChildren(h('<ul class="recap">' +
    '<li>' + art(sx(6, -3)) + '<span>Subtracting finds the difference between two points: from ' + t(-3) + ' to 6 is 9 to the right.</span></li>' +
    '<li>' + art(sx(5, -3)) + '<span>A subtraction can be checked with an addition: ' + seq(5, -3, 8) + ' because ' + eq([8, -3], 5, '.') + '</span></li>' +
    '<li>' + art(sx(4, -2)) + '<span>Subtracting a negative number is adding its opposite: <span class="m">' + sx(4, -2) + NB + '=' + NB + ex(4, 2) + '</span>.</span></li>' +
    '<li>' + art(sx(-3, 7)) + '<span>The first ' + mx(NEG) + ' in ' + dif(-3, 7) + ' is a sign. The second is an operation.</span></li></ul>'));
}
