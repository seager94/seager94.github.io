/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const uniq = a => [...new Set(a)];

// Chance: Math.random for a student, and a seeded generator when the page is opened with ?test (the checker),
// so that a spin or a draw gives the same result on every run (as dice-experiments does for its simulated rolls).
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const TEST = /[?&]test\b/.test(location.search);
const RND = TEST ? mulberry(20261230) : Math.random;
const STILL = TEST || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

// Colours of sectors and counters: [fill, colour of text printed on it]. These are the object's own colours.
const COL = { red: ['#D93A3A', '#fff'], blue: ['#2F6FED', '#fff'], green: ['#7BD49A', '#1C1E21'], yellow: ['#FFCB3D', '#1C1E21'], blank: ['#E6E9EE', '#1C1E21'] };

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

// One typed number, 0 or more. A decimal is read as a number, so 0.25 can get its own feedback. unit is printed after the box.
function makeAnswer(host, label, ctx, unit) {
  const row = h('<div class="answer"><label for="ans">' + label + '</label><span class="cc-box"><input id="ans" type="text" inputmode="decimal" autocomplete="off" maxlength="5">' + (unit ? '<span class="cc-unit">' + unit + '</span>' : '') + '</span></div>');
  const inp = $('input', row);
  inp.addEventListener('input', () => { inp.classList.remove('bad', 'good'); ctx.touch(inp.value.trim() !== ''); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  host.append(row);
  return {
    value: () => { const v = inp.value.trim().replace(/\s*%$/, ''); return /^(\d+(\.\d+)?|\.\d+)$/.test(v) ? +v : NaN; },
    mark: c => inp.classList.add(c),
    set: v => { inp.value = v; },
    lock: () => { inp.disabled = true; }
  };
}
const DIGITS = 'Type a number, using digits only.';

// Why? panels: the card's picture, width in rem, beside two short lines of working.
const whyBox = (pic, width, lines) => '<div class="cc-wy"><div class="cc-wy-pic" style="width:' + width + 'rem">' + pic + '</div><div class="cc-wy-t">' + lines.map(l => '<p>' + l + '</p>').join('') + '</div></div>';

/* ---------- dice and coins ---------- */
// A die face (from dice-experiments). n = 0 draws a blank die; q: true prints a blue ? on it (the face still to find).
const PIP = [[], [4], [0, 6], [0, 4, 6], [0, 1, 5, 6], [0, 1, 4, 5, 6], [0, 1, 2, 3, 5, 6]];
const PXY = [[0.27, 0.27], [0.73, 0.27], [0.27, 0.5], [0.73, 0.5], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]];
function dieSvg(n, cls, q) {
  return '<svg class="cc-die' + (cls ? ' ' + cls : '') + '" viewBox="0 0 40 40" role="img" aria-label="' + (n ? 'Die face ' + n : 'A die') + '"><rect class="cc-d" x="1" y="1" width="38" height="38" rx="7.2"/>' +
    PIP[n].map(k => '<circle class="cc-pip" cx="' + (PXY[k][0] * 40).toFixed(1) + '" cy="' + (PXY[k][1] * 40).toFixed(1) + '" r="3.4"/>').join('') +
    (q ? '<text class="cc-q" x="20" y="28">?</text>' : '') + '</svg>';
}
// The six faces in a row. on: the faces to show in yellow (the rest are faded); leave it out to show all six plainly.
const diceRow = on => '<div class="cc-dice">' + [1, 2, 3, 4, 5, 6].map(f => dieSvg(f, on ? (on.includes(f) ? 'on' : 'off') : '')).join('') + '</div>';

/* ---------- spinner ---------- */
// spinSvg(sectors, o): a spinner drawn from a list of sectors, clockwise from the top, with a pointer above it.
// sectors: [{ label, col, size }]. label is printed on the sector (a colour name or a number; '' for none), col is a
// key of COL, and size is the sector's share (any unit: quarters, twelfths; default 1). o.lab: false leaves the
// labels off (a small picture). o.parts: true makes each sector a button (edit mode). o.turn: degrees turned so far.
const SR = 88;
function spinSvg(sectors, o) {
  o = o || {};
  const tot = sectors.reduce((t, s) => t + (s.size || 1), 0);
  const pt = (a, r) => (r * Math.sin(a)).toFixed(2) + ' ' + (-r * Math.cos(a)).toFixed(2);
  let at = 0, g = '';
  sectors.forEach((s, i) => {
    const sz = s.size || 1, a0 = at / tot * 2 * Math.PI, a1 = (at + sz) / tot * 2 * Math.PI, am = (a0 + a1) / 2, c = COL[s.col] || COL.blank;
    at += sz;
    const num = /^\d+$/.test(String(s.label));
    g += '<path class="cc-sec' + (o.parts ? ' cc-part" tabindex="0" role="button" data-i="' + i : '') + '" d="M0 0L' + pt(a0, SR) + 'A' + SR + ' ' + SR + ' 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + pt(a1, SR) + 'Z" fill="' + c[0] + '"/>';
    if (o.lab !== false) {
      const r = SR * (num ? 0.58 : 0.62), x = r * Math.sin(am), y = -r * Math.cos(am) + (num ? 12 : 6);
      g += '<text class="' + (num ? 'cc-sn' : 'cc-st') + '" data-t="' + i + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" fill="' + c[1] + '">' + (s.label == null ? '' : s.label) + '</text>';
    }
  });
  return '<svg class="cc-spin" viewBox="-96 -112 192 208"' + (o.parts ? '' : ' aria-hidden="true"') + '><g class="cc-wheel" style="transform:rotate(' + (o.turn || 0) + 'deg)">' + g + '</g>' +
    '<circle class="cc-rim" r="' + SR + '"/><circle class="cc-hub" r="5"/><path class="cc-ptr" d="M-10 -112H10L0 -88Z"/></svg>';
}
const spinSay = sectors => {
  const tot = sectors.reduce((t, s) => t + (s.size || 1), 0), names = uniq(sectors.map(s => s.label));
  return 'A spinner. ' + names.map(n => n + ': ' + sectors.filter(s => s.label === n).reduce((t, s) => t + (s.size || 1), 0) + ' of ' + tot + ' equal parts').join('; ') + '.';
};
// A still spinner for a Why? panel, a bridge or a row of a list.
const spinPic = (sectors, o) => '<div class="cc-sp" role="img" aria-label="' + spinSay(sectors) + '">' + spinSvg(sectors, o) + '</div>';

// makeSpinner(host, o, ctx): a spinner the student can use.
// o.sectors: as for spinSvg.
// Spin mode (the default): a tap on the spinner turns it, and the line under it reports where it stopped and how
//   often each label has come up. Nothing is marked from the spins. o.onStop(label) runs after each spin.
// Edit mode (o.edit: ['blue', 'red']): the sectors start blank and a tap on one colours it with the first colour,
//   the next tap with the second, and so on round the list. ctx.touch runs once any part is coloured.
// Returns { cols(): the colour key of each sector, set(cols), lock(), mark('bad' | 'good'), counts: spins per label }.
function makeSpinner(host, o, ctx) {
  const secs = o.sectors.map(s => Object.assign({}, s));
  const edit = o.edit || null;
  const wrap = h('<div class="cc-sp"></div>'), res = h('<p class="cc-res" aria-live="polite"></p>');
  let locked = false, turn = 0, busy = false;
  const names = uniq(secs.map(s => String(s.label))), counts = {};
  names.forEach(n => { counts[n] = 0; });

  if (edit) {
    wrap.innerHTML = spinSvg(secs, { parts: true });
    const parts = [...wrap.querySelectorAll('.cc-part')];
    const paint = () => {
      secs.forEach((s, i) => {
        const c = COL[s.col] || COL.blank, t = wrap.querySelector('[data-t="' + i + '"]');
        parts[i].setAttribute('fill', c[0]);
        parts[i].setAttribute('aria-label', 'Part ' + (i + 1) + ' of ' + secs.length + ': ' + (s.col === 'blank' ? 'not coloured' : s.col) + '. Press to change the colour.');
        t.textContent = s.col === 'blank' ? '' : s.col; t.setAttribute('fill', c[1]);
      });
      const left = secs.filter(s => s.col === 'blank').length;
      res.textContent = left ? plural(left, 'part') + (left === 1 ? ' is' : ' are') + ' not coloured yet.' : 'Every part is coloured.';
    };
    const tap = i => {
      if (locked) return;
      secs[i].col = edit[(edit.indexOf(secs[i].col) + 1) % edit.length];
      wrap.classList.remove('bad', 'good');
      paint();
      ctx.touch(secs.some(s => s.col !== 'blank'));
    };
    parts.forEach((p, i) => {
      p.addEventListener('click', () => tap(i));
      p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i); } });
    });
    wrap.append(res);
    host.append(wrap);
    paint();
    return {
      cols: () => secs.map(s => s.col), counts,
      set(cols) { cols.forEach((c, i) => { secs[i].col = c; }); wrap.classList.remove('bad', 'good'); paint(); },
      lock() { locked = true; parts.forEach(p => { p.removeAttribute('tabindex'); p.style.cursor = 'default'; }); },
      mark: c => wrap.classList.add(c)
    };
  }

  const btn = h('<button type="button" class="cc-spb" aria-label="' + spinSay(secs) + ' Press to spin it.">' + spinSvg(secs) + '</button>');
  const wheel = $('.cc-wheel', btn);
  if (STILL) wheel.style.transition = 'none';
  const tot = secs.reduce((t, s) => t + (s.size || 1), 0);
  res.textContent = 'Tap the spinner to spin it.';
  btn.onclick = () => {
    if (busy) return;
    // where on the wheel the pointer will rest, in degrees clockwise from the wheel's own top; kept off the joins
    let a = RND() * 360, at = 0, hit = secs[0];
    for (const s of secs) {
      const a0 = at / tot * 360, a1 = (at + (s.size || 1)) / tot * 360;
      at += s.size || 1;
      if (a >= a0 && a < a1) { a = Math.min(Math.max(a, a0 + 4), a1 - 4); hit = s; break; }
    }
    const base = turn + 720;
    turn = base + (((360 - a - base) % 360) + 360) % 360;
    wheel.style.transform = 'rotate(' + turn.toFixed(1) + 'deg)';
    busy = true;
    res.textContent = 'Spinning…';
    const done = () => {
      busy = false;
      counts[hit.label]++;
      // a numbered spinner says "the number 1: 2 times", so that a label is not read as a count
      res.innerHTML = 'Stopped on <b>' + hit.label + '</b>. So far: ' + names.map(n => /^\d+$/.test(n) ? 'the number ' + n + ': ' + plural(counts[n], 'time') : n + ' ' + counts[n]).join(/^\d+$/.test(names[0]) ? '; ' : ', ') + '.';
      if (o.onStop) o.onStop(hit.label);
    };
    if (STILL) done(); else setTimeout(done, 1450);
  };
  wrap.append(btn, res);
  host.append(wrap);
  return { cols: () => secs.map(s => s.col), counts, set() {}, lock() {}, mark: c => wrap.classList.add(c) };
}

/* ---------- bag of counters ---------- */
// bagSvg(counters, o): a see-through bag. counters: [{ col, n }], col a key of COL, n an optional number printed on
// the counter. They sit in rows of o.per (default 3). o.hot: the index of a counter to ring (the one just drawn).
function bagSvg(counters, o) {
  o = o || {};
  const per = o.per || 3, rows = Math.ceil(counters.length / per), D = 44, W = per * D + 40, top = 34, H = top + rows * D + 22;
  const cs = counters.map((c, i) => {
    const x = 20 + D / 2 + (i % per) * D, y = top + 10 + D / 2 + Math.floor(i / per) * D, k = COL[c.col];
    return '<circle class="cc-ct' + (o.hot === i ? ' hot' : '') + '" cx="' + x + '" cy="' + y + '" r="17" fill="' + k[0] + '"/>' +
      (c.n != null ? '<text class="cc-cn" x="' + x + '" y="' + (y + 5.5) + '" fill="' + k[1] + '">' + c.n + '</text>' : '');
  }).join('');
  const m = W / 2;
  return '<svg class="cc-bag" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" aria-hidden="true">' +
    '<path class="cc-bb" d="M' + (m - 26) + ' 6L' + (m - 18) + ' ' + (top - 6) + 'Q8 ' + (top + 2) + ' 8 ' + (top + 34) + 'V' + (H - 26) + 'Q8 ' + (H - 2) + ' 32 ' + (H - 2) + 'H' + (W - 32) + 'Q' + (W - 8) + ' ' + (H - 2) + ' ' + (W - 8) + ' ' + (H - 26) + 'V' + (top + 34) + 'Q' + (W - 8) + ' ' + (top + 2) + ' ' + (m + 18) + ' ' + (top - 6) + 'L' + (m + 26) + ' 6Z"/>' +
    '<path class="cc-bt" d="M' + (m - 21) + ' ' + (top - 8) + 'H' + (m + 21) + '"/>' + cs + '</svg>';
}
const bagSay = counters => 'A bag of ' + counters.length + ' counters: ' + andList(uniq(counters.map(c => c.col)).map(k => counters.filter(c => c.col === k).length + ' ' + k)) + (counters[0].n != null ? ', numbered 1 to ' + counters.length : '') + '.';
const bagPic = (counters, o) => '<div class="cc-bagw" role="img" aria-label="' + bagSay(counters) + '">' + bagSvg(counters, o) + '</div>';

// makeBag(host, o, ctx): a bag of coloured counters with a button that draws one at random and puts it back.
// o.counters: as for bagSvg. o.per: counters in a row. The counter drawn is ringed, and the line under the bag says
// what it was and how often each colour has come out. Nothing is marked from the draws. Returns { counts }.
function makeBag(host, o, ctx) {
  const cs = o.counters, kinds = uniq(cs.map(c => c.col)), counts = {};
  kinds.forEach(k => { counts[k] = 0; });
  const wrap = h('<div class="cc-bagw"><div class="cc-bagp" role="img" aria-label="' + bagSay(cs) + '">' + bagSvg(cs, o) + '</div>' +
    '<button type="button" class="cc-btn">Draw a counter</button><p class="cc-res" aria-live="polite">Each counter that is drawn goes back in the bag.</p></div>');
  const pic = $('.cc-bagp', wrap), res = $('.cc-res', wrap);
  $('.cc-btn', wrap).onclick = () => {
    const i = Math.floor(RND() * cs.length), c = cs[i];
    counts[c.col]++;
    pic.innerHTML = bagSvg(cs, Object.assign({}, o, { hot: i }));
    res.innerHTML = 'You drew ' + (c.n != null ? 'counter <b>' + c.n + '</b>, which is ' + c.col : '<b>' + c.col + '</b>') + ', and put it back. So far: ' + kinds.map(k => k + ' ' + counts[k]).join(', ') + '.';
  };
  host.append(wrap);
  return { counts };
}

/* ---------- fractions ---------- */
// A stacked fraction in text.
const fr = (a, b) => '<span class="cc-fr" role="img" aria-label="' + a + ' over ' + b + '"><span>' + a + '</span><span>' + b + '</span></span>';
// makeFrac(host, label, ctx) (after equivalent-fractions): a fraction typed as two boxes, top number over bottom number.
// Returns { vals(): [top, bottom] (NaN for a box that is not a whole number), mark(cls, only), set([a, b]), lock() }.
function makeFrac(host, label, ctx) {
  const row = h('<div class="answer"><span>' + label + '</span><span class="cc-fbx"><input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="3" aria-label="Top number"><i></i>' +
    '<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="3" aria-label="Bottom number"></span></div>');
  const inps = [...row.querySelectorAll('input')];
  inps.forEach(inp => {
    inp.addEventListener('input', () => { inps.forEach(n => n.classList.remove('bad', 'good')); ctx.touch(inps.every(n => n.value.trim() !== '')); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ctx.submit(); } });
  });
  host.append(row);
  const num = s => { s = s.trim(); return /^\d+$/.test(s) ? +s : NaN; };
  return {
    vals: () => inps.map(n => num(n.value)),
    mark: (c, only) => inps.forEach((n, i) => { if (!only || only.includes(i)) n.classList.add(c); }),
    set(a) { a.forEach((v, i) => { inps[i].value = v; }); },
    lock: () => inps.forEach(n => { n.disabled = true; })
  };
}
// gradeProb(bl, want, o) (after gradeFrac in equivalent-fractions): marks a probability typed as two boxes. Any
// fraction equal to want [a, b] is right. o: { own(a, b): this card's feedback for a wrong answer, hint: the fallback }.
const WHOLE = 'Type a whole number in each box, using digits only.';
function gradeProb(bl, want, o) {
  const v = bl.vals(), a = v[0], b = v[1];
  if (isNaN(a) || isNaN(b)) { bl.mark('bad'); return WHOLE; }
  if (b === 0) { bl.mark('bad', [1]); return 'The bottom number counts all the outcomes. It cannot be 0.'; }
  if (a * want[1] === b * want[0]) return true;
  bl.mark('bad', a === want[0] ? [1] : b === want[1] ? [0] : null);     // only the box that is wrong, when one is right
  const own = o.own && o.own(a, b);
  if (own) return own;
  if (a > b) return 'This fraction is more than 1, and a probability cannot be more than 1. The top number counts some of the outcomes, and the bottom number counts all of them.';
  return o.hint;
}

// makeOrder(host, ends, chips, ctx) (after backtracking): as many places as chips, one under another. ends: the words
// beside the first and last place. A tap on a chip in the tray puts it in the next empty place; a tap on a placed
// chip takes it out. Returns { order(): the chip in each place (null if empty), set(chips), lock(), mark(cls) }.
function makeOrder(host, ends, chips, ctx) {
  const put = chips.map(() => null);
  let locked = false;
  const wrap = h('<div class="cc-list"><div class="cc-ord"></div><div class="cc-tray" role="group" aria-label="Events to place"></div></div>');
  const ord = $('.cc-ord', wrap), tray = $('.cc-tray', wrap);
  const holes = chips.map((_, k) => {
    const end = k === 0 ? ends[0] : k === chips.length - 1 ? ends[1] : '';
    const slot = h('<div class="cc-slot"><span class="cc-sl">' + (k + 1) + (end ? ' · ' + end : '') + '</span><div class="cc-hole"></div></div>');
    ord.append(slot);
    return $('.cc-hole', slot);
  });
  const btns = chips.map((c, i) => {
    const b = h('<button type="button" class="cc-ev">' + c + '</button>');
    b.onclick = () => { const k = put.indexOf(null); if (locked || k < 0 || put.includes(i)) return; put[k] = i; draw(); };
    tray.append(b);
    return b;
  });
  function draw(quiet) {
    ord.classList.remove('bad', 'good');
    holes.forEach((hole, k) => {
      hole.replaceChildren();
      hole.classList.toggle('full', put[k] != null);
      if (put[k] == null) return;
      const b = h('<button type="button" class="cc-ev" aria-label="Place ' + (k + 1) + ': ' + chips[put[k]] + '. Press to take it out.">' + chips[put[k]] + '</button>');
      b.disabled = locked;
      b.onclick = () => { if (locked) return; put[k] = null; draw(); };
      hole.append(b);
    });
    btns.forEach((b, i) => { b.disabled = locked || put.includes(i); });
    if (!quiet) ctx.touch(put.every(p => p != null));
  }
  host.append(wrap);
  draw(true);
  return {
    order: () => put.map(i => i == null ? null : chips[i]),
    set(a) { a.forEach((s, k) => { put[k] = chips.indexOf(s); }); draw(); },
    lock() { locked = true; draw(true); tray.hidden = true; },
    mark: c => ord.classList.add(c)
  };
}


/* ---------- this check's objects (the numbers are in the brief's Numbers section; none is used in the three lessons) ---------- */
const sec = (col, size, label) => ({ col, size: size || 1, label: label == null ? (col === 'blank' ? '' : col) : label });
const bagOf = (...groups) => groups.flatMap(g => Array.from({ length: g[1] }, () => ({ col: g[0] })));
const SS = 'sample-spaces', PE = 'probability-of-an-event', DX = 'dice-experiments';
const BAG1 = bagOf(['green', 4], ['yellow', 5]);                               // question 1: 4 green, 5 yellow
const S2 = [sec('green'), sec('blue'), sec('yellow'), sec('blue')];            // question 2: four equal sectors, two of them blue
const S4 = [0, 1, 2, 3, 4, 5, 6, 7].map(i => sec([1, 4, 6].includes(i) ? 'green' : 'blank', 1, ''));   // question 4: 3 green parts of 8
const BAG5 = [{ col: 'blue' }, { col: 'blue' }, { col: 'red' }, { col: 'blue' }, { col: 'blue' }];     // question 5: 1 red, 4 blue
const EVENTS = ['Drawing a green counter', 'Drawing a red counter', 'Drawing a blue counter', 'Drawing a counter that is red or blue'];   // question 7, in order
const tilesPic = rows => '<div class="cc-tiles">' + rows.map(r => '<div class="cc-trow"><span>' + r[0] + ': ' + r[1] + '</span><span class="cc-sqs" aria-hidden="true">' + ('<span class="cc-sq' + (r[2] ? ' ' + r[2] : '') + '"></span>').repeat(r[1]) + '</span></div>').join('') + '</div>';
// The two ends of the probability scale, each written two ways (question 9).
const endsPic = () => '<div class="cc-ends"><div><b>0 = 0%</b><small>impossible</small></div><div><b>1 = 100%</b><small>certain</small></div></div>';
const SIXTH = fr(1, 6);

/* ---------- questions ---------- */
// A single-choice question. q: { draw(stage, ctx), items, ans, fb, win, layout: 'one' | 'cols' | 'three' | 'four' }
const choice = q => (stage, ctl, ctx) => {
  if (q.draw) q.draw(stage, ctx); else stage.hidden = true;
  const ch = makeChoices(ctl, q.items, ctx);
  if (q.layout) ch.wrap.classList.add('cc-' + q.layout);
  return {
    check() {
      const s = ch.sel()[0];
      if (s === q.ans) return true;
      ch.mark(s, 'bad');
      return q.fb[s];
    },
    win: () => q.win,
    won() { ch.set([q.ans]); ch.mark(q.ans, 'good'); ch.lock(); },
    solve() { ch.set([q.ans]); }
  };
};
// One typed number. q: { draw(stage, ctx), label, unit, ans, fb(v), win }
const typed = q => (stage, ctl, ctx) => {
  if (q.draw) q.draw(stage, ctx); else stage.hidden = true;
  const an = makeAnswer(ctl, q.label, ctx, q.unit);
  return {
    check() {
      const v = an.value();
      if (v === q.ans) return true;
      an.mark('bad');
      return isNaN(v) ? DIGITS : q.fb(v);
    },
    win: () => q.win,
    won() { an.mark('good'); an.lock(); },
    solve() { an.set(q.ans); }
  };
};
// A probability typed as a fraction. q: { draw(stage, ctx), label, want: [a, b], own(a, b), hint, win }
const fraction = q => (stage, ctl, ctx) => {
  q.draw(stage, ctx);
  const bl = makeFrac(ctl, q.label, ctx);
  return {
    check: () => gradeProb(bl, q.want, q),
    win: () => q.win,
    won() { bl.mark('good'); bl.lock(); },
    solve() { bl.set(q.want); }
  };
};
const pic = html => stage => { stage.append(h('<div class="cc-stagepic">' + html + '</div>')); };
const SWAP = 'The two numbers are the wrong way round. The top number counts the outcomes you want, and the bottom number counts all the outcomes.';

const cards = [

/* intro */ {
  bridge: true,
  prompt: 'Level Check: Chance',
  sub: 'There are 9 questions, mixed from the lessons “Outcomes and sample spaces”, “The probability of an event” and “Dice experiments: predicted and actual”. After two tries, the check shows the answer and moves on.'
},

/* 1: a probability from a bag (target misconception: favourable over unfavourable) */ {
  from: PE,
  prompt: 'A bag holds 4 green counters and 5 yellow counters. One counter is drawn without looking. What is the probability that it is green?',
  why: () => whyBox(bagPic(BAG1, { per: 5 }), 15, [
    'There are 4 + 5 = 9 counters, and each one has the same chance of being drawn. That is 9 equally likely outcomes.',
    '4 of the 9 outcomes are green, so the probability of green is ' + fr(4, 9) + '. The 5 yellow counters are part of the total, not the whole of it.'
  ]),
  build: fraction({
    draw: pic(bagPic(BAG1, { per: 5 })),
    label: 'Probability of green =', want: [4, 9],
    own: (a, b) => a === 4 && b === 5 ? 'You have compared the green counters with the yellow ones. A probability compares the green counters with every counter that could be drawn. How many counters is that?'
      : a === 5 && b === 9 ? 'That is the probability of yellow. The top number should count the green counters.'
      : a === 9 && b === 4 ? SWAP
      : a === 5 && b === 4 ? 'You have compared the yellow counters with the green ones. A probability compares the green counters with every counter that could be drawn.'
      : a * 2 === b && a !== 4 && b !== 9 ? 'There are two colours, but there are not the same number of each, so they do not share the chance evenly. Count the green counters, and count all the counters.'
      : b === 9 ? 'The bottom number is right: 9 counters could be drawn. How many of them are green?'
      : a === 4 ? 'The top number is right: 4 counters are green. The bottom number counts every counter that could be drawn, green and yellow together.'
      : null,
    hint: 'Top number: how many counters are green. Bottom number: how many counters are in the bag altogether.',
    win: fr(4, 9) + '. Of the 9 counters that could be drawn, 4 are green.'
  })
},

/* 2: outcomes that are not equally likely */ {
  from: SS,
  prompt: 'This spinner has four equal sectors. Which colour is it most likely to stop on?',
  sub: 'You can spin it to try it out.',
  why: () => whyBox(spinPic(S2), 10.5, [
    'The four sectors are equal, so the spinner is equally likely to stop on each sector. Blue has 2 of the 4 sectors, and green and yellow have 1 each.',
    'So blue is the most likely colour. There are three colours, but they are not equally likely, because they do not have the same number of sectors.'
  ]),
  build: choice({
    draw: (stage, ctx) => { makeSpinner(stage, { sectors: S2 }, ctx); },
    items: ['Green', 'Blue', 'Yellow', 'They are all equally likely'], ans: 1, layout: 'four',
    fb: ['Green has one of the four equal sectors. Does any colour have more sectors than that?', ,
      'Yellow has one of the four equal sectors. Does any colour have more sectors than that?',
      'There are three colours, but count the sectors that each colour has. Do the three colours share the four sectors evenly?'],
    win: 'Blue. It has two of the four equal sectors, and green and yellow have one each.'
  })
},

/* 3: more trials settle closer to the probability (target misconception) */ {
  from: DX,
  prompt: 'A fair die is rolled 30 times, and then 3000 times. Which set of rolls is likely to have a fraction of sixes closer to\u00a0<span class="cc-nw">' + SIXTH + '?</span>',
  why: () => whyBox(diceRow([6]), 15, [
    'The probability of a six is ' + SIXTH + ' on every roll. In 30 rolls, about 5 sixes are expected, and two or three sixes more or fewer than that move the fraction a long way.',
    'In 3000 rolls, about 500 sixes are expected, and even 20 sixes more or fewer hardly change the fraction. With more rolls, the fraction usually settles closer to ' + SIXTH + '.'
  ]),
  build: choice({
    draw: pic(diceRow([6])),
    items: ['The 30 rolls', 'The 3000 rolls', 'They will be the same'], ans: 1, layout: 'three',
    fb: ['Think about one extra six. How much does it change a fraction out of 30? How much does it change a fraction out of 3000?', ,
      'The probability of a six is the same on every roll, but the results are not. Think about one extra six: does it change a fraction out of 30 and a fraction out of 3000 by the same amount?'],
    win: 'The 3000 rolls. With more rolls, the fraction of sixes usually settles closer to ' + SIXTH + '.'
  })
},

/* 4: a prediction from a probability */ {
  from: PE,
  prompt: 'The probability that a spinner stops on green is\u00a0<span class="cc-nw">' + fr(3, 8) + '.</span> It is spun 240 times. About how many times would you expect it to stop on green?',
  why: () => whyBox('<div class="cc-sp" role="img" aria-label="A spinner cut into 8 equal parts. 3 of the parts are green.">' + spinSvg(S4, { lab: false }) + '</div>', 9, [
    'Three eighths of the spins should stop on green. One eighth of 240 is 240 ÷ 8 = 30.',
    'Three eighths is 3 × 30 = 90, so expect green about 90 times. The real number will probably be close to 90, and it does not have to be exactly 90.'
  ]),
  build: typed({
    label: 'Expected number of greens', ans: 90,
    fb: v => v === 30 ? 'That is one eighth of the spins. The probability of green is three eighths.'
      : v === 80 ? 'Dividing by 3 makes three equal shares. The bottom number of the fraction says how many equal shares to cut the spins into.'
      : v === 150 ? 'That is how many times to expect a colour that is not green. The question asks about green.'
      : v === 3 || v === 8 ? 'That is a number from the fraction. Find three eighths of the 240 spins.'
      : v === 720 ? 'That is more than the number of spins. Multiplying by 3 is one step; the bottom number of the fraction gives the other.'
      : v > 240 ? 'There are only 240 spins, so green cannot come up more times than that. Find three eighths of 240.'
      : 'Find three eighths of the 240 spins. Start with one eighth.',
    win: 'About 90 times. One eighth of 240 is 30, and three eighths is 3 × 30 = 90.'
  })
},

/* 5: two outcomes are not always equally likely (target misconception) */ {
  from: SS,
  prompt: 'A bag holds 1 red counter and 4 blue counters. One is drawn without looking. Leo says, “Red and blue are equally likely.” True or false?',
  why: () => whyBox(bagPic(BAG5, { per: 5 }), 15, [
    'Each of the 5 counters has the same chance of being drawn, so the 5 counters are equally likely. The two colours are not: 4 of the counters are blue and only 1 is red.',
    'The probability of blue is ' + fr(4, 5) + ' and the probability of red is ' + fr(1, 5) + '. Two outcomes are equally likely only when each has the same chance.'
  ]),
  build: choice({
    draw: (stage, ctx) => { makeBag(stage, { counters: BAG5, per: 5 }, ctx); },
    items: ['True: there are two colours, so each colour has the same chance', 'False: a draw is random, so no colour can be called more likely', 'False: four of the five counters are blue, so blue is more likely'], ans: 2, layout: 'cols',
    fb: ['There are two colours, but look at how many counters each colour has. Do the two colours share the bag evenly?',
      'The draw is random, but some results of a random draw happen more often than others. Count the counters of each colour. Does each colour have the same number?'],
    win: 'False. Four of the five counters are blue, so blue is more likely than red.'
  })
},

/* 6: the probability of an event with several outcomes */ {
  from: PE,
  prompt: 'A fair die is rolled once. What is the probability of rolling a number greater than 2?',
  why: () => whyBox(diceRow([3, 4, 5, 6]), 15, [
    'Four faces have a number greater than 2: the 3, the 4, the 5 and the 6. The 2 itself is not greater than 2.',
    '4 of the 6 equally likely outcomes give the event, so the probability is ' + fr(4, 6) + ', which is the same as ' + fr(2, 3) + '.'
  ]),
  build: fraction({
    draw: pic(diceRow()),
    label: 'Probability =', want: [4, 6],
    own: (a, b) => a === 4 && b === 2 ? 'You have compared the faces that are greater than 2 with the faces that are not. Compare them with all the faces of the die.'
      : a === 4 && b !== 6 ? 'The top number is right: four faces have a number greater than 2. The bottom number counts all the faces of the die.'
      : a * 3 === b ? 'The 2 in the question is not a count. Check each face in turn: is its number greater than 2? Count the faces where it is.'
      : a === 5 && b === 6 ? 'Is 2 greater than 2? Count only the faces with a number greater than 2.'
      : a === 1 && b === 6 ? 'More than one face has a number greater than 2. Check each face in turn.'
      : a * 2 === b ? 'Half of the faces would be three of them. Check each face in turn: is its number greater than 2?'
      : b === 6 ? 'The bottom number is right: there are 6 outcomes. How many of them are greater than 2?'
      : null,
    hint: 'Top number: how many faces have a number greater than 2. Bottom number: how many faces the die has.',
    win: fr(4, 6) + ', which is the same as ' + fr(2, 3) + '. Four of the six faces, the 3, 4, 5 and 6, are greater than 2.'
  })
},

/* 7: from impossible to certain */ {
  from: SS,
  prompt: 'A bag holds 3 red counters and 7 blue counters. One is drawn without looking. Put the four events in order, from impossible to certain.',
  sub: 'Tap the events in the order you want. Tap a placed event to take it out.',
  why: () => whyBox(tilesPic([['Green', 0], ['Red', 3], ['Blue', 7], ['Red or blue', 10]]), 20, [
    'Count the counters that give each event: none for green, 3 for red, 7 for blue, and all 10 for red or blue.',
    'The 10 counters are equally likely, so an event with more counters is more likely. An event with no counters is impossible, and an event with every counter is certain.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const od = makeOrder(ctl, ['impossible', 'certain'], [EVENTS[2], EVENTS[0], EVENTS[3], EVENTS[1]], ctx);
    return {
      check() {
        const o = od.order();
        if (o.every((e, k) => e === EVENTS[k])) return true;
        od.mark('bad');
        if (o[0] !== EVENTS[0]) return 'The first place is for an event that can never happen. Look at the colours in the bag: which of these events has no counter that gives it?';
        if (o[3] !== EVENTS[3]) return 'The last place is for an event that happens on every draw. Which of these events is true for every counter in the bag?';
        return 'The first and last places are right. For the two in the middle, count the counters: how many are red, and how many are blue?';
      },
      win: () => 'Drawing a green counter is impossible. Drawing a red counter is less likely than drawing a blue one, and drawing a counter that is red or blue is certain.',
      won() { od.set(EVENTS); od.mark('good'); od.lock(); },
      solve() { od.set(EVENTS); }
    };
  }
},

/* 8: results vary around the prediction (target misconception) */ {
  from: DX,
  prompt: 'Ava predicts 5 sixes in 30 rolls of a die. She rolls the die 30 times and gets 8 sixes. Which conclusion is best?',
  why: () => whyBox(diceRow([6]), 15, [
    'The prediction is right: one sixth of 30 is 30 ÷ 6 = 5. It says what to expect on average, and it does not promise exactly 5.',
    'Thirty rolls is a small number, and small experiments jump around: 3 sixes one time, 8 the next. Eight sixes in one set of 30 rolls is not enough to show that a die is unfair.'
  ]),
  build: choice({
    draw: pic(diceRow([6])),
    items: ['Results vary, and 30 rolls is a small number of rolls', 'The die must be unfair, because she got more sixes than 5', 'The prediction was wrong: it should have been 8 sixes'], ans: 0, layout: 'cols',
    fb: [, 'She did get more sixes than she predicted. If Ava rolled the same die another 30 times, would you expect exactly the same number of sixes again?',
      'The prediction comes from the probability: one sixth of the rolls. Does a prediction say exactly what will happen, or what to expect on average?'],
    win: 'Results vary, and 30 rolls is a small number. A prediction says what to expect on average, and it does not promise an exact result.'
  })
},

/* 9: a probability is a number from 0 to 1 */ {
  from: PE,
  prompt: 'Which of these numbers can be the probability of an event? Choose every one that can.',
  why: () => whyBox(endsPic(), 13, [
    'A probability runs from 0 (impossible) to 1 (certain). 0, 0.35, ' + fr(7, 10) + ' and 100% are all in that range, and 100% is the same as 1.',
    '−0.2 is less than 0, and nothing is less likely than impossible. ' + fr(6, 5) + ' is more than 1, and nothing is more likely than certain.'
  ]),
  build(stage, ctl, ctx) {
    stage.hidden = true;
    const ch = makeChoices(ctl, ['−0.2', '0', '0.35', fr(7, 10), '100%', fr(6, 5)], ctx, true), want = [1, 2, 3, 4];
    ch.wrap.classList.add('cc-six');
    return {
      check() {
        const s = ch.sel(), extra = s.filter(i => !want.includes(i)), missing = want.filter(i => !s.includes(i));
        if (!extra.length && !missing.length) return true;
        if (extra.length) {
          extra.forEach(i => ch.mark(i, 'bad'));
          return extra.length === 2 ? 'A probability of 0 means impossible, and a probability of 1 means certain. Can an event be less likely than impossible, or more likely than certain?'
            : extra[0] === 0 ? 'A probability of 0 means that the event is impossible. Can an event be less likely than impossible?'
            : 'A probability of 1 means that the event is certain. Is this fraction more than 1 or less than 1?';
        }
        return missing.includes(1) ? 'Some events can never happen, such as drawing a green counter from a bag of red and blue ones. Their probability is a number too. Which one?'
          : missing.includes(4) ? 'Some events happen every time. Their probability is a number too. Which one?'
          : 'A probability can be written as a fraction, a decimal or a percentage. Check each number that you left out: does it lie from 0 to 1?';
      },
      win: () => '0, 0.35, ' + fr(7, 10) + ' and 100%. A probability is any number from 0 to 1, which is from 0% to 100%.',
      won() { ch.set(want); want.forEach(i => ch.mark(i, 'good')); ch.lock(); },
      solve() { ch.set(want); }
    };
  }
}
];

const SECTIONS = [[0, 'Level Check']];
