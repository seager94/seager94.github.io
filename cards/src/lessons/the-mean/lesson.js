// Maths words a student can tap for a definition (from cards/src/glossary.json).
const TERMS = ['mean', 'data set', 'median'];

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const mx = s => '<span class="m">' + s + '</span>';
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const asc = a => a.slice().sort((x, y) => x - y);

// stats(values) (from median-mode-and-range): the measures of a list of numbers.
// Returns { n, sorted, min, max, median, modes, range, mean }. modes is a list: empty when there are two or more
// different values and each appears the same number of times (no mode), one value for one mode, more for a tie.
function stats(values) {
  const s = asc(values), n = s.length;
  if (!n) return { n: 0, sorted: s, min: NaN, max: NaN, median: NaN, modes: [], range: NaN, mean: NaN };
  const count = {};
  s.forEach(v => { count[v] = (count[v] || 0) + 1; });
  const kinds = [...new Set(s)], top = Math.max(...kinds.map(v => count[v]));
  return {
    n, sorted: s, min: s[0], max: s[n - 1],
    median: n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2,
    modes: kinds.length > 1 && kinds.every(v => count[v] === top) ? [] : kinds.filter(v => count[v] === top),
    range: s[n - 1] - s[0],
    mean: s.reduce((t, v) => t + v, 0) / n
  };
}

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

// One typed number, 0 or more. A decimal is read as a number, so 4.5 gets its own feedback. unit is printed after the box.
function makeAnswer(host, label, ctx, pre, unit) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="mn-box">' + (pre ? '<span class="m">' + pre + '</span>' : '') +
    '<input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="6">' + (unit ? '<span class="mn-unit">' + unit + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim().replace(/^\$\s*/, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const DIGITS = 'Type a number using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="mn-wy"><div class="mn-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="mn-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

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

/* ---------- number cards (cardsPic from median-mode-and-range) ---------- */
// What is printed on one card: the value, with a dollar sign for money. null is the unknown, a blue ?.
const cardIn = (v, o) => v === null ? '?' : (o && o.money ? '$' : '') + v;
// A still row of number cards, as HTML (for a card that only shows a list, a Why? panel or a bridge).
// o: { k: the number of cards crossed off at each end, hi: { index: 'good' | 'ring' } (a card to pick out),
//      money: true (values are whole dollars), cap: a line under the row (what the values are, with their unit),
//      say: a description for a screen reader }
function cardsPic(values, o) {
  o = o || {};
  const n = values.length, k = o.k || 0;
  const say = o.say || 'A row of number cards: ' + values.map(v => v === null ? 'a missing value' : cardIn(v, o)).join(', ') + (k ? '. ' + plural(k, 'card') + ' crossed off at each end' : '');
  return '<div class="mn-cw"><div class="mn-cards" role="img" aria-label="' + say + '">' + values.map((v, i) =>
    '<span class="mn-card' + (v === null ? ' q' : '') + (i < k || i >= n - k ? ' x' : '') + (o.hi && o.hi[i] ? ' ' + o.hi[i] : '') + '">' + cardIn(v, o) + '</span>').join('') + '</div>' +
    (o.cap ? '<p class="mn-cap">' + o.cap + '</p>' : '') + '</div>';
}


/* ---------- dot plots ---------- */
// dotSvg(o): a dot plot as an SVG string, drawn from a list of values: one dot for each value, stacked above a
// number line that shows every whole number from o.min to o.max.
// o: { values, min, max, W: the width of one column in drawing units (default 36; one unit is one px on a 390 px
//      phone when the plot is 358 units wide or less; on a wider screen the stage draws it 1.3 times as big), cap: the tallest stack to leave room for (default: the tallest
//      there is), cls: 'k' yellow (default, known data), 'b' blue (the student's own dots) or 'v' purple (a second
//      data set), label: the title under the number line (the variable, with its unit),
//      median: a value: a marker under the number line, labelled "median 15" (it may be halfway between two numbers),
//      mean: a value: the same marker, labelled "mean 6" (added in the-mean; give one or the other),
//      range: true: a bracket over the dots from the smallest value to the largest, labelled "range 9",
//      room: { median: true, range: true } leaves the space for a marker or bracket that is added later,
//      hot: [values] whose stacks are outlined (a mode), say: a description for a screen reader }
function dotSvg(o) {
  const min = o.min, max = o.max, n = max - min + 1, W = o.W || 36, r = Math.min(8, W / 2 - 3), pitch = 2 * r + 2;
  const vals = asc(o.values || []), count = {}, room = o.room || {};
  vals.forEach(v => { count[v] = (count[v] || 0) + 1; });
  const cap = o.cap || Math.max(1, ...Object.keys(count).map(v => count[v]));
  const top = o.range || room.range ? 30 : 6, y0 = top + cap * pitch + 3, width = n * W, X = v => (v - min + 0.5) * W;
  const mk = o.mean !== undefined ? ['mean', o.mean] : o.median !== undefined ? ['median', o.median] : null;
  const marker = !!mk || room.median || room.mean;
  const H = y0 + 26 + (marker ? 32 : 0) + (o.label ? 20 : 0);
  const say = o.say || 'A dot plot' + (o.label ? ' of ' + o.label.toLowerCase() : '') + ' on a number line from ' + min + ' to ' + max + (vals.length ? '. The values are ' + vals.join(', ') : ', with no dots yet');
  let s = '<svg class="mn-plot" viewBox="0 0 ' + width + ' ' + H + '" style="max-width:calc(' + (width / 15).toFixed(2) + 'rem * var(--mn-z, 1))" role="img" aria-label="' + say + '">';
  s += '<line class="mn-ax" x1="2" y1="' + y0 + '" x2="' + (width - 2) + '" y2="' + y0 + '"/>';
  for (let v = min; v <= max; v++) s += '<line class="mn-tk" x1="' + X(v) + '" y1="' + y0 + '" x2="' + X(v) + '" y2="' + (y0 + 5) + '"/><text class="mn-n" x="' + X(v) + '" y="' + (y0 + 21) + '">' + v + '</text>';
  Object.keys(count).forEach(v => {
    for (let j = 0; j < count[v]; j++) s += '<circle class="mn-d ' + (o.cls || 'k') + (o.hot && o.hot.includes(+v) ? ' hot' : '') + '" cx="' + X(+v) + '" cy="' + (y0 - 2 - r - j * pitch) + '" r="' + r + '"/>';
  });
  if (o.range && vals.length) {
    const a = X(vals[0]), b = X(vals[vals.length - 1]), tx = Math.max(34, Math.min(width - 34, (a + b) / 2));
    s += '<path class="mn-br" d="M' + a + ' 29V22H' + b + 'V29"/><text class="mn-t" x="' + tx + '" y="16">range ' + (vals[vals.length - 1] - vals[0]) + '</text>';
  }
  if (mk) {
    const x = X(mk[1]), tx = Math.max(40, Math.min(width - 40, x));
    s += '<path class="mn-mk" d="M' + x + ' ' + (y0 + 27) + 'l-6 9h12z"/><text class="mn-t" x="' + tx + '" y="' + (y0 + 52) + '">' + mk[0] + ' ' + mk[1] + '</text>';
  }
  if (o.label) s += '<text class="mn-ti" x="' + width / 2 + '" y="' + (H - 5) + '">' + o.label + '</text>';
  return s + '</svg>';
}

// makeDotPlot(host, o, ctx): a dot plot on the card. o is as for dotSvg, with:
//   build: true: the student makes the data set. Under each number are a + button (add a dot) and a − button
//          (take one away), each one column wide: keep W at 35 or more so they are at least 32 px wide on a phone.
//          The student's dots are blue. A line under the plot lists their values. most: the most dots allowed
//          (default 8), cap: the most in one stack (default 5),
//   name: a heading over the plot, second: { values, name, cls } a second plot on the same scale underneath.
// Returns { values(): the values in order, set(values), show(more): redraw with more options (a median marker or
//           a range bracket once the card is answered; second: {...} is merged into the second plot's options),
//           mark('bad' | 'good' | ''), lock() }.
function makeDotPlot(host, o, ctx) {
  const n = o.max - o.min + 1, W = o.W || 36;
  let vals = asc(o.values || []), more = {}, locked = false;
  const most = o.most || 8, cap = o.build ? o.cap || 5 : o.cap;
  const wrap = h('<div class="mn-dp' + (o.second ? ' two' : '') + '" style="max-width:calc(' + (n * W / 15).toFixed(2) + 'rem * var(--mn-z, 1))"></div>');
  const pic = h('<div class="mn-pics"></div>');
  wrap.append(pic);
  let pm = null, read = null;
  if (o.build) {
    pm = h('<div class="mn-pm" style="grid-template-columns:repeat(' + n + ',1fr)"></div>');
    ['+', '−'].forEach((sign, row) => {
      for (let v = o.min; v <= o.max; v++) {
        const b = h('<button type="button" aria-label="' + (row ? 'Take away a dot at ' : 'Add a dot at ') + v + '">' + sign + '</button>');
        b.onclick = () => {
          if (locked) return;
          if (!row) { if (vals.length >= most || vals.filter(x => x === v).length >= cap) return; vals.push(v); }
          else { const i = vals.indexOf(v); if (i < 0) return; vals.splice(i, 1); }
          vals = asc(vals); wrap.classList.remove('bad', 'good');
          draw(); ctx.touch(vals.length > 0);
        };
        pm.append(b);
      }
    });
    read = h('<p class="mn-cap" aria-live="polite"></p>');
    wrap.append(pm, read);
  }
  function draw() {
    const one = Object.assign({}, o, more, { values: vals, cap, cls: o.build ? 'b' : o.cls, second: null });
    let html = (o.name ? '<p class="mn-name">' + o.name + '</p>' : '') + dotSvg(one);
    if (o.second) html += '<p class="mn-name">' + o.second.name + '</p>' + dotSvg(Object.assign({}, one, { label: o.label, cls: 'v', say: null }, o.second, more.second || {}));
    pic.innerHTML = html;
    if (pm) {
      [...pm.children].forEach((b, i) => {
        const v = o.min + i % n, c = vals.filter(x => x === v).length;
        b.disabled = locked || (i < n ? vals.length >= most || c >= cap : c === 0);
      });
      read.textContent = vals.length ? 'Your values: ' + vals.join(', ') : 'No values yet.';
    }
  }
  host.append(wrap);
  draw();
  return {
    values: () => vals.slice(),
    set(v) { vals = asc(v); draw(); if (ctx) ctx.touch(vals.length > 0); },
    show(m) { more = Object.assign({}, more, m); draw(); },
    mark(c) { wrap.classList.remove('bad', 'good'); if (c) wrap.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

/* ---------- levelling stacks ---------- */
// The blocks of one stack: c whole blocks, with a part block on top when part (a fraction of a block) is given.
const stackIn = (c, part) => (part ? '<span class="mn-blk part" style="height:calc(var(--mn-b) * ' + part + ')"></span>' : '') + '<span class="mn-blk"></span>'.repeat(c);
// levelPic(counts, o): a still picture of stacks of blocks, as HTML (a Why? panel, a bridge, a card that only shows them).
// o: { names: a name under each stack, part: a fraction of a block on top of every stack (0.5 is half a block),
//      hi: the number of a stack to outline (0 is the first), tall: the height in blocks to leave room for,
//      cap: a line under the picture, say: a description for a screen reader }
function levelPic(counts, o) {
  o = o || {};
  const tall = o.tall || Math.max(1, ...counts) + (o.part ? 1 : 0);
  const say = o.say || 'Stacks of blocks: ' + counts.map((c, i) => (o.names ? o.names[i] + ': ' : '') + (o.part ? c + o.part : c)).join(', ');
  return '<div class="mn-lw"><div class="mn-lv" role="img" aria-label="' + say + '" style="--mn-tall:' + tall + '">' + counts.map((c, i) =>
    '<span class="mn-st' + (o.hi === i ? ' ring' : '') + '"><span class="mn-col">' + stackIn(c, o.part) + '</span><span class="mn-ct">' + (o.part ? c + o.part : c) + '</span>' +
    (o.names ? '<span class="mn-nm">' + o.names[i] + '</span>' : '') + '</span>').join('') + '</div>' + (o.cap ? '<p class="mn-cap">' + o.cap + '</p>' : '') + '</div>';
}

// makeLevel(host, values, ctx, o): one stack of blocks for each value, with the number of blocks under it. The student
// taps a stack and then another stack to move one block from the first to the second, until the stacks are level.
// When the total does not share into whole blocks, the stacks can only get to within one block of each other; a
// button then cuts up the spare blocks, and every stack shows the same whole blocks with a part block on top
// (the numbers under the stacks are hidden then, so the picture does not give the decimal away).
// o: { names: a name under each stack, cut: true (the cut button may appear), ready(api): true when there is
//      something to check (leave it out when the stacks are only a tool beside a typed answer), cap: a line under
//      the stacks, tall: the height in blocks to leave room for, and the most one stack can hold (default: the
//      tallest stack) }
// Returns { counts(), level(): true when every stack is the same (whole blocks, or after the cut), isCut(),
//           moved(), set(counts, cut): put the stacks in this state, cut(on): allow the cut button,
//           showPart(): print the decimal under each stack after a cut, mark('bad' | 'good' | ''), lock() }.
function makeLevel(host, values, ctx, o) {
  o = o || {};
  const n = values.length, total = values.reduce((t, v) => t + v, 0), rem = total % n;
  let counts = values.slice(), sel = -1, cut = false, cutOn = !!o.cut, locked = false, moved = false, nums = false, ready = o.ready || null, cls = '';
  const tall = o.tall || Math.max(...values);
  const wrap = h('<div class="mn-lw"></div>');
  const row = h('<div class="mn-lv" role="group" aria-label="' + (o.say || 'Stacks of blocks, one for each value') + '" style="--mn-tall:' + tall + '"></div>');
  const cutBtn = h('<button type="button" class="mn-cb">Cut up the spare blocks and share them</button>');
  const cap = h('<p class="mn-cap"></p>');
  wrap.append(row, cutBtn, cap);
  host.append(wrap);
  const near = () => Math.max(...counts) - Math.min(...counts) <= 1;
  function draw(focus) {
    row.replaceChildren(...counts.map((c, i) => {
      const b = h('<button type="button" class="mn-st' + (i === sel ? ' sel' : '') + (cls ? ' ' + cls : '') + '" aria-pressed="' + (i === sel) + '" aria-label="' + (o.names ? o.names[i] + ': ' : 'Stack ' + (i + 1) + ': ') +
        (cut ? c + ' blocks and part of a block' : plural(c, 'block')) + '"><span class="mn-col">' + stackIn(c, cut ? rem / n : 0) + '</span><span class="mn-ct">' + (cut ? (nums ? total / n : '&nbsp;') : c) + '</span>' +
        (o.names ? '<span class="mn-nm">' + o.names[i] + '</span>' : '') + '</button>');
      if (locked || cut) b.disabled = true;
      b.onclick = () => tap(i);
      return b;
    }));
    cutBtn.hidden = !(cutOn && !cut && !locked && rem !== 0 && near());
    cap.innerHTML = [o.cap, !locked && !cut ? 'Tap a stack, then tap another stack to move a block onto it.' : ''].filter(Boolean).join(' ');
    cap.hidden = !cap.innerHTML;
    if (focus !== undefined && row.children[focus] && !row.children[focus].disabled) row.children[focus].focus({ preventScroll: true });
  }
  function changed(focus) { cls = ''; draw(focus); if (ready && ctx) ctx.touch(ready(api)); }
  function tap(i) {
    if (locked || cut) return;
    if (sel < 0) { if (counts[i] > 0) { sel = i; cls = ''; draw(i); } return; }
    if (sel === i) { sel = -1; draw(i); return; }
    if (counts[i] >= tall) { sel = -1; draw(i); return; }       // no room: the stack is as tall as the picture allows
    counts[sel]--; counts[i]++; sel = -1; moved = true;
    changed(i);
  }
  cutBtn.onclick = () => { if (locked || cut || !near()) return; counts = counts.map(() => Math.floor(total / n)); cut = true; sel = -1; moved = true; changed(); };
  const api = {
    counts: () => counts.slice(), level: () => cut || counts.every(c => c === counts[0]), isCut: () => cut, moved: () => moved,
    set(c, isCut) { counts = c.slice(); cut = !!isCut; sel = -1; moved = true; changed(); },
    cut(on) { cutOn = on; draw(); }, setReady(f) { ready = f; }, showPart() { nums = true; draw(); },
    mark(c) { cls = c || ''; draw(); },
    lock() { locked = true; sel = -1; draw(); }
  };
  draw();
  return api;
}

/* ---------- the balance line ---------- */
// balSvg(o): a number line drawn as a plank with a dot for each value, resting on a pivot, as an SVG string.
// o: { values, min, max, W: the width of one step in drawing units (default 32), p: where the pivot is,
//      free: true lets the plank tip (towards the side whose dots are further from the pivot in total; level when
//      the pivot is at the mean). Without it the plank is drawn level, as if held,
//      dist: { below: 'num' | 'ask', above: 'num' | 'ask' } draws a bar from each dot on that side to the pivot,
//      with its length ('num') or a blue ? ('ask'). Only when the plank is level,
//      room: a number of bars: leaves the space for that many on a side when they come later, so the picture
//      keeps one height while the pivot moves, say: a description for a screen reader }
function balSvg(o) {
  const min = o.min, max = o.max, n = max - min + 1, W = o.W || 32, width = n * W, X = v => (v - min + 0.5) * W, r = 9;
  const vals = asc(o.values), p = o.p, turn = vals.reduce((t, v) => t + (v - p), 0);
  const ang = o.free ? Math.max(-5, Math.min(5, turn * 1.2)) : 0;
  const count = {};
  vals.forEach(v => { count[v] = (count[v] || 0) + 1; });
  const stack = Math.max(...Object.keys(count).map(v => count[v]));
  const sides = o.dist || {}, bars = o.room || sides.below || sides.above;
  const most = o.room || Math.max(vals.filter(v => v < p).length, vals.filter(v => v > p).length, 1);
  const top = bars ? 22 + most * 22 : 16, y0 = top + stack * 2 * r + 2, yp = y0 + 24, H = yp + 50;
  const say = o.say || 'A number line from ' + min + ' to ' + max + ' drawn as a plank, with dots at ' + vals.join(', ') + '. It rests on a pivot at ' + p + (o.free ? (ang ? ' and tips to the ' + (ang > 0 ? 'right' : 'left') : ' and is level') : '');
  let s = '<svg class="mn-bal" viewBox="0 0 ' + width + ' ' + H + '" style="max-width:calc(' + (width / 15).toFixed(2) + 'rem * var(--mn-z, 1))" role="img" aria-label="' + say + '">';
  s += '<line class="mn-gr" x1="' + (X(p) - 40) + '" y1="' + (yp + 26) + '" x2="' + (X(p) + 40) + '" y2="' + (yp + 26) + '"/>';
  s += '<path class="mn-pv" d="M' + X(p) + ' ' + yp + 'l-14 26h28z"/><text class="mn-pt" x="' + Math.max(40, Math.min(width - 40, X(p))) + '" y="' + (yp + 44) + '">pivot at ' + p + '</text>';
  s += '<g transform="rotate(' + ang + ' ' + X(p) + ' ' + yp + ')"><rect class="mn-pl" x="1" y="' + y0 + '" width="' + (width - 2) + '" height="24" rx="5"/>';
  for (let v = min; v <= max; v++) s += '<text class="mn-n" x="' + X(v) + '" y="' + (y0 + 17) + '">' + v + '</text>';
  Object.keys(count).forEach(v => { for (let j = 0; j < count[v]; j++) s += '<circle class="mn-d k" cx="' + X(+v) + '" cy="' + (y0 - r - j * 2 * r) + '" r="' + (r - 1) + '"/>'; });
  s += '</g>';
  if (!ang) ['below', 'above'].forEach(side => {
    if (!sides[side]) return;
    const sgn = side === 'below' ? 1 : -1;
    vals.filter(v => sgn * (p - v) > 0).sort((a, b) => Math.abs(a - p) - Math.abs(b - p)).forEach((v, j) => {
      const y = y0 - stack * 2 * r - 9 - j * 22;
      s += '<path class="mn-bar" d="M' + X(v) + ' ' + (y + 5) + 'V' + y + 'H' + X(p) + 'V' + (y + 5) + '"/><text class="mn-bt' + (sides[side] === 'ask' ? ' q' : '') + '" x="' + (X(v) + sgn * 13) + '" y="' + (y - 3) + '">' + (sides[side] === 'ask' ? '?' : Math.abs(v - p)) + '</text>';
    });
  });
  return s + '</svg>';
}

// makeBalance(host, values, ctx, o): balSvg on the card, with two buttons that slide the pivot one step at a time.
// The plank is held level while the student moves the pivot, so sliding it does not give the answer away;
// release() lets it go, and it tips or stays level. Moving the pivot again holds the plank level once more.
// o: { min, max, W, start: where the pivot starts, room, say }
// Returns { pos(), turn(): the sum of (value − pivot), 0 when it balances, set(p), release(),
//           show(dist): draw the distance bars (see balSvg), mark('bad' | 'good' | ''), lock() }.
function makeBalance(host, values, ctx, o) {
  let p = o.start, free = false, dist = null, locked = false;
  const wrap = h('<div class="mn-bw" style="max-width:calc(' + ((o.max - o.min + 1) * (o.W || 32) / 15).toFixed(2) + 'rem * var(--mn-z, 1))"></div>');
  const pic = h('<div class="mn-bpic"></div>');
  const bar = h('<div class="mn-bb"><button type="button" class="mn-cb" aria-label="Move the pivot one step left">← Pivot</button><button type="button" class="mn-cb" aria-label="Move the pivot one step right">Pivot →</button></div>');
  const bl = bar.children[0], br = bar.children[1];
  wrap.append(pic, bar);
  host.append(wrap);
  const turn = () => values.reduce((t, v) => t + (v - p), 0);
  function draw() {
    pic.innerHTML = balSvg(Object.assign({}, o, { values, p, free, dist }));
    bl.disabled = locked || p <= o.min; br.disabled = locked || p >= o.max;
    bar.hidden = locked;
  }
  const step = d => { if (locked) return; p = Math.max(o.min, Math.min(o.max, p + d)); free = false; wrap.classList.remove('bad', 'good'); draw(); ctx.touch(true); };
  bl.onclick = () => step(-1); br.onclick = () => step(1);
  draw();
  return {
    pos: () => p, turn,
    set(q) { p = q; free = false; draw(); if (ctx) ctx.touch(true); },
    release() { free = true; draw(); },
    show(d) { dist = d; draw(); },
    mark(c) { wrap.classList.remove('bad', 'good'); if (c) wrap.classList.add(c); },
    lock() { locked = true; draw(); }
  };
}

// Two or more typed numbers, one under the other. rows: [{ label, unit }]
function makeBoxes(host, rows, ctx) {
  const grid = h('<div class="answer mn-boxes">' + rows.map((r, i) => '<label for="ans' + i + '">' + r.label + '</label><span class="mn-box"><input id="ans' + i + '" type="text" inputmode="decimal" autocomplete="off" maxlength="6">' +
    (r.unit ? '<span class="mn-unit">' + r.unit + '</span>' : '') + '</span>').join('') + '</div>');
  const inps = [...grid.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inps.forEach(x => x.classList.remove('bad', 'good')); ctx.touch(inps.every(x => x.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(grid);
  return {
    values: () => inps.map(inp => { const v = inp.value.trim(); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? +v : NaN; }),
    mark: (i, c) => inps[i].classList.add(c),
    set: a => a.forEach((v, i) => { inps[i].value = v; }),
    lock: () => inps.forEach(inp => { inp.disabled = true; })
  };
}

/* ---------- the data (all made up; the numbers are in the brief's Numbers section) ---------- */
const L1 = [7, 2, 6], N1 = ['Ava', 'Ben', 'Cam'];               // lollies
const L2 = [2, 9, 5, 8];                                        // points scored by four players
const L3 = [3, 8, 2, 5], N3 = ['Ava', 'Ben', 'Cam', 'Dee'];     // kilograms of apples
const M5 = [10, 4, 9, 15, 2];                                   // minutes of homework
const G6 = [2, 0, 7, 1, 5], N6 = ['Game 1', 'Game 2', 'Game 3', 'Game 4', 'Game 5'];   // goals
const V7 = [3, 9, 8, 12, 2, 8];
const B8 = [1, 2, 3, 5, 9], BAL8 = { min: 0, max: 10, W: 32, start: 5 };
const S10 = [12, 18, 13, 15];                                   // test scores; the fifth makes the mean 16
const X14 = [1, 2, 2, 3, 4, 11, 12];                            // text messages
const SOLVE13 = [3, 5, 7, 9];
const PLOT13 = { min: 1, max: 10, W: 35, build: true, most: 8, cap: 4 };
const PLOT14 = { values: X14, min: 1, max: 12, W: 29, label: 'Text messages sent' };
const more = (a, b) => Object.assign({}, a, b);
const SUM7 = '(3 + 9 + 8 + 12 + 2 + 8)';
const num = v => String(+v.toFixed(2));
const before12 = '<div class="mn-dp wy"><p class="mn-name">Before</p>' + dotSvg({ values: [3, 4, 8], min: 1, max: 10, W: 30, mean: 5 }) + '<p class="mn-name">After</p>' + dotSvg({ values: [5, 6, 10], min: 1, max: 10, W: 30, cls: 'v', mean: 7 }) + '</div>';

/* ---------- cards ---------- */
// A single-choice card. q: { draw(stage), items, ans, fb, win, done(pic) }
const choice = q => (stage, ctl, ctx) => {
  const pic = q.draw ? q.draw(stage) : null;
  if (!q.draw) stage.hidden = true;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.three) ch.wrap.classList.add('mn-three');
  if (q.one) ch.wrap.classList.add('mn-one');
  return {
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.mark(q.ans, 'good'); ch.lock(); if (q.done) q.done(pic); },
    solve() { ch.set([q.ans]); }
  };
};
// One typed number, or one part of a two-part card. q: { draw(stage, p1), label, unit, ans, fb(v), win, done(pic, p1), recap }
const typed = q => (stage, ctl, ctx, p1) => {
  const pic = q.draw ? q.draw(stage, p1) : null;
  const an = makeAnswer(ctl, q.label, ctx, '', q.unit);
  return Object.assign({
    pic,
    check() {
      const v = an.value();
      if (v === q.ans) return true;
      an.mark('bad');
      return isNaN(v) ? DIGITS : q.fb(v);
    },
    win: () => q.win,
    won() { an.mark('good'); an.lock(); if (q.done) q.done(pic, p1); },
    solve() { an.set(q.ans); }
  }, q.recap ? { recap: () => q.recap } : {});
};

const cards = [

/* 1 */ {
  prompt: 'Three friends have 7, 2 and 6 lollies. Move lollies until everyone has the same number.',
  sub: 'Made-up data. Sharing out equally is how a group finds what is fair for each person.',
  why: () => whyBox(levelPic([5, 5, 5], { names: N1, tall: 7 }), 12, [
    'Moving a lolly from one friend to another does not change how many there are altogether: ' + mx('7 + 2 + 6 = 15') + '.',
    'When the stacks are level, the 15 lollies are shared equally among 3 friends: ' + mx('15 ÷ 3 = 5') + ' each.'
  ]),
  build(stage, ctl, ctx) {
    const lv = makeLevel(stage, L1, ctx, { names: N1, ready: c => c.moved() });
    return {
      check() {
        if (lv.level()) return true;
        lv.mark('bad');
        const c = lv.counts(), hi = c.indexOf(Math.max(...c)), lo = c.indexOf(Math.min(...c));
        return 'Not level yet: ' + N1[hi] + ' has ' + c[hi] + ' and ' + N1[lo] + ' has ' + c[lo] + '. Move a lolly from the tallest stack to the shortest, and keep going until all three are the same.';
      },
      win: () => '5 each. The 15 lollies are shared equally among the 3 friends.',
      won() { lv.mark('good'); lv.lock(); },
      solve() { lv.set([5, 5, 5]); }
    };
  }
},

/* 2 */ {
  prompt: 'Four players scored 2, 9, 5 and 8 points. If the points were shared out equally, how many would each player have?',
  sub: 'You can move blocks between the stacks to find out.',
  why: () => whyBox(levelPic([6, 6, 6, 6], { tall: 7 }), 13, [
    'There are ' + mx('2 + 9 + 5 + 8 = 24') + ' points altogether.',
    'Shared equally among 4 players, that is ' + mx('24 ÷ 4 = 6') + ' points each. Nobody scored 6: the equal share comes from all four scores together.'
  ]),
  build: typed({
    draw(stage) { return makeLevel(stage, L2, null, {}); },
    label: 'Equal share', unit: 'points', ans: 6,
    fb: v => v === 24 ? 'That is the total number of points. Now share them equally among the four players.'
      : v === 4 ? 'That is the number of players. The question asks how many points each one has when the stacks are level.'
      : v === 6.5 ? 'That is the median, the middle of the four scores. An equal share uses every point: level the stacks and count one of them.'
      : v === 5.5 ? 'That is halfway between the lowest and highest score. An equal share uses all four scores: level the stacks and count one of them.'
      : L2.includes(v) ? 'That is one player’s own score. Move blocks from the tall stacks to the short ones until all four are level, then count one stack.'
      : 'Move blocks from the tall stacks to the short ones until all four are level. Then count the blocks in one stack.',
    win: '6 points each. The 24 points are shared equally among 4 players.',
    done(lv) { lv.set([6, 6, 6, 6]); lv.mark('good'); lv.lock(); }
  })
},

/* 3 */ {
  prompt: 'Four friends picked 3, 8, 2 and 5 kilograms of apples. How many kilograms did they pick altogether?',
  sub: 'Each block is one kilogram.',
  why: () => whyBox(levelPic(L3, { names: N3 }), 13, [
    'Altogether they picked ' + mx('3 + 8 + 2 + 5 = 18') + ' kilograms.',
    'The total is the first step in finding an equal share. Moving blocks between stacks never changes it.'
  ]),
  build: typed({
    draw(stage) { return makeLevel(stage, L3, null, { names: N3 }); },
    label: 'Altogether', unit: 'kg', ans: 18,
    fb: v => v === 4 ? 'That is the number of friends. Add the kilograms that the four of them picked.'
      : v === 4.5 ? 'That is each friend’s equal share, which comes next. This part asks for the total: add the four amounts.'
      : v === 8 ? 'That is the most that one friend picked. Add all four amounts.'
      : 'Add the four amounts: count every block in the four stacks.',
    win: '18 kilograms altogether.',
    recap: 'The four friends picked 18 kilograms altogether.'
  }),
  then: {
    prompt: 'They share the apples equally. How many kilograms does each friend get?',
    sub: 'Level the stacks as far as whole blocks will go. Then cut up what is left over.',
    why: () => whyBox(levelPic([4, 4, 4, 4], { names: N3, part: 0.5, tall: 8 }), 13, [
      '4 kilograms each uses 16 of the 18 kilograms. The 2 left over are shared among 4 friends, which is half a kilogram each.',
      mx('18 ÷ 4 = 4.5') + '. Nobody picked 4.5 kilograms, and it is not a whole number. An equal share does not have to be either.'
    ]),
    build: typed({
      draw(stage, p1) { p1.pic.cut(true); return p1.pic; },
      label: 'Each friend gets', unit: 'kg', ans: 4.5,
      fb: v => v === 4 ? '4 kilograms each uses 16 of the 18 kilograms. There are 2 left over, and they are shared out too.'
        : v === 5 ? '5 kilograms each would need 20 kilograms, and there are only 18.'
        : v === 4.2 ? '18 ÷ 4 is 4 with 2 left over, but 2 left over is not 0.2. The 2 kilograms are shared among the 4 friends. How much of a kilogram is that each?'
        : v === 0.5 ? 'That is the part block each friend gets from the 2 kilograms left over. Each friend has whole blocks as well.'
        : v === 18 ? 'That is the total. Share it equally among the four friends.'
        : v === 4.25 || v === 4.4 || v === 4.3 ? 'Close. The 2 kilograms left over are shared among 4 friends. What fraction of a kilogram does each get, and what is that as a decimal?'
        : 'Share the 18 kilograms equally among the 4 friends. Level the stacks, then cut up the spare blocks to see what each friend gets.',
      win: '4.5 kilograms each: ' + mx('18 ÷ 4 = 4.5') + '. Nobody picked 4.5 kilograms. An equal share does not have to be one of the values, or a whole number.',
      done(lv) { lv.set([4, 4, 4, 4], true); lv.showPart(); lv.mark('good'); lv.lock(); }
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The <b>mean</b> is the equal share: add all the values, then divide by how many values there are.',
  sub: 'For 3, 8, 2 and 5 the mean is (3 + 8 + 2 + 5) ÷ 4 = 18 ÷ 4 = 4.5. People often call the mean the average.',
  show(stage) { stage.append(h(levelPic([4, 4, 4, 4], { part: 0.5, tall: 6, say: 'Four level stacks of four and a half blocks each' }))); }
},

/* 5 */ {
  prompt: 'Leo did 10, 4, 9, 15 and 2 minutes of homework on five nights. What is the mean?',
  sub: 'This time there are no blocks to move: use the numbers.',
  why: () => whyBox(cardsPic([8, 8, 8, 8, 8], { cap: 'The 40 minutes, shared equally over five nights' }), 15, [
    'Add the values: ' + mx('10 + 4 + 9 + 15 + 2 = 40') + ' minutes.',
    'Divide by how many values there are: ' + mx('40 ÷ 5 = 8') + ' minutes. Levelling five stacks of blocks would give 8 in each.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic(M5, { cap: 'Minutes of homework on each night.' }))); },
    label: 'Mean', unit: 'minutes', ans: 8,
    fb: v => v === 40 ? 'That is the total for the five nights. The mean is the equal share: one more step.'
      : v === 10 ? '10 is one of the values, and it is also what the total gives when it is divided by 4. Count the nights again: how many values is the total shared among?'
      : v === 9 ? 'That is the median, the middle value when the five are in order. The mean uses every value: add them all, then share the total equally.'
      : v === 5 ? 'That is the number of nights. Add the five values, then share the total among the five nights.'
      : v === 8.5 ? 'That is halfway between the smallest value and the largest. The mean uses all five values: add them, then share the total equally.'
      : 'Add the five values first. Then share that total equally among the five nights.',
    win: '8 minutes. The total is 40 minutes, and ' + mx('40 ÷ 5 = 8') + '.'
  })
},

/* 6 */ {
  prompt: 'A hockey team scored 2, 0, 7, 1 and 5 goals in its five games. What is the mean number of goals in a game?',
  why: () => whyBox(levelPic([3, 3, 3, 3, 3], { names: ['1', '2', '3', '4', '5'], tall: 4, cap: 'Games 1 to 5, levelled' }), 13, [
    'The team scored ' + mx('2 + 0 + 7 + 1 + 5 = 15') + ' goals in 5 games, so the mean is ' + mx('15 ÷ 5 = 3') + ' goals.',
    'The game with 0 goals adds nothing to the total, but it is still a game. Leaving it out gives ' + mx('15 ÷ 4 = 3.75') + ', the mean of only four of the games.'
  ]),
  build(stage, ctl, ctx) {
    stage.append(h(cardsPic(G6, { cap: 'Goals in each game.' })));
    const stacks = () => { stage.replaceChildren(h(levelPic(G6, { names: ['1', '2', '3', '4', '5'], hi: 1, cap: 'Goals in games 1 to 5. Game 2 has an empty stack.', say: 'Five stacks of blocks for games 1 to 5: 2, 0, 7, 1 and 5. The stack for game 2 is empty and is outlined' }))); };
    return typed({
      label: 'Mean', unit: 'goals', ans: 3,
      fb: v => { stacks(); return v === 3.75 ? 'You shared the goals among 4 games, but the team played 5. Look at the stacks: game 2 has an empty one, and it still gets its share when the stacks are levelled.'
        : v === 15 ? 'That is the total number of goals. The mean is the equal share for each game.'
        : v === 5 ? 'That is the number of games. Add the goals, then share them equally among the games.'
        : v === 2 ? 'That is the median, the middle value when the five are in order. The mean is the equal share: picture the stacks levelled out.'
        : v === 3.5 ? 'That is halfway between the lowest score and the highest. The mean uses all five games: add the goals, then share them equally.'
        : 'Add the goals, then share them equally among all the games. The stacks show each game, including the one with no goals.'; },
      win: '3 goals. The team scored 15 goals in 5 games, and ' + mx('15 ÷ 5 = 3') + '. The game with 0 goals counts as one of the five.'
    })(stage, ctl, ctx);
  }
},

/* 7 */ {
  prompt: 'Here are six values: 3, 9, 8, 12, 2 and 8. Which calculation gives the mean?',
  why: () => whyBox(cardsPic(V7, { cap: 'Six values that add to 42' }), 16, [
    'The mean shares the total equally among the values. There are six values, so the total is divided by 6: ' + mx('42 ÷ 6 = 7') + '.',
    'The largest value, 12, is one of the numbers being added. It is not how many values there are. The middle value, 8, is the median.'
  ]),
  build: choice({
    draw(stage) { stage.append(h(cardsPic(V7, {}))); },
    items: ['The middle value, 8', mx(SUM7 + ' ÷ 12'), mx(SUM7 + ' ÷ 6')], ans: 2, one: true,
    fb: ['The middle value is the median. The mean is the equal share: every value is added in, and the total is shared out.',
      '12 is the largest value. The total is shared equally among the values, so what matters is how many values there are.'],
    win: 'Add the six values and divide by 6, because there are six of them: ' + mx('42 ÷ 6 = 7') + '.'
  })
},

/* 8 */ {
  prompt: 'Five dots sit on a number line that rests on a pivot. Slide the pivot to where you think the line will balance.',
  sub: 'Made-up data: 1, 2, 3, 5 and 9. Every dot weighs the same. The line is held still until you press Check.',
  why: () => whyBox(balSvg(more(BAL8, { values: B8, p: 4, free: true })), 20, [
    'The line balances with the pivot at 4, and 4 is the mean of the data: ' + mx('(1 + 2 + 3 + 5 + 9) ÷ 5 = 20 ÷ 5 = 4') + '.',
    'It does not balance under the middle dot, at 3. The dot at 9 is a long way out, and a dot further from the pivot pulls harder.'
  ]),
  build(stage, ctl, ctx) {
    const bal = makeBalance(stage, B8, ctx, more(BAL8, { room: 3 }));
    return {
      pic: bal,
      check() {
        bal.release();
        const t = bal.turn(), p = bal.pos();
        if (t === 0) return true;
        bal.mark('bad');
        if (p === 3) return 'The pivot is under the middle dot, but the line tips to the right. There are two dots on each side, yet the dot at 9 is much further from the pivot than any other, and distance counts as well as the number of dots.';
        if (p === 5) return 'The pivot is in the middle of the number line, but the line tips to the left. What matters is where the dots are, not where the line ends. Slide the pivot towards the side that drops.';
        return 'The line tips to the ' + (t > 0 ? 'right' : 'left') + ': the dots on that side are further from the pivot in total. Slide the pivot towards the side that drops.';
      },
      win: () => 'It balances at 4, and 4 is the mean: ' + mx('(1 + 2 + 3 + 5 + 9) ÷ 5 = 4') + '.',
      won() { bal.release(); bal.mark('good'); bal.lock(); },
      solve() { bal.set(4); },
      recap: () => 'The line balances with the pivot at 4, the mean.'
    };
  },
  then: {
    prompt: 'The distances of the three dots below the pivot add to 6. What do the distances of the two dots above the pivot add to?',
    why: () => whyBox(balSvg(more(BAL8, { values: B8, p: 4, dist: { below: 'num', above: 'num' }, say: 'The number line with dots at 1, 2, 3, 5 and 9, level on a pivot at 4. Bars show the distances 3, 2 and 1 below the pivot and 1 and 5 above it' })), 20, [
      'Below the pivot the dots are 3, 2 and 1 away: ' + mx('3 + 2 + 1 = 6') + '. Above it they are 1 and 5 away: ' + mx('1 + 5 = 6') + '.',
      'The two totals are equal, and that is why the line balances at the mean. Three dots on one side balance two on the other, because the dot at 9 is so far out.'
    ]),
    build: typed({
      draw(stage, p1) { p1.pic.mark(''); p1.pic.show({ below: 'num', above: 'ask' }); return p1.pic; },
      label: 'Distances above', ans: 6,
      fb: v => v === 2 ? 'That is the number of dots above the pivot. Find how far each of the two dots is from 4, then add the two distances.'
        : v === 14 ? 'You added the values 5 and 9. Use their distances from the pivot: how far is each one from 4?'
        : v === 5 ? 'That is the distance of one dot, the one at 9, and it is also where the other dot sits. Add the distance of the dot at 5 as well.'
        : v === 1 ? 'That is the distance of one dot, the one at 5. Add the distance of the dot at 9 as well.'
        : v === 3 ? 'That is the number of dots below the pivot. Find how far each of the two dots above is from 4, then add the two distances.'
        : 'How far is 5 from the pivot at 4? How far is 9 from it? Add the two distances.',
      win: '6 as well: ' + mx('1 + 5 = 6') + '. The distances below and above the mean add to the same amount, so the line balances.',
      done(bal) { bal.show({ below: 'num', above: 'num' }); bal.mark('good'); }
    })
  }
},

/* bridge */ {
  bridge: true,
  prompt: 'The mean is the <b>balance point</b> of the data.',
  sub: 'The distances from the mean to the values below it, and to the values above it, add to the same amount.',
  show(stage) { stage.append(h('<div class="mn-bw">' + balSvg(more(BAL8, { values: B8, p: 4, dist: { below: 'num', above: 'num' }, say: 'The number line with dots at 1, 2, 3, 5 and 9, level on a pivot at 4. Bars show the distances 3, 2 and 1 below the pivot and 1 and 5 above it' })) + '<p class="mn-cap">Below: ' + mx('3 + 2 + 1 = 6') + '. Above: ' + mx('1 + 5 = 6') + '.</p></div>')); }
},

/* 10 */ {
  prompt: 'Mia scored 12, 18, 13 and 15 on four tests. What must she score on the fifth test for the mean of the five to be 16?',
  why: () => whyBox(cardsPic([12, 18, 13, 15, 22], { hi: { 4: 'good' }, cap: 'Five scores that add to 80' }), 15, [
    'Five scores with a mean of 16 must add to ' + mx('5 × 16 = 80') + ', because the mean is the total shared among 5.',
    'The four scores so far add to ' + mx('12 + 18 + 13 + 15 = 58') + ', so the fifth is ' + mx('80 − 58 = 22') + '. It is well above 16 because three of her scores are below 16.'
  ]),
  build: typed({
    draw(stage) { stage.append(h(cardsPic([12, 18, 13, 15, null], { cap: 'The mean of the five scores is to be 16.' }))); },
    label: 'Fifth test', unit: 'marks', ans: 22,
    fb: v => v === 16 ? 'With a fifth score of 16, the five scores add to 74, and ' + mx('74 ÷ 5 = 14.8') + '. Her scores so far are mostly below 16, so the fifth has to make up for them.'
      : v === 80 ? 'That is what the five scores must add to. How much of that total does she already have?'
      : v === 14.5 ? 'That is the mean of her four scores so far. The question is what fifth score lifts the mean of all five to 16.'
      : v === 58 ? 'That is the total of her four scores so far. What total do five scores with a mean of 16 need?'
      : v === 6 ? 'You used four lots of 16. There will be five tests, so think about what five scores with a mean of 16 add to.'
      : v % 1 !== 0 ? 'A test score here is a whole number of marks. Think about what five scores with a mean of 16 must add to, and how much of that she already has.'
      : 'With a fifth score of ' + num(v) + ', the five scores add to ' + num(58 + v) + ', and ' + mx(num(58 + v) + ' ÷ 5 = ' + num((58 + v) / 5)) + '. The mean needs to be 16. What total would give that?',
    win: '22. Five scores with a mean of 16 add to ' + mx('5 × 16 = 80') + '. She has 58 so far, and ' + mx('80 − 58 = 22') + '.'
  })
},

/* 11 */ {
  prompt: 'A basketball team has a mean score of 18 points over its first four games. In game five it scores 28. What is the mean over all five games?',
  why: () => whyBox(cardsPic([18, 18, 18, 18, 28], { hi: { 4: 'ring' }, cap: 'Four games that share out to 18 each, then game five' }), 16, [
    'A mean of 18 over four games means the four scores add to ' + mx('4 × 18 = 72') + '. With game five the total is ' + mx('72 + 28 = 100') + '.',
    'The new mean is ' + mx('100 ÷ 5 = 20') + '. It is closer to 18 than to 28, because 18 stands for four games and 28 for only one.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    return typed({
      label: 'Mean over five games', unit: 'points', ans: 20,
      fb: v => v === 23 ? 'That is halfway between 18 and 28. But 18 stands for four games and 28 for only one, so the four games pull the mean closer to 18. Start with the total for the first four games.'
        : v === 25 ? 'The total, 100, is right, but it is now shared among five games, not four.'
        : v === 100 ? 'That is the total for the five games. Share it equally among the games.'
        : v === 46 ? 'You added 18 and 28. But 18 is a mean over four games, not one score. What did the first four games add to?'
        : v === 72 ? 'That is the total for the first four games. Add game five, then share the new total among five games.'
        : 'A mean of 18 over four games tells you what the four scores add to. Find that total, add game five, then share the new total among five games.',
      win: '20 points. The first four games add to ' + mx('4 × 18 = 72') + '. With game five the total is 100, and ' + mx('100 ÷ 5 = 20') + '.'
    })(stage, ctl, ctx);
  }
},

/* 12 */ {
  prompt: 'Every value in a data set goes up by 2. What happens to the mean?',
  why: () => whyBox(before12, 20, [
    'Try it with 3, 4 and 8, which have a mean of ' + mx('15 ÷ 3 = 5') + '. Adding 2 to each gives 5, 6 and 10, with a mean of ' + mx('21 ÷ 3 = 7') + '.',
    'Each value gets 2 more, so the total gets 2 more for every value, and each equal share gets 2 more. The whole data set slides along the number line and the mean slides with it.'
  ]),
  build: choice({
    items: ['It stays the same', 'It goes up by 2', 'It doubles'], ans: 1, three: true,
    fb: ['Every value is bigger, so the total is bigger, and it is shared among the same number of values. Can each equal share stay the same?', ,
      'The mean would double if every value doubled. Here each value only gets 2 more. Try it with 3, 4 and 8: work out the mean, add 2 to each value and work it out again.'],
    win: 'It goes up by 2. Each value gets 2 more, so each equal share gets 2 more. For 3, 4 and 8 the mean is 5; for 5, 6 and 10 it is 7.'
  })
},

/* 13 */ {
  prompt: 'Build a data set of four values with a mean of 6. The values must not all be the same.',
  sub: 'Use the + and − buttons under the dot plot. There is more than one right answer.',
  why: () => whyBox(dotSvg({ values: SOLVE13, min: 1, max: 10, W: 35, cls: 'b', mean: 6 }), 20, [
    'Four values with a mean of 6 must add to ' + mx('4 × 6 = 24') + '. One answer is 3, 5, 7 and 9: ' + mx('3 + 5 + 7 + 9 = 24') + '.',
    'Start from 6, 6, 6, 6. Each time one dot moves down, move another up by the same amount. The total stays at 24, so the mean stays at 6, which is why many data sets share the same mean.'
  ]),
  build(stage, ctl, ctx) {
    const p = makeDotPlot(stage, more(PLOT13, { room: { mean: true } }), ctx);
    const st = () => stats(p.values());
    return {
      check() {
        const s = st(), total = s.sorted.reduce((t, v) => t + v, 0);
        if (s.n === 4 && total === 24 && s.range > 0) return true;
        p.mark('bad');
        if (s.n !== 4) return 'Your data set has ' + plural(s.n, 'value') + '. It needs exactly four.';
        if (total === 24) return 'Four 6s do have a mean of 6, but this card asks for values that are not all the same. Move one dot down and another dot up by the same amount.';
        return 'Your four values add to ' + total + ', so their mean is ' + mx(total + ' ÷ 4 = ' + num(total / 4)) + '. That is too ' + (total > 24 ? 'high' : 'low') + '. Move a dot ' + (total > 24 ? 'down' : 'up') + ', and think about what four values with a mean of 6 must add to.';
      },
      win: () => { const s = st(); return 'Your values ' + andList(s.sorted) + ' add to 24, and ' + mx('24 ÷ 4 = 6') + '.'; },
      won() { p.mark('good'); p.lock(); p.show({ mean: 6 }); },
      solve() { p.set(SOLVE13); }
    };
  }
},

/* 14 */ {
  prompt: 'Seven people counted the text messages they sent in a day. Find the mean and the median.',
  sub: 'Made-up data: 1, 2, 2, 3, 4, 11 and 12.',
  why: () => whyBox(dotSvg(more(PLOT14, { mean: 5 })), 20, [
    'The mean is ' + mx('(1 + 2 + 2 + 3 + 4 + 11 + 12) ÷ 7 = 35 ÷ 7 = 5') + '. The median is the 4th of the seven values in order, which is 3.',
    'Five of the seven people sent fewer than 5 messages. The two large values, 11 and 12, pull the mean up towards them, while the median stays with the middle of the group.'
  ]),
  build(stage, ctl, ctx) {
    makeDotPlot(stage, PLOT14, null);
    const bx = makeBoxes(ctl, [{ label: 'Mean', unit: 'messages' }, { label: 'Median', unit: 'messages' }], ctx);
    return {
      check() {
        const v = bx.values(), okM = v[0] === 5, okD = v[1] === 3;
        if (okM && okD) return true;
        if (!okM) bx.mark(0, 'bad');
        if (!okD) bx.mark(1, 'bad');
        if (isNaN(v[0]) || isNaN(v[1])) return DIGITS;
        if (v[0] === 3 && v[1] === 5) return 'Check which measure is which. The mean is the equal share: the total shared among the seven people. The median is the middle value when the seven are in order.';
        const med = 'The median is the middle value of the seven: the 4th dot counting from the left.';
        if (okM) return 'The mean is right. ' + med;
        const mean = v[0] === 35 ? 'For the mean, 35 is the total. Share it equally among the seven people.'
          : v[0] === 7 ? 'For the mean, 7 is the number of people. Add the seven values, then share the total among them.'
          : 'For the mean, add the seven values, then share the total equally among the seven people.';
        return okD ? 'The median is right. ' + mean : mean + ' Check the median too: it is the middle value of the seven.';
      },
      win: () => 'The mean is ' + mx('35 ÷ 7 = 5') + ' and the median is 3. The two large values pull the mean up, but the median stays with the middle of the group.',
      won() { bx.mark(0, 'good'); bx.mark(1, 'good'); bx.lock(); },
      solve() { bx.set([5, 3]); }
    };
  }
},

/* 15 */ {
  prompt: 'Three students talk about the mean. Agree or disagree with each one.',
  why: () => whyBox(levelPic([3, 3, 3], { tall: 4, cap: '4, 0 and 5, levelled' }), 9, [
    'Ava: the apples, 3, 8, 2 and 5 kilograms, had a mean of 4.5 kilograms, which nobody picked. Cam: the mean is the total shared among 5, so the total is ' + mx('5 × 8 = 40') + '.',
    'Ben: 4, 0 and 5 are three values, so the mean is ' + mx('(4 + 0 + 5) ÷ 3 = 3') + '. Leaving out the 0 gives ' + mx('9 ÷ 2 = 4.5') + ', the mean of only two of them.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const who = ['Ava', 'Ben', 'Cam'];
    const cl = makeClaims(ctl, [
      { who: who[0], say: '“The mean is always one of the values in the data.”', agree: false,
        hint: 'Think of the apples: 3, 8, 2 and 5 kilograms. What was each friend’s equal share?', why: 'The mean of 3, 8, 2 and 5 is 4.5, which is not one of the values.' },
      { who: who[1], say: '“To find the mean of 4, 0 and 5 you divide by 2, because the 0 does not count.”', agree: false,
        hint: 'Think of the hockey game with no goals. Was it still a game?', why: 'There are three values, so the mean is ' + mx('(4 + 0 + 5) ÷ 3 = 3') + '.' },
      { who: who[2], say: '“If the mean of 5 numbers is 8, the numbers add to 40.”', agree: true,
        hint: 'The mean is the total shared equally among the numbers. Work backwards from the share to the total.', why: 'Five equal shares of 8 make ' + mx('5 × 8 = 40') + '.' }
    ], ctx);
    $('.claims', ctl).classList.add('mn-tight');
    return {
      check() {
        const wrong = cl.wrong();
        if (!wrong.length) return true;
        wrong.forEach(cl.hint);
        return wrong.length === 1 ? 'Look again at what ' + who[wrong[0]] + ' said. The note under it gives a hint.'
                                  : 'Look again at ' + andList(wrong.map(i => who[i])) + '. The notes under them give hints.';
      },
      win: () => 'Only Cam is right. The mean need not be one of the values, and every value counts, including a zero.',
      won() { cl.lock(); },
      solve() { cl.solve(); }
    };
  }
}
];

const SECTIONS = [[0, 'Levelling out'], [4, 'Add and divide'], [9, 'Working with the mean']];

// Finish screen: sets the prompt, sub-line and recap for this lesson.
function drawFinish() {
  promptEl.textContent = 'The mean is the equal share.';
  subEl.hidden = false; subEl.textContent = 'Four things to remember:';
  ctl.replaceChildren(); stage.hidden = false;
  stage.replaceChildren(h('<ul class="recap mn-recap">' +
    '<li><span>The mean is the equal share: the total divided by the number of values.</span></li>' +
    '<li><span>Every value counts, including a zero.</span></li>' +
    '<li><span>The mean is the balance point of the data.</span></li>' +
    '<li><span>The mean need not be one of the values, or a whole number.</span></li></ul>'));
}
